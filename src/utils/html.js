// Telegram'ning HTML rejimida faqat shu 3 belgi maxsus.
// Foydalanuvchi ismiga "<b>" yozib qo'ysa, xabar buzilmasligi uchun kerak.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

module.exports = { escapeHtml };
