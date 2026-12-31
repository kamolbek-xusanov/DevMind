# Algorithms & Data Structures
Bu darslik ma'lumot tuzilmalarini tanlash va kod tezligini baholashni o'rgatadi. Hamma misol JavaScript'da.

## big-o
**Big O** ma'lumot ko'payganda ish qancha ko'payishini aytadi. U soniyani emas, o'sish tezligini ko'rsatadi.

- **O(1)**: hajm muhim emas. `arr[5]`.
- **O(log n)**: har qadamda yarmi tashlanadi.
- **O(n)**: hammasini bir marta ko'rish.
- **O(n log n)**: yaxshi saralash.
- **O(n^2)**: har bir element uchun yana hammasini ko'rish.

```js run
const steps = (n) => {
  let half = 0;
  for (let i = 1; i < n; i *= 2) half++;       // har safar ikki baravar: O(log n)
  let pairs = 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) pairs++;   // juftliklar: O(n^2)
  return { n, half, pairs };
};
console.log(steps(16));
console.log(steps(1024));
```
```out
{ n: 16, half: 4, pairs: 120 }
{ n: 1024, half: 10, pairs: 523776 }
```

**Qoidalar.** Doimiy ko'paytuvchi tashlanadi: O(2n) = O(n). Eng tez o'sadigan qism qoladi: O(n^2 + n) = O(n^2). Ketma-ket sikllar qo'shiladi, ichma-ich sikllar ko'paytiriladi.

**Amortized vaqt** ko'p amalning o'rtachasi. Massivda joy tugasa, u kattaroq joyga ko'chiriladi. Bu bitta amal qimmat, lekin kam bo'ladi. Har bir qo'shishga bo'lib chiqsangiz, o'rtacha narx doimiy qoladi.

! Sikl ichidagi `includes`, `indexOf` va `slice` ham sikl. Ular yashirin O(n^2) beradi.
> Hajm 10 barobar oshsa, ish necha barobar oshadi?

## linear
**Massiv** elementlarni indeks bilan saqlaydi. O'qish va oxiriga qo'shish O(1). Boshidan olish yoki qo'shish qolganlarini suradi, bu O(n).

**Stack**: oxirgi qo'yilgan birinchi olinadi (LIFO). Brauzerdagi "orqaga" tugmasi va qavslarni tekshirish shu tartibda ishlaydi.

**Queue**: birinchi kelgan birinchi ketadi (FIFO). Chop etish navbati shunga misol.

```js run
function balanced(text) {
  const pairs = { ')': '(', ']': '[' };
  const stack = [];
  for (const ch of text) {
    if ('(['.includes(ch)) stack.push(ch);              // ochildi
    else if (pairs[ch] && stack.pop() !== pairs[ch]) return false; // oxirgisi mosmi?
  }
  return stack.length === 0;
}
console.log(balanced('(a[1])'), balanced('(a[1)]'));
```
```out
true false
```

**Linked list** da har tugun keyingisiga ishora qiladi. Boshiga qo'shish O(1). Kerakli o'ringa borish uchun esa boshidan bittalab yurasiz.

**Ikki ko'rsatkich** usuli. Bittasi bir qadam, ikkinchisi ikki qadam yuradi. Tezi oxiriga yetganda sekini o'rtada bo'ladi:

```js run
let list = null;
for (const v of [5, 4, 3, 2, 1]) list = { v, next: list }; // 1 > 2 > 3 > 4 > 5
let slow = list, fast = list;
while (fast && fast.next) { slow = slow.next; fast = fast.next.next; }
console.log('o\'rtasi:', slow.v);
```
```out
o'rtasi: 3
```

Ro'yxatda halqa bo'lsa, tezi oxirga yetmaydi, aylanib kelib sekinini quvib yetadi. Shu orqali halqa topiladi, qo'shimcha xotira kerak bo'lmaydi.

! Katta navbatni `shift()` bilan bo'shatish sekin. Boshlanish indeksini alohida saqlang.
> Stack: oxirgi kelgan oldin. Queue: birinchi kelgan oldin.

## hashing
**Hash jadval** kalitdan raqam hisoblab, qiymatni shu joyga qo'yadi. Qidirish o'rtacha O(1). Ko'p kalit bitta joyga tushsa (collision), u ro'yxatni ko'rib chiqadi va eng yomon holatda hammasini tekshiradi.

JavaScript'da ikki asosiy vosita:
- **Set**: takrorsiz qiymatlar to'plami.
- **Map**: kalit va qiymat. Kalit obyekt ham bo'la oladi, soni `size` da, tartibi qo'shilgandek.

```js run
const words = ['non', 'choy', 'non', 'suv', 'non'];
const count = new Map();
for (const w of words) count.set(w, (count.get(w) ?? 0) + 1);
console.log(count);
console.log([...new Set(words)]); // takrorsiz
```
```out
Map(3) { 'non' => 3, 'choy' => 1, 'suv' => 1 }
[ 'non', 'choy', 'suv' ]
```

**Ko'rganini eslab qolish.** Ichma-ich sikl o'rniga oldin ko'rilgan qiymatlarni saqlaysiz. Har yangi elementda "menga keragi oldin bo'lganmi?" deb so'raysiz. Masalan, ayirmasi `k` bo'lgan juftlik:

```js run
function pairWithDiff(nums, k) {
  const seen = new Set();
  for (const n of nums) {
    if (seen.has(n - k)) return [n - k, n];
    if (seen.has(n + k)) return [n, n + k];
    seen.add(n);
  }
  return null;
}
console.log(pairWithDiff([8, 1, 14, 5], 3));
```
```out
[ 5, 8 ]
```

