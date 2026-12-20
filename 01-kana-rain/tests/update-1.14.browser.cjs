'use strict';
// Exercise a game in progress while its service worker upgrades.
// Use only the pinned production fixture, a disposable browser and synthetic progress.
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { baselineBuild, currentBuild, hash } = require('./helpers/update-fixture.cjs');

async function snapshot(page) {
  // Wait for the app's own save. Never repair an unsaved result here.
  await page.waitForFunction(() => Learner.persistenceStatus().state === 'saved');
  const { memory, journal, database } = await page.evaluate(async () => {
    const key = 'jp-learner-v1:protected:v1';
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('kana-garden');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const read = db.transaction('learner').objectStore('learner').get(key);
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
        db.close();
      };
    });
    return { memory: JSON.parse(Learner.export()), journal: JSON.parse(localStorage.getItem(key)), database };
  });
  assert.deepEqual(journal, memory, 'latest progress in the protected journal');
  assert.deepEqual(database, memory, 'latest progress in IndexedDB');
  return memory;
}

async function install(page, expected) {
  const state = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
    const worker = registration.installing || registration.waiting;
    if (!worker) return registration.active?.state;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Installation timeout')), 30000);
      function observe() {
        if (['activated', 'redundant'].includes(worker.state)) {
          clearTimeout(timeout);
          resolve(worker.state);
        }
      }
      worker.addEventListener('statechange', observe);
      observe();
    });
  });
  assert.equal(state, expected);
}

