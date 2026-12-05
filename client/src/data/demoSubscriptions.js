import { extractSubscriptions } from '../../../netlify/shared/extract.mjs';

function dateOffset(now, days) {
  return new Date(now.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

export function demoEmails(now = new Date()) {
  const date = days => dateOffset(now, days);
  const email = (messageId, from, day, subject, body) => ({
    messageId, from: `billing@${from}.example`, date: `${date(day)}T12:00:00Z`, subject, body,
  });
  const netflix = email('netflix-2', 'netflix', -6, 'Your Netflix subscription receipt',
    'Monthly plan\nAmount paid: USD 15.49\nReceipt # NET-002');
  return [
    netflix,
    { ...netflix, messageId: 'netflix-copy', date: `${date(-5)}T12:00:00Z` },
    email('netflix-1', 'netflix', -36, 'Your Netflix subscription receipt', 'Monthly plan\nAmount paid: USD 15.49\nReceipt # NET-001'),
    email('spotify-1', 'spotify', -11, 'Your Spotify subscription receipt', 'Monthly plan\nAmount paid: 10,99 EUR'),
    email('spotify-next', 'spotify', -3, 'Upcoming Spotify renewal', `Next billing date: ${date(19)}\nAmount due: €10,99`),
    email('notion-1', 'notion', -142, 'Your Notion subscription receipt', 'Yearly plan\nAmount paid: GBP 96.00'),
    email('figma-1', 'figma', -78, 'Your Figma subscription receipt', 'Monthly plan\nAmount paid: USD 15.00'),
    email('figma-2', 'figma', -40, 'Figma payment failed', 'We were unable to charge USD 15.00.'),
    email('disney-1', 'disneyplus', -53, 'Your Disney+ subscription receipt', 'Monthly plan\nAmount paid: US$ 9.99'),
    email('disney-2', 'disneyplus', -21, 'Your Disney+ subscription was cancelled', 'Subscription ended.'),
    email('rental-1', 'youtube', -8, 'Your YouTube rental receipt', 'Amount paid: USD 3.99'),
  ];
}

export function demoScan(now = new Date()) {
  const emails = demoEmails(now);
  return {
    emailsScanned: emails.length,
    subscriptions: extractSubscriptions(emails).map(item => ({ ...item, gmail_message_id: null })),
    lastScanned: now.toISOString(),
  };
}
