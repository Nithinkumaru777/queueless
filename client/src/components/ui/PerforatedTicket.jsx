import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function PerforatedTicket({
  children,
  headerLeft = 'DEPT. OF HEALTH & FAMILY WELFARE · GOVT. OF KARNATAKA',
  headerRight = 'OPD SLIP',
  footerStub = null,
  printing = false,
  tone = 'paper',
  className = '',
}) {
  const reduceMotion = useReducedMotion();

  const bgClass =
    tone === 'marigold'
      ? 'bg-paper-light text-ink border-marigold ring-4 ring-marigold/20'
      : tone === 'dark'
        ? 'bg-ink text-paper-light border-line-dark'
        : 'bg-paper-light text-ink border-line';

  return (
    <motion.article
      initial={
        reduceMotion
          ? { opacity: 0 }
          : printing
            ? { y: -56, opacity: 0, clipPath: 'inset(0 0 100% 0)' }
            : { y: 16, opacity: 0 }
      }
      animate={
        reduceMotion
          ? { opacity: 1 }
          : printing
            ? { y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)' }
            : { y: 0, opacity: 1 }
      }
      transition={{
        duration: printing ? 0.68 : 0.38,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`relative overflow-hidden rounded-2xl border shadow-slip-lift ${bgClass} ${className}`}
    >
      {/* Top Carbon Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-solid border-line px-5 py-2.5">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
          {headerLeft}
        </span>
        <span className="font-mono text-[10px] font-bold uppercase tracking-stamp text-signal">
          {headerRight}
        </span>
      </div>

      {/* Main Ticket Body */}
      <div className="p-5 sm:p-7">{children}</div>

      {/* Tear-Off Counterfoil Stub */}
      {footerStub && (
        <div className="ticket-tear-line bg-paper-deep/55 px-5 py-3.5 sm:px-7">
          {footerStub}
        </div>
      )}
    </motion.article>
  );
}
