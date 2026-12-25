# Node.js

@topic fundamentals | Node.js asoslari | Runtime, process va muhit o'zgaruvchilari.
@topic modules | Modullar | CommonJS, ES Modules va modul keshi.
@topic event-loop | Event Loop va oqimlar | Fazalar, nextTick va worker threads.
@topic fs-streams | Fayl tizimi, Streams va Buffer | Fayllar, oqimlar va ikkilik ma'lumot.
@topic http | HTTP server | Node.js http moduli va so'rovlar.
@topic errors-security | Xatolar, xavfsizlik va unumdorlik | Ishonchli server yozish.

## node-fund-001 | fundamentals | 1
Node.js nima?
+ V8 ustida JavaScript'ni brauzerdan tashqarida bajaradigan muhit :: Node.js V8 dvigateli va fayl, tarmoq kabi tizim API'larini birlashtiradi.
- Server yozish uchun mo'ljallangan alohida dasturlash tili :: Til JavaScript'ning o'zi, Node.js uni bajaradigan muhit.
- Express kabi tayyor marshrutlarga ega bo'lgan web framework :: Framework'lar Node.js ustida ishlaydi.
- Brauzer oynasini serverda ochib beradigan dastur :: Node.js'da oyna, DOM va `window` yo'q.
> Node.js til ham, framework ham emas, u runtime.

## node-fund-002 | fundamentals | 1
`process.env.PORT` qiymatining turi qanday bo'ladi, agar u `3000` qilib berilgan bo'lsa?
+ `string` :: Muhit o'zgaruvchilari har doim satr. Son kerak bo'lsa `Number(process.env.PORT)` yoziladi.
- `number` :: Node.js qiymatni avtomatik songa aylantirmaydi.
- `object` :: `process.env` obyekt, uning maydonlari esa satr.
- `undefined` :: O'zgaruvchi berilgan, shuning uchun qiymat bor.
> `process.env` dagi hamma qiymat satr.

## node-fund-003 | fundamentals | 2
`process.exitCode = 1` bilan `process.exit(1)` farqi nima?
+ Birinchisi qolgan ishlar tugashini kutadi, ikkinchisi darhol to'xtatadi :: `exitCode` faqat chiqish kodini belgilaydi, jarayon event loop bo'shaganda tugaydi. `exit()` esa kutilayotgan yozuvlarni uzib qo'yishi mumkin.
- Birinchisi faqat testlarda, ikkinchisi faqat serverda ishlaydi :: Ikkalasi ham har qanday Node.js jarayonida ishlaydi.
- Birinchisi jarayonni qayta yoqadi, ikkinchisi butunlay o'chiradi :: Hech biri jarayonni qayta ishga tushirmaydi.
- Ular orasida farq yo'q, biri ikkinchisining qisqa yozuvi :: Tugash vaqti farq qiladi.
> Ishni yo'qotmaslik uchun `exitCode`, darhol chiqish uchun `exit()`.

## node-mod-001 | modules | 1
CommonJS'da funksiyani boshqa faylga berish uchun nima yoziladi?
+ `module.exports = fn` :: `require()` aynan `module.exports` qiymatini qaytaradi.
- `export default fn` :: Bu ES Modules sintaksisi, CommonJS faylda `SyntaxError` beradi.
- `exports = fn` :: Bu faqat lokal o'zgaruvchini almashtiradi, `module.exports` o'zgarmaydi.
- `require.exports = fn` :: `require` funksiyasida bunday vazifa yo'q.
> CommonJS: `module.exports` va `require`.

## node-mod-002 | modules | 2
Bitta modul ikki faylda `require` qilinsa, uning kodi necha marta bajariladi?
+ Bir marta, keyin keshdan olinadi :: Birinchi `require` natijasi `require.cache` ga yoziladi. Keyingi chaqiruvlar shu obyektni qaytaradi.
- Ikki marta, har fayl uchun alohida :: Yo'l bir xil bo'lsa, kesh qayta bajarishga yo'l qo'ymaydi.
- Har bir so'rovda qaytadan :: Modul yuklanishi HTTP so'rovlarga bog'liq emas.
- Bajarilmaydi, faqat eksport nomlari o'qiladi :: CommonJS eksportni bilish uchun kodni bajarishi shart.
> Modul bir marta bajariladi, shuning uchun u singleton kabi ishlaydi.

