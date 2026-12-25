// Sana hisoblari. Server qaysi vaqt zonasida turganidan qat'i nazar, `timeZone` bo'yicha ishlaydi.
const { DAILY_START_MINUTE } = require('../config/constants');

const MINUTE = 60 * 1000;
const DAY_MINUTES = 24 * 60;

function localParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date);
  return Object.fromEntries(parts.map((p) => [p.type, p.value]));
}

/**
 * Berilgan paytga tegishli kundalik test kuni.
 * dayKey       — "YYYY-MM-DD", 06:00 da almashadi
 * minutesSince — shu kunning 06:00 idan beri o'tgan daqiqalar
 * startedAt    — shu 06:00 ning aniq vaqti
 */
function dailySlot(now, timeZone) {
  const p = localParts(now, timeZone);
  const minutesSince = (Number(p.hour) * 60 + Number(p.minute) - DAILY_START_MINUTE + DAY_MINUTES) % DAY_MINUTES;
  const startedAt = new Date(Math.floor(now.getTime() / MINUTE) * MINUTE - minutesSince * MINUTE);
  const s = localParts(startedAt, timeZone);
  return { dayKey: `${s.year}-${s.month}-${s.day}`, minutesSince, startedAt };
}

// "24.12.2026"
function formatDate(date, timeZone) {
  const p = localParts(date, timeZone);
  return `${p.day}.${p.month}.${p.year}`;
}

// "24.12.2026 18:05"
function formatDateTime(date, timeZone) {
  const p = localParts(date, timeZone);
  return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
}

module.exports = { dailySlot, formatDate, formatDateTime };
