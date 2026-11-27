const { z } = require('zod');

const deductionItemSchema = z.object({
  reason: z.string().min(3).max(300),
  amount: z.number().nonnegative(),
});

const proposeDeductionSchema = z.object({
  deductions: z.preprocess((val) => {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return val;
      }
    }
    return val;
  }, z.array(deductionItemSchema)),
});

const disputeDepositSchema = z.object({
  reason: z.string().min(5).max(1000),
});

module.exports = { proposeDeductionSchema, disputeDepositSchema };
