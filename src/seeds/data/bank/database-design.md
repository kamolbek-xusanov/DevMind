# Database Design

@topic keys | Kalitlar va yaxlitlik | Primary, foreign, natural kalit.
@topic relations | Bog'lanishlar | 1:1, 1:N, N:M.
@topic normalization | Normalizatsiya | 1NF, 2NF, 3NF va denormalizatsiya.
@topic choices | Sxema qarorlari | Soft delete, tarix, turlar.
@topic performance | Unumdorlik va o'sish | Indeks, N+1, sharding.

## dbd-key-001 | keys | 1
Primary key qanday bo'lishi shart?
+ Takrorlanmas va `NULL` bo'lmagan :: U har qatorni aniq topishga xizmat qiladi.
- Faqat ketma-ket butun son :: UUID yoki satr ham bo'la oladi.
- Foydalanuvchi eslab qoladigan qisqa so'z :: Kalit odam uchun emas, baza uchun.
- Har kuni yangilanib turadigan qiymat :: Kalit o'zgarmasligi kerak, unga boshqa jadvallar bog'langan.
> Primary key: unique, `NOT NULL`, barqaror.

## dbd-key-002 | keys | 2
Telefon raqamini primary key qilish nega yomon fikr?
+ U o'zgarishi mumkin, kalit esa barqaror bo'lishi kerak :: Raqam almashsa, hamma bog'liq jadvallar yangilanadi. Ichki `id` ishlatib, telefonga unique cheklov qo'yish yaxshiroq.
- Baza raqamli satrni kalit qila olmaydi :: Texnik jihatdan mumkin.
- Telefon raqamlari hech qachon takrorlanmaydi :: Bu kalit uchun afzallik bo'lardi, kamchilik emas.
- Kalit faqat harflardan iborat bo'lishi kerak :: Bunday qoida yo'q.
> Hayotdagi qiymat o'zgaradi, ichki `id` o'zgarmaydi.

## dbd-key-003 | keys | 1
Foreign key nimani kafolatlaydi?
+ Havola qilingan qator haqiqatan mavjudligini :: Baza yo'q foydalanuvchiga buyurtma yozishga ruxsat bermaydi.
- Jadvaldagi so'rovlar har doim tez ishlashini :: Tezlik uchun indeks kerak.
- Ustundagi qiymatlar takrorlanmasligini :: Buni unique cheklov ta'minlaydi.
- Ustundagi ma'lumot shifrlanganligini :: Shifrlash alohida mexanizm.
> Foreign key = yetim qatorlardan himoya.

## dbd-key-004 | keys | 3
Tasodifiy UUIDv4 ni juda katta jadvalda primary key qilishning kamchiligi nima?
+ Yangi yozuvlar indeksning tarqoq joylariga tushadi :: Bu yozish va kesh samarasini pasaytiradi. UUIDv7 kabi vaqt bo'yicha tartibli kalitlar bu muammoni kamaytiradi.
- Ikki server bir vaqtda kalit yarata olmaydi :: UUID aynan shunga qulay.
- Har ming yozuvda takrorlanish kutiladi :: Takrorlanish ehtimoli amalda nolga yaqin.
- UUID ustuniga foreign key qo'yib bo'lmaydi :: Qo'yish mumkin.
> Katta jadvalda vaqt bo'yicha tartibli id afzal.

## dbd-rel-001 | relations | 1
Bitta foydalanuvchida ko'p buyurtma bor. Foreign key qaysi jadvalda turadi?
+ `orders` jadvalida :: 1:N bog'lanishda kalit "ko'p" tomonda bo'ladi: `orders.user_id`.
- `users` jadvalida :: Bitta qatorga ko'p buyurtma id'sini to'g'ri joylab bo'lmaydi.
- Ikkala jadvalda ham :: Bir xil ma'lumot ikki joyda turib, ziddiyat chiqaradi.
- Alohida uchinchi jadvalda :: Bu N:M bog'lanish uchun kerak.
> 1:N da kalit "ko'p" tomonda.

## dbd-rel-002 | relations | 1
Talaba ko'p kursga, kurs ko'p talabaga ega. Bu qanday modellashtiriladi?
+ Oraliq jadval bilan: `enrollments(student_id, course_id)` :: N:M bog'lanish ikkita 1:N ga ajratiladi. Baho kabi maydon ham shu jadvalga yoziladi.
- `students` da `course_1`, `course_2` ustunlari bilan :: Kurslar soni ustunlar soni bilan cheklanib qoladi.
- `courses` da vergul bilan ajratilgan talabalar ro'yxati bilan :: Qidirish, bog'lash va yaxlitlikni tekshirish qiyin.
- Har kurs uchun alohida jadval bilan :: Yangi kurs qo'shish sxemani o'zgartirishni talab qiladi.
> N:M = oraliq jadval.

