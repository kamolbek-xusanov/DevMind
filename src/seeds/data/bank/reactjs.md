# React.js

@topic components | Komponent va props | JSX, props va kompozitsiya.
@topic state | State | useState, yangilash va batching.
@topic effects | Effect va ref | useEffect, tozalash, useRef.
@topic rendering | Render va unumdorlik | key, memo, reconciliation.
@topic patterns | Hook qoidalari va yondashuvlar | Custom hook, context, formalar.

## react-comp-001 | components | 1
Komponent o'z `props` qiymatini o'zgartirsa bo'ladimi?
+ Yo'q, props faqat o'qiladi :: Ma'lumot ota komponentdan pastga oqadi. O'zgartirish uchun ota callback uzatadi.
- Ha, o'zgarish otaga avtomatik qaytadi :: React'da ikki tomonlama avtomatik bog'lanish yo'q.
- Ha, faqat `useEffect` ichida :: Effect ham props'ni o'zgartirish joyi emas.
- Ha, agar props obyekt bo'lsa :: Obyektni mutatsiya qilish xatolarga olib keladi va render chaqirmaydi.
> Props pastga, hodisalar yuqoriga.

## react-comp-002 | components | 2
`count` 0 bo'lganda quyidagi JSX ekranda nima ko'rsatadi?
```jsx
{count && <Badge value={count} />}
```
+ `0` :: `&&` chap tomondagi 0 ni qaytaradi, React esa sonni chop etadi. To'g'risi `count > 0 && ...`.
- Hech narsa :: Bu `false`, `null` yoki `undefined` da bo'lardi, 0 esa ko'rinadi.
- `Badge` komponenti :: 0 falsy, o'ng tomon hisoblanmaydi.
- `false` :: React mantiqiy qiymatlarni umuman chiqarmaydi.
> JSX'da `&&` chap tomoni mantiqiy qiymat bo'lsin.

## react-comp-003 | components | 1
JSX'da komponent nomi nega katta harf bilan boshlanadi?
+ React kichik harflisini HTML teg deb qabul qiladi :: `<card />` satr nomli elementga, `<Card />` esa komponentga aylanadi.
- JavaScript funksiya nomida kichik harfni taqiqlaydi :: Til bunday cheklov qo'ymaydi.
- Katta harfli komponentlar tezroq render bo'ladi :: Tezlik nomga bog'liq emas.
- CSS klasslari faqat katta harfda ishlaydi :: CSS bu qoidaga aloqador emas.
> Komponent: `Card`, HTML teg: `div`.

## react-comp-004 | components | 2
Tuzilmasi bir xil, ichi har xil oynalar (modal) uchun eng sodda yechim qaysi?
+ `children` orqali ichki qismni uzatish :: `<Modal>...</Modal>` tuzilmani saqlaydi, mazmunni esa ishlatgan joy beradi.
- Har mazmun uchun modal kodini nusxalash :: Bir joydagi tuzatishni hamma nusxada takrorlash kerak bo'ladi.
- Mazmunni global o'zgaruvchida saqlash :: React uning o'zgarishini sezmaydi.
- `Modal` klassidan meros olish :: React'da meros emas, kompozitsiya tavsiya qilinadi.
> Merosdan ko'ra kompozitsiya.

## react-state-001 | state | 1
State to'g'ridan-to'g'ri `user.name = 'Ali'` qilib o'zgartirilsa nima bo'ladi?
+ React o'zgarishni sezmaydi :: Qayta render ham bo'lmaydi. Yangi obyekt berish kerak: `setUser({ ...user, name: 'Ali' })`.
- Komponent darhol qayta render bo'ladi :: Renderni faqat setter chaqiruvi boshlaydi.
- React xato tashlab, ilovani to'xtatadi :: Mutatsiya odatda xabarsiz o'tadi, shuning uchun topish qiyin.
- O'zgarish keyingi sahifada saqlanadi :: State sahifalar orasida o'zi saqlanmaydi.
> State'ni mutatsiya qilma, yangi qiymat ber.

## react-state-002 | state | 2
`count` 0. Tugma bir marta bosilgandan keyin `count` nechaga teng?
```jsx
function onClick() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
}
```
+ 1 :: Uchala chaqiruv ham shu renderdagi `count` (0) ni ishlatadi va 1 ni yozadi.
- 3 :: Buning uchun `setCount((c) => c + 1)` yozish kerak.
- 0 :: Yangilash bekor bo'lmaydi, keyingi renderda qo'llanadi.
- 2 :: Bunday oraliq natija hosil bo'lmaydi.
> Oldingi qiymatga bog'liq bo'lsa, funksiya shaklini ishlat.

## react-state-003 | state | 2
Ikki qo'shni komponent bitta qiymatni birga ishlatishi kerak. State qayerda turadi?
+ Ularning eng yaqin umumiy otasida :: State yuqoriga ko'tariladi va props orqali ikkalasiga uzatiladi.
- Har birida alohida nusxada :: Nusxalar bir-biridan farqlanib qoladi.
- Faqat birinchisida, ikkinchisi undan o'qiydi :: Qo'shni komponentning state'ini to'g'ridan-to'g'ri o'qib bo'lmaydi.
- DOM elementining `data` atributida :: React DOM atributini kuzatmaydi.
> Umumiy state = umumiy ota.

