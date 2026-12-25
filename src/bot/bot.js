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
const registerFallbackHandlers = require('./handlers/fallback');

/**
 * @param {{ rateLimit?: false | { limit: number, windowMs: number } }} [options]  false: testlar uchun o'chiriladi
 */
function createBot({ rateLimit = { limit: 20, windowMs: 10000 } } = {}) {
  const bot = new Bot(config.botToken);

  // Tartib muhim: avval middleware, keyin handlerlar
  if (rateLimit) bot.use(createRateLimit(rateLimit));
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
  registerFallbackHandlers(privateChat); // har doim oxirida turadi

  bot.catch(errorHandler);

  return bot;
}

module.exports = { createBot };
