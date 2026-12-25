# REST API

@topic methods | HTTP metodlar | GET, POST, PUT, PATCH, DELETE.
@topic status-codes | Status kodlar | 2xx, 3xx, 4xx, 5xx.
@topic design | API dizayni | Resurs nomlari, versiya, sahifalash.
@topic auth | Autentifikatsiya va himoya | Token, cookie, rate limit.
@topic reliability | Ishonchlilik va kesh | Idempotentlik, ETag, retry.

## rest-met-001 | methods | 1
Ma'lumotni o'zgartirmasdan o'qish uchun qaysi metod ishlatiladi?
+ GET :: U xavfsiz (safe) metod, serverdagi holatni o'zgartirmasligi kerak.
- POST :: U odatda yangi resurs yaratadi yoki amal bajaradi.
- PATCH :: U resursni qisman o'zgartiradi.
- DELETE :: U resursni o'chiradi.
> GET hech narsani o'zgartirmasin.

## rest-met-002 | methods | 2
PUT va PATCH farqi nima?
+ PUT resursni to'liq almashtiradi, PATCH qisman o'zgartiradi :: PUT'da yuborilmagan maydon yo'qolishi mumkin, PATCH'da u saqlanadi.
- PUT yangi yaratadi, PATCH esa o'chiradi :: O'chirish uchun DELETE bor.
- PUT faqat JSON, PATCH faqat matn qabul qiladi :: Format metodga bog'liq emas.
- PUT tezroq, PATCH xavfsizroq :: Tezlik va xavfsizlik amalga oshirishga bog'liq.
> To'liq: PUT. Qisman: PATCH.

## rest-met-003 | methods | 2
Qaysi metod HTTP standartiga ko'ra idempotent emas?
+ POST :: Bir xil POST ikki marta yuborilsa, ikkita resurs yaratilishi mumkin.
- PUT :: Takroriy PUT resursni o'sha holatga keltiradi.
- DELETE :: Takroriy DELETE'dan keyin ham resurs yo'q holatda qoladi.
- GET :: O'qish holatni o'zgartirmaydi.
> Idempotent: necha marta yuborilsa ham natijaviy holat bir xil.

## rest-met-004 | methods | 3
DELETE birinchi marta 204, ikkinchi marta 404 qaytardi. Bu idempotentlikni buzadimi?
+ Yo'q, idempotentlik javob kodiga emas, server holatiga tegishli :: Ikkala holatda ham resurs yo'q, demak natijaviy holat bir xil.
- Ha, javoblar har doim bir xil bo'lishi shart :: Standart javob bir xilligini talab qilmaydi.
- Ha, 404 server ma'lumoti buzilganini bildiradi :: 404 faqat resurs topilmaganini bildiradi.
- Yo'q, chunki DELETE umuman idempotent hisoblanmaydi :: DELETE idempotent metodlar qatoriga kiradi.
> Idempotentlik holat haqida, status kodi haqida emas.

## rest-st-001 | status-codes | 1
So'ralgan resurs mavjud bo'lmasa, qaysi kod qaytariladi?
+ 404 :: Not Found resurs topilmaganini bildiradi.
- 200 :: Bu muvaffaqiyatni bildiradi va mijozni chalg'itadi.
- 500 :: Bu server ichidagi kutilmagan xato uchun.
- 401 :: Bu foydalanuvchi tizimga kirmaganini bildiradi.
> Topilmadi = 404.

## rest-st-002 | status-codes | 1
5xx kodlari nimani bildiradi?
+ Xato server tomonida :: So'rov to'g'ri bo'lishi mumkin, server uni bajara olmadi.
- Xato mijoz so'rovida :: Bu 4xx guruhi.
- So'rov boshqa manzilga yo'naltirildi :: Bu 3xx guruhi.
- So'rov muvaffaqiyatli bajarildi :: Bu 2xx guruhi.
> 4xx: mijoz. 5xx: server.

## rest-st-003 | status-codes | 2
Ro'yxatdan o'tishda bunday email allaqachon bor. Eng aniq kod qaysi?
+ 409 :: Conflict so'rov resursning joriy holati bilan to'qnashganini bildiradi.
- 404 :: Resurs topilmagani emas, aksincha borligi muammo.
- 301 :: Bu resurs manzili doimiy o'zgarganda qaytariladi.
- 503 :: Bu xizmat vaqtincha ishlamaganda qaytariladi.
> Takror yoki holat to'qnashuvi = 409.

