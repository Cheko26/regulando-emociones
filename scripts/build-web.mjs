// Compila la PWA en dist/ (o en OUT_DIR, relativo al proyecto).
//   WEB_BASE_URL=regulando-emociones node scripts/build-web.mjs    (GitHub Pages en subcarpeta)
//   node scripts/build-web.mjs                                      (raíz del dominio)
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = (process.env.OUT_DIR ?? 'dist').replace(/\\/g, '/');
const DIST = join(ROOT, OUT_DIR);

let rawBase = (process.env.WEB_BASE_URL ?? '').trim().replace(/\\/g, '/');
// Git Bash en Windows convierte "/carpeta" en "C:/Program Files/Git/carpeta": se recupera la ruta original.
const msys = /^[A-Za-z]:\/.*?\/Git(\/.*)$/.exec(rawBase);
if (msys) rawBase = msys[1];
rawBase = rawBase.replace(/\/+$/, '');
if (/^[A-Za-z]:\//.test(rawBase)) {
  console.error(`WEB_BASE_URL no es válida: "${rawBase}". Usa algo como "regulando-emociones" (sin barra inicial).`);
  process.exit(1);
}
const baseUrl = rawBase && !rawBase.startsWith('/') ? `/${rawBase}` : rawBase;
const BASE = `${baseUrl}/`;

console.log(`› Compilando web con ruta base "${BASE}"`);
const result = spawnSync(`npx expo export --platform web --output-dir "${OUT_DIR}" --clear`, {
  cwd: ROOT,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, WEB_BASE_URL: baseUrl },
});
if (result.status !== 0) process.exit(result.status ?? 1);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const SKIP = new Set(['sw.js', '404.html', '.nojekyll']);
const files = walk(DIST)
  .map((f) => relative(DIST, f).split(sep).join('/'))
  .filter((f) => !SKIP.has(f) && !f.endsWith('.map'))
  .sort();

const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(DIST, f)));
const version = hash.digest('hex').slice(0, 12);

const precache = [BASE, ...files.map((f) => BASE + f)];

function fill(file, extra = {}) {
  const path = join(DIST, file);
  let text = readFileSync(path, 'utf8').replaceAll('__BASE__', BASE);
  for (const [key, value] of Object.entries(extra)) text = text.replaceAll(key, value);
  writeFileSync(path, text);
}

fill('index.html');
fill('manifest.webmanifest');
fill('sw.js', { __VERSION__: version, __PRECACHE__: JSON.stringify(precache, null, 2) });

// GitHub Pages: cualquier ruta desconocida (/kit, /diario…) sirve la app.
copyFileSync(join(DIST, 'index.html'), join(DIST, '404.html'));
// GitHub Pages: sin esto Jekyll ignora la carpeta _expo/.
writeFileSync(join(DIST, '.nojekyll'), '');

console.log(`› PWA lista en ${OUT_DIR}/ (versión ${version}, ${precache.length} archivos para uso sin internet)`);
