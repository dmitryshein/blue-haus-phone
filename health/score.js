(function () {
  const GOLD = 95, GREEN = 80, YELLOW = 60;
  const num = (x) => { if (x === null || x === undefined || x === '') return null; const n = Number(x); return Number.isFinite(n) ? n : null; };
  const statusOf = (s) => s == null ? 'unchecked' : s >= GOLD ? 'golden' : s >= GREEN ? 'green' : s >= YELLOW ? 'yellow' : 'red';
  window.hubStatusOf = statusOf;
  window.hubColor = (st) => ({ golden: 'var(--hub-gold)', green: 'var(--color-ok)', yellow: 'var(--hub-yellow)', red: 'var(--hub-low)' })[st] || 'var(--color-fg-muted)';
  window.hubInk = (st) => ({ golden: 'var(--hub-gold-ink)', yellow: 'var(--hub-yellow-ink)', red: 'var(--hub-low-ink)' })[st] || window.hubColor(st);
  window.hubWord = (st) => ({ golden: '★ golden', green: 'healthy', yellow: 'getting there', red: 'room to grow', unchecked: 'not checked', stale: 'ready for a new check' })[st] || st;

  function scoreOf(m, v) {
    if (v == null) return null;
    if (m.better === 'rating') return Math.max(0, Math.min(100, v / 5 * 100));
    const t = num(m.target);
    if (t == null) return null;
    if (m.better === 'lower') {
      if (v <= t) return 100;
      const c = num(m.ceiling);
      if (c != null && c > t) return Math.max(0, (c - v) / (c - t) * 100);
      return v > 0 ? t / v * 100 : 100;
    }
    const f = num(m.floor) || 0;
    if (t <= f) return null;
    return Math.max(0, Math.min(100, (v - f) / (t - f) * 100));
  }
  window.hubScoreOf = scoreOf;

  const byDate = (a, b) => String(a.date).localeCompare(String(b.date)) || String(a.at || '').localeCompare(String(b.at || ''));
  const isActive = (x) => x.active !== false && x.active !== 'false';
  const noon = (d) => Date.parse(String(d) + 'T12:00:00Z');
  window.hubByDate = byDate;

  // A monthly goal, cut down to the day of the month the number was read on.
  function paceGoal(target, date) {
    const [y, mo, d] = String(date).split('-').map(Number), len = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    return Math.round(target * Math.min(d, len) / len);
  }

  // Every active metric as it stood on one day: the readings up to that day that were still recent then.
  function snapshot(metrics, readings, day, now) {
    return metrics.filter(isActive).map((m) => {
      const rs = readings.filter((r) => r.metric === m.id && num(r.value) != null && String(r.date) <= day).sort(byDate);
      const cad = num(m.cadence_days) || 30;
      const fresh = rs.filter((r) => (now - noon(r.date)) / 86400000 <= cad * 1.5);
      let latest = null, date = null, prev = null, prev_date = null;
      if (m.better === 'rating') {
        const byP = {};
        fresh.forEach((r) => { byP[r.by || 'someone'] = r; });
        const vals = Object.values(byP);
        if (vals.length) {
          latest = Math.round(vals.reduce((s, r) => s + num(r.value), 0) / vals.length * 10) / 10;
          date = vals.map((r) => r.date).sort().pop();
        }
      } else if (fresh.length) {
        const l = fresh[fresh.length - 1];
        latest = num(l.value); date = l.date;
        const p = rs.filter((r) => r.date < l.date).pop();
        if (p) { prev = num(p.value); prev_date = p.date; }
      }
      const goal = m.pace === 'month' && date && num(m.target) != null ? paceGoal(num(m.target), date) : null;
      const s = scoreOf(goal == null ? m : { ...m, target: goal }, latest);
      const score = s == null ? null : Math.round(s);
      const status = score == null && rs.length && (num(m.target) != null || m.better === 'rating') ? 'stale' : statusOf(score);
      return { id: m.id, area: m.area, name: m.name, kind: m.kind, unit: m.unit || '', target: num(m.target), pace_target: goal, better: m.better || 'higher',
        latest, date, prev, prev_date, score, status, last_ever: rs.length ? rs[rs.length - 1].date : null, weight: num(m.weight) || 1, order: num(m.order) || 0 };
    }).sort((a, b) => a.order - b.order);
  }
  const wavg = (xs) => xs.length ? Math.round(xs.reduce((t, x) => t + x.score * x.weight, 0) / xs.reduce((t, x) => t + x.weight, 0)) : null;
  const localToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  window.hubToday = localToday;

  // Every place we're listed as it stood on one day, in the same shape as a metric.
  const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / 86400000);
  function listingSnap(listings, listingUpdates, day) {
    return listings.filter((l) => isActive(l) && l.status !== 'planned').map((l) => {
      const ups = listingUpdates.filter((u) => u.listing === l.id && String(u.date) <= day).sort(byDate);
      const last = ups.length ? ups[ups.length - 1] : null;
      const every = num(l.days) || num(l.suggested) || 90;
      const since = last ? daysBetween(last.date, day) : null;
      const score = last ? Math.round(Math.max(0, Math.min(100, 100 - (since - every) / every * 100))) : null;
      return { id: 'L-' + l.id, area: l.area || 'listings', name: l.name, kind: 'listing', unit: 'days', target: every, better: 'lower', latest: since, date: last ? last.date : null, by: last ? last.by || '' : '',
        prev: null, prev_date: null, score, status: statusOf(score), last_ever: last ? last.date : null, weight: num(l.weight) || 1, order: 1000 + (num(l.order) || 0) };
    });
  }

  dash.calc('listingStatus', {
    inputs: ['listings', 'listingUpdates'],
    title: 'Places we are listed',
    description: 'Days since each place was last updated, against how often it should be.',
    fn: (listings, listingUpdates) => {
      const today = localToday(), snap = listingSnap(listings, listingUpdates, today);
      return listings.filter(isActive).map((l) => {
        const s = snap.find((x) => x.id === 'L-' + l.id) || {};
        const every = num(l.days) || num(l.suggested) || 90;
        const due = s.date ? new Date(noon(s.date) + every * 86400000).toISOString().slice(0, 10) : null;
        return { id: l.id, area: l.area || 'listings', name: l.name, group: l.group || 'other', url: l.url || '', planned: l.status === 'planned', every, suggested: num(l.suggested) || 90, picked: num(l.days) != null, why: l.why || '', flag: l.flag || '',
          last: s.date || null, by: s.by || '', since: s.latest ?? null, due, score: s.score ?? null, status: s.status || 'unchecked', order: num(l.order) || 0 };
      }).sort((a, b) => a.order - b.order || String(a.name).localeCompare(String(b.name)));
    }
  });

  dash.calc('listingLog', {
    inputs: ['listings', 'listingUpdates'],
    title: 'Updates logged for each place',
    description: 'How many updates were logged for each place in the period picked on the page, and the latest one.',
    fn: (listings, listingUpdates) => {
      const n = Number(dash.params().period) || 0;
      const since = n ? new Date(Date.now() - n * 86400000).toISOString().slice(0, 10) : '';
      return listings.filter((l) => isActive(l) && l.status !== 'planned' && (l.area || 'listings') === 'listings').map((l) => {
        const ups = listingUpdates.filter((u) => u.listing === l.id && String(u.date) >= since).map((u) => String(u.date)).sort();
        return { id: l.id, name: l.name, updates: ups.length, last: ups[ups.length - 1] || null, order: num(l.order) || 0 };
      }).sort((a, b) => b.updates - a.updates || a.order - b.order);
    }
  });

  dash.calc('scores', {
    inputs: ['metrics', 'readings', 'listings', 'listingUpdates'],
    title: 'Score for each metric',
    description: 'Latest reading of each metric, scored 0 to 100 against its goal. Opinion metrics average the latest rating from each person. Places we are listed are scored by how long since their last update.',
    fn: (metrics, readings, listings, listingUpdates) => [...snapshot(metrics, readings, '9999-12-31', Date.now()), ...listingSnap(listings, listingUpdates, localToday())]
  });

  dash.calc('scoreHistory', {
    inputs: ['areas', 'metrics', 'readings', 'listings', 'listingUpdates'],
    title: 'Scores over time',
    description: 'The business and area scores worked out again for every day something was checked, using the readings that were recent on that day and the goals as they are now.',
    fn: (areas, metrics, readings, listings, listingUpdates) => {
      const live = areas.filter(isActive), sizes = {};
      [...metrics.filter(isActive), ...listings.filter((l) => isActive(l) && l.status !== 'planned').map((l) => ({ area: l.area || 'listings' }))].forEach((m) => { sizes[m.area] = (sizes[m.area] || 0) + 1; });
      const ids = new Set(metrics.filter(isActive).map((m) => m.id)), today = localToday();
      const places = new Set(listings.filter((l) => isActive(l) && l.status !== 'planned').map((l) => l.id));
      const days = [...new Set([...readings.filter((r) => ids.has(r.metric) && num(r.value) != null), ...listingUpdates.filter((u) => places.has(u.listing))].map((r) => String(r.date)).filter((d) => d <= today))].sort();
      if (days.length && days[days.length - 1] !== today) days.push(today);
      const out = [];
      days.forEach((day) => {
        const snap = [...snapshot(metrics, readings, day, day === today ? Date.now() : noon(day)), ...listingSnap(listings, listingUpdates, day)].filter((m) => m.score != null);
        const rows = live.map((a) => {
          const ms = snap.filter((m) => m.area === a.id);
          return { key: a.id + ' ' + day, scope: a.id, date: day, score: wavg(ms), checked: ms.length, counted: ms.map((m) => m.id).sort().join(' '), weight: (num(a.weight) || 1) * ms.length / (sizes[a.id] || 1) };
        });
        const ck = rows.filter((r) => r.score != null);
        out.push({ key: 'all ' + day, scope: 'all', date: day, score: wavg(ck), checked: ck.reduce((t, r) => t + r.checked, 0), counted: ck.map((r) => r.counted).join(' ') }, ...rows);
      });
      return out;
    }
  });

  dash.calc('metricTrends', {
    inputs: ['areas', 'metrics', 'readings'],
    title: 'Change in each metric',
    description: 'For each metric, the first and latest check in the period picked on the page, and whether its last three moves went the same way.',
    fn: (areas, metrics, readings) => {
      const days = Number(dash.params().period) || 0;
      const since = days ? new Date(Date.now() - days * 86400000).toISOString().slice(0, 10) : '';
      const liveAreas = new Set(areas.filter(isActive).map((a) => a.id));
      return metrics.filter((m) => isActive(m) && liveAreas.has(m.area)).map((m) => {
        const dates = [...new Set(readings.filter((r) => r.metric === m.id && num(r.value) != null && String(r.date) >= since).map((r) => String(r.date)))].sort();
        const pts = dates.map((d) => ({ date: d, ...(({ latest, score }) => ({ value: latest, score }))(snapshot([m], readings, d, noon(d))[0]) }));
        const f = pts[0], l = pts[pts.length - 1];
        const sign = m.better === 'lower' ? -1 : 1;
        const moves = pts.slice(1).map((p, i) => Math.sign((p.value - pts[i].value) * sign));
        const last3 = moves.slice(-3);
        const trend = pts.length < 2 ? 'single' : pts.length < 4 ? 'early' : last3.every((x) => x > 0) ? 'improving' : last3.every((x) => x < 0) ? 'slipping' : last3.every((x) => x === 0) ? 'flat' : 'mixed';
        return { id: m.id, area: m.area, name: m.name, better: m.better || 'higher', unit: m.unit || '', order: num(m.order) || 0, weight: num(m.weight) || 1, checks: pts.length, trend,
          first_date: f ? f.date : null, first_value: f ? f.value : null, first_score: f ? f.score : null,
          last_date: l ? l.date : null, last_value: l ? l.value : null, last_score: l ? l.score : null,
          direction: pts.length > 1 ? Math.sign((l.value - f.value) * sign) : null,
          change: pts.length > 1 && f.score != null && l.score != null ? l.score - f.score : null };
      });
    }
  });

  dash.calc('likeForLike', {
    inputs: ['areas', 'metricTrends'],
    title: 'Like-for-like change',
    description: 'First and latest scores for the period, averaged over only the metrics checked at least twice in it.',
    fn: (areas, metricTrends) => {
      const both = metricTrends.filter((m) => m.change != null);
      const avg = (ms, k) => wavg(ms.map((m) => ({ score: m[k], weight: m.weight })));
      const rows = areas.filter(isActive).map((a) => {
        const ms = both.filter((m) => m.area === a.id);
        return { scope: a.id, name: a.name, metrics: ms.length, first: avg(ms, 'first_score'), latest: avg(ms, 'last_score'), weight: (num(a.weight) || 1) * ms.length / (metricTrends.filter((m) => m.area === a.id).length || 1) };
      });
      const ck = rows.filter((r) => r.metrics), over = (k) => wavg(ck.map((r) => ({ score: r[k], weight: r.weight })));
      return [{ scope: 'all', name: 'The business', metrics: both.length, first: over('first'), latest: over('latest') }, ...rows]
        .map((r) => ({ ...r, change: r.metrics ? r.latest - r.first : null }));
    }
  });

  dash.calc('areaScores', {
    inputs: ['areas', 'scores'],
    title: 'Score for each area',
    description: 'Weighted average of the scores of the checked metrics in each area.',
    fn: (areas, scores) => {
      const rows = areas.filter((a) => a.active !== false && a.active !== 'false')
      .sort((a, b) => (num(a.order) || 0) - (num(b.order) || 0))
      .map((a) => {
        const ms = scores.filter((s) => s.area === a.id);
        const ck = ms.filter((s) => s.score != null);
        const w = ck.reduce((t, s) => t + s.weight, 0);
        const score = ck.length ? Math.round(ck.reduce((t, s) => t + s.score * s.weight, 0) / w) : null;
        return { area: a.id, name: a.name, blurb: a.blurb || '', stage: a.stage || '', order: num(a.order) || 0, score, status: statusOf(score), checked: ck.length, total: ms.length, weight: num(a.weight) || 1 };
      });
      // share: how much of the overall score this area is worth. lost: how many of the points missing from 100 come from it.
      const all = rows.reduce((t, a) => t + a.weight, 0), part = (a) => a.score == null ? 0 : a.weight * a.checked / a.total, live = rows.reduce((t, a) => t + part(a), 0);
      return rows.map((a) => ({ ...a, share: Math.round(a.weight / all * 100), lost: a.score == null || !live ? null : Math.round(part(a) * (100 - a.score) / live) }));
    }
  });

  dash.calc('overall', {
    inputs: ['areaScores'],
    title: 'Business health score',
    description: 'Average of the area scores. An area counts in proportion to how much of it has been checked, so one checked metric out of nine counts for a ninth of an area.',
    fn: (areaScores) => {
      const ck = areaScores.filter((a) => a.score != null);
      const share = (a) => a.weight * a.checked / a.total;
      const w = ck.reduce((t, a) => t + share(a), 0);
      const score = ck.length ? Math.round(ck.reduce((t, a) => t + a.score * share(a), 0) / w) : null;
      return [{ score, status: statusOf(score), areas_checked: ck.length, areas_total: areaScores.length,
        metrics_checked: areaScores.reduce((t, a) => t + a.checked, 0), metrics_total: areaScores.reduce((t, a) => t + a.total, 0) }];
    }
  });

  // The business score for any set of metric scores, unrounded, to see how much one fix would move it.
  function overallOf(areas, list) {
    let t = 0, w = 0;
    areas.filter(isActive).forEach((a) => {
      const ms = list.filter((x) => x.area === a.id), ck = ms.filter((x) => x.score != null);
      if (!ck.length) return;
      const share = (num(a.weight) || 1) * ck.length / ms.length;
      t += share * ck.reduce((q, x) => q + x.score * x.weight, 0) / ck.reduce((q, x) => q + x.weight, 0); w += share;
    });
    return w ? t / w : 0;
  }
  const mondayOf = (day) => { const d = new Date(noon(day)); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
  window.hubMonday = () => mondayOf(localToday());

  dash.calc('thisWeek', {
    inputs: ['areas', 'metrics', 'scores', 'listingStatus', 'actionsDone'],
    title: 'Things to do this week',
    description: 'Up to three things. Whatever would raise the overall score the most comes first, with no more than one per area. Things checked off this week keep their place.',
    fn: (areas, metrics, scores, listingStatus, actionsDone) => {
      const week = mondayOf(localToday()), soon = new Date(noon(week) + 6 * 86400000).toISOString().slice(0, 10);
      const logged = actionsDone.filter((x) => x.week === week).sort((a, b) => String(a.at).localeCompare(String(b.at)));
      const done = logged.filter((x) => !x.skip), used = new Set(logged.map((x) => x.action)), full = new Set(done.map((x) => x.area));
      const nameOf = (id) => (areas.find((a) => a.id === id) || {}).name || '', now = overallOf(areas, scores);
      const gain = (id) => overallOf(areas, scores.map((x) => x.id === id ? { ...x, score: 100 } : x)) - now;
      const fmt = (v) => v == null ? '' : Number(v).toLocaleString('en-US'), cash = (x) => x.unit === '$' ? '$' : '';
      const list = [];
      scores.filter((x) => x.kind !== 'listing' && x.score != null && x.score < GREEN).forEach((x) => {
        const def = metrics.find((m) => m.id === x.id) || {};
        if (!def.action) return;
        list.push({ id: x.id, area: x.area, title: String(def.action).replace(/\{n\}/g, fmt(x.latest)), why: `${x.name}: ${cash(x)}${fmt(x.latest)}${x.unit === '%' ? '%' : ''}, goal ${cash(x)}${fmt(x.target)}${x.unit === '%' ? '%' : ''}.`, gain: gain(x.id) });
      });
      listingStatus.filter((l) => !l.planned && (!l.last || l.due <= soon || l.flag)).forEach((l) => {
        list.push({ id: 'L-' + l.id, area: l.area, title: 'Update our ' + (l.area === 'listings' ? '' : nameOf(l.area) + ' ') + l.name.replace(/^Our /, '').replace(/^Profile info$/, 'profile info') + (/website|profile/i.test(l.name) ? '' : ' page'), flag: l.flag, why: l.flag || (l.last ? `Due ${d3.utcFormat('%b %-d')(new Date(l.due + 'T00:00:00Z'))}.` : 'No update logged there yet.'), gain: gain('L-' + l.id) + (l.flag ? 0.5 : 0) });
      });
      const rows = [null, null, null];
      done.slice(0, 3).map((x) => ({ slot: num(x.slot), id: x.action, area: x.area, area_name: nameOf(x.area), title: x.title, why: '', flag: x.flag || '', by: x.by || '', date: x.date, state: 'done', gain: null }))
        .forEach(({ slot, ...x }) => { rows[slot != null && rows[slot] === null ? slot : rows.indexOf(null)] = x; });
      list.sort((a, b) => b.gain - a.gain);
      for (const x of list) {
        if (!rows.includes(null)) break;
        if (used.has(x.id) || full.has(x.area)) continue;
        full.add(x.area);
        rows[rows.indexOf(null)] = { id: x.id, area: x.area, area_name: nameOf(x.area), title: x.title, why: x.why, flag: x.flag || '', by: '', date: null, state: 'open', gain: Math.round(now + x.gain - (x.flag ? .5 : 0)) - Math.round(now) };
      }
      return rows.filter(Boolean);
    }
  });

  dash.calc('couldParts', {
    inputs: ['areaScores', 'scores', 'thisWeek'],
    title: 'Where the next steps could take each part',
    description: "Each part's score if the number behind every open suggestion this week reached its goal.",
    fn: (areaScores, scores, thisWeek) => {
      const open = new Set(thisWeek.filter((x) => x.state === 'open').map((x) => x.id));
      return areaScores.map((a) => { const ck = scores.filter((s) => s.area === a.area && s.score != null), w = ck.reduce((n, s) => n + s.weight, 0); return { area: a.area, could: ck.length ? Math.round(ck.reduce((n, s) => n + (open.has(s.id) ? 100 : s.score) * s.weight, 0) / w) : null }; });
    }
  });

  dash.calc('couldSteps', {
    inputs: ['areas', 'areaScores', 'scores', 'thisWeek'],
    title: 'Where each next step could take us',
    description: "For each open suggestion, its part's score and the overall score if only that number reached its goal.",
    fn: (areas, areaScores, scores, thisWeek) => thisWeek.filter((x) => x.state === 'open').map((x) => {
      const then = scores.map((s) => s.id === x.id ? { ...s, score: 100 } : s), ck = then.filter((s) => s.area === x.area && s.score != null), w = ck.reduce((n, s) => n + s.weight, 0);
      return { id: x.id, area: x.area, part: ck.length ? Math.round(ck.reduce((n, s) => n + s.score * s.weight, 0) / w) : null, could: Math.round(overallOf(areas, then)) };
    })
  });

  dash.calc('couldBe', {
    inputs: ['areas', 'scores', 'thisWeek', 'overall'],
    title: 'Where the next steps could take us',
    description: 'The score now, and what it would be if the number behind every open suggestion this week reached its goal.',
    fn: (areas, scores, thisWeek, overall) => {
      const open = new Set(thisWeek.filter((x) => x.state === 'open').map((x) => x.id));
      return [{ now: overall[0] ? overall[0].score : null, steps: open.size, done: thisWeek.length - open.size, could: Math.round(overallOf(areas, scores.map((x) => open.has(x.id) ? { ...x, score: 100 } : x))) }];
    }
  });

  const hash = (location.hash || '').slice(1);
  window.hubArea = hash.startsWith('area-') && hash !== 'area-detail' ? hash.slice(5) : 'money';
  window.hubOpen = false; window.hubNum = null;
  window.hubWanted = hash.startsWith('area-') && hash !== 'area-detail' ? hash.slice(5) : null;

  function showTab(id, link) {
    document.querySelectorAll('.hub-panel').forEach((p) => { p.hidden = p.id !== id; });
    document.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.getAttribute('data-tab') === id;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    if (link) dash.setLink(id !== 'today' ? id : window.hubOpen ? 'area-' + window.hubArea : 'today');
  }
  document.querySelectorAll('[data-tab]').forEach((b) => {
    b.addEventListener('click', () => showTab(b.getAttribute('data-tab'), true));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const tabs = [...document.querySelectorAll('[data-tab]')], to = tabs[(tabs.indexOf(b) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      to.focus(); to.click();
    });
  });
  if (['history', 'score-history', 'metric-history'].includes(hash)) showTab('history', false);
  if (hash === 'this-week' || hash.startsWith('do-')) setTimeout(() => document.querySelectorAll('#this-week').forEach((e) => e.scrollIntoView({ block: 'start' })), 700);

  // Printing lays out both views, then puts the open one back.
  let before = null;
  window.addEventListener('beforeprint', () => {
    if (before) return;
    before = [...document.querySelectorAll('.hub-panel')].filter((p) => p.hidden);
    document.querySelectorAll('.hub-fold').forEach((d) => { d.open = true; });
    before.forEach((p) => { p.hidden = false; });
  });
  window.addEventListener('afterprint', () => { (before || []).forEach((p) => { p.hidden = true; }); before = null; });

  document.querySelectorAll('[data-period]').forEach((sel) => {
    sel.value = String(dash.params().period || 'all');
    sel.addEventListener('change', () => dash.setParams({ period: sel.value }));
  });
  const about = (on) => { document.querySelectorAll('#how-it-works').forEach((p) => { p.hidden = !on; }); document.querySelectorAll('[data-about]').forEach((b) => b.setAttribute('aria-expanded', String(on))); };
  const aboutOpen = () => [...document.querySelectorAll('[data-about]')].some((b) => b.getAttribute('aria-expanded') === 'true');
  document.querySelectorAll('[data-about]').forEach((b) => b.addEventListener('click', () => {
    about(!aboutOpen()); requestAnimationFrame(() => ['ovMetrics', 'ovMetricsTotal'].forEach((n) => dash.draw(n)));
  }));
  if (hash === 'how-it-works') about(true);

  window.hubRater = '';
  document.querySelectorAll('[data-rater]').forEach((b) => {
    b.addEventListener('click', () => {
      window.hubRater = b.getAttribute('data-rater');
      document.querySelectorAll('[data-rater]').forEach((x) => x.setAttribute('aria-pressed', String(x.getAttribute('data-rater') === window.hubRater)));
      dash.draw('metrics');
    });
  });
})();
