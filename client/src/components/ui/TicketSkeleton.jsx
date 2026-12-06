import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function TicketSkeleton({ lines = 3, label = 'PRINTING TOKEN SLIP' }) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="status"
      aria-label={label}
      className="relative overflow-hidden rounded-slip border border-line rounded-xl bg-ink p-3"
    >
      {/* Thermal Printer Slot Header */}
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="font-mono text-[10px] tracking-stamp text-paper/80">{label}</span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-marigold">
          <span className="h-2 w-2 rounded-full bg-marigold" />
          FEED
        </span>
      </div>

      {/* Slot Opening */}
      <div className="h-2.5 w-full rounded-full bg-ink-card shadow-inner" />

      {/* Emerging Paper Slip */}
      <motion.div
        initial={reduceMotion ? { opacity: 0.85 } : { y: -18, opacity: 0.7 }}
        animate={
          reduceMotion
            ? { opacity: 1 }
            : {
                y: [-10, 0, -6],
                opacity: [0.78, 1, 0.84],
              }
        }
        transition={
          reduceMotion
            ? { duration: 0.2 }
            : { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
        }
        className="perforated-bottom mx-1 -mt-1 bg-paper-light px-4 py-5 text-ink"
      >
        <div className="mb-3 flex items-center justify-between border-b border-solid border-line pb-2">
          <div className="h-3 w-24 bg-line/70" />
          <div className="h-4 w-14 border border-line bg-paper-deep" />
        </div>
        <div className="mb-4 h-9 w-36 bg-line/65" />
        <div className="space-y-2">
          {Array.from({ length: lines }).map((_, idx) => (
            <div
              key={idx}
              className="h-2.5 bg-line/60"
              style={{ width: `${88 - idx * 16}%` }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
