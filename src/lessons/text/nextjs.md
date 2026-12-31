# Next.js
Bu darslik App Router asosida yozilgan: sahifalar, server va client komponentlar, ma'lumot olish va o'zgartirish.

## app-router
App Router'da papka manzilni belgilaydi, `page.tsx` esa sahifani ochadi.

```text
app/
  layout.tsx              hamma sahifaning umumiy qobig'i
  page.tsx                /
  contact/page.tsx        /contact
  books/[id]/page.tsx     /books/1, /books/abc
  docs/[...path]/page.tsx /docs/a/b/c
  (admin)/users/page.tsx  /users
```

- `[id]` bitta o'zgaruvchi qism. `[...path]` bir nechta qismni oladi.
- `(admin)` qavsli papka fayllarni guruhlaydi, manzilga qo'shilmaydi.
- `page.tsx` bo'lmagan papka ochiladigan manzil bermaydi.

```tsx
// app/books/[id]/page.tsx
export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; // Next.js 15 dan boshlab Promise
  return <h1>Kitob: {id}</h1>;
}
```

**Layout** ichidagi sahifalar almashganda qayta yaratilmaydi. Undagi ochiq menyu yoki yozilgan matn joyida qoladi. Har o'tishda yangilanadigan qobiq kerak bo'lsa, `template.tsx` ishlatiladi.

Sahifalar orasida `<Link href="/contact">` bilan o'ting. Oddiy `<a>` butun sahifani qayta yuklaydi va holatni o'chiradi.

! `app/contact.tsx` sahifa bermaydi. Fayl nomi `page.tsx` bo'lishi shart.
> Papka: manzil. `page`: sahifa. `layout`: qobiq.

## server-client
App Router'da komponent yozganingizda u **Server Component** bo'ladi. U serverda bajariladi, brauzerga tayyor natija boradi, uning kodi yuborilmaydi. Shuning uchun unda bazaga murojaat qilish mumkin.

State, hodisa (`onChange`, `onSubmit`), `useEffect` yoki `window` kerak bo'lsa, **Client Component** yozasiz. Fayl boshiga `'use client'` qo'yiladi.

```tsx
'use client';
import { useState } from 'react';

export function Accordion({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{title}</button>
      {open && children}
    </section>
  );
}
```

`'use client'` chegarani belgilaydi: shu faylga import qilingan komponentlar ham client bo'ladi. Server komponentni client komponent ichida ko'rsatish uchun uni import qilmaysiz, tashqaridan uzatasiz:

```tsx
// app/page.tsx (server)
<Accordion title="Kitoblar">
  <BookList />   {/* serverda bajariladi */}
</Accordion>
```

Serverdan client'ga o'tadigan props tarmoqdan o'tadi. Satr, son, massiv, oddiy obyekt, `Date` va Promise o'tadi. Oddiy funksiya o'tmaydi, faqat Server Action uzatiladi.

! `'use client'` ni sahifaning eng yuqorisiga qo'ysangiz, hamma kod brauzerga ketadi. Uni faqat interaktiv kichik qismga qo'ying.
> Ma'lumot serverda, interaktivlik client'da.

## data
Server Component'ni `async` qilib, ma'lumotni to'g'ridan-to'g'ri kutasiz. `useEffect` kerak emas.

```tsx
export default async function BooksPage() {
  const books = await db.book.findMany();
  return <ul>{books.map((b) => <li key={b.id}>{b.title}</li>)}</ul>;
}
```

