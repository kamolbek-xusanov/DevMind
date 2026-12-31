# JavaScript
Bu darslikda 21 ta mavzu bor. Hammasini bir kunda o'qish shart emas: har kuni uch-to'rttasini o'qing va misollarni o'zingiz yozib ko'ring.

## variables
O'zgaruvchi qiymatga nom beradi. Uch xil e'lon bor:
- `const`: qayta tayinlab bo'lmaydi. Avval shuni tanlang.
- `let`: qiymat keyin o'zgaradi.
- `var`: eski usul, yangi kodda ishlatmang.

```js run
const city = { name: 'Buxoro' };
city.name = 'Xiva';          // obyekt ichi o'zgaradi
console.log(city.name);
try { city = {}; } catch (e) { console.log(e.name); } // nomni qayta bog'lab bo'lmaydi
```
```out
Xiva
TypeError
```

`const` qiymatni muzlatmaydi, faqat nomni bitta qiymatga bog'laydi.

**Ko'rinish joyi.** `let` va `const` eng yaqin `{ }` ichida yashaydi. `var` blokni tan olmaydi, u butun funksiyada ko'rinadi.

```js run
if (true) {
  var oldStyle = 'tashqarida ham bor';
  const modern = 'faqat shu blokda';
}
console.log(oldStyle);
console.log(typeof modern); // bunday nom yo'q
```
```out
tashqarida ham bor
undefined
```

! `for (var i ...)` dagi `i` sikldan keyin ham yashaydi. `let` yozing.
> `const` dan boshlang, kerak bo'lsa `let` ga o'ting.

## data-types
Yettita **primitive** tur bor: `string`, `number`, `bigint`, `boolean`, `undefined`, `null`, `symbol`. Qolgani obyekt: massiv, funksiya, sana ham.

```js run
console.log(typeof 'a', typeof 5, typeof undefined, typeof [], typeof (() => {}));
console.log(Array.isArray([])); // massivni shunday aniqlaysiz
```
```out
string number undefined object function
true
```

`typeof null` ham `'object'` beradi. Bu tilning boshidan qolgan xato, shuning uchun `null` ni `=== null` bilan tekshiring.

**Kasr sonlar** ikkilik ko'rinishda saqlanadi, ba'zilari aniq yozilmaydi:

```js run
console.log(0.7 + 0.1);                                   // 0.8 emas
console.log(Math.abs(0.7 + 0.1 - 0.8) < Number.EPSILON); // to'g'ri solishtirish
```
```out
0.7999999999999999
true
```

**Avtomatik aylantirish (coercion).** `+` yonida satr bo'lsa, ulaydi. `-`, `*`, `/` esa songa aylantiradi.

```js run
console.log('7' + 1, '7' * 2, 1 + 2 + '3');
console.log(Boolean(''), Boolean('0'), Boolean([]));
```
```out
71 14 33
false true true
```

"Yolg'on" qiymatlar: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Qolgan hammasi "rost".

**== va ===.** `==` solishtirishdan oldin turlarni aylantiradi. Bo'sh massiv bo'sh satrga, u esa 0 ga aylanadi, `false` ham 0. `null` bu qoidaga kirmaydi: u faqat `undefined` ga va o'ziga teng. `===` hech narsani aylantirmaydi.

! `NaN === NaN` yolg'on. `Number.isNaN(x)` ishlating.
> Doim `===` yozing.

## functions
Funksiya yozishning uch yo'li:

```js
function area(w, h) { return w * h; }          // declaration
const areaExpr = function (w, h) { return w * h; }; // expression
const areaArrow = (w, h) => w * h;             // arrow
```

**Declaration** o'zi yozilgan qatordan oldin ham chaqiriladi. **Expression** oddiy o'zgaruvchi qoidasiga bo'ysunadi: qiymat tayinlanguncha u funksiya emas. `const` bo'lsa `ReferenceError`, `var` bo'lsa o'sha paytda `undefined` turadi.

**Standart qiymat** faqat argument berilmaganda yoki `undefined` bo'lganda ishlaydi. `null` ham qiymat, u standartni yoqmaydi.

```js run
const price = (sum, currency = "so'm") => `${sum} ${currency}`;
console.log(price(500));
console.log(price(500, undefined));
console.log(price(500, null));
```
```out
500 so'm
500 so'm
500 null
```

**Rest** qolgan argumentlarni massivga yig'adi:

```js run
const team = (leader, ...members) => `${leader} va ${members.length} kishi`;
console.log(team('Ali', 'Vali', 'Laylo'));
console.log(team.length); // faqat rest va standart qiymatgacha bo'lgan parametrlar
```
```out
Ali va 2 kishi
1
```

