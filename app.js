// The first screen, and who's using it: finds the archive, works out whose stars are whose from who owns
// the files, tries once that this phone can save, and shows what there is to do.
// The code holds no names: they come from the archive, after signing in.
(() => {
  const { $, esc, n, icon, toast } = UI, S = Drive.store, TRIED = 'bh.saves';
  let A = null, going = false, stage = '', fault = '', seen = 0;
  const T = { find: 0, save: 0, edits: 0, lists: 0, posts: 0 };
  const isHome = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  // ---------- signing in ----------
  function door(say) {
    const back = !!S.get('bh.account');
    $('#app').innerHTML = `<div class="door"><img src="icon-180.png" alt="" width="84" height="84"><h1>${back ? 'Welcome back' : 'Blue Haus'}</h1><p>${back ? 'Google asks for a tap every hour or so.' : 'Edits, posts and stars, from your phone.'}</p>${say ? `<p class="note fix">${esc(say)}</p>` : ''}<div class="foot"><button class="big" id="in">${back ? 'Go on' : 'Sign in with Google'}</button><button class="link" id="other" ${say ? '' : 'hidden'}>Try another way</button></div></div>`;
    $('#in').onclick = () => { $('#other').hidden = false; Drive.signIn(); }; $('#other').onclick = Drive.signInOtherWay;
  }
  function busyDoor(text) { stage = text; $('#app').innerHTML = `<div class="door"><img src="icon-180.png" alt="" width="84" height="84"><div class="spin"></div><p id="stage">${esc(text)}</p></div>`; }
  function stuck(text) { $('#app').innerHTML = `<div class="door"><img src="icon-180.png" alt="" width="84" height="84"><h1>That didn’t work</h1><p>${esc(text)}${Drive.waiting() ? ` ${n(Drive.waiting(), 'change')} ${Drive.waiting() === 1 ? 'is' : 'are'} safe on this phone.` : ''}</p><div class="foot"><button class="big" id="again">Try again</button><button class="link" id="out">Use another Google account</button></div></div>`; $('#again').onclick = enter; $('#out').onclick = leave; }
  Drive.on.refused = why => { if (A) toast(why, 'Try again', () => Drive.signIn()); else door(why); };
  Drive.on.signed = () => { bar(); enter(); };
  Drive.on.ended = () => { if (A) bar(); else if (!going) door(); };
  function bar() {
    const b = $('#bar'), k = Drive.waiting(); b.hidden = !A || Drive.live(); if (b.hidden) return;
    b.innerHTML = `<span>Google needs a tap to go on.${k ? ` ${n(k, 'change')} ${k === 1 ? 'is' : 'are'} safe on this phone.` : ''}</span><button class="pill dark">Go on</button>`; $('button', b).onclick = () => Drive.signIn();
  }

  // ---------- finding the archive ----------
  async function find() {
    const me = (await (await Drive.about()).json()).user || {}, t = performance.now();
    if (A && A.account === me.permissionId) return A;
    let root = null, top = {};
    for (const f of await Drive.list(`name='${CONFIG.archive.replace(/'/g, "\\'")}' and mimeType='${Drive.FOLDER}'`, 'id,name,owners(permissionId)')) { top = Object.fromEntries((await Drive.inside(f.id)).filter(x => x.mimeType === Drive.FOLDER).map(x => [x.name, x.id])); if (top.Shoots && top._System) { root = f; break; } }
    if (!root) throw new Error('This account can’t see the archive folder. Is it shared with it?');
    if (!top._Selects || !top['Ona To Edit']) throw new Error('The archive looks different than expected.');
    const rf = await Drive.child(top._Selects, '_ratings'); if (!rf) throw new Error('Nobody has rated anything yet. Rate one photo on a Mac first.');
    const owner = f => ((f.owners || [])[0] || {}).permissionId;
    const people = (await Drive.inside(rf.id, 'id,name,owners(permissionId)')).filter(f => /^[a-z]+\.json$/.test(f.name)).map(f => ({ id: f.name.slice(0, -5), owner: owner(f) }));
    people.forEach(p => { p.name = p.id[0].toUpperCase() + p.id.slice(1); });
    const mine = people.filter(p => p.owner && p.owner === me.permissionId), who = mine.length === 1 ? mine[0].id : S.get('bh.who');
    people.forEach(p => Drive.addList('rate:' + p.id, rf.id, p.id + '.json')); Drive.addList('edits', top._Selects, '_approvals.json'); Drive.addList('plan', top._Selects, '_plan.json'); Drive.addList('used', top._Selects, '_app_used.csv'); Drive.addList('health', top._System, 'business_health.json', true); Drive.addList('progress', top._Selects, '_progress.json'); Drive.addList('names', top._Selects, '_names.json');
    Drive.hint(me.emailAddress || ''); T.find = performance.now() - t;
    return { account: me.permissionId, people, who: people.some(p => p.id === who) ? who : '', first: people.filter(p => p.owner && p.owner === owner(root)).map(p => p.id), dirs: { sys: top._System, sel: top._Selects, shoots: top.Shoots, edit: top['Ona To Edit'], raws: top['RAW Exports'] || '', done: '' }, saves: false };
  }
  const whois = () => new Promise(ok => { $('#app').innerHTML = `<div class="door"><h1>Who’s using this phone?</h1><p>Your stars are kept apart from your partner’s.</p><div class="foot">${A.people.map(p => `<button class="big alt" data-w="${p.id}">${esc(p.name)}</button>`).join('')}</div></div>`; document.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { S.set('bh.who', b.dataset.w); ok(b.dataset.w); }; }); });
  async function enter() {
    if (going) return; going = true; fault = '';
    try {
      if (A) { const now = await find(); if (now === A) { going = false; refresh(true); return; } reset(); A = null; location.replace(location.pathname); return; }
      busyDoor('Finding the archive'); A = await find();
      if (!A.who) A.who = await whois();
      if (S.get(TRIED) === A.account) A.saves = true; else await trySaving();
      Drive.flush(); going = false; $('#app').innerHTML = ''; UI.go({ show: home, name: 'home' }); refresh(true);
    } catch (e) { going = false; if (!UI.top()) { A = null; if (e.tap) door(); else stuck(e.message); } else if (!e.tap) toast(e.message); }
  }
  // Once on every phone, on a throwaway file that's taken away again.
  async function trySaving() {
    busyDoor('Checking that this phone can save');
    try { T.save = await Drive.test(A.dirs.sel); A.saves = true; S.set(TRIED, A.account); } catch (e) { if (e.tap || e.offline) throw e; A.saves = false; fault = `This phone can’t save yet: ${e.message}`; }
  }
  const reset = () => [Side, Edits, Rate, Posts, Out, Find, Health, Kit, Notes, Make, Cal, Ideas, Progress, Crop, Grid, Guide].forEach(x => x.reset());
  function leave() { Drive.signOut(); Drive.drop(); reset(); ['bh.who', TRIED].forEach(k => S.set(k, null)); location.replace(location.pathname); }

  // ---------- the first screen ----------
  const QUICK = [['newpost', 'plus', 'New post', () => Make.start()], ['ideas', 'idea', 'Ideas', () => Ideas.open()], ['cal', 'calendar', 'Calendar', () => Cal.open()], ['progress', 'steps', 'Progress', () => Progress.open()], ['health', 'sprout', 'Health', () => Health.open()]];
  // Today: the same line as on the Macs, what's waiting for you, stars, this week's posts and how the edits are going.
  function home() {
    if (UI.top().name !== 'home') return;
    $('#app').innerHTML = `<div class="page home"><div class="band keep"><div id="hside">${Side.html()}</div></div><div class="band rest"><header class="top"><div class="grow"><p>${esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}</p><h1>${esc(Greetings.of(nameOf(A.who)))}</h1></div><button class="round me" id="me" aria-label="Settings">${esc(nameOf(A.who)[0])}</button></header></div>${fault ? `<p class="note fix">${esc(fault)}</p>` : ''}<button class="ask" id="find">${icon('search')}<span>Search ${Side.name()}</span></button><nav class="quick">${QUICK.map(([id, ic, l]) => `<button id="${id}"><span>${icon(ic)}</span>${l}</button>`).join('')}</nav><p id="hsum"></p><section id="hyou"></section><section id="hrate"></section><section id="hweek"></section><section id="hedits"></section></div>`;
    Side.wire($('#hside'), () => { home(); }); $('#me').onclick = settings; $('#find').onclick = Find.open; QUICK.forEach(([id, , , fn]) => { $('#' + id).onclick = () => fn(); }); Rate.home($('#hrate')); draw();
  }
  // Only what's different is drawn again.
  function draw() { if (UI.top().name !== 'home' || !$('#hyou')) return; Today.draw(); Edits.home($('#hedits'), Today.shown()); }
  const part = (id, fn) => { if (UI.top().name === 'home' && $(id)) fn($(id)); };
  async function refresh(force) {
    if (!A || !Drive.live() || going || (!force && Date.now() - seen < 45e3)) return;
    seen = Date.now(); Edits.again(); Rate.retry(); Posts.again(); Health.again(); Progress.again(); const t = performance.now(), took = k => { if (!T[k]) T[k] = performance.now() - t; };
    await Promise.all([Edits.load().then(() => { took('edits'); draw(); }), Posts.load().then(() => { took('posts'); draw(); Posts.again(); Grid.again(); }), Rate.load().then(() => { took('lists'); part('#hrate', Rate.home); draw(); Posts.again(); Find.again(); })]);
  }
  // Something was changed here: whatever's on screen shows it.
  const changed = () => { if (UI.top().name === 'home') home(); Posts.again(); Cal.again(); Grid.again(); Ideas.again(); };
  // Back from another app, or the signal is back: what didn't work before is tried again by itself.
  const back = force => { if (document.hidden) return; if (!A && !going && $('#again')) enter(); else refresh(force); };
  document.addEventListener('visibilitychange', () => back()); addEventListener('online', () => back(true));
  let left = 0; // something was saved: what's on screen may have changed with it
  Drive.on.saving = s => { if (left && !s.left && A && UI.top()) setTimeout(() => { draw(); Posts.again(); Cal.again(); Grid.again(); }); left = s.left; const d = $('#dot') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'dot' })); d.hidden = !s.problem; d.textContent = s.problem ? `${s.problem} ${s.left ? 'Kept on this phone.' : ''}` : ''; if (A && !Drive.live()) bar(); const l = $('#saved'); if (l) l.textContent = savedText(); };

  // ---------- settings ----------
  const savedText = () => (Drive.waiting() ? `${n(Drive.waiting(), 'change')} still to save` : 'Everything is saved');
  function settings() {
    const min = Math.max(0, Math.round((Drive.until() - Date.now()) / 6e4)), s = UI.open(`<h2>${esc(nameOf(A.who))}</h2><p id="saved">${savedText()}</p><p class="soft">${Drive.live() ? `Signed in with Google for ${min > 1 ? `another ${min} minutes` : 'a moment'}. After that it asks for one tap.` : 'Google needs a tap to go on.'}</p>${isHome ? '' : '<p class="soft">Tip: in Safari, tap Share, then Add to Home Screen, to use it like an app.</p>'}<button class="big alt" id="look">Look for changes</button><button class="big alt" id="check">Copy the connection check</button><button class="link" id="out">Sign out</button>`);
    $('#look', s).onclick = () => { UI.shut(); refresh(true); };
    $('#check', s).onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(report()); b.textContent = 'Copied'; } catch { b.insertAdjacentHTML('afterend', `<pre>${esc(report())}</pre>`); } };
    $('#out', s).onclick = async () => { const k = Drive.waiting(); UI.shut(); if (k && !(await UI.ask('Sign out?', [`${n(k, 'change')} on this phone ${k === 1 ? 'isn’t' : 'aren’t'} saved yet and would be lost.`], 'Sign out anyway', true))) return; leave(); };
  }
  // No names, no addresses, no file names.
  function report() {
    const ua = navigator.userAgent, os = (/(iPhone OS|Android|Mac OS X) ([\d_.]+)/.exec(ua) || []).slice(1).join(' ').replace(/_/g, '.'), s = ms => (ms ? `${(ms / 1000).toFixed(1)} s` : 'not this time');
    return ['Blue Haus phone app', os || 'unknown phone', `Home Screen: ${isHome ? 'yes' : 'no'}`, `Saving works: ${A.saves ? 'yes' : 'NO'}${T.save ? `, ${s(T.save)}` : ''}`, `Found the archive: ${s(T.find)}`, `Edits: ${s(T.edits)}`, `Photo lists: ${s(T.lists)}`, `Posts: ${s(T.posts)}`, `Pictures of edits: ${{ plain: 'straight from Google', key: 'with the key' }[Drive.way()] || 'none yet'}`, `Waiting to save: ${Drive.waiting()}`].join('\n');
  }

  const nameOf = w => ((A && A.people.find(p => p.id === w)) || { name: w ? w[0].toUpperCase() + w.slice(1) : 'your partner' }).name;
  window.App = { changed, home, owner: () => A.first.includes(A.who), nameOf, me: () => A.who, them: () => (A.people.find(p => p.id !== A.who) || {}).id || '', people: () => A.people, dirs: () => A.dirs, saves: () => A.saves,
    // Chosen in the Mac app's Settings. Until someone chooses, it's whoever the archive belongs to.
    approvers: () => { const w = Drive.value('edits')._who; return (w && w.list) || A.first; } };

  if (window.top !== window) return; // never inside another page
  if (!CONFIG.clientId) { $('#app').textContent = 'This page isn’t connected to Google yet.'; return; }
  if (!Drive.start()) door();
})();
