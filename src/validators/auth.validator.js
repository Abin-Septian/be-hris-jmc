'use strict';

const { body } = require('express-validator');

const login = [
  body('identifier').trim().notEmpty().withMessage('Username/Email/No. HP wajib diisi'),
  body('password').notEmpty().withMessage('Password wajib diisi'),
  body('captchaToken').notEmpty().withMessage('Captcha wajib diisi'),
  body('captchaAnswer').trim().notEmpty().withMessage('Captcha wajib diisi'),
  body('rememberMe').optional().isBoolean().toBoolean(),
];

const verifyOtp = [
  body('challengeToken').notEmpty().withMessage('Sesi OTP tidak valid'),
  body('otp').trim().notEmpty().withMessage('OTP wajib diisi')
    .isLength({ min: 4, max: 8 }).withMessage('Format OTP tidak valid'),
];

const changePassword = [
  body('currentPassword').notEmpty().withMessage('Password saat ini wajib diisi'),
  body('newPassword').notEmpty().withMessage('Password baru wajib diisi'),
];

module.exports = { login, verifyOtp, changePassword };
