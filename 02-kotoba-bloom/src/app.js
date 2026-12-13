import { storageKey, words, seasons, perSeason, puzzles, restore, chooseLevel, tryMove, practice, position, springPath } from './garden.js';
import { art, scene } from './scene.js';
import { asset, standalone } from './assets.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id);
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const kana = text => '<b lang="ja">'+text+'</b>';
let initial;
try { initial = localStorage.getItem(storageKey); } catch { /* Play without storage. */ }
const state = restore(initial);
let story, choice, slot, drag, feedbackTimer, noticeTimer, storageWarning = false;
const panel = $('panel');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
if (!initial) state.calm = motion.matches;

function notice(text) {
  clearTimeout(noticeTimer);
  $('notice').textContent = text;
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => $('notice').hidden = true,3200);
}
function save() {
  try {
    localStorage.setItem(storageKey,JSON.stringify({...state,round:story || state.round}));
  } catch {
    if (!storageWarning) notice('Progress will last only until you leave this page.');
    storageWarning = true;
  }
}
function updateSound() {
  const label = state.muted ? 'Turn on sound' : 'Mute sound';
  $('volume').title = label;
  $('volume').setAttribute('aria-label',label);
  $('volume').innerHTML = icon(state.muted ? 'mute' : 'sound');
}
function speak(id, button, explicit = false) {
  if (state.muted) {
    if (explicit) notice('Sound is off. Use the speaker at the top to turn it on.');
    return;
  }
  audio.say(id,button).catch(() => notice('The recording could not play. You can still use the written hints.'));
}
function cue(kind) { if (!state.muted) audio.chime(kind); }
function assist() {
  if (state.round.solved) return;
  state.round.assisted = true;
  save();
}

function tile(id, at, area) {
  const btn = document.createElement('button');
  btn.className = 'tile';
  btn.textContent = id;
  btn.lang = 'ja';
  btn.type = 'button';
  btn.dataset[area] = at;
  btn.setAttribute('aria-pressed','false');
  btn.disabled = state.round.solved;
  return btn;
}
function showGoal() {
  const {to, hint, solved} = state.round;
  $('goal').textContent = solved ? words[to][0] : words[to][1];
  $('picture').src = art(to);
  $('listenGoal').setAttribute('aria-label','Hear '+ words[to][0] +' in Japanese');
  $('target').classList.toggle('blank',!hint && !solved);
  $('target').innerHTML = solved ? to : hint ? [...to].map((c,i) =>
    i === position(state.round) ? '<em>'+c+'</em>' : c).join('') : '？？';
}
function guide() {
  const r = state.round;
  const at = position(r);
  const letter = r.to[at];
  for (const btn of document.querySelectorAll('#board .tile')) {
    const target = btn.dataset.slot !== undefined;
    const selected = target ? +btn.dataset.slot === slot : +btn.dataset.choice === choice;
    const lit = target ? +btn.dataset.slot === at : btn.textContent === letter;
    btn.setAttribute('aria-pressed',String(selected));
    btn.classList.toggle('lit', !r.solved && r.hint > 1 && lit);
  }
  let msg;
  if (r.solved && r.path) {
    msg = kana('かさ → ' + r.from + ' → あめ');
  } else if (r.solved && !r.practice && state.index === perSeason-1) {
    msg = 'Spring secret unlocked in the season menu!';
  } else if (r.solved) {
    const repeat = state.book[r.to].guided + state.book[r.to].solo > 1;
    msg = !repeat ? 'New word in your wordbook!' : r.assisted ? 'You got it!' : 'You remembered!';
  } else if (choice !== undefined) {
    msg = r.hint > 1 && r.tray[choice] === letter ?
      'Now tap '+kana(r.from[at]) : 'Tap a tile above to replace it';
  } else if (slot !== undefined) {
    msg = 'Pick a new tile for ' + kana(r.from[slot]);
  } else if (r.hint > 1) {
    msg = icon('touch') + 'Tap ' + kana(letter) + ' then ' + kana(r.from[at]);
  } else if (r.path) {
    msg = r.suggest ? 'Make rain in two swaps' : 'One more swap to make rain';
  } else {
    msg = r.hint ? 'Change one tile to match the word' : 'Swap one tile to grant the wish';
  }
  $('message').innerHTML = msg;
}
function render(animate = false) {
  const {index,round:r} = state;
  const active = r.solved ? r.to : r.from;
  choice = slot = undefined;
  clearTimeout(feedbackTimer);
  $('garden').classList.toggle('solved', r.solved);
  $('season').textContent = r.path ? 'Spring secret' : r.practice ? 'Practice' : seasons[Math.floor(index/perSeason)];
  $('counter').hidden = !!r.practice;
  $('counter').textContent = r.path ? state.paths.length + ' / 2' : (index%perSeason+1)+' / '+perSeason;
  $('journey').title = story ? 'Return to the garden' : 'Choose a puzzle';
  $('source').querySelector('span').textContent = words[active][0];
  $('source').setAttribute('aria-label','Hear '+words[active][0]+' in Japanese');
  $('slots').replaceChildren(...[...active].map((c,i)=>tile(c,i,'slot')));
  $('tray').replaceChildren(...[...r.tray].map((c,i)=>tile(c,i,'choice')));
  $('rack').classList.toggle('wide',!!r.practice);
  $('rack').hidden = r.solved;
  $('nextPuzzle').hidden = !r.solved;
  const final = index === puzzles.length-1;
  const transition = (index+1)%perSeason === 0;
  $('nextPuzzle').querySelector('span').textContent = r.path ? (state.paths.length === 2 ? 'Both paths found!' : 'Find the other path') : r.practice ? 'Practice another' : final ?
    'See your garden' : transition ? 'Welcome '+seasons[(index+1)/perSeason] : 'Continue';
  showGoal();
  guide();
  updateSound();
  scene(state,animate);
  $('announce').textContent = words[active][0]+' '+active+'. '+(r.solved ? 'Correct!' : words[r.to][1]+(r.hint ? ' '+r.to : ''));
  save();
}
function move(at, letter) {
  const result = tryMove(state,at,letter);
  if (!result) {
    choice = slot = undefined;
    guide();
    return;
  }
  if (state.round.solved) {
    render(true);
    cue('win');
    speak(result,$('source'));
    $('nextPuzzle').focus({preventScroll:true,focusVisible:false});
    return;
  }
  if (state.round.path && result === state.round.from) {
    render(true);
    cue('win');
    speak(result,$('source'));
    return;
  }
  choice = slot = undefined;
  cue('miss');
  showGoal();
  guide();
  save();
  // Let a familiar alternative play out, without teaching a made-up word.
  if (state.book[result]) {
    scene(state,false,result);
    speak(result,$('source'));
    $('message').innerHTML = kana(result)+' is '+words[result][0].toLowerCase()+'. Try again!';
  } else {
    $('message').textContent = 'Try another swap. Look at the word above.';
  }
  $('slots').classList.add('shake');
  feedbackTimer = setTimeout(clearFeedback,2300);
}
function clearFeedback() {
  clearTimeout(feedbackTimer);
  if ($('slots').classList.contains('shake')) {
    $('slots').classList.remove('shake');
    scene(state);
    guide();
  }
}
function select(btn, keyboard) {
  const r = state.round;
  if (r.solved) return;
  clearFeedback();
  const isSlot = btn.dataset.slot !== undefined;
  if (isSlot) slot = slot === +btn.dataset.slot ? undefined : +btn.dataset.slot;
  else choice = choice === +btn.dataset.choice ? undefined : +btn.dataset.choice;
  if (slot !== undefined && choice !== undefined) return move(slot,r.tray[choice]);
  cue('tap');
  guide();
  if (keyboard) $(isSlot?'tray':'slots').firstElementChild.focus();
}

