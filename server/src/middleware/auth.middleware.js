const { verifyAccessToken } = require('../utils/jwt.util');
const { AppError } = require('../utils/appError.util');
const { ErrorCode } = require('../constants/errorCodes');

const authenticate = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided', 401, ErrorCode.AUTH_UNAUTHORIZED);
    }
    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);
    req.user = { ...payload, isSuspended: false };
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    next(new AppError('Invalid or expired token', 401, ErrorCode.AUTH_TOKEN_EXPIRED));
  }
};

module.exports = { authenticate };
