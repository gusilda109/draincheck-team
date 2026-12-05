import { getSession } from '../shared/crypto.mjs';

export default async function me(request) {
  return Response.json({ authenticated: Boolean(getSession(request)) });
}
