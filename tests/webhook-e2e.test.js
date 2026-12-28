// Production rejimi: haqiqiy src/index.js alohida jarayonda, webhook bilan.
const h = require('./helpers');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');
const { MENU } = require('../src/bot/keyboards');

const secret = 'e2e_secret_0123456789';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, what) {
  for (let i = 0; i < 1000; i++) {
    const value = await fn();
    if (value) return value;
    await sleep(10);
  }
  throw new Error(`kutish vaqti tugadi: ${what}`);
}

test('webhook: ishga tushish, test, qayta deploy, toza to\'xtash', { timeout: 60000 }, async (t) => {
  await h.connect();
  t.after(() => h.mongoose.disconnect());
  await h.reset();
  const c = await h.addCategory('a', 20);
  await h.createUser(1, [c]);

  const calls = [];
  const telegram = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', () => {
      const method = req.url.split('/').pop();
      const payload = body ? JSON.parse(body) : {};
      const id = calls.push({ method, payload });
      const result =
        method === 'getMe' ? { id: 1, is_bot: true, first_name: 'D', username: 'fake_bot' }
        : method === 'sendMessage' ? { message_id: 100 + id, date: 0, chat: { id: payload.chat_id, type: 'private' } }
        : true;
      calls[id - 1].result = result;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ ok: true, result }));
    });
  });
  await new Promise((r) => telegram.listen(0, '127.0.0.1', r));

  let child;
  let log;
  t.after(() => {
    child?.kill('SIGKILL');
    telegram.closeAllConnections();
    telegram.close();
  });
  const start = async () => {
    log = '';
    child = spawn(process.execPath, ['-r', './tests/preload.js', 'src/index.js'], {
      cwd: path.join(__dirname, '..'),
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      env: {
        ...process.env,
        NODE_ENV: 'production',
        BOT_MODE: 'webhook',
        PORT: '0',
        WEBHOOK_SECRET: secret,
        WEBHOOK_URL: 'https://devmind.example.com',
        FAKE_TELEGRAM: `http://127.0.0.1:${telegram.address().port}`,
      },
    });
    child.stdout.on('data', (d) => (log += d));
    child.stderr.on('data', (d) => (log += d));
    return `http://127.0.0.1:${await waitFor(() => log.match(/webhook, port (\d+)/)?.[1], 'ishga tushish')}`;
  };
  const stop = async () => {
    const exited = new Promise((r) => child.once('exit', r));
    h.stopChild(child);
    assert.equal(await exited, 0, log);
  };
  let updateId = 0;
  const post = (url, update, id = ++updateId) =>
    fetch(`${url}/telegram/webhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': secret },
      body: JSON.stringify({ update_id: id, ...update }),
    });
  const from = { id: 1, is_bot: false, first_name: 'A' };
  const chat = { id: 1, type: 'private' };
  const say = (url, text) => post(url, { message: { message_id: 1, date: 0, chat, from, text } });
  const lastSent = () => calls.filter((x) => x.method === 'sendMessage').at(-1);

  let url = await start();
  const hook = calls.find((x) => x.method === 'setWebhook').payload;
  assert.equal(hook.url, 'https://devmind.example.com/telegram/webhook');
  assert.equal(hook.secret_token, secret);
  assert.equal((await fetch(`${url}/health`)).status, 200);

  assert.equal((await say(url, MENU.DAILY)).status, 200);
  assert.match(lastSent().payload.text, /Savol 1\/20/);
  const q = lastSent();
  const wrong = await h.option(false);
  const press = {
    callback_query: { id: '1', from, chat_instance: 'x', data: q.payload.reply_markup.inline_keyboard.flat()[wrong].callback_data, message: { message_id: q.result.message_id, date: 0, chat } },
  };
  await stop();

  url = await start(); // yangi deploy: eski xabardagi tugma ishlaydi
  await post(url, press, 77);
  const count = calls.filter((x) => x.method === 'sendMessage').length;
  await post(url, press, 77); // Telegram bir xil update'ni qayta yubordi
  assert.equal(calls.filter((x) => x.method === 'sendMessage').length, count);
  const s = await h.TestSession.findOne().lean();
  assert.equal(s.items[0].selectedIndex, wrong);
  assert.equal(await h.TestSession.countDocuments(), 1);
  assert.doesNotMatch(log, /TEST_TOKEN|e2e_secret/);
  await stop();
  assert.ok(!calls.some((x) => x.method === 'deleteWebhook'), 'to\'xtashda webhook o\'chmaydi');
});
