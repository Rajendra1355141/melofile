'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const time = s => !isFinite(s) || s <= 0 ? '0:00' : (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const count = (n, w = 'song') => n + ' ' + w + (n === 1 ? '' : 's');
const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;

/* ---------- Icons ---------- */
const P = {
  note: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-4 3.8-6 7.500-6s6.700 2 7.500 6"/>',
  list: '<path d="M4 6h11M4 11h11M4 16h6M15 19v-7l5-1"/><circle cx="13" cy="19" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', dots: '<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>', back: '<path d="M19 12H5m6-6-6 6 6 6"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  shuffle: '<path d="M3 7h3.500c4.500 0 6 10 10.500 10h4M3 17h3.500c1.700 0 3-1.500 4-3.200M14 9.500c.8-1.500 1.800-2.500 3-2.500h4M18.500 4.500 21 7l-2.500 2.500M18.500 14.500 21 17l-2.500 2.500"/>',
  repeat: '<path d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20m-3-3 3 3-3 3M20 13v1.500a3.500 3.500 0 0 1-3.500 3.500H4m3 3-3-3 3-3"/>',
  heart: '<path d="M12 20S4 15.200 4 9.300C4 6.700 6 5 8.100 5c1.700 0 3.100 1 3.900 2.500C12.800 6 14.200 5 15.900 5 18 5 20 6.700 20 9.300 20 15.200 12 20 12 20z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  next1: '<path d="M4 6h16M4 12h9M4 18h9M17 11v8l4-4z"/>', queue: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>', speed: '<path d="M5 18a9 9 0 1 1 14 0M12 14l4-5"/>',
  save: '<path d="M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 20h14"/>', folder: '<path d="M3 7V5h6l2 2.500h10V19H3z"/>', link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>',
  grip: '<path d="M5 9h14M5 15h14"/>', sort: '<path d="M7 5v14m-3-3 3 3 3-3M17 19V5m-3 3 3-3 3 3"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 7v6m-2-2 2 2 2-2"/>',
  image: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m5 17 5-5 4 4 2-2 4 4"/>', up: '<path d="M12 19V6m-5 5 5-5 5 5"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'
};
const F = { play: '<path d="M7 4.500v15l13-7.500z"/>', pause: '<path d="M6 4.500h4v15H6zM14 4.500h4v15h-4z"/>', next: '<path d="M5 5v14l10-7zM16.500 5H19v14h-2.500z"/>', prev: '<path d="M19 5v14L9 12zM5 5h2.500v14H5z"/>', heartf: P.heart };
const ic = n => F[n] ? `<svg class="i f" viewBox="0 0 24 24" aria-hidden="true" stroke-width="1">${F[n]}</svg>` : `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const ib = (act, icon, label, x = '') => `<button class="ib ${x}" data-act="${act}" aria-label="${label}">${ic(icon)}</button>`;

/* ---------- Storage: everything stays in this phone's browser ---------- */
let db;
const openDB = () => new Promise((ok, no) => {
  const r = indexedDB.open('melofile', 1);
  r.onupgradeneeded = () => ['songs', 'playlists'].forEach(s => r.result.createObjectStore(s, { keyPath: 'id' })) || ['files', 'covers', 'kv'].forEach(s => r.result.createObjectStore(s));
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = (stores, mode, fn) => new Promise((ok, no) => {
  const t = db.transaction(stores, mode); let r;
  t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error('Storage error'));
  r = fn(...[].concat(stores).map(s => t.objectStore(s)));
});
const get = (s, k) => tx(s, 'readonly', o => o.get(k));
const all = s => tx(s, 'readonly', o => o.getAll());
const put = (s, v, k) => tx(s, 'readwrite', o => k === undefined ? o.put(v) : o.put(v, k));

let songs = new Map(), lists = [];
const S = { tab: 'songs', q: '', sort: 'added', sel: null, queue: [], base: [], i: -1, shuffle: false, repeat: 'off', speed: 1, sleep: null };
const songList = () => [...songs.values()];
const cur = () => songs.get(S.queue[S.i]);
const savePrefs = () => put('kv', { sort: S.sort, queue: S.queue, base: S.base, i: S.i, shuffle: S.shuffle, repeat: S.repeat, speed: S.speed, pos: audio.currentTime || 0 }, 'state').catch(() => {});

/* ---------- Covers ---------- */
const TONES = ['#f0442e', '#2f4858', '#e8a33d', '#3f6fd1', '#8a4f7d', '#2b2b2b', '#c2566b', '#4f8a8b'];
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
function art(seed) {
  const h = hash(seed), c = TONES[h % TONES.length];
  const bars = [0, 1, 2, 3, 4].map(k => { const n = 14 + (h >>> (k * 5 + 3)) % 30; return `<path d="M${26 + k * 12} ${50 - n / 2}v${n}"/>`; }).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${c}" d="M0 0h100v100H0z"/><g stroke="#fff" stroke-width="6" stroke-linecap="round">${bars}</g></svg>`;
}
const cv = (s, cls = '') => `<span class="cv ${cls}"${s?.cover ? ` data-cv="${esc(s.cover)}"` : ''}>${art(s ? s.album || s.title || s.name : '?')}</span>`;
const urls = new Map();
const coverURL = k => { if (!urls.has(k)) urls.set(k, get('covers', k).then(b => b ? URL.createObjectURL(b) : null).catch(() => null)); return urls.get(k); };
const eye = new IntersectionObserver(es => es.forEach(async e => {
  if (!e.isIntersecting) return; eye.unobserve(e.target);
  const u = await coverURL(e.target.dataset.cv); if (!u) return;
  const m = new Image(); m.alt = ''; m.src = u; e.target.append(m);
}), { rootMargin: '300px' });
const hydrate = el => el.querySelectorAll('[data-cv]').forEach(x => eye.observe(x));
async function saveCover(blob) {
  try {
    const b = await createImageBitmap(blob), k = Math.min(1, 640 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.max(1, b.width * k); c.height = Math.max(1, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const out = await new Promise(r => c.toBlob(r, 'image/jpeg', .86));
    const u = new Uint8Array(await out.arrayBuffer()); let h = 5381; for (const x of u) h = ((h * 33) ^ x) >>> 0;
    const key = 'c' + h.toString(36) + u.length.toString(36);
    await put('covers', out, key); urls.delete(key); return key;
  } catch { return ''; }
}

/* ---------- Layers: the phone's Back button closes the top one ---------- */
const layers = []; let popped = null;
history.replaceState({ d: 0 }, '');
addEventListener('popstate', e => {
  const d = e.state?.d || 0;
  while (layers.length > d) { const l = layers.pop(); l.el.remove(); l.off?.(); }
  popped?.(); popped = null;
});
function draw(l) { const y = l.el.scrollTop, f = l.el.firstElementChild, yy = f?.scrollTop || 0; const h = l.html(); if (h == null) return; l.el.innerHTML = '<div>' + h + '</div>'; l.el.scrollTop = y; if (yy) l.el.firstElementChild.scrollTop = yy; hydrate(l.el); l.after?.(l.el); }
function push(kind, html, o = {}) {
  const el = document.createElement('div'); el.className = kind;
  if (kind !== 'page') { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); }
  const l = { kind, el, html, ...o }; layers.push(l); $('#layers').append(el);
  history.pushState({ d: layers.length }, ''); draw(l); return l;
}
const pop = (n = 1) => new Promise(r => { n = Math.min(n, layers.length); if (!n) return r(); popped = r; history.go(-n); });
const swap = (html, o = {}) => { const l = layers.at(-1); l.off?.(); l.off = null; l.after = null; Object.assign(l, { html }, o); l.el.scrollTop = 0; l.el.innerHTML = ''; draw(l); };
const sheet = (html, o) => layers.at(-1)?.kind === 'sheet' ? swap(html, o) : push('sheet', html, o);
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('v'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('v'), 2800); };

