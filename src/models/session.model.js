'use strict';

const { query, queryOne } = require('../config/db');

const SessionModel = {
  async create({ userId, token, rememberMe, ip, userAgent, expiresAt }) {
    const result = await query(
      `INSERT INTO user_sessions
         (user_id, session_token, remember_me, ip_address, user_agent, last_activity_at, expires_at)
       VALUES (?, ?, ?, ?, ?, NOW(), ?)`,
      [userId, token, rememberMe ? 1 : 0, ip || null, userAgent || null, expiresAt || null]
    );
    return result.insertId;
  },

  async findActiveByToken(token) {
    return queryOne(
      `SELECT * FROM user_sessions
       WHERE session_token = ? AND logged_out_at IS NULL
       LIMIT 1`,
      [token]
    );
  },

  async touch(id) {
    await query(`UPDATE user_sessions SET last_activity_at = NOW() WHERE id = ?`, [id]);
  },

  async logout(id) {
    await query(
      `UPDATE user_sessions SET logged_out_at = NOW() WHERE id = ? AND logged_out_at IS NULL`,
      [id]
    );
  },

  /** Force-logout every active session for a user (used on deactivation). */
  async logoutAllForUser(userId) {
    await query(
      `UPDATE user_sessions SET logged_out_at = NOW() WHERE user_id = ? AND logged_out_at IS NULL`,
      [userId]
    );
  },
};

module.exports = SessionModel;
