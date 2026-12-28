// Savol, izoh va natijani Telegram HTML formatiga o'tkazadi.
const { escapeHtml } = require('../utils/html');
const { formatDate, formatDateTime, formatDayKey } = require('../utils/time');
const { SESSION_TYPE, TEST_SIZE, EXAM_SIZE, EXAM_EVERY_DAYS } = require('../config/constants');

const LETTERS = ['A', 'B', 'C', 'D'];
const LIMIT = 4096; // Telegram bitta xabar chegarasi

// ```js ... ``` -> <pre>, `kod` -> <code>. Qolgan hamma narsa escape qilinadi.
function rich(text) {
  return String(text)
    .split(/```[\w-]*\n?([\s\S]*?)```/)
    .map((part, i) =>
      i % 2
        ? `<pre>${escapeHtml(part.replace(/\n$/, ''))}</pre>`
        : escapeHtml(part).replace(/`([^`\n]+)`/g, '<code>$1</code>')
    )
    .join('');
}

// Telegram chegarani teglarsiz matn bo'yicha hisoblaydi
const visibleLength = (html) => html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt);/g, '_').length;

// Bloklarni teg o'rtasidan kesmasdan, chegaraga sig'adigan xabarlarga yig'adi
function joinBlocks(blocks, limit = LIMIT) {
  const messages = [];
  for (const block of blocks) {
    const last = messages[messages.length - 1];
    if (last !== undefined && visibleLength(`${last}\n\n${block}`) <= limit) {
      messages[messages.length - 1] = `${last}\n\n${block}`;
    } else {
      messages.push(block);
    }
  }
  return messages;
}

const header = (session) => {
  const item = session.items[session.currentIndex];
  return `<b>Savol ${session.currentIndex + 1}/${session.items.length}</b> · ${escapeHtml(item.categoryName)}`;
};

// MUHIM: joriy savolning correctIndex va explanation qiymatlari bu yerda ishlatilmaydi
function formatQuestion(session, note) {
  const item = session.items[session.currentIndex];
  const options = item.options.map((o, i) => `<b>${LETTERS[i]})</b> ${rich(o)}`).join('\n');
  const question = `${header(session)}\n\n${rich(item.text)}\n\n${options}`;
  return note ? `${note}\n\n———\n\n${question}` : question;
}

const formatCorrectNote = (item) => `✅ <b>To'g'ri!</b>\n${rich(item.explanation.whyCorrect)}`;

// Javobdan keyingi izoh. Massiv qaytaradi (sendFeedback shuni kutadi).
function formatFeedback(session) {
  const item = session.items[session.currentIndex];
  if (item.isCorrect) return [formatCorrectNote(item)];

  const { correctIndex, selectedIndex } = item;
  const why = item.explanation.whyWrong.find((w) => w.optionIndex === selectedIndex);
  return joinBlocks([
    `❌ <b>Noto'g'ri</b>\nSiz tanladingiz: <b>${LETTERS[selectedIndex]})</b> ${rich(item.options[selectedIndex])}\n${rich(why.reason)}`,
    `<b>To'g'ri javob: ${LETTERS[correctIndex]})</b> ${rich(item.options[correctIndex])}\n${rich(item.explanation.whyCorrect)}`,
    `<b>Eslab qoling:</b> ${rich(item.explanation.rule)}`,
  ]);
}

const PLACEMENT_NOTE =
  `<b>Avval bilimingizni aniqlaymiz</b>\n${TEST_SIZE} ta savol: osondan qiyinga. ` +
  "Bilmaganingizda taxmin qilmang, aks holda daraja noto'g'ri chiqadi. Keyingi testlar shu natijaga moslanadi.";

const examNote = (total) =>
  `<b>Katta test</b>\n${total} ta savol. Avval oldin xato qilgan savollaringiz, keyin yangilari olinadi. ` +
  'Charchasangiz, «Pauza» ni bosing va keyin davom eting.';

const examNotYet = (nextDayKey) =>
  `<b>Katta test</b>\nHar ${EXAM_EVERY_DAYS} kunda ${EXAM_SIZE} tagacha savolli katta test ochiladi. ` +
  `Birinchisi: <b>${formatDayKey(nextDayKey)}</b>, soat 06:00.`;

const examDone = ({ examNumber, correct, total, percent }, nextDayKey) =>
  `${examNumber}-katta testni bajardingiz: <b>${correct}/${total}</b> (${percent}%).\n` +
  `Keyingisi <b>${formatDayKey(nextDayKey)}</b> kuni soat 06:00 da ochiladi.`;

const KINDS = {
  [SESSION_TYPE.EXAM]: 'Katta test',
  [SESSION_TYPE.DAILY]: 'Kundalik test',
  [SESSION_TYPE.PLACEMENT]: "Boshlang'ich test",
};

const categoryLevels = (categories) =>
  categories
    .map((c) => `${escapeHtml(c.name)}: ${c.level ? `<b>${c.level}</b>, ` : ''}${c.correct}/${c.answered} to'g'ri`)
    .join('\n');

// level: statsService.getLevel natijasi (shu testdan keyingi umumiy daraja)
// previous: oldingi katta test natijasi (faqat katta testda, bo'lsa)
function formatResult({ type, total, correct, percent, mistakes }, level, previous) {
  const kind = KINDS[type] || 'Bilimni tekshirish';
  let text =
    `<b>Test tugadi</b>\n${kind}\n\n` +
    `Jami savollar: ${total}\nTo'g'ri: <b>${correct}/${total}</b> (${percent}%)\nXato: ${total - correct}\n` +
    `Bilim darajangiz: <b>${level.level}</b> (${level.score}/100)`;
  if (previous) text += `\nOldingi katta test: ${previous.correct}/${previous.total} (${previous.percent}%)`;
  if (type === SESSION_TYPE.PLACEMENT) {
    text += `\n\n<b>Yo'nalishlar:</b>\n${categoryLevels(level.categories)}\n\nEndi savollar shu darajaga qarab tanlanadi. Darajangiz o'zgarsa, savollar ham o'zgaradi.`;
  }
  if (mistakes.length) {
    text += `\n\n<b>Qayta o'rganish kerak:</b>\n${mistakes.map(([name, n]) => `• ${escapeHtml(name)}: ${n} ta xato`).join('\n')}`;
  } else {
    text += "\n\nXato yo'q.";
  }
  return text;
}

