// Papkadagi savollar/<yo'nalish>.md fayllarini o'qiydi. Format umumiy savollarniki bilan bir xil
// (seeds/bankParser.js), faqat @topic nomi darslar.json dagi dars nomiga teng bo'lishi kerak.
const fs = require('fs');
const path = require('path');
const { parseBank } = require('../seeds/bankParser');

const QUESTIONS_DIR = 'savollar';

// null: papka yo'q, savollarga tegilmaydi
function readPersonalQuestions(dir, lessons) {
  const folder = path.join(dir, QUESTIONS_DIR);
  if (!fs.existsSync(folder)) return null;

  const errors = [];
  const keys = new Set();
  const questions = [];
  for (const file of fs.readdirSync(folder).filter((f) => f.endsWith('.md'))) {
    const categorySlug = path.basename(file, '.md');
    const titles = new Set(lessons.filter((l) => l.categorySlug === categorySlug).map((l) => l.title));
    const source = fs.readFileSync(path.join(folder, file), 'utf8').replace(/^\uFEFF/, '');
    const bank = parseBank(source, categorySlug, file);

    const topicNames = new Map(bank.topics.map((t) => [t.slug, t.name]));
    for (const name of topicNames.values()) {
      if (!titles.has(name)) errors.push(`${file}: darslar.json da bunday dars yo'q: ${name}`);
    }
    for (const q of bank.questions) {
      if (keys.has(q.seedKey)) errors.push(`${file}: kalit takrorlangan: ${q.seedKey}`);
      keys.add(q.seedKey);
      if (!topicNames.has(q.topic)) errors.push(`${file}: ${q.seedKey}: @topic yozilmagan: ${q.topic}`);
      const { whyCorrect, whyWrong, rule } = q.explanation;
      questions.push({
        categorySlug,
        topicName: topicNames.get(q.topic),
        key: q.seedKey,
        difficulty: q.difficulty,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: {
          whyCorrect,
          whyWrong: Object.entries(whyWrong).map(([i, reason]) => ({ optionIndex: Number(i), reason })),
          rule,
        },
      });
    }
  }
  if (questions.length === 0) errors.push("savol topilmadi");
  if (errors.length) throw new Error(`${QUESTIONS_DIR} papkasida xato:\n- ${errors.join('\n- ')}`);
  return questions;
}

module.exports = { readPersonalQuestions, QUESTIONS_DIR };
