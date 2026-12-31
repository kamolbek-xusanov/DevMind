# MongoDB
Bu darslik hujjatlar bilan ishlash, ma'lumotni modellash, indeks va aggregation'ni tushuntiradi.

## documents
MongoDB ma'lumotni **hujjat** ko'rinishida saqlaydi. U JavaScript obyektiga o'xshaydi. Hujjatlar **kolleksiya** ga yig'iladi. Diskda ular BSON formatida turadi: bu JSON'ning ikkilik ko'rinishi, unda `Date`, `ObjectId` va `Decimal128` kabi turlar ham bor.

```js
db.books.insertOne({
  title: 'JS asoslari',
  pages: 320,
  tags: ['js', 'web'],
  author: { name: 'Ali', city: 'Buxoro' },
});
```

Har bir hujjatda yagona `_id` bo'ladi. Bermasangiz, drayver `ObjectId` yaratadi. Uning ichida yaratilgan vaqt ham bor: `_id.getTimestamp()`.

**O'qish:**

```js
db.books.find({ pages: { $gte: 200 } })  // shart: 200 va undan ko'p
  .sort({ pages: -1 })                   // kamayish tartibida
  .skip(10)
  .limit(10);

db.books.find({ 'author.city': 'Buxoro' }); // ichki maydon, qo'shtirnoqda
db.books.find({ tags: 'js' });              // massivda shu qiymat bor
```

Taqqoslash operatorlari: `$gt`, `$gte`, `$lt`, `$lte`, `$ne`, `$in`.

`find` ro'yxat (cursor) beradi, `findOne` bitta hujjat yoki `null` beradi.

! `'65a...'` satri va `ObjectId('65a...')` har xil qiymat. Drayverda satr bilan qidirsangiz, hech narsa topilmaydi. Mongoose uni o'zi aylantiradi.
> Hujjat: obyekt. Kolleksiya: hujjatlar to'plami.

## queries
O'zgartirish **operatorlar** bilan yoziladi. Ko'rsatilmagan maydonlar joyida qoladi.

```js
db.books.updateOne(
  { _id: id },
  {
    $set: { title: 'JS chuqur' },  // qiymat yozadi
    $unset: { draft: '' },         // maydonni olib tashlaydi
    $inc: { views: 1 },            // songa qo'shadi
    $push: { tags: 'node' },       // massivga qo'shadi, takror bo'lsa ham
  }
);
```

- `$addToSet` qiymat massivda yo'q bo'lsagina qo'shadi.
- `$pull` mos qiymatni massivdan olib tashlaydi.
- `replaceOne` hujjatni butunlay almashtiradi.

**Nega `$inc`?** Avval o'qib, keyin `views + 1` yozsangiz, ikki so'rov bir xil eski sonni o'qiydi va bitta o'sish yo'qoladi. `$inc` hisobni bazaning o'zida bajaradi.

**Massiv ichidagi obyektlar.** Shartlarni alohida yozsangiz, har birini boshqa element bajarishi mumkin. `$elemMatch` hammasini **bitta** elementdan talab qiladi.

```js run
// Bazaning ishlash mantig'i JavaScript'da
const sizes = [{ color: 'qora', left: 0 }, { color: 'oq', left: 7 }];
const separate = sizes.some((s) => s.color === 'qora') && sizes.some((s) => s.left > 0);
const elemMatch = sizes.some((s) => s.color === 'qora' && s.left > 0);
console.log('alohida shartlar:', separate); // qora bor, qoldiq esa boshqasida
console.log('$elemMatch:', elemMatch);
```
```out
alohida shartlar: true
$elemMatch: false
```

```js
db.shoes.find({ sizes: { $elemMatch: { color: 'qora', left: { $gt: 0 } } } });
```

! `updateMany({}, ...)` da bo'sh filtr hamma hujjatni o'zgartiradi. Avval shu filtr bilan `countDocuments` ni tekshiring.
> O'zgartirishni bazaga topshiring: `$set`, `$inc`, `$addToSet`.

## modeling
MongoDB'da modelni so'rovlarga qarab tuzasiz. Asosiy savol: ma'lumot ichkarida tursinmi yoki alohidami?

**Embedding** (ichiga joylash):

```js
{ _id: 1, name: 'Ali', addresses: [{ city: 'Buxoro', street: 'Navoiy 5' }] }
```

Bitta o'qishda hammasi keladi. U birga o'qiladigan va soni kam ma'lumotga mos.

**Reference** (havola):

```js
// books
{ _id: 10, title: 'JS' }
// reviews: har biri alohida hujjat
{ _id: 501, bookId: 10, text: 'Yaxshi kitob', stars: 5 }
```

U cheksiz o'sadigan yoki alohida ishlatiladigan ma'lumotga mos. Bitta hujjat hajmi 16 MB dan oshmaydi. Massiv juda kattalashsa, har bir o'zgarish ham sekinlashadi.

**Nusxa olish.** Ba'zan qiymatni ataylab ko'chirasiz. Chek yoki shartnoma tuzilgan paytdagi holatni ko'rsatishi kerak:

```js
{
  _id: 900,
  items: [{ productId: 7, name: 'Klaviatura', price: 250000, count: 1 }],
  createdAt: new Date(),
}
```

Mahsulot ertaga qimmatlashsa ham, bu yozuvdagi son o'zgarmaydi.

! Relatsion bazadagi kabi har bir narsani alohida kolleksiyaga bo'lsangiz, bitta sahifa uchun ko'p so'rov kerak bo'ladi.
> Birga o'qiladi va kam: ichida. Cheksiz o'sadi: alohida.

