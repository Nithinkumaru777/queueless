import React, { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import CountUpNumber from '../../components/ui/CountUpNumber';
import MagneticButton from '../../components/ui/MagneticButton';
import FormField from '../../components/ui/FormField';
import RubberStamp from '../../components/ui/RubberStamp';
import TicketSkeleton from '../../components/ui/TicketSkeleton';
import { slipToast } from '../../components/ui/TokenToast';
import { HospitalBuildingIcon, TicketSlipIcon } from '../../components/ui/AnimatedIcons';

function SlipChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="border border-line rounded-xl bg-paper-light px-3.5 py-2.5 font-mono text-xs shadow-slip">
      <p className="mb-1 border-b border-solid border-line pb-1 font-bold text-ink">
        {label}
      </p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="text-ink-soft">{entry.name}:</span>
          <strong style={{ color: entry.color }}>{entry.value}</strong>
        </p>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const { user: currentAdmin } = useAuth();

  const [tab, setTab] = useState('overview'); // 'overview' | 'hospitals' | 'departments' | 'users'
  const [stats, setStats] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Hospital CRUD state
  const [editingHospId, setEditingHospId] = useState(null);
  const [hospForm, setHospForm] = useState({
    name: '',
    nameKn: '',
    area: '',
    code: '',
    address: '',
    phone: '',
  });

  // Department CRUD state
  const [deptHospitalId, setDeptHospitalId] = useState('hosp_victoria');
  const [editingDeptId, setEditingDeptId] = useState(null);
  const [deptForm, setDeptForm] = useState({
    name: '',
    nameKn: '',
    prefix: '',
    room: '',
    avgServiceMins: 6,
    status: 'open',
  });

  // Staff Account Form
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '+91 ',
    password: '',
    hospitalId: 'hosp_victoria',
  });

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, hospRes, usersRes] = await Promise.all([
        api.getAdminStats(),
        api.getHospitals(),
        api.getAdminUsers(),
      ]);
      setStats(statsRes);
      setHospitals(hospRes || []);
      setUsers(usersRes || []);
      if (hospRes?.length > 0) {
        setDeptHospitalId((prev) =>
          hospRes.some((h) => h._id === prev) ? prev : hospRes[0]._id
        );
        setStaffForm((prev) => ({
          ...prev,
          hospitalId: hospRes.some((h) => h._id === prev.hospitalId)
            ? prev.hospitalId
            : hospRes[0]._id,
        }));
      }
    } catch (err) {
      slipToast.error('Admin sync failed', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // ---------------- HOSPITAL CRUD HANDLERS ----------------
  const handleSaveHospital = async (e) => {
    e.preventDefault();
    try {
      if (editingHospId) {
        await api.updateHospital(editingHospId, hospForm);
        slipToast.success('Hospital Updated', hospForm.name);
      } else {
        await api.createHospital(hospForm);
        slipToast.success('Hospital Registered', hospForm.name);
      }
      setEditingHospId(null);
      setHospForm({ name: '', nameKn: '', area: '', code: '', address: '', phone: '' });
      await loadAll();
    } catch (err) {
      slipToast.error('Hospital Save Failed', err.message);
    }
  };

  const startEditHospital = (h) => {
    setEditingHospId(h._id);
    setHospForm({
      name: h.name || '',
      nameKn: h.nameKn || '',
      area: h.area || '',
      code: h.code || '',
      address: h.address || '',
      phone: h.phone || '',
    });
  };

  const handleDeleteHospital = async (h) => {
    try {
      await api.deleteHospital(h._id);
      slipToast.info('Hospital Deleted', h.name);
      await loadAll();
    } catch (err) {
      slipToast.error('Delete Failed', err.message);
    }
  };

  // ---------------- DEPARTMENT CRUD HANDLERS ----------------
  const selectedHospitalObj =
    hospitals.find((h) => h._id === deptHospitalId) || hospitals[0];

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    if (!selectedHospitalObj) return;
    try {
      if (editingDeptId) {
        await api.updateDepartment(selectedHospitalObj._id, editingDeptId, deptForm);
        slipToast.success('Department Updated', deptForm.name);
      } else {
        await api.createDepartment(selectedHospitalObj._id, deptForm);
        slipToast.success('Department Added', `${deptForm.prefix} · ${deptForm.name}`);
      }
      setEditingDeptId(null);
      setDeptForm({
        name: '',
        nameKn: '',
        prefix: '',
        room: '',
        avgServiceMins: 6,
        status: 'open',
      });
      await loadAll();
    } catch (err) {
      slipToast.error('Department Save Failed', err.message);
    }
  };

  const startEditDepartment = (d) => {
    setEditingDeptId(d._id);
    setDeptForm({
      name: d.name || '',
      nameKn: d.nameKn || '',
      prefix: d.prefix || '',
      room: d.room || '',
      avgServiceMins: d.avgServiceMins || 6,
      status: d.status || 'open',
    });
  };

  const handleDeleteDepartment = async (d) => {
    try {
      await api.deleteDepartment(selectedHospitalObj._id, d._id);
      slipToast.info('Department Deleted', d.name);
      await loadAll();
    } catch (err) {
      slipToast.error('Delete Failed', err.message);
    }
  };

  // ---------------- STAFF & USERS HANDLERS ----------------
  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      const created = await api.createStaffAccount(staffForm);
      slipToast.success(
        `Staff Account Provisioned: ${created.name}`,
        `Assigned to ${created.hospital?.name || 'Hospital'}`
      );
      setStaffForm((prev) => ({
        ...prev,
        name: '',
        email: '',
        phone: '+91 ',
        password: '',
      }));
      await loadAll();
    } catch (err) {
      slipToast.error('Could Not Create Staff', err.message);
    }
  };

  const handleDeleteUser = async (u) => {
    try {
      await api.deleteUser(u._id);
      slipToast.info('User Removed', u.email);
      await loadAll();
    } catch (err) {
      slipToast.error('Could Not Remove User', err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Admin Masthead */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 lg:flex-row lg:items-end">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-stamp text-signal">
            CIVIC HEALTH DIRECTORATE · ADMIN LEDGER
          </span>
          <h1 className="mt-1 font-display-variable text-3xl font-extrabold text-ink sm:text-5xl">
            Bengaluru OPD Command Ledger
          </h1>
        </div>

        <div role="tablist" className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: '01 · Overview & Charts' },
            { id: 'hospitals', label: `02 · Hospitals (${hospitals.length})` },
            { id: 'departments', label: '03 · Departments CRUD' },
            { id: 'users', label: `04 · Staff & Users (${users.length})` },
          ].map((item) => (
            <MagneticButton
              key={item.id}
              size="sm"
              variant={tab === item.id ? 'ink' : 'paper'}
              onClick={() => setTab(item.id)}
              cursorText="Switch Ledger"
              label={item.label}
            />
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 max-w-2xl">
          <TicketSkeleton lines={5} label="COMPILING CITYWIDE OPD ANALYTICS" />
        </div>
      ) : (
        <div className="mt-8">
          {/* ==================== TAB 1: OVERVIEW & RECHARTS ==================== */}
          {tab === 'overview' && stats && (
            <div className="space-y-8">
              {/* Stat Count-Up Tiles */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <div className="border border-line rounded-xl bg-paper-light p-4 shadow-slip">
                  <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    TOKENS TODAY
                  </span>
                  <div className="mt-1 text-3xl font-extrabold text-ink">
                    <CountUpNumber value={stats.totals.totalTokensToday} />
                  </div>
                </div>
                <div className="border border-line rounded-xl bg-paper-light p-4 shadow-slip">
                  <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    SERVED TODAY
                  </span>
                  <div className="mt-1 text-3xl font-extrabold text-teal">
                    <CountUpNumber value={stats.totals.servedToday} />
                  </div>
                </div>
                <div className="border border-line rounded-xl bg-paper-light p-4 shadow-slip">
                  <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    ACTIVE WAITING
                  </span>
                  <div className="mt-1 text-3xl font-extrabold text-signal">
                    <CountUpNumber value={stats.totals.activeWaiting} />
                  </div>
                </div>
                <div className="border border-line rounded-xl bg-paper-light p-4 shadow-slip">
                  <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    AVG WAIT PER WING
                  </span>
                  <div className="mt-1 text-3xl font-extrabold text-ink">
                    <CountUpNumber value={stats.totals.avgWaitMins} suffix="m" />
                  </div>
                </div>
                <div className="col-span-2 border border-line rounded-xl bg-marigold/10 p-4 shadow-slip lg:col-span-1">
                  <span className="font-mono text-[10px] font-bold uppercase text-ink">
                    OPEN COUNTERS
                  </span>
                  <div className="mt-1 font-mono text-3xl font-extrabold text-ink">
                    {stats.totals.openDepartments}/{stats.totals.departmentsCount}
                  </div>
                </div>
              </div>

              {/* Charts Row 1: Tokens per Hour + Avg Wait per Hospital */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Chart 1: Tokens per Hour Today */}
                <section className="border border-line rounded-xl bg-paper-light p-5 shadow-slip">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-stamp text-teal">
                    HOURLY OPD DISPATCH · TODAY
                  </span>
                  <h2 className="mt-1 font-display-variable text-xl font-bold text-ink">
                    Tokens Issued vs. Served per Hour
                  </h2>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={stats.tokensByHour}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D9D1C3" />
                        <XAxis
                          dataKey="hour"
                          tick={{ fill: '#141414', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        />
                        <YAxis
                          tick={{ fill: '#141414', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        />
                        <Tooltip content={<SlipChartTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12, fontFamily: 'JetBrains Mono' }} />
                        <Area
                          type="monotone"
                          dataKey="issued"
                          name="Issued Slips"
                          stroke="#E8462B"
                          fill="#E8462B"
                          fillOpacity={0.2}
                          strokeWidth={2.5}
                          animationDuration={900}
                        />
                        <Area
                          type="monotone"
                          dataKey="served"
                          name="Consultations Done"
                          stroke="#0F4C4A"
                          fill="#0F4C4A"
                          fillOpacity={0.22}
                          strokeWidth={2.5}
                          animationDuration={1100}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Chart 2: Avg Wait per Hospital */}
                <section className="border border-line rounded-xl bg-paper-light p-5 shadow-slip">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-stamp text-signal">
                    HOSPITAL WAIT COMPARISON · MINUTES
                  </span>
                  <h2 className="mt-1 font-display-variable text-xl font-bold text-ink">
                    Average Queue Wait by Hospital
                  </h2>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.avgWaitByHospital} layout="vertical" margin={{ left: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D9D1C3" />
                        <XAxis
                          type="number"
                          unit="m"
                          tick={{ fill: '#141414', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        />
                        <YAxis
                          type="category"
                          dataKey="shortName"
                          width={90}
                          tick={{ fill: '#141414', fontSize: 11, fontFamily: 'Satoshi', fontWeight: 700 }}
                        />
                        <Tooltip content={<SlipChartTooltip />} />
                        <Bar
                          dataKey="avgWaitMins"
                          name="Avg Wait (mins)"
                          fill="#F2B33D"
                          stroke="#141414"
                          strokeWidth={1.5}
                          animationDuration={950}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              {/* Chart 3: Department Load Across City */}
              <section className="border border-line rounded-xl bg-paper-light p-5 shadow-slip">
                <span className="font-mono text-[10px] font-bold uppercase tracking-stamp text-ink-muted">
                  SPECIALTY DEMAND LEDGER
                </span>
                <h2 className="mt-1 font-display-variable text-xl font-bold text-ink">
                  Department Load Across All Hospitals (Served vs. Waiting)
                </h2>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.departmentLoad}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#D9D1C3" />
                      <XAxis
                        dataKey="department"
                        tick={{ fill: '#141414', fontSize: 11, fontFamily: 'Satoshi', fontWeight: 700 }}
                      />
                      <YAxis
                        tick={{ fill: '#141414', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      />
                      <Tooltip content={<SlipChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 12, fontFamily: 'JetBrains Mono' }} />
                      <Bar
                        dataKey="served"
                        name="Served Today"
                        fill="#0F4C4A"
                        stroke="#141414"
                        strokeWidth={1}
                        animationDuration={900}
                      />
                      <Bar
                        dataKey="waiting"
                        name="Currently Waiting"
                        fill="#E8462B"
                        stroke="#141414"
                        strokeWidth={1}
                        animationDuration={1100}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          )}

          {/* ==================== TAB 2: HOSPITALS CRUD ==================== */}
          {tab === 'hospitals' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Form */}
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleSaveHospital}
                  className="border border-line rounded-xl bg-paper-light p-6 shadow-slip"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display-variable text-2xl font-bold text-ink">
                      {editingHospId ? 'Edit Hospital Record' : 'Add Govt. Hospital'}
                    </h2>
                    {editingHospId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHospId(null);
                          setHospForm({
                            name: '',
                            nameKn: '',
                            area: '',
                            code: '',
                            address: '',
                            phone: '',
                          });
                        }}
                        className="font-mono text-xs font-bold text-signal"
                      >
                        CANCEL
                      </button>
                    )}
                  </div>

                  <FormField
                    label="Hospital Name (English)"
                    value={hospForm.name}
                    onChange={(e) => setHospForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                  <FormField
                    label="Hospital Name (Kannada · optional)"
                    value={hospForm.nameKn}
                    onChange={(e) => setHospForm((p) => ({ ...p, nameKn: e.target.value }))}
                  />
                  <FormField
                    label="Bengaluru Area (e.g. Indiranagar, Majestic)"
                    value={hospForm.area}
                    onChange={(e) => setHospForm((p) => ({ ...p, area: e.target.value }))}
                    required
                  />
                  <FormField
                    label="Counter Code (e.g. BLR-IGH-06)"
                    value={hospForm.code}
                    onChange={(e) => setHospForm((p) => ({ ...p, code: e.target.value }))}
                  />
                  <FormField
                    label="Street Address"
                    value={hospForm.address}
                    onChange={(e) => setHospForm((p) => ({ ...p, address: e.target.value }))}
                  />
                  <FormField
                    label="Desk Phone"
                    value={hospForm.phone}
                    onChange={(e) => setHospForm((p) => ({ ...p, phone: e.target.value }))}
                  />

                  <MagneticButton
                    type="submit"
                    variant="signal"
                    size="md"
                    icon={<HospitalBuildingIcon className="h-4 w-4" />}
                    label={editingHospId ? 'Save Hospital Changes' : 'Register Hospital'}
                    className="w-full"
                  />
                </form>
              </div>

              {/* Hospital List */}
              <div className="space-y-3 lg:col-span-7">
                {hospitals.map((h) => (
                  <div
                    key={h._id}
                    className="flex flex-col justify-between gap-4 border border-line rounded-xl bg-paper-light p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-ink px-2 py-0.5 font-mono text-[10px] font-bold text-marigold">
                          {h.area}
                        </span>
                        <span className="font-mono text-xs text-ink-muted">{h.code}</span>
                      </div>
                      <h3 className="mt-1 font-display-variable text-xl font-bold text-ink">
                        {h.name}
                      </h3>
                      <p className="font-sans text-xs text-ink-soft">{h.address}</p>
                      <p className="mt-1 font-mono text-[11px] text-teal">
                        {(h.departments || []).length} departments · {h.totalWaiting || 0} waiting
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <MagneticButton
                        size="xs"
                        variant="paper"
                        onClick={() => startEditHospital(h)}
                        label="Edit"
                      />
                      <MagneticButton
                        size="xs"
                        variant="ghost"
                        onClick={() => handleDeleteHospital(h)}
                        label="Delete"
                        className="text-signal border-signal/50"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: DEPARTMENTS CRUD ==================== */}
          {tab === 'departments' && (
            <div className="space-y-6">
              {/* Hospital Selector Strip */}
              <div className="flex flex-wrap items-center gap-2 border border-line rounded-xl bg-paper-deep p-3.5">
                <span className="font-mono text-xs font-bold uppercase text-ink">
                  MANAGING WINGS FOR:
                </span>
                {hospitals.map((h) => (
                  <button
                    key={h._id}
                    type="button"
                    onClick={() => {
                      setDeptHospitalId(h._id);
                      setEditingDeptId(null);
                    }}
                    className={`rounded-slip border px-3 py-1.5 font-sans text-xs font-bold ${
                      h._id === selectedHospitalObj?._id
                        ? 'border-ink bg-ink text-marigold'
                        : 'border-line bg-paper-light text-ink'
                    }`}
                  >
                    {h.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Department Form */}
                <div className="lg:col-span-5">
                  <form
                    onSubmit={handleSaveDepartment}
                    className="border border-line rounded-xl bg-paper-light p-6 shadow-slip"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-display-variable text-2xl font-bold text-ink">
                        {editingDeptId ? 'Edit Department' : 'Add OPD Department'}
                      </h2>
                      {editingDeptId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDeptId(null);
                            setDeptForm({
                              name: '',
                              nameKn: '',
                              prefix: '',
                              room: '',
                              avgServiceMins: 6,
                              status: 'open',
                            });
                          }}
                          className="font-mono text-xs font-bold text-signal"
                        >
                          CANCEL
                        </button>
                      )}
                    </div>

                    <FormField
                      label="Department Name (e.g. Cardiology)"
                      value={deptForm.name}
                      onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                    <FormField
                      label="Kannada Name (optional)"
                      value={deptForm.nameKn}
                      onChange={(e) => setDeptForm((p) => ({ ...p, nameKn: e.target.value }))}
                    />
                    <FormField
                      label="Token Prefix Letter (A–Z)"
                      value={deptForm.prefix}
                      onChange={(e) =>
                        setDeptForm((p) => ({
                          ...p,
                          prefix: e.target.value.toUpperCase().slice(0, 2),
                        }))
                      }
                      required
                    />
                    <FormField
                      label="Counter / Wing Room Label"
                      value={deptForm.room}
                      onChange={(e) => setDeptForm((p) => ({ ...p, room: e.target.value }))}
                    />
                    <FormField
                      label="Avg Consultation Minutes"
                      type="number"
                      min={1}
                      max={60}
                      value={deptForm.avgServiceMins}
                      onChange={(e) =>
                        setDeptForm((p) => ({ ...p, avgServiceMins: Number(e.target.value) }))
                      }
                      required
                    />

                    <div className="mb-5">
                      <label className="block font-mono text-[10px] font-bold uppercase text-ink-muted mb-1.5">
                        COUNTER STATUS
                      </label>
                      <select
                        value={deptForm.status}
                        onChange={(e) => setDeptForm((p) => ({ ...p, status: e.target.value }))}
                        className="w-full border border-line bg-paper px-3 py-2.5 font-mono text-xs font-bold text-ink outline-none focus:border-ink"
                      >
                        <option value="open">OPEN</option>
                        <option value="paused">PAUSED</option>
                        <option value="closed">CLOSED</option>
                      </select>
                    </div>

                    <MagneticButton
                      type="submit"
                      variant="teal"
                      size="md"
                      icon={<TicketSlipIcon className="h-4 w-4" />}
                      label={editingDeptId ? 'Update Department' : 'Create Department Counter'}
                      className="w-full"
                    />
                  </form>
                </div>

                {/* Department List */}
                <div className="space-y-3 lg:col-span-7">
                  {(selectedHospitalObj?.departments || []).map((d) => (
                    <div
                      key={d._id}
                      className="flex flex-col justify-between gap-3 border border-line rounded-xl bg-paper-light p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="border border-ink bg-ink px-2 py-0.5 font-mono text-xs font-extrabold text-marigold">
                            {d.prefix}
                          </span>
                          <h3 className="font-sans text-base font-extrabold text-ink">
                            {d.name}
                          </h3>
                          <RubberStamp status={d.status} size="xs" />
                        </div>
                        <p className="mt-1 font-mono text-xs text-ink-muted">
                          {d.room} · Serving {d.currentLabel} · {d.waitingCount} waiting · Avg{' '}
                          {d.avgServiceMins}m
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <MagneticButton
                          size="xs"
                          variant="paper"
                          onClick={() => startEditDepartment(d)}
                          label="Edit"
                        />
                        <MagneticButton
                          size="xs"
                          variant="ghost"
                          onClick={() => handleDeleteDepartment(d)}
                          label="Delete"
                          className="text-signal border-signal/50"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: STAFF PROVISIONING & USERS ==================== */}
          {tab === 'users' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Provision Hospital Staff Form */}
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleCreateStaff}
                  className="border border-line rounded-xl bg-paper-light p-6 shadow-slip"
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-stamp text-teal">
                    STAFF CREDENTIAL DISPATCH
                  </span>
                  <h2 className="mt-1 mb-4 font-display-variable text-2xl font-bold text-ink">
                    Create Hospital Staff Account
                  </h2>

                  <FormField
                    label="Staff Full Name"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                  <FormField
                    label="Official Email"
                    type="email"
                    value={staffForm.email}
                    onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                  <FormField
                    label="Phone Number"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                  <FormField
                    label="Initial Password"
                    type="password"
                    value={staffForm.password}
                    onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))}
                    required
                  />

                  <div className="mb-5">
                    <label className="block font-mono text-[10px] font-bold uppercase text-ink-muted mb-1.5">
                      ASSIGNED HOSPITAL
                    </label>
                    <select
                      value={staffForm.hospitalId}
                      onChange={(e) =>
                        setStaffForm((p) => ({ ...p, hospitalId: e.target.value }))
                      }
                      className="w-full border border-line bg-paper px-3 py-2.5 font-sans text-sm font-bold text-ink outline-none focus:border-ink"
                    >
                      {hospitals.map((h) => (
                        <option key={h._id} value={h._id}>
                          {h.name} ({h.area})
                        </option>
                      ))}
                    </select>
                  </div>

                  <MagneticButton
                    type="submit"
                    variant="signal"
                    size="md"
                    label="Issue Staff Credentials"
                    className="w-full"
                  />
                </form>
              </div>

              {/* All Registered Users List */}
              <div className="space-y-3 lg:col-span-7">
                {users.map((u) => {
                  const isSelf = u._id === currentAdmin?._id;
                  const roleStamp =
                    u.role === 'admin'
                      ? 'serving'
                      : u.role === 'staff'
                        ? 'near'
                        : 'waiting';

                  return (
                    <div
                      key={u._id}
                      className="flex flex-col justify-between gap-3 border border-line rounded-xl bg-paper-light p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-sans text-base font-extrabold text-ink">
                            {u.name}
                          </h3>
                          <RubberStamp
                            status={roleStamp}
                            label={u.role.toUpperCase()}
                            size="xs"
                          />
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-teal">{u.email}</p>
                        {u.hospital && (
                          <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            Assigned Desk: {u.hospital.name} ({u.hospital.area})
                          </p>
                        )}
                      </div>

                      <div>
                        {isSelf ? (
                          <span className="font-mono text-[11px] font-bold text-ink-muted">
                            [ACTIVE ADMIN]
                          </span>
                        ) : (
                          <MagneticButton
                            size="xs"
                            variant="ghost"
                            onClick={() => handleDeleteUser(u)}
                            label="Remove"
                            className="text-signal border-signal/50"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
