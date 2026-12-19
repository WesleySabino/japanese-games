'use strict';
// Isolated touch profile. Set KANA_RAIN_TEST_ORIGIN to exercise a local build.
const assert = require('node:assert/strict');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {chromium,webkit} = require('playwright');

const port = '4271';
const origin = new URL(process.env.KANA_RAIN_TEST_ORIGIN || 'http://127.0.0.1:'+port);
const webkitPath = process.env.KANA_RAIN_WEBKIT;
let server, browser;

async function resize(page,width,height) {
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>{
    const world = document.querySelector('.game-world');
    return world.clientWidth===w && Math.abs(world.clientHeight-h)<1;
  },[width,height]);
  // The dock resizes on the next frame and the playfield follows it.
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
}

async function checkControls(page,selectors) {
  const issues = await page.evaluate(names=>names.flatMap(name=>{
    const el = document.querySelector(name);
    const {left,top,right,bottom,width,height} = el.getBoundingClientRect();
    const center = document.elementFromPoint(left+width/2,top+height/2);
    if (!width || !height || left < -1 || top < -1 || right>innerWidth+1 || bottom>innerHeight+1 || !el.contains(center)) {
      return [{name,viewport:[innerWidth,innerHeight],bounds:[left,top,right,bottom],hit:center?.id}];
    }
    return [];
  }),selectors);
  assert.deepEqual(issues,[],'each control must stay visible and tappable after rotation');
}

async function run() {
  assert.ok(['127.0.0.1','localhost'].includes(origin.hostname));
  if (!process.env.KANA_RAIN_TEST_ORIGIN) {
    server = spawn(process.execPath,[path.join(__dirname,'../scripts/serve.cjs')],{
      env:{...process.env,PORT:port},stdio:['ignore','pipe','inherit']
    });
    await new Promise((resolve,reject)=>{
      server.stdout.once('data',resolve);
      server.once('error',reject);
      server.once('exit',code=>reject(new Error('Test server exited '+code)));
    });
  }
  browser = webkitPath ? await webkit.launch({executablePath:webkitPath}) : await chromium.launch();
  const context = await browser.newContext({
    isMobile:true,hasTouch:true,viewport:{width:320,height:460},locale:'pt-BR',
    serviceWorkers:'block',reducedMotion:'reduce'
  });
  await context.addCookies([{name:'ng_analytics_consent',value:'denied',url:origin.href,sameSite:'Lax'}]);
  const page = await context.newPage(), errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin.href);
  await page.waitForSelector('#chooseTutor:enabled');
  await checkControls(page,['#chooseTutor','#echoBtn','#startBtn','#mode','#soundBtn','#helpBtn']);
  await page.evaluate(()=>{
    const play = KanaAudio.playEcho;
    window.started = [];
    KanaAudio.playEcho = async symbol=>{
      const success = await play(symbol);
      if (success) window.started.push(symbol);
      return success;
    };
  });
  await page.tap('#chooseTutor');
  await resize(page,912,456);
  await checkControls(page,['#tutorConfirm','#tutorCancel']);
  await page.tap('#tutorCancel');
  await resize(page,568,320);
  await page.tap('#echoBtn');
  await checkControls(page,['#echoExit','#echoTutor','#echoStart','#echoSet']);
  await page.tap('#echoStart');
  await page.waitForFunction(()=>started.length===1);
  await page.tap('#echoPause');
  await checkControls(page,['#echoResume','#echoFinish']);
  const time = await page.textContent('#echoTime');
  await resize(page,320,568);
  assert.equal(await page.textContent('#echoTime'),time);
  await page.tap('#echoResume');
  await page.waitForFunction(()=>started.length===2);
  const [first,replayed] = await page.evaluate(()=>started);
  assert.equal(replayed,first,'resume restores the same spoken prompt');
  const lanes = page.locator('#echoField button');
  const index = (await page.locator('.echo-drop').allTextContents()).indexOf(first);
  assert.ok(index>=0,'the original answer is still available');
  await lanes.nth(index).tap();
  await page.waitForFunction(()=>document.getElementById('echoScore').textContent==='1');
  await page.tap('#echoPause');
  await page.tap('#echoFinish');
  await resize(page,568,320);
  await checkControls(page,['#echoAgain','#echoChange','#echoExit']);
  await page.tap('#echoExit');
  await page.tap('#echoBtn');
  await page.waitForSelector('#echoSetup');
  assert.equal(await page.evaluate(()=>KanaAudio.state),'idle');
  await page.tap('#echoExit');

  // At these widths a stale 570px dock cap used to put the sound control on top of the keyboard toggle.
  await resize(page,640,960);
  await page.tap('#startBtn');
  await page.tap('#skipCountdown');
  await checkControls(page,['#soundBtn','#progressBtn','#listenBtn','#keyboardBtn','#pauseBtn']);
  await page.tap('#keyboardBtn');
  await page.waitForSelector('#keyboard',{state:'hidden'});
  assert.equal(await page.evaluate(()=>KanaAudio.enabled),true);
  await page.tap('#keyboardBtn');
  await page.waitForSelector('#keyboard');
  const key = await page.evaluate(()=>KanaRain.padPath(KanaRain.state.target.id));
  await page.waitForTimeout(100); // allow the pad's tap guard to expire
  await page.tap('[data-family="'+key.family+'"]');
  await resize(page,844,390);
  const slot = '[data-slot="'+key.slot+'"]';
  await checkControls(page,[slot,'#pauseBtn','#keyboardBtn']);
  await page.tap(slot);
  await page.waitForFunction(()=>KanaRain.state.correct===1);
  await page.tap('#pauseBtn');
  await resize(page,390,844);
  await page.tap('#finishBtn');
  await page.tap('#backBtn');
  await page.waitForSelector('#welcome');
  assert.equal(await page.evaluate(()=>Learner.attempts().length),1);
  assert.deepEqual(errors,[]);
  console.log('PASS: touch targets, reduced motion, rotation, Echo pause and re-entry, and a two-tap reading answer across orientations.');
}

run().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{
  await browser?.close();
  if (server?.exitCode===null) server.kill();
});
