// Made for the hub by the chat that built it, unchanged since. The app's side of it is bridge.js.
// Stands in for the parts of Claude's page runtime that the hub used: `dash` (data, calculations, drawing) and
// `claude.use('db')` (saving). Load it before score.js, garden.js and page.js.
//
// The data comes from window.HUB_DATA: { areas, metrics, readings, listings, listing_updates, actions_done },
// each one an object of id -> record. Every change is made here at once, then handed to
// window.hubSave({ op: 'set' | 'merge' | 'delete', list, id, value }), which should return a promise that fails if
// the change can't be kept. Making the same change twice gives the same result. When the file changes somewhere
// else, call hubReload(data) and everything redraws.
(function () {
  const LISTS = { areas: 'areas', metrics: 'metrics', readings: 'readings', listings: 'listings', listingUpdates: 'listing_updates', actionsDone: 'actions_done' };
  let data = null, params = { period: 'all' }, version = 0;
  const calcs = {}, cache = {}, draws = {}, watchers = [];

  function read(id) {
    const c = cache[id];
    if (c && c.version === version) return c.value;
    let value;
    if (LISTS[id]) value = data ? { status: 'ok', data: Object.entries(data[LISTS[id]] || {}).map(([k, v]) => ({ id: k, ...v })) } : { status: 'loading', data: [] };
    else if (calcs[id]) {
      const inputs = calcs[id].inputs.map(read), bad = inputs.find((x) => x.status !== 'ok');
      if (bad) value = { status: bad.status, data: null };
      else try { value = { status: 'ok', data: calcs[id].fn(...inputs.map((x) => x.data)) }; }
      catch (e) { console.error('hub: ' + id, e); value = { status: 'error', data: null, message: String(e) }; }
    } else value = { status: 'missing', data: null };
    cache[id] = { version, value };
    return value;
  }

  // A drawing is skipped while anything around it is hidden, and made when that opens.
  const hidden = (el) => !!el.closest('[hidden]');
  function drawOne(name) {
    if (!draws[name]) return;
    document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
      if (hidden(el)) { el.hubWaiting = true; return; }
      el.hubWaiting = false;
      try { draws[name](el); } catch (e) { console.error('hub: drawing ' + name, e); }
    });
  }
  let queued = false;
  function all() {
    queued = false;
    Object.keys(draws).forEach(drawOne);
    watchers.forEach((fn) => { try { fn(); } catch (e) { console.error('hub', e); } });
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(all); } };
  const changed = () => { version++; later(); };

  window.dash = {
    colors: ['var(--hub-series)'],
    data: read,
    calc(id, def) { calcs[id] = def; },
    draw(name, fn) { if (fn) { draws[name] = fn; later(); } else drawOne(name); }, // a new drawing waits for the script that made it to finish
    onData(fn) { watchers.push(fn); fn(); },
    params: () => ({ ...params }),
    setParams(p) { params = { ...params, ...p }; changed(); },
    setLink(id) { try { history.replaceState(null, '', '#' + id); } catch (e) {} },
  };

  const parts = (path) => { const p = path.split('/'); return { list: p[2], id: p.slice(3).join('/') }; }; // data/hub/<list>/<id>
  async function save(op, list, id, value) {
    const was = data[list] && data[list][id];
    data[list] = { ...data[list] };
    if (op === 'delete') delete data[list][id]; else data[list][id] = op === 'merge' ? { ...was, ...value } : value;
    changed();
    try { if (window.hubSave) await window.hubSave({ op, list, id, value }); }
    catch (e) { if (was === undefined) delete data[list][id]; else data[list][id] = was; changed(); throw e; }
  }
  const doc = (path) => {
    const { list, id } = parts(path);
    return { set: (v) => save('set', list, id, v), update: (v) => save('merge', list, id, v), delete: () => save('delete', list, id) };
  };
  const collection = (path) => ({ add: (v) => save('set', parts(path + '/x').list, 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), v) });
  window.claude = { use: async () => ({ doc, collection }) };

  window.hubReload = (next) => { data = next; changed(); };
  if (window.HUB_DATA) data = window.HUB_DATA;

  document.addEventListener('DOMContentLoaded', () => {
    const hub = document.querySelector('.hub');
    new MutationObserver(() => document.querySelectorAll('[data-draw]').forEach((el) => { if (el.hubWaiting && !hidden(el)) drawOne(el.getAttribute('data-draw')); }))
      .observe(hub, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    let wide = hub.clientWidth;
    new ResizeObserver(() => { if (Math.abs(hub.clientWidth - wide) > 1) { wide = hub.clientWidth; changed(); } }).observe(hub);
  });
})();
