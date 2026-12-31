// Signing in with Google, reading Google Drive, and saving to the shared lists.
// Nothing goes anywhere but Google, and nothing here ever changes a photo.
//
// Saving: every tap is first kept on this phone, then put into Drive's newest version of the list, so
// nothing the other person (or a Mac) saved in the meantime is lost, and nothing is lost without a
// connection either. A list that can't be read is never saved over.
(() => {
  const C = window.CONFIG, SCOPE = 'https://www.googleapis.com/auth/drive', KEY = 'bh.token', STATE = 'bh.state', QUEUE = 'bh.queue', HINT = 'bh.account';
  const API = 'https://www.googleapis.com/drive/v3/files', FOLDER = 'application/vnd.google-apps.folder';
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
  const wait = ms => new Promise(ok => { setTimeout(ok, ms); }), clone = v => JSON.parse(JSON.stringify(v));
  const on = { signed: () => {}, refused: () => {}, ended: () => {}, saving: () => {} };
  let token = null, client = null, endTimer = null;

  // ---------- signing in ----------
  // Google's own window first. The other way leaves the page and comes back.
  const base = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const gis = () => new Promise((ok, no) => { if (window.google && google.accounts) return ok(); const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Google’s sign-in didn’t load')); }; document.head.append(s); });
  let getting = null;
  const prepare = () => getting || (getting = gis().then(() => { client = google.accounts.oauth2.initTokenClient({ client_id: C.clientId, scope: SCOPE, callback: r => (r.error ? refused(r.error) : signed(r)), error_callback: e => refused(e.type) }); }).catch(() => { getting = null; }));
  const WHY = { access_denied: 'Google didn’t let this account in. It may not be on the test list yet.', popup_closed: 'The Google window closed before it finished.', popup_failed_to_open: 'The phone didn’t open Google’s window.', not_ready: 'Google’s sign-in isn’t loaded yet. Check the connection and try again.', other_window: 'Google’s answer came back to a different window. Try again.', no_box: 'Signed in, but without permission for Google Drive. Try again and tick the box for Google Drive.' };
  const refused = why => on.refused(WHY[why] || `Google said no (${String(why).slice(0, 60)})`);
  function signed(r) {
    if (!String(r.scope || '').split(' ').includes(SCOPE)) return refused('no_box');
    token = { t: r.access_token, until: Date.now() + (Number(r.expires_in) - 60) * 1000, scope: SCOPE }; store.set(KEY, token); watch(); on.signed(); flush();
  }
  // Has to be called from a tap, or the phone won't open Google's window.
  function signIn() {
    if (!client) { prepare(); return refused('not_ready'); }
    const hint = store.get(HINT); client.requestAccessToken(hint ? { prompt: '', login_hint: hint } : {});
  }
  function signInOtherWay() {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''), hint = store.get(HINT); store.set(STATE, state);
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: C.clientId, redirect_uri: base(), response_type: 'token', scope: SCOPE, state, ...(hint ? { login_hint: hint } : {}) });
  }
  // Coming back from the other way: the answer is taken out of the address at once.
  function comeBack() {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') && !h.has('error')) return false;
    history.replaceState(null, '', base()); const want = store.get(STATE); store.set(STATE, null);
    if (!want || h.get('state') !== want) refused('other_window'); else if (h.has('error')) refused(h.get('error')); else signed({ access_token: h.get('access_token'), expires_in: h.get('expires_in'), scope: h.get('scope') });
    return true;
  }
  // Google lets a page in for about an hour. A little before it's over, ask for the tap.
  function watch() { clearTimeout(endTimer); if (token) endTimer = setTimeout(() => ended(), Math.max(0, token.until - Date.now())); }
  function ended() { if (!token) return; token = null; store.set(KEY, null); clearTimeout(endTimer); on.ended(); }
  const live = () => { if (token && Date.now() > token.until) ended(); return !!token; };
  function start() { prepare(); if (comeBack()) return true; const old = store.get(KEY); if (old && old.scope === SCOPE && old.until > Date.now() + 30e3) { token = old; watch(); on.signed(); flush(); return true; } store.set(KEY, null); return false; }
  function signOut() { if (window.caches) caches.delete(SHELF).catch(() => {}); const t = token && token.t; token = null; clearTimeout(endTimer); [KEY, HINT].forEach(k => store.set(k, null)); if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t); }

  // ---------- Google Drive ----------
  const err = (text, more) => Object.assign(new Error(text), more);
  async function call(url, opt = {}, tries = 0) {
    if (!live()) throw err('Google needs a tap to go on.', { tap: true });
    const mine = token; let r;
    try { r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + mine.t, ...opt.headers } }); } catch { if (tries < 1 && !opt.method) { await wait(700); return call(url, opt, tries + 1); } throw err('No connection to Google.', { offline: true }); }
    if (r.ok) return r;
    const why = await r.text().catch(() => '');
    if (r.status === 401) { if (token === mine) ended(); throw err('Google needs a tap to go on.', { tap: true }); }
    if (/SERVICE_DISABLED|accessNotConfigured/.test(why)) throw err('The Google Drive API isn’t switched on in Google Cloud.');
    // Google was too busy, so nothing happened: the same can be asked again.
    if ((r.status === 429 || r.status >= 500 || /rateLimitExceeded/i.test(why)) && tries < 4 && opt.method !== 'POST') { await wait(500 * 2 ** tries + Math.random() * 300); return call(url, opt, tries + 1); }
    throw err(r.status === 403 ? 'This Google account isn’t allowed to do that in the archive.' : r.status === 404 ? 'That isn’t in Google Drive anymore.' : `Google Drive answered ${r.status}.`, { status: r.status });
  }
  const at = (id, params) => `${API}${id ? '/' + encodeURIComponent(id) : ''}?${new URLSearchParams({ supportsAllDrives: 'true', ...params })}`;
  const q = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  async function list(query, fields = 'id,name,mimeType') {
    const out = []; let pageToken = '';
    do { const j = await (await call(at('', { q: `${query} and trashed=false`, fields: `nextPageToken,files(${fields})`, pageSize: '1000', includeItemsFromAllDrives: 'true', ...(pageToken ? { pageToken } : {}) }))).json(); out.push(...j.files); pageToken = j.nextPageToken; } while (pageToken);
    return out;
  }
  const inside = (id, fields) => list(`'${q(id)}' in parents`, fields);
  const child = async (id, name, fields) => (await list(`'${q(id)}' in parents and name='${q(name)}'`, fields))[0];
  const info = async (id, fields) => (await call(at(id, { fields }))).json();
  const about = () => call('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,permissionId)');
  const read = id => call(at(id, { alt: 'media' }));
  const text = async id => (await read(id)).text();
  // The big lists (several MB each) stay on the phone until they change, so opening the app doesn't
  // download them every time. Signing out takes them away.
  const SHELF = 'bh-lists', shelf = () => (window.caches ? caches.open(SHELF) : Promise.reject(new Error('no shelf')));
  async function big(f) { // { id, name, modifiedTime }
    const key = `kept/${encodeURIComponent(f.name)}`, v = `${f.id} ${f.modifiedTime}`;
    try { const r = await (await shelf()).match(key); if (r && r.headers.get('x-version') === v) return await r.text(); } catch { /* then from Drive */ }
    const t = await text(f.id); shelf().then(c => c.put(key, new Response(t, { headers: { 'x-version': v } }))).catch(() => {}); return t;
  }
  // Everything in a few folders and the folders in them, down to `deep` levels: [{ …, top, path }]
  async function tree(tops, fields, deep = 3) {
    let level = tops.map(t => ({ id: t.id, top: t.id, path: '' })); const out = [];
    for (let d = 0; level.length && d <= deep; d++) {
      const by = new Map(level.map(x => [x.id, x])), ids = [...by.keys()], got = [];
      const parts = []; for (let i = 0; i < ids.length; i += 40) parts.push(ids.slice(i, i + 40));
      for (const l of await Promise.all(parts.map(p => list(`(${p.map(i => `'${q(i)}' in parents`).join(' or ')})`, `parents,mimeType,${fields}`)))) got.push(...l);
      level = [];
      const names = new Map(); // Drive allows two files with one name; a Mac shows the later one as "x (1).jpg"
      for (const f of got.sort((a, b) => String(a.createdTime || '').localeCompare(String(b.createdTime || '')))) {
        const p = by.get((f.parents || []).find(x => by.has(x))); if (!p) continue;
        const k = `${p.id}/${f.name}`, n = names.get(k) || 0; names.set(k, n + 1);
        const path = p.path + (n ? f.name.replace(/(\.[^.]+)?$/, e => ` (${n})${e}`) : f.name);
        if (f.mimeType === FOLDER) { if (!/^[._]/.test(f.name)) level.push({ id: f.id, top: p.top, path: path + '/' }); } else out.push({ ...f, top: p.top, path });
      }
    }
    return out;
  }

  // ---------- pictures of big files ----------
  // Edits are 10 to 15 MB. Google makes smaller copies of them, which phones may or may not be allowed to
  // show straight away, so the first picture finds out which way works.
  let how = '', trying = null;
  const sized = (f, px) => f.thumbnailLink.replace(/=[swh]\d+[^/]*$/, '') + `=s${px}`;
  const loads = src => new Promise((ok, no) => { const i = new Image(); i.referrerPolicy = 'no-referrer'; const t = setTimeout(no, 12e3); i.onload = () => { clearTimeout(t); ok(src); }; i.onerror = () => { clearTimeout(t); no(new Error('no picture')); }; i.src = src; });
  const blobbed = async r => URL.createObjectURL(await r.blob());
  async function copy(f, px) {
    const src = sized(f, px);
    if (how !== 'key') try { const u = await loads(src); how = 'plain'; return u; } catch (e) { if (how) throw e; }
    const r = await fetch(src, { headers: { Authorization: 'Bearer ' + (token || {}).t }, referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('no picture');
    const u = await blobbed(r); how = 'key'; return u;
  }
  // light: only ever a small copy, never the whole photo. real: the photo itself, for one that just changed,
  // because Google's copy can still be of the old version.
  async function picture(f, px, { light, real } = {}) {
    if (f.thumbnailLink && !real) {
      if (!how) { if (trying) await trying.catch(() => {}); }
      const p = copy(f, px); if (!how && !trying) { trying = p; p.catch(() => {}).finally(() => { trying = null; }); }
      try { return await p; } catch (e) { if (light) throw e; }
    }
    if (light) throw new Error('no picture');
    return blobbed(await read(f.id));
  }

  // ---------- the shared lists ----------
  // A list is a small JSON file: { dir: the folder's id, name }. `has` is what's known of Drive's version.
  const lists = new Map();
  let queue = store.get(QUEUE); if (!Array.isArray(queue)) queue = [];
  const FIELDS = 'id,name,headRevisionId,modifiedTime,capabilities(canEdit)';
  const find = async l => (await list(`'${q(l.dir)}' in parents and name='${q(l.name)}'`, FIELDS)).sort((a, b) => String(b.modifiedTime).localeCompare(String(a.modifiedTime)))[0] || null;
  const sheet = name => /\.csv$/.test(name); // the Used list is a sheet: here it's { t: its text }
  function parse(t, name) { if (sheet(name)) { if (/^\W*date\b/.test(t)) return { t }; throw err(`${name} can’t be read right now, so nothing was saved over it.`, { unread: true }); } let v = null; try { v = JSON.parse(t); } catch { /* below */ } if (!v || typeof v !== 'object' || Array.isArray(v)) throw err(`${name} can’t be read right now, so nothing was saved over it.`, { unread: true }); return v; }
  async function newest(l) {
    let f = await find(l);
    // Google's list can be a moment behind on a file that was only just made.
    if (!f && l.has && l.has.id) { const n = await info(l.has.id, FIELDS + ',trashed').catch(e => { if (e.status === 404) return null; throw e; }); if (n && !n.trashed) f = n; }
    if (!f) return (l.has = { id: '', head: '', value: {} });
    if (l.has && l.has.id === f.id && l.has.head === f.headRevisionId) return l.has;
    // The version and what's in it have to belong together.
    for (let k = 0; k < 4; k++) { const v = parse(await text(f.id), l.name), n = await info(f.id, FIELDS); if (n.headRevisionId === f.headRevisionId) return (l.has = { id: f.id, head: f.headRevisionId, value: v, can: (f.capabilities || {}).canEdit !== false }); Object.assign(f, n); }
    throw err('That list keeps changing. Trying again in a moment.', { offline: true });
  }
  async function write(l, id, value) {
    const body = sheet(l.name) ? value.t : JSON.stringify(value, null, 1), type = sheet(l.name) ? 'text/csv' : 'application/json', F = 'fields=id,headRevisionId&supportsAllDrives=true', U = 'https://www.googleapis.com/upload/drive/v3/files';
    if (id) return (await call(`${U}/${encodeURIComponent(id)}?uploadType=media&${F}`, { method: 'PATCH', headers: { 'Content-Type': type }, body })).json();
    if (l.only) throw err('That list isn’t in the archive yet.');
    const b = 'bh' + Math.random().toString(36).slice(2), form = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: l.name, parents: [l.dir], mimeType: type })}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n${body}\r\n--${b}--`;
    return (await call(`${U}?uploadType=multipart&${F}`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: form })).json();
  }
  // Puts the changes into Drive's newest version. Drive can't say "only if nobody else saved", so it's
  // checked right before and right after. If someone got in between, theirs is taken and ours put in again.
  async function save(l, changes, between) {
    let over = null; // what someone saved in the second between our last look and our save
    for (let k = 0; k < 6; k++) {
      const has = await newest(l), value = clone(over || has.value), hit = Lists.apply(value, changes);
      if (!hit && !over) return;
      if (has.can === false) throw err('This Google account can look at the archive, but not save to it.');
      if (between) await between(k);
      if (has.id ? (await info(has.id, FIELDS)).headRevisionId !== has.head : await find(l)) { over = null; continue; }
      const was = has.head, w = await write(l, has.id, value);
      l.has = { id: w.id, head: w.headRevisionId, value, can: true };
      const [now, before] = await Promise.all([find(l), has.id ? earlier(w.id, w.headRevisionId) : '']);
      over = null;
      if (now && (now.id !== w.id || now.headRevisionId !== w.headRevisionId)) continue; // saved again since, or another file took its place
      if (before && before !== was) { over = parse(await (await call(`${API}/${encodeURIComponent(w.id)}/revisions/${encodeURIComponent(before)}?alt=media`)).text(), l.name); continue; }
      return;
    }
    throw err('That list keeps changing. Trying again in a moment.', { offline: true });
  }
  async function earlier(id, head) {
    try {
      const all = []; let pageToken = '';
      do { const j = await (await call(`${API}/${encodeURIComponent(id)}/revisions?${new URLSearchParams({ fields: 'nextPageToken,revisions(id)', pageSize: '1000', ...(pageToken ? { pageToken } : {}) })}`)).json(); all.push(...(j.revisions || [])); pageToken = j.nextPageToken; } while (pageToken);
      const i = all.findIndex(r => r.id === head); return i > 0 ? all[i - 1].id : '';
    } catch { return ''; }
  }

  // ---------- what's waiting on this phone ----------
  const mineOf = name => queue.filter(c => c.list === name);
  const keep = () => { const l = queue.filter(c => !c.passing); if (!store.set(QUEUE, l.length ? l : null)) // `passing`: found in the archive, so it can be found there again: never kept on the phone
    say('This phone has no room to keep changes. Leave the app open until it says Saved.'); };
  let problem = '', busy = false, timer = null, again = 0;
  const say = t => { problem = t || ''; on.saving({ left: queue.length, busy, problem }); };
  // only: a list this phone never starts by itself, if it isn't there.
  const addList = (name, dir, file, only) => { const l = lists.get(name); if (!l || l.dir !== dir || l.name !== file) lists.set(name, { dir, name: file, only, has: null, shown: null }); };
  // The list as it should look now: Drive's version with this phone's changes in it.
  function value(name) { const l = lists.get(name); if (!l || !l.has) return {}; if (!l.shown) { l.shown = clone(l.has.value); Lists.apply(l.shown, mineOf(name)); } return l.shown; }
  async function load(name) { const l = lists.get(name), was = l.has; await newest(l); if (l.has !== was) l.shown = null; return value(name); }
  // What's known of a list is let go: it's read again when it's needed.
  const forget = name => { const l = lists.get(name); if (l) l.has = l.shown = null; };
  // `after`: another change this one has to wait for (its n), also when that's in another list.
  function change(name, c, soon = 700) {
    const x = { ...c, list: name, at: new Date().toISOString(), n: `${Date.now()}${Math.random().toString(36).slice(2, 6)}` };
    value(name); queue.push(x); keep(); const l = lists.get(name); if (l && l.shown) Lists.apply(l.shown, [x]);
    say(problem); clearTimeout(timer); timer = setTimeout(flush, Math.max(0, Math.min(soon, +queue[0].n.slice(0, 13) + 15e3 - Date.now()))); return x; // never longer than 15 seconds, also when someone keeps going
  }
  async function flush() {
    clearTimeout(timer);
    if (busy || !queue.length || !live()) return;
    busy = true; say('');
    let fail = null;
    for (const name of new Set(queue.map(c => c.list))) {
      const l = lists.get(name), all = mineOf(name), hold = all.findIndex(c => c.after && queue.some(x => x.n === c.after)), mine = hold < 0 ? all : all.slice(0, hold); if (!l || !mine.length) continue; // its list isn't known yet, for example right after opening
      try { await save(l, mine); const done = new Set(mine.map(c => c.n)); queue = queue.filter(c => !done.has(c.n)); keep(); l.shown = null; } catch (e) { fail = e; }
    }
    busy = false; again = fail ? again + 1 : 0;
    say(fail && !fail.tap ? fail.message : '');
    if (queue.some(c => lists.has(c.list)) && live()) timer = setTimeout(flush, fail ? Math.min(60e3, 2000 * 2 ** again) : 300);
  }
  addEventListener('online', () => { again = 0; flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (!live() && store.get(HINT)) on.ended(); else flush(); });

  // ---------- can this phone save? ----------
  // Tried on a throwaway list of its own next to the others, which is taken away again right after.
  // Someone else saving at the same moment is part of the try: both changes have to be there at the end.
  async function test(dir) {
    const l = { dir, name: `_phone_test_${Math.random().toString(36).slice(2, 8)}.json` }, rate = (who, key) => ({ op: 'rate', who, keys: [key], stars: 4, at: new Date().toISOString() }), t = performance.now(); let id = '';
    try {
      await save(l, [rate('test', 'one')]); id = l.has.id; const once = performance.now() - t;
      let did = false;
      await save(l, [rate('test', 'two')], async () => { if (did) return; did = true; const v = clone(l.has.value); Lists.apply(v, [rate('test', 'three')]); await write(l, id, v); });
      const v = parse(await text(id), l.name);
      if (!['one', 'two', 'three'].every(k => v.photos[k] === 4)) throw err('A change got lost in the test, so saving stays off on this phone.');
      return Math.round(once);
    } finally { if (id || (l.has && l.has.id)) await call(at(id || l.has.id, {}), { method: 'DELETE' }).catch(() => {}); }
  }

  // ---------- moving a client's folder ----------
  async function move(id, from, to) { await call(at(id, { addParents: to, removeParents: from, fields: 'id,parents' }), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' }); }
  const folder = async (parent, name) => (await call(at('', { fields: 'id,name' }), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, parents: [parent], mimeType: FOLDER }) })).json();

  window.Drive = { on, start, signIn, signInOtherWay, signOut, live, store, list, about, inside, child, info, read, text, big, tree, picture, addList, value, load, forget, has: name => { const l = lists.get(name); return !!(l && l.has); }, there: name => { const l = lists.get(name); return !!(l && l.has && l.has.id); }, change, flush, test, move, folder, FOLDER, hint: v => store.set(HINT, v), waiting: () => queue.length, drop: () => { queue = []; keep(); }, way: () => how, until: () => (token ? token.until : 0) };
})();
