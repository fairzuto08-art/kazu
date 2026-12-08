/* Pengambil data anime (dipakai browser DAN build-data.js).
   Sumber utama: AniList (sinopsis, season, studio, author, genre, karakter, poster).
   Tambahan best-effort: Jikan/MyAnimeList (skor MAL + rating per episode). */
(function (g) {
  'use strict';
  const AL = 'https://graphql.anilist.co', JK = 'https://api.jikan.moe/v4', GAP = 750;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const queue = []; let busy = false, last = 0;
  const enqueue = (fn, hi) => new Promise((res, rej) => { const j = { fn, res, rej }; hi ? queue.unshift(j) : queue.push(j); pump(); });
  async function pump() {
    if (busy) return; busy = true;
    while (queue.length) {
      const j = queue.shift(); await sleep(Math.max(0, last + GAP - Date.now())); last = Date.now();
      try { j.res(await j.fn()); } catch (e) { j.rej(e); }
    }
    busy = false;
  }
  async function http(url, opts = {}, { tries = 3, timeout = 15000 } = {}) {
    let err;
    for (let i = 0; i < tries; i++) {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), timeout);
      try {
        const r = await fetch(url, { ...opts, signal: ac.signal }); clearTimeout(t);
        if (r.status === 429) { await sleep(Math.min(30, +r.headers.get('Retry-After') || 5) * 1000); err = new Error('429'); continue; }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return await r.json();
      } catch (e) { clearTimeout(t); err = e; await sleep(800 * (i + 1)); }
    }
    throw err;
  }
  const FIELDS = `id idMal format episodes duration status seasonYear title{romaji english} startDate{year month day} endDate{year month day}
    genres tags{name rank isMediaSpoiler} averageScore popularity description(asHtml:false) coverImage{large extraLarge}
    studios(isMain:true){nodes{name}} staff(perPage:12){edges{role node{name{full}}}}
    characters(role:MAIN,sort:FAVOURITES_DESC,perPage:4){nodes{name{full} image{large} description(asHtml:false)}}
    relations{edges{relationType node{id format}}}`;
  const Q = `query($search:String,$id:Int){Media(search:$search,id:$id,type:ANIME){${FIELDS}}}`;
  const al = (vars, hi) => enqueue(() => http(AL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query: Q, variables: vars }) }), hi)
    .then(r => r.data && r.data.Media).catch(e => { if (/HTTP 404/.test(e.message)) return null; throw e; });
  const clean = s => (s || '').replace(/~![\s\S]*?!~/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/__|\*\*/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const fd = d => d && d.year ? (d.month ? MON[d.month - 1] + ' ' : '') + d.year : '?';
  const sk = m => (m.startDate.year || 9999) * 100 + (m.startDate.month || 0);
  function norm(m) {
    const tags = (m.tags || []).filter(x => x.rank >= 50 && !x.isMediaSpoiler).map(x => x.name);
    const author = (m.staff?.edges || []).filter(e => /original|story/i.test(e.role)).map(e => e.node.name.full);
    return {
      id: m.id, mal: m.idMal, title: m.title.romaji, en: m.title.english, type: m.format, img: m.coverImage?.large, big: m.coverImage?.extraLarge,
      syn: clean(m.description).slice(0, 1200), eps: m.episodes, aired: `${fd(m.startDate)} – ${m.status === 'RELEASING' ? 'sekarang' : fd(m.endDate)}`,
      year: m.seasonYear || m.startDate?.year, dur: m.duration ? m.duration + ' menit/ep' : '',
      status: { FINISHED: 'Selesai tayang', RELEASING: 'Sedang tayang', NOT_YET_RELEASED: 'Belum tayang', CANCELLED: 'Dibatalkan' }[m.status] || m.status,
      genres: [...new Set([...(m.genres || []), ...tags])], studios: (m.studios?.nodes || []).map(n => n.name), author: [...new Set(author)].join(', '),
      al: m.averageScore, pop: m.popularity, score: null, by: null, rank: null, epScores: null, enriched: false,
      chars: (m.characters?.nodes || []).map(c => ({ name: c.name.full, img: c.image?.large, about: clean(c.description).replace(/\s+/g, ' ').slice(0, 260) }))
    };
  }
  async function fetchEntry(title, o = {}) {
    const first = await al({ search: title.replace(/\.$/, '') }, o.hi); if (!first) return null;
    const seen = new Map([[first.id, first]]), todo = [first];
    while (todo.length && seen.size < 8) {
      const m = todo.shift();
      for (const e of m.relations?.edges || []) {
        const n = e.node;
        if (seen.size >= 8) break;
        if (!['PREQUEL', 'SEQUEL'].includes(e.relationType) || !['TV', 'ONA'].includes(n.format) || seen.has(n.id)) continue;
        const f = await al({ id: n.id }, o.hi); if (f) { seen.set(f.id, f); todo.push(f); }
      }
    }
    return { main: first.id, seasons: [...seen.values()].sort((a, b) => sk(a) - sk(b)).map(norm) };
  }
  async function enrichSeason(s, o = {}) {
    if (s.enriched) return s;
    if (s.mal) {
      const opt = { tries: 1, timeout: 8000 };
      try { const d = (await enqueue(() => http(`${JK}/anime/${s.mal}`, {}, opt), o.hi)).data; s.score = d.score; s.by = d.scored_by; s.rank = d.rank; } catch (e) {}
      try { s.epScores = ((await enqueue(() => http(`${JK}/anime/${s.mal}/episodes`, {}, opt), o.hi)).data || []).map(e => ({ n: e.mal_id, s: e.score, t: e.title })); } catch (e) {}
    }
    s.enriched = true; return s;
  }
  const api = { fetchEntry, enrichSeason };
  g.AnimeFetch = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
