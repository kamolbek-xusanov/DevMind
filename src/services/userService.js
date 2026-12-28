const User = require('../models/User');

/**
 * Telegram'dan kelgan `from` obyektiga qarab foydalanuvchini
 * topadi va yangilaydi, yo'q bo'lsa yaratadi (bitta atomik amal).
 */
async function upsertFromTelegram(from) {
  return User.findOneAndUpdate(
    { telegramId: from.id },
    {
      $set: {
        firstName: from.first_name || '',
        lastName: from.last_name || '',
        username: from.username || '',
        languageCode: from.language_code || '',
        lastActiveAt: new Date(),
        isBlocked: false, // yozgan bo'lsa, botni bloklamagan
      },
    },
    {
      returnDocument: 'after', // yangilangan hujjatni qaytar
      upsert: true, // topilmasa, yarat
      setDefaultsOnInsert: true, // yangi hujjatga sxemadagi default qiymatlarni qo'y
    }
  );
}

const setBlocked = (telegramId, isBlocked = true) => User.updateOne({ telegramId }, { $set: { isBlocked } });

const setDailyEnabled = (userId, dailyEnabled) => User.updateOne({ _id: userId }, { $set: { dailyEnabled } });

const setWeeklyEnabled = (userId, weeklyEnabled) => User.updateOne({ _id: userId }, { $set: { weeklyEnabled } });

module.exports = { upsertFromTelegram, setBlocked, setDailyEnabled, setWeeklyEnabled };
