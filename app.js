'use strict';
/* ================= KONFIGURASI ================= */
const CFG = { OMDB_KEY: '' /* opsional: API key omdbapi.com untuk IMDb langsung di browser (lebih baik lewat GitHub Actions) */ };
/* Media sosial: isi `handle` dan `url`. Yang url-nya kosong tampil redup "Segera hadir". */
const SOCIALS = [
  { name: 'WhatsApp', icon: 'logo-whatsapp', color: '#25d366', handle: '', url: '' },        // contoh url: https://wa.me/628xxxxxxxxxx
  { name: 'Discord', icon: 'logo-discord', color: '#5865f2', handle: 'kazu#0001', url: '' },
  { name: 'Facebook', icon: 'logo-facebook', color: '#1877f2', handle: '', url: '' },        // contoh url: https://facebook.com/usernamekamu
  { name: 'Instagram', icon: 'logo-instagram', color: '#e1306c', handle: '@kazu.space', url: 'https://instagram.com/kazu.space' },
  { name: 'TikTok', icon: 'logo-tiktok', color: '#232323', handle: '', url: '' }              // contoh url: https://tiktok.com/@usernamekamu
];
const GENRES = ['Action','Adventure','Avant Garde','Boys Love','Cars','Comedy','Cyberpunk','Demons','Drama','Ecchi','Fantasy','Game','Girls Love','Gourmet','Harem','Hentai','Historical','Horror','Isekai','Josei','Kids','Magic','Martial Arts','Mecha','Military','Music','Mystery','Parody','Police','Post-Apocalyptic','Psychological','Reverse Harem','Reverse Isekai','Romance','Samurai','School','Sci-Fi','Seinen','Shoujo','Shounen','Shounen-ai / Shoujo-ai','Slice of Life','Space','Sports','Super Power','Supernatural','Suspense','Thriller','Tragedy','Vampire','Yaoi / Yuri'];
const FAVS = window.FAV_ANIME || [], SEED = window.ANIME_SEED || {};
const LIST = (window.WATCHED_ANIME || []).map(s => s.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true }));

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const imgTag = (src, fb) => src ? `<img src="${esc(src)}"${fb && fb !== src ? ` data-f="${esc(fb)}"` : ''} alt="" loading="lazy" decoding="async">` : '';
addEventListener('error', e => { const i = e.target; if (i && i.tagName === 'IMG') { const f = i.dataset.f; if (f) { i.removeAttribute('data-f'); i.src = f; } else { i.style.visibility = 'hidden'; i.parentElement.classList.remove('sk'); } } }, true);
addEventListener('load', e => { const i = e.target; if (i && i.tagName === 'IMG' && i.parentElement) i.parentElement.classList.remove('sk'); }, true);