async function scenario(browser, mobile, old, candidate) {
  let served = old, interrupted = false, failed = false, offline = false;
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    if (offline) return res.destroy();
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = pathname === '/' ? '/index.html' : pathname;
    if (interrupted && file === '/assets/menu/wordmark.webp') {
      failed = true;
      return res.writeHead(503).end();
    }
    const bytes = served.files.get(file);
    res.writeHead(bytes ? 200 : 404, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  });
  const context = await browser.newContext({ isMobile: mobile, hasTouch: mobile, viewport: mobile ? { width: 360, height: 640 } : { width: 1366, height: 768 } });
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const url = 'http://127.0.0.1:' + server.address().port;
    await context.addCookies([{ name: 'ng_analytics_consent', value: 'denied', url }]);
    await context.route('**/*', route => new URL(route.request().url()).origin === url ? route.continue() : route.abort());
    const page = await context.newPage(), errors = [];
    const press = selector => page.locator(selector)[mobile ? 'tap' : 'click']();
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.goto(url);
    await page.waitForFunction(() => window.KanaRain && !!navigator.serviceWorker.controller);
    assert.deepEqual(await page.evaluate(() => caches.keys()), [old.cache]);

    // Build the returning player's history with the old learner and actual UI.
    await page.evaluate(async () => {
      const game = Learner.gameData('kana-rain');
      Object.assign(game, { katakanaUnlocked: true, journeyMixedUnlocked: true, rows: { hiragana: 27, katakana: 4 },
        reducedEffects: true, sound: true, best: { 'hira:normal:180': 37 }, sessions: 19 });
      Learner.record('kana:カ', 'form→sound', { gameId: 'kana-rain', correct: false, firstAttempt: true, response: 'ki', responseFormat: 'romaji', deferSave: true });
      Learner.recordExposure('kana:カ', 'form→sound', { gameId: 'kana-rain', reason: 'reference-audio', deferSave: true });
      await Learner.flush();
    });
    await page.reload();
    await page.waitForFunction(() => window.KanaRain && !document.querySelector('#mode option[value=kata]').disabled);
    const seeded = await snapshot(page);
    assert.equal(seeded.attemptLedger.length, 1);
    assert.ok(seeded.exposureLedger.some(item => item.itemId === 'kana:カ' && item.reason === 'reference-audio'));
    assert.ok(seeded.exposureLedger.some(item => item.reason === 'lesson-reference'), 'historical menu references are part of the prior save');

    // Keep the old document open during both a failed install and a successful retry.
    await press('#startBtn');
    await press('#skipCountdown');
    await press('#pauseBtn');
    const paused = await snapshot(page);
    served = candidate;
    interrupted = true;
    await install(page, 'redundant');
    assert.ok(failed);
    assert.ok((await page.evaluate(() => caches.keys())).includes(old.cache));
    assert.deepEqual(await snapshot(page), paused);
    interrupted = false;
    await install(page, 'activated');
    await page.waitForFunction(cache => caches.keys().then(keys => keys.includes(cache) && keys.length === 1), candidate.cache);
    assert.equal(await page.locator('#echoBtn').count(), 0, 'the old tab stays playable');
    assert.deepEqual(await snapshot(page), paused);

    async function answerOne() {
      await press('#skipCountdown');
      await page.waitForFunction(() => KanaRain.state.target && !KanaRain.state.paused);
      const target = await page.evaluate(() => {
        const drop = KanaRain.state.target;
        return { id: drop.id, pad: KanaRain.padPath(drop.id), reading: KanaRain.accepted(drop)[0] };
      });
      if (mobile) {
        await press('#keyboard [data-family="' + target.pad.family + '"]');
        await page.waitForTimeout(100); // Allow the sound pad's deliberate ghost-tap guard to expire.
        await press('#keyboard [data-slot="' + target.pad.slot + '"]');
      } else {
        await page.fill('#answer', target.reading);
        await page.press('#answer', 'Enter');
      }
      await page.waitForFunction(() => KanaRain.state.correct === 1);
      await press('#pauseBtn');
      await press('#finishBtn');
      await press('#backBtn');
      const saved = await snapshot(page);
      assert.equal(saved.attemptLedger.at(-1).itemId, target.id);
      assert.equal(saved.attemptLedger.at(-1).inputMethod, mobile ? 'composer' : 'typing');
      return saved;
    }
    await press('#resumeBtn');
    const before = await answerOne();
    assert.equal(before.attemptLedger.length, 2);
    assert.deepEqual(before.attemptLedger[0], seeded.attemptLedger[0]);
    assert.deepEqual(before.exposureLedger[0], seeded.exposureLedger[0]);

    // The first navigation into the new release happens without any network.
    offline = true;
    await context.setOffline(true);
    async function offlineReload() {
      await page.reload();
      await page.waitForFunction(() => window.KanaRain && KanaAudio.available && !!document.getElementById('echoBtn'));
      if (mobile) {
        assert.equal(await page.locator('#startBtn, #mode').filter({ visible: true }).count(), 0, 'reading stays hidden after the offline update');
        assert.ok(await page.locator('#echoBtn').isVisible());
      } else {
        assert.ok(await page.locator('#mode option[value=kata]').isEnabled());
      }
      return snapshot(page);
    }
    const firstLaunch = await offlineReload();
    assert.deepEqual(firstLaunch, before, 'the new menu preserves the complete 1.14 save without recording extra exposures');
    await press('#chooseTutor');
    await press('[data-choose-tutor=aoba]');
    await press('#tutorConfirm');
    assert.equal(await page.evaluate(() => KanaAudio.tutor), 'aoba');
    await press('#echoBtn');
    await page.selectOption('#echoSet', 'katakana');
    await press('#echoStart');
    await page.waitForFunction(() => document.getElementById('echoRain').dataset.pose === 'speak');
    await press('#echoField button:first-child');
    await page.locator('#echoField button:is(.caught, .wrong)').waitFor();
    await press('#echoPause');
    await press('#echoFinish');
    await press('#echoExit');
    assert.deepEqual(await snapshot(page), firstLaunch, 'listening never counts as reading');
    if (mobile) {
      assert.deepEqual(await offlineReload(), before, 'Echo and a second offline launch preserve the entire 1.14 reading history');
    } else {
      await page.selectOption('#mode', 'kata');
      await press('#startBtn');
      const after = await answerOne();
      assert.deepEqual(after.attemptLedger.slice(0, -1), before.attemptLedger, 'exactly one new answer');
      assert.deepEqual(after.exposureLedger.slice(0, before.exposureLedger.length), before.exposureLedger);
      assert.deepEqual(await offlineReload(), after, 'the offline reading answer and complete exposure history survive another reload');
    }
    assert.equal(await page.evaluate(() => KanaAudio.tutor), 'aoba');
    assert.deepEqual(errors, []);
    console.log('PASS: 1.14.0 to ' + candidate.cache + ', interrupted install, active old tab, offline upgrade, ' + (mobile ? 'touch Echo only.' : 'desktop Echo and reading.'));
  } finally {
    await context.close();
    await new Promise(resolve => server.close(resolve));
  }
}

(async () => {
  const old = baselineBuild('1.14.0'), candidate = currentBuild();
  // These are the entry document and worker hashes served by the public release.
  assert.equal(hash(old.files.get('/index.html')), 'c2720b8ba7d3e27b533689f6e53f93efa638185ac41ab14c590b51ab7fb35903');
  assert.equal(hash(old.files.get('/sw.js')), '4f33eb425eea09ffcde8f028e9c865a87cb4dab58d3cd273e6c492dae888fbd1');
  const browser = await chromium.launch();
  try {
    await scenario(browser, false, old, candidate);
    await scenario(browser, true, old, candidate);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
