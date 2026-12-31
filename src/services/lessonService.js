// Testdan oldingi PDF darsliklar. PDF'lar src/lessons/pdf da tayyor turadi.
const fs = require('fs');
const { InputFile } = require('grammy');
const { pdfPath } = require('../lessons/pdfFiles');

const hasLesson = (category) => fs.existsSync(pdfPath(category.slug));

// Telegram yuklangan faylga file_id beradi. Keyingi safar fayl qayta yuklanmaydi, shu id yuboriladi.
// Bot qayta yonsa, id unutiladi va PDF yana bir marta yuklanadi.
const fileIds = new Map();

async function sendLesson(api, chatId, category, options) {
  const { slug, name } = category;
  const known = fileIds.get(slug);
  const file = known || new InputFile(pdfPath(slug), `${name} darslik.pdf`);
  try {
    const message = await api.sendDocument(chatId, file, options);
    if (message.document?.file_id) fileIds.set(slug, message.document.file_id);
  } catch (err) {
    fileIds.delete(slug); // id yaroqsiz bo'lsa, keyingi safar faylning o'zi yuboriladi
    throw err;
  }
}

module.exports = { hasLesson, sendLesson };
