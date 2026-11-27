const {
  getPropertySlotsService,
  createSlotService,
  updateSlotService,
  deleteSlotService,
  createVisitRequestService,
  payVisitService,
  listMyVisitsService,
  getVisitByIdService,
  cancelVisitService,
  rescheduleVisitService,
  listOwnerVisitsService,
  updateVisitStatusByOwnerService,
} = require('./visits.service');
const { VisitStatus } = require('../../constants/status');
const { sendSuccess } = require('../../utils/apiResponse.util');

// Slots
const getPropertySlots = async (req, res, next) => {
  try {
    const slots = await getPropertySlotsService(req.params.propertyId);
    sendSuccess(res, slots);
  } catch (err) {
    next(err);
  }
};

const createSlot = async (req, res, next) => {
  try {
    const slot = await createSlotService(req.user._id, req.params.propertyId, req.body);
    sendSuccess(res, slot, 201);
  } catch (err) {
    next(err);
  }
};

const updateSlot = async (req, res, next) => {
  try {
    const slot = await updateSlotService(
      req.user._id,
      req.params.propertyId,
      req.params.slotId,
      req.body,
    );
    sendSuccess(res, slot);
  } catch (err) {
    next(err);
  }
};

const deleteSlot = async (req, res, next) => {
  try {
    await deleteSlotService(req.user._id, req.params.propertyId, req.params.slotId);
    sendSuccess(res, { message: 'Visit slot removed' });
  } catch (err) {
    next(err);
  }
};

// Visit requests
const createVisitRequest = async (req, res, next) => {
  try {
    const result = await createVisitRequestService(req.user._id, req.body);
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
};

const payVisit = async (req, res, next) => {
  try {
    const result = await payVisitService(req.user._id, req.params.id, req.body);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
};

const listMyVisits = async (req, res, next) => {
  try {
    const { items, meta } = await listMyVisitsService(req.user._id, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const getVisitById = async (req, res, next) => {
  try {
    const visit = await getVisitByIdService(req.params.id, req.user);
    sendSuccess(res, visit);
  } catch (err) {
    next(err);
  }
};

const cancelVisit = async (req, res, next) => {
  try {
    const visit = await cancelVisitService(req.user._id, req.params.id, req.body.reason);
    sendSuccess(res, visit);
  } catch (err) {
    next(err);
  }
};

const rescheduleVisit = async (req, res, next) => {
  try {
    const visit = await rescheduleVisitService(
      req.user._id,
      req.params.id,
      req.body.newSlotId,
    );
    sendSuccess(res, visit);
  } catch (err) {
    next(err);
  }
};

const listOwnerVisits = async (req, res, next) => {
  try {
    const { items, meta } = await listOwnerVisitsService(req.user._id, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const confirmVisit = async (req, res, next) => {
  try {
    const visit = await updateVisitStatusByOwnerService(
      req.user._id,
      req.params.id,
      VisitStatus.CONFIRMED,
    );
    sendSuccess(res, visit);
  } catch (err) {
    next(err);
  }
};

const rejectVisit = async (req, res, next) => {
  try {
    const visit = await updateVisitStatusByOwnerService(
      req.user._id,
      req.params.id,
      VisitStatus.CANCELLED,
      req.body.reason,
    );
    sendSuccess(res, visit);
  } catch (err) {
    next(err);
  }
};

const completeVisit = async (req, res, next) => {
  try {
    const visit = await updateVisitStatusByOwnerService(
      req.user._id,
      req.params.id,
      VisitStatus.COMPLETED,
    );
    sendSuccess(res, visit);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPropertySlots,
  createSlot,
  updateSlot,
  deleteSlot,
  createVisitRequest,
  payVisit,
  listMyVisits,
  getVisitById,
  cancelVisit,
  rescheduleVisit,
  listOwnerVisits,
  confirmVisit,
  rejectVisit,
  completeVisit,
};
