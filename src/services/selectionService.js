// Foydalanuvchining yo'nalish tanlovi. Har bir so'rov faqat shu foydalanuvchining
// _id si bo'yicha ishlaydi, shuning uchun tanlovlar aralashmaydi.
const { User, Category, Topic, Question } = require('../models');
const { QUESTION_STATUS, TEST_SIZE } = require('../config/constants');

const getActiveCategories = () => Category.find({ isActive: true }).sort({ name: 1 }).lean();

// Faol mavzulardagi faol savollar soni. Yo'nalishning o'zi ochiq-yopiqligi tekshirilmaydi.
async function countReady(categoryIds) {
  const topics = await Topic.find({ category: { $in: categoryIds }, isActive: true }).distinct('_id');
  return Question.countDocuments({ category: { $in: categoryIds }, topic: { $in: topics }, status: QUESTION_STATUS.ACTIVE });
}

// Foydalanuvchi tanlagan, lekin faqat ochiq yo'nalishlardagi savollar soni
const countQuestions = async (categoryIds) =>
  countReady(await Category.find({ _id: { $in: categoryIds }, isActive: true }).distinct('_id'));

// O'zi alohida bitta testga yetadigan yo'nalishlar
async function getTestableCategories() {
  const categories = await getActiveCategories();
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
  const categories = await Category.find({ _id: { $in: user.selectedCategories }, isActive: true })
    .sort({ name: 1 })
    .lean();
  await User.updateOne({ _id: user._id }, { $set: { testState: categories.length ? 'ready' : 'idle' } });
  return categories;
}

module.exports = { getActiveCategories, getTestableCategories, countReady, countQuestions, openPicker, toggleCategory, prepareTest };
