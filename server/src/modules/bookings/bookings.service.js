const { Booking } = require('../../models/Booking.model');
const { Property } = require('../../models/Property.model');
const { Deposit } = require('../../models/Deposit.model');
const { Notification } = require('../../models/Notification.model');
const {
  VerificationStatus,
  BookingStatus,
  DepositStatus,
} = require('../../constants/status');
const { Role } = require('../../constants/roles');
const { AppError } = require('../../utils/appError.util');
const { ErrorCode } = require('../../constants/errorCodes');
const { uploadToCloudinary, getSignedUrl } = require('../../utils/cloudinary.util');
const { getPaginationOptions, getPaginationMeta } = require('../../utils/pagination.util');

const formatBooking = (doc) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    agreementUrl: obj.agreementPublicId ? getSignedUrl(obj.agreementPublicId) : null,
  };
};

const createBookingService = async (studentId, { propertyId, roomType, checkInDate }) => {
  const property = await Property.findOne({
    _id: propertyId,
    isDeleted: false,
    isPublished: true,
    verificationStatus: VerificationStatus.APPROVED,
  });
  if (!property) throw new AppError('Property not found or unavailable', 404, ErrorCode.NOT_FOUND);

  const room = property.rooms.find((r) => r.type === roomType);
  if (!room) {
    throw new AppError(`Room type "${roomType}" not found on this property`, 404, ErrorCode.NOT_FOUND);
  }
  if (room.available <= 0) {
    throw new AppError(`No rooms available for type "${roomType}"`, 409, ErrorCode.ALREADY_EXISTS);
  }

  const existingActive = await Booking.findOne({
    studentId,
    propertyId,
    status: { $in: [BookingStatus.PENDING, BookingStatus.ACCEPTED, BookingStatus.CHECKED_IN] },
  });
  if (existingActive) {
    throw new AppError('You already have an active or pending booking for this property', 409, ErrorCode.ALREADY_EXISTS);
  }

  const booking = await Booking.create({
    studentId,
    propertyId: property._id,
    ownerId: property.ownerId,
    roomType,
    status: BookingStatus.PENDING,
    checkInDate,
    rentAmount: room.rent,
    depositAmount: room.deposit,
  });

  await Notification.create({
    userId: property.ownerId,
    type: 'BOOKING_REQUEST',
    title: 'New Booking Request',
    body: `A student requested to book a "${roomType}" room at "${property.name}".`,
    relatedEntity: { type: 'Booking', id: booking._id },
  });

  return formatBooking(booking);
};

const listMyBookingsService = async (studentId, query) => {
  const options = getPaginationOptions(query);
  const filter = { studentId };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('propertyId', 'name address city locality')
      .sort({ createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit),
    Booking.countDocuments(filter),
  ]);

  return {
    items: items.map(formatBooking),
    meta: getPaginationMeta(total, options),
  };
};

const getBookingByIdService = async (bookingId, requester) => {
  const booking = await Booking.findById(bookingId)
    .populate('propertyId', 'name address city locality')
    .populate('studentId', 'name mobile email')
    .populate('ownerId', 'name mobile email');

  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  const studentIdStr = String(booking.studentId._id || booking.studentId);
  const ownerIdStr = String(booking.ownerId._id || booking.ownerId);
  const isStudent = studentIdStr === String(requester._id);
  const isOwner = ownerIdStr === String(requester._id);
  const isAdmin = requester.role === Role.ADMIN;

  if (!isStudent && !isOwner && !isAdmin) {
    throw new AppError('Not authorized to view this booking', 403, ErrorCode.AUTH_FORBIDDEN);
  }

  return formatBooking(booking);
};

const cancelBookingService = async (studentId, bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, studentId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  if (![BookingStatus.PENDING, BookingStatus.ACCEPTED].includes(booking.status)) {
    throw new AppError(
      `Cannot cancel a booking in "${booking.status}" status`,
      400,
      ErrorCode.VALIDATION_ERROR,
    );
  }

  const wasAccepted = booking.status === BookingStatus.ACCEPTED;
  booking.status = BookingStatus.CANCELLED;
  await booking.save();

  if (wasAccepted) {
    await Property.updateOne(
      { _id: booking.propertyId, 'rooms.type': booking.roomType },
      { $inc: { 'rooms.$.available': 1 } },
    );
  }

  await Notification.create({
    userId: booking.ownerId,
    type: 'BOOKING_CANCELLED',
    title: 'Booking Cancelled',
    body: 'A student has cancelled their booking request.',
    relatedEntity: { type: 'Booking', id: booking._id },
  });

  return formatBooking(booking);
};

const listOwnerBookingsService = async (ownerId, query) => {
  const options = getPaginationOptions(query);
  const filter = { ownerId };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('studentId', 'name mobile')
      .populate('propertyId', 'name locality')
      .sort({ createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit),
    Booking.countDocuments(filter),
  ]);

  return {
    items: items.map(formatBooking),
    meta: getPaginationMeta(total, options),
  };
};