! `() => { a: 1 }` obyekt qaytarmaydi, qavslar blok deb o'qiladi. `() => ({ a: 1 })` yozing.
> `return` yozilmasa, funksiya `undefined` qaytaradi.

## closures
**Closure**: funksiya o'zi yaratilgan joydagi o'zgaruvchilarni eslab qoladi. Tashqi funksiya tugagan bo'lsa ham ular yashaydi.

```js run
function makeDiscount(percent) {
  return (price) => price - (price * percent) / 100; // percent eslab qolindi
}
const student = makeDiscount(20);
const holiday = makeDiscount(50);
console.log(student(1000), holiday(1000));
```
```out
800 500
```

Har chaqiruv yangi xotira ochadi. `student` va `holiday` bir-biriga ta'sir qilmaydi.

**Yashirin ma'lumot.** Tashqaridan faqat siz qaytargan funksiyalar ko'rinadi, ichki o'zgaruvchi obyekt xossasi bo'lmaydi:

```js run
function createLock(secret) {
  let tries = 0;
  return { open: (code) => { tries++; return code === secret; }, tries: () => tries };
}
const lock = createLock('77');
console.log(lock.open('11'), lock.open('77'), lock.tries(), lock.secret);
```
```out
false true 2 undefined
```

**Sikl tuzog'i.** Closure qiymatni emas, o'zgaruvchining o'zini eslaydi. `var` butun siklga bitta o'zgaruvchi beradi, keyin chaqirilgan funksiyalar uning oxirgi qiymatini ko'radi. `let` har aylanishda yangisini yaratadi.

```js run
const fns = [];
for (let i = 1; i <= 3; i++) fns.push(() => i * 10);
console.log(fns.map((f) => f()));
```
```out
[ 10, 20, 30 ]
```

! Closure katta obyektni ushlab tursa, u xotiradan o'chmaydi.
> Funksiya tug'ilgan joyini eslaydi.

## this-keyword
`this` funksiya **qanday chaqirilganiga** qarab aniqlanadi. Yozilgan joyi muhim emas (arrow bundan mustasno).

1. `obj.fn()`: `this` nuqtadan oldingi obyekt.
2. `fn()`: strict mode'da `undefined`, oddiy kodda global obyekt.
3. `new Fn()`: yangi yaratilgan obyekt.
4. `fn.call(x)`, `fn.apply(x)`, `fn.bind(x)`: siz bergan `x`.

```js run
'use strict';
const book = { title: 'JS', show() { return this?.title; } };
const show = book.show;               // nuqta yo'qoldi
console.log(book.show(), show(), show.call({ title: 'Node' }));
```
```out
JS undefined Node
```

Klass ichidagi kod doim strict mode'da. Metodni ajratib chaqirsangiz, `this.name` `undefined` dan o'qishga urinadi va `TypeError` beradi.

**bind** yangi funksiya yaratadi, uning `this` qiymati butunlay qotiriladi. Keyingi `call` yoki `bind` uni almashtira olmaydi.

**Arrow funksiyada o'z `this` i yo'q.** U tashqi koddagi `this` ni oladi. Bu metod ichidagi callback uchun qulay:

```js run
const cart = {
  owner: 'Ali',
  items: ['non', 'choy'],
  list() { return this.items.map((i) => `${this.owner}: ${i}`); }, // tashqi this
};
console.log(cart.list());
```
```out
[ 'Ali: non', 'Ali: choy' ]
```

Obyekt metodining o'zini arrow qilsangiz, tashqi `this` obyekt bo'lmaydi. CommonJS modulida u bo'sh `module.exports`.

! `button.onclick = user.save` `this` ni yo'qotadi. `() => user.save()` yozing.
> Nuqtadan oldin nima turgan bo'lsa, `this` shu.

## arrays
Massiv metodlari ikki guruhga bo'linadi.

**Asl massivni o'zgartiradi:** `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`.

**Yangi qiymat qaytaradi:** `map`, `filter`, `slice`, `concat`, `flat`, `toSorted`, `toReversed`, `with`.

```js run
const nums = [3, 1, 2];
const sorted = nums.toSorted((a, b) => a - b); // nums o'zgarmaydi
console.log(nums, sorted);
nums.sort((a, b) => b - a);                    // nums o'zgardi
console.log(nums);
```
```out
[ 3, 1, 2 ] [ 1, 2, 3 ]
[ 3, 2, 1 ]
```

**sort funksiyasiz** elementlarni satrga aylantirib, belgi bo'yicha solishtiradi: `'100'` `'25'` dan oldin turadi, chunki `'1'` `'2'` dan kichik. Sonlar uchun doim `(a, b) => a - b` bering.

**forEach** faqat aylanib chiqadi, natija qaytarmaydi. Yangi massiv kerak bo'lsa `map` ishlating.

