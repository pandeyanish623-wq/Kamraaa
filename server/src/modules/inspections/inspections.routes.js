const { Router } = require('express');
const {
  createInspection,
  getInspectionsByBooking,
  acknowledgeInspection,
  uploadInspectionMedia,
} = require('./inspections.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { photoUpload } = require('../../middleware/upload.middleware');
const { Role } = require('../../constants/roles');
const { createInspectionSchema } = require('./inspections.validation');

const router = Router();

router.use(authenticate);

router.post('/', requireRole(Role.OWNER), validate(createInspectionSchema), createInspection);
router.get('/:bookingId', getInspectionsByBooking);
router.post('/:id/acknowledge', acknowledgeInspection);
router.post(
  '/:id/upload-media',
  requireRole(Role.OWNER),
  photoUpload.array('media', 10),
  uploadInspectionMedia,
);

module.exports = router;
