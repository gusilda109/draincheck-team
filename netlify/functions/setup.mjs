import { oauthConfigured } from '../shared/gmail.mjs';
import { openVault } from '../shared/vault.mjs';

let vault;

function useClient(client) {
  process.env.GOOGLE_CLIENT_ID = client.id;
  process.env.GOOGLE_CLIENT_SECRET = client.secret;
}

export function initializeOAuth(directory) {
  vault = openVault(directory, 'oauth');
  if (oauthConfigured()) return;
  const client = vault.read();
  if (client) useClient(client);
}

export default async function setup(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (oauthConfigured()) return Response.json({ error: 'OAuth-клиент уже настроен.' }, { status: 409 });
  if (request.headers.get('content-type') !== 'application/json') return Response.json({}, { status: 415 });

  let web;
  try {
    ({ web } = await request.json());
  } catch {
    return Response.json({ error: 'Выберите JSON-файл, скачанный в Google Cloud.' }, { status: 400 });
  }
  if (oauthConfigured()) return Response.json({ error: 'OAuth-клиент уже настроен.' }, { status: 409 });
  if (typeof web?.client_id !== 'string' || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(web.client_id)
      || typeof web.client_secret !== 'string' || !/^[\w-]{12,256}$/.test(web.client_secret)) {
    return Response.json({ error: 'Нужен JSON OAuth-клиента типа Web application.' }, { status: 400 });
  }
  if (!Array.isArray(web.redirect_uris) || !web.redirect_uris.includes(process.env.GOOGLE_REDIRECT_URI)) {
    return Response.json({ error: 'В клиенте Google Cloud должен быть указан точный адрес возврата из первого шага.' }, { status: 400 });
  }
  const client = { id: web.client_id, secret: web.client_secret };
  vault.write(client);
  useClient(client);
  return Response.json({ configured: true }, { status: 201 });
}
