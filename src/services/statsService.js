// Foydalanuvchi statistikasi. Hammasi testsessions kolleksiyasidan hisoblanadi:
// alohida hisoblagich yo'q, shuning uchun son va haqiqiy javoblar farqlanib qolmaydi.
const { TestSession } = require('../models');
const { SESSION_STATUS, LEVEL_MIN_ANSWERS, LEVEL_MAX_ANSWERS } = require('../config/constants');
const { levelOf, percentOf } = require('../utils/level');

const WEAK_MIN_ANSWERS = 3;
const WEAK_BELOW = 60;

const isCorrect = { $cond: ['$items.isCorrect', 1, 0] };

const answersOf = (userId) => [
  { $match: { user: userId } },
  { $unwind: '$items' },
  { $match: { 'items.selectedIndex': { $type: 'number' } } },
];

// "Mening natijalarim"
async function getResults(userId) {
  const [started, completed, [totals], recent] = await Promise.all([
    TestSession.countDocuments({ user: userId }),
    TestSession.countDocuments({ user: userId, status: SESSION_STATUS.COMPLETED }),
    TestSession.aggregate([
      ...answersOf(userId),
      { $group: { _id: null, answered: { $sum: 1 }, correct: { $sum: isCorrect } } },
    ]),
    TestSession.find({ user: userId, status: SESSION_STATUS.COMPLETED })
      .sort({ completedAt: -1 })
      .limit(5)
      .select('type completedAt items.isCorrect')
      .lean(),
  ]);
  const { answered = 0, correct = 0 } = totals || {};
  return {
    started,
    completed,
    answered,
    correct,
    wrong: answered - correct,
    percent: percentOf(correct, answered),
    recent: recent.map((s) => {
      const right = s.items.filter((i) => i.isCorrect).length;
      return { type: s.type, completedAt: s.completedAt, correct: right, total: s.items.length, percent: percentOf(right, s.items.length) };
    }),
  };
}

// Oxirgi noto'g'ri javoblar (savolning test paytidagi nusxasi bilan)
async function getMistakes(userId, limit = 5) {
  const rows = await TestSession.aggregate([
    ...answersOf(userId),
    { $match: { 'items.isCorrect': false } },
    { $sort: { 'items.answeredAt': -1 } },
    { $limit: limit },
    { $replaceRoot: { newRoot: '$items' } },
  ]);
  return rows;
}

// "Mening bilim darajam". Qiyin savol ko'proq vaznga ega: oson 1, o'rta 2, qiyin 3.
async function getLevel(userId) {
  const weight = { $ifNull: ['$items.difficulty', 2] }; // eski sessiyalarda qiyinlik saqlanmagan
  const [[recent], topics] = await Promise.all([
    TestSession.aggregate([
      ...answersOf(userId),
      { $sort: { 'items.answeredAt': -1 } },
      { $limit: LEVEL_MAX_ANSWERS },
      {
        $group: {
          _id: null,
          answered: { $sum: 1 },
          max: { $sum: weight },
          got: { $sum: { $cond: ['$items.isCorrect', weight, 0] } },
        },
      },
    ]),
    TestSession.aggregate([
      ...answersOf(userId),
      {
        $group: {
          _id: { category: '$items.categoryName', topic: '$items.topicName' },
          answered: { $sum: 1 },
          correct: { $sum: isCorrect },
        },
      },
    ]),
  ]);

  const byCategory = new Map();
  for (const { _id, answered, correct } of topics) {
    const c = byCategory.get(_id.category) || { name: _id.category, answered: 0, correct: 0 };
    c.answered += answered;
    c.correct += correct;
    byCategory.set(_id.category, c);
  }
  const answered = recent?.answered || 0;
  const percent = recent ? percentOf(recent.got, recent.max) : 0;
  return {
    answered,
    missing: Math.max(0, LEVEL_MIN_ANSWERS - answered),
    percent,
    level: answered >= LEVEL_MIN_ANSWERS ? levelOf(percent) : null,
    categories: [...byCategory.values()]
      .map((c) => ({ ...c, percent: percentOf(c.correct, c.answered) }))
      .sort((a, b) => b.percent - a.percent || b.answered - a.answered),
    weak: topics
      .map(({ _id, ...t }) => ({ ..._id, ...t, percent: percentOf(t.correct, t.answered) }))
      .filter((t) => t.answered >= WEAK_MIN_ANSWERS && t.percent < WEAK_BELOW)
      .sort((a, b) => a.percent - b.percent || b.answered - a.answered)
      .slice(0, 5),
  };
}

module.exports = { getResults, getMistakes, getLevel };
