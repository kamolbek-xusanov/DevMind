# Backend Architecture

@topic layers | Qatlamlar va mas'uliyat | Controller, service, repository.
@topic scaling | Masshtablash | Stateless, load balancer, monolit.
@topic caching | Keshlash | Cache-aside, invalidatsiya, stampede.
@topic async-work | Navbat va hodisalar | Queue, worker, outbox.
@topic reliability | Ishonchlilik va kuzatuv | Timeout, circuit breaker, log.

## arch-lay-001 | layers | 1
Biznes qoidalar (masalan, chegirma hisobi) qaysi qatlamda turishi kerak?
+ Service qatlamida :: Qoida HTTP va bazadan ajralgan bo'ladi, uni alohida test qilish va qayta ishlatish oson.
- Controller qatlamida :: Controller so'rovni qabul qilib, javob qaytaradi.
- Repository qatlamida :: Repository ma'lumotni o'qish va yozish bilan cheklanadi.
- Route faylida :: U manzilni ishlovchiga bog'laydi.
> Controller: kirish. Service: qoida. Repository: ma'lumot.

## arch-lay-002 | layers | 2
Service ichida `req` va `res` ishlatish nega yomon?
+ Mantiq HTTP'ga bog'lanib, boshqa joyda ishlatib bo'lmaydi :: Xuddi shu mantiq cron, bot yoki testdan ham chaqirilishi mumkin.
- Service `req` obyektini xotiraga sig'dira olmaydi :: Muammo hajmda emas, bog'liqlikda.
- Express buni sintaksis xatosi deb biladi :: Kod ishlaydi, lekin tuzilma yomonlashadi.
- `res` service ichida har doim `null` bo'ladi :: Uzatilsa, u oddiy obyekt.
> Service'ga oddiy qiymat ber, `req` ni emas.

## arch-lay-003 | layers | 2
To'lov provayderini almashtirish oson bo'lishi uchun kod qanday yoziladi?
+ Umumiy interfeys ortida, har provayder alohida adapter bo'ladi :: Biznes mantiq interfeysni biladi, aniq SDK'ni emas.
- Provayder SDK'si har service ichida to'g'ridan-to'g'ri chaqiriladi :: Almashtirishda hamma joyni o'zgartirish kerak bo'ladi.
- Har provayder uchun ilovaning alohida nusxasi yaratiladi :: Kod takrorlanadi va saqlash qiyinlashadi.
- Provayder nomi bazaning har jadvaliga yoziladi :: Bu kod bog'liqligini kamaytirmaydi.
> Tashqi xizmat = interfeys + adapter.

## arch-lay-004 | layers | 1
Kiruvchi ma'lumotni qayerda tekshirish kerak?
+ Tizimga kirish chegarasida, biznes mantiqdan oldin :: Yaroqsiz ma'lumot ichkariga kirmaydi va mijoz aniq 400 xatosini oladi.
- Faqat frontend'da, backend unga ishonadi :: So'rovni brauzersiz ham yuborish mumkin.
- Faqat bazaga yozilgandan keyin :: Bu paytda noto'g'ri ma'lumot saqlangan bo'ladi.
- Faqat xato haqida shikoyat kelganda :: Shu vaqtgacha ma'lumot buziladi.
> Chegarada tekshir, ichkarida ishon.

## arch-sc-001 | scaling | 1
Gorizontal masshtablash nima?
+ Server nusxalari sonini ko'paytirish :: Yuklama nusxalar orasida taqsimlanadi.
- Bitta serverga kuchliroq CPU qo'yish :: Bu vertikal masshtablash.
- Bazadagi ustunlar sonini oshirish :: Bu sxema o'zgarishi, masshtablash emas.
- Kodni bir nechta faylga bo'lish :: Bu tartib uchun, yuklamaga ta'sir qilmaydi.
> Gorizontal: ko'proq server. Vertikal: kuchliroq server.

## arch-sc-002 | scaling | 2
Server 3 nusxada ishlaydi. Foydalanuvchi sessiyasi jarayon xotirasida saqlansa nima bo'ladi?
+ Foydalanuvchi vaqti-vaqti bilan tizimdan chiqib qoladi :: Keyingi so'rov boshqa nusxaga tushsa, u yerda sessiya yo'q. Sessiyani Redis yoki baza kabi umumiy joyda saqlash kerak.
- Nusxalar xotirani avtomatik almashib turadi :: Alohida jarayonlar xotirani ulashmaydi.
- Sessiya uch marta tezroq o'qiladi :: Faqat bitta nusxada bor, tezlik oshmaydi.
- Load balancer sessiyani nusxalab beradi :: U so'rovni taqsimlaydi, xotirani nusxalamaydi.
> Masshtablanadigan server stateless bo'ladi.

