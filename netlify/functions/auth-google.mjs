import { CONSENT_VERSION, consentPage } from '../shared/consent.mjs';
import { makeAuthorization, oauthConfigured } from '../shared/gmail.mjs';
import { newFlow, randomId } from '../shared/crypto.mjs';

export default async function authorize(request) {
  if (request.method === 'GET') return consentPage();
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (request.headers.get('origin') !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  if (form?.get('consent') !== CONSENT_VERSION) return consentPage({ error: true });
  const consent = { version: CONSENT_VERSION, acceptedAt: new Date().toISOString() };
  if (!oauthConfigured()) return new Response(null, { status: 302, headers: { Location: '/' } });
  try {
    const state = randomId();
    const { url, codeVerifier } = await makeAuthorization(state);
    return new Response(null, {
      status: 302,
      headers: { Location: url, 'Set-Cookie': newFlow(request, state, codeVerifier, consent) },
    });
  } catch {
    return new Response('Gmail OAuth is unavailable. Check the local .env settings.', { status: 503 });
  }
}
