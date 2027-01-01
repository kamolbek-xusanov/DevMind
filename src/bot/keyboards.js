const { Keyboard, InlineKeyboard } = require('grammy');

// Tugma matnlari bir joyda: handlerlar aynan shu matn bo'yicha ishlaydi
const MENU = Object.freeze({
  DAILY: 'Kundalik test',
  PRACTICE: 'Bilimni tekshirish',
  EXAM: 'Katta test',
  RESULTS: 'Mening natijalarim',
  LEVEL: 'Mening bilim darajam',
  SETTINGS: 'Sozlamalar',
  HELP: 'Yordam',
});

// Oldingi versiya menyusi. Foydalanuvchi telefonida eski klaviatura ochiq qolgan bo'lishi mumkin,
// shuning uchun bu matnlar ham ishlayveradi.
const OLD_MENU = Object.freeze({
  TEST: '📝 Testni boshlash',
  CATEGORIES: "📚 Yo'nalishlar",
  STATS: '📊 Mening statistikam',
  MISTAKES: '❌ Xatolarim',
  ABOUT: 'ℹ️ Bot haqida',
});

const mainMenu = new Keyboard()
  .text(MENU.DAILY).text(MENU.PRACTICE).row()
  .text(MENU.EXAM).text(MENU.LEVEL).row()
  .text(MENU.RESULTS).text(MENU.SETTINGS).row()
  .text(MENU.HELP)
  .resized(); // .persistent() yo'q: foydalanuvchi menyuni yashirib, qayta ochishi mumkin

const HOME = ['Asosiy menyu', 'nav:home'];

// Ro'yxatni ikki ustunli tugmalarga joylaydi
function grid(keyboard, buttons) {
  buttons.forEach(([text, data], i) => {
    keyboard.text(text, data);
    if (i % 2 === 1 || i === buttons.length - 1) keyboard.row();
  });
  return keyboard;
}

// Yo'nalishlar ro'yxati: tanlanganlar ✅ bilan belgilanadi
function categoryKeyboard(categories, selectedIds) {
  const selected = new Set(selectedIds.map(String));
  const buttons = categories.map((c) => [`${selected.has(String(c._id)) ? '✅ ' : ''}${c.name}`, `cat:toggle:${c._id}`]);
  return grid(new InlineKeyboard(), buttons).text('Tayyor, testni boshlash', 'pr:all').row().text(...HOME);
}

// "Bilimni tekshirish": tanlangan yo'nalishlar bo'yicha yoki bitta yo'nalishdan
function practiceKeyboard(categories, hasSelection) {
  const keyboard = new InlineKeyboard();
  if (hasSelection) keyboard.text("Tanlangan yo'nalishlarim", 'pr:all').row();
  return grid(keyboard, categories.map((c) => [c.name, `pr:${c._id}`])).text(...HOME);
}

// PDF darslik ostidagi tugma. target: 'all' (tanlangan yo'nalishlar) yoki bitta yo'nalish _id si
const lessonKeyboard = (target) => new InlineKeyboard().text('Testni boshlash', `go:${target}`);

// Bir nechta yo'nalish tanlangan: har birining darsligi alohida tugmada
const lessonsKeyboard = (categories) =>
  grid(new InlineKeyboard(), categories.map((c) => [c.name, `les:${c._id}`])).text('Testni boshlash', 'go:all');

// Shaxsiy darslar: har biri alohida qatorda. Havola (Gamma) brauzerda ochiladi, fayl chatga keladi
function personalLessonsKeyboard(lessons, target) {
  const keyboard = new InlineKeyboard();
  for (const l of lessons) {
    if (l.url) keyboard.url(l.title, l.url).row();
    else keyboard.text(l.title, `my:${l._id}:${target}`).row();
  }
  return keyboard.text('Testni boshlash', `go:${target}`);
}

