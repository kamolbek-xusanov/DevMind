// text/*.md darsliklarini o'qiydi. Fayl nomi yo'nalish slug'iga teng. Format:
//
//   # Yo'nalish nomi
//   Kirish matni
//   ## mavzu-slug          (bank yoki topics.js dagi mavzu bilan bir xil)
//   Oddiy markdown: matn, ro'yxat, ``` kod bloki
//   ! Ko'p uchraydigan xato
//   > Eslab qoling
//
// "```js run" blokidan keyin "```out" turadi: testlar kodni bajarib, natijani solishtiradi.
const fs = require('fs');
const path = require('path');

const TEXT_DIR = path.join(__dirname, 'text');

const listSlugs = () =>
  fs.readdirSync(TEXT_DIR).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort();

// Qatorlarni bloklarga ajratadi: { type: 'code' | 'list' | 'mistake' | 'rule' | 'text', ... }
function parseBlocks(lines, where) {
  const blocks = [];
  let paragraph = null; // davom etayotgan matn yoki ro'yxat
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('```')) {
      const end = lines.indexOf('```', i + 1);
      if (end === -1) throw new Error(`${where}: kod bloki yopilmagan`);
      const [lang, flag] = line.slice(3).split(' ');
      blocks.push({ type: 'code', lang, run: flag === 'run', code: lines.slice(i + 1, end).join('\n') });
      i = end;
      paragraph = null;
    } else if (line.trim() === '') {
      paragraph = null;
    } else if (/^[!>] /.test(line)) {
      blocks.push({ type: line[0] === '!' ? 'mistake' : 'rule', text: line.slice(2) });
      paragraph = null;
    } else if (/^(- |\d+\. )/.test(line)) {
      const ordered = /^\d/.test(line);
      if (paragraph?.type !== 'list' || paragraph.ordered !== ordered) {
        blocks.push((paragraph = { type: 'list', ordered, items: [] }));
      }
      paragraph.items.push(line.replace(/^(- |\d+\. )/, ''));
    } else if (paragraph?.type === 'text') {
      paragraph.text += ` ${line}`;
    } else {
      blocks.push((paragraph = { type: 'text', text: line }));
    }
  }
  return blocks;
}

function parseLesson(slug) {
  const source = fs.readFileSync(path.join(TEXT_DIR, `${slug}.md`), 'utf8').replace(/\r\n/g, '\n');
  // "## " faqat kod blokidan tashqarida mavzu boshlaydi
  const parts = [[]];
  let inCode = false;
  for (const line of source.split('\n')) {
    if (line.startsWith('```')) inCode = !inCode;
    if (!inCode && line.startsWith('## ')) parts.push([]);
    parts.at(-1).push(line);
  }
  const [[title, ...intro], ...topics] = parts;
  return {
    slug,
    title: title.replace(/^# /, ''),
    intro: parseBlocks(intro, slug),
    topics: topics.map(([head, ...body]) => {
      const topic = head.slice(3).trim();
      return { slug: topic, blocks: parseBlocks(body, `${slug}: ${topic}`) };
    }),
  };
}

module.exports = { listSlugs, parseLesson };
