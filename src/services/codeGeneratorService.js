const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');

const ALLOWED_PREFIXES = ['SLA', 'RPT', 'AST'];

/**
 * CodeGeneratorService - Generate Code
 * Menghasilkan kode berurutan per prefix, mis. SLA-0005.
 * Memakai SELECT ... FOR UPDATE supaya aman dari race condition.
 */
async function generate(entity) {
  const prefix = String(entity || '').trim().toUpperCase();
  if (!ALLOWED_PREFIXES.includes(prefix)) {
    throw AppError.unprocessable('Entity tidak dikenali.', { entity: `Gunakan salah satu: ${ALLOWED_PREFIXES.join(', ')}` });
  }

  return withTransaction(async (conn) => {
    await conn.query('INSERT IGNORE INTO code_sequences (prefix, last_number) VALUES (?, 0)', [prefix]);
    const [rows] = await conn.query(
      'SELECT last_number, pad_length FROM code_sequences WHERE prefix = ? FOR UPDATE',
      [prefix],
    );
    const next = rows[0].last_number + 1;
    await conn.query('UPDATE code_sequences SET last_number = ? WHERE prefix = ?', [next, prefix]);
    return { entity: prefix, code: `${prefix}-${String(next).padStart(rows[0].pad_length, '0')}` };
  });
}

module.exports = { generate, ALLOWED_PREFIXES };
