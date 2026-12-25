// Buyruq fayllari uchun: sozlama xato bo'lsa, "stack trace" o'rniga aniq xabar chiqaradi
module.exports = function loadConfig() {
  try {
    return require('./env');
  } catch (err) {
    console.error(`Sozlama xatosi: ${err.message}`);
    return process.exit(1);
  }
};
