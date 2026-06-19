'use strict';

const TransportService = require('../services/transport.service');
const { asyncHandler, ok } = require('../utils/http');

const TransportController = {
  // ---- Settings (Setting Tunjangan Transport) ----
  listSettings: asyncHandler(async (_req, res) => {
    ok(res, await TransportService.listSettings(), 'Daftar setting tunjangan');
  }),

  createSetting: asyncHandler(async (req, res) => {
    const s = await TransportService.createSetting(req.body, req.user.id);
    req.audit = { subjectType: 'transport_setting', subjectId: s.id, description: 'Tambah setting tunjangan' };
    ok(res, s, 'Setting tunjangan dibuat', 201);
  }),

  updateSetting: asyncHandler(async (req, res) => {
    const s = await TransportService.updateSetting(req.params.id, req.body);
    req.audit = { subjectType: 'transport_setting', subjectId: s.id, description: 'Ubah setting tunjangan' };
    ok(res, s, 'Setting tunjangan diperbarui');
  }),

  deleteSetting: asyncHandler(async (req, res) => {
    await TransportService.deleteSetting(req.params.id);
    req.audit = { subjectType: 'transport_setting', subjectId: Number(req.params.id), description: 'Hapus setting tunjangan' };
    ok(res, null, 'Setting tunjangan dihapus');
  }),

  // ---- Periods (Modul Tunjangan Transport) ----
  listPeriods: asyncHandler(async (req, res) => {
    ok(res, await TransportService.listPeriods(req.query), 'Daftar bulan berjalan');
  }),

  periodDetail: asyncHandler(async (req, res) => {
    const { year, month } = req.params;
    ok(res, await TransportService.periodDetail(Number(year), Number(month)), 'Detail tunjangan');
  }),

  calculate: asyncHandler(async (req, res) => {
    const { year, month } = req.params;
    const result = await TransportService.calculate(Number(year), Number(month), req.user.id);
    req.audit = { subjectType: 'transport_period', description: `Hitung tunjangan ${month}/${year}` };
    ok(res, result, 'Perhitungan tunjangan selesai');
  }),
};

module.exports = TransportController;