## react-state-004 | state | 3
Quyidagi holatda qaysi state ortiqcha?
```jsx
const [items, setItems] = useState([]);
const [total, setTotal] = useState(0);
```
`total` har doim `items` narxlari yig'indisi.
+ `total`, uni render paytida hisoblash mumkin :: Hosila qiymat alohida saqlansa, ikkisi mos kelmay qolishi mumkin.
- `items`, uni `total` dan tiklash mumkin :: Yig'indidan ro'yxatni tiklab bo'lmaydi.
- Ikkalasi ham, ularni `useRef` ga o'tkazish kerak :: `ref` o'zgarishi ekranni yangilamaydi.
- Hech biri, har qiymatga alohida state kerak :: Hisoblab olinadigan qiymatga state kerak emas.
> Hisoblab olsa bo'ladigan narsani state qilma.

## react-eff-001 | effects | 1
`useEffect(fn, [])` da `fn` qachon ishlaydi?
+ Komponent ekranga chiqqandan keyin bir marta :: Bo'sh massiv effect hech bir qiymatga bog'liq emasligini bildiradi. Development'dagi StrictMode uni qo'shimcha tekshiradi.
- Har bir renderdan keyin :: Bu massiv umuman berilmaganda bo'ladi.
- Komponent render bo'lishidan oldin :: Effect render natijasi qo'llangandan keyin ishlaydi.
- Faqat komponent o'chirilganda :: O'chirishda effect qaytargan tozalash funksiyasi ishlaydi.
> Massiv yo'q: har render. `[]`: bir marta. `[a]`: `a` o'zgarganda.

## react-eff-002 | effects | 2
Quyidagi effect'da nima yetishmaydi?
```jsx
useEffect(() => {
  const id = setInterval(tick, 1000);
}, []);
```
+ Taymerni to'xtatadigan tozalash funksiyasi :: Yozuvi: `return () => clearInterval(id)`. Komponent o'chgandan keyin ham taymer ishlayveradi va xotira sizadi.
- `id` ni `useState` ga yozish :: Taymer raqami ekranda ko'rsatilmaydi, state shart emas.
- `async` kalit so'zi :: Effect funksiyasi Promise qaytarmasligi kerak.
- `setInterval` oldida `await` :: Taymer Promise qaytarmaydi.
> Obuna yoki taymer ochsang, `return` da yop.

## react-eff-003 | effects | 2
`useRef` qiymati o'zgarganda nima bo'ladi?
+ Komponent qayta render bo'lmaydi :: `ref.current` renderlar orasida saqlanadi, lekin React uning o'zgarishini kuzatmaydi.
- Komponent darhol qayta render bo'ladi :: Bu `useState` setter'iga xos.
- Qiymat keyingi renderda yo'qoladi :: Bu oddiy lokal o'zgaruvchiga xos.
- Hamma bola komponentlar yangilanadi :: `ref` render jarayonini boshlamaydi.
> Ekranda ko'rinsa `state`, ko'rinmasa `ref`.

## react-eff-004 | effects | 3
`userId` tez almashganda eski so'rov javobi yangisining ustiga yozilib qolyapti. Effect'dagi to'g'ri yechim qaysi?
+ Tozalash funksiyasida eski so'rovni bekor qilish :: `AbortController` yoki `ignore` bayrog'i kechikkan javobni state'ga yozdirmaydi.
- So'rovdan oldin `setTimeout` bilan kutish :: Kechiktirish javoblar tartibini kafolatlamaydi.
- Bog'liqliklar massividan `userId` ni olib tashlash :: Unda yangi foydalanuvchi umuman yuklanmaydi.
- `useEffect` ni ikki marta yozish :: So'rovlar ko'payadi, poyga saqlanib qoladi.
> Effect ichidagi so'rovda eski javobni bekor qil.

## react-ren-001 | rendering | 1
Ro'yxatda `key` nima uchun kerak?
+ React har elementni renderlar orasida tanib olishi uchun :: Barqaror `key` element qo'shilganda yoki siljiganda state to'g'ri joyda qolishini ta'minlaydi.
- Elementga CSS orqali murojaat qilish uchun :: `key` DOM'ga chiqmaydi.
- Elementlarni alifbo bo'yicha tartiblash uchun :: Tartib massivdan olinadi.
- Komponent ichida `props.key` ni o'qish uchun :: `key` props sifatida uzatilmaydi.
> `key` = ma'lumotdagi barqaror `id`.

