// Boshlang'ich test va darajaga mos savollar. Haqiqiy savollar bazasi (seed) bilan tekshiriladi.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { MENU } = require('../src/bot/keyboards');
const service = require('../src/services/testService');
const stats = require('../src/services/statsService');
const { abilityScore, mixFor } = require('../src/utils/ability');
const { pickQuestions } = require('../src/services/pickService');

const answers = (...groups) =>
  groups.flatMap(([right, total], d) => Array.from({ length: total }, (_, i) => ({ difficulty: d + 1, isCorrect: i < right })));
const average = (items) => items.reduce((s, i) => s + i.difficulty, 0) / items.length;
const countBy = (items, d) => items.filter((i) => i.difficulty === d).length;

// Uch qiyinlikda teng savolli yo'nalish
async function mixedCategory(slug, count = 90) {
  const c = await h.addCategory(slug, count);
  const qs = await h.Question.find({ category: c._id }).select('_id').lean();
  for (const d of [2, 3]) {
    await h.Question.updateMany({ _id: { $in: qs.filter((_, i) => i % 3 === d - 1).map((q) => q._id) } }, { difficulty: d });
  }
  return c;
}

// Testni oxirigacha yechadi. knows(item): shu savolni biladimi
async function solve(userId, session, knows) {
  for (let i = 0; i < session.items.length; i++) {
    const item = session.items[i];
    await service.setMessage({ ...session, currentIndex: i }, 1);
    const option = knows(item) ? item.correctIndex : (item.correctIndex + 1) % 4;
    assert.ok(await service.recordAnswer(userId, session._id, i, option, 1));
    assert.ok(await service.goNext(userId, session._id, i, 1));
  }
}

describe('ball', () => {
  test('faqat oson savollarni bilish yuqori daraja bermaydi', () => {
    assert.ok(abilityScore(answers([20, 20], [0, 0], [0, 0])) < 55);
    assert.ok(abilityScore(answers([7, 7], [7, 7], [6, 6])) >= 90);
    assert.ok(abilityScore(answers([0, 0], [6, 6], [14, 14])) >= 90, 'oson savol berilmagan kuchli user pasaymaydi');
    assert.ok(abilityScore(answers([2, 7], [2, 7], [1, 6])) < 35, 'tavakkal javoblar');
    assert.equal(abilityScore([]), 0);
  });
  test('ulushlar yig\'indisi 1, daraja oshsa qiyinlik ham oshadi', () => {
    const means = [0, 35, 55, 75, 90].map((s) => {
      const m = mixFor(s);
      assert.ok(Math.abs(m[1] + m[2] + m[3] - 1) < 1e-9);
      return m[1] + 2 * m[2] + 3 * m[3];
    });
    assert.deepEqual([...means].sort((a, b) => a - b), means);
  });
  test('15 yo\'nalishdan bittadan olinsa ham qiyinlik aralash bo\'ladi', () => {
    const qs = [];
    for (let c = 0; c < 15; c++) for (let i = 0; i < 21; i++) qs.push({ _id: `${c}-${i}`, category: { _id: c, name: `c${c}` }, topic: { _id: c }, difficulty: (i % 3) + 1 });
    const items = pickQuestions(qs, new Map(), 20, () => mixFor(60));
    for (const [d, n] of [[1, 5], [2, 10], [3, 5]]) assert.ok(Math.abs(countBy(items, d) - n) <= 1, `${d}: ${countBy(items, d)}`);
    assert.equal(new Set(items.map((q) => q.category._id)).size, 15);
  });
});

describe('boshlang\'ich test', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('yangi user: /start -> yo\'nalish -> boshlang\'ich test -> daraja -> kundalik test', async () => {
    const c = await mixedCategory('a');
    const t = h.makeBot();
    await t.text(1, '/start');
    assert.ok(t.sent(1).some((m) => /Birinchi qadam/.test(m.payload.text)));
    const picker = t.last(1);
    await t.press(1, 'pr:all', picker.id); // hali tanlamagan
    assert.match(t.sent(1).at(-1).payload.text, /Avval yo'nalish tanlang/);
    assert.equal(await h.TestSession.countDocuments(), 0);
    const picker2 = t.last(1);
    await t.press(1, `cat:toggle:${c._id}`, picker2.id);
    await t.press(1, 'pr:all', picker2.id);
    assert.match(t.sent(1).at(-1).payload.text, /Avval bilimingizni aniqlaymiz[^]*Savol 1\/20/);

    const s = await h.TestSession.findOne().lean();
    assert.equal(s.type, 'placement');
    assert.ok([1, 2, 3].every((d) => countBy(s.items, d) >= 6));
    assert.deepEqual(s.items.map((i) => i.difficulty), s.items.map((i) => i.difficulty).sort(), 'osondan qiyinga');
    for (let i = 0; i < 20; i++) {
      const q = t.last(1);
      await t.press(1, q.data[await h.option(true)], q.id);
    }
    assert.match(t.sent(1).at(-1).payload.text, /Boshlang'ich test[^]*Bilim darajangiz: <b>Yuqori[^]*Yo'nalishlar:[^]*Cat a: <b>Yuqori/);
    await t.text(1, MENU.DAILY);
    const daily = await h.TestSession.findOne({ status: 'in_progress' }).lean();
    assert.equal(daily.type, 'daily');
    assert.equal(countBy(daily.items, 1), 0, 'kuchli userga oson savol berilmaydi');
  });

  test('birinchi bosilgan tugma "Kundalik test" bo\'lsa ham avval daraja aniqlanadi', async () => {
    const c = await mixedCategory('a');
    await h.createUser(1, [c]);
    const t = h.makeBot();
    await t.text(1, MENU.DAILY);
    const s = await h.TestSession.findOne().lean();
    assert.deepEqual([s.type, s.dayKey], ['placement', undefined]);
  });

  test('oldin test yechgan user boshlang\'ich testni qayta yechmaydi', async () => {
    const c = await mixedCategory('a');
    const u = await h.createUser(1, [c]);
    await h.place(u, c);
    assert.equal((await service.startTest(u._id, [c])).session.type, 'practice');
  });

  test('har bir yo\'nalishning o\'z darajasi bor', async () => {
    const [a, b] = [await mixedCategory('a'), await mixedCategory('b')];
    const u = await h.createUser(1, [a, b]);
    const { session } = await service.startTest(u._id, [a, b]);
    await solve(u._id, session, (i) => i.categoryName === 'Cat a'); // a ni biladi, b ni bilmaydi
    const next = (await service.startTest(u._id, [a, b])).session;
    const of = (name) => next.items.filter((i) => i.categoryName === name);
    assert.equal(of('Cat a').length, 10);
    assert.ok(average(of('Cat a')) > 2.4, `a: ${average(of('Cat a'))}`);
    assert.ok(average(of('Cat b')) < 1.6, `b: ${average(of('Cat b'))}`);
  });

  test('bilim o\'ssa, savollar qiyinlashadi', async () => {
    const c = await mixedCategory('a', 200);
    const u = await h.createUser(1, [c]);
    await solve(u._id, (await service.startTest(u._id, [c])).session, () => false);
    const seen = [];
    for (let n = 0; n < 5; n++) {
      const { session } = await service.startTest(u._id, [c]);
      seen.push(average(session.items));
      await solve(u._id, session, () => true);
    }
    assert.ok(seen[0] < 1.5 && seen.at(-1) > 2, seen.join(' '));
    assert.ok((await stats.getLevel(u._id)).score > 55);
  });
});
