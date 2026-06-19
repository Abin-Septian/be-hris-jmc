'use strict';

const EmployeeService = require('../services/employee.service');
const EmployeeModel = require('../models/employee.model');
const exportSvc = require('../services/employeeExport.service');
const { asyncHandler, ok, paginated } = require('../utils/http');
const { parseListQuery } = require('../utils/queryParams');
const ApiError = require('../utils/ApiError');

/** Build list options from query: search, filters, sort, pagination. */
function listOptions(query) {
  const base = parseListQuery(query, { defaultSort: 'name' });
  const positionIds = (query.position_ids || '')
    .toString().split(',').map((s) => parseInt(s, 10)).filter(Boolean);
  const toNum = (v) => (v === undefined || v === '' ? null : Number(v));
  return {
    ...base,
    positionIds,
    employmentType: query.employment_type || null,
    minYears: toNum(query.min_years),
    maxYears: toNum(query.max_years),
  };
}

/** Normalize body coming from multipart/form-data (strings) or JSON. */
function parseBody(req) {
  const b = { ...req.body };
  if (typeof b.educations === 'string') {
    try { b.educations = JSON.parse(b.educations); } catch { b.educations = []; }
  }
  if (req.file) b.photo_path = `/uploads/photos/${req.file.filename}`;
  if (b.children_count !== undefined) b.children_count = Number(b.children_count) || 0;
  if (b.distance_km !== undefined) b.distance_km = Number(b.distance_km) || 0;
  if (b.status !== undefined) {
    b.status = b.status === 'true' || b.status === true || b.status === 'active' ? 'active' : 'inactive';
  }
  return b;
}

const EmployeeController = {
  list: asyncHandler(async (req, res) => {
    const opts = listOptions(req.query);
    const { rows, total } = await EmployeeService.list(opts);
    paginated(res, { rows, total, page: opts.page, perPage: opts.perPage }, 'Daftar pegawai');
  }),

  detail: asyncHandler(async (req, res) => {
    ok(res, await EmployeeService.detail(req.params.id));
  }),

  detailByNip: asyncHandler(async (req, res) => {
    ok(res, await EmployeeService.detailByNip(req.params.nip));
  }),

  create: asyncHandler(async (req, res) => {
    const emp = await EmployeeService.create(parseBody(req), req.user.id);
    req.audit = { subjectType: 'employee', subjectId: emp.id, description: `Tambah pegawai ${emp.nip}` };
    ok(res, emp, 'Pegawai berhasil ditambahkan', 201);
  }),

  update: asyncHandler(async (req, res) => {
    const emp = await EmployeeService.update(req.params.id, parseBody(req), req.user.id);
    req.audit = { subjectType: 'employee', subjectId: emp.id, description: `Ubah pegawai ${emp.nip}` };
    ok(res, emp, 'Pegawai berhasil diperbarui');
  }),

  remove: asyncHandler(async (req, res) => {
    await EmployeeService.remove(req.params.id);
    req.audit = { subjectType: 'employee', subjectId: Number(req.params.id), description: 'Hapus pegawai' };
    ok(res, null, 'Pegawai berhasil dihapus');
  }),

  setStatus: asyncHandler(async (req, res) => {
    const ids = req.body.ids || req.body.id;
    await EmployeeService.setStatus(ids, !!req.body.active);
    req.audit = { subjectType: 'employee', description: 'Ubah status pegawai' };
    ok(res, null, 'Status pegawai diperbarui');
  }),

  // ---- Exports ----
  exportDetailPdf: asyncHandler(async (req, res) => {
    const emp = await EmployeeService.detail(req.params.id);
    exportSvc.employeeDetailPdf(emp, res);
  }),

  exportListExcel: asyncHandler(async (req, res) => {
    const opts = { ...listOptions(req.query), limit: 100000, offset: 0 };
    const { rows } = await EmployeeService.list(opts);
    await exportSvc.employeeListExcel(rows, res);
  }),

  exportListPdf: asyncHandler(async (req, res) => {
    const opts = { ...listOptions(req.query), limit: 100000, offset: 0 };
    const { rows } = await EmployeeService.list(opts);
    exportSvc.employeeListPdf(rows, res);
  }),
};

module.exports = EmployeeController;
