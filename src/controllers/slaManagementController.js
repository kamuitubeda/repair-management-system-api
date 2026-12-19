const manageSlaService = require('../services/manageSlaService');
const AppError = require('../utils/AppError');
const { asyncHandler, ok, parseId } = require('../utils/http');

const idParam = (req) => {
  const id = parseId(req.params.slaId);
  if (!id) throw AppError.notFound('SLA tidak ditemukan.');
  return id;
};

// 1. POST /sla-management-process
exports.add = asyncHandler(async (req, res) => {
  const result = await manageSlaService.add(req.body || {}, req.user);
  ok(res, result, 'Data SLA berhasil disimpan', 201);
});

// 2. PUT /sla-management-process/:slaId
exports.update = asyncHandler(async (req, res) => {
  ok(res, await manageSlaService.update(idParam(req), req.body || {}, req.user), 'Data SLA berhasil diperbarui');
});

// 3. DELETE /sla-management-process/:slaId
exports.remove = asyncHandler(async (req, res) => {
  ok(res, await manageSlaService.remove(idParam(req), req.user), 'Data SLA berhasil dihapus');
});
