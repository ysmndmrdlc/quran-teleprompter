import { SPEEDS, DEFAULT_SPEED, changeSpeed, actionForKey, nextPosition, prevPosition,
  loadPosition, savePosition, findPage, findJuz } from './lib/core.mjs';

const $ = (s) => document.querySelector(s);
const HINT = 'Tık: başlat / durdur · ←→ hız · ↑↓ ayet';
const BASE_PX_PER_SEC = 10;   // 1x: about one line every 9 s for a beginner
const LINE = 0.30;            // reading line, fraction of viewport height
const BASMALA = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ"; // 1:1 without its verse number

let meta, counts;
const surahFile = (n) => `data/s/${String(n).padStart(3, '0')}.json`;
const surahCache = new Map();
function loadSurah(n) {
  if (!surahCache.has(n)) {
    surahCache.set(n, fetch(surahFile(n)).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).catch((e) => { surahCache.delete(n); throw e; }));
  }
  return surahCache.get(n);
}

/* ---------- screens & navigation ---------- */
let current = 'home';
function show(id) {
  if (current === 'reader' && id !== 'reader') leaveReader();
  document.querySelectorAll('.screen').forEach((el) => { el.hidden = el.id !== id; });
  current = id;
  if (id === 'reader') enterReader();
  else {
    if (id === 'home') updateResumeLabel();
    $(`#${id}`).querySelector('button, input')?.focus();
  }
}
function nav(id) { history.pushState({ id }, ''); show(id); }
addEventListener('popstate', (e) => show(e.state?.id ?? 'home'));

document.addEventListener('focusin', (e) => e.target.scrollIntoView?.({ block: 'nearest' }));

function openReaderAt(pos) {
  savePosition(localStorage, pos);
  R.start = pos;
  nav('reader');
}

/* ---------- menus ---------- */
function buildMenus() {
  const sl = $('#surahs .list');
  for (const s of meta.surahs) {
    const b = document.createElement('button');
    b.innerHTML = `<span class="num"></span> <span class="lat"></span><span class="ar"></span>`;
    b.querySelector('.num').textContent = s.n + '.';
    b.querySelector('.lat').textContent = s.name;
    b.querySelector('.ar').textContent = s.ar;
    b.onclick = () => openReaderAt({ s: s.n, a: 1 });
    sl.append(b);
  }
  const jl = $('#juzs .list');
  for (const j of meta.juz) {
    const b = document.createElement('button');
    b.textContent = j.j;
    b.onclick = () => openReaderAt(findJuz(meta, j.j));
    jl.append(b);
  }
  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => nav(b.dataset.go); });
  $('#resume').onclick = () => openReaderAt(loadPosition(localStorage, counts));
  $('#page-go').onclick = () => openReaderAt(findPage(meta, pageNo));
}

// Page picker driven by arrows only: ↑↓ ±1, →← ±10, Enter opens.
let pageNo = 1;
function setPage(n) {
  pageNo = Math.min(604, Math.max(1, n));
  $('#page-go').textContent = `Sayfa ${pageNo} — aç`;
}
const PAGE_STEP = { ArrowUp: 1, ArrowDown: -1, ArrowRight: 10, ArrowLeft: -10 };

function updateResumeLabel() {
  if (!meta) return;
  const p = loadPosition(localStorage, counts);
  $('#resume').textContent = `Devam et — ${meta.surahs[p.s - 1].name} ${p.s}:${p.a}`;
}

/* ---------- reader ---------- */
const R = {
  start: null, loaded: [], els: [], offset: 0, playing: false,
  speed: DEFAULT_SPEED, cur: null, raf: 0, lastT: 0, lastSave: 0, loading: -1, retryAt: 0,
  gen: 0, failed: false,
};
const track = () => $('#track');
const lineY = () => $('#viewport').clientHeight * LINE;

async function appendSurah(n) {
  const gen = R.gen;
  const verses = await loadSurah(n);
  if (gen !== R.gen) return false; // reader was reset meanwhile
  const sec = document.createElement('section');
  const head = document.createElement('div');
  head.className = 'surah-head';
  head.innerHTML = '<div class="ar"></div><div class="lat"></div>';
  head.querySelector('.ar').textContent = 'سُورَةُ ' + meta.surahs[n - 1].ar;
  head.querySelector('.lat').textContent = `${n}. ${meta.surahs[n - 1].name}`;
  sec.append(head);
  if (n !== 1 && n !== 9) {
    const b = document.createElement('p');
    b.className = 'basmala';
    b.textContent = BASMALA;
    sec.append(b);
  }
  for (const [a, t] of verses) {
    const p = document.createElement('p');
    p.className = 'ayah';
    p.dataset.s = n;
    p.dataset.a = a;
    p.textContent = t;
    sec.append(p);
    R.els.push(p);
  }
  track().append(sec);
  R.loaded.push(n);
  return true;
}

async function resetAt(pos) {
  const gen = ++R.gen;
  R.start = pos; // curPos() falls back to the target while loading
  R.failed = false;
  track().replaceChildren();
  R.loaded = [];
  R.els = [];
  R.cur = null;
  try {
    if (!(await appendSurah(pos.s))) return; // superseded by a newer reset
  } catch {
    if (gen !== R.gen) return;
    R.failed = true;
    R.playing = false;
    $('#hint').textContent = 'Yüklenemedi — tekrar denemek için tık';
    $('#hint').hidden = false;
    return;
  }
  $('#hint').textContent = HINT;
  scrollToAyah(pos);
  warmCache();
}