**Qidirish:**
- `includes(x)`: bormi? `NaN` ni ham topadi.
- `indexOf(x)`: qaysi o'rinda? `===` ishlatadi, topmasa `-1`. `NaN` o'ziga teng emas, shuning uchun topilmaydi.
- `find(fn)`: shartga mos birinchi element.
- `findIndex(fn)`: uning o'rni.

```js run
const users = [{ id: 1, name: 'Ali' }, { id: 2, name: 'Vali' }];
console.log(users.find((u) => u.id === 2)?.name, users.findIndex((u) => u.id === 9));
```
```out
Vali -1
```

! `const b = a` massivdan nusxa olmaydi. `[...a]` yoki `a.slice()` yozing.
> `sort` ga funksiya bering, `forEach` dan natija kutmang.

## objects
Obyekt kalit va qiymatlarni saqlaydi. O'zgaruvchida obyektning o'zi emas, unga **havola** turadi. Tenglashtirsangiz, havola ko'chadi va ikkala nom bitta obyektni ko'rsatadi.

```js run
const original = { tags: ['js'], level: 1 };
const alias = original;            // o'sha obyekt
const copy = { ...original };      // yangi obyekt, ichi sayoz
copy.level = 5;
copy.tags.push('node');            // ichki massiv umumiy
console.log(original.level, original.tags, alias === original);
```
```out
1 [ 'js', 'node' ] true
```

Spread faqat birinchi qavatni ko'chiradi. To'liq nusxa uchun `structuredClone(obj)` bor.

**Destructuring** kerakli maydonlarni ajratib oladi:

```js run
const user = { name: 'Laylo', address: { city: 'Xiva' }, age: 22 };
const { name, address: { city }, phone = 'yo\'q', ...rest } = user;
console.log(name, city, phone, rest);
```
```out
Laylo Xiva yo'q { age: 22 }
```

**Object.freeze** birinchi qavatni muzlatadi: qo'shish, o'zgartirish, o'chirish ishlamaydi. Oddiy kodda urinish jim o'tadi, strict mode'da `TypeError` beradi. Ichki obyektlar muzlamaydi.

```js run
const config = Object.freeze({ port: 3000, db: { host: 'a' } });
config.port = 1;
config.db.host = 'b';
console.log(config);
```
```out
{ port: 3000, db: { host: 'b' } }
```

Foydali funksiyalar: `Object.keys`, `Object.values`, `Object.entries`, `Object.fromEntries`.

! `{} === {}` yolg'on. Obyektlar ichi bo'yicha emas, havola bo'yicha solishtiriladi.
> Spread sayoz, `structuredClone` chuqur.

## async
Tarmoq, fayl va taymer natijasi keyin keladi. JavaScript ularni kutib to'xtab qolmaydi. Kelajakdagi natija **Promise** obyekti bilan ifodalanadi.

Promise'da uch holat bor. U avval kutish holatida (`pending`) turadi. Keyin yo muvaffaqiyatli (`fulfilled`), yo xato bilan (`rejected`) tugaydi. Bir marta tugagach, holati o'zgarmaydi.

```js run
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

async function main() {
  console.log('boshlandi');
  const text = await wait(10, 'natija keldi'); // shu yerda kutadi
  console.log(text);
}
main();
console.log('qolgan kod kutmaydi');
```
```out
boshlandi
qolgan kod kutmaydi
natija keldi
```

`async` funksiya **doim** Promise qaytaradi. Oddiy qiymat qaytarsangiz ham, u Promise ichiga o'raladi. Qiymatni `await` yoki `.then` bilan olasiz.

**Navbat.** Avval oddiy kod tugaydi, keyin Promise davomlari, keyin `setTimeout`.

**finally** har holda bajariladi. `try` ichida `return` bo'lsa, avval `finally` ishlaydi, keyin qiymat qaytadi:

```js run
async function load() {
  try { return await Promise.reject(new Error('tarmoq')); }
  catch (e) { return `xato: ${e.message}`; }
  finally { console.log('yuklanish belgisi yashirildi'); }
}
load().then(console.log);
```
```out
yuklanish belgisi yashirildi
xato: tarmoq
```

! `const data = getUser()` da `await` unutilsa, `data` foydalanuvchi emas, Promise bo'ladi.
> `async` Promise beradi, `await` uni ochadi.

## operators
**Mantiqiy operatorlar** `true` yoki `false` emas, qiymatning o'zini qaytaradi:
- `a || b`: `a` "yolg'on" bo'lsa, `b`.
- `a && b`: `a` "rost" bo'lsa, `b`.
- `a ?? b`: `a` faqat `null` yoki `undefined` bo'lsa, `b`.