/* ---------- Library views ---------- */
const TABS = [['songs', 'Songs', 'note'], ['albums', 'Albums', 'disc'], ['artists', 'Artists', 'person'], ['playlists', 'Playlists', 'list']];
const SORTS = { added: 'Newest first', title: 'Title', artist: 'Artist', album: 'Album', plays: 'Most played', dur: 'Length' };
const SMART = { fav: ['Favourites', 'heart'], recent: ['Recently played', 'clock'], top: ['Most played', 'up'] };
const ctx = {};              // list name -> song ids shown, so a tap knows what to queue
const artistOf = s => s.artist || 'Unknown artist', albumOf = s => s.album || 'Unknown album';
const sorters = { added: (a, b) => b.added - a.added || b.n - a.n, title: (a, b) => cmp(a.title, b.title), artist: (a, b) => cmp(artistOf(a), artistOf(b)) || cmp(a.title, b.title), album: (a, b) => cmp(albumOf(a), albumOf(b)) || a.track - b.track || cmp(a.title, b.title), plays: (a, b) => (b.plays || 0) - (a.plays || 0) || cmp(a.title, b.title), dur: (a, b) => (b.dur || 0) - (a.dur || 0) };
const hit = (s, q) => !q || (s.title + ' ' + s.artist + ' ' + s.album + ' ' + s.genre).toLowerCase().includes(q);
const query = () => S.q.trim().toLowerCase();

function row(s, o = {}) {
  const sel = S.sel && !o.grip, on = S.sel?.has(s.id);
  return `<li class="row${s.id === cur()?.id ? ' now' : ''}${sel && on ? ' sel' : ''}" data-id="${s.id}"${sel ? ` aria-selected="${on}"` : ''}>
${sel ? `<span class="tick">${ic('check')}</span>` : ''}${cv(s)}<button class="t" data-act="play" style="text-align:left"><b class="el">${esc(s.title)}</b><span class="mute el" style="display:block">${esc(artistOf(s))}${s.album && !o.short ? ' · ' + esc(s.album) : ''}</span></button>
<span class="d">${s.dur ? time(s.dur) : ''}</span>${sel ? '<span style="width:10px"></span>' : o.grip ? `<span class="ib grip" aria-label="Drag to reorder">${ic('grip')}</span>${ib('qdel', 'x', 'Remove from queue')}` : ib('menu', 'dots', 'More options for ' + esc(s.title))}</li>`;
}
const rows = (name, arr, o) => { ctx[name] = arr.map(s => s.id); return `<ul data-list="${esc(name)}">${arr.map(s => row(s, o)).join('')}</ul>`; };
const playBtns = `<button class="btn p" data-act="playall">${ic('play')}Play</button><button class="btn" data-act="shufall">${ic('shuffle')}Shuffle</button>`;

function groups(key) {
  const m = new Map();
  for (const s of songList()) { const n = key === 'album' ? albumOf(s) : artistOf(s), k = n.toLowerCase(); if (!m.has(k)) m.set(k, { k, name: n, songs: [] }); m.get(k).songs.push(s); }
  return [...m.values()].sort((a, b) => cmp(a.name, b.name));
}
const LOGO = '<svg class="logo" viewBox="88 116 336 280" aria-hidden="true"><g stroke="var(--red)" stroke-width="40" stroke-linecap="round"><path d="M128 156v200M192 204v104M256 252v104M320 204v104M384 156v200"/></g></svg>';
let installEvt = null;
const installed = () => matchMedia('(display-mode: standalone)').matches;

const views = {
  songs() {
    if (!songs.size) return `<div class="empty">${LOGO}<h2>Add your first songs</h2><p>Pick audio files from your phone. They stay on this phone and play without internet.</p><button class="btn p" data-act="pick">${ic('plus')}Choose songs</button><button class="btn" data-act="add">Other ways to add</button></div>`;
    const a = songList().filter(s => hit(s, query())).sort(sorters[S.sort]);
    return `<div class="tools">${a.length ? playBtns : ''}<button class="sort" data-act="sort">${ic('sort')}${SORTS[S.sort]}</button></div>` + (a.length ? rows('songs', a) : none());
  },
  albums() { return cards('album'); },
  artists() {
    const g = groups('artist').filter(x => x.name.toLowerCase().includes(query()));
    return g.length ? '<ul>' + g.map(x => `<li class="row" data-act="open" data-kind="artist" data-key="${esc(x.k)}">${cv({ ...(x.songs.find(s => s.cover) || x.songs[0]), album: x.name }, 'round')}<button class="t" style="text-align:left"><b class="el">${esc(x.name)}</b><span class="mute">${count(x.songs.length)}</span></button></li>`).join('') + '</ul>' : none();
  },
  playlists() {
    const q = query(), li = (kind, key, name, n, c) => `<li class="row" data-act="open" data-kind="${kind}" data-key="${esc(key)}">${c}<button class="t" style="text-align:left"><b class="el">${esc(name)}</b><span class="mute">${count(n)}</span></button></li>`;
    const mine = lists.filter(p => p.name.toLowerCase().includes(q));
    return `<div class="tools"><button class="btn p" data-act="newlist">${ic('plus')}New playlist</button></div><ul>`
      + Object.entries(SMART).filter(([, v]) => v[0].toLowerCase().includes(q)).map(([k, v]) => li('smart', k, v[0], pageSongs('smart', k).length, `<span class="cv" style="display:grid;place-items:center;color:var(--red)">${ic(v[1]).replace('<svg', '<svg style="position:static;width:24px;height:24px"')}</span>`)).join('')
      + mine.map(p => { const a = pageSongs('list', p.id); return li('list', p.id, p.name, a.length, cv({ ...(a.find(s => s.cover) || {}), album: p.name })); }).join('') + '</ul>';
  }
};
const none = () => songs.size ? `<div class="empty"><h2>Nothing found</h2><p>Try another word.</p></div>` : `<div class="empty">${LOGO}<h2>Nothing here yet</h2><p>Add songs and they get sorted here by themselves.</p><button class="btn p" data-act="pick">${ic('plus')}Choose songs</button></div>`;
const cards = () => { const g = groups('album').filter(x => (x.name + ' ' + x.songs[0].artist).toLowerCase().includes(query())); return g.length ? '<div class="grid">' + g.map(x => { const ar = new Set(x.songs.map(artistOf)); return `<button data-act="open" data-kind="album" data-key="${esc(x.k)}">${cv(x.songs.find(s => s.cover) || x.songs[0])}<b class="el">${esc(x.name)}</b><span class="mute el" style="display:block">${ar.size > 1 ? 'Various artists' : esc([...ar][0])}</span></button>`; }).join('') + '</div>' : none(); };

function pageSongs(kind, key) {
  if (kind === 'list') return (lists.find(p => p.id === key)?.songs || []).map(i => songs.get(i)).filter(Boolean);
  if (kind === 'smart') return key === 'fav' ? songList().filter(s => s.fav).sort(sorters.title) : key === 'top' ? songList().filter(s => s.plays).sort(sorters.plays).slice(0, 50) : songList().filter(s => s.last).sort((a, b) => b.last - a.last).slice(0, 50);
  const f = kind === 'album' ? albumOf : artistOf;
  return songList().filter(s => f(s).toLowerCase() === key).sort(sorters.album);
}
function openPage(kind, key) {
  const name = 'page:' + kind + ':' + key;
  const l = push('page', () => {
    const a = pageSongs(kind, key), pl = kind === 'list' && lists.find(p => p.id === key);
    if (kind === 'list' && !pl) return null;
    const title = pl ? pl.name : kind === 'smart' ? SMART[key][0] : a[0] ? (kind === 'album' ? albumOf(a[0]) : artistOf(a[0])) : 'Empty';
    const c = a.find(s => s.cover) || a[0];
    return `<div class="bar">${ib('back', 'back', 'Back')}<span></span>${kind === 'list' ? ib('listmenu', 'dots', 'Playlist options') : kind === 'smart' ? '' : ib('editpage', 'edit', 'Edit ' + kind)}</div>
<div class="hero">${cv({ ...c, album: title }, kind === 'artist' ? 'round' : '')}<div><h1>${esc(title)}</h1><p class="mute">${kind === 'album' && a[0] ? esc(new Set(a.map(artistOf)).size > 1 ? 'Various artists' : artistOf(a[0])) + ' · ' : ''}${count(a.length)}${a.length ? ' · ' + Math.max(1, Math.round(a.reduce((t, s) => t + (s.dur || 0), 0) / 60)) + ' min' : ''}</p></div></div>
<div class="tools">${a.length ? playBtns : ''}${kind === 'list' ? `<button class="btn" data-act="listadd" aria-label="Add songs">${ic('plus')}${a.length ? '' : 'Add songs'}</button>` : ''}</div>`
      + (a.length ? rows(name, a, { short: kind === 'album' }) : kind === 'smart' ? `<div class="empty"><h2>No songs yet</h2><p>${key === 'fav' ? 'Tap the heart on a song to keep it here.' : 'This fills up as you listen.'}</p></div>` : '');
  }, { page: { kind, key, name } });
  return l;
}

