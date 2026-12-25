const mongoose = require('mongoose');

// Kundalik test xabari holati. (user, dayKey) unique: xabar bir kunda ikki marta yuborilmaydi.
//  sending — band qilindi. Jarayon shu paytda o'lsa, xabar ketgan-ketmagani noma'lum,
//            shuning uchun qayta yuborilmaydi (takror xabardan ko'ra xavfsizroq).
//  sent    — Telegram qabul qildi
//  failed  — Telegram aniq rad etdi, qayta uriniladi
//  skipped — yuborish kerak emas (test bajarilgan, bloklangan va h.k.)
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dayKey: { type: String, required: true },
    status: { type: String, enum: ['sending', 'sent', 'failed', 'skipped'], default: 'sending' },
    attempts: { type: Number, default: 1 },
    nextAttemptAt: { type: Date, default: null },
    reason: { type: String, default: '' },
  },
  { timestamps: true }
);

schema.index({ user: 1, dayKey: 1 }, { unique: true });
schema.index({ dayKey: 1, status: 1 });
schema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 3600 }); // 90 kundan keyin o'chadi

module.exports = mongoose.model('DailyDelivery', schema);
