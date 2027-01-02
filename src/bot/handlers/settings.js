const { settingsKeyboard } = require('../keyboards');
const { setDailyEnabled, setWeeklyEnabled } = require('../../services/userService');
const { getActiveCategories } = require('../../services/selectionService');
const { escapeHtml } = require('../../utils/html');
const showCategoryPicker = require('./picker');

// Eski hujjatlarda bu maydonlar yo'q, u "yoqilgan" degani
const switchesOf = (user) => ({ daily: user.dailyEnabled !== false, weekly: user.weeklyEnabled !== false });

const SWITCHES = {
  daily: { save: setDailyEnabled, on: 'Kundalik xabar yoqildi', off: "Kundalik xabar o'chirildi" },
  weekly: { save: setWeeklyEnabled, on: 'Haftalik hisobot yoqildi', off: "Haftalik hisobot o'chirildi" },
};

const stateOf = (enabled) => (enabled ? 'yoqilgan' : "o'chirilgan");

async function settingsText(user, { daily, weekly }) {
  const selected = new Set(user.selectedCategories.map(String));
  const names = (await getActiveCategories(user.telegramId)).filter((c) => selected.has(String(c._id))).map((c) => escapeHtml(c.name));
  return (
    `<b>Sozlamalar</b>\n\nYo'nalishlar: ${names.join(', ') || 'tanlanmagan'}\n` +
    `Kundalik xabar (06:00): ${stateOf(daily)}\n` +
    `Haftalik hisobot (yakshanba 20:00): ${stateOf(weekly)}`
  );
}

async function showSettings(ctx) {
  const switches = switchesOf(ctx.user);
  await ctx.reply(await settingsText(ctx.user, switches), { parse_mode: 'HTML', reply_markup: settingsKeyboard(switches) });
}

function registerSettingsHandlers(bot) {
  bot.callbackQuery('set:cats', async (ctx) => {
    await ctx.answerCallbackQuery().catch(() => {});
    await showCategoryPicker(ctx);
  });

  // Tugmada kerakli holat yozilgan (0 yoki 1), shuning uchun ikki marta bosish uni teskari qilmaydi
  bot.callbackQuery(/^set:(daily|weekly):([01])$/, async (ctx) => {
    const name = ctx.match[1];
    const enabled = ctx.match[2] === '1';
    await SWITCHES[name].save(ctx.user._id, enabled);
    await ctx.answerCallbackQuery({ text: SWITCHES[name][enabled ? 'on' : 'off'] }).catch(() => {});
    const switches = { ...switchesOf(ctx.user), [name]: enabled };
    // Holat o'zgarmagan bo'lsa, Telegram tahrirni rad etadi. Bu xato emas.
    await ctx
      .editMessageText(await settingsText(ctx.user, switches), { parse_mode: 'HTML', reply_markup: settingsKeyboard(switches) })
      .catch(() => {});
  });
}

module.exports = registerSettingsHandlers;
module.exports.showSettings = showSettings;
