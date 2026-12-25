# JavaScript: qo'shimcha savollar

@topic operators | Operatorlar | Mantiqiy, taqqoslash va zamonaviy operatorlar.
@topic scope | Scope va lexical muhit | Blok, funksiya va modul scope, shadowing.
@topic hoisting | Hoisting va TDZ | E'lonlarning ko'tarilishi va Temporal Dead Zone.
@topic array-methods | Massiv metodlari | map, filter, reduce, flat va boshqalar.
@topic promises | Promises | Zanjirlar, all, allSettled, race va xatolar.
@topic async-await | Async/Await | Ketma-ket va parallel kutish, xatolarni ushlash.
@topic event-loop | Event Loop | Macrotask, microtask va bajarilish tartibi.
@topic call-stack | Call Stack | Chaqiruvlar steki va rekursiya.
@topic execution-context | Execution Context | Kontekst yaratilishi va bajarilishi.
@topic prototypes | Prototiplar | Prototip zanjiri va meros.
@topic classes | Klasslar | Meros, static, private maydonlar.
@topic error-handling | Xatolarni boshqarish | try, catch, finally va Error turlari.
@topic memory-management | Xotira boshqaruvi | Garbage collector, WeakMap va memory leak.

## js-op-001 | operators | 1
Quyidagi kod nima chiqaradi?
```js run
const count = 0;
console.log(count || 10, count ?? 10);
```
+ `10 0` :: `||` har qanday falsy qiymatda (0 ham falsy) o'ng tomonni oladi. `??` esa faqat `null` va `undefined` da o'ng tomonga o'tadi.
- `0 10` :: Operatorlar o'rni almashgan: 0 ni saqlab qoladigani `??`.
- `10 10` :: `??` uchun 0 to'liq qiymat, u almashtirilmaydi.
- `0 0` :: `||` 0 ni falsy deb hisoblaydi va 10 ni qaytaradi.
> 0 yoki bo'sh satr to'g'ri qiymat bo'lsa, default uchun `??` ishlat.

## js-op-002 | operators | 2
Quyidagi kod nima chiqaradi?
```js run
const user = { profile: null };
console.log(user.profile?.name.first, user?.age);
```
+ `undefined undefined` :: `?.` chap tomon `null` bo'lsa, zanjirning qolgan qismini umuman hisoblamaydi va `undefined` beradi. `user.age` xossasi esa yo'q.
- `null undefined` :: Zanjir uzilganda `?.` `null` ni emas, `undefined` ni qaytaradi.
- `TypeError` :: `.name.first` qismi bajarilmaydi, chunki zanjir `?.` da to'xtagan.
- `undefined null` :: Mavjud bo'lmagan xossa `null` emas, `undefined` beradi.
> `?.` to'xtasa, undan keyingi butun zanjir o'tkazib yuboriladi.

## js-op-003 | operators | 3
Quyidagi kod nima chiqaradi?
```js run
let x = 1;
const y = x++ + ++x;
console.log(x, y);
```
+ `3 4` :: `x++` eski qiymat 1 ni beradi va x ni 2 qiladi. `++x` x ni 3 qilib, 3 ni beradi. Yig'indi 4, x esa 3.
- `3 5` :: 5 chiqishi uchun `x++` 2 ni berishi kerak edi, u esa oshirishdan oldingi qiymatni beradi.
- `2 4` :: x ikki marta oshiriladi, shuning uchun u 2 da qolmaydi.
- `3 3` :: 1 va 3 qo'shiladi, natija 3 emas.
> `x++` eski qiymatni, `++x` yangi qiymatni qaytaradi.

## js-scope-001 | scope | 1
Quyidagi kod nima chiqaradi?
```js run
const name = 'global';
function show() {
  const name = 'local';
  console.log(name);
}
show();
console.log(name);
```
+ `local global` :: Funksiya ichidagi `name` tashqi `name` ni faqat shu funksiya ichida yopib turadi (shadowing). Tashqi o'zgaruvchi o'zgarmaydi.
- `local local` :: Ichki `const` alohida o'zgaruvchi, u tashqisini qayta yozmaydi.
- `global global` :: Qidiruv avval eng yaqin scope'dan boshlanadi, u yerda `local` bor.
- `SyntaxError` :: Turli scope'larda bir xil nomni e'lon qilish mumkin.
> O'zgaruvchi eng yaqin scope'dan qidiriladi.

