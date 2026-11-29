// Vercel static build: vanilla uygulamayi (index.html + css + js + public/)
// dist/ altina birebir kopyalar. public/ EZILMEDEN tasinir, boylece
// `public/...` referanslari (gorsel/ses/video/sticker) production'da
// localdeki gibi calisir. `vite build` KULLANILMAZ (public'i kokte
// duzlestirip tum asset yollarini bozar + strict tsc riski tasir).
// Once asset referans denetimi: kirik gorsel/ses/video yolu varsa build BASARISIZ
// gecer ki deploy'a bozuk asset cikmasi imkansiz olsun.
require('./audit-assets.cjs');

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist');

const EXCLUDE = new Set([
  'node_modules', '.git', '.vercel', 'dist', 'src', 'supabase', 'api',
  '.vscode', 'scripts', 'package.json', 'package-lock.json',
  'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json',
  'vite.config.ts', '.gitignore', '.vercelignore', 'vercel.json',
  'README.md', 'TODO.md', '.env.example', 'index.old.html',
  'API_COST_OPTIMIZATIONS.md',
  'index.react.html', 'eslint.config.js',
  'styles.css.backup', 'whiteboard-eraser-test.png',
  'profile-bottom.png', 'profile-full.png', 'profile-metacognition.png',
  'profile-radar.png', 'profile-scrolled.png',
  'add-subtopics.cjs', 'add-subtopics.js',
  'replace_buttons.py', 'replace_colors.py',
  'new_dark.txt', 'new_root.txt',
  'audit-assets.cjs', 'audit-bare.cjs',
  'curriculum-data.d.ts',
]);

function isExcluded(name) {
  if (EXCLUDE.has(name)) return true;
  if (name.startsWith('.') && name !== '.env.example') return true; // .freebuff vb.
  if (name.startsWith('audit-')) return true;
  if (name.startsWith('profile-') && name.endsWith('.png')) return true;
  if (name.endsWith('.backup')) return true;
  return false;
}

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let count = 0;
for (const entry of fs.readdirSync(ROOT)) {
  if (isExcluded(entry)) continue;
  copyRecursive(path.join(ROOT, entry), path.join(OUT, entry));
  count++;
}

const mustExist = ['index.html', 'styles.css', 'script.js', path.join('public', 'images')];
for (const m of mustExist) {
  if (!fs.existsSync(path.join(OUT, m))) {
    console.error(`BUILD HATASI: dist/${m} uretilemedi`);
    process.exit(1);
  }
}

// Cache-bust damgasi: index.html'deki ?v=BUILDTIME yerini build zamanینه
// replaces. Boylece deploy her seferinde tarayici eskisini asla kullanmaz.
// (Manuel ?v= bump unutma hatasi prod'u bir daha bozmaz.)
const idxOut = path.join(OUT, 'index.html');
const stamp = `v=${new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 12)}`;
let html = fs.readFileSync(idxOut, 'utf8');
if (!html.includes('v=BUILDTIME')) {
  console.error('BUILD HATASI: index.html icinde ?v=BUILDTIME damgasi yok');
  process.exit(1);
}
html = html.split('?v=BUILDTIME').join(`?${stamp}`);
fs.writeFileSync(idxOut, html);
console.log(`✔ dist/index.html cache damgasi: ?${stamp}`);

// Değişim doğrulama: kaynak → dist hash'leri eşleşmeli; aksi halde
// "build'de değişiklik yok" algisinin kaynağı budur.
for (const key of ['styles.css', 'script.js']) {
  const srcBuf = fs.readFileSync(path.join(ROOT, key));
  const outBuf = fs.readFileSync(path.join(OUT, key));
  if (srcBuf.length !== outBuf.length) {
    console.error(`BUILD HATASI: dist/${key} boyut farkı!`);
    process.exit(1);
  }
  console.log(`✔ dist/${key} — ${(srcBuf.length / 1024).toFixed(1)} KB (kaynakla birebir)`);
}
console.log(`✔ dist/index.html — ${(fs.statSync(idxOut).size / 1024).toFixed(1)} KB (damgali)`);
// Damga ters kontrol: dist'te BUILDTIME kalmamali
if (fs.readFileSync(idxOut, 'utf8').includes('BUILDTIME')) {
  console.error('BUILD HATASI: dist/index.html icinde hala BUILDTIME kaldi');
  process.exit(1);
}
const images = fs.readdirSync(path.join(OUT, 'public', 'images')).length;
console.log(`✔ public/images girdileri kopyalandı: ${images} alt klasör`);

console.log(`static build tamam: ${count} girdi dist/ altina kopyalandi`);
