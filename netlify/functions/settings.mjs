import { getSession, saveTracker } from '../shared/crypto.mjs';
import { snapshot } from '../shared/sync.mjs';

export default async function settings(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const profile = getSession(request);
  if (!profile) return Response.json({ error: 'Подключите Gmail в этом браузере.' }, { status: 401 });
  const interval = Number(new URL(request.url).searchParams.get('interval') ?? NaN);
  if (![0, 15, 60, 360, 1440].includes(interval)) {
    return Response.json({ error: 'Выберите интервал из списка.' }, { status: 400 });
  }
  saveTracker(profile, { interval });
  return Response.json(snapshot(profile));
}
