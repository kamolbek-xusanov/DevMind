// JavaScript yo'nalishi bo'yicha boshlang'ich savollar (32 ta, 8 mavzu x 4 savol).
//
// Yozish qoidalari:
// - seedKey barqaror bo'lishi shart (seed shu kalit bo'yicha savolni taniydi). Uni o'zgartirmang.
// - correctIndex — to'g'ri variantning options ichidagi o'rni (0..3).
// - whyWrong: { variantIndeksi: "sabab" }: to'g'ri javobdan tashqari 3 ta variantning har biriga.
// - Savol matnidagi kod ```js bloki ichida (withCode yordamida), kichik bo'laklar `shunday` yoziladi.
// - codeExample — toza kod, ``` belgilarisiz.

const { code, withCode } = require('../../authoring');

const questions = [
  // ======================= O'ZGARUVCHILAR VA SCOPE =======================
  {
    seedKey: 'js-var-001',
    topic: 'variables',
    difficulty: 1,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code('const arr = [1, 2];', 'arr.push(3);', 'console.log(arr);')
    ),
    options: ['[1, 2, 3]', 'TypeError: Assignment to constant variable', 'SyntaxError', 'undefined'],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "`const` o'zgaruvchiga qayta qiymat berishni (reassignment) taqiqlaydi, lekin massiv yoki obyekt ichidagi ma'lumotni o'zgartirishni taqiqlamaydi. `arr` xotiradagi bir xil massivga ishora qilib turadi, `push` esa aynan shu massivning o'zini o'zgartiradi.",
      whyWrong: {
        1: "`TypeError` faqat `arr = [5]` kabi o'zgaruvchining o'ziga yangi qiymat berilganda chiqadi. Bu yerda esa massiv ichiga element qo'shilyapti.",
        2: "Kodda sintaksis xatosi yo'q, shuning uchun dastur muammosiz ishga tushadi.",
        3: "Biz `push` ning qaytargan qiymatini emas, `arr` ning o'zini chop etyapmiz, shuning uchun `undefined` chiqmaydi.",
      },
      simple:
        "`const` — qutining ustiga yozilgan manzil o'zgarmasligi. Quti ichidagi narsalarni almashtirish mumkin, lekin qutining o'zini boshqasiga almashtirib bo'lmaydi.",
      codeExample: code(
        'const arr = [1, 2];',
        "arr.push(3);   // OK: massiv ichi o'zgardi",
        'arr = [5];     // TypeError: Assignment to constant variable'
      ),
      rule: "`const` = qayta tayinlash (reassign) mumkin emas, lekin ichini o'zgartirish mumkin.",
    },
  },
  {
    seedKey: 'js-var-002',
    topic: 'variables',
    difficulty: 2,
    text: withCode('Quyidagi kod nima chiqaradi?', code('console.log(a);', 'var a = 5;')),
    options: ['5', 'undefined', 'ReferenceError', 'null'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "`var` bilan e'lon qilingan o'zgaruvchi hoisting tufayli kod bajarilishidan oldin scope'ning tepasiga «ko'tariladi» va `undefined` qiymati bilan yaratiladi. `a = 5` tayinlash esa faqat o'sha qatorga yetganda bajariladi, `console.log` esa undan oldin ishlaydi.",
      whyWrong: {
        0: "5 qiymati `console.log` dan keyingi qatorda beriladi, shuning uchun o'sha paytda `a` hali 5 emas.",
        2: "`ReferenceError` `let` va `const` da (Temporal Dead Zone tufayli) chiqadi. `var` da esa o'zgaruvchi oldindan mavjud bo'ladi.",
        3: "`var` o'zgaruvchining boshlang'ich qiymati `null` emas, `undefined` bo'ladi.",
      },
      simple:
        "JavaScript kodni bajarishdan oldin barcha e'lonlarni (declaration) ko'rib chiqadi. `var a` e'loni «tepaga ko'tariladi», lekin `= 5` qiymati joyida qoladi.",
      codeExample: code(
        "// JavaScript buni shunday tushunadi:",
        "var a;              // e'lon tepaga ko'tarildi",
        'console.log(a);     // undefined',
        "a = 5;              // tayinlash o'z joyida"
      ),
      rule: "`var` e'loni ko'tariladi, qiymati ko'tarilmaydi: oldindan o'qisang `undefined`.",
    },
  },
  {
    seedKey: 'js-var-003',
    topic: 'variables',
    difficulty: 2,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code('{', '  var x = 1;', '  let y = 2;', '}', 'console.log(typeof x, typeof y);')
    ),
    options: ['number number', 'number ReferenceError', 'number undefined', 'undefined undefined'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "`var` blok scope'iga (`{ }`) bo'ysunmaydi, u funksiya yoki global scope'da yashaydi, shuning uchun `x` blokdan tashqarida ham ko'rinadi va `typeof x` — `number`. `let` esa blok ichida qoladi: tashqarida `y` e'lon qilinmagan hisoblanadi, `typeof` esa e'lon qilinmagan nom uchun xato bermaydi, `undefined` qaytaradi.",
      whyWrong: {
        0: "`let y` faqat blok ichida mavjud, tashqarida u `number` bo'la olmaydi.",
        1: "Odatda e'lon qilinmagan nomni o'qish `ReferenceError` beradi, lekin `typeof` operatori bu qoidaning istisnosi: e'lon qilinmagan nom uchun xato bermay `undefined` qaytaradi.",
        3: "`x` ni `var` bilan e'lon qilganimiz uchun u blokdan tashqarida ham mavjud va qiymati 1 (number).",
      },
      simple:
        "`var` — butun «xona» (funksiya) uchun, `let` va `const` — faqat o'zi turgan «javon» (blok `{ }`) uchun.",
      codeExample: code(
        'if (true) {',
        '  var a = 1;',
        '  let b = 2;',
        '}',
        'console.log(a);          // 1',
        "console.log(typeof b);   // 'undefined'",
        'console.log(b);          // ReferenceError: b is not defined'
      ),
      rule: "`var` — function scope, `let` va `const` — block scope.",
    },
  },
  {
    seedKey: 'js-var-004',
    topic: 'variables',
    difficulty: 3,
    text: withCode('Quyidagi kod nima chiqaradi?', code('console.log(typeof z);', 'let z = 1;')),
    options: ['undefined', 'number', 'object', 'ReferenceError'],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "`let` va `const` ham hoisting qilinadi, lekin e'londan oldin Temporal Dead Zone (TDZ) deb ataladigan «o'lik zona»da turadi. TDZ da o'zgaruvchiga murojaat qilsangiz, hatto `typeof` bilan ham, `ReferenceError` chiqadi.",
      whyWrong: {
        0: "`typeof` faqat umuman e'lon qilinmagan nom uchun `undefined` beradi. `z` esa e'lon qilingan, lekin TDZ da turibdi, shuning uchun bu istisno ishlamaydi.",
        1: "`z = 1` qatori `typeof` dan keyin bajariladi, `typeof` paytida `z` hali boshlang'ich qiymat olmagan.",
        2: "`typeof` bu yerda hech qanday qiymat qaytara olmaydi: TDZ da murojaat qilish xatoga olib keladi.",
      },
      simple:
        "`let z` — xonaga kirdingiz, lekin `z` hali «tug'ilmagan». E'lon qatoriga yetmaguncha unga tegib bo'lmaydi.",
      codeExample: code(
        '{',
        "  // bu yerdan e'lon qatorigacha — TDZ",
        '  // console.log(n);   // ReferenceError',
        '  let n = 10;',
        '  console.log(n);       // 10',
        '}'
      ),
      rule: "`let`/`const` ni e'londan oldin ishlatma: TDZ da `typeof` ham xato beradi.",
    },
  },

  // ======================= MA'LUMOT TURLARI =======================
  {
    seedKey: 'js-type-001',
    topic: 'data-types',
    difficulty: 1,
    text: withCode('Quyidagi kod nima chiqaradi?', code('console.log(typeof null);')),
    options: ['null', 'object', 'undefined', 'number'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "`typeof null` natijasi `'object'`. Bu JavaScript'ning dastlabki versiyasidan qolgan tarixiy xato (bug): `null` qiymati ichki tasvirda obyekt turi bilan bir xil belgi oldi. Uni tuzatish mavjud kodlarni buzib yuborgani uchun xato saqlanib qolgan.",
      whyWrong: {
        0: "`typeof` har doim satr qaytaradi va `null` uchun `'null'` degan tur yo'q.",
        2: "`'undefined'` turi faqat qiymat berilmagan o'zgaruvchilar uchun: `typeof undefined`.",
        3: "`null` raqam emas; raqamlar uchun `typeof 5` — `'number'`.",
      },
      simple:
        "`null` — «ataylab bo'sh qiymat», lekin `typeof` uni `object` deb ataydi. Bu tilning eski xatosi, mantiq izlamang.",
      codeExample: code(
        "console.log(typeof null);       // 'object'  (tarixiy xato)",
        "console.log(typeof undefined);  // 'undefined'",
        '',
        "// null ni to'g'ri tekshirish:",
        'const value = null;',
        'console.log(value === null);    // true'
      ),
      rule: "`typeof null === 'object'` — eski xato. `null` ni `=== null` bilan tekshir.",
    },
  },
  {
    seedKey: 'js-type-002',
    topic: 'data-types',
    difficulty: 1,
    text: withCode('Quyidagi ifoda nima qaytaradi?', code('console.log(0.1 + 0.2 === 0.3);')),
    options: ['true', 'TypeError', 'false', 'NaN'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "JavaScript raqamlarni IEEE 754 formatidagi floating point (suzuvchi nuqtali) ko'rinishda saqlaydi. 0.1 va 0.2 ikkilik sanoq tizimida aniq ifodalanmaydi, shuning uchun `0.1 + 0.2` natijasi `0.30000000000000004` bo'ladi va `0.3` ga teng emas.",
      whyWrong: {
        0: "Matematikada to'g'ri, lekin kompyuterda kasr sonlar taxminiy saqlanadi, shuning uchun taqqoslash `false` beradi.",
        1: "Raqamlarni qo'shish va taqqoslash xato keltirib chiqarmaydi.",
        3: "Natija `NaN` emas, oddiy raqam (`0.30000000000000004`). `NaN` faqat noto'g'ri raqamli amallarda chiqadi.",
      },
      simple:
        "Bu 1/3 ni o'nli kasrda aniq yozib bo'lmasligiga o'xshaydi (0.3333...). Kompyuter ham 0.1 ni ikkilikda cheksiz kasr sifatida saqlaydi va yaxlitlaydi.",
      codeExample: code(
        'console.log(0.1 + 0.2);                 // 0.30000000000000004',
        'console.log(0.1 + 0.2 === 0.3);         // false',
        '',
        '// Xato chegarasi (tolerance) bilan taqqoslash:',
        'const eq = Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON;',
        'console.log(eq);                        // true'
      ),
      rule: "Kasr sonlarni `===` bilan taqqoslama: `Number.EPSILON` dan foydalan.",
    },
  },
  {
    seedKey: 'js-type-003',
    topic: 'data-types',
    difficulty: 2,
    text: withCode('Quyidagi kod nima chiqaradi?', code("console.log('5' + 3, '5' - 3);")),
    options: ['8 2', '8 8', '53 53', '53 2'],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "`+` operatori satr bilan uchrashsa, birlashtirish (concatenation) ishlaydi: `'5' + 3` → `'53'`. `-` operatorining satr uchun ma'nosi yo'q, shuning uchun JavaScript satrni songa aylantiradi (type coercion): `'5' - 3` → `2`.",
      whyWrong: {
        0: "`+` satr bilan birga kelganda sonlarni qo'shmaydi, satrlarni birlashtiradi.",
        1: "Ikkala ifoda ham 8 bo'lmaydi: birinchisi satr birlashtiradi, ikkinchisi ayiradi.",
        2: "`-` operatori birlashtirish qila olmaydi, u har doim raqamli ayirish bajaradi.",
      },
      simple:
        "`+` — «ikki yuzli» operator: satrni ko'rsa yopishtiradi, aks holda qo'shadi. `-`, `*`, `/` esa faqat sonlar bilan ishlaydi.",
      codeExample: code(
        "console.log('5' + 3);           // '53'  (satr)",
        "console.log('5' - 3);           // 2     (son)",
        "console.log(Number('5') + 3);   // 8     (aniq aylantirish)"
      ),
      rule: "`+` satr bilan yopishtiradi, `-` esa hamma narsani songa aylantiradi.",
    },
  },
  {
    seedKey: 'js-type-004',
    topic: 'data-types',
    difficulty: 3,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code('console.log([] == false, null == false, null == undefined);')
    ),
    options: ['true false true', 'true true true', 'false false true', 'false true false'],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "`[] == false`: `==` turlarni moslashtiradi, `[]` → `''` → `0`, `false` → `0`, demak `true`. `null == false`: `null` faqat `null` va `undefined` bilan `==` orqali teng bo'ladi, `false` bilan emas, demak `false`. `null == undefined` maxsus qoidaga ko'ra `true`.",
      whyWrong: {
        1: "`null == false` ni `true` deb o'ylash xato: `null` `false` ga aylantirilib solishtirilmaydi, u faqat `null` va `undefined` ga teng.",
        2: "`[] == false` ni `false` deb o'ylash xato: bo'sh massiv bo'sh satrga, u esa `0` ga aylanadi va `false` (0) ga teng chiqadi.",
        3: "Bu variantda qiymatlar teskari: birinchisi `true`, ikkinchisi `false`, uchinchisi `true` bo'lishi kerak.",
      },
      simple:
        "`==` — «yumshoq» taqqoslash: u qiymatlarni moslashtirib oladi va kutilmagan natijalar beradi. `===` esa turini ham tekshiradi.",
      codeExample: code(
        "console.log([] == false);         // true  ([] -> '' -> 0, false -> 0)",
        'console.log(null == false);       // false (null faqat null/undefined ga teng)',
        'console.log(null == undefined);   // true',
        'console.log(null === undefined);  // false (turlar har xil)'
      ),
      rule: "Doim `===` ishlat. `==` faqat `x == null` (null yoki undefined) tekshiruvi uchun qulay.",
    },
  },

  // ======================= FUNKSIYALAR =======================
  {
    seedKey: 'js-func-001',
    topic: 'functions',
    difficulty: 1,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        "function greet(name = 'Mehmon') {",
        "  return 'Salom, ' + name;",
        '}',
        'console.log(greet());'
      )
    ),
    options: ['Salom, undefined', 'Salom, null', 'Salom, Mehmon', 'TypeError'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "Parametrga default qiymat (`name = 'Mehmon'`) berilgan. Funksiya argumentsiz chaqirilganda `name` `undefined` bo'ladi va JavaScript avtomatik default qiymatni qo'yadi.",
      whyWrong: {
        0: "`Salom, undefined` natijasi default qiymat bo'lmaganida chiqardi. Bu yerda default berilgani uchun u ishlatiladi.",
        1: "`null` hech qayerda berilmagan: argument umuman uzatilmagan.",
        3: "Argument uzatmaslik JavaScript'da xato emas, yetishmagan parametr shunchaki `undefined` bo'ladi.",
      },
      simple: "Default qiymat — «zaxira variant»: kimdir qiymat bermasa, zaxira ishlatiladi.",
      codeExample: code(
        'function power(base, exp = 2) {',
        '  return base ** exp;',
        '}',
        '',
        'console.log(power(3));     // 9   (exp = 2)',
        'console.log(power(3, 3));  // 27'
      ),
      rule: "Default parametr argument berilmaganda ishlaydi.",
    },
  },
  {
    seedKey: 'js-func-002',
    topic: 'functions',
    difficulty: 2,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        "function greet(name = 'Mehmon') {",
        "  return 'Salom, ' + name;",
        '}',
        'console.log(greet(null));'
      )
    ),
    options: ['Salom, Mehmon', 'Salom, undefined', 'TypeError', 'Salom, null'],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "Default qiymat faqat argument `undefined` bo'lganda (yoki umuman berilmaganda) ishlaydi. `null` esa qasddan berilgan «bo'sh» qiymat hisoblanadi, shuning uchun default o'rniga `null` ishlatiladi va `'Salom, ' + null` → `'Salom, null'`.",
      whyWrong: {
        0: "Default `null` uchun ishlamaydi, faqat `undefined` uchun.",
        1: "`name` ga `null` uzatilgan, `undefined` emas, shuning uchun matnda `null` ko'rinadi.",
        2: "`null` ni satr bilan birlashtirish xato bermaydi, u `'null'` matniga aylanadi.",
      },
      simple:
        "Default — faqat «bo'sh joy» (`undefined`) uchun. `null` esa «men ataylab bo'sh qoldirdim» degani, uni to'ldirishmaydi.",
      codeExample: code(
        "function hello(name = 'Mehmon') {",
        '  return name;',
        '}',
        "console.log(hello(undefined));  // 'Mehmon'",
        'console.log(hello(null));       // null',
        'console.log(hello(0));          // 0',
        "console.log(hello(''));         // ''"
      ),
      rule: "Default parametr faqat `undefined` da ishlaydi, `null`, `0`, `''` da emas.",
    },
  },
  {
    seedKey: 'js-func-003',
    topic: 'functions',
    difficulty: 2,
    text: withCode(
      "Quyidagi kod ishga tushganda nima sodir bo'ladi?",
      code('console.log(mul(2, 3));', 'var mul = function (a, b) {', '  return a * b;', '};')
    ),
    options: [
      'TypeError: mul is not a function',
      '6',
      'ReferenceError: mul is not defined',
      'undefined',
    ],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "`var mul` e'loni hoisting tufayli tepaga ko'tariladi va `undefined` bo'ladi, lekin funksiya ifodasi (function expression) faqat o'sha qatorga yetganda tayinlanadi. `mul(2, 3)` chaqirilganda `mul` hali `undefined`, ya'ni `undefined(2, 3)` chaqirilyapti va `TypeError` chiqadi.",
      whyWrong: {
        1: "Funksiya ifodasi chaqiruvdan keyin tayinlanadi, shuning uchun o'sha paytda hisoblash ishlamaydi.",
        2: "`mul` nomi `var` hoisting tufayli mavjud (qiymati `undefined`), shuning uchun xato «aniqlanmagan» emas, «funksiya emas» bo'ladi.",
        3: "`undefined` ni chop etish uchun avval chaqiruv muvaffaqiyatli bo'lishi kerak edi, ammo `undefined` ni chaqirib bo'lmaydi va xato chiqadi.",
      },
      simple:
        "Function declaration (`function mul() {}`) butunlay ko'tariladi (nomi ham, tanasi ham). Function expression (`var mul = function`) esa faqat nomi ko'tariladi, tanasi emas.",
      codeExample: code(
        'console.log(sum(2, 3));  // 5  (declaration: ishlaydi)',
        'function sum(a, b) {',
        '  return a + b;',
        '}',
        '',
        '// console.log(mul(2, 3)); // TypeError',
        'var mul = function (a, b) {',
        '  return a * b;',
        '};'
      ),
      rule: "Declaration to'liq ko'tariladi, expression esa yo'q: funksiyani chaqirishdan oldin e'lon qil.",
    },
  },
  {
    seedKey: 'js-func-004',
    topic: 'functions',
    difficulty: 3,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code('function f(a, b = 2, c) {}', 'console.log(f.length);')
    ),
    options: ['3', '1', '2', '0'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "`Function.length` xossasi birinchi default qiymatli parametrgacha turgan parametrlar sonini beradi. Bu yerda `a` dan keyin `b = 2` keladi, hisob shu yerda to'xtaydi, shuning uchun natija `1`.",
      whyWrong: {
        0: "3 — barcha parametrlar soni bo'lardi, lekin `length` default qiymatli parametrdan boshlab sanamaydi.",
        2: "`b` default qiymatga ega bo'lgani uchun sanalmaydi, `a` esa sanaladi, jami 1 ta.",
        3: "Funksiyada kamida `a` — default'siz parametr bor, shuning uchun 0 emas.",
      },
      simple:
        "`length` — «majburiy parametrlar soni» ga o'xshaydi: default qiymatli parametr uchrashishi bilan sanash to'xtaydi.",
      codeExample: code(
        'function a(x, y) {}',
        'function b(x, y = 1) {}',
        'function c(x = 1, y) {}',
        'console.log(a.length);  // 2',
        'console.log(b.length);  // 1',
        'console.log(c.length);  // 0'
      ),
      rule: "`fn.length` — birinchi default parametrgacha bo'lgan parametrlar soni.",
    },
  },

  // ======================= CLOSURES =======================
  {
    seedKey: 'js-clos-001',
    topic: 'closures',
    difficulty: 1,
    text: 'Closure (yopilma) nima?',
    options: [
      "Funksiyani tashqaridan chaqirib bo'lmaydigan qilish uchun kalit so'z",
      "Faqat `setTimeout` ichida ishlaydigan maxsus funksiya turi",
      "Funksiya tugagach, uning o'zgaruvchilarini darhol o'chiradigan mexanizm",
      "Funksiyaning o'zi yaratilgan scope'dagi o'zgaruvchilarni eslab qolishi",
    ],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "Closure — funksiya va u yaratilgan joydagi (lexical scope) o'zgaruvchilar birikmasi. Ichki funksiya tashqi funksiya ishini tugatgandan keyin ham tashqi o'zgaruvchilarga murojaat qila oladi.",
      whyWrong: {
        0: "Closure kalit so'z emas, bu tilning ishlash tamoyili. Funksiyani yashirish uchun u maxsus belgilanmaydi.",
        1: "Closure har qanday funksiyada, jumladan oddiy chaqiruvlarda ham mavjud, faqat `setTimeout` ga bog'liq emas.",
        2: "Aksincha: ichki funksiya havola qilib turgan o'zgaruvchilar xotirada saqlanib qoladi.",
      },
      simple:
        "Closure — funksiyaning «ryukzagi»: u qayerda tug'ilgan bo'lsa, o'sha joydagi kerakli narsalarni o'zi bilan olib yuradi.",
      codeExample: code(
        'function outer() {',
        "  const message = 'Salom';",
        '  return function inner() {',
        '    return message;   // outer tugagan, lekin message esda',
        '  };',
        '}',
        'const fn = outer();',
        "console.log(fn());   // 'Salom'"
      ),
      rule: "Closure = funksiya + u tug'ilgan joydagi o'zgaruvchilar.",
    },
  },
  {
    seedKey: 'js-clos-002',
    topic: 'closures',
    difficulty: 2,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        'function makeCounter() {',
        '  let count = 0;',
        '  return function () {',
        '    count++;',
        '    return count;',
        '  };',
        '}',
        'const c1 = makeCounter();',
        'const c2 = makeCounter();',
        'console.log(c1(), c1(), c2());'
      )
    ),
    options: ['1 2 1', '1 2 3', '1 1 1', '0 1 0'],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "`makeCounter` har chaqirilganda yangi `count` o'zgaruvchisi va yangi ichki funksiya yaratadi. `c1` o'zining `count` ini eslab qoladi: 1, keyin 2. `c2` esa alohida, o'zining `count` iga ega, shuning uchun uning birinchi chaqiruvi yana `1`.",
      whyWrong: {
        1: "Hisoblagichlar umumiy emas: `c1` va `c2` har biri o'z `count` ini ishlatadi, shuning uchun `c2` 3 emas, 1 dan boshlanadi.",
        2: "`count` har safar nolga tushmaydi: u closure da saqlanadi va `c1` har chaqirilganda o'sadi.",
        3: "`count++` dan keyin `return count` yangi qiymatni qaytaradi (1, 2, ...), 0 ni emas.",
      },
      simple:
        "Har bir `makeCounter()` chaqiruvi alohida «ryukzak» beradi. Ikki hisoblagich bir-biriga aralashmaydi.",
      codeExample: code(
        'const a = makeCounter();',
        'const b = makeCounter();',
        "a(); a();                 // a ning count i: 2",
        "console.log(b());         // 1  (b ning count i alohida)"
      ),
      rule: "Har bir closure o'zining o'zgaruvchilar nusxasiga ega.",
    },
  },
  {
    seedKey: 'js-clos-003',
    topic: 'closures',
    difficulty: 2,
    text: withCode(
      "Quyidagi kod konsolga nimalarni chiqaradi (ketma-ket)?",
      code(
        'for (var i = 0; i < 3; i++) {',
        '  setTimeout(() => console.log(i), 0);',
        '}'
      )
    ),
    options: ['0 1 2', '3 3 3', '2 2 2', '0 0 0'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "`var` funksiya (bu yerda global) scope'ida bitta `i` o'zgaruvchisini yaratadi. Hamma `setTimeout` callback'lari aynan shu bitta `i` ga havola qiladi. Callback'lar sikl tugagandan keyin ishlaydi, o'sha paytda `i` allaqachon 3 ga teng.",
      whyWrong: {
        0: "Bu `let` bilan yozilganda chiqardi, chunki `let` har iteratsiya uchun yangi `i` yaratadi. `var` da esa `i` bitta.",
        2: "Sikl `i` 3 bo'lganda to'xtaydi, ya'ni oxirgi qiymat 3, 2 emas.",
        3: "`i` ning boshlang'ich qiymati 0, lekin callback'lar ishlaganda u allaqachon o'zgargan.",
      },
      simple:
        "Hamma callback'lar bitta «daftar»ga qarab turibdi. Ular o'qiganda daftarda allaqachon oxirgi son (3) yozilgan.",
      codeExample: code(
        '// Yechim 1: let (har iteratsiyaga alohida i)',
        'for (let i = 0; i < 3; i++) {',
        '  setTimeout(() => console.log(i), 0);   // 0 1 2',
        '}',
        '',
        '// Yechim 2: IIFE bilan qiymatni qulflash',
        'for (var j = 0; j < 3; j++) {',
        '  ((k) => setTimeout(() => console.log(k), 0))(j);',
        '}'
      ),
      rule: "Siklda closure kerak bo'lsa, `var` emas, `let` ishlat.",
    },
  },
  {
    seedKey: 'js-clos-004',
    topic: 'closures',
    difficulty: 3,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        'const bank = (function () {',
        '  let balance = 100;',
        '  return {',
        '    deposit(n) {',
        '      balance += n;',
        '      return balance;',
        '    },',
        '    getBalance() {',
        '      return balance;',
        '    },',
        '  };',
        '})();',
        '',
        'bank.deposit(50);',
        'console.log(bank.balance, bank.getBalance());'
      )
    ),
    options: ['100 150', '150 150', 'undefined 150', 'undefined 100'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "`balance` IIFE funksiyasining ichki (private) o'zgaruvchisi, u qaytarilgan obyektning xossasi emas. Shuning uchun `bank.balance` — `undefined`. `deposit` va `getBalance` esa closure orqali shu o'zgaruvchiga kira oladi: `deposit(50)` uni 150 ga o'zgartirgan, `getBalance()` 150 qaytaradi.",
      whyWrong: {
        0: "`bank.balance` obyektda xossa sifatida mavjud emas, shuning uchun uning qiymati `100` emas, `undefined`.",
        1: "`bank.balance` ni to'g'ridan-to'g'ri o'qib bo'lmaydi: u closure ichida yashirin. Faqat metodlar orqali kirish mumkin.",
        3: "`getBalance()` 100 emas, 150 qaytaradi, chunki `deposit(50)` o'zgartirishni saqlab qo'ygan.",
      },
      simple:
        "Bu seyf kabi: ichidagi pulni (`balance`) faqat berilgan eshiklar (`deposit`, `getBalance`) orqali ko'rish va o'zgartirish mumkin, to'g'ridan-to'g'ri qo'l tekkizib bo'lmaydi.",
      codeExample: code(
        'function createUser() {',
        "  let password = 'secret';          // tashqaridan ko'rinmaydi",
        '  return {',
        '    check: (p) => p === password,',
        '  };',
        '}',
        'const u = createUser();',
        'console.log(u.password);            // undefined',
        "console.log(u.check('secret'));     // true"
      ),
      rule: "Closure yordamida private (yashirin) ma'lumot yaratish mumkin.",
    },
  },

  // ======================= this KALIT SO'ZI =======================
  {
    seedKey: 'js-this-001',
    topic: 'this-keyword',
    difficulty: 1,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        'const user = {',
        "  name: 'Ali',",
        '  hi() {',
        "    return 'Salom, ' + this.name;",
        '  },',
        '};',
        'console.log(user.hi());'
      )
    ),
    options: ['Salom, Ali', 'Salom, undefined', 'TypeError', 'Salom, user'],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "Metod `user.hi()` ko'rinishida, ya'ni nuqta orqali chaqirilganda, `this` nuqtadan oldingi obyektga (`user`) teng bo'ladi. Shuning uchun `this.name` — `'Ali'`.",
      whyWrong: {
        1: "`undefined` `this` obyektga bog'lanmagan paytda chiqardi, bu yerda esa metod `user.` orqali chaqirilgan.",
        2: "`this` `user` obyektiga ishora qiladi va undan `name` o'qish xato bermaydi.",
        3: "`this.name` obyektning nomini (`user`) emas, uning `name` xossasini qaytaradi.",
      },
      simple: "`this` — «kim chaqirdi?» degan savolga javob. Nuqtadan oldingi so'z — chaqiruvchi.",
      codeExample: code(
        "const a = { n: 'A', who() { return this.n; } };",
        'const b = { n: \'B\', who: a.who };',
        "console.log(a.who());  // 'A'",
        "console.log(b.who());  // 'B'  (chaqiruvchi o'zgardi)"
      ),
      rule: "Metod chaqiruvida `this` — nuqtadan oldingi obyekt.",
    },
  },
  {
    seedKey: 'js-this-002',
    topic: 'this-keyword',
    difficulty: 2,
    text: withCode(
      "Quyidagi kod Node.js moduli (CommonJS) ichida ishlaydi. Nima chiqadi?",
      code(
        'const user = {',
        "  name: 'Ali',",
        '  hi: () => this.name,',
        '};',
        'console.log(user.hi());'
      )
    ),
    options: ['Ali', 'undefined', 'TypeError', 'null'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "Arrow function o'zining `this` iga ega emas, u `this` ni tashqi (lexical) scope'dan oladi. Obyekt literali scope hosil qilmaydi, shuning uchun tashqi scope — modul darajasi, u yerda `this` bo'sh obyekt `{}` (`module.exports`). Unda `name` xossasi yo'q, natija `undefined`.",
      whyWrong: {
        0: "Arrow function `this` ni `user` obyektidan olmaydi, chunki u chaqirilgan joyga emas, yozilgan joyga qaraydi.",
        2: "Modul darajasida `this` — bo'sh obyekt, undan mavjud bo'lmagan xossani o'qish `undefined` beradi, xato bermaydi.",
        3: "Mavjud bo'lmagan xossa `null` emas, `undefined` qaytaradi.",
      },
      simple:
        "Arrow function «o'z fikri yo'q» funksiya: `this` uchun tashqaridagi qo'shnisiga qaraydi. Shuning uchun obyekt metodlarida oddiy `method() {}` yozuvi yaxshiroq.",
      codeExample: code(
        'const user = {',
        "  name: 'Ali',",
        "  regular() { return this.name; },   // 'Ali'",
        '  arrow: () => this.name,            // undefined (tashqi this)',
        '};',
        'console.log(user.regular(), user.arrow());'
      ),
      rule: "Obyekt metodiga arrow function yozma: u `this` ni o'zi yozilgan tashqi scope'dan oladi.",
    },
  },
  {
    seedKey: 'js-this-003',
    topic: 'this-keyword',
    difficulty: 2,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        'class User {',
        '  constructor() {',
        "    this.name = 'Ali';",
        '  }',
        '  hi() {',
        '    return this.name;',
        '  }',
        '}',
        '',
        'const u = new User();',
        'const fn = u.hi;',
        'console.log(fn());'
      )
    ),
    options: ['Ali', 'undefined', 'TypeError', 'null'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "`fn = u.hi` metodni obyektdan ajratib oladi. `fn()` esa oddiy funksiya sifatida chaqiriladi, ya'ni nuqtadan oldin obyekt yo'q va `this` yo'qoladi (lost this). Class ichidagi kod doim strict mode da ishlaydi, strict mode da bunday `this` `undefined` bo'ladi, `undefined.name` esa `TypeError` beradi.",
      whyWrong: {
        0: "Metod `u` obyektidan ajratib olingan, shuning uchun `this` endi `u` emas.",
        1: "Strict bo'lmagan oddiy funksiyada `this` global obyekt bo'lardi va `name` `undefined` chiqarardi. Class esa strict mode da, u yerda `this` o'zi `undefined`, shuning uchun xossaga murojaat xatoga olib keladi.",
        3: "`this` `undefined` bo'lgani uchun xossani o'qishga urinish xato beradi, `null` qaytmaydi.",
      },
      simple:
        "Metodni obyektdan «uzib» olsangiz, u «kim chaqirdi?» degan savolga javob topolmaydi.",
      codeExample: code(
        "const user = { name: 'Ali', hi() { return this.name; } };",
        'const fn2 = user.hi.bind(user);   // this ni qo\'lda bog\'lash',
        "console.log(fn2());               // 'Ali'"
      ),
      rule: "Metodni obyektdan ajratsang, `this` yo'qoladi: `bind` yoki arrow function ishlat.",
    },
  },
  {
    seedKey: 'js-this-004',
    topic: 'this-keyword',
    difficulty: 3,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        'function show() {',
        '  return this.v;',
        '}',
        'const bound = show.bind({ v: 10 });',
        'console.log(bound.call({ v: 20 }));'
      )
    ),
    options: ['20', 'undefined', 'TypeError', '10'],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "`bind` yangi funksiya yaratadi va unda `this` ni abadiy `{ v: 10 }` ga qulflaydi. Keyin `call` yoki `apply` bilan boshqa `this` berish bunga ta'sir qilmaydi: bog'langan funksiyaning `this` i o'zgarmaydi.",
      whyWrong: {
        0: "`call` oddiy funksiyada `this` ni almashtiradi, lekin `bind` bilan bog'langan funksiyada emas.",
        1: "`this` bog'langan va unda `v` xossasi bor (10), shuning uchun `undefined` chiqmaydi.",
        2: "Hech qanday xato yo'q: `bound` oddiy funksiya, uni `call` bilan chaqirish mumkin, faqat `this` o'zgarmaydi.",
      },
      simple:
        "`bind` — `this` ni «yelimlab qo'yish». Yelim qotgandan keyin uni boshqa narsaga ko'chirib bo'lmaydi.",
      codeExample: code(
        'function hi() { return this.n; }',
        "const a = hi.bind({ n: 'A' });",
        "console.log(a());                  // 'A'",
        "console.log(a.call({ n: 'B' }));   // 'A'  (o'zgarmadi)",
        "console.log(hi.call({ n: 'B' }));  // 'B'  (bind'siz funksiya)"
      ),
      rule: "`bind` qilingan funksiyaning `this` ini `call`/`apply` ham o'zgartira olmaydi.",
    },
  },

  // ======================= MASSIVLAR =======================
  {
    seedKey: 'js-arr-001',
    topic: 'arrays',
    difficulty: 1,
    text: "Quyidagi massiv metodlaridan qaysi biri asl massivni o'zgartiradi (mutate qiladi)?",
    options: ['`map`', '`push`', '`filter`', '`slice`'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "`push` massivning oxiriga element qo'shadi va asl massivning o'zini o'zgartiradi (mutation). Natijada massiv uzunligi ham o'zgaradi.",
      whyWrong: {
        0: "`map` har bir elementdan yangi massiv hosil qiladi, asl massiv o'zgarmaydi.",
        2: "`filter` shartga mos elementlardan yangi massiv qaytaradi, asl massivga tegmaydi.",
        3: "`slice` massivning bir qismi nusxasini qaytaradi, asl massivni o'zgartirmaydi. (Uni `splice` bilan adashtirmang.)",
      },
      simple:
        "`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse` asl massivni o'zgartiradi. `map`, `filter`, `slice`, `concat` esa yangi massiv beradi.",
      codeExample: code(
        'const a = [1, 2, 3];',
        'const b = a.map((n) => n * 2);',
        "console.log(a, b);   // [1, 2, 3] [2, 4, 6]  (a o'zgarmadi)",
        '',
        'a.push(4);',
        "console.log(a);      // [1, 2, 3, 4]  (a o'zgardi)"
      ),
      rule: "`push/pop/splice/sort/reverse` mutate qiladi; `map/filter/slice` qilmaydi.",
    },
  },
  {
    seedKey: 'js-arr-002',
    topic: 'arrays',
    difficulty: 2,
    text: withCode('Quyidagi kod nima chiqaradi?', code('console.log([10, 9, 1].sort());')),
    options: ['[1, 9, 10]', '[10, 9, 1]', '[1, 10, 9]', '[9, 10, 1]'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "`sort()` standart holatda elementlarni satrga aylantirib, matn tartibida (lexicographic) solishtiradi. Satr sifatida `'1'` < `'10'` < `'9'`: `'10'` `'1'` bilan boshlangani uchun `'9'` dan oldin keladi. Natija: `[1, 10, 9]`.",
      whyWrong: {
        0: "Bu raqamli tartib, u uchun solishtirish funksiyasi kerak: `sort((a, b) => a - b)`. Standart `sort()` raqamlarni raqam sifatida solishtirmaydi.",
        1: "Bu tartib teskari (kamayish bo'yicha), `sort()` esa o'sish tartibida ishlaydi.",
        3: "Bunday tartib hech qaysi qoidaga mos kelmaydi: matn tartibida `'1'` boshida, `'9'` oxirida turadi.",
      },
      simple:
        "Standart `sort()` — lug'atdagi alifbo tartibi kabi: raqamlarni ham «so'z» deb hisoblaydi.",
      codeExample: code(
        'console.log([10, 9, 1].sort());                  // [1, 10, 9]',
        'console.log([10, 9, 1].sort((a, b) => a - b));  // [1, 9, 10]',
        'console.log([10, 9, 1].sort((a, b) => b - a));  // [10, 9, 1]'
      ),
      rule: "Raqamlarni saralashda doim `sort((a, b) => a - b)` yoz.",
    },
  },
  {
    seedKey: 'js-arr-003',
    topic: 'arrays',
    difficulty: 2,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code('const result = [1, 2, 3].forEach((n) => n * 2);', 'console.log(result);')
    ),
    options: ['[2, 4, 6]', '[1, 2, 3]', '6', 'undefined'],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "`forEach` hech narsa qaytarmaydi, ya'ni har doim `undefined`. U faqat har bir element uchun funksiyani bajaradi (yon ta'sir uchun). Natija kerak bo'lsa `map` ishlatiladi.",
      whyWrong: {
        0: "Aynan shu natijani `map` bergan bo'lardi, `forEach` esa callback'ning qaytargan qiymatlarini yig'maydi.",
        1: "`forEach` asl massivni ham qaytarmaydi.",
        2: "`forEach` natijalarni qo'shmaydi; yig'ish uchun `reduce` kerak.",
      },
      simple:
        "`forEach` — «har biri uchun shuni qil», lekin javob yig'maydi. `map` — «har birini o'zgartirib, yangi ro'yxat ber».",
      codeExample: code(
        'const nums = [1, 2, 3];',
        'const doubled = nums.map((n) => n * 2);',
        'console.log(doubled);                    // [2, 4, 6]',
        '',
        'nums.forEach((n) => console.log(n));     // 1, 2, 3 ni chop etadi',
        'console.log(nums.forEach((n) => n));     // undefined'
      ),
      rule: "Yangi massiv kerak bo'lsa — `map`, faqat harakat kerak bo'lsa — `forEach`.",
    },
  },
  {
    seedKey: 'js-arr-004',
    topic: 'arrays',
    difficulty: 3,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code('console.log([NaN].indexOf(NaN), [NaN].includes(NaN));')
    ),
    options: ['-1 true', '0 true', '-1 false', '0 false'],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "`indexOf` elementlarni qat'iy tenglik (`===`) bilan solishtiradi, `NaN === NaN` esa `false`, shuning uchun topolmaydi va `-1` qaytaradi. `includes` esa boshqa algoritm (SameValueZero) ishlatadi, unda `NaN` o'ziga teng hisoblanadi, shuning uchun `true`.",
      whyWrong: {
        1: "`indexOf` `NaN` ni topa olmaydi, chunki `NaN === NaN` — `false`. U `0` emas, `-1` qaytaradi.",
        2: "`includes` `NaN` ni to'g'ri topadi (SameValueZero), shuning uchun `false` emas, `true`.",
        3: "Ikkala metod ham noto'g'ri berilgan: `indexOf` — `-1`, `includes` — `true`.",
      },
      simple:
        "`NaN` — «o'ziga ham teng emas» yagona qiymat. `indexOf` bu qoidaga bo'ysunadi, `includes` esa `NaN` ni maxsus taniydi.",
      codeExample: code(
        'console.log(NaN === NaN);          // false',
        'console.log(Number.isNaN(NaN));    // true',
        'console.log([NaN].indexOf(NaN));   // -1',
        'console.log([NaN].includes(NaN));  // true'
      ),
      rule: "Massivda `NaN` qidirsang, `indexOf` emas, `includes` ishlat.",
    },
  },

  // ======================= OBYEKTLAR =======================
  {
    seedKey: 'js-obj-001',
    topic: 'objects',
    difficulty: 1,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code('const { a, b } = { a: 1, b: 2, c: 3 };', 'console.log(a + b);')
    ),
    options: ['6', 'NaN', '3', '12'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "Destructuring obyektdan nomi bo'yicha qiymatlarni ajratib oladi: `a` = 1, `b` = 2. `c` olinmaydi. Keyin `a + b` — oddiy qo'shish: `3`.",
      whyWrong: {
        0: "6 bo'lishi uchun `c` ham qo'shilishi kerak edi, lekin `c` destructuring'da olinmagan.",
        1: "`NaN` chiqishi uchun qiymatlardan biri son bo'lmasligi kerak edi, lekin `a` va `b` aniq sonlar.",
        3: "`12` satr birlashtirish natijasi bo'lardi; bu yerda qiymatlar son, shuning uchun qo'shiladi.",
      },
      simple:
        "Destructuring — obyektdan kerakli xossalarni alohida o'zgaruvchilarga ajratib olish: `{ a, b }` — «menga faqat a va b kerak».",
      codeExample: code(
        "const user = { name: 'Ali', age: 20, city: 'Toshkent' };",
        'const { name, city } = user;',
        "console.log(name, city);   // 'Ali' 'Toshkent'",
        '',
        "// nomini o'zgartirish va default qiymat:",
        "const { age: yosh, role = 'student' } = user;",
        "console.log(yosh, role);   // 20 'student'"
      ),
      rule: "`const { x, y } = obj` — x va y xossalarini nomi bo'yicha ajratib oladi.",
    },
  },
  {
    seedKey: 'js-obj-002',
    topic: 'objects',
    difficulty: 1,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        "const p1 = { name: 'Ali' };",
        'const p2 = p1;',
        "p2.name = 'Vali';",
        'console.log(p1.name);'
      )
    ),
    options: ['Ali', 'undefined', 'TypeError', 'Vali'],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "Obyektlar havola (reference) orqali uzatiladi. `const p2 = p1` obyektning nusxasini emas, xotiradagi o'sha obyektga havolani nusxalaydi. `p1` va `p2` bitta obyektga qaraydi, shuning uchun `p2.name` ni o'zgartirsak, `p1.name` ham o'zgaradi.",
      whyWrong: {
        0: "`'Ali'` bo'lishi uchun `p2` alohida nusxa bo'lishi kerak edi, lekin u shu obyektning o'ziga ishora qiladi.",
        1: "`name` xossasi mavjud, u shunchaki yangi qiymat oldi.",
        2: "`const` faqat o'zgaruvchiga qayta tayinlashni taqiqlaydi, obyekt xossasini o'zgartirishni emas.",
      },
      simple:
        "Ikki kishi bitta Google Doc ga havola oldi: biri o'zgartirsa, ikkinchisi ham o'zgarishni ko'radi.",
      codeExample: code(
        'const a = { n: 1 };',
        'const b = a;            // havola nusxasi',
        'const c = { ...a };     // yangi obyekt (nusxa)',
        'b.n = 2;',
        'console.log(a.n, c.n);  // 2 1'
      ),
      rule: "Obyekt va massiv havola bilan uzatiladi: `=` nusxa olmaydi.",
    },
  },
  {
    seedKey: 'js-obj-003',
    topic: 'objects',
    difficulty: 2,
    text: withCode(
      'Quyidagi kod nima chiqaradi?',
      code(
        'const a = { info: { age: 20 } };',
        'const b = { ...a };',
        'b.info.age = 30;',
        'console.log(a.info.age);'
      )
    ),
    options: ['30', '20', 'undefined', 'TypeError'],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "Spread (`...`) faqat shallow copy (yuza nusxa) yaratadi: tashqi obyekt yangi bo'ladi, lekin ichki obyekt (`info`) nusxalanmaydi, ikkala obyektda ham bir xil `info` ga havola qoladi. Shuning uchun `b.info.age` ni o'zgartirish `a.info.age` ga ham ta'sir qiladi.",
      whyWrong: {
        1: "20 bo'lishi uchun ichki obyekt ham nusxalangan (deep copy) bo'lishi kerak edi, spread esa buni qilmaydi.",
        2: "`info` va `age` mavjud, qiymat shunchaki yangilangan.",
        3: "Ichki obyektni o'zgartirish hech qanday xato keltirib chiqarmaydi.",
      },
      simple:
        "Uyning nusxasini oldingiz, lekin ichidagi muzlatgich (ichki obyekt) bitta qoldi. Birining muzlatgichga qo'ygani ikkinchisida ham ko'rinadi.",
      codeExample: code(
        'const a = { info: { age: 20 } };',
        'const deep = structuredClone(a);   // deep copy',
        'deep.info.age = 30;',
        "console.log(a.info.age);           // 20 (o'zgarmadi)"
      ),
      rule: "Spread va `Object.assign` — shallow copy; to'liq nusxa uchun `structuredClone`.",
    },
  },
  {
    seedKey: 'js-obj-004',
    topic: 'objects',
    difficulty: 3,
    text: withCode(
      "Strict mode yoqilmagan oddiy kodda nima chiqadi?",
      code(
        'const obj = Object.freeze({ nested: { v: 1 } });',
        'obj.nested.v = 2;',
        'obj.x = 5;',
        'console.log(obj.nested.v, obj.x);'
      )
    ),
    options: ['2 5', '2 undefined', '1 undefined', 'TypeError'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "`Object.freeze` faqat shallow (birinchi daraja) muzlatadi: `obj` ga yangi xossa qo'shib bo'lmaydi (strict bo'lmagan rejimda xato bermay e'tiborga olinmaydi), lekin ichki `nested` obyekti muzlatilmagan, shuning uchun `v` 2 bo'ladi. Natija: `2 undefined`.",
      whyWrong: {
        0: "`obj.x = 5` muzlatilgan obyektda bajarilmaydi, shuning uchun `obj.x` 5 emas.",
        2: "Ichki obyekt muzlamagani uchun `v` 1 emas, 2 ga o'zgaradi.",
        3: "Strict mode yoqilmagan rejimda muzlatilgan obyektga yozish xato bermaydi, jimgina e'tiborga olinmaydi. (Strict mode da `obj.x = 5` `TypeError` bergan bo'lardi.)",
      },
      simple:
        "`freeze` faqat tashqi «eshik»ni qulflaydi, ichkaridagi xonalarning (ichki obyektlar) eshigi ochiq qoladi.",
      codeExample: code(
        "const cfg = Object.freeze({ db: { host: 'a' } });",
        "cfg.db.host = 'b';          // ishlaydi (ichki muzlamagan)",
        "console.log(cfg.db.host);   // 'b'",
        '',
        "Object.freeze(cfg.db);      // ichkini ham alohida muzlatish",
        "cfg.db.host = 'c';          // e'tiborga olinmaydi",
        "console.log(cfg.db.host);   // 'b'"
      ),
      rule: "`Object.freeze` shallow: ichki obyektlarni alohida muzlatish kerak.",
    },
  },

  // ======================= ASINXRON DASTURLASH =======================
  {
    seedKey: 'js-async-001',
    topic: 'async',
    difficulty: 1,
    text: "Promise qanday holatlarda (state) bo'lishi mumkin?",
    options: [
      'open, closed, done',
      'waiting, success, error',
      'start, running, finished',
      'pending, fulfilled, rejected',
    ],
    correctIndex: 3,
    explanation: {
      whyCorrect:
        "Promise uchta holatdan birida bo'ladi: `pending` (kutilmoqda, hali natija yo'q), `fulfilled` (muvaffaqiyatli bajarildi) yoki `rejected` (xato bilan tugadi). Bajarilgan yoki rad etilgan promise holati endi o'zgarmaydi (settled).",
      whyWrong: {
        0: "Bunday holatlar Promise spetsifikatsiyasida yo'q.",
        1: "Ma'nosi yaqin, lekin JavaScript'dagi rasmiy nomlar boshqa: `pending`, `fulfilled`, `rejected`.",
        2: "Promise'da `running` yoki `finished` degan holatlar yo'q.",
      },
      simple:
        "Promise — buyurtma kabi: avval «tayyorlanmoqda» (pending), keyin yoki «yetkazildi» (fulfilled), yoki «bekor qilindi» (rejected).",
      codeExample: code(
        'const ok = Promise.resolve(1);                 // fulfilled',
        "const bad = Promise.reject(new Error('x'));    // rejected",
        'bad.catch(() => {});                           // xatoni ushlash',
        'const wait = new Promise(() => {});            // pending (tugamaydi)'
      ),
      rule: "Promise: `pending` → `fulfilled` yoki `rejected`, so'ng o'zgarmaydi.",
    },
  },
  {
    seedKey: 'js-async-002',
    topic: 'async',
    difficulty: 2,
    text: withCode(
      "Quyidagi kod konsolga nimalarni chiqaradi (ketma-ket)?",
      code(
        "console.log('1');",
        "setTimeout(() => console.log('2'), 0);",
        "Promise.resolve().then(() => console.log('3'));",
        "console.log('4');"
      )
    ),
    options: ['1 4 3 2', '1 2 3 4', '1 4 2 3', '1 3 4 2'],
    correctIndex: 0,
    explanation: {
      whyCorrect:
        "Avval sinxron kod bajariladi: `1`, keyin `4`. So'ng event loop navbatlarni ko'radi: microtask queue (Promise `.then`) macrotask queue (`setTimeout`) dan oldin bajariladi, shuning uchun `3`, undan keyin `2`. Tartib: 1 4 3 2.",
      whyWrong: {
        1: "Kod yozilgan tartibda bajarilmaydi: `setTimeout` va `.then` sinxron kod tugagandan keyin ishlaydi.",
        2: "`setTimeout` 0 ms bo'lsa ham u macrotask va Promise (microtask) dan keyin ishlaydi.",
        3: "`3` sinxron kod (`4`) dan oldin chiqmaydi: `.then` callback'i hozirgi sinxron kod tugaguncha kutadi.",
      },
      simple:
        "Navbat: avval hozirgi ish (sinxron), keyin «shoshilinch» microtask'lar (Promise), eng oxirida oddiy macrotask'lar (setTimeout).",
      codeExample: code(
        "setTimeout(() => console.log('macro'), 0);",
        "Promise.resolve().then(() => console.log('micro'));",
        "console.log('sync');",
        '// sync -> micro -> macro'
      ),
      rule: "Tartib: sinxron → microtask (Promise) → macrotask (setTimeout).",
    },
  },
  {
    seedKey: 'js-async-003',
    topic: 'async',
    difficulty: 2,
    text: withCode(
      'Quyidagi kod nima chiqaradi (Node.js konsolida)?',
      code('async function f() {', '  return 5;', '}', 'console.log(f());')
    ),
    options: ['5', 'Promise { 5 }', 'undefined', 'Promise { <pending> }'],
    correctIndex: 1,
    explanation: {
      whyCorrect:
        "`async` funksiya qanday qiymat qaytarmasin, natija har doim Promise bo'ladi. `return 5` bo'lsa, Promise darhol `5` bilan fulfilled holatda yaratiladi, shuning uchun Node.js konsolda `Promise { 5 }` ni ko'rsatadi.",
      whyWrong: {
        0: "Oddiy qiymat olish uchun `await f()` yoki `f().then(...)` kerak. `f()` ning o'zi Promise qaytaradi.",
        2: "`async` funksiya `undefined` qaytarmaydi: `return 5` bor, ammo u Promise ichiga o'raladi.",
        3: "`pending` — natija hali tayyor bo'lmagan holat. Bu yerda funksiya ichida `await` yo'q, u darhol tugaydi va Promise fulfilled bo'ladi.",
      },
      simple:
        "`async` funksiyaning qaytishini «paketga o'rab» beradi. Paketni ochish uchun `await` yoki `.then` kerak.",
      codeExample: code(
        'async function f() { return 5; }',
        'f().then((v) => console.log(v));   // 5',
        '',
        '(async () => {',
        '  const v = await f();',
        '  console.log(v);                  // 5',
        '})();'
      ),
      rule: "`async` funksiya har doim Promise qaytaradi.",
    },
  },
  {
    seedKey: 'js-async-004',
    topic: 'async',
    difficulty: 3,
    text: withCode(
      "Quyidagi kod konsolga nimalarni chiqaradi (ketma-ket)?",
      code(
        'async function f() {',
        '  try {',
        "    return 'try';",
        '  } finally {',
        "    console.log('finally');",
        '  }',
        '}',
        'f().then(console.log);'
      )
    ),
    options: ['try finally', 'finally', 'finally try', 'try'],
    correctIndex: 2,
    explanation: {
      whyCorrect:
        "`return 'try'` bajarilishi bilan funksiya qiymatni qaytarishga tayyorlanadi, lekin `finally` bloki har holda funksiyadan chiqishdan oldin ishlaydi va `'finally'` ni chop etadi. Funksiya Promise qaytargani uchun `'try'` qiymati keyinroq `.then` orqali olinadi va u ham chop etiladi. Tartib: `finally`, so'ng `try`.",
      whyWrong: {
        0: "`'try'` `.then` ichida chop etiladi, u esa `finally` dan keyin ishlaydi.",
        1: "`.then(console.log)` qaytgan `'try'` qiymatini ham chop etadi, shuning uchun faqat `finally` chiqmaydi.",
        3: "`finally` bloki `return` dan keyin ham albatta bajariladi, shuning uchun faqat `try` chiqmaydi.",
      },
      simple:
        "`finally` — «nima bo'lsa ham, chiqishdan oldin shuni qil» bloki. `return` ham uni to'xtata olmaydi.",
      codeExample: code(
        'function g() {',
        '  try {',
        "    return 'A';",
        '  } finally {',
        "    console.log('tozalash');   // avval shu chop etiladi",
        '  }',
        '}',
        "console.log(g());              // 'tozalash', keyin 'A'"
      ),
      rule: "`finally` har doim ishlaydi, hatto `return` dan keyin ham.",
    },
  },
];

// Hamma savol bir yo'nalishga (javascript) tegishli
module.exports = questions.map((q) => ({ category: 'javascript', ...q }));
