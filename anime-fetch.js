/* Pengambil data anime (dipakai browser DAN build-data.js).
   AniList : poster, sinopsis, season, studio, author, genre, karakter (batch -> cepat)
   TVmaze  : judul + rating per episode (tanpa API key)
   Jikan   : skor MyAnimeList, rating episode, dan CADANGAN poster saat AniList menolak */
(function (g) {
  'use strict';
  const AL = 'https://graphql.anilist.co', JK = 'https://api.jikan.moe/v4', TV = 'https://api.tvmaze.com';
  /* AniList: maks. 30 request/menit -> jeda 2,1 detik. Jikan: maks. 60/menit. */
  const GAPS = { al: 2100, jk: 1100, tv: 500 }, CFG = { cool: 61000 };
  const IN_BROWSER = typeof document !== 'undefined';
  const HEAD = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const ALIAS = { Uchimusumw: 'Uchi no Musume no Tame naraba, Ore wa Moshikashitara Maou mo Taoseru kamo Shirenai' };
  const query = t => (ALIAS[t] || t).replace(/\.+$/, '');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const lanes = {};
  const enqueue = (fn, hi, k = 'al') => new Promise((res, rej) => {
    const L = lanes[k] || (lanes[k] = { q: [], busy: false, last: 0 }), j = { fn, res, rej };
    hi ? L.q.unshift(j) : L.q.push(j); pump(L, k);
  });
  async function pump(L, k) {
    if (L.busy) return; L.busy = true;
    while (L.q.length) {
      const j = L.q.shift(); await sleep(Math.max(0, L.last + GAPS[k] - Date.now())); L.last = Date.now();
      try { j.res(await j.fn()); } catch (e) { j.rej(e); }
    }
    L.busy = false;
  }
  const fail = (message, status, wait) => Object.assign(new Error(message), { status, wait });
  async function http(url, opts = {}, { tries = 3, timeout = 15000, partial = false } = {}) {
    let err;
    for (let i = 0; i < tries; i++) {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeout);
      try {
        const r = await fetch(url, { ...opts, signal: ac.signal });
        if (r.ok) return await r.json();
        if (partial) { const j = await r.json().catch(() => null); if (j && j.data && Object.values(j.data).some(Boolean)) return j; }
        const ra = +(r.headers && r.headers.get('Retry-After'));
        err = fail('HTTP ' + r.status, r.status, ra ? ra * 1000 : 0);
        if (r.status < 500) break; /* 4xx (termasuk 429) jangan langsung diulang */
      } catch (e) { err = e; }
      finally { clearTimeout(t); }
      if (i < tries - 1) await sleep(800 * (i + 1));
    }
    throw err;
  }

  const BASE = `id idMal format episodes seasonYear title{romaji english} startDate{year month day} endDate{year month day} status genres
    tags{name rank isMediaSpoiler} averageScore popularity description(asHtml:false) coverImage{large extraLarge} studios(isMain:true){nodes{name}} duration`;
  const FULL = BASE + ` streamingEpisodes{title} staff(perPage:12){edges{role node{name{full}}}}
    characters(role:MAIN,sort:FAVOURITES_DESC,perPage:4){nodes{name{full} image{large} description(asHtml:false)}} relations{edges{relationType node{id format}}}`;
  const alQuery = (n, kind, fields) => {
    const decl = Array.from({ length: n }, (_, i) => `$v${i}:${kind}`).join(',');
    return `query(${decl}){${Array.from({ length: n }, (_, i) => `a${i}:Media(${kind === 'Int' ? 'id' : 'search'}:$v${i},type:ANIME){${fields}}`).join(' ')}}`;
  };

  /* Kalau kena limit, semua request AniList ditahan dulu sampai coolUntil */
  let coolUntil = 0;
  const limited = e => !e.status || e.status === 429 || e.status === 403 || e.status >= 500;
  async function alPost(body, hi) {
    return enqueue(async () => {
      if (Date.now() < coolUntil) throw fail('AniList sedang dibatasi', 429);
      try { return await http(AL, { method: 'POST', headers: HEAD, body }, { tries: 2, partial: true }); }
      catch (e) {
        /* di browser, 429 bisa muncul sebagai error jaringan tanpa status */
        if (limited(e)) coolUntil = Date.now() + (e.wait || CFG.cool);
        throw e;
      }
    }, hi, 'al');
  }
  const cooled = () => sleep(Math.max(0, coolUntil - Date.now()));
  async function batch(vals, kind, fields, hi) {
    if (!vals.length) return [];
    const vars = {}; vals.forEach((v, i) => vars['v' + i] = v);
    try {
      const r = await alPost(JSON.stringify({ query: alQuery(vals.length, kind, fields), variables: vars }), hi);
      return vals.map((_, i) => (r.data && r.data['a' + i]) || null);
    } catch (e) {
      if (limited(e)) throw e;
      /* 400/404: satu judul bermasalah / query terlalu besar -> pecah dua agar yang lain tetap termuat */
      if (vals.length === 1) { if (e.status === 404) return [null]; throw e; }
      const h = Math.ceil(vals.length / 2);
      return [...await batch(vals.slice(0, h), kind, fields, hi), ...await batch(vals.slice(h), kind, fields, hi)];
    }
  }
  /* build-data.js (Node) sabar menunggu limit; browser langsung diberi tahu */
  async function patientBatch(...args) {
    for (let i = 0; ; i++) {
      try { return await batch(...args); }
      catch (e) { if (IN_BROWSER || i >= 4 || !limited(e)) throw e; await cooled(); }
    }
  }

  const clean = s => (s || '').replace(/~![\s\S]*?!~/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/__|\*\*/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => d && d.year ? (d.month ? MON[d.month - 1] + ' ' : '') + d.year : '?';
  const sk = m => ((m.startDate && m.startDate.year) || 9999) * 100 + ((m.startDate && m.startDate.month) || 0);
  function norm(m) {
    const tags = (m.tags || []).filter(x => x.rank >= 50 && !x.isMediaSpoiler).map(x => x.name);
    const author = ((m.staff && m.staff.edges) || []).filter(e => /original|story/i.test(e.role)).map(e => e.node.name.full);
    const sd = m.startDate || {}, seen = new Set();
    return {
      id: m.id, mal: m.idMal, title: m.title.romaji, en: m.title.english, type: m.format, img: m.coverImage && m.coverImage.large, big: m.coverImage && m.coverImage.extraLarge,
      syn: clean(m.description).slice(0, 1200), eps: m.episodes, aired: `${fd(m.startDate)} – ${m.status === 'RELEASING' ? 'sekarang' : fd(m.endDate)}`,
      start: sd.year ? `${sd.year}-${String(sd.month || 1).padStart(2, '0')}-${String(sd.day || 1).padStart(2, '0')}` : '',
      year: m.seasonYear || sd.year, dur: m.duration ? m.duration + ' menit/ep' : '',
      status: { FINISHED: 'Selesai tayang', RELEASING: 'Sedang tayang', NOT_YET_RELEASED: 'Belum tayang', CANCELLED: 'Dibatalkan' }[m.status] || m.status,
      genres: [...new Set([...(m.genres || []), ...tags])], studios: ((m.studios && m.studios.nodes) || []).map(n => n.name), author: [...new Set(author)].join(', '),
      al: m.averageScore, pop: m.popularity, score: null, by: null, rank: null, scoreDone: false, ep: null, epDone: false,
      se: (m.streamingEpisodes || []).map(x => { const k = /^(?:Episode\s*)?(\d+)\s*[-–:.]\s*(.+)$/i.exec(x.title || ''); return k && !seen.has(k[1]) && seen.add(k[1]) ? { n: +k[1], t: k[2], r: null } : null; }).filter(Boolean),
      chars: ((m.characters && m.characters.nodes) || []).map(c => ({ name: c.name.full, img: c.image && c.image.large, about: clean(c.description).replace(/\s+/g, ' ').slice(0, 260) }))
    };
  }

  const tok = x => new Set((x || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 || /\d/.test(w)));
  const sim = (a, b) => { const A = tok(a), B = tok(b); let i = 0; A.forEach(w => B.has(w) && i++); return i / (A.size + B.size - i || 1); };

  /* ---- Cadangan: data dasar dari Jikan (MyAnimeList) ---- */
  async function jikanLight(title, hi) {
    const q = query(title);
    const r = await enqueue(() => http(`${JK}/anime?q=${encodeURIComponent(q)}&limit=5`, {}, { tries: 1, timeout: 8000 }), hi, 'jk');
    const list = r.data || []; if (!list.length) return null;
    const rate = d => Math.max(sim(d.title, q), sim(d.title_english, q));
    const d = list.reduce((a, b) => rate(b) > rate(a) ? b : a);
    const im = (d.images && d.images.jpg) || {}, from = (d.aired && d.aired.from) || '';
    const season = {
      id: 'j' + d.mal_id, mal: d.mal_id, title: d.title, en: d.title_english, type: d.type, img: im.large_image_url || im.image_url, big: im.large_image_url,
      syn: (d.synopsis || '').slice(0, 1200), eps: d.episodes, aired: (d.aired && d.aired.string) || '', start: from.slice(0, 10),
      year: d.year || +from.slice(0, 4) || null, dur: d.duration || '', status: d.status,
      genres: [...(d.genres || []), ...(d.themes || []), ...(d.demographics || [])].map(x => x.name),
      studios: (d.studios || []).map(x => x.name), author: '', al: null, pop: null,
      score: d.score, by: d.scored_by, rank: d.rank, scoreDone: true, ep: null, epDone: false, se: [], chars: []
    };
    return { main: season.id, seasons: [season], full: false };
  }

  const wrap = m => m ? { main: m.id, seasons: [norm(m)], full: false } : null;
  const alLight = async (titles, hi) => (await patientBatch(titles.map(query), 'String', BASE, hi)).map(wrap);

  /* Cepat: banyak judul sekaligus. Dipecah per 8 judul. */
  async function lightChunk(titles, hi) {
    try { return await alLight(titles, hi); } catch (e) {}
    const out = titles.map(() => undefined); let errors = 0;
    for (let i = 0; i < titles.length && errors < 2; i++) {
      try { out[i] = await jikanLight(titles[i], hi); errors = 0; } catch (e) { errors++; }
    }
    const left = titles.map((_, i) => i).filter(i => !out[i]);
    if (left.length) { /* tunggu limit AniList selesai, lalu coba sekali lagi */
      await cooled();
      try { const again = await alLight(left.map(i => titles[i]), hi); left.forEach((i, k) => out[i] = again[k]); }
      catch (e) { if (!out.some(Boolean)) throw e; }
    }
    return out;
  }
  async function fetchLight(titles, o = {}) {
    const out = [];
    for (let i = 0; i < titles.length; i += 8) out.push(...await lightChunk(titles.slice(i, i + 8), o.hi));
    return out;
  }

  /* Lengkap: karakter, author, semua season (prekuel/sekuel) */
  async function fetchEntry(title, o = {}) {
    const first = (await patientBatch([query(title)], 'String', FULL, o.hi))[0]; if (!first) return null;
    const seen = new Map([[first.id, first]]); let front = [first], complete = true;
    while (front.length && seen.size < 8) {
      const ids = [];
      front.forEach(m => ((m.relations && m.relations.edges) || []).forEach(e => {
        const n = e.node;
        if (['PREQUEL', 'SEQUEL'].includes(e.relationType) && ['TV', 'ONA'].includes(n.format) && !seen.has(n.id) && !ids.includes(n.id)) ids.push(n.id);
      }));
      let got;
      try { got = (await patientBatch(ids.slice(0, Math.min(4, 8 - seen.size)), 'Int', FULL, o.hi)).filter(Boolean); }
      catch (e) { if (!IN_BROWSER) throw e; complete = false; break; } /* tampilkan yang sudah ada */
      got.forEach(m => seen.set(m.id, m)); front = got;
    }
    return { main: first.id, seasons: [...seen.values()].sort((a, b) => sk(a) - sk(b)).map(norm), full: true, partial: !complete };
  }

  /* ---- Skor MAL (Jikan) ---- */
  const once = { s: new WeakMap(), e: new WeakMap() };
  const run = (m, s, fn) => m.get(s) || m.set(s, fn()).get(s);
  const enrichScore = (s, o = {}) => run(once.s, s, async () => {
    if (!s.scoreDone && s.mal) {
      try { const d = (await enqueue(() => http(`${JK}/anime/${s.mal}`, {}, { tries: 1, timeout: 7000 }), o.hi, 'jk')).data; s.score = d.score; s.by = d.scored_by; s.rank = d.rank; } catch (e) {}
    }
    s.scoreDone = true; return s;
  });
  /* ---- Episode: judul + rating (TVmaze, lalu Jikan/AniList) ---- */
  const tvShows = {};
  async function tvEpisodes(s) {
    const names = [s.en, s.title].filter(Boolean);
    for (const nm of names) {
      let res; try { res = await enqueue(() => http(`${TV}/search/shows?q=${encodeURIComponent(nm)}`, {}, { tries: 2, timeout: 8000 }), true, 'tv'); } catch (e) { continue; }
      const hit = res.find(x => names.some(n => sim(x.show.name, n) >= .5)); if (!hit) continue;
      const id = hit.show.id;
      const all = await (tvShows[id] || (tvShows[id] = enqueue(() => http(`${TV}/shows/${id}/episodes`, {}, { tries: 2, timeout: 10000 }), true, 'tv')));
      const groups = {};
      all.filter(e => e.type === 'regular' && e.number != null).forEach(e => (groups[e.season] || (groups[e.season] = [])).push(e));
      const keys = Object.keys(groups); if (!keys.length) continue;
      let best = keys[0];
      if (s.start) {
        const t0 = new Date(s.start).getTime(); let bd = 1e18;
        keys.forEach(k => { const d = Math.abs(new Date(groups[k][0].airdate).getTime() - t0); if (d < bd) { bd = d; best = k; } });
        if (bd > 300 * 864e5) continue;
      }
      return groups[best].map(e => ({ n: e.number, t: e.name, r: (e.rating && e.rating.average) || null, d: e.airdate }));
    }
    return null;
  }
  async function jikanEpisodes(s) {
    if (!s.mal) return null;
    const r = await enqueue(() => http(`${JK}/anime/${s.mal}/episodes`, {}, { tries: 1, timeout: 7000 }), true, 'jk');
    return (r.data || []).map(e => ({ n: e.mal_id, t: e.title, r: e.score ? Math.round(e.score * 20) / 10 : null, d: e.aired }));
  }
  const enrichEpisodes = (s, o = {}) => run(once.e, s, async () => {
    if (!s.epDone) {
      const [T, J] = await Promise.all([tvEpisodes(s).catch(() => null), jikanEpisodes(s).catch(() => null)]);
      let L = T && T.length ? T : (J && J.length ? J : (s.se || []));
      if (T && J) { const m = new Map(J.map(e => [e.n, e])); L.forEach(e => { const j = m.get(e.n); if (j) { if (!e.r && j.r) e.r = j.r; if (!e.t && j.t) e.t = j.t; } }); }
      if (L === J && s.se && s.se.length) { const m = new Map(s.se.map(e => [e.n, e])); L.forEach(e => { if (!e.t && m.get(e.n)) e.t = m.get(e.n).t; }); }
      s.ep = L.map(e => ({ n: e.n, t: e.t || '', r: e.r || null, d: e.d || '' })); s.epDone = true;
    }
    return s;
  });
  const enrichSeason = async (s, o) => { await Promise.all([enrichScore(s, o), enrichEpisodes(s, o)]); return s; };
  const api = { fetchLight, fetchEntry, enrichScore, enrichEpisodes, enrichSeason, _test: { GAPS, CFG } };
  g.AnimeFetch = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
