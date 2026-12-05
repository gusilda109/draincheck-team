import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { dataDirectory } from './data-directory.mjs';
import { openVault } from './vault.mjs';
import { htmlAsText } from './gmail.mjs';

const API = 'https://api.mail.tm';

async function call(path, { body, token, skipMissing = false } = {}) {
  const response = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Accept: 'application/ld+json, application/json',
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  });
  if (skipMissing && response.status === 404) return null;
  if (!response.ok) throw new Error(`Mail.tm responded with HTTP ${response.status}`);
  return response.json();
}

export function readPublicInbox() {
  return openVault(dataDirectory(), 'mailtm-demo').read();
}

export async function provisionPublicInbox() {
  const vault = openVault(dataDirectory(), 'mailtm-demo');
  const existing = vault.read();
  if (existing) return existing.address;
  const list = await call('/domains');
  const domain = list['hydra:member'].find(item => item.isActive && !item.isPrivate)?.domain;
  if (!domain) throw new Error('Mail.tm has no available public domain');
  const credentials = {
    address: `draincheck-${randomBytes(7).toString('hex')}@${domain}`,
    password: randomBytes(24).toString('base64url'),
  };
  await call('/accounts', { body: credentials });
  vault.write(credentials);
  return credentials.address;
}

export async function readPublicMessages(credentials) {
  const { token } = await call('/token', { body: credentials });
  const results = [];
  const seen = new Set();
  for (let page = 1; ; page++) {
    const list = await call(`/messages?page=${page}`, { token });
    for (const { id } of list['hydra:member']) {
      if (seen.has(id)) continue;
      seen.add(id);
      // Stay below the provider's 8 requests per second.
      await delay(175);
      const message = await call(`/messages/${encodeURIComponent(id)}`, { token, skipMissing: true });
      if (!message) continue;
      const sender = message.from ?? {};
      results.push({
        messageId: message.id,
        subject: message.subject ?? '',
        from: `${sender.name ?? ''} <${sender.address ?? ''}>`,
        date: message.createdAt,
        body: message.text?.trim().slice(0, 40_000) || htmlAsText((message.html ?? []).join('\n').slice(0, 40_000)),
      });
    }
    if (!list['hydra:view']?.['hydra:next']) return results;
  }
}
