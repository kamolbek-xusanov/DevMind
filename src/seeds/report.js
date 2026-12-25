// docs/SAVOLLAR.md hisobotini seed fayllaridan yaratadi:  npm run questions:report
const fs = require('fs');
const path = require('path');
const categories = require('./data/categories');
const topics = require('./data/topics');
const questions = require('./data/questions');

const row = (cells) => `| ${cells.join(' | ')} |`;
const levels = (list) => [1, 2, 3].map((d) => list.filter((q) => q.difficulty === d).length);

function buildReport() {
  const lines = [
    '# Savollar banki',
    '',
    'Bu fayl `npm run questions:report` bilan yaratiladi. Uni qo\'lda tahrirlamang.',
    '',
    row(["Yo'nalish", 'Mavzu', 'Savol', 'Easy', 'Medium', 'Hard', 'Yangi bazada']),
    row(['---', '---:', '---:', '---:', '---:', '---:', '---']),
  ];
  for (const c of categories) {
    const own = questions.filter((q) => q.category === c.slug);
    lines.push(row([c.name, topics.filter((t) => t.categorySlug === c.slug).length, own.length, ...levels(own), c.isActive ? 'ochiq' : 'yopiq']));
  }
  lines.push(row(['**Jami**', topics.length, questions.length, ...levels(questions), '']));
  for (const c of categories) {
    const own = topics.filter((t) => t.categorySlug === c.slug);
    if (!own.length) continue;
    lines.push('', `## ${c.name}`, '', row(['Mavzu', 'Easy', 'Medium', 'Hard']), row(['---', '---:', '---:', '---:']));
    for (const t of own) lines.push(row([t.name, ...levels(questions.filter((q) => q.category === c.slug && q.topic === t.slug))]));
  }
  return `${lines.join('\n')}\n`;
}

if (require.main === module) {
  const file = path.join(__dirname, '../../docs/SAVOLLAR.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buildReport());
  console.log(`Yozildi: ${file}`);
}

module.exports = { buildReport };
