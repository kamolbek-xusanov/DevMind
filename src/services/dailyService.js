// Kundalik test xabarlarini 06:00 da yuborish.
// Takrorga qarshi ikki qatlam bor:
//  1) JobRun qulfi — bir vaqtda bitta server nusxasi yuboradi,
//  2) DailyDelivery (user, dayKey) unique — qulf buzilsa ham bir user bir kunda bitta xabar oladi.
const crypto = require('crypto');
const { GrammyError, HttpError } = require('grammy');
const { User, JobRun, DailyDelivery } = require('../models');
const { TEST_SIZE, DAILY_WINDOW_MINUTES, SESSION_STATUS } = require('../config/constants');
const { dailySlot } = require('../utils/time');
const { countQuestions } = require('./selectionService');
const { getDailySession, getOpenSession } = require('./testService');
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

/**
 * Bugungi xabarlarni yuboradi. Istalgancha marta chaqirish xavfsiz.
 * @param {(user, openSession) => Promise} send  bitta foydalanuvchiga xabar yuboradi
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
  // Bugun 06:00 dan keyin ro'yxatdan o'tganlar xabarni ertadan oladi
  const users = User.find({
    dailyEnabled: { $ne: false },
    isBlocked: { $ne: true },
    'selectedCategories.0': { $exists: true },
    createdAt: { $lt: startedAt },
  })
    .select('telegramId selectedCategories')
    .lean()
    .cursor();

  for await (const user of users) {
    if (shouldStop()) break;
    if (Date.now() - renewedAt > LOCK_MS / 4) {
      if (!(await acquireJob(jobId, owner))) break;
      renewedAt = Date.now();
    }

    const key = user.selectedCategories.map(String).sort().join();
    if (!enough.has(key)) enough.set(key, (await countQuestions(user.selectedCategories)) >= TEST_SIZE);
    if (!enough.get(key)) continue;
    if (!(await claimDelivery(user._id, dayKey))) continue;

    if ((await getDailySession(user._id, dayKey))?.status === SESSION_STATUS.COMPLETED) {
      await finishDelivery(user._id, dayKey, 'skipped', { reason: 'done' });
      continue;
    }
    const open = await getOpenSession(user._id);
    try {
      await send(user, open);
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

module.exports = { runDaily, claimDelivery };
