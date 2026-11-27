const { Router } = require('express');
const {
  getPropertySlots,
  createSlot,
  updateSlot,
  deleteSlot,
} = require('./visits.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { Role } = require('../../constants/roles');
const { createSlotSchema, updateSlotSchema } = require('./visits.validation');

const router = Router({ mergeParams: true });

router.get('/', getPropertySlots);
router.post('/', authenticate, requireRole(Role.OWNER), validate(createSlotSchema), createSlot);
router.patch('/:slotId', authenticate, requireRole(Role.OWNER), validate(updateSlotSchema), updateSlot);
router.delete('/:slotId', authenticate, requireRole(Role.OWNER), deleteSlot);

module.exports = router;
