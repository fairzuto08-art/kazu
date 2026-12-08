'use strict';
/* ===== Konfigurasi ===== */
const CFG = { OMDB_KEY: '' /* isi API key gratis dari omdbapi.com untuk menampilkan rating IMDb */ };
const FAVS = ['Gotoubun no Hanayome', 'Yakusoku no Neverland', 'Komi-san wa, Comyushou desu', 'KonoSuba', 'Overlord',
  'Mushoku Tensei: Isekai Ittara Honki Dasu', 'Code Geass: Hangyaku no Lelouch', 'No Game No Life', 'Kaguya-sama wa Kokurasetai',
  'Takt Op. Destiny', 'One Punch Man', 'Boku dake ga Inai Machi', 'Chi: Chikyuu no Undou ni Tsuite', 'Steins;Gate'];
const GENRES = ['Action','Adventure','Avant Garde','Boys Love','Cars','Comedy','Cyberpunk','Demons','Drama','Ecchi','Fantasy','Game','Girls Love','Gourmet','Harem','Hentai','Historical','Horror','Isekai','Josei','Kids','Magic','Martial Arts','Mecha','Military','Music','Mystery','Parody','Police','Post-Apocalyptic','Psychological','Reverse Harem','Reverse Isekai','Romance','Samurai','School','Sci-Fi','Seinen','Shoujo','Shounen','Shounen-ai / Shoujo-ai','Slice of Life','Space','Sports','Super Power','Supernatural','Suspense','Thriller','Tragedy','Vampire','Yaoi / Yuri'];
const LIST = (window.WATCHED_ANIME || []).map(s => s.trim()).filter(Boolean);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ===== Jikan API (MyAnimeList) dengan antrian + cache ===== */
const queue = []; let busy = false, last = 0;
function api(path, hi) {
  return new Promise((res, rej) => { const j = { path, res, rej, t: 0 }; hi ? queue.unshift(j) : queue.push(j); pump(); });
}
async function pump() {
  if (busy) return; busy = true;
  while (queue.length) {
    const j = queue.shift();
    await sleep(Math.max(0, last + 400 - Date.now())); last = Date.now();
    try {
      const r = await fetch('https://api.jikan.moe/v4' + j.path);
      if (r.status === 429 && j.t++ < 3) { queue.unshift(j); await sleep(1500); continue; }
      if (!r.ok) throw new Error(r.status);
      j.res(await r.json());
    } catch (e) { j.rej(e); }
  }
  busy = false;
}
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const D = ls.get('kzD', {}), M = ls.get('kzM', {}), pend = {};
let saveT; const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { ls.set('kzD', D); ls.set('kzM', M); }, 800); };
const names = a => (a || []).map(x => x.name);
const trim = e => ({ id: e.mal_id, title: e.title, en: e.title_english, type: e.type, img: e.images?.jpg?.image_url, big: e.images?.jpg?.large_image_url,
  score: e.score, by: e.scored_by, rank: e.rank, syn: (e.synopsis || '').replace(/\[Written by MAL Rewrite\]/, '').trim().slice(0, 1100),
  eps: e.episodes, aired: e.aired?.string, from: e.aired?.from, year: e.year || (e.aired?.from || '').slice(0, 4), status: e.status, dur: e.duration,
  genres: [...names(e.genres), ...names(e.themes), ...names(e.demographics)], studios: names(e.studios), source: e.source });
const key = t => (t || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).join(' ');

function resolve(title, hi) {
  if (M[title]) return Promise.resolve(M[title]);
  if (pend[title]) return pend[title];
  return pend[title] = api('/anime?limit=10&q=' + encodeURIComponent(title.replace(/\.$/, '')), hi).then(r => {
    const res = r.data || []; if (!res.length) return null;
    const base = res[0], k = key(base.title);
    const seasons = res.filter(e => ['TV', 'ONA'].includes(e.type) && (key(e.title) === k || key(e.title_english) === key(base.title_english)) && e.mal_id !== base.mal_id);
    const all = [base, ...seasons].sort((a, b) => (a.aired?.from || '9').localeCompare(b.aired?.from || '9'));
    all.forEach(e => D[e.mal_id] = trim(e));
    M[title] = { ids: all.map(e => e.mal_id), main: base.mal_id }; persist(); return M[title];
  }).catch(() => null).finally(() => delete pend[title]);
}
const mainOf = t => M[t] && D[M[t].main];