## dbd-rel-003 | relations | 2
`enrollments` jadvalida talaba bitta kursga ikki marta yozilmasligi uchun nima qo'yiladi?
+ `UNIQUE (student_id, course_id)` :: Juftlik takrorlanmaydi, lekin talaba boshqa kurslarga yozila oladi.
- `UNIQUE (student_id)` :: Talaba faqat bitta kursga yozila oladigan bo'lib qoladi.
- `UNIQUE (course_id)` :: Kursga faqat bitta talaba sig'adigan bo'lib qoladi.
- `INDEX (student_id, course_id)` :: Oddiy indeks takrorga ruxsat beradi.
> Juftlik takrorlanmasin = birgalikdagi unique.

## dbd-rel-004 | relations | 3
Kategoriyalar cheksiz ichma-ich joylashadi. Relatsion bazada eng sodda model qaysi?
+ O'ziga havola: `categories.parent_id` :: Daraxt rekursiv CTE bilan o'qiladi.
- Har daraja uchun alohida jadval :: Darajalar soni oldindan noma'lum.
- `level_1`, `level_2` ustunlari :: Chuqurlik ustunlar soni bilan cheklanadi.
- Hamma nomlar bitta satr ustunida :: Ko'chirish va qidirish ishonchsiz bo'ladi.
> Daraxt = `parent_id` + rekursiv so'rov.

## dbd-norm-001 | normalization | 1
Bitta katakda `"js, sql, git"` ko'rinishida ko'nikmalar saqlangan. Qaysi normal forma buzilgan?
+ 1NF :: Birinchi normal forma har katakda bitta bo'linmas qiymat bo'lishini talab qiladi.
- 2NF :: U qo'shma kalitning bir qismiga bog'liqlik haqida.
- 3NF :: U kalit bo'lmagan ustunlar orasidagi bog'liqlik haqida.
- Hech qaysi :: Ro'yxatni bitta katakda saqlash 1NF'ni buzadi.
> 1NF: bitta katak, bitta qiymat.

## dbd-norm-002 | normalization | 2
`employees(id, department_id, department_name)` jadvalida qanday muammo bor?
+ Bo'lim nomi har xodimda takrorlanadi :: Yangilashda nomlar farqlanib qoladi. `department_name` kalitga emas, `department_id` ga bog'liq. Bu 3NF buzilishi.
- Bo'lim nomini satr turida saqlab bo'lmaydi :: Satr turi mos keladi.
- Xodimning primary key'i yo'q :: `id` ustuni bor.
- Bitta bo'limda faqat bitta xodim bo'la oladi :: Jadval bunday cheklov qo'ymaydi.
> Nom bitta joyda tursin: `departments`.

## dbd-norm-003 | normalization | 2
Normalizatsiyaning asosiy maqsadi nima?
+ Takrorni va yangilash xatolarini kamaytirish :: Har fakt bitta joyda saqlansa, u bir vaqtda ikki xil bo'lib qolmaydi.
- Har qanday so'rovni tezlashtirish :: Ko'p JOIN aksincha, ba'zi o'qishlarni sekinlashtiradi.
- Jadvallar sonini kamaytirish :: Odatda jadvallar ko'payadi.
- Ma'lumotni shifrlab saqlash :: Bu xavfsizlik vazifasi.
> Bitta fakt, bitta joy.

## dbd-norm-004 | normalization | 3
Denormalizatsiya qachon oqlanadi?
+ O'lchov o'qish sekinligini isbotlaganda :: Yangilash ham nazorat ostida bo'lishi kerak. Masalan, postdagi `comments_count`. Uni tranzaksiya yoki navbat orqali moslab turish kerak.
- Loyihaning birinchi kunida, har ehtimolga qarshi :: Muammo ko'rinmasdan murakkablik qo'shiladi.
- Ma'lumot juda tez-tez o'zgarib turganda :: Har o'zgarishda nusxalarni yangilash qimmat.
- Yaxlitlik tezlikdan muhimroq bo'lganda :: Bunda normal shakl afzal.
> Avval o'lcha, keyin denormalizatsiya qil.

## dbd-ch-001 | choices | 1
Soft delete nima?
+ Qatorni o'chirmasdan `deleted_at` bilan belgilash :: Ma'lumotni tiklash mumkin. Hamma so'rovda bu belgini hisobga olish kerak.
- Qatorni sekin-asta bo'laklab o'chirish :: Bu ommaviy o'chirish usuli, atama boshqa narsani bildiradi.
- Faqat bo'sh maydonlarni o'chirish :: Maydonlar o'zgarmaydi, faqat belgi qo'yiladi.
- Qatorni zaxira nusxa bilan birga o'chirish :: Aynan ma'lumot saqlanib qolishi maqsad.
> Soft delete = belgi, haqiqiy o'chirish emas.

