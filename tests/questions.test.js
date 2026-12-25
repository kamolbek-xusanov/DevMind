// Savollar bankining sifati. MongoDB kerak emas.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { TEST_SIZE } = require('../src/config/constants');
const categories = require('../src/seeds/data/categories');
const topics = require('../src/seeds/data/topics');
const questions = require('../src/seeds/data/questions');
const { runnable } = require('../src/seeds/data/bank');
const { parseBank } = require('../src/seeds/bankParser');
const { visibleLength, rich } = require('../src/bot/formatter');

const all = (fn) => questions.filter((q) => !fn(q)).map((q) => q.seedKey);

// Kodni alohida Node.js jarayonida bajaradi: chiqqan matn va (bo'lsa) ushlanmagan xato nomi
function run(code) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devmind-'));
  const file = path.join(dir, 'q.js');
  fs.writeFileSync(file, code);
  const { stdout, stderr } = spawnSync(process.execPath, [file], { encoding: 'utf8', timeout: 10000 });
  fs.rmSync(dir, { recursive: true });
  const error = stderr.match(/^(?:Uncaught )?([A-Z]\w*Error)\b/m)?.[1] || '';
  return `${stdout} ${error}`;
}
const normalize = (s) => s.replace(/[`'",]/g, ' ').replace(/\s+/g, ' ').trim();

describe('savollar banki', () => {
  test('seedKey va savol matni takrorlanmaydi', () => {
    assert.equal(new Set(questions.map((q) => q.seedKey)).size, questions.length);
    const texts = questions.map((q) => `${normalize(q.text)}|${[...q.options].sort().join('|')}`);
    assert.equal(new Set(texts).size, texts.length);
  });

  test('mavzu mavjud, har mavzuda savol bor', () => {
    const known = new Set(topics.map((t) => `${t.categorySlug}/${t.slug}`));
    assert.equal(known.size, topics.length);
    assert.deepEqual(all((q) => known.has(`${q.category}/${q.topic}`)), []);
    const used = new Set(questions.map((q) => `${q.category}/${q.topic}`));
    assert.deepEqual([...known].filter((k) => !used.has(k)), []);
  });

  test('ochiq yo\'nalishda kamida bitta to\'liq testlik savol va uchala qiyinlik bor', () => {
    for (const c of categories.filter((x) => x.isActive)) {
      const own = questions.filter((q) => q.category === c.slug);
      assert.ok(own.length >= TEST_SIZE, `${c.slug}: ${own.length}`);
      assert.deepEqual([...new Set(own.map((q) => q.difficulty))].sort(), [1, 2, 3], c.slug);
    }
  });

  test('to\'g\'ri javoblar o\'rni A-D orasida taqsimlangan', () => {
    for (let i = 0; i < 4; i++) {
      const share = questions.filter((q) => q.correctIndex === i).length / questions.length;
      assert.ok(share > 0.18 && share < 0.32, `${i}: ${share}`);
    }
  });

  test('savol Telegram xabariga sig\'adi', () => {
    assert.deepEqual(all((q) => visibleLength(rich(q.text + q.options.join('\n') + q.explanation.whyCorrect)) < 3500), []);
  });

  test(`${runnable.length} ta kodli savol: javob kodning haqiqiy natijasiga teng`, () => {
    assert.ok(runnable.length >= 30);
    for (const { question: q, runnable: code } of runnable) {
      assert.equal(normalize(run(code)), normalize(q.options[q.correctIndex]), q.seedKey);
    }
  });

  test('parser xato formatni rad etadi', () => {
    const ok = '## a-1 | t | 1\nSavol matni shu\n+ a :: sabab\n- b :: sabab\n- c :: sabab\n- d :: sabab\n> qoida';
    assert.equal(parseBank(ok, 'x').questions.length, 1);
    assert.throws(() => parseBank(ok.replace('- d :: sabab\n', ''), 'x'), /a-1/);
    assert.throws(() => parseBank(ok.replace('b :: sabab', 'b sabab'), 'x'), /ajratgichi/);
  });
});
