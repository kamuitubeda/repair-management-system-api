const validateSlaService = require('../services/validateSlaService');
const { asyncHandler, parseId } = require('../utils/http');

// 4. POST /sla-validation  -> 200 valid | 422 tidak valid
exports.validate = asyncHandler(async (req, res) => {
  const slaId = parseId(req.body?.slaId) || 0;
  const { valid, errors } = await validateSlaService.validate(req.body || {}, { slaId });
  res.status(valid ? 200 : 422).json({
    success: valid,
    message: valid ? 'Data SLA valid' : 'Data SLA tidak valid',
    data: { valid, errors },
  });
});
