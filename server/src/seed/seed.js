require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const User = require('../models/User');
const Token = require('../models/Token');
const { formatTokenLabel } = require('../utils/formatters');

function minsAgo(m) {
  return new Date(Date.now() - m * 60 * 1000);
}

function todayAtIST(hour, minute = 0) {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);
  istNow.setUTCHours(hour, minute, 0, 0);
  return new Date(istNow.getTime() - istOffsetMs);
}

async function seedDatabase() {
  await connectDB(process.env.MONGO_URI);

  console.log('[QueueLess Seed] Clearing existing collections...');
  await Promise.all([
    Token.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
    Hospital.deleteMany({}),
  ]);

  await Promise.all([
    Hospital.syncIndexes(),
    Department.syncIndexes(),
    User.syncIndexes(),
    Token.syncIndexes(),
  ]);

  const hospitalsData = [
    {
      _id: 'hosp_victoria',
      name: 'Victoria Hospital',
      nameKn: 'ವಿಕ್ಟೋರಿಯಾ ಆಸ್ಪತ್ರೆ',
      code: 'BLR-VH-01',
      area: 'KR Market',
      address: 'Fort Rd, Near City Market, Bengaluru 560002',
      phone: '080-2670-1150',
      established: 1900,
      location: { lat: 12.9634, lng: 77.5738 },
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
      location: { lat: 12.9822, lng: 77.6041 },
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
      location: { lat: 12.9959, lng: 77.5707 },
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
      location: { lat: 12.9628, lng: 77.5746 },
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
      location: { lat: 12.9279, lng: 77.5936 },
    },
  ];

  await Hospital.insertMany(hospitalsData);

  const deptTemplates = [
    { name: 'General Medicine', nameKn: 'ಸಾಮಾನ್ಯ ವೈದ್ಯಕೀಯ', prefix: 'A', room: 'Block A · Counter 01', avg: 6 },
    { name: 'Orthopaedics', nameKn: 'ಮೂಳೆ ರೋಗ ವಿಭಾಗ', prefix: 'B', room: 'Block B · Ground Wing', avg: 8 },
    { name: 'Paediatrics', nameKn: 'ಮಕ್ಕಳ ತಜ್ಞ ವಿಭಾಗ', prefix: 'C', room: 'Child Wing · Room 104', avg: 5 },
    { name: 'Gynaecology', nameKn: 'ಸ್ತ್ರೀರೋಗ ವಿಭಾಗ', prefix: 'D', room: 'Maternity Block · 1F', avg: 7 },
    { name: 'ENT', nameKn: 'ಕಿವಿ ಮೂಗು ಗಂಟಲು', prefix: 'E', room: 'OPD East · Room 209', avg: 5 },
    { name: 'Dermatology', nameKn: 'ಚರ್ಮರೋಗ ವಿಭಾಗ', prefix: 'F', room: 'OPD West · Room 112', avg: 4 },
  ];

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

  const departmentsData = [];
  for (const h of hospitalsData) {
    const row = seedMatrix[h._id];
    deptTemplates.forEach((tpl, idx) => {
      const cfg = row[idx];
      const deptId = `dept_${h._id.replace('hosp_', '')}_${tpl.prefix.toLowerCase()}`;
      departmentsData.push({
        _id: deptId,
        hospital: h._id,
        name: tpl.name,
        nameKn: tpl.nameKn,
        prefix: tpl.prefix,
        room: tpl.room,
        currentToken: cfg.current,
        lastIssuedToken: cfg.current + cfg.waiting,
        avgServiceMins: cfg.avg,
        recentServiceDurations: Array(6).fill(cfg.avg),
        servedToday: cfg.served,
        skippedToday: idx === 0 ? 2 : 1,
        status: cfg.status,
        servingStartedAt: cfg.status === 'closed' ? null : minsAgo(2),
      });
    });
  }

  await Department.insertMany(departmentsData);

  const demoHash = await User.hashPassword('Demo@123');
  const usersData = [
    {
      _id: 'user_patient_demo',
      name: 'Raghavendra Rao',
      email: 'patient@queueless.in',
      phone: '+91 98450 41209',
      passwordHash: demoHash,
      role: 'patient',
      createdAt: new Date('2026-11-12T08:30:00.000Z'),
    },
    {
      _id: 'user_staff_demo',
      name: 'Kavitha Murthy',
      email: 'staff@queueless.in',
      phone: '+91 98802 19340',
      passwordHash: demoHash,
      role: 'staff',
      hospital: 'hosp_victoria',
      createdAt: new Date('2026-10-04T09:00:00.000Z'),
    },
    {
      _id: 'user_admin_demo',
      name: 'Dr. Siddharth Deshpande',
      email: 'admin@queueless.in',
      phone: '+91 94481 77012',
      passwordHash: demoHash,
      role: 'admin',
      createdAt: new Date('2026-09-15T07:45:00.000Z'),
    },
    {
      _id: 'user_staff_bowring',
      name: 'Prakash Narayan',
      email: 'staff.bowring@queueless.in',
      phone: '+91 99001 55218',
      passwordHash: demoHash,
      role: 'staff',
      hospital: 'hosp_bowring',
      createdAt: new Date('2026-10-19T09:15:00.000Z'),
    },
    {
      _id: 'user_patient_2',
      name: 'Lakshmi Devi N.',
      email: 'lakshmi.devi@example.in',
      phone: '+91 97412 88031',
      passwordHash: demoHash,
      role: 'patient',
      createdAt: new Date('2026-11-28T10:12:00.000Z'),
    },
    {
      _id: 'user_patient_3',
      name: 'Mohammed Irfan',
      email: 'm.irfan@example.in',
      phone: '+91 98864 31022',
      passwordHash: demoHash,
      role: 'patient',
      createdAt: new Date('2026-11-30T11:05:00.000Z'),
    },
  ];

  await User.insertMany(usersData);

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

  const tokensData = [];

  for (const dept of departmentsData) {
    // 1. Recently skipped token in Victoria General Medicine so Recall works immediately
    if (dept._id === 'dept_victoria_a') {
      tokensData.push({
        _id: `tok_${dept._id}_46`,
        department: dept._id,
        hospital: dept.hospital,
        patient: `guest_${dept._id}_46`,
        patientName: 'Manjunath Swamy',
        patientPhone: '+91 98451 10294',
        number: 46,
        label: formatTokenLabel(dept.prefix, 46),
        status: 'skipped',
        issuedAt: minsAgo(48),
        skippedAt: minsAgo(8),
      });
    }

    // 2. Currently serving token for every open/paused department
    if (dept.status !== 'closed' && dept.currentToken > 0) {
      tokensData.push({
        _id: `tok_${dept._id}_${dept.currentToken}`,
        department: dept._id,
        hospital: dept.hospital,
        patient: `guest_${dept._id}_${dept.currentToken}`,
        patientName: sampleNames[dept.currentToken % sampleNames.length],
        patientPhone: '+91 98450 11902',
        number: dept.currentToken,
        label: formatTokenLabel(dept.prefix, dept.currentToken),
        status: 'serving',
        issuedAt: minsAgo(36),
        calledAt: minsAgo(2),
      });
    }

    // 3. Waiting tokens (currentToken + 1 .. lastIssuedToken)
    for (let num = dept.currentToken + 1; num <= dept.lastIssuedToken; num += 1) {
      const offset = num - dept.currentToken;
      const isDemoPatient = dept._id === 'dept_victoria_a' && num === 50;
      tokensData.push({
        _id: isDemoPatient ? 'tok_demo_active_1' : `tok_${dept._id}_${num}`,
        department: dept._id,
        hospital: dept.hospital,
        patient: isDemoPatient ? 'user_patient_demo' : `guest_${dept._id}_${num}`,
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
  }

  // 4. Historical tokens for demo patient so Past Slips tab looks populated immediately
  tokensData.push(
    {
      _id: 'tok_demo_hist_1',
      department: 'dept_bowring_b',
      hospital: 'hosp_bowring',
      patient: 'user_patient_demo',
      patientName: 'Raghavendra Rao',
      patientPhone: '+91 98450 41209',
      number: 18,
      label: 'B-018',
      status: 'done',
      issuedAt: new Date('2026-11-29T09:15:00.000Z'),
      calledAt: new Date('2026-11-29T09:54:00.000Z'),
      completedAt: new Date('2026-11-29T10:02:00.000Z'),
    },
    {
      _id: 'tok_demo_hist_2',
      department: 'dept_kcgen_e',
      hospital: 'hosp_kcgen',
      patient: 'user_patient_demo',
      patientName: 'Raghavendra Rao',
      patientPhone: '+91 98450 41209',
      number: 9,
      label: 'E-009',
      status: 'skipped',
      issuedAt: new Date('2026-11-18T11:20:00.000Z'),
      skippedAt: new Date('2026-11-18T11:55:00.000Z'),
    },
    {
      _id: 'tok_demo_hist_3',
      department: 'dept_jayanagar_f',
      hospital: 'hosp_jayanagar',
      patient: 'user_patient_demo',
      patientName: 'Raghavendra Rao',
      patientPhone: '+91 98450 41209',
      number: 24,
      label: 'F-024',
      status: 'cancelled',
      issuedAt: new Date('2026-11-04T08:45:00.000Z'),
      cancelledAt: new Date('2026-11-04T09:05:00.000Z'),
    }
  );

  // 5. Completed tokens spread across today's IST OPD hours (08:00 - 15:00)
  // so GET /api/admin/stats MongoDB aggregation renders realistic hourly charts
  const hourlyDistribution = [
    { hour: 8, count: 14 },
    { hour: 9, count: 24 },
    { hour: 10, count: 30 },
    { hour: 11, count: 34 },
    { hour: 12, count: 26 },
    { hour: 13, count: 16 },
    { hour: 14, count: 22 },
    { hour: 15, count: 18 },
  ];

  let histCounter = 1;
  for (const slot of hourlyDistribution) {
    for (let i = 0; i < slot.count; i += 1) {
      const dept = departmentsData[(histCounter + i) % departmentsData.length];
      const issued = todayAtIST(slot.hour, (i * 2) % 55);
      const called = new Date(issued.getTime() + 12 * 60000);
      const completed = new Date(called.getTime() + dept.avgServiceMins * 60000);
      const seqNum = Math.max(1, (histCounter % Math.max(1, dept.currentToken - 1)) || 1);

      tokensData.push({
        _id: `tok_today_done_${histCounter}`,
        department: dept._id,
        hospital: dept.hospital,
        patient: `guest_done_${histCounter}`,
        patientName: sampleNames[histCounter % sampleNames.length],
        patientPhone: '+91 98450 00000',
        number: seqNum,
        label: formatTokenLabel(dept.prefix, seqNum),
        status: 'done',
        issuedAt: issued,
        calledAt: called,
        completedAt: completed,
      });
      histCounter += 1;
    }
  }

  await Token.insertMany(tokensData);

  console.log(
    `[QueueLess Seed] Seeded ${hospitalsData.length} hospitals, ${departmentsData.length} departments, ${usersData.length} users, and ${tokensData.length} tokens.`
  );
  console.log('[QueueLess Seed] Demo accounts (password: Demo@123):');
  console.log('  - Patient: patient@queueless.in (active token A-050 at Victoria Hospital)');
  console.log('  - Staff:   staff@queueless.in   (assigned to Victoria Hospital)');
  console.log('  - Admin:   admin@queueless.in');

  await mongoose.disconnect();
}

seedDatabase()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('[QueueLess Seed] Failed:', err);
    process.exit(1);
  });