## js-scope-002 | scope | 2
Quyidagi kod nima chiqaradi?
```js run
const x = 1;
function print() {
  console.log(x);
}
function run() {
  const x = 2;
  print();
}
run();
```
+ `1` :: JavaScript'da scope lexical: funksiya o'zgaruvchini yozilgan joyidan qidiradi, chaqirilgan joyidan emas. `print` global scope'da yozilgan.
- `2` :: `run` ichidagi x `print` ga ko'rinmaydi, chaqiruv joyi scope'ga ta'sir qilmaydi.
- `undefined` :: Global x mavjud va qiymati bor.
- `ReferenceError` :: `print` tashqi scope'dagi x ni topa oladi.
> Scope funksiya yozilgan joyga bog'liq, chaqirilgan joyga emas.

## js-scope-003 | scope | 3
Quyidagi kod nima chiqaradi?
```js run
function test() {
  value = 5;
}
test();
console.log(typeof value);
```
Kod strict mode'siz, CommonJS faylda ishlaydi.
+ `number` :: Strict mode bo'lmaganda e'lon qilinmagan nomga qiymat berish global obyektda xossa yaratadi. Shu sabab `value` funksiyadan keyin ham bor.
- `undefined` :: O'zgaruvchi funksiya bilan yo'qolmaydi, chunki u lokal emas, global bo'lib qolgan.
- `ReferenceError` :: Bu xato faqat strict mode'da chiqadi.
- `object` :: 5 sonining turi `number`.
> E'lonsiz tayinlash global yaratadi, strict mode buni xatoga aylantiradi.

## js-hoist-001 | hoisting | 1
Quyidagi kod nima chiqaradi?
```js run
console.log(sum(2, 3));
function sum(a, b) {
  return a + b;
}
```
+ `5` :: Function declaration tanasi bilan birga scope boshiga ko'tariladi, shuning uchun uni e'londan oldin chaqirish mumkin.
- `undefined` :: Bu `var` ga xos holat, function declaration esa to'liq ko'tariladi.
- `ReferenceError` :: Bu nom kod bajarilishidan oldin scope'da mavjud bo'ladi.
- `TypeError` :: `sum` chaqiruv paytida tayyor funksiya, shuning uchun tur xatosi yo'q.
> Function declaration nomi va tanasi bilan ko'tariladi.

## js-hoist-002 | hoisting | 2
Quyidagi kod nima chiqaradi?
```js run
var a = 1;
function f() {
  console.log(a);
  var a = 2;
}
f();
```
+ `undefined` :: `f` ichidagi `var a` funksiya boshiga ko'tariladi va tashqi `a` ni yopadi. `console.log` paytida unga hali qiymat berilmagan.
- `1` :: Tashqi `a` ko'rinmaydi, chunki funksiyaning o'zida shu nomli `var` bor.
- `2` :: Qiymat `console.log` dan keyingi qatorda beriladi.
- `ReferenceError` :: Bu xatoni `let` yoki `const` bergan bo'lardi.
> Funksiya ichidagi `var` tashqi nomni butun funksiya bo'ylab yopadi.

## js-hoist-003 | hoisting | 3
Quyidagi kod nima chiqaradi?
```js run
console.log(typeof foo);
var foo = 'matn';
function foo() {}
console.log(typeof foo);
```
+ `function string` :: Bir xil nomda funksiya e'loni `var` e'lonidan ustun turadi, shuning uchun avval `function`. Keyin `foo = 'matn'` tayinlanadi va tur `string` bo'ladi.
- `undefined string` :: `var foo` ning boshlang'ich `undefined` qiymati funksiya ustidan yozilmaydi.
- `function function` :: Bajarilish paytida `foo` ga satr tayinlanadi.
- `string string` :: Tayinlash faqat o'z qatorida bajariladi, oldinroq emas.
> Yaratilish bosqichida funksiya e'loni `var` dan ustun.

