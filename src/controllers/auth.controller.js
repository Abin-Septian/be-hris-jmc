'use strict';

const AuthService = require('../services/auth.service');
const captchaService = require('../services/captcha.service');
const { asyncHandler, ok } = require('../utils/http');
const { issueCsrfToken } = require('../middlewares/csrf.middleware');

const ctxOf = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') });

const AuthController = {
  captcha: asyncHandler(async (req, res) => {
    const { image, token } = captchaService.generate();
    // Hand the SPA the CSRF token in the body: cross-origin it cannot read the
    // cookie via document.cookie, so it echoes this value in x-csrf-token.
    const csrfToken = issueCsrfToken(req, res);
    ok(res, { image, token, csrfToken }, 'Captcha dibuat');
  }),

  csrf: asyncHandler(async (req, res) => {
    const csrfToken = issueCsrfToken(req, res);
    ok(res, { csrfToken }, 'CSRF token');
  }),

  login: asyncHandler(async (req, res) => {
    const { identifier, password, captchaToken, captchaAnswer, rememberMe } = req.body;
    const result = await AuthService.login(
      { identifier, password, captchaToken, captchaAnswer, rememberMe },
      ctxOf(req)
    );
    ok(res, result, 'OTP telah dikirim ke email Anda');
  }),

  verifyOtp: asyncHandler(async (req, res) => {
    const { challengeToken, otp } = req.body;
    const result = await AuthService.verifyOtp({ challengeToken, otp }, ctxOf(req));
    result.csrfToken = issueCsrfToken(req, res);
    ok(res, result, 'Login berhasil');
  }),

  me: asyncHandler(async (req, res) => {
    ok(res, await AuthService.buildProfile(req.user), 'OK');
  }),

  logout: asyncHandler(async (req, res) => {
    await AuthService.logout(req.sessionId, req.user.id);
    ok(res, null, 'Logout berhasil');
  }),

  changePassword: asyncHandler(async (req, res) => {
    await AuthService.changeOwnPassword(req.user.id, req.body);
    ok(res, null, 'Password berhasil diperbarui');
  }),
};

module.exports = AuthController;
