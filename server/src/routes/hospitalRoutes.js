const express = require('express');
const { body } = require('express-validator');
const {
  getHospitals,
  getHospitalById,
  createHospital,
  updateHospital,
  deleteHospital,
  getDepartmentsByHospital,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/hospitalController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

// Hospitals
router.get('/', getHospitals);
router.get('/:id', getHospitalById);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Hospital name is required.'),
    body('area').trim().notEmpty().withMessage('Hospital area is required.'),
    body('nameKn').optional().isString().trim(),
    body('code').optional().isString().trim(),
    body('address').optional().isString().trim(),
    body('phone').optional().isString().trim(),
  ],
  validateRequest,
  createHospital
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  [
    body('name').optional().trim().notEmpty().withMessage('Hospital name cannot be empty.'),
    body('area').optional().trim().notEmpty().withMessage('Hospital area cannot be empty.'),
    body('nameKn').optional().isString().trim(),
    body('code').optional().isString().trim(),
    body('address').optional().isString().trim(),
    body('phone').optional().isString().trim(),
  ],
  validateRequest,
  updateHospital
);

router.delete('/:id', protect, authorize('admin'), deleteHospital);

// Nested Departments
router.get('/:id/departments', getDepartmentsByHospital);

router.post(
  '/:id/departments',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Department name is required.'),
    body('prefix')
      .trim()
      .isLength({ min: 1, max: 2 })
      .withMessage('Department prefix must be 1 to 2 characters.'),
    body('nameKn').optional().isString().trim(),
    body('room').optional().isString().trim(),
    body('avgServiceMins')
      .optional()
      .isInt({ min: 1, max: 60 })
      .withMessage('Average consultation minutes must be between 1 and 60.'),
    body('status')
      .optional()
      .isIn(['open', 'paused', 'closed'])
      .withMessage('Status must be open, paused, or closed.'),
  ],
  validateRequest,
  createDepartment
);

router.put(
  '/:hospitalId/departments/:departmentId',
  protect,
  authorize('admin'),
  [
    body('name').optional().trim().notEmpty().withMessage('Department name cannot be empty.'),
    body('prefix')
      .optional()
      .trim()
      .isLength({ min: 1, max: 2 })
      .withMessage('Department prefix must be 1 to 2 characters.'),
    body('nameKn').optional().isString().trim(),
    body('room').optional().isString().trim(),
    body('avgServiceMins')
      .optional()
      .isInt({ min: 1, max: 60 })
      .withMessage('Average consultation minutes must be between 1 and 60.'),
    body('status')
      .optional()
      .isIn(['open', 'paused', 'closed'])
      .withMessage('Status must be open, paused, or closed.'),
  ],
  validateRequest,
  updateDepartment
);

router.delete(
  '/:hospitalId/departments/:departmentId',
  protect,
  authorize('admin'),
  deleteDepartment
);

module.exports = router;
