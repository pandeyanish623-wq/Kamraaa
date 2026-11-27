const app = require('./app');
const { env } = require('./config/env');
const { connectDB } = require('./config/db');
const redis = require('./config/redis');
const { logger } = require('./utils/logger.util');
const { startVisitJobs } = require('./jobs/visit.job');
const { startReconciliationJob } = require('./jobs/reconciliation.job');

const bootstrap = async () => {
  // Connect to MongoDB
  await connectDB();

  // Connect to Redis
  await redis.connect().catch(() => {
    // Redis may already be connected (lazyConnect handles this)
  });

  // Start background cron jobs
  startVisitJobs();
  startReconciliationJob();

  // Start HTTP server
  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 Server running on port ${env.PORT} [${env.NODE_ENV}]`);
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(async () => {
      await redis.quit();
      logger.info('Server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', reason);
    process.exit(1);
  });
};

bootstrap();
