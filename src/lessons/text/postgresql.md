# PostgreSQL
Bu darslik PostgreSQL turlari, indekslari, tranzaksiyalari va kundalik ishlarini tushuntiradi.

## types-constraints
To'g'ri tur xatoni bazaning o'zida to'xtatadi.

- **numeric(10, 2)** aniq o'nli son: jami 10 raqam, 2 tasi verguldan keyin. Pul uchun shu mos.
- **real, double precision** taxminiy son. O'lchov uchun mos, pulda tiyin farqi yig'iladi.
- **text** matn. Uzunlik kerak bo'lsa, `CHECK` qo'shasiz.
- **timestamptz** aniq vaqt lahzasi. Kiritilgan vaqt UTC'ga o'tkaziladi, o'qiganda sessiya zonasida ko'rsatiladi. Zonaning nomi saqlanmaydi.

```sql
CREATE TABLE courses (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title      text NOT NULL,
  price      numeric(10, 2) NOT NULL CHECK (price >= 0),
  starts_at  timestamptz NOT NULL DEFAULT now()
);
```

**Bog'liq qatorlar.** Ota qator o'chirilganda nima bo'lishini siz tanlaysiz:

```sql
CREATE TABLE lessons (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id bigint NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title     text NOT NULL
);
```

- `CASCADE`: kurs bilan darslari ham ketadi.
- `SET NULL`: havola bo'shab qoladi.
- Yozilmasa: darsi bor kursni o'chirishga ruxsat yo'q.

**UNIQUE va NULL.** `NULL` "noma'lum" degani. Ikki noma'lum qiymat teng hisoblanmaydi, shuning uchun ular cheklovni buzmaydi. PostgreSQL 15 dan `UNIQUE NULLS NOT DISTINCT` bilan buni o'zgartirasiz.

! `CASCADE` ni o'ylab qo'ying. Bitta foydalanuvchini o'chirish uning to'lov tarixini ham olib ketishi mumkin.
> Pul: `numeric`. Vaqt: `timestamptz`.

## indexes
Indekssiz baza jadvalni boshidan oxirigacha o'qiydi. Tur ko'rsatilmasa, PostgreSQL **B-tree** yaratadi. U tenglik, oraliq (`<`, `>`, `BETWEEN`) va tartiblash uchun mos. Massiv va `jsonb` uchun **GIN** bor.

```sql
CREATE INDEX ON lessons (course_id);
CREATE INDEX ON lessons (course_id, title); -- ikki ustunli
```

**Ifoda indeksi.** Indeks ustun qiymatini saqlaydi. So'rovda ustun funksiya ichida bo'lsa, saqlangan qiymat mos kelmaydi. Aynan shu ifodaga indeks qo'yasiz:

```sql
-- So'rov: WHERE date_part('year', born_on) = 2000
CREATE INDEX ON students (date_part('year', born_on));
```

**Partial indeks** faqat shartga mos qatorlarni saqlaydi. Jadval katta, kerakli qismi kichik bo'lsa, u ancha kam joy oladi:

```sql
CREATE INDEX ON messages (user_id) WHERE is_read = false;
```

**Tekshirish.** `EXPLAIN` faqat rejani ko'rsatadi. `EXPLAIN ANALYZE` so'rovni ishga tushiradi va haqiqiy vaqtni beradi.

```sql
EXPLAIN ANALYZE SELECT * FROM lessons WHERE course_id = 5;
-- Index Scan: indeks ishladi
-- Seq Scan: jadval to'liq o'qildi (kichik jadvalda bu normal)
```

! `EXPLAIN ANALYZE DELETE ...` qatorlarni haqiqatan o'chiradi. Uni `BEGIN` va `ROLLBACK` orasida ishlating.
> So'rovdagi ifoda qanday bo'lsa, indeks ham shunday.

## transactions
**Tranzaksiya** bir nechta amalni bitta butun qiladi. `COMMIT` hammasini saqlaydi, `ROLLBACK` hammasini qaytaradi.

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

**Isolation** parallel tranzaksiyalar bir-birini qanday ko'rishini belgilaydi:
- **Read Committed** (sozlanmasa shu): har bir so'rov saqlangan eng oxirgi holatni ko'radi.
- **Repeatable Read**: butun tranzaksiya bitta holatni ko'radi.
- **Serializable**: natija tranzaksiyalar navbat bilan bajarilgandek chiqadi. To'qnashuvda xato beradi, siz qayta urinasiz.

**Poyga.** Ikki so'rov oxirgi chiptani bir vaqtda o'qiydi, ikkalasi ham "1 ta bor" deb ko'radi va ikkalasi sotadi. Qatorni o'qiyotganda qulflang, ikkinchisi kutadi:

