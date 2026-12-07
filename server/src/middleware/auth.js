const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');
const { ApiError, asyncHandler } = require('../utils/errors');

const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  let decoded;
  try {
    decoded = verifyToken(rawToken);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Session expired. Please sign in again.');
    }
    throw new ApiError(401, 'Invalid authentication token.');
  }

  const user = await User.findById(decoded.sub).populate('hospital');
  if (!user) {
    throw new ApiError(401, 'Session expired or user no longer exists.');
  }

  req.user = user;
  next();
});

function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }
    if (!roles.includes(req.user.role)) {
      const label = roles.length === 1 && roles[0] === 'admin'
        ? 'Admin privileges required.'
        : roles.length === 1 && roles[0] === 'patient'
          ? 'Only patients may perform this action.'
          : 'Insufficient role permissions for this resource.';
      return next(new ApiError(403, label));
    }
    return next();
  };
}

function assertStaffHospitalScope(user, targetHospitalId) {
  if (!user || user.role !== 'staff') return;
  const assignedId =
    user.hospital && typeof user.hospital === 'object'
      ? String(user.hospital._id)
      : user.hospital
        ? String(user.hospital)
        : null;

  if (!assignedId || assignedId !== String(targetHospitalId)) {
    throw new ApiError(403, 'Staff may only manage departments at their assigned hospital.');
  }
}

module.exports = { protect, authorize, assertStaffHospitalScope };
