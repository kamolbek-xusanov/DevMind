# Backend Architecture
Bu darslik kodni qatlamlarga bo'lish, yuklamani ko'tarish va nosozlikka chidashni tushuntiradi.

## layers
Kodni vazifasiga qarab qatlamlarga bo'lasiz:
- **Controller** HTTP so'rovni oladi, javob qaytaradi.
- **Service** biznes qoidani bajaradi.
- **Repository** baza bilan gaplashadi.

```js
// controller: faqat HTTP
async function postOrder(req, res) {
  const input = orderSchema.parse(req.body);        // chegarada tekshirish
  const order = await orderService.create(input);
  res.status(201).json(order);
}

// service: qoida shu yerda, req va res yo'q
async function create({ items }) {
  const total = items.reduce((sum, i) => sum + i.price * i.count, 0);
  const delivery = total >= 200000 ? 0 : 15000;
  return orderRepository.save({ items, total: total + delivery });
}
```

Service `req` va `res` ni bilmasa, uni Telegram bot, cron yoki testdan ham chaqira olasiz.

Kiruvchi ma'lumot tizimga kirish joyida tekshiriladi. Ichkaridagi kod to'g'ri ma'lumot oladi va tekshiruvni takrorlamaydi.

**Adapter.** Tashqi xizmatni umumiy shakl ortiga yashirasiz. Xizmat almashsa, faqat bitta fayl o'zgaradi.

```js run
const eskiz = { send: (to, text) => `Eskiz: ${to}: ${text}` };
const telegram = { send: (to, text) => `Telegram: ${to}: ${text}` };

const createNotifier = (provider) => ({
  welcome: (user) => provider.send(user, 'Xush kelibsiz'),
});
console.log(createNotifier(eskiz).welcome('Ali'));
console.log(createNotifier(telegram).welcome('Ali')); // qoida o'zgarmadi
```
```out
Eskiz: Ali: Xush kelibsiz
Telegram: Ali: Xush kelibsiz
```

! Chegirma hisobini controller'ga yozsangiz, uni botda qayta yozishga to'g'ri keladi. Keyin ikki nusxa bir-biridan farq qiladi.
> Controller HTTP'ni biladi, service qoidani biladi, repository bazani biladi.

## scaling
Yuklama oshganda ikki yo'l bor:
- **Vertikal**: serverga ko'proq CPU va xotira berasiz. Sodda, lekin chegarasi bor.
- **Gorizontal**: serverning bir nechta nusxasini ishga tushirasiz. Load balancer so'rovlarni ularga taqsimlaydi.

Nusxalar xotirasi umumiy emas. Birinchi nusxa xotirasidagi ma'lumotni ikkinchisi ko'rmaydi. Shuning uchun sessiya, savat va hisoblagich umumiy joyda (Redis yoki baza) turadi. Bunday server **stateless** deyiladi.

```js run
const serverA = new Map(), serverB = new Map();
serverA.set('sid1', 'Ali');            // kirish A nusxaga tushdi
console.log(serverB.get('sid1'));      // keyingi so'rov B ga tushdi

const redis = new Map();               // umumiy saqlash joyi
redis.set('sid1', 'Ali');
console.log(redis.get('sid1'));        // istalgan nusxa ko'radi
```
```out
undefined
Ali
```

Rejali ishlar ham har nusxada ishga tushadi. Umumiy bazadagi **atomik qulf** faqat bittasiga ruxsat beradi. Unique yozuv esa qayta yuborishni to'xtatadi.

**Monolit va mikroxizmat.** Mikroxizmat alohida deploy, tarmoq xatolari va kuzatuvni talab qiladi. Kichik jamoa uchun ichi modullarga toza bo'lingan bitta ilova tezroq rivojlanadi. Ehtiyoj paydo bo'lganda modulni ajratib olasiz.

! Yuklangan fayllarni server diskida saqlash ham shu muammoni beradi. Ikkinchi nusxa faylni topa olmaydi.
> Holat umumiy joyda, server esa almashtirib bo'ladigan nusxa.

## caching
**Kesh** tayyor natijani tez joyda saqlaydi. U ko'p o'qiladigan va kam o'zgaradigan ma'lumotda foyda beradi: davlatlar ro'yxati, kategoriyalar, sozlamalar.

**Cache-aside** eng keng tarqalgan usul: keshga qaraysiz, topilmasa bazadan olib, keshga yozasiz.

```js run
const cache = new Map();
let dbCalls = 0;
async function getCountry(code) {
  if (cache.has(code)) return cache.get(code);
  dbCalls++;                                   // bazaga so'rov
  const value = { code, name: "O'zbekiston" };
  cache.set(code, value);
  return value;
}
(async () => {
  await getCountry('uz');
  await getCountry('uz');
  console.log('bazaga murojaat:', dbCalls);
})();
```
```out
bazaga murojaat: 1
```

