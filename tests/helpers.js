// Testlar uchun umumiy yordamchilar. Telegram o'rniga soxta API, MongoDB esa haqiqiy.
const path = require('path');

const BASE = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/devmind_test';
// Test fayllari parallel ishlaydi, shuning uchun har biriga alohida baza: devmind_daily_test
const suite = path.basename(process.argv[1] || '', '.test.js').replace(/[^\w]/g, '_');
const URI = suite ? BASE.replace(/_test(?=\?|$)/, `_${suite}_test`) : BASE;

// Testlar bazani O'CHIRADI, shuning uchun faqat nomi "_test" bilan tugaydigan bazaga ruxsat
if (!/\/[^/?]+_test(\?|$)/.test(URI)) {
  throw new Error('TEST_MONGODB_URI dagi baza nomi "_test" bilan tugashi shart');
}

// dotenv mavjud o'zgaruvchini qayta yozmaydi: .env dagi haqiqiy baza va token ishlatilmaydi
process.env.MONGODB_URI = URI;
process.env.BOT_TOKEN = '123456:TEST_TOKEN';
process.env.ADMIN_IDS = '900';
process.env.BOT_MODE = 'polling';
process.env.TIMEZONE = 'Asia/Tashkent';
process.env.PORT = '0'; // bo'sh port: parallel jarayonlar bitta portni talashmaydi

const mongoose = require('mongoose');
const models = require('../src/models');
const { User, Category, Topic, Question, TestSession } = models;
const { createBot } = require('../src/bot/bot');
const errorHandler = require('../src/bot/middlewares/errorHandler');

const connect = () => mongoose.connect(URI, { serverSelectionTimeoutMS: 5000 });

// Birinchi marta baza o'chirilib, indekslar yaratiladi. Keyin faqat hujjatlar tozalanadi: bu ancha tez
let prepared = false;
async function reset() {
  if (prepared) return Promise.all(Object.values(models).map((m) => m.deleteMany({})));
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(models).map((m) => m.createIndexes()));
  prepared = true;
  return undefined;
}

async function addCategory(slug, count, { isActive = true } = {}) {
  const category = await Category.create({ name: `Cat ${slug}`, slug, isActive });
  const topic = await Topic.create({ category: category._id, name: `Topic ${slug}`, slug: `t-${slug}` });
  for (let i = 0; i < count; i++) {
    await Question.create({
      category: category._id,
      topic: topic._id,
      difficulty: 1,
      status: 'active',
      text: `Savol ${slug} raqami ${i}: \`a < b\` nima?`,
      options: ['bir', 'ikki', 'uch', 'tort'],
      correctIndex: i % 4,
      explanation: {
        whyCorrect: 'MAXFIY-SABAB to\'g\'ri javob shu',
        whyWrong: [0, 1, 2, 3].filter((n) => n !== i % 4).map((n) => ({ optionIndex: n, reason: `Sabab ${n} noto'g'ri` })),
        simple: 'Sodda izoh matni shu yerda',
        codeExample: 'const x = 1 < 2;',
        rule: 'Qoida shunday',
      },
    });
  }
  return category;
}

const createUser = (telegramId, categories = []) =>
  User.create({ telegramId, firstName: `U${telegramId}`, selectedCategories: categories.map((c) => c._id) });

// Darajasi aniqlangan foydalanuvchi: boshlang'ich testni kecha tugatgan (hammasi bir xil qiyinlikda)
async function place(user, category, { difficulty = 1, right = 10, dayKey } = {}) {
  const qs = await Question.find({ category: category._id }).limit(20).lean();
  const topic = await Topic.findOne({ category: category._id }).lean();
  const at = new Date(Date.now() - 24 * 3600 * 1000);
  return TestSession.create({
    user: user._id,
    status: 'completed',
    completedAt: at,
    ...(dayKey && { type: 'daily', dayKey }),
    items: qs.map((q, i) => ({
      question: q._id, questionVersion: 1, categoryName: category.name, topicName: topic.name, difficulty,
      text: q.text, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation,
      selectedIndex: i < right ? q.correctIndex : (q.correctIndex + 1) % 4, isCorrect: i < right, answeredAt: at,
    })),
  });
}

let updateId = 0;
let messageId = 1000;

// Bot + soxta Telegram. calls: yuborilgan so'rovlar. fail(): shu shartga mos so'rov xato beradi.
function makeBot(options = { rateLimit: false }) {
  const bot = createBot(options);
  bot.botInfo = { id: 1, is_bot: true, first_name: 'D', username: 'devmind_test_bot' };
  const calls = [];
  let failWhen = () => false;

  bot.api.config.use(async (prev, method, payload) => {
    if (failWhen(method, payload)) return { ok: false, error_code: 500, description: 'soxta uzilish' };
    const result =
      method === 'sendMessage'
        ? { message_id: ++messageId, date: 0, chat: { id: payload.chat_id, type: 'private' }, text: payload.text }
        : method === 'sendDocument'
          ? { message_id: ++messageId, date: 0, chat: { id: payload.chat_id, type: 'private' }, document: { file_id: `file-${messageId}` } }
          : true;
    calls.push({ method, payload, result });
    return { ok: true, result };
  });

  const from = (id) => ({ id, is_bot: false, first_name: `U${id}` });
  const chat = (id) => ({ id, type: 'private' });
  const handle = async (update) => {
    try {
      await bot.handleUpdate({ update_id: ++updateId, ...update });
    } catch (err) {
      await errorHandler(err);
    }
  };

  const sent = (chatId) => calls.filter((c) => c.method === 'sendMessage' && c.payload.chat_id === chatId);

  return {
    bot,
    calls,
    sent,
    fail: (fn) => (failWhen = fn),
    text: (id, text) =>
      handle({
        message: {
          message_id: ++messageId,
          date: 0,
          chat: chat(id),
          from: from(id),
          text,
          entities: text.startsWith('/') ? [{ type: 'bot_command', offset: 0, length: text.length }] : undefined,
        },
      }),
    document: (id, name) =>
      handle({
        message: { message_id: ++messageId, date: 0, chat: chat(id), from: from(id), document: { file_id: `doc-${name}`, file_unique_id: name, file_name: name } },
      }),
    press: (id, data, onMessage) =>
      handle({
        callback_query: {
          id: String(++updateId),
          from: from(id),
          chat_instance: 'x',
          data,
          message: { message_id: onMessage, date: 0, chat: chat(id), text: 'x' },
        },
      }),
    // Shu chatdagi tugmali oxirgi xabar va uning tugmalari
    last(chatId) {
      const call = sent(chatId).filter((c) => c.payload.reply_markup?.inline_keyboard).at(-1);
      return { id: call.result.message_id, data: call.payload.reply_markup.inline_keyboard.flat().map((b) => b.callback_data) };
    },
  };
}

// Joriy savolga to'g'ri yoki noto'g'ri variant raqami
async function option(isRight, userId) {
  const s = await TestSession.findOne(userId ? { user: userId } : { status: 'in_progress' }).lean();
  const right = s.items[s.currentIndex].correctIndex;
  return isRight ? right : (right + 1) % 4;
}

// Toza to'xtatish: Linux'da haqiqiy SIGTERM, Windows'da preload.js orqali xuddi shu hodisa
const stopChild = (child) => (process.platform === 'win32' ? child.send('SIGTERM') : child.kill('SIGTERM'));

module.exports = { ...models, stopChild, option, URI, mongoose, connect, reset, addCategory, createUser, place, makeBot };
