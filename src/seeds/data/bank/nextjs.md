# Next.js

@topic app-router | App Router | Papkalar, layout, dinamik marshrut.
@topic server-client | Server va Client Components | 'use client' va chegaralar.
@topic data | Ma'lumot olish va keshlash | fetch, revalidate, Suspense.
@topic mutations | Server Actions va Route Handlers | Formalar va API.
@topic production | Optimallashtirish va deploy | Rasm, metadata, env.

## next-app-001 | app-router | 1
App Router'da `/about` sahifasi qaysi faylda yoziladi?
+ `app/about/page.tsx` :: Papka nomi URL qismini, `page` fayli esa sahifani beradi.
- `app/about.tsx` :: App Router'da papkasiz fayl marshrut yaratmaydi.
- `app/about/index.tsx` :: `index` nomi Pages Router'da ishlatiladi.
- `app/about/layout.tsx` :: `layout` o'ram beradi, `page` siz sahifa ochilmaydi.
> Marshrut = papka + `page.tsx`.

## next-app-002 | app-router | 1
`app/blog/[slug]/page.tsx` nima qiladi?
+ `/blog/` dan keyingi har qanday bitta qism uchun sahifa beradi :: `[slug]` dinamik segment, qiymati `params` orqali olinadi.
- Faqat `/blog/slug` manzili uchun sahifa beradi :: Kvadrat qavs aniq matnni emas, o'zgaruvchini bildiradi.
- `/blog/a/b/c` kabi ko'p qismli manzilni ushlaydi :: Buning uchun `[...slug]` kerak.
- Sahifani menyudan yashiradi :: Bu nom ko'rinishga ta'sir qilmaydi.
> `[x]` bitta qism, `[...x]` bir nechta qism.

## next-app-003 | app-router | 2
Bir `layout` ostidagi ikki sahifa orasida `<Link>` bilan o'tilganda `layout` bilan nima bo'ladi?
+ U saqlanadi va state'i yo'qolmaydi :: Faqat o'zgargan `page` qismi yangilanadi. Qayta yaratish kerak bo'lsa `template.tsx` ishlatiladi.
- U o'chirilib, qaytadan yaratiladi :: Bu `template.tsx` xatti-harakati.
- Butun brauzer sahifasi qayta yuklanadi :: `<Link>` mijoz tomonida o'tadi.
- U faqat birinchi sahifada ko'rinadi :: `layout` ostidagi hamma sahifani o'raydi.
> `layout` saqlanadi, `template` yangilanadi.

## next-app-004 | app-router | 2
`app/(shop)/cart/page.tsx` faylining manzili qanday?
+ `/cart` :: Qavsdagi papka route group. U fayllarni guruhlaydi, URL'ga tushmaydi.
- `/shop/cart` :: Buning uchun papka nomi qavssiz `shop` bo'lishi kerak.
- `/(shop)/cart` :: Qavslar URL'da ko'rinmaydi.
- `/shop` :: Sahifa `cart` papkasida turibdi.
> `(guruh)` faqat tartib uchun.

## next-sc-001 | server-client | 1
App Router'da komponentlar standart holatda qanday bo'ladi?
+ Server Component :: Ular serverda bajariladi va kodi brauzerga yuborilmaydi.
- Client Component :: Buning uchun fayl boshida `'use client'` kerak.
- Ikkalasi birdan, brauzer tanlaydi :: Chegarani sen kodda belgilaysan.
- Statik HTML fayl, React'siz :: Ular React komponentlari bo'lib qoladi.
> Standart: server. Interaktivlik kerak bo'lsa: `'use client'`.

## next-sc-002 | server-client | 2
Qaysi komponentga `'use client'` shart?
+ `useState` va `onClick` ishlatadigan komponentga :: State va hodisalar brauzerda ishlaydi.
- Bazadan ma'lumot o'qiydigan komponentga :: Bu Server Component'ning kuchli tomoni.
- Faqat matn va rasm chiqaradigan komponentga :: U serverda render bo'lsa, brauzerga ortiqcha kod bormaydi.
- `async` qilib yozilgan komponentga :: `async` komponentlar aynan serverda ishlaydi.
> Hook va hodisa = client.

