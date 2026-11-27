const { z } = require('zod');
const { TicketCategory, TicketStatus } = require('../../constants/status');

const createTicketSchema = z.object({
  category: z.enum(Object.values(TicketCategory)),
  description: z.string().min(10).max(2000),
});

const respondTicketSchema = z.object({
  message: z.string().min(2).max(2000),
});

const updateTicketStatusSchema = z.object({
  status: z.enum(Object.values(TicketStatus)),
});

module.exports = {
  createTicketSchema,
  respondTicketSchema,
  updateTicketStatusSchema,
};
