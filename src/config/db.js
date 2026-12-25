const dns = require('dns');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

// MongoDB Atlas (mongodb+srv://...) manzili SRV/TXT DNS so'rovlari orqali topiladi.
// Ba'zi tarmoqlarda (provayder yoki router DNS'i) bu so'rovlar ishlamaydi, shuning uchun
// ishonchli ochiq DNS serverlar ko'rsatiladi.
// Bu qator modul yuklanganda BIR MARTA bajariladi, ya'ni har qanday mongoose.connect() dan oldin
// (index.js ham, seed.js ham db.js ni connect'dan oldin require qiladi). Boshqa joyda takrorlamang.
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function connectDb(uri) {
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB aloqasi uzildi'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB qayta ulandi'));
  mongoose.connection.on('error', (err) => logger.error('MongoDB xatosi:', err.message));

  // 10 soniyada ulanolmasa, xato beradi (cheksiz kutib qolmaydi)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  logger.info('MongoDB ulandi');
}

async function disconnectDb() {
  await mongoose.disconnect();
}

module.exports = { connectDb, disconnectDb };
