const { AppError } = require('../utils/appError.util');
const { ErrorCode } = require('../constants/errorCodes');

const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Not authenticated', 401, ErrorCode.AUTH_UNAUTHORIZED));
  }
  if (req.user.isSuspended) {
    return next(new AppError('Account suspended', 403, ErrorCode.ACCOUNT_SUSPENDED));
  }
  if (!roles.includes(req.user.role)) {
    return next(new AppError('Access forbidden', 403, ErrorCode.AUTH_FORBIDDEN));
  }
  next();
};

module.exports = { requireRole };
