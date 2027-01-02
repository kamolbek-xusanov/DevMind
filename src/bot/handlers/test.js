// Test oqimi: savol -> javob -> izoh -> keyingi savol -> natija.
const service = require('../../services/testService');
const { getLevel } = require('../../services/statsService');
const showCategoryPicker = require('./picker');
const { prepareTest, getActiveCategories, getTestableCategories } = require('../../services/selectionService');
const { hasLesson, sendLesson } = require('../../services/lessonService');
const { listLessons, findLesson } = require('../../services/personalLessonService');
const { hasOwnQuestions } = require('../../services/personalQuestionService');
const config = require('../../config/env');
const { dailySlot, examCycle } = require('../../utils/time');
const format = require('../formatter');
const keyboards = require('../keyboards');
const logger = require('../../utils/logger');
const { escapeHtml } = require('../../utils/html');
const { TEST_SIZE, SESSION_STATUS, SESSION_TYPE } = require('../../config/constants');

const STALE = "Bu tugma eskirgan. «Bilimni tekshirish» orqali davom eting.";

// Bot o'chiq turganda bosilgan tugmaga Telegram javob qabul qilmasligi mumkin.
// Bu asosiy ishni to'xtatmasligi kerak.
const ack = (ctx, options) =>
  ctx.answerCallbackQuery(options).catch((err) => logger.warn('Callback javobi yuborilmadi:', err.message));

const alert = (ctx, text) => ack(ctx, { text, show_alert: true });

// Tugmalarni olib tashlash ixtiyoriy bezak: xato bo'lsa e'tibor bermaymiz
const removeButtons = (ctx) => ctx.editMessageReplyMarkup().catch(() => {});

const send = (api, chatId, text, reply_markup) =>
  api.sendMessage(chatId, text, { parse_mode: 'HTML', reply_markup });

async function sendQuestion(api, chatId, session, note) {
  const message = await send(api, chatId, format.formatQuestion(session, note), keyboards.answerKeyboard(session));
  await service.setMessage(session, message.message_id);
}

// feedbackPending faqat izohning HAMMA qismi yuborilgandan keyin false bo'ladi.
// Yuborishda xato bo'lsa, true holida qoladi va keyin qayta yuboriladi.
async function sendFeedback(api, chatId, session) {
  const parts = format.formatFeedback(session);
  let message;
  for (let i = 0; i < parts.length; i++) {
    const markup = i === parts.length - 1 ? keyboards.nextKeyboard(session) : undefined;
    message = await send(api, chatId, parts[i], markup);
  }
  await service.setMessage(session, message.message_id, { feedbackPending: false });
}

// Joriy holatga qarab izohni yoki savolni yuboradi
const showCurrent = (api, chatId, session) =>
  session.items[session.currentIndex].selectedIndex === null
    ? sendQuestion(api, chatId, session)
    : sendFeedback(api, chatId, session);

// Oxirgi savolga to'g'ri javob berilgan bo'lsa, uning izohi natija bilan birga keladi
async function sendResult(api, chatId, session) {
  const last = session.items.at(-1);
  const previous = session.examNumber > 1 ? await service.getExamSession(session.user, session.examNumber - 1) : null;
  const result = format.formatResult(
    service.summarize(session),
    await getLevel(session.user),
    previous?.status === SESSION_STATUS.COMPLETED ? service.summarize(previous) : null
  );
  const text = last.isCorrect ? `${format.formatCorrectNote(last)}\n\n———\n\n${result}` : result;
  return send(api, chatId, text, keyboards.mainMenu);
}

// Natijani band qiladi, yuboradi va "yetkazildi" deb belgilaydi.
// Yuborishda xato bo'lsa, resultPending true holida qoladi.
async function deliverResult(api, chatId, userId, sessionId) {
  const session = await service.claimResult(userId, sessionId);
  if (!session) return false;
  try {
    await sendResult(api, chatId, session);
  } catch (err) {
    await service.releaseResult(sessionId);
    throw err;
  }
  await service.markResultSent(sessionId);
  return true;
}

