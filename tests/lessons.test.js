// Darsliklar: hamma yo'nalish va mavzu qamralganmi, misollar to'g'rimi, PDF'lar yangimi.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');
const execFile = promisify(require('node:child_process').execFile);
const { listSlugs, parseLesson } = require('../src/lessons/lessonParser');
const { pdfPath, sourceHash, readManifest } = require('../src/lessons/pdfFiles');
const categories = require('../src/seeds/data/categories');
const topics = require('../src/seeds/data/topics');

const lessons = listSlugs().map(parseLesson);

describe('darsliklar', () => {
  test('har bir ochiq yo\'nalishning darsligi bor', () => {
    assert.deepEqual(lessons.map((l) => l.slug), categories.filter((c) => c.isActive).map((c) => c.slug).sort());
  });

  test('PDF har bir darslikning oxirgi matnidan yasalgan (npm run lessons:build)', () => {
    assert.deepEqual(readManifest(), Object.fromEntries(lessons.map(({ slug }) => [slug, sourceHash(slug)])));
    for (const { slug } of lessons) assert.equal(fs.readFileSync(pdfPath(slug)).subarray(0, 5).toString(), '%PDF-');
  });

  for (const lesson of lessons) {
    test(`${lesson.slug}: hamma mavzu bor, har birida kod, xato va qoida`, () => {
      const expected = topics.filter((t) => t.categorySlug === lesson.slug).map((t) => t.slug);
      assert.deepEqual(lesson.topics.map((t) => t.slug), expected);
      for (const { slug, blocks } of lesson.topics) {
        for (const type of ['text', 'code', 'mistake', 'rule']) {
          assert.ok(blocks.some((b) => b.type === type), `${slug}: ${type} yo'q`);
        }
      }
    });

    test(`${lesson.slug}: misollar yozilgan natijani beradi`, async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lesson-'));
      try {
        const jobs = lesson.topics.flatMap(({ slug, blocks }) =>
          blocks.flatMap((block, i) => (block.run ? [{ slug, i, code: block.code, out: blocks[i + 1] }] : []))
        );
        await Promise.all(jobs.map(async ({ slug, i, code, out }) => {
          assert.equal(out?.lang, 'out', `${slug}: natija bloki yo'q`);
          const file = path.join(dir, `${slug}-${i}.cjs`);
          fs.writeFileSync(file, code);
          const { stdout } = await execFile(process.execPath, [file], { env: { ...process.env, NO_COLOR: '1' } });
          assert.equal(stdout.trimEnd(), out.code, slug);
        }));
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    });
  }
});
