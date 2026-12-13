// Receipt classification and subscription detection

const KNOWN_SERVICES = {
  'кинопоиск': { name: 'Кинопоиск', category: 'Entertainment' },
  'кинопоиске': { name: 'Кинопоиск', category: 'Entertainment' },
  'kinopoisk': { name: 'Кинопоиск', category: 'Entertainment' },
  'start': { name: 'START', category: 'Entertainment' },
  'иви': { name: 'Иви', category: 'Entertainment' },
  'ivi': { name: 'Иви', category: 'Entertainment' },
  'okko': { name: 'Okko', category: 'Entertainment' },
  'окко': { name: 'Okko', category: 'Entertainment' },
  'wink': { name: 'Wink', category: 'Entertainment' },
  'kion': { name: 'KION', category: 'Entertainment' },
  'vk музыка': { name: 'VK Музыка', category: 'Entertainment' },
  'вк музыка': { name: 'VK Музыка', category: 'Entertainment' },
  'сберпрайм': { name: 'СберПрайм', category: 'Entertainment' },
  'мтс premium': { name: 'МТС Premium', category: 'Entertainment' },
  'мтс премиум': { name: 'МТС Premium', category: 'Entertainment' },

  'яндекс плюс': { name: 'Яндекс Плюс', category: 'Entertainment' },
  'yandex plus': { name: 'Яндекс Плюс', category: 'Entertainment' },
  'hirehi': { name: 'HireHi', category: 'Productivity' },
  'netflix': { name: 'Netflix', category: 'Entertainment' },
  'hulu': { name: 'Hulu', category: 'Entertainment' },
  'disney+': { name: 'Disney+', category: 'Entertainment' },
  'disneyplus': { name: 'Disney+', category: 'Entertainment' },
  'hbo': { name: 'HBO Max', category: 'Entertainment' },
  'max.com': { name: 'HBO Max', category: 'Entertainment' },
  'paramount': { name: 'Paramount+', category: 'Entertainment' },
  'peacock': { name: 'Peacock', category: 'Entertainment' },
  'crunchyroll': { name: 'Crunchyroll', category: 'Entertainment' },
  'audible': { name: 'Audible', category: 'Entertainment' },
  'twitch': { name: 'Twitch', category: 'Entertainment' },
  'youtube premium': { name: 'YouTube Premium', category: 'Entertainment' },
  'youtube': { name: 'YouTube', category: 'Entertainment' },
  'prime video': { name: 'Prime Video', category: 'Entertainment' },
  'apple tv': { name: 'Apple TV+', category: 'Entertainment' },
  'capcut': { name: 'CapCut', category: 'Entertainment' },
  'spotify': { name: 'Spotify', category: 'Music' },
  'apple music': { name: 'Apple Music', category: 'Music' },
  'youtube music': { name: 'YouTube Music', category: 'Music' },
  'tidal': { name: 'Tidal', category: 'Music' },
  'soundcloud': { name: 'SoundCloud', category: 'Music' },
  'deezer': { name: 'Deezer', category: 'Music' },
  'notion': { name: 'Notion', category: 'Productivity' },
  'figma': { name: 'Figma', category: 'Productivity' },
  'slack': { name: 'Slack', category: 'Productivity' },
  'zoom': { name: 'Zoom', category: 'Productivity' },
  'adobe.com': { name: 'Adobe Creative Cloud', category: 'Productivity' },
  'creativecloud': { name: 'Adobe Creative Cloud', category: 'Productivity' },
  'canva': { name: 'Canva', category: 'Productivity' },
  'dropbox': { name: 'Dropbox', category: 'Productivity' },
  'linear': { name: 'Linear', category: 'Productivity' },
  'asana': { name: 'Asana', category: 'Productivity' },
  'grammarly': { name: 'Grammarly', category: 'Productivity' },
  'todoist': { name: 'Todoist', category: 'Productivity' },
  'microsoft 365': { name: 'Microsoft 365', category: 'Productivity' },
  'office 365': { name: 'Microsoft 365', category: 'Productivity' },
  'chatgpt': { name: 'ChatGPT Plus', category: 'Productivity' },
  'openai': { name: 'ChatGPT Plus', category: 'Productivity' },
  'claude': { name: 'Claude Pro', category: 'Productivity' },
  'anthropic': { name: 'Claude Pro', category: 'Productivity' },
  'aws': { name: 'AWS', category: 'Cloud' },
  'amazon web services': { name: 'AWS', category: 'Cloud' },
  'google cloud': { name: 'Google Cloud', category: 'Cloud' },
  'azure': { name: 'Azure', category: 'Cloud' },
  'vercel': { name: 'Vercel', category: 'Cloud' },
  'heroku': { name: 'Heroku', category: 'Cloud' },
  'digitalocean': { name: 'DigitalOcean', category: 'Cloud' },
  'cloudflare': { name: 'Cloudflare', category: 'Cloud' },
  'github': { name: 'GitHub', category: 'Cloud' },
  'gitlab': { name: 'GitLab', category: 'Cloud' },
  'tradingview': { name: 'TradingView', category: 'Finance' },
  'robinhood': { name: 'Robinhood', category: 'Finance' },
  'coinbase': { name: 'Coinbase', category: 'Finance' },
  'ynab': { name: 'YNAB', category: 'Finance' },
  'quickbooks': { name: 'QuickBooks', category: 'Finance' },
  'stripe': { name: 'Stripe', category: 'Finance' },
  'headspace': { name: 'Headspace', category: 'Health' },
  'calm': { name: 'Calm', category: 'Health' },
  'peloton': { name: 'Peloton', category: 'Health' },
  'strava': { name: 'Strava', category: 'Health' },
  'myfitnesspal': { name: 'MyFitnessPal', category: 'Health' },
  'whoop': { name: 'Whoop', category: 'Health' },
  'noom': { name: 'Noom', category: 'Health' },
  'amazon prime': { name: 'Amazon Prime', category: 'Shopping' },
  'walmart+': { name: 'Walmart+', category: 'Shopping' },
  'walmart plus': { name: 'Walmart+', category: 'Shopping' },
  'instacart': { name: 'Instacart', category: 'Shopping' },
  'doordash': { name: 'DoorDash DashPass', category: 'Shopping' },
  'dashpass': { name: 'DoorDash DashPass', category: 'Shopping' },
  'ubereats': { name: 'Uber Eats', category: 'Shopping' },
  'uber eats': { name: 'Uber Eats', category: 'Shopping' },
  'nytimes': { name: 'New York Times', category: 'News' },
  'new york times': { name: 'New York Times', category: 'News' },
  'wsj': { name: 'Wall Street Journal', category: 'News' },
  'wall street journal': { name: 'Wall Street Journal', category: 'News' },
  'washington post': { name: 'Washington Post', category: 'News' },
  'substack': { name: 'Substack', category: 'News' },
  'medium': { name: 'Medium', category: 'News' },
  'economist': { name: 'The Economist', category: 'News' },
  'google one': { name: 'Google One', category: 'Cloud' },
  'google workspace': { name: 'Google Workspace', category: 'Productivity' },
  'icloud': { name: 'iCloud+', category: 'Cloud' },
  'apple.com/bill': { name: 'Apple Subscription', category: 'Other' },
  'expressvpn': { name: 'ExpressVPN', category: 'Other' },
  'nordvpn': { name: 'NordVPN', category: 'Other' },
  '1password': { name: '1Password', category: 'Productivity' },
  'lastpass': { name: 'LastPass', category: 'Productivity' },
  'bitwarden': { name: 'Bitwarden', category: 'Productivity' },
};

