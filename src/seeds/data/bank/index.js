// Shu papkadagi har bir .md fayl — bitta yo'nalish. Fayl nomi yo'nalish slug'iga teng.
const fs = require('fs');
const path = require('path');
const { parseBank } = require('../../bankParser');

const banks = fs
  .readdirSync(__dirname)
  .filter((f) => f.endsWith('.md'))
  .sort()
  .map((f) => parseBank(fs.readFileSync(path.join(__dirname, f), 'utf8'), f.slice(0, -3), f));

module.exports = {
  topics: banks.flatMap((b) => b.topics),
  questions: banks.flatMap((b) => b.questions),
  runnable: banks.flatMap((b) => b.runnable), // faqat testlar uchun
};
