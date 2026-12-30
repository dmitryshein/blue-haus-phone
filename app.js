// A small test: sign in with Google on a phone and show one photo from the archive. Read only.
// Nothing is sent anywhere but Google. The results that can be copied hold no names.
(() => {
  const $ = s => document.querySelector(s), C = window.CONFIG, SCOPE = 'https://www.googleapis.com/auth/drive.readonly', KEY = 'bh.token', STATE = 'bh.state';
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
  const home = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const STEPS = [['home', 'Opened from the Home Screen'], ['sign', 'Signed in'], ['find', 'Found the archive'], ['lists', 'Read your ratings and what not to use'], ['photo', 'Showed a photo']];
  const is = Object.fromEntries(STEPS.map(([k]) => [k, { at: '', say: '' }]));
  let token = null, A = null, way = '', busy = false;

  function paint() {
    $('#steps').innerHTML = STEPS.map(([k, t]) => `<li class="${is[k].at}"><i></i><span>${t}<small></small></span></li>`).join('');
    document.querySelectorAll('#steps small').forEach((el, i) => { const s = is[STEPS[i][0]].say; el.textContent = s; el.hidden = !s; });
  }
  const step = (k, at, say = '') => { is[k] = { at, say }; paint(); };
  const say = t => { $('#say').textContent = t; $('#say').hidden = !t; };
  const secs = ms => `${(ms / 1000).toFixed(1)} s`;
  function buttons() { $('#in').hidden = !!token; $('#next').hidden = !token || busy; $('#next').textContent = A ? 'Show another' : 'Try again'; $('#out').hidden = !token; $('#copy').hidden = !Object.values(is).some((x, i) => i && x.at === 'no') && is.photo.at !== 'ok'; if (token) $('#other').hidden = true; }

  // Signing in. Google's own window first; the other way leaves the page and comes back.
  const base = () => location.origin + location.pathname.replace(/index\.html$/, '');
  function gis() { return new Promise((ok, no) => { if (window.google && google.accounts) return ok(); const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => no(new Error('Google’s sign-in didn’t load')); document.head.append(s); }); }
  let client = null;
  function prepare() {
    return gis().then(() => { client = google.accounts.oauth2.initTokenClient({ client_id: C.clientId, scope: SCOPE, callback: r => (r.error ? refused(r.error) : signed(r, 'window')), error_callback: e => refused(e.type) }); });
  }
  function refused(why) {
    const text = { access_denied: 'Google didn’t let this account in. It may not be on the test list yet.', popup_closed: 'The Google window closed before it finished.', popup_failed_to_open: 'The phone didn’t open Google’s window.' }[why] || 'Google said no';
    step('sign', 'no', `${text} (${String(why).slice(0, 60)})`); $('#other').hidden = false; buttons();
  }
  function signed(r, how) {
    if (!String(r.scope || '').split(' ').includes(SCOPE)) { step('sign', 'no', 'Signed in, but without permission to see Drive files. Try again and tick the box for Google Drive.'); buttons(); return; }
    way = how; token = { t: r.access_token, until: Date.now() + (Number(r.expires_in) - 60) * 1000, how }; store.set(KEY, token); go();
  }
  $('#in').onclick = () => {
    say(''); $('#other').hidden = false;
    if (!client) { refused('the sign-in window isn’t ready'); return; }
    step('sign', 'now', 'Waiting for Google'); client.requestAccessToken();
  };
  $('#other').onclick = () => {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); store.set(STATE, state);
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: C.clientId, redirect_uri: base(), response_type: 'token', scope: SCOPE, state });
  };
  // Coming back from the other way: the answer is taken out of the address at once.
  function back() {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') && !h.has('error')) return false;
    history.replaceState(null, '', base()); const want = store.get(STATE); store.set(STATE, null);
    if (!want || h.get('state') !== want) { refused('it came back to a different window'); return true; }
    if (h.has('error')) { refused(h.get('error')); return true; }
    signed({ access_token: h.get('access_token'), expires_in: h.get('expires_in'), scope: h.get('scope') }, 'page'); return true;
  }
  function forget() { token = null; A = null; store.set(KEY, null); }
  $('#out').onclick = () => { const t = token && token.t; forget(); if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t); $('#photo').hidden = true; for (const k of ['sign', 'find', 'lists', 'photo']) is[k] = { at: '', say: '' }; say(''); paint(); buttons(); };

  // Google Drive, reading only.
  async function drive(path, params) {
    const r = await fetch(`https://www.googleapis.com/drive/v3/files${path}?${new URLSearchParams({ supportsAllDrives: 'true', ...params })}`, { headers: { Authorization: 'Bearer ' + token.t } });
    if (r.ok) return r;
    const e = await r.json().catch(() => ({})), why = JSON.stringify(e);
    if (r.status === 401) { forget(); throw new Error('The sign-in ran out. Sign in again.'); }
    if (/SERVICE_DISABLED|accessNotConfigured/.test(why)) throw new Error('The Google Drive API isn’t switched on yet in Google Cloud.');
    throw new Error(`Google Drive answered ${r.status}`);
  }
  const q = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  async function list(query) {
    const out = []; let pageToken = '';
    do { const j = await (await drive('', { q: `${query} and trashed=false`, fields: 'nextPageToken,files(id,name,mimeType,modifiedTime)', pageSize: '1000', includeItemsFromAllDrives: 'true', ...(pageToken ? { pageToken } : {}) })).json(); out.push(...j.files); pageToken = j.nextPageToken; } while (pageToken);
    return out;
  }
  const child = async (id, name) => (await list(`'${q(id)}' in parents and name='${q(name)}'`))[0];
  const read = async id => (await drive(`/${encodeURIComponent(id)}`, { alt: 'media' }));
  function csv(text) { // rows of fields, with quotes
    const rows = [[]]; let f = '', on = false;
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (on) { if (c === '"') { if (text[i + 1] === '"') { f += c; i++; } else on = false; } else f += c; } else if (c === '"') on = true; else if (c === ',') { rows.at(-1).push(f); f = ''; } else if (c === '\n') { rows.at(-1).push(f); f = ''; rows.push([]); } else if (c !== '\r') f += c; }
    rows.at(-1).push(f); return rows;
  }

  async function go() {
    let at = 'find'; say(''); step('sign', 'ok', way === 'before' ? 'Still signed in from last time' : way === 'window' ? 'With Google’s own window' : 'By leaving the page and coming back'); busy = true; buttons();
    try {
      let t = performance.now(); step('find', 'now');
      let root = null, top = {};
      for (const f of await list(`name='${q(C.archive)}' and mimeType='application/vnd.google-apps.folder'`)) { top = Object.fromEntries((await list(`'${q(f.id)}' in parents`)).map(x => [x.name, x.id])); if (top.Shoots && top._System) { root = f; break; } }
      if (!root) throw new Error('This account can’t see the archive folder. Is it shared with it?');
      step('find', 'ok', secs(performance.now() - t));

      at = 'lists'; t = performance.now(); step('lists', 'now');
      const [sys, sel] = await Promise.all([list(`'${q(top._System)}' in parents`), top._Selects ? list(`'${q(top._Selects)}' in parents and name='_ratings'`) : []]);
      const dont = sys.find(x => x.name === 'do_not_use.json'), index = sys.find(x => x.name === 'photo_index.csv');
      if (!dont || !index) throw new Error('Couldn’t check which photos not to use, so no photo is shown.');
      const people = sel[0] ? (await list(`'${q(sel[0].id)}' in parents`)).filter(x => /\.json$/.test(x.name)) : [];
      const [no, rows, ...rated] = await Promise.all([read(dont.id).then(r => r.json()), read(index.id).then(r => r.text()).then(csv), ...people.map(p => read(p.id).then(r => r.json()))]);
      const col = n => { const i = rows[0].findIndex(x => x.replace(/^\uFEFF/, '').trim() === n); if (i < 0) throw new Error('The photo list looks different than expected, so no photo is shown.'); return i; }, F = col('folder'), N = col('file'), D = col('do_not_post');
      const off = new Set([...Object.keys(no.shoots || {}), ...rated.flatMap(r => Object.keys((r.dontuse || {}).shoots || {}))]), offp = new Set([...Object.keys(no.photos || {}), ...rated.flatMap(r => Object.keys((r.dontuse || {}).photos || {}))]);
      for (const r of rows) if (/^y/i.test(r[D] || '') || /_DO-NOT-POST$/.test(r[F] || '')) off.add(r[F]); // one marked photo is enough to leave the whole shoot out
      const all = rows.slice(1).filter(r => r[N] && !off.has(r[F])).map(r => `${r[F]}/${r[N]}`).filter(p => !offp.has(p));
      const best = rated.length > 1 ? all.filter(p => rated.every(r => (r.photos || {})[p] >= 4)) : [];
      A = { shoots: top.Shoots, l: best.length ? best : all, best: best.length > 0, dirs: new Map() };
      if (!A.l.length) throw new Error('No photo to show.');
      step('lists', 'ok', `${all.length.toLocaleString('en-US')} photos, ${best.length.toLocaleString('en-US')} Top of the top, ${secs(performance.now() - t)}`);
      at = 'photo'; await show();
    } catch (e) { busy = false; fail(at, e); }
  }
  function fail(at, e) { step(at, 'no', /Failed to fetch|Load failed|NetworkError/.test(e.message) ? 'No connection to Google. Try again in a moment.' : e.message); if (at !== 'photo') A = null; if (!token) step('sign', '', ''); buttons(); }
  // Walks down to the photo by its folder names: Shoots / year / shoot / file.
  async function find(p) {
    const parts = p.split('/').slice(1), file = parts.pop(); let id = A.shoots, k = '';
    for (const n of parts) { k += '/' + n; if (!A.dirs.has(k)) A.dirs.set(k, ((await child(id, n)) || {}).id); id = A.dirs.get(k); if (!id) return null; }
    return child(id, file);
  }
  let url = '';
  async function show() {
    const p = A.l[Math.floor(Math.random() * A.l.length)], t = performance.now(); $('#next').disabled = true; step('photo', 'now');
    try {
      const f = await find(p); if (!f) throw new Error('That photo isn’t in Drive under this name. Try another.');
      const b = await (await read(f.id)).blob(), u = URL.createObjectURL(b); $('#img').src = u; await $('#img').decode(); if (url) URL.revokeObjectURL(url); url = u;
      const [, date, type] = /\/(\d{4}-\d\d-\d\d)_([^_/]+)/.exec(p) || []; $('#img').alt = type ? `A photo from a ${type.toLowerCase()}` : 'A photo from the archive';
      $('#cap').textContent = [A.best ? 'Top of the top' : '', type, date].filter(Boolean).join(' · '); $('#photo').hidden = false; $('#lead').hidden = true;
      step('photo', 'ok', `${(b.size / 1e6).toFixed(1)} MB in ${secs(performance.now() - t)}`);
    } finally { busy = false; $('#next').disabled = false; buttons(); }
  }
  $('#next').onclick = () => { if (Date.now() > token.until) { forget(); fail('photo', new Error('The sign-in ran out. Sign in again.')); return; } if (!A) { go(); return; } show().catch(e => fail('photo', e)); };

  // What to send back: the steps, the phone and the browser. No names, no addresses, no file names.
  $('#copy').onclick = async () => {
    const ua = navigator.userAgent, os = (/(iPhone OS|Android|Mac OS X) ([\d_.]+)/.exec(ua) || []).slice(1).join(' ').replace(/_/g, '.');
    const text = ['Blue Haus phone test', os || 'unknown phone', /CriOS|Chrome/.test(ua) ? 'Chrome' : 'Safari', ...STEPS.map(([k, t]) => `${is[k].at === 'ok' ? 'Yes' : is[k].at === 'no' ? 'NO ' : '-  '} ${t}${is[k].say ? `: ${is[k].say}` : ''}`)].join('\n');
    try { await navigator.clipboard.writeText(text); $('#copy').textContent = 'Copied'; setTimeout(() => { $('#copy').textContent = 'Copy the results'; }, 1600); } catch { say(text); $('#say').style.whiteSpace = 'pre-wrap'; }
  };

  if (window.top !== window) return; // never inside another page
  step('home', home ? 'ok' : '', home ? '' : 'Not yet. In Safari: Share, then Add to Home Screen.');
  if (!C.clientId) { say('Almost there: this page isn’t connected to Google yet.'); $('#in').disabled = true; return; }
  prepare().catch(() => {});
  if (back()) return;
  const old = store.get(KEY); if (old && old.until > Date.now()) { token = old; way = 'before'; go(); } else store.set(KEY, null);
  buttons();
})();
