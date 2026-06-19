'use strict';

const UserService = require('../services/user.service');
const { asyncHandler, ok, paginated } = require('../utils/http');
const { parseListQuery } = require('../utils/queryParams');

const UserController = {
  list: asyncHandler(async (req, res) => {
    const q = parseListQuery(req.query, { defaultSort: 'name' });
    const { rows, total } = await UserService.list(q);
    paginated(res, { rows, total, page: q.page, perPage: q.perPage }, 'Daftar user');
  }),

  detail: asyncHandler(async (req, res) => {
    ok(res, await UserService.detail(req.params.id));
  }),

  checkUsername: asyncHandler(async (req, res) => {
    ok(res, await UserService.checkUsername(req.query.username, req.query.exceptId || null));
  }),

  suggestPassword: asyncHandler(async (_req, res) => {
    ok(res, UserService.suggestPassword());
  }),

  create: asyncHandler(async (req, res) => {
    const user = await UserService.create(req.body);
    req.audit = { subjectType: 'user', subjectId: user.id, description: `Tambah user ${user.username}` };
    ok(res, user, 'User berhasil dibuat', 201);
  }),

  update: asyncHandler(async (req, res) => {
    const user = await UserService.update(req.params.id, req.body);
    req.audit = { subjectType: 'user', subjectId: user.id, description: `Ubah user ${user.username}` };
    ok(res, user, 'User berhasil diperbarui');
  }),

  remove: asyncHandler(async (req, res) => {
    await UserService.remove(req.params.id, req.user.id);
    req.audit = { subjectType: 'user', subjectId: Number(req.params.id), description: 'Hapus user' };
    ok(res, null, 'User berhasil dihapus');
  }),

  setStatus: asyncHandler(async (req, res) => {
    await UserService.setStatus(req.params.id, !!req.body.active, req.user.id);
    req.audit = { subjectType: 'user', subjectId: Number(req.params.id), description: 'Ubah status user' };
    ok(res, null, 'Status user diperbarui');
  }),
};

module.exports = UserController;
