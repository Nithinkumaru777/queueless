import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const STATUS_CONFIG = {
  serving: {
    text: 'NOW SERVING',
    color: 'text-signal border-signal bg-signal/10',
    rotate: -3.5,
  },
  waiting: {
    text: 'IN QUEUE',
    color: 'text-teal border-teal bg-teal/10',
    rotate: -2,
  },
  done: {
    text: 'DONE',
    color: 'text-teal border-teal bg-teal/10',
    rotate: -4,
  },
  skipped: {
    text: 'SKIPPED',
    color: 'text-marigold-deep border-marigold-deep bg-marigold/20',
    rotate: 3,
  },
  cancelled: {
    text: 'CANCELLED',
    color: 'text-ink-muted border-ink-muted bg-line/40',
    rotate: 2.5,
  },
  open: {
    text: 'COUNTER OPEN',
    color: 'text-teal border-teal bg-teal/10',
    rotate: -1.5,
  },
  paused: {
    text: 'PAUSED',
    color: 'text-marigold-deep border-marigold-deep bg-marigold/25',
    rotate: 2,
  },
  closed: {
    text: 'CLOSED',
    color: 'text-ink-muted border-ink-muted bg-line/35',
    rotate: -2,
  },
  near: {
    text: 'YOUR TURN NEAR',
    color: 'text-ink border-ink bg-marigold',
    rotate: -2.5,
  },
};

export default function RubberStamp({
  status = 'waiting',
  label,
  size = 'sm',
  className = '',
}) {
  const reduceMotion = useReducedMotion();
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.waiting;
  const text = label || cfg.text;

  const sizeClass =
    size === 'lg'
      ? 'text-xs sm:text-sm px-3 py-1 border-[2.5px]'
      : size === 'xs'
        ? 'text-[9px] px-1.5 py-0.5 border'
        : 'text-[10px] sm:text-[11px] px-2.5 py-0.5 border-2';

  return (
    <motion.span
      key={`${status}-${text}`}
      initial={reduceMotion ? { opacity: 0 } : { scale: 1.55, opacity: 0, rotate: cfg.rotate * 2 }}
      animate={{ scale: 1, opacity: 1, rotate: cfg.rotate }}
      transition={{ type: 'spring', stiffness: 460, damping: 22 }}
      className={`rubber-stamp select-none ${sizeClass} ${cfg.color} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {text}
    </motion.span>
  );
}