function elFor({ s, a }) {
  return R.els.find((e) => +e.dataset.s === s && +e.dataset.a === a);
}

function scrollToAyah(pos) {
  const el = elFor(pos);
  if (!el) return false;
  R.offset = Math.max(0, el.offsetTop - lineY() + 4);
  render();
  return true;
}

async function goTo(pos) {
  if (!pos) return;
  if (!scrollToAyah(pos)) await resetAt(pos);
}

function maxOffset() {
  const last = R.els[R.els.length - 1];
  return last ? last.offsetTop + last.offsetHeight - lineY() : 0;
}

function currentIndex() {
  const y = R.offset + lineY();
  let lo = 0, hi = R.els.length - 1, ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (R.els[mid].offsetTop <= y) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

function render() {
  track().style.transform = `translate3d(0, ${-R.offset}px, 0)`;
  const el = R.els[currentIndex()];
  if (el && el !== R.cur) {
    R.cur?.classList.remove('current');
    el.classList.add('current');
    R.cur = el;
    const s = +el.dataset.s;
    $('#where').textContent = `${meta.surahs[s - 1].name} · ${s}:${el.dataset.a}`;
  }
  $('#speed').textContent = `${R.playing ? '▶' : '❚❚'} ${SPEEDS[R.speed]}x`;
}

function curPos() {
  return R.cur ? { s: +R.cur.dataset.s, a: +R.cur.dataset.a } : R.start;
}

async function ensureAhead(t) {
  if (R.loading === R.gen || t < R.retryAt || !R.loaded.length) return;
  const lastS = R.loaded[R.loaded.length - 1];
  if (lastS >= 114) return;
  if (R.offset + $('#viewport').clientHeight * 3 < track().scrollHeight) return;
  const gen = (R.loading = R.gen);
  try { await appendSurah(lastS + 1); } catch { R.retryAt = performance.now() + 5000; }
  if (R.loading === gen) R.loading = -1;
}

const atEnd = () => R.loaded[R.loaded.length - 1] === 114 && R.offset >= maxOffset();

function frame(t) {
  const dt = Math.min((t - R.lastT) / 1000, 0.1);
  R.lastT = t;
  if (R.playing && R.els.length) {
    // Never scroll past loaded text: waits at the end until the next surah arrives.
    R.offset = Math.min(R.offset + BASE_PX_PER_SEC * SPEEDS[R.speed] * dt, maxOffset());
    if (atEnd()) R.playing = false;
  }
  render();
  ensureAhead(t);
  if (t - R.lastSave > 3000) { R.lastSave = t; savePosition(localStorage, curPos()); }
  R.raf = requestAnimationFrame(frame);
}

function enterReader() {
  R.playing = false;
  $('#hint').textContent = HINT;
  $('#hint').hidden = false;
  const pos = R.start ?? loadPosition(localStorage, counts);
  R.start = pos;
  resetAt(pos);
  R.lastT = performance.now();
  R.raf = requestAnimationFrame(frame);
}

function leaveReader() {
  cancelAnimationFrame(R.raf);
  R.playing = false;
  savePosition(localStorage, curPos());
  R.start = null;
}

let toastTimer;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1200);
}

function readerAction(action) {
  switch (action) {
    case 'toggle':
      if (R.failed) { resetAt(R.start); return; }
      if (atEnd()) { toast('Hatim tamam — Sadakallahül azim'); return; }
      R.playing = !R.playing;
      $('#hint').hidden = true;
      toast(R.playing ? '▶ Başladı' : '❚❚ Durdu');
      break;
    case 'faster':
    case 'slower':
      R.speed = changeSpeed(R.speed, action === 'faster' ? 1 : -1);
      toast(`Hız ${SPEEDS[R.speed]}x`);
      break;
    case 'next':
    case 'prev': {
      const p = curPos();
      goTo(action === 'next' ? nextPosition(p, counts) : prevPosition(p, counts));
      break;
    }
  }
  render();
}

// Ask the service worker to cache all surahs, once a surah is already on screen.
let warmed = false;
function warmCache() {
  if (warmed) return;
  warmed = true;
  navigator.serviceWorker?.ready.then((r) => r.active?.postMessage('warm')).catch(() => {});
}

document.addEventListener('keydown', (e) => {
  if (current === 'page' && e.key in PAGE_STEP) {
    e.preventDefault();
    setPage(pageNo + PAGE_STEP[e.key]);
    return;
  }
  if (current === 'reader') {
    const action = actionForKey(e.key);
    if (action) { e.preventDefault(); readerAction(action); return; }
  }
  // Desktop / simulator convenience; the glasses use their own Back button.
  if ((e.key === 'Escape' || e.key === 'Backspace') && current !== 'home') {
    e.preventDefault();
    history.back();
  }
});

addEventListener('pagehide', () => { if (current === 'reader') savePosition(localStorage, curPos()); });

/* ---------- start ---------- */
(async () => {
  try {
    meta = await (await fetch('data/meta.json')).json();
  } catch {
    document.body.textContent = 'Veri yüklenemedi. İnternet bağlantısını kontrol edin.';
    return;
  }
  counts = meta.surahs.map((s) => s.count);
  buildMenus();
  history.replaceState({ id: 'home' }, '');
  show('home');
  navigator.serviceWorker?.register('sw.js').catch(() => {});
})();