`0` va `''` to'g'ri qiymat bo'lishi mumkin. Shunda `??` kerak:

```js run
const settings = { volume: 0, name: '' };
console.log(settings.volume || 50);   // 0 yo'qoldi
console.log(settings.volume ?? 50);   // 0 saqlandi
console.log(settings.theme ?? 'light');
```
```out
50
0
light
```

**Optional chaining** `?.` chapdagi qiymat `null` yoki `undefined` bo'lsa, zanjirning qolganini hisoblamaydi va `undefined` beradi:

```js run
const order = { client: null };
console.log(order.client?.address.city.name); // zanjir shu yerda to'xtadi
console.log(order.getTotal?.());              // funksiya bo'lmasa, chaqirilmaydi
```
```out
undefined
undefined
```

**++ ikki xil.** `n++` eski qiymatni beradi, keyin oshiradi. `++n` avval oshiradi, keyin beradi.

```js run
let n = 5;
console.log(n++, n, ++n);
```
```out
5 6 7
```

**Qisqa tayinlash:** `x ??= 1` qiymat yo'q bo'lsagina yozadi. `x ||= 1` va `x &&= 1` ham bor.

! `a ?? b || c` qavssiz yozilsa, `SyntaxError`. `(a ?? b) || c` yozing.
> Nol ham qiymat bo'lsa, `??` ishlating.

## scope
**Scope** nom ko'rinadigan hudud. Turlari: global, modul, funksiya va blok. Ichkaridagi kod tashqarini ko'radi, tashqaridagi ichkarini ko'rmaydi.

JavaScript nomni avval o'z hududidan, keyin tashqariroqdan qidiradi. Topilmasa `ReferenceError`.

```js run
const lang = 'uz';
function page() {
  const title = 'Bosh sahifa';
  if (true) {
    const lang = 'ru';                 // shadowing: tashqisini to'sadi
    console.log(title, lang);
  }
  console.log(lang);                   // tashqi lang o'zgarmagan
}
page();
```
```out
Bosh sahifa ru
uz
```

**Lexical scope.** Funksiya tashqi nomlarni o'zi **yozilgan** joydan oladi, chaqirilgan joydan emas. Shuning uchun koddan o'qib, qiymat qayerdan kelishini bilasiz:

```js run
const currency = "so'm";
const format = (n) => `${n} ${currency}`;    // yozilgan joyidagi currency
function report() {
  const currency = 'USD';                    // format buni ko'rmaydi
  return format(100);
}
console.log(report());
```
```out
100 so'm
```

**E'lonsiz tayinlash.** `total = 5` deb `let` siz yozsangiz, oddiy kodda global o'zgaruvchi paydo bo'ladi va butun dasturda ko'rinadi. Strict mode'da va ES modulda bu `ReferenceError`.

! Funksiya parametri bilan tashqi o'zgaruvchi nomi bir xil bo'lsa, ichkarida tashqisi ko'rinmaydi.
> Ichkaridan tashqariga qidiradi, yozilgan joydan boshlab.

## hoisting
Kod bajarilishidan oldin JavaScript hududdagi e'lonlarni ro'yxatga oladi. Bu **hoisting**. Har e'lon har xil tayyorlanadi:
- `function` e'loni: to'liq tayyor, oldin chaqirsa bo'ladi.
- `var`: nom bor, qiymati `undefined`.
- `let`, `const`, `class`: nom bor, lekin o'qib bo'lmaydi.

```js run
console.log(hello());              // ishlaydi
console.log(count);                // xato yo'q, lekin qiymat ham yo'q
var count = 3;
function hello() { return 'salom'; }
```
```out
salom
undefined
```

**TDZ (Temporal Dead Zone)** hudud boshidan `let` qatorigacha bo'lgan oraliq. Shu oraliqda nomga tegish `ReferenceError` beradi, `typeof` ham.

```js run
const size = 'katta';
function show() {
  try { console.log(size); } catch (e) { console.log(e.name); }
  const size = 'kichik';           // ichki size butun funksiyani egallaydi
  console.log(size);
}
show();
```
```out
ReferenceError
kichik
```

Ichkarida shu nomli e'lon borligi uchun JavaScript tashqisiga qaramaydi. `var` bilan yozilganda ham ichki nom ustun, faqat xato o'rniga `undefined` chiqadi.

**Bir nom ham funksiya, ham `var` bo'lsa**, boshida funksiya turadi. Qiymat tayinlangan qatorda nom yangi qiymatga o'tadi.

! `const sum = (a, b) => a + b` ni oldinroq chaqirib bo'lmaydi. Hoisting to'liq ishlaydigani faqat `function sum() {}`.
> Avval e'lon qiling, keyin ishlating.

