const { Router } = require('express');
const {
  getMyProfile,
  updateMyProfile,
  getSavedProperties,
  saveProperty,
  unsaveProperty,
  getNotifications,
  markNotificationRead,
} = require('./users.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { Role } = require('../../constants/roles');
const { updateProfileSchema } = require('./users.validation');

const router = Router();

router.use(authenticate);

router.get('/me', getMyProfile);
router.patch('/me', validate(updateProfileSchema), updateMyProfile);

router.get('/me/saved-properties', requireRole(Role.STUDENT), getSavedProperties);
router.post('/me/saved-properties/:propertyId', requireRole(Role.STUDENT), saveProperty);
router.delete('/me/saved-properties/:propertyId', requireRole(Role.STUDENT), unsaveProperty);

router.get('/me/notifications', getNotifications);
router.patch('/me/notifications/:id/read', markNotificationRead);

module.exports = router;
