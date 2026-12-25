// Savol, izoh va natijani Telegram HTML formatiga o'tkazadi.
const { escapeHtml } = require('../utils/html');
const { levelOf } = require('../utils/level');
const { formatDate } = require('../utils/time');
const { SESSION_TYPE } = require('../config/constants');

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

function formatResult({ type, total, correct, percent, mistakes }) {
  const kind = type === SESSION_TYPE.DAILY ? 'Kundalik test' : 'Bilimni tekshirish';
  let text =
    `<b>Test tugadi</b>\n${kind}\n\n` +
    `Jami savollar: ${total}\nTo'g'ri: <b>${correct}/${total}</b> (${percent}%)\nXato: ${total - correct}\n` +
    `Shu testdagi daraja: <b>${levelOf(percent)}</b>`;
  if (mistakes.length) {
    text += `\n\n<b>Qayta o'rganish kerak:</b>\n${mistakes.map(([name, n]) => `• ${escapeHtml(name)}: ${n} ta xato`).join('\n')}`;
  } else {
    text += "\n\nXato yo'q. Keyingi testda boshqa savollar chiqadi.";
  }
  return text;
}

const typeName = (type) => (type === SESSION_TYPE.DAILY ? 'Kundalik' : 'Mashq');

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
function formatLevel({ answered, missing, percent, level, categories, weak }) {
  if (answered === 0) return "<b>Bilim darajangiz</b>\n\nHali ma'lumot yo'q. Darajani aniqlash uchun bitta test yeching.";
  let text = '<b>Bilim darajangiz</b>\n\n';
  text += level
    ? `Umumiy daraja: <b>${level}</b> (${percent}%)\nOxirgi ${answered} ta javob bo'yicha. Qiyin savollar ko'proq ball beradi.`
    : `Darajani aniqlash uchun yana ${missing} ta savolga javob bering.`;
  text += `\n\n<b>Yo'nalishlar bo'yicha:</b>\n${categories
    .map((c) => `${escapeHtml(c.name)}: ${c.correct}/${c.answered} (${c.percent}%)`)
    .join('\n')}`;
  if (weak.length) {
    text += `\n\n<b>Ko'proq e'tibor bering:</b>\n${weak
      .map((t) => `• ${escapeHtml(t.category)}: ${escapeHtml(t.topic)} (${t.percent}%)`)
      .join('\n')}`;
  }
  return text;
}

module.exports = {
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