/* ===== Util UI ===== */
const reveal = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } }), { threshold: .12 });
$$('.rv').forEach(el => reveal.observe(el));
$('#yr').textContent = new Date().getFullYear();
$('#sTotal').textContent = LIST.length; $('#sFav').textContent = FAVS.length;
window.addEventListener('scroll', () => {
  $('#progress').style.width = scrollY / (document.documentElement.scrollHeight - innerHeight) * 100 + '%';
  const secs = $$('main section'); let cur = '';
  secs.forEach(s => { if (scrollY >= s.offsetTop - 120) cur = s.id; });
  $$('#links a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
}, { passive: true });
$('#burger').onclick = () => { $('#burger').classList.toggle('open'); $('#links').classList.toggle('open'); };
$$('#links a').forEach(a => a.addEventListener('click', () => { $('#burger').classList.remove('open'); $('#links').classList.remove('open'); }));

/* Typing */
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
FAVS.forEach((t, i) => resolve(t).then(() => {
  const d = mainOf(t), el = $(`.fav:nth-child(${i + 1})`, favGrid); if (!d || !el) return;
  const p = $('.poster', el); p.classList.remove('sk'); p.style.backgroundImage = `url(${d.big || d.img})`;
  if (d.score) p.insertAdjacentHTML('beforeend', `<span class="sc">★ ${d.score}</span>`);
  $('h3', el).textContent = d.en || d.title; $('p', el).textContent = d.syn || '';
  const pc = $$('#stack .pc')[i]; if (pc) pc.style.backgroundImage = `url(${d.big || d.img})`;
}));
const stackIdx = [0, 3, 8]; // poster hero: Gotoubun, KonoSuba, Kaguya-sama
Promise.all(stackIdx.map(i => resolve(FAVS[i]))).then(() => stackIdx.forEach((fi, n) => { const d = mainOf(FAVS[fi]); if (d) $$('#stack .pc')[n].style.backgroundImage = `url(${d.big || d.img})`; }));
favGrid.addEventListener('click', e => { const f = e.target.closest('.fav'); if (f) openAnime(f.dataset.t); });

/* ===== Library ===== */
const grid = $('#grid'), PAGE = 36; let q = '', genre = '', sort = 'az', limit = PAGE, loading = false;
$('#genre').insertAdjacentHTML('beforeend', GENRES.map(g => `<option>${g}</option>`).join(''));
const loadedCount = () => LIST.filter(t => M[t]).length;
const gMatch = (d, g) => g.split('/').map(s => s.trim().toLowerCase()).some(x => d.genres.some(n => n.toLowerCase() === x || n.toLowerCase().includes(x)));
function filtered() {
  let r = LIST.filter(t => (!q || t.toLowerCase().includes(q)) && (!genre || (mainOf(t) && gMatch(mainOf(t), genre))));
  if (sort === 'score') r = r.slice().sort((a, b) => (mainOf(b)?.score || 0) - (mainOf(a)?.score || 0));
  if (sort === 'year') r = r.slice().sort((a, b) => +(mainOf(b)?.year || 0) - +(mainOf(a)?.year || 0));
  return r;
}
const lazy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; lazy.unobserve(e.target);
  const t = e.target.dataset.t; resolve(t).then(() => fillCard(e.target));
}), { rootMargin: '200px' });
function fillCard(el) {
  const d = mainOf(el.dataset.t); if (!d) return; const p = $('.poster', el);
  p.classList.remove('sk'); p.style.backgroundImage = `url(${d.img})`;
  if (d.score && !$('.sc', p)) p.insertAdjacentHTML('beforeend', `<span class="sc">★ ${d.score}</span>`);
}
function render() {
  const f = filtered(), part = f.slice(0, limit);
  grid.innerHTML = part.map((t, i) => `<article class="card" data-t="${esc(t)}" style="animation-delay:${(i % PAGE) * 15}ms"><div class="poster sk"></div><h4>${esc(t)}</h4></article>`).join('')
    || '<p class="dim">Tidak ada hasil. Untuk filter genre/urutan, klik “Muat data semua” dulu.</p>';
  $$('.card', grid).forEach(c => M[c.dataset.t] ? fillCard(c) : lazy.observe(c));
  $('#more').style.display = f.length > limit ? 'block' : 'none';
  $('#note').textContent = `${f.length} judul ditampilkan · data lengkap ${loadedCount()}/${LIST.length}`;
}
async function loadAll() {
  if (loading) return; loading = true; const b = $('#loadAll');
  for (const t of LIST) {
    if (!M[t]) { await resolve(t); b.textContent = `Memuat ${loadedCount()}/${LIST.length}…`; if (loadedCount() % 15 === 0) render(); }
  }
  loading = false; b.textContent = 'Data lengkap ✓'; render();
}
const needData = () => { if (loadedCount() < LIST.length) loadAll(); };
$('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); limit = PAGE; render(); };
$('#genre').onchange = e => { genre = e.target.value; limit = PAGE; if (genre) needData(); render(); };
$('#sort').onchange = e => { sort = e.target.value; limit = PAGE; if (sort !== 'az') needData(); render(); };
$('#loadAll').onclick = loadAll;
$('#more').onclick = () => { limit += PAGE; render(); };
grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openAnime(c.dataset.t); });
render();

