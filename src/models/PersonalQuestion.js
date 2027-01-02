const mongoose = require('mongoose');
const Question = require('./Question');

// Shaxsiy savol: faqat egasiga (ownerId, Telegram ID) chiqadi. Alohida kolleksiyada turadi,
// shuning uchun umumiy savollarga va boshqa foydalanuvchilar testiga aralashmaydi.
// Savolning o'z maydonlari va ularning tekshiruvi umumiy savolniki bilan bir xil.
const { difficulty, text, options, correctIndex, explanation, version } = Question.schema.obj;

const schema = new mongoose.Schema(
  {
    ownerId: { type: Number, required: true },
    categorySlug: { type: String, required: true },
    topicName: { type: String, required: true, trim: true }, // darsning nomi (PersonalLesson.title)
    key: { type: String, required: true, trim: true, maxlength: 80 },
    difficulty,
    text,
    options,
    correctIndex,
    explanation,
    version,
  },
  { timestamps: true }
);

schema.index({ ownerId: 1, key: 1 }, { unique: true });
schema.index({ ownerId: 1, categorySlug: 1 });

module.exports = mongoose.model('PersonalQuestion', schema);
