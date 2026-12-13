'use strict';
const assert = require('node:assert/strict');

async function checkLanguages(browser, origin) {
  const context = await browser.newContext({ locale: 'pt-BR', viewport: { width: 390, height: 844 },
    isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(origin);
    await page.waitForFunction(() => !!window.KanaRain);
    assert.equal(await page.locator('html').getAttribute('lang'), 'pt');
    assert.equal(await page.locator('#startBtn span').first().innerText(), 'Entrar no jardim');
    await page.click('#startBtn');
    await page.click('#skipCountdown');
    await page.fill('#answer', 'k');
    await page.click('#pauseBtn');
    const snapshot = () => page.evaluate(() => {
      const { t, target, lives, correct, paused } = KanaRain.state;
      return [t, target.id, lives, correct, paused, document.querySelector('#answer').value];
    });
    const before = await snapshot();
    assert.deepEqual(before.slice(-2), [true, 'k']);
    await page.click('#pauseSettingsBtn');
    await page.selectOption('#language', 'es');
    assert.equal(await page.innerText('#settingsTitle'), 'Tu lluvia');
    assert.deepEqual(await snapshot(), before);
    await page.click('#saveSettings');
    assert.equal(await page.innerText('#pauseTitle'), 'Un momento de calma.');
    await page.click('#resumeBtn');
    await page.click('#skipCountdown');
    assert.equal(await page.inputValue('#answer'), 'k');
    assert.equal(await page.innerText('#inputFormat'), 'Escribe en romaji');
    await page.click('#pauseBtn');
    await page.click('#finishBtn');
    assert.match(await page.innerText('#resultStats'), /ACIERTOS/);
    await page.goto(origin + 'about.html');
    assert.equal(await page.locator('html').getAttribute('lang'), 'es');
    assert.equal(await page.innerText('#how-to-play h2'), 'Cómo jugar');
    await page.goto(origin + 'art.html');
    assert.equal(await page.innerText('h1'), 'Un jardín imaginado.');
    await page.goto(origin + 'privacy.html');
    assert.equal(await page.innerText('h1'), 'Privacidad y cookies');
    await page.selectOption('header select', 'auto');
    assert.equal(await page.innerText('h1'), 'Privacidade e cookies');
    await page.goto(origin);
    await page.waitForFunction(() => !!window.KanaRain);
    assert.equal(await page.locator('html').getAttribute('lang'), 'pt');
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
  console.log('PASS: device languages, live settings, paused input, results, guides and automatic reset.');
}
module.exports = { checkLanguages };