## array-methods
Uchta asosiy metod sikl o'rnini bosadi:

```js run
const goods = [
  { name: 'non', price: 4000, count: 2 },
  { name: 'choy', price: 20000, count: 1 },
  { name: 'suv', price: 3000, count: 0 },
];
const total = goods
  .filter((g) => g.count > 0)          // tanlaydi
  .map((g) => g.price * g.count)       // aylantiradi
  .reduce((sum, x) => sum + x, 0);     // bittaga yig'adi
console.log(total);
```
```out
28000
```

`reduce` ning ikkinchi argumenti boshlang'ich qiymat, hisob shundan boshlanadi. U berilmasa, birinchi element olinadi, bo'sh massivda esa `TypeError` chiqadi.

**Callback uchta argument oladi:** element, indeks, massiv. Tayyor funksiyani to'g'ridan-to'g'ri bersangiz, indeks ham unga o'tadi. `parseInt` ikkinchi argumentni sanoq tizimi deb tushunadi, shuning uchun u kutilmagan natija beradi. Aniq yozing:

```js run
console.log(['10', '20', '30'].map((s) => parseInt(s, 10)));
console.log(['10', '20', '30'].map(Number));
```
```out
[ 10, 20, 30 ]
[ 10, 20, 30 ]
```

**fill va obyekt.** `fill(x)` hamma o'ringa **bitta** `x` ni qo'yadi. Har o'ringa alohida obyekt kerak bo'lsa, `Array.from` ishlating:

```js run
const grid = Array.from({ length: 2 }, () => []); // har safar yangi massiv
grid[0].push('x');
console.log(grid);
```
```out
[ [ 'x' ], [] ]
```

Yana foydalilari: `some` (bittasi mosmi?), `every` (hammasi mosmi?), `flat` (ichma-ichni yoyadi), `flatMap`, `Object.groupBy`.

! `map` ichida `return` unutilsa, natija `undefined` lar bilan to'ladi.
> Tanlash: `filter`. Aylantirish: `map`. Yig'ish: `reduce`.

## promises
`.then` har doim **yangi** Promise qaytaradi. Ichidan qaytargan qiymatingiz keyingi `.then` ga o'tadi. Promise qaytarsangiz, zanjir uni kutadi.

```js run
const getUser = (id) => Promise.resolve({ id, teamId: 7 });
const getTeam = (id) => Promise.resolve({ id, name: 'Backend' });

getUser(1)
  .then((user) => getTeam(user.teamId)) // Promise qaytdi, kutiladi
  .then((team) => team.name.toUpperCase())
  .then(console.log);
```
```out
BACKEND
```

**Xato** eng yaqin `.catch` gacha oradagi `.then` larni o'tkazib yuboradi. `.catch` qiymat qaytarsa, zanjir tuzalgan hisoblanadi va davom etadi.

```js run
Promise.resolve('{buzuq')
  .then(JSON.parse)
  .then(() => console.log('bu qator ishlamaydi'))
  .catch(() => ({ items: [] }))                 // zaxira qiymat
  .then((data) => console.log(data));
```
```out
{ items: [] }
```

**Bir nechta Promise:**
- `Promise.all`: hammasi kerak. Bittasi xato bersa, darhol xato.
- `Promise.allSettled`: har birining taqdiri alohida qaytadi, xato bo'lsa ham kutadi.
- `Promise.race`: birinchi tugagani, xato bo'lsa ham.
- `Promise.any`: birinchi muvaffaqiyatlisi.

```js run
Promise.allSettled([Promise.resolve(1), Promise.reject(new Error('yo\'q'))])
  .then((list) => console.log(list.map((r) => r.status)));
```
```out
[ 'fulfilled', 'rejected' ]
```

! `.then(() => { getTeam(7); })` da `return` yo'q. Zanjir kutmaydi va `undefined` o'tadi.
> Zanjirda doim `return`, oxirida `.catch`.

## async-await
`await` Promise natijasini kutadi, kod oddiy ketma-ket o'qiladi. Kutish faqat shu funksiyani to'xtatadi, dasturning qolgani ishlaydi.

**Ketma-ket yoki parallel.** Ikkinchi ish birinchisining natijasiga muhtoj bo'lmasa, ularni birga boshlang:

```js run
const work = (ms) => new Promise((r) => setTimeout(r, ms));
async function measure() {
  let start = Date.now();
  await work(100);
  await work(100);                               // 100 + 100
  console.log('ketma-ket 190 dan ko\'p:', Date.now() - start > 190);

  start = Date.now();
  await Promise.all([work(100), work(100)]);     // birga
  console.log('parallel 190 dan kam:', Date.now() - start < 190);
}
measure();
```
```out
ketma-ket 190 dan ko'p: true
parallel 190 dan kam: true
```

