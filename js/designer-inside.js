// The Building Designer's Inside view: what goes in the building, one floor at a time. A lineup on the left (the
// kind of building, its places, their areas, their furniture); a place is dropped whole or an area painted, and the
// plan shows each worked out as it is drawn. The arithmetic is js/inside.js, the working out js/inside-plan.js in
// the furnishing workers. Saved with the design: design.inside.
(function () {
  const MB = window.MB, U = MB.util, D = MB.doc, ui = MB.ui, N = MB.inside, Dz = MB.designer, h = U.h, In = (Dz.inside = {});
  const state = Dz.state, K = Dz.kit; // (K: the designer's own helpers, js/designer.js)
  const st = (In.state = { sel: null, area: null, tool: null, drag: null, hover: null, ghost: null, piece: null, mode: 'places', open: new Set(['type', 'up']), meta: null, asked: false, find: '' });
  const floor = () => state.floor || 0, list = () => (K.cur() ? N.reach(K.cur().inside, K.topFloor(K.cur())) : []), live = () => (st.drag && st.drag.list) || list(), here = () => live().filter((z) => N.on(z, floor()) && !z.shaft), shafts = () => live().filter((z) => z.shaft && N.on(z, floor())), rooms = () => list().filter((z) => !z.shaft);
  const label = (k) => (st.meta && st.meta.areas[k] ? st.meta.areas[k].label : k), zoneOf = (id) => live().find((z) => z.id === id) || null;
  let polys = [], ways = [];
  // every floor's outlines, and a floor's height to the next
  const all = () => { const d = K.shown(); return d ? Object.assign(Array.from({ length: K.topFloor(d) + 1 }, (_, k) => K.outlines(d, k)), { [-1]: K.outlines(d, -1) }) : []; }, FH = () => { const l = K.levels(K.shown()); return l && l[floor()] ? l[floor()].fh : N.heights(null, K.fhOf(K.shown())).fh; };
  const placeAreas = (p) => (st.meta && st.meta.places[p] ? st.meta.places[p].areas : []), once = (k) => (st.meta && st.meta.areas[k] ? st.meta.areas[k].building : null);
  // the people a place holds, near enough: what a second stair is asked for by
  const crowd = (z) => { const p = st.meta && st.meta.places[z.place], m2 = (z.rect[2] - z.rect[0]) * (z.rect[3] - z.rect[1]); return p && (p.kind === 'eat' || p.kind === 'bar' || /ballroom/.test(z.place)) ? m2 * 0.45 : m2 * 0.1; };
  // the same work done for another floor than the one on the plan
  const onFloor = (k, fn) => { const was = [polys, ways], d = K.shown(); if (k !== floor()) { polys = K.outlines(d, k); ways = K.ways(d, k); } try { return fn(); } finally { [polys, ways] = was; } };
  const look = () => { const d = K.shown(); polys = d ? K.outlines(d, floor()) : []; ways = d ? K.ways(d, floor()) : []; };

  // ---- worked out by the workers ------------------------------------------------------------
  const pool = [], waiting = [], got = new Map(), asked = new Set(); let nextId = 1;
  const job = (inside, done) => { waiting.push({ inside, done, id: nextId++ }); pump(); };
  const start = () => {
    const w = { on: null, w: new Worker('js/furnish-worker.js?v=540') };
    w.w.onmessage = (e) => { const j = w.on; w.on = null; try { if (j) j.done(e.data.plan || { fail: 'something went wrong working it out', error: e.data.error }); } finally { pump(); } };
    w.w.onerror = () => { const j = w.on; w.on = null; try { if (j) j.done({ fail: 'something went wrong working it out' }); } finally { pump(); } };
    pool.push(w); return w;
  };
  const pump = () => { while (waiting.length) { let w = pool.find((q) => !q.on); if (!w && pool.length < 3) w = start(); if (!w) return; w.on = waiting.shift(); w.w.postMessage({ inside: w.on.inside, id: w.on.id }); } };
  In.busy = () => waiting.length + pool.filter((w) => w.on).length;
  const H = () => { const l = K.levels(K.shown()); return l && l[floor()] ? N.level(l[floor()]).H : N.heights(K.shown()).H; };
  const house = () => N.house(K.cur());
  // a zone's plan: { plan, entry, frame }, plan null while it is being worked out
  const planOf = (z) => {
    // (a hall waits for the places round it: their doors are its doors)
    let a = null; if (z.hall) { const by = N.besideHall(z, live(), ways).map(planOf); a = N.askHall(z, live(), polys, ways, N.intoHall(z, by), { H: H(), ...house() }); if (by.some((b) => !b.plan)) { const was = (st.last && st.last[z.id]) || {}; return Object.assign(a, { plan: was.p || null, key: was.key || '', wait: true }); } } else a = N.ask(z, live(), polys, ways, { H: H(), ...house() });
    const key = JSON.stringify(a.q), p = got.get(key) || null;
    if (!p && !st.drag && !asked.has(key)) {
      asked.add(key); for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].zone === z.id) { asked.delete(waiting[i].key); waiting.splice(i, 1); } // (what was asked of it before is out of date)
      job(a.q, (r) => { asked.delete(key); got.set(key, r); if (got.size > 400) got.delete(got.keys().next().value); if (state.mode === 'inside' && state.root && state.root.isConnected) { K.drawCanvas(); side(); } });
      const w = waiting.find((q) => q.inside === a.q); if (w) Object.assign(w, { zone: z.id, key });
    }
    if (p) st.last = Object.assign(st.last || {}, { [z.id]: { q: a.q, p, key } });
    if (!z.hall) N.settled(a, p);
    return Object.assign(a, { plan: p, key });
  };
  // the same with the pieces changed by hand over it. stale: some are of a layout it no longer has
  const planBase = planOf, last = new Map();
  const planWith = (z) => {
    // (what stands or hangs where an open stair is, taken out)
    const a = planBase(z), p = a.plan, hits = N.outOfWay(z, p, a.frame, live(), polys);
    if (!p || !p.json || (!hits.length && (!z.edits || !z.edits.length))) { if (p) last.set(z.id, { key: a.key, plan: p }); return a; }
    const { use, stale } = N.editsOver(z, a.key, a.frame, hits, p); a.stale = stale && !a.wait; if (!use.length) return a;
    const key = a.key + JSON.stringify(use), q = got.get(key), old = last.get(z.id);
    if (q) { last.set(z.id, { key: a.key, plan: q }); return Object.assign(a, { plan: Object.assign({}, p, q), key }); }
    if (!asked.has(key)) { asked.add(key); job({ op: 'edit', json: p.json, edits: use }, (r) => { asked.delete(key); got.set(key, r.fail ? p : r); if (state.mode === 'inside') { K.drawCanvas(); side(); } }); }
    return Object.assign(a, { plan: old && old.key === a.key ? Object.assign({}, p, old.plan) : p });
  };
  In.worked = (key) => got.get(key) || null; // (js/inside-live.js: what is worked out already)
  In.planOf = (id) => { const z = zoneOf(id); return z ? planWith(z) : null; };
  // the areas of a whole place as the builder divided it, in the design's meters: to be drawn on from there
  const opened = (z) => { // (its layout, not the pieces moved in it)
    const a = planOf(z), p = a.plan; if (!p || !p.areas) return null; let n = 0;
    const areas = p.areas.filter((q) => !q.inset).map((q) => ({ id: 'a' + ++n, type: q.kind, rect: a.frame.backBox(q.rect) }));
    return N.fill({ rect: z.rect, areas });
  };

  // ---- changes ------------------------------------------------------------------------------
  const save = (l, text) => K.upd({ inside: l }, text);
  const set = (id, patch, text) => save(list().map((z) => (z.id === id ? Object.assign({}, z, patch) : z)), text);
  const without = (z, ...ks) => { const o = Object.assign({}, z); for (const k of ks) delete o[k]; return o; };
  const remove = (id) => { st.sel = st.area = null; save(list().filter((z) => z.id !== id), 'Remove from the inside'); };
  const pick = (tool) => { st.tool = st.tool && st.tool.key === tool.key ? null : tool; st.ghost = st.hover = null; st.turn = 0; if (st.tool) st.mode = st.tool.piece ? 'pieces' : 'places'; K.render(); };
  const dropPlace = (tool, rect) => {
    const l = list(), id = N.uid(l, 'z'), z = { id, floor: floor(), name: tool.name, place: tool.place, ...(tool.only ? { only: tool.only } : {}), rect, seed: 1 + l.length * 7 };
    st.sel = id; st.area = null; st.tool = null; save([...l, z], 'Add ' + tool.name);
  };
  const paint = (type, rect) => {
    const r = N.paint(rooms(), floor(), type, rect, { open: opened, walled: (k) => !!st.meta.areas[k].walled, names: (k) => 'My own place' });
    if (r.fail) return ui.toast(r.fail); const left = new Set(r.list.map((z) => z.id)), gone = rooms().filter((z) => !left.has(z.id)).map((z) => z.name);
    st.sel = r.id; st.area = r.area || null; save([...r.list, ...list().filter((z) => z.shaft)], 'Paint ' + label(type).toLowerCase()); if (gone.length) ui.toast('Painted over: ' + gone.join(', ') + '. Undo brings it back.');
  };
  const layOut = () => {
    const l = N.LINEUPS[N.kindOf(K.cur())]; if (!l) return ui.toast('There is no ready lineup for this kind of building yet. Drop places on it from the list, or choose Golf clubhouse as its type to see one.'); look(); st.roll = (st.roll || 0) + 1; const P = all();
    if (P.length > 1) {
      const d = K.shown(), every = l && N.layoutAll(P, P.map((_, k) => K.ways(d, k)), l, st.roll - 1, FH(), { areasOf: placeAreas, once }); if (!every) return ui.toast('The ground floor is too small or too odd a shape to lay out whole. Drop places on it one at a time.');
      const ids = []; for (const z of every) { z.id = N.uid(ids, z.shaft ? 's' : z.hall ? 'h' : 'z'); ids.push(z); } st.sel = st.area = null; return save(every, 'Lay out the building');
    }
    const made = l && N.layout(polys, ways, l, floor(), st.roll - 1); if (!made) return ui.toast('This floor is too small or too odd a shape to lay out whole. Drop places on it one at a time.');
    const keep = list().filter((z) => z.floor !== floor()), ids = keep.slice(); for (const z of made) { z.id = N.uid(ids, z.hall ? 'h' : 'z'); ids.push(z); }
    st.sel = st.area = null; save([...keep, ...made], 'Lay out the floor');
  };

  // ---- stairs and elevators -----------------------------------------------------------------
  const FACES = ['s', 'e', 'n', 'w'], floorName = N.floorName;
  // where the one held would go with the pointer at w. An open stair goes one floor up (from the top floor: down to
  // the one below), the rest every floor of the building.
  const perch = (w) => { const t = st.tool, P = all(), top = P.length - 1, open = N.SHAFTS[t.shaft].open, low = Math.min(floor(), N.low(list())), from = open ? Math.min(floor(), Math.max(low, top - 1)) : low; let to = open ? Math.min(top, from + 1) : top; for (; to > from || (!open && to >= floor() && to > low); to--) { const z = N.perch({ shaft: t.shaft, floor: from, to, at: floor() }, list(), P, FH(), w, st.turn ? FACES[(((st.turn % 4) + 4) % 4)] : null); if (z) return z; } return null; };
  const dropShaft = () => {
    const z = st.perch; if (all().length < 2 && floor() > -1 && !N.low(list())) return ui.toast('This building has one floor. Add another in the Plan view first.'); if (!z) return ui.toast('It has to stand on floor all the way up, clear of other stairs.');
    const made = N.clear(list(), z), id = N.uid(made.list, 's'), n = Object.assign({ id, name: N.SHAFTS[z.shaft].name }, z, { id, seed: 1 }); st.sel = id; st.area = null; st.tool = st.perch = null;
    save([...made.list, n], 'Add ' + n.name.toLowerCase()); if (made.cut.length) ui.toast('Cut back to make room: ' + [...new Set(made.cut)].join(', ') + '.');
  };
  const drawShaft = (ctx, z, ghosted) => {
    const f = N.shaftFrame(z), c = N.climb(z.shaft, f.W, f.D, FH(), { split: N.splits(z, FH()) }), s = K.view().s, open = N.SHAFTS[z.shaft].open, up = z.to > floor(), down = z.floor < floor(), poly = (pts, fill, line, w) => { ctx.beginPath(); pts.map((p) => K.toC(f.back(...p))).forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = w || 1; ctx.stroke(); } }, rc = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
    ctx.save(); if (ghosted) ctx.globalAlpha = 0.75; poly(rc([0, 0, f.W, f.D]), z.shaft === 'service' ? '#c9cdd2' : '#f7f4ee');
    for (const p of c.pads) poly(rc(p.r), '#e6dfd0'); for (const q of c.flights) { poly(rc(q.r), '#dccfb6'); const n = q.n - 1, d = (q.r[3] - q.r[1]) / n; if (d * s > 2.2) for (let i = 0; i <= n; i++) poly([[q.r[0], q.r[1] + i * d], [q.r[2], q.r[1] + i * d]], null, '#7c6f58', 0.8); }
    for (const r of c.cars) { poly(rc(r), z.shaft === 'service' ? '#9aa3ac' : '#b8c4d4', '#3a4048', 1); poly([[r[0], r[1]], [r[2], r[3]]], null, '#3a4048', 0.8); poly([[r[2], r[1]], [r[0], r[3]]], null, '#3a4048', 0.8); }
    // the way up (or, on its last floor, down): along its flights
    if (c.flights.length) { const a = c.flights[0], b = c.flights[1] || null, mid = (q) => (q.r[0] + q.r[2]) / 2, run = [[mid(a), a.r[1] + 0.15], [mid(a), a.r[3] + (b ? 0.55 : -0.2)]]; if (b) run.push([mid(b), b.r[3] + 0.55], [mid(b), b.r[1] + 0.2]); const l = up ? run : run.slice().reverse(); poly(l, null, '#b3261e', 1.8); const e = l[l.length - 1], g = l[l.length - 2], h = Math.sign(e[1] - g[1]) || 1; poly([[e[0], e[1]], [e[0] - 0.16, e[1] - h * 0.32], [e[0] + 0.16, e[1] - h * 0.32]], '#b3261e'); }
    if (open) poly([...rc([0, 0, f.W, f.D]), [0, 0]], null, '#5a5146', 1.5); else { poly([...rc([0, 0, f.W, f.D]), [0, 0]], null, '#22252a', Math.max(2, s * 0.15)); const doors = c.cars.length ? c.cars.map((r) => [(r[0] + r[2]) / 2, z.shaft === 'service' ? 1.3 : 1.05]) : [[f.W / 2, 0.95]]; for (const [x, w] of doors) poly(rc([x - w / 2, -0.1, x + w / 2, 0.14]), '#fff', '#22252a', 0.8); }
    ctx.restore(); const q = rectC(z.rect); words(ctx, up && down ? 'Up · Down' : up ? 'Up' : down ? 'Down' : '', q, 11);
    if (st.sel === z.id && !ghosted) { ctx.strokeStyle = '#4da3ff'; ctx.lineWidth = 3; ctx.strokeRect(...q); }
  };
  const shaftSettings = (z) => {
    const P = all(), S = N.SHAFTS[z.shaft], hits = [];
    // (an open stair against what is inside the places it stands in: their walls, their doors)
    if (S.open) for (let k = z.floor; k <= z.to; k++) onFloor(k, () => { for (const q of list().filter((o) => !o.shaft && !o.hall && o.floor === k && Math.min(o.rect[2], z.rect[2]) - Math.max(o.rect[0], z.rect[0]) > 0.25 && Math.min(o.rect[3], z.rect[3]) - Math.max(o.rect[1], z.rect[1]) > 0.25)) { const a = planWith(q), r = z.rect, e = a.entry, on = (k < 0 ? ' in the basement.' : ' on floor ' + (k + 1) + '.'); if (a.plan && a.plan.walls && a.plan.walls.some((w) => { const b = a.frame.backBox(w); return Math.min(b[2], r[2]) - Math.max(b[0], r[0]) > 0.03 && Math.min(b[3], r[3]) - Math.max(b[1], r[1]) > 0.03; })) hits.push('It runs into a wall inside ' + q.name + on); if (!e.none && e.x > r[0] - 0.8 && e.x < r[2] + 0.8 && e.y > r[1] - 0.8 && e.y < r[3] + 0.8) hits.push('It stands in front of the door of ' + q.name + on); } });
    const redo = (patch, text) => { const n = Object.assign({}, z, patch), mid = [(z.rect[0] + z.rect[2]) / 2, (z.rect[1] + z.rect[3]) / 2]; let r = N.perch({ id: z.id, shaft: n.shaft, floor: n.floor, to: n.to, cars: n.cars, at: Math.max(n.floor, Math.min(n.to, floor())) }, list(), P, FH(), mid, n.face); if (('to' in patch || 'floor' in patch) && N.fitsShaft(n, list(), P)) r = n; if (!r) return ui.toast('There is no room for that here.'), K.render(); const made = N.clear(list(), r); save(made.list.map((q) => (q.id === z.id ? Object.assign(n, { rect: r.rect, face: r.face }) : q)), text); if (made.cut.length) ui.toast('Cut back to make room: ' + [...new Set(made.cut)].join(', ') + '.'); };
    const opts = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => [String(a + i), floorName(a + i)]), row = (text, el) => h('div', { class: 'lib-row' }, h('span', null, text), el), lift = /^(lift|service)$/.test(z.shaft);
    return [
      h('div', { class: 'dz-step' }, lift ? 'Elevator' : 'Stairs'), ui.text(z.name, (v) => v && set(z.id, { name: v }, 'Rename'), { class: 'lib-name', id: 'dz-in-name', spellcheck: false }),
      h('div', { class: 'dim' }, `${(z.rect[2] - z.rect[0]).toFixed(1)} × ${(z.rect[3] - z.rect[1]).toFixed(1)} m` + (lift ? '' : ` · ${N.steps(FH())} steps a floor`)), h('div', { class: 'dim' }, S.tip + '.'),
      ...N.shaftNotes(z, list(), P, FH()).concat(hits).map((n) => h('div', { class: 'note warn' }, n)),
      ...([row('From', ui.select(String(z.floor), opts(-1, Math.max(-1, z.to - 1)), (v) => redo({ floor: +v }, 'Change its floors'), { id: 'dz-in-from' })), row('To', ui.select(String(z.to), opts(z.floor + 1, P.length - 1), (v) => redo({ to: +v }, 'Change its floors'), { id: 'dz-in-to' }))]),
      row('Kind', ui.select(z.shaft, Object.entries(N.SHAFTS).map(([k, q]) => [k, q.name]), (v) => redo({ shaft: v, name: z.name === S.name ? N.SHAFTS[v].name : z.name, cars: 1 }, 'Change its kind'), { id: 'dz-in-kind' })),
      row(lift ? 'Doors on the' : 'First step on the', ui.select(z.face, SIDE.slice(1), (v) => redo({ face: v }, 'Turn it'), { id: 'dz-in-face' })),
      z.shaft === 'lift' ? row('Cars', ui.select(String(z.cars || 1), [['1', 'One'], ['2', 'A pair'], ['3', 'Three']], (v) => redo({ cars: +v }, 'Change its cars'), { id: 'dz-in-cars' })) : null,
      h('div', { class: 'dz-tools' }, N.sized(z, FH()) ? null : h('button', { class: 'btn small', id: 'dz-in-refit', title: 'Give it the size its steps need at this floor height', onclick: () => redo({}, 'Make it fit') }, 'Make it fit'), h('button', { class: 'btn small danger', id: 'dz-in-remove', onclick: () => remove(z.id) }, 'Remove')),
    ];
  };

  // ---- single pieces ------------------------------------------------------------------------
  // st.mode 'pieces': a click picks a piece, not a place. st.piece: the key of the one picked, in place st.sel.
  const pieceOf = () => { const z = zoneOf(st.sel), a = z && !z.shaft && N.on(z, floor()) && st.piece && planWith(z), p = a && a.plan && a.plan.pieces && a.plan.pieces.find((q) => q.key === st.piece); return p ? { z, a, p } : null; };
  const under = (w) => { const z = N.at(here(), floor(), ...w), a = z && planWith(z); if (!a || !a.plan || !a.plan.pieces) return { z, a: null }; const [x, y] = a.frame.to(...w), hit = a.plan.pieces.filter((p) => x > p.rect[0] && x < p.rect[2] && y > p.rect[1] && y < p.rect[3]).sort((p, q) => p.flat - q.flat || q.z - p.z || (p.rect[2] - p.rect[0]) * (p.rect[3] - p.rect[1]) - (q.rect[2] - q.rect[0]) * (q.rect[3] - q.rect[1])); return { z, a, x, y, hit: hit[0] || null }; };
  // a piece as it was last set by hand (the plan drawn is a step behind while that is worked out), in the design's
  // meters: { x, y, a, spec }, and mid(a): its middle for an angle, from where it stands
  const nowOf = (z, a, p) => {
    const laid = N.hash(planBase(z).key), e = (z.edits || []).find((q) => q.key === p.key && !q.del && (q.add || z.laid === laid)) || {}, was = N.editOut({ x: p.x, y: p.y, a: p.a }, a.frame);
    const m = a.frame.back((p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2), c = Math.cos(-was.a), s = Math.sin(-was.a), l = [c * (m[0] - was.x) - s * (m[1] - was.y), s * (m[0] - was.x) + c * (m[1] - was.y)];
    return { x: e.x != null ? e.x : was.x, y: e.y != null ? e.y : was.y, a: e.a != null ? e.a : was.a, spec: e.spec || p.spec, off: (t) => [Math.cos(t) * l[0] - Math.sin(t) * l[1], Math.sin(t) * l[0] + Math.cos(t) * l[1]] };
  };
  // e: an edit in the design's meters, laid over what was there for the same piece
  const commit = (z, a, e, text) => {
    const base = planBase(z), laid = N.hash(base.key), l = (z.edits || []).filter((q) => q.add || z.laid === laid || N.holds(q, base.plan, base.frame)), i = l.findIndex((q) => q.key === e.key), old = i >= 0 ? l[i] : null; if (i >= 0) l.splice(i, 1);
    // (what was set on top of it by hand goes along, or goes with it)
    const p = a && a.plan && a.plan.pieces && a.plan.pieces.find((q) => q.key === e.key);
    if (p && p.tops.length && (e.del || e.x != null)) { const was = nowOf(z, a, p), da = e.a != null ? e.a - was.a : 0, c = Math.cos(da), s = Math.sin(da); for (let j = l.length - 1; j >= 0; j--) { const q = l[j], r = q.add && a.plan.pieces.find((k) => k.key === q.key); if (!r) continue; const x = (r.rect[0] + r.rect[2]) / 2, y = (r.rect[1] + r.rect[3]) / 2; if (!p.tops.some((k) => Math.abs(r.at - k[4]) < 0.03 && x > k[0] && x < k[2] && y > k[1] && y < k[3])) continue; if (e.del) l.splice(j, 1); else { const ox = q.x - was.x, oy = q.y - was.y; l[j] = Object.assign({}, q, { x: e.x + c * ox - s * oy, y: e.y + s * ox + c * oy, a: q.a + da }); } } }
    // (which piece it was and where it stood: so that it holds in a layout that has it there still, N.holds)
    const at = base.plan && base.plan.pieces && base.plan.pieces.find((q) => q.key === e.key), mark = e.add || (old && old.add) || !at ? {} : { role: at.role, from: base.frame.back(at.x, at.y).map((v) => +v.toFixed(3)) };
    if (!(e.del && old && old.add)) l.push(e.del ? { key: e.key, del: true, ...mark } : Object.assign({}, old || {}, e, mark)); set(z.id, { edits: l, laid }, text);
  };
  const turnBy = (da) => { const g = pieceOf(); if (!g) return; const n = nowOf(g.z, g.a, g.p), o = n.off(n.a), t = n.off(n.a + da); commit(g.z, g.a, { key: g.p.key, x: n.x + o[0] - t[0], y: n.y + o[1] - t[1], a: n.a + da }, 'Turn a piece'); };
  // changes to what a piece is, one after another: each starts from what the last one made of it, and one whose
  // layout is gone by the time it is worked out is let go
  const specs = []; let specOn = false;
  const nextSpec = () => {
    const j = specs[0]; if (!j || specOn) return; const get = () => { const z = K.cur() && K.cur().id === j.design && zoneOf(j.zone); return z && planBase(z).key === j.base ? z : null; }, z = get(), e = z && (z.edits || []).find((q) => q.key === j.key);
    if (!z || (e && e.del)) { specs.shift(); return nextSpec(); }
    specOn = true; job(Object.assign({ op: j.op, spec: (e && e.spec) || j.spec }, j.more), (r) => { specOn = false; specs.shift(); try { const n = get(); if (!n) return; if (r.fail || !r.spec) return void ui.toast(r.fail ? r.fail.replace(/^./, (c) => c.toUpperCase()) + '.' : 'That did not work.'); commit(n, null, { key: j.key, spec: r.spec }, j.text); } finally { nextSpec(); } });
  };
  const respec = (op, more, text) => { const g = pieceOf(); if (!g) return; specs.push({ op, more, text, zone: g.z.id, key: g.p.key, spec: g.p.spec, base: planBase(g.z).key, design: K.cur().id }); nextSpec(); };
  const dropPiece = () => { const g = pieceOf(); if (!g) return; st.piece = null; commit(g.z, g.a, { key: g.p.key, del: true }, 'Remove a piece'); };
  // what the brush holds over place z: as the ones it has already, else its own roll
  const held = (z, a) => {
    const t = st.tool, mine = a.plan.pieces.find((p) => p.role === t.piece && p.spec), k = mine ? JSON.stringify(mine.spec) : 'roll'; t.info = t.info || new Map(); const got1 = t.info.get(k); if (got1) return got1 === 1 ? null : got1;
    t.info.set(k, 1); job({ op: 'piece', obj: t.piece, like: mine ? mine.spec : null, seed: 1 + Math.floor((z.seed | 0) * 13) }, (r) => { if (r.fail) { ui.toast((r.fail + '.').replace(/^./, (c) => c.toUpperCase())); st.tool = null; return K.render(); } t.info.set(k, r); ghost(); }); return null;
  };
  const ghost = () => {
    const w = st.ptr; st.ghost = null; if (!st.tool || !st.tool.piece || !w) return K.drawCanvas(); const u = under(w);
    if (u.a) { const info = held(u.z, u.a); if (info) { const s = N.stand(u.a.plan, info, [u.x, u.y], st.turn || 0), pts = N.corners(info.box, s.x, s.y, s.a); st.ghost = { z: u.z, a: u.a, info, s, pts: pts.map((p) => u.a.frame.back(...p)), bad: info.high <= 0.06 ? false : N.clash(u.a.plan, N.around(pts), s.z + info.low, s.z + info.high) }; } } K.drawCanvas();
  };
  const setDown = () => {
    const g = st.ghost; if (!g) { const u = under(st.ptr); return ui.toast(u.z ? (u.a || u.z.hall ? 'One moment.' : 'That place has no furniture of its own yet.') : 'Drop a place there first: furniture stands inside one.'); }
    const z = zoneOf(g.z.id), n = 1 + Math.max(0, ...(z.edits || []).filter((e) => e.add).map((e) => +e.key.split('#')[1] || 0)), key = 'add#' + n; st.sel = z.id; st.piece = key; st.area = null;
    commit(z, g.a, Object.assign({ add: true, spec: g.info.spec, name: st.tool.name }, N.editOut(Object.assign({ key }, g.s), g.a.frame)), 'Place ' + st.tool.name.toLowerCase());
  };
  const nameOf = (z, p) => { const e = (z.edits || []).find((q) => q.key === p.key); return (e && e.name) || (st.meta && st.meta.names[p.role]) || p.role || 'Piece'; };
  const SIZES = { w: 'Width', d: 'Depth', h: 'Height', l: 'Length', r: 'Radius', n: 'Number', len: 'Length' }, said = (s) => SIZES[s] || String(s).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ').toLowerCase();
  const pieceSettings = (z) => {
    const g = pieceOf(); if (!g) return null; const { p } = g, k = JSON.stringify(p.spec), info = st.about && st.about.k === k ? st.about.r : null, mine = (z.edits || []).find((e) => e.key === p.key);
    if (!info && p.spec && (!st.about || st.about.k !== k)) { st.about = { k, r: null }; job({ op: 'about', spec: p.spec }, (r) => { if (st.about && st.about.k === k) { st.about.r = r; side(); } }); }
    return [
      h('div', { class: 'dz-step' }, 'Furniture'), h('div', { class: 'lib-name', id: 'dz-in-piece' }, nameOf(z, p)), h('div', { class: 'dim' }, `in ${z.name} · ${(p.rect[2] - p.rect[0]).toFixed(2)} × ${(p.rect[3] - p.rect[1]).toFixed(2)} m, ${(p.top - p.z).toFixed(2)} m high`),
      h('div', { class: 'dz-tools' }, h('button', { class: 'btn small', id: 'dz-in-turn', title: 'Turn it a quarter (R); [ and ] turn it a little', onclick: () => turnBy(Math.PI / 2) }, 'Turn 90°'), h('button', { class: 'btn small', id: 'dz-in-look', title: 'The same piece in another style and color (C)', onclick: () => respec('look', {}, 'Another look') }, 'Another look'), h('button', { class: 'btn small danger', id: 'dz-in-off', onclick: dropPiece }, 'Remove'),
        mine && !mine.add ? h('button', { class: 'btn small', id: 'dz-in-back', onclick: () => set(z.id, { edits: z.edits.filter((e) => e.key !== p.key) }, 'Put a piece back') }, 'Back to how it was') : null),
      p.on ? null : h('div', { class: 'lib-row' }, h('span', null, 'Off the floor'), h('input', { type: 'number', id: 'dz-in-z', min: 0, max: 6, step: 0.05, value: p.at.toFixed(2), onchange: (e) => commit(z, g.a, N.editOut({ key: p.key, x: p.x, y: p.y, a: p.a, z: Math.max(0, +e.target.value || 0) }, g.a.frame), 'Raise a piece') })),
      ...(info && info.slots ? [...info.slots.map((s) => h('div', { class: 'lib-row' }, h('span', null, said(s.k).replace(/^./, (c) => c.toUpperCase())), ui.select(String(s.v), s.opts.map((o) => [String(o), said(o)]), (v) => respec('change', { k: s.k, v: s.opts.find((o) => String(o) === v) }, 'Change a piece')))), ...info.dims.map((d) => h('div', { class: 'lib-row' }, h('span', null, said(d.k).replace(/^./, (c) => c.toUpperCase())), h('input', { type: 'range', min: d.lo, max: d.hi, step: Math.max(0.01, (d.hi - d.lo) / 60), value: d.v, onchange: (e) => respec('change', { k: d.k, v: +e.target.value }, 'Resize a piece') })))] : [h('div', { class: 'dim' }, 'Getting its styles…')]),
    ];
  };

  // ---- the plan -----------------------------------------------------------------------------
  const rectC = (r) => { const a = K.toC([r[0], r[3]]), b = K.toC([r[2], r[1]]); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; };
  const words = (ctx, text, r, max = 13) => {
    const [x, y, w, hh] = r, up = hh > w * 1.35 && text.length * max * 0.52 > w - 6, len = up ? hh : w, fs = Math.min(max, (len - 6) / (text.length * 0.53)); if (fs < 7 || Math.min(w, hh) < fs + 2) return;
    ctx.save(); ctx.translate(x + w / 2, y + hh / 2); if (up) ctx.rotate(-Math.PI / 2); ctx.font = `600 ${fs.toFixed(1)}px system-ui, sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0); ctx.fillStyle = '#15181d'; ctx.fillText(text, 0, 0); ctx.restore();
  };
  const colorOf = (k) => (st.meta && st.meta.areas[k] ? st.meta.areas[k].color : '#d8d4cb');
  const drawZone = (ctx, z) => {
    const a = planWith(z), f = a.frame, box = (r, fill, line, alpha = 1) => { const q = rectC(r); ctx.globalAlpha = alpha; if (fill) { ctx.fillStyle = fill; ctx.fillRect(...q); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = 0.6; ctx.strokeRect(...q); } ctx.globalAlpha = 1; };
    const p = a.plan && a.plan.areas ? a.plan : null;
    if (z.hall && !(p && !st.dragging(z))) { box(z.rect, '#f3ead6'); const m = z.rect, w = m[2] - m[0], d = m[3] - m[1], i = Math.min(w, d) * 0.28; box([m[0] + (w > d ? 0.6 : i), m[1] + (w > d ? i : 0.6), m[2] - (w > d ? 0.6 : i), m[3] - (w > d ? i : 0.6)], '#a8505a', null, 0.4); }
    else if (p && !st.dragging(z)) {
      box(z.rect, '#8d8a83'); for (const q of p.areas) box(f.backBox(q.rect), colorOf(q.kind));
      for (const q of p.pieces.slice().sort((u, v) => u.z - v.z)) box(f.backBox(q.rect), q.flat ? '#e4e0d8' : '#5f6871', '#2b2f35', q.flat ? 0.5 : 0.62);
      for (const w of p.walls) box(f.backBox(w), '#22252a');
    } else if (z.areas) { box(z.rect, '#55524c'); for (const q of z.areas) box(q.rect, colorOf(q.type)); } else box(z.rect, '#b9b3a6');
    const on = st.sel === z.id, q = rectC(z.rect); ctx.strokeStyle = '#22252a'; ctx.lineWidth = Math.max(2, K.view().s * 0.16); ctx.strokeRect(...q);
    // its doors: the way in, and those inside it
    const e = a.entry; if (!z.hall) { const w = e.w / 2, up = e.s === 'e' || e.s === 'w', c = K.toC([e.x, e.y]), n = w * 2 * K.view().s; ctx.fillStyle = e.none ? '#ffb4a0' : '#fff'; up ? ctx.fillRect(c[0] - 3, c[1] - n / 2, 6, n) : ctx.fillRect(c[0] - n / 2, c[1] - 3, n, 6); }
    if (p && !st.dragging(z)) for (const d of p.doors) if (d.at) { const w = d.w / 2; box(f.backBox(d.up ? [d.at[0] - 0.1, d.at[1] - w, d.at[0] + 0.1, d.at[1] + w] : [d.at[0] - w, d.at[1] - 0.1, d.at[0] + w, d.at[1] + 0.1]), '#fff'); }
    if (z.hall) words(ctx, z.name, rectC(N.bare(z.rect, shafts().map((s) => s.rect)))); else if (p && !st.dragging(z)) for (const k of p.areas) words(ctx, label(k.kind), rectC(f.backBox(k.rect)), 12.5); else if (z.areas) for (const k of z.areas) words(ctx, label(k.type), rectC(k.rect), 12.5);
    if (!z.hall && !p) { const c = [q[0] + q[2] / 2, q[1] + q[3] / 2]; ctx.fillStyle = 'rgba(20,23,28,0.82)'; const s = a.plan && a.plan.fail ? 'It won’t fit: ' + a.plan.fail : st.drag ? '' : 'Working it out…'; if (s) { ctx.font = '600 12px system-ui, sans-serif'; const w = Math.min(ctx.measureText(s).width + 18, Math.max(90, q[2] - 8)); ctx.fillRect(c[0] - w / 2, c[1] - 12, w, 24); ctx.fillStyle = a.plan && a.plan.fail ? '#ffb4a0' : '#fff'; ctx.fillText(s, c[0], c[1] + 1, w - 10); } }
    if (z.areas && !st.dragging(z)) for (const g of N.gaps(z)) { const r = rectC(g); ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = '#ff8a65'; ctx.lineWidth = 1.5; ctx.strokeRect(...r); ctx.restore(); }
    if (on) {
      ctx.strokeStyle = '#4da3ff'; ctx.lineWidth = 3; ctx.strokeRect(...q); ctx.fillStyle = '#fff';
      if (st.mode !== 'pieces') for (const [x, y] of handles(z.rect)) { const c = K.toC([x, y]); ctx.fillRect(c[0] - 4, c[1] - 4, 8, 8); ctx.lineWidth = 1.5; ctx.strokeRect(c[0] - 4, c[1] - 4, 8, 8); }
      const ar = z.areas && st.area && z.areas.find((k) => k.id === st.area); if (ar) { ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd166'; ctx.strokeRect(...rectC(ar.rect)); }
    }
  };
  st.dragging = (z) => !!(st.drag && st.drag.list && st.drag.id === z.id);
  const tag = (ctx, z) => { const q = rectC(z.rect), on = st.sel === z.id; ctx.font = '600 12px system-ui, sans-serif'; const full = ctx.measureText(z.name).width + 14, w = Math.min(full, q[2]); if (w < full * 0.75 && !on) return; /* (too narrow to be read: its areas say what it is) */ const mx = (z.rect[0] + z.rect[2]) / 2, y = !N.inPolys(polys, mx, z.rect[3] + 0.8) ? q[1] - 14 : !N.inPolys(polys, mx, z.rect[1] - 0.8) ? q[1] + q[3] + 14 : q[1] + 10; /* (outside the building where its side is an outside wall) */ ctx.fillStyle = on ? '#4da3ff' : '#2b313a'; ctx.fillRect(q[0], y - 9, w, 18); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(z.name, q[0] + 7, y + 1, w - 10); ctx.textAlign = 'center'; };
  const handles = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]], [(r[0] + r[2]) / 2, r[1]], [r[2], (r[1] + r[3]) / 2], [(r[0] + r[2]) / 2, r[3]], [r[0], (r[1] + r[3]) / 2]];
  const HANDLE = [[0, 1], [2, 1], [2, 3], [0, 3], [1], [2], [3], [0]];
  const drawPieces = (ctx) => {
    const g = pieceOf(), d = st.drag, poly = (pts) => { ctx.beginPath(); pts.map(K.toC).forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); };
    if (g) { const q = g.a.frame.backBox(g.p.rect), m = d && d.move ? [d.move[0], d.move[1]] : [0, 0], r = rectC([q[0] + m[0], q[1] + m[1], q[2] + m[0], q[3] + m[1]]); ctx.strokeStyle = d && d.bad ? '#ff8a65' : '#ffd166'; ctx.lineWidth = 2.5; ctx.strokeRect(...r); if (d && d.move) { ctx.fillStyle = d.bad ? 'rgba(255,138,101,0.5)' : 'rgba(255,209,102,0.5)'; ctx.fillRect(...r); } }
    const s = st.ghost; if (s && st.tool) { poly(s.pts); ctx.fillStyle = s.bad ? 'rgba(255,138,101,0.55)' : 'rgba(77,163,255,0.55)'; ctx.fill(); ctx.strokeStyle = s.bad ? '#ff5a2a' : '#1d6fd1'; ctx.lineWidth = 2; ctx.stroke(); const f = [(s.pts[0][0] + s.pts[1][0]) / 2, (s.pts[0][1] + s.pts[1][1]) / 2], c = K.toC(f); ctx.beginPath(); ctx.arc(c[0], c[1], 3.5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); } // (the dot: its front)
  };
  In.draw = (ctx) => {
    look(); if (st.three) setTimeout(sync3d, 0);
    for (const p of polys) { ctx.beginPath(); p.map(K.toC).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fillStyle = '#e9e6df'; ctx.fill(); ctx.strokeStyle = '#f0ead8'; ctx.lineWidth = Math.max(4, K.view().s * 0.32); ctx.stroke(); }
    const zs = here(), up = shafts();
    // (the floor below, faint, where nothing stands on this one yet)
    if (floor()) { ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#9a948a'; ctx.lineWidth = 1; for (const z of live().filter((q) => q.floor === (floor() < 0 ? 0 : floor() - 1) && !q.shaft)) { const q = rectC(z.rect); ctx.strokeRect(...q); ctx.globalAlpha = 0.5; words(ctx, z.name, q, 11); ctx.globalAlpha = 1; } ctx.restore(); }
    for (const z of zs) drawZone(ctx, z); for (const z of up) drawShaft(ctx, z); for (const z of zs) if (!z.hall) tag(ctx, z); if (st.perch && st.tool && st.tool.shaft) { drawShaft(ctx, Object.assign({ id: '?' }, st.perch), true); ctx.strokeStyle = '#4da3ff'; ctx.lineWidth = 2.5; ctx.strokeRect(...rectC(st.perch.rect)); }
    // the building's own doors and windows, over everything
    for (const o of ways) { const c = K.toC([o.x, o.y]), w = o.w * K.view().s, up = Math.abs(o.n[0]) > 0.7; ctx.fillStyle = o.kind === 'door' ? '#e4572e' : '#6fb1e4'; const t = o.kind === 'door' ? 7 : 4; up ? ctx.fillRect(c[0] - t / 2, c[1] - w / 2, t, w) : ctx.fillRect(c[0] - w / 2, c[1] - t / 2, w, t); }
    drawPieces(ctx); warnStale();
    const g = st.drag && st.drag.rect ? st.drag.rect : !st.drag && st.tool && st.hover; if (g) { const q = rectC(g); ctx.fillStyle = st.tool.area ? colorOf(st.tool.area) : '#4da3ff'; ctx.globalAlpha = 0.55; ctx.fillRect(...q); ctx.globalAlpha = 1; ctx.strokeStyle = '#4da3ff'; ctx.lineWidth = 2; ctx.strokeRect(...q); words(ctx, `${st.tool.name} · ${(g[2] - g[0]).toFixed(1)} × ${(g[3] - g[1]).toFixed(1)} m`, q); }
    if (!zs.length && !up.length && !g) { const c = polys.length ? K.toC(MB.poly.centroid(polys[0])) : [200, 200]; ctx.font = '14px system-ui, sans-serif'; ctx.fillStyle = '#3a3f47'; ctx.fillText('Nothing inside yet. Pick a place on the left and click here.', c[0], c[1]); }
  };

  // ---- the mouse ----------------------------------------------------------------------------
  const G = (v, fine) => (fine ? Math.round(v * 10) / 10 : Math.round(v * 2) / 2);
  const boxOf = (a, b, fine) => [Math.min(G(a[0], fine), G(b[0], fine)), Math.min(G(a[1], fine), G(b[1], fine)), Math.max(G(a[0], fine), G(b[0], fine)), Math.max(G(a[1], fine), G(b[1], fine))];
  // (a painted rectangle's sides brought onto the walls, the places and the area borders close to them)
  const magnet = (r) => { const l = here(), z = l.find((q) => q.areas && N.at([q], floor(), (r[0] + r[2]) / 2, (r[1] + r[3]) / 2)), lines = z ? z.areas.map((a) => ({ floor: floor(), id: a.id, rect: a.rect })) : l, out = N.settle(polys, lines, floor(), r); if (z) for (const k of [0, 1, 2, 3]) if (Math.abs(out[k] - z.rect[k]) < 0.6) out[k] = z.rect[k]; if (z) for (const a of z.areas) for (const k of [0, 1, 2, 3]) for (const j of [k % 2, (k % 2) + 2]) if (Math.abs(out[k] - a.rect[j]) < 0.45) out[k] = a.rect[j]; return out; };
  // closer in: st.zoom { k, cx, cy } over the view that takes in the whole building (js/designer.js fit)
  In.zoomed = (v) => { st.whole = Object.assign({}, v); if (st.zoom) { v.s *= st.zoom.k; v.cx = st.zoom.cx; v.cy = st.zoom.cy; } };
  const zoomTo = (k, cx, cy) => { const w = st.whole, v = K.view(); if (!w) return; const was = !!st.zoom; st.zoom = k <= 1.01 ? null : { k: Math.min(14, k), cx, cy }; Object.assign(v, w); In.zoomed(v); if (was !== !!st.zoom) K.render(); else K.drawCanvas(); };
  In.wheel = (e, x, y) => { const v = K.view(), w = K.toW(x, y), k0 = v.s / st.whole.s, k = Math.min(14, k0 * Math.exp(-Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0018)), f = k0 / k; zoomTo(k, w[0] + (v.cx - w[0]) * f, w[1] + (v.cy - w[1]) * f); };
  In.pan = (x, y) => { const v = K.view(); st.panning = { x, y, cx: v.cx, cy: v.cy }; };
  In.closer = (x, y) => { if (st.tool) return; const z = N.at(here(), floor(), ...K.toW(x, y)); if (!z) return zoomTo(1); const c = K.toC([z.rect[2], z.rect[1]]), a = K.toC([z.rect[0], z.rect[3]]), v = K.view(), cv = MB.designer.state.canvas.getBoundingClientRect(); st.drag = null; zoomTo((v.s / st.whole.s) * 0.86 * Math.min(cv.width / (c[0] - a[0]), cv.height / (c[1] - a[1])), (z.rect[0] + z.rect[2]) / 2, (z.rect[1] + z.rect[3]) / 2); };
  In.down = (e, x, y) => {
    if (!st.meta) return; look(); const w = K.toW(x, y);
    // (twice in one spot: closer. Told here, not by dblclick: the first click puts the canvas in the page anew)
    const twice = st.tapped && e.timeStamp - st.tapped.t < 420 && Math.hypot(x - st.tapped.x, y - st.tapped.y) < 6; st.tapped = twice ? null : { t: e.timeStamp, x, y }; st.twice = twice && !st.tool ? [x, y] : null;
    if (st.tool && st.tool.piece) { st.ptr = w; ghost(); return setDown(); }
    if (st.tool && st.tool.shaft) { st.ptr = w; st.perch = perch(w); return dropShaft(); }
    if (st.tool) { st.drag = { from: w, cx: x, cy: y, rect: null }; return; }
    if (st.mode === 'pieces') { const u = under(w); st.area = null; st.sel = u.z ? u.z.id : null; st.piece = u.hit ? u.hit.key : null; if (u.hit) st.drag = { piece: u.hit, a: u.a, id: u.z.id, start: w }; return K.render(); }
    const tol = 7 / K.view().s, sel = zoneOf(st.sel), sh = N.at(shafts(), floor(), ...w); if (sh) { st.sel = sh.id; st.area = null; st.drag = { id: sh.id, shaft: sh, from0: w }; return K.render(); }
    if (sel && !sel.shaft && sel.floor === floor()) {
      const hs = handles(sel.rect), i = hs.findIndex((p) => Math.hypot(p[0] - w[0], p[1] - w[1]) < tol * 1.3); if (i >= 0) { st.drag = { id: sel.id, grip: HANDLE[i], was: sel }; return; }
      if (!sel.hall && N.at([sel], floor(), ...w)) { const z = sel.areas ? sel : Object.assign({}, sel, { areas: opened(sel) || [] }), b = N.border(z, w[0], w[1], tol); if (b) { st.drag = { id: sel.id, border: b, was: z }; return; } }
    }
    const z = N.at(here(), floor(), ...w); if (!z) { if (st.sel) { st.sel = st.area = null; K.render(); } return; }
    if (z.id === st.sel) { const a = (z.areas || []).find((k) => w[0] > k.rect[0] && w[0] < k.rect[2] && w[1] > k.rect[1] && w[1] < k.rect[3]); st.area = a ? a.id : null; } else { st.sel = z.id; st.area = null; }
    st.drag = { id: z.id, slide: w, was: z }; K.render();
  };
  In.move = (e, x, y) => {
    if (st.panning) { const g = st.panning, v = K.view(); if (st.zoom) { st.zoom.cx = v.cx = g.cx - (x - g.x) / v.s; st.zoom.cy = v.cy = g.cy + (y - g.y) / v.s; K.drawCanvas(); } return; }
    const w = K.toW(x, y), d = st.drag;
    if (st.tool && st.tool.piece) { st.ptr = w; look(); return ghost(); }
    if (st.tool && st.tool.shaft) { st.ptr = w; look(); st.perch = N.inPolys(polys, ...w) ? perch(w) : null; return K.drawCanvas(); }
    if (d && d.shaft) { if (Math.hypot(w[0] - d.from0[0], w[1] - d.from0[1]) * K.view().s < 4 && !d.list) return; const s = d.shaft, m = [(s.rect[0] + s.rect[2]) / 2 + w[0] - d.from0[0], (s.rect[1] + s.rect[3]) / 2 + w[1] - d.from0[1]], n = N.perch({ id: s.id, shaft: s.shaft, floor: s.floor, to: s.to, cars: s.cars, at: floor() }, list(), all(), FH(), m, s.face, e.shiftKey ? 0.01 : 0.9); if (n) d.list = list().map((q) => (q.id === s.id ? Object.assign({}, s, { rect: n.rect }) : q)); return K.drawCanvas(); }
    if (d && d.piece) { const m = [w[0] - d.start[0], w[1] - d.start[1]]; if (!d.move && Math.hypot(...m) * K.view().s < 4) return; d.move = nudge(d, m, e.shiftKey); return K.drawCanvas(); }
    if (!d) { if (st.tool && st.meta) { look(); const r = N.inPolys(polys, ...w) && !N.at(here(), floor(), ...w) ? (st.tool.place ? N.spot(polys, list(), floor(), w, st.tool.size) : null) : null, was = JSON.stringify(st.hover); st.hover = r; if (JSON.stringify(r) !== was) K.drawCanvas(); } return; }
    if (d.from) { d.rect = Math.hypot(x - d.cx, y - d.cy) > 7 ? magnet(boxOf(d.from, w, e.shiftKey)) : null; if (d.rect && (d.rect[2] - d.rect[0] < 0.4 || d.rect[3] - d.rect[1] < 0.4)) d.rect = null; return K.drawCanvas(); }
    let z = null; const zones = list();
    if (d.border) z = N.moveBorder(d.was, d.border, G(d.border.up ? w[0] : w[1], e.shiftKey));
    else if (d.grip) { const r = d.was.rect.slice(); for (const k of d.grip) { r[k] = G(w[k % 2], e.shiftKey); if (k < 2) r[k] = Math.min(r[k], r[k + 2] - 2); else r[k] = Math.max(r[k], r[k - 2] + 2); } const s = N.settle(polys, zones, floor(), r, d.id, 0.6); for (const k of [0, 1, 2, 3]) if (!d.grip.includes(k)) s[k] = d.was.rect[k]; if (N.fits(polys, zones, floor(), s, d.id, d.was.hall)) z = N.resize(d.was, s); }
    else if (d.slide) { const m = [G(w[0] - d.slide[0], e.shiftKey), G(w[1] - d.slide[1], e.shiftKey)]; if (!d.list && !m[0] && !m[1]) return; const r = d.was.rect.map((v, k) => v + m[k % 2]); if (N.fits(polys, zones, floor(), r, d.id, d.was.hall)) z = N.resize(d.was, r); }
    if (z) d.list = zones.map((q) => (q.id === d.id ? z : q)); K.drawCanvas();
  };
  // a piece dragged: flush to a wall it comes close to (Shift: just where it is)
  const nudge = (d, m, free) => {
    const f = d.a.frame, P = d.a.plan, q = d.piece.rect, o = f.to(0, 0), t = f.to(m[0], m[1]); let u = t[0] - o[0], v = t[1] - o[1];
    if (!free) { const xs = [0, P.W, ...P.walls.filter((w) => w[2] - w[0] < w[3] - w[1]).flatMap((w) => [w[0], w[2]])], ys = [0, P.D, ...P.walls.filter((w) => w[2] - w[0] >= w[3] - w[1]).flatMap((w) => [w[1], w[3]])]; for (const x of xs) { if (Math.abs(q[0] + u - x) < 0.25) { u = x + 0.02 - q[0]; break; } if (Math.abs(q[2] + u - x) < 0.25) { u = x - 0.02 - q[2]; break; } } for (const y of ys) { if (Math.abs(q[1] + v - y) < 0.25) { v = y + 0.02 - q[1]; break; } if (Math.abs(q[3] + v - y) < 0.25) { v = y - 0.02 - q[3]; break; } } }
    d.local = [u, v]; d.bad = !d.piece.flat && N.clash(Object.assign({}, P, { pieces: P.pieces.filter((p) => !p.on) }), [q[0] + u, q[1] + v, q[2] + u, q[3] + v], d.piece.z, d.piece.top, d.piece.key); const b = f.back(u, v), z = f.back(0, 0); return [b[0] - z[0], b[1] - z[1]];
  };
  In.up = () => {
    if (st.panning) { st.panning = null; return; }
    const d = st.drag; st.drag = null; if (st.twice) { const t = st.twice; st.twice = null; if (!d || (!d.move && !d.list)) return In.closer(...t); } if (!d) return;
    if (d.piece) { if (!d.move) return K.drawCanvas(); const p = d.piece, z = zoneOf(d.id); return commit(z, d.a, N.editOut({ key: p.key, x: p.x + d.local[0], y: p.y + d.local[1], a: p.a }, d.a.frame), 'Move a piece'); }
    if (d.from) {
      const l = list(); if (st.tool.place) { let r = d.rect || N.spot(polys, l, floor(), d.from, st.tool.size); if (!r) return ui.toast('No free floor there.'), K.drawCanvas(); if (!N.fits(polys, l, floor(), r)) return ui.toast('It has to fit inside the building, clear of the other places.'), K.drawCanvas(); st.hover = null; return dropPlace(st.tool, r); }
      if (!d.rect) return ui.toast('Drag out a rectangle to paint it.'), K.drawCanvas();
      if (st.tool.area !== N.HALL && shafts().some((s) => !N.SHAFTS[s.shaft].open && Math.min(s.rect[2], d.rect[2]) - Math.max(s.rect[0], d.rect[0]) > 0.05 && Math.min(s.rect[3], d.rect[3]) - Math.max(s.rect[1], d.rect[1]) > 0.05)) return ui.toast('Stairs or an elevator stand there. Paint beside them.'), K.drawCanvas();
      if (!N.fits(polys, [], floor(), d.rect)) return ui.toast('Paint it inside the building.'), K.drawCanvas(); return paint(st.tool.area, d.rect);
    }
    if (d.shaft && d.list) { const z = d.list.find((q) => q.id === d.id), made = N.clear(d.list, z); save(made.list, 'Move ' + z.name.toLowerCase()); if (made.cut.length) ui.toast('Cut back to make room: ' + [...new Set(made.cut)].join(', ') + '.'); return; }
    if (d.slide) st.area = null;
    if (d.list) save(d.list, d.border ? 'Move a border' : d.grip ? 'Resize' : 'Move'); else K.drawCanvas();
  };
  // Esc: lets go of the brush first, then of what is chosen, and closes the window only after
  In.escape = () => { if (!st.tool && !st.drag) { if (!st.sel) return false; if (st.area || st.piece) st.area = st.piece = null; else st.sel = null; K.render(); return true; } st.tool = st.drag = st.hover = st.ghost = st.perch = null; K.render(); return true; };
  In.key = (e) => {
    const k = e.key.toLowerCase(), turn = k === 'r' ? Math.PI / 2 : k === '[' ? Math.PI / 12 : k === ']' ? -Math.PI / 12 : 0;
    if (k === 'r' && st.tool && st.tool.shaft) { st.turn = (st.turn || 0) + 1; if (st.turn % 5 === 0) st.turn++; if (st.ptr) st.perch = perch(st.ptr); K.drawCanvas(); e.preventDefault(); return true; }
    if (turn && st.tool && st.tool.piece) { st.turn = (st.turn || 0) + turn; ghost(); e.preventDefault(); return true; }
    if (st.mode === 'pieces' && st.piece && !st.tool) {
      if (turn) { turnBy(turn); e.preventDefault(); return true; } if (k === 'c' && !e.ctrlKey && !e.metaKey) { respec('look', {}, 'Another look'); return true; } if (k === 'delete' || k === 'backspace') { dropPiece(); e.preventDefault(); return true; }
      const s = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] }[k], g = s && pieceOf(); if (g) { const by = e.shiftKey ? 0.02 : 0.1, n = nowOf(g.z, g.a, g.p), q = { key: g.p.key, x: n.x, y: n.y, a: n.a }; q.x += s[0] * by; q.y += s[1] * by; commit(g.z, g.a, q, 'Move a piece'); e.preventDefault(); return true; }
      return false;
    }
    if (st.mode === 'pieces' || st.tool) return false; // (never the whole place while its furniture is being worked on)
    const z = zoneOf(st.sel); if (!z || !N.on(z, floor())) return false;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (st.area && z.areas && z.areas.length > 1) { const a = z.areas.filter((q) => q.id !== st.area); st.area = null; set(z.id, { areas: a }, 'Remove an area'); } else remove(z.id); return true; }
    return false;
  };

  // ---- in 3D --------------------------------------------------------------------------------
  st.host3d = null;
  In.pane3d = () => { if (!st.three) return null; if (!st.host3d) st.host3d = h('div', { class: 'dz-preview dz-in3d', id: 'dz-in3d' }, h('div', { class: 'dz-preview-hint' }, 'Drag to turn · right-drag to move · scroll to zoom'), ui.select(st.view3d || 'one', [['one', 'This floor'], ['apart', 'Every floor, lifted apart'], ['whole', 'Every floor, as built']], (v) => { st.view3d = v; sync3d(); }, { id: 'dz-in-3dfloors' })); return h('div', { class: 'dz-pane' }, st.host3d); };
  // (a building wider than it is deep: its 3D view under the plan, not beside it)
  In.wide = () => { look(); const p = polys.flat(); return st.three && p.length > 0 && Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])) > 1.25 * (Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1]))); };
  const sync3d = async () => {
    if (!st.three || !st.host3d || st.drag) return; const me = await MB.inside3d.show(st.host3d); if (!me || !me.set || st.drag) return;
    // (one floor: what is under its open stairs shows through the hole. Every floor: as built, or lifted apart to see into each)
    const at = floor(), P = all(), F = FH(), lv = K.levels(K.shown()), pick9 = st.host3d.querySelector('select'), low = N.low(live()), many = P.length - low > 1 && (st.view3d === 'apart' || st.view3d === 'whole'), xy = P.flat(2), box = [0, 1].map((i) => Math.min(...xy.map((p) => p[i]))).concat([0, 1].map((i) => Math.max(...xy.map((p) => p[i])))), gap = st.view3d === 'apart' ? F + Math.max(3, Math.min(22, (box[3] - box[1]) * 0.75)) : F, style = N.styleOf(K.cur()) || 'federal';
    const floors = many ? Array.from({ length: P.length - low }, (_, k) => k + low) : [...(at > low && here().length && shafts().some((z) => z.floor < at) ? [at - 1] : []), at], all9 = live();
    const zs = floors.flatMap((k) => onFloor(k, () => {
      const on = all9.filter((z) => N.on(z, k)), sh = on.filter((z) => z.shaft), under = !many && k < at ? sh.filter((z) => z.to > k && N.SHAFTS[z.shaft].open) : null;
      const rms = on.filter((z) => !z.shaft && (!under || under.some((q) => Math.min(q.rect[2], z.rect[2]) > Math.max(q.rect[0], z.rect[0]) && Math.min(q.rect[3], z.rect[3]) > Math.max(q.rect[1], z.rect[1])))).map((z) => { const a = planWith(z), p = a.plan; return { id: z.id, floor: k, hall: !!z.hall, rect: z.rect, key: (a.key || 'h') + (p ? '' : '?'), json: p && p.json ? p.json : null, frame: a.frame, wait: !p && !z.hall, cuts: N.holes(z, all9) }; });
      return rms.concat(sh.map((z) => { const span = k === z.floor ? 'bottom' : k === z.to ? 'top' : 'middle', own = lv && lv[k], shaft = { kind: z.shaft, h: own ? own.fh : F, ...(z.long ? { long: z.long, split: N.splits(z, own ? own.fh : F) } : {}), cars: z.cars || 1, span, look: N.shaftLook(style), against: N.against(z, all9, polys, k).join('+'), seed: 1 }; return { id: z.id + '@' + k, floor: k, shaft, turn: N.shaftFrame(z).turn, rect: z.rect, key: JSON.stringify(shaft) + z.face, json: null }; }));
    }));
    const old = new Map(me.zones.map((z) => [z.id, z])), levels = floors.map((k) => ({ floor: k, up: lv ? lv[k].z - (many ? 0 : lv[at].z) + (k - (many ? 0 : at)) * (gap - F) : (k - (many ? 0 : at)) * gap, cut: k === floors[floors.length - 1] || st.view3d === 'apart' ? 2.1 : lv ? lv[k].fh : F })), sig = JSON.stringify([levels, zs.map((z) => [z.id, z.key, z.rect, z.cuts])]); if (pick9) pick9.style.display = P.length - low > 1 ? '' : 'none'; if (sig === me.sig) return; me.sig = sig;
    me.set(zs.map((z) => (z.wait && old.has(z.id) ? old.get(z.id) : z)), box, { levels, apart: st.view3d === 'apart' });
  };
  In.close = () => { if (MB.inside3d) MB.inside3d.close(); st.host3d = null; };

  // ---- the lineup ---------------------------------------------------------------------------
  const GROUPS = [['eat', 'Restaurants and cafés'], ['bar', 'Bars and clubs'], ['shop', 'Shops'], ['service', 'Services']];
  const byLabel = (a, b) => a[1].localeCompare(b[1]);
  const line = (key, depth, text, { kids, color, act, name } = {}) => {
    const open = st.open.has(key) || (st.find && kids), on = st.tool && st.tool.key === key;
    return [h('div', { class: 'dz-line' + (on ? ' on' : ''), style: `padding-left:${6 + depth * 14}px`, 'data-key': key },
      h('button', { class: 'dz-twig', 'aria-label': kids ? (open ? 'Close ' : 'Open ') + text : text, disabled: !kids, onclick: () => ((st.open.has(key) ? st.open.delete(key) : st.open.add(key)), K.render()) }, kids ? (open ? '▾' : '▸') : ''),
      color ? h('i', { style: `background:${color}` }) : null,
      h('button', { class: 'dz-name' + (act ? '' : ' plain'), onclick: () => (act ? pick(Object.assign({ key, name: name || text }, act)) : kids && ((st.open.has(key) ? st.open.delete(key) : st.open.add(key)), K.render())) }, text),
      act ? h('button', { class: 'dz-act', onclick: () => pick(Object.assign({ key, name: name || text }, act)) }, on ? 'Cancel' : act.place || act.shaft ? 'Drop' : act.piece ? 'Place' : 'Paint') : null), ...(open && kids ? kids() : [])];
  };
  const areaLine = (k, depth, at) => { const A = st.meta.areas[k]; return A ? line(at + '/' + k, depth, A.label, { color: A.color, act: { area: k }, kids: A.things.length ? () => A.things.flatMap((o) => line(at + '/' + k + '/' + o.id, depth + 1, o.label, { act: o.built ? { piece: o.id } : null })) : null }) : []; };
  const placeLine = (id, depth, at, name, only) => { const p = st.meta.places[id]; if (!p) return []; const areas = [...new Set([...(only || p.areas), 'restroom', 'utility', 'hall'])]; return line(at + '/' + (name || id), depth, name || p.label, { act: { place: id, size: p.size, only }, kids: () => areas.flatMap((k) => areaLine(k, depth + 1, at + '/' + (name || id))) }); };
  const tree = () => {
    if (!st.meta) return [h('div', { class: 'note' }, 'Getting the lineup…')];
    const d = K.cur(), t = MB.buildings.type(d.buildingType), lineup = N.LINEUPS[N.kindOf(d)], P = Object.entries(st.meta.places).filter(([, p]) => p.size && !p.works && !p.within).map(([id, p]) => [id, p.label, p.kind]).sort(byLabel), out = [], f = st.find.trim().toLowerCase();
    if (f) {
      const pl = Object.entries(st.meta.places).filter(([, p]) => p.size && !p.works && p.label.toLowerCase().includes(f)).slice(0, 12), ar = Object.entries(st.meta.areas).filter(([, a]) => a.label.toLowerCase().includes(f)).slice(0, 30), th = Object.entries(st.meta.things).filter(([, n]) => n.toLowerCase().includes(f)).slice(0, 30); st.find = '';
      const l = [...(lineup || []).filter((q) => q.name.toLowerCase().includes(f)).flatMap((q) => placeLine(q.place, 0, 'find', q.name, q.only)), ...Object.entries(N.SHAFTS).filter(([, q]) => (q.name + ' stairs elevator').toLowerCase().includes(f)).flatMap(([k, q]) => line('find/up/' + k, 0, q.name, { act: { shaft: k } })), ...pl.flatMap(([id]) => placeLine(id, 0, 'find')), ...ar.flatMap(([k]) => areaLine(k, 0, 'find')), ...th.flatMap(([k, n]) => line('find//' + k, 0, n, { act: { piece: k } }))]; st.find = f; return l.length ? l : [h('div', { class: 'note' }, 'Nothing by that name.')];
    }
    if (lineup) out.push(...line('type', 0, t ? t.name : 'This building', { kids: () => [...lineup.flatMap((q) => placeLine(q.place, 1, 'type', q.name, q.only)), ...line('type/hall', 1, 'Gallery hall', { color: colorOf(N.HALL), act: { area: N.HALL } })] }));
    else out.push(...line('type/hall', 0, 'Gallery hall', { color: colorOf(N.HALL), act: { area: N.HALL } }));
    out.push(...line('up', 0, 'Stairs and elevators', { kids: () => Object.entries(N.SHAFTS).flatMap(([k, q]) => line('up/' + k, 1, q.name, { act: { shaft: k } })) }));
    for (const [k, name] of GROUPS) out.push(...line('g/' + k, 0, name, { kids: () => P.filter((p) => p[2] === k).flatMap((p) => placeLine(p[0], 1, 'g/' + k)) }));
    out.push(...line('az', 0, 'Every area, A to Z', { kids: () => Object.entries(st.meta.areas).map(([k, a]) => [k, a.label]).sort(byLabel).flatMap(([k]) => areaLine(k, 1, 'az')) }));
    return out;
  };
  In.lineup = () => {
    if (!st.meta && !st.asked) { st.asked = true; job('meta', (m) => { if (m.fail) { st.asked = false; return; } st.meta = m; if (state.mode === 'inside') K.render(); }); }
    const body = h('div', { class: 'dz-tree', id: 'dz-tree' }, tree());
    const find = h('input', { type: 'search', id: 'dz-find', placeholder: 'Find a place, area or piece', 'aria-label': 'Find a place, area or piece', value: st.find }); find.addEventListener('input', () => { st.find = find.value; body.replaceChildren(...tree()); });
    return h('div', { class: 'dz-lineup' }, h('div', { class: 'dz-step' }, 'What goes in it'), find, body);
  };
  In.tools = () => {
    const l = K.cur() && N.LINEUPS[N.kindOf(K.cur())];
    const mode = (id, text, tip) => h('button', { class: 'btn small' + ((st.mode || 'places') === id ? ' on' : ''), id: 'dz-in-' + id, title: tip, onclick: () => ((st.mode = id), (st.tool = st.ghost = st.hover = st.piece = st.area = null), K.render()) }, text);
    return [st.zoom ? h('button', { class: 'chip', id: 'dz-in-zoomout', title: 'Show the whole building again', onclick: () => zoomTo(1) }, 'Whole building') : null, h('span', { class: 'seg' }, mode('places', 'Places', 'Choose, move and resize whole places and their areas'), mode('pieces', 'Furniture', 'Choose, move, turn and change single pieces')), h('button', { class: 'chip', id: 'dz-in-lay', disabled: !l || !st.meta, title: l ? 'Fill the building with everything its kind has, stairs and elevators too. Press it again for another arrangement; Undo puts back what was here.' : 'There is no lineup for this kind of building yet', onclick: layOut }, 'Lay it out for me'), h('button', { class: 'chip' + (st.three ? ' on' : ''), id: 'dz-in-3d', title: 'The inside in 3D, beside its plan', onclick: () => ((st.three = !st.three), st.three || In.close(), K.render()) }, '3D'), st.tool ? h('button', { class: 'chip on', id: 'dz-in-cancel', onclick: () => ((st.tool = st.hover = null), K.render()) }, 'Cancel ' + st.tool.name) : null];
  };
  In.note = () => (st.tool && st.tool.shaft ? 'Click to set it down. It holds the same spot on every floor it reaches, and its doors turn to the nearest hall · R turns it yourself · Esc cancels.' : st.tool && st.tool.piece ? 'Click to set it down, as many as you like · R turns it a quarter, [ and ] a little · what goes on a wall turns to the wall by itself · orange: it runs into something · Esc when done.' : st.mode === 'pieces' && !st.tool ? 'Click a piece to choose it · drag it to move it (Shift: no snapping to walls) · R turns it, [ and ] a little · C gives it another look · arrow keys nudge · Delete removes it · wheel zooms, right-drag moves the plan, double-click a place to go to it.' : st.tool ? (st.tool.place ? 'Click free floor to drop it there, or drag out exactly where it goes. Esc cancels.' : 'Drag out where it goes. Painted against an area you drew, it joins that place; painted over a whole place, it changes that place. Esc cancels.') : 'Click a place to choose it · drag it to move it · drag its white handles to resize it · drag a border inside it to give one area more room · Delete removes it. Red marks are the building’s doors, blue its windows.');

  // the settings column: the place chosen
  const SIDE = [['', 'Where it suits'], ['s', 'Bottom'], ['e', 'Right'], ['n', 'Top'], ['w', 'Left']];
  In.settings = () => {
    const z = zoneOf(st.sel); if (z && z.shaft && N.on(z, floor())) return shaftSettings(z); if (!z || z.floor !== floor()) { const n = [...here(), ...shafts()]; look(); const styles = N.STYLES[N.kindOf(K.cur())]; return [styles ? h('div', { class: 'lib-row' }, h('span', { title: 'One look for all of it: its halls and its own places' }, 'House style'), ui.select(N.styleOf(K.cur()), styles, (v) => K.upd({ insideStyle: v }, 'Change the house style'), { id: 'dz-in-style' })) : null, h('div', { class: 'dz-step' }, 'On this floor'), ...here().flatMap((q) => { const p = !q.shaft && (planWith(q) || {}).plan; return p && p.fail ? [`${q.name}: ${p.fail}. Make it larger, or put something else there.`] : []; }).concat(N.floorNotes(list(), all(), floor(), crowd, ways)).concat(here().filter((q) => (q.edits || []).length && planWith(q).stale).map((q) => q.name + ' has another floor plan than the one you changed by hand. Undo brings that one back.')).map((s) => h('div', { class: 'note warn' }, s)), n.length ? h('div', { class: 'lib-list dz-on' }, n.map((q) => h('button', { class: 'lib-item', onclick: () => ((st.sel = q.id), (st.area = null), K.render()) }, q.name))) : h('div', { class: 'note' }, 'Drop a whole place from the lineup, or open one and paint its areas yourself.')]; }
    if (st.mode === 'pieces' && st.piece) { const one = pieceSettings(z); if (one) return one; }
    const a = planWith(z), p = a.plan, notes = [], ar = z.areas && z.areas.find((k) => k.id === st.area), gaps = z.areas ? N.gaps(z) : [];
    if (z.hall && a.stale) notes.push('Some of its furniture was changed by hand before it was laid out anew. Undo brings that back; pieces you added are still here.');
    if (N.outside(polys, z.rect)) notes.push('Part of it is outside the building. Drag its handles in, or move it.');
    if (!z.hall) {
      if (a.stale) notes.push('Some of its furniture was changed by hand in an earlier floor plan. Undo brings that plan back; pieces you added are still here.');
      if (a.entry.none) notes.push('Nothing leads into it yet: put a hall or another place beside it, or a door on the building’s wall.');
      if (gaps.length) notes.push('There is bare floor inside it, outlined in orange. Paint something there, or press Fill the gaps.');
      if (p && p.fail && !gaps.length) notes.push('It can’t be built like this: ' + p.fail + '.');
      if (p && p.unbuilt) notes.push('Its furniture is still being made, so only its floor plan shows.'); else if (p && p.areas && p.bare) notes.push('Its furniture would not all fit in there. Give it more room, or fewer areas.');
      // (a second library: one is enough for a building)
      const kinds = (q) => (q.areas ? q.areas.map((k) => k.type) : ((st.last && st.last[q.id] && st.last[q.id].p.areas) || []).map((k) => k.kind)); for (const k of new Set(kinds(z).filter(once))) { const o = list().find((q) => q.id !== z.id && !q.shaft && !q.hall && kinds(q).includes(k)); if (o) notes.push(`There is one already in ${o.name} ${o.floor < 0 ? 'in the basement' : 'on floor ' + (o.floor + 1)}: ${label(k).toLowerCase()}. A building usually has one.`); }
      const said = (p && p.notes) || []; for (const n of said.filter((s) => !said.some((q) => q !== s && q.endsWith(': ' + s)))) notes.push(n.replace(/^a\d+(?=: )/, (m) => { const q = (z.areas || []).find((k) => k.id === m); return q ? label(q.type) : m; }).replace(/^([\w ]+?)(-\d+)?: /, (m, k) => label(k) + ': ').replace(/ m2\b/g, ' m²').replace(/^./, (c) => c.toUpperCase()));
    }
    return [
      h('div', { class: 'dz-step' }, z.hall ? 'Hall' : z.areas ? 'Drawn by you' : 'Whole place'),
      ui.text(z.name, (v) => v && set(z.id, { name: v }, 'Rename'), { class: 'lib-name', id: 'dz-in-name', spellcheck: false }),
      h('div', { class: 'dim' }, `${(z.rect[2] - z.rect[0]).toFixed(1)} × ${(z.rect[3] - z.rect[1]).toFixed(1)} m` + (z.hall ? '' : ` · ${Math.round((z.rect[2] - z.rect[0]) * (z.rect[3] - z.rect[1]))} m²`)),
      ...notes.map((n) => h('div', { class: 'note warn' }, n)),
      z.hall ? null : h('div', { class: 'lib-row' }, h('span', null, 'Way in'), ui.select(z.face || '', SIDE, (v) => save(list().map((q) => (q.id === z.id ? (v ? Object.assign(without(q, 'at'), { face: v }) : without(q, 'face', 'at')) : q)), 'Change its way in'), { id: 'dz-in-face' })),
      h('div', { class: 'dz-tools' },
        h('button', { class: 'btn small', id: 'dz-in-again', title: z.hall ? 'The same hall, furnished another way' : z.areas ? 'The same areas, furnished another way' : 'Another floor plan and other furniture in the same space', onclick: () => set(z.id, { seed: (z.seed | 0) + 1 }, 'Try another') }, 'Try another'),
        gaps.length ? h('button', { class: 'btn small', id: 'dz-in-fill', onclick: () => set(z.id, { areas: N.fill(z) }, 'Fill the gaps') }, 'Fill the gaps') : null,
        z.areas && z.place ? h('button', { class: 'btn small', id: 'dz-in-whole', title: 'Drop what you drew and let it divide itself again', onclick: () => save(list().map((q) => (q.id === z.id ? without(q, 'areas') : q)), 'Lay itself out') }, 'Let it lay itself out') : null,
        h('button', { class: 'btn small danger', id: 'dz-in-remove', onclick: () => remove(z.id) }, 'Remove')),
      ar ? h('div', { class: 'lib-row' }, h('span', null, 'This area'), ui.select(ar.type, Object.entries(st.meta.areas).map(([k, q]) => [k, q.label]).sort(byLabel), (v) => set(z.id, { areas: z.areas.map((q) => (q.id === ar.id ? Object.assign({}, q, { type: v }) : q)) }, 'Change an area'), { id: 'dz-in-type' })) : null,
    ];
  };
  const side = () => { const el = state.root && state.root.querySelector('.dz-settings'); if (el && !el.contains(document.activeElement)) el.replaceChildren(...In.settings().filter(Boolean)); };
  // before the window is drawn: on another floor, or another design, nothing chosen where it no longer is
  In.sync = () => {
    const d = K.cur(), id = d && d.id, k = floor(); if (st.on && st.on.id !== id) { In.reset(); st.last = null; last.clear(); specs.length = 0; st.handled = null; }
    else if (st.on && st.on.k !== k) { const z = zoneOf(st.sel); st.drag = st.ghost = st.hover = st.perch = null; if (!z || !N.on(z, k)) st.sel = st.area = st.piece = null; }
    st.on = { id, k };
  };
  // a change that lays a place out anew, with things in it moved by hand: said once
  const warnStale = () => {
    if (st.drag) return; const now = new Set(here().filter((z) => (z.edits || []).length && planWith(z).stale).map((z) => z.id)), was = st.handled, key = floor(); st.handled = { key, now }; if (!was || was.key !== key) return;
    const fresh = [...now].filter((id) => !was.now.has(id)).map((id) => zoneOf(id).name); if (fresh.length) ui.toast(fresh.join(', ') + (fresh.length > 1 ? ' were' : ' was') + ' laid out anew, and what you changed there by hand no longer fits. Undo brings it back.');
  };
  In.reset = () => In.close() || Object.assign(st, { sel: null, area: null, tool: null, drag: null, hover: null, ghost: null, perch: null, piece: null, mode: 'places', zoom: null, panning: null, roll: 0 });
})();
