import { t } from './translations.js';
import { asset, art } from './assets.js';
import * as audio from './audio.js';
import {counter,transfer,handover} from './counter.js';
import {
  dishes, counts, numbers, decor, nights, storageKey, price, capacity,
  current, served, menu, balance, displayed, restore, add, remove, check,
  serve, next, defer, buyOrToggle
} from './stall.js';

const $ = id => document.getElementById(id);
const game = $('game'), modal = $('dialog');
const hasAoba = document.documentElement.hasAttribute('data-aoba');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let raw;
try { raw = localStorage.getItem(storageKey); } catch { /* session only */ }
const state = restore(raw);
if (!raw) state.calm = motion.matches;
let page, parentPage, noticeTimer, storageWarning;
let feedback='', guidance='', revealed=false, heard=false;
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const pic = (name, cls='') => '<img alt="" class="'+cls+'" src="'+art(name)+'">';
const kana = text => '<b lang="ja">'+text+'</b>';
const label = (el, name) => { el.setAttribute('aria-label', name); el.title=name; };
const guestName = () => t({tanuki:'Tanuki',fox:'Fox',rabbit:'Rabbit',cat:'Cat'}[state.queue[0].guest]);
const closing = () => state.paid && state.queue.length===1;
const listening = () => state.listening && state.sound && !revealed && !state.paid;
const intro = () => state.night===1 && state.queue[0].guest==='tanuki';
const names = id => t(dishes[id].name);
const quantity = n => t(['','One','Two','Three'][n]);
const plate = id => id==='tea' && displayed(state,'cup') ? 'cup' : id;

