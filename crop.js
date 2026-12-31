// Moving a photo in its frame by hand, for a post that's being made: drag, pinch, or show it whole. The crop is
// kept the way the Mac keeps it (src/renderer/composer.js: zoom and the middle that's shown), so it looks the same there.
(() => {
  const { $, esc, icon } = UI, r3 = v => Math.round(v * 1000) / 1000, BG = [['white', 'White'], ['cream', 'Cream'], ['black', 'Black'], ['blur', 'Blurred']];
  let C = null; // { x: the post, i: which photo, f: fit, zoom, cx, cy, im: its picture, on: told about every change }

  // post: gives the post as it is right then, since saving it in between makes it a new one.
  function open(post, i, on) { const me = { get x() { return post(); }, i, on }; UI.go({ name: 'crop', show: () => { C = me; screen(); }, hide: () => { if (C === me) C = null; } }); }
  function screen() {
    const k = C.x.rels.length;
    $('#app').innerHTML = `<div class="full crop"><header class="top"><button class="round" id="back" aria-label="Back to the post">${icon('back')}</button><div class="grow"><h1>Move the photo</h1><p id="cn"></p></div>${k > 1 ? `<button class="round" id="cprev" aria-label="The photo before">${icon('back')}</button><button class="round" id="cnext" aria-label="The next photo">${icon('right')}</button>` : ''}</header>
      <div class="stage" id="cs"><div class="spin"></div></div>
      <div class="cset"><div class="seg" id="cfit" role="group" aria-label="How it’s shown"><button data-fit="">Fill the frame</button><button data-fit="1">Whole photo</button></div>
      <div class="chips" id="cbg" role="group" aria-label="Color around it">${BG.map(([b, l]) => `<button data-bg="${b}">${l}</button>`).join('')}</div>
      <label id="cz"><span>Size</span><input type="range" id="zoom" step="0.01"></label>
      <div class="two"><button id="cauto">Start over</button><button class="dark" id="cdone">Done</button></div></div></div>`;
    $('#back').onclick = $('#cdone').onclick = UI.back; const go = d => { C.i = (C.i + d + k) % k; load(); }; if (k > 1) { $('#cprev').onclick = () => go(-1); $('#cnext').onclick = () => go(1); }
    $('#cfit').onclick = e => { const b = e.target.closest('button'); if (!b || !C.im || !!b.dataset.fit === C.f) return; C.f = !!b.dataset.fit; C.zoom = 1; C.cx = C.cy = .5; keep(); };
    $('#cbg').onclick = e => { const b = e.target.closest('button'); if (b) { C.x.look = { format: Lists.obj(C.x.look).format || Lists.postTo(C.x).formats[0], bg: b.dataset.bg }; keep(); } };
    $('#zoom').oninput = e => { C.zoom = +e.target.value; keep(); }; $('#cauto').onclick = () => { const l = { ...Lists.obj(C.x.crops) }; delete l[C.x.rels[C.i]]; C.x.crops = l; C.on(); auto(); paint(); };
    wire($('#cs')); load();
  }
  async function load() {
    const me = C, i = C.i, rel = C.x.rels[i], p = Rate.photo(rel), st = $('#cs'); C.im = null; $('#cn').textContent = C.x.rels.length > 1 ? `${i ? `Photo ${i + 1}` : 'Cover, 1'} of ${C.x.rels.length}` : 'Drag it, or pinch to zoom'; st.innerHTML = '<div class="spin"></div>'; paint();
    try {
      if (!p) throw new Error('This photo can’t be used anymore.'); const im = new Image(); im.alt = 'The photo in its frame'; im.draggable = false; im.src = await Rate.picture(p); await Promise.all([im.decode().catch(() => {}), Out.know()]); if (C !== me || C.i !== i || !st.isConnected) return; if (!im.naturalWidth) throw new Error('That photo can’t be opened.');
      C.im = im; auto(); const to = Lists.toOf(C.x); st.innerHTML = `<div class="cf"><div class="far"></div>${to === 'cover' ? '<i class="mid34"><small>Shown on your profile</small></i>' : Lists.obj(C.x.look).format === 'gsquare' || to !== 'google' ? '' : '<i class="midsq"><small>Always visible</small></i>'}<b class="lines"></b></div>`;
      const far = im.cloneNode(); far.alt = ''; $('.far', st).append(far); $('.cf', st).prepend(im); paint();
    } catch (e) { if (C === me && C.i === i && st.isConnected) st.innerHTML = `<p class="soft">${esc(e.message)}</p>`; }
  }
  // Where it is now: as it was moved, or else where it would sit by itself.
  function auto() {
    const rel = C.x.rels[C.i], own = Lists.obj(C.x.crops)[rel], [l, t, w, h] = Out.sit(C.x, rel, C.im.naturalWidth, C.im.naturalHeight), whole = w < .9999 || h < .9999;
    C.f = own ? !!own.fit : whole; C.zoom = (own && own.zoom) || 1; C.cx = C.f ? .5 : (.5 - l) / w; C.cy = C.f ? .5 : (.5 - t) / h;
  }
  const at = () => Lists.crop(Lists.shape(C.x), C.im.naturalWidth, C.im.naturalHeight, { fit: C.f, zoom: C.zoom, cx: C.cx, cy: C.cy });
  function keep() {
    if (!C.im) return; const [l, t, w, h] = at(); if (!C.f) { C.cx = (.5 - l) / w; C.cy = (.5 - t) / h; }
    C.x.crops = { ...Lists.obj(C.x.crops), [C.x.rels[C.i]]: C.f ? { fit: true, zoom: r3(C.zoom) } : { zoom: r3(C.zoom), cx: r3(C.cx), cy: r3(C.cy) } }; C.on(); paint();
  }
  function paint() {
    const ok = !!C.im, own = !!Lists.obj(C.x.crops)[C.x.rels[C.i]], bg = Lists.obj(C.x.look).bg || 'white', st = $('#cs'), z = $('#zoom');
    document.querySelectorAll('#cfit button').forEach(b => { b.disabled = !ok; b.setAttribute('aria-pressed', ok && !!b.dataset.fit === C.f); }); $('#cbg').classList.toggle('no', !ok || !C.f); document.querySelectorAll('#cbg button').forEach(b => { b.disabled = !ok || !C.f; b.setAttribute('aria-pressed', b.dataset.bg === bg); });
    [z.min, z.max] = C.f ? [.6, 1] : [1, 3]; z.value = ok ? C.zoom : 1; z.disabled = !ok; $('#cauto').disabled = !own; const f = $('.cf', st); if (!ok || !f) return;
    const F = Lists.shape(C.x), W = Math.min(st.clientWidth - 40, (st.clientHeight - 16) * F[0] / F[1]), [l, t, w, h] = at(); Object.assign(f.style, { width: `${W}px`, height: `${W * F[1] / F[0]}px` }); f.className = `cf ${bg}`;
    Object.assign(C.im.style, { left: `${l * 100}%`, top: `${t * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }); $('.far', f).hidden = !(C.f && bg === 'blur');
  }
  addEventListener('resize', () => { if (C && $('#cs')) paint(); });

  // ---------- fingers ----------
  function wire(st) {
    const P = new Map(); let from = null;
    const mid = () => { const a = [...P.values()], r = $('.cf', st).getBoundingClientRect(); return [(a.reduce((k, p) => k + p[0], 0) / a.length - r.left) / r.width, (a.reduce((k, p) => k + p[1], 0) / a.length - r.top) / r.height, a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0]; };
    const grab = () => { const [mx, my, d] = mid(); from = { mx, my, d, zoom: C.zoom, box: at() }; };
    st.onpointerdown = e => { if (e.button || !C.im || !$('.cf', st)) return; P.set(e.pointerId, [e.clientX, e.clientY]); try { st.setPointerCapture(e.pointerId); } catch { /* already up */ } grab(); st.classList.add('held'); };
    st.onpointermove = e => {
      if (!P.has(e.pointerId) || !C || !C.im || !from) return; P.set(e.pointerId, [e.clientX, e.clientY]); const [mx, my, d] = mid(), [l, t, w, h] = from.box; if (P.size < 2 && (C.f || Math.abs(mx - from.mx) + Math.abs(my - from.my) < .004)) return;
      if (P.size > 1 && from.d) C.zoom = Math.max(C.f ? .6 : 1, Math.min(C.f ? 1 : 3, from.zoom * d / from.d)); const k = C.zoom / from.zoom;
      // What was under your fingers stays under them.
      if (!C.f) { C.cx = (.5 - (mx - (from.mx - l) * k)) / (w * k); C.cy = (.5 - (my - (from.my - t) * k)) / (h * k); } keep();
    };
    const up = e => { if (!P.delete(e.pointerId)) return; if (P.size && C && C.im) grab(); else { from = null; st.classList.remove('held'); } }; st.onpointerup = st.onpointercancel = up;
    st.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
  window.Crop = { open, reset: () => { C = null; } };
})();
