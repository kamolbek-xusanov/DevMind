# TypeScript
Bu darslik JavaScript kodiga tur qo'shishni o'rgatadi. TypeScript xatoni dastur ishlashidan oldin ko'rsatadi.

## basic-types
Turni o'zgaruvchi yoki parametrdan keyin yozasiz. Ko'p joyda TypeScript uni o'zi topadi.

```ts
let title: string = 'JS';
let pages = 300;                 // number deb topildi
const tags: string[] = ['web'];
function area(w: number, h: number): number { return w * h; }
```

Turlar faqat tekshiruv uchun. Kompilyatsiyadan keyin ular o'chadi va oddiy JavaScript qoladi. Shuning uchun ish paytida tur bo'yicha tekshirib bo'lmaydi, tashqi ma'lumotni kod bilan tekshirasiz.

**Literal tur.** `let` qiymati keyin o'zgarishi mumkin, uning turi keng: `string`. `const` o'zgarmaydi, turi aynan shu qiymat bo'ladi.

```ts
let a = 'uz';    // string
const b = 'uz';  // 'uz'
```

**any, unknown, never:**
- `any` tekshiruvni o'chiradi. Xato ish paytida chiqadi.
- `unknown` "nima ekanini bilmayman" degani. Ishlatishdan oldin tekshirishga majbur qiladi.
- `never` bo'lishi mumkin bo'lmagan qiymat. Hech qachon oddiy tugamaydigan funksiya shuni qaytaradi.

```ts
function shout(input: unknown) {
  // input.toUpperCase();   // xato: avval tekshiring
  if (typeof input === 'string') return input.toUpperCase();
  return '';
}

function stop(message: string): never {
  throw new Error(message);
}
```

! `JSON.parse` `any` qaytaradi. Natijani `unknown` ga yozing va tekshiring.
> Bilmasangiz `unknown`, `any` emas.

## interfaces-types
Obyekt shaklini `interface` yoki `type` bilan yozasiz:

```ts
interface Book {
  readonly id: number;   // qayta yozib bo'lmaydi
  title: string;
  subtitle?: string;     // bo'lmasligi mumkin
}

type Status = 'draft' | 'published';   // union
type Pair = [string, number];          // tuple
```

`subtitle?` ning turi `string | undefined`. Ishlatishdan oldin borligini tekshirasiz: `book.subtitle?.length`.

`readonly` faqat kompilyator qoidasi. U JavaScript'ga o'tmaydi va ish paytida hech narsani to'smaydi. Haqiqiy himoya uchun `Object.freeze` bor.

**Farqlar:**
- `type` hamma narsaga nom beradi: union, tuple, funksiya, primitive.
- `interface` faqat obyekt shaklini yozadi va `extends` bilan kengayadi.
- Bir xil nomli `interface` lar qo'shilib ketadi. Kutubxona turini kengaytirishda bu qo'l keladi. Takroriy `type` esa xato beradi.

```ts
interface Settings { theme: string }
interface Settings { lang: string }
const s: Settings = { theme: 'dark', lang: 'uz' }; // ikkalasi shart
```

! Tasodifan mavjud interface nomini takrorlasangiz, xato chiqmaydi, turlar jim birlashadi.
> Union kerak bo'lsa `type`, obyekt uchun ikkalasi ham mos.

## narrowing
**Narrowing** keng turni tekshiruv orqali toraytirish. TypeScript shartni o'qiydi va ichkarida aniqroq turni biladi.

```ts
function size(value: string | string[] | null) {
  if (value === null) return 0;                 // null chiqib ketdi
  if (Array.isArray(value)) return value.length; // string[]
  return value.trim().length;                    // faqat string qoldi
}
```

Tekshiruvlar: `typeof`, `instanceof`, `in`, `===` va `Array.isArray`.

**Discriminated union.** Har bir turga bitta umumiy maydon berasiz, uning qiymati har birida boshqacha. Shu maydon bo'yicha TypeScript qaysi tur ekanini topadi.

```ts
type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'square'; side: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case 'circle': return Math.PI * shape.radius ** 2; // radius bor
    case 'square': return shape.side ** 2;             // side bor
    default: {
      const unknownShape: never = shape; // yangi tur qo'shilsa, xato chiqadi
      return unknownShape;
    }
  }
}
```

**O'z tekshiruvingiz (type guard).** Qaytish turiga `x is Tur` yozsangiz, chaqirgan joyda ham tur torayadi:

```ts
type Book = { title: string };
function isBook(x: unknown): x is Book {
  return typeof x === 'object' && x !== null && 'title' in x && typeof x.title === 'string';
}

const data: unknown = JSON.parse('{"title":"JS"}');
if (isBook(data)) console.log(data.title); // bu yerda data: Book
```

! TypeScript type guard ichidagi mantiqni tekshirmaydi. U doim `true` qaytarsa ham ishonadi.
> Avval tekshiring, keyin ishlating.

