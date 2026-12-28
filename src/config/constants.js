// Loyiha bo'ylab ishlatiladigan o'zgarmas qiymatlar.
// Sehrli raqamlar va matnlarni kodning turli joyiga sochib yubormaslik uchun.

module.exports = Object.freeze({
  // Har bir savolda aynan shuncha variant bo'ladi
  OPTIONS_COUNT: 4,

  // Bitta testdagi savollar soni
  TEST_SIZE: 20,

  // Katta test: har 10 kunda bir marta, 50 tagacha savol. Kunlar foydalanuvchi qo'shilgan kundan sanaladi
  EXAM_SIZE: 50,
  EXAM_EVERY_DAYS: 10,

  SESSION_STATUS: Object.freeze({
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
  }),

  SESSION_TYPE: Object.freeze({
    PRACTICE: 'practice',
    DAILY: 'daily',
    PLACEMENT: 'placement', // boshlang'ich test: daraja hali noma'lum
    EXAM: 'exam', // 10 kunlik katta test
  }),

  // Kundalik test har kuni shu daqiqada boshlanadi (06:00, config.timezone bo'yicha).
  // "Test kuni" ham shu vaqtda almashadi: 05:59 hali kechagi kunga tegishli.
  DAILY_START_MINUTE: 6 * 60,
  // Server 06:00 da o'chiq bo'lsa, xabar shu muddat ichida kechikib yuboriladi (22:00 gacha)
  DAILY_WINDOW_MINUTES: 16 * 60,

  // Haftalik hisobot: yakshanba (0) 20:00, server o'chiq bo'lsa 23:00 gacha kechikib boradi
  WEEKLY_WEEKDAY: 0,
  WEEKLY_START_MINUTE: 20 * 60,
  WEEKLY_WINDOW_MINUTES: 3 * 60,

  // Admin uchun kunlik xulosa: 21:00, server o'chiq bo'lsa 23:59 gacha
  DIGEST_START_MINUTE: 21 * 60,
  DIGEST_WINDOW_MINUTES: 179,

  // Zaif mavzu: kamida 3 ta javob va 60% dan past natija
  WEAK_MIN_ANSWERS: 3,
  WEAK_BELOW: 60,

  // Bilim darajasi shu sondan kam javobda hisoblanmaydi, ko'pi bilan oxirgi 100 javob olinadi
  LEVEL_MIN_ANSWERS: 20,
  LEVEL_MAX_ANSWERS: 100,
  // Yo'nalishdagi daraja oxirgi 30 ta javobdan. 5 tadan kam bo'lsa, umumiy daraja olinadi
  CATEGORY_MIN_ANSWERS: 5,
  CATEGORY_MAX_ANSWERS: 30,

  // Savol qiyinligi: 1 — oson, 2 — o'rta, 3 — qiyin
  DIFFICULTY_LEVELS: Object.freeze([1, 2, 3]),

  QUESTION_STATUS: Object.freeze({
    DRAFT: 'draft', // tayyorlanmoqda, testlarga qo'shilmaydi
    ACTIVE: 'active', // testlarda ishlatiladi
    ARCHIVED: 'archived', // eskirgan, lekin tarix buzilmasligi uchun o'chirilmaydi
  }),

  // slug: faqat kichik lotin harflari, raqamlar va tire. Masalan: "git-github"
  SLUG_REGEX: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
});
