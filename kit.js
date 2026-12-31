// Puts the Mac's own rules for posts, captions, credits, ideas and progress (rules.js) to work on what the
// phone knows: the photos that may be shown, the stars, the plan and the Used list. No screen of its own.
(() => {
  const copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))), obj = v => Lists.obj(v), DNP = '_DO-NOT-POST';
  let R = null, S = null, made = [], side = 'weddings', why = '', job = null, bag = null;
  const plan = () => obj(Drive.value('plan')), posts = () => (Array.isArray(plan().posts) ? plan().posts.filter(x => x && x.id && Array.isArray(x.rels)) : []);
  const stars = (w, kind, key) => obj(obj(Drive.value('rate:' + w))[kind + 's'])[key] || 0, vote = (w, kind, key) => !!obj(obj(obj(Drive.value('rate:' + w)).dontuse)[kind + 's'])[key];
  const later = fn => { if (bag) bag.push(fn); }, nothing = () => {};

  // ---------- what the rules ask the Mac app for ----------
  const Marks = {
    me: () => App.me(), partner: () => App.them(), nameOf: w => App.nameOf(w), mine: rel => Rate.starsOf(App.me(), rel), theirs: rel => Rate.starsOf(App.them(), rel), starsOf: stars,
    voteState: (kind, key) => { if (kind === 'photo' && !Rate.photo(key)) return 'final'; const a = vote(App.me(), kind, key), b = vote(App.them(), kind, key); return a && b ? 'final' : a ? 'mine' : b ? 'theirs' : ''; },
  };
  const kv = (list, key, v) => { if (App.saves()) Drive.change(list, { op: 'kv', key, was: copy(obj(Drive.value(list))[key]), v: v == null ? null : copy(v) }, 300); };
  const Shared = {
    newId: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), planAll: () => posts().slice(), plan: () => posts().filter(x => Shared.sideOfPost(x) === side),
    sideOfPost: x => x.side || obj((Rate.photo(x.rels.find(Rate.photo)) || {}).s).side || 'weddings',
    async postPut(x) { if (!App.saves()) return; const was = posts().find(y => y.id === x.id); Drive.change('plan', { op: 'post', ...(was ? { was: copy(was) } : {}), v: copy(x) }, 300); },
    async postGone(id) { if (App.saves()) Drive.change('plan', { op: 'gone', id }, 300); },
    week: k => plan()[k] || null, passed: () => obj(plan().passed), boards: () => (Array.isArray(plan().boards) ? plan().boards : []), usedBoard: b => { if (b && !Shared.boards().includes(b)) kv('plan', 'boards', [b, ...Shared.boards()].slice(0, 40)); },
    async setWeek(k, w) { const was = copy(Shared.week(k)); kv('plan', k, w); later(() => kv('plan', k, was)); },
    async pass(folder, day) { const put = v => { const next = { ...Shared.passed() }; if (v) next[folder] = v; else delete next[folder]; kv('plan', 'passed', next); }, was = Shared.passed()[folder]; put(day); later(() => put(was)); },
    vendor: k => obj(Drive.value('vendors'))[k], vendorKeys: () => Object.keys(obj(Drive.value('vendors'))), setVendors: nothing,
    vendorsAt: f => { const v = obj(Drive.value('vendors')), twin = f.endsWith(DNP) ? f.slice(0, -DNP.length) : f + DNP; return v['s:' + f] || v['s:' + twin] || []; },
    progressOff: () => obj(Drive.has('progress') ? Drive.value('progress') : {}),
  };
  const Undo = { push: (label, back) => later(back), batch: (label, fn) => fn(), undo: nothing };
  const ago = d => { if (!d) return ''; const days = Math.round((Date.now() - new Date(String(d).length <= 10 ? d + 'T12:00:00' : d)) / 864e5); const m = Math.round(days / 30.4), y = Math.round(days / 365); return days < 1 ? 'today' : days < 2 ? 'yesterday' : days < 30 ? `${days} days ago` : days < 365 ? (m <= 1 ? 'a month ago' : `${m} months ago`) : y <= 1 ? 'a year ago' : `${y} years ago`; };
  const Mac = { get S() { return S; }, mode: () => side, modeOf: t => Lists.sideOf(t, obj(Rate.data().over)), plural: UI.n, ago, typeName: t => ({ Headshots: 'Headshot' }[t] || t || ''), esc: UI.esc, errText: e => e.message, niceDate: d => Find.nice(d), toast: nothing };
  const Review = { count: f => Edits.sent(f.split('/').pop()) }, Faces = { cached: () => Out.know().then(() => Out.faces() || {}), detectMany: async () => {} };

  // ---------- what there is to work with ----------
  const load = () => job || (job = reload().finally(() => { job = null; }));
  async function reload() {
    try {
      const sel = App.dirs().sel; Drive.addList('progress', sel, '_progress.json');
      await Promise.all([Find.load(), Posts.load(), Drive.load('used')]); if (!Find.ready() || !Posts.known()) throw new Error(Find.why() || Posts.why() || 'Google needs a tap to go on.');
      why = '';
    } catch (e) { why = e.tap && S ? '' : e.message; }
    sync();
  }
  // Every photo by its path, where each has been used, and when a shoot last was.
  function usedOf(t) { const out = {}; for (const r of Lists.csv(t || '').slice(1)) for (const rel of (r[3] || '').split(' | ')) if (rel) (Object.hasOwn(out, rel) ? out[rel] : (out[rel] = [])).push({ date: r[0], where: r[1], piece: r[2] }); return out; }
  function sync() {
    const D = Find.data(); if (!D || !Drive.has('used')) return; const now = [D, obj(Drive.value('used')).t];
    if (!S || now.some((v, k) => v !== made[k])) {
      made = now; const relIndex = new Map(D.photos.map((p, i) => [p.rel, i])), used = usedOf(now[1]), usedShoots = new Map();
      for (const [rel, l] of Object.entries(used)) { const i = relIndex.get(rel); if (i == null) continue; const s = D.photos[i].s, d = l.reduce((m, u) => (u.date > m ? u.date : m), ''); if (d && (!usedShoots.has(s) || d > usedShoots.get(s))) usedShoots.set(s, d); }
      // Shoots whose photos can't be used are only known by name, so progress can tell they're filed.
      S = { data: true, photos: D.photos, shoots: D.shoots.concat(D.aside), relIndex, used, usedShoots };
    }
    const [a, b] = Rate.two(); for (const p of S.photos) p.hero = !!a && !!b && a[p.rel] >= 4 && b[p.rel] >= 4;
    if (!R) R = MacRules({ App: Mac, Shared, Marks, Undo, Review, Sidebar: { render: nothing }, Today: { sync: nothing }, Faces, Modal: {}, Composer: {} });
  }
  // Does something the Mac's way for one side of the business. Gives back a function that undoes all of it.
  async function act(k, fn) {
    side = k; const own = bag = []; try { const out = await fn(R); return { out, undo: async () => { side = k; bag = null; for (const f of own.reverse()) await f(); } }; } finally { bag = null; }
  }
  const items = rels => rels.map(r => S.relIndex.get(r)).filter(i => i != null).map(i => ({ p: S.photos[i], s: S.shoots[S.photos[i].s] }));
  window.Kit = { load, sync, act, items, rules: () => R, on: k => { side = k; return R; }, S: () => S, Shared, ready: () => !!(R && S), why: () => why, ago, usedOf, shootOf: rel => { const x = S && items([rel])[0]; return x ? x.s : null; }, reset: () => { R = S = null; made = []; why = ''; } };
})();
