const Department = require('../models/Department');
const Token = require('../models/Token');
const { assertStaffHospitalScope } = require('../middleware/auth');
const { formatDepartmentView } = require('../utils/formatters');
const {
  applyRollingServiceAverage,
  buildQueueSnapshot,
  getWaitingCountsMap,
} = require('../utils/queueHelpers');
const { emitQueueUpdate, emitTokenCalled } = require('../sockets');
const { ApiError, asyncHandler } = require('../utils/errors');

const getDepartmentQueue = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;
  const dept = await Department.findById(departmentId).lean();
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  assertStaffHospitalScope(req.user, dept.hospital);

  const snapshot = await buildQueueSnapshot(departmentId);
  res.status(200).json(snapshot);
});

const callNextToken = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;
  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  assertStaffHospitalScope(req.user, dept.hospital);

  if (dept.status !== 'open') {
    throw new ApiError(400, 'Resume the department before calling the next token.');
  }

  // 1. Complete currently serving token if present and update rolling 10-sample avg
  const currentServing = await Token.findOne({
    department: departmentId,
    status: 'serving',
  });

  if (currentServing) {
    currentServing.status = 'done';
    currentServing.completedAt = new Date();
    await currentServing.save();
    dept.servedToday = (dept.servedToday || 0) + 1;
    applyRollingServiceAverage(dept, currentServing.calledAt);
  }

  // 2. Promote lowest-number waiting token to serving
  const nextWaiting = await Token.findOne({
    department: departmentId,
    status: 'waiting',
  }).sort({ number: 1 });

  if (nextWaiting) {
    nextWaiting.status = 'serving';
    nextWaiting.calledAt = new Date();
    await nextWaiting.save();

    dept.currentToken = nextWaiting.number;
    dept.servingStartedAt = nextWaiting.calledAt;
  } else {
    dept.servingStartedAt = null;
  }

  await dept.save();

  const snapshot = await buildQueueSnapshot(departmentId);
  emitQueueUpdate(snapshot.department);

  if (nextWaiting) {
    emitTokenCalled(nextWaiting);
  }

  res.status(200).json(snapshot);
});

const skipCurrentToken = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;
  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  assertStaffHospitalScope(req.user, dept.hospital);

  const currentServing = await Token.findOne({
    department: departmentId,
    status: 'serving',
  });

  if (!currentServing) {
    throw new ApiError(400, 'No token is currently being served to skip.');
  }

  currentServing.status = 'skipped';
  currentServing.skippedAt = new Date();
  await currentServing.save();

  dept.skippedToday = (dept.skippedToday || 0) + 1;

  let promoted = null;
  if (dept.status === 'open') {
    promoted = await Token.findOne({
      department: departmentId,
      status: 'waiting',
    }).sort({ number: 1 });

    if (promoted) {
      promoted.status = 'serving';
      promoted.calledAt = new Date();
      await promoted.save();

      dept.currentToken = promoted.number;
      dept.servingStartedAt = promoted.calledAt;
    } else {
      dept.servingStartedAt = null;
    }
  }

  await dept.save();

  const snapshot = await buildQueueSnapshot(departmentId);
  emitQueueUpdate(snapshot.department);

  if (promoted) {
    emitTokenCalled(promoted);
  }

  res.status(200).json(snapshot);
});

const recallToken = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;
  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  assertStaffHospitalScope(req.user, dept.hospital);

  const [latestSkipped, currentServing] = await Promise.all([
    Token.findOne({ department: departmentId, status: 'skipped' }).sort({
      skippedAt: -1,
      issuedAt: -1,
    }),
    Token.findOne({ department: departmentId, status: 'serving' }),
  ]);

  if (latestSkipped) {
    // Return currently serving token gently back to front of waiting queue
    if (currentServing) {
      currentServing.status = 'waiting';
      await currentServing.save();
    }

    latestSkipped.status = 'serving';
    latestSkipped.calledAt = new Date();
    await latestSkipped.save();

    dept.currentToken = latestSkipped.number;
    dept.servingStartedAt = latestSkipped.calledAt;
    dept.skippedToday = Math.max(0, (dept.skippedToday || 1) - 1);
    await dept.save();

    const snapshot = await buildQueueSnapshot(departmentId);
    emitQueueUpdate(snapshot.department);
    emitTokenCalled(latestSkipped);
    return res.status(200).json(snapshot);
  }

  if (currentServing) {
    emitTokenCalled(currentServing);
    const snapshot = await buildQueueSnapshot(departmentId);
    return res.status(200).json(snapshot);
  }

  throw new ApiError(400, 'No skipped or active token available to recall.');
});

const updateDepartmentStatus = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;
  const { status } = req.body;

  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  assertStaffHospitalScope(req.user, dept.hospital);

  dept.status = status;
  await dept.save();

  const waitingMap = await getWaitingCountsMap([dept._id]);
  const deptView = formatDepartmentView(
    dept.toObject(),
    waitingMap.get(String(dept._id)) || 0
  );

  emitQueueUpdate(deptView);

  res.status(200).json(deptView);
});

module.exports = {
  getDepartmentQueue,
  callNextToken,
  skipCurrentToken,
  recallToken,
  updateDepartmentStatus,
};