**Yuklanish holati.** Sahifa yonidagi `loading.tsx` ma'lumot kelguncha ko'rinadi. `error.tsx` esa xatoni ushlaydi (u Client Component bo'ladi).

**Suspense** sahifani bo'laklab yuboradi. Tayyor qism darhol ko'rinadi, sekin qism keyin keladi:

```tsx
export default function Page() {
  return (
    <>
      <BookInfo />                               {/* darhol */}
      <Suspense fallback={<p>Sharhlar yuklanmoqda</p>}>
        <Reviews />                              {/* tayyor bo'lganda */}
      </Suspense>
    </>
  );
}
```

**Kesh muddati.** `revalidate` natija necha soniya yangi sanalishini aytadi:

```tsx
await fetch(url, { next: { revalidate: 300 } }); // 5 daqiqa
await fetch(url, { cache: 'no-store' });         // har safar yangi
```

Muddat o'tgach, birinchi so'rov hali eski natijani oladi va orqada yangilash boshlanadi. Keyingi so'rovlar yangisini ko'radi.

! Bir-biriga bog'liq bo'lmagan ikki so'rovni ketma-ket `await` qilsangiz, vaqt qo'shiladi. `Promise.all` ishlating.
> Server komponent: `await`. Sekin qism: `<Suspense>`.

## mutations
**Route Handler** oddiy HTTP manzil beradi. `route.ts` faylida metod nomi bilan funksiya eksport qilasiz:

```ts
// app/api/books/route.ts
export async function POST(request: Request) {
  const body = await request.json();
  const book = await db.book.create({ data: { title: body.title } });
  return Response.json(book, { status: 201 });
}
```

U mobil ilova yoki tashqi xizmatlar uchun qulay.

**Server Action** formani alohida API'siz yuboradi. Funksiya serverda bajariladi, uni client'dan chaqirasiz:

```tsx
'use server';
import { revalidatePath } from 'next/cache';

export async function deleteBook(bookId: string) {
  const user = await getCurrentUser();            // 1. kim?
  const book = await db.book.findUnique({ where: { id: bookId } });
  if (!user || book?.ownerId !== user.id) {       // 2. unikimi?
    throw new Error('Ruxsat yo\'q');
  }
  await db.book.delete({ where: { id: bookId } }); // 3. amal
  revalidatePath('/my-books');                     // 4. sahifani yangilash
}
```

Server Action ham ochiq manzil: uni istalgan odam istalgan qiymat bilan chaqira oladi. Kim ekanini sessiyadan oling, formadan emas.

`revalidatePath` shu manzilning keshini eskirgan deb belgilaydi. Teg bilan keshlangan ma'lumot uchun `revalidateTag` bor.

! Yashirin `<input name="ownerId">` himoya emas. Uni brauzerda o'zgartirish oson.
> Action ichida: kim, mumkinmi, bajar, yangila.

## production
**Rasm.** `next/image` rasmni ekranga mos hajmda, zamonaviy formatda beradi va ko'ringanda yuklaydi. `width` va `height` joyni oldindan band qiladi, sahifa sakramaydi.

```tsx
<Image src="/cover.jpg" alt="Kitob muqovasi" width={300} height={450} />
```

**Muhit o'zgaruvchilari.** `NEXT_PUBLIC_` bilan boshlanadigan qiymat build paytida brauzer kodiga yoziladi. Qolganlari faqat serverda ko'rinadi.

```bash
DATABASE_URL=...              # faqat server
NEXT_PUBLIC_MAP_ID=...        # brauzerda ham ochiq
```

**Metadata.** Sarlavha va tavsif eksport qilinadi. Manzilga qarab o'zgarsa, `generateMetadata` yoziladi:

```tsx
export async function generateMetadata({ params }) {
  const { id } = await params;
  const book = await getBook(id);
  return { title: book.title, description: book.summary };
}
```

**Statik va dinamik.** So'rovga bog'liq bo'lmagan sahifa oldindan tayyorlanadi va hammaga bir xil beriladi. `headers()`, `cookies()` yoki `searchParams` ishlatilsa, natija foydalanuvchiga bog'liq bo'ladi. Bunday sahifa har bir so'rovda serverda yaratiladi.

! Maxfiy kalitga `NEXT_PUBLIC_` qo'shmang. U tayyor JavaScript ichida hammaga ko'rinadi.
> `NEXT_PUBLIC_` = hammaga ochiq.
