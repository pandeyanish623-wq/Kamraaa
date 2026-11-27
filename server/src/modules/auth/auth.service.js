const { User } = require('../../models/User.model');
const bcrypt = require('bcryptjs');
const { recordAuditLog } = require('../../utils/audit.util');
const { StudentProfile } = require('../../models/StudentProfile.model');
const { OwnerProfile } = require('../../models/OwnerProfile.model');
const { Role } = require('../../constants/roles');
const { AppError } = require('../../utils/appError.util');
const { ErrorCode } = require('../../constants/errorCodes');
const { storeOtp, verifyOtp, checkSendRateLimit, sendOtpSms } = require('../../utils/otp.util');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../../utils/jwt.util');
const redis = require('../../config/redis');
const { env } = require('../../config/env');

const REFRESH_TOKEN_PREFIX = 'refresh:';

/** Issue access + refresh token pair and store refresh in Redis */
const issueTokens = async (user) => {
  const payload = { _id: String(user._id), role: user.role, mobile: user.mobile };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  const refreshTtlSeconds = env.JWT_REFRESH_EXPIRES.endsWith('d')
    ? parseInt(env.JWT_REFRESH_EXPIRES, 10) * 86400
    : 604800;

  await redis.set(
    `${REFRESH_TOKEN_PREFIX}${payload._id}`,
    refreshToken,
    'EX',
    refreshTtlSeconds,
  );

  return { accessToken, refreshToken, user: payload };
};

/** Send OTP to mobile */
const sendOtpService = async (mobile) => {
  await checkSendRateLimit(mobile);
  const otp = await storeOtp(mobile);
  await sendOtpSms(mobile, otp);
};

/** Register new student or owner after OTP verification */
const registerService = async (name, mobile, otp, role, email) => {
  const existing = await User.findOne({ mobile });
  if (existing) {
    throw new AppError('Mobile already registered', 409, ErrorCode.ALREADY_EXISTS);
  }

  const valid = await verifyOtp(mobile, otp);
  if (!valid) {
    throw new AppError('Invalid OTP', 401, ErrorCode.AUTH_INVALID_OTP);
  }

  const user = await User.create({
    name,
    mobile,
    email,
    role,
    isVerified: true,
    mobileVerifiedAt: new Date(),
  });

  if (role === Role.STUDENT) {
    await StudentProfile.create({ userId: user._id });
  } else {
    await OwnerProfile.create({ userId: user._id });
  }

  return issueTokens(user);
};

/** Login with OTP */
const loginService = async (mobile, otp) => {
  const user = await User.findOne({ mobile });
  if (!user) {
    throw new AppError('Mobile not registered', 404, ErrorCode.NOT_FOUND);
  }
  if (user.isSuspended) {
    throw new AppError('Account suspended', 403, ErrorCode.ACCOUNT_SUSPENDED);
  }

  const valid = await verifyOtp(mobile, otp);
  if (!valid) {
    throw new AppError('Invalid OTP', 401, ErrorCode.AUTH_INVALID_OTP);
  }

  return issueTokens(user);
};

/** Refresh access token */
const refreshTokenService = async (token) => {
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new AppError('Invalid refresh token', 401, ErrorCode.AUTH_TOKEN_INVALID);
  }

  const stored = await redis.get(`${REFRESH_TOKEN_PREFIX}${payload._id}`);
  if (!stored || stored !== token) {
    throw new AppError('Refresh token revoked', 401, ErrorCode.AUTH_TOKEN_INVALID);
  }

  const user = await User.findById(payload._id);
  if (!user || user.isSuspended) {
    throw new AppError('User not found or suspended', 403, ErrorCode.AUTH_FORBIDDEN);
  }

  return issueTokens(user);
};

/** Admin login with email & password */
const adminLoginService = async (email, password, req) => {
  const user = await User.findOne({ email: email.toLowerCase(), role: Role.ADMIN });
  if (!user || !user.passwordHash) {
    throw new AppError('Invalid admin credentials', 401, ErrorCode.AUTH_UNAUTHORIZED);
  }
  if (user.isSuspended) {
    throw new AppError('Account suspended', 403, ErrorCode.ACCOUNT_SUSPENDED);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid admin credentials', 401, ErrorCode.AUTH_UNAUTHORIZED);
  }

  await recordAuditLog({
    actorId: user._id,
    action: 'ADMIN_LOGIN',
    targetType: 'User',
    targetId: user._id,
    req,
  });

  return issueTokens(user);
};

/** Revoke refresh token (logout) */
const logoutService = async (userId) => {
  await redis.del(`${REFRESH_TOKEN_PREFIX}${userId}`);
};

module.exports = {
  sendOtpService,
  registerService,
  loginService,
  adminLoginService,
  refreshTokenService,
  logoutService,
};
