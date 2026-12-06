import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

export default function LiveTicker({ hospitals = [] }) {
  const { t, lang } = useLanguage();

  const items = [];
  hospitals.forEach((h) => {
    (h.departments || []).slice(0, 2).forEach((d) => {
      if (d.status !== 'closed') {
        items.push({
          id: `${h._id}-${d._id}`,
          hospitalId: h._id,
          hospitalName: lang === 'kn' && h.nameKn ? h.nameKn : h.name,
          deptName: lang === 'kn' && d.nameKn ? d.nameKn : d.name,
          currentLabel: d.currentLabel,
          waitingCount: d.waitingCount,
          paused: d.status === 'paused',
        });
      }
    });
  });

  if (items.length === 0) return null;

  const loopItems = [...items, ...items];

  return (
    <div
      aria-label="Live Bangalore hospital OPD counter ticker"
      className="overflow-hidden border-b-2 border-ink bg-ink py-2 text-paper-light"
    >
      <div className="flex w-max animate-marquee items-center gap-8 hover:[animation-play-state:paused]">
        {loopItems.map((item, idx) => (
          <Link
            key={`${item.id}-${idx}`}
            to={`/board/${item.hospitalId}`}
            data-cursor="TV Board"
            className="inline-flex items-center gap-2.5 whitespace-nowrap text-xs transition-colors hover:text-marigold"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                item.paused ? 'bg-marigold' : 'bg-signal'
              }`}
            />
            <span className="font-sans font-bold tracking-tight text-paper-light">
              {item.hospitalName}
            </span>
            <span className="text-paper/45">·</span>
            <span className="font-sans text-paper/80">{item.deptName}</span>
            <span className="text-paper/45">·</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-paper/70">
              {t('nowServing')}
            </span>
            <span className="rounded-[2px] border border-line-dark bg-ink-card px-1.5 py-0.5 font-mono text-xs font-extrabold text-marigold">
              {item.currentLabel}
            </span>
            <span className="font-mono text-[11px] text-paper/55">
              ({item.waitingCount} {t('waiting').toLowerCase()})
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
