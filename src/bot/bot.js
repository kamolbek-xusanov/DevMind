const { Bot } = require('grammy');
const createRateLimit = require('./middlewares/rateLimit');
const dedupe = require('./middlewares/dedupe');
const config = require('../config/env');
const userLoader = require('./middlewares/userLoader');
const errorHandler = require('./middlewares/errorHandler');
const registerStartHandler = require('./handlers/start');
const registerMenuHandlers = require('./handlers/menu');
const registerCategoryHandlers = require('./handlers/categories');
const registerSettingsHandlers = require('./handlers/settings');
const registerAdminHandlers = require('./handlers/admin');
const { setBlocked } = require('../services/userService');
const { registerTestHandlers } = require('./handlers/test');
const registerPersonalFileHandler = require('./handlers/personalFiles');
const { isBusiness, business, registerAutoReplySettings } = require('./handlers/autoReply');
const registerFallbackHandlers = require('./handlers/fallback');

// Ochiq yoziladi: ko'rsatilmasa, Telegram avvalgi (masalan, webhook) ro'yxatini ishlatib yuboradi
const ALLOWED_UPDATES = ['message', 'callback_query', 'my_chat_member', 'business_connection', 'business_message'];

/**
 * @param {{ rateLimit?: false | { limit: number, windowMs: number } }} [options]  false: testlar uchun o'chiriladi
 */
function createBot({ rateLimit = { limit: 20, windowMs: 10000 }, summaryDelayMs } = {}) {
  const bot = new Bot(config.botToken);

  // Tartib muhim: avval middleware, keyin handlerlar
  // Adminning shaxsiy chatlari: bu odamlar bot foydalanuvchisi emas, shuning uchun ular pastga o'tmaydi
  bot.filter(isBusiness).use(dedupe, business.middleware(), () => undefined);
  if (rateLimit) {
    const limiter = createRateLimit(rateLimit);
    // Admin darslarni botga birdaniga o'nlab fayl qilib uzatadi: ular cheklovga tushmasligi kerak
    bot.use((ctx, next) => (ctx.message?.document && config.adminIds.includes(ctx.from?.id) ? next() : limiter(ctx, next)));
  }
  bot.use(dedupe);
  bot.use(userLoader);

  // Interfeys faqat shaxsiy chatda ishlaydi (guruhda tanlovlar aralashib ketmasin)
  const privateChat = bot.chatType('private');
  // Foydalanuvchi botni blokladi yoki blokdan chiqardi
  privateChat.on('my_chat_member', (ctx) => setBlocked(ctx.from.id, ctx.myChatMember.new_chat_member.status === 'kicked'));

  registerStartHandler(privateChat);
  registerMenuHandlers(privateChat);
  registerCategoryHandlers(privateChat);
  registerTestHandlers(privateChat);
  registerSettingsHandlers(privateChat);
  registerAdminHandlers(privateChat);
  registerAutoReplySettings(privateChat);
  registerPersonalFileHandler(privateChat, { summaryDelayMs });
  registerFallbackHandlers(privateChat); // har doim oxirida turadi

  bot.catch(errorHandler);

  return bot;
}

module.exports = { createBot, ALLOWED_UPDATES };
