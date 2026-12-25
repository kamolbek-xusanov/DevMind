// Yo'nalishlar (Category). Faqat savollari tayyor yo'nalishlar isActive: true.
// isActive faqat yangi hujjat YARATILGANDA ishlatiladi. Bazada avvaldan bor yo'nalishni
// ochish uchun: /admin -> Yo'nalishlar yoki npm run categories:open

module.exports = [
  { slug: 'javascript', name: 'JavaScript', description: 'JavaScript tilining asoslari va zamonaviy imkoniyatlari.', isActive: true },
  { slug: 'typescript', name: 'TypeScript', description: 'JavaScript uchun statik tiplar tizimi.', isActive: true },
  { slug: 'nodejs', name: 'Node.js', description: 'Server tomonida JavaScript: modullar, event loop, fayl va tarmoq.', isActive: true },
  { slug: 'nestjs', name: 'NestJS', description: 'Node.js uchun modulli backend framework.', isActive: true },
  { slug: 'nextjs', name: 'Next.js', description: 'React asosidagi full-stack framework.', isActive: true },
  { slug: 'postgresql', name: 'PostgreSQL', description: 'Relatsion ma\'lumotlar bazasi PostgreSQL.', isActive: true },
  { slug: 'mongodb', name: 'MongoDB', description: 'Hujjatlarga asoslangan NoSQL ma\'lumotlar bazasi.', isActive: true },
  { slug: 'prisma', name: 'Prisma', description: 'Node.js va TypeScript uchun zamonaviy ORM.', isActive: false },
  { slug: 'sql', name: 'SQL', description: 'Ma\'lumotlar bazasi bilan ishlash tili.', isActive: true },
  { slug: 'git-github', name: 'Git va GitHub', description: 'Versiyalarni boshqarish va jamoaviy ishlash.', isActive: true },
  { slug: 'expressjs', name: 'Express.js', description: 'Node.js uchun minimal web framework.', isActive: true },
  { slug: 'reactjs', name: 'React.js', description: 'Komponentlarga asoslangan interfeys kutubxonasi.', isActive: true },
  { slug: 'dsa', name: 'Algorithms & Data Structures', description: 'Algoritmlar, ma\'lumot tuzilmalari va Big O.', isActive: true },
  { slug: 'rest-api', name: 'REST API', description: 'HTTP, API dizayni va himoyasi.', isActive: true },
  { slug: 'backend-architecture', name: 'Backend Architecture', description: 'Qatlamlar, keshlash, navbat va ishonchlilik.', isActive: true },
  { slug: 'database-design', name: 'Database Design', description: 'Kalitlar, bog\'lanishlar va normalizatsiya.', isActive: true },
];
