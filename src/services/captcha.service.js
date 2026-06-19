'use strict';

const svgCaptcha = require('svg-captcha');
const signedToken = require('../utils/signedToken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

/**
 * Generate a text captcha. Returns the SVG image plus a stateless signed token
 * that encodes the (lower-cased) answer and an expiry. The client submits the
 * token + the typed answer at login; we verify without server-side storage.
 */
function generate() {
  const cap = svgCaptcha.create({
    size: 5,
    noise: 3,
    color: true,
    ignoreChars: '0o1ilI',
  });
  const token = signedToken.sign(
    { kind: 'captcha', answer: cap.text.toLowerCase() },
    env.captcha.ttlSeconds
  );
  return { image: cap.data, token };
}

/** Throws if the answer does not match the signed token. */
function verify(token, answer) {
  const payload = signedToken.verify(token);
  if (!payload || payload.kind !== 'captcha') {
    throw ApiError.badRequest('Captcha kedaluwarsa, silakan muat ulang');
  }
  if (String(answer || '').trim().toLowerCase() !== payload.answer) {
    throw ApiError.badRequest('Captcha tidak sesuai');
  }
}

module.exports = { generate, verify };
