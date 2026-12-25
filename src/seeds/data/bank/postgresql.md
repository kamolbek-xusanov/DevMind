# PostgreSQL

@topic types-constraints | Turlar va cheklovlar | timestamptz, numeric, constraint.
@topic indexes | Indekslar | B-tree, GIN, partial va EXPLAIN.
@topic transactions | Tranzaksiya va qulflar | MVCC, isolation, deadlock.
@topic features | PostgreSQL imkoniyatlari | JSONB, upsert, RETURNING.
@topic operations | Ekspluatatsiya | Pool, VACUUM, migratsiya.

## pg-type-001 | types-constraints | 1
Pul miqdorini saqlash uchun qaysi tur to'g'ri?
+ `numeric(12, 2)` :: U o'nlik sonni aniq saqlaydi, yaxlitlash xatosi yig'ilmaydi.
- `real` :: Suzuvchi nuqtali tur, qiymatni taxminan saqlaydi.
- `double precision` :: Aniqligi yuqoriroq, lekin u ham taxminiy.
- `text` :: Hisoblash va solishtirish uchun har safar aylantirish kerak bo'ladi.
> Pul = `numeric`, suzuvchi nuqta emas.

## pg-type-002 | types-constraints | 2
`timestamptz` ustuni vaqtni qanday saqlaydi?
+ UTC'da saqlaydi va sessiya vaqt zonasida ko'rsatadi :: Kiritilgan zonaning nomi saqlanmaydi, faqat aniq vaqt nuqtasi qoladi.
- Kiritilgan vaqt zonasi nomi bilan birga saqlaydi :: Zona nomi kerak bo'lsa, uni alohida ustunda saqlash kerak.
- Server joylashgan shahar vaqtida saqlaydi :: Ichki qiymat server joyiga bog'liq emas.
- Zonasiz, kiritilgan raqamlarni o'zgartirmay saqlaydi :: Bu `timestamp` (without time zone) turi.
> Hodisa vaqti uchun `timestamptz`.

## pg-type-003 | types-constraints | 2
`FOREIGN KEY ... ON DELETE CASCADE` nima qiladi?
+ Asosiy qator o'chsa, bog'liq qatorlarni ham o'chiradi :: Masalan, foydalanuvchi o'chsa, uning sessiyalari ham o'chadi.
- Bog'liq qator o'chsa, asosiy qatorni o'chiradi :: Yo'nalish teskari.
- Bog'liq qatorlar bor bo'lsa, o'chirishni taqiqlaydi :: Bu `RESTRICT` yoki `NO ACTION` xatti-harakati.
- Bog'liq qatorlardagi kalitni `NULL` qiladi :: Bu `ON DELETE SET NULL`.
> `CASCADE` ni faqat birga yo'qolishi kerak ma'lumotga qo'y.

## pg-type-004 | types-constraints | 3
`UNIQUE (email)` ustunida `NULL` qiymatlar haqida standart holatda nima to'g'ri?
+ Bir nechta `NULL` bo'lishi mumkin :: `NULL` lar bir-biriga teng hisoblanmaydi. PostgreSQL 15 dan `NULLS NOT DISTINCT` bilan buni o'zgartirish mumkin.
- Faqat bitta `NULL` bo'lishi mumkin :: Bu `NULLS NOT DISTINCT` yozilgandagi holat.
- `NULL` umuman ruxsat etilmaydi :: Buni `NOT NULL` cheklovi bajaradi.
- `NULL` bo'sh satrga aylantiriladi :: PostgreSQL ularni alohida qiymat deb biladi.
> `UNIQUE` `NULL` ni to'xtatmaydi, kerak bo'lsa `NOT NULL` qo'sh.

