// Avto javob mantig'i: kimga, qachon va qaysi matn bilan javob berish.
const { AutoReply, AutoReplyChat } = require('../models');

const DEFAULT_TEXT =
  "Assalomu alaykum! Xabaringizni oldim. Bo'shashim bilan o'zim javob yozaman.\n\n(Bu avtomatik javob)";
const MAX_TEXT = 1000;
const REPEAT_MS = 6 * 3600 * 1000; // bitta odamga 6 soatda ko'pi bilan bitta avto javob
const TALKING_MS = 30 * 60 * 1000; // egasi shu chatda yaqinda yozgan bo'lsa, bot aralashmaydi

const ago = (ms) => new Date(Date.now() - ms);
const chatKey = (ownerId, chatId) => `${ownerId}:${chatId}`;

const update = (ownerId, $set) =>
  AutoReply.findOneAndUpdate({ ownerId }, { $set }, { upsert: true, returnDocument: 'after' }).lean();

const getSettings = async (ownerId) => (await AutoReply.findOne({ ownerId }).lean()) || { enabled: true, text: '', connectionId: '' };
const findByConnection = (connectionId) => AutoReply.findOne({ connectionId }).lean();
const replyText = (settings) => settings.text || DEFAULT_TEXT;
const setEnabled = (ownerId, enabled) => update(ownerId, { enabled });
const setText = (ownerId, text) => update(ownerId, { text });

const saveConnection = (c) =>
  update(c.user.id, { connectionId: c.is_enabled ? c.id : '', canReply: Boolean(c.is_enabled && c.rights?.can_reply) });

const markOwnerActive = (ownerId, chatId) =>
  AutoReplyChat.updateOne({ _id: chatKey(ownerId, chatId) }, { $set: { ownerAt: new Date(), updatedAt: new Date() } }, { upsert: true });

// Javob huquqini atomik band qiladi: ketma-ket kelgan bir nechta xabarga bitta javob boradi
async function claimReply(ownerId, chatId) {
  try {
    await AutoReplyChat.updateOne(
      {
        _id: chatKey(ownerId, chatId),
        repliedAt: { $not: { $gt: ago(REPEAT_MS) } },
        ownerAt: { $not: { $gt: ago(TALKING_MS) } },
      },
      { $set: { repliedAt: new Date(), updatedAt: new Date() } },
      { upsert: true }
    );
    return true;
  } catch (err) {
    if (err.code === 11000) return false; // suhbat bor, lekin hozir javob berish vaqti emas
    throw err;
  }
}

// Yuborilmagan javob hisobga olinmaydi: keyingi xabarda qayta urinib ko'riladi
const releaseReply = (ownerId, chatId) =>
  AutoReplyChat.updateOne({ _id: chatKey(ownerId, chatId) }, { $unset: { repliedAt: 1 } });

module.exports = {
  MAX_TEXT, getSettings, findByConnection, replyText, setEnabled, setText,
  saveConnection, markOwnerActive, claimReply, releaseReply,
};
