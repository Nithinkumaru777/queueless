import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import socketService from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { playStationChime, triggerTurnVibration } from '../../utils/feedback';
import FlapNumber from '../../components/ui/FlapNumber';
import MagneticButton from '../../components/ui/MagneticButton';
import PerforatedTicket from '../../components/ui/PerforatedTicket';
import RubberStamp from '../../components/ui/RubberStamp';
import LiveWaitRing from '../../components/ui/LiveWaitRing';
import TicketSkeleton from '../../components/ui/TicketSkeleton';
import { slipToast } from '../../components/ui/TokenToast';
import {
  BellRingIcon,
  TicketSlipIcon,
  ClockTickIcon,
  HospitalBuildingIcon,
  TvBoardIcon,
  ArrowRightIcon,
} from '../../components/ui/AnimatedIcons';

const TRAVEL_STORAGE_KEY = 'queueless_travel_mins';

function formatStampTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tokens, setTokens] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'book' | 'history'

  // Travel-time setting (mins) for "Leave Home Now" alert
  const [travelMins, setTravelMins] = useState(() => {
    const saved = Number(localStorage.getItem(TRAVEL_STORAGE_KEY));
    return saved >= 5 && saved <= 90 ? saved : 25;
  });

  // 3-step booking state
  const [bookStep, setBookStep] = useState(1);
  const [selectedHospId, setSelectedHospId] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [newlyPrintedId, setNewlyPrintedId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [myToks, hospList] = await Promise.all([
        api.getMyTokens(),
        api.getHospitals(),
      ]);
      setTokens(myToks || []);
      setHospitals(hospList || []);
    } catch (err) {
      slipToast.error('Failed to sync slips', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Pre-populate booking flow if navigated from /hospitals?hospitalId=...&departmentId=...
  useEffect(() => {
    const qHosp = searchParams.get('hospitalId');
    const qDept = searchParams.get('departmentId');
    if (qHosp) {
      setSelectedHospId(qHosp);
      setActiveTab('book');
      if (qDept) {
        setSelectedDeptId(qDept);
        setBookStep(3);
      } else {
        setBookStep(2);
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Live socket updates
  useEffect(() => {
    if (!user?._id) return;
    socketService.join(`user:${user._id}`);

    const offUpdate = socketService.on('queue:update', () => {
      loadData();
    });

    const offCalled = socketService.on('token:called', (called) => {
      loadData();
      if (called.userId === user._id) {
        playStationChime();
        triggerTurnVibration([220, 80, 220, 80, 300]);
        slipToast.called(
          `Your Token ${called.label} Is Calling Now!`,
          'Proceed directly to the OPD consultation room.'
        );
      }
    });

    return () => {
      offUpdate();
      offCalled();
    };
  }, [user, loadData]);

  const handleTravelChange = (e) => {
    const v = Number(e.target.value);
    setTravelMins(v);
    localStorage.setItem(TRAVEL_STORAGE_KEY, String(v));
  };

  const activeTokens = useMemo(
    () => tokens.filter((tk) => tk.status === 'waiting' || tk.status === 'serving'),
    [tokens]
  );

  // Join each active token's dept room so queue:update (people ahead / now serving) arrives live.
  const activeDeptKey = activeTokens.map((tk) => tk.department._id).sort().join(',');
  useEffect(() => {
    if (!activeDeptKey) return undefined;
    const rooms = activeDeptKey.split(',').map((id) => `dept:${id}`);
    rooms.forEach((r) => socketService.join(r));
    return () => rooms.forEach((r) => socketService.leave(r));
  }, [activeDeptKey]);

  const historyTokens = useMemo(
    () => tokens.filter((tk) => !['waiting', 'serving'].includes(tk.status)),
    [tokens]
  );

  const selectedHospital = hospitals.find((h) => h._id === selectedHospId) || null;
  const selectedDepartment =
    selectedHospital?.departments?.find((d) => d._id === selectedDeptId) || null;

  const handleConfirmBooking = async () => {
    if (!selectedDeptId) return;
    setBookingBusy(true);
    try {
      const issued = await api.createToken({ departmentId: selectedDeptId });
      playStationChime();
      setNewlyPrintedId(issued._id);
      await loadData();
      setActiveTab('active');
      setBookStep(1);
      setSelectedDeptId('');
      slipToast.success(
        `Printed Token ${issued.label}`,
        `${issued.hospital.name} · ${issued.department.name}`
      );
    } catch (err) {
      slipToast.error('Could Not Print Token', err.message);
    } finally {
      setBookingBusy(false);
    }
  };

  const handleCancelToken = async (tokenObj) => {
    setCancellingId(tokenObj._id);
    try {
      await api.cancelToken(tokenObj._id);
      await loadData();
      slipToast.info(
        `Cancelled Token ${tokenObj.label}`,
        'Your spot was released to the next waiting patient.'
      );
    } catch (err) {
      slipToast.error('Cancel Failed', err.message);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Patient Counter Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-line pb-6 md:flex-row md:items-end">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-stamp text-teal">
            CITIZEN OPD COUNTER · {user?.name?.toUpperCase()}
          </span>
          <h1 className="mt-1 font-display-variable text-3xl font-extrabold text-ink sm:text-5xl">
            {t('patientDesk')}
          </h1>
        </div>

        {/* Sub-navigation Tabs */}
        <div role="tablist" className="flex flex-wrap gap-2">
          <MagneticButton
            size="sm"
            variant={activeTab === 'active' ? 'ink' : 'paper'}
            onClick={() => setActiveTab('active')}
            cursorText="Active Slip"
            label={`Active Slips (${activeTokens.length})`}
          />
          <MagneticButton
            size="sm"
            variant={activeTab === 'book' ? 'signal' : 'paper'}
            onClick={() => setActiveTab('book')}
            cursorText="Book New"
            icon={<TicketSlipIcon className="h-4 w-4" />}
            label={t('bookToken')}
          />
          <MagneticButton
            size="sm"
            variant={activeTab === 'history' ? 'ink' : 'paper'}
            onClick={() => setActiveTab('history')}
            cursorText="History"
            label={`Past Slips (${historyTokens.length})`}
          />
        </div>
      </div>

      {/* Commute Threshold Bar */}
      <div className="mt-6 flex flex-col justify-between gap-4 border border-line rounded-xl bg-paper-deep/75 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3">
          <ClockTickIcon className="h-5 w-5 shrink-0 text-teal" />
          <div>
            <p className="font-sans text-sm font-bold text-ink">
              My Travel Time to Hospital:{' '}
              <span className="font-mono text-signal">{travelMins} mins</span>
            </p>
            <p className="font-sans text-xs text-ink-soft">
              We trigger the green “Leave Home Now” banner when your estimated wait drops to or
              below your commute window.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-ink-muted">5m</span>
          <input
            type="range"
            min="5"
            max="75"
            step="5"
            value={travelMins}
            onChange={handleTravelChange}
            aria-label="Travel time to hospital in minutes"
            className="h-2 w-36 accent-signal cursor-pointer"
          />
          <span className="font-mono text-[11px] text-ink-muted">75m</span>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 max-w-2xl">
          <TicketSkeleton lines={5} label="READING ACTIVE OPD SLIPS" />
        </div>
      ) : (
        <div className="mt-8">
          {/* ==================== TAB 1: ACTIVE TOKEN SLIPS ==================== */}
          {activeTab === 'active' && (
            <div className="space-y-8">
              {activeTokens.length === 0 ? (
                <div className="border-2 border-solid border-ink bg-paper-light p-10 text-center">
                  <h2 className="font-display-variable text-2xl font-bold text-ink">
                    You have no active OPD slip right now.
                  </h2>
                  <p className="mt-2 font-sans text-sm text-ink-soft">
                    Pick a Bengaluru government hospital and department to print a live numbered
                    token from home.
                  </p>
                  <div className="mt-6">
                    <MagneticButton
                      variant="signal"
                      size="lg"
                      onClick={() => setActiveTab('book')}
                      icon={<TicketSlipIcon className="h-5 w-5" />}
                      label={t('bookToken')}
                    />
                  </div>
                </div>
              ) : (
                activeTokens.map((tk) => {
                  const isServing = tk.status === 'serving';
                  const shouldLeaveNow =
                    isServing || (tk.status === 'waiting' && tk.etaMinutes <= travelMins);

                  return (
                    <div key={tk._id} className="space-y-3">
                      {/* Leave Home Now / Counter Calling Banner */}
                      <AnimatePresence>
                        {shouldLeaveNow && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            role="alert"
                            className={`flex flex-wrap items-center justify-between gap-3 border border-line rounded-xl px-5 py-3.5 shadow-press ${
                              isServing
                                ? 'bg-signal text-paper-light'
                                : 'bg-marigold text-ink'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <BellRingIcon className="h-6 w-6 shrink-0" ringing />
                              <div>
                                <p className="font-sans text-sm font-extrabold sm:text-base">
                                  {isServing ? t('yourTurn') : t('leaveHomeNow')}
                                </p>
                                <p className="font-mono text-xs opacity-85">
                                  {isServing
                                    ? `Proceed immediately to ${tk.department?.room || 'the OPD counter'} at ${tk.hospital?.name}.`
                                    : `Estimated wait is ~${tk.etaMinutes} mins and your travel setting is ${travelMins} mins.`}
                                </p>
                              </div>
                            </div>
                            <span className="border border-current px-2 py-0.5 font-mono text-[11px] font-extrabold uppercase">
                              {isServing ? 'COUNTER CALLING' : 'COMMUTE ALERT'}
                            </span>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Giant Perforated Active Ticket */}
                      <PerforatedTicket
                        printing={newlyPrintedId === tk._id}
                        tone={tk.peopleAhead <= 3 && !isServing ? 'marigold' : 'paper'}
                        headerLeft={`${tk.hospital?.code || 'BLR-OPD'} · ${tk.hospital?.area?.toUpperCase() || 'BENGALURU'}`}
                        headerRight={`ISSUED ${formatStampTime(tk.issuedAt)}`}
                        footerStub={
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="font-mono text-xs text-ink-soft">
                              PATIENT: <strong className="text-ink">{user?.name}</strong> · ONE
                              ACTIVE SLIP PER DEPT
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <MagneticButton
                                size="xs"
                                variant="ink"
                                to={`/board/${tk.hospital?._id}`}
                                cursorText="TV Hall"
                                icon={<TvBoardIcon className="h-3.5 w-3.5 text-marigold" />}
                                label="Hall TV Display"
                              />
                              <MagneticButton
                                size="xs"
                                variant="ghost"
                                disabled={cancellingId === tk._id}
                                onClick={() => handleCancelToken(tk)}
                                cursorText="Cancel Slip"
                                label={
                                  cancellingId === tk._id ? 'Cancelling…' : 'Cancel Token ×'
                                }
                                className="text-signal border-signal/50 hover:border-signal"
                              />
                            </div>
                          </div>
                        }
                      >
                        {/* Hospital + Department + Status Stamp */}
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-solid border-line pb-5">
                          <div>
                            <p className="font-mono text-xs font-bold uppercase tracking-wider text-teal">
                              {lang === 'kn' && tk.hospital?.nameKn
                                ? tk.hospital.nameKn
                                : tk.hospital?.name}
                            </p>
                            <h2 className="mt-0.5 font-display-variable text-2xl font-extrabold text-ink sm:text-4xl">
                              {lang === 'kn' && tk.department?.nameKn
                                ? tk.department.nameKn
                                : tk.department?.name}
                            </h2>
                            <p className="mt-1 font-mono text-xs text-ink-muted">
                              {tk.department?.room} · {tk.hospital?.address}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {tk.department?.status === 'paused' && (
                              <RubberStamp status="paused" />
                            )}
                            <RubberStamp
                              status={
                                isServing
                                  ? 'serving'
                                  : tk.peopleAhead <= 3
                                    ? 'near'
                                    : 'waiting'
                              }
                              size="lg"
                            />
                          </div>
                        </div>

                        {/* Center Grid: My Token Flap + Now Serving Flap + Live Wait Ring */}
                        <div className="mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                          {/* Col 1: Patient's Own Token */}
                          <div className="lg:col-span-5">
                            <span className="block font-mono text-[11px] font-bold uppercase tracking-stamp text-ink-muted">
                              YOUR OPD TOKEN NUMBER · ನಿಮ್ಮ ಟೋಕನ್
                            </span>
                            <div className="mt-2">
                              <FlapNumber
                                value={tk.label}
                                size="xl"
                                variant={isServing ? 'signal' : 'dark'}
                              />
                            </div>
                            <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-xs">
                              <div>
                                <span className="text-ink-muted">{t('nowServing')}: </span>
                                <strong className="rounded-md bg-ink px-2 py-0.5 text-marigold">
                                  {tk.department?.currentLabel || '—'}
                                </strong>
                              </div>
                              <div>
                                <span className="text-ink-muted">Pace: </span>
                                <strong className="text-ink">
                                  ~{tk.department?.avgServiceMins || 6}m/patient
                                </strong>
                              </div>
                            </div>
                          </div>

                          {/* Col 2: People Ahead + ETA Split Tiles */}
                          <div className="grid grid-cols-2 gap-4 border-y border-solid border-line py-4 lg:col-span-4 lg:border-x lg:border-y-0 lg:px-5 lg:py-2">
                            <div>
                              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                                {t('peopleAhead')}
                              </span>
                              <div className="mt-2">
                                <FlapNumber
                                  value={tk.peopleAhead}
                                  padDigits={2}
                                  size="md"
                                  variant={tk.peopleAhead <= 3 ? 'marigold' : 'paper'}
                                />
                              </div>
                            </div>

                            <div>
                              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                                {t('estWait')}
                              </span>
                              <div className="mt-2 flex items-baseline gap-1">
                                <FlapNumber
                                  value={tk.etaMinutes}
                                  padDigits={2}
                                  size="md"
                                  variant="paper"
                                />
                                <span className="font-mono text-xs font-bold text-ink-soft">
                                  {t('mins')}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Col 3: Live Wait Ring */}
                          <div className="flex justify-center lg:col-span-3">
                            <LiveWaitRing
                              peopleAhead={tk.peopleAhead}
                              initialBaseline={10}
                              status={tk.status}
                              size={168}
                            >
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                                {isServing ? 'AT COUNTER' : 'QUEUE RING'}
                              </span>
                              <span className="mt-0.5 font-mono text-2xl font-extrabold text-ink">
                                {isServing ? 'NOW' : `${tk.etaMinutes}m`}
                              </span>
                              <span className="mt-0.5 font-mono text-[10px] font-bold text-teal">
                                {isServing
                                  ? 'ENTER ROOM'
                                  : tk.peopleAhead <= 3
                                    ? 'TURN NEAR'
                                    : `${tk.peopleAhead} AHEAD`}
                              </span>
                            </LiveWaitRing>
                          </div>
                        </div>
                      </PerforatedTicket>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ==================== TAB 2: 3-STEP BOOK TOKEN FLOW ==================== */}
          {activeTab === 'book' && (
            <div className="mx-auto max-w-4xl">
              {/* Stepper Indicator */}
              <div className="mb-6 grid grid-cols-3 gap-2 border border-line rounded-xl bg-paper-light p-2">
                {[
                  { n: 1, label: '01 · Hospital' },
                  { n: 2, label: '02 · Department' },
                  { n: 3, label: '03 · Print Slip' },
                ].map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    disabled={
                      (s.n === 2 && !selectedHospId) || (s.n === 3 && !selectedDeptId)
                    }
                    onClick={() => setBookStep(s.n)}
                    className={`py-2 text-center font-mono text-xs font-bold uppercase transition-colors ${
                      bookStep === s.n
                        ? 'bg-ink text-marigold'
                        : bookStep > s.n
                          ? 'bg-teal/15 text-teal'
                          : 'text-ink-muted'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Step 1: Pick Hospital */}
              {bookStep === 1 && (
                <div className="space-y-3">
                  <h2 className="font-display-variable text-2xl font-bold text-ink">
                    Step 1 — Select a Bengaluru Government Hospital
                  </h2>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {hospitals.map((h) => (
                      <button
                        key={h._id}
                        type="button"
                        data-cursor="Select Hospital"
                        onClick={() => {
                          setSelectedHospId(h._id);
                          setSelectedDeptId('');
                          setBookStep(2);
                        }}
                        className={`flex flex-col justify-between border-2 p-4 text-left transition-all ${
                          selectedHospId === h._id
                            ? 'border-ink bg-marigold/10 shadow-press'
                            : 'border-ink bg-paper-light hover:bg-paper-deep/65'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="bg-ink px-2 py-0.5 font-mono text-[10px] font-bold text-marigold">
                              {h.area}
                            </span>
                            <span className="font-mono text-[11px] text-ink-muted">{h.code}</span>
                          </div>
                          <h3 className="mt-2 font-display-variable text-xl font-bold text-ink">
                            {lang === 'kn' && h.nameKn ? h.nameKn : h.name}
                          </h3>
                          <p className="mt-1 font-sans text-xs text-ink-soft">{h.address}</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-solid border-line pt-2.5 font-mono text-xs">
                          <span className="text-teal font-bold">
                            {(h.departments || []).filter((d) => d.status !== 'closed').length}{' '}
                            Active Wings
                          </span>
                          <span className="font-bold text-ink">SELECT →</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Pick Department */}
              {bookStep === 2 && selectedHospital && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold uppercase text-teal">
                        {selectedHospital.name} ({selectedHospital.area})
                      </span>
                      <h2 className="font-display-variable text-2xl font-bold text-ink">
                        Step 2 — Choose OPD Department Counter
                      </h2>
                    </div>
                    <MagneticButton
                      size="xs"
                      variant="ghost"
                      onClick={() => setBookStep(1)}
                      label="← Change Hospital"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {(selectedHospital.departments || []).map((d) => {
                      const isClosed = d.status === 'closed';
                      const alreadyBooked = activeTokens.some(
                        (tk) => tk.department?._id === d._id
                      );
                      const estWait = d.waitingCount * d.avgServiceMins;

                      return (
                        <button
                          key={d._id}
                          type="button"
                          disabled={isClosed || alreadyBooked}
                          data-cursor={isClosed ? 'Closed' : 'Pick Counter'}
                          onClick={() => {
                            setSelectedDeptId(d._id);
                            setBookStep(3);
                          }}
                          className={`flex flex-col justify-between border-2 p-4 text-left transition-all ${
                            isClosed || alreadyBooked
                              ? 'border-line bg-paper-deep/40 opacity-60 cursor-not-allowed'
                              : 'border-ink bg-paper-light hover:border-signal hover:shadow-press'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-[10px] font-bold uppercase text-teal">
                                SERIES {d.prefix} · {d.room}
                              </span>
                              <h3 className="mt-0.5 font-sans text-lg font-extrabold text-ink">
                                {lang === 'kn' && d.nameKn ? d.nameKn : d.name}
                              </h3>
                            </div>
                            <RubberStamp
                              status={alreadyBooked ? 'waiting' : d.status}
                              label={alreadyBooked ? 'HELD' : undefined}
                              size="xs"
                            />
                          </div>

                          <div className="mt-4 flex items-end justify-between border-t border-solid border-line pt-3 font-mono text-xs">
                            <div>
                              <span className="text-ink-muted">Serving: </span>
                              <strong className="text-ink">{d.currentLabel}</strong>
                            </div>
                            <div className="text-right">
                              <span className="text-ink-muted">{d.waitingCount} ahead · </span>
                              <strong className="text-signal">~{estWait}m wait</strong>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 3: Confirm & Print Slip */}
              {bookStep === 3 && selectedHospital && selectedDepartment && (
                <PerforatedTicket
                  headerLeft="CONFIRM DIGITAL OPD DISPATCH"
                  headerRight="READY TO PRINT"
                  footerStub={
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <MagneticButton
                        size="sm"
                        variant="ghost"
                        onClick={() => setBookStep(2)}
                        label="← Pick Another Counter"
                      />
                      <MagneticButton
                        size="lg"
                        variant="signal"
                        disabled={bookingBusy}
                        onClick={handleConfirmBooking}
                        cursorText="Print Now"
                        icon={<TicketSlipIcon className="h-5 w-5" />}
                        iconRight={<ArrowRightIcon className="h-4 w-4" />}
                        label={bookingBusy ? 'Feeding Thermal Slip…' : 'Confirm & Print Token Slip'}
                      />
                    </div>
                  }
                >
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-7">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-teal">
                        <HospitalBuildingIcon className="h-4 w-4" />
                        {selectedHospital.name} ({selectedHospital.area})
                      </span>
                      <h2 className="mt-1 font-display-variable text-3xl font-extrabold text-ink">
                        {selectedDepartment.name}
                      </h2>
                      <p className="mt-1 font-mono text-xs text-ink-muted">
                        {selectedDepartment.room} · Patient: {user?.name}
                      </p>
                      <p className="mt-4 font-sans text-sm leading-relaxed text-ink-soft">
                        Your token will join behind{' '}
                        <strong className="font-mono text-ink">
                          {selectedDepartment.waitingCount} waiting patients
                        </strong>
                        . Estimated wait is{' '}
                        <strong className="font-mono text-signal">
                          ~{(selectedDepartment.waitingCount + 1) * selectedDepartment.avgServiceMins}{' '}
                          minutes
                        </strong>{' '}
                        based on the rolling {selectedDepartment.avgServiceMins}-minute pace.
                      </p>
                    </div>

                    <div className="border-2 border-solid border-ink bg-paper p-4 text-center sm:col-span-5">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-stamp text-ink-muted">
                        NEXT ISSUED SLIP ESTIMATE
                      </span>
                      <div className="mt-2 flex justify-center">
                        <FlapNumber
                          value={`${selectedDepartment.prefix}-${String(
                            selectedDepartment.lastIssuedToken + 1
                          ).padStart(3, '0')}`}
                          size="md"
                          variant="dark"
                        />
                      </div>
                      <span className="mt-2 block font-mono text-[11px] text-teal">
                        Currently serving {selectedDepartment.currentLabel}
                      </span>
                    </div>
                  </div>
                </PerforatedTicket>
              )}
            </div>
          )}

          {/* ==================== TAB 3: PAST TOKENS HISTORY ==================== */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              {historyTokens.length === 0 ? (
                <div className="border-2 border-solid border-ink bg-paper-light p-8 text-center font-sans text-sm text-ink-soft">
                  No past OPD token slips recorded yet.
                </div>
              ) : (
                historyTokens.map((tk, idx) => (
                  <motion.div
                    key={tk._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="flex flex-col justify-between gap-4 border border-line rounded-xl bg-paper-light px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <FlapNumber value={tk.label} size="sm" variant="paper" />
                      <div>
                        <h3 className="font-sans text-base font-extrabold text-ink">
                          {tk.department?.name} ·{' '}
                          <span className="font-normal text-ink-soft">{tk.hospital?.name}</span>
                        </h3>
                        <p className="font-mono text-xs text-ink-muted">
                          Issued {formatStampTime(tk.issuedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <RubberStamp status={tk.status} />
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
