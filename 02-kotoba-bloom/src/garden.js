// One entry per sense. Every word has matching art and a whole-word recording.
// The final number is the bottom transparent margin in its 320px illustration.
export const words = {
  かさ: ['Umbrella', 'Keep me dry', 36],
  かめ: ['Turtle', 'Make a turtle', 59],
  あめ: ['Rain', 'Make it rain', 24],
  あさ: ['Morning', 'Bring the morning', 54],
  まめ: ['Beans', 'Grow some beans', 24],
  うめ: ['Plum', 'Grow a plum', 23],
  うま: ['Horse', 'Make a horse', 17],
  くま: ['Bear', 'Make a bear', 12],
  くも: ['Cloud', 'Make a cloud', 61],
  くり: ['Chestnut', 'Find a chestnut', 18],
  とり: ['Bird', 'Make a bird', 27],
  もり: ['Forest', 'Grow a forest', 33],
  もも: ['Peach', 'Grow a peach', 24],
  いも: ['Potato', 'Find a potato', 52],
  いぬ: ['Dog', 'Make a dog', 12],
  いし: ['Stone', 'Make a stone', 57],
};
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const perSeason = 8;

// Each pair differs at exactly one position. The third field is the tray.
// Revisit the same starting word with a different purpose, including the
// second path from umbrella to rain via morning.
export const puzzles = [
  ['かさ','かめ','あめま'],
  ['かめ','あめ','さまあ'],
  ['かめ','かさ','さあう'],
  ['かさ','あさ','めくあ'],
  ['あさ','あめ','かめう'],
  ['あめ','あさ','まかさ'],
  ['かさ','かめ','めあく'],
  ['あさ','かさ','めかく'],

  ['かめ','まめ','あまさ'],
  ['まめ','うめ','うかあ'],
  ['うめ','うま','かあま'],
  ['うま','くま','めくさ'],
  ['くま','うま','もうり'],
  ['うま','うめ','めくり'],
  ['うめ','まめ','かあま'],
  ['うま','くま','くめあ'],

  ['くま','くも','うりも'],
  ['くも','くり','りまい'],
  ['くり','とり','まとの'],
  ['とり','もり','くいも'],
  ['もり','とり','もとく'],
  ['とり','くり','もいく'],
  ['くり','くも','もまと'],
  ['くり','もり','ともう'],

  ['もり','もも','くもと'],
  ['もも','いも','いくり'],
  ['いも','いぬ','もくぬ'],
  ['いぬ','いし','もしめ'],
  ['いし','いぬ','ぬもう'],
  ['いぬ','いも','しりも'],
  ['いも','もも','ぬもく'],
  ['いも','いし','しぬも'],
].map(([from, to, tray]) => ({ from, to, tray }));

export const position = ({ from, to, suggest }) => from[0] === (suggest || to)[0] ? 1 : 0;
export const swap = (from, at, tile) => at === 0 ? tile + from[1] : from[0] + tile;
export const storageKey = 'kotoba-bloom.v1';

function count(x, max = 1e6) {
  return Number.isSafeInteger(x) && x >= 0 ? Math.min(x, max) : 0;
}

export function restore(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { /* Start a clean garden. */ }
  const done = count(data?.done, puzzles.length);
  const index = Math.min(count(data?.index), done, puzzles.length - 1);
  const book = {};
  for (const id of Object.keys(words)) {
    const item = data?.book?.[id];
    if (!item || typeof item !== 'object') continue;
    book[id] = { guided: count(item.guided), solo: count(item.solo), misses: count(item.misses),
      last: count(item.last), review: item.review === true };
  }
  const state = {
    done, index, book, turns: count(data?.turns), muted: data?.muted === true, calm: data?.calm === true,
    paths: ['あさ','かめ'].filter(id => done >= perSeason && Array.isArray(data?.paths) && data.paths.includes(id)),
    round: null
  };
  const round = begin(state, puzzles[index], index === 0);
  if (data?.round?.from === round.from && data.round.to === round.to) {
    round.hint = Math.max(round.hint, count(data.round.hint, 2));
    round.assisted = round.assisted || data.round.assisted === true;
    round.errors = count(data.round.errors);
    round.solved = data.round.solved === true && index < done;
  }
  return state;
}