// Bot ishga tushganda (filtrsiz) yoki user qayta kirganda yetib bormagan natijalarni yuboradi
async function deliverPendingResults(api, filter) {
  for (const session of await service.getPendingResults(filter)) {
    if (!session.user) continue;
    try {
      await deliverResult(api, session.user.telegramId, session.user._id, session._id);
    } catch (err) {
      logger.error(`Natija yuborilmadi (sessiya ${session._id}):`, err.message);
    }
  }
}

// Tugallanmagan test bor: faqat "Davom ettirish" ko'rsatiladi
async function showOpenSession(ctx, session) {
  // Izoh yetib bormagan bo'lsa, darhol ko'rsatamiz
  if (session.feedbackPending) return sendFeedback(ctx.api, ctx.chat.id, session);
  await service.suspendTest(ctx.user._id, session._id);
  const answered = session.items.filter((i) => i.selectedIndex !== null).length;
  return send(
    ctx.api,
    ctx.chat.id,
    `Sizda tugallanmagan test bor: <b>${answered}/${session.items.length}</b> ta savolga javob bergansiz. Avval uni davom ettiring.`,
    keyboards.resumeKeyboard(session)
  );
}

// Yangi testning birinchi savoli oldidagi izoh
const NOTES = {
  [SESSION_TYPE.PLACEMENT]: () => format.PLACEMENT_NOTE,
  [SESSION_TYPE.EXAM]: (session) => format.examNote(session.items.length),
};

// Hamma test shu yerdan boshlanadi: mashq, kundalik (dayKey) va katta (examNumber)
async function beginTest(ctx, categories, options) {
  await deliverPendingResults(ctx.api, { user: ctx.user._id });
  const result = await service.startTest(ctx.user._id, categories, options);

  switch (result.type) {
    case 'open':
      return showOpenSession(ctx, result.session);
    case 'daily_exists':
      return send(ctx.api, ctx.chat.id, dailyDoneText(result.session), keyboards.mainMenu);
    case 'exam_exists':
      return send(ctx.api, ctx.chat.id, format.examDone(service.summarize(result.session), options.nextDayKey), keyboards.mainMenu);
    case 'no_categories':
      return showCategoryPicker(ctx, "<b>Avval yo'nalish tanlang</b>");
    case 'not_enough':
      return send(
        ctx.api,
        ctx.chat.id,
        `Test uchun kamida ${TEST_SIZE} ta faol savol kerak.\nTanlangan yo'nalishlarda ${result.available} ta bor, yana <b>${result.missing} ta</b> yetishmayapti.`,
        keyboards.mainMenu
      );
    default:
      return sendQuestion(ctx.api, ctx.chat.id, result.session, NOTES[result.session.type]?.(result.session));
  }
}

function dailyDoneText(session) {
  const { correct, total, percent } = service.summarize(session);
  return `Bugungi kundalik testni bajardingiz: <b>${correct}/${total}</b> (${percent}%).\nKeyingisi ertaga soat 06:00 da ochiladi. Hozircha «${keyboards.MENU.PRACTICE}» bo'limida mashq qilishingiz mumkin.`;
}

// Tanlangan yo'nalishlar bo'yicha mashq testi
const handleStartTest = async (ctx) => beginTest(ctx, await prepareTest(ctx.user));

// Darslik ostidagi matn
const lessonCaption = (name) =>
  `<b>${escapeHtml(name)}</b> bo'yicha darslik. Testda shu mavzular so'raladi. O'qib chiqqach, testni boshlang.`;

// Foydalanuvchining o'z darslari (guruh darslari): ro'yxat, har biri tugma
const showPersonalLessons = (ctx, name, lessons, target) =>
  send(
    ctx.api,
    ctx.chat.id,
    `<b>${escapeHtml(name)}</b> bo'yicha guruhingiz darslari. Keraklisini oching, keyin testni boshlang.`,
    keyboards.personalLessonsKeyboard(lessons, target)
  );

