const config = require('../../config/env');
const { upsertFromTelegram } = require('../../services/userService');

// Har bir kelgan update shu yerdan o'tadi.
// Natijada har qanday handlerda tayyor: ctx.user va ctx.isAdmin
async function userLoader(ctx, next) {
  // Ba'zi update'larda (masalan, kanal postlari) foydalanuvchi bo'lmaydi
  if (!ctx.from) return next();

  ctx.user = await upsertFromTelegram(ctx.from);
  ctx.isAdmin = config.adminIds.includes(ctx.from.id);

  return next(); // keyingi middleware yoki handlerga o'tkaz
}

module.exports = userLoader;
