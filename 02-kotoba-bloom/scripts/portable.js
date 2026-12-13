import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {extname, join} from 'node:path';
import {root, types} from './public.js';

// Use the same public files as the web build. Import maps let the browser
// use the ES modules from a local HTML file without fetching sibling files.
export function portable(files) {
  const read = file => readFileSync(join(root, 'dist', file));
  const data = file => 'data:' + types[extname(file)] + ';base64,' + read(file).toString('base64');
  const imports = {}, embedded = {};
  for (const file of files) {
    if (file.startsWith('src/')) {
      const source = read(file).toString().replaceAll("from './", "from 'kotoba/");
      imports[file.replace('src/', 'kotoba/')] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
    } else if (/\.(md|txt|webp|mp3|svg)$/.test(file)) {
      embedded[file] = [types[extname(file)], read(file).toString('base64')];
    }
  }
  const css = read('style.css').toString().replace(/url\(["']?(assets\/[^"')]+)["']?\)/g,
    (_,file) => 'url("' + data(file) + '")');
  const html = read('index.html').toString()
    .replace(/<link rel="preload"[^>]*>/g, '')
    .replace(/<(?:link|script)[^>]*assets\/nihongo-analytics\.[^>]*>(?:<\/script>)?/g, '')
    .replace('<script defer src="assets/nihongo-language.js"></script>',
      () => '<script>' + read('assets/nihongo-language.js').toString() + '</script>')
    .replace('src="assets/shallows.webp"', '')
    .replaceAll('assets/bloom.svg', data('assets/bloom.svg'))
    .replace('<link rel="stylesheet" href="style.css">', () => '<style>'+ css +'</style>')
    .replace('<script type="module" src="src/app.js"></script>', () =>
      '<script id="embedded" type="application/json">'+JSON.stringify(embedded)+'</script>\n' +
      '<script type="importmap">'+JSON.stringify({imports})+'</script>\n' +
      '<script type="module">import "kotoba/app.js";</script>');
  mkdirSync(join(root,'.release'), {recursive:true});
  writeFileSync(join(root,'.release','Kotoba-Bloom.html'),html);
  console.log('Built .release/Kotoba-Bloom.html for direct, offline play.');
}
