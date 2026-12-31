// Rating by swiping: right is 4 stars, up is 5, left is 3 or less (saved as 3), down is Don't use. Single
// photos, or whole shoots by a handful of their photos.
// The stars and votes are the same ones as on the Mac. Go back as far as you like to change one.
(() => {
  const { $, esc, n, icon } = UI;
  const LABEL = { 5: '5 stars', 4: '4 stars', 3: '3 or less', no: 'Don’t use' }, WAY = { 5: [0, -1], 4: [1, 0], 3: [-1, 0], no: [0, 1] };
  const AHEAD = 6, calm = matchMedia('(prefers-reduced-motion: reduce)'), LOG = 'bh.rated', WANT = 'bh.rate';
  let photos = null, index = null, byRel = new Map(), why = '', got = '', list = [], cur = 0, log = [], drag = null, last = 0, f = null, open = false, deck = null;
  const cards = new Map(), pics = new Map();

  // ---------- the photos, and what's been said about them ----------
  const own = w => (w ? Drive.value('rate:' + w) : {}), starsOf = (w, rel) => Lists.obj(own(w).photos)[rel] || 0, votes = w => Lists.obj(own(w).dontuse);
  const voted = (w, rel) => !!Lists.obj(votes(w).photos)[rel], shootVoted = (w, s) => !!Lists.obj(votes(w).shoots)[s.folder];
  // A card is a photo ({ rel, s }) or a whole shoot ({ rel: its folder, s, l: its photos }).
  const got5 = (w, p) => (p.l ? Lists.obj(own(w).shoots)[p.rel] || 0 : starsOf(w, p.rel)), nay = (w, p) => (p.l ? shootVoted(w, p.s) : voted(w, p.rel));
  const mine = p => (nay(App.me(), p) ? 'no' : got5(App.me(), p) || '');
  const left = p => !mine(p) && !shootVoted(App.me(), p.s);
  const waits = p => got5(App.them(), p) >= 4 || nay(App.them(), p);
  const fits = (p, x = f) => p.s.side === (x.side || Side.now()) && (x.k === 'all' || (x.k === 'wait' ? waits(p) : x.k === 'type' ? p.s.type === x.v : p.s.area === x.v));
  // Whole shoots: the ones whose full gallery is in, newest first, like in Rate on the Mac.
  let sets = new Map();
  function gather() {
    const by = new Map(); for (const p of photos) if (by.has(p.s.folder)) by.get(p.s.folder).push(p); else by.set(p.s.folder, [p]);
    const two = App.people().map(p => p.id), off = s => two.length > 1 && two.every(w => shootVoted(w, s)); sets = new Map(index.shoots.filter(s => s.count && !s.sneakOnly && by.has(s.folder) && !(off(s) && !log.includes(s.folder))).sort((a, b) => b.date.localeCompare(a.date)).map(s => [s.folder, { rel: s.folder, s, l: by.get(s.folder) }]));
  }
  const whole = () => !!(f && f.of), pool = (x = f) => (x && x.of ? [...sets.values()] : photos), at = rel => (whole() ? sets : byRel).get(rel);
  // Asked for twice at once, it's still done once.
  let job = null, sys = [], over = {};
  const load = () => job || (job = reload().finally(() => { job = null; }));
  async function reload() {
    try {
      sys = await Drive.inside(App.dirs().sys, 'id,name,modifiedTime');
      const file = k => sys.find(x => x.name === k), ix = file('photo_index.csv'), no = file('do_not_use.json'), ov = file('shoot_overrides.json');
      if (!ix || !no) throw new Error('Couldn’t check which photos not to use, so no photo is shown.');
      const stamp = [ix, no, ov].map(x => x && x.id + x.modifiedTime).join();
      const json = async (x, v) => { if (!x) return v; const j = JSON.parse(await Drive.text(x.id)); if (!j || typeof j !== 'object') throw new Error('Couldn’t check which photos not to use, so no photo is shown.'); return j; };
      const [t, off, ov2] = await Promise.all([stamp === got ? null : Drive.big(ix), stamp === got ? null : json(no), stamp === got ? null : json(ov, {}), ...App.people().map(p => Drive.load('rate:' + p.id))]);
      if (stamp !== got) { index = Lists.photos(t, off, ov2); over = ov2; got = stamp; }
      // Agreed by both, also when a Mac hasn't put it on the agreed list yet.
      const two = App.people().map(p => p.id), both = p => two.length > 1 && two.every(w => voted(w, p.rel) || shootVoted(w, p.s));
      Drive.load('names').then(named, () => {}); photos = index.filter(p => !both(p) || log.includes(p.rel)); byRel = new Map(photos.map(p => [p.rel, p])); gather(); why = '';
      if (!f) { const w = Drive.store.get(WANT); f = w && w.k && w.on === Side.now() ? { k: w.k, v: w.v, ...(w.of ? { of: w.of } : {}) } : { k: 'all', v: '' }; log = lately(); }
      if (open && !drag) build(true);
    } catch (e) { why = e.tap ? '' : e.message; }
  }
  // The last ones you rated, for Back: each side has its own, and so do photos and whole shoots.
  const here = r => !!at(r) && at(r).s.side === Side.now(), pile = () => Side.now() + (whole() ? ' shoots' : ''), logs = () => { const l = Drive.store.get(LOG); return Array.isArray(l) ? { weddings: l, headshots: l } : Lists.obj(l); }, lately = () => (logs()[pile()] || []).filter(here);
  const keep = () => { log = log.slice(-120); Drive.store.set(LOG, { ...logs(), [pile()]: log }); Drive.store.set(WANT, { ...f, on: Side.now() }); };
  // The other side has its own types and places, so it starts with everything there.
  const turned = () => { if (f) want({ k: 'all', v: '', ...(f.of ? { of: f.of } : {}) }); };
  function want(x) { const same = !!x.of === whole() && f.on === Side.now(); f = { ...x, on: Side.now() }; if (!same) { log = lately(); list = []; cur = 0; } keep(); }
  // How far each of you is, counted like in Rate on the Mac (src/renderer/rategame.js): stars or a Don't use
  // count as rated, and a shoot counts once its full gallery is in.
  function progress(side = Side.now()) {
    const o = Lists.obj, R = [App.me(), App.them()].filter(Boolean).map(w => ({ p: o(own(w).photos), s: o(own(w).shoots), np: o(votes(w).photos), ns: o(votes(w).shoots) })), all = fn => R.length > 1 && R.every(fn), c = (l, fn) => R.map(r => l.reduce((k, x) => k + (fn(r, x) ? 1 : 0), 0));
    const P = index.filter(p => p.s.side === side && !all(r => r.np[p.rel] || r.ns[p.s.folder])), S = index.shoots.filter(s => s.side === side && s.count && !s.sneakOnly && !all(r => r.ns[s.folder]));
    const [a, b = 0] = c(P, (r, p) => r.p[p.rel] || r.np[p.rel]), [x, y = 0] = c(S, (r, s) => r.s[s.folder] || r.ns[s.folder]);
    return { photos: { total: P.length, me: a, them: b }, shoots: { total: S.length, me: x, them: y } };
  }
  function ring(a, b, who, cls) { const v = b ? a / b : 0, c = 2 * Math.PI * 17, num = x => x.toLocaleString('en-US'); return `<div class="ring ${cls}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/>${a ? `<circle cx="20" cy="20" r="17" class="val" stroke-dasharray="${(v * c).toFixed(1)} ${c.toFixed(1)}"/>` : ''}</svg><p><span>${esc(who)}</span><b>${Math.round(v * 100)}%</b><small>${num(a)} of ${num(b)}</small></p></div>`; }
  const far = () => { const p = progress(), them = App.nameOf(App.them()), line = (t, x) => (x.total ? `<h3>${t}</h3><div class="rings">${ring(x.me, x.total, 'You', 'me1')}${App.them() ? ring(x.them, x.total, them, 'them1') : ''}</div>` : ''); return `<div class="far" id="far"><div class="farh"><b>Rated so far</b>${Side.tag()}</div>${line('Photos', p.photos)}${line('Whole shoots', p.shoots)}${p.photos.total ? '' : '<p class="soft">No photos on this side yet.</p>'}</div>`; };

  // ---------- on the first screen ----------
  function home(el) {
    if (!photos) { el.innerHTML = why ? `<p class="soft">${esc(why)}</p>` : '<div class="hero ghost"></div>'; return; }
    const g = whole() ? { k: 'all', v: '' } : f, num = x => x.toLocaleString('en-US'), todo = photos.filter(p => fits(p, g) && left(p)), wait = photos.filter(p => fits(p, { k: 'wait' }) && left(p)).length, name = App.nameOf(App.them()), S = pool({ of: 1 }).filter(p => p.s.side === Side.now()), more = S.filter(left);
    el.innerHTML = `<button class="hero" id="torate"><span class="pic"></span><span class="over"><b>Rate photos</b><small>${todo.length ? `${num(todo.length)} to go${g.k === 'all' ? '' : ` in ${esc(fName(g))}`}` : 'All rated'}${wait && g.k !== 'wait' ? ` · ${num(wait)} waiting on you from ${esc(name)}` : ''}</small></span></button>${S.length ? `<button class="row said" id="toshoots">${icon('all')}<span class="grow"><b>Rate whole shoots</b><small>${more.length ? `${num(more.length)} to go${more.some(waits) ? ` · ${num(more.filter(waits).length)} waiting on you` : ''}` : 'All rated'}</small></span></button>` : ''}${far()}`;
    $('#torate').onclick = () => { if (whole()) want({ k: 'all', v: '' }); start(); }; if ($('#toshoots')) $('#toshoots').onclick = () => { if (!whole()) want({ k: 'all', v: '', of: 'shoots' }); start(); };
    if (todo[0]) picture(todo[0]).then(u => { const s = $('.pic', el); if (s && !s.firstChild) { const i = new Image(); i.alt = ''; i.src = u; s.append(i); } }, () => {});
  }

  // ---------- getting photos, a few ahead ----------
  const dirs = new Map(); let running = 0; const line = [];
  function names(folder) { // everything in a shoot's folder: { file name: { id, thumbnailLink } }
    if (!dirs.has(folder)) {
      const p = (async () => { const parts = folder.split('/').slice(1); let id = App.dirs().shoots, k = 'Shoots'; for (const x of parts) { if (!dirs.has(k + '|')) dirs.set(k + '|', Drive.inside(id, 'id,name').then(l => new Map(l.map(y => [y.name.normalize('NFC'), y.id])))); const d = (await dirs.get(k + '|')).get(x.normalize('NFC')); if (!d) throw new Error('That shoot’s folder isn’t in Drive under this name.'); id = d; k += '/' + x; } const m = new Map((await Drive.inside(id, 'id,name,thumbnailLink')).map(x => [x.name.normalize('NFC'), x])); m.at = Date.now(); return m; })();
      dirs.set(folder, p); p.catch(() => { for (const k of [...dirs.keys()]) if (k === folder || (k.endsWith('|') && `${folder}/`.startsWith(k.slice(0, -1) + '/'))) dirs.delete(k); });
    }
    return dirs.get(folder);
  }
  const blobs = new Map(); // the photo itself, for sharing
  const next = () => { while (running < 3 && line.length) { const j = line.shift(); running++; j().finally(() => { running--; next(); }); } };
  function picture(p) {
    if (!pics.has(p.rel)) {
      const job = new Promise((ok, no) => { line.push(async () => { try { const b = await (await Drive.read(await idOf(p))).blob(); blobs.set(p.rel, b); ok(URL.createObjectURL(b)); } catch (e) { no(e); } }); });
      pics.set(p.rel, job); job.catch(() => pics.delete(p.rel)); next();
    }
    return pics.get(p.rel);
  }
  const trim = near => { for (const [k, p] of pics) if (!near.has(k) && pics.size > 14) { pics.delete(k); blobs.delete(k); p.then(u => URL.revokeObjectURL(u), () => {}); } };
  function ahead() {
    if (whole()) { trim(new Set(list.slice(cur, cur + 3).map(p => some(p)[0].rel))); if (list[cur + 3]) some(list[cur + 3]).forEach(p => { thumb(p).catch(() => {}); }); return; }
    const near = new Set(list.slice(Math.max(0, cur - 3), cur + AHEAD).map(p => p.rel));
    trim(near); list.slice(cur, cur + AHEAD).forEach(p => { picture(p).catch(() => {}); });
  }

  // Whose shoot it is, with a name fixed or filled in on a Mac. Those may come in a moment later.
  const who = s => { const o = Lists.obj(Drive.has('names') ? Drive.value('names') : {}); return Lists.obj(o[s.folder] || o[s.folder + '_DO-NOT-POST']).client || s.client || s.type; };
  const named = () => { for (const [rel, e] of cards) { const p = at(rel), b = p && $('.cap b', e); if (b) b.textContent = who(p.s); } };

  // ---------- the stack of cards ----------
  const fName = x => (x.k === 'all' ? 'Newest first' : x.k === 'wait' ? `Waiting on you` : x.k === 'type' ? ({ Family: 'Families', Portraits: 'Portraits', Headshots: 'Headshots', Commercial: 'Commercial' }[x.v] || x.v + 's') : x.v);
  function start() { list = []; cur = 0; UI.go({ show: screen, hide: () => { open = false; drag = null; cards.clear(); Drive.flush(); }, name: 'rate' }); }
  function screen() {
    open = true; cards.clear(); const back = list.length > 0;
    $('#app').innerHTML = `<div class="full rate"><header class="top"><button class="round" id="back" aria-label="Back to the first screen">${icon('back')}</button><button class="pill grow" id="pick" aria-haspopup="dialog"><span id="what"></span>${icon('down')}</button><span id="left" aria-live="polite"></span><button class="pill dark" id="latest" hidden>To latest</button></header>
      <div id="deck" aria-label="${whole() ? 'Shoot' : 'Photo'} to rate"></div>
      <div id="btns"><button id="prev"><span>${icon('undo')}</span>Back</button><button data-v="no"><span class="dno">↓</span>Don’t use</button><button data-v="3"><span class="d3">←</span>3 or less</button><button data-v="4"><span class="d4">→</span>4 stars</button><button data-v="5"><span class="d5">↑</span>5 stars</button></div></div>`;
    deck = $('#deck'); $('#back').onclick = UI.back; $('#pick').onclick = choose; $('#latest').onclick = () => { cur = log.length; paint(); };
    $('#btns').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.id === 'prev') before(); else { const t = Date.now(); if (drag || t - last < 160) return; last = t; give(b.dataset.v); } };
    deck.addEventListener('pointerdown', down); deck.addEventListener('pointermove', move); deck.addEventListener('pointerup', e => drop(e)); deck.addEventListener('pointercancel', e => drop(e, true));
    deck.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    build(back);
  }
  // Rated ones first, in the order they were rated, so Back works after opening the app again too.
  function build(same) {
    const was = same && list[cur] ? list[cur].rel : ''; log = log.filter(r => here(r) && mine(at(r)));
    const did = new Set(log); list = log.map(at).concat(pool().filter(p => fits(p) && left(p) && !did.has(p.rel)));
    const k = was ? list.findIndex(p => p.rel === was) : -1; cur = k >= 0 ? k : log.length;
    if (!deck) return; deck.querySelectorAll('.card').forEach(e => e.remove()); cards.clear();
    if (!Drive.store.get('bh.hint') && list[cur]) { if (!$('#hint')) deck.insertAdjacentHTML('beforeend', '<div id="hint"><div><i>↑</i>5 stars</div><div><i>←</i>3 or less</div><div><i>→</i>4 stars</div><div><i>↓</i>Don’t use</div></div>'); }
    paint();
  }
  const said = m => (m === 'no' || m > 3 ? LABEL[m] : m ? `${m} star${m > 1 ? 's' : ''}` : ''), color = m => (m === 'no' ? 'dno' : m > 3 ? 'd' + m : 'd3');
  function frame(p, more = '') {
    const e = document.createElement('div'); e.className = 'card';
    e.innerHTML = `<div class="pic"><div class="spin"></div></div><div class="cap"><div><b>${esc(who(p.s))}</b><small>${esc([p.s.type, p.s.area, p.s.when].filter(Boolean).join(', '))}</small></div><span class="tag" hidden></span>${more}</div>${nay(App.them(), p) ? `<div class="flag">${esc(App.nameOf(App.them()))}: don’t use</div>` : ''}` + Object.keys(LABEL).map(k => `<div class="stamp d${k}" aria-hidden="true">${LABEL[k]}</div>`).join('');
    return e;
  }
  // A handful of a shoot's photos, from its beginning to its end (rategame.js picks them the same way).
  const some = p => { const c = Math.min(6, p.l.length); return Array.from({ length: c }, (_, k) => p.l[Math.floor(k * p.l.length / c)]); };
  function shootCard(p) {
    const e = frame(p, `<button class="pill" data-all>${p.l.length > 6 ? `See all ${p.l.length.toLocaleString('en-US')}` : 'Open'}</button>`), box = $('.pic', e), l = some(p);
    const fill = () => {
      let got = 0; box.className = `pic mos m${l.length}`; box.innerHTML = l.map((_, k) => `<span data-k="${k}"></span>`).join('');
      Promise.allSettled(l.map((x, k) => thumb(x).then(async u => {
        const i = new Image(); i.referrerPolicy = 'no-referrer'; i.draggable = false; i.alt = ''; i.src = u; await i.decode().catch(() => {}); if (!i.naturalWidth) throw new Error('That photo can’t be opened.');
        const s = $(`[data-k="${k}"]`, box); if (!s) return; s.append(i); got++; if (!k) picture(x).then(async v => { const j = new Image(); j.src = v; await j.decode().catch(() => {}); if (j.naturalWidth) i.src = v; }, () => {});
      }))).then(r => { if (!box.isConnected) return; if (got) { e.dataset.ok = 1; if (list[cur] === p) buttons(); return; } const er = r.find(x => x.reason); box.className = 'pic'; box.innerHTML = `<div class="miss"><p>${esc(er ? er.reason.message : 'These photos can’t be opened.')}</p><button class="pill" data-again>Try again</button></div>`; });
    };
    e.addEventListener('click', async x => {
      if (x.target.closest('[data-again]')) fill(); const b = x.target.closest('[data-all]'); if (!b || b.disabled) return;
      b.disabled = true; const was = b.textContent; b.textContent = 'Opening'; await Find.load(); if (!open || !b.isConnected) return; b.disabled = false; b.textContent = was;
      if (Find.ready()) { open = false; Find.shoot(p.l[0]); } else UI.toast(Find.why() || 'Google needs a tap to go on.');
    });
    setTimeout(fill); return e;
  }
  function card(p) {
    if (p.l) return shootCard(p); const e = frame(p);
    const box = $('.pic', e), fill = () => picture(p).then(async u => { const i = new Image(); i.draggable = false; i.alt = `${who(p.s)}, ${p.s.type}${p.s.area ? ', ' + p.s.area : ''}`; i.src = u; await i.decode().catch(() => {}); box.innerHTML = ''; box.append(i); e.dataset.ok = 1; if (list[cur] === p) buttons(); }, er => { if (!box.isConnected) return; box.innerHTML = `<div class="miss"><p>${esc(er.message)}</p><button class="pill" data-again>Try again</button><button class="pill" data-skip>Skip it</button></div>`; });
    e.addEventListener('click', x => { if (x.target.closest('[data-again]')) { box.innerHTML = '<div class="spin"></div>'; fill(); } if (x.target.closest('[data-skip]')) { list.splice(cur, 1); log = log.filter(r => r !== p.rel); e.remove(); cards.clear(); deck.querySelectorAll('.card').forEach(y => y.remove()); paint(); } });
    fill(); return e;
  }
  function buttons() { const p = list[cur], e = cards.get(p && p.rel), m = p ? mine(p) : ''; document.querySelectorAll('#btns [data-v]').forEach(b => { b.disabled = !p || !e || !e.dataset.ok || !App.saves(); b.setAttribute('aria-pressed', !!m && (b.dataset.v === 'no' ? m === 'no' : m !== 'no' && Math.max(3, m) === +b.dataset.v)); }); }
  function paint() {
    if (!open) return;
    const near = list.slice(cur, cur + 3), keepers = new Set(near.map(p => p.rel));
    for (const [k, e] of cards) if (!keepers.has(k)) { e.remove(); cards.delete(k); }
    near.forEach((p, i) => {
      let e = cards.get(p.rel); if (!e) { e = card(p); cards.set(p.rel, e); deck.append(e); }
      e.style.zIndex = 500 - i; e.style.transition = !i && !calm.matches ? 'transform .18s ease-out' : 'none'; e.style.transform = i ? 'scale(.95)' : 'none'; e.inert = i > 0;
      const m = mine(p), t = $('.tag', e); t.hidden = !m; t.className = 'tag ' + color(m); t.textContent = said(m);
    });
    const p = list[cur], end = $('#end'); if (end) end.remove(); deck.classList.toggle('over', !p); if (!p) ending();
    const k = list.length - log.length; $('#what').innerHTML = `<small>${Side.name()}${whole() ? ', whole shoots' : ''}</small>${esc(fName(f))}`; $('#left').textContent = k > 0 ? `${k.toLocaleString('en-US')} left` : 'All done'; $('#left').hidden = cur < log.length; $('#latest').hidden = cur >= log.length; $('#prev').disabled = !cur;
    buttons(); ahead();
  }
  function ending() {
    const e = document.createElement('div'), l = log.map(at).filter(Boolean), c = v => l.filter(p => { const m = mine(p); return v === 'no' ? m === 'no' : v === '3' ? m !== 'no' && m && m <= 3 : m === +v; }).length, ks = ['5', '4', '3', 'no'], mx = Math.max(1, ...ks.map(c)); e.id = 'end';
    e.innerHTML = `<h1>All rated</h1><p>${esc(Side.name())}, ${esc(f.k === 'all' ? (whole() ? 'all shoots' : 'all photos') : fName(f))}: nothing left.${l.length ? ' Tap Back to change one of your last ones.' : ''}</p>${l.length ? ks.map(v => `<div class="barline"><span>${LABEL[v]}</span><i class="d${v}"></i><b>${c(v)}</b></div>`).join('') : ''}<button class="big" id="more">Rate something else</button>${far()}`;
    deck.append(e); e.querySelectorAll('i').forEach((i, k) => { i.style.width = `${c(ks[k]) / mx * 100}%`; }); $('#more').onclick = choose;
  }

  // ---------- giving stars ----------
  const out = v => { const [x, y] = WAY[v]; return `translate(${x * innerWidth * 1.25}px,${y * innerHeight * 1.05}px) rotate(${x * 16}deg)`; };
  let popped = null;
  function pop(text, big) { const old = $('#pop'); if (old) old.remove(); clearTimeout(popped); const e = document.createElement('div'); e.id = 'pop'; if (big) e.className = 'gold'; e.textContent = text; deck.append(e); popped = setTimeout(() => e.remove(), big ? 2200 : 1300); }
  function give(v, from) {
    const p = list[cur], e = p && cards.get(p.rel); if (!p || !e || !e.dataset.ok || !App.saves()) return false;
    const h = $('#hint'); if (h) h.remove(); Drive.store.set('bh.hint', 1);
    const me = App.me(), l = 'rate:' + me, no = nay(me, p), s = +got5(App.them(), p), was = got5(me, p), kind = p.l ? { kind: 'shoot' } : {};
    if (v === 'no') { if (!no) Drive.change(l, { op: 'vote', who: me, ...kind, key: p.rel, on: true, meta: { ids: p.s.ids, client: p.s.client, date: p.s.date, type: p.s.type } }, 4000); } else { Drive.change(l, { op: 'rate', who: me, ...kind, keys: [p.rel], stars: +v }, 4000); if (no) Drive.change(l, { op: 'vote', who: me, ...kind, key: p.rel, on: false }, 4000); }
    if (!log.includes(p.rel)) { log.push(p.rel); if (log.length > 120) { log.shift(); list.shift(); cur--; } } keep();
    if (navigator.vibrate) navigator.vibrate(8);
    cards.delete(p.rel); e.inert = true; e.style.zIndex = 900; stamp(e, v, 1); e.style.transition = 'none';
    e.animate([{ transform: from || 'none' }, { transform: out(v), opacity: calm.matches ? 0 : 1 }], { duration: calm.matches ? 1 : from ? 230 : 320, easing: from ? 'ease-out' : 'ease-in', fill: 'forwards' }).onfinish = () => e.remove();
    cur++; paint();
    const name = App.nameOf(App.them());
    if (v !== 'no' && v >= 4 && s >= 4 && !(was >= 4 && !no)) pop(`★ Top of the top! ${name} gave it ${s}`, true); else if (v === 'no' && nay(App.them(), p)) pop('You both said don’t use', true); else if (s) pop(`${name} gave it ${'★'.repeat(s)}`);
    return true;
  }
  function before() { if (!cur || drag) return; const h = $('#hint'); if (h) h.remove(); cur--; paint(); const p = list[cur], e = cards.get(p.rel), m = mine(p); if (!calm.matches && m) e.animate([{ transform: out(m === 'no' ? 'no' : Math.max(3, m)) }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
  function stamp(e, v, k) { for (const s of e.querySelectorAll('.stamp')) { const on = s.classList.contains('d' + v); s.style.opacity = on ? k : 0; s.style.scale = on && k >= 1 ? 1.12 : 1; } document.querySelectorAll('#btns [data-v]').forEach(b => b.classList.toggle('hot', !!drag && b.dataset.v === v && k >= 1)); }
  // Which way is it going? Up and down need to be clearly up or down, since a thumb swings in an arc.
  const dir = (x, y) => (-y > Math.abs(x) * 1.1 ? '5' : y > Math.abs(x) * 1.3 ? 'no' : x > 0 ? '4' : '3');
  const need = v => (v === 'no' ? Math.min(170, deck.clientHeight * .32) : Math.min(95, deck.clientWidth * .26));
  const front = () => { const p = list[cur]; return p && cards.get(p.rel); };
  function down(ev) {
    if (drag || ev.button || !front() || ev.target.closest('button')) return; const h = $('#hint'); if (h) h.classList.add('off');
    drag = { id: ev.pointerId, e: front(), x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, t: ev.timeStamp, pts: [[ev.timeStamp, ev.clientX, ev.clientY]] }; try { deck.setPointerCapture(ev.pointerId); } catch { /* already up */ }
  }
  function move(ev) {
    if (!drag || ev.pointerId !== drag.id) return; const e = drag.e, dx = drag.dx = ev.clientX - drag.x, dy = drag.dy = ev.clientY - drag.y;
    drag.pts.push([ev.timeStamp, ev.clientX, ev.clientY]); while (drag.pts.length > 2 && ev.timeStamp - drag.pts[0][0] > 90) drag.pts.shift();
    const v = dir(dx, dy), k = Math.min(1, (v === '5' || v === 'no' ? Math.abs(dy) : Math.abs(dx)) / need(v));
    e.style.transition = 'none'; e.style.transform = drag.tf = `translate(${dx}px,${dy}px) rotate(${Math.max(-14, Math.min(14, dx / 20))}deg)`; stamp(e, v, k < .15 ? 0 : k);
    const u = list[cur + 1] && cards.get(list[cur + 1].rel); if (u) u.style.transform = `scale(${.95 + .05 * k})`;
  }
  function drop(ev, cancel) {
    if (!drag || ev.pointerId !== drag.id) return; const g = drag, e = g.e, v = dir(g.dx, g.dy), up = v === '5' || v === 'no', d = Math.abs(up ? g.dy : g.dx), a = g.pts[0], z = g.pts[g.pts.length - 1]; drag = null;
    const sp = ev.timeStamp - z[0] > 100 ? 0 : ((up ? z[2] - a[2] : z[1] - a[1]) * (up ? WAY[v][1] : WAY[v][0])) / Math.max(16, z[0] - a[0]);
    // A quick flick counts too, except for Don't use, which always takes a full pull down.
    if (!cancel && sp > -.15 && (d >= need(v) || (v !== 'no' && d > 36 && sp > .3)) && give(v, g.tf)) return;
    stamp(e, v, 0); e.style.transition = 'transform .26s cubic-bezier(.2,1.25,.4,1)'; e.style.transform = 'none'; const u = list[cur + 1] && cards.get(list[cur + 1].rel); if (u) u.style.transform = 'scale(.95)';
    // Just a tap: look closer.
    if (!cancel && Math.hypot(g.dx, g.dy) < 7 && ev.timeStamp - g.t < 350 && !$('#hint.off')) { const p = list[cur]; if (p.l) closer(p, e, ev); else { const i = $('.pic img', e); if (i) UI.view(i.src, i.alt); } }
    const h = $('#hint'); if (h) h.remove();
  }
  // One photo of the shoot, bigger: the small one at once, the sharp one as soon as it's there.
  function closer(p, e, ev) {
    const s = [...e.querySelectorAll('.mos > span')].find(x => { const r = x.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }), i = s && $('img', s); if (!i) return;
    const u = i.src; UI.view(u, ''); picture(some(p)[+s.dataset.k]).then(v => { const j = $('#view img'); if (j && j.src === u) j.src = v; }, () => {});
  }
  addEventListener('keydown', e => { if (!open || UI.typing() || UI.viewing() || e.metaKey || e.ctrlKey || e.repeat) return; const v = { ArrowUp: '5', ArrowRight: '4', ArrowLeft: '3', ArrowDown: 'no' }[e.key]; if (v) { e.preventDefault(); give(v); } else if (e.key === 'Backspace' || e.key === 'z') { e.preventDefault(); before(); } });

  // ---------- what to rate ----------
  function choose() {
    let w = { ...f };
    const s = UI.open('<h2>What do you want to rate?</h2><div id="ch"></div><button class="big" id="go"></button>');
    const draw = () => {
      const l = pool(w).filter(p => p.s.side === Side.now() && left(p)), T = new Map(), A = new Map(); l.forEach(p => { T.set(p.s.type, (T.get(p.s.type) || 0) + 1); if (p.s.area) A.set(p.s.area, (A.get(p.s.area) || 0) + 1); });
      const b = (k, v, c) => `<button data-k="${k}" data-v="${esc(v)}" aria-pressed="${w.k === k && w.v === v}">${esc(fName({ k, v }))}<small>${c.toLocaleString('en-US')}</small></button>`, by = (M, k, m) => [...M].sort((x, y) => y[1] - x[1]).slice(0, m).map(([v, c]) => b(k, v, c)).join(''), c = l.filter(p => fits(p, w)).length;
      $('#ch', s).innerHTML = `${Side.html()}<div class="seg" role="group" aria-label="Photos or whole shoots"><button data-of="" aria-pressed="${!w.of}">Photos</button><button data-of="shoots" aria-pressed="${!!w.of}">Whole shoots</button></div>${w.of ? '<p class="soft">A handful of photos from each shoot. The stars are for the shoot as a whole.</p>' : ''}<div class="chips">${b('all', '', l.length)}${b('wait', '', l.filter(waits).length)}</div><p class="soft">Waiting on you: ${esc(App.nameOf(App.them()))} gave these 4 or 5 stars, or said don’t use.</p><h3>Type</h3><div class="chips">${by(T, 'type', 12)}</div>${A.size ? `<h3>Place</h3><div class="chips">${by(A, 'place', 14)}</div>` : ''}${far()}`;
      $('#go', s).textContent = c ? `Rate ${n(c, w.of ? 'shoot' : 'photo')}` : 'All of these are rated'; $('#go', s).disabled = !c;
    };
    $('#ch', s).onclick = e => { const b = e.target.closest('button'); if (!b) return; const of = w.of ? { of: w.of } : {}; if (b.dataset.side) { if (!Side.set(b.dataset.side)) return; w = { k: 'all', v: '', ...of }; screenAgain(); } else if ('of' in b.dataset) w = { k: 'all', v: '', ...(b.dataset.of ? { of: b.dataset.of } : {}) }; else w = { k: b.dataset.k, v: b.dataset.v, ...of }; draw(); };
    $('#go', s).onclick = () => { want(w); UI.shut(); build(); }; draw();
  }
  const screenAgain = () => { if (open) build(); };
  // For the posts: a photo by its path, if it may be shown. null: it may not, or it's gone.
  const photo = rel => { const p = byRel.get(rel), two = App.people().map(x => x.id); return p && !(two.length > 1 && two.every(w => voted(w, rel) || shootVoted(w, p.s))) ? p : null; };
  const fileOf = async p => { const x = (await names(p.s.folder)).get(p.rel.split('/').pop().normalize('NFC')); if (!x) throw new Error('That photo isn’t in Drive under this name.'); return x; }, idOf = async p => (await fileOf(p)).id;
  // A small copy from Google, for rows and grids. Its address stops working after a while, so then it's asked again.
  const small = new Map();
  function thumb(p) {
    if (!small.has(p.rel)) { const once = async () => Drive.picture(await fileOf(p), 400, { light: true }), j = once().catch(async e => { const m = await names(p.s.folder); if (Date.now() - m.at < 20 * 6e4) throw e; dirs.delete(p.s.folder); return once(); }); small.set(p.rel, j); j.catch(() => small.delete(p.rel)); }
    return small.get(p.rel);
  }
  window.Rate = { turned, progress, photo, picture, thumb, trim, blob: rel => blobs.get(rel), starsOf, voted, two: () => App.people().map(p => own(p.id)).map(o => Lists.obj(o.photos)), data: () => ({ list: photos, over, stamp: got, file: k => sys.find(x => x.name === k) }), ready: () => !!photos, why: () => why, load, home, reset: () => { photos = null; index = null; sets = new Map(); got = ''; f = null; log = []; list = []; why = ''; for (const p of pics.values()) p.then(u => URL.revokeObjectURL(u), () => {}); pics.clear(); blobs.clear(); small.clear(); dirs.clear(); [LOG, WANT].forEach(k => Drive.store.set(k, null)); }, retry: () => { if (!open) return; deck.querySelectorAll('[data-again]').forEach(b => b.click()); } };
})();
