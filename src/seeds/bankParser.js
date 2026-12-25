// bank/*.md fayllaridagi savollarni seed formatiga o'tkazadi. Format README'da tushuntirilgan:
//
//   @topic slug | Nomi | Tavsifi
//   ## seedKey | topic-slug | qiyinlik (1..3)
//   Savol matni (kerak bo'lsa ```js bloki bilan)
//   + To'g'ri variant :: nega to'g'ri
//   - Noto'g'ri variant :: nega noto'g'ri   (aynan 3 ta)
//   > Eslab qolish qoidasi
//
// "```js run" bloki savol matnida oddiy "```js" bo'lib saqlanadi, testlar esa
// kodni haqiqatan bajarib, natijani to'g'ri variant bilan solishtiradi.
const crypto = require('crypto');
const { OPTIONS_COUNT } = require('../config/constants');

// To'g'ri javobning o'rni. Kalitdan hisoblanadi, shuning uchun har seedda bir xil chiqadi
// va faylga yangi savol qo'shilsa ham eski savollar o'zgarmaydi.
const positionOf = (seedKey) => crypto.createHash('sha256').update(seedKey).digest()[0] % OPTIONS_COUNT;

function splitOption(line, where) {
  const at = line.indexOf(' :: ');
  if (at === -1) throw new Error(`${where}: variantda " :: " ajratgichi yo'q: ${line}`);
  return { text: line.slice(2, at).trim(), reason: line.slice(at + 4).trim() };
}

function parseQuestion(block, category, file) {
  const [head, ...lines] = block.split('\n');
  const [seedKey, topic, difficulty] = head.split('|').map((s) => s.trim());
  const where = `${file}: ${seedKey}`;

  const text = [];
  let correct = null;
  const wrong = [];
  let rule = '';
  let inCode = false;
  for (const line of lines) {
    if (line.startsWith('```')) inCode = !inCode;
    // Kod ichidagi "+", "-", ">" belgilari variant deb olinmaydi
    if (!inCode && line.startsWith('+ ')) {
      if (correct) throw new Error(`${where}: to'g'ri variant bittadan ko'p`);
      correct = splitOption(line, where);
    } else if (!inCode && line.startsWith('- ')) wrong.push(splitOption(line, where));
    else if (!inCode && line.startsWith('> ')) rule = line.slice(2).trim();
    else text.push(line);
  }
  if (inCode) throw new Error(`${where}: kod bloki yopilmagan`);
  if (!correct || wrong.length !== OPTIONS_COUNT - 1 || !rule) {
    throw new Error(`${where}: 1 ta "+", ${OPTIONS_COUNT - 1} ta "-" va 1 ta ">" qatori bo'lishi kerak`);
  }

  const raw = text.join('\n').trim();
  const correctIndex = positionOf(seedKey);
  const options = [...wrong];
  options.splice(correctIndex, 0, correct);

  return {
    question: {
      category,
      seedKey,
      topic,
      difficulty: Number(difficulty),
      text: raw.replace(/^```(\w+) run$/gm, '```$1'),
      options: options.map((o) => o.text),
      correctIndex,
      explanation: {
        whyCorrect: correct.reason,
        whyWrong: Object.fromEntries(options.map((o, i) => [i, o.reason]).filter(([i]) => i !== correctIndex)),
        rule,
      },
    },
    runnable: raw.match(/^```js run\n([\s\S]*?)^```$/m)?.[1] ?? null,
  };
}

function parseBank(source, category, file = category) {
  const clean = source.replace(/\r\n/g, '\n');
  const topics = [...clean.matchAll(/^@topic (.+)$/gm)].map(([, line]) => {
    const [slug, name, description = ''] = line.split('|').map((s) => s.trim());
    return { categorySlug: category, slug, name, description, isActive: true };
  });
  const parsed = clean
    .split(/^## /m)
    .slice(1)
    .map((block) => parseQuestion(block.trimEnd(), category, file));
  return { topics, questions: parsed.map((p) => p.question), runnable: parsed.filter((p) => p.runnable) };
}

module.exports = { parseBank };
