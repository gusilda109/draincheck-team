import test from 'node:test';
import assert from 'node:assert/strict';
import { GMAIL_SCOPE, makeAuthorization, scanGmail, SEARCH_QUERY } from '../netlify/shared/gmail.mjs';
import { consumeFlow, newFlow, randomId } from '../netlify/shared/crypto.mjs';
import { parseReceipt } from '../netlify/shared/extract.mjs';

test('Gmail search follows page tokens, reads each message once, and decodes inline HTML', async () => {
  const pageTokens = [];
  const fetched = [];
  const receipts = [];
  const encoded = Buffer.from('<p>Monthly plan</p><p>Amount paid: &euro;10,99</p>').toString('base64url');
  const gmail = { users: { messages: {
    async list({ pageToken, q, userId }) {
      assert.equal(q, SEARCH_QUERY);
      assert.equal(userId, 'me');
      pageTokens.push(pageToken);
      return { data: pageToken ? { messages: [{ id: 'a' }, { id: 'b' }] }
        : { messages: [{ id: 'a' }], nextPageToken: 'next' } };
    },
    async get({ id, format }) {
      assert.equal(format, 'full');
      fetched.push(id);
      if (id === 'b') throw Object.assign(new Error('Deleted'), { response: { status: 404 } });
      return { data: { id, internalDate: String(Date.parse('2026-01-01')), payload: {
        headers: [{ name: 'Subject', value: 'Spotify subscription receipt' }],
        parts: [
          { mimeType: 'text/plain', filename: 'notes.txt', body: { data: 'eA' } },
          { mimeType: 'text/html', body: { data: encoded } },
        ],
      } } };
    },
  } } };
  await scanGmail(gmail, email => receipts.push(parseReceipt(email)));
  assert.deepEqual(pageTokens, [undefined, 'next']);
  assert.deepEqual(fetched, ['a', 'b']);
  assert.deepEqual(receipts[0].money, { price: 10.99, currency: 'EUR' });
});

test('binds OAuth state to a single browser flow and rejects replay', () => {
  const request = new Request('http://localhost:8899/auth/google');
  const state = randomId();
  const responseCookie = newFlow(request, state, 'private-verifier');
  assert.match(responseCookie, /HttpOnly; SameSite=Lax; Max-Age=600/);
  const browser = new Request('http://localhost:8899/auth/google/callback', {
    headers: { cookie: responseCookie.split(';')[0] },
  });
  assert.equal(consumeFlow(request, state), null);
  assert.equal(consumeFlow(browser, randomId()), null);
  assert.equal(consumeFlow(browser, state), 'private-verifier');
  assert.equal(consumeFlow(browser, state), null);
});

test('authorization URL requests Gmail readonly and uses PKCE S256', async () => {
  process.env.GOOGLE_CLIENT_ID = 'synthetic-id';
  process.env.GOOGLE_CLIENT_SECRET = 'synthetic-secret';
  process.env.GOOGLE_REDIRECT_URI = 'http://localhost:8899/auth/google/callback';
  const state = randomId();
  const authorization = await makeAuthorization(state);
  const query = new URL(authorization.url).searchParams;
  assert.equal(query.get('state'), state);
  assert.equal(query.get('access_type'), 'offline');
  assert.equal(query.get('scope'), GMAIL_SCOPE);
  assert.equal(query.get('code_challenge_method'), 'S256');
  assert.notEqual(query.get('code_challenge'), authorization.codeVerifier);
});

test('incremental Gmail searches use the checkpoint as epoch seconds', async () => {
  const after = Date.parse('2026-01-01T00:00:00Z');
  const gmail = { users: { messages: {
    async list({ q }) {
      assert.equal(q, `${SEARCH_QUERY} after:${after / 1000}`);
      return { data: {} };
    },
  } } };
  await scanGmail(gmail, () => assert.fail('No messages returned'), { after });
});
