'use strict';

const { body } = require('express-validator');

const create = [
  body('employee_id').notEmpty().withMessage('Nama pengguna (pegawai) wajib dipilih').isInt(),
  body('name').trim().notEmpty().withMessage('Nama wajib diisi'),
  body('username').trim().notEmpty().withMessage('Username wajib diisi'),
  body('password').notEmpty().withMessage('Password wajib diisi'),
  body('role_id').notEmpty().withMessage('Role wajib dipilih').isInt(),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage('Format email tidak valid'),
  body('status').optional().isBoolean().toBoolean(),
];

const update = [
  body('name').optional().trim().notEmpty().withMessage('Nama tidak boleh kosong'),
  body('username').optional().trim().notEmpty(),
  body('role_id').optional().isInt(),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage('Format email tidak valid'),
  body('status').optional().isBoolean().toBoolean(),
];

module.exports = { create, update };
