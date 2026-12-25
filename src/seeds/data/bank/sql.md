# SQL

@topic select-filter | SELECT va filtrlash | WHERE, ORDER BY, NULL.
@topic joins | JOIN | INNER, LEFT va bog'lanishlar.
@topic grouping | Guruhlash va aggregat | GROUP BY, HAVING, COUNT.
@topic subqueries | Subquery, CTE va window | Murakkab so'rovlar.
@topic modification | Yozish va xavfsizlik | INSERT, UPDATE, DELETE, injection.

## sql-sel-001 | select-filter | 1
Natijadan takroriy shaharlarni olib tashlaydigan so'rov qaysi?
+ `SELECT DISTINCT city FROM users` :: `DISTINCT` bir xil qatorlardan bittasini qoldiradi.
- `SELECT UNIQUE(city) FROM users` :: Standart SQL'da bunday funksiya yo'q.
- `SELECT city FROM users ORDER BY city` :: Bu tartiblaydi, takrorlar qoladi.
- `SELECT COUNT(city) FROM users` :: Bu shaharlarni emas, sonni qaytaradi.
> Takrorsiz ro'yxat = `DISTINCT`.

## sql-sel-002 | select-filter | 2
`phone` qiymati yo'q foydalanuvchilarni topadigan shart qaysi?
+ `WHERE phone IS NULL` :: `NULL` noma'lum qiymat, uni faqat `IS NULL` bilan tekshirish mumkin.
- `WHERE phone = NULL` :: `NULL` bilan taqqoslash natijasi noma'lum bo'ladi, qator qaytmaydi.
- `WHERE phone = ''` :: Bo'sh satr va `NULL` standart SQL'da boshqa-boshqa qiymat.
- `WHERE NOT phone` :: Bu mantiqiy qiymat uchun, `NULL` ni tekshirmaydi.
> `NULL` uchun `IS NULL` yoki `IS NOT NULL`.

## sql-sel-003 | select-filter | 2
Quyidagi so'rov qaysi foydalanuvchilarni qaytaradi?
```sql
SELECT * FROM users
WHERE city = 'Toshkent' OR city = 'Buxoro' AND age > 30;
```
+ Toshkentdagi hammani va Buxorodagi 30 dan kattalarni :: `AND` `OR` dan oldin bajariladi, yosh sharti faqat Buxoroga tegishli.
- Ikkala shahardan faqat 30 dan kattalarni :: Buning uchun `OR` qismini qavsga olish kerak.
- Toshkentdagi 30 dan kattalarni va Buxorodagi hammani :: Yosh sharti Buxoro bilan bog'langan.
- Faqat Buxorodagi 30 dan kattalarni :: Toshkent sharti ham `OR` orqali qo'shiladi.
> `AND` va `OR` birga kelsa, qavs qo'y.

## sql-sel-004 | select-filter | 1
Eng qimmat 3 ta mahsulotni qaytaradigan so'rov qaysi?
+ `SELECT * FROM products ORDER BY price DESC LIMIT 3` :: `DESC` kattadan kichikka tartiblaydi, `LIMIT` birinchi uchtasini oladi.
- `SELECT * FROM products ORDER BY price LIMIT 3` :: Standart tartib o'sish bo'yicha, eng arzonlari chiqadi.
- `SELECT * FROM products LIMIT 3` :: Tartib berilmagan, qaysi qatorlar chiqishi kafolatlanmaydi.
- `SELECT MAX(price) FROM products LIMIT 3` :: Bu faqat bitta eng katta narxni beradi.
> Eng kattalari: `ORDER BY ... DESC LIMIT n`.

## sql-join-001 | joins | 1
`INNER JOIN` qaysi qatorlarni qaytaradi?
+ Ikkala jadvalda mosi bor qatorlarni :: Shart bajarilmagan qatorlar natijaga kirmaydi.
- Chap jadvalning hamma qatorlarini :: Bu `LEFT JOIN` natijasi.
- Ikkala jadvalning hamma qatorlarini :: Bu `FULL JOIN` natijasi.
- Faqat mosi topilmagan qatorlarni :: Buning uchun `LEFT JOIN` va `IS NULL` ishlatiladi.
> `INNER JOIN` = faqat mos juftliklar.

