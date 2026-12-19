/**
 * Menjalankan database/schema.sql lalu database/seed.sql.
 * Pemakaian: npm run db:setup
 * PERINGATAN: schema.sql menghapus (DROP) tabel yang sudah ada.
 */
require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  const dbName = process.env.DB_NAME || 'rms_db';
  const dir = path.resolve(__dirname, '../database');
  for (const file of ['schema.sql', 'seed.sql']) {
    let sql = fs.readFileSync(path.join(dir, file), 'utf8');
    if (dbName !== 'rms_db') sql = sql.replaceAll('rms_db', dbName);
    console.log(`> Menjalankan ${file} ...`);
    await conn.query(sql);
  }
  await conn.end();
  console.log(`Selesai. Database "${dbName}" siap dipakai.`);
}

main().catch((err) => {
  console.error('Gagal setup database:', err.message);
  process.exit(1);
});
