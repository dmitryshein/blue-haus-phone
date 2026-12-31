// Search. search.js is the Mac app's own, letter for letter, so the same words find the same photos in the
// same order. What it looks through is put together here, from the photos that may be shown (rate.js).
(() => {
  const { $, esc, n, icon, toast } = UI, SIDE = { weddings: 'Photography', headshots: 'Headshots' }, LAST = 'bh.finds', PAGE = 60;
  // Good first words, if there are photos for them.
  const SEEN = Object.entries({ 'proposal-kneel': 'One knee', 'ring-closeup': 'Ring close up', kiss: 'Kiss', 'first-look': 'First look', 'first-dance': 'First dance', 'golden-hour': 'Golden hour', skyline: 'Skyline', 'brooklyn-bridge': 'Brooklyn Bridge', snow: 'Snow', 'fall-foliage': 'Fall leaves', 'spring-bloom': 'Cherry blossoms', night: 'Night', backdrop: 'Backdrop', office: 'Office', 'group-photo': 'Group photo', speaker: 'Speaker', stage: 'Stage', solo: 'Solo' });
  let P = null; // picking photos for a post
  let D = null, made = [], why = '', job = null, colors = null, side = 'weddings', M = null, hasLabel = () => false, ideas = {};
  const whole = v => v.toLocaleString('en-US'), many = t => ({ Family: 'Families', Portraits: 'Portraits', Headshots: 'Headshots', Commercial: 'Commercial' }[t] || (/s$/.test(t) ? t : t + 's'));
  window.Vendors = { hay: () => '' };

  // ---------- what there is to look through ----------
  const load = () => job || (job = reload().finally(() => { job = null; }));
  async function reload() {
    try {
      if (!Rate.ready()) await Rate.load(); if (!Rate.ready()) throw new Error(Rate.why() || 'Google needs a tap to go on.');
      const sel = App.dirs().sel, { list, over, stamp, file } = Rate.data(), tg = file('photo_tags.csv'), sh = file('shoots.csv');
      if (!made.length) { Drive.addList('names', sel, '_names.json'); Drive.addList('vendors', sel, '_vendors.json'); const l = await Drive.child(sel, '_labels'); if (l) ['labels', ...App.people().map(p => p.id)].forEach(k => Drive.addList('label:' + k, l.id, k + '.json')); D = null; made = [!!l]; }
      const soft = k => Drive.load(k).catch(e => { if (e.tap || e.offline) throw e; return {}; }), own = made[0] ? ['labels', ...App.people().map(p => p.id)].map(k => 'label:' + k) : [];
      const [tags, sheet, names, ven, ...lab] = await Promise.all([tg ? Drive.big(tg) : '', sh ? Drive.big(sh) : '', soft('names'), soft('vendors'), ...own.map(soft)]);
      const now = [made[0], list, stamp, tg && tg.id + tg.modifiedTime, sh && sh.id + sh.modifiedTime, names, ven, ...lab]; why = '';
      if (D && now.every((v, k) => v === made[k])) return;
      const next = Lists.archive(list, tags, sheet, over, names), defs = Lists.labelDefs(lab[0]);
      window.Vendors = { hay: f => (ven['s:' + f] || []).map(id => ven['v:' + id]).filter(Boolean).map(v => `${v.name} ${v.ig || ''}`).join(' ') };
      hasLabel = Lists.labelsOn(lab.slice(1)); next.labelDefs = defs; Search.build(next); D = next; made = now; ideas = {};
    } catch (e) { why = e.message; if (e.tap && D) why = ''; }
  }
  // Colors are a list of their own, and a big one: only fetched when someone asks for a color.
  let painting = null;
  const paintbox = () => painting || (painting = (async () => { const f = await Drive.child(App.dirs().sel, '_colors.json', 'id,name,modifiedTime'); colors = f ? JSON.parse(await Drive.big(f)) : {}; Search.setColors({ match: (rel, k, v) => Lists.color(colors[rel], k, v) }); })().finally(() => { painting = null; }));

  function run(q, { shoot = null, where = side, sort = 'best' } = {}) {
    const [a, b] = Rate.two(); for (const p of D.photos) p.hero = !!a && !!b && a[p.rel] >= 4 && b[p.rel] >= 4;
    const r = Search.run(q, { types: new Set(), seasons: new Set(), years: new Set(), labels: new Set(), orient: '', shoot, sort, hasLabel, allowed: shoot == null ? D.shoots.map(s => s.side === where) : null, keep: p => !!Rate.photo(p.rel) });
    return { list: r.results.map(i => D.photos[i]), crits: r.crits };
  }
  const top = p => p.hero, shootOf = p => p.shoot;
  const nice = d => { const [y, m, dd] = String(d).split('-').map(Number); return y && m && dd ? new Date(y, m - 1, dd).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : d; };

  // ---------- words that could finish what's being typed (src/renderer/qsuggest.js) ----------
  function known(where) {
    if (ideas[where]) return ideas[where];
    const P = new Map(), C = new Map(), T = new Map(), G = new Map(), add = (m, k, v) => { if (k) m.set(k, (m.get(k) || 0) + v); };
    for (const s of D.shoots) if (s.side === where) { add(P, Lists.place(s), s.count); add(C, s.client, s.count); add(T, s.type, s.count); }
    for (const p of D.photos) if (D.shoots[p.s].side === where) for (const t of p.tags) add(G, t, 1);
    const of = (m, kind, label, text) => [...m].map(([k, c]) => ({ kind, label: label(k), text: text(k), key: k, n: c })), low = k => k.toLowerCase();
    const l = [...of(P, 'place', k => k, low), ...of(G, 'tag', Search.labelTag, Search.labelTag), ...of(C, 'client', k => k, low), ...of(T, 'type', many, low)];
    l.forEach(x => { x.words = x.text.split(/[\s,/&-]+/).filter(Boolean); }); return (ideas[where] = l);
  }
  function finish(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), seen = new Set(), out = []; if (!words.length || /\s$/.test(q)) return [];
    for (let k = Math.min(3, words.length); k >= 1; k--) {
      const f = words.slice(-k).join(' '); if (f.length < 2) continue;
      for (const x of known(side)) { if (seen.has(x)) continue; const starts = x.text.startsWith(f); if (!starts && !(k === 1 && x.words.some(w => w.startsWith(f)))) continue; if (x.text === f && k === words.length) continue; seen.add(x); out.push({ ...x, k, rank: (starts ? 2 : 0) + k * 3 + Math.log10(x.n + 1) + (x.kind === 'place' || x.kind === 'tag' ? .5 : 0) }); }
    }
    return out.sort((a, b) => b.rank - a.rank).slice(0, 7);
  }

  // ---------- the search screen ----------
  const lately = () => { const l = Drive.store.get(LAST); return Array.isArray(l) ? l : []; };
  const remember = () => { const q = M && M.q.trim(); if (q && M.list && M.list.length) Drive.store.set(LAST, [q, ...lately().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 6)); };
  function open() { const l = Drive.store.get('bh.side'); if (SIDE[l]) side = l; M = { q: '', sort: 'best', list: null, shown: PAGE }; UI.go({ show: screen, hide: () => { clearTimeout(soon); }, name: 'find' }); $('#q').focus(); load().then(() => { if (UI.top().name === 'find') draw(); }); }
  function screen() {
    $('#app').innerHTML = `<div class="page find"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><label class="ask">${icon('search')}<input id="q" type="search" enterkeyhint="search" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="120" aria-label="Search your photos" placeholder="fall proposal vertical"><button id="wipe" type="button" aria-label="Clear">${icon('x')}</button></label></header><div class="chips slide" id="sug"></div>${P ? `<p class="soft" id="how">${P.max === 1 ? 'Tap the one you want.' : 'Tap photos to pick them.'} Hold one to look closer.</p>` : ''}<div id="res"></div>${foot()}</div>`; wireFoot();
    const q = $('#q'); q.value = M.q; $('#back').onclick = UI.back; $('#wipe').onclick = e => { e.preventDefault(); say(''); q.focus(); };
    q.oninput = () => { M.q = q.value; clearTimeout(soon); soon = setTimeout(() => { M.shown = PAGE; draw(); }, 140); }; q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(soon); draw(); remember(); q.blur(); } };
    // Looking through the photos puts the keyboard away.
    $('#res').addEventListener('touchmove', () => { if (document.activeElement === q) q.blur(); }, { passive: true });
    draw(true);
  }
  let soon = null;
  function say(q) { clearTimeout(soon); M.q = q; M.shown = PAGE; const i = $('#q'); if (i) i.value = q; draw(); }
  function draw(afresh) {
    const res = $('#res'), sug = $('#sug'); if (!res || !M || UI.top().name !== 'find') return; const q = M.q.trim(); $('#wipe').hidden = !M.q;
    if (!D) { sug.innerHTML = ''; M.key = ''; res.innerHTML = why ? `<p class="soft">${esc(why)}</p><button class="big alt" id="retry">Try again</button>` : '<div class="spin"></div>'; if (why) $('#retry').onclick = () => { why = ''; draw(); load().then(() => draw()); }; return; }
    const w = document.activeElement === $('#q') || !afresh ? finish(M.q) : [];
    sug.innerHTML = w.map((x, k) => `<button data-w="${k}">${esc(x.label)}<small>${whole(x.n)}</small></button>`).join('');
    sug.querySelectorAll('button').forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => { const x = w[+b.dataset.w], all = M.q.trim().split(/\s+/); say([...all.slice(0, all.length - x.k), x.text].join(' ') + ' '); }; });
    if (!q) { M.list = null; M.key = ''; first(res); return; }
    const need = Search.parse(q).some(c => c.kind === 'color') && !colors;
    if (need && M.nocolor !== q) { M.key = ''; res.innerHTML = '<div class="spin"></div><p class="soft">Looking at the colors</p>'; paintbox().catch(() => { M.nocolor = q; }).then(() => draw()); return; }
    const got = { weddings: run(q, { where: 'weddings', sort: M.sort }), headshots: run(q, { where: 'headshots', sort: M.sort }) }, { list, crits } = got[side], other = side === 'weddings' ? 'headshots' : 'weddings', c = got[other].list.length;
    const key = JSON.stringify([side, M.sort, c, need, list.length > 600 ? [list.length, list.slice(0, 600).map(p => p.rel + p.hero)] : list.map(p => p.rel + p.hero), list.length ? 0 : q]); M.list = list; if (key === M.key && res.firstChild && !afresh) return; M.key = key;
    const words = crits.filter((x, k) => crits.findIndex(y => y.text === x.text) === k);
    res.innerHTML = `${sides({ weddings: got.weddings.list.length, headshots: got.headshots.list.length })}${list.length ? `<div class="head"><p class="soft" id="found">${n(list.length, 'photo')}</p><button id="sort">${M.sort === 'best' ? 'Best first' : 'Newest first'}</button></div><div class="tiles"></div>` : `<p class="soft" id="found">${need ? 'Colors can’t be looked up right now.' : words.length > 1 ? 'No photo has all of that. Take a word out:' : 'No photo has that.'}</p>${words.length > 1 ? `<div class="chips">${words.map((x, k) => `<button data-x="${k}" aria-label="Take out ${esc(x.text)}">${esc(x.text)}<small>×</small></button>`).join('')}</div>` : ''}${c ? `<button class="big alt" data-side="${other}">See ${whole(c)} in ${SIDE[other]}</button>` : ''}`}`;
    res.querySelectorAll('[data-side]').forEach(b => { b.onclick = () => turn(b.dataset.side); }); if ($('#sort')) $('#sort').onclick = () => { M.sort = M.sort === 'best' ? 'newest' : 'best'; M.shown = PAGE; draw(); };
    res.querySelectorAll('[data-x]').forEach(b => { b.onclick = () => say(crits.filter(y => y.text !== words[+b.dataset.x].text).map(y => y.text).join(' ')); });
    if (list.length) tiles($('.tiles', res), M);
  }
  const sides = c => `<div class="seg">${Object.keys(SIDE).map(k => `<button data-side="${k}" aria-pressed="${k === side}">${SIDE[k]}${c ? `<small>${whole(c[k])}</small>` : ''}</button>`).join('')}</div>`;
  function turn(k) { side = k; Drive.store.set('bh.side', k); M.shown = PAGE; draw(); }
  // Nothing typed yet: where to start.
  function first(res) {
    const l = known(side), by = (kind, m) => l.filter(x => x.kind === kind).sort((a, b) => b.n - a.n).slice(0, m), seen = SEEN.map(([t, label]) => { const x = l.find(y => y.kind === 'tag' && y.key === t); return x && { ...x, label, text: label.toLowerCase() }; }).filter(Boolean).slice(0, 10), best = run('best').list.length, old = lately();
    const chips = (title, x) => (x.length ? `<h3>${title}</h3><div class="chips">${x.map(y => `<button data-q="${esc(y.text)}">${esc(y.label)}${y.n ? `<small>${whole(y.n)}</small>` : ''}</button>`).join('')}</div>` : '');
    res.innerHTML = sides() + chips('Lately', old.map(q => ({ text: q, label: q }))) + chips('Shoots', [...(best ? [{ text: 'best', label: '★ Top of the top', n: best }] : []), ...by('type', 7)]) + chips('Places', by('place', 9)) + chips('In the photo', seen);
    res.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { $('#q').blur(); say(b.dataset.q); remember(); scrollTo(0, 0); }; }); res.querySelectorAll('[data-side]').forEach(b => { b.onclick = () => turn(b.dataset.side); });
  }

  // ---------- a grid that grows as you scroll ----------
  let eye = null;
  function tiles(el, S) {
    if (eye) eye.disconnect(); const from = k => S.list.slice(k, k + PAGE).map((p, i) => { const s = shootOf(p); return `<button class="tile${P && (P.sel.includes(p.rel) || P.have.has(p.rel)) ? ' on' : ''}" data-k="${k + i}" data-r="${esc(p.rel)}" aria-label="${esc([s.type, Lists.place(s), nice(s.date), top(p) ? 'Top of the top' : ''].filter(Boolean).join(', '))}"><span class="ph"></span>${top(p) ? `<i class="top1">${icon('star')}</i>` : ''}${P ? mark(p.rel) : ''}</button>`; }).join('');
    const add = k => { el.insertAdjacentHTML('beforeend', from(k)); for (const b of [...el.children].slice(k)) eye.observe(b); };
    eye = new IntersectionObserver(l => l.forEach(x => {
      if (!x.isIntersecting) return; eye.unobserve(x.target); const k = +x.target.dataset.k, p = S.list[k], r = p && Rate.photo(p.rel), ph = $('.ph', x.target);
      if (k >= el.children.length - 24 && el.children.length < S.list.length) { S.shown = el.children.length + PAGE; add(el.children.length); }
      if (r) Rate.thumb(r).then(u => { if (!ph.isConnected || ph.firstChild) return; const i = new Image(); i.referrerPolicy = 'no-referrer'; i.alt = ''; i.onerror = () => i.remove(); i.src = u; ph.append(i); }, () => { if (ph.isConnected) ph.innerHTML = `<small>${esc(shootOf(p).client || '')}</small>`; });
    }), { rootMargin: '500px' });
    for (let k = 0; k < Math.min(S.shown, S.list.length); k += PAGE) add(k);
    el.onclick = e => { const b = e.target.closest('.tile'); if (!b) return; if (S === M) remember(); if (P) { if (held) { held = false; return; } take(S.list[+b.dataset.k].rel); } else one(S, +b.dataset.k); }; if (P) hold(el, S);
  }

  // ---------- picking photos for a post ----------
  // The same search and the same shoots, but a tap picks. Opened over whatever asked for photos, which gets
  // them when it's done. o: { rels: start in the first one's shoot, have: in the post already, max, word, done }
  const used = rel => Kit.ready() && Kit.rules().Posts.usedOn(rel, 'instagram');
  const mark = rel => { const k = P.sel.indexOf(rel); return `${k >= 0 && P.max > 1 ? `<b class="num">${k + 1}</b>` : k >= 0 || P.have.has(rel) ? `<b class="num">${icon('check')}</b>` : ''}${used(rel) ? '<small class="was">Posted</small>' : ''}`; };
  const foot = () => (P ? '<div class="foot" id="pf"></div>' : '');
  function wireFoot() {
    const f = $('#pf'); if (!f) return; const k = P.sel.length, last = k && Rate.photo(P.sel[k - 1]), t = UI.top(), inside = t.name === 'shoot';
    f.innerHTML = k ? `<div class="picked"><b>${n(k, 'photo')}</b>${last && !inside ? `<button id="msh">More from ${esc((D.shoots[D.at.get(last.s.folder)] || last.s).client || 'this shoot')}</button>` : ''}</div><button class="big" id="pnext">${esc(P.word)}</button>` : '';
    if (k) { $('#pnext').onclick = finishPick; if ($('#msh')) $('#msh').onclick = () => shoot(last); }
  }
  function take(rel) {
    if (P.have.has(rel)) { toast('That one is in the post already'); return; }
    const k = P.sel.indexOf(rel);
    if (k >= 0) P.sel.splice(k, 1); else if (P.max === 1) P.sel = [rel]; else if (P.sel.length + P.have.size >= P.max) { toast(`${n(P.max, 'photo')} at most`); return; } else P.sel.push(rel);
    if (navigator.vibrate) navigator.vibrate(6);
    document.querySelectorAll('.tile').forEach(b => { const r = b.dataset.r, on = P.sel.includes(r) || P.have.has(r); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelectorAll('.num, .was').forEach(x => x.remove()); b.insertAdjacentHTML('beforeend', mark(r)); }); wireFoot();
  }
  let held = false, timer = null;
  function hold(el, S) {
    let at = null; const stop = () => { clearTimeout(timer); at = null; }; el.oncontextmenu = e => e.preventDefault();
    el.onpointerdown = e => { const b = e.target.closest('.tile'); held = false; stop(); if (!b) return; at = [e.clientX, e.clientY]; timer = setTimeout(() => { held = true; const p = Rate.photo(S.list[+b.dataset.k].rel); if (p) Rate.picture(p).then(u => { if (P) UI.view(u, ''); }, er => toast(er.message)); }, 420); };
    el.onpointermove = e => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 9) stop(); }; el.onpointerup = el.onpointercancel = el.onpointerleave = stop;
  }
  function finishPick() { const { sel, done, at } = P; UI.back(UI.depth() - at, () => done(sel)); }
  function pick(o) {
    const old = M, first = { name: 'find', hide: () => { clearTimeout(soon); P = null; M = old; } }, l = Drive.store.get('bh.side'); if (SIDE[l]) side = l; if (o.side) side = o.side;
    P = { max: 20, word: 'Next', ...o, sel: [], have: new Set(o.have || []), at: UI.depth() }; const from = (o.rels || []).map(Rate.photo).find(Boolean);
    if (from && D) { shoot(from, first.hide); return; }
    M = { q: '', sort: 'best', list: null, shown: PAGE }; UI.go({ ...first, show: screen }); load().then(() => { if (UI.top().name === 'find') draw(); });
  }

  // ---------- one shoot ----------
  function shoot(p, bye) {
    const f = Rate.photo(p.rel); if (!f) return; const S = { list: null, shown: PAGE, folder: f.s.folder };
    UI.go({ name: 'shoot', hide: () => { if (bye) bye(); }, show: () => {
      const k = D.at.get(S.folder), s = D.shoots[k]; if (!s) { UI.back(); return; } S.list = run('', { shoot: k, sort: 'oldest' }).list;
      $('#app').innerHTML = `<div class="page"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><div class="grow"><h1>${esc(s.client || s.type)}</h1><p>${esc([s.type, Lists.place(s), nice(s.date)].filter(Boolean).join(' · '))}</p></div>${P && bye ? `<button class="round" id="allp" aria-label="Search all photos">${icon('search')}</button>` : ''}</header><p class="soft">${P ? `Tap ${P.max === 1 ? 'the one you want' : 'photos to pick them'}. Hold one to look closer.` : n(S.list.length, 'photo')}</p><div class="tiles"></div>${P ? foot() : App.saves() ? `<div class="foot"><button class="big alt" id="mkpost">Make a post from this shoot</button></div>` : ''}</div>`;
      $('#back').onclick = UI.back; tiles($('.tiles'), S); wireFoot(); if ($('#mkpost')) $('#mkpost').onclick = () => Make.start({ from: S.list[0].rel });
      if ($('#allp')) $('#allp').onclick = () => { const old = M; M = { q: '', sort: 'best', list: null, shown: PAGE }; UI.go({ name: 'find', show: screen, hide: () => { clearTimeout(soon); M = old; } }); $('#q').focus(); };
    } });
  }

  // ---------- one photo ----------
  let V = null, turnNo = 0;
  function one(S, k) { S.at = k; UI.go({ name: 'photo', hide: () => { V = null; Drive.flush(); }, show: () => { V = { S, k: S.at }; frame(); } }); }
  function frame() {
    $('#app').innerHTML = `<div class="full photo"><header class="top"><button class="round" id="back" aria-label="All photos">${icon('back')}</button><div class="grow"><h1 id="whose"></h1><p id="where"></p></div><span class="soft" id="nof"></span></header><div class="stage" id="stage"></div><div class="stars" id="stars">${[1, 2, 3, 4, 5].map(v => `<button data-s="${v}" aria-label="${v} star${v > 1 ? 's' : ''}">${icon('star')}</button>`).join('')}</div><p id="said2"></p><button id="notes" hidden></button><div class="two acts">${V.S.folder ? '' : `<button id="whole">${icon('all')}<span>Whole shoot</span></button>`}<button id="note">${icon('note')}<span>Note</span></button><button id="mkpost" ${App.saves() ? '' : 'disabled'}>${icon('post')}<span>Make a post</span></button><button id="send" disabled>${icon('share')}<span>Save or share</span></button></div></div>`;
    $('.two').style.gridTemplateColumns = `repeat(${$('.two').children.length}, minmax(0, 1fr))`; $('#note').onclick = $('#notes').onclick = () => { const p = cur(); if (p) Notes.open(p.rel, notes); }; $('#mkpost').onclick = () => { const p = cur(); if (p) Make.start({ rels: [p.rel] }); }; Notes.load().then(notes);
    $('#back').onclick = UI.back; V.Z = UI.zoom($('#stage'), { swipe: d => { const k = V.k + d; if (k >= 0 && k < V.S.list.length) { V.k = V.S.at = k; paint(); } } });
    $('#stars').onclick = e => { const b = e.target.closest('button'); if (b) give(+b.dataset.s); }; $('#send').onclick = send; if ($('#whole')) $('#whole').onclick = () => shoot(V.S.list[V.k]); paint();
  }
  const cur = () => V && Rate.photo((V.S.list[V.k] || {}).rel);
  function notes() { const e = $('#notes'), p = cur(), l = e && p ? Notes.of(p.rel) : [], x = l[l.length - 1]; if (!e) return; e.hidden = !x; e.innerHTML = x ? `<span>“${esc(x.text)}”</span><small>${esc(x.who === App.me() ? 'You' : App.nameOf(x.who))}${l.length > 1 ? `, and ${l.length - 1} more` : ''}</small>` : ''; }
  function paint() {
    const x = V.S.list[V.k], p = cur(), s = shootOf(x), stage = $('#stage'), my = ++turnNo; if (!stage) return;
    $('#whose').textContent = s.client || s.type; $('#where').textContent = [s.type, Lists.place(s), nice(s.date)].filter(Boolean).join(' · '); $('#nof').textContent = `${whole(V.k + 1)} of ${whole(V.S.list.length)}`; stars(); notes();
    stage.innerHTML = '<div class="spin"></div>'; V.Z.reset(); $('#send').disabled = true;
    if (!p) { stage.innerHTML = '<p class="soft">This photo can’t be used anymore.</p>'; return; }
    const put = (u, sharp) => { if (my !== turnNo || !stage.isConnected) return; let i = $('img', stage); if (i && i.dataset.sharp && !sharp) return; if (!i) { stage.innerHTML = ''; i = new Image(); i.referrerPolicy = 'no-referrer'; i.draggable = false; i.alt = $('#where').textContent; stage.append(i); } if (sharp) { i.dataset.sharp = 1; $('#send').disabled = false; } i.src = u; };
    Rate.thumb(p).then(u => put(u), () => {});
    Rate.picture(p).then(u => put(u, 1), e => { if (my !== turnNo || !stage.isConnected || $('img', stage)) return; stage.innerHTML = `<p class="soft">${esc(e.message)}<br>Swipe, or go back and open it again.</p>`; });
    const near = [V.k + 1, V.k + 2, V.k - 1].map(k => V.S.list[k]).filter(Boolean).map(y => Rate.photo(y.rel)).filter(Boolean); near.forEach(y => { Rate.picture(y).catch(() => {}); }); Rate.trim(new Set([p, ...near].map(y => y.rel)));
  }
  function stars() {
    const p = cur(), me = App.me(), them = App.them(), v = p ? Rate.starsOf(me, p.rel) : 0, t = p ? Rate.starsOf(them, p.rel) : 0, no = p && Rate.voted(me, p.rel), nay = p && Rate.voted(them, p.rel);
    document.querySelectorAll('#stars button').forEach(b => { b.disabled = !p || !App.saves(); b.classList.toggle('on', +b.dataset.s <= v); b.setAttribute('aria-pressed', +b.dataset.s === v); });
    $('#said2').textContent = [no ? 'You said don’t use' : '', nay ? `${App.nameOf(them)} said don’t use` : t ? `${App.nameOf(them)} gave it ${n(t, 'star')}` : '', !no && !nay && v >= 4 && t >= 4 ? 'Top of the top' : ''].filter(Boolean).join(' · ') || (v ? '' : 'Not rated yet');
  }
  // The same stars as in Rate. Tapping the same star again takes them off.
  function give(v) {
    const p = cur(), me = App.me(), l = 'rate:' + me; if (!p || !App.saves()) return; const was = Rate.starsOf(me, p.rel);
    Drive.change(l, { op: 'rate', who: me, keys: [p.rel], stars: was === v ? 0 : v }, 2000); if (Rate.voted(me, p.rel) && was !== v) Drive.change(l, { op: 'vote', who: me, key: p.rel, on: false }, 2000);
    if (navigator.vibrate) navigator.vibrate(8); stars();
  }
  // To Photos, a message or another app, with the phone's own sheet. No names in the file's name.
  async function send() {
    const p = cur(), b = p && Rate.blob(p.rel); if (!b) return; const f = new File([b], `blue-haus-${p.s.date}-${(/(\d+)\.\w+$/.exec(p.file) || ['', V.k + 1])[1]}.jpg`, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') toast('That didn’t work. Try once more.'); } return; }
    const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('Saved to your downloads');
  }

  // The lists may have changed since: what you're looking at stays, the next search uses the new ones.
  function again() { if (!D && !(UI.top() && UI.top().name === 'find')) return; load().then(() => { const t = UI.top(); if (t && t.name === 'find' && D && document.activeElement !== $('#q')) { const y = scrollY; draw(); scrollTo(0, y); } else if (t && t.name === 'photo' && V) stars(); }); }
  window.Find = { open, pick, shoot, nice, data: () => D, why: () => why, again, run, load, ready: () => !!D, reset: () => { D = null; made = []; why = ''; colors = null; M = V = P = null; ideas = {}; [LAST, 'bh.side'].forEach(k => Drive.store.set(k, null)); } };
})();
