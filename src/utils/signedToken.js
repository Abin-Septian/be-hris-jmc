'use strict';

const crypto = require('crypto');
const env = require('../config/env');

/**
 * Stateless, tamper-proof short-lived token: base64url(JSON payload).HMAC.
 * Used for the captcha challenge so we don't need server-side captcha storage.
 */
function sign(payload, ttlSeconds) {
  const body = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const data = Buffer.from(JSON.stringify(body)).toString('base64url');
  const mac = crypto
    .createHmac('sha256', env.jwt.secret)
    .update(data)
    .digest('base64url');
  return `${data}.${mac}`;
}

function verify(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [data, mac] = token.split('.');
  const expected = crypto
    .createHmac('sha256', env.jwt.secret)
    .update(data)
    .digest('base64url');
  if (
    mac.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
  ) {
    return null;
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

module.exports = { sign, verify };
