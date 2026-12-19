/* Every pronunciation comes from the supplied manifest. No synthesized browser speech. */
(function (root) {
  'use strict';
  const scriptSrc = document.currentScript?.src;
  const manifestUrl = scriptSrc
    ? new URL('../kana-audio-bundle/runtime-manifest.json', scriptSrc)
    : new URL('kana-audio-bundle/runtime-manifest.json', document.baseURI);
  let pack = null, tutor = 'shizuku', enabled = true, current = null;
  // Share the initial fetch with early gestures. A failed download must not
  // make every subsequent "Try again" reuse a permanently failed promise.
  let loading;
  function loadManifest(retry = false) {
    if(loading) return loading;
    const ready = fetch(manifestUrl).then(r => {
      if(!r.ok) throw new Error('Audio manifest unavailable');
      return r.json();
    }).catch(() => null);
    loading = ready.then(data => {
      loading = null;
      pack = data?.byKana ? data : null;
      if(pack && retry) root.dispatchEvent?.(new Event('kana-audio-recovered'));
      return pack;
    });
    return loading;
  }
  loadManifest();
  function onManifest(listener) {
    (loading || Promise.resolve(pack)).then(listener);
    if(!pack) root.addEventListener('kana-audio-recovered', () => listener(pack), {once:true});
  }
  function stop() {
    const request = current; current = null;
    if(request?.audio) { request.audio.onended = request.audio.onerror = null; request.audio.pause(); }
    if(request?.source) {
      request.source.onended = null;
      request.source.stop();
      request.source.disconnect();
    }
    request?.controller?.abort();
    request?.cancel?.(false);
  }
  function setTutor(name) {
    if(name!=='shizuku' && !(name==='aoba' && pack?.aoba)) return false;
    if(tutor!==name) {
      // A saved tutor can be restored while the very first Echo prompt is
      // waiting for this pack. No recording has been selected at that point.
      if(!current?.waitingForPack) stop();
      tutor=name;
    }
    return true;
  }
  // KanaSfx creates the shared context on pointer/key down. A gesture can
  // unlock it for a whole Echo run, including prompts between taps.
  let unlocking;
  const decoded = new Map();
  function primeEcho() {
    const context = root.KanaSfx?.context;
    if(!enabled || document.hidden || !context || context.state==='running') return;
    try { unlocking = context.resume().catch(() => false); }
    catch { unlocking = null; }
  }
  async function startPrompt(request, context, url) {
    let buffer = decoded.get(url);
    if(!buffer) {
      request.controller = new AbortController();
      const response = await fetch(url, {signal:request.controller.signal});
      if(!response.ok || current!==request) return false;
      const bytes = await response.arrayBuffer();
      if(current!==request) return false;
      buffer = await context.decodeAudioData(bytes);
      if(current!==request || !buffer?.duration) return false;
      // Keep short rounds and replays fast without retaining the whole cast.
      if(decoded.size>=32) decoded.delete(decoded.keys().next().value);
      decoded.set(url,buffer);
      request.controller = null;
    }
    request.phase = 'starting';
    if(context.state!=='running') await unlocking;
    if(current!==request || document.hidden || context.state!=='running') return false;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => {
      source.disconnect();
      if(current===request) current = null;
    };
    source.start();
    request.source = source;
    request.phase = 'playing';
    return true;
  }
  async function start(symbol, context) {
    stop();
    if(!enabled) return false;
    // Request identity owns every async continuation, including Audio.play().
    // Cancellation or replacement must never report a late success to the learner.
    const request = {phase:'loading', audio:null}; current = request;
    if(!pack) {
      request.waitingForPack = true;
      await loadManifest(true);
      request.waitingForPack = false;
    }
    if(current !== request) return false;
    // Resolve only supplied kana recordings; never fabricate a pronunciation.
    const file = pack?.byKana?.[symbol];
    if(!file || !enabled) { stop(); return false; }
    try {
      const url = new URL(tutor==='aoba' ? 'aoba/'+file : file, manifestUrl).href;
      if(context?.decodeAudioData && context.createBufferSource) {
        const started = await startPrompt(request,context,url);
        if(current!==request) return false;
        if(!started) stop();
        return started;
      }
      const audio = new Audio(url);
      request.audio = audio; request.phase = 'starting';
      audio.onended = audio.onerror = () => { if(current === request) stop(); };
      await audio.play();
      if(current !== request || !enabled) { audio.pause(); return false; }
      request.phase = 'playing'; return true;
    } catch {
      if(current === request) stop();
      return false;
    }
  }
  function play(symbol) { return start(symbol); }
  async function playEcho(symbol) {
    if(document.hidden) { stop(); return false; }
    const playback = start(symbol,root.KanaSfx?.context);
    const request = current;
    if(!request) return false;
    // Never let a stalled fetch, decoder or blocked gesture strand the clock.
    const cancelled = new Promise(resolve => { request.cancel = resolve; });
    const timeout = setTimeout(() => { if(current===request) stop(); }, 4000);
    try { return await Promise.race([playback,cancelled]) && current===request; }
    finally { clearTimeout(timeout); request.cancel = null; }
  }
  root.KanaAudio = {
    get ready(){return loading || Promise.resolve(pack);},
    onManifest,play,primeEcho,playEcho,stop,setTutor,
    get tutor(){return tutor;},
    hasRecording(symbol){return !!pack?.byKana?.[symbol];},
    get state(){return current?.phase||'idle';},
    get playing(){
      const audio=current?.audio;
      return !!current?.source || !!audio&&!audio.paused&&!audio.ended;
    },
    get available(){return !!pack;},
    get enabled(){return enabled;},
    set enabled(v){enabled=!!v;if(!enabled)stop();}
  };
})(window);