## sql-join-002 | joins | 2
Birorta ham buyurtmasi yo'q mijozlarni topadigan so'rov qaysi?
```sql
SELECT c.name FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
-- shu yerda shart
```
+ `WHERE o.id IS NULL` :: `LEFT JOIN` da mosi yo'q mijozning buyurtma ustunlari `NULL` bo'ladi.
- `WHERE o.id = 0` :: Mosi yo'q qatorda qiymat 0 emas, `NULL`.
- `WHERE c.id IS NULL` :: Mijoz ustunlari chap jadvaldan, ular to'ldirilgan bo'ladi.
- `WHERE o.id IS NOT NULL` :: Bu aksincha, buyurtmasi bor mijozlarni beradi.
> Mosi yo'qlar: `LEFT JOIN` + `IS NULL`.

## sql-join-003 | joins | 3
Hamma mijozlar va ularning faqat to'langan buyurtmalari kerak, buyurtmasi yo'q mijoz ham chiqsin. `status = 'paid'` sharti qayerda turadi?
+ `ON` ichida :: Shart bog'lash paytida qo'llanadi, mosi yo'q mijoz `NULL` bilan saqlanadi.
- `WHERE` ichida :: `NULL` bo'lgan qatorlar chiqib ketadi va natija `INNER JOIN` ga aylanadi.
- `HAVING` ichida :: U guruhlangan natijani filtrlaydi, bu yerda guruhlash yo'q.
- `ORDER BY` ichida :: U faqat tartiblaydi, filtrlamaydi.
> `LEFT JOIN` da o'ng jadval sharti `ON` da turadi.

## sql-join-004 | joins | 2
`users` da 3 qator, `colors` da 4 qator bor. `SELECT * FROM users CROSS JOIN colors` nechta qator beradi?
+ 12 :: `CROSS JOIN` har bir qatorni boshqa jadvalning har bir qatori bilan juftlaydi: 3 * 4.
- 7 :: Qatorlar qo'shilmaydi, ko'paytiriladi.
- 4 :: Bu faqat katta jadval qatorlari soni.
- 3 :: Bu bittadan mos kelgandagi natija bo'lardi.
> `CROSS JOIN` = n * m qator.

## sql-grp-001 | grouping | 1
Har shahardagi foydalanuvchilar sonini qaytaradigan so'rov qaysi?
+ `SELECT city, COUNT(*) FROM users GROUP BY city` :: `GROUP BY` qatorlarni shahar bo'yicha guruhlaydi, `COUNT(*)` har guruhni sanaydi.
- `SELECT city, COUNT(*) FROM users ORDER BY city` :: Guruhlash yo'q, so'rov xato beradi yoki noto'g'ri natija chiqaradi.
- `SELECT COUNT(DISTINCT city) FROM users` :: Bu nechta turli shahar borligini beradi.
- `SELECT city, SUM(city) FROM users GROUP BY city` :: `SUM` sonlarni qo'shadi, qatorlarni sanamaydi.
> "Har bir ... bo'yicha" = `GROUP BY`.

## sql-grp-002 | grouping | 2
Jadvalda 5 qator bor, ulardan 2 tasida `email` `NULL`. Quyidagi so'rov nima beradi?
```sql
SELECT COUNT(*), COUNT(email) FROM users;
```
+ `5, 3` :: `COUNT(*)` hamma qatorni, `COUNT(ustun)` faqat `NULL` bo'lmaganlarini sanaydi.
- `5, 5` :: `COUNT(email)` `NULL` qiymatlarni o'tkazib yuboradi.
- `3, 3` :: `COUNT(*)` ustun qiymatlariga qaramaydi.
- `5, 2` :: 2 bu `NULL` lar soni, ular sanalmaydi.
> `COUNT(*)` qatorlarni, `COUNT(x)` qiymatlarni sanaydi.

