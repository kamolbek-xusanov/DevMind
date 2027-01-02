// Test mantig'i. Har bir so'rov sessiya _id VA user _id bilan cheklanadi,
// shuning uchun bir foydalanuvchi boshqasining testiga ta'sir qila olmaydi.
const { Question, Topic, TestSession, User } = require('../models');
const { hasOwnQuestions, listCandidates } = require('./personalQuestionService');
const { getHistory, readAbility } = require('./statsService');
const { pickQuestions } = require('./pickService');
const { mixFor, EQUAL_MIX } = require('../utils/ability');
const { TEST_SIZE, EXAM_SIZE, QUESTION_STATUS, SESSION_STATUS, SESSION_TYPE } = require('../config/constants');

const { IN_PROGRESS, COMPLETED } = SESSION_STATUS;

const getOpenSession = (userId) => TestSession.findOne({ user: userId, status: IN_PROGRESS }).lean();

const getDailySession = (userId, dayKey) => TestSession.findOne({ user: userId, dayKey }).lean();

const getExamSession = (userId, examNumber) => TestSession.findOne({ user: userId, examNumber }).lean();

const getSession = (userId, sessionId) => TestSession.findOne({ _id: sessionId, user: userId }).lean();

// Tarix -> questionId: { count: necha marta chiqqan, last: oxirgi testning vaqti, isCorrect: oxirgi javob }
function readUsage(history) {
  const usage = new Map();
  for (const h of history) {
    const id = String(h.question);
    const seen = usage.get(id);
    if (seen) seen.count++;
    else usage.set(id, { count: 1, last: h.testAt.getTime(), isCorrect: h.isCorrect === true }); // ro'yxatda yangisi oldin
  }
  return usage;
}

// Katta test takrorlash uchun: oxirgi marta xato qilingan savollar yangi savollardan ham oldin olinadi
function mistakesFirst(usage) {
  for (const [id, u] of usage) if (!u.isCorrect) usage.set(id, { ...u, count: -1 });
  return usage;
}

const toItem = (q) => ({
  question: q._id,
  questionVersion: q.version,
  categoryName: q.category.name,
  topicName: q.topic.name,
  difficulty: q.difficulty,
  text: q.text,
  options: q.options,
  correctIndex: q.correctIndex,
  explanation: q.explanation,
});

// Shu kunning kundalik testi yoki shu raqamli katta test avval yaratilganmi
async function findExisting(userId, { dayKey, examNumber }) {
  const session = examNumber ? await getExamSession(userId, examNumber) : dayKey ? await getDailySession(userId, dayKey) : null;
  return session && { type: examNumber ? 'exam_exists' : 'daily_exists', session };
}

// Faol mavzulardagi faol umumiy savollar
async function findShared(categoryIds) {
  const topics = await Topic.find({ category: { $in: categoryIds }, isActive: true }).select('_id').lean();
  return Question.find({
    category: { $in: categoryIds },
    topic: { $in: topics.map((t) => t._id) },
    status: QUESTION_STATUS.ACTIVE,
  })
    .populate('category', 'name')
    .populate('topic', 'name')
    .lean();
}

// Shaxsiy savoli bor odamga faqat o'zinikilar, qolganlarga umumiy savollar
async function findCandidates(userId, categories) {
  const user = await User.findById(userId).select('telegramId').lean();
  if (user && (await hasOwnQuestions(user.telegramId))) return listCandidates(user.telegramId, categories);
  return findShared(categories.map((c) => c._id));
}

/**
 * Daraja hali noma'lum bo'lsa, qaysi tugma bosilganidan qat'i nazar boshlang'ich test yaratiladi:
 * unda oson, o'rta va qiyin savollar teng. Keyingi testlar har bir yo'nalishdagi darajaga moslanadi.
 * @param {import('mongoose').Types.ObjectId} userId
 * @param {object[]} categories  tanlangan va faol yo'nalishlar
 * @param {string} [options.dayKey]      berilsa, shu kunning kundalik testi yaratiladi
 * @param {number} [options.examNumber]  berilsa, shu raqamli katta test yaratiladi (savol yetmasa, 50 tadan kam)
 * @returns {{type: 'open'|'started', session} | {type: 'daily_exists'|'exam_exists', session} | {type: 'no_categories'} | {type: 'not_enough', available, missing}}
 */
