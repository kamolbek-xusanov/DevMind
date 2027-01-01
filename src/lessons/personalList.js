// Papkadagi darslar.json ni o'qiydi va tekshiradi. Format:
//   { "javascript": [ { "title": "Looplar", "file": "JavaScript-Looplar.pdf" },
//                     { "title": "JS asoslari", "url": "https://gamma.app/docs/..." } ] }
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LIST_FILE = 'darslar.json';

function readPersonalList(dir, knownSlugs) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, LIST_FILE), 'utf8').replace(/^\uFEFF/, ''));
  const errors = [];
  const lessons = [];
  const seen = new Set();

  for (const [categorySlug, items] of Object.entries(data)) {
    if (!knownSlugs.includes(categorySlug)) errors.push(`Bunday yo'nalish yo'q: ${categorySlug}`);
    if (!Array.isArray(items)) {
      errors.push(`${categorySlug}: ro'yxat [ ] bo'lishi kerak`);
      continue;
    }
    for (const item of items) {
      const title = typeof item?.title === 'string' ? item.title.trim() : '';
      const where = `${categorySlug} / ${title || '(nomsiz)'}`;
      if (!title) errors.push(`${where}: title yozilmagan`);
      if (seen.has(where)) errors.push(`${where}: ikki marta yozilgan`);
      seen.add(where);

      if (Boolean(item?.file) === Boolean(item?.url)) {
        errors.push(`${where}: file yoki url dan faqat bittasi kerak`);
      } else if (item.url) {
        if (!/^https:\/\/\S+$/.test(item.url)) errors.push(`${where}: havola https:// bilan boshlanishi kerak`);
        lessons.push({ categorySlug, title, url: item.url });
      } else {
        const filePath = path.join(dir, path.basename(item.file)); // faqat shu papkaning o'zidan
        if (!fs.existsSync(filePath)) {
          errors.push(`${where}: fayl topilmadi: ${item.file}`);
          continue;
        }
        const content = fs.readFileSync(filePath);
        const hash = crypto.createHash('sha256').update(content).digest('hex');
        lessons.push({ categorySlug, title, fileName: path.basename(filePath), hash });
      }
    }
  }
  if (errors.length) throw new Error(`${LIST_FILE} da xato:\n- ${errors.join('\n- ')}`);
  if (lessons.length === 0) throw new Error(`${LIST_FILE} bo'sh`);
  return lessons;
}

module.exports = { readPersonalList, LIST_FILE };
