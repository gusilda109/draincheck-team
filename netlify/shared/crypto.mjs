import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { openVault } from './vault.mjs';

export const SESSION_COOKIE = 'subscan_tracker';
export const STATE_COOKIE = 'subscan_oauth';
const SESSION_SECONDS = 365 * 24 * 3600;
const STATE_SECONDS = 600;
const pending = new Map();
let vault;
let trackers = new Map();

export const randomId = () => randomBytes(32).toString('base64url');
export const digest = (value) => createHash('sha256').update(value).digest('base64url');

export function initializeTracker(directory) {
  vault = openVault(directory);
  const stored = vault.read();
  const profiles = Array.isArray(stored) ? stored : stored ? [stored] : [];
  trackers = new Map(profiles.map(profile => [profile.email.toLowerCase(), profile]));
  pending.clear();
}

export function currentTrackers() {
  return [...trackers.values()];
}

export function isCurrentTracker(profile) {
  return Boolean(profile && trackers.get(profile.email.toLowerCase()) === profile);
}

function persist(next) {
  vault.write([...next.values()].map(({ pending: activeScan, ...profile }) => profile));
}

export function saveTracker(profile, changes) {
  if (!isCurrentTracker(profile)) return false;
  const next = new Map(trackers);
  next.set(profile.email.toLowerCase(), { ...profile, ...changes });
  persist(next);
  Object.assign(profile, changes);
  return true;
}

export function readCookie(request, name) {
  const match = (request.headers.get('cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${name}=([A-Za-z0-9_-]{43})(?:;|$)`));
  return match?.[1];
}

export function cookie(request, name, value = '', age = 0) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure}`;
}

function expireFlows(now = Date.now()) {
  for (const [id, flow] of pending) if (flow.expires <= now) pending.delete(id);
}

export function newFlow(request, state, codeVerifier, consent) {
  expireFlows();
  pending.delete(readCookie(request, STATE_COOKIE));
  const id = randomId();
  pending.set(id, { state, codeVerifier, consent, expires: Date.now() + STATE_SECONDS * 1000 });
  return cookie(request, STATE_COOKIE, id, STATE_SECONDS);
}

export function consumeFlow(request, state) {
  expireFlows();
  const id = readCookie(request, STATE_COOKIE);
  const flow = pending.get(id);
  if (!flow || !/^[\w-]{43}$/.test(state || '')) return null;
  if (!timingSafeEqual(Buffer.from(state), Buffer.from(flow.state))) return null;
  pending.delete(id);
  return flow;
}

export function startSession(request, email, tokens, consent) {
  const key = email.toLowerCase();
  const id = randomId();
  const { pending: activeScan, ...previous } = trackers.get(key) ?? {};
  const profile = { ...previous, email, tokens, consent, needsConsent: false, lastError: null, sessionDigest: digest(id) };
  const next = new Map(trackers);
  next.set(key, profile);
  persist(next);
  trackers = next;
  return cookie(request, SESSION_COOKIE, id, SESSION_SECONDS);
}

export function getSession(request) {
  const id = readCookie(request, SESSION_COOKIE);
  if (!id) return null;
  const hash = digest(id);
  return currentTrackers().find(profile => profile.sessionDigest === hash) ?? null;
}

export function endSession(request) {
  const profile = getSession(request);
  if (profile) {
    const next = new Map(trackers);
    next.delete(profile.email.toLowerCase());
    persist(next);
    trackers = next;
  }
  pending.delete(readCookie(request, STATE_COOKIE));
  return cookie(request, SESSION_COOKIE);
}
