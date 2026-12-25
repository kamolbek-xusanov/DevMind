// Seed uchun "idempotent" sinxronlash: hujjat yo'q bo'lsa yaratadi,
// farq qilsa yangilaydi, bir xil bo'lsa tegmaydi.
// Shu sababli seed necha marta ishga tushirilsa ham ma'lumotlar ko'payib ketmaydi.

// Kalitlari tartiblangan JSON: { b: 1, a: 2 } va { a: 2, b: 1 } bir xil satr beradi
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

// ObjectId va Date ni oddiy qiymatlarga (satr) aylantiradi, solishtirish uchun qulay
const plain = (value) => JSON.parse(JSON.stringify(value));

/**
 * @param {import('mongoose').Model} Model
 * @param {object} filter   hujjatni topish sharti (masalan, { slug })
 * @param {object} data     seed'dagi kerakli holat
 * @param {{ versioned?: boolean, insertOnly?: string[] }} options
 *   versioned  — true bo'lsa, o'zgarishda version +1
 *   insertOnly — faqat YARATISHDA qo'yiladigan maydonlar (masalan, isActive, status).
 *                Hujjat mavjud bo'lsa, ular tegilmaydi: ularni keyin qo'lda yoki admin panel boshqaradi.
 * @returns {Promise<'created'|'updated'|'unchanged'>}
 */
async function syncDocument(Model, filter, data, { versioned = false, insertOnly = [] } = {}) {
  const existing = await Model.findOne(filter);

  if (!existing) {
    await Model.create(data); // validatsiya shu yerda ham ishlaydi
    return 'created';
  }

  // insertOnly maydonlarni mavjud hujjatda o'zgartirmaymiz va solishtirmaymiz
  const managed = Object.fromEntries(
    Object.entries(data).filter(([key]) => !insertOnly.includes(key))
  );

  // Faqat seed boshqaradigan maydonlarni solishtiramiz (createdAt, version va h.k. emas).
  // Seed ma'lumoti avval Mongoose orqali normallashtiriladi (trim, lowercase, tip o'zgartirish),
  // aks holda "matn " va "matn" farq qilib, har seedda keraksiz "updated" va version +1 bo'lardi.
  const current = plain(existing.toObject());
  const wanted = plain(new Model(managed).toObject());
  const same = Object.keys(managed).every(
    (key) => stableStringify(current[key]) === stableStringify(wanted[key])
  );
  if (same) return 'unchanged';

  existing.set(managed);
  if (versioned) existing.version += 1;
  await existing.save();
  return 'updated';
}

module.exports = { syncDocument, stableStringify };
