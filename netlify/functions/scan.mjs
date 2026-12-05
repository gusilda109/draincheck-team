import { endSession, getSession } from '../shared/crypto.mjs';
import { syncSession } from '../shared/sync.mjs';

export default async function scan(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const session = getSession(request);
  if (!session) return Response.json({ error: 'Reconnect Gmail to sync.' }, { status: 401 });
  try {
    return Response.json(await syncSession(session));
  } catch (error) {
    if (!session.expires) return Response.json({ error: error.message }, {
      status: 401, headers: { 'Set-Cookie': endSession(request) },
    });
    return Response.json({ error: error.message }, { status: 502 });
  }
}
