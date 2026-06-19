'use strict';

const { query, queryOne, transaction } = require('../config/db');

const TransportModel = {
  // ---- Settings ----
  async listSettings() {
    return query(
      `SELECT id, base_fare, effective_start, min_km, max_km, is_active, created_at
       FROM transport_allowance_settings ORDER BY effective_start DESC, id DESC`
    );
  },

  async activeSetting() {
    return queryOne(
      `SELECT * FROM transport_allowance_settings
       WHERE is_active = 1 ORDER BY effective_start DESC, id DESC LIMIT 1`
    );
  },

  async findSetting(id) {
    return queryOne(`SELECT * FROM transport_allowance_settings WHERE id = ?`, [id]);
  },

  async createSetting(data, userId) {
    const r = await query(
      `INSERT INTO transport_allowance_settings (base_fare, effective_start, min_km, max_km, is_active, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.base_fare, data.effective_start, data.min_km ?? 5, data.max_km ?? 25, data.is_active ? 1 : 0, userId || null]
    );
    return this.findSetting(r.insertId);
  },

  async updateSetting(id, data) {
    const map = { base_fare: 'base_fare', effective_start: 'effective_start', min_km: 'min_km', max_km: 'max_km', is_active: 'is_active' };
    const cols = [];
    const vals = [];
    for (const [k, c] of Object.entries(map)) {
      if (data[k] !== undefined) { cols.push(`${c} = ?`); vals.push(c === 'is_active' ? (data[k] ? 1 : 0) : data[k]); }
    }
    if (cols.length) { vals.push(id); await query(`UPDATE transport_allowance_settings SET ${cols.join(', ')} WHERE id = ?`, vals); }
    return this.findSetting(id);
  },

  async deleteSetting(id) {
    await query(`DELETE FROM transport_allowance_settings WHERE id = ?`, [id]);
  },

  // ---- Periods ----
  async listPeriods(year) {
    return query(
      `SELECT id, period_year, period_month, total_recipients, total_amount, status, calculated_at
       FROM transport_allowance_periods WHERE period_year = ? ORDER BY period_month ASC`,
      [year]
    );
  },

  async findOrCreatePeriod(year, month) {
    let p = await queryOne(
      `SELECT * FROM transport_allowance_periods WHERE period_year = ? AND period_month = ?`,
      [year, month]
    );
    if (!p) {
      const r = await query(
        `INSERT INTO transport_allowance_periods (period_year, period_month) VALUES (?, ?)`,
        [year, month]
      );
      p = await queryOne(`SELECT * FROM transport_allowance_periods WHERE id = ?`, [r.insertId]);
    }
    return p;
  },

  async periodDetails(periodId) {
    return query(
      `SELECT d.id, e.name AS employee_name, e.nip, d.original_km, d.rounded_km,
              d.attendance_days, d.nominal, d.eligibility_status, d.calculation_note
       FROM transport_allowance_details d
       JOIN employees e ON e.id = d.employee_id
       WHERE d.transport_allowance_period_id = ?
       ORDER BY e.name ASC`,
      [periodId]
    );
  },

  /** Permanent employees with their present-days for a period (left join summary). */
  async eligibleEmployees(year, month) {
    return query(
      `SELECT e.id, e.name, e.nip, e.distance_km,
              COALESCE(s.hadir, 0) AS attendance_days
       FROM employees e
       LEFT JOIN attendance_summaries s
         ON s.employee_id = e.id AND s.period_year = ? AND s.period_month = ?
       WHERE e.deleted_at IS NULL AND e.employment_type = 'pkwtt' AND e.status = 'active'`,
      [year, month]
    );
  },

  /** Replace all details for a period and update its totals (one transaction). */
  async saveCalculation(periodId, details, totals, userId) {
    return transaction(async (t) => {
      await t.query(`DELETE FROM transport_allowance_details WHERE transport_allowance_period_id = ?`, [periodId]);
      for (const d of details) {
        await t.query(
          `INSERT INTO transport_allowance_details
             (transport_allowance_period_id, employee_id, base_fare, original_km, rounded_km,
              attendance_days, nominal, eligibility_status, calculation_note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [periodId, d.employee_id, d.base_fare, d.original_km, d.rounded_km,
           d.attendance_days, d.nominal, d.eligibility_status, d.calculation_note]
        );
      }
      await t.query(
        `UPDATE transport_allowance_periods
         SET total_recipients = ?, total_amount = ?, status = 'calculated',
             calculated_by = ?, calculated_at = NOW()
         WHERE id = ?`,
        [totals.recipients, totals.amount, userId || null, periodId]
      );
    });
  },
};

module.exports = TransportModel;