## node-mod-003 | modules | 3
`package.json` da `"type": "module"` turibdi. `.js` faylda `__dirname` ishlatilsa nima bo'ladi?
+ `ReferenceError` chiqadi :: ES Modules'da `__dirname` yo'q. O'rniga `import.meta.dirname` yoki `import.meta.url` ishlatiladi.
- Bo'sh satr qaytadi :: O'zgaruvchi umuman e'lon qilinmagan, qiymati ham yo'q.
- Odatdagidek joriy papka yo'li qaytadi :: U faqat CommonJS o'ramida beriladi.
- `SyntaxError` chiqadi :: Yozuv sintaksis jihatdan to'g'ri, xato bajarilishda chiqadi.
> ESM'da `__dirname` va `require` tayyor holda yo'q.

## node-loop-001 | event-loop | 2
Quyidagi kod nima chiqaradi?
```js run
Promise.resolve().then(() => console.log('promise'));
process.nextTick(() => console.log('tick'));
console.log('sync');
```
CommonJS faylda ishlaydi.
+ `sync tick promise` :: Sinxron kod tugagach avval `nextTick` navbati, keyin Promise microtask'lari bajariladi.
- `sync promise tick` :: `nextTick` navbati Promise navbatidan oldin bo'shatiladi.
- `tick sync promise` :: `nextTick` ham joriy sinxron kod tugashini kutadi.
- `promise tick sync` :: Hech bir callback sinxron koddan oldin ishlamaydi.
> CommonJS'da: sinxron kod, `nextTick`, Promise.

## node-loop-002 | event-loop | 2
So'rov ichida 5 soniyalik og'ir hisob (CPU) bajarilyapti. Boshqa foydalanuvchilar nima sezadi?
+ Ularning so'rovlari shu hisob tugaguncha kutadi :: JavaScript bitta asosiy oqimda ishlaydi. U band bo'lsa, event loop boshqa callback'larga o'ta olmaydi.
- Ular hech narsa sezmaydi, Node.js har so'rovga oqim ochadi :: Node.js har so'rov uchun alohida oqim yaratmaydi.
- Ularning ulanishi darhol xato bilan yopiladi :: Ulanish kutadi, faqat taymaut bo'lsa uzilishi mumkin.
- Ular sekinroq, lekin parallel javob oladi :: Asosiy oqimdagi kod parallel bajarilmaydi.
> Asosiy oqimni bloklama: og'ir hisobni worker'ga ber.

## node-loop-003 | event-loop | 3
Rasm hajmini JavaScript'da hisoblash CPU'ni band qilyapti. Eng mos yechim qaysi?
+ `worker_threads` orqali alohida oqimga chiqarish :: Worker o'z event loop'iga ega va hisob asosiy oqimni to'sib qo'ymaydi.
- Funksiyani `async` qilib e'lon qilish :: `async` kodni boshqa oqimga o'tkazmaydi, hisob asosiy oqimda qoladi.
- Hisobni `Promise` konstruktori ichiga olish :: Konstruktor funksiyasi sinxron bajariladi va oqimni bloklaydi.
- Hisobni `process.nextTick` ga qo'yish :: Callback baribir asosiy oqimda ishlaydi.
> `async` I/O uchun, `worker_threads` CPU uchun.

## node-fs-001 | fs-streams | 1
Serverda so'rov ichida faylni o'qish uchun qaysi usul mos?
+ `await fs.promises.readFile(path)` :: O'qish fonda bajariladi va event loop boshqa so'rovlarga xizmat qilaveradi.
- `fs.readFileSync(path)` :: Fayl o'qilguncha butun jarayon to'xtab turadi.
- `require(path)` :: U modul yuklash uchun, natijani keshlaydi va matn faylni kod deb o'qiydi.
- `JSON.parse(path)` :: U matnni tahlil qiladi, faylni ochmaydi.
> So'rov ichida `Sync` metodlardan foydalanma.

