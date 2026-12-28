// Admin uchun kunlik xulosa: har kuni 21:00 da kunning raqamlari va e'tibor talab qiladigan ishlar.
const { User, Question, TestSession, DailyDelivery, JobRun } = require('../models');
const { QUESTION_STATUS, SESSION_STATUS, TEST_SIZE, DIGEST_START_MINUTE, DIGEST_WINDOW_MINUTES } = require('../config/constants');
const { slotAt, dailySlot } = require('../utils/time');
const { recentErrors } = require('../utils/logger');
const { getCategoryStats } = require('./adminService');
const { runDelivery } = require('./deliveryService');

const DAY_MS = 24 * 3600 * 1000;

async function getDeliveryStats(dayKey) {
  const [job, rows] = await Promise.all([
    JobRun.findById(`daily:${dayKey}`).lean(),
    DailyDelivery.aggregate([{ $match: { dayKey } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  const count = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  return { finished: Boolean(job?.completedAt), sent: count.sent || 0, failed: count.failed || 0, unknown: count.sending || 0 };
}

// Oxirgi 24 soat. attention — admin bajarishi kerak bo'lgan ishlar (bo'sh bo'lsa, hammasi joyida)
async function getDigest(now, timezone) {
  const since = new Date(now.getTime() - DAY_MS);
  const [newUsers, activeUsers, completed, drafts, categories, daily] = await Promise.all([
    User.countDocuments({ createdAt: { $gte: since } }),
    User.countDocuments({ lastActiveAt: { $gte: since } }),
    TestSession.countDocuments({ status: SESSION_STATUS.COMPLETED, completedAt: { $gte: since } }),
    Question.countDocuments({ status: QUESTION_STATUS.DRAFT }),
    getCategoryStats(),
    getDeliveryStats(dailySlot(now, timezone).dayKey),
  ]);
  const errors = recentErrors.filter((e) => e.at >= since).length;
  const names = (list) => list.map((c) => c.name).join(', ');
  const short = categories.filter((c) => c.isActive && c.questions < TEST_SIZE);
  const ready = categories.filter((c) => !c.isActive && c.questions >= TEST_SIZE);

  const attention = [];
  if (!daily.finished) attention.push('06:00 dagi kundalik xabar yuborilmagan yoki tugamagan.');
  if (daily.failed) attention.push(`${daily.failed} ta kundalik xabar yetib bormadi.`);
  if (errors) attention.push(`${errors} ta xato yozilgan. Batafsil: «Tizim holati».`);
  if (short.length) attention.push(`Savol yetishmaydi (${TEST_SIZE} tadan kam): ${names(short)}.`);
  if (ready.length) attention.push(`Savoli yetarli, lekin yopiq: ${names(ready)}.`);
  if (drafts) attention.push(`${drafts} ta qoralama savol tekshirishni kutyapti.`);

  return { at: now, newUsers, activeUsers, completed, daily, attention };
}

async function runDigest({ send, now = new Date(), timezone, adminIds, shouldStop, doneKey }) {
  const { dayKey, minutesSince } = slotAt(now, timezone, DIGEST_START_MINUTE);
  const key = `admin:${dayKey}`;
  if (adminIds.length === 0 || minutesSince > DIGEST_WINDOW_MINUTES || key === doneKey) return null;

  let digest; // hamma admin uchun bir xil, bir marta hisoblanadi
  const result = await runDelivery({
    jobId: key,
    key,
    // Botga hech yozmagan admin User kolleksiyasida yo'q: Telegram unga birinchi bo'lib yozishga ruxsat bermaydi
    filter: { telegramId: { $in: adminIds } },
    prepare: async () => (digest ??= await getDigest(now, timezone)),
    send,
    shouldStop,
  });
  return result && { key, ...result };
}

module.exports = { runDigest, getDigest };
