const cloudinary = require('../config/cloudinary');
const { AppError } = require('./appError.util');
const { ErrorCode } = require('../constants/errorCodes');

const uploadToCloudinary = (buffer, folder, isPrivate = false) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        type: isPrivate ? 'authenticated' : 'upload',
        resource_type: 'auto',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
      },
      (error, result) => {
        if (error || !result) {
          reject(new AppError('File upload failed', 500, ErrorCode.FILE_UPLOAD_FAILED));
          return;
        }
        resolve({
          publicId: result.public_id,
          secureUrl: result.secure_url,
          format: result.format,
          bytes: result.bytes,
        });
      },
    );
    uploadStream.end(buffer);
  });
};

const deleteFromCloudinary = async (publicId) => {
  await cloudinary.uploader.destroy(publicId);
};

const getSignedUrl = (publicId, expiresInSeconds = 900) => {
  return cloudinary.url(publicId, {
    type: 'authenticated',
    sign_url: true,
    expires_at: Math.floor(Date.now() / 1000) + expiresInSeconds,
  });
};

module.exports = { uploadToCloudinary, deleteFromCloudinary, getSignedUrl };
