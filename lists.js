// The rules, without any screen or network: what a change does to a shared list, which edit is of which
// favorite, which photos may be shown. They're the same as the Mac app's (src/main/lists.js, progress.js,
// waiting.js, importer.js, store.js and review.js), and tools/phone-lists-test.js checks that they stay the same.
(function (out) {
  // ---------- changes to the shared lists ----------
  // Every change can be made twice without harm, because it's made again on Drive's newest version.
  // Each one says whether it changed anything.
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // What Drive has (`now`) with what you changed (`mine`, starting from `was`): whatever changed on either side is kept (src/main/store.js).
  const rec = v => !!v && typeof v === 'object' && !Array.isArray(v), alike = (a, b) => a === b || same(a, b);
  function merge(was, now, mine) {
    if (now === undefined || now === null || mine === null || alike(now, was) || alike(now, mine)) return mine;
    if (Array.isArray(mine) && Array.isArray(now)) {
      const id = x => (rec(x) && x.id != null ? 'id:' + x.id : JSON.stringify(x)), W = new Map((Array.isArray(was) ? was : []).map(x => [id(x), x])), N = new Map(now.map(x => [id(x), x])), M = new Set(mine.map(id));
      const out = mine.filter(x => !(W.has(id(x)) && !N.has(id(x)))).map(x => (N.has(id(x)) ? merge(W.get(id(x)), N.get(id(x)), x) : x));
      for (const x of now) if (!W.has(id(x)) && !M.has(id(x))) out.push(x);
      return out;
    }
    if (rec(mine) && rec(now)) {
      const w = obj(was), out = {};
      for (const k of new Set([...Object.keys(now), ...Object.keys(mine)])) { const v = alike(mine[k], w[k]) ? now[k] : k in now ? merge(w[k], now[k], mine[k]) : mine[k]; if (v !== undefined && !(!(k in mine) && k in w)) out[k] = v; }
      return out;
    }
    return mine;
  }
  // The Used list is a sheet, not JSON: here it's { t: its text }.
  const USED_HEAD = 'date,where,piece,files,folder,by\n', usedLine = row => row.map(s => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`).join(',');
  const HEALTH = ['areas', 'metrics', 'readings', 'listings', 'listing_updates', 'actions_done'], healthOk = (list, id, v) => HEALTH.includes(list) && typeof id === 'string' && !!id && !Object.hasOwn(Object.prototype, id) && rec(v);
  const OPS = {
    // stars for photos or whole shoots: 1 to 5, or 0 for none
    rate(r, { who, kind, keys, stars, at }) {
      r.who = who; r.photos = obj(r.photos); r.shoots = obj(r.shoots); const l = kind === 'shoot' ? r.shoots : r.photos; let hit = false;
      for (const k of keys) {
        const v = stars > 0 ? Math.min(5, Math.round(stars)) : undefined;
        if (l[k] === v) continue;
        hit = true; if (v) l[k] = v; else delete l[k];
      }
      if (hit) r.updated = at;
      return hit;
    },
    // your own "Don't use" vote on a photo or a whole shoot. It only counts once both have one.
    vote(r, { who, kind, key, on, meta, at }) {
      r.who = who; r.photos = obj(r.photos); r.shoots = obj(r.shoots); r.dontuse = { photos: obj(obj(r.dontuse).photos), shoots: obj(obj(r.dontuse).shoots) };
      const b = kind === 'shoot' ? r.dontuse.shoots : r.dontuse.photos;
      if (on ? b[key] : !b[key]) return false;
      if (on) b[key] = { at, reason: '', ...obj(meta) }; else delete b[key];
      r.updated = at;
      return true;
    },
    // A label on or off a photo, in your own file. The newest change wins, whoever made it.
    label(a, { who, rels, id, on, at }) {
      a.who = who; a.assign = obj(a.assign); let hit = false;
      for (const r of rels) { const had = obj(a.assign[r])[id]; if (had && had[1] >= at) continue; a.assign[r] = { ...obj(a.assign[r]), [id]: [!!on, at] }; hit = true; }
      return hit;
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
    // Your yes or no to a pitched post, or bringing one back. It only counts for the version you were
    // looking at: if the other person changed the post since, nothing happens and it waits for you again.
    say(plan, { id, who, what, sig: seen, note, eid, at }) {
      const l = Array.isArray(plan.posts) ? plan.posts : [], k = l.findIndex(x => x.id === id), x = l[k];
      if (!x || (x.log || []).some(e => e.id === eid) || sig(x) !== seen || (what === 'ok' ? said(x, who) : what === 'pass' ? !!x.aside : !x.aside)) return false;
      const e = { id: eid, at, by: who, do: what }; if (note) e.note = note;
      l[k] = { ...x, ...(what === 'ok' ? { ...(x.caps ? { caps: null, cap: null } : {}), ok: { ...obj(x.ok), [who]: { sig: seen, at } } } : { aside: what === 'pass' ? { by: who, at } : null }), log: [...history(x), e].slice(-30) };
      return true;
    },
    // Undo of exactly that, leaving alone whatever happened since.
    unsay(plan, { id, who, eid, was }) {
      const l = Array.isArray(plan.posts) ? plan.posts : [], k = l.findIndex(x => x.id === id), x = l[k], e = x && (x.log || []).find(y => y.id === eid);
      if (!e) return false;
      const y = l[k] = { ...x, log: x.log.filter(z => z !== e) };
      if (e.do === 'ok' && obj(obj(x.ok)[who]).at === e.at) { y.ok = { ...x.ok }; if (was.ok) y.ok[who] = was.ok; else delete y.ok[who]; if (was.caps) { y.caps = was.caps; y.cap = was.cap; } }
      if (e.do === 'pass' && obj(x.aside).at === e.at) y.aside = null;
      if (e.do === 'bring' && !x.aside) y.aside = was.aside;
      return true;
    },
    // One value of a list, like everywhere on the Mac: `was` is what this phone was showing.
    kv(o, { key, was, v }) { const next = merge(was === null ? undefined : was, o[key], v); if (alike(o[key], next == null ? undefined : next)) return false; if (next == null) delete o[key]; else o[key] = next; return true; },
    // One post. Without `was` it's a new one. One the other person took away meanwhile stays away.
    post(plan, { was, v }) {
      const l = Array.isArray(plan.posts) ? plan.posts : (plan.posts = []), k = l.findIndex(x => x.id === v.id);
      if (k < 0) { if (was) return false; l.push(v); return true; }
      if (!was) return false;
      const next = merge(was, l[k], v); if (alike(next, l[k])) return false; l[k] = next; return true;
    },
    // Another order for planned posts. The days stay where they are, the posts move between them (planner.js, setOrder).
    order(plan, { ids }) {
      const l = Array.isArray(plan.posts) ? plan.posts : [], by = new Map(l.filter(x => ids.includes(x.id)).map(x => [x.id, x])), slots = byDate([...by.values()]).map(x => [x.date || null, x.time || null]);
      const next = ids.filter(id => by.has(id)).map((id, k) => { const x = by.get(id), [date, time] = slots[k]; return (x.date || null) === date && (x.time || null) === time ? x : { ...x, date, time }; }), out = l.map(x => (by.has(x.id) ? next.shift() : x));
      if (out.every((x, k) => x === l[k])) return false; plan.posts = out; return true;
    },
    gone(plan, { id }) { const l = Array.isArray(plan.posts) ? plan.posts : []; if (!l.some(x => x.id === id)) return false; plan.posts = l.filter(x => x.id !== id); return true; },
    used(o, { row }) { let t = o.t || USED_HEAD; if (!t.endsWith('\n')) t += '\n'; const l = usedLine(row) + '\n'; if (o.t && t.includes('\n' + l)) return false; o.t = t.includes('\n' + l) ? t : t + l; return true; },
    unused(o, { row }) { const l = '\n' + usedLine(row) + '\n', i = (o.t || '').lastIndexOf(l); if (i < 0) return false; o.t = o.t.slice(0, i + 1) + o.t.slice(i + l.length); return true; },
    // Business health: one record of one list. Never starts the file.
    health(d, { do: what, part: list, id, value }) {
      if (!healthOk(list, id, what === 'delete' ? {} : value) || !['set', 'merge', 'delete'].includes(what)) return false;
      const l = obj(d[list]); if (what === 'merge' && !l[id]) return false; const next = what === 'delete' ? undefined : what === 'set' ? value : { ...l[id], ...value }; if (alike(l[id], next)) return false;
      d[list] = { ...l }; if (next) d[list][id] = next; else delete d[list][id]; return true;
    },
    // New numbers from the weekly checks, one file at a time. They add, never replace or take away. Each file counts once.
    inbox(d, { name, from, changes, at }) {
      d.inbox = obj(d.inbox); if (d.inbox[name]) return false; let added = 0, skipped = 0;
      for (const x of Array.isArray(changes) ? changes : []) {
        const { op, list, id, value } = x || {}, had = healthOk(list, id, value) && obj(d[list])[id], next = op === 'merge' && had ? { ...had, ...value } : op === 'set' && !had ? value : null;
        const fits = next && healthOk(list, id, value) && (list !== 'readings' || (!!obj(d.metrics)[next.metric] && /^\d{4}-\d\d-\d\d$/.test(next.date) && Number.isFinite(next.value)));
        if (fits) { (d[list] = obj(d[list]))[id] = next; added++; } else skipped++;
      }
      d.inbox[name] = { at, from: String(from || ''), added, skipped }; return true;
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
  // How many of the favorites have an edit, and what else is in a client's folder (src/main/progress.js).
  function standing(files) {
    const raws = [], edits = [], other = [];
    for (const f of files) { const parts = f.path.split('/'), name = parts.pop(); if (parts.length > 3 || [...parts, name].some(p => /^[._]/.test(p)) || parts.includes(ASIDE)) continue; if (JPG.test(name)) (!parts.length || parts.some(p => /edit/i.test(p)) ? edits : other).push(name); else if (PHOTO.test(name)) raws.push(name); }
    const from = raws.length ? raws : other, want = new Set(from.map(base)), got = new Set(edits.map(e => pickOf(want, e)).filter(Boolean));
    return { raws: from.length, edits: edits.length, done: from.length ? got.size || Math.min(want.size, new Set(edits.map(base)).size) : 0 };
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
  function csv(text) { // rows of fields, with quotes; built from slices, so 27,000 rows are quick (src/main/archive.js)
    const rows = [], n = text.length; let i = text.charCodeAt(0) === 0xfeff ? 1 : 0, row = [], f = '', from = i, on = false;
    for (; i < n; i++) {
      const c = text.charCodeAt(i);
      if (on) { if (c === 34) { f += text.slice(from, i); if (text.charCodeAt(i + 1) === 34) { f += '"'; i++; } else on = false; from = i + 1; } } else if (c === 34) { f += text.slice(from, i); on = true; from = i + 1; } else if (c === 44) { row.push(f + text.slice(from, i)); f = ''; from = i + 1; } else if (c === 10 || c === 13) { row.push(f + text.slice(from, i)); f = ''; if (c === 13 && text.charCodeAt(i + 1) === 10) i++; from = i + 1; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    }
    const last = f + text.slice(from, n); if (last !== '' || row.length) { row.push(last); rows.push(row); }
    return rows;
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
    const rows = csv(text), col = n => { const i = (rows[0] || []).findIndex(x => x.replace(/^\uFEFF/, '').trim() === n); if (i < 0) throw new Error('The photo list looks different than expected, so no photo is shown.'); return i; };
    const F = col('folder'), N = col('file'), D = col('do_not_post'), T = col('type'), I = col('shoot_id'), W = col('date'), O = rows[0].indexOf('orientation'), H = rows[0].indexOf('hour'), WI = rows[0].indexOf('width'), HE = rows[0].indexOf('height'), SP = rows[0].indexOf('sprout_set'), aside = new Map(), off = new Set(Object.keys(obj(no.shoots))), offp = obj(no.photos), shoots = new Map(), list = [];
    const dir = r => (r[F] || '').replace(/\/+$/, '');
    const own = new Set(); for (const r of rows) if (/^y/i.test(r[D] || '') || /_DO-NOT-POST$/.test(dir(r))) { own.add(dir(r)); off.add(dir(r)); }
    for (const r of rows.slice(1)) {
      const folder = dir(r); if (!folder || !r[N] || off.has(folder)) { if (folder && r[N]) { const p = folder.split('/').pop().split('_'), s = aside.get(folder) || { folder, name: p.join('_'), date: r[W] || p[0] || '', client: pretty(p.slice(p.length > 3 ? 3 : 2).join(' ')), clientOwned: own.has(folder), sneakOnly: true, count: 0 }; s.count++; if (!SNEAK.test(r[SP] || '')) s.sneakOnly = false; aside.set(folder, s); } continue; }
      let s = shoots.get(folder);
      if (!s) {
        const p = folder.split('/').pop().split('_'), date = r[W] || p[0] || '', raw = pretty(r[T]) || pretty(p[1]), type = (obj(over.shoots)[folder] || {}).type || TYPE_FIX[raw.toLowerCase()] || raw;
        s = { folder, ids: (r[I] || '').split(';').filter(Boolean), date, type, area: p.length > 3 ? pretty(p[2]) : '', client: pretty(p.slice(p.length > 3 ? 3 : 2).join(' ')), side: sideOf(type, over), count: 0, sneakOnly: true };
        s.when = /^\d{4}-\d\d/.test(date) ? `${seasonOf(date)} ${date.slice(0, 4)}` : ''; shoots.set(folder, s);
      }
      s.count++; if (!SNEAK.test(r[SP] || '')) s.sneakOnly = false;
      const rel = `${folder}/${r[N]}`;
      if (offp[rel]) continue;
      const w = parseInt(r[WI], 10) || 0, h = parseInt(r[HE], 10) || 0;
      list.push({ rel, s, i: list.length, file: r[N], o: r[O] || (w && h ? (h > w * 1.05 ? 'vertical' : w > h * 1.05 ? 'horizontal' : 'square') : ''), hour: r[H] ? parseInt(r[H], 10) : -1, sneak: SNEAK.test(r[SP] || '') });
    }
    list.sort((a, b) => b.s.date.localeCompare(a.s.date) || a.i - b.i); list.aside = [...aside.values()]; list.shoots = [...shoots.values()]; return list; // aside: shoots whose photos are off limits, without their photos, only to know they're filed
  }

  // ---------- what search looks through (src/main/archive.js, load and applyTypes) ----------
  // From the photos that may be shown, with what Claude saw in them, the index sheet if it's there, and
  // the names added in the app.
  const table = text => { const rows = csv(text || ''), head = (rows[0] || []).map(h => h.trim()); return rows.slice(1).map(r => Object.fromEntries(head.map((h, k) => [h, (r[k] || '').trim()]))); };
  const letters = s => s.toLowerCase().replace(/[^a-z]/g, '');
  function look(o, ...names) { for (const n of names) for (const k of Object.keys(o)) if (letters(k) === letters(n) && o[k]) return o[k]; return ''; }
  const place = s => s.area || (s.location ? s.location.split(',')[0] : '') || s.borough || '';
  function archive(list, tagText, sheetText, over, names) {
    const sheet = new Map(), tags = new Map(), at = new Map(), shoots = [], photos = [], off = new Map(), DNP = '_DO-NOT-POST';
    for (const r of table(sheetText)) { const id = look(r, 'Shoot ID'); if (id) sheet.set(id, r); }
    const rows = csv(tagText || ''), R = (rows[0] || []).indexOf('relpath'), T = (rows[0] || []).indexOf('tags');
    if (R >= 0 && T >= 0) for (const r of rows.slice(1)) { let p = (r[R] || '').trim().replace(/\\/g, '/').replace(/^\/+/, ''); const m = p.startsWith('Shoots/') ? null : p.match(/^((\d{4})-\d{2}-\d{2}_[^/]+)\/(.+)$/); if (m) p = `Shoots/${m[2]}/${p}`; tags.set(p, r[T] || ''); }
    for (const p of list.slice().sort((a, b) => a.i - b.i)) {
      const f = p.s.folder; let k = at.get(f);
      if (k === undefined) {
        const r = p.s.ids.map(id => sheet.get(id)).find(Boolean) || {}, type = look(r, 'Type'), named = obj(obj(names)[f] || obj(names)[f + DNP]);
        if (/DO NOT POST/i.test(look(r, 'Tags'))) { k = -1; off.set(f, { folder: f, name: f.split('/').pop(), date: p.s.date, client: p.s.client, clientOwned: true, sneakOnly: false, count: 1 }); } else {
          const s = { folder: f, name: f.split('/').pop(), id: p.s.ids.join(', '), date: look(r, 'Date') || p.s.date, type: (obj(over.shoots)[f] || {}).type || type || p.s.type, subtype: look(r, 'Subtype'), client: named.client || look(r, 'Client') || p.s.client, area: look(r, 'Area') || p.s.area, location: look(r, 'Location (as booked)', 'Location'), borough: look(r, 'City / Borough', 'City/Borough', 'City'), state: look(r, 'State'), photographer: look(r, 'Photographer(s)', 'Photographers', 'Photographer'), timeOfDay: look(r, 'Time of Day'), named: !!named.client, fileClient: look(r, 'Client') || p.s.client, sneakOnly: true, count: 0 };
          s.type = TYPE_FIX[s.type.toLowerCase()] || s.type; s.season = look(r, 'Season') || (+s.date.slice(5, 7) ? seasonOf(s.date) : ''); s.year = s.date.slice(0, 4); s.side = sideOf(s.type, over); k = shoots.push(s) - 1;
        }
        at.set(f, k);
      }
      if (k < 0) continue;
      shoots[k].count++; if (!p.sneak) shoots[k].sneakOnly = false; photos.push({ rel: p.rel, file: p.file, s: k, shoot: shoots[k], o: p.o, hour: p.hour, sneak: !!p.sneak, tags: (tags.get(p.rel) || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean), hero: false, dnp: false });
    }
    const aside = [...(list.aside || []), ...off.values()].map(s => { const c = obj(obj(names)[s.folder] || obj(names)[s.folder.replace(DNP, '')]).client; return { type: '', ...s, client: c || s.client, fileClient: s.client }; });
    return { shoots, photos, at, aside, customTypes: over.types || [] };
  }
  // Does a photo have this color or mood? (src/renderer/colors.js)
  function color(c, kind, v) {
    if (!c || !c.f) return 0;
    if (kind === 'family') return (c.f[v] || 0) >= .12 ? c.f[v] : 0;
    return { warm: c.w > .07, cool: c.w < -.02, bright: c.l > .6, moody: c.l < .34, vibrant: c.s > .42, muted: c.s < .24 && c.l > .35, bw: c.s < .06 }[v] ? 1 : 0;
  }
  // The shared labels, and which photo has which: the newest change wins, whoever made it (src/main/main.js).
  const STARTER = [['instagram', 'Good for Instagram', '#c13584'], ['blog', 'Good for Blog', '#2a9d8f'], ['hero', 'Homepage Hero', '#d4a017']];
  const labelDefs = d => (d && d.labels ? d.labels.filter(l => !l.deleted) : STARTER.map(([id, name, color]) => ({ id, name, color })));
  function labelsOn(own) { const on = {}; for (const o of own) for (const [rel, by] of Object.entries(obj(o && o.assign))) for (const [id, [v, at]] of Object.entries(by)) { const e = on[rel] = on[rel] || {}; if (!e[id] || at > e[id][1]) e[id] = [v, at]; } return (rel, id) => !!(on[rel] && on[rel][id] && on[rel][id][0]); }

  // ---------- posts: where one goes, and whose turn it is (src/renderer/posts.js) ----------
  const TO = {
    post: { place: 'instagram', label: 'Instagram post', short: 'Post', formats: ['portrait', 'tall', 'square', 'landscape'], max: 20, where: 'Instagram' }, story: { place: 'instagram', label: 'Instagram Story', short: 'Story', formats: ['story'], max: 10, where: 'Instagram Story' }, cover: { place: 'instagram', label: 'Reel cover', short: 'Reel cover', formats: ['reel'], max: 1, where: 'Instagram' },
    pin: { place: 'pinterest', label: 'Pinterest pin', short: 'Pin', formats: ['pin'], max: 10, where: 'Pinterest' }, google: { place: 'google', label: 'Google Business Profile', short: 'Google', formats: ['gwide', 'gsquare'], max: 5, where: 'Google' },
  };
  const FORMATS = { portrait: [1080, 1350], tall: [1080, 1440], square: [1080, 1080], landscape: [1080, 566], story: [1080, 1920], reel: [1080, 1920], pin: [1000, 1500], gwide: [1200, 900], gsquare: [1200, 1200] };
  const toOf = x => ('to' in x ? x.to || '' : 'post'), postTo = x => TO[toOf(x)] || null;
  // The fingerprint both of you say yes to. It has to come out exactly like on the Mac.
  const CONTENT = ['to', 'rels', 'look', 'crops', 'alts', 'caption', 'title', 'link', 'board', 'button', 'kind', 'start', 'end', 'code'];
  const sorted = v => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, sorted(v[k])])) : v);
  function norm(x, k) {
    let v = k === 'to' ? toOf(x) : x[k];
    if (typeof v === 'string') v = v.trim();
    if (k === 'look' && v) { const f = postTo(x) ? postTo(x).formats[0] : ''; if ((v.format || f) === f && (v.bg || 'white') === 'white') v = null; }
    if (k === 'crops' || k === 'alts') v = v && Object.fromEntries(Object.entries(v).filter(([r]) => (x.rels || []).includes(r)));
    if (k === 'kind' && v === 'update') v = null;
    if (!v || (typeof v === 'object' && !Object.keys(v).length)) return 0;
    return sorted(v);
  }
  function hash(str) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const sig = x => hash(JSON.stringify(CONTENT.map(k => norm(x, k)))), said = (x, who) => { const o = x.ok && x.ok[who]; return !!o && (o.sig === sig(x) || (Array.isArray(o.also) && o.also.includes(sig(x)))); };
  // The captions to pick from, like on the Mac (posts.js): the picked one's words are in `caption`.
  function choices(x) {
    const has = t => String(t || '').trim(), l = (x.caps || []).map(c => (c.id === x.cap ? { ...c, text: x.caption || '' } : c)).filter(c => c.id === x.cap || has(c.text));
    return l.length > 1 && l.some(c => c.id === x.cap) ? l : [];
  }
  const withCap = (x, id) => { const l = choices(x), c = l.find(y => y.id === id); return c ? { ...x, caps: l, cap: id, caption: c.text } : x; };
  const history = x => (x.log || []).slice().sort((a, b) => (a.at || '').localeCompare(b.at || ''));
  // mine: waiting for you. theirs: waiting for your partner. ready: you both said yes.
  function postState(x, me, them) {
    if (x.aside) return 'aside';
    const a = said(x, me), b = said(x, them);
    return (a && b) || (x.forced && x.forced.sig === sig(x)) ? 'ready' : b ? 'mine' : a ? 'theirs' : 'draft';
  }
  const lastNote = x => { const e = history(x).filter(y => /^(pitch|back|pass)$/.test(y.do)).pop(); return e && e.note ? e : null; };
  // Posts with a day first, in that order; then the rest in the order they were put.
  const byDate = l => l.map((x, k) => ({ x, k })).sort((a, b) => (a.x.date || '9').localeCompare(b.x.date || '9') || (a.x.time || '99').localeCompare(b.x.time || '99') || a.k - b.k).map(y => y.x);
  // Where a photo sits in its frame (composer.js, draw): left, top, width and height, as parts of the frame.
  function crop([W, H], iw, ih, c, whole) {
    if (c ? c.fit : whole) { const s = Math.min(W / iw, H / ih) * Math.min(c && c.zoom || 1, 1), w = iw * s, h = ih * s; return [(W - w) / 2 / W, (H - h) / 2 / H, w / W, h / H]; }
    const { zoom = 1, cx = .5, cy = .5 } = c || {}, s = Math.max(W / iw, H / ih) * zoom, w = iw * s, h = ih * s, at = (F, d, m) => Math.min(0, Math.max(F - d, F / 2 - m * d));
    return [at(W, w, cx) / W, at(H, h, cy) / H, w / W, h / H];
  }

  // The size a post's photos go out in, and where one sits in it. A lone wide photo on a tall card is shown whole.
  const shape = x => FORMATS[obj(x.look).format] || FORMATS[postTo(x) ? postTo(x).formats[0] : 'portrait'];
  // One nobody cropped by hand is centered on its people, if a Mac has found them (`boxes`, biggest first; faces.js and composer.js).
  function sit(x, rel, iw, ih, boxes) {
    const F = shape(x), own = obj(x.crops)[rel] || null, whole = x.rels.length < 2 && F[1] > F[0] * 1.1 && !/^(story|cover)$/.test(toOf(x)) && iw > ih * 1.05;
    return crop(F, iw, ih, own || (whole ? null : onPeople(F, iw, ih, boxes)), whole);
  }
  function onPeople(F, iw, ih, boxes) {
    if (!Array.isArray(boxes) || !boxes.length) return null;
    const big = boxes.filter(b => b.w * b.h > boxes[0].w * boxes[0].h * .25), l = boxes.length === 1 || !big.length ? [boxes[0]] : big, x1 = Math.min(...l.map(b => b.x)), y1 = Math.min(...l.map(b => b.y)), x2 = Math.max(...l.map(b => b.x + b.w)), y2 = Math.max(...l.map(b => b.y + b.h));
    return { zoom: 1, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 + .1 / Math.max(F[0] / F[1] * ih / iw, 1) };
  }
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  Object.assign(out, { merge, usedLine, standing, shape, sit, ymd, archive, place, color, labelDefs, labelsOn, TO, FORMATS, toOf, postTo, sig, choices, withCap, history, postState, lastNote, byDate, crop, apply, client, clientOf, dueOf, pickOf, base, state, tally, csv, photos, sideOf, SNEAK, obj });
})(typeof window === 'undefined' ? module.exports : (window.Lists = {}));
