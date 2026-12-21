import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  chooseLevel, perSeason, position, practice, puzzles, restore, seasons, springPath, tryMove, words
} from '../src/garden.js';

function solve(state) {
  const { from, to, tray } = state.round;
  const at = position(state.round);
  assert.equal(from[1 - at], to[1 - at]);
  assert.notEqual(from[at], to[at]);
  assert.ok(tray.includes(to[at]), `${from} → ${to} with ${tray}`);
  assert.equal(tryMove(state, at, to[at]), to);
  assert.ok(state.round.solved);
}

test('each two-kana word has a WebP illustration and a matching Shizuku recording', () => {
  const files = readdirSync(new URL('../assets/voice/', import.meta.url)).filter(file => file.endsWith('.mp3'));
  assert.deepEqual(files.sort(), Object.keys(words).map(id => id + '.mp3').sort());
  for (const id of Object.keys(words)) {
    assert.match(id, /^[ぁ-ん]{2}$/u);
    const art = readFileSync(new URL(`../assets/words/${id}.webp`, import.meta.url));
    assert.equal(art.toString('ascii', 8, 12), 'WEBP', id);
    assert.equal(art.readUInt32LE(4) + 8, art.length, id);
    const audio = readFileSync(new URL(`../assets/voice/${id}.mp3`, import.meta.url));
    assert.equal(audio.toString('ascii', 0, 3), 'ID3', id);
    assert.ok(audio.length > 1000 && audio.includes(id), id);
    assert.ok(audio.includes('Shizuku'), `Missing Shizuku voice credit for ${id}`);
  }
});

test('all four seasons teach new words before asking for an independent answer', () => {
  const state = restore(null);
  assert.equal(puzzles.length, seasons.length * perSeason);
  assert.equal(state.round.hint, 2);
  for (const [index, { from, to }] of puzzles.entries()) {
    assert.ok(state.book[from], from);
    const unseen = !state.book[to];
    if (index > 0) chooseLevel(state, index);
    assert.equal(state.round.hint, index === 0 ? 2 : unseen ? 1 : 0);
    assert.equal(new Set(state.round.tray).size, 3);
    solve(state);
    assert.equal(state.done, index + 1);
  }
  assert.deepEqual(new Set(Object.keys(state.book)), new Set(Object.keys(words)));
  assert.ok(Object.values(state.book).every(item => item.solo > 0));
  assert.deepEqual(restore(JSON.stringify(state)), state);
  for (const id of Object.keys(words)) {
    assert.equal(practice(state, id, () => 0.5).to, id);
    solve(state);
  }
});

test('locked levels, invalid swaps, duplicate submissions and replays cannot skip ahead', () => {
  const state = restore(null);
  for (const index of [-1, 0.5, 1, puzzles.length]) chooseLevel(state, index);
  tryMove(state, 2, 'め');
  tryMove(state, 1, 'ぬ');
  assert.deepEqual(state, restore(null));
  solve(state);
  tryMove(state, 1, 'め');
  assert.equal(state.turns, 1);
  chooseLevel(state, 0);
  solve(state);
  assert.equal(state.done, 1);
});

test('mistakes reveal the spelling, then the swap, and keep corrections separate from recall', () => {
  let state = restore(null);
  solve(state);
  chooseLevel(state, 1);
  solve(state);
  chooseLevel(state, 2);
  assert.equal(tryMove(state, 0, 'あ'), 'あめ');
  assert.equal(state.round.hint, 1);
  state = restore(JSON.stringify(state));
  assert.equal(state.round.errors, 1);
  tryMove(state, 0, 'あ');
  assert.equal(state.round.hint, 2);
  solve(state);
  const umbrella = state.book.かさ;
  assert.deepEqual([umbrella.misses, umbrella.guided, umbrella.solo, umbrella.review], [2, 1, 0, true]);
  practice(state, 'かさ', () => 0);
  solve(state);
  assert.equal(umbrella.solo, 1);
  assert.equal(umbrella.review, false);
});

test('practice uses discovered words, provides five distinct choices and leaves levels locked', () => {
  const state = restore(null);
  assert.equal(practice(state, 'いぬ'), undefined);
  for (const value of [0, 0.5, 0.999]) {
    const previous = state.round.to;
    const round = practice(state, null, () => value);
    assert.notEqual(round.to, previous);
    assert.equal(new Set(round.tray).size, 5);
    solve(state);
  }
  assert.deepEqual(Object.keys(state.book), ['かさ', 'かめ']);
  assert.equal(state.done, 0);
});

test('invalid saves cannot inject new words, change the tray or skip an unsolved level', () => {
  assert.deepEqual(restore('{'), restore(null));
  const state = restore(JSON.stringify({
    index: 99, done: 1, book: { unknown: {} },
    round: { ...puzzles[1], solved: true, tray: 'や', errors: -1 }
  }));
  assert.equal(state.index, 1);
  assert.equal(state.book.unknown, undefined);
  assert.equal(state.round.errors, 0);
  solve(state);
});

test('the spring secret accepts both paths and persists discoveries without scoring story or recall', () => {
  const state = restore(null);
  assert.equal(springPath(state), undefined);
  for (let i=0;i<perSeason;i++) {
    chooseLevel(state, i);
    solve(state);
  }
  const book = structuredClone(state.book);
  assert.equal(springPath(state).suggest,'かめ');
  tryMove(state,1,'め');
  assert.equal(state.round.from,'かめ');
  assert.equal(state.round.solved,false);
  tryMove(state,0,'あ');
  assert.equal(state.round.solved,true);
  assert.equal(springPath(state).suggest,'あさ');
  tryMove(state,0,'あ');
  assert.equal(state.round.from,'あさ');
  tryMove(state,1,'め');
  assert.deepEqual(restore(JSON.stringify(state)).paths,['あさ','かめ']);
  assert.equal(state.done,perSeason);
  assert.deepEqual(book,state.book);
});

test('leaving a first encounter for a replay preserves the lesson', () => {
  const state = restore(null);
  solve(state);
  chooseLevel(state,1);
  chooseLevel(state,0);
  assert.equal(chooseLevel(state,1).hint,1);
});
