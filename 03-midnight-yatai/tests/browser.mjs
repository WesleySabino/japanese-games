import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { accessSync } from 'node:fs';
import { chromium } from 'playwright';
import { balance, current, nights, storageKey } from '../src/stall.js';

const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
const food = (page, id) => page.locator(`#menu [data-id="${id}"]`);
const hint = page => page.locator('#aoba .staffLabel');
const gloss = (page, id) => food(page,id).locator('.tag span');
const guided = page => page.locator('#menu .guide').evaluateAll(nodes => nodes.map(el=>el.dataset.id).sort());

async function checkHostNames(page, name) {
  // Playwright's isVisible() also counts fully transparent elements.
  const visible = await page.locator('#shizuku .hostName, #aoba .hostName').evaluateAll(tags =>
    tags.filter(tag => tag.checkVisibility({ opacityProperty:true, visibilityProperty:true }))
      .map(tag => tag.innerText));
  assert.deepEqual(visible, name ? [name] : []);
  if (!name) return;
  const host = page.locator('#'+name.toLowerCase());
  const box = await host.locator('.hostName').boundingBox();
  const sprite = await host.locator('img').boundingBox();
  assert.ok(box.y>=0 && box.y+box.height<=sprite.y+1, name+' should appear above the character');
  assert.ok(Math.abs(box.x+box.width/2-sprite.x-sprite.width/2)<1, name+' should be centered');
}

async function hoverHosts(page) {
  await checkHostNames(page);
  for (const name of ['Shizuku', 'Aoba']) {
    await page.hover('#'+name.toLowerCase());
    await checkHostNames(page, name);
    await page.mouse.move(0, 0);
    await checkHostNames(page);
  }
}

async function checkTapTimeout(page, name, elapsed = 0) {
  await checkHostNames(page, name);
  await page.clock.fastForward(1999 - elapsed);
  await checkHostNames(page, name);
  await page.clock.fastForward(1);
  await checkHostNames(page);
}

async function settings(page) {
  await page.click('#stall');
  await page.click('[data-page="settings"]');
}

async function goOffline(page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.context().setOffline(true);
  const response = await page.reload();
  assert.ok(response.fromServiceWorker(), 'the installed game should handle offline reloads');
  // Check a byte-range response and decode the full cast from the offline store.
  const [status, bytes, count] = await page.evaluate(async () => {
    const path = 'assets/voice/rabbit/udon-dango.mp3';
    const range = await fetch(path, { headers: { Range: 'bytes=0-63' } });
    const audio = new OfflineAudioContext(1, 1, 24000);
    const cache = await caches.open((await caches.keys()).find(key => key.startsWith('midnight-yatai:')));
    const voices = (await cache.keys()).filter(r => r.url.includes('/assets/voice/') && r.url.endsWith('.mp3'));
    for (const {url} of voices) {
      const clip = await audio.decodeAudioData(await (await fetch(url)).arrayBuffer());
      if (clip.numberOfChannels !== 1 || clip.duration < 0.2 || !clip.getChannelData(0).some(v => Math.abs(v) > 0.05))
        throw new Error('Invalid voice clip ' + url);
    }
    return [range.status, (await range.arrayBuffer()).byteLength, voices.length];
  });
  assert.equal(status, 206);
  assert.equal(bytes, 64);
  assert.equal(count, 106);
}

async function cast(page) {
  async function hear(button, expected) {
    const [clip] = await Promise.all([
      page.waitForResponse(r => r.url().includes('/assets/voice/')),
      page.click(button)
    ]);
    assert.equal(new URL(clip.url()).pathname, '/assets/voice/' + expected + '.mp3');
    assert.ok(clip.ok());
  }
  await hear('#replay', 'tanuki/tea-0');
  await page.click('#shizuku');
  await hear('[data-say="tea"]', 'shizuku/tea');
  await hear('[data-say="two"]', 'shizuku/two');
  await page.click('#close');
  await food(page, 'rice').click();
  await hear('#serve', 'aoba/tea');
  await page.click('#undo');
  await food(page, 'tea').click();
  await hear('#serve', 'tanuki/thanks');
  await page.reload();
  await hear('#replay', 'tanuki/thanks');
  await hear('#next', 'fox/rice-2');
  await food(page, 'rice').click();
  await hear('#serve', 'aoba/two');
  await food(page, 'rice').click();
  await hear('#serve', 'fox/thanks');
  await hear('#next', 'rabbit/rice-1');
  await settings(page);
  // The deferred rabbit still owns its order. The cat requests extra practice.
  await hear('#later', 'cat/dango-2');
  await page.close();
}

