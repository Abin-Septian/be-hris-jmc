'use strict';

const { query, queryOne } = require('../config/db');

const MasterDataModel = {
  departments() {
    return query(`SELECT id, code, name FROM departments ORDER BY name ASC`);
  },

  positions() {
    return query(`SELECT id, code, name, position_type FROM positions ORDER BY name ASC`);
  },

  /** District autocomplete (>=3 chars) - returns regency + province for autofill. */
  searchDistricts(term, limit = 15) {
    return query(
      `SELECT d.id, d.name AS district, r.name AS regency, p.name AS province,
              r.id AS regency_id, p.id AS province_id
       FROM districts d
       JOIN regencies r ON r.id = d.regency_id
       JOIN provinces p ON p.id = r.province_id
       WHERE d.name LIKE ?
       ORDER BY d.name ASC
       LIMIT ${Number(limit)}`,
      [`%${term}%`]
    );
  },

  districtById(id) {
    return queryOne(
      `SELECT d.id, d.name AS district, r.name AS regency, p.name AS province
       FROM districts d
       JOIN regencies r ON r.id = d.regency_id
       JOIN provinces p ON p.id = r.province_id
       WHERE d.id = ?`,
      [id]
    );
  },

  /** Employee name autosuggest for "Kelola User > Nama Pengguna" (>=2 chars). */
  searchEmployees(term, limit = 10) {
    return query(
      `SELECT e.id, e.nip, e.name, p.name AS position, d.name AS department
       FROM employees e
       LEFT JOIN positions p ON p.id = e.position_id
       LEFT JOIN departments d ON d.id = e.department_id
       WHERE e.deleted_at IS NULL AND e.name LIKE ?
       ORDER BY e.name ASC
       LIMIT ${Number(limit)}`,
      [`%${term}%`]
    );
  },
};

module.exports = MasterDataModel;
