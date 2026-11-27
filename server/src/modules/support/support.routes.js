const { Router } = require('express');
const {
  createTicket,
  listMyTickets,
  getTicketById,
  respondToTicket,
  updateTicketStatus,
} = require('./support.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { documentUpload } = require('../../middleware/upload.middleware');
const { Role } = require('../../constants/roles');
const {
  createTicketSchema,
  respondTicketSchema,
  updateTicketStatusSchema,
} = require('./support.validation');

const router = Router();

router.use(authenticate);

router.post(
  '/tickets',
  documentUpload.array('evidence', 5),
  validate(createTicketSchema),
  createTicket,
);
router.get('/tickets', listMyTickets);
router.get('/tickets/:id', getTicketById);

// Admin actions on tickets
router.post(
  '/tickets/:id/respond',
  requireRole(Role.ADMIN),
  validate(respondTicketSchema),
  respondToTicket,
);
router.patch(
  '/tickets/:id/status',
  requireRole(Role.ADMIN),
  validate(updateTicketStatusSchema),
  updateTicketStatus,
);

module.exports = router;