function notice(message) {
  clearTimeout(noticeTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  noticeTimer = setTimeout(()=> $('toast').hidden=true,3200);
}
function save() {
  try { localStorage.setItem(storageKey,JSON.stringify(state)); }
  catch {
    if (!storageWarning) notice(t('Progress will last only until you leave this page.'));
    storageWarning = true;
  }
}
function soundError() {
  revealed=true;
  drawOrder();
  notice(t('Audio unavailable. You can read the order instead.'));
}
function speak(speaker,id) {
  if (!state.sound) return notice(t('Sound is off. Turn it on with the speaker at the top.'));
  audio.say(speaker,id,soundError);
}
function replay() {
  if (state.sound && listening()) heard=true;
  const {guest,id}=state.queue[0];
  speak(guest,state.paid ? 'thanks' : id);
}
function help() {
  if (!state.paid) state.queue[0].helped=true;
  revealed=true;
}

function heads() {
  const night = t('Night {0}',state.night);
  const guest = t('Guest {0}/4',5-state.queue.length);
  $('night').textContent = night;
  $('guestCount').textContent = guest;
  label($('progress'),night+' · '+guest+' · '+t('Night progress'));
  label($('volume'),t(state.sound?'Mute sound':'Turn on sound'));
  $('volume').innerHTML=icon(state.sound?'play':'silent');
  game.classList.toggle('calm',motion.matches || state.calm);
  $('festival').hidden = state.night % nights.length !== 0;
  for (const id of ['lucky','lantern','teapot']) $(id).hidden=!displayed(state,id);
}

// A clue explains one part of the line. Only an explicit answer request
// gives away the tray or decorates the choices.
function clue({servings,amount}, result) {
  if (feedback==='wrong') {
    if (result.index!=null) return t('Tap the extra dish to take it back.');
    return t('Look for {0}',kana(dishes[result.target].kana));
  }
  if (servings[0]!==servings.at(-1)) return t('{0} means “and”',kana('と'));
  if (!amount) {
    if (feedback==='count') return t('One serving here');
    const id=servings[0];
    return id==='dango' ? t('One skewer per serving') : kana(dishes[id].kana)+' = '+names(id);
  }
  const count=state.tray.length;
  if (feedback==='count' && count && count!==servings.length)
    return kana(numbers[count])+' = '+count+'　·　'+kana(amount)+' = '+servings.length;
  return kana(amount)+' = '+quantity(servings.length);
}

function subtitle(order,result) {
  if (state.paid) return t('Thank you!');
  if (feedback==='full') return t('Tray full. Tap a dish to remove it.');
  if (listening()) return '';
  if (guidance==='answer') {
    return [...new Set(order.servings)].map(id=>
      names(id)+' × '+order.servings.filter(x=>x===id).length).join('  +  ');
  }
  if (guidance==='clue') return clue(order,result);
  if (intro()) return t('One tea, please.');
  if (state.night===1 && order.servings[0]==='dango') return t('One skewer per serving');
  return '';
}

function sentence({dish,amount,servings},result) {
  if (state.paid) return 'ありがとうございます';
  if (listening()) return '<span lang="'+document.documentElement.lang+'">'+t('Listen to the order')+'</span>';
  const mark=word=>'<em>'+word+'</em>';
  const mixed=servings[0]!==servings.at(-1);
  if (feedback==='wrong' && result.target) {
    const wanted=dishes[result.target].kana;
    dish=dish.replace(wanted,mark(wanted));
  } else if (mixed && guidance==='clue') dish=dish.replace('と',mark('と'));
  else if (amount && (guidance==='clue' || (state.night===1 && state.queue[0].guest==='fox'))) amount=mark(amount);
  else if (intro() || (!mixed && !amount && guidance==='clue')) dish=mark(dish);
  return dish+'を'+amount+'ください';
}

function hosts(order) {
  const answer=guidance==='answer';
  const ask=t(guidance==='clue' ? 'Show answer' : 'Hint');
  const staff=hasAoba ? $('aoba') : $('hint');
  if (hasAoba) {
    $('ask').textContent=ask;
    staff.setAttribute('aria-label',state.paid?'Aoba · '+t('Stall shop'):answer?'Aoba':'Aoba · '+ask);
    staff.querySelector('.staffLabel').hidden=state.paid || answer;
    const pose=state.paid?'happy':answer && order.servings.includes('tea')?'tea':
      guidance || feedback?'tip':'welcome';
    setPose(staff,'aoba',pose);
  } else {
    staff.hidden=state.paid || answer;
    staff.querySelector('span').textContent=ask;
  }
  $('shizuku').querySelector('.staffLabel').hidden=state.paid;
  setPose($('shizuku'),'shizuku',state.paid?'cheer':feedback || guidance==='clue'?'think':'paddle');
}

// Avoid decoding and reassigning the same portrait on every tap.
function setPose(button,folder,pose) {
  if (button.dataset.pose===pose) return;
  button.dataset.pose=pose;
  button.firstElementChild.src=asset(folder+'/'+pose+'.webp');
}

function drawOrder() {
  const order=current(state), result=check(state);
  const who=state.queue[0].guest;
  $('request').innerHTML=sentence(order,result);
  $('request').classList.toggle('long',!listening() && (state.paid || order.text.length>10));
  const note=subtitle(order,result);
  $('translation').hidden=!note;
  $('translation').innerHTML=note;
  $('showText').hidden=!listening();
  $('replay').hidden=!state.sound;
  label($('replay'),t(state.paid?'Hear thanks':'Hear order'));
  if ($('animal').dataset.who!==who) {
    $('animal').src=art(who);
    $('animal').dataset.who=who;
  }
  $('animal').alt=guestName();
  hosts(order);
  $('reward').hidden=!state.paid;
  game.classList.toggle('paid',state.paid);
  game.classList.toggle('translated',!!state.translations || guidance==='answer' || intro());
}

function menuItems() {
  const list=menu(state.night);
  $('menu').classList.toggle('wide',list.length===4);
  $('menu').innerHTML=list.map((id,i)=>
    '<button class="food" data-id="'+id+'" aria-keyshortcuts="'+(i+1)+'">'+
    '<span class="portion">'+pic('plate','plate')+pic(plate(id),'dish')+'</span>'+
    '<span class="tag">'+kana(dishes[id].kana)+'<span>'+names(id)+'</span></span>'+
    '<kbd aria-hidden="true">'+(i+1)+'</kbd></button>').join('');
}

function tray() {
  const r=check(state);
  const answer=guidance==='answer' && !state.paid;
  const choices=current(state).servings;
  for (const button of $('menu').children) {
    button.disabled=state.paid;
    // Either dish can start a mixed order.
    const id=button.dataset.id;
    const wanted=state.tray.length ? id===r.target : choices.includes(id);
    button.classList.toggle('guide',answer && r.index==null && wanted);
  }
  const items=state.paid ? [] : state.tray;
  $('tray').setAttribute('aria-label',t('Your tray')+' · '+(items.map(names).join(', ') || t('Empty')));
  $('tray').innerHTML=items.map((id,i)=>
    '<button class="plated'+(answer && i===r.index?' extraFood':'')+'" data-index="'+i+'" aria-label="'+
    t('Remove {0}',names(id))+'">'+pic(plate(id))+'</button>').join('');
  if (!items.length && intro() && !state.paid)
    $('tray').innerHTML='<span class="empty">'+t('Tap a dish')+'</span>';
  if (answer && r.target && r.index==null && items.length && items.length<capacity)
    $('tray').insertAdjacentHTML('beforeend','<span class="missing" aria-hidden="true"></span>');
  game.classList.toggle('emptyTray',!state.tray.length);
  $('undo').disabled=$('serve').disabled=!items.length;
  $('undo').hidden=$('serve').hidden=!items.length;
  $('next').hidden=!state.paid;
  $('next').firstElementChild.textContent=t(closing()?'Close stall':'Next guest');
}
function draw(refreshMenu=false) {
  heads();
  drawOrder();
  if (refreshMenu) menuItems();
  tray();
  save();
}
function describe() {
  $('announce').textContent=[guestName(),$('request').textContent,$('translation').textContent,
    $('tray').getAttribute('aria-label'),state.paid?t('{0} coins',price):''].join(' ');
}

function hint() {
  if (state.paid || guidance==='answer') return;
  help();
  feedback='';
  guidance=guidance ? 'answer' : 'clue';
  draw();
  describe();
}
function place(id,source) {
  if (state.paid) return;
  const placed=add(state,id);
  feedback=placed?'':'full';
  if (placed) audio.cue('place');
  draw();
  if (placed && !state.calm && !motion.matches) {
    const dish=$('tray').querySelector('.plated:last-of-type');
    if (source) transfer(source.querySelector('.dish'),dish.querySelector('img'));
    else dish.classList.add('placed');
  }
  describe();
}
function take(index) {
  const wasFocused=$('tray').contains(document.activeElement);
  if (!remove(state,index)) return;
  feedback='';
  audio.cue('undo');
  draw();
  describe();
  if (wasFocused) ($('tray').querySelector('button') || $('menu').firstElementChild).focus();
}
function deliver() {
  if (state.paid || !state.tray.length) return;
  const result=check(state);
  const order=current(state);
  const success=serve(state,heard && listening());
  feedback=success?'':result.type==='food'?'wrong':'count';
  if (success) guidance='';
  else if (!guidance) guidance='clue';
  revealed=true;
  audio.cue(success?'serve':'retry');
  if (state.sound) {
    if (success) replay();
    else speak('aoba',result.type==='food'?result.target:counts[order.servings.length]);
  }
  if (success && !state.calm && !motion.matches) handover($('tray'),$('guest'));
  draw();
  if (success && game.classList.contains('keys')) $('next').focus({preventScroll:true});
  describe();
}
function arrive() {
  $('handed')?.remove();
  feedback=guidance='';
  revealed=heard=false;
  audio.stop();
  draw(true);
  $('animal').classList.remove('arrive');
  void $('animal').offsetWidth;
  $('animal').classList.add('arrive');
  if (state.sound) replay();
  describe();
}
function advance() {
  if (!state.paid) return;
  if (closing()) return open('summary');
  next(state);
  arrive();
}
function nextNight() {
  if (!closing()) return;
  next(state);
  modal.close();
  arrive();
}

function glossary() {
  const words=Object.entries(dishes).map(([id,v])=>[id,v.kana,names(id),pic(plate(id))]);
  for (let i=1;i<=3;i++) words.push([counts[i],numbers[i],quantity(i),'<span class="amount">'+i+'</span>']);
  return '<div class="guideIntro"><span class="bookHost"><img src="'+asset('shizuku/rice.webp')+'" alt=""></span><p>'+
    t('Tap a word to hear it. One skewer of dango counts as one serving.')+'</p></div>'+
    '<div class="words">'+words.map(([id,jp,name,image])=>'<button data-say="'+id+'">'+image+
      '<span>'+kana(jp)+'<small>'+name+'</small></span>'+icon('play')+'</button>').join('')+'</div>'+
    '<p>'+t('{0} means “and”. Take one of each.',kana('と'))+' '+t('No number means one serving.')+'</p>';
}
function shop() {
  return '<p class="total">'+pic('coin')+t('{0} coins',balance(state))+'</p><div class="shop">'+
    Object.entries(decor).map(([id,d])=>{
      const own=state.owned.includes(id);
      return '<button data-buy="'+id+'" '+(!own && balance(state)<d.price?'disabled':'')+'>'+pic(id)+
        '<span>'+t(d.name)+'</span><small>'+(own?(displayed(state,id)?t('Hide'):t('Display')):pic('coin')+d.price)+'</small></button>';
    }).join('')+'</div><p>'+t('Decorate your stall. Each guest pays 8 coins, even if you ask for help.')+'</p>';
}
function progress() {
  const goals=['First orders','One or two?','Udon night','Counting to three','Two dishes','Lantern festival'];
  const stats=state.stats;
  return '<ol>'+goals.map((title,i)=>'<li class="'+(i===state.night-1?'current':'')+'">'+
    '<b>'+t('Night {0}',i+1)+'</b> '+t(title)+'<span>'+(i<state.night-1?'✓':i===state.night-1?served(state)+'/4':'')+'</span></li>').join('')+
    '</ol><p>'+t('After the festival, keep serving new orders and revisit requests that needed help.')+'</p>'+
    '<h3>'+t('Your progress')+'</h3><p>'+t('{0} orders served · {1} without help · {2} by ear',stats.orders,stats.solo,stats.listening)+'</p>'+
    '<p>'+t('Retries for food: {0} · amount: {1}',stats.food,stats.amount)+'</p>';
}
function summary() {
  const special=state.night===nights.length;
  return '<div class="finish"><img alt="" src="'+asset(hasAoba?'aoba/happy.webp':'shizuku/cheer.webp')+'"><div>'+
    '<h3>'+t(special?'Festival complete!':'All four guests served!')+'</h3><div class="total">'+pic('coin')+'+'+(4*price)+'</div>'+
    '<p>'+t('{0} of 4 without help',state.solo)+'</p></div></div>'+
    '<p>'+t(['','Next time, listen for one and two.','Udon joins the menu tomorrow!','Next time, listen for groups of three.',
      'Tomorrow, guests can order two dishes together.','The lantern festival starts tomorrow!'][state.night] ||
      'Keep the stall open for a new mix of orders.')+'</p>'+
    '<div class="row"><button class="action" data-page="shop">'+icon('shop')+t('Shop')+'</button>'+
    '<button id="continue" class="action primary">'+t('Next night')+icon('go')+'</button></div>';
}
function stall() {
  return '<div class="stallLinks">'+
    '<button data-page="book">'+icon('book')+t('Shizuku’s phrasebook')+icon('go')+'</button>'+
    '<button data-page="shop">'+icon('shop')+t('Stall shop')+
      '<span class="purse">'+pic('coin')+'<span id="coins">'+balance(state)+'</span></span></button>'+
    '<button data-page="progress">'+icon('moon')+t('Night progress')+icon('go')+'</button>'+
    '<button data-page="settings">'+icon('gear')+t('Settings and help')+icon('go')+'</button></div>';
}
function panel() {
  const titles={stall:'Midnight Yatai',book:'Shizuku’s phrasebook',settings:'Settings and help',shop:'Stall shop',summary:'Night {0}',progress:'Night progress'};
  $('heading').textContent=t(titles[page],state.night);
  $('back').hidden=!parentPage;
  $('preferences').hidden=page!=='settings';
  $('content').innerHTML=({stall,book:glossary,shop,progress,summary}[page]?.() || '');
  if (page==='shop' && closing()) $('content').insertAdjacentHTML('beforeend','<button id="continue" class="action primary">'+t('Next night')+icon('go')+'</button>');
  if (page==='settings') {
    $('later').hidden=state.queue.length<2 || state.paid;
    for (const key of ['sound','music','calm','listening','translations']) $(key).checked=state[key];
    $('music').disabled=!state.sound;
  }
}
function open(name,from='') {
  parentPage=from;
  page=name;
  panel();
  if (!modal.open) modal.showModal();
  $('close').focus();
  modal.scrollTop=0;
}
function preferences(key) {
  if (key==='sound' || key==='listening') {
    revealed=!!guidance;
    heard=false;
  }
  audio.configure(state);
  draw();
  if (modal.open) panel();
}

// Use the actual pointer so a touch on a hybrid device never leaves a
// sticky hover. Only one host's name is shown at a time.
let namedHost, nameTimer;
function hideName() {
  clearTimeout(nameTimer);
  if (namedHost) namedHost.querySelector('.hostName').hidden=true;
  namedHost=null;
  modal.querySelector('.panelName')?.remove();
}
function showName(host, timed) {
  hideName();
  namedHost=host;
  const tag=host.querySelector('.hostName');
  tag.hidden=false;
  if (!timed) return;
  // A modal covers the counter. Show the same temporary label inside
  // it without making the player wait for the book or shop to open.
  if (modal.open) {
    const badge=document.createElement('span');
    badge.className='panelName';
    badge.setAttribute('aria-hidden','true');
    badge.textContent=tag.textContent;
    modal.querySelector('.bookHost, .total').append(badge);
  }
  nameTimer=setTimeout(hideName,2000);
}
function bindHost(host, action) {
  let pointer;
  host.onpointerenter=e=>{
    if (e.pointerType==='mouse') showName(host,false);
  };
  host.onpointerleave=e=>{
    if (e.pointerType==='mouse' && namedHost===host) hideName();
  };
  host.onpointerdown=e=>{pointer=e.pointerType;};
  host.onclick=e=>{
    // WebKit can report a touch as a mouse click. Prefer the original press.
    const type=(e.detail && pointer) || e.pointerType;
    pointer=null;
    action();
    if (type==='touch' || type==='pen') showName(host,true);
  };
}

counter($('menu'),$('tray'),place);
$('tray').onclick=e=>{
  const btn=e.target.closest('button');
  if (btn) take(Number(btn.dataset.index));
};
$('replay').onclick=replay;
$('hint').onclick=hint;
$('showText').onclick=()=>{help();draw();describe();};
bindHost($('shizuku'),()=>open('book'));
$('hosts').hidden=!hasAoba;
$('soloHost').hidden=hasAoba;
$('aoba').hidden=!hasAoba;
bindHost($('aoba'),()=>state.paid ? open('shop') : hint());
$('progress').onclick=()=>open('progress');
$('stall').onclick=()=>open('stall');
$('volume').onclick=()=>{state.sound=!state.sound;preferences('sound');};
$('undo').onclick=()=>take(state.tray.length-1);
$('serve').onclick=deliver;
$('next').onclick=advance;
$('later').onclick=()=>{
  if (defer(state)) { modal.close(); arrive(); }
};
$('close').onclick=()=>modal.close();
$('back').onclick=()=>open(parentPage);
modal.onclose=()=>{page='';};
modal.onclick=e=>{
  if (e.target===modal) return modal.close();
  const btn=e.target.closest('button');
  if (!btn) return;
  const {say,buy,page:target} = btn.dataset;
  if (say) speak('shizuku',say);
  if (buy && buyOrToggle(state,buy)) {
    audio.cue('buy');
    draw(true);
    panel();
    modal.querySelector('[data-buy="'+buy+'"]').focus({preventScroll:true});
  }
  if (target) open(target,page);
  if (btn.id==='continue') nextNight();
};
$('preferences').onchange=e=>{
  if (e.target.type==='checkbox') {
    state[e.target.id]=e.target.checked;
    preferences(e.target.id);
  }
};

document.addEventListener('pointerdown',e=>{
  game.classList.remove('keys');
  if (e.pointerType==='mouse') audio.unlock();
},{capture:true});
// Touch activation arrives on release, before either a drop or a tap.
document.addEventListener('pointerup',e=>{
  if (e.pointerType!=='mouse') audio.unlock();
},{capture:true});
document.addEventListener('keydown',e=>{
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  audio.unlock();
  if (modal.open) return;
  if (/^(Tab|ArrowLeft|ArrowRight|[1-4])$/.test(e.key)) game.classList.add('keys');
  if (e.key==='Enter' && e.repeat) { e.preventDefault(); return; }
  if (e.code==='Space') {
    e.preventDefault();
    if (!e.repeat) replay();
  } else if (e.key==='Enter' && (e.target===document.body || state.paid && e.target===$('next'))) {
    e.preventDefault();
    if (!e.repeat) state.paid ? advance() : deliver();
  } else if (!state.paid) {
    if (e.key==='Backspace') { e.preventDefault(); take(state.tray.length-1); }
    if (e.key.toLowerCase()==='h' && !e.repeat) hint();
    if (/^[1-4]$/.test(e.key) && !e.repeat) {
      const id=menu(state.night)[Number(e.key)-1];
      if (id) { document.activeElement.blur(); place(id); }
    }
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const buttons=[...$('menu').children];
      const i=buttons.indexOf(document.activeElement);
      buttons[i<0?0:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length].focus();
    }
  }
});
document.addEventListener('visibilitychange',()=>audio.configure(state));
window.addEventListener('nihongo-language-change',()=>{draw(true);if (modal.open) panel();});
motion.addEventListener('change',heads);

for (const x of [1,6,12,18,24,70,76,82,89,95]) {
  const light = document.createElement('img');
  light.src=art('lantern');
  light.style.cssText='--x:'+x+'%;--y:'+Math.round(Math.sin(x*.29)*13+15)+'%;--delay:-'+x*.71+'s';
  $('festival').append(light);
}
for (let i=0;i<14;i++) {
  const petal=document.createElement('i');
  petal.style.cssText='left:'+((i*27)%100)+'%;animation-delay:-'+(i*2.9)+'s;animation-duration:'+(8+i%6)+'s';
  $('petals').append(petal);
}
audio.configure(state);
draw(true);
if (document.documentElement.hasAttribute('data-offline') && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(()=>notice(t('Offline storage unavailable.')));
