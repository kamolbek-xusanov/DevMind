# Algorithms va Data Structures

@topic big-o | Big O | Vaqt va xotira murakkabligi.
@topic linear | Chiziqli tuzilmalar | Massiv, linked list, stack, queue.
@topic hashing | Hash tuzilmalar | Map, Set va to'qnashuvlar.
@topic trees-graphs | Daraxt va graf | BST, heap, BFS, DFS.
@topic algorithms | Algoritmlar | Qidiruv, saralash, ikki ko'rsatkich, DP.

## dsa-bigo-001 | big-o | 1
Quyidagi kodning vaqt murakkabligi qanday?
```js
for (const a of arr) {
  for (const b of arr) {
    count++;
  }
}
```
+ O(n^2) :: Tashqi siklning har qadamida ichki sikl n marta aylanadi: n * n.
- O(n) :: Bu bitta sikl uchun.
- O(2n) :: Bu ketma-ket ikki sikl, u ham O(n) ga teng.
- O(log n) :: Bunda har qadamda ma'lumot bir necha barobar kamayishi kerak.
> Ichma-ich sikllar ko'paytiriladi, ketma-ketlari qo'shiladi.

## dsa-bigo-002 | big-o | 1
O(1) nimani bildiradi?
+ Vaqt ma'lumot hajmiga bog'liq emas :: Masalan, `arr[5]` massiv qancha katta bo'lsa ham bir xil vaqt oladi.
- Kod aynan bitta amal bajaradi :: Amallar soni 10 ta ham bo'lishi mumkin, muhimi u o'smaydi.
- Kod bir soniyada tugaydi :: Big O soniyani emas, o'sish tezligini bildiradi.
- Kod bir marta ishlaydi :: Chaqiruvlar soniga aloqasi yo'q.
> O(1) = o'zgarmas vaqt.

## dsa-bigo-003 | big-o | 2
Quyidagi siklning vaqt murakkabligi qanday?
```js
for (let i = n; i > 1; i = Math.floor(i / 2)) {
  steps++;
}
```
+ O(log n) :: Har qadamda `i` ikki baravar kamayadi, qadamlar soni logarifmik.
- O(n) :: Buning uchun `i` har safar 1 ga kamayishi kerak.
- O(n / 2) :: Qadamlar n ning yarmi emas, ancha kam: n = 1024 da 10 qadam.
- O(sqrt n) :: Ikkiga bo'lish ildiz emas, logarifm beradi.
> Har qadamda bo'linsa, logarifm.

## dsa-bigo-004 | big-o | 3
Massiv sig'imi to'lganda ikki baravar kattalashadi. Oxiriga qo'shishning o'rtacha (amortized) vaqti qanday?
+ O(1) :: Nusxalash kam bo'ladi. n ta qo'shishdagi jami nusxalash 2n dan oshmaydi, har biriga o'zgarmas ulush tushadi.
- O(n) :: Bu faqat kengayish yuz bergan alohida qadamning narxi.
- O(log n) :: Kengayishlar soni log n, lekin har qo'shishning o'rtacha narxi emas.
- O(n^2) :: Bu sig'im har safar 1 ga oshganda jami narx bo'lardi.
> Ikki baravar kengayish qo'shishni amortized O(1) qiladi.

## dsa-lin-001 | linear | 1
"Orqaga qaytarish" (undo) funksiyasiga qaysi tuzilma mos?
+ Stack :: Oxirgi amal birinchi bekor qilinadi, bu LIFO tartibi.
- Queue :: U birinchi amalni birinchi beradi.
- Set :: U tartibga qarab olish uchun emas, takrorsizlik uchun.
- Binary tree :: U tartiblangan qidiruvga mo'ljallangan.
> Undo = stack, navbat = queue.

## dsa-lin-002 | linear | 2
JavaScript massivida `arr.shift()` katta massivda nega sekin bo'lishi mumkin?
+ Qolgan elementlarni bittadan surish kerak bo'ladi :: Umumiy holatda bu O(n). Katta navbat uchun bosh indeksi yoki linked list qulay.
- U massivni avval saralaydi :: `shift` tartibni o'zgartirmaydi.
- U massivning to'liq nusxasini qaytaradi :: U faqat olib tashlangan elementni qaytaradi.
- U har safar xotirani diskka yozadi :: Massiv amallari diskka murojaat qilmaydi.
> Boshidan ko'p olsang, massiv yaxshi navbat emas.

