const { validationResult } = require('express-validator');

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const first = result.array({ onlyFirstError: true })[0];
    return res.status(400).json({
      message: first?.msg || 'Validation failed.',
    });
  }
  return next();
}

module.exports = { validateRequest };
