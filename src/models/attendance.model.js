'use strict';

const { query, queryOne } = require('../config/db');

const AttendanceModel = {
  // ---- Imports ----
  async createImport({ userId, filename, year, month }) {
    const r = await query(
      `INSERT INTO attendance_imports (user_id, original_filename, period_year, period_month, status)
       VALUES (?, ?, ?, ?, 'queued')`,
      [userId, filename, year, month]
    );
    return r.insertId;
  },

  async updateImport(id, fields) {
    const cols = [];
    const vals = [];
    for (const [k, v] of Object.entries(fields)) { cols.push(`${k} = ?`); vals.push(v); }
    if (!cols.length) return;
    vals.push(id);
    await query(`UPDATE attendance_imports SET ${cols.join(', ')} WHERE id = ?`, vals);
  },

  async findImport(id) {
    return queryOne(`SELECT * FROM attendance_imports WHERE id = ?`, [id]);
  },

  async employeeByNip(nip) {
    return queryOne(`SELECT id FROM employees WHERE nip = ? AND deleted_at IS NULL`, [nip]);
  },

  // ---- Raw attendance rows ----
  async upsertAttendance(row) {
    await query(
      `INSERT INTO attendances
         (employee_id, attendance_import_id, attendance_date, checkin_at, checkout_at,
          checkin_location, checkout_location, attendance_type, duration_hours, status,
          verification_status, verified_by_role, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         attendance_import_id = VALUES(attendance_import_id),
         checkin_at = VALUES(checkin_at), checkout_at = VALUES(checkout_at),
         checkin_location = VALUES(checkin_location), checkout_location = VALUES(checkout_location),
         attendance_type = VALUES(attendance_type), duration_hours = VALUES(duration_hours),
         status = VALUES(status), verification_status = VALUES(verification_status),
         verified_by_role = VALUES(verified_by_role), remarks = VALUES(remarks)`,
      [
        row.employee_id, row.attendance_import_id, row.attendance_date,
        row.checkin_at, row.checkout_at, row.checkin_location, row.checkout_location,
        row.attendance_type, row.duration_hours, row.status,
        row.verification_status, row.verified_by_role, row.remarks,
      ]
    );
  },

  async detailFor(employeeId, year, month) {
    return query(
      `SELECT attendance_date, checkin_location, attendance_type, duration_hours, status,
              verification_status, verified_by_role, remarks
       FROM attendances
       WHERE employee_id = ? AND YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
       ORDER BY attendance_date ASC`,
      [employeeId, year, month]
    );
  },

  // ---- Summaries ----
  async recomputeSummary(employeeId, year, month, minAttendanceDays) {
    const agg = await queryOne(
      `SELECT
         SUM(attendance_type = 'hadir' AND status = 'terpenuhi') AS hadir,
         SUM(attendance_type = 'cuti') AS cuti,
         SUM(attendance_type = 'izin') AS izin,
         SUM(attendance_type = 'unpaid_leave') AS unpaid_leave
       FROM attendances
       WHERE employee_id = ? AND YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?`,
      [employeeId, year, month]
    );
    const hadir = Number(agg.hadir || 0);
    const statusHadir = hadir >= minAttendanceDays ? 'terpenuhi' : 'tidak_terpenuhi';
    await query(
      `INSERT INTO attendance_summaries
         (employee_id, period_year, period_month, hadir, cuti, izin, unpaid_leave, status_hadir, calculated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         hadir = VALUES(hadir), cuti = VALUES(cuti), izin = VALUES(izin),
         unpaid_leave = VALUES(unpaid_leave), status_hadir = VALUES(status_hadir),
         calculated_at = NOW()`,
      [employeeId, year, month, hadir, Number(agg.cuti || 0), Number(agg.izin || 0),
       Number(agg.unpaid_leave || 0), statusHadir]
    );
  },

  /** Recap list for a period; left-joins summaries so every employee shows. */
  async summaryList(year, month) {
    return query(
      `SELECT e.id AS employee_id, e.name, e.nip, p.name AS position_name,
              COALESCE(s.hadir,0) AS hadir, COALESCE(s.status_hadir,'tidak_terpenuhi') AS status_hadir,
              COALESCE(s.cuti,0) AS cuti, COALESCE(s.kuota_cuti,12) AS kuota_cuti,
              COALESCE(s.izin,0) AS izin, COALESCE(s.kuota_izin,6) AS kuota_izin,
              COALESCE(s.unpaid_leave,0) AS unpaid_leave, COALESCE(s.kuota_unpaid_leave,6) AS kuota_unpaid_leave
       FROM employees e
       LEFT JOIN positions p ON p.id = e.position_id
       LEFT JOIN attendance_summaries s
         ON s.employee_id = e.id AND s.period_year = ? AND s.period_month = ?
       WHERE e.deleted_at IS NULL
       ORDER BY e.name ASC`,
      [year, month]
    );
  },

  /** Distinct employee ids that have rows in a period (for recap loop). */
  async employeesInPeriod(year, month) {
    const rows = await query(
      `SELECT DISTINCT employee_id FROM attendances
       WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?`,
      [year, month]
    );
    return rows.map((r) => r.employee_id);
  },
};

module.exports = AttendanceModel;
