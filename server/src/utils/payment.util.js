const crypto = require('crypto');
const { env } = require('../config/env');

/** Verify Razorpay checkout signature (order_id|payment_id) */
const verifyRazorpaySignature = (orderId, paymentId, signature) => {
  if (!env.RAZORPAY_KEY_SECRET) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
};

/** Verify Razorpay webhook signature (x-razorpay-signature) */
const verifyWebhookSignature = (rawBody, signature) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !rawBody || !signature) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
};

module.exports = { verifyRazorpaySignature, verifyWebhookSignature };
