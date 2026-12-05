import { gmailClient, scanGmail } from './gmail.mjs';
import { parseReceipt, summarizeReceipts } from './extract.mjs';

export function syncSession(session) {
  if (session.pending) return session.pending;
  session.lastAttempt = Date.now();
  session.pending = (async () => {
    const receipts = [];
    let emailsScanned = 0;
    await scanGmail(gmailClient(session.tokens), email => {
      emailsScanned++;
      const receipt = parseReceipt(email);
      if (receipt) receipts.push(receipt);
    });
    const lastScanned = new Date().toISOString();
    session.results = { subscriptions: summarizeReceipts(receipts), emailsScanned, lastScanned };
    return session.results;
  })().catch(error => {
    if (error.response?.status === 401 || error.response?.data?.error === 'invalid_grant') {
      session.expires = 0;
      throw new Error('Reconnect Gmail to renew access.', { cause: error });
    }
    throw new Error('Gmail scan failed. Please try again.', { cause: error });
  }).finally(() => { delete session.pending; });
  return session.pending;
}
