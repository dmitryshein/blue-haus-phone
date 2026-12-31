// Best practices for each place you post: the same ones as on the Mac (tips.js is made from it), to look at
// while writing. “What works for us” is the note you both share.
(() => {
  const { $, esc, icon, toast } = UI, NAME = { instagram: 'Instagram', pinterest: 'Pinterest', google: 'Google' }, long = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); let at = 'instagram', open1 = new Set();
  const us = () => App.people().map(p => p.id).sort(w => (w === App.me() ? -1 : 1)).map(App.nameOf).join(' and '), ours = () => Lists.obj(Lists.obj(Drive.value('plan')).tips);
  function open(place) { if (NAME[place]) at = place; open1 = new Set(); UI.go({ name: 'guide', show: paint, hide: note }); if (!Posts.known()) Posts.load().then(again); }
  function paint() {
    const g = TIPS.all[at], old = (Date.now() - new Date(g.checked + 'T12:00:00')) / 864e5 > TIPS.old, c = Side.now() === 'headshots' ? null : g.caps, part = (h, l) => (l.length ? `<section><h2>${h}</h2><ul class="tips">${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''), more = (id, h, inner) => `<details class="more1" data-m="${id}" ${open1.has(id) ? 'open' : ''}><summary>${h}${icon('down')}</summary>${inner}</details>`, pairs = l => `<ul class="tips">${l.map(([h, t]) => `<li><b>${esc(h)}</b> ${esc(t)}</li>`).join('')}</ul>`;
    const from = [...g.sources, ...(c ? c.sources : [])];
    $('#app').innerHTML = `<div class="page gd"><div class="band keep"><header class="top"><button class="round" id="back" aria-label="Back">${icon('back')}</button><h1 class="grow">Best practices</h1></header><div class="seg three" role="group" aria-label="Which place">${Object.entries(NAME).map(([k, l]) => `<button data-at="${k}" aria-pressed="${k === at}">${l}</button>`).join('')}</div></div>
      <p class="soft">Last checked ${long(g.checked)}${old ? '. That’s more than half a year ago, so some of it may have changed.' : ''}</p>
      ${part('Words', g.words)}${c ? `<section><h2>Captions for couples</h2>${more('how', 'How to write one', pairs(c.tips))}${more('start', 'Starters to copy', `<p class="soft">Fill in the [brackets] with what really happened.</p>${c.starters.map(([h, t], k) => `<article class="start"><header><b>${esc(h)}</b><button class="pill" data-copy="${k}">Copy</button></header><p>${esc(words(t))}</p></article>`).join('')}`)}${more('sure', 'How sure is this?', pairs(c.facts))}</section>` : ''}
      ${part('Photos', g.photos)}<section><h2>Sizes</h2><div class="szs">${g.sizes.map(([h, px, r, why]) => `<div><span class="bx"><i></i></span><p><b>${esc(h)}</b><small>${esc(px)}, ${esc(r)}</small><span>${esc(why)}</span></p></div>`).join('')}</div><ul class="tips">${g.limits.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
      ${part('When and how often', [...g.when, ...g.more])}<section><h2>What works for us</h2><textarea id="ours" rows="4" maxlength="4000" ${App.saves() && Posts.known() ? '' : 'disabled'} placeholder="Your own notes about ${NAME[at]}. You both see them.">${esc(ours()[at] || '')}</textarea></section>
      ${g.unsure ? `<p class="soft"><b>Not certain:</b> ${esc(g.unsure)}</p>` : ''}${more('src', 'Where this comes from', `<ul class="srcs">${from.map(([h, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(h)}</a></li>`).join('')}</ul>`)}</div>`;
    document.querySelectorAll('.bx i').forEach((i, k) => { const r = g.sizes[k][4]; Object.assign(i.style, r > 1 ? { width: '100%', height: `${100 / r}%` } : { height: '100%', width: `${100 * r}%` }); });
    $('#back').onclick = UI.back; document.querySelectorAll('[data-at]').forEach(b => { b.onclick = () => { if (b.dataset.at === at) return; note(); at = b.dataset.at; paint(); scrollTo(0, 0); }; }); document.querySelectorAll('[data-m]').forEach(d => { d.ontoggle = () => { open1[d.open ? 'add' : 'delete'](d.dataset.m); }; });
    document.querySelectorAll('[data-copy]').forEach(b => { b.onclick = async () => { try { await navigator.clipboard.writeText(words(c.starters[+b.dataset.copy][1])); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1600); } catch { toast('That didn’t work. Press and hold the words to copy them.'); } }; }); $('#ours').onchange = note;
  }
  const words = t => t.replace('{us}', us());
  // Your own notes, kept when you're done typing or go somewhere else.
  function note() {
    const e = $('#ours'); if (!e || e.disabled) return; const v = e.value.trim(), all = ours(); if (v === (all[at] || '')) return; const was = JSON.parse(JSON.stringify(all));
    Drive.change('plan', { op: 'kv', key: 'tips', was: Object.keys(was).length ? was : null, v: { ...was, [at]: v } }, 300);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && UI.top() && UI.top().name === 'guide') note(); });
  function again() { if (UI.top() && UI.top().name === 'guide' && document.activeElement !== $('#ours')) { const y = scrollY; paint(); scrollTo(0, y); } }
  window.Guide = { open, reset: () => { at = 'instagram'; } };
})();
