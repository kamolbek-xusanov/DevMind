// Boshlang'ich ma'lumotlarni bazaga yozadi: yo'nalishlar, mavzular, savollar.
// Ishga tushirish:  npm run seed
//
// Skript IDEMPOTENT: istalgancha marta ishga tushirsa bo'ladi, ma'lumotlar ko'payib ketmaydi.
//  - yo'q bo'lsa yaratadi,
//  - seed fayllarida o'zgarish bo'lsa yangilaydi (savolda version +1),
//  - o'zgarish bo'lmasa tegmaydi.
// Skript hech narsani O'CHIRMAYDI.

const logger = require('../utils/logger');

const config = require('../config/load')();

const { connectDb, disconnectDb } = require('../config/db');
const { Category, Topic, Question } = require('../models');
const { QUESTION_STATUS } = require('../config/constants');
const { syncDocument } = require('./sync');

const categoriesData = require('./data/categories');
const topicsData = require('./data/topics');
const questionsData = require('./data/questions');

const newCounter = () => ({ created: 0, updated: 0, unchanged: 0 });
const fmt = (c) => `yaratildi: ${c.created}, yangilandi: ${c.updated}, o'zgarmadi: ${c.unchanged}`;

async function seedCategories() {
  const stats = newCounter();
  const idBySlug = new Map();

  for (const item of categoriesData) {
    const result = await syncDocument(Category, { slug: item.slug }, item, { insertOnly: ['isActive'] });
    stats[result]++;
    const doc = await Category.findOne({ slug: item.slug }).select('_id');
    idBySlug.set(item.slug, doc._id);
  }
  return { stats, idBySlug };
}

async function seedTopics(categoryIdBySlug) {
  const stats = newCounter();
  const idByKey = new Map(); // "javascript/variables" -> { categoryId, topicId }

  for (const item of topicsData) {
    const categoryId = categoryIdBySlug.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Mavzu "${item.slug}": "${item.categorySlug}" yo'nalishi topilmadi`);
    }

    const { categorySlug, ...rest } = item;
    const data = { ...rest, category: categoryId };

    const result = await syncDocument(Topic, { category: categoryId, slug: item.slug }, data, {
      insertOnly: ['isActive'],
    });
    stats[result]++;

    const doc = await Topic.findOne({ category: categoryId, slug: item.slug }).select('_id');
    idByKey.set(`${categorySlug}/${item.slug}`, { categoryId, topicId: doc._id });
  }
  return { stats, idByKey };
}

// Seed formatidagi savolni bazadagi formatga o'tkazadi:
// whyWrong: { 1: "...", 3: "..." }  ->  [{ optionIndex: 1, reason: "..." }, ...]
function toQuestionDoc(item, topicIndex) {
  const refs = topicIndex.get(`${item.category}/${item.topic}`);
  if (!refs) {
    throw new Error(`Savol "${item.seedKey}": "${item.category}/${item.topic}" mavzusi topilmadi`);
  }

  const whyWrong = Object.entries(item.explanation.whyWrong)
    .map(([index, reason]) => ({ optionIndex: Number(index), reason }))
    .sort((a, b) => a.optionIndex - b.optionIndex);

  return {
    seedKey: item.seedKey,
    category: refs.categoryId,
    topic: refs.topicId,
    difficulty: item.difficulty,
    text: item.text,
    options: item.options,
    correctIndex: item.correctIndex,
    explanation: {
      whyCorrect: item.explanation.whyCorrect,
      whyWrong,
      simple: item.explanation.simple || '',
      codeExample: item.explanation.codeExample || '',
      rule: item.explanation.rule,
    },
    status: QUESTION_STATUS.ACTIVE,
  };
}

async function seedQuestions(topicIndex) {
  // 1) seedKey lar takrorlanmasligini tekshiramiz
  const seen = new Set();
  for (const item of questionsData) {
    if (!item.seedKey) throw new Error('seedKey yo\'q savol topildi');
    if (seen.has(item.seedKey)) throw new Error(`seedKey takrorlangan: ${item.seedKey}`);
    seen.add(item.seedKey);
  }

  // 2) Hamma savolni YOZISHDAN OLDIN validatsiyadan o'tkazamiz:
  //    bitta xato savol bo'lsa, bazaga yarim-yorti yozilmaydi
  const docs = questionsData.map((item) => toQuestionDoc(item, topicIndex));
  const problems = [];
  for (const doc of docs) {
    try {
      await new Question(doc).validate();
    } catch (err) {
      const details = err.errors
        ? Object.values(err.errors).map((e) => e.message).join('; ')
        : err.message;
      problems.push(`  - ${doc.seedKey}: ${details}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`Savollar validatsiyadan o'tmadi:\n${problems.join('\n')}`);
  }

  // 3) Yozish. Tahrirlangan savolda version +1 bo'ladi (versioned: true)
  const stats = newCounter();
  for (const doc of docs) {
    const result = await syncDocument(Question, { seedKey: doc.seedKey }, doc, {
      versioned: true,
      insertOnly: ['status'],
    });
    stats[result]++;
  }
  return stats;
}

async function main() {
  await connectDb(config.mongoUri);

  // Indekslar to'liq qurilguncha kutamiz (unique indekslar seed'dan oldin tayyor bo'lsin)
  await Promise.all([Category.init(), Topic.init(), Question.init()]);
  logger.info('Indekslar tayyor');

  const { stats: catStats, idBySlug } = await seedCategories();
  logger.info(`Yo'nalishlar (${categoriesData.length}): ${fmt(catStats)}`);

  const { stats: topicStats, idByKey } = await seedTopics(idBySlug);
  logger.info(`Mavzular (${topicsData.length}): ${fmt(topicStats)}`);

  const questionStats = await seedQuestions(idByKey);
  logger.info(`Savollar (${questionsData.length}): ${fmt(questionStats)}`);

  logger.info('Seed muvaffaqiyatli yakunlandi');
}

main()
  .catch((err) => {
    logger.error('Seed xatosi:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDb();
  });
