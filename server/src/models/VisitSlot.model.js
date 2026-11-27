const mongoose = require('mongoose');

const VisitSlotSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    maxBookings: { type: Number, required: true, default: 5 },
    currentBookings: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

VisitSlotSchema.index({ propertyId: 1, date: 1 });

const VisitSlot = mongoose.model('VisitSlot', VisitSlotSchema);

module.exports = { VisitSlot };
