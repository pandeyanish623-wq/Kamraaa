const {
  createInspectionService,
  getInspectionsByBookingService,
  acknowledgeInspectionService,
  uploadInspectionMediaService,
} = require('./inspections.service');
const { sendSuccess } = require('../../utils/apiResponse.util');

const createInspection = async (req, res, next) => {
  try {
    const inspection = await createInspectionService(req.user._id, req.body);
    sendSuccess(res, inspection, 201);
  } catch (err) {
    next(err);
  }
};

const getInspectionsByBooking = async (req, res, next) => {
  try {
    const inspections = await getInspectionsByBookingService(req.params.bookingId, req.user);
    sendSuccess(res, inspections);
  } catch (err) {
    next(err);
  }
};

const acknowledgeInspection = async (req, res, next) => {
  try {
    const inspection = await acknowledgeInspectionService(req.params.id, req.user);
    sendSuccess(res, inspection);
  } catch (err) {
    next(err);
  }
};

const uploadInspectionMedia = async (req, res, next) => {
  try {
    const inspection = await uploadInspectionMediaService(req.user._id, req.params.id, req.files);
    sendSuccess(res, inspection);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createInspection,
  getInspectionsByBooking,
  acknowledgeInspection,
  uploadInspectionMedia,
};
