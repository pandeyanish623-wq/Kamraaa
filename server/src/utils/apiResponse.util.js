const sendSuccess = (res, data, statusCode = 200, meta) => {
  res.status(statusCode).json({
    success: true,
    data,
    ...(meta && { meta }),
  });
};

const sendError = (res, message, statusCode, code) => {
  res.status(statusCode).json({
    success: false,
    error: { code, message, statusCode },
  });
};

module.exports = { sendSuccess, sendError };
