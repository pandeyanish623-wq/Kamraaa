const mongoose = require('mongoose');
const { VisitStatus } = require('../constants/status');

const VisitRequestSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: 'VisitSlot', required: true },
    status: {
      type: String,
      enum: Object.values(VisitStatus),
      default: VisitStatus.PENDING,
    },
    visitFee: { type: Number, required: true, default: 9 },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    idempotencyKey: { type: String, required: true, unique: true },
    cancellationReason: { type: String },
    rescheduledSlotId: { type: mongoose.Schema.Types.ObjectId, ref: 'VisitSlot' },
    visitedAt: { type: Date },
  },
  { timestamps: true },
);

VisitRequestSchema.index({ studentId: 1 });
VisitRequestSchema.index({ propertyId: 1 });
VisitRequestSchema.index({ idempotencyKey: 1 }, { unique: true });

const VisitRequest = mongoose.model('VisitRequest', VisitRequestSchema);

module.exports = { VisitRequest };
