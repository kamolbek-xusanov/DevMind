# Express.js
Bu darslik Express serverining to'rt qismini tushuntiradi: marshrut, middleware, javob va xato. Oxirida himoya qoidalari bor.

## routing
**Marshrut** metod va manzilni funksiyaga bog'laydi. Manzildagi `:nom` o'zgaruvchi qism, uning qiymati `req.params` ga tushadi. `?` dan keyingi qism esa `req.query` da bo'ladi.

```js
// GET /books/15?lang=uz
app.get('/books/:bookId', (req, res) => {
  console.log(req.params.bookId); // '15'  (satr)
  console.log(req.query.lang);    // 'uz'
  res.json({ ok: true });
});
```

Express marshrutlarni yozilgan tartibda tekshiradi va birinchi mosini oladi. Shuning uchun aniq manzil o'zgaruvchili manzildan oldin turadi.

```js
app.get('/books/new', showForm);     // avval aniq manzil
app.get('/books/:bookId', showBook); // keyin umumiysi
```

Marshrutlar ko'paysa, ularni `express.Router()` bilan alohida faylga ajratasiz.

```js
// routes/books.js
const router = require('express').Router();
router.get('/:bookId', showBook);
module.exports = router;

// app.js
app.use('/books', require('./routes/books'));
```

Router ulangan manzil (`/books`) ichkarida kesib tashlanadi. `/books/15` so'rovida router ichidagi `req.url` `/15` bo'ladi. To'liq manzil `req.originalUrl` da, kesilgan qism `req.baseUrl` da turadi.

! Router ichida `/books` ni yana yozsangiz, manzil `/books/books/:bookId` bo'lib qoladi.
> Aniq marshrut yuqorida, o'zgaruvchili marshrut pastda.

## middleware
**Middleware** so'rov va javob orasida turadigan funksiya. U uchta parametr oladi: `req`, `res`, `next`. U ikki ishdan birini qiladi: `next()` bilan keyingisiga o'tkazadi yoki o'zi javob beradi.

```js
function logger(req, res, next) {
  console.log(req.method, req.url);
  next(); // chaqirilmasa, so'rov shu yerda osilib qoladi
}
app.use(logger);
```

Tartib muhim. `express.json()` so'rov tanasini o'qib, `req.body` ni to'ldiradi. U marshrutdan oldin turishi kerak.

```js
app.use(express.json());         // 1. tanani o'qiydi
app.post('/books', createBook);  // 2. req.body tayyor
```

Middleware'ni faqat bitta bo'limga ham qo'yasiz: `app.use('/reports', checkManager)`. U `/reports` va uning ichidagi hamma manzilga ishlaydi.

Javob bergan middleware `next()` ni chaqirmasligi kerak. `return` yozing:

```js
function requireKey(req, res, next) {
  if (!req.get('x-api-key')) {
    return res.status(401).json({ error: 'Kalit yo\'q' }); // shu yerda tugadi
  }
  next();
}
```

! `return` unutilsa, javob ketgandan keyin ham himoyalangan funksiya ishlaydi.
> Middleware yo `next()` chaqiradi, yo javob beradi. Ikkalasini birga qilmaydi.

## request-response
Javobda holat kodi va ma'lumot ketadi:

```js
app.post('/books', async (req, res) => {
  const book = await Book.create(req.body);
  res.status(201).json(book); // 201: yangi resurs yaratildi
});
```

- `res.json(obj)` JSON yuboradi.
- `res.send(matn)` matn yoki HTML yuboradi.
- `res.status(204).end()` tanasiz javob beradi.

`req.query` va `req.params` dagi qiymatlar satr. Hisoblashdan oldin songa aylantiring.

```js run
const query = { limit: '10' };        // req.query shunday keladi
console.log(query.limit + 5);         // satrlar ulandi
console.log(Number(query.limit) + 5); // sonlar qo'shildi
```
```out
105
15
```

