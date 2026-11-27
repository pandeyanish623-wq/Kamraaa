const { AppError } = require('../utils/appError.util');
const { ErrorCode } = require('../constants/errorCodes');
const { logger } = require('../utils/logger.util');

const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError && err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, statusCode: err.statusCode },
    });
  }

  logger.error('Unhandled error', { message: err.message, stack: err.stack });

  res.status(500).json({
    success: false,
    error: { code: ErrorCode.INTERNAL_ERROR, message: 'An unexpected error occurred', statusCode: 500 },
  });
};

const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404, ErrorCode.NOT_FOUND));
};

module.exports = { errorHandler, notFoundHandler };
