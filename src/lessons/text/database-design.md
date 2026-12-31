# Database Design
Bu darslik jadvallarni qanday bo'lish, bog'lash va tez ishlatishni tushuntiradi.

## keys
**Primary key** har bir qatorni aniq ko'rsatadi. U takrorlanmaydi va bo'sh bo'lmaydi. Bitta jadvalda bitta primary key bor, lekin u bir necha ustundan iborat bo'lishi mumkin.

```sql
CREATE TABLE authors (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name  text NOT NULL
);
```

Kalit umr bo'yi o'zgarmasligi kerak. Email, pasport yoki telefon almashadi. Kalit o'zgarsa, unga ishora qilgan hamma jadvalni yangilash kerak bo'ladi. Shuning uchun ma'nosiz `id` olinadi, email esa `UNIQUE` bo'lib qoladi.

**Foreign key** boshqa jadvaldagi qatorga ishora. Baza bunday qator borligini tekshiradi.

```sql
CREATE TABLE books (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id bigint NOT NULL REFERENCES authors(id),
  title     text NOT NULL
);
-- authors da 999 yo'q bo'lsa, baza bu qatorni rad etadi:
INSERT INTO books (author_id, title) VALUES (999, 'Xato');
```

**UUID** id ni serverning o'zida yaratish imkonini beradi. UUIDv4 to'liq tasodifiy, shuning uchun yangi yozuvlar indeksning har xil joyiga tushadi. Katta jadvalda bu yozishni sekinlashtiradi. UUIDv7 vaqt bilan boshlanadi va tartibli tushadi.

! Foreign key ustuniga PostgreSQL avtomatik indeks qo'ymaydi. Uni o'zingiz qo'shasiz.
> Kalit ma'nosiz va o'zgarmas bo'lsin.

## relations
**Birga ko'p (1:N).** Bitta muallifda ko'p kitob bor. Havola "ko'p" tomonda turadi: har bir kitob o'z muallifini biladi.

**Ko'pga ko'p (N:M).** Kitobda ko'p teg, tegda ko'p kitob bor. Buni bitta ustun bilan yozib bo'lmaydi, **oraliq jadval** kerak.

```sql
CREATE TABLE book_tags (
  book_id bigint REFERENCES books(id),
  tag_id  bigint REFERENCES tags(id),
  PRIMARY KEY (book_id, tag_id)  -- bir juftlik faqat bir marta
);
```

Ikki ustunli kalit (yoki `UNIQUE (book_id, tag_id)`) takrorni baza darajasida to'xtatadi. Kod ichidagi tekshiruv ikki parallel so'rovni ushlamaydi.

Oraliq jadvalga qo'shimcha ma'lumot ham yozasiz: qo'shilgan sana, baho, rol.

**Daraxt.** Izohga javob, javobga yana javob yoziladi. Qator o'z jadvalidagi ota qatorga ishora qiladi:

```sql
CREATE TABLE comments (
  id        bigint PRIMARY KEY,
  parent_id bigint REFERENCES comments(id), -- eng yuqorida NULL
  body      text NOT NULL
);
```

Butun daraxtni `WITH RECURSIVE` so'rovi bilan o'qiysiz.

! `tag1, tag2, tag3` ustunlarini ochmang. To'rtinchi teg kelganda jadvalni o'zgartirishga to'g'ri keladi.
> 1:N da havola "ko'p" tomonda. N:M da oraliq jadval.

## normalization
**Normalizatsiya** har bir faktni bitta joyda saqlaydi. Takror bo'lsa, bittasi yangilanib, ikkinchisi eski qoladi.

**1NF: bitta katakda bitta qiymat.** Vergul bilan yozilgan ro'yxatdan qidirish va bog'lash qiyin.

```text
Yomon:   books(id, title, authors)      -> 'Ali, Vali'
Yaxshi:  books(id, title)
         book_authors(book_id, author_id)
```

**2NF: ustun butun kalitga bog'liq.** `order_items(order_id, product_id, product_name)` da nom faqat `product_id` ga bog'liq. U `products` da turishi kerak.

**3NF: ustun kalitdan boshqa ustunga bog'liq emas.** Mana bu jadvalda shahar nomi `city_id` ga bog'liq:

```text
Yomon:   users(id, name, city_id, city_name)
Yaxshi:  users(id, name, city_id)
         cities(id, name)
```

