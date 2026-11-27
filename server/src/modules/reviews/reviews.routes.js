const { Router } = require('express');
const { createReview, getPropertyReviews, hideReview } = require('./reviews.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { Role } = require('../../constants/roles');
const { createReviewSchema } = require('./reviews.validation');

const router = Router();

router.get('/property/:propertyId', getPropertyReviews);

router.post('/', authenticate, requireRole(Role.STUDENT), validate(createReviewSchema), createReview);
router.delete('/:id', authenticate, requireRole(Role.ADMIN), hideReview);

module.exports = router;
