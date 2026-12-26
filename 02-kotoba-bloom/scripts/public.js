import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const notices = ['VOICE.md', 'WORDS.md', 'ART.md'];
export const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8'
};

// The preview server and static build expose the same set of game files.
export function isPublic(file) {
  if (file.split('/').some(part => !part || part.startsWith('.')) || file.includes('\\')) return false;
  if (['index.html', 'privacy.html', 'style.css', 'src/dropdowns.css', 'sw.js', 'LICENSE.txt', ...notices].includes(file)) return true;
  if (file.startsWith('src/')) return file.endsWith('.js');
  return file.startsWith('assets/') && Object.hasOwn(types, extname(file));
}
