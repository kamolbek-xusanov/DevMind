// Shaxsiy savollar: egasining hamma testi faqat shulardan, qolganlarniki umumiy savollardan.
const h = require('./helpers');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { syncQuestions } = require('../src/services/personalQuestionService');
const { syncLessons } = require('../src/services/personalLessonService');
const { startTest } = require('../src/services/testService');
const { runDaily } = require('../src/services/dailyService');
const { readPersonalQuestions } = require('../src/lessons/personalQuestions');

const OWNER = 1;
const OTHER = 2;
const DAY = 24 * 3600 * 1000;
const own = (slug, n, text = 'MENIKI') =>
  Array.from({ length: n }, (_, i) => ({
    categorySlug: slug,
    topicName: `Dars ${i % 3}`,
    key: `${slug}-${i}`,
    difficulty: (i % 3) + 1,
    text: `${text} ${slug} savoli ${i}`,
    options: ['a', 'b', 'c', 'd'],
    correctIndex: 0,
    explanation: { whyCorrect: 'Chunki shunday yozilgan', whyWrong: [1, 2, 3].map((n2) => ({ optionIndex: n2, reason: "noto'g'ri" })), rule: 'qoida' },
  }));
const sessionOf = (user) => h.TestSession.findOne({ user: user._id, status: 'in_progress' }).lean();
const onlyOwn = (session) => session.items.every((i) => i.text.startsWith('MENIKI'));
const noneOwn = (session) => session.items.every((i) => i.text.startsWith('Savol'));