```sql
BEGIN;
SELECT seats FROM flights WHERE id = 3 FOR UPDATE; -- qulflandi
UPDATE flights SET seats = seats - 1 WHERE id = 3;
COMMIT;                                            -- qulf ochildi
```

Bitta so'rov ham yetadi: `UPDATE flights SET seats = seats - 1 WHERE id = 3 AND seats > 0`.

**Deadlock.** Birinchi tranzaksiya A ni ushlab, B ni kutadi. Ikkinchisi B ni ushlab, A ni kutadi. PostgreSQL bittasini bekor qiladi. Hamma kod qatorlarni bir tartibda (masalan, id o'sishi bo'yicha) qulflasa, bunday halqa hosil bo'lmaydi.

! Tranzaksiya ichida tashqi API'ni kutmang. Qulflar shu vaqt davomida band turadi.
> Yo hammasi, yo hech narsa.

## features
**RETURNING** yozilgan qatorni shu so'rovning o'zida qaytaradi. Ikkinchi `SELECT` kerak emas.

```sql
INSERT INTO courses (title, price) VALUES ('SQL', 90000)
RETURNING id, starts_at;
```

U `UPDATE` va `DELETE` bilan ham ishlaydi.

**ON CONFLICT** (upsert): qator bo'lmasa qo'shadi, bo'lsa yangilaydi. Baza "bor" ekanini unique cheklov orqali biladi, shuning uchun ko'rsatilgan ustunda u bo'lishi shart.

```sql
-- settings.user_id da UNIQUE bor
INSERT INTO settings (user_id, theme) VALUES (7, 'dark')
ON CONFLICT (user_id) DO UPDATE SET theme = EXCLUDED.theme;
```

`EXCLUDED` qo'shmoqchi bo'lgan qiymatingiz.

**json va jsonb.** `json` matnni kelgan holida saqlaydi va har safar qayta o'qiydi. `jsonb` tayyor ikkilik shaklda turadi, ichidan tez qidiradi va GIN indeks oladi.

```sql
CREATE INDEX ON events USING gin (data);
SELECT data->>'city' FROM events WHERE data @> '{"type": "login"}';
```

`->` JSON qaytaradi, `->>` matn qaytaradi.

**NULL yuqumli.** Hisobda bitta noma'lum qiymat bo'lsa, natija ham noma'lum:

```sql
SELECT 5 + NULL;                        -- NULL
SELECT concat('Ali', NULL, ' aka');     -- 'Ali aka': concat NULL'ni tashlaydi
SELECT 'Ali' || coalesce(NULL, '');     -- 'Ali'
```

! Hamma narsani `jsonb` ga solmang. Doim bor maydonlar uchun oddiy ustun tekshiruv va tur beradi.
> `coalesce(qiymat, zaxira)` bo'shliqni to'ldiradi.

## operations
**Ulanishlar.** Yangi ulanish ochish vaqt oladi, ularning soni ham cheklangan. **Pool** bir nechta tayyor ulanishni ushlab turadi va navbat bilan beradi.

```js
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

const { rows } = await pool.query('SELECT * FROM courses WHERE price < $1', [50000]);
```

Bitta so'rov uchun `pool.query` yetadi. Tranzaksiyada bitta ulanish kerak: `pool.connect()` oling, `finally` ichida `client.release()` qiling.

**VACUUM.** PostgreSQL `UPDATE` da eski qatorni joyida qoldirib, yangi versiya yozadi (**MVCC**). Shu tufayli o'qiyotganlar yozayotganlarni kutmaydi. Hech kimga kerak bo'lmagan eski versiyalarni `VACUUM` tozalaydi, joy qayta ishlatiladi. Odatda buni **autovacuum** o'zi bajaradi.

**Migratsiya.** Jadval o'zgarishini qo'lda yozsangiz, hamkasbingiz va server bazasi farq qilib qoladi. Har o'zgarish raqamlangan faylda, kod bilan birga Git'da turadi:

```sql
-- migrations/004_add_level.sql
ALTER TABLE courses ADD COLUMN level text NOT NULL DEFAULT 'beginner';
```

**Ishlab turgan jadvalga indeks.** Oddiy `CREATE INDEX` tugaguncha yozishni to'xtatadi. `CONCURRENTLY` yozishni to'smaydi, lekin sekinroq ishlaydi va tranzaksiya ichida ishlamaydi:

```sql
CREATE INDEX CONCURRENTLY lessons_title_idx ON lessons (title);
```

! `client.release()` unutilsa, pool tugaydi va hamma so'rov kutib qoladi.
> Serverdagi bazani qo'lda emas, migratsiya bilan o'zgartiring.