/* ================= DATA ================= */
let IDX = {}; const FULL = {}, liveIdx = ls.get('kzI4', {}), miss = new Set(), busyT = new Set(); let netFail = false, retryT;
const mainOf = e => e && (e.seasons.find(s => s.id === e.main) || e.seasons[0]);
const fmt = n => n ? (+n).toFixed(1) : null;
const toks = s => (s || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
const tokMatch = (a, b) => { const B = new Set(toks(b)); return toks(a).some(w => B.has(w)); };

function applySeed(title, e) {
  const sd = SEED[title]; if (!sd) return e;
  e.seasons.forEach(s => {
    if (sd.syn) s.syn = sd.syn;
    if (sd.author) s.author = sd.author;
    if (!s.en && sd.en) s.en = sd.en;
    if (!s.genres || !s.genres.length) s.genres = sd.genres || [];
    if (sd.chars) { const api = s.chars || []; s.chars = sd.chars.map(c => { const m = api.find(a => tokMatch(a.name, c.name)); return { name: c.name, about: c.about, img: m && m.img }; }); }
  });
  return e;
}
function seedEntry(title) {
  const sd = SEED[title], ix = IDX[title] || {};
  return { main: -1, seed: true, full: true, seasons: (sd.seasons || [{ title }]).map((x, i) => ({
    id: -(i + 1), mal: null, title: x.title || title, en: i === 0 ? sd.en : null, type: 'TV', img: ix.img, imgRemote: ix.r, big: ix.big || ix.img, syn: sd.syn, eps: x.eps, aired: x.aired, year: x.year,
    status: '', dur: '', genres: sd.genres || [], studios: [x.studio || (sd.studios || [])[0]].filter(Boolean), author: sd.author || '', al: null, score: null, by: null, scoreDone: true, ep: [], epDone: true,
    seedOnly: true, chars: (sd.chars || []).map(c => ({ ...c })) })) };
}
async function getFull(title) {
  if (FULL[title]) return FULL[title];
  let e = null;
  try { const r = await fetch('data/' + AnimeFetch.slug(title) + '.json'); if (r.ok) e = await r.json(); } catch (_) {}
  if (!e) { e = await AnimeFetch.fetchEntry(title, { hi: true }); if (!e) throw new Error('nf'); }
  return FULL[title] = applySeed(title, e);
}
/* Cadangan: ambil poster/genre dari AniList (batch) hanya untuk judul yang belum ada di data statis */
async function loadLight(titles, hi) {
  const todo = [...new Set(titles)].filter(t => !IDX[t] && !miss.has(t) && !busyT.has(t));
  for (let i = 0; i < todo.length; i += 25) {
    const chunk = todo.slice(i, i + 25); chunk.forEach(t => busyT.add(t));
    try {
      const r = await AnimeFetch.fetchLight(chunk, { hi }); netFail = false;
      chunk.forEach((t, j) => { if (r[j]) { IDX[t] = liveIdx[t] = AnimeFetch.toIdx(r[j]); } else miss.add(t); });
      ls.set('kzI4', liveIdx); chunk.forEach(refresh); if (isFlat() && (genre || sort !== 'az')) { clearTimeout(rT); rT = setTimeout(render, 500); }
    } catch (e) { netFail = true; clearTimeout(retryT); retryT = setTimeout(() => { netFail = false; bg(); }, 25000); }
    finally { chunk.forEach(t => busyT.delete(t)); }
    updNote();
  }
}
const bg = async () => { const order = [...(byLetter[letter] || []), ...LIST]; for (let i = 0; i < order.length; i += 25) await loadLight(order.slice(i, i + 25)); };

/* ================= UI UMUM ================= */
const reveal = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } }), { threshold: .12 });
$$('.rv').forEach(el => reveal.observe(el));
$('#yr').textContent = new Date().getFullYear(); $('#sTotal').textContent = LIST.length; $('#sFav').textContent = FAVS.length;
addEventListener('scroll', () => {
  $('#progress').style.width = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100 + '%';
  let cur = ''; $$('main section').forEach(s => { if (scrollY >= s.offsetTop - 120) cur = s.id; });
  $$('#links a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
}, { passive: true });
$('#burger').onclick = () => { $('#burger').classList.toggle('open'); $('#links').classList.toggle('open'); };
$$('#links a').forEach(a => a.addEventListener('click', () => { $('#burger').classList.remove('open'); $('#links').classList.remove('open'); }));
(function () {
  const lines = ['Penonton anime sejati', 'Pemain catur di Chess.com', 'Pemburu manga dan cerita seru'], el = $('#typed'); let l = 0, c = 0, del = false;
  (function tick() {
    const s = lines[l]; el.textContent = s.slice(0, c);
    if (!del && c === s.length) { del = true; return setTimeout(tick, 1800); }
    if (del && c === 0) { del = false; l = (l + 1) % lines.length; }
    c += del ? -1 : 1; setTimeout(tick, del ? 30 : 70);
  })();
})();
$('#marquee').innerHTML = [...FAVS, ...FAVS].map(t => `<span>${esc((SEED[t] && SEED[t].en) || t)}</span>`).join('');
$('#socials').innerHTML = SOCIALS.map(s => {
  const tag = s.url ? 'a' : 'div', attr = s.url ? ` href="${esc(s.url)}" target="_blank" rel="noopener"` : '';
  return `<${tag} class="social rv${s.url ? '' : ' off'}"${attr}><ion-icon name="${s.icon}" style="background:${s.color}"></ion-icon><div><small>${s.name}</small><b>${esc(s.handle || 'Segera hadir')}</b></div></${tag}>`;
}).join('');
$$('.social').forEach(el => reveal.observe(el));

/* ================= FAVORIT ================= */
const favGrid = $('#favGrid');
favGrid.innerHTML = FAVS.map((t, i) => `<article class="fav rv" data-t="${esc(t)}"><div class="poster sk"><span class="rank">#${i + 1}</span></div><div class="fb"><h3></h3><p></p></div></article>`).join('');
$$('.fav', favGrid).forEach(el => reveal.observe(el));
function fillFav(i) {
  const t = FAVS[i], el = $$('.fav', favGrid)[i], ix = IDX[t], sd = SEED[t] || {}, p = $('.poster', el), f = FULL[t] && mainOf(FULL[t]);
  $('h3', el).textContent = sd.en || (f && f.en) || t; $('p', el).textContent = sd.syn || (f && f.syn) || 'Memuat…';
  if (ix && !$('img', p)) {
    p.insertAdjacentHTML('beforeend', imgTag(ix.big || ix.img, ix.r || ix.img) + (ix.sc ? `<span class="sc">★ ${ix.sc}</span>` : ''));
    const n = [0, 3, 8].indexOf(i); if (n >= 0) $$('#stack .pc')[n].style.backgroundImage = `url(${ix.big || ix.img})`;
  } else if (!ix && (miss.has(t) || netFail)) { p.classList.remove('sk'); p.classList.add('fail'); p.insertAdjacentText('beforeend', t[0]); }
}
favGrid.addEventListener('click', e => { const f = e.target.closest('.fav'); if (f) openAnime(f.dataset.t); });

/* ================= DAFTAR PER HURUF ================= */
const grid = $('#grid'), PAGE = 36;
const letterOf = t => { const c = t[0].toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
const byLetter = {}; LIST.forEach(t => (byLetter[letterOf(t)] || (byLetter[letterOf(t)] = [])).push(t));
const LETTERS = Object.keys(byLetter).sort((a, b) => a === '#' ? -1 : b === '#' ? 1 : a < b ? -1 : 1);
let q = '', genre = '', sort = 'az', limit = PAGE, letter = LETTERS.includes('A') ? 'A' : LETTERS[0], groups = 2, rT;
$('#genre').insertAdjacentHTML('beforeend', GENRES.map(g => `<option>${g}</option>`).join(''));
const isFlat = () => q || genre || sort !== 'az';
const loadedN = () => LIST.filter(t => IDX[t]).length;
const nz = s => s.toLowerCase().replace(/['’]/g, '');
const gMatch = (ix, g) => { const terms = /-ai|yaoi/i.test(g) ? ['boys love', 'girls love'] : g.split('/').map(x => nz(x.trim())); return (ix.g || []).some(n => terms.some(x => nz(n) === x || nz(n).includes(x))); };
function filtered() {
  let r = LIST.filter(t => (!q || t.toLowerCase().includes(q)) && (!genre || (IDX[t] && gMatch(IDX[t], genre))));
  if (sort === 'score') r = r.slice().sort((a, b) => ((IDX[b] || {}).sc || 0) - ((IDX[a] || {}).sc || 0));
  if (sort === 'year') r = r.slice().sort((a, b) => +((IDX[b] || {}).y || 0) - +((IDX[a] || {}).y || 0));
  return r;
}
function fillCard(el) {
  const t = el.dataset.t, ix = IDX[t], p = $('.poster', el);
  if (!ix) { if (miss.has(t)) { p.classList.remove('sk'); p.classList.add('fail'); p.textContent = t[0]; } return; }
  if ($('img', p)) return;
  p.insertAdjacentHTML('beforeend', imgTag(ix.img, ix.r) + (ix.sc ? `<span class="sc">★ ${ix.sc}</span>` : ''));
  if (!ix.img) p.classList.remove('sk');
}
const refresh = t => $$('.card', grid).forEach(c => { if (c.dataset.t === t) fillCard(c); });
const cardHTML = (t, i) => `<article class="card" data-t="${esc(t)}" style="animation-delay:${(i % 24) * 15}ms"><div class="poster sk"></div><h4>${esc(t)}</h4></article>`;
const head = l => `<div class="gh"><b>${l}</b><span>${byLetter[l].length} anime</span></div>`;
function updNote() {
  $('#note').textContent = `${isFlat() ? 'Hasil pencarian/filter' : letter === 'ALL' ? 'Semua huruf' : 'Huruf ' + letter} · poster dimuat ${loadedN()}/${LIST.length}` + (netFail ? ' · koneksi bermasalah, mencoba lagi otomatis…' : '');
}
function render() {
  let html = '', more = false;
  if (isFlat()) { const f = filtered(); html = f.slice(0, limit).map(cardHTML).join('') || `<p class="dim">${(genre || sort !== 'az') && loadedN() < LIST.length ? 'Data sedang dimuat, tunggu sebentar…' : 'Tidak ada hasil.'}</p>`; more = f.length > limit; }
  else if (letter === 'ALL') { html = LETTERS.slice(0, groups).map(l => head(l) + byLetter[l].map(cardHTML).join('')).join(''); more = groups < LETTERS.length; }
  else html = head(letter) + byLetter[letter].map(cardHTML).join('');
  grid.innerHTML = html; $$('.card', grid).forEach(fillCard);
  $('#more').style.display = more ? 'block' : 'none'; $('#more').textContent = isFlat() ? 'Muat lebih banyak' : 'Tampilkan huruf berikutnya';
  $('#letters').innerHTML = [['ALL', 'Semua', LIST.length], ...LETTERS.map(l => [l, l, byLetter[l].length])].map(([k, n, c]) => `<button class="lt${!isFlat() && letter === k ? ' on' : ''}" data-l="${k}">${n}<small>${c}</small></button>`).join('');
  updNote(); const vis = $$('.card', grid).map(c => c.dataset.t).filter(t => !IDX[t]); if (vis.length) loadLight(vis, true);
}
$('#letters').onclick = e => { const b = e.target.closest('.lt'); if (!b) return; q = ''; genre = ''; sort = 'az'; $('#q').value = ''; $('#genre').value = ''; $('#sort').value = 'az'; letter = b.dataset.l; groups = 2; limit = PAGE; render(); };
$('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); limit = PAGE; render(); };
$('#genre').onchange = e => { genre = e.target.value; limit = PAGE; render(); };
$('#sort').onchange = e => { sort = e.target.value; limit = PAGE; render(); };
$('#more').onclick = () => { isFlat() ? limit += PAGE : groups++; render(); };
$('#loadAll').onclick = () => { miss.clear(); netFail = false; loadStatic(); };
grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openAnime(c.dataset.t); });

/* ================= DETAIL ================= */
const modal = $('#modal'), mbody = $('#mbody'); let st = null;
const closeM = () => { modal.classList.remove('open'); document.body.style.overflow = ''; st = null; };
$('#close').onclick = closeM; modal.onclick = e => { if (e.target === modal) closeM(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });

async function openAnime(title) {
  modal.classList.add('open'); document.body.style.overflow = 'hidden'; st = { title, e: null, cur: 0 };
  const sd = SEED[title], ix = IDX[title];
  if (FULL[title]) st.e = FULL[title]; else if (sd) st.e = seedEntry(title);
  if (st.e) { st.cur = Math.max(0, st.e.seasons.findIndex(s => s.id === st.e.main)); show(); }
  else mbody.innerHTML = `<div class="top"><div class="poster sk">${ix ? imgTag(ix.big || ix.img, ix.r || ix.img) : ''}</div><div><h2>${esc(title)}</h2><div class="sk-line"></div><div class="sk-line"></div><div class="sk-line"></div></div></div>`;
  if (FULL[title]) return;
  try {
    const full = await getFull(title); if (!st || st.title !== title) return;
    const k = Math.min(st.cur, full.seasons.length - 1); st.e = full; st.cur = st.e.seed ? 0 : Math.max(0, k);
    show(); const f = FAVS.indexOf(title); if (f >= 0) fillFav(f);
  } catch (err) {
    if (!st || st.title !== title) return;
    if (st.e && st.e.seed) { st.e.seasons.forEach(s => s.epFail = true); show(); }
    else { mbody.innerHTML = `<h2>${esc(title)}</h2><div class="err"><p class="dim">Data belum bisa dimuat (koneksi gagal atau judul tidak ditemukan).</p><button class="btn primary" id="retry">Coba lagi</button></div>`; $('#retry').onclick = () => openAnime(title); }
  }
}
const chip = (v, c, n) => v ? `<span class="rc ${c}" title="${n}">${n} ★${(+v).toFixed(1)}</span>` : '';
function epsHTML(s) {
  if (s.seedOnly) return `<p class="dim">${s.epFail ? 'Rating & daftar episode belum dapat dimuat sekarang.' : 'Memuat judul & rating episode…'}</p>`;
  if (!s.epDone) return '<p class="dim">Memuat judul & rating episode…</p>';
  const L = s.ep || []; if (!L.length) return '<p class="dim">Daftar episode belum tersedia untuk judul ini.</p>';
  const bars = L.some(e => e.r) ? `<div class="eps">${L.map(e => `<i class="${e.r ? '' : 'na'}" style="height:${e.r ? e.r * 10 : 4}%" title="Ep ${e.n}: ${e.r ?? 'belum ada rating'}"></i>`).join('')}</div>` : '<p class="dim">Rating per episode belum tersedia di sumber data untuk judul ini. Judul episode tetap ditampilkan.</p>';
  return bars + `<div class="eplist">${L.map(e => `<div><b>${e.n}</b><span>${esc(e.t || '—')}</span><em>${chip(e.imdb, 'im', 'IMDb') + chip(e.mal, 'ma', 'MAL') + chip(e.tv, 'tv', 'TV') || '<span class="dim">—</span>'}</em></div>`).join('')}</div>`;
}
const epAvg = s => { const r = (s.ep || []).filter(e => e.r); return r.length ? `(rata-rata ${(r.reduce((a, e) => a + e.r, 0) / r.length).toFixed(2)} / 10)` : ''; };
const imdbBox = s => `<b id="imdb">${s.imdb && s.imdb.rating ? '★ ' + s.imdb.rating : '—'}</b><small>IMDb${s.imdb && s.imdb.votes ? ' · ' + s.imdb.votes.toLocaleString('id') + ' voter' : ''}</small>`;
function show() {
  const { e, cur } = st, s = e.seasons[cur];
  const tabs = e.seasons.length > 1 ? `<div class="tabs">${e.seasons.map((x, i) => `<button class="tab${i === cur ? ' on' : ''}" data-i="${i}" title="${esc(x.en || x.title)}">Season ${i + 1} · ${x.year || '?'}</button>`).join('')}</div>` : '';
  const links = [s.mal && `<a href="https://myanimelist.net/anime/${s.mal}" target="_blank" rel="noopener">MyAnimeList ↗</a>`, s.id > 0 && `<a href="https://anilist.co/anime/${s.id}" target="_blank" rel="noopener">AniList ↗</a>`,
    s.imdb && s.imdb.id && `<a href="https://www.imdb.com/title/${s.imdb.id}/episodes" target="_blank" rel="noopener">IMDb ↗</a>`].filter(Boolean).join('');
  mbody.innerHTML = `<div class="top"><div class="poster">${imgTag(s.big || s.img, s.imgRemote || s.img)}</div><div>
    <h2>${esc(s.title)}</h2><p class="en">${esc(s.en || '')}</p>${tabs}
    <div class="rt"><div><b id="mal">${s.score ? '★ ' + s.score : '—'}</b><small>MyAnimeList${s.by ? ' · ' + s.by.toLocaleString('id') + ' voter' : ''}</small></div>
      <div><b>${s.al ? '★ ' + fmt(s.al / 10) : '—'}</b><small>AniList</small></div><div id="imdbBox">${imdbBox(s)}</div></div>
    <div class="links2" id="links2">${links}</div>
    <div class="meta"><div><small>Tipe</small>${esc(s.type || '-')}</div><div><small>Total episode</small>${s.eps ?? '?'}</div><div><small>Rilis</small>${esc(s.aired || '-')}</div>
      <div><small>Status</small>${esc(s.status || '-')}</div><div><small>Durasi</small>${esc(s.dur || '-')}</div>
      <div><small>Studio</small>${esc((s.studios || []).join(', ') || '-')}</div><div><small>Author / karya asli</small>${esc(s.author || '-')}</div></div>
    <div class="chips">${(s.genres || []).map(g => `<span>${esc(g)}</span>`).join('')}</div></div></div>
    <div class="sec2"><h3>Sinopsis</h3><p class="syn">${esc(s.syn || 'Sinopsis belum tersedia.')}</p>
    <h3>Judul & rating per episode <small class="dim" id="epavg">${epAvg(s)}</small></h3><div id="epbox">${epsHTML(s)}</div>
    <h3>Karakter utama</h3><div class="chars">${(s.chars || []).map(c => `<div class="ch">${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy">` : `<div class="ph">${esc(c.name[0])}</div>`}<div><b>${esc(c.name)}</b><small>Main</small><p>${esc(c.about || 'Deskripsi belum tersedia.')}</p></div></div>`).join('') || '<p class="dim">Data karakter belum tersedia.</p>'}</div></div>`;
  $$('.tab', mbody).forEach(b => b.onclick = () => { st.cur = +b.dataset.i; show(); modal.firstElementChild.scrollTo({ top: 0 }); });
  if (e.seed || s.id < 0) return;
  const alive = () => st && st.e === e && e.seasons[st.cur] === s;
  const o = { hi: true, omdb: CFG.OMDB_KEY };
  AnimeFetch.enrichScore(s, o).then(() => { if (alive() && s.score) $('#mal').textContent = '★ ' + s.score; });
  AnimeFetch.enrichEpisodes(s, o).then(() => { if (alive()) { $('#epbox').innerHTML = epsHTML(s); $('#epavg').textContent = epAvg(s); $('#imdbBox').innerHTML = imdbBox(s); } });
}

/* ================= MULAI ================= */
function loadStatic() {
  return fetch('data/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(pre => {
    IDX = { ...liveIdx, ...(pre || {}) }; render(); FAVS.forEach((t, i) => fillFav(i));
    if (LIST.some(t => !IDX[t])) { loadLight(FAVS, true).then(() => FAVS.forEach((t, i) => fillFav(i))); bg(); }
  });
}
render(); FAVS.forEach((t, i) => fillFav(i)); loadStatic();
