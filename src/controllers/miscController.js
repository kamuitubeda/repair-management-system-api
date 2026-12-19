const repairReportService = require('../services/repairReportService');
const codeGeneratorService = require('../services/codeGeneratorService');
const authorizationService = require('../services/authorizationService');
const lookupService = require('../services/lookupService');
const AppError = require('../utils/AppError');
const { asyncHandler, ok, parseId } = require('../utils/http');

// 11. GET /repair-reports?slaId=
exports.reportsBySla = asyncHandler(async (req, res) => {
  const slaId = parseId(req.query.slaId);
  if (!slaId) throw AppError.unprocessable('Parameter slaId wajib diisi.', { slaId: 'slaId tidak valid.' });
  ok(res, await repairReportService.getBySla(slaId));
});

// 12. POST /codes
exports.generateCode = asyncHandler(async (req, res) => {
  ok(res, await codeGeneratorService.generate(req.body?.entity || req.body?.prefix));
});

// 13. GET /access-rights/:userId?module=sla
exports.verifyAccess = asyncHandler(async (req, res) => {
  const userId = parseId(req.params.userId);
  if (!userId) throw AppError.notFound('Pengguna tidak ditemukan.');
  // Hanya boleh mengecek diri sendiri, kecuali Pimpinan.
  if (userId !== req.user.id && req.user.role !== 'PIMPINAN') throw AppError.forbidden();

  const access = await authorizationService.verifyAccess(userId, String(req.query.module || 'sla'));
  res.status(access.allowed ? 200 : 403).json({
    success: access.allowed,
    message: access.allowed ? 'Akses diizinkan' : 'Akses ditolak',
    data: access,
  });
});

// Data master untuk form
exports.slaOptions = asyncHandler(async (_req, res) => ok(res, await lookupService.getSlaOptions()));
