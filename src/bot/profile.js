// Botning Telegram'dagi ko'rinishi. Chegaralar: nom 64, about 120, description 512 belgi.
module.exports = {
  name: 'DevMind',
  about: 'Dasturchilar uchun kundalik bilim testi. Har javobga izoh, zaif mavzular va daraja.',
  description:
    'DevMind dasturlash bilimingizni muntazam tekshiradi va mustahkamlaydi.\n\n' +
    'Har kuni soat 06:00 da 20 ta savol keladi. Har javobdan keyin nima uchun to\'g\'ri yoki noto\'g\'ri ekani tushuntiriladi. ' +
    'Bot natijalaringizni saqlaydi, darajangizni hisoblaydi va qaysi mavzuni takrorlash kerakligini ko\'rsatadi.\n\n' +
    "Yo'nalishlar: JavaScript, TypeScript, Node.js, React, SQL, Git va boshqalar.\n\n" +
    'Boshlash uchun «Start» tugmasini bosing.',
  commands: [
    { command: 'daily', description: 'Kundalik test' },
    { command: 'test', description: 'Bilimni tekshirish' },
    { command: 'exam', description: 'Katta test (har 10 kunda)' },
    { command: 'results', description: 'Mening natijalarim' },
    { command: 'level', description: 'Mening bilim darajam' },
    { command: 'settings', description: 'Sozlamalar' },
    { command: 'menu', description: 'Asosiy menyu' },
    { command: 'help', description: 'Yordam' },
  ],
};
