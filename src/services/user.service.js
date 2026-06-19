'use strict';

const UserModel = require('../models/user.model');
const SessionModel = require('../models/session.model');
const ApiError = require('../utils/ApiError');
const { validatePassword, hashPassword, generatePassword } = require('../utils/password');
const { queryOne } = require('../config/db');

const USERNAME_RE = /^[a-z0-9]{6,}$/;

async function assertEmployeeExists(employeeId) {
  if (!employeeId) return;
  const row = await queryOne(
    `SELECT id FROM employees WHERE id = ? AND deleted_at IS NULL`,
    [employeeId]
  );
  if (!row) throw ApiError.badRequest('Pegawai yang dipilih tidak ditemukan');
}

function assertUsernameFormat(username) {
  if (!USERNAME_RE.test(username || '')) {
    throw ApiError.unprocessable('Validasi gagal', {
      username: 'Username minimal 6 karakter, hanya huruf kecil dan angka, tanpa spasi',
    });
  }
}

const UserService = {
  list(params) {
    return UserModel.list(params);
  },

  async detail(id) {
    const user = await UserModel.findById(id);
    if (!user) throw ApiError.notFound('User tidak ditemukan');
    delete user.password;
    return user;
  },

  async checkUsername(username, exceptId = null) {
    assertUsernameFormat(username);
    const taken = await UserModel.usernameExists(username, exceptId);
    return { available: !taken };
  },

  /** Suggest a strong, rule-compliant password for the create form. */
  suggestPassword() {
    return { password: generatePassword(12) };
  },

  async create(data) {
    assertUsernameFormat(data.username);
    await assertEmployeeExists(data.employee_id);
    if (await UserModel.usernameExists(data.username)) {
      throw ApiError.conflict('Username sudah digunakan');
    }
    const pwErrors = validatePassword(data.password);
    if (pwErrors.length) {
      throw ApiError.unprocessable('Password tidak valid', { password: pwErrors[0] });
    }
    const created = await UserModel.create({
      employee_id: data.employee_id,
      role_id: data.role_id,
      name: data.name,
      username: data.username,
      email: data.email,
      cellphone: data.cellphone,
      password: await hashPassword(data.password),
      status: data.status ? 'active' : 'inactive',
    });
    delete created.password;
    return created;
  },

  async update(id, data) {
    const existing = await UserModel.findById(id);
    if (!existing) throw ApiError.notFound('User tidak ditemukan');
    if (data.username && data.username !== existing.username) {
      assertUsernameFormat(data.username);
      if (await UserModel.usernameExists(data.username, id)) {
        throw ApiError.conflict('Username sudah digunakan');
      }
    }
    await assertEmployeeExists(data.employee_id);

    const wasActive = existing.status === 'active';
    const payload = { ...data };
    if (data.status !== undefined) {
      payload.status = data.status ? 'active' : 'inactive';
    }
    const updated = await UserModel.update(id, payload);

    // If the user was deactivated, force-logout all their sessions (brief).
    if (wasActive && updated.status === 'inactive') {
      await SessionModel.logoutAllForUser(id);
    }
    delete updated.password;
    return updated;
  },

  /** Superadmin may not delete their own account (brief). */
  async remove(id, actingUserId) {
    if (Number(id) === Number(actingUserId)) {
      throw ApiError.forbidden('Anda tidak dapat menghapus akun Anda sendiri');
    }
    const existing = await UserModel.findById(id);
    if (!existing) throw ApiError.notFound('User tidak ditemukan');
    await UserModel.softDelete(id);
    await SessionModel.logoutAllForUser(id);
  },

  async setStatus(id, active, actingUserId) {
    if (Number(id) === Number(actingUserId) && !active) {
      throw ApiError.forbidden('Anda tidak dapat menonaktifkan akun Anda sendiri');
    }
    await UserModel.setStatus(id, active ? 'active' : 'inactive');
    if (!active) await SessionModel.logoutAllForUser(id);
  },
};

module.exports = UserService;
