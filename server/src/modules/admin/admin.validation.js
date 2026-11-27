const { z } = require('zod');

const reviewNoteSchema = z.object({
  note: z.string().min(3).max(500),
});

const optionalNoteSchema = z.object({
  note: z.string().max(500).optional(),
});

const resolveDepositSchema = z.object({
  settledAmount: z.number().nonnegative(),
  decision: z.string().min(5).max(1000),
});

const updateSettingsSchema = z.object({
  visitFeeAmount: z.number().positive().optional(),
  visitFeeRefundableOnOwnerCancel: z.boolean().optional(),
  maxCompareProperties: z.number().int().min(2).max(6).optional(),
  supportEmail: z.string().email().optional(),
  maintenanceMode: z.boolean().optional(),
});

module.exports = {
  reviewNoteSchema,
  optionalNoteSchema,
  resolveDepositSchema,
  updateSettingsSchema,
};
