// Darslik matnlaridan PDF tayyorlaydi: npm run lessons:build [slug ...]
// Kompyuterdagi Chrome yoki Edge ishlatiladi. Topilmasa, yo'lini CHROME_PATH da bering.
// Bot bu faylni ishlatmaydi: u tayyor PDF'larni yuboradi.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { promisify } = require('util');
const execFile = promisify(require('child_process').execFile);
const { escapeHtml } = require('../utils/html');
const { listSlugs, parseLesson } = require('./lessonParser');
const { PDF_DIR, pdfPath, sourceHash, readManifest, MANIFEST } = require('./pdfFiles');
const topics = require('../seeds/data/topics');

const CHROME = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => p && fs.existsSync(p));

// `kod` va **qalin**. Avval kod ajratiladi: uning ichidagi ** belgisi o'zgarmaydi
const inline = (text) =>
  text
    .split(/(`[^`]+`)/)
    .map((part) =>
      part.length > 2 && part.startsWith('`') && part.endsWith('`')
        ? `<code>${escapeHtml(part.slice(1, -1))}</code>`
        : escapeHtml(part)
    )
    .join('')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

// Izohlarni kulrang qiladi. "https://" izoh deb olinmaydi
const COMMENT = { sql: /(^|\s)(--\s.*)$/, bash: /(^|\s)(#\s.*)$/, text: null, out: null, json: null };
function highlight(code, lang) {
  const pattern = lang in COMMENT ? COMMENT[lang] : /(^|\s)(\/\/\s.*|\{?\/\*.*\*\/\}?)$/;
  return code
    .split('\n')
    .map((line) => {
      const m = pattern && line.match(pattern);
      if (!m) return escapeHtml(line);
      const at = m.index + m[1].length;
      return `${escapeHtml(line.slice(0, at))}<i>${escapeHtml(line.slice(at))}</i>`;
    })
    .join('\n');
}

const RENDER = {
  text: (b) => `<p>${inline(b.text)}</p>`,
  list: (b) => {
    const tag = b.ordered ? 'ol' : 'ul';
    return `<${tag}>${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${tag}>`;
  },
  code: (b) =>
    b.lang === 'out'
      ? `<div class="out"><span>Natija</span><pre>${escapeHtml(b.code)}</pre></div>`
      : `<pre class="code">${highlight(b.code, b.lang)}</pre>`,
  mistake: (b) => `<div class="note mistake"><b>Ko'p uchraydigan xato</b>${inline(b.text)}</div>`,
  rule: (b) => `<div class="note rule"><b>Eslab qoling</b>${inline(b.text)}</div>`,
};
const render = (blocks) => blocks.map((b) => RENDER[b.type](b)).join('\n');

const STYLE = `
@page { size: A5; margin: 14mm 12mm; }
* { box-sizing: border-box; }
body { font: 10.5pt/1.5 'Noto Sans', 'Segoe UI', Arial, sans-serif; color: #1c2430; margin: 0; }
h1 { font-size: 24pt; line-height: 1.15; margin: 0 0 3mm; }
h2 { font-size: 16pt; line-height: 1.25; margin: 0 0 3mm; padding-bottom: 2mm; border-bottom: 1px solid #c9d1dc; }
.brand { color: #1f5fbf; font-weight: 700; margin-bottom: 2mm; }
section { margin-top: 10mm; } .toc + section { break-before: page; margin-top: 0; } h2 { break-after: avoid; }
p, ul, ol { margin: 0 0 2.6mm; } ul, ol { padding-left: 5.5mm; } li { margin-bottom: .8mm; }
.toc { margin-top: 6mm; } .toc ol { padding-left: 8mm; } .toc a { color: #1f5fbf; text-decoration: none; }
code, pre { font-family: 'DejaVu Sans Mono', Consolas, Menlo, monospace; }
code { font-size: .86em; background: #eef1f5; padding: .1em .3em; border-radius: 3px; overflow-wrap: anywhere; }
pre { margin: 0; font-size: 7.6pt; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
pre.code { background: #f4f6f9; border: 1px solid #dbe1e9; border-radius: 4px; padding: 2.5mm 3mm; margin-bottom: 3mm; break-inside: avoid; }
pre i { color: #5d6b7c; font-style: normal; }
.code:has(+ .out) { margin-bottom: 0; border-radius: 4px 4px 0 0; break-after: avoid; }
.out { border: 1px solid #dbe1e9; border-top: 0; border-radius: 0 0 4px 4px; padding: 1.8mm 3mm; margin-bottom: 3mm; break-inside: avoid; }
.out span { font-size: 7.5pt; color: #5d6b7c; }
.note { border-radius: 4px; padding: 2.2mm 3mm; margin-bottom: 2.6mm; break-inside: avoid; }
.note > b:first-child { display: block; font-size: 9pt; }
.mistake { background: #fdf0ee; } .mistake > b:first-child { color: #a8321f; }
.rule { background: #eaf4ee; } .rule > b:first-child { color: #1f6b42; }`;

function toHtml(lesson) {
  const names = new Map(topics.filter((t) => t.categorySlug === lesson.slug).map((t) => [t.slug, t.name]));
  const toc = lesson.topics.map((t) => `<li><a href="#${t.slug}">${escapeHtml(names.get(t.slug))}</a></li>`).join('');
  const body = lesson.topics
    .map((t, i) => `<section id="${t.slug}"><h2>${i + 1}. ${escapeHtml(names.get(t.slug))}</h2>${render(t.blocks)}</section>`)
    .join('\n');
  return `<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8"><title>${escapeHtml(lesson.title)} darslik</title><style>${STYLE}</style></head>
<body><div class="brand">DevMind darslik</div><h1>${escapeHtml(lesson.title)}</h1>${render(lesson.intro)}
<div class="toc"><b>Mavzular</b><ol>${toc}</ol></div>${body}</body></html>`;
}

async function buildOne(slug, dir) {
  const html = path.join(dir, `${slug}.html`);
  fs.writeFileSync(html, toHtml(parseLesson(slug)));
  await execFile(CHROME, [
    '--headless', '--disable-gpu', '--no-pdf-header-footer',
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), // Linux'da root ostida shart
    `--user-data-dir=${path.join(dir, slug)}`,
    `--print-to-pdf=${pdfPath(slug)}`,
    `file://${html.replace(/\\/g, '/').replace(/^(?=[A-Za-z]:)/, '/')}`,
  ]);
}

async function main() {
  if (!CHROME) throw new Error("Chrome topilmadi. Yo'lini CHROME_PATH da bering.");
  const all = listSlugs();
  const slugs = process.argv.length > 2 ? process.argv.slice(2) : all;
  const unknown = slugs.filter((s) => !all.includes(s));
  if (unknown.length) throw new Error(`Bunday darslik yo'q: ${unknown.join(', ')}`);

  fs.mkdirSync(PDF_DIR, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devmind-lessons-'));
  try {
    const manifest = readManifest();
    const queue = [...slugs];
    const worker = async () => {
      for (let slug = queue.shift(); slug; slug = queue.shift()) {
        await buildOne(slug, dir);
        manifest[slug] = sourceHash(slug);
        console.log(`${slug}: ${Math.round(fs.statSync(pdfPath(slug)).size / 1024)} KB`);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
    fs.writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
