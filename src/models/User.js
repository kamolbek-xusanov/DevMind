const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    // unique: true -> MongoDB bir xil ID ni ikki marta yozishga yo'l qo'ymaydi
    // (va bu avtomatik indeks yaratadi, qidiruv tez bo'ladi)
    telegramId: { type: Number, required: true, unique: true },

    firstName: { type: String, default: '', trim: true },
    lastName: { type: String, default: '', trim: true },
    username: { type: String, default: '', trim: true },
    languageCode: { type: String, default: '' },

    lastActiveAt: { type: Date, default: Date.now },

    // Kundalik test xabari. Eski hujjatlarda bu maydon yo'q, u "yoqilgan" deb qabul qilinadi
    dailyEnabled: { type: Boolean, default: true },
    // Yakshanba kungi haftalik hisobot (eski hujjatlarda yo'q: "yoqilgan")
    weeklyEnabled: { type: Boolean, default: true },
    // Foydalanuvchi botni bloklagan bo'lsa, unga xabar yuborilmaydi
    isBlocked: { type: Boolean, default: false },

    // Tanlangan yo'nalishlar
    selectedCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],

    // Oxirgi ochilgan tanlash oynasining xabar ID si
    categoryPicker: {
      messageId: { type: Number, default: null },
    },

    // 'ready' — test boshlashga tayyor (test mexanizmi keyingi bosqichda)
    testState: { type: String, enum: ['idle', 'ready'], default: 'idle' },
  },
  {
    // createdAt va updatedAt ni Mongoose o'zi yuritadi
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
