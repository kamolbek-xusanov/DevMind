const { settingsKeyboard } = require('../keyboards');
const { setDailyEnabled } = require('../../services/userService');
const { getActiveCategories } = require('../../services/selectionService');
const { escapeHtml } = require('../../utils/html');
const showCategoryPicker = require('./picker');

async function settingsText(user, dailyEnabled) {
  const selected = new Set(user.selectedCategories.map(String));
  const names = (await getActiveCategories()).filter((c) => selected.has(String(c._id))).map((c) => escapeHtml(c.name));
  return (
    `<b>Sozlamalar</b>\n\nYo'nalishlar: ${names.join(', ') || 'tanlanmagan'}\n` +
    `Kundalik xabar (06:00): ${dailyEnabled ? 'yoqilgan' : "o'chirilgan"}`
  );
}

async function showSettings(ctx) {
  const enabled = ctx.user.dailyEnabled !== false;
  await ctx.reply(await settingsText(ctx.user, enabled), { parse_mode: 'HTML', reply_markup: settingsKeyboard(enabled) });
}

function registerSettingsHandlers(bot) {
  bot.callbackQuery('set:cats', async (ctx) => {
    await ctx.answerCallbackQuery().catch(() => {});
    await showCategoryPicker(ctx);
  });

  // Tugmada kerakli holat yozilgan (0 yoki 1), shuning uchun ikki marta bosish uni teskari qilmaydi
  bot.callbackQuery(/^set:daily:([01])$/, async (ctx) => {
    const enabled = ctx.match[1] === '1';
    await setDailyEnabled(ctx.user._id, enabled);
    await ctx.answerCallbackQuery({ text: enabled ? 'Kundalik xabar yoqildi' : "Kundalik xabar o'chirildi" }).catch(() => {});
    // Holat o'zgarmagan bo'lsa, Telegram tahrirni rad etadi. Bu xato emas.
    await ctx
      .editMessageText(await settingsText(ctx.user, enabled), { parse_mode: 'HTML', reply_markup: settingsKeyboard(enabled) })
      .catch(() => {});
  });
}

module.exports = registerSettingsHandlers;
module.exports.showSettings = showSettings;