## js-am-001 | array-methods | 1
Quyidagi kod nima chiqaradi?
```js run
const total = [1, 2, 3].reduce((sum, n) => sum + n, 10);
console.log(total);
```
+ `16` :: `reduce` ning ikkinchi argumenti boshlang'ich qiymat. Hisob 10 dan boshlanadi: 10 + 1 + 2 + 3.
- `6` :: Bu boshlang'ich qiymat berilmagandagi natija.
- `10` :: 10 faqat boshlanish nuqtasi, elementlar unga qo'shiladi.
- `NaN` :: Hamma qiymat son, `NaN` hosil bo'lmaydi.
> `reduce` da boshlang'ich qiymatni doim yoz.

## js-am-002 | array-methods | 2
Quyidagi kod nima chiqaradi?
```js run
console.log(['1', '2', '3'].map(parseInt).join(' '));
```
+ `1 NaN NaN` :: `map` callback'ga (element, indeks) uzatadi, `parseInt` indeksni sanoq asosi deb oladi: `parseInt('1', 0)` = 1, `parseInt('2', 1)` = NaN, `parseInt('3', 2)` = NaN.
- `1 2 3` :: Bu `map(Number)` natijasi bo'lardi, `parseInt` esa ikkinchi argumentni ham oladi.
- `NaN NaN NaN` :: Birinchi chaqiruvda asos 0, u 10 lik deb qabul qilinadi.
- `1 2 NaN` :: 1 asosli sanoq tizimi yo'q, shuning uchun ikkinchisi ham NaN.
> Bir nechta parametrli funksiyani `map` ga to'g'ridan-to'g'ri berma.

## js-am-003 | array-methods | 3
Quyidagi kod nima chiqaradi?
```js run
const rows = Array(2).fill([]);
rows[0].push('a');
console.log(rows[1].length);
```
+ `1` :: `fill([])` bitta massivga ikkita havola qo'yadi. `rows[0]` ga qo'shilgan element `rows[1]` da ham ko'rinadi.
- `0` :: Qatorlar alohida massiv bo'lganda shunday chiqardi, bu yerda ular bitta obyekt.
- `undefined` :: `rows[1]` massiv, uning `length` xossasi bor.
- `TypeError` :: Ikkala element ham haqiqiy massiv, murojaat xatosiz.
> Alohida qatorlar uchun `Array.from({ length: n }, () => [])` ishlat.

## js-prom-001 | promises | 1
Quyidagi kod nima chiqaradi?
```js run
Promise.resolve(1)
  .then((n) => n + 1)
  .then((n) => console.log(n));
```
+ `2` :: `then` qaytargan qiymat keyingi `then` ga uzatiladi. Birinchisi 1 + 1 ni qaytaradi.
- `1` :: Ikkinchi `then` boshlang'ich qiymatni emas, oldingi `then` natijasini oladi.
- `undefined` :: Arrow function `n + 1` ni qaytaradi, natija yo'qolmaydi.
- `Promise { 2 }` :: Zanjir Promise'ni ochib, ichidagi qiymatni beradi.
> Har bir `then` yangi Promise qaytaradi, uning qiymati callback natijasi.

## js-prom-002 | promises | 2
Quyidagi kod nima chiqaradi?
```js run
Promise.reject(new Error('A'))
  .catch(() => 'B')
  .then((v) => console.log(v));
```
+ `B` :: `catch` xatoni ushlab, oddiy qiymat qaytarsa, zanjir yana muvaffaqiyatli holatga o'tadi va `then` ishlaydi.
- `A` :: Xato `catch` da ushlangan, `then` ga uning qaytargan qiymati boradi.
- `undefined` :: `catch` callback'i aniq `'B'` qaytaryapti.
- Hech narsa chiqmaydi :: Xato ushlangach zanjir to'xtamaydi, davom etadi.
> `catch` dan keyin zanjir tiklanadi. Xato davom etsin desang, qayta `throw` qil.