Ishni **chaqirish** uni boshlaydi, `await` esa faqat kutadi.

**Xatoni ushlash.** `try/catch` faqat o'zi ichida kutilgan xatoni ushlaydi. `return work()` Promise'ni kutmasdan tashqariga beradi, xato chaqirgan joyda chiqadi. `return await work()` esa shu yerda kutadi:

```js run
const broken = async () => { throw new Error('server'); };
async function safe() {
  try { return await broken(); }         // await bor: shu yerda ushlanadi
  catch { return 'zaxira javob'; }
}
safe().then(console.log);
```
```out
zaxira javob
```

**Sikl.** `for...of` ichida `await` ketma-ket ishlaydi. `forEach` esa async callback'ni kutmaydi.

! `items.forEach(async (i) => { await save(i); })` dan keyingi qator saqlash tugamasdan ishlaydi.
> Bog'liq bo'lsa ketma-ket, bo'lmasa `Promise.all`.

## event-loop
JavaScript bitta ishni bir vaqtda bajaradi. Kechikkan ishlar navbatda turadi:
- **Microtask** navbati: `.then`, `await` davomi, `queueMicrotask`.
- **Macrotask** navbati: `setTimeout`, `setInterval`, kiritish-chiqarish hodisalari.

Qoida: joriy kod tugaydi, keyin **hamma** microtask, keyin **bitta** macrotask, so'ng yana microtask'lar.

```js run
setTimeout(() => {
  console.log('taymer 1');
  Promise.resolve().then(() => console.log('taymer 1 ichidagi microtask'));
}, 0);
setTimeout(() => console.log('taymer 2'), 0);
queueMicrotask(() => console.log('microtask'));
console.log('asosiy kod');
```
```out
asosiy kod
microtask
taymer 1
taymer 1 ichidagi microtask
taymer 2
```

`setTimeout(fn, 0)` "darhol" degani emas. U "navbatga qo'y, bo'shaganda bajar" degani. Asosiy kod uzoq ishlasa, taymer ham kechikadi.

**async funksiya** birinchi `await` gacha oddiy kod kabi darhol ishlaydi. `await` dan keyingi qism microtask bo'ladi:

```js run
async function task() {
  console.log('a');
  await undefined;
  console.log('c');
}
task();
console.log('b');
```
```out
a
b
c
```

Bir nechta microtask qo'shilgan tartibda bajariladi.

! O'zini qayta chaqiradigan microtask taymerlarga navbat bermaydi va dastur qotib qoladi.
> Kod, microtask'lar, bitta macrotask, yana microtask'lar.

## call-stack
**Call stack** hozir qaysi funksiyalar ishlayotganini saqlaydi. Funksiya chaqirilsa, ustiga qo'yiladi. Tugasa, olinadi. Eng oxirgi qo'yilgan birinchi chiqadi.

```js run
function wash() { console.log('yuvish'); }
function cook() { console.log('boshlash'); wash(); console.log('pishirish'); }
cook();
```
```out
boshlash
yuvish
pishirish
```

`wash` ishlayotganda stek: `wash`, `cook`, asosiy kod. Xato chiqqanda ko'rinadigan **stack trace** aynan shu ro'yxat, uni tepadan pastga o'qiysiz.

**Rekursiya** o'zini chaqiradigan funksiya. Unga to'xtash sharti kerak. Stek hajmi cheklangan, u to'lsa `RangeError: Maximum call stack size exceeded` chiqadi.

```js run
const depth = (node) => 1 + Math.max(0, ...node.children.map(depth));
console.log(depth({ children: [{ children: [] }, { children: [{ children: [] }] }] }));
```
```out
3
```

Juda chuqur ma'lumotda siklga o'ting. Kutayotgan ishlarni o'z massivingizda saqlaysiz, u xotira yetguncha o'sadi:

```js run
let chain = null;
for (let i = 0; i < 200000; i++) chain = { next: chain };  // 200 ming qavat
let levels = 0;
for (let node = chain; node; node = node.next) levels++;   // stek o'smaydi
console.log(levels);
```
```out
200000
```

Node.js rekursiyani o'zi siklga aylantirib bermaydi (tail call optimizatsiyasi yo'q).

! `setter` ichida `this.name = value` yozsangiz, u o'zini cheksiz chaqiradi. Ichki maydonga boshqa nom bering.
> Oxirgi kirgan birinchi chiqadi.

## execution-context
Har funksiya chaqiruvi uchun JavaScript alohida ish muhiti ochadi. U **execution context** deyiladi. Unda o'zgaruvchilar, tashqi hududga havola va `this` turadi. Bitta funksiyani uch marta chaqirsangiz, uchta alohida muhit bo'ladi.

