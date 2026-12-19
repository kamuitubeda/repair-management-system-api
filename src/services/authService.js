const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');

async function findUserById(id) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.is_active, r.code AS role, r.name AS roleName
       FROM users u JOIN roles r ON r.id = u.role_id
      WHERE u.id = ?`,
    [id],
  );
  return rows[0] || null;
}

async function login(email, password) {
  const errors = {};
  if (!email) errors.email = 'Email wajib diisi.';
  if (!password) errors.password = 'Password wajib diisi.';
  if (Object.keys(errors).length) throw AppError.unprocessable('Data login tidak lengkap.', errors);

  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.password_hash, u.is_active, r.code AS role, r.name AS roleName
       FROM users u JOIN roles r ON r.id = u.role_id
      WHERE u.email = ?`,
    [String(email).trim().toLowerCase()],
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
    throw AppError.unauthorized('Email atau password salah.');
  }
  if (!user.is_active) throw AppError.forbidden('Akun Anda dinonaktifkan.');

  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

  const token = jwt.sign({ sub: user.id, role: user.role, name: user.name }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, roleName: user.roleName },
  };
}

module.exports = { login, findUserById };
