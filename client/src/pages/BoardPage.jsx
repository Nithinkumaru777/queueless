import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import socketService from '../services/socket';
import { useLanguage } from '../context/LanguageContext';
import { playStationChime, enableAudioContext } from '../utils/feedback';
import FlapNumber from '../components/ui/FlapNumber';
import RubberStamp from '../components/ui/RubberStamp';
import MagneticButton from '../components/ui/MagneticButton';
import TicketSkeleton from '../components/ui/TicketSkeleton';
import {
  MedicalCrossIcon,
  SpeakerWaveIcon,
  BellRingIcon,
} from '../components/ui/AnimatedIcons';

export default function BoardPage() {
  const { hospitalId } = useParams();
  const navigate = useNavigate();
  const { t, lang, toggleLanguage } = useLanguage();

  const [hospital, setHospital] = useState(null);
  const [allHospitals, setAllHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState(null);
  const [clock, setClock] = useState(() => new Date());

  // Live digital wall clock
  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    try {
      const [boardRes, hospList] = await Promise.all([
        api.getPublicBoard(hospitalId),
        api.getHospitals(),
      ]);
      setHospital(boardRes.hospital);
      setDepartments(boardRes.departments || []);
      setAllHospitals(hospList || []);
    } catch {
      // fallback to Victoria if invalid ID
      if (hospitalId !== 'hosp_victoria') {
        navigate('/board/hosp_victoria', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [hospitalId, navigate]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  useEffect(() => {
    if (!hospitalId) return;
    const room = `hospital:${hospitalId}`;
    socketService.join(room);

    const offUpdate = socketService.on('queue:update', (update) => {
      if (update.hospitalId && update.hospitalId !== hospitalId) return;
      setDepartments((prev) =>
        prev.map((d) => {
          if (d._id !== update.departmentId) return d;
          const tokenChanged = d.currentToken !== update.currentToken;
          if (tokenChanged && soundEnabled) {
            playStationChime();
          }
          if (tokenChanged) {
            setLastAnnouncement({
              label: update.currentLabel,
              deptName: d.name,
              deptNameKn: d.nameKn,
              room: d.room,
              at: new Date().toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
            });
          }
          return {
            ...d,
            currentToken: update.currentToken,
            currentLabel: update.currentLabel,
            waitingCount: update.waitingCount,
            avgServiceMins: update.avgServiceMins,
            status: update.status,
          };
        })
      );
    });

    const offCalled = socketService.on('token:called', (called) => {
      if (called.hospitalId && called.hospitalId !== hospitalId) return;
      if (soundEnabled) playStationChime();
      setDepartments((prev) => {
        const matched = prev.find((d) => d._id === called.departmentId);
        if (matched) {
          setLastAnnouncement({
            label: called.label,
            deptName: matched.name,
            deptNameKn: matched.nameKn,
            room: matched.room,
            at: new Date().toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          });
        }
        return prev;
      });
    });

    return () => {
      socketService.leave(room);
      offUpdate();
      offCalled();
    };
  }, [hospitalId, soundEnabled]);

  const handleToggleSound = async () => {
    await enableAudioContext();
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) playStationChime();
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const timeString = clock.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <div className="min-h-screen bg-ink text-paper-light flex flex-col justify-between">
      {/* Top Waiting Hall Station Header */}
      <header className="border-b-2 border-line-dark bg-[#0D0D0C] px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Link
              to="/hospitals"
              data-cursor="Exit TV"
              title="Back to Hospitals Directory"
              className="flex h-11 w-11 items-center justify-center rounded-slip border border-line-dark bg-signal text-paper-light hover:bg-signal-dark"
            >
              <MedicalCrossIcon className="h-6 w-6" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-stamp text-marigold">
                  OPD WAITING HALL DEPARTURE BOARD · ನೇರ ಪ್ರದರ್ಶನ
                </span>
                {hospital?.code && (
                  <span className="border border-line-dark bg-ink-card px-1.5 py-0.5 font-mono text-[10px] text-paper/70">
                    {hospital.code}
                  </span>
                )}
              </div>
              <h1 className="font-display-variable text-2xl font-extrabold text-paper-light sm:text-4xl">
                {lang === 'kn' && hospital?.nameKn
                  ? hospital.nameKn
                  : hospital?.name || 'Hospital OPD Board'}
              </h1>
            </div>
          </div>

          {/* Right Controls + Digital Railway Clock */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Quick Hospital Switcher */}
            {allHospitals.length > 0 && (
              <select
                aria-label="Switch hospital waiting hall board"
                value={hospitalId}
                onChange={(e) => navigate(`/board/${e.target.value}`)}
                className="rounded-slip border border-line-dark bg-ink-card px-3 py-2 font-mono text-xs font-bold text-paper-light outline-none focus:border-marigold"
              >
                {allHospitals.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name} ({h.area})
                  </option>
                ))}
              </select>
            )}

            <MagneticButton
              size="xs"
              variant={soundEnabled ? 'marigold' : 'ghostDark'}
              onClick={handleToggleSound}
              cursorText="Chime"
              icon={<SpeakerWaveIcon className="h-4 w-4" muted={!soundEnabled} />}
              label={soundEnabled ? 'CHIME ON' : 'MUTED'}
            />

            <MagneticButton
              size="xs"
              variant="ghostDark"
              onClick={toggleLanguage}
              cursorText="Language"
              label={lang === 'en' ? 'ಕನ್ನಡ' : 'EN'}
            />

            <MagneticButton
              size="xs"
              variant="ghostDark"
              onClick={handleToggleFullscreen}
              cursorText="Fullscreen"
              label={isFullscreen ? 'EXIT TV' : 'FULLSCREEN'}
            />

            <div className="rounded-slip border border-line-dark bg-ink-card px-3.5 py-1.5 text-right">
              <span className="block font-mono text-[9px] uppercase tracking-wider text-paper/50">
                IST · BENGALURU
              </span>
              <span className="font-mono text-lg font-extrabold tracking-wider text-marigold sm:text-xl">
                {timeString}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Live Announcement Flash Ribbon */}
      <AnimatePresence mode="wait">
        {lastAnnouncement && (
          <motion.div
            key={`${lastAnnouncement.label}-${lastAnnouncement.at}`}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="border-b-2 border-ink bg-marigold px-4 py-2.5 text-ink sm:px-8"
          >
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 font-sans text-sm font-extrabold sm:text-base">
                <BellRingIcon className="h-5 w-5 text-signal" ringing />
                <span className="font-mono uppercase tracking-stamp text-xs bg-ink text-marigold px-2 py-0.5">
                  NOW CALLING
                </span>
                <span>
                  Token <strong className="font-mono text-lg">{lastAnnouncement.label}</strong> →{' '}
                  {lang === 'kn' && lastAnnouncement.deptNameKn
                    ? lastAnnouncement.deptNameKn
                    : lastAnnouncement.deptName}{' '}
                  ({lastAnnouncement.room})
                </span>
              </div>
              <span className="font-mono text-xs font-bold">
                CALLED AT {lastAnnouncement.at}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Giant Split-Flap Grid */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
        {loading ? (
          <div className="mx-auto max-w-xl py-16">
            <TicketSkeleton lines={5} label="INITIALIZING HALL DISPLAY" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {departments.map((dept) => {
              const isClosed = dept.status === 'closed';
              const isPaused = dept.status === 'paused';
              const recentlyCalled = lastAnnouncement?.label === dept.currentLabel;

              return (
                <motion.section
                  key={dept._id}
                  layout
                  className={`flex flex-col justify-between rounded-slip border-2 p-5 sm:p-6 transition-colors ${
                    recentlyCalled
                      ? 'border-marigold bg-[#221F17]'
                      : 'border-line-dark bg-ink-card'
                  }`}
                >
                  {/* Dept Top Strip */}
                  <div className="flex items-start justify-between gap-3 border-b border-dashed border-line-dark pb-4">
                    <div>
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-marigold">
                        {dept.room}
                      </span>
                      <h2 className="mt-1 font-display-variable text-2xl font-bold text-paper-light sm:text-3xl">
                        {dept.name}
                      </h2>
                      {dept.nameKn && (
                        <p className="font-kannada text-sm font-medium text-paper/70">
                          {dept.nameKn}
                        </p>
                      )}
                    </div>
                    <RubberStamp status={dept.status} size="xs" />
                  </div>

                  {/* Giant Split-Flap Numeral */}
                  <div className="my-6 flex flex-col items-center justify-center py-2">
                    <span className="mb-2.5 font-mono text-[11px] font-bold uppercase tracking-stamp text-paper/55">
                      {t('nowServing')} · ಈಗ ಸೇವೆಯಲ್ಲಿದೆ
                    </span>
                    <FlapNumber
                      value={isClosed ? `${dept.prefix}----` : dept.currentLabel}
                      size="tv"
                      variant={
                        isClosed
                          ? 'dark'
                          : isPaused
                            ? 'paper'
                            : recentlyCalled
                              ? 'signal'
                              : 'marigold'
                      }
                      soundOnFlip={soundEnabled}
                    />
                  </div>

                  {/* Bottom Waiting Queue Bar */}
                  <div className="flex items-center justify-between border-t border-dashed border-line-dark pt-4 font-mono text-xs sm:text-sm">
                    <div>
                      <span className="text-paper/55">{t('waiting')}: </span>
                      <strong className="text-base font-extrabold text-paper-light">
                        {dept.waitingCount}
                      </strong>
                    </div>
                    <div>
                      <span className="text-paper/55">{t('estWait')}: </span>
                      <strong className="text-marigold">
                        ~{dept.waitingCount * dept.avgServiceMins} {t('mins')}
                      </strong>
                    </div>
                  </div>
                </motion.section>
              );
            })}
          </div>
        )}
      </main>

      {/* Bottom Corridor Instructions Footer */}
      <footer className="border-t border-line-dark bg-[#0D0D0C] px-4 py-3 font-mono text-xs text-paper/65 sm:px-8">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <span>
            PLEASE KEEP YOUR DIGITAL SLIP OR OPD CARD READY WHEN YOUR NUMBER FLIPS · ದಯವಿಟ್ಟು ನಿಮ್ಮ
            ಟೋಕನ್ ಸಿದ್ಧವಾಗಿಟ್ಟುಕೊಳ್ಳಿ
          </span>
          <Link to="/" className="text-marigold hover:underline">
            ← Return to QueueLess Counter
          </Link>
        </div>
      </footer>
    </div>
  );
}