Muhit ikki bosqichdan o'tadi:
1. **Yaratilish.** Parametrlar va `function` e'lonlari tayyorlanadi. `var` nomlari `undefined` oladi. `let` va `const` ro'yxatga olinadi, lekin yopiq turadi.
2. **Bajarilish.** Qatorlar ketma-ket ishlaydi va qiymatlar tayinlanadi.

```js run
function demo(x) {
  console.log(x, typeof helper, y); // 1-bosqichdan keyingi holat
  var y = 10;
  function helper() {}
  console.log(y);                   // 2-bosqichda tayinlandi
}
demo(1);
```
```out
1 function undefined
10
```

**Muhitlar aralashmaydi.** Ichki funksiya tashqi o'zgaruvchini o'zgartirsa, hamma ko'radi. O'zining shu nomli o'zgaruvchisi bo'lsa, faqat o'zinikini o'zgartiradi:

```js run
let score = 0;
function addGlobal() { score += 5; }                          // tashqisi
function addLocal() { let score = 100; score += 5; return score; } // o'ziniki
addGlobal();
console.log(addLocal(), score);
```
```out
105 5
```

Funksiya tugagach, uning muhiti stekdan chiqadi. Closure undagi o'zgaruvchini ushlab tursa, shu qismi xotirada qoladi.

! Rekursiyada har chaqiruvning o'z `let` lari bor. Umumiy natija kerak bo'lsa, uni parametr qilib uzating.
> Bitta chaqiruv, bitta yangi muhit.

## prototypes
Har obyektda boshqa obyektga yashirin havola bor. U **prototip**. Xossa obyektning o'zida bo'lmasa, prototipidan, keyin uning prototipidan qidiriladi. Oxiri `null`. Topilmasa `undefined`.

```js run
const animal = { legs: 4, info() { return `${this.name}: ${this.legs} oyoq`; } };
const bird = Object.create(animal); // prototipi: animal
bird.name = 'Laylak';
bird.legs = 2;                      // o'zida yaratildi, animal o'zgarmadi
console.log(bird.info(), animal.legs);
console.log(Object.keys(bird), 'info' in bird);
```
```out
Laylak: 2 oyoq 4
[ 'name', 'legs' ] true
```

O'qish zanjir bo'ylab yuradi, **yozish** esa obyektning o'ziga yoziladi. `Object.hasOwn(obj, 'x')` xossa aynan obyektning o'zidami, shuni aytadi. `in` zanjirni ham tekshiradi.

**Konstruktor.** `new User()` yaratgan obyektning prototipi `User.prototype` bo'ladi. Metodlar u yerda bitta nusxada turadi va hammaga xizmat qiladi:

```js run
function User(name) { this.name = name; this.tags = []; } // har obyektga o'z massivi
User.prototype.hi = function () { return `Men ${this.name}`; };
const a = new User('Ali'), b = new User('Vali');
a.tags.push('js');
console.log(a.hi(), b.tags, a.hi === b.hi);
```
```out
Men Ali [] true
```

Massiv yoki obyektni prototipga qo'ysangiz, u hamma nusxaga umumiy bo'ladi. Ma'lumot konstruktorda, metod prototipda tursin.

! `Array.prototype` kabi tayyor prototiplarga metod qo'shmang. U boshqa kutubxonalarni buzishi mumkin.
> O'qish zanjirdan, yozish o'ziga.

## classes
**Klass** prototiplar ustidagi qulay yozuv. `constructor` yangi obyektni tayyorlaydi, metodlar prototipga tushadi.

```js run
class Account {
  #balance = 0;                         // faqat klass ichida ko'rinadi
  static currency = "so'm";             // klassning o'ziga tegishli
  constructor(owner) { this.owner = owner; }
  deposit(sum) { this.#balance += sum; return this; }
  get balance() { return `${this.#balance} ${Account.currency}`; }
}
const acc = new Account('Ali').deposit(500);
console.log(acc.balance, acc.currency);
```
```out
500 so'm undefined
```

**static** a'zoni klass nomi bilan chaqirasiz: `Account.currency`. Yaratilgan obyektda u yo'q.

**Meros.** `extends` ota klassning imkoniyatini beradi. Bola klassda `constructor` yozsangiz, `this` dan oldin `super()` chaqirilishi shart. Obyektni ota konstruktor yaratadi, ungacha `this` mavjud emas va `ReferenceError` chiqadi.

```js run
class Member {
  constructor(owner) { this.owner = owner; }
  info() { return this.owner; }
}
class Savings extends Member {
  constructor(owner, percent) {
    super(owner);                       // avval ota
    this.percent = percent;
  }
  info() { return `${super.info()}, ${this.percent}%`; }
}
console.log(new Savings('Laylo', 12).info());
```
```out
Laylo, 12%
```

**Metodni ajratib olish.** Oddiy metod `this` ni yo'qotadi. Arrow maydon esa har obyektda yaratiladi va `this` ni doim eslaydi:

```js run
class Timer {
  seconds = 0;
  tick = () => { this.seconds++; return this.seconds; };
}
const { tick } = new Timer();
console.log([1, 2, 3].map(tick));
```
```out
[ 1, 2, 3 ]
```

! `obj.#balance` ni klassdan tashqarida yozish `SyntaxError`. Buning uchun getter oching.
> Bola klass: avval `super()`, keyin `this`.