## arch-sc-003 | scaling | 2
3 kishilik jamoa yangi mahsulot boshlayapti. Odatda qaysi tuzilma mos?
+ Modullarga yaxshi bo'lingan monolit :: Deploy va tranzaksiya sodda. Chegaralar aniq bo'lsa, keyin ajratish ham oson.
- Har jadval uchun alohida microservice :: Tarmoq, deploy va kuzatuv murakkabligi kichik jamoani sekinlashtiradi.
- Tuzilmasiz bitta katta fayl :: Tez orada o'zgartirish qiyinlashadi.
- Har dasturchi uchun alohida baza va API :: Ma'lumotlar tarqalib ketadi.
> Avval modulli monolit, keyin zarurat bo'lsa ajratish.

## arch-sc-004 | scaling | 3
Cron vazifasi 3 ta server nusxasida ham ishga tushib, xat uch marta ketyapti. Ishonchli yechim qaysi?
+ Umumiy bazada atomik qulf va har qabul qiluvchi uchun unique yozuv :: Bitta nusxa ishni oladi, unique yozuv esa takror yuborishni to'xtatadi.
- Har nusxada `isRunning` o'zgaruvchisini tekshirish :: O'zgaruvchi faqat o'z jarayonida ko'rinadi.
- Nusxalarni turli soniyada ishga tushirish :: Kechikish takrorni yo'qotmaydi, faqat suradi.
- Xatni uch marta yuborib, foydalanuvchini ogohlantirish :: Muammo hal bo'lmaydi.
> Ko'p nusxada bitta ish = umumiy qulf + unique cheklov.

## arch-cache-001 | caching | 1
Keshlash qaysi ma'lumot uchun eng foydali?
+ Ko'p o'qiladigan va kam o'zgaradigan :: Bazaga so'rovlar kamayadi, eskirish xavfi ham past.
- Ko'p yoziladigan va kam o'qiladigan :: Kesh foyda bermasdan doim yangilanib turadi.
- Har so'rovda yangi bo'lishi shart :: Kesh eskirgan qiymat berishi mumkin.
- Faqat bir marta o'qiladigan :: Qayta ishlatilmasa, saqlashdan foyda yo'q.
> Kesh = ko'p o'qish, kam o'zgarish.

## arch-cache-002 | caching | 2
Cache-aside usulida keshda qiymat topilmasa nima bo'ladi?
+ Ilova bazadan o'qib, keshga yozadi :: Natija mijozga ham qaytariladi. Keyingi so'rovlar qiymatni keshdan oladi.
- Ilova darhol 404 qaytaradi :: Keshda yo'qligi ma'lumot yo'qligini bildirmaydi.
- Kesh bazaga o'zi murojaat qiladi :: Bu read-through usuli.
- Ilova kesh to'lishini kutib turadi :: Uni aynan shu so'rov to'ldiradi.
> Cache-aside: kesh, bo'lmasa baza, keyin keshga yoz.

## arch-cache-003 | caching | 2
Mahsulot narxi bazada o'zgardi, foydalanuvchi esa eski narxni ko'ryapti. Eng to'g'ri yechim?
+ Narx yangilanganda kesh yozuvini o'chirish va TTL qo'yish :: Keyingi o'qishda yangi qiymat olinadi. TTL unutilgan holatlar uchun zaxira himoya.
- Foydalanuvchidan brauzerni qayta ochishni so'rash :: Eski qiymat server keshida turibdi.
- Kesh hajmini kattalashtirish :: Eskirgan qiymat baribir qoladi.
- Bazadagi narxni ikki marta yozish :: Baza to'g'ri, muammo keshda.
> Yozuvdan keyin keshni bekor qil.

## arch-cache-004 | caching | 3
Mashhur kalitning muddati tugashi bilan minglab so'rov bir vaqtda bazaga tushdi. Bu nima va yechimi qanday?
+ Cache stampede, kalitni bitta so'rov yangilasin :: Qolgan so'rovlar kutadi. Qulf, muddatdan oldin yangilash yoki TTL'ga tasodifiy qo'shimcha yordam beradi.
- Deadlock, bazani qayta ishga tushirish kerak :: Bu yerda o'zaro kutish yo'q, faqat yuklama to'lqini bor.
- Memory leak, kesh hajmini oshirish kerak :: Xotira o'smayapti, qiymat yo'qolgan.
- SQL injection, so'rovlarni parametrlash kerak :: So'rovlar zararli emas, ular shunchaki ko'p.
> Mashhur kalitni bitta so'rov yangilasin.

## arch-async-001 | async-work | 1
Ro'yxatdan o'tishda email yuborish 3 soniya oladi. Foydalanuvchini kuttirmaslik uchun nima qilinadi?
+ Email vazifasi navbatga qo'yiladi, worker uni alohida yuboradi :: Javob darhol qaytadi, xato bo'lsa vazifa qayta uriniladi.
- Email yuborish butunlay olib tashlanadi :: Kerakli funksiya yo'qoladi.
- Foydalanuvchiga 3 soniyalik animatsiya ko'rsatiladi :: Kutish vaqti qisqarmaydi.
- Server CPU'si ikki baravar oshiriladi :: Vaqt tashqi xizmatni kutishga ketyapti.
> Sekin yon ish = navbat + worker.

