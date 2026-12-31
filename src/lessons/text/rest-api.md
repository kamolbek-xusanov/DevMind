# REST API
Bu darslik HTTP orqali tushunarli va ishonchli API yozishni o'rgatadi: metodlar, kodlar, manzillar, himoya.

## methods
HTTP metodi so'rovning maqsadini bildiradi:
- **GET** o'qiydi, hech narsani o'zgartirmaydi.
- **POST** yangi resurs yaratadi yoki amal bajaradi.
- **PUT** resursni to'liq yangisiga almashtiradi.
- **PATCH** faqat yuborilgan maydonlarni o'zgartiradi.
- **DELETE** o'chiradi.

PUT va PATCH farqini misolda ko'ring. Bazada `{ title: 'JS', pages: 300 }` bor va siz `{ title: 'Node' }` yubordingiz:

```js run
const book = { title: 'JS', pages: 300 };
const body = { title: 'Node' };
console.log('PUT:  ', { ...body });          // pages yo'qoldi
console.log('PATCH:', { ...book, ...body }); // pages saqlandi
```
```out
PUT:   { title: 'Node' }
PATCH: { title: 'Node', pages: 300 }
```

**Idempotent** metodni bir marta yoki besh marta yuborsangiz, serverdagi holat bir xil qoladi. GET, PUT va DELETE shunday. POST unday emas: ikki marta yuborilsa, ikkita yozuv paydo bo'lishi mumkin. PATCH uchun ham standart kafolat bermaydi.

Idempotentlik serverdagi holatga tegishli. Takroriy so'rovning javob kodi boshqacha bo'lishi mumkin: resurs baribir o'chirilgan holatda turadi.

! GET orqali o'chirish xavfli. Brauzer yoki qidiruv boti havolani o'zi ochib, ma'lumotni o'chirib yuboradi.
> GET o'qiydi, POST yaratadi, PUT almashtiradi, PATCH tuzatadi, DELETE o'chiradi.

## status-codes
Kodning birinchi raqami asosiy javobni aytadi:
- **2xx** ish bajarildi.
- **3xx** boshqa manzilga qarang yoki keshni ishlating.
- **4xx** so'rovda xato bor, mijoz tuzatadi.
- **5xx** serverda xato bor, mijoz aybdor emas.

Ko'p ishlatiladigan kodlar:
- `200` topildi, `201` yaratildi, `204` bajarildi va tana yo'q.
- `202` qabul qilindi, lekin ish hali tugamagan.
- `400` noto'g'ri format, `401` kirilmagan, `403` ruxsat yo'q, `404` topilmadi.
- `409` hozirgi holatga zid, masalan bunday nom band.
- `429` juda ko'p so'rov, `500` ichki xato, `503` vaqtincha ishlamayapti.

Uzoq ish uchun mijozni kuttirmang. Vazifani qabul qilib, holatini tekshirish manzilini bering:

```js
app.post('/exports', async (req, res) => {
  const job = await queue.add('export', req.body);
  res.status(202).location(`/exports/${job.id}`).json({ status: 'kutilmoqda' });
});
```

! Xatoni `200` va `{ "error": "..." }` bilan qaytarmang. Mijoz, monitoring va kesh uni muvaffaqiyat deb hisoblaydi.
> 4xx: mijoz tuzatadi. 5xx: server tuzatadi.

## design
Manzil **resursni** bildiradi, amalni esa metod bildiradi. Shuning uchun manzilda fe'l emas, ko'plikdagi ot turadi.

```text
GET    /books            kitoblar ro'yxati
POST   /books            yangi kitob
GET    /books/15         bitta kitob
PATCH  /books/15         kitobni tuzatish
GET    /authors/3/books  3-muallifning kitoblari
```

**Versiya.** Mobil ilovani hamma darhol yangilamaydi. Javob shaklini o'zgartirsangiz, eski ilova buziladi. `/v1` ni qoldirib, yangi shaklni `/v2` da bering.

**Sahifalash.** Ikki usul bor:
- `?limit=20&offset=40` birinchi 40 tasini tashlab o'tadi. Shu orada boshiga yangi yozuv qo'shilsa, qatorlar siljiydi.
- `?limit=20&after=<oxirgi id>` oxirgi ko'rilgan yozuvdan davom etadi. Bu **cursor** usuli. Siljish unga ta'sir qilmaydi, katta jadvalda ham tez.