/* ===== Modal detail ===== */
const modal = $('#modal'), mbody = $('#mbody'); let st = null;
const closeM = () => { modal.classList.remove('open'); document.body.style.overflow = ''; st = null; };
$('#close').onclick = closeM; modal.onclick = e => { if (e.target === modal) closeM(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });

async function openAnime(title) {
  modal.classList.add('open'); document.body.style.overflow = 'hidden';
  mbody.innerHTML = `<div class="top"><div class="poster sk"></div><div><h2>${esc(title)}</h2><div class="sk-line"></div><div class="sk-line"></div><div class="sk-line"></div></div></div>`;
  const m = await resolve(title, true);
  if (!m) { mbody.innerHTML = `<h2>${esc(title)}</h2><p class="dim" style="margin-top:1rem">Data tidak ditemukan atau API sedang sibuk. Coba lagi beberapa saat.</p>`; return; }
  st = { title, m, cur: m.main }; show();
}
function show() {
  const { m, cur } = st, d = D[cur], tok = cur;
  const tabs = m.ids.length > 1 ? `<div class="tabs">${m.ids.map((id, i) => `<button class="tab${id === cur ? ' on' : ''}" data-id="${id}">${esc(D[id].en && D[id].en.length < 28 ? D[id].en : 'Season ' + (i + 1))} · ${D[id].year || '?'}</button>`).join('')}</div>` : '';
  mbody.innerHTML = `<div class="top"><div class="poster" style="background-image:url(${d.big || d.img})"></div><div>
    <h2>${esc(d.title)}</h2><p class="en">${esc(d.en || '')}</p>${tabs}
    <div class="rt"><div><b>${d.score ? '★ ' + d.score : '—'}</b><small>MyAnimeList${d.by ? ' · ' + d.by.toLocaleString('id') + ' voter' : ''}</small></div>
      <div><b id="imdb">${CFG.OMDB_KEY ? '…' : '—'}</b><small>IMDb${CFG.OMDB_KEY ? '' : ' (isi OMDB_KEY)'}</small></div>
      <div><b>${d.rank ? '#' + d.rank : '—'}</b><small>Peringkat MAL</small></div></div>
    <div class="meta"><div><small>Tipe</small>${esc(d.type || '-')}</div><div><small>Total episode</small>${d.eps ?? '?'}</div><div><small>Rilis</small>${esc(d.aired || '-')}</div>
      <div><small>Status</small>${esc(d.status || '-')}</div><div><small>Durasi</small>${esc(d.dur || '-')}</div>
      <div><small>Studio</small>${esc(d.studios.join(', ') || '-')}</div><div><small>Author / karya asli</small><span id="auth">memuat…</span></div></div>
    <div class="chips">${d.genres.map(g => `<span>${esc(g)}</span>`).join('')}</div></div></div>
    <div class="sec2"><h3>Sinopsis</h3><p class="syn">${esc(d.syn || 'Sinopsis belum tersedia.')}</p>
    <h3>Rating per episode <small class="dim" id="epavg"></small></h3><div class="eps" id="eps"><div class="sk-line" style="width:100%"></div></div>
    <h3>Karakter utama</h3><div class="chars" id="chars"><div class="sk-line" style="width:100%"></div></div></div>`;
  $$('.tab', mbody).forEach(b => b.onclick = () => { st.cur = +b.dataset.id; show(); mbody.parentElement.scrollTo({ top: 0 }); });
  loadExtra(cur, d, () => st && st.cur === tok);
}
async function loadExtra(id, d, alive) {
  const x = ls.get('kzx' + id, {});
  // IMDb (opsional, via OMDb)
  if (CFG.OMDB_KEY) fetch(`https://www.omdbapi.com/?apikey=${CFG.OMDB_KEY}&t=${encodeURIComponent(d.en || d.title)}`).then(r => r.json())
    .then(o => alive() && ($('#imdb').textContent = o.imdbRating && o.imdbRating !== 'N/A' ? '★ ' + o.imdbRating : '—')).catch(() => {});
  // Author
  try {
    if (x.author === undefined) {
      const rel = (await api(`/anime/${id}/relations`, true)).data || [];
      const man = rel.flatMap(r => r.entry).find(e => e.type === 'manga');
      x.author = man ? ((await api(`/manga/${man.mal_id}`, true)).data.authors || []).map(a => a.name.replace(/,\s*/, ' ')).join(', ') + ` (${man.name})` : d.source || '-';
    }
  } catch (e) { x.author = d.source || '-'; }
  if (alive()) $('#auth').textContent = x.author;
  // Episode ratings
  try {
    if (!x.eps) x.eps = ((await api(`/anime/${id}/episodes`, true)).data || []).map(e => ({ n: e.mal_id, s: e.score, t: e.title }));
  } catch (e) { x.eps = []; }
  if (alive()) {
    const sc = x.eps.filter(e => e.s), el = $('#eps');
    el.innerHTML = sc.length ? x.eps.map(e => `<i class="${e.s ? '' : 'na'}" style="height:${e.s ? e.s / 5 * 100 : 4}%" title="Ep ${e.n}${e.t ? ' — ' + esc(e.t) : ''}: ${e.s ?? 'belum ada rating'}"></i>`).join('')
      : '<p class="dim" style="align-self:center">Rating per episode belum tersedia di MyAnimeList untuk judul ini.</p>';
    if (sc.length) $('#epavg').textContent = `(rata-rata ${(sc.reduce((a, e) => a + e.s, 0) / sc.length).toFixed(2)} / 5)`;
  }
  // Characters
  try {
    if (!x.chars) {
      const cs = ((await api(`/anime/${id}/characters`, true)).data || []);
      const mains = cs.filter(c => c.role === 'Main').sort((a, b) => b.favorites - a.favorites);
      x.chars = (mains.length ? mains : cs).slice(0, 4).map(c => ({ id: c.character.mal_id, name: c.character.name, role: c.role, img: c.character.images?.jpg?.image_url }));
    }
  } catch (e) { x.chars = []; }
  if (!alive()) return;
  $('#chars').innerHTML = x.chars.length ? x.chars.map(c => `<div class="ch" data-c="${c.id}"><img src="${esc(c.img)}" alt="" loading="lazy"><div><b>${esc(c.name)}</b><small>${esc(c.role)}</small><p>${esc(c.about || 'Memuat deskripsi…')}</p></div></div>`).join('') : '<p class="dim">Data karakter belum tersedia.</p>';
  for (const c of x.chars.slice(0, 4)) {
    if (!c.about) { try { c.about = (((await api(`/characters/${c.id}`, true)).data.about || '').replace(/\(Source:[^)]*\)/gi, '').replace(/\s+/g, ' ').trim().slice(0, 240) || 'Deskripsi belum tersedia.'); } catch (e) { c.about = 'Deskripsi belum tersedia.'; } }
    if (!alive()) break; const p = $(`.ch[data-c="${c.id}"] p`); if (p) p.textContent = c.about;
  }
  $$('.ch p').forEach(p => { if (p.textContent === 'Memuat deskripsi…') p.textContent = 'Deskripsi belum tersedia.'; });
  ls.set('kzx' + id, x);
}
