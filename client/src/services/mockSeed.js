// Mock seed database for QueueLess (Bangalore Government Hospitals OPD)
// Persists in localStorage and syncs across browser tabs via BroadcastChannel.

const DB_STORAGE_KEY = 'queueless_mock_db_v1';

export function formatTokenLabel(prefix, num) {
  if (!num || num <= 0) return `${prefix}-000`;
  return `${prefix}-${String(num).padStart(3, '0')}`;
}

function minsAgo(m) {
  return new Date(Date.now() - m * 60 * 1000).toISOString();
}

export function createInitialSeed() {
  const hospitals = [
    {
      _id: 'hosp_victoria',
      name: 'Victoria Hospital',
      nameKn: 'ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ',
      code: 'BLR-VH-01',
      area: 'KR Market',
      address: 'Fort Rd, Near City Market, Bengaluru 560002',
      phone: '080-2670-1150',
      established: 1900,
    },
    {
      _id: 'hosp_bowring',
      name: 'Bowring & Lady Curzon Hospital',
      nameKn: 'ಬೌರಿಂಗ್ ಮತ್ತು ಲೇಡಿ ಕರ್ಜನ್ ಆಸ್ಪತ್ರೆ',
      code: 'BLR-BLC-02',
      area: 'Shivajinagar',
      address: 'Lady Curzon Rd, Tasker Town, Shivajinagar, Bengaluru 560001',
      phone: '080-2559-1325',
      established: 1868,
    },
    {
      _id: 'hosp_kcgen',
      name: 'K.C. General Hospital',
      nameKn: 'ಕೆ.ಸಿ. ಜನರಲ್ ಆಸ್ಪತ್ರೆ',
      code: 'BLR-KCG-03',
      area: 'Malleshwaram',
      address: '89, Police Station Rd, Malleshwaram, Bengaluru 560003',
      phone: '080-2334-1771',
      established: 1938,
    },
    {
      _id: 'hosp_vanivilas',
      name: 'Vani Vilas Hospital',
      nameKn: 'ವಾಣಿ ವಿಲಾಸ ಆಸ್ಪತ್ರೆ',
      code: 'BLR-VVH-04',
      area: 'Majestic',
      address: 'Sultan Rd, Kalasipalya, Near Majestic, Bengaluru 560002',
      phone: '080-2670-5206',
      established: 1935,
    },
    {
      _id: 'hosp_jayanagar',
      name: 'Jayanagar General Hospital',
      nameKn: 'ಜಯನಗರ ಸಾರ್ವಜನಿಕ ಆಸ್ಪತ್ರೆ',
      code: 'BLR-JGH-05',
      area: 'Jayanagar',
      address: '32nd Cross, 4th T Block, Jayanagar, Bengaluru 560041',
      phone: '080-2663-0945',
      established: 1978,
    },
  ];

  const deptTemplates = [
    { name: 'General Medicine', nameKn: 'ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ', prefix: 'A', room: 'Block A · Counter 01', avg: 6 },
    { name: 'Orthopaedics', nameKn: 'ಮೂಳೆ ರೋಗ ವಿಭಾಗ', prefix: 'B', room: 'Block B · Ground Wing', avg: 8 },
    { name: 'Paediatrics', nameKn: 'ಮಕ್ಕಳ ತಜ್ಞ ವಿಭಾಗ', prefix: 'C', room: 'Child Wing · Room 104', avg: 5 },
    { name: 'Gynaecology', nameKn: 'ಸ್ತ್ರೀರೋಗ ವಿಭಾಗ', prefix: 'D', room: 'Maternity Block · 1F', avg: 7 },
    { name: 'ENT', nameKn: 'ಕಿವಿ ಮೂಗು ಗಂಟಲು', prefix: 'E', room: 'OPD East · Room 209', avg: 5 },
    { name: 'Dermatology', nameKn: 'ಚರ್ಮರೋಗ ವಿಭಾಗ', prefix: 'F', room: 'OPD West · Room 112', avg: 4 },
  ];

  // Deterministic realistic baselines per hospital/department
  const seedMatrix = {
    hosp_victoria: [
      { current: 47, waiting: 6, avg: 6, served: 46, status: 'open' },
      { current: 31, waiting: 5, avg: 8, served: 30, status: 'open' },
      { current: 28, waiting: 4, avg: 5, served: 27, status: 'open' },
      { current: 19, waiting: 3, avg: 7, served: 18, status: 'open' },
      { current: 22, waiting: 2, avg: 5, served: 21, status: 'paused' },
      { current: 35, waiting: 4, avg: 4, served: 34, status: 'open' },
    ],
    hosp_bowring: [
      { current: 38, waiting: 7, avg: 6, served: 37, status: 'open' },
      { current: 24, waiting: 4, avg: 8, served: 23, status: 'open' },
      { current: 16, waiting: 3, avg: 5, served: 15, status: 'open' },
      { current: 21, waiting: 4, avg: 7, served: 20, status: 'open' },
      { current: 18, waiting: 2, avg: 5, served: 17, status: 'open' },
      { current: 29, waiting: 3, avg: 4, served: 28, status: 'open' },
    ],
    hosp_kcgen: [
      { current: 42, waiting: 5, avg: 6, served: 41, status: 'open' },
      { current: 19, waiting: 3, avg: 7, served: 18, status: 'open' },
      { current: 33, waiting: 6, avg: 5, served: 32, status: 'open' },
      { current: 25, waiting: 4, avg: 7, served: 24, status: 'open' },
      { current: 14, waiting: 2, avg: 5, served: 13, status: 'open' },
      { current: 27, waiting: 3, avg: 4, served: 26, status: 'closed' },
    ],
    hosp_vanivilas: [
      { current: 29, waiting: 4, avg: 6, served: 28, status: 'open' },
      { current: 12, waiting: 2, avg: 8, served: 11, status: 'open' },
      { current: 54, waiting: 8, avg: 5, served: 53, status: 'open' },
      { current: 61, waiting: 9, avg: 7, served: 60, status: 'open' },
      { current: 15, waiting: 2, avg: 5, served: 14, status: 'open' },
      { current: 20, waiting: 3, avg: 4, served: 19, status: 'open' },
    ],
    hosp_jayanagar: [
      { current: 34, waiting: 4, avg: 6, served: 33, status: 'open' },
      { current: 22, waiting: 3, avg: 8, served: 21, status: 'open' },
      { current: 26, waiting: 4, avg: 5, served: 25, status: 'open' },
      { current: 17, waiting: 2, avg: 7, served: 16, status: 'open' },
      { current: 24, waiting: 3, avg: 5, served: 23, status: 'open' },
      { current: 30, waiting: 2, avg: 4, served: 29, status: 'open' },
    ],
  };

  const departments = [];
  hospitals.forEach((h) => {
    const row = seedMatrix[h._id];
    deptTemplates.forEach((tpl, idx) => {
      const cfg = row[idx];
      const deptId = `dept_${h._id.replace('hosp_', '')}_${tpl.prefix.toLowerCase()}`;
      departments.push({
        _id: deptId,
        hospitalId: h._id,
        name: tpl.name,
        nameKn: tpl.nameKn,
        prefix: tpl.prefix,
        room: tpl.room,
        currentToken: cfg.current,
        lastIssuedToken: cfg.current + cfg.waiting,
        avgServiceMins: cfg.avg,
        recentDurations: Array(6).fill(cfg.avg),
        servedToday: cfg.served,
        skippedToday: idx === 0 ? 2 : 1,
        status: cfg.status,
        waitingCount: cfg.waiting,
        servingStartedAt: minsAgo(2),
      });
    });
  });

  const users = [
    {
      _id: 'user_patient_demo',
      name: 'Raghavendra Rao',
      email: 'patient@queueless.in',
      phone: '+91 98450 41209',
      password: 'Demo@123',
      role: 'patient',
      createdAt: '2026-11-12T08:30:00.000Z',
    },
    {
      _id: 'user_staff_demo',
      name: 'Kavitha Murthy',
      email: 'staff@queueless.in',
      phone: '+91 98802 19340',
      password: 'Demo@123',
      role: 'staff',
      hospitalId: 'hosp_victoria',
      createdAt: '2026-10-04T09:00:00.000Z',
    },
    {
      _id: 'user_admin_demo',
      name: 'Dr. Siddharth Deshpande',
      email: 'admin@queueless.in',
      phone: '+91 94481 77012',
      password: 'Demo@123',
      role: 'admin',
      createdAt: '2026-09-15T07:45:00.000Z',
    },
    {
      _id: 'user_staff_bowring',
      name: 'Prakash Narayan',
      email: 'staff.bowring@queueless.in',
      phone: '+91 99001 55218',
      password: 'Demo@123',
      role: 'staff',
      hospitalId: 'hosp_bowring',
      createdAt: '2026-10-19T09:15:00.000Z',
    },
    {
      _id: 'user_patient_2',
      name: 'Lakshmi Devi N.',
      email: 'lakshmi.devi@example.in',
      phone: '+91 97412 88031',
      password: 'Demo@123',
      role: 'patient',
      createdAt: '2026-11-28T10:12:00.000Z',
    },
    {
      _id: 'user_patient_3',
      name: 'Mohammed Irfan',
      email: 'm.irfan@example.in',
      phone: '+91 98864 31022',
      password: 'Demo@123',
      role: 'patient',
      createdAt: '2026-11-30T11:05:00.000Z',
    },
  ];

  const sampleNames = [
    'Shanthamma K.',
    'Lakshmi Devi N.',
    'Mohammed Irfan',
    'Raghavendra Rao',
    'Ananya Hegde',
    'Suresh Babu M.',
    'Deepa Gowda',
    'Venkatesh Prasad',
    'Meenakshi Sundaram',
    'Harish Kumar R.',
    'Fathima Begum',
    'Naveen Shetty',
  ];

  // Populate live queue tokens across all departments so any department Staff/Admin inspects has authentic tickets
  const tokens = [];
  departments.forEach((dept) => {
    // 1) Recently skipped token for Victoria General Medicine so Recall works immediately in demos
    if (dept._id === 'dept_victoria_a') {
      tokens.push({
        _id: `tok_${dept._id}_46`,
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        userId: 'guest_46',
        patientName: 'Manjunath Swamy',
        patientPhone: '+91 98451 10294',
        number: 46,
        label: formatTokenLabel(dept.prefix, 46),
        status: 'skipped',
        issuedAt: minsAgo(48),
        skippedAt: minsAgo(8),
      });
    }

    // 2) Currently serving token (if open/paused and currentToken > 0)
    if (dept.status !== 'closed' && dept.currentToken > 0) {
      tokens.push({
        _id: `tok_${dept._id}_${dept.currentToken}`,
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        userId: `guest_${dept.currentToken}`,
        patientName: sampleNames[dept.currentToken % sampleNames.length],
        patientPhone: '+91 98450 11902',
        number: dept.currentToken,
        label: formatTokenLabel(dept.prefix, dept.currentToken),
        status: 'serving',
        issuedAt: minsAgo(36),
        calledAt: minsAgo(2),
      });
    }

    // 3) Waiting tokens (from currentToken + 1 .. lastIssuedToken)
    for (let num = dept.currentToken + 1; num <= dept.lastIssuedToken; num++) {
      const offset = num - dept.currentToken;
      // Place demo patient at A-050 in Victoria General Medicine (3 ahead: 47 serving, 48 & 49 ahead -> 3 people ahead including 47 or 2 waiting + 1 serving = 3 ahead!)
      const isDemoPatient = dept._id === 'dept_victoria_a' && num === 50;
      tokens.push({
        _id: isDemoPatient ? 'tok_demo_active_1' : `tok_${dept._id}_${num}`,
        departmentId: dept._id,
        hospitalId: dept.hospitalId,
        userId: isDemoPatient ? 'user_patient_demo' : `guest_${dept._id}_${num}`,
        patientName: isDemoPatient
          ? 'Raghavendra Rao'
          : sampleNames[(num + dept.prefix.charCodeAt(0)) % sampleNames.length],
        patientPhone: isDemoPatient ? '+91 98450 41209' : '+91 99004 22180',
        number: num,
        label: formatTokenLabel(dept.prefix, num),
        status: 'waiting',
        issuedAt: minsAgo(Math.max(3, 32 - offset * 4)),
      });
    }
  });

  // Historical tokens for demo patient so History tab looks rich immediately
  tokens.push(
    {
      _id: 'tok_demo_hist_1',
      departmentId: 'dept_bowring_b',
      hospitalId: 'hosp_bowring',
      userId: 'user_patient_demo',
      patientName: 'Raghavendra Rao',
      patientPhone: '+91 98450 41209',
      number: 18,
      label: 'B-018',
      status: 'done',
      issuedAt: '2026-11-29T09:15:00.000Z',
      completedAt: '2026-11-29T10:02:00.000Z',
    },
    {
      _id: 'tok_demo_hist_2',
      departmentId: 'dept_kcgen_e',
      hospitalId: 'hosp_kcgen',
      userId: 'user_patient_demo',
      patientName: 'Raghavendra Rao',
      patientPhone: '+91 98450 41209',
      number: 9,
      label: 'E-009',
      status: 'skipped',
      issuedAt: '2026-11-18T11:20:00.000Z',
      skippedAt: '2026-11-18T11:55:00.000Z',
    },
    {
      _id: 'tok_demo_hist_3',
      departmentId: 'dept_jayanagar_f',
      hospitalId: 'hosp_jayanagar',
      userId: 'user_patient_demo',
      patientName: 'Raghavendra Rao',
      patientPhone: '+91 98450 41209',
      number: 24,
      label: 'F-024',
      status: 'cancelled',
      issuedAt: '2026-11-04T08:45:00.000Z',
      cancelledAt: '2026-11-04T09:05:00.000Z',
    }
  );

  // Hourly OPD volume for today's admin Recharts chart
  const tokensByHour = [
    { hour: '08:00', issued: 64, served: 52 },
    { hour: '09:00', issued: 118, served: 96 },
    { hour: '10:00', issued: 152, served: 138 },
    { hour: '11:00', issued: 169, served: 154 },
    { hour: '12:00', issued: 134, served: 129 },
    { hour: '13:00', issued: 88, served: 92 },
    { hour: '14:00', issued: 112, served: 104 },
    { hour: '15:00', issued: 95, served: 89 },
  ];

  return {
    hospitals,
    departments,
    users,
    tokens,
    tokensByHour,
  };
}

export function loadMockDb() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialSeed();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.hospitals) || !Array.isArray(parsed.departments)) {
      const fresh = createInitialSeed();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return parsed;
  } catch {
    return createInitialSeed();
  }
}

export function saveMockDb(db) {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export function resetMockDb() {
  const fresh = createInitialSeed();
  saveMockDb(fresh);
  return fresh;
}
