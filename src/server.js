// Webhook rejimi uchun HTTP server. Qo'shimcha kutubxona kerak emas: ikkita manzil bor.
//   GET  /health            — platforma tekshiruvi (baza ulangan bo'lsa 200, aks holda 503)
//   POST /telegram/webhook  — Telegram update'lari (maxfiy sarlavha bilan)
const http = require('http');
const crypto = require('crypto');
const errorHandler = require('./bot/middlewares/errorHandler');
const logger = require('./utils/logger');

const WEBHOOK_PATH = '/telegram/webhook';
const MAX_BODY = 1024 * 1024;
// Telegram uzoq kutmaydi va update'ni qayta yuboradi. Shu muddatda javob beramiz, ish fonda davom etadi.
const REPLY_AFTER_MS = 8000;

const digest = (s) => crypto.createHash('sha256').update(String(s)).digest();
// Uzunlik va mazmun bo'yicha vaqt farqi sizib chiqmaydigan solishtirish
const sameSecret = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'Payload Too Large');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (Number.isInteger(body?.update_id)) return body;
  } catch {
    // pastda 400 qaytadi
  }
  throw new HttpError(400, 'Bad Request');
}

function createServer({ bot, secret, isHealthy }) {
  const inFlight = new Set();

  // Handler xatosi Telegram'ga 500 bo'lib qaytmaydi, aks holda u bir xil update'ni qayta-qayta yuboradi
  function process(update) {
    const work = bot.handleUpdate(update).catch(errorHandler).finally(() => inFlight.delete(work));
    inFlight.add(work);
    return work;
  }

  async function route(req) {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/health') {
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method Not Allowed');
      return isHealthy() ? [200, { status: 'ok' }] : [503, { status: 'unavailable' }];
    }
    if (pathname !== WEBHOOK_PATH) throw new HttpError(404, 'Not Found');
    if (req.method !== 'POST') throw new HttpError(405, 'Method Not Allowed');
    if (!sameSecret(req.headers['x-telegram-bot-api-secret-token'] || '', secret)) throw new HttpError(401, 'Unauthorized');

    const update = await readJson(req);
    let timer;
    await Promise.race([process(update), new Promise((r) => (timer = setTimeout(r, REPLY_AFTER_MS)))]);
    clearTimeout(timer);
    return [200, { ok: true }];
  }

  const server = http.createServer(async (req, res) => {
    let status;
    let body;
    try {
      [status, body] = await route(req);
    } catch (err) {
      status = err.status || 500;
      body = { error: err.status ? err.message : 'Internal Server Error' };
      if (!err.status) logger.error('HTTP xatosi:', err);
    }
    if (res.destroyed) return;
    // Tanasi oxirigacha o'qilmagan so'rovdan keyin ulanish yopiladi
    const headers = { 'content-type': 'application/json', ...(status === 413 && { connection: 'close' }) };
    res.writeHead(status, headers).end(JSON.stringify(body));
  });

  return {
    listen: (port) => new Promise((resolve, reject) => server.once('error', reject).listen(port, () => resolve(server.address().port))),
    // Yangi ulanish olinmaydi, boshlangan update'lar oxirigacha ishlanadi
    async close() {
      const closed = new Promise((r) => server.close(r));
      server.closeIdleConnections();
      await Promise.allSettled(inFlight);
      await closed;
    },
  };
}

module.exports = { createServer, WEBHOOK_PATH };
