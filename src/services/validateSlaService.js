const { pool } = require('../config/db');
const slaService = require('./slaService');

const MAX_HOURS = 8760; // 1 tahun

const toInt = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));

/** Normalisasi input dari klien menjadi bentuk standar. */
function normalize(input = {}) {
  return {
    code: input.code ? String(input.code).trim().toUpperCase() : undefined,
    categoryId: toInt(input.categoryId),
    priorityId: toInt(input.priorityId),
    responseTargetHours: toInt(input.responseTargetHours),
    resolutionTargetHours: toInt(input.resolutionTargetHours),
    description: input.description ? String(input.description).trim() : '',
  };
}

/**
 * ValidateSLAService - Validate SLA
 * @returns {{ valid: boolean, errors: Record<string,string>, data: object }}
 */
async function validate(input, { slaId = 0 } = {}) {
  const data = normalize(input);
  const errors = {};

  if (!Number.isInteger(data.categoryId) || data.categoryId <= 0) {
    errors.categoryId = 'Kategori wajib dipilih.';
  } else {
    const [rows] = await pool.query('SELECT id FROM categories WHERE id = ?', [data.categoryId]);
    if (!rows.length) errors.categoryId = 'Kategori tidak ditemukan.';
  }

  if (!Number.isInteger(data.priorityId) || data.priorityId <= 0) {
    errors.priorityId = 'Prioritas wajib dipilih.';
  } else {
    const [rows] = await pool.query('SELECT id FROM priorities WHERE id = ?', [data.priorityId]);
    if (!rows.length) errors.priorityId = 'Prioritas tidak ditemukan.';
  }

  if (!Number.isInteger(data.responseTargetHours) || data.responseTargetHours < 1 || data.responseTargetHours > MAX_HOURS) {
    errors.responseTargetHours = `Target respons harus bilangan bulat 1-${MAX_HOURS} jam.`;
  }
  if (!Number.isInteger(data.resolutionTargetHours) || data.resolutionTargetHours < 1 || data.resolutionTargetHours > MAX_HOURS) {
    errors.resolutionTargetHours = `Target penyelesaian harus bilangan bulat 1-${MAX_HOURS} jam.`;
  } else if (!errors.responseTargetHours && data.resolutionTargetHours < data.responseTargetHours) {
    errors.resolutionTargetHours = 'Target penyelesaian tidak boleh lebih kecil dari target respons.';
  }

  if (data.description.length > 1000) errors.description = 'Keterangan maksimal 1000 karakter.';

  if (data.code !== undefined && !/^SLA-\d{4,}$/.test(data.code)) {
    errors.code = 'Format kode SLA tidak valid (contoh: SLA-0001).';
  }

  if (!errors.categoryId && !errors.priorityId) {
    const dup = await slaService.findByCategoryPriority(data.categoryId, data.priorityId, slaId);
    if (dup) errors.priorityId = `Kombinasi kategori & prioritas ini sudah diatur pada ${dup.code}.`;
  }

  return { valid: Object.keys(errors).length === 0, errors, data };
}

module.exports = { validate, normalize };
