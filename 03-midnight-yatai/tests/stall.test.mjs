import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { isPublic } from '../scripts/build-files.js';
import {
  add, balance, buyOrToggle, capacity, check, counts, current, defer, dishes, displayed,
  guests, initial, menu, next, nights, numbers, remove, request, restore, serve, served, storageKey
} from '../src/stall.js';

function resume(state) {
  const saved = restore(JSON.stringify(state));
  assert.deepEqual(saved, state);
  return saved;
}

function finishOrder(state) {
  for (const dish of current(state).servings) assert.ok(add(state, dish));
  assert.ok(serve(state));
  assert.ok(next(state));
}

const orders = new Set(nights.flat());
for (const id of Object.keys(dishes)) {
  for (let i = 0; i <= capacity; i++) orders.add(id + '-' + i);
}

test('the first shift teaches an uncounted order, two vs one, and a single skewer', () => {
  const state = initial();
  assert.deepEqual(state.queue.map(order => order.guest), ['tanuki', 'fox', 'rabbit', 'cat']);
  for (const [text, servings] of [
    ['おちゃをください', ['tea']],
    ['おにぎりをふたつください', ['rice', 'rice']],
    ['おにぎりをひとつください', ['rice']],
    ['だんごをください', ['dango']]
  ]) {
    assert.equal(current(state).text, text);
    assert.deepEqual(current(state).servings, servings);
    finishOrder(state);
  }
  assert.equal(state.night, 2);
  assert.equal(balance(state), 32);
  assert.equal(state.solo, 0);
  assert.equal(state.stats.solo, 4);
});

test('the menu rotates, unlocks udon on night three, and supports every shift', () => {
  assert.deepEqual(menu(1), ['tea', 'rice', 'dango']);
  assert.notEqual(menu(2).indexOf('tea'), 0);
  assert.ok(!menu(2).includes('udon'));
  assert.ok(menu(3).includes('udon'));
  assert.equal(nights.length, 6);
  const state = initial();
  for (const [i, plan] of nights.entries()) {
    assert.equal(state.night, i + 1);
    assert.equal(plan.length, 4);
    assert.deepEqual(new Set(state.queue.map(order => order.guest)), new Set(guests));
    for (const id of plan) {
      assert.equal(current(state).id, id);
      finishOrder(state);
    }
    assert.equal(balance(state), (i + 1) * 32);
  }
});

test('only the four in-game Aoba poses ship with the stall', () => {
  for (const pose of ['welcome', 'tip', 'tea', 'happy']) {
    const file = 'assets/aoba/' + pose + '.webp';
    assert.ok(isPublic(file), file);
    assert.equal(readFileSync(new URL('../' + file, import.meta.url)).toString('ascii', 8, 12), 'WEBP', file);
  }
  assert.equal(isPublic('assets/aoba/reference.png'), false);
  assert.equal(isPublic('assets/aoba/study.webp'), false);
  assert.equal(isPublic('assets/aoba/source/welcome.webp'), false);
});

test('every guest can voice any order and each host has the full vocabulary', () => {
  const root = new URL('../assets/voice/', import.meta.url);
  const lines = new Map([['thanks', 'ありがとうございます']]);
  for (const id of orders) lines.set(id, request(id).text);
  const words = new Map(Object.entries(dishes).map(([id,dish]) => [id, dish.kana]));
  for (let i = 1; i <= capacity; i++) words.set(counts[i], numbers[i]);
  const expected = [];
  for (const speaker of [...guests, 'shizuku', 'aoba']) {
    const artist = speaker[0].toUpperCase() + speaker.slice(1);
    for (const [id, kana] of guests.includes(speaker) ? lines : words) {
      const file = speaker + '/' + id + '.mp3';
      expected.push(file);
      const clip = readFileSync(new URL(file, root));
      assert.equal(clip.toString('ascii', 0, 3), 'ID3', file);
      assert.ok(clip.length > 1000 && clip.includes(kana) && clip.includes(artist), file);
    }
  }
  const files = readdirSync(root, { recursive:true }).filter(f => f.endsWith('.mp3'));
  assert.deepEqual(files.map(f => f.replaceAll('\\', '/')).sort(), expected.sort());
});

test('every possible tray succeeds exactly when it matches every requested portion', () => {
  function trays(items) {
    if (items.length === capacity) return [items];
    return [items, ...Object.keys(dishes).flatMap(id => trays([...items, id]))];
  }
  const choices = trays([]);
  for (const id of orders) {
    const expected = request(id).servings.toSorted().join(',');
    for (const tray of choices) {
      const match = check({ queue: [{ id }], tray }).type === 'correct';
      assert.equal(match, expected === tray.toSorted().join(','), `${id} with ${tray}`);
    }
  }
});