const SERVICES = Object.entries(KNOWN_SERVICES).sort(([a], [b]) => b.length - a.length);
const CURRENCIES = {
  USD: 'USD', EUR: 'EUR', GBP: 'GBP', CAD: 'CAD', AUD: 'AUD', NZD: 'NZD',
  CHF: 'CHF', JPY: 'JPY', INR: 'INR', RUB: 'RUB', PLN: 'PLN', SEK: 'SEK',
  NOK: 'NOK', DKK: 'DKK', BRL: 'BRL', MXN: 'MXN', KRW: 'KRW',
  '$': 'USD', 'US$': 'USD', 'CA$': 'CAD', 'C$': 'CAD', 'AU$': 'AUD',
  'A$': 'AUD', 'NZ$': 'NZD', '€': 'EUR', '£': 'GBP', '₹': 'INR', '₽': 'RUB',
};
const AMOUNT = /(?<![\w.,])(?:(US\$|CA\$|C\$|AU\$|A\$|NZ\$|[$€£₹₽]|[A-Z]{3})\s*)?(\d+(?:(?:[.,'’]|[ \u00a0\u202f](?=\d{3}\b))\d+)*)(?:\s*([$€£₹₽]|[A-Z]{3}\b))?/g;
const TOTAL_LABEL = /\b(?:amount (?:paid|charged|due)|total(?: (?:paid|charged|due))?|charged|price|paid)\b|(?:итого|оплачено|сумма|списано)/i;

function parseMoney(text) {
  function candidates(line) {
    return [...line.matchAll(AMOUNT)].flatMap(([, prefix, amount, suffix]) => {
      const currency = CURRENCIES[suffix] ?? CURRENCIES[prefix];
      if (!currency) return [];
      const decimal = /[.,](\d{1,2})$/.exec(amount);
      const whole = (decimal ? amount.slice(0, decimal.index) : amount).replace(/\D/g, '');
      const price = Number(decimal ? `${whole}.${decimal[1]}` : whole);
      return Number.isFinite(price) && price <= 1e9 ? [{ price, currency }] : [];
    });
  }
  const lines = text.split(/\r?\n/);
  // Prefer final totals over item prices, VAT and promotional amounts.
  for (const [index, line] of lines.entries()) {
    const total = /^\s*(?:итого(?: к оплате)?|всего к оплате)\s*[:—-]?\s*(.*)$/i.exec(line);
    if (!total) continue;
    const value = candidates(total[1])[0] ?? (!total[1].trim() ? candidates(lines[index + 1] ?? '')[0] : null);
    if (value) return value;
  }
  for (const [index, line] of lines.entries()) {
    const label = TOTAL_LABEL.exec(line);
    if (!label || /subtotal|tax total|discount|refund/i.test(line.slice(0, label.index + label[0].length))) continue;
    const value = candidates(line.slice(label.index + label[0].length))[0]
      ?? (line.slice(label.index + label[0].length).trim().replace(/[:—-]/g, '') ? null : candidates(lines[index + 1] ?? '')[0]);
    if (value) return value;
  }
  return candidates(text)[0] ?? null;
}

const RUSSIAN_MONTHS = ['янв', 'фев', 'мар', 'апр', 'ма[йя]', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const RUSSIAN_DATE = new RegExp(
  `(?<!\\d)(\\d{1,2})\\s+(${RUSSIAN_MONTHS.join('|')})[а-яё]*\\.?\\s+(\\d{4})(?!\\d)`, 'i',
);

function readDate(text) {
  const russian = RUSSIAN_DATE.exec(text);
  if (russian) {
    const [, day, month, year] = russian;
    const index = RUSSIAN_MONTHS.findIndex(prefix => new RegExp(`^${prefix}$`, 'i').test(month));
    return readDate(`${year}-${String(index + 1).padStart(2, '0')}-${day.padStart(2, '0')}`);
  }
  const match = /\b(\d{4}-\d{2}-\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{1,2}\.\d{1,2}\.\d{4})\b/i.exec(text);
  if (!match) return null;
  let input = match[1];
  if (input.includes('.')) {
    const [day, month, year] = input.split('.');
    input = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  const parsed = new Date(/^\d{4}/.test(input) ? input : `${input} UTC`);
  if (!Number.isFinite(+parsed)) return null;
  const iso = parsed.toISOString().slice(0, 10);
  if (/^\d{4}/.test(input) ? iso !== input : Number(iso.slice(-2)) !== Number(input.match(/\s(\d{1,2})\b/)[1])) return null;
  return iso;
}

function knownProduct(value) {
  const text = value.toLowerCase();
  if (/(?:^|[^\p{L}\p{N}])start\s+на\s+кинопоиск[еа]?(?![\p{L}\p{N}])/iu.test(text)) return KNOWN_SERVICES.start;
  return SERVICES.find(([keyword]) => {
    if (keyword === 'start' && !/(?:подписк[аиу]|subscription(?: for)?)\s+start\b|\bstart\s+subscription/iu.test(text)) return false;
    const index = text.indexOf(keyword);
    return index >= 0 && !/[\p{L}\p{N}]/u.test(text[index - 1] ?? '')
      && !/[\p{L}\p{N}]/u.test(text[index + keyword.length] ?? '');
  })?.[1];
}

function identifyService(from, subject, body, tariff) {
  const sender = from.match(/[\w.+-]+@([\w.-]+)/)?.[1]?.toLowerCase() ?? '';
  const domainLabels = sender.split('.');
  const senderService = SERVICES.find(([keyword]) =>
    sender === keyword || sender.endsWith(`.${keyword}`) || domainLabels.includes(keyword));
  const product = body.split(/\r?\n/)
    .filter(line => /^\s*(?:подписка\s+|subscription\s+(?:for\s+)?)/i.test(line))
    .map(knownProduct).find(Boolean);
  const fromName = from.match(/^\s*"?([^<"@]+)"?\s*</)?.[1]?.trim();
  return knownProduct(tariff ?? '') ?? product ?? knownProduct(subject) ?? senderService?.[1] ?? (sender && {
    name: fromName && !/^(?:billing|payments|support|no.?reply|receipts)$/i.test(fromName)
      ? fromName.slice(0, 80) : sender,
    category: 'Other',
  });
}

function extractFrequency(text, tariff) {
  if (/\b(?:annual(?:ly)?|yearly|(?:every|per) year)\b|\/yr\b|ежегод|годов|раз в год/i.test(text)) return 'Yearly';
  if (/\b(?:quarterly|every (?:3|three) months)\b|ежеквартал/i.test(text)) return 'Quarterly';
  if (/\b(?:monthly|(?:every|per) month)\b|\/mo\b|ежемесяч|раз в месяц/i.test(text)) return 'Monthly';
  if (/\b(?:weekly|(?:every|per) week)\b|\/wk\b|еженедел/i.test(text)) return 'Weekly';
  const period = /(?:^|[^\p{L}\p{N}])1\s+(год|квартал|месяц|недел[яю])(?=$|[^\p{L}\p{N}])/iu.exec(tariff ?? '')?.[1]?.toLowerCase();
  return { год: 'Yearly', квартал: 'Quarterly', месяц: 'Monthly', неделя: 'Weekly', неделю: 'Weekly' }[period] ?? null;
}

const RECURRING = /\b(?:subscription|membership|recurring|auto[- ]?renew|billing cycle|renewal|renews|monthly plan|annual plan)\b|подписк|автопродлен/i;
const ONE_TIME = /\b(?:one[- ]time|rental|your order|gift card|day pass)\b|разовая/i;
const FAILED = /\b(?:payment failed|payment declined|charge declined|unable to charge|could not process|past due)\b|плат[её]ж отклон|не удалось списать/i;
const CANCELLED = /\b(?:(?:subscription|membership|plan) (?:was |has been |is )?cancell?ed|cancell?ed your (?:subscription|membership)|cancellation confirmation|subscription ended)\b|подписка отменена/i;
const UPCOMING = /\b(?:upcoming (?:renewal|charge|payment|invoice)|will (?:renew|be charged)|scheduled payment|renewal reminder|payment due)\b|будет списан|предстоящее списание/i;
const PAID = /\b(?:amount paid|payment (?:received|successful|confirmed)|(?:was|were) charged|paid on|paid invoice|your receipt|payment receipt|renewed successfully)\b|оплачено|кассовый чек|оплата прошла|оплата(?: подписки)? успешна/i;
const BILLING = /\b(?:receipt|invoice|payment|charged|billing|renewal|subscription|membership)\b|чек|сч[её]т|оплат|подписк/i;
const REFUND = /\b(?:refund (?:issued|processed|confirmation)|refunded|credit note)\b|возврат средств|возврат прихода/i;

export function parseReceipt(email) {
  const { from = '', subject = '', body = '', snippet = '', messageId } = email;
  const text = `${subject}\n${body || snippet}`;
  if (!BILLING.test(text) || REFUND.test(subject) || /кассовый чек\s*\/\s*возврат/i.test(text) || !BILLING.test(subject) && !PAID.test(text)) return null;
  const content = body || snippet;
  const tariff = /^[ \t]*\*?(?:тариф|период подписки)\*?[ \t]*:\*?[ \t]*([^\r\n]+)$/im.exec(content)?.[1];
  const forwardedHeaders = /^(?:fwd?|пересл(?:ано)?)[ \t]*:/i.test(subject) ? content.slice(0, 2400) : '';
  const originalFrom = /(?:^|[- \t])(?:From|От):[ \t]*([^\r\n]+<[^<>]+>)/im.exec(forwardedHeaders)?.[1];
  const service = identifyService(originalFrom ?? from, subject, content, tariff);
  if (!service) return null;
  const money = parseMoney(text);
  const frequency = extractFrequency(text, tariff);
  const cancelled = CANCELLED.test(text);
  const failed = FAILED.test(text);
  const upcoming = UPCOMING.test(subject) || UPCOMING.test(text) && !PAID.test(text);
  const recurring = Boolean(frequency) || RECURRING.test(text) || cancelled;
  const oneTime = ONE_TIME.test(subject) || ONE_TIME.test(text) && !recurring;
  const kind = cancelled ? 'cancelled' : failed ? 'failed' : upcoming ? 'upcoming'
    : money?.price > 0 && (PAID.test(text) || /\breceipt\b|чек/i.test(subject)) ? 'paid' : 'notice';
  if (kind === 'notice' && !money && !frequency) return null;

  const received = new Date(email.date || NaN);
  const receivedAt = Number.isFinite(+received) ? received.toISOString() : '';
  const forwardedDate = /^[ \t]*(?:Date|Дата):[ \t]*([^\r\n]+)/im.exec(forwardedHeaders)?.[1];
  const paymentDate = /(?:paid on|(?:charge|payment|transaction|receipt) date|дата (?:платежа|оплаты)|(?:^|\n)\s*когда)\s*[:–-]?\s*([^\n]{1,48})/i.exec(text);
  const nextDate = /(?:next (?:billing|payment|charge|renewal)(?: date)?|renewal date|renews? on|will be charged on|следующее списание|дата продления)\s*[:–-]?\s*([^\n]{1,48})/i.exec(text);
  const transaction = /(?:\b(?:receipt|order|invoice|transaction|payment)\s*(?:id|no\.|number|#)|(?:чек|заказ)\s*№)\s*[:#]?\s*([\w-]{3,48})/i.exec(text)?.[1]?.toLowerCase();
  return {
    service, messageId, kind, recurring: recurring && !oneTime, oneTime, frequency,
    money, transaction: transaction ?? null, receivedAt,
    date: paymentDate && readDate(paymentDate[1]) || forwardedDate && readDate(forwardedDate) || receivedAt.slice(0, 10) || null,
    nextDate: nextDate && readDate(nextDate[1]),
  };
}

const DAY = 86_400_000;
const CADENCES = {
  Weekly: [6, 8], Monthly: [27, 33], Quarterly: [87, 94], Yearly: [360, 370],
};

function inferFrequency(charges, minimum) {
  const latest = charges.at(-1);
  const dates = [...new Set(charges.filter(charge => charge.money.price === latest.money.price).map(charge => charge.date).filter(Boolean))].reverse();
  if (dates.length < minimum) return null;
  const gaps = dates.slice(1, minimum).map((date, index) => (Date.parse(dates[index]) - Date.parse(date)) / DAY);
  return Object.entries(CADENCES).find(([, [min, max]]) => gaps.every(gap => gap >= min && gap <= max))?.[0] ?? null;
}

export function addCycle(date, frequency, anchor = date) {
  if (!date) return null;
  const next = new Date(date);
  if (frequency === 'Weekly') next.setUTCDate(next.getUTCDate() + 7);
  else {
    const months = { Monthly: 1, Quarterly: 3, Yearly: 12 }[frequency];
    if (!months) return null;
    const day = new Date(anchor).getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + months);
    const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
    next.setUTCDate(Math.min(day, lastDay));
  }
  return next.toISOString().slice(0, 10);
}

function deduplicate(items) {
  const transactions = new Set();
  const payments = new Set();
  const paymentKey = item => item.date && `${item.date}|${item.money.price}|${item.money.currency}`;
  const withReferences = new Set(items.filter(item => item.kind === 'paid' && item.transaction).map(paymentKey));
  return items.filter(item => {
    if (item.kind !== 'paid') return true;
    if (item.transaction) {
      if (transactions.has(item.transaction)) return false;
      transactions.add(item.transaction);
      return true;
    }
    const key = paymentKey(item);
    if (!key) return true;
    if (withReferences.has(key) || payments.has(key)) return false;
    payments.add(key);
    return true;
  });
}

export function summarizeReceipts(receipts) {
  const groups = new Map();
  const seen = new Set();
  for (const item of receipts) {
    if (item.messageId && seen.has(item.messageId)) continue;
    if (item.messageId) seen.add(item.messageId);
    const key = item.service.name.toLowerCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  const results = [];
  for (const [key, items] of groups) {
    const currencies = new Set(items.flatMap(item => item.money ? [item.money.currency] : []));
    if (!currencies.size) currencies.add(null);
    for (const currency of currencies) {
      for (const oneTime of [false, true]) {
        const sorted = items.filter(item =>
          item.oneTime === oneTime && (item.money ? item.money.currency === currency : currencies.size === 1))
          .sort((a, b) => a.receivedAt.localeCompare(b.receivedAt) || (a.messageId ?? '').localeCompare(b.messageId ?? ''));
        const records = deduplicate(sorted);
        if (!records.length) continue;
        const charges = records.filter(record => record.kind === 'paid');
        const byDate = [...charges].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
        const first = byDate[0];
        const last = byDate.at(-1);
        const explicit = records.some(record => record.recurring);
        const inferred = !oneTime && charges.length >= (explicit ? 2 : 3)
          ? inferFrequency(byDate, explicit ? 2 : 3) : null;
        const recurring = !oneTime && Boolean(explicit || inferred);

        if (!recurring) {
          for (const charge of charges) {
            results.push({
              id: `${key}|${currency}|${charge.messageId ?? results.length}`,
              ...charge.service, ...charge.money, is_recurring: false, status: 'active',
              gmail_message_id: charge.messageId, last_charge_date: charge.date,
            });
          }
          continue;
        }

        const latest = records.at(-1);
        const latestSignal = records.findLast(item => ['cancelled', 'failed', 'paid'].includes(item.kind));
        const status = latestSignal?.kind === 'cancelled' ? 'cancelled' : latestSignal?.kind === 'failed' ? 'payment_issue' : 'active';
        const billable = records.filter(item => item.kind !== 'cancelled');
        const frequency = billable.findLast(item => item.frequency)?.frequency ?? inferred;
        const explicitNext = billable.findLast(item => item.nextDate && item.nextDate > (last?.date ?? '')
          && item.receivedAt >= (last?.receivedAt ?? ''))?.nextDate;
        const previousDate = byDate.findLast(charge => charge.date && charge.date < last?.date)?.date;
        const anchor = previousDate && addCycle(previousDate, frequency) === last?.date ? previousDate : last?.date;
        const forecast = status === 'active' ? explicitNext ?? addCycle(last?.date, frequency, anchor) : null;

        results.push({
          id: `${key}|${currency ?? 'unknown'}`, ...latest.service, is_recurring: true, status,
          price: (last?.money ?? billable.findLast(item => item.money)?.money)?.price ?? null,
          currency, frequency: frequency ?? 'Unknown', renewal_date: forecast,
          renewal_is_estimate: Boolean(forecast && !explicitNext),
          gmail_message_id: latest.messageId ?? null,
          first_charge_date: first?.date ?? null, last_charge_date: last?.date ?? null,
          total_charges: charges.length, failed_charges: records.filter(item => item.kind === 'failed').length,
          total_spent: Math.round(charges.reduce((sum, item) => sum + item.money.price, 0) * 100) / 100,
        });
      }
    }
  }
  return results;
}

export function extractSubscriptions(emails) {
  return summarizeReceipts(emails.map(parseReceipt).filter(Boolean));
}
