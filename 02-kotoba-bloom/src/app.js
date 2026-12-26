import { t } from './translations.js';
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
  $('notice').textContent = t(text);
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
  const label = t(state.muted ? 'Turn on sound' : 'Mute sound');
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
  $('goal').textContent = t(words[to][solved ? 0 : 1]);
  $('picture').src = art(to);
  $('listenGoal').setAttribute('aria-label',t('Hear {0} in Japanese', t(words[to][0])));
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
      t('Now tap {0}', kana(r.from[at])) : 'Tap a tile above to replace it';
  } else if (slot !== undefined) {
    msg = t('Pick a new tile for {0}', kana(r.from[slot]));
  } else if (r.hint > 1) {
    msg = icon('touch') + t('Tap {0} then {1}', kana(letter), kana(r.from[at]));
  } else if (r.path) {
    msg = r.suggest ? 'Make rain in two swaps' : 'One more swap to make rain';
  } else {
    msg = r.hint ? 'Change one tile to match the word' : 'Swap one tile to grant the wish';
  }
  $('message').innerHTML = t(msg);
}
function render(animate = false) {
  const {index,round:r} = state;
  const active = r.solved ? r.to : r.from;
  choice = slot = undefined;
  clearTimeout(feedbackTimer);
  $('garden').classList.toggle('solved', r.solved);
  $('slots').replaceChildren(...[...active].map((c,i)=>tile(c,i,'slot')));
  $('tray').replaceChildren(...[...r.tray].map((c,i)=>tile(c,i,'choice')));
  $('rack').classList.toggle('wide',!!r.practice);
  $('rack').hidden = r.solved;
  $('nextPuzzle').hidden = !r.solved;
  scene(state,animate);
  renderLabels();
  save();
}
function renderLabels() {
  const { index, round:r } = state;
  const active = r.solved ? r.to : r.from;
  $('season').textContent = t(r.path ? 'Spring secret' : r.practice ? 'Practice' : seasons[Math.floor(index/perSeason)]);
  $('counter').hidden = !!r.practice;
  $('counter').textContent = r.path ? state.paths.length + ' / 2' : (index%perSeason+1)+' / '+perSeason;
  $('journey').title = t(story ? 'Return to the garden' : 'Choose a puzzle');
  $('source').querySelector('span').textContent = t(words[active][0]);
  $('source').setAttribute('aria-label',t('Hear {0} in Japanese', t(words[active][0])));
  const final = index === puzzles.length-1;
  const transition = (index+1)%perSeason === 0;
  $('nextPuzzle').querySelector('span').textContent = t(r.path ? (state.paths.length === 2 ? 'Both paths found!' : 'Find the other path') : r.practice ? 'Practice another' : final ?
    'See your garden' : transition ? t('Welcome {0}', t(seasons[(index+1)/perSeason])) : 'Continue');
  showGoal();
  guide();
  updateSound();
  $('announce').textContent = t(words[active][0])+' '+active+'. '+(r.solved ? t('Correct!') : t(words[r.to][1])+(r.hint ? ' '+r.to : ''));
  $('actor').setAttribute('aria-label', t('Hear {0} in Japanese', t(words[active][0])));
}

// One start per attempted puzzle, including a two-step path. Resuming the story
// reuses the same round. Never reconstruct events from a saved game.
const attempted = new WeakSet();
function trackMove(round) {
  const practice_mode = round.path ? 'secret' : round.practice ? 'practice' : 'story';
  if (!attempted.has(round)) {
    attempted.add(round);
    window.NihongoAnalytics?.track('practice_start', { practice_mode });
  }
  if (round.solved) window.NihongoAnalytics?.track('practice_complete', { practice_mode, completion_reason: 'completed' });
}
function move(at, letter) {
  const result = tryMove(state,at,letter);
  if (!result) {
    choice = slot = undefined;
    guide();
    return;
  }
  trackMove(state.round);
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
    $('message').innerHTML = t('{0} is {1}. Try again!', kana(result), t(words[result][0]).toLowerCase());
  } else {
    $('message').textContent = t('Try another swap. Look at the word above.');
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
    $('message').innerHTML = t('Replace {0} with {1}',kana(state.round.from[at]),kana(state.round.to[at]));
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
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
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
  $('heading').textContent = t(title);
  $('content').innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.querySelector('.pages').scrollTop = 0;
  panel.querySelector('.close').focus({preventScroll:true});
}
panel.querySelector('.close').onclick = () => panel.close();
panel.addEventListener('click',e => { if (e.target === panel) panel.close(); });
panel.addEventListener('close',()=>{ if (!panel.open && panel.querySelector('.playing')) audio.stop(); });