export function begin(state, puzzle, tutorial = false) {
  const {from, to} = puzzle;
  const unseen = !state.book[to];
  for (const word of [from, to]) {
    state.book[word] ??= { guided: 0, solo: 0, misses: 0, last: 0, review: false };
  }
  // Discovery shows spelling. Only the first lesson demonstrates both tiles.
  const hint = tutorial ? 2 : unseen ? 1 : 0;
  state.round = { ...puzzle, hint, assisted: hint > 0, errors: 0, solved: false };
  return state.round;
}

export function chooseLevel(state, index) {
  if (!Number.isInteger(index) || index < 0 || index > state.done || index >= puzzles.length) return;
  state.index = index;
  const round = begin(state, puzzles[index], index === 0);
  // Going back to an earlier puzzle must not remove a first-visit lesson.
  if (index === state.done && !puzzles.slice(0,index).some(p => p.from === round.to || p.to === round.to)) {
    round.hint = Math.max(1, round.hint);
    round.assisted = true;
  }
  return round;
}

// Both paths have been taught by the time this optional challenge opens.
// Keep path discoveries separate from one-swap recall scores.
export function springPath(state) {
  if (state.done < perSeason) return;
  return begin(state, {
    from: 'かさ', to: 'あめ', tray: 'めくあ', path: true,
    suggest: state.paths.includes('かめ') ? 'あさ' : 'かめ'
  });
}

export function tryMove(state, at, tile) {
  const r = state.round;
  if (r.solved || ![0, 1].includes(at) || ![...r.tray].includes(tile)) return;
  const answer = swap(r.from, at, tile);
  if (answer === r.from) return;
  if (r.path) {
    if (r.suggest && (answer === 'かめ' || answer === 'あさ')) {
      r.from = answer;
      r.suggest = null;
      r.hint = 0;
      r.tray = answer === 'かめ' ? 'さあう' : 'かめま';
    } else if (answer === r.to) {
      r.solved = true;
      if (!state.paths.includes(r.from)) state.paths.push(r.from);
    } else {
      r.hint = Math.min(2, r.hint + 1);
    }
    return answer;
  }
  const item = state.book[r.to];
  if (answer !== r.to) {
    r.errors++;
    item.misses++;
    item.review = true;
    r.assisted = true;
    // Give the spelling, then show exactly which tiles to swap.
    r.hint = Math.min(2, r.hint + 1);
  } else {
    r.solved = true;
    item.last = ++state.turns;
    if (r.assisted) item.guided++;
    else item.solo++;
    item.review = r.assisted;
    if (!r.practice && state.index === state.done) state.done++;
  }
  return answer;
}

export function practice(state, target, random = Math.random) {
  const ids = Object.keys(state.book);
  const previous = state.round.to;
  const rank = id => {
    const item = state.book[id];
    return (item.review ? -2 : 0) + Math.min(item.solo, 3) + item.last / (state.turns + 1);
  };
  // Never ask for an undiscovered target or an unknown starting word.
  const candidates = ids.filter(to => ids.some(from => neighbors(from, to)));
  const to = target || candidates.filter(id => id !== previous).sort((a,b) => rank(a) - rank(b))[0] || candidates[0];
  if (!candidates.includes(to)) return;
  const sources = ids.filter(from => neighbors(from, to));
  const from = sources[Math.floor(random() * sources.length)];
  const other = [...new Set((ids.join('') + 'さめかまうくいりと').split(''))]
    .filter(k => !from.includes(k) && !to.includes(k));
  const tray = [to[position({from,to})]];
  while (tray.length < 5) tray.push(...other.splice(Math.floor(random() * other.length), 1));
  for (let i = tray.length - 1; i; --i) {
    const j = Math.floor(random() * (i + 1));
    [tray[i],tray[j]] = [tray[j],tray[i]];
  }
  return begin(state, {from, to, tray: tray.join(''), practice: true});
}

function neighbors(a, b) {
  return a !== b && (a[0] === b[0] || a[1] === b[1]);
}
