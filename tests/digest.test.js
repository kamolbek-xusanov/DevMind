// Admin xulosasi: kimga, qachon, qanday ogohlantirishlar bilan.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createScheduler } = require('../src/scheduler');
const { job, createJobs } = require('../src/jobs');
const { runDigest, getDigest } = require('../src/services/digestService');

const timezone = 'Asia/Tashkent';
const at = (hhmm, day = '2030-01-10') => new Date(`${day}T${hhmm}:00+05:00`);
const instance = (send, now, adminIds = [900, 901]) =>
  createScheduler({ jobs: [job('Admin xulosasi', runDigest, { send, timezone, adminIds })], clock: () => now });
const collect = () => {
  const got = [];
  return [got, async (user, digest) => got.push([user.telegramId, digest])];
};

describe('admin xulosasi', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('faqat adminlarga, 21:00 da bir marta', async () => {
    for (const id of [1, 2, 900]) await h.createUser(id); // 901 botga hali yozmagan
    const [got, send] = collect();
    await instance(send, at('20:59')).tick();
    assert.equal(got.length, 0);
    await Promise.all([1, 2, 3].map(() => instance(send, at('21:00')).tick()));
    await instance(send, at('21:30')).tick();
    assert.deepEqual(got.map((g) => g[0]), [900]);
    await instance(send, at('21:00', '2030-01-11')).tick();
    assert.equal(got.length, 2);
    await instance(send, at('21:00', '2030-01-12'), []).tick();
    assert.equal(got.length, 2, 'admin ko\'rsatilmagan');
  });

  test('e\'tibor ro\'yxati haqiqiy holatdan yig\'iladi', async () => {
    const now = new Date();
    const good = await h.addCategory('yaxshi', 20);
    assert.match((await getDigest(now, timezone)).attention.join(), /06:00 dagi kundalik xabar yuborilmagan/);

    const { dayKey } = require('../src/utils/time').dailySlot(now, timezone);
    await h.JobRun.create({ _id: `daily:${dayKey}`, completedAt: now });
    let digest = await getDigest(now, timezone);
    assert.deepEqual(digest.attention, []);

    await h.addCategory('kam', 5);
    await h.addCategory('yopiq', 20, { isActive: false });
    const q = await h.Question.findOne({ category: good._id });
    await h.Question.create({ ...q.toObject(), _id: undefined, status: 'draft', text: 'Qoralama savol matni' });
    const user = await h.createUser(1);
    await h.DailyDelivery.create({ user: user._id, dayKey, status: 'failed' });
    digest = await getDigest(now, timezone);
    assert.deepEqual(digest.attention, [
      '1 ta kundalik xabar yetib bormadi.',
      'Savol yetishmaydi (20 tadan kam): Cat kam.',
      'Savoli yetarli, lekin yopiq: Cat yopiq.',
      '1 ta qoralama savol tekshirishni kutyapti.',
    ]);
    assert.equal(digest.newUsers, 1);
  });

  test('uchala ish bitta scheduler\'da: yakshanba kuni har biri o\'z vaqtida', async () => {
    const c = await h.addCategory('a', 20);
    const admin = await h.createUser(900, [c]);
    await h.User.collection.updateOne({ _id: admin._id }, { $set: { createdAt: at('12:00', '2030-01-01'), lastActiveAt: at('10:00', '2030-01-13') } });
    const s = await h.place(admin, c);
    const when = at('10:00', '2030-01-13');
    await h.TestSession.collection.updateOne({ _id: s._id }, { $set: { updatedAt: when, completedAt: when, 'items.$[].answeredAt': when } });
    const t = h.makeBot();
    let now;
    const scheduler = createScheduler({ jobs: createJobs(t.bot.api, { timezone, adminIds: [900] }), clock: () => now });
    for (const time of ['05:59', '06:00', '12:00', '20:00', '20:30', '21:00', '22:30']) {
      now = at(time, '2030-01-13');
      await scheduler.tick();
    }
    assert.deepEqual(
      t.sent(900).map((m) => m.payload.text.match(/Xayrli tong|Haftalik hisobot|Kunlik xulosa/)?.[0]),
      ['Xayrli tong', 'Haftalik hisobot', 'Kunlik xulosa']
    );
  });

  test('bitta ishdagi xato qolganini to\'xtatmaydi', async () => {
    const ran = [];
    const s = createScheduler({
      jobs: [
        { name: 'A', run: async () => { throw new Error('buzildi'); } },
        { name: 'B', run: async () => { ran.push('B'); return null; } },
      ],
    });
    await s.tick();
    assert.deepEqual(ran, ['B']);
  });
});
