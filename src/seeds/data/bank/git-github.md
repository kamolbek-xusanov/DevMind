# Git va GitHub

@topic basics | Git asoslari | Commit, staging va holatlar.
@topic branches | Branch va merge | Branch, konflikt, rebase.
@topic undo | O'zgarishni bekor qilish | restore, reset, revert, reflog.
@topic remote | Remote bilan ishlash | fetch, pull, push.
@topic github | GitHub va jamoaviy ish | Pull request, .gitignore, maxfiylik.

## git-base-001 | basics | 1
`git add` nima qiladi?
+ O'zgarishni staging'ga qo'shadi :: U keyingi commit'ga kiradi. Commit faqat staging'dagi o'zgarishlarni oladi.
- O'zgarishni tarixga doimiy saqlaydi :: Buni `git commit` bajaradi.
- O'zgarishni GitHub'ga yuboradi :: Buni `git push` bajaradi.
- Yangi branch yaratadi :: Buni `git switch -c` bajaradi.
> `add`, `commit`, `push`: tayyorlash, saqlash, yuborish.

## git-base-002 | basics | 1
Qaysi fayllar o'zgargani va nima staging'da ekanini qaysi buyruq ko'rsatadi?
+ `git status` :: U ishchi papka va staging holatini chiqaradi.
- `git log` :: U commit tarixini ko'rsatadi.
- `git branch` :: U branch'lar ro'yxatini beradi.
- `git remote -v` :: U ulangan masofaviy manzillarni ko'rsatadi.
> Commit'dan oldin `git status`.

## git-base-003 | basics | 2
Fayl `git add` qilindi, keyin yana tahrirlandi. `git commit` nimani saqlaydi?
+ `add` paytidagi holatni :: Staging'da fayl nusxasi turadi. Keyingi tahrir uchun yana `add` kerak.
- Eng oxirgi tahrirni :: U hali staging'ga qo'shilmagan.
- Ikkala holatni ikki commit qilib :: Bitta buyruq bitta commit yaratadi.
- Hech narsani, xato beradi :: Staging bo'sh emas, commit bajariladi.
> Commit staging'ni oladi, ishchi papkani emas.

## git-base-004 | basics | 2
Hali push qilinmagan oxirgi commit xabarini tuzatish uchun nima yoziladi?
+ `git commit --amend` :: Oxirgi commit yangisi bilan almashadi va hash'i o'zgaradi.
- `git revert HEAD` :: U o'zgarishni bekor qiluvchi yangi commit qo'shadi.
- `git log --edit` :: `git log` tarixni faqat ko'rsatadi.
- `git add --message` :: `git add` commit xabariga aloqador emas.
> `--amend` faqat push qilinmagan commit uchun.

## git-br-001 | branches | 1
Yangi branch yaratib, darhol unga o'tadigan buyruq qaysi?
+ `git switch -c feature` :: `-c` (create) branch yaratadi va unga o'tadi.
- `git branch feature` :: Branch yaratiladi, lekin eski branch'da qolasan.
- `git switch feature` :: U faqat mavjud branch'ga o'tadi.
- `git merge feature` :: U branch'ni joriysiga qo'shadi.
> `switch -c` = yarat va o't.

## git-br-002 | branches | 2
Merge conflict qachon yuzaga keladi?
+ Ikki branch bitta joyni turlicha o'zgartirganda :: Git qaysi variant to'g'riligini hal qila olmaydi va tanlovni senga qoldiradi.
- Ikki branch turli fayllarni o'zgartirganda :: Bunday o'zgarishlar avtomatik birlashadi.
- Branch nomlari bir-biriga o'xshaganda :: Nom birlashtirishga ta'sir qilmaydi.
- Bitta branch'da commit juda ko'p bo'lganda :: Commit soni konflikt sababi emas.
> Konflikt = bir joyda ikki xil o'zgarish.

## git-br-003 | branches | 2
Fast-forward merge qachon bo'ladi?
+ Asosiy branch ajralgandan beri o'zgarmagan bo'lsa :: Git yangi commit yaratmay, ko'rsatkichni oldinga suradi.
- Ikkala branch'da ham yangi commit bo'lsa :: Bunda merge commit yaratiladi.
- Konflikt qo'lda hal qilingan bo'lsa :: Konfliktdan keyin ham merge commit hosil bo'ladi.
- `--no-ff` bayrog'i berilgan bo'lsa :: Bu bayroq fast-forward'ni taqiqlaydi.
> Tarix ajralmagan bo'lsa, ko'rsatkich shunchaki suriladi.

