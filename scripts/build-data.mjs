// One-time build: fetches KFGQPC Hafs text (Quran.com API v4) and writes site/data/.
// Text is stored unchanged. Run: node scripts/build-data.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const API = 'https://api.quran.com/api/v4';
const out = new URL('../site/data/', import.meta.url);
mkdirSync(new URL('s/', out), { recursive: true });

async function get(path) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(API + path);
    if (r.ok) return r.json();
    await new Promise((ok) => setTimeout(ok, 1000 * (i + 1)));
  }
  throw new Error('failed: ' + path);
}

const { chapters } = await get('/chapters?language=tr');
const meta = { surahs: [], juz: [], pages: [] };
for (const c of chapters) {
  meta.surahs.push({ n: c.id, name: c.name_simple, ar: c.name_arabic, count: c.verses_count });
  const verses = [];
  for (let page = 1; ; page++) {
    const r = await get(`/verses/by_chapter/${c.id}?fields=text_qpc_hafs&per_page=50&page=${page}`);
    verses.push(...r.verses);
    if (!r.pagination.next_page) break;
  }
  const rows = [];
  for (const v of verses) {
    const [s, a] = v.verse_key.split(':').map(Number);
    rows.push([a, v.text_qpc_hafs]);
    if (!meta.juz.some((x) => x.j === v.juz_number)) meta.juz.push({ j: v.juz_number, s, a });
    if (!meta.pages.some((x) => x.p === v.page_number)) meta.pages.push({ p: v.page_number, s, a });
  }
  writeFileSync(new URL(`s/${String(c.id).padStart(3, '0')}.json`, out), JSON.stringify(rows));
  process.stdout.write(c.id + ' ');
}
writeFileSync(new URL('meta.json', out), JSON.stringify(meta));
console.log('\ndone');
