import { motion } from 'framer-motion';
import { getCategoryColor } from '../utils/categories';
import { monthlyPrice, formatCurrency, sumByCurrency } from '../utils/formatters';

export default function CategoryBreakdown({ subscriptions }) {
  const active = subscriptions.filter(sub => sub.status === 'active');
  const categories = [...new Set(active.map(sub => sub.category))].sort();
  const totals = new Map(sumByCurrency(active, sub => monthlyPrice(sub.price, sub.frequency)));
  const rows = categories.flatMap(category =>
    sumByCurrency(active.filter(sub => sub.category === category), sub => monthlyPrice(sub.price, sub.frequency))
      .filter(([, amount]) => amount > 0)
      .map(([currency, amount]) => ({ category, currency, amount }))
  );

  if (!rows.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.5 }}
      className="bg-surface-raised border border-surface-border rounded-xl p-6 mb-8"
    >
      <h3 className="font-display text-lg font-semibold text-text-primary mb-5">
        Spend by Category
      </h3>

      <div className="space-y-4">
        {rows.map(({ category, currency, amount }, i) => {
          const color = getCategoryColor(category);
          const width = (amount / totals.get(currency)) * 100;

          return (
            <motion.div
              key={`${category}-${currency}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.05, duration: 0.4 }}
            >
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-text-secondary text-sm font-body">{category}</span>
                <span className="font-mono text-sm font-medium" style={{ color }}>
                  {formatCurrency(amount, currency)}/mo
                </span>
              </div>
              <div className="h-3 bg-surface-overlay rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${width}%` }}
                  transition={{ delay: 0.5 + i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${color}, ${color}CC)` }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
