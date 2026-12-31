const { MENU, OLD_MENU, mainMenu, resultsKeyboard, levelKeyboard } = require('../keyboards');
const format = require('../formatter');
const config = require('../../config/env');
const { dailySlot } = require('../../utils/time');
const { SESSION_STATUS } = require('../../config/constants');
const stats = require('../../services/statsService');
const { getDailySession } = require('../../services/testService');
const showCategoryPicker = require('./picker');
const { showSettings } = require('./settings');
const { handleStartTest, handleDaily, handleExam, showPractice } = require('./test');

const HELP =
  '<b>DevMind yordam</b>\n\n' +
  `<b>${MENU.DAILY}</b>: har kuni 20 ta savol. Yangi test soat 06:00 da ochiladi (Toshkent vaqti).\n` +
  `<b>${MENU.PRACTICE}</b>: istalgan paytda bitta yo'nalish yoki tanlanganlar bo'yicha test. Testdan oldin PDF darslik keladi.\n` +
  `<b>${MENU.EXAM}</b>: har 10 kunda 50 tagacha savol. Avval xato qilgan savollaringiz qaytadi.\n` +
  `<b>${MENU.RESULTS}</b>: testlar tarixi, aniqlik va oxirgi xatolar.\n` +
  `<b>${MENU.LEVEL}</b>: yo'nalishlar bo'yicha daraja va zaif mavzular. Birinchi test darajani aniqlaydi, keyingilari shu darajaga moslanadi.\n` +
  `<b>${MENU.SETTINGS}</b>: yo'nalishlar, kundalik xabar va haftalik hisobot.\n\n` +
  "Testni «Pauza» bilan to'xtatishingiz mumkin. Javoblar saqlanadi, tugallanmagan test esa qolgan joyidan davom etadi. " +
  "Yangi test faqat oldingisi tugagach boshlanadi.\n\n" +
  'Buyruqlar: /daily, /test, /exam, /results, /level, /settings, /menu, /help';

const showMenu = (ctx) => ctx.reply("<b>Asosiy menyu</b>\nPastdagi tugmalardan birini tanlang.", { parse_mode: 'HTML', reply_markup: mainMenu });

const showHelp = (ctx) => ctx.reply(HELP, { parse_mode: 'HTML', reply_markup: mainMenu });

async function showResults(ctx) {
  const [results, session] = await Promise.all([
    stats.getResults(ctx.user._id),
    getDailySession(ctx.user._id, dailySlot(new Date(), config.timezone).dayKey),
  ]);
  const daily = !session ? 'boshlanmagan' : session.status === SESSION_STATUS.COMPLETED ? 'bajarilgan' : 'davom etmoqda';
  await ctx.reply(format.formatResults(ctx.user, results, daily, config.timezone), {
    parse_mode: 'HTML',
    reply_markup: resultsKeyboard(results.wrong > 0),
  });
}

async function showMistakes(ctx) {
  for (const part of format.formatMistakes(await stats.getMistakes(ctx.user._id))) {
    await ctx.reply(part, { parse_mode: 'HTML', reply_markup: mainMenu });
  }
}

async function showLevel(ctx) {
  await ctx.reply(format.formatLevel(await stats.getLevel(ctx.user._id)), { parse_mode: 'HTML', reply_markup: levelKeyboard() });
}

// Inline tugma: avval "yuklanmoqda" belgisini to'xtatadi, keyin sahifani ko'rsatadi
const onPress = (show) => async (ctx) => {
  await ctx.answerCallbackQuery().catch(() => {});
  await show(ctx);
};

function registerMenuHandlers(bot) {
  // [buyruq, tugma matnlari, sahifa]
  const pages = [
    ['menu', [], showMenu],
    ['daily', [MENU.DAILY], handleDaily],
    ['test', [MENU.PRACTICE], showPractice],
    ['exam', [MENU.EXAM], handleExam],
    ['results', [MENU.RESULTS, OLD_MENU.STATS], showResults],
    ['level', [MENU.LEVEL], showLevel],
    ['settings', [MENU.SETTINGS], showSettings],
    ['help', [MENU.HELP, OLD_MENU.ABOUT], showHelp],
  ];
  for (const [command, labels, show] of pages) {
    bot.command(command, show);
    if (labels.length) bot.hears(labels, show);
  }

  bot.hears(OLD_MENU.TEST, handleStartTest);
  bot.hears(OLD_MENU.CATEGORIES, (ctx) => showCategoryPicker(ctx));
  bot.hears(OLD_MENU.MISTAKES, showMistakes);

  bot.callbackQuery('nav:home', onPress(showMenu));
  bot.callbackQuery('res:mistakes', onPress(showMistakes));
}

module.exports = registerMenuHandlers;
