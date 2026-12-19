const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function audio({ manifest, aoba = false, constructorError = false } = {}) {
  const requests = [], root = {
    URL, AbortController, setTimeout, clearTimeout, document: { baseURI: 'https://audio.test/' },
    fetch: async () => { if (manifest) await manifest; return { ok: true, json: async () => ({ aoba, byKana: { 'あ': 'audio/a.mp3', 'い': 'audio/i.mp3' } }) }; },
    Audio: class {
      constructor(url) { this.src = url; if (constructorError) throw new Error('Audio unavailable'); this.paused = true; this.ended = false; this.pending = deferred(); requests.push(this); }
      play() { this.paused = false; return this.pending.promise; }
      pause() { this.paused = true; }
    }
  };
  root.window = root;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/audio.js'), 'utf8'), root);
  return { api: root.KanaAudio, requests, root };
}

function echo() {
  const testAudio = audio({ aoba: true });
  const { root } = testAudio;
  const sources = [], files = [];
  const context = {
    state: 'suspended',
    async resume() { this.state = 'running'; },
    async decodeAudioData(url) { return { duration: .42, url }; },
    createBufferSource() {
      const source = {
        connect() {}, disconnect() { this.connected = false; },
        start() { this.started = this.connected = true; },
        stop() { this.stopped = true; }
      };
      sources.push(source);
      return source;
    }
  };
  root.KanaSfx = { context };
  root.fetch = async (url, { signal }) => {
    files.push({ url, signal });
    return { ok: true, arrayBuffer: async () => url };
  };
  return { ...testAudio, context, sources, files };
}

test('a pronunciation cancelled during manifest loading never constructs an audio element', async () => {
  const manifest = deferred(), { api, requests } = audio({ manifest: manifest.promise });
  const pending = api.play('あ'); api.stop(); manifest.resolve();
  assert.equal(await pending, false); assert.equal(requests.length, 0);
});

test('stop and mute invalidate a pronunciation whose play promise has not settled', async () => {
  for (const cancel of [api => api.stop(), api => { api.enabled = false; }]) {
    const { api, requests } = audio(); await api.ready;
    const pending = api.play('あ'); await new Promise(setImmediate);
    cancel(api); requests[0].pending.resolve();
    assert.equal(await pending, false, 'a cancelled request must not report success or record late assistance');
    assert.equal(api.playing, false); assert.equal(requests[0].paused, true);
  }
});

test('a superseded pronunciation cannot report success or clear a newer request', async () => {
  for (const outcome of ['resolve', 'reject']) {
    const { api, requests } = audio(); await api.ready;
    const old = api.play('あ'); await new Promise(setImmediate);
    const current = api.play('い'); await new Promise(setImmediate);
    requests[1].pending.resolve(); assert.equal(await current, true);
    requests[0].pending[outcome](new Error('old request failed'));
    assert.equal(await old, false); assert.equal(api.playing, true);
    assert.equal(requests[0].paused, true); assert.equal(requests[1].paused, false);
  }
});

test('constructor and playback failures return false and release the current request', async () => {
  const unavailable = audio({ constructorError: true }); await unavailable.api.ready;
  assert.equal(await unavailable.api.play('あ'), false);
  const { api, requests } = audio(); await api.ready;
  const pending = api.play('あ'); await new Promise(setImmediate);
  requests[0].pending.reject(new Error('playback blocked'));
  assert.equal(await pending, false); assert.equal(api.playing, false);
});

test('a tutor switch cancels old audio and selects the matching local recording', async () => {
  const { api, requests } = audio({ aoba: true });
  await api.ready;
  assert.equal(api.tutor, 'shizuku');
  const first = api.play('あ');
  await new Promise(setImmediate);
  assert.equal(requests[0].src, 'https://audio.test/kana-audio-bundle/audio/a.mp3');
  assert.equal(api.setTutor('aoba'), true);
  assert.equal(requests[0].paused, true);
  requests[0].pending.resolve();
  assert.equal(await first, false);
  const second = api.play('い');
  await new Promise(setImmediate);
  assert.equal(requests[1].src, 'https://audio.test/kana-audio-bundle/aoba/audio/i.mp3');
  requests[1].pending.resolve();
  assert.equal(await second, true);
  api.enabled = false;
  assert.equal(api.setTutor('shizuku'), true);
  assert.equal(await api.play('あ'), false);
  assert.equal(requests.length, 2);
});

