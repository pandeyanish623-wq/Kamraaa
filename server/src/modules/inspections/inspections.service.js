const { Inspection } = require('../../models/Inspection.model');
const { Booking } = require('../../models/Booking.model');
const { Notification } = require('../../models/Notification.model');
const { Role } = require('../../constants/roles');
const { AppError } = require('../../utils/appError.util');
const { ErrorCode } = require('../../constants/errorCodes');
const { uploadToCloudinary, getSignedUrl } = require('../../utils/cloudinary.util');

const formatInspection = (doc) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    mediaUrls: (obj.mediaPublicIds || []).map((publicId) => ({
      publicId,
      url: getSignedUrl(publicId),
    })),
  };
};

const createInspectionService = async (ownerId, { bookingId, type, checklist, conductedAt }) => {
  const booking = await Booking.findOne({ _id: bookingId, ownerId });
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  const existing = await Inspection.findOne({ bookingId, type });
  if (existing) {
    throw new AppError(
      `A ${type} inspection already exists for this booking`,
      409,
      ErrorCode.ALREADY_EXISTS,
    );
  }

  const inspection = await Inspection.create({
    bookingId,
    type,
    checklist,
    ownerAck: true,
    conductedAt: conductedAt || new Date(),
  });

  await Notification.create({
    userId: booking.studentId,
    type: 'INSPECTION_CREATED',
    title: `${type === 'move_in' ? 'Move-In' : 'Move-Out'} Inspection Recorded`,
    body: 'Please review the inspection checklist and acknowledge it.',
    relatedEntity: { type: 'Inspection', id: inspection._id },
  });

  return formatInspection(inspection);
};

const getInspectionsByBookingService = async (bookingId, requester) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  const isStudent = String(booking.studentId) === String(requester._id);
  const isOwner = String(booking.ownerId) === String(requester._id);
  const isAdmin = requester.role === Role.ADMIN;

  if (!isStudent && !isOwner && !isAdmin) {
    throw new AppError('Not authorized to view inspections for this booking', 403, ErrorCode.AUTH_FORBIDDEN);
  }

  const inspections = await Inspection.find({ bookingId }).sort({ createdAt: 1 });
  return inspections.map(formatInspection);
};

const acknowledgeInspectionService = async (inspectionId, requester) => {
  const inspection = await Inspection.findById(inspectionId);
  if (!inspection) throw new AppError('Inspection not found', 404, ErrorCode.NOT_FOUND);

  const booking = await Booking.findById(inspection.bookingId);
  if (!booking) throw new AppError('Booking not found', 404, ErrorCode.NOT_FOUND);

  const isStudent = String(booking.studentId) === String(requester._id);
  const isOwner = String(booking.ownerId) === String(requester._id);

  if (!isStudent && !isOwner) {
    throw new AppError('Not authorized to acknowledge this inspection', 403, ErrorCode.AUTH_FORBIDDEN);
  }

  if (isStudent) inspection.studentAck = true;
  if (isOwner) inspection.ownerAck = true;
  await inspection.save();

  return formatInspection(inspection);
};

const uploadInspectionMediaService = async (ownerId, inspectionId, files) => {
  const inspection = await Inspection.findById(inspectionId);
  if (!inspection) throw new AppError('Inspection not found', 404, ErrorCode.NOT_FOUND);

  const booking = await Booking.findOne({ _id: inspection.bookingId, ownerId });
  if (!booking) {
    throw new AppError('Not authorized to upload inspection media', 403, ErrorCode.RESOURCE_NOT_OWNER);
  }

  if (!files || files.length === 0) {
    throw new AppError('At least one media file is required', 422, ErrorCode.VALIDATION_ERROR);
  }

  const uploaded = await Promise.all(
    files.map((file) =>
      uploadToCloudinary(
        file.buffer,
        `accommodation/private/inspections/${inspection.bookingId}`,
        true,
      ),
    ),
  );

  inspection.mediaPublicIds.push(...uploaded.map((u) => u.publicId));
  await inspection.save();

  return formatInspection(inspection);
};

module.exports = {
  createInspectionService,
  getInspectionsByBookingService,
  acknowledgeInspectionService,
  uploadInspectionMediaService,
};
