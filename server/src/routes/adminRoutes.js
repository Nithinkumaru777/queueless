const express = require('express');
const { body } = require('express-validator');
const {
  getUsers,
  createStaff,
  deleteUser,
  getStats,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/users', getUsers);

router.post(
  '/staff',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Staff full name is required.'),
    body('email').trim().isEmail().withMessage('Valid official email is required.'),
    body('phone').optional().isString().trim(),
    body('password')
      .isString()
      .isLength({ min: 6 })
      .withMessage('Initial password must be at least 6 characters.'),
    body('hospitalId').trim().notEmpty().withMessage('Assigned hospitalId is required.'),
  ],
  validateRequest,
  createStaff
);

router.delete('/users/:id', deleteUser);
router.get('/stats', getStats);

module.exports = router;
