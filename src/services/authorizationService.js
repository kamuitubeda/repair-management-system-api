const { pool } = require('../config/db');
const AppError = require('../utils/AppError');

/**
 * AuthorizationService - Verify Access
 * Mengembalikan hak akses user terhadap sebuah modul.
 * Melempar 404 bila user tidak ditemukan.
 */
async function verifyAccess(userId, moduleCode) {
  const [users] = await pool.query(
    `SELECT u.id, u.is_active, r.id AS roleId, r.code AS role
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [userId],
  );
  const user = users[0];
  if (!user) throw AppError.notFound('Pengguna tidak ditemukan.');

  const [rows] = await pool.query(
    `SELECT ar.can_view, ar.can_create, ar.can_update, ar.can_delete
       FROM access_rights ar JOIN modules m ON m.id = ar.module_id
      WHERE ar.role_id = ? AND m.code = ?`,
    [user.roleId, moduleCode],
  );
  const ar = rows[0] || {};
  const active = Boolean(user.is_active);
  const permissions = {
    view: active && Boolean(ar.can_view),
    create: active && Boolean(ar.can_create),
    update: active && Boolean(ar.can_update),
    delete: active && Boolean(ar.can_delete),
  };

  return { userId: user.id, module: moduleCode, role: user.role, allowed: permissions.view, permissions };
}

module.exports = { verifyAccess };
