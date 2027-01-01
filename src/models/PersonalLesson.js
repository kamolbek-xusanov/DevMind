const mongoose = require('mongoose');

// Shaxsiy darslik: faqat egasiga (ownerId, Telegram ID) ko'rinadi.
// Faylning o'zi bu yerda ham, GitHub'da ham saqlanmaydi: Telegram bergan fileId yetarli.
const schema = new mongoose.Schema(
  {
    ownerId: { type: Number, required: true },
    categorySlug: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    // Havola (masalan, Gamma) yoki fayl. Fayl botga uzatilganda nomi fileKey bilan solishtirilib, fileId yoziladi
    fileKey: { type: String, default: '' },
    fileId: { type: String, default: '' },
    url: { type: String, default: '' },
    // Fayl mazmunining hash'i: o'zgarmagan faylni qayta uzatish shart emas
    hash: { type: String, default: '' },
  },
  { timestamps: true }
);

schema.index({ ownerId: 1, categorySlug: 1, title: 1 }, { unique: true });

module.exports = mongoose.model('PersonalLesson', schema);
