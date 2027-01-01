// Shaxsiy darsliklar. Har bir so'rovda ownerId bor: birovning darsligini ko'rib bo'lmaydi.
const { PersonalLesson } = require('../models');

const fileKey = (name = '') => name.normalize('NFC').trim().toLowerCase();
const READY = { $or: [{ url: { $ne: '' } }, { fileId: { $ne: '' } }] };
const MISSING = { url: '', fileId: '' };

// Fayli hali botga uzatilmagan dars ro'yxatda ko'rinmaydi
const listLessons = (ownerId, slugs) =>
  PersonalLesson.find({ ownerId, categorySlug: { $in: slugs }, ...READY }).sort({ order: 1, _id: 1 }).lean();

const findLesson = (ownerId, id) => PersonalLesson.findOne({ _id: id, ownerId }).lean();

const hasList = async (ownerId) => Boolean(await PersonalLesson.exists({ ownerId }));

const listMissing = (ownerId) => PersonalLesson.find({ ownerId, ...MISSING }).sort({ order: 1 }).lean();

// Ro'yxatni bazaga moslaydi: yangisi qo'shiladi, o'zgargani yangilanadi, ro'yxatdan chiqqani o'chadi.
// O'zgarmagan faylning fileId si saqlanadi.
async function syncLessons(ownerId, lessons) {
  const keep = [];
  for (const [order, lesson] of lessons.entries()) {
    const { categorySlug, title, url = '', hash = '', fileName = '' } = lesson;
    const key = { ownerId, categorySlug, title };
    const old = await PersonalLesson.findOne(key).lean();
    const fileId = !url && old?.hash === hash ? old.fileId : '';
    const doc = await PersonalLesson.findOneAndUpdate(
      key,
      { $set: { order, url, hash, fileId, fileKey: fileKey(fileName) } },
      { upsert: true, returnDocument: 'after' }
    );
    keep.push(doc._id);
  }
  const { deletedCount } = await PersonalLesson.deleteMany({ ownerId, _id: { $nin: keep } });
  return { total: lessons.length, removed: deletedCount, missing: (await listMissing(ownerId)).length };
}

// Botga kelgan faylni nomi bo'yicha darsga bog'laydi. true: shunday dars bor
async function attachFile(ownerId, { file_name: name, file_id: fileId }) {
  if (!name) return false;
  const { matchedCount } = await PersonalLesson.updateMany({ ownerId, url: '', fileKey: fileKey(name) }, { $set: { fileId } });
  return matchedCount > 0;
}

module.exports = { listLessons, findLesson, hasList, listMissing, syncLessons, attachFile };
