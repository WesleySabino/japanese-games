import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {extname, join} from 'node:path';
import {root, types} from './public.js';

// Use the web build's self-contained runtime with embedded media for file://.
export function portable(files) {
  const read = file => readFileSync(join(root, 'dist', file));
  const data = file => 'data:' + types[extname(file)] + ';base64,' + read(file).toString('base64');
  const embedded = {};
  for (const file of files) {
    if (/\.(md|txt|webp|mp3|svg)$/.test(file)) {
      embedded[file] = [types[extname(file)], read(file).toString('base64')];
    }
  }
  const css = read('style.css').toString().replace(/url\(["']?(assets\/[^"')]+)["']?\)/g,
    (_,file) => 'url("' + data(file) + '")');
  const html = read('index.html').toString()
    .replace(/<link rel="preload"[^>]*>/g, '')
    .replace(/<(?:link|script)[^>]*assets\/nihongo-analytics\.[^>]*>(?:<\/script>)?/g, '')
    .replace('src="assets/shallows.webp"', '')
    .replaceAll('assets/bloom.svg', data('assets/bloom.svg'))
    .replace('<link rel="stylesheet" href="style.css">', () => '<style>'+ css +'</style>')
    .replace('<link rel="stylesheet" href="src/dropdowns.css">', () => '<style>'+ read('src/dropdowns.css') +'</style>')
    .replace('<script data-game-runtime>', tag =>
      '<script id="embedded" type="application/json">'+JSON.stringify(embedded)+'</script>\n' + tag);
  mkdirSync(join(root,'.release'), {recursive:true});
  writeFileSync(join(root,'.release','Kotoba-Bloom.html'),html);
  console.log('Built .release/Kotoba-Bloom.html for direct, offline play.');
}
