// Foydalanuvchi statistikasi. Hammasi testsessions kolleksiyasidan hisoblanadi:
// alohida hisoblagich yo'q, shuning uchun son va haqiqiy javoblar farqlanib qolmaydi.
const { TestSession } = require('../models');
const {
  SESSION_STATUS,
  LEVEL_MIN_ANSWERS,
  LEVEL_MAX_ANSWERS,
  CATEGORY_MIN_ANSWERS,
  CATEGORY_MAX_ANSWERS,
} = require('../config/constants');
const { abilityScore } = require('../utils/ability');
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

// Foydalanuvchining hamma savollari, yangisi oldin. Daraja va savol tanlash shu ro'yxatga tayanadi.
const getHistory = (userId) =>
  TestSession.aggregate([
    { $match: { user: userId } },
    { $unwind: '$items' },
    {
      $project: {
        _id: 0,
        question: '$items.question',
        category: '$items.categoryName',
        topic: '$items.topicName',
        difficulty: '$items.difficulty',
        isCorrect: '$items.isCorrect', // javob berilmagan bo'lsa null
        testAt: '$createdAt',
        at: { $ifNull: ['$items.answeredAt', '$createdAt'] },
      },
    },
    { $sort: { at: -1 } },
  ]);

/**
 * Tarixdan umumiy ball va har bir yo'nalishning balli.
 * isPlaced false bo'lsa, javob hali kam: avval boshlang'ich test kerak.
 */
function readAbility(history) {
  const answers = history.filter((h) => typeof h.isCorrect === 'boolean');
  const score = abilityScore(answers.slice(0, LEVEL_MAX_ANSWERS));
  const scoreOf = (category) => {
    const own = answers.filter((a) => a.category === category).slice(0, CATEGORY_MAX_ANSWERS);
    return own.length >= CATEGORY_MIN_ANSWERS ? abilityScore(own) : null;
  };
  return { answers, score, scoreOf, isPlaced: answers.length >= LEVEL_MIN_ANSWERS };
}

const isPlaced = async (userId) => readAbility(await getHistory(userId)).isPlaced;

// "Mening bilim darajam"
async function getLevel(userId) {
  const { answers, score, scoreOf, isPlaced: placed } = readAbility(await getHistory(userId));

  const byCategory = new Map();
  const byTopic = new Map();
  const add = (map, key, base, isCorrect) => {
    const row = map.get(key) || { ...base, answered: 0, correct: 0 };
    row.answered++;
    if (isCorrect) row.correct++;
    map.set(key, row);
  };
  for (const { category, topic, isCorrect: right } of answers) {
    add(byCategory, category, { name: category }, right);
    add(byTopic, `${category}\n${topic}`, { category, topic }, right);
  }

  return {
    answered: answers.length,
    missing: Math.max(0, LEVEL_MIN_ANSWERS - answers.length),
    score,
    level: placed ? levelOf(score) : null,
    categories: [...byCategory.values()]
      .map((c) => {
        const own = scoreOf(c.name);
        return { ...c, score: own, level: own === null ? null : levelOf(own) };
      })
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.answered - a.answered),
    weak: [...byTopic.values()]
      .map((t) => ({ ...t, percent: percentOf(t.correct, t.answered) }))
      .filter((t) => t.answered >= WEAK_MIN_ANSWERS && t.percent < WEAK_BELOW)
      .sort((a, b) => a.percent - b.percent || b.answered - a.answered)
      .slice(0, 5),
  };
}

module.exports = { getResults, getMistakes, getHistory, readAbility, isPlaced, getLevel };
