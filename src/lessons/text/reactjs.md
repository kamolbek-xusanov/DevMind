# React.js
Bu darslik React komponentlari qanday yangilanishini tushuntiradi: props, state, effect va qayta render.

## components
**Komponent** JSX qaytaradigan funksiya. Ma'lumotni **props** orqali oladi.

```jsx
function Price({ value, currency = "so'm" }) {
  return <b>{value} {currency}</b>;
}

<Price value={15000} />
```

Props faqat o'qiladi. Komponent uni o'zgartirmaydi. O'zgarish kerak bo'lsa, ota komponent yangi qiymat beradi yoki funksiya uzatadi: `<Price onEdit={openEditor} />`.

Nom katta harf bilan boshlanadi. `<price />` ni React HTML teg deb o'ylaydi, `<Price />` ni esa sizning funksiyangiz deb biladi.

**Shartli ko'rsatish.** `&&` chapdagi qiymat "yolg'on" bo'lsa, aynan shu qiymatni qaytaradi. React `false`, `null` va `undefined` ni chizmaydi, sonni esa chizadi.

```js run
const messages = [];
console.log(messages.length && 'Ro\'yxat');     // son qaytdi, u ekranga chiqadi
console.log(messages.length > 0 && 'Ro\'yxat'); // false, ekranda hech narsa yo'q
```
```out
0
false
```

**children** teg orasiga yozilgan qism. Qobiq bitta, ichi har xil bo'lganda ishlating:

```jsx
function Card({ title, children }) {
  return <div className="card"><h3>{title}</h3>{children}</div>;
}

<Card title="Profil"><Avatar /></Card>
<Card title="Sozlama"><SettingsForm /></Card>
```

! `showImage`, `showForm`, `showList` kabi ko'p belgi props qo'shmang. `children` bitta yechim beradi.
> Props pastga tushadi va o'zgarmaydi.

## state
**State** komponent eslab qoladigan qiymat. Uni `set` funksiyasi bilan yangilaysiz, shunda React qayta render qiladi.

```jsx
const [book, setBook] = useState({ title: 'JS', liked: false });

// Yangi obyekt beriladi, eskisi o'zgarmaydi
setBook({ ...book, liked: true });
```

React eski va yangi qiymatni havola bo'yicha solishtiradi. `book.liked = true` deb yozsangiz, obyekt o'sha-o'sha qoladi va ekran yangilanmaydi.

**State bitta render ichida o'zgarmaydi.** `set` chaqirilganda qiymat keyingi renderga rejalashtiriladi. Oldingi qiymatga tayansangiz, funksiya bering:

```jsx
// likes = 5 bo'lsin
setLikes(likes + 1); setLikes(likes + 1);           // ikkalasi ham 6 yozadi
setLikes((n) => n + 1); setLikes((n) => n + 1);     // 6, keyin 7
```

**State qayerda turadi?** Ikki komponentga bir qiymat kerak bo'lsa, uni eng yaqin umumiy ota komponentga ko'taring. Ota qiymatni va o'zgartirish funksiyasini props qilib beradi.

**Hisoblanadigan qiymat** uchun state ochmang:

```jsx
const [books, setBooks] = useState([]);
const unread = books.filter((b) => !b.read).length; // har renderda hisoblanadi
```

! `setLikes(6)` dan keyingi qatorda `likes` hali 5. Yangi qiymat keyingi renderda ko'rinadi.
> Eski qiymatdan yangisi chiqsa: `set((old) => ...)`.

## effects
**Effect** komponentni tashqi dunyo bilan bog'laydi: taymer, obuna, tarmoq so'rovi. U ekran chizilgandan keyin ishlaydi.

```jsx
useEffect(() => {
  const onResize = () => setWidth(window.innerWidth);
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize); // tozalash
}, []);
```

Ikkinchi parametr qachon qayta ishlashini belgilaydi:
- `[]`: komponent paydo bo'lganda bir marta.
- `[bookId]`: paydo bo'lganda va `bookId` o'zgarganda.
- berilmasa: har renderdan keyin.

Ishlab chiqish rejimidagi Strict Mode effect'ni ataylab ikki marta ishga tushiradi. U tozalash yozilganini tekshiradi.

