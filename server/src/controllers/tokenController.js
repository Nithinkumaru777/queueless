const Department = require('../models/Department');
const Hospital = require('../models/Hospital');
const Token = require('../models/Token');
const { formatDepartmentView, formatTokenLabel } = require('../utils/formatters');
const {
  enrichToken,
  enrichTokensBatch,
  getWaitingCountsMap,
} = require('../utils/queueHelpers');
const { emitQueueUpdate } = require('../sockets');
const { ApiError, asyncHandler } = require('../utils/errors');

const createToken = asyncHandler(async (req, res) => {
  const { departmentId } = req.body;
  const patient = req.user;

  const dept = await Department.findById(departmentId).lean();
  if (!dept) {
    throw new ApiError(404, 'Selected department does not exist.');
  }

  if (dept.status === 'closed') {
    throw new ApiError(400, 'This OPD counter is closed for the day.');
  }

  // Enforce one active token per patient per department
  const existingActive = await Token.findOne({
    patient: patient._id,
    department: departmentId,
    status: { $in: ['waiting', 'serving'] },
  }).lean();

  if (existingActive) {
    throw new ApiError(
      409,
      `You already hold active token ${existingActive.label} in ${dept.name}.`
    );
  }

  // Atomic counter increment guarantees two concurrent patients never receive the same number
  const updatedDept = await Department.findOneAndUpdate(
    { _id: departmentId, status: { $ne: 'closed' } },
    { $inc: { lastIssuedToken: 1 } },
    { new: true }
  ).lean();

  if (!updatedDept) {
    throw new ApiError(400, 'This OPD counter is closed for the day.');
  }

  const nextNum = updatedDept.lastIssuedToken;
  const label = formatTokenLabel(updatedDept.prefix, nextNum);

  let createdToken;
  try {
    createdToken = await Token.create({
      number: nextNum,
      label,
      patient: patient._id,
      patientName: patient.name,
      patientPhone: patient.phone || '',
      hospital: updatedDept.hospital,
      department: updatedDept._id,
      status: 'waiting',
      issuedAt: new Date(),
    });
  } catch (err) {
    // Handle concurrent double-click race hitting partial unique index
    if (err && err.code === 11000) {
      const current = await Token.findOne({
        patient: patient._id,
        department: departmentId,
        status: { $in: ['waiting', 'serving'] },
      }).lean();
      throw new ApiError(
        409,
        `You already hold active token ${current?.label || ''} in ${updatedDept.name}.`.replace(
          '  ',
          ' '
        )
      );
    }
    throw err;
  }

  const [hospital, waitingMap] = await Promise.all([
    Hospital.findById(updatedDept.hospital).lean(),
    getWaitingCountsMap([updatedDept._id]),
  ]);

  const deptView = formatDepartmentView(
    updatedDept,
    waitingMap.get(String(updatedDept._id)) || 0
  );
  emitQueueUpdate(deptView);

  const enriched = await enrichToken(createdToken.toObject(), {
    hospital,
    department: updatedDept,
  });

  res.status(201).json(enriched);
});

const getMyTokens = asyncHandler(async (req, res) => {
  const tokens = await Token.find({ patient: req.user._id })
    .sort({ issuedAt: -1 })
    .lean();

  const enriched = await enrichTokensBatch(tokens);
  res.status(200).json(enriched);
});

const cancelToken = asyncHandler(async (req, res) => {
  const token = await Token.findById(req.params.id);
  if (!token) {
    throw new ApiError(404, 'Token not found.');
  }

  const isOwner = String(token.patient) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only cancel your own token.');
  }

  if (token.status !== 'waiting' && token.status !== 'serving') {
    throw new ApiError(400, `Cannot cancel a token with status "${token.status}".`);
  }

  token.status = 'cancelled';
  token.cancelledAt = new Date();
  await token.save();

  const [dept, hospital, waitingMap] = await Promise.all([
    Department.findById(token.department).lean(),
    Hospital.findById(token.hospital).lean(),
    getWaitingCountsMap([token.department]),
  ]);

  if (dept) {
    const deptView = formatDepartmentView(dept, waitingMap.get(String(dept._id)) || 0);
    emitQueueUpdate(deptView);
  }

  const enriched = await enrichToken(token.toObject(), {
    hospital,
    department: dept,
  });

  res.status(200).json(enriched);
});

module.exports = { createToken, getMyTokens, cancelToken };
