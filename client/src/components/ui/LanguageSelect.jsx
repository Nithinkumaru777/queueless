import React from 'react';
import { useLanguage, LANGUAGES } from '../../context/LanguageContext';

// Native <select> on purpose: screen readers, keyboard and mobile pickers work out of the box.
export default function LanguageSelect({ tone = 'light', className = '' }) {
  const { lang, setLang } = useLanguage();
  const dark = tone === 'dark';

  return (
    <label
      className={`relative inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-signal/40 ${
        dark
          ? 'border-line-dark bg-ink-card text-paper-light hover:border-paper-light/40'
          : 'border-line bg-paper-light text-ink hover:border-signal/50'
      } ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      <span className="sr-only">Choose language</span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-5 font-kannada outline-none"
        aria-label="Choose language"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} className="bg-paper-light text-ink">
            {l.native}
            {l.code !== 'en' ? ` · ${l.english}` : ''}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-2 h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
        <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
      </svg>
    </label>
  );
}
