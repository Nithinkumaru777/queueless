import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import socketService from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { playStationChime } from '../../utils/feedback';
import FlapNumber from '../../components/ui/FlapNumber';
import MagneticButton from '../../components/ui/MagneticButton';
import RubberStamp from '../../components/ui/RubberStamp';
import CountUpNumber from '../../components/ui/CountUpNumber';
import TicketSkeleton from '../../components/ui/TicketSkeleton';
import { slipToast } from '../../components/ui/TokenToast';
import {
  BellRingIcon,
  TvBoardIcon,
  StethoscopeIcon,
  ClockTickIcon,
} from '../../components/ui/AnimatedIcons';

export default function StaffConsole() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();

  const assignedHospitalId = user?.hospital?._id || 'hosp_victoria';

  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);

  const loadDepartments = useCallback(async () => {
    try {
      const list = await api.getDepartmentsByHospital(assignedHospitalId);
      setDepartments(list || []);
      setSelectedDeptId((prev) => prev || list?.[0]?._id || '');
    } catch (err) {
      slipToast.error('Could not load hospital counters', err.message);
    }
  }, [assignedHospitalId]);

  const loadQueue = useCallback(async (deptId) => {
    if (!deptId) return;
    try {
      const snap = await api.getDepartmentQueue(deptId);
      setQueueData(snap);
      setDepartments((prev) =>
        prev.map((d) => (d._id === snap.department._id ? snap.department : d))
      );
    } catch (err) {
      slipToast.error('Could not refresh queue', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    if (selectedDeptId) {
      loadQueue(selectedDeptId);
    }
  }, [selectedDeptId, loadQueue]);

  // Live socket subscription for this department & hospital
  useEffect(() => {
    if (!selectedDeptId) return;
    const deptRoom = `dept:${selectedDeptId}`;
    const hospRoom = `hospital:${assignedHospitalId}`;
    socketService.join(deptRoom);
    socketService.join(hospRoom);

    const offUpdate = socketService.on('queue:update', (upd) => {
      if (upd.departmentId === selectedDeptId) {
        loadQueue(selectedDeptId);
      } else if (upd.hospitalId === assignedHospitalId) {
        loadDepartments();
      }
    });

    return () => {
      socketService.leave(deptRoom);
      socketService.leave(hospRoom);
      offUpdate();
    };
  }, [selectedDeptId, assignedHospitalId, loadQueue, loadDepartments]);

  const handleCallNext = useCallback(async () => {
    if (!selectedDeptId || actionBusy) return;
    setActionBusy(true);
    try {
      const snap = await api.callNextToken(selectedDeptId);
      setQueueData(snap);
      playStationChime();
      if (snap.currentServing) {
        slipToast.called(
          `Calling ${snap.currentServing.label}`,
          `Patient: ${snap.currentServing.patientName}`
        );
      } else {
        slipToast.info('Queue Cleared', 'All waiting patients have been served.');
      }
    } catch (err) {
      slipToast.error('Call Next Blocked', err.message);
    } finally {
      setActionBusy(false);
    }
  }, [selectedDeptId, actionBusy]);

  // Spacebar shortcut for "CALL NEXT"
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
        return;
      }
      e.preventDefault();
      handleCallNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCallNext]);

  const handleSkip = async () => {
    if (!selectedDeptId || actionBusy) return;
    setActionBusy(true);
    try {
      const snap = await api.skipCurrentToken(selectedDeptId);
      setQueueData(snap);
      slipToast.info('Skipped Current Token', 'Marked as SKIPPED; ready for Recall if they arrive.');
    } catch (err) {
      slipToast.error('Cannot Skip', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRecall = async () => {
    if (!selectedDeptId || actionBusy) return;
    setActionBusy(true);
    try {
      const snap = await api.recallToken(selectedDeptId);
      setQueueData(snap);
      playStationChime();
      slipToast.called(
        `Recalled ${snap.currentServing?.label || 'Token'}`,
        'Flashing on Waiting Hall TV board.'
      );
    } catch (err) {
      slipToast.error('Cannot Recall', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleTogglePause = async () => {
    if (!queueData?.department || actionBusy) return;
    const currentStatus = queueData.department.status;
    const nextStatus = currentStatus === 'open' ? 'paused' : 'open';
    setActionBusy(true);
    try {
      await api.updateDepartmentStatus(selectedDeptId, nextStatus);
      await loadQueue(selectedDeptId);
      slipToast.info(
        nextStatus === 'paused' ? 'Counter Paused' : 'Counter Resumed',
        `${queueData.department.name} is now ${nextStatus.toUpperCase()}.`
      );
    } catch (err) {
      slipToast.error('Status Update Failed', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const dept = queueData?.department;
  const currentServing = queueData?.currentServing;
  const waitingQueue = queueData?.waitingQueue || [];
  const skippedQueue = queueData?.skippedQueue || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Staff Console Masthead */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase tracking-stamp text-signal">
            <StethoscopeIcon className="h-4 w-4" />
            <span>
              STAFF OPD DISPATCH CONSOLE · {user?.hospital?.name || 'VICTORIA HOSPITAL'}
            </span>
          </div>
          <h1 className="mt-1 font-display-variable text-3xl font-extrabold text-ink sm:text-5xl">
            Counter Operator Desk
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="border border-solid border-ink bg-paper-deep px-3 py-1.5 font-mono text-xs font-bold text-ink">
            SHORTCUT: PRESS [SPACE] TO CALL NEXT
          </span>
          <MagneticButton
            size="sm"
            variant="ink"
            to={`/board/${assignedHospitalId}`}
            cursorText="TV Hall"
            icon={<TvBoardIcon className="h-4 w-4 text-marigold" />}
            label="Open Waiting Hall TV"
          />
        </div>
      </div>

      {/* Department Selector Tabs (Strictly Assigned Hospital) */}
      <div
        role="tablist"
        aria-label="Departments in your assigned hospital"
        className="mt-6 flex flex-wrap gap-2"
      >
        {departments.map((d) => {
          const active = d._id === selectedDeptId;
          return (
            <button
              key={d._id}
              type="button"
              role="tab"
              aria-selected={active}
              data-cursor="Switch Wing"
              onClick={() => setSelectedDeptId(d._id)}
              className={`flex items-center gap-2 rounded-slip border-2 px-3.5 py-2 font-sans text-xs font-bold transition-colors sm:text-sm ${
                active
                  ? 'border-ink bg-ink text-marigold shadow-press'
                  : 'border-line bg-paper-light text-ink hover:border-ink'
              }`}
            >
              <span className="font-mono text-xs opacity-75">[{d.prefix}]</span>
              <span>{lang === 'kn' && d.nameKn ? d.nameKn : d.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? 'bg-marigold text-ink' : 'bg-paper-deep text-ink-soft'
                }`}
              >
                {d.waitingCount}
              </span>
            </button>
          );
        })}
      </div>

      {loading || !dept ? (
        <div className="mt-8 max-w-2xl">
          <TicketSkeleton lines={5} label="CONNECTING TO OPD COUNTER" />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 7 Cols: Giant Now Serving + Call Next Control Deck */}
          <div className="space-y-6 lg:col-span-7">
            <div className="perforated-bottom border border-line rounded-xl bg-ink p-6 text-paper-light shadow-slip-lift sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-solid border-line-dark pb-4">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-marigold">
                    {dept.room} · SERIES {dept.prefix}
                  </span>
                  <h2 className="mt-0.5 font-display-variable text-2xl font-bold text-paper-light sm:text-3xl">
                    {dept.name}
                  </h2>
                </div>
                <RubberStamp status={dept.status} />
              </div>

              {/* Giant Split-Flap Current Token */}
              <div className="my-8 flex flex-col items-center justify-center text-center">
                <span className="mb-3 font-mono text-xs font-bold uppercase tracking-stamp text-paper/60">
                  {t('nowServing')} · ಈಗ ಕೌಂಟರ್‌ನಲ್ಲಿ
                </span>
                <FlapNumber
                  value={currentServing ? currentServing.label : dept.currentLabel}
                  size="tv"
                  variant={dept.status === 'paused' ? 'paper' : 'marigold'}
                />

                {currentServing ? (
                  <div className="mt-5 border border-line-dark bg-ink-card px-4 py-2.5">
                    <p className="font-sans text-base font-bold text-paper-light">
                      Patient: <span className="text-marigold">{currentServing.patientName}</span>
                    </p>
                    <p className="font-mono text-xs text-paper/60">
                      Tel: {currentServing.patientPhone || 'Walk-in'}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 font-mono text-xs text-paper/60">
                    Counter idle — press CALL NEXT to summon the next waiting patient.
                  </p>
                )}
              </div>

              {/* Huge Primary Action: CALL NEXT */}
              <div className="mt-4">
                <MagneticButton
                  variant="signal"
                  size="xl"
                  disabled={actionBusy || dept.status !== 'open'}
                  onClick={handleCallNext}
                  cursorText="Call Next"
                  icon={<BellRingIcon className="h-6 w-6" ringing={waitingQueue.length > 0} />}
                  label={
                    dept.status !== 'open'
                      ? 'Resume Counter to Call Next'
                      : `${t('callNext').toUpperCase()}  [SPACE]`
                  }
                  className="w-full py-5 text-lg sm:text-xl"
                />
              </div>

              {/* Secondary Operator Actions: Skip, Recall, Pause/Resume */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <MagneticButton
                  variant="ghostDark"
                  size="md"
                  disabled={actionBusy || !currentServing}
                  onClick={handleSkip}
                  cursorText="Skip Token"
                  label="Skip Current"
                  className="w-full"
                />
                <MagneticButton
                  variant="ghostDark"
                  size="md"
                  disabled={actionBusy || (skippedQueue.length === 0 && !currentServing)}
                  onClick={handleRecall}
                  cursorText="Recall"
                  label={
                    skippedQueue.length > 0
                      ? `Recall (${skippedQueue[0].label})`
                      : 'Re-Announce'
                  }
                  className="w-full"
                />
                <MagneticButton
                  variant={dept.status === 'paused' ? 'marigold' : 'ghostDark'}
                  size="md"
                  disabled={actionBusy}
                  onClick={handleTogglePause}
                  cursorText={dept.status === 'paused' ? 'Resume' : 'Pause'}
                  label={dept.status === 'paused' ? 'Resume Counter' : 'Pause Counter'}
                  className="w-full"
                />
              </div>
            </div>

            {/* Today's Department Stats */}
            <div className="grid grid-cols-3 gap-3.5">
              <div className="border border-line rounded-xl bg-paper-light p-4">
                <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                  SERVED TODAY
                </span>
                <div className="mt-1 text-3xl font-extrabold text-teal">
                  <CountUpNumber value={queueData?.stats?.servedToday || 0} />
                </div>
              </div>
              <div className="border border-line rounded-xl bg-paper-light p-4">
                <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                  AVG SERVICE PACE
                </span>
                <div className="mt-1 flex items-baseline gap-1 text-3xl font-extrabold text-ink">
                  <CountUpNumber value={queueData?.stats?.avgServiceMins || 6} />
                  <span className="font-mono text-xs text-ink-muted">min</span>
                </div>
              </div>
              <div className="border border-line rounded-xl bg-paper-light p-4">
                <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                  SKIPPED TODAY
                </span>
                <div className="mt-1 text-3xl font-extrabold text-signal">
                  <CountUpNumber value={queueData?.stats?.skippedToday || 0} />
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Waiting Patient Queue Ledger */}
          <div className="lg:col-span-5">
            <div className="border border-line rounded-xl bg-paper-light shadow-slip">
              <div className="flex items-center justify-between border-b border-line bg-paper-deep px-5 py-3.5">
                <h3 className="font-display-variable text-xl font-bold text-ink">
                  Waiting Queue ({waitingQueue.length})
                </h3>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-teal font-bold">
                  <ClockTickIcon className="h-4 w-4" />~
                  {waitingQueue.length * dept.avgServiceMins}m backlog
                </span>
              </div>

              {waitingQueue.length === 0 ? (
                <div className="p-8 text-center font-sans text-sm text-ink-soft">
                  No patients waiting in {dept.name}.
                </div>
              ) : (
                <ul className="divide-y divide-dashed divide-line max-h-[480px] overflow-y-auto">
                  {waitingQueue.map((item, idx) => (
                    <motion.li
                      key={item._id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-paper-deep/40"
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`rounded-md border border-ink px-2.5 py-1 font-mono text-sm font-extrabold ${
                            idx === 0
                              ? 'bg-marigold text-ink'
                              : 'bg-paper text-ink'
                          }`}
                        >
                          {item.label}
                        </span>
                        <div>
                          <p className="font-sans text-sm font-bold text-ink">
                            {item.patientName}
                          </p>
                          <p className="font-mono text-[11px] text-ink-muted">
                            {idx === 0 ? 'NEXT UP' : `${item.peopleAhead} ahead`} · ETA ~
                            {item.etaMinutes}m
                          </p>
                        </div>
                      </div>
                      {idx === 0 && <RubberStamp status="near" label="NEXT" size="xs" />}
                    </motion.li>
                  ))}
                </ul>
              )}

              {/* Recently Skipped Strip */}
              {skippedQueue.length > 0 && (
                <div className="border-t border-line bg-paper-deep/65 px-5 py-3.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-stamp text-ink-muted">
                    RECENTLY SKIPPED (ELIGIBLE FOR RECALL)
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {skippedQueue.map((sk) => (
                      <span
                        key={sk._id}
                        className="inline-flex items-center gap-1.5 border border-ink/50 bg-paper-light px-2.5 py-1 font-mono text-xs font-bold text-ink-soft"
                      >
                        <span>{sk.label}</span>
                        <span className="text-[10px] text-ink-muted">({sk.patientName})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
