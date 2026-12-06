import React, { useEffect, useState, Suspense, lazy } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import api from '../services/api';
import socketService from '../services/socket';
import { useLanguage } from '../context/LanguageContext';
import { useAuth, getDashboardPathForRole } from '../context/AuthContext';
import LiveTicker from '../components/landing/LiveTicker';
import LiveBoardPreview from '../components/landing/LiveBoardPreview';
import FlapNumber from '../components/ui/FlapNumber';
import MagneticButton from '../components/ui/MagneticButton';
import PerforatedTicket from '../components/ui/PerforatedTicket';
import RubberStamp from '../components/ui/RubberStamp';
import LiveWaitRing from '../components/ui/LiveWaitRing';
import CountUpNumber from '../components/ui/CountUpNumber';
import TiltCard from '../components/ui/TiltCard';
import TicketSkeleton from '../components/ui/TicketSkeleton';
import {
  TicketSlipIcon,
  TvBoardIcon,
  ClockTickIcon,
  StethoscopeIcon,
  ArrowRightIcon,
} from '../components/ui/AnimatedIcons';

const PrintingSlipStory = lazy(() => import('../components/landing/PrintingSlipStory'));

function FlapHeadlineWord({ word, delayOffset = 0, accent = false }) {
  const reduceMotion = useReducedMotion();
  return (
    <>
    <span className="sr-only">{word}</span>
    <span className="inline-flex flex-wrap" aria-hidden="true">
      {word.split('').map((ch, idx) => (
        <motion.span
          key={`${ch}-${idx}`}
          initial={
            reduceMotion
              ? { opacity: 1 }
              : { rotateX: -85, y: -18, opacity: 0 }
          }
          animate={{ rotateX: 0, y: 0, opacity: 1 }}
          transition={{
            duration: 0.42,
            delay: delayOffset + idx * 0.032,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ transformOrigin: '50% 0%' }}
          className={`inline-block ${accent ? 'text-signal' : ''}`}
        >
          {ch === ' ' ? '\u00A0' : ch}
        </motion.span>
      ))}
    </span>
    </>
  );
}

