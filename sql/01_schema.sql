-- ============================================================================
--  JMC HRIS - Database Schema (MariaDB / MySQL 8 compatible)
--  Engine: InnoDB, Charset: utf8mb4
--  Naming: snake_case, surrogate BIGINT PK, soft-delete where relevant.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
--  RBAC : roles, modules, role_permissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(50)  NOT NULL,
  name        VARCHAR(100) NOT NULL,
  description TEXT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS modules (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code        VARCHAR(50)  NOT NULL,
  name        VARCHAR(100) NOT NULL,
  description TEXT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_modules_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS role_permissions (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id      BIGINT UNSIGNED NOT NULL,
  module_id    BIGINT UNSIGNED NOT NULL,
  can_access   TINYINT(1) NOT NULL DEFAULT 0,
  can_create   TINYINT(1) NOT NULL DEFAULT 0,
  read_scope   ENUM('no','all','own') NOT NULL DEFAULT 'no',
  update_scope ENUM('no','all','own') NOT NULL DEFAULT 'no',
  delete_scope ENUM('no','all','own') NOT NULL DEFAULT 'no',
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_role_module (role_id, module_id),
  CONSTRAINT fk_rp_role   FOREIGN KEY (role_id)   REFERENCES roles (id)   ON DELETE CASCADE,
  CONSTRAINT fk_rp_module FOREIGN KEY (module_id) REFERENCES modules (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Master wilayah : provinces -> regencies -> districts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS provinces (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(10) NOT NULL,
  name       VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_provinces_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS regencies (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  province_id BIGINT UNSIGNED NOT NULL,
  code        VARCHAR(10) NOT NULL,
  name        VARCHAR(100) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_regencies_code (code),
  KEY idx_regencies_province (province_id),
  CONSTRAINT fk_regencies_province FOREIGN KEY (province_id) REFERENCES provinces (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS districts (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  regency_id BIGINT UNSIGNED NOT NULL,
  code       VARCHAR(10) NOT NULL,
  name       VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_districts_code (code),
  KEY idx_districts_regency (regency_id),
  CONSTRAINT fk_districts_regency FOREIGN KEY (regency_id) REFERENCES regencies (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Master organisasi : departments, positions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code       VARCHAR(50) NOT NULL,
  name       VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS positions (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code          VARCHAR(50) NOT NULL,
  name          VARCHAR(100) NOT NULL,
  position_type ENUM('manager','staf','magang') NOT NULL DEFAULT 'staf',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_positions_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Employees & educations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS employees (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nip             VARCHAR(30) NOT NULL,
  name            VARCHAR(150) NOT NULL,
  email           VARCHAR(150) NOT NULL,
  phone           VARCHAR(20) NULL,
  photo_path      VARCHAR(255) NULL,
  birth_place     VARCHAR(100) NULL,
  birth_date      DATE NULL,
  marital_status  ENUM('kawin','tidak_kawin') NULL,
  children_count  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  joined_at       DATE NULL,
  position_id     BIGINT UNSIGNED NULL,
  department_id   BIGINT UNSIGNED NULL,
  employment_type ENUM('pkwtt','pkwt','magang') NOT NULL DEFAULT 'pkwt',
  gender          ENUM('L','P') NULL,
  distance_km     DECIMAL(5,2) NOT NULL DEFAULT 0,
  district_id     BIGINT UNSIGNED NULL,
  full_address    TEXT NULL,
  status          ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_by      BIGINT UNSIGNED NULL,
  updated_by      BIGINT UNSIGNED NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at      DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_employees_nip (nip),
  UNIQUE KEY uq_employees_email (email),
  KEY idx_employees_position (position_id),
  KEY idx_employees_department (department_id),
  KEY idx_employees_district (district_id),
  KEY idx_employees_status (status),
  CONSTRAINT fk_emp_position   FOREIGN KEY (position_id)   REFERENCES positions (id)   ON DELETE SET NULL,
  CONSTRAINT fk_emp_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
  CONSTRAINT fk_emp_district   FOREIGN KEY (district_id)   REFERENCES districts (id)   ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS employee_educations (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id     BIGINT UNSIGNED NOT NULL,
  education_level VARCHAR(50) NOT NULL,
  school_name     VARCHAR(150) NOT NULL,
  graduation_year SMALLINT UNSIGNED NULL,
  sort_order      INT NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_edu_employee (employee_id),
  CONSTRAINT fk_edu_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Users (login accounts) - linked to an employee
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id         BIGINT UNSIGNED NULL,
  role_id             BIGINT UNSIGNED NOT NULL,
  name                VARCHAR(150) NOT NULL,
  username            VARCHAR(100) NOT NULL,
  email               VARCHAR(150) NULL,
  cellphone           VARCHAR(20) NULL,
  password            VARCHAR(255) NOT NULL,                 -- bcrypt hash
  status              ENUM('active','inactive') NOT NULL DEFAULT 'active',
  password_changed_at DATETIME NULL,
  last_login_at       DATETIME NULL,
  last_logout_at      DATETIME NULL,
  remember_token      VARCHAR(100) NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at          DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_cellphone (cellphone),
  KEY idx_users_role (role_id),
  KEY idx_users_employee (employee_id),
  CONSTRAINT fk_users_role     FOREIGN KEY (role_id)     REFERENCES roles (id),
  CONSTRAINT fk_users_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Auth flow : OTP & sessions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_otps (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  otp_hash    VARCHAR(255) NOT NULL,                         -- hashed 4-digit OTP
  channel     ENUM('email') NOT NULL DEFAULT 'email',
  sent_to     VARCHAR(150) NOT NULL,
  expires_at  DATETIME NOT NULL,
  verified_at DATETIME NULL,
  used_at     DATETIME NULL,
  ip_address  VARCHAR(45) NULL,
  user_agent  VARCHAR(255) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_otp_user (user_id),
  CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_sessions (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id        BIGINT UNSIGNED NOT NULL,
  session_token  VARCHAR(255) NOT NULL,                      -- jti / refresh handle
  remember_me    TINYINT(1) NOT NULL DEFAULT 0,
  ip_address     VARCHAR(45) NULL,
  user_agent     VARCHAR(255) NULL,
  last_activity_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at     DATETIME NULL,
  logged_out_at  DATETIME NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_session_token (session_token),
  KEY idx_session_user (user_id),
  CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Activity log
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      BIGINT UNSIGNED NULL,
  module_code  VARCHAR(50) NULL,
  action       ENUM('login','logout','create','read','update','delete') NOT NULL,
  description  VARCHAR(255) NULL,
  subject_type VARCHAR(100) NULL,
  subject_id   BIGINT UNSIGNED NULL,
  ip_address   VARCHAR(45) NULL,
  user_agent   VARCHAR(255) NULL,
  old_values   JSON NULL,
  new_values   JSON NULL,
  url          VARCHAR(255) NULL,
  method       VARCHAR(10) NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_log_user (user_id),
  KEY idx_log_module (module_code),
  CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Attendance : imports, raw rows, monthly summaries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance_imports (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  period_year       SMALLINT UNSIGNED NOT NULL,
  period_month      TINYINT UNSIGNED NOT NULL,
  status            ENUM('queued','processing','completed','failed') NOT NULL DEFAULT 'queued',
  total_rows        INT NOT NULL DEFAULT 0,
  processed_rows    INT NOT NULL DEFAULT 0,
  error_message     TEXT NULL,
  started_at        DATETIME NULL,
  finished_at       DATETIME NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_import_user (user_id),
  CONSTRAINT fk_import_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attendances (
  id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id          BIGINT UNSIGNED NOT NULL,
  attendance_import_id BIGINT UNSIGNED NULL,
  attendance_date      DATE NOT NULL,
  checkin_at           DATETIME NULL,
  checkout_at          DATETIME NULL,
  checkin_location     ENUM('Gedung Utama','Gedung A','Gedung B') NULL,
  checkout_location    ENUM('Gedung Utama','Gedung A','Gedung B') NULL,
  attendance_type      ENUM('hadir','cuti','izin','unpaid_leave') NOT NULL DEFAULT 'hadir',
  duration_hours       DECIMAL(4,1) NOT NULL DEFAULT 0,
  status               ENUM('terpenuhi','tidak_terpenuhi') NOT NULL DEFAULT 'tidak_terpenuhi',
  verification_status  ENUM('disetujui','ditolak') NULL,
  verified_by_role     ENUM('Lead','Manager','HRD') NULL,
  remarks              VARCHAR(255) NULL,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_att_emp_date (employee_id, attendance_date),
  KEY idx_att_import (attendance_import_id),
  CONSTRAINT fk_att_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
  CONSTRAINT fk_att_import   FOREIGN KEY (attendance_import_id) REFERENCES attendance_imports (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attendance_summaries (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id        BIGINT UNSIGNED NOT NULL,
  period_year        SMALLINT UNSIGNED NOT NULL,
  period_month       TINYINT UNSIGNED NOT NULL,
  hadir              DECIMAL(5,1) NOT NULL DEFAULT 0,
  cuti               DECIMAL(5,1) NOT NULL DEFAULT 0,
  kuota_cuti         DECIMAL(5,1) NOT NULL DEFAULT 12,
  izin               DECIMAL(5,1) NOT NULL DEFAULT 0,
  kuota_izin         DECIMAL(5,1) NOT NULL DEFAULT 6,
  unpaid_leave       DECIMAL(5,1) NOT NULL DEFAULT 0,
  kuota_unpaid_leave DECIMAL(5,1) NOT NULL DEFAULT 6,
  status_hadir       ENUM('terpenuhi','tidak_terpenuhi') NOT NULL DEFAULT 'tidak_terpenuhi',
  calculated_at      DATETIME NULL,
  created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_summary_emp_period (employee_id, period_year, period_month),
  CONSTRAINT fk_summary_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------------------------------------------------------
--  Transport allowance : settings, periods, details
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transport_allowance_settings (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  base_fare       DECIMAL(12,2) NOT NULL,        -- tarif per km
  effective_start DATE NOT NULL,
  min_km          DECIMAL(5,2) NOT NULL DEFAULT 5,
  max_km          DECIMAL(5,2) NOT NULL DEFAULT 25,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  created_by      BIGINT UNSIGNED NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tas_active (is_active),
  CONSTRAINT fk_tas_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS transport_allowance_periods (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  period_year      SMALLINT UNSIGNED NOT NULL,
  period_month     TINYINT UNSIGNED NOT NULL,
  total_recipients INT NOT NULL DEFAULT 0,
  total_amount     DECIMAL(16,2) NOT NULL DEFAULT 0,
  status           ENUM('draft','calculated','locked') NOT NULL DEFAULT 'draft',
  calculated_by    BIGINT UNSIGNED NULL,
  calculated_at    DATETIME NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_period (period_year, period_month),
  CONSTRAINT fk_tap_calculator FOREIGN KEY (calculated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS transport_allowance_details (
  id                           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  transport_allowance_period_id BIGINT UNSIGNED NOT NULL,
  employee_id                  BIGINT UNSIGNED NOT NULL,
  base_fare                    DECIMAL(12,2) NOT NULL,
  original_km                  DECIMAL(5,2) NOT NULL,
  rounded_km                   INT NOT NULL,
  attendance_days              INT NOT NULL,
  nominal                      DECIMAL(14,2) NOT NULL DEFAULT 0,
  eligibility_status           ENUM('eligible','not_eligible') NOT NULL DEFAULT 'not_eligible',
  calculation_note             VARCHAR(255) NULL,
  created_at                   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_period_employee (transport_allowance_period_id, employee_id),
  KEY idx_tad_employee (employee_id),
  CONSTRAINT fk_tad_period   FOREIGN KEY (transport_allowance_period_id) REFERENCES transport_allowance_periods (id) ON DELETE CASCADE,
  CONSTRAINT fk_tad_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
