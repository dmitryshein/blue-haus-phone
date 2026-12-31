// Which side of the business you're on, BH Photography or BH Headshots: one choice for the whole app, like at
// the top of the Mac app's menu. The colors change with it, the same ones as on the Mac (style.css).
(() => {
  const { esc, icon } = UI, NAME = { weddings: 'Photography', headshots: 'Headshots' }, IC = { weddings: 'camera', headshots: 'face' }, KEY = 'bh.side', root = document.documentElement;
  let at = NAME[Drive.store.get(KEY)] ? Drive.store.get(KEY) : 'weddings';
  const now = () => at, other = () => (at === 'weddings' ? 'headshots' : 'weddings'), name = (k = at) => `BH ${NAME[k]}`;
  function paint() { root.dataset.side = at; const c = getComputedStyle(root).getPropertyValue('--band').trim(); if (c) document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = c; }); }
  function set(k) { if (!NAME[k] || k === at) return false; at = k; Drive.store.set(KEY, k); paint(); if (window.Rate) Rate.turned(); return true; }
  // The switch. count: { weddings, headshots } to show next to the names, dot: how much waits on the other side.
  const html = ({ count, dot } = {}) => `<div class="seg sides" role="group" aria-label="Which side of the business">${Object.keys(NAME).map(k => `<button data-side="${k}" aria-pressed="${k === at}">${icon(IC[k])}<span>BH ${NAME[k]}${count ? `<small>${count[k].toLocaleString('en-US')}</small>` : ''}</span>${dot && k !== at ? `<i aria-label="${dot} waiting for you">${dot}</i>` : ''}</button>`).join('')}</div>`;
  const wire = (el, fn) => { el.querySelectorAll('.sides [data-side]').forEach(b => { b.onclick = () => { if (set(b.dataset.side)) fn(at); }; }); };
  // On screens where it can't be switched, because what's open belongs to one side.
  const tag = (k = at) => `<p class="side">${icon(IC[k])}${esc(name(k))}</p>`;
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint); paint();
  window.Side = { now, other, name, set, html, wire, tag, reset: () => { set('weddings'); Drive.store.set(KEY, null); } };
})();
