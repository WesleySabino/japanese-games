// Order stems match the whole-sentence recordings. Zero means no quantity was spoken.
export const dishes = {
  tea: { kana:'おちゃ', name:'Tea' },
  rice: { kana:'おにぎり', name:'Rice ball' },
  dango: { kana:'だんご', name:'Dango' },
  udon: { kana:'うどん', name:'Udon' }
};
export const numbers = ['', 'ひとつ', 'ふたつ', 'みっつ'];
export const counts = ['', 'one', 'two', 'three'];
export const guests = ['tanuki','fox','rabbit','cat'];
export const decor = {
  cup: { price:8, name:'Moon cup' },
  lantern: { price:16, name:'Paper lantern' },
  teapot: { price:24, name:'Plum teapot' },
  lucky: { price:48, name:'Lucky cat' }
};
export const nights = [
  ['tea-0','rice-2','rice-1','dango-0'],
  ['dango-2','tea-2','dango-1','rice-2'],
  ['udon-0','tea-1','udon-2','rice-1'],
  ['rice-3','dango-2','tea-3','udon-1'],
  ['tea-rice','rice-dango','dango-tea','udon-tea'],
  ['udon-dango','rice-3','rice-udon','dango-3']
];
const allOrders = [...new Set([...nights.flat(),
  ...Object.keys(dishes).flatMap(d => numbers.map((_, i) => d + '-' + i))])];
export const storageKey = 'midnight-yatai.v1';
export const price = 8;
export const capacity = 3;

export function request(id) {
  const [first, second] = id.split('-');
  const mixed = Object.hasOwn(dishes, second);
  const servings = mixed ? [first, second] : Array(Number(second) || 1).fill(first);
  const dish = dishes[first].kana + (mixed ? 'と' + dishes[second].kana : '');
  const amount = numbers[second] || '';
  return { id, dish, amount, servings, text: dish + 'を' + amount + 'ください' };
}

export function menu(night) {
  const ids = Object.keys(dishes).slice(0,night < 3 ? 3 : 4);
  const offset = (night-1) % ids.length;
  return ids.slice(offset).concat(ids.slice(0,offset));
}

function shift(night, review) {
  const plan = nights[night-1]?.slice() ?? [];
  // After the festival, alternate recent misses with varied orders.
  if (!plan.length) {
    const pool = allOrders.filter(id=>!review.slice(0,2).includes(id));
    for (let i=0; i<4; i++) {
      const id = (i%2 === 0 && review[i/2]) || pool.splice(Math.floor(Math.random()*pool.length),1)[0];
      plan.push(id);
    }
  }
  const queue = plan.map((id,i) => ({ id, guest:guests[(i+night-1)%4], helped:false }));
  return { night, queue, tray:[], paid:false, solo:0 };
}
export function initial() {
  return {
    ...shift(1,[]), owned:[], hidden:[], review:[],
    music:true, sound:true, calm:false, listening:false, translations:false,
    stats:{ orders:0, solo:0, listening:0, food:0, amount:0 }
  };
}
export const current = state => request(state.queue[0].id);
export const served = state => 4-state.queue.length + Number(state.paid);
export const balance = state => ((state.night-1)*4 + served(state))*price -
  state.owned.reduce((sum,id)=>sum + decor[id].price,0);
export const displayed = (state,key) => state.owned.includes(key) && !state.hidden.includes(key);

export function buyOrToggle(state,key) {
  if (!Object.hasOwn(decor,key)) return false;
  if (state.owned.includes(key)) {
    state.hidden = displayed(state,key) ? [...state.hidden,key] : state.hidden.filter(id=>id!==key);
  } else if (balance(state) >= decor[key].price) {
    state.owned.push(key);
  } else return false;
  return true;
}

export function add(state,id) {
  if (state.paid || state.tray.length >= capacity || !menu(state.night).includes(id)) return false;
  state.tray.push(id);
  return true;
}

export function remove(state,index) {
  if (state.paid || !Number.isInteger(index) || index<0 || index>=state.tray.length) return false;
  state.tray.splice(index,1);
  return true;
}

