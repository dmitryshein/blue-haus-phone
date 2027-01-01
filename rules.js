// Made by tools/phone-rules.js from the Mac app's own files (src/renderer). Don't change anything here.
window.MacRules = ({ App, Shared, Marks, Undo, Review, Sidebar, Today, Faces, Modal, Composer }) => {
  const window = {}, icon = () => '';
  let Copy, Who, Vendors, Suggest, Posts, Weekly;
  const Names = (() => {
  const SHORT = 'bill billy william will|joe joseph joey|matt matthew mateusz mateo|bob robert rob|jake jacob|jack john|jim james|mike michael|tony anthony|dick richard rick|ted edward theodore|ned edward|chuck charles|hank henry|kate katherine catherine katie kathryn cathy kathy|beth elizabeth liz lizzie betsy eliza|peggy margaret meg maggie|becca rebecca|tori victoria vicky|lexi alexandra alexis alexa|sasha alexander alexandra|xander alexander|nate nathan nathaniel|drew andrew|gabby gabriella gabrielle|izzy isabella isabelle|ellie eleanor|nick nicholas nico|steve stephen steven stephan|zach zachary zac zack|maddie madeline madison|jess jessica|manny manuel emmanuel|pepe jose|alex alexander alexandra alejandro alejandra|harry harrison henry|larry lawrence|leo leonardo leonard|molly mary|nancy ann|sally sarah'
    .split('|').map(l => l.split(' '));
  const plain = t => String(t || '').normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase();
  function oneOff(a, b) { // one letter wrong, missing or swapped
    if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++;
    while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
    return x.length < 2 && y.length < 2 || x.length === 2 && x === y[1] + y[0];
  }
  function same(a, b) {
    a = plain(a); b = plain(b);
    if (!a || !b) return 0;
    if (a === b) return 3;
    if (SHORT.some(l => l.includes(a) && l.includes(b)) || Math.min(a.length, b.length) > 2 && (a.startsWith(b) || b.startsWith(a))) return 2;
    return a.slice(0, 3) === b.slice(0, 3) && a.length > 2 && b.length > 2 || oneOff(a, b) ? 1 : 0;
  }
  return { same };
  })();
  // ---------- copy.js
// Alt text, caption starters and hashtags built from tags + shoot facts.
// Uses first names only and never invents details.
(function () {
  window.TAG_VOCAB = ('proposal-kneel reaction emotional ring-exchange ring-show ring-closeup ring-box kiss forehead-touch hug dip lift twirl ' +
    'walking holding-hands laughing candid posed sitting couple-portrait solo family-group guests bridal-party getting-ready dress shoes ' +
    'first-look ceremony vows first-kiss recessional cocktail-hour toast speech first-dance dancing cake exit sparklers details florals ' +
    'bouquet roses champagne pet performance singing headshot group-photo kids maternity speaker crowd product skyline empire-state one-wtc ' +
    'chrysler bridge brooklyn-bridge pier waterfront park trees street crosswalk taxi brownstone architecture arch doorway stairs fountain ' +
    'bench rooftop subway restaurant cafe bar neon-sign indoor venue studio piano beach garden city-hall church snow marry-me-sign candles ' +
    'rose-petals string-lights holiday-lights picnic colgate-clock backdrop office stage winter-bare fall-foliage spring-bloom summer-green ' +
    'daylight sunny overcast golden-hour sunset blue-hour night flash backlit sun-flare bokeh black-white wide medium closeup floral-dress ' +
    'white-dress black-dress colored-dress gown suit tux casual').split(' ');

  const MOMENT = [
    ['proposal-kneel', 'Proposal on one knee'], ['ring-closeup', 'Close-up of an engagement ring'], ['ring-show', 'Showing off the new ring'],
    ['ring-box', 'Ring box held out'], ['ring-exchange', 'Ring exchange'], ['reaction', 'Joyful reaction to the proposal'],
    ['first-kiss', 'First kiss as a married couple'], ['first-dance', 'First dance'], ['first-look', 'First look'], ['vows', 'Exchanging vows'],
    ['ceremony', 'Wedding ceremony'], ['recessional', 'Walking back up the aisle'], ['toast', 'Raising a toast'], ['speech', 'Giving a speech'],
    ['cake', 'Cutting the cake'], ['sparklers', 'Sparkler exit'], ['getting-ready', 'Getting ready'], ['bridal-party', 'Bridal party'],
    ['dip', 'Couple sharing a dip'], ['lift', 'Lifting each other up'], ['twirl', 'A twirl'], ['kiss', 'Couple kissing'],
    ['forehead-touch', 'Couple touching foreheads'], ['hug', 'Couple embracing'], ['laughing', 'Couple laughing together'],
    ['holding-hands', 'Couple holding hands'], ['walking', 'Couple walking together'], ['sitting', 'Couple sitting together'],
    ['family-group', 'Family portrait'], ['kids', 'Family portrait with kids'], ['maternity', 'Maternity portrait'],
    ['headshot', 'Professional headshot'], ['group-photo', 'Group photo'], ['speaker', 'Speaker on stage'], ['crowd', 'Event crowd'],
    ['performance', 'Live performance'], ['product', 'Product photo'], ['dancing', 'Guests dancing'], ['details', 'Detail shot'],
    ['bouquet', 'Bridal bouquet'], ['florals', 'Floral details'], ['pet', 'Couple with their pet'], ['couple-portrait', 'Couple portrait'],
    ['solo', 'Portrait'],
  ];
  const PLACE = [
    ['brooklyn-bridge', 'by the Brooklyn Bridge'], ['empire-state', 'with the Empire State Building behind'],
    ['one-wtc', 'with One World Trade Center behind'], ['chrysler', 'with the Chrysler Building'], ['colgate-clock', 'by the Colgate Clock'],
    ['skyline', 'with the city skyline'], ['marry-me-sign', 'with a Marry Me sign'], ['rose-petals', 'surrounded by rose petals'],
    ['candles', 'by candlelight'], ['pier', 'on a pier'], ['waterfront', 'on the waterfront'], ['brownstone', 'on a brownstone stoop'],
    ['crosswalk', 'in a crosswalk'], ['taxi', 'with a yellow cab'], ['fountain', 'by a fountain'], ['arch', 'under an archway'],
    ['stairs', 'on the stairs'], ['rooftop', 'on a rooftop'], ['subway', 'in the subway'], ['beach', 'on the beach'],
    ['garden', 'in a garden'], ['city-hall', 'at City Hall'], ['church', 'in a church'], ['bridge', 'on a bridge'],
    ['restaurant', 'in a restaurant'], ['cafe', 'in a cafe'], ['bar', 'at a bar'], ['studio', 'in the studio'], ['stage', 'on stage'],
    ['office', 'in the office'], ['street', 'on a city street'],
  ];
  const LIGHT = [
    ['snow', 'in the snow'], ['fall-foliage', 'among fall leaves'], ['spring-bloom', 'under spring blossoms'],
    ['golden-hour', 'at golden hour'], ['sunset', 'at sunset'], ['blue-hour', 'at blue hour'], ['night', 'at night'],
    ['holiday-lights', 'under holiday lights'], ['string-lights', 'under string lights'], ['sun-flare', 'with soft sun flare'],
  ];
  const TYPE_NOUN = {
    Wedding: 'wedding', Engagement: 'engagement session', Proposal: 'proposal', Family: 'family session',
    Portraits: 'portrait session', Headshots: 'headshot session', Event: 'event', Commercial: 'brand shoot',
  };

  const first = (list, tags) => { const m = list.find(([t]) => tags.includes(t)); return m ? m[1] : ''; };
  const placeName = s => s.area || (s.location ? s.location.split(',')[0] : '') || s.borough || '';
  // First names only, but everyone's: "Felix & Marlow" from "Felix and Marlow" or "Felix Hill & Marlow Ross".
  // Some shoots are filed under the person who booked. If the folder has both names, use those.
  const people = t => (t || '').split(/\s*(?:&|\+|\/)\s*|\s+and\s+/i).map(x => x.trim().split(/\s+/)[0]).filter(Boolean);
  function firstNames(s, and = ' & ') {
    let l = people(s.client);
    if (l.length === 1 && !s.named) { const f = people((s.name || '').replace(/_DO-NOT-POST$/, '').split('_').pop().replace(/-/g, ' ')); if (f.length > 1 && f.some(x => x.toLowerCase() === l[0].toLowerCase())) l = f; }
    return l.length > 2 ? `${l.slice(0, -1).join(', ')}${and}${l[l.length - 1]}` : l.join(and);
  }
  // "Felix & Marlow · Proposal": what a post made from this shoot is called.
  const postName = s => { const n = firstNames(s); return `${n ? n + ' · ' : ''}${App.typeName(s.type)}`; };

  // Single-person work (headshots, portraits, speakers, products) is never described as a couple.
  const SOLO_TAGS = ['headshot', 'solo', 'speaker', 'product', 'maternity', 'group-photo', 'crowd', 'performance'];
  function subjectMoment(p, s) {
    const t = p.tags;
    const solo = s.type === 'Headshots' || s.type === 'Portraits' || s.type === 'Commercial' || t.some(x => SOLO_TAGS.includes(x));
    if (solo) {
      const m = first(MOMENT.filter(([k]) => SOLO_TAGS.includes(k)), t) ||
        (s.type === 'Headshots' ? 'Professional headshot' : s.type === 'Commercial' ? 'Brand portrait' : 'Portrait');
      return t.includes('laughing') ? 'Smiling ' + m.charAt(0).toLowerCase() + m.slice(1) : m;
    }
    let m = first(MOMENT, t) || (s.type === 'Family' ? 'Family portrait' : 'Couple portrait');
    if (s.type === 'Family') m = m.replace(/^Couple/, 'Family');
    if (s.type === 'Event') m = m.replace(/^Couple/, 'Guests');
    return m;
  }

  function altText(p, s) {
    const moment = subjectMoment(p, s);
    const place = first(PLACE, p.tags);
    const light = first(LIGHT, p.tags);
    const where = /studio/i.test(placeName(s)) ? '' : placeName(s);
    const bits = [moment, place, light].filter(Boolean).join(' ');
    const tail = [where, TYPE_NOUN[s.type] || (s.type || '').toLowerCase()].filter(Boolean).join(' ');
    return tail ? `${bits}, ${tail}` : bits;
  }

  const hashSafe = s => '#' + s.toLowerCase().replace(/[^a-z0-9]/g, '');
  function hashtags(items) {
    const tags = [];
    const add = t => { if (t && t.length > 2 && !tags.includes(t) && tags.length < 5) tags.push(t); };
    const s = items[0] && items[0].s;
    if (!s) return '';
    const type = s.type;
    const city = s.state === 'NJ' ? 'nj' : 'nyc';
    const byType = {
      Proposal: [`#${city}proposal`, '#proposalphotographer', '#justengaged'],
      Engagement: [`#${city}engagement`, '#engagementphotos', '#engagementsession'],
      Wedding: [`#${city}wedding`, `#${city}weddingphotographer`, '#weddingday'],
      Family: [`#${city}familyphotographer`, '#familyphotos'],
      Portraits: [`#${city}portraits`, '#portraitphotography'],
      Headshots: [`#${city}headshots`, '#headshotphotographer'],
      Event: [`#${city}events`, '#eventphotography'],
      Commercial: ['#brandphotography', `#${city}brandphotographer`],
    }[type] || [`#${city}photographer`];
    add(byType[0]);
    const area = placeName(s);
    if (area && !/studio/i.test(area)) {
      const a = hashSafe(area);
      add(a);
      if (type === 'Proposal' || type === 'Engagement' || type === 'Wedding') add(a + (type === 'Wedding' ? 'wedding' : type.toLowerCase()));
    }
    byType.slice(1).forEach(add);
    add(`#${city}photographer`);
    return tags.join(' ');
  }

  // The closing line, from what's in the photos. `said`: captions it shouldn't repeat a line from.
  const CLOSERS = [['golden-hour', 'That golden light did the rest.'], ['snow', 'Snow and all.'], ['fall-foliage', 'Fall colors at their peak.'],
    ['spring-bloom', 'Right in the middle of the blooms.'], ['skyline', 'With the whole city watching.']];
  // Ends with who else made the day, if they're saved for the shoot (vendors.js), then hashtags.
  function captionStarter(items, said = [], bare) {
    if (!items.length) return '';
    const s = items[0].s;
    const allTags = new Set(items.flatMap(it => it.p.tags));
    const where = placeName(s);
    const name = firstNames(s, ' and '), two = / and /.test(name);
    const season = s.season ? s.season.toLowerCase() : '';
    const lines = {
      Proposal: `${two ? name + ' got engaged' : name ? name + ' asked' : 'The question was asked'}${where ? ` in ${where}` : ''}${season ? ` on a ${season} ${s.timeOfDay ? s.timeOfDay.toLowerCase() : 'day'}` : ''}${two ? '' : ', and the answer was yes'}.`,
      Engagement: `A ${season ? season + ' ' : ''}walk${where ? ` through ${where}` : ''}${name ? ` with ${name}` : ''}.`,
      Wedding: `${name ? name + '’s' : 'A'} wedding day${where ? ` in ${where}` : ''}.`,
      Family: `Family time${where ? ` in ${where}` : ''}.`,
      Headshots: `Fresh headshots${name ? ` for ${name}` : ''}.`,
      Event: `${name || 'An evening'}${where ? ` at ${where}` : ''}.`,
    }[s.type] || `${where || 'Out'} with ${name || 'a favorite client'}.`;
    const extra = CLOSERS.find(([t, line]) => allTags.has(t) && !said.some(c => c.includes(line)));
    const text = `${lines}${extra ? ' ' + extra[1] : ''}\n\n${hashtags(items)}`;
    return bare ? text : Vendors.addTo(text, Vendors.ofShoots(items.map(it => it.s)));
  }

  // ---------- Pinterest and Google starters ----------
  const TITLES = { Wedding: 'Wedding Photos', Engagement: 'Engagement Photos', Proposal: 'Proposal Photos', Family: 'Family Photos',
    Portraits: 'Portraits', Headshots: 'Professional Headshots', Event: 'Event Photos', Commercial: 'Brand Photos' };
  const cityOf = s => (s.state === 'NJ' ? 'New Jersey' : !s.state || /^(NY|New York)$/i.test(s.state) ? 'NYC' : '');
  const spot = s => (/studio/i.test(placeName(s)) ? '' : placeName(s));
  const studio = s => (s.type === 'Headshots' ? 'Blue Haus Headshots' : 'Blue Haus Photography');
  // What someone would search for, with the important words first: Pinterest only shows the start.
  function pinTitle(items) {
    if (!items.length) return '';
    const s = items[0].s, where = spot(s), city = cityOf(s);
    const base = `${s.season && s.type !== 'Headshots' ? s.season + ' ' : ''}${TITLES[s.type] || (s.type ? s.type + ' Photos' : 'Photos')}`;
    return (where ? `${base} in ${where}${city && !where.includes(city) ? ', ' + city : ''}` : city ? `${base} in ${city}` : base).slice(0, 100);
  }
  function pinText(items) {
    if (!items.length) return '';
    const { p, s } = items[0], city = cityOf(s);
    return `${altText(p, s)}. Photographed by ${studio(s)}${city ? ` in ${city}` : ''}.`;
  }
  function googleText(items) {
    if (!items.length) return '';
    const s = items[0].s, where = spot(s), noun = TYPE_NOUN[s.type] || 'photo session';
    const what = `${s.season && s.type !== 'Headshots' ? s.season.toLowerCase() + ' ' : ''}${noun}`;
    return `${/^[aeiou]/i.test(what) ? 'An' : 'A'} ${what}${where ? ` in ${where}` : ''}, photographed by ${studio(s)}.`;
  }

  window.Copy = { people, pinTitle, pinText, googleText, altText, hashtags, captionStarter, placeName, firstNames, postName, TYPE_NOUN };
})();
  Copy = window.Copy;
  // ---------- who.js
// Who's in the photo: couple only, one person, a group, or details with no one in them.
// Uses the faces already found on this Mac or the other (_Selects/_faces.json) when a photo has
// been checked, and the photo's tags otherwise. "Look for faces" checks the rest in the background.
(function () {
  const KINDS = [
    ['couple', 'Couple only', 'Two people'],
    ['one', 'One person', 'Solo portraits, headshots'],
    ['group', 'Group', 'Three or more people'],
    ['details', 'Details', 'No faces: rings, flowers, places'],
  ];
  const GROUP = new Set(['group-photo', 'family-group', 'crowd', 'kids']);
  const COUPLE = new Set(['couple-portrait', 'kiss', 'hug', 'dip', 'lift', 'twirl', 'forehead-touch', 'holding-hands', 'proposal-kneel', 'ring-exchange', 'first-kiss', 'first-look', 'first-dance', 'vows']);
  const ONE = new Set(['solo', 'headshot', 'speaker', 'maternity', 'performance', 'singing']);
  const DETAIL = new Set(['details', 'florals', 'bouquet', 'roses', 'champagne', 'candles', 'rose-petals', 'marry-me-sign', 'ring-closeup', 'ring-box', 'product', 'string-lights', 'holiday-lights', 'picnic', 'backdrop', 'office', 'closeup']);
  let faces = null, loading = null;

  function load() {
    if (faces) return Promise.resolve(faces);
    if (!loading) loading = Faces.cached().then(c => { faces = c || {}; return faces; }).catch(() => { faces = {}; return faces; });
    return loading;
  }
  const ready = () => !!faces;

  // Faces big enough to count: at least a fifth the size of the biggest one.
  function countFaces(boxes) {
    if (!boxes.length || boxes[0].w < 0.025) return 0;
    const big = boxes[0].w * boxes[0].h;
    return boxes.filter(b => b.w * b.h >= big * 0.2).length;
  }
  function of(p) {
    const boxes = faces && faces[p.rel];
    if (boxes) {
      const n = countFaces(boxes);
      return n === 0 ? 'details' : n === 1 ? 'one' : n === 2 ? 'couple' : 'group';
    }
    const t = p.tags;
    if (t.some(x => GROUP.has(x))) return 'group';
    if (t.some(x => COUPLE.has(x))) return 'couple';
    if (t.some(x => ONE.has(x))) return 'one';
    if (t.some(x => DETAIL.has(x))) return 'details';
    return '';
  }
  const label = k => (KINDS.find(x => x[0] === k) || [])[1] || '';
  const unchecked = idxs => idxs.filter(i => !(faces && faces[App.S.photos[i].rel]));

  // Check photos that haven't been looked at yet, a couple at a time, in the background.
  async function scan(idxs, done) {
    const rels = unchecked(idxs).filter(i => !App.S.photos[i].dnp).map(i => App.S.photos[i].rel).slice(0, 1500);
    if (!rels.length) return;
    await load();
    await App.job(`Looking for faces in ${App.plural(rels.length, 'photo')}`, () => Faces.detectMany(rels));
    faces = await Faces.cached();
    if (done) done(rels.length);
  }

  window.Who = { KINDS, load, ready, of, label, unchecked, scan };
})();
  Who = window.Who;
  // ---------- vendors.js
// Who else made the day: the venue, planner, florist and the rest. Saved once per shoot, and every
// Instagram caption from it credits them. One book of vendors for both Macs (_Selects/_vendors.json):
//   'v:<id>'     { name, role, ig }     a vendor
//   's:<folder>' [id, id]               who was at a shoot
(function () {
  const esc = s => App.esc(s), S = () => App.S;
  const ROLES = ['Venue', 'Planner', 'Florist', 'Catering', 'Cake', 'Hair & makeup', 'Dress', 'Suit', 'Rings', 'Officiant', 'Music', 'Video', 'Decor', 'Stationery', 'Transport', 'Other'];
  const clean = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const plain = t => String(t || '').normalize('NFD').toLowerCase().replace(/&/g, 'and').replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]/gu, '');
  // "@petals", "instagram.com/petals/?hl=en" and "petals" are all petals. '' when empty, null when it can't be a handle.
  function handle(t) {
    t = String(t || '').trim().replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@+/, '');
    return !t ? '' : /^[A-Za-z0-9._]{1,30}$/.test(t) ? t.toLowerCase() : null;
  }
  const rank = v => { const k = ROLES.indexOf(v.role); return k < 0 ? ROLES.length : k; };
  const order = l => l.slice().sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));

  // ---------- reading ----------
  const get = id => { const v = Shared.vendor('v:' + id); return v ? { id, ...v } : null; };
  const all = () => Shared.vendorKeys().filter(k => k.startsWith('v:')).map(k => get(k.slice(2))).filter(Boolean);
  const of = s => (s && s.folder ? order(Shared.vendorsAt(s.folder).map(get).filter(Boolean)) : []);
  const shootsWith = id => S().shoots.map((s, i) => i).filter(i => Shared.vendorsAt(S().shoots[i].folder).includes(id));
  // Everyone from the shoots these photos are from. A round-up of many shoots credits nobody by itself.
  function ofShoots(list) {
    const l = [...new Set(list)], seen = new Set();
    return l.length > 3 ? [] : order(l.flatMap(of).filter(v => !seen.has(v.id) && seen.add(v.id)));
  }
  const hay = folder => Shared.vendorsAt(folder).map(get).filter(Boolean).map(v => `${v.name} ${v.ig || ''}`).join(' ');

  // ---------- the words ----------
  const rx = t => t.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
  // On Instagram only the @name counts as a credit (it's what they get told about), so "at The Foundry" isn't one.
  const said = (text, v, plainNames) => (v.ig && !plainNames ? new RegExp(`@${rx(v.ig)}(?![A-Za-z0-9_])(?!\\.[A-Za-z0-9_])`, 'i').test(text) : new RegExp(`(?<![\\p{L}\\p{N}])${rx(v.name)}(?![\\p{L}\\p{N}])`, 'iu').test(text));
  const missing = (text, list, plainNames) => list.filter(v => !said(text || '', v, plainNames));
  // One line per kind of vendor: "Florist @petals". Without handles for places where @names mean nothing.
  function credits(list, plainNames) {
    const by = new Map();
    for (const v of order(list)) { const r = v.role && v.role !== 'Other' ? v.role : 'With'; if (!by.has(r)) by.set(r, []); by.get(r).push(v.ig && !plainNames ? '@' + v.ig : v.name); }
    return plainNames ? [...by].map(([r, l]) => `${r}${r === 'With' ? '' : ':'} ${l.join(', ')}.`).join(' ') : [...by].map(([r, l]) => `${r} ${l.join(' ')}`).join('\n');
  }
  // Puts the credits that aren't there yet into a caption, above the hashtags.
  function addTo(text, list, plainNames) {
    const l = missing(text, list, plainNames), t = (text || '').trimEnd();
    if (!l.length) return text || '';
    const c = credits(l, plainNames);
    if (plainNames) return t ? `${t} ${c}` : c;
    const m = t.match(/(?:^|\n\s*)((?:#[\p{L}\p{N}_]+\s*)+)$/u);
    const body = m ? t.slice(0, m.index).trimEnd() : t;
    return [body, c, m ? m[1].trim() : ''].filter(Boolean).join('\n\n');
  }

  // ---------- the list on a shoot ----------
  // Vendors from other shoots at the same place, most used first, and the place itself for a wedding.
  function hints(s) {
    const place = Copy.placeName(s), have = new Set(Shared.vendorsAt(s.folder)), n = new Map(), out = [];
    if (place) for (const x of S().shoots) if (x !== s && Copy.placeName(x) === place) for (const id of Shared.vendorsAt(x.folder)) if (!have.has(id)) n.set(id, (n.get(id) || 0) + 1);
    const known = [...n].sort((a, b) => b[1] - a[1]).map(([id]) => get(id)).filter(Boolean).slice(0, 5);
    const spot = clean((s.location || '').split(',')[0]);
    if (/wedding|elopement|event/i.test(s.type) && spot && !/^\d/.test(spot) && plain(spot) !== plain(s.borough) && ![...known, ...of(s)].some(v => v.role === 'Venue')) {
      const v = all().find(x => plain(x.name) === plain(spot));
      if (!v || !have.has(v.id)) out.push(v || { name: spot, role: 'Venue', ig: '' });
    }
    return [...out, ...known];
  }
  function open(si, after) {
    const s = S().shoots[si];
    if (!s) return;
    const m = Modal.open(`
      <header><h2>Vendors <small>${esc(s.client || s.name)}</small></h2><button class="ghost round" data-close title="Close">${icon('x')}</button></header>
      <div class="body"><p class="lead">Instagram captions from this shoot credit them. Someone you’ve saved before fills in by themselves.</p>
        <div class="vn-rows" id="vnRows"></div>
        <button class="linkbtn vn-more" id="vnMore">${icon('plus')}<span>Add another</span></button>
        <div class="vn-hints" id="vnHints"></div>
        <datalist id="vnBook">${order(all()).map(v => `<option value="${esc(v.name)}">${esc(v.role || '')}</option>`).join('')}</datalist></div>
      <footer><span class="grow vn-err" id="vnErr"></span><button class="secondary" data-close>Cancel</button><button class="primary" id="vnSave">Save</button></footer>`);
    m.querySelector('.modal-card').classList.add('wide');
    const box = m.querySelector('#vnRows'), err = m.querySelector('#vnErr');
    const roles = r => ROLES.map(x => `<option ${x === r ? 'selected' : ''}>${x}</option>`).join('');
    const nextRole = () => { const used = [...box.querySelectorAll('select')].map(x => x.value); return ['Venue', 'Planner', 'Florist', 'Hair & makeup', 'Catering', 'Music'].find(r => !used.includes(r)) || 'Other'; };
    function add(v, focus) {
      const d = document.createElement('div');
      d.className = 'vn-row'; if (v && v.id) d.dataset.id = v.id;
      d.innerHTML = `<select aria-label="What they did">${roles((v && v.role) || nextRole())}</select><input class="vn-name" list="vnBook" placeholder="Name" aria-label="Name" value="${esc((v && v.name) || '')}" spellcheck="false">
        <span class="vn-at"><i>@</i><input class="vn-ig" placeholder="instagram" aria-label="Instagram name" value="${esc((v && v.ig) || '')}" spellcheck="false" autocapitalize="off"></span><button class="ghost round" title="Take off this shoot">${icon('x')}</button>`;
      const [role, name, ig] = [d.querySelector('select'), d.querySelector('.vn-name'), d.querySelector('.vn-ig')];
      // Someone saved before fills in. Typing on ("Rose" on the way to "Rose Room") takes that back.
      const own = d.dataset.id || '';
      let filled = null;
      name.oninput = () => {
        const k = plain(name.value) && all().find(x => plain(x.name) === plain(name.value));
        if (filled && (!k || k.id !== filled.id)) { if (ig.value === (filled.ig || '')) ig.value = filled.had.ig; if (role.value === filled.role) role.value = filled.had.role; if (own) d.dataset.id = own; else delete d.dataset.id; filled = d.known = null; }
        if (k && d.dataset.id !== k.id) { filled = d.known = { ...k, had: { ig: ig.value, role: role.value } }; d.dataset.id = k.id; role.value = ROLES.includes(k.role) ? k.role : 'Other'; ig.value = k.ig || ''; }
      };
      name.onchange = () => { if (filled) name.value = filled.name; }; // the way it's written in the book
      d.querySelector('button').onclick = () => { d.remove(); if (!box.children.length) add(); paintHints(); };
      d.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if (e.metaKey || !name.value.trim()) save(); else if (d === box.lastElementChild) add(null, true); else d.nextElementSibling.querySelector('.vn-name').focus(); } };
      box.appendChild(d);
      if (focus) name.focus();
      return d;
    }
    const rows = () => [...box.children].map(d => ({ d, id: d.dataset.id || '', role: d.querySelector('select').value, name: d.known ? d.known.name : clean(d.querySelector('.vn-name').value), raw: d.querySelector('.vn-ig').value }));
    function paintHints() {
      const on = rows().map(r => plain(r.name)), l = hints(s).filter(v => !on.includes(plain(v.name)) && !(v.role === 'Venue' && !v.id && rows().some(r => r.role === 'Venue' && r.name)));
      m.querySelector('#vnHints').innerHTML = l.length ? `<small>${l.some(v => v.id) ? `At ${esc(Copy.placeName(s) || 'this place')} before` : 'From the booking'}</small>${l.map((v, k) => `<button class="chip" data-h="${k}">${icon('plus')} ${esc(v.name)} <em>${esc(v.role || '')}</em></button>`).join('')}` : '';
      m.querySelectorAll('[data-h]').forEach(b => { b.onclick = () => { const e = rows().find(r => !r.name && !r.raw.trim()); if (e) e.d.remove(); add(l[+b.dataset.h]); paintHints(); }; });
    }
    async function save() {
      err.textContent = '';
      const book = all(), put = {}, ids = [];
      for (const r of rows()) {
        const ig = handle(r.raw);
        if (ig === null) { err.textContent = `“${r.raw.trim()}” isn’t an Instagram name`; r.d.querySelector('.vn-ig').focus(); return; }
        if (!r.name && !ig) continue;
        const name = r.name || ig, was = r.id && book.find(v => v.id === r.id);
        const twin = book.find(v => plain(v.name) === plain(name)) || (!was && ig && book.find(v => v.ig === ig));
        // A new name on someone who was at other shoots too is somebody else. If they were only here, it's a correction.
        const v = was && plain(was.name) === plain(name) ? was : twin || (was && !shootsWith(was.id).some(i => i !== si) ? was : null);
        const id = v ? v.id : Shared.newId(), next = { name: v && !r.name ? v.name : name, role: r.role, ig };
        if (!v || v.name !== next.name || (v.role || '') !== next.role || (v.ig || '') !== next.ig) { put['v:' + id] = next; if (v) Object.assign(v, next); else book.push({ id, ...next }); }
        if (!ids.includes(id)) ids.push(id);
      }
      const had = Shared.vendorsAt(s.folder);
      if (!Object.keys(put).length && JSON.stringify([...had].sort()) === JSON.stringify([...ids].sort())) { Modal.close(); return; }
      const b = m.querySelector('#vnSave'); b.disabled = true;
      try { await Shared.setVendors({ ...put, ['s:' + s.folder]: ids.length ? ids : null }, 'vendors'); } catch (e) { b.disabled = false; err.textContent = 'Couldn’t save: ' + App.errText(e); return; }
      Modal.close(); App.refreshAll(true);
      if (after) after(); else App.toast(ids.length ? `Saved ${App.plural(ids.length, 'vendor')}. Captions from this shoot credit them.` : 'No vendors on this shoot now', 'Undo', Undo.undo);
    }
    of(s).forEach(v => add(v));
    const first = add();
    paintHints();
    box.addEventListener('change', paintHints);
    m.querySelector('#vnMore').onclick = () => add(null, true);
    m.querySelector('#vnSave').onclick = save;
    first.querySelector('.vn-name').focus();
  }

  // ---------- everyone (Settings) ----------
  function manage() {
    const l = order(all());
    const m = Modal.open(`
      <header><h2>Vendors</h2><button class="ghost round" data-close title="Close">${icon('x')}</button></header>
      <div class="body"><p class="lead">${l.length ? 'A change here shows in every new caption. To add someone, open a shoot and choose Vendors under its … button.' : 'Nobody saved yet. Open a shoot and choose Vendors under its … button.'}</p>
        <div class="vn-rows">${l.map(v => { const n = shootsWith(v.id).length; return `<div class="vn-row" data-id="${esc(v.id)}"><select aria-label="What they do">${ROLES.map(x => `<option ${x === v.role ? 'selected' : ''}>${x}</option>`).join('')}</select><input class="vn-name" aria-label="Name" value="${esc(v.name)}" spellcheck="false"><span class="vn-at"><i>@</i><input class="vn-ig" aria-label="Instagram name" value="${esc(v.ig || '')}" spellcheck="false"></span>
          <button class="linkbtn vn-n" ${n ? 'title="Show their photos"' : 'disabled'}>${App.plural(n, 'shoot')}</button><button class="ghost round vn-del" title="Delete">${icon('trash')}</button></div>`; }).join('')}</div></div>
      <footer><span class="grow vn-err" id="vnErr"></span><button class="primary" data-close>Done</button></footer>`);
    m.querySelector('.modal-card').classList.add('wide');
    const err = m.querySelector('#vnErr');
    m.querySelectorAll('.vn-row').forEach(d => {
      const id = d.dataset.id, name = d.querySelector('.vn-name'), ig = d.querySelector('.vn-ig'), role = d.querySelector('select');
      d.onchange = async () => {
        const h = handle(ig.value), v = get(id);
        err.textContent = h === null ? `“${ig.value.trim()}” isn’t an Instagram name` : !clean(name.value) ? 'A vendor needs a name' : '';
        if (err.textContent || !v) return;
        ig.value = h; name.value = clean(name.value);
        await Shared.setVendors({ ['v:' + id]: { name: name.value, role: role.value, ig: h } }, 'a vendor').catch(e => { err.textContent = 'Couldn’t save: ' + App.errText(e); });
      };
      d.querySelector('.vn-n').onclick = () => { const v = get(id); App.leaveScreens(); App.clearFilters(); App.setView('photos'); if (v) App.setQuery(v.name); };
      d.querySelector('.vn-del').onclick = async () => { await Shared.setVendors({ ['v:' + id]: null }, 'deleted a vendor'); d.remove(); App.toast('Vendor deleted', 'Undo', () => Promise.resolve(Undo.undo()).then(manage)); };
    });
  }

  // For the shoot's Summary page.
  const chips = s => of(s).map(v => `<span class="vn-chip"><small>${esc(v.role || 'Vendor')}</small> ${esc(v.name)}${v.ig && v.ig !== v.name ? ` <em>@${esc(v.ig)}</em>` : ''}</span>`).join('');

  window.Vendors = { ROLES, handle, all, get, of, ofShoots, hay, missing, credits, addTo, open, manage, chips };
})();
  Vendors = window.Vendors;
  // ---------- suggest.js
