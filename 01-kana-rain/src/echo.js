/* A listening run lives entirely inside this dialog. The reading scheduler,
   session history and kana garden never receive recognition as recall. */
(function (root) {
  'use strict';
  function install({enableSound}) {
    const $ = id => document.getElementById(id);
    const tr = root.NihongoLanguage.t, audio = root.KanaAudio;
    const dialog = $('echoRain'), field = $('echoField'), lanes = [...field.children];
    const screens = ['echoSetup', 'echoPlay', 'echoBreak', 'echoResults'];
    const poses = ['idle','speak','cheer','encourage'];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const seconds = 45;
    let screen, round, wave, remaining, progress, wait, phase, frame, last, request = 0;
    let stories = 0, cast = false, selected = '', mood = '', previousTime, pending = false;
    let pressedWave = null, pressedLane = null;
    const effects = () => !reduced.matches && !document.body.classList.contains('reduce-effects');

    function show(id, focus) {
      screen = id;
      for (const name of screens) $(name).hidden = name !== id;
      $('echoExit').hidden = id === 'echoPlay' || id === 'echoBreak';
      dialog.dataset.screen = id;
      $(focus).focus({preventScroll:true});
    }

    function pose(name) {
      if (name === mood) return;
      mood = dialog.dataset.pose = name;
    }
    function showTutor() {
      const name = audio.tutor === 'aoba' ? 'Aoba' : 'Shizuku';
      $('echoTutor').disabled = !cast;
      $('echoTutor').setAttribute('aria-label', cast ? tr('Change tutor')+' · '+name : name);
      $('echoName').textContent = $('echoSpeaker').textContent = name;
      if (selected === audio.tutor) return;
      selected = dialog.dataset.tutor = audio.tutor;
      // Keep all four poses decoded between waves, with a shared baseline.
      for (const holder of dialog.querySelectorAll('.echo-portrait')) {
        holder.replaceChildren(...poses.map(key => {
          const img = new Image();
          img.alt = '';
          img.className = 'pose-'+key;
          img.src = 'assets/echo/'+selected+'-'+key+'.webp';
          return img;
        }));
      }
    }
    audio.onManifest(pack => {
      cast = !!pack?.aoba;
      if (dialog.open) showTutor();
    });
    function setup() {
      pose('idle');
      showTutor();
      $('echoStart').textContent = audio.enabled ? tr('Start · 45 seconds') : tr('Enable sound and start');
      root.KanaMenu.echoIntro();
      show('echoSetup','echoStart');
    }
    function open() {
      if (dialog.open || !document.body.classList.contains('is-menu') || document.querySelector('dialog[open]')) return;
      audio.stop();
      document.body.classList.remove('is-menu');
      root.KanaMusic.sync();
      dialog.showModal();
      setup();
    }
    function stop() {
      request++;
      pending = false;
      cancelAnimationFrame(frame);
      audio.stop();
    }
    function exit() {
      if (!screen) return;
      stop();
      screen = round = wave = pressedWave = pressedLane = null;
      if (dialog.open) dialog.close();
      document.body.classList.add('is-menu');
      root.KanaMusic.sync();
      $('echoBtn').focus({preventScroll:true});
      if (location.hash === '#echo') history.replaceState(null, '', location.pathname+location.search);
    }
    function pool(set) {
      const all = root.JPData.kana;
      if (set === 'all') return all;
      if (set === 'first' || set === 'vowels') {
        const rows = set === 'first' ? ['a','k','s'] : ['a'];
        return all.filter(k => k.script === 'hiragana' && rows.includes(k.row));
      }
      return all.filter(k => k.script === set);
    }
    function stats() {
      const {score, streak} = round.stats;
      $('echoScore').textContent = score;
      $('echoStreak').textContent = streak;
    }
    function clock() {
      const time = Math.ceil(remaining);
      if (time === previousTime) return;
      previousTime = time;
      $('echoTime').textContent = '0:'+String(time).padStart(2,'0');
      $('echoTime').classList.toggle('urgent', time <= 5);
    }
    function note(text, kind = '') {
      $('echoNote').textContent = text;
      $('echoNote').className = kind;
    }
    function move() {
      // Percentages of the lane and drop keep the landing point stable on rotation.
      field.style.setProperty('--travel', (progress*100).toFixed(2)+'%');
    }
    function begin() {
      root.KanaMenu.playedEcho();
      if (!audio.enabled) enableSound();
      audio.primeEcho();
      round = root.KanaEchoRounds.create(pool($('echoSet').value));
      showTutor();
      show('echoPlay','echoPause');
      remaining = seconds;
      previousTime = null;
      clock();
      stats();
      next();
      run();
    }
    function next() {
      wave = round.next();
      phase = 'fall';
      $('echoStreak').classList.remove('milestone');
      progress = wait = 0;
      move();
      lanes.forEach((lane,index) => {
        const item = wave.choices[index], drop = lane.firstElementChild;
        lane.className = '';
        lane.removeAttribute('aria-disabled');
        drop.textContent = item.char;
        drop.classList.toggle('pair', item.char.length > 1);
        lane.setAttribute('aria-label', tr('Lane {0}',index+1)+' · '+item.char);
      });
      note(tr('Tap the matching lane'));
      prompt();
    }
    async function prompt() {
      const id = ++request;
      pending = true;
      pose('idle');
      const started = await audio.playEcho(wave.target.char);
      if (id !== request) return;
      pending = false;
      if (!started) { pause(true); return; }
      if (phase === 'fall' && !wait) pose('speak');
      last = performance.now();
    }
    function replay() {
      if (screen !== 'echoPlay' || phase !== 'fall' || pending || wait > 0) return;
      audio.primeEcho();
      prompt();
    }
    function settle(index, won) {
      const lane = lanes[index];
      phase = 'settle';
      wait = won ? .56 : 1.12;
      const milestone = won && round.stats.streak > 0 && round.stats.streak % 5 === 0;
      $('echoStreak').classList.toggle('milestone',milestone);
      if (won && !audio.playing) root.KanaSfx.play(milestone ? 'streak' : 'confirm');
      for (const other of lanes) {
        other.classList.toggle('faded',other !== lane);
        other.setAttribute('aria-disabled','true');
      }
      lane.className = won ? 'caught' : 'escaped';
      if (effects() && won) {
        // A short ballistic spray from the actual point of contact.
        const drop = lane.firstElementChild;
        for (let i=0;i<10;i++) {
          const bead = document.createElement('i');
          const a = (i+.5)*Math.PI/10, speed = 36 + Math.random()*55;
          bead.style.setProperty('--x',Math.round(Math.cos(a)*speed)+'px');
          bead.style.setProperty('--y',Math.round(-Math.sin(a)*speed)+'px');
          drop.append(bead);
        }
      }
      pose(won ? 'cheer' : 'encourage');
      note(wave.target.char+'  ·  '+wave.target.romaji+(won?'  ✓':''),won?'good':'miss');
      stats();
    }
    function choose(index) {
      if (screen !== 'echoPlay' || pending || phase !== 'fall' || wait > 0) return;
      const result = round.tap(index, progress);
      if (result === 'hit') settle(index, true);
      if (result === 'wrong') {
        const mistaken = wave.choices[index];
        lanes[index].className = 'wrong';
        lanes[index].setAttribute('aria-disabled','true');
        note(mistaken.char+' = '+mistaken.romaji+' · '+tr('Listen again'),'miss');
        wait = .56;
        stats();
        prompt();
        pose('encourage');
      }
    }
    function run() {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      // A browser close can precede its queued close event by a frame.
      if (!dialog.open || screen !== 'echoPlay') return;
      const dt = Math.max(0, Math.min(.25,(now-last)/1000));
      last = now;
      // Loading, hidden tabs and audio errors never consume the player's time.
      if (!pending) {
        remaining = Math.max(0, remaining-dt);
        clock();
        if (!remaining) { finish(); return; }
        if (phase === 'fall' && !wait) {
          if (mood === 'speak' && !audio.playing) pose('idle');
          progress = Math.min(1,progress+dt/wave.fallSeconds);
          move();
          if (progress >= 1) {
            round.expire();
            settle(wave.answer,false);
            prompt();
            pose('encourage');
          }
        } else {
          wait = Math.max(0,wait-dt);
          if (!wait) {
            if (phase === 'settle') next();
            else { pose('idle'); note(tr('Tap the matching lane')); }
          }
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function pause(failed = false) {
      if (screen !== 'echoPlay' || !dialog.open) return;
      stop();
      pose(failed?'encourage':'idle');
      $('echoBreakTitle').textContent = tr(failed?'Sound unavailable':'Rain paused');
      $('echoBreakNote').textContent = failed ? tr('Check your sound and retry the same drop.') : tr('Your garden will wait.');
      $('echoResume').textContent = tr(failed?'Try again':'Continue');
      show('echoBreak','echoResume');
    }
    function resume() {
      if (!audio.enabled) enableSound();
      audio.primeEcho();
      show('echoPlay','echoPause');
      if (phase === 'fall') prompt();
      else if (lanes[wave.answer].classList.contains('caught')) pose('cheer');
      else { prompt(); pose('encourage'); }
      run();
    }
    function finish() {
      stop();
      const {score, clean, high, misses} = round.stats;
      $('echoTotal').textContent = tr('Drops caught · {0}',score);
      $('echoClean').textContent = clean;
      $('echoHigh').textContent = high;
      $('echoMissed').textContent = misses;
      const story = $('echoStory');
      const together = cast && stories++ % 2 === 0;
      story.classList.toggle('shared',together);
      story.style.backgroundImage = together ? 'url("assets/echo/umbrella.webp")' : '';
      story.setAttribute('aria-label',tr(together ?
        'Aoba offers her umbrella. Shizuku leans out to catch the rain.' :
        'Shizuku peeks out from under a red umbrella with a leaf pin.'));
      show('echoResults','echoAgain');
    }

    $('echoBtn').onclick = open;
    $('echoTutor').onclick = () => root.KanaMenu.openTutor(showTutor);
    $('echoExit').onclick = exit;
    $('echoStart').onclick = $('echoAgain').onclick = begin;
    $('echoReplay').onclick = replay;
    $('echoPause').onclick = () => pause();
    $('echoResume').onclick = resume;
    $('echoFinish').onclick = finish;
    $('echoChange').onclick = setup;
    lanes.forEach((lane,i) => {
      lane.onpointerdown = () => { pressedWave = wave; pressedLane = lane; };
      lane.onpointercancel = () => { pressedWave = pressedLane = null; };
      lane.onclick = e => {
        if (e.detail && (pressedWave !== wave || pressedLane !== lane)) return;
        choose(i);
      };
    });
    dialog.addEventListener('keydown',e => {
      if (screen !== 'echoPlay' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (['1','2','3',' '].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) e.key === ' ' ? replay() : choose(Number(e.key)-1);
      }
    });
    dialog.addEventListener('cancel',e => {
      // Repeated Escape or device Back can force a native close. Resuming
      // from the pause screen here would keep playing behind the menu.
      if (!e.cancelable) { exit(); return; }
      e.preventDefault();
      if (screen === 'echoPlay') pause();
      else if (screen === 'echoBreak') resume();
      else exit();
    });
    dialog.addEventListener('close', () => {
      // Native dismissals also stop the run. Ignore an earlier close event
      // if a fresh dialog has already opened in the meantime.
      if (!dialog.open) exit();
    });
    document.addEventListener('visibilitychange',() => { if (document.hidden) pause(); });
    root.addEventListener('pagehide',() => pause());
    root.addEventListener('nihongo-analytics-settings-open',() => pause());
    if (location.hash === '#echo') open();
  }
  root.KanaEcho = {install};
})(window);
