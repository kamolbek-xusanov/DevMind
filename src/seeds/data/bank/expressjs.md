# Express.js

@topic routing | Marshrutlar | Route, parametr va Router.
@topic middleware | Middleware | Tartib, next va global middleware.
@topic request-response | So'rov va javob | body, query, status va javob yuborish.
@topic error-handling | Xatolarni boshqarish | Xato middleware'i va async xatolar.
@topic auth-security | Autentifikatsiya va xavfsizlik | JWT, CORS, rate limit.

## exp-route-001 | routing | 1
`app.get('/users/:id', ...)` marshrutida `/users/42` so'rovi kelsa, 42 qayerdan olinadi?
+ `req.params.id` :: `:id` marshrut parametri, uning qiymati `req.params` ga tushadi.
- `req.query.id` :: Bu `?id=42` ko'rinishidagi query uchun.
- `req.body.id` :: Tana odatda POST yoki PUT so'rovida yuboriladi.
- `req.headers.id` :: Sarlavhalar URL'dan to'ldirilmaydi.
> `:nom` = `params`, `?nom=` = `query`.

## exp-route-002 | routing | 2
Quyidagi tartibda `/users/me` so'rovi qaysi ishlovchiga tushadi?
```js
app.get('/users/:id', byId);
app.get('/users/me', me);
```
+ `byId`, `id` qiymati `me` bo'ladi :: Express marshrutlarni yozilish tartibida tekshiradi va birinchi moslikda to'xtaydi.
- `me`, chunki u aniqroq yozilgan :: Express aniqlikni solishtirmaydi, faqat tartibga qaraydi.
- Ikkalasi ham ketma-ket ishlaydi :: Birinchisi `next()` chaqirmasa, ikkinchisiga o'tilmaydi.
- Hech biri, 404 qaytadi :: `/users/:id` bu yo'lga mos keladi.
> Aniq marshrutni parametrli marshrutdan oldin yoz.

## exp-route-003 | routing | 2
`express.Router()` nima uchun kerak?
+ Bog'liq marshrutlarni alohida modulga ajratish uchun :: Router o'z marshrut va middleware'lariga ega. U `app.use('/users', router)` bilan ulanadi.
- Har bir marshrutni alohida portda ochish uchun :: Router portga bog'lanmaydi, buni `listen` qiladi.
- So'rovlarni bir nechta serverga taqsimlash uchun :: Bu load balancer vazifasi.
- Frontend sahifalari orasida o'tish uchun :: Bu React Router kabi mijoz kutubxonasining ishi.
> Router katta ilovani modullarga bo'ladi.

## exp-route-004 | routing | 3
`app.use('/api', router)` ulangan va routerda `router.get('/items', h)` bor. `h` ichida `/api/items` so'rovi uchun `req.url` nimaga teng?
+ `/items` :: `app.use` ulangan prefiksni `req.url` dan olib tashlaydi. To'liq yo'l `req.originalUrl` da qoladi.
- `/api/items` :: Bu qiymat `req.originalUrl` da saqlanadi.
- `/api` :: Bu ulangan prefiks, u `req.baseUrl` da turadi.
- `items` :: Yo'l har doim `/` bilan boshlanadi.
> `originalUrl` = `baseUrl` + `url`.

## exp-mw-001 | middleware | 1
Middleware keyingi ishlovchiga o'tishi uchun nima qilishi kerak?
+ `next()` ni chaqirishi kerak :: `next()` boshqaruvni navbatdagi mos middleware yoki marshrutga beradi.
- `return true` yozishi kerak :: Express qaytgan qiymatga qarab o'tmaydi.
- `res.next()` ni chaqirishi kerak :: `res` obyektida bunday metod yo'q.
- `req.continue()` ni chaqirishi kerak :: `req` da bunday metod mavjud emas.
> Javob yubor yoki `next()` chaqir, uchinchi yo'l yo'q.

## exp-mw-002 | middleware | 2
Quyidagi kodda POST `/login` ichida `req.body` nega `undefined`?
```js
app.post('/login', login);
app.use(express.json());
```
+ JSON parser marshrutdan keyin ulangan :: Middleware yozilish tartibida ishlaydi. So'rov `login` ga parser ishlamasdan yetib boradi.
- `express.json()` faqat GET uchun ishlaydi :: U tanasi bor so'rovlar uchun, metodga cheklanmagan.
- `login` funksiyasi `async` qilib yozilmagan :: Tananing o'qilishi ishlovchi turiga bog'liq emas.
- POST so'rovida `req.query` ishlatilishi shart :: JSON tana `req.body` da bo'ladi, faqat parser oldin turishi kerak.
> Global middleware marshrutlardan oldin turadi.