## rest-st-004 | status-codes | 3
Hisobot tayyorlash 5 daqiqa oladi. So'rovga qanday javob berish to'g'ri?
+ 202 va holatni tekshirish manzili :: Accepted ish qabul qilinganini bildiradi. Mijoz natijani keyin so'raydi.
- 200 va 5 daqiqadan keyin tayyor hisobot :: Ulanish proxy yoki brauzer taymautida uzilib qoladi.
- 201 va bo'sh hisobot :: 201 resurs yaratilganini bildiradi, u esa hali tayyor emas.
- 504 va keyinroq urinib ko'rish so'rovi :: Bu xato kodi, ish esa muvaffaqiyatli qabul qilingan.
> Uzoq ish = 202 + holat manzili.

## rest-des-001 | design | 1
Buyurtmalar ro'yxati uchun REST uslubidagi manzil qaysi?
+ `GET /orders` :: Manzil resurs nomi (ot), amal esa HTTP metodi orqali beriladi.
- `GET /getOrders` :: Amal metodda bor, uni manzilda takrorlash kerak emas.
- `POST /orders/list` :: O'qish uchun GET mos, POST keshlashni qiyinlashtiradi.
- `GET /order_list.php` :: Texnologiya nomi manzilga chiqmasligi kerak.
> Manzilda ot, metodda fe'l.

## rest-des-002 | design | 2
7-foydalanuvchining buyurtmalarini ifodalaydigan manzil qaysi?
+ `/users/7/orders` :: Ichma-ich manzil egalik munosabatini ko'rsatadi.
- `/users/orders/7` :: Bu 7-raqamli buyurtma kabi o'qiladi.
- `/orders/users` :: Foydalanuvchi raqami yo'q.
- `/7/users/orders` :: Raqam qaysi resursga tegishli ekani noaniq.
> Ota resurs, uning id si, keyin bola resurs.

## rest-des-003 | design | 2
API'ni versiyalash (`/v1/...`) nima uchun kerak?
+ Eski mijozlarni buzmaslik uchun :: Mos kelmaydigan o'zgarish yangi versiyada chiqadi. Mobil ilova darhol yangilanmaydi, eski versiya ishlab turishi kerak.
- Server tezligini oshirish uchun :: Versiya unumdorlikka ta'sir qilmaydi.
- Har deploy'da manzilni yangilash uchun :: Versiya faqat mos kelmaydigan o'zgarishda oshadi.
- Foydalanuvchi rollarini ajratish uchun :: Bu avtorizatsiya vazifasi.
> Yangi versiya faqat buzuvchi o'zgarish uchun.

## rest-des-004 | design | 3
Tez o'zgaradigan uzun tasmada `offset` o'rniga cursor pagination nega yaxshi?
+ Yozuvlar takrorlanmaydi va tushib qolmaydi :: Cursor oxirgi ko'rilgan elementdan davom etadi. Katta `offset` esa ko'p qatorni o'tkazib yuborishga vaqt sarflaydi.
- Istalgan sahifa raqamiga sakrash osonlashadi :: Aynan bu cursor'ning kamchiligi.
- Bazada indeks kerak bo'lmay qoladi :: Cursor ustuniga indeks kerak.
- Mijoz jami sahifalar sonini avtomatik biladi :: Jami son alohida hisoblanadi.
> Tasma = cursor, raqamli sahifa = offset.

## rest-auth-001 | auth | 1
Bearer token so'rovda qayerda yuboriladi?
+ `Authorization: Bearer <token>` sarlavhasida :: Bu standart joy, u URL kabi loglarga oson tushmaydi.
- `?token=<token>` query parametrida :: URL tarix va loglarda saqlanadi, token sizib chiqadi.
- `Content-Type: <token>` sarlavhasida :: U tana formatini bildiradi.
- `/api/<token>/users` manzili ichida :: Manzil ham loglarda ochiq ko'rinadi.
> Tokenni URL'ga yozma.

## rest-auth-002 | auth | 2
`GET /orders/15` ishlayapti, lekin foydalanuvchi begona buyurtmani ham ko'ra olyapti. Nima unutilgan?
+ Buyurtma egasini tekshirish :: Tizimga kirgan bo'lish yetmaydi. Bu xato IDOR yoki BOLA deb ataladi.
- Buyurtma raqamini uzunroq qilish :: Taxmin qiyinlashadi, lekin ruxsat tekshiruvi baribir yo'q.
- So'rovni POST ga o'zgartirish :: Metod ruxsatni tekshirmaydi.
- Javobni siqib yuborish :: Siqish ruxsatga aloqador emas.
> Har obyektda egasini tekshir.

