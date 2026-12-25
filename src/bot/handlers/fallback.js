const { mainMenu } = require('../keyboards');

// Yuqoridagi handlerlar ushlamagan xabar va tugmalar shu yerga tushadi
function registerFallbackHandlers(bot) {
  bot.on('callback_query', (ctx) => ctx.answerCallbackQuery({ text: "Bu tugma endi ishlamaydi." }));

  bot.on('message', (ctx) =>
    ctx.reply('Tushunmadim. Menyudan tugma tanlang yoki /menu yozing.', { reply_markup: mainMenu })
  );
}

module.exports = registerFallbackHandlers;
