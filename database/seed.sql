-- =====================================================================
--  Data awal (seed) RMS
--  Semua akun demo memakai password: password123
-- =====================================================================
USE rms_db;

INSERT INTO roles (id, code, name) VALUES
  (1, 'PIMPINAN', 'Pimpinan (Kepala Unit Sarpras)'),
  (2, 'TEKNISI',  'Teknisi'),
  (3, 'PELAPOR',  'Pelapor');

INSERT INTO users (id, role_id, name, email, password_hash) VALUES
  (1, 1, 'Kepala Unit Sarpras', 'pimpinan@rms.test', '$2b$10$BUvrYk7txQNcX0Ktz6Am7O24CvzX8DD1Kp/irkO76fAxfvNUxaxfS'),
  (2, 2, 'Budi Teknisi',        'teknisi@rms.test',  '$2b$10$BUvrYk7txQNcX0Ktz6Am7O24CvzX8DD1Kp/irkO76fAxfvNUxaxfS'),
  (3, 3, 'Sari Pelapor',        'pelapor@rms.test',  '$2b$10$BUvrYk7txQNcX0Ktz6Am7O24CvzX8DD1Kp/irkO76fAxfvNUxaxfS');

INSERT INTO modules (id, code, name) VALUES
  (1, 'sla',           'Manajemen SLA'),
  (2, 'repair-report', 'Laporan Kerusakan'),
  (3, 'asset',         'Aset');

-- Hanya Pimpinan yang boleh mengelola SLA (FR-26)
INSERT INTO access_rights (role_id, module_id, can_view, can_create, can_update, can_delete) VALUES
  (1, 1, 1, 1, 1, 1),
  (1, 2, 1, 1, 1, 1),
  (1, 3, 1, 1, 1, 1),
  (2, 2, 1, 0, 1, 0),
  (2, 3, 1, 0, 0, 0),
  (3, 2, 1, 1, 0, 0);

INSERT INTO categories (id, name, description) VALUES
  (1, 'Elektronik', 'Komputer, proyektor, AC, perangkat jaringan'),
  (2, 'Bangunan',   'Atap, dinding, lantai, pintu, jendela'),
  (3, 'Furnitur',   'Meja, kursi, lemari'),
  (4, 'Kelistrikan','Instalasi listrik, lampu, stop kontak'),
  (5, 'Sanitasi',   'Toilet, wastafel, saluran air');

INSERT INTO priorities (id, name, level) VALUES
  (1, 'Rendah', 1),
  (2, 'Sedang', 2),
  (3, 'Tinggi', 3),
  (4, 'Kritis', 4);

INSERT INTO code_sequences (prefix, last_number, pad_length) VALUES
  ('SLA', 4, 4),
  ('RPT', 2, 4);

INSERT INTO slas (id, code, category_id, priority_id, response_target_hours, resolution_target_hours, description, created_by) VALUES
  (1, 'SLA-0001', 1, 4, 1,  8,   'Kerusakan elektronik kritis (server, jaringan utama).', 1),
  (2, 'SLA-0002', 1, 2, 4,  48,  'Kerusakan elektronik umum.', 1),
  (3, 'SLA-0003', 2, 3, 8,  72,  'Kerusakan bangunan yang mengganggu kegiatan.', 1),
  (4, 'SLA-0004', 3, 1, 24, 168, 'Perbaikan furnitur ringan.', 1);

INSERT INTO assets (id, code, name, category_id, location) VALUES
  (1, 'AST-0001', 'Proyektor Epson EB-X51', 1, 'Ruang Kelas 101'),
  (2, 'AST-0002', 'Kursi Kuliah',           3, 'Ruang Kelas 102');

-- SLA-0002 dan SLA-0004 punya relasi -> tidak bisa dihapus (demo FR-26.4)
INSERT INTO repair_reports (code, asset_id, reporter_id, sla_id, title, description, status) VALUES
  ('RPT-0001', 1, 3, 2, 'Proyektor tidak menyala', 'Lampu indikator berkedip merah.', 'DILAPORKAN'),
  ('RPT-0002', 2, 3, 4, 'Kaki kursi patah',        'Kaki kursi kiri depan patah.',    'DIRESPONS');
