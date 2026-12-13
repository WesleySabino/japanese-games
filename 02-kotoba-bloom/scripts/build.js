import { portable } from './portable.js';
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
  const bytes = readFileSync(join(root, file === 'LICENSE.txt' ? '../LICENSE' : file));
  const destination = join(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, bytes);
  integrity[file] = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
}

const version = createHash('sha256').update(worker).update(JSON.stringify(integrity)).digest('hex');
const release = JSON.stringify({ version, integrity });
const serviceWorker = worker.replace('const release = null;', () => `const release = ${release};`);
if (serviceWorker === worker) throw new Error('Missing offline release marker in sw.js');
writeFileSync(join(output, 'sw.js'), serviceWorker);
console.log(`Built Kotoba Bloom in dist/ with ${files.length} offline files (${version.slice(0, 12)}).`);

portable(files);
