import { getTokens } from '../shared/gmail.mjs';
import { consumeFlow, cookie, startSession, STATE_COOKIE } from '../shared/crypto.mjs';

export default async function callback(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  const params = new URL(request.url).searchParams;
  const verifier = consumeFlow(request, params.get('state'));
  if (!verifier) return new Response('Invalid or expired OAuth state. Start again from the home page.', { status: 400 });

  const headers = new Headers({ 'Set-Cookie': cookie(request, STATE_COOKIE) });
  if (!params.get('code')) return new Response('Gmail access was not granted.', { status: 400, headers });
  try {
    const tokens = await getTokens(params.get('code'), verifier);
    headers.append('Set-Cookie', startSession(request, tokens));
    headers.set('Location', '/');
    return new Response(null, { status: 303, headers });
  } catch {
    return new Response('Could not connect Gmail. Start again and check the OAuth settings.', { status: 502, headers });
  }
}