Birinchi holda shahar nomini tuzatish uchun minglab qatorni yangilaysiz. Ikkinchisida bitta qator yetadi.

**Denormalizatsiya** takrorni ataylab qaytaradi, masalan postda `comments_count` saqlash. U o'qishni tezlatadi, lekin yangilash mas'uliyatini sizga yuklaydi. Avval o'lchang, indeks bilan urinib ko'ring, keyin shunga o'ting.

! Buyurtmadagi narx nusxasi takror emas. U sotilgan paytdagi narx, mahsulotning hozirgi narxi esa boshqa fakt.
> Bitta fakt, bitta joy.

## choices
**Soft delete.** Qator o'chirilmaydi, `deleted_at` ga vaqt yoziladi. Uni qaytarish mumkin, lekin har bir so'rovga `deleted_at IS NULL` sharti kerak.

O'chirilgan qator ham `UNIQUE` cheklovda qatnashadi. Masalan, o'chirilgan loyiha nomi band bo'lib qoladi. **Partial unique indeks** faqat tirik qatorlarni tekshiradi:

```sql
CREATE UNIQUE INDEX projects_name_live
  ON projects (name)
  WHERE deleted_at IS NULL;
```

**Ruxsat etilgan qiymatlar.** Kod xato qilsa ham, baza noto'g'ri qiymatni o'tkazmasligi kerak:

```sql
CREATE TABLE tasks (
  id       bigint PRIMARY KEY,
  priority text NOT NULL CHECK (priority IN ('low', 'normal', 'high'))
);
```

`ENUM` turi ham shu ishni qiladi. `CHECK` ni o'zgartirish osonroq.

**Pul tarixi.** Faqat oxirgi qoldiqni saqlasangiz, u qayerdan kelganini isbotlab bo'lmaydi. Har bir harakatni alohida qator qilib yozing, qoldiq esa yig'indidan chiqadi.

```sql
CREATE TABLE ledger (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id bigint NOT NULL,
  amount     numeric(14, 2) NOT NULL,  -- kirim musbat, chiqim manfiy
  reason     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
SELECT SUM(amount) FROM ledger WHERE account_id = 7;
```

! Harakatlar jadvalidagi qatorni tahrirlamang. Xato bo'lsa, teskari harakat yozing.
> Qoidani bazaga yozing, kod uni unutishi mumkin.

## performance
**N+1.** Avval 50 ta kitob olasiz (1 so'rov), keyin har birining muallifi uchun alohida so'rov yuborasiz (50 so'rov). Jami 51 ta.

```js run
let queries = 0;
const db = (rows) => { queries++; return rows; };
const books = db([{ a: 1 }, { a: 2 }, { a: 1 }]);
books.forEach((b) => db({ id: b.a }));            // har kitobga bittadan
console.log('N+1:', queries);

queries = 0;
const ids = new Set(db([{ a: 1 }, { a: 2 }, { a: 1 }]).map((b) => b.a));
db([...ids].map((id) => ({ id })));               // WHERE id IN (1, 2)
console.log('Birga:', queries);
```
```out
N+1: 4
Birga: 2
```

`JOIN` yoki `IN (...)` buni hal qiladi.

**Indeks** kitob oxiridagi ko'rsatkichga o'xshaydi: baza butun jadvalni varaqlamaydi. `WHERE`, `JOIN` va `ORDER BY` da ko'p uchraydigan ustunlarga qo'ying. Har bir indeks yozishni sekinlashtiradi, shuning uchun hamma ustunga qo'ymang.

**Read replica** asosiy bazaning nusxasi. O'qish so'rovlari unga ketadi, yozish asosiy bazada qoladi. Nusxa biroz kechikadi: hozir yozilgan qator u yerda darhol ko'rinmasligi mumkin.

**Sharding** ma'lumotni bir nechta serverga bo'ladi. Bo'lish kaliti yuklamani teng taqsimlashi kerak. Qiymatlarning ko'pi bitta guruhga tushsa, bitta server band bo'ladi, qolganlari bo'sh turadi. Bu **hot shard**. `user_id` hash'i kabi teng tarqaladigan kalit oling.

! Hozirgina saqlangan profilni replikadan o'qisangiz, foydalanuvchi eski ma'lumotni ko'radi. Bunday o'qishni asosiy bazadan qiling.
> Avval so'rovlar sonini kamaytiring, keyin indeks, oxirida yangi server.
