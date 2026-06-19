'use strict';

const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Run after a chain of express-validator rules. Collects errors into the
 * standard 422 envelope keyed by field.
 */
module.exports = function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = {};
  for (const e of result.array()) {
    if (!details[e.path]) details[e.path] = e.msg;
  }
  return next(ApiError.unprocessable('Validasi gagal', details));
};
