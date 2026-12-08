'use strict';
/* ===== Konfigurasi ===== */
const CFG = { OMDB_KEY: '' /* opsional: API key gratis omdbapi.com untuk rating IMDb */ };
const FAVS = ['Gotoubun no Hanayome', 'Yakusoku no Neverland', 'Komi-san wa, Comyushou desu', 'KonoSuba', 'Overlord',
  'Mushoku Tensei: Isekai Ittara Honki Dasu', 'Code Geass: Hangyaku no Lelouch', 'No Game No Life', 'Kaguya-sama wa Kokurasetai',
  'Takt Op. Destiny', 'One Punch Man', 'Boku dake ga Inai Machi', 'Chi: Chikyuu no Undou ni Tsuite', 'Steins;Gate'];
const GENRES = ['Action','Adventure','Avant Garde','Boys Love','Cars','Comedy','Cyberpunk','Demons','Drama','Ecchi','Fantasy','Game','Girls Love','Gourmet','Harem','Hentai','Historical','Horror','Isekai','Josei','Kids','Magic','Martial Arts','Mecha','Military','Music','Mystery','Parody','Police','Post-Apocalyptic','Psychological','Reverse Harem','Reverse Isekai','Romance','Samurai','School','Sci-Fi','Seinen','Shoujo','Shounen','Shounen-ai / Shoujo-ai','Slice of Life','Space','Sports','Super Power','Supernatural','Suspense','Thriller','Tragedy','Vampire','Yaoi / Yuri'];
const SORTED = (window.WATCHED_ANIME || []).map(s => s.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true }));
const LIST = SORTED;

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

/* ===== Data ===== */
let DB = {}; const miss = new Set(), busyT = new Set(); let netFail = false;
const mainOf = t => { const e = DB[t]; return e && (e.seasons.find(s => s.id === e.main) || e.seasons[0]); };
const sc = s => s && (s.score || (s.al ? s.al / 10 : null));
const fmt = n => n ? (+n).toFixed(1) : null;
let saveT; const saveCache = () => { clearTimeout(saveT); saveT = setTimeout(() => { const o = {}; for (const t in DB) if (!DB[t].full) o[t] = DB[t]; ls.set('kzL3', o); }, 700); };
async function loadLight(titles, hi) {
  const todo = [...new Set(titles)].filter(t => !DB[t] && !miss.has(t) && !busyT.has(t));
  for (let i = 0; i < todo.length; i += 8) {
    const chunk = todo.slice(i, i + 8).filter(t => !DB[t] && !busyT.has(t)); if (!chunk.length) continue;; chunk.forEach(t => busyT.add(t));
    try {
      const r = await AnimeFetch.fetchLight(chunk, { hi }); netFail = false;
      /* null = tidak ditemukan, undefined = belum sempat dicoba */
      chunk.forEach((t, j) => { if (r[j]) DB[t] = r[j]; else if (r[j] === null) miss.add(t); else netFail = true; });
      saveCache(); chunk.forEach(refresh);
    } catch (e) { netFail = true; chunk.forEach(refresh); }
    finally { chunk.forEach(t => busyT.delete(t)); }
    if (netFail) retryLater();
    updNote();
  }
}

/* Coba lagi otomatis setelah limit server selesai */
let retryT; function retryLater() {
  if (retryT) return;
  retryT = setTimeout(() => { retryT = null; netFail = false; loadLight(FAVS, true); render(); bg(); }, 65000);
}