test('an empty tray, unknown items, locked dishes and bad removals leave the order intact', () => {
  const state = initial();
  assert.equal(serve(state), false);
  assert.equal(next(state), false);
  assert.equal(add(state, 'udon'), false);
  assert.equal(add(state, 'soup'), false);
  assert.deepEqual(state, initial());
  for (const id of ['tea', 'dango', 'rice']) assert.ok(add(state, id));
  assert.equal(add(state, 'rice'), false);
  for (const index of [-1, 0.5, '1', 3]) assert.equal(remove(state, index), false);
  assert.ok(remove(state, 1));
  assert.deepEqual(state.tray, ['tea', 'rice']);
});

test('a paid checkpoint cannot pay twice, change the tray or defer its guest', () => {
  let state = initial();
  add(state, 'tea');
  assert.ok(serve(state, true));
  state = resume(state);
  assert.equal(serve(state, true), false);
  assert.equal(add(state, 'rice'), false);
  assert.equal(remove(state, 0), false);
  assert.equal(defer(state), false);
  assert.equal(served(state), 1);
  assert.equal(balance(state), 8);
  assert.deepEqual(state.stats, { orders: 1, solo: 1, listening: 1, food: 0, amount: 0 });
  assert.ok(next(state));
  assert.equal(state.paid, false);
  assert.equal(served(state), 1);
  assert.equal(balance(state), 8);
  assert.deepEqual(state.tray, []);
  assert.equal(next(state), false);
});

test('food errors take priority over amount errors and a correction earns full pay', () => {
  let state = initial();
  finishOrder(state);
  add(state, 'tea');
  assert.deepEqual(check(state), { type: 'food', index: 0, target: 'rice' });
  assert.equal(serve(state), false);
  assert.deepEqual(state.tray, ['tea']);
  remove(state, 0);
  add(state, 'rice');
  assert.deepEqual(check(state), { type: 'amount', target: 'rice' });
  assert.equal(serve(state), false);
  state = resume(state);
  assert.equal(state.queue[0].helped, true);
  assert.deepEqual(state.tray, ['rice']);
  assert.equal(balance(state), 8);
  add(state, 'rice');
  assert.ok(serve(state, true));
  assert.equal(balance(state), 16);
  assert.deepEqual(state.review, ['rice-2']);
  assert.deepEqual(state.stats, { orders: 2, solo: 1, listening: 0, food: 1, amount: 1 });
  next(state);
  add(state, 'rice');
  add(state, 'rice');
  assert.deepEqual(check(state), { type: 'amount', index: 1 });
});

test('correcting the fox order repeats two on the cat’s dish after the rabbit', () => {
  let state = initial();
  finishOrder(state);
  add(state, 'rice');
  assert.equal(serve(state), false);
  assert.equal(state.queue.at(-1).id, 'dango-0', 'wait for the correction');
  add(state, 'rice');
  assert.ok(serve(state));
  state = resume(state);
  assert.deepEqual(state.queue, [
    { id: 'rice-2', guest: 'fox', helped: true },
    { id: 'rice-1', guest: 'rabbit', helped: false },
    { id: 'dango-2', guest: 'cat', helped: false }
  ]);
  assert.equal(serve(state), false);
  assert.equal(balance(state), 16);
  assert.ok(next(state));
  finishOrder(state);
  assert.equal(current(state).text, 'だんごをふたつください');
  assert.deepEqual(current(state).servings, ['dango', 'dango']);
  finishOrder(state);
  assert.equal(balance(state), 32);
  assert.equal(state.stats.solo, 3);
  assert.deepEqual(state.review, ['rice-2']);
  assert.equal(initial().queue.at(-1).id, 'dango-0');
});

test('hints preserve planned repeats, mixed lessons and festival review slots', () => {
  const state = initial();
  const plans = structuredClone(nights);
  for (const [i, plan] of plans.entries()) {
    const expected = plan.slice();
    // Only these counts lack a later repetition with an intervening guest.
    if (i === 0) expected[3] = 'dango-2';
    if (i === 3) expected[3] = 'udon-2';
    for (const id of expected) {
      assert.equal(current(state).id, id);
      state.queue[0].helped = true;
      finishOrder(state);
      resume(state);
    }
  }
  assert.deepEqual(nights, plans);
  const review = state.queue.map(order => order.id);
  for (const id of review) {
    assert.equal(current(state).id, id);
    state.queue[0].helped = true;
    finishOrder(state);
  }
});

test('mixed orders match in either order and flag the duplicate slot when a dish is missing', () => {
  const state = initial();
  for (let i = 0; i < 16; i++) finishOrder(state);
  assert.equal(current(state).text, 'おちゃとおにぎりをください');
  add(state, 'rice');
  assert.deepEqual(check(state), { type: 'food', target: 'tea' });
  add(state, 'rice');
  assert.deepEqual(check(state), { type: 'food', index: 1, target: 'tea' });
  assert.equal(serve(state), false);
  remove(state, 1);
  add(state, 'tea');
  assert.ok(serve(state));
  next(state);
  add(state, 'rice');
  add(state, 'dango');
  assert.ok(serve(state));
});

