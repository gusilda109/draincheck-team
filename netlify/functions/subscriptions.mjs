import { getSession } from '../shared/crypto.mjs';

export default async function subscriptions(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  const session = getSession(request);
  if (!session) return Response.json({ error: 'Reconnect Gmail to sync.' }, { status: 401 });
  return Response.json(session.results ?? { subscriptions: [], lastScanned: null });
}