## indexes
**Indeks** maydon qiymatlarini tartiblangan holda saqlaydi. Baza kerakli joyni tez topadi, butun kolleksiyani o'qimaydi. Buning narxi bor: har bir yozishda indeks ham yangilanadi va joy oladi.

```js
db.books.createIndex({ author: 1, year: -1 }); // compound indeks
```

Compound indeks telefon kitobiga o'xshaydi: avval familiya, keyin ism bo'yicha tartiblangan. Familiyasiz faqat ism bo'yicha qidirib bo'lmaydi. Indeks ham **chapdagi maydondan** boshlab ishlaydi:

```js
db.books.find({ author: 'Ali' });                         // ishlatadi
db.books.find({ author: 'Ali' }).sort({ year: -1 });      // ishlatadi
db.books.find({ year: 2024 });                            // foyda bermaydi
```

**Tekshirish.** `explain` so'rov qanday bajarilganini ko'rsatadi:

```js
db.books.find({ author: 'Ali' }).explain('executionStats');
```

- `IXSCAN`: indeks ishladi.
- `COLLSCAN`: hamma hujjat o'qildi.
- `totalDocsExamined` qaytgan sondan ancha katta bo'lsa, indeks mos emas.

**Maxsus indekslar:**

```js
db.users.createIndex({ email: 1 }, { unique: true });             // takror yo'q
db.codes.createIndex({ createdAt: 1 }, { expireAfterSeconds: 300 }); // TTL
```

TTL indeks muddati o'tgan hujjatni o'zi o'chiradi. Tozalash taxminan har daqiqada ishlaydi. Maydon `Date` turida bo'lishi shart.

! Har bir maydonga indeks qo'ymang. Haqiqiy so'rovlaringizga qarab tanlang.
> Compound indeks chapdan o'ngga ishlaydi.

## aggregation
**Aggregation pipeline** hujjatlarni bosqichma-bosqich o'zgartiradi. Har bosqich oldingisining natijasini oladi.

```js
db.sales.aggregate([
  { $match: { year: 2026 } },                       // 1. tanlash
  { $group: { _id: '$city',                         // 2. guruhlash
              total: { $sum: '$amount' },
              average: { $avg: '$amount' } } },
  { $sort: { total: -1 } },                         // 3. tartiblash
  { $limit: 3 },                                    // 4. birinchi uchtasi
]);
```

- `_id` guruh kaliti. `$city` dagi `$` belgi "shu maydonning qiymati" degani.
- `{ $sum: '$amount' }` qiymatlarni qo'shadi. Sonini sanash uchun har hujjatga 1 qo'shiladi: `{ $sum: 1 }`.

**$unwind** massivni yoyadi: har element uchun alohida hujjat chiqadi.

```js run
const book = { title: 'JS', langs: ['uz', 'ru'] };
const unwound = book.langs.map((lang) => ({ ...book, langs: lang })); // $unwind shunga teng
console.log(unwound);
```
```out
[ { title: 'JS', langs: 'uz' }, { title: 'JS', langs: 'ru' } ]
```

**$lookup** boshqa kolleksiyadan mos hujjatlarni massiv qilib qo'shadi:

```js
{ $lookup: { from: 'authors', localField: 'authorId', foreignField: '_id', as: 'author' } }
```

**$project** kerakli maydonlarni qoldiradi yoki yangisini hisoblaydi.

! `$match` ni oxiriga qo'ysangiz, baza keraksiz hujjatlarni ham qayta ishlaydi. Uni boshiga qo'ying, shunda indeks ham ishlaydi.
> Tanla, guruhla, tartibla.

## consistency
**Bitta hujjat atomik.** Bitta `updateOne` ichidagi hamma o'zgarish birga yoziladi. Boshqa so'rov yarim holatni ko'rmaydi. Shartni filtrga qo'shsangiz, tekshirish va yozish bitta amal bo'ladi:

```js
// Joy qolgan bo'lsagina band qiladi
const result = await db.collection('trips').updateOne(
  { _id: tripId, seats: { $gt: 0 } },
  { $inc: { seats: -1 } }
);
if (result.modifiedCount === 0) console.log("Joy qolmagan");
```

Bir nechta hujjat birga o'zgarishi kerak bo'lsa, **tranzaksiya** ishlatiladi. U replica set talab qiladi.

**Takrorni to'xtatish.** Avval qidirib, keyin yozish ishonchli emas. Ikki so'rov bir vaqtda "yo'q ekan" degan javob oladi va ikkalasi yozadi. Unique indeks buni bazaning o'zida to'xtatadi, siz `11000` xatosini ushlaysiz:

```js
try {
  await Room.create({ code: 'A-12' }); // code maydonida unique indeks bor
} catch (err) {
  if (err.code === 11000) return 'Bu kod band';
  throw err;
}
```

**Mongoose va lean.** Odatda so'rov Mongoose hujjatini qaytaradi: unda `save()`, getter va o'zgarishni kuzatish bor. `.lean()` bularsiz sof obyekt beradi, u tezroq va kam xotira oladi. Faqat o'qish uchun ishlating.

```js
const books = await Book.find().lean();
// books[0].save  -> undefined
```

! Schema'dagi `unique: true` tekshiruv qoidasi emas, u indeks yaratadi. Bazada takror bo'lsa, indeks yaratilmaydi va himoya ishlamaydi.
> Shartni filtrga yozing, takrorni indeks to'xtatsin.
