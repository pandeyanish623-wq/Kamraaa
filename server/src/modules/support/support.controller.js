const {
  createTicketService,
  listMyTicketsService,
  getTicketByIdService,
  respondToTicketService,
  updateTicketStatusService,
} = require('./support.service');
const { sendSuccess } = require('../../utils/apiResponse.util');

const createTicket = async (req, res, next) => {
  try {
    const ticket = await createTicketService(req.user._id, req.body, req.files);
    sendSuccess(res, ticket, 201);
  } catch (err) {
    next(err);
  }
};

const listMyTickets = async (req, res, next) => {
  try {
    const { items, meta } = await listMyTicketsService(req.user._id, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const getTicketById = async (req, res, next) => {
  try {
    const ticket = await getTicketByIdService(req.params.id, req.user);
    sendSuccess(res, ticket);
  } catch (err) {
    next(err);
  }
};

const respondToTicket = async (req, res, next) => {
  try {
    const ticket = await respondToTicketService(
      req.user._id,
      req.params.id,
      req.body.message,
      req,
    );
    sendSuccess(res, ticket);
  } catch (err) {
    next(err);
  }
};

const updateTicketStatus = async (req, res, next) => {
  try {
    const ticket = await updateTicketStatusService(
      req.user._id,
      req.params.id,
      req.body.status,
      req,
    );
    sendSuccess(res, ticket);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTicket,
  listMyTickets,
  getTicketById,
  respondToTicket,
  updateTicketStatus,
};
