'use strict';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const UserModel = require('../models/user.model');
const OtpModel = require('../models/otp.model');
const SessionModel = require('../models/session.model');
const PermissionModel = require('../models/permission.model');
const captchaService = require('./captcha.service');
const mailer = require('./mailer.service');
const signedToken = require('../utils/signedToken');
const { validatePassword, verifyPassword, hashPassword } = require('../utils/password');
const bcrypt = require('bcryptjs');

function maskEmail(email) {
  if (!email) return null;
  const [name, domain] = email.split('@');
  const head = name.slice(0, 2);
  return `${head}${'*'.repeat(Math.max(1, name.length - 2))}@${domain}`;
}

function randomOtp(length) {
  const max = 10 ** length;
  const n = crypto.randomInt(0, max);
  return String(n).padStart(length, '0');
}

const AuthService = {
  /**
   * Step 1: validate credentials + captcha, then email an OTP.
   * Returns a short-lived challenge token (does NOT grant access yet).
   */
  async login({ identifier, password, captchaToken, captchaAnswer, rememberMe }, ctx) {
    captchaService.verify(captchaToken, captchaAnswer);

    const user = await UserModel.findByIdentifier(identifier);
    // Uniform error to avoid user enumeration.
    const invalid = ApiError.unauthorized('Kredensial tidak valid');
    if (!user) throw invalid;

    const passwordOk = await verifyPassword(password, user.password);
    if (!passwordOk) throw invalid;

    if (user.status !== 'active') {
      throw ApiError.forbidden('Akun nonaktif, hubungi administrator');
    }
    if (!user.email) {
      throw ApiError.badRequest('Akun tidak memiliki email untuk pengiriman OTP');
    }

    const otp = randomOtp(env.otp.length);
    const otpHash = await bcrypt.hash(otp, 10);

    await OtpModel.invalidatePrevious(user.id);
    await OtpModel.create({
      userId: user.id,
      otpHash,
      sentTo: user.email,
      ttlSeconds: env.otp.ttlSeconds,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
    await mailer.sendOtpEmail(user.email, otp, env.otp.ttlSeconds);

    const challengeToken = signedToken.sign(
      { kind: 'otp_challenge', uid: user.id, rememberMe: !!rememberMe },
      env.otp.ttlSeconds
    );

    return {
      challengeToken,
      otpSentTo: maskEmail(user.email),
      expiresInSeconds: env.otp.ttlSeconds,
    };
  },

  /**
   * Step 2: verify the OTP and open a session. Returns an access JWT bound to
   * the new session id (sid).
   */
  async verifyOtp({ challengeToken, otp }, ctx) {
    const challenge = signedToken.verify(challengeToken);
    if (!challenge || challenge.kind !== 'otp_challenge') {
      throw ApiError.badRequest('Sesi OTP kedaluwarsa, silakan login kembali');
    }
    const record = await OtpModel.findLatestPending(challenge.uid);
    if (!record) throw ApiError.badRequest('OTP tidak ditemukan, sudah digunakan, atau kedaluwarsa');
    const match = await bcrypt.compare(String(otp), record.otp_hash);
    if (!match) throw ApiError.badRequest('OTP salah');

    await OtpModel.markVerified(record.id);

    const user = await UserModel.findById(challenge.uid);
    if (!user || user.status !== 'active') throw ApiError.forbidden('Akun tidak dapat login');

    const sid = crypto.randomBytes(32).toString('hex');
    const rememberMe = !!challenge.rememberMe;
    const expiresAt = rememberMe
      ? new Date(Date.now() + env.session.rememberMeDays * 86400 * 1000)
          .toISOString().slice(0, 19).replace('T', ' ')
      : null;

    await SessionModel.create({
      userId: user.id,
      token: sid,
      rememberMe,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      expiresAt,
    });
    await UserModel.markLogin(user.id);

    const accessToken = jwt.sign({ uid: user.id, sid }, env.jwt.secret, {
      expiresIn: rememberMe ? `${env.session.rememberMeDays}d` : env.jwt.accessTtl,
    });

    return {
      accessToken,
      user: await this.buildProfile(user),
    };
  },

  async logout(sessionId, userId) {
    await SessionModel.logout(sessionId);
    await UserModel.markLogout(userId);
  },

  async buildProfile(user) {
    const permissions = await PermissionModel.findByRoleId(user.role_id);
    const { password, ...safe } = user;
    return {
      ...safe,
      permissions: permissions
        .filter((p) => p.can_access)
        .map((p) => ({
          module: p.module_code,
          name: p.module_name,
          canCreate: !!p.can_create,
          read: p.read_scope,
          update: p.update_scope,
          delete: p.delete_scope,
        })),
    };
  },

  async changeOwnPassword(userId, { currentPassword, newPassword }) {
    const user = await UserModel.findById(userId);
    const ok = await verifyPassword(currentPassword, user.password);
    if (!ok) throw ApiError.badRequest('Password saat ini salah');
    const errors = validatePassword(newPassword);
    if (errors.length) throw ApiError.unprocessable('Password baru tidak valid', { newPassword: errors[0] });
    await UserModel.updatePassword(userId, await hashPassword(newPassword));
  },
};

module.exports = AuthService;
