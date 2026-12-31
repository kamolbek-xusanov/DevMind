# Git va GitHub
Bu darslik kod tarixini saqlash, branch'lar bilan ishlash, xatoni qaytarish va jamoada ishlashni o'rgatadi.

## basics
Git'da o'zgarish uch joydan o'tadi:

```text
Ishchi papka  --git add-->  Staging  --git commit-->  Tarix
(tahrirlaysiz)              (tanlaysiz)               (saqlanadi)
```

**Commit** loyihaning shu paytdagi surati va izohi. Unga faqat staging'dagi holat kiradi.

```bash
git status                  # holat: nima o'zgardi, nima tanlandi
git diff                    # hali tanlanmagan o'zgarishlar
git diff --staged           # commit'ga kiradigan o'zgarishlar
git add src/app.js          # faylning HOZIRGI holatini tanlaydi
git commit -m "Kirish sahifasini qo'shish"
git log --oneline           # tarix
```

`git add` faylning o'sha lahzadagi nusxasini oladi. Keyin yana tahrirlasangiz, yangi qism staging'ga kirmaydi. `git status` bitta faylni ikki ro'yxatda ko'rsatadi, uni qayta `add` qilasiz.

**Oxirgi commit'ni tuzatish.** `--amend` oxirgi commit'ni yangisi bilan almashtiradi. Unutilgan faylni ham qo'shsa bo'ladi:

```bash
git add unutilgan.js
git commit --amend --no-edit   # xabar o'zgarmaydi
```

U yangi hash beradi. Shuning uchun faqat hali yuborilmagan commit'da ishlating.

! `git add .` hamma faylni qo'shadi, `.env` ham kirib ketishi mumkin. Commit'dan oldin `git status` ga qarang.
> Tahrirla, tanla, saqla.

## branches
**Branch** commit'ga ishora qiluvchi nom. Yangi ishni alohida branch'da qilasiz, `main` ishlaydigan holatda qoladi.

```bash
git switch -c login-page   # yaratadi va o'tadi
git switch main            # qaytadi
git merge login-page       # main ichiga qo'shadi
git branch -d login-page   # keraksizini o'chiradi
```

**Merge ikki xil bo'ladi:**
- `main` joyidan qimirlamagan bo'lsa, Git ko'rsatkichni oldinga suradi. Bu **fast-forward**, yangi commit yaratilmaydi.
- Ikkala branch'da yangi commit bo'lsa, Git ularni birlashtirib **merge commit** yaratadi.

**Conflict.** Ikki tomon bir xil qatorlarni har xil yozgan bo'lsa, Git qaysi biri to'g'ri ekanini bilmaydi va sizdan so'raydi:

```text
<<<<<<< HEAD
const limit = 10;
=======
const limit = 50;
>>>>>>> login-page
```

Kerakli variantni qoldirib, belgilarni o'chirasiz. Keyin `git add` va `git commit`. Bekor qilish: `git merge --abort`.

**Rebase** commit'laringizni boshqa asos ustiga qayta yozadi. Tarix to'g'ri chiziq bo'ladi. Lekin commit'lar yangidan yaratiladi va hash'lari o'zgaradi. Hamkasbingizda eski nusxalar qoladi, shuning uchun rebase'ni faqat o'zingiz ishlatadigan branch'da qiling.

```bash
git switch my-feature
git rebase main
```

! Conflict belgilarini (`<<<<<<<`) faylda qoldirib commit qilmang. Kod ishlamaydi.
> O'z branch'im: rebase mumkin. Umumiy branch: merge.

## undo
Qaysi buyruq kerakligi o'zgarish qayerda turganiga bog'liq.

**Commit'dan oldin:**

```bash
git restore app.js            # tahrirni tashlaydi (qaytarib bo'lmaydi)
git restore --staged app.js   # staging'dan chiqaradi, tahrir qoladi
```

**Commit'dan keyin, hali yuborilmagan.** `reset` branch'ni orqaga suradi. Uch rejim bor:
- `--soft`: commit bekor, o'zgarishlar commit'ga tayyor holda qoladi.
- `--mixed` (yozilmasa shu): o'zgarishlar ishchi papkada qoladi.
- `--hard`: o'zgarishlar ham o'chadi.

