-- ============================================================================
--  JMC HRIS - Master data seed (non-sensitive).
--  User accounts (with bcrypt-hashed passwords) are seeded by `npm run db:seed`
--  because passwords must never be stored in plaintext SQL.
-- ============================================================================
SET NAMES utf8mb4;

-- ---- Roles -----------------------------------------------------------------
INSERT INTO roles (code, name, description) VALUES
  ('superadmin',  'Superadmin',  'Akses penuh pengelolaan user, role, dan log sistem.'),
  ('manager_hrd', 'Manager HRD', 'Membaca data pegawai, presensi, dan rekap tunjangan transport.'),
  ('admin_hrd',   'Admin HRD',   'Mengelola pegawai, presensi, dan setting tunjangan transport.')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

-- ---- Modules ---------------------------------------------------------------
INSERT INTO modules (code, name, description, sort_order) VALUES
  ('dashboard',           'Dashboard',                 'Halaman ringkasan.',                 1),
  ('role',                'Kelola Role',               'RBAC role & hak akses (view-only).', 2),
  ('user',                'Kelola User',               'Manajemen akun pengguna.',           3),
  ('profile',             'My Profile',                'Profil & ganti password sendiri.',   4),
  ('employee',            'Modul Data Pegawai',        'Pengelolaan data pegawai.',          5),
  ('attendance',          'Modul Presensi',            'Rekap & import presensi.',           6),
  ('transport_allowance', 'Modul Tunjangan Transport', 'Perhitungan tunjangan transport.',   7),
  ('transport_setting',   'Setting Tunjangan Transport','Tarif & aturan tunjangan transport.',8),
  ('log',                 'Modul Log',                 'Log aktivitas pengguna.',            9)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), sort_order = VALUES(sort_order);

-- ---- Role permissions (mirrors the access matrix in the brief) -------------
-- read/update/delete scope: no | all | own
INSERT INTO role_permissions (role_id, module_id, can_access, can_create, read_scope, update_scope, delete_scope)
SELECT r.id, m.id, p.can_access, p.can_create, p.read_scope, p.update_scope, p.delete_scope
FROM (
  -- Superadmin
  SELECT 'superadmin' role, 'dashboard'           module, 1 can_access, 0 can_create, 'all' read_scope, 'no'  update_scope, 'no'  delete_scope UNION ALL
  SELECT 'superadmin', 'role',                1, 0, 'all', 'no',  'no'  UNION ALL
  SELECT 'superadmin', 'user',                1, 1, 'all', 'all', 'all' UNION ALL
  SELECT 'superadmin', 'profile',             1, 0, 'own', 'own', 'no'  UNION ALL
  SELECT 'superadmin', 'log',                 1, 0, 'all', 'no',  'no'  UNION ALL
  -- Manager HRD
  SELECT 'manager_hrd','dashboard',           1, 0, 'all', 'no',  'no'  UNION ALL
  SELECT 'manager_hrd','profile',             1, 0, 'own', 'own', 'no'  UNION ALL
  SELECT 'manager_hrd','employee',            1, 0, 'all', 'no',  'no'  UNION ALL
  SELECT 'manager_hrd','attendance',          1, 0, 'all', 'no',  'no'  UNION ALL
  SELECT 'manager_hrd','transport_allowance', 1, 0, 'all', 'no',  'no'  UNION ALL
  -- Admin HRD
  SELECT 'admin_hrd',  'dashboard',           1, 0, 'all', 'no',  'no'  UNION ALL
  SELECT 'admin_hrd',  'profile',             1, 0, 'own', 'own', 'no'  UNION ALL
  SELECT 'admin_hrd',  'employee',            1, 1, 'all', 'all', 'all' UNION ALL
  SELECT 'admin_hrd',  'attendance',          1, 1, 'all', 'all', 'all' UNION ALL
  SELECT 'admin_hrd',  'transport_allowance', 1, 0, 'all', 'no',  'no'  UNION ALL
  SELECT 'admin_hrd',  'transport_setting',   1, 1, 'all', 'all', 'all'
) p
JOIN roles r   ON r.code = p.role
JOIN modules m ON m.code = p.module
ON DUPLICATE KEY UPDATE
  can_access = VALUES(can_access), can_create = VALUES(can_create),
  read_scope = VALUES(read_scope), update_scope = VALUES(update_scope), delete_scope = VALUES(delete_scope);

-- ---- Departments -----------------------------------------------------------
INSERT INTO departments (code, name) VALUES
  ('MKT','Marketing'), ('HRD','HRD'), ('PRD','Production'),
  ('EXE','Executive'), ('CMR','Commissioner')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- ---- Positions -------------------------------------------------------------
INSERT INTO positions (code, name, position_type) VALUES
  ('MGR','Manager','manager'), ('STF','Staf','staf'), ('MGG','Magang','magang')
ON DUPLICATE KEY UPDATE name = VALUES(name), position_type = VALUES(position_type);

-- ---- Wilayah (sample, cukup untuk demo autocomplete) -----------------------
INSERT INTO provinces (code, name) VALUES
  ('32','Jawa Barat'), ('31','DKI Jakarta'), ('33','Jawa Tengah')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO regencies (province_id, code, name)
SELECT p.id, x.code, x.name FROM (
  SELECT '3273' code, 'Kota Bandung'   name, '32' prov UNION ALL
  SELECT '3204', 'Kabupaten Bandung',  '32' UNION ALL
  SELECT '3171', 'Kota Jakarta Pusat', '31' UNION ALL
  SELECT '3374', 'Kota Semarang',      '33'
) x JOIN provinces p ON p.code = x.prov
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO districts (regency_id, code, name)
SELECT r.id, x.code, x.name FROM (
  SELECT '327301' code, 'Sukasari'    name, '3273' reg UNION ALL
  SELECT '327302', 'Coblong',        '3273' UNION ALL
  SELECT '327303', 'Cidadap',        '3273' UNION ALL
  SELECT '320401', 'Soreang',        '3204' UNION ALL
  SELECT '317101', 'Gambir',         '3171' UNION ALL
  SELECT '337401', 'Tembalang',      '3374'
) x JOIN regencies r ON r.code = x.reg
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- ---- Transport allowance setting (default, idempotent) ---------------------
INSERT INTO transport_allowance_settings (base_fare, effective_start, min_km, max_km, is_active)
SELECT 5000.00, '2026-01-01', 5.00, 25.00, 1
WHERE NOT EXISTS (SELECT 1 FROM transport_allowance_settings);
