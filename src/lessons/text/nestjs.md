# NestJS
Bu darslik NestJS ilovasining tuzilishini tushuntiradi: modul, controller, provider, DTO va so'rov yo'li.

## modules
NestJS ilovasi **modullarga** bo'linadi. Modul bitta bo'limga tegishli qismlarni yig'adi.

```ts
@Module({
  imports: [AuthorsModule],        // boshqa modullar
  controllers: [BooksController],  // HTTP so'rovlarni qabul qiladi
  providers: [BooksService],       // mantiq va yordamchi klasslar
  exports: [BooksService],         // boshqa modullarga ochiq
})
export class BooksModule {}
```

Provider standart holatda faqat o'z modulida ko'rinadi. Uni boshqa joyda ishlatish uchun ikki qadam kerak:
1. Egasi bo'lgan modul uni `exports` ga yozadi.
2. Kerak bo'lgan modul o'sha modulni `imports` ga yozadi.

`isGlobal: true` bilan ulangan modul (masalan, `ConfigModule`) bir marta ulanadi. Uning provider'lari hamma joyda tayyor bo'ladi.

**Aylanma bog'liqlik.** A modul B ni, B esa A ni import qilsa, Nest qaysi birini oldin yaratishni bilmaydi. Ikkalasiga kerak qismni uchinchi modulga chiqaring. `forwardRef()` ham bor, lekin u muammoni yashiradi.

! `BooksService` ni ikkinchi modulning `providers` ro'yxatiga yozish uning yangi nusxasini yaratadi. Import qiling.
> `exports` beradi, `imports` oladi.

## controllers
**Controller** manzilni metodga bog'laydi. `@Controller` dagi matn umumiy boshlanish, `@Get` va `@Post` dagi matn uning davomi.

```ts
@Controller('books')
export class BooksController {
  constructor(private readonly books: BooksService) {}

  @Get()                       // GET /books?author=3
  list(@Query('author') author?: string) {
    return this.books.list(author);
  }

  @Get(':bookId')              // GET /books/15
  one(@Param('bookId', ParseIntPipe) bookId: number) {
    return this.books.one(bookId);
  }

  @Post()                      // POST /books, javob kodi 201
  create(@Body() dto: CreateBookDto) {
    return this.books.create(dto);
  }
}
```

Manzildagi qiymat satr bo'lib keladi. `ParseIntPipe` uni songa aylantiradi, son bo'lmasa 400 qaytaradi. Faqat `: number` deb yozish yetmaydi, chunki TypeScript turi ish paytida yo'q.

Metod qaytargan obyekt yoki Promise natijasi avtomatik JSON bo'lib ketadi.

`@Res()` ni qo'shsangiz, javobni o'zingiz yuborasiz va `return` ishlamaydi. Faqat cookie yoki sarlavha kerak bo'lsa, `passthrough` yozing:

```ts
@Post('login')
login(@Res({ passthrough: true }) res: Response) {
  res.cookie('sid', 'abc', { httpOnly: true });
  return { ok: true }; // odatdagidek yuboriladi
}
```

! Controller ichida bazaga murojaat qilmang. U so'rovni oladi va service'ga uzatadi.
> Qiymatni `return` qiling, qolganini Nest bajaradi.

## providers
**Dependency injection (DI)**: klass kerakli obyektni o'zi yaratmaydi, uni tashqaridan oladi. Yaratish bilan Nest konteyneri shug'ullanadi.

```ts
@Injectable()                 // konteyner bu klassni boshqaradi
export class BooksService {
  constructor(private readonly mailer: MailerService) {} // Nest o'zi beradi
}
```

Nest har bir provider'dan bitta nusxa yaratadi va hammaga shuni beradi (**singleton**). Shuning uchun so'rovga tegishli ma'lumotni klass maydoniga yozmang, u boshqa foydalanuvchining so'roviga o'tib ketadi.

DI testni osonlashtiradi. Haqiqiy xizmat o'rniga soxtasini berasiz:

