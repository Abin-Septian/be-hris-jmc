'use strict';

const TransportModel = require('../models/transport.model');
const ApiError = require('../utils/ApiError');

const MIN_WORK_DAYS = 19; // brief: minimal 19 hari kerja

/** Round km per the brief: <0.5 down, >=0.5 up. */
function roundKm(km) {
  return Math.floor(km + 0.5);
}

const TransportService = {
  // ---- Settings ----
  listSettings: () => TransportModel.listSettings(),

  async createSetting(body, userId) {
    if (body.base_fare === undefined || body.effective_start === undefined) {
      throw ApiError.unprocessable('Validasi gagal', {
        base_fare: 'Tarif wajib diisi', effective_start: 'Tanggal berlaku wajib diisi',
      });
    }
    return TransportModel.createSetting(body, userId);
  },

  async updateSetting(id, body) {
    const existing = await TransportModel.findSetting(id);
    if (!existing) throw ApiError.notFound('Setting tidak ditemukan');
    return TransportModel.updateSetting(id, body);
  },

  async deleteSetting(id) {
    const existing = await TransportModel.findSetting(id);
    if (!existing) throw ApiError.notFound('Setting tidak ditemukan');
    await TransportModel.deleteSetting(id);
  },

  // ---- Periods ----
  async listPeriods(query) {
    const year = parseInt(query.year, 10) || new Date().getFullYear();
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const rows = await TransportModel.listPeriods(year);
    return {
      year,
      rows: rows.map((r) => ({ ...r, month_name: months[r.period_month - 1] })),
    };
  },

  async periodDetail(year, month) {
    const period = await TransportModel.findOrCreatePeriod(year, month);
    const details = await TransportModel.periodDetails(period.id);
    return { period, details };
  },

  /**
   * Compute transport allowance for every eligible permanent employee.
   *   nominal = base_fare * rounded_km * present_days
   * Eligibility: pkwtt only, present_days >= 19, distance > min_km (5),
   * km capped at max_km (25).
   */
  async calculate(year, month, userId) {
    const setting = await TransportModel.activeSetting();
    if (!setting) throw ApiError.badRequest('Belum ada setting tunjangan transport yang aktif');

    const minKm = Number(setting.min_km);
    const maxKm = Number(setting.max_km);
    const baseFare = Number(setting.base_fare);

    const period = await TransportModel.findOrCreatePeriod(year, month);
    if (period.status === 'locked') throw ApiError.forbidden('Periode telah dikunci');

    const employees = await TransportModel.eligibleEmployees(year, month);
    const details = [];
    let totalAmount = 0;
    let recipients = 0;

    for (const emp of employees) {
      const days = Number(emp.attendance_days);
      const distance = Number(emp.distance_km);
      const cappedKm = Math.min(distance, maxKm);
      const roundedKm = roundKm(cappedKm);

      let eligible = true;
      let note = '';
      if (days < MIN_WORK_DAYS) { eligible = false; note = `Hari kerja ${days} < ${MIN_WORK_DAYS}`; }
      else if (distance <= minKm) { eligible = false; note = `Jarak ${distance}km <= ${minKm}km`; }

      const nominal = eligible ? baseFare * roundedKm * days : 0;
      if (eligible) { recipients++; totalAmount += nominal; }

      details.push({
        employee_id: emp.id,
        base_fare: baseFare,
        original_km: distance,
        rounded_km: roundedKm,
        attendance_days: days,
        nominal,
        eligibility_status: eligible ? 'eligible' : 'not_eligible',
        calculation_note: note || `${baseFare} x ${roundedKm}km x ${days} hari`,
      });
    }

    await TransportModel.saveCalculation(period.id, details, { recipients, amount: totalAmount }, userId);
    return this.periodDetail(year, month);
  },
};

module.exports = TransportService;
