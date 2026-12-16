// Arma el sitio completo en site-dist/:
//   /       → página de presentación (site/index.html)
//   /app/   → la PWA
// Uso: node scripts/build-site.mjs
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'site-dist');

rmSync(OUT, { recursive: true, force: true });

const app = spawnSync('node scripts/build-web.mjs', {
  cwd: ROOT,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, WEB_BASE_URL: 'app', OUT_DIR: 'site-dist/app' },
});
if (app.status !== 0) process.exit(app.status ?? 1);

copyFileSync(join(ROOT, 'site', 'index.html'), join(OUT, 'index.html'));

// El alcance cubre todo el dominio para que la página de presentación también pueda instalar la app
// (la app sigue abriendo en /app/).
const manifestPath = join(OUT, 'app', 'manifest.webmanifest');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.scope = '/';
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const fontsDir = join(OUT, 'fonts');
mkdirSync(fontsDir, { recursive: true });
for (const weight of ['400Regular', '600SemiBold', '700Bold', '800ExtraBold']) {
  const file = `Nunito_${weight}.ttf`;
  copyFileSync(join(ROOT, 'node_modules', '@expo-google-fonts', 'nunito', weight, file), join(fontsDir, file));
}

console.log('› Sitio listo en site-dist/ (presentación en / y app en /app/)');
