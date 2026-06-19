'use strict';

const EmployeeModel = require('../models/employee.model');
const ApiError = require('../utils/ApiError');
const { tenureFromMonths, ageFromBirthDate, EMPLOYMENT_LABELS } = require('../utils/dateHelpers');

const NIP_RE = /^[0-9]{8,}$/;
const PHONE_RE = /^\+[1-9]\d{7,14}$/; // international format, e.g. +6282218458888
const NAME_RE = /^[A-Za-z0-9' ]+$/;

function validateCore(data, { partial = false } = {}) {
  const errors = {};
  const req = (k, msg) => { if (!partial && (data[k] === undefined || data[k] === '' || data[k] === null)) errors[k] = msg; };

  req('nip', 'NIP wajib diisi');
  req('name', 'Nama pegawai wajib diisi');
  req('email', 'Email wajib diisi');
  req('phone', 'Nomor HP wajib diisi');

  if (data.nip !== undefined && data.nip !== '' && !NIP_RE.test(String(data.nip))) {
    errors.nip = 'NIP minimal 8 karakter, hanya angka, tanpa spasi';
  }
  if (data.name !== undefined && data.name !== '' && !NAME_RE.test(data.name)) {
    errors.name = "Nama hanya boleh huruf, angka, spasi, dan tanda petik (')";
  }
  if (data.email !== undefined && data.email !== '' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Format email tidak valid';
  }
  if (data.phone !== undefined && data.phone !== '' && !PHONE_RE.test(data.phone)) {
    errors.phone = 'Nomor HP harus format internasional, contoh: +6282218458888';
  }
  if (data.employment_type !== undefined &&
      !['pkwtt', 'pkwt', 'magang'].includes(data.employment_type)) {
    errors.employment_type = 'Status kontrak tidak valid';
  }
  if (Object.keys(errors).length) {
    throw ApiError.unprocessable('Validasi gagal', errors);
  }
}

/** Shape a detail row with computed fields for the frontend. */
function decorate(emp) {
  if (!emp) return emp;
  return {
    ...emp,
    age: ageFromBirthDate(emp.birth_date),
    employment_label: EMPLOYMENT_LABELS[emp.employment_type] || emp.employment_type,
  };
}

const EmployeeService = {
  async list(params) {
    const { rows, total } = await EmployeeModel.list(params);
    const decorated = rows.map((r) => ({
      ...r,
      masa_kerja: tenureFromMonths(r.tenure_months),
      employment_label: EMPLOYMENT_LABELS[r.employment_type] || r.employment_type,
    }));
    return { rows: decorated, total };
  },

  async detail(id) {
    const emp = await EmployeeModel.findById(id);
    if (!emp) throw ApiError.notFound('Pegawai tidak ditemukan');
    return decorate(emp);
  },

  async detailByNip(nip) {
    const emp = await EmployeeModel.findByNip(nip);
    if (!emp) throw ApiError.notFound('Pegawai tidak ditemukan');
    return decorate(await EmployeeModel.findById(emp.id));
  },

  async create(body, userId) {
    validateCore(body);
    if (await EmployeeModel.nipExists(body.nip)) {
      throw ApiError.conflict('NIP sudah digunakan');
    }
    const { educations, ...data } = body;
    const id = await EmployeeModel.create(data, educations, userId);
    return this.detail(id);
  },

  async update(id, body, userId) {
    const existing = await EmployeeModel.findById(id);
    if (!existing) throw ApiError.notFound('Pegawai tidak ditemukan');
    validateCore(body, { partial: true });
    if (body.nip && body.nip !== existing.nip && (await EmployeeModel.nipExists(body.nip, id))) {
      throw ApiError.conflict('NIP sudah digunakan');
    }
    const { educations, ...data } = body;
    await EmployeeModel.update(id, data, educations, userId);
    return this.detail(id);
  },

  /** Admin HRD may delete except a superadmin's employee record (brief). */
  async remove(id) {
    const existing = await EmployeeModel.findById(id);
    if (!existing) throw ApiError.notFound('Pegawai tidak ditemukan');
    if (await EmployeeModel.isLinkedToSuperadmin(id)) {
      throw ApiError.forbidden('Tidak dapat menghapus data pegawai milik Superadmin');
    }
    await EmployeeModel.softDelete(id);
  },

  async setStatus(ids, active) {
    const list = (Array.isArray(ids) ? ids : [ids]).map(Number).filter(Boolean);
    if (!list.length) throw ApiError.badRequest('Tidak ada pegawai yang dipilih');
    await EmployeeModel.setStatus(list, active ? 'active' : 'inactive');
  },
};

module.exports = EmployeeService;
