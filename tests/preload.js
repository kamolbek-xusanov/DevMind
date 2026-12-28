// Faqat e2e test uchun: haqiqiy src/index.js Telegram o'rniga lokal soxta serverga ulanadi.
// Windows'da child.kill('SIGTERM') jarayonni darhol o'ldiradi, to'xtash kodi ishlamaydi.
// Shuning uchun u yerda test signalni IPC xabari qilib yuboradi (helpers.js: stopChild).
process.on('message', (signal) => process.emit(signal));
process.channel?.unref();

const Module = require('module');
const load = Module._load;
let patched;
Module._load = function (request, ...rest) {
  // Test sekundiga o'nlab tugma bosadi. Rate limit alohida (unit.test.js) tekshiriladi.
  if (request.endsWith('/rateLimit')) return () => (ctx, next) => next();
  const real = load.call(this, request, ...rest);
  if (request !== 'grammy') return real;
  patched ||= {
    ...real,
    Bot: class extends real.Bot {
      constructor(token) {
        super(token, { client: { apiRoot: process.env.FAKE_TELEGRAM } });
      }
    },
  };
  return patched;
};
