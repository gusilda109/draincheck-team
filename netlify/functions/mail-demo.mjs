import { extractSubscriptions } from '../shared/extract.mjs';

const API = 'http://127.0.0.1:8025/api/v1/';
const PAGE_SIZE = 25;

async function mailpit(path, options) {
  const response = await fetch(new URL(path, API), {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Mailpit API request failed');
  return response.json();
}

async function scanInbox() {
  const emails = [];
  const seen = new Set();
  for (let start = 0; ; start += PAGE_SIZE) {
    const page = await mailpit(`messages?limit=${PAGE_SIZE}&start=${start}`);
    const ids = page.messages ?? [];
    for (const { ID } of ids) {
      if (seen.has(ID)) continue;
      seen.add(ID);
      const message = await mailpit(`message/${encodeURIComponent(ID)}`);
      emails.push({
        messageId: ID,
        from: `${message.From?.Name ?? ''} <${message.From?.Address ?? ''}>`,
        subject: message.Subject ?? '',
        date: message.Date,
        body: message.Text?.slice(0, 40_000) ?? '',
      });
    }
    if (ids.length < PAGE_SIZE || start + PAGE_SIZE >= page.total) break;
  }
  return {
    subscriptions: extractSubscriptions(emails),
    emailsScanned: emails.length,
    lastScanned: new Date().toISOString(),
  };
}

export default async function mailDemo(request) {
  try {
    if (request.method === 'GET') return Response.json(await scanInbox());
    if (request.method === 'POST') {
      await mailpit('send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          From: { Name: 'Papercloud', Email: 'billing@papercloud.example' },
          To: [{ Email: 'demo@example.test' }],
          Subject: 'Papercloud subscription receipt',
          Text: 'Monthly plan\nAmount paid: USD 14.99\nReceipt # CLOUD-001',
        }),
      });
      return Response.json({ ok: true }, { status: 201 });
    }
    return new Response(null, { status: 405 });
  } catch {
    return Response.json({ error: 'Тестовый ящик Mailpit недоступен. Проверьте запуск Mailpit на порту 8025.' }, { status: 502 });
  }
}