## dbd-ch-002 | choices | 2
Soft delete ishlatilgan `users` jadvalida o'chirilgan email bilan qayta ro'yxatdan o'tish kerak. Unique cheklov qanday yoziladi?
+ Faqat `deleted_at IS NULL` qatorlar uchun partial unique indeks :: Faol foydalanuvchilarda takror bo'lmaydi, o'chirilganlari xalaqit bermaydi.
- `email` ustunidan unique cheklovni olib tashlash :: Faol foydalanuvchilarda ham takror paydo bo'ladi.
- `email` va `id` bo'yicha birgalikda unique :: `id` har doim har xil, cheklov hech narsani to'xtatmaydi.
- `deleted_at` ustuniga unique cheklov :: Bu email takroriga aloqador emas.
> Soft delete + unique = partial indeks.

## dbd-ch-003 | choices | 2
Buyurtma holati faqat `new`, `paid`, `shipped` bo'lishi kerak. Buni baza darajasida nima ta'minlaydi?
+ `CHECK` cheklovi yoki `ENUM` turi :: Noto'g'ri qiymat qaysi dasturdan kelsa ham rad etiladi.
- Frontend'dagi ochiladigan ro'yxat :: API orqali boshqa qiymat yuborish mumkin.
- Ustun nomini `status_enum` deb atash :: Nom qiymatlarni cheklamaydi.
- README'dagi qiymatlar ro'yxati :: Hujjat bazani majburlamaydi.
> Muhim qoidani bazaga ham yoz.

## dbd-ch-004 | choices | 3
Hisob qoldig'ini faqat `balance` ustunida saqlash nega yetarli emas?
+ Qoldiq qanday hosil bo'lganini tekshirib bo'lmaydi :: O'zgarishlar tarixi yo'q. Har harakat o'zgarmas yozuv bo'lsa (ledger), qoldiqni qayta hisoblab tekshirish mumkin.
- `balance` ustuni manfiy son saqlay olmaydi :: Sonli turlar manfiy qiymatni saqlaydi.
- Bitta ustunga indeks qo'yib bo'lmaydi :: Qo'yish mumkin, lekin muammo tarixda.
- Qoldiqni ikki foydalanuvchi ko'ra olmaydi :: Ko'rish ruxsati bunga bog'liq emas.
> Pul uchun harakatlar tarixi majburiy.

## dbd-perf-001 | performance | 2
N+1 muammosi nima?
+ Ro'yxatga 1 so'rov, keyin har element uchun yana bittadan so'rov :: 100 ta post va muallifi uchun 101 so'rov ketadi. JOIN yoki `IN` bilan 1-2 taga tushadi.
- Jadvalda N ta ustun o'rniga N+1 ustun bo'lishi :: Atama so'rovlar soniga tegishli.
- Indeksdagi oxirgi element o'qilmay qolishi :: Bunday hodisa yo'q.
- Har so'rov natijasida bitta ortiqcha qator qaytishi :: Natija to'g'ri, faqat so'rovlar ko'p.
> Sikl ichida so'rov ko'rsang, N+1 ni o'yla.

## dbd-perf-002 | performance | 1
Qaysi ustunlarga indeks qo'yish birinchi navbatda o'ylanadi?
+ Qidirish va bog'lashda ko'p ishlatiladiganlarga :: Ular `WHERE`, `JOIN` va `ORDER BY` da uchraydi. Indeks aynan qidirish, bog'lash va tartiblashni tezlashtiradi.
- Jadvaldagi hamma ustunlarga :: Yozish sekinlashadi va joy ko'p ketadi.
- Faqat uzun matnli ustunlarga :: Uzun matn oddiy indeks uchun qulay emas.
- Hech qachon so'ralmaydigan ustunlarga :: Bunday indeksdan foyda yo'q.
> Indeksni real so'rovlardan kelib chiqib tanla.

## dbd-perf-003 | performance | 2
Read replica nimaga yordam beradi?
+ O'qish yuklamasini asosiy bazadan ajratishga :: Yozish asosiy bazada qoladi. Replika biroz kechikishi mumkin.
- Yozish tezligini bir necha barobar oshirishga :: Hamma yozuv baribir asosiy bazadan o'tadi.
- Zaxira nusxadan butunlay voz kechishga :: Xato bilan o'chirilgan ma'lumot replikada ham o'chadi.
- Sxemani avtomatik normallashtirishga :: Replika ma'lumotni nusxalaydi, tuzilmani o'zgartirmaydi.
> Replika = o'qish uchun, zaxira o'rnini bosmaydi.

## dbd-perf-004 | performance | 3
Ma'lumot `country` bo'yicha shard'larga bo'lingan va foydalanuvchilarning 80 foizi bitta mamlakatdan. Muammo nima?
+ Hot shard: yuklama deyarli bitta serverga tushadi :: Yaxshi shard kaliti qiymatlarni teng taqsimlashi va so'rovlarda qatnashishi kerak.
- Boshqa shard'lar avtomatik o'chib qoladi :: Ular ishlaydi, faqat bo'sh turadi.
- Mamlakat nomini kalit qilib bo'lmaydi :: Texnik jihatdan mumkin, taqsimot yomon.
- Har so'rov hamma shard'ga yuborilishi shart :: `country` berilsa, bitta shard yetadi.
> Shard kaliti yuklamani teng taqsimlasin.
