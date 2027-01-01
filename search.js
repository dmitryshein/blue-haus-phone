// Turns plain words ("fall proposal central park golden hour vertical") into filters.
(function () {
  const TYPES = {
    wedding: 'Wedding', weddings: 'Wedding', bride: 'Wedding', bridal: 'Wedding', elopement: 'Wedding',
    engagement: 'Engagement', engagements: 'Engagement', engaged: 'Engagement', 'e-session': 'Engagement', esession: 'Engagement',
    proposal: 'Proposal', proposals: 'Proposal', propose: 'Proposal', proposing: 'Proposal',
    family: 'Family', families: 'Family',
    portraits: 'Portraits', graduation: 'Portraits',
    headshot: 'Headshots', headshots: 'Headshots',
    event: 'Event', events: 'Event', party: 'Event',
    commercial: 'Commercial', brand: 'Commercial', branding: 'Commercial',
  };
  const SEASONS = { fall: 'Fall', autumn: 'Fall', winter: 'Winter', spring: 'Spring', summer: 'Summer' };
  const ORIENT = {
    vertical: 'vertical', tall: 'vertical', 'portrait orientation': 'vertical',
    horizontal: 'horizontal', landscape: 'horizontal', wide: null, square: 'square',
  };
  // Friendly words for tags. Each maps to one or more tags (any can match).
  const TAG_SYNONYMS = {
    ring: ['ring-closeup', 'ring-show', 'ring-box', 'ring-exchange'],
    rings: ['ring-closeup', 'ring-show', 'ring-box', 'ring-exchange'],
    'ring shot': ['ring-closeup', 'ring-show'],
    'ring close up': ['ring-closeup'],
    kneel: ['proposal-kneel'], kneeling: ['proposal-kneel'], 'one knee': ['proposal-kneel'], 'down on one knee': ['proposal-kneel'],
    'the moment': ['proposal-kneel', 'reaction'], 'yes moment': ['reaction'],
    kissing: ['kiss', 'first-kiss'], kisses: ['kiss'],
    hugging: ['hug'], embrace: ['hug'],
    laugh: ['laughing'], laughs: ['laughing'], smiling: ['laughing'],
    walk: ['walking'], 'hand in hand': ['holding-hands'],
    'nyc skyline': ['skyline'], 'city skyline': ['skyline'], 'manhattan skyline': ['skyline'],
    'empire state': ['empire-state'], 'empire state building': ['empire-state'], esb: ['empire-state'],
    'world trade': ['one-wtc'], 'world trade center': ['one-wtc'], wtc: ['one-wtc'], 'freedom tower': ['one-wtc'],
    'chrysler building': ['chrysler'],
    bridges: ['bridge', 'brooklyn-bridge'],
    water: ['waterfront', 'pier'], river: ['waterfront', 'pier'],
    'yellow cab': ['taxi'], cab: ['taxi'],
    flowers: ['florals', 'bouquet', 'roses', 'spring-bloom'], flower: ['florals', 'bouquet', 'roses'],
    'cherry blossom': ['spring-bloom'], 'cherry blossoms': ['spring-bloom'], blossoms: ['spring-bloom'], blooms: ['spring-bloom'],
    'fall leaves': ['fall-foliage'], foliage: ['fall-foliage'], leaves: ['fall-foliage'], 'fall colors': ['fall-foliage'],
    snowy: ['snow'], 'winter wonderland': ['snow'],
    golden: ['golden-hour'], 'golden hour': ['golden-hour'], 'magic hour': ['golden-hour'],
    sunset: ['sunset', 'golden-hour'], 'sun flare': ['sun-flare'], flare: ['sun-flare'],
    'blue hour': ['blue-hour'], 'at night': ['night'], 'night time': ['night'], nighttime: ['night'],
    'black and white': ['black-white'], 'b&w': ['black-white'], bw: ['black-white'], monochrome: ['black-white'],
    'close up': ['closeup'], 'close-up': ['closeup'], closeups: ['closeup'], detail: ['details', 'closeup'],
    'wide shot': ['wide'], 'full body': ['wide'],
    sign: ['marry-me-sign'], 'marry me': ['marry-me-sign'], 'marry me sign': ['marry-me-sign'],
    petals: ['rose-petals'], 'string lights': ['string-lights'], 'christmas lights': ['holiday-lights'], christmas: ['holiday-lights'],
    dog: ['pet'], dogs: ['pet'], cat: ['pet'],
    speech: ['speech', 'toast'], toasts: ['toast'],
    'first dance': ['first-dance'], dance: ['dancing', 'first-dance'],
    'getting ready': ['getting-ready'], 'first look': ['first-look'],
    'wedding dress': ['dress', 'gown', 'white-dress'],
    tuxedo: ['tux'], suits: ['suit'], 'floral dress': ['floral-dress'], 'white dress': ['white-dress'],
    'black dress': ['black-dress'], 'colorful dress': ['colored-dress'], 'red dress': ['colored-dress'],
    kid: ['kids'], children: ['kids'], baby: ['kids'], pregnant: ['maternity'], bump: ['maternity'],
    group: ['group-photo', 'family-group'], team: ['group-photo'],
    staircase: ['stairs'], steps: ['stairs'], doors: ['doorway'], door: ['doorway'],
    rooftops: ['rooftop'], roof: ['rooftop'], train: ['subway'],
    beach: ['beach'], sand: ['beach'], ocean: ['beach', 'waterfront'],
    candid: ['candid'], posed: ['posed'],
  };
  const COLOR_WORDS = {};
  ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray'].forEach(c => { COLOR_WORDS[c] = ['family', c, c]; });
  Object.assign(COLOR_WORDS, {
    grey: ['family', 'gray', 'gray'], navy: ['family', 'blue', 'blue'], gold: ['family', 'yellow', 'yellow'],
    beige: ['family', 'white', 'white'], cream: ['family', 'white', 'white'], burgundy: ['family', 'red', 'red'], tan: ['family', 'brown', 'brown'],
    warm: ['mood', 'warm', 'warm tones'], 'warm tones': ['mood', 'warm', 'warm tones'], 'warm toned': ['mood', 'warm', 'warm tones'],
    cool: ['mood', 'cool', 'cool tones'], 'cool tones': ['mood', 'cool', 'cool tones'], 'cool toned': ['mood', 'cool', 'cool tones'],
    bright: ['mood', 'bright', 'bright & airy'], airy: ['mood', 'bright', 'bright & airy'], 'light and airy': ['mood', 'bright', 'bright & airy'], 'bright and airy': ['mood', 'bright', 'bright & airy'],
    dark: ['mood', 'moody', 'dark & moody'], moody: ['mood', 'moody', 'dark & moody'], 'dark and moody': ['mood', 'moody', 'dark & moody'],
    vibrant: ['mood', 'vibrant', 'vibrant'], colorful: ['mood', 'vibrant', 'vibrant'], saturated: ['mood', 'vibrant', 'vibrant'],
    muted: ['mood', 'muted', 'soft & muted'], soft: ['mood', 'muted', 'soft & muted'], pastel: ['mood', 'muted', 'soft & muted'], 'soft and muted': ['mood', 'muted', 'soft & muted'],
    'black and white': ['mood', 'bw', 'black & white'], 'b&w': ['mood', 'bw', 'black & white'], bw: ['mood', 'bw', 'black & white'], monochrome: ['mood', 'bw', 'black & white'],
  });
  let colorApi = null;

  const HERO_WORDS = new Set(['best', 'hero', 'heroes', 'favorite', 'favorites', 'favourite', 'portfolio', 'top', 'starred']);
  const STOP = new Set(['a', 'an', 'the', 'in', 'at', 'on', 'of', 'with', 'and', 'for', 'by', 'to', 'from', 'near', 'some', 'any',
    'photo', 'photos', 'pic', 'pics', 'picture', 'pictures', 'shot', 'shots', 'image', 'images', 'show', 'me', 'find', 'all',
    'nyc', 'ny', 'new', 'york', 'session', 'sessions', 'shoot', 'shoots', 'couple', 'couples', 'please', 'that', 'are', 'is', 'like']);
  const TIMES = {
    morning: h => h >= 5 && h < 11, afternoon: h => h >= 12 && h < 17, evening: h => h >= 17 && h < 21, midday: h => h >= 11 && h < 14,
  };

  // Not tags: worked out from what's known about each photo.
  // Low light: tagged as night, blue hour or candles, or taken after dark (New York, by month). One that's tagged
  // as daylight or comes out bright isn't. Sneak peeks: from a Sprout set with that name.
  const LOW = ['night', 'blue-hour', 'candles', 'sparklers'], DAY = ['daylight', 'sunny', 'golden-hour', 'sunset', 'overcast', 'backdrop', 'office'], DARK = [18, 18, 20, 20, 21, 21, 21, 21, 20, 19, 17, 17];
  const ABOUT = {
    low: p => {
      if (p.tags.some(t => LOW.includes(t))) return true;
      const m = +(shoots[p.s].date || '').slice(5, 7);
      return p.hour >= 0 && !!m && (p.hour >= DARK[m - 1] || p.hour < 5) && !p.tags.some(t => DAY.includes(t)) && !(colorApi && colorApi.match(p.rel, 'mood', 'bright'));
    },
    sneak: p => !!p.sneak,
  };
  const ABOUT_NAMES = { low: 'low light', sneak: 'sneak peeks' };
  const ABOUT_WORDS = { low: ['low li', 'low lig', 'low ligh', 'low light', 'lowlight', 'low-light', 'low lighting', 'dim light', 'after dark', 'in the dark'], sneak: ['sneak p', 'sneak pe', 'sneak pee', 'sneak peek', 'sneak peeks', 'sneakpeek', 'sneakpeeks', 'sneak-peek', 'sneak-peeks', 'sneak', 'sneaks', 'sneak peak', 'sneak peaks'] };

  let photos = [], shoots = [], phraseMap = new Map(), maxWords = 4, shootHay = [];

  function addPhrase(phrase, crit) {
    phrase = phrase.toLowerCase().trim();
    if (!phrase || phraseMap.has(phrase)) return;
    phraseMap.set(phrase, crit);
    maxWords = Math.max(maxWords, phrase.split(' ').length);
  }

  const labelTag = t => t.replace(/-/g, ' ');

  // What each shoot is found by. Done again when a name is added.
  function renamed() {
    shootHay = shoots.map(s => [s.type, s.client, s.area, s.location, s.borough, s.state, s.subtype, s.photographer, s.name, s.id, Vendors.hay(s.folder)]
      .join(' ').toLowerCase().replace(/[-_,]/g, ' '));
    rev++;
  }
  let rev = 0;

  function build(data) {
    photos = data.photos;
    shoots = data.shoots;
    phraseMap = new Map();
    renamed();

    Object.entries(ABOUT_WORDS).forEach(([k, l]) => l.forEach(w => addPhrase(w, { kind: 'about', value: k, label: ABOUT_NAMES[k] })));
    // Areas first: the longest, most specific names win.
    const areas = new Set();
    shoots.forEach(s => { if (s.area) areas.add(s.area); });
    [...areas].forEach(a => addPhrase(a, { kind: 'area', value: a, label: a }));

    const tags = new Set();
    photos.forEach(p => p.tags.forEach(t => tags.add(t)));
    (window.TAG_VOCAB || []).forEach(t => tags.add(t));
    tags.forEach(t => {
      addPhrase(labelTag(t), { kind: 'tag', value: [t], label: labelTag(t) });
      addPhrase(t, { kind: 'tag', value: [t], label: labelTag(t) });
    });
    // Colors and moods (before tag synonyms so "black and white" means the look, not only the tag).
    Object.entries(COLOR_WORDS).forEach(([w, [ck, v, label]]) => addPhrase(w, { kind: 'color', ck, value: v, label }));
    Object.entries(TAG_SYNONYMS).forEach(([w, ts]) => addPhrase(w, { kind: 'tag', value: ts, label: w }));
    // Types added in the app (e.g. "Rehearsal Dinner") come first so their words win.
    (data.customTypes || []).forEach(t => {
      [t.name, t.plural, ...(t.words || [])].forEach(w => w && addPhrase(w, { kind: 'type', value: t.name, label: t.name }));
    });
    Object.entries(TYPES).forEach(([w, t]) => addPhrase(w, { kind: 'type', value: t, label: t }));
    Object.entries(SEASONS).forEach(([w, s]) => addPhrase(w, { kind: 'season', value: s, label: s }));
    Object.entries(ORIENT).forEach(([w, o]) => { if (o) addPhrase(w, { kind: 'orient', value: o, label: o }); });
    Object.keys(TIMES).forEach(w => addPhrase(w, { kind: 'time', value: w, label: w }));
    // Your own labels ("Good for Instagram") come before Claude's tags so their words win.
    (data.labelDefs || []).forEach(l => addPhrase(l.name, { kind: 'label', value: l.id, label: l.name }));
    HERO_WORDS.forEach(w => addPhrase(w, { kind: 'hero', value: true, label: 'Top of the top' }));
    for (let y = 2018; y <= new Date().getFullYear() + 1; y++) addPhrase(String(y), { kind: 'year', value: String(y), label: String(y) });
  }

  function parse(q) {
    const words = q.toLowerCase().replace(/[^\p{L}\p{N}&'\- ]+/gu, ' ').split(/\s+/).filter(Boolean);
    const crits = [];
    for (let i = 0; i < words.length;) {
      let hit = null, len = 0;
      for (let n = Math.min(maxWords, words.length - i); n >= 1; n--) {
        const ph = words.slice(i, i + n).join(' ');
        if (phraseMap.has(ph)) { hit = phraseMap.get(ph); len = n; break; }
        // allow plural "skylines", "bridges" etc.
        if (n === 1 && ph.endsWith('s') && phraseMap.has(ph.slice(0, -1))) { hit = phraseMap.get(ph.slice(0, -1)); len = 1; break; }
      }
      if (hit) {
        crits.push({ ...hit, text: words.slice(i, i + len).join(' ') });
        i += len;
      } else {
        if (!STOP.has(words[i])) crits.push({ kind: 'text', value: words[i], label: `“${words[i]}”`, text: words[i] });
        i++;
      }
    }
    // Merge duplicates of the same kind where it makes sense (e.g. two types → either).
    return crits;
  }

  // filters: {types:Set, seasons:Set, orient, years:Set, hero, showDnp, shoot}
  function run(query, filters) {
    const crits = parse(query || '');
    const byKind = k => crits.filter(c => c.kind === k);
    const qTypes = new Set(byKind('type').map(c => c.value));
    const qSeasons = new Set(byKind('season').map(c => c.value));
    const qYears = new Set(byKind('year').map(c => c.value));
    const qOrient = byKind('orient').map(c => c.value);
    const qAreas = byKind('area').map(c => c.value.toLowerCase());
    const qTags = byKind('tag');
    const qText = byKind('text').map(c => c.value);
    const qTimes = byKind('time').map(c => TIMES[c.value]);
    const qHero = byKind('hero').length > 0;
    const qColor = byKind('color');
    const qLabels = byKind('label').map(c => c.value);
    const qAbout = [...new Set([...byKind('about').map(c => c.value), ...(filters.about || [])])].map(k => ABOUT[k]);

    const out = [];
    let hiddenDnp = 0;
    const shootOk = shoots.map((s, i) => {
      if (filters.shoot != null && filters.shoot !== i) return false;
      if (filters.within && !filters.within.shoots.has(i)) return false;
      if (filters.allowed && !filters.allowed[i]) return false;
      if (filters.when && !onThisDay(s.date, filters.when)) return false;
      if (filters.types.size && !filters.types.has(s.type)) return false;
      if (qTypes.size && !qTypes.has(s.type)) return false;
      if (filters.seasons.size && !filters.seasons.has(s.season)) return false;
      if (qSeasons.size && !qSeasons.has(s.season)) return false;
      if (filters.years.size && !filters.years.has(s.year)) return false;
      if (qYears.size && !qYears.has(s.year)) return false;
      if (qAreas.length && !qAreas.every(a => (s.area || '').toLowerCase() === a || shootHay[i].includes(a))) return false;
      return true;
    });

    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      if (!shootOk[p.s]) continue;
      const orient = filters.orient || qOrient[0];
      if (orient && p.o !== orient) continue;
      if ((filters.hero || qHero) && !p.hero) continue;
      if (qTimes.length && !qTimes.every(f => p.hour >= 0 && f(p.hour))) continue;
      if (qAbout.length && !qAbout.every(f => f(p))) continue;
      let score = 0, ok = true;
      for (const c of qTags) {
        const has = c.value.some(t => p.tags.includes(t));
        // A place word can also match the shoot's location text ("Brooklyn Bridge Park").
        const inPlace = !has && shootHay[p.s].includes(c.text);
        if (!has && !inPlace) { ok = false; break; }
        score += has ? 2 : 1;
      }
      if (!ok) continue;
      for (const c of qColor) {
        const isBw = c.ck === 'mood' && c.value === 'bw';
        const m = colorApi ? colorApi.match(p.rel, c.ck, c.value) : 0;
        if (!m && !(isBw && p.tags.includes('black-white'))) { ok = false; break; }
        score += 2 + m * 3;
      }
      if (!ok) continue;
      if (qText.length) {
        const hay = shootHay[p.s] + ' ' + p.tags.join(' ') + ' ' + p.file.toLowerCase();
        if (!qText.every(t => hay.includes(t))) continue;
      }
      // Client-owned shoots stay hidden unless asked for, or when browsing that one shoot.
      // "Don't use" shoots stay out of sight unless asked for, or when browsing that one shoot.
      if (p.dnp && !filters.showDontUse && filters.shoot == null) continue;
      if (filters.keep && !filters.keep(p)) continue;
      if (qLabels.length && !(filters.hasLabel && qLabels.every(id => filters.hasLabel(p.rel, id)))) continue;
      if (filters.labels && filters.labels.size && !(filters.hasLabel && [...filters.labels].every(id => filters.hasLabel(p.rel, id)))) continue;
      if (filters.boost) score += filters.boost(p);
      if (p.hero) score += 3;
      out.push({ i, score });
    }

    const date = i => shoots[photos[i].s].date || '';
    if (filters.sort === 'oldest') out.sort((a, b) => date(a.i).localeCompare(date(b.i)) || a.i - b.i);
    else if (filters.sort === 'newest') out.sort((a, b) => date(b.i).localeCompare(date(a.i)) || a.i - b.i);
    else out.sort((a, b) => b.score - a.score || date(b.i).localeCompare(date(a.i)) || a.i - b.i);

    return { results: out.map(r => r.i), crits, hiddenDnp };
  }

  // "On this day" / "This week": same calendar days in earlier years (this week = 3 days either side).
  function onThisDay(date, when) {
    if (!date) return false;
    const [y, m, d] = date.split('-').map(Number);
    const now = new Date();
    if (!y || y >= now.getFullYear()) return false;
    const a = new Date(now.getFullYear(), m - 1, d), b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let diff = Math.abs(Math.round((a - b) / 864e5));
    diff = Math.min(diff, 365 - diff);
    return when === 'day' ? diff === 0 : diff <= 3;
  }

  // Tag counts, optionally only over photos that pass keep(photo).
  function suggestions(keep) {
    const count = new Map();
    photos.forEach(p => { if (!keep || keep(p)) p.tags.forEach(t => count.set(t, (count.get(t) || 0) + 1)); });
    return count;
  }

  // Groups for the tag browser, following TAG_VOCAB.md. Anything else lands in "Other".
  const TAG_GROUPS = [
    ['Moments', 'proposal-kneel reaction emotional ring-exchange ring-show ring-closeup ring-box kiss forehead-touch hug dip lift twirl walking holding-hands laughing candid posed sitting couple-portrait'],
    ['Wedding day', 'getting-ready dress shoes first-look ceremony vows first-kiss recessional cocktail-hour toast speech first-dance dancing cake exit sparklers bridal-party guests'],
    ['Details', 'details florals bouquet roses champagne candles rose-petals marry-me-sign string-lights holiday-lights picnic'],
    ['People & work', 'solo family-group kids maternity pet headshot group-photo speaker crowd performance singing product backdrop office stage'],
    ['Landmarks', 'skyline empire-state one-wtc chrysler brooklyn-bridge colgate-clock city-hall'],
    ['Places', 'bridge pier waterfront park trees street crosswalk taxi brownstone architecture arch doorway stairs fountain bench rooftop subway restaurant cafe bar neon-sign indoor venue studio piano beach garden church snow'],
    ['Season look', 'spring-bloom summer-green fall-foliage winter-bare'],
    ['Light', 'golden-hour sunset blue-hour night daylight sunny overcast backlit sun-flare flash bokeh black-white'],
    ['Framing', 'wide medium closeup'],
    ['Wardrobe', 'white-dress gown floral-dress black-dress colored-dress suit tux casual'],
  ].map(([name, list]) => [name, list.split(' ')]);

  function tagGroups(keep) {
    const counts = suggestions(keep);
    const seen = new Set();
    const groups = TAG_GROUPS.map(([name, tags]) => {
      tags.forEach(t => seen.add(t));
      return { name, tags: tags.filter(t => counts.get(t)).map(t => ({ tag: t, label: labelTag(t), n: counts.get(t) })) };
    });
    const other = [...counts.keys()].filter(t => !seen.has(t)).sort().map(t => ({ tag: t, label: labelTag(t), n: counts.get(t) }));
    if (other.length) groups.push({ name: 'Other', tags: other });
    return groups.filter(g => g.tags.length);
  }

  window.Search = { ABOUT, ABOUT_NAMES, renamed, rev: () => rev, build, run, parse, suggestions, labelTag, tagGroups, onThisDay, setColors: api => { colorApi = api; } };
})();
