// Tayyor PDF'lar qayerda va qaysi matndan yasalgan.
// manifest.json: slug -> matn hash'i. Matn o'zgarib, PDF yangilanmay qolsa, test buni ushlaydi.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PDF_DIR = path.join(__dirname, 'pdf');
const MANIFEST = path.join(PDF_DIR, 'manifest.json');

const pdfPath = (slug) => path.join(PDF_DIR, `${slug}.pdf`);

// Windows'da Git qator oxirini \r\n qilishi mumkin, hash bundan o'zgarmasligi kerak
function sourceHash(slug) {
  const text = fs.readFileSync(path.join(__dirname, 'text', `${slug}.md`), 'utf8').replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
}

const readManifest = () => (fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {});

module.exports = { PDF_DIR, MANIFEST, pdfPath, sourceHash, readManifest };
