const { Review } = require('../../models/Review.model');
const { Booking } = require('../../models/Booking.model');
const { Property } = require('../../models/Property.model');
const { BookingStatus } = require('../../constants/status');
const { AppError } = require('../../utils/appError.util');
const { ErrorCode } = require('../../constants/errorCodes');
const { getPaginationOptions, getPaginationMeta } = require('../../utils/pagination.util');
const { recordAuditLog } = require('../../utils/audit.util');

const recalculatePropertyRating = async (propertyId) => {
  const stats = await Review.aggregate([
    { $match: { propertyId, isHidden: false } },
    {
      $group: {
        _id: '$propertyId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const rating = stats.length ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats.length ? stats[0].count : 0;

  await Property.findByIdAndUpdate(propertyId, { rating, reviewCount });
};

const createReviewService = async (studentId, { bookingId, rating, comment }) => {
  const booking = await Booking.findOne({ _id: bookingId, studentId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  if (![BookingStatus.CHECKED_IN, BookingStatus.COMPLETED].includes(booking.status)) {
    throw new AppError(
      'Only students with a checked-in or completed stay can submit a verified review',
      403,
      ErrorCode.AUTH_FORBIDDEN,
    );
  }

  const existing = await Review.findOne({ bookingId });
  if (existing) {
    throw new AppError('You have already reviewed this booking', 409, ErrorCode.ALREADY_EXISTS);
  }

  const review = await Review.create({
    studentId,
    propertyId: booking.propertyId,
    bookingId: booking._id,
    rating,
    comment,
    isVerifiedStay: true,
  });

  await recalculatePropertyRating(booking.propertyId);
  return review;
};

const getPropertyReviewsService = async (propertyId, query) => {
  const options = getPaginationOptions(query);
  const filter = { propertyId, isHidden: false };

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('studentId', 'name')
      .sort({ createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit),
    Review.countDocuments(filter),
  ]);

  return { items, meta: getPaginationMeta(total, options) };
};

const hideReviewService = async (adminId, reviewId, req) => {
  const review = await Review.findById(reviewId);
  if (!review) throw new AppError('Review not found', 404, ErrorCode.NOT_FOUND);

  review.isHidden = true;
  await review.save();

  await Promise.all([
    recalculatePropertyRating(review.propertyId),
    recordAuditLog({
      actorId: adminId,
      action: 'REVIEW_HIDDEN',
      targetType: 'Review',
      targetId: review._id,
      req,
    }),
  ]);

  return review;
};

module.exports = {
  createReviewService,
  getPropertyReviewsService,
  hideReviewService,
};