async function shift(page) {
  const request = page.locator('#request');
  const tray = page.locator('#tray button');
  assert.equal(await request.textContent(), 'おちゃをください');
  assert.match(await page.innerText('#translation'), /One tea/);
  assert.match(await page.innerText('#tray'), /Tap a dish/);
  assert.ok(await gloss(page,'tea').isVisible());
  assert.ok(await page.isDisabled('#serve'));
  assert.ok(await page.isHidden('#serve'));
  assert.ok(await page.isHidden('#undo'));
  assert.ok(await page.isHidden('kbd'));
  assert.ok(await page.isVisible('#aoba'));
  assert.match(await page.getAttribute('#aoba img', 'src'), /aoba\/welcome\.webp$/);
  assert.ok(await page.isVisible('#shizuku'));
  await hoverHosts(page);
  assert.ok(await hint(page).isVisible());
  await page.keyboard.press('b');
  assert.ok(await page.isVisible('#stall'));
  await page.click('#stall');
  assert.equal(await page.textContent('#coins'), '0');
  assert.ok(await page.isHidden('#compare'));
  await page.click('[data-page="progress"]');
  assert.ok(await page.isVisible('#content ol'));
  await page.keyboard.press('Escape');
  await page.evaluate(() => Promise.all([...document.images].filter(img => img.src).map(img => img.decode())));

  // A wrong dish can be taken back without paying the player or advancing the queue.
  await page.keyboard.press('ArrowRight');
  assert.ok(await food(page,'tea').locator('kbd').isVisible());
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  assert.deepEqual((await saved(page)).tray, ['rice']);
  await page.click('#serve');
  assert.ok(await page.isVisible('#translation'));
  assert.match(await page.innerText('#translation'), /extra|remove|back/i);
  assert.deepEqual(await guided(page), []);
  assert.equal(balance(await saved(page)), 0);
  assert.equal(await request.textContent(), 'おちゃをください');
  await tray.first().click();
  await page.keyboard.press('1');
  await page.keyboard.press('Backspace');
  assert.equal(await tray.count(), 0);
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  assert.equal(await request.textContent(), 'ありがとうございます');
  assert.equal(balance(await saved(page)), 8);
  assert.ok(await page.isVisible('#reward'));
  await hoverHosts(page);
  assert.ok(await page.isHidden('#serve'));
  assert.ok(await hint(page).isHidden());
  assert.match(await page.getAttribute('#shizuku img', 'src'), /cheer\.webp$/);
  assert.match(await page.getAttribute('#aoba img', 'src'), /aoba\/happy\.webp$/);
  await page.locator('#aoba img').evaluate(img => img.decode());
  await page.click('#aoba');
  assert.equal(await page.textContent('#heading'), 'Stall shop');
  await page.click('#close');

  // The payment survives an offline reload and cannot be claimed twice.
  await goOffline(page);
  assert.equal(balance(await saved(page)), 8);
  assert.ok(await page.isVisible('#next'));
  assert.ok(await food(page, 'tea').isDisabled());
  await page.keyboard.press('Enter');
  assert.equal(await request.textContent(), 'おにぎりをふたつください');
  assert.equal(balance(await saved(page)), 8);
  assert.ok(await gloss(page,'rice').isHidden());
  assert.equal(await page.textContent('#request em'), 'ふたつ');

  await food(page, 'rice').click();
  assert.doesNotMatch(await page.getAttribute('#shizuku img','src'), /rice\.webp$/);
  await page.click('#serve');
  assert.match(await page.innerText('#translation'), /ひとつ.*1.*ふたつ.*2/);
  assert.match(await hint(page).innerText(), /Show answer/i);
  assert.deepEqual(await guided(page), []);
  assert.equal(await tray.count(), 1);
  assert.equal(balance(await saved(page)), 8);
  await hint(page).click();
  assert.match(await page.innerText('#translation'), /Rice ball × 2/);
  assert.deepEqual(await guided(page), ['rice']);
  assert.ok(await page.isVisible('#tray .missing'));
  assert.ok(await gloss(page,'rice').isVisible());
  await page.reload();
  assert.equal(await tray.count(), 1);
  await food(page, 'rice').click();
  await page.click('#serve');
  assert.equal(balance(await saved(page)), 16);
  assert.equal((await saved(page)).queue.at(-1).id, 'dango-2', 'practice a missed quantity after another guest');
  await page.reload();
  await page.click('#next');

  assert.equal(await request.textContent(), 'おにぎりをひとつください');
  assert.ok(await page.isHidden('#translation'));
  await hint(page).click();
  assert.match(await page.innerText('#translation'), /ひとつ/);
  assert.doesNotMatch(await page.innerText('#translation'), /Rice ball/);
  await food(page, 'rice').click();
  await page.click('#serve');
  await page.click('#next');
  assert.equal(await request.textContent(), 'だんごをふたつください');
  assert.match(await page.innerText('#translation'), /skewer/);
  await food(page, 'dango').click();
  await food(page, 'dango').click();
  await page.click('#serve');
  assert.equal(balance(await saved(page)), 32);
  const { stats } = await saved(page);
  assert.equal(stats.orders, 4);
  assert.equal(stats.solo, 1);
  assert.equal(stats.amount, 1);
  assert.equal(stats.food, 1);

  await page.click('#next');
  await page.click('[data-page="shop"]');
  assert.ok(await page.isDisabled('[data-buy="lucky"]'));
  const cup = page.locator('[data-buy="cup"]');
  const tea = food(page, 'tea').locator('img.dish');
  await cup.click();
  assert.match(await tea.getAttribute('src'), /cup\.webp$/);
  await cup.click();
  assert.match(await tea.getAttribute('src'), /tea\.webp$/);
  await cup.click();
  assert.equal(balance(await saved(page)), 24, 'changing decor must not cost more coins');
  await page.click('[data-buy="lantern"]');
  await page.click('#continue');
  await page.reload();
  assert.equal(await page.textContent('#night'), 'Night 2');
  assert.equal(await request.textContent(), 'だんごをふたつください');
  assert.equal(balance(await saved(page)), 8);
  assert.match(await tea.getAttribute('src'), /cup\.webp$/);
  assert.ok(await page.isVisible('#lantern'));
  assert.equal(await tray.count(), 0);
  await page.close();
}

