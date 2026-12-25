# MongoDB

@topic documents | Hujjatlar va CRUD | Hujjat, _id va asosiy amallar.
@topic queries | So'rov va yangilash operatorlari | $set, $inc, massiv operatorlari.
@topic modeling | Ma'lumotni modellashtirish | Embedding va referencing.
@topic indexes | Indekslar | Compound, unique, TTL va explain.
@topic aggregation | Aggregation | Pipeline bosqichlari.
@topic consistency | Atomiklik va Mongoose | Tranzaksiya, poyga holatlari, lean.

## mdb-doc-001 | documents | 1
MongoDB ma'lumotni qanday ko'rinishda saqlaydi?
+ BSON hujjatlar, ular kolleksiyalarga yig'iladi :: BSON JSON'ga o'xshash ikkilik format, unda `ObjectId` va `Date` kabi turlar bor.
- Qat'iy ustunli jadval qatorlari :: Bu relatsion bazalarga xos.
- Oddiy matnli JSON fayllar :: Saqlash formati matn emas, ikkilik.
- Faqat kalit va satr qiymat juftliklari :: Qiymat ichki obyekt, massiv, son va sana ham bo'la oladi.
> Hujjat = BSON, kolleksiya = hujjatlar to'plami.

## mdb-doc-002 | documents | 1
Hujjat `_id` siz qo'shilsa nima bo'ladi?
+ `ObjectId` qiymatli `_id` avtomatik yaratiladi :: Har bir hujjatda takrorlanmas `_id` bo'lishi shart, uni drayver yoki server qo'shadi.
- Hujjat xato bilan rad etiladi :: `_id` ni o'zing berishing majburiy emas.
- Hujjat `_id` siz saqlanadi :: `_id` siz hujjat oddiy kolleksiyada bo'lmaydi.
- `_id` 1 dan boshlab ketma-ket son bo'ladi :: MongoDB avtomatik ketma-ket son bermaydi.
> `_id` har doim bor va unique.

## mdb-doc-003 | documents | 2
`find({ age: { $gt: 18 } }).limit(5)` nima qaytaradi?
+ Yoshi 18 dan katta ko'pi bilan 5 ta hujjat :: `$gt` qat'iy katta degani, `limit` natija sonini cheklaydi.
- Yoshi 18 yoki undan katta 5 ta hujjat :: 18 ni ham olish uchun `$gte` kerak.
- Yoshi 18 dan kichik 5 ta hujjat :: Buning uchun `$lt` ishlatiladi.
- Birinchi 5 hujjatdan 18 dan kattalari :: Avval shart qo'llanadi, keyin son cheklanadi.
> `$gt` >, `$gte` >=, `$lt` <, `$lte` <=.

## mdb-q-001 | queries | 1
Bitta maydonni o'zgartirib, qolganlarini saqlab qoladigan yozuv qaysi?
+ `updateOne({ _id }, { $set: { name: 'Ali' } })` :: `$set` faqat ko'rsatilgan maydonni o'zgartiradi.
- `replaceOne({ _id }, { name: 'Ali' })` :: Butun hujjat almashadi, boshqa maydonlar yo'qoladi.
- `insertOne({ _id, name: 'Ali' })` :: Shu `_id` bor bo'lsa, takror kalit xatosi chiqadi.
- `updateOne({ _id }, { $unset: { name: 'Ali' } })` :: `$unset` maydonni o'chiradi.
> Qisman yangilash uchun `$set`.

## mdb-q-002 | queries | 2
Bir vaqtda ko'p foydalanuvchi "yoqdi" tugmasini bosadi. Hisoblagichni to'g'ri oshirish usuli qaysi?
+ `updateOne({ _id }, { $inc: { likes: 1 } })` :: `$inc` serverda atomik bajariladi, parallel so'rovlar bir-birini yo'qotmaydi.
- Hujjatni o'qib, `likes + 1` ni `$set` bilan yozish :: Ikki so'rov bir xil eski qiymatni o'qib, bitta oshirishni yo'qotadi.
- `$push` bilan `likes` ga 1 qo'shish :: `$push` massivga element qo'shadi, sonni oshirmaydi.
- `$max` bilan `likes` ni yangilash :: U kattaroq qiymatni saqlaydi, qo'shish bajarmaydi.
> Hisoblagich = `$inc`.

