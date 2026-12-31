// Yo'nalish tanlash -> PDF darslik -> test.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { InputFile } = require('grammy');
const { MENU } = require('../src/bot/keyboards');

const docs = (t, id) => t.calls.filter((c) => c.method === 'sendDocument' && c.payload.chat_id === id);
const buttons = (call) => call.payload.reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
const lastText = (t, id) => t.sent(id).at(-1).payload.text;

describe('testdan oldin darslik', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('bitta yo\'nalish: avval PDF, test faqat tugma bosilganda; ikkinchi userga file_id ketadi', async () => {
    const c = await h.addCategory('nodejs', 20);
    await h.createUser(1);
    await h.createUser(2);
    const t = h.makeBot();
    await t.text(1, MENU.PRACTICE);
    await t.press(1, `pr:${c._id}`, t.last(1).id);
    const [doc] = docs(t, 1);
    assert.ok(doc.payload.document instanceof InputFile);
    assert.equal(doc.payload.document.filename, 'Cat nodejs darslik.pdf');
    assert.deepEqual(buttons(doc), [`go:${c._id}`]);
    assert.equal(await h.TestSession.countDocuments(), 0);

    await t.press(1, `go:${c._id}`, doc.result.message_id);
    assert.match(lastText(t, 1), /Savol 1\/20/);
    // Test ochiq: yana yo'nalish tanlansa, darslik emas, "Davom ettirish"
    await t.press(1, `pr:${c._id}`, 1);
    assert.equal(docs(t, 1).length, 1);
    assert.match(lastText(t, 1), /tugallanmagan test/);
    await t.press(1, `go:${c._id}`, doc.result.message_id); // eski tugma ikkinchi test ochmaydi
    assert.equal(await h.TestSession.countDocuments(), 1);

    await t.press(2, `pr:${c._id}`, 1);
    assert.equal(docs(t, 2)[0].payload.document, doc.result.document.file_id);
    assert.equal(await h.TestSession.countDocuments(), 1); // 2-userda test hali yo'q
  });

  test('bir nechta yo\'nalish: darsliklar ro\'yxati, so\'ng aralash test', async () => {
    const a = await h.addCategory('sql', 20);
    const b = await h.addCategory('dsa', 20);
    const none = await h.addCategory('darsliksiz', 20);
    await h.createUser(1, [a, b, none]);
    const t = h.makeBot();
    await t.press(1, 'pr:all', 1);
    const menu = t.last(1);
    assert.deepEqual(menu.data.sort(), [`les:${a._id}`, `les:${b._id}`, 'go:all'].sort());
    await t.press(1, `les:${a._id}`, menu.id);
    assert.equal(docs(t, 1).length, 1);
    assert.deepEqual(buttons(docs(t, 1)[0]), ['go:all']);
    assert.equal(await h.TestSession.countDocuments(), 0);
    await t.press(1, 'go:all', menu.id);
    const s = await h.TestSession.findOne().lean();
    assert.equal(new Set(s.items.map((i) => i.categoryName)).size, 3);
  });

  test('PDF yuborilmasa yoki darslik bo\'lmasa, test baribir boshlanadi', async () => {
    const c = await h.addCategory('mongodb', 20);
    const none = await h.addCategory('darsliksiz', 20);
    await h.createUser(1);
    await h.createUser(2);
    const t = h.makeBot();
    t.fail((method) => method === 'sendDocument');
    await t.press(1, `pr:${c._id}`, 1);
    assert.match(lastText(t, 1), /Savol 1\/20/);
    await t.press(2, `les:${c._id}`, 1);
    assert.match(lastText(t, 2), /Darslik yuborilmadi/);
    await t.press(2, `pr:${none._id}`, 1);
    assert.match(lastText(t, 2), /Savol 1\/20/);
  });

  test('darslikdan keyin yo\'nalish yopilsa, yangi ro\'yxat chiqadi', async () => {
    const c = await h.addCategory('sql', 20);
    await h.addCategory('dsa', 20);
    await h.createUser(1);
    const t = h.makeBot();
    await t.press(1, `pr:${c._id}`, 1);
    await h.Category.updateOne({ _id: c._id }, { isActive: false });
    await t.press(1, `go:${c._id}`, 1);
    assert.match(lastText(t, 1), /Qaysi yo'nalishdan/);
    await t.press(1, `les:${c._id}`, 1);
    assert.equal(docs(t, 1).length, 1);
    assert.equal(await h.TestSession.countDocuments(), 0);
  });
});
