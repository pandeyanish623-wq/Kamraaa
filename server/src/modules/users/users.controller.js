const {
  getMyProfileService,
  updateMyProfileService,
  getSavedPropertiesService,
  savePropertyService,
  unsavePropertyService,
  getNotificationsService,
  markNotificationReadService,
} = require('./users.service');
const { sendSuccess } = require('../../utils/apiResponse.util');

const getMyProfile = async (req, res, next) => {
  try {
    const result = await getMyProfileService(req.user._id, req.user.role);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    const result = await updateMyProfileService(req.user._id, req.user.role, req.body);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
};

const getSavedProperties = async (req, res, next) => {
  try {
    const properties = await getSavedPropertiesService(req.user._id);
    sendSuccess(res, properties);
  } catch (err) {
    next(err);
  }
};

const saveProperty = async (req, res, next) => {
  try {
    const saved = await savePropertyService(req.user._id, req.params.propertyId);
    sendSuccess(res, { savedProperties: saved });
  } catch (err) {
    next(err);
  }
};

const unsaveProperty = async (req, res, next) => {
  try {
    const saved = await unsavePropertyService(req.user._id, req.params.propertyId);
    sendSuccess(res, { savedProperties: saved });
  } catch (err) {
    next(err);
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const { items, meta } = await getNotificationsService(req.user._id, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await markNotificationReadService(req.user._id, req.params.id);
    sendSuccess(res, notification);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getSavedProperties,
  saveProperty,
  unsaveProperty,
  getNotifications,
  markNotificationRead,
};