function next() {
  const {index,round:r} = state;
  if (!r.solved) return;
  if (r.path) return state.paths.length === 2 ? journey() : secret();
  if (r.practice) return review();
  if (index === puzzles.length-1) return finish();
  start(index+1);
}
function secret() {
  if (state.done < perSeason) return;
  panel.close();
  story ??= state.round;
  springPath(state);
  render();
}
function start(index) {
  panel.close();
  story = null;
  chooseLevel(state,index);
  render();
  if (state.round.hint) speak(state.round.to,$('listenGoal'));
}
function review() {
  panel.close();
  story ??= state.round;
  practice(state);
  render();
}
function returnToStory() {
  panel.close();
  if (story) state.round = story;
  story = null;
  render();
}

$('hint').onclick = () => {
  clearFeedback();
  assist();
  choice = slot = undefined;
  state.round.hint = Math.min(2,state.round.hint+1);
  showGoal();
  guide();
  if (state.round.hint === 2) {
    const at = position(state.round);
    $('message').innerHTML = 'Replace ' + kana(state.round.from[at]) + ' with ' + kana(state.round.to[at]);
    if (!state.calm && !motion.matches) {
      const source = $('tray').querySelector('.lit');
      const slot = $('slots').children[at];
      for (const [index,btn] of [source,slot].entries()) {
        btn.animate([{scale:1},{scale:1.16},{scale:1}], {duration:510,delay:index*520});
      }
    }
  }
  speak(state.round.to,$('listenGoal'));
  save();
};
$('volume').onclick = () => {
  state.muted = !state.muted;
  updateSound();
  if (state.muted) audio.stop(true);
  else speak($('actor').dataset.word,$('source'));
  save();
};
$('listenGoal').onclick = () => {
  if (!state.muted) assist();
  speak(state.round.to,$('listenGoal'),true);
};
$('source').onclick = () => speak(state.round.solved ? state.round.to : state.round.from,$('source'),true);
$('actor').onclick = () => speak($('actor').dataset.word,$('source'),true);
$('nextPuzzle').onclick = next;
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.stop(true); });