Ma'lumot o'zgarganda kesh eskiradi. Ikki himoya birga ishlaydi:
- Yangilash paytida kesh yozuvini o'chirasiz (invalidatsiya).
- Har bir yozuvga yashash muddati (**TTL**) berasiz. O'chirish unutilsa ham, eski qiymat uzoq turmaydi.

**Cache stampede.** Mashhur kalit muddati tugadi va minglab so'rov birdan bazaga ketdi. Yechim: kalitni bitta so'rov yangilaydi, qolganlari o'sha Promise'ni kutadi.

```js
const loading = new Map();
function loadOnce(key, load) {
  if (!loading.has(key)) {
    loading.set(key, load().finally(() => loading.delete(key)));
  }
  return loading.get(key); // hammaga bitta Promise
}
```

! Foydalanuvchiga tegishli javobni umumiy kalit bilan keshlasangiz, uni boshqa odam ko'radi. Kalitga foydalanuvchi id'sini qo'shing.
> Keshga yozishdan oldin uni qachon o'chirishni hal qiling.

## async-work
Sekin ishni foydalanuvchi kutib turmasligi kerak. Vazifani **navbatga** qo'yasiz, alohida jarayon (**worker**) uni bajaradi.

```js
app.post('/reports', async (req, res) => {
  await queue.add('make-pdf', { userId: req.user.id }); // bir necha ms
  res.status(202).json({ status: 'tayyorlanmoqda' });
});
```

Ko'p navbatlar xabarni **kamida bir marta** yetkazadi. Worker ishni qilib, tasdiq yuborishdan oldin o'chsa, xabar qayta keladi. Shuning uchun worker takrorga chidamli (idempotent) yoziladi.

```js run
const processed = new Set(); // haqiqiy loyihada: unique indeksli jadval
let points = 0;
function addPoints(msg) {
  if (processed.has(msg.id)) return; // allaqachon bajarilgan
  processed.add(msg.id);
  points += msg.points;
}
addPoints({ id: 'm1', points: 10 });
addPoints({ id: 'm1', points: 10 }); // takror keldi
console.log(points);
```
```out
10
```

**Dead letter queue.** Ba'zi xabar har safar xato beradi. Bir necha urinishdan keyin uni alohida navbatga olasiz. Asosiy navbat davom etadi, siz esa sababini keyin ko'rasiz.

**Outbox.** Bazaga yozish va navbatga yuborish ikki alohida amal. Orada server o'chsa, xabar yo'qoladi. Outbox usulida xabarni ma'lumot bilan bitta tranzaksiyada jadvalga yozasiz. Alohida jarayon jadvaldan o'qib, navbatga yuboradi.

! Javob yuborgandan keyin `sendEmail()` ni kutmasdan chaqirish navbat o'rnini bosmaydi. Server qayta yonsa, xat yo'qoladi.
> Navbat bor joyda takror ham bor.

## reliability
**Health check** manzili (`/health`) platformaga nusxa ishlayotganini bildiradi. Javob bo'lmasa, unga so'rov yuborilmaydi yoki u qayta yoqiladi.

**Taymaut.** Javob bermayotgan xizmatni cheksiz kutsangiz, so'rovlar xotirada to'planadi, ulanishlar tugaydi va sog'lom sahifalar ham ochilmaydi. Har bir tashqi chaqiruvga chegara qo'ying.

**Circuit breaker** ketma-ket xatolarni sanaydi. Chegaradan oshsa, so'rov yuborishni bir muddat to'xtatib, darhol xato qaytaradi. Keyin bitta sinov so'rovi bilan tekshiradi.

```js run
function breaker(call, limit) {
  let fails = 0;
  return () => {
    if (fails >= limit) return "to'xtatilgan"; // xizmatga bormaydi
    try { const r = call(); fails = 0; return r; }
    catch { fails++; return 'xato'; }
  };
}
const ask = breaker(() => { throw new Error('ishlamayapti'); }, 2);
console.log(ask(), ask(), ask());
```
```out
xato xato to'xtatilgan
```

**Correlation id.** Bitta so'rov bir nechta xizmatdan o'tadi. Birinchi xizmat unga id beradi, qolganlari shu id ni logga yozadi va keyingisiga uzatadi. Keyin bitta qidiruvda butun yo'l ko'rinadi.

! Health check ichida sekin yoki tashqi xizmatni tekshirmang. U uzilsa, platforma sog'lom serverni ham o'chirib yoqadi.
> Tashqi xizmat bir kun ishlamaydi. Kodni shunga tayyorlang.
