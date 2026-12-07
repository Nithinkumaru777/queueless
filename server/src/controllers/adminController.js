const User = require('../models/User');
const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const Token = require('../models/Token');
const { sanitizeUser, formatDepartmentView } = require('../utils/formatters');
const { getWaitingCountsMap } = require('../utils/queueHelpers');
const { ApiError, asyncHandler } = require('../utils/errors');

const getUsers = asyncHandler(async (_req, res) => {
  const users = await User.find()
    .populate('hospital')
    .sort({ createdAt: 1 })
    .lean();

  res.status(200).json(users.map((u) => sanitizeUser(u)));
});

const createStaff = asyncHandler(async (req, res) => {
  const { name, email, phone, password, hospitalId } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  const hospital = await Hospital.findById(hospitalId).lean();
  if (!hospital) {
    throw new ApiError(404, 'Assigned hospital not found.');
  }

  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new ApiError(409, 'Email address is already registered.');
  }

  const passwordHash = await User.hashPassword(password);
  const staff = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: String(phone || '').trim(),
    passwordHash,
    role: 'staff',
    hospital: hospital._id,
  });

  res.status(201).json(sanitizeUser(staff.toObject(), hospital));
});

const deleteUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (String(req.user._id) === String(targetId)) {
    throw new ApiError(400, 'Cannot delete your own active admin account.');
  }

  const target = await User.findById(targetId);
  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  await User.deleteOne({ _id: targetId });
  res.status(200).json({ message: 'User removed.' });
});

function getStartOfTodayIST() {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);
  istNow.setUTCHours(0, 0, 0, 0);
  return new Date(istNow.getTime() - istOffsetMs);
}

const getStats = asyncHandler(async (_req, res) => {
  const startOfToday = getStartOfTodayIST();

  const [hospitals, departments, usersCount, waitingMap, hourlyRows] = await Promise.all([
    Hospital.find().sort({ createdAt: 1 }).lean(),
    Department.find().lean(),
    User.countDocuments(),
    getWaitingCountsMap(),
    Token.aggregate([
      { $match: { issuedAt: { $gte: startOfToday } } },
      {
        $group: {
          _id: {
            $hour: {
              date: '$issuedAt',
              timezone: '+05:30',
            },
          },
          issued: { $sum: 1 },
          served: {
            $sum: {
              $cond: [{ $eq: ['$status', 'done'] }, 1, 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const deptViews = departments.map((d) =>
    formatDepartmentView(d, waitingMap.get(String(d._id)) || 0)
  );

  const activeWaiting = deptViews.reduce((acc, d) => acc + d.waitingCount, 0);
  const servedToday = deptViews.reduce((acc, d) => acc + (d.servedToday || 0), 0);
  const totalTokensToday = servedToday + activeWaiting;
  const openDepts = deptViews.filter((d) => d.status === 'open');
  const avgWaitMins = openDepts.length
    ? Math.round(
        openDepts.reduce((acc, d) => acc + d.waitingCount * d.avgServiceMins, 0) /
          openDepts.length
      )
    : 0;

  const avgWaitByHospital = hospitals.map((h) => {
    const hDepts = deptViews.filter((d) => d.hospitalId === String(h._id));
    const waitSum = hDepts.reduce((acc, d) => acc + d.waitingCount * d.avgServiceMins, 0);
    const avgWait = hDepts.length ? Math.round(waitSum / hDepts.length) : 0;
    const waiting = hDepts.reduce((acc, d) => acc + d.waitingCount, 0);
    return {
      hospitalId: String(h._id),
      shortName: h.name.replace(' Hospital', '').replace(' & Lady Curzon', ''),
      name: h.name,
      area: h.area,
      avgWaitMins: avgWait,
      waitingCount: waiting,
    };
  });

  // Aggregate department load across canonical department names
  const loadMap = new Map();
  for (const d of deptViews) {
    const prev = loadMap.get(d.name) || { department: d.name, waiting: 0, served: 0 };
    prev.waiting += d.waitingCount;
    prev.served += d.servedToday;
    loadMap.set(d.name, prev);
  }

  // Format hourly OPD chart buckets (08:00 - 15:00 plus any active hour)
  const hourlyMap = new Map(
    hourlyRows.map((row) => [Number(row._id), { issued: row.issued, served: row.served }])
  );
  const hoursSet = new Set([8, 9, 10, 11, 12, 13, 14, 15, ...hourlyMap.keys()]);
  const sortedHours = Array.from(hoursSet).sort((a, b) => a - b);

  const tokensByHour = sortedHours.map((hr) => {
    const bucket = hourlyMap.get(hr) || { issued: 0, served: 0 };
    return {
      hour: `${String(hr).padStart(2, '0')}:00`,
      issued: bucket.issued,
      served: bucket.served,
    };
  });

  res.status(200).json({
    totals: {
      hospitalsCount: hospitals.length,
      departmentsCount: deptViews.length,
      openDepartments: openDepts.length,
      totalTokensToday,
      servedToday,
      activeWaiting,
      avgWaitMins,
      usersCount,
    },
    tokensByHour,
    avgWaitByHospital,
    departmentLoad: Array.from(loadMap.values()),
  });
});

module.exports = { getUsers, createStaff, deleteUser, getStats };
