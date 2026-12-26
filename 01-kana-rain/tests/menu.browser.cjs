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

async function menu(page,echoOnly){
  await page.waitForSelector('#welcome');
  await page.waitForSelector('#startBtn',{state:echoOnly?'hidden':'visible'});
  for(const selector of ['#echoBtn','#gardenBtn','#settingsBtn']){
    assert.ok(await page.isVisible(selector),selector+' must remain accessible');
  }
  for(const selector of ['#startBtn','.session-selectors','#mode','#menuHint']){
    assert.equal(await page.isVisible(selector),!echoOnly,selector+' belongs to reading mode');
  }
}

async function enterEcho(page){
  await page.keyboard.press('Enter');
  await page.waitForSelector('#echoRain[open] #echoSetup');
  await page.click('#echoSet');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#echoSet'),'all');
  assert.ok(await page.isVisible('#echoSetup'),'selecting a kana set leaves Echo setup open');
  await page.selectOption('#echoSet','first');
  assert.equal(await page.locator('.reading-only:visible').count(),0,'mobile menu and Echo omit reading copy');
  await page.click('#echoExit');
  await page.evaluate(()=>KanaRain.start());
  assert.equal(await page.evaluate(()=>KanaRain.lifecycle.session),'idle','direct start cannot launch reading');
  assert.equal(await page.isVisible('#echoRain'),false,'direct reading start is ignored');
}

async function tour(page,touch){
  const press=selector=>touch?page.tap(selector):page.click(selector);
  await press('#tourOpen');
  await page.waitForSelector('#tourDialog[open]');
  if(touch){
    assert.equal(await page.isVisible('#tourReading'),false);
    assert.equal(await page.textContent('#tourStep'),'Echo Rain');
  }else{
    await page.fill('#tourAnswer','ka');
    await page.waitForSelector('#tourReading.correct');
    await press('#tourNext');
  }
  await page.waitForSelector('#tourListening');
  assert.equal(await page.isVisible('#tourReading'),false);
  assert.equal(await page.textContent('#tourNext'),touch?'Listo':'Done');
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
  await menu(page,false);
  await page.click('#mode');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#mode'),'journey','keyboard selection skips locked Katakana');
  assert.equal(await page.evaluate(()=>KanaRain.lifecycle.session),'idle','confirming a choice keeps the menu open');
  await page.selectOption('#mode','hira');
  await page.setViewportSize({width:750,height:800});
  await menu(page,true);
  await enterEcho(page);
  await page.setViewportSize({width:1280,height:800});
  await menu(page,false);
  await page.click('#helpBtn');
  await page.waitForSelector('#helpDialog [data-copy="help.play"]');
  await page.click('#closeHelp');
  await page.click('#gardenBtn');
  await page.waitForSelector('#progressDialog[open]');
  await page.click('#closeGarden');
  assert.equal(await page.isDisabled('#chooseTutor'),true);
  await page.click('#settingsBtn');
  await page.click('#language');
  await page.keyboard.press('Escape');
  assert.ok(await page.isVisible('#settingsDialog'),'Escape dismisses only the language menu');
  assert.equal(await page.isVisible('#settingsTutor'),false);
  await page.click('#tourOpen');
  await page.waitForSelector('#tourDialog[open] #tourReading');
  await page.setViewportSize({width:750,height:800});
  await page.waitForSelector('#tourListening');
  assert.equal(await page.isVisible('#tourReading'),false,'a tutorial already open adapts to the smaller viewport');
  await page.click('#tourNext');
  await page.waitForSelector('#tourDialog',{state:'hidden'});
  await page.setViewportSize({width:1280,height:800});
  await page.waitForSelector('#startBtn');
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

  // Resizing cannot discard a live desktop run or allow a new one on the narrow layout.
  await page.click('#skipCountdown');
  await page.waitForFunction(()=>!!KanaRain.state.target);
  await page.fill('#answer',await page.evaluate(()=>KanaRain.accepted(KanaRain.state.target.id)[0]));
  await page.waitForFunction(()=>KanaRain.state.correct===1);
  await page.setViewportSize({width:390,height:844});
  await page.click('#pauseBtn');
  await page.click('#finishBtn');
  assert.equal(await page.isVisible('#againBtn'),false);
  assert.equal(await page.isVisible('#reviewPracticeBtn'),false);
  await page.click('#backBtn');
  await menu(page,true);
  await page.setViewportSize({width:1280,height:800});
  await menu(page,false);
  assert.equal(await page.evaluate(()=>Learner.attempts().length),1);
  await page.context().close();
}

async function mobile(browser){
  const page=await open(browser,true);
  async function portrait(tutor){
    const path=await page.locator('#chooseTutor .tutor-art').evaluate(async element=>{
      const image=new Image();
      image.src=getComputedStyle(element).backgroundImage.slice(5,-2);
      await image.decode();
      return new URL(image.src).pathname;
    });
    assert.equal(path,'/assets/echo/'+tutor+'-idle.webp');
  }
  await menu(page,true);
  await portrait('shizuku');
  await enterEcho(page);
  await page.tap('#helpBtn');
  await page.waitForSelector('#helpDialog[open] [data-copy="help.echo"]');
  assert.equal(await page.locator('#helpDialog [data-copy]:visible').count(),1,'only Echo instructions are shown');
  assert.equal(await page.isVisible('#helpTitle .reading-only'),false);
  await page.tap('#closeHelp');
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
  await portrait('aoba');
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
  await menu(page,true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('kana-rain-tutorial-reading-v1')),null,
    'Echo leaves the reading introduction available for desktop');
  assert.equal(await page.evaluate(()=>Learner.attempts().length),0);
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
