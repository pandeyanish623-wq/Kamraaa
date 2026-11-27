const mongoose = require('mongoose');
const { InspectionType } = require('../constants/status');

const InspectionSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    type: { type: String, enum: Object.values(InspectionType), required: true },
    checklist: [
      {
        item: { type: String, required: true },
        condition: { type: String, required: true },
        notes: { type: String },
      },
    ],
    mediaPublicIds: [String],     // Cloudinary public_ids
    studentAck: { type: Boolean, default: false },
    ownerAck: { type: Boolean, default: false },
    conductedAt: { type: Date },
  },
  { timestamps: true },
);

InspectionSchema.index({ bookingId: 1, type: 1 });

const Inspection = mongoose.model('Inspection', InspectionSchema);

module.exports = { Inspection };
