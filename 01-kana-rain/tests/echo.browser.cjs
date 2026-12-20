'use strict';
// Real source page, recordings and inputs. Isolated browser profiles only.
const assert=require('node:assert/strict');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');

const port='4195',origin='http://127.0.0.1:'+port,errors=[];
let browser,server;

async function open(width,height,failPrompt=false){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await context.addCookies([{name:'ng_analytics_consent',value:'denied',url:origin,sameSite:'Lax'}]);
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(failPrompt&&url.pathname.endsWith('.mp3')){
      failPrompt=false;
      return route.fulfill({status:503});
    }
    return route.continue();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(7500);
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin);
  await page.waitForFunction(()=>!!window.KanaRain&&KanaAudio.available);
  await page.evaluate(()=>{
    // Observe the actual prompt without replacing its decoding or playback.
    window.prompts=[];
    const play=KanaAudio.playEcho;
    KanaAudio.playEcho=async symbol=>{
      const prompt={symbol};
      prompts.push(prompt);
      prompt.started=await play(symbol);
      return prompt.started;
    };
  });
  return page;
}
const readingState=page=>page.evaluate(()=>{
  const {rows,best,accuracy,novelty,katakanaNovelty,katakanaUnlocked,sessions}=KanaRain.gameData;
  return {rows,best,accuracy,novelty,katakanaNovelty,katakanaUnlocked,sessions,
    attempts:Learner.attempts(),exposures:Learner.exposures(),items:Learner.all(),session:KanaRain.lifecycle.session};
});
async function start(page){
  await page.locator('#echoBtn').tap();
  await page.locator('#echoRain[open] #echoStart').tap();
}
async function prompt(page,after=0){
  await page.waitForFunction(n=>prompts.length>n&&prompts.at(-1).started===true,after);
  return page.evaluate(()=>({count:prompts.length,symbol:prompts.at(-1).symbol}));
}
async function answer(page,symbol){
  const field=page.locator('#echoField');
  assert.equal(await field.getByRole('button',{name:/./}).count(),3,'all three lanes have accessible names');
  const labels=await field.locator('.echo-drop').allTextContents();
  assert.equal(new Set(labels).size,3);
  const index=labels.indexOf(symbol);
  assert.ok(index>=0,'spoken '+symbol+' appears among '+labels);
  return index;
}
async function score(page,points,streak){
  await page.waitForFunction(([points,streak])=>
    Number(document.querySelector('#echoScore').textContent)===points&&
    Number(document.querySelector('#echoStreak').textContent)===streak,[points,streak]);
}
async function finish(page){
  await page.locator('#echoPause').tap();
  await page.locator('#echoFinish').tap();
  await page.locator('#echoAgain').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>KanaAudio.playing),false);
}
async function play(){
  const page=await open(390,844);
  const before=await readingState(page);
  await start(page);
  const first=await prompt(page);
  const lanes=page.locator('#echoField button');
  const hit=lanes.nth(await answer(page,first.symbol));
  const box=await hit.boundingBox();
  assert.ok(box.width>90&&box.height>300,'the whole lane is tappable');
  // Catch near the water, far below the new drop.
  await hit.tap({position:{x:box.width/2,y:box.height-25}});
  await score(page,1,1);

  const second=await prompt(page,first.count);
  const index=await answer(page,second.symbol);
  await page.locator('#echoReplay').tap();
  const replay=await prompt(page,second.count);
  assert.equal(replay.symbol,second.symbol);
  const wrong=lanes.nth((index+1)%3);
  await wrong.tap();
  await page.locator('#echoField button.wrong').waitFor();
  await score(page,1,0);
  const retry=await prompt(page,replay.count);
  assert.equal(retry.symbol,second.symbol);
  await page.waitForTimeout(700); // allow the short correction feedback to finish
  await lanes.nth(index).tap();
  await score(page,2,0);

  const third=await prompt(page,retry.count);
  await page.locator('#echoPause').press('Enter');
  await page.locator('#echoResume').waitFor({state:'visible'});
  const frozen=await page.locator('#echoTime').textContent();
  await page.waitForTimeout(1100);
  assert.equal(await page.locator('#echoTime').textContent(),frozen);
  assert.equal(await page.evaluate(()=>KanaAudio.playing),false);
  await page.locator('#echoResume').press('Enter');
  const resumed=await prompt(page,third.count);
  assert.equal(resumed.symbol,third.symbol);
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.locator('#echoResume').tap();
  const returned=await prompt(page,resumed.count);
  assert.equal(returned.symbol,third.symbol);
  await lanes.nth(await answer(page,returned.symbol)).press('Enter');
  await score(page,3,1);
  await finish(page);
  await page.locator('#echoAgain').tap();
  const again=await prompt(page,returned.count);
  await score(page,0,0);
  const shortcut=await lanes.nth(await answer(page,again.symbol)).getAttribute('aria-keyshortcuts');
  await page.keyboard.press(shortcut);
  await score(page,1,1);
  await finish(page);
  await page.locator('#echoExit').tap();
  await page.locator('#echoRain').waitFor({state:'hidden'});
  assert.deepEqual(await readingState(page),before,'listening leaves the reading session and learning evidence intact');
  assert.equal(await page.isVisible('#startBtn'),false);
  const promptCount=await page.evaluate(()=>prompts.length);
  await page.keyboard.press('Enter');
  await page.waitForSelector('#echoSetup');
  assert.equal(await page.evaluate(()=>prompts.length),promptCount,'reopening setup does not play a kana');
  assert.deepEqual(await readingState(page),before);
  await page.context().close();
}
async function recover(){
  const page=await open(320,568,true);
  await start(page);
  await page.waitForFunction(()=>prompts[0]?.started===false);
  await page.locator('#echoResume').waitFor({state:'visible'});
  const symbol=await page.evaluate(()=>prompts[0].symbol);
  await page.locator('#echoResume').tap();
  assert.equal((await prompt(page,1)).symbol,symbol,'retry the failed prompt');
  await page.locator('#echoField button').nth(await answer(page,symbol)).tap();
  await score(page,1,1);
  await page.context().close();
}

