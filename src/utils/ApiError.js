'use strict';

/** Operational error carrying an HTTP status and optional field details. */
class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }

  static badRequest(msg = 'Permintaan tidak valid', details) {
    return new ApiError(400, msg, details);
  }
  static unauthorized(msg = 'Tidak terautentikasi') {
    return new ApiError(401, msg);
  }
  static forbidden(msg = 'Akses ditolak') {
    return new ApiError(403, msg);
  }
  static notFound(msg = 'Data tidak ditemukan') {
    return new ApiError(404, msg);
  }
  static conflict(msg = 'Data sudah ada') {
    return new ApiError(409, msg);
  }
  static unprocessable(msg = 'Validasi gagal', details) {
    return new ApiError(422, msg, details);
  }
}

module.exports = ApiError;
