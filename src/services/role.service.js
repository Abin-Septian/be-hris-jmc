'use strict';

const RoleModel = require('../models/role.model');
const PermissionModel = require('../models/permission.model');
const ApiError = require('../utils/ApiError');

const RoleService = {
  list() {
    return RoleModel.list();
  },

  /** Role detail + permission matrix shaped for the "Hak Akses" table view. */
  async detail(id) {
    const role = await RoleModel.findById(id);
    if (!role) throw ApiError.notFound('Role tidak ditemukan');
    const perms = await PermissionModel.findByRoleId(id);
    const labelScope = (s) => (s === 'all' ? 'All' : s === 'own' ? 'Own' : 'No');
    return {
      ...role,
      permissions: perms.map((p) => ({
        module: p.module_name,
        moduleCode: p.module_code,
        access: !!p.can_access,
        create: !!p.can_create,
        read: labelScope(p.read_scope),
        update: labelScope(p.update_scope),
        delete: labelScope(p.delete_scope),
      })),
    };
  },
};

module.exports = RoleService;
