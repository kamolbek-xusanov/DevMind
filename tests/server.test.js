// Webhook HTTP server: kodlar, maxfiy kalit, hajm chegarasi, toza to'xtash.
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer, WEBHOOK_PATH } = require('../src/server');

const secret = 'test_secret_0123456789';
let healthy = true;
let handled = [];
let work = async () => {};
const bot = {
  async handleUpdate(u) {
    await work(u);
    handled.push(u.update_id);
  },
};

describe('webhook server', () => {
  let server;
  let url;
  before(async () => {
    server = createServer({ bot, secret, isHealthy: () => healthy });
    url = `http://127.0.0.1:${await server.listen(0)}`;
  });
  after(() => server.close());

  const post = (body, headers = { 'x-telegram-bot-api-secret-token': secret }) =>
    fetch(url + WEBHOOK_PATH, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body });

  test('health: 200 va baza uzilganda 503', async () => {
    assert.equal((await fetch(`${url}/health`)).status, 200);
    healthy = false;
    assert.equal((await fetch(`${url}/health`)).status, 503);
    healthy = true;
    assert.equal((await fetch(`${url}/health`, { method: 'POST' })).status, 405);
  });

  test('to\'g\'ri update ishlanadi', async () => {
    assert.equal((await post('{"update_id":1}')).status, 200);
    assert.deepEqual(handled, [1]);
  });

  test('401, 404, 405, 400, 413', async () => {
    handled = [];
    assert.equal((await post('{"update_id":2}', {})).status, 401);
    assert.equal((await post('{"update_id":2}', { 'x-telegram-bot-api-secret-token': 'xato' })).status, 401);
    assert.equal((await fetch(`${url}/boshqa`)).status, 404);
    assert.equal((await fetch(url + WEBHOOK_PATH)).status, 405);
    assert.equal((await post('{xato')).status, 400);
    assert.equal((await post('{"a":1}')).status, 400);
    assert.equal((await post(`{"update_id":3,"x":"${'a'.repeat(1024 * 1024)}"}`)).status, 413);
    assert.deepEqual(handled, []);
  });

  test('to\'xtashda boshlangan update oxirigacha ishlanadi', async () => {
    const own = createServer({ bot, secret, isHealthy: () => true });
    const port = await own.listen(0);
    let release;
    handled = [];
    const started = new Promise((r) => {
      work = () => {
        r();
        return new Promise((done) => (release = done));
      };
    });
    const response = fetch(`http://127.0.0.1:${port}${WEBHOOK_PATH}`, { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: '{"update_id":9}' });
    await started;
    const closing = own.close();
    release();
    await closing;
    assert.equal((await response).status, 200);
    assert.deepEqual(handled, [9]);
    work = async () => {};
  });
});