```ts
const moduleRef = await Test.createTestingModule({
  providers: [
    BooksService,
    { provide: MailerService, useValue: { send: jest.fn() } },
  ],
}).compile();
```

Provider klassdan boshqa narsa ham bo'ladi:
- `useValue`: tayyor qiymat.
- `useClass`: boshqa klass.
- `useFactory`: funksiya natijasi. U `async` bo'lsa, Nest ilovani ishga tushirishdan oldin kutadi.

```ts
{
  provide: 'REDIS',
  inject: [ConfigService],
  useFactory: async (config: ConfigService) => {
    const client = createClient({ url: config.get('REDIS_URL') });
    await client.connect();
    return client;
  },
}
// ishlatish: constructor(@Inject('REDIS') private readonly redis) {}
```

! `new BooksService()` deb yozsangiz, DI ishlamaydi va bog'liqliklar bo'sh qoladi.
> Klass so'raydi, konteyner beradi.

## validation
**DTO** (Data Transfer Object) kiruvchi ma'lumot shaklini tasvirlaydigan klass. Qoidalar dekoratorlar bilan yoziladi.

```ts
export class CreateBookDto {
  @IsString() @MinLength(2)
  title: string;

  @IsInt() @Min(1)
  pages: number;

  @IsOptional() @IsUrl()
  cover?: string;
}
```

Dekorator faqat qoidani yozib qo'yadi. Tekshirishni `ValidationPipe` bajaradi, uni bir marta ulaysiz:

```ts
// main.ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,            // DTO'da yo'q maydon olib tashlanadi
  forbidNonWhitelisted: true, // yoki 400 qaytariladi
  transform: true,            // oddiy obyekt DTO klassiga aylanadi
}));
```

`whitelist` himoya ham beradi. Mijoz `{ "title": "JS", "isAdmin": true }` yuborsa, `isAdmin` service'ga yetib bormaydi.

Ichki obyektlar o'zi tekshirilmaydi. `@Type` ularni klassga aylantiradi, `@ValidateNested` ichini tekshiradi:

```ts
export class CreateShelfDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateBookDto)
  books: CreateBookDto[];
}
```

! DTO'ni `interface` qilib yozmang. Interface ish paytida yo'qoladi va tekshirish uchun hech narsa qolmaydi.
> DTO qoidani yozadi, `ValidationPipe` tekshiradi.

## lifecycle
So'rov handler'ga yetguncha bir nechta qismdan o'tadi:

```text
So'rov -> Middleware -> Guard -> Interceptor -> Pipe -> Handler
Javob  <- Exception filter (xato bo'lsa) <- Interceptor <-
```

Har birining vazifasi:
- **Middleware**: umumiy ish, masalan log.
- **Guard**: ruxsat bormi? `true` bo'lsa o'tadi, `false` bo'lsa 403.
- **Interceptor**: handler'dan oldin va keyin ishlaydi. Javobni o'zgartirish yoki vaqtni o'lchash uchun.
- **Pipe**: qiymatni tekshiradi va aylantiradi.
- **Exception filter**: xatoni javobga aylantiradi.

```ts
@Injectable()
export class ManagerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    return req.user?.role === 'manager';
  }
}

@Injectable()
export class TimeInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(            // handler natijasi
      map((result) => ({ result, time: new Date().toISOString() })),
    );
  }
}
```

**Xatolar.** Nest o'z xato klasslarini tegishli kodga aylantiradi: `BadRequestException` 400, `ForbiddenException` 403, `NotFoundException` 404, `ConflictException` 409. Oddiy `Error` esa noma'lum xato sanaladi va 500 bo'ladi.

```ts
if (await this.repo.existsByTitle(dto.title)) {
  throw new ConflictException('Bunday kitob bor'); // 409
}
```

! Ruxsatni Pipe yoki Interceptor'da tekshirmang. Guard ulardan oldin ishlaydi va shu ish uchun yaratilgan.
> Guard: mumkinmi? Pipe: to'g'rimi? Interceptor: qanday o'raymiz?
