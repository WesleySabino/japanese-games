'use strict';
// Exercise the source page and the shipped voices in isolated profiles.
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const manifest=require('../kana-audio-bundle/runtime-manifest.json');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg'};
const errors=[];

const server=http.createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html');
  if(!/^\/(?:index\.html|manifest\.webmanifest|(?:src|assets|kana-audio-bundle)\/[\w/-]+\.\w+)$/.test(file)){
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(root,file),(err,data)=>{
    if(err)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(data);
  });
});

async function open(browser,cast,interceptPack){
  const origin='http://127.0.0.1:'+server.address().port;
  const context=await browser.newContext({serviceWorkers:'block',locale:cast?'es-ES':'en-US',
    isMobile:cast,hasTouch:cast,viewport:cast?{width:390,height:844}:{width:1280,height:800}});
  await context.addCookies([{name:'ng_analytics_consent',value:'denied',url:origin,sameSite:'Lax'}]);
  if(interceptPack)await context.addInitScript(()=>localStorage.setItem('kana-rain-tutor','aoba'));
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname==='/kana-audio-bundle/runtime-manifest.json'){
      if(!cast)return route.fulfill({json:{...manifest,aoba:false}});
      if(interceptPack)return interceptPack(route);
    }
    return route.continue();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(7000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.KanaRain);
  if(!interceptPack)await page.waitForFunction(()=>KanaAudio.available);
  assert.equal(await page.locator('a[href*="listen.html"]').count(),0);
  assert.equal(await page.getByRole('link',{name:/AI voices|Voces de IA|Vozes de IA/i}).count(),0);
  return page;
}

async function tour(page,touch){
  const press=selector=>touch?page.tap(selector):page.click(selector);
  await press('#tourOpen');
  await page.waitForSelector('#tourDialog[open] #tourReading');
  if(touch){
    await press('#tourFamily');
    await press('#tourSound');
  }else await page.fill('#tourAnswer','ka');
  await page.waitForSelector('#tourReading.correct');
  await press('#tourNext');
  await page.waitForSelector('#tourListening');
  assert.equal(await page.isVisible('#tourReading'),false);
  assert.ok(await page.locator('#tourListening [data-demo-sound]').evaluate(button=>button===document.activeElement));
  await press('#tourListening [data-demo-sound]');
  await page.waitForFunction(()=>KanaAudio.playing);
  await press('#tourListening .demo-drop:text-is("あ")');
  await page.waitForSelector('#tourListening .retry');
  await press('#tourListening .demo-drop:text-is("い")');
  await page.waitForSelector('#tourListening .correct');
  await press('#tourNext');
  await page.waitForSelector('#tourDialog',{state:'hidden'});
  await page.waitForSelector('#settingsDialog[open]');
  await press('#closeSettings');
}

async function desktop(browser){
  const page=await open(browser,false);
  assert.equal(await page.isDisabled('#chooseTutor'),true);
  await page.click('#settingsBtn');
  assert.equal(await page.isVisible('#settingsTutor'),false);
  await tour(page,false);
  await page.click('#startBtn');
  await page.waitForSelector('#countdownOverlay #readingLesson');
  assert.deepEqual(await page.locator('#readingLesson kbd').allTextContents(),['k','a']);
  await page.click('#skipCountdown');
  await page.click('#pauseBtn');
  await page.click('#finishBtn');
  await page.click('#backBtn');
  await page.reload();
  await page.click('#startBtn');
  await page.waitForSelector('#countdownOverlay');
  assert.equal(await page.isVisible('#readingLesson'),false,'reading example is shown on the first countdown only');
  await page.context().close();
}

