// Avto javob: adminning shaxsiy hisobiga yozganlarga bot egasi nomidan javob beradi.
const h = require('./helpers');
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { ALLOWED_UPDATES } = require('../src/bot/bot');
const { AutoReplyChat, User } = h;

const OWNER = 900;
const GUEST = 5;
const CONN = 'conn-1';
let uid = 500000;
const now = () => Math.floor(Date.now() / 1000);

const connection = (userId = OWNER, extra = {}) => ({
  id: CONN, user: { id: userId, is_bot: false, first_name: 'K' }, user_chat_id: userId, date: now(),
  is_enabled: true, rights: { can_reply: true }, ...extra,
});
const send = (t, update) => t.bot.handleUpdate({ update_id: ++uid, ...update });
const connect = (t, ...args) => send(t, { business_connection: connection(...args) });
const write = (t, fromId, { chatId = GUEST, ...extra } = {}) =>
  send(t, {
    business_message: {
      message_id: ++uid, date: now(), business_connection_id: CONN, text: 'maxfiy gap',
      chat: { id: chatId, type: 'private' }, from: { id: fromId, is_bot: false, first_name: 'X' }, ...extra,
    },
  });
const replies = (t, id = GUEST) => t.sent(id);

describe('avto javob', () => {
  before(h.connect);
  after(() => h.mongoose.disconnect());
  beforeEach(h.reset);

  test("begona yozsa bitta javob boradi, qayta yozsa takrorlanmaydi, begona odam bazaga tushmaydi", async () => {
    const t = h.makeBot();
    await connect(t);
    assert.match(t.sent(OWNER)[0].payload.text, /yoqilgan[\s\S]*ulangan/);
    await Promise.all([write(t, GUEST), write(t, GUEST), write(t, GUEST)]);
    assert.equal(replies(t).length, 1);
    assert.equal(replies(t)[0].payload.business_connection_id, CONN);
    assert.match(replies(t)[0].payload.text, /avtomatik javob/);
    await write(t, 6, { chatId: 6 });
    assert.equal(replies(t, 6).length, 1);

    assert.equal(await User.countDocuments(), 0);
    assert.doesNotMatch(JSON.stringify(await AutoReplyChat.find().lean()), /maxfiy/);

    await AutoReplyChat.updateMany({}, { $set: { repliedAt: new Date(Date.now() - 7 * 3600 * 1000) } });
    await write(t, GUEST);
    assert.equal(replies(t).length, 2);
  });

  test("egasi suhbatlashayotgan bo'lsa bot jim, botning o'z javobi faollik hisoblanmaydi", async () => {
    const t = h.makeBot();
    await connect(t);
    await write(t, OWNER, { sender_business_bot: { id: 1, is_bot: true, first_name: 'D' } });
    assert.equal(await AutoReplyChat.countDocuments(), 0);
    await write(t, OWNER);
    await write(t, GUEST);
    assert.equal(replies(t).length, 0);
    await AutoReplyChat.updateMany({}, { $set: { ownerAt: new Date(Date.now() - 31 * 60 * 1000) } });
    await write(t, GUEST);
    assert.equal(replies(t).length, 1);
  });

  test("bot, Telegram xizmati, eski xabar, buyruq va ko'p xabar", async () => {
    const t = h.makeBot({ rateLimit: { limit: 1, windowMs: 10000 } });
    await connect(t);
    await write(t, 7, { chatId: 7, from: { id: 7, is_bot: true, first_name: 'B' } });
    await write(t, 777000, { chatId: 777000 });
    await write(t, 8, { chatId: 8, date: now() - 7200 });
    for (const id of [7, 777000, 8]) assert.equal(replies(t, id).length, 0);
    for (let i = 0; i < 4; i++) await write(t, GUEST, { text: '/start', entities: [{ type: 'bot_command', offset: 0, length: 6 }] });
    assert.equal(replies(t).length, 1); // menyu ham, "Juda tez bosyapsiz" ham chiqmaydi
  });

  test("admin bo'lmagan odamning ulanishi e'tiborsiz; ruxsatsiz yoki uzilgan ulanishda javob yo'q", async () => {
    const t = h.makeBot();
    await connect(t, 44);
    assert.equal(await h.AutoReply.countDocuments(), 0);
    await connect(t, OWNER, { rights: {} });
    assert.match(t.sent(OWNER).at(-1).payload.text, /ruxsati yo'q/);
    await write(t, GUEST);
    await connect(t, OWNER);
    await connect(t, OWNER, { is_enabled: false });
    assert.match(t.sent(OWNER).at(-1).payload.text, /ulanmagan/);
    assert.equal(replies(t).length, 0);
  });

  test("ulanish xabari o'tib ketgan bo'lsa Telegram'dan so'raladi, begonaniki rad etiladi", async () => {
    for (const [owner, expected] of [[44, 0], [OWNER, 1]]) {
      const t = h.makeBot();
      t.bot.api.config.use(async (prev, method, payload) =>
        method === 'getBusinessConnection' ? { ok: true, result: connection(owner) } : prev(method, payload));
      await write(t, GUEST);
      assert.equal(replies(t).length, expected);
    }
  });

  test("yuborishda xato: begonaga xato matni bormaydi, keyingi xabarda javob boradi", async () => {
    const t = h.makeBot();
    await connect(t);
    t.fail((m, p) => m === 'sendMessage' && p.business_connection_id);
    await write(t, GUEST);
    t.fail(() => false);
    assert.equal(replies(t).length, 0);
    await write(t, GUEST);
    assert.equal(replies(t).length, 1);
  });

  test('/avtojavob: matn va yoqish-o\'chirish faqat adminda', async () => {
    const t = h.makeBot();
    await connect(t);
    await t.press(OWNER, 'auto:off', 1);
    await write(t, GUEST);
    assert.equal(replies(t).length, 0);
    await t.press(OWNER, 'auto:on', 1);

    const cmd = (id, text) => send(t, { message: {
      message_id: ++uid, date: now(), chat: { id, type: 'private' }, from: { id, is_bot: false, first_name: 'X' },
      text, entities: [{ type: 'bot_command', offset: 0, length: 10 }] } });
    await cmd(OWNER, '/avtojavob Darsdaman, kechqurun yozaman');
    await cmd(77, '/avtojavob buzaman');
    await t.press(77, 'auto:off', 1);
    assert.match(t.sent(77)[0].payload.text, /Tushunmadim/);
    await cmd(OWNER, '/avtojavob ' + 'a'.repeat(1001));
    assert.match(t.sent(OWNER).at(-1).payload.text, /oshmasin/);
    await write(t, GUEST);
    assert.equal(replies(t)[0].payload.text, 'Darsdaman, kechqurun yozaman');
  });

  test('Telegram kerakli update turlarini yuboradi', () => {
    for (const u of ['message', 'callback_query', 'my_chat_member', 'business_connection', 'business_message']) assert.ok(ALLOWED_UPDATES.includes(u));
  });
});
