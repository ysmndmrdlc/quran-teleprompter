import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dir = new URL('../site/data/', import.meta.url);
const meta = JSON.parse(readFileSync(new URL('meta.json', dir)));
const surah = (n) => JSON.parse(readFileSync(new URL(`s/${String(n).padStart(3, '0')}.json`, dir)));

test('114 surahs with 6236 verses in total', () => {
  assert.equal(meta.surahs.length, 114);
  let total = 0;
  for (const s of meta.surahs) {
    const v = surah(s.n);
    assert.equal(v.length, s.count, `surah ${s.n}`);
    v.forEach(([a], i) => assert.equal(a, i + 1));
    total += v.length;
  }
  assert.equal(total, 6236);
});

test('30 juz, 604 pages, known boundaries', () => {
  assert.equal(meta.juz.length, 30);
  assert.deepEqual(meta.juz[0], { j: 1, s: 1, a: 1 });
  assert.deepEqual(meta.juz[1], { j: 2, s: 2, a: 142 });
  assert.deepEqual(meta.juz[29], { j: 30, s: 78, a: 1 });
  assert.equal(meta.pages.length, 604);
  assert.deepEqual(meta.pages[0], { p: 1, s: 1, a: 1 });
  assert.deepEqual(meta.pages[1], { p: 2, s: 2, a: 1 });
});

// 20:1 (طه) is written without marks in the KFGQPC mushaf itself.
const UNMARKED = new Set(['20:1']);

test('every verse carries harakat', () => {
  for (const s of meta.surahs)
    for (const [a, t] of surah(s.n))
      if (!UNMARKED.has(`${s.n}:${a}`))
        assert.match(t, /[\u064B-\u0655\u06E1]/, `${s.n}:${a}`);
});
