/* Short garden sounds, synthesized in the same context as the title music. */
(function (root) {
  'use strict';

  const AudioContextClass = root.AudioContext || root.webkitAudioContext;
  // Each partial has a frequency ratio, relative level and decay length.
  // A bubble rises quickly in pitch, a hollow wooden tap rings at uneven
  // intervals, and a plucked string loses its upper harmonics first.
  const drop = { attack: .004, bend: .57, glide: .028, partials: [[1, 1, 1], [2.04, .22, .42]] };
  const wood = {
    attack: .0013, bend: 1.17, glide: .006,
    partials: [[1, .87, 1], [2.67, .52, .73], [4.18, .31, .39], [6.84, .19, .26]]
  };
  const pluck = {
    attack: .002, bend: 1.008, glide: .032,
    partials: [[1, .76, 1], [2.02, .46, .78], [3.08, .31, .65], [5.37, .16, .5], [7.29, .11, .28]]
  };
  // Pitch names follow the title score. A cue lists instrument, pitch,
  // onset and duration in seconds, and strike strength.
  const E4=329.63, G4=392, B4=493.88, C5=523.25, E5=659.26, G5=784, B5=987.77, E6=1318.51;
  const cues = Object.freeze({
    menu:    [[drop, G5, 0, .132, .88]],
    open:    [[pluck, E4, 0, .18, .78], [drop, B5, .062, .148, .7]],
    echo:    [[drop, E5, 0, .145, .95], [drop, B5, .095, .15, .55]],
    start:   [[pluck, E4, 0, .15, .9], [pluck, B4, .048, .152, .7], [drop, E5, .085, .15, .88]],
    pause:   [[wood, B4, 0, .086, .85], [wood, E4, .078, .116, .72]],
    back:    [[wood, C5, 0, .09, .88], [pluck, G4, .052, .154, .77]],
    confirm: [[wood, G4, 0, .074, .73], [drop, G5, .024, .126, .82]],
    tick:    [[wood, E5, 0, .084, .66]],
    heart:   [[pluck, G4, 0, .14, .8], [pluck, E4, .095, .208, .67]],
    streak:  [[pluck, G4, 0, .165, .8], [pluck, B4, .063, .17, .79], [drop, G5, .125, .164, .82]],
    record:  [[pluck, E4, 0, .18, .83], [pluck, G4, .075, .21, .76], [pluck, B4, .15, .22, .7], [drop, E6, .25, .22, .65]],
    unlock:  [[pluck, C5, 0, .21, .8], [pluck, E5, .07, .22, .69], [drop, G5, .15, .18, .75], [drop, E6, .24, .215, .45]],
    warning: [[wood, B4, 0, .096, .96], [wood, B4, .112, .085, .7]]
  });
  let context = null, output = null, resuming = null, unavailable = false;
  let lastKind = null, playCount = 0, lastAt = -Infinity, generation = 0;
  const voices = new Set();
  const enabled = () => !!root.KanaAudio?.enabled;

  // Create/resume audio only in response to a gesture. Game events can then use
  // the running context, without deferred sounds waiting for a future gesture.
  function prime() {
    if (!AudioContextClass || unavailable || document.hidden) return;
    try {
      if (!context || context.state === 'closed') {
        context = new AudioContextClass();
        output = context.createGain();
        output.gain.value = .025;
        output.connect(context.destination);
        lastAt = -Infinity;
      }
      if (context.state !== 'running' && !resuming) {
        resuming = Promise.resolve(context.resume()).catch(() => false)
          .finally(() => { resuming = null; });
      }
    } catch {
      unavailable = true;
    }
  }

  function silence() {
    generation++;
    lastAt = -Infinity;
    if (!context) return;
    const now = context.currentTime;
    voices.forEach(voice => {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setTargetAtTime(.0001, now, .003);
        voice.oscillator.stop(now + .015);
      } catch { /* A completed voice is already silent. */ }
    });
  }

  function strike(instrument, pitch, start, duration, strength) {
    for (const [ratio, level, decay] of instrument.partials) {
      const oscillator = context.createOscillator(), gain = context.createGain();
      const hz = pitch * ratio, peak = strength * level, length = duration * decay;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(hz * instrument.bend, start);
      oscillator.frequency.exponentialRampToValueAtTime?.(hz, start + Math.min(length, instrument.glide));
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + instrument.attack);
      // Let strings ring longer than the short, percussive drops and taps.
      gain.gain.exponentialRampToValueAtTime(peak * (instrument === pluck ? .27 : .17), start + length * (instrument === pluck ? .67 : .48));
      gain.gain.exponentialRampToValueAtTime(.0001, start + length);
      oscillator.connect(gain);
      gain.connect(output);
      const voice = { oscillator, gain };
      voices.add(voice);
      oscillator.onended = () => {
        voices.delete(voice);
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + length);
    }
  }

  async function play(kind = 'menu') {
    if (!enabled() || !context || unavailable || document.hidden) return false;
    const token = generation, requestedContext = context;
    if (context.state !== 'running' && resuming) {
      // A browser that declines to unlock audio must not leave promises or old
      // interface tones waiting indefinitely.
      await Promise.race([resuming, new Promise(resolve => root.setTimeout(resolve, 80))]);
    }
    if (token !== generation || context !== requestedContext || !enabled() || document.hidden || context.state !== 'running') return false;
    kind = Object.prototype.hasOwnProperty.call(cues, kind) ? kind : 'menu';
    const now = context.currentTime;
    // Starting and resuming a run also schedules its first countdown tick.
    if ((kind === lastKind || kind === 'tick') && now - lastAt < .045) return false;

    // Reading feedback can schedule a recording and a milestone together.
    // Reserve space for the voice even while its recording is still loading.
    const speaking = root.KanaAudio.playing || ['loading', 'starting'].includes(root.KanaAudio.state);
    const level = speaking ? .23 : 1;
    try {
      let length = 0;
      for (const [instrument, pitch, delay, duration, strength] of cues[kind]) {
        strike(instrument, pitch, now + delay, duration, strength * level);
        length = Math.max(length, delay + duration);
      }
      root.KanaMusic?.duck(length);
      lastAt = now;
      lastKind = kind;
      playCount++;
      return true;
    } catch {
      silence();
      return false;
    }
  }

  function buttonCue(button) {
    // Speech and lane feedback already have their own sound. Avoid a second
    // click on the same gesture, especially at the start of a spoken prompt.
    if (button.closest?.('#echoField') || button.matches('[data-kana],[data-choose-tutor],[data-demo-sound],.demo-drop,[data-key],[data-slot]') ||
      ['listenBtn', 'echoReplay', 'echoStart', 'echoAgain', 'echoResume', 'submitBtn', 'tourSound'].includes(button.id)) return null;
    if (['startBtn', 'againBtn', 'reviewPracticeBtn'].includes(button.id)) return 'start';
    if (button.id === 'echoBtn') return 'echo';
    if (['pauseBtn', 'echoPause'].includes(button.id)) return 'pause';
    if (['gardenBtn', 'progressBtn', 'settingsBtn', 'helpBtn', 'pauseSettingsBtn', 'pauseGardenBtn', 'pauseHelpBtn',
      'chooseTutor', 'settingsTutor', 'echoTutor', 'tourOpen'].includes(button.id)) return 'open';
    if (button.id === 'resetBtn' || button.classList.contains('danger')) return 'warning';
    if (button.classList.contains('dialog-close') ||
      ['echoExit', 'echoChange', 'tourSkip'].includes(button.id) ||
      /^(close|back|return|cancel)/i.test(button.id)) return 'back';
    if (button.matches('[data-script]')) {
      return button.getAttribute('aria-pressed') === 'true' || button.classList.contains('selected') ? 'menu' : 'confirm';
    }
    if (['resumeBtn', 'saveSettings', 'finishBtn', 'echoFinish', 'effectsBtn', 'exportBtn', 'tourNext', 'tutorConfirm'].includes(button.id)) return 'confirm';
    if (button.id === 'tourFamily' || button.matches('[data-family]')) return 'tick';
    return 'menu';
  }

  document.addEventListener('pointerdown', prime, { capture: true, passive: true });
  document.addEventListener('keydown', prime, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });
  document.addEventListener('click', event => {
    prime();
    const button = event.target.closest?.('button');
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
    // Capture sees the state before the toggle. Silence the old cue now.
    // The button's own handler plays a fresh drop when it enables sound.
    if (button.id === 'soundBtn' || button.id === 'settingsSoundBtn') {
      if (enabled()) silence();
      return;
    }
    const cue = buttonCue(button);
    if (cue) void play(cue);
  }, true);
  document.addEventListener('change', event => {
    const select = event.target.closest?.('select');
    if (!select || select.disabled) return;
    void play('confirm');
  }, true);

  root.KanaSfx = Object.freeze({
    play,
    // Shared with KanaMusic, so one gesture unlocks a single context.
    get context() { return context; },
    get lastKind() { return lastKind; },
    get playCount() { return playCount; }
  });
})(window);
