import React from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// Helper functions to trigger paper-slip toasts
export const slipToast = {
  success(title, subtitle = '') {
    return toast.custom(
      (t) => <SlipToastCard toastObj={t} tone="teal" stamp="ISSUED" title={title} subtitle={subtitle} />,
      { duration: 3800 }
    );
  },
  error(title, subtitle = '') {
    return toast.custom(
      (t) => <SlipToastCard toastObj={t} tone="signal" stamp="ALERT" title={title} subtitle={subtitle} />,
      { duration: 4500 }
    );
  },
  called(title, subtitle = '') {
    return toast.custom(
      (t) => (
        <SlipToastCard
          toastObj={t}
          tone="marigold"
          stamp="NOW SERVING"
          title={title}
          subtitle={subtitle}
        />
      ),
      { duration: 5500 }
    );
  },
  info(title, subtitle = '') {
    return toast.custom(
      (t) => <SlipToastCard toastObj={t} tone="ink" stamp="NOTICE" title={title} subtitle={subtitle} />,
      { duration: 3400 }
    );
  },
};

function SlipToastCard({ toastObj, tone, stamp, title, subtitle }) {
  const toneStyles = {
    teal: 'border-teal bg-paper-light text-ink',
    signal: 'border-signal bg-paper-light text-ink',
    marigold: 'border-ink bg-marigold text-ink',
    ink: 'border-ink bg-paper-light text-ink',
  };

  const stampStyles = {
    teal: 'text-teal border-teal',
    signal: 'text-signal border-signal',
    marigold: 'text-ink border-ink bg-paper-light/60',
    ink: 'text-ink border-ink',
  };

  return (
    <AnimatePresence>
      {toastObj.visible && (
        <motion.div
          initial={{ opacity: 0, y: -38, rotate: -1 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, y: -24, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          role="status"
          aria-live="polite"
          className={`perforated-bottom pointer-events-auto relative w-full max-w-sm border-2 px-4 py-3.5 shadow-slip-lift ${toneStyles[tone] || toneStyles.ink}`}
        >
          {/* Top printer slot bar */}
          <div className="mb-2 flex items-center justify-between border-b border-dashed border-line pb-1.5">
            <span
              className={`inline-block border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-stamp ${stampStyles[tone]}`}
            >
              {stamp}
            </span>
            <button
              type="button"
              onClick={() => toast.dismiss(toastObj.id)}
              className="font-mono text-[11px] uppercase tracking-wider text-ink-muted hover:text-ink"
              aria-label="Dismiss notification"
            >
              [TEAR ×]
            </button>
          </div>
          <p className="font-sans text-sm font-bold leading-snug text-ink">{title}</p>
          {subtitle && (
            <p className="mt-0.5 font-mono text-xs text-ink-soft">{subtitle}</p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function TokenToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={12}
      containerStyle={{
        top: 74,
        right: 18,
      }}
    />
  );
}
