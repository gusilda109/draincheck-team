import { makeAuthorization, oauthConfigured } from '../shared/gmail.mjs';
import { newFlow, randomId } from '../shared/crypto.mjs';

export default async function authorize(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  if (!oauthConfigured()) return new Response(null, { status: 302, headers: { Location: '/' } });
  try {
    const state = randomId();
    const { url, codeVerifier } = await makeAuthorization(state);
    return new Response(null, {
      status: 302,
      headers: { Location: url, 'Set-Cookie': newFlow(request, state, codeVerifier) },
    });
  } catch {
    return new Response('Gmail OAuth is unavailable. Check the local .env settings.', { status: 503 });
  }
}