## sql-grp-003 | grouping | 2
10 tadan ko'p buyurtma bergan mijozlarni qaysi shart tanlaydi?
```sql
SELECT customer_id FROM orders
GROUP BY customer_id
-- shu yerda shart
```
+ `HAVING COUNT(*) > 10` :: `HAVING` guruhlashdan keyin ishlaydi va aggregat natijani tekshira oladi.
- `WHERE COUNT(*) > 10` :: `WHERE` guruhlashdan oldin ishlaydi, unda aggregat ishlatib bo'lmaydi.
- `LIMIT COUNT(*) > 10` :: `LIMIT` qatorlar sonini cheklaydi, shart tekshirmaydi.
- `ORDER BY COUNT(*) > 10` :: Bu tartiblaydi, qatorlarni olib tashlamaydi.
> Qator sharti `WHERE`, guruh sharti `HAVING`.

## sql-grp-004 | grouping | 3
SQL so'rovining mantiqiy bajarilish tartibi qaysi?
+ `FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY` :: Shu sababli `SELECT` dagi alias standart SQL'da `WHERE` da ko'rinmaydi, `ORDER BY` da esa ko'rinadi.
- `SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY` :: Bu yozilish tartibi, bajarilish tartibi emas.
- `FROM, SELECT, WHERE, HAVING, GROUP BY, ORDER BY` :: `HAVING` guruhlashdan keyin ishlaydi.
- `FROM, GROUP BY, WHERE, HAVING, ORDER BY, SELECT` :: `WHERE` guruhlashdan oldin qatorlarni kamaytiradi.
> Avval manba va filtr, keyin guruh, oxirida tanlash va tartib.

## sql-sub-001 | subqueries | 2
O'rtacha narxdan qimmat mahsulotlarni topadigan so'rov qaysi?
+ `SELECT * FROM products WHERE price > (SELECT AVG(price) FROM products)` :: Ichki so'rov bitta qiymat qaytaradi va har qator shu bilan solishtiriladi.
- `SELECT * FROM products WHERE price > AVG(price)` :: `WHERE` ichida aggregatni to'g'ridan-to'g'ri yozib bo'lmaydi.
- `SELECT AVG(price) FROM products WHERE price > 0` :: Bu mahsulotlarni emas, o'rtachani qaytaradi.
- `SELECT * FROM products GROUP BY price > AVG(price)` :: Bu filtrlash emas va aggregat bu joyda ruxsat etilmaydi.
> Aggregat bilan solishtirish uchun subquery kerak.

## sql-sub-002 | subqueries | 3
`WHERE id NOT IN (SELECT user_id FROM bans)` so'rovi hech narsa qaytarmayapti, holbuki bloklanmaganlar bor. Eng ehtimoliy sabab?
+ `bans.user_id` da `NULL` qiymat bor :: `NOT IN` `NULL` bilan solishtirganda noma'lum natija beradi va hamma qator chiqib ketadi. `NOT EXISTS` xavfsizroq.
- `bans` jadvali bo'sh :: Bo'sh ro'yxatda `NOT IN` hamma qatorni qaytaradi.
- `NOT IN` subquery bilan ishlamaydi :: U ishlaydi, muammo faqat `NULL` da.
- `bans.user_id` da takroriy qiymatlar bor :: Takrorlar natijaga ta'sir qilmaydi.
> `NULL` bo'lishi mumkin bo'lsa, `NOT EXISTS` ishlat.

## sql-sub-003 | subqueries | 3
Har mijozning eng so'nggi buyurtmasini tanlash uchun qaysi window ifoda mos?
+ `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC)` :: Har mijoz ichida raqamlash yangidan boshlanadi. Keyin raqami 1 bo'lgan qator olinadi.
- `ROW_NUMBER() OVER (ORDER BY created_at DESC)` :: Raqamlash butun jadval bo'yicha, mijozlarga bo'linmaydi.
- `COUNT(*) OVER (PARTITION BY customer_id)` :: Bu buyurtmalar sonini beradi, tartibini emas.
- `ROW_NUMBER() OVER (PARTITION BY created_at ORDER BY customer_id)` :: Bo'linish mijoz emas, sana bo'yicha bo'lib qolgan.
> Har guruhdan bittasi: `PARTITION BY` + `ROW_NUMBER`.

