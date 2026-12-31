// Post day: a post that's ready goes out from here. The phone makes the same files the Mac would (same
// size, same crop, in order), copies the words, opens the place, and marks the post as posted. Posting
// itself stays in your hands. The crop rules are the Mac's (src/renderer/composer.js, faces.js).
(() => {
  const { $, esc, n, icon, toast } = UI;
  const GO = { instagram: ['Instagram', 'https://www.instagram.com/'], pinterest: ['Pinterest', 'https://www.pinterest.com/pin-creation-tool/'], google: ['Google', 'https://business.google.com/'] };
  let made = null; // the files of the post that's open: { key, files, got, of, why }
  const did = new Map(); // post -> which steps were done, as long as the app is open

  // ---------- where the faces are, as the Macs found them ----------
  // A photo nobody cropped by hand is centered on its people. Without that list it's centered.
  let faces = null, looking = null;
  function load() {
    if (faces) return Promise.resolve(faces);
    if (!looking) looking = (async () => { const f = await Drive.child(App.dirs().sel, '_faces.json', 'id,name,modifiedTime'), v = f ? JSON.parse(await Drive.big(f)) : {}; faces = Lists.obj(v); return faces; })().finally(() => { looking = null; });
    return looking;
  }
  const know = () => Promise.race([load().catch(() => {}), new Promise(ok => { setTimeout(ok, 8000); })]);
  const sit = (x, rel, w, h) => Lists.sit(x, rel, w, h, faces && faces[rel]);

  // ---------- one photo, drawn the way it goes out ----------
  function draw(cv, x, rel, im) {
    const [W, H] = Lists.shape(x), c = cv.getContext('2d'), iw = im.naturalWidth, ih = im.naturalHeight, [l, t, w, h] = sit(x, rel, iw, ih), bg = Lists.obj(x.look).bg;
    cv.width = W; cv.height = H; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (w < .9999 || h < .9999) {
      if (bg === 'blur') {
        const s = Math.max(W / iw, H / ih) * 1.15, at = [(W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s];
        if ('filter' in c) { c.filter = `blur(${Math.round(W / 22)}px) brightness(0.85)`; c.drawImage(im, ...at); c.filter = 'none'; } else {
          // Safari on older iPhones can't blur: drawn very small and made bigger in steps looks the same.
          let a = Object.assign(document.createElement('canvas'), { width: 18, height: Math.round(18 * H / W) }), k = 18 / W; a.getContext('2d').drawImage(im, ...at.map(v => v * k));
          while (a.width < W / 2) { const b = Object.assign(document.createElement('canvas'), { width: a.width * 2, height: a.height * 2 }), y = b.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, b.width, b.height); a = b; }
          c.drawImage(a, 0, 0, W, H); c.fillStyle = 'rgb(0 0 0 / .15)'; c.fillRect(0, 0, W, H);
        }
      } else { c.fillStyle = bg === 'black' ? '#000' : bg === 'cream' ? '#f4efe6' : '#fff'; c.fillRect(0, 0, W, H); }
    }
    c.drawImage(im, l * W, t * H, w * W, h * H);
  }
  // The phone only shares files from a tap when they're there already, so they're made as soon as the post opens.
  async function make(x) {
    const key = Lists.sig(x); if (made && made.key === key && !made.why) return; const me = made = { key, files: [], got: 0, of: x.rels.length, why: '' };
    try {
      await know(); const cv = document.createElement('canvas');
      for (const [i, rel] of x.rels.entries()) {
        const p = Rate.photo(rel); if (!p) throw new Error('A photo in it can’t be used anymore.');
        const im = new Image(); im.src = await Rate.picture(p); await im.decode().catch(() => {}); if (made !== me) return; if (!im.naturalWidth) throw new Error('One of the photos can’t be opened.');
        draw(cv, x, rel, im); const b = await new Promise(ok => { cv.toBlob(ok, 'image/jpeg', .92); }); if (!b) throw new Error('This phone couldn’t make the photos.');
        me.files.push(new File([b], `blue-haus-${String(i + 1).padStart(2, '0')}.jpg`, { type: 'image/jpeg' })); me.got = i + 1; if (made !== me) return; button();
      }
      cv.width = cv.height = 0;
    } catch (e) { if (made === me) { me.why = e.message; button(); } }
  }

  // ---------- the steps on the post's screen ----------
  const steps = x => { if (!did.has(x.id)) did.set(x.id, new Set()); return did.get(x.id); };
  function copies(x) {
    const to = Lists.toOf(x), has = (k, l) => ((x[k] || '').trim() ? [[k, l]] : []), offer = /^(offer|event)$/.test(x.kind || '');
    return { post: has('caption', 'caption'), story: [...has('caption', 'words'), ...has('link', 'link')], cover: has('caption', 'words'), pin: [...has('title', 'title'), ...has('caption', 'description'), ...has('link', 'link')], google: [...(offer ? has('title', 'title') : []), ...has('caption', 'text'), ...(x.kind === 'offer' ? has('code', 'code') : []), ...has('link', 'link')] }[to] || [];
  }
  function html(x) {
    const s = steps(x), t = Lists.postTo(x), [name, url] = GO[t.place], c = copies(x), li = (k, no, inner) => `<li class="${s.has(k) ? 'did' : ''}" data-step="${k}"><span class="no">${s.has(k) ? icon('check') : no}</span>${inner}</li>`; let k = 1;
    return `<section class="out"><h2>Post it</h2><ol>${li('save', k++, '<button class="big" id="save"></button>')}${c.length ? li('copy', k++, `<div class="cps">${c.map(([f, l]) => `<button class="big alt" data-cp="${f}">Copy ${c.length > 1 ? l : 'the ' + l}</button>`).join('')}</div>`) : ''}${li('go', k++, `<a class="big alt" id="there" href="${url}" target="_blank" rel="noopener">Open ${name}</a>`)}</ol></section>`;
  }
  const tick = (x, k) => { steps(x).add(k); const li = $(`.out [data-step="${k}"]`); if (li && !li.classList.contains('did')) { li.classList.add('did'); $('.no', li).innerHTML = icon('check'); } };
  function wire(x) {
    if (!$('.out')) return; make(x); button();
    $('#save').onclick = () => (made && made.why ? (made.why = '', made = null, make(x), button()) : save(x));
    $('#there').onclick = () => tick(x, 'go');
    document.querySelectorAll('[data-cp]').forEach(b => { b.onclick = async () => { const t = x[b.dataset.cp].trim(); if (await put(t)) { tick(x, 'copy'); const was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = 'Copied'; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = was; }, 1600); } else toast('That didn’t work. Press and hold the words below to copy them.'); }; });
  }
  async function put(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
  function button() {
    const b = $('#save'); if (!b) return; const m = made, ok = m && !m.why && m.files.length === m.of; b.disabled = !ok && !(m && m.why); b.classList.toggle('alt', !!(m && m.why));
    b.textContent = !m || (!ok && !m.why) ? `Getting ${m && m.of > 1 ? `photo ${Math.min(m.got + 1, m.of)} of ${m.of}` : 'the photo'} ready` : m.why ? 'Try again' : `Save ${m.of > 1 ? `the ${m.of} photos` : 'the photo'}`;
    const w = $('#savewhy'); if (w) w.remove(); if (m && m.why) b.insertAdjacentHTML('afterend', `<p class="soft" id="savewhy">${esc(m.why)}</p>`);
  }
  let sharing = false;
  async function save(x) {
    const f = made && made.files; if (!f || f.length !== made.of || sharing) return;
    if (navigator.canShare && navigator.canShare({ files: f })) {
      sharing = true; try { await navigator.share({ files: f }); tick(x, 'save'); } catch (e) { if (e.name !== 'AbortError') toast('That didn’t work. Try once more.'); } finally { sharing = false; } return;
    }
    for (const y of f) { const a = document.createElement('a'), u = URL.createObjectURL(y); a.href = u; a.download = y.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); await new Promise(ok => { setTimeout(ok, 250); }); }
    tick(x, 'save'); toast(`Saved ${n(f.length, 'photo')} to your downloads`);
  }

  // ---------- it's up ----------
  // The same as on the Mac: its photos count as used in that place, and it leaves the list. It only leaves
  // once the first is really saved.
  function ask(x) {
    const today = UI.today(), y = new Date(); y.setDate(y.getDate() - 1); const yesterday = Lists.ymd(y);
    const s = UI.open(`<h2>When did it go up?</h2><button class="big" data-day="${today}">Today</button><button class="big alt" data-day="${yesterday}">Yesterday</button><label class="field"><span>Another day</span><input type="date" id="when" max="${today}"></label><button class="big alt" id="other" hidden></button><p class="soft">It leaves the list, and its photos count as used on ${esc(GO[Lists.postTo(x).place][0])}.</p>`), w = $('#when', s), o = $('#other', s);
    s.querySelectorAll('[data-day]').forEach(b => { b.onclick = () => { UI.shut(); posted(x, b.dataset.day); }; });
    const ok = () => /^20\d\d-\d\d-\d\d$/.test(w.value) && w.value <= today;
    w.oninput = w.onchange = () => { o.hidden = !ok(); if (ok()) o.textContent = `It went up on ${new Date(w.value + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`; };
    o.onclick = () => { if (!ok()) return; const d = w.value; UI.shut(); posted(x, d); };
  }
  let busy = false;
  async function posted(x, day) {
    if (busy) return; busy = true;
    await Promise.race([Promise.all([Posts.load(), Drive.load('used').catch(() => {})]), new Promise(ok => { setTimeout(ok, 6000); })]); busy = false; if (!App.me()) return;
    const now = Posts.list().find(y => y.id === x.id);
    if (!now) { Posts.again(); return; }
    if (Lists.sig(now) !== Lists.sig(x) || Posts.state(now) !== 'ready') { Posts.again(); toast('It was changed while you were looking. Have another look.'); return; }
    const t = Lists.postTo(now), row = [day, t.where, now.name || t.label, now.rels.join(' | '), '', App.me()], had = `\n${Lists.obj(Drive.value('used')).t || ''}`.includes(`\n${Lists.usedLine(row)}\n`);
    const u = Drive.change('used', { op: 'used', row }, 300); Drive.change('plan', { op: 'gone', id: now.id, after: u.n }, 300); did.delete(now.id);
    if (UI.top().name === 'post') UI.back(); App.home();
    toast('Marked as posted', 'Undo', () => { Drive.change('plan', { op: 'post', v: now }, 300); if (!had) Drive.change('used', { op: 'unused', row }, 300); Posts.again(); App.home(); toast('Undone'); });
  }
  window.Out = { html, wire, ask, know, sit, faces: () => faces, reset: () => { made = faces = null; did.clear(); } };
})();