## git-br-004 | branches | 3
Nega boshqalar ishlatayotgan umumiy branch'ni rebase qilib bo'lmaydi?
+ Commit'lar yangi hash oladi va boshqalarning tarixi ajralib ketadi :: Rebase commit'larni qaytadan yaratadi. Hamkasblarda eski nusxalar qoladi.
- Rebase masofaviy repozitoriyni butunlay o'chiradi :: U repozitoriyni o'chirmaydi, tarixni qayta yozadi.
- Rebase faqat bitta fayl bilan ishlay oladi :: Fayllar soni cheklanmagan.
- Rebase'dan keyin merge qilib bo'lmaydi :: Merge mumkin, muammo takroriy commit'larda.
> Rebase faqat o'zingning shaxsiy branch'ingda.

## git-undo-001 | undo | 1
Hali staging'ga qo'shilmagan fayl o'zgarishini bekor qilish uchun nima yoziladi?
+ `git restore file.js` :: Fayl staging'dagi holatiga qaytadi. Tahrir yo'qoladi va uni tiklab bo'lmaydi.
- `git rm file.js` :: Bu faylni o'chiradi va o'chirishni staging'ga qo'shadi.
- `git commit file.js` :: Bu o'zgarishni saqlaydi.
- `git push file.js` :: `push` fayl bilan emas, branch bilan ishlaydi.
> `restore` tahrirni o'chiradi, avval `git diff` qil.

## git-undo-002 | undo | 2
Push qilingan xato commit'ni umumiy branch'da xavfsiz bekor qilish usuli qaysi?
+ `git revert <hash>` :: U teskari o'zgarishli yangi commit qo'shadi, tarix buzilmaydi.
- `git reset --hard HEAD~1` va `push --force` :: Tarix qayta yoziladi, hamkasblarning ishi yo'qolishi mumkin.
- `git commit --amend` va oddiy `push` :: Hash o'zgaradi va push rad etiladi.
- `git branch -d main` :: Bu branch'ni o'chirishga urinadi, commit'ni bekor qilmaydi.
> Umumiy tarixda `revert`, shaxsiy tarixda `reset`.

## git-undo-003 | undo | 2
`git reset --soft HEAD~1` dan keyin o'zgarishlar qayerda bo'ladi?
+ Staging'da :: Faqat commit bekor bo'ladi, o'zgarishlar keyingi commit uchun tayyor turadi.
- Faqat ishchi papkada :: Bu standart `--mixed` rejimi.
- Hech qayerda, ular o'chadi :: Bu `--hard` rejimi.
- `git stash` ro'yxatida :: `reset` stash yaratmaydi.
> `soft`: staging, `mixed`: ishchi papka, `hard`: o'chadi.

## git-undo-004 | undo | 3
`git reset --hard` bilan bir soat oldingi commit yo'qoldi. Uni qanday topish mumkin?
+ `git reflog` dan hash'ni topib, shu commit'dan branch ochish :: Reflog `HEAD` harakatlarini saqlaydi. Commit tozalanmaguncha tiklash mumkin.
- `git log` dan hash'ni topib, `git pull` qilish :: Yo'qolgan commit joriy tarixda ko'rinmaydi.
- `git status` dan topib, `git restore` qilish :: `status` eski commit'larni ko'rsatmaydi.
- `git clean -fd` bilan tiklash :: Bu kuzatilmagan fayllarni o'chiradi.
> Yo'qolgan commit = avval `git reflog`.

## git-rem-001 | remote | 1
`git clone` nima qiladi?
+ Repozitoriyni tarixi bilan kompyuterga ko'chiradi :: Fayllar, commit'lar va `origin` manzili birga keladi.
- Faqat oxirgi fayllarni tarixsiz yuklaydi :: Bunga `--depth 1` bilan yaqinlashish mumkin, standart holat emas.
- GitHub'da repozitoriy nusxasini yaratadi :: Bu fork amali.
- Kompyuterdagi loyihani GitHub'ga yuklaydi :: Bu `git push` ishi.
> `clone` = to'liq lokal nusxa.

## git-rem-002 | remote | 2
`git fetch` va `git pull` farqi nima?
+ `fetch` faqat yuklaydi, `pull` esa yuklab joriy branch'ga qo'shadi :: `pull` = `fetch` + `merge` (yoki rebase).
- `fetch` fayllarni, `pull` faqat commit xabarlarini oladi :: Ikkalasi ham to'liq commit'larni oladi.
- `fetch` o'zgarishni yuboradi, `pull` qabul qiladi :: Yuborish uchun `push` kerak.
- `fetch` faqat GitHub, `pull` hamma server uchun :: Ikkalasi ham har qanday Git serverda ishlaydi.
> Avval ko'rib chiqmoqchi bo'lsang, `fetch`.

