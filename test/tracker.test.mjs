import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { currentTrackers, endSession, getSession, initializeTracker, saveTracker, startSession } from '../netlify/shared/crypto.mjs';
import setup, { initializeOAuth } from '../netlify/functions/setup.mjs';

const local = 'http://localhost:8899';

test('restores the same browser and extracted results after restart, then forgets disconnected data', t => {
  const directory = mkdtempSync(join(tmpdir(), 'draincheck-tracker-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  initializeTracker(directory);
  const request = new Request(local);
  const tokens = { refresh_token: 'synthetic-private-token' };
  const cookie = startSession(request, 'owner@example.com', tokens);
  const browser = new Request(local, { headers: { cookie: cookie.split(';')[0] } });
  const tracker = getSession(browser);
  assert.equal(tracker.email, 'owner@example.com');
  assert.equal(getSession(request), null);
  saveTracker(tracker, { results: { lastScanned: '2026-12-01', subscriptions: [{ name: 'Netflix' }] }, interval: 15 });

  const sealed = readFileSync(join(directory, 'tracker.v1')).toString('utf8');
  assert.doesNotMatch(sealed, /synthetic-private-token|Netflix|owner@example.com/);
  assert.equal(statSync(join(directory, 'tracker.v1')).mode & 0o777, 0o600);
  initializeTracker(directory);
  assert.equal(getSession(browser).tokens.refresh_token, tokens.refresh_token);
  assert.equal(getSession(browser).results.subscriptions[0].name, 'Netflix');
  assert.equal(getSession(browser).interval, 15);
  const otherCookie = startSession(request, 'other@example.com', { refresh_token: 'other-token' });
  const other = new Request(local, { headers: { cookie: otherCookie.split(';')[0] } });
  assert.equal(getSession(other).email, 'other@example.com');
  assert.equal(getSession(other).results, undefined);
  saveTracker(getSession(other), { results: { subscriptions: [{ name: 'Other' }] } });
  initializeTracker(directory);
  assert.equal(getSession(other).results.subscriptions[0].name, 'Other');
  assert.equal(getSession(browser).results.subscriptions[0].name, 'Netflix');
  assert.equal(getSession(browser).email, 'owner@example.com');

  endSession(browser);
  assert.equal(currentTrackers().length, 1);
  assert.equal(getSession(other).email, 'other@example.com');
  assert.equal(saveTracker(tracker, { results: { subscriptions: ['stale'] } }), false);
  initializeTracker(directory);
  assert.equal(getSession(browser), null);
});

test('imports a local web OAuth credential only for the exact callback and restores it after restart', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'draincheck-setup-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const redirect = `${local}/auth/google/callback`;
  process.env.GOOGLE_REDIRECT_URI = redirect;
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  initializeOAuth(directory);

  const request = uri => new Request(`${local}/api/setup`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ web: {
      client_id: 'synthetic-client.apps.googleusercontent.com', client_secret: 'synthetic_private_secret',
      redirect_uris: [uri],
    } }),
  });
  assert.equal((await setup(request('http://localhost:9999/auth/google/callback'))).status, 400);
  const status = await setup(request(redirect));
  assert.equal(status.status, 201);
  assert.deepEqual(await status.json(), { configured: true });
  assert.equal((await setup(request(redirect))).status, 409);
  assert.doesNotMatch(readFileSync(join(directory, 'oauth.v1')).toString('utf8'), /synthetic_private_secret/);
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  initializeOAuth(directory);
  assert.equal(process.env.GOOGLE_CLIENT_ID, 'synthetic-client.apps.googleusercontent.com');
});
