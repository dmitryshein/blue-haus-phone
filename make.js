// Making a post, or changing one: photos, where it goes, words, a day, and the pitch. What a post is, its
// starter words, its checks and the pitch itself are the Mac's own rules (rules.js). Moving a photo in its
// frame by hand is in crop.js.
(() => {
  const { $, esc, n, icon, toast } = UI, { TO, toOf } = Lists, copy = v => JSON.parse(JSON.stringify(v)), P = () => App.nameOf(App.them());
  const SITE = { weddings: 'bluehausphotography.com', headshots: 'bluehausheadshots.com' }, LIMIT = { post: 2200, pin: 800, google: 1500 };
  let E = null; // { x: the post as it stands here, base: as it was in the list, first: before anything here, … }

  // ---------- starting ----------
  // o: { rels: photos to start with, from: start picking in this photo's shoot, date }
  function start(o = {}) {
    if (!App.saves()) { toast('Saving is off on this phone.'); return; }
    if (o.rels) { edit(null, o); return; }
    Kit.load(); Find.pick({ rels: o.from ? [o.from] : [], word: 'Make the post', done: rels => edit(null, { ...o, rels }) });
  }
  // x: a post in the list, or nothing for a new one. idea: one of this week's (ideas.js), x is what it would be.
  function edit(x, o = {}) {
    const me = { x: x && copy(x), base: x && !o.idea ? copy(x) : null, first: x && !o.idea ? copy(x) : null, o, auto: {}, note: '', extra: [], dirty: false, saved: false, told: false, out: 0 };
    UI.go({ name: 'make', show: () => { E = me; if (me.ok) paint(); else begin(me); }, hide: () => { if (E === me) E = null; leave(me); } });
  }
  async function begin(me) {
    $('#app').innerHTML = `<div class="page make">${head(me)}<div class="spin"></div><p class="soft mid">Getting the photos and words ready</p></div>`; $('#back').onclick = UI.back;
    if (!Kit.ready()) await Kit.load(); if (E !== me) return;
    if (!Kit.ready()) { $('#app').innerHTML = `<div class="page make">${head(me)}<p class="soft">${esc(Kit.why())}</p><button class="big alt" id="retry">Try again</button></div>`; $('#back').onclick = UI.back; $('#retry').onclick = () => begin(me); return; }
    Kit.sync(); const ok = r => !!Rate.photo(r) && Kit.S().relIndex.has(r);
    if (!me.x) { const rels = me.o.rels.filter(ok), s = Kit.shootOf(rels[0]), side = (s && s.side) || 'weddings', R = Kit.on(side); me.x = R.Posts.fresh({ side, to: '', rels: rels.slice(0, 20), name: s ? R.Copy.postName(s) : '', date: me.o.date || null }); me.dirty = rels.length > 0; }
    me.side = me.x.side || Posts.side(me.x); Side.set(me.side); const l = me.x.rels.filter(ok); if (l.length < me.x.rels.length) { me.out = me.x.rels.length - l.length; me.x.rels = l; me.dirty = me.dirty || !me.o.idea; }
    me.ok = true; words(me); Notes.load().then(() => { if (E === me && !typing()) paint(); }); paint();
  }
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName) || UI.typing();
  const head = me => `<div class="band"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><div class="grow">${Side.tag(me.side || Side.now())}<h1>${me.first ? 'Change the post' : 'New post'}</h1></div></header></div>`;

  // ---------- words to start from ----------
  // Only fills what's empty or what this wrote before, and never on a post that's been pitched.
  function words(me, over) {
    const x = me.x, to = toOf(x), R = Kit.on(me.side), it = Kit.items(x.rels); if (!to || !it.length || (Object.keys(Lists.obj(x.ok)).length && !me.dirty)) return;
    const put = (k, v) => { if (over || x[k] == null || x[k] === me.auto[k]) { x[k] = v; me.auto[k] = v; } };
    if (to === 'post') put('caption', R.Copy.captionStarter(it)); else if (to === 'pin') { put('caption', R.Copy.pinText(it)); put('title', R.Copy.pinTitle(it)); } else if (to === 'google') { put('caption', R.Copy.googleText(it)); if (x.kind !== 'offer') put('button', 'learn'); } else put('caption', '');
    if (to === 'pin' || (to === 'google' && x.kind !== 'offer')) put('link', 'https://www.' + SITE[me.side]);
  }
  function setTo(k) {
    const x = E.x, all = [...x.rels, ...E.extra], bg = Lists.obj(x.look).bg; if (toOf(x) === k) return;
    // A place that takes fewer photos keeps the first ones. The others come back if you change your mind.
    x.to = k; x.rels = all.slice(0, TO[k].max); E.extra = all.slice(TO[k].max); x.look = bg && bg !== 'white' ? { format: TO[k].formats[0], bg } : null;
    if (E.extra.length) toast(TO[k].max === 1 ? 'A Reel cover is one photo, so the cover was kept' : `The first ${TO[k].max} photos were kept`);
    E.dirty = true; words(E); paint();
  }

  // ---------- the screen ----------
  const field = (k, label, more = '') => `<label class="field"><span>${label}</span><input data-k="${k}" value="${esc(E.x[k] || '')}" ${more}></label>`;
  const text = (label, rows, ph) => `<label class="field"><span>${label}</span><textarea data-k="caption" rows="${rows}" placeholder="${ph}">${esc(E.x.caption || '')}</textarea></label><div class="under"><small id="count"></small><span id="owed"></span>${LIMIT[toOf(E.x)] ? '<button class="pill" id="fresh">Fresh words</button>' : ''}</div>`;
  function form() {
    const x = E.x, to = toOf(x), special = /^(offer|event)$/.test(x.kind || ''), R = Kit.rules(), link = l => field('link', l, 'type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://"');
    if (!to) return '';
    return { post: () => text('Caption', 9, 'Write a caption'), story: () => text('Words on the picture', 3, 'Optional. You add them in Instagram.') + link('Link sticker (optional)'), cover: () => text('Words on the picture', 3, 'Optional. Keep them in the middle.'),
      pin: () => `${field('title', 'Title', 'maxlength="100" placeholder="What would someone search for?"')}${text('Description', 5, 'Search reads it')}${link('Link')}${field('board', 'Board', 'list="boards" placeholder="Which board?"')}<datalist id="boards">${Kit.Shared.boards().map(b => `<option value="${esc(b)}">`).join('')}</datalist>`,
      google: () => `${special ? `${field('title', 'Title')}<div class="pair">${field('start', 'Starts', 'type="date"')}${field('end', 'Ends', 'type="date"')}</div>` : ''}${text('Text', 6, 'What’s new?')}${x.kind === 'offer' ? field('code', 'Offer code') : `<label class="field"><span>Button</span><select data-k="button">${Object.entries(R.Posts.BUTTONS).map(([k, l]) => `<option value="${k}" ${(x.button || 'none') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`}${link('Link')}` }[to]();
  }
  function paint() {
    if (UI.top().name !== 'make') return; // something's open on top of it: it's drawn when that closes
    const me = E, x = me.x, to = toOf(x), k = x.rels.length, y = $('.make #name') ? scrollY : 0, at = $('#strip') ? $('#strip').scrollLeft : 0, said = me.first ? Lists.lastNote(me.first) : null;
    $('#app').innerHTML = `<div class="page make">${head(me)}
      ${said && said.by !== App.me() ? `<div class="said-by">“${esc(said.note)}”<small>${esc(App.nameOf(said.by))}, ${esc(Kit.ago(said.at))}</small></div>` : ''}${me.out ? `<p class="note bad">${icon('x')}<span>${n(me.out, 'photo')} can’t be used anymore, so ${me.out === 1 ? 'it’s' : 'they’re'} out.</span></p>` : ''}
      <label class="field"><span>Name</span><input id="name" data-k="name" maxlength="120" value="${esc(x.name || '')}" placeholder="Name this post"></label>
      <section><h3>Where is it going?</h3><div class="chips" id="to">${Object.entries(TO).map(([t, p]) => `<button data-to="${t}" aria-pressed="${t === to}">${esc({ google: 'Google' }[t] || p.label)}</button>`).join('')}</div>${to ? `<button class="tipl" id="tips">${icon('book')}<span>Best practices for ${esc({ google: 'Google' }[TO[to].place] || TO[to].place[0].toUpperCase() + TO[to].place.slice(1))}</span></button>` : ''}</section>
      <section><h3>Photos</h3>${k ? `<div class="strip ${k > 1 ? '' : 'lone'}" id="strip">${x.rels.map((r, i) => `<button class="frame" data-f="${i}" aria-label="Photo ${i + 1} of ${k}. Crop it, move it or take it out"></button>`).join('')}</div>${k > 1 ? `<p id="nth">1 of ${k}</p>` : ''}<p class="soft mid">Tap a photo to crop it, move it or take it out.</p>` : '<p class="soft">No photos in it.</p>'}${Notes.lines(x.rels)}
      ${to && k >= TO[to].max ? '' : `<button class="big alt" id="add">${icon('plus')} Add photos</button>`}</section>
      ${to ? `<section class="form">${form()}</section>` : '<p class="soft">Pick where it’s going, and it starts the words for you.</p>'}
      <div class="pair"><label class="field"><span>Day (optional)</span><input type="date" data-k="date" value="${esc(x.date || '')}"></label><label class="field"><span>Time (optional)</span><input type="time" data-k="time" value="${esc(x.time || '')}" ${x.date ? '' : 'disabled'}></label></div>
      <div id="checks"></div><div id="stands"></div><label class="field" id="notef"><span>A note for ${esc(P())} (optional)</span><textarea id="tell" rows="2" maxlength="400">${esc(me.note)}</textarea></label>
      <button class="link" id="off"></button><div class="foot"><button class="big" id="go"></button></div></div>`;
    $('#back').onclick = UI.back; $('#to').onclick = e => { const b = e.target.closest('button'); if (b) setTo(b.dataset.to); };
    document.querySelectorAll('.make [data-k]').forEach(i => { i.oninput = i.onchange = () => type(i.dataset.k, i.value); }); $('#tell').oninput = e => { me.note = e.target.value; };
    if ($('#tips')) $('#tips').onclick = () => Guide.open(TO[to].place); if ($('#add')) $('#add').onclick = add; if ($('#fresh')) $('#fresh').onclick = again; $('#go').onclick = go; $('#off').onclick = off;
    if (k) { Posts.frames(x, { tap: photo, part: .4 }); $('#strip').scrollLeft = at; Posts.nth(); } scrollTo(0, y); stand();
  }
  function type(k, v) {
    const x = E.x; if ((x[k] || '') === v) return; x[k] = /^(date|time|start|end)$/.test(k) ? v || null : v; if (k === 'date') { $('.make [data-k=time]').disabled = !v; if (!v) { x.time = null; $('.make [data-k=time]').value = ''; } }
    E.dirty = true; stand();
  }
  // What's left to do, and what the button does: it depends on what's changed.
  function stand() {
    const me = E, x = now(me), R = Kit.on(me.side), to = toOf(x), cap = (x.caption || '').length, lim = LIMIT[to], v = R.Posts.versions(x).pop(), bare = { ...x, aside: null }, st = R.Posts.state(bare), back = !!v && v.by !== App.me(), diff = v ? R.Posts.changes(v.v, x) : [];
    if ($('#count')) { $('#count').textContent = lim ? `${cap.toLocaleString('en-US')} of ${lim.toLocaleString('en-US')}` : ''; $('#count').classList.toggle('late', cap > lim); }
    const owe = $('#owed') && to ? R.Vendors.missing(x.caption || '', R.Posts.vendorsOf(x), to !== 'post') : []; if ($('#owed')) { $('#owed').innerHTML = owe.length && /^(post|pin|google)$/.test(to) ? `<button class="pill" id="credit">Credit ${owe.length === 1 ? esc(owe[0].name) : n(owe.length, 'vendor')}</button>` : ''; if ($('#credit')) $('#credit').onclick = () => { me.x.caption = R.Vendors.addTo(me.x.caption || '', R.Posts.vendorsOf(me.x), to !== 'post'); me.dirty = true; paint(); }; }
    const list = to && x.rels.length ? R.Posts.checks(x) : []; $('#checks').innerHTML = list.length ? `<ul class="todo">${list.map(c => `<li class="${c.bad ? 'bad' : ''}">${esc(c.text.replace(' in Photos.', '.'))}</li>`).join('')}</ul>` : '';
    const whose = { ready: 'You both said yes to exactly this.', theirs: `${P()} has it already, just like this.`, mine: `This is what ${P()} pitched.`, draft: v ? (diff.length ? `You ${R.Posts.list(diff)}. It needs a new yes.` : '') : '' }[st]; $('#stands').innerHTML = whose ? `<p class="soft">${esc(whose)}</p>` : '';
    me.act = st === 'mine' && !x.aside ? 'ok' : st === 'draft' || x.aside ? 'pitch' : 'save'; const b = $('#go'); b.disabled = !x.rels.length || !to || (me.act === 'save' && !me.dirty);
    b.textContent = !x.rels.length ? 'Add a photo first' : !to ? 'Pick where it’s going first' : me.act === 'ok' ? 'Yes, approve' : me.act === 'save' ? (me.dirty ? 'Save' : 'Nothing changed yet') : `${back ? 'Pitch it back' : v ? 'Pitch it again' : 'Pitch it'} to ${P()}`; $('#notef').hidden = me.act !== 'pitch';
    const had = inList(me), fresh = !had || !R.Posts.log(had).length; $('#off').textContent = me.o.idea && !had ? '' : fresh ? 'Throw it away' : x.aside ? '' : 'Set it aside'; $('#off').hidden = !$('#off').textContent; me.fresh = fresh;
  }

  // ---------- the photos ----------
  function photo(i) {
    const me = E, x = me.x, k = x.rels.length, r = x.rels[i], s = UI.open(`<h2>Photo ${i + 1} of ${k}</h2>${k > 1 ? `<h3>Where should it go?</h3><div class="chips">${x.rels.map((_, j) => `<button data-j="${j}" aria-pressed="${j === i}">${j ? j + 1 : 'Cover'}</button>`).join('')}</div>` : ''}${toOf(x) ? '<button class="big alt" id="cropit">Crop it by hand</button>' : ''}<button class="big alt" id="near">Look closer</button><button class="big alt" id="sayit">${Notes.of(r).length ? 'See the notes on it' : 'Leave a note on it'}</button><button class="big alt" id="outp">Take it out</button>`);
    s.querySelectorAll('[data-j]').forEach(b => { b.onclick = () => { const j = +b.dataset.j; UI.shut(); if (j === i) return; const l = x.rels.filter((_, q) => q !== i); l.splice(j, 0, r); x.rels = l; changed(me); const f = $(`.frame[data-f="${j}"]`), st = $('#strip'); if (f) { st.scrollLeft = f.offsetLeft - st.offsetLeft - (st.clientWidth - f.offsetWidth) / 2; Posts.nth(); } }; });
    if ($('#cropit', s)) $('#cropit', s).onclick = () => { UI.shut(); Crop.open(() => me.x, i, () => { me.dirty = true; }); };
    $('#near', s).onclick = () => { UI.shut(); const p = Rate.photo(r); if (p) Rate.picture(p).then(u => UI.view(u, ''), e => toast(e.message)); };
    $('#sayit', s).onclick = () => { UI.shut(); Notes.open(r, () => { if (E === me) paint(); }); };
    $('#outp', s).onclick = () => { UI.shut(); const was = x.rels; x.rels = was.filter(q => q !== r); changed(me); toast('Taken out', 'Undo', () => { if (E !== me) return; x.rels = was; changed(me); }); };
  }
  function changed(me) { me.dirty = true; words(me); if (E === me) paint(); }
  function add() { const me = E, x = me.x, max = TO[toOf(x)] ? TO[toOf(x)].max : 20; Find.pick({ rels: x.rels, have: x.rels, max, side: me.side, word: 'Add to the post', done: l => { x.rels = [...x.rels, ...l.filter(r => !x.rels.includes(r))].slice(0, max); changed(me); } }); }
  function again() { const me = E, was = copy(me.x); words(me, true); me.dirty = true; paint(); toast('Fresh words', 'Undo', () => { if (E !== me) return; for (const k of ['caption', 'title', 'link', 'button']) me.x[k] = was[k]; paint(); }); }

  // ---------- keeping it ----------
  const inList = me => Kit.Shared.planAll().find(y => y.id === me.x.id) || null;
  // What's in the list now, with what was changed here on top.
  function now(me) { const l = inList(me); return copy(me.base && l ? Lists.merge(me.base, l, me.x) : me.x); }
  // How it would be without anything from this screen: what the other person changed meanwhile stays.
  function before(me, l = inList(me)) { me.prior = !l ? null : me.saved && me.prior ? Lists.merge(me.base, l, me.prior) : copy(l); }
  const gone = me => me.base && !inList(me);
  async function keep(me) {
    if (!me.ok || !me.dirty || me.told || !me.x.rels.length || gone(me) || !App.saves()) return false;
    const x = { ...now(me), name: (me.x.name || '').trim(), ed: App.me() }; before(me); await Kit.act(me.side, () => Kit.Shared.postPut(x)); me.x = copy(x); me.base = copy(x); me.dirty = false; me.saved = true; return true;
  }
  // Back to how it was before this screen was opened.
  const undo = (me, idea, draft) => { const done = copy(inList(me)), prior = me.first ? me.prior : draft || null; return async () => { const l = inList(me); await Kit.act(me.side, async () => { if (prior && l) await Kit.Shared.postPut(copy(Lists.merge(done, l, prior))); else if (prior) await Kit.Shared.postPut(copy(prior)); else if (l) await Kit.Shared.postGone(me.x.id); }); if (idea) await idea(); App.changed(); toast(draft && !me.first ? 'It’s a draft again' : 'Undone'); }; };
  async function leave(me) {
    const lost = me.ok && me.dirty && !me.told && gone(me); await keep(me); if (me.told) return; if (lost) toast('That post isn’t in the list anymore. It may be posted already.');
    else if (me.saved) { const st = Posts.state(me.x); toast(st === 'draft' ? (Posts.pitched(me.x) ? `Saved, but not pitched to ${P()} yet` : 'Kept as a draft in Posts') : 'Saved', 'Undo', undo(me)); App.changed(); }
  }
  // Another app comes to the front: what's written so far is kept.
  document.addEventListener('visibilitychange', () => { if (document.hidden && E) keep(E); });

  async function go() {
    const me = E, b = $('#go'); if (!me || b.disabled) return; b.disabled = true;
    await Promise.race([Posts.load(), new Promise(ok => { setTimeout(ok, 6000); })]); if (E !== me) return;
    if (gone(me)) { me.told = true; UI.back(); toast('That post isn’t in the list anymore. It may be posted already.'); return; }
    // Changed by the other person meanwhile: that's put together with yours, and looked at first.
    const l = inList(me); if (me.base && l && Lists.sig(l) !== Lists.sig(me.base)) { me.x = copy(now(me)); if (me.saved) before(me, l); me.base = copy(l); me.dirty = true; paint(); toast(`${P()} changed it meanwhile. Have another look.`); return; }
    const was = me.act; stand(); if (me.act !== was) return; b.disabled = true;
    const x = { ...now(me), name: (me.x.name || '').trim(), ed: App.me() }, idea = me.o.idea; let ideaUndo = null; me.told = true; before(me);
    if (me.act === 'save') { await Kit.act(me.side, () => Kit.Shared.postPut(x)); UI.back(1, () => { App.changed(); toast('Saved', 'Undo', undo(me)); }); return; }
    if (me.act === 'ok') { await Kit.act(me.side, R => R.Posts.approve(x)); UI.back(1, () => { App.changed(); toast('Approved. It’s ready to post.', 'Undo', undo(me)); }); return; }
    if (idea) ideaUndo = (await Kit.act(me.side, R => R.Weekly.taken(idea))).undo;
    await Kit.act(me.side, async R => { await R.Posts.pitch(x, me.note); if (x.board) Kit.Shared.usedBoard(x.board); });
    UI.back(1, () => { App.changed(); toast(`Pitched to ${P()}`, 'Undo', undo(me, ideaUndo, idea ? null : x)); });
  }
  async function off() {
    const me = E; if (!me) return; const had = inList(me); me.told = true;
    if (me.fresh) { if (had) await Kit.act(me.side, R => R.Posts.remove(had)); UI.back(1, () => { App.changed(); toast('Thrown away', 'Undo', () => { const x = had || { ...me.x, ed: App.me() }; if (x.rels.length) Kit.act(me.side, () => Kit.Shared.postPut(x)); App.changed(); toast('It’s back in Posts'); }); }); return; }
    before(me); await Kit.act(me.side, R => R.Posts.pass(now(me))); UI.back(1, () => { App.changed(); toast('Set aside', 'Undo', undo(me)); });
  }
  window.Make = { start, edit, reset: () => { E = null; } };
})();
