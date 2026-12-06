import React, { useState } from 'react';
import FlapNumber from '../ui/FlapNumber';
import RubberStamp from '../ui/RubberStamp';
import MagneticButton from '../ui/MagneticButton';
import { TvBoardIcon, ArrowRightIcon } from '../ui/AnimatedIcons';
import { useLanguage } from '../../context/LanguageContext';

export default function LiveBoardPreview({ hospitals = [] }) {
  const { lang, t } = useLanguage();
  const [selectedId, setSelectedId] = useState(hospitals[0]?._id || 'hosp_victoria');

  const activeHospital =
    hospitals.find((h) => h._id === selectedId) || hospitals[0];

  if (!activeHospital) return null;

  return (
    <section
      aria-labelledby="departure-board-heading"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="flex flex-col justify-between gap-6 border-b border-line pb-6 lg:flex-row lg:items-end">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-stamp text-teal">
            RAILWAY-STYLE OPD DEPARTURE BOARD · LIVE FEED
          </span>
          <h2
            id="departure-board-heading"
            className="mt-2 font-display-variable text-3xl font-extrabold text-ink sm:text-5xl"
          >
            Watch the counters move before you commute.
          </h2>
        </div>

        <MagneticButton
          to={`/board/${activeHospital._id}`}
          variant="ink"
          size="md"
          cursorText="Fullscreen TV"
          icon={<TvBoardIcon className="h-4 w-4 text-marigold" />}
          iconRight={<ArrowRightIcon className="h-4 w-4" />}
          label={`Open ${activeHospital.name.split(' ')[0]} Hall TV`}
        />
      </div>

      {/* Hospital Selector Tabs */}
      <div
        role="tablist"
        aria-label="Select Bangalore Government Hospital"
        className="mt-6 flex flex-wrap gap-2"
      >
        {hospitals.map((h) => {
          const active = h._id === activeHospital._id;
          return (
            <button
              key={h._id}
              role="tab"
              type="button"
              aria-selected={active}
              data-cursor="Switch Board"
              onClick={() => setSelectedId(h._id)}
              className={`rounded-slip border-2 px-3.5 py-2 font-sans text-xs font-bold transition-colors sm:text-sm ${
                active
                  ? 'border-ink bg-ink text-marigold shadow-press'
                  : 'border-line bg-paper-light text-ink hover:border-ink'
              }`}
            >
              <span>{lang === 'kn' && h.nameKn ? h.nameKn : h.name}</span>
              <span className="ml-2 font-mono text-[11px] opacity-75">({h.area})</span>
            </button>
          );
        })}
      </div>

      {/* Split-Flap Station Board Frame */}
      <div className="mt-6 rounded-slip border border-line rounded-xl bg-ink p-4 text-paper-light shadow-slip-lift sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-solid border-line-dark pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-stamp text-marigold">
              {activeHospital.code} · {activeHospital.area.toUpperCase()}, BENGALURU
            </p>
            <h3 className="mt-0.5 font-display-variable text-2xl font-bold text-paper-light sm:text-3xl">
              {lang === 'kn' && activeHospital.nameKn
                ? activeHospital.nameKn
                : activeHospital.name}
            </h3>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-paper/75">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-signal animate-pulse" />
              AUTO-UPDATING EVERY ~15S
            </span>
          </div>
        </div>

        {/* Department Rows */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(activeHospital.departments || []).map((dept) => (
            <div
              key={dept._id}
              className="flex flex-col justify-between rounded-slip border border-line-dark bg-ink-card p-4 transition-colors hover:border-marigold/60"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-paper/60">{dept.room}</span>
                  <h4 className="font-sans text-base font-bold text-paper-light">
                    {lang === 'kn' && dept.nameKn ? dept.nameKn : dept.name}
                  </h4>
                </div>
                <RubberStamp status={dept.status} size="xs" />
              </div>

              <div className="my-4 flex items-end justify-between gap-3">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-paper/55">
                    {t('nowServing')}
                  </span>
                  <div className="mt-1">
                    <FlapNumber
                      value={dept.status === 'closed' ? `${dept.prefix}----` : dept.currentLabel}
                      size="md"
                      variant={dept.status === 'paused' ? 'paper' : 'marigold'}
                    />
                  </div>
                </div>

                <div className="text-right font-mono">
                  <span className="block text-[10px] uppercase text-paper/55">
                    {t('waiting')}
                  </span>
                  <span className="text-xl font-extrabold text-paper-light">
                    {dept.waitingCount}
                  </span>
                  <span className="block text-[10px] text-paper/55">
                    ~{dept.waitingCount * dept.avgServiceMins} {t('mins')}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
