// Pure logic for the teleprompter: no DOM, tested with node --test.

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
export const DEFAULT_SPEED = 3; // 1x

export function changeSpeed(index, delta) {
  return Math.min(SPEEDS.length - 1, Math.max(0, index + delta));
}

const KEYS = {
  Enter: 'toggle',
  ArrowRight: 'faster',
  ArrowLeft: 'slower',
  ArrowDown: 'next',
  ArrowUp: 'prev',
};

export function actionForKey(key) {
  return KEYS[key] ?? null;
}

const valid = (p, counts) =>
  p && Number.isInteger(p.s) && Number.isInteger(p.a) &&
  p.s >= 1 && p.s <= counts.length && p.a >= 1 && p.a <= counts[p.s - 1];

export function nextPosition({ s, a }, counts) {
  if (a < counts[s - 1]) return { s, a: a + 1 };
  if (s < counts.length) return { s: s + 1, a: 1 };
  return null;
}

export function prevPosition({ s, a }, counts) {
  if (a > 1) return { s, a: a - 1 };
  if (s > 1) return { s: s - 1, a: counts[s - 2] };
  return null;
}

const POS_KEY = 'quran.pos';

export function loadPosition(storage, counts) {
  try {
    const p = JSON.parse(storage.getItem(POS_KEY));
    if (valid(p, counts)) return { s: p.s, a: p.a };
  } catch {}
  return { s: 1, a: 1 };
}

export function savePosition(storage, { s, a }) {
  try { storage.setItem(POS_KEY, JSON.stringify({ s, a })); } catch {}
}

export function findPage(meta, p) {
  const e = meta.pages.find((x) => x.p === p);
  return e ? { s: e.s, a: e.a } : null;
}

export function findJuz(meta, j) {
  const e = meta.juz.find((x) => x.j === j);
  return e ? { s: e.s, a: e.a } : null;
}