function header() {
  $('#top').innerHTML = S.sel ? `<div class="hd">${ib('selend', 'x', 'Stop selecting')}<h1 style="font-size:22px;padding-left:6px" id="seln"></h1><button class="btn" data-act="selall">Select all</button></div>`
    : `<div class="hd"><h1>${TABS.find(t => t[0] === S.tab)[1]}</h1>${ib('add', 'plus', 'Add songs')}${ib('more', 'dots', 'Menu')}</div><label class="find"${songs.size ? '' : ' hidden'}>${ic('search')}<input id="q" type="search" placeholder="Search ${S.tab}" value="${esc(S.q)}" aria-label="Search ${S.tab}" autocomplete="off" enterkeyhint="search"></label>`;
}
function tabs() {
  const n = S.sel?.size;
  $('#tabs').className = S.sel ? 'selbar' : '';
  $('#tabs').innerHTML = S.sel ? [['selplay', 'play', 'Play'], ['sellist', 'list', 'Add to list'], ['seledit', 'edit', 'Edit'], ['seldel', 'trash', 'Delete']].map(([a, i, t]) => `<button data-act="${a}"${n ? '' : ' disabled'}>${ic(i)}${t}</button>`).join('')
    : TABS.map(([k, t, i]) => `<button data-act="tab" data-tab="${k}"${k === S.tab ? ' aria-current="page"' : ''}>${ic(i)}${t}</button>`).join('');
  if (S.sel) $('#seln').textContent = n + ' selected';
}
// Shown only in a browser tab: once installed, Melofile opens full screen without the address bar.
let hideInstall = false;
const installCard = () => installed() || hideInstall || S.sel ? '' : `<div class="inst"><img src="icon-192.png" alt=""><div><b>Install Melofile</b>Opens full screen, like a normal app</div><button class="btn" data-act="install">Install</button>${ib('noinst', 'x', 'Hide')}</div>`;
function body(anim) { const m = $('#main'); m.innerHTML = `<div${anim ? ' class="in"' : ''}>` + installCard() + views[S.tab]() + '</div>'; hydrate(m); }
function refresh() { const y = $('#main').scrollTop; body(); $('#main').scrollTop = y; layers.forEach(l => l.kind !== 'sheet' && draw(l)); mini(); }
function full() { header(); tabs(); refresh(); }
const markNow = () => document.querySelectorAll('.row[data-id]').forEach(r => r.classList.toggle('now', r.dataset.id === cur()?.id));

/* ---------- Player ---------- */
const audio = $('#audio');
let ready = { id: null, url: null }, playURL = null, playId = null, counted = false, token = 0, resumeAt = 0;
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
const nextIndex = () => S.i + 1 < S.queue.length ? S.i + 1 : S.repeat === 'all' && S.queue.length ? 0 : -1;

async function prepare() {            // keep the next song loaded, so it can start while the screen is off
  const id = S.queue[nextIndex()];
  if (!id || id === ready.id || id === playId) return;
  const f = await get('files', id).catch(() => null);
  if (S.queue[nextIndex()] !== id) return;
  if (ready.url) URL.revokeObjectURL(ready.url);
  ready = f ? { id, url: URL.createObjectURL(f) } : { id: null, url: null };
}
function start(url, id, auto) {
  if (playURL && playURL !== url) URL.revokeObjectURL(playURL);
  playURL = url; playId = id; counted = false;
  audio.src = url; audio.defaultPlaybackRate = audio.playbackRate = S.speed;
  if (auto) audio.play().catch(e => { if (e.name === 'NotSupportedError') toast('This file could not be played'); });
}
async function load(i, auto = true) {
  const id = S.queue[i]; if (!id) return;
  S.i = i; const t = ++token; resumeAt = 0;
  if (ready.id === id) { const u = ready.url; ready = { id: null, url: null }; start(u, id, auto); }
  else {
    const f = await get('files', id).catch(() => null);
    if (t !== token) return;
    if (!f) return toast('Song file is missing');
    start(URL.createObjectURL(f), id, auto);
  }
  session(); mini(); markNow(); redrawPlayer(); prepare(); savePrefs();
}
function playList(ids, id, shuffled) {
  if (!ids.length) return;
  if (shuffled !== undefined) S.shuffle = shuffled;
  S.base = [...ids];
  if (S.shuffle) { const first = id || ids[Math.floor(Math.random() * ids.length)]; S.queue = [first, ...mix(ids.filter(x => x !== first))]; load(0); }
  else { S.queue = [...ids]; load(id ? ids.indexOf(id) : 0); }
}
function toggle() { if (!cur()) { const a = ctx.songs; return a?.length ? playList(a) : 0; } if (!audio.src || playId !== cur().id) return load(S.i); audio.paused ? audio.play().catch(() => {}) : audio.pause(); }
function next(user) {
  if (!user && S.repeat === 'one') { audio.currentTime = 0; counted = false; return audio.play(); }
  let n = nextIndex(); if (n < 0 && user) n = 0;
  if (n < 0) return savePrefs();
  if (S.queue[n] === playId) { S.i = n; audio.currentTime = 0; counted = false; return audio.play(); }
  load(n);
}
function prev() { if (audio.currentTime > 4 || S.i < 1) audio.currentTime = 0; else load(S.i - 1, true); }
function setShuffle() {
  S.shuffle = !S.shuffle; const id = S.queue[S.i];
  if (S.shuffle) { S.queue = id ? [id, ...mix(S.queue.filter(x => x !== id))] : mix(S.queue); S.i = id ? 0 : -1; }
  else { S.queue = S.base.filter(x => S.queue.includes(x)); S.i = S.queue.indexOf(id); }
  toast(S.shuffle ? 'Shuffle on' : 'Shuffle off'); redrawPlayer(); prepare(); savePrefs();
}
function enqueue(ids, soon) {
  ids = ids.filter(x => x !== cur()?.id); if (!ids.length) return;
  if (!cur()) return playList(ids);
  const id = cur().id;
  S.queue = S.queue.filter(x => !ids.includes(x)); S.i = S.queue.indexOf(id);
  soon ? S.queue.splice(S.i + 1, 0, ...ids) : S.queue.push(...ids);
  S.base = S.base.filter(x => !ids.includes(x)); soon ? S.base.splice(S.base.indexOf(id) + 1, 0, ...ids) : S.base.push(...ids);
  toast(soon ? 'Plays next' : 'Added to queue'); prepare(); savePrefs();
}
function dropFromQueue(ids) {
  const id = cur()?.id, was = !audio.paused, at = S.i;
  S.queue = S.queue.filter(x => !ids.includes(x)); S.base = S.base.filter(x => !ids.includes(x));
  if (id && ids.includes(id)) {
    if (S.queue.length) load(Math.min(at, S.queue.length - 1), was);
    else { audio.pause(); audio.removeAttribute('src'); audio.load(); S.i = -1; playId = null; }
  } else S.i = S.queue.indexOf(id);
  prepare(); savePrefs();
}

