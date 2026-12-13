import {asset} from './assets.js';

// Short local clips share one graph with the quiet wood and bell effects.
const clips = new Map();
let context, speech, bus, generation = 0;
export function unlock() {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    bus = context.createGain();
    bus.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
  bus.gain.value = 1;
}
export function stop(mute = false) {
  generation++;
  speech?.stop();
  speech = null;
  document.querySelectorAll('.playing').forEach(el => el.classList.remove('playing'));
  if (mute && bus) bus.gain.value = 0;
}
export async function say(word, button) {
  stop();
  const id = generation;
  unlock();
  if (!context) throw new Error('Audio not supported');
  if (!clips.has(word)) {
    clips.set(word, fetch(asset('assets/voice/' + word + '.mp3'))
      .then(response => response.arrayBuffer()).then(buffer => context.decodeAudioData(buffer))
      .catch(error => { clips.delete(word); throw error; }));
  }
  const data = await clips.get(word);
  if (id !== generation || document.hidden) return;
  speech = context.createBufferSource();
  speech.buffer = data;
  speech.connect(bus);
  button?.classList.add('playing');
  speech.onended = () => { if (generation === id) button?.classList.remove('playing'); };
  speech.start();
}
export function chime(kind) {
  if (!context) return;
  const notes = { tap:[620], miss:[310,248], win:[659,988,1318] }[kind];
  notes.forEach((freq,i) => {
    const note = context.createOscillator(), gain = context.createGain();
    const t = context.currentTime + i * .1, length = kind === 'win' ? .58 : .16;
    note.frequency.value = freq;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.055,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    note.connect(gain).connect(bus);
    note.start(t);
    note.stop(t+length);
  });
}
