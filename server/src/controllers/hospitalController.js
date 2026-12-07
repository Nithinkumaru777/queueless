const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const Token = require('../models/Token');
const { formatDepartmentView, formatHospitalView } = require('../utils/formatters');
const { getWaitingCountsMap } = require('../utils/queueHelpers');
const { ApiError, asyncHandler } = require('../utils/errors');

const getHospitals = asyncHandler(async (_req, res) => {
  const [hospitals, departments, waitingMap] = await Promise.all([
    Hospital.find().sort({ createdAt: 1 }).lean(),
    Department.find().sort({ prefix: 1 }).lean(),
    getWaitingCountsMap(),
  ]);

  const deptsByHospital = new Map();
  for (const dept of departments) {
    const hId = String(dept.hospital);
    if (!deptsByHospital.has(hId)) {
      deptsByHospital.set(hId, []);
    }
    deptsByHospital.get(hId).push(formatDepartmentView(dept, waitingMap.get(String(dept._id)) || 0));
  }

  const result = hospitals.map((h) =>
    formatHospitalView(h, deptsByHospital.get(String(h._id)) || [])
  );

  res.status(200).json(result);
});

const getHospitalById = asyncHandler(async (req, res) => {
  const hospital = await Hospital.findById(req.params.id).lean();
  if (!hospital) {
    throw new ApiError(404, 'Hospital not found.');
  }

  const departments = await Department.find({ hospital: hospital._id })
    .sort({ prefix: 1 })
    .lean();
  const waitingMap = await getWaitingCountsMap(departments.map((d) => d._id));
  const deptViews = departments.map((d) =>
    formatDepartmentView(d, waitingMap.get(String(d._id)) || 0)
  );

  res.status(200).json(formatHospitalView(hospital, deptViews));
});

const createHospital = asyncHandler(async (req, res) => {
  const { name, nameKn, code, area, address, phone, established, location } = req.body;

  const existingCount = await Hospital.countDocuments();
  const cleanedName = name.trim();
  const cleanedArea = area.trim();
  const generatedCode =
    code && code.trim()
      ? code.trim().toUpperCase()
      : `BLR-${cleanedName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'H')}-${String(existingCount + 1).padStart(2, '0')}`;

  const hospital = await Hospital.create({
    name: cleanedName,
    nameKn: nameKn?.trim() || cleanedName,
    code: generatedCode,
    area: cleanedArea,
    address: address?.trim() || `${cleanedArea}, Bengaluru`,
    phone: phone?.trim() || '080-2222-0100',
    ...(established ? { established: Number(established) } : {}),
    ...(location ? { location } : {}),
  });

  res.status(201).json(formatHospitalView(hospital.toObject(), []));
});

const updateHospital = asyncHandler(async (req, res) => {
  const hospital = await Hospital.findById(req.params.id);
  if (!hospital) {
    throw new ApiError(404, 'Hospital not found.');
  }

  const { name, nameKn, code, area, address, phone, established, location } = req.body;
  if (name !== undefined) hospital.name = name.trim();
  if (nameKn !== undefined) hospital.nameKn = nameKn.trim();
  if (code !== undefined && code.trim()) hospital.code = code.trim().toUpperCase();
  if (area !== undefined) hospital.area = area.trim();
  if (address !== undefined) hospital.address = address.trim();
  if (phone !== undefined) hospital.phone = phone.trim();
  if (established !== undefined) hospital.established = Number(established);
  if (location !== undefined) hospital.location = location;

  await hospital.save();

  const departments = await Department.find({ hospital: hospital._id })
    .sort({ prefix: 1 })
    .lean();
  const waitingMap = await getWaitingCountsMap(departments.map((d) => d._id));
  const deptViews = departments.map((d) =>
    formatDepartmentView(d, waitingMap.get(String(d._id)) || 0)
  );

  res.status(200).json(formatHospitalView(hospital.toObject(), deptViews));
});