const acceptBookingService = async (ownerId, bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, ownerId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  if (booking.status !== BookingStatus.PENDING) {
    throw new AppError('Only pending bookings can be accepted', 400, ErrorCode.VALIDATION_ERROR);
  }

  // Atomically decrement available room count
  const updatedProperty = await Property.findOneAndUpdate(
    {
      _id: booking.propertyId,
      rooms: { $elemMatch: { type: booking.roomType, available: { $gt: 0 } } },
    },
    { $inc: { 'rooms.$.available': -1 } },
    { new: true },
  );

  if (!updatedProperty) {
    throw new AppError('No rooms available for this room type', 409, ErrorCode.ALREADY_EXISTS);
  }

  booking.status = BookingStatus.ACCEPTED;
  await booking.save();

  // Initialize Deposit record for deposit lifecycle tracking
  await Deposit.updateOne(
    { bookingId: booking._id },
    {
      $setOnInsert: {
        bookingId: booking._id,
        studentId: booking.studentId,
        ownerId: booking.ownerId,
        amount: booking.depositAmount,
        status: DepositStatus.HELD,
      },
    },
    { upsert: true },
  );

  await Notification.create({
    userId: booking.studentId,
    type: 'BOOKING_ACCEPTED',
    title: 'Booking Accepted',
    body: `Your booking for "${updatedProperty.name}" (${booking.roomType}) has been accepted.`,
    relatedEntity: { type: 'Booking', id: booking._id },
  });

  return formatBooking(booking);
};

const rejectBookingService = async (ownerId, bookingId, reason) => {
  const booking = await Booking.findOne({ _id: bookingId, ownerId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  if (booking.status !== BookingStatus.PENDING) {
    throw new AppError('Only pending bookings can be rejected', 400, ErrorCode.VALIDATION_ERROR);
  }

  booking.status = BookingStatus.REJECTED;
  booking.rejectionReason = reason;
  await booking.save();

  await Notification.create({
    userId: booking.studentId,
    type: 'BOOKING_REJECTED',
    title: 'Booking Rejected',
    body: reason || 'Your booking request was declined by the owner.',
    relatedEntity: { type: 'Booking', id: booking._id },
  });

  return formatBooking(booking);
};

const checkInBookingService = async (ownerId, bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, ownerId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  if (booking.status !== BookingStatus.ACCEPTED) {
    throw new AppError('Only accepted bookings can be checked in', 400, ErrorCode.VALIDATION_ERROR);
  }

  booking.status = BookingStatus.CHECKED_IN;
  if (!booking.checkInDate) booking.checkInDate = new Date();
  await booking.save();

  await Notification.create({
    userId: booking.studentId,
    type: 'BOOKING_CHECKED_IN',
    title: 'Checked In',
    body: 'Your move-in has been confirmed by the owner.',
    relatedEntity: { type: 'Booking', id: booking._id },
  });

  return formatBooking(booking);
};

const checkOutBookingService = async (ownerId, bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, ownerId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  if (booking.status !== BookingStatus.CHECKED_IN) {
    throw new AppError('Only checked-in bookings can be checked out', 400, ErrorCode.VALIDATION_ERROR);
  }

  booking.status = BookingStatus.COMPLETED;
  booking.checkOutDate = new Date();
  await booking.save();

  await Property.updateOne(
    { _id: booking.propertyId, 'rooms.type': booking.roomType },
    { $inc: { 'rooms.$.available': 1 } },
  );

  await Notification.create({
    userId: booking.studentId,
    type: 'BOOKING_COMPLETED',
    title: 'Checked Out',
    body: 'Your stay has been marked completed. You can now track deposit settlement and leave a review.',
    relatedEntity: { type: 'Booking', id: booking._id },
  });

  return formatBooking(booking);
};

const uploadAgreementService = async (ownerId, bookingId, file) => {
  const booking = await Booking.findOne({ _id: bookingId, ownerId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  if (!file) {
    throw new AppError('Agreement file is required', 422, ErrorCode.VALIDATION_ERROR);
  }

  const uploaded = await uploadToCloudinary(
    file.buffer,
    `accommodation/private/bookings/${bookingId}/agreements`,
    true,
  );

  booking.agreementPublicId = uploaded.publicId;
  await booking.save();

  await Notification.create({
    userId: booking.studentId,
    type: 'AGREEMENT_UPLOADED',
    title: 'Rental Agreement Available',
    body: 'Your rental agreement has been uploaded and is ready to view.',
    relatedEntity: { type: 'Booking', id: booking._id },
  });

  return formatBooking(booking);
};

module.exports = {
  createBookingService,
  listMyBookingsService,
  getBookingByIdService,
  cancelBookingService,
  listOwnerBookingsService,
  acceptBookingService,
  rejectBookingService,
  checkInBookingService,
  checkOutBookingService,
  uploadAgreementService,
};