## git-rem-003 | remote | 2
`git push` "rejected, non-fast-forward" xatosini berdi. Birinchi to'g'ri qadam qaysi?
+ `git pull` qilib, yangi commit'larni qo'shib olish :: Masofaviy branch'da senda yo'q commit'lar bor, avval ularni birlashtirish kerak.
- `git push --force` qilib, darhol yuborish :: Bu boshqalarning commit'larini o'chirib yuborishi mumkin.
- `.git` papkasini o'chirib, qaytadan boshlash :: Butun lokal tarix yo'qoladi.
- Branch nomini o'zgartirib, eskisini tashlab ketish :: Ishlar ajralib qoladi, muammo hal bo'lmaydi.
> Rad etilsa, avval birlashtir, keyin push qil.

## git-rem-004 | remote | 3
Rebase'dan keyin shaxsiy branch'ni yuborishda `--force-with-lease` nega `--force` dan xavfsizroq?
+ Masofaviy branch sen bilgan holatdan o'zgargan bo'lsa, rad etadi :: Boshqa odam qo'shgan commit bilmasdan o'chib ketmaydi.
- Yuborishdan oldin masofaviy branch'ni zaxiralaydi :: U nusxa yaratmaydi, faqat holatni solishtiradi.
- Konfliktlarni avtomatik hal qiladi :: U birlashtirish qilmaydi.
- Faqat `main` branch'ga ruxsat beradi :: Branch nomiga bog'liq cheklov yo'q.
> Majburiy push kerak bo'lsa, `--force-with-lease`.

## git-hub-001 | github | 1
`.gitignore` ga `.env` yozilgan, lekin u avval commit qilingan edi. Nima bo'ladi?
+ Git uni kuzatishda davom etadi :: `.gitignore` faqat kuzatilmayotgan fayllarga ta'sir qiladi. `git rm --cached .env` kerak.
- Fayl tarixdan avtomatik o'chadi :: Eski commit'larda u saqlanib qoladi.
- Fayl kompyuterdan o'chib ketadi :: `.gitignore` fayllarni o'chirmaydi.
- GitHub uni avtomatik shifrlaydi :: Bunday imkoniyat yo'q.
> `.gitignore` ni birinchi commit'dan oldin yarat.

## git-hub-002 | github | 2
Token tasodifan ochiq repozitoriyga push qilindi. Birinchi navbatda nima qilinadi?
+ Token bekor qilinib, yangisi olinadi :: Uni kimdir allaqachon ko'chirgan bo'lishi mumkin. Tarixni tozalash keyingi qadam.
- Fayl keyingi commit'da o'chiriladi :: Token eski commit'da ko'rinib turaveradi.
- Repozitoriy nomi o'zgartiriladi :: GitHub eski manzilni yangisiga yo'naltiradi.
- README'ga "ishlatmang" deb yoziladi :: Bu hech kimni to'xtatmaydi.
> Sizib chiqqan kalit = darhol almashtirish.

## git-hub-003 | github | 1
Pull request nima uchun kerak?
+ O'zgarishni merge'dan oldin ko'rib chiqish uchun :: Jamoa kodni o'qiydi, testlar ishlaydi va keyin merge qilinadi.
- Masofaviy o'zgarishlarni kompyuterga yuklash uchun :: Bu `git pull` buyrug'i.
- Repozitoriyning zaxira nusxasini olish uchun :: Zaxira uchun u mo'ljallanmagan.
- Branch'ni GitHub'dan o'chirish uchun :: O'chirish alohida amal.
> Pull request = kodni ko'rib chiqish joyi.

## git-hub-004 | github | 3
"Squash and merge" tanlansa, `main` tarixida nima qoladi?
+ PR'dagi hamma o'zgarish bitta commit bo'lib qoladi :: Tarix ixcham bo'ladi, oraliq commit'lar esa `main` ga tushmaydi.
- PR'dagi har commit alohida qoladi va merge commit qo'shiladi :: Bu oddiy "Create a merge commit" usuli.
- PR'dagi har commit alohida qoladi, merge commit'siz :: Bu "Rebase and merge" usuli.
- Faqat PR'ning oxirgi commit'i qoladi, oldingilari yo'qoladi :: O'zgarishlar yo'qolmaydi, bitta commit'ga yig'iladi.
> Squash: ko'p commit, bitta natija.
