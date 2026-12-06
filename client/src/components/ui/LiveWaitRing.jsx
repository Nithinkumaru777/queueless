import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { triggerTurnVibration } from '../../utils/feedback';

export default function LiveWaitRing({
  peopleAhead = 0,
  initialBaseline = 10,
  status = 'waiting',
  size = 188,
  enableVibration = true,
  children,
}) {
  const reduceMotion = useReducedMotion();
  const vibratedNearRef = useRef(false);
  const vibratedServingRef = useRef(false);

  const isServing = status === 'serving';
  const isNear = status === 'waiting' && peopleAhead <= 3;

  useEffect(() => {
    if (!enableVibration) return;
    if (isServing && !vibratedServingRef.current) {
      vibratedServingRef.current = true;
      triggerTurnVibration([220, 90, 220, 90, 280]);
    } else if (isNear && !vibratedNearRef.current) {
      vibratedNearRef.current = true;
      triggerTurnVibration([130, 70, 130]);
    }
  }, [enableVibration, isServing, isNear]);

  const strokeWidth = 9;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;

  const denom = Math.max(initialBaseline, peopleAhead + 2, 4);
  const ratio = isServing
    ? 1
    : status === 'waiting'
      ? Math.max(0.12, Math.min(0.96, 1 - peopleAhead / denom))
      : 1;

  const strokeDashoffset = circumference * (1 - ratio);

  const strokeColor = isServing
    ? 'rgb(var(--color-signal))'
    : isNear
      ? 'rgb(var(--color-marigold))'
      : 'rgb(var(--color-teal))';

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Marigold / Signal outer pulse aura when <=3 ahead or serving */}
      {(isNear || isServing) && !reduceMotion && (
        <motion.span
          animate={{
            scale: [1, 1.07, 1],
            opacity: [0.45, 0.14, 0.45],
          }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className={`pointer-events-none absolute inset-1 rounded-full border-2 ${
            isServing ? 'border-signal bg-signal/10' : 'border-marigold bg-marigold/10'
          }`}
        />
      )}

      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        {/* Muted paper track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(var(--color-line))"
          strokeWidth={strokeWidth}
          strokeDasharray="4 4"
        />
        {/* Active progress arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset }}
          transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        {children}
      </div>
    </div>
  );
}
