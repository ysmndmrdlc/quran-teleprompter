# Kur'an Teleprompter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Static Web App for Meta Ray-Ban Display that auto-scrolls the fully vowelled KFGQPC Hafs Quran text.
**Architecture:** No bundler. Static files in `site/`. Build-time Node script fetches Quran.com `text_qpc_hafs` once and writes per-surah JSON + `meta.json` (committed). Pure logic in ES modules tested with `node --test`; DOM wiring in `app.js`. Service worker caches for offline.
**Tech Stack:** HTML/CSS/vanilla JS (ES modules), Node 25 (`node --test`), Playwright for a 600×600 smoke check.
**Spec:** `docs/superpowers/specs/2026-12-06-quran-teleprompter-design.md`

## Global Constraints
- Startup payload < 300 KB, < 15 requests (Meta template budget). Surah JSON loaded lazily.
- `<meta name="mrbd-web-app-capable" content="yes">` and `<meta name="description">` in index.html.
- Black background (transparent on additive display); text light. Font: UthmanicHafs1Ver18.woff2.
- Input: keydown ArrowUp/Down/Left/Right, Enter only. Back = history.back (pushState, ≤5 entries).
- Text unchanged from source, with attribution (Quran.com / KFGQPC) in README and menu.
- UI language Turkish.

## Review Focus
1. End of a surah → reading continues into next surah (114 → stops). Test: `nextPosition`.
2. Saved position invalid/corrupt in localStorage → falls back to 1:1. Test: `loadPosition`.
3. Speed stays within bounds after many presses. Test: `changeSpeed`.
4. Page/juz lookup for boundary values (page 1, 604, 0, 605). Test: `findPage`.
5. Every verse carries harakat (no unvowelled source rows). Test: data integrity.

---

### Task 1: Data build + integrity
**Files:** Create `scripts/build-data.mjs`, `site/data/meta.json`, `site/data/s/001..114.json`, `tests/data.test.mjs`
**Produces:** `meta.json` = `{surahs:[{n,name,ar,count}], juz:[{j,s,a}], pages:[{p,s,a}]}`; `s/NNN.json` = `[[ayah, text], ...]`.
- [ ] Test: 114 surahs, 6236 verses total, 30 juz starting 1:1 … 78:1, 604 pages, page 1 → 1:1, every text matches /[ً-ْ]/.
- [ ] Script: `/api/v4/chapters` + `/verses/by_chapter/N?fields=text_qpc_hafs&per_page=50&page=k` (paginate). Run it, test passes, commit.

### Task 2: Pure logic (`site/lib/core.mjs`)
**Produces:** `SPEEDS` (multipliers), `changeSpeed(i, d) -> i` clamped; `actionForKey(key) -> 'toggle'|'faster'|'slower'|'next'|'prev'|null` (Enter, ArrowRight, ArrowLeft, ArrowDown, ArrowUp); `nextPosition({s,a}, counts) -> {s,a}|null`; `prevPosition`; `loadPosition(storage, counts) -> {s,a}` (fallback {1,1}); `savePosition(storage, pos)`; `findPage(meta, p) -> {s,a}|null`; `findJuz(meta, j)`.
- [ ] Tests in `tests/core.test.mjs` for each, including Review Focus 1–4. Implement. Commit.

### Task 3: App UI (`site/index.html`, `site/app.css`, `site/app.js`, `site/sw.js`)
- Screens: home (Devam et / Sure seç / Cüz seç / Sayfa seç), lists of focusable buttons, page number input, reader.
- Reader: rAF translateY scroll at base 18 px/s × speed; reading line at 35% height; current ayah tracked & saved every 3 s; next surah appended when near end; surah header + besmele (not for 9, not separate for 1).
- [ ] Playwright smoke at 600×600: open, Devam et → Enter, text scrolls; ArrowDown advances ayah; reload resumes. Commit.

### Task 4: README + deploy instructions (GitHub Pages, QR deep link). Commit.