```js run
let feed = [5, 4, 3, 2, 1];              // yangisi oldinda
const page1 = feed.slice(0, 2);
feed = [6, ...feed];                      // yangi yozuv keldi
console.log('1-sahifa:', page1);
console.log('offset:  ', feed.slice(2, 4));                    // 4 takrorlandi
console.log('cursor:  ', feed.filter((id) => id < 4).slice(0, 2));
```
```out
1-sahifa: [ 5, 4 ]
offset:   [ 4, 3 ]
cursor:   [ 3, 2 ]
```

! `/getBooks` yoki `/books/delete/15` kabi manzillar metodni takrorlaydi. `GET /books` va `DELETE /books/15` yetarli.
> Manzil: ot. Metod: fe'l.

## auth
Token so'rovning sarlavhasida yuboriladi. Manzilga yozilsa, u loglarda va brauzer tarixida qoladi.

```js
await fetch('https://api.example.com/profile', {
  headers: { Authorization: `Bearer ${token}` },
});
```

Kirgan bo'lish yetarli emas. Har bir resursda **egalikni** ham tekshiring. Aks holda foydalanuvchi manzildagi raqamni almashtirib, begona ma'lumotni ochadi. Bu xato IDOR deyiladi.

```js
// Egasi so'rovning o'zida tekshiriladi
const doc = await Document.findOne({ _id: req.params.id, owner: req.user.id });
if (!doc) return res.status(404).json({ error: 'Topilmadi' });
```

**Cookie belgilari:**
- `HttpOnly`: sahifadagi JavaScript cookie'ni o'qiy olmaydi. XSS bo'lsa ham sessiya o'g'irlanmaydi.
- `Secure`: faqat HTTPS orqali ketadi.
- `SameSite`: boshqa saytdan kelgan so'rovga qo'shilmaydi, CSRF xavfini kamaytiradi.

**Rate limit** bir mijozning so'rovlar sonini cheklaydi. Chegara oshsa `429` qaytadi, `Retry-After` sarlavhasi qancha kutishni aytadi.

! Tugmani sahifada yashirish himoya emas. So'rovni qo'lda ham yuborish mumkin, tekshiruv serverda turadi.
> Avval "kim?", keyin "shu narsa unikimi?".

## reliability
Tarmoq uziladi. So'rov yetib borgan, javob esa yo'qolgan bo'lishi mumkin. Mijoz qayta yuboradi va amal ikki marta bajariladi.

**Idempotency key** shuni to'xtatadi. Mijoz har bir amalga yagona kalit beradi, server esa kalit bo'yicha natijani eslab qoladi.

```js run
const done = new Map(); // haqiqiy loyihada: baza va unique indeks
let sent = 0;
function sendGift(key) {
  if (done.has(key)) return done.get(key); // takror: eski natija
  sent++;
  const result = { giftId: sent };
  done.set(key, result);
  return result;
}
console.log(sendGift('k-1'), sendGift('k-1'), 'yuborildi:', sent);
```
```out
{ giftId: 1 } { giftId: 1 } yuborildi: 1
```

**ETag** resurs versiyasining belgisi. U ikki ishga yaraydi:
- O'qishda: mijoz `If-None-Match` da eski belgini yuboradi. O'zgarish bo'lmasa, server tanasiz `304` beradi.
- Yozishda: mijoz `If-Match` yuboradi. Resurs shu orada o'zgargan bo'lsa, server `412` qaytaradi va begona o'zgarish o'chib ketmaydi.

**Qayta urinish.** Vaqtinchalik xatoda darhol emas, tobora uzoqroq kutib urining: 1, 2, 4 soniya. Bu **backoff**. Kutishga tasodifiy qo'shimcha (**jitter**) bering, shunda minglab mijoz bir lahzada urilmaydi. Urinishlar sonini cheklang.

```js
const wait = 1000 * 2 ** attempt + Math.random() * 500;
```

! `400` yoki `403` ni qayta yuborish foydasiz, javob o'zgarmaydi. Faqat vaqtinchalik xatolarni (`429`, `503`, tarmoq uzilishi) takrorlang.
> Takror kelishi mumkin bo'lgan har bir yozuv amaliga kalit bering.
