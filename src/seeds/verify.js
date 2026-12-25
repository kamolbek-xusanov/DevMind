// MongoDB dagi Stage 2 ma'lumotlarini tekshiradi. Faqat O'QIYDI, hech narsani o'zgartirmaydi.
// Ishga tushirish:  npm run db:check

const logger = require('../utils/logger');

const config = require('../config/load')();

const mongoose = require('mongoose');

// MUHIM: modellar yuklanishidan OLDIN o'chiriladi. Aks holda Mongoose ulanganda bo'sh
// kolleksiyalar va indekslarni o'zi yaratib qo'yadi, bu esa "faqat o'qish" qoidasini buzadi.
mongoose.set('autoCreate', false);
mongoose.set('autoIndex', false);

const { connectDb, disconnectDb } = require('../config/db');
const { User, Category, Topic, Question } = require('../models');
const { OPTIONS_COUNT } = require('../config/constants');

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? '  →  ' + detail : ''}`);
};
const info = (name, detail) => console.log(`ℹ️  ${name}  →  ${detail}`);

async function main() {
  await connectDb(config.mongoUri);

  // 1) Qaysi bazaga ulanganmiz? URI da baza nomi bo'lmasa, Mongoose "test" bazasiga yozadi!
  const dbName = mongoose.connection.name;
  check('Baza nomi "test" emas (URI da /devmind bo\'lishi kerak)', dbName !== 'test', `baza: ${dbName}`);

  // 2) Hajm
  const [catCount, topicCount, qCount, userCount] = await Promise.all([
    Category.countDocuments(), Topic.countDocuments(), Question.countDocuments(), User.countDocuments(),
  ]);
  check('Kategoriyalar >= 10', catCount >= 10, String(catCount));
  check('Mavzular >= 8', topicCount >= 8, String(topicCount));
  check('Savollar >= 32', qCount >= 32, String(qCount));
  info('Foydalanuvchilar (users)', String(userCount));

  const js = await Category.findOne({ slug: 'javascript' });
  check('JavaScript kategoriyasi mavjud va faol', !!js && js.isActive === true);
  const jsActive = js ? await Question.countDocuments({ category: js._id, status: 'active' }) : 0;
  check('Faol JavaScript savollari >= 30', jsActive >= 30, String(jsActive));

  // 3) Savollar yaxlitligi (bog'lanishlar bilan)
  const qs = await Question.find().populate('category').populate('topic').lean();
  const bad = (fn) => qs.filter((q) => !fn(q)).map((q) => q.seedKey || String(q._id));
  const report = (name, ids) => check(name, ids.length === 0, ids.length ? `muammo: ${ids.slice(0, 5).join(', ')}` : '');

  report('Har bir savol mavjud kategoriya va mavzuga bog\'langan', bad((q) => q.category && q.topic));
  report('Mavzu savolning kategoriyasiga tegishli', bad((q) => q.topic && q.category && String(q.topic.category) === String(q.category._id)));
  report(`Aynan ${OPTIONS_COUNT} ta variant`, bad((q) => Array.isArray(q.options) && q.options.length === OPTIONS_COUNT));
  report('Variantlar bo\'sh emas va takrorlanmaydi', bad((q) => q.options.every((o) => o && o.trim()) && new Set(q.options.map((o) => o.trim().toLowerCase())).size === q.options.length));
  report(`correctIndex butun va 0..${OPTIONS_COUNT - 1}`, bad((q) => Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < OPTIONS_COUNT));
  report('Qiyinlik 1, 2 yoki 3', bad((q) => [1, 2, 3].includes(q.difficulty)));
  report('Status: draft / active / archived', bad((q) => ['draft', 'active', 'archived'].includes(q.status)));
  report('Versiya >= 1', bad((q) => Number.isInteger(q.version) && q.version >= 1));
  report('Tushuntirish maydonlari to\'liq (whyCorrect, rule)', bad((q) => q.explanation && ['whyCorrect', 'rule'].every((k) => q.explanation[k] && q.explanation[k].trim())));
  report('whyWrong: to\'g\'ri javobdan boshqa har bir variant uchun bittadan sabab', bad((q) => {
    const got = (q.explanation.whyWrong || []).map((w) => w.optionIndex).sort().join();
    const want = [...Array(OPTIONS_COUNT).keys()].filter((i) => i !== q.correctIndex).join();
    return got === want && q.explanation.whyWrong.every((w) => w.reason && w.reason.trim());
  }));

  const keys = qs.map((q) => q.seedKey).filter(Boolean);
  check('seedKey lar takrorlanmaydi', new Set(keys).size === keys.length);

  // 4) Indekslar
  const wanted = [
    [User, 'telegramId', true], [Category, 'slug', true], [Category, 'name', true],
    [Topic, 'category+slug', true], [Topic, 'category+name', true],
    [Question, 'seedKey', true], [Question, 'category+status+difficulty', false], [Question, 'topic+status+difficulty', false],
  ];
  for (const [Model, keyName, unique] of wanted) {
    // Kolleksiya hali yo'q bo'lsa (masalan, seed ishga tushirilmagan), indekslar ro'yxati bo'sh hisoblanadi
    const list = await Model.collection.indexes().catch(() => []);
    const idx = list.find((i) => Object.keys(i.key).join('+') === keyName);
    check(`Indeks: ${Model.collection.name}.${keyName}${unique ? ' (unique)' : ''}`, !!idx && (!unique || idx.unique === true));
    if (idx && keyName === 'seedKey') info('seedKey indeksi sparse', String(idx.sparse));
  }
}

main()
  .catch((err) => {
    logger.error('Tekshiruvda xato:', err.message);
    failed++;
  })
  .finally(async () => {
    console.log(failed === 0 ? '\n🎉 Hammasi joyida' : `\n⚠️  ${failed} ta muammo topildi`);
    await disconnectDb();
    process.exitCode = failed === 0 ? 0 : 1;
  });
