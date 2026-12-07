const express = require('express');
const { body } = require('express-validator');
const { createToken, getMyTokens, cancelToken } = require('../controllers/tokenController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('patient'),
  [body('departmentId').trim().notEmpty().withMessage('departmentId is required.')],
  validateRequest,
  createToken
);

router.get('/me', protect, authorize('patient'), getMyTokens);

router.patch('/:id/cancel', protect, authorize('patient', 'admin'), cancelToken);

module.exports = router;