async function phone(page) {
  assert.equal(await page.getAttribute('html', 'lang'), 'es');
  assert.match(await food(page, 'tea').innerText(), /Té/);
  await page.clock.pauseAt(Date.now() + 60000);
  await checkHostNames(page);
  const bookName = page.getByRole('dialog').getByText('Shizuku', { exact:true });
  await page.tap('#shizuku');
  assert.ok(await page.isVisible('[data-say="three"]'));
  assert.ok(await bookName.isVisible());
  await checkHostNames(page, 'Shizuku');
  await page.clock.fastForward(250);
  await page.tap('#close');
  await checkTapTimeout(page, 'Shizuku', 250);
  await food(page, 'tea').tap();
  const before = await saved(page);
  await page.tap('#stall');
  await page.tap('[data-page="settings"]');
  await page.tap('[data-language]');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  assert.ok(await page.isVisible('#preferences'), 'Escape dismisses just the language picker');
  assert.equal(await page.inputValue('[data-language]'), 'auto');
  await page.tap('[data-language]');
  await page.tap('[data-language] option[value="pt"]');
  assert.equal(await page.textContent('#heading'), 'Configurações e ajuda');
  await page.tap('#close');
  assert.deepEqual(await saved(page), before);
  assert.match(await food(page, 'tea').innerText(), /Chá/);
  assert.equal(await page.textContent('#request'), 'おちゃをください');
  await page.tap('#serve');
  await page.reload();
  assert.equal(await page.getAttribute('html', 'lang'), 'pt');
  assert.equal(balance(await saved(page)), 8);
  assert.equal((await saved(page)).stats.solo, 1, 'opening the phrasebook is free study');
  await page.tap('#next');
  assert.equal(await page.textContent('#request'), 'おにぎりをふたつください');
  assert.ok(await gloss(page,'rice').isHidden());
  await page.tap('#stall');
  await page.tap('[data-page="settings"]');
  await page.tap('#translations');
  await page.tap('#close');
  await page.reload();
  assert.ok(await gloss(page,'rice').isVisible());
  assert.match(await food(page,'rice').innerText(), /Bolinho de arroz/);
  assert.ok(await page.isHidden('#translation'), 'dish translations never reveal the full order');
  assert.equal((await saved(page)).queue[0].helped, false);

  // Exercise both host labels at their most constrained portrait size.
  await page.setViewportSize({ width:320, height:640 });
  await food(page,'rice').tap();
  await page.tap('#serve');
  assert.match(await page.innerText('#translation'), /ひとつ.*ふたつ/);
  await checkHostNames(page);
  await page.tap('#shizuku .staffLabel');
  assert.ok(await page.isVisible('[data-say="two"]'));
  assert.ok(await bookName.isVisible());
  await checkTapTimeout(page, 'Shizuku');
  assert.ok(await bookName.isHidden());
  await page.tap('#close');
  await checkHostNames(page);
  await hint(page).tap();
  await checkTapTimeout(page, 'Aoba');
  assert.match(await page.innerText('#translation'), /Bolinho de arroz × 2/);
  await food(page,'rice').tap();
  await page.tap('#serve');
  await page.tap('#stall');
  assert.equal(await page.textContent('#coins'), '16');
  await page.tap('[data-page="shop"]');
  assert.ok(await page.isEnabled('[data-buy="lantern"]'));
  await page.close();
}