async function startTest(userId, categories, { dayKey, examNumber } = {}) {
  const open = await getOpenSession(userId);
  if (open) return { type: 'open', session: open };
  const existing = await findExisting(userId, { dayKey, examNumber });
  if (existing) return existing;
  if (categories.length === 0) return { type: 'no_categories' };

  const candidates = await findCandidates(userId, categories);
  if (candidates.length < TEST_SIZE) {
    return { type: 'not_enough', available: candidates.length, missing: TEST_SIZE - candidates.length };
  }

  const history = await getHistory(userId);
  const { isPlaced, score, scoreOf } = readAbility(history);
  const mixOf = (category) => (isPlaced ? mixFor(scoreOf(category) ?? score) : EQUAL_MIX);
  const isExam = isPlaced && Boolean(examNumber);
  const usage = isExam ? mistakesFirst(readUsage(history)) : readUsage(history);
  const items = pickQuestions(candidates, usage, isExam ? EXAM_SIZE : TEST_SIZE, mixOf).map(toItem);
  if (!isPlaced) items.sort((a, b) => a.difficulty - b.difficulty); // osondan qiyinga

  let kind = {};
  if (!isPlaced) kind = { type: SESSION_TYPE.PLACEMENT };
  else if (examNumber) kind = { type: SESSION_TYPE.EXAM, examNumber };
  else if (dayKey) kind = { type: SESSION_TYPE.DAILY, dayKey };

  try {
    const session = await TestSession.create({ user: userId, items, ...kind });
    return { type: 'started', session: session.toObject() };
  } catch (err) {
    // 11000: parallel so'rov sessiyani allaqachon yaratgan (unique indeks to'xtatdi)
    if (err.code !== 11000) throw err;
    const session = await getOpenSession(userId);
    if (session) return { type: 'open', session };
    return findExisting(userId, { dayKey, examNumber });
  }
}

const openFilter = (userId, sessionId) => ({ _id: sessionId, user: userId, status: IN_PROGRESS });

/**
 * Javobni ATOMIK yozadi: filtrdagi shartlar va yozish bitta amalda bajariladi.
 * Ikkinchi bosishda `selectedIndex: null` sharti bajarilmaydi va null qaytadi.
 */
async function recordAnswer(userId, sessionId, index, option, messageId) {
  const session = await getSession(userId, sessionId);
  const item = session?.items[index];
  if (!item || !Number.isInteger(option) || option < 0 || option >= item.options.length) return null;

  const path = `items.${index}`;
  return TestSession.findOneAndUpdate(
    {
      ...openFilter(userId, sessionId),
      isPaused: false,
      currentIndex: index,
      messageId,
      // `: null` ishlatib bo'lmaydi: MongoDB "items.0" ni massiv elementi ichidagi "0" maydoni deb ham
      // qidiradi, u yo'q bo'lgani uchun javob berilgan savol ham null ga mos keladi.
      [`${path}.selectedIndex`]: { $not: { $type: 'number' } },
    },
    {
      $set: {
        [`${path}.selectedIndex`]: option,
        [`${path}.isCorrect`]: option === item.correctIndex, // nusxa o'zgarmaydi, shuning uchun xavfsiz
        [`${path}.answeredAt`]: new Date(),
        feedbackPending: true,
      },
    },
    { returnDocument: 'after' }
  ).lean();
}

// Keyingi savolga o'tadi yoki (oxirgi savolda) testni tugatadi. Javobsiz o'tib bo'lmaydi.
async function goNext(userId, sessionId, index, messageId) {
  const session = await getSession(userId, sessionId);
  if (!session) return null;

  const update =
    index >= session.items.length - 1
      ? { $set: { status: COMPLETED, completedAt: new Date(), resultPending: true, feedbackPending: false, messageId: null } }
      : { $set: { currentIndex: index + 1, feedbackPending: false, messageId: null } };

  return TestSession.findOneAndUpdate(
    {
      ...openFilter(userId, sessionId),
      isPaused: false,
      currentIndex: index,
      messageId,
      [`items.${index}.selectedIndex`]: { $type: 'number' },
    },
    update,
    { returnDocument: 'after' }
  ).lean();
}

