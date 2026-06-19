'use strict';

/**
 * Strip angle-bracket tags and control characters from a string to mitigate
 * stored XSS. Applied recursively to request bodies by the sanitize middleware.
 * Output is also HTML-escaped at render time on the frontend (Vue escapes by
 * default); this is defence-in-depth at the input boundary.
 */
function cleanString(value) {
  if (typeof value !== 'string') return value;
  return value
    .replace(/<\/?[^>]*>/g, '') // drop HTML tags
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // control chars
    .trim();
}

function sanitizeDeep(value) {
  if (Array.isArray(value)) return value.map(sanitizeDeep);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitizeDeep(v);
    return out;
  }
  return cleanString(value);
}

module.exports = { cleanString, sanitizeDeep };
