// 10 kunlik katta test: qachon ochiladi, savol tanlash, takrorlanmaslik, 06:00 xabari.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { MENU } = require('../src/bot/keyboards');
const service = require('../src/services/testService');
const { runDaily } = require('../src/services/dailyService');
const { sendDailyInvite } = require('../src/bot/handlers/test');
const { dailySlot, examCycle } = require('../src/utils/time');

const timezone = 'Asia/Tashkent';
const DAY = 24 * 3600 * 1000;
const lastText = (t, id) => t.sent(id).at(-1).payload.text;

// createdAt o'zgarmas maydon, shuning uchun to'g'ridan-to'g'ri kolleksiyaga yoziladi
const joined = (user, daysAgo) =>
  h.User.collection.updateOne({ _id: user._id }, { $set: { createdAt: new Date(Date.now() - daysAgo * DAY) } });

async function setup({ questions = 60, daysAgo = 10, placed = true } = {}) {
  const c = await h.addCategory('a', questions);
  const user = await h.createUser(1, [c]);
  await joined(user, daysAgo);
  if (placed) await h.place(user, c, { right: 12 });
  return { c, user, t: h.makeBot() };
}

async function solve(t, id, total) {
  const user = await h.User.findOne({ telegramId: id });
  for (let i = 0; i < total; i++) {
    const s = await service.getOpenSession(user._id);
    const q = t.last(id);
    await t.press(id, q.data[s.items[s.currentIndex].correctIndex], q.id);
  }
}

test('davr hisobi: 10-kuni 06:00 da ochiladi', () => {
  const join = new Date('2026-12-25T15:00:00+05:00');
  const cycle = (iso) => Object.values(examCycle(join, new Date(iso), timezone));
  assert.deepEqual(cycle('2026-12-25T15:01:00+05:00'), [0, false, '2027-01-04']);
  assert.deepEqual(cycle('2027-01-04T05:59:00+05:00'), [0, false, '2027-01-04']);
  assert.deepEqual(cycle('2027-01-04T06:00:00+05:00'), [1, true, '2027-01-14']);
  assert.deepEqual(cycle('2027-01-13T23:00:00+05:00'), [1, false, '2027-01-14']);
  assert.deepEqual(cycle('2027-01-14T06:00:00+05:00'), [2, true, '2027-01-24']);
  // 06:00 dan oldin qo'shilgan odam kechagi kunga tegishli
  assert.equal(examCycle(new Date('2026-12-25T05:00:00+05:00'), join, timezone).nextDayKey, '2027-01-03');
});

describe('katta test', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('muddati kelmagan bo\'lsa, sana aytiladi va test yaratilmaydi', async () => {
    const { t } = await setup({ daysAgo: 9 });
    await t.text(1, MENU.EXAM);
    assert.match(lastText(t, 1), /Birinchisi: <b>\d\d\.\d\d\.\d{4}/);
    assert.equal(await h.TestSession.countDocuments({ type: 'exam' }), 0);
  });

  test('50 savol: xato qilinganlar albatta kiradi, natija va qayta bosish', async () => {
    const { t, user } = await setup();
    const placement = await h.TestSession.findOne().lean();
    const wrong = placement.items.filter((i) => !i.isCorrect).map((i) => String(i.question));
    await t.text(1, MENU.EXAM);
    assert.match(lastText(t, 1), /Katta test[^]*50 ta savol[^]*Savol 1\/50/);
    const s = await service.getExamSession(user._id, 1);
    assert.equal(s.type, 'exam');
    const ids = new Set(s.items.map((i) => String(i.question)));
    assert.equal(ids.size, 50, 'savollar takrorlanmaydi');
    assert.equal(wrong.length, 8);
    assert.ok(wrong.every((id) => ids.has(id)));
    await solve(t, 1, 50);
    assert.match(lastText(t, 1), /Test tugadi[^]*Katta test[^]*50\/50/);
    assert.doesNotMatch(lastText(t, 1), /Oldingi katta test/);
    await t.text(1, '/exam');
    assert.match(lastText(t, 1), /1-katta testni bajardingiz: <b>50\/50[^]*Keyingisi/);
    assert.equal(await h.TestSession.countDocuments({ type: 'exam' }), 1);
  });

  test('ikkinchi katta testda oldingi natija ko\'rinadi; savol kam bo\'lsa, bori olinadi', async () => {
    const { t, user } = await setup({ questions: 22, daysAgo: 25 });
    const old = await h.place(user, await h.Category.findOne(), { right: 15 });
    await h.TestSession.updateOne({ _id: old._id }, { type: 'exam', examNumber: 1 });
    await t.text(1, MENU.EXAM);
    assert.match(lastText(t, 1), /Savol 1\/22/);
    await solve(t, 1, 22);
    assert.match(lastText(t, 1), /22\/22[^]*Oldingi katta test: 15\/20 \(75%\)/);
  });

  test('parallel bosish: bitta sessiya; ochiq test bo\'lsa, faqat davom ettirish', async () => {
    const { t } = await setup();
    await Promise.all([1, 2, 3, 4].map(() => t.press(1, 'exam:start', 5)));
    assert.equal(await h.TestSession.countDocuments({ type: 'exam' }), 1);
    await t.text(1, MENU.DAILY);
    assert.match(lastText(t, 1), /tugallanmagan test bor: <b>0\/50/);
  });

  test('darajasi aniqlanmagan odamga avval boshlang\'ich test beriladi', async () => {
    const { t, user } = await setup({ placed: false });
    await t.text(1, MENU.EXAM);
    assert.match(lastText(t, 1), /Avval bilimingizni aniqlaymiz[^]*Savol 1\/20/);
    assert.equal(await service.getExamSession(user._id, 1), null);
  });

  test('06:00 xabari: faqat ochilgan kuni katta test tugmasi bor', async () => {
    const { t, user } = await setup({ daysAgo: 0 });
    const run = (day) =>
      runDaily({ timezone, now: new Date(`${day}T06:00:00+05:00`), send: (u, info) => sendDailyInvite(t.bot.api, u, info) });
    await h.User.collection.updateOne({ _id: user._id }, { $set: { createdAt: new Date('2030-01-01T12:00:00+05:00') } });
    await run('2030-01-10');
    assert.deepEqual(t.last(1).data, ['daily:start']);
    await run('2030-01-11');
    assert.deepEqual(t.last(1).data, ['daily:start', 'exam:start']);
    assert.match(lastText(t, 1), /Bugun 1-katta test ham ochildi/);
    // Kundalik test xabardan oldin bajarilgan: xabar faqat katta test haqida
    await h.place(user, await h.Category.findOne(), { dayKey: '2030-01-21' });
    await run('2030-01-21');
    assert.deepEqual(t.last(1).data, ['exam:start']);
    assert.equal(dailySlot(new Date('2030-01-21T06:00:00+05:00'), timezone).dayKey, '2030-01-21');
  });
});