## arch-async-002 | async-work | 2
Navbat xabarni kamida bir marta yetkazadi (at-least-once). Worker qanday yozilishi kerak?
+ Idempotent: takroriy xabar natijani o'zgartirmaydi :: Masalan, xabar id'si unique yozuv bilan tekshiriladi.
- Tezkor: xabar takror kelishidan oldin tugaydi :: Tezlik takroriy yetkazishni istisno qilmaydi.
- Sinxron: xabar kelguncha serverni to'xtatib turadi :: Bu navbatning foydasini yo'qotadi.
- Tasodifiy: har xabarni ehtimol bilan bajaradi :: Vazifalar yo'qoladi.
> At-least-once = idempotent worker.

## arch-async-003 | async-work | 2
Doim xato beradigan xabar navbatni to'xtatib qo'ymasligi uchun u qayerga yuboriladi?
+ Dead letter queue'ga :: Bir necha urinishdan keyin u ajratiladi va keyin qo'lda tekshiriladi.
- Navbatning boshiga :: U yana birinchi bo'lib, qolganlarni to'sadi.
- Foydalanuvchining emailiga :: Bu texnik xabar, foydalanuvchi uni tuzata olmaydi.
- Hech qayerga, u jim o'chiriladi :: Muammo sezilmay qoladi.
> Cheklangan urinish, keyin dead letter queue.

## arch-async-004 | async-work | 3
Buyurtma bazaga yozildi, lekin server navbatga xabar yuborishdan oldin o'chdi. Bunday yo'qotishni nima oldini oladi?
+ Outbox: xabarni shu tranzaksiyada jadvalga yozish :: Buyurtma va xabar birga saqlanadi. Alohida jarayon jadvaldan o'qib yuboradi. Buyurtma saqlangan bo'lsa, xabar ham saqlangan.
- Xabarni bazaga yozishdan oldin yuborish :: Yozuv xato bersa, mavjud bo'lmagan buyurtma haqida xabar ketadi.
- Yuborishni `try/catch` bilan o'rash :: O'chgan jarayonda `catch` ham ishlamaydi.
- Buyurtma raqamini uzunroq qilish :: Bu yetkazishga ta'sir qilmaydi.
> Baza va navbat birga kerak bo'lsa, outbox.

## arch-rel-001 | reliability | 1
Health check endpoint nima uchun kerak?
+ Platforma nusxa sog'lom ekanini bilib, trafikni boshqarishi uchun :: Javob bermagan nusxa trafikdan chiqariladi yoki qayta yoqiladi.
- Foydalanuvchilarning tibbiy ma'lumotini saqlash uchun :: Nomdagi "health" server holatiga tegishli.
- Bazani har daqiqada tozalab turish uchun :: Tekshiruv holatni o'zgartirmasligi kerak.
- API hujjatini avtomatik yaratish uchun :: Bu OpenAPI vositalari ishi.
> `/health` tez, yengil va o'zgartirishsiz bo'lsin.

## arch-rel-002 | reliability | 2
Circuit breaker nima qiladi?
+ Nosoz xizmatga so'rovni vaqtincha to'xtatadi :: Ko'p ketma-ket xatodan keyin zanjir uziladi. Ilova darhol xato qaytaradi, resurs kutishga ketmaydi. Keyin sinov so'rovi yuboriladi.
- Serverni elektr uzilishidan himoya qiladi :: Bu dasturiy yondashuv, nomi elektr avtomatidan olingan.
- Har so'rovni ikki xizmatga birdan yuboradi :: Bu yuklamani oshiradi, himoya qilmaydi.
- Foydalanuvchini ko'p xatodan keyin bloklaydi :: U foydalanuvchiga emas, xizmatga tegishli.
> Nosoz xizmatni kutma, vaqtincha uz.

## arch-rel-003 | reliability | 2
Bir nechta xizmatdan o'tgan bitta so'rovni loglarda topish uchun nima ishlatiladi?
+ Correlation id :: U kirishda yaratiladi va hamma xizmat loglariga yoziladi.
- Server IP manzili :: Bitta serverdan minglab so'rov o'tadi.
- Log faylining hajmi :: Hajm so'rovni ajratib bermaydi.
- Foydalanuvchi paroli :: Parolni logga yozish xavfli va taqiqlanadi.
> Har so'rovga id, har logda shu id.

## arch-rel-004 | reliability | 3
Hamma so'rov tashqi API'ni taymautsiz kutadi va u sekinlashdi. Ilovaga nima bo'ladi?
+ Kutayotgan so'rovlar to'planib, butun ilova ishdan chiqadi :: Ulanish va xotira tugaydi. Bu kaskadli nosozlik, uni timeout va circuit breaker cheklaydi.
- Faqat shu API ishlatilgan sahifa sekinlashadi :: Resurslar umumiy, boshqa so'rovlar ham kutib qoladi.
- Tashqi API o'zi tezlashadi, yuklama kamaygani uchun :: Kutayotgan so'rovlar yuklamani kamaytirmaydi.
- Hech narsa, Node.js so'rovlarni avtomatik bekor qiladi :: Taymautni o'zing qo'yishing kerak.
> Taymautsiz tashqi chaqiruv butun tizimni yiqitishi mumkin.
