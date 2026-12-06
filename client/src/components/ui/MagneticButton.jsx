import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';

const VARIANT_STYLES = {
  signal:
    'bg-signal text-paper-light border border-line rounded-xl shadow-press hover:bg-signal-dark',
  ink: 'bg-ink text-paper-light border border-line rounded-xl shadow-press hover:bg-ink-soft',
  teal: 'bg-teal text-paper-light border border-line rounded-xl shadow-press hover:bg-teal-light',
  marigold:
    'bg-marigold text-ink border border-line rounded-xl shadow-press hover:bg-marigold-deep',
  paper:
    'bg-paper-light text-ink border border-line rounded-xl shadow-press hover:bg-paper-deep',
  ghost:
    'bg-transparent text-ink border border-line hover:border-ink hover:bg-paper-deep/60',
  ghostDark:
    'bg-transparent text-paper-light border border-line-dark hover:border-paper-light hover:bg-ink-card',
};

const SIZE_STYLES = {
  xs: 'px-2.5 py-1.5 text-xs gap-1.5',
  sm: 'px-3.5 py-2 text-xs sm:text-sm gap-2',
  md: 'px-5 py-2.5 text-sm sm:text-base gap-2.5',
  lg: 'px-6 py-3.5 text-base sm:text-lg gap-3',
  xl: 'px-8 py-5 text-lg sm:text-xl gap-3.5',
  icon: 'p-2.5 aspect-square justify-center',
};

export default function MagneticButton({
  children,
  label,
  to,
  onClick,
  type = 'button',
  variant = 'signal',
  size = 'md',
  cursorText,
  disabled = false,
  icon = null,
  iconRight = null,
  className = '',
  ariaLabel,
  title,
  ...rest
}) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [ripples, setRipples] = useState([]);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 280, damping: 20, mass: 0.35 });
  const y = useSpring(rawY, { stiffness: 280, damping: 20, mass: 0.35 });

  const handleMouseMove = (e) => {
    if (reduceMotion || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * 0.2);
    rawY.set(dy * 0.24);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  const spawnInkRipple = (e) => {
    if (reduceMotion || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const rx = e.clientX - rect.left;
    const ry = e.clientY - rect.top;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id, x: rx, y: ry }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 560);
  };

  const handleClick = (e) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    spawnInkRipple(e);
    if (onClick) onClick(e);
  };

  const textContent = label ?? (typeof children === 'string' ? children : null);
  const baseClass = `relative inline-flex items-center justify-center overflow-hidden rounded-slip font-sans font-bold tracking-tight select-none transition-colors ${
    VARIANT_STYLES[variant] || VARIANT_STYLES.signal
  } ${SIZE_STYLES[size] || SIZE_STYLES.md} ${
    disabled ? 'opacity-45 pointer-events-none' : ''
  } ${className}`;

  const inner = (
    <>
      {/* Ink click ripples */}
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          initial={{ scale: 0, opacity: 0.35 }}
          animate={{ scale: 12, opacity: 0 }}
          transition={{ duration: 0.52, ease: 'easeOut' }}
          style={{ left: r.x, top: r.y }}
          className="pointer-events-none absolute -ml-2 -mt-2 h-4 w-4 rounded-full bg-current"
        />
      ))}

      {icon && <span className="relative z-10 inline-flex shrink-0">{icon}</span>}

      {textContent && !reduceMotion ? (
        <span className="relative z-10 inline-flex flex-col overflow-hidden leading-[1.2]">
          <motion.span
            animate={{ y: hovered ? '-115%' : '0%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block"
          >
            {textContent}
          </motion.span>
          <motion.span
            aria-hidden="true"
            animate={{ y: hovered ? '0%' : '115%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 inline-block"
          >
            {textContent}
          </motion.span>
        </span>
      ) : (
        <span className="relative z-10 inline-flex items-center gap-2">
          {textContent ?? children}
        </span>
      )}

      {iconRight && <span className="relative z-10 inline-flex shrink-0">{iconRight}</span>}
    </>
  );

  if (to) {
    return (
      <motion.div
        ref={ref}
        style={reduceMotion ? undefined : { x, y }}
        whileTap={reduceMotion || disabled ? undefined : { scaleX: 1.03, scaleY: 0.94 }}
        transition={{ type: 'spring', stiffness: 450, damping: 24 }}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="inline-flex"
      >
        <Link
          to={to}
          onClick={handleClick}
          data-cursor={cursorText || textContent || 'Open'}
          aria-label={ariaLabel}
          title={title}
          className={baseClass}
          {...rest}
        >
          {inner}
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={handleClick}
      style={reduceMotion ? undefined : { x, y }}
      whileTap={reduceMotion || disabled ? undefined : { scaleX: 1.03, scaleY: 0.94 }}
      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      data-cursor={cursorText || textContent || 'Press'}
      aria-label={ariaLabel}
      title={title}
      className={baseClass}
      {...rest}
    >
      {inner}
    </motion.button>
  );
}