const settingsKeyboard = ({ daily, weekly }) =>
  new InlineKeyboard()
    .text("Yo'nalishlarni tanlash", 'set:cats').row()
    .text(daily ? "Kundalik xabarni o'chirish" : 'Kundalik xabarni yoqish', `set:daily:${daily ? 0 : 1}`).row()
    .text(weekly ? "Haftalik hisobotni o'chirish" : 'Haftalik hisobotni yoqish', `set:weekly:${weekly ? 0 : 1}`).row()
    .text(...HOME);

const resultsKeyboard = (hasMistakes) => {
  const keyboard = new InlineKeyboard();
  if (hasMistakes) keyboard.text('Oxirgi xatolarim', 'res:mistakes').row();
  return keyboard.text(...HOME);
};

const levelKeyboard = () => new InlineKeyboard().text('Bilimni tekshirish', 'pr:menu').row().text(...HOME);

// 06:00 dagi xabar tugmasi. Tugallanmagan test bo'lsa, avval u davom ettiriladi.
const dailyKeyboard = ({ open, needsCategories, exam, dailyDone }) => {
  if (open) return new InlineKeyboard().text('Davom ettirish', 'daily:start');
  if (needsCategories) return new InlineKeyboard().text("Yo'nalish tanlash", 'daily:start');
  const keyboard = new InlineKeyboard();
  if (!dailyDone) keyboard.text('Kundalik testni boshlash', 'daily:start').row();
  if (exam) keyboard.text('Katta testni boshlash', 'exam:start').row();
  return keyboard;
};

const ADMIN_VIEWS = [
  ['Foydalanuvchilar', 'users'],
  ['Savollar', 'questions'],
  ["Yo'nalishlar", 'categories'],
  ['Testlar', 'tests'],
  ['Tizim holati', 'system'],
  ['Kunlik xulosa', 'digest'],
];

const adminKeyboard = () =>
  grid(new InlineKeyboard(), ADMIN_VIEWS.map(([text, view]) => [text, `ad:v:${view}`]))
    .text("06:00 xabarini o'zimga yuborish", 'ad:invite').row()
    .text("Haftalik hisobotni o'zimga yuborish", 'ad:weekly');

const digestKeyboard = () => new InlineKeyboard().text('Admin paneli', 'ad:v:home');

const adminBackKeyboard = (view) => new InlineKeyboard().text('Yangilash', `ad:v:${view}`).text('Orqaga', 'ad:v:home');

const adminCategoriesKeyboard = (categories) =>
  grid(
    new InlineKeyboard(),
    categories.map((c) => [`${c.isActive ? 'Yopish' : 'Ochish'}: ${c.name}`, `ad:c:${c._id}:${c.isActive ? 0 : 1}`])
  ).text('Orqaga', 'ad:v:home');

// Test tugmalari. callback_data ichida to'g'ri javob YO'Q (faqat sessiya, savol raqami, tanlov).
const testData = (action, s) => `t:${action}:${s._id}:${s.currentIndex}`;

function answerKeyboard(session) {
  const keyboard = new InlineKeyboard();
  ['A', 'B', 'C', 'D'].forEach((letter, i) => keyboard.text(letter, `${testData('a', session)}:${i}`));
  return keyboard.row().text('Pauza', testData('p', session));
}

function nextKeyboard(session) {
  const isLast = session.currentIndex === session.items.length - 1;
  return new InlineKeyboard()
    .text(isLast ? "Natijani ko'rish" : 'Keyingi savol', testData('n', session))
    .row()
    .text('Pauza', testData('p', session));
}

const resumeKeyboard = (session) => new InlineKeyboard().text('Davom ettirish', `t:r:${session._id}`);

module.exports = {
  MENU,
  OLD_MENU,
  mainMenu,
  categoryKeyboard,
  practiceKeyboard,
  lessonKeyboard,
  lessonsKeyboard,
  personalLessonsKeyboard,
  settingsKeyboard,
  resultsKeyboard,
  levelKeyboard,
  dailyKeyboard,
  adminKeyboard,
  digestKeyboard,
  adminBackKeyboard,
  adminCategoriesKeyboard,
  answerKeyboard,
  nextKeyboard,
  resumeKeyboard,
};
