// Darslar egasi guruhdagi fayllarni botga uzatadi (forward). Bot fayl nomiga qarab darsga bog'laydi.
// Fayl qayta yuklanmaydi: u Telegram serverida turibdi, bizga faqat uning file_id si kerak.
const { hasList, listMissing, attachFile } = require('../../services/personalLessonService');
const logger = require('../../utils/logger');

const SHOWN = 10;

function summary({ attached, unknown }, missing) {
  const lines = [`Darsga bog'landi: ${attached} ta fayl.`];
  if (unknown) lines.push(`Ro'yxatda yo'q, o'tkazib yuborildi: ${unknown} ta.`);
  if (missing.length === 0) return [...lines, 'Hamma dars tayyor.'].join('\n');
  lines.push(`Hali kelmagan: ${missing.length} ta.`, ...missing.slice(0, SHOWN).map((l) => `- ${l.title}`));
  if (missing.length > SHOWN) lines.push('...');
  return lines.join('\n');
}

function registerPersonalFileHandler(bot, { summaryDelayMs = 3000 } = {}) {
  const batches = new Map(); // userId -> { attached, unknown, timer }

  bot.on('message:document', async (ctx, next) => {
    const id = ctx.from.id;
    if (!(await hasList(id))) return next(); // shaxsiy ro'yxati yo'q odam: odatdagi javob
    const ok = await attachFile(id, ctx.message.document);

    // Har faylga alohida javob berilmaydi: oxirgi fayldan keyin bitta xulosa yuboriladi
    const batch = batches.get(id) || { attached: 0, unknown: 0 };
    batches.set(id, batch);
    batch[ok ? 'attached' : 'unknown']++;
    clearTimeout(batch.timer);
    batch.timer = setTimeout(async () => {
      batches.delete(id);
      try {
        await ctx.reply(summary(batch, await listMissing(id)));
      } catch (err) {
        logger.warn('Darslar xulosasi yuborilmadi:', err.message);
      }
    }, summaryDelayMs);
    batch.timer.unref();
    return undefined;
  });
}

module.exports = registerPersonalFileHandler;
