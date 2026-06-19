'use strict';

const { query, queryOne } = require('../config/db');

const BASE_SELECT = `
  SELECT u.id, u.employee_id, u.role_id, u.name, u.username, u.email, u.cellphone,
         u.status, u.password, u.password_changed_at, u.last_login_at, u.last_logout_at,
         u.created_at, u.updated_at,
         r.code AS role_code, r.name AS role_name,
         e.nip AS employee_nip
  FROM users u
  JOIN roles r ON r.id = u.role_id
  LEFT JOIN employees e ON e.id = u.employee_id
`;

const UserModel = {
  async findById(id) {
    return queryOne(`${BASE_SELECT} WHERE u.id = ? AND u.deleted_at IS NULL`, [id]);
  },

  /** Login identifier may be username, email, or cellphone. */
  async findByIdentifier(identifier) {
    return queryOne(
      `${BASE_SELECT}
       WHERE u.deleted_at IS NULL
         AND (u.username = ? OR u.email = ? OR u.cellphone = ?)
       LIMIT 1`,
      [identifier, identifier, identifier]
    );
  },

  async usernameExists(username, exceptId = null) {
    const row = await queryOne(
      `SELECT id FROM users WHERE username = ? AND deleted_at IS NULL AND id <> ? LIMIT 1`,
      [username, exceptId || 0]
    );
    return !!row;
  },

  async list({ search, limit, offset, sortColumn, sortDir }) {
    const params = [];
    let where = 'WHERE u.deleted_at IS NULL';
    if (search) {
      where += ' AND (u.name LIKE ? OR u.username LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    const allowedSort = { name: 'u.name', username: 'u.username', status: 'u.status' };
    const col = allowedSort[sortColumn] || 'u.name';
    const dir = sortDir === 'desc' ? 'DESC' : 'ASC';

    const rows = await query(
      `SELECT u.id, u.name, u.username, u.status, r.name AS role_name,
              p.name AS position_name, d.name AS department_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN employees e ON e.id = u.employee_id
       LEFT JOIN positions p ON p.id = e.position_id
       LEFT JOIN departments d ON d.id = e.department_id
       ${where}
       ORDER BY ${col} ${dir}
       LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
      params
    );
    const countRow = await queryOne(
      `SELECT COUNT(*) AS total FROM users u ${where}`,
      params
    );
    return { rows, total: countRow.total };
  },

  async create(data) {
    const result = await query(
      `INSERT INTO users (employee_id, role_id, name, username, email, cellphone, password, status, password_changed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        data.employee_id || null,
        data.role_id,
        data.name,
        data.username,
        data.email || null,
        data.cellphone || null,
        data.password,
        data.status || 'active',
      ]
    );
    return this.findById(result.insertId);
  },

  async update(id, data) {
    const fields = [];
    const params = [];
    const map = {
      employee_id: 'employee_id',
      role_id: 'role_id',
      name: 'name',
      username: 'username',
      email: 'email',
      cellphone: 'cellphone',
      status: 'status',
    };
    for (const [key, col] of Object.entries(map)) {
      if (data[key] !== undefined) {
        fields.push(`${col} = ?`);
        params.push(data[key] === '' ? null : data[key]);
      }
    }
    if (fields.length) {
      params.push(id);
      await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
    }
    return this.findById(id);
  },

  async updatePassword(id, passwordHash) {
    await query(
      `UPDATE users SET password = ?, password_changed_at = NOW() WHERE id = ?`,
      [passwordHash, id]
    );
  },

  async softDelete(id) {
    await query(`UPDATE users SET deleted_at = NOW() WHERE id = ?`, [id]);
  },

  async setStatus(id, status) {
    await query(`UPDATE users SET status = ? WHERE id = ?`, [status, id]);
  },

  async markLogin(id) {
    await query(`UPDATE users SET last_login_at = NOW() WHERE id = ?`, [id]);
  },

  async markLogout(id) {
    await query(`UPDATE users SET last_logout_at = NOW() WHERE id = ?`, [id]);
  },
};

module.exports = UserModel;
