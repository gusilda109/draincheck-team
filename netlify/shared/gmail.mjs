import { google } from 'googleapis';

export const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
export const SEARCH_QUERY = 'newer_than:24m {subject:receipt subject:invoice subject:subscription subject:renewal subject:payment subject:billing subject:membership subject:чек subject:подписка subject:оплата subject:продление subject:списание from:check.yandex.ru}';

export function oauthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI);
}

export function getOAuth2Client() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    throw new Error('Google OAuth is not configured in .env');
  }
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);
}

export async function makeAuthorization(state) {
  const client = getOAuth2Client();
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const url = client.generateAuthUrl({
    state, code_challenge_method: 'S256', code_challenge: codeChallenge,
    access_type: 'offline', prompt: 'consent select_account', scope: [GMAIL_SCOPE],
  });
  return { url, codeVerifier };
}

export async function getTokens(code, codeVerifier) {
  const { tokens } = await getOAuth2Client().getToken({ code, codeVerifier });
  if (!tokens.scope?.split(' ').includes(GMAIL_SCOPE) || !tokens.refresh_token) {
    throw new Error('Readonly permission and offline access are required');
  }
  return tokens;
}

export function gmailClient(tokens) {
  const client = getOAuth2Client();
  client.setCredentials(tokens);
  client.on('tokens', refreshed => Object.assign(tokens, refreshed));
  return google.gmail({ version: 'v1', auth: client });
}

function readableBody(part) {
  if (part.filename || part.headers?.some(h =>
    h.name.toLowerCase() === 'content-disposition' && /^attachment\b/i.test(h.value))) return [];
  if (part.parts) return part.parts.flatMap(readableBody);
  if (!['text/plain', 'text/html'].includes(part.mimeType) || !part.body?.data) return [];
  const text = Buffer.from(part.body.data, 'base64url').toString('utf8');
  return [{ mime: part.mimeType, text }];
}

export function htmlAsText(html) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', pound: '£' };
  return html.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(?:div|p|tr|li)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (original, entity) => {
      if (!entity.startsWith('#')) return Object.hasOwn(entities, entity) ? entities[entity] : original;
      const number = /^#x/i.test(entity) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return number <= 0x10ffff ? String.fromCodePoint(number) : original;
    }).replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/[^\S\r\n]+/g, ' ')
    .split(/\r?\n/).map(line => line.trim()).filter(Boolean).join('\n');
}

export async function fetchMailboxAddress(tokens) {
  const { data } = await gmailClient(tokens).users.getProfile({ userId: 'me' });
  if (!data.emailAddress) throw new Error('Gmail profile is missing its email address');
  return data.emailAddress;
}

export async function scanGmail(gmail, consume, { after } = {}) {
  const messages = gmail.users.messages;
  const query = after ? `${SEARCH_QUERY} after:${Math.floor(after / 1000)}` : SEARCH_QUERY;
  const seen = new Set();
  const pages = new Set();
  let pageToken;
  do {
    const { data } = await messages.list({ userId: 'me', q: query, maxResults: 100, pageToken });
    const ids = [];
    for (const { id } of data.messages ?? []) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
    for (let offset = 0; offset < ids.length; offset += 8) {
      await Promise.all(ids.slice(offset, offset + 8).map(async id => {
        let data;
        try {
          ({ data } = await messages.get({ userId: 'me', id, format: 'full' }));
        } catch (error) {
          if (error.response?.status === 404) return; // Deleted during the scan.
          throw error;
        }
        const payload = data.payload ?? {};
        const header = name => payload.headers?.find(h => h.name.toLowerCase() === name)?.value ?? '';
        const parts = readableBody(payload);
        const plain = parts.find(part => part.mime === 'text/plain' && part.text.trim());
        const html = parts.find(part => part.mime === 'text/html');
        const internalDate = Number(data.internalDate);
        consume({
          messageId: data.id || id,
          from: header('from'),
          subject: header('subject'),
          date: internalDate ? new Date(internalDate).toISOString() : header('date'),
          snippet: data.snippet ?? '',
          body: (plain?.text ?? htmlAsText(html?.text ?? '')).slice(0, 40_000),
        });
      }));
    }
    pageToken = data.nextPageToken;
    if (pageToken && pages.has(pageToken)) throw new Error('Gmail repeated a page token');
    if (pageToken) pages.add(pageToken);
  } while (pageToken);
}
