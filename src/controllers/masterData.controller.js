'use strict';

const MasterDataModel = require('../models/masterData.model');
const RoleModel = require('../models/role.model');
const { asyncHandler, ok } = require('../utils/http');

const MasterDataController = {
  departments: asyncHandler(async (_req, res) => {
    ok(res, await MasterDataModel.departments());
  }),

  positions: asyncHandler(async (_req, res) => {
    ok(res, await MasterDataModel.positions());
  }),

  roles: asyncHandler(async (_req, res) => {
    ok(res, await RoleModel.options());
  }),

  districts: asyncHandler(async (req, res) => {
    const term = (req.query.q || '').trim();
    if (term.length < 3) return ok(res, []); // brief: min 3 chars
    ok(res, await MasterDataModel.searchDistricts(term));
  }),

  employees: asyncHandler(async (req, res) => {
    const term = (req.query.q || '').trim();
    if (term.length < 2) return ok(res, []); // brief: min 2 chars
    ok(res, await MasterDataModel.searchEmployees(term));
  }),
};

module.exports = MasterDataController;
