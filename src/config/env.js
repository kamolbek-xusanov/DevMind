require('dotenv').config({ quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`${name} ko'rsatilmagan (.env fayli yoki server muhiti)`);
  }
  return value.trim();
}

// "123,456" -> [123, 456]
function parseAdminIds(raw) {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const id = Number(s);
      if (!Number.isSafeInteger(id)) {
        throw new Error(`ADMIN_IDS ichida noto'g'ri ID: "${s}"`);
      }
      return id;
    });
}

function parseTimezone(raw) {
  const timezone = raw || 'Asia/Tashkent';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
  } catch {
    throw new Error(`TIMEZONE noto'g'ri: "${timezone}"`);
  }
  return timezone;
}

function parsePort(raw) {
  const port = Number(raw || 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error(`PORT noto'g'ri: "${raw}"`);
  return port;
}

// polling: bot o'zi Telegram'dan so'raydi (lokal). webhook: Telegram serverga yuboradi (production).
function parseMode(raw) {
  const mode = raw || 'polling';
  if (!['polling', 'webhook'].includes(mode)) throw new Error(`BOT_MODE faqat polling yoki webhook bo'ladi: "${mode}"`);
  return mode;
}

// Webhook sozlamalari faqat webhook rejimida majburiy
function parseWebhook(mode) {
  if (mode !== 'webhook') return null;
  // Render o'z manzilini RENDER_EXTERNAL_URL orqali beradi
  const url = (process.env.WEBHOOK_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\/\S+$/.test(url)) throw new Error('WEBHOOK_URL https:// bilan boshlanishi kerak');
  const secret = required('WEBHOOK_SECRET');
  if (!/^[A-Za-z0-9_-]{16,256}$/.test(secret)) {
    throw new Error("WEBHOOK_SECRET 16-256 belgi bo'lib, faqat A-Z, a-z, 0-9, _ va - dan iborat bo'lishi kerak");
  }
  return Object.freeze({ url, secret });
}

const mode = parseMode(process.env.BOT_MODE);

// Object.freeze: sozlamalarni dastur ishlayotganda tasodifan o'zgartirib bo'lmaydi
const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  botToken: required('BOT_TOKEN'),
  mongoUri: required('MONGODB_URI'),
  adminIds: parseAdminIds(process.env.ADMIN_IDS),
  timezone: parseTimezone(process.env.TIMEZONE),
  mode,
  webhook: parseWebhook(mode),
  port: parsePort(process.env.PORT),
});

module.exports = config;