**Yuborilgandan keyin.** Umumiy tarixni o'chirmaysiz. `revert` xato commit'ning teskarisini yangi commit qilib qo'shadi:

```bash
git revert 4f2a9c1
git push
```

**Yo'qolgan commit.** Git branch qayerda turganini jurnalga yozib boradi. `reset --hard` dan keyin ham commit bir muddat saqlanadi:

```bash
git reflog                   # HEAD qayerlarda bo'lgan
git switch -c saved 4f2a9c1  # topilgan commit'dan branch
```

! `git restore` va `reset --hard` commit qilinmagan tahrirni butunlay o'chiradi. Reflog uni qaytara olmaydi.
> Yuborilmagan: `reset`. Yuborilgan: `revert`.

## remote
**Remote** repozitoriyning serverdagi nusxasi, odatda `origin` deb nomlanadi.

```bash
git clone https://github.com/user/app.git  # tarix va branch'lar bilan oladi
git push -u origin login-page              # branch'ni birinchi marta yuboradi
git push                                   # keyingi safar
```

**Olish ikki bosqichdan iborat:**
- `git fetch` yangi commit'larni yuklab, `origin/main` ga qo'yadi. Sizning fayllaringiz o'zgarmaydi.
- `git pull` avval fetch qiladi, keyin joriy branch'ga qo'shadi (merge yoki rebase).

```bash
git fetch
git log main..origin/main --oneline  # menda yo'q commit'lar
git pull
```

**Rejected.** Serverda sizda yo'q commit bor. Git uni o'chirib yubormaslik uchun yuborishni to'xtatadi. Yangi commit'larni olib, qo'shib, qayta yuborasiz.

**Majburiy yuborish.** Rebase tarixni o'zgartiradi, oddiy push o'tmaydi. `--force` serverdagini so'ramasdan almashtiradi. `--force-with-lease` avval tekshiradi: serverdagi branch siz oxirgi ko'rgan holatdami? Hamkasbingiz commit qo'shgan bo'lsa, to'xtaydi.

```bash
git push --force-with-lease
```

! "Rejected" xatosiga `--force` bilan javob bermang. Hamkasbingizning ishi yo'qoladi.
> Avval ol, keyin yubor.

## github
**.gitignore** Git kuzatmaydigan fayllarni sanaydi:

```text
node_modules/
.env
*.log
```

U faqat hali kuzatilmagan fayllarga ta'sir qiladi. Fayl avval commit qilingan bo'lsa, uni kuzatuvdan chiqarasiz:

```bash
git rm --cached config.local.json   # diskda qoladi, Git'dan chiqadi
git commit -m "Mahalliy sozlamani kuzatuvdan chiqarish"
```

Eski commit'larda u baribir qoladi.

**Maxfiy kalit ochilib qolsa.** Ochiq repozitoriyni botlar doim tekshirib turadi. Faylni o'chirish yordam bermaydi, kalit tarixda turadi. Eski kalitni darhol kuchsiz qiling va yangisini yarating. Tarixni tozalash keyingi ish.

**Pull request (PR)** o'zgarishni `main` ga qo'shishdan oldin muhokama qilish joyi. Unda farq ko'rinadi, avtomatik testlar ishlaydi, hamkasblar izoh yozadi.

```text
branch -> commit -> push -> PR -> review va testlar -> merge
```

**Merge usullari:**
- **Merge commit**: hamma commit va birlashtirish commit'i qoladi.
- **Squash and merge**: PR'ning hamma commit'i bittaga yig'iladi. `main` toza ko'rinadi.
- **Rebase and merge**: commit'lar alohida, to'g'ri chiziqda qo'shiladi.

! Repozitoriyni private qilish ochilgan kalitni himoyalamaydi. Uni allaqachon ko'chirib olishgan bo'lishi mumkin.
> Kalit ko'rindimi? Avval almashtiring.
