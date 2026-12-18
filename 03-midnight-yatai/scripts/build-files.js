import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const optional = ['manifest.webmanifest', 'VOICE.md', 'ART.md'];
export const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8'
};

export function isPublic(file) {
  if (file.includes('\\') || file.split('/').some(part => !part || part.startsWith('.'))) return false;
  if (['index.html', 'styles.css', 'sw.js', 'LICENSE.txt', ...optional].includes(file)) return true;
  return (file.startsWith('src/') || file.startsWith('assets/')) && Object.hasOwn(types, extname(file));
}

// Set availability before the game starts so a checkout without the private
// sprites never requests them. Only built releases have an offline worker.
export function gamePage(bytes, offline) {
  const aoba = existsSync(join(root, 'assets/aoba/welcome.webp'));
  const flags = (aoba ? ' data-aoba' : '') + (offline ? ' data-offline' : '');
  return Buffer.from(bytes.toString().replace(/<html\b/i, '<html' + flags));
}