## js-prom-003 | promises | 3
Uchta so'rovdan biri xato bersa ham qolganlarining natijasi kerak. Qaysi metod mos?
+ `Promise.allSettled` :: U hamma Promise tugashini kutadi va har biri uchun `status` bilan natija yoki sababni beradi.
- `Promise.all` :: Bitta rad etilgan Promise butun natijani darhol rad etadi.
- `Promise.race` :: Faqat birinchi tugagan Promise natijasini beradi, u xato ham bo'lishi mumkin.
- `Promise.any` :: Faqat birinchi muvaffaqiyatli natijani beradi, qolganlari yo'qoladi.
> Hammasi shart bo'lsa `all`, har birining taqdiri kerak bo'lsa `allSettled`.

## js-aw-001 | async-await | 1
Quyidagi kod nima chiqaradi?
```js run
async function get() {
  return 5;
}
console.log(get() instanceof Promise);
```
+ `true` :: `async` funksiya har doim Promise qaytaradi. Oddiy qiymat avtomatik Promise ichiga o'raladi.
- `false` :: Tanasida `await` bo'lmasa ham `async` funksiya Promise beradi.
- `5` :: `instanceof` mantiqiy qiymat beradi, 5 esa Promise ichida.
- `TypeError` :: `instanceof Promise` bu yerda to'g'ri ifoda.
> `async` funksiya natijasini olish uchun `await` yoki `then` kerak.

## js-aw-002 | async-await | 2
Har bir `load()` 1 soniya davom etadi va ular bir-biriga bog'liq emas. Qaysi kod ishni taxminan 1 soniyada tugatadi?
+ `await Promise.all([load(), load()])` :: Ikkala chaqiruv darhol boshlanadi va birga kutiladi, umumiy vaqt eng uzunining vaqtiga teng.
- `await load(); await load();` :: Ikkinchi chaqiruv birinchisi tugagach boshlanadi, jami 2 soniya.
- `for (const i of [1, 2]) await load();` :: Sikl har qadamda kutadi, natija yana 2 soniya.
- `await load().then(() => load())` :: `then` ichidagi chaqiruv birinchisidan keyin boshlanadi.
> Bog'liq bo'lmagan so'rovlarni `Promise.all` bilan parallel boshla.

## js-aw-003 | async-await | 3
Quyidagi kod nima chiqaradi?
```js run
async function fail() {
  throw new Error('X');
}
async function main() {
  try {
    return fail();
  } catch {
    return 'ushlandi';
  }
}
main().catch((e) => console.log(e.message));
```
+ `X` :: `return fail()` Promise'ni kutmasdan qaytaradi, `try` bloki xatodan oldin tugaydi. Xato tashqi `catch` ga yetadi.
- `ushlandi` :: Buning uchun `return await fail()` yozish kerak edi.
- `undefined` :: `Error` obyektining `message` maydoni bor va u `X`.
- Hech narsa chiqmaydi :: Rad etilgan Promise tashqi `catch` da ushlanadi va chop etiladi.
> `try` ichida Promise qaytarsang, `return await` yoz.

## js-el-001 | event-loop | 1
Quyidagi kod nima chiqaradi?
```js run
console.log('A');
setTimeout(() => console.log('B'), 0);
console.log('C');
```
+ `A C B` :: `setTimeout` callback'i 0 ms da ham navbatga qo'yiladi va joriy sinxron kod to'liq tugagach bajariladi.
- `A B C` :: 0 ms darhol degani emas, callback sinxron koddan keyin ishlaydi.
- `B A C` :: Callback birinchi bo'lishi mumkin emas, avval stek bo'shashi kerak.
- `C A B` :: Sinxron qatorlar yozilgan tartibda bajariladi.
> Avval sinxron kod, keyin navbatdagi callback'lar.