## generics
**Generic** turni parametr qilib oladi. Funksiya har xil tur bilan ishlaydi va kirish bilan chiqish bog'liqligini saqlaydi.

```ts
function last<T>(list: T[]): T | undefined {
  return list[list.length - 1];
}
const n = last([1, 2, 3]);      // number | undefined
const s = last(['a', 'b']);     // string | undefined
```

`any` yozsangiz, natija ham `any` bo'lib, bog'liqlik yo'qoladi.

**Cheklov.** `T` har qanday tur bo'lishi mumkin, shuning uchun uning maydonlari noma'lum. `extends` kerakli shartni qo'yadi:

```ts
function oldest<T extends { age: number }>(list: T[]): T {
  return list.reduce((a, b) => (b.age > a.age ? b : a)); // age borligi aniq
}
const person = oldest([{ name: 'Ali', age: 20 }, { name: 'Vali', age: 30 }]);
person.name; // name ham saqlanib qoldi
```

**keyof** obyekt kalitlarini union qiladi. `T[K]` shu kalitdagi qiymat turi:

```ts
function pluck<T, K extends keyof T>(list: T[], key: K): T[K][] {
  return list.map((item) => item[key]);
}
const ages = pluck([{ name: 'Ali', age: 20 }], 'age'); // number[]
// pluck([{ name: 'Ali' }], 'phone');  // xato: bunday kalit yo'q
```

! Bir marta ishlatilgan `T` ko'pincha keraksiz. Generic ikki joyni bog'lagandagina foyda beradi.
> Generic: kirgan tur chiqishda ham saqlanadi.

## utility-types
Mavjud turdan yangisini yasaydigan tayyor vositalar bor. Asosiy tur o'zgarsa, ular ham o'zgaradi.

```ts
interface Book { id: number; title: string; pages: number; secretNote: string }

type BookPatch = Partial<Book>;                  // hamma maydon ixtiyoriy
type BookCard  = Pick<Book, 'id' | 'title'>;     // faqat shu ikkitasi
type PublicBook = Omit<Book, 'secretNote'>;      // bittasidan tashqari
type ById = Record<number, Book>;                // kalit -> qiymat lug'ati
type Result = Awaited<Promise<Book>>;            // Promise ichidagi tur
```

Ko'p uchraydigan ish: yangilash funksiyasi. Mijoz istalgan maydonni yuboradi, `id` esa o'zgarmaydi.

```ts
function updateBook(id: number, patch: Partial<Omit<Book, 'id'>>) { /* ... */ }
updateBook(1, { pages: 320 });
```

**as const** qiymatni eng tor turda muzlatadi: satrlar literal bo'ladi, massiv `readonly` bo'ladi. Shunda ro'yxat bir joyda turadi, tur undan olinadi:

```ts
const langs = ['uz', 'ru', 'en'] as const;
type Lang = (typeof langs)[number];   // 'uz' | 'ru' | 'en'
const ok: Lang = 'uz';
```

`as const` bo'lmasa, `langs` turi `string[]` va `Lang` oddiy `string` bo'lib qoladi.

! `Omit` faqat turdan olib tashlaydi. Ish paytida maydon obyektda qoladi, javobga yuborishdan oldin uni o'zingiz chiqarib tashlang.
> Turni takror yozmang, mavjudidan yasang.

## config
Sozlamalar `tsconfig.json` da turadi. Yangi loyihada `strict` ni yoqing:

```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2022",
    "noUncheckedIndexedAccess": true
  }
}
```

`strict` ichidagi `strictNullChecks` `null` va `undefined` ni alohida tur qiladi. Qiymat bo'lmasligi mumkin bo'lsa, tekshirmasdan ishlatib bo'lmaydi:

```ts
const found = ['js', 'ts'].find((t) => t === 'go'); // string | undefined
// found.length;            // xato
console.log(found?.length ?? 0);
```

**`as` tekshirmaydi.** U kompilyatorga "menga ishon" deydi. API boshqa ma'lumot yuborsa, xato keyinroq, boshqa joyda chiqadi. Tashqi ma'lumotni ish paytida tekshiring:

```ts
const BookSchema = z.object({ title: z.string() });   // zod kutubxonasi
const book = BookSchema.parse(await res.json());       // mos kelmasa, xato
```

**Shakl bo'yicha moslik.** TypeScript nomga emas, shaklga qaraydi. Kerakli maydonlar bo'lsa, ortiqchasi xalaqit bermaydi. Bitta istisno bor: obyekt to'g'ridan-to'g'ri yozilgan joyda ortiqcha maydon xato sanaladi, chunki u ko'pincha imlo xatosi.

```ts
type Options = { width: number };
const big = { width: 5, color: 'red' };
const first: Options = big;                         // mumkin
// const second: Options = { width: 5, colour: 1 }; // xato: ortiqcha maydon
```

! `value!` belgisi ham tekshirmaydi, faqat `null` haqidagi xatoni yashiradi.
> `strict` yoqilgan bo'lsin, tashqi ma'lumot esa kod bilan tekshirilsin.
