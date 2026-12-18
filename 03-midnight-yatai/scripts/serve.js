import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, sep } from 'node:path';
import { gamePage, isPublic, root, types } from './build-files.js';

const preview = process.argv.includes('--dist');
const base = await realpath(preview ? join(root, 'dist') : root);
const port = Number(process.env.PORT ?? (preview ? 4177 : 4176));

const server = createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  let file;
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    file = path === '/' ? 'index.html' : decodeURIComponent(path.slice(1));
  } catch {
    return res.writeHead(400).end();
  }
  if (!isPublic(file)) return res.writeHead(404).end();
  try {
    const target = await realpath(join(base, file));
    if (!target.startsWith(base + sep)) return res.writeHead(403).end();
    let bytes = await readFile(target);
    if (file === 'index.html' && !preview) bytes = gamePage(bytes, false);
    res.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Content-Length': bytes.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Midnight Yatai: http://127.0.0.1:${server.address().port}/`);
});
