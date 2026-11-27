const { Router } = require('express');
const {
  listMyDeposits,
  getDepositById,
  proposeDeduction,
  acceptDeduction,
  disputeDeposit,
} = require('./deposits.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { documentUpload } = require('../../middleware/upload.middleware');
const { Role } = require('../../constants/roles');
const { proposeDeductionSchema, disputeDepositSchema } = require('./deposits.validation');

const router = Router();

router.use(authenticate);

// Owner routes
router.post(
  '/owner/:id/propose-deduction',
  requireRole(Role.OWNER),
  documentUpload.array('evidence', 10),
  validate(proposeDeductionSchema),
  proposeDeduction,
);

// Student routes
router.post('/:id/accept-deduction', requireRole(Role.STUDENT), acceptDeduction);
router.post('/:id/dispute', requireRole(Role.STUDENT), validate(disputeDepositSchema), disputeDeposit);

// Shared routes (IDOR-checked in service)
router.get('/', listMyDeposits);
router.get('/:id', getDepositById);

module.exports = router;
