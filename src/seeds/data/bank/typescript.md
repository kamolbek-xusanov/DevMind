# TypeScript

@topic basic-types | Asosiy turlar | Primitive, any, unknown, never.
@topic interfaces-types | Interface va type | Obyekt turlari va birlashtirish.
@topic narrowing | Union va narrowing | Turni toraytirish va tekshirish.
@topic generics | Generics | Umumiy funksiya va cheklovlar.
@topic utility-types | Utility va mapped turlar | Partial, Pick, keyof va boshqalar.
@topic config | Kompilyator va amaliyot | strict, runtime va sozlamalar.

## ts-basic-001 | basic-types | 1
TypeScript turlari dastur ishlayotgan paytda (runtime) nima bo'ladi?
+ O'chirib tashlanadi, faqat JavaScript qoladi :: Turlar kompilyatsiya paytida tekshiriladi va natijaviy kodga tushmaydi.
- Har bir tayinlashda qiymatni tekshiradi :: Runtime tekshiruvi uchun alohida kod yoki kutubxona kerak.
- Alohida JSON faylga yozilib, server tomonidan o'qiladi :: TypeScript bunday fayl yaratmaydi.
- Klass ko'rinishiga aylanadi va xotirada saqlanadi :: `interface` va `type` dan hech qanday kod qolmaydi.
> Turlar faqat kompilyatsiya paytida bor.

## ts-basic-002 | basic-types | 2
Tashqaridan kelgan noma'lum qiymat uchun `any` o'rniga `unknown` nega xavfsizroq?
+ Uni tekshirmasdan ishlatishga kompilyator yo'l qo'ymaydi :: `unknown` bilan amal bajarishdan oldin turini aniqlash shart. `any` esa tekshiruvni o'chirib qo'yadi.
- U qiymatni avtomatik to'g'ri turga aylantiradi :: `unknown` hech narsani aylantirmaydi.
- U faqat satr va son qabul qiladi :: Unga har qanday qiymatni berish mumkin.
- U runtime'da xatoni o'zi ushlaydi :: Tur runtime'da mavjud emas.
> Noma'lum ma'lumot = `unknown` + tekshiruv.

## ts-basic-003 | basic-types | 2
Qaysi funksiyaning qaytish turi `never`?
+ Har doim xato tashlaydigan funksiya :: `never` funksiya hech qachon normal yakunlanmasligini bildiradi.
- Hech narsa qaytarmaydigan funksiya :: U normal tugaydi va turi `void`.
- `null` qaytaradigan funksiya :: Uning turi `null`.
- Bo'sh massiv qaytaradigan funksiya :: U haqiqiy qiymat, massiv qaytaradi.
> `void`: tugaydi, qiymati yo'q. `never`: tugamaydi.

## ts-basic-004 | basic-types | 1
Quyidagi `role` o'zgaruvchisining turi qanday aniqlanadi?
```ts
const role = 'admin';
```
+ `"admin"` literal turi :: `const` primitive qiymat o'zgarmaydi, shuning uchun TypeScript eng aniq literal turni oladi.
- `string` turi :: Bu `let role = 'admin'` uchun shunday bo'lardi.
- `any` turi :: Qiymat berilgan, turi undan aniqlanadi.
- `unknown` turi :: Bu turni faqat o'zing yozganingda olasan.
> `const` literal turni, `let` kengroq turni beradi.

## ts-int-001 | interfaces-types | 1
Interface'da `age?: number` yozuvi nimani bildiradi?
+ `age` berilmasligi mumkin :: `?` maydonni ixtiyoriy qiladi, o'qiganda turi `number | undefined`.
- `age` `null` bo'lishi shart :: `null` alohida `number | null` deb yoziladi.
- `age` ni o'zgartirib bo'lmaydi :: Buning uchun `readonly` ishlatiladi.
- `age` har qanday turda bo'lishi mumkin :: Berilgan bo'lsa, u son bo'lishi kerak.
> `?` = maydon bo'lmasligi mumkin.

## ts-int-002 | interfaces-types | 2
Faqat `type` bilan yozib, `interface` bilan yozib bo'lmaydigan narsa qaysi?
+ `'open' | 'closed'` kabi union :: `interface` faqat obyekt shaklini tasvirlaydi. Union uchun `type` kerak.
- Metodlari bor obyekt shakli :: Buni ikkalasi ham tasvirlay oladi.
- Boshqa turni kengaytirish :: `interface` `extends`, `type` esa `&` bilan kengaytiradi.
- Ixtiyoriy maydonlar :: `?` ikkalasida ham ishlaydi.
> Obyekt uchun ikkalasi mos, union uchun `type`.

## ts-int-003 | interfaces-types | 3
Bitta faylda `interface User { id: number }` va `interface User { name: string }` yozilgan. Natija qanday?
+ Ikkalasi birlashadi, `User` da `id` va `name` bo'ladi :: Bu declaration merging. Kutubxona turlarini kengaytirish shunga asoslanadi.
- Kompilyator takroriy nom haqida xato beradi :: Bunday xato `type` ikki marta e'lon qilinganda chiqadi.
- Ikkinchisi birinchisini almashtiradi :: Maydonlar almashtirilmaydi, qo'shiladi.
- Birinchisi qoladi, ikkinchisi e'tiborga olinmaydi :: Ikkala e'lon ham hisobga olinadi.
> Bir xil nomli interface'lar birlashadi.