// Suggest a post: a ready carousel from the best photos of a shoot that's never been used, fits the
// season and isn't already in the post plan. Opens in the post builder.
// Balance check: spots runs in the post plan (same shoot or place back to back, three warm or
// moody posts in a row, three of one shoot type) and suggests which post to move.
(function () {
  const SEASON_BY_MONTH = ['Winter', 'Winter', 'Spring', 'Spring', 'Spring', 'Summer', 'Summer', 'Summer', 'Fall', 'Fall', 'Fall', 'Winter'];
  const nowSeason = () => SEASON_BY_MONTH[new Date().getMonth()];
  const score = p => (p.hero ? 6 : 0) + Marks.mine(p.rel) + Marks.theirs(p.rel);
  let ranked = null, at = -1;

  // Shoots worth suggesting, best first: never used, not planned, this side of the business.
  function rank() {
    const S = App.S, planned = new Set();
    for (const x of Shared.planAll()) for (const rel of x.rels) { const i = S.relIndex.get(rel); if (i != null) planned.add(S.photos[i].s); }
    const by = new Map();
    S.photos.forEach((p, i) => {
      if (p.dnp) return;
      const s = S.shoots[p.s];
      if (s.dnp || App.modeOf(s.type) !== App.mode() || S.usedShoots.has(p.s) || planned.has(p.s)) return;
      if (!by.has(p.s)) by.set(p.s, []);
      by.get(p.s).push(i);
    });
    const season = nowSeason();
    const out = [];
    for (const [si, idxs] of by) {
      if (idxs.length < 3) continue;
      const s = S.shoots[si];
      const top = idxs.map(i => score(S.photos[i])).sort((a, b) => b - a).slice(0, 8);
      const quality = top.reduce((t, x) => t + x, 0) / top.length;
      const shootStars = Marks.starsOf(Marks.me(), 'shoot', s.folder) + Marks.starsOf(Marks.partner(), 'shoot', s.folder);
      const inSeason = s.season === season;
      out.push({ si, idxs, inSeason, sc: quality * 2 + shootStars + (inSeason ? 6 : 0) + (s.date || '').slice(0, 4) * 0.001 });
    }
    return out.sort((a, b) => b.sc - a.sc);
  }

  // Up to 8 photos: the best one as the cover, then the rest in the order they were taken, skipping
  // near-duplicates (frames right next to one already picked) and adding a detail shot if there is one.
  // `n` asks for that many; `strict` would rather have fewer than two photos that are nearly the same.
  function pick(idxs, n, strict) {
    const S = App.S;
    const order = idxs.slice().sort((a, b) => S.photos[a].file.localeCompare(S.photos[b].file));
    const pos = new Map(order.map((i, k) => [i, k]));
    const best = idxs.slice().sort((a, b) => score(S.photos[b]) - score(S.photos[a]) || pos.get(a) - pos.get(b));
    const want = n || Math.min(8, Math.max(3, Math.round(idxs.length / 4)));
    const got = [];
    for (const i of best) {
      if (got.length >= want) break;
      if (got.some(j => Math.abs(pos.get(j) - pos.get(i)) <= 1)) continue;
      got.push(i);
    }
    for (const i of best) { if (got.length >= (strict ? 3 : want)) break; if (!got.includes(i)) got.push(i); }
    if (window.Who && got.length >= 4 && !got.some(i => Who.of(S.photos[i]) === 'details')) {
      const d = best.find(i => !got.includes(i) && Who.of(S.photos[i]) === 'details');
      if (d != null) got[got.length - 1] = d;
    }
    const [cover, ...rest] = got;
    return [cover, ...rest.sort((a, b) => pos.get(a) - pos.get(b))];
  }

  function post(next) {
    if (!App.S.data) return;
    if (!ranked || !next) { ranked = rank(); at = -1; }
    if (!ranked.length) { App.toast('Every shoot on this side has been used or planned. Nice work!'); return; }
    at = (at + 1) % ranked.length;
    const r = ranked[at], S = App.S, s = S.shoots[r.si];
    const name = Copy.postName(s);
    const why = [`Never used`, r.inSeason ? `${s.season}, like now` : s.season || '', App.niceDate(s.date)].filter(Boolean).join(' · ');
    Composer.open(pick(r.idxs), name, { why, another: () => post(true) });
  }

  // ---------- balance check for the post plan ----------
  function facts(x) {
    const S = App.S, i = S.relIndex.get(x.rels[0]);
    if (i == null) return null;
    const p = S.photos[i], s = S.shoots[p.s];
    const tone = window.Colors ? (Colors.match(p.rel, 'mood', 'warm') ? 'warm' : Colors.match(p.rel, 'mood', 'moody') ? 'moody' : Colors.match(p.rel, 'mood', 'cool') ? 'cool' : '') : '';
    const place = Copy.placeName(s);
    return { si: p.s, type: s.type, tone, place: /studio/i.test(place) ? '' : place };
  }
  function balance(plan) {
    const F = plan.map(facts), out = [];
    const name = k => plan[k].name || `Post ${k + 1}`;
    // A post further down the plan that breaks the run without starting a new one.
    const mover = (k, same) => {
      for (let j = k + 1; j < plan.length; j++) if (F[j] && !same(F[j], F[k - 1]) && !same(F[j], F[k])) return j;
      return -1;
    };
    const runs = [
      { key: 'si', min: 2, msg: k => `Posts ${k} and ${k + 1} are from the same shoot` },
      { key: 'place', min: 2, msg: (k, f) => `Posts ${k} and ${k + 1} are both at ${f.place}` },
      { key: 'tone', min: 3, only: ['warm', 'moody'], msg: (k, f, n) => `${n} ${f.tone} posts in a row (posts ${k - n + 2} to ${k + 1})` },
      { key: 'type', min: 3, msg: (k, f, n) => `${n} ${App.typeName(f.type).toLowerCase()} posts in a row` },
    ];
    const flagged = new Set();
    for (const r of runs) {
      let n = 1;
      for (let k = 1; k < plan.length; k++) {
        const a = F[k - 1], b = F[k];
        const same = (x, y) => x && y && x[r.key] && x[r.key] === y[r.key] && (!r.only || r.only.includes(x[r.key]));
        n = same(a, b) ? n + 1 : 1;
        if (n === r.min && !flagged.has(k)) {
          flagged.add(k);
          const j = mover(k, same);
          out.push({ msg: r.msg(k, b, n), k, swap: j, hint: j >= 0 ? `Swap “${name(k)}” with “${name(j)}”` : '' });
        }
      }
    }
    return out.slice(0, 4);
  }

  window.Suggest = { post, pick, balance, nowSeason };
})();
  Suggest = window.Suggest;
  // ---------- posts.js
