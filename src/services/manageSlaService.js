/**
 * ManageSLAService - orkestrasi proses bisnis FR-26 (Mengelola Kebijakan SLA).
 * Menggabungkan AuthorizationService, CodeGeneratorService, ValidateSLAService,
 * SLAService dan RepairReportService sesuai flowchart.
 */
const authorizationService = require('./authorizationService');
const codeGeneratorService = require('./codeGeneratorService');
const validateSlaService = require('./validateSlaService');
const slaService = require('./slaService');
const repairReportService = require('./repairReportService');
const AppError = require('../utils/AppError');

const MODULE = 'sla';
const MAX_CODE_ATTEMPTS = 3;

async function ensureAccess(userId, action) {
  const access = await authorizationService.verifyAccess(userId, MODULE);
  if (!access.permissions[action]) throw AppError.forbidden();
  return access;
}

/** Generate kode unik; ulangi bila kode sudah digunakan (FR-26.1). */
async function resolveUniqueCode(preferredCode) {
  if (preferredCode && !(await slaService.codeExists(preferredCode))) return preferredCode;
  for (let i = 0; i < MAX_CODE_ATTEMPTS; i += 1) {
    const { code } = await codeGeneratorService.generate('SLA');
    if (!(await slaService.codeExists(code))) return code;
  }
  throw AppError.conflict('Gagal generate kode SLA unik. Silakan coba lagi.');
}

/** FR-26.1 Tambah SLA */
async function add(input, user) {
  await ensureAccess(user.id, 'create');

  const { valid, errors, data } = await validateSlaService.validate(input);
  if (!valid) throw AppError.unprocessable('Data SLA tidak valid.', errors);

  data.code = await resolveUniqueCode(data.code);
  const sla = await slaService.create(data, user.id);
  return { id: sla.id, code: sla.code, sla };
}

/** FR-26.3 Ubah SLA */
async function update(slaId, input, user) {
  await ensureAccess(user.id, 'update');
  const current = await slaService.getById(slaId); // 404

  // Data yang tidak dikirim memakai nilai lama (partial update).
  const merged = {
    categoryId: current.categoryId,
    priorityId: current.priorityId,
    responseTargetHours: current.responseTargetHours,
    resolutionTargetHours: current.resolutionTargetHours,
    description: current.description,
    ...input,
  };
  delete merged.code; // kode SLA tidak boleh diubah

  const { valid, errors, data } = await validateSlaService.validate(merged, { slaId });
  if (!valid) throw AppError.unprocessable('Data SLA tidak valid.', errors);

  return slaService.update(slaId, data, user.id);
}

/** FR-26.4 Hapus SLA (ditolak bila masih memiliki relasi) */
async function remove(slaId, user) {
  await ensureAccess(user.id, 'delete');
  const sla = await slaService.getById(slaId); // 404

  const relations = await repairReportService.getBySla(slaId);
  if (relations.total > 0) {
    throw AppError.conflict(
      `SLA ${sla.code} tidak dapat dihapus karena masih digunakan oleh ${relations.total} laporan kerusakan.`,
      { relations: { repairReports: relations.total } },
    );
  }
  return slaService.remove(slaId);
}

module.exports = { add, update, remove };
