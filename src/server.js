const app = require('./app');
const env = require('./config/env');
const { pool } = require('./config/db');

const server = app.listen(env.port, async () => {
  console.log(`RMS API berjalan di http://localhost:${env.port}/api/v1`);
  try {
    await pool.query('SELECT 1');
    console.log(`Terhubung ke MySQL ${env.db.host}:${env.db.port}/${env.db.database}`);
  } catch (err) {
    console.warn(`Peringatan: gagal terhubung ke MySQL (${err.message}).`);
  }
});

const shutdown = () => server.close(() => pool.end().finally(() => process.exit(0)));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
