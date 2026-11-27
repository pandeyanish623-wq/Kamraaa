const {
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
} = require('./bookings.service');
const { sendSuccess } = require('../../utils/apiResponse.util');

const createBooking = async (req, res, next) => {
  try {
    const booking = await createBookingService(req.user._id, req.body);
    sendSuccess(res, booking, 201);
  } catch (err) {
    next(err);
  }
};

const listMyBookings = async (req, res, next) => {
  try {
    const { items, meta } = await listMyBookingsService(req.user._id, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const booking = await getBookingByIdService(req.params.id, req.user);
    sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await cancelBookingService(req.user._id, req.params.id);
    sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
};

const listOwnerBookings = async (req, res, next) => {
  try {
    const { items, meta } = await listOwnerBookingsService(req.user._id, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const acceptBooking = async (req, res, next) => {
  try {
    const booking = await acceptBookingService(req.user._id, req.params.id);
    sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
};

const rejectBooking = async (req, res, next) => {
  try {
    const booking = await rejectBookingService(req.user._id, req.params.id, req.body.reason);
    sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
};

const checkInBooking = async (req, res, next) => {
  try {
    const booking = await checkInBookingService(req.user._id, req.params.id);
    sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
};

const checkOutBooking = async (req, res, next) => {
  try {
    const booking = await checkOutBookingService(req.user._id, req.params.id);
    sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
};

const uploadAgreement = async (req, res, next) => {
  try {
    const booking = await uploadAgreementService(req.user._id, req.params.id, req.file);
    sendSuccess(res, booking);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBooking,
  listMyBookings,
  getBookingById,
  cancelBooking,
  listOwnerBookings,
  acceptBooking,
  rejectBooking,
  checkInBooking,
  checkOutBooking,
  uploadAgreement,
};
