import { randomBytes, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'subscan_session';
export const STATE_COOKIE = 'subscan_oauth';
export const SESSION_SECONDS = 7 * 24 * 3600;
const STATE_SECONDS = 600;
const sessions = new Map();
const pending = new Map();

export const randomId = () => randomBytes(32).toString('base64url');

export function readCookie(request, name) {
  const match = (request.headers.get('cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${name}=([A-Za-z0-9_-]{43})(?:;|$)`));
  return match?.[1];
}

export function cookie(request, name, value = '', age = 0) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure}`;
}

export function liveSessions(now = Date.now()) {
  for (const [id, session] of sessions) if (session.expires <= now) sessions.delete(id);
  for (const [id, flow] of pending) if (flow.expires <= now) pending.delete(id);
  return sessions;
}

export function newFlow(request, state, codeVerifier) {
  liveSessions();
  pending.delete(readCookie(request, STATE_COOKIE));
  const id = randomId();
  pending.set(id, { state, codeVerifier, expires: Date.now() + STATE_SECONDS * 1000 });
  return cookie(request, STATE_COOKIE, id, STATE_SECONDS);
}

export function consumeFlow(request, state) {
  liveSessions();
  const id = readCookie(request, STATE_COOKIE);
  const flow = pending.get(id);
  if (!flow || !/^[\w-]{43}$/.test(state || '')) return null;
  if (!timingSafeEqual(Buffer.from(state), Buffer.from(flow.state))) return null;
  pending.delete(id);
  return flow.codeVerifier;
}

export function startSession(request, tokens) {
  endSession(request);
  const id = randomId();
  sessions.set(id, { tokens, expires: Date.now() + SESSION_SECONDS * 1000 });
  return cookie(request, SESSION_COOKIE, id, SESSION_SECONDS);
}

export function getSession(request) {
  return liveSessions().get(readCookie(request, SESSION_COOKIE));
}

export function endSession(request) {
  sessions.delete(readCookie(request, SESSION_COOKIE));
  return cookie(request, SESSION_COOKIE);
}
