// Eski "Davom ettirish" tugmasi va yetib bormagan natija.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { OLD_MENU } = require('../src/bot/keyboards');
const { deliverPendingResults } = require('../src/bot/handlers/test');
const service = require('../src/services/testService');

const session = () => h.TestSession.findOne().lean();
const snapshot = async () => JSON.stringify(await session());
const results = (t, chatId = 1) => t.sent(chatId).filter((c) => c.payload.text.includes('Test tugadi'));
const isResult = (method, payload) => method === 'sendMessage' && payload.text.includes('Test tugadi');

async function start(userIds = [1]) {
  const c = await h.addCategory('a', 20);
  for (const id of userIds) await h.createUser(id, [c]);
  const t = h.makeBot();
  await t.text(1, OLD_MENU.TEST);
  return t;
}

async function pause(t) {
  const q = t.last(1);
  await t.press(1, q.data[4], q.id);
  return t.last(1); // "Davom ettirish" xabari
}

// 20 savolga javob beradi. Natija yuborilishi xato beradi.
async function finishWithFailedResult(t) {
  t.fail(isResult);
  for (let i = 0; i < 20; i++) {
    const q = t.last(1);
    await t.press(1, q.data[await h.option(false)], q.id);
    const next = t.last(1);
    await t.press(1, next.data[0], next.id);
  }
  t.fail(() => false);
  return t.last(1); // "Natijani ko'rish" xabari
}

describe('resume va natija', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('faol sessiyaga eski resume tugmasi: hech narsa o\'zgarmaydi', async () => {
    const t = await start();
    const resume = await pause(t);
    await t.press(1, resume.data[0], resume.id);
    const before = await snapshot();
    const count = t.sent(1).length;
    await t.press(1, resume.data[0], resume.id);
    await t.press(1, resume.data[0], resume.id);
    assert.equal(await snapshot(), before);
    assert.equal(t.sent(1).length, count);
  });

  test('pauzadagi sessiya davom etadi, parallel bosishda 1 ta savol', async () => {
    const t = await start();
    const resume = await pause(t);
    const count = t.sent(1).length;
    await Promise.all([1, 2, 3].map(() => t.press(1, resume.data[0], resume.id)));
    assert.equal(t.sent(1).length, count + 1);
    assert.match(t.sent(1).at(-1).payload.text, /Savol 1\/20/);
    assert.equal((await session()).isPaused, false);
    const q = t.last(1);
    await t.press(1, q.data[0], q.id);
    assert.equal((await session()).items[0].selectedIndex, 0);
  });

  test('savol yuborilmasa, test tiqilib qolmaydi', async () => {
    const t = await start();
    const resume = await pause(t);
    t.fail((method) => method === 'sendMessage');
    await t.press(1, resume.data[0], resume.id);
    t.fail(() => false);
    await t.text(1, OLD_MENU.TEST);
    const again = t.last(1);
    await t.press(1, again.data[0], again.id);
    assert.match(t.sent(1).at(-1).payload.text, /Savol 1\/20/);
  });

  for (const [name, retry] of [
    ['bot qayta ishga tushganda', (t) => deliverPendingResults(t.bot.api)],
    ['/start', (t) => t.text(1, '/start')],
    ['Testni boshlash', (t) => t.text(1, OLD_MENU.TEST)],
    ['eski natija tugmasi', (t, next) => t.press(1, next.data[0], next.id)],
  ]) {
    test(`natija yuborilmadi: ${name} orqali 1 marta keladi`, async () => {
      const t = await start();
      const next = await finishWithFailedResult(t);
      let s = await session();
      assert.equal(s.status, 'completed');
      assert.equal(s.resultPending, true);
      assert.equal(results(t).length, 0);

      await retry(t, next);
      assert.equal(results(t).length, 1);
      await deliverPendingResults(t.bot.api);
      await t.press(1, next.data[0], next.id);
      await t.text(1, '/start');
      assert.equal(results(t).length, 1);
      s = await h.TestSession.findById(s._id).lean();
      assert.equal(s.resultPending, false);
    });
  }

  test('qayta urinish ham xato bo\'lsa, holat saqlanadi', async () => {
    const t = await start();
    await finishWithFailedResult(t);
    t.fail(isResult);
    await deliverPendingResults(t.bot.api);
    let s = await session();
    assert.equal(s.resultPending, true);
    assert.equal(s.resultLockUntil, null);
    t.fail(() => false);
    await deliverPendingResults(t.bot.api);
    assert.equal(results(t).length, 1);
  });

  test('parallel yetkazish: natija 1 marta', async () => {
    const t = await start();
    await finishWithFailedResult(t);
    await Promise.all([1, 2, 3, 4, 5].map(() => deliverPendingResults(t.bot.api)));
    assert.equal(results(t).length, 1);
  });

  test('o\'chib qolgan jarayonning band belgisi ishga tushishda ochiladi', async () => {
    const t = await start();
    await finishWithFailedResult(t);
    const s = await session();
    assert.ok(await service.claimResult(s.user, s._id)); // band qildi va "o'ldi"
    await deliverPendingResults(t.bot.api);
    assert.equal(results(t).length, 0);
    await service.releaseAllResultLocks();
    await deliverPendingResults(t.bot.api);
    assert.equal(results(t).length, 1);
  });

  test('boshqa user resume va natijaga ta\'sir qila olmaydi', async () => {
    const t = await start([1, 2]);
    const resume = await pause(t);
    let before = await snapshot();
    await t.press(2, resume.data[0], resume.id);
    assert.equal(await snapshot(), before);
    await t.press(1, resume.data[0], resume.id);

    const next = await finishWithFailedResult(t);
    before = await snapshot();
    await t.press(2, next.data[0], next.id);
    await t.text(2, '/start');
    const other = await h.User.findOne({ telegramId: 2 });
    const s = await session();
    assert.equal(await service.claimResult(other._id, s._id), null);
    assert.equal(await snapshot(), before);
    assert.equal(results(t, 2).length, 0);
    assert.equal(results(t, 1).length, 0);
  });
});