## pg-idx-001 | indexes | 1
PostgreSQL'da `CREATE INDEX` standart holatda qaysi turdagi indeks yaratadi?
+ B-tree :: U tenglik, oraliq va tartiblash so'rovlariga mos.
- GIN :: U `USING GIN` bilan, massiv va JSONB uchun tanlanadi.
- Hash :: U `USING HASH` bilan, faqat tenglik uchun ishlatiladi.
- BRIN :: U `USING BRIN` bilan, juda katta tartibli jadvallar uchun.
> Tur ko'rsatilmasa, B-tree.

## pg-idx-002 | indexes | 2
`WHERE lower(email) = 'a@b.uz'` so'rovi `email` dagi oddiy indeksdan foydalanmayapti. Yechim qaysi?
+ `CREATE INDEX ON users (lower(email))` :: Ifoda bo'yicha indeks so'rovdagi ifoda bilan bir xil bo'lsa ishlatiladi.
- `CREATE INDEX ON users (email DESC)` :: Tartib o'zgaradi, `lower()` muammosi qoladi.
- `CREATE UNIQUE INDEX ON users (email)` :: Unique bo'lishi ifodaga yordam bermaydi.
- `ALTER TABLE users ALTER email SET NOT NULL` :: Cheklov indeksdan foydalanishga ta'sir qilmaydi.
> Shartda funksiya bo'lsa, ifoda indeksi kerak.

## pg-idx-003 | indexes | 2
`EXPLAIN` va `EXPLAIN ANALYZE` farqi nima?
+ Ikkinchisi so'rovni haqiqatan bajaradi :: Shuning uchun `EXPLAIN ANALYZE DELETE` qatorlarni o'chirib yuboradi.
- Ikkinchisi faqat indekslar ro'yxatini chiqaradi :: U to'liq bajarilish rejasini vaqtlari bilan beradi.
- Ikkinchisi so'rovni avtomatik tezlashtiradi :: U faqat o'lchaydi, o'zgartirmaydi.
- Ular bir xil, `ANALYZE` eski nomi :: `EXPLAIN` faqat taxminiy rejani ko'rsatadi.
> Yozuvchi so'rovni `EXPLAIN ANALYZE` qilsang, tranzaksiyada qil va `ROLLBACK` ber.

## pg-idx-004 | indexes | 3
Jadvalda 10 million buyurtma bor, ulardan 1 foizi `status = 'pending'`. So'rovlar faqat shularni qidiradi. Eng tejamli indeks qaysi?
+ `CREATE INDEX ON orders (created_at) WHERE status = 'pending'` :: Partial indeks faqat kerakli 1 foizni saqlaydi, u kichik va tez yangilanadi.
- `CREATE INDEX ON orders (status)` :: Hamma 10 million qator indeksga kiradi.
- `CREATE INDEX ON orders USING GIN (created_at)` :: GIN oddiy sana qiymatlari uchun mos emas.
- `CREATE INDEX ON orders (id) WHERE status <> 'pending'` :: Shart teskari, kerakli qatorlar indeksga tushmaydi.
> Kichik qism ko'p so'ralsa, partial indeks.

## pg-tx-001 | transactions | 1
`ROLLBACK` nima qiladi?
+ Joriy tranzaksiyadagi o'zgarishlarni bekor qiladi :: Baza `BEGIN` dan oldingi holatga qaytadi.
- Joriy tranzaksiyadagi o'zgarishlarni saqlaydi :: Buni `COMMIT` bajaradi.
- Bazani kechagi zaxira nusxadan tiklaydi :: Zaxiradan tiklash alohida vositalar ishi.
- Oxirgi `COMMIT` qilingan tranzaksiyani qaytaradi :: Saqlangan tranzaksiyani `ROLLBACK` qilib bo'lmaydi.
> `COMMIT` saqlaydi, `ROLLBACK` bekor qiladi.

