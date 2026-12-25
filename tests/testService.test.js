const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/services/testService');
const { rich, joinBlocks, visibleLength } = require('../src/bot/formatter');

const ids = (s) => s.items.map((i) => String(i.question));

async function finish(userId, session) {
  for (let i = 0; i < session.items.length; i++) {
    await service.setMessage({ ...session, currentIndex: i }, 1);
    assert.ok(await service.recordAnswer(userId, session._id, i, 0, 1));
    assert.ok(await service.goNext(userId, session._id, i, 1));
    await h.TestSession.updateOne({ _id: session._id }, { $set: { messageId: null } });
  }
}

describe('testService', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('19 ta savolda test boshlanmaydi', async () => {
    const c = await h.addCategory('a', 19);
    const u = await h.createUser(1, [c]);
    assert.deepEqual(await service.startTest(u._id, [c]), { type: 'not_enough', available: 19, missing: 1 });
    assert.equal(await h.TestSession.countDocuments(), 0);
  });

  test('draft, archived va nofaol mavzu savollari sanalmaydi', async () => {
    const c = await h.addCategory('a', 22);
    const u = await h.createUser(1, [c]);
    const [q1, q2] = await h.Question.find().limit(2);
    await h.Question.updateOne({ _id: q1._id }, { status: 'draft' });
    await h.Question.updateOne({ _id: q2._id }, { status: 'archived' });
    assert.equal((await service.startTest(u._id, [c])).type, 'started');
    await h.TestSession.deleteMany({});
    await h.Topic.updateMany({}, { isActive: false });
    assert.equal((await service.startTest(u._id, [c])).missing, 20);
  });

  test('20 ta takrorlanmas savol, yo\'nalishlar teng', async () => {
    const a = await h.addCategory('a', 30);
    const b = await h.addCategory('b', 30);
    const u = await h.createUser(1, [a, b]);
    const { session } = await service.startTest(u._id, [a, b]);
    assert.equal(session.items.length, 20);
    assert.equal(new Set(ids(session)).size, 20);
    assert.equal(session.items.filter((i) => i.categoryName === 'Cat a').length, 10);
  });

  test('32 savol: 2-testda 12 yangi + 8 eski, 3-testda eng kam ishlatilganlar', async () => {
    const c = await h.addCategory('a', 32);
    const u = await h.createUser(1, [c]);
    const first = (await service.startTest(u._id, [c])).session;
    await finish(u._id, first);
    const second = (await service.startTest(u._id, [c])).session;
    assert.equal(ids(second).filter((id) => !ids(first).includes(id)).length, 12);
    await finish(u._id, second);
    const third = (await service.startTest(u._id, [c])).session;
    // 1-testdagi, 2-testda chiqmagan 12 ta savol: kam va eski ishlatilgan, hammasi kirishi kerak
    const onlyFirst = ids(first).filter((id) => !ids(second).includes(id));
    assert.equal(onlyFirst.length, 12);
    assert.ok(onlyFirst.every((id) => ids(third).includes(id)));
  });

  test('parallel "boshlash": bitta ochiq sessiya, eskisi bekor qilinmaydi', async () => {
    const c = await h.addCategory('a', 20);
    const u = await h.createUser(1, [c]);
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => service.startTest(u._id, [c])));
    assert.equal(results.filter((r) => r.type === 'started').length, 1);
    assert.equal(new Set(results.map((r) => String(r.session._id))).size, 1);
    assert.equal(await h.TestSession.countDocuments(), 1);
    // yo'nalish tanlanmagan bo'lsa ham tugallanmagan test qaytadi
    assert.equal((await service.startTest(u._id, [])).type, 'open');
  });

  test('parallel javoblar: faqat bittasi yoziladi; parallel "keyingi": bitta qadam', async () => {
    const c = await h.addCategory('a', 20);
    const u = await h.createUser(1, [c]);
    const { session } = await service.startTest(u._id, [c]);
    await service.setMessage(session, 5);
    assert.equal(await service.goNext(u._id, session._id, 0, 5), null, 'javobsiz o\'tib bo\'lmaydi');
    const answers = await Promise.all([0, 1, 2, 3].map((o) => service.recordAnswer(u._id, session._id, 0, o, 5)));
    const winners = answers.filter(Boolean);
    assert.equal(winners.length, 1);
    const stored = await service.getOpenSession(u._id);
    assert.equal(stored.items[0].selectedIndex, winners[0].items[0].selectedIndex);
    const nexts = await Promise.all([1, 2, 3].map(() => service.goNext(u._id, session._id, 0, 5)));
    assert.equal(nexts.filter(Boolean).length, 1);
    assert.equal((await service.getOpenSession(u._id)).currentIndex, 1);
  });

  test('begona user sessiyaga ta\'sir qila olmaydi', async () => {
    const c = await h.addCategory('a', 20);
    const u1 = await h.createUser(1, [c]);
    const u2 = await h.createUser(2, [c]);
    const { session } = await service.startTest(u1._id, [c]);
    await service.setMessage(session, 5);
    const before = JSON.stringify(await service.getOpenSession(u1._id));
    assert.equal(await service.recordAnswer(u2._id, session._id, 0, 0, 5), null);
    assert.equal(await service.goNext(u2._id, session._id, 0, 5), null);
    assert.equal(await service.pauseTest(u2._id, session._id, 0, 5), null);
    assert.equal(await service.resumeTest(u2._id, session._id), null);
    assert.equal(await service.getSession(u2._id, session._id), null);
    assert.equal(JSON.stringify(await service.getOpenSession(u1._id)), before);
  });

  test('savol tahrirlansa ham boshlangan test o\'zgarmaydi', async () => {
    const c = await h.addCategory('a', 20);
    const u = await h.createUser(1, [c]);
    const { session } = await service.startTest(u._id, [c]);
    await h.Question.updateMany({}, { $set: { text: 'Butunlay yangi matn shu yerda', status: 'archived' } });
    assert.equal((await service.getOpenSession(u._id)).items[0].text, session.items[0].text);
  });

  test('formatter: kod va maxsus belgilar, uzun izoh bo\'linadi', () => {
    assert.equal(rich('a `x<y` & ```js\n<b>\n```'), 'a <code>x&lt;y</code> &amp; <pre>&lt;b&gt;</pre>');
    const parts = joinBlocks([`<pre>${'&lt;'.repeat(1500)}</pre>`, 'b'.repeat(3000), 'c'.repeat(3000)]);
    assert.equal(parts.length, 3);
    assert.ok(parts.every((p) => visibleLength(p) <= 4096));
  });
});