## exp-mw-003 | middleware | 2
Faqat `/admin` bilan boshlanadigan yo'llarga tekshiruv qo'yish uchun qaysi yozuv to'g'ri?
+ `app.use('/admin', checkAdmin)` :: `use` yo'l prefiksini tekshiradi, shuning uchun `/admin/users` ham qamrab olinadi.
- `app.get('/admin', checkAdmin)` :: Bu faqat GET va aynan `/admin` yo'li uchun.
- `app.use(checkAdmin('/admin'))` :: Bu funksiyani darhol chaqirib, natijasini hamma yo'llarga ulaydi.
- `app.listen('/admin', checkAdmin)` :: `listen` serverni ishga tushiradi, middleware ulamaydi.
> `app.use(prefiks, mw)` prefiksning hamma ichki yo'llariga tegishli.

## exp-mw-004 | middleware | 3
Quyidagi middleware qanday xatoga olib keladi?
```js
function auth(req, res, next) {
  if (!req.user) res.status(401).json({ error: 'Kirish kerak' });
  next();
}
```
+ 401 yuborilgach ham keyingi ishlovchi ishlaydi :: `return` yo'q. Himoyalangan kod bajariladi va ikkinchi javob `ERR_HTTP_HEADERS_SENT` beradi.
- Foydalanuvchi bor bo'lsa ham 401 qaytadi :: Shart faqat `req.user` bo'lmaganda ishlaydi.
- `next()` hech qachon chaqirilmaydi :: U har doim, shu jumladan 401 dan keyin ham chaqiriladi.
- `res.status` zanjir qilib ishlatilgani uchun xato beradi :: `status()` `res` ni qaytaradi, zanjir to'g'ri.
> Javob yuborgandan keyin `return` yoz.

## exp-rr-001 | request-response | 1
Yangi resurs yaratilganda qaysi javob mos?
+ `res.status(201).json(item)` :: 201 Created yangi resurs yaratilganini bildiradi.
- `res.status(404).json(item)` :: 404 resurs topilmaganini bildiradi.
- `res.status(500).json(item)` :: 500 server xatosi uchun.
- `res.status(301).json(item)` :: 301 doimiy ko'chirilgan manzil uchun.
> Yaratildi = 201.

## exp-rr-002 | request-response | 2
`/items?page=2` so'rovida `req.query.page + 1` nimaga teng?
+ `21` satriga :: Query qiymatlari satr bo'lib keladi. `'2' + 1` satrlarni birlashtiradi.
- `3` soniga :: Express qiymatni songa aylantirmaydi, buni o'zing qilasan.
- `NaN` ga :: `+` satr bilan birlashtiradi, `NaN` hosil bo'lmaydi.
- `undefined` ga :: `page` URL'da berilgan.
> `query` va `params` qiymatlarini tekshir va turini aylantir.

## exp-rr-003 | request-response | 2
`res.send()` ikki marta chaqirilsa nima bo'ladi?
+ Ikkinchisi `ERR_HTTP_HEADERS_SENT` xatosini beradi :: Birinchi chaqiruvda sarlavhalar yuborilgan, ularni qayta o'rnatib bo'lmaydi.
- Mijoz ikkita alohida javob oladi :: Bitta so'rovga bitta javob beriladi.
- Ikkinchisi birinchisining matnini almashtiradi :: Yuborilgan javobni qaytarib bo'lmaydi.
- Ikkinchisi birinchisining oxiriga qo'shiladi :: `send` javobni yakunlaydi, unga qo'shib bo'lmaydi.
> Bitta so'rov, bitta javob.

## exp-rr-004 | request-response | 3
Mijoz juda katta JSON yuborib serverni sekinlashtirmasligi uchun nima qilinadi?
+ `express.json({ limit: '100kb' })` bilan hajm cheklanadi :: Chegaradan katta tana to'liq o'qilmasdan 413 xatosi bilan rad etiladi.
- `res.json()` o'rniga `res.send()` ishlatiladi :: Bu javobga tegishli, kiruvchi tanaga emas.
- `req.body` marshrut ichida `delete` qilinadi :: Bu paytda tana allaqachon xotiraga o'qilgan bo'ladi.
- `express.json()` marshrutdan keyin ulanadi :: Unda `req.body` umuman to'ldirilmaydi.
> Kiruvchi tana hajmini doim chekla.

## exp-err-001 | error-handling | 1
Express xato middleware'ini oddiy middleware'dan qanday ajratadi?
+ Parametrlar soni bo'yicha: u 4 ta parametr oladi :: `(err, req, res, next)` imzosi xato ishlovchini bildiradi. Parametr ishlatilmasa ham yozilishi shart.
- Funksiya nomi bo'yicha: u `errorHandler` deb atalishi kerak :: Nom ahamiyatsiz.
- Ulanish usuli bo'yicha: u `app.error()` bilan ulanadi :: Bunday metod yo'q, `app.use()` ishlatiladi.
- Joylashuvi bo'yicha: u faylda birinchi turishi kerak :: Aksincha, u marshrutlardan keyin turadi.
> Xato middleware'i: 4 parametr, eng oxirida.

