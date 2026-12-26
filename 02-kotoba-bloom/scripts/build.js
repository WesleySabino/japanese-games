import { portable } from './portable.js';
import { build } from 'esbuild-wasm';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { isPublic, notices, root } from './public.js';

function publicFiles(folder) {
  const files = [];
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const file = posix.join(folder, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith('.')) files.push(...publicFiles(file));
    if (entry.isFile() && isPublic(file)) files.push(file);
  }
  return files;
}

// Deliver the first playable puzzle in the document itself. A missing module
// request must not leave a first-time visitor with a garden and no tiles.
const runtime = await build({
  absWorkingDir: root, entryPoints: ['src/app.js'], bundle: true, write: false,
  format: 'iife', target: 'es2020', charset: 'utf8'
});
const entry = '<script type="module" src="src/app.js"></script>';
const template = readFileSync(join(root, 'index.html'), 'utf8');
if (!template.includes(entry)) throw new Error('Missing game entry in index.html');
const html = template.replace(entry, () =>
  '<script data-game-runtime>\n' + runtime.outputFiles[0].text + '</script>');

const files = [
  'index.html', 'privacy.html', 'style.css', 'LICENSE.txt',
  ...notices.filter(file => existsSync(join(root, file))),
  ...publicFiles('src'), ...publicFiles('assets')
];
const worker = readFileSync(join(root, 'sw.js'), 'utf8');
const output = join(root, 'dist');
const integrity = {};
rmSync(output, { recursive: true, force: true });
for (const file of files.sort()) {
  const bytes = file === 'index.html' ? Buffer.from(html) :
    readFileSync(join(root, file === 'LICENSE.txt' ? '../LICENSE' : file));
  const destination = join(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, bytes);
  // Still serve individual modules for browsers holding an older index.
  if (file.startsWith('src/') && file.endsWith('.js')) continue;
  integrity[file] = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
}

const version = createHash('sha256').update(worker).update(JSON.stringify(integrity)).digest('hex');
const release = JSON.stringify({ version, integrity });
const serviceWorker = worker.replace('const release = null;', () => `const release = ${release};`);
if (serviceWorker === worker) throw new Error('Missing offline release marker in sw.js');
writeFileSync(join(output, 'sw.js'), serviceWorker);
console.log(`Built Kotoba Bloom in dist/ with ${Object.keys(integrity).length} offline files (${version.slice(0, 12)}).`);

portable(files);
