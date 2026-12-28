// Testga savol tanlash. Bazaga murojaat qilmaydi, shuning uchun alohida sinash oson.
const { DIFFICULTY_LEVELS } = require('../config/constants');

// Fisher-Yates aralashtirish
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Yangi savol oldin (katta testda undan ham oldin xato qilingani, count: -1). Hammasi ishlatilgan bo'lsa: kamroq chiqqani, keyin eskiroq testdagisi, keyin xato qilingani.
function compareUsage(a, b) {
  return a.count - b.count || a.last - b.last || Number(a.isCorrect) - Number(b.isCorrect);
}
const UNUSED = { count: 0, last: 0, isCorrect: false };

// Ishlatilgan savolning "narxi": boshqa qiyinlikda yangi savol bo'lsa, o'shani olish foydaliroq bo'lishi mumkin
const repeatCost = (usage) => (usage.count <= 0 ? 0 : usage.isCorrect ? 1 : 0.5);

/**
 * Savollar yo'nalishlar orasida teng bo'linadi, qiyinlik esa har bir yo'nalishdagi bilimga qarab olinadi.
 * @param {object[]} candidates  category va topic populate qilingan savollar
 * @param {Map<string, {count, last, isCorrect}>} usage  savol _id -> foydalanuvchidagi tarixi
 * @param {(categoryName: string) => Record<1|2|3, number>} mixOf  yo'nalish -> qiyinlik ulushlari
 */
function pickQuestions(candidates, usage, size, mixOf) {
  const usageOf = (q) => usage.get(String(q._id)) || UNUSED;
  const categories = new Map();
  for (const q of shuffle(candidates)) {
    const id = String(q.category._id);
    if (!categories.has(id)) {
      categories.set(id, { mix: mixOf(q.category.name), pools: { 1: [], 2: [], 3: [] }, need: { 1: 0, 2: 0, 3: 0 }, taken: 0, left: 0 });
    }
    const c = categories.get(id);
    c.pools[q.difficulty].push(q);
    c.left++;
  }

  const topicLoad = new Map();
  const loadOf = (q) => topicLoad.get(String(q.topic._id)) || 0;
  const best = (pool) =>
    pool.reduce((a, b) => ((compareUsage(usageOf(a), usageOf(b)) || loadOf(a) - loadOf(b)) <= 0 ? a : b));

  const picked = [];
  const need = { 1: 0, 2: 0, 3: 0 }; // butun testda yetishmayotgan ulush (yo'nalishdan 1-2 savol olinganda kerak)
  while (picked.length < size) {
    const open = [...categories.values()].filter((c) => c.left > 0);
    if (open.length === 0) break;
    const c = open.reduce((a, b) => (b.taken < a.taken ? b : a));
    for (const d of DIFFICULTY_LEVELS) {
      c.need[d] += c.mix[d];
      need[d] += c.mix[d];
    }

    let choice = null;
    for (const d of DIFFICULTY_LEVELS) {
      if (c.pools[d].length === 0) continue;
      const q = best(c.pools[d]);
      // Darajaga umuman mos kelmaydigan qiyinlik faqat boshqa savol qolmaganda olinadi
      const score = c.need[d] + need[d] - repeatCost(usageOf(q)) - (c.mix[d] === 0 ? 100 : 0);
      if (!choice || score > choice.score) choice = { d, q, score };
    }

    const { d, q } = choice;
    c.pools[d].splice(c.pools[d].indexOf(q), 1);
    c.need[d]--;
    need[d]--;
    c.taken++;
    c.left--;
    topicLoad.set(String(q.topic._id), loadOf(q) + 1);
    picked.push(q);
  }
  return shuffle(picked);
}

module.exports = { pickQuestions };
