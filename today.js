// The first screen's middle: what's waiting for you, and what goes out this week. It only gathers what the
// other parts know already, with the same rules as Today on the Mac (src/renderer/today.js).
(() => {
  const { $, esc, n, icon } = UI, NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'], word = k => NUM[k] || String(k);
  let up = new Set(), last = {};
  const plus = k => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  function forYou() {
    const out = [], P = App.nameOf(App.them()), today = UI.today(), posts = Posts.list().filter(x => Posts.side(x) === Side.now()), there = Posts.mineOn(Side.other()), of = x => Posts.state(x); up = new Set();
    // Pitches first: someone is waiting.
    const mine = posts.filter(x => of(x) === 'mine');
    mine.slice(0, 3).forEach(x => { const l = Lists.lastNote(x); out.push(Posts.row(x, `${P} pitched “${x.name || 'a post'}”`, esc([Posts.label(x), x.date ? `planned for ${UI.day(x.date)}` : '', l ? `“${l.note}”` : ''].filter(Boolean).join(' · ')))); });
    if (mine.length > 3) out.push(`<button class="big alt" data-all>${mine.length - 3} more from ${esc(P)}</button>`);
    if (there) out.push(`<button class="row said other" data-turn>${icon(Side.other() === 'headshots' ? 'face' : 'camera')}<span class="grow"><b>${n(there, 'post')} waiting for you in ${Side.name(Side.other())}</b><small>Pitched by ${esc(P)}. Tap to switch.</small></span>${icon('right')}</button>`);
    // What should go out today, or should have.
    posts.filter(x => x.date && x.date <= plus(1) && !/^(aside|mine)$/.test(of(x)) && (x.date <= today || of(x) !== 'ready')).slice(0, 4).forEach(x => {
      const st = of(x), late = x.date < today; out.push(Posts.row(x, st === 'ready' ? `Post “${x.name || 'a post'}”` : `“${x.name || 'A post'}” isn’t ready yet`, esc([late ? `Was planned for ${UI.day(x.date)}` : Posts.when(x), Posts.label(x), st === 'theirs' ? `waiting for ${P}` : st === 'draft' ? 'still a draft' : ''].filter(Boolean).join(' · ')), late));
    });
    // Whoever edits sees what was sent back and what's due; whoever approves, what's done.
    const jobs = Edits.jobs(), take = (l, title, line) => l.slice(0, 3).forEach(j => { up.add(j.c.id); out.push(Edits.row(j, title(j), line(j))); }), editor = !App.owner();
    if (editor || !Edits.may()) take(jobs.filter(j => j.s.t.fix), j => `${n(j.s.t.fix, 'photo')} to change: ${esc(j.c.client)}`, () => 'With a note on each');
    if (editor) take(jobs.filter(j => !j.s.t.fix && !j.s.ready && j.c.due && j.c.due <= plus(3)), j => `Edit ${esc(j.c.client)}`, j => j.s.line);
    if (Edits.may()) jobs.filter(j => j.s.ready).forEach(j => { up.add(j.c.id); out.push(Edits.row(j, `${esc(j.c.client)}: ready to check`)); });
    return out;
  }
  function week() {
    const today = UI.today(), l = Posts.list().filter(x => Posts.side(x) === Side.now() && x.date && x.date >= today && x.date <= plus(6) && Posts.state(x) !== 'aside');
    const days = Array.from({ length: 7 }, (_, i) => { const k = plus(i), d = new Date(k + 'T12:00:00'), here = l.filter(x => x.date === k); return `<div class="${i ? '' : 'now'}"><small>${d.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${d.getDate()}</b><span>${here.slice(0, 3).map(x => `<i class="${Posts.state(x)}"></i>`).join('')}</span></div>`; }).join('');
    return { k: l.length, html: `<div class="head"><h2>This week’s posts</h2><button data-all>All posts</button></div><div class="days" aria-hidden="true">${days}</div>${l.slice(0, 6).map(x => Posts.row(x, '', Posts.line(x))).join('') || '<p class="soft">Nothing has a day this week.</p>'}${l.length > 6 ? `<p class="soft">and ${l.length - 6} more</p>` : ''}` };
  }
  // Drawn again only when it says something else, so pictures don't blink.
  function put(id, html, wire) { const el = $(id); if (!el || (last[id] === html && el.firstChild)) return; last[id] = html; el.innerHTML = html; if (wire) wire(el); }
  const wire = el => { Edits.wire(el); Posts.wire(el); el.querySelectorAll('[data-all]').forEach(b => { b.onclick = Posts.page; }); el.querySelectorAll('[data-turn]').forEach(b => { b.onclick = () => { Side.set(Side.other()); App.home(); }; }); };
  function draw() {
    const you = forYou(), more = Posts.mineOn(Side.now()), k = you.length + Math.max(0, more - 4), done = Edits.said(), ready = Edits.loaded() && Posts.known(), stuck = (!Edits.loaded() && Edits.why()) || (!Posts.known() && Posts.why()), w = Posts.known() ? week() : { k: 0, html: Posts.why() ? `<div class="head"><h2>This week’s posts</h2></div><p class="soft">${esc(Posts.why())}</p>` : '' };
    const dot = Posts.known() ? Posts.mineOn(Side.other()) : 0, top = $('#hside'); if (top) { top.innerHTML = Side.html({ dot }); Side.wire(top, () => { App.home(); }); }
    const pics = Rate.ready() ? '<!--p-->' : ''; // the rows get their pictures once it's known which photos may be shown
    put('#hyou', `<h2>Waiting for you</h2>${pics}${done}${you.join('')}${ready ? (you.length ? '' : `<div class="clear">${icon('check')}<div><b>You’re all caught up</b><small>Pitches from ${esc(App.nameOf(App.them()))}, posts that are due and finished edits show up here.</small></div></div>`) : stuck ? '' : '<div class="row ghost"></div>'}`, wire);
    put('#hweek', w.html && w.html + pics, wire);
    put('#hsum', ready ? esc([k ? `${word(k)} ${k === 1 ? 'thing is' : 'things are'} waiting for you.` : '', w.k ? `${word(w.k)} ${w.k === 1 ? 'post is' : 'posts are'} planned this week.` : ''].filter(Boolean).join(' ')) : '');
  }
  window.Today = { draw, shown: () => up };
})();
