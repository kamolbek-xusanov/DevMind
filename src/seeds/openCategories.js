// Savoli yetarli bo'lgan hamma yo'nalishni ochadi:  npm run categories:open
// Seed mavjud yo'nalishning isActive qiymatiga tegmaydi (admin qarorini buzmaslik uchun),
// shuning uchun eski bazada yangi savolli yo'nalishlar shu buyruq yoki /admin orqali ochiladi.
const config = require('../config/load')();
const { connectDb, disconnectDb } = require('../config/db');
const { getCategoryStats, setCategoryActive } = require('../services/adminService');
const logger = require('../utils/logger');

async function main() {
  await connectDb(config.mongoUri);
  for (const c of await getCategoryStats()) {
    if (c.isActive) continue;
    const result = await setCategoryActive(String(c._id), true);
    logger.info(result.type === 'ok' ? `Ochildi: ${c.name}` : `Yopiq qoldi: ${c.name} (faol savollar: ${result.available})`);
  }
}

main()
  .catch((err) => {
    logger.error('Xato:', err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDb);
