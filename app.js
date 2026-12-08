'use strict';
/* ===== Konfigurasi ===== */
const CFG = { OMDB_KEY: '' /* opsional: API key gratis omdbapi.com untuk rating IMDb */ };
const FAVS = ['Gotoubun no Hanayome', 'Yakusoku no Neverland', 'Komi-san wa, Comyushou desu', 'KonoSuba', 'Overlord',
  'Mushoku Tensei: Isekai Ittara Honki Dasu', 'Code Geass: Hangyaku no Lelouch', 'No Game No Life', 'Kaguya-sama wa Kokurasetai',
  'Takt Op. Destiny', 'One Punch Man', 'Boku dake ga Inai Machi', 'Chi: Chikyuu no Undou ni Tsuite', 'Steins;Gate'];
const GENRES = ['Action','Adventure','Avant Garde','Boys Love','Cars','Comedy','Cyberpunk','Demons','Drama','Ecchi','Fantasy','Game','Girls Love','Gourmet','Harem','Hentai','Historical','Horror','Isekai','Josei','Kids','Magic','Martial Arts','Mecha','Military','Music','Mystery','Parody','Police','Post-Apocalyptic','Psychological','Reverse Harem','Reverse Isekai','Romance','Samurai','School','Sci-Fi','Seinen','Shoujo','Shounen','Shounen-ai / Shoujo-ai','Slice of Life','Space','Sports','Super Power','Supernatural','Suspense','Thriller','Tragedy','Vampire','Yaoi / Yuri'];
const LIST = (window.WATCHED_ANIME || []).map(s => s.trim()).filter(Boolean);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ===== Data: anime-db.json (hasil build-data.js) + cadangan live ===== */
let DB = {}; const live = {};
function getEntry(title, hi) {
  if (DB[title]) return Promise.resolve(DB[title]);
  if (live[title]) return live[title];
  if (!window.AnimeFetch) return Promise.resolve(null);
  return live[title] = AnimeFetch.fetchEntry(title, { hi }).then(e => { if (e) DB[title] = e; return e; }).catch(() => null).finally(() => delete live[title]);
}
const mainOf = t => { const e = DB[t]; return e && (e.seasons.find(s => s.id === e.main) || e.seasons[0]); };
const sc = s => s && (s.score || (s.al ? s.al / 10 : null));
const fmt = n => n ? (+n).toFixed(1) : null;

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
  p.classList.remove('sk'); $$('.sc', p).forEach(x => x.remove());
  if (!d) { p.classList.add('fail'); p.insertAdjacentText('beforeend', t[0]); $('p', el).textContent = 'Data belum termuat — klik untuk mencoba lagi.'; return; }
  p.style.backgroundImage = `url(${d.big || d.img})`;
  if (sc(d)) p.insertAdjacentHTML('beforeend', `<span class="sc">★ ${fmt(sc(d))}</span>`);
  $('h3', el).textContent = d.en || d.title; $('p', el).textContent = d.syn || '';
  const n = [0, 3, 8].indexOf(i); if (n >= 0) $$('#stack .pc')[n].style.backgroundImage = `url(${d.big || d.img})`;
}
favGrid.addEventListener('click', e => { const f = e.target.closest('.fav'); if (f) openAnime(f.dataset.t); });

