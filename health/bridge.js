// Between this page and the app (../health.js), which can only talk by message: the page lives in a frame of its own.
// Coming in: the numbers and who's clicking. Going out: what was clicked, to be saved. Load it before runtime.js.
(function () {
  const app = window.parent, waiting = new Map();
  let n = 0;
  const say = m => app.postMessage({ hub: 1, ...m }, '*');
  const typing = () => { const a = document.activeElement; return a && /^(INPUT|TEXTAREA)$/.test(a.tagName) ? a : null; };

  window.hubSave = ({ op, list, id, value }) => new Promise((yes, no) => { waiting.set(++n, { yes, no }); say({ say: 'save', n, op, list, id, value }); });

  window.addEventListener('message', e => {
    const m = e.data;
    if (e.source !== app || !m || m.hub !== 1) return;
    // Numbers read before a click that's still being saved would take the click off the screen: ask again.
    if (m.say === 'data' && waiting.size) say({ say: 'again' });
    else if (m.say === 'data') {
      window.hubRater = m.who;
      window.hubReload(m.data);
      requestAnimationFrame(() => requestAnimationFrame(() => say({ say: 'drawn' })));
    }
    if (m.say === 'saved') { const w = waiting.get(m.n); waiting.delete(m.n); if (w) m.ok ? w.yes() : w.no(new Error('not saved')); }
    if (m.say === 'edit' && typing()) { if (m.what === 'select-all') typing().select(); else document.execCommand(m.what); }
  });

  // What the app does with a click or a key anywhere in its window, it should do here too.
  document.addEventListener('pointerdown', () => say({ say: 'down' }), true);
  document.addEventListener('keydown', e => { if ((e.key === 'Escape' || e.key === '?') && !typing()) say({ say: 'key', key: e.key }); });
  // Files dragged over the page are for the app: it steps aside so they can be dropped on the window.
  document.addEventListener('dragenter', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) say({ say: 'files' }); });
  for (const k of ['dragover', 'drop']) document.addEventListener(k, e => e.preventDefault());
  document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false }); // no page zoom
  document.addEventListener('DOMContentLoaded', () => say({ say: 'ready' }));
})();