describe('shaxsiy savollar', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('mashq: egasiga faqat o\'z savollari va yo\'nalishlari, boshqa userga umumiysi', async () => {
    const node = await h.addCategory('nodejs', 20);
    const sql = await h.addCategory('sql', 20);
    const a = await h.createUser(OWNER, [node, sql]);
    const b = await h.createUser(OTHER, [node, sql]);
    await syncQuestions(OWNER, own('nodejs', 25));
    const t = h.makeBot();

    await t.press(OWNER, 'pr:menu', 1);
    assert.deepEqual(t.last(OWNER).data.filter((d) => /^pr:[a-f0-9]{24}$/.test(d)), [`pr:${node._id}`]);
    await t.press(OTHER, 'pr:menu', 1);
    assert.equal(t.last(OTHER).data.filter((d) => /^pr:[a-f0-9]{24}$/.test(d)).length, 2);

    // Shaxsiy darsi yo'q yo'nalishda ham umumiy PDF bermaydi, test darhol boshlanadi
    await t.press(OWNER, `pr:${node._id}`, 1);
    assert.equal(t.calls.filter((c) => c.method === 'sendDocument').length, 0);
    const mine = await sessionOf(a);
    assert.equal(mine.items.length, 20);
    assert.ok(onlyOwn(mine));
    assert.equal(mine.items[0].categoryName, node.name);
    assert.match(mine.items[0].topicName, /^Dars \d$/);

    await t.press(OTHER, 'go:all', 1);
    assert.ok(noneOwn(await sessionOf(b)));
  });

  test('"hammasi", eski SQL tugmasi va tanlash oynasi: faqat shaxsiy yo\'nalishlar', async () => {
    const node = await h.addCategory('nodejs', 20);
    const sql = await h.addCategory('sql', 20);
    const user = await h.createUser(OWNER, [node, sql]);
    await syncQuestions(OWNER, own('nodejs', 20));
    await syncLessons(OWNER, [{ categorySlug: 'nodejs', title: 'Dars 0', url: 'https://gamma.app/x' }]);
    const t = h.makeBot();

    await t.press(OWNER, `les:${sql._id}`, 1);
    await t.press(OWNER, `go:${sql._id}`, 1);
    assert.equal(t.calls.filter((c) => c.method === 'sendDocument').length, 0);
    assert.equal(await sessionOf(user), null);

    await t.press(OWNER, 'set:cats', 1);
    assert.ok(!t.last(OWNER).data.some((d) => d.includes(String(sql._id))));

    await t.press(OWNER, 'go:all', 1);
    assert.ok(onlyOwn(await sessionOf(user)));
  });

  test('kundalik va katta test ham faqat shaxsiy savollardan', async () => {
    const c = await h.addCategory('nodejs', 60);
    for (const [id, options, size] of [[OWNER, { dayKey: '2026-01-02' }, 20], [3, { examNumber: 1 }, 50]]) {
      const user = await h.createUser(id);
      await h.place(user, c);
      await syncQuestions(id, own('nodejs', 55));
      const { type, session } = await startTest(user._id, [c], options);
      assert.equal(type, 'started');
      assert.equal(session.items.length, size);
      assert.ok(onlyOwn(session));
    }
  });

  test("06:00 xabari: bir xil tanlovli ikki kishining hisobi aralashmaydi", async () => {
    const sql = await h.addCategory('sql', 20);
    await syncQuestions(OWNER, own('nodejs', 20)); // SQL bo'yicha shaxsiy savol yo'q
    for (const id of [OWNER, OTHER]) await h.createUser(id, [sql]);
    await h.User.collection.updateMany({}, { $set: { createdAt: new Date('2026-01-01'), lastActiveAt: new Date('2026-01-01') } });
    const got = {};
    await runDaily({ send: async (u, info) => (got[u.telegramId] = info.needsCategories), now: new Date('2026-01-10T01:10:00Z'), timezone: 'Asia/Tashkent' });
    assert.deepEqual(got, { [OWNER]: true, [OTHER]: false });
  });

  test("sync: o'zgargani version +1, ortiqchasi o'chadi, xatoda baza o'zgarmaydi, begonaga tegmaydi", async () => {
    await syncQuestions(OTHER, own('sql', 3));
    await syncQuestions(OWNER, own('nodejs', 4));
    const next = own('nodejs', 3);
    next[0].text = 'MENIKI yangilangan savol';
    assert.deepEqual(await syncQuestions(OWNER, next), { total: 3, created: 0, updated: 1, unchanged: 2, removed: 1 });
    assert.equal((await h.PersonalQuestion.findOne({ ownerId: OWNER, key: 'nodejs-0' })).version, 2);
    await assert.rejects(syncQuestions(OWNER, [{ ...next[1], options: ['a', 'a', 'b', 'c'] }]), /nodejs-1/);
    assert.equal(await h.PersonalQuestion.countDocuments({ ownerId: OWNER }), 3);
    assert.equal(await h.PersonalQuestion.countDocuments({ ownerId: OTHER }), 3);
  });

  test("savollar papkasi: yo'q bo'lsa null, xatolar aniq aytiladi", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devmind-q-'));
    const q = (key, topic) => `## ${key} | ${topic} | 1\nSavol matni shu\n+ a :: sababi shu\n- b :: sabab\n- c :: sabab\n- d :: sabab\n> qoida\n`;
    const lessons = [{ categorySlug: 'sql', title: 'Kirish' }];
    try {
      assert.equal(readPersonalQuestions(dir, lessons), null);
      fs.mkdirSync(path.join(dir, 'savollar'));
      const write = (text) => fs.writeFileSync(path.join(dir, 'savollar', 'sql.md'), text);
      write(`\uFEFF@topic k | Kirish\n\n${q('a', 'k')}`.replace(/\n/g, '\r\n'));
      const [one] = readPersonalQuestions(dir, lessons);
      assert.equal(one.topicName, 'Kirish');
      assert.equal(one.options[one.correctIndex], 'a');
      write(`@topic k | Boshqa\n\n${q('a', 'k')}\n${q('a', 'x')}`);
      assert.throws(() => readPersonalQuestions(dir, lessons), (err) =>
        [/dars yo'q: Boshqa/, /takrorlangan: a/, /@topic yozilmagan: x/].every((r) => r.test(err.message)));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
