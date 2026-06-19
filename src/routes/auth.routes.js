'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const AuthController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const authValidator = require('../validators/auth.validator');
const { authenticate } = require('../middlewares/auth.middleware');
const { audit } = require('../middlewares/audit.middleware');

const router = express.Router();

// Throttle credential endpoints to slow brute-force attempts.
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak percobaan, coba lagi nanti' },
});

router.get('/captcha', AuthController.captcha);
router.get('/csrf', AuthController.csrf);
router.post('/login', loginLimiter, authValidator.login, validate, AuthController.login);
router.post('/verify-otp', loginLimiter, authValidator.verifyOtp, validate, audit('auth', 'login'), AuthController.verifyOtp);

router.get('/me', authenticate, AuthController.me);
router.post('/logout', authenticate, audit('auth', 'logout'), AuthController.logout);
router.post(
  '/change-password',
  authenticate,
  authValidator.changePassword,
  validate,
  audit('profile', 'update'),
  AuthController.changePassword
);

module.exports = router;