## js-el-002 | event-loop | 2
Quyidagi kod nima chiqaradi?
```js run
setTimeout(() => console.log('timeout'), 0);
Promise.resolve().then(() => console.log('promise'));
console.log('sync');
```
+ `sync promise timeout` :: Sinxron kod birinchi. Keyin microtask navbati (Promise) to'liq bo'shatiladi va shundan so'ng macrotask (`setTimeout`) ishlaydi.
- `sync timeout promise` :: `setTimeout` oldin yozilgan bo'lsa ham microtask undan ustun.
- `promise sync timeout` :: `then` callback'i sinxron kod tugamaguncha ishlamaydi.
- `timeout promise sync` :: Hech bir callback sinxron koddan oldin bajarilmaydi.
> Tartib: sinxron kod, microtask, macrotask.

## js-el-003 | event-loop | 3
Quyidagi kod nima chiqaradi?
```js run
async function f() {
  console.log(1);
  await null;
  console.log(2);
}
f();
Promise.resolve().then(() => console.log(3));
console.log(4);
```
+ `1 4 2 3` :: `f` birinchi `await` gacha sinxron ishlaydi (1). Davomi microtask bo'ladi, keyin 3 navbatga qo'yiladi. Sinxron 4 dan so'ng microtask'lar navbat tartibida: 2, 3.
- `1 2 4 3` :: `await null` ham funksiyani to'xtatadi, 2 darhol chiqmaydi.
- `1 4 3 2` :: `f` ning davomi navbatga 3 dan oldin tushgan.
- `4 1 2 3` :: `async` funksiya chaqirilgan zahoti sinxron boshlanadi.
> `await` gacha sinxron, undan keyingisi microtask.

## js-cs-001 | call-stack | 1
Call stack qanday tartibda ishlaydi?
+ Oxirgi kirgan chaqiruv birinchi chiqadi :: Stek LIFO tamoyilida ishlaydi: ichki funksiya tugamaguncha uni chaqirgan funksiya kutib turadi.
- Birinchi kirgan chaqiruv birinchi chiqadi :: Bu navbat (queue) tartibi, masalan macrotask navbati.
- Chaqiruvlar qisqasidan boshlab chiqadi :: Bajarilish vaqti stekdagi tartibga ta'sir qilmaydi.
- Chaqiruvlar parallel bajarilib chiqadi :: JavaScript asosiy oqimida bir vaqtda bitta kadr bajariladi.
> Call stack = LIFO.

## js-cs-002 | call-stack | 2
Quyidagi kod nima chiqaradi?
```js run
function loop() {
  return loop();
}
try {
  loop();
} catch (e) {
  console.log(e.name);
}
```
+ `RangeError` :: Rekursiyaning to'xtash sharti yo'q, stek limiti tugaydi va `Maximum call stack size exceeded` xabarli `RangeError` chiqadi.
- `StackOverflowError` :: Bunday nomli xato boshqa tillarda uchraydi, JavaScript'da yo'q.
- `TypeError` :: `loop` haqiqiy funksiya, uni chaqirish tur xatosi bermaydi.
- `ReferenceError` :: `loop` nomi o'z ichida ko'rinadi.
> Har bir rekursiyada to'xtash sharti bo'lsin.

## js-cs-003 | call-stack | 3
Rekursiv funksiya 1 million elementni qayta ishlaganda stek to'lib ketdi. Node.js'da qaysi yechim ishonchli?
+ Rekursiyani siklga yoki o'z stek massiviga almashtirish :: Sikl har qadamda yangi kadr ochmaydi, massiv esa heap'da saqlanadi va ancha ko'p elementni sig'diradi.
- Funksiyani tail call ko'rinishida qayta yozish :: V8 tail call optimizatsiyasini qo'llamaydi, stek baribir to'ladi.
- Funksiyani `try/catch` bilan o'rash :: Xato ushlanadi, lekin hisob oxiriga yetmaydi.
- Funksiyani arrow function'ga aylantirish :: Arrow function ham stekda oddiy kadr egallaydi.
> Chuqurligi noma'lum rekursiyani siklga aylantir.