function mini() {
  const s = cur(), m = $('#mini'); m.hidden = !s || !!S.sel; if (!s) return;
  m.innerHTML = `<i></i><button class="open" data-act="player" aria-label="Open player">${cv(s)}<span style="flex:1"><b class="el">${esc(s.title)}</b><span class="mute el" style="display:block">${esc(artistOf(s))}</span></span></button>${ib('toggle', audio.paused ? 'play' : 'pause', audio.paused ? 'Play' : 'Pause')}${ib('next', 'next', 'Next song')}`;
  hydrate(m); tick();
}
function redrawPlayer() { const l = layers.find(x => x.kind === 'player'); if (l) draw(l); }
function openPlayer() {
  push('player', () => {
    const s = cur(); if (!s) return '<div class="bar">' + ib('back', 'down', 'Close player') + '</div><div class="empty"><h2>Nothing playing</h2></div>';
    return `<div class="bar">${ib('back', 'down', 'Close player')}<span class="mute">${S.i + 1} of ${S.queue.length}</span>${ib('nowmenu', 'dots', 'Song options')}</div>
<div class="art">${cv(s)}</div>
<div class="ttl"><div><h1>${esc(s.title)}</h1><p class="mute el">${esc(artistOf(s))}${s.album ? ' · ' + esc(s.album) : ''}</p></div>${ib('nowfav', s.fav ? 'heartf' : 'heart', s.fav ? 'Remove from favourites' : 'Add to favourites', s.fav ? 'on' : '')}</div>
<input type="range" id="seek" min="0" max="1000" value="0" aria-label="Seek"><div class="tm mute"><span id="t0">0:00</span><span id="t1">${time(s.dur)}</span></div>
<div class="ctl">${ib('shuffle', 'shuffle', 'Shuffle', S.shuffle ? 'on' : '')}${ib('prev', 'prev', 'Previous song')}${ib('toggle', audio.paused ? 'play' : 'pause', audio.paused ? 'Play' : 'Pause', 'big')}${ib('next', 'next', 'Next song')}${ib('repeat', 'repeat', 'Repeat: ' + S.repeat, S.repeat === 'off' ? '' : S.repeat === 'one' ? 'on one' : 'on')}</div>
<div class="ext"><button data-act="speed" class="${S.speed !== 1 ? 'on' : ''}">${ic('speed')}${S.speed}×</button><button data-act="sleep" class="${S.sleep ? 'on' : ''}">${ic('moon')}<span id="slp">Sleep</span></button><button data-act="queue">${ic('queue')}Queue</button></div>`;
  }, { after: tick });
}
let seeking = false;
function tick() {
  const d = isFinite(audio.duration) && audio.duration || cur()?.dur || 0, t = seeking ? $('#seek').value / 1000 * d : audio.currentTime || resumeAt, k = d ? t / d * 100 : 0;
  const bar = $('#mini i'); if (bar) bar.style.width = k + '%';
  const s = $('#seek'); if (s) { if (!seeking) s.value = k * 10; s.style.setProperty('--v', k + '%'); $('#t0').textContent = time(t); $('#t1').textContent = time(d);
    $('#slp').textContent = !S.sleep ? 'Sleep' : S.sleep === 'end' ? 'After song' : Math.max(1, Math.ceil((S.sleep - Date.now()) / 60000)) + ' min'; }
}
function playState() {
  const p = audio.paused; document.querySelectorAll('[data-act=toggle]').forEach(b => { b.innerHTML = ic(p ? 'play' : 'pause'); b.setAttribute('aria-label', p ? 'Play' : 'Pause'); });
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = p ? 'paused' : 'playing';
}
let lastSave = 0;
audio.addEventListener('timeupdate', () => {
  tick(); const s = cur();
  if (S.sleep && S.sleep !== 'end' && Date.now() >= S.sleep) { S.sleep = null; audio.pause(); toast('Sleep timer finished'); redrawPlayer(); }
  if (s && s.id === playId && !counted && audio.currentTime > Math.min(20, (audio.duration || 40) / 2)) { counted = true; s.plays = (s.plays || 0) + 1; s.last = Date.now(); put('songs', s); }
  if (Date.now() - lastSave > 5000) { lastSave = Date.now(); savePrefs(); }
});
audio.addEventListener('ended', () => { if (S.sleep === 'end') { S.sleep = null; redrawPlayer(); return; } next(false); });
audio.addEventListener('play', playState);
audio.addEventListener('pause', () => { playState(); savePrefs(); });
audio.addEventListener('loadedmetadata', () => { if (resumeAt) { audio.currentTime = resumeAt; resumeAt = 0; } const s = cur(); if (s && s.id === playId && !s.dur && isFinite(audio.duration)) { s.dur = audio.duration; put('songs', s); } posState(); tick(); });
audio.addEventListener('seeked', posState); audio.addEventListener('ratechange', posState);
audio.addEventListener('error', () => { if (audio.getAttribute('src')) toast('This file could not be played'); });
function posState() { try { if (isFinite(audio.duration)) navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate, position: Math.min(audio.currentTime, audio.duration) }); } catch { } }
async function session() {            // lock screen and notification controls
  const s = cur(); if (!s || !('mediaSession' in navigator)) return;
  const m = { title: s.title, artist: artistOf(s), album: s.album };
  navigator.mediaSession.metadata = new MediaMetadata({ ...m, artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
  if (s.cover) { const u = await coverURL(s.cover); if (u && cur() === s) navigator.mediaSession.metadata = new MediaMetadata({ ...m, artwork: [{ src: u, sizes: '640x640', type: 'image/jpeg' }] }); }
}
if ('mediaSession' in navigator) for (const [k, f] of Object.entries({ play: () => toggle(), pause: () => audio.pause(), nexttrack: () => next(true), previoustrack: prev, seekto: d => { audio.currentTime = d.seekTime; }, seekbackward: () => { audio.currentTime -= 10; }, seekforward: () => { audio.currentTime += 10; } })) try { navigator.mediaSession.setActionHandler(k, f); } catch { }

/* ---------- Adding songs ---------- */
const AUDIO = /\.(mp3|m4a|aac|flac|ogg|oga|opus|wav|weba|webm|amr|3gp|mp4)$/i;
const probe = f => new Promise(r => { const a = new Audio(), u = URL.createObjectURL(f), end = v => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); r(v); }; const t = setTimeout(() => end(0), 6000); a.preload = 'metadata'; a.onloadedmetadata = () => end(isFinite(a.duration) ? a.duration : 0); a.onerror = () => end(-1); a.src = u; });
let importing = false;
// Names are compared without brackets, site names, track numbers and punctuation.
const plain = t => String(t || '').toLowerCase().normalize('NFKC').replace(/\.(mp3|m4a|aac|flac|ogg|oga|opus|wav|weba|webm)$/, '').replace(/[([{][^)\]}]*[)\]}]/g, ' ').replace(/\b[\w-]+\.(com|in|net|org|co|info|se|pk|cc)\b/g, ' ').replace(/^\s*\d{1,3}[\s.\-_]+(?=\D)/, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
async function sameBytes(a, b) {
  const [x, y] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map(v => new Uint8Array(v));
  return x.length === y.length && x.every((v, i) => v === y[i]);
}
async function sameFile(copy) {          // the very same file, even if it was renamed
  for (const s of songList()) if (s.size === copy.size) { const f = await get('files', s.id).catch(() => null); if (f && await sameBytes(f, copy)) return s; }
}
function sameSong(title, artist, file, dur) {   // the same song from another place: name matches and length is within 2 seconds
  const t = plain(title), n = plain(file), a = plain(artist); if (!dur) return;
  return songList().find(s => {
    if (!s.dur || Math.abs(s.dur - dur) > 2) return false;
    const st = plain(s.title), sa = plain(s.artist);
    if (t && t === st) return !a || !sa || a.includes(sa) || sa.includes(a);
    return !!n && n === plain(s.file);
  });
}
function repeatedSheet(reps, toList) {
  const chosen = new Set(), one = reps.length === 1;
  sheet(() => `<h2>${one ? 'Repeated song' : count(reps.length, 'repeated song')}</h2><p class="mute">${one ? 'This song is' : 'These songs are'} already in Melofile, so ${one ? 'it was' : 'they were'} not added again. Tap ${one ? 'it' : 'any'} to add a second copy.</p><ul id="rl">${reps.map((x, i) => `<li class="row" data-rep="${i}" style="height:auto"><span class="tick">${ic('check')}</span>${cv(songs.get(x.same))}<span class="t"><b class="el">${esc(x.title)}</b><span class="mute el" style="display:block">${x.exact ? 'Same file as' : 'Same name and length as'} “${esc(songs.get(x.same)?.title)}”</span></span></li>`).join('')}</ul><div class="acts" style="position:sticky;bottom:0;padding:10px 20px 0;background:var(--up)"><button class="btn p" id="rk">OK, skip</button></div>`, {
    after(el) {
      const b = el.querySelector('#rk');
      el.querySelector('#rl').onclick = e => { const r = e.target.closest('[data-rep]'); if (!r) return; const i = +r.dataset.rep; chosen.has(i) ? chosen.delete(i) : chosen.add(i); r.classList.toggle('sel', chosen.has(i)); b.textContent = chosen.size ? 'Add ' + count(chosen.size) + ' again' : 'OK, skip'; };
      b.onclick = async () => { await pop(); if (chosen.size) importFiles([...chosen].map(i => reps[i].f), toList, true); };
    }
  });
}
async function importFiles(files, toList, again) {
  files = [...files].filter(f => /^audio\//.test(f.type) || AUDIO.test(f.name));
  if (!files.length) return toast('No audio files found');
  if (importing) return toast('Wait for the current import to finish');
  importing = true; navigator.storage?.persist?.().catch(() => {});
  let added = [], bad = 0, fullUp = false; const reps = [];
  const repeat = (f, s, title, exact) => { reps.push({ f, same: s.id, title, exact }); added.push(s.id); };
  if (layers.at(-1)?.kind === 'sheet') await pop();
  const l = push('sheet', () => `<h2>Adding songs</h2><p class="mute" id="ip">Starting</p><div class="prog"><i id="ib"></i></div>`, { lock: true });
  for (let i = 0; i < files.length; i++) {
    const f = files[i], p = l.el.querySelector('#ip');
    if (p) { p.textContent = `${i + 1} of ${files.length} · ${f.name}`; l.el.querySelector('#ib').style.width = i / files.length * 100 + '%'; }
    const nice = f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim() || 'Untitled';
    const same = !again && songList().find(s => s.file === f.name && s.size === f.size);
    if (same) { repeat(f, same, same.title, true); continue; }
    try {
      const copy = new Blob([await f.arrayBuffer()], { type: f.type || 'audio/mpeg' });
      const twin = !again && await sameFile(copy); if (twin) { repeat(f, twin, nice, true); continue; }
      const dur = await probe(copy); if (dur < 0) { bad++; continue; }
      const t = await Tags.read(copy);
      const like = !again && sameSong(t.title || nice, t.artist, f.name, dur); if (like) { repeat(f, like, t.title || nice, false); continue; }
      const s = { id: uid(), title: t.title || nice, artist: t.artist || '', album: t.album || '', genre: t.genre || '', year: t.year || '', track: +t.track || 0, dur, cover: t.cover ? await saveCover(t.cover) : '', file: f.name, size: f.size, added: Date.now(), n: i, plays: 0, fav: false };
      await tx(['songs', 'files'], 'readwrite', (a, b) => { b.put(copy, s.id); return a.put(s); });
      songs.set(s.id, s); added.push(s.id);
    } catch (e) { if (e?.name === 'QuotaExceededError') { fullUp = true; break; } bad++; }
  }
  importing = false;
  if (layers.includes(l)) await pop(layers.length - layers.indexOf(l));
  if (toList && added.length) await addTo(toList, added, true);
  full();
  const n = added.length - reps.length;
  if (reps.length) repeatedSheet(reps, toList);
  toast(fullUp ? `Phone storage is full. ${count(n)} added.` : [n ? count(n) + ' added' : '', reps.length ? reps.length + ' repeated' : '', bad ? bad + ' could not be read' : ''].filter(Boolean).join(', '));
}
async function fromLink(url) {
  let u; try { u = new URL(url); } catch { return toast('That is not a valid link'); }
  toast('Downloading');
  try {
    const r = await fetch(u); if (!r.ok) throw 0;
    const b = await r.blob(), name = decodeURIComponent(u.pathname.split('/').pop() || 'Song');
    if (!/^audio\//.test(b.type) && !AUDIO.test(name)) return toast('That link is a web page, not an audio file');
    await importFiles([new File([b], name, { type: b.type })]);
  } catch { toast('This site blocks direct import. Download the file, then use Choose songs.'); }
}
async function fromShare() {
  const q = new URLSearchParams(location.search), asked = q.has('shared');
  if (asked) history.replaceState({ d: 0 }, '', './');
  if (!('caches' in window)) return;
  const c = await caches.open('melofile-share'), keys = await c.keys(), fs = [];
  if (!keys.length) { if (asked) toast('No songs arrived. Share them again, or use Choose songs.'); return; }
  for (const k of keys) { const r = await c.match(k); fs.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-name')), { type: r.headers.get('content-type') })); }
  await importFiles(fs);              // removed only after import, so closing the app midway loses nothing
  for (const k of keys) await c.delete(k);
  if (+q.get('lost')) toast(count(+q.get('lost')) + ' could not be received. Phone storage may be full.');
}

/* ---------- Editing ---------- */
const field = (n, label, v, x = '') => `<label>${label}<input name="${n}" id="f-${n}" value="${esc(v)}" autocomplete="off" ${x}></label>`;
const options = (id, k) => `<datalist id="${id}">${[...new Set(songList().map(s => s[k]).filter(Boolean))].sort(cmp).map(v => `<option value="${esc(v)}">`).join('')}</datalist>`;
function editSongs(ids, what) {
  const a = ids.map(i => songs.get(i)).filter(Boolean); if (!a.length) return;
  const one = a.length === 1 && !what, same = k => a.every(s => s[k] === a[0][k]) ? a[0][k] || '' : '', init = {};
  for (const k of ['title', 'artist', 'album', 'genre', 'year', 'track']) init[k] = String(same(k) || '');
  const mixed = k => a.some(s => s[k] !== a[0][k]) ? 'placeholder="Different values, leave empty to keep"' : '';
  let cover;                          // undefined: unchanged, null: removed, Blob: new
  sheet(() => `<h2>${one ? 'Edit song' : what ? 'Edit ' + what : 'Edit ' + count(a.length)}</h2><form id="ef" novalidate>
<div class="pic"><span id="pv">${cv(a.find(s => s.cover) || a[0])}</span><div><button type="button" class="btn" data-act="cover">${ic('image')}Change cover</button><button type="button" class="btn" data-act="nocover">Remove cover</button></div></div>
${one ? field('title', 'Song name', init.title, 'required') : ''}${field('artist', 'Artist', init.artist, 'list="dl-a" ' + mixed('artist'))}${field('album', 'Album', init.album, 'list="dl-b" ' + mixed('album'))}
${one ? '<div class="two">' + field('track', 'Track number', init.track, 'inputmode="numeric"') + field('year', 'Year', init.year, 'inputmode="numeric" maxlength="4"') + '</div>' : ''}${field('genre', 'Genre', init.genre, 'list="dl-g" ' + mixed('genre'))}
${one ? '' : field('strip', 'Remove this text from song names', '', 'placeholder="For example: (SongsSite.com)"')}
${options('dl-a', 'artist')}${options('dl-b', 'album')}${options('dl-g', 'genre')}
<div class="acts"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p">Save</button></div></form>`, {
    after(el) {
      const pv = el.querySelector('#pv .cv');
      el.querySelector('[data-act=cover]').onclick = e => { e.stopPropagation(); pickImage(b => { cover = b; pv.innerHTML = ''; const m = new Image(); m.alt = ''; m.src = URL.createObjectURL(b); pv.append(m); }); };
      el.querySelector('[data-act=nocover]').onclick = e => { e.stopPropagation(); cover = null; pv.innerHTML = art(a[0].album || a[0].title); };
      el.querySelector('#ef').onsubmit = async e => {
        e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), ch = {};
        for (const k in init) if (k in d && d[k].trim() !== init[k]) ch[k] = k === 'track' ? parseInt(d[k]) || 0 : d[k].trim();
        if (one && !d.title.trim()) return toast('Song name cannot be empty');
        if (cover !== undefined) { ch.cover = cover ? await saveCover(cover) : ''; if (cover && !ch.cover) return toast('That picture could not be read'); }
        const strip = (d.strip || '').trim();
        for (const s of a) { Object.assign(s, ch); if (strip) s.title = s.title.split(strip).join('').replace(/\s{2,}/g, ' ').replace(/^[\s\-_]+|[\s\-_]+$/g, '') || s.title; }
        try { await tx('songs', 'readwrite', o => { a.forEach(s => o.put(s)); }); } catch { return toast('Could not save'); }
        // An album or artist page follows its new name.
        for (const l of layers) if (l.page && (l.page.kind === 'album' && 'album' in ch || l.page.kind === 'artist' && 'artist' in ch) && !pageSongs(l.page.kind, l.page.key).length) l.gone = true;
        const gone = layers.findIndex(l => l.gone); await pop(gone < 0 ? 1 : layers.length - gone);
        if (S.sel) S.sel = null; full(); session(); toast('Saved');
      };
    }
  });
}
let onImage; const pickImage = f => { onImage = f; $('#pickimg').click(); };
const ask = (title, text, yes, fn) => sheet(() => `<h2>${esc(title)}</h2><p class="mute">${esc(text)}</p><div class="acts" style="padding:0 20px"><button class="btn" data-act="back">Cancel</button><button class="btn p" id="yes">${esc(yes)}</button></div>`, { after: el => { el.querySelector('#yes').onclick = fn; } });
const nameForm = (title, label, v, btn, fn) => sheet(() => `<h2>${esc(title)}</h2><form id="nf">${field('name', label, v, 'required maxlength="300"')}<div class="acts"><button type="button" class="btn" data-act="back">Cancel</button><button class="btn p">${btn}</button></div></form>`, { after: el => { const f = el.querySelector('form'); f.elements.name.focus(); f.onsubmit = e => { e.preventDefault(); const n = f.elements.name.value.trim(); if (n) fn(n); }; } });
function deleteSongs(ids) {
  const one = ids.length === 1;
  ask(one ? 'Delete this song?' : 'Delete ' + count(ids.length) + '?', 'It is removed from Melofile and its playlists. The original file on your phone is not touched.'.replace('It is', one ? 'It is' : 'They are').replace('its playlists', one ? 'its playlists' : 'their playlists').replace('file on your phone is', one ? 'file on your phone is' : 'files on your phone are'), 'Delete', async () => {
    const gone = ids.map(i => songs.get(i));
    await tx(['songs', 'files', 'playlists'], 'readwrite', (a, b, c) => { ids.forEach(i => { a.delete(i); b.delete(i); }); lists.forEach(p => { if (p.songs.some(x => ids.includes(x))) { p.songs = p.songs.filter(x => !ids.includes(x)); c.put(p); } }); });
    ids.forEach(i => songs.delete(i)); dropFromQueue(ids);
    const used = new Set(songList().map(s => s.cover)); gone.forEach(s => { if (s?.cover && !used.has(s.cover)) tx('covers', 'readwrite', o => o.delete(s.cover)); });
    await pop(); S.sel = null; full(); toast('Deleted');
  });
}

/* ---------- Playlists ---------- */
async function addTo(id, ids, quiet) { const p = lists.find(x => x.id === id), n = ids.filter(i => !p.songs.includes(i)); p.songs.push(...n); await put('playlists', p); if (!quiet) toast(n.length ? count(n.length) + ' added to ' + p.name : 'Already in ' + p.name); }
const newList = (ids, after) => nameForm('New playlist', 'Playlist name', '', 'Create', async n => { const p = { id: uid(), name: n, songs: ids || [], made: Date.now() }; lists.push(p); await put('playlists', p); await pop(); S.sel = null; full(); after ? after(p) : toast('Playlist created'); });
const chooseList = ids => sheet(() => `<h2>Add to playlist</h2><button class="mi" id="nl">${ic('plus')}<span>New playlist</span></button>` + lists.map(p => `<button class="mi" data-pl="${p.id}">${ic('list')}<span class="el">${esc(p.name)}</span><span class="mute" style="flex:none">${p.songs.length}</span></button>`).join(''), { after(el) { el.querySelector('#nl').onclick = () => newList(ids); el.querySelectorAll('[data-pl]').forEach(b => b.onclick = async () => { await addTo(b.dataset.pl, ids); await pop(); S.sel = null; full(); }); } });
function pickForList(pid) {
  const p = lists.find(x => x.id === pid), chosen = new Set(), left = songList().filter(s => !p.songs.includes(s.id)).sort(sorters.title);
  if (!left.length) return songs.size ? toast('All your songs are already in this playlist') : pickFiles(pid);
  sheet(() => `<h2>Add to ${esc(p.name)}</h2><div style="padding:0 20px"><label class="find">${ic('search')}<input id="pq" type="search" aria-label="Search songs" placeholder="Search songs"></label></div><ul id="pl" style="min-height:40dvh">${left.map(s => `<li class="row" data-pick="${s.id}"><span class="tick">${ic('check')}</span>${cv(s)}<span class="t"><b class="el">${esc(s.title)}</b><span class="mute el" style="display:block">${esc(artistOf(s))}</span></span></li>`).join('')}</ul><div class="acts" style="position:sticky;bottom:0;padding:10px 20px 0;background:var(--up)"><button class="btn p" id="pa" disabled>Add songs</button></div>`, {
    after(el) {
      el.querySelector('#pq').oninput = e => { const q = e.target.value.trim().toLowerCase(); el.querySelectorAll('[data-pick]').forEach(r => r.hidden = !hit(songs.get(r.dataset.pick), q)); };
      el.querySelector('#pl').onclick = e => { const r = e.target.closest('[data-pick]'); if (!r) return; const k = r.dataset.pick; chosen.has(k) ? chosen.delete(k) : chosen.add(k); r.classList.toggle('sel', chosen.has(k)); const b = el.querySelector('#pa'); b.disabled = !chosen.size; b.textContent = chosen.size ? 'Add ' + count(chosen.size) : 'Add songs'; };
      el.querySelector('#pa').onclick = async () => { await addTo(pid, [...chosen]); await pop(); full(); };
    }
  });
}

/* ---------- Sheets ---------- */
const item = (act, icon, text, x = '', extra = '') => `<button class="mi ${x}" data-act="${act}" ${extra}>${ic(icon)}<span>${text}</span></button>`;
let menuIds = [], menuPage = null;
function songMenu(id, page) {
  const s = songs.get(id); if (!s) return; menuIds = [id]; menuPage = page;
  sheet(() => `<div class="who">${cv(s)}<div><b class="el">${esc(s.title)}</b><span class="mute">${esc(artistOf(s))}</span></div></div>`
    + item('m-next', 'next1', 'Play next') + item('m-queue', 'queue', 'Add to queue') + item('m-list', 'list', 'Add to playlist') + item('m-fav', s.fav ? 'heartf' : 'heart', s.fav ? 'Remove from favourites' : 'Add to favourites', s.fav ? 'on' : '')
    + item('m-edit', 'edit', 'Edit name, artist, album, cover') + item('m-album', 'disc', 'Go to album') + item('m-artist', 'person', 'Go to artist') + item('m-save', 'save', 'Save to phone')
    + (page?.kind === 'list' ? item('m-out', 'x', 'Remove from this playlist') : '') + item('m-del', 'trash', 'Delete', 'bad'));
}
function queueSheet() {
  sheet(() => `<h2>Queue</h2><ul data-list="queue" id="ql">${S.queue.map(i => songs.get(i)).filter(Boolean).map(s => row(s, { grip: 1, short: 1 })).join('')}</ul>`, {
    after(el) { sortable(el.querySelector('#ql'), el.firstElementChild, ids => { const id = cur()?.id; S.queue = ids; if (!S.shuffle) S.base = [...ids]; S.i = ids.indexOf(id); prepare(); savePrefs(); }); const n = el.querySelector('.now'); if (n) el.firstElementChild.scrollTop = Math.max(0, n.offsetTop - 160); }
  });
}
function orderSheet(pid) {
  const p = lists.find(x => x.id === pid);
  sheet(() => `<h2>Change order</h2><ul id="ol">${pageSongs('list', pid).map(s => row(s, { grip: 1, short: 1 }).replace(/<button class="ib "[^]*$/, '</li>')).join('')}</ul><div class="acts" style="position:sticky;bottom:0;padding:10px 20px 0;background:var(--up)"><button class="btn p" data-act="back">Done</button></div>`, {
    after(el) { sortable(el.querySelector('#ol'), el.firstElementChild, async ids => { p.songs = ids; await put('playlists', p); refresh(); }); }
  });
}
const mid = p => { const r = p.getBoundingClientRect(); return r.top + r.height / 2; };
function sortable(ul, box, done) {
  ul.addEventListener('pointerdown', e => {
    const g = e.target.closest('.grip'); if (!g) return; e.preventDefault();
    const li = g.closest('li'); li.classList.add('drag'); let y = e.clientY, raf;
    const place = () => {
      const r = box.getBoundingClientRect(); if (y < r.top + 70) box.scrollTop -= 8; else if (y > r.bottom - 90) box.scrollTop += 8;
      let p; while ((p = li.previousElementSibling) && y < mid(p)) ul.insertBefore(li, p);
      while ((p = li.nextElementSibling) && y > mid(p)) ul.insertBefore(p, li);
      raf = requestAnimationFrame(place);
    };
    const mv = ev => { y = ev.clientY; }, up = () => { cancelAnimationFrame(raf); ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => document.removeEventListener(n, i ? up : mv)); li.classList.remove('drag'); done([...ul.children].map(x => x.dataset.id)); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); raf = requestAnimationFrame(place);
  });
}
const choose = (title, opts, now, fn) => sheet(() => `<h2>${title}</h2>` + opts.map(([v, t], k) => `<button class="mi${v === now ? ' on' : ''}" data-o="${k}"><span>${t}</span>${v === now ? ic('check') : ''}</button>`).join(''), { after: el => el.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => { const v = opts[b.dataset.o][0]; await pop(); fn(v); }) });
let intoList = null;
function pickFiles(pid) { intoList = pid || null; $('#pick').click(); }
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function saveSong(id) {
  const s = songs.get(id), f = await get('files', id), ext = (s.file.match(/\.[^.]+$/) || ['.mp3'])[0];
  const tagged = await Tags.writeMp3(f, s, s.cover ? await get('covers', s.cover) : null).catch(() => null);
  download(tagged || f, (s.artist ? s.title + ' - ' + s.artist : s.title).replace(/[\\/:*?"<>|]+/g, ' ').trim() + ext);
  toast(tagged ? 'Saved with your new details' : 'Saved with the new name');
}
async function restore(f) {
  try {
    const d = JSON.parse(await f.text()); if (d.app !== 'melofile') throw 0;
    const m = new Map(); let n = 0;
    for (const o of d.songs) { const s = songList().find(x => x.file === o.file && x.size === o.size); if (!s) continue; n++; m.set(o.id, s.id); for (const k of ['title', 'artist', 'album', 'genre', 'year', 'track', 'fav', 'plays', 'last']) if (k in o) s[k] = o[k]; await put('songs', s); }
    for (const p of d.playlists) { const ids = p.songs.map(i => m.get(i)).filter(Boolean), have = lists.find(x => x.name === p.name); if (have) await addTo(have.id, ids, true); else { const q = { id: uid(), name: String(p.name), songs: ids, made: Date.now() }; lists.push(q); await put('playlists', q); } }
    full(); toast(`Restored ${count(d.playlists.length, 'playlist')}, matched ${count(n)}`);
  } catch { toast('That is not a Melofile backup'); }
}

/* ---------- Taps ---------- */
const listOf = el => ctx[el.closest('[data-list]')?.dataset.list];
const topPage = () => layers.findLast(l => l.kind === 'page')?.page;
const pageIds = b => { const l = b.closest('.page'); return l ? ctx[layers.find(x => x.el === l).page.name] || [] : ctx.songs || []; };
const A = {
  tab(b) { S.tab = b.dataset.tab; S.q = ''; const go = () => { header(); tabs(); body(true); $('#main').scrollTop = 0; }; layers.length ? pop(layers.length).then(go) : go(); },
  back: () => pop(), pick: async () => pickFiles(),
  add() { sheet(() => '<h2>Add songs</h2>' + item('pick', 'note', 'Choose songs<br><span class="mute">Phone, Google Drive or any file app</span>') + item('pickdir', 'folder', 'Add a whole folder') + item('link', 'link', 'From a direct audio link') + `<p class="mute" style="padding-top:12px">Once Melofile is on your Home screen, you can select many songs in your file app, tap Share and choose Melofile.</p>`); },
  pickdir: () => { intoList = null; $('#pickdir').click(); },
  link: () => nameForm('Add from link', 'Link that ends in .mp3 or another audio file', '', 'Add', async u => { await pop(); fromLink(u); }),
  more() {
    sheet(() => '<h2>Melofile</h2>' + (installed() ? '' : item('install', 'phone', 'Install app')) + (songs.size ? item('select', 'check', 'Select songs') : '') + item('backup', 'save', 'Back up playlists and details') + item('restore', 'up', 'Restore a backup') + '<p class="mute" id="st" style="padding-top:12px"></p>',
      { after: async el => { const e = await navigator.storage?.estimate?.().catch(() => null); const p = el.querySelector('#st'); if (p) p.textContent = `${count(songs.size)}${e ? ' · ' + Math.round(e.usage / 1048576) + ' MB used' : ''}. Clearing this browser's site data deletes the library.`; } });
  },
  async install() {
    if (installEvt) { if (layers.length) await pop(); const e = installEvt; installEvt = null; return e.prompt(); }
    sheet(() => `<h2>Install Melofile</h2><ol><li>Open this page in Chrome.</li><li>Tap the three dots at the top right.</li><li>Tap Add to Home screen, then Install.</li><li>Open Melofile from its icon on your Home screen.</li></ol><p class="mute" style="padding-top:8px">If the page looks small or wide, turn off Desktop site in the same menu.</p><div class="acts" style="padding:0 20px"><button class="btn p" data-act="back">OK</button></div>`);
  },
  noinst() { hideInstall = true; refresh(); },
  async backup() { download(new Blob([JSON.stringify({ app: 'melofile', v: 1, songs: songList().map(({ cover, ...s }) => s), playlists: lists })], { type: 'application/json' }), 'melofile-backup.json'); await pop(); toast('Backup saved. It does not include the audio files.'); },
  restore: () => $('#pickjson').click(),
  sort: () => choose('Sort songs', Object.entries(SORTS), S.sort, v => { S.sort = v; savePrefs(); body(); }),
  open: b => openPage(b.dataset.kind, b.dataset.key),
  play(b) { const id = b.closest('.row').dataset.id, l = b.closest('[data-list]')?.dataset.list; if (l === 'queue') { load(S.queue.indexOf(id)); return; } if (!l) return; if (id === cur()?.id && playId === id) return openPlayer(); playList(ctx[l], id); },
  playall: b => playList(pageIds(b), null, false), shufall: b => playList(pageIds(b), null, true),
  menu: b => songMenu(b.closest('.row').dataset.id, b.closest('.page') && topPage()),
  nowmenu: () => songMenu(cur().id), async qdel(b) { const r = b.closest('.row'); dropFromQueue([r.dataset.id]); r.remove(); mini(); redrawPlayer(); if (!S.queue.length) pop(2); },
  player: openPlayer, toggle, next: () => next(true), prev, shuffle: setShuffle,
  repeat() { S.repeat = { off: 'all', all: 'one', one: 'off' }[S.repeat]; toast({ off: 'Repeat off', all: 'Repeat all', one: 'Repeat this song' }[S.repeat]); redrawPlayer(); prepare(); savePrefs(); },
  nowfav: () => fav(cur()), queue: queueSheet,
  speed: () => choose('Speed', [.5, .75, 1, 1.25, 1.5, 2].map(v => [v, v + '×']), S.speed, v => { S.speed = v; audio.defaultPlaybackRate = audio.playbackRate = v; redrawPlayer(); savePrefs(); }),
  sleep: () => choose('Stop playing after', [[null, 'Off'], ['end', 'This song'], [10, '10 minutes'], [20, '20 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour']], S.sleep === 'end' ? 'end' : S.sleep ? '' : null, v => { S.sleep = typeof v === 'number' ? Date.now() + v * 60000 : v; redrawPlayer(); }),
  'm-next': async () => { await pop(); enqueue(menuIds, true); redrawPlayer(); }, 'm-queue': async () => { await pop(); enqueue(menuIds); redrawPlayer(); },
  'm-list': () => chooseList(menuIds), 'm-edit': () => editSongs(menuIds), 'm-del': () => deleteSongs(menuIds),
  'm-fav': async () => { await pop(); fav(songs.get(menuIds[0])); }, 'm-save': async () => { await pop(); saveSong(menuIds[0]); },
  'm-album': async () => { await pop(layers.length); openPage('album', albumOf(songs.get(menuIds[0])).toLowerCase()); }, 'm-artist': async () => { await pop(layers.length); openPage('artist', artistOf(songs.get(menuIds[0])).toLowerCase()); },
  'm-out': async () => { const p = lists.find(x => x.id === menuPage.key); p.songs = p.songs.filter(i => i !== menuIds[0]); await put('playlists', p); await pop(); refresh(); toast('Removed from ' + p.name); },
  editpage() { const p = topPage(); editSongs(pageSongs(p.kind, p.key).map(s => s.id), p.kind); },
  newlist: () => newList([], p => { openPage('list', p.id); }), listadd: () => pickForList(topPage().key),
  listmenu() { const p = topPage(), l = lists.find(x => x.id === p.key); sheet(() => `<h2>${esc(l.name)}</h2>` + item('l-name', 'edit', 'Rename') + (l.songs.length > 1 ? item('l-order', 'sort', 'Change order') : '') + item('l-files', 'plus', 'Add new songs from phone') + item('l-del', 'trash', 'Delete playlist', 'bad')); },
  'l-name': () => { const l = lists.find(x => x.id === topPage().key); nameForm('Rename playlist', 'Playlist name', l.name, 'Save', async n => { l.name = n; await put('playlists', l); await pop(); refresh(); }); },
  'l-order': () => orderSheet(topPage().key), 'l-files': () => pickFiles(topPage().key),
  'l-del': () => { const l = lists.find(x => x.id === topPage().key); ask('Delete “' + l.name + '”?', 'The songs stay in your library.', 'Delete', async () => { await tx('playlists', 'readwrite', o => o.delete(l.id)); lists = lists.filter(x => x !== l); await pop(2); refresh(); toast('Playlist deleted'); }); },
  async select() { await pop(layers.length); S.tab = 'songs'; S.sel = new Set(); full(); }, selend() { S.sel = null; full(); },
  selall() { const a = ctx.songs; S.sel = S.sel.size === a.length ? new Set() : new Set(a); tabs(); refresh(); },
  selplay() { const a = ctx.songs.filter(i => S.sel.has(i)); S.sel = null; playList(a); full(); }, sellist: () => chooseList([...S.sel]), seledit: () => editSongs([...S.sel]), seldel: () => deleteSongs([...S.sel])
};
async function fav(s) { s.fav = !s.fav; await put('songs', s); refresh(); toast(s.fav ? 'Added to favourites' : 'Removed from favourites'); }

document.addEventListener('click', e => {
  const l = layers.at(-1);
  if (e.target === l?.el && l.kind === 'sheet') { if (!l.lock) pop(); return; }
  const r = e.target.closest('.row[data-id]');
  if (S.sel && r?.closest('#main')) { const id = r.dataset.id; S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id); r.classList.toggle('sel', S.sel.has(id)); r.setAttribute('aria-selected', S.sel.has(id)); return tabs(); }
  const b = e.target.closest('[data-act]') || (r && !e.target.closest('.grip') ? r.querySelector('[data-act=play]') : null);
  if (b && !b.disabled) A[b.dataset.act]?.(b);
});
document.addEventListener('contextmenu', e => {   // long press on a song starts selecting
  const r = e.target.closest('#main .row[data-id]'); if (!r) return; e.preventDefault();
  if (!S.sel) { S.sel = new Set([r.dataset.id]); full(); }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; body(); $('#main').scrollTop = 0; } if (e.target.id === 'seek') { seeking = true; tick(); } });
document.addEventListener('change', e => { if (e.target.id === 'seek') { const d = audio.duration || cur()?.dur || 0; if (isFinite(audio.duration)) audio.currentTime = e.target.value / 1000 * d; seeking = false; tick(); } });
document.addEventListener('keydown', e => { if (/INPUT|BUTTON/.test(e.target.tagName) && e.key !== 'Escape') return; if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'Escape' && layers.length) pop(); else if (e.key === 'ArrowRight') audio.currentTime += 10; else if (e.key === 'ArrowLeft') audio.currentTime -= 10; });
for (const id of ['pick', 'pickdir']) $('#' + id).onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) importFiles(f, intoList); };
$('#pickimg').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) onImage?.(f); };
$('#pickjson').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { if (layers.length) await pop(); restore(f); } };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { hideInstall = true; if (db) refresh(); toast('Installed. Open Melofile from your Home screen.'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && db) savePrefs(); });

