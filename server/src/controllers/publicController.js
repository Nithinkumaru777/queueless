const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const { formatDepartmentView, formatHospitalPublic } = require('../utils/formatters');
const { getWaitingCountsMap } = require('../utils/queueHelpers');
const { ApiError, asyncHandler } = require('../utils/errors');

const getPublicBoard = asyncHandler(async (req, res) => {
  const hospital = await Hospital.findById(req.params.hospitalId).lean();
  if (!hospital) {
    throw new ApiError(404, 'Hospital board not found.');
  }

  const departments = await Department.find({ hospital: hospital._id })
    .sort({ prefix: 1 })
    .lean();
  const waitingMap = await getWaitingCountsMap(departments.map((d) => d._id));

  const deptViews = departments.map((d) =>
    formatDepartmentView(d, waitingMap.get(String(d._id)) || 0)
  );

  res.status(200).json({
    hospital: formatHospitalPublic(hospital),
    departments: deptViews,
    serverTime: new Date().toISOString(),
  });
});

module.exports = { getPublicBoard };
