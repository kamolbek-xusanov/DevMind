# Node.js
Bu darslik Node.js server qanday ishlashini tushuntiradi: modullar, event loop, fayllar, HTTP va xatolar.

## fundamentals
JavaScript avval faqat brauzerda ishlagan. **Node.js** Chrome'dagi V8 dvigatelini olib, unga fayl, tarmoq va jarayon bilan ishlash imkonini qo'shgan. Til o'sha JavaScript, lekin muhit boshqa: `window` va `document` yo'q, `process` va `fs` bor. Bunday muhit **runtime** deyiladi.

`process` obyekti ishlayotgan dastur haqida ma'lumot beradi. `process.env` da muhit o'zgaruvchilari turadi. Ularning hammasi satr, shuning uchun sonni o'zingiz aylantirasiz.

```js run
process.env.LIMIT = '20';                 // odatda .env faylidan keladi
console.log(process.env.LIMIT + 5);       // satrga qo'shildi
console.log(Number(process.env.LIMIT) + 5); // songa aylantirildi
```
```out
205
25
```

Dasturni tugatishning ikki yo'li bor:
- `process.exit(1)` jarayonni shu zahoti to'xtatadi. Yozilayotgan log yoki fayl uzilib qolishi mumkin.
- `process.exitCode = 1` faqat chiqish kodini belgilaydi. Qolgan ishlar tugagach, jarayon o'zi yopiladi.

! `if (process.env.DEBUG)` sharti `DEBUG=false` bo'lganda ham bajariladi, chunki `'false'` bo'sh bo'lmagan satr. `process.env.DEBUG === 'true'` deb yozing.
> Node.js til emas, muhit. `process.env` dagi hamma qiymat satr.

## modules
Kodni fayllarga bo'lsangiz, har bir fayl **modul** bo'ladi. CommonJS tizimida modul `module.exports` orqali beradi, `require()` orqali oladi.

```js
// math.js
const double = (n) => n * 2;
module.exports = { double };

// app.js
const { double } = require('./math');
console.log(double(4)); // 8
```

`exports` boshida `module.exports` ga ishora qiladigan oddiy o'zgaruvchi. `exports.double = ...` ishlaydi. `exports = ...` esa faqat shu o'zgaruvchini almashtiradi, tashqariga hech narsa chiqmaydi.

Modul kodi birinchi `require` da bir marta bajariladi va natija keshga tushadi. Keyingi fayllar o'sha tayyor obyektni oladi. Shuning uchun baza ulanishini bitta modulda ochib, hamma joyda ishlatish mumkin.

**ES Modules** ikkinchi tizim: `import` va `export`. U `package.json` dagi `"type": "module"` yoki `.mjs` kengaytmasi bilan yoqiladi. Unda `require`, `module` va `__dirname` yo'q.

```js
// ES Modules faylida papka yo'li
console.log(import.meta.dirname);
export const double = (n) => n * 2;
```

! CommonJS'dan ES Modules'ga o'tganda `__dirname` ishlatilgan joylar `ReferenceError` beradi. Ularni `import.meta.dirname` ga almashtiring.
> `module.exports` beradi, `require` oladi, kesh esa kodni bir marta bajaradi.

## event-loop
Node.js sizning JavaScript kodingizni **bitta oqimda** bajaradi. Fayl yoki tarmoq javobini kutayotganda u boshqa ishga o'tadi. Tayyor bo'lgan ishlarni navbatdan olib bajaradigan mexanizm **event loop** deyiladi.

Navbatlar tartibi:
1. Avval oddiy (sinxron) kod oxirigacha bajariladi.
2. Keyin `process.nextTick` navbati.
3. Keyin Promise navbati (microtask).
4. Shundan so'ng taymerlar va boshqa hodisalar.

```js run
setTimeout(() => console.log('4: taymer'), 0);
Promise.resolve().then(() => console.log('3: promise'));
process.nextTick(() => console.log('2: nextTick'));
console.log('1: oddiy kod');
```
```out
1: oddiy kod
2: nextTick
3: promise
4: taymer
```

Bu tartib CommonJS faylga tegishli.

Bitta oqim bo'lgani uchun og'ir hisob hammani to'xtatadi. Bitta foydalanuvchi uchun 3 soniyalik sikl ishlasa, qolganlarning so'rovi ham 3 soniya kutadi. CPU'ni band qiladigan ishni `worker_threads` orqali alohida oqimga chiqaring.

```js
const { Worker } = require('node:worker_threads');

const worker = new Worker('./resize.js', { workerData: { file: 'a.jpg' } });
worker.on('message', (result) => console.log('Tayyor:', result));
worker.on('error', (err) => console.error(err));
```

! Funksiyani `async` qilish og'ir hisobni alohida oqimga o'tkazmaydi. U baribir asosiy oqimni band qiladi.
> Kutish bepul, hisoblash esa hammani to'xtatadi.