/* ---------- Swipes: down closes the player or a sheet, sideways changes tab or song ---------- */
let sw = null;
addEventListener('touchstart', e => {
  sw = null; const t = e.target; if (e.touches.length > 1 || t.closest('input,.grip')) return;
  const l = layers.at(-1), p = e.touches[0], box = l?.kind === 'sheet' ? l.el.firstElementChild : l?.el;
  sw = { x: p.clientX, y: p.clientY, l, box, at: Date.now(), top: !box || box.scrollTop <= 0, mini: !!t.closest('#mini'), art: !!t.closest('.art'), main: !!t.closest('#main') };
}, { passive: true });
addEventListener('touchmove', e => {
  if (!sw?.l || sw.l.kind === 'page' || sw.l.lock || !sw.top || sw.mini) return;
  const p = e.touches[0], dy = p.clientY - sw.y;
  if (dy > 0 && dy > Math.abs(p.clientX - sw.x)) { sw.drag = true; sw.box.style.transform = `translateY(${dy / (+document.documentElement.style.zoom || 1)}px)`; }
  else if (!sw.drag && dy < 0) sw.top = false;
}, { passive: true });
const swipeEnd = e => {
  const s = sw; sw = null; if (!s) return;
  const p = e.changedTouches[0], z = +document.documentElement.style.zoom || 1, dx = (p.clientX - s.x) / z, dy = (p.clientY - s.y) / z, quick = Date.now() - s.at < 600;
  if (s.drag) { if (dy > 110 || (quick && dy > 50)) return void pop(); s.box.style.transition = 'transform .2s'; s.box.style.transform = ''; setTimeout(() => { s.box.style.transition = ''; }, 220); return; }
  if (!quick) return;
  if (s.mini && dy < -40) return openPlayer();
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
  if (s.mini || s.art) return dx < 0 ? next(true) : prev();
  if (s.main && !s.l && !S.sel) { const i = TABS.findIndex(t => t[0] === S.tab) + (dx < 0 ? 1 : -1); if (TABS[i]) A.tab({ dataset: { tab: TABS[i][0] } }); }
};
addEventListener('touchend', swipeEnd, { passive: true });
addEventListener('touchcancel', () => { if (sw?.drag) sw.box.style.transform = ''; sw = null; }, { passive: true });

/* ---------- Start ---------- */
(async () => {
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // A new version is ready: show it at once unless something is in progress.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && audio.paused && !layers.length && !importing) location.reload(); });
  }
  try {
    db = await openDB();
    songs = new Map((await all('songs')).map(s => [s.id, s])); lists = (await all('playlists')).sort((a, b) => a.made - b.made);
    const k = await get('kv', 'state');
    if (k) {
      const ok = a => (a || []).filter(i => songs.has(i)), id = k.queue?.[k.i];
      Object.assign(S, { sort: SORTS[k.sort] ? k.sort : 'added', shuffle: !!k.shuffle, repeat: k.repeat || 'off', speed: k.speed || 1, queue: ok(k.queue), base: ok(k.base) }); S.i = S.queue.indexOf(id);
      if (S.i >= 0) { const f = await get('files', id); if (f) { start(URL.createObjectURL(f), id, false); resumeAt = k.pos || 0; } session(); prepare(); }
    }
  } catch { header(); tabs(); $('#main').innerHTML = '<div class="empty"><h2>Storage is not available</h2><p>Open Melofile in Chrome, not in a private tab.</p></div>'; return; }
  full(); fromShare();
})();