// Yo'nalish tanlangach, testdan oldin PDF darslik beriladi.
// Darslik bo'lmasa yoki yuborilmasa, test darhol boshlanadi: PDF muammosi testni to'xtatmaydi.
async function offerLesson(ctx, categories, target) {
  const open = await service.getOpenSession(ctx.user._id);
  if (open) return beginTest(ctx, categories);

  // Shaxsiy darsi bor yo'nalishda umumiy PDF o'rniga o'sha darslar chiqadi
  const personal = await listLessons(ctx.from.id, categories.map((c) => c.slug));
  // Testi shaxsiy savollardan bo'lsa, umumiy PDF umuman berilmaydi: unda o'rganilmagan mavzular bor
  const shared = !(await hasOwnQuestions(ctx.from.id));
  const withLesson = categories.filter((c) => (shared && hasLesson(c)) || personal.some((l) => l.categorySlug === c.slug));
  if (withLesson.length === 0) return beginTest(ctx, categories);

  if (categories.length > 1) {
    return send(
      ctx.api,
      ctx.chat.id,
      "<b>Testdan oldin darslik</b>\nKerakli yo'nalishni bossangiz, PDF keladi. O'qib chiqqach, testni boshlang.",
      keyboards.lessonsKeyboard(withLesson)
    );
  }
  if (personal.length > 0) return showPersonalLessons(ctx, categories[0].name, personal, target);
  try {
    return await sendLesson(ctx.api, ctx.chat.id, categories[0], {
      caption: lessonCaption(categories[0].name),
      parse_mode: 'HTML',
      reply_markup: keyboards.lessonKeyboard(target),
    });
  } catch (err) {
    logger.error(`Darslik yuborilmadi (${categories[0].slug}):`, err.message);
    return beginTest(ctx, categories);
  }
}

// "Kundalik test"
const handleDaily = async (ctx) =>
  beginTest(ctx, await prepareTest(ctx.user), { dayKey: dailySlot(new Date(), config.timezone).dayKey });

// "Katta test"
async function handleExam(ctx) {
  const { number, nextDayKey } = examCycle(ctx.user.createdAt, new Date(), config.timezone);
  if (number === 0) return send(ctx.api, ctx.chat.id, format.examNotYet(nextDayKey), keyboards.mainMenu);
  return beginTest(ctx, await prepareTest(ctx.user), { examNumber: number, nextDayKey });
}

// "Bilimni tekshirish": yo'nalish tanlash oynasi (ochiq test bo'lsa, faqat davom ettirish)
async function showPractice(ctx) {
  await deliverPendingResults(ctx.api, { user: ctx.user._id });
  const open = await service.getOpenSession(ctx.user._id);
  if (open) return showOpenSession(ctx, open);
  const categories = await getTestableCategories(ctx.from.id);
  if (categories.length === 0) return send(ctx.api, ctx.chat.id, "Hozircha testga tayyor yo'nalish yo'q.", keyboards.mainMenu);
  return send(
    ctx.api,
    ctx.chat.id,
    `<b>Bilimni tekshirish</b>\nTestda ${TEST_SIZE} ta savol bor. Qaysi yo'nalishdan boshlaymiz?`,
    keyboards.practiceKeyboard(categories, ctx.user.selectedCategories.length > 0)
  );
}

// 06:00 dagi xabar (scheduler chaqiradi). info: dailyService.getInviteInfo natijasi
const sendDailyInvite = (api, user, info) =>
  send(api, user.telegramId, format.formatInvite(user, info), keyboards.dailyKeyboard(info));

// Bot ishga tushganda (filtrsiz) yoki /start da (bitta user) yetib bormagan izohlarni yuboradi.
// Bazaga javob qayta yozilmaydi.
async function deliverPendingFeedback(api, filter) {
  for (const session of await service.getPendingFeedback(filter)) {
    if (!session.user) continue;
    try {
      await sendFeedback(api, session.user.telegramId, { ...session, user: session.user._id });
    } catch (err) {
      // Bitta foydalanuvchidagi xato (masalan, bot bloklangan) qolganlarni to'xtatmaydi
      logger.error(`Izoh yuborilmadi (sessiya ${session._id}):`, err.message);
    }
  }
}

