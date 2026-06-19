'use strict';

const { sanitizeDeep } = require('../utils/sanitize');

/**
 * Recursively strip HTML tags / control chars from string inputs in the
 * request body. Query/params are read-only getters in Express 5-style, so we
 * mutate body only (the layer that reaches the database).
 */
module.exports = function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeDeep(req.body);
  }
  next();
};
