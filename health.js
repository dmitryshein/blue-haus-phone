// Business health, the same page as on the Mac (src/renderer/health.js), in a frame of its own. The numbers are
// read out of the archive when it opens and only kept in memory: nothing of them is in this page's code, in the
// connection check or on the phone. Clicks (a step that's done, a rating, a listing) are saved to the shared file.
(() => {
  const { $, esc, icon } = UI, NAME = 'health', V = (/\?v=\d+/.exec(document.currentScript.src) || [''])[0];
  let frame = null, ready = false, sent = '', why = '', turn = 0;
  const isOpen = () => (UI.top() || {}).name === NAME, say = m => { if (frame && frame.contentWindow) frame.contentWindow.postMessage({ hub: 1, ...m }, location.origin); };

  function open() { UI.go({ show, hide: close, name: NAME }); }
  function show() {
    if (frame) return; why = '';
    $('#app').innerHTML = `<div class="page hub"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><div class="grow"><h1>Business health</h1><p>Both sides of the business</p></div></header><div class="hubin"><div class="say"><div class="spin"></div></div></div></div>`;
    $('#back').onclick = UI.back; load();
  }
  function close() { turn++; frame = null; ready = false; sent = ''; Drive.forget(NAME); }
  function note(t) { const el = $('.hubin'); if (el && !frame) { el.innerHTML = `<div class="say">${icon('sprout')}<b>${esc(t[0])}</b><p>${esc(t[1])}</p><button class="big alt" id="more">Try again</button></div>`; $('#more').onclick = () => { el.innerHTML = '<div class="say"><div class="spin"></div></div>'; load(); }; } }
  async function load() {
    const my = ++turn;
    try { await Drive.load(NAME); why = ''; } catch (e) { why = e.message; }
    if (my !== turn || !isOpen()) return;
    if (!Drive.there(NAME)) { note(why ? ['Couldn’t open the numbers', why] : ['No numbers here yet', 'They show up once the file with the numbers is in the archive.']); return; }
    if (!frame) { frame = document.createElement('iframe'); frame.title = 'Business health'; frame.src = `health/index.html${V}`; $('.hubin').append(frame); } else give();
    if (!why) inbox(my).catch(() => {}); // nothing waits for this
  }
  function give() {
    if (!ready || !isOpen()) return;
    const data = Drive.value(NAME), who = App.nameOf(App.me()), k = JSON.stringify([who, UI.today(), data]);
    if (k !== sent) { sent = k; say({ say: 'data', data: JSON.parse(JSON.stringify(data)), who }); }
  }
  // What the weekly checks left in _System/health_inbox goes into the shared file, like the Mac does. The file
  // remembers which ones it has, so it doesn't matter who comes first.
  async function inbox(my) {
    if (!App.saves()) return;
    const dir = await Drive.child(App.dirs().sys, 'health_inbox'); if (!dir) return;
    for (const f of (await Drive.inside(dir.id)).filter(f => /^[^.].*\.json$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name))) {
      if (my !== turn) return; if (Lists.obj(Drive.value(NAME).inbox)[f.name]) continue;
      let x = null; try { x = JSON.parse(await Drive.text(f.id)); } catch { /* left for next time */ }
      if (my !== turn) return; if (x && Array.isArray(x.changes)) Drive.change(NAME, { op: 'inbox', passing: true, name: f.name, from: String(x.from || ''), changes: x.changes });
    }
    give();
  }
  addEventListener('message', e => {
    const m = e.data; if (!frame || e.source !== frame.contentWindow || e.origin !== location.origin || !m || m.hub !== 1) return;
    if (m.say === 'ready') { ready = true; sent = ''; give(); }
    if (m.say === 'again') { sent = ''; give(); }
    if (m.say === 'drawn') { frame.classList.add('in'); const s = $('.hubin .say'); if (s) s.remove(); }
    if (m.say === 'save') {
      const ok = App.saves(); if (ok) Drive.change(NAME, { op: 'health', do: m.op, part: m.list, id: m.id, value: m.value }); else UI.toast('Saving is off on this phone.');
      say({ say: 'saved', n: m.n, ok }); sent = '';
    }
  });
  window.Health = { open, again: () => { if (isOpen()) load(); }, reset: close };
})();
