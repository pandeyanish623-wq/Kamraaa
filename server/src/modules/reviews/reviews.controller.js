const {
  createReviewService,
  getPropertyReviewsService,
  hideReviewService,
} = require('./reviews.service');
const { sendSuccess } = require('../../utils/apiResponse.util');

const createReview = async (req, res, next) => {
  try {
    const review = await createReviewService(req.user._id, req.body);
    sendSuccess(res, review, 201);
  } catch (err) {
    next(err);
  }
};

const getPropertyReviews = async (req, res, next) => {
  try {
    const { items, meta } = await getPropertyReviewsService(req.params.propertyId, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const hideReview = async (req, res, next) => {
  try {
    const review = await hideReviewService(req.user._id, req.params.id, req);
    sendSuccess(res, review);
  } catch (err) {
    next(err);
  }
};

module.exports = { createReview, getPropertyReviews, hideReview };
