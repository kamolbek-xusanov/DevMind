const http = require('node:http');
const logger = require('./utils/logger');

const config = require('./config/load')();

const mongoose = require('mongoose');
const { connectDb, disconnectDb } = require('./config/db');
const { createBot } = require('./bot/bot');
const models = require('./models');
const { deliverPendingFeedback, deliverPendingResults, sendDailyInvite } = require('./bot/handlers/test');
const { releaseAllResultLocks } = require('./services/testService');
const { createScheduler } = require('./scheduler');
const { createServer, WEBHOOK_PATH } = require('./server');

const SHUTDOWN_LIMIT_MS = 25000; // Render SIGTERM dan keyin 30 soniya kutadi

function startHealthServer(port) {
  return new Promise((resolve, reject) => {
    const healthServer = http.createServer((req, res) => {
      const ok = mongoose.connection.readyState === 1;
      res.writeHead(ok ? 200 : 503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(ok ? 'OK' : 'DB_NOT_READY');
    });

    healthServer.once('error', reject);
    healthServer.listen(port, '0.0.0.0', () => {
      healthServer.off('error', reject);
      resolve(healthServer);
    });
  });
}

function closeHttpServer(httpServer) {
  if (!httpServer) return Promise.resolve();
  return new Promise((resolve) => {
    httpServer.close(() => resolve());
  });
}

async function main() {
  await connectDb(config.mongoUri);
  // Unique indekslar tayyor bo'lmaguncha bot update qabul qilmaydi
  await Promise.all(Object.values(models).map((m) => m.init()));

  const bot = createBot();
  const scheduler = createScheduler({
    timezone: config.timezone,
    send: (user, open) => sendDailyInvite(bot.api, user, open),
  });
  let server = null;
  let healthServer = null;

  // Ctrl+C yoki server to'xtatilganda toza chiqish: avval kirish yopiladi, keyin baza uziladi
  let stopping = false;
  const shutdown = async (signal) => {
    if (stopping) return;
    stopping = true;
    logger.info(`${signal} qabul qilindi, to'xtatilmoqda...`);
    setTimeout(() => process.exit(1), SHUTDOWN_LIMIT_MS).unref();
    try {
      await Promise.all([
        server ? server.close() : bot.stop(),
        closeHttpServer(healthServer),
        scheduler.stop(),
      ]);
      await disconnectDb();
      process.exit(0);
    } catch (err) {
      logger.error("To'xtatishda xato:", err.message);
      process.exit(1);
    }
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  await bot.init(); // token shu yerda tekshiriladi

  if (config.mode === 'webhook') {
    server = createServer({
      bot,
      secret: config.webhook.secret,
      isHealthy: () => mongoose.connection.readyState === 1,
    });
    const port = await server.listen(config.port);
    await bot.api.setWebhook(config.webhook.url + WEBHOOK_PATH, {
      secret_token: config.webhook.secret,
      allowed_updates: ['message', 'callback_query', 'my_chat_member'],
    });
    logger.info(`Bot ishga tushdi: @${bot.botInfo.username} (webhook, port ${port})`);
  } else if (config.mode === 'polling') {
    const port = config.port || process.env.PORT || 3000;
    healthServer = await startHealthServer(port);
    logger.info(`Health server ishga tushdi (polling, port ${port})`);
  }

  // O'chishdan oldin yetib bormagan izoh va natijalarni qayta yuboramiz
  await deliverPendingFeedback(bot.api);
  await releaseAllResultLocks();
  await deliverPendingResults(bot.api);
  if (stopping) return;
  scheduler.start();

  if (config.mode === 'polling') {
    // Polling eski webhook'ni o'chiradi: production botining tokenini lokal ishlatmang
    await bot.start({
      onStart: (info) => logger.info(`Bot ishga tushdi: @${info.username} (polling)`),
    });
  }
}

process.on('unhandledRejection', (reason) => {
  logger.error('Ushlanmagan promise xatosi:', reason);
});

main().catch((err) => {
  logger.error('Ishga tushirishda xato:', err);
  process.exit(1);
});
