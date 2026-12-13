import test from 'node:test';
import assert from 'node:assert/strict';
import { addCycle, extractSubscriptions, parseReceipt } from '../netlify/shared/extract.mjs';
import { demoScan } from '../client/src/data/demoSubscriptions.js';

function mail(id, date, subject, body, from = 'Netflix <billing@netflix.com>') {
  return { messageId: id, date: `${date}T12:00:00Z`, from, subject, body };
}

test('reads labelled totals, currency, charge date, merchant, and cadence', () => {
  const receipt = parseReceipt(mail('1', '2026-03-02', 'Netflix subscription receipt',
    'Monthly plan\nSubtotal: €1.100,00\nTax: €134,50\nAmount paid: 1.234,50 EUR\nPayment date: 2026-02-28'));
  assert.deepEqual(receipt.money, { price: 1234.5, currency: 'EUR' });
  assert.equal(receipt.date, '2026-02-28');
  assert.equal(receipt.service.name, 'Netflix');
  assert.equal(receipt.frequency, 'Monthly');
  assert.equal(receipt.kind, 'paid');
});

test('parses a localised receipt with a grouped price', () => {
  const receipt = parseReceipt(mail('ru', '2026-03-02', 'Чек об оплате подписки',
    'Ежемесячная подписка\nОплачено: 1 490,50 ₽\nДата оплаты: 28.02.2026', 'Пример <billing@example.org>'));
  assert.deepEqual(receipt.money, { price: 1490.5, currency: 'RUB' });
  assert.equal(receipt.date, '2026-02-28');
  assert.equal(receipt.frequency, 'Monthly');
  assert.equal(receipt.service.name, 'Пример');
});

test('deduplicates message IDs, receipt IDs, and a same-day forwarded copy', () => {
  const first = mail('m1', '2026-01-31', 'Netflix subscription receipt', 'Monthly plan\nAmount paid: $9.99\nInvoice # INV-001');
  const second = mail('m2', '2026-02-28', 'Netflix subscription receipt', 'Monthly plan\nAmount paid: USD 11.99\nInvoice # INV-002');
  const [result] = extractSubscriptions([
    second, first, first, { ...first, messageId: 'resend', date: '2026-02-01T10:00:00Z' },
    { ...second, messageId: 'forwarded', body: 'Monthly plan\nAmount paid: USD 11.99' },
  ]);
  assert.equal(result.total_charges, 2);
  assert.equal(result.total_spent, 21.98);
  assert.equal(result.price, 11.99);
  assert.equal(result.last_charge_date, '2026-02-28');
});

test('counts distinct receipt numbers with the same date and amount', () => {
  const receipts = ['INV-103', 'INV-104'].map((id, i) => mail(`m${i}`, '2026-02-28', 'Netflix subscription receipt',
    `Monthly plan\nAmount paid: USD 11.99\nInvoice # ${id}`));
  receipts.unshift(mail('duplicate', '2026-02-28', 'Netflix subscription receipt', 'Monthly plan\nAmount paid: USD 11.99'));
  assert.equal(extractSubscriptions(receipts)[0].total_charges, 2);
});

test('upcoming notices are not charges and cancellation suppresses the forecast', () => {
  const paid = mail('1', '2026-01-31', 'Netflix subscription receipt', 'Monthly plan\nAmount paid: USD 11.99');
  const notice = mail('2', '2026-02-18', 'Upcoming Netflix renewal', 'Next billing date: February 28, 2026\nAmount due: $11.99');
  const [active] = extractSubscriptions([notice, paid]);
  assert.equal(active.renewal_date, '2026-02-28');
  assert.equal(active.renewal_is_estimate, false);
  assert.equal(active.total_charges, 1);
  const cancelled = mail('3', '2026-02-21', 'Netflix subscription was cancelled', 'Subscription ended');
  const [inactive] = extractSubscriptions([paid, notice, cancelled]);
  assert.equal(inactive.status, 'cancelled');
  assert.equal(inactive.renewal_date, null);
  const restarted = { ...paid, messageId: '4', date: '2026-03-02T00:00:00Z' };
  const [restored] = extractSubscriptions([paid, cancelled, restarted]);
  assert.equal(restored.status, 'active');
  assert.equal(restored.renewal_date, '2026-04-02');
});

test('failed payments and refund notices do not inflate successful charges', () => {
  const [result] = extractSubscriptions([
    mail('1', '2026-01-01', 'Netflix subscription receipt', 'Amount paid: $10.00\nMonthly subscription'),
    mail('2', '2026-02-01', 'Netflix payment failed', 'We were unable to charge $10.00'),
    mail('3', '2026-02-03', 'Netflix refund processed', 'Amount paid: $10.00'),
  ]);
  assert.equal(result.status, 'payment_issue');
  assert.equal(result.total_charges, 1);
  assert.equal(result.total_spent, 10);
  assert.equal(result.failed_charges, 1);
  assert.equal(result.renewal_date, null);
});

