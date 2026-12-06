import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

// Solid status pills: readable on white cards and on the navy TV board alike.
// `key` is the translation key in utils/translations.js.
const STATUS_CONFIG = {
  serving: { key: 'serving', color: 'bg-signal text-paper-light' },
  waiting: { key: 'waitingStamp', color: 'bg-teal text-paper-light' },
  done: { key: 'done', color: 'bg-marigold-deep text-paper-light' },
  skipped: { key: 'skipped', color: 'bg-ink-muted text-paper-light' },
  cancelled: { key: 'cancelled', color: 'bg-line text-ink-soft' },
  open: { key: 'open', color: 'bg-marigold-deep text-paper-light' },
  paused: { key: 'paused', color: 'bg-ink-muted text-paper-light' },
  closed: { key: 'closed', color: 'bg-line text-ink-soft' },
  near: { key: 'nearStamp', color: 'bg-marigold text-ink' },
};

export default function RubberStamp({ status = 'waiting', label, size = 'sm', className = '' }) {
  const reduceMotion = useReducedMotion();
  const { t } = useLanguage();
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.waiting;
  const text = label || t(cfg.key);

  const sizeClass =
    size === 'lg'
      ? 'text-xs sm:text-sm px-3 py-1'
      : size === 'xs'
        ? 'text-[10px] px-2 py-0.5'
        : 'text-[11px] px-2.5 py-0.5';

  return (
    <motion.span
      key={`${status}-${text}`}
      initial={reduceMotion ? { opacity: 0 } : { scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={`inline-flex select-none items-center gap-1.5 whitespace-nowrap rounded-full font-semibold uppercase tracking-wide ${sizeClass} ${cfg.color} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {text}
    </motion.span>
  );
}
