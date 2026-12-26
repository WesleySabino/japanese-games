import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { accessSync } from 'node:fs';
import { chromium } from 'playwright';
import { perSeason, position, puzzles, seasons, storageKey, words } from '../src/garden.js';

const failures = [];
const tile = (page, kana) => page.locator('#tray .tile').filter({ hasText: kana });
const slots = page => page.locator('#slots .tile');
const current = async page => (await slots(page).allTextContents()).join('').trim();

async function blockedScripts(browser, url) {
  // A first visit has no cached game to fall back on if a script fails.
  const page = await browser.newPage({ locale: 'en-US', serviceWorkers: 'block', reducedMotion: 'reduce' });
  page.on('pageerror', error => failures.push(error.message));
  await page.route(url => url.pathname.endsWith('.js'), route => route.abort());
  await page.goto(url);
  assert.equal(await page.innerText('#goal'), 'Make a turtle', 'the first puzzle must load without external scripts');
  assert.equal(await current(page), 'かさ');
  for (const selector of ['#goal', '#picture', '#actor img', '#slots .tile', '#tray .tile']) {
    assert.ok(await page.locator(selector).first().isVisible(), selector + ' should be visible');
  }
  await page.evaluate(() => Promise.all([...document.querySelectorAll('#picture, #actor img')].map(img => img.decode())));
  await tile(page, 'め').click();
  await slots(page).nth(1).click();
  await page.locator('#nextPuzzle').waitFor();
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  const solved = await save();
  assert.equal(solved.done, 1);
  await page.reload();
  assert.equal(await current(page), 'かめ');
  assert.ok(await page.locator('#nextPuzzle').isVisible());
  assert.deepEqual(await save(), solved);
  await page.close();
}

async function goOffline(page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.context().setOffline(true);
  const response = await page.reload();
  assert.ok(response.fromServiceWorker(), 'the installed game should handle reloads');
  // Decode even the words we haven't played yet, while the network is off.
  await page.evaluate(async ids => {
    const audio = new OfflineAudioContext(1, 1, 44100);
    for (const id of ids) {
      const image = new Image();
      image.src = `assets/words/${id}.webp`;
      await image.decode();
      const clip = await fetch(`assets/voice/${id}.mp3`);
      const word = await audio.decodeAudioData(await clip.arrayBuffer());
      if (word.duration < 0.25 || word.duration > 2 || !word.getChannelData(0).some(x => Math.abs(x) > 0.05)) {
        throw new Error('Expected one audible two-kana word for ' + id);
      }
    }
  }, Object.keys(words));
}

async function journey(page) {
  const next = page.locator('#nextPuzzle');
  const target = page.locator('#target');
  await page.locator('#wordbook').click();
  await page.locator('#panel').waitFor();
  await page.locator('#panel .close').click();
  await page.locator('#panel').waitFor({ state: 'hidden' });

  for (const [i, puzzle] of puzzles.entries()) {
    const { from, to } = puzzle;
    if (i === 2) await goOffline(page);
    await page.locator('#tray .tile').first().waitFor();
    assert.equal(await current(page), from, `puzzle ${i + 1}`);
    assert.match(await page.locator('#season').textContent(), new RegExp(seasons[Math.floor(i / perSeason)], 'i'));
    if (i < 2) assert.equal(await target.textContent(), to);
    if (i === 2 || i === 4) {
      assert.notEqual(await target.textContent(), to, 'a familiar word should start hidden');
      if (i === 2) {
        // Rain makes a real word here, but our spirit needs an umbrella.
        await tile(page, 'あ').click();
        await slots(page).first().click();
        assert.ok(await next.isHidden());
      } else await page.locator('#hint').click();
      await target.filter({ hasText: to }).waitFor();
    }
    const at = position(puzzle);
    const replacement = tile(page, to[at]);
    const slot = slots(page).nth(at);
    if (i === 0) await replacement.dragTo(slot);
    else if (i === 1) {
      await replacement.press('Enter');
      await slot.press('Enter');
    } else {
      await replacement.click();
      await slot.click();
    }
    await next.waitFor();
    assert.equal(await current(page), to, `solving ${from} → ${to}`);
    if (i + 1 < puzzles.length) await next.click();
  }
}

