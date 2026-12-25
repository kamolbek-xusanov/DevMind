const mongoose = require('mongoose');
const {
  OPTIONS_COUNT,
  DIFFICULTY_LEVELS,
  QUESTION_STATUS,
} = require('../config/constants');
const Topic = require('./Topic');

const WRONG_REASONS_COUNT = OPTIONS_COUNT - 1; // to'g'ri javobdan tashqari barcha variantlar
const isInt = (n) => Number.isInteger(n);

// Noto'g'ri variant uchun sabab: "qaysi variant" + "nega noto'g'ri".
// _id: false — bu kichik hujjatlarga alohida ID kerak emas.
const whyWrongSchema = new mongoose.Schema(
  {
    optionIndex: {
      type: Number,
      required: [true, 'Variant indeksi majburiy'],
      min: [0, 'Variant indeksi 0 dan kichik bo\'lmasligi kerak'],
      max: [OPTIONS_COUNT - 1, `Variant indeksi ${OPTIONS_COUNT - 1} dan katta bo'lmasligi kerak`],
      validate: { validator: isInt, message: 'Variant indeksi butun son bo\'lishi kerak' },
    },
    reason: {
      type: String,
      required: [true, 'Noto\'g\'ri variant sababi majburiy'],
      trim: true,
      minlength: [5, 'Sabab juda qisqa'],
      maxlength: [600, 'Sabab 600 belgidan oshmasligi kerak'],
    },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Yo\'nalish majburiy'],
    },
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: [true, 'Mavzu majburiy'],
    },
    difficulty: {
      type: Number,
      required: [true, 'Qiyinlik darajasi majburiy'],
      enum: { values: DIFFICULTY_LEVELS, message: 'Qiyinlik darajasi faqat 1, 2 yoki 3 bo\'lishi mumkin' },
    },

    // Kod bo'lsa, ```js ... ``` ichida yoziladi; kichik kod bo'laklari `shunday` belgilanadi.
    // Telegram uchun HTML'ga aylantirishni 3-bosqichdagi formatter qiladi.
    text: {
      type: String,
      required: [true, 'Savol matni majburiy'],
      trim: true,
      minlength: [10, 'Savol matni juda qisqa'],
      maxlength: [1500, 'Savol matni 1500 belgidan oshmasligi kerak'],
    },

    options: {
      type: [{ type: String, trim: true, maxlength: [200, 'Variant 200 belgidan oshmasligi kerak'] }],
      validate: [
        {
          validator: (arr) => Array.isArray(arr) && arr.length === OPTIONS_COUNT,
          message: `Savolda aynan ${OPTIONS_COUNT} ta variant bo'lishi kerak`,
        },
        {
          validator: (arr) => arr.every((o) => typeof o === 'string' && o.trim().length > 0),
          message: 'Variantlar bo\'sh bo\'lmasligi kerak',
        },
        {
          validator: (arr) => new Set(arr.map((o) => o.trim().toLowerCase())).size === arr.length,
          message: 'Variantlar bir-biridan farq qilishi kerak',
        },
      ],
    },

    // To'g'ri javobning options massividagi o'rni (0..3)
    correctIndex: {
      type: Number,
      required: [true, 'To\'g\'ri javob indeksi majburiy'],
      min: [0, 'To\'g\'ri javob indeksi 0 dan kichik bo\'lmasligi kerak'],
      max: [OPTIONS_COUNT - 1, `To'g'ri javob indeksi ${OPTIONS_COUNT - 1} dan katta bo'lmasligi kerak`],
      validate: { validator: isInt, message: 'To\'g\'ri javob indeksi butun son bo\'lishi kerak' },
    },

    explanation: {
      whyCorrect: {
        type: String,
        required: [true, 'To\'g\'ri javob sababi majburiy'],
        trim: true,
        minlength: [10, 'To\'g\'ri javob sababi juda qisqa'],
        maxlength: [1000, 'To\'g\'ri javob sababi 1000 belgidan oshmasligi kerak'],
      },
      // Har bir noto'g'ri variant uchun alohida sabab (jami OPTIONS_COUNT - 1 ta)
      whyWrong: {
        type: [whyWrongSchema],
        validate: {
          validator: (arr) => Array.isArray(arr) && arr.length === WRONG_REASONS_COUNT,
          message: `Noto'g'ri variantlar uchun aynan ${WRONG_REASONS_COUNT} ta sabab bo'lishi kerak`,
        },
      },
      // Ixtiyoriy: qo'shimcha sodda izoh (dastlabki 32 savolda bor)
      simple: {
        type: String,
        default: '',
        trim: true,
        maxlength: [800, 'Sodda izoh 800 belgidan oshmasligi kerak'],
      },
      // Ixtiyoriy: toza kod (``` belgilarsiz), ko'rsatishda formatter o'raydi
      codeExample: {
        type: String,
        default: '',
        trim: true,
        maxlength: [1500, 'Kod misoli 1500 belgidan oshmasligi kerak'],
      },
      rule: {
        type: String,
        required: [true, 'Eslab qolish qoidasi majburiy'],
        trim: true,
        minlength: [5, 'Qoida juda qisqa'],
        maxlength: [300, 'Qoida 300 belgidan oshmasligi kerak'],
      },
    },

    status: {
      type: String,
      enum: {
        values: Object.values(QUESTION_STATUS),
        message: 'Status faqat draft, active yoki archived bo\'lishi mumkin',
      },
      default: QUESTION_STATUS.DRAFT,
    },

    // Savol tahrirlanganda 1 ga oshiriladi: eski natijalar qaysi tahrirga tegishli ekanini bilish uchun
    version: {
      type: Number,
      default: 1,
      min: [1, 'Versiya 1 dan kichik bo\'lmasligi kerak'],
      validate: { validator: isInt, message: 'Versiya butun son bo\'lishi kerak' },
    },

    // Kim yaratgan / oxirgi tahrirlagan (seed orqali kelganlarda null)
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Seed fayllaridagi savolning barqaror identifikatori (masalan, "js-var-001").
    // Seed qayta ishga tushganda aynan shu kalit bo'yicha savolni topib, nusxa yaratmaydi.
    // Admin yaratgan savollarda bu maydon bo'lmaydi (sparse indeks shuni hisobga oladi).
    seedKey: { type: String, trim: true, maxlength: [80, 'seedKey 80 belgidan oshmasligi kerak'] },
  },
  { timestamps: true }
);

