// Reads song details (ID3 for MP3, atoms for M4A, Vorbis comments for FLAC) and writes ID3 for MP3.
const Tags = (() => {
  const bytes = async (f, a, b) => new Uint8Array(await f.slice(a, b).arrayBuffer());
  const latin = (u, a = 0, b = u.length) => { let s = ''; for (let i = a; i < b; i++) s += String.fromCharCode(u[i]); return s; };
  const u32 = (u, o) => ((u[o] << 24) | (u[o + 1] << 16) | (u[o + 2] << 8) | u[o + 3]) >>> 0;
  const l32 = (u, o) => (u[o] | (u[o + 1] << 8) | (u[o + 2] << 16) | (u[o + 3] << 24)) >>> 0;
  const ss = (u, o) => (u[o] << 21) | (u[o + 1] << 14) | (u[o + 2] << 7) | u[o + 3];
  const clean = s => s.replace(/^\uFEFF/, '').split('\0')[0].trim();
  const utf8 = u => new TextDecoder('utf-8').decode(u);

  function text(enc, u) {
    if (enc === 1) return new TextDecoder(u[0] === 0xFE && u[1] === 0xFF ? 'utf-16be' : 'utf-16le').decode(u);
    if (enc === 2) return new TextDecoder('utf-16be').decode(u);
    if (enc === 3) return utf8(u);
    // Many files say Latin but hold UTF-8 (Hindi names especially).
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { return new TextDecoder('windows-1252').decode(u); }
  }
  function unsync(u) {
    const o = new Uint8Array(u.length); let n = 0;
    for (let i = 0; i < u.length; i++) { o[n++] = u[i]; if (u[i] === 0xFF && u[i + 1] === 0) i++; }
    return o.subarray(0, n);
  }
  function picture(d, v2) {
    const enc = d[0]; let p = 1, mime;
    if (v2) { mime = latin(d, 1, 4) === 'PNG' ? 'image/png' : 'image/jpeg'; p = 4; }
    else { const s = p; while (p < d.length && d[p]) p++; mime = latin(d, s, p); p++; }
    p++;
    if (enc === 1 || enc === 2) { while (p + 1 < d.length && (d[p] || d[p + 1])) p += 2; p += 2; }
    else { while (p < d.length && d[p]) p++; p++; }
    if (!/^image\//.test(mime)) mime = 'image/jpeg';
    return p < d.length ? new Blob([d.slice(p)], { type: mime }) : null;
  }
  async function id3(f, h) {
    const ver = h[3], fl = h[5], out = {};
    let u = await bytes(f, 10, 10 + ss(h, 6)), p = 0;
    if (fl & 0x80 && ver < 4) u = unsync(u);
    if (fl & 0x40 && ver > 2) p = ver === 4 ? ss(u, 0) : u32(u, 0) + 4;
    const map = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album', TCON: 'genre', TCO: 'genre', TYER: 'year', TDRC: 'year', TYE: 'year', TRCK: 'track', TRK: 'track' };
    const il = ver === 2 ? 3 : 4, hl = ver === 2 ? 6 : 10;
    while (p + hl < u.length && u[p]) {
      const id = latin(u, p, p + il);
      const size = ver === 2 ? (u[p + 3] << 16) | (u[p + 4] << 8) | u[p + 5] : ver === 4 ? ss(u, p + 4) : u32(u, p + 4);
      const ff = ver === 4 ? u[p + 9] : 0;
      p += hl;
      if (!size || p + size > u.length) break;
      let d = u.subarray(p, p + size); p += size;
      if (ff & 1) d = d.subarray(4);
      if (ff & 2) d = unsync(d);
      if (map[id]) { const t = clean(text(d[0], d.subarray(1))); if (t) out[map[id]] = t; }
      else if ((id === 'APIC' || id === 'PIC') && !out.cover) out.cover = picture(d, ver === 2);
    }
    return out;
  }
  async function mp4(f) {
    let p = 0, moov;
    while (p + 8 < f.size) {
      const h = await bytes(f, p, p + 16); let n = u32(h, 0);
      if (n === 1) n = u32(h, 8) * 4294967296 + u32(h, 12);
      if (!n) n = f.size - p;
      if (n < 8) break;
      if (latin(h, 4, 8) === 'moov') { moov = await bytes(f, p + 8, p + n); break; }
      p += n;
    }
    if (!moov) return {};
    const kids = (u, cb) => { let q = 0; while (q + 8 <= u.length) { const n = u32(u, q); if (n < 8) break; cb(latin(u, q + 4, q + 8), u.subarray(q + 8, q + n)); q += n; } };
    const find = (u, path) => { let r = null; kids(u, (k, d) => { if (k === path[0] && !r) r = path.length > 1 ? find(k === 'meta' ? d.subarray(4) : d, path.slice(1)) : d; }); return r; };
    const list = find(moov, ['udta', 'meta', 'ilst']), out = {};
    if (!list) return out;
    const map = { '\xa9nam': 'title', '\xa9ART': 'artist', '\xa9alb': 'album', '\xa9gen': 'genre', '\xa9day': 'year' };
    kids(list, (k, d) => {
      const v = find(d, ['data']); if (!v) return;
      if (map[k]) out[map[k]] = clean(utf8(v.subarray(8)));
      else if (k === 'trkn') out.track = String((v[10] << 8) | v[11]);
      else if (k === 'covr') out.cover = new Blob([v.slice(8)], { type: v[3] === 14 ? 'image/png' : 'image/jpeg' });
    });
    return out;
  }
  async function flac(f) {
    let p = 4, last = false; const out = {};
    while (!last && p < f.size) {
      const h = await bytes(f, p, p + 4), n = (h[1] << 16) | (h[2] << 8) | h[3], t = h[0] & 127;
      last = !!(h[0] & 128);
      if (t === 4) {
        const u = await bytes(f, p + 4, p + 4 + n); let q = 4 + l32(u, 0), c = l32(u, q); q += 4;
        const map = { TITLE: 'title', ARTIST: 'artist', ALBUM: 'album', GENRE: 'genre', DATE: 'year', TRACKNUMBER: 'track' };
        while (c-- > 0 && q < u.length) {
          const l = l32(u, q), s = utf8(u.subarray(q + 4, q + 4 + l)), i = s.indexOf('='); q += 4 + l;
          const k = map[s.slice(0, i).toUpperCase()]; if (k && !out[k]) out[k] = s.slice(i + 1).trim();
        }
      } else if (t === 6 && !out.cover) {
        const u = await bytes(f, p + 4, p + 4 + n); let q = 4; const ml = u32(u, q), mime = latin(u, q + 4, q + 4 + ml);
        q += 4 + ml; q += 4 + u32(u, q) + 16; const dl = u32(u, q);
        out.cover = new Blob([u.slice(q + 4, q + 4 + dl)], { type: mime });
      }
      p += 4 + n;
    }
    return out;
  }
  async function read(f) {
    try {
      const h = await bytes(f, 0, 12); let r = {};
      if (latin(h, 0, 3) === 'ID3') r = await id3(f, h);
      else if (latin(h, 4, 8) === 'ftyp') r = await mp4(f);
      else if (latin(h, 0, 4) === 'fLaC') r = await flac(f);
      if (r.year) r.year = (r.year.match(/\d{4}/) || [''])[0];
      if (r.track) r.track = String(parseInt(r.track) || '');
      if (r.genre && /^\(?\d+\)?$/.test(r.genre)) r.genre = '';
      return r;
    } catch { return {}; }
  }
  // MP3 only: returns a new file whose tag holds the given details, or null for other formats.
  async function writeMp3(f, m, cover) {
    const h = await bytes(f, 0, 10), isId3 = latin(h, 0, 3) === 'ID3';
    if (!isId3 && !(h[0] === 0xFF && (h[1] & 0xE0) === 0xE0 && (h[1] & 6))) return null;
    const start = isId3 ? 10 + ss(h, 6) + (h[5] & 0x10 ? 10 : 0) : 0, frames = [];
    const add = (id, parts) => {
      const n = parts.reduce((a, x) => a + x.length, 0), hd = new Uint8Array(10);
      for (let i = 0; i < 4; i++) hd[i] = id.charCodeAt(i);
      hd[4] = n >>> 24; hd[5] = n >>> 16; hd[6] = n >>> 8; hd[7] = n; frames.push(hd, ...parts);
    };
    const txt = s => { const o = new Uint8Array(3 + s.length * 2); o.set([1, 0xFF, 0xFE]); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); o[3 + i * 2] = c; o[4 + i * 2] = c >> 8; } return o; };
    for (const [id, k] of [['TIT2', 'title'], ['TPE1', 'artist'], ['TALB', 'album'], ['TCON', 'genre'], ['TYER', 'year'], ['TRCK', 'track']]) if (m[k]) add(id, [txt(String(m[k]))]);
    if (cover) add('APIC', [new Uint8Array([0, ...[...cover.type].map(c => c.charCodeAt(0)), 0, 3, 0]), new Uint8Array(await cover.arrayBuffer())]);
    const n = frames.reduce((a, x) => a + x.length, 0);
    return new Blob([new Uint8Array([73, 68, 51, 3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127]), ...frames, f.slice(start)], { type: 'audio/mpeg' });
  }
  return { read, writeMp3 };
})();
