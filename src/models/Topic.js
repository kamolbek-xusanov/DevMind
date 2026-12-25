const mongoose = require('mongoose');
const { SLUG_REGEX } = require('../config/constants');
const Category = require('./Category');

const topicSchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Mavzu yo\'nalishga bog\'langan bo\'lishi kerak'],
    },
    name: {
      type: String,
      required: [true, 'Mavzu nomi majburiy'],
      trim: true,
      minlength: [2, 'Mavzu nomi kamida 2 ta belgidan iborat bo\'lishi kerak'],
      maxlength: [80, 'Mavzu nomi 80 belgidan oshmasligi kerak'],
    },
    slug: {
      type: String,
      required: [true, 'Slug majburiy'],
      trim: true,
      lowercase: true,
      maxlength: [80, 'Slug 80 belgidan oshmasligi kerak'],
      match: [SLUG_REGEX, 'Slug faqat kichik lotin harflari, raqamlar va tiredan iborat bo\'lishi kerak'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Tavsif 300 belgidan oshmasligi kerak'],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Slug va nom bir yo'nalish ichida takrorlanmasin (turli yo'nalishlarda bir xil bo'lishi mumkin)
topicSchema.index({ category: 1, slug: 1 }, { unique: true });
topicSchema.index({ category: 1, name: 1 }, { unique: true });
// "Shu yo'nalishning faol mavzulari" so'rovi uchun
topicSchema.index({ category: 1, isActive: 1 });

// Yo'nalish haqiqatan mavjudligini tekshiramiz (yangi yoki o'zgargan bo'lsa)
topicSchema.pre('validate', async function () {
  if (!this.category) return;
  if (!this.isNew && !this.isModified('category')) return;

  const exists = await Category.exists({ _id: this.category });
  if (!exists) {
    this.invalidate('category', 'Ko\'rsatilgan yo\'nalish bazada topilmadi');
  }
});

module.exports = mongoose.model('Topic', topicSchema);
