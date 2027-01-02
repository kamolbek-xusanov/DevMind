// Shaxsiy savollar. Foydalanuvchida bittasi bo'lsa ham, uning HAMMA testlari faqat shulardan
// tuziladi va umumiy savollar qo'shilmaydi. Qolgan foydalanuvchilar uchun hech narsa o'zgarmaydi.
const { PersonalQuestion } = require('../models');
const { syncDocument } = require('../seeds/sync');

const PARALLEL = 10; // bazaga bir vaqtda boradigan so'rovlar

// Yo'nalish slug'i -> savollar soni. null: shaxsiy savoli yo'q, demak umumiy savollar ishlaydi
async function ownCounts(ownerId) {
  const rows = await PersonalQuestion.aggregate([
    { $match: { ownerId } },
    { $group: { _id: '$categorySlug', n: { $sum: 1 } } },
  ]);
  return rows.length ? new Map(rows.map((r) => [r._id, r.n])) : null;
}

const hasOwnQuestions = async (ownerId) => Boolean(await PersonalQuestion.exists({ ownerId }));

// Shaxsiy savollarni testService kutadigan (populate qilingan umumiy savol) ko'rinishga keltiradi
async function listCandidates(ownerId, categories) {
  const bySlug = new Map(categories.map((c) => [c.slug, { _id: c._id, name: c.name }]));
  const questions = await PersonalQuestion.find({ ownerId, categorySlug: { $in: [...bySlug.keys()] } }).lean();
  return questions.map((q) => ({
    ...q,
    category: bySlug.get(q.categorySlug),
    topic: { _id: `${q.categorySlug}/${q.topicName}`, name: q.topicName },
  }));
}

// Ro'yxatni bazaga moslaydi. Hammasi yozishdan oldin tekshiriladi: xato bo'lsa, baza o'zgarmaydi.
// O'chirilgan savol eski testlarga ta'sir qilmaydi: test savolning nusxasini saqlaydi.
async function syncQuestions(ownerId, questions) {
  const docs = questions.map((q) => ({ ...q, ownerId }));
  const problems = [];
  for (const doc of docs) {
    await new PersonalQuestion(doc).validate().catch((err) => problems.push(`${doc.key}: ${err.message}`));
  }
  if (problems.length) throw new Error(`Savollarda xato:\n- ${problems.join('\n- ')}`);

  const stats = { total: docs.length, created: 0, updated: 0, unchanged: 0 };
  for (let i = 0; i < docs.length; i += PARALLEL) {
    const results = await Promise.all(
      docs.slice(i, i + PARALLEL).map((doc) => syncDocument(PersonalQuestion, { ownerId, key: doc.key }, doc, { versioned: true }))
    );
    for (const r of results) stats[r]++;
  }
  const { deletedCount } = await PersonalQuestion.deleteMany({ ownerId, key: { $nin: docs.map((d) => d.key) } });
  return { ...stats, removed: deletedCount };
}

module.exports = { ownCounts, hasOwnQuestions, listCandidates, syncQuestions };
