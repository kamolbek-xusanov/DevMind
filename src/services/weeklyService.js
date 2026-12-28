// Haftalik hisobot: yakshanba 20:00 da, shu hafta kamida bitta savolga javob berganlarga.
const { TestSession } = require('../models');
const {
  SESSION_STATUS, WEEKLY_WEEKDAY, WEEKLY_START_MINUTE, WEEKLY_WINDOW_MINUTES, WEAK_MIN_ANSWERS, WEAK_BELOW,
} = require('../config/constants');
const { slotAt, addDays, weekdayOf } = require('../utils/time');
const { percentOf } = require('../utils/level');
const { runDelivery } = require('./deliveryService');

const WEEK_MS = 7 * 24 * 3600 * 1000;

// [from, to) oralig'idagi javoblar, mavzular bo'yicha
const answersByTopic = (userId, from, to) =>
  TestSession.aggregate([
    { $match: { user: userId, updatedAt: { $gte: from } } },
    { $unwind: '$items' },
    { $match: { 'items.answeredAt': { $gte: from, $lt: to } } },
    {
      $group: {
        _id: { category: '$items.categoryName', topic: '$items.topicName' },
        answered: { $sum: 1 },
        correct: { $sum: { $cond: ['$items.isCorrect', 1, 0] } },
      },
    },
  ]);

const totalOf = (topics) => {
  const answered = topics.reduce((sum, t) => sum + t.answered, 0);
  const correct = topics.reduce((sum, t) => sum + t.correct, 0);
  return { answered, correct, percent: percentOf(correct, answered) };
};

/**
 * Oxirgi 7 kunlik hisobot.
 * @param {string} dayKey  haftaning oxirgi kuni, kundalik testlar shu bilan birga 7 kun uchun sanaladi
 * @returns previous: undan oldingi 7 kun natijasi, javob bo'lmagan bo'lsa null
 */
async function getWeeklyReport(userId, { dayKey, end }) {
  const start = new Date(end.getTime() - WEEK_MS);
  const [topics, before, completed, dailyDays] = await Promise.all([
    answersByTopic(userId, start, end),
    answersByTopic(userId, new Date(start.getTime() - WEEK_MS), start),
    TestSession.countDocuments({ user: userId, status: SESSION_STATUS.COMPLETED, completedAt: { $gte: start, $lt: end } }),
    TestSession.countDocuments({
      user: userId,
      status: SESSION_STATUS.COMPLETED,
      dayKey: { $gte: addDays(dayKey, -6), $lte: dayKey }, // "YYYY-MM-DD" matn sifatida ham to'g'ri tartiblanadi
    }),
  ]);
  const previous = totalOf(before);
  return {
    from: addDays(dayKey, -6),
    to: dayKey,
    ...totalOf(topics),
    completed,
    dailyDays,
    previous: previous.answered ? previous : null,
    weak: topics
      .map((t) => ({ ...t._id, percent: percentOf(t.correct, t.answered), answered: t.answered }))
      .filter((t) => t.answered >= WEAK_MIN_ANSWERS && t.percent < WEAK_BELOW)
      .sort((a, b) => a.percent - b.percent || b.answered - a.answered)
      .slice(0, 3),
  };
}

// Hozirgi paytgacha bo'lgan 7 kun (admin panelidagi sinov hisoboti)
const previewWeekly = (user, timezone, now = new Date()) =>
  getWeeklyReport(user._id, { dayKey: slotAt(now, timezone, 0).dayKey, end: now });

async function runWeekly({ send, now = new Date(), timezone, shouldStop, doneKey }) {
  const { dayKey, minutesSince, startedAt } = slotAt(now, timezone, WEEKLY_START_MINUTE);
  if (weekdayOf(dayKey) !== WEEKLY_WEEKDAY || minutesSince > WEEKLY_WINDOW_MINUTES) return null;

  const key = `weekly:${dayKey}`;
  if (key === doneKey) return null;
  const result = await runDelivery({
    jobId: key,
    key,
    // Butun hafta kirmagan odam uchun hisobot hisoblanmaydi
    filter: { weeklyEnabled: { $ne: false }, lastActiveAt: { $gte: new Date(startedAt.getTime() - WEEK_MS) } },
    async prepare(user) {
      const report = await getWeeklyReport(user._id, { dayKey, end: startedAt });
      return report.answered ? report : { skip: 'idle' };
    },
    send,
    shouldStop,
  });
  return result && { key, ...result };
}

module.exports = { runWeekly, previewWeekly, getWeeklyReport };
