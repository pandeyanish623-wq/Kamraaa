const { Router } = require('express');
const {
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
} = require('./bookings.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { documentUpload } = require('../../middleware/upload.middleware');
const { Role } = require('../../constants/roles');
const { createBookingSchema, rejectBookingSchema } = require('./bookings.validation');

const router = Router();

router.use(authenticate);

// Owner routes (must be before /:id)
router.get('/owner/requests', requireRole(Role.OWNER), listOwnerBookings);
router.post('/owner/:id/accept', requireRole(Role.OWNER), acceptBooking);
router.post('/owner/:id/reject', requireRole(Role.OWNER), validate(rejectBookingSchema), rejectBooking);
router.post('/owner/:id/check-in', requireRole(Role.OWNER), checkInBooking);
router.post('/owner/:id/check-out', requireRole(Role.OWNER), checkOutBooking);

// Agreement upload (owner)
router.post(
  '/:id/upload-agreement',
  requireRole(Role.OWNER),
  documentUpload.single('agreement'),
  uploadAgreement,
);

// Student routes
router.post('/', requireRole(Role.STUDENT), validate(createBookingSchema), createBooking);
router.get('/', requireRole(Role.STUDENT), listMyBookings);
router.post('/:id/cancel', requireRole(Role.STUDENT), cancelBooking);

// Shared detail route (IDOR-checked in service)
router.get('/:id', getBookingById);

module.exports = router;
