// To'liq jarayon: npm run seed -> db:check -> bot (alohida process) -> SIGKILL -> qayta yoqish.
const h = require('./helpers');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const total = require('../src/seeds/data/questions').length;
const { OLD_MENU } = require('../src/bot/keyboards');

const root = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn) {
  for (let i = 0; i < 1500; i++) {
    const value = await fn();
    if (value) return value;
    await sleep(10);
  }
  throw new Error('kutish vaqti tugadi');
}

test('seed, db:check va bot qayta ishga tushganda progress', { timeout: 120000 }, async (t) => {
  await h.connect();
  t.after(() => h.mongoose.disconnect());
  await h.mongoose.connection.dropDatabase();
  const run = (file) => execFileSync(process.execPath, [file], { cwd: root, encoding: 'utf8' });
  assert.match(run('src/seeds/seed.js'), new RegExp(`Savollar \\(${total}\\): yaratildi: ${total}`));
  assert.match(run('src/seeds/seed.js'), new RegExp(`Savollar \\(${total}\\): yaratildi: 0, yangilandi: 0, o'zgarmadi: ${total}`));
  assert.match(run('src/seeds/verify.js'), /Hammasi joyida/);

  const sent = [];
  let queue = [];
  let failSend = false;
  let n = 0;
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', async () => {
      const method = req.url.split('/').pop();
      const payload = body ? JSON.parse(body) : {};
      const reply = (result) => res.end(JSON.stringify({ ok: true, result }));
      res.setHeader('content-type', 'application/json');
      if (method === 'getMe') return reply({ id: 1, is_bot: true, first_name: 'D', username: 'fake_bot' });
      if (method === 'getUpdates') {
        if (!queue.length) await sleep(10);
        return reply(queue.splice(0));
      }
      if (method === 'sendMessage') {
        if (failSend) return res.end(JSON.stringify({ ok: false, error_code: 500, description: 'uzilish' }));
        const id = 100 + ++n;
        sent.push({ ...payload, id });
        return reply({ message_id: id, date: 0, chat: { id: payload.chat_id, type: 'private' } });
      }
      return reply(true);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));

  let child;
  let log = '';
  const startBot = async () => {
    log = '';
    child = spawn(process.execPath, ['-r', './tests/preload.js', 'src/index.js'], {
      cwd: root,
      env: { ...process.env, FAKE_TELEGRAM: `http://127.0.0.1:${server.address().port}` },
    });
    child.stdout.on('data', (d) => (log += d));
    child.stderr.on('data', (d) => (log += d));
    await waitFor(() => log.includes('Bot ishga tushdi'));
  };
  const kill = async (signal) => {
    const exited = new Promise((r) => child.once('exit', r));
    child.kill(signal);
    await exited;
  };
  t.after(async () => {
    child?.kill('SIGKILL');
    server.close();
  });

  const from = { id: 5, is_bot: false, first_name: 'K' };
  const chat = { id: 5, type: 'private' };
  const say = (text) =>
    queue.push({ update_id: ++n, message: { message_id: ++n, date: 0, chat, from, text, entities: text[0] === '/' ? [{ type: 'bot_command', offset: 0, length: text.length }] : [] } });
  const press = (msg, i) =>
    queue.push({ update_id: ++n, callback_query: { id: String(++n), from, chat_instance: 'x', data: msg.reply_markup.inline_keyboard.flat()[i].callback_data, message: { message_id: msg.id, date: 0, chat } } });
  const lastWithButtons = (re) => sent.filter((m) => m.reply_markup?.inline_keyboard && re.test(m.text)).at(-1);
  const session = () => h.TestSession.findOne().lean();

  await startBot();
  say('/start');
  const picker = await waitFor(() => lastWithButtons(/Yo'nalishni tanlang/));
  press(picker, 0);
  await waitFor(async () => (await h.User.findOne({ telegramId: 5 }))?.selectedCategories.length);
  say(OLD_MENU.TEST);
  const q1 = await waitFor(() => lastWithButtons(/Savol 1\/20/));

  // Javob saqlanadi, izoh yuborilmaydi, jarayon o'ldiriladi
  failSend = true;
  const bad = async (i) => ((await session()).items[i].correctIndex + 1) % 4;
  const b0 = await bad(0);
  press(q1, b0);
  await waitFor(async () => (await session()).items[0].selectedIndex === b0);
  await kill('SIGKILL');
  failSend = false;
  const before = sent.length;
  await startBot();
  const feedback = await waitFor(() => sent.slice(before).find((m) => m.reply_markup?.inline_keyboard));
  assert.match(sent.slice(before).map((m) => m.text).join(), /Noto'g'ri/);
  await waitFor(async () => !(await session()).feedbackPending);

  press(feedback, 0);
  const q2 = await waitFor(() => lastWithButtons(/Savol 2\/20/));
  await waitFor(async () => (await session()).messageId === q2.id);
  await kill('SIGKILL');
  await startBot();
  const b1 = await bad(1);
  press(q2, b1); // qayta yongandan keyin eski xabardagi tugma ishlaydi
  await waitFor(async () => (await session()).items[1].selectedIndex === b1);
  await waitFor(async () => !(await session()).feedbackPending);
  // Qolgan savollar. Oxirida natija yuborilmaydi va jarayon o'ldiriladi
  let next = await waitFor(() => lastWithButtons(/Savol 2\/20/) && sent.filter((m) => m.reply_markup?.inline_keyboard).at(-1));
  for (let i = 1; i < 20; i++) {
    if (i > 1) {
      const q = await waitFor(() => lastWithButtons(new RegExp(`Savol ${i + 1}/20\\b`)));
      await waitFor(async () => (await session()).messageId === q.id);
      const b = await bad(i);
      press(q, b);
      await waitFor(async () => (await session()).items[i].selectedIndex === b);
      await waitFor(async () => !(await session()).feedbackPending);
      next = sent.filter((m) => m.reply_markup?.inline_keyboard).at(-1);
    }
    if (i === 19) failSend = true;
    press(next, 0);
  }
  await waitFor(async () => (await session()).status === 'completed');
  await kill('SIGKILL');
  failSend = false;
  const isResult = (m) => m.text.includes('Test tugadi');
  assert.equal(sent.filter(isResult).length, 0);
  await startBot();
  await waitFor(async () => !(await session()).resultPending);
  await kill('SIGTERM');
  await startBot();
  await sleep(300);
  assert.equal(sent.filter(isResult).length, 1);
  await kill('SIGTERM');
  assert.equal(await h.TestSession.countDocuments(), 1);
});