async function mobile(browser){
  const page=await open(browser,true);
  const aoba='[data-choose-tutor="aoba"]',shizuku='[data-choose-tutor="shizuku"]';
  const tutor=()=>page.evaluate(()=>[KanaAudio.tutor,localStorage.getItem('kana-rain-tutor')]);
  await page.tap('#chooseTutor');
  await page.waitForSelector('#tutorDialog[open]');
  await page.route('**/kana-audio-bundle/aoba/audio/*.mp3',route=>route.fulfill({status:503}),{times:1});
  await page.tap(aoba);
  await page.waitForFunction(()=>document.querySelector('#tutorTip').textContent.includes('Reintentar'));
  assert.equal(await page.locator('.tutor-lineup .speaking').count(),0);
  await Promise.all([page.waitForRequest('**/kana-audio-bundle/aoba/audio/*.mp3'),page.tap(aoba)]);
  await page.waitForFunction(()=>KanaAudio.playing);
  await page.waitForFunction(()=>KanaAudio.state==='idle');
  assert.doesNotMatch(await page.textContent('#tutorTip'),/Reintentar/);
  assert.equal(await page.getAttribute(aoba,'aria-pressed'),'true');
  assert.equal((await tutor())[1],null,'previewing does not commit');
  await page.tap(aoba);
  await page.waitForFunction(()=>KanaAudio.playing);
  await page.tap('#tutorConfirm');
  await page.waitForSelector('#tutorDialog',{state:'hidden'});
  assert.deepEqual(await tutor(),['aoba','aoba']);
  await page.reload();
  await page.waitForSelector('#chooseTutor:enabled');
  assert.deepEqual(await tutor(),['aoba','aoba']);
  await page.tap('#settingsBtn');
  await page.tap('#settingsTutor');
  await page.waitForSelector('#tutorDialog[open]');
  await page.tap(shizuku);
  assert.equal(await page.getAttribute(shizuku,'aria-pressed'),'true');
  await page.tap('#tutorCancel');
  await page.waitForSelector('#tutorDialog',{state:'hidden'});
  assert.deepEqual(await tutor(),['aoba','aoba'],'cancel restores the saved voice');
  await tour(page,true);

  await page.tap('#echoBtn');
  await page.waitForSelector('#echoSetup #echoLesson');
  assert.equal(await page.textContent('#echoName'),'Aoba');
  await page.tap('#echoTutor');
  await page.waitForSelector('#tutorDialog[open]');
  await page.tap(shizuku);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#tutorDialog',{state:'hidden'});
  await page.waitForFunction(()=>KanaAudio.tutor==='aoba'&&KanaAudio.state==='idle');
  assert.equal(await page.isVisible('#echoSetup'),true,'Escape closes only the tutor picker');
  await page.tap('#echoTutor');
  await page.tap(shizuku);
  await page.tap('#tutorConfirm');
  await page.waitForSelector('#tutorDialog',{state:'hidden'});
  assert.deepEqual(await tutor(),['shizuku','shizuku']);
  assert.equal(await page.textContent('#echoName'),'Shizuku');
  await page.tap('#echoExit');
  await page.tap('#echoBtn');
  await page.waitForSelector('#echoSetup #echoLesson');
  await page.tap('#echoStart');
  await page.tap('#echoPause');
  await page.tap('#echoFinish');
  await page.tap('#echoExit');
  await page.reload();
  await page.tap('#echoBtn');
  await page.waitForSelector('#echoSetup');
  assert.equal(await page.isVisible('#echoLesson'),false,'starting a round dismisses the first listening example');
  await page.tap('#echoExit');
  await page.tap('#startBtn');
  await page.waitForSelector('#countdownOverlay #readingLesson');
  assert.deepEqual(await page.locator('#readingLesson kbd').allTextContents(),['K','ka'],
    'Echo leaves the touch reading example available');
  await page.context().close();
}

async function coldStart(browser,fail){
  let release,requests=0;
  const waiting=new Promise(resolve=>{release=resolve;});
  const page=await open(browser,true,async route=>{
    requests++;
    if(fail&&requests<=2)return route.fulfill({status:503});
    if(!fail)await waiting;
    return route.continue();
  });
  if(fail)await page.waitForSelector('#soundBtn:disabled');
  await page.tap('#echoBtn');
  await page.tap('#echoStart');
  if(fail)await page.waitForSelector('#echoResume');
  else await page.waitForFunction(()=>KanaAudio.state==='loading');
  const spoken=page.waitForRequest('**/kana-audio-bundle/aoba/audio/*.mp3');
  if(fail)await page.tap('#echoResume');
  else release();
  await spoken;
  await page.waitForFunction(()=>document.querySelector('#echoTime').textContent==='0:44');
  assert.equal(await page.textContent('#echoSpeaker'),'Aoba');
  assert.equal(await page.isDisabled('#soundBtn'),false);
  assert.equal(await page.isDisabled('#settingsSoundBtn'),false);
  assert.equal(requests,fail?3:1,'initial load and the first gesture share an outstanding manifest fetch');
  await page.context().close();
}

(async()=>{
  let browser;
  try{
    await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
    browser=await chromium.launch();
    await desktop(browser);
    await mobile(browser);
    await coldStart(browser,false);
    await coldStart(browser,true);
    assert.deepEqual(errors,[]);
    console.log('Kana Rain menu, tutor previews, first sessions and tutorial passed.');
  }finally{
    await browser?.close();
    server.close();
  }
})().catch(error=>{console.error(error,errors);process.exitCode=1;});
