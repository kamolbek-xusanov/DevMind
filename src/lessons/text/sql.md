# SQL
Bu darslik SQL so'rovlarini noldan tushuntiradi: tanlash, bog'lash, guruhlash, ichki so'rov va o'zgartirish.

Misollarda ikki jadval bor:

```text
students                      grades
id | name  | city     | age   id | student_id | subject | score
1  | Ali   | Buxoro   | 20    1  | 1          | js      | 80
2  | Vali  | Samarqand| 25    2  | 1          | sql     | 60
3  | Laylo | NULL     | 22    3  | 2          | js      | 95
```

## select-filter
So'rov uch savolga javob beradi: nimani, qayerdan, qaysi shart bilan?

```sql
SELECT name, age
FROM students
WHERE age >= 21
ORDER BY age DESC   -- kattadan kichikka, ASC teskarisi
LIMIT 2;
-- Vali 25, Laylo 22
```

`DISTINCT` natijadagi bir xil qatorlardan bittasini qoldiradi: `SELECT DISTINCT subject FROM grades` `js` va `sql` ni beradi.

**NULL** qiymat yo'qligini bildiradi. U hech narsaga teng emas, o'ziga ham. Shuning uchun `=` bilan emas, `IS` bilan tekshiriladi:

```sql
SELECT name FROM students WHERE city IS NULL;      -- Laylo
SELECT name FROM students WHERE city IS NOT NULL;  -- Ali, Vali
SELECT name FROM students WHERE city <> 'Buxoro';  -- faqat Vali
```

Oxirgi so'rovda Laylo yo'q: noma'lum shahar haqida baza "Buxoro emas" deb ayta olmaydi.

**AND kuchliroq.** `AND` `OR` dan oldin bajariladi, xuddi ko'paytirish qo'shishdan oldin bajarilgandek. Niyatingizni qavs bilan yozing:

```sql
WHERE (subject = 'js' OR subject = 'sql') AND score > 70;
WHERE subject IN ('js', 'sql') AND score > 70;  -- xuddi shu, qisqaroq
```

! `ORDER BY` siz `LIMIT` qaysi qatorlarni berishi kafolatlanmagan.
> `NULL` uchun `IS`, `OR` uchun qavs.

## joins
**JOIN** ikki jadval qatorlarini shart bo'yicha yonma-yon qo'yadi.

```sql
SELECT s.name, g.subject, g.score
FROM students s
JOIN grades g ON g.student_id = s.id;
-- Ali js 80 | Ali sql 60 | Vali js 95
```

`JOIN` va `INNER JOIN` bir xil. Bahosi yo'q Laylo chiqmaydi, chunki uning jufti yo'q.

**LEFT JOIN** chapdagi hamma qatorni saqlaydi. Jufti bo'lmasa, o'ng ustunlar `NULL` bo'ladi:

```sql
SELECT s.name, g.score
FROM students s
LEFT JOIN grades g ON g.student_id = s.id;
-- Ali 80 | Ali 60 | Vali 95 | Laylo NULL
```

Shu `NULL` orqali juftsiz qatorlarni topasiz: o'ng jadvalning kalit ustuni bo'sh bo'lgan qatorlar qoladi.

**ON va WHERE farqi.** `ON` juftlashda ishlaydi, `WHERE` tayyor natijani keyin filtrlaydi. LEFT JOIN'da bu muhim:

```sql
-- Hamma talaba, yonida faqat sql bahosi
LEFT JOIN grades g ON g.student_id = s.id AND g.subject = 'sql'
-- Ali 60 | Vali NULL | Laylo NULL

-- WHERE da yozilsa, NULL qatorlar shartdan o'tmaydi
LEFT JOIN grades g ON g.student_id = s.id WHERE g.subject = 'sql'
-- faqat Ali 60
```

**CROSS JOIN** har qatorni har qator bilan juftlaydi. 5 o'lcham va 2 rang 10 ta variant beradi.

! `ON` shartini unutsangiz yoki noto'g'ri yozsangiz, qatorlar soni ko'payib, yig'indilar oshib ketadi.
> LEFT JOIN'da o'ng jadval sharti `ON` ichida turadi.

## grouping
**Aggregat** funksiya ko'p qatordan bitta qiymat chiqaradi: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`. `GROUP BY` buni har bir guruh uchun alohida qiladi.

```sql
SELECT subject, AVG(score) AS average, MAX(score) AS best
FROM grades
GROUP BY subject;
-- js 87.5 95 | sql 60 60
```

`SELECT` dagi har ustun yo guruh kaliti, yo aggregat bo'lishi kerak.

**COUNT ikki xil.** `COUNT(*)` qatorlarni sanaydi. `COUNT(ustun)` shu ustuni bo'sh bo'lmaganlarni sanaydi. Bizda `COUNT(*)` talabalar uchun 3, `COUNT(city)` esa 2.

