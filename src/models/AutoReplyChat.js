const mongoose = require('mongoose');

// Har bir suhbat uchun faqat vaqtlar. Xabar matni hech qayerda saqlanmaydi.
const schema = new mongoose.Schema({
  _id: String, // "egasi:chat"
  ownerAt: Date, // egasi shu chatda oxirgi marta o'zi yozgan vaqt
  repliedAt: Date, // oxirgi avto javob
  updatedAt: { type: Date, required: true },
});

schema.index({ updatedAt: 1 }, { expireAfterSeconds: 30 * 24 * 3600 }); // eski suhbatlar o'zi o'chadi

module.exports = mongoose.model('AutoReplyChat', schema);
