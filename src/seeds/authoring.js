// Seed ma'lumotlarini yozishni osonlashtiruvchi yordamchilar.

// Kod qatorlarini bitta matnga birlashtiradi: code('a', 'b') -> "a\nb"
const code = (...lines) => lines.join('\n');

// Kodni savol matniga ``` bloki sifatida qo'shadi
const fence = (src, lang = 'js') => '```' + lang + '\n' + src + '\n```';

// "Savol matni" + bo'sh qator + kod bloki
const withCode = (intro, src) => `${intro}\n\n${fence(src)}`;

module.exports = { code, fence, withCode };
