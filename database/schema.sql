-- =====================================================================
--  Repair Management System (RMS) - Skema Database MySQL 8
--  Modul: Autentikasi, Hak Akses, Manajemen SLA, Laporan Kerusakan
-- =====================================================================

CREATE DATABASE IF NOT EXISTS rms_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rms_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS repair_reports;
DROP TABLE IF EXISTS assets;
DROP TABLE IF EXISTS slas;
DROP TABLE IF EXISTS code_sequences;
DROP TABLE IF EXISTS priorities;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS access_rights;
DROP TABLE IF EXISTS modules;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
--  Pengguna & Hak Akses
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(30)  NOT NULL UNIQUE,          -- PIMPINAN, TEKNISI, PELAPOR
  name        VARCHAR(100) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE users (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id        INT UNSIGNED NOT NULL,
  name           VARCHAR(150) NOT NULL,
  email          VARCHAR(150) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  is_active      TINYINT(1)   NOT NULL DEFAULT 1,
  last_login_at  DATETIME NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

CREATE TABLE modules (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(50)  NOT NULL UNIQUE,          -- sla, repair-report, asset
  name        VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

-- Hak akses per role per modul (dipakai AuthorizationService)
CREATE TABLE access_rights (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id     INT UNSIGNED NOT NULL,
  module_id   INT UNSIGNED NOT NULL,
  can_view    TINYINT(1) NOT NULL DEFAULT 0,
  can_create  TINYINT(1) NOT NULL DEFAULT 0,
  can_update  TINYINT(1) NOT NULL DEFAULT 0,
  can_delete  TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_access_role_module (role_id, module_id),
  CONSTRAINT fk_access_role   FOREIGN KEY (role_id)   REFERENCES roles(id)   ON DELETE CASCADE,
  CONSTRAINT fk_access_module FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
--  Master data SLA
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL UNIQUE,         -- Elektronik, Bangunan, Furnitur, ...
  description  VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE priorities (
  id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name   VARCHAR(50) NOT NULL UNIQUE,                -- Rendah, Sedang, Tinggi, Kritis
  level  TINYINT UNSIGNED NOT NULL UNIQUE            -- 1 = paling rendah
) ENGINE=InnoDB;

-- Penomoran kode unik (dipakai CodeGeneratorService)
CREATE TABLE code_sequences (
  prefix       VARCHAR(20) PRIMARY KEY,              -- 'SLA', 'RPT', ...
  last_number  INT UNSIGNED NOT NULL DEFAULT 0,
  pad_length   TINYINT UNSIGNED NOT NULL DEFAULT 4,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Kebijakan SLA (FR-26)
CREATE TABLE slas (
  id                       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code                     VARCHAR(30)  NOT NULL UNIQUE,      -- SLA-0001
  category_id              INT UNSIGNED NOT NULL,
  priority_id              INT UNSIGNED NOT NULL,
  response_target_hours    INT UNSIGNED NOT NULL,             -- target respons (jam)
  resolution_target_hours  INT UNSIGNED NOT NULL,             -- target penyelesaian (jam)
  description              TEXT NULL,                         -- keterangan
  created_by               INT UNSIGNED NULL,
  updated_by               INT UNSIGNED NULL,
  created_at               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sla_category_priority (category_id, priority_id),
  KEY idx_sla_priority (priority_id),
  CONSTRAINT fk_sla_category   FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT fk_sla_priority   FOREIGN KEY (priority_id) REFERENCES priorities(id),
  CONSTRAINT fk_sla_created_by FOREIGN KEY (created_by)  REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_sla_updated_by FOREIGN KEY (updated_by)  REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_sla_targets CHECK (resolution_target_hours >= response_target_hours)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
--  Aset & Laporan Kerusakan
-- ---------------------------------------------------------------------
CREATE TABLE assets (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code         VARCHAR(30)  NOT NULL UNIQUE,
  name         VARCHAR(150) NOT NULL,
  category_id  INT UNSIGNED NOT NULL,
  location     VARCHAR(150) NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_asset_category FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB;

CREATE TABLE repair_reports (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(30)  NOT NULL UNIQUE,                 -- RPT-0001
  asset_id      INT UNSIGNED NOT NULL,
  reporter_id   INT UNSIGNED NOT NULL,
  sla_id        INT UNSIGNED NULL,                            -- SLA yang berlaku
  title         VARCHAR(200) NOT NULL,
  description   TEXT NULL,
  status        ENUM('DILAPORKAN','DIRESPONS','DIKERJAKAN','SELESAI','DITOLAK')
                NOT NULL DEFAULT 'DILAPORKAN',
  reported_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  responded_at  DATETIME NULL,
  resolved_at   DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_report_sla (sla_id),
  KEY idx_report_status (status),
  CONSTRAINT fk_report_asset    FOREIGN KEY (asset_id)    REFERENCES assets(id),
  CONSTRAINT fk_report_reporter FOREIGN KEY (reporter_id) REFERENCES users(id),
  -- RESTRICT: SLA yang masih dipakai laporan tidak boleh dihapus (FR-26.4)
  CONSTRAINT fk_report_sla      FOREIGN KEY (sla_id)      REFERENCES slas(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