// Use actual touch events. Mouse dragTo cannot exercise the delayed or
// missing compatibility click that mobile browsers can send after a drop.
async function touchCounter(page) {
  const session=await page.context().newCDPSession(page);
  const center=async locator=>{
    const r=await locator.boundingBox();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  };
  const rice=food(page,'rice'), tray=page.locator('#tray');
  const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  async function drag(target, cancel=false) {
    const from=await center(rice), to=await center(target);
    await touch('touchStart',from);
    await touch('touchMove',{x:(from.x+to.x)/2,y:(from.y+to.y)/2});
    await touch('touchMove',to);
    await page.locator('.inHand').waitFor();
    await touch(cancel?'touchCancel':'touchEnd');
    await page.locator('.inHand').waitFor({state:'detached'});
  }
  await drag(page.locator('#shizuku'));
  await drag(tray,true);
  assert.deepEqual((await saved(page)).tray,[]);
  await drag(tray);
  await page.setViewportSize({width:844, height:390});
  assert.deepEqual((await saved(page)).tray,['rice']);
  await drag(tray);
  assert.deepEqual((await saved(page)).tray,['rice','rice']);
  await rice.tap();
  assert.deepEqual((await saved(page)).tray,['rice','rice','rice']);
  await page.setViewportSize({width:480, height:480});
  await tray.locator('button').first().tap();
  await page.tap('#undo');
  assert.deepEqual((await saved(page)).tray,['rice']);
  await page.close();
}

async function listening(page) {
  await settings(page);
  await page.check('#listening');
  await page.click('#close');
  assert.ok(await page.isVisible('#showText'));
  assert.doesNotMatch(await page.textContent('#request'), /おちゃ/);
  await page.click('#volume');
  assert.ok(await page.isHidden('#replay'));
  assert.equal(await page.textContent('#request'), 'おちゃをください');
  await page.click('#volume');
  assert.ok(await page.isVisible('#showText'));
  // Block the recording in a context without a service worker to exercise
  // the failure path even when the regular game has cached the entire shift.
  await page.route('**/voice/tanuki/tea-0.mp3', route => route.abort());
  await page.keyboard.press('Space');
  await page.locator('#request').filter({ hasText: 'おちゃをください' }).waitFor();
  assert.ok(await page.isHidden('#showText'));

  // Deferring the opening guest must not leave the tea translation on the fox's order.
  await page.click('#volume');
  await settings(page);
  await page.click('#later');
  assert.equal(await page.textContent('#request'), 'おにぎりをふたつください');
  assert.ok(await page.isHidden('#translation'));
  await page.keyboard.press('h');
  assert.match(await page.innerText('#translation'), /ふたつ/);
  assert.deepEqual(await guided(page), []);
  await page.keyboard.press('h');
  assert.match(await page.innerText('#translation'), /Rice ball × 2/);
  assert.deepEqual(await guided(page), ['rice']);
  await page.close();
}

