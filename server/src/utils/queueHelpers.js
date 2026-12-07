const Department = require('../models/Department');
const Hospital = require('../models/Hospital');
const Token = require('../models/Token');
const {
  formatDepartmentView,
  formatHospitalPublic,
  formatTokenView,
} = require('./formatters');

async function getWaitingCountsMap(departmentIds = null) {
  const match = { status: 'waiting' };
  if (Array.isArray(departmentIds)) {
    if (departmentIds.length === 0) return new Map();
    match.department = { $in: departmentIds.map(String) };
  }

  const rows = await Token.aggregate([
    { $match: match },
    { $group: { _id: '$department', count: { $sum: 1 } } },
  ]);

  const map = new Map();
  for (const row of rows) {
    map.set(String(row._id), row.count);
  }
  return map;
}

async function computePeopleAhead(token) {
  if (!token || token.status !== 'waiting') return 0;

  const deptId = String(
    token.department && typeof token.department === 'object'
      ? token.department._id
      : token.department
  );

  const [waitingAhead, servingCount] = await Promise.all([
    Token.countDocuments({
      department: deptId,
      status: 'waiting',
      number: { $lt: token.number },
    }),
    Token.countDocuments({
      department: deptId,
      status: 'serving',
    }),
  ]);

  return waitingAhead + (servingCount > 0 ? 1 : 0);
}

async function enrichToken(token, { hospital = null, department = null } = {}) {
  const deptId = String(
    department?._id ||
      (token.department && typeof token.department === 'object'
        ? token.department._id
        : token.department)
  );
  const hospId = String(
    hospital?._id ||
      (token.hospital && typeof token.hospital === 'object'
        ? token.hospital._id
        : token.hospital)
  );

  const [resolvedDept, resolvedHosp, peopleAhead] = await Promise.all([
    department ? Promise.resolve(department) : Department.findById(deptId).lean(),
    hospital ? Promise.resolve(hospital) : Hospital.findById(hospId).lean(),
    computePeopleAhead(token),
  ]);

  return formatTokenView(token, {
    hospital: resolvedHosp,
    department: resolvedDept,
    peopleAhead,
  });
}

async function enrichTokensBatch(tokens) {
  if (!tokens || tokens.length === 0) return [];

  const deptIds = [...new Set(tokens.map((t) => String(t.department)))];
  const hospIds = [...new Set(tokens.map((t) => String(t.hospital)))];

  const [departments, hospitals, activeTokens] = await Promise.all([
    Department.find({ _id: { $in: deptIds } }).lean(),
    Hospital.find({ _id: { $in: hospIds } }).lean(),
    Token.find({
      department: { $in: deptIds },
      status: { $in: ['waiting', 'serving'] },
    })
      .select('department status number')
      .lean(),
  ]);

  const deptMap = new Map(departments.map((d) => [String(d._id), d]));
  const hospMap = new Map(hospitals.map((h) => [String(h._id), h]));

  // Pre-group active queue per department for O(1) lookup
  const queueByDept = new Map();
  for (const act of activeTokens) {
    const key = String(act.department);
    if (!queueByDept.has(key)) {
      queueByDept.set(key, { hasServing: false, waitingNumbers: [] });
    }
    const entry = queueByDept.get(key);
    if (act.status === 'serving') {
      entry.hasServing = true;
    } else if (act.status === 'waiting') {
      entry.waitingNumbers.push(act.number);
    }
  }

  return tokens.map((tok) => {
    const deptKey = String(tok.department);
    const dept = deptMap.get(deptKey) || null;
    const hospital = hospMap.get(String(tok.hospital)) || null;

    let peopleAhead = 0;
    if (tok.status === 'waiting') {
      const entry = queueByDept.get(deptKey);
      if (entry) {
        const waitingBefore = entry.waitingNumbers.filter((n) => n < tok.number).length;
        peopleAhead = waitingBefore + (entry.hasServing ? 1 : 0);
      }
    }

    return formatTokenView(tok, { hospital, department: dept, peopleAhead });
  });
}

function applyRollingServiceAverage(dept, servingStartedAt) {
  const startRef = servingStartedAt || dept.servingStartedAt;
  if (!startRef) return;

  const elapsedMins = Math.round((Date.now() - new Date(startRef).getTime()) / 60000);
  // Clamp to realistic consultation duration so instant clicks don't collapse avg to 0
  const sample = elapsedMins >= 1 ? Math.min(30, elapsedMins) : Math.max(2, dept.avgServiceMins || 6);

  const durations = Array.isArray(dept.recentServiceDurations)
    ? [...dept.recentServiceDurations]
    : [];
  durations.push(sample);
  while (durations.length > 10) {
    durations.shift();
  }

  dept.recentServiceDurations = durations;
  const sum = durations.reduce((acc, v) => acc + v, 0);
  dept.avgServiceMins = Math.max(1, Math.round(sum / durations.length));
}

async function buildQueueSnapshot(departmentId) {
  const dept = await Department.findById(departmentId).lean();
  if (!dept) return null;

  const [hospital, currentServingDoc, waitingDocs, skippedDocs] = await Promise.all([
    Hospital.findById(dept.hospital).lean(),
    Token.findOne({ department: departmentId, status: 'serving' }).lean(),
    Token.find({ department: departmentId, status: 'waiting' }).sort({ number: 1 }).lean(),
    Token.find({ department: departmentId, status: 'skipped' })
      .sort({ skippedAt: -1, issuedAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const deptView = formatDepartmentView(dept, waitingDocs.length);
  const hospitalSummary = hospital
    ? formatHospitalPublic(hospital)
    : { _id: String(dept.hospital), name: 'Hospital', area: '', code: '' };

  const hasServing = Boolean(currentServingDoc);
  const currentServing = currentServingDoc
    ? formatTokenView(currentServingDoc, {
        hospital,
        department: dept,
        peopleAhead: 0,
      })
    : null;

  const waitingQueue = waitingDocs.map((tok, index) =>
    formatTokenView(tok, {
      hospital,
      department: dept,
      peopleAhead: index + (hasServing ? 1 : 0),
    })
  );

  const skippedQueue = skippedDocs.map((tok) =>
    formatTokenView(tok, {
      hospital,
      department: dept,
      peopleAhead: 0,
    })
  );

  return {
    department: deptView,
    hospital: hospitalSummary,
    currentServing,
    waitingQueue,
    skippedQueue,
    stats: {
      servedToday: deptView.servedToday,
      skippedToday: deptView.skippedToday,
      avgServiceMins: deptView.avgServiceMins,
      waitingCount: deptView.waitingCount,
    },
  };
}

module.exports = {
  getWaitingCountsMap,
  computePeopleAhead,
  enrichToken,
  enrichTokensBatch,
  applyRollingServiceAverage,
  buildQueueSnapshot,
};
