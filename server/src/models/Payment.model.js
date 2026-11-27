const mongoose = require('mongoose');
const { PaymentType, PaymentStatus } = require('../constants/status');

const PaymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: Object.values(PaymentType), required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: Object.values(PaymentStatus),
      default: PaymentStatus.PENDING,
    },
    provider: { type: String, default: 'razorpay' },
    providerOrderId: { type: String },
    providerPaymentId: { type: String },
    providerSignature: { type: String },
    idempotencyKey: { type: String, required: true, unique: true },
    refEntityType: { type: String },
    refEntityId: { type: mongoose.Schema.Types.ObjectId },
    receiptUrl: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true },
);

PaymentSchema.index({ userId: 1 });
PaymentSchema.index({ providerOrderId: 1 });
PaymentSchema.index({ providerPaymentId: 1 });
PaymentSchema.index({ idempotencyKey: 1 }, { unique: true });

const Payment = mongoose.model('Payment', PaymentSchema);

module.exports = { Payment };
