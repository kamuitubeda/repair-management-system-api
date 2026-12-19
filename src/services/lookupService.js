const { pool } = require('../config/db');

/** Data master untuk dropdown form SLA. */
async function getSlaOptions() {
  const [categories] = await pool.query('SELECT id, name, description FROM categories ORDER BY name');
  const [priorities] = await pool.query('SELECT id, name, level FROM priorities ORDER BY level');
  return { categories, priorities };
}

module.exports = { getSlaOptions };
