import { hasConsent } from '../shared/consent.mjs';
import { getSession } from '../shared/crypto.mjs';
import { snapshot, syncSession } from '../shared/sync.mjs';

export default async function scan(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const profile = getSession(request);
  if (!profile) return Response.json({ error: 'Подключите Gmail в этом браузере.' }, { status: 401 });
  if (!hasConsent(profile)) return Response.json({ error: 'Сначала подтвердите согласие и подключите Gmail снова.' }, { status: 403 });
  const full = new URL(request.url).searchParams.get('full') === '1';
  void syncSession(profile, { full });
  return Response.json(snapshot(profile), { status: profile.pending ? 202 : 200 });
}
