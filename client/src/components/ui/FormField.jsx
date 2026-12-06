import React, { useState, useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckDrawIcon } from './AnimatedIcons';

export default function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  error = '',
  valid = false,
  required = false,
  autoComplete,
  placeholder = ' ',
  helperText = '',
  min,
  max,
}) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const [focused, setFocused] = useState(false);

  const hasValue = String(value ?? '').length > 0;
  const floated = focused || hasValue;

  return (
    <motion.div
      animate={
        !reduceMotion && error
          ? { x: [0, -8, 8, -5, 5, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.36 }}
      className="relative mb-5"
    >
      <div className="relative rounded-t-slip bg-paper-light/85 px-3.5 pb-2 pt-5 border border-line transition-colors focus-within:border-ink">
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          required={required}
          min={min}
          max={max}
          autoComplete={autoComplete}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : undefined}
          className="peer w-full bg-transparent font-sans text-base font-medium text-ink outline-none placeholder:text-transparent"
        />

        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-3.5 transition-all duration-200 ${
            floated
              ? 'top-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted'
              : 'top-3.5 font-sans text-sm text-ink-muted'
          }`}
        >
          {label}
          {required && <span className="ml-0.5 text-signal">*</span>}
        </label>

        {/* Success Checkmark */}
        {valid && !error && hasValue && (
          <span className=" absolute right-3 top-1/2 -translate-y-1/2 text-teal">
            <CheckDrawIcon className="h-4 w-4" />
          </span>
        )}

        {/* Focus ink underline that draws left-to-right */}
        <motion.span
          initial={false}
          animate={{
            scaleX: focused || Boolean(error) ? 1 : 0,
          }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: '0% 50%' }}
          className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[2.5px] ${
            error ? 'bg-signal' : 'bg-ink'
          }`}
        />
      </div>

      {error ? (
        <p
          id={`${id}-err`}
          role="alert"
          className="mt-1 font-mono text-[11px] font-semibold text-signal"
        >
          ▲ {error}
        </p>
      ) : helperText ? (
        <p className="mt-1 font-mono text-[11px] text-ink-muted">{helperText}</p>
      ) : null}
    </motion.div>
  );
}
