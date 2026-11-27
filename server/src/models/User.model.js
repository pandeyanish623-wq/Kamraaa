const mongoose = require('mongoose');
const { Role } = require('../constants/roles');

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    passwordHash: { type: String },
    role: { type: String, enum: Object.values(Role), required: true },
    isVerified: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    mobileVerifiedAt: { type: Date },
  },
  { timestamps: true },
);

UserSchema.index({ mobile: 1 });
UserSchema.index({ role: 1 });

const User = mongoose.model('User', UserSchema);

module.exports = { User };
