const redis = require('../config/redis');
const { env } = require('../config/env');
const { logger } = require('./logger.util');

const OTP_PREFIX = 'otp:';
const OTP_ATTEMPT_PREFIX = 'otp:attempts:';
const OTP_SEND_COUNT_PREFIX = 'otp:sends:';

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const storeOtp = async (mobile) => {
  const otp = generateOtp();
  await redis.set(`${OTP_PREFIX}${mobile}`, otp, 'EX', env.OTP_EXPIRY_SECONDS);
  await redis.del(`${OTP_ATTEMPT_PREFIX}${mobile}`);
  return otp;
};

const verifyOtp = async (mobile, otp) => {
  const attemptsKey = `${OTP_ATTEMPT_PREFIX}${mobile}`;
  const attempts = parseInt((await redis.get(attemptsKey)) || '0', 10);

  if (attempts >= env.OTP_MAX_ATTEMPTS) throw new Error('MAX_ATTEMPTS');

  const stored = await redis.get(`${OTP_PREFIX}${mobile}`);
  if (!stored) throw new Error('OTP_EXPIRED');

  if (stored !== otp) {
    await redis.incr(attemptsKey);
    await redis.expire(attemptsKey, 600);
    return false;
  }

  await redis.del(`${OTP_PREFIX}${mobile}`);
  await redis.del(attemptsKey);
  return true;
};

const checkSendRateLimit = async (mobile) => {
  const key = `${OTP_SEND_COUNT_PREFIX}${mobile}`;
  const count = parseInt((await redis.get(key)) || '0', 10);
  if (count >= env.OTP_MAX_SENDS_PER_HOUR) throw new Error('RATE_LIMIT');
  const pipeline = redis.pipeline();
  pipeline.incr(key);
  pipeline.expire(key, 3600);
  await pipeline.exec();
};

const sendOtpSms = async (mobile, otp) => {
  if (env.NODE_ENV === 'development') {
    logger.info(`[DEV] OTP for ${mobile}: ${otp}`);
    return;
  }
  // TODO: integrate MSG91 API call here
  logger.info(`OTP sent to ${mobile}`);
};

module.exports = { storeOtp, verifyOtp, checkSendRateLimit, sendOtpSms };
