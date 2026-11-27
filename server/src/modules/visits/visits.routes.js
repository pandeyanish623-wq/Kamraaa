const { Router } = require('express');
const {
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
} = require('./visits.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { Role } = require('../../constants/roles');
const {
  createVisitSchema,
  payVisitSchema,
  cancelVisitSchema,
  rescheduleVisitSchema,
} = require('./visits.validation');

const router = Router();

router.use(authenticate);

// Owner routes (must be before /:id)
router.get('/owner/requests', requireRole(Role.OWNER), listOwnerVisits);
router.post('/owner/:id/confirm', requireRole(Role.OWNER), confirmVisit);
router.post('/owner/:id/reject', requireRole(Role.OWNER), validate(cancelVisitSchema), rejectVisit);
router.post('/owner/:id/complete', requireRole(Role.OWNER), completeVisit);

// Student routes
router.post('/', requireRole(Role.STUDENT), validate(createVisitSchema), createVisitRequest);
router.get('/', requireRole(Role.STUDENT), listMyVisits);
router.post('/:id/pay', requireRole(Role.STUDENT), validate(payVisitSchema), payVisit);
router.post('/:id/cancel', requireRole(Role.STUDENT), validate(cancelVisitSchema), cancelVisit);
router.post('/:id/reschedule', requireRole(Role.STUDENT), validate(rescheduleVisitSchema), rescheduleVisit);

// Shared detail route (IDOR-checked in service)
router.get('/:id', getVisitById);

module.exports = router;