## rest-auth-003 | auth | 2
Sessiya cookie'siga `HttpOnly` qo'yish nimadan himoya qiladi?
+ XSS orqali cookie'ni JavaScript bilan o'qishdan :: Brauzer bunday cookie'ni `document.cookie` da ko'rsatmaydi.
- Tarmoqda shifrlanmagan holda yuborilishidan :: Buning uchun `Secure` kerak.
- Boshqa saytdan so'rov yuborilishidan (CSRF) :: Buning uchun `SameSite` va token kerak.
- Cookie muddatining tugashidan :: Muddat `Max-Age` bilan belgilanadi.
> `HttpOnly`, `Secure`, `SameSite` birga qo'yiladi.

## rest-auth-004 | auth | 1
Rate limit oshib ketganda qaysi kod qaytariladi?
+ 429 :: Too Many Requests. `Retry-After` sarlavhasi qachon qayta urinishni bildiradi.
- 402 :: Bu to'lov talab qilinishini bildiradi.
- 408 :: Bu server so'rovni kutib charchaganini bildiradi.
- 418 :: Bu hazil sifatida kiritilgan kod, amalda ishlatilmaydi.
> Juda ko'p so'rov = 429.

## rest-rel-001 | reliability | 2
To'lov so'rovida tarmoq uzildi va mijoz uni qayta yubordi. Ikki marta pul yechilmasligi uchun nima kerak?
+ So'rovga idempotency key qo'shish :: Server bir xil kalitli so'rovni bir marta bajaradi. Takror kelgan so'rovga birinchi natija qaytariladi.
- So'rovni POST o'rniga GET qilish :: GET holatni o'zgartirmasligi kerak va avtomatik takrorlanishi mumkin.
- Mijozda tugmani yashirib qo'yish :: Tarmoq qayta urinishi baribir takror yuboradi.
- Server javobini kechiktirish :: Kechikish takror ehtimolini oshiradi.
> Pul bilan bog'liq POST = idempotency key.

## rest-rel-002 | reliability | 2
`ETag` va `If-None-Match` birga nima beradi?
+ O'zgarmagan resurs uchun tanasiz 304 javobini :: Mijoz keshidagi nusxani ishlatadi va trafik tejaladi.
- Resursni avtomatik shifrlashni :: Shifrlash HTTPS vazifasi.
- Resursni faqat bitta mijozga ko'rsatishni :: Bu ruxsat tekshiruvi vazifasi.
- Xato bo'lganda so'rovni takrorlashni :: Takrorlash mijoz mantig'iga bog'liq.
> `ETag` mos kelsa, 304.

## rest-rel-003 | reliability | 3
Tashqi API 503 qaytaryapti. Qayta urinishning to'g'ri usuli qaysi?
+ Backoff va jitter bilan, cheklangan marta :: Kutish har safar uzayadi va unga tasodifiy qo'shimcha beriladi. Exponential backoff va jitter xizmatni qayta yuklama ostida qoldirmaydi.
- Javob kelguncha kutmasdan, uzluksiz :: Tiklanayotgan xizmat yana yiqiladi.
- Hamma mijozlar aynan bir xil soniyada :: Bir vaqtdagi to'lqin yangi yuklama yaratadi.
- Birinchi xatodan keyin umuman urinmaslik :: 503 vaqtinchalik holat, qayta urinish foydali.
> Retry = backoff + jitter + limit.

## rest-rel-004 | reliability | 3
Ikki admin bitta mahsulotni birga tahrirlayapti va biri ikkinchisining o'zgarishini bilmasdan o'chiryapti. REST'da qanday aniqlanadi?
+ `If-Match` bilan versiyani tekshirish :: Mos kelmasa server 412 qaytaradi. Bu optimistik qulflash. Eskirgan nusxa ustidan yozishga yo'l qo'yilmaydi.
- Har saqlashda sahifani yangilab, 200 qaytarish :: O'zgarish yo'qolgani sezilmaydi.
- PUT o'rniga DELETE va POST ishlatish :: Bu ma'lumot yo'qolish xavfini oshiradi.
- Javobga `Cache-Control: no-store` qo'shish :: Bu keshni o'chiradi, parallel yozishni emas.
> Parallel tahrir = `ETag` + `If-Match`.
