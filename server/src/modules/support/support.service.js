const { SupportTicket } = require('../../models/SupportTicket.model');
const { Notification } = require('../../models/Notification.model');
const { Role } = require('../../constants/roles');
const { TicketStatus } = require('../../constants/status');
const { AppError } = require('../../utils/appError.util');
const { ErrorCode } = require('../../constants/errorCodes');
const { uploadToCloudinary, getSignedUrl } = require('../../utils/cloudinary.util');
const { getPaginationOptions, getPaginationMeta } = require('../../utils/pagination.util');
const { recordAuditLog } = require('../../utils/audit.util');

const formatTicket = (doc) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    evidenceUrls: (obj.evidencePublicIds || []).map((publicId) => ({
      publicId,
      url: getSignedUrl(publicId),
    })),
  };
};

const createTicketService = async (userId, { category, description }, files) => {
  let evidencePublicIds = [];
  if (files && files.length > 0) {
    const uploaded = await Promise.all(
      files.map((file) =>
        uploadToCloudinary(file.buffer, `accommodation/private/support/${userId}`, true),
      ),
    );
    evidencePublicIds = uploaded.map((u) => u.publicId);
  }

  const ticket = await SupportTicket.create({
    raisedBy: userId,
    category,
    description,
    evidencePublicIds,
  });

  return formatTicket(ticket);
};

const listMyTicketsService = async (userId, query) => {
  const options = getPaginationOptions(query);
  const filter = { raisedBy: userId };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    SupportTicket.find(filter)
      .sort({ createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit),
    SupportTicket.countDocuments(filter),
  ]);

  return {
    items: items.map(formatTicket),
    meta: getPaginationMeta(total, options),
  };
};

const getTicketByIdService = async (ticketId, requester) => {
  const ticket = await SupportTicket.findById(ticketId)
    .populate('raisedBy', 'name mobile role')
    .populate('responses.by', 'name role');

  if (!ticket) throw new AppError('Support ticket not found', 404, ErrorCode.NOT_FOUND);

  const raisedByStr = String(ticket.raisedBy._id || ticket.raisedBy);
  if (raisedByStr !== String(requester._id) && requester.role !== Role.ADMIN) {
    throw new AppError('Not authorized to view this ticket', 403, ErrorCode.AUTH_FORBIDDEN);
  }

  return formatTicket(ticket);
};

const respondToTicketService = async (adminId, ticketId, message, req) => {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) throw new AppError('Support ticket not found', 404, ErrorCode.NOT_FOUND);

  ticket.responses.push({ by: adminId, message, at: new Date() });
  if (!ticket.assignedTo) ticket.assignedTo = adminId;
  if (ticket.status === TicketStatus.OPEN) ticket.status = TicketStatus.IN_PROGRESS;
  await ticket.save();

  await Promise.all([
    recordAuditLog({
      actorId: adminId,
      action: 'SUPPORT_TICKET_RESPONDED',
      targetType: 'SupportTicket',
      targetId: ticket._id,
      req,
    }),
    Notification.create({
      userId: ticket.raisedBy,
      type: 'SUPPORT_RESPONSE',
      title: 'Support Ticket Updated',
      body: 'An admin has responded to your support ticket.',
      relatedEntity: { type: 'SupportTicket', id: ticket._id },
    }),
  ]);

  return formatTicket(ticket);
};

const updateTicketStatusService = async (adminId, ticketId, status, req) => {
  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) throw new AppError('Support ticket not found', 404, ErrorCode.NOT_FOUND);

  ticket.status = status;
  await ticket.save();

  await Promise.all([
    recordAuditLog({
      actorId: adminId,
      action: 'SUPPORT_TICKET_STATUS_UPDATED',
      targetType: 'SupportTicket',
      targetId: ticket._id,
      metadata: { status },
      req,
    }),
    Notification.create({
      userId: ticket.raisedBy,
      type: 'SUPPORT_STATUS',
      title: `Ticket ${status.replace(/_/g, ' ')}`,
      body: `Your support ticket status is now: ${status}.`,
      relatedEntity: { type: 'SupportTicket', id: ticket._id },
    }),
  ]);

  return formatTicket(ticket);
};

module.exports = {
  createTicketService,
  listMyTicketsService,
  getTicketByIdService,
  respondToTicketService,
  updateTicketStatusService,
  formatTicket,
};
