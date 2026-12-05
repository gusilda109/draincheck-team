import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { openVault } from './vault.mjs';

export const SESSION_COOKIE = 'subscan_tracker';
export const STATE_COOKIE = 'subscan_oauth';
const SESSION_SECONDS = 365 * 24 * 3600;
const STATE_SECONDS = 600;
const pending = new Map();
let vault;
let tracker;

export const randomId = () => randomBytes(32).toString('base64url');
export const digest = (value) => createHash('sha256').update(value).digest('base64url');

export function initializeTracker(directory) {
  vault = openVault(directory);
  tracker = vault.read();
}

export function currentTracker() {
  return tracker;
}

export function saveTracker(profile, changes) {
  if (profile !== tracker) return false;
  const next = { ...profile, ...changes };
  const { pending: activeScan, ...snapshot } = next;
  vault.write(snapshot);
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

export function newFlow(request, state, codeVerifier) {
  expireFlows();
  pending.delete(readCookie(request, STATE_COOKIE));
  const id = randomId();
  pending.set(id, { state, codeVerifier, expires: Date.now() + STATE_SECONDS * 1000 });
  return cookie(request, STATE_COOKIE, id, STATE_SECONDS);
}

export function consumeFlow(request, state) {
  expireFlows();
  const id = readCookie(request, STATE_COOKIE);
  const flow = pending.get(id);
  if (!flow || !/^[\w-]{43}$/.test(state || '')) return null;
  if (!timingSafeEqual(Buffer.from(state), Buffer.from(flow.state))) return null;
  pending.delete(id);
  return flow.codeVerifier;
}

export function startSession(request, email, tokens) {
  if (tracker && tracker.email.toLowerCase() !== email.toLowerCase()) return null;
  const id = randomId();
  const { pending: activeScan, ...previous } = tracker ?? {};
  const profile = { ...previous, email, tokens, needsConsent: false, lastError: null, sessionDigest: digest(id) };
  vault.write(profile);
  tracker = profile;
  return cookie(request, SESSION_COOKIE, id, SESSION_SECONDS);
}

export function getSession(request) {
  const id = readCookie(request, SESSION_COOKIE);
  return id && tracker?.sessionDigest === digest(id) ? tracker : null;
}

export function endSession(request) {
  const profile = getSession(request);
  if (profile) {
    vault.clear();
    tracker = null;
    pending.clear();
  }
  return cookie(request, SESSION_COOKIE);
}
