import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

export default function CustomCursor() {
  const reduceMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [cursorLabel, setCursorLabel] = useState('');
  const [pressed, setPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const springX = useSpring(mouseX, { stiffness: 520, damping: 32, mass: 0.25 });
  const springY = useSpring(mouseY, { stiffness: 520, damping: 32, mass: 0.25 });

  useEffect(() => {
    if (reduceMotion || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    const onMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);

      const target = e.target?.closest?.('[data-cursor], a, button, [role="button"]');
      if (target) {
        const custom = target.getAttribute('data-cursor');
        if (custom) {
          setCursorLabel(custom.slice(0, 18));
        } else if (target.tagName === 'A') {
          setCursorLabel('Open');
        } else {
          setCursorLabel('Select');
        }
      } else {
        setCursorLabel('');
      }
    };

    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
    };
  }, [reduceMotion, mouseX, mouseY]);

  if (!enabled || reduceMotion) return null;

  const isExpanded = Boolean(cursorLabel);

  return (
    <motion.div
      aria-hidden="true"
      style={{
        x: springX,
        y: springY,
        translateX: '-50%',
        translateY: '-50%',
      }}
      animate={{
        scale: pressed ? 0.88 : 1,
      }}
      transition={{ duration: 0.14 }}
      className="pointer-events-none fixed left-0 top-0 z-[9999] hidden md:flex items-center justify-center"
    >
      <motion.div
        animate={{
          width: isExpanded ? 'auto' : 12,
          height: isExpanded ? 28 : 12,
          paddingLeft: isExpanded ? 10 : 0,
          paddingRight: isExpanded ? 10 : 0,
          borderRadius: isExpanded ? 4 : 999,
        }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className={`flex items-center justify-center border border-paper-light bg-ink text-paper-light shadow-press ${
          isExpanded ? 'gap-1.5' : ''
        }`}
      >
        {isExpanded && (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
            <span className="whitespace-nowrap font-mono text-[10px] font-bold uppercase tracking-wider">
              {cursorLabel}
            </span>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
