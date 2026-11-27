const mongoose = require('mongoose');
const { TicketStatus, TicketCategory } = require('../constants/status');

const SupportTicketSchema = new mongoose.Schema(
  {
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, enum: Object.values(TicketCategory), required: true },
    description: { type: String, required: true },
    evidencePublicIds: [String],   // Cloudinary public_ids
    status: {
      type: String,
      enum: Object.values(TicketStatus),
      default: TicketStatus.OPEN,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    responses: [
      {
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        message: { type: String, required: true },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

SupportTicketSchema.index({ raisedBy: 1 });
SupportTicketSchema.index({ status: 1 });

const SupportTicket = mongoose.model('SupportTicket', SupportTicketSchema);

module.exports = { SupportTicket };
