// Admin paneli. Har bir buyruq va har bir tugma ctx.isAdmin orqali tekshiriladi.
// Admin bo'lmagan odamga panel borligi bildirilmaydi: so'rov oddiy "noma'lum" javobini oladi.
const service = require('../../services/adminService');
const keyboards = require('../keyboards');
const config = require('../../config/env');
const { recentErrors } = require('../../utils/logger');
const { formatDateTime } = require('../../utils/time');
const { escapeHtml } = require('../../utils/html');
const { previewInvite } = require('../../services/dailyService');
const { getDigest } = require('../../services/digestService');
const { formatDigest } = require('../formatter');
const { previewWeekly } = require('../../services/weeklyService');
const { sendDailyInvite } = require('./test');
const { sendWeeklyReport } = require('./reports');

const VIEWS = {
  async home() {
    const [users, questions, tests] = await Promise.all([
      service.getUserStats(),
      service.getQuestionStats(),
      service.getTestStats(),
    ]);
    const text =
      `<b>Admin paneli</b>\n\nFoydalanuvchilar: ${users.total} (24 soatda faol: ${users.active1})\n` +
      `Faol savollar: ${questions.status.active || 0}\nTugagan testlar: ${tests.completed}`;
    return [text, keyboards.adminKeyboard()];
  },

  async users() {
    const s = await service.getUserStats();
    const text =
      `<b>Foydalanuvchilar</b>\n\nJami: ${s.total}\nYangi (7 kun): ${s.newWeek}\n\n` +
      `Faol, 24 soat: ${s.active1}\nFaol, 7 kun: ${s.active7}\nFaol, 30 kun: ${s.active30}\n\n` +
      `Botni bloklagan: ${s.blocked}\nKundalik xabarni o'chirgan: ${s.dailyOff}`;
    return [text, keyboards.adminBackKeyboard('users')];
  },

  async questions() {
    const { total, status, difficulty } = await service.getQuestionStats();
    const text =
      `<b>Savollar</b>\n\nJami: ${total}\nFaol: ${status.active || 0}\nQoralama: ${status.draft || 0}\nArxiv: ${status.archived || 0}\n\n` +
      `<b>Faol savollar qiyinligi</b>\nOson: ${difficulty[1] || 0}\nO'rta: ${difficulty[2] || 0}\nQiyin: ${difficulty[3] || 0}`;
    return [text, keyboards.adminBackKeyboard('questions')];
  },

  async categories() {
    const categories = await service.getCategoryStats();
    const rows = categories.map(
      (c) => `${c.isActive ? 'Ochiq' : 'Yopiq'} · ${escapeHtml(c.name)}: ${c.topics} mavzu, ${c.questions} savol`
    );
    return [`<b>Yo'nalishlar</b>\n\n${rows.join('\n')}`, keyboards.adminCategoriesKeyboard(categories)];
  },

  async tests() {
    const s = await service.getTestStats();
    const text =
      `<b>Testlar</b>\n\nTugagan: ${s.completed} (24 soatda: ${s.today})\nShundan kundalik: ${s.daily}\nDavom etmoqda: ${s.inProgress}\n\n` +
      `Javoblar: ${s.answers}\nO'rtacha aniqlik: ${s.percent}%`;
    return [text, keyboards.adminBackKeyboard('tests')];
  },

  async system() {
    const s = await service.getSystemStatus();
    const d = s.deliveries;
    const daily = s.job
      ? `${s.job._id.slice(6)}: ${s.job.completedAt ? `tugagan (${formatDateTime(s.job.completedAt, config.timezone)})` : 'davom etmoqda'}\n` +
        `Yuborildi: ${d.sent || 0}, xato: ${d.failed || 0}, noaniq: ${d.sending || 0}, kerak emas: ${d.skipped || 0}`
      : 'hali yuborilmagan';
    const errors = recentErrors.slice(-5).map((e) => `${formatDateTime(e.at, config.timezone)} ${escapeHtml(e.message.slice(0, 200))}`);
    const text =
      `<b>Tizim holati</b>\n\nMongoDB: ${s.db ? 'ulangan' : 'uzilgan'}\nRejim: ${config.mode}\n` +
      `Ish vaqti: ${s.uptimeMinutes} daqiqa\nXotira: ${s.memoryMb} MB\n\n<b>Kundalik xabar</b>\n${daily}\n\n` +
      `<b>Oxirgi xatolar</b>\n${errors.join('\n') || "yo'q"}`;
    return [text, keyboards.adminBackKeyboard('system')];
  },

  async digest() {
    return [formatDigest(await getDigest(new Date(), config.timezone), config.timezone), keyboards.adminBackKeyboard('digest')];
  },
};

async function editView(ctx, view) {
  const [text, reply_markup] = await VIEWS[view]();
  // "Yangilash" bosilib, raqamlar o'zgarmagan bo'lsa, Telegram tahrirni rad etadi
  await ctx.editMessageText(text, { parse_mode: 'HTML', reply_markup }).catch((err) => {
    if (!/not modified/i.test(err.message)) throw err;
  });
}

function registerAdminHandlers(bot) {
  const admin = bot.filter((ctx) => ctx.isAdmin === true);

  admin.command('admin', async (ctx) => {
    const [text, reply_markup] = await VIEWS.home();
    await ctx.reply(text, { parse_mode: 'HTML', reply_markup });
  });

  admin.callbackQuery(/^ad:v:(home|users|questions|categories|tests|system|digest)$/, async (ctx) => {
    await ctx.answerCallbackQuery().catch(() => {});
    await editView(ctx, ctx.match[1]);
  });

  // 06:00 ni kutmasdan tekshirish: aynan o'sha xabar faqat shu adminga keladi. Bugungi yuborishga ta'sir qilmaydi
  admin.callbackQuery('ad:invite', async (ctx) => {
    await ctx.answerCallbackQuery({ text: 'Yuborildi' }).catch(() => {});
    await sendDailyInvite(ctx.api, ctx.user, await previewInvite(ctx.user, config.timezone));
  });

  admin.callbackQuery('ad:weekly', async (ctx) => {
    await ctx.answerCallbackQuery({ text: 'Yuborildi' }).catch(() => {});
    await sendWeeklyReport(ctx.api, ctx.user, await previewWeekly(ctx.user, config.timezone));
  });

  // Oxirgi raqam — kerakli holat: takroriy bosish yo'nalishni qayta yopib-ochib yubormaydi
  admin.callbackQuery(/^ad:c:([a-f0-9]{24}):([01])$/, async (ctx) => {
    const result = await service.setCategoryActive(ctx.match[1], ctx.match[2] === '1');
    const text = {
      ok: 'Saqlandi',
      not_found: "Yo'nalish topilmadi",
      not_enough: `Ochib bo'lmaydi: faol savollar ${result.available} ta, kamida 20 ta kerak.`,
    }[result.type];
    await ctx.answerCallbackQuery({ text, show_alert: result.type !== 'ok' }).catch(() => {});
    await editView(ctx, 'categories');
  });
}

module.exports = registerAdminHandlers;
