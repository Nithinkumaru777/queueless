const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const { authRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.post(
  '/register',
  authRateLimiter,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Name must be between 2 and 120 characters.'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
    body('phone')
      .optional({ values: 'falsy' })
      .isString()
      .trim()
      .isLength({ max: 25 })
      .withMessage('Phone number is too long.'),
    body('password')
      .isString()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
  ],
  validateRequest,
  register
);

router.post(
  '/login',
  authRateLimiter,
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email address.'),
    body('password')
      .notEmpty()
      .withMessage('Password is required.'),
  ],
  validateRequest,
  login
);

router.get('/me', protect, getMe);

module.exports = router;
