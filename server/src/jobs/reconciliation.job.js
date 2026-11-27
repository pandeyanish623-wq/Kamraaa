const cron = require('node-cron');
const { Payment } = require('../models/Payment.model');
const { PaymentEvent } = require('../models/PaymentEvent.model');
const { PaymentStatus } = require('../constants/status');
const { getRazorpayClient } = require('../config/razorpay');
const { logger } = require('../utils/logger.util');

/**
 * Reconcile pending payments older than 30 minutes against Razorpay orders.
 */
const reconcilePendingPayments = async () => {
  const client = getRazorpayClient();
  if (!client) return;

  const cutoff = new Date(Date.now() - 30 * 60 * 1000);
  const pendingPayments = await Payment.find({
    status: PaymentStatus.PENDING,
    provider: 'razorpay',
    providerOrderId: { $exists: true, $ne: null },
    createdAt: { $lt: cutoff },
  }).limit(100);

  for (const payment of pendingPayments) {
    try {
      const orderPayments = await client.orders.fetchPayments(payment.providerOrderId);
      const items = (orderPayments && orderPayments.items) || [];
      const captured = items.find((p) => p.status === 'captured');
      const failed = items.find((p) => p.status === 'failed');

      if (captured) {
        payment.status = PaymentStatus.CAPTURED;
        payment.providerPaymentId = captured.id;
        await payment.save();

        await PaymentEvent.updateOne(
          { providerEventId: `reconcile_${captured.id}` },
          {
            $setOnInsert: {
              paymentId: payment._id,
              event: 'payment.reconciled_captured',
              providerEventId: `reconcile_${captured.id}`,
              payload: captured,
            },
          },
          { upsert: true },
        );
      } else if (failed && items.every((p) => p.status === 'failed')) {
        payment.status = PaymentStatus.FAILED;
        await payment.save();
      }
    } catch (err) {
      logger.error(`Reconciliation failed for payment ${payment._id}`, err);
    }
  }
};

const startReconciliationJob = () => {
  cron.schedule('0 2 * * *', () => {
    reconcilePendingPayments().catch((err) =>
      logger.error('reconcilePendingPayments failed', err),
    );
  });

  logger.info('⏰ Payment reconciliation job scheduled');
};

module.exports = { startReconciliationJob, reconcilePendingPayments };
