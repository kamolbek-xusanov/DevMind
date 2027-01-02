// Foydalanuvchining yo'nalish tanlovi. Har bir so'rov faqat shu foydalanuvchining
// _id si bo'yicha ishlaydi, shuning uchun tanlovlar aralashmaydi.
const { User, Category, Topic, Question } = require('../models');
const { ownCounts } = require('./personalQuestionService');
const { QUESTION_STATUS, TEST_SIZE } = require('../config/constants');

// ownerId (Telegram ID): shaxsiy savoli bor odamga faqat shu savollar yo'nalishlari ko'rinadi
async function getActiveCategories(ownerId) {
  const [categories, own] = await Promise.all([Category.find({ isActive: true }).sort({ name: 1 }).lean(), ownCounts(ownerId)]);
  return own ? categories.filter((c) => own.has(c.slug)) : categories;
}

// Faol mavzulardagi faol savollar soni. Yo'nalishning o'zi ochiq-yopiqligi tekshirilmaydi.
async function countReady(categoryIds) {
  const topics = await Topic.find({ category: { $in: categoryIds }, isActive: true }).distinct('_id');
  return Question.countDocuments({ category: { $in: categoryIds }, topic: { $in: topics }, status: QUESTION_STATUS.ACTIVE });
}

// Foydalanuvchi tanlagan, lekin faqat ochiq yo'nalishlardagi savollar soni
async function countQuestions(categoryIds, ownerId) {
  const own = await ownCounts(ownerId);
  const categories = await Category.find({ _id: { $in: categoryIds }, isActive: true }).select('slug').lean();
  if (own) return categories.reduce((sum, c) => sum + (own.get(c.slug) || 0), 0);
  return countReady(categories.map((c) => c._id));
}

// O'zi alohida bitta testga yetadigan yo'nalishlar
async function getTestableCategories(ownerId) {
  const own = await ownCounts(ownerId);
  const categories = await getActiveCategories(ownerId);
  if (own) return categories.filter((c) => own.get(c.slug) >= TEST_SIZE);
  const counts = await Promise.all(categories.map((c) => countReady([c._id])));
  return categories.filter((_, i) => counts[i] >= TEST_SIZE);
}

const openPicker = (userId, messageId) =>
  User.updateOne({ _id: userId }, { $set: { 'categoryPicker.messageId': messageId } });

// Yo'nalishni qo'shadi yoki olib tashlaydi va darhol saqlaydi.
// Eskirgan oyna yoki nofaol yo'nalish bo'lsa, null qaytaradi.
async function toggleCategory(userId, messageId, categoryId) {
  if (!(await Category.exists({ _id: categoryId, isActive: true }))) return null;

  const filter = { _id: userId, 'categoryPicker.messageId': messageId };
  const removed = await User.updateOne(
    { ...filter, selectedCategories: categoryId },
    { $pull: { selectedCategories: categoryId }, $set: { testState: 'idle' } }
  );
  if (removed.modifiedCount === 0) {
    await User.updateOne(filter, {
      $addToSet: { selectedCategories: categoryId },
      $set: { testState: 'idle' },
    });
  }

  const user = await User.findOne(filter).lean();
  return user ? user.selectedCategories : null;
}

// Tanlangan va hali ham faol yo'nalishlar bor bo'lsa, holat 'ready' bo'ladi
async function prepareTest(user) {
  const selected = new Set(user.selectedCategories.map(String));
  const categories = (await getActiveCategories(user.telegramId)).filter((c) => selected.has(String(c._id)));
  await User.updateOne({ _id: user._id }, { $set: { testState: categories.length ? 'ready' : 'idle' } });
  return categories;
}

module.exports = { getActiveCategories, getTestableCategories, countReady, countQuestions, openPicker, toggleCategory, prepareTest };
