const mongoose = require('mongoose');

// Append-only financial event ledger — never update or delete records
const PaymentEventSchema = new mongoose.Schema(
  {
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true },
    event: { type: String, required: true },
    providerEventId: { type: String, required: true, unique: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

PaymentEventSchema.index({ paymentId: 1 });
PaymentEventSchema.index({ providerEventId: 1 }, { unique: true });

const PaymentEvent = mongoose.model('PaymentEvent', PaymentEventSchema);

module.exports = { PaymentEvent };
