import {asset} from './assets.js';

const song = new Audio(asset('two-seats-left.ogg'));
song.loop = true;
let voice, context, active = false, prefs;
function music() {
  song.volume = voice ? 0.045 : 0.22;
  if (!active || !prefs.music || !prefs.sound || document.hidden) song.pause();
  else if (song.paused) song.play().catch(()=>{});
}
export function stop() {
  if (voice) {
    voice.onended = voice.onerror = null;
    voice.pause();
    voice = null;
  }
  music();
}
export function configure(state) {
  prefs = state;
  if (!prefs.sound || document.hidden) stop();
  else music();
}
export function unlock() {
  active = true;
  if (window.AudioContext) {
    context ??= new AudioContext();
    if (context.state==='suspended') context.resume().catch(()=>{});
  }
  music();
}
export function say(speaker, stem, failure) {
  stop();
  if (!prefs.sound) return;
  const clip = voice = new Audio(asset('voice/'+speaker+'/'+stem+'.mp3'));
  music();
  const fail=()=>{ if (voice===clip) { stop(); failure?.(); } };
  clip.onended=()=>{if (voice===clip) stop();};
  clip.onerror=fail;
  clip.play().catch(fail);
}
export function cue(kind) {
  if (!prefs.sound || !context) return;
  const tones={ place:[616,1232], undo:[392], serve:[659,784,988], retry:[330,293], buy:[988,1319], turn:[523] };
  tones[kind].forEach((pitch,i)=>{
    const tone=context.createOscillator(), volume=context.createGain();
    const at=context.currentTime+i*(kind==='place'?.006:.09);
    tone.frequency.value=pitch;
    tone.connect(volume).connect(context.destination);
    volume.gain.setValueAtTime(.0001,at);
    volume.gain.exponentialRampToValueAtTime(.052/(i+1),at+.005);
    volume.gain.exponentialRampToValueAtTime(.0001,at+.25);
    tone.start(at); tone.stop(at+.26);
  });
}