Bitta o'tish yetadi: O(n) vaqt, O(n) xotira.

! Oddiy obyekt kalitni satrga aylantiradi: `obj[1]` va `obj['1']` bitta kalit. `Map` ularni ajratadi.
> "Oldin uchraganmi?" degan savolga `Set` javob beradi.

## trees-graphs
**Binary search tree (BST)** har tugunda qoida saqlaydi: chapdagilar kichik, o'ngdagilar katta. Qidirishda har qadamda bir tomon tashlanadi.

```text
        8
      /   \
     3     10
    / \      \
   1   6      14
```

Muvozanatli daraxtda balandlik log n bo'ladi va qidiruv tez ishlaydi. Tartiblangan qiymatlarni ketma-ket qo'shsangiz, har biri bir tomonga osiladi. Daraxt zanjirga aylanadi va foyda yo'qoladi. AVL va Red-Black daraxtlar o'zini muvozanatlab turadi.

**Graf** tugunlar va ular orasidagi yo'llar. Aylanib chiqishning ikki usuli bor:
- **BFS** queue bilan, qavat-qavat yuradi. Og'irliksiz grafda birinchi yetib kelgan yo'l eng qisqasi.
- **DFS** stack yoki rekursiya bilan, bir yo'lni oxirigacha boradi.

```js run
const roads = {
  Buxoro: ['Navoiy', 'Qarshi'],
  Navoiy: ['Samarqand'],
  Qarshi: ['Samarqand'],
  Samarqand: ['Toshkent'],
  Toshkent: [],
};
function bfs(start, goal) {
  const queue = [[start]];
  const seen = new Set([start]);
  for (const path of queue) {           // queue o'sib boradi
    const city = path.at(-1);
    if (city === goal) return path;
    for (const next of roads[city]) {
      if (!seen.has(next)) { seen.add(next); queue.push([...path, next]); }
    }
  }
  return null;
}
console.log(bfs('Buxoro', 'Toshkent').join(' > '));
```
```out
Buxoro > Navoiy > Samarqand > Toshkent
```

Yo'llarda har xil masofa bo'lsa, **Dijkstra** algoritmi kerak.

**Heap** eng kichik (yoki eng katta) elementni doim tepada ushlaydi. Tepani ko'rish O(1), qo'shish va olish O(log n). Eng katta k ta qiymat kerak bo'lsa, k o'rinli min-heap yetadi. Yangi son tepadagidan katta bo'lsa, tepadagini almashtiradi. Hamma sonni saqlash shart emas.

! Grafda `seen` to'plami bo'lmasa, halqada cheksiz aylanasiz.
> Eng qisqa qadamlar: BFS. Eng katta k ta: heap.

## algorithms
**Binary search** o'rtaga qaraydi va keraksiz yarmini tashlaydi. Buning uchun ma'lumot saralangan bo'lishi shart, aks holda qaysi yarmini tashlashni bilib bo'lmaydi.

```js run
function find(sorted, target) {
  let left = 0, right = sorted.length - 1, steps = 0;
  while (left <= right) {
    steps++;
    const mid = Math.floor((left + right) / 2);
    if (sorted[mid] === target) return { index: mid, steps };
    if (sorted[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return { index: -1, steps };
}
const even = Array.from({ length: 1000 }, (_, i) => i * 2);
console.log(find(even, 1500));
```
```out
{ index: 750, steps: 9 }
```

**Saralash.** Merge sort doim O(n log n), qo'shimcha xotira oladi. Quick sort bitta elementni (**pivot**) tanlab, qolganini ikkiga bo'ladi. Bo'laklar teng bo'lsa O(n log n). Pivot har safar eng kichik yoki eng katta chiqsa, bo'linish bo'lmaydi va vaqt kvadratga o'sadi. Tasodifiy pivot bu ehtimolni kamaytiradi.

**Dynamic programming.** Rekursiya bitta savolni ko'p marta yechsa, javobni eslab qolasiz (**memoizatsiya**). Zinaga 1 yoki 2 qadamdan chiqish usullari:

```js run
let calls = 0;
function ways(n, memo = {}) {
  if (n <= 1) return 1;
  if (memo[n]) return memo[n];   // tayyor javob
  calls++;
  return (memo[n] = ways(n - 1, memo) + ways(n - 2, memo));
}
console.log(ways(40), 'hisoblashlar:', calls);
```
```out
165580141 hisoblashlar: 39
```

Eslab qolinmasa, shu ish yuz millionlab chaqiruv talab qiladi.

**Sliding window.** Yonma-yon elementlar ustida oyna suriladi. Har safar noldan hisoblamaysiz: yangi kirgan element qo'shiladi, chiqib ketgani ayriladi.

```js run
function smallestSum(days, k) {       // ketma-ket k kundagi eng kam xarajat
  let sum = days.slice(0, k).reduce((a, b) => a + b, 0);
  let best = sum;
  for (let i = k; i < days.length; i++) {
    sum += days[i] - days[i - k];     // yangisi kirdi, eskisi chiqdi
    best = Math.min(best, sum);
  }
  return best;
}
console.log(smallestSum([5, 2, 7, 1, 1, 6], 3));
```
```out
8
```

! `sort()` funksiyasiz sonlarni satr kabi saralaydi. Binary search'dan oldin `sort((a, b) => a - b)` yozing.
> Takroriy hisobni ko'rsangiz, natijani saqlang.
