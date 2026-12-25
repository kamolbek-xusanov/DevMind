const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { OLD_MENU } = require('../src/bot/keyboards');
const { deliverPendingFeedback } = require('../src/bot/handlers/test');

const session = () => h.TestSession.findOne().lean();
const [A, B] = [0, 1];
const wrong = () => h.option(false);

async function setup(count = 20, userIds = [1]) {
  const c = await h.addCategory('a', count);
  for (const id of userIds) await h.createUser(id, [c]);
  return c;
}

describe('bot oqimi', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('javobdan oldin to\'g\'ri javob va izoh ko\'rinmaydi', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    const [q] = t.sent(1);
    assert.match(q.payload.text, /Savol 1\/20/);
    assert.doesNotMatch(q.payload.text, /MAXFIY|To'g'ri|Qoida|Sodda/);
    assert.equal(t.last(1).data.length, 5);
    assert.ok(t.last(1).data.every((d) => Buffer.byteLength(d) <= 64));
  });

  test('20 savol to\'liq: natija, foiz, xato mavzular', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    for (let i = 0; i < 20; i++) {
      const q = t.last(1);
      const isRight = i < 15; // 15 to'g'ri, 5 xato
      await t.press(1, q.data[await h.option(isRight)], q.id);
      if (isRight) {
        assert.ok(t.calls.some((c) => c.method === 'deleteMessage' && c.payload.message_id === q.id));
        if (i < 14) assert.match(t.sent(1).at(-1).payload.text, new RegExp(`To'g'ri![^]*Savol ${i + 2}/20`));
        continue;
      }
      assert.match(t.sent(1).at(-1).payload.text, /Noto'g'ri[^]*Sabab[^]*To'g'ri javob[^]*MAXFIY-SABAB/);
      const next = t.last(1);
      await t.press(1, next.data[0], next.id);
    }
    const result = t.sent(1).at(-1).payload.text;
    assert.match(result, /15\/20<\/b> \(75%\)/);
    assert.match(result, /Cat a: Topic a: 5 ta xato/);
    assert.equal((await session()).status, 'completed');
  });

  test('ikki marta bosish va eski tugmalar rad etiladi', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    const q = t.last(1);
    const first = await wrong();
    await t.press(1, q.data[first], q.id);
    const count = t.sent(1).length;
    await t.press(1, q.data[(first + 1) % 4], q.id);
    assert.equal((await session()).items[0].selectedIndex, first);
    assert.equal(t.sent(1).length, count);
    const next = t.last(1);
    await t.press(1, next.data[0], next.id);
    await t.press(1, next.data[0], next.id);
    await t.press(1, q.data[B], q.id);
    assert.equal((await session()).currentIndex, 1);
    assert.equal((await session()).items[1].selectedIndex, null);
  });

  test('pauza, menyu va davom ettirish', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    const q = t.last(1);
    await t.press(1, q.data[4], q.id);
    assert.equal((await session()).isPaused, true);
    await t.press(1, q.data[A], q.id);
    assert.equal((await session()).items[0].selectedIndex, null);
    await t.text(1, OLD_MENU.TEST);
    assert.match(t.sent(1).at(-1).payload.text, /tugallanmagan test bor: <b>0\/20/);
    assert.equal(t.last(1).data.length, 1);
    const resume = t.last(1);
    await t.press(1, resume.data[0], resume.id);
    assert.equal((await session()).isPaused, false);
    assert.match(t.sent(1).at(-1).payload.text, /Savol 1\/20/);
    assert.equal(await h.TestSession.countDocuments(), 1);
  });

  test('izoh yuborilmadi: javob saqlanadi va bot qayta yonganda izoh keladi', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    const q = t.last(1);
    t.fail((method) => method === 'sendMessage');
    const B = await wrong();
    await t.press(1, q.data[B], q.id);
    let s = await session();
    assert.equal(s.items[0].selectedIndex, B);
    assert.equal(s.feedbackPending, true);
    const answeredAt = s.items[0].answeredAt.getTime();

    const restarted = h.makeBot();
    await deliverPendingFeedback(restarted.bot.api);
    assert.match(restarted.sent(1).at(-1).payload.text, /Sabab \d/);
    s = await session();
    assert.equal(s.feedbackPending, false);
    assert.equal(s.items[0].answeredAt.getTime(), answeredAt, 'javob qayta yozilmadi');
    await deliverPendingFeedback(restarted.bot.api);
    assert.equal(restarted.sent(1).length, 1, 'ikkinchi marta yuborilmaydi');
    const next = restarted.last(1);
    await restarted.press(1, next.data[0], next.id);
    assert.equal((await session()).currentIndex, 1);
  });

  for (const [name, reenter] of [
    ['/start', (t) => t.text(1, '/start')],
    ['eski tugma', (t, q) => t.press(1, q.data[0], q.id)],
    ['Testni boshlash', (t) => t.text(1, OLD_MENU.TEST)],
  ]) {
    test(`izoh yuborilmadi: "${name}" orqali qayta kirganda keladi`, async () => {
      await setup();
      const t = h.makeBot();
      await t.text(1, OLD_MENU.TEST);
      const q = t.last(1);
      t.fail((method) => method === 'sendMessage');
      const B = await wrong();
      await t.press(1, q.data[B], q.id);
      t.fail(() => false);
      await reenter(t, q);
      assert.ok(t.sent(1).some((c) => c.payload.text.includes('Sabab ')));
      const s = await session();
      assert.equal(s.items[0].selectedIndex, B);
      assert.equal(s.feedbackPending, false);
    });
  }

  test('answerCallbackQuery xato bersa ham javob yoziladi', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    const q = t.last(1);
    t.fail((method) => method === 'answerCallbackQuery');
    const A = await wrong();
    await t.press(1, q.data[A], q.id);
    assert.equal((await session()).items[0].selectedIndex, A);
    assert.match(t.sent(1).at(-1).payload.text, /Sabab \d/);
  });

  test('natija yuborilmasa, tugma qayta bosilganda keladi', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    let next;
    for (let i = 0; i < 20; i++) {
      const q = t.last(1);
      await t.press(1, q.data[await wrong()], q.id);
      next = t.last(1);
      if (i === 19) t.fail((method) => method === 'sendMessage');
      await t.press(1, next.data[0], next.id);
    }
    t.fail(() => false);
    await t.press(1, next.data[0], next.id);
    assert.match(t.sent(1).at(-1).payload.text, /Test tugadi/);
  });

  test('ikki user parallel: progress aralashmaydi', async () => {
    await setup(20, [1, 2]);
    const t = h.makeBot();
    await Promise.all([t.text(1, OLD_MENU.TEST), t.text(2, OLD_MENU.TEST)]);
    const q1 = t.last(1);
    const q2 = t.last(2);
    await t.press(2, q1.data[A], q1.id); // begona tugma
    await Promise.all([t.press(1, q1.data[A], q1.id), t.press(2, q2.data[B], q2.id)]);
    const all = await h.TestSession.find().populate('user').lean();
    const by = Object.fromEntries(all.map((s) => [s.user.telegramId, s]));
    assert.equal(by[1].items[0].selectedIndex, A);
    assert.equal(by[2].items[0].selectedIndex, B);
  });

  test('statistika: xato savolning to\'liq izohi', async () => {
    await setup();
    const t = h.makeBot();
    await t.text(1, OLD_MENU.STATS);
    assert.match(t.sent(1).at(-1).payload.text, /Hali tugatilgan test/);
    await t.text(1, OLD_MENU.TEST);
    let q = t.last(1);
    await t.press(1, q.data[await h.option(true)], q.id);
    q = t.last(1);
    await t.press(1, q.data[await wrong()], q.id);
    await t.text(1, OLD_MENU.STATS);
    const text = t.sent(1).at(-1).payload.text;
    assert.match(text, /Javoblar: 2\nTo'g'ri: 1 \(50%\)\nNoto'g'ri: 1/);
    const results = t.last(1);
    await t.press(1, results.data[0], results.id);
    assert.match(t.sent(1).at(-1).payload.text, /Oxirgi xatolaringiz[^]*MAXFIY-SABAB/);
  });

  test('kam savol va yo\'nalishsiz holat xabarlari', async () => {
    await setup(14);
    const t = h.makeBot();
    await t.text(1, OLD_MENU.TEST);
    assert.match(t.sent(1).at(-1).payload.text, /14 ta bor, yana <b>6 ta<\/b> yetishmayapti/);
    await t.text(9, OLD_MENU.TEST);
    assert.match(t.sent(9).at(-1).payload.text, /yo'nalish tanlang/);
  });

  test('regressiya: /start, /menu, tanlov, menyu tugmalari, fallback', async () => {
    const c = await h.addCategory('a', 1);
    const t = h.makeBot();
    await t.text(7, '/start');
    assert.match(t.sent(7)[0].payload.text, /xush kelibsiz/);
    assert.equal(t.sent(7).length, 2);
    const picker = t.last(7);
    await t.press(7, picker.data[0], picker.id);
    let user = await h.User.findOne({ telegramId: 7 });
    assert.deepEqual(user.selectedCategories.map(String), [String(c._id)]);
    await t.press(7, picker.data[0], picker.id);
    user = await h.User.findOne({ telegramId: 7 });
    assert.equal(user.selectedCategories.length, 0);
    await t.press(7, picker.data[0], 1); // eskirgan oyna
    assert.equal((await h.User.findOne({ telegramId: 7 })).selectedCategories.length, 0);
    for (const [input, expected] of [
      ['/menu', /Asosiy menyu/],
      [OLD_MENU.STATS, /Hali tugatilgan test/],
      [OLD_MENU.MISTAKES, /Xatolar yo'q/],
      [OLD_MENU.ABOUT, /DevMind/],
      ['abc', /Tushunmadim/],
    ]) {
      await t.text(7, input);
      assert.match(t.sent(7).at(-1).payload.text, expected);
    }
    await t.press(7, 'unknown', 1);
    assert.match(t.calls.at(-1).payload.text, /ishlamaydi/);
    assert.equal(await h.User.countDocuments(), 1);
  });
});
