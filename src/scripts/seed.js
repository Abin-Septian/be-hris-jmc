'use strict';

/**
 * Seed user accounts (hashed passwords), sample employees, and a month of
 * attendance so the transport-allowance calculation has data to work with.
 * Run AFTER db:migrate. Usage: npm run db:seed  (or npm run db:reset)
 */
const { pool, query, queryOne } = require('../config/db');
const env = require('../config/env');
const { hashPassword } = require('../utils/password');
const { computeDay, MIN_ATTENDANCE_DAYS } = require('../utils/attendanceCalc');

async function getId(sql, params) {
  const row = await queryOne(sql, params);
  return row ? row.id : null;
}

async function upsertEmployee(e) {
  await query(
    `INSERT INTO employees
       (nip, name, email, phone, birth_place, birth_date, marital_status, children_count,
        joined_at, position_id, department_id, employment_type, gender, distance_km, district_id,
        full_address, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
     ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email),
       employment_type = VALUES(employment_type), distance_km = VALUES(distance_km)`,
    [e.nip, e.name, e.email, e.phone, e.birth_place, e.birth_date, e.marital_status,
     e.children_count, e.joined_at, e.position_id, e.department_id, e.employment_type,
     e.gender, e.distance_km, e.district_id, e.full_address]
  );
  return getId(`SELECT id FROM employees WHERE nip = ?`, [e.nip]);
}

async function upsertUser(u) {
  const hash = await hashPassword(env.seedDefaultPassword);
  await query(
    `INSERT INTO users (employee_id, role_id, name, username, email, cellphone, password, status, password_changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())
     ON DUPLICATE KEY UPDATE role_id = VALUES(role_id), name = VALUES(name),
       email = VALUES(email), employee_id = VALUES(employee_id),
       password = VALUES(password), password_changed_at = NOW()`,
    [u.employee_id, u.role_id, u.name, u.username, u.email, u.cellphone, hash]
  );
  return getId(`SELECT id FROM users WHERE username = ?`, [u.username]);
}

function previousMonth() {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth(); // previous month (1-12) since getMonth is 0-based
  if (month === 0) { month = 12; year -= 1; }
  return { year, month };
}

