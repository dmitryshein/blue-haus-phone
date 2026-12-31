// Looking at finished edits before the client gets them, the same as on the Mac: every photo is Good or
// Needs changes (with a note), and Approve moves the client's folder to _Approved. Nothing in it changes.
(() => {
  const { $, esc, n, icon, toast } = UI, { state, tally } = Lists;
  const SAY = ['Brighter', 'Darker', 'Crop tighter', 'Straighten', 'Skin', 'Color', 'Remove something'], BADGE = { good: ['check', 'Good'], fix: ['edit', 'Needs changes'], new: ['refresh', 'New version'] };
  const BASIC = 'id,name,size,createdTime,modifiedTime';
  let all = null, why = '', at = 0, done = [], E = null, turn = 0;

  const marks = c => Lists.obj(Lists.obj(Drive.value('edits')[c.name]).marks);
  const may = () => App.saves() && App.approvers().includes(App.me());
  const shape = (c, files) => Object.assign(c, Lists.client(files.map(f => ({ ...f, size: Number(f.size) }))));
  const short = t => (t.match(/\d{3,}\D*(?:\d{1,2})?$/) || [t])[0];
  const few = l => l.slice(0, 5).join(', ') + (l.length > 5 ? ` and ${l.length - 5} more` : '');

  // ---------- which clients there are ----------
  const born = f => Math.min(...[f.createdTime, f.modifiedTime].map(t => new Date(t).getTime()).filter(Boolean));
  async function load() {
    try {
      const top = (await Drive.inside(App.dirs().edit, 'id,name,mimeType,createdTime,modifiedTime')).filter(f => f.mimeType === Drive.FOLDER && !/^[._]/.test(f.name) && Lists.clientOf(f.name));
      const [files] = await Promise.all([Drive.tree(top, BASIC), Drive.load('edits')]), by = new Map(top.map(t => [t.id, []])), was = new Map((all || []).map(c => [c.id, c]));
      files.forEach(f => by.get(f.top).push(f));
      all = top.map(t => { const made = born(t), old = was.get(t.id) || {}; return shape({ id: t.id, name: t.name, client: Lists.clientOf(t.name), sneak: Lists.SNEAK.test(t.name), made, due: Lists.dueOf(t.name, made), cover: old.cover, seen: old.seen }, by.get(t.id)); });
      all.sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.made - b.made); why = ''; at = Date.now();
    } catch (e) { why = e.message; if (!all && e.tap) why = ''; }
  }
  // What to say about one: is it ready, and what's left.
  function standing(c) {
    const t = tally(c.files, marks(c)), full = c.of ? c.done >= c.of : c.files.length > 0, left = t[''] + t.new;
    const ready = full && !t.fix, line = [c.of ? (full ? `All ${n(c.of, 'pick')} edited` : `${c.done} of ${n(c.of, 'pick')} edited`) : n(c.files.length, 'edit'), t.fix ? `${t.fix} to change` : '', t.new ? n(t.new, 'new version') : '', t.good && left ? `${left} left to check` : t.good && !t.fix ? 'all good' : ''].filter(Boolean);
    return { t, ready, left, line: line.join(' · ') };
  }

  // ---------- on the first screen ----------
  // Whoever approves finds what's ready under "Waiting for you" (today.js), with the approved ones and their
  // Undo. Here is the rest. `skip`: the ones that are up there already.
  const jobs = () => (all || []).filter(c => c.files.length).map(c => ({ c, s: standing(c) }));
  const row = ({ c, s }, title, line) => `<button class="row" data-c="${esc(c.id)}"><span class="cover"></span><span class="grow"><b>${title || esc(c.client)}${c.sneak ? ' <em>Sneak peeks</em>' : ''}</b><small>${esc(line || s.line)}</small></span>${c.due ? `<span class="due ${c.due < UI.today() ? 'late' : ''}">Due ${esc(UI.day(c.due))}</span>` : ''}</button>`;
  const said = () => done.map((d, i) => `<div class="row said"><span class="ok">${icon('check')}</span><span class="grow"><b>${esc(d.c.client)}</b><small>Approved</small></span><button class="pill" data-undo="${i}">Undo</button></div>`).join('');
  function wire(el) {
    el.querySelectorAll('[data-c]').forEach(b => { const c = all.find(x => x.id === b.dataset.c); b.onclick = () => open(c); cover(c, $('.cover', b)); });
    el.querySelectorAll('[data-undo]').forEach(b => { b.onclick = () => undo(done[+b.dataset.undo]); });
  }
  function home(el, skip = new Set()) {
    if (!all) { el.innerHTML = why ? `<h2>Edits</h2><p class="soft">${esc(why)}</p>` : ''; return; }
    const list = jobs().filter(x => !skip.has(x.c.id)), ready = list.filter(x => x.s.ready), rest = list.filter(x => !x.s.ready), none = all.length - jobs().length;
    el.innerHTML = `${ready.length ? `<h2>Ready to check</h2>${ready.map(x => row(x)).join('')}` : ''}${rest.length ? `<h2>Still being edited</h2>${rest.map(x => row(x)).join('')}` : ''}${none ? `${rest.length || ready.length ? '' : '<h2>Edits</h2>'}<p class="soft">${n(none, list.length || skip.size ? 'more shoot' : 'shoot')} ${none === 1 ? 'has' : 'have'} no edits yet.</p>` : ''}${why ? `<p class="soft">${esc(why)}</p>` : ''}`;
    wire(el);
  }
  async function cover(c, el) {
    try {
      if (!c.cover) { const f = c.files[0]; c.cover = await Drive.picture(await Drive.info(f.id, 'id,thumbnailLink'), 240, { light: true }); }
      if (el.isConnected) { const i = new Image(); i.referrerPolicy = 'no-referrer'; i.alt = ''; i.src = c.cover; el.append(i); }
    } catch { /* no picture yet: the row is fine without */ }
  }

  // ---------- one client ----------
  function open(c) { E = { c, only: '', i: -1, pics: new Map(), busy: false, ready: false }; turn++; UI.go({ show: grid, hide: leave, name: 'edits' }); reread(E); }
  function leave() { if (!E) return; for (const p of E.pics.values()) p.then(u => { if (/^blob:/.test(u) && u !== E?.c.cover) URL.revokeObjectURL(u); }, () => {}); E = null; }
  async function fresh(c) { return shape({ ...c }, await Drive.tree([c], `${BASIC},thumbnailLink`)); }
  async function reread(me) {
    try { const [c] = await Promise.all([fresh(me.c), Drive.load('edits')]); if (E !== me) return; const cur = me.i >= 0 ? me.c.files[me.i] : null; Object.assign(me.c, c); me.ready = true; me.why = ''; if (cur) me.i = Math.max(0, me.c.files.findIndex(f => f.key === cur.key)); } catch (e) { if (E !== me) return; me.why = e.message; }
    if (UI.top().name === 'edits') grid(true); else if (UI.top().name === 'edit' && me.i >= 0) paint();
  }
  // Pictures are asked for once, and thrown away when the client is closed.
  const lately = f => Date.now() - new Date(f.modifiedTime).getTime() < 15 * 6e4;
  function pic(f, px, opt) { const k = `${f.id}|${f.size}|${px}`, me = E; if (!me.pics.has(k)) { const p = Drive.picture(f, px, opt); me.pics.set(k, p); p.catch(() => me.pics.delete(k)); } return me.pics.get(k); }
  let eye = null;
  function grid(same) {
    if (!E) return;
    const me = E, c = me.c, m = marks(c), s = standing(c), t = s.t, y = same === true ? scrollY : 0;
    const tabs = [['', 'All', c.files.length], ['fix', 'To change', t.fix], ['new', 'New versions', t.new], ['left', 'Not checked', t['']]].filter(x => !x[0] || x[2] || me.only === x[0]);
    const show = c.files.map((f, i) => ({ f, i, st: state(f, m, c.files) })).filter(x => !me.only || x.st.s === (me.only === 'left' ? '' : me.only));
    $('#app').innerHTML = `<div class="page"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><div class="grow"><h1>${esc(c.client)}</h1><p>${c.sneak ? 'Sneak peeks · ' : ''}${c.due ? `Due ${esc(UI.day(c.due))} · ` : ''}${esc(c.of ? (c.missing.length ? `${c.of - c.missing.length} of ${n(c.of, 'pick')} edited` : `All ${n(c.of, 'pick')} edited`) : n(c.files.length, 'edit'))}</p></div></header>
      ${tabs.length > 1 ? `<div class="chips slide">${tabs.map(([k, l, q]) => `<button data-only="${k}" aria-pressed="${me.only === k}">${l}<small>${q}</small></button>`).join('')}</div>` : ''}
      ${c.missing.length ? `<p class="soft">No edit yet for ${esc(few(c.missing.map(short)))}</p>` : ''}${me.why ? `<p class="soft">${esc(me.why)}</p>` : ''}${may() ? '' : `<p class="soft">${esc(App.saves() ? `${App.approvers().map(App.nameOf).join(' or ') || 'Someone else'} approves these.` : 'Saving is off on this phone, so this is only to look at.')}</p>`}
      <div class="tiles">${show.map(({ f, i, st }) => `<button class="tile ${st.s}" data-i="${i}" aria-label="${esc(`${f.name}${st.s ? `, ${BADGE[st.s][1]}` : ''}`)}"><span class="ph"><small>${esc(short(Lists.base(f.name)))}</small></span>${st.s ? `<i>${icon(BADGE[st.s][0])}</i>` : ''}</button>`).join('') || '<p class="soft">None right now.</p>'}</div>
      <div class="foot">${may() || t.fix ? `<button class="big" id="start">${may() ? (s.left && s.left < c.files.length ? `Check the other ${s.left}` : s.left ? 'Check one by one' : 'Look again') : 'Go through the notes'}</button>` : ''}${may() ? `<button class="big ${t.fix || s.left ? 'alt' : 'go'}" id="approve" ${me.ready ? '' : 'disabled'}>Approve all ${c.files.length}</button>` : ''}</div></div>`;
    $('#back').onclick = UI.back;
    document.querySelectorAll('[data-only]').forEach(b => { b.onclick = () => { me.only = b.dataset.only; grid(true); }; });
    if ($('#start')) $('#start').onclick = () => { const k = [may() ? 'new' : 'fix', may() ? '' : 'fix'].map(v => c.files.findIndex(f => state(f, m, c.files).s === v)).filter(i => i >= 0); one(k.length ? Math.min(...k) : 0); };
    if ($('#approve')) $('#approve').onclick = approve;
    if (eye) eye.disconnect();
    eye = new IntersectionObserver(l => l.forEach(x => { if (!x.isIntersecting) return; eye.unobserve(x.target); const f = c.files[+x.target.dataset.i], ph = $('.ph', x.target); if (me !== E || !f || !f.thumbnailLink) return; pic(f, 400, { light: true }).then(u => { const i = new Image(); i.referrerPolicy = 'no-referrer'; i.alt = ''; i.src = u; ph.append(i); }, () => {}); }), { rootMargin: '400px' });
    document.querySelectorAll('.tile').forEach(b => { b.onclick = () => one(+b.dataset.i); eye.observe(b); });
    scrollTo(0, y);
  }

  // ---------- one by one ----------
  let Z = null;
  function one(i) { E.i = i; UI.go({ show: frame, hide: () => { if (E) E.i = -1; Z = null; }, name: 'edit' }); }
  function frame() {
    $('#app').innerHTML = `<div class="full"><header class="top"><button class="round" id="back" aria-label="All photos">${icon('back')}</button><div class="grow"><h1 id="which"></h1><p id="count"></p></div></header>
      <div class="stage" id="stage"></div><div id="saidof"></div><div class="two" id="marks" ${may() ? '' : 'hidden'}><button id="fix">${icon('edit')} Needs changes</button><button id="good">${icon('check')} Good</button></div></div>`;
    $('#back').onclick = UI.back;
    Z = UI.zoom($('#stage'), { swipe: d => step(d), big: () => sharper() });
    $('#good').onclick = good; $('#fix').onclick = fix; paint();
  }
  const step = d => { const k = E.i + d; if (k < 0 || k >= E.c.files.length) return; E.i = k; paint(); };
  const next = () => { if (E.i < E.c.files.length - 1) step(1); else { E.only = ''; UI.back(); } };
  function paint() {
    const me = E, c = me.c, f = c.files[me.i]; if (!f || !$('#stage')) return;
    const m = marks(c), st = state(f, m, c.files), t = tally(c.files, m), mine = `${f.id}|${f.size}`;
    $('#which').textContent = `${me.i + 1} of ${c.files.length}`; $('#count').textContent = [short(Lists.base(f.name)), t.good ? `${t.good} good` : '', t.fix ? `${t.fix} to change` : ''].filter(Boolean).join(' · ');
    const by = st.m && st.m.by !== App.me() ? ` ${App.nameOf(st.m.by)}` : '';
    $('#saidof').innerHTML = st.s && st.s !== 'good' ? `<p class="note ${st.s}">${icon(BADGE[st.s][0])}<span><b>${st.s === 'new' ? 'New version. Before, it needed' : 'Needs changes'}</b>${st.m.note ? `: ${esc(st.m.note)}` : st.s === 'new' ? ' changes' : ''}${st.s === 'fix' && by ? `<small>${esc(by)}</small>` : ''}</span></p>` : '';
    $('#good').classList.toggle('on', st.s === 'good'); $('#fix').classList.toggle('on', st.s === 'fix'); $('#good').setAttribute('aria-pressed', st.s === 'good'); $('#fix').setAttribute('aria-pressed', st.s === 'fix');
    const stage = $('#stage'); if (stage.dataset.k === mine) return;
    stage.dataset.k = mine; stage.innerHTML = '<div class="spin"></div>'; Z.reset(); const my = ++turn;
    const put = (u, sharp) => { if (my !== turn || !stage.isConnected) return; let i = $('img', stage); if (!i) { stage.innerHTML = ''; i = new Image(); i.referrerPolicy = 'no-referrer'; i.alt = f.name; i.draggable = false; stage.append(i); } else if (i.dataset.sharp && !sharp) return; if (sharp) i.dataset.sharp = 1; i.src = u; };
    const real = x => { const s = state(x, m, c.files).s; return s === 'new' || lately(x); };
    if (f.thumbnailLink && !real(f)) pic(f, 400, { light: true }).then(u => put(u), () => {});
    pic(f, 2048, { real: real(f) }).then(u => put(u, 1), e => { if (my !== turn || !stage.isConnected || $('img', stage)) return; delete stage.dataset.k; stage.innerHTML = `<p class="soft">This photo can’t be shown right now. ${esc(e.message === 'no picture' ? '' : e.message)}</p>`; });
    for (const x of [c.files[me.i + 1], c.files[me.i + 2], c.files[me.i - 1]]) if (x && !(real(x) && x !== c.files[me.i + 1])) pic(x, 2048, { real: real(x) }).catch(() => {});
  }
  // Zoomed in: a bigger copy, once.
  function sharper() {
    const f = E && E.c.files[E.i], i = $('#stage img'), my = turn; if (!f || !i || i.dataset.big || !f.thumbnailLink || /^blob:/.test(i.src) && Drive.way() !== 'key') return;
    i.dataset.big = 1; Drive.picture(f, 4096, { light: true }).then(u => { if (my === turn && i.isConnected) { i.src = u; if (/^blob:/.test(u)) E.pics.set(`${f.id}|big`, Promise.resolve(u)); } }, () => {});
  }

  // ---------- marks ----------
  const put = (f, v) => Drive.change('edits', { op: 'mark', folder: E.c.name, key: f.key, v: v ? { ...v, size: f.size, pick: f.pick, by: App.me(), at: new Date().toISOString() } : null });
  function good() { const f = E && E.c.files[E.i]; if (!f) return; if (state(f, marks(E.c), E.c.files).s === 'good') { put(f, null); paint(); return; } put(f, { ok: 1 }); paint(); next(); }
  function fix() {
    const f = E && E.c.files[E.i]; if (!f) return; // tapped while the last one was closing
    const st = state(f, marks(E.c), E.c.files), was = st.s === 'fix', me = E;
    const s = UI.open(`<h2>What should change?</h2><div class="chips">${SAY.map(t => `<button data-say="${esc(t)}">${esc(t)}</button>`).join('')}</div><textarea id="text" rows="3" maxlength="400" placeholder="A few words, or leave it empty"></textarea><button class="big" id="save">Save and go on</button>${was ? '<button class="big alt" id="off">It’s fine after all</button>' : ''}`), t = $('#text', s);
    t.value = was ? st.m.note || '' : '';
    s.querySelectorAll('[data-say]').forEach(b => { b.onclick = () => { const v = t.value.trim(); t.value = v ? `${v.replace(/[.,]$/, '')}, ${b.dataset.say.toLowerCase()}` : b.dataset.say; }; });
    $('#save', s).onclick = () => { const note = t.value.replace(/\s+/g, ' ').trim(); UI.shut(); if (E !== me) return; put(f, { ok: 0, note }); paint(); next(); };
    if (was) $('#off', s).onclick = () => { UI.shut(); if (E !== me) return; put(f, null); paint(); };
  }

  // ---------- approving ----------
  const low = t => t.normalize('NFC').toLowerCase();
  async function shift(c, from, to) {
    if ((await Drive.inside(to, 'name')).some(f => low(f.name) === low(c.name))) throw new Error(`There’s already a folder called “${c.name}” there.`);
    const now = await Drive.info(c.id, 'parents,trashed');
    if (now.trashed || !(now.parents || []).includes(from)) throw new Error('That folder has moved. It may be approved already.');
    await Drive.move(c.id, from, to);
  }
  async function approve() {
    const me = E, c = me.c, t = tally(c.files, marks(c)), k = c.files.length, who = `${c.client}${c.sneak ? ' (sneak peeks)' : ''}`;
    const dir = f => f.key.split('/').slice(0, -1).join('/'), main = c.files.map(dir).find(h => /^edits?$/i.test(h)), stray = c.files.filter(f => dir(f) !== main).length;
    const but = [t.fix ? `${n(t.fix, 'photo')} still ${t.fix === 1 ? 'needs' : 'need'} changes.` : '', t.new ? `${n(t.new, 'new version')} ${t.new === 1 ? 'hasn’t' : 'haven’t'} been looked at.` : '', c.missing.length ? `${n(c.missing.length, 'pick')} ${c.missing.length === 1 ? 'has' : 'have'} no edit yet: ${few(c.missing.map(short))}.` : '', stray ? `${n(stray, 'photo')} ${stray === 1 ? 'isn’t' : 'aren’t'} right inside the Edits folder, and won’t be filed in the archive.` : ''].filter(Boolean);
    if (!(await UI.ask(`Approve ${who}?`, [...but, `${n(k, 'photo')}. The folder moves to _Approved, ready to send to the client.`], but.length ? 'Approve anyway' : 'Approve', !!t.fix)) || E !== me || me.busy) return;
    me.busy = true; const b = $('#approve'); if (b) { b.disabled = true; b.textContent = 'Approving'; }
    try {
      // Something that came in or changed since it was looked at has to be looked at first.
      const now = await fresh(c), seen = new Map(c.files.map(f => [f.key, f.size]));
      if (now.files.length !== seen.size || now.files.some(f => seen.get(f.key) !== f.size)) { Object.assign(c, now); me.busy = false; if (E === me) grid(true); toast('Photos came in or changed while you were looking. Check them first.'); return; }
      const D = App.dirs(); if (!D.done) D.done = (await Drive.child(D.edit, '_Approved') || await Drive.folder(D.edit, '_Approved')).id;
      await shift(c, D.edit, D.done);
      Drive.change('edits', { op: 'approved', folder: c.name, v: { by: App.me(), at: new Date().toISOString(), photos: k } }, 0);
      all = all.filter(x => x.id !== c.id); const d = { c }; done.unshift(d);
      if (E === me) UI.back(); else App.home();
      toast(`${who} is approved`, 'Undo', () => undo(d));
    } catch (e) { me.busy = false; if (E === me) grid(true); toast(`Couldn’t approve it. ${e.message}`, '', null, 7000); }
  }
  async function undo(d) {
    if (!d || d.busy) return; d.busy = true;
    try { const D = App.dirs(); await shift(d.c, D.done, D.edit); Drive.change('edits', { op: 'approved', folder: d.c.name, v: null }, 0); done = done.filter(x => x !== d); all.push(d.c); all.sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.made - b.made); App.home(); toast(`${d.c.client} isn’t approved anymore`); } catch (e) { d.busy = false; toast(`Couldn’t undo it. ${e.message}`, '', null, 7000); }
  }

  // How many of a client's photos need changes, and how many came back changed (for progress).
  const sent = name => { const c = (all || []).find(x => x.name === name), t = c ? tally(c.files, marks(c)) : null; return { fix: t ? t.fix : 0, back: t ? t.new : 0 }; };
  window.Edits = { all: () => all || [], sent, open, load, home, jobs, row, said, wire, may, loaded: () => !!all, why: () => why, reset: () => { all = null; done = []; why = ''; }, again: () => { if (E && !E.busy && !UI.typing()) reread(E); }, at: () => at };
})();
