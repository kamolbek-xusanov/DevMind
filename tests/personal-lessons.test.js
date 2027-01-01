// Shaxsiy darslar: faqat egasiga chiqadi, qolganlarga umumiy PDF boradi.
const h = require('./helpers');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { InputFile } = require('grammy');
const { setTimeout: wait } = require('node:timers/promises');
const { syncLessons: sync, attachFile, listLessons } = require('../src/services/personalLessonService');
const { readPersonalList } = require('../src/lessons/personalList');

const OWNER = 1;
const OTHER = 2;
const docs = (t, id) => t.calls.filter((c) => c.method === 'sendDocument' && c.payload.chat_id === id);
const lastText = (t, id) => t.sent(id).at(-1).payload.text;
const file = (categorySlug, title, hash = 'h1') => ({ categorySlug, title, fileName: `${title}.pdf`, hash });
const link = (categorySlug, title) => ({ categorySlug, title, url: 'https://gamma.app/docs/x' });
// Ro'yxatni yozadi va fayllar botga uzatilgandek fileId biriktiradi
async function syncLessons(ownerId, lessons) {
  await sync(ownerId, lessons);
  for (const l of lessons) if (l.fileName) await attachFile(ownerId, { file_name: l.fileName, file_id: `id-${l.title}-${l.hash}` });
}

describe('shaxsiy darslar', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('egasiga guruh darslari, boshqa userga umumiy PDF; begona tugma ishlamaydi', async () => {
    const c = await h.addCategory('nodejs', 20);
    await h.createUser(OWNER);
    await h.createUser(OTHER);
    await syncLessons(OWNER, [file('nodejs', 'Kirish'), link('nodejs', 'Gamma dars')]);
    const t = h.makeBot();

    await t.press(OWNER, `pr:${c._id}`, 1);
    assert.equal(docs(t, OWNER).length, 0);
    const rows = t.sent(OWNER).at(-1).payload.reply_markup.inline_keyboard.flat();
    assert.deepEqual(rows.map((b) => b.text), ['Kirish', 'Gamma dars', 'Testni boshlash']);
    assert.equal(rows[1].url, 'https://gamma.app/docs/x');
    assert.ok(Buffer.byteLength(rows[0].callback_data) <= 64);

    await t.press(OWNER, rows[0].callback_data, 1);
    assert.equal(docs(t, OWNER)[0].payload.document, 'id-Kirish-h1');
    assert.equal(await h.TestSession.countDocuments(), 0);

    await t.press(OTHER, `pr:${c._id}`, 1);
    assert.ok(docs(t, OTHER)[0].payload.document instanceof InputFile);
    await t.press(OTHER, rows[0].callback_data, 1);
    assert.equal(docs(t, OTHER).length, 1);

    await t.press(OWNER, `go:${c._id}`, 1);
    assert.match(lastText(t, OWNER), /Savol 1\/20/);
  });

  test("bir nechta yo'nalish: darsi bori ro'yxat, yo'g'i umumiy PDF; umumiy PDF'siz yo'nalish ham chiqadi", async () => {
    const a = await h.addCategory('nodejs', 20);
    const b = await h.addCategory('sql', 20);
    const only = await h.addCategory('faqat-shaxsiy', 20);
    await h.createUser(OWNER, [a, b, only]);
    await syncLessons(OWNER, [file('nodejs', 'Kirish'), file('faqat-shaxsiy', 'Dars')]);
    const t = h.makeBot();
    await t.press(OWNER, 'pr:all', 1);
    assert.deepEqual(t.last(OWNER).data.sort(), [`les:${a._id}`, `les:${b._id}`, `les:${only._id}`, 'go:all'].sort());
    await t.press(OWNER, `les:${a._id}`, 1);
    assert.match(t.last(OWNER).data[0], /^my:[a-f0-9]{24}:all$/);
    await t.press(OWNER, `les:${b._id}`, 1);
    assert.equal(docs(t, OWNER).length, 1);
  });

  test('dars yuborilmasa, xabar va test tugmasi chiqadi', async () => {
    const c = await h.addCategory('nodejs', 20);
    await h.createUser(OWNER);
    await syncLessons(OWNER, [file('nodejs', 'Kirish')]);
    const t = h.makeBot();
    await t.press(OWNER, `pr:${c._id}`, 1);
    const [data] = t.last(OWNER).data;
    t.fail((method) => method === 'sendDocument');
    await t.press(OWNER, data, 1);
    assert.match(lastText(t, OWNER), /Dars yuborilmadi/);
    assert.deepEqual(t.last(OWNER).data, [`go:${c._id}`]);
  });

  test("sync: o'zgarmagan fayl saqlanadi, o'zgargani kutiladi, ortiqchasi o'chadi, boshqa userga tegmaydi", async () => {
    await syncLessons(OTHER, [file('sql', 'Begona')]);
    await syncLessons(OWNER, [file('nodejs', 'A'), file('nodejs', 'B'), link('nodejs', 'C')]);
    const s = await sync(OWNER, [file('nodejs', 'A'), file('nodejs', 'B', 'h2')]);
    assert.deepEqual(s, { total: 2, removed: 1, missing: 1 });
    assert.deepEqual((await listLessons(OWNER, ['nodejs'])).map((l) => l.fileId), ['id-A-h1']); // B hali kelmagan
    assert.equal(await h.PersonalLesson.countDocuments({ ownerId: OTHER }), 1);
  });

  test("50 ta fayl birdaniga uzatilsa, hammasi bog'lanadi va bitta xulosa keladi", async () => {
    const admin = 900; // helpers.js dagi ADMIN_IDS
    const names = Array.from({ length: 50 }, (_, i) => `Dars ${i}`);
    await sync(admin, [...names, 'Kelmagan'].map((n) => file('nodejs', n)));
    const t = h.makeBot({ summaryDelayMs: 300 }); // haqiqiy rate limit yoniq
    for (const n of names) await t.document(admin, `${n}.PDF`);
    await t.document(admin, 'begona.pdf');
    await t.document(OTHER, 'Dars 0.pdf');
    await wait(600);
    assert.equal((await listLessons(admin, ['nodejs'])).length, 50);
    assert.equal(t.sent(admin).length, 1);
    assert.match(lastText(t, admin), /bog'landi: 50 ta[\s\S]*yuborildi: 1 ta[\s\S]*Hali kelmagan: 1 ta[\s\S]*- Kelmagan/);
    assert.match(lastText(t, OTHER), /Tushunmadim/);
  });

  test('darslar.json: to\'g\'ri ro\'yxat o\'qiladi, xatolar aniq aytiladi', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devmind-personal-'));
    const write = (data) => fs.writeFileSync(path.join(dir, 'darslar.json'), `\uFEFF${JSON.stringify(data)}`);
    try {
      fs.writeFileSync(path.join(dir, 'a.pdf'), 'salom');
      write({ sql: [{ title: 'A', file: 'a.pdf' }, { title: 'B', url: 'https://gamma.app/x' }] });
      const [a, b] = readPersonalList(dir, ['sql']);
      assert.equal(a.hash.length, 64);
      assert.equal(b.url, 'https://gamma.app/x');
      write({ xato: [], sql: [{ title: 'A', file: 'yoq.pdf' }, { title: 'A', url: 'http://x' }, { file: 'a.pdf' }] });
      assert.throws(() => readPersonalList(dir, ['sql']), (err) =>
        [/yo'nalish yo'q: xato/, /fayl topilmadi/, /ikki marta/, /https/, /title yozilmagan/].every((r) => r.test(err.message)));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