// Har bir tugma uchun umumiy tekshiruv: sessiya shu userniki va tugma eskirmaganmi
async function loadFresh(ctx) {
  const session = await service.getSession(ctx.user._id, ctx.match[1]);
  if (!session) return alert(ctx, 'Bu test topilmadi.').then(() => null);
  if (session.status !== SESSION_STATUS.IN_PROGRESS) {
    await alert(ctx, 'Bu test tugagan.');
    return null;
  }
  if (session.isPaused) {
    await alert(ctx, "Test to'xtatilgan. «Davom ettirish» tugmasini bosing.");
    return null;
  }
  const index = Number(ctx.match[2]);
  if (session.currentIndex !== index) {
    await alert(ctx, STALE);
    return null;
  }
  // Javob saqlangan, lekin izoh yetib bormagan: qayta yuboramiz
  if (session.feedbackPending) {
    await ack(ctx, { text: 'Javobingiz saqlangan.' });
    await sendFeedback(ctx.api, ctx.chat.id, session);
    return null;
  }
  if (session.messageId !== ctx.callbackQuery.message?.message_id) {
    await alert(ctx, STALE);
    return null;
  }
  return { session, index };
}

const findTestable = async (ctx) =>
  (await getTestableCategories(ctx.from.id)).find((c) => String(c._id) === ctx.match[1]);

