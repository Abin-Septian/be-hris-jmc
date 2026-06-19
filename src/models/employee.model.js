'use strict';

const { query, queryOne, transaction } = require('../config/db');

const DETAIL_SELECT = `
  SELECT e.*, p.name AS position_name, p.position_type, d.name AS department_name,
         dist.name AS district_name, reg.name AS regency_name, prov.name AS province_name
  FROM employees e
  LEFT JOIN positions p   ON p.id = e.position_id
  LEFT JOIN departments d ON d.id = e.department_id
  LEFT JOIN districts dist ON dist.id = e.district_id
  LEFT JOIN regencies reg  ON reg.id = dist.regency_id
  LEFT JOIN provinces prov ON prov.id = reg.province_id
`;

const EmployeeModel = {
  async list(opts) {
    const { search, positionIds, employmentType, minYears, maxYears,
            limit, offset, sortColumn, sortDir } = opts;
    const params = [];
    let where = 'WHERE e.deleted_at IS NULL';

    if (search) {
      where += ' AND (e.name LIKE ? OR e.nip LIKE ? OR p.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (Array.isArray(positionIds) && positionIds.length) {
      where += ` AND e.position_id IN (${positionIds.map(() => '?').join(',')})`;
      params.push(...positionIds);
    }
    if (employmentType) {
      where += ' AND e.employment_type = ?';
      params.push(employmentType);
    }
    // Masa kerja (years) computed from joined_at.
    if (minYears !== null && minYears !== undefined) {
      where += ' AND TIMESTAMPDIFF(YEAR, e.joined_at, CURDATE()) >= ?';
      params.push(minYears);
    }
    if (maxYears !== null && maxYears !== undefined) {
      where += ' AND TIMESTAMPDIFF(YEAR, e.joined_at, CURDATE()) <= ?';
      params.push(maxYears);
    }

    const sortMap = {
      nip: 'e.nip', name: 'e.name', position: 'p.name',
      joined_at: 'e.joined_at', masa_kerja: 'e.joined_at',
    };
    const col = sortMap[sortColumn] || 'e.name';
    const dir = sortDir === 'desc' ? 'DESC' : 'ASC';

    const rows = await query(
      `SELECT e.id, e.nip, e.name, e.joined_at, e.status, e.employment_type, e.photo_path,
              p.name AS position_name,
              TIMESTAMPDIFF(MONTH, e.joined_at, CURDATE()) AS tenure_months
       FROM employees e
       LEFT JOIN positions p ON p.id = e.position_id
       ${where}
       ORDER BY ${col} ${dir}
       LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
      params
    );
    const countRow = await queryOne(
      `SELECT COUNT(*) AS total FROM employees e LEFT JOIN positions p ON p.id = e.position_id ${where}`,
      params
    );
    return { rows, total: countRow.total };
  },

  async findById(id) {
    const emp = await queryOne(`${DETAIL_SELECT} WHERE e.id = ? AND e.deleted_at IS NULL`, [id]);
    if (!emp) return null;
    emp.educations = await query(
      `SELECT id, education_level, school_name, graduation_year, sort_order
       FROM employee_educations WHERE employee_id = ? ORDER BY sort_order ASC, id ASC`,
      [id]
    );
    return emp;
  },

  async findByNip(nip) {
    return queryOne(`${DETAIL_SELECT} WHERE e.nip = ? AND e.deleted_at IS NULL`, [nip]);
  },

  async nipExists(nip, exceptId = null) {
    const row = await queryOne(
      `SELECT id FROM employees WHERE nip = ? AND deleted_at IS NULL AND id <> ? LIMIT 1`,
      [nip, exceptId || 0]
    );
    return !!row;
  },

  /** True when this employee is linked to a Superadmin user account. */
  async isLinkedToSuperadmin(id) {
    const row = await queryOne(
      `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.employee_id = ? AND r.code = 'superadmin' AND u.deleted_at IS NULL LIMIT 1`,
      [id]
    );
    return !!row;
  },

  _columns(data) {
    const map = {
      nip: 'nip', name: 'name', email: 'email', phone: 'phone', photo_path: 'photo_path',
      birth_place: 'birth_place', birth_date: 'birth_date', marital_status: 'marital_status',
      children_count: 'children_count', joined_at: 'joined_at', position_id: 'position_id',
      department_id: 'department_id', employment_type: 'employment_type', gender: 'gender',
      distance_km: 'distance_km', district_id: 'district_id', full_address: 'full_address',
      status: 'status',
    };
    const cols = [];
    const vals = [];
    for (const [k, c] of Object.entries(map)) {
      if (data[k] !== undefined) {
        cols.push(c);
        vals.push(data[k] === '' ? null : data[k]);
      }
    }
    return { cols, vals };
  },

  async create(data, educations, userId) {
    return transaction(async (t) => {
      const { cols, vals } = this._columns(data);
      cols.push('created_by', 'updated_by');
      vals.push(userId || null, userId || null);
      const placeholders = cols.map(() => '?').join(',');
      const result = await t.query(
        `INSERT INTO employees (${cols.join(',')}) VALUES (${placeholders})`,
        vals
      );
      const empId = result.insertId;
      await this._replaceEducations(t, empId, educations);
      return empId;
    });
  },

  async update(id, data, educations, userId) {
    return transaction(async (t) => {
      const { cols, vals } = this._columns(data);
      if (cols.length) {
        const setClause = cols.map((c) => `${c} = ?`).join(', ');
        await t.query(
          `UPDATE employees SET ${setClause}, updated_by = ? WHERE id = ?`,
          [...vals, userId || null, id]
        );
      }
      if (educations !== undefined) {
        await t.query(`DELETE FROM employee_educations WHERE employee_id = ?`, [id]);
        await this._replaceEducations(t, id, educations);
      }
      return id;
    });
  },

  async _replaceEducations(t, employeeId, educations) {
    if (!Array.isArray(educations) || !educations.length) return;
    for (let i = 0; i < educations.length; i++) {
      const e = educations[i];
      await t.query(
        `INSERT INTO employee_educations (employee_id, education_level, school_name, graduation_year, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [employeeId, e.education_level || '', e.school_name || '', e.graduation_year || null, i]
      );
    }
  },

  async softDelete(id) {
    await query(`UPDATE employees SET deleted_at = NOW() WHERE id = ?`, [id]);
  },

  async setStatus(ids, status) {
    if (!ids.length) return;
    const placeholders = ids.map(() => '?').join(',');
    await query(
      `UPDATE employees SET status = ? WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
      [status, ...ids]
    );
  },

  /** Counts for the Manager dashboard widgets. */
  async dashboardStats() {
    const totals = await queryOne(
      `SELECT
         COUNT(*) AS total,
         SUM(employment_type = 'pkwt')  AS kontrak,
         SUM(employment_type = 'pkwtt') AS tetap,
         SUM(employment_type = 'magang') AS magang,
         SUM(gender = 'L') AS pria,
         SUM(gender = 'P') AS wanita
       FROM employees WHERE deleted_at IS NULL`
    );
    const latest = await query(
      `SELECT e.id, e.nip, e.name, e.joined_at, e.employment_type, e.photo_path
       FROM employees e WHERE e.deleted_at IS NULL
       ORDER BY e.joined_at DESC, e.id DESC LIMIT 5`
    );
    return { totals, latest };
  },
};

module.exports = EmployeeModel;
