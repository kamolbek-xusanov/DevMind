// Papkadagi darslar.json ro'yxatini bitta foydalanuvchiga biriktiradi:
//   npm run lessons:personal -- "D:\papka" [telegramId]
// Papkada savollar/ bo'lsa, shu foydalanuvchining testlari faqat o'sha savollardan tuziladi.
// telegramId yozilmasa, ADMIN_IDS dagi yagona ID olinadi.
// Fayllar internetga yuklanmaydi. Keyin ularni Telegram'da botga uzatasiz (handlers/personalFiles.js).
const config = require('../config/load')();
const { connectDb, disconnectDb } = require('../config/db');
const { syncLessons } = require('../services/personalLessonService');
const { syncQuestions } = require('../services/personalQuestionService');
const { readPersonalList } = require('./personalList');
const { readPersonalQuestions } = require('./personalQuestions');
const categories = require('../seeds/data/categories');
const logger = require('../utils/logger');

function pickOwner(raw) {
  if (raw === undefined) {
    if (config.adminIds.length === 1) return config.adminIds[0];
    throw new Error("ADMIN_IDS da bitta ID bo'lishi kerak. Yoki buyruq oxiriga Telegram ID yozing.");
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error(`Telegram ID noto'g'ri: ${raw}`);
  return id;
}

async function main() {
  const [dir, rawOwner] = process.argv.slice(2);
  if (!dir) throw new Error('Papka yozilmagan: npm run lessons:personal -- "D:\\papka"');
  const ownerId = pickOwner(rawOwner);
  const lessons = readPersonalList(dir, categories.map((c) => c.slug));
  const questions = readPersonalQuestions(dir, lessons); // ikkala ro'yxat ham bazaga yozishdan oldin tekshiriladi

  await connectDb(config.mongoUri);
  const s = await syncLessons(ownerId, lessons);
  logger.info(`Ro'yxat yozildi: ${s.total} ta dars, o'chirildi: ${s.removed}`);
  logger.info(s.missing ? `Endi ${s.missing} ta faylni Telegram'da botga uzating (forward).` : 'Hamma dars tayyor.');

  if (!questions) return;
  const q = await syncQuestions(ownerId, questions);
  logger.info(`Savollar: ${q.total} ta (yangi: ${q.created}, yangilandi: ${q.updated}, o'chirildi: ${q.removed})`);
}

main()
  .catch((err) => {
    logger.error('Xato:', err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDb);
