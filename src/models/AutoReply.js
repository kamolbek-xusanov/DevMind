const mongoose = require('mongoose');

// Admin o'z Telegram hisobiga botni ulaganda ishlaydigan avto javob sozlamasi.
// connectionId: Telegram bergan ulanish raqami, javob shu orqali egasi nomidan boradi.
const schema = new mongoose.Schema(
  {
    ownerId: { type: Number, required: true, unique: true },
    enabled: { type: Boolean, default: true },
    text: { type: String, default: '' }, // bo'sh bo'lsa, tayyor matn ishlatiladi
    connectionId: { type: String, default: '' }, // bo'sh: hisob ulanmagan
    canReply: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AutoReply', schema);
