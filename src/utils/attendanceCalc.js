'use strict';

/**
 * Attendance business rules (from the brief):
 *  - 3 office locations; check-in and check-out MUST be at the same location,
 *    otherwise the day is not counted as present.
 *  - Fixed work hours 08:00-17:00, lunch break 12:00-13:00 (unpaid).
 *  - Grace period: lateness <= 15 minutes still counts as on-time.
 *  - Minimum normal work duration is 8 hours; below that the day's status is
 *    "tidak_terpenuhi" and contributes 0 to the monthly attendance.
 */
const WORK = { start: 8 * 60, end: 17 * 60, lunchStart: 12 * 60, lunchEnd: 13 * 60 };
const GRACE_MIN = 15;
const MIN_HOURS = 8;
// Assumption: minimum present days in a month for "Status Hadir = Terpenuhi".
const MIN_ATTENDANCE_DAYS = 19;

function toMinutes(timeStr) {
  if (!timeStr) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(String(timeStr).trim());
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function overlap(aStart, aEnd, bStart, bEnd) {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

/**
 * @returns { durationHours:number(1dp), status:'terpenuhi'|'tidak_terpenuhi' }
 */
function computeDay({ attendanceType, checkin, checkout, checkinLocation, checkoutLocation }) {
  if (attendanceType !== 'hadir') {
    return { durationHours: 0, status: 'tidak_terpenuhi' };
  }
  const inMin = toMinutes(checkin);
  const outMin = toMinutes(checkout);
  if (inMin === null || outMin === null) {
    return { durationHours: 0, status: 'tidak_terpenuhi' };
  }
  // Different locations -> not counted as present.
  if (checkinLocation && checkoutLocation && checkinLocation !== checkoutLocation) {
    return { durationHours: 0, status: 'tidak_terpenuhi' };
  }

  // Late beyond the grace period clamps the effective start to actual check-in.
  const lateMinutes = Math.max(0, inMin - WORK.start);
  const effectiveStart = lateMinutes <= GRACE_MIN ? WORK.start : inMin;
  const effectiveEnd = Math.min(outMin, WORK.end);

  let worked = effectiveEnd - effectiveStart;
  worked -= overlap(effectiveStart, effectiveEnd, WORK.lunchStart, WORK.lunchEnd);
  const hours = Math.max(0, worked) / 60;

  const status = hours >= MIN_HOURS ? 'terpenuhi' : 'tidak_terpenuhi';
  return { durationHours: Math.round(hours * 10) / 10, status };
}

module.exports = { computeDay, MIN_ATTENDANCE_DAYS, WORK, GRACE_MIN, MIN_HOURS };
