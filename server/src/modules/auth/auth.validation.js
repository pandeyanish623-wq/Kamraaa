const { z } = require('zod');

const sendOtpSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number'),
});

const verifyOtpSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
  role: z.enum(['student', 'owner']),
  email: z.string().email().optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

module.exports = {
  sendOtpSchema,
  verifyOtpSchema,
  registerSchema,
  refreshSchema,
  adminLoginSchema,
};
