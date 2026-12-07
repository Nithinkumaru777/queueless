const express = require('express');
const { body } = require('express-validator');
const {
  getDepartmentQueue,
  callNextToken,
  skipCurrentToken,
  recallToken,
  updateDepartmentStatus,
} = require('../controllers/queueController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('staff', 'admin'));

router.get('/:departmentId', getDepartmentQueue);
router.post('/:departmentId/next', callNextToken);
router.post('/:departmentId/skip', skipCurrentToken);
router.post('/:departmentId/recall', recallToken);
router.patch(
  '/:departmentId/status',
  [
    body('status')
      .isIn(['open', 'paused', 'closed'])
      .withMessage('Status must be open, paused, or closed.'),
  ],
  validateRequest,
  updateDepartmentStatus
);

module.exports = router;