Tozalash funksiyasi keyingi effect'dan oldin va komponent yo'qolganda chaqiriladi. Tez o'zgaradigan so'rovda u eski javobni to'xtatadi:

```jsx
useEffect(() => {
  const controller = new AbortController();
  fetch(`/api/books/${bookId}`, { signal: controller.signal })
    .then((r) => r.json())
    .then(setBook)
    .catch((e) => { if (e.name !== 'AbortError') setError(e); });
  return () => controller.abort();
}, [bookId]);
```

**useRef** renderlar orasida qiymat saqlaydi, lekin o'zgarganda ekranni yangilamaydi. DOM elementi yoki taymer id'si uchun mos: `inputRef.current.focus()`.

! Effect ichida state'ni yangilab, o'sha state'ni bog'liqlikka yozsangiz, cheksiz aylanish boshlanadi.
> Nimani ochsangiz, tozalashda yoping.

## rendering
React yangi va eski ro'yxatni solishtirganda har bir elementni **key** orqali taniydi. Key bazadagi id kabi barqaror qiymat bo'lsin.

```jsx
{books.map((book) => <BookRow key={book.id} book={book} />)}
```

Massiv indeksi tartib raqami, elementning o'zi emas. Boshiga element qo'shsangiz, hamma indeks siljiydi. React eski qatorning ichki holatini boshqa elementga berib yuboradi.

Ota komponent render bo'lsa, bolalari ham render bo'ladi. `memo` props o'zgarmagan bolani o'tkazib yuboradi. Solishtirish havola bo'yicha bo'ladi:

```js run
const a = () => 1, b = () => 1;
console.log(a === b);                    // har safar yangi funksiya
console.log({ x: 1 } === { x: 1 });      // har safar yangi obyekt
```
```out
false
false
```

Shuning uchun `memo` ga beriladigan funksiyani `useCallback`, obyektni `useMemo` bilan saqlaysiz:

```jsx
const onOpen = useCallback((id) => navigate(`/books/${id}`), [navigate]);
return <BookTable books={books} onOpen={onOpen} />;
```

**Key holatni ham tozalaydi.** Key o'zgarsa, React eski komponentni o'chirib, yangisini noldan yaratadi. Boshqa hujjat ochilganda forma bo'sh bo'lishi kerak bo'lsa, shu usul mos: `<Editor key={docId} docId={docId} />`.

! `key={Math.random()}` har renderda hamma qatorni qayta yaratadi. Inputdagi matn va fokus yo'qoladi.
> Key: barqaror va yagona.

## patterns
**Hook qoidalari.** Hook'lar komponentning eng yuqorisida, har renderda bir xil tartibda chaqiriladi. React ularni tartib raqami bo'yicha eslaydi. `if`, sikl yoki oddiy funksiya ichida chaqirish tartibni buzadi.

```jsx
function useOnline() {              // o'z hook'ingiz: use bilan boshlanadi
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}
```

**Controlled input.** Matn state'da turadi, input uni ko'rsatadi. Har bosishda state yangilanadi:

```jsx
<input value={city} onChange={(e) => setCity(e.target.value)} />
```

Uncontrolled input qiymatni DOM'da saqlaydi, uni `ref` bilan o'qiysiz.

**Context** qiymatni chuqurdagi komponentga yetkazadi. Oradagi komponentlar uni props qilib uzatmaydi. Mavzu rangi, til va joriy foydalanuvchi uchun qulay.

```jsx
const ThemeContext = createContext('light');

function App() {
  const [theme, setTheme] = useState('light');
  const value = useMemo(() => ({ theme, setTheme }), [theme]); // bir xil havola
  return <ThemeContext.Provider value={value}><Page /></ThemeContext.Provider>;
}
```

`value` ga har renderda yangi obyekt berilsa, uni o'qiydigan hamma komponent qayta render bo'ladi. `useMemo` buni to'xtatadi.

! `useState` siz `value` bersangiz va `onChange` yozmasangiz, inputga hech narsa yozib bo'lmaydi.
> Hook: yuqorida va shartsiz.
