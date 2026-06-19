'use strict';

/** Wrap an async route handler so thrown errors reach the error middleware. */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/** Standard success envelope. */
const ok = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data });

/** Standard paginated envelope. */
const paginated = (res, { rows, total, page, perPage }, message = 'OK') =>
  res.status(200).json({
    success: true,
    message,
    data: rows,
    meta: {
      total,
      page,
      perPage,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
    },
  });

module.exports = { asyncHandler, ok, paginated };