test('a deferred guest returns after one order, keeping help but clearing the tray', () => {
  let state = initial();
  add(state, 'rice');
  serve(state);
  assert.ok(defer(state));
  assert.deepEqual(state.tray, []);
  assert.equal(current(state).id, 'rice-2');
  state = resume(state);
  finishOrder(state);
  assert.equal(current(state).id, 'tea-0');
  assert.ok(state.queue[0].helped);
  finishOrder(state);
  assert.equal(state.stats.solo, 1);
  finishOrder(state);
  assert.equal(defer(state), false);
  assert.equal(served(state), 3);
});

test('the shop charges once, stores hidden decorations, and never blocks a new shift', () => {
  let state = initial();
  assert.equal(buyOrToggle(state, 'lantern'), false);
  assert.equal(buyOrToggle(state, 'constructor'), false);
  for (let i = 0; i < 3; i++) finishOrder(state);
  add(state, 'dango');
  serve(state);
  assert.equal(served(state), 4);
  assert.equal(buyOrToggle(state, 'lucky'), false);
  assert.ok(buyOrToggle(state, 'cup'));
  assert.equal(balance(state), 24);
  assert.ok(displayed(state, 'cup'));
  assert.ok(buyOrToggle(state, 'cup'));
  assert.ok(buyOrToggle(state, 'teapot'));
  assert.equal(balance(state), 0);
  state = resume(state);
  assert.ok(!displayed(state, 'cup'));
  assert.ok(displayed(state, 'teapot'));
  assert.ok(buyOrToggle(state, 'cup'));
  assert.ok(next(state));
  assert.equal(state.night, 2);
  assert.ok(displayed(state, 'cup'));
  assert.equal(balance(state), 0);
  finishOrder(state);
  assert.equal(balance(state), 8);
});

test('after six nights reviews alternate with fresh orders and independent answers clear misses', t => {
  // Choosing the first available random order must not consume a reserved review.
  t.mock.method(Math, 'random', () => 0);
  let state = initial();
  for (let i = 0; i < 24; i++) {
    if (['tea-0', 'udon-dango'].includes(current(state).id)) {
      add(state, 'rice');
      assert.equal(serve(state), false);
      remove(state, 0);
    }
    finishOrder(state);
  }
  state = resume(state);
  assert.equal(state.night, 7);
  assert.deepEqual(state.review, ['udon-dango', 'tea-0']);
  assert.equal(state.queue[0].id, 'udon-dango');
  assert.equal(state.queue[2].id, 'tea-0');
  assert.equal(new Set(state.queue.map(o => o.id)).size, 4);
  finishOrder(state);
  assert.deepEqual(state.review, ['tea-0']);
  for (let i = 0; i < 3; i++) finishOrder(state);
  assert.deepEqual(state.review, []);
  assert.equal(state.night, 8);
  assert.equal(balance(state), 28 * 8);
});

test('old v1 saves keep their progress and default to untranslated labels', () => {
  assert.equal(storageKey, 'midnight-yatai.v1');
  const state = initial();
  assert.equal(state.translations, false);
  finishOrder(state);
  assert.ok(buyOrToggle(state, 'cup'));
  add(state, 'rice');
  assert.equal(serve(state), false);
  const legacy = structuredClone(state);
  delete legacy.translations;
  const migrated = restore(JSON.stringify(legacy));
  assert.deepEqual(migrated, state);
  migrated.translations = true;
  resume(migrated);
});

test('settings survive a save while malformed or inconsistent saves restart safely', () => {
  const state = initial();
  Object.assign(state, { listening: true, music: false, calm: true });
  finishOrder(state);
  resume(state);
  for (const raw of [null, '{', 'null', '{}']) assert.deepEqual(restore(raw), initial());
  for (const change of [
    { night: -1 }, { queue: [] }, { queue: [null] }, { queue: [state.queue[0], state.queue[0], state.queue[2]] },
    { tray: ['udon'] }, { tray: Array(4).fill('tea') }, { music: 'yes' },
    { translations: null }, { translations: 'false' }, { translations: 1 },
    { paid: true, tray: ['rice'], stats: { ...state.stats, orders: 2 } },
    { owned: ['lucky'] }, { hidden: ['cup'] }, { review: ['unknown'] },
    { stats: { ...state.stats, orders: 2 } }, { stats: { ...state.stats, listening: 2 } },
    { stats: { ...state.stats, solo: 0 } }
  ]) {
    assert.deepEqual(restore(JSON.stringify({ ...state, ...change })), initial(), JSON.stringify(change));
  }
});
