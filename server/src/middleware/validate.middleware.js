const { z } = require('zod');
const { AppError } = require('../utils/appError.util');
const { ErrorCode } = require('../constants/errorCodes');

const validate = (schema, target = 'body') => (req, _res, next) => {
  try {
    const parsed = schema.parse(req[target]);
    req[target] = parsed;
    next();
  } catch (err) {
    if (err instanceof z.ZodError) {
      const message = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
      return next(new AppError(message, 422, ErrorCode.VALIDATION_ERROR));
    }
    next(err);
  }
};

module.exports = { validate };