## next-sc-003 | server-client | 3
Client Component ichida Server Component ko'rsatishning to'g'ri usuli qaysi?
+ Uni `children` props'i orqali uzatish :: Server qismi avval serverda render bo'ladi, client komponent esa tayyor natijani joylashtiradi.
- Uni client faylga `import` qilish :: Import qilingan modul client paketiga o'tadi va server imkoniyatlarini yo'qotadi.
- Uni `useEffect` ichida chaqirish :: Server komponentni brauzerda chaqirib bo'lmaydi.
- Uning fayliga ham `'use client'` yozish :: Unda u server komponent bo'lmay qoladi.
> Server qismni client ichiga `children` bilan ber.

## next-sc-004 | server-client | 3
Server Component'dan Client Component'ga qaysi props'ni uzatib bo'lmaydi?
+ Oddiy hodisa funksiyasini :: Props serializatsiya qilinadi, oddiy funksiya esa tarmoqdan o'tmaydi. Server Action bundan mustasno.
- Oddiy obyekt va massivni :: Ular serializatsiya qilinadi.
- Satr va sonni :: Primitive qiymatlar muammosiz o'tadi.
- `Date` qiymatini :: React uni ham serializatsiya qila oladi.
> Chegaradan faqat serializatsiya bo'ladigan qiymat o'tadi.

## next-data-001 | data | 1
Server Component'da ma'lumot qanday olinadi?
+ Komponentni `async` qilib, ichida `await` ishlatib :: Qo'shimcha hook yoki API marshruti shart emas.
- `useEffect` ichida `fetch` chaqirib :: Hook'lar Server Component'da ishlamaydi.
- `getServerSideProps` eksport qilib :: Bu Pages Router usuli.
- `useState` ga boshlang'ich qiymat berib :: State faqat client komponentda bor.
> Server Component'da to'g'ridan-to'g'ri `await`.

## next-data-002 | data | 2
Papkadagi `loading.tsx` nima qiladi?
+ Sahifa ma'lumoti tayyor bo'lguncha ko'rsatiladi :: Next.js `page` ni Suspense bilan o'raydi va shu faylni fallback qiladi.
- Sahifa xato berganda ko'rsatiladi :: Bu `error.tsx` vazifasi.
- Sahifa topilmaganda ko'rsatiladi :: Bu `not-found.tsx` vazifasi.
- Faqat rasm yuklanayotganda ko'rsatiladi :: U butun segmentga tegishli.
> `loading`, `error`, `not-found`: har holatga o'z fayli.

## next-data-003 | data | 2
`fetch(url, { next: { revalidate: 60 } })` nimani bildiradi?
+ Natija 60 soniyadan keyin eskiradi :: Shu muddatgacha u keshdan beriladi. Muddat o'tgach kelgan so'rov eski natijani oladi, yangisi esa fonda tayyorlanadi.
- So'rov har 60 soniyada o'zi yuboriladi :: Yangilanish foydalanuvchi so'rovi kelganda boshlanadi.
- So'rov 60 soniyadan keyin taymaut bo'ladi :: Taymaut uchun `signal` ishlatiladi.
- Natija 60 soniya davomida ko'rsatilmaydi :: Aksincha, u darhol keshdan beriladi.
> `revalidate` = kesh muddati, taymer emas.

## next-data-004 | data | 3
Sahifada bitta sekin va bitta tez ma'lumot bor. Tez qismini darhol ko'rsatish uchun nima qilinadi?
+ Sekin qism `<Suspense>` bilan o'raladi :: Server tez qismni yuboradi, sekinini esa tayyor bo'lgach oqim bilan qo'shadi.
- Ikkalasi sahifada ketma-ket `await` qilinadi :: Sahifa ikkalasi tugaguncha kutadi.
- Ikkalasi `Promise.all` bilan kutiladi :: Umumiy vaqt sekinining vaqtiga teng bo'ladi.
- Sahifaga `'use client'` yoziladi :: Bu o'zi ma'lumotni bo'lib yubormaydi.
> Sekin qismni `Suspense` ga ajrat.

## next-mut-001 | mutations | 1
`app/api/users/route.ts` da GET so'rovga javob berish uchun nima eksport qilinadi?
+ `GET` nomli funksiya :: Route Handler'da har HTTP metodga shu nomdagi eksport mos keladi.
- `default` funksiya :: Bu Pages Router'dagi API marshrut usuli.
- `handler` nomli funksiya :: Next.js bu nomni qidirmaydi.
- `getUsers` nomli funksiya :: Nom HTTP metodi bilan bir xil bo'lishi kerak.
> Route Handler: `export async function GET()`.