async function originalSave(page) {
  // An existing player's v1 save predates the translation preference and adaptive practice.
  const old = {
    night:5, queue:[
      { id:'tea-rice', guest:'tanuki', helped:false },
      { id:'rice-dango', guest:'fox', helped:false },
      { id:'dango-tea', guest:'rabbit', helped:false },
      { id:'udon-tea', guest:'cat', helped:false }
    ],
    paid:false, tray:['rice'], solo:0, owned:['cup'], hidden:[], review:['tea-2'],
    sound:false, music:false, calm:true, listening:false,
    stats:{ orders:16, solo:15, listening:4, food:0, amount:1 }
  };
  await page.evaluate(value => localStorage.setItem('midnight-yatai.v1', JSON.stringify(value)), old);
  await page.reload();
  assert.equal(await page.textContent('#request'), 'おちゃとおにぎりをください');
  assert.equal(await page.locator('#tray button').count(), 1);
  assert.match(await food(page,'tea').locator('.dish').getAttribute('src'), /cup\.webp$/);
  const restored = await saved(page);
  for (const [key,value] of Object.entries(old)) assert.deepEqual(restored[key], value, key);
  assert.ok(await gloss(page,'tea').isHidden());
  await page.click('#undo');
  await hint(page).click();
  assert.match(await page.getAttribute('#aoba img', 'src'), /aoba\/tip\.webp$/);
  assert.equal(await page.textContent('#request em'), 'と');
  assert.deepEqual(await guided(page), []);
  await hint(page).click();
  assert.match(await page.getAttribute('#aoba img', 'src'), /aoba\/tea\.webp$/);
  await page.locator('#aoba img').evaluate(img => img.decode());
  assert.deepEqual(await guided(page), ['rice','tea'], 'either dish can go first');
  await food(page,'rice').click();
  assert.deepEqual(await guided(page), ['tea']);
  await food(page,'tea').click();
  await page.click('#serve');
  assert.equal((await saved(page)).stats.orders, 17);
  assert.equal(balance(await saved(page)), 128);
  await page.close();
}

async function standalone(page) {
  const url = new URL('../../.release/Midnight-Yatai.html', import.meta.url);
  await page.context().setOffline(true);
  await page.goto(url.href);
  await page.locator('#menu button').first().waitFor();
  assert.ok(await page.isVisible('#aoba'));
  await page.locator('#aoba img').evaluate(img => img.decode());
  await food(page,'rice').dragTo(page.locator('#shizuku'));
  assert.deepEqual((await saved(page)).tray, [], 'drops outside the tray are cancelled');
  await food(page,'tea').dragTo(page.locator('#tray'));
  assert.deepEqual((await saved(page)).tray, ['tea'], 'a drag places just one serving');
  await page.click('#undo');

  // Play through the festival with the browser offline, including a phone rotation.
  for (let n=1; n<=nights.length; n++) {
    if (n===3) await page.setViewportSize({ width:375, height:812 });
    if (n===5) await page.setViewportSize({ width:844, height:390 });
    for (let i=0; i<4; i++) {
      const state = await saved(page);
      const order = current(state);
      assert.equal(state.night,n);
      assert.equal(order.id, nights[n-1][i], 'unassisted play keeps the scripted orders');
      assert.equal(await page.textContent('#request'), order.text);
      for (const id of order.servings.reverse()) await food(page,id).click();
      await page.click('#serve');
      assert.equal(balance(await saved(page)), 8*((n-1)*4+i+1));
      await page.click('#next');
    }
    if (n===nights.length) assert.match(await page.textContent('#content'), /Festival complete/);
    await page.click('#continue');
  }
  const state = await saved(page);
  assert.equal(state.night,7);
  assert.equal(state.stats.orders,24);
  assert.equal(state.stats.solo,24);
  await page.close();
}

accessSync(new URL('../dist/index.html', import.meta.url));
const server = spawn(process.execPath, ['scripts/serve.js', '--dist'], {
  cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit']
});
let browser;
try {
  const [line] = await once(server.stdout, 'data');
  const url = line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)[0];
  browser = await chromium.launch();
  const failures = [];
  async function open({ withClock = false, ...options } = {}) {
    const page = await browser.newPage({ locale: 'en-US', reducedMotion: 'reduce', ...options });
    if (withClock) await page.clock.install();
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) failures.push(response.status() + ' ' + response.url());
    });
    await page.goto(url);
    await page.locator('#menu button').first().waitFor();
    return page;
  }
  await shift(await open());
  await phone(await open({ withClock:true, locale: 'es-AR', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }));
  await touchCounter(await open({ isMobile:true, hasTouch:true, viewport:{ width:320, height:480 } }));
  await cast(await open({ serviceWorkers: 'block' }));
  await listening(await open({ serviceWorkers: 'block' }));
  await originalSave(await open());
  if (process.argv.includes('--standalone')) {
    const file = await browser.newPage({ locale:'en', reducedMotion:'reduce', offline:true });
    file.on('pageerror',error=>failures.push(error.message));
    file.setDefaultTimeout(8000);
    await standalone(file);
    console.log('Passed all six nights in the offline standalone file.');
  }
  assert.deepEqual(failures, []);
  console.log('Passed staged help, practice, mixed orders, legacy saves, offline resume, shop, keyboard, touch, language and audio fallback tests.');
} finally {
  server.kill();
  await browser?.close();
}
