'use strict';

const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function notFound(req, res, next) {
  next(ApiError.notFound(`Rute tidak ditemukan: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  // Map known DB errors to friendly messages.
  if (err && err.code === 'ER_DUP_ENTRY') {
    err = ApiError.conflict('Data duplikat: nilai unik sudah digunakan');
  }
  if (err && (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR')) {
    err = new ApiError(503, 'Koneksi database gagal');
  }

  const statusCode = err.statusCode || 500;
  const payload = {
    success: false,
    message: err.isOperational ? err.message : 'Terjadi kesalahan pada server',
  };
  if (err.details) payload.errors = err.details;
  if (!env.isProd && statusCode >= 500) {
    payload.stack = err.stack;
    // eslint-disable-next-line no-console
    console.error(err);
  }
  res.status(statusCode).json(payload);
}

module.exports = { notFound, errorHandler };
