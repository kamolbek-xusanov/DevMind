// Yo'nalish tanlash oynasini yuboradi (/start va menyu tugmasi uchun umumiy)
const { mainMenu, categoryKeyboard } = require('../keyboards');
const { getActiveCategories, openPicker } = require('../../services/selectionService');

async function showCategoryPicker(ctx, intro = "<b>Yo'nalishni tanlang</b>") {
  const categories = await getActiveCategories(ctx.from.id);
  if (categories.length === 0) {
    return ctx.reply("Hozircha faol yo'nalishlar yo'q.", { reply_markup: mainMenu });
  }

  const message = await ctx.reply(
    `${intro}\nBosishingiz bilan saqlanadi. Qayta bossangiz, olib tashlanadi. Tanlab bo'lgach, «Tayyor, testni boshlash» ni bosing.`,
    { parse_mode: 'HTML', reply_markup: categoryKeyboard(categories, ctx.user.selectedCategories) }
  );
  await openPicker(ctx.user._id, message.message_id);
}

module.exports = showCategoryPicker;
