/* KAZU Portal — extras.js: menyuntikkan section Favorit & Watched + fitur tambahan */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const list = (window.WATCHED_ANIME || []).map(t => t.trim()).filter(Boolean);
  const favs = new Set(load('kazuFavAnime', ['Gotoubun no Hanayome', 'Yakusoku no Neverland']));
  const letterOf = t => { const c = t[0].toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };

  /* ---------- Section HTML ---------- */
  const head = (badge, a, b) => `<div class="section-header reveal"><div class="section-badge">${badge}</div>
    <h2 class="section-title">${a} <span class="accent">${b}</span></h2><div class="section-line"></div></div>`;

  const favHTML = `<section class="section" id="favorites">${head('/ TOP TIER ARCHIVE /', 'MY FAVORITE', 'ANIME')}
    <div class="fav-anime-grid">
      <article class="fa-card fa-nino glass-card tilt-card reveal"><div class="fa-art"></div><div class="fa-bigtxt">五</div>
        <div class="fa-body"><div class="fa-rank">♥ FAVORITE #1</div>
          <h3 class="fa-title">GOTOUBUN NO HANAYOME</h3><div class="fa-sub">The Quintessential Quintuplets</div>
          <p class="fa-desc">Fuutarou Uesugi, siswa jenius yang terjepit masalah ekonomi, menjadi tutor lima saudari kembar Nakano. Komedi romantis yang hangat, lucu, dan penuh tanda tanya: siapa yang akan jadi pengantinnya?</p>
          <div class="fa-chips"><span class="fa-chip">ROMANCE</span><span class="fa-chip">COMEDY</span><span class="fa-chip">SCHOOL</span></div>
          <div class="fa-cast"><span>Ichika</span><span>Nino</span><span>Miku</span><span>Yotsuba</span><span>Itsuki</span></div>
          <div class="fa-stars">★★★★★</div></div></article>
      <article class="fa-card fa-nev glass-card tilt-card reveal"><div class="fa-art"></div><div class="fa-bigtxt">約</div>
        <div class="fa-body"><div class="fa-rank">♥ FAVORITE #2</div>
          <h3 class="fa-title">YAKUSOKU NO NEVERLAND</h3><div class="fa-sub">The Promised Neverland</div>
          <p class="fa-desc">Emma, Norman, dan Ray hidup bahagia di panti asuhan Grace Field House, sampai mereka menemukan rahasia kelam di balik "rumah" mereka. Thriller psikologis yang menegangkan dari awal sampai akhir.</p>
          <div class="fa-chips"><span class="fa-chip">THRILLER</span><span class="fa-chip">MYSTERY</span><span class="fa-chip">DARK FANTASY</span></div>
          <div class="fa-cast"><span>Emma</span><span>Norman</span><span>Ray</span></div>
          <div class="fa-stars">★★★★★</div></div></article>
    </div></section>`;

  const letters = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(l => list.some(t => letterOf(t) === l));
  const watchHTML = `<section class="section" id="watched">${head('/ WATCH HISTORY /', 'ANIME', 'WATCHED')}
    <div class="w-stats reveal"><div class="w-stat"><b id="wTotal">0</b><span>TOTAL JUDUL</span></div>
      <div class="w-stat"><b id="wShown">0</b><span>DITAMPILKAN</span></div>
      <div class="w-stat"><b id="wFav">0</b><span>♥ FAVORIT</span></div></div>
    <div class="w-tools glass-card reveal"><input class="w-search" id="wSearch" type="search" placeholder="Cari judul anime...  (tekan / )" aria-label="Cari anime">
      <button class="w-btn" id="wFavOnly">♥ FAVORIT</button><button class="w-btn" id="wRandom">🎲 ACAK</button></div>
    <div class="w-letters reveal" id="wLetters"><button class="w-letter on" data-l="">ALL</button>${letters.map(l => `<button class="w-letter" data-l="${l}">${l}</button>`).join('')}</div>
    <div class="w-pick glass-card" id="wPick"><small>✦ REKOMENDASI TAKDIR ✦</small><h3 id="wPickName"></h3></div>
    <div class="w-grid" id="wGrid"></div><button class="w-btn w-more" id="wMore">MUAT LEBIH BANYAK</button></section>`;

  /* ---------- Inject ---------- */
  const space = $('#space');
  if (!space || !list.length) return;
  space.insertAdjacentHTML('beforebegin', favHTML + watchHTML);
  const navSpace = $('.nav-link[data-section="space"]');
  if (navSpace) {
    const mk = (id, t) => `<li><a href="#${id}" class="nav-link" data-section="${id}">${t}</a></li>`;
    navSpace.parentElement.insertAdjacentHTML('beforebegin', mk('favorites', 'Favorit') + mk('watched', 'Watched'));
  }

  /* ---------- Watched list logic ---------- */
  const grid = $('#wGrid'), more = $('#wMore'), PAGE = 48;
  let q = '', letter = '', favOnly = false, limit = PAGE;
  const idx = new Map(list.map((t, i) => [t, i + 1]));
  const isFav = t => favs.has(t);
  const filtered = () => list.filter(t =>
    (!q || t.toLowerCase().includes(q)) && (!letter || letterOf(t) === letter) && (!favOnly || isFav(t)));

  function render() {
    const f = filtered(), part = f.slice(0, limit);
    grid.innerHTML = part.length ? part.map((t, i) =>
      `<div class="w-item${isFav(t) ? ' fav' : ''}" style="animation-delay:${Math.min(i % PAGE, 20) * 20}ms" data-t="${esc(t)}">
        <span class="w-num">${String(idx.get(t)).padStart(3, '0')}</span><span class="w-name">${esc(t)}</span>
        <button class="w-heart" aria-label="Tandai favorit" title="Favorit">♥</button></div>`).join('')
      : '<div class="w-empty">Tidak ada anime yang cocok di dimensi ini 🌌</div>';
    more.style.display = f.length > limit ? 'block' : 'none';
    $('#wShown').textContent = f.length;
    $('#wFav').textContent = favs.size;
  }
  function countUp(el, to) {
    let n = 0; const step = Math.max(1, Math.ceil(to / 50));
    const t = setInterval(() => { n = Math.min(to, n + step); el.textContent = n; if (n >= to) clearInterval(t); }, 25);
  }
  const reset = () => { limit = PAGE; render(); };

  $('#wSearch').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); reset(); });
  $('#wLetters').addEventListener('click', e => {
    const b = e.target.closest('.w-letter'); if (!b) return;
    letter = b.dataset.l; $$('.w-letter').forEach(x => x.classList.toggle('on', x === b)); reset();
  });
  $('#wFavOnly').addEventListener('click', e => { favOnly = !favOnly; e.currentTarget.classList.toggle('on', favOnly); reset(); });
  more.addEventListener('click', () => { limit += PAGE; render(); });
  grid.addEventListener('click', e => {
    const h = e.target.closest('.w-heart'); if (!h) return;
    const t = h.closest('.w-item').dataset.t;
    favs.has(t) ? favs.delete(t) : favs.add(t);
    save('kazuFavAnime', [...favs]);
    h.closest('.w-item').classList.toggle('fav', isFav(t));
    $('#wFav').textContent = favs.size;
    if (favOnly) render();
  });
  $('#wRandom').addEventListener('click', () => {
    const box = $('#wPick'), name = $('#wPickName'); box.classList.add('show');
    let n = 0; const t = setInterval(() => {
      name.textContent = list[Math.floor(Math.random() * list.length)];
      if (++n > 14) { clearInterval(t); box.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }, 70);
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#wSearch').focus(); $('#watched').scrollIntoView({ behavior: 'smooth' }); }
  });
  render();
  const wObs = new IntersectionObserver(en => {
    if (en[0].isIntersecting) { countUp($('#wTotal'), list.length); wObs.disconnect(); }
  }, { threshold: 0.3 });
  wObs.observe($('#watched'));

  /* ---------- Theme switcher ---------- */
  const themes = [
    { n: 'Neon', b: '#00d4ff', c: '#00ffee', p: '#b44fff', k: '#ff44cc' },
    { n: 'Sakura', b: '#ff7eb6', c: '#ffc2e0', p: '#c77dff', k: '#ff4d8d' },
    { n: 'Emerald', b: '#2bff9a', c: '#9dffd0', p: '#00b3ff', k: '#7dff4d' },
    { n: 'Sunset', b: '#ffb347', c: '#ffe08a', p: '#ff4d6d', k: '#ff8fab' }
  ];
  let ti = load('kazuTheme', 0);
  const applyTheme = () => {
    const t = themes[ti], s = document.documentElement.style;
    s.setProperty('--neon-blue', t.b); s.setProperty('--neon-cyan', t.c);
    s.setProperty('--neon-purple', t.p); s.setProperty('--neon-pink', t.k);
    s.setProperty('--glass-border', t.b + '2e');
    s.setProperty('--glow-blue', `0 0 20px ${t.b}88, 0 0 60px ${t.b}33`);
    s.setProperty('--glow-purple', `0 0 20px ${t.p}88, 0 0 60px ${t.p}33`);
    s.setProperty('--glow-pink', `0 0 20px ${t.k}88, 0 0 60px ${t.k}33`);
  };
  applyTheme();
  const tb = document.createElement('button');
  tb.className = 'fx-btn'; tb.id = 'themeBtn'; tb.textContent = '🎨'; tb.title = 'Ganti tema warna';
  tb.onclick = () => { ti = (ti + 1) % themes.length; save('kazuTheme', ti); applyTheme(); tb.title = 'Tema: ' + themes[ti].n; };
  const up = document.createElement('button');
  up.className = 'fx-btn'; up.id = 'toTop'; up.textContent = '↑'; up.title = 'Kembali ke atas';
  up.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  document.body.append(tb, up);
  window.addEventListener('scroll', () => up.classList.toggle('show', window.scrollY > 600), { passive: true });
})();
