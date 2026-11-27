const { z } = require('zod');

const createBookingSchema = z.object({
  propertyId: z.string().min(1),
  roomType: z.string().min(1).max(60),
  checkInDate: z.coerce.date().optional(),
});

const rejectBookingSchema = z.object({
  reason: z.string().min(3).max(500).optional(),
});

module.exports = { createBookingSchema, rejectBookingSchema };