## mdb-q-003 | queries | 2
Massivga qiymatni faqat u yo'q bo'lsa qo'shadigan operator qaysi?
+ `$addToSet` :: Qiymat massivda bor bo'lsa, hujjat o'zgarmaydi.
- `$push` :: U har doim qo'shadi va takror hosil qiladi.
- `$pull` :: U mos elementlarni massivdan olib tashlaydi.
- `$each` :: U mustaqil operator emas, bir nechta qiymat berish uchun yordamchi.
> Takrorsiz qo'shish = `$addToSet`.

## mdb-q-004 | queries | 3
`scores: [{ subject: 'js', ball: 40 }, { subject: 'sql', ball: 90 }]` hujjati bor. Qaysi so'rov "js dan 80 dan yuqori" shartini to'g'ri tekshiradi va bu hujjatni topmaydi?
+ `{ scores: { $elemMatch: { subject: 'js', ball: { $gt: 80 } } } }` :: `$elemMatch` ikkala shart bitta elementda bajarilishini talab qiladi.
- `{ 'scores.subject': 'js', 'scores.ball': { $gt: 80 } }` :: Shartlar turli elementlarda bajarilishi mumkin, shuning uchun hujjat noto'g'ri topiladi.
- `{ $or: [{ 'scores.subject': 'js' }, { 'scores.ball': { $gt: 80 } }] }` :: Bitta shart bajarilsa yetadi, hujjat topiladi.
- `{ 'scores.subject': { $in: ['js'] }, 'scores.ball': { $gte: 80 } }` :: Bu ham shartlarni alohida elementlarda tekshiradi.
> Bitta massiv elementiga bir nechta shart = `$elemMatch`.

## mdb-mod-001 | modeling | 1
Ma'lumotni hujjat ichiga joylash (embedding) qachon mos?
+ U doim birga o'qilganda va soni cheklangan bo'lganda :: Bitta so'rov hammasini beradi. Masalan, buyurtma va uning manzili.
- U cheksiz o'sib boradigan ro'yxat bo'lganda :: Hujjat hajmi 16 MB bilan cheklangan.
- U ko'p hujjatda takrorlanib, tez-tez o'zgarganda :: Har o'zgarishda hamma nusxalarni yangilash kerak bo'ladi.
- U asosiy hujjatsiz mustaqil so'ralganda :: Bunday ma'lumotga alohida kolleksiya qulay.
> Birga o'qilsa va cheklangan bo'lsa, ichiga joyla.

## mdb-mod-002 | modeling | 2
Mashhur postga millionlab izoh yozilishi mumkin. Izohlarni qanday saqlash kerak?
+ Alohida kolleksiyada, har birida `postId` bilan :: Izohlar soni cheklanmaydi, ularni sahifalab va indeks orqali o'qish mumkin.
- Post hujjatidagi bitta massivda :: Hujjat 16 MB chegarasiga yetadi va har o'qishda og'irlashadi.
- Post hujjatidagi bitta uzun satrda :: Alohida izohni topish yoki o'chirish qiyin bo'ladi.
- Har bir izohni alohida ma'lumotlar bazasida :: Boshqarish va so'rov yozish imkonsiz darajada murakkablashadi.
> Cheksiz o'sadigan tomonni alohida kolleksiyaga chiqar.

