// 06:00 xabari: bir marta yuborilishi, qayta ishga tushish, parallel nusxalar, xatolar.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { GrammyError, HttpError } = require('grammy');
const { createScheduler } = require('../src/scheduler');
const { sendDailyInvite } = require('../src/bot/handlers/test');
const { MENU } = require('../src/bot/keyboards');
const { dailySlot } = require('../src/utils/time');

const timezone = 'Asia/Tashkent';
const at = (hhmm, day = '2030-01-10') => new Date(`${day}T${hhmm}:00+05:00`);
const today = () => dailySlot(new Date(), timezone).dayKey;

// Har chaqiruv — alohida "server nusxasi"
function instance(send, now) {
  return createScheduler({ send, timezone, clock: () => now });
}

async function setup(ids = [1, 2, 3]) {
  const c = await h.addCategory('a', 20);
  for (const id of ids) await h.createUser(id, [c]);
  return c;
}
const collect = () => {
  const got = [];
  return [got, async (user, open) => got.push([user.telegramId, Boolean(open)])];
};
const tgError = (code, description, parameters) => new GrammyError('x', { ok: false, error_code: code, description, parameters }, 'sendMessage', {});
const statuses = async () =>
  Object.fromEntries((await h.DailyDelivery.find().populate('user')).map((d) => [d.user.telegramId, d.status]));

