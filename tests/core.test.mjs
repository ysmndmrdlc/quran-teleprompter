import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEEDS, DEFAULT_SPEED, changeSpeed, actionForKey, nextPosition, prevPosition,
  loadPosition, savePosition, findPage, findJuz } from '../site/lib/core.mjs';

const counts = [7, 286, 200]; // fake 3-surah mushaf: counts[s-1]
const memStore = (init = {}) => { const m = { ...init }; return {
  getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };

test('changeSpeed clamps to SPEEDS bounds', () => {
  let i = DEFAULT_SPEED;
  for (let k = 0; k < 50; k++) i = changeSpeed(i, +1);
  assert.equal(i, SPEEDS.length - 1);
  for (let k = 0; k < 50; k++) i = changeSpeed(i, -1);
  assert.equal(i, 0);
  assert.equal(SPEEDS[DEFAULT_SPEED], 1);
});

test('actionForKey maps Neural Band keys', () => {
  assert.equal(actionForKey('Enter'), 'toggle');
  assert.equal(actionForKey('ArrowRight'), 'faster');
  assert.equal(actionForKey('ArrowLeft'), 'slower');
  assert.equal(actionForKey('ArrowDown'), 'next');
  assert.equal(actionForKey('ArrowUp'), 'prev');
  assert.equal(actionForKey('a'), null);
});

test('nextPosition crosses surah end and stops at the last verse', () => {
  assert.deepEqual(nextPosition({ s: 1, a: 3 }, counts), { s: 1, a: 4 });
  assert.deepEqual(nextPosition({ s: 1, a: 7 }, counts), { s: 2, a: 1 });
  assert.equal(nextPosition({ s: 3, a: 200 }, counts), null);
});

test('prevPosition crosses surah start and stops at 1:1', () => {
  assert.deepEqual(prevPosition({ s: 2, a: 1 }, counts), { s: 1, a: 7 });
  assert.equal(prevPosition({ s: 1, a: 1 }, counts), null);
});

test('load/save position round-trips and falls back on bad data', () => {
  const st = memStore();
  assert.deepEqual(loadPosition(st, counts), { s: 1, a: 1 });
  savePosition(st, { s: 2, a: 255 });
  assert.deepEqual(loadPosition(st, counts), { s: 2, a: 255 });
  for (const bad of ['{', '{"s":9,"a":1}', '{"s":1,"a":8}', '{"s":"x"}', 'null'])
    assert.deepEqual(loadPosition(memStore({ 'quran.pos': bad }), counts), { s: 1, a: 1 }, bad);
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.deepEqual(loadPosition(throwing, counts), { s: 1, a: 1 });
  assert.doesNotThrow(() => savePosition(throwing, { s: 1, a: 1 }));
});

test('findPage / findJuz handle boundaries', () => {
  const meta = { pages: [{ p: 1, s: 1, a: 1 }, { p: 2, s: 2, a: 1 }], juz: [{ j: 1, s: 1, a: 1 }] };
  assert.deepEqual(findPage(meta, 1), { s: 1, a: 1 });
  assert.deepEqual(findPage(meta, 2), { s: 2, a: 1 });
  assert.equal(findPage(meta, 0), null);
  assert.equal(findPage(meta, 3), null);
  assert.equal(findPage(meta, NaN), null);
  assert.deepEqual(findJuz(meta, 1), { s: 1, a: 1 });
  assert.equal(findJuz(meta, 31), null);
});