function registerTestHandlers(bot) {
  bot.callbackQuery('daily:start', async (ctx) => {
    await ack(ctx);
    await handleDaily(ctx);
  });

  bot.callbackQuery('exam:start', async (ctx) => {
    await ack(ctx);
    await handleExam(ctx);
  });

  bot.callbackQuery('pr:menu', async (ctx) => {
    await ack(ctx);
    await showPractice(ctx);
  });

  bot.callbackQuery(/^pr:(all|[a-f0-9]{24})$/, async (ctx) => {
    await ack(ctx);
    if (ctx.match[1] === 'all') return offerLesson(ctx, await prepareTest(ctx.user), 'all');
    const category = await findTestable(ctx);
    if (!category) return showPractice(ctx); // yo'nalish yopilgan: yangi ro'yxat
    return offerLesson(ctx, [category], ctx.match[1]);
  });

  // Bir nechta yo'nalish tanlanganda bitta darslikni so'rash
  bot.callbackQuery(/^les:([a-f0-9]{24})$/, async (ctx) => {
    const category = (await getActiveCategories(ctx.from.id)).find((c) => String(c._id) === ctx.match[1]);
    const personal = category ? await listLessons(ctx.from.id, [category.slug]) : [];
    const shared = category && hasLesson(category) && !(await hasOwnQuestions(ctx.from.id));
    if (!shared && personal.length === 0) {
      return alert(ctx, "Bu yo'nalishning darsligi hozir yo'q.");
    }
    await ack(ctx);
    if (personal.length > 0) return showPersonalLessons(ctx, category.name, personal, 'all');
    try {
      return await sendLesson(ctx.api, ctx.chat.id, category, {
        caption: lessonCaption(category.name),
        parse_mode: 'HTML',
        reply_markup: keyboards.lessonKeyboard('all'),
      });
    } catch (err) {
      logger.error(`Darslik yuborilmadi (${category.slug}):`, err.message);
      return send(ctx.api, ctx.chat.id, "Darslik yuborilmadi. Testni boshlashingiz mumkin.", keyboards.lessonKeyboard('all'));
    }
  });

  // Shaxsiy dars fayli. findLesson egasini tekshiradi: boshqa odam bu tugma bilan faylni ololmaydi
  bot.callbackQuery(/^my:([a-f0-9]{24}):(all|[a-f0-9]{24})$/, async (ctx) => {
    const lesson = await findLesson(ctx.from.id, ctx.match[1]);
    if (!lesson?.fileId) return alert(ctx, "Bu dars topilmadi. Yo'nalishni qaytadan tanlang.");
    await ack(ctx);
    const reply_markup = keyboards.lessonKeyboard(ctx.match[2]);
    try {
      return await ctx.api.sendDocument(ctx.chat.id, lesson.fileId, { caption: lesson.title, reply_markup });
    } catch (err) {
      logger.error(`Shaxsiy dars yuborilmadi (${lesson.title}):`, err.message);
      return send(ctx.api, ctx.chat.id, 'Dars yuborilmadi. Testni boshlashingiz mumkin.', reply_markup);
    }
  });

  // Darslik ostidagi "Testni boshlash"
  bot.callbackQuery(/^go:(all|[a-f0-9]{24})$/, async (ctx) => {
    await ack(ctx);
    if (ctx.match[1] === 'all') return handleStartTest(ctx);
    const category = await findTestable(ctx);
    return category ? beginTest(ctx, [category]) : showPractice(ctx);
  });

  bot.callbackQuery(/^t:a:([a-f0-9]{24}):(\d{1,2}):([0-3])$/, async (ctx) => {
    const fresh = await loadFresh(ctx);
    if (!fresh) return;

    const { session, index } = fresh;
    const updated = await service.recordAnswer(ctx.user._id, session._id, index, Number(ctx.match[3]), session.messageId);
    if (!updated) return alert(ctx, 'Bu savolga javob allaqachon yozilgan.');

    // To'g'ri javob: eski savol o'chadi, yangisi avtomatik keladi
    const item = updated.items[index];
    if (item.isCorrect) {
      const next = await service.goNext(ctx.user._id, session._id, index, session.messageId);
      if (next) {
        await ack(ctx, { text: "To'g'ri" });
        await ctx.deleteMessage().catch(() => removeButtons(ctx));
        if (next.status === SESSION_STATUS.COMPLETED) {
          return deliverResult(ctx.api, ctx.chat.id, ctx.user._id, next._id);
        }
        return sendQuestion(ctx.api, ctx.chat.id, next, format.formatCorrectNote(item));
      }
    }

    await ack(ctx, { text: 'Javob saqlandi' });
    await removeButtons(ctx);
    await sendFeedback(ctx.api, ctx.chat.id, updated);
  });

  bot.callbackQuery(/^t:n:([a-f0-9]{24}):(\d{1,2})$/, async (ctx) => {
    // Test tugagan, lekin natija yetib bormagan bo'lsa, qayta ko'rsatamiz
    const existing = await service.getSession(ctx.user._id, ctx.match[1]);
    if (existing?.status === SESSION_STATUS.COMPLETED) {
      if (!existing.resultPending) return alert(ctx, 'Natija allaqachon yuborilgan.');
      await ack(ctx);
      return deliverResult(ctx.api, ctx.chat.id, ctx.user._id, existing._id);
    }

    const fresh = await loadFresh(ctx);
    if (!fresh) return;

    const updated = await service.goNext(ctx.user._id, fresh.session._id, fresh.index, fresh.session.messageId);
    if (!updated) return alert(ctx, STALE);

    await ack(ctx);
    await removeButtons(ctx);
    if (updated.status === SESSION_STATUS.COMPLETED) {
      return deliverResult(ctx.api, ctx.chat.id, ctx.user._id, updated._id);
    }
    return sendQuestion(ctx.api, ctx.chat.id, updated);
  });

  bot.callbackQuery(/^t:p:([a-f0-9]{24}):(\d{1,2})$/, async (ctx) => {
    const fresh = await loadFresh(ctx);
    if (!fresh) return;

    const paused = await service.pauseTest(ctx.user._id, fresh.session._id, fresh.index, fresh.session.messageId);
    if (!paused) return alert(ctx, STALE);

    await ack(ctx, { text: "Test to'xtatildi" });
    await removeButtons(ctx);
    await send(ctx.api, ctx.chat.id, "Test to'xtatildi. Javoblaringiz saqlandi.", keyboards.resumeKeyboard(paused));
  });

  bot.callbackQuery(/^t:r:([a-f0-9]{24})$/, async (ctx) => {
    const session = await service.resumeTest(ctx.user._id, ctx.match[1]);
    if (!session) return alert(ctx, "Bu tugma eskirgan. Savol ko'rinmasa, «Bilimni tekshirish» ni bosing.");

    await ack(ctx);
    await removeButtons(ctx);
    await showCurrent(ctx.api, ctx.chat.id, session);
  });
}

module.exports = {
  registerTestHandlers,
  handleStartTest,
  handleDaily,
  handleExam,
  showPractice,
  sendDailyInvite,
  deliverPendingFeedback,
  deliverPendingResults,
};