const pauseTest = (userId, sessionId, index, messageId) =>
  TestSession.findOneAndUpdate(
    { ...openFilter(userId, sessionId), isPaused: false, currentIndex: index, messageId },
    { $set: { isPaused: true, messageId: null } },
    { returnDocument: 'after' }
  ).lean();

// Faqat pauzadagi test davom ettiriladi: eski yoki takroriy bosish hech narsa o'zgartirmaydi
const resumeTest = (userId, sessionId) =>
  TestSession.findOneAndUpdate(
    { ...openFilter(userId, sessionId), isPaused: true },
    { $set: { isPaused: false } },
    { returnDocument: 'after' }
  ).lean();

// Faqat savol raqami o'zgarmagan bo'lsa yoziladi
const setMessage = (session, messageId, extra = {}) =>
  TestSession.updateOne(
    { ...openFilter(session.user, session._id), currentIndex: session.currentIndex },
    { $set: { messageId, ...extra } }
  );

const getPendingFeedback = (filter = {}) =>
  TestSession.find({ ...filter, status: IN_PROGRESS, feedbackPending: true })
    .populate('user', 'telegramId')
    .lean();

// Foydalanuvchi menyudan qayta kirganda ochiq testni pauzaga qo'yadi.
// Shunda savoli yetib bormagan test ham "Davom ettirish" orqali ochiladi.
const suspendTest = (userId, sessionId) =>
  TestSession.updateOne(openFilter(userId, sessionId), { $set: { isPaused: true, messageId: null } });

const getPendingResults = (filter = {}) =>
  TestSession.find({ ...filter, status: COMPLETED, resultPending: true })
    .sort({ completedAt: 1 })
    .populate('user', 'telegramId')
    .lean();

const RESULT_LOCK_MS = 60 * 1000;

// ATOMIK band qilish: parallel chaqiruvlardan faqat bittasi hujjat oladi
const claimResult = (userId, sessionId) =>
  TestSession.findOneAndUpdate(
    {
      _id: sessionId,
      user: userId,
      status: COMPLETED,
      resultPending: true,
      $or: [{ resultLockUntil: null }, { resultLockUntil: { $lt: new Date() } }],
    },
    { $set: { resultLockUntil: new Date(Date.now() + RESULT_LOCK_MS) } },
    { returnDocument: 'after' }
  ).lean();

const markResultSent = (sessionId) =>
  TestSession.updateOne({ _id: sessionId }, { $set: { resultPending: false, resultLockUntil: null } });

const releaseResult = (sessionId) =>
  TestSession.updateOne({ _id: sessionId }, { $set: { resultLockUntil: null } });

// Faqat bot ishga tushganda: o'chib qolgan jarayondan qolgan band belgilarini ochadi
const releaseAllResultLocks = () =>
  TestSession.updateMany({ status: COMPLETED, resultPending: true }, { $set: { resultLockUntil: null } });

function summarize(session) {
  const total = session.items.length;
  const correct = session.items.filter((i) => i.isCorrect).length;
  const mistakes = new Map();
  for (const i of session.items) {
    if (i.isCorrect) continue;
    const key = `${i.categoryName}: ${i.topicName}`;
    mistakes.set(key, (mistakes.get(key) || 0) + 1);
  }
  return {
    type: session.type,
    examNumber: session.examNumber,
    total,
    correct,
    percent: Math.round((correct / total) * 100),
    mistakes: [...mistakes].sort((a, b) => b[1] - a[1]),
  };
}

module.exports = {
  getOpenSession,
  getDailySession,
  getExamSession,
  getSession,
  startTest,
  recordAnswer,
  goNext,
  pauseTest,
  resumeTest,
  suspendTest,
  getPendingResults,
  claimResult,
  markResultSent,
  releaseResult,
  releaseAllResultLocks,
  setMessage,
  getPendingFeedback,
  summarize,
};