/* ===== Daftar anime ===== */
const grid = $('#grid'), PAGE = 36; let q = '', genre = '', sort = 'az', limit = PAGE, loading = false;
$('#genre').insertAdjacentHTML('beforeend', GENRES.map(g => `<option>${g}</option>`).join(''));
const loaded = () => LIST.filter(t => DB[t]).length;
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
const lazy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; lazy.unobserve(e.target);
  getEntry(e.target.dataset.t).then(() => fillCard(e.target));
}), { rootMargin: '200px' });
function fillCard(el) {
  const t = el.dataset.t, d = mainOf(t), p = $('.poster', el); p.classList.remove('sk');
  if (!d) { p.classList.add('fail'); p.textContent = t[0]; return; }
  p.style.backgroundImage = `url(${d.img})`;
  if (sc(d) && !$('.sc', p)) p.insertAdjacentHTML('beforeend', `<span class="sc">★ ${fmt(sc(d))}</span>`);
}
function render() {
  const f = filtered(), part = f.slice(0, limit);
  grid.innerHTML = part.map((t, i) => `<article class="card" data-t="${esc(t)}" style="animation-delay:${(i % PAGE) * 15}ms"><div class="poster sk"></div><h4>${esc(t)}</h4></article>`).join('')
    || `<p class="dim">${(genre || sort !== 'az') && loaded() < LIST.length ? 'Data sedang dimuat, tunggu sebentar…' : 'Tidak ada hasil.'}</p>`;
  $$('.card', grid).forEach(c => DB[c.dataset.t] ? fillCard(c) : lazy.observe(c));
  $('#more').style.display = f.length > limit ? 'block' : 'none';
  $('#note').textContent = `${f.length} judul ditampilkan · data lengkap ${loaded()}/${LIST.length}`;
}
async function loadAll() {
  if (loading) return; loading = true; const b = $('#loadAll');
  for (const t of LIST) if (!DB[t]) { await getEntry(t); b.textContent = `Memuat ${loaded()}/${LIST.length}…`; if (loaded() % 10 === 0) render(); }
  loading = false; b.textContent = loaded() === LIST.length ? 'Data lengkap ✓' : 'Coba muat ulang'; render();
}
const needData = () => { if (loaded() < LIST.length) loadAll(); };
$('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); limit = PAGE; render(); };
$('#genre').onchange = e => { genre = e.target.value; limit = PAGE; if (genre) needData(); render(); };
$('#sort').onchange = e => { sort = e.target.value; limit = PAGE; if (sort !== 'az') needData(); render(); };
$('#loadAll').onclick = loadAll; $('#more').onclick = () => { limit += PAGE; render(); };
grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openAnime(c.dataset.t); });

/* ===== Detail ===== */
const modal = $('#modal'), mbody = $('#mbody'); let st = null;
const closeM = () => { modal.classList.remove('open'); document.body.style.overflow = ''; st = null; };
$('#close').onclick = closeM; modal.onclick = e => { if (e.target === modal) closeM(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });

async function openAnime(title) {
  modal.classList.add('open'); document.body.style.overflow = 'hidden'; st = { title, e: null, cur: 0 };
  mbody.innerHTML = `<div class="top"><div class="poster sk"></div><div><h2>${esc(title)}</h2><div class="sk-line"></div><div class="sk-line"></div><div class="sk-line"></div></div></div>`;
  const e = await getEntry(title, true);
  if (!st || st.title !== title) return;
  if (!e) { mbody.innerHTML = `<h2>${esc(title)}</h2><div class="err"><p class="dim">Data belum bisa dimuat (koneksi ke AniList gagal atau judul tidak ditemukan).</p><button class="btn primary" id="retry">Coba lagi</button></div>`; $('#retry').onclick = () => openAnime(title); return; }
  st.e = e; st.cur = Math.max(0, e.seasons.findIndex(s => s.id === e.main)); show();
  const f = FAVS.indexOf(title); if (f >= 0) fillFav(f);
}
function epsHTML(s) {
  const has = s.epScores && s.epScores.some(e => e.s);
  if (has) return s.epScores.map(e => `<i class="${e.s ? '' : 'na'}" style="height:${e.s ? e.s / 5 * 100 : 4}%" title="Ep ${e.n}${e.t ? ' — ' + esc(e.t) : ''}: ${e.s ?? 'belum ada rating'}"></i>`).join('');
  return s.enriched ? '<p class="dim" style="align-self:center">Rating per episode belum tersedia di MyAnimeList untuk judul ini.</p>' : '<p class="dim" style="align-self:center">Memuat rating…</p>';
}
function show() {
  const { e, cur } = st, s = e.seasons[cur], tok = s.id;
  const tabs = e.seasons.length > 1 ? `<div class="tabs">${e.seasons.map((x, i) => `<button class="tab${i === cur ? ' on' : ''}" data-i="${i}" title="${esc(x.en || x.title)}">Season ${i + 1} · ${x.year || '?'}</button>`).join('')}</div>` : '';
  const avg = s.epScores && s.epScores.filter(x => x.s).length ? ` (rata-rata ${(s.epScores.filter(x => x.s).reduce((a, x) => a + x.s, 0) / s.epScores.filter(x => x.s).length).toFixed(2)} / 5)` : '';
  mbody.innerHTML = `<div class="top"><div class="poster" style="background-image:url(${s.big || s.img})"></div><div>
    <h2>${esc(s.title)}</h2><p class="en">${esc(s.en || '')}</p>${tabs}
    <div class="rt"><div><b id="mal">${s.score ? '★ ' + s.score : '—'}</b><small>MyAnimeList${s.by ? ' · ' + s.by.toLocaleString('id') + ' voter' : ''}</small></div>
      <div><b>${s.al ? '★ ' + fmt(s.al / 10) : '—'}</b><small>AniList</small></div>
      <div><b id="imdb">${CFG.OMDB_KEY ? '…' : '—'}</b><small>IMDb${CFG.OMDB_KEY ? '' : ' (isi OMDB_KEY)'}</small></div></div>
    <div class="meta"><div><small>Tipe</small>${esc(s.type || '-')}</div><div><small>Total episode</small>${s.eps ?? '?'}</div><div><small>Rilis</small>${esc(s.aired || '-')}</div>
      <div><small>Status</small>${esc(s.status || '-')}</div><div><small>Durasi</small>${esc(s.dur || '-')}</div>
      <div><small>Studio</small>${esc(s.studios.join(', ') || '-')}</div><div><small>Author / karya asli</small>${esc(s.author || '-')}</div></div>
    <div class="chips">${s.genres.map(g => `<span>${esc(g)}</span>`).join('')}</div></div></div>
    <div class="sec2"><h3>Sinopsis</h3><p class="syn">${esc(s.syn || 'Sinopsis belum tersedia.')}</p>
    <h3>Rating per episode <small class="dim" id="epavg">${avg}</small></h3><div class="eps" id="eps">${epsHTML(s)}</div>
    <h3>Karakter utama</h3><div class="chars">${s.chars.map(c => `<div class="ch"><img src="${esc(c.img)}" alt="" loading="lazy"><div><b>${esc(c.name)}</b><small>Main</small><p>${esc(c.about || 'Deskripsi belum tersedia.')}</p></div></div>`).join('') || '<p class="dim">Data karakter belum tersedia.</p>'}</div></div>`;
  $$('.tab', mbody).forEach(b => b.onclick = () => { st.cur = +b.dataset.i; show(); modal.firstElementChild.scrollTo({ top: 0 }); });
  const alive = () => st && st.e === e && e.seasons[st.cur].id === tok;
  if (!s.enriched) AnimeFetch.enrichSeason(s, { hi: true }).then(() => { if (alive()) show(); });
  if (CFG.OMDB_KEY) fetch(`https://www.omdbapi.com/?apikey=${CFG.OMDB_KEY}&t=${encodeURIComponent(s.en || s.title)}`).then(r => r.json())
    .then(o => alive() && ($('#imdb').textContent = o.imdbRating && o.imdbRating !== 'N/A' ? '★ ' + o.imdbRating : '—')).catch(() => {});
}

/* ===== Mulai ===== */
fetch('anime-db.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => {
  DB = d || {}; render();
  FAVS.forEach((t, i) => getEntry(t).then(() => fillFav(i)));
});