test('infers a regular cadence, keeps currencies separate, and leaves rentals as one-offs', () => {
  const recurring = ['2025-12-31', '2026-01-31', '2026-02-28'].map((date, i) =>
    mail(`receipt${i}`, date, 'Your Netflix receipt', 'Amount paid: $10.00'));
  const rental = mail('rental', '2026-02-24', 'Netflix rental receipt', 'Amount paid: $3.50');
  const otherCurrency = mail('gbp', '2026-02-24', 'Netflix subscription receipt', 'Monthly plan\nAmount paid: GBP 12.50');
  const results = extractSubscriptions([...recurring, rental, otherCurrency]);
  const usd = results.find(item => item.currency === 'USD' && item.is_recurring);
  assert.equal(usd.frequency, 'Monthly');
  assert.equal(usd.renewal_is_estimate, true);
  assert.equal(usd.renewal_date, '2026-03-31');
  assert.equal(usd.total_spent, 30);
  assert.equal(results.find(item => item.currency === 'GBP').total_spent, 12.5);
  assert.equal(results.find(item => !item.is_recurring).price, 3.5);
});

test('clamps a forecast to month end and supports leap-year and quarterly billing', () => {
  assert.equal(addCycle('2024-01-31', 'Monthly'), '2024-02-29');
  assert.equal(addCycle('2024-02-29', 'Yearly'), '2025-02-28');
  assert.equal(addCycle('2026-01-31', 'Quarterly'), '2026-04-30');
  assert.equal(addCycle('2026-02-28', 'Weekly'), '2026-03-07');
});

test('demo passes synthetic receipts through the parser', () => {
  const { emailsScanned, subscriptions } = demoScan(new Date('2026-12-05T00:00:00Z'));
  assert.equal(emailsScanned, 11);
  assert.equal(subscriptions.filter(result => result.is_recurring).length, 5);
  assert.equal(subscriptions.find(result => result.name === 'Netflix').total_charges, 2);
  assert.equal(subscriptions.find(result => result.name === 'Spotify').currency, 'EUR');
  assert.equal(subscriptions.find(result => result.name === 'Figma').status, 'payment_issue');
  assert.ok(subscriptions.every(result => !result.gmail_message_id));
});

test('keeps forwarded Russian subscription receipts from different services separate', () => {
  const forwarded = 'Forwarder <forwarder@example.test>';
  const yandex = mail('yandex-forward', '2026-12-06', 'Fwd: Чек + подарок', [
    'Date: ср, 25 нояб. 2026 г. в 05:58',
    'Кассовый чек / Приход',
    'Подписка Яндекс Плюс 449.00 ₽',
    'Итого 449.00 ₽',
    'Подарок на 1 месяц',
  ].join('\n'), forwarded);
  const hirehi = mail('hirehi-forward', '2026-12-06', 'Fwd: Подписка активна', [
    'Date: вт, 11 авг. 2026 г. в 00:40',
    'Оплата подписки успешна',
    '*Тариф:* HireHi PRO - 1 месяц',
    '*Сумма:* 499 ₽',
  ].join('\n'), forwarded);
  const subscriptions = Object.fromEntries(extractSubscriptions([yandex, hirehi]).map(item => [item.name, item]));
  assert.equal(subscriptions['Яндекс Плюс'].price, 449);
  assert.equal(subscriptions['Яндекс Плюс'].last_charge_date, '2026-11-25');
  assert.equal(subscriptions['Яндекс Плюс'].frequency, 'Unknown');
  assert.equal(subscriptions['Яндекс Плюс'].renewal_date, null);
  assert.equal(subscriptions.HireHi.price, 499);
  assert.equal(subscriptions.HireHi.total_charges, 1);
  assert.equal(subscriptions.HireHi.frequency, 'Monthly');
  assert.equal(subscriptions.HireHi.last_charge_date, '2026-08-11');
  assert.equal(subscriptions.HireHi.renewal_date, '2026-09-11');
});

test('Russian fiscal receipt identifies the purchased add-on rather than the merchant', () => {
  const body = 'Кассовый чек / Приход\nООО ЯНДЕКС ПЛЮС\nКогда\n11 дек 2026 15:16\nСколько\n499.00 ₽\nПодписка START на Кинопоиске 499.00 ₽ × 1.000 = 499.00 ₽\nВ том числе НДС 22% 89.98 ₽\nИтого 499.00 ₽';
  const email = mail('start', '2026-12-12', 'Чек + (1) подарок', body, 'Яндекс Плюс <noreply@check.yandex.ru>');
  const [result] = extractSubscriptions([email]);
  assert.equal(result.name, 'START');
  assert.equal(result.price, 499);
  assert.equal(result.last_charge_date, '2026-12-11');
  assert.equal(result.frequency, 'Unknown');
  assert.equal(result.renewal_date, null);
  assert.equal(result.total_charges, 1);
  assert.equal(extractSubscriptions([{ ...email, body: body.replace('Приход', 'Возврат прихода') }]).length, 0);
  const previous = { ...email, messageId: 'previous', date: '2026-11-11T12:00:00Z', body: body.replace('11 дек', '11 ноя') };
  assert.equal(extractSubscriptions([previous, email])[0].frequency, 'Monthly');
});