## dsa-lin-003 | linear | 2
Bir tomonlama linked list'da k-elementni olish qancha vaqt oladi?
+ O(k) :: Indeks yo'q, boshidan k ta havola bo'ylab yurish kerak.
- O(1) :: Bu massivdagi indeks bo'yicha olishga tegishli.
- O(log k) :: Yarimga bo'lib sakrash uchun o'rtaga tez yetish kerak, list bunga imkon bermaydi.
- O(k^2) :: Har havola faqat bir marta bosib o'tiladi.
> List: qo'shish tez, indeks bo'yicha olish sekin.

## dsa-lin-004 | linear | 3
Linked list'da halqa (cycle) borligini O(1) qo'shimcha xotira bilan qanday aniqlash mumkin?
+ Sekin va tez ko'rsatkich bilan: tezi ikki qadamdan yuradi :: Halqa bo'lsa, ular albatta uchrashadi. Bu Floyd algoritmi.
- Har tugunni `Set` ga yozib, takrorni qidirib :: U ishlaydi, lekin O(n) xotira oladi.
- Listni saralab, qo'shni tugunlarni solishtirib :: Halqali listni oxirigacha yurib bo'lmaydi.
- Uzunligini sanab, juft yoki toqligini tekshirib :: Halqada sanash tugamaydi.
> Halqa = tez va sekin ko'rsatkich.

## dsa-hash-001 | hashing | 1
Massivda takroriy element borligini O(n) vaqtda aniqlash uchun nima ishlatiladi?
+ `Set` :: Har elementni bir marta ko'rib, avval uchraganini o'rtacha O(1) da tekshirasan.
- Ikkita ichma-ich sikl :: Bu O(n^2) vaqt oladi.
- Massivni saralash :: Bu ishlaydi, lekin O(n log n).
- `arr.indexOf` har element uchun :: Har chaqiruv O(n), jami O(n^2).
> "Avval ko'rganmanmi?" savoliga `Set`.

## dsa-hash-002 | hashing | 2
Hash jadvalda qidirish eng yomon holatda qancha vaqt oladi?
+ O(n), hamma kalit bitta joyga tushsa :: Ko'p to'qnashuvda jadval ro'yxatga aylanadi. O'rtacha holat esa O(1).
- O(1), hash har doim bitta qadam beradi :: Bu o'rtacha holat, kafolat emas.
- O(n^2), har kalit qolganlari bilan solishtiriladi :: Bitta qidiruv ko'pi bilan n ta kalitni ko'radi.
- O(0), qiymat oldindan ma'lum :: Bunday murakkablik ma'noga ega emas.
> Hash: o'rtacha O(1), eng yomoni O(n).

## dsa-hash-003 | hashing | 2
"Yig'indisi `target` bo'lgan ikki sonni top" masalasining O(n) yechimi qaysi g'oyaga asoslanadi?
+ `target - son` ni `Map` dan qidirish :: Avval uchragan sonlar `Map` da turadi. Bitta o'tishda juftlik topiladi.
- Har juftlikni ichma-ich sikl bilan tekshirish :: Bu O(n^2).
- Massivdagi eng katta ikki sonni qo'shish :: Ularning yig'indisi `target` bo'lishi shart emas.
- Hamma sonlarni qo'shib, `target` ga bo'lish :: Bu juftlik haqida ma'lumot bermaydi.
> Kerakli juftni hash'dan qidir.

## dsa-hash-004 | hashing | 2
JavaScript'da `Map` ning oddiy obyektdan farqi qaysi?
+ Kaliti har qanday turda bo'la oladi va `size` xossasi bor :: Obyektda kalitlar satr yoki symbol bo'ladi.
- Kalitlarni avtomatik alifbo tartibida saqlaydi :: `Map` qo'shilish tartibini saqlaydi.
- Bitta kalitga bir nechta qiymatni alohida saqlaydi :: Yangi qiymat eskisini almashtiradi.
- Faqat son kalitlar bilan ishlaydi :: Kalit turi cheklanmagan.
> Dinamik kalitlar uchun `Map`.

## dsa-tree-001 | trees-graphs | 1
Binary search tree'da chap va o'ng bolalar qanday joylashadi?
+ Chapda kichik, o'ngda katta qiymatlar :: Shu tartib har qadamda daraxtning bir qismini tashlab yuborishga imkon beradi.
- Chapda katta, o'ngda kichik qiymatlar :: Odatiy ta'rifda tartib teskari.
- Ikkalasida ham otadan katta qiymatlar :: Bu min-heap xususiyati.
- Qo'shilgan vaqti bo'yicha chapdan o'ngga :: Joy vaqtga emas, qiymatga bog'liq.
> BST: chap < ota < o'ng.