## mdb-mod-003 | modeling | 3
Buyurtmada mahsulot narxi `productId` orqali emas, nusxa qilib saqlanadi. Buning asosiy sababi nima?
+ Buyurtma tarixi keyingi narx o'zgarishidan himoyalanadi :: Buyurtma o'sha paytdagi narxni ko'rsatishi kerak. Bu ataylab qilingan denormalizatsiya.
- MongoDB'da boshqa kolleksiyaga havola saqlab bo'lmaydi :: Havola saqlash mumkin, `$lookup` va `populate` shunga asoslanadi.
- Nusxa saqlangan maydonga avtomatik indeks quriladi :: Indeks faqat o'zing yaratganda paydo bo'ladi.
- Nusxa mahsulot o'zgarganda o'zi yangilanib turadi :: Yangilanmaydi va bu yerda aynan shu kerak.
> Tarixiy fakt nusxa bilan saqlanadi.

## mdb-idx-001 | indexes | 1
Indeksning asosiy foydasi va narxi nima?
+ O'qish tezlashadi, yozish sekinlashadi va joy sarflanadi :: Har yozuvda indeks ham yangilanadi, shuning uchun keraksiz indeks zarar qiladi.
- Yozish tezlashadi, o'qish esa sekinlashadi :: Holat aynan teskari.
- Ikkalasi ham tezlashadi, qo'shimcha narxi yo'q :: Indeks xotira va yozish vaqtini oladi.
- Hujjatlar siqiladi, tezlik o'zgarmaydi :: Indeks hujjatlarni siqmaydi, qidiruvni tezlashtiradi.
> Indeksni real so'rovlarga qarab yarat.

## mdb-idx-002 | indexes | 2
`{ userId: 1, createdAt: -1 }` compound indeksi qaysi so'rovga yordam bermaydi?
+ `find({ createdAt: { $gt: date } })` :: Indeks chapdan boshlab ishlaydi. Birinchi maydon `userId` shartda yo'q.
- `find({ userId: id })` :: Bu indeksning birinchi maydoni, u ishlaydi.
- `find({ userId: id }).sort({ createdAt: -1 })` :: Indeks aynan shu so'rovga mos.
- `find({ userId: id, createdAt: { $gt: date } })` :: Ikkala maydon ham indeks tartibida ishlatiladi.
> Compound indeksda chapdagi maydonlar shartda bo'lishi kerak.

## mdb-idx-003 | indexes | 2
Hujjatlarni ma'lum vaqtdan keyin avtomatik o'chirish uchun nima ishlatiladi?
+ TTL indeks (`expireAfterSeconds`) :: Fon jarayoni sana maydoniga qarab muddati o'tgan hujjatlarni o'chiradi.
- Unique indeks (`unique: true`) :: U takroriy qiymatlarni to'xtatadi, o'chirish bilan bog'liq emas.
- Sparse indeks (`sparse: true`) :: U maydoni yo'q hujjatlarni indeksga kiritmaydi.
- Text indeks (`{ body: 'text' }`) :: U matn bo'yicha qidiruv uchun.
> Vaqtinchalik ma'lumot = TTL indeks.

## mdb-idx-004 | indexes | 3
`explain()` natijasida `COLLSCAN` ko'rindi. Bu nimani bildiradi?
+ So'rov indekssiz butun kolleksiyani ko'rib chiqmoqda :: Hujjatlar ko'paygan sari so'rov sekinlashadi. Shartga mos indeks kerak.
- So'rov natijasi keshdan olindi :: `COLLSCAN` kesh emas, to'liq skanerlashni bildiradi.
- So'rov indeksdan samarali foydalandi :: Bu holatda `IXSCAN` ko'rinadi.
- Kolleksiya buzilgan va uni tiklash kerak :: Bu shunchaki bajarilish rejasi, xato emas.
> `COLLSCAN` yomon belgi, `IXSCAN` yaxshi belgi.

## mdb-agg-001 | aggregation | 1
Aggregation pipeline'da hujjatlarni shart bo'yicha tanlaydigan bosqich qaysi?
+ `$match` :: U `find` dagi filtr kabi ishlaydi. Pipeline boshida tursa, indeksdan ham foydalanadi.
- `$group` :: U hujjatlarni guruhlab, yig'indi hisoblaydi.
- `$project` :: U qaysi maydonlar chiqishini belgilaydi.
- `$sort` :: U tartiblaydi, tanlamaydi.
> `$match` ni iloji boricha oldinga qo'y.

