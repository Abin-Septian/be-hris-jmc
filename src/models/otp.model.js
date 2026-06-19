'use strict';

const { query, queryOne } = require('../config/db');

const OtpModel = {
  /** Invalidate any still-valid OTP for a user before issuing a new one. */
  async invalidatePrevious(userId) {
    await query(
      `UPDATE login_otps SET used_at = NOW()
       WHERE user_id = ? AND used_at IS NULL AND verified_at IS NULL`,
      [userId]
    );
  },

  async create({ userId, otpHash, sentTo, ttlSeconds, ip, userAgent }) {
    // Expiry computed server-side with NOW() to avoid client/timezone drift.
    const result = await query(
      `INSERT INTO login_otps (user_id, otp_hash, channel, sent_to, expires_at, ip_address, user_agent)
       VALUES (?, ?, 'email', ?, DATE_ADD(NOW(), INTERVAL ? SECOND), ?, ?)`,
      [userId, otpHash, sentTo, ttlSeconds, ip || null, userAgent || null]
    );
    return result.insertId;
  },

  /** Latest still-valid (unused, unexpired) OTP for a user. */
  async findLatestPending(userId) {
    return queryOne(
      `SELECT * FROM login_otps
       WHERE user_id = ? AND used_at IS NULL AND verified_at IS NULL AND expires_at > NOW()
       ORDER BY id DESC LIMIT 1`,
      [userId]
    );
  },

  async markVerified(id) {
    await query(`UPDATE login_otps SET verified_at = NOW(), used_at = NOW() WHERE id = ?`, [id]);
  },
};

module.exports = OtpModel;