## pg-tx-002 | transactions | 2
PostgreSQL'dagi standart isolation darajasi qaysi?
+ Read Committed :: Har bir so'rov o'zi boshlangan paytgacha saqlangan ma'lumotni ko'radi.
- Read Uncommitted :: PostgreSQL uni Read Committed kabi bajaradi, dirty read bo'lmaydi.
- Repeatable Read :: Bu butun tranzaksiya uchun bitta snapshot beradi, uni alohida yoqish kerak.
- Serializable :: Bu eng qat'iy daraja, u ham alohida yoqiladi.
> Standart: Read Committed.

## pg-tx-003 | transactions | 3
Ikki so'rov omborda qolgan bitta mahsulotni bir vaqtda sotmoqchi. Qoldiqni o'qib, keyin yozishda poygani nima to'xtatadi?
+ `SELECT ... FOR UPDATE` bilan qatorni qulflash :: Ikkinchi tranzaksiya birinchisi tugashini kutadi va yangilangan qoldiqni ko'radi.
- Oddiy `SELECT` ni tranzaksiya ichida bajarish :: Read Committed'da ikkalasi ham bir xil qoldiqni o'qiydi.
- Qoldiq ustuniga indeks qo'yish :: Indeks tezlashtiradi, parallel yozishni to'xtatmaydi.
- So'rovlarni ikki marta takrorlash :: Takrorlash xatoni ko'paytiradi.
> O'qib, keyin yozsang, qatorni qulfla yoki shartli `UPDATE` ishlat.

## pg-tx-004 | transactions | 3
Deadlock ehtimolini kamaytiradigan amaliyot qaysi?
+ Hamma tranzaksiyada qatorlarni bir xil tartibda qulflash :: Deadlock ikki tranzaksiya bir-birining qulfini kutganda yuzaga keladi. Bir xil tartib bu halqani yo'qotadi.
- Tranzaksiyalarni iloji boricha uzun qilish :: Uzun tranzaksiya qulflarni uzoq ushlaydi va xavfni oshiradi.
- Har bir jadvaldan primary key'ni olib tashlash :: Bu qulflash tartibiga yordam bermaydi.
- Xato chiqqanda `COMMIT` ni qayta yuborish :: Bekor qilingan tranzaksiyani boshidan bajarish kerak.
> Bir xil tartib va qisqa tranzaksiya.

## pg-feat-001 | features | 1
`INSERT ... RETURNING id` nima beradi?
+ Qo'shilgan qatorning `id` qiymatini :: Alohida `SELECT` kerak bo'lmaydi.
- Jadvaldagi eng katta `id` qiymatini :: U aynan shu so'rov qo'shgan qatorni qaytaradi.
- Qo'shilgan qatorlar sonini :: Son buyruq natijasida alohida beriladi.
- Keyingi bo'sh `id` qiymatini :: Bu sequence vazifasi.
> Yozish va o'qish bitta so'rovda: `RETURNING`.

## pg-feat-002 | features | 2
`INSERT ... ON CONFLICT (email) DO UPDATE` ishlashi uchun nima shart?
+ `email` da unique indeks yoki cheklov bo'lishi :: PostgreSQL to'qnashuvni aynan shu indeks orqali aniqlaydi.
- `email` da oddiy indeks bo'lishi :: Oddiy indeks takrorni aniqlay olmaydi, so'rov xato beradi.
- Jadvalda trigger yozilgan bo'lishi :: Upsert uchun trigger kerak emas.
- So'rov `SERIALIZABLE` darajasida bajarilishi :: U standart darajada ham ishlaydi.
> Upsert = unique cheklov + `ON CONFLICT`.

## pg-feat-003 | features | 2
`json` va `jsonb` turlaridan qaysi biri qidiruv uchun mos va nega?
+ `jsonb`, u ikkilik ko'rinishda saqlanadi va GIN indeksni qo'llaydi :: Yozishda biroz ko'proq ish bo'ladi, o'qish va qidiruv esa tez.
- `json`, u matnni aynan saqlagani uchun tezroq qidiradi :: Har so'rovda matn qaytadan tahlil qilinadi.
- `json`, chunki `jsonb` ichki obyektlarni saqlamaydi :: `jsonb` har qanday ichma-ich tuzilmani saqlaydi.
- `jsonb`, chunki u kalitlar tartibini saqlaydi :: Aynan `jsonb` tartibni saqlamaydi.
> Deyarli har doim `jsonb`.

