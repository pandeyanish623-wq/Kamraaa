const mongoose = require('mongoose');
const { DepositStatus } = require('../constants/status');

const DepositSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(DepositStatus),
      default: DepositStatus.HELD,
    },
    proposedDeductions: [
      {
        reason: { type: String, required: true },
        amount: { type: Number, required: true },
        evidencePublicIds: [String],   // Cloudinary public_ids
      },
    ],
    studentResponse: { type: String, enum: ['accepted', 'disputed'] },
    disputeReason: { type: String },
    adminDecision: { type: String },
    settledAmount: { type: Number },
    settledAt: { type: Date },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  },
  { timestamps: true },
);

DepositSchema.index({ bookingId: 1 });
DepositSchema.index({ studentId: 1 });

const Deposit = mongoose.model('Deposit', DepositSchema);

module.exports = { Deposit };
