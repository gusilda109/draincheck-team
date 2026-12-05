import { extractSubscriptions } from '../shared/extract.mjs';
import { readPublicInbox, readPublicMessages } from '../shared/mailtm.mjs';

let pending;

async function scanPublicInbox() {
  let inbox;
  try {
    inbox = readPublicInbox();
    if (!inbox) return { status: 503, body: { error: 'Демо-ящик ещё не создан. Запустите npm run mail:public.' } };
    const emails = await readPublicMessages(inbox);
    return {
      status: 200,
      body: {
        address: inbox.address,
        emailsScanned: emails.length,
        lastScanned: new Date().toISOString(),
        subscriptions: extractSubscriptions(emails),
      },
    };
  } catch {
    return { status: 502, body: { address: inbox?.address, error: 'Не удалось прочитать ящик Mail.tm. Попробуйте обновить позже.' } };
  }
}

export default async function publicMailDemo(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  pending ??= scanPublicInbox().finally(() => { pending = undefined; });
  const { status, body } = await pending;
  return Response.json(body, { status });
}
