# NestJS

@topic modules | Modullar | Module, imports, exports.
@topic controllers | Controllerlar | Marshrut, parametr va javob.
@topic providers | Provider va DI | Injectable, scope, custom provider.
@topic validation | DTO va validatsiya | Pipe, ValidationPipe, DTO.
@topic lifecycle | Guard, Interceptor, Filter | So'rov hayot sikli.

## nest-mod-001 | modules | 1
`@Module()` dagi `controllers` va `providers` farqi nima?
+ Controller so'rovni qabul qiladi, provider biznes mantiqni bajaradi :: Controller yupqa bo'ladi va ishni service'ga topshiradi.
- Controller bazaga yozadi, provider so'rovni qabul qiladi :: Vazifalar almashib qolgan.
- Controller faqat test uchun, provider production uchun :: Ikkalasi ham ilovada ishlaydi.
- Ular orasida farq yo'q, nomlari boshqacha :: Nest ularni turlicha ro'yxatdan o'tkazadi.
> Controller: kirish. Service: mantiq.

## nest-mod-002 | modules | 2
`OrdersModule` ga `UsersService` kerak. U `UsersModule` da turibdi. Nima qilinadi?
+ `UsersModule` uni eksport qiladi va import qilinadi :: `UsersModule` da `exports`, `OrdersModule` da `imports` yoziladi. Provider standart holatda faqat o'z modulida ko'rinadi.
- `UsersService` ikkala modulning `providers` iga yoziladi :: Unda ikkita alohida nusxa yaratiladi.
- `OrdersModule` `UsersService` ni `controllers` ga qo'shadi :: Service controller emas.
- Hech narsa, hamma service'lar global ko'rinadi :: Global bo'lishi uchun `@Global()` kerak.
> Ulashish: `exports` + `imports`.

## nest-mod-003 | modules | 3
Ikki modul bir-birini import qiladi va Nest ishga tushmayapti. Asosiy yechim qaysi?
+ Umumiy qismni alohida modulga ajratish kerak :: `forwardRef()` faqat vaqtincha yordam beradi. Aylanma bog'liqlik modullar chegarasi noto'g'ri ekanini ko'rsatadi.
- Ikkala modulga `@Global()` qo'yish kifoya :: Global bo'lish aylanma importni yo'qotmaydi.
- Bitta modulni `async` qilib e'lon qilish kifoya :: Modul klassi bunday e'lon qilinmaydi.
- Modullarni bitta faylga yozish kifoya :: Bog'liqlik baribir aylanma bo'lib qoladi.
> Aylanma bog'liqlik = umumiy qismni uchinchi modulga chiqar.

## nest-mod-004 | modules | 2
`ConfigModule.forRoot({ isGlobal: true })` nima beradi?
+ `ConfigService` ni har modulda import qilmaslikni :: Global modul eksportlari butun ilovada ko'rinadi.
- `.env` faylini avtomatik yaratib berishni :: U faylni o'qiydi, yaratmaydi.
- Sozlamalarni brauzerga uzatishni :: U faqat serverda ishlaydi.
- Sozlamalarni bazada saqlashni :: Manba odatda muhit o'zgaruvchilari.
> Global modulni faqat umumiy xizmatlar uchun ishlat.

## nest-ctl-001 | controllers | 1
`@Controller('users')` ichidagi `@Get(':id')` qaysi so'rovga mos?
+ `GET /users/42` :: Controller prefiksi va metod yo'li birlashadi.
- `GET /42/users` :: Prefiks har doim oldinda turadi.
- `POST /users/42` :: POST uchun `@Post()` kerak.
- `GET /users?id=42` :: Query parametri `@Query('id')` bilan olinadi.
> Yo'l = controller prefiksi + metod yo'li.

## nest-ctl-002 | controllers | 1
Route parametrini songa aylantirib oladigan yozuv qaysi?
+ `@Param('id', ParseIntPipe) id: number` :: Pipe satrni songa aylantiradi, yaroqsiz qiymatda 400 qaytaradi.
- `@Param('id') id: number` :: TypeScript turi runtime'da aylantirmaydi, sozlamasiz satr keladi.
- `@Query('id', ParseIntPipe) id: number` :: Bu query'dan o'qiydi, marshrutdan emas.
- `@Body('id', ParseIntPipe) id: number` :: Bu so'rov tanasidan o'qiydi.
> Tur yozish yetmaydi, pipe aylantiradi.

