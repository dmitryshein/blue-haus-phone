(function () {
  const fmtDate = (d) => d ? d3.utcFormat('%b %-d')(new Date(String(d) + 'T00:00:00Z')) : '';
  const fmtNum = (v) => v == null ? '—' : (Math.abs(v) >= 1000 ? d3.format(',.0f')(v) : (Number.isInteger(v) ? String(v) : d3.format('.1f')(v)));
  const fmtVal = (v, unit) => v == null ? '—' : (unit === '$' ? '$' : '') + fmtNum(v) + (unit === '%' ? '%' : '');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  

  // The button shows the garden with every next step done. Resting on one step shows that step alone.
  const cards = [...document.querySelectorAll('#overview')], first = (name) => { const d = dash.data(name); return d.status === 'ok' && Array.isArray(d.data) ? d.data : []; };
  let pressed = false, rested = null, shown = null;
  const peeking = () => rested || (pressed ? 'all' : null);
  function peek() {
    const to = peeking(); document.querySelectorAll('[data-grow-all]').forEach((b) => b.setAttribute('aria-pressed', String(pressed)));
    if (to === shown) return; shown = to; cards.forEach((x) => x.classList.toggle('peek', !!to)); dash.draw('total'); labels(); grow();
    document.querySelectorAll('[data-step]').forEach((e) => e.classList.toggle('lit', e.getAttribute('data-step') === to));
  }
  document.querySelectorAll('[data-grow-all]').forEach((b) => b.addEventListener('click', () => { pressed = !pressed; rested = null; peek(); }));
  dash.onData(() => { const c = first('couldBe')[0], can = !!c && c.steps > 0 && c.now != null && c.could > c.now; if (!can && pressed) { pressed = false; peek(); } document.querySelectorAll('[data-grow-all]').forEach((b) => { b.hidden = !can; }); });
  window.hubRest = (id) => { const was = rested; rested = id && first('couldSteps').some((r) => r.id === id && r.part != null) ? id : null; peek(); if (rested && rested !== was) window.hubPlantOf(first('couldSteps').find((r) => r.id === rested).area).sway(); };
  window.hubPlantOf = (area) => { const p = beds && beds.list.flatMap((b) => b.parts).find((a) => a.area === area); return { color: garden && p ? garden.COLOR[p.plant] : 'var(--color-fg-muted)', sway: () => beds && beds.list.forEach((b) => { const i = b.parts.findIndex((a) => a.area === area); if (b.view && i >= 0) b.view.nudge(i, .8); }) }; };

  const big = (t) => t.replace('★ ', '').replace(/^./, (c) => c.toUpperCase());
  const ov = () => { const d = dash.data('overall'); return d.status === 'ok' && d.data && d.data[0] ? d.data[0] : null; };

  dash.draw('total', (el) => {
    const o = ov(); if (!o) { el.textContent = '—'; return; }
    const one = rested && first('couldSteps').find((r) => r.id === rested), c = first('couldBe')[0], set = (cls, source, field, v, under, where) => { const n = make('b', '', v == null ? '–' : v); n.setAttribute('data-source', source); n.setAttribute('data-field', field); if (where) n.setAttribute('data-where', where); else n.setAttribute('data-row', '0'); return make('div', cls, n, make('span', '', under)); };
    el.replaceChildren(set('now', 'overall', 'score', o.score, o.score == null ? 'not checked yet' : 'out of 100'), ...(one ? [set('could', 'couldSteps', 'could', one.could, 'with this step', 'id=' + encodeURIComponent(one.id))] : c && c.could != null ? [set('could', 'couldBe', 'could', c.could, 'with the next steps')] : []));
  });
  dash.draw('ovStatus', (el) => { const o = ov(); el.textContent = o ? big(window.hubWord(o.status)) : '—'; el.style.color = o && o.score != null ? window.hubInk(o.status) : 'var(--color-fg-muted)'; });
  dash.draw('ovMetrics', (el) => { const o = ov(); el.textContent = o ? o.metrics_checked : '—'; });
  dash.draw('ovMetricsTotal', (el) => { const o = ov(); el.textContent = o ? o.metrics_total : '—'; });
  const areaRows = () => { const d = dash.data('areaScores'); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const areaCell = (field, a, text) => { const e = document.createElement('b'); e.setAttribute('data-source', 'areaScores'); e.setAttribute('data-field', field); e.setAttribute('data-where', 'area=' + encodeURIComponent(a.area)); e.textContent = text; return e; };
  const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const fill = (score, status) => { const bar = make('span', 'hub-bar'); if (score != null) { const f = make('span', 'hub-bar-fill'); f.style.width = Math.max(score, 1.5) + '%'; f.style.background = window.hubColor(status); bar.append(f); } return bar; };
  const word = (text, status) => { const w = make('span', 'hub-word', text); w.style.color = status ? window.hubInk(status) : 'var(--color-fg-muted)'; return w; };
  const COUNT = ['', 'one', 'two', 'three'];
  dash.draw('boost', (el) => {
    const d = dash.data('couldBe'), c = d.status === 'ok' && d.data ? d.data[0] : null;
    if (!c) { el.textContent = '—'; return; }
    const n = (field, v) => { const e = make('b', '', v); e.setAttribute('data-source', 'couldBe'); e.setAttribute('data-field', field); e.setAttribute('data-row', '0'); return e; };
    if (!c.steps) { el.textContent = c.done ? "Everything on this week's list is done. Nice work." : 'No suggestions this week. Everything we checked is healthy.'; return; }
    const what = c.steps === 1 ? "this week's next step" : `this week's ${COUNT[c.steps] || c.steps} next steps`;
    if (c.now == null || c.could <= c.now) { el.textContent = 'See ' + what + ' for ideas that could move us forward.'; return; }
    el.replaceChildren(`Reaching the ${c.steps === 1 ? 'goal' : 'goals'} behind ${what} would take our score from `, n('now', c.now), ' to ', n('could', c.could), '.');
  });
  // The parts of the business, grouped by what they are. Every card is the same size.
  const GROUPED = [['Money & bookings', ['paid', 'booked']], ['Clients', ['deliver']], ['Online presence', ['found']], ['Behind the scenes', null]];
  function layout() {
    const rows = [...(areaRows() || [])].sort((a, b) => a.order - b.order), known = GROUPED.flatMap((g) => g[1] || []), groups = [];
    GROUPED.forEach(([title, stages]) => { const list = rows.filter((a) => stages ? stages.includes(a.stage) : !known.includes(a.stage)); if (list.length) groups.push({ title, list }); });
    // On a wide screen, small groups share a row of four. On a phone, each group follows the last.
    let n = 0, line = 0, used = 0;
    groups.forEach((g) => {
      if (used && used + g.list.length > 4) { line += 1; used = 0; }
      g.narrow = n += 10; g.wide = line * 1000; g.col = `${used * 3 + 1} / span ${g.list.length >= 4 ? 12 : g.list.length * 3}`;
      g.cards = g.list.map((a, i) => { const at = used + i; return { a, narrow: n += 10, wide: line * 1000 + 100 + Math.floor(at / 4) * 100 + (at % 4), after: line * 1000 + 150 + Math.floor(at / 4) * 100, col: `${(at % 4) * 3 + 1} / span 3` }; });
      used += g.list.length;
      if (used >= 4) { line += 1; used = 0; }
    });
    return groups;
  }
  // The garden. Each part keeps its own plant; a new part gets the next one that is free.
  const PLANTS = { money: 'peony', leads: 'sunflower', delivery: 'tulip', reviews: 'rose', website: 'daisy', instagram: 'dahlia', listings: 'lavender', tiktok: 'poppy', automations: 'fern', team: 'hydrangea' };
  let garden, beds = null;
  const few = (a) => a.score == null || a.checked * 2 < a.total;
  // Each part's score once the steps being looked at are done. Empty when the page shows today.
  const ahead = () => { const to = peeking(); return new Map(to === 'all' ? first('couldParts').map((r) => [r.area, { score: r.could, source: 'couldParts', field: 'could', where: 'area=' + encodeURIComponent(r.area) }]) : to ? first('couldSteps').filter((r) => r.id === to).map((r) => [r.area, { score: r.part, source: 'couldSteps', field: 'part', where: 'id=' + encodeURIComponent(r.id) }]) : []); };
  function grow() {
    if (!beds) return; const could = ahead();
    beds.list.forEach((b) => b.view && b.view.set(Object.assign(b.parts.map((a) => ({ species: a.plant, score: few(a) ? 0 : could.has(a.area) ? could.get(a.area).score ?? a.score : a.score })), { deep: b.deep })));
  }
  const labels = () => { if (beds) dash.draw('garden'); dash.draw('bars'); };
  dash.draw('garden', (el) => {
    const rows = areaRows(); if (!rows) { if (!beds) el.textContent = '—'; return; }
    const used = new Set(rows.map((a) => PLANTS[a.area]).filter(Boolean)), spare = Object.values(PLANTS).filter((p) => !used.has(p)); let extra = 0;
    let parts = layout().flatMap((g) => g.list).map((a) => ({ ...a, plant: PLANTS[a.area] || spare[extra++] || Object.values(PLANTS)[extra++ % 10] }));
    if (garden === undefined) { try { garden = makeGarden(() => setTimeout(() => { garden = undefined; if (beds) beds.key = ''; dash.draw('garden'); }, 400)); } catch (e) { garden = null; } }
    const wide = el.clientWidth || 1000, narrow = wide < 800, lines = Math.max(1, Math.ceil(parts.length / (narrow ? 10 : 12))), per = Math.ceil(parts.length / lines), deep = narrow && per > 5;
    // Narrow: one lawn, the tall plants behind the low ones, and the names under it in the same two rows.
    if (deep && garden) parts = [...parts.filter((a) => garden.BACK[a.plant]), ...parts.filter((a) => !garden.BACK[a.plant])];
    const key = lines + (deep ? 'deep' : '') + ':' + parts.map((a) => a.area).join() + (garden ? '' : '-');
    const could = ahead(), todo = new Set(first('thisWeek').filter((x) => x.state === 'open').map((x) => x.area));
    const dotOf = (a) => { const i = make('i'); i.style.background = garden ? garden.COLOR[a.plant] : 'transparent'; return i; };
    const label = (a) => {
      const to = could.get(a.area), up = to && !few(a) && to.score > a.score, step = todo.has(a.area); let n;
      if (up) { n = make('b', '', to.score); n.setAttribute('data-source', to.source); n.setAttribute('data-field', to.field); n.setAttribute('data-where', to.where); }
      else n = !few(a) ? areaCell('score', a, a.score) : make('span', 'hub-bed-score few', a.score == null ? '–' : `${a.checked} of ${a.total}`);
      return { up: !!up, step, kids: [make('span', 'hub-bed-part', a.name), n, dotOf(a), make('span', 'hub-bed-note', few(a) ? (a.score == null ? 'not checked' : 'checked') : step ? 'Next step' : '')] };
    };
    if (!beds || beds.key !== key) {
      if (beds) beds.list.forEach((b) => b.view && b.view.stop());
      beds = { key, list: Array.from({ length: lines }, (_, k) => {
        const mine = parts.slice(k * per, k * per + per), names = make('div', 'hub-bed-names'), canvas = garden ? make('canvas') : null, box = make('div', deep ? 'hub-bed deep' : 'hub-bed', ...(canvas ? [canvas] : []), names);
        const across = deep ? Math.ceil(mine.length / 2) : mine.length; box.style.setProperty('--n', across); box.style.setProperty('--asp', ((across * .6 + .6) / 2.76).toFixed(3));
        if (canvas) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'A garden with one plant for each part of the business. Each plant grows with its score.'); }
        return { box, names, canvas, parts: mine, deep };
      }) };
      el.replaceChildren(...beds.list.map((b) => b.box));
      beds.list.forEach((b) => { if (b.canvas) b.view = garden.live(b.canvas, { still: reduce, speed: 2.2, touched: (i) => { const n = b.names.children[i]; if (!n) return; b.names.querySelectorAll('.lit').forEach((x) => x.classList.remove('lit')); n.classList.add('lit'); clearTimeout(b.lit); b.lit = setTimeout(() => { if (!rested) n.classList.remove('lit'); }, 1800); } }); });
    }
    beds.list.forEach((b, k) => {
      b.parts = parts.slice(k * per, k * per + per);
      while (b.names.children.length > b.parts.length) b.names.lastChild.remove();
      b.parts.forEach((a, i) => {
        let n = b.names.children[i];
        if (!n) { n = make('button', 'hub-bed-name'); n.type = 'button'; b.names.append(n); n.addEventListener('pointerenter', () => { if (b.view) b.view.nudge(i, .3); }); n.addEventListener('click', () => { const p = b.parts[i]; openArea(p.area); dash.setLink('area-' + p.area); }); }
        const l = label(a); n.classList.toggle('up', l.up); n.classList.toggle('lit', !!rested && could.has(a.area)); n.classList.toggle('step', l.step && !few(a)); n.replaceChildren(...l.kids);
      });
    });
    // Room for the plants as they are, and as they'd be with this week's steps done, so nothing jumps when you look at that.
    beds.list.forEach((b) => { if (!b.deep || !b.canvas) return; const most = new Map(first('couldParts').map((r) => [r.area, r.could])), all = Object.assign(b.parts.map((a) => ({ species: a.plant, score: few(a) ? 0 : Math.max(a.score, most.get(a.area) ?? 0) })), { deep: true }), k = JSON.stringify(all); if (k === b.sky) return; b.sky = k; b.box.style.setProperty('--asp', ((Math.ceil(b.parts.length / 2) * .6 + .6) / garden.room(all)).toFixed(3)); });
    grow();
  });
  if ('ResizeObserver' in window) { let was = null; const room = new ResizeObserver((l) => { const now = l[0].contentRect.width < 800; if (l[0].contentRect.width && now !== was) { if (was !== null) dash.draw('garden'); was = now; } }); document.querySelectorAll('[data-draw="garden"]').forEach((e) => room.observe(e)); }

  // ----- Other ways to look at the parts: bars next to each other, how each one moved, and every number in one list.
  // The choice stays on this computer. The garden is put away while another one is shown, so it costs nothing.
  const LOOKS = ['garden', 'bars', 'trends', 'numbers'];
  function look(k, keep) {
    if (!LOOKS.includes(k)) k = 'garden';
    document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-look') === k)));
    document.querySelectorAll('[data-seen]').forEach((e) => { e.hidden = e.getAttribute('data-seen') !== k; });
    if (k !== 'garden' && beds) { beds.list.forEach((b) => b.view && b.view.stop()); beds = null; document.querySelectorAll('[data-draw="garden"]').forEach((e) => e.replaceChildren()); }
    if (keep) { try { localStorage.setItem('hub.look', k); } catch (e) {} requestAnimationFrame(() => dash.draw(k)); }
  }
  document.querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => look(b.getAttribute('data-look'), true)));
  let was = ''; try { was = localStorage.getItem('hub.look') || ''; } catch (e) {} look(was);
  const go = (area, num) => { openArea(area); if (num) { window.hubNum = num; syncKind(); } dash.setLink('area-' + area); };

  dash.draw('bars', (el) => {
    const rows = areaRows(); if (!rows) { el.textContent = '—'; return; }
    const could = ahead(), todo = new Set(first('thisWeek').filter((x) => x.state === 'open').map((x) => x.area));
    const list = [...rows].sort((a, b) => (few(a) - few(b)) || (b.score ?? -1) - (a.score ?? -1) || a.order - b.order);
    const scale = make('div', 'hub-bars-scale', make('span'), make('span', 'at', ...[[0, '0'], [60, '60'], [80, '80'], [100, '100']].map(([v, t]) => { const s = make('i', '', t); s.style.left = v + '%'; return s; })), make('span'), make('span'));
    el.replaceChildren(...list.map((a) => {
      const to = could.get(a.area), up = to && !few(a) && to.score > a.score, bar = fill(a.score, a.status), b = make('button', 'hub-barrow' + (few(a) ? ' thin' : ''));
      if (up) { const g = make('span', 'hub-bar-could'); g.style.left = a.score + '%'; g.style.width = (to.score - a.score) + '%'; bar.append(g); }
      const n = make('span', 'n', a.score == null ? '–' : up ? make('b', '', to.score) : areaCell('score', a, a.score));
      b.append(make('span', 'hub-bar-name', a.name, ...(todo.has(a.area) ? [make('small', '', 'Next step')] : [])), bar, n, a.score == null ? word('Not checked') : few(a) ? word(`${a.checked} of ${a.total} checked`) : word(big(window.hubWord(up ? window.hubStatusOf(to.score) : a.status)), up ? window.hubStatusOf(to.score) : a.status));
      b.type = 'button'; b.title = `${a.name} makes up ${a.share}% of the overall score`; b.addEventListener('click', () => go(a.area)); return b;
    }), scale);
  });

  const from = (d) => Date.now() - dayOf(d) > 300 * 86400000 ? d3.utcFormat("%b '%y")(dayOf(d)) : fmtDate(d);
  // Each part's score over time, all on the same 0 to 100, so they can be compared at a glance.
  dash.draw('trends', (el) => {
    const d = dash.data('scoreHistory'), rows = areaRows(), o = ov(); if (d.status !== 'ok' || !rows) { el.textContent = '—'; return; }
    const tiles = [{ area: 'all', name: 'The whole business', score: o && o.score, status: o ? o.status : '' }, ...layout().flatMap((g) => g.list)], lines = [], ends = d3.extent(d.data, (r) => dayOf(r.date));
    el.replaceChildren(...tiles.map((a) => {
      const pts = d.data.filter((r) => r.scope === a.area && r.score != null), f = pts[0], l = pts[pts.length - 1], up = f && l ? l.score - f.score : 0, box = make('span', 'hub-trend-line');
      const b = make('button', 'hub-trend', make('span', 'hub-trend-name', a.name), make('span', 'hub-trend-n', make('b', '', a.score == null ? '–' : a.score), make('span', 'hub-small', pts.length < 2 ? (pts.length ? 'First check' : 'Not checked') : up ? `${up > 0 ? 'Up' : 'Down'} ${Math.abs(up)} since ${from(f.date)}` : `Level since ${from(f.date)}`)), box);
      b.type = 'button'; b.title = 'Show it in History';
      b.addEventListener('click', () => { dash.setParams({ scope: a.area }); document.querySelectorAll('[data-tab="history"]').forEach((t) => t.click()); window.scrollTo(0, 0); });
      if (pts.length) lines.push([box, pts]); return b;
    }), make('p', 'hub-small', 'The green line is 80, where healthy starts. Choose a part to see it in History.'));
    lines.forEach(([box, pts]) => {
      const W = Math.max(120, box.clientWidth), H = 64, x = d3.scaleUtc().domain(+ends[0] === +ends[1] ? [d3.utcDay.offset(ends[0], -3), ends[1]] : ends).range([5, W - 6]), y = d3.scaleLinear().domain([0, 100]).range([H - 6, 6]), l = pts[pts.length - 1];
      const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', pts.map((p) => `${fmtDate(p.date)} ${p.score}`).join(', '));
      svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(80)).attr('y2', y(80)).style('stroke', 'var(--color-ok)').style('opacity', .45); svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--color-border-line)');
      svg.append('path').attr('d', d3.line().x((p) => x(dayOf(p.date))).y((p) => y(p.score))(pts)).style('fill', 'none').style('stroke', dash.colors[0]).style('stroke-width', 2).style('stroke-linejoin', 'round').style('stroke-linecap', 'round');
      const dot = svg.append('circle').attr('r', 4.5).style('fill', dash.colors[0]).style('stroke', 'var(--color-panel)').style('stroke-width', 2), at = (p) => dot.attr('cx', x(dayOf(p.date))).attr('cy', y(p.score)); at(l);
      const tip = make('span', 'hub-tip'); tip.hidden = true; box.append(tip);
      svg.on('pointermove', (ev) => { const [mx] = d3.pointer(ev), p = pts[d3.leastIndex(pts, (q) => Math.abs(x(dayOf(q.date)) - mx))]; at(p); tip.hidden = false; tip.textContent = `${fmtDate(p.date)}: ${p.score}`; tip.style.left = Math.max(44, Math.min(W - 44, x(dayOf(p.date)))) + 'px'; tip.style.top = y(p.score) + 'px'; }).on('pointerleave', () => { tip.hidden = true; at(l); });
    });
  });

  dash.draw('numbers', (el) => {
    const s = dash.data('scores'), groups = layout(); if (s.status !== 'ok' || !areaRows()) { el.textContent = '—'; return; }
    el.replaceChildren(heads('What we track', 'Now', 'Goal', 'Score', ''), ...groups.flatMap((g) => g.list).flatMap((a) => {
      const list = s.data.filter((m) => m.area === a.area), h = make('div', 'hub-all-part', make('b', '', a.name), make('span', 'hub-small', a.score == null ? 'Not checked yet' : few(a) ? `${a.checked} of ${a.total} checked so far` : `${a.score} out of 100`));
      return [h, ...list.map((m) => {
        const rating = m.better === 'rating', place = m.kind === 'listing', now = m.latest == null ? '–' : place ? (m.latest === 0 ? 'Today' : `${m.latest} ${m.latest === 1 ? 'day' : 'days'} ago`) : rating ? fmtNum(m.latest) : fmtVal(m.latest, m.unit);
        const goal = place ? `Every ${m.target} days` : rating ? '5 out of 5' : m.target == null ? 'Not set' : fmtVal(m.target, m.unit), label = m.score != null ? word(big(window.hubWord(m.status)), m.status) : word(m.status === 'stale' ? 'Ready for a check' : rating ? 'Rate it' : m.latest != null ? 'Needs a goal' : 'Not checked yet');
        return make('div', 'hub-line', line({ name: m.name, now: [now], goal, score: m.score, status: m.status, label, open: false, fn: () => go(a.area, m.id) }));
      })];
    }));
  });

  const putAt = (e, p) => { e.style.setProperty('--wide', p.wide); e.style.setProperty('--narrow', p.narrow); e.style.setProperty('--col', p.col); };
  dash.draw('areas', (el) => {
    const d = dash.data('areaScores');
    if (d.status !== 'ok') { el.replaceChildren(); if (d.status === 'error') el.append(make('p', 'hub-warn', 'The scores did not load.')); return; }
    el.replaceChildren(...layout().flatMap((g) => {
      const h = make('h2', 'hub-tier', g.title); putAt(h, g);
      return [h, ...g.cards.map((c) => {
        const a = c.a, thin = a.score != null && a.checked * 2 < a.total, open = window.hubOpen && window.hubArea === a.area;
        const n = make('span', 'hub-part-n', a.score == null ? '–' : areaCell('score', a, a.score));
        const w = a.score == null ? word('Not checked yet') : thin ? word(`${a.checked} of ${a.total} checked so far`) : word(big(window.hubWord(a.status)), a.status);
        const arrow = make('span', 'hub-arrow'); arrow.setAttribute('aria-hidden', 'true');
        const b = make('button', 'hub-part' + (thin || a.score == null ? ' thin' : ''), make('span', 'hub-part-top', make('span', 'hub-part-name', a.name), arrow), make('span', 'hub-small', a.blurb), make('span', 'hub-part-score', n, w), fill(a.score, a.status));
        b.type = 'button'; b.id = 'part-' + a.area; putAt(b, c); b.setAttribute('data-area', a.area); b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-controls', 'area-detail');
        b.addEventListener('click', () => { if (window.hubOpen && window.hubArea === a.area) closeArea(); else { openArea(a.area); dash.setLink('area-' + a.area); } });
        return b;
      })];
    }));
  });

  // One line in an opened part: what it is, where it is now, its goal, and its score.
  function line({ name, now, goal, score, status, label, open, fn }) {
    const b = make('button', 'hub-line-top'), nowEl = make('span', 'hub-now', ...now), goalEl = make('span', 'hub-goal', goal);
    const a = make('span', 'hub-arrow'); a.setAttribute('aria-hidden', 'true');
    b.type = 'button'; b.setAttribute('aria-expanded', String(open));
    b.append(make('span', 'hub-line-name', name), nowEl, goalEl, fill(score, status), make('span', 'hub-line-score', ...(score == null ? [] : [make('b', '', score), ' ']), label), a);
    b.addEventListener('click', fn); return b;
  }
  const heads = (...t) => { const h = make('div', 'hub-line-head', ...t.map((x) => make('span', '', x)), make('span')); return h; };
  window.hubLine = line; window.hubWordOf = word; window.hubHeads = heads; window.hubBig = big;

  const curArea = () => (areaRows() || []).find((a) => a.area === window.hubArea) || null;
  dash.draw('detailTitle', (el) => { const a = curArea(); el.textContent = a ? a.name : '—'; });
  dash.draw('detailSum', (el) => {
    const a = curArea(); if (!a) { el.textContent = '—'; return; }
    const what = a.area === 'listings' ? 'places' : a.total === 1 ? 'number' : 'numbers', counts = [' ' + a.name + (/[^s]s$/.test(a.name) ? ' make up ' : ' makes up '), areaCell('share', a, a.share + '%'), ' of the overall score.'];
    if (a.score == null) el.replaceChildren(`None of its ${a.total} ${what} have been checked yet, so it isn't in the overall score. Once they are, it will make up `, areaCell('share', a, a.share + '%'), '.');
    else if (a.total === 1) el.replaceChildren('Its score, ', areaCell('score', a, a.score), ', comes from one number.', ...counts);
    else if (a.checked < a.total) {
      const left = a.total - a.checked;
      el.replaceChildren('Its score, ', areaCell('score', a, a.score), a.checked === 1 ? `, comes from the only ${what.slice(0, -1)} checked so far. ` : ', is the average of the scores below. ', left === 1 ? `One ${what.slice(0, -1)} hasn't been checked yet.` : `${left} ${what} haven't been checked yet.`,
        ` Once everything is checked, ${a.name} will make up `, areaCell('share', a, a.share + '%'), ' of the overall score.');
    }
    else el.replaceChildren('Its score, ', areaCell('score', a, a.score), `, is the average of the ${a.total} scores below.`, ...counts);
  });

  function syncKind() {
    const own = window.hubArea === 'listings', d = dash.data('listings'), m = dash.data('metrics');
    const places = own || (d.status === 'ok' && d.data.some((l) => l.area === window.hubArea && l.active !== false && l.active !== 'false'));
    let moved = false;
    const show = (p, on) => { if (p.hidden === on) { p.hidden = !on; moved = true; } };
    document.querySelectorAll('[data-kind]').forEach((p) => show(p, p.getAttribute('data-kind') === 'listings' ? places : !own || (d.status === 'ok' && m.status === 'ok' && m.data.some((x) => x.area === 'listings' && x.active !== false && x.active !== 'false'))));
    document.querySelectorAll('[data-own-listings]').forEach((p) => show(p, own));
    const num = window.hubNum;
    const saves = !!num && (num.startsWith('L-') || (m.status === 'ok' && m.data.some((x) => x.id === num && (x.better === 'rating' || x.hand))));
    document.querySelectorAll('[data-saving]').forEach((p) => { p.hidden = !saves; });
    if (moved) requestAnimationFrame(() => ['metrics', 'listings', 'placePick'].forEach((n) => dash.draw(n)));
  }
  dash.onData(syncKind);

  // The opened part sits right under its card: below the whole row on a wide screen, below the card itself on a phone.
  function place() {
    const c = layout().flatMap((g) => g.cards).find((x) => x.a.area === window.hubArea);
    document.querySelectorAll('#area-detail').forEach((p) => { p.hidden = !window.hubOpen || !c; if (c) { p.style.setProperty('--wide', c.after); p.style.setProperty('--narrow', c.narrow + 5); } });
    document.querySelectorAll('[data-area]').forEach((b) => b.setAttribute('aria-expanded', String(window.hubOpen && b.getAttribute('data-area') === window.hubArea)));
  }
  dash.onData(place);
  function openArea(id, quiet) {
    window.hubArea = id; window.hubOpen = true; window.hubNum = null; syncKind(); place();
    requestAnimationFrame(() => {
      ['detailTitle', 'detailSum', 'metrics', 'listings', 'placePick'].forEach((n) => dash.draw(n));
      requestAnimationFrame(() => document.querySelectorAll('#part-' + CSS.escape(id)).forEach((card) => {
        const low = Math.max(0, ...[...document.querySelectorAll('#area-detail')].map((p) => p.getBoundingClientRect().bottom)), top = card.getBoundingClientRect().top;
        if (quiet || top < 0 || low > window.innerHeight) card.scrollIntoView({ behavior: reduce || quiet ? 'auto' : 'smooth', block: 'start' });
      }));
    });
  }
  function closeArea() { window.hubOpen = false; window.hubNum = null; place(); dash.setLink('today'); }
  document.querySelectorAll('[data-close-area]').forEach((b) => b.addEventListener('click', () => {
    const id = window.hubArea; closeArea(); document.querySelectorAll('#part-' + CSS.escape(id)).forEach((c) => c.focus());
  }));
  dash.onData(() => { const rows = areaRows(); if (window.hubWanted && rows) { const id = window.hubWanted; window.hubWanted = null; if (rows.some((a) => a.area === id)) openArea(id, true); } });

  async function saveRating(metricId, value) {
    let saved = true;
    try {
      const db = await claude.use('db');
      const date = window.hubToday();
      await db.doc(`data/hub/readings/rate-${date}-${metricId}-${window.hubRater}`)
        .set({ metric: metricId, date, value, by: window.hubRater, note: 'Rated on the hub', source: 'Opinion', at: new Date().toISOString() });
    } catch (e) { saved = false; }
    document.querySelectorAll('#unsaved').forEach((p) => { p.hidden = saved; });
  }

  // A number nobody fetches for us: typed in here, once a day at most. Typing it again the same day replaces it.
  async function saveHand(metricId, value) {
    let saved = true;
    try {
      const db = await claude.use('db'), date = window.hubToday();
      await db.doc(`data/hub/readings/hand-${date}-${metricId}`).set({ metric: metricId, date, value, by: window.hubRater, note: '', source: 'Typed in', at: new Date().toISOString() });
    } catch (e) { saved = false; }
    document.querySelectorAll('#unsaved').forEach((p) => { p.hidden = saved; });
  }

  function spark(box, rows, unit) {
    box.replaceChildren();
    const W = Math.max(120, box.clientWidth || 300), H = 54, m = { t: 8, r: 8, b: 16, l: 8 };
    const pts = rows.map((r) => ({ d: new Date(String(r.date) + 'T00:00:00Z'), v: Number(r.value), date: r.date, by: r.by }));
    const x = d3.scaleUtc().domain(d3.extent(pts, (p) => p.d)).range([m.l, W - m.r]);
    const ext = d3.extent(pts, (p) => p.v); if (ext[0] === ext[1]) { ext[0] -= 1; ext[1] += 1; }
    const y = d3.scaleLinear().domain(ext).range([H - m.b, m.t]);
    const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'none')
      .attr('role', 'img').attr('aria-label', 'History: ' + pts.map((p) => fmtDate(p.date) + ' ' + fmtVal(p.v, unit)).join(', '));
    svg.append('path').attr('d', d3.line().x((p) => x(p.d)).y((p) => y(p.v))(pts)).style('fill', 'none').style('stroke', dash.colors[0]).style('stroke-width', 2);
    svg.selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(p.d)).attr('cy', (p) => y(p.v)).attr('r', 3.5).style('fill', dash.colors[0]);
    svg.selectAll('text.lab').data([pts[0], pts[pts.length - 1]]).join('text').attr('class', 'lab')
      .attr('x', (p, i) => i ? W - m.r : m.l).attr('y', H - 2).attr('text-anchor', (p, i) => i ? 'end' : 'start')
      .style('font-size', '10px').style('fill', 'var(--cds-text-secondary)').text((p) => pts[pts.length - 1].d - pts[0].d > 300 * 86400000 ? d3.utcFormat("%b '%y")(p.d) : fmtDate(p.date));
    const tip = document.createElement('div'); tip.className = 'hub-tip'; tip.hidden = true; box.append(tip);
    svg.on('pointermove', (ev) => {
      const [mx] = d3.pointer(ev); const p = pts[d3.leastIndex(pts, (q) => Math.abs(x(q.d) - mx))];
      const sx = box.clientWidth / W;
      tip.hidden = false; tip.style.left = (x(p.d) * sx) + 'px'; tip.style.top = y(p.v) + 'px';
      tip.textContent = fmtDate(p.date) + ': ' + fmtVal(p.v, unit) + (p.by ? ' (' + p.by + ')' : '');
    }).on('pointerleave', () => { tip.hidden = true; });
  }

  function toggleNum(id, drawing, rowId) {
    window.hubNum = window.hubNum === id ? null : id; syncKind(); dash.draw(drawing);
    const b = document.querySelector('#' + CSS.escape(rowId) + ' .hub-line-top'); if (b) b.focus({ preventScroll: true });
  }
  window.hubToggleNum = toggleNum;
  dash.draw('metrics', (el) => {
    const s = dash.data('scores'), r = dash.data('readings'), mt = dash.data('metrics');
    if (s.status !== 'ok' || !Array.isArray(s.data)) {
      el.replaceChildren();
      if (s.status === 'error' || r.status === 'error') { const p = document.createElement('p'); p.className = 'hub-warn'; p.textContent = 'The numbers did not load.'; el.append(p); }
      return;
    }
    const area = window.hubArea;
    const defs = mt.status === 'ok' ? mt.data : [];
    const readings = r.status === 'ok' ? r.data : [];
    const list = s.data.filter((m) => m.area === area && m.kind !== 'listing');
    if (!list.length) { const p = document.createElement('p'); p.className = 'hub-unchecked'; p.textContent = 'Nothing is tracked here yet. Ask Claude to add a number.'; el.replaceChildren(p); return; }
    el.replaceChildren(window.hubHeads('What we track', 'Now', 'Goal', 'Score', ''), ...list.map((m) => {
      const def = defs.find((d) => d.id === m.id) || {};
      const row = document.createElement('div'), open = window.hubNum === m.id; row.className = 'hub-line' + (open ? ' open' : ''); row.id = 'metric-' + m.id;
      const rating = m.better === 'rating', val = document.createElement('b');
      val.setAttribute('data-source', 'scores'); val.setAttribute('data-field', 'latest'); val.setAttribute('data-where', 'id=' + encodeURIComponent(m.id));
      val.textContent = rating ? fmtNum(m.latest) : fmtVal(m.latest, m.unit);
      const goal = rating ? '5 out of 5' : m.target == null ? 'Not set' : fmtVal(m.target, m.unit);
      const label = m.score != null ? window.hubWordOf(window.hubBig(window.hubWord(m.status)), m.status) : window.hubWordOf(m.status === 'stale' ? 'Ready for a check' : rating ? 'Rate it' : m.latest != null ? 'Needs a goal' : 'Not checked yet');
      row.append(window.hubLine({ name: m.name, now: m.latest == null ? ['–'] : [val], goal, score: m.score, status: m.status, label, open, fn: () => toggleNum(m.id, 'metrics', row.id) }));
      if (!open) return row;
      const how = document.createElement('div'); how.className = 'hub-m-how'; how.textContent = def.how || '';
      const dt = document.createElement('div'); dt.className = 'hub-small';
      if (m.date) dt.textContent = 'As of ' + fmtDate(m.date) + (m.prev != null ? ', was ' + fmtVal(m.prev, m.unit) + ' on ' + fmtDate(m.prev_date) : '');
      else if (m.last_ever) dt.textContent = 'Last checked ' + fmtDate(m.last_ever);

      const wide = document.createElement('div'); wide.className = 'hub-line-more'; wide.append(how);
      if (m.better !== 'rating') {
        const g = document.createElement('div'); g.className = 'hub-small';
        g.textContent = m.target == null ? 'Goal: not set yet' : (m.better === 'lower' ? 'Goal: ' + fmtVal(m.target, m.unit) + ' or lower' : 'Goal: ' + fmtVal(m.target, m.unit) + (m.unit && m.unit !== '%' && m.unit !== '$' ? ' ' + m.unit : ''));
        if (m.pace_target != null && m.pace_target !== m.target) g.textContent = `Should be at ${fmtVal(m.pace_target, m.unit)} by ${fmtDate(m.date)} to reach ${fmtVal(m.target, m.unit)}`;
        const line = document.createElement('div'); line.className = 'hub-m-line'; line.append(g, dt); wide.append(line);
      }
      const hist = readings.filter((x) => x.metric === m.id && x.value !== null && x.value !== '' && Number.isFinite(Number(x.value)))
        .sort(window.hubByDate);
      if (m.better === 'rating') {
        const mine = hist.filter((x) => x.by === window.hubRater).pop();
        const people = {}; hist.forEach((x) => { people[x.by || 'someone'] = x; });
        const who = document.createElement('div'); who.className = 'hub-small';
        const names = Object.keys(people);
        who.textContent = names.length ? 'Latest: ' + names.map((p) => p + ' ' + people[p].value + ' on ' + fmtDate(people[p].date)).join(' · ') : 'No ratings yet. 1 is bad, 3 is okay, 5 is great.';
        const rate = document.createElement('div'); rate.className = 'hub-rate';
        const lab = document.createElement('span'); lab.className = 'hub-small'; lab.textContent = window.hubRater + ', how is it right now?';
        rate.append(lab);
        [1, 2, 3, 4, 5].forEach((v) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'hub-rate-btn' + (mine && Number(mine.value) === v ? ' on' : '');
          b.textContent = v; b.setAttribute('aria-label', `Rate ${v} of 5`);
          b.addEventListener('click', () => { b.classList.add('on'); saveRating(m.id, v); });
          rate.append(b);
        });
        wide.append(rate, who);
      }
      if (def.hand) {
        const f = document.createElement('form'), lab = document.createElement('label'), put = document.createElement('input'), go = document.createElement('button');
        f.className = 'hub-form hub-hand'; lab.append('The number today ', put); put.type = 'number'; put.step = 'any'; put.required = true; put.inputMode = 'decimal'; put.setAttribute('aria-label', m.name);
        go.type = 'submit'; go.className = 'hub-btn'; go.textContent = 'Save'; f.append(lab, go);
        f.addEventListener('submit', (e) => { e.preventDefault(); const v = Number(put.value); if (put.value !== '' && Number.isFinite(v)) { go.disabled = true; saveHand(m.id, v).then(() => { go.disabled = false; }); } });
        wide.append(f);
      }
      if (hist.length >= 2) {
        const box = document.createElement('div'); box.className = 'hub-spark'; box.setAttribute('data-source', 'readings');
        wide.append(box);
        requestAnimationFrame(() => spark(box, hist, m.unit));
      }
      if (def.note) { const nt = document.createElement('div'); nt.className = 'hub-small'; nt.textContent = def.note; wide.append(nt); }
      row.append(wide);
      return row;
    }));
  });

  // ----- History
  const scopeNow = () => dash.params().scope || 'all';
  const sinceDay = () => { const n = Number(dash.params().period) || 0; return n ? new Date(Date.now() - n * 86400000).toISOString().slice(0, 10) : ''; };
  const dayOf = (d) => new Date(String(d) + 'T00:00:00Z');
  const fmtLong = (d) => d ? d3.utcFormat('%b %-d, %Y')(dayOf(d)) : '';
  const span = (cls, text) => { const e = document.createElement('span'); if (cls) e.className = cls; e.textContent = text; return e; };
  const cell = (src, field, where, text) => { const e = document.createElement('b'); e.setAttribute('data-source', src); e.setAttribute('data-field', field); e.setAttribute('data-where', where); e.textContent = text; return e; };
  const failed = (el, text) => { const p = document.createElement('p'); p.className = 'hub-warn'; p.textContent = text; el.replaceChildren(p); };

  dash.draw('scopePick', (sel) => {
    const d = dash.data('areaScores');
    sel.replaceChildren(new Option('The whole business', 'all'), ...(d.status === 'ok' ? d.data : []).map((a) => new Option(a.name, a.area)));
    sel.value = scopeNow();
    if (sel.selectedIndex < 0) sel.value = 'all';
    sel.onchange = () => dash.setParams({ scope: sel.value });
  });

  dash.draw('histLede', (el) => {
    const d = dash.data('likeForLike');
    const r = d.status === 'ok' ? d.data.find((x) => x.scope === scopeNow()) : null;
    if (!r) { el.textContent = '—'; return; }
    if (r.scope === 'listings') {
      const log = dash.data('listingLog'), n = log.status === 'ok' ? log.data.reduce((t, x) => t + x.updates, 0) : 0;
      el.textContent = n ? `${n} ${n === 1 ? 'update' : 'updates'} logged across our listings in this period. The score drops on its own as places go past their schedule.` : 'No listing updates logged in this period.';
      return;
    }
    if (!r.metrics) { el.textContent = r.name + ' has nothing to compare in this period yet. A number needs at least two checks.'; return; }
    const w = 'scope=' + encodeURIComponent(r.scope), it = r.scope === 'all' ? 'the business' : r.name, n = cell('likeForLike', 'metrics', w, r.metrics);
    el.replaceChildren(...(r.metrics === 1 ? ['Looking at the ', n, ' number'] : ['Looking only at the ', n, ' numbers']), ' we checked more than once, ' + it + (r.change ? ' is ' + (r.change > 0 ? 'up ' : 'down ') : ' has stayed level'));
    if (r.change) { const c = cell('likeForLike', 'change', w, Math.abs(r.change)); c.style.color = r.change > 0 ? 'var(--color-ok)' : 'var(--color-fg)'; el.append(c, Math.abs(r.change) === 1 ? ' point' : ' points'); }
    el.append(' from the first check to the latest.');
  });

  dash.draw('histChart', (el) => {
    const d = dash.data('scoreHistory');
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok') { el.replaceChildren(); if (d.status === 'error') failed(el, 'The history did not load.'); return; }
    const since = sinceDay();
    const pts = d.data.filter((r) => r.scope === scopeNow() && r.date >= since);
    while (pts.length && pts[0].score == null) pts.shift();
    if (!pts.some((p) => p.score != null)) { const p = document.createElement('p'); p.className = 'hub-unchecked'; p.textContent = 'Nothing has been checked here in this period.'; el.replaceChildren(p); return; }
    el.replaceChildren();
    const W = Math.max(240, el.clientWidth), H = 260, m = { t: 12, r: 14, b: 26, l: 104 };
    const ext = d3.extent(pts, (p) => dayOf(p.date));
    if (+ext[0] === +ext[1]) { ext[0] = d3.utcDay.offset(ext[0], -3); ext[1] = d3.utcDay.offset(ext[1], 3); }
    const x = d3.scaleUtc().domain(ext).range([m.l, W - m.r]), y = d3.scaleLinear().domain([0, 100]).range([H - m.b, m.t]);
    const first = pts.find((p) => p.score != null), last = [...pts].reverse().find((p) => p.score != null);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
      .attr('aria-label', `Score from ${first.score} on ${fmtLong(first.date)} to ${last.score} on ${fmtLong(last.date)}`);
    [[0, 60, '--hub-low'], [60, 80, '--hub-yellow'], [80, 95, '--color-ok'], [95, 100, '--hub-gold']].forEach(([a, b, c]) => {
      svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', y(b)).attr('height', y(a) - y(b)).style('fill', `var(${c})`).style('opacity', .1);
    });
    [[95, 'Golden'], [80, 'Healthy'], [60, 'Getting there'], [0, 'Room to grow']].forEach(([v, name]) => {
      svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--cds-chart-grid)');
      svg.append('text').attr('x', m.l - 6).attr('y', y(v)).attr('dy', v === 95 ? '0.1em' : v === 0 ? '0' : '0.35em').attr('text-anchor', 'end').text(name + ' ' + v);
    });
    const days = (ext[1] - ext[0]) / 86400000, tf = d3.utcFormat(days > 300 ? "%b '%y" : '%b %-d');
    let ticks = x.ticks(Math.max(3, Math.floor((W - m.l - m.r) / 80))).filter((t) => +t === +d3.utcDay(t));
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (t) => Math.min(x(t), W - m.r - 16)).attr('y', H - 6).attr('text-anchor', 'middle').text(tf);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (a.score == null || b.score == null) continue;
      svg.append('line').attr('x1', x(dayOf(a.date))).attr('y1', y(a.score)).attr('x2', x(dayOf(b.date))).attr('y2', y(b.score))
        .style('stroke', dash.colors[0]).style('stroke-width', 2.5).style('stroke-linecap', 'round').style('stroke-dasharray', a.counted === b.counted ? null : '2 6');
    }
    const shown = pts.filter((p) => p.score != null);
    const dots = svg.selectAll('circle').data(shown).join('circle').attr('cx', (p) => x(dayOf(p.date))).attr('cy', (p) => y(p.score)).attr('r', shown.length > 40 ? 2.5 : 4)
      .style('fill', (p) => window.hubColor(window.hubStatusOf(p.score))).style('stroke', 'var(--color-panel)').style('stroke-width', 1.5);
    const tip = document.createElement('div'); tip.className = 'hub-tip'; tip.hidden = true; el.append(tip);
    svg.style('touch-action', 'pan-y').on('pointermove pointerdown', (ev) => {
      const [mx] = d3.pointer(ev), i = d3.leastIndex(shown, (q) => Math.abs(x(dayOf(q.date)) - mx)), p = shown[i];
      const n = `${p.checked} ${p.checked === 1 ? 'number' : 'numbers'} checked`;
      tip.replaceChildren(span('', `${fmtLong(p.date)}: `), Object.assign(document.createElement('b'), { textContent: p.score }), document.createElement('br'), span('', n));
      tip.hidden = false;
      const px = x(dayOf(p.date)), tw = tip.offsetWidth, th = tip.offsetHeight;
      tip.style.left = Math.max(0, Math.min(W - tw, px - tw / 2)) + 'px';
      tip.style.top = (y(p.score) - th - 10 < 0 ? y(p.score) + 12 : y(p.score) - th - 10) + 'px';
      dots.style('stroke', (q) => q === p ? 'var(--color-fg)' : 'var(--color-panel)');
    }).on('pointerleave', () => { tip.hidden = true; dots.style('stroke', 'var(--color-panel)'); });
  });

  const inScope = () => { const d = dash.data('metricTrends'); return d.status === 'ok' ? d.data.filter((m) => scopeNow() === 'all' || m.area === scopeNow()) : null; };

  dash.draw('moves', (el) => {
    const rows = inScope(), rd = dash.data('readings'), as = dash.data('areaScores');
    if (!rows) { el.replaceChildren(); if (dash.data('metricTrends').status === 'error') failed(el, 'The history did not load.'); return; }
    if (scopeNow() === 'listings') {
      const log = dash.data('listingLog');
      el.replaceChildren(...(log.status === 'ok' ? log.data : []).map((x) => {
        const row = document.createElement('div'); row.className = 'hub-move';
        const left = document.createElement('div'), nm = document.createElement('div'); nm.className = 'hub-m-name'; nm.textContent = x.name;
        const v = document.createElement('div'); v.className = 'hub-small';
        if (x.updates) v.append('Updated ', cell('listingLog', 'updates', 'id=' + encodeURIComponent(x.id), x.updates), x.updates === 1 ? ' time' : ' times', ', last on ' + fmtLong(x.last));
        else v.textContent = 'No updates logged';
        left.append(nm, v); row.append(left); return row;
      }));
      return;
    }
    const list = rows.filter((m) => m.checks).sort((a, b) => (b.checks > 1) - (a.checks > 1) || Math.abs(b.change || 0) - Math.abs(a.change || 0) || Math.abs(b.direction || 0) - Math.abs(a.direction || 0) || a.order - b.order);
    if (!list.length) { const p = document.createElement('p'); p.className = 'hub-unchecked'; p.textContent = 'No checks in this period.'; el.replaceChildren(p); return; }
    const areaName = (id) => ((as.status === 'ok' ? as.data : []).find((a) => a.area === id) || {}).name || '';
    const since = sinceDay(), boxes = [], up = list.filter((m) => m.direction > 0), down = list.filter((m) => m.direction < 0), rest = list.filter((m) => !m.direction), all = window.hubAllMoves;
    const parts = [['Going up', all ? up : up.slice(0, 3)], ['Dipped', all ? down : down.slice(0, 3)], ['No change, or only checked once', all ? rest : []]].filter((p) => p[1].length);
    const oneMove = (m) => {
      const row = document.createElement('div'); row.className = 'hub-move'; row.id = 'move-' + m.id;
      const left = document.createElement('div'), w = 'id=' + encodeURIComponent(m.id);
      const show = (v) => m.better === 'rating' ? fmtNum(v) + ' / 5' : fmtVal(v, m.unit);
      const nm = document.createElement('div'); nm.className = 'hub-m-name'; nm.textContent = m.name;
      if (scopeNow() === 'all') nm.append(span('hub-badge', areaName(m.area)));
      const vals = document.createElement('div'); vals.className = 'hub-move-vals';
      const verdict = document.createElement('div'); verdict.className = 'hub-move-verdict';
      const right = document.createElement('div');
      if (m.checks < 2) {
        vals.append(cell('metricTrends', 'last_value', w, show(m.last_value)), span('hub-small', ' on ' + fmtLong(m.last_date)));
        verdict.textContent = 'First check, nothing to compare yet'; verdict.style.color = 'var(--color-fg-muted)';
      } else {
        vals.append(cell('metricTrends', 'first_value', w, show(m.first_value)), ' to ', cell('metricTrends', 'last_value', w, show(m.last_value)), span('hub-small', ` · ${fmtLong(m.first_date)} to ${fmtLong(m.last_date)}`));
        const dir = m.direction > 0 ? 'Improved' : m.direction < 0 ? 'Dipped' : 'No change';
        const pts = m.change ? `, ${m.change > 0 ? '+' : '−'}${Math.abs(m.change)} points` : '';
        const tr = { early: `too early to call a trend (${m.checks} checks)`, improving: 'improving three checks in a row', slipping: 'dipping three checks in a row', flat: 'flat for the last three checks', mixed: 'up and down lately, no clear trend' }[m.trend];
        verdict.textContent = `${dir}${pts} · ${tr}`;
        verdict.style.color = m.direction > 0 ? 'var(--color-ok)' : m.direction < 0 ? 'var(--color-fg)' : 'var(--color-fg-muted)';
        const box = document.createElement('div'); box.className = 'hub-spark'; box.setAttribute('data-source', 'readings'); right.append(box);
        const hist = (rd.status === 'ok' ? rd.data : []).filter((r) => r.metric === m.id && r.value !== null && r.value !== '' && Number.isFinite(Number(r.value)) && String(r.date) >= since).sort(window.hubByDate);
        boxes.push([box, hist, m.unit]);
      }
      left.append(nm, vals, verdict); row.append(left, right);
      return row;
    };
    el.replaceChildren(...parts.flatMap(([t, ms]) => [make('h3', 'hub-move-h', t), ...ms.map(oneMove)]));
    if (list.length > Math.min(up.length, 3) + Math.min(down.length, 3)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'hub-quiet'; b.style.cssText = 'justify-self: start; align-self: flex-start; padding: 12px 0'; b.textContent = window.hubAllMoves ? 'Show fewer' : `Show all ${list.length}`; b.addEventListener('click', () => { window.hubAllMoves = !window.hubAllMoves; dash.draw('moves'); dash.draw('movesNone'); }); el.append(b); }
    boxes.forEach((b) => spark(...b));
  });

  dash.draw('movesNone', (el) => {
    const rows = inScope();
    if (!rows || scopeNow() === 'listings') { el.textContent = rows ? '' : '—'; return; }
    const n = rows.filter((m) => !m.checks).length;
    if (n === rows.length) { el.textContent = ''; return; }
    el.textContent = !n || !window.hubAllMoves ? '' : n === 1 ? '1 more number here has no checks in this period.' : `${n} more numbers here have no checks in this period.`;
  });

  // ----- Places we're listed
  const EVERY = [[7, 'week'], [14, '2 weeks'], [30, 'month'], [60, '2 months'], [90, '3 months'], [180, '6 months'], [365, 'year']];
  const everyWord = (n) => (EVERY.find(([d]) => d === n) || [n, n + ' days'])[1];
  const GROUPS = { website: 'Our own site', directory: 'Directories', social: 'Social media', other: 'Everything else' };
  const DEFAULTS = {
    website: [30, 'Prices, packages and photos change here first.'], directory: [90, 'A seasonal check keeps prices, photos and policies right.'],
    social: [90, 'A seasonal check of the bio, link and pinned posts.'], other: [90, 'A seasonal check is enough until it brings in work.']
  };
  async function change(fn) {
    let saved = true;
    try { const db = await claude.use('db'); await fn(db); } catch (e) { saved = false; }
    document.querySelectorAll('[data-list-unsaved]').forEach((p) => { p.hidden = saved; });
    return saved;
  }
  const logUpdate = (id, date) => change((db) => db.doc(`data/hub/listing_updates/${date}-${id}`).set({ listing: id, date, by: window.hubRater, at: new Date().toISOString() }));
  const button = (cls, text, fn) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text;
    b.addEventListener('click', async () => { b.disabled = true; await fn(b); b.disabled = false; });
    return b;
  };


  dash.draw('week', (el) => {
    const d = dash.data('thisWeek');
    if (d.status !== 'ok') { el.replaceChildren(); if (d.status === 'error') failed(el, "This week's list did not load."); return; }
    if (!d.data.length) { const p = document.createElement('p'); p.className = 'hub-unchecked'; p.textContent = 'Nothing to suggest right now. Everything we checked is healthy.'; el.replaceChildren(p); return; }
    const week = window.hubMonday(), today = window.hubToday(), path = (x) => `data/hub/actions_done/${week}-${x.id}`;
    const save = (x, i, more) => change(async (db) => {
      await db.doc(path(x)).set({ week, action: x.id, area: x.area, title: x.title, date: today, by: window.hubRater, at: new Date().toISOString(), flag: x.flag, slot: i, ...more });
      if (more.skip || !x.id.startsWith('L-')) return;
      if (x.flag) await db.doc('data/hub/listings/' + x.id.slice(2)).update({ flag: '' });
      await db.doc(`data/hub/listing_updates/${today}-${x.id.slice(2)}`).set({ listing: x.id.slice(2), date: today, by: window.hubRater, at: new Date().toISOString() });
    });
    const undo = (x) => change(async (db) => {
      await db.doc(path(x)).delete();
      if (!x.id.startsWith('L-')) return;
      if (x.flag) await db.doc('data/hub/listings/' + x.id.slice(2)).update({ flag: x.flag });
      await db.doc(`data/hub/listing_updates/${x.date}-${x.id.slice(2)}`).delete();
    });
    el.replaceChildren(...d.data.map((x, i) => {

      const done = x.state === 'done', row = document.createElement('div'), plant = window.hubPlantOf(x.area); row.className = 'hub-step' + (done ? ' done' : ''); row.id = 'do-' + x.id; row.setAttribute('data-step', x.id);
      const part = span('hub-step-part', ''), dot = document.createElement('i'); dot.style.background = plant.color; part.append(dot, x.area_name);
      const w = document.createElement('div'); w.className = 'hub-small';
      if (done) w.textContent = x.by ? 'Checked off by ' + x.by + '.' : 'Checked off.';
      else { w.append(x.why); if (x.gain >= 1) w.append(' Reaching the goal adds ', cell('thisWeek', 'gain', 'id=' + encodeURIComponent(x.id), x.gain), x.gain === 1 ? ' point.' : ' points.'); }
      const side = span('hub-step-do', '');
      if (done) side.append(button('hub-quiet', 'Undo', () => undo(x)));
      else side.append(button('hub-quiet', 'Done', () => { window.hubRest(null); plant.sway(); return save(x, i, {}); }), button('hub-quiet plain', 'Skip this week', () => { window.hubRest(null); return save(x, i, { skip: true }); }));
      row.append(part, span('hub-step-title', x.title), w, side);
      if (!done) {
        row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') window.hubRest(x.id); }); row.addEventListener('pointerleave', () => window.hubRest(null));
        row.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) window.hubRest(x.id); }); row.addEventListener('focusout', () => window.hubRest(null));
      }
      return row;
    }));
  });

  dash.draw('listings', (el) => {
    const d = dash.data('listingStatus');
    if (d.status !== 'ok') { el.replaceChildren(); if (d.status === 'error') failed(el, 'The listings did not load.'); return; }
    const here = d.data.filter((l) => l.area === window.hubArea);
    if (!here.length) { const p = document.createElement('p'); p.className = 'hub-unchecked'; p.textContent = 'No places yet. Add the first one below.'; el.replaceChildren(p); return; }
    const today = window.hubToday(), out = [];
    Object.keys(GROUPS).forEach((g) => {
      const list = here.filter((l) => (GROUPS[l.group] ? l.group : 'other') === g);
      if (!list.length) return;
      list.forEach((l) => {
        const w = 'id=' + encodeURIComponent(l.id), path = 'data/hub/listings/' + l.id;
        const row = document.createElement('div'), open = window.hubNum === 'L-' + l.id; row.className = 'hub-line' + (open ? ' open' : ''); row.id = 'metric-L-' + l.id;
        const n = document.createElement('b'); n.setAttribute('data-source', 'listingStatus'); n.setAttribute('data-field', 'since'); n.setAttribute('data-where', w); n.textContent = l.since;
        const label = l.flag ? window.hubWordOf('Needs a fix', 'red') : l.last ? window.hubWordOf(window.hubBig(window.hubWord(l.status)), l.status) : window.hubWordOf(l.planned ? 'Not listed yet' : 'No update logged');
        row.append(window.hubLine({ name: l.name, now: l.last ? (l.since === 0 ? ['Today'] : [n, l.since === 1 ? ' day ago' : ' days ago']) : ['–'], goal: 'Every ' + everyWord(l.every), score: l.score, status: l.status, label, open, fn: () => window.hubToggleNum('L-' + l.id, 'listings', row.id) }));
        if (!open) { out.push(row); return; }
        const how = document.createElement('div'); how.className = 'hub-m-how';
        if (l.planned) how.textContent = "We're not on this one yet, so it isn't part of the score.";
        else if (!l.last) how.textContent = 'No update logged yet.';
        else how.textContent = `Updated ${fmtLong(l.last)}${l.by ? ' by ' + l.by : ''}. ${l.due < today ? 'Was due' : 'Next due'} ${fmtLong(l.due)}.`;
        const wide = document.createElement('div'); wide.className = 'hub-line-more'; wide.append(how);
        if (/^https?:\/\//.test(l.url)) { const a = document.createElement('a'); a.className = 'hub-link hub-small'; a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Open this page'; wide.append(a); }
        if (l.flag) {
          const f = document.createElement('div'); f.className = 'hub-flag'; f.append(l.flag + ' ', button('hub-quiet', 'Mark as fixed', () => change((db) => db.doc(path).update({ flag: '' })))); wide.append(f);
        }
        const act = document.createElement('div'); act.className = 'hub-act';
        if (l.planned) act.append(button('hub-btn', "We're on it now", () => change(async (db) => {
          await db.doc(path).update({ status: 'listed' });
          await db.doc(`data/hub/listing_updates/${today}-${l.id}`).set({ listing: l.id, date: today, by: window.hubRater, at: new Date().toISOString() });
        })));
        else if (l.last === today) act.append(span('', 'Updated today'), button('hub-quiet', 'Undo', () => change((db) => db.doc(`data/hub/listing_updates/${today}-${l.id}`).delete())));
        else act.append(button('hub-btn', 'Updated today', () => logUpdate(l.id, today)));
        const lab = document.createElement('label'); lab.append('Update every ');
        const sel = document.createElement('select'); sel.className = 'dash-select'; sel.setAttribute('aria-label', 'How often to update ' + l.name);
        const opts = EVERY.some(([n]) => n === l.every) ? EVERY : [...EVERY, [l.every, l.every + ' days']].sort((a, b) => a[0] - b[0]);
        opts.forEach(([n, t]) => sel.append(new Option(t + (n === l.suggested ? ' (suggested)' : ''), n)));
        sel.value = String(l.every);
        sel.addEventListener('change', () => change((db) => db.doc(path).update({ days: Number(sel.value) })));
        lab.append(sel); act.append(lab);
        const stop = button('hub-quiet', 'Remove', async (b) => {
          if (b.dataset.sure) await change((db) => db.doc(path).update({ active: false }));
          else { b.dataset.sure = '1'; b.textContent = 'Press again to remove'; }
        });
        act.append(stop);
        wide.append(act);
        const why = document.createElement('div'); why.className = 'hub-small';
        why.textContent = (l.picked && l.every !== l.suggested ? `You picked every ${everyWord(l.every)}. Claude suggests every ${everyWord(l.suggested)}: ` : `Claude suggests every ${everyWord(l.suggested)}: `) + l.why;
        wide.append(why); row.append(wide); out.push(row);
      });
    });
    el.replaceChildren(window.hubHeads(window.hubArea === 'listings' ? 'Where we\'re listed' : 'Our profile', 'Last updated', 'Goal', 'Score', ''), ...out);
  });

  dash.draw('placePick', (sel) => {
    const d = dash.data('listingStatus'), was = sel.value;
    sel.replaceChildren(...(d.status === 'ok' ? d.data : []).filter((l) => !l.planned && l.area === window.hubArea).map((l) => new Option(l.name, l.id)));
    if (was) sel.value = was;
  });

  document.querySelectorAll('[data-add-place]').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = new FormData(f), name = String(v.get('place') || '').trim(), group = String(v.get('group'));
    let url = String(v.get('link') || '').trim();
    if (!name) return;
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    const known = dash.data('listings'), top = known.status === 'ok' ? Math.max(0, ...known.data.map((l) => Number(l.order) || 0)) : 0;
    const [suggested, why] = DEFAULTS[group] || DEFAULTS.other;
    if (await change((db) => db.collection('data/hub/listings').add({ name, group, url: url === 'https://' ? '' : url, status: String(v.get('listed')), suggested, why, order: top + 1, active: true }))) f.reset();
  }));
  document.querySelectorAll('[data-log-past]').forEach((f) => {
    const day = f.querySelector('input[type="date"]');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = new FormData(f), date = String(v.get('day') || ''), id = String(v.get('listing') || '');
      if (!id || !/^\d{4}-\d\d-\d\d$/.test(date) || date > window.hubToday()) return;
      if (await logUpdate(id, date) && day) day.value = '';
    });
  });
})();