// One move path for drag, tap in either order, keyboard and assistive clicks.
let dragged = false;
document.addEventListener('pointerdown', e => {
  if (e.isPrimary && !state.muted) audio.unlock();
});
$('board').addEventListener('pointerdown', e => {
  dragged = false;
  const btn = e.target.closest('.tile');
  if (!btn || btn.disabled || e.button !== 0 || !e.isPrimary || drag) return;
  btn.setPointerCapture(e.pointerId);
  drag = {btn, x:e.clientX, y:e.clientY, pointer:e.pointerId};
});
document.addEventListener('pointermove', e => {
  if (!drag || drag.pointer !== e.pointerId) return;
  const {btn,x,y} = drag;
  if (!drag.ghost && Math.hypot(e.clientX-x,e.clientY-y)<8) return;
  if (!drag.ghost) {
    clearFeedback();
    dragged = true;
    const ghost = drag.ghost = btn.cloneNode(true);
    ghost.className = 'tile ghost';
    ghost.setAttribute('aria-hidden','true');
    ghost.tabIndex = -1;
    const size = btn.offsetWidth;
    ghost.style.setProperty('--side',size+'px');
    $('garden').append(ghost);
    btn.classList.add('dragging');
  }
  drag.ghost.style.left = e.clientX+'px';
  drag.ghost.style.top = e.clientY+'px';
  drag.over?.classList.remove('over');
  drag.over = dropSpot(e,btn);
  drag.over?.classList.add('over');
});
function dropSpot(e,btn) {
  const area = btn.hasAttribute('data-slot') ? '#tray' : '#slots';
  return document.elementFromPoint(e.clientX,e.clientY)?.closest(area+' .tile');
}
function cancelDrag() {
  drag?.ghost?.remove();
  drag?.btn.classList.remove('dragging');
  drag?.over?.classList.remove('over');
  drag = undefined;
}
document.addEventListener('pointerup', e => {
  if (!drag || drag.pointer !== e.pointerId) return;
  const {btn,ghost} = drag;
  const dest = ghost && dropSpot(e,btn);
  cancelDrag();
  if (dest) {
    const target = btn.hasAttribute('data-slot') ? btn : dest;
    move(+target.dataset.slot,target === btn ? dest.textContent : btn.textContent);
  }
});
document.addEventListener('pointercancel',cancelDrag);
window.addEventListener('blur',cancelDrag);
$('board').addEventListener('click',e => {
  const btn = e.target.closest('.tile');
  if (btn && (!dragged || !e.detail)) select(btn,!e.detail);
});
document.addEventListener('keydown',e => {
  if (panel.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (!state.muted) audio.unlock();
  if (e.key === 'Escape') {
    cancelDrag();
    clearFeedback();
    choice = slot = undefined;
    guide();
  }
  if (e.key === 'Enter' && state.round.solved && document.activeElement === document.body) return next();
  if (state.round.solved || drag) return;
  if (e.key.toLowerCase() === 'h') $('hint').click();
  if (/^[1-5]$/.test(e.key)) {
    const area = choice === undefined ? 'tray' : 'slots';
    const btn = $(area).children[+e.key-1];
    if (btn) select(btn,true);
  }
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const btn = document.activeElement;
    if (e.key === 'ArrowUp') $('slots').firstElementChild.focus();
    else if (e.key === 'ArrowDown' || !btn.matches('.tile')) $('tray').firstElementChild.focus();
    else if (e.key === 'ArrowLeft') (btn.previousElementSibling || btn.parentElement.lastElementChild).focus();
    else (btn.nextElementSibling || btn.parentElement.firstElementChild).focus();
  }
});

function show(title, name, html) {
  cancelDrag();
  clearFeedback();
  audio.stop();
  panel.className = name;
  $('heading').textContent = title;
  $('content').innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.querySelector('.pages').scrollTop = 0;
  panel.querySelector('.close').focus({preventScroll:true});
}
panel.querySelector('.close').onclick = () => panel.close();
panel.addEventListener('click',e => { if (e.target === panel) panel.close(); });
panel.addEventListener('close',()=>{ if (!panel.open && panel.querySelector('.playing')) audio.stop(); });

