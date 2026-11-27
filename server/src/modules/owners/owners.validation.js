const { z } = require('zod');

const applyOwnerSchema = z.object({
  businessName: z.string().min(2).max(120).optional(),
});

const updateOwnerProfileSchema = z.object({
  businessName: z.string().min(2).max(120).optional(),
});

module.exports = { applyOwnerSchema, updateOwnerProfileSchema };