## ts-int-004 | interfaces-types | 2
`readonly` maydon haqida qaysi fikr to'g'ri?
+ Uni qayta tayinlash kompilyatsiya xatosi beradi, runtime'da himoya yo'q :: `readonly` faqat kompilyator tekshiruvi. Haqiqiy muzlatish uchun `Object.freeze` kerak.
- U qiymatni runtime'da muzlatadi va o'zgartirishda dastur to'xtaydi :: Bu `Object.freeze` ga yaqin xatti-harakat, `readonly` esa kodga tushmaydi.
- U maydonni klassdan tashqarida umuman ko'rinmaydigan qiladi :: Ko'rinishni `private` boshqaradi, `readonly` maydon esa o'qiladi.
- U maydon ichidagi obyektning hamma xossalarini ham himoyalaydi :: Himoya faqat birinchi darajada, ichki xossalarni o'zgartirish mumkin.
> `readonly` = kompilyator qoidasi, runtime himoyasi emas.

## ts-nar-001 | narrowing | 1
Quyidagi kodda `if` ichida `id` ning turi qanday?
```ts
function print(id: string | number) {
  if (typeof id === 'string') {
    id;
  }
}
```
+ `string` :: `typeof` tekshiruvi union'ni toraytiradi, blok ichida faqat `string` qoladi.
- `string | number` :: Bu tur tekshiruvdan oldingi holat.
- `number` :: `number` `else` tarmog'ida qoladi.
- `any` :: Narrowing turni aniqlashtiradi, yo'qotmaydi.
> `typeof` tekshiruvi turni toraytiradi.

## ts-nar-002 | narrowing | 2
Discriminated union nima asosida ishlaydi?
+ Har bir turda bor bo'lgan umumiy literal maydon asosida :: Masalan `kind: 'ok'` va `kind: 'error'`. `switch (x.kind)` ichida kompilyator aniq turni biladi.
- Har bir turning alohida klass bo'lishi asosida :: Oddiy obyekt turlari ham yetarli.
- Maydonlar sonining farqi asosida :: Son emas, umumiy belgi maydoni muhim.
- Turlarning fayldagi yozilish tartibi asosida :: Tartib ta'sir qilmaydi.
> Umumiy literal maydon variantni aniqlab beradi.

## ts-nar-003 | narrowing | 3
`function isUser(x: unknown): x is User` yozuvidagi `x is User` nima beradi?
+ Funksiya `true` qaytarsa, chaqirgan joyda `x` turi `User` bo'ladi :: Bu type predicate. Tekshiruvning to'g'riligi uchun esa funksiya muallifi javobgar.
- Funksiya `x` ni `User` klassi nusxasiga aylantiradi :: Qiymat o'zgarmaydi, faqat kompilyator bilimi o'zgaradi.
- Kompilyator funksiya tanasini avtomatik yozib beradi :: Tekshiruv kodini o'zing yozasan.
- `User` bo'lmasa, funksiya xato tashlaydi :: Buning uchun `asserts x is User` ishlatiladi.
> `x is T` = tekshiruv natijasini kompilyatorga aytish.

## ts-gen-001 | generics | 1
Generic funksiya nima beradi?
+ Kiruvchi va chiquvchi turlar orasidagi bog'liqlikni saqlaydi :: `first<T>(arr: T[]): T` sonlar massividan son, satrlardan satr qaytarishini kompilyator biladi.
- Funksiyani har qanday tur uchun tezroq bajaradi :: Generic runtime tezligiga ta'sir qilmaydi.
- Argument turini runtime'da tekshiradi :: Turlar runtime'da mavjud emas.
- Funksiyani avtomatik `async` qiladi :: Generic asinxronlikka bog'liq emas.
> Generic: tur ham parametr bo'ladi.

## ts-gen-002 | generics | 2
Quyidagi kod nega kompilyatsiya bo'lmaydi?
```ts
function len<T>(x: T) {
  return x.length;
}
```
+ `T` da `length` borligi kafolatlanmagan :: Cheklov kerak: `<T extends { length: number }>`.
- `T` nomi bir harfdan iborat :: Tur parametrining nomi ixtiyoriy.
- Funksiyaning qaytish turi yozilmagan :: Uni TypeScript o'zi aniqlaydi.
- `length` faqat massivda ishlaydi :: Satrda va boshqa obyektlarda ham bo'lishi mumkin.
> Generic'dan xossa kerak bo'lsa, `extends` bilan chekla.