/** Weekday dates (Mon-Fri) of a given month. */
function weekdays(year, month) {
  const days = [];
  const last = new Date(year, month, 0).getDate();
  for (let d = 1; d <= last; d++) {
    const date = new Date(year, month - 1, d);
    const dow = date.getDay();
    if (dow !== 0 && dow !== 6) {
      days.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
  }
  return days;
}

async function seedAttendance(employeeIds, year, month) {
  const dates = weekdays(year, month);
  for (const empId of employeeIds) {
    for (const date of dates) {
      const { durationHours, status } = computeDay({
        attendanceType: 'hadir', checkin: '08:00', checkout: '17:00',
        checkinLocation: 'Gedung Utama', checkoutLocation: 'Gedung Utama',
      });
      await query(
        `INSERT INTO attendances
           (employee_id, attendance_date, checkin_at, checkout_at, checkin_location,
            checkout_location, attendance_type, duration_hours, status, verification_status, verified_by_role)
         VALUES (?, ?, ?, ?, 'Gedung Utama', 'Gedung Utama', 'hadir', ?, ?, 'disetujui', 'HRD')
         ON DUPLICATE KEY UPDATE duration_hours = VALUES(duration_hours), status = VALUES(status)`,
        [empId, date, `${date} 08:00:00`, `${date} 17:00:00`, durationHours, status]
      );
    }
    const agg = await queryOne(
      `SELECT SUM(attendance_type='hadir' AND status='terpenuhi') AS hadir
       FROM attendances WHERE employee_id = ? AND YEAR(attendance_date)=? AND MONTH(attendance_date)=?`,
      [empId, year, month]
    );
    const hadir = Number(agg.hadir || 0);
    await query(
      `INSERT INTO attendance_summaries (employee_id, period_year, period_month, hadir, status_hadir, calculated_at)
       VALUES (?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE hadir = VALUES(hadir), status_hadir = VALUES(status_hadir), calculated_at = NOW()`,
      [empId, year, month, hadir, hadir >= MIN_ATTENDANCE_DAYS ? 'terpenuhi' : 'tidak_terpenuhi']
    );
  }
}

async function run() {
  const posManager = await getId(`SELECT id FROM positions WHERE code='MGR'`);
  const posStaf = await getId(`SELECT id FROM positions WHERE code='STF'`);
  const posMagang = await getId(`SELECT id FROM positions WHERE code='MGG'`);
  const depHrd = await getId(`SELECT id FROM departments WHERE code='HRD'`);
  const depExe = await getId(`SELECT id FROM departments WHERE code='EXE'`);
  const depPrd = await getId(`SELECT id FROM departments WHERE code='PRD'`);
  const district = await getId(`SELECT id FROM districts ORDER BY id LIMIT 1`);

  const roleSuper = await getId(`SELECT id FROM roles WHERE code='superadmin'`);
  const roleManager = await getId(`SELECT id FROM roles WHERE code='manager_hrd'`);
  const roleAdmin = await getId(`SELECT id FROM roles WHERE code='admin_hrd'`);

  console.log('Seeding employees...');
  const employees = [
    { nip: '00241400', name: 'Shani Ratnasari', email: 'shani@jmc.local', phone: '+6281200000000',
      birth_place: 'Bandung', birth_date: '1985-03-12', marital_status: 'kawin', children_count: 2,
      joined_at: '2018-01-10', position_id: posManager, department_id: depExe, employment_type: 'pkwtt',
      gender: 'P', distance_km: 12.4, district_id: district, full_address: 'Jl. Merdeka No. 1' },
    { nip: '00241401', name: 'Budi Purwanto', email: 'budi@jmc.local', phone: '+6281200000001',
      birth_place: 'Jakarta', birth_date: '1988-07-22', marital_status: 'kawin', children_count: 1,
      joined_at: '2019-05-14', position_id: posManager, department_id: depHrd, employment_type: 'pkwtt',
      gender: 'L', distance_km: 8.6, district_id: district, full_address: 'Jl. Asia Afrika No. 5' },
    { nip: '00241402', name: 'Ahmad Hermawan', email: 'ahmad@jmc.local', phone: '+6281200000002',
      birth_place: 'Bandung', birth_date: '1995-02-02', marital_status: 'tidak_kawin', children_count: 0,
      joined_at: '2021-08-01', position_id: posStaf, department_id: depHrd, employment_type: 'pkwtt',
      gender: 'L', distance_km: 22.0, district_id: district, full_address: 'Jl. Dipatiukur No. 35' },
    { nip: '00241403', name: 'Dhea Angela', email: 'dhea@jmc.local', phone: '+6281200000003',
      birth_place: 'Semarang', birth_date: '1997-11-30', marital_status: 'tidak_kawin', children_count: 0,
      joined_at: '2022-03-15', position_id: posStaf, department_id: depPrd, employment_type: 'pkwt',
      gender: 'P', distance_km: 4.2, district_id: district, full_address: 'Jl. Setiabudi No. 10' },
    { nip: '00241404', name: 'Riko Salim', email: 'riko@jmc.local', phone: '+6281200000004',
      birth_place: 'Bandung', birth_date: '2000-06-18', marital_status: 'tidak_kawin', children_count: 0,
      joined_at: '2024-01-08', position_id: posMagang, department_id: depPrd, employment_type: 'magang',
      gender: 'L', distance_km: 15.5, district_id: district, full_address: 'Jl. Sukajadi No. 99' },
  ];

  const empIds = [];
  for (const e of employees) empIds.push(await upsertEmployee(e));

  console.log('Seeding users (hashed passwords)...');
  await upsertUser({ employee_id: empIds[0], role_id: roleSuper, name: 'Shani Ratnasari',
    username: 'superadmin', email: 'shani@jmc.local', cellphone: '+6281200000000' });
  await upsertUser({ employee_id: empIds[1], role_id: roleManager, name: 'Budi Purwanto',
    username: 'manajerhrd', email: 'budi@jmc.local', cellphone: '+6281200000001' });
  await upsertUser({ employee_id: empIds[2], role_id: roleAdmin, name: 'Ahmad Hermawan',
    username: 'adminhrd', email: 'ahmad@jmc.local', cellphone: '+6281200000002' });

  const { year, month } = previousMonth();
  console.log(`Seeding attendance for ${month}/${year} (PKWTT employees)...`);
  // PKWTT employees with enough distance: indexes 0,1,2
  await seedAttendance([empIds[0], empIds[1], empIds[2]], year, month);

  console.log('\nSeed complete. Login accounts (password = SEED_DEFAULT_PASSWORD):');
  console.log(`  superadmin / ${env.seedDefaultPassword}   (Superadmin)`);
  console.log(`  manajerhrd / ${env.seedDefaultPassword}   (Manager HRD)`);
  console.log(`  adminhrd   / ${env.seedDefaultPassword}   (Admin HRD)`);
  console.log('OTP is printed to this server log when SMTP is not configured.');

  await pool.end();
}

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
