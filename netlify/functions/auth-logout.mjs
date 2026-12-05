import { endSession, getSession } from '../shared/crypto.mjs';

export default async function logout(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!getSession(request)) return Response.json({ error: 'Подключите Gmail в этом браузере.' }, { status: 401 });
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': endSession(request) } });
}
