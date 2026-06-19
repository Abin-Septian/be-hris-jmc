'use strict';

const bcrypt = require('bcryptjs');

const PASSWORD_RULES = {
  minLength: 8,
  // No spaces, >=1 uppercase, >=1 lowercase, >=1 special char.
};

/** Validate a plaintext password against the brief's rules. Returns string[] of errors. */
function validatePassword(pw) {
  const errors = [];
  if (typeof pw !== 'string' || pw.length < PASSWORD_RULES.minLength) {
    errors.push('Password minimal 8 karakter');
  }
  if (/\s/.test(pw || '')) errors.push('Password tidak boleh mengandung spasi');
  if (!/[A-Z]/.test(pw || '')) errors.push('Password harus memiliki minimal 1 huruf besar');
  if (!/[a-z]/.test(pw || '')) errors.push('Password harus memiliki minimal 1 huruf kecil');
  if (!/[^A-Za-z0-9]/.test(pw || '')) errors.push('Password harus memiliki minimal 1 karakter khusus');
  return errors;
}

/** Generate a random password that satisfies the rules. */
function generatePassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const special = '!@#$%^&*?-_';
  const all = upper + lower + digits + special;
  const pick = (set) => set[Math.floor(Math.random() * set.length)];

  let chars = [pick(upper), pick(lower), pick(digits), pick(special)];
  for (let i = chars.length; i < length; i++) chars.push(pick(all));
  // Fisher-Yates shuffle so required chars are not always at the front.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

const hashPassword = (pw) => bcrypt.hash(pw, 10);
const verifyPassword = (pw, hash) => bcrypt.compare(pw, hash);

module.exports = {
  PASSWORD_RULES,
  validatePassword,
  generatePassword,
  hashPassword,
  verifyPassword,
};