## pg-feat-004 | features | 2
`||` operatori satrlarda va `NULL` bilan qanday ishlaydi: `'a' || NULL`?
+ `NULL` :: Noma'lum qiymat bilan birlashtirish natijasi ham noma'lum. `concat()` esa `NULL` ni o'tkazib yuboradi.
- `'a'` :: Bu `concat('a', NULL)` natijasi.
- `'aNULL'` :: `NULL` matnga aylantirilmaydi.
- Xato chiqadi :: Bu ruxsat etilgan ifoda, faqat natijasi `NULL`.
> `NULL` xavfi bo'lsa, `concat` yoki `coalesce` ishlat.

## pg-ops-001 | operations | 2
Node.js serverida `Pool` nima uchun ishlatiladi?
+ Tayyor ulanishlarni qayta ishlatish uchun :: Har so'rovga yangi ulanish ochish qimmat, PostgreSQL'da ulanishlar soni ham cheklangan.
- So'rov natijalarini keshda saqlash uchun :: Pool natijalarni emas, ulanishlarni saqlaydi.
- Bazaning zaxira nusxasini olish uchun :: Buning uchun `pg_dump` bor.
- So'rovlarni avtomatik indekslash uchun :: Indekslarni o'zing yaratasan.
> Ilovaga bitta umumiy pool yetadi.

## pg-ops-002 | operations | 3
`VACUUM` nima uchun kerak?
+ MVCC qoldirgan eski qator versiyalari joyini bo'shatish uchun :: `UPDATE` va `DELETE` eski versiyani darhol o'chirmaydi. Odatda buni autovacuum bajaradi.
- Bazadagi foydalanilmagan jadvallarni o'chirish uchun :: U jadvallarga tegmaydi, faqat o'lik qatorlarni tozalaydi.
- Barcha ulanishlarni yopib, serverni qayta yoqish uchun :: U ishlayotgan bazada bajariladi.
- Ma'lumotni boshqa serverga ko'chirish uchun :: Bu replikatsiya yoki dump ishi.
> Autovacuum'ni o'chirib qo'yma.

## pg-ops-003 | operations | 1
Baza sxemasidagi o'zgarishlarni jamoada boshqarishning to'g'ri usuli qaysi?
+ Migratsiya fayllari orqali, ular Git'da saqlanadi :: Har muhitda bir xil o'zgarish bir xil tartibda qo'llanadi.
- Har dasturchi production'da qo'lda `ALTER TABLE` yozadi :: O'zgarish tarixi qolmaydi va muhitlar farqlanib ketadi.
- Jadvallar har deploy'da o'chirilib, qaytadan yaratiladi :: Foydalanuvchi ma'lumotlari yo'qoladi.
- Sxema README'da matn bilan tasvirlanadi :: Matn bazaga avtomatik qo'llanmaydi.
> Sxema o'zgarishi = migratsiya fayli.

## pg-ops-004 | operations | 3
Ishlab turgan katta jadvalga yozishni to'xtatmasdan indeks qo'shish uchun nima yoziladi?
+ `CREATE INDEX CONCURRENTLY` :: U yozishni bloklamaydi, lekin sekinroq va tranzaksiya bloki ichida ishlamaydi.
- `CREATE INDEX` ni kechasi bajarish :: Oddiy usul jadvalga yozishni indeks qurilguncha to'xtatadi.
- `CREATE UNIQUE INDEX` :: Unique bo'lishi qulflashni kamaytirmaydi.
- `REINDEX TABLE` :: U mavjud indekslarni qayta quradi va yozishni bloklaydi.
> Production'da indeks: `CONCURRENTLY`.
