const { z } = require('zod');
const { InspectionType } = require('../../constants/status');

const checklistItemSchema = z.object({
  item: z.string().min(1).max(120),
  condition: z.string().min(1).max(60),
  notes: z.string().max(500).optional(),
});

const createInspectionSchema = z.object({
  bookingId: z.string().min(1),
  type: z.enum(Object.values(InspectionType)),
  checklist: z.array(checklistItemSchema).min(1, 'At least one checklist item is required'),
  conductedAt: z.coerce.date().optional(),
});

module.exports = { createInspectionSchema };
