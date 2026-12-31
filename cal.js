// The calendar: a month of planned posts, and what went out already (faded, from the Used list). Tap a day
// to see it, move a post by tapping its new day. Moving one needs no new yes, like on the Mac (calendar.js).
(() => {
  const { $, esc, n, icon, toast } = UI, SIDE = { weddings: 'Photography', headshots: 'Headshots' };
  let side = 'weddings', month = '', on = '', moving = null, known = false;
  const first = () => { const [y, m] = month.split('-').map(Number); return new Date(y, m - 1, 1, 12); }, long = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const placeOf = w => (/pinterest/i.test(w) ? 'pinterest' : /google/i.test(w) ? 'google' : /instagram/i.test(w) ? 'instagram' : '');

  // ---------- what goes where ----------
  const live = () => Posts.list().filter(x => Posts.side(x) === side && Posts.state(x) !== 'aside');
  let memo = null;
  function done() {
    const t = Lists.obj(Drive.has('used') ? Drive.value('used') : {}).t || '', ok = Rate.ready(); if (memo && memo.t === t && memo.side === side && memo.ok === ok) return memo.by;
    const by = new Map(), posts = new Map();
    for (const r of Lists.csv(t).slice(1)) { const [date, where, piece, files] = r; if (!placeOf(where || '') || !/^\d{4}-\d\d-\d\d$/.test(date)) continue; const k = [date, where, piece].join('|'); if (!posts.has(k)) posts.set(k, { date, where, piece, rels: [] }); posts.get(k).rels.push(...(files || '').split(' | ').filter(Boolean)); }
    for (const x of posts.values()) { const p = x.rels.map(Rate.photo).find(Boolean); if ((p ? p.s.side : 'weddings') !== side) continue; if (!by.has(x.date)) by.set(x.date, []); by.get(x.date).push(x); }
    memo = { t, side, ok, by }; return by;
  }

  // ---------- the screen ----------
  function open(id) {
    const s = Drive.store.get('bh.side'); if (SIDE[s]) side = s; month = UI.today().slice(0, 7); on = UI.today(); moving = null;
    if (id) { const x = Posts.list().find(y => y.id === id); if (x) { side = Posts.side(x); if (x.date) { month = x.date.slice(0, 7); on = x.date; } } }
    UI.go({ name: 'cal', show: paint, hide: () => { moving = null; } });
    Promise.all([Posts.load(), Drive.load('used').catch(() => {})]).then(() => { known = true; again(); });
  }
  function paint() {
    const F = first(), start = new Date(F); start.setDate(1 - F.getDay()); const today = UI.today(), m = F.getMonth(), all = live(), was = done(), days = [], by = new Map(); all.forEach(x => { if (x.date) by.set(x.date, [...(by.get(x.date) || []), x]); });
    for (const d = new Date(start); days.length % 7 || !days.length || d.getMonth() === m; d.setDate(d.getDate() + 1)) days.push([Lists.ymd(d), d.getDate(), d.getMonth() === m]);
    const cell = ([k, no, here]) => { const l = by.get(k) || [], w = was.get(k) || [], x = l[0] || w[0], c = l.length + w.length; return `<button class="${here ? '' : 'out'} ${k === today ? 'now' : ''} ${l.length ? '' : w.length ? 'gone' : ''} ${k === on && !moving ? 'on' : ''}" data-d="${k}" aria-label="${esc(long(k))}${c ? `, ${n(c, 'post')}` : ''}"><b>${no}</b>${x ? `<span class="cover" data-r="${esc(x.rels.find(Rate.photo) || '')}"></span>` : ''}${l.length ? `<span class="dots">${l.slice(0, 3).map(y => `<i class="${Posts.state(y)}"></i>`).join('')}</span>` : ''}</button>`; };
    const none = all.filter(x => !x.date), late = all.filter(x => x.date && x.date < today).length, mover = x => (App.saves() ? `<button class="pill" data-move="${esc(x.id)}">${x.date ? 'Move' : 'Give it a day'}</button>` : ''), item = x => `<div class="item">${Posts.row(x, '', Posts.line({ ...x, date: null }) + (x.date && x.time ? ` · ${esc(Posts.clock(x.time))}` : ''))}${mover(x)}</div>`;
    const past = (was.get(on) || []).map(x => `<div class="row was"><span class="cover" data-r="${esc(x.rels.find(Rate.photo) || '')}"></span><span class="grow"><b>${esc(x.piece || 'A post')}</b><small>Posted on ${esc(x.where)}</small></span></div>`).join(''), here = by.get(on) || [];
    $('#app').innerHTML = `<div class="page cal"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><h1 class="grow">Calendar</h1></header>
      ${moving ? `<div class="note new" id="mv">${icon('calendar')}<span class="grow">Tap the new day for “${esc(moving.name || 'this post')}”</span><button class="pill" id="stop">Cancel</button></div>` : `<div class="seg">${Object.entries(SIDE).map(([k, l]) => `<button data-side="${k}" aria-pressed="${k === side}">${l}</button>`).join('')}</div>`}
      <div class="mon"><button class="round flip" data-go="-1" aria-label="Earlier">${icon('back')}</button><h2>${F.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2><button class="round" data-go="1" aria-label="Later">${icon('right')}</button></div>
      <div class="month"><div class="wk" aria-hidden="true">${'SMTWTFS'.split('').map(w => `<small>${w}</small>`).join('')}</div><div class="grid">${days.map(cell).join('')}</div></div>
      ${Posts.why() ? `<p class="soft">${esc(Posts.why())}</p>` : ''}${moving ? `${moving.date ? '<button class="big alt" id="noday">Take its day away</button>' : ''}` : `<section><h2>${esc(long(on))}</h2>${here.map(item).join('')}${past}${here.length || past ? '' : `<p class="soft">Nothing on this day.</p>`}${App.saves() && on >= today ? `<button class="big alt" id="newp">${icon('plus')} New post for this day</button>` : ''}</section>
      ${late ? `<p class="soft">${late === 1 ? 'One post’s day has' : `${late} posts’ days have`} passed. Mark ${late === 1 ? 'it' : 'them'} as posted, or move ${late === 1 ? 'it' : 'them'}.</p>` : ''}${none.length ? `<section><h2>No day yet</h2>${none.map(item).join('')}</section>` : ''}`}</div>`;
    const el = $('.cal'); $('#back').onclick = () => { if (moving) { moving = null; paint(); } else UI.back(); }; if ($('#stop')) $('#stop').onclick = () => { moving = null; paint(); };
    el.querySelectorAll('[data-side]').forEach(b => { b.onclick = () => { side = b.dataset.side; Drive.store.set('bh.side', side); paint(); }; }); el.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { const d = first(); d.setMonth(d.getMonth() + +b.dataset.go); month = Lists.ymd(d).slice(0, 7); same(); }; });
    el.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { if (moving) { const x = moving; moving = null; on = b.dataset.d; month = on.slice(0, 7); set(x, on); } else { on = b.dataset.d; if (on.slice(0, 7) !== month) month = on.slice(0, 7); same(); } }; });
    el.querySelectorAll('[data-move]').forEach(b => { b.onclick = () => { moving = Posts.list().find(x => x.id === b.dataset.move) || null; paint(); scrollTo(0, 0); }; }); if ($('#noday')) $('#noday').onclick = () => { const x = moving; moving = null; set(x, null); }; if ($('#newp')) $('#newp').onclick = () => Make.start({ date: on });
    Posts.wire(el); if (Rate.ready()) el.querySelectorAll('.cover[data-r]').forEach(c => { if (c.dataset.r) Posts.small(c.dataset.r, c); });
  }
  const same = () => { const y = scrollY; paint(); scrollTo(0, y); };

  // ---------- another day ----------
  function set(x, date, time = x.time) {
    const x0 = Posts.list().find(y => y.id === x.id); if (!x0) { App.changed(); toast('That post isn’t in the list anymore. It may be posted already.'); return; }
    const was = { date: x0.date || null, time: x0.time || null }, next = { date: date || null, time: (date && time) || null }; if (was.date === next.date && was.time === next.time) { App.changed(); return; }
    const put = v => { const y = Posts.list().find(z => z.id === x.id); if (y) Drive.change('plan', { op: 'post', was: JSON.parse(JSON.stringify(y)), v: JSON.parse(JSON.stringify({ ...y, ...v })) }, 300); };
    put(next); App.changed(); toast(date ? `${next.date === was.date ? 'Now' : 'Moved to'} ${UI.day(date)}${next.time ? ` at ${Posts.clock(next.time)}` : ''}` : 'No day anymore', 'Undo', () => { put(was); App.changed(); toast('Undone'); });
  }
  // The day and time of one post, from its own page.
  function ask(x) {
    const s = UI.open(`<h2>When should it go out?</h2><div class="pair"><label class="field"><span>Day</span><input type="date" id="d" value="${esc(x.date || '')}"></label><label class="field"><span>Time (optional)</span><input type="time" id="t" value="${esc(x.time || '')}"></label></div><button class="big" id="set">Save</button>${x.date ? '<button class="big alt" id="none">Take its day away</button>' : ''}<button class="link" id="see">See the calendar</button>`), d = $('#d', s), b = $('#set', s);
    const ok = () => { b.disabled = !/^\d{4}-\d\d-\d\d$/.test(d.value); }; d.oninput = d.onchange = ok; ok(); b.onclick = () => { const [a, c] = [d.value, $('#t', s).value]; UI.shut(); set(x, a, c || null); }; if ($('#none', s)) $('#none', s).onclick = () => { UI.shut(); set(x, null); }; $('#see', s).onclick = () => { UI.shut(); open(x.id); };
  }
  function again() { if (UI.top() && UI.top().name === 'cal' && !UI.typing()) same(); }
  window.Cal = { open, ask, set, again, done, known: () => known, reset: () => { memo = null; moving = null; known = false; } };
})();
