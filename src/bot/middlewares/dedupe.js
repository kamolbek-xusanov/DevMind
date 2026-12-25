// Telegram javobni o'z vaqtida olmasa, bir xil update'ni qayta yuboradi.
// Har bir update faqat bir marta ishlanadi (_id unique bo'lgani uchun tekshiruv atomik).
const { ProcessedUpdate } = require('../../models');

async function dedupe(ctx, next) {
  try {
    await ProcessedUpdate.create({ _id: `${ctx.me.id}:${ctx.update.update_id}` });
  } catch (err) {
    if (err.code === 11000) return undefined;
    throw err;
  }
  return next();
}

module.exports = dedupe;