Bitta so'rovga bitta javob beriladi. Ikkinchi `res.json()` yoki `res.send()` `ERR_HTTP_HEADERS_SENT` xatosini chiqaradi, chunki sarlavhalar allaqachon ketgan.

So'rov tanasiga hajm chegarasini qo'ying: `express.json({ limit: '50kb' })`. Katta tana kelsa, Express 413 qaytaradi.

! `if` ichida javob berib, `return` yozmaslik ikkinchi javobga olib keladi.
> Bitta so'rov, bitta javob, to'g'ri holat kodi.

## error-handling
Express'da xatolar bitta joyda ushlanadi. **Xato middleware'i** to'rtta parametr oladi. Express uni aynan parametrlar soniga qarab taniydi, shuning uchun `next` ishlatilmasa ham yoziladi.

```js
// Hamma marshrutlardan keyin turadi
app.use((err, req, res, next) => {
  console.error(err);                              // tafsilot logga
  const status = err.status || 500;
  const message = status < 500 ? err.message : 'Serverda xatolik';
  res.status(status).json({ error: message });     // mijozga umumiy xabar
});
```

Xatoni u yerga `next(err)` bilan yuborasiz. `next()` ichiga biror qiymat berilsa, Express oddiy ishlovchilarni o'tkazib yuboradi.

Async funksiyalarda versiyalar farq qiladi:
- **Express 4** async xatoni ko'rmaydi. `try/catch` va `next(err)` kerak, aks holda so'rov javobsiz qoladi.
- **Express 5** rad etilgan Promise'ni o'zi `next(err)` ga uzatadi.

```js
app.get('/books/:id', async (req, res, next) => {
  try {
    res.json(await findBook(req.params.id));
  } catch (err) {
    next(err); // Express 4 da shart
  }
});
```

! `err.stack` ni mijozga yubormang. Unda fayl yo'llari va kutubxona nomlari ko'rinadi.
> Tafsilot logga, umumiy xabar mijozga.

## auth-security
**Ikki savol.** Autentifikatsiya "siz kimsiz?" deb so'raydi, javob bo'lmasa 401 qaytadi. Avtorizatsiya "sizga mumkinmi?" deb so'raydi, ruxsat bo'lmasa 403 qaytadi.

**JWT** uch qismdan iborat: sarlavha, ma'lumot (payload) va imzo. Payload shifrlanmagan, uni istalgan odam ochib o'qiydi. Imzo faqat o'zgartirilmaganini isbotlaydi.

```js run
const json = JSON.stringify({ sub: 42, role: 'user' });
const payload = Buffer.from(json).toString('base64url');
console.log(payload);
console.log(Buffer.from(payload, 'base64url').toString()); // kalitsiz o'qildi
```
```out
eyJzdWIiOjQyLCJyb2xlIjoidXNlciJ9
{"sub":42,"role":"user"}
```

Shuning uchun JWT ichiga id va rol yoziladi, maxfiy ma'lumot yozilmaydi.

**CORS** brauzer qoidasi. U boshqa domendagi sahifa sizning javobingizni o'qiy olishini belgilaydi. Postman va serverlar bu qoidaga bo'ysunmaydi, demak CORS kirish nazorati o'rnini bosmaydi.

**Proxy.** Render, Nginx kabi vositalar so'rovni qabul qilib, ilovangizga uzatadi. Express `req.ip` da proxy manzilini ko'radi. `trust proxy` sozlansa, haqiqiy manzil `X-Forwarded-For` dan olinadi.

```js
app.set('trust proxy', 1); // oldimizda bitta proxy bor
```

! Oldingizda proxy bo'lmasa, `trust proxy` ni yoqmang. Mijoz sarlavhani soxtalashtirib, IP cheklovini aylanib o'tadi.
> 401: kimligingiz noma'lum. 403: kimligingiz ma'lum, ruxsat yo'q.