## sql-sub-004 | subqueries | 2
CTE (`WITH ... AS`) nima uchun ishlatiladi?
+ Oraliq natijaga nom berish uchun :: CTE faqat shu so'rov davomida mavjud va unga bir necha marta murojaat qilish mumkin.
- Yangi doimiy jadval yaratish uchun :: Buning uchun `CREATE TABLE` kerak.
- Jadvalga avtomatik indeks qo'yish uchun :: Buning uchun `CREATE INDEX` ishlatiladi.
- So'rov natijasini diskda keshlash uchun :: CTE so'rovlar orasida saqlanmaydi.
> CTE = so'rov ichidagi nomlangan natija.

## sql-mod-001 | modification | 1
`DELETE FROM users;` so'rovi nima qiladi?
+ Jadvaldagi hamma qatorni o'chiradi :: `WHERE` bo'lmasa, amal butun jadvalga qo'llanadi. Jadvalning o'zi qoladi.
- Jadvalni tuzilmasi bilan o'chiradi :: Bu `DROP TABLE users` ishi.
- Faqat birinchi qatorni o'chiradi :: `DELETE` avtomatik cheklov qo'ymaydi.
- Shart yo'qligi uchun xato beradi :: SQL `WHERE` ni majburiy qilmaydi.
> `UPDATE` va `DELETE` da avval `WHERE` ni tekshir.

## sql-mod-002 | modification | 2
SQL injection'dan asosiy himoya qaysi?
+ Qiymatlarni parametr sifatida uzatish :: `WHERE email = $1` da baza qiymatni kod emas, ma'lumot deb qabul qiladi.
- Qiymatlarni satrga qo'shib yozish :: Aynan shu usul injection'ga yo'l ochadi.
- So'rovni katta harflarda yozish :: Harf katta-kichikligi xavfsizlikka ta'sir qilmaydi.
- Kiritish maydonini uzunroq qilish :: Uzunlik zararli matnni to'xtatmaydi.
> SQL matniga foydalanuvchi qiymatini hech qachon qo'shma.

## sql-mod-003 | modification | 2
Bir hisobdan pul yechib, boshqasiga qo'shish nega bitta tranzaksiyada bo'lishi kerak?
+ Bittasi bajarilmasa, ikkalasi ham bekor bo'lishi uchun :: Bu atomiklik. Aks holda pul yechilib, yetib bormasligi mumkin.
- Ikkala so'rov tezroq bajarilishi uchun :: Tranzaksiyaning maqsadi tezlik emas, yaxlitlik.
- Boshqa foydalanuvchilar jadvalni ko'rmasligi uchun :: Jadval ko'rinib turadi, faqat tugallanmagan o'zgarish yashiriladi.
- Har bir so'rov alohida saqlanishi uchun :: Aksincha, ular birga saqlanadi yoki birga bekor bo'ladi.
> Bog'liq yozuvlar: `BEGIN`, keyin `COMMIT` yoki `ROLLBACK`.

## sql-mod-004 | modification | 1
Mavjud qatorni o'zgartiradigan buyruq qaysi?
+ `UPDATE users SET name = 'Ali' WHERE id = 1` :: `UPDATE` tanlangan qatorning ustunlarini yangilaydi.
- `INSERT INTO users (id, name) VALUES (1, 'Ali')` :: Bu yangi qator qo'shishga urinadi.
- `ALTER TABLE users SET name = 'Ali'` :: `ALTER TABLE` jadval tuzilmasini o'zgartiradi.
- `SELECT name = 'Ali' FROM users WHERE id = 1` :: Bu faqat o'qiydi va solishtirish natijasini beradi.
> Tuzilma uchun `ALTER`, ma'lumot uchun `UPDATE`.
