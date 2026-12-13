import {words, perSeason, seasons} from './garden.js';
import {t} from './translations.js';
import {asset} from './assets.js';

const $ = id => document.getElementById(id);
let atmosphere = '';
export const art = id => asset('assets/words/' + id + '.webp');

export function scene(state, animate = false, mistake = '') {
  const {round:r, done, index, calm} = state;
  const now = mistake || (r.solved ? r.to : r.from);
  const season = r.path ? seasons[0] : seasons[Math.floor(index / perSeason)];
  $('garden').dataset.season = season;
  const path = asset('assets/' + (done < 2 ? 'shallows' : season.toLowerCase()) + '.webp');
  const view = $('landscape');
  if (view.getAttribute('src') !== path) {
    // The first rain raises the water around the stone. Keep the previous
    // painting visible until the new one has decoded.
    $('previous')?.remove();
    if (view.naturalWidth && !calm && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const previous = view.cloneNode();
      previous.id = 'previous';
      view.after(previous);
      view.onload = () => {
        const fade = previous.animate([{opacity:1},{opacity:0}],{duration:900});
        fade.onfinish = () => previous.remove();
        view.onload = null;
      };
    }
    view.src = path;
  }
  const rain = now === 'あめ' || (!mistake && !r.solved && r.to === 'かさ' && !r.practice && index === 2);
  $('garden').classList.toggle('rain', rain);
  $('garden').classList.toggle('sun', now === 'あさ');
  $('garden').classList.toggle('calm', calm);
  const next = season + rain + calm;
  if (next !== atmosphere) {
    atmosphere = next;
    $('weather').replaceChildren();
    if (!calm) {
      for (let i=0; i < (rain ? 68 : 16); i++) {
        const flake = document.createElement('i');
        const speed = rain ? .6 + Math.random() * .45 : 10 + Math.random() * 16;
        flake.style.cssText = '--x:' + Math.random()*105 + '%;--speed:' + speed + 's;--delay:-' + Math.random()*speed + 's;opacity:' + (.35 + Math.random()*.6);
        $('weather').append(flake);
      }
    }
  }

  const actor = $('actor');
  actor.className = (now === 'かさ' ? 'umbrella ' : '') + (animate ? 'pop' : '');
  if (now === 'かさ') {
    actor.innerHTML = '<img class="parasol" src="'+asset('assets/parasol.webp')+'" alt="">';
  } else {
    const mood = mistake ? 'thinking' : r.solved ? 'happy' : 'idle';
    const floating = ['あめ','くも','とり','あさ'].includes(now);
    const base = floating ? '0px' : -(words[now][2] / 320 * 78) + '%';
    actor.innerHTML = '<img class="companion" src="'+asset('assets/'+mood+'.webp')+'" alt="">' +
      '<img class="object '+(floating?'airborne':'')+'" src="'+art(now)+'" alt="" style="--base:'+base+'">';
  }
  actor.dataset.word = now;
  actor.setAttribute('aria-label',t('Hear {0} in Japanese', t(words[now][0])));
  // Friends join the garden as the story progresses.
  const visitors = [[2,'かめ',24,21,11,'swim'],[19,'とり',12,48,7,'bird']];
  $('visitors').innerHTML = visitors.filter(([n,id]) => n <= done && id !== now)
    .map(([,id,x,y,size,kind]) => '<img class="'+kind+'" src="'+art(id)+'" alt="" style="--x:'+x+'%;--y:'+y+'%;--size:'+size+'cqh">').join('');
  // Each flower stays on the pond once its milestone has been reached.
  const blooms = [done >= 2, done >= 5, state.paths.includes('あさ'), state.paths.includes('かめ')];
  blooms.forEach((open,i) => {
    if (!open || $('bloom'+i)) return;
    const flower = new Image();
    flower.id = 'bloom'+i;
    flower.alt = '';
    flower.src = asset('assets/lotus.webp');
    flower.className = 'lotus';
    $('visitors').after(flower);
  });
  $('sparks').replaceChildren();
  if (animate && !calm) {
    for (let i=0; i<18; ++i) {
      const star = document.createElement('i');
      const angle = Math.PI * 2 * i / 18;
      star.style.cssText = '--dx:'+Math.cos(angle)*24+'cqh;--dy:'+(Math.sin(angle)*14-10)+'cqh;--delay:'+Math.random()*.34+'s';
      $('sparks').append(star);
    }
  }
}