function wordbook() {
  assist();
  const found = Object.keys(state.book);
  const cells = Object.keys(words).map(id => {
    const item = state.book[id];
    if (!item) return '<div class="unseen">'+icon('leaf')+'</div>';
    const status = item.review ? 'Review' : item.solo ? 'Recalled' : 'New';
    return '<button class="word" data-word="'+id+'"><img src="'+art(id)+'" alt=""><strong lang="ja">'+id+'</strong>' +
      '<span>'+words[id][0]+'</span><small>'+status+'</small>'+icon('sound')+'</button>';
  }).join('');
  show('Wordbook','collection',
    '<p>'+found.length+' of '+Object.keys(words).length+' words discovered</p>'+
    '<div class="grid">'+cells+'</div><p>Tap a word to hear it. Practice brings back words that needed help.</p>'+
    '<button class="primary" id="practice">Practice words '+icon('next')+'</button>');
  for (const btn of panel.querySelectorAll('[data-word]')) {
    btn.onclick = () => speak(btn.dataset.word,btn,true);
  }
  $('practice').onclick = review;
}
function journey() {
  const blocks = seasons.map((season,i)=>{
    const levels = puzzles.slice(i*perSeason,(i+1)*perSeason).map((_,j)=>{
      const n = i*perSeason+j;
      return '<button class="level '+ (n < state.done ? 'complete' : '') +'" '+
        (n > state.done ? 'disabled' : '')+(n === state.index ? ' aria-current="step"' : '')+' data-level="'+n+'">'+(j+1)+'</button>';
    }).join('');
    return '<section><h3>'+season+'</h3><div class="levels">'+levels+'</div></section>';
  }).join('');
  const bonus = state.done < perSeason ? '' : '<button id="secret" class="bonus"><img src="'+asset('assets/bloom.svg')+'" alt="">Spring secret · '+state.paths.length+' / 2 paths '+icon('next')+'</button>';
  show('Your garden','map','<p>'+state.done+' of '+puzzles.length+' puzzles complete</p>'+bonus+blocks+
    '<button class="primary" id="resume">'+(story ? 'Return to story' : 'Keep playing')+'</button>');
  $('resume').onclick = returnToStory;
  if (bonus) $('secret').onclick = secret;
  for (const btn of panel.querySelectorAll('[data-level]')) {
    btn.onclick = () => {
      if (+btn.dataset.level === state.index && !(story || state.round).solved) returnToStory();
      else start(+btn.dataset.level);
    };
  }
}
function finish() {
  show('A year in bloom','finish',
    '<img src="'+asset('assets/happy.webp')+'" alt=""><p>You changed the garden through all four seasons. You discovered '+
    Object.keys(state.book).length+' words and recalled '+Object.values(state.book).filter(w=>w.solo).length+
    ' without hints.</p><button id="practice" class="primary">Practice words '+icon('next')+'</button>'+
    '<button id="replay" class="text">Revisit a season</button>');
  $('practice').onclick = review;
  $('replay').onclick = journey;
}
function settings() {
  show('Settings & help','settings',
    '<div class="toggles"><label>Sound<input id="soundChoice" type="checkbox"></label>'+
    '<label>Reduce motion<input id="motionChoice" type="checkbox"></label></div>'+
    '<h3>How to play</h3><p>Give the spirit what it asks for. Drag one tile from the wooden tray onto a tile in the current word. You can also tap the two tiles in either order.</p>'+
    '<p>Tap the spirit to hear the current word. Tap the speaker in the bubble to hear the goal. New words show their spelling. For familiar words, Hint reveals the spelling and a second hint shows the swap.</p>'+
    '<h3>Keyboard</h3><p>Use the arrow keys and Enter, or press a tray number and then the position to replace (1 or 2). Press H for a hint and Esc to cancel.</p>'+
    '<h3>Your progress</h3><p>Progress stays in this browser. Use the season button to revisit puzzles. An answer counts as recalled when you solve it on your first try without using help.</p>'+
    '<details><summary>Credits</summary><p>Japanese Games · Kotoba Bloom 1.0<br>Illustrations generated with OpenAI and original Kana Rain artwork. Fonts by the Fraunces, Nunito and Zen Maru Gothic projects.</p>'+
    '<p>Speech synthesized with HTS Voice “Mei” © 2009–2013 Nagoya Institute of Technology, MMDAgent Project Team. CC BY 3.0.</p>'+
    '<a href="'+asset('VOICE.md')+'" target="_blank" rel="noopener">Voice credits</a> · <a href="'+asset('ART.md')+'" target="_blank" rel="noopener">Art and fonts</a> · '+
    '<a href="'+asset('LICENSE.txt')+'" target="_blank" rel="noopener">License</a></details>');
  $('soundChoice').checked = !state.muted;
  $('motionChoice').checked = state.calm;
  $('soundChoice').onchange = () => $('volume').click();
  $('motionChoice').onchange = () => {
    state.calm = $('motionChoice').checked;
    scene(state);
    save();
  };
}
$('settings').onclick = settings;
$('wordbook').onclick = wordbook;
$('journey').onclick = journey;
render();
if (!standalone && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{
  notice('Could not set up offline play. Keep this page open to continue.');
});
