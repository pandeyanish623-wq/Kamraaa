const { AuditLog } = require('../models/AuditLog.model');
const { logger } = require('./logger.util');

/**
 * Record an administrative or security-sensitive action.
 * Never throws so it doesn't break the main flow if logging fails,
 * though errors are logged.
 */
const recordAuditLog = async ({ actorId, action, targetType, targetId, metadata, req }) => {
  try {
    await AuditLog.create({
      actorId,
      action,
      targetType,
      targetId,
      metadata,
      ip: req ? req.ip : undefined,
      userAgent: req ? req.headers['user-agent'] : undefined,
    });
  } catch (err) {
    logger.error('Failed to record audit log', { action, err: err.message });
  }
};

module.exports = { recordAuditLog };
