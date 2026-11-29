// Müfredat sapma denetimi: dondurulmuş vanilla kopya (curriculum-data.js)
// ile kanonik kaynak (src/data/curriculum.ts) arasındaki tutarlılığı doğrular.
// Konu id'leri kanonik tarafta eksikse denetim BAŞARISIZ olur (exit 1);
// alt konu adı uyuşmazlıkları uyarı olarak listelenir.
// Kullanım: npm run audit:curriculum
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

async function main() {
  const ROOT = path.join(__dirname, '..');

  const mod = await import(pathToFileURL(path.join(ROOT, 'curriculum-data.js')).href);
  const CURRICULUM = mod.CURRICULUM;

  const ts = fs.readFileSync(path.join(ROOT, 'src', 'data', 'curriculum.ts'), 'utf8');
  const unescape = (s) => s.replace(/\\'/g, "'").replace(/\\\\/g, '\\');
  const tsIds = new Set(
    [...ts.matchAll(/id:\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => unescape(m[1])),
  );
  const tsNames = new Set(
    [...ts.matchAll(/name:\s*'((?:[^'\\]|\\.)*)'/g)].map((m) => unescape(m[1])),
  );

  const missingIds = [];
  const missingNames = [];
  let topicCount = 0;
  let subCount = 0;

  for (const level of Object.keys(CURRICULUM)) {
    for (const subject of Object.keys(CURRICULUM[level])) {
      for (const topic of CURRICULUM[level][subject]) {
        topicCount++;
        if (!tsIds.has(topic.id)) missingIds.push(`${level}/${subject}: ${topic.id}`);
        for (const sub of topic.subtopics ?? []) {
          subCount++;
          if (!tsNames.has(sub)) missingNames.push(`${topic.id} → ${sub}`);
        }
      }
    }
  }

  console.log(`Vanilla müfredat: ${topicCount} konu, ${subCount} alt konu tarandı.`);
  console.log(`Kanonik curriculum.ts: ${tsIds.size} id, ${tsNames.size} ad.`);

  if (missingNames.length) {
    console.warn(`\nUYARI: ${missingNames.length} alt konu adı kanonik tarafta bulunamadı:`);
    for (const m of missingNames) console.warn(`  - ${m}`);
  }

  if (missingIds.length) {
    console.error(`\nSAPMA: ${missingIds.length} konu id'si kanonik curriculum.ts'te YOK:`);
    for (const m of missingIds) console.error(`  - ${m}`);
    console.error('Düzeltme: bu konuları src/data/curriculum.ts\'e ekleyin (vanilla dosyayı DEĞİŞTİRMEYİN).');
    process.exit(1);
  }

  console.log('✔ Sapma yok: vanilla kopya kanonik curriculum.ts kapsamında.');
}

main().catch((err) => {
  console.error('audit:curriculum hatası:', err);
  process.exit(1);
});