**WHERE va HAVING.** `WHERE` qatorlarni guruhlashdan oldin tanlaydi. `HAVING` tayyor guruhlarni tanlaydi, unda aggregat ishlatish mumkin.

```sql
SELECT student_id, AVG(score)
FROM grades
WHERE subject <> 'art'      -- qatorlar
GROUP BY student_id
HAVING AVG(score) >= 75;    -- guruhlar
-- 2-talaba, 95
```

Yozilish tartibi bilan bajarilish tartibi boshqacha. Baza avval jadvalni oladi, qatorlarni tanlaydi, guruhlaydi, guruhlarni tanlaydi. Shundan keyin `SELECT` ustunlarini hisoblab, oxirida tartiblaydi. Shuning uchun `SELECT` da bergan nomingizni (`average`) `WHERE` hali bilmaydi, `ORDER BY` esa biladi.

! `WHERE COUNT(*) > 5` xato beradi. Guruhlar hali hosil bo'lmagan.
> Qatorga `WHERE`, guruhga `HAVING`.

## subqueries
**Ichki so'rov** boshqa so'rov ichida turadi. Bitta qiymat qaytarsa, uni oddiy son kabi ishlatasiz:

```sql
SELECT name FROM students
WHERE age = (SELECT MIN(age) FROM students);  -- eng yoshi: Ali
```

Ro'yxat qaytarsa, `IN` yoki `EXISTS` ishlatasiz:

```sql
SELECT name FROM students s
WHERE EXISTS (SELECT 1 FROM grades g WHERE g.student_id = s.id AND g.score > 90);
-- Vali
```

**NOT IN tuzog'i.** Ro'yxatda bitta `NULL` bo'lsa, `x NOT IN (1, NULL)` sharti `x <> 1 AND x <> NULL` ga aylanadi. Oxirgi qism noma'lum, shuning uchun butun shart hech qachon rost bo'lmaydi. `NOT EXISTS` bu muammodan xoli.

**CTE** oraliq natijaga nom beradi va uzun so'rovni bosqichlarga bo'ladi:

```sql
WITH averages AS (
  SELECT student_id, AVG(score) AS average FROM grades GROUP BY student_id
)
SELECT s.name, a.average
FROM averages a JOIN students s ON s.id = a.student_id;
```

**Window funksiya** guruh bo'yicha hisoblaydi, lekin qatorlarni birlashtirmaydi. `PARTITION BY` guruhni, `ORDER BY` guruh ichidagi tartibni beradi:

```sql
SELECT * FROM (
  SELECT g.*, ROW_NUMBER() OVER (PARTITION BY subject ORDER BY score DESC) AS place
  FROM grades g
) ranked
WHERE place = 1;   -- har fandan eng yuqori baho
```

! Window natijasini shu so'rovning `WHERE` qismida ishlatib bo'lmaydi. Uni ichki so'rovga o'rang.
> "Har guruhdan bittasi" desa, `ROW_NUMBER()` ni eslang.

## modification
Uchta buyruq ma'lumotni o'zgartiradi:

```sql
INSERT INTO students (name, city, age) VALUES ('Sardor', 'Xiva', 21);
UPDATE students SET city = 'Urganch', age = 22 WHERE id = 4;
DELETE FROM students WHERE id = 4;
```

`UPDATE` va `DELETE` da `WHERE` qaysi qatorlar ekanini aytadi. U yozilmasa, buyruq butun jadvalga qo'llanadi. Avval shu shart bilan `SELECT` qilib ko'ring.

**SQL injection.** Matnni so'rovga qo'shib yozsangiz, foydalanuvchi yozgan matn buyruqqa aylanadi:

```js run
const input = "x' OR '1'='1";
console.log(`SELECT * FROM students WHERE name = '${input}'`);
```
```out
SELECT * FROM students WHERE name = 'x' OR '1'='1'
```

Bu shart har doim rost, hamma qator qaytadi. Parametr ishlatsangiz, qiymat so'rovdan alohida boradi va buyruq bo'la olmaydi:

```js
await pool.query('SELECT * FROM students WHERE name = $1', [input]);
```

**Tranzaksiya** bog'liq o'zgarishlarni birlashtiradi. Orada xato chiqsa, hammasi bekor bo'ladi:

```sql
BEGIN;
INSERT INTO invoices (id, student_id) VALUES (10, 1);
INSERT INTO invoice_items (invoice_id, title) VALUES (10, 'Kurs');
COMMIT;   -- xato bo'lsa: ROLLBACK
```

! Qo'shtirnoqlarni qo'lda almashtirish himoya emas. Faqat parametr ishlating.
> Avval `SELECT`, keyin `UPDATE` yoki `DELETE`.