const TYPE_NAMES = { [SESSION_TYPE.EXAM]: 'Katta test', [SESSION_TYPE.DAILY]: 'Kundalik', [SESSION_TYPE.PLACEMENT]: "Boshlang'ich" };
const typeName = (type) => TYPE_NAMES[type] || 'Mashq';

// "Mening natijalarim"
function formatResults(user, stats, daily, timezone) {
  const username = user.username ? ` (@${escapeHtml(user.username)})` : '';
  let text =
    `<b>Natijalaringiz</b>\n${escapeHtml(user.firstName || 'Foydalanuvchi')}${username}\n` +
    `Ro'yxatdan o'tgan sana: ${formatDate(user.createdAt, timezone)}\n` +
    `Bugungi kundalik test: ${daily}\n\n` +
    `Boshlangan testlar: ${stats.started}\nTugagan testlar: ${stats.completed}\n` +
    `Javoblar: ${stats.answered}\nTo'g'ri: ${stats.correct} (${stats.percent}%)\nNoto'g'ri: ${stats.wrong}`;
  if (stats.recent.length) {
    const rows = stats.recent.map(
      (r) => `${formatDate(r.completedAt, timezone)} · ${typeName(r.type)} · ${r.correct}/${r.total} (${r.percent}%)`
    );
    text += `\n\n<b>Oxirgi testlar:</b>\n${rows.join('\n')}`;
  } else {
    text += '\n\nHali tugatilgan test yo\'q. «Kundalik test» yoki «Bilimni tekshirish» dan boshlang.';
  }
  return text;
}

// "Oxirgi xatolarim": savol, to'g'ri javob va sababi
function formatMistakes(items) {
  if (items.length === 0) return ["Xatolar yo'q."];
  return joinBlocks([
    '<b>Oxirgi xatolaringiz</b>',
    ...items.map(
      (item) =>
        `<b>${escapeHtml(item.categoryName)}: ${escapeHtml(item.topicName)}</b>\n${rich(item.text)}\n\n` +
        `Sizning javobingiz: ${rich(item.options[item.selectedIndex])}\n` +
        `To'g'ri javob: ${rich(item.options[item.correctIndex])}\n${rich(item.explanation.whyCorrect)}`
    ),
  ]);
}

// "Mening bilim darajam"
function formatLevel({ answered, missing, score, level, categories, weak }) {
  if (answered === 0) return "<b>Bilim darajangiz</b>\n\nHali ma'lumot yo'q. Darajani aniqlash uchun bitta test yeching.";
  let text = '<b>Bilim darajangiz</b>\n\n';
  text += level
    ? `Umumiy daraja: <b>${level}</b> (${score}/100)\nBall oxirgi javoblardan hisoblanadi. Qiyin savollar ko'proq ball beradi. Testdagi savollar shu darajaga moslanadi.`
    : `Darajani aniqlash uchun yana ${missing} ta savolga javob bering.`;
  text += `\n\n<b>Yo'nalishlar bo'yicha:</b>\n${categoryLevels(categories)}`;
  if (weak.length) {
    text += `\n\n<b>Ko'proq e'tibor bering:</b>\n${weak
      .map((t) => `• ${escapeHtml(t.category)}: ${escapeHtml(t.topic)} (${t.percent}%)`)
      .join('\n')}`;
  }
  return text;
}

