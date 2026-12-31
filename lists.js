// The rules, without any screen or network: what a change does to a shared list, which edit is of which
// favorite, which photos may be shown. They're the same as the Mac app's (src/main/lists.js, progress.js,
// waiting.js, importer.js and review.js), and tools/phone-lists-test.js checks that they stay the same.
(function (out) {
  // ---------- changes to the shared lists ----------
  // Every change can be made twice without harm, because it's made again on Drive's newest version.
  // Each one says whether it changed anything.
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const OPS = {
    // stars for photos: 1 to 5, or 0 for none
    rate(r, { who, keys, stars, at }) {
      r.who = who; r.photos = obj(r.photos); r.shoots = obj(r.shoots); let hit = false;
      for (const k of keys) {
        const v = stars > 0 ? Math.min(5, Math.round(stars)) : undefined;
        if (r.photos[k] === v) continue;
        hit = true; if (v) r.photos[k] = v; else delete r.photos[k];
      }
      if (hit) r.updated = at;
      return hit;
    },
    // your own "Don't use" vote on a photo. It only counts once both have one.
    vote(r, { who, key, on, meta, at }) {
      r.who = who; r.photos = obj(r.photos); r.shoots = obj(r.shoots); r.dontuse = { photos: obj(obj(r.dontuse).photos), shoots: obj(obj(r.dontuse).shoots) };
      const b = r.dontuse.photos;
      if (on ? b[key] : !b[key]) return false;
      if (on) b[key] = { at, reason: '', ...obj(meta) }; else delete b[key];
      r.updated = at;
      return true;
    },
    // Good or Needs changes on one finished photo
    mark(o, { folder, key, v }) {
      const e = obj(o[folder]), m = obj(e.marks);
      if (same(m[key], v || undefined)) return false;
      if (v) m[key] = v; else delete m[key];
      o[folder] = { ...e, marks: m };
      return true;
    },
    approved(o, { folder, v }) {
      const e = { ...obj(o[folder]) };
      if (same(e.approved, v || undefined)) return false;
      if (v) e.approved = v; else delete e.approved;
      if (Object.keys(e).length) o[folder] = e; else delete o[folder];
      return true;
    },
  };
  function apply(value, changes) { let hit = false; for (const c of changes) if (OPS[c.op](value, c)) hit = true; return hit; }

  // ---------- a client's folder ----------
  const ASIDE = 'Earlier versions', JPG = /\.jpe?g$/i, PHOTO = /\.(jpe?g|dng|cr[23]|arw|nef|raf|orf|rw2|tiff?)$/i, SNEAK = /sneak/i;
  const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  const base = n => n.replace(/\.[^.]+$/, '').normalize('NFC').toLowerCase();
  const EXTRA = /(?:\s*[-–_]\s*|\s+)(?:(?:1st|2nd|3rd|\dth|first|second|third|final|new|more|extra|raw)\s+)*(?:sneak\s*peeks?|edits?|edited|raws?|selects?|favou?rites?)(?![\p{L}]).*$/iu;
  const clientOf = f => f.normalize('NFC').replace(/^\s*\[[^\]]*\]\s*/, '').replace(EXTRA, '').replace(/\s+/g, ' ').trim();
  function dueOf(name, made) {
    const m = name.match(/^\s*\[\s*([a-z]{3})[a-z]*\.?\s*(\d{1,2})\s*\]/i), k = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
    if (k < 0 || !+m[2] || +m[2] > 31) return '';
    const y = new Date(made).getFullYear(), at = [y - 1, y, y + 1].map(n => new Date(n, k, +m[2], 12)).sort((a, b) => Math.abs(a - made) - Math.abs(b - made))[0];
    return at.getMonth() === k ? `${at.getFullYear()}-${String(k + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}` : '';
  }
  function pickOf(want, edit) {
    const b = base(edit);
    if (want.has(b)) return b;
    for (let k = b.length - 1; k > 2; k--) {
      const p = b.slice(0, k), rest = b.slice(k);
      if (want.has(p) && !/^\d|^[-_ ](?!0001-\D)\d{3}/.test(rest) && (/\d$/.test(p) || /^[^\p{L}\p{N}]/u.test(rest))) return p;
    }
    return '';
  }
  // files: [{ path: 'Edits/x.jpg' (inside the client's folder), size, … }] -> the edits, and the favorites that have none yet
  function client(files) {
    const raws = [], jpgs = [], edits = [];
    for (const f of files) {
      const parts = f.path.split('/'), name = parts.pop();
      if (parts.length > 3 || [...parts, name].some(p => /^[._]/.test(p)) || parts.includes(ASIDE) || !PHOTO.test(name)) continue;
      (JPG.test(name) ? (!parts.length || parts.some(p => /edit/i.test(p)) ? edits : jpgs) : raws).push({ ...f, name: name.normalize('NFC'), key: f.path.normalize('NFC') });
    }
    const picks = new Map((raws.length ? raws : jpgs).map(p => [base(p.name), p])), want = new Set(picks.keys()), had = new Set();
    for (const e of edits) { e.pick = pickOf(want, e.name); if (e.pick) had.add(e.pick); }
    edits.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    return { files: edits, of: want.size, missing: [...picks].filter(([k]) => !had.has(k)).map(([, p]) => p.name.replace(/\.[^.]+$/, '')), done: had.size || Math.min(want.size, new Set(edits.map(e => base(e.name))).size) };
  }
  // Where a photo stands: { s: 'good' | 'fix' | 'new' | '', m: its mark, or the note its last version got }.
  // A mark belongs to one version of a photo: another size, or another file for the same favorite, is a new one.
  function state(f, marks, files) {
    const m = marks[f.key];
    if (m && m.size === f.size) return { s: m.ok ? 'good' : 'fix', m };
    if (m && !m.ok) return { s: 'new', m };
    if (m) return { s: '', m: null };
    const old = f.pick && Object.entries(marks).filter(([k, x]) => x.pick === f.pick && !files.some(y => y.key === k)).map(([, x]) => x).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
    return old && !old.ok ? { s: 'new', m: old } : { s: '', m: null };
  }
  function tally(files, marks) { const c = { good: 0, fix: 0, new: 0, '': 0 }; files.forEach(f => { c[state(f, marks, files).s]++; }); return c; }

  // ---------- the archive's photos ----------
  function csv(text) { // rows of fields, with quotes
    const rows = [[]]; let f = '', on = false;
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (on) { if (c === '"') { if (text[i + 1] === '"') { f += c; i++; } else on = false; } else f += c; } else if (c === '"') on = true; else if (c === ',') { rows[rows.length - 1].push(f); f = ''; } else if (c === '\n') { rows[rows.length - 1].push(f); f = ''; rows.push([]); } else if (c !== '\r') f += c; }
    rows[rows.length - 1].push(f); return rows;
  }
  const pretty = s => (s || '').replace(/-s\b/g, '\u2019s').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const TYPE_FIX = { 'headshots a': 'Headshots', 'headshots (a)': 'Headshots', headshot: 'Headshots', album: 'Headshots' };
  function sideOf(type, o) {
    const t = (o.types || []).find(x => x.name === type);
    return (t && t.mode) || (o.type_modes || {})[type] || (/headshot|corporate|team|event|conference|brand|commercial|linkedin/i.test(type || '') ? 'headshots' : 'weddings');
  }
  const seasonOf = d => ['Winter', 'Spring', 'Summer', 'Fall'][Math.floor((+d.slice(5, 7) % 12) / 3)];
  // Every photo that may be shown, newest shoot first. Client-owned photos (DO NOT POST) never get in, nor
  // anything agreed as Don't use. One marked photo is enough to leave its whole shoot out.
  function photos(text, no, over) {
    const rows = csv(text), col = n => { const i = rows[0].findIndex(x => x.replace(/^\uFEFF/, '').trim() === n); if (i < 0) throw new Error('The photo list looks different than expected, so no photo is shown.'); return i; };
    const F = col('folder'), N = col('file'), D = col('do_not_post'), T = col('type'), I = col('shoot_id'), W = col('date'), off = new Set(Object.keys(obj(no.shoots))), offp = obj(no.photos), shoots = new Map(), list = [];
    const dir = r => (r[F] || '').replace(/\/+$/, '');
    for (const r of rows) if (/^y/i.test(r[D] || '') || /_DO-NOT-POST$/.test(dir(r))) off.add(dir(r));
    for (const r of rows.slice(1)) {
      const folder = dir(r); if (!folder || !r[N] || off.has(folder)) continue;
      let s = shoots.get(folder);
      if (!s) {
        const p = folder.split('/').pop().split('_'), date = r[W] || p[0] || '', raw = pretty(r[T]) || pretty(p[1]), type = (obj(over.shoots)[folder] || {}).type || TYPE_FIX[raw.toLowerCase()] || raw;
        s = { folder, ids: (r[I] || '').split(';').filter(Boolean), date, type, area: p.length > 3 ? pretty(p[2]) : '', client: pretty(p.slice(p.length > 3 ? 3 : 2).join(' ')), side: sideOf(type, over) };
        s.when = /^\d{4}-\d\d/.test(date) ? `${seasonOf(date)} ${date.slice(0, 4)}` : ''; shoots.set(folder, s);
      }
      const rel = `${folder}/${r[N]}`;
      if (!offp[rel]) list.push({ rel, s, i: list.length });
    }
    return list.sort((a, b) => b.s.date.localeCompare(a.s.date) || a.i - b.i);
  }

  Object.assign(out, { apply, client, clientOf, dueOf, pickOf, base, state, tally, csv, photos, sideOf, SNEAK, obj });
})(typeof window === 'undefined' ? module.exports : (window.Lists = {}));
