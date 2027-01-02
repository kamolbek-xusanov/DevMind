// Kundalik test xabari: 06:00 da kimga va qanday ma'lumot bilan boradi.
// Yuborish va takrordan himoya deliveryService.js da.
const { TEST_SIZE, DAILY_WINDOW_MINUTES, SESSION_STATUS } = require('../config/constants');
const { slotAt, dailySlot, examCycle } = require('../utils/time');
const { countQuestions } = require('./selectionService');
const { PersonalQuestion } = require('../models');
const { getDailySession, getExamSession, getOpenSession, summarize } = require('./testService');
const { runDelivery } = require('./deliveryService');

// Bugun ochilgan va hali boshlanmagan katta test raqami (yo'q bo'lsa null)
async function getNewExam(user, slot) {
  const { number, opensToday } = examCycle(user.createdAt, slot.startedAt, slot.timezone);
  return opensToday && !(await getExamSession(user._id, number)) ? number : null;
}

// Xabar matni uchun kerakli ma'lumot: ochiq test, tanlov yetarlimi, kechagi natija, bugungi katta test
async function getInviteInfo(user, slot, hasQuestions) {
  const yesterdayKey = dailySlot(new Date(slot.startedAt.getTime() - 60 * 60 * 1000), slot.timezone).dayKey;
  const [open, yesterday, exam] = await Promise.all([
    getOpenSession(user._id),
    getDailySession(user._id, yesterdayKey),
    getNewExam(user, slot),
  ]);
  return {
    open: Boolean(open),
    needsCategories: !hasQuestions,
    dayKey: slot.dayKey,
    exam,
    yesterday: yesterday?.status === SESSION_STATUS.COMPLETED ? summarize(yesterday) : null,
  };
}

// Bitta foydalanuvchi uchun hozirgi xabar ma'lumoti (admin panelidagi sinov xabari)
async function previewInvite(user, timezone) {
  const slot = { ...dailySlot(new Date(), timezone), timezone };
  return getInviteInfo(user, slot, (await countQuestions(user.selectedCategories, user.telegramId)) >= TEST_SIZE);
}

/**
 * Bugungi xabarlarni yuboradi.
 * @param {string} [doneKey]  tugagani ma'lum kun: bazaga so'rov yuborilmaydi
 * @returns {Promise<null | {key, sent: number, completed: boolean}>} null: hozir ish yo'q
 */
async function runDaily({ send, now = new Date(), timezone, shouldStop, doneKey }) {
  const slot = { ...dailySlot(now, timezone), timezone };
  const { dayKey } = slot;
  if (slot.minutesSince > DAILY_WINDOW_MINUTES || dayKey === doneKey) return null;

  // Bugun (00:00 dan beri) botga kirgan odamga eslatma kerak emas
  const today = slotAt(now, timezone, 0).startedAt;

  const enough = new Map(); // yo'nalishlar to'plami -> savol yetarlimi
  const owners = new Set(await PersonalQuestion.distinct('ownerId')); // ularda natija boshqacha, alohida eslab qolinadi
  async function prepare(user) {
    if (user.lastActiveAt >= today) return { skip: 'active' };

    const selected = user.selectedCategories || [];
    const key = (owners.has(user.telegramId) ? `${user.telegramId}:` : '') + selected.map(String).sort().join();
    if (!enough.has(key)) enough.set(key, (await countQuestions(selected, user.telegramId)) >= TEST_SIZE);

    const info = await getInviteInfo(user, slot, enough.get(key));
    // Kundalik test bajarilgan bo'lsa, xabar faqat bugun katta test ochilgan bo'lsa kerak
    info.dailyDone = (await getDailySession(user._id, dayKey))?.status === SESSION_STATUS.COMPLETED;
    return info.dailyDone && !info.exam ? { skip: 'done' } : info;
  }

  const result = await runDelivery({
    jobId: `daily:${dayKey}`,
    key: dayKey,
    // Bugun 06:00 dan keyin ro'yxatdan o'tganlar xabarni ertadan oladi.
    // Yo'nalish tanlamaganlarga ham yuboriladi: xabardagi tugma tanlash oynasini ochadi.
    filter: { dailyEnabled: { $ne: false }, createdAt: { $lt: slot.startedAt } },
    prepare,
    send,
    shouldStop,
  });
  return result && { key: dayKey, ...result };
}

module.exports = { runDaily, previewInvite };
