const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 1000 },
    isVerifiedStay: { type: Boolean, default: true },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

ReviewSchema.index({ propertyId: 1 });
ReviewSchema.index({ studentId: 1 });

const Review = mongoose.model('Review', ReviewSchema);

module.exports = { Review };