## js-ec-001 | execution-context | 1
Funksiya har safar chaqirilganda nima yaratiladi?
+ Yangi execution context :: Har chaqiruv o'z lokal o'zgaruvchilari va argumentlari bilan alohida kontekst oladi.
- Yangi global obyekt :: Global obyekt dastur boshida bir marta yaratiladi.
- Yangi event loop :: Event loop oqimga bitta, chaqiruvlar uni ko'paytirmaydi.
- Funksiyaning yangi nusxasi :: Kod o'sha-o'sha qoladi, faqat bajarilish muhiti yangi.
> Bitta chaqiruv = bitta yangi execution context.

## js-ec-002 | execution-context | 2
Kontekstning yaratilish bosqichida (creation phase) `var x = 5` bilan nima bo'ladi?
+ `x` yaratiladi va `undefined` oladi :: Yaratilish bosqichida faqat e'lonlar ro'yxatga olinadi. 5 qiymati bajarilish bosqichida beriladi.
- `x` yaratiladi va 5 qiymatini oladi :: Tayinlash faqat kod shu qatorga yetganda bajariladi.
- `x` yaratiladi, lekin TDZ da qoladi :: TDZ `let`, `const` va `class` ga tegishli, `var` ga emas.
- `x` umuman yaratilmaydi :: E'lon oldindan ro'yxatga olinadi, hoisting shundan kelib chiqadi.
> Yaratilishda e'lonlar, bajarilishda qiymatlar.

## js-ec-003 | execution-context | 3
Quyidagi kod nima chiqaradi?
```js run
let i = 1;
function a() {
  i++;
  b();
  console.log('a', i);
}
function b() {
  let i = 10;
  i++;
  console.log('b', i);
}
a();
```
+ `b 11 a 2` :: `b` ning kontekstida o'z `i` si bor (11). `a` esa global `i` ni oshirgan (2). `b` avval tugaydi, shuning uchun u birinchi chop etadi.
- `a 2 b 11` :: `a` dagi `console.log` `b()` tugagandan keyin turibdi.
- `b 11 a 11` :: `b` dagi lokal `i` global `i` ga ta'sir qilmaydi.
- `b 3 a 3` :: `b` ichida yangi `let i` bor, global qiymat ishlatilmaydi.
> Har kontekst o'z lokal o'zgaruvchilariga ega.

## js-proto-001 | prototypes | 1
Obyektda so'ralgan xossa topilmasa, JavaScript nima qiladi?
+ Uni prototip zanjiri bo'ylab qidiradi :: Qidiruv obyektning prototipida davom etadi va `null` ga yetguncha yuqoriga ko'tariladi. Topilmasa `undefined` qaytadi.
- Darhol `ReferenceError` beradi :: Bu xato e'lon qilinmagan o'zgaruvchi uchun, xossa uchun emas.
- Uni global obyektdan qidiradi :: Global obyekt o'zgaruvchilar scope'iga tegishli, xossalarga emas.
- Xossani `null` bilan yaratadi :: O'qish amali obyektga hech narsa qo'shmaydi.
> Xossa: avval obyektning o'zi, keyin prototip zanjiri.

## js-proto-002 | prototypes | 2
Quyidagi kod nima chiqaradi?
```js run
const base = { role: 'user' };
const u = Object.create(base);
console.log(u.role, Object.hasOwn(u, 'role'));
```
+ `user false` :: `role` prototipdan o'qiladi, lekin `u` ning o'z xossasi emas. `Object.hasOwn` faqat o'z xossalarini tekshiradi.
- `user true` :: `Object.create` xossalarni nusxalamaydi, faqat prototipni bog'laydi.
- `undefined false` :: O'qishda prototip zanjiri ishlaydi, qiymat topiladi.
- `undefined true` :: Ikkala qism ham teskari: qiymat bor, o'z xossasi yo'q.
> Meros xossa o'qiladi, lekin `hasOwn` uni sanamaydi.

