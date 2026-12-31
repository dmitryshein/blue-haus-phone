// Rating photos by swiping: right is 4 stars, up is 5, left is 3 or less (saved as 3), down is Don't use.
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
  const mine = p => (voted(App.me(), p.rel) ? 'no' : starsOf(App.me(), p.rel) || '');
  const left = p => !mine(p) && !shootVoted(App.me(), p.s);
  const waits = p => starsOf(App.them(), p.rel) >= 4 || voted(App.them(), p.rel);
  const fits = (p, x = f) => p.s.side === x.side && (x.k === 'all' || (x.k === 'wait' ? waits(p) : x.k === 'type' ? p.s.type === x.v : p.s.area === x.v));
  // Asked for twice at once, it's still done once.
  let job = null, sys = [], over = {};
  const load = () => job || (job = reload().finally(() => { job = null; }));
  async function reload() {
    try {
      sys = await Drive.inside(App.dirs().sys, 'id,name,modifiedTime');
      const at = k => sys.find(x => x.name === k), ix = at('photo_index.csv'), no = at('do_not_use.json'), ov = at('shoot_overrides.json');
      if (!ix || !no) throw new Error('Couldn’t check which photos not to use, so no photo is shown.');
      const stamp = [ix, no, ov].map(x => x && x.id + x.modifiedTime).join();
      const json = async (x, v) => { if (!x) return v; const j = JSON.parse(await Drive.text(x.id)); if (!j || typeof j !== 'object') throw new Error('Couldn’t check which photos not to use, so no photo is shown.'); return j; };
      const [t, off, ov2] = await Promise.all([stamp === got ? null : Drive.big(ix), stamp === got ? null : json(no), stamp === got ? null : json(ov, {}), ...App.people().map(p => Drive.load('rate:' + p.id))]);
      if (stamp !== got) { index = Lists.photos(t, off, ov2); over = ov2; got = stamp; }
      // Agreed by both, also when a Mac hasn't put it on the agreed list yet.
      const two = App.people().map(p => p.id), both = p => two.length > 1 && two.every(w => voted(w, p.rel) || shootVoted(w, p.s));
      photos = index.filter(p => !both(p) || log.includes(p.rel)); byRel = new Map(photos.map(p => [p.rel, p])); why = '';
      if (!f) { const w = Drive.store.get(WANT); f = w && w.k && w.side ? w : { k: 'all', v: '', side: 'weddings' }; log = (Drive.store.get(LOG) || []).filter(r => byRel.has(r)); }
      if (open && !drag) build(true);
    } catch (e) { why = e.tap ? '' : e.message; }
  }
  const keep = () => { log = log.slice(-120); Drive.store.set(LOG, log); Drive.store.set(WANT, f); };

  // ---------- on the first screen ----------
  function home(el) {
    if (!photos) { el.innerHTML = why ? `<p class="soft">${esc(why)}</p>` : '<div class="hero ghost"></div>'; return; }
    const todo = photos.filter(p => fits(p) && left(p)), wait = photos.filter(p => fits(p, { k: 'wait', side: f.side }) && left(p)).length, name = App.nameOf(App.them());
    el.innerHTML = `<button class="hero" id="torate"><span class="pic"></span><span class="over"><b>Rate photos</b><small>${todo.length ? `${todo.length.toLocaleString('en-US')} to go${f.k === 'all' ? '' : ` in ${esc(fName(f))}`}` : 'All rated'}${wait && f.k !== 'wait' ? ` · ${wait.toLocaleString('en-US')} waiting on you from ${esc(name)}` : ''}</small></span></button>`;
    $('#torate').onclick = start;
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
    const near = new Set(list.slice(Math.max(0, cur - 3), cur + AHEAD).map(p => p.rel));
    trim(near); list.slice(cur, cur + AHEAD).forEach(p => { picture(p).catch(() => {}); });
  }

  // ---------- the stack of cards ----------
  const fName = x => (x.k === 'all' ? 'Newest first' : x.k === 'wait' ? `Waiting on you` : x.k === 'type' ? ({ Family: 'Families', Portraits: 'Portraits', Headshots: 'Headshots', Commercial: 'Commercial' }[x.v] || x.v + 's') : x.v);
  function start() { UI.go({ show: screen, hide: () => { open = false; drag = null; cards.clear(); Drive.flush(); }, name: 'rate' }); }
  function screen() {
    open = true; cards.clear();
    $('#app').innerHTML = `<div class="full rate"><header class="top"><button class="round" id="back" aria-label="Back to the first screen">${icon('back')}</button><button class="pill grow" id="pick" aria-haspopup="dialog"><span id="what"></span>${icon('down')}</button><span id="left" aria-live="polite"></span><button class="pill dark" id="latest" hidden>To latest</button></header>
      <div id="deck" aria-label="Photo to rate"></div>
      <div id="btns"><button id="prev"><span>${icon('undo')}</span>Back</button><button data-v="no"><span class="dno">↓</span>Don’t use</button><button data-v="3"><span class="d3">←</span>3 or less</button><button data-v="4"><span class="d4">→</span>4 stars</button><button data-v="5"><span class="d5">↑</span>5 stars</button></div></div>`;
    deck = $('#deck'); $('#back').onclick = UI.back; $('#pick').onclick = choose; $('#latest').onclick = () => { cur = log.length; paint(); };
    $('#btns').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.id === 'prev') before(); else { const t = Date.now(); if (drag || t - last < 160) return; last = t; give(b.dataset.v); } };
    deck.addEventListener('pointerdown', down); deck.addEventListener('pointermove', move); deck.addEventListener('pointerup', e => drop(e)); deck.addEventListener('pointercancel', e => drop(e, true));
    deck.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    build();
  }
  // Rated ones first, in the order they were rated, so Back works after opening the app again too.
  function build(same) {
    const here = same && list[cur] ? list[cur].rel : ''; log = log.filter(r => byRel.has(r) && mine(byRel.get(r)));
    const did = new Set(log); list = log.map(r => byRel.get(r)).concat(photos.filter(p => fits(p) && left(p) && !did.has(p.rel)));
    const k = here ? list.findIndex(p => p.rel === here) : -1; cur = k >= 0 ? k : log.length;
    if (!deck) return; deck.querySelectorAll('.card').forEach(e => e.remove()); cards.clear();
    if (!Drive.store.get('bh.hint') && list[cur]) { if (!$('#hint')) deck.insertAdjacentHTML('beforeend', '<div id="hint"><div><i>↑</i>5 stars</div><div><i>←</i>3 or less</div><div><i>→</i>4 stars</div><div><i>↓</i>Don’t use</div></div>'); }
    paint();
  }
  const said = m => (m === 'no' || m > 3 ? LABEL[m] : m ? `${m} star${m > 1 ? 's' : ''}` : ''), color = m => (m === 'no' ? 'dno' : m > 3 ? 'd' + m : 'd3');
  function card(p) {
    const e = document.createElement('div'), v = voted(App.them(), p.rel); e.className = 'card';
    e.innerHTML = `<div class="pic"><div class="spin"></div></div><div class="cap"><div><b>${esc(p.s.area || p.s.type)}</b><small>${esc([p.s.area ? p.s.type : '', p.s.when].filter(Boolean).join(', '))}</small></div><span class="tag" hidden></span></div>${v ? `<div class="flag">${esc(App.nameOf(App.them()))}: don’t use</div>` : ''}` + Object.keys(LABEL).map(k => `<div class="stamp d${k}" aria-hidden="true">${LABEL[k]}</div>`).join('');
    const box = $('.pic', e), fill = () => picture(p).then(async u => { const i = new Image(); i.draggable = false; i.alt = `${p.s.type}${p.s.area ? ', ' + p.s.area : ''}`; i.src = u; await i.decode().catch(() => {}); box.innerHTML = ''; box.append(i); e.dataset.ok = 1; if (list[cur] === p) buttons(); }, er => { if (!box.isConnected) return; box.innerHTML = `<div class="miss"><p>${esc(er.message)}</p><button class="pill" data-again>Try again</button><button class="pill" data-skip>Skip it</button></div>`; });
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
    const k = list.length - log.length; $('#what').textContent = fName(f); $('#left').textContent = k > 0 ? `${k.toLocaleString('en-US')} left` : 'All done'; $('#left').hidden = cur < log.length; $('#latest').hidden = cur >= log.length; $('#prev').disabled = !cur;
    buttons(); ahead();
  }
  function ending() {
    const e = document.createElement('div'), l = log.map(r => byRel.get(r)).filter(Boolean), c = v => l.filter(p => { const m = mine(p); return v === 'no' ? m === 'no' : v === '3' ? m !== 'no' && m && m <= 3 : m === +v; }).length, ks = ['5', '4', '3', 'no'], mx = Math.max(1, ...ks.map(c)); e.id = 'end';
    e.innerHTML = `<h1>All rated</h1><p>${esc(fName(f))}: nothing left.${l.length ? ' Tap Back to change one of your last ones.' : ''}</p>${l.length ? ks.map(v => `<div class="barline"><span>${LABEL[v]}</span><i class="d${v}"></i><b>${c(v)}</b></div>`).join('') : ''}<button class="big" id="more">Rate something else</button>`;
    deck.append(e); e.querySelectorAll('i').forEach((i, k) => { i.style.width = `${c(ks[k]) / mx * 100}%`; }); $('#more').onclick = choose;
  }

  // ---------- giving stars ----------
  const out = v => { const [x, y] = WAY[v]; return `translate(${x * innerWidth * 1.25}px,${y * innerHeight * 1.05}px) rotate(${x * 16}deg)`; };
  let popped = null;
  function pop(text, big) { const old = $('#pop'); if (old) old.remove(); clearTimeout(popped); const e = document.createElement('div'); e.id = 'pop'; if (big) e.className = 'gold'; e.textContent = text; deck.append(e); popped = setTimeout(() => e.remove(), big ? 2200 : 1300); }
  function give(v, from) {
    const p = list[cur], e = p && cards.get(p.rel); if (!p || !e || !e.dataset.ok || !App.saves()) return false;
    const h = $('#hint'); if (h) h.remove(); Drive.store.set('bh.hint', 1);
    const me = App.me(), l = 'rate:' + me, no = voted(me, p.rel), s = +starsOf(App.them(), p.rel), was = starsOf(me, p.rel);
    if (v === 'no') { if (!no) Drive.change(l, { op: 'vote', who: me, key: p.rel, on: true, meta: { ids: p.s.ids, client: p.s.client, date: p.s.date, type: p.s.type } }, 4000); } else { Drive.change(l, { op: 'rate', who: me, keys: [p.rel], stars: +v }, 4000); if (no) Drive.change(l, { op: 'vote', who: me, key: p.rel, on: false }, 4000); }
    if (!log.includes(p.rel)) { log.push(p.rel); if (log.length > 120) { log.shift(); list.shift(); cur--; } } keep();
    if (navigator.vibrate) navigator.vibrate(8);
    cards.delete(p.rel); e.inert = true; e.style.zIndex = 900; stamp(e, v, 1); e.style.transition = 'none';
    e.animate([{ transform: from || 'none' }, { transform: out(v), opacity: calm.matches ? 0 : 1 }], { duration: calm.matches ? 1 : from ? 230 : 320, easing: from ? 'ease-out' : 'ease-in', fill: 'forwards' }).onfinish = () => e.remove();
    cur++; paint();
    const name = App.nameOf(App.them());
    if (v !== 'no' && v >= 4 && s >= 4 && !(was >= 4 && !no)) pop(`★ Top of the top! ${name} gave it ${s}`, true); else if (v === 'no' && voted(App.them(), p.rel)) pop('You both said don’t use', true); else if (s) pop(`${name} gave it ${'★'.repeat(s)}`);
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
    if (!cancel && Math.hypot(g.dx, g.dy) < 7 && ev.timeStamp - g.t < 350 && !$('#hint.off')) { const i = $('.pic img', e); if (i) UI.view(i.src, i.alt); }
    const h = $('#hint'); if (h) h.remove();
  }
  addEventListener('keydown', e => { if (!open || UI.typing() || UI.viewing() || e.metaKey || e.ctrlKey || e.repeat) return; const v = { ArrowUp: '5', ArrowRight: '4', ArrowLeft: '3', ArrowDown: 'no' }[e.key]; if (v) { e.preventDefault(); give(v); } else if (e.key === 'Backspace' || e.key === 'z') { e.preventDefault(); before(); } });

  // ---------- what to rate ----------
  function choose() {
    let want = { ...f }; const side = x => (x === 'weddings' ? 'BH Photography' : 'BH Headshots');
    const s = UI.open('<h2>What do you want to rate?</h2><div id="ch"></div><button class="big" id="go"></button>'), todo = photos.filter(left);
    const draw = () => {
      const l = todo.filter(p => p.s.side === want.side), T = new Map(), A = new Map(); l.forEach(p => { T.set(p.s.type, (T.get(p.s.type) || 0) + 1); if (p.s.area) A.set(p.s.area, (A.get(p.s.area) || 0) + 1); });
      const b = (k, v, c) => `<button data-k="${k}" data-v="${esc(v)}" aria-pressed="${want.k === k && want.v === v}">${esc(fName({ k, v }))}<small>${c.toLocaleString('en-US')}</small></button>`, by = (M, k, m) => [...M].sort((x, y) => y[1] - x[1]).slice(0, m).map(([v, c]) => b(k, v, c)).join(''), c = l.filter(p => fits(p, want)).length;
      $('#ch', s).innerHTML = `<div class="seg">${['weddings', 'headshots'].map(x => `<button data-side="${x}" aria-pressed="${want.side === x}">${side(x)}</button>`).join('')}</div><div class="chips">${b('all', '', l.length)}${b('wait', '', l.filter(waits).length)}</div><p class="soft">Waiting on you: ${esc(App.nameOf(App.them()))} gave these 4 or 5 stars, or said don’t use.</p><h3>Type</h3><div class="chips">${by(T, 'type', 12)}</div>${A.size ? `<h3>Place</h3><div class="chips">${by(A, 'place', 14)}</div>` : ''}`;
      $('#go', s).textContent = c ? `Rate ${n(c, 'photo')}` : 'All of these are rated'; $('#go', s).disabled = !c;
    };
    $('#ch', s).onclick = e => { const b = e.target.closest('button'); if (!b) return; want = b.dataset.side ? { k: 'all', v: '', side: b.dataset.side } : { ...want, k: b.dataset.k, v: b.dataset.v }; draw(); };
    $('#go', s).onclick = () => { f = want; keep(); UI.shut(); build(); }; draw();
  }
  // For the posts: a photo by its path, if it may be shown. null: it may not, or it's gone.
  const photo = rel => { const p = byRel.get(rel), two = App.people().map(x => x.id); return p && !(two.length > 1 && two.every(w => voted(w, rel) || shootVoted(w, p.s))) ? p : null; };
  const fileOf = async p => { const x = (await names(p.s.folder)).get(p.rel.split('/').pop().normalize('NFC')); if (!x) throw new Error('That photo isn’t in Drive under this name.'); return x; }, idOf = async p => (await fileOf(p)).id;
  // A small copy from Google, for rows and grids. Its address stops working after a while, so then it's asked again.
  const small = new Map();
  function thumb(p) {
    if (!small.has(p.rel)) { const once = async () => Drive.picture(await fileOf(p), 400, { light: true }), j = once().catch(async e => { const m = await names(p.s.folder); if (Date.now() - m.at < 20 * 6e4) throw e; dirs.delete(p.s.folder); return once(); }); small.set(p.rel, j); j.catch(() => small.delete(p.rel)); }
    return small.get(p.rel);
  }
  window.Rate = { photo, picture, thumb, trim, blob: rel => blobs.get(rel), starsOf, voted, two: () => App.people().map(p => own(p.id)).map(o => Lists.obj(o.photos)), data: () => ({ list: photos, over, stamp: got, file: k => sys.find(x => x.name === k) }), ready: () => !!photos, why: () => why, load, home, reset: () => { photos = null; index = null; got = ''; f = null; log = []; list = []; why = ''; for (const p of pics.values()) p.then(u => URL.revokeObjectURL(u), () => {}); pics.clear(); blobs.clear(); small.clear(); dirs.clear(); [LOG, WANT].forEach(k => Drive.store.set(k, null)); }, retry: () => { if (!open) return; deck.querySelectorAll('[data-again]').forEach(b => b.click()); } };
})();
