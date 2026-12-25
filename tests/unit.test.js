// Bazasiz mantiq: vaqt, daraja, logger, sozlamalar, formatter.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');
const { dailySlot, formatDateTime } = require('../src/utils/time');
const { levelOf, percentOf } = require('../src/utils/level');
const { redact } = require('../src/utils/logger');
const createRateLimit = require('../src/bot/middlewares/rateLimit');
const { formatFeedback, formatLevel } = require('../src/bot/formatter');

const TZ = 'Asia/Tashkent'; // UTC+5
const slot = (iso) => {
  const s = dailySlot(new Date(iso), TZ);
  return [s.dayKey, s.minutesSince, s.startedAt.toISOString()];
};

describe('vaqt zonasi va 06:00', () => {
  test('06:00 da yangi kun boshlanadi, 05:59 hali kechagi kun', () => {
    assert.deepEqual(slot('2026-12-25T00:59:59Z'), ['2026-12-24', 1439, '2026-12-24T01:00:00.000Z']); // 05:59:59
    assert.deepEqual(slot('2026-12-25T01:00:00Z'), ['2026-12-25', 0, '2026-12-25T01:00:00.000Z']); // 06:00:00
  });
  test('UTC va Toshkent sanasi farq qilganda, oy va yil chegarasida', () => {
    assert.deepEqual(slot('2026-12-31T20:30:00Z'), ['2026-12-31', 1170, '2026-12-31T01:00:00.000Z']); // 01.01 01:30
    assert.deepEqual(slot('2027-01-01T01:00:00Z')[0], '2027-01-01');
    assert.equal(formatDateTime(new Date('2026-12-31T20:30:00Z'), TZ), '01.01.2027 01:30');
  });
  test('natija server vaqt zonasiga bog\'liq emas', () => {
    const code = `console.log(require('./src/utils/time').dailySlot(new Date('2026-12-25T01:00:00Z'),'${TZ}').dayKey)`;
    for (const tz of ['UTC', 'America/New_York', 'Pacific/Auckland']) {
      const r = spawnSync(process.execPath, ['-e', code], { cwd: path.join(__dirname, '..'), env: { ...process.env, TZ: tz }, encoding: 'utf8' });
      assert.equal(r.stdout.trim(), '2026-12-25', tz);
    }
  });
});

describe('daraja va foiz', () => {
  test('chegaralar', () => {
    assert.deepEqual([0, 34, 35, 54, 55, 74, 75, 89, 90, 100].map(levelOf), [
      "Boshlang'ich", "Boshlang'ich", 'Asosiy', 'Asosiy', "O'rta", "O'rta", 'Yaxshi', 'Yaxshi', 'Yuqori', 'Yuqori',
    ]);
    assert.equal(percentOf(0, 0), 0);
    assert.equal(percentOf(2, 3), 67);
  });
  test('formatLevel: bo\'sh holat', () => assert.match(formatLevel({ answered: 0 }), /Hali ma'lumot yo'q/));
});

test('eng uzun izoh ham Telegram chegarasiga sig\'adi', () => {
  const long = '<'.repeat(1000);
  const session = {
    currentIndex: 0,
    items: [{ isCorrect: false, correctIndex: 1, selectedIndex: 0, options: ['a'.repeat(200), 'b'.repeat(200)], explanation: { whyCorrect: long, rule: 'r'.repeat(300), whyWrong: [{ optionIndex: 0, reason: '<'.repeat(600) }] } }],
  };
  const parts = formatFeedback(session);
  assert.equal(parts.length, 1);
  assert.doesNotMatch(parts[0], /<{2}/);
});

test('token va baza paroli logdan olib tashlanadi', () => {
  const out = redact('123456789:AAabcdefghijklmnopqrstuvwxyz_12345 mongodb+srv://ali:parol@x.mongodb.net/db');
  assert.doesNotMatch(out, /AAabc|parol/);
});

test('rate limit: chegaradan keyin bitta ogohlantirish, boshqa userga ta\'sir yo\'q', async () => {
  const limiter = createRateLimit({ limit: 3, windowMs: 50 });
  let passed = 0;
  let warned = 0;
  const hit = (id) => limiter({ from: { id }, reply: () => warned++ }, () => passed++);
  for (let i = 0; i < 10; i++) await hit(1);
  assert.deepEqual([passed, warned], [3, 1]);
  await hit(2);
  assert.equal(passed, 4);
  await new Promise((r) => setTimeout(r, 60));
  await hit(1);
  assert.equal(passed, 5);
});

describe('env tekshiruvi', () => {
  const load = (env) =>
    spawnSync(process.execPath, ['-e', "console.log(JSON.stringify(require('./src/config/env')))"], {
      cwd: path.join(__dirname, '..'),
      env: { PATH: process.env.PATH, DOTENV_CONFIG_PATH: '/nonexistent', BOT_TOKEN: 't', MONGODB_URI: 'm', TIMEZONE: TZ, BOT_MODE: 'polling', ...env },
      encoding: 'utf8',
    });
  const secret = 'a'.repeat(32);
  test('webhook sozlamalari', () => {
    assert.match(load({ BOT_MODE: 'webhook', WEBHOOK_URL: 'http://x.uz', WEBHOOK_SECRET: secret }).stderr, /https/);
    assert.match(load({ BOT_MODE: 'webhook', WEBHOOK_URL: 'https://x.uz', WEBHOOK_SECRET: 'qisqa' }).stderr, /16-256/);
    const ok = JSON.parse(load({ BOT_MODE: 'webhook', RENDER_EXTERNAL_URL: 'https://x.onrender.com/', WEBHOOK_SECRET: secret }).stdout);
    assert.equal(ok.webhook.url, 'https://x.onrender.com');
  });
  test('noto\'g\'ri qiymatlar aniq xato beradi', () => {
    assert.match(load({ TIMEZONE: 'Mars/Base' }).stderr, /TIMEZONE/);
    assert.match(load({ PORT: 'abc' }).stderr, /PORT/);
    assert.match(load({ BOT_MODE: 'x' }).stderr, /BOT_MODE/);
    assert.match(load({ ADMIN_IDS: '1,x' }).stderr, /ADMIN_IDS/);
    assert.match(load({ BOT_TOKEN: ' ' }).stderr, /BOT_TOKEN/);
  });
});

test('bot profili Telegram chegaralariga mos', () => {
  const p = require('../src/bot/profile');
  assert.ok(p.name.length <= 64);
  assert.ok(p.about.length <= 120, String(p.about.length));
  assert.ok(p.description.length <= 512, String(p.description.length));
  assert.ok(p.commands.every((c) => /^[a-z0-9_]{1,32}$/.test(c.command) && c.description.length <= 256));
});

test('docs/SAVOLLAR.md savollar bankiga mos (aks holda: npm run questions:report)', () => {
  const file = path.join(__dirname, '../docs/SAVOLLAR.md');
  assert.equal(require('fs').readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), require('../src/seeds/report').buildReport());
});