## ts-gen-003 | generics | 3
`function get<T, K extends keyof T>(obj: T, key: K): T[K]` imzosi nimani kafolatlaydi?
+ Kalit obyektda bor va natija turi aynan shu maydonniki :: `keyof T` mavjud kalitlar union'i, `T[K]` esa tanlangan maydon turi.
- Obyektda kamida bitta maydon borligini :: Bo'sh obyekt ham `T` bo'la oladi, shunda mos kalit qolmaydi.
- Kalit har doim satr bo'lishini :: Kalit son yoki symbol ham bo'lishi mumkin.
- Maydon qiymati `undefined` bo'lmasligini :: Ixtiyoriy maydonda `T[K]` `undefined` ni o'z ichiga oladi.
> `keyof` kalitni, `T[K]` qiymat turini beradi.

## ts-util-001 | utility-types | 1
`Partial<User>` nima qiladi?
+ Hamma maydonlarni ixtiyoriy qiladi :: Yangilash (PATCH) so'rovi turini yozishda qulay.
- Maydonlarning yarmini olib tashlaydi :: Maydonlar soni o'zgarmaydi.
- Hamma maydonlarni majburiy qiladi :: Buni `Required<User>` qiladi.
- Hamma maydonlarni o'zgarmas qiladi :: Buni `Readonly<User>` qiladi.
> `Partial` = hamma maydonga `?`.

## ts-util-002 | utility-types | 2
`User` turidan `password` maydonisiz yangi tur olish uchun nima yoziladi?
+ `Omit<User, 'password'>` :: `Omit` ko'rsatilgan maydonlarni chiqarib tashlaydi.
- `Pick<User, 'password'>` :: `Pick` aksincha, faqat shu maydonni qoldiradi.
- `Exclude<User, 'password'>` :: `Exclude` union a'zolari bilan ishlaydi, obyekt maydonlari bilan emas.
- `Partial<User, 'password'>` :: `Partial` bitta tur parametri oladi.
> `Pick` qoldiradi, `Omit` olib tashlaydi.

## ts-util-003 | utility-types | 3
`as const` quyidagi massivga nima beradi?
```ts
const roles = ['admin', 'user'] as const;
type Role = (typeof roles)[number];
```
+ `Role` turi `'admin' | 'user'` bo'ladi :: `as const` massivni `readonly` kortej qiladi va literal turlarni saqlaydi. `[number]` elementlar union'ini beradi.
- `Role` turi `string` bo'ladi :: Bu `as const` yozilmagandagi natija.
- `Role` turi `number` bo'ladi :: `[number]` indeks turi, natija esa element turi.
- `roles` runtime'da `Object.freeze` qilinadi :: `as const` runtime'da hech narsa qilmaydi.
> `as const` literal turlarni saqlab qoladi.

## ts-conf-001 | config | 2
`strictNullChecks` yoqilganda nima o'zgaradi?
+ `null` va `undefined` alohida tur bo'ladi va tekshirilishi shart :: `string` turiga `null` berib bo'lmaydi. Bo'sh bo'lishi mumkin qiymat ishlatishdan oldin tekshiriladi.
- `null` va `undefined` ni kodda ishlatish taqiqlanadi :: Ularni `string | null` kabi yozib ishlatish mumkin.
- `null` qiymatlar bo'sh satrga aylantiriladi :: Kompilyator qiymatlarni o'zgartirmaydi.
- Runtime'da `null` uchun xato tashlanadi :: Tekshiruv faqat kompilyatsiyada bo'ladi.
> `strict` rejimni yangi loyihada birinchi kundan yoq.

## ts-conf-002 | config | 2
Quyidagi kod haqida qaysi fikr to'g'ri?
```ts
const user = (await res.json()) as User;
```
+ Server boshqa shakl yuborsa ham kompilyator sezmaydi :: `as` faqat kompilyatorga va'da beradi. Ma'lumotni tekshirish uchun runtime validatsiya kerak.
- Shakl mos kelmasa, `as` xato tashlaydi :: `as` dan runtime'da hech qanday kod qolmaydi.
- Ortiqcha maydonlar avtomatik olib tashlanadi :: Obyekt qanday kelgan bo'lsa, shunday qoladi.
- Yetishmagan maydonlar default qiymat oladi :: `as` qiymat yaratmaydi.
> API ma'lumotini `as` bilan emas, validator bilan tekshir.

## ts-conf-003 | config | 3
Quyidagi kod qanday natija beradi?
```ts
type Point = { x: number };
const p = { x: 1, y: 2 };
const a: Point = p;
const b: Point = { x: 1, y: 2 };
```
+ `a` qabul qilinadi, `b` xato beradi :: TypeScript tuzilma bo'yicha solishtiradi, shuning uchun `p` mos. Literal to'g'ridan-to'g'ri berilganda esa ortiqcha maydon alohida tekshiriladi.
- Ikkalasi ham xato beradi :: O'zgaruvchi orqali berilganda ortiqcha maydonga ruxsat bor.
- Ikkalasi ham qabul qilinadi :: Obyekt literalida `y` ortiqcha maydon xatosini beradi.
- `a` xato beradi, `b` qabul qilinadi :: Holat aynan teskari.
> Ortiqcha maydon tekshiruvi faqat yangi literalga qo'llanadi.
