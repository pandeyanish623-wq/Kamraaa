const { Deposit } = require('../../models/Deposit.model');
const { Notification } = require('../../models/Notification.model');
const { DepositStatus } = require('../../constants/status');
const { Role } = require('../../constants/roles');
const { AppError } = require('../../utils/appError.util');
const { ErrorCode } = require('../../constants/errorCodes');
const { uploadToCloudinary, getSignedUrl } = require('../../utils/cloudinary.util');
const { getPaginationOptions, getPaginationMeta } = require('../../utils/pagination.util');

const formatDeposit = (doc) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    proposedDeductions: (obj.proposedDeductions || []).map((d) => ({
      ...d,
      evidenceUrls: (d.evidencePublicIds || []).map((publicId) => ({
        publicId,
        url: getSignedUrl(publicId),
      })),
    })),
  };
};

const listMyDepositsService = async (requester, query) => {
  const options = getPaginationOptions(query);
  const filter =
    requester.role === Role.OWNER
      ? { ownerId: requester._id }
      : { studentId: requester._id };

  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Deposit.find(filter)
      .populate('bookingId', 'roomType checkInDate checkOutDate status')
      .sort({ createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit),
    Deposit.countDocuments(filter),
  ]);

  return {
    items: items.map(formatDeposit),
    meta: getPaginationMeta(total, options),
  };
};

const getDepositByIdService = async (depositId, requester) => {
  const deposit = await Deposit.findById(depositId)
    .populate('bookingId', 'roomType checkInDate checkOutDate status propertyId')
    .populate('studentId', 'name mobile')
    .populate('ownerId', 'name mobile');

  if (!deposit) throw new AppError('Deposit record not found', 404, ErrorCode.NOT_FOUND);

  const studentIdStr = String(deposit.studentId._id || deposit.studentId);
  const ownerIdStr = String(deposit.ownerId._id || deposit.ownerId);
  const isStudent = studentIdStr === String(requester._id);
  const isOwner = ownerIdStr === String(requester._id);
  const isAdmin = requester.role === Role.ADMIN;

  if (!isStudent && !isOwner && !isAdmin) {
    throw new AppError('Not authorized to view this deposit', 403, ErrorCode.AUTH_FORBIDDEN);
  }

  return formatDeposit(deposit);
};

const proposeDeductionService = async (ownerId, depositId, deductions, files) => {
  const deposit = await Deposit.findOne({ _id: depositId, ownerId });
  if (!deposit) throw new AppError('Deposit record not found', 404, ErrorCode.NOT_FOUND);

  if (![DepositStatus.HELD, DepositStatus.DISPUTED].includes(deposit.status)) {
    throw new AppError(
      `Cannot propose deductions when deposit is in "${deposit.status}" status`,
      400,
      ErrorCode.VALIDATION_ERROR,
    );
  }

  const totalDeduction = deductions.reduce((sum, d) => sum + d.amount, 0);
  if (totalDeduction > deposit.amount) {
    throw new AppError(
      `Total proposed deductions (₹${totalDeduction}) cannot exceed deposit amount (₹${deposit.amount})`,
      422,
      ErrorCode.VALIDATION_ERROR,
    );
  }

  let uploadedEvidenceIds = [];
  if (files && files.length > 0) {
    const uploaded = await Promise.all(
      files.map((file) =>
        uploadToCloudinary(file.buffer, `accommodation/private/deposits/${depositId}/evidence`, true),
      ),
    );
    uploadedEvidenceIds = uploaded.map((u) => u.publicId);
  }

  deposit.proposedDeductions = deductions.map((d) => ({
    reason: d.reason,
    amount: d.amount,
    evidencePublicIds: uploadedEvidenceIds,
  }));
  deposit.status = DepositStatus.SETTLEMENT_PROPOSED;
  deposit.studentResponse = undefined;
  await deposit.save();

  await Notification.create({
    userId: deposit.studentId,
    type: 'DEPOSIT_SETTLEMENT_PROPOSED',
    title: 'Deposit Settlement Proposed',
    body: `Owner proposed ₹${totalDeduction} in deductions out of ₹${deposit.amount}. Please review and accept or dispute.`,
    relatedEntity: { type: 'Deposit', id: deposit._id },
  });

  return formatDeposit(deposit);
};

const acceptDeductionService = async (studentId, depositId) => {
  const deposit = await Deposit.findOne({ _id: depositId, studentId });
  if (!deposit) throw new AppError('Deposit record not found', 404, ErrorCode.NOT_FOUND);

  if (deposit.status !== DepositStatus.SETTLEMENT_PROPOSED) {
    throw new AppError('No pending settlement proposal to accept', 400, ErrorCode.VALIDATION_ERROR);
  }

  const totalDeduction = (deposit.proposedDeductions || []).reduce((sum, d) => sum + d.amount, 0);
  deposit.studentResponse = 'accepted';
  deposit.status = DepositStatus.SETTLED;
  deposit.settledAmount = Math.max(0, deposit.amount - totalDeduction);
  deposit.settledAt = new Date();
  await deposit.save();

  await Notification.create({
    userId: deposit.ownerId,
    type: 'DEPOSIT_SETTLED',
    title: 'Deposit Settlement Accepted',
    body: `Student accepted the deposit settlement. Refundable amount: ₹${deposit.settledAmount}.`,
    relatedEntity: { type: 'Deposit', id: deposit._id },
  });

  return formatDeposit(deposit);
};

const disputeDepositService = async (studentId, depositId, reason) => {
  const deposit = await Deposit.findOne({ _id: depositId, studentId });
  if (!deposit) throw new AppError('Deposit record not found', 404, ErrorCode.NOT_FOUND);

  if (deposit.status !== DepositStatus.SETTLEMENT_PROPOSED) {
    throw new AppError('Only a proposed settlement can be disputed', 400, ErrorCode.VALIDATION_ERROR);
  }

  deposit.studentResponse = 'disputed';
  deposit.disputeReason = reason;
  deposit.status = DepositStatus.DISPUTED;
  await deposit.save();

  await Notification.create({
    userId: deposit.ownerId,
    type: 'DEPOSIT_DISPUTED',
    title: 'Deposit Settlement Disputed',
    body: `Student disputed the proposed deductions: "${reason}". Admin review requested.`,
    relatedEntity: { type: 'Deposit', id: deposit._id },
  });

  return formatDeposit(deposit);
};

module.exports = {
  listMyDepositsService,
  getDepositByIdService,
  proposeDeductionService,
  acceptDeductionService,
  disputeDepositService,
  formatDeposit,
};
