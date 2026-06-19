'use strict';

const { query, queryOne } = require('../config/db');

const ActivityLogModel = {
  async create(entry) {
    await query(
      `INSERT INTO activity_logs
         (user_id, module_code, action, description, subject_type, subject_id,
          ip_address, user_agent, old_values, new_values, url, method)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.userId || null,
        entry.moduleCode || null,
        entry.action,
        entry.description || null,
        entry.subjectType || null,
        entry.subjectId || null,
        entry.ip || null,
        entry.userAgent || null,
        entry.oldValues ? JSON.stringify(entry.oldValues) : null,
        entry.newValues ? JSON.stringify(entry.newValues) : null,
        entry.url || null,
        entry.method || null,
      ]
    );
  },

  async list({ search, limit, offset }) {
    const params = [];
    let where = 'WHERE 1=1';
    if (search) {
      where += ' AND (u.name LIKE ? OR al.module_code LIKE ? OR al.action LIKE ? OR al.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    const rows = await query(
      `SELECT al.id, al.module_code, al.action, al.description, al.created_at,
              al.ip_address, u.name AS user_name
       FROM activity_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ${where}
       ORDER BY al.id DESC
       LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
      params
    );
    const countRow = await queryOne(
      `SELECT COUNT(*) AS total FROM activity_logs al LEFT JOIN users u ON u.id = al.user_id ${where}`,
      params
    );
    return { rows, total: countRow.total };
  },
};

module.exports = ActivityLogModel;
