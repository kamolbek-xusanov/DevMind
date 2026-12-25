// Spamdan himoya: bir foydalanuvchi `windowMs` ichida `limit` tadan ko'p amal qila olmaydi.
// Hisob xotirada turadi: bu bitta nusxani yuklamadan himoya qiladi, ma'lumot to'g'riligi esa
// baza darajasidagi atomik amallar bilan ta'minlanadi.
function createRateLimit({ limit, windowMs }) {
  const buckets = new Map(); // userId -> { count, resetAt }

  return async function rateLimit(ctx, next) {
    const id = ctx.from?.id;
    if (!id) return next();

    const now = Date.now();
    if (buckets.size > 10000) for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);

    let bucket = buckets.get(id);
    if (!bucket || bucket.resetAt <= now) buckets.set(id, (bucket = { count: 0, resetAt: now + windowMs }));
    bucket.count++;
    if (bucket.count <= limit) return next();

    // Ogohlantirish bir marta yuboriladi, qolgan so'rovlar jim o'tkazib yuboriladi
    if (bucket.count > limit + 1) return undefined;
    const text = "Juda tez bosyapsiz. Bir necha soniyadan keyin davom eting.";
    return ctx.callbackQuery ? ctx.answerCallbackQuery({ text, show_alert: true }) : ctx.reply(text);
  };
}

module.exports = createRateLimit;
