// Where each shoot stands on its way into the archive, told by the folders it's in (rules.js, the Mac's
// progress.js). Only to look at: nothing here changes a folder.
(() => {
  const { $, esc, n, icon } = UI, F = 'id,name,mimeType,createdTime,modifiedTime'; let found = null, why = '', q = '', job = null;
  const born = f => Math.min(...[f.createdTime, f.modifiedTime].map(t => new Date(t).getTime()).filter(Boolean)), folders = l => l.filter(f => f.mimeType === Drive.FOLDER && !/^[._]/.test(f.name) && Lists.clientOf(f.name));
  const load = () => job || (job = reload().finally(() => { job = null; }));
  async function reload() {
    try {
      const D = App.dirs(); if (!D.done) D.done = (await Drive.child(D.edit, '_Approved') || {}).id || '';
      const [raws, done] = await Promise.all([D.raws ? Drive.inside(D.raws, F) : [], D.done ? Drive.inside(D.done, F) : [], Edits.load(), Kit.load(), Drive.load('progress').catch(() => {})]); if (!Kit.ready() || !Edits.loaded()) throw new Error(Kit.why() || Edits.why() || 'Google needs a tap to go on.');
      const said = Lists.obj(Drive.value('edits')), one = (at, place) => f => { const made = born(f), ok = Date.parse((Lists.obj(said[f.name]).approved || {}).at) || 0; return { at, folder: `${place}/${f.name}`, client: Lists.clientOf(f.name), sneak: Lists.SNEAK.test(f.name), made, last: Math.max(Date.parse(f.modifiedTime) || made, at === 'done' ? ok : 0), due: Lists.dueOf(f.name, made) }; };
      found = [...folders(raws).map(one('raws', 'RAW Exports')), ...Edits.all().map(c => ({ at: 'edit', folder: `Ona To Edit/${c.name}`, client: c.client, sneak: c.sneak, made: c.made, last: c.made, due: c.due, raws: c.of, edits: c.files.length, done: c.done })), ...folders(done).map(one('done', 'Ona To Edit/_Approved'))]; why = '';
    } catch (e) { why = e.message; }
  }
  function open() { q = ''; UI.go({ name: 'progress', show: screen, hide: () => {} }); load().then(draw); }
  function screen() {
    $('#app').innerHTML = `<div class="page prog"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><div class="grow"><h1>Shoot progress</h1><p>Both sides of the business</p></div></header><label class="ask">${icon('search')}<input id="pq" type="search" enterkeyhint="search" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60" aria-label="Look up a client" placeholder="Look up a client"></label><div id="pl"></div></div>`;
    const i = $('#pq'); i.value = q; i.oninput = () => { q = i.value; draw(); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; $('#back').onclick = UI.back; draw();
  }
  const low = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), fits = t => low(q).split(/[\s&,]+/).filter(Boolean).every(w => low(t).includes(w));
  function draw() {
    const el = $('#pl'); if (!el || UI.top().name !== 'progress') return;
    if (!found || !Kit.ready()) { el.innerHTML = why ? `<p class="soft">${esc(why)}</p><button class="big alt" id="retry">Try again</button>` : '<div class="spin"></div><p class="soft mid">Looking at the folders</p>'; if (why) $('#retry').onclick = () => { why = ''; draw(); load().then(draw); }; return; }
    Kit.sync(); const R = Kit.on('weddings'), S = Kit.S(), jobs = R.Progress.stagesOf(found).filter(j => !j.off), D = Find.data(), coverOf = s => (s && s.folder && D.at.get(s.folder) >= 0 ? (D.photos.filter(p => D.shoots[p.s] === s).sort((a, b) => (b.hero ? 1 : 0) - (a.hero ? 1 : 0))[0] || {}).rel : '') || '';
    const show = q.trim() ? jobs.filter(j => fits(j.client) || j.folders.some(f => fits(f.split('/').pop()))) : jobs, rows = [];
    const row = (o, title, line, late, more = '') => { rows.push(o); const k = rows.length - 1, inner = `${o.rel ? `<span class="cover" data-r="${esc(o.rel)}"></span>` : ''}<span class="grow"><b>${esc(title)}${more}</b><small>${line}</small></span>`; return o.go ? `<button class="row" data-k="${k}">${inner}${icon('right')}</button>` : `<div class="row">${inner}</div>`; };
    const job = j => { const s = S.shoots[j.si], c = j.stage === 'edit' || j.stage === 'check' ? Edits.all().find(x => `Ona To Edit/${x.name}` === j.at.folder) : null, first = s && D.at.has(s.folder) ? D.photos.find(p => D.shoots[p.s] === s) : null; return row({ rel: coverOf(s), go: c && c.files.length ? () => Edits.open(c) : j.stage === 'done' && first ? () => Find.shoot(first) : null }, j.client, `${R.Progress.line(j).map(t => (/ late$/.test(t) ? `<b class="late">${esc(t)}</b>` : esc(t))).join(' · ')}`, j.late, j.sneak ? ' <em>Sneak peeks</em>' : ''); };
    const parts = Object.entries(R.Progress.STAGES).map(([k, [title, sub]]) => { const l = show.filter(j => j.stage === k); return l.length ? `<section><h2>${title} <em>${l.length}</em></h2>${sub ? `<p class="soft">${sub}</p>` : ''}${l.map(job).join('')}</section>` : ''; }).join('');
    // Someone who's been in the archive for a while already.
    const on = new Set(jobs.filter(j => j.stage === 'done').map(j => j.si)), old = q.trim() ? S.shoots.map((s, i) => ({ s, i })).filter(x => !on.has(x.i) && (fits(x.s.client) || fits(x.s.name.split('_').pop().replace(/-/g, ' ')))).sort((a, b) => (b.s.date || '').localeCompare(a.s.date || '')).slice(0, 12) : [];
    const olds = old.map(({ s }) => { const first = D.at.has(s.folder) ? D.photos.find(p => D.shoots[p.s] === s) : null; return row({ rel: coverOf(s), go: first ? () => Find.shoot(first) : null }, s.client || s.name, esc([s.type, Find.nice(s.date), n(s.count, 'photo'), s.sneakOnly ? 'sneak peeks only so far' : ''].filter(Boolean).join(' · '))); }).join('');
    el.innerHTML = `${why ? `<p class="soft">${esc(why)}</p>` : ''}${parts}${olds ? `<section><h2>${parts ? 'Earlier, in the archive' : 'In the archive'}</h2>${olds}</section>` : ''}${parts || olds ? '' : `<p class="soft">${q.trim() ? 'Nobody by that name.' : 'No shoots on the way right now.'}</p>`}`;
    el.querySelectorAll('[data-k]').forEach(b => { b.onclick = rows[+b.dataset.k].go; }); el.querySelectorAll('.cover[data-r]').forEach(c => { if (c.dataset.r) Posts.small(c.dataset.r, c); });
  }
  window.Progress = { open, again: () => { if (found && UI.top() && UI.top().name === 'progress') load().then(draw); }, reset: () => { found = null; why = q = ''; } };
})();
