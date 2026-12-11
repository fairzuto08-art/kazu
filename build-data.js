/* Membuat data statis agar website tampil INSTAN:
   data/index.json, data/<slug>.json, posters/<id>.jpg
   Jalankan:  node build-data.js        (Node 18+)   — atau lewat GitHub Actions (otomatis)
   Opsional:  OMDB_KEY=xxxx node build-data.js   -> menambah rating IMDb (series + per episode)
   Foto sendiri: taruh  posters/<slug>.jpg  (slug = judul huruf kecil dipisah '-') lalu jalankan ulang. */
const fs = require('fs');
global.window = {}; require('./anime-data.js');
const AF = require('./anime-fetch.js');
const LIST = window.WATCHED_ANIME.map(s => s.trim()).filter(Boolean);
const FAVS = new Set(window.FAV_ANIME || []);
const KEY = process.env.OMDB_KEY || '';
fs.mkdirSync('data', { recursive: true }); fs.mkdirSync('posters', { recursive: true });
let idx = {}; try { idx = JSON.parse(fs.readFileSync('data/index.json', 'utf8')); } catch (e) {}

async function dl(url, file) {
  if (fs.existsSync(file)) return true; if (!url) return false;
  try { const r = await fetch(url); if (!r.ok) return false; fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return true; } catch (e) { return false; }
}
async function build(t) {
  const f = `data/${AF.slug(t)}.json`; let e = null;
  try { e = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (err) {}
  let status = 'skip';
  if (!e || !e.done || (KEY && !e.imdbDone)) {
    e = await AF.fetchEntry(t); if (!e) return 'tidak ditemukan';
    for (const s of e.seasons) {
      await AF.enrichSeason(s, { omdb: KEY });
      if (await dl(s.img, `posters/${s.id}.jpg`)) { s.imgRemote = s.img; s.img = `posters/${s.id}.jpg`; }
      if (FAVS.has(t) && s.id === e.main && await dl(s.big, `posters/${s.id}-big.jpg`)) s.big = `posters/${s.id}-big.jpg`;
    }
    e.done = true; e.imdbDone = !!KEY; status = 'ok';
  }
  const mine = `posters/${AF.slug(t)}.jpg`; // foto buatan sendiri menimpa poster otomatis
  if (fs.existsSync(mine)) e.seasons.forEach(s => { if (s.id === e.main) { s.img = mine; s.big = mine; } });
  fs.writeFileSync(f, JSON.stringify(e)); idx[t] = AF.toIdx(e, FAVS.has(t));
  return status;
}
(async () => {
  let i = 0, done = 0; const fails = [];
  const worker = async () => {
    while (i < LIST.length) {
      const t = LIST[i++];
      try { const r = await build(t); console.log(`[${++done}/${LIST.length}] ${r}: ${t}`); if (r !== 'ok' && r !== 'skip') fails.push(t); }
      catch (err) { console.log(`[${++done}/${LIST.length}] GAGAL: ${t} (${err.message})`); fails.push(t); }
      if (done % 10 === 0) fs.writeFileSync('data/index.json', JSON.stringify(idx));
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  fs.writeFileSync('data/index.json', JSON.stringify(idx));
  console.log(`\nSelesai. Tersimpan ${Object.keys(idx).length}/${LIST.length}. Gagal: ${fails.length}`);
  if (fails.length) console.log('Jalankan ulang untuk mencoba lagi:\n- ' + fails.join('\n- '));
})();
