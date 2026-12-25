// Har 15 soniyada kundalik test vaqti kelganini tekshiradi. Holat MongoDB'da turadi,
// shuning uchun qayta ishga tushish yoki bir nechta nusxa xabarni takrorlamaydi.
const logger = require('./utils/logger');
const { runDaily } = require('./services/dailyService');
const { dailySlot } = require('./utils/time');

function createScheduler({ send, timezone, intervalMs = 15000, clock = () => new Date() }) {
  let timer = null;
  let current = null;
  let stopping = false;
  let doneFor = null; // shu kun tugagani ma'lum bo'lsa, bazaga so'rov yuborilmaydi

  async function run() {
    try {
      const now = clock();
      if (dailySlot(now, timezone).dayKey === doneFor) return;
      const result = await runDaily({ send, now, timezone, shouldStop: () => stopping });
      if (!result) return;
      if (result.completed) doneFor = result.dayKey;
      logger.info(`Kundalik test ${result.dayKey}: ${result.sent} ta xabar yuborildi${result.completed ? '' : ', davom etadi'}`);
    } catch (err) {
      logger.error('Kundalik test yuborishda xato:', err.message);
    }
  }

  // Oldingi yurish tugamagan bo'lsa, yangisi boshlanmaydi
  const tick = () => (current ??= run().finally(() => (current = null)));

  return {
    tick,
    start() {
      tick();
      timer = setInterval(tick, intervalMs);
    },
    async stop() {
      stopping = true;
      clearInterval(timer);
      await current;
    },
  };
}

module.exports = { createScheduler };
