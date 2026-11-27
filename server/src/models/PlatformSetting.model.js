const mongoose = require('mongoose');

const PlatformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    visitFeeAmount: { type: Number, default: 9 },
    visitFeeRefundableOnOwnerCancel: { type: Boolean, default: true },
    maxCompareProperties: { type: Number, default: 4 },
    supportEmail: { type: String, default: 'support@platform.com' },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const PlatformSetting = mongoose.model('PlatformSetting', PlatformSettingSchema);

module.exports = { PlatformSetting };