## fs-streams
Faylni uch usulda o'qish mumkin:
- `fs.readFileSync` tugaguncha butun serverni to'xtatadi. U faqat dastur ishga tushayotganda mos.
- `await fs.promises.readFile` kutayotganda server boshqa so'rovlarni bajaradi. Lekin fayl to'liq xotiraga tushadi.
- **Stream** faylni bo'laklab o'tkazadi. Katta fayl ham kam xotira oladi.

```js
const fs = require('node:fs');
const { pipeline } = require('node:stream/promises');

async function sendVideo(res) {
  // Fayl bo'laklab o'qiladi va bo'laklab yuboriladi
  await pipeline(fs.createReadStream('video.mp4'), res);
}
```

`pipeline` xatoni ushlaydi va oqimlarni yopadi. U tezlikni ham moslaydi: qabul qiluvchi sekin bo'lsa, o'qish kutib turadi. Bu **backpressure** deyiladi. Qo'lda yozsangiz, `write()` qaytargan `false` ga qarang. U ichki bufer to'lganini aytadi, `drain` hodisasini kutib, keyin davom etasiz.

**Buffer** xom baytlar ketma-ketligi. Belgi soni va bayt soni har doim teng emas: UTF-8 da lotin harfi 1 bayt, kirill harfi 2 bayt, `’` kabi maxsus belgi 3 bayt oladi.

```js run
const word = 'Дом';
console.log(word.length);              // belgilar
console.log(Buffer.from(word).length); // baytlar
```
```out
3
6
```

! `Content-Length` ga `text.length` yozish kirill matnini yarmida uzib qo'yadi. `Buffer.byteLength(text)` ishlating.
> Kichik fayl uchun `readFile`, katta fayl uchun `pipeline`.

## http
`http` moduli server ochadi. Har bir so'rovda ikki obyekt keladi: `req` (kelgan so'rov) va `res` (siz yuboradigan javob).

```js
const http = require('node:http');

http.createServer((req, res) => {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ ok: true })); // javobni tugatadi
}).listen(3000);
```

`res.end()` javob tugaganini bildiradi. Har bir shart tarmog'ida u chaqirilishi kerak. Bitta tarmoqda unutilsa, mijoz natija kutib osilib qoladi.

`req` ham oqim. So'rov tanasi tayyor obyekt bo'lib kelmaydi, uni bo'laklardan yig'asiz:

```js
async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
```

Boshqa serverga so'rov yuborganda vaqt chegarasini qo'ying. Aks holda javob bermayotgan server sizning so'rovlaringizni ham ushlab turadi.

```js
const res = await fetch('https://api.example.com/rates', {
  signal: AbortSignal.timeout(3000), // 3 soniyadan keyin bekor bo'ladi
});
```

! `fetch` 404 va 500 javoblarda xato tashlamaydi. `res.ok` ni o'zingiz tekshiring.
> Har bir so'rovga bitta `end()`, har bir tashqi chaqiruvga bitta taymaut.

## errors-security
**Maxfiy kalitlar.** Token va parol kodga yozilmaydi. Ular muhit o'zgaruvchilarida turadi, mahalliy `.env` fayli esa `.gitignore` ga qo'shiladi.

**Kutilmagan xato.** `uncaughtException` hech kim ushlamagan xatoni bildiradi. Bu paytda dastur xotirasi qaysi holatda qolgani noma'lum. Xatoni yozib oling, jarayonni tugating, platforma uni qayta yoqadi.

```js
process.on('uncaughtException', (err) => {
  console.error('Kutilmagan xato:', err);
  process.exit(1);
});
```

**Fayl yo'llari.** Foydalanuvchi yuborgan nomga ishonmang. U `../../.env` yozsa, papkadan tashqariga chiqadi.

```js run
const path = require('node:path');
const root = path.resolve('/app/files');

function safePath(name) {
  const full = path.resolve(root, name);
  if (!full.startsWith(root + path.sep)) throw new Error('Ruxsat yo\'q');
  return full;
}

console.log(safePath('kitob.pdf'));
try { safePath('../.env'); } catch (e) { console.log(e.message); }
```
```out
/app/files/kitob.pdf
Ruxsat yo'q
```

**Toza to'xtash.** Platforma yangi versiyani qo'yganda eskisiga `SIGTERM` yuboradi. Tartib: yangi so'rov olmang, boshlanganini tugating, bazani uzing.

```js
process.on('SIGTERM', () => {
  server.close(async () => {    // boshlangan so'rovlar tugashini kutadi
    await mongoose.disconnect();
    process.exitCode = 0;
  });
});
```

! Avval bazani uzib, keyin serverni yopsangiz, oxirgi so'rovlar xato oladi.
> Tashqaridan kelgan har bir qiymatni tekshiring.