## dsa-tree-002 | trees-graphs | 2
BST'ga 1, 2, 3, 4, 5 ketma-ket qo'shilsa, qidiruv murakkabligi qanday bo'ladi?
+ O(n), daraxt ro'yxatga o'xshab qoladi :: Har yangi qiymat o'ngga tushadi. Muvozanatli daraxtlar (AVL, red-black) buni oldini oladi.
- O(log n), BST har doim shunday :: Bu faqat muvozanatli holatda to'g'ri.
- O(1), qiymatlar tartibli kelgan :: Tartibli kirish aksincha, eng yomon holat.
- O(n log n), har qidiruvda saralanadi :: Qidiruvda saralash bajarilmaydi.
> BST foydasi muvozanatga bog'liq.

## dsa-tree-003 | trees-graphs | 2
Og'irliksiz grafda eng qisqa yo'lni topish uchun qaysi algoritm mos?
+ BFS :: U tugunlarni masofa bo'yicha qatlamlab ko'radi, birinchi yetib borgan yo'l eng qisqasi.
- DFS :: U chuqurga ketadi va uzunroq yo'lni oldin topishi mumkin.
- Binary search :: U tartiblangan massiv uchun.
- Quick sort :: U saralaydi, yo'l qidirmaydi.
> Qadamlar soni bo'yicha eng qisqa yo'l = BFS.

## dsa-tree-004 | trees-graphs | 3
Oqimdan kelayotgan 10 million sondan eng katta 100 tasini kam xotira bilan topish usuli qaysi?
+ 100 elementli min-heap ushlash :: Yangi son eng kichigidan katta bo'lsa, uni almashtiradi. Vaqt O(n log k), xotira O(k).
- Hammasini saqlab, to'liq saralash :: Xotira O(n) va vaqt O(n log n).
- 100 elementli max-heap ushlash :: Tepada eng kattasi turadi, almashtiriladigan eng kichigini tez topib bo'lmaydi.
- Hammasini `Set` ga qo'shish :: Xotira O(n), kattalik tartibi ham yo'q.
> Eng katta k ta uchun min-heap.

## dsa-alg-001 | algorithms | 1
Binary search ishlashi uchun qanday shart kerak?
+ Ma'lumot tartiblangan bo'lishi :: O'rtadagi element bilan solishtirib, yarmini tashlab yuborish faqat shunda to'g'ri.
- Elementlar soni juft bo'lishi :: Toq uzunlikda ham ishlaydi.
- Elementlar faqat son bo'lishi :: Solishtirib bo'ladigan har qanday tur mos.
- Elementlar takrorlanmasligi :: Takror bo'lsa ham element topiladi.
> Tartiblangan massiv = O(log n) qidiruv.

## dsa-alg-002 | algorithms | 2
Quick sort'ning eng yomon holatdagi vaqti va sababi qanday?
+ O(n^2), pivot har safar eng chetdagi element bo'lsa :: Bo'linish notekis bo'ladi. Tasodifiy pivot bunday holat ehtimolini kamaytiradi.
- O(n log n), pivot tanlovi ta'sir qilmaydi :: Bu o'rtacha holat, tanlov esa muhim.
- O(n), massiv allaqachon tartibli bo'lsa :: Oddiy pivot tanlovida bu aynan yomon holat.
- O(log n), har qadamda yarmi tashlanadi :: Saralashda hamma elementni ko'rish shart.
> Quick sort: o'rtacha O(n log n), eng yomoni O(n^2).

## dsa-alg-003 | algorithms | 2
Quyidagi Fibonacci funksiyasi katta n da nega juda sekin?
```js
const fib = (n) => (n < 2 ? n : fib(n - 1) + fib(n - 2));
```
+ Bir xil qiymatlar qayta-qayta hisoblanadi :: Chaqiruvlar soni eksponensial o'sadi. Memoization uni O(n) ga tushiradi.
- Rekursiya JavaScript'da taqiqlangan :: Rekursiya ruxsat etilgan.
- Arrow function oddiy funksiyadan sekinroq :: Sekinlik sababi funksiya turi emas.
- Sonlarni qo'shish O(n) vaqt oladi :: Oddiy sonlarni qo'shish o'zgarmas vaqt.
> Takroriy hisob bo'lsa, natijani eslab qol.

## dsa-alg-004 | algorithms | 3
Musbat sonlar massivida uzunligi k bo'lgan ketma-ket qismning eng katta yig'indisini O(n) da topish usuli qaysi?
+ Sliding window: yangisini qo'shib, eskisini ayirish :: Har siljishda faqat ikki amal bajariladi, yig'indi qayta hisoblanmaydi.
- Har boshlanish nuqtasi uchun k ta sonni qo'shish :: Bu O(n * k).
- Massivni saralab, eng katta k tasini olish :: Ular ketma-ket turmagan bo'lishi mumkin.
- Binary search bilan eng katta sonni topish :: Massiv tartibli emas, qism ham kerak.
> Ketma-ket qism = sliding window.
