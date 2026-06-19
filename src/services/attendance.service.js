'use strict';

const ExcelJS = require('exceljs');
const AttendanceModel = require('../models/attendance.model');
const ApiError = require('../utils/ApiError');
const { computeDay, MIN_ATTENDANCE_DAYS } = require('../utils/attendanceCalc');

const LOCATIONS = ['Gedung Utama', 'Gedung A', 'Gedung B'];
const TYPES = ['hadir', 'cuti', 'izin', 'unpaid_leave'];

/** Default to the previous month (brief: N-1 of current month). */
function defaultPeriod() {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth(); // 0-based current -> previous month's number
  if (month === 0) { month = 12; year -= 1; }
  return { year, month };
}

const AttendanceService = {
  defaultPeriod,

  async recapList(query) {
    const year = parseInt(query.year, 10) || defaultPeriod().year;
    const month = parseInt(query.month, 10) || defaultPeriod().month;
    const rows = await AttendanceModel.summaryList(year, month);
    return { period: { year, month }, rows };
  },

  async detail(employeeId, query) {
    const year = parseInt(query.year, 10) || defaultPeriod().year;
    const month = parseInt(query.month, 10) || defaultPeriod().month;
    const rows = await AttendanceModel.detailFor(employeeId, year, month);
    return { period: { year, month }, rows };
  },

  /** Build a downloadable import template workbook. */
  async buildTemplate(res) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Presensi');
    ws.columns = [
      { header: 'nip', key: 'nip', width: 16 },
      { header: 'tanggal (YYYY-MM-DD)', key: 'tanggal', width: 20 },
      { header: 'checkin (HH:MM)', key: 'checkin', width: 16 },
      { header: 'checkout (HH:MM)', key: 'checkout', width: 16 },
      { header: 'lokasi_checkin', key: 'checkin_location', width: 18 },
      { header: 'lokasi_checkout', key: 'checkout_location', width: 18 },
      { header: 'tipe (hadir/cuti/izin/unpaid_leave)', key: 'type', width: 32 },
      { header: 'verifikasi (disetujui/ditolak)', key: 'verification', width: 26 },
      { header: 'verifikator (Lead/Manager/HRD)', key: 'verifier', width: 26 },
      { header: 'keterangan', key: 'remarks', width: 24 },
    ];
    ws.getRow(1).font = { bold: true };
    ws.addRow({
      nip: '00241411', tanggal: '2026-05-02', checkin: '08:00', checkout: '17:00',
      checkin_location: 'Gedung Utama', checkout_location: 'Gedung Utama',
      type: 'hadir', verification: 'disetujui', verifier: 'HRD', remarks: '',
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="template-presensi.xlsx"');
    await wb.xlsx.write(res);
    res.end();
  },

  /**
   * Register an import then process it in the background (brief: "rekap melalui
   * background proses"). Returns the import id immediately so the UI can poll.
   */
  async startImport({ userId, file, year, month }) {
    if (!file) throw ApiError.badRequest('File excel wajib diunggah');
    const y = parseInt(year, 10) || defaultPeriod().year;
    const m = parseInt(month, 10) || defaultPeriod().month;
    const importId = await AttendanceModel.createImport({
      userId, filename: file.originalname, year: y, month: m,
    });
    // Fire-and-forget background processing.
    setImmediate(() => this._processImport(importId, file.path, y, m).catch((e) => {
      AttendanceModel.updateImport(importId, {
        status: 'failed', error_message: e.message, finished_at: new Date(),
      });
    }));
    return { importId, status: 'queued' };
  },

  async importStatus(id) {
    const imp = await AttendanceModel.findImport(id);
    if (!imp) throw ApiError.notFound('Proses import tidak ditemukan');
    return imp;
  },

  async _processImport(importId, filePath, year, month) {
    await AttendanceModel.updateImport(importId, { status: 'processing', started_at: new Date() });

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(filePath);
    const ws = wb.worksheets[0];

    const rows = [];
    ws.eachRow((row, idx) => { if (idx > 1) rows.push(row); });

    const cell = (row, n) => {
      const v = row.getCell(n).value;
      if (v === null || v === undefined) return '';
      if (typeof v === 'object' && v.text) return String(v.text).trim();
      return String(v).trim();
    };

    await AttendanceModel.updateImport(importId, { total_rows: rows.length });

    let processed = 0;
    const affectedEmployees = new Set();

    for (const row of rows) {
      const nip = cell(row, 1);
      const tanggal = cell(row, 2);
      if (!nip || !tanggal) continue;

      const emp = await AttendanceModel.employeeByNip(nip);
      if (!emp) continue; // skip unknown employees

      const checkin = cell(row, 3);
      const checkout = cell(row, 4);
      const locIn = LOCATIONS.includes(cell(row, 5)) ? cell(row, 5) : null;
      const locOut = LOCATIONS.includes(cell(row, 6)) ? cell(row, 6) : null;
      let type = cell(row, 7).toLowerCase();
      if (!TYPES.includes(type)) type = 'hadir';
      const verification = cell(row, 8).toLowerCase() === 'ditolak' ? 'ditolak' : 'disetujui';
      const verifier = ['Lead', 'Manager', 'HRD'].includes(cell(row, 9)) ? cell(row, 9) : null;
      const remarks = cell(row, 10) || null;

      const { durationHours, status } = computeDay({
        attendanceType: type, checkin, checkout,
        checkinLocation: locIn, checkoutLocation: locOut,
      });

      await AttendanceModel.upsertAttendance({
        employee_id: emp.id,
        attendance_import_id: importId,
        attendance_date: tanggal.slice(0, 10),
        checkin_at: checkin ? `${tanggal.slice(0, 10)} ${checkin}:00` : null,
        checkout_at: checkout ? `${tanggal.slice(0, 10)} ${checkout}:00` : null,
        checkin_location: locIn,
        checkout_location: locOut,
        attendance_type: type,
        // A rejected verification is treated as not fulfilled (counts as 0).
        duration_hours: verification === 'ditolak' ? 0 : durationHours,
        status: verification === 'ditolak' ? 'tidak_terpenuhi' : status,
        verification_status: verification,
        verified_by_role: verifier,
        remarks,
      });
      affectedEmployees.add(emp.id);
      processed++;
    }

    // Recompute monthly summaries for everyone touched by this import.
    for (const empId of affectedEmployees) {
      await AttendanceModel.recomputeSummary(empId, year, month, MIN_ATTENDANCE_DAYS);
    }

    await AttendanceModel.updateImport(importId, {
      status: 'completed', processed_rows: processed, finished_at: new Date(),
    });
  },
};

module.exports = AttendanceService;
