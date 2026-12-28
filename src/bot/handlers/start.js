const { mainMenu } = require('../keyboards');
const showCategoryPicker = require('./picker');
const { deliverPendingFeedback, deliverPendingResults } = require('./test');
const { isPlaced } = require('../../services/statsService');
const { escapeHtml } = require('../../utils/html');

function registerStartHandler(bot) {
  bot.command('start', async (ctx) => {
    const name = escapeHtml(ctx.user.firstName || "do'st");

    let text =
      `Salom, <b>${name}</b>!\n\n` +
      `<b>DevMind</b> ga xush kelibsiz. Bot dasturlash bilimingizni muntazam tekshiradi.\n\n` +
      `• Har kuni soat 06:00 da 20 ta savollik kundalik test.\n` +
      `• Har 10 kunda 50 tagacha savolli katta test.\n` +
      `• Har javobdan keyin izoh: nima uchun to'g'ri yoki noto'g'ri.\n` +
      `• Bilim darajangiz va e'tibor talab qiladigan mavzular.\n\n` +
      ((await isPlaced(ctx.user._id))
        ? `Yo'nalishlaringizni istalgan paytda o'zgartirishingiz mumkin.`
        : `<b>Birinchi qadam:</b> yo'nalishlaringizni tanlang va 20 ta savollik boshlang'ich testni yeching. Keyingi savollar shu natijaga moslanadi.`);

    if (ctx.isAdmin) {
      text += `\n\nSiz <b>admin</b> sifatida tanildingiz: /admin`;
    }

    await ctx.reply(text, { parse_mode: 'HTML', reply_markup: mainMenu });
    await showCategoryPicker(ctx);
    // Oldin yetib bormagan izoh bo'lsa, shu yerda qayta ko'rsatiladi
    await deliverPendingFeedback(ctx.api, { user: ctx.user._id });
    await deliverPendingResults(ctx.api, { user: ctx.user._id });
  });
}

module.exports = registerStartHandler;
