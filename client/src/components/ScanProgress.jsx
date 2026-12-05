import { motion } from 'framer-motion';

export default function ScanProgress() {
  return (
    <div className="max-w-lg mx-auto py-16" role="status">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-surface-raised border border-surface-border rounded-2xl p-8 text-center"
      >
        <div aria-hidden="true" className="w-12 h-12 mx-auto mb-6 rounded-full border-2 border-accent-coral border-t-transparent animate-spin" />
        <h3 className="font-display text-lg font-semibold text-text-primary">Syncing Gmail</h3>
        <p className="mt-2 text-sm text-text-secondary">Finding receipts and checking for recurring charges.</p>
      </motion.div>
    </div>
  );
}
