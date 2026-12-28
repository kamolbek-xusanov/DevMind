// Rejali xabarlarni ko'p odamga yuborish: kundalik test, haftalik hisobot, admin xulosasi.
// Takrorga qarshi ikki qatlam bor:
//  1) JobRun qulfi — bir vaqtda bitta server nusxasi yuboradi,
//  2) DailyDelivery (user, dayKey) unique — qulf buzilsa ham bir user bitta xabarni ikki marta olmaydi.
// dayKey bu yerda xabar kaliti: kundalik testda "2027-01-03", boshqalarida "weekly:2027-01-03".
// Shu tufayli eski unique indeks o'zgarmadi va bazani ko'chirish kerak bo'lmadi.
const crypto = require('crypto');
const { GrammyError, HttpError } = require('grammy');
const { User, JobRun, DailyDelivery } = require('../models');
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
async function claimDelivery(userId, key) {
  try {
    await DailyDelivery.create({ user: userId, dayKey: key });
    return true;
  } catch (err) {
    if (err.code !== 11000) throw err;
  }
  const retried = await DailyDelivery.findOneAndUpdate(
    { user: userId, dayKey: key, status: 'failed', attempts: { $lt: MAX_ATTEMPTS }, nextAttemptAt: { $lte: new Date() } },
    { $set: { status: 'sending' }, $inc: { attempts: 1 } }
  );
  return Boolean(retried);
}

const finishDelivery = (userId, key, status, extra = {}) =>
  DailyDelivery.updateOne({ user: userId, dayKey: key }, { $set: { status, ...extra } });

// Yuborishdagi xatoni tasniflaydi
async function handleSendError(user, key, err) {
  if (err instanceof GrammyError) {
    if (err.error_code === 403 || (err.error_code === 400 && /chat not found/i.test(err.description))) {
      await setBlocked(user.telegramId);
      return finishDelivery(user._id, key, 'skipped', { reason: 'blocked' });
    }
    const wait = (err.parameters?.retry_after || 0) * 1000;
    await finishDelivery(user._id, key, 'failed', {
      reason: err.description,
      nextAttemptAt: new Date(Date.now() + Math.max(wait, RETRY_MS)),
    });
    if (wait) await sleep(Math.min(wait, 30000));
    return undefined;
  }
  if (err instanceof HttpError && NOT_SENT.has(err.error?.code)) {
    return finishDelivery(user._id, key, 'failed', {
      reason: err.error.code,
      nextAttemptAt: new Date(Date.now() + RETRY_MS),
    });
  }
  // Javob yo'qolgan bo'lishi mumkin: holat "sending" qoladi va qayta yuborilmaydi
  logger.error(`Xabar holati noma'lum (${key}, user ${user._id}):`, err.message);
  return DailyDelivery.updateOne({ user: user._id, dayKey: key }, { $set: { reason: 'unknown' } });
}

/**
 * Bitta rejali ishni bajaradi. Istalgancha marta chaqirish xavfsiz.
 * @param {string} jobId   qulf nomi, masalan "daily:2027-01-03"
 * @param {string} key     xabar kaliti (user bilan birga unique)
 * @param {object} filter  kimga yuboriladi (User so'rovi)
 * @param {(user) => Promise<{skip: string} | object>} prepare  xabar ma'lumoti yoki o'tkazib yuborish sababi
 * @param {(user, info) => Promise} send  bitta foydalanuvchiga xabar yuboradi
 * @returns {Promise<null | {sent: number, completed: boolean}>} null: hozir ish yo'q
 */
async function runDelivery({ jobId, key, filter, prepare, send, shouldStop = () => false }) {
  const owner = crypto.randomUUID();
  if (!(await acquireJob(jobId, owner))) return null;

  let sent = 0;
  let renewedAt = Date.now();
  const users = User.find({ ...filter, isBlocked: { $ne: true } })
    .select('telegramId firstName selectedCategories createdAt lastActiveAt')
    .lean()
    .cursor();

  for await (const user of users) {
    if (shouldStop()) break;
    if (Date.now() - renewedAt > LOCK_MS / 4) {
      if (!(await acquireJob(jobId, owner))) break;
      renewedAt = Date.now();
    }
    if (!(await claimDelivery(user._id, key))) continue;

    let info;
    try {
      info = await prepare(user);
    } catch (err) {
      // Xabar aniq ketmagan: "sending" da qolib ketmasin, keyinroq qayta uriniladi
      logger.error(`Xabar tayyorlanmadi (${key}, user ${user._id}):`, err.message);
      await finishDelivery(user._id, key, 'failed', { reason: 'prepare', nextAttemptAt: new Date(Date.now() + RETRY_MS) });
      continue;
    }
    if (info.skip) {
      await finishDelivery(user._id, key, 'skipped', { reason: info.skip });
      continue;
    }
    try {
      await send(user, info);
    } catch (err) {
      await handleSendError(user, key, err);
      continue;
    }
    await finishDelivery(user._id, key, 'sent');
    sent++;
    await sleep(PAUSE_MS);
  }

  const retry = await DailyDelivery.exists({ dayKey: key, status: 'failed', attempts: { $lt: MAX_ATTEMPTS } });
  const completed = !retry && !shouldStop();
  await JobRun.updateOne(
    { _id: jobId, owner },
    { $set: { lockUntil: null, ...(completed && { completedAt: new Date() }) } }
  );
  return { sent, completed };
}

module.exports = { runDelivery };
