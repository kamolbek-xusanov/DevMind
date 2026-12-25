const mongoose = require('mongoose');
const { SLUG_REGEX } = require('../config/constants');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Yo\'nalish nomi majburiy'],
      trim: true,
      minlength: [2, 'Yo\'nalish nomi kamida 2 ta belgidan iborat bo\'lishi kerak'],
      maxlength: [60, 'Yo\'nalish nomi 60 belgidan oshmasligi kerak'],
      unique: true,
    },
    // slug — nomning "mashina uchun" varianti: URL, tugma ma'lumoti va seed uchun qulay
    slug: {
      type: String,
      required: [true, 'Slug majburiy'],
      trim: true,
      lowercase: true,
      maxlength: [60, 'Slug 60 belgidan oshmasligi kerak'],
      match: [SLUG_REGEX, 'Slug faqat kichik lotin harflari, raqamlar va tiredan iborat bo\'lishi kerak'],
      unique: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Tavsif 300 belgidan oshmasligi kerak'],
    },
    // false bo'lsa, yo'nalish foydalanuvchilarga ko'rsatilmaydi (masalan, savollari hali yo'q)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