/* ===== UI umum ===== */
const reveal = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } }), { threshold: .12 });
$$('.rv').forEach(el => reveal.observe(el));
$('#yr').textContent = new Date().getFullYear();
$('#sTotal').textContent = LIST.length; $('#sFav').textContent = FAVS.length;
addEventListener('scroll', () => {
  $('#progress').style.width = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100 + '%';
  let cur = ''; $$('main section').forEach(s => { if (scrollY >= s.offsetTop - 120) cur = s.id; });
  $$('#links a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
}, { passive: true });
$('#burger').onclick = () => { $('#burger').classList.toggle('open'); $('#links').classList.toggle('open'); };
$$('#links a').forEach(a => a.addEventListener('click', () => { $('#burger').classList.remove('open'); $('#links').classList.remove('open'); }));
(function () {
  const lines = ['Penonton anime sejati', 'Pemain catur di Chess.com', 'Pemburu manga dan cerita seru'], el = $('#typed');
  let l = 0, c = 0, del = false;
  (function tick() {
    const s = lines[l]; el.textContent = s.slice(0, c);
    if (!del && c === s.length) { del = true; return setTimeout(tick, 1800); }
    if (del && c === 0) { del = false; l = (l + 1) % lines.length; }
    c += del ? -1 : 1; setTimeout(tick, del ? 30 : 70);
  })();
})();
$('#marquee').innerHTML = [...FAVS, ...FAVS].map(t => `<span>${esc(t)}</span>`).join('');

/* ===== Favorit ===== */
const favGrid = $('#favGrid');
favGrid.innerHTML = FAVS.map((t, i) => `<article class="fav rv" data-t="${esc(t)}"><div class="poster sk"><span class="rank">#${i + 1}</span></div>
  <div class="fb"><h3>${esc(t)}</h3><p>Memuat data…</p></div></article>`).join('');
$$('.fav', favGrid).forEach(el => reveal.observe(el));
function fillFav(i) {
  const t = FAVS[i], el = $$('.fav', favGrid)[i], d = mainOf(t), p = $('.poster', el);
  $$('.sc', p).forEach(x => x.remove());
  if (!d) { if (miss.has(t) || netFail) { p.classList.remove('sk'); p.classList.add('fail'); $('p', el).textContent = 'Data belum termuat — klik untuk mencoba lagi.'; } return; }
  p.classList.remove('sk', 'fail'); p.style.backgroundImage = `url(${d.big || d.img})`;
  if (sc(d)) p.insertAdjacentHTML('beforeend', `<span class="sc">★ ${fmt(sc(d))}</span>`);
  $('h3', el).textContent = d.en || d.title; $('p', el).textContent = d.syn || '';
  const n = [0, 3, 8].indexOf(i); if (n >= 0) $$('#stack .pc')[n].style.backgroundImage = `url(${d.big || d.img})`;
}
favGrid.addEventListener('click', e => { const f = e.target.closest('.fav'); if (f) openAnime(f.dataset.t); });

/* ===== Daftar anime per huruf ===== */
const grid = $('#grid'), PAGE = 36;
const letterOf = t => { const c = t[0].toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
const byLetter = {}; LIST.forEach(t => (byLetter[letterOf(t)] || (byLetter[letterOf(t)] = [])).push(t));
const LETTERS = Object.keys(byLetter).sort((a, b) => a === '#' ? -1 : b === '#' ? 1 : a < b ? -1 : 1);
let q = '', genre = '', sort = 'az', limit = PAGE, letter = LETTERS.includes('A') ? 'A' : LETTERS[0], groups = 2;
$('#genre').insertAdjacentHTML('beforeend', GENRES.map(g => `<option>${g}</option>`).join(''));
const isFlat = () => q || genre || sort !== 'az';
const loadedN = () => LIST.filter(t => DB[t]).length;
const nz = s => s.toLowerCase().replace(/['’]/g, '');
function gMatch(d, g) {
  const terms = /-ai|yaoi/i.test(g) ? ['boys love', 'girls love'] : g.split('/').map(x => nz(x.trim()));
  return d.genres.some(n => terms.some(x => nz(n) === x || nz(n).includes(x)));
}
function filtered() {
  let r = LIST.filter(t => (!q || t.toLowerCase().includes(q)) && (!genre || (mainOf(t) && gMatch(mainOf(t), genre))));
  if (sort === 'score') r = r.slice().sort((a, b) => (sc(mainOf(b)) || 0) - (sc(mainOf(a)) || 0));
  if (sort === 'year') r = r.slice().sort((a, b) => +(mainOf(b)?.year || 0) - +(mainOf(a)?.year || 0));
  return r;
}
function fillCard(el) {
  const t = el.dataset.t, d = mainOf(t), p = $('.poster', el);
  if (!d) { if (miss.has(t) || netFail) { p.classList.remove('sk'); p.classList.add('fail'); p.textContent = t[0]; } return; }
  p.classList.remove('sk', 'fail'); p.textContent = ''; p.style.backgroundImage = `url(${d.img})`;
  if (sc(d) && !$('.sc', p)) p.insertAdjacentHTML('beforeend', `<span class="sc">★ ${fmt(sc(d))}</span>`);
}
const refresh = t => {
  $$('.card', grid).forEach(c => { if (c.dataset.t === t) fillCard(c); });
  const f = FAVS.indexOf(t); if (f >= 0) fillFav(f);
};
const cardHTML = (t, i) => `<article class="card" data-t="${esc(t)}" style="animation-delay:${(i % 24) * 15}ms"><div class="poster sk"></div><h4>${esc(t)}</h4></article>`;
const head = l => `<div class="gh"><b>${l}</b><span>${byLetter[l].length} anime</span></div>`;
function updNote() {
  $('#note').textContent = `${isFlat() ? 'Hasil pencarian/filter' : letter === 'ALL' ? 'Semua huruf' : 'Huruf ' + letter} · data dimuat ${loadedN()}/${LIST.length}` + (netFail ? ' · server data sedang membatasi, dicoba lagi otomatis' : '');
}
let rT; const lazyRender = () => { if (isFlat() && (genre || sort !== 'az')) { clearTimeout(rT); rT = setTimeout(render, 500); } };
function render() {
  let html = '', more = false;
  if (isFlat()) { const f = filtered(); html = f.slice(0, limit).map(cardHTML).join('') || `<p class="dim">${(genre || sort !== 'az') && loadedN() < LIST.length ? 'Data sedang dimuat, tunggu sebentar…' : 'Tidak ada hasil.'}</p>`; more = f.length > limit; }
  else if (letter === 'ALL') { const ls_ = LETTERS.slice(0, groups); html = ls_.map(l => head(l) + byLetter[l].map(cardHTML).join('')).join(''); more = groups < LETTERS.length; }
  else html = head(letter) + byLetter[letter].map(cardHTML).join('');
  grid.innerHTML = html; $$('.card', grid).forEach(fillCard);
  $('#more').style.display = more ? 'block' : 'none';
  $('#more').textContent = isFlat() ? 'Muat lebih banyak' : 'Tampilkan huruf berikutnya';
  $('#letters').innerHTML = [['ALL', 'Semua', LIST.length], ...LETTERS.map(l => [l, l, byLetter[l].length])]
    .map(([k, n, c]) => `<button class="lt${!isFlat() && letter === k ? ' on' : ''}" data-l="${k}">${n}<small>${c}</small></button>`).join('');
  updNote();
  const vis = $$('.card', grid).map(c => c.dataset.t); if (vis.length) loadLight(vis, true);
}
$('#letters').onclick = e => {
  const b = e.target.closest('.lt'); if (!b) return;
  q = ''; genre = ''; sort = 'az'; $('#q').value = ''; $('#genre').value = ''; $('#sort').value = 'az';
  letter = b.dataset.l; groups = 2; limit = PAGE; render();
};
$('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); limit = PAGE; render(); };
$('#genre').onchange = e => { genre = e.target.value; limit = PAGE; render(); };
$('#sort').onchange = e => { sort = e.target.value; limit = PAGE; render(); };
$('#more').onclick = () => { isFlat() ? limit += PAGE : groups++; render(); };
$('#loadAll').onclick = () => { miss.clear(); netFail = false; bg(); render(); };
grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openAnime(c.dataset.t); });
const _lt = loadLight; // pantau agar filter genre/urutan ikut diperbarui saat data masuk
loadLight = async function (t, h) { const n = loadedN(); await _lt(t, h); if (loadedN() !== n) lazyRender(); };
async function bg() { const order = [...(byLetter[letter] || []), ...LIST]; for (let i = 0; i < order.length; i += 8) { if (netFail) return; await loadLight(order.slice(i, i + 8)); } }

/* ===== Detail ===== */
const modal = $('#modal'), mbody = $('#mbody'); let st = null;
const closeM = () => { modal.classList.remove('open'); document.body.style.overflow = ''; st = null; };
$('#close').onclick = closeM; modal.onclick = e => { if (e.target === modal) closeM(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });

async function openAnime(title) {
  modal.classList.add('open'); document.body.style.overflow = 'hidden'; st = { title, e: DB[title] || null, cur: 0 };
  if (st.e) { st.cur = Math.max(0, st.e.seasons.findIndex(s => s.id === st.e.main)); show(); }
  else mbody.innerHTML = `<div class="top"><div class="poster sk"></div><div><h2>${esc(title)}</h2><div class="sk-line"></div><div class="sk-line"></div><div class="sk-line"></div></div></div>`;
  if (st.e && st.e.full && !st.e.partial) return;
  try {
    const full = await AnimeFetch.fetchEntry(title, { hi: true });
    if (!st || st.title !== title) return;
    if (!full) throw 0;
    const prevId = st.e && st.e.seasons[st.cur] && st.e.seasons[st.cur].id;
    DB[title] = full; st.e = full; const k = full.seasons.findIndex(s => s.id === prevId); st.cur = k >= 0 ? k : Math.max(0, full.seasons.findIndex(s => s.id === full.main));
    show(); const f = FAVS.indexOf(title); if (f >= 0) fillFav(f);
  } catch (e) {
    if (!st || st.title !== title) return;
    if (!st.e) { mbody.innerHTML = `<h2>${esc(title)}</h2><div class="err"><p class="dim">Data belum bisa dimuat (koneksi gagal atau judul tidak ditemukan).</p><button class="btn primary" id="retry">Coba lagi</button></div>`; $('#retry').onclick = () => openAnime(title); }
    else { const c = $('#chars'); if (c) c.innerHTML = '<p class="dim">Gagal memuat karakter & season. <a href="#" id="retry" style="color:var(--a)">Coba lagi</a></p>'; const r = $('#retry'); if (r) r.onclick = ev => { ev.preventDefault(); openAnime(title); }; }
  }
}
function epsHTML(s) {
  if (!s.epDone) return '<p class="dim">Memuat judul & rating episode…</p>';
  const L = s.ep || []; if (!L.length) return '<p class="dim">Daftar episode belum tersedia untuk judul ini.</p>';
  const rated = L.some(e => e.r);
  const bars = rated ? `<div class="eps">${L.map(e => `<i class="${e.r ? '' : 'na'}" style="height:${e.r ? e.r * 10 : 4}%" title="Ep ${e.n}: ${e.r ?? 'belum ada rating'}"></i>`).join('')}</div>`
    : '<p class="dim">Rating per episode belum tersedia di sumber data untuk judul ini. Judul episode tetap ditampilkan.</p>';
  return bars + `<div class="eplist">${L.map(e => `<div><b>${e.n}</b><span>${esc(e.t || '—')}</span><em>${e.r ? '★ ' + (+e.r).toFixed(1) : '—'}</em></div>`).join('')}</div>`;
}
const epAvg = s => { const r = (s.ep || []).filter(e => e.r); return r.length ? `(rata-rata ${(r.reduce((a, e) => a + e.r, 0) / r.length).toFixed(2)} / 10)` : ''; };
function show() {
  const { e, cur } = st, s = e.seasons[cur];
  const tabs = e.seasons.length > 1 ? `<div class="tabs">${e.seasons.map((x, i) => `<button class="tab${i === cur ? ' on' : ''}" data-i="${i}" title="${esc(x.en || x.title)}">Season ${i + 1} · ${x.year || '?'}</button>`).join('')}</div>` : '';
  mbody.innerHTML = `<div class="top"><div class="poster" style="background-image:url(${s.big || s.img})"></div><div>
    <h2>${esc(s.title)}</h2><p class="en">${esc(s.en || '')}</p>${tabs}
    <div class="rt"><div><b id="mal">${s.score ? '★ ' + s.score : '—'}</b><small>MyAnimeList${s.by ? ' · ' + s.by.toLocaleString('id') + ' voter' : ''}</small></div>
      <div><b>${s.al ? '★ ' + fmt(s.al / 10) : '—'}</b><small>AniList</small></div>
      <div><b id="imdb">${CFG.OMDB_KEY ? '…' : '—'}</b><small>IMDb${CFG.OMDB_KEY ? '' : ' (isi OMDB_KEY)'}</small></div></div>
    <div class="meta"><div><small>Tipe</small>${esc(s.type || '-')}</div><div><small>Total episode</small>${s.eps ?? '?'}</div><div><small>Rilis</small>${esc(s.aired || '-')}</div>
      <div><small>Status</small>${esc(s.status || '-')}</div><div><small>Durasi</small>${esc(s.dur || '-')}</div>
      <div><small>Studio</small>${esc(s.studios.join(', ') || '-')}</div><div><small>Author / karya asli</small>${e.full ? esc(s.author || '-') : 'memuat…'}</div></div>
    <div class="chips">${s.genres.map(g => `<span>${esc(g)}</span>`).join('')}</div></div></div>
    <div class="sec2"><h3>Sinopsis</h3><p class="syn">${esc(s.syn || 'Sinopsis belum tersedia.')}</p>
    <h3>Judul & rating per episode <small class="dim" id="epavg">${epAvg(s)}</small></h3><div id="epbox">${epsHTML(s)}</div>
    <h3>Karakter utama</h3><div class="chars" id="chars">${!e.full ? '<p class="dim">Memuat karakter & season…</p>' : s.chars.map(c => `<div class="ch"><img src="${esc(c.img)}" alt="" loading="lazy"><div><b>${esc(c.name)}</b><small>Main</small><p>${esc(c.about || 'Deskripsi belum tersedia.')}</p></div></div>`).join('') || '<p class="dim">Data karakter belum tersedia.</p>'}</div></div>`;
  $$('.tab', mbody).forEach(b => b.onclick = () => { st.cur = +b.dataset.i; show(); modal.firstElementChild.scrollTo({ top: 0 }); });
  const alive = () => st && st.e === e && e.seasons[st.cur] === s;
  AnimeFetch.enrichScore(s, { hi: true }).then(() => { if (alive() && s.score) { $('#mal').textContent = '★ ' + s.score; } });
  AnimeFetch.enrichEpisodes(s, { hi: true }).then(() => { if (alive()) { $('#epbox').innerHTML = epsHTML(s); $('#epavg').textContent = epAvg(s); } });
  if (CFG.OMDB_KEY) fetch(`https://www.omdbapi.com/?apikey=${CFG.OMDB_KEY}&t=${encodeURIComponent(s.en || s.title)}`).then(r => r.json())
    .then(o => alive() && ($('#imdb').textContent = o.imdbRating && o.imdbRating !== 'N/A' ? '★ ' + o.imdbRating : '—')).catch(() => {});
}

/* ===== Mulai ===== */
fetch('anime-db.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(pre => {
  DB = { ...ls.get('kzL3', {}), ...(pre || {}) };
  FAVS.forEach((t, i) => fillFav(i));
  const favs = loadLight(FAVS, true); // favorit dimuat paling dulu
  render();
  favs.then(bg);
});
