// Rejali hisobotlarni Telegram'ga yuborish (jobs.js va admin paneli chaqiradi)
const format = require('../formatter');
const keyboards = require('../keyboards');

const sendWeeklyReport = (api, user, report) =>
  api.sendMessage(user.telegramId, format.formatWeekly(user, report), {
    parse_mode: 'HTML',
    reply_markup: keyboards.levelKeyboard(),
  });

const sendDigest = (api, user, digest, timezone) =>
  api.sendMessage(user.telegramId, format.formatDigest(digest, timezone), {
    parse_mode: 'HTML',
    reply_markup: keyboards.digestKeyboard(),
  });

module.exports = { sendWeeklyReport, sendDigest };