describe('kundalik test', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('05:59 da bugungi xabar ketmaydi, 06:00 da hammaga bir marta ketadi', async () => {
    await setup();
    const [got, send] = collect();
    await instance(send, at('05:59')).tick();
    assert.equal(got.length, 0);
    const s = instance(send, at('06:00'));
    await s.tick();
    await s.tick();
    assert.deepEqual(got.map((g) => g[0]).sort(), [1, 2, 3]);
  });

  test('server qayta ishga tushsa takrorlanmaydi, ertasi kuni yana ketadi', async () => {
    await setup();
    const [got, send] = collect();
    await instance(send, at('06:00')).tick();
    await instance(send, at('06:01')).tick();
    await instance(send, at('15:00')).tick();
    assert.equal(got.length, 3);
    await instance(send, at('06:00', '2030-01-11')).tick();
    assert.equal(got.length, 6);
  });

  test('06:00 da server o\'chiq bo\'lsa, 09:30 da kechikib ketadi; 22:00 dan keyin ketmaydi', async () => {
    await setup();
    const [got, send] = collect();
    await instance(send, at('22:01')).tick();
    assert.equal(got.length, 0);
    await instance(send, at('09:30')).tick();
    assert.equal(got.length, 3);
  });

  test('5 ta nusxa bir vaqtda: har userga bitta xabar', async () => {
    await setup([1, 2, 3, 4, 5, 6]);
    const [got, send] = collect();
    await Promise.all([1, 2, 3, 4, 5].map(() => instance(send, at('06:00')).tick()));
    assert.deepEqual(got.map((g) => g[0]).sort(), [1, 2, 3, 4, 5, 6]);
  });

  test('qulf buzilsa ham unique yozuv takrorni to\'xtatadi', async () => {
    await setup();
    const [got, send] = collect();
    await instance(send, at('06:00')).tick();
    await h.JobRun.deleteMany({});
    await instance(send, at('06:05')).tick();
    assert.equal(got.length, 3);
  });

  test('yarimda o\'lgan jarayon: qolganlar oladi, holati noaniq user qayta olmaydi', async () => {
    await setup();
    const user = await h.User.findOne({ telegramId: 1 });
    await h.DailyDelivery.create({ user: user._id, dayKey: '2030-01-10' }); // band qilib o'lgan
    await h.JobRun.create({ _id: 'daily:2030-01-10', owner: 'olik', lockUntil: new Date(Date.now() + 60000) });
    const [got, send] = collect();
    await instance(send, at('06:01')).tick();
    assert.equal(got.length, 0, 'qulf muddati tugamagan');
    await h.JobRun.updateOne({}, { lockUntil: new Date(Date.now() - 1) });
    await instance(send, at('06:03')).tick();
    assert.deepEqual(got.map((g) => g[0]).sort(), [2, 3]);
  });

  test('kimga ketmaydi: o\'chirgan, bloklagan, tanlovsiz, savoli yetmagan, bugun qo\'shilgan', async () => {
    const c = await setup([1, 2, 3, 4, 5, 6]);
    const small = await h.addCategory('b', 5);
    const set = (telegramId, $set) => h.User.collection.updateOne({ telegramId }, { $set });
    await set(1, { dailyEnabled: false });
    await set(2, { isBlocked: true });
    await set(3, { selectedCategories: [] });
    await set(4, { selectedCategories: [small._id] });
    await set(5, { createdAt: at('07:00') });
    await h.User.collection.updateOne({ telegramId: 6 }, { $unset: { dailyEnabled: '', isBlocked: '' } }); // eski hujjat
    const [got, send] = collect();
    await instance(send, at('08:00')).tick();
    assert.deepEqual(got, [[6, false]]);
    await h.Category.updateOne({ _id: c._id }, { isActive: false });
    await instance(send, at('08:00', '2030-01-11')).tick();
    assert.equal(got.length, 1, 'yopiq yo\'nalish');
  });

  test('403: user bloklangan deb belgilanadi, qolganlarga ketadi', async () => {
    await setup();
    const [got, ok] = collect();
    await instance((u, o) => (u.telegramId === 2 ? Promise.reject(tgError(403, 'Forbidden: bot was blocked')) : ok(u, o)), at('06:00')).tick();
    assert.deepEqual(got.map((g) => g[0]).sort(), [1, 3]);
    assert.equal((await h.User.findOne({ telegramId: 2 })).isBlocked, true);
    assert.deepEqual(await statuses(), { 1: 'sent', 2: 'skipped', 3: 'sent' });
    const t = h.makeBot();
    await t.text(2, '/menu'); // qaytib yozdi
    assert.equal((await h.User.findOne({ telegramId: 2 })).isBlocked, false);
  });

  test('aniq rad etilgan xabar qayta uriniladi, javobi yo\'qolgani uriniladi emas', async () => {
    await setup();
    let round = 0;
    const [got, ok] = collect();
    const send = (u, o) => {
      if (round === 0 && u.telegramId === 1) throw tgError(500, 'Internal');
      if (round === 0 && u.telegramId === 2) throw new HttpError('x', Object.assign(new Error('x'), { code: 'ECONNREFUSED' }));
      if (round === 0 && u.telegramId === 3) throw new HttpError('x', Object.assign(new Error('x'), { code: 'ECONNRESET' }));
      return ok(u, o);
    };
    await instance(send, at('06:00')).tick();
    assert.deepEqual(await statuses(), { 1: 'failed', 2: 'failed', 3: 'sending' });
    round = 1;
    await instance(send, at('06:01')).tick();
    assert.equal(got.length, 0, 'kutish vaqti tugamagan');
    await h.DailyDelivery.updateMany({ status: 'failed' }, { nextAttemptAt: new Date(0) });
    await instance(send, at('06:02')).tick();
    assert.deepEqual(got.map((g) => g[0]).sort(), [1, 2]);
    assert.ok((await h.JobRun.findOne()).completedAt);
  });

  test('stop(): boshlangan yurish tugashini kutadi va ish keyin davom etadi', async () => {
    await setup();
    const got = [];
    let s;
    const send = async (u) => {
      got.push(u.telegramId);
      s.stop();
    };
    s = instance(send, at('06:00'));
    await s.tick();
    assert.equal(got.length, 1);
    assert.equal((await h.JobRun.findOne()).completedAt, null);
    const [rest, ok] = collect();
    await instance(ok, at('06:01')).tick();
    assert.equal(rest.length, 2);
  });

  test('xabardagi tugma testni boshlaydi; tugallanmagan test bo\'lsa, faqat davom ettirish', async () => {
    await setup([1]);
    const t = h.makeBot();
    const user = await h.User.findOne({ telegramId: 1 });
    await sendDailyInvite(t.bot.api, user, null);
    const invite = t.last(1);
    await t.press(1, invite.data[0], invite.id);
    const s = await h.TestSession.findOne().lean();
    assert.equal(s.type, 'daily');
    assert.equal(s.dayKey, today());
    assert.equal(s.items.length, 20);
    await t.press(1, invite.data[0], invite.id); // yana bosdi
    assert.equal(await h.TestSession.countDocuments(), 1);
    assert.deepEqual(t.last(1).data, [`t:r:${s._id}`]);
  });

  test('bir kunda bitta kundalik test: tugatilgandan keyin natija ko\'rsatiladi', async () => {
    await setup([1]);
    const t = h.makeBot();
    await t.text(1, MENU.DAILY);
    for (let i = 0; i < 20; i++) {
      const q = t.last(1);
      await t.press(1, q.data[await h.option(true)], q.id);
    }
    assert.match(t.sent(1).at(-1).payload.text, /MAXFIY-SABAB[^]*Test tugadi[^]*Kundalik test[^]*20\/20[^]*Yuqori/);
    await Promise.all([t.text(1, MENU.DAILY), t.text(1, MENU.DAILY)]);
    assert.match(t.sent(1).at(-1).payload.text, /Bugungi kundalik testni bajardingiz: <b>20\/20/);
    assert.equal(await h.TestSession.countDocuments(), 1);
    // Kechagi kundalik test bugungisiga xalaqit bermaydi
    await h.TestSession.updateOne({}, { dayKey: '2020-01-01' });
    await t.text(1, MENU.DAILY);
    assert.equal(await h.TestSession.countDocuments(), 2);
    // Bajarilgan bo'lsa 06:00 xabari kerak emas
    await h.TestSession.updateMany({}, { status: 'completed' });
    await h.TestSession.updateOne({ dayKey: today() }, { dayKey: '2030-01-10' });
    const [got, send] = collect();
    await instance(send, at('06:00')).tick();
    assert.equal(got.length, 0);
  });

  test('parallel "Kundalik test": bitta sessiya', async () => {
    await setup([1]);
    const t = h.makeBot();
    await Promise.all([1, 2, 3, 4].map(() => t.text(1, MENU.DAILY)));
    assert.equal(await h.TestSession.countDocuments(), 1);
  });
});
