import { hasConsent } from '../shared/consent.mjs';
import { fetchMailboxAddress, getTokens } from '../shared/gmail.mjs';
import { consumeFlow, cookie, getSession, startSession, STATE_COOKIE } from '../shared/crypto.mjs';
import { syncSession } from '../shared/sync.mjs';

export default async function callback(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  const params = new URL(request.url).searchParams;
  const flow = consumeFlow(request, params.get('state'));
  if (!flow || !hasConsent(flow)) return new Response('Ссылка устарела. Вернитесь на главную и подключите Gmail снова.', { status: 400 });

  const headers = new Headers({ 'Set-Cookie': cookie(request, STATE_COOKIE) });
  const redirect = (location) => {
    headers.set('Location', location);
    return new Response(null, { status: 303, headers });
  };
  if (!params.get('code')) return redirect('/?connection=cancelled');

  try {
    const tokens = await getTokens(params.get('code'), flow.codeVerifier);
    const email = await fetchMailboxAddress(tokens);
    const session = startSession(request, email, tokens, flow.consent);
    if (!session) return redirect('/?connection=different');
    headers.append('Set-Cookie', session);
    const authenticatedRequest = new Request(request.url, { headers: { cookie: session.split(';')[0] } });
    void syncSession(getSession(authenticatedRequest));
    return redirect('/');
  } catch {
    return redirect('/?connection=failed');
  }
}
