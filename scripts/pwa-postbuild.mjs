/**
 * Pós-processamento do build web (`npm run build:web`).
 *
 * O `expo export -p web` gera um SPA estático em `dist/`, mas não permite
 * personalizar o HTML final neste projeto (o `+html.tsx` só existe com
 * expo-router, que aqui não é usado). Então este script:
 *
 *  1. injeta no `dist/index.html` as tags de PWA (manifest, theme-color,
 *     ícones para iOS etc.);
 *  2. troca o marcador __SW_VERSION__ do `dist/sw.js` por um hash do
 *     conteúdo do build, para invalidar o cache a cada deploy;
 *  3. traduz o <noscript> e o atributo lang para pt-BR.
 *
 * Rodar sempre depois do export: `node scripts/pwa-postbuild.mjs`.
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const PROJECT_ROOT = process.cwd();
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');
const SW_FILE = path.join(DIST_DIR, 'sw.js');
const MANIFEST_FILE = path.join(DIST_DIR, 'manifest.json');

const APP_NAME = 'Swiped';
const APP_DESCRIPTION =
  'Descubra filmes deslizando, salve os que te interessam e acompanhe o que você já viu.';
const THEME_COLOR = '#0f0f0f';

const HEAD_TAGS = `
    <meta name="theme-color" content="${THEME_COLOR}" />
    <meta name="description" content="${APP_DESCRIPTION}" />
    <meta name="color-scheme" content="dark" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="${APP_NAME}" />
    <link rel="manifest" href="manifest.json" />
    <link rel="apple-touch-icon" href="icons/apple-touch-icon.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png" />
    <link rel="icon" type="image/png" sizes="512x512" href="icons/icon-512.png" />`;

function fail(message) {
  console.error(`\n[pwa] ${message}\n`);
  process.exit(1);
}

/** Lista recursivamente os arquivos de `dir`, com caminhos relativos em POSIX. */
async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(path.relative(DIST_DIR, fullPath).split(path.sep).join('/'));
    }
  }

  return files;
}

async function main() {
  if (!existsSync(INDEX_FILE)) {
    fail('dist/index.html não encontrado. Rode `npx expo export -p web` antes.');
  }
  if (!existsSync(SW_FILE)) {
    fail('dist/sw.js não encontrado. Verifique se a pasta `public/` existe.');
  }
  if (!existsSync(MANIFEST_FILE)) {
    fail('dist/manifest.json não encontrado. Verifique se `public/manifest.json` existe.');
  }

  // --- 1. index.html -------------------------------------------------------
  let html = await readFile(INDEX_FILE, 'utf8');
  let injected = false;

  if (!html.includes('rel="manifest"')) {
    if (!/<\/head>/i.test(html)) {
      fail('Não foi possível encontrar </head> no dist/index.html.');
    }
    html = html.replace(/<\/head>/i, `${HEAD_TAGS}\n  </head>`);
    injected = true;
  }

  html = html.replace(/<html\s+lang="([^"]*)"/i, (match, lang) =>
    lang.toLowerCase().startsWith('pt') ? match : '<html lang="pt-BR"'
  );

  html = html.replace(
    /You need to enable JavaScript to run this app\./g,
    'Você precisa habilitar o JavaScript para usar o app.'
  );

  await writeFile(INDEX_FILE, html);

  // --- 2. Versão do service worker ----------------------------------------
  const files = (await listFiles(DIST_DIR)).filter((file) => file !== 'sw.js').sort();
  const hash = createHash('sha256');

  for (const file of files) {
    hash.update(file);
    hash.update('\0');
    hash.update(await readFile(path.join(DIST_DIR, file)));
    hash.update('\0');
  }

  const version = hash.digest('hex').slice(0, 12);

  let sw = await readFile(SW_FILE, 'utf8');
  if (!sw.includes('__SW_VERSION__')) {
    fail('Marcador __SW_VERSION__ não encontrado em dist/sw.js.');
  }
  sw = sw.split('__SW_VERSION__').join(version);
  await writeFile(SW_FILE, sw);

  // --- 3. Resumo -----------------------------------------------------------
  const indexSize = (await stat(INDEX_FILE)).size;
  console.log('\n[pwa] Build web pronto para PWA:');
  console.log(`  • index.html ${injected ? 'com tags de PWA injetadas' : 'já estava com as tags'} (${indexSize} bytes)`);
  console.log(`  • manifest.json publicado`);
  console.log(`  • sw.js com versão ${version} (${files.length} arquivos no hash)`);
  console.log('  • sirva a pasta `dist/` por HTTPS (ou localhost) para o service worker ativar\n');
}

main().catch((error) => {
  console.error('\n[pwa] Falha no pós-processamento:', error);
  process.exit(1);
});
