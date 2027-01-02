// Inline tugmalar (callback query). Har bir callbackga answerCallbackQuery beriladi,
// aks holda Telegram tugmada "yuklanmoqda" belgisini ko'rsatib turadi.
const { categoryKeyboard } = require('../keyboards');
const service = require('../../services/selectionService');

const STALE = "Bu oyna eskirgan. Yo'nalishlar bo'limini qayta oching.";
const messageIdOf = (ctx) => ctx.callbackQuery.message?.message_id ?? null;

async function replyStale(ctx) {
  await ctx.answerCallbackQuery({ text: STALE, show_alert: true });
}

function registerCategoryHandlers(bot) {
  bot.callbackQuery(/^cat:toggle:([a-f0-9]{24})$/, async (ctx) => {
    const selected = await service.toggleCategory(ctx.user._id, messageIdOf(ctx), ctx.match[1]);
    if (!selected) return replyStale(ctx);

    const categories = await service.getActiveCategories(ctx.from.id);
    await ctx.answerCallbackQuery({ text: 'Saqlandi' });
    await ctx.editMessageReplyMarkup({ reply_markup: categoryKeyboard(categories, selected) });
  });
}

module.exports = registerCategoryHandlers;