## error-handling
`try` ichida xato chiqsa, qolgan qatorlar tashlab o'tiladi va `catch` ishlaydi. `finally` har ikki holatda bajariladi: u tozalash uchun.

```js run
function readAge(text) {
  try {
    const { age } = JSON.parse(text);
    if (!Number.isInteger(age)) throw new TypeError('yosh butun son emas');
    return age;
  } catch (err) {
    return `${err.name}: ${err.message.slice(0, 19)}`;
  } finally {
    console.log('tekshirildi');
  }
}
console.log(readAge('{"age": 20}'));
console.log(readAge('{"age": "yigirma"}'));
```
```out
tekshirildi
20
tekshirildi
TypeError: yosh butun son emas
```

`finally` ichiga `return` yozmang. U `try` dagi natijani ham, xatoni ham bosib ketadi.

**O'z xato turingiz** xatolarni ajratishga yordam beradi. `cause` asl sababni saqlaydi:

```js run
class NotFoundError extends Error {
  name = 'NotFoundError';
}
try {
  try { throw new Error('baza uzildi'); }
  catch (cause) { throw new NotFoundError('kitob topilmadi', { cause }); }
} catch (err) {
  console.log(err instanceof NotFoundError, err.message, '<-', err.cause.message);
}
```
```out
true kitob topilmadi <- baza uzildi
```

**Vaqt muhim.** `try/catch` faqat hozir, o'z ichida ishlayotgan kodni qo'riqlaydi. Taymer callback'i keyinroq, `try` tugaganidan so'ng ishlaydi. Undagi xatoni hech kim ushlamaydi va Node.js jarayoni yopiladi. `try` ni callback **ichiga** yozing yoki Promise bilan `await` ishlating.

! Bo'sh `catch {}` xatoni yashiradi. Kamida logga yozing.
> Ushlay olmaydigan xatoni qayta tashlang: `throw err`.

## memory-management
JavaScript xotirani o'zi tozalaydi. **Garbage collector** global obyekt va ishlayotgan funksiyalardan boshlab havolalar bo'ylab yuradi. Yetib borolmagan obyektlarni o'chiradi. Ikki obyekt faqat bir-biriga ishora qilsa ham, tashqaridan yo'l bo'lmasa, ikkalasi o'chadi.

**Memory leak**: obyekt endi kerak emas, lekin unga yo'l qolgan. Ko'p uchraydigan sabablar:
- Cheksiz o'sadigan massiv, obyekt yoki `Map`.
- To'xtatilmagan `setInterval`.
- Olib tashlanmagan hodisa ishlovchisi.

Xotirada saqlasangiz, chegara qo'ying. `Map` qo'shilgan tartibni eslaydi, shuning uchun eng eskisini topish oson:

```js run
class LimitedCache {
  #map = new Map();
  constructor(max) { this.max = max; }
  set(key, value) {
    const oldest = this.#map.keys().next().value;
    if (this.#map.size >= this.max) this.#map.delete(oldest);
    this.#map.set(key, value);
  }
  keys() { return [...this.#map.keys()]; }
}
const cache = new LimitedCache(2);
['a', 'b', 'c'].forEach((k) => cache.set(k, 1));
console.log(cache.keys());
```
```out
[ 'b', 'c' ]
```

Muddat (TTL) ham qo'shsangiz, eskirgan ma'lumot qaytmaydi.

**WeakMap** kalitni ushlab turmaydi. Kalit obyektga boshqa havola qolmasa, yozuv ham tozalanadi. U begona obyektga qo'shimcha ma'lumot biriktirish uchun qulay. Uni aylanib chiqib bo'lmaydi, `size` ham yo'q.

```js run
const visits = new WeakMap();
let guest = { name: 'Ali' };
visits.set(guest, 3);
console.log(visits.get(guest), visits.has({ name: 'Ali' })); // boshqa obyekt
guest = null; // endi yozuv ham tozalanishi mumkin
```
```out
3 false
```

! `delete obj.x` obyektning o'zini emas, faqat shu havolani olib tashlaydi.
> Yo'l bor ekan, obyekt yashaydi.