## js-proto-003 | prototypes | 3
Quyidagi kod nima chiqaradi?
```js run
function Cart() {}
Cart.prototype.items = [];
const a = new Cart();
const b = new Cart();
a.items.push('kitob');
console.log(b.items.length);
```
+ `1` :: `items` prototipda bitta va hamma nusxalar uchun umumiy. `push` massivning o'zini o'zgartiradi, `b` ham shu massivni ko'radi.
- `0` :: Massiv konstruktor ichida `this.items = []` deb yaratilganda shunday bo'lardi.
- `undefined` :: `items` prototipda bor, `length` ham mavjud.
- `TypeError` :: `b.items` prototip zanjiri orqali topiladi.
> O'zgaruvchan ma'lumotni prototipga emas, konstruktorga yoz.

## js-class-001 | classes | 1
Quyidagi kod nima chiqaradi?
```js run
class A {
  static hi() {
    return 'static';
  }
}
const a = new A();
console.log(A.hi(), typeof a.hi);
```
+ `static undefined` :: `static` metod klassning o'ziga tegishli. Nusxada (`a`) bunday metod yo'q.
- `static function` :: Nusxa static metodlarni meros olmaydi.
- `undefined function` :: `A.hi()` klass orqali to'g'ri chaqirilgan va satr qaytaradi.
- `TypeError` :: `typeof` mavjud bo'lmagan xossa uchun xato bermaydi.
> `static` klassdan chaqiriladi, nusxadan emas.

## js-class-002 | classes | 2
Quyidagi kod nima chiqaradi?
```js run
class A {}
class B extends A {
  constructor() {
    this.x = 1;
  }
}
try {
  new B();
} catch (e) {
  console.log(e.name);
}
```
+ `ReferenceError` :: Vorisda `super()` chaqirilmaguncha `this` yaratilmaydi. Unga murojaat `ReferenceError` beradi.
- `TypeError` :: `this` bu yerda noto'g'ri tur emas, u hali ishga tushirilmagan bog'lanish.
- `SyntaxError` :: Kod sintaksis jihatdan to'g'ri, muammo bajarilish paytida chiqadi.
- `RangeError` :: Bu xato chegaradan chiqish uchun, masalan stek to'lganda.
> Voris konstruktorida avval `super()`, keyin `this`.

## js-class-003 | classes | 3
Quyidagi kod nima chiqaradi?
```js run
class Counter {
  #n = 0;
  inc = () => ++this.#n;
}
const { inc } = new Counter();
inc();
console.log(inc());
```
+ `2` :: `inc` klass maydonidagi arrow function, u nusxaning `this` ini eslab qoladi. Shu sabab obyektdan ajratilganda ham `#n` ga yetadi.
- `1` :: `inc` ikki marta chaqirilgan, ikkinchi natija chop etiladi.
- `TypeError` :: Oddiy metod bo'lganda shunday bo'lardi, arrow function `this` ni yo'qotmaydi.
- `NaN` :: `#n` 0 dan boshlanadi, u `undefined` emas.
> Callback sifatida beriladigan metodni arrow maydon qilib yozish mumkin.

## js-err-001 | error-handling | 1
Quyidagi kod nima chiqaradi?
```js run
try {
  JSON.parse('{xato}');
  console.log('A');
} catch {
  console.log('B');
} finally {
  console.log('C');
}
```
+ `B C` :: `JSON.parse` xato beradi, `try` ning qolgani o'tkazib yuboriladi. `catch` ishlaydi, `finally` esa har doim bajariladi.
- `A B C` :: Xatodan keyingi qator bajarilmaydi, A chiqmaydi.
- `B` :: `finally` xato ushlangandan keyin ham ishlaydi.
- `A C` :: Matn yaroqsiz JSON, xato albatta chiqadi.
> `finally` xato bo'lsa ham, bo'lmasa ham bajariladi.

## js-err-002 | error-handling | 2
Quyidagi kod nima chiqaradi?
```js run
function f() {
  try {
    return 'try';
  } finally {
    return 'finally';
  }
}
console.log(f());
```
+ `finally` :: `finally` ichidagi `return` `try` dagi `return` ni bekor qiladi. U hatto xatoni ham yutib yuboradi.
- `try` :: `finally` funksiya qiymat qaytarishidan oldin ishlaydi va natijani almashtiradi.
- `try finally` :: Funksiya faqat bitta qiymat qaytaradi.
- `undefined` :: Ikkala blokda ham aniq qiymat bor.
> `finally` ichida `return` yozma: u natija va xatoni yashiradi.

