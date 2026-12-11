/* Pengambil data anime (dipakai browser DAN build-data.js).
   AniList : poster, sinopsis, season, studio, author, genre, karakter (batch -> cepat)
   TVmaze  : judul + rating per episode (tanpa API key)
   Jikan   : skor MyAnimeList + rating episode MAL sebagai cadangan (best-effort) */
(function (g) {
  'use strict';
  const AL = 'https://graphql.anilist.co', JK = 'https://api.jikan.moe/v4', TV = 'https://api.tvmaze.com';
  const GAPS = { al: 800, jk: 420, tv: 300, om: 250 }, HEAD = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const ALIAS = { Uchimusumw: 'Uchi no Musume no Tame naraba, Ore wa Moshikashitara Maou mo Taoseru kamo Shirenai' };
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
  async function http(url, opts = {}, { tries = 3, timeout = 15000, partial = false } = {}) {
    let err;
    for (let i = 0; i < tries; i++) {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeout);
      try {
        const r = await fetch(url, { ...opts, signal: ac.signal }); clearTimeout(t);
        if (r.status === 429) { if (url.indexOf(AL) === 0) GAPS.al = 2200; await sleep(Math.min(30, +r.headers.get('Retry-After') || 5) * 1000); err = new Error('429'); continue; }
        if (!r.ok) { if (partial) { const j = await r.json().catch(() => null); if (j && j.data) return j; } throw new Error('HTTP ' + r.status); }
        return await r.json();
      } catch (e) { clearTimeout(t); err = e; if (/HTTP 4/.test(e.message)) break; await sleep(800 * (i + 1)); }
    }
    throw err;
  }
  const BASE = `id idMal format episodes seasonYear title{romaji english} startDate{year month day} endDate{year month day} status genres
    tags{name rank isMediaSpoiler} averageScore popularity coverImage{large extraLarge} studios(isMain:true){nodes{name}} duration`;
  const FULL = BASE + ` description(asHtml:false) streamingEpisodes{title} staff(perPage:12){edges{role node{name{full}}}}
    characters(role:MAIN,sort:FAVOURITES_DESC,perPage:4){nodes{name{full} image{large} description(asHtml:false)}} relations{edges{relationType node{id format}}}`;
  const alQuery = (n, kind, fields) => {
    const decl = Array.from({ length: n }, (_, i) => `$v${i}:${kind}`).join(',');
    return `query(${decl}){${Array.from({ length: n }, (_, i) => `a${i}:Media(${kind === 'Int' ? 'id' : 'search'}:$v${i},type:ANIME){${fields}}`).join(' ')}}`;
  };
  async function batch(vals, kind, fields, hi) {
    if (!vals.length) return [];
    const vars = {}; vals.forEach((v, i) => vars['v' + i] = v);
    const r = await enqueue(() => http(AL, { method: 'POST', headers: HEAD, body: JSON.stringify({ query: alQuery(vals.length, kind, fields), variables: vars }) }, { partial: true }), hi, 'al');
    return vals.map((_, i) => (r.data && r.data['a' + i]) || null);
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
  /* Cepat: banyak judul sekaligus dalam 1 request */
  async function fetchLight(titles, o = {}) {
    const res = await batch(titles.map(t => (ALIAS[t] || t).replace(/\.$/, '')), 'String', BASE + (o.desc ? ' description(asHtml:false)' : ''), o.hi);
    return res.map(m => m ? { main: m.id, seasons: [norm(m)], full: false } : null);
  }
  /* Lengkap: karakter, author, semua season (prekuel/sekuel) */
  async function fetchEntry(title, o = {}) {
    const first = (await batch([(ALIAS[title] || title).replace(/\.$/, '')], 'String', FULL, o.hi))[0]; if (!first) return null;
    const seen = new Map([[first.id, first]]); let front = [first];
    while (front.length && seen.size < 8) {
      const ids = [];
      front.forEach(m => ((m.relations && m.relations.edges) || []).forEach(e => {
        const n = e.node;
        if (['PREQUEL', 'SEQUEL'].includes(e.relationType) && ['TV', 'ONA'].includes(n.format) && !seen.has(n.id) && !ids.includes(n.id)) ids.push(n.id);
      }));
      const got = (await batch(ids.slice(0, 8 - seen.size), 'Int', FULL, o.hi)).filter(Boolean);
      got.forEach(m => seen.set(m.id, m)); front = got;
    }
    return { main: first.id, seasons: [...seen.values()].sort((a, b) => sk(a) - sk(b)).map(norm), full: true };
  }
  /* ---- Skor MAL (Jikan) ---- */
  const once = {}; const run = (k, fn) => once[k] || (once[k] = fn());
  const enrichScore = (s, o = {}) => run('s' + s.id, async () => {
    if (!s.scoreDone && s.mal) {
      try { const d = (await enqueue(() => http(`${JK}/anime/${s.mal}`, {}, { tries: 1, timeout: 7000 }), o.hi, 'jk')).data; s.score = d.score; s.by = d.scored_by; s.rank = d.rank; } catch (e) {}
    }
    s.scoreDone = true; return s;
  });
  /* ---- Episode: judul + rating (TVmaze, lalu Jikan/AniList) ---- */
  const tok = x => new Set((x || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 || /\d/.test(w)));
  const sim = (a, b) => { const A = tok(a), B = tok(b); let i = 0; A.forEach(w => B.has(w) && i++); return i / (A.size + B.size - i || 1); };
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
    const out = []; 
    const r = await enqueue(() => http(`${JK}/anime/${s.mal}/episodes`, {}, { tries: 1, timeout: 7000 }), true, 'jk');
    (r.data || []).forEach(e => out.push({ n: e.mal_id, t: e.title, r: e.score ? Math.round(e.score * 20) / 10 : null, d: e.aired }));
    return out;
  }
  /* ---- IMDb (via OMDb, perlu API key) ---- */
  const omSeasons = {};
  async function imdbEpisodes(s, key) {
    const names = [s.en, s.title].filter(Boolean); let d = null;
    for (const nm of names) {
      try {
        const r = await enqueue(() => http(`https://www.omdbapi.com/?apikey=${key}&type=series&t=${encodeURIComponent(nm)}`, {}, { tries: 1, timeout: 8000 }), true, 'om');
        if (r.Response === 'True' && names.some(n => sim(r.Title, n) >= .5)) { d = r; break; }
      } catch (e) {}
    }
    if (!d) return null;
    const num = v => v && v !== 'N/A' ? +String(v).replace(/,/g, '') : null;
    const out = { id: d.imdbID, rating: num(d.imdbRating), votes: num(d.imdbVotes), eps: [] };
    const total = Math.min(+d.totalSeasons || 0, 10);
    const seasons = await (omSeasons[d.imdbID] || (omSeasons[d.imdbID] = (async () => {
      const a = [];
      for (let k = 1; k <= total; k++) {
        try { const r = await enqueue(() => http(`https://www.omdbapi.com/?apikey=${key}&i=${d.imdbID}&Season=${k}`, {}, { tries: 1, timeout: 8000 }), true, 'om'); if (r.Response === 'True') a.push(r.Episodes || []); } catch (e) {}
      }
      return a;
    })()));
    let best = null;
    if (s.start) {
      const t0 = new Date(s.start).getTime(); let bd = 1e18;
      seasons.forEach(eps => { const f = eps.map(e => new Date(e.Released).getTime()).filter(x => x).sort((a, b) => a - b)[0]; if (f != null) { const dd = Math.abs(f - t0); if (dd < bd) { bd = dd; best = eps; } } });
      if (bd > 300 * 864e5) best = null;
    } else best = seasons[0] || null;
    if (best) out.eps = best.map(e => ({ n: +e.Episode, t: e.Title, r: num(e.imdbRating), d: e.Released }));
    return out;
  }
  /* ---- Gabungkan semua sumber: tiap episode punya imdb / mal / tv ---- */
  const enrichEpisodes = (s, o = {}) => run('e' + s.id, async () => {
    if (!s.epDone) {
      const [T, J, I] = await Promise.all([tvEpisodes(s).catch(() => null), jikanEpisodes(s).catch(() => null), o.omdb ? imdbEpisodes(s, o.omdb).catch(() => null) : null]);
      const map = new Map();
      const add = (arr, k) => (arr || []).forEach(e => { const m = map.get(e.n) || { n: e.n, t: '', d: '' }; if (!m.t && e.t) m.t = e.t; if (!m.d && e.d) m.d = e.d; if (k && e.r) m[k] = e.r; map.set(e.n, m); });
      add(T, 'tv'); add(I && I.eps, 'imdb'); add(J, 'mal'); add(s.se, null);
      if (I) s.imdb = { id: I.id, rating: I.rating, votes: I.votes };
      s.ep = [...map.values()].sort((a, b) => a.n - b.n).map(e => ({ ...e, r: e.imdb || e.tv || e.mal || null }));
      s.epDone = true;
    }
    return s;
  });
  const enrichSeason = async (s, o) => { await Promise.all([enrichScore(s, o), enrichEpisodes(s, o)]); return s; };
  const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function toIdx(e, fav) {
    const s = e.seasons.find(x => x.id === e.main) || e.seasons[0], v = s.score || (s.al ? s.al / 10 : null);
    return { id: s.id, img: s.img, r: s.imgRemote || undefined, big: fav ? s.big : undefined, sc: v ? +(+v).toFixed(1) : null, y: s.year, g: s.genres, tp: s.type, eps: s.eps };
  }
  const api = { slug, toIdx, fetchLight, fetchEntry, enrichScore, enrichEpisodes, enrichSeason };
  g.AnimeFetch = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
