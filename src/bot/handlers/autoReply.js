// Adminning shaxsiy hisobiga yozganlarga avto javob (Telegram'ning "Chatbots" ulanishi).
const { Composer, InlineKeyboard } = require('grammy');
const config = require('../../config/env');
const service = require('../../services/autoReplyService');
const logger = require('../../utils/logger');

const TELEGRAM_ID = 777000; // Telegram'ning xizmat xabarlari
const MAX_AGE_SEC = 3600; // bot o'chiq turganda yig'ilgan eski xabarlarga javob berilmaydi

function view(s) {
  let state = 'hisobingizga ulanmagan';
  if (s.connectionId) state = s.canReply ? 'ulangan' : "ulangan, lekin javob yozish ruxsati yo'q";
  const text =
    `Avto javob: ${s.enabled ? 'yoqilgan' : "o'chirilgan"}\nHolat: ${state}\n\n` +
    `Matn:\n${service.replyText(s)}\n\nMatnni almashtirish: /avtojavob yangi matn`;
  return [text, { reply_markup: new InlineKeyboard().text(s.enabled ? "O'chirish" : 'Yoqish', `auto:${s.enabled ? 'off' : 'on'}`) }];
}

async function onConnection(ctx) {
  const c = ctx.businessConnection;
  if (!config.adminIds.includes(c.user.id)) return; // bot ochiq, lekin bu xizmat faqat adminga
  await ctx.api.sendMessage(c.user_chat_id, ...view(await service.saveConnection(c)));
}

async function onMessage(ctx) {
  const msg = ctx.businessMessage;
  const id = msg.business_connection_id;
  let s = await service.findByConnection(id);
  if (!s) {
    // Ulanish xabari o'tib ketgan bo'lsa, uni Telegram'dan so'raymiz
    const c = await ctx.api.getBusinessConnection(id);
    if (!config.adminIds.includes(c.user.id)) return;
    s = await service.saveConnection(c);
  }

  // Avtomatik ketgan xabarlar egasining faolligi hisoblanmaydi
  if (msg.sender_business_bot || msg.is_from_offline) return;
  if (msg.from?.id === s.ownerId) {
    await service.markOwnerActive(s.ownerId, msg.chat.id);
    return;
  }

  if (!s.enabled || !s.canReply || msg.from?.is_bot || msg.chat.id === TELEGRAM_ID) return;
  if (Date.now() / 1000 - msg.date > MAX_AGE_SEC) return;
  if (!(await service.claimReply(s.ownerId, msg.chat.id))) return;
  try {
    await ctx.api.sendMessage(msg.chat.id, service.replyText(s), { business_connection_id: id });
  } catch (err) {
    await service.releaseReply(s.ownerId, msg.chat.id);
    throw err;
  }
}

// Xato faqat logga yoziladi: umumiy errorHandler "Xatolik yuz berdi" deb begona odamga yozib qo'ymasin
const quiet = (handler) => async (ctx) => {
  try {
    await handler(ctx);
  } catch (err) {
    logger.error('Avto javob xatosi:', err.message);
  }
};

const isBusiness = (ctx) =>
  Boolean(ctx.businessConnection || ctx.businessMessage || ctx.editedBusinessMessage || ctx.deletedBusinessMessages);

const business = new Composer();
business.on('business_connection', quiet(onConnection));
business.on('business_message', quiet(onMessage));

function registerAutoReplySettings(bot) {
  bot.command('avtojavob', async (ctx, next) => {
    if (!ctx.isAdmin) return next();
    const text = ctx.match.trim();
    if (text.length > service.MAX_TEXT) return ctx.reply(`Matn ${service.MAX_TEXT} belgidan oshmasin.`);
    return ctx.reply(...view(text ? await service.setText(ctx.from.id, text) : await service.getSettings(ctx.from.id)));
  });

  bot.callbackQuery(/^auto:(on|off)$/, async (ctx, next) => {
    if (!ctx.isAdmin) return next();
    const s = await service.setEnabled(ctx.from.id, ctx.match[1] === 'on');
    await ctx.answerCallbackQuery({ text: s.enabled ? 'Yoqildi' : "O'chirildi" });
    return ctx.editMessageText(...view(s)).catch((err) => {
      if (!/not modified/i.test(err.message)) throw err;
    });
  });
}

module.exports = { isBusiness, business, registerAutoReplySettings };