const signed = (n) => (n > 0 ? `+${n}` : String(n));

// Yakshanba kungi hisobot. report: weeklyService.getWeeklyReport natijasi
function formatWeekly(user, { from, to, answered, correct, percent, completed, dailyDays, previous, weak }) {
  let text =
    `<b>Haftalik hisobot</b>\n${escapeHtml(user.firstName || "Do'stim")}, ${formatDayKey(from)} - ${formatDayKey(to)}\n\n` +
    `Tugatilgan testlar: ${completed}\nKundalik testlar: ${dailyDays}/7 kun\n` +
    `Javoblar: ${answered}, to'g'ri: <b>${correct}</b> (${percent}%)`;
  if (answered === 0) return `${text}\n\nBu hafta javob bo'lmagan.`;
  if (previous) text += `\nO'tgan haftaga nisbatan aniqlik: <b>${signed(percent - previous.percent)}%</b> (${previous.percent}% edi)`;
  if (weak.length) {
    text += `\n\n<b>Kelasi hafta shularni takrorlang:</b>\n${weak
      .map((t) => `• ${escapeHtml(t.category)}: ${escapeHtml(t.topic)} (${t.percent}%)`)
      .join('\n')}`;
  }
  return text;
}

// Adminga har kuni 21:00 da boradigan xulosa. digest: digestService.getDigest natijasi
function formatDigest({ at, newUsers, activeUsers, completed, daily, attention }, timezone) {
  return (
    `<b>Kunlik xulosa</b>\n${formatDateTime(at, timezone)}, oxirgi 24 soat\n\n` +
    `Yangi foydalanuvchilar: ${newUsers}\nFaol foydalanuvchilar: ${activeUsers}\nTugatilgan testlar: ${completed}\n` +
    `Kundalik xabar: ${daily.sent} ta yuborildi, xato ${daily.failed}, noaniq ${daily.unknown}\n\n` +
    (attention.length
      ? `<b>E'tibor kerak:</b>\n${attention.map((line) => `• ${escapeHtml(line)}`).join('\n')}`
      : "Hammasi joyida, shoshilinch ish yo'q.")
  );
}

// 06:00 dagi xabar. Har kuni boshqa jumla: bir xil matn tez ko'nikma bo'lib, o'qilmay qoladi.
const INVITES = [
  "Kunni 20 ta savol bilan boshlang. O'rtacha 10 daqiqa ketadi.",
  'Kecha bilganingiz bugun ham esingizdami? Tekshirib ko\'ring.',
  'Har kuni bitta test: bir oyda 600 ta savol.',
  "Bugun qaysi mavzuda xato qilasiz? Bilishning yo'li bitta.",
  "Ish boshlanishidan oldin bilimingizni sinab oling.",
  'Bugungi savollar darajangizga qarab tanlanadi.',
  "Bitta testni o'tkazib yubormaslik osonroq, ertaga ikkitasini yechishdan ko'ra.",
];

/**
 * @param {{ open: boolean, needsCategories: boolean, dayKey: string, exam: null | number, dailyDone?: boolean, yesterday: null | {correct, total} }} info
 */
function formatInvite(user, { open, needsCategories, dayKey, exam, dailyDone, yesterday }) {
  const name = escapeHtml(user.firstName || "do'st");
  const title = `<b>Xayrli tong, ${name}! Bugungi test esdan chiqmasin.</b>`;
  if (open) return `${title}\n\nSizda tugallanmagan test bor. Avval uni yakunlang, keyin bugungi ${exam ? 'kundalik va katta test' : 'test'} ochiladi.`;
  if (needsCategories) return `${title}\n\nTest boshlanishi uchun yo'nalish tanlang. Tugmani bosing.`;
  const examLine = exam
    ? `\n\n<b>Bugun ${exam}-katta test ham ochildi.</b> U ${EXAM_EVERY_DAYS} kun ochiq turadi, shoshilmasangiz ham bo'ladi.`
    : '';
  if (dailyDone) return `<b>Xayrli tong, ${name}!</b>${examLine}`;
  const day = Math.floor(Date.parse(dayKey) / 86400000);
  const last = yesterday ? `\nKechagi natijangiz: <b>${yesterday.correct}/${yesterday.total}</b>.` : '';
  return `${title}\n\n${INVITES[day % INVITES.length]}${last}${examLine}`;
}

module.exports = {
  PLACEMENT_NOTE,
  examNote,
  examNotYet,
  examDone,
  formatInvite,
  formatWeekly,
  formatDigest,
  LETTERS,
  rich,
  visibleLength,
  joinBlocks,
  formatQuestion,
  formatCorrectNote,
  formatFeedback,
  formatResult,
  formatResults,
  formatMistakes,
  formatLevel,
};
