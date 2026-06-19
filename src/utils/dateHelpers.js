'use strict';

/** Human "masa kerja" string from a join date, e.g. "5 tahun 2 bulan". */
function tenureFromMonths(months) {
  if (months === null || months === undefined) return '-';
  const m = Math.max(0, Math.floor(months));
  const years = Math.floor(m / 12);
  const rem = m % 12;
  if (years === 0) return `${rem} bulan`;
  if (rem === 0) return `${years} tahun`;
  return `${years} tahun ${rem} bulan`;
}

/** Age in years from a birth date string (YYYY-MM-DD). */
function ageFromBirthDate(birthDate) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const mo = now.getMonth() - b.getMonth();
  if (mo < 0 || (mo === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

const EMPLOYMENT_LABELS = { pkwtt: 'PKWTT', pkwt: 'PKWT', magang: 'Magang' };

module.exports = { tenureFromMonths, ageFromBirthDate, EMPLOYMENT_LABELS };
