/* The two demos are independent of scoring, scheduling and the learner record. */
(function(root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const audio = root.KanaAudio, tr = root.NihongoLanguage.t;
  const picker = $('tutorDialog'), tour = $('tourDialog');
  const tutorKey = 'kana-rain-tutor', local = new Map();
  const tutorName = id => id === 'aoba' ? 'Aoba' : 'Shizuku';
  const cards = [...picker.querySelectorAll('[data-choose-tutor]')];
  let savedTutor, onConfirm, voiceTimer, mobile;
  let previewRequest = 0;

  // Coarse pointers include phones in landscape and large touch tablets.
  const echoOnly = root.matchMedia('(max-width: 750px), (pointer: coarse)');
  function syncModes() {
    document.body.classList.toggle('echo-only',echoOnly.matches);
    if (echoOnly.matches && tour.open && !$('tourReading').hidden) tourPage(true);
  }
  syncModes();
  echoOnly.addEventListener('change',syncModes);

  function read(key) {
    try { return localStorage.getItem(key) ?? local.get(key); }
    catch { return local.get(key); }
  }
  function save(key,value) {
    local.set(key,value);
    try { localStorage.setItem(key,value); } catch { /* Session only. */ }
  }
  function art(tutor,pose) {
    // Source CSS lives in src/, while the production stylesheet is inline.
    const url = new URL('assets/echo/'+tutor+'-'+pose+'.webp',document.baseURI);
    return 'url("'+url.href+'")';
  }
  function renderTutor() {
    const name = tutorName(audio.tutor);
    document.body.dataset.tutor = audio.tutor;
    for (const [mood,pose] of Object.entries({idle:'idle',happy:'cheer',worried:'encourage',speak:'speak'})) {
      document.body.style.setProperty('--'+mood+'-art',art(audio.tutor,pose));
    }
    $('tutorName').textContent = $('settingsTutor').querySelector('.effects-state').textContent = name;
    $('chooseTutor').setAttribute('aria-label',tr('Change tutor')+' · '+name);
  }
  function restoreTutor() {
    if (picker.open) return;
    audio.setTutor(read(tutorKey)==='aoba' ? 'aoba' : 'shizuku');
    renderTutor();
  }
  function highlight() {
    for (const card of cards) {
      card.setAttribute('aria-pressed',card.dataset.chooseTutor===audio.tutor);
      card.classList.remove('speaking');
    }
    $('tutorConfirm').textContent = tr('Choose {0}',tutorName(audio.tutor));
  }
  function openTutor(callback) {
    if (picker.open || $('chooseTutor').disabled) return;
    savedTutor = audio.tutor;
    onConfirm = callback;
    audio.stop();
    highlight();
    $('tutorTip').textContent = audio.enabled ? tr('Tap a portrait to hear the voice.') : tr('Sound is off. Select a portrait to choose.');
    picker.showModal();
    picker.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  function finishPicker(commit) {
    previewRequest++;
    clearTimeout(voiceTimer);
    audio.stop();
    if (commit) {
      save(tutorKey,audio.tutor);
      renderTutor();
      onConfirm?.();
    } else audio.setTutor(savedTutor);
    onConfirm = savedTutor = null;
    if (picker.open) picker.close();
  }

  function readingIntro(fresh,katakana) {
    const intro = $('readingLesson');
    intro.hidden = !fresh || !!read('kana-rain-tutorial-reading-v1');
    if (intro.hidden) {
      $('countdownInstruction').textContent = tr('Type the sound. Clear the rain.');
      return;
    }
    intro.querySelector('.demo-drop').textContent = katakana ? 'カ' : 'か';
    const keys = intro.querySelectorAll('kbd');
    keys[0].textContent = mobile() ? 'K' : 'k';
    keys[1].textContent = mobile() ? 'ka' : 'a';
    $('countdownInstruction').textContent = tr(mobile() ? 'Tap the family, then the sound.' : 'Type the sound before the drop falls.');
    save('kana-rain-tutorial-reading-v1','1');
  }
  function prepareExample(example) {
    const speaker = example.querySelector('[data-demo-sound]');
    const status = example.querySelector('[role=status]');
    speaker.setAttribute('aria-label',tr('Listen'));
    speaker.disabled = !audio.enabled;
    status.textContent = tr(audio.enabled ? 'Try it! Listen, then tap a drop.' : 'Find the drop that reads “i”.');
    for (const drop of example.querySelectorAll('.demo-drop')) drop.classList.remove('correct','retry');
  }
  function bindExample(example) {
    const status = example.querySelector('[role=status]');
    let request = 0;
    example.querySelector('[data-demo-sound]').onclick = async () => {
      const id = ++request;
      prepareExample(example);
      audio.primeEcho();
      const heard = await audio.playEcho('い');
      if (!heard && id === request && !picker.open && example.getClientRects().length) status.textContent = tr('Find the drop that reads “i”.');
    };
    for (const drop of example.querySelectorAll('.demo-drop')) drop.onclick = () => {
      request++;
      prepareExample(example);
      const right = drop.textContent==='い';
      status.textContent = tr(right ? 'Yes! い sounds like “i”.' : 'Try again. Look for い.');
      root.KanaSfx.play(right ? 'confirm' : 'back');
      drop.classList.add(right ? 'correct' : 'retry');
    };
  }
  function echoIntro() {
    $('echoLesson').hidden = !!read('kana-rain-tutorial-echo-v1');
    if (!$('echoLesson').hidden) prepareExample($('echoLesson'));
  }
  function playedEcho() {
    audio.stop();
    save('kana-rain-tutorial-echo-v1','1');
  }
  function tourPage(listening) {
    $('tourStep').textContent = echoOnly.matches ? 'Echo Rain' : listening ? '2 / 2   ·   Echo Rain' : '1 / 2   ·   '+tr('Enter the Garden');
    $('tourReading').hidden = listening;
    $('tourListening').hidden = !listening;
    $('tourNext').textContent = tr(listening ? 'Done' : 'Next');
    if (listening) {
      $('tourInstruction').textContent = tr('Listen to your tutor. Tap anywhere in the lane with the matching kana.');
      prepareExample($('tourListening'));
      $('tourListening').querySelector('button:enabled').focus();
      return;
    }
    const pad = mobile();
    $('tourInstruction').textContent = tr(pad ? 'Tap K, then ka. Clear the drop before it lands.' : 'Type ka to clear か before it lands.');
    $('tourAnswer').hidden = pad;
    $('tourAnswer').value = '';
    $('tourReading').querySelector('[role=status]').textContent = '';
    $('tourFamily').hidden = $('tourSound').hidden = !pad;
    $('tourFamily').disabled = false;
    $('tourSound').disabled = true;
    $('tourReading').classList.remove('correct');
  }
  function showAnswer(right) {
    if (right) root.KanaSfx.play('confirm');
    $('tourReading').classList.toggle('correct',right);
    $('tourReading').querySelector('[role=status]').textContent = tr(right ? 'Yes! か sounds like “ka”.' : 'Try typing ka.');
  }
  function install(isMobile) {
    mobile = isMobile;
    $('tutorTip').setAttribute('role','status');
    audio.onManifest(pack => {
      if (!pack?.aoba) return;
      for (const card of cards) {
        const id = card.dataset.chooseTutor;
        card.style.setProperty('--portrait',art(id,'idle'));
        card.style.setProperty('--talking',art(id,'speak'));
        card.onclick = async () => {
          const request = ++previewRequest;
          clearTimeout(voiceTimer);
          audio.setTutor(id);
          highlight();
          if (!audio.enabled) return;
          $('tutorTip').textContent = tr('Tap a portrait to hear the voice.');
          audio.primeEcho();
          const started = await audio.playEcho('あ');
          if (request !== previewRequest || !picker.open || document.hidden) return;
          if (!started) {
            $('tutorTip').textContent = tr('Sound unavailable')+' · '+tr('Try again');
            return;
          }
          card.classList.add('speaking');
          voiceTimer = setTimeout(()=>card.classList.remove('speaking'),560);
        };
      }
      restoreTutor();
      root.addEventListener('pageshow',restoreTutor);
      root.addEventListener('nihongo-language-change',renderTutor);
      $('chooseTutor').disabled = false;
    });
    $('settingsTutor').onclick = $('chooseTutor').onclick = () => openTutor();
    $('tutorConfirm').onclick = () => finishPicker(true);
    $('tutorCancel').onclick = () => finishPicker(false);
    picker.oncancel = () => finishPicker(false);
    picker.onclose = () => { if (!picker.open && savedTutor) finishPicker(false); };

    // Reuse the same listening exercise in Settings, without changing first-visit flags.
    const example = $('echoLesson').cloneNode(true);
    example.id = 'tourListening';
    $('tourListening').replaceWith(example);
    bindExample(example);
    bindExample($('echoLesson'));
    $('tourOpen').onclick = () => {
      tourPage(echoOnly.matches);
      tour.showModal();
      if (echoOnly.matches) $('tourListening').querySelector('button:enabled').focus();
      else if (!$('tourAnswer').hidden) $('tourAnswer').focus();
    };
    $('tourFamily').onclick = () => {
      $('tourSound').disabled = false;
      $('tourFamily').disabled = true;
      $('tourSound').focus();
    };
    $('tourSound').onclick = () => showAnswer(true);
    $('tourAnswer').oninput = e => {
      const text = e.target.value.toLowerCase();
      showAnswer(text==='ka');
      if (text.length<2) $('tourReading').querySelector('[role=status]').textContent = '';
      if (text.length===2 && text!=='ka') e.target.select();
    };
    $('tourNext').onclick = () => $('tourReading').hidden ? tour.close() : tourPage(true);
    $('tourSkip').onclick = () => tour.close();
    tour.onclose = () => audio.stop();
  }
  root.KanaMenu = {install,openTutor,readingIntro,echoIntro,playedEcho,get echoOnly(){return echoOnly.matches;}};
})(window);
