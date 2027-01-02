// Bot profilini (nom, about, description, buyruqlar, rasm) Telegram'ga yozadi:  npm run bot:setup
// Bir marta, qo'lda ishga tushiriladi. Bot ishga tushganda avtomatik chaqirilmaydi.
const path = require('path');
const { Api, InputFile } = require('grammy');
const config = require('../config/load')();
const logger = require('../utils/logger');
const profile = require('./profile');

async function main() {
  const api = new Api(config.botToken);
  const me = await api.getMe();
  logger.info(`Bot: @${me.username}`);

  const steps = [
    ['Nom', () => api.setMyName(profile.name)],
    ['About', () => api.setMyShortDescription(profile.about)],
    ['Description', () => api.setMyDescription(profile.description)],
    ['Buyruqlar', () => api.setMyCommands(profile.commands)],
    ['Rasm', () => api.setMyProfilePhoto({ type: 'static', photo: new InputFile(path.join(__dirname, '../../assets/avatar.jpg')) })],
    // /admin faqat adminning o'z chatida ko'rinadi (admin avval botga /start bosgan bo'lishi kerak)
    ...config.adminIds.map((id) => [
      `Admin menyusi (${id})`,
      () => api.setMyCommands([...profile.commands, { command: 'admin', description: 'Admin paneli' }, { command: 'avtojavob', description: 'Shaxsiy hisobdagi avto javob' }], { scope: { type: 'chat', chat_id: id } }),
    ]),
  ];
  for (const [name, run] of steps) {
    try {
      await run();
      logger.info(`${name}: tayyor`);
    } catch (err) {
      process.exitCode = 1; // bitta qadam xatosi qolganlarini to'xtatmaydi
      logger.error(`${name}: ${err.message}`);
    }
  }
}

main().catch((err) => {
  logger.error('Xato:', err.message);
  process.exitCode = 1;
});
