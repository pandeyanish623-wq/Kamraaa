const { User } = require('../../models/User.model');
const { StudentProfile } = require('../../models/StudentProfile.model');
const { OwnerProfile } = require('../../models/OwnerProfile.model');
const { Property } = require('../../models/Property.model');
const { Notification } = require('../../models/Notification.model');
const { Role } = require('../../constants/roles');
const { AppError } = require('../../utils/appError.util');
const { ErrorCode } = require('../../constants/errorCodes');
const { getPaginationOptions, getPaginationMeta } = require('../../utils/pagination.util');

const getMyProfileService = async (userId, role) => {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) throw new AppError('User not found', 404, ErrorCode.NOT_FOUND);

  let profile = null;
  if (role === Role.STUDENT) {
    profile = await StudentProfile.findOne({ userId });
  } else if (role === Role.OWNER) {
    profile = await OwnerProfile.findOne({ userId });
  }

  return { user, profile };
};

const updateMyProfileService = async (userId, role, data) => {
  const userUpdates = {};
  if (data.name !== undefined) userUpdates.name = data.name;
  if (data.email !== undefined) userUpdates.email = data.email;

  const user = await User.findByIdAndUpdate(userId, userUpdates, { new: true }).select(
    '-passwordHash',
  );
  if (!user) throw new AppError('User not found', 404, ErrorCode.NOT_FOUND);

  let profile = null;
  if (role === Role.STUDENT) {
    const studentUpdates = {};
    if (data.college !== undefined) studentUpdates.college = data.college;
    if (data.city !== undefined) studentUpdates.city = data.city;
    if (data.gender !== undefined) studentUpdates.gender = data.gender;

    profile = await StudentProfile.findOneAndUpdate(
      { userId },
      { $set: studentUpdates },
      { new: true, upsert: true },
    );
  }

  return { user, profile };
};

const getSavedPropertiesService = async (userId) => {
  const profile = await StudentProfile.findOne({ userId }).populate({
    path: 'savedProperties',
    match: { isDeleted: false, isPublished: true },
  });
  if (!profile) return [];
  return profile.savedProperties;
};

const savePropertyService = async (userId, propertyId) => {
  const property = await Property.findOne({ _id: propertyId, isDeleted: false });
  if (!property) throw new AppError('Property not found', 404, ErrorCode.NOT_FOUND);

  const profile = await StudentProfile.findOneAndUpdate(
    { userId },
    { $addToSet: { savedProperties: propertyId } },
    { new: true, upsert: true },
  );
  return profile.savedProperties;
};

const unsavePropertyService = async (userId, propertyId) => {
  const profile = await StudentProfile.findOneAndUpdate(
    { userId },
    { $pull: { savedProperties: propertyId } },
    { new: true },
  );
  return profile ? profile.savedProperties : [];
};

const getNotificationsService = async (userId, query) => {
  const options = getPaginationOptions(query);
  const filter = { userId };
  const [items, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit),
    Notification.countDocuments(filter),
  ]);

  return { items, meta: getPaginationMeta(total, options) };
};

const markNotificationReadService = async (userId, notificationId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true },
  );
  if (!notification) {
    throw new AppError('Notification not found', 404, ErrorCode.NOT_FOUND);
  }
  return notification;
};

module.exports = {
  getMyProfileService,
  updateMyProfileService,
  getSavedPropertiesService,
  savePropertyService,
  unsavePropertyService,
  getNotificationsService,
  markNotificationReadService,
};
