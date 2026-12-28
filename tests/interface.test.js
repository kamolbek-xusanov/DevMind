// Yangi menyu, statistika, sozlamalar va admin paneli.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { MENU, mainMenu } = require('../src/bot/keyboards');
const stats = require('../src/services/statsService');
const service = require('../src/services/testService');

const ADMIN = 900;
const lastText = (t, id) => t.sent(id).at(-1).payload.text;
const edits = (t) => t.calls.filter((c) => c.method === 'editMessageText');

async function answerAll(t, id, rightCount) {
  const user = await h.User.findOne({ telegramId: id });
  for (let i = 0; i < 20; i++) {
    const q = t.last(id);
    const isRight = i < rightCount;
    await t.press(id, q.data[await h.option(isRight, user._id)], q.id);
    if (!isRight) {
      const next = t.last(id);
      await t.press(id, next.data[0], next.id);
    }
  }
}

describe('interfeys', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('menyudagi har bir tugma va buyruq javob beradi', async () => {
    const c = await h.addCategory('a', 20);
    await h.createUser(1, [c]);
    const t = h.makeBot();
    const labels = mainMenu.keyboard.flat().map((b) => b.text);
    assert.deepEqual(labels.sort(), Object.values(MENU).sort());
    for (const [input, expected] of [
      [MENU.PRACTICE, /Qaysi yo'nalishdan/], ['/test', /Qaysi yo'nalishdan/],
      [MENU.RESULTS, /Natijalaringiz/], ['/results', /Natijalaringiz/],
      [MENU.LEVEL, /Bilim darajangiz/], ['/level', /Bilim darajangiz/],
      [MENU.SETTINGS, /Sozlamalar/], ['/settings', /Sozlamalar/],
      [MENU.HELP, /DevMind yordam/], ['/help', /DevMind yordam/],
      [MENU.EXAM, /Birinchisi: <b>\d\d\.\d\d\.\d{4}/], ['/exam', /Birinchisi/],
      [MENU.DAILY, /Savol 1\/20/], ['/daily', /tugallanmagan test/],
    ]) {
      await t.text(1, input);
      assert.match(lastText(t, 1), expected, input);
    }
  });

  test('hamma inline tugma ishlaydi va callback_data 64 baytdan oshmaydi', async () => {
    const c = await h.addCategory('a', 20);
    await h.addCategory('b', 20);
    await h.createUser(1, [c]);
    const t = h.makeBot();
    for (const label of [MENU.PRACTICE, MENU.RESULTS, MENU.LEVEL, MENU.SETTINGS]) {
      await t.text(1, label);
      const screen = t.last(1);
      for (const data of screen.data) {
        assert.ok(Buffer.byteLength(data) <= 64);
        const n = t.calls.length;
        await t.press(1, data, screen.id);
        const after = t.calls.slice(n);
        assert.ok(after.some((x) => x.method === 'answerCallbackQuery'), data);
        assert.ok(after.some((x) => ['sendMessage', 'editMessageText'].includes(x.method)), data);
        assert.ok(!after.some((x) => /ishlamaydi/.test(x.payload.text)), data);
        await h.TestSession.deleteMany({});
      }
    }
  });

  test('bitta yo\'nalishdan mashq; yopilgan yo\'nalish tugmasi yangi ro\'yxat beradi', async () => {
    const a = await h.addCategory('a', 20);
    const b = await h.addCategory('b', 20);
    await h.addCategory('kam', 5);
    const old = await h.place(await h.createUser(1, [a]), a);
    const t = h.makeBot();
    await t.text(1, MENU.PRACTICE);
    const menu = t.last(1);
    assert.deepEqual(menu.data, ['pr:all', `pr:${a._id}`, `pr:${b._id}`, 'nav:home']); // savoli kam yo'nalish yo'q
    await h.Category.updateOne({ _id: b._id }, { isActive: false });
    await t.press(1, `pr:${b._id}`, menu.id);
    assert.equal(await h.TestSession.countDocuments(), 1);
    await h.Category.updateOne({ _id: b._id }, { isActive: true });
    await t.press(1, `pr:${b._id}`, menu.id);
    await h.TestSession.deleteOne({ _id: old._id });
    const s = await h.TestSession.findOne().lean();
    assert.ok(s.items.every((i) => i.categoryName === 'Cat b'));
    assert.equal(s.type, 'practice');
    // Tugallanmagan test bor: uchala kirish yo'li ham faqat bitta "Davom ettirish" beradi
    for (const go of [() => t.text(1, MENU.PRACTICE), () => t.text(1, MENU.DAILY), () => t.press(1, 'pr:all', menu.id)]) {
      await go();
      assert.deepEqual(t.last(1).data, [`t:r:${s._id}`]);
    }
    assert.equal(await h.TestSession.countDocuments(), 1);
  });

  test('savollar bazasi bo\'sh', async () => {
    const t = h.makeBot();
    await t.text(1, '/start');
    await t.text(1, MENU.PRACTICE);
    assert.match(lastText(t, 1), /tayyor yo'nalish yo'q/);
    await t.text(1, MENU.DAILY);
    assert.match(lastText(t, 1), /faol yo'nalishlar yo'q/);
  });

  test('mavzular ham muvozanatli tanlanadi', async () => {
    const c = await h.addCategory('a', 60);
    const topics = [await h.Topic.findOne()];
    for (const n of [1, 2, 3]) topics.push(await h.Topic.create({ category: c._id, name: `Mavzu ${n}`, slug: `m-${n}` }));
    const qs = await h.Question.find();
    // 45 tasi bitta mavzuda, qolgan uchtasida 5 tadan
    for (let i = 0; i < 15; i++) await h.Question.updateOne({ _id: qs[i]._id }, { topic: topics[1 + (i % 3)]._id });
    const u = await h.createUser(1, [c]);
    const { session } = await service.startTest(u._id, [c]);
    const count = {};
    for (const i of session.items) count[i.topicName] = (count[i.topicName] || 0) + 1;
    assert.deepEqual(Object.values(count).sort(), [5, 5, 5, 5]);
  });

  test('statistika: natijalar, daraja vazni va zaif mavzular', async () => {
    const c = await h.addCategory('a', 20);
    await h.createUser(1, [c]);
    const t = h.makeBot();
    await t.text(1, MENU.LEVEL);
    assert.match(lastText(t, 1), /Hali ma'lumot yo'q/);
    await t.text(1, '📝 Testni boshlash'); // eski klaviatura
    await answerAll(t, 1, 10);
    const user = await h.User.findOne({ telegramId: 1 });
    const r = await stats.getResults(user._id);
    assert.deepEqual([r.started, r.completed, r.answered, r.correct, r.wrong, r.percent], [1, 1, 20, 10, 10, 50]);
    assert.deepEqual([r.recent[0].correct, r.recent[0].total], [10, 20]);
    assert.equal((await stats.getMistakes(user._id)).length, 5);
    let level = await stats.getLevel(user._id);
    assert.deepEqual([level.score, level.level], [27, "Boshlang'ich"]); // faqat oson savollar, yarmi xato
    assert.deepEqual(level.weak.map((w) => w.topic), ['Topic a']);
    // Oson savollarda xato, qiyinlarida to'g'ri: ball oshadi
    await h.TestSession.updateOne({}, { $set: { 'items.$[r].difficulty': 3 } }, { arrayFilters: [{ 'r.isCorrect': true }] });
    level = await stats.getLevel(user._id);
    assert.deepEqual([level.score, level.level], [49, 'Asosiy']);
    await t.text(1, MENU.LEVEL);
    assert.match(lastText(t, 1), /Asosiy[^]*Cat a: <b>Asosiy<\/b>, 10\/20[^]*e'tibor bering[^]*Topic a/);
    // Boshqa user statistikasi alohida
    const other = await h.createUser(2, [c]);
    assert.equal((await stats.getResults(other._id)).answered, 0);
    // Eski sessiya: type va difficulty maydonlari yo'q
    await h.TestSession.collection.updateMany({}, { $unset: { type: '', 'items.$[].difficulty': '' } });
    assert.equal((await stats.getLevel(user._id)).answered, 20);
    await t.text(1, MENU.RESULTS);
    assert.match(lastText(t, 1), /Mashq · 10\/20 \(50%\)/);
  });

  test('sozlamalar: kundalik xabar; ikki marta bosish holatni teskari qilmaydi', async () => {
    await h.createUser(1, []);
    const t = h.makeBot();
    await t.text(1, MENU.SETTINGS);
    const screen = t.last(1);
    assert.ok(screen.data.includes('set:daily:0'));
    await t.press(1, 'set:daily:0', screen.id);
    await t.press(1, 'set:daily:0', screen.id);
    assert.equal((await h.User.findOne({ telegramId: 1 })).dailyEnabled, false);
    assert.match(edits(t).at(-1).payload.text, /o'chirilgan/);
    await t.press(1, 'set:daily:1', screen.id);
    assert.equal((await h.User.findOne({ telegramId: 1 })).dailyEnabled, true);
    await t.press(1, 'set:weekly:0', screen.id);
    const user = await h.User.findOne({ telegramId: 1 });
    assert.deepEqual([user.dailyEnabled, user.weeklyEnabled], [true, false]);
    assert.match(edits(t).at(-1).payload.text, /06:00\): yoqilgan\nHaftalik hisobot \(yakshanba 20:00\): o'chirilgan/);
  });

  test('bir xil update ikki marta kelsa, bir marta ishlanadi', async () => {
    const t = h.makeBot();
    const update = {
      update_id: 5000,
      message: { message_id: 1, date: 0, chat: { id: 1, type: 'private' }, from: { id: 1, is_bot: false, first_name: 'A' }, text: '/menu', entities: [{ type: 'bot_command', offset: 0, length: 5 }] },
    };
    await Promise.all([1, 2, 3].map(() => t.bot.handleUpdate(update)));
    assert.equal(t.sent(1).length, 1);
  });

  test('my_chat_member: bloklash belgilanadi', async () => {
    const t = h.makeBot();
    const member = (status) => ({ status, user: { id: 1, is_bot: true, first_name: 'D' } });
    await t.bot.handleUpdate({
      update_id: 6000,
      my_chat_member: { chat: { id: 3, type: 'private' }, from: { id: 3, is_bot: false, first_name: 'C' }, date: 0, old_chat_member: member('member'), new_chat_member: member('kicked') },
    });
    assert.equal((await h.User.findOne({ telegramId: 3 })).isBlocked, true);
  });

  test('MongoDB uzilsa: xabar beriladi, ulangach test qolgan joyidan davom etadi', async () => {
    const c = await h.addCategory('a', 20);
    await h.createUser(1, [c]);
    const t = h.makeBot();
    await t.text(1, '📝 Testni boshlash');
    const q = t.last(1);
    const right = await h.option(false);
    h.mongoose.set('bufferTimeoutMS', 200);
    await h.mongoose.disconnect();
    await t.press(1, q.data[right], q.id);
    assert.match(lastText(t, 1), /Xatolik yuz berdi/);
    await h.connect();
    await t.press(1, q.data[right], q.id);
    assert.equal((await h.TestSession.findOne()).items[0].selectedIndex, right);
  });
});

describe('admin', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test('oddiy user buyruq va hech bir callback orqali kira olmaydi', async () => {
    const c = await h.addCategory('a', 20);
    const t = h.makeBot();
    await t.text(1, '/admin');
    assert.match(lastText(t, 1), /Tushunmadim/);
    for (const data of ['ad:v:home', 'ad:v:users', 'ad:v:questions', 'ad:v:categories', 'ad:v:tests', 'ad:v:system', 'ad:v:digest', `ad:c:${c._id}:0`]) {
      await t.press(1, data, 5);
    }
    assert.equal(edits(t).length, 0);
    assert.equal((await h.Category.findById(c._id)).isActive, true);
  });

  test('admin: hamma bo\'lim ochiladi', async () => {
    const c = await h.addCategory('a', 20);
    await h.createUser(1, [c]);
    const t = h.makeBot();
    await t.text(ADMIN, '/admin');
    assert.match(lastText(t, ADMIN), /Admin paneli[^]*Foydalanuvchilar: 2/);
    const home = t.last(ADMIN);
    const expected = { users: /Jami: 2/, questions: /Faol: 20[^]*Oson: 20/, categories: /Ochiq · Cat a: 1 mavzu, 20 savol/, tests: /Tugagan: 0/, system: /MongoDB: ulangan/, digest: /Kunlik xulosa[^]*Yangi foydalanuvchilar: 2/ };
    assert.equal(home.data.length, 8);
    for (const data of home.data.filter((d) => d.startsWith('ad:v:'))) {
      await t.press(ADMIN, data, home.id);
      assert.match(edits(t).at(-1).payload.text, expected[data.split(':')[2]], data);
    }
    // Sinov xabari faqat adminga keladi va bugungi yuborishga ta'sir qilmaydi
    const before = t.sent(1).length;
    await t.press(ADMIN, 'ad:invite', home.id);
    assert.match(lastText(t, ADMIN), /Bugungi test esdan chiqmasin/);
    assert.equal(t.sent(1).length, before);
    await t.press(ADMIN, 'ad:weekly', home.id);
    assert.match(lastText(t, ADMIN), /Haftalik hisobot/);
    assert.equal(await h.DailyDelivery.countDocuments(), 0);
    await t.press(1, 'ad:invite', 5);
    await t.press(1, 'ad:weekly', 5);
    assert.equal(t.sent(1).length, before, 'oddiy user ishlata olmaydi');
  });

  test('admin yo\'nalishni yopadi va ochadi; savoli kam yo\'nalish ochilmaydi', async () => {
    const a = await h.addCategory('a', 20, { isActive: false });
    const b = await h.addCategory('b', 19, { isActive: false });
    const t = h.makeBot();
    await t.press(ADMIN, `ad:c:${a._id}:1`, 5);
    await t.press(ADMIN, `ad:c:${a._id}:1`, 5); // ikki marta bosish
    assert.equal((await h.Category.findById(a._id)).isActive, true);
    await t.press(ADMIN, `ad:c:${b._id}:1`, 5);
    assert.equal((await h.Category.findById(b._id)).isActive, false);
    assert.ok(t.calls.some((c) => /faol savollar 19 ta/.test(c.payload.text)));
  });
});