## nest-ctl-003 | controllers | 2
Controller metodi oddiy obyekt qaytarsa nima bo'ladi?
+ Nest uni JSON qilib yuboradi :: Standart status kodi 200, `@Post()` uchun esa 201.
- Mijoz bo'sh javob oladi :: Qaytgan qiymat javob tanasiga aylanadi.
- `res.json()` chaqirilmagani uchun xato chiqadi :: Standart rejimda `res` kerak emas.
- Obyekt HTML sahifaga aylantiriladi :: Buning uchun `@Render()` va shablon kerak.
> Qiymatni `return` qil, qolganini Nest bajaradi.

## nest-ctl-004 | controllers | 3
Metodga `@Res() res` qo'shildi va endi `return data` ishlamayapti. Sabab nima?
+ `@Res()` standart javob mexanizmini o'chiradi :: Javobni o'zing yuborishing kerak yoki `@Res({ passthrough: true })` yozishing kerak.
- `@Res()` faqat GET metodida ishlaydi :: U har qanday metodda ishlaydi.
- `return` controller ichida taqiqlangan :: Bu odatiy va tavsiya qilingan usul.
- `res` nomi Nest uchun band qilingan :: Parametr nomi ixtiyoriy.
> Cookie yoki sarlavha uchun `passthrough: true`.

## nest-di-001 | providers | 1
`@Injectable()` nima uchun yoziladi?
+ Klassni Nest DI konteyneri boshqara olishi uchun :: Nest uning konstruktoridagi bog'liqliklarni aniqlab, tayyor nusxani beradi.
- Klassni bazadagi jadvalga aylantirish uchun :: Bu ORM dekoratorlari ishi, masalan `@Entity()`.
- Klassni HTTP so'rovlarga ochish uchun :: Bu `@Controller()` ishi.
- Klassni faqat bir marta ishlatish uchun :: Bunday cheklov qo'ymaydi.
> `@Injectable()` + `providers` = DI orqali olish.

## nest-di-002 | providers | 2
Provider'ning standart scope'i qanday?
+ Singleton: butun ilovaga bitta nusxa :: Shuning uchun service maydonida bitta foydalanuvchi ma'lumotini saqlash xavfli.
- Request: har so'rovga yangi nusxa :: Buni `Scope.REQUEST` bilan yoqish kerak.
- Transient: har iste'molchiga yangi nusxa :: Buni `Scope.TRANSIENT` bilan yoqish kerak.
- Module: har modulga avtomatik yangi nusxa :: Eksport qilingan provider bitta nusxa bo'lib ulashiladi.
> Service'da so'rovga oid holat saqlama.

## nest-di-003 | providers | 2
Dependency injection testlarda nima foyda beradi?
+ Haqiqiy service o'rniga soxtasini berish oson bo'ladi :: `overrideProvider` yoki `useValue` bilan bazasiz test yozish mumkin.
- Testlar avtomatik yoziladi :: Testlarni o'zing yozasan.
- Testlar bazasiz umuman ishlamaydi :: Aksincha, bazani almashtirish osonlashadi.
- Test paytida controllerlar o'chirib qo'yiladi :: Ular ham test qilinishi mumkin.
> DI = almashtirish oson bog'liqlik.

## nest-di-004 | providers | 3
Asinxron ulanish tayyor bo'lgach provider yaratish uchun qaysi shakl ishlatiladi?
+ `{ provide: 'DB', useFactory: async () => connect() }` :: Nest Promise tugashini kutadi va natijani inject qiladi.
- `{ provide: 'DB', useClass: async () => connect() }` :: `useClass` klass kutadi, funksiya emas.
- `{ provide: 'DB', inject: [connect] }` :: `inject` faqat factory bog'liqliklarini sanaydi, qiymatni o'zi yaratmaydi.
- `{ provide: 'DB', useExisting: connect }` :: `useExisting` boshqa provider'ga taxallus beradi.
> Asinxron yaratish = `useFactory`.

## nest-val-001 | validation | 1
DTO nima uchun kerak?
+ Kiruvchi ma'lumotni tasvirlash uchun :: DTO uni tekshirishga ham asos bo'ladi. Klass va validatsiya dekoratorlari qaysi maydon qanday bo'lishini belgilaydi.
- Bazadagi jadvalni yaratish uchun :: Bu entity yoki sxema vazifasi.
- Foydalanuvchi parolini shifrlash uchun :: Bu service ishi, masalan bcrypt bilan.
- So'rovlarni keshlash uchun :: Kesh uchun alohida modul bor.
> DTO = so'rov shartnomasi.

