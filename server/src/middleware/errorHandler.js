const { ApiError } = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, _req, res, _next) {
  // Known application error
  if (err instanceof ApiError || err.statusCode) {
    return res.status(err.statusCode || 500).json({
      message: err.message || 'Request could not be completed.',
    });
  }

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    const keys = Object.keys(err.keyPattern || err.keyValue || {});
    if (keys.includes('email')) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    if (keys.includes('prefix')) {
      return res.status(409).json({
        message: 'A department with this prefix already exists in this hospital.',
      });
    }
    if (keys.includes('patient') && keys.includes('department')) {
      return res.status(409).json({
        message: 'You already hold an active token in this department.',
      });
    }
    if (keys.includes('code')) {
      return res.status(409).json({
        message: 'A hospital with this counter code already exists.',
      });
    }
    return res.status(409).json({ message: 'Resource already exists.' });
  }

  // Mongoose validation error
  if (err && err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || 'Invalid input data.';
    return res.status(400).json({ message: firstMsg });
  }

  // Invalid JSON syntax
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON request payload.' });
  }

  // JWT errors
  if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }

  console.error('[QueueLess Server Error]', err);
  return res.status(500).json({
    message: 'Internal server error.',
  });
}

module.exports = { notFoundHandler, errorHandler };
