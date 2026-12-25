// Mavzular (Topic). Bu yerda dastlabki JavaScript mavzulari turadi,
// qolganlari bank/*.md fayllaridagi "@topic" qatorlaridan olinadi.
// categorySlug — qaysi yo'nalishga tegishli ekanini bildiradi (seed uni ObjectId ga aylantiradi).

const base = [
  { categorySlug: 'javascript', slug: 'variables', name: 'O\'zgaruvchilar va scope', description: 'var, let, const, hoisting va Temporal Dead Zone.' },
  { categorySlug: 'javascript', slug: 'data-types', name: 'Ma\'lumot turlari', description: 'Primitive turlar, typeof, type coercion va taqqoslash.' },
  { categorySlug: 'javascript', slug: 'functions', name: 'Funksiyalar', description: 'Function declaration va expression, default parametrlar, hoisting.' },
  { categorySlug: 'javascript', slug: 'closures', name: 'Closures', description: 'Closure tushunchasi, private ma\'lumot va sikllardagi holatlar.' },
  { categorySlug: 'javascript', slug: 'this-keyword', name: 'this kalit so\'zi', description: 'this qoidalari, arrow function, bind va call.' },
  { categorySlug: 'javascript', slug: 'arrays', name: 'Massivlar', description: 'Massiv metodlari, mutation va saralash.' },
  { categorySlug: 'javascript', slug: 'objects', name: 'Obyektlar', description: 'Havolalar, destructuring, spread va freeze.' },
  { categorySlug: 'javascript', slug: 'async', name: 'Asinxron dasturlash', description: 'Promise, async/await va event loop.' },
].map((t) => ({ isActive: true, ...t }));

module.exports = [...base, ...require('./bank').topics];