## mdb-agg-002 | aggregation | 2
`{ tags: ['a', 'b', 'c'] }` hujjatiga `$unwind: '$tags'` qo'llansa nechta hujjat chiqadi?
+ 3 ta :: `$unwind` massivning har elementi uchun alohida hujjat hosil qiladi.
- 1 ta :: Massiv ochiladi, hujjat bitta bo'lib qolmaydi.
- 4 ta :: Asl hujjat natijaga qo'shilmaydi.
- 0 ta :: Bo'sh massivda shunday bo'lardi, bu yerda uchta element bor.
> `$unwind`: n ta element, n ta hujjat.

## mdb-agg-003 | aggregation | 3
Har foydalanuvchining buyurtmalari sonini hisoblaydigan bosqich qaysi?
+ `{ $group: { _id: '$userId', count: { $sum: 1 } } }` :: `_id` guruhlash kaliti, `$sum: 1` har hujjat uchun 1 qo'shadi.
- `{ $group: { _id: null, count: { $sum: 1 } } }` :: `null` hamma hujjatni bitta guruhga yig'adi.
- `{ $group: { _id: 'userId', count: { $sum: 1 } } }` :: `$` belgisiz bu oddiy satr, guruh yana bitta bo'ladi.
- `{ $group: { _id: '$userId', count: { $sum: '$userId' } } }` :: Bu sonni emas, `userId` qiymatlarini qo'shishga urinadi.
> Maydon qiymati uchun `$` belgisi shart.

## mdb-con-001 | consistency | 2
MongoDB'da bitta hujjatni yangilash haqida qaysi fikr to'g'ri?
+ U atomik: yo hammasi yoziladi, yo hech narsa :: Hatto ichki massiv va obyektlar bilan ham. Tranzaksiya bir nechta hujjat uchun kerak bo'ladi.
- U faqat tranzaksiya ichida atomik bo'ladi :: Bitta hujjat uchun tranzaksiya shart emas.
- U atomik emas, yarim yozilgan holat ko'rinishi mumkin :: Bitta hujjatda bunday oraliq holat ko'rinmaydi.
- U faqat `_id` maydoni uchun atomik :: Kafolat butun hujjatga tegishli.
> Bitta hujjat = atomik amal.

## mdb-con-002 | consistency | 3
Bitta email bilan ikki marta ro'yxatdan o'tishni ishonchli to'xtatadigan yechim qaysi?
+ `email` maydoniga unique indeks qo'yish :: Tekshiruvni baza bajaradi, parallel so'rovlardan bittasi 11000 xatosini oladi.
- Avval `findOne`, keyin `create` qilish :: Ikki so'rov bir vaqtda tekshirib, ikkalasi ham "yo'q" javobini olishi mumkin.
- Frontend'da tugmani bir marta bosiladigan qilish :: So'rovni boshqa yo'l bilan ham yuborish mumkin.
- Mongoose sxemasida `required: true` yozish :: U maydon borligini tekshiradi, takrorni emas.
> Takrorlanmaslikni kod emas, unique indeks kafolatlaydi.

## mdb-con-003 | consistency | 2
Mongoose'da `.lean()` nima qiladi?
+ Oddiy JavaScript obyekt qaytaradi :: Bu Mongoose hujjati emas. `save()`, getter va o'zgarishlarni kuzatish bo'lmaydi, o'qish esa yengillashadi.
- Natijadan bo'sh maydonlarni olib tashlaydi :: U maydonlarni filtrlamaydi.
- So'rovni avtomatik indeks bilan bajaradi :: Indeks tanlash unga bog'liq emas.
- Hujjatni o'qib bo'lgach bazadan o'chiradi :: U faqat natija ko'rinishini o'zgartiradi.
> Faqat o'qish uchun `.lean()`, `save()` kerak bo'lsa usiz.