## react-ren-002 | rendering | 2
Ro'yxat boshiga element qo'shilganda inputlardagi matn boshqa qatorga siljib qolyapti. Sabab nima?
+ `key` sifatida massiv indeksi ishlatilgan :: Yangi elementdan keyin indekslar siljiydi va React eski state'ni boshqa ma'lumotga bog'laydi.
- Inputlarda `className` berilmagan :: Klass state bog'lanishiga ta'sir qilmaydi.
- Ro'yxat `map` bilan chizilgan :: `map` odatiy va to'g'ri usul.
- Komponent `useState` ishlatgan :: State o'zi to'g'ri ishlaydi, uni noto'g'ri `key` chalg'itadi.
> O'zgaradigan ro'yxatda indeksni `key` qilma.

## react-ren-003 | rendering | 3
`memo(Child)` bo'lsa ham `Child` har safar render bo'lyapti. Sabab nima?
```jsx
<Child onSelect={() => select(id)} />
```
+ Har renderda yangi funksiya yaratilib, props o'zgargan hisoblanadi :: `memo` props'ni havola bo'yicha solishtiradi. `useCallback` havolani barqaror qiladi.
- `memo` faqat klass komponentlar bilan ishlaydi :: U funksiya komponentlari uchun yaratilgan.
- `onSelect` nomli props'ni `memo` e'tiborga olmaydi :: Hamma props solishtiriladi.
- `memo` faqat props umuman bo'lmaganda ishlaydi :: Props bor bo'lsa, u o'zgarmasa render o'tkazib yuboriladi.
> `memo` ishlashi uchun props havolalari barqaror bo'lsin.

## react-ren-004 | rendering | 3
`userId` o'zgarganda `Chat` ning hamma ichki state'i boshlang'ich holatga qaytishi kerak. Eng toza usul qaysi?
```jsx
<Chat userId={userId} />
```
+ `<Chat key={userId} userId={userId} />` :: `key` o'zgarsa, React eski komponentni o'chirib, yangi state bilan boshqasini yaratadi.
- `<Chat ref={userId} userId={userId} />` :: `ref` elementga havola beradi, state'ni tozalamaydi.
- `<Chat memo={userId} userId={userId} />` :: Bunday maxsus props yo'q.
- `<Chat state={userId} userId={userId} />` :: Bu oddiy props, ichki state o'zgarmaydi.
> `key` ni almashtirish state'ni nolga qaytaradi.

## react-pat-001 | patterns | 1
Hook'ni qayerda chaqirish mumkin?
+ Komponentning yuqori darajasida :: Custom hook'ning yuqori darajasi ham mumkin. React hook'larni chaqirilish tartibi bo'yicha taniydi, tartib har renderda bir xil bo'lishi kerak.
- Istalgan `if` bloki ichida :: Shart o'zgarsa, tartib buziladi.
- Istalgan sikl ichida :: Aylanishlar soni o'zgarsa, tartib buziladi.
- Istalgan oddiy yordamchi funksiyada :: Oddiy funksiya komponentga bog'lanmagan.
> Hook: yuqori darajada, har renderda bir xil tartibda.

## react-pat-002 | patterns | 2
Controlled input nima?
+ Qiymati React state'idan keladigan input :: U `onChange` bilan yangilanadi. State yagona manba bo'ladi, tekshiruv va tozalash oson.
- Qiymatini DOM o'zi saqlaydigan input :: Bu uncontrolled input, u `ref` orqali o'qiladi.
- Foydalanuvchi o'zgartira olmaydigan input :: Bu `readOnly` yoki `disabled`.
- Faqat server tekshirgandan keyin yoziladigan input :: Bu atama server bilan bog'liq emas.
> `value` + `onChange` = controlled.

## react-pat-003 | patterns | 2
Context qaysi muammoni hal qiladi?
+ Props'ni ko'p qatlamdan o'tkazishni :: Mavzu yoki joriy foydalanuvchi kabi ma'lumot chuqurdagi komponentga to'g'ridan-to'g'ri yetadi.
- Komponentlarni serverda render qilishni :: Bu framework yoki server API vazifasi.
- Tarmoq so'rovlarini avtomatik keshlashni :: Context faqat qiymat uzatadi.
- Sahifalar orasida URL bilan o'tishni :: Bu router vazifasi.
> Context prop drilling'ni kamaytiradi.

## react-pat-004 | patterns | 3
Context qiymati quyidagicha berilgan. Qanday muammo bor?
```jsx
<AuthContext.Provider value={{ user, logout }}>
```
+ Iste'molchilar ortiqcha qayta render bo'ladi :: Bu Provider har render bo'lganda yuz beradi. Har safar yangi obyekt yaratiladi. React Compiler bo'lmasa, qiymatni `useMemo` bilan barqaror qilish kerak.
- Context'ga obyekt berib bo'lmaydi, faqat satr mumkin :: Har qanday qiymat berish mumkin.
- `logout` funksiyasi context orqali yo'qoladi :: Funksiyalar ham odatdagidek uzatiladi.
- Iste'molchilar yangi qiymatni hech qachon olmaydi :: Ular aksincha, juda tez-tez yangilanadi.
> Context qiymatining havolasi barqaror bo'lsin.