## nest-val-002 | validation | 2
DTO'da `@IsEmail()` yozilgan, lekin noto'g'ri email o'tib ketyapti. Eng ehtimoliy sabab?
+ `ValidationPipe` ulanmagan :: Dekoratorlar faqat qoidani yozadi, uni pipe ishga tushiradi: `app.useGlobalPipes(new ValidationPipe())`.
- DTO `interface` emas, `class` bo'lib qolgan :: Aynan `class` kerak, `interface` runtime'da yo'qoladi.
- `@IsEmail()` faqat GET so'rovda ishlaydi :: Metodga bog'liq emas.
- Email maydoni `string` deb e'lon qilingan :: Bu to'g'ri tur.
> Dekorator + `ValidationPipe` birga ishlaydi.

## nest-val-003 | validation | 2
`new ValidationPipe({ whitelist: true })` nima qiladi?
+ DTO'da dekoratori yo'q maydonlarni olib tashlaydi :: Mijoz `isAdmin: true` kabi ortiqcha maydon yuborsa, u service'ga yetmaydi.
- Faqat ro'yxatdagi IP'lardan so'rov qabul qiladi :: Bu tarmoq cheklovi, pipe ishi emas.
- Hamma maydonlarni majburiy qiladi :: Majburiylik dekoratorlar bilan belgilanadi.
- Xatolarni mijozdan yashiradi :: Buning uchun `disableErrorMessages` bor.
> `whitelist` ortiqcha maydonni kesadi.

## nest-val-004 | validation | 3
DTO `items: ItemDto[]` maydonidagi har bir obyekt ichini tekshirish uchun nima kerak?
+ `@ValidateNested` va `@Type` :: To'liq yozuv: `@ValidateNested({ each: true })` va `@Type(() => ItemDto)`. Birinchisi ichki tekshiruvni yoqadi, ikkinchisi oddiy obyektni klass nusxasiga aylantiradi.
- Faqat `@IsArray()` :: U massiv ekanini tekshiradi, elementlar ichini emas.
- Faqat `items: ItemDto[]` turini yozish :: Massiv element turi runtime'da ma'lum emas.
- `@IsObject()` va `@IsNotEmpty()` :: Ular ichki maydonlarni tekshirmaydi.
> Ichki DTO: `@ValidateNested` + `@Type`.

## nest-life-001 | lifecycle | 1
Foydalanuvchining marshrutga ruxsati borligini hal qiladigan qism qaysi?
+ Guard :: `canActivate` `false` qaytarsa, so'rov 403 bilan to'xtaydi.
- Pipe :: U qiymatni tekshiradi va aylantiradi.
- Interceptor :: U so'rov va javob atrofida qo'shimcha ish bajaradi.
- Exception filter :: U tashlangan xatoni javobga aylantiradi.
> Ruxsat = Guard.

## nest-life-002 | lifecycle | 2
So'rov quyidagi qismlardan qaysi tartibda o'tadi?
+ Middleware, Guard, Interceptor, Pipe, Handler :: Guard pipe'dan oldin ishlaydi, shuning uchun unda DTO hali tekshirilmagan bo'ladi.
- Pipe, Guard, Middleware, Interceptor, Handler :: Middleware eng birinchi ishlaydi.
- Guard, Middleware, Pipe, Interceptor, Handler :: Middleware guard'dan oldin turadi.
- Middleware, Pipe, Interceptor, Guard, Handler :: Guard pipe va interceptor'dan oldin ishlaydi.
> Middleware, Guard, Interceptor, Pipe, Handler.

## nest-life-003 | lifecycle | 2
Hamma muvaffaqiyatli javobni `{ data: ... }` ko'rinishiga o'rash uchun nima mos?
+ Interceptor :: `next.handle().pipe(map((data) => ({ data })))` javobni bitta joyda o'zgartiradi.
- Guard :: U faqat o'tish yoki to'xtatishni hal qiladi.
- Pipe :: U kiruvchi qiymatlar bilan ishlaydi.
- Middleware :: U handler qaytargan qiymatni ko'rmaydi.
> Javobni o'zgartirish = Interceptor.

## nest-life-004 | lifecycle | 3
Service `throw new Error('topilmadi')` qiladi va mijoz 500 oladi. 404 qaytishi uchun eng sodda yo'l qaysi?
+ `throw new NotFoundException()` :: Nest'ning standart filtri `HttpException` vorislarini mos status kodiga aylantiradi.
- `return { statusCode: 404 }` :: HTTP status 200 bo'lib qoladi, faqat tana o'zgaradi.
- `throw new Error('404')` :: Oddiy `Error` har doim 500 bo'ladi.
- `console.error(404)` :: Bu faqat logga yozadi.
> Kutilgan xato uchun tayyor HTTP exception ishlat.
