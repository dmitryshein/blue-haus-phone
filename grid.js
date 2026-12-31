// The Instagram grid: planned posts the way they'll sit together on the profile, above what went up already.
// The order, the days that stay put and the balance check are the Mac's (src/renderer/planner.js).
(() => {
  const { $, esc, n, icon, toast } = UI; let sel = '', lift = null, seen = '';
  const plan = () => Posts.list().filter(x => Posts.side(x) === Side.now() && /^(post|cover)$/.test(Lists.toOf(x)) && Posts.state(x) !== 'aside');
  const done = () => [...Cal.done().values()].flat().filter(x => /instagram/i.test(x.where) && !/story/i.test(x.where) && x.rels.some(Rate.photo)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const nth = k => (k === 1 ? 'Next' : `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[k % 10] || 'th'}`), day = s => { const d = UI.day(s); return d[0].toUpperCase() + d.slice(1); };

  function open() { sel = ''; UI.go({ name: 'grid', show: paint, hide: () => { lift = null; } }); Promise.all([Posts.load(), Drive.load('used').catch(() => {}), Kit.load()]).then(() => { again(); }); }
  function paint() {
    const p = plan(), was = done(), cur = p.find(x => x.id === sel); if (!cur) sel = ''; const top = p.map((x, k) => ({ x, k })).reverse(); seen = key(p, was);
    $('#app').innerHTML = `<div class="page igp"><div class="band keep"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><h1 class="grow">Instagram grid</h1></header>${Side.html()}</div>
      ${p.length || was.length ? `<p class="soft">${p.length > 1 ? 'Top left goes up last, like on your profile. Hold a photo and drag it to change the order. The days stay put.' : 'Your next posts, the way they’ll sit on your profile.'}</p>
      <div class="ig" id="ig">${top.map(({ x, k }) => `<button data-id="${esc(x.id)}" data-k="${k}" aria-pressed="${x.id === sel}" aria-label="${esc(`${x.name || 'Untitled post'}, ${x.date ? day(x.date) : nth(k + 1)}, ${Posts.stateName(x)}`)}"><span class="shape"></span><b>${x.date ? esc(day(x.date)) : nth(k + 1)}</b><i class="${Posts.state(x)}"></i></button>`).join('')}${was.map((d, k) => `<div class="was" data-w="${k}" role="img" aria-label="Posted ${esc(UI.day(d.date))}${d.piece ? `, ${esc(d.piece)}` : ''}"><span class="shape"></span><b>Posted</b></div>`).join('')}</div>${p.length ? '' : '<p class="soft">Nothing planned yet. These are up already.</p>'}`
    : `<p class="soft">${Posts.known() ? `No Instagram posts for ${Side.name()} yet.` : esc(Posts.why() || 'Looking at your posts')}</p>`}${balance(p)}<p class="soft">Only what was posted from the app is known here, so your real profile may have more.</p>
      ${App.saves() ? `<button class="big alt" id="newp">${icon('plus')} New post</button>` : ''}${cur ? `<div class="foot"><div class="picked"><b>${esc(cur.name || 'Untitled post')}</b><button id="iopen">Open</button></div>${App.saves() && p.length > 1 ? `<div class="two"><button id="later" ${p[p.length - 1] === cur ? 'disabled' : ''}>${icon('back')}Later</button><button id="sooner" ${p[0] === cur ? 'disabled' : ''}>Sooner${icon('right')}</button></div>` : ''}</div>` : ''}</div>`;
    const el = $('.igp'); $('#back').onclick = UI.back; Side.wire(el, () => { sel = ''; paint(); }); if ($('#newp')) $('#newp').onclick = () => Make.start(); if ($('#iopen')) $('#iopen').onclick = () => Posts.open(sel);
    if ($('#later')) { $('#later').onclick = () => step(1); $('#sooner').onclick = () => step(-1); }
    el.querySelectorAll('[data-swap]').forEach(b => { b.onclick = () => { const [a, c] = b.dataset.swap.split(',').map(Number), q = plan(); if (!q[a] || !q[c]) return; [q[a], q[c]] = [q[c], q[a]]; put(q, 'Swapped'); }; }); el.querySelectorAll('[data-see]').forEach(b => { b.onclick = () => { sel = b.dataset.see; same(); }; });
    if (Rate.ready()) { el.querySelectorAll('#ig [data-id]').forEach(b => look($('.shape', b), p.find(x => x.id === b.dataset.id))); el.querySelectorAll('#ig [data-w]').forEach(b => { const d = was[+b.dataset.w], r = d.rels.find(Rate.photo); if (r) look($('.shape', b), null, r); }); } if ($('#ig')) hold($('#ig'));
  }
  const same = () => { const y = scrollY; paint(); scrollTo(0, y); }, key = (p, w) => JSON.stringify([Side.now(), sel, p.map(x => [x.id, x.name, x.date, x.rels[0], x.crops, x.look, Posts.state(x)]), w.map(d => d.rels[0]), Rate.ready(), Kit.ready(), Posts.known(), Posts.why()]);
  // The profile shows the middle of a post, 3 by 4: the photo as it's cropped in the post, and that middle of it.
  function look(el, x, rel = x && x.rels.find(Rate.photo)) {
    const p = rel && Rate.photo(rel); if (!p) return;
    Promise.all([Rate.thumb(p), x ? Out.know() : 0]).then(async ([u]) => {
      const i = new Image(); i.referrerPolicy = 'no-referrer'; i.alt = ''; i.draggable = false; i.src = u; await i.decode().catch(() => {}); if (!el.isConnected || !i.naturalWidth) return;
      if (x) { const F = Lists.shape(x), r = F[0] / F[1] / .75, [w, h] = r > 1 ? [r, 1] : [1, 1 / r], [l, t, a, b] = Out.sit(x, rel, i.naturalWidth, i.naturalHeight), pc = v => `${v * 100}%`; Object.assign(el.style, { width: pc(w), height: pc(h), left: pc((1 - w) / 2), top: pc((1 - h) / 2), background: { black: '#000', cream: '#f4efe6' }[Lists.obj(x.look).bg] || '#fff' }); Object.assign(i.style, { left: pc(l), top: pc(t), width: pc(a), height: pc(b) }); } else i.className = 'cov';
      el.replaceChildren(i);
    }, () => {});
  }
  // Runs that make the grid look samey, with one tap that breaks them up.
  function balance(p) {
    if (p.length < 2 || !Kit.ready() || !App.saves()) return ''; const l = Kit.on(Side.now()).Suggest.balance(p); if (!l.length) return p.length > 2 ? `<div class="note ok">${icon('check')}<span>A nice mix: no shoot or place back to back.</span></div>` : '';
    return `<section class="bal"><h2>A bit samey</h2>${l.map(x => `<div class="note new"><span class="grow">${esc(x.msg)}.</span>${x.swap >= 0 ? `<button class="pill" data-swap="${x.k},${x.swap}" aria-label="${esc(x.hint)}">Swap</button>` : `<button class="pill" data-see="${esc(p[x.k].id)}">Show</button>`}</div>${x.swap >= 0 ? `<p class="soft">${esc(x.hint)}</p>` : ''}`).join('')}</section>`;
  }

  // ---------- another order ----------
  function put(q, said) {
    const ids = plan().map(x => x.id), next = q.map(x => x.id); if (ids.join() === next.join()) { same(); return; }
    const go = l => { Drive.change('plan', { op: 'order', ids: l }, 300); same(); }; go(next); toast(said, 'Undo', () => { go(ids); if (UI.top().name !== 'grid') App.changed(); toast('Undone'); });
  }
  function shift(id, to) { const q = plan(), k = q.findIndex(x => x.id === id); if (k < 0 || to < 0 || to >= q.length || k === to) { same(); return; } q.splice(to, 0, ...q.splice(k, 1)); sel = id; const d = plan()[to].date; put(q, d ? `Now goes up ${UI.day(d)}` : `Now ${nth(to + 1).toLowerCase()} to go up`); }
  const step = d => { const k = plan().findIndex(x => x.id === sel); shift(sel, k + d); };
  // A tap picks one. Held a moment, it comes along with your finger.
  function hold(el) {
    let t = null, g = null; const btn = e => { const b = e.target.closest('[data-id]'); return b && el.contains(b) ? b : null; };
    const off = () => { clearTimeout(t); t = null; if (g) { g.ghost.remove(); g.b.classList.remove('up'); el.querySelectorAll('.to').forEach(x => x.classList.remove('to')); } g = lift = null; };
    const move = e => { g.ghost.style.transform = `translate(${e.clientX - g.x}px,${e.clientY - g.y}px) scale(1.06)`; const o = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest && x.closest('#ig [data-id]')).find(x => x && x !== g.b) || null; if (o !== g.to) { if (g.to) g.to.classList.remove('to'); g.to = o; if (o) o.classList.add('to'); } };
    el.oncontextmenu = e => e.preventDefault(); let from = null;
    el.onpointerdown = e => {
      const b = btn(e); off(); from = b && !e.button ? { x: e.clientX, y: e.clientY, id: e.pointerId, b } : null; if (!from || !App.saves() || plan().length < 2) return;
      t = setTimeout(() => { const r = b.getBoundingClientRect(), ghost = b.cloneNode(true); ghost.className = 'ghosty'; ghost.removeAttribute('data-id'); Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); document.body.append(ghost); b.classList.add('up'); g = lift = { b, ghost, x: from.x, y: from.y, to: null }; try { el.setPointerCapture(from.id); } catch { /* already up */ } if (navigator.vibrate) navigator.vibrate(12); }, 280);
    };
    el.onpointermove = e => { if (g) { move(e); return; } if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) { clearTimeout(t); from = null; } };
    el.onpointerup = () => { const b = from && from.b, h = g; off(); from = null; if (h) { if (h.to) shift(h.b.dataset.id, +h.to.dataset.k); else same(); } else if (b && b.isConnected) { sel = sel === b.dataset.id ? '' : b.dataset.id; same(); } };
    el.onpointercancel = () => { off(); from = null; }; el.addEventListener('touchmove', e => { if (g && e.cancelable) e.preventDefault(); }, { passive: false });
    el.onclick = e => { const b = btn(e); if (b && !e.detail) { sel = sel === b.dataset.id ? '' : b.dataset.id; same(); } }; // from a keyboard or VoiceOver
  }
  function again() { if (UI.top() && UI.top().name === 'grid' && !lift && key(plan(), done()) !== seen) same(); }
  window.Grid = { open, again, reset: () => { sel = ''; lift = null; seen = ''; } };
})();
