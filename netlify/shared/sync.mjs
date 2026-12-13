import { hasConsent } from './consent.mjs';
import { digest, isCurrentTracker, saveTracker } from './crypto.mjs';
import { gmailClient, scanGmail } from './gmail.mjs';
import { parseReceipt, summarizeReceipts } from './extract.mjs';

const TWO_DAYS = 2 * 86_400_000;

export function snapshot(profile) {
  return {
    subscriptions: profile.results?.subscriptions ?? [],
    emailsScanned: profile.results?.emailsScanned ?? 0,
    lastScanned: profile.results?.lastScanned ?? null,
    needsConsent: profile.needsConsent || !hasConsent(profile),
    error: !hasConsent(profile) ? 'Подтвердите согласие на обработку данных и подключите Gmail снова.' : profile.lastError ?? null,
    syncing: Boolean(profile.pending),
    interval: profile.interval ?? Number(process.env.SYNC_INTERVAL_MINUTES ?? 60),
  };
}

export function syncSession(profile, { full = false } = {}) {
  if (!isCurrentTracker(profile) || profile.needsConsent || !hasConsent(profile)) return Promise.resolve();
  if (profile.pending) return profile.pending;
  const started = Date.now();
  const lastFull = profile.lastFull ?? 0;
  const fromScratch = full || !profile.scanStarted || started - lastFull > 15 * TWO_DAYS;
  const after = fromScratch ? undefined : profile.scanStarted - TWO_DAYS;
  profile.lastAttempt = started;
  profile.pending = (async () => {
    const tokens = { ...profile.tokens };
    const parsed = new Map(fromScratch ? [] : profile.receipts ?? []);
    let emailsScanned = 0;
    await scanGmail(gmailClient(tokens), email => {
      emailsScanned++;
      const receipt = parseReceipt(email);
      if (receipt) {
        receipt.transaction = receipt.transaction ? digest(receipt.transaction) : null;
        parsed.set(email.messageId, receipt);
      } else {
        parsed.delete(email.messageId);
      }
    }, { after });
    const cutoff = new Date(started);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - 24);
    const receipts = [...parsed].filter(([, receipt]) => !receipt.receivedAt || receipt.receivedAt >= cutoff.toISOString());
    const results = {
      subscriptions: summarizeReceipts(receipts.map(([, receipt]) => receipt)),
      emailsScanned, lastScanned: new Date().toISOString(),
    };
    saveTracker(profile, { tokens, receipts, results, scanStarted: started, lastFull: fromScratch ? started : lastFull, lastError: null });
  })().catch(error => {
    const needsConsent = error.response?.status === 401 || error.response?.data?.error === 'invalid_grant';
    try {
      saveTracker(profile, {
        needsConsent,
        lastError: needsConsent ? 'Google попросил заново подключить Gmail.' : 'Не удалось обновить Gmail. Сохранён предыдущий результат.',
      });
    } catch {
      profile.lastError = 'Не удалось сохранить данные на этом компьютере.';
    }
  }).finally(() => { delete profile.pending; });
  return profile.pending;
}
