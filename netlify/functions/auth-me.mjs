import { getSession } from '../shared/crypto.mjs';
import { oauthConfigured } from '../shared/gmail.mjs';

export default async function me(request) {
  const session = getSession(request);
  return Response.json({
    authenticated: Boolean(session),
    configured: oauthConfigured(),
    email: session?.email,
    redirectUri: process.env.GOOGLE_REDIRECT_URI,
  });
}
