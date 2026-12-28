const mongoose = require('mongoose');
const { SESSION_STATUS, SESSION_TYPE, DIFFICULTY_LEVELS } = require('../config/constants');

// Testdagi bitta savol. Savolning NUSXASI saqlanadi: test davomida savol tahrirlansa
// yoki arxivlansa ham, boshlangan test o'zgarmaydi.
const itemSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    questionVersion: { type: Number, required: true },
    categoryName: { type: String, required: true },
    topicName: { type: String, required: true },
    difficulty: { type: Number, enum: DIFFICULTY_LEVELS }, // eski sessiyalarda bo'lmaydi
    text: { type: String, required: true },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true },
    explanation: { type: mongoose.Schema.Types.Mixed, required: true },

    selectedIndex: { type: Number, default: null },
    isCorrect: { type: Boolean, default: null },
    answeredAt: { type: Date, default: null },
  },
  { _id: false }
);

const testSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: Object.values(SESSION_STATUS), default: SESSION_STATUS.IN_PROGRESS },
    // Eski sessiyalarda type yo'q, ular "practice" hisoblanadi
    type: { type: String, enum: Object.values(SESSION_TYPE), default: SESSION_TYPE.PRACTICE },
    // Faqat kundalik testda: qaysi kunning testi, "YYYY-MM-DD"
    dayKey: { type: String },
    // Faqat katta testda: foydalanuvchining nechanchi katta testi (1, 2, 3...)
    examNumber: { type: Number },
    isPaused: { type: Boolean, default: false },
    currentIndex: { type: Number, default: 0 },
    items: { type: [itemSchema], required: true },

    // Tugmalari hozir amal qiladigan yagona xabar
    messageId: { type: Number, default: null },

    // true: javob saqlangan, lekin izoh foydalanuvchiga hali yetib bormagan
    feedbackPending: { type: Boolean, default: false },

    completedAt: { type: Date, default: null },

    // true: test tugagan, lekin natija hali yetkazilmagan
    resultPending: { type: Boolean, default: false },
    // Natijani hozir kimdir yuborayotgan bo'lsa, shu vaqtgacha boshqasi yubormaydi
    resultLockUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

// Bitta foydalanuvchida faqat bitta tugallanmagan test bo'lishi mumkin
testSessionSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { status: SESSION_STATUS.IN_PROGRESS } }
);
// Bitta foydalanuvchiga bir kunda bitta kundalik test
testSessionSchema.index(
  { user: 1, dayKey: 1 },
  { unique: true, partialFilterExpression: { dayKey: { $type: 'string' } } }
);
// Har bir katta test bir marta yechiladi
testSessionSchema.index(
  { user: 1, examNumber: 1 },
  { unique: true, partialFilterExpression: { examNumber: { $type: 'number' } } }
);
// Foydalanuvchi tarixi (qaysi savollar ishlatilganini topish uchun)
testSessionSchema.index({ user: 1, createdAt: -1 });
// Bot ishga tushganda yuborilmagan izohlarni topish uchun
testSessionSchema.index({ status: 1, feedbackPending: 1 });
testSessionSchema.index({ status: 1, resultPending: 1 });

module.exports = mongoose.model('TestSession', testSessionSchema);
