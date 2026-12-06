import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

function useIconDraw() {
  const reduceMotion = useReducedMotion();
  const [drawKey, setDrawKey] = useState(0);
  const triggerRedraw = () => {
    if (!reduceMotion) setDrawKey((k) => k + 1);
  };
  const pathProps = reduceMotion
    ? {}
    : {
        initial: { pathLength: 0, opacity: 0.4 },
        animate: { pathLength: 1, opacity: 1 },
        transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
      };
  return { drawKey, triggerRedraw, pathProps, reduceMotion };
}

export function MedicalCrossIcon({ className = 'w-5 h-5' }) {
  const { drawKey, triggerRedraw, pathProps } = useIconDraw();
  return (
    <svg
      onMouseEnter={triggerRedraw}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        key={drawKey}
        d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"
        {...pathProps}
      />
    </svg>
  );
}

export function ClockTickIcon({ className = 'w-5 h-5' }) {
  const { drawKey, triggerRedraw, pathProps, reduceMotion } = useIconDraw();
  return (
    <svg
      onMouseEnter={triggerRedraw}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.circle key={`c-${drawKey}`} cx="12" cy="12" r="9" {...pathProps} />
      <motion.line x1="12" y1="12" x2="12" y2="7.5" {...pathProps} />
      <motion.g
        style={{ originX: '12px', originY: '12px' }}
        animate={reduceMotion ? undefined : { rotate: [0, 90, 180, 270, 360] }}
        transition={
          reduceMotion
            ? undefined
            : { duration: 8, repeat: Infinity, ease: 'linear' }
        }
      >
        <line x1="12" y1="12" x2="15.5" y2="13.5" />
      </motion.g>
    </svg>
  );
}

export function StethoscopeIcon({ className = 'w-5 h-5' }) {
  const { drawKey, triggerRedraw, pathProps, reduceMotion } = useIconDraw();
  return (
    <motion.svg
      onMouseEnter={triggerRedraw}
      animate={reduceMotion ? undefined : { rotate: [-2.5, 2.5, -2.5] }}
      transition={reduceMotion ? undefined : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        key={`p1-${drawKey}`}
        d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"
        {...pathProps}
      />
      <motion.path
        key={`p2-${drawKey}`}
        d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"
        {...pathProps}
      />
      <motion.circle key={`c-${drawKey}`} cx="20" cy="10" r="2" {...pathProps} />
    </motion.svg>
  );
}

export function BellRingIcon({ className = 'w-5 h-5', ringing = false }) {
  const { drawKey, triggerRedraw, pathProps, reduceMotion } = useIconDraw();
  return (
    <motion.svg
      onMouseEnter={triggerRedraw}
      animate={
        !reduceMotion && ringing
          ? { rotate: [0, -14, 14, -10, 10, 0] }
          : undefined
      }
      transition={
        !reduceMotion && ringing
          ? { duration: 1.1, repeat: Infinity, repeatDelay: 1.4 }
          : undefined
      }
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        key={`b1-${drawKey}`}
        d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"
        {...pathProps}
      />
      <motion.path key={`b2-${drawKey}`} d="M10.3 21a1.94 1.94 0 0 0 3.4 0" {...pathProps} />
    </motion.svg>
  );
}

export function TicketSlipIcon({ className = 'w-5 h-5' }) {
  const { drawKey, triggerRedraw, pathProps } = useIconDraw();
  return (
    <svg
      onMouseEnter={triggerRedraw}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        key={`t1-${drawKey}`}
        d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"
        {...pathProps}
      />
      <motion.path key={`t2-${drawKey}`} d="M13 5v2M13 17v2M13 11v2" {...pathProps} />
    </svg>
  );
}

export function HospitalBuildingIcon({ className = 'w-5 h-5' }) {
  const { drawKey, triggerRedraw, pathProps } = useIconDraw();
  return (
    <svg
      onMouseEnter={triggerRedraw}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path key={`h1-${drawKey}`} d="M3 21h18" {...pathProps} />
      <motion.path key={`h2-${drawKey}`} d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" {...pathProps} />
      <motion.path key={`h3-${drawKey}`} d="M12 7v4M10 9h4" {...pathProps} />
      <motion.path key={`h4-${drawKey}`} d="M9 21v-5h6v5" {...pathProps} />
    </svg>
  );
}

export function TvBoardIcon({ className = 'w-5 h-5' }) {
  const { drawKey, triggerRedraw, pathProps } = useIconDraw();
  return (
    <svg
      onMouseEnter={triggerRedraw}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.rect key={`r-${drawKey}`} x="2" y="4" width="20" height="14" rx="2" {...pathProps} />
      <motion.path key={`p-${drawKey}`} d="M8 21h8M12 18v3M7 9h4M7 13h10" {...pathProps} />
    </svg>
  );
}

export function SpeakerWaveIcon({ className = 'w-5 h-5', muted = false }) {
  const { drawKey, triggerRedraw, pathProps } = useIconDraw();
  return (
    <svg
      onMouseEnter={triggerRedraw}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.polygon key={`s-${drawKey}`} points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" {...pathProps} />
      {muted ? (
        <motion.path key={`m-${drawKey}`} d="m22 9-6 6M16 9l6 6" {...pathProps} />
      ) : (
        <motion.path
          key={`w-${drawKey}`}
          d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"
          {...pathProps}
        />
      )}
    </svg>
  );
}

export function ArrowRightIcon({ className = 'w-4 h-4' }) {
  const { drawKey, triggerRedraw, pathProps } = useIconDraw();
  return (
    <svg
      onMouseEnter={triggerRedraw}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path key={`a1-${drawKey}`} d="M5 12h14" {...pathProps} />
      <motion.path key={`a2-${drawKey}`} d="m13 6 6 6-6 6" {...pathProps} />
    </svg>
  );
}

export function CheckDrawIcon({ className = 'w-4 h-4' }) {
  const reduceMotion = useReducedMotion();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        d="M20 6 9 17l-5-5"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
    </svg>
  );
}
