const { pool } = require('../config/db');

/**
 * RepairReportService - Get Reports By SLA
 * Dipakai untuk memeriksa relasi sebelum SLA dihapus.
 */
async function getBySla(slaId) {
  const [items] = await pool.query(
    `SELECT rr.id, rr.code, rr.title, rr.status, rr.reported_at AS reportedAt,
            a.name AS assetName, u.name AS reporterName
       FROM repair_reports rr
       JOIN assets a ON a.id = rr.asset_id
       JOIN users u  ON u.id = rr.reporter_id
      WHERE rr.sla_id = ?
      ORDER BY rr.reported_at DESC`,
    [slaId],
  );
  return { slaId, total: items.length, items };
}

module.exports = { getBySla };
