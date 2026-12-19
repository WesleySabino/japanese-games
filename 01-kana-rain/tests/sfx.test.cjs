// Capture the real score, event routing and cancellation with a Web Audio test double.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../src/sfx.js'), 'utf8');

function setup(suspended = false) {
  const listeners = {}, voices = [], ducks = [];
  let resume;
  class AudioContext {
    constructor() { this.state = suspended ? 'suspended' : 'running'; this.currentTime = 4; }
    resume() { return new Promise(resolve => { resume = () => { this.state = 'running'; resolve(); }; }); }
    createGain() {
      const gain = {
        value: 1, peaks: [],
        setValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {},
        exponentialRampToValueAtTime(value) { this.peaks.push(value); }
      };
      return { gain, connect() {}, disconnect() {} };
    }
    createOscillator() {
      const frequencies = [];
      const voice = {
        frequency: {
          setValueAtTime: value => frequencies.push(value),
          exponentialRampToValueAtTime: value => frequencies.push(value)
        },
        frequencies,
        connect(node) { this.envelope = node.gain; },
        disconnect() { this.disconnected = true; },
        start(at) { this.startAt = at; }, stops: [], stop(at) { this.stops.push(at); }
      };
      voices.push(voice);
      return voice;
    }
  }
  const audio = { enabled: true, playing: false };
  const root = { AudioContext, KanaAudio: audio, KanaMusic: { duck: seconds => ducks.push(seconds) }, setTimeout };
  const document = { hidden: false, addEventListener: (name, listener) => { listeners[name] = listener; } };
  vm.runInNewContext(source, { window: root, document });
  listeners.pointerdown();
  const click = (id, attr) => {
    const button = {
      id, getAttribute: () => null, classList: { contains: () => false },
      matches: selector => selector.split(',').includes(attr),
      closest: selector => selector === attr ? button : null
    };
    listeners.click({ target: { closest: () => button } });
  };
  return { sfx: root.KanaSfx, document, audio, listeners, voices, ducks, click, resume: () => resume() };
}

test('both sound controls silence active interface tones when their target handler mutes', async () => {
  for (const id of ['soundBtn', 'settingsSoundBtn']) {
    const { audio, sfx, click, voices } = setup();
    assert.equal(await sfx.play('streak'), true);
    // A native click can flush microtasks between capture and the target handler.
    click(id);
    await Promise.resolve();
    audio.enabled = false;
    assert.ok(voices.length >= 3, id + ' has an active cue to cancel');
    assert.ok(voices.every(voice => voice.stops.length === 2 && voice.stops.at(-1) <= 4.02), id + ' stops every pending tone immediately');
    const before = voices.length;
    assert.equal(await sfx.play('menu'), false);
    assert.equal(voices.length, before, 'muted cues do not wait to play later');
    click(id);
    audio.enabled = true;
    assert.equal(await sfx.play('menu'), true, 'the unmute handler can sound a fresh drop');
    assert.ok(voices.slice(before).every(voice => voice.stops.length === 1));
  }
});

test('hiding cancels active tones and pending context resumes cannot play after returning', async () => {
  const { sfx, document, listeners, voices, resume } = setup(true);
  const pending = sfx.play('start');
  document.hidden = true; listeners.visibilitychange();
  document.hidden = false; resume();
  assert.equal(await pending, false, 'a stale tone cannot play when an old resume settles');
  assert.equal(voices.length, 0);
  assert.equal(await sfx.play('streak'), true, 'a fresh visible cue can play');
  document.hidden = true; listeners.visibilitychange();
  assert.ok(voices.every(voice => voice.stops.length === 2));
  assert.equal(await sfx.play('heart'), false, 'a hidden document stays silent');
});

test('a gesture schedules one cue, and spoken prompts and lane taps have no generic click', async () => {
  const { click, sfx, listeners } = setup();
  for (const [id, cue] of Object.entries({
    startBtn: 'start', echoBtn: 'echo', echoPause: 'pause', echoExit: 'back', echoFinish: 'confirm',
    chooseTutor: 'open', echoTutor: 'open', settingsTutor: 'open', effectsBtn: 'confirm',
    tutorConfirm: 'confirm', tourOpen: 'open', tourFamily: 'tick', tourNext: 'confirm', tourSkip: 'back'
  })) {
    sfx.context.currentTime += .5;
    const before = sfx.playCount;
    click(id);
    assert.equal(sfx.lastKind, cue, id);
    assert.equal(sfx.playCount, before + 1);
    if (id === 'startBtn') assert.equal(await sfx.play('tick'), false, 'no simultaneous countdown tick');
  }
  const before = sfx.playCount;
  for (const id of ['echoStart', 'echoAgain', 'echoReplay', 'echoResume', 'listenBtn', 'tourSound']) click(id);
  for (const attr of ['#echoField', '[data-kana]', '[data-demo-sound]', '.demo-drop', '[data-choose-tutor]', '[data-slot]']) click('', attr);
  assert.equal(sfx.playCount, before);
  listeners.change({ target: { closest: () => ({ id: 'echoSet' }) } });
  assert.equal(sfx.playCount, before + 1);
  assert.equal(sfx.lastKind, 'confirm');
});

test('the echo cue has two rising drops with decaying overtones and asks music to duck to the last note', async () => {
  const { sfx, voices, ducks } = setup();
  assert.equal(await sfx.play('echo'), true);
  assert.equal(new Set(voices.map(v => v.startAt)).size, 2);
  assert.ok(voices.length > 2);
  assert.ok(voices.every(v => v.frequencies[1] > v.frequencies[0]));
  assert.ok(voices.every(v => v.envelope.peaks[0] > v.envelope.peaks[1] && v.envelope.peaks[1] > v.envelope.peaks[2]));
  assert.equal(ducks.length, 1);
  assert.ok(Math.abs(Math.max(...voices.map(v => v.stops[0])) - sfx.context.currentTime - ducks[0]) < 1e-8);
  voices.forEach(v => v.onended());
  assert.ok(voices.every(v => v.disconnected));
});

test('reading feedback tones leave the voice in front from loading through playback', async () => {
  const { sfx, voices, audio } = setup();
  async function peak(state) {
    audio.state = state;
    audio.playing = state === 'playing';
    sfx.context.currentTime += 1;
    const first = voices.length;
    assert.equal(await sfx.play('unlock'), true);
    return Math.max(...voices.slice(first).map(v => v.envelope.peaks[0]));
  }
  const normal = await peak('idle');
  for (const state of ['loading', 'starting', 'playing']) assert.ok(await peak(state) < normal / 4);
  assert.equal(await peak('idle'), normal);
});
