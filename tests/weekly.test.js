// Haftalik hisobot: qachon, kimga, qanday sonlar bilan va takrorlanmasdan.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createScheduler } = require('../src/scheduler');
const { job } = require('../src/jobs');
const { runWeekly } = require('../src/services/weeklyService');
const { sendWeeklyReport } = require('../src/bot/handlers/reports');

const timezone = 'Asia/Tashkent';
const at = (iso) => new Date(`${iso}:00+05:00`);
const SUNDAY = '2030-01-13'; // 7 kun: 07.01 - 13.01

const instance = (send, now) => createScheduler({ jobs: [job('Haftalik hisobot', runWeekly, { send, timezone })], clock: () => now });
const collect = () => {
  const got = [];
  return [got, async (user, report) => got.push([user.telegramId, report])];
};
const active = (telegramId, when) => h.User.updateOne({ telegramId }, { lastActiveAt: when });

// Berilgan paytda yechilgan 20 savollik test
async function solvedAt(user, c, when, right, dayKey) {
  const s = await h.place(user, c, { right, dayKey });
  await h.TestSession.collection.updateOne(
    { _id: s._id },
    { $set: { completedAt: when, updatedAt: when, createdAt: when, 'items.$[].answeredAt': when } }
  );
}

async function setup(ids = [1]) {
  const c = await h.addCategory('a', 20);
  const users = [];
  for (const id of ids) {
    users.push(await h.createUser(id, [c]));
    await active(id, at(`${SUNDAY}T10:00`));
  }
  return { c, users };
}

describe('haftalik hisobot', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('faqat yakshanba 20:00-23:00 da, bir marta', async () => {
    const { c, users } = await setup();
    await solvedAt(users[0], c, at('2030-01-10T09:00'), 10);
    const [got, send] = collect();
    for (const when of ['2030-01-12T20:00', `${SUNDAY}T19:59`, `${SUNDAY}T23:01`, '2030-01-14T20:00']) await instance(send, at(when)).tick();
    assert.equal(got.length, 0);
    await Promise.all([1, 2, 3].map(() => instance(send, at(`${SUNDAY}T20:00`)).tick())); // 3 ta nusxa
    await instance(send, at(`${SUNDAY}T21:00`)).tick(); // qayta ishga tushdi
    assert.equal(got.length, 1);
  });

  test('sonlar: shu hafta, o\'tgan hafta, kundalik kunlar, zaif mavzu', async () => {
    const { c, users } = await setup();
    const [u] = users;
    await solvedAt(u, c, at('2030-01-01T09:00'), 20); // oldingi 7 kun
    await solvedAt(u, c, at('2030-01-06T21:00'), 5); // yakshanba 20:00 dan keyin: shu haftaga kiradi
    await solvedAt(u, c, at('2030-01-07T09:00'), 15, '2030-01-07');
    await solvedAt(u, c, at('2030-01-13T09:00'), 10, '2030-01-13');
    const [got, send] = collect();
    await instance(send, at(`${SUNDAY}T20:00`)).tick();
    const { from, to, answered, correct, percent, completed, dailyDays, previous, weak } = got[0][1];
    assert.deepEqual([from, to], ['2030-01-07', SUNDAY]);
    assert.deepEqual([answered, correct, percent, completed, dailyDays], [60, 30, 50, 3, 2]);
    assert.deepEqual(previous, { answered: 20, correct: 20, percent: 100 });
    assert.deepEqual(weak, [{ category: 'Cat a', topic: 'Topic a', percent: 50, answered: 60 }]);

    const t = h.makeBot();
    await sendWeeklyReport(t.bot.api, u, got[0][1]);
    const { text } = t.sent(1)[0].payload;
    assert.match(text, /07\.01\.2030 - 13\.01\.2030[^]*2\/7 kun[^]*30<\/b> \(50%\)[^]*-50%<\/b> \(100% edi\)[^]*Topic a \(50%\)/);
  });

  test('kimga bormaydi: javobsiz, uzoq kirmagan, o\'chirgan, bloklagan', async () => {
    const { c, users } = await setup([1, 2, 3, 4, 5]);
    for (const u of users.slice(1)) await solvedAt(u, c, at('2030-01-10T09:00'), 10);
    await active(2, at('2030-01-01T00:00'));
    await h.User.updateOne({ telegramId: 3 }, { weeklyEnabled: false });
    await h.User.updateOne({ telegramId: 4 }, { isBlocked: true });
    const [got, send] = collect();
    await instance(send, at(`${SUNDAY}T20:00`)).tick();
    assert.deepEqual(got.map((g) => g[0]), [5]);
    assert.equal((await h.DailyDelivery.findOne({ user: users[0]._id })).reason, 'idle');
  });

  test('kundalik xabar bilan bir kunda to\'qnashmaydi', async () => {
    const { c, users } = await setup();
    await solvedAt(users[0], c, at('2030-01-10T09:00'), 10);
    await h.DailyDelivery.create({ user: users[0]._id, dayKey: SUNDAY, status: 'sent' });
    const [got, send] = collect();
    await instance(send, at(`${SUNDAY}T20:00`)).tick();
    assert.equal(got.length, 1);
  });
});
