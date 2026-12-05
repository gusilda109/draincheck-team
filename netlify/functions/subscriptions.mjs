import { getSession } from '../shared/crypto.mjs';
import { snapshot } from '../shared/sync.mjs';

export default async function subscriptions(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  const profile = getSession(request);
  if (!profile) return Response.json({ error: 'Подключите Gmail в этом браузере.' }, { status: 401 });
  return Response.json(snapshot(profile));
}
