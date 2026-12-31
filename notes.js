// Notes on photos, like "ask the couple first": the same ones as on the Macs (_Selects/_notes, one list
// per person). Everyone sees all of them, and only takes back their own.
(() => {
  const { $, esc, toast } = UI, name = w => 'notes:' + w; let dir = null, job = null, known = false;
  const load = () => job || (job = (async () => {
    try { if (!dir) dir = await Drive.child(App.dirs().sel, '_notes'); if (dir) { App.people().forEach(p => Drive.addList(name(p.id), dir.id, p.id + '.json')); await Promise.all(App.people().map(p => Drive.load(name(p.id)))); } known = true; } catch { /* shown the next time */ }
  })().finally(() => { job = null; }));
  const mine = rel => { const l = Lists.obj(Drive.value(name(App.me())))[rel]; return Array.isArray(l) ? l : []; };
  const of = rel => (dir ? App.people().flatMap(p => { const l = Lists.obj(Drive.value(name(p.id)))[rel]; return (Array.isArray(l) ? l : []).map(x => ({ ...x, who: p.id })); }).sort((a, b) => (a.at || '').localeCompare(b.at || '')) : []);
  const put = (rel, fn) => { const was = mine(rel), v = fn(was); Drive.change(name(App.me()), { op: 'kv', key: rel, was: was.length ? was : null, v: v.length ? v : null }, 300); };
  // The folder is made with the very first note, if no Mac has made it yet.
  async function ready() { if (!known) await load(); if (!known) throw new Error('Notes can’t be looked up right now.'); if (!dir) { dir = await Drive.child(App.dirs().sel, '_notes') || await Drive.folder(App.dirs().sel, '_notes'); await load(); } }
  function open(rel, after = () => {}) {
    const P = App.nameOf(App.them()), draw = () => {
      const l = of(rel), s = UI.open(`<h2>Notes on this photo</h2>${l.map(x => `<div class="said-by">${esc(x.text)}<small>${x.who === App.me() ? 'You' : esc(App.nameOf(x.who))}, ${esc(Kit.ago(x.at))}</small>${x.who === App.me() && App.saves() ? `<button class="link" data-off="${esc(x.id)}">Delete</button>` : ''}</div>`).join('')}${App.saves() ? `<textarea id="text" rows="3" maxlength="600" placeholder="Something ${esc(P)} should know, like “ask the couple first”"></textarea><button class="big" id="add" disabled>Add note</button>` : '<p class="soft">Saving is off on this phone.</p>'}`), t = $('#text', s), b = $('#add', s);
      if (t) t.oninput = () => { b.disabled = !t.value.trim(); };
      if (b) b.onclick = async () => {
        const text = t.value.trim(); if (!text) return; b.disabled = true; b.textContent = 'Adding';
        try { await ready(); } catch (e) { b.disabled = false; b.textContent = 'Add note'; toast(e.message); return; }
        const id = Kit.Shared.newId(); put(rel, m => [...m, { id, at: new Date().toISOString(), text }]); UI.shut(); after(); toast('Note added', 'Undo', () => { put(rel, m => m.filter(x => x.id !== id)); after(); toast('Undone'); });
      };
      s.querySelectorAll('[data-off]').forEach(x => { x.onclick = () => { const had = mine(rel).find(y => y.id === x.dataset.off); UI.shut(); if (!had) return; put(rel, m => m.filter(y => y.id !== had.id)); after(); toast('Note deleted', 'Undo', () => { put(rel, m => [...m, had]); after(); toast('Undone'); }); }; });
    };
    draw(); if (!known) load().then(() => { if (UI.typing() && $('#sheet #add') && !$('#text').value) draw(); });
  }
  // On a post: what was said about its photos.
  const lines = rels => rels.flatMap((r, i) => of(r).map(x => `<div class="said-by">${esc(x.text)}<small>${x.who === App.me() ? 'You' : esc(App.nameOf(x.who))}, about ${rels.length > 1 ? `photo ${i + 1}` : 'the photo'}</small></div>`)).join('');
  window.Notes = { load, of, open, lines, known: () => known, reset: () => { dir = null; known = false; } };
})();
