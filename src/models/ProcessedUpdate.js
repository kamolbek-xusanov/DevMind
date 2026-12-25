const mongoose = require('mongoose');

// Telegram bitta update'ni qayta yuborishi mumkin. Ko'rilgan update'lar 2 kun saqlanadi.
const schema = new mongoose.Schema({
  _id: { type: String }, // "botId:updateId"
  createdAt: { type: Date, default: Date.now, expires: 2 * 24 * 3600 },
});

module.exports = mongoose.model('ProcessedUpdate', schema);
