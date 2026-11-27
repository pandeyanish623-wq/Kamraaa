const { z } = require('zod');
const { PaymentType } = require('../../constants/status');

const createOrderSchema = z.object({
  type: z.enum(Object.values(PaymentType)),
  amount: z.number().positive(),
  refEntityType: z.enum(['VisitRequest', 'Booking', 'Deposit']).optional(),
  refEntityId: z.string().optional(),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

module.exports = { createOrderSchema, verifyPaymentSchema };
