const mongoose = require('mongoose');

const StudentProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    college: { type: String, trim: true },
    city: { type: String, trim: true },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    savedProperties: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
  },
  { timestamps: true },
);

const StudentProfile = mongoose.model('StudentProfile', StudentProfileSchema);

module.exports = { StudentProfile };
