// Sana hisoblari. Server qaysi vaqt zonasida turganidan qat'i nazar, `timeZone` bo'yicha ishlaydi.
const { DAILY_START_MINUTE, EXAM_EVERY_DAYS } = require('../config/constants');

const MINUTE = 60 * 1000;
const DAY_MINUTES = 24 * 60;
const DAY = DAY_MINUTES * MINUTE;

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
 * Har kuni `startMinute` da boshlanadigan davr (masalan, 06:00 yoki 20:00).
 * dayKey       — "YYYY-MM-DD", shu daqiqada almashadi
 * minutesSince — davr boshidan beri o'tgan daqiqalar
 * startedAt    — davr boshining aniq vaqti
 */
function slotAt(now, timeZone, startMinute) {
  const p = localParts(now, timeZone);
  const minutesSince = (Number(p.hour) * 60 + Number(p.minute) - startMinute + DAY_MINUTES) % DAY_MINUTES;
  const startedAt = new Date(Math.floor(now.getTime() / MINUTE) * MINUTE - minutesSince * MINUTE);
  const s = localParts(startedAt, timeZone);
  return { dayKey: `${s.year}-${s.month}-${s.day}`, minutesSince, startedAt };
}

// Kundalik test kuni: 06:00 da almashadi
const dailySlot = (now, timeZone) => slotAt(now, timeZone, DAILY_START_MINUTE);

// Hafta kuni: 0 — yakshanba, 1 — dushanba ...
const weekdayOf = (dayKey) => new Date(dayKey).getUTCDay();

// "2026-12-25" + 10 -> "2027-01-04". Kun kaliti vaqt zonasiga bog'liq emas, shuning uchun UTC'da hisoblanadi
const addDays = (dayKey, days) => new Date(Date.parse(dayKey) + days * DAY).toISOString().slice(0, 10);

/**
 * Foydalanuvchining katta test davri. Alohida jadval yo'q: hammasi qo'shilgan kundan hisoblanadi.
 * number      — hozir ochiq katta test raqami, 0: birinchisi hali ochilmagan
 * opensToday  — shu test aynan bugun ochildi
 * nextDayKey  — keyingisi ochiladigan kun. O'shangacha hozirgisini yechish mumkin
 */
function examCycle(joinedAt, now, timeZone) {
  const joined = dailySlot(joinedAt, timeZone).dayKey;
  const days = Math.max(0, Math.round((Date.parse(dailySlot(now, timeZone).dayKey) - Date.parse(joined)) / DAY));
  const number = Math.floor(days / EXAM_EVERY_DAYS);
  return {
    number,
    opensToday: number > 0 && days % EXAM_EVERY_DAYS === 0,
    nextDayKey: addDays(joined, (number + 1) * EXAM_EVERY_DAYS),
  };
}

// "2026-12-24" -> "24.12.2026"
const formatDayKey = (dayKey) => dayKey.split('-').reverse().join('.');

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

module.exports = { slotAt, dailySlot, weekdayOf, addDays, examCycle, formatDayKey, formatDate, formatDateTime };