test('single-voice packs reject unavailable tutors', async () => {
  const { api } = audio();
  await api.ready;
  assert.equal(api.setTutor('aoba'), false);
  assert.equal(api.setTutor('unknown'), false);
  assert.equal(api.tutor, 'shizuku');
});

test('Echo unlocks on a gesture, replays decoded kana and isolates each tutor', async () => {
  const { api, context, files, sources } = echo();
  await api.ready;
  api.primeEcho();
  assert.equal(context.state, 'running');
  assert.equal(await api.playEcho('あ'), true);
  assert.equal(api.playing, true);
  assert.equal(api.state, 'playing');
  assert.equal(sources[0].buffer.url, 'https://audio.test/kana-audio-bundle/audio/a.mp3');
  const staleEnd = sources[0].onended;
  assert.equal(await api.playEcho('あ'), true);
  assert.equal(files.length, 1);
  assert.equal(sources[0].stopped, true);
  assert.equal(sources[0].connected, false);
  staleEnd();
  assert.equal(api.playing, true);
  api.setTutor('aoba');
  assert.equal(sources[1].stopped, true);
  assert.equal(await api.playEcho('あ'), true);
  assert.equal(sources[2].buffer.url, 'https://audio.test/kana-audio-bundle/aoba/audio/a.mp3');
  assert.equal(files.length, 2);
  sources[2].onended();
  assert.equal(api.playing, false);
  assert.equal(api.state, 'idle');
});

test('Echo and reading audio replace each other without overlap, including HTML media fallback', async () => {
  const { api, root, requests, sources } = echo();
  await api.ready;
  api.primeEcho();
  assert.equal(await api.playEcho('あ'), true);
  const reading = api.play('い');
  assert.equal(sources[0].stopped, true);
  assert.equal(await api.playEcho('あ'), true);
  assert.equal(requests[0].paused, true);
  requests[0].pending.resolve();
  assert.equal(await reading, false);
  delete root.KanaSfx;
  const fallback = api.playEcho('い');
  requests[1].pending.resolve();
  assert.equal(await fallback, true);
  assert.equal(sources[1].stopped, true);
  api.enabled = false;
  assert.equal(requests[1].paused, true);
});

test('a paused, replaced or muted Echo prompt never starts after a late decode', async () => {
  for(const cancel of [api => api.stop(), api => { api.enabled = false; }, api => api.setTutor('aoba')]) {
    const { api, context, files, sources } = echo();
    await api.ready;
    api.primeEcho();
    const decoding = deferred();
    context.decodeAudioData = () => decoding.promise;
    const pending = api.playEcho('あ');
    await new Promise(setImmediate);
    cancel(api);
    assert.equal(await pending, false);
    assert.equal(files[0].signal.aborted, true);
    decoding.resolve({ duration: .51 });
    await new Promise(setImmediate);
    assert.equal(sources.length, 0);
    assert.equal(api.state, 'idle');
  }
});

test('Echo reports blocked playback and missing sounds, and retries a failed fetch', async () => {
  const { api, root, context, sources, files } = echo();
  await api.ready;
  api.enabled = false;
  assert.equal(await api.playEcho('あ'), false);
  api.enabled = true;
  root.document.hidden = true;
  assert.equal(await api.playEcho('あ'), false);
  root.document.hidden = false;
  assert.equal(await api.playEcho('英'), false);
  assert.equal(files.length, 0);
  context.resume = async () => { throw Error('blocked'); };
  api.primeEcho();
  assert.equal(await api.playEcho('あ'), false);
  assert.equal(sources.length, 0);
  context.state = 'running';
  const fetch = root.fetch;
  root.fetch = async () => ({ ok: false });
  assert.equal(await api.playEcho('い'), false);
  assert.equal(api.state, 'idle');
  root.fetch = fetch;
  assert.equal(await api.playEcho('い'), true);
  assert.equal(sources.length, 1);
});

test('Echo releases a stalled prompt and discards any late response', async () => {
  const { api, root, sources } = echo();
  await api.ready;
  api.primeEcho();
  const response = deferred();
  let expire;
  root.setTimeout = fn => { expire = fn; };
  root.fetch = () => response.promise;
  const pending = api.playEcho('あ');
  expire();
  assert.equal(await pending, false);
  assert.equal(api.state, 'idle');
  response.resolve({ ok: true, arrayBuffer: async () => 'あ' });
  await new Promise(setImmediate);
  assert.equal(sources.length, 0);
});
