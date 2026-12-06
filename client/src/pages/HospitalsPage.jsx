import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import socketService from '../services/socket';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import FlapNumber from '../components/ui/FlapNumber';
import MagneticButton from '../components/ui/MagneticButton';
import RubberStamp from '../components/ui/RubberStamp';
import TiltCard from '../components/ui/TiltCard';
import TicketSkeleton from '../components/ui/TicketSkeleton';
import {
  TvBoardIcon,
  TicketSlipIcon,
  HospitalBuildingIcon,
} from '../components/ui/AnimatedIcons';

const BANGALORE_AREAS = [
  'All',
  'KR Market',
  'Shivajinagar',
  'Majestic',
  'Malleshwaram',
  'Jayanagar',
];

export default function HospitalsPage() {
  const { t, lang } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState('All');

  useEffect(() => {
    let mounted = true;
    let rooms = [];
    api
      .getHospitals()
      .then((data) => {
        if (!mounted) return;
        setHospitals(data);
        // Server only broadcasts queue:update to hospital/dept rooms.
        rooms = data.map((h) => `hospital:${h._id}`);
        rooms.forEach((r) => socketService.join(r));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    socketService.connect();
    const unsub = socketService.on('queue:update', (update) => {
      setHospitals((prev) =>
        prev.map((h) => {
          if (h._id !== update.hospitalId) return h;
          const depts = (h.departments || []).map((d) =>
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
            departments: depts,
            totalWaiting: depts.reduce((acc, d) => acc + d.waitingCount, 0),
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

  const areaOptions = useMemo(() => {
    const dynamicAreas = hospitals.map((h) => h.area).filter(Boolean);
    return Array.from(new Set([...BANGALORE_AREAS, ...dynamicAreas]));
  }, [hospitals]);

  const filteredHospitals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hospitals.filter((h) => {
      const areaMatch =
        selectedArea === 'All' || h.area.toLowerCase() === selectedArea.toLowerCase();
      if (!areaMatch) return false;
      if (!q) return true;
      const inHosp =
        h.name.toLowerCase().includes(q) ||
        (h.nameKn || '').toLowerCase().includes(q) ||
        h.area.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q);
      const inDept = (h.departments || []).some(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.prefix.toLowerCase() === q
      );
      return inHosp || inDept;
    });
  }, [hospitals, search, selectedArea]);

  const handleBookDepartment = (hospitalId, departmentId) => {
    const targetUrl = `/patient?hospitalId=${hospitalId}&departmentId=${departmentId}`;
    if (!isAuthenticated) {
      navigate('/login', { state: { from: targetUrl } });
      return;
    }
    if (user?.role === 'patient') {
      navigate(targetUrl);
    } else {
      navigate('/login', {
        state: { from: targetUrl, switchRoleHint: 'Sign in as a patient to book an OPD token.' },
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Masthead */}
      <div className="border-b border-line pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase tracking-stamp text-teal">
          <HospitalBuildingIcon className="h-4 w-4" />
          <span>BENGALURU GOVERNMENT HOSPITALS · LIVE OPD DIRECTORY</span>
        </div>
        <h1 className="mt-2 font-display-variable text-4xl font-extrabold text-ink sm:text-5xl">
          Inspect live counters across Bengaluru.
        </h1>
        <p className="mt-2 max-w-2xl font-sans text-base text-ink-soft">
          Filter by neighbourhood, check real-time split-flap numbers and waiting counts per
          department, and tear a token slip before heading out.
        </p>

        {/* Search + Area Filter Strip */}
        <div className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <label htmlFor="hospital-search" className="sr-only">
              Search hospitals or departments
            </label>
            <div className="flex items-center border border-line rounded-xl bg-paper-light px-3.5 py-2.5 shadow-slip">
              <span className="mr-2 font-mono text-xs font-bold text-ink-muted">[FIND]</span>
              <input
                id="hospital-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full bg-transparent font-sans text-sm font-medium text-ink outline-none placeholder:text-ink-muted"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="font-mono text-xs font-bold text-signal"
                >
                  CLEAR
                </button>
              )}
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter hospitals by Bangalore area"
            className="flex flex-wrap gap-2 lg:col-span-7"
          >
            {areaOptions.map((area) => {
              const active = selectedArea === area;
              return (
                <button
                  key={area}
                  type="button"
                  data-cursor="Filter Area"
                  onClick={() => setSelectedArea(area)}
                  className={`rounded-slip border-2 px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                    active
                      ? 'border-ink bg-signal text-paper-light shadow-press'
                      : 'border-line bg-paper-light text-ink hover:border-ink'
                  }`}
                >
                  {area === 'All' ? t('allAreas') : area}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hospital Cards */}
      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <TicketSkeleton lines={5} label="LOADING HOSPITAL DIRECTORY" />
          <TicketSkeleton lines={5} label="SYNCING OPD COUNTERS" />
        </div>
      ) : filteredHospitals.length === 0 ? (
        <div className="mt-12 border-2 border-solid border-ink bg-paper-light p-10 text-center">
          <p className="font-display-variable text-2xl font-bold text-ink">
            No hospital counter matched “{search || selectedArea}”.
          </p>
          <p className="mt-2 font-sans text-sm text-ink-soft">
            Reset the area filter or search for Victoria, Bowring, Malleshwaram, or Orthopaedics.
          </p>
          <div className="mt-5">
            <MagneticButton
              variant="ink"
              size="sm"
              onClick={() => {
                setSearch('');
                setSelectedArea('All');
              }}
              label="Show All Bengaluru Hospitals"
            />
          </div>
        </div>
      ) : (
        <div className="mt-10 space-y-10">
          {filteredHospitals.map((hospital, hIdx) => (
            <motion.section
              key={hospital._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: hIdx * 0.06, duration: 0.36 }}
              aria-labelledby={`hosp-title-${hospital._id}`}
              className="perforated-bottom border border-line rounded-xl bg-paper-light shadow-slip-lift"
            >
              {/* Hospital Header Band */}
              <div className="flex flex-col justify-between gap-4 border-b border-line bg-paper-deep/75 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-ink bg-marigold px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-ink">
                      {hospital.area}
                    </span>
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      {hospital.code} · TEL {hospital.phone}
                    </span>
                  </div>
                  <h2
                    id={`hosp-title-${hospital._id}`}
                    className="mt-1.5 font-display-variable text-2xl font-extrabold text-ink sm:text-3xl"
                  >
                    {lang === 'kn' && hospital.nameKn ? hospital.nameKn : hospital.name}
                  </h2>
                  <p className="font-sans text-xs text-ink-soft sm:text-sm">
                    {hospital.address}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <MagneticButton
                    to={`/board/${hospital._id}`}
                    variant="ink"
                    size="sm"
                    cursorText="TV Hall"
                    icon={<TvBoardIcon className="h-4 w-4 text-marigold" />}
                    label="Waiting Hall TV"
                  />
                </div>
              </div>

              {/* Department Grid */}
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3 sm:p-7">
                {(hospital.departments || []).map((dept) => {
                  const isClosed = dept.status === 'closed';
                  return (
                    <TiltCard
                      key={dept._id}
                      maxTilt={2.5}
                      className="flex flex-col justify-between rounded-slip border-2 border-line bg-paper p-4 transition-colors hover:border-ink"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal">
                              PREFIX {dept.prefix} · {dept.room}
                            </span>
                            <h3 className="mt-0.5 font-sans text-base font-extrabold text-ink">
                              {lang === 'kn' && dept.nameKn ? dept.nameKn : dept.name}
                            </h3>
                          </div>
                          <RubberStamp status={dept.status} size="xs" />
                        </div>

                        <div className="mt-4 flex items-end justify-between border-y border-solid border-line py-3">
                          <div>
                            <span className="block font-mono text-[10px] uppercase text-ink-muted">
                              {t('nowServing')}
                            </span>
                            <div className="mt-1">
                              <FlapNumber
                                value={isClosed ? `${dept.prefix}----` : dept.currentLabel}
                                size="sm"
                                variant={isClosed ? 'paper' : 'dark'}
                              />
                            </div>
                          </div>

                          <div className="text-right font-mono">
                            <span className="block text-[10px] uppercase text-ink-muted">
                              {t('waiting')}
                            </span>
                            <span className="text-lg font-extrabold text-ink">
                              {dept.waitingCount}
                            </span>
                            <span className="block text-[11px] font-semibold text-teal">
                              ~{dept.waitingCount * dept.avgServiceMins} {t('mins')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-ink-muted">
                          Avg {dept.avgServiceMins}m / consult
                        </span>
                        <MagneticButton
                          size="xs"
                          variant={isClosed ? 'ghost' : 'signal'}
                          disabled={isClosed}
                          cursorText="Book"
                          onClick={() => handleBookDepartment(hospital._id, dept._id)}
                          icon={<TicketSlipIcon className="h-3.5 w-3.5" />}
                          label={isClosed ? 'Closed' : 'Book Token'}
                        />
                      </div>
                    </TiltCard>
                  );
                })}
              </div>
            </motion.section>
          ))}
        </div>
      )}
    </div>
  );
}
