const slaService = require('../services/slaService');
const validateSlaService = require('../services/validateSlaService');
const AppError = require('../utils/AppError');
const { asyncHandler, ok, parseId } = require('../utils/http');

const idParam = (req) => {
  const id = parseId(req.params.slaId);
  if (!id) throw AppError.notFound('SLA tidak ditemukan.');
  return id;
};

// 5. GET /slas
exports.list = asyncHandler(async (req, res) => {
  const { keyword, categoryId, priorityId, page, limit } = req.query;
  const { items, meta } = await slaService.list({ keyword, categoryId, priorityId, page, limit });
  ok(res, items, 'Berhasil', 200, meta);
});

// 6. GET /slas/:slaId
exports.detail = asyncHandler(async (req, res) => ok(res, await slaService.getById(idParam(req))));

// 7. GET /slas/codes/:code
exports.checkCode = asyncHandler(async (req, res) => {
  const code = String(req.params.code).toUpperCase();
  ok(res, { code, exists: await slaService.codeExists(code) });
});

// 8. POST /slas  (kode SLA + data tervalidasi)
exports.create = asyncHandler(async (req, res) => {
  const { valid, errors, data } = await validateSlaService.validate(req.body || {});
  if (!data.code) errors.code = 'Kode SLA wajib diisi.';
  if (!valid || errors.code) throw AppError.unprocessable('Data SLA tidak valid.', errors);
  ok(res, await slaService.create(data, req.user.id), 'SLA dibuat', 201);
});

// 9. PUT /slas/:slaId
exports.update = asyncHandler(async (req, res) => {
  const id = idParam(req);
  const { valid, errors, data } = await validateSlaService.validate(req.body || {}, { slaId: id });
  if (!valid) throw AppError.unprocessable('Data SLA tidak valid.', errors);
  ok(res, await slaService.update(id, data, req.user.id), 'SLA diperbarui');
});

// 10. DELETE /slas/:slaId -> 204
exports.remove = asyncHandler(async (req, res) => {
  await slaService.remove(idParam(req));
  res.status(204).end();
});