## node-fs-002 | fs-streams | 2
2 GB faylni foydalanuvchiga xotirani to'ldirmasdan yuborish uchun nima ishlatiladi?
+ `pipeline(fs.createReadStream(file), res)` :: Fayl bo'laklab o'qiladi va yuboriladi. `pipeline` xato bo'lsa oqimlarni ham yopadi.
- `res.end(await readFile(file))` :: Butun fayl avval xotiraga yuklanadi.
- `res.end(readFileSync(file))` :: Xotira ham to'ladi, event loop ham bloklanadi.
- `res.write(file)` :: Bu fayl mazmunini emas, uning yo'lini matn qilib yuboradi.
> Katta ma'lumot uchun stream, xatoni boshqarish uchun `pipeline`.

## node-fs-003 | fs-streams | 2
Quyidagi kod nima chiqaradi?
```js run
const text = "o‘";
console.log(text.length, Buffer.from(text).length);
```
Matnda `o` harfi va U+2018 belgisi bor.
+ `2 4` :: `length` UTF-16 birliklarini sanaydi: 2 ta. UTF-8'da `o` 1 bayt, U+2018 esa 3 bayt.
- `2 2` :: ASCII'dan tashqaridagi belgi UTF-8'da bir baytga sig'maydi.
- `4 4` :: Satr uzunligi baytda o'lchanmaydi.
- `1 4` :: Apostrof alohida belgi, u `o` bilan birlashmaydi.
> Satr uzunligi va bayt soni har doim ham teng emas.

## node-fs-004 | fs-streams | 3
Yozish oqimida `stream.write(chunk)` `false` qaytardi. Bu nimani bildiradi?
+ Ichki bufer to'ldi, `drain` hodisasini kutish kerak :: Bu backpressure signali. Yozishda davom etilsa, ma'lumot xotirada to'planadi.
- Bo'lak yozilmadi, uni qaytadan yuborish kerak :: Bo'lak qabul qilingan, qayta yuborilsa takrorlanadi.
- Oqim xato bilan yopildi, yangisini ochish kerak :: Xato `error` hodisasi orqali bildiriladi.
- Yozish tugadi, endi `end()` chaqirish kerak :: Tugash `finish` hodisasi bilan bildiriladi.
> `write()` `false` bersa, `drain` ni kut.

## node-http-001 | http | 1
Quyidagi serverda `res.end()` chaqirilmasa nima bo'ladi?
```js
http.createServer((req, res) => {
  res.statusCode = 200;
}).listen(3000);
```
+ Mijoz javobni kutib qoladi :: `end()` javob tugaganini bildiradi. Usiz ulanish ochiq turadi va oxiri taymaut bo'ladi.
- Mijoz bo'sh 200 javobini darhol oladi :: Sarlavhalar ham hali yuborilmagan bo'ladi.
- Server xato berib to'xtaydi :: Node.js buni xato deb hisoblamaydi.
- Mijoz avtomatik 500 javobini oladi :: Node.js o'zicha 500 yubormaydi.
> Har bir so'rov javob bilan yakunlansin.

## node-http-002 | http | 2
`http` moduli serverida POST tanasi (body) qanday olinadi?
+ `req` oqimidan bo'laklab o'qiladi :: `req` o'qish oqimi. Bo'laklar yig'iladi va keyin, masalan, `JSON.parse` qilinadi.
- `req.body` maydonidan tayyor holda olinadi :: Bu maydonni Express'dagi parser yaratadi, `http` modulida u yo'q.
- `req.url` satridan ajratib olinadi :: URL'da yo'l va query bor, tana yo'q.
- `req.headers.body` sarlavhasidan olinadi :: Tana sarlavhalar ichida yuborilmaydi.
> `req` stream, tanani o'zing yig'asan yoki parser ishlatasan.

