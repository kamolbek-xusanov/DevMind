const { GrammyError, HttpError } = require('grammy');
const logger = require('../../utils/logger');

// Handler ichida istalgan xato bo'lsa, shu yerga tushadi va bot ishlashda davom etadi
async function errorHandler(err) {
  const updateId = err.ctx.update.update_id;
  const error = err.error;

  if (error instanceof GrammyError) {
    logger.error(`Telegram API xatosi (update ${updateId}): ${error.description}`);
    return;
  }
  if (error instanceof HttpError) {
    logger.error(`Telegram'ga ulanib bo'lmadi (update ${updateId}):`, error.message);
    return;
  }

  logger.error(`Kutilmagan xato (update ${updateId}):`, error);

  // Foydalanuvchiga ichki tafsilotsiz, umumiy xabar
  try {
    await err.ctx.reply("Xatolik yuz berdi. Iltimos, birozdan so'ng qayta urinib ko'ring.");
  } catch {
    // xabar yuborib bo'lmasa, e'tibor bermaymiz
  }
}

module.exports = errorHandler;
