// This week's ideas: the same three as on the Macs, made from photos you both love that haven't been posted
// (src/renderer/weekly.js, by way of rules.js). Whoever opens them first, on any device, fixes them for the week.
(() => {
  const { $, esc, n, icon, toast } = UI, SIDE = { weddings: 'Photography', headshots: 'Headshots' };
  let side = 'weddings', ready = false, me = 0;
  function open() { const s = Drive.store.get('bh.side'); if (SIDE[s]) side = s; ready = false; UI.go({ name: 'ideas', show: paint, hide: () => { flush(); me++; } }); go(); }
  // The newest plan first, so two people opening this at once get the same three.
  async function go() {
    const my = ++me; await Kit.load(); if (my !== me || !Kit.ready()) { if (my === me) paint(); return; }
    const R = Kit.on(side); await R.Who.load(); if (my !== me) return; Kit.on(side); if (App.saves()) await R.Weekly.load(); if (my !== me) return; ready = true; paint();
  }
  const list = () => Kit.on(side).Weekly.waiting(), get = id => list().find(x => x.id === id);
  function paint() {
    if (UI.top().name !== 'ideas') return; const y = $('.ideas') ? scrollY : 0, l = ready && Kit.ready() ? list() : [], all = ready && Kit.ready() ? Kit.on(side).Weekly.current().posts : [], ok = all.filter(x => x.state === 'ok').length, no = all.filter(x => x.state === 'skip').length, so = [ok ? `${ok} picked` : '', no ? `${no} skipped` : ''].filter(Boolean).join(', '), P = esc(App.nameOf(App.them()));
    const card = x => `<article class="idea" data-i="${esc(x.id)}"><div class="pics n${Math.min(x.rels.length, 5)}">${x.rels.map((r, j) => `<button data-j="${j}" data-r="${esc(r)}" aria-label="${j ? `Photo ${j + 1}` : 'Cover'}. Change it"><span class="cover"></span></button>`).join('')}</div><b>${esc(x.name || 'A post')}</b><p class="soft">${n(x.rels.length, 'photo')} · ${esc(x.why || '')}</p><label class="field"><span>Caption</span><textarea rows="6">${esc(x.caption || '')}</textarea></label><button class="big" data-do="ok">Pitch to ${P}</button><div class="cps"><button class="big alt" data-do="swap">Another idea</button><button class="big alt" data-do="skip">Skip</button><button class="big alt" data-do="edit">Edit</button></div></article>`;
    $('#app').innerHTML = `<div class="page ideas"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><div class="grow"><h1>This week’s ideas</h1><p>For Instagram${so ? ` · ${so}` : ''}</p></div></header><div class="seg">${Object.entries(SIDE).map(([k, t]) => `<button data-side="${k}" aria-pressed="${k === side}">${t}</button>`).join('')}</div>
      ${!ready ? (Kit.why() ? `<p class="soft">${esc(Kit.why())}</p><button class="big alt" id="retry">Try again</button>` : '<div class="spin"></div><p class="soft mid">Looking through the photos you both love</p>') : l.length ? `${l.map(card).join('')}<p class="soft">From photos you both love that haven’t been posted there. Tap one to change it.</p>` : `<div class="clear">${icon(all.length ? 'check' : 'star')}<div><b>${all.length ? 'All set for this week' : 'No ideas yet'}</b><small>${App.saves() ? (all.length ? 'New ones come on Monday.' : 'They’re made from photos you both give 4 stars or more. Rate a few more and they show up here.') : 'Saving is off on this phone, so they can’t be made here.'}</small></div></div>`}</div>`;
    $('#back').onclick = UI.back; if ($('#retry')) $('#retry').onclick = () => { ready = false; Kit.reset(); paint(); go(); };
    document.querySelectorAll('.ideas [data-side]').forEach(b => { b.onclick = () => { flush(); side = b.dataset.side; Drive.store.set('bh.side', side); ready = false; paint(); go(); }; });
    document.querySelectorAll('.idea').forEach(el => {
      const id = el.dataset.i, t = $('textarea', el); t.oninput = () => { typed.set(id, t.value); }; t.onchange = flush; el.querySelectorAll('[data-j]').forEach(b => { Posts.small(b.dataset.r, $('.cover', b)); b.onclick = () => photo(id, +b.dataset.j); });
      el.querySelectorAll('[data-do]').forEach(b => { b.disabled = !App.saves(); b.onclick = () => act(id, b.dataset.do, el); });
    });
    scrollTo(0, y);
  }
  // Words typed here are kept with the idea.
  const typed = new Map();
  function flush() { if (!Kit.ready()) return; for (const [id, v] of typed) { const x = get(id); if (x && (x.caption || '') !== v.trim()) Kit.act(side, R => R.Weekly.setCaption(x, v.trim())); } typed.clear(); }
  let busy = false;
  async function act(id, what, el) {
    if (busy) return; flush(); const x = get(id); if (!x) { paint(); return; }
    if (what === 'edit') { Make.edit({ ...Kit.on(side).Posts.fresh({ id: x.id, side }), to: 'post', rels: x.rels, name: x.name, caption: x.caption }, { idea: x }); return; }
    busy = true; el.classList.add('busy'); try {
      const r = await Kit.act(side, R => ({ ok: () => R.Weekly.approve(x), swap: () => R.Weekly.swap(x), skip: () => R.Weekly.skip(x) }[what]()));
      if (what === 'swap' && !r.out) toast('No other ideas right now. Rate more photos and there will be.'); else toast({ ok: `Pitched to ${App.nameOf(App.them())}`, swap: 'Here’s another one', skip: 'Skipped. This shoot rests for a while.' }[what], 'Undo', async () => { await r.undo(); App.changed(); toast('Undone'); });
    } finally { busy = false; App.changed(); }
  }
  function photo(id, j) {
    flush(); const x = get(id); if (!x) return; const r = x.rels[j], k = x.rels.length, save = rels => Kit.act(side, R => R.Weekly.setRels(x, rels)).then(paint);
    const s = UI.open(`<h2>${j ? `Photo ${j + 1} of ${k}` : 'The cover'}</h2>${j ? '<button class="big alt" id="cov">Make it the cover</button>' : ''}<button class="big alt" id="oth">Use another photo</button><button class="big alt" id="near">Look closer</button>${k > 1 ? '<button class="big alt" id="outp">Take it out</button>' : ''}`), on = (q, fn) => { if ($(q, s)) $(q, s).onclick = () => { UI.shut(); fn(); }; };
    if (!App.saves()) ['#cov', '#oth', '#outp'].forEach(q => { if ($(q, s)) $(q, s).disabled = true; });
    on('#cov', () => save([r, ...x.rels.filter(q => q !== r)])); on('#outp', () => save(x.rels.filter(q => q !== r))); on('#near', () => { const p = Rate.photo(r); if (p) Rate.picture(p).then(u => UI.view(u, ''), e => toast(e.message)); });
    on('#oth', () => Find.pick({ rels: [r], have: x.rels, max: 1, side, word: 'Use this one', done: ([q]) => { if (q) save(x.rels.map(y => (y === r ? q : y))); } }));
  }
  const again = () => { if (ready && UI.top() && UI.top().name === 'ideas' && !UI.typing() && (document.activeElement || {}).tagName !== 'TEXTAREA') paint(); };
  window.Ideas = { open, again, reset: () => { ready = false; typed.clear(); } };
})();
