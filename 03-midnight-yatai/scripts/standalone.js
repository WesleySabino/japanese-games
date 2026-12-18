import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, posix } from 'node:path';
import { isPublic, root, types } from './build-files.js';

// Use exactly the web build's local assets and character availability. Opening
// this edition through file:// never requires a server or a service worker.
const dist = join(root, 'dist');
const read = file => readFileSync(join(dist, file), 'utf8');
const data = (file, bytes = readFileSync(join(dist, file))) =>
  'data:' + types[extname(file)] + ';base64,' + bytes.toString('base64');

const imports = {};
const assets = {};
for (const file of readdirSync(dist, { recursive: true }).sort()) {
  const path = file.replaceAll('\\', '/');
  if (!isPublic(path)) continue;
  if (/^src\/.*\.m?js$/.test(path)) {
    // A data URL has no parent directory. Resolve local module imports against
    // their original paths and use those names as keys in the import map.
    const source = read(path).replace(
      /(\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])(\.\.?\/[^'"]+)\2/g,
      (_, prefix, quote, specifier) =>
        prefix + quote + posix.join(posix.dirname(path), specifier) + quote
    );
    imports[path] = data(path, Buffer.from(source));
  } else if (path.startsWith('assets/') && !path.endsWith('.js')) {
    assets[path.slice('assets/'.length)] = data(path);
  }
}

function assetKey(file) {
  if (!Object.hasOwn(assets, file)) throw new Error('Missing built asset: ' + file);
  return file;
}

// Share one copy of each data URL across CSS, markup and the game. Keep
// relative URLs out of the initial page so the parser never fetches files
// beside the standalone HTML, even before the module starts.
function installStyles(assets, css) {
  globalThis.YATAI_ASSETS = assets;
  document.getElementById('game-css').textContent = css.replace(/@asset\(([^)]+)\)/g,
    (_, file) => 'url("' + assets[file] + '")');
}

function installImages() {
  for (const attr of ['src', 'href', 'poster']) {
    const key = 'data-game-' + attr;
    for (const el of document.querySelectorAll('[' + key + ']')) {
      el.setAttribute(attr, globalThis.YATAI_ASSETS[el.getAttribute(key)]);
    }
  }
}

const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const css = read('styles.css').replace(/url\(\s*['"]?(?:\.\/)?assets\/([^'")]+)['"]?\s*\)/g,
  (_, file) => '@asset(' + assetKey(file) + ')');
const html = read('index.html')
  .replace(' data-offline', '')
  .replace(/<link\b[^>]*rel=['"](?:preload|modulepreload|manifest)['"][^>]*>/gi, '')
  .replace(/<link\b[^>]*href=['"](?:\.\/)?styles\.css['"][^>]*>/i, () =>
    '<style id="game-css"></style><script>(' + installStyles + ')(' + json(assets) + ',' + json(css) + ');</script>')
  .replace(/<script\b[^>]*src=['"](?:\.\/)?assets\/nihongo-language\.js['"][^>]*>\s*<\/script>/i,
    () => '<script>' + read('assets/nihongo-language.js') + '</script>')
  .replace(/href=['"](?:\.\/)?((?:VOICE|ART)\.md|LICENSE\.txt|assets\/fonts\/[\w-]+\.txt)['"]/g,
    (_, file) => 'download="' + posix.basename(file) + '" href="' + data(file) + '"')
  .replace(/\b(src|href|poster)=['"](?:\.\/)?assets\/([^'"]+)['"]/g,
    (_, attr, file) => 'data-game-' + attr + '="' + assetKey(file) + '"')
  .replace(/<script\b[^>]*src=['"](?:\.\/)?src\/app\.js['"][^>]*>\s*<\/script>/i, () =>
    '<script>(' + installImages + ')();</script>\n' +
    '<script type="importmap">' + JSON.stringify({ imports }) + '</script>\n' +
    '<script type="module">import "src/app.js";</script>');

if (!imports['src/app.js'] || !html.includes('<script type="importmap">') || !html.includes('<style id="game-css">')) {
  throw new Error('The built page is missing its expected styles or entry module.');
}
const output = join(root, '..', '.release');
mkdirSync(output, { recursive: true });
writeFileSync(join(output, 'Midnight-Yatai.html'), html);
console.log('Built ../.release/Midnight-Yatai.html for offline play.');