function wordbook() {
  const found = Object.keys(state.book);
  const cells = Object.keys(words).map(id => {
    const item = state.book[id];
    if (!item) return '<div class="unseen">'+icon('leaf')+'</div>';
    const status = t(item.review ? 'Review' : item.solo ? 'Recalled' : 'New');
    return '<button class="word" data-word="'+id+'"><img src="'+art(id)+'" alt=""><strong lang="ja">'+id+'</strong>' +
      '<span>'+t(words[id][0])+'</span><small>'+status+'</small>'+icon('sound')+'</button>';
  }).join('');
  show('Wordbook','collection',
    '<p>'+t('{0} of {1} words discovered', found.length, Object.keys(words).length)+'</p>'+
    '<div class="grid">'+cells+'</div><p>'+t('Tap a word to hear it. Practice brings back words that needed help.')+'</p>'+
    '<button class="primary" id="practice">'+t('Practice words')+' '+icon('next')+'</button>');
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
    return '<section><h3>'+t(season)+'</h3><div class="levels">'+levels+'</div></section>';
  }).join('');
  const bonus = state.done < perSeason ? '' : '<button id="secret" class="bonus"><img src="'+asset('assets/bloom.svg')+'" alt="">'+t('Spring secret · {0} / 2 paths', state.paths.length)+' '+icon('next')+'</button>';
  show('Your garden','map','<p>'+t('{0} of {1} puzzles complete', state.done, puzzles.length)+'</p>'+bonus+blocks+
    '<button class="primary" id="resume">'+t(story ? 'Return to story' : 'Keep playing')+'</button>');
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
    '<img src="'+asset('assets/happy.webp')+'" alt=""><p>'+t('You changed the garden through all four seasons. You discovered {0} words and recalled {1} without hints.',
      Object.keys(state.book).length, Object.values(state.book).filter(w=>w.solo).length)+'</p><button id="practice" class="primary">'+t('Practice words')+' '+icon('next')+'</button>'+
    '<button id="replay" class="text">'+t('Revisit a season')+'</button>');
  $('practice').onclick = review;
  $('replay').onclick = journey;
}
function settings() {
  show('Settings & help','settings',
    '<div class="toggles"><label>'+t('Language')+'<select id="language" data-language></select></label>'+
    '<label>'+t('Sound')+'<input id="soundChoice" type="checkbox"></label>'+
    '<label>'+t('Reduce motion')+'<input id="motionChoice" type="checkbox"></label></div>'+
    (standalone ? '' : '<button class="text" type="button" data-analytics-settings>'+t('Analytics and privacy')+'</button>')+
    '<h3>'+t('How to play')+'</h3><p>'+t('Give the spirit what it asks for. Drag one tile from the wooden tray onto a tile in the current word. You can also tap the two tiles in either order.')+'</p>'+
    '<p>'+t('Tap the spirit to hear the current word. Tap the speaker in the bubble to hear the goal. New words show their spelling. For familiar words, Hint reveals the spelling and a second hint shows the swap.')+'</p>'+
    '<h3>'+t('Keyboard')+'</h3><p>'+t('Use the arrow keys and Enter, or press a tray number and then the position to replace (1 or 2). Press H for a hint and Esc to cancel.')+'</p>'+
    '<h3>'+t('Your progress')+'</h3><p>'+t('Progress stays in this browser. Use the season button to revisit puzzles. An answer counts as recalled when you solve it on your first try without using help.')+'</p>'+
    '<details><summary>'+t('Credits')+'</summary><p>Japanese Games · Kotoba Bloom 1.0<br>'+t('Illustrations generated with OpenAI and original Kana Rain artwork. Fonts by the Fraunces, Nunito and Zen Maru Gothic projects.')+'</p>'+
    '<p>'+t('Shizuku reads the Japanese words with an AI-generated voice from OpenAI.')+'</p>'+
    '<a href="'+asset('VOICE.md')+'" target="_blank" rel="noopener">'+t('Voice credits')+'</a> · <a href="'+asset('ART.md')+'" target="_blank" rel="noopener">'+t('Art and fonts')+'</a> · '+
    '<a href="'+asset('LICENSE.txt')+'" target="_blank" rel="noopener">'+t('License')+'</a></details>');
  window.NihongoLanguage.controls();
  if (!standalone) panel.querySelector('[data-analytics-settings]').onclick = () => window.NihongoAnalytics?.settings();
  $('soundChoice').checked = !state.muted;
  $('motionChoice').checked = state.calm;
  $('soundChoice').onchange = () => $('volume').click();
  $('motionChoice').onchange = () => {
    state.calm = $('motionChoice').checked;
    scene(state);
    save();
  };
}
window.addEventListener('nihongo-language-change', () => {
  clearFeedback();
  renderLabels();
  if (!panel.open) return;
  // A customizable select can still have focus on the option during change.
  const focus = document.activeElement.closest('select') || document.activeElement;
  const restore = focus.id ? '#' + focus.id : focus.dataset.word ? '[data-word="' + focus.dataset.word + '"]' : null;
  const scroll = panel.querySelector('.pages').scrollTop;
  const credits = panel.querySelector('details')?.open;
  ({ settings, collection:wordbook, map:journey, finish })[panel.className]();
  if (credits) panel.querySelector('details').open = true;
  panel.querySelector('.pages').scrollTop = scroll;
  if (restore) panel.querySelector(restore)?.focus({ preventScroll:true });
});
$('settings').onclick = settings;
$('wordbook').onclick = () => { assist(); wordbook(); };
$('journey').onclick = journey;
render();
$('garden').removeAttribute('inert');
$('opening')?.remove();
if (!standalone && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{
  notice('Could not set up offline play. Keep this page open to continue.');
});