// Match the food before coaching the quantity. Order on the tray doesn't matter.
export function check(state) {
  const { servings } = current(state);
  const missing = servings.slice();
  let wrong = -1;
  for (const [i,id] of state.tray.entries()) {
    const j = missing.indexOf(id);
    if (j>=0) missing.splice(j,1);
    else if ((!servings.includes(id) || new Set(servings).size>1) && wrong<0) wrong=i;
  }
  if (wrong>=0) return { type:'food', index:wrong, target:missing[0] ?? servings[0] };
  if (missing.length) return { type:servings[0]===servings.at(-1) ? 'amount' : 'food', target:missing[0] };
  if (state.tray.length>servings.length) return { type:'amount', index:state.tray.length-1 };
  return { type:'correct' };
}

// After a helped count, leave one guest between the correction and the next try.
// Only the original final order can change, keeping its guest and dish.
function schedulePractice({ night, queue }) {
  const plan = nights[night-1];
  if (!plan || queue.length<3) return;
  const order=queue[0], last=queue.at(-1);
  if (!plan.includes(order.id) || last.helped || last.id!==plan.at(-1)) return;

  const { amount, servings } = request(order.id);
  const target = request(last.id).servings;
  if (!amount || target[0]!==target.at(-1) || target[0]===servings[0]) return;
  // Keep lessons that already repeat the same count after a gap.
  if (queue.slice(2).some(({id}) => request(id).amount===amount)) return;
  last.id = target[0]+'-'+servings.length;
}

export function serve(state,byEar=false) {
  if (state.paid || !state.tray.length) return false;
  const order = state.queue[0];
  const { type } = check(state);
  if (type!=='correct') {
    state.stats[type]++;
    order.helped=true;
    return false;
  }
  state.stats.orders++;
  if (!order.helped) {
    state.solo++;
    state.stats.solo++;
    if (byEar) state.stats.listening++;
  }
  state.review = state.review.filter(id=>id!==order.id);
  if (order.helped) {
    state.review.unshift(order.id);
    schedulePractice(state);
  }
  state.paid=true;
  return true;
}

export function next(state) {
  if (!state.paid) return false;
  if (state.queue.length===1) Object.assign(state,shift(state.night+1,state.review));
  else {
    state.queue.shift();
    state.tray=[];
    state.paid=false;
  }
  return true;
}
export function defer(state) {
  if (state.paid || state.queue.length<2) return false;
  const waiting=state.queue.shift();
  state.queue.splice(1,0,waiting);
  state.tray=[];
  return true;
}

function subset(a,choices) {
  return Array.isArray(a) && new Set(a).size===a.length && a.every(id=>choices.includes(id));
}
export function restore(raw) {
  if (!raw) return initial();
  try {
    const s=JSON.parse(raw);
    // Earlier v1 saves predate the translated menu labels setting.
    if (!Object.hasOwn(s,'translations')) s.translations=false;
    const count = n=>Number.isSafeInteger(n) && n>=0 && n<=100000000;
    const options=['music','sound','listening','translations','calm','paid'];
    if (!count(s.night) || !s.night || !Array.isArray(s.queue) || !s.queue.length || s.queue.length>4 ||
        !subset(s.queue.map(o=>o.guest),guests) ||
        !s.queue.every(o=>allOrders.includes(o.id) && typeof o.helped==='boolean' &&
          request(o.id).servings.every(id=>menu(s.night).includes(id))) ||
        !Array.isArray(s.tray) || s.tray.length>capacity || !s.tray.every(id=>menu(s.night).includes(id)) ||
        !subset(s.owned,Object.keys(decor)) || !subset(s.hidden,s.owned) || !subset(s.review,allOrders) ||
        !options.every(key=>typeof s[key]==='boolean') || balance(s)<0 ||
        !count(s.solo) || s.solo>served(s) || (s.paid && check(s).type!=='correct') ||
        !Object.keys(initial().stats).every(key=>count(s.stats[key])) ||
        s.stats.orders!==(s.night-1)*4+served(s) || s.solo>s.stats.solo || s.stats.solo>s.stats.orders || s.stats.listening>s.stats.solo) {
      return initial();
    }
    return s;
  } catch { return initial(); }
}
