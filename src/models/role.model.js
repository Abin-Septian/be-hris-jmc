'use strict';

const { query, queryOne } = require('../config/db');

const RoleModel = {
  async list() {
    return query(
      `SELECT id, code, name, description, created_at FROM roles ORDER BY id ASC`
    );
  },

  async findById(id) {
    return queryOne(`SELECT id, code, name, description FROM roles WHERE id = ?`, [id]);
  },

  /** Options for dropdowns (Kelola User role select). */
  async options() {
    return query(`SELECT id, code, name FROM roles ORDER BY name ASC`);
  },
};

module.exports = RoleModel;
