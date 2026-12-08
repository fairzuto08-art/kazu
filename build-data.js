/* Jalankan SEKALI di komputermu:  node build-data.js   (butuh Node 18+)
   Hasil: anime-db.json -> upload ke GitHub bersama file lain. Aman dihentikan & dijalankan lagi (melanjutkan). */
const fs = require('fs');
global.window = {}; require('./anime-data.js');
const LIST = window.WATCHED_ANIME.map(s => s.trim()).filter(Boolean);
const { fetchEntry, enrichSeason } = require('./anime-fetch.js');
let db = {}; try { db = JSON.parse(fs.readFileSync('anime-db.json', 'utf8')); } catch (e) {}
const save = () => fs.writeFileSync('anime-db.json', JSON.stringify(db));
(async () => {
  let n = 0, fail = [];
  for (const t of LIST) {
    n++; if (db[t] && db[t].done) continue;
    try {
      const e = await fetchEntry(t);
      if (!e) { console.log(`[${n}/${LIST.length}] TIDAK DITEMUKAN: ${t}`); fail.push(t); continue; }
      for (const s of e.seasons) await enrichSeason(s);
      e.done = true; db[t] = e;
      console.log(`[${n}/${LIST.length}] ${t} — ${e.seasons.length} season`);
    } catch (err) { console.log(`[${n}/${LIST.length}] GAGAL: ${t} (${err.message})`); fail.push(t); }
    if (n % 5 === 0) save();
  }
  save();
  console.log(`\nSelesai. Berhasil: ${Object.keys(db).length}/${LIST.length}. Gagal: ${fail.length}`);
  if (fail.length) console.log('Jalankan ulang untuk mencoba judul yang gagal:\n- ' + fail.join('\n- '));
})();
