export function formatCurrency(amount, currency) {
  if (amount == null) return '--';
  return currency
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'code' }).format(amount)
    : new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
}

export function monthlyPrice(price, frequency) {
  if (price == null) return null;
  if (frequency === 'Yearly') return price / 12;
  if (frequency === 'Quarterly') return price / 3;
  if (frequency === 'Weekly') return price * 52 / 12;
  return frequency === 'Monthly' ? price : null;
}

export function formatDate(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function sumByCurrency(items, amountFor) {
  const sums = new Map();
  for (const item of items) {
    const amount = amountFor(item);
    if (!item.currency || amount == null) continue;
    sums.set(item.currency, (sums.get(item.currency) ?? 0) + amount);
  }
  return [...sums].sort(([a], [b]) => a.localeCompare(b));
}
