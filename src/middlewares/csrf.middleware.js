'use strict';

const crypto = require('crypto');
const ApiError = require('../utils/ApiError');

const COOKIE = 'csrf_token';
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Issue a CSRF token cookie (readable by JS) for the double-submit pattern. */
function issueCsrfToken(req, res) {
  let token = req.cookies?.[COOKIE];
  if (!token) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie(COOKIE, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
  }
  return token;
}

/**
 * Double-submit cookie CSRF guard. The client echoes the cookie value in the
 * `x-csrf-token` header; a forged cross-site request cannot read the cookie,
 * so it cannot set a matching header.
 */
function csrfProtection(req, _res, next) {
  if (SAFE.has(req.method)) return next();
  const cookieToken = req.cookies?.[COOKIE];
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(ApiError.forbidden('CSRF token tidak valid'));
  }
  return next();
}

module.exports = { issueCsrfToken, csrfProtection, COOKIE };