## node-http-003 | http | 3
Server tashqi API'ga so'rov yuboradi va u ba'zan javobsiz osilib qoladi. Eng to'g'ri himoya qaysi?
+ `fetch(url, { signal: AbortSignal.timeout(5000) })` :: 5 soniyadan keyin so'rov bekor qilinadi va xatoni boshqarish mumkin bo'ladi.
- `await fetch(url)` ni `try/catch` ichiga olish :: Javobsiz so'rov xato bermaydi, `catch` ishga tushmaydi.
- `setTimeout(() => fetch(url), 5000)` :: Bu so'rovni kechiktiradi, uni cheklamaydi.
- `fetch(url)` ni `await` qilmasdan qoldirish :: So'rov osilib turaveradi, xatosi ham yo'qoladi.
> Har bir tashqi so'rovga taymaut qo'y.

## node-err-001 | errors-security | 1
Maxfiy kalitlarni (token, parol) loyihada qayerda saqlash kerak?
+ Muhit o'zgaruvchilarida, `.env` esa `.gitignore` da :: Kalit kodga tushmaydi va har muhitda alohida qiymat berish mumkin.
- Kod ichidagi alohida `config.js` faylida :: Fayl GitHub'ga chiqsa, kalit hammaga ochiladi.
- README faylidagi sozlash bo'limida :: README ochiq hujjat, unda faqat nomlar yoziladi.
- `package.json` ning `config` bo'limida :: Bu fayl ham repozitoriyga tushadi.
> Kalit kodda emas, muhitda.

## node-err-002 | errors-security | 2
`uncaughtException` yuz bergandan keyin server uchun xavfsiz yo'l qaysi?
+ Xatoni logga yozib, jarayonni qayta yoqish :: Bunday xatodan keyin dastur holati noma'lum. Yangi jarayon toza holatdan boshlaydi.
- Xatoni logga yozib, odatdagidek ishlashda davom etish :: Buzilgan holatda ma'lumot noto'g'ri yozilishi mumkin.
- Xatoni yashirib, bo'sh ishlovchi qo'shib qo'yish :: Muammo ko'rinmay qoladi va takrorlanadi.
- Barcha funksiyalarni `try/catch` ichida qayta chaqirish :: Qayta chaqirish takroriy yozuv yaratishi mumkin.
> Kutilmagan xato: log, toza to'xtash, qayta ishga tushish.

## node-err-003 | errors-security | 2
Foydalanuvchi yuborgan fayl nomini quyidagicha ishlatish nega xavfli?
```js
fs.readFile('./uploads/' + req.query.name, cb);
```
+ Papkadan tashqaridagi fayl o'qilishi mumkin :: `../` yo'lni yuqoriga ko'taradi. Bu path traversal hujumi. Yo'lni `path.resolve` qilib, `uploads` ichida ekanini tekshirish kerak.
- Fayl nomi uzun bo'lsa, SQL injection yuz beradi :: Bu yerda SQL so'rov yo'q.
- `readFile` faylni o'qib bo'lgach o'chirib yuboradi :: Bu metod faqat o'qiydi.
- Satr qo'shish event loop'ni bloklab qo'yadi :: Qisqa satrni qo'shish sezilarli vaqt olmaydi.
> Foydalanuvchidan kelgan yo'lga ishonma.

## node-err-004 | errors-security | 3
SIGTERM kelganda HTTP serverni to'g'ri to'xtatish tartibi qanday?
+ Kirishni yopish, ishni tugatish, bazani uzish :: Avval yangi ulanishlar yopiladi. `server.close()` boshlangan so'rovlarni kutadi. Baza esa ular tugagach uziladi.
- Bazani uzish, keyin joriy so'rovlarni tugatish, oxirida serverni yopish :: Joriy so'rovlar bazasiz qolib, xato beradi.
- Darhol `process.exit(0)` chaqirish, qolganini tizim bajaradi :: Boshlangan so'rovlar yarimda uziladi.
- Signalni e'tiborsiz qoldirish, platforma o'zi kutadi :: Platforma muddat tugagach jarayonni SIGKILL bilan o'ldiradi.
> Avval kirishni yop, keyin ishni tugat, oxirida resurslarni uz.
