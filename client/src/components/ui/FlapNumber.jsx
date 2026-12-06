import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { playFlapTick } from '../../utils/feedback';

const SIZE_MAP = {
  xs: {
    tile: 'w-5 h-7 text-xs',
    sep: 'w-2.5 h-7 text-xs',
    gap: 'gap-0.5',
  },
  sm: {
    tile: 'w-7 h-9 text-base',
    sep: 'w-3.5 h-9 text-sm',
    gap: 'gap-1',
  },
  md: {
    tile: 'w-9 h-12 text-xl sm:w-10 sm:h-14 sm:text-2xl',
    sep: 'w-4 h-12 text-lg sm:h-14',
    gap: 'gap-1',
  },
  lg: {
    tile: 'w-11 h-16 text-2xl sm:w-14 sm:h-20 sm:text-4xl',
    sep: 'w-5 h-16 text-2xl sm:h-20',
    gap: 'gap-1.5',
  },
  xl: {
    tile: 'w-14 h-20 text-3xl sm:w-16 sm:h-24 sm:text-5xl',
    sep: 'w-6 h-20 text-3xl sm:h-24',
    gap: 'gap-1.5 sm:gap-2',
  },
  tv: {
    tile: 'w-12 h-16 text-3xl sm:w-16 sm:h-24 sm:text-5xl 2xl:w-20 2xl:h-28 2xl:text-6xl',
    sep: 'w-4 h-16 text-2xl sm:w-6 sm:h-24 sm:text-4xl 2xl:h-28 2xl:text-5xl',
    gap: 'gap-1 sm:gap-1.5',
  },
};

const VARIANT_MAP = {
  dark: {
    box: 'bg-ink text-paper-light border-ink-soft/80',
    topHalf: 'bg-ink-card text-paper-light',
    bottomHalf: 'bg-ink text-paper-light',
    seam: 'bg-ink/95',
    rivet: 'bg-line-dark',
    sepText: 'text-marigold',
  },
  marigold: {
    box: 'bg-marigold text-ink border-ink',
    topHalf: 'bg-marigold text-ink',
    bottomHalf: 'bg-marigold-deep/90 text-ink',
    seam: 'bg-ink/45',
    rivet: 'bg-ink',
    sepText: 'text-ink',
  },
  paper: {
    box: 'bg-paper-light text-ink border-ink/80',
    topHalf: 'bg-paper-light text-ink',
    bottomHalf: 'bg-paper-deep text-ink',
    seam: 'bg-line',
    rivet: 'bg-ink/60',
    sepText: 'text-signal',
  },
  signal: {
    box: 'bg-signal text-paper-light border-ink',
    topHalf: 'bg-signal text-paper-light',
    bottomHalf: 'bg-signal-dark text-paper-light',
    seam: 'bg-ink/50',
    rivet: 'bg-paper-light/70',
    sepText: 'text-paper-light',
  },
};

function FlapTile({ char, index, sizeCfg, variantCfg, reduceMotion, soundOnFlip }) {
  const [displayChar, setDisplayChar] = useState(char);
  const [prevChar, setPrevChar] = useState(char);
  const [flipKey, setFlipKey] = useState(0);
  const firstMount = useRef(true);

  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      setDisplayChar(char);
      setPrevChar(char);
      return;
    }
    if (char !== displayChar) {
      const timer = setTimeout(() => {
        setPrevChar(displayChar);
        setDisplayChar(char);
        setFlipKey((k) => k + 1);
        if (soundOnFlip) playFlapTick();
      }, index * 45);
      return () => clearTimeout(timer);
    }
  }, [char, displayChar, index, soundOnFlip]);

  const isSeparator = char === '-' || char === ':' || char === '·' || char === '/';

  if (isSeparator) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center font-mono font-extrabold ${sizeCfg.sep} ${variantCfg.sepText}`}
      >
        {char}
      </span>
    );
  }

  if (reduceMotion) {
    return (
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center justify-center rounded-[2px] border font-mono font-extrabold leading-none ${sizeCfg.tile} ${variantCfg.box}`}
      >
        {displayChar}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flap-perspective relative inline-flex select-none items-center justify-center overflow-hidden rounded-[3px] border font-mono font-extrabold leading-none shadow-press ${sizeCfg.tile} ${variantCfg.box}`}
    >
      {/* Static base character */}
      <span className="relative z-0">{displayChar}</span>

      {/* Animated hinged flip sheet */}
      <AnimatePresence mode="popLayout">
        {flipKey > 0 && (
          <motion.span
            key={flipKey}
            initial={{ rotateX: -88, opacity: 0.92 }}
            animate={{ rotateX: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ transformOrigin: '50% 50%' }}
            className={`flap-backface-hidden absolute inset-0 z-10 flex items-center justify-center ${variantCfg.topHalf}`}
          >
            {displayChar || prevChar}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Center railway split-flap seam & side axle rivets */}
      <span
        className={`pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[1.5px] -translate-y-1/2 ${variantCfg.seam}`}
      />
      <span
        className={`pointer-events-none absolute left-0.5 top-1/2 z-20 h-1.5 w-0.5 -translate-y-1/2 ${variantCfg.rivet}`}
      />
      <span
        className={`pointer-events-none absolute right-0.5 top-1/2 z-20 h-1.5 w-0.5 -translate-y-1/2 ${variantCfg.rivet}`}
      />
    </span>
  );
}

export default function FlapNumber({
  value = 'A-000',
  size = 'md',
  variant = 'dark',
  padDigits = 0,
  soundOnFlip = false,
  className = '',
  ariaLabel,
}) {
  const reduceMotion = useReducedMotion();
  const sizeCfg = SIZE_MAP[size] || SIZE_MAP.md;
  const variantCfg = VARIANT_MAP[variant] || VARIANT_MAP.dark;

  const formatted =
    padDigits > 0 && typeof value === 'number'
      ? String(value).padStart(padDigits, '0')
      : String(value ?? '');

  const chars = formatted.split('');

  return (
    <span
      role="text"
      aria-label={ariaLabel || `Token ${formatted}`}
      className={`inline-flex items-center ${sizeCfg.gap} ${className}`}
    >
      <span className="sr-only">{formatted}</span>
      {chars.map((ch, idx) => (
        <FlapTile
          key={`${idx}-${chars.length}`}
          char={ch}
          index={idx}
          sizeCfg={sizeCfg}
          variantCfg={variantCfg}
          reduceMotion={reduceMotion}
          soundOnFlip={soundOnFlip}
        />
      ))}
    </span>
  );
}
