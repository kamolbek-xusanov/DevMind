// Oddiy logger: vaqt + daraja + xabar. Token va baza paroli logga tushmaydi.
const { format } = require('util');

const SECRETS = [
  [/\d{6,}:[A-Za-z0-9_-]{30,}/g, '[token]'],
  [/(mongodb(?:\+srv)?:\/\/)[^@\s/]+@/g, '$1[maxfiy]@'],
];

const redact = (text) => SECRETS.reduce((t, [pattern, to]) => t.replace(pattern, to), text);

// Oxirgi xatolar admin paneli uchun (jarayon qayta yonganda tozalanadi)
const recentErrors = [];

function write(stream, level, args) {
  const message = redact(format(...args));
  stream(`[${new Date().toISOString()}] ${level} ${message}`);
  if (level === 'ERROR') {
    recentErrors.push({ at: new Date(), message: message.split('\n')[0] });
    if (recentErrors.length > 20) recentErrors.shift();
  }
}

module.exports = {
  redact,
  recentErrors,
  info: (...args) => write(console.log, 'INFO ', args),
  warn: (...args) => write(console.warn, 'WARN ', args),
  error: (...args) => write(console.error, 'ERROR', args),
};
