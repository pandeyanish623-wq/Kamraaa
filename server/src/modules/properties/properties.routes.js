const { Router } = require('express');
const {
  createProperty,
  updateProperty,
  deleteProperty,
  uploadPropertyPhotos,
  deletePropertyPhoto,
  publishProperty,
  getOwnerListings,
  searchProperties,
  getPropertyById,
  compareProperties,
} = require('./properties.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { photoUpload } = require('../../middleware/upload.middleware');
const { verifyAccessToken } = require('../../utils/jwt.util');
const { Role } = require('../../constants/roles');
const visitSlotRoutes = require('../visits/visitSlots.routes');
const {
  createPropertySchema,
  updatePropertySchema,
  searchPropertiesSchema,
  comparePropertiesSchema,
} = require('./properties.validation');

const router = Router();

// Attach req.user if Bearer token is present, without failing public requests
const optionalAuth = (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      req.user = { ...verifyAccessToken(authHeader.split(' ')[1]), isSuspended: false };
    } catch {
      // Ignore invalid token on public route
    }
  }
  next();
};

// Public routes
router.get('/', validate(searchPropertiesSchema, 'query'), searchProperties);
router.get('/compare', validate(comparePropertiesSchema, 'query'), compareProperties);

// Visit slots nested under a property
router.use('/:propertyId/slots', visitSlotRoutes);

// Owner-specific listing route (must be before /:id)
router.get('/owner/my-listings', authenticate, requireRole(Role.OWNER), getOwnerListings);

// Public property detail (optional auth lets owner/admin preview unpublished listings)
router.get('/:id', optionalAuth, getPropertyById);

// Owner mutations
router.post('/', authenticate, requireRole(Role.OWNER), validate(createPropertySchema), createProperty);
router.patch('/:id', authenticate, requireRole(Role.OWNER), validate(updatePropertySchema), updateProperty);
router.delete('/:id', authenticate, requireRole(Role.OWNER), deleteProperty);

router.post(
  '/:id/photos',
  authenticate,
  requireRole(Role.OWNER),
  photoUpload.array('photos', 10),
  uploadPropertyPhotos,
);
router.delete('/:id/photos/:photoKey', authenticate, requireRole(Role.OWNER), deletePropertyPhoto);
router.post('/:id/publish', authenticate, requireRole(Role.OWNER), publishProperty);

module.exports = router;
