'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { asyncHandler } = require('../utils/http');
const UserModel = require('../models/user.model');
const SessionModel = require('../models/session.model');
const PermissionModel = require('../models/permission.model');

/** Seconds between two SQL DATETIME strings (now - then). */
function secondsSince(datetimeStr) {
  const then = new Date(datetimeStr.replace(' ', 'T'));
  return (Date.now() - then.getTime()) / 1000;
}

/**
 * Authenticate via Bearer JWT, then validate the backing session:
 *  - session must exist and not be logged out
 *  - if not "remember me", enforce the idle timeout (brief: 3 minutes)
 *  - user must still be active (deactivated users are force-logged-out)
 * On success, refreshes last_activity_at and attaches req.user / req.permissions.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized('Token tidak ditemukan');

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch {
    throw ApiError.unauthorized('Token tidak valid atau kedaluwarsa');
  }

  const session = await SessionModel.findActiveByToken(payload.sid);
  if (!session) throw ApiError.unauthorized('Sesi tidak aktif, silakan login kembali');

  if (!session.remember_me) {
    if (secondsSince(session.last_activity_at) > env.session.idleSeconds) {
      await SessionModel.logout(session.id);
      throw ApiError.unauthorized('Sesi berakhir karena tidak ada aktivitas');
    }
  }

  const user = await UserModel.findById(payload.uid);
  if (!user) throw ApiError.unauthorized('Pengguna tidak ditemukan');
  if (user.status !== 'active') {
    await SessionModel.logoutAllForUser(user.id);
    throw ApiError.unauthorized('Akun Anda telah dinonaktifkan');
  }

  await SessionModel.touch(session.id);

  delete user.password;
  req.user = user;
  req.sessionId = session.id;
  req.permissions = await PermissionModel.findByRoleId(user.role_id);
  next();
});

module.exports = { authenticate };