// --- Indekslar ---
// 1) Yo'nalish bo'yicha faol savollarni qiyinlik bilan tanlash (savol tanlash algoritmi)
questionSchema.index({ category: 1, status: 1, difficulty: 1 });
// 2) Mavzu bo'yicha tanlash (zaif mavzularga qayta savol berish)
questionSchema.index({ topic: 1, status: 1, difficulty: 1 });
// 3) Seed idempotentligi: seedKey takrorlanmaydi. sparse: seedKey yo'q hujjatlar indeksga kirmaydi
questionSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

// --- Maydonlararo tekshiruvlar ---
questionSchema.pre('validate', async function () {
  // 1) Noto'g'ri variantlar sabablari: har biri alohida variantga tegishli,
  //    to'g'ri javobga sabab yozilmaydi va takrorlanmaydi
  const wrong = this.explanation && this.explanation.whyWrong;
  const correctInRange =
    isInt(this.correctIndex) && this.correctIndex >= 0 && this.correctIndex < OPTIONS_COUNT;
  if (Array.isArray(wrong) && wrong.length === WRONG_REASONS_COUNT && correctInRange) {
    const indexes = wrong.map((w) => w.optionIndex);
    const unique = new Set(indexes);

    if (unique.size !== indexes.length) {
      this.invalidate('explanation.whyWrong', 'Bir variant uchun bir nechta sabab yozilgan');
    } else if (unique.has(this.correctIndex)) {
      this.invalidate('explanation.whyWrong', 'To\'g\'ri javob uchun "noto\'g\'ri" sababi yozilgan');
    } else {
      // Qolgan barcha variantlar (to'g'ri javobdan tashqari) qoplanganini tekshiramiz
      for (let i = 0; i < OPTIONS_COUNT; i++) {
        if (i !== this.correctIndex && !unique.has(i)) {
          this.invalidate('explanation.whyWrong', `${i}-variant uchun sabab yozilmagan`);
          break;
        }
      }
    }
  }

  // 2) Mavzu aynan shu yo'nalishga tegishli ekanini tekshiramiz (yangi yoki o'zgargan bo'lsa)
  if (this.category && this.topic && (this.isNew || this.isModified('topic') || this.isModified('category'))) {
    const ok = await Topic.exists({ _id: this.topic, category: this.category });
    if (!ok) {
      this.invalidate('topic', 'Mavzu topilmadi yoki u ko\'rsatilgan yo\'nalishga tegishli emas');
    }
  }
});

module.exports = mongoose.model('Question', questionSchema);
