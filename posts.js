// Posts the other person pitched: see one as it will go out, then say yes or no. The same list, the same
// fingerprint and the same history as on the Mac (src/renderer/posts.js). A ready one is posted from here
// too (out.js), and one can be made or changed (make.js) or moved to another day (cal.js).
(() => {
  const { $, esc, n, icon, toast } = UI, { toOf, postTo, sig, history, lastNote } = Lists;
  const NO = ['Another photo', 'Another caption', 'Too much like the last one', 'Not now'], STATE = { ready: 'Ready', mine: 'Your turn', theirs: '', draft: 'Draft', aside: 'Set aside' };
  let known = false, why = '', at = '', shown = '', busy = false, aside = false;

  async function load() { try { await Drive.load('plan'); known = true; why = ''; } catch (e) { why = e.tap ? '' : e.message; } }
  const list = () => { const l = known ? Drive.value('plan').posts : null; return Lists.byDate((Array.isArray(l) ? l : []).filter(x => x && x.id && Array.isArray(x.rels) && x.rels.length)); };
  const get = id => list().find(x => x.id === id), state = x => Lists.postState(x, App.me(), App.them()), P = () => App.nameOf(App.them());
  const label = x => (postTo(x) || { label: 'No place yet' }).label, brief = x => label(x).replace(' Business Profile', ''), side = x => x.side || Lists.obj((Rate.photo(x.rels.find(Rate.photo)) || {}).s).side || 'weddings';
  const clock = t => { const [h, m] = String(t).split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; }, cap = s => s[0].toUpperCase() + s.slice(1);
  const when = x => (x.date ? `${cap(UI.day(x.date))}${x.time ? ` at ${clock(x.time)}` : ''}` : '');
  const lost = x => x.rels.filter(r => !Rate.photo(r));
  const stateName = x => STATE[state(x)] || `Waiting for ${P()}`;

  // ---------- small pictures for the rows ----------
  const thumb = rel => { const p = Rate.photo(rel); return p ? Rate.thumb(p).catch(() => Rate.picture(p)) : Promise.reject(new Error('not shown')); };
  function small(rel, c) { return thumb(rel).then(u => { if (c.isConnected && !c.querySelector('img')) { const i = new Image(); i.referrerPolicy = 'no-referrer'; i.alt = ''; i.onerror = () => i.remove(); i.src = u; c.append(i); } }, () => {}); }
  function wire(el) {
    el.querySelectorAll('[data-p]').forEach(b => {
      const x = get(b.dataset.p), c = $('.cover', b), rel = x && x.rels.find(Rate.photo); if (!x) return; b.onclick = () => open(x.id);
      if (rel) small(rel, c);
    });
  }
  const row = (x, title, sub, late) => `<button class="row" data-p="${esc(x.id)}"><span class="cover"></span><span class="grow"><b>${esc(title || x.name || 'Untitled post')}</b><small class="${late ? 'late' : ''}">${sub}</small></span></button>`;
  const line = x => `<span class="st"><i class="${state(x)}"></i>${esc([when(x), stateName(x), brief(x)].filter(Boolean).join(' · '))}</span>`;

  // ---------- all of them, by whose turn it is ----------
  const mineOn = k => list().filter(x => side(x) === k && state(x) === 'mine').length;
  const page = () => UI.go({ show: all, name: 'posts' });
  function all() {
    const by = { mine: [], ready: [], theirs: [], draft: [], aside: [] }, here = list().filter(x => side(x) === Side.now()); here.forEach(x => by[state(x)].push(x));
    const part = (k, title) => (by[k].length ? `<section><h2>${title}</h2>${by[k].map(x => row(x, '', esc([brief(x), when(x)].filter(Boolean).join(' · ')))).join('')}</section>` : '');
    $('#app').innerHTML = `<div class="page"><div class="band keep"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><h1 class="grow">Posts</h1><button class="round" id="gridb" aria-label="Instagram grid">${icon('grid')}</button><button class="round" id="calb" aria-label="Calendar">${icon('calendar')}</button>${App.saves() ? `<button class="round" id="newp" aria-label="New post">${icon('plus')}</button>` : ''}</header>${Side.html({ dot: mineOn(Side.other()) })}</div>
      ${why ? `<p class="soft">${esc(why)}</p>` : ''}${part('mine', 'Waiting for you')}${part('ready', 'Ready to post')}${part('theirs', `Waiting for ${esc(P())}`)}${known && !here.length ? `<p class="soft">No posts for ${Side.name()} yet. Tap + to make one.</p>` : ''}
      ${part('draft', 'Drafts, not pitched yet')}${by.aside.length ? `<button class="big alt" id="asides" aria-expanded="${aside}">${aside ? 'Hide' : 'Show'} ${by.aside.length} set aside</button>${aside ? part('aside', 'Set aside') : ''}` : ''}<button class="row said" id="bestp">${icon('book')}<span class="grow"><b>Best practices</b><small>Sizes, words and what works, for each place</small></span></button></div>`;
    Side.wire($('#app'), () => { all(); }); $('#back').onclick = UI.back; $('#calb').onclick = () => Cal.open(); $('#gridb').onclick = () => Grid.open(); $('#bestp').onclick = () => Guide.open(); if ($('#newp')) $('#newp').onclick = () => Make.start(); if ($('#asides')) $('#asides').onclick = () => { const y = scrollY; aside = !aside; all(); scrollTo(0, y); }; wire($('#app'));
  }

  // ---------- one post ----------
  function open(id) { const d = get(id); if (d) Side.set(side(d)); if (d && state(d) === 'draft' && App.saves()) { Make.edit(d); return; } at = id; shown = ''; UI.go({ show: () => { at = id; shown = ''; paint(); }, hide: () => { at = shown = ''; }, name: 'post' }); load().then(() => { if (at === id) paint(); }); Notes.load().then(() => { if (at === id) paint(); }); }
  const ago = d => { const k = UI.day(String(d).length > 10 ? local(d) : d); return k === 'today' || k === 'yesterday' ? k : `on ${k}`; };
  const local = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const both = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
  function status(x) {
    const st = state(x), e = history(x).filter(y => y.do === 'pitch' || y.do === 'back').pop();
    if (st === 'aside') return `${x.aside.by === App.me() ? 'You' : App.nameOf(x.aside.by)} set this aside ${ago(x.aside.at)}`;
    if (st === 'ready') return x.ok && x.ok[App.me()] && x.ok[App.them()] && !(x.forced && x.forced.sig === sig(x)) ? 'You both said yes. Once it’s up, mark it as posted.' : 'It goes out without a yes from both of you.';
    if (st === 'mine') return e ? `${P()} ${e.do === 'back' ? 'pitched it back' : 'pitched this'} ${ago(e.at)}${(e.what || []).length ? `: ${both(e.what)}` : ''}` : `${P()} said yes`;
    if (st === 'theirs') return `You said yes. Waiting for ${P()}.`;
    return e ? 'Changed since it was pitched, and not pitched again yet.' : 'A draft, not pitched yet.';
  }
  const BUTTONS = { learn: 'Learn more', book: 'Book', call: 'Call now', signup: 'Sign up', order: 'Order online', shop: 'Shop' };
  // More than one caption: tap the one you like, then approve.
  function options(x) {
    const l = Lists.choices(x), can = App.saves() && state(x) === 'mine';
    return `<h3>${l.length} captions to pick from</h3>${l.map((c, i) => `<button class="opt ${c.id === x.cap ? 'on' : ''}" data-opt="${esc(c.id)}" aria-pressed="${c.id === x.cap}" ${can ? '' : 'disabled'}><i></i><span><b>Option ${'ABCD'[i]}${c.by ? `<small>${c.by === App.me() ? 'yours' : `${esc(App.nameOf(c.by))}’s`}</small>` : ''}</b>${esc(String(c.text).trim())}</span></button>`).join('')}`;
  }
  function pick(id, cap) { const was = get(id); if (!was || was.cap === cap || busy) return; Drive.change('plan', { op: 'post', was, v: Lists.withCap(was, cap) }, 300); paint(); }
  function words(x) {
    const to = toOf(x), t = v => String(v || '').trim(), part = (k, v) => (t(v) ? `${k ? `<h3>${k}</h3>` : ''}<p class="words">${esc(t(v))}</p>` : '');
    const offer = to === 'google' && (x.kind === 'offer' || x.kind === 'event');
    return `${to === 'pin' || offer ? part('Title', x.title) : ''}${Lists.choices(x).length ? options(x) : part({ pin: 'Description', google: 'Text' }[to] || 'Caption', x.caption) || (to === 'story' || to === 'cover' ? '' : '<p class="soft">No words yet.</p>')}${offer && x.start ? part('Dates', `${UI.day(x.start)} to ${x.end ? UI.day(x.end) : ''}`) : ''}${x.kind === 'offer' ? part('Offer code', x.code) : ''}${to === 'google' && BUTTONS[x.button] ? part('Button', BUTTONS[x.button]) : ''}${part('Link', x.link)}${to === 'pin' ? part('Board', x.board) : ''}`;
  }
  function paint() {
    if (!at || UI.top().name !== 'post' || !App.me()) return;
    const x = get(at); if (!x) { if (known && !why) { at = ''; UI.back(); toast('That post isn’t in the list anymore. It may be posted already.'); } return; }
    // Drawn again only when something's different, so nothing jumps while you're looking.
    const st = state(x), gone = Rate.ready() ? lost(x).length : 0, told = Notes.lines(x.rels), now = JSON.stringify([x, st, gone, Rate.ready(), Rate.why(), told]); if (now === shown && $('#strip')) return;
    const keep = shown && $('#strip') ? [$('#strip').scrollLeft, scrollY] : [0, 0]; shown = now;
    const note = st === 'ready' ? null : lastNote(x), k = x.rels.length;
    $('#app').innerHTML = `<div class="page post"><div class="band"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><div class="grow">${Side.tag(side(x))}<h1>${esc(x.name || 'Untitled post')}</h1><p>${esc([label(x), when(x) || 'no day yet'].join(' · '))}</p></div></header></div>
      <div class="strip ${k > 1 ? '' : 'lone'}" id="strip">${x.rels.map((r, i) => `<button class="frame" data-f="${i}" aria-label="Photo ${i + 1} of ${k}, look closer"></button>`).join('')}</div>${k > 1 ? `<p id="nth">1 of ${k}</p>` : ''}
      <p class="soft" id="stat">${esc(status(x))}</p>${note ? `<div class="said-by">“${esc(note.note)}”<small>${note.by === App.me() ? 'You' : esc(App.nameOf(note.by))}, ${esc(ago(note.at))}</small></div>` : ''}
      ${gone ? `<p class="note bad">${icon('x')}<span>${n(gone, 'photo')} can’t be used anymore, so it can’t go out like this. ${App.saves() ? `Tap Change it, and ${gone === 1 ? 'it’s' : 'they’re'} taken out.` : ''}</span></p>` : ''}${!Rate.ready() && Rate.why() ? `<p class="note bad">${icon('x')}<span>${esc(Rate.why())}</span></p>` : ''}
      ${st === 'ready' && Rate.ready() && !gone && App.saves() ? Out.html(x) : ''}${told}${words(x)}${App.saves() ? `<div class="cps"><button class="big alt" id="change">Change it</button><button class="big alt" id="day">${x.date ? 'Another day' : 'Give it a day'}</button></div>` : ''}${App.saves() || (!/^(mine|aside|ready)$/.test(st)) ? '' : '<p class="soft">Saving is off on this phone, so this is only to look at.</p>'}
      ${App.saves() && st === 'mine' ? `<div class="foot two"><button class="big alt" id="no">No</button><button class="big" id="yes" data-off="${gone || !Rate.ready() ? 1 : 0}">Yes, approve</button></div>` : App.saves() && st === 'aside' ? `<div class="foot"><button class="big alt" id="bring">Bring it back</button></div>` : App.saves() && st === 'ready' ? '<div class="foot"><button class="big alt" id="up">Mark as posted</button></div>' : ''}</div>`;
    $('#back').onclick = UI.back; if ($('#yes')) { $('#yes').onclick = () => answer(x, 'ok'); $('#no').onclick = () => no(x); } if ($('#bring')) $('#bring').onclick = () => answer(x, 'bring'); if ($('#up')) $('#up').onclick = () => Out.ask(x); if ($('#change')) { $('#change').onclick = () => Make.edit(get(x.id) || x); $('#day').onclick = () => Cal.ask(get(x.id) || x); } Out.wire(x);
    document.querySelectorAll('[data-opt]').forEach(b => { b.onclick = () => pick(x.id, b.dataset.opt); }); press(); frames(x); $('#strip').scrollLeft = keep[0]; scrollTo(0, keep[1]); nth();
  }

  // While it's looking at Drive's newest version, only the buttons say so: the photos stay as they are.
  function press() { document.querySelectorAll('.post .foot button').forEach(b => { b.disabled = busy || b.dataset.off === '1'; }); if ($('#yes')) $('#yes').textContent = busy ? 'Saving' : Lists.choices(get(at) || {}).length ? 'Approve this one' : 'Yes, approve'; }

  // ---------- the photos, in the shape they go out in ----------
  let fit = () => {}, nth = () => {};
  // tap: what a tap on one does (else it's shown bigger). part: how much of the screen's height they may take.
  function frames(x, { tap, part } = {}) {
    const strip = $('#strip'), els = [...strip.children], look = Lists.obj(x.look), F = Lists.shape(x), many = els.length > 1, asked = new Set();
    fit = () => { if (!strip.isConnected) return; const room = strip.clientWidth - 2 * parseFloat(getComputedStyle(strip).paddingLeft), h = Math.min(innerHeight * (part || (state(x) === 'ready' ? .38 : .52)), 620), w = Math.min(room * (many ? .88 : 1), h * F[0] / F[1]); els.forEach(e => { e.style.width = `${w}px`; e.style.height = `${w * F[1] / F[0]}px`; }); };
    const show = i => {
      const e = els[i], rel = x.rels[i]; if (!e || asked.has(i) || !Rate.ready()) return; asked.add(i);
      const p = Rate.photo(rel); if (!p) { e.innerHTML = '<p>This photo can’t be used anymore</p>'; e.disabled = true; return; }
      e.innerHTML = '<div class="spin"></div>';
      Rate.picture(p).then(async u => {
        const im = new Image(); im.alt = `${p.s.type}${p.s.area ? ', ' + p.s.area : ''}`; im.draggable = false; im.src = u; await Promise.all([im.decode().catch(() => {}), Out.know()]); if (!im.naturalWidth) throw new Error('That photo can’t be opened.');
        const [l, tp, w, h] = Out.sit(x, rel, im.naturalWidth, im.naturalHeight);
        Object.assign(im.style, { left: `${l * 100}%`, top: `${tp * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }); e.innerHTML = ''; e.classList.add('on'); if (/^(black|cream)$/.test(look.bg)) e.classList.add(look.bg);
        if (look.bg === 'blur' && (w < .999 || h < .999)) { const far = im.cloneNode(); far.className = 'far'; far.alt = ''; Object.assign(far.style, { left: '-8%', top: '-8%', width: '116%', height: '116%', objectFit: 'cover' }); e.append(far); }
        e.append(im); e.onclick = () => (tap ? tap(i) : UI.view(u, im.alt));
      }).catch(er => { asked.delete(i); if (e.isConnected) { e.innerHTML = `<p>${esc(er.message)} Tap to try again.</p>`; e.onclick = () => (tap ? tap(i) : show(i)); } });
    };
    // Which one you're on, and only the photos on screen, plus the next one or two, are fetched.
    nth = () => {
      if (!strip.isConnected) return; const l = strip.scrollLeft, w = strip.clientWidth, x0 = e => e.offsetLeft - strip.offsetLeft, off = e => Math.abs(x0(e) + e.offsetWidth / 2 - l - w / 2);
      const i = l < 4 ? 0 : l > strip.scrollWidth - w - 4 ? els.length - 1 : els.reduce((b, e, k) => (off(e) < off(els[b]) ? k : b), 0); if ($('#nth')) $('#nth').textContent = `${i + 1} of ${els.length}`;
      els.forEach((e, k) => { if (x0(e) < l + w + e.offsetWidth * 1.2 && x0(e) + e.offsetWidth > l - e.offsetWidth * 1.2) show(k); });
    };
    strip.onscroll = () => nth(); fit();
  }
  addEventListener('resize', () => { fit(); nth(); });

  // ---------- yes and no ----------
  function no(x) {
    const s = UI.open(`<h2>Not this one?</h2><div class="chips">${NO.map(t => `<button data-say="${esc(t)}">${esc(t)}</button>`).join('')}</div><textarea id="text" rows="3" maxlength="400" placeholder="A few words for ${esc(P())}, or leave it empty"></textarea><button class="big" id="set">Say no</button><p class="soft">It’s set aside, not deleted. To change it instead, tap Change it and pitch it back.</p>`), t = $('#text', s);
    s.querySelectorAll('[data-say]').forEach(b => { b.onclick = () => { const v = t.value.trim(); t.value = v ? `${v.replace(/[.,]$/, '')}, ${b.dataset.say.toLowerCase()}` : b.dataset.say; }; });
    $('#set', s).onclick = () => { const note = t.value.replace(/\s+/g, ' ').trim(); UI.shut(); answer(x, 'pass', note); };
  }
  async function answer(x, what, note = '') {
    if (busy) return; busy = true; press();
    // Drive's newest version first: a yes is only for what you were looking at. Without a connection it's
    // checked again when it's saved.
    await Promise.race([load(), new Promise(ok => { setTimeout(ok, 6000); })]); busy = false; press(); if (!App.me()) return; const now = get(x.id), was = { ok: Lists.obj(x.ok)[App.me()], aside: x.aside, ...(x.caps ? { caps: x.caps, cap: x.cap } : {}) };
    if (now && sig(now) !== sig(x)) { paint(); toast('It was changed while you were looking. Have another look.'); return; }
    if (!now || state(now) !== (what === 'bring' ? 'aside' : 'mine')) { paint(); if (now) toast('That’s settled already.'); return; }
    const eid = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, d = { id: x.id, eid, was };
    Drive.change('plan', { op: 'say', id: x.id, who: App.me(), what, sig: sig(x), note, eid }, 300);
    if (at === x.id) { if (what === 'bring') paint(); else UI.back(); }
    toast({ ok: 'Approved. It’s ready to post.', pass: `Set aside. ${P()} sees it${note ? ', with your note' : ''}.`, bring: 'It’s back in Posts' }[what], 'Undo', () => { Drive.change('plan', { op: 'unsay', id: d.id, who: App.me(), eid, was }, 300); again(); App.home(); toast('Undone'); });
  }

  // Something new came in: show it where you are.
  function again() { const s = UI.top(), y = scrollY; if (!s) return; if (s.name === 'posts') { all(); scrollTo(0, y); } else if (s.name === 'post' && !busy && !UI.typing()) paint(); }
  window.Posts = { mineOn, stateName, pitched: x => (x.log || []).some(e => /^(pitch|back)$/.test(e.do)), side, clock, small, frames, nth: () => nth(), load, list, state, row, line, label: brief, when, wire, open, page, again, known: () => known, why: () => why, reset: () => { known = false; why = at = shown = ''; } };
})();
