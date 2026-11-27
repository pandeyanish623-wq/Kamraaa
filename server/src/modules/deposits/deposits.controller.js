const {
  listMyDepositsService,
  getDepositByIdService,
  proposeDeductionService,
  acceptDeductionService,
  disputeDepositService,
} = require('./deposits.service');
const { sendSuccess } = require('../../utils/apiResponse.util');

const listMyDeposits = async (req, res, next) => {
  try {
    const { items, meta } = await listMyDepositsService(req.user, req.query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
};

const getDepositById = async (req, res, next) => {
  try {
    const deposit = await getDepositByIdService(req.params.id, req.user);
    sendSuccess(res, deposit);
  } catch (err) {
    next(err);
  }
};

const proposeDeduction = async (req, res, next) => {
  try {
    const deposit = await proposeDeductionService(
      req.user._id,
      req.params.id,
      req.body.deductions,
      req.files,
    );
    sendSuccess(res, deposit);
  } catch (err) {
    next(err);
  }
};

const acceptDeduction = async (req, res, next) => {
  try {
    const deposit = await acceptDeductionService(req.user._id, req.params.id);
    sendSuccess(res, deposit);
  } catch (err) {
    next(err);
  }
};

const disputeDeposit = async (req, res, next) => {
  try {
    const deposit = await disputeDepositService(req.user._id, req.params.id, req.body.reason);
    sendSuccess(res, deposit);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listMyDeposits,
  getDepositById,
  proposeDeduction,
  acceptDeduction,
  disputeDeposit,
};