// What a post is, and whose turn it is. Every post goes to one place, and both of you say yes to exactly
// what's in it: a yes is kept with a fingerprint of the photos, crops and words, so any change afterwards
// needs a new yes without anyone having to keep track. Posts live in _Selects/_plan.json.
(function () {
  // Where a post can go. `where` is what's written in the Used list once it's posted.
  const TO = {
    post: { place: 'instagram', label: 'Instagram post', short: 'Post', ic: 'ig', formats: ['portrait', 'tall', 'square', 'landscape'], max: 20, where: 'Instagram', good: 'Your followers and your profile grid. One photo or a carousel.' },
    story: { place: 'instagram', label: 'Instagram Story', short: 'Story', ic: 'ig', formats: ['story'], max: 10, where: 'Instagram Story', good: 'Gone after a day. Reminders, behind the scenes, links.' },
    cover: { place: 'instagram', label: 'Reel cover', short: 'Reel cover', ic: 'ig', formats: ['reel'], max: 1, where: 'Instagram', good: 'The picture people see before a Reel plays, and on your grid.' },
    pin: { place: 'pinterest', label: 'Pinterest pin', short: 'Pin', ic: 'pinterest', formats: ['pin'], max: 10, where: 'Pinterest', good: 'People planning ahead. Pins keep bringing them to your website for months.' },
    google: { place: 'google', label: 'Google Business Profile', short: 'Google', ic: 'google', formats: ['gwide', 'gsquare'], max: 5, where: 'Google', good: 'People looking for a photographer on Google Search and Maps right now.' },
  };
  const PLACES = {
    instagram: { label: 'Instagram', ic: 'ig', url: 'https://www.instagram.com/' },
    pinterest: { label: 'Pinterest', ic: 'pinterest', url: 'https://www.pinterest.com/pin-creation-tool/' },
    google: { label: 'Google Business Profile', short: 'Google', ic: 'google', url: 'https://business.google.com/' },
  };
  const BUTTONS = { none: 'No button', learn: 'Learn more', book: 'Book', call: 'Call now', signup: 'Sign up', order: 'Order online', shop: 'Shop' };

  // Posts planned before 1.027 don't say where they're going. Back then that meant Instagram.
  const toOf = x => ('to' in x ? x.to || '' : 'post');
  const T = x => TO[toOf(x)] || null;
  const placeOf = x => (T(x) ? T(x).place : '');
  const labelOf = x => (T(x) ? T(x).label : 'No place yet');

  // ---------- the fingerprint both of you say yes to ----------
  const CONTENT = ['to', 'rels', 'look', 'crops', 'alts', 'caption', 'title', 'link', 'board', 'button', 'kind', 'start', 'end', 'code'];
  const sorted = v => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, sorted(v[k])])) : v);
  function norm(x, k) {
    let v = k === 'to' ? toOf(x) : x[k];
    if (typeof v === 'string') v = v.trim();
    if (k === 'look' && v) { const f = T(x) ? T(x).formats[0] : ''; if ((v.format || f) === f && (v.bg || 'white') === 'white') v = null; }
    if (k === 'crops' || k === 'alts') v = v && Object.fromEntries(Object.entries(v).filter(([r]) => (x.rels || []).includes(r)));
    if (k === 'kind' && v === 'update') v = null;
    if (!v || (typeof v === 'object' && !Object.keys(v).length)) return 0;
    return sorted(v);
  }
  const same = (a, b, k) => JSON.stringify(norm(a, k)) === JSON.stringify(norm(b, k));
  function hash(str) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const sigs = new WeakMap(); // a post is never changed in place, so its fingerprint only has to be worked out once
  function sig(x) { let s = sigs.get(x); if (!s) { s = hash(JSON.stringify(CONTENT.map(k => norm(x, k)))); sigs.set(x, s); } return s; }
  // More than one caption to pick from: `caps` has all of them, `cap` is the one it would go out with (its words
  // are in `caption`). A pitch is a yes to each one, so the other person can pick any of them and approve it.
  const MAX_CAPS = 4, full = t => String(t || '').trim();
  function choices(x) {
    const l = (x.caps || []).map(c => (c.id === x.cap ? { ...c, text: x.caption || '' } : c)).filter(c => c.id === x.cap || full(c.text));
    return l.length > 1 && l.some(c => c.id === x.cap) ? l : [];
  }
  const capTexts = x => new Set([full(x.caption), ...(x.caps || []).map(c => full(c.text))]);
  const withCap = (x, id) => { const l = choices(x), c = l.find(y => y.id === id); return c ? { ...x, caps: l, cap: id, caption: c.text } : x; };
  // Captions that weren't in the last version either of you pitched.
  const newCaps = x => { const v = versions(x).pop(), had = v && capTexts(v.v); return had ? choices(x).filter(c => !had.has(full(c.text))).length : 0; };
  const yes = (x, all) => { const also = all ? choices(x).filter(c => c.id !== x.cap).map(c => sig(withCap(x, c.id))) : []; return { sig: sig(x), at: now(), ...(also.length ? { also } : {}) }; };
  const said = (x, who) => { const o = x.ok && x.ok[who]; return !!o && (o.sig === sig(x) || (Array.isArray(o.also) && o.also.includes(sig(x)))); };

  // mine: waiting for you. theirs: waiting for your partner. ready: you both said yes.
  function state(x) {
    if (x.aside) return 'aside';
    const a = said(x, Marks.me()), b = said(x, Marks.partner());
    if (a && b) return 'ready';
    if (x.forced && x.forced.sig === sig(x)) return 'ready';
    return b ? 'mine' : a ? 'theirs' : 'draft';
  }
  const forced = x => state(x) === 'ready' && !(said(x, Marks.me()) && said(x, Marks.partner()));
  const waiting = side => Shared.planAll().filter(x => (!side || Shared.sideOfPost(x) === side) && state(x) === 'mine');
  // Photos that can't be used any more: the client bought them, you agreed not to use them, or they're gone.
  const lost = x => x.rels.filter(r => { const i = App.S.relIndex.get(r); return i == null || App.S.photos[i].dnp || Marks.voteState('photo', r) === 'final'; });

  // ---------- history ----------
  const log = x => (x.log || []).slice().sort((a, b) => (a.at || '').localeCompare(b.at || ''));
  const versions = x => log(x).filter(e => e.v);
  const KEEP = 6;
  function entry(x, what, extra = {}) {
    const all = [...log(x), { id: Shared.newId(), at: new Date().toISOString(), by: Marks.me(), do: what, ...extra }];
    // Old versions take room in a file both Macs share: keep the last few, and forget the rest.
    let v = all.filter(e => e.v).length;
    return all.map(e => (e.v && v-- > KEEP ? { ...e, v: undefined } : e)).slice(-30);
  }
  const snap = x => ({ ...Object.fromEntries(CONTENT.filter(k => x[k] !== undefined).map(k => [k, x[k]])), ...(choices(x).length ? { caps: choices(x), cap: x.cap } : {}) });

  // What's different, in words: "changed the cover, added 2 photos".
  function changes(a, b) {
    const out = [], n = k => App.plural(k, 'photo');
    if (toOf(a) !== toOf(b)) out.push(`moved it to ${labelOf(b)}`);
    const plus = b.rels.filter(r => !a.rels.includes(r)).length, minus = a.rels.filter(r => !b.rels.includes(r)).length;
    const kept = l => l.filter(r => a.rels.includes(r) && b.rels.includes(r)).join('|'), order = kept(a.rels) !== kept(b.rels), cover = a.rels[0] !== b.rels[0];
    if (cover || order) out.push(!cover ? 'changed the order' : order ? 'picked a new cover and order' : 'changed the cover');
    if (plus) out.push(`added ${n(plus)}`);
    if (minus) out.push(`took out ${n(minus)}`);
    if (!same(a, b, 'look') || !same(a, b, 'crops')) out.push('changed the crop');
    const had = capTexts(a), caps = choices(b), ids = new Set((a.caps || []).map(c => c.id)), fresh = caps.filter(c => !ids.has(c.id) && !had.has(full(c.text))).length, word = placeOf(b) === 'instagram' ? 'caption' : 'text';
    if (fresh && caps.length > 1) out.push(`gave ${caps.length} ${word}s to pick from`);
    else if (!same(a, b, 'caption')) out.push(a.caps && had.has(full(b.caption)) ? `picked another ${word}` : `changed the ${word}`);
    if (!same(a, b, 'title')) out.push('changed the title');
    if (!same(a, b, 'board')) out.push('changed the board');
    if (!same(a, b, 'link') || !same(a, b, 'button')) out.push('changed the link');
    if (['kind', 'start', 'end', 'code'].some(k => !same(a, b, k))) out.push('changed the offer or event');
    if (!same(a, b, 'alts')) out.push('changed the alt text');
    return out;
  }
  const list = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
  const DID = { pitch: 'pitched it', back: 'pitched it back', ok: 'approved it', pass: 'passed on it', bring: 'brought it back', forced: 'chose to post it without approval' };
  const told = e => `${Marks.nameOf(e.by)} ${DID[e.do] || e.do}${e.what && e.what.length ? `: ${list(e.what)}` : ''}`;
  // The note that came with the latest pitch.
  const lastNote = x => { const e = log(x).filter(y => /^(pitch|back|pass)$/.test(y.do)).pop(); return e && e.note ? e : null; };
  // One line about where a post stands.
  function status(x) {
    const st = state(x), P = Marks.nameOf(Marks.partner()), l = log(x), last = l[l.length - 1], when = last ? ` ${App.ago(last.at)}` : '';
    const pitched = l.filter(e => e.do === 'pitch' || e.do === 'back').pop();
    if (st === 'aside') return `${Marks.nameOf(x.aside.by)} set this aside ${App.ago(x.aside.at)}`;
    if (st === 'ready') return forced(x) ? 'Not approved by both of you' : 'You both said yes';
    if (st === 'mine') return pitched ? `${P} ${pitched.do === 'back' ? 'pitched it back' : 'pitched this'} ${App.ago(pitched.at)}${pitched.what && pitched.what.length ? `: ${list(pitched.what)}` : ''}` : `${P} said yes`;
    if (st === 'theirs') return `You pitched this${when}`;
    if (!toOf(x)) return `Added by ${Marks.nameOf(x.by)} ${App.ago(x.at)}. Pick where it’s going.`;
    if (pitched) return `Changed since ${pitched.by === Marks.me() ? 'you' : Marks.nameOf(pitched.by)} pitched it, not pitched back yet`;
    return `${x.ed && x.ed !== Marks.me() ? `${Marks.nameOf(x.ed)} is working on this` : 'Not pitched yet'}`;
  }

  // ---------- saving ----------
  // A draft nobody has pitched picks up both names, if it was named before 1.028. Pitched posts stay as they were.
  const named = x => (x && !log(x).length && !Object.keys(x.ok || {}).length ? Weekly.bothNames(x) : x);
  const get = id => named(Shared.planAll().find(x => x.id === id)) || null;
  // Puts one post in the list (or changes it). With a label it can be undone.
  async function put(x, label) {
    const before = get(x.id);
    await Shared.postPut(x);
    if (label) Undo.push(label, () => (before ? Shared.postPut(before) : Shared.postGone(x.id)), () => Shared.postPut(x));
    return get(x.id) || x;
  }
  const now = () => new Date().toISOString();
  const fresh = p => ({ id: Shared.newId(), side: App.mode(), name: '', to: '', by: Marks.me(), at: now(), ...p });

  // Your yes, sent to the other person. If they already said yes to exactly this, it's ready.
  function pitch(x, note = '', label = 'pitched a post') {
    const v = versions(x).pop(), back = !!v && v.by !== Marks.me();
    const many = choices(x).length, e = { do: back ? 'back' : 'pitch', note: note.trim() || undefined, what: v ? changes(v.v, x) : many ? [`gave ${many} ${placeOf(x) === 'instagram' ? 'captions' : 'texts'} to pick from`] : undefined, v: snap(x) };
    // With more than one caption the other person always gets to pick, even when their own is one of them.
    return put({ ...x, ed: Marks.me(), aside: null, forced: null, ok: { ...(many ? {} : x.ok || {}), [Marks.me()]: yes(x, true) }, log: entry(x, e.do, e) }, label);
  }
  // The caption that was picked is the one. The others stay in the history.
  const approve = (x, note = '') => put({ ...x, ...(x.caps ? { caps: null, cap: null } : {}), ok: { ...(x.ok || {}), [Marks.me()]: yes(x) }, log: entry(x, 'ok', { note: note.trim() || undefined }) }, 'approved a post');
  const pass = (x, note = '') => put({ ...x, aside: { by: Marks.me(), at: now() }, log: entry(x, 'pass', { note: note.trim() || undefined }) }, 'set a post aside');
  const bring = x => put({ ...x, aside: null, log: entry(x, 'bring') }, 'brought a post back');
  const force = x => put({ ...x, forced: { by: Marks.me(), at: now(), sig: sig(x) }, log: entry(x, 'forced') }, 'skipped approval');
  const setWhen = (x, date, time) => put({ ...x, date: date || null, time: (date && time) || null }, date ? 'changed a post’s date' : 'took a post off the calendar');
  async function remove(x) {
    await Shared.postGone(x.id);
    Undo.push('removed a post', () => Shared.postPut(x), () => Shared.postGone(x.id));
  }
  // Posted: its photos count as used in that place, and it leaves the list. One ⌘Z brings back both.
  async function posted(x, date) {
    const t = T(x), before = await bh.usedRaw(), piece = x.name || t.label;
    await bh.usedLog(t.where, piece, x.rels, date);
    const after = await bh.usedRaw();
    if (after === before) throw new Error('it wasn’t saved');
    App.markUsedAs(x.rels, t.where, piece, date);
    await Shared.postGone(x.id);
    const used = async (to, from) => App.setUsed(await bh.usedRestore(to, from));
    Undo.push('marked a post as posted', async () => { await used(before, after); await Shared.postPut(x); }, async () => { await used(after, before); await Shared.postGone(x.id); });
  }

  // Used counts per place: a photo that's a pin can still be a good Instagram post.
  const usedOn = (rel, place) => (App.S.used[rel] || []).some(u => {
    const w = (u.where || '').toLowerCase();
    if (place === 'pinterest' || place === 'google') return w === place;
    return !/pinterest|google|story|website|blog/.test(w);
  });
  const placeOfUse = w => (/pinterest/i.test(w) ? 'pinterest' : /google/i.test(w) ? 'google' : /instagram/i.test(w) ? 'instagram' : '');

  // ---------- dates ----------
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => ymd(new Date());
  const clock = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'AM' : 'PM'}`; };
  const day = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(d.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}) });
  const when = x => (x.date ? `${day(x.date)}${x.time ? ' · ' + clock(x.time) : ''}` : '');
  // Posts with a date first, in date order; then the rest in the order you put them.
  const byDate = l => l.map((x, k) => ({ x, k })).sort((a, b) => (a.x.date || '9').localeCompare(b.x.date || '9') || (a.x.time || '99').localeCompare(b.x.time || '99') || a.k - b.k).map(y => y.x);

  const vendorsOf = x => Vendors.ofShoots((x.rels || []).map(r => App.S.relIndex.get(r)).filter(i => i != null).map(i => App.S.shoots[App.S.photos[i].s]));

  // ---------- a last look before it goes out ----------
  // [{ bad, text }]: bad ones should be fixed first, the others are just worth knowing.
  function checks(x) {
    const out = [], to = toOf(x), cap = (x.caption || '').trim(), say = (text, bad) => out.push({ text, bad: !!bad });
    const gone = lost(x).length;
    if (gone) say(`${App.plural(gone, 'photo')} can’t be used any more. Take ${gone === 1 ? 'it' : 'them'} out in Photos.`, true);
    const tags = (cap.match(/#[\p{L}\p{N}_]+/gu) || []).length;
    if (to === 'post') {
      if (!cap) say('No caption yet');
      if (cap.length > 2200) say(`The caption is ${(cap.length - 2200).toLocaleString()} characters too long`, true);
      if (tags > 5) say(`${tags} hashtags. Five or fewer is best.`);
      const owed = cap ? Vendors.missing(cap, vendorsOf(x)) : [];
      if (owed.length) say(`Not credited: ${list(owed.map(v => (v.ig ? '@' + v.ig : v.name)))}`);
    }
    if (to === 'pin') {
      if (!(x.title || '').trim()) say('No title. Pinterest search relies on it.');
      if ((x.title || '').length > 100) say('The title is over 100 characters', true);
      if (cap.length > 800) say('The description is over 800 characters', true);
      if (!(x.link || '').trim()) say('No link, so the pin can’t send anyone to your website');
      if (!(x.board || '').trim()) say('No board picked');
    }
    if (to === 'google') {
      if (!cap) say('Google posts need some text', true);
      if (cap.length > 1500) say('The text is over 1,500 characters', true);
      if (/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]?\d{4}|\S+@\S+\.\w+|(^|\s)@\w+/.test(cap)) say('Google may reject posts with a phone number, email or @name in the text. Use the button.', true);
      if (tags) say('Google posts don’t need hashtags');
      if (x.kind === 'offer' || x.kind === 'event') {
        if (!(x.title || '').trim()) say(`The ${x.kind} needs a title`, true);
        if (!x.start || !x.end) say(`The ${x.kind} needs a start and end date`, true);
        else if (x.end < x.start) say('It ends before it starts', true);
      }
      if (x.kind !== 'offer' && x.button && !['none', 'call'].includes(x.button) && !(x.link || '').trim()) say('The button needs a link', true);
    }
    if ((x.link || '').trim() && !/^https?:\/\/\S+\.\S+$/.test(x.link.trim())) say('The link should start with https://', true);
    return out;
  }
  // Everything there is to copy and paste, as it goes into caption.txt.
  function words(x) {
    const t = v => (v || '').trim(), L = (k, v) => (t(v) ? `${k}\n${t(v)}\n\n` : ''), to = toOf(x);
    if (to === 'pin') return `${L('Title', x.title)}${L('Description', x.caption)}${L('Link', x.link)}${L('Board', x.board)}`.trim();
    if (to === 'google') return `${L('Title', x.kind && x.kind !== 'update' ? x.title : '')}${L('Text', x.caption)}${x.start ? L('Dates', `${x.start} to ${x.end || ''}`) : ''}${L('Offer code', x.kind === 'offer' ? x.code : '')}${x.kind !== 'offer' && x.button && x.button !== 'none' ? L('Button', BUTTONS[x.button]) : ''}${L('Link', x.link)}`.trim();
    return `${t(x.caption)}${t(x.link) ? `\n\nLink\n${t(x.link)}` : ''}`.trim();
  }

  window.Posts = { choices, withCap, newCaps, MAX_CAPS, named, TO, PLACES, BUTTONS, CONTENT, T, toOf, placeOf, labelOf, sig, same, state, forced, waiting, lost, log, versions, lastNote, told, status, changes,
    get, put, fresh, pitch, approve, pass, bring, force, setWhen, remove, posted, usedOn, placeOfUse, ymd, today, clock, day, when, byDate, checks, words, list, vendorsOf };
})();
  Posts = window.Posts;
  // ---------- weekly.js
// This week's posts: three finished posts waiting every Monday, made from photos you both love (4 stars
// or more from each of you) that haven't been used. Pitch one to your partner, swap it for
// another idea, or skip it. Both Macs see the same three: once anyone has opened
// them they're kept with the post plan (_Selects/_plan.json), one set for each side of the business.
(function () {
  const HOW_MANY = 3, MAX_PHOTOS = 8, MIN_PHOTOS = 3, REST_DAYS = 90;
  const S = () => App.S;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function monday() { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); }
  const key = () => 'week:' + App.mode();
  const forIG = x => !/pinterest|google/.test(Posts.placeOf(x)); // a pin doesn't use a photo up for Instagram

  // ---------- which shoots have a post in them ----------
  // Only photos that are fine to use, never used, not planned, and with no "Don't use" vote from either.
  function ideas(leaveOut) {
    const st = S(), planned = new Set(), plannedShoots = new Set(), passed = Shared.passed(), by = new Map();
    for (const x of Shared.planAll()) if (forIG(x)) for (const rel of x.rels) { planned.add(rel); const i = st.relIndex.get(rel); if (i != null) plannedShoots.add(st.photos[i].s); }
    const rested = d => d && (Date.now() - new Date(d + 'T12:00:00')) / 864e5 < REST_DAYS;
    st.photos.forEach((p, i) => {
      if (p.dnp || Posts.usedOn(p.rel, 'instagram') || planned.has(p.rel)) return;
      const a = Marks.mine(p.rel), b = Marks.theirs(p.rel);
      if (a < 4 && b < 4) return;
      // Never a photo one of you rated low, even if the other loves it.
      if ((a && a < 3) || (b && b < 3)) return;
      const s = st.shoots[p.s];
      if (s.dnp || s.clientOwned || App.modeOf(s.type) !== App.mode() || leaveOut.has(s.folder) || plannedShoots.has(p.s) || rested(passed[s.folder])) return;
      if (Marks.voteState('photo', p.rel) || Marks.voteState('shoot', s.folder)) return;
      if (!by.has(p.s)) by.set(p.s, { both: [], one: [] });
      by.get(p.s)[a >= 4 && b >= 4 ? 'both' : 'one'].push(i);
    });
    const season = Suggest.nowSeason(), out = [];
    for (const [si, g] of by) {
      // Photos you both love make the post. If there are only one or two, photos one of you loves fill it up.
      const idxs = g.both.length >= MIN_PHOTOS ? g.both : [...g.both, ...g.one];
      if (idxs.length < MIN_PHOTOS) continue;
      const s = st.shoots[si], last = st.usedShoots.get(si), inSeason = s.season === season;
      const rels = Suggest.pick(idxs, Math.min(MAX_PHOTOS, idxs.length), true);
      if (rels.length < MIN_PHOTOS) continue;
      const both = rels.filter(i => g.both.includes(i)).length;
      const stars = rels.reduce((t, i) => t + Marks.mine(st.photos[i].rel) + Marks.theirs(st.photos[i].rel), 0) / rels.length;
      out.push({ si, s, rels, both, inSeason, last, place: Copy.placeName(s),
        sc: both / rels.length * 12 + Math.min(both, 5) + stars + (inSeason ? 6 : 0) - (last ? 8 : 0) });
    }
    return out.sort((a, b) => b.sc - a.sc || (b.s.date || '').localeCompare(a.s.date || '') || a.s.folder.localeCompare(b.s.folder));
  }
  // The next best idea that isn't like the ones already there: another couple, another kind of shoot, another place.
  function choose(n, have, leaveOut) {
    const left = ideas(leaveOut), got = [];
    const about = have.map(x => { const i = S().relIndex.get(x.rels[0]); const s = i != null && S().shoots[S().photos[i].s]; return s ? { s, place: Copy.placeName(s) } : null; }).filter(Boolean);
    while (got.length < n && left.length) {
      let best = 0, top = -1e9;
      left.forEach((c, k) => {
        const sc = c.sc - about.reduce((t, x) => t + (x.s.type === c.s.type ? 7 : 0) + (x.place && x.place === c.place ? 5 : 0) + (x.s.client && x.s.client === c.s.client ? 20 : 0), 0);
        if (sc > top) { top = sc; best = k; }
      });
      const [c] = left.splice(best, 1);
      about.push(c); got.push(make(c, have.concat(got).map(x => x.caption || '')));
    }
    return got;
  }
  function make(c, said) {
    const st = S(), s = c.s;
    const loved = c.both === c.rels.length ? `You both love ${c.both === 1 ? 'it' : `all ${c.both}`}` : c.both ? `${c.both} you both love, ${c.rels.length - c.both} one of you loves` : 'Loved by one of you';
    return {
      id: `${monday()}:${s.folder}`, // the same on both Macs, so opening them at the same time doesn't make six
      rels: c.rels.map(i => st.photos[i].rel),
      name: Copy.postName(s),
      why: [loved, c.inSeason ? `${s.season}, like now` : '', c.last ? `last used ${App.ago(c.last)}` : 'never used'].filter(Boolean).join(' · '),
      state: '',
      // `auto`: untouched so far, so vendors saved later can still be added.
      ...(t => ({ caption: t, auto: t }))(Copy.captionStarter(c.rels.map(i => ({ p: st.photos[i], s })), said, true)),
    };
  }

  // ---------- this week's set ----------
  const stored = () => { const w = Shared.week(key()); return w && w.of === monday() ? w : null; };
  let guess = null, timer = 0; // before anyone has opened them, just to show how many there are
  // Photos can stop being OK to use after a post was made: leave those out, and drop a post that's left too thin.
  // `planned`: photos you've put in the plan by hand since.
  const tidy = (x, planned) => ({ ...x, rels: x.rels.filter(r => { const i = S().relIndex.get(r); return i != null && !S().photos[i].dnp && !Posts.usedOn(r, 'instagram') && !Marks.voteState('photo', r) && !(planned && planned.has(r)); }) });
  // Ideas made before 1.028 only had the first name of whoever booked. Put the other one in, unless you've renamed it.
  function bothNames(x) {
    const i = S().relIndex.get(x.rels[0]), s = i != null && S().shoots[S().photos[i].s];
    const one = s && (s.client || '').split(/\s+/)[0], two = s && Copy.firstNames(s, ' and ');
    if (!s || !x.name || !/ and /.test(two) || x.name !== `${one} · ${App.typeName(s.type)}`) return x;
    const c = x.caption || '', was = c.startsWith(`${one} asked`) && c.includes(', and the answer was yes.');
    return { ...x, name: Copy.postName(s), caption: was ? c.replace(`${one} asked`, `${two} got engaged`).replace(', and the answer was yes.', '.') : c.startsWith(`${one}’s wedding day`) ? c.replace(one, two) : c.replace(` with ${one}.`, ` with ${two}.`) };
  }
  const credited = x => {
    if (x.auto == null || x.caption !== x.auto) return x;
    const t = Vendors.addTo(x.caption, Vendors.ofShoots(x.rels.map(r => S().shoots[S().photos[S().relIndex.get(r)].s])));
    return t === x.caption ? x : { ...x, caption: t };
  };
  function waiting(w) {
    const done = w.posts.filter(x => x.state).length, planned = new Set(Shared.planAll().filter(forIG).flatMap(x => x.rels));
    return w.posts.filter(x => !x.state).map(x => ({ x: bothNames(credited(tidy(x, planned))), min: Math.min(MIN_PHOTOS, x.rels.length) })).filter(y => y.x.rels.length >= Math.max(1, y.min)).map(y => y.x).slice(0, Math.max(0, HOW_MANY - done));
  }
  // The number next to Posts. Worked out when the app has a quiet moment, so it never slows anything down.
  function ready() {
    if (!S().data) return 0;
    const w = stored();
    if (w) return waiting(w).length;
    if (guess && guess.k === key() + monday()) return guess.n;
    if (!timer) timer = requestIdleCallback(() => {
      timer = 0;
      if (!S().data) return;
      guess = { k: key() + monday(), n: choose(HOW_MANY, [], new Set()).length };
      Sidebar.render(); Today.sync();
    }, { timeout: 4000 });
    return 0;
  }
  const dirty = () => { guess = null; };

  // Opening Posts is what fixes the three for the week. If there weren't enough before and you've
  // rated more since, the empty places fill up.
  async function load() {
    of = monday();
    let w = stored();
    const posts = w ? w.posts : [], live = w ? waiting(w).length : 0, done = posts.filter(x => x.state).length;
    const missing = HOW_MANY - done - live;
    if (missing > 0) {
      const gone = new Set(posts.map(folderOf).filter(Boolean).concat((w && w.out) || []));
      const more = choose(missing, posts.filter(x => x.state !== 'skip'), gone);
      if (more.length) { w = { of: monday(), posts: [...posts, ...more], out: (w && w.out) || [] }; await Shared.setWeek(key(), w); }
    }
    return w || { of: monday(), posts: [], out: [] };
  }
  const folderOf = x => { const i = S().relIndex.get(x.rels[0]); return i == null ? '' : S().shoots[S().photos[i].s].folder; };
  const current = () => stored() || { of: monday(), posts: [], out: [] };
  const patch = (id, p, label) => { const w = current(); return Shared.setWeek(key(), { ...w, posts: w.posts.map(x => (x.id === id ? { ...x, ...p } : x)) }, label); };

  // ---------- what you can do with one ----------
  async function approve(x) {
    x = tidy(x);
    // The post keeps the idea's id, so if you both pitch the same one it's one post you've both said yes to.
    const had = Posts.get(x.id);
    await Undo.batch('pitched a post', async () => {
      await Posts.pitch({ ...(had || Posts.fresh({ id: x.id })), to: 'post', rels: x.rels, name: x.name, caption: x.caption });
      await taken(x);
    });
  }
  const taken = x => patch(x.id, { state: 'ok' }, 'picked a post');
  async function swap(x) {
    const w = current(), out = [...new Set([...(w.out || []), folderOf(x)])];
    const gone = new Set([...w.posts.map(folderOf), ...out]);
    const [next] = choose(1, w.posts.filter(y => y.id !== x.id && y.state !== 'skip'), gone);
    if (!next) return false;
    await Shared.setWeek(key(), { ...w, out, posts: w.posts.map(y => (y.id === x.id ? next : y)) }, 'swapped a post');
    return true;
  }
  // Skipping also gives the shoot a rest, so it doesn't come right back next week.
  async function skip(x) {
    await Undo.batch('skipped a post', async () => {
      await Shared.pass(folderOf(x), ymd(new Date()));
      await patch(x.id, { state: 'skip' }, 'skipped a post');
    });
  }
  const setRels = (x, rels) => patch(x.id, { rels }, 'changed a post');
  const setCaption = (x, caption) => patch(x.id, { caption });

  // The app was left open into a new week: Posts needs its new three.
  let of = '';
  const turned = () => { const m = monday(), t = of && of !== m; of = m; return t; };

  window.Weekly = { monday, bothNames, turned, ready, dirty, load, current, waiting: () => waiting(current()), approve, taken, swap, skip, setRels, setCaption, count: HOW_MANY };
})();
  Weekly = window.Weekly;

  // ---------- progress.js
  const Progress = (() => {
  const DAY = 864e5, n = (k, w) => App.plural(k, w);
  const STAGES = {
    raws: ['Waiting for favorites', 'RAWs are up, the client is picking'],
    edit: ['Editing', 'Favorites are in'],
    check: ['Ready to check', 'Every favorite has an edit'],
    approved: ['Approved', 'Not in the archive yet'],
    done: ['In the archive', ''],
  };
  const low = t => String(t || '').normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function sameClient(a, b) {
    if (!low(a) || !low(b)) return false;
    if (low(a) === low(b)) return true;
    const x = Copy.people(a), y = Copy.people(b);
    if (x.length < 2 && y.length < 2) return low(a).startsWith(low(b) + ' ') || low(b).startsWith(low(a) + ' ');
    if (x.length < 2 || y.length < 2) { const [one, two, full] = x.length < 2 ? [x[0], y, a] : [y[0], x, b]; return low(full).split(' ').length < 3 && two.some(t => Names.same(one, t) >= 2); }
    const fit = (p, q) => Math.min(Names.same(p[0], q[0]), Names.same(p[1], q[1])) && Math.max(Names.same(p[0], q[0]), Names.same(p[1], q[1])) >= 2;
    return !!(fit(x, y) || fit(x, [y[1], y[0]]));
  }
  // The shoot in the archive a set of folders is from. The same couple can have an engagement and a wedding:
  // RAWs go up within weeks of the day, so an older shoot isn't the one.
  let days = { of: null, t: [] };
  function shootOf(client, made, raws) {
    const from = made - (raws ? 45 : 150) * DAY, to = made + 10 * DAY;
    const list = App.S.shoots;
    if (days.of !== list) days = { of: list, t: list.map(s => new Date(s.date + 'T12:00:00').getTime()) };
    let best = -1, at = 0;
    list.forEach((s, i) => {
      const t = days.t[i];
      if (t >= from && t <= to && t > at && (sameClient(s.client || s.name, client) || (s.fileClient && sameClient(s.fileClient, client)))) { best = i; at = t; }
    });
    return best;
  }
  function stagesOf(found) {
    const off = Shared.progressOff(), groups = [], all = found.slice().sort((a, b) => a.made - b.made);
    for (const x of all) {
      const g = groups.find(y => Math.abs(y.made - x.made) < 150 * DAY && sameClient(y.client, x.client));
      if (g) g.f.push(x); else groups.push({ client: x.client, made: x.made, f: [x] });
    }
    const list = groups.map(g => {
      const raws = g.f.filter(x => x.at === 'raws'), edit = g.f.filter(x => x.at === 'edit'), done = g.f.filter(x => x.at === 'done');
      const si = shootOf(g.client, g.made, raws.length > 0), s = App.S.shoots[si];
      const filed = !!s && (s.clientOwned || (s.count > 0 && !s.sneakOnly)), some = !!s && s.count > 0;
      const sent = new Map(edit.map(x => [x, Review.count(x.folder)]));
      const left = edit.filter(x => sent.get(x).fix || !(x.raws && x.done >= x.raws)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
      const full = done.filter(x => !x.sneak);
      const j = { client: s ? s.client || s.name : g.client, si, folders: g.f.map(x => x.folder), off: g.f.every(x => off[x.folder]), sneak: false, due: '', of: 0, done: 0 };
      const on = (stage, x, more) => Object.assign(j, { stage, at: x, last: x.last, since: x.made }, more);
      if (left.length) on('edit', left[0], { sneak: left[0].sneak, due: left[0].due, of: left[0].raws || 0, done: left[0].raws ? left[0].done : left[0].edits || 0, fix: sent.get(left[0]).fix });
      else if (edit.length) on('check', edit[0], { sneak: edit[0].sneak, due: edit[0].due, of: edit[0].raws, done: edit[0].done, back: sent.get(edit[0]).back });
      else if (filed) on('done', full[0] || done[0] || raws[0]);
      else if (full.length) on('approved', full[full.length - 1]);
      else if (raws.length) on('raws', raws[0], { of: raws[0].raws || 0, note: some ? 'Sneak peeks in the archive' : done.length ? 'Sneak peeks approved' : '' });
      else on(some ? 'done' : 'approved', done[done.length - 1], { sneak: true });
      return j;
    // Approved folders stay where they are for good, so old ones only mean the shoot is filed under another name.
    }).filter(j => !(j.stage === 'approved' && Date.now() - j.last > 120 * DAY) && !(j.stage === 'done' && Date.now() - j.last > 45 * DAY));
    const today = Posts.today(), rank = Object.keys(STAGES);
    list.forEach(j => { j.late = j.stage === 'edit' && j.due && j.due < today ? Math.round((new Date(today) - new Date(j.due)) / DAY) : 0; });
    list.sort((a, b) => rank.indexOf(a.stage) - rank.indexOf(b.stage) || (a.due || '9').localeCompare(b.due || '9') || (a.stage === 'raws' ? a.since - b.since : b.last - a.last));
    return list;
  }
  const ago = t => { const d = Math.floor((Date.now() - t) / DAY); return d < 1 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
  function dueText(j) {
    if (!j.due) return '';
    if (j.late) return `Due ${Posts.day(j.due)}, ${n(j.late, 'day')} late`;
    const d = Math.round((new Date(j.due) - new Date(Posts.today())) / DAY);
    return d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `Due ${Posts.day(j.due)}`;
  }
  const line = j => ({
    raws: [`${j.of ? `${j.of.toLocaleString()} RAWs, up ` : 'RAWs up '}${ago(j.since)}`, j.note],
    edit: [dueText(j), j.fix ? `${n(j.fix, 'photo')} ${j.fix === 1 ? 'needs' : 'need'} changes` : '', j.of ? `${j.done} of ${j.of} done` : j.done ? `${n(j.done, 'edit')} so far` : 'No edits yet'],
    check: [j.back ? `${n(j.back, 'new version')} to look at` : `${n(j.done, 'photo')} edited`, dueText({ ...j, late: 0, due: j.due >= Posts.today() ? j.due : '' })],
    approved: [`Approved ${ago(j.last)}`],
    done: [App.S.shoots[j.si] ? n(App.S.shoots[j.si].count, 'photo') : ''],
  }[j.stage]).filter(Boolean);
  return { STAGES, sameClient, stagesOf, line };
  })();
  return { Copy, Who, Vendors, Suggest, Posts, Weekly, Progress };
};
