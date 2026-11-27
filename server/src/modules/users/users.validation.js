const { z } = require('zod');

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  email: z.string().email().optional(),
  college: z.string().max(150).optional(),
  city: z.string().max(80).optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
});

module.exports = { updateProfileSchema };