## js-err-003 | error-handling | 3
Quyidagi kod ishga tushganda nima bo'ladi?
```js
try {
  setTimeout(() => {
    throw new Error('X');
  }, 0);
} catch {
  console.log('ushlandi');
}
```
+ Xato ushlanmaydi va Node.js jarayoni to'xtaydi :: Callback keyinroq, `try` bloki tugagandan so'ng yangi stekda ishlaydi. Xatoni ushlaydigan blok qolmagan bo'ladi.
- `ushlandi` chiqadi va dastur davom etadi :: `try/catch` faqat o'zi bajarilayotgan paytdagi sinxron xatoni ushlaydi.
- Xato e'tiborsiz qoladi va hech narsa chiqmaydi :: Ushlanmagan istisno Node.js'da xabar chiqaradi va jarayonni to'xtatadi.
- `setTimeout` xatoni rad etilgan Promise qiladi :: Bu funksiya Promise bilan ishlamaydi.
> Asinxron callback ichidagi xatoni callback'ning o'zida ushla.

## js-mem-001 | memory-management | 1
Garbage collector qaysi obyektni o'chiradi?
+ Ildizdan (root) yetib bo'lmaydigan obyektni :: Zamonaviy yig'uvchi global obyekt va stekdan boshlab havolalarni kuzatadi. Yetib bo'lmagani o'chiriladi.
- Uzoq vaqt ishlatilmagan har qanday obyektni :: Havolasi bor obyekt qancha vaqt o'tsa ham saqlanadi.
- `null` qiymatli maydoni bor obyektni :: Maydon qiymati obyektning o'ziga havola bor-yo'qligini bildirmaydi.
- Hajmi eng katta bo'lgan obyektni :: Hajm mezon emas, faqat yetib borish mumkinligi muhim.
> Havola bor ekan, obyekt xotirada qoladi.

## js-mem-002 | memory-management | 2
DOM elementiga bog'liq qo'shimcha ma'lumotni saqlash kerak. Element yo'qolsa, ma'lumot ham tozalansin. Qaysi tuzilma mos?
+ `WeakMap` :: U kalitni kuchsiz havola bilan ushlaydi. Elementga boshqa havola qolmasa, yozuv ham yig'ib olinadi.
- `Map` :: Kalitga kuchli havola saqlaydi va elementni xotirada ushlab qoladi.
- Oddiy obyekt :: Kalitlari satrga aylanadi, elementning o'zini kalit qilib bo'lmaydi.
- `Set` :: Kalitga qiymat bog'lamaydi va u ham kuchli havola saqlaydi.
> Obyektga bog'liq yordamchi ma'lumot uchun `WeakMap`.

## js-mem-003 | memory-management | 3
Node.js serverida xotira kun davomida to'xtovsiz o'sadi. Quyidagi koddagi sabab nima?
```js
const cache = {};
app.get('/user/:id', async (req, res) => {
  cache[req.params.id] ??= await loadUser(req.params.id);
  res.json(cache[req.params.id]);
});
```
+ Keshda hajm chegarasi va muddat yo'q :: Modul darajasidagi `cache` server ishlagancha yashaydi va har yangi id unga yozuv qo'shadi. LRU yoki TTL kerak.
- `await` natijalari hech qachon tozalanmaydi :: Tugagan Promise havola qolmasa yig'ib olinadi.
- `res.json` javob nusxasini xotirada saqlaydi :: Javob yuborilgach unga ehtiyoj qolmaydi va u tozalanadi.
- `const` obyektni tozalashga to'sqinlik qiladi :: `let` bo'lganda ham o'sish aynan shunday davom etardi.
> Har bir keshga hajm chegarasi yoki muddat qo'y.
