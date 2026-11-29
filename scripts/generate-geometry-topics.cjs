// Geometri konularını vanilla curriculum-data.js'ten okuyup kanonik
// src/data/curriculum.ts'e TopicNode formatında ekler (idempotent:
// mevcut id'ler atlanır). Vanilla dosyalar DEĞİŞTİRİLMEZ.
// Kullanım: node scripts/generate-geometry-topics.cjs
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const SLUG_MAP = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[çğıöşüâîû]/g, (ch) => SLUG_MAP[ch])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function esc(text) {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function subId(topicId, topicName, subName) {
  const prefix = `${topicName} - `;
  const tail = subName.startsWith(prefix) ? subName.slice(prefix.length) : subName;
  return `${topicId}-${slug(tail)}`;
}

function renderTopic(topic, subject, level, indent) {
  const pad = ' '.repeat(indent);
  const lines = [];
  lines.push(`${pad}{`);
  lines.push(`${pad}  id: '${topic.id}',`);
  lines.push(`${pad}  name: '${esc(topic.name)}',`);
  lines.push(`${pad}  subject: '${subject}',`);
  lines.push(`${pad}  level: '${level}',`);
  lines.push(`${pad}  prerequisites: [],`);
  lines.push(`${pad}  estimatedMinutes: 120,`);
  lines.push(`${pad}  difficulty: 1,`);
  if (topic.subtopics?.length) {
    lines.push(`${pad}  subtopics: [`);
    for (const sub of topic.subtopics) {
      lines.push(`${pad}    {`);
      lines.push(`${pad}      id: '${subId(topic.id, topic.name, sub)}',`);
      lines.push(`${pad}      name: '${esc(sub)}',`);
      lines.push(`${pad}      subject: '${subject}',`);
      lines.push(`${pad}      level: '${level}',`);
      lines.push(`${pad}      prerequisites: [],`);
      lines.push(`${pad}      estimatedMinutes: 40,`);
      lines.push(`${pad}      difficulty: 2,`);
      lines.push(`${pad}    },`);
    }
    lines.push(`${pad}  ],`);
  }
  lines.push(`${pad}},`);
  return lines.join('\n');
}

async function main() {
  const ROOT = path.join(__dirname, '..');
  const mod = await import(pathToFileURL(path.join(ROOT, 'curriculum-data.js')).href);
  const CURRICULUM = mod.CURRICULUM;

  const tsPath = path.join(ROOT, 'src', 'data', 'curriculum.ts');
  let ts = fs.readFileSync(tsPath, 'utf8');
  const existingIds = new Set([...ts.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]));

  const blocks = [];
  let added = 0;
  let skipped = 0;
  for (const [levelKey, level] of [['tyt', 'TYT'], ['ayt', 'AYT']]) {
    const topics = CURRICULUM[levelKey]['Geometri'] || [];
    if (!topics.length) continue;
    blocks.push(`  // === ${level} GEOMETRİ === (vanilla curriculum-data.js'ten taşındı)`);
    for (const topic of topics) {
      if (existingIds.has(topic.id)) {
        skipped++;
        continue;
      }
      blocks.push(renderTopic(topic, 'Geometri', level, 2));
      existingIds.add(topic.id);
      added++;
    }
  }

  if (!added) {
    console.log(`Eklenecek konu yok (atlanan: ${skipped}). Kanonik dosya zaten güncel.`);
    return;
  }

  const marker = '\n];\n';
  const idx = ts.indexOf(marker);
  if (idx === -1) {
    console.error('HATA: curriculumNodes dizisinin kapanış "]"; bulunamadı.');
    process.exit(1);
  }
  ts = ts.slice(0, idx) + '\n' + blocks.join('\n') + ts.slice(idx);
  fs.writeFileSync(tsPath, ts, 'utf8');
  console.log(`✔ ${added} geometri konusu eklendi (atlanan mevcut: ${skipped}).`);
}

main().catch((err) => {
  console.error('generate-geometry-topics hatası:', err);
  process.exit(1);
});
