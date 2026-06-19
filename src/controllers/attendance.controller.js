'use strict';

const AttendanceService = require('../services/attendance.service');
const { asyncHandler, ok } = require('../utils/http');

const AttendanceController = {
  recap: asyncHandler(async (req, res) => {
    ok(res, await AttendanceService.recapList(req.query), 'Rekap presensi');
  }),

  detail: asyncHandler(async (req, res) => {
    ok(res, await AttendanceService.detail(req.params.employeeId, req.query), 'Detail presensi');
  }),

  template: asyncHandler(async (_req, res) => {
    await AttendanceService.buildTemplate(res);
  }),

  import: asyncHandler(async (req, res) => {
    const result = await AttendanceService.startImport({
      userId: req.user.id,
      file: req.file,
      year: req.body.year,
      month: req.body.month,
    });
    req.audit = { subjectType: 'attendance_import', subjectId: result.importId, description: 'Import presensi' };
    ok(res, result, 'Import diproses di latar belakang', 202);
  }),

  importStatus: asyncHandler(async (req, res) => {
    ok(res, await AttendanceService.importStatus(req.params.id), 'Status import');
  }),
};

module.exports = AttendanceController;
