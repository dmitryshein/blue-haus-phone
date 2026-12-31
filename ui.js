// The small shared parts: icons, the sheet from below, the message with Undo, going back, and zooming a photo.
(() => {
  const $ = (s, el = document) => el.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const n = (k, w) => `${k.toLocaleString('en-US')} ${w}${k === 1 ? '' : 's'}`;
  const PATHS = { tag: 'M4 4h8l8.500 8.500-7.500 7.500L4 12zM8 8h.01', crop: 'M7 3v14h14M3 7h14v14', grid: 'M4 4h16v16H4zM9.330 4v16M14.670 4v16M4 9.330h16M4 14.670h16', book: 'M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20', camera: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 10a3.500 3.500 0 1 0 0 7a3.500 3.500 0 1 0 0-7', face: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M9 10h.01M15 10h.01M8.500 14.500a4.500 4.500 0 0 0 7 0', plus: 'M12 5v14M5 12h14', note: 'M5 4.500h14v10.500l-4.500 4.500H5zM14.500 19.500V15H19M8.500 9h7M8.500 12.500h4', idea: 'M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.6.5.9 1.100.9 1.800h5.200c0-.7.3-1.300.9-1.800A6 6 0 0 0 12 3.500', calendar: 'M4 6h16v14H4zM4 10.500h16M8.500 3.500V7M15.500 3.500V7', steps: 'M4 7h10M4 12h16M4 17h7M18 5.200v3.600M15 15.200v3.600', post: 'M4 4.500h16v15H4zM4 15.500l4.500-4.500 4 4 2.500-2.500 5 5M15.500 8.500h.01', sprout: 'M12 20.500v-9M12 13.500C12 9 9 6.500 4 6.500c0 4.500 3 7 8 7zM12 11c0-4 2.600-6.500 8-6.500 0 4.500-3 6.500-8 6.500', search: 'M10.500 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13M15.500 15.500L20 20', share: 'M12 15V4M8 7.500L12 3.500l4 4M6 11v8.500h12V11', all: 'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z', star: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.800l-5.300 2.900 1.100-5.900L3.500 9.700l5.900-.8z', back: 'M15 5l-7 7 7 7', check: 'M5 12.5l4.5 4.5L19 7.5', edit: 'M4 20l1-4L16 5l3 3L8 19z', refresh: 'M19 12a7 7 0 1 1-2-5M19 4v4h-4', undo: 'M8 5L3.5 9.500 8 14M4 9.500h10a6 6 0 0 1 0 12h-3', down: 'M6 9l6 6 6-6', right: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18' };
  const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[k]}"/></svg>`;

  // ---------- a message at the bottom, with something to press ----------
  let gone = null;
  // It sits above whatever buttons the screen has at its bottom, never on top of them.
  function lift() { const f = $('.page > .foot:not(:empty), .full > .two:not([hidden]), #btns'), r = f && f.getBoundingClientRect(); document.documentElement.style.setProperty('--lift', r && r.height && getComputedStyle(f).position === 'sticky' ? `${Math.round(r.height)}px` : r && r.height && r.top > innerHeight / 2 ? `${Math.round(innerHeight - r.top)}px` : '0px'); }
  new MutationObserver(lift).observe($('#app'), { childList: true }); addEventListener('resize', lift);
  function toast(text, label, fn, ms) {
    const t = $('#toast'); clearTimeout(gone);
    t.innerHTML = `<span>${esc(text)}</span>${label ? `<button>${esc(label)}</button>` : ''}`; t.hidden = false; lift();
    if (label) $('button', t).onclick = () => { t.hidden = true; fn(); };
    gone = setTimeout(() => { t.hidden = true; }, ms || (label ? 9000 : 4000));
  }

  // ---------- the sheet from below ----------
  const sheet = $('#sheet'); let whenShut = null;
  function open(html, shut) { sheet.innerHTML = `<div class="grab"></div>${html}`; whenShut = shut || null; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; return sheet; }
  // Tidied up at once, not when the browser gets to it: another sheet may open right after.
  const tidy = () => { if (sheet.open) return; sheet.innerHTML = ''; sheet.style.marginBottom = ''; const f = whenShut; whenShut = null; if (f) f(); };
  const shut = () => { if (sheet.open) { sheet.close(); tidy(); } };
  sheet.addEventListener('close', tidy);
  sheet.addEventListener('click', e => { if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top) shut(); });
  // The keyboard covers the bottom of the page on an iPhone, so the sheet moves up on top of it.
  if (window.visualViewport) { const fit = () => { if (!sheet.open) return; const k = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop); sheet.style.marginBottom = k > 60 ? `${k}px` : ''; }; visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
  // Asks before something that matters: gives true or false.
  const ask = (title, lines, yes, careful) => new Promise(ok => {
    let said = false;
    const s = open(`<h2>${esc(title)}</h2>${lines.map(l => `<p>${esc(l)}</p>`).join('')}<button class="big ${careful ? 'warn' : ''}" id="yes">${esc(yes)}</button><button class="big alt" id="no">Cancel</button>`, () => ok(said));
    $('#yes', s).onclick = () => { said = true; shut(); }; $('#no', s).onclick = shut;
  });

  // ---------- screens, and going back with the phone's own swipe or button ----------
  const stack = [];
  function go(screen) { const was = stack[stack.length - 1]; if (was) was.y = scrollY; stack.push(screen); if (stack.length > 1) history.pushState({ at: stack.length }, ''); screen.show(); scrollTo(0, 0); }
  // More than one at once: the ones in between are never drawn. `then` runs once it's back.
  let many = 1, after = null;
  function drop() { for (let k = many; k > 0 && stack.length > 1; k--) { const s = stack.pop(); if (s && s.hide) s.hide(); } many = 1; const f = after; after = null; const top = stack[stack.length - 1]; if (top) { top.show(true); scrollTo(0, top.y || 0); } if (f) f(); }
  const back = (k, then) => { const m = Math.min(typeof k === 'number' ? k : 1, stack.length - 1); if (m < 1) { if (then) then(); return; } many = m; after = then || null; history.go(-m); };
  addEventListener('popstate', () => {
    if (stack.length < 2) return;
    if (sheet.open || !$('#view').hidden) { shut(); closeView(); history.pushState({ at: stack.length }, ''); return; } // back closes what's on top first
    drop();
  });
  const top = () => stack[stack.length - 1];

  // ---------- a photo to zoom ----------
  // Pinch or tap twice to zoom, drag to look around. Not zoomed in: a swipe goes to the next or the one before.
  function zoom(stage, { swipe, tap, close, big } = {}) {
    const img = () => $('img', stage), P = new Map(); let s = 1, x = 0, y = 0, from = null, moved = false, last = 0, lastAt = [0, 0], single = null;
    const put = smooth => { const i = img(); if (!i) return; i.style.transition = smooth ? 'transform .22s ease-out' : 'none'; i.style.transform = s === 1 && !x && !y ? '' : `translate(${x}px,${y}px) scale(${s})`; stage.classList.toggle('zoomed', s > 1); if (s > 1.4 && big) big(); };
    const clamp = () => { const i = img(), w = Math.max(0, (i.offsetWidth * s - stage.clientWidth) / 2), h = Math.max(0, (i.offsetHeight * s - stage.clientHeight) / 2); x = Math.max(-w, Math.min(w, x)); y = Math.max(-h, Math.min(h, y)); };
    const mid = () => { const a = [...P.values()], r = stage.getBoundingClientRect(); return [a.reduce((t, p) => t + p[0], 0) / a.length - r.left - r.width / 2, a.reduce((t, p) => t + p[1], 0) / a.length - r.top - r.height / 2, a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0]; };
    const grab = () => { const [mx, my, d] = mid(); from = { mx, my, d, s, x, y, t: performance.now() }; };
    const reset = smooth => { s = 1; x = 0; y = 0; put(smooth); };
    const down = e => { if (e.button || e.target.closest('button') || !img()) return; P.set(e.pointerId, [e.clientX, e.clientY]); try { stage.setPointerCapture(e.pointerId); } catch { /* already up */ } if (P.size === 1) moved = false; else moved = true; grab(); };
    const move = e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); const [mx, my, d] = mid(), dx = mx - from.mx, dy = my - from.my;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (P.size > 1 && from.d) { s = Math.max(.8, Math.min(8, from.s * d / from.d)); const k = s / from.s; x = mx - (from.mx - from.x) * k; y = my - (from.my - from.y) * k; } else if (s > 1) { x = from.x + dx; y = from.y + dy; } else { x = swipe ? dx : 0; y = close && dy > 0 ? dy : 0; }
      put();
    };
    const up = (e, cancel) => {
      if (!P.has(e.pointerId)) return; const [mx, my] = mid(), dx = mx - from.mx, dy = my - from.my, quick = performance.now() - from.t < 260; P.delete(e.pointerId);
      if (P.size) { grab(); return; }
      if (s <= 1.02) {
        const far = Math.abs(dx) > (quick ? 34 : 90) && Math.abs(dx) > Math.abs(dy) * 1.3, w = from.s <= 1.02;
        reset(true);
        if (!cancel && w && moved && far && swipe) return swipe(dx < 0 ? 1 : -1);
        if (!cancel && w && moved && close && dy > 90 && dy > Math.abs(dx)) return close();
      } else { clamp(); put(true); }
      if (cancel || moved) return;
      const now = performance.now(), near = Math.hypot(e.clientX - lastAt[0], e.clientY - lastAt[1]) < 40;
      if (now - last < 320 && near) { clearTimeout(single); last = 0; if (s > 1) reset(true); else { s = 2.6; x = -mx * 1.6; y = -my * 1.6; clamp(); put(true); } } else { last = now; lastAt = [e.clientX, e.clientY]; if (tap) single = setTimeout(tap, 330); }
    };
    stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); stage.addEventListener('pointerup', e => up(e)); stage.addEventListener('pointercancel', e => up(e, true));
    stage.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    return { reset, zoomed: () => s > 1 };
  }
  // One photo over everything, to look closer.
  function view(src, alt) {
    const v = $('#view'); v.innerHTML = `<img alt="${esc(alt)}"><button class="round" id="viewX" aria-label="Close">${icon('x')}</button>`; $('img', v).src = src; v.hidden = false;
    const old = v.cloneNode(true); v.replaceWith(old); $('#viewX', old).onclick = closeView; zoom(old, { close: closeView, tap: closeView });
  }
  function closeView() { const v = $('#view'); v.hidden = true; v.innerHTML = ''; }

  const DAYS = 'Sun Mon Tue Wed Thu Fri Sat'.split(' '), MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const day = s => { const d = new Date(s + 'T12:00:00'), k = Math.round((d - new Date(today() + 'T12:00:00')) / 864e5); return k === 0 ? 'today' : k === 1 ? 'tomorrow' : k === -1 ? 'yesterday' : k > 1 && k < 7 ? DAYS[d.getDay()] : `${MON[d.getMonth()]} ${d.getDate()}`; };

  window.UI = { $, esc, n, icon, toast, open, shut, ask, go, back, top, depth: () => stack.length, zoom, view, viewing: () => !$('#view').hidden, day, today, typing: () => sheet.open };
})();
