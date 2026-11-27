const Redis = require('ioredis');
const { env } = require('./env');
const { logger } = require('../utils/logger.util');

const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: true,
});

redis.on('connect', () => logger.info('✅ Redis connected'));
redis.on('error', (err) => logger.error('❌ Redis error', err));

module.exports = redis;