## next-mut-002 | mutations | 2
Server Action nima?
+ Client'dan chaqiriladigan, lekin serverda bajariladigan funksiya :: U `'use server'` bilan belgilanadi va formaning `action` iga berilishi mumkin.
- Faqat build paytida bir marta ishlaydigan skript :: U foydalanuvchi amali paytida ishlaydi.
- Brauzerda ishlab, serverga log yozadigan hook :: U hook emas va brauzerda bajarilmaydi.
- Sahifani boshqa serverga ko'chiradigan buyruq :: Bunday vazifasi yo'q.
> `'use server'` = serverda bajariladigan funksiya.

## next-mut-003 | mutations | 3
Server Action'da `userId` formadan kelyapti va shu id bo'yicha profil o'chirilyapti. Asosiy xato nima?
+ Action ichida kirish va huquq tekshirilmagan :: Server Action ochiq HTTP endpoint kabi chaqirilishi mumkin. Foydalanuvchi sessiyadan olinishi kerak.
- Action `async` qilib yozilgan :: Server Action aynan `async` bo'lishi kerak.
- O'chirish uchun faqat Route Handler ishlatish mumkin :: Action ham ma'lumotni o'zgartira oladi.
- Formada yashirin maydon ishlatib bo'lmaydi :: Mumkin, faqat unga ishonib bo'lmaydi.
> Har bir Server Action'da huquqni qayta tekshir.

## next-mut-004 | mutations | 2
Server Action yangi yozuv qo'shdi, lekin ro'yxat sahifasi eski holatda. Nima chaqirilishi kerak?
+ `revalidatePath('/items')` :: U yo'lning keshini eskirgan deb belgilaydi va yangi ma'lumot olinadi.
- `window.location.reload()` :: Serverda `window` mavjud emas.
- `useState` setter'i :: Server Action ichida hook ishlamaydi.
- `notFound()` :: U 404 sahifasini ko'rsatadi.
> Yozgandan keyin keshni yangila: `revalidatePath` yoki `revalidateTag`.

## next-prod-001 | production | 1
`next/image` oddiy `<img>` dan nimasi bilan foydali?
+ Rasm hajmini va yuklanishini optimallaydi :: Rasm kerakli o'lchamda va kechiktirib yuklanadi. U zamonaviy format tanlaydi va joyni oldindan band qilib, sahifa sakrashini kamaytiradi.
- Rasmni avtomatik chizib yaratadi :: U mavjud rasmni optimallashtiradi.
- Rasmni parol bilan himoyalaydi :: Himoya uning vazifasi emas.
- Rasmni faqat serverda ko'rsatadi :: Rasm brauzerda ko'rinadi.
> Rasm uchun `next/image` va aniq o'lcham.

## next-prod-002 | production | 2
Qaysi muhit o'zgaruvchisi brauzer kodiga tushadi?
+ `NEXT_PUBLIC_API_URL` :: `NEXT_PUBLIC_` prefiksli qiymat build paytida client paketiga yoziladi va hammaga ko'rinadi.
- `DATABASE_URL` :: Prefikssiz qiymat faqat serverda mavjud.
- `PUBLIC_API_URL` :: Bu prefiksni Next.js maxsus deb bilmaydi.
- `API_SECRET_PUBLIC` :: So'z oxirida tursa, prefiks hisoblanmaydi.
> `NEXT_PUBLIC_` ga hech qachon maxfiy kalit yozma.

## next-prod-003 | production | 2
App Router'da sahifa sarlavhasi va tavsifi qanday beriladi?
+ `page` yoki `layout` dan `metadata` eksport qilib :: Dinamik qiymat uchun `generateMetadata` funksiyasi bor.
- Client komponentda `document.title` ni o'zgartirib :: Qidiruv tizimi va ijtimoiy tarmoq oldindan HTML'dagi qiymatni o'qiydi.
- `package.json` dagi `description` orqali :: U sahifa HTML'iga tushmaydi.
- `loading.tsx` ichida `<title>` yozib :: Bu fayl faqat kutish holati uchun.
> SEO ma'lumoti = `metadata` eksporti.

## next-prod-004 | production | 3
Sahifada `cookies()` o'qilsa, uning render usuliga nima bo'ladi?
+ Har so'rovda dinamik render qilinadi :: Cookie faqat so'rov paytida ma'lum, natijani oldindan tayyorlab bo'lmaydi.
- Build paytida bir marta statik yaratiladi :: Build paytida foydalanuvchi cookie'si yo'q.
- To'liq brauzerda render qilinadi :: `cookies()` server funksiyasi.
- Render xato bilan to'xtaydi :: Bu qo'llab-quvvatlanadigan odatiy holat.
> So'rovga bog'liq ma'lumot = dinamik render.
