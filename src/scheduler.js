// Har 15 soniyada rejali ishlar vaqti kelganini tekshiradi. Holat MongoDB'da turadi,
// shuning uchun qayta ishga tushish yoki bir nechta nusxa xabarni takrorlamaydi.
const logger = require('./utils/logger');

/**
 * @param {{ name: string, run: ({now, shouldStop}) => Promise<null | {key, sent, completed}> }[]} jobs
 *   run null qaytarsa: vaqti emas, tugagan yoki boshqa nusxa bajaryapti
 */
function createScheduler({ jobs, intervalMs = 15000, clock = () => new Date() }) {
  let timer = null;
  let current = null;
  let stopping = false;

  async function run() {
    for (const job of jobs) {
      if (stopping) return;
      try {
        const result = await job.run({ now: clock(), shouldStop: () => stopping });
        if (result) logger.info(`${job.name} ${result.key}: ${result.sent} ta xabar yuborildi${result.completed ? '' : ', davom etadi'}`);
      } catch (err) {
        // Bitta ishdagi xato qolganlarini to'xtatmaydi
        logger.error(`${job.name} yuborishda xato:`, err.message);
      }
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
