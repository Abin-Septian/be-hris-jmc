'use strict';

const { query } = require('../config/db');

const PermissionModel = {
  /** Full permission matrix for a role, joined with module metadata. */
  async findByRoleId(roleId) {
    return query(
      `SELECT m.code AS module_code, m.name AS module_name, m.sort_order,
              rp.can_access, rp.can_create, rp.read_scope, rp.update_scope, rp.delete_scope
       FROM modules m
       LEFT JOIN role_permissions rp ON rp.module_id = m.id AND rp.role_id = ?
       ORDER BY m.sort_order ASC`,
      [roleId]
    );
  },
};

module.exports = PermissionModel;