const deleteHospital = asyncHandler(async (req, res) => {
  const hospital = await Hospital.findById(req.params.id);
  if (!hospital) {
    throw new ApiError(404, 'Hospital not found.');
  }

  const deptIds = (await Department.find({ hospital: hospital._id }).select('_id').lean()).map(
    (d) => d._id
  );

  await Promise.all([
    Token.deleteMany({ $or: [{ hospital: hospital._id }, { department: { $in: deptIds } }] }),
    Department.deleteMany({ hospital: hospital._id }),
    Hospital.deleteOne({ _id: hospital._id }),
  ]);

  res.status(200).json({ message: 'Hospital and its departments deleted.' });
});

const getDepartmentsByHospital = asyncHandler(async (req, res) => {
  const hospital = await Hospital.findById(req.params.id).lean();
  if (!hospital) {
    throw new ApiError(404, 'Hospital not found.');
  }

  const departments = await Department.find({ hospital: hospital._id })
    .sort({ prefix: 1 })
    .lean();
  const waitingMap = await getWaitingCountsMap(departments.map((d) => d._id));

  const views = departments.map((d) =>
    formatDepartmentView(d, waitingMap.get(String(d._id)) || 0)
  );

  res.status(200).json(views);
});

const createDepartment = asyncHandler(async (req, res) => {
  const hospitalId = req.params.id;
  const hospital = await Hospital.findById(hospitalId).lean();
  if (!hospital) {
    throw new ApiError(404, 'Hospital not found.');
  }

  const { name, nameKn, prefix, room, avgServiceMins, status } = req.body;
  const normalizedPrefix = String(prefix || '')
    .trim()
    .toUpperCase()
    .slice(0, 2);

  const duplicate = await Department.findOne({
    hospital: hospitalId,
    prefix: normalizedPrefix,
  }).lean();
  if (duplicate) {
    throw new ApiError(409, `Prefix "${normalizedPrefix}" is already used in ${hospital.name}.`);
  }

  const parsedAvg = Math.max(1, Math.min(60, Number(avgServiceMins) || 6));

  const dept = await Department.create({
    hospital: hospitalId,
    name: name.trim(),
    nameKn: nameKn?.trim() || name.trim(),
    prefix: normalizedPrefix,
    room: room?.trim() || `OPD Counter ${normalizedPrefix}`,
    avgServiceMins: parsedAvg,
    recentServiceDurations: [parsedAvg],
    status: status || 'open',
  });

  res.status(201).json(formatDepartmentView(dept.toObject(), 0));
});

const updateDepartment = asyncHandler(async (req, res) => {
  const { hospitalId, departmentId } = req.params;
  const dept = await Department.findOne({ _id: departmentId, hospital: hospitalId });
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  const { name, nameKn, prefix, room, avgServiceMins, status } = req.body;

  if (prefix !== undefined) {
    const normalizedPrefix = String(prefix).trim().toUpperCase().slice(0, 2);
    if (normalizedPrefix !== dept.prefix) {
      const conflict = await Department.findOne({
        hospital: hospitalId,
        prefix: normalizedPrefix,
        _id: { $ne: departmentId },
      }).lean();
      if (conflict) {
        throw new ApiError(409, `Prefix "${normalizedPrefix}" is already used in this hospital.`);
      }
      dept.prefix = normalizedPrefix;
    }
  }

  if (name !== undefined) dept.name = name.trim();
  if (nameKn !== undefined) dept.nameKn = nameKn.trim();
  if (room !== undefined) dept.room = room.trim();
  if (avgServiceMins !== undefined) {
    dept.avgServiceMins = Math.max(1, Math.min(60, Number(avgServiceMins) || 6));
  }
  if (status !== undefined) dept.status = status;

  await dept.save();

  const waitingMap = await getWaitingCountsMap([dept._id]);
  res.status(200).json(formatDepartmentView(dept.toObject(), waitingMap.get(String(dept._id)) || 0));
});

const deleteDepartment = asyncHandler(async (req, res) => {
  const { hospitalId, departmentId } = req.params;
  const dept = await Department.findOne({ _id: departmentId, hospital: hospitalId });
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  await Promise.all([
    Token.deleteMany({ department: departmentId }),
    Department.deleteOne({ _id: departmentId }),
  ]);

  res.status(200).json({ message: 'Department deleted.' });
});

module.exports = {
  getHospitals,
  getHospitalById,
  createHospital,
  updateHospital,
  deleteHospital,
  getDepartmentsByHospital,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