## exp-err-002 | error-handling | 2
Middleware ichida xatoni markaziy ishlovchiga yuborish uchun nima yoziladi?
+ `next(err)` :: Argumentli `next` oddiy middleware'larni o'tkazib, xato ishlovchiga boradi.
- `next()` :: Argumentsiz `next` keyingi oddiy ishlovchiga o'tadi.
- `res.error(err)` :: `res` da bunday metod yo'q.
- `return err` :: Express qaytgan qiymatni e'tiborga olmaydi.
> Xato bo'lsa `next(err)`.

## exp-err-003 | error-handling | 3
Express 4 da `async` ishlovchi ichida xato chiqdi va `try/catch` yo'q. Nima bo'ladi?
+ Xato Express'ga yetmaydi, so'rov javobsiz qoladi :: Express 4 qaytgan Promise'ni kuzatmaydi. Express 5 da esa rad etilgan Promise avtomatik `next(err)` ga boradi.
- Xato avtomatik 500 javobiga aylanadi :: Bu xatti-harakat Express 5 dan boshlab bor.
- Xato 404 javobiga aylanadi :: 404 mos marshrut topilmaganda beriladi.
- Xato mijozga to'liq matni bilan yuboriladi :: Javob umuman yuborilmaydi.
> Express 4 da `async` xatosini `next` ga o'zing uzat.

## exp-err-004 | error-handling | 2
Production'da kutilmagan xato mijozga qanday qaytarilishi kerak?
+ 500 va umumiy xabar, tafsilot logda :: Stek va ichki yo'llar hujumchiga ma'lumot beradi, ular faqat logda turishi kerak.
- To'liq `err.stack` bilan 500, tuzatish oson bo'lishi uchun :: Stek ichki tuzilmani ochib beradi.
- `200` va bo'sh obyekt, mijoz qo'rqmasligi uchun :: Mijoz muvaffaqiyat deb o'ylaydi va xato yashirin qoladi.
- Javobsiz qoldirish, mijoz o'zi qayta urinadi :: So'rov taymautgacha osilib turadi.
> Mijozga qisqa xabar, logga to'liq tafsilot.

## exp-auth-001 | auth-security | 1
401 va 403 kodlarining farqi nima?
+ 401 kim ekaning noma'lum, 403 kimligi ma'lum, ruxsat yo'q :: 401 autentifikatsiya, 403 avtorizatsiya muammosini bildiradi.
- 401 server xatosi, 403 mijoz xatosi :: Ikkalasi ham 4xx, ya'ni mijoz tomoni.
- 401 sahifa topilmadi, 403 sahifa ko'chirildi :: Bu 404 va 301 ga tegishli.
- 401 faqat API uchun, 403 faqat brauzer uchun :: Kodlar mijoz turiga bog'liq emas.
> 401: tizimga kir. 403: kirgansan, lekin mumkin emas.

## exp-auth-002 | auth-security | 2
JWT payload'iga nimani yozish mumkin emas?
+ Foydalanuvchi parolini :: Payload shifrlanmagan, faqat Base64URL ko'rinishida. Token'ni olgan har kim uni o'qiy oladi.
- Foydalanuvchi identifikatorini :: Token kimga tegishli ekanini bilish uchun u kerak.
- Token'ning tugash vaqtini :: `exp` standart maydon va u yozilishi kerak.
- Foydalanuvchi rolini :: Rol maxfiy emas, imzo uni o'zgartirishdan himoya qiladi.
> JWT imzolangan, lekin shifrlanmagan.

## exp-auth-003 | auth-security | 2
CORS sozlamasi nimani boshqaradi?
+ Qaysi domenlardagi brauzer sahifasi javobni o'qiy olishini :: Server sarlavha yuboradi, cheklovni esa brauzer qo'llaydi.
- Qaysi foydalanuvchi tizimga kira olishini :: Bu autentifikatsiya vazifasi.
- Serverga daqiqasiga nechta so'rov kelishini :: Bu rate limiting vazifasi.
- So'rovlar shifrlangan kanalda yuborilishini :: Bu HTTPS vazifasi.
> CORS brauzer himoyasi, curl va server so'rovlarini to'xtatmaydi.

## exp-auth-004 | auth-security | 3
Express ilovasi Render kabi proxy ortida ishlaydi. IP bo'yicha rate limit hamma foydalanuvchini birga bloklayapti. Sabab nima?
+ `trust proxy` sozlanmagan, `req.ip` proxy manzilini beradi :: Hamma so'rov bitta IP'dan kelgandek ko'rinadi. Ishonchli proxy soni `app.set('trust proxy', 1)` bilan beriladi.
- Rate limit HTTPS bilan ishlamaydi, HTTP'ga o'tish kerak :: Hisoblash protokolga bog'liq emas.
- Express bir vaqtda faqat bitta IP bilan ishlaydi :: Bunday cheklov yo'q.
- Foydalanuvchilar bir xil JWT ishlatmoqda :: Cheklov token emas, IP bo'yicha qo'yilgan.
> Proxy ortida `trust proxy` ni aniq son bilan sozla.