async function extras(page) {
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  const campaign = await save();
  const next = page.locator('#nextPuzzle');
  async function changeTo(to) {
    const at = position({ from: await current(page), to });
    await tile(page, to[at]).click();
    await slots(page).nth(at).click();
    assert.equal(await current(page), to);
  }

  await page.locator('#journey').click();
  await page.locator('#secret').click();
  for (const via of ['かめ', 'あさ']) {
    assert.equal(await current(page), 'かさ');
    await changeTo(via);
    assert.ok(await next.isHidden());
    await changeTo('あめ');
    await next.click();
  }
  assert.match(await page.locator('#secret').textContent(), /2\s*\/\s*2/);
  await page.locator('#resume').click();
  assert.deepEqual((await save()).book, campaign.book, 'secret paths are separate from recall');
  assert.equal(await current(page), campaign.round.to);

  await page.locator('#wordbook').click();
  assert.equal(await page.locator('#panel .word').count(), Object.keys(words).length);
  await page.locator('#practice').click();
  assert.equal(await page.locator('#tray .tile').count(), 5);
  await page.locator('#hint').click();
  const answer = await page.locator('#target').textContent();
  await changeTo(answer);
  await next.click();
  assert.equal(await page.locator('#season').textContent(), 'Practice');

  // A reload during review returns to the last story puzzle with both bonuses intact.
  await page.reload();
  await next.waitFor();
  const resumed = await save();
  assert.equal(await current(page), puzzles.at(-1).to);
  assert.equal(resumed.index, puzzles.length - 1);
  assert.equal(resumed.done, puzzles.length);
  assert.deepEqual(resumed.round, campaign.round);
  assert.deepEqual(resumed.paths.sort(), ['あさ', 'かめ']);
  assert.equal(resumed.book[answer].guided, campaign.book[answer].guided + 1);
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
  await blockedScripts(browser, url);
  async function open(options) {
    const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => failures.push(error.message));
    await page.goto(url);
    return page;
  }
  const translated = await open({ locale: 'es-AR', viewport: { width: 375, height: 812 } });
  await translated.locator('#tray .tile').first().waitFor();
  assert.equal(await translated.innerText('#goal'), 'Quiero una tortuga');
  assert.equal(await translated.innerText('#source'), 'Paraguas');
  await tile(translated, 'め').click();
  const before = await translated.evaluate(key => localStorage.getItem(key), storageKey);
  await translated.click('#settings');
  assert.match(await translated.locator('#panel details').textContent(), /Shizuku lee/);
  await translated.click('#language');
  await translated.keyboard.press('End');
  await translated.keyboard.press('Enter');
  assert.equal(await translated.inputValue('#language'), 'pt');
  assert.equal(await translated.evaluate(() => document.activeElement.id), 'language', 'translation restores keyboard focus');
  assert.equal(await translated.innerText('#heading'), 'Configurações e ajuda');
  assert.match(await translated.locator('#panel details').textContent(), /Shizuku lê/);
  assert.equal(await translated.evaluate(key => localStorage.getItem(key), storageKey), before);
  await translated.click('[data-analytics-settings]');
  assert.equal(await translated.innerText('#ng-analytics-title'), 'Estatísticas opcionais');
  await translated.click('.ng-analytics-dialog select');
  await translated.keyboard.press('Escape');
  assert.ok(await translated.isVisible('.ng-analytics-dialog'), 'Escape closes only the language picker');
  await translated.click('[data-choice="denied"]');
  await translated.click('#panel .close');
  assert.equal(await translated.innerText('#goal'), 'Quero uma tartaruga');
  await slots(translated).nth(1).click();
  assert.equal(await translated.innerText('#goal'), 'Tartaruga');
  await translated.reload();
  await translated.locator('#nextPuzzle').waitFor();
  assert.equal(await translated.innerText('#season'), 'Primavera');
  assert.equal(await translated.locator('html').getAttribute('lang'), 'pt');
  assert.equal(await current(translated), 'かめ');
  await translated.click('#wordbook');
  assert.match(await translated.innerText('#content'), /Guarda-chuva/);
  await translated.close();
  const fallback = await open({ locale: 'ja-JP' });
  await fallback.locator('#tray .tile').first().waitFor();
  assert.equal(await fallback.locator('html').getAttribute('lang'), 'en');
  assert.equal(await fallback.innerText('#goal'), 'Make a turtle');
  await fallback.close();
  const desktop = await open();
  await journey(desktop);
  await extras(desktop);
  const phone = await open({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
  await goOffline(phone);
  await phone.tap('#settings');
  await phone.tap('#language');
  await phone.tap('#language option[value="es"]');
  assert.equal(await phone.getAttribute('html', 'lang'), 'es');
  await phone.selectOption('#language', 'auto');
  await phone.tap('#panel .close');
  await phone.locator('#actor').tap();
  await phone.locator('#source.playing').waitFor();
  await phone.locator('#listenGoal').tap();
  await phone.locator('#listenGoal.playing').waitFor();
  await phone.locator('#wordbook').tap();
  await phone.locator('#panel [data-word="かさ"]').tap();
  await phone.locator('#panel [data-word="かさ"].playing').waitFor();
  await phone.locator('#panel .close').tap();
  await tile(phone, 'め').tap();
  await slots(phone).nth(1).tap();
  await phone.locator('#nextPuzzle').waitFor();
  assert.equal(await current(phone), 'かめ');

  // The one-file edition must start without ever having a network connection.
  const local = await browser.newPage({ offline: true });
  local.on('pageerror', error => failures.push(error.message));
  local.on('request', req => {
    if (req.url().startsWith('http')) failures.push('External file dependency: ' + req.url());
  });
  await local.goto(new URL('../.release/Kotoba-Bloom.html', import.meta.url).href);
  await local.locator('#tray .tile').first().waitFor();
  await local.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, img => img.decode()));
    if (!document.fonts.check('700 32px Zen')) throw new Error('Kana font missing');
  });
  await local.locator('#listenGoal').click();
  await local.locator('#listenGoal.playing').waitFor();
  await local.locator('#settings').click();
  assert.match(await local.locator('#panel details').textContent(), /Shizuku reads/);
  assert.equal(await local.locator('[data-analytics-settings]').count(), 0);
  await local.selectOption('#language', 'pt');
  assert.equal(await local.innerText('#heading'), 'Configurações e ajuda');
  await local.selectOption('#language', 'en');
  await local.locator('#soundChoice').uncheck();
  await local.locator('#motionChoice').check();
  await local.keyboard.press('Escape');
  assert.equal(await local.locator('#volume').getAttribute('aria-label'), 'Turn on sound');
  await local.locator('#garden.calm').waitFor();
  await local.locator('#hint').click();
  assert.match(await local.locator('#message').textContent(), /Replace.*さ.*め/);
  await local.keyboard.press('2');
  await local.keyboard.press('2');
  assert.equal(await current(local), 'かめ');
  await local.reload();
  await local.locator('#nextPuzzle').waitFor();
  assert.equal(await local.locator('#volume').getAttribute('aria-label'), 'Turn on sound');
  await local.locator('#garden.calm').waitFor();
  await local.locator('#nextPuzzle').click();
  await local.locator('#hint').click();
  assert.match(await local.locator('#message').textContent(), /Replace.*か.*あ/);
  assert.deepEqual(failures, []);
  console.log(`Passed ${puzzles.length} puzzles, both secret paths, practice, desktop and touch controls, offline reload, art, audio and standalone play.`);
} finally {
  server.kill();
  await browser?.close();
}
