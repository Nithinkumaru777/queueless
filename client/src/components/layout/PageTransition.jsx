import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function PageTransition({ children }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
    >
      {/* Subtle paper-edge wipe bar on route mount */}
      <motion.div
         aria-hidden="true"
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: 0.42, ease: [0.65, 0, 0.35, 1] }}
        style={{ transformOrigin: '100% 50%' }}
        className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-1 bg-signal"
      />
      {children}
    </motion.div>
  );
}
