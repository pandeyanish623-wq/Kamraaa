const cron = require('node-cron');
const { VisitSlot } = require('../models/VisitSlot.model');
const { VisitRequest } = require('../models/VisitRequest.model');
const { Notification } = require('../models/Notification.model');
const { VisitStatus } = require('../constants/status');
const { logger } = require('../utils/logger.util');

/** Mark past visit slots as inactive every hour */
const expirePastSlots = async () => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const result = await VisitSlot.updateMany(
    { isActive: true, date: { $lt: startOfToday } },
    { $set: { isActive: false } },
  );
  if (result.modifiedCount > 0) {
    logger.info(`Expired ${result.modifiedCount} past visit slots`);
  }
};

/** Send daily 8 AM reminder notifications for confirmed visits today */
const sendTodayVisitReminders = async () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const todaySlots = await VisitSlot.find({ date: { $gte: start, $lt: end } }).select('_id startTime');
  if (todaySlots.length === 0) return;

  const slotIds = todaySlots.map((s) => s._id);
  const visits = await VisitRequest.find({
    slotId: { $in: slotIds },
    status: { $in: [VisitStatus.CONFIRMED, VisitStatus.RESCHEDULED] },
  }).populate('propertyId', 'name address');

  const notifications = visits.map((v) => ({
    userId: v.studentId,
    type: 'VISIT_REMINDER',
    title: 'Property Visit Today',
    body: `Reminder: You have a scheduled visit to "${v.propertyId ? v.propertyId.name : 'your property'}" today.`,
    relatedEntity: { type: 'VisitRequest', id: v._id },
  }));

  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
    logger.info(`Sent ${notifications.length} visit reminders`);
  }
};

const startVisitJobs = () => {
  cron.schedule('0 * * * *', () => {
    expirePastSlots().catch((err) => logger.error('expirePastSlots failed', err));
  });

  cron.schedule('0 8 * * *', () => {
    sendTodayVisitReminders().catch((err) => logger.error('sendTodayVisitReminders failed', err));
  });

  logger.info('⏰ Visit background jobs scheduled');
};

module.exports = { startVisitJobs, expirePastSlots, sendTodayVisitReminders };
