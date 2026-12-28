// Javoblardan bilim balli (0-100) va shu ballga mos savol qiyinligi.
//
// Oddiy foiz bu yerda yaramaydi: faqat oson savollarga to'g'ri javob bergan odam ham 100% oladi.
// Shuning uchun har bir qiyinlikdagi aniqlik alohida olinadi va qiyin savol ko'proq vaznga ega bo'ladi.
const { DIFFICULTY_LEVELS } = require('../config/constants');

const WEIGHT = { 1: 1, 2: 2, 3: 3 };
const HARDER = 0.6; // savol berilmagan qiyinlikdagi taxminiy aniqlik: osonrog'idagidan shuncha marta past

/**
 * @param {{difficulty?: number, isCorrect: boolean}[]} answers
 * @returns {number} 0-100
 */
function abilityScore(answers) {
  if (answers.length === 0) return 0;
  const seen = { 1: [0, 0], 2: [0, 0], 3: [0, 0] }; // [to'g'ri, jami]
  for (const a of answers) {
    const s = seen[a.difficulty || 2]; // eski sessiyalarda qiyinlik saqlanmagan
    s[1]++;
    if (a.isCorrect) s[0]++;
  }
  // Oson savol berilmagan bo'lsa, qiyinroqlaridagi aniqlik uning uchun ham amal qiladi
  const hardTotal = seen[2][1] + seen[3][1];
  let expected = hardTotal ? Math.max(0.5, (seen[2][0] + seen[3][0]) / hardTotal) : 0.5;

  let got = 0;
  let max = 0;
  for (const d of DIFFICULTY_LEVELS) {
    const [right, total] = seen[d];
    const accuracy = (right + expected) / (total + 1); // javob ko'paygani sari taxminning ta'siri yo'qoladi
    got += WEIGHT[d] * accuracy;
    max += WEIGHT[d];
    expected = accuracy * HARDER;
  }
  return Math.round((got / max) * 100);
}

// Ball -> testdagi oson, o'rta va qiyin savollar ulushi (chegaralar level.js dagi darajalar bilan bir xil)
const MIXES = [
  [90, { 1: 0, 2: 0.3, 3: 0.7 }], // Yuqori
  [75, { 1: 0.1, 2: 0.4, 3: 0.5 }], // Yaxshi
  [55, { 1: 0.25, 2: 0.5, 3: 0.25 }], // O'rta
  [35, { 1: 0.5, 2: 0.4, 3: 0.1 }], // Asosiy
  [0, { 1: 0.7, 2: 0.3, 3: 0 }], // Boshlang'ich
];
const mixFor = (score) => MIXES.find(([min]) => score >= min)[1];

// Boshlang'ich test: hamma qiyinlikdan teng
const EQUAL_MIX = { 1: 1 / 3, 2: 1 / 3, 3: 1 / 3 };

module.exports = { abilityScore, mixFor, EQUAL_MIX };
