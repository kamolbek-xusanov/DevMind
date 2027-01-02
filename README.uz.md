# DevMind

Dasturchilar bilimini muntazam tekshiradigan va mustahkamlaydigan Telegram bot.

## Bot nima qiladi?

- **Boshlang'ich test.** Yangi foydalanuvchi avval 20 ta aralash savol (oson, o'rta, qiyin) yechadi. Daraja shundan aniqlanadi.
- **Darajaga mos savollar.** Har bir yo'nalishning o'z darajasi bor. Daraja o'zgarsa, savollar qiyinligi ham o'zgaradi (`src/utils/ability.js`, `src/services/pickService.js`).
- **Kundalik test.** Har kuni 06:00 da (Asia/Tashkent) eslatma keladi. Shu kuni 00:00 dan keyin botga kirgan odamga yuborilmaydi. Testda 20 ta savol bor, bir kunda bitta kundalik test bo'ladi.
- **Katta test.** Har 10 kunda (qo'shilgan kundan sanaladi) 50 tagacha savol. Avval xato qilingan savollar qaytadi, natija oldingi katta test bilan solishtiriladi. Test 10 kun ochiq turadi.
- **Haftalik hisobot.** Yakshanba 20:00 da: aniqlik, o'tgan haftaga nisbatan farq, kundalik testlar soni, zaif mavzular. Shu hafta javob bermagan odamga bormaydi.
- **Bilimni tekshirish.** Istalgan paytda bitta yo'nalish yoki tanlangan yo'nalishlar bo'yicha 20 savollik test. Testdan oldin shu yo'nalishning PDF darsligi keladi.
- **Izohlar.** Har javobdan keyin to'g'ri javob sababi va tanlangan noto'g'ri variantning xatosi ko'rsatiladi.
- **Natijalar va daraja.** Aniqlik foizi, testlar tarixi, yo'nalishlar bo'yicha natija, zaif mavzular.
- **Admin paneli.** Statistika, tizim holati, yo'nalishlarni ochish va yopish.
- **Admin xulosasi.** Har kuni 21:00 da adminga kun raqamlari va e'tibor talab qiladigan ishlar: yetib bormagan xabarlar, xatolar, savoli kam yo'nalishlar, qoralamalar.

15 yo'nalish, 94 mavzu, 351 savol bor. To'liq jadval: [docs/SAVOLLAR.md](docs/SAVOLLAR.md).

## Texnologiyalar

Node.js 22+, JavaScript (CommonJS), grammY, MongoDB, Mongoose, dotenv. Web framework yo'q: webhook uchun Node.js ning `http` moduli ishlatiladi.

## Lokal ishga tushirish

```bash
npm install
cp .env.example .env      # Windows (cmd): copy .env.example .env
# .env ichida BOT_TOKEN va MONGODB_URI ni to'ldiring
npm run seed              # savollarni bazaga yozadi
npm run db:check          # bazani tekshiradi (faqat o'qiydi)
npm run dev               # botni ishga tushiradi
```

Kutilgan natija: `Bot ishga tushdi: @sizning_botingiz (polling)`.

> **Muhim.** Lokal ishlash uchun BotFather'da alohida test bot oching. Production tokeni bilan polling yoqilsa, Telegram production webhook'ini o'chirib qo'yadi va asosiy bot javob bermay qoladi.

### Buyruqlar

| Buyruq | Vazifasi |
|---|---|
| `npm start` | Botni ishga tushirish |
| `npm run dev` | Fayl o'zgarsa, o'zi qayta yonadi |
| `npm run seed` | Yo'nalish, mavzu va savollarni yozish yoki yangilash |
| `npm run categories:open` | Savoli yetarli yopiq yo'nalishlarni ochish |
| `npm run db:check` | Bazani tekshirish, hech narsani o'zgartirmaydi |
| `npm run lessons:build` | `src/lessons/text/*.md` dan PDF darsliklarni qayta yasash (Chrome kerak) |
| `npm run lessons:personal -- "papka"` | Papkadagi `darslar.json` bo'yicha darslarni faqat bitta foydalanuvchiga (`ADMIN_IDS`) biriktirish. Keyin shu fayllar Telegram'da botga uzatiladi (forward). Fayllar GitHub'ga chiqmaydi. Papkada `savollar/<yo'nalish>.md` bo'lsa, shu odamning hamma testlari faqat o'sha savollardan tuziladi |
| `npm run questions:report` | `docs/SAVOLLAR.md` ni yangilash |
| `npm run bot:setup` | Bot nomi, tavsifi, buyruqlari va rasmini Telegram'ga yozish |
| `npm test` | Hamma testlar |

## Muhit o'zgaruvchilari (ENV)

| Nomi | Majburiy | Tavsif |
|---|---|---|
| `BOT_TOKEN` | ha | @BotFather bergan token |
| `MONGODB_URI` | ha | Baza manzili. Oxirida baza nomi bo'lsin: `/devmind` |
| `ADMIN_IDS` | yo'q | Admin Telegram ID lari, vergul bilan |
| `BOT_MODE` | yo'q | `polling` (standart) yoki `webhook` |
| `WEBHOOK_SECRET` | webhook'da | 16-256 belgi: harf, raqam, `_`, `-` |
| `WEBHOOK_URL` | webhook'da | `https://...`. Render'da kerak emas, u `RENDER_EXTERNAL_URL` ni o'zi beradi |
| `PORT` | yo'q | Standart 3000. Render o'zi beradi |
| `TIMEZONE` | yo'q | Standart `Asia/Tashkent` |
| `NODE_ENV` | yo'q | `development` yoki `production` |

`.env` faylini GitHub'ga yuklamang. U `.gitignore` da bor.

## MongoDB

Lokal MongoDB yoki [Atlas](https://www.mongodb.com/atlas) ishlatish mumkin. Atlas'da **Network Access** bo'limida ulanadigan server IP'siga ruxsat bering.

`src/config/db.js` dagi `dns.setServers(['8.8.8.8', '1.1.1.1'])` qatorini olib tashlamang: ayrim provayderlarda `mongodb+srv://` manzili usiz topilmaydi (`querySrv ECONNREFUSED`).

## Seed

`npm run seed` ni istalgancha marta ishga tushirish mumkin:

- Har savol `seedKey` bo'yicha topiladi, shuning uchun nusxa yaratilmaydi.
- Savol faylda o'zgargan bo'lsa, u yangilanadi va `version` 1 ga oshadi.
- Hamma savol yozishdan oldin tekshiriladi. Bittasi xato bo'lsa, birorta savol yozilmaydi.
- Foydalanuvchi va test ma'lumotlariga tegmaydi, hech narsani o'chirmaydi.
- `isActive` va `status` faqat hujjat yaratilganda yoziladi. Admin o'zgartirgan holat saqlanadi.

**Eski bazani yangilash.** Oldingi versiyada JavaScript'dan boshqa yo'nalishlar yopiq yaratilgan. Seed ularni o'zi ochmaydi. `npm run categories:open` ni ishga tushiring yoki botda `/admin` → **Yo'nalishlar** dan oching.

## Savol qo'shish

Har yo'nalish uchun bitta fayl bor: `src/seeds/data/bank/<slug>.md`.

````md
@topic closures | Closures | Mavzu tavsifi.

## js-clos-010 | closures | 2
Quyidagi kod nima chiqaradi?
```js run
console.log(1 + 1);
```
+ `2` :: Nega to'g'ri ekani.
- `11` :: Nega noto'g'ri ekani.
- `NaN` :: Nega noto'g'ri ekani.
- `undefined` :: Nega noto'g'ri ekani.
> Eslab qolish uchun bitta qoida.
````

- Birinchi qator: takrorlanmas kalit, mavzu slug'i, qiyinlik (1 oson, 2 o'rta, 3 qiyin). Kalitni keyin o'zgartirmang.
- To'g'ri variant faylda doim `+` bilan yoziladi. Botdagi A-D o'rnini parser kalitdan hisoblaydi.
- `js run` yozilgan kod `npm test` paytida haqiqatan bajariladi va natijasi to'g'ri variant bilan solishtiriladi.
- Yangi yo'nalish uchun `src/seeds/data/categories.js` ga ham bitta qator qo'shing.

Keyin: `npm run questions:report`, `npm test`, `npm run seed`.

## Testlar

```bash
npm test
```

Ishlab turgan MongoDB kerak: `mongodb://127.0.0.1:27017/devmind_test`. Boshqa manzil uchun `TEST_MONGODB_URI` ni bering. Har bir test fayli alohida baza ochadi (masalan, `devmind_daily_test`) va uni **o'chiradi**, shuning uchun nom `_test` bilan tugashi shart. Telegram o'rniga soxta API ishlatiladi, haqiqiy tokeningiz ishlatilmaydi.

| Fayl | Nimani tekshiradi |
|---|---|
| `unit.test.js` | Vaqt zonasi, daraja, log, rate limit, ENV, bot profili |
| `questions.test.js` | Savollar banki, kodli savollarning haqiqiy natijasi |
| `testService.test.js` | Savol tanlash, sessiya, parallel javoblar |
| `bot.test.js`, `resume-result.test.js` | Test oqimi, pauza, davom ettirish, yetib bormagan xabarlar |
| `interface.test.js` | Menyu, tugmalar, statistika, sozlamalar, admin huquqi, baza uzilishi |
| `daily.test.js` | 06:00, takrorlanmaslik, bir nechta nusxa, xatolar |
| `exam.test.js` | Katta test: davr, savol tanlash, takrorlanmaslik |
| `weekly.test.js`, `digest.test.js` | Haftalik hisobot va admin xulosasi |
| `server.test.js` | Webhook kodlari, maxfiy kalit, toza to'xtash |
| `e2e.test.js`, `webhook-e2e.test.js` | Seed va botning to'liq jarayoni, qayta ishga tushish |

## Render'ga joylash

1. Loyihani GitHub'ga yuklang.
2. Render'da **New → Blueprint** ni tanlang va repozitoriyni ulang. Sozlamalar `render.yaml` dan olinadi.
3. `BOT_TOKEN`, `MONGODB_URI`, `ADMIN_IDS` ni kiriting. `WEBHOOK_SECRET` avtomatik yaratiladi.
4. Atlas **Network Access** ga Render xizmatining chiquvchi IP manzillarini qo'shing (Render: **Connect → Outbound**).
5. Deploy tugagach `https://<xizmat>.onrender.com/health` ni oching. `{"status":"ok"}` chiqishi kerak.
6. Kompyuteringizda `.env` ga production `MONGODB_URI` ni vaqtincha yozib, `npm run seed` va `npm run categories:open` ni bajaring.
7. Production `BOT_TOKEN` bilan `npm run bot:setup` ni bir marta bajaring.

**Tarif muhim.** Render'ning bepul web xizmati 15 daqiqa so'rov kelmasa uxlaydi. Uxlagan server 06:00 da xabar yubora olmaydi, shuning uchun `render.yaml` da `starter` tarifi yozilgan. Server kechikib uyg'onsa, xabar 22:00 gacha yuboriladi.

### Webhook

Alohida sozlash shart emas: server ishga tushganda `setWebhook` ni o'zi chaqiradi.

| Manzil | Javob |
|---|---|
| `GET /health` | 200, baza uzilgan bo'lsa 503 |
| `POST /telegram/webhook` | 200. Kalit xato: 401, tana yaroqsiz: 400, tana 1 MB dan katta: 413 |

## Admin

1. Telegram ID'ingizni bilib oling (masalan, @userinfobot).
2. `ADMIN_IDS` ga yozing va botni qayta ishga tushiring.
3. Botga `/admin` yuboring.

**Avto javob.** Admin shaxsiy hisobiga yozganlarga bot javob beradi. @BotFather'da bot uchun Secretary Mode yoqiladi, keyin Telegram sozlamalarida bot hisobga ulanadi. Sozlash: `/avtojavob`, matnni almashtirish: `/avtojavob yangi matn`. Bitta odamga 6 soatda bitta javob boradi. Admin shu chatda oxirgi 30 daqiqada yozgan bo'lsa, bot jim turadi. Xabar matni saqlanmaydi.

Har bir admin buyrug'i va tugmasida ruxsat tekshiriladi. Boshqalar uchun `/admin` oddiy noma'lum buyruq.

## Qanday ishlaydi?

**Test holatlari.** `NOT_STARTED`: sessiya hujjati yo'q. `IN_PROGRESS` va `COMPLETED`: `testsessions.status`. Tugallanmagan test bor bo'lsa, bot faqat "Davom ettirish" ni ko'rsatadi. Qayta boshlash va avtomatik bekor qilish yo'q.

**Takrorga qarshi himoya:**

| Xavf | Himoya |
|---|---|
| Bir savolga ikki javob | Shartli atomik `findOneAndUpdate` |
| Ikkita faol test | `testsessions` da partial unique indeks (`user`) |
| Bir kunda ikki kundalik test | Unique indeks (`user`, `dayKey`) |
| Bitta katta testni ikki marta yechish | Unique indeks (`user`, `examNumber`) |
| Rejali xabar ikki marta | `jobruns` qulfi va `dailydeliveries` da unique (`user`, `dayKey`) |
| Telegram update'ni takrorlaydi | `processedupdates` |

**Kundalik kun** 06:00 da almashadi: soat 05:59 da boshlangan test kechagi kunga yoziladi.

**Kundalik xabar kimga boradi?** Xabarni o'chirmagan, botni bloklamagan va shu kuni 06:00 dan oldin ro'yxatdan o'tgan hammaga. Shu kuni 00:00 dan keyin botga kirgan bo'lsa, eslatma ketmaydi. Yo'nalish tanlamagan odamga tanlash tugmasi bilan boradi. Jarayon xabar yuborilayotgan paytda o'lsa, o'sha foydalanuvchiga qayta yuborilmaydi, chunki xabar ketgan bo'lishi mumkin. Test baribir menyuda ochiq turadi.

**Daraja** oxirgi 100 ta javobdan 0-100 ball bilan hisoblanadi (kamida 20 ta kerak), yo'nalish darajasi esa shu yo'nalishdagi oxirgi 30 tadan. Har qiyinlikdagi aniqlik alohida olinadi (vazni: oson 1, o'rta 2, qiyin 3), shuning uchun faqat oson savollarni bilish yuqori daraja bermaydi. 90 Yuqori, 75 Yaxshi, 55 O'rta, 35 Asosiy, undan past Boshlang'ich.

## Papkalar

```
assets/avatar.jpg        bot rasmi
docs/SAVOLLAR.md         savollar jadvali (avtomatik yaratiladi)
render.yaml              Render sozlamalari
src/
  index.js               ishga tushish va to'xtash
  server.js              webhook va /health
  scheduler.js           har 15 soniyada rejali ishlarni tekshiradi
  jobs.js                kundalik test, haftalik hisobot, admin xulosasi
  config/                ENV, baza ulanishi, o'zgarmaslar
  models/                MongoDB sxemalari
  services/              mantiq: test, statistika, rejali xabarlar, admin
  bot/                   grammY: handlerlar, tugmalar, matnlar, middleware
  lessons/               darslik matnlari (text), tayyor PDF'lar (pdf), build skripti
  seeds/                 seed, savollar banki, parser, hisobot
  utils/                 vaqt, daraja, log, HTML
tests/
```
