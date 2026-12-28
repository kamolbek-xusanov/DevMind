// Kundalik test xabarlarini 06:00 da yuborish.
// Takrorga qarshi ikki qatlam bor:
//  1) JobRun qulfi — bir vaqtda bitta server nusxasi yuboradi,
//  2) DailyDelivery (user, dayKey) unique — qulf buzilsa ham bir user bir kunda bitta xabar oladi.
const crypto = require('crypto');
const { GrammyError, HttpError } = require('grammy');
const { User, JobRun, DailyDelivery } = require('../models');
const { TEST_SIZE, DAILY_WINDOW_MINUTES, SESSION_STATUS } = require('../config/constants');
const { dailySlot, examCycle } = require('../utils/time');
const { countQuestions } = require('./selectionService');
const { getDailySession, getExamSession, getOpenSession, summarize } = require('./testService');
const { setBlocked } = require('./userService');
const logger = require('../utils/logger');

const LOCK_MS = 2 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RETRY_MS = 60 * 1000;
const PAUSE_MS = 50; // sekundiga ~20 xabar (Telegram chegarasi ~30)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Ulanish umuman o'rnatilmagan bo'lsa, xabar aniq ketmagan
const NOT_SENT = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'EHOSTUNREACH', 'ENETUNREACH']);

async function acquireJob(id, owner) {
  const now = new Date();
  try {
    return await JobRun.findOneAndUpdate(
      { _id: id, completedAt: null, $or: [{ lockUntil: null }, { lockUntil: { $lt: now } }, { owner }] },
      { $set: { owner, lockUntil: new Date(now.getTime() + LOCK_MS) } },
      { upsert: true, returnDocument: 'after' }
    ).lean();
  } catch (err) {
    if (err.code === 11000) return null; // boshqa nusxa band qilgan yoki ish tugagan
    throw err;
  }
}

// Xabar yuborish huquqini ATOMIK oladi. Faqat bitta chaqiruv true qaytaradi.
async function claimDelivery(userId, dayKey) {
  try {
    await DailyDelivery.create({ user: userId, dayKey });
    return true;
  } catch (err) {
    if (err.code !== 11000) throw err;
  }
  const retried = await DailyDelivery.findOneAndUpdate(
    { user: userId, dayKey, status: 'failed', attempts: { $lt: MAX_ATTEMPTS }, nextAttemptAt: { $lte: new Date() } },
    { $set: { status: 'sending' }, $inc: { attempts: 1 } }
  );
  return Boolean(retried);
}

const finishDelivery = (userId, dayKey, status, extra = {}) =>
  DailyDelivery.updateOne({ user: userId, dayKey }, { $set: { status, ...extra } });

// Yuborishdagi xatoni tasniflaydi
async function handleSendError(user, dayKey, err) {
  if (err instanceof GrammyError) {
    if (err.error_code === 403 || (err.error_code === 400 && /chat not found/i.test(err.description))) {
      await setBlocked(user.telegramId);
      return finishDelivery(user._id, dayKey, 'skipped', { reason: 'blocked' });
    }
    const wait = (err.parameters?.retry_after || 0) * 1000;
    await finishDelivery(user._id, dayKey, 'failed', {
      reason: err.description,
      nextAttemptAt: new Date(Date.now() + Math.max(wait, RETRY_MS)),
    });
    if (wait) await sleep(Math.min(wait, 30000));
    return undefined;
  }
  if (err instanceof HttpError && NOT_SENT.has(err.error?.code)) {
    return finishDelivery(user._id, dayKey, 'failed', {
      reason: err.error.code,
      nextAttemptAt: new Date(Date.now() + RETRY_MS),
    });
  }
  // Javob yo'qolgan bo'lishi mumkin: holat "sending" qoladi va qayta yuborilmaydi
  logger.error(`Kundalik xabar holati noma'lum (user ${user._id}):`, err.message);
  return DailyDelivery.updateOne({ user: user._id, dayKey }, { $set: { reason: 'unknown' } });
}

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
  return getInviteInfo(user, slot, (await countQuestions(user.selectedCategories)) >= TEST_SIZE);
}

/**
 * Bugungi xabarlarni yuboradi. Istalgancha marta chaqirish xavfsiz.
 * @param {(user, info) => Promise} send  bitta foydalanuvchiga xabar yuboradi
 * @returns {Promise<null | {dayKey, sent: number, completed: boolean}>} null: hozir ish yo'q
 */
async function runDaily({ send, now = new Date(), timezone, shouldStop = () => false }) {
  const { dayKey, minutesSince, startedAt } = dailySlot(now, timezone);
  if (minutesSince > DAILY_WINDOW_MINUTES) return null;

  const jobId = `daily:${dayKey}`;
  const owner = crypto.randomUUID();
  if (!(await acquireJob(jobId, owner))) return null;

  let sent = 0;
  let renewedAt = Date.now();
  const enough = new Map(); // yo'nalishlar to'plami -> savol yetarlimi
  // Bugun 06:00 dan keyin ro'yxatdan o'tganlar xabarni ertadan oladi.
  // Yo'nalish tanlamaganlarga ham yuboriladi: xabardagi tugma tanlash oynasini ochadi.
  const users = User.find({
    dailyEnabled: { $ne: false },
    isBlocked: { $ne: true },
    createdAt: { $lt: startedAt },
  })
    .select('telegramId firstName selectedCategories createdAt')
    .lean()
    .cursor();

  for await (const user of users) {
    if (shouldStop()) break;
    if (Date.now() - renewedAt > LOCK_MS / 4) {
      if (!(await acquireJob(jobId, owner))) break;
      renewedAt = Date.now();
    }

    const selected = user.selectedCategories || [];
    const key = selected.map(String).sort().join();
    if (!enough.has(key)) enough.set(key, (await countQuestions(selected)) >= TEST_SIZE);
    if (!(await claimDelivery(user._id, dayKey))) continue;

    const info = await getInviteInfo(user, { dayKey, startedAt, timezone }, enough.get(key));
    // Kundalik test bajarilgan bo'lsa, xabar faqat bugun katta test ochilgan bo'lsa kerak
    info.dailyDone = (await getDailySession(user._id, dayKey))?.status === SESSION_STATUS.COMPLETED;
    if (info.dailyDone && !info.exam) {
      await finishDelivery(user._id, dayKey, 'skipped', { reason: 'done' });
      continue;
    }
    try {
      await send(user, info);
    } catch (err) {
      await handleSendError(user, dayKey, err);
      continue;
    }
    await finishDelivery(user._id, dayKey, 'sent');
    sent++;
    await sleep(PAUSE_MS);
  }

  const retry = await DailyDelivery.exists({ dayKey, status: 'failed', attempts: { $lt: MAX_ATTEMPTS } });
  const completed = !retry && !shouldStop();
  await JobRun.updateOne(
    { _id: jobId, owner },
    { $set: { lockUntil: null, ...(completed && { completedAt: new Date() }) } }
  );
  return { dayKey, sent, completed };
}

module.exports = { runDaily, previewInvite, claimDelivery };