async function dismiss(){
  const page=await open(390,844);
  const dialog=page.locator('#echoRain');
  await start(page);
  await prompt(page);
  await page.locator('#echoPause').tap();
  await page.evaluate(()=>{
    document.querySelector('#echoRain').addEventListener('cancel',event=>{
      if(!event.cancelable)window.forcedCloseAt=prompts.length;
    },true);
  });
  // Chromium stops allowing preventDefault after repeated Escape without
  // another gesture. A close from the pause screen previously resumed audio.
  for(let i=0;i<6&&await dialog.isVisible();i++)await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>window.forcedCloseAt===prompts.length),true,
    'forced close must not replay the prompt');
  assert.equal(await page.evaluate(()=>KanaAudio.state),'idle');
  await page.locator('#echoBtn').tap();
  await page.locator('#echoSetup').waitFor({state:'visible'});
  const count=await page.evaluate(()=>prompts.length);
  await page.locator('#echoStart').tap();
  await prompt(page,count);
  // A native close can also arrive without a cancel event.
  await dialog.evaluate(element=>element.close());
  await page.waitForFunction(()=>document.body.classList.contains('is-menu')&&KanaAudio.state==='idle');
  await page.locator('#echoBtn').tap();
  await page.locator('#echoSetup').waitFor({state:'visible'});
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  await page.context().close();
}

(async()=>{
  server=spawn(process.execPath,[path.join(__dirname,'../scripts/serve.cjs')],{
    env:{...process.env,PORT:port},windowsHide:true,stdio:['ignore','pipe','inherit']
  });
  await new Promise((resolve,reject)=>{
    server.stdout.once('data',resolve);
    server.once('error',reject);
    server.once('exit',code=>reject(new Error('Source server exited '+code)));
  });
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_BROWSER_CHANNEL});
  await play();
  await recover();
  await dismiss();
  assert.deepEqual(errors,[]);
  console.log('PASS Echo Rain on touch and keyboard, including playback, pause, retry, native close, re-entry and isolated reading progress.');
})().catch(error=>{console.error(error,errors);process.exitCode=1;}).finally(async()=>{
  await browser?.close();
  if(server?.exitCode===null)server.kill();
});
