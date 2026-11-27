const { Router } = require('express');
const {
  createOrder,
  verifyPayment,
  listMyPayments,
  getPaymentById,
  razorpayWebhook,
} = require('./payments.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { createOrderSchema, verifyPaymentSchema } = require('./payments.validation');

const router = Router();

// Webhook (must be public & verified via x-razorpay-signature)
router.post('/webhooks/razorpay', razorpayWebhook);

// Authenticated payment routes
router.use(authenticate);
router.post('/create-order', validate(createOrderSchema), createOrder);
router.post('/verify', validate(verifyPaymentSchema), verifyPayment);
router.get('/', listMyPayments);
router.get('/:id', getPaymentById);

module.exports = router;
