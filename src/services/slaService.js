const { pool } = require('../config/db');
const AppError = require('../utils/AppError');

const SELECT_SLA = `
  SELECT s.id, s.code,
         s.category_id AS categoryId, c.name AS categoryName,
         s.priority_id AS priorityId, p.name AS priorityName, p.level AS priorityLevel,
         s.response_target_hours AS responseTargetHours,
         s.resolution_target_hours AS resolutionTargetHours,
         s.description,
         s.created_at AS createdAt, s.updated_at AS updatedAt,
         cu.name AS createdByName, uu.name AS updatedByName,
         (SELECT COUNT(*) FROM repair_reports rr WHERE rr.sla_id = s.id) AS reportCount
    FROM slas s
    JOIN categories c ON c.id = s.category_id
    JOIN priorities p ON p.id = s.priority_id
    LEFT JOIN users cu ON cu.id = s.created_by
    LEFT JOIN users uu ON uu.id = s.updated_by`;

/** SLAService - Get SLA List (keyword, kategori, prioritas, page) */
async function list({ keyword, categoryId, priorityId, page = 1, limit = 10 } = {}) {
  const where = [];
  const params = {};
  if (keyword) {
    where.push('(s.code LIKE :kw OR s.description LIKE :kw OR c.name LIKE :kw OR p.name LIKE :kw)');
    params.kw = `%${keyword}%`;
  }
  if (categoryId) { where.push('s.category_id = :categoryId'); params.categoryId = Number(categoryId); }
  if (priorityId) { where.push('s.priority_id = :priorityId'); params.priorityId = Number(priorityId); }

  const pageNum = Math.max(1, Number(page) || 1);
  const size = Math.min(100, Math.max(1, Number(limit) || 10));
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM slas s
       JOIN categories c ON c.id = s.category_id
       JOIN priorities p ON p.id = s.priority_id ${whereSql}`,
    params,
  );
  const [items] = await pool.query(
    `${SELECT_SLA} ${whereSql} ORDER BY s.code ASC LIMIT ${size} OFFSET ${(pageNum - 1) * size}`,
    params,
  );
  return { items, meta: { page: pageNum, limit: size, total, totalPages: Math.max(1, Math.ceil(total / size)) } };
}

/** SLAService - Get SLA Detail (404 bila tidak ada) */
async function getById(id) {
  const [rows] = await pool.query(`${SELECT_SLA} WHERE s.id = ?`, [id]);
  if (!rows[0]) throw AppError.notFound('SLA tidak ditemukan.');
  return rows[0];
}

/** SLAService - Check SLA Code */
async function codeExists(code) {
  const [rows] = await pool.query('SELECT id FROM slas WHERE code = ? LIMIT 1', [code]);
  return rows.length > 0;
}

/** Mencari SLA lain dengan kombinasi kategori + prioritas yang sama. */
async function findByCategoryPriority(categoryId, priorityId, excludeId = 0) {
  const [rows] = await pool.query(
    'SELECT id, code FROM slas WHERE category_id = ? AND priority_id = ? AND id <> ? LIMIT 1',
    [categoryId, priorityId, excludeId],
  );
  return rows[0] || null;
}

function mapDuplicate(err) {
  if (err.code !== 'ER_DUP_ENTRY') return err;
  if (String(err.message).includes('uq_sla_category_priority')) {
    return AppError.conflict('Kombinasi kategori dan prioritas sudah memiliki SLA.');
  }
  return AppError.conflict('Kode SLA sudah digunakan.');
}

/** SLAService - Add SLA (data harus sudah tervalidasi) */
async function create(data, userId) {
  try {
    const [result] = await pool.query(
      `INSERT INTO slas (code, category_id, priority_id, response_target_hours,
                         resolution_target_hours, description, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.code, data.categoryId, data.priorityId, data.responseTargetHours,
        data.resolutionTargetHours, data.description || null, userId, userId],
    );
    return getById(result.insertId);
  } catch (err) {
    throw mapDuplicate(err);
  }
}

/** SLAService - Update SLA (data harus sudah tervalidasi) */
async function update(id, data, userId) {
  await getById(id); // 404
  try {
    await pool.query(
      `UPDATE slas SET category_id = ?, priority_id = ?, response_target_hours = ?,
                       resolution_target_hours = ?, description = ?, updated_by = ?
        WHERE id = ?`,
      [data.categoryId, data.priorityId, data.responseTargetHours,
        data.resolutionTargetHours, data.description || null, userId, id],
    );
  } catch (err) {
    throw mapDuplicate(err);
  }
  return getById(id);
}

/** SLAService - Delete SLA */
async function remove(id) {
  const sla = await getById(id); // 404
  try {
    await pool.query('DELETE FROM slas WHERE id = ?', [id]);
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      throw AppError.conflict('SLA masih memiliki relasi dengan data lain.');
    }
    throw err;
  }
  return { id: sla.id, code: sla.code, deleted: true };
}

module.exports = { list, getById, codeExists, findByCategoryPriority, create, update, remove };