export default function LandingPage() {
  const { t, lang } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let rooms = [];

    async function fetchInitial() {
      try {
        const list = await api.getHospitals();
        if (!mounted) return;
        setHospitals(list);
        // Server only broadcasts queue:update to hospital/dept rooms.
        rooms = list.map((h) => `hospital:${h._id}`);
        rooms.forEach((r) => socketService.join(r));
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchInitial();
    socketService.connect();

    const unsub = socketService.on('queue:update', (update) => {
      setHospitals((prev) =>
        prev.map((h) => {
          if (h._id !== update.hospitalId) return h;
          const updatedDepts = (h.departments || []).map((d) =>
            d._id === update.departmentId
              ? {
                  ...d,
                  currentToken: update.currentToken,
                  currentLabel: update.currentLabel,
                  waitingCount: update.waitingCount,
                  avgServiceMins: update.avgServiceMins,
                  status: update.status,
                }
              : d
          );
          return {
            ...h,
            departments: updatedDepts,
            totalWaiting: updatedDepts.reduce((s, d) => s + d.waitingCount, 0),
          };
        })
      );
    });

    return () => {
      mounted = false;
      unsub();
      rooms.forEach((r) => socketService.leave(r));
    };
  }, []);

  // Featured live counter for hero slip: Victoria Hospital · General Medicine
  const victoria = hospitals.find((h) => h._id === 'hosp_victoria') || hospitals[0];
  const genMed =
    victoria?.departments?.find((d) => d.prefix === 'A') || victoria?.departments?.[0];

  const totalWaitingCitywide = hospitals.reduce((s, h) => s + (h.totalWaiting || 0), 0);
  const totalServedCitywide = hospitals.reduce(
    (s, h) =>
      s + (h.departments || []).reduce((ds, d) => ds + (d.servedToday || 0), 0),
    0
  );

  return (
    <div>
      {/* Live Hospital Counter Ticker */}
      <LiveTicker hospitals={hospitals} />

      {/* Asymmetric Editorial Hero */}
      <section className="relative border-b border-line bg-gradient-to-b from-paper-light to-paper">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            {/* Left 7 Columns: Editorial Masthead + Flap-Tile Headline */}
            <div className="lg:col-span-7">
              <div className="inline-flex flex-wrap items-center gap-2 border border-line rounded-xl bg-paper-light px-3 py-1.5 shadow-slip">
                <span className="h-2 w-2 rounded-full bg-signal" />
                <span className="font-mono text-[11px] font-bold uppercase tracking-stamp text-ink">
                  BENGALURU GOVT. OPD QUEUE DISPATCH
                </span>
                <span className="font-kannada text-xs font-semibold text-teal">
                  · ಸರತಿ ರಹಿತ ಹೊರರೋಗಿ ಚೀಟಿ
                </span>
              </div>

              <h1 className="flap-perspective mt-6 font-display-variable text-4xl font-extrabold leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-[4.35rem]">
                <span className="block">
                  <FlapHeadlineWord word="Book your OPD" delayOffset={0.02} />
                </span>
                <span className="block">
                  <FlapHeadlineWord word="token slip" delayOffset={0.22} accent />{' '}
                  <FlapHeadlineWord word="at home." delayOffset={0.42} />
                </span>
                <span className="mt-1 block text-3xl sm:text-5xl lg:text-[3.35rem] text-teal">
                  Arrive when your turn is near.
                </span>
              </h1>

              <p className="mt-6 max-w-xl font-sans text-base leading-relaxed text-ink-soft sm:text-lg">
                At Victoria Hospital, Bowring, and K.C. General, morning OPD corridors fill up
                before sunrise. QueueLess issues an official department-prefixed token from your
                phone and streams the live railway-style split-flap counter so you commute only
                when 3 patients remain ahead.
              </p>

              {/* Action Strip (asymmetric rectangular counter buttons) */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <MagneticButton
                  to={
                    isAuthenticated && user
                      ? getDashboardPathForRole(user.role)
                      : '/patient'
                  }
                  variant="signal"
                  size="lg"
                  cursorText="Book"
                  icon={<TicketSlipIcon className="h-5 w-5" />}
                  iconRight={<ArrowRightIcon className="h-4 w-4" />}
                  label={
                    isAuthenticated && user?.role === 'patient'
                      ? 'Open My Active Slip'
                      : t('bookToken')
                  }
                />
                <MagneticButton
                  to="/hospitals"
                  variant="paper"
                  size="lg"
                  cursorText="Inspect"
                  icon={<StethoscopeIcon className="h-5 w-5 text-teal" />}
                  label="Browse 5 Bengaluru Hospitals"
                />
              </div>

              {/* Local Context Footnote */}
              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-line pt-6 sm:grid-cols-3">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    LIVE NOW SERVING
                  </span>
                  <p className="mt-1 font-mono text-lg font-extrabold text-ink">
                    {victoria?.name?.split(' ')[0] || 'Victoria'} ·{' '}
                    <span className="text-signal">{genMed?.currentLabel || 'A-047'}</span>
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    AVG CONSULT PACE
                  </span>
                  <p className="mt-1 font-mono text-lg font-extrabold text-teal">
                    ~{genMed?.avgServiceMins || 6} mins / token
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    DEMO ROLES READY
                  </span>
                  <p className="mt-1 font-mono text-xs font-bold text-ink-soft">
                    Patient · Staff · Admin · TV
                  </p>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Live Tactile Specimen OPD Slip */}
            <div className="lg:col-span-5">
              {loading ? (
                <TicketSkeleton lines={4} label="SYNCING VICTORIA OPD COUNTER" />
              ) : (
                <TiltCard maxTilt={3.2} cursorText="Live Specimen">
                  <PerforatedTicket
                    printing
                    headerLeft="VICTORIA HOSPITAL · KR MARKET, BENGALURU"
                    headerRight="LIVE COUNTER SPECIMEN"
                    footerStub={
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                        <span className="text-ink-soft">
                          {genMed?.room || 'Block A · Counter 01'}
                        </span>
                        <MagneticButton
                          to="/board/hosp_victoria"
                          size="xs"
                          variant="ink"
                          cursorText="TV Hall"
                          icon={<TvBoardIcon className="h-3.5 w-3.5 text-marigold" />}
                          label="Open Hall Display"
                        />
                      </div>
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-teal">
                          DEPARTMENT · {genMed?.prefix || 'A'} SERIES
                        </span>
                        <h2 className="font-display-variable text-2xl font-extrabold text-ink">
                          {lang === 'kn' && genMed?.nameKn
                            ? genMed.nameKn
                            : genMed?.name || 'General Medicine'}
                        </h2>
                      </div>
                      <RubberStamp status="serving" />
                    </div>

                    {/* Split-Flap Now Serving + Wait Ring */}
                    <div className="mt-6 flex flex-col items-center justify-between gap-6 border-y border-solid border-line py-6 sm:flex-row">
                      <div>
                        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                          {t('nowServing')}
                        </span>
                        <div className="mt-2">
                          <FlapNumber
                            value={genMed?.currentLabel || 'A-047'}
                            size="lg"
                            variant="dark"
                          />
                        </div>
                        <p className="mt-2.5 flex items-center gap-1.5 font-mono text-xs text-ink-soft">
                          <ClockTickIcon className="h-4 w-4 text-signal" />
                          Next issued slip:{' '}
                          <strong className="text-ink">
                            {genMed
                              ? `${genMed.prefix}-${String(genMed.lastIssuedToken + 1).padStart(3, '0')}`
                              : 'A-054'}
                          </strong>
                        </p>
                      </div>

                      <LiveWaitRing
                        peopleAhead={3}
                        initialBaseline={10}
                        status="waiting"
                        size={136}
                        enableVibration={false}
                      >
                        <span className="font-mono text-[10px] uppercase text-ink-muted">
                          SAMPLE SLIP
                        </span>
                        <span className="font-mono text-xl font-extrabold text-ink">
                          A-050
                        </span>
                        <span className="mt-0.5 rounded-md bg-marigold px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                          3 AHEAD · 18m
                        </span>
                      </LiveWaitRing>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="font-sans font-medium text-ink-soft">
                        Queue length right now:{' '}
                        <strong className="font-mono text-ink">
                          {genMed?.waitingCount ?? 6} patients
                        </strong>
                      </span>
                      <span className="font-mono text-[11px] font-bold uppercase text-teal">
                        EST. WAIT ~{(genMed?.waitingCount ?? 6) * (genMed?.avgServiceMins ?? 6)}M
                      </span>
                    </div>
                  </PerforatedTicket>
                </TiltCard>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Lazy-Loaded Pinned GSAP ScrollTrigger Paper-Slip Printing Story */}
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-4 py-16">
            <TicketSkeleton lines={4} label="LOADING PAPER FEED MECHANISM" />
          </div>
        }
      >
        <PrintingSlipStory />
      </Suspense>

      {/* Live Split-Flap Departure Board Preview */}
      <LiveBoardPreview hospitals={hospitals} />

      {/* Dark-Ink Civic Impact Ledger */}
      <section
        aria-label="Bengaluru OPD daily metrics"
        className="border-y border-line bg-ink py-16 text-paper-light"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <span className="font-mono text-xs font-bold uppercase tracking-stamp text-marigold">
                CITYWIDE COUNTER LEDGER · TODAY
              </span>
              <h2 className="mt-2 font-display-variable text-3xl font-extrabold text-paper-light sm:text-4xl">
                Built for morning crowds from Majestic to Jayanagar.
              </h2>
            </div>
            <p className="font-sans text-sm leading-relaxed text-paper/75 md:col-span-7">
              Every department calculates estimated wait strictly from the rolling average of the
              last 10 consultations (`ETA = peopleAhead × avgServiceMins`), updating patients and
              corridor TV displays over WebSockets the instant a nurse presses{' '}
              <span className="font-mono text-marigold">[SPACE · CALL NEXT]</span>.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="border border-line-dark bg-ink-card p-5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-paper/60">
                GOVT. HOSPITALS ONLINE
              </span>
              <div className="mt-2 text-4xl font-extrabold text-marigold sm:text-5xl">
                <CountUpNumber value={hospitals.length || 5} />
              </div>
              <p className="mt-1 font-mono text-xs text-paper/55">
                KR Market · Shivajinagar · Malleshwaram · Jayanagar
              </p>
            </div>

            <div className="border border-line-dark bg-ink-card p-5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-paper/60">
                TOKENS SERVED TODAY
              </span>
              <div className="mt-2 text-4xl font-extrabold text-paper-light sm:text-5xl">
                <CountUpNumber value={totalServedCitywide || 854} />
              </div>
              <p className="mt-1 font-mono text-xs text-paper/55">
                Across 30 specialist OPD counters
              </p>
            </div>

            <div className="border border-line-dark bg-ink-card p-5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-paper/60">
                PATIENTS WAITING REMOTE
              </span>
              <div className="mt-2 text-4xl font-extrabold text-signal sm:text-5xl">
                <CountUpNumber value={totalWaitingCitywide || 114} />
              </div>
              <p className="mt-1 font-mono text-xs text-paper/55">
                Tracking live split-flap numbers from home
              </p>
            </div>

            <div className="border border-line-dark bg-ink-card p-5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-paper/60">
                CORRIDOR WAIT SAVED
              </span>
              <div className="mt-2 text-4xl font-extrabold text-marigold sm:text-5xl">
                <CountUpNumber value={142} suffix="m" />
              </div>
              <p className="mt-1 font-mono text-xs text-paper/55">
                Median hallway standing time avoided
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
