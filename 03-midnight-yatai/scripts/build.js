import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { aobaSprites, isPublic, optional, root } from './build-files.js';

function publicFiles(folder) {
  const files = [];
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = posix.join(folder, entry.name);
    if (entry.isDirectory()) files.push(...publicFiles(path));
    if (entry.isFile() && isPublic(path)) files.push(path);
  }
  return files;
}

const files = [
  'index.html', 'styles.css', 'LICENSE.txt',
  ...optional.filter(file => existsSync(join(root, file))),
  ...publicFiles('src'), ...publicFiles('assets')
];
for (const sprite of aobaSprites) {
  if (!files.includes(sprite)) throw new Error('Missing required character sprite: ' + sprite);
}
const worker = readFileSync(join(root, 'scripts/offline.js'), 'utf8');
const output = join(root, 'dist');
const integrity = {};
rmSync(output, { recursive: true, force: true });
for (const file of files.sort()) {
  let bytes = readFileSync(join(root, file === 'LICENSE.txt' ? '../LICENSE' : file));
  if (file === 'index.html') bytes = Buffer.from(bytes.toString().replace(/<html\b/i, '<html data-offline'));
  const destination = join(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, bytes);
  integrity[file] = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
}
const version = createHash('sha256').update(worker).update(JSON.stringify(integrity)).digest('hex');
const release = JSON.stringify({ version, integrity });
writeFileSync(join(output, 'sw.js'), `const release = ${release};\n${worker}`);
console.log(`Built Midnight Yatai in dist/ with ${files.length} offline files (${version.slice(0, 12)}).`);
