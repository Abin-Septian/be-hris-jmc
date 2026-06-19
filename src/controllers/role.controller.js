'use strict';

const RoleService = require('../services/role.service');
const { asyncHandler, ok } = require('../utils/http');

const RoleController = {
  list: asyncHandler(async (_req, res) => {
    ok(res, await RoleService.list(), 'Daftar role');
  }),

  detail: asyncHandler(async (req, res) => {
    ok(res, await RoleService.detail(req.params.id), 'Detail hak akses role');
  }),
};

module.exports = RoleController;
