import { endSession } from '../shared/crypto.mjs';

export default async function logout(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': endSession(request) } });
}
