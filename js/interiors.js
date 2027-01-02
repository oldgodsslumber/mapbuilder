// Interiors (INTERIORS_PLAN.md step 1): a ground-floor room rolled from a recipe, with the furniture
// catalog's pieces (js/furnish*.js) placed in it. Data only: MB.interiors.plan(room) gives the floor,
// walls, ceiling, doors and every piece as { family, spec, x, y, z, a }; the preview
// (furniture.html?room=) and the city build meshes from it.
//
// The room's frame: x along the front wall (0..W), y from the front wall (0) to the back wall (D),
// z up from the floor; the ceiling at H. A piece's own front is toward its -y, so a = 0 faces the
// street, a = PI faces the back wall's way (into the room from the front), a = PI/2 faces +x.
// Loads after js/furnish*.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const I = (MB.interiors = {});
  const K = MB.interiorKinds;
  const pick = F.pick;
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };

  // ---- pieces --------------------------------------------------------------------------------
  // A piece's footprint (its collision boxes, in its own frame), from its L1 build; cached by spec.
  const fpCache = new Map();
  const footprint = (spec) => {
    const key = JSON.stringify(spec);
    // (least recently used out first: a hit moves to the end)
    const hit = fpCache.get(key);
    if (hit) { fpCache.delete(key); fpCache.set(key, hit); return hit; }
    const { meta } = F.build(spec, 1, true);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    // (what reaches the room's floor: a stair's flight running on under the floor into the cellar is
    // not on the ground floor's plan)
    const up = meta.below != null ? meta.collide.filter((c) => c.max[2] > -0.2) : meta.collide;
    for (const c of up.length ? up : meta.collide) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], c.min[k]); mx[k] = Math.max(mx[k], c.max[k]); }
    const out = { below: meta.below || 0, sunk: meta.sunk || 0, mn, mx, boxes: meta.collide, seats: meta.seats || [], surfaces: meta.surfaces || [], clearance: meta.clearance || {}, mount: meta.mount, through: !!meta.through, inWall: meta.inWall || 0, window: meta.window || null, lights: meta.lights || null, flat: !!meta.floor, hollow: !!meta.hollow, opening: meta.opening || null, clerk: meta.clerk || null, box: meta.box || null };
    if (fpCache.size >= 4000) fpCache.delete(fpCache.keys().next().value);
    fpCache.set(key, out);
    return out;
  };
  // a point of the piece's own frame in the room's
  const toRoom = (p, x, y, a) => [x + Math.cos(a) * p[0] - Math.sin(a) * p[1], y + Math.sin(a) * p[0] + Math.cos(a) * p[1]];
  // the room rectangle covering a box of the piece's own frame
  const rectOf = (mn, mx, x, y, a) => {
    const c = [[mn[0], mn[1]], [mx[0], mn[1]], [mx[0], mx[1]], [mn[0], mx[1]]].map((p) => toRoom(p, x, y, a));
    return [Math.min(...c.map((q) => q[0])), Math.min(...c.map((q) => q[1])), Math.max(...c.map((q) => q[0])), Math.max(...c.map((q) => q[1]))];
  };

  // A room being laid out: roll(), put() and the checks.
  function Layout(room) {
    const L = { room, pieces: [], n: 0 };
    // a spec of family fid from the style (a name or an object of allowed options) and fixed slots;
    // dims: values to set (clamped to the family's ranges)
    L.roll = (fid, style, fix, dims) => {
      const def = F.families[fid];
      const st = Object.assign({}, typeof style === 'string' ? def.styles[style] || {} : style || {}, fix || {});
      const s = F.roll(fid, hash(room.seed, ++L.n), st);
      if (typeof style === 'string') s.style = style;
      if (isJP(room)) s.jp = 1; // (signs in Japanese)
      // (a restaurant buys its tables and its seats in one color: a booth's as the floor's)
      if (/^(restaurant|diner)$/.test(room.recipe) && s.colors) {
        const m = L.match || (L.match = {});
        // (never red seats at green tables, or the other way about: the second bought is cream, or black)
        const hue = (c) => { const [r, g, b] = [16, 8, 0].map((k) => (c >> k) & 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; return d < 0.3 * hi ? '' : hi === r && g - b < 0.35 * d ? 'red' : hi === g && b - r < 0.35 * d ? 'green' : ''; }, xmas = (p, q) => p != null && q != null && hue(p) && hue(q) && hue(p) !== hue(q);
        if (fid === 'table' && s.top === 'laminate' && m.top == null && xmas(s.colors.top, m.cover)) m.top = 0xe8dcc0;
        if ((fid === 'booth' || fid === 'chair') && s.cover === 'vinyl' && m.cover == null && (xmas(s.colors.cover, m.top) || xmas(s.colors.cover, m.steel))) m.cover = 0x2a2a2c;
        if (fid === 'table' && s.top === 'laminate' && s.colors.top != null) s.colors.top = m.top != null ? m.top : (m.top = s.colors.top);
        if ((fid === 'booth' || fid === 'chair') && s.cover === 'vinyl' && s.colors.cover != null) s.colors.cover = m.cover != null ? m.cover : (m.cover = s.colors.cover);
        // (a chair's painted steel counts too, seat and back often the same: black where it would clash)
        if (fid === 'chair' && s.frame === 'powder' && s.colors.metal != null) { if (xmas(s.colors.metal, m.cover) || xmas(s.colors.metal, m.top)) s.colors.metal = 0x2e2f31; m.steel = s.colors.metal; }
      }
      // (a shop's vinyl tile is one quiet color; a checkerboard is a rare shop's own)
      if (fid === 'floor' && s.pattern === 'vct' && !(fix && fix.colorway) && !/^(diner|konbini)$/.test(style || '') && s.seed % 7) s.colorway = 'defgh'[s.seed % 5];
      // (a menu board says what this place sells)
      if (fid === 'walldecor' && s.kind === 'menuboard') s.menu = F.menuFor(L.sells || ((I.venueId(room.recipe, room.venue) || room.venue || '') + ' ' + room.recipe), isJP(room));
      if (fid === 'counter' && s.goods === 'pastry' && /donuts/.test(F.menuFor(L.sells || room.venue || ''))) s.food = 'donuts';
      if (fid === 'counter' && s.goods === 'boxed' && room.recipe === 'hall') s.food = 'candy';
      // (a shop's counter says so: js/furnish-counters.js)
      if (fid === 'counter' && /^(store|konbini)$/.test(style) && /^(shop|countershop|konbini)$/.test(room.recipe)) s.pay = ['PLEASE PAY HERE', 'CHECKOUT', 'PAY HERE'][(room.seed >>> 0) % 3];
      // (the room's own palette, L.paint: one wood, stone and metal for every fixture in it, whatever
      // each family would roll alone: INTERIORS_GUIDE.md 1.7h)
      // (a black or lacquered piece keeps its own: the room's wood is for its wood)
      if (L.paint && s.colors) for (const k in L.paint) if (k in s.colors && L.paint[k] != null && typeof s.colors[k] === typeof L.paint[k] && !(k === 'wood' && /black|lacquer|paint/.test((s.finish || '') + (s.top || '')))) s.colors[k] = L.paint[k];
      for (const k in dims || {}) {
        const r = typeof def.dims[k] === 'function' ? def.dims[k](s) : def.dims[k];
        s[k] = +Math.max(r[0], Math.min(r[1], dims[k])).toFixed(3);
      }
      return s;
    };
    // (the same piece rolled once a place, sized again for each run it stands in: one model, a
    // cook line's worktables or a counter's neta cases at their own lengths)
    const rzOnce = {};
    L.rolled = (fid, style, fix, dims) => {
      const k = fid + '|' + style + '|' + JSON.stringify(fix || null), s0 = rzOnce[k] || (rzOnce[k] = L.roll(fid, style, fix, dims)), def = F.families[fid], s = Object.assign({}, s0);
      for (const d in dims || {}) { const r = typeof def.dims[d] === 'function' ? def.dims[d](s) : def.dims[d]; s[d] = +Math.max(r[0], Math.min(r[1], dims[d])).toFixed(3); }
      // (each copy its own stock: the second neta case its own fish, I.stocked)
      rzOnce[k + '#n'] = (rzOnce[k + '#n'] || 0) + 1;
      return s.colors && rzOnce[k + '#n'] > 1 ? stocked(L, s, rzOnce[k + '#n']) : s;
    };
    // place spec at (x, y) turned a; z: its base height (wall and ceiling pieces, things on a top);
    // group: pieces of one group may overlap (a booth and its table)
    L.put = (spec, x, y, a = 0, z = 0, o = {}) => {
      const fp = footprint(spec);
      const p = { zone: L.zone || 0, family: spec.family, spec, x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3), a: +a.toFixed(4), rect: rectOf(fp.mn, fp.mx, x, y, a), z0: z + fp.mn[2], z1: z + fp.mx[2], group: o.group || null, role: o.role || null, on: o.on || null, atWindow: !!o.atWindow };
      // (a piece set in a wall's gap, a vault door: walked through, and through its wall)
      if (fp.through) p.through = true;
      if (fp.inWall) p.inWall = true;
      // (a mat or a rug laid on the floor: walked over, stood on)
      if (fp.flat) p.flat = true;
      // (an L, a U or an island bar: its runs' boxes, not its outline, are what stands in the way)
      if (fp.hollow) p.hollow = true;
      // (stairs down, an open hatch: the hole the floor is cut round, room rect; a shut hatch is
      // floor, walked over, and keeps the floor whole under it)
      if (fp.opening && fp.opening.rect && !fp.opening.up && !fp.flat) { const o = fp.opening.rect; p.hole = rectOf([o[0], o[1], 0], [o[2], o[3], 0], x, y, a); }
      // (stairs up: the hole the ceiling is cut round, room rect)
      if (fp.opening && fp.opening.rect && fp.opening.up) { const o = fp.opening.rect; p.ceilHole = rectOf([o[0], o[1], 0], [o[2], o[3], 0], x, y, a); }
      p.seats = fp.seats.map((q) => ({ p: [...toRoom(q.p, x, y, a), z + q.p[2]], facing: toRoom(q.facing, 0, 0, a), h: q.h }));
      p.surfaces = fp.surfaces.map((q) => ({ rect: rectOf([q.rect[0], q.rect[1]], [q.rect[2], q.rect[3]], x, y, a), z: z + q.z, of: p }));
      L.pieces.push(p);
      return p;
    };
    L.fp = footprint;
    return L;
  }
  I.footprint = footprint;
  I.Layout = Layout; // (js/venue-furnish.js lays its rooms with it)

  // ---- the walls between rooms ------------------------------------------------------------------
  // wall wi's door gaps (along it, low to high; each pad in from its jambs)
  // (each gap carries .top: a door's head, 2.1 m but for a vault door's; a second door in the same
  // gap, d.same (the vault's day gate), none of its own)
  // (a window between rooms, a kitchen's pass, is a gap with a sill: walked through by nobody)
  const innerGaps = (plan, wi, pad = 0) => plan.doors.filter((d) => d.wall === 'inner' && d.wi === wi && !d.same).map((d) => Object.assign([d.x - d.w / 2 + pad, d.x + d.w / 2 - pad], { top: d.top || 2.1, sill: d.sill || 0 })).sort((p, q) => p[0] - q[0]);
  // a wall box seen along its length: alongX, its ends lo and hi, the cuts at its ends and its gaps,
  // P2(u, q) the point u along it on its low (q 0) or high (q 1) face
  const wallRun = (w, gaps) => {
    const alongX = w.x1 - w.x0 >= w.y1 - w.y0, lo = alongX ? w.x0 : w.y0, hi = alongX ? w.x1 : w.y1;
    return { alongX, lo, hi, cuts: [...new Set([lo, hi, ...gaps.flat()])].sort((a, b) => a - b), P2: (u, q) => (alongX ? [u, q ? w.y1 : w.y0] : [q ? w.x1 : w.x0, u]) };
  };

  // a door between rooms stands in a wall across the room (d.x along its x) or in one running front
  // to back (d.x along its y): sideways. swing 1 opens toward the higher side of its wall, hinge
  // 'end' is at its high end, either way. doorMid: any door's middle (x, y)
  const wallOf = (plan, d) => (d.wall === 'inner' && plan.walls && plan.walls[d.wi]) || null;
  const sideways = (plan, d) => { const w = wallOf(plan, d); return !!w && w.x1 - w.x0 < w.y1 - w.y0; };
  const doorMid = (plan, d) => {
    const w = wallOf(plan, d);
    if (w) return sideways(plan, d) ? [(w.x0 + w.x1) / 2, d.x] : [d.x, (w.y0 + w.y1) / 2];
    return d.wall === 'back' ? [d.x, plan.room.D] : d.wall === 'left' ? [0, d.x] : d.wall === 'right' ? [plan.room.W, d.x] : [d.x, 0];
  };
  const alongY = (plan, d) => d.wall === 'left' || d.wall === 'right' || sideways(plan, d);
  I.doorMid = doorMid;

  // the areas of a room and their own finishes (plan.areas: [{id, kind, room (its index in plan.rooms),
  // rect, finish}]; a room is walled, its areas need no wall between them). finish, each part
  // optional: wall (a color), low {color, top} (the wall's lower part), ceiling (a color), floorMat and
  // floor (its tint), light {gain, tint: [color, share]}. A plan without areas is as it always was.
  const areaAt = (plan, x, y) => (plan.areas || []).find((a) => x >= a.rect[0] && x <= a.rect[2] && y >= a.rect[1] && y <= a.rect[3]) || null;
  const hex6 = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);
  const areaFloor = (a, rm) => { const m = (a.finish && a.finish.floorMat) || (rm && rm.floorMat); return !m ? 'floor' : 'floor:' + m + (a.finish && a.finish.floor != null && (MB.furnishMaterials.lib[m] || {}).tint ? hex6(a.finish.floor) : ''); };
  const areaLit = (plan, l) => {
    const a = plan.areas && areaAt(plan, l.at[0], -l.at[2]), f = a && a.finish && a.finish.light;
    if (f) { l.power = +(l.power * (f.gain || 1)).toFixed(2); l.color = tinted(l.color, f.tint); }
    return l;
  };

  // the rooms standing inside the front room's rect (a restroom in a back corner), and the front
  // room's depth when its back rooms stand behind a partition across it (else null)
  const insetRooms = (plan) => { const Z = plan.rooms && plan.rooms[0] && plan.rooms[0].rect; return Z ? plan.rooms.slice(1).filter((z) => z.rect[1] < Z[3] - 0.01) : []; };
  const frontDepth = (plan) => (plan.rooms && plan.rooms.length > 1 && !insetRooms(plan).length ? plan.rooms[0].rect[3] : null);
  I.insetRooms = insetRooms;
  // rects less the holes in them (each rect [x0, y0, x1, y1]), as rects
  const minus = (rects, holes) => {
    let out = rects.map((q) => q.slice());
    for (const [a0, b0, a1, b1] of holes) {
      const next = [];
      for (const [x0, y0, x1, y1] of out) {
        if (a0 >= x1 || a1 <= x0 || b0 >= y1 || b1 <= y0) { next.push([x0, y0, x1, y1]); continue; }
        if (b0 > y0) next.push([x0, y0, x1, b0]);
        if (a0 > x0) next.push([x0, Math.max(y0, b0), a0, Math.min(y1, b1)]);
        if (a1 < x1) next.push([a1, Math.max(y0, b0), x1, Math.min(y1, b1)]);
        if (b1 < y1) next.push([x0, b1, x1, y1]);
      }
      out = next;
    }
    return out;
  };
  // the front room's floor as rects round the rooms set into it
  const frontFloor = (plan) => minus([plan.rooms[0].rect], insetRooms(plan).map((z) => z.rect));
  // the holes in the floor (stairs down, an open hatch: a piece's p.hole), room rects
  // (plan.cuts: what comes up through its floor that is no piece of its own, js/inside-3d.js)
  const floorHoles = (plan) => [...(plan.pieces || []).filter((p) => p.hole).map((p) => p.hole), ...(plan.cuts || [])];
  I.floorHoles = floorHoles;

  // a piece's outline as rects: its own boxes' for a hollow piece (an L bar), else its rect
  const pieceRects = (p) => (p.hollow ? footprint(p.spec).boxes.map((b) => rectOf(b.min, b.max, p.x, p.y, p.a)) : [p.rect]);
  I.pieceRects = pieceRects;

  // ---- checks --------------------------------------------------------------------------------
  // What is wrong with a laid-out room: pieces outside it, pieces overlapping (other than within a
  // group, or a thing standing on another), seats and the counter out of reach of the front door.
  I.problems = (plan) => {
    const out = [], { W, D, H } = plan.room, eps = 0.005;
    const P = plan.pieces;
    for (const p of P) {
      const [x0, y0, x1, y1] = p.rect;
      if (x0 < -eps || y0 < -eps || x1 > W + eps || y1 > D + eps) out.push(`${p.family}${p.role ? ' ' + p.role : ''} outside the room (${p.rect.map((v) => v.toFixed(2))})`);
      if (p.z1 > H + eps && !p.ceilHole) out.push(`${p.family} above the ceiling (${p.z1.toFixed(2)} > ${H})`);
      // (in its own room, clear of the walls between rooms)
      const Z = plan.rooms && plan.rooms[p.zone];
      if (Z && !p.inWall && (x0 < Z.rect[0] - eps || y0 < Z.rect[1] - eps || x1 > Z.rect[2] + eps || y1 > Z.rect[3] + eps)) out.push(`${p.family}${p.role ? ' ' + p.role : ''} outside its room, the ${Z.kind} (${p.rect.map((v) => v.toFixed(2))})`);
      for (const w of plan.walls || []) if (!p.inWall && Math.min(x1, w.x1) - Math.max(x0, w.x0) > 0.01 && Math.min(y1, w.y1) - Math.max(y0, w.y0) > 0.01 && p.z1 > (w.z0 || 0) + eps) out.push(`${p.family}${p.role ? ' ' + p.role : ''} runs into a wall`);
    }
    // (every way out marked: an exit sign over or just inside the front door and the back exit)
    for (const d of plan.doors || []) if (plan.room.recipe !== 'home' && (d.kind === 'front' || d.kind === 'back') && !P.some((p) => p.role === 'exit sign' && Math.abs(p.x - d.x) < 0.05)) out.push(`no exit sign at the ${d.kind} door`);
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j];
      if ((a.group && a.group === b.group) || a.on === b || b.on === a || a.flat || b.flat) continue;
      if (a.z1 <= b.z0 + eps || b.z1 <= a.z0 + eps) continue;
      let ox = Math.min(a.rect[2], b.rect[2]) - Math.max(a.rect[0], b.rect[0]), oy = Math.min(a.rect[3], b.rect[3]) - Math.max(a.rect[1], b.rect[1]);
      if (ox > 0.01 && oy > 0.01 && (a.hollow || b.hollow)) {
        const ra = pieceRects(a), rb = pieceRects(b);
        ox = oy = 0;
        for (const q of ra) for (const t of rb) { const x = Math.min(q[2], t[2]) - Math.max(q[0], t[0]), y = Math.min(q[3], t[3]) - Math.max(q[1], t[1]); if (x > 0.01 && y > 0.01) { ox = x; oy = y; } }
      }
      if (ox > 0.01 && oy > 0.01) out.push(`${a.family}${a.role ? ' ' + a.role : ''} overlaps ${b.family}${b.role ? ' ' + b.role : ''} (${ox.toFixed(2)} x ${oy.toFixed(2)})`);
    }
    // a door between rooms: nothing standing in its swing (a quarter disc from its hinge, the leaf's
    // width, on the side it opens to)
    for (const d of plan.doors) {
      if (d.wall !== 'inner' || d.fixed) continue;
      // (a vault's leaves: the opening's width from their hinge, the slab's a little past it)
      const w = plan.walls[d.wi], sw = sideways(plan, d), sg = d.swing || 1, lf = d.leaf, end = lf ? lf.hinge === 'end' : d.hinge === 'end', hx = lf ? (end ? lf.b : lf.a) : end ? d.x + d.w / 2 : d.x - d.w / 2, hy = sw ? (sg > 0 ? w.x1 : w.x0) : sg > 0 ? w.y1 : w.y0, lw = lf ? lf.b - lf.a + (d.kind === 'vault' ? 0.4 : 0) : d.w;
      const qx0 = end ? hx - lw : hx, qx1 = end ? hx : hx + lw;
      for (const p of P) {
        if (p.on || p.flat || p.z0 > 2.0 || p.role === 'vault door') continue;
        // (x along the door's wall, y through it)
        const [x0, y0, x1, y1] = sw ? [p.rect[1], p.rect[0], p.rect[3], p.rect[2]] : p.rect;
        // (the rect within the quadrant's box, and its nearest point within the leaf's reach)
        const qy0 = sg > 0 ? hy : hy - lw, qy1 = sg > 0 ? hy + lw : hy;
        if (x1 <= qx0 + 0.01 || x0 >= qx1 - 0.01 || y1 <= qy0 + 0.01 || y0 >= qy1 - 0.01) continue;
        const nx = Math.max(x0, Math.min(hx, x1)), ny = Math.max(y0, Math.min(hy, y1));
        if (Math.hypot(nx - hx, ny - hy) < lw - 0.01) out.push(`${p.family}${p.role ? ' ' + p.role : ''} stands in the ${d.kind} door's swing`);
      }
    }
    // (no side window past the partition: a back room's walls are solid)
    const Df = frontDepth(plan);
    if (Df) for (const w of plan.windows || []) if ((w.wall === 'left' || w.wall === 'right') && w.b > Df - 0.05 && !(w.drive && plan.pieces.some((p) => p.role === 'drive-up window'))) out.push(`a window on the ${w.wall} wall opens into a back room`);
    // windows: nothing tall against the glass but what belongs there (a booth's back, a magazine rack)
    for (const w of plan.windows || []) for (const p of P) {
      if (p.on || p.atWindow || p.z1 <= w.sill + 0.05 || p.z0 >= w.head) continue;
      const [x0, y0, x1, y1] = p.rect, near = { front: y0 < 0.25, back: y1 > D - 0.25, left: x0 < 0.25, right: x1 > W - 0.25 }[w.wall];
      const a = w.wall === 'front' || w.wall === 'back' ? x0 : y0, b = w.wall === 'front' || w.wall === 'back' ? x1 : y1;
      if (near && p.role !== 'mannequin' && Math.min(b, w.b) - Math.max(a, w.a) > 0.05) out.push(`${p.family}${p.role ? ' ' + p.role : ''} blocks a window on the ${w.wall} wall`);
    }
    // reach: a walker 0.5 m across, on a 0.1 m grid, from inside the front door to a point in front of
    // every seat and to the counter's front
    const g = I.grid(plan), reach = I.flood(g, plan.doors[0]);
    for (const t of plan.targets || []) if (!reach(t.p[0], t.p[1], t.r || 0.2)) out.push(`${t.what} at (${t.p[0].toFixed(2)}, ${t.p[1].toFixed(2)}) cannot be reached from the door`);
    return out;
  };
  // The front room's bare walls: the runs of wall (in metres, longest first) with nothing standing
  // against them or hung on them (no piece below 2.4 m whose near edge comes within 0.9 m of the
  // wall), not counting glass or a door's way through (its width and half a metre either side). A
  // real shop or bar uses its walls; a long bare run reads as an empty set.
  I.bareWalls = (plan, reach = 0.9) => {
    const R0 = plan.rooms && plan.rooms.length ? plan.rooms[0].rect : [0, 0, plan.room.W, plan.room.D];
    const [X0, Y0, X1, Y1] = R0, step = 0.05, out = [];
    // each wall: its name, its length, the room point s along it, and a piece rect's (lo, hi) along it
    // and its gap from the wall
    const WL = [
      { wall: 'front', len: X1 - X0, along: (r) => [r[0], r[2]], gap: (r) => r[1] - Y0 },
      { wall: 'back', len: X1 - X0, along: (r) => [r[0], r[2]], gap: (r) => Y1 - r[3] },
      { wall: 'left', len: Y1 - Y0, along: (r) => [r[1], r[3]], gap: (r) => r[0] - X0 },
      { wall: 'right', len: Y1 - Y0, along: (r) => [r[1], r[3]], gap: (r) => X1 - r[2] },
    ];
    // (a konbini's walk-in stands in the stock room, its glass doors the partition's front: they
    // dress that wall)
    const P = plan.pieces.filter((p) => !p.on && !p.flat && p.z0 < 2.4 && p.role !== 'exit sign' && ((p.zone || 0) === 0 || p.role === 'walk-in front'));
    for (const w of WL) {
      const n = Math.max(1, Math.round(w.len / step)), dressed = new Uint8Array(n);
      const mark = (a, b) => { for (let i = Math.max(0, Math.floor(a / step)); i < Math.min(n, Math.ceil(b / step)); i++) dressed[i] = 1; };
      for (const p of P) if (w.gap(p.rect) <= reach) mark(...w.along(p.rect));
      for (const g of plan.windows || []) if (g.wall === w.wall) mark(g.a, g.b);
      // (a restroom set in a corner: its own walls stand there)
      // (not one beside the front room, a wall between them)
      for (const z of insetRooms(plan)) if (z.rect[0] < X1 - 0.01 && z.rect[2] > X0 + 0.01 && w.gap(z.rect) <= 0.05) mark(...w.along(z.rect));
      for (const d of plan.doors || []) {
        // (a restaurant's back door opens in a back room's wall, not the front room's partition; a
        // bank's back rooms are reached through the partition by its back door's line, kept)
        const on = (d.wall === w.wall && !(plan.room.recipe === 'restaurant' && d.wall === 'back' && Y1 < plan.room.D - 0.3)) || (w.wall === 'back' && d.wall === 'inner' && !sideways(plan, d) && Math.abs(plan.walls[d.wi].y0 - Y1) < 0.3)
          || (sideways(plan, d) && ((w.wall === 'left' && Math.abs(plan.walls[d.wi].x1 - X0) < 0.3) || (w.wall === 'right' && Math.abs(plan.walls[d.wi].x0 - X1) < 0.3)));
        if (on) mark(d.x - d.w / 2 - 0.5, d.x + d.w / 2 + 0.5);
      }
      for (let i = 0; i < n; ) {
        if (dressed[i]) { i++; continue; }
        let j = i; while (j < n && !dressed[j]) j++;
        out.push({ wall: w.wall, a: +(i * step).toFixed(2), b: +(j * step).toFixed(2), len: +((j - i) * step).toFixed(2) });
        i = j;
      }
    }
    return out.sort((p, q) => q.len - p.len);
  };

  // the floor as cells a walker's middle can stand on (0.25 m clear of every piece below 1.5 m)
  I.grid = (plan, step = 0.1, r = 0.25) => {
    const { W, D } = plan.room, nx = Math.ceil(W / step), ny = Math.ceil(D / step), free = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * step, y = (j + 0.5) * step;
      if (x < r || y < r || x > W - r || y > D - r) continue;
      free[j * nx + i] = 1;
    }
    for (const p of plan.pieces) {
      if (p.z0 > 1.5 || p.on || p.flat) continue;
      // (a picture, a clock, a calendar flat on a wall above the hip: walked past, not into)
      if (p.z0 > 0.9 && Math.min(p.rect[2] - p.rect[0], p.rect[3] - p.rect[1]) < 0.08) continue;
      // (a piece built to be walked through, a vault door's frame: only its collision boxes that stand
      // in a walker's way)
      const rects = p.through || p.hollow ? footprint(p.spec).boxes.filter((b) => b.max[2] > 0.1 && b.min[2] < 1.5).map((b) => rectOf(b.min, b.max, p.x, p.y, p.a)) : [p.rect];
      for (const [x0, y0, x1, y1] of rects)
        for (let j = Math.max(0, Math.floor((y0 - r) / step)); j < Math.min(ny, Math.ceil((y1 + r) / step)); j++)
          { const i0 = Math.max(0, Math.floor((x0 - r) / step)), i1 = Math.min(nx, Math.ceil((x1 + r) / step)); if (i1 > i0) free.fill(0, j * nx + i0, j * nx + i1); }
    }
    // the walls between rooms, but for their doors' gaps (a walker passes an open door)
    (plan.walls || []).forEach((w, wi) => {
      if ((w.z0 || 0) > 1.5) return;
      const gaps = innerGaps(plan, wi, r).filter((g) => !g.sill), alongX = w.x1 - w.x0 >= w.y1 - w.y0;
      for (let j = Math.max(0, Math.floor((w.y0 - r) / step)); j < Math.min(ny, Math.ceil((w.y1 + r) / step)); j++)
        for (let i = Math.max(0, Math.floor((w.x0 - r) / step)); i < Math.min(nx, Math.ceil((w.x1 + r) / step)); i++) {
          const u = ((alongX ? i : j) + 0.5) * step; let shut = true;
          for (let g = 0; g < gaps.length; g++) if (u > gaps[g][0] && u < gaps[g][1]) { shut = false; break; }
          if (shut) free[j * nx + i] = 0;
        }
    });
    return { nx, ny, step, free };
  };
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  I.flood = (g, door) => {
    const { nx, ny, step, free } = g, seen = new Uint8Array(nx * ny), q = []; let count = 0;
    const cell = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v / step))), side = door.wall === 'left' || door.wall === 'right', i0 = side ? cell(door.wall === 'left' ? 0.3 : nx * step - 0.35, nx) : cell(door.x, nx), j0 = side ? cell(door.x, ny) : door.wall === 'back' ? cell(ny * step - 0.35, ny) : cell(0.3, ny); // (a hall's first door may be in any of its walls)
    if (free[j0 * nx + i0]) { seen[j0 * nx + i0] = 1; q.push(j0 * nx + i0); }
    while (q.length) {
      count++;
      const c = q.pop(), i = c % nx, j = (c - i) / nx;
      for (let s4 = 0; s4 < 4; s4++) {
        const a = i + NB[s4][0], b = j + NB[s4][1], k = b * nx + a;
        if (a < 0 || b < 0 || a >= nx || b >= ny || seen[k] || !free[k]) continue;
        seen[k] = 1; q.push(k);
      }
    }
    // reached: any cell within 0.2 m of (x, y) was reached
    const fn = (x, y, rr = 0.2) => {
      for (let j = Math.floor((y - rr) / step); j <= Math.floor((y + rr) / step); j++) for (let i = Math.floor((x - rr) / step); i <= Math.floor((x + rr) / step); i++)
        if (i >= 0 && j >= 0 && i < nx && j < ny && seen[j * nx + i] && Math.hypot((i + 0.5) * step - x, (j + 0.5) * step - y) <= rr) return true;
      return false;
    };
    fn.count = count;
    return fn;
  };

  // ---- recipes -------------------------------------------------------------------------------
  const RECIPES = (I.RECIPES = {});
  // the target in front of a seat: where the walker stands to sit down
  // (a walker reaches a seat when it can stand within 0.65 m of it: behind a stool, at a booth's open end)
  const seatTargets = (p, what) => p.seats.map((q) => ({ what, p: [q.p[0], q.p[1]], r: what === 'a chair' || what === 'a stool' ? 0.75 : 0.65 }));

  // The diner: booths along the front windows (perpendicular to the glass), the counter with its
  // stools across the room, the back line (a work counter with the griddle, a fryer) along the back
  // wall, the kitchen door at one end of it; a menu board over the back line, signs on the side
  // walls, lights over the counter and the booths, a caddy on every booth table.
  RECIPES.diner = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [], walls: [] };
    // the back line: a work counter turned to face the wall (its shelves to the staff)
    // (the kitchen door at the end away from the front door; away from a restroom in a back corner)
    const kitchenAt = room.wc ? (room.wc === 'left' ? 'right' : 'left') : door.x < W / 2 ? 'right' : 'left';
    const kd = { w: 0.9, x: kitchenAt === 'right' ? W - 0.65 : 0.65 };
    // (with a restroom behind, the back line stands 1.15 m off its side wall: the way to its door;
    // with one in the corner, clear of it)
    const wcOff = room.wc ? (room.wcW || WC_W) + WALL_T + 0.15 : 0, off = room.wc ? wcOff : room.hasBack ? 1.15 : 0;
    const blLen = Math.min(3.6, W - 1.6 - off);
    const bl = L.roll('counter', 'diner', { shape: ['straight'], front: ['plain'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['wall'], rightEnd: ['wall'] }, { length: blLen });
    const bfp = L.fp(bl), blX = kitchenAt === 'right' ? 0.05 + off + (bfp.mx[0] - bfp.mn[0]) / 2 : W - 0.05 - off - (bfp.mx[0] - bfp.mn[0]) / 2;
    const blY = D - 0.02 + bfp.mn[1]; // turned (a = PI): its front (-y) against the back wall
    const back = L.put(bl, blX, blY, Math.PI, 0, { role: 'back line' });
    const topH = bl.topH, blFront = back.rect[1];
    // on it the griddle, and a fryer on the floor at its end (if there is room)
    const gr = L.roll('equipment', 'diner', { kind: ['griddle'] }, { w: Math.min(1.2, blLen * 0.4) });
    const gfp = L.fp(gr);
    L.put(gr, blX, (back.rect[1] + back.rect[3]) / 2 - (gfp.mx[1] + gfp.mn[1]) / 2, 0, topH, { role: 'griddle', on: back });
    // the bus station on the back wall between the back line and the kitchen door, clear of its jamb
    // (INTERIORS_GUIDE.md 3: the waitress busses the counter and the booths to it; a bus cart when the
    // cabinet won't go in)
    if (W * D >= 60) {
      const lineEnd = kitchenAt === 'right' ? back.rect[2] : W - back.rect[0], room0 = W - 0.65 - kd.w / 2 - 0.3 - lineEnd - 0.1;
      const bs = room0 >= 1.1 ? L.roll('station', 'bus', { kind: ['bus'] }, { w: Math.min(1.4, room0) }) : room0 >= 0.8 ? L.roll('station', 'wagon', null, { w: Math.min(1.0, room0) }) : null;
      if (bs) {
        const bf = L.fp(bs), bw = bf.mx[0] - bf.mn[0], bx = W - 0.65 - kd.w / 2 - 0.3 - bw / 2;
        L.put(bs, kitchenAt === 'right' ? bx : W - bx, D - 0.02 + bf.mn[1], Math.PI, 0, { role: 'bus station' });
      }
    }
    // the counter across the room, its back an aisle (0.95 m) from the back line
    // (about three quarters of the room wide, the staff's way in at the kitchen end, a 1 m walk round
    // the other; past 3.6 m two lengths butted, their joined ends plain)
    const cTot = Math.max(1.2, Math.min(W * 0.78, W - 2.05 - (room.wc ? wcOff + 0.1 : 0))), nC = Math.ceil(cTot / 3.6 - 1e-9), cLen = cTot / nC;
    const ct = L.roll('counter', 'diner', { shape: ['straight'], leftEnd: ['finished'], rightEnd: ['finished', 'hatch'] }, { length: cLen });
    const cfp = L.fp(ct), cW = cfp.mx[0] - cfp.mn[0];
    const cX0 = kitchenAt === 'right' ? W - 0.05 - 0.95 - nC * cW : 0.05 + 0.95, cY = blFront - 0.95 - cfp.mx[1];
    const cps = [];
    cps.push(...butted(L, ct, nC, cX0, cY, 'counter', kitchenAt === 'right'));
    const counter = { rect: [cps[0].rect[0], cps[0].rect[1], cps[nC - 1].rect[2], cps[0].rect[3]], z1: cps[0].z1 };
    // (behind the counter is the staff's: nothing of the customers' stood there)
    out.staff = [[counter.rect[0] - 0.3, counter.rect[1], counter.rect[2] + 0.3, D]];
    const counterAt = (x) => cps.find((c) => x >= c.rect[0] && x <= c.rect[2]) || cps[0];
    out.targets.push({ what: 'the staff aisle', p: [(counter.rect[0] + counter.rect[2]) / 2, (counter.rect[3] + blFront) / 2], r: 0.3 });
    // stools along its front, facing it
    const st = L.roll('chair', 'diner', { kind: ['stool'], height: ['counter'] });
    const sfp = L.fp(st), pitch = Math.max(0.6, sfp.mx[0] - sfp.mn[0] + 0.18), nS = Math.max(1, Math.floor((counter.rect[2] - counter.rect[0] - 0.2) / pitch));
    const sY = counter.rect[1] - 0.06 - sfp.mx[1];
    for (let i = 0; i < nS; i++) {
      const x = (counter.rect[0] + counter.rect[2]) / 2 + (i - (nS - 1) / 2) * pitch;
      const p = L.put(st, x, sY, Math.PI, 0, { role: 'stool' });
      out.targets.push(...seatTargets(p, 'a stool'));
    }
    // booth runs: benches perpendicular to a wall, a table between each facing pair (its end against
    // the wall), the next pair's bench back to back with this one's; one group per table
    const bo = L.roll('booth', 'diner', { layout: ['single'], people: ['2'] });
    const bfp2 = L.fp(bo), bLen = bfp2.mx[0] - bfp2.mn[0], bD = bfp2.mx[1] - bfp2.mn[1];
    const tb = L.roll('table', 'diner', { shape: ['booth'] }, { D: Math.min(1.2, bLen - 0.08) });
    const tbf = L.fp(tb), tW = tbf.mx[0] - tbf.mn[0], tL = tbf.mx[1] - tbf.mn[1], ov = 0.03;
    const unit = 2 * bD + tW - 2 * ov; // (bench, table, bench)
    let k = 0;
    const booths = [], aOf = (b, g) => Math.atan2(g * b.u[0], -g * b.u[1]);
    // s0..s1 along the wall; at(s, t): the room point s along it and t in from it; u, n: along and in
    const boothRun = (s0, s1, at, u, n) => {
      const cnt = Math.floor((s1 - s0 + 0.02) / (unit + 0.02));
      const aF = Math.atan2(u[0], -u[1]), aB = Math.atan2(-u[0], u[1]), aT = Math.atan2(-n[0], n[1]);
      for (let i = 0; i < cnt; i++) {
        const c = s0 + (s1 - s0) / 2 + (i - (cnt - 1) / 2) * (unit + 0.02), grp = 'booth' + k++;
        const tb0 = 0.05 + bLen / 2;
        L.put(bo, ...at(c - unit / 2 + bD / 2, tb0), aF, 0, { role: 'booth', group: grp, atWindow: true });
        L.put(bo, ...at(c + unit / 2 - bD / 2, tb0), aB, 0, { role: 'booth', group: grp, atWindow: true });
        const t = L.put(tb, ...at(c, 0.05 + tL / 2), aT, 0, { role: 'booth table', group: grp });
        booths.push({ c, at, u, t, grp });
        out.targets.push({ what: 'a booth', p: at(c, 0.05 + bLen + 0.3), r: 0.35 });
        L.put(L.roll('dressing', 'diner', null), ...at(c, 0.25), R() * Math.PI * 2, t.z1, { role: 'caddy', on: t, group: grp });
      }
      return cnt;
    };
    const stoolBack = sY + sfp.mn[1] - 1.1; // (an aisle behind the stools' sitters)
    // along the front glass, either side of the door, if the aisle behind them stays 1 m wide
    let frontBooths = false;
    if (stoolBack + 0.5 - (0.05 + bLen) >= 1.0) {
      const doorL = door.x - door.w / 2 - 0.6, doorR = door.x + door.w / 2 + 0.6;
      for (const [x0, x1] of [[0.05, doorL], [doorR, W - 0.05]]) if (boothRun(x0, x1, (s, t) => [s, t], [1, 0], [0, 1])) frontBooths = true;
    }
    // between the window booths and the stools: runs down the side walls, then four-seat tables
    // down the middle, each kept an aisle (1 m) from the rest
    const y0 = 0.05 + (frontBooths ? bLen + 1.0 : 0.6), y1 = stoolBack;
    let sideX = 0;
    if (y1 - y0 >= unit) {
      boothRun(y0, y1, (s, t) => [t, s], [0, 1], [1, 0]);
      boothRun(y0, y1, (s, t) => [W - t, s], [0, 1], [-1, 0]);
      sideX = 0.05 + bLen;
    }
    const bDeep = bLen;
    const mt = L.roll('table', 'diner', { shape: ['square'] }), mc = L.roll('chair', null, { kind: ['side-chair'], height: ['low'], frame: ['chrome'], legs: ['four-straight'], seat: ['padded-square'], back: ['upholstered'], cover: ['vinyl'], arms: ['none'] });
    const tfp = L.fp(mt), cfp2 = L.fp(mc), set = (tfp.mx[0] - tfp.mn[0]) + 2 * (cfp2.mx[1] - cfp2.mn[1]) + 0.1, pitchT = set + 0.9;
    const mx0 = sideX + 0.9, mx1 = W - sideX - 0.9, nx = Math.floor((mx1 - mx0 + 0.9) / pitchT), ny = Math.floor((y1 - y0 + 0.9) / pitchT);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = mx0 + set / 2 + i * pitchT + ((mx1 - mx0) - (nx * pitchT - 0.9)) / 2, y = y0 + set / 2 + j * pitchT + ((y1 - y0) - (ny * pitchT - 0.9)) / 2, grp = 'table' + i + '.' + j;
      const t = L.put(mt, x, y, 0, 0, { role: 'table', group: grp });
      const half = (tfp.mx[0] - tfp.mn[0]) / 2 + 0.05 - cfp2.mn[1] * 0;
      for (const [dx, dy, a] of [[0, -1, Math.PI], [0, 1, 0], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) {
        // (a chair faces the table: its front toward the table's middle; its seat just clear of the top)
        const d = half + cfp2.mx[1] - 0.12;
        const c = L.put(mc, x + dx * d, y + dy * d, a, 0, { role: 'chair', group: grp });
        out.targets.push(...seatTargets(c, 'a chair'));
      }
      L.put(L.roll('dressing', 'diner', null), x, y, R() * Math.PI * 2, t.z1, { role: 'caddy', on: t, group: grp });
    }
    // (too shallow for those between the window booths and the stools: one row of tables, a chair at each side)
    if (!sideX && nx * ny <= 0 && y1 - y0 >= tfp.mx[1] - tfp.mn[1]) {
      const n0 = L.n, lo = 0.35, hi = W - 0.35, n = Math.floor((hi - lo + 0.8) / (set + 0.8)), d = (tfp.mx[0] - tfp.mn[0]) / 2 + 0.05 + cfp2.mx[1] - 0.12; L.n += 7300;
      for (let i = 0; i < n; i++) {
        const x = lo + ((hi - lo) * (i + 0.5)) / n, y = (y0 + y1) / 2, grp = 'rowtable' + i; if (!frontBooths && Math.abs(x - door.x) < set / 2 + door.w / 2 + 0.3 && y < 2) continue;
        const t = L.put(mt, x, y, 0, 0, { role: 'table', group: grp }); for (const g of [-1, 1]) out.targets.push(...seatTargets(L.put(mc, x + g * d, y, (-g * Math.PI) / 2, 0, { role: 'chair', group: grp }), 'a chair'));
        L.put(L.roll('dressing', 'diner', null), x, y, R() * Math.PI * 2, t.z1, { role: 'caddy', on: t, group: grp });
      }
      L.n = n0;
    }
    // the register at the end nearer the front door, its keys to the staff
    const rg = L.roll('equipment', 'diner', { kind: ['register'] }), rgf = L.fp(rg), rgW = rgf.mx[0] - rgf.mn[0];
    const rgX = door.x < (counter.rect[0] + counter.rect[2]) / 2 ? counter.rect[0] + 0.12 + rgW / 2 : counter.rect[2] - 0.12 - rgW / 2;
    L.put(rg, rgX, (counter.rect[1] + counter.rect[3]) / 2 + 0.05, Math.PI, counter.z1, { role: 'register', on: counterAt(rgX) });
    // a caddy on the counter at every other stool
    for (let i = 0; i < nS; i += 2) {
      const cd = L.roll('dressing', 'diner', null), x = (counter.rect[0] + counter.rect[2]) / 2 + (i - (nS - 1) / 2) * pitch;
      if (Math.abs(x - rgX) < rgW / 2 + 0.25) continue;
      L.put(cd, x, (counter.rect[1] + counter.rect[3]) / 2, 0, counter.z1, { role: 'caddy', on: counterAt(x) });
    }
    // between the caddies, some places laid or just eaten at, each its own plate, and a pie under its dome;
    // coffee on the back line (from their own seed: nothing else of the room rolls differently)
    {
      const xr = F.rng(((room.seed | 0) + 91) >>> 0), dish = () => L.roll('dressing', 'dinerplate', { kind: ['setting'] }), yS = counter.rect[1] + 0.03, n0 = L.n;
      L.n += 5000;
      let dome = false;
      for (let i = 1; i < nS; i += 2) {
        const x = (counter.rect[0] + counter.rect[2]) / 2 + (i - (nS - 1) / 2) * pitch; if (Math.abs(x - rgX) < rgW / 2 + 0.26) continue;
        const roll = xr(), on = counterAt(x); if (x - 0.24 < on.rect[0] || x + 0.24 > on.rect[2]) continue;
        if (!dome && roll > 0.5) { dome = true; const cs = L.roll('dressing', 'bakery', { kind: ['cakestand'], stand: ['dome'] }, { w: 0.28 }), cf = L.fp(cs); L.put(cs, x, counter.rect[3] - 0.04 - cf.mx[1], 0, counter.z1, { role: 'pie dome', on }); }
        else if (roll < 0.62) { const ds = dish(), f = L.fp(ds); L.put(ds, x, yS - f.mn[1], 0, counter.z1, { role: 'place setting', on }); }
      }
      // (a booth's: at its aisle end, turned to its bench, on one side or both)
      for (const b of booths) { const q = xr(); if (q > 0.6 || tL < 0.9) continue; for (const [g, a] of q < 0.22 ? [[-1, aOf(b, -1)], [1, aOf(b, 1)]] : [[q < 0.41 ? -1 : 1, aOf(b, q < 0.41 ? -1 : 1)]]) { const ds = dish(), f = L.fp(ds); if (tW < 0.62) continue; L.put(ds, ...b.at(b.c + g * (tW / 2 - 0.02 - f.mx[1]), 0.05 + tL - 0.05 - f.mx[0]), a, b.t.z1, { role: 'place setting', on: b.t, group: b.grp }); } }
      const cb = L.roll('office', null, { kind: ['coffee'] }), cf = L.fp(cb), cw = cf.mx[0] - cf.mn[0], cx = blX + (kitchenAt === 'right' ? -1 : 1) * ((gfp.mx[0] - gfp.mn[0]) / 2 + 0.14 + cw / 2);
      if (cx - cw / 2 > back.rect[0] + 0.04 && cx + cw / 2 < back.rect[2] - 0.04) L.put(cb, cx, (back.rect[1] + back.rect[3]) / 2 - (cf.mx[1] + cf.mn[1]) / 2, 0, topH, { role: 'coffee brewer', on: back });
      L.n = n0;
    }
    // the menu board over the back line, signs on the side walls, lights from the ceiling
    const mb = L.roll('walldecor', 'diner', { kind: ['menuboard'] }, { w: Math.min(1.9, blLen - 0.3) });
    const mfp = L.fp(mb);
    if (H - 0.15 - (mfp.mx[2] - mfp.mn[2]) > topH + 0.55) L.put(mb, blX, D - mfp.mx[1], 0, Math.min(H - 0.15 - mfp.mx[2], 1.75), { role: 'menu board' });
    for (const [x, a] of [[0, Math.PI / 2], [W, -Math.PI / 2]]) {
      const sg = L.roll('walldecor', 'diner', { kind: ['neon', 'clock'] }), sfp2 = L.fp(sg), z = Math.min(H - 0.2 - sfp2.mx[2], 1.6);
      const half = (sfp2.mx[0] - sfp2.mn[0]) / 2, winEnd = Math.max(0, ...room.windows.filter((w) => w.wall !== 'front').map((w) => w.b));
      const y = Math.max(0.5 * (stoolBack + Math.max(1.5, 0.05 + bDeep + 0.3)), winEnd + 0.3 + half);
      if (z > 1.2 && y + half < blFront - 0.2) L.put(sg, x === 0 ? sfp2.mx[1] : W - sfp2.mx[1], y, a, z, { role: 'wall sign' });
    }
    const lamp = L.roll('ceiling', 'diner', { kind: ['pendant'] }, { h: Math.min(1.2, H - 2.15) });
    const lfp = L.fp(lamp);
    if (H - lfp.mx[2] >= 2.14) {
      const nL = Math.max(2, Math.round((counter.rect[2] - counter.rect[0]) / 1.2));
      for (let i = 0; i < nL; i++) L.put(lamp, counter.rect[0] + ((counter.rect[2] - counter.rect[0]) * (i + 0.5)) / nL, (counter.rect[1] + counter.rect[3]) / 2, 0, H - lfp.mx[2], { role: 'lamp' });
    }
    out.doors = [{ x: kd.x, w: kd.w, wall: 'back', kind: 'kitchen' }];
    if (room.hasBack) out.restroom = { x: kitchenAt === 'right' ? 0.6 : W - 0.6, side: kitchenAt === 'right' ? 'left' : 'right' };
    // the bare walls: the jukebox, a plant; then neon and a clock
    out.fill = {
      floor: [
        { make: one(L, 'arcade', 'diner', { kind: ['jukebox'] }), role: 'jukebox', max: 1 },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2 },
      ],
      decor: { style: 'diner', fix: { kind: ['neon', 'clock'] } },
    };
    out.floor = L.roll('floor', 'diner', null);
    out.wall = [0xf2ead8, 0xe8e2d0, 0xd8e8e0, 0xf4e8c8][Math.floor(R() * 4)];
    return out;
  };

  // The konbini: the register counter along the side wall nearer the door (wall shelves behind it
  // for the staff), the reach-in cooler wall along the back, wall shelving down the other side, the
  // magazine rack under the front glass, island gondolas front to back with end caps, the copier in
  // a front corner.
  // A big box (BIGBOX_PLAN.md, research/bigbox-interiors.md): the whole building one sales floor and
  // the back of house across its rear, fixtures at true size, fewer departments and lanes than a real
  // store's but every one of them real. The supermarket:
  //   the back of house (16% of the depth, 5.6-7.5 m) behind a partition, its double doors in the
  //   middle: the stock room (racks down the back wall and a back-to-back row, the pallet jack and a
  //   cart by the building's back door), the manager's office and the break room boxed in one back
  //   corner off its aisle, the customers' two restrooms at the far end, their doors on the floor;
  //   the floor: refrigerated cases down the partition, glass-door freezers down the far side wall,
  //   produce by the way in, bread shelving down the door's side wall, the bakery in its back corner
  //   (ovens and racks on the wall, the pastry case before them), island gondolas in aisles (1.98 m)
  //   each one category (BIGBOX_PLAN.md: a real store's aisles), the front end across the front: the
  //   self-checkout by the door, the staffed checkstands past it.
  // u: across from the door's side wall (X to the room's x).
  RECIPES.bigbox = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [], doors: [] }, T = WALL_T;
    if (W < 24 || D < 20) return { misfit: true };
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u), inward = sd > 0 ? Math.PI / 2 : -Math.PI / 2, dU = sd > 0 ? door.x : W - door.x;
    const xr = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    // ---- the back of house -----------------------------------------------------------------------
    const Db = Math.max(5.6, Math.min(7.5, 0.16 * D)), Ds = +(D - Db - T).toFixed(3), yB = +(Ds + T).toFixed(3);
    const walls = [{ x0: 0, y0: Ds, x1: W, y1: yB }], doors = [], rooms = [], inn = [];
    const tag = (n0, id) => { for (const p of L.pieces.slice(n0)) { p.inRoom = id; inn.push(p); } };
    doors.push({ wall: 'inner', wi: 0, kind: 'staff', x: +(W / 2).toFixed(3), w: 1.8, leaves: 2, swing: 1 });
    rooms.push({ id: 'stock', kind: 'stock', rect: [0, yB, W, D] });
    // (the vestibule: the front door's outer pair, 3.6 m of floor, the inner pair, which open as you
    // come; js/interiors-live.js loads the store there and hides the world past it, BIGBOX_PLAN.md)
    const vw = 4.8, vd = 3.6, vx0 = +(door.x - vw / 2).toFixed(3), vx1 = +(door.x + vw / 2).toFixed(3);
    {
      const wv = walls.length;
      walls.push({ x0: vx0 - T, y0: 0, x1: vx0, y1: vd + T, top: 3 }, { x0: vx1, y0: 0, x1: vx1 + T, y1: vd + T, top: 3 }, { x0: vx0 - T, y0: vd, x1: vx1 + T, y1: vd + T, top: 3 });
      doors.push({ wall: 'inner', wi: wv + 2, kind: 'entry', x: +door.x.toFixed(3), w: 1.8, leaves: 2, open: 'slide', top: 2.2, swing: 1, auto: true });
      rooms.push({ id: 'vestibule', kind: 'vestibule', rect: [vx0, 0, vx1, vd] });
      out.vestibule = [vx0, 0, vx1, vd];
    }
    const bU = room.backAt != null ? (sd > 0 ? room.backAt : W - room.backAt) : null;
    // (the customers' restrooms at the far end, off the floor: a women's and a men's with stalls)
    const cw = 3.4, cd = MULTI.d, rU0 = W - 2 * cw - 2 * T;
    {
      const wi = walls.length;
      walls.push({ x0: xr(rU0, W)[0], y0: yB + cd, x1: xr(rU0, W)[1], y1: yB + cd + T });
      walls.push({ x0: xr(rU0, rU0 + T)[0], y0: yB, x1: xr(rU0, rU0 + T)[1], y1: yB + cd + T });
      walls.push({ x0: xr(W - cw - T, W - cw)[0], y0: yB, x1: xr(W - cw - T, W - cw)[1], y1: yB + cd });
      const set = {};
      [[rU0 + T, W - cw - T, 'womens'], [W - cw, W, 'mens']].forEach(([a, b, id]) => {
        const Z = [xr(a, b)[0], yB, xr(a, b)[1], yB + cd], dx = +(Z[0] + 0.53).toFixed(3), d = { wall: 'inner', wi: 0, kind: 'restroom', x: dx, w: 0.9, swing: 1 };
        doors.push(d);
        rooms.push({ id, kind: 'restroom', rect: Z, tile: true });
        const n0 = L.pieces.length;
        const f = BACK.restrooms(L, Z, { innerX: dx, R, H, set, which: id === 'mens' ? 'men' : 'women' });
        tag(n0, id);
        out.targets.push(...(f.targets || []));
      });
      void wi;
    }
    // (the office and the break room: a back corner on the door's side, off the stock room's aisle
    // (1.6 m), past the building's back door when it falls there)
    const oW = 3.6, kW = 5.0, yR = +(yB + 1.6).toFixed(3);
    let oU = 0;
    if (bU != null && bU < oW + kW + T + 1.2) oU = bU + 1.2;
    {
      const wF = walls.length, e = oU + oW + T + kW;
      walls.push({ x0: xr(oU, e + T)[0], y0: yR, x1: xr(oU, e + T)[1], y1: yR + T });
      walls.push({ x0: xr(oU + oW, oU + oW + T)[0], y0: yR + T, x1: xr(oU + oW, oU + oW + T)[1], y1: D });
      walls.push({ x0: xr(e, e + T)[0], y0: yR + T, x1: xr(e, e + T)[1], y1: D });
      if (oU > 0) walls.push({ x0: xr(oU - T, oU)[0], y0: yR, x1: xr(oU - T, oU)[1], y1: D });
      const ZO = [xr(oU, oU + oW)[0], yR + T, xr(oU, oU + oW)[1], D], ZK = [xr(oU + oW + T, e)[0], yR + T, xr(oU + oW + T, e)[1], D];
      const dO = { wall: 'inner', wi: wF, kind: 'office', x: +X(oU + 0.9).toFixed(3), w: 0.9, swing: 1 }, dK = { wall: 'inner', wi: wF, kind: 'staff', x: +X(oU + oW + T + 0.9).toFixed(3), w: 0.9, swing: 1 };
      doors.push(dO, dK);
      rooms.push({ id: 'office', kind: 'office', rect: ZO }, { id: 'breakroom', kind: 'office', rect: ZK });
      const cOf = (Z, d) => ({ avoidN: [[d.x - Z[0] - 0.55, d.x - Z[0] + 0.55]], avoidS: [], innerX: d.x, backX: Z[0], R, H, coldWall: sd > 0 ? 'e' : 'w', style: 'staff' });
      let n0 = L.pieces.length;
      const fo = BACK.office(L, ZO, cOf(ZO, dO));
      tag(n0, 'office');
      out.targets.push(...((fo && fo.targets) || []));
      // the break room: the kitchenette, the fridge and the microwave down the back wall, the
      // lockers down the side wall away from the door, the drink machine across from them, a table
      // and its chairs in the middle
      n0 = L.pieces.length;
      const kLen = ZK[2] - ZK[0];
      runAlong(L, ZK, 's', 0.1, kLen - 0.1, [L.roll('office', 'breakroom', { kind: ['kitchenette'] }, { w: Math.min(2.4, kLen - 2.2) }), L.roll('office', 'breakroom', { kind: ['minifridge'] }), L.roll('office', 'breakroom', { kind: ['coffee'] })]);
      const far = sd > 0 ? 'e' : 'w', near = sd > 0 ? 'w' : 'e', kDep = ZK[3] - ZK[1];
      runAlong(L, ZK, far, 1.4, kDep - 0.9, [L.roll('lockers', null, { kind: ['clothes'] }), L.roll('lockers', null, { kind: ['clothes'] })]);
      runAlong(L, ZK, near, 1.4, kDep - 0.9, [L.roll('vending', null, { kind: ['drinks'] }), L.roll('vending', null, { kind: ['snacks'] })]);
      const tb = L.roll('table', null, { shape: ['rectangle'], height: ['dining'], top: ['laminate'] }, { W: 1.6, D: 0.8 }), tf = L.fp(tb), tcx = (ZK[0] + ZK[2]) / 2, tcy = (ZK[1] + ZK[3]) / 2 + 0.2;
      L.put(tb, tcx, tcy, 0, 0, { role: 'break table', group: 'break' });
      const ch = L.roll('chair', null, { kind: ['side-chair'], frame: ['powder', 'chrome'], height: ['low'] }), cf = L.fp(ch);
      for (const sx of [-0.4, 0.4]) for (const [sy, a] of [[tf.mn[1] - cf.mx[1] + 0.12, 0], [tf.mx[1] + cf.mx[1] - 0.12, Math.PI]]) L.put(ch, tcx + sx, tcy + sy, a, 0, { role: 'chair', group: 'break' });
      tag(n0, 'breakroom');
      out.targets.push({ what: 'the break table', p: [tcx, tcy + tf.mn[1] - 0.9], r: 0.35 });
    }
    // (the stock room: racks of cases down the back wall past the break room, clear of the back door;
    // a back-to-back row mid-room when it is deep enough; the pallet jack and a cart by the door)
    {
      const n0 = L.pieces.length, ZS = [0, yB, W, D];
      const rk = L.roll('rack', 'stockroom', { kind: ['boltless'], goods: ['boxes', 'mixed', 'crates'] }, { w: 2.4, d: 0.6, h: 2.4 }), rf = L.fp(rk), rkW = rf.mx[0] - rf.mn[0], rkD = rf.mx[1] - rf.mn[1];
      const avoid = [];
      if (room.backAt != null) avoid.push([room.backAt - 1.3, room.backAt + 1.3]);
      const oX = xr(oU - (oU > 0 ? T : 0), oU + oW + T + kW + T);
      avoid.push([oX[0] - 0.1, oX[1] + 0.1]);
      // (the pallet jack beside the back door, toward the middle of the store first; clear of the
      // office block, and of the way past the restrooms, which reach most of the way to the back wall)
      let pj = null, pjX = 0;
      if (room.backAt != null) {
        pj = L.roll('utility', null, { kind: ['palletjack'] });
        const pf = L.fp(pj), hw = Math.max(-pf.mn[0], pf.mx[0]), len = pf.mx[1] - pf.mn[1], mid = room.backAt < W / 2 ? 1 : -1, wc = xr(rU0, W);
        const at = [1.6 * mid, -1.6 * mid, 2.7 * mid, -2.7 * mid].find((q) => {
          const a = room.backAt + q - hw - 0.1, b = room.backAt + q + hw + 0.1;
          return a >= 0 && b <= W && (b <= oX[0] || a >= oX[1]) && (b <= wc[0] - 0.9 || a >= wc[1] + 0.9 || D - 0.1 - len - (yB + cd + T) >= 1.0);
        });
        if (at == null) pj = null;
        else { pjX = room.backAt + at; avoid.push([pjX - hw - 0.1, pjX + hw + 0.1]); }
      }
      const racks = [];
      for (let x = 0.3; x + rkW <= W - 0.3;) {
        const hit = avoid.find(([a, b]) => x < b && x + rkW > a);
        if (hit) { x = hit[1] + 0.05; continue; }
        racks.push(onWall(L, ZS, 's', x, Object.assign({}, rk, { goods: pick(['boxes', 'mixed', 'crates'], R) }), { role: 'stock rack' }));
        x += rkW + 0.05;
      }
      const y0 = yR + T + 0.3, y1 = D - rkD - 1.4;
      if (y1 - y0 >= 2 * rkD + 0.05) {
        const yc = (y0 + y1) / 2, rr = xr(rU0 - 1.5, rU0 - 1.5), lo = Math.min(oX[1], oX[0]) === oX[0] && sd > 0 ? oX[1] + 1.6 : 1.6, hi = sd > 0 ? X(rU0) - 1.6 : W - (oX[1] - oX[0]) - 1.6;
        void rr;
        const a0 = sd > 0 ? oX[1] + 1.6 : X(rU0) + 1.6, a1 = sd > 0 ? X(rU0) - 1.6 : oX[0] - 1.6;
        void lo; void hi;
        for (let x = a0; x + rkW <= a1; x += rkW + 0.05) {
          if (Math.abs(x + rkW / 2 - W / 2) < rkW / 2 + 1.6) continue; // (the way in from the double doors)
          L.put(rk, x + rkW / 2, yc - rkD / 2 - 0.025, Math.PI, 0, { role: 'stock rack' });
          L.put(rk, x + rkW / 2, yc + rkD / 2 + 0.025, 0, 0, { role: 'stock rack' });
        }
      }
      if (room.backAt != null) {
        if (pj) L.put(pj, pjX, D - 0.1 - L.fp(pj).mx[1], 0, 0, { role: 'pallet jack' });
        out.doors.push({ x: +room.backAt.toFixed(3), w: 0.9, wall: 'back', kind: 'back' });
        out.targets.push({ what: 'the back door', p: [room.backAt, D - 0.8], r: 0.3 });
      }
      tag(n0, 'stock');
      if (racks[0]) out.targets.push({ what: 'the stock racks', p: [(racks[0].rect[0] + racks[0].rect[2]) / 2, racks[0].rect[1] - 0.5], r: 0.4 });
    }
    out.inset = { walls, doors, rooms, pieces: inn };
    const frontEnd = (o = {}) => {
      // ---- the front end (both kinds): the self-checkout by the door (two rows of three facing across 1.8 m),
      // the staffed checkstands past it, 2.65 m apart (the customer's lane, the counter, the cashier's
      // well), a lane per 320 m2 of floor in all (research: 3-6)
      const nL = Math.max(3, Math.min(6, Math.round((W * Ds) / 320)));
      const sc = L.roll('checkout', 'self', { kind: ['self'] }), scf = L.fp(sc), scW = scf.mx[0] - scf.mn[0], scD = scf.mx[1] - scf.mn[1];
      const su0 = dU + vw / 2 + T + 1.5, nSelf = o.self === false ? 0 : 3;
      for (let i = 0; i < nSelf; i++) {
        const u = su0 + i * (scW + 0.1) + scW / 2;
        L.put(sc, X(u), 2.6 + scD / 2, Math.PI, 0, { role: 'self-checkout' });
        L.put(sc, X(u), 2.6 + scD + 1.8 + scD / 2, 0, 0, { role: 'self-checkout' });
      }
      if (nSelf) out.targets.push({ what: 'the self-checkout', p: [X(su0 + scW / 2), 2.6 + scD + 0.9], r: 0.4 });
      const ck = L.roll('checkout', 'staffed', { kind: ['checkstand'] }, { w: 4.0 }), ckf = L.fp(ck), ckL = ckf.mx[0] - ckf.mn[0], ckD = ckf.mx[1] - ckf.mn[1];
      const cu0 = su0 + (nSelf ? nSelf * (scW + 0.1) + 1.8 : 0);
      for (let i = 0; i < (o.lanes || Math.max(2, nL - 1)); i++) {
        const u = cu0 + 1.0 + ckD / 2 + i * (ckD + 1.0 + 0.9);
        if (u + ckD / 2 + 0.9 > W - 2.5) break;
        L.put(ck, X(u), 2.6 + ckL / 2, -Math.PI / 2, 0, { role: 'checkstand' });
        if (i === 0) out.targets.push({ what: 'a checkstand', p: [X(u - ckD / 2 - 0.5), 2.6 + ckL / 2], r: 0.4 });
      }
    };
    // (the wall shelving both kinds share, and its runs)
    const shelf = (goods, h = 2.1) => L.roll('shelving', null, { kind: ['wall'], module: ['120'], frame: ['white', 'gray'], back: ['solid', 'pegboard'], strip: ['white'], topper: ['none'], goods: [goods] }, { bays: 4.5, height: h });
    // (a run of wall shelving from a to b: along the partition (facing the front), or down a side
    // wall (u 0 the door's, W the far one; facing in))
    const runP = (spec0, ua, ub, role) => { for (let u = ua; ub - u >= 2.5;) { const sh = Object.assign({}, spec0, { bays: Math.min(4, Math.floor((ub - u) / 1.22)) + 0.5 }), f = L.fp(sh), wd = f.mx[0] - f.mn[0]; if (wd > ub - u) break; L.put(sh, X(u + wd / 2), Ds - 0.05 - f.mx[1], 0, 0, { role }); u += wd + 0.02; } };
    const runS = (spec0, far, ya, yb, role) => { for (let y = ya; yb - y >= 2.5;) { const sh = Object.assign({}, spec0, { bays: Math.min(4, Math.floor((yb - y) / 1.22)) + 0.5 }), f = L.fp(sh), wd = f.mx[0] - f.mn[0]; if (wd > yb - y) break; L.put(sh, X(far ? W - 0.05 - f.mx[1] : 0.05 + f.mx[1]), y + wd / 2, far ? -inward : inward, 0, { role }); y += wd + 0.02; } };
    // ---- a discount store's floor (BIGBOX_PLAN.md, research/bigbox-interiors.md 3): a racetrack
    // (a 3.2 m loop aisle) round the middle's gondolas of general merchandise; outside it on the
    // door's side the apparel racks at the front and the furniture corner behind them (sofas set
    // against the wall with a coffee table and a lamp, made beds facing the racetrack: the homes'
    // own furniture as stock); health and beauty on the far wall, the freezers behind it; the dry
    // grocery and the drink coolers along the back partition
    const discountFloor = () => {
      frontEnd();
      const RT = 3.2, yC0 = 10.4;
      const wl0 = shelf('housewares'), wlD = L.fp(wl0).mx[1] - L.fp(wl0).mn[1];
      const rc0 = L.roll('cooler', 'grocery', { kind: ['reach-in'], goods: ['drinks'] }, { units: 6.5 }), rcf = L.fp(rc0), rcPer = (rcf.mx[0] - rcf.mn[0]) / 6, rcD = rcf.mx[1] - rcf.mn[1];
      const pD = Math.max(wlD, rcD), yB1 = +(Ds - 0.05 - pD - RT).toFixed(3);
      if (yB1 - yC0 < 10) return { misfit: true };
      // the back partition: the dry grocery on the door's half, the drink coolers on the far half
      runP(shelf(['snacks', 'cereal', 'canned'][Math.floor(R() * 3)]), 1.2, W / 2 - 1.6, 'grocery shelves');
      for (let u = W / 2 + 1.6, ub = rU0 - 1.0; ub - u >= 2 * rcPer;) {
        let n = Math.min(6, Math.floor((ub - u) / rcPer)), co, f, wd;
        for (;;) { co = Object.assign({}, rc0, { units: n + 0.5 }); f = L.fp(co); wd = f.mx[0] - f.mn[0]; if (wd <= ub - u || n <= 2) break; n--; }
        if (wd > ub - u) break;
        L.put(co, X(u + wd / 2), Ds - 0.05 - f.mx[1], 0, 0, { role: 'drink cooler' });
        u += wd + 0.02;
      }
      out.targets.push({ what: 'the drink coolers', p: [X(W / 2 + 3), yB1 + RT / 2], r: 0.4 });
      // the far wall: health and beauty at the front, the freezers behind
      const yH1 = +(yC0 + (yB1 - yC0) * 0.5).toFixed(3);
      runS(shelf('sundries'), true, yC0 - 0.6, yH1, 'health and beauty');
      const fz0 = L.roll('cooler', 'grocery', { kind: ['reach-in'], goods: ['frozen'] }, { units: 6.5 }), ff = L.fp(fz0), fPer = (ff.mx[0] - ff.mn[0]) / 6;
      for (let y = yH1 + 0.4; yB1 + RT - 0.6 - y >= 2 * fPer;) {
        const n = Math.min(6, Math.floor((yB1 + RT - 0.6 - y) / fPer)), co = Object.assign({}, fz0, { units: n - 0.5 }), f = L.fp(co), wd = f.mx[0] - f.mn[0];
        L.put(co, X(W - 0.05 - f.mx[1]), y + wd / 2, -inward, 0, { role: 'freezer' });
        y += wd + 0.02;
      }
      out.targets.push({ what: 'the health and beauty wall', p: [X(W - 0.05 - wlD - 1.0), (yC0 + yH1) / 2], r: 0.4 });
      // the door's side, outside the racetrack (ZA wide): apparel at the front, furniture behind
      const ZA = +Math.max(9.5, Math.min(14, 0.26 * W)).toFixed(3), yM = +(yC0 + Math.min(10, (yB1 - yC0) * 0.45)).toFixed(3);
      const aw0 = L.roll('apparel', null, { kind: ['wall'], goods: ['clothes'], finish: ['chrome', 'black'] }), awf = L.fp(aw0), awW = awf.mx[0] - awf.mn[0], awD = awf.mx[1] - awf.mn[1];
      for (let y = yC0 - 0.6; y + awW <= yM - 0.4; y += awW + 0.02) L.put(aw0, X(0.05 + awf.mx[1]), y + awW / 2, inward, 0, { role: 'apparel wall' });
      const rnd = L.roll('apparel', null, { kind: ['round'], goods: ['clothes'], finish: ['chrome'] }), fw = L.roll('apparel', null, { kind: ['fourway'], goods: ['clothes'], finish: ['chrome', 'black'] });
      const rS = Math.max(L.fp(rnd).mx[0] - L.fp(rnd).mn[0], L.fp(fw).mx[0] - L.fp(fw).mn[0], L.fp(fw).mx[1] - L.fp(fw).mn[1]), rP = rS + 0.85;
      let nR = 0;
      for (let y = yC0 + rS / 2, j = 0; y + rS / 2 <= yM - 0.9; y += rP, j++) for (let u = 0.05 + awD + 1.2 + rS / 2, i = 0; u + rS / 2 <= ZA - 0.5; u += rP, i++) {
        const sp = (i + j) % 2 ? fw : rnd;
        L.put(Object.assign({}, sp, { seed: (sp.seed | 0) + i * 31 + j * 17 }), X(u), y, 0, 0, { role: 'clothes rack' });
        nR++;
      }
      if (nR) out.targets.push({ what: 'the apparel', p: [X(0.05 + awD + 0.6), (yC0 + yM) / 2], r: 0.4 });
      // the furniture: sofa sets against the door's wall, beds in a row facing the racetrack
      const sofa = L.roll('lounge', 'lounge', { kind: ['sofa'], cover: ['fabric', 'leather'] }), sf = L.fp(sofa), sW = sf.mx[0] - sf.mn[0], sD = sf.mx[1] - sf.mn[1];
      const ct = L.roll('table', null, { shape: ['rectangle'], height: ['coffee'] }), ctf = L.fp(ct), ctD = ctf.mx[1] - ctf.mn[1];
      const lamp = L.roll('homegoods', 'home', { kind: ['floorlamp'] }), lf = L.fp(lamp), lW = lf.mx[0] - lf.mn[0];
      const yF0 = yM + 1.0, yF1 = yB1 - 0.3, cell = sW + lW + 1.4;
      let nF = 0;
      for (let y = yF0; y + sW + lW + 0.1 <= yF1; y += cell) {
        const yc = y + sW / 2;
        L.put(Object.assign({}, sofa, { seed: (sofa.seed | 0) + nF * 13 }), X(0.05 + sf.mx[1]), yc, inward, 0, { role: 'sofa', group: 'furniture' + nF });
        L.put(ct, X(0.05 + sD + 0.45 + ctD / 2), yc, inward, 0, { role: 'coffee table', group: 'furniture' + nF });
        L.put(lamp, X(0.05 + lf.mx[1] + 0.05), y + sW + 0.1 + lW / 2, inward, 0, { role: 'floor lamp', group: 'furniture' + nF });
        nF++;
      }
      const bed = L.roll('bed', 'home', { kind: ['bed'], size: ['queen'] }), bf = L.fp(bed), bW = bf.mx[0] - bf.mn[0], bL = bf.mx[1] - bf.mn[1];
      const ns = L.roll('homegoods', 'home', { kind: ['endtable'] }), nf = L.fp(ns), nW = nf.mx[0] - nf.mn[0];
      const bu = 0.05 + sD + 0.45 + ctD + 1.5, bCell = bW + 2 * nW + 1.2;
      if (bu + bL <= ZA - 0.6) for (let y = yF0, k = 0; y + bW + 2 * nW + 0.1 <= yF1; y += bCell, k++) {
        const yc = y + nW + 0.05 + bW / 2;
        L.put(Object.assign({}, bed, { seed: (bed.seed | 0) + k * 7 }), X(bu + bf.mx[1]), yc, inward, 0, { role: 'bed', group: 'bed' + k });
        for (const s of [-1, 1]) L.put(ns, X(bu + nf.mx[1]), yc + s * (bW / 2 + 0.03 + nW / 2), inward, 0, { role: 'nightstand', group: 'bed' + k });
      }
      if (nF) out.targets.push({ what: 'the furniture', p: [X(0.05 + sD + 0.45 + ctD + 0.7), yF0 + sW / 2], r: 0.4 });
      // the middle, inside the racetrack: island gondolas running back, end caps on the loop
      const gi0 = L.roll('shelving', null, { kind: ['island'], module: ['120'], frame: ['white', 'gray'], back: ['solid', 'pegboard'], strip: ['white'], topper: ['none'], goods: ['packaged'] }, { bays: 4.5, height: 1.8 }), gf = L.fp(gi0), gD = gf.mx[1] - gf.mn[1], gL = gf.mx[0] - gf.mn[0];
      const ec0 = L.roll('shelving', null, { kind: ['endcap'], module: ['120'], frame: ['white', 'gray'], back: ['solid', 'pegboard'], strip: ['white'], goods: ['toys'] }, { height: 1.8 }), ef = L.fp(ec0), eD = ef.mx[1] - ef.mn[1];
      const gu0 = ZA + RT, gu1 = W - 0.05 - wlD - RT, gy0 = yC0 + eD + 0.1, gy1 = yB1 - eD - 0.1;
      const CATS = ['toys', 'housewares', 'linens', 'sundries', 'snacks', 'drinks', 'paper', 'cleaning', 'pet', 'packaged'];
      out.aisles = [];
      let nA = 0;
      for (let u = gu0, ri = 0; u + gD <= gu1; u += gD + 1.98, ri++) {
        const nP = Math.max(1, Math.floor((gy1 - gy0) / (gL + 0.01))), run = nP * (gL + 0.01), y0 = gy0 + (gy1 - gy0 - run) / 2;
        const ga = CATS[(ri + 1) % CATS.length], gb = CATS[ri % CATS.length];
        out.aisles.push(gb);
        const g = Object.assign({}, gi0, { goods: ga, goodsB: gb });
        for (let k = 0; k < nP; k++) L.put(g, X(u + gD / 2), y0 + k * (gL + 0.01) + gL / 2, inward, 0, { role: 'gondola', aisle: ri });
        const e = Object.assign({}, ec0, { goods: ga });
        L.put(e, X(u + gD / 2), y0 - eD / 2 - 0.01, Math.PI, 0, { role: 'end cap' });
        L.put(e, X(u + gD / 2), y0 + run + eD / 2 + 0.01, 0, 0, { role: 'end cap' });
        if (nA++ === 0) out.targets.push({ what: 'an aisle', p: [X(u + gD + 0.99), (gy0 + gy1) / 2], r: 0.4 });
      }
      return out;
    };
    // (the paint: light walls, a department color round the perimeter up to 4.2 m over the cases,
    // white above it to the deck)
    out.wall = [0xf2f2ee, 0xeceeec, 0xf0ece4][Math.floor(R() * 3)];
    out.accent = { mode: 'wall', walls: ['back', 'left', 'right'], z1: 4.2, color: [0x9cc4a6, 0x7ab4c4, 0xd89a6c, 0x8eaad0, 0xd4bc7c][Math.floor(R() * 5)] };
    // ---- an electronics and appliance store's floor (BIGBOX_PLAN.md; research/bigbox-interiors.md:
    // a wall of TVs, the appliances brought forward; the rest UNSOURCED): the TV wall along the back
    // partition (two rows of sets playing the demo over low media consoles: the homes' own); the
    // appliances on the door's side (refrigerators along the wall, an island of ranges and
    // dishwashers facing them, washers and dryers on its far face toward the racetrack); in the
    // middle the laptop and phone tables by the front, an island of locked video game cases, the
    // accessory gondolas behind; accessories down the far wall; staffed registers, no self-checkout
    const electronicsFloor = () => {
      frontEnd({ self: false, lanes: 3 });
      const RT = 3.0, yC0 = 10.0;
      const wl0 = shelf('electronics'), wlD = L.fp(wl0).mx[1] - L.fp(wl0).mn[1];
      const con = L.roll('homegoods', 'home', { kind: ['media'] }), cf = L.fp(con), cW = cf.mx[0] - cf.mn[0], cD = cf.mx[1] - cf.mn[1], cH = cf.mx[2];
      const pD = Math.max(wlD, cD + 0.05), yB1 = +(Ds - 0.05 - pD - RT).toFixed(3);
      if (yB1 - yC0 < 10) return { misfit: true };
      // the TV wall
      let nTV = 0;
      for (const [ua, ub] of [[1.2, W / 2 - 1.6], [W / 2 + 1.6, rU0 - 1.0]]) {
        for (let u = ua; u + cW <= ub; u += cW + 0.4) L.put(con, X(u + cW / 2), Ds - 0.05 - cf.mx[1], 0, 0, { role: 'media console' });
        for (const [sizes, z0] of [[[55, 65, 75], cH + 0.3], [[65, 75, 85], cH + 0.3 + 1.25]]) {
          for (let u = ua; ;) {
            const tv = L.roll('screen', 'store', { mount: ['wall'], content: ['demo'] }, { size: sizes[Math.floor(R() * sizes.length)] }), f = L.fp(tv), w = f.mx[0] - f.mn[0];
            if (u + w > ub) break;
            L.put(tv, X(u + w / 2), Ds - f.mx[1], 0, z0, { role: 'tv' });
            u += w + 0.3; nTV++;
          }
        }
      }
      if (nTV) out.targets.push({ what: 'the TV wall', p: [X(W / 4), yB1 + RT / 2], r: 0.4 });
      // the appliances: refrigerators down the door's wall
      const yA0 = yC0 - 0.6, yA1 = yB1 + RT - 0.8;
      const frig = L.roll('homekitchen', null, { kind: ['fridge'] }), frf = L.fp(frig), fW = frf.mx[0] - frf.mn[0], fD = frf.mx[1] - frf.mn[1];
      let k = 0;
      for (let y = yA0; y + fW <= yA1; y += fW + 0.12, k++) L.put(Object.assign({}, frig, { seed: (frig.seed | 0) + k * 11 }), X(0.05 + frf.mx[1]), y + fW / 2, inward, 0, { role: 'refrigerator' });
      // (the island: ranges and dishwashers facing the refrigerators, washers and dryers back to
      // back with them facing the racetrack; a gap through it every 6 m)
      const rng = L.roll('homekitchen', null, { kind: ['range'] }), dw = L.roll('homekitchen', null, { kind: ['dishwasher'] });
      const wa = L.roll('laundry', 'home', { kind: ['front'] }), dr = L.roll('laundry', null, { kind: ['dryer'], coin: ['no'], shelf: ['no'] }), tw = L.roll('laundry', 'home', { kind: ['top'] });
      const dA = Math.max(L.fp(rng).mx[1] - L.fp(rng).mn[1], L.fp(dw).mx[1] - L.fp(dw).mn[1]), dB = Math.max(...[wa, dr, tw].map((q) => L.fp(q).mx[1] - L.fp(q).mn[1]));
      const uI = 0.05 + fD + 1.8, uM = uI + dA + 0.05;
      const side = (seq, uFace, a, back) => {
        let i = 0;
        for (let y = yA0 + 0.6, run = 0; ; i++) {
          const sp = seq[i % seq.length], f = L.fp(sp), w = f.mx[0] - f.mn[0];
          if (run + w > 6) { y += 1.4; run = 0; }
          if (y + w > yA1 - 0.6) break;
          L.put(Object.assign({}, sp, { seed: (sp.seed | 0) + i * 5 }), X(back ? uFace - f.mx[1] : uFace + f.mx[1]), y + w / 2, a, 0, { role: 'appliance' });
          y += w + 0.05; run += w + 0.05;
        }
      };
      side([rng, rng, dw], uM - 0.05, -inward, true);
      side([wa, dr, tw, wa, dr], uM, inward, false);
      const ZA = uM + dB + 0.1;
      out.targets.push({ what: 'the appliances', p: [X(0.05 + fD + 0.9), (yA0 + yA1) / 2], r: 0.4 });
      // the far wall: accessories
      runS(wl0, true, yC0 - 0.6, yB1 + RT - 0.6, 'accessory wall');
      // the middle: the demo tables, the game cases, the gondolas
      const cu0 = ZA + RT, cu1 = W - 0.05 - wlD - RT;
      const tb = (demo) => L.roll('apparel', null, { kind: ['table'], goods: ['gifts'], demo: [demo], finish: ['black', 'wood'] }, { w: 1.8, d: 0.9 });
      const tL = tb('laptops'), tP = tb('phones'), tf = L.fp(tL), tW = tf.mx[0] - tf.mn[0], tD = tf.mx[1] - tf.mn[1];
      let yT = yC0 + 0.3, nT = 0;
      for (let j = 0; j < 2; j++, yT += tD + 1.5) for (let u = cu0 + 0.3, i = 0; u + tW <= cu1; u += tW + 1.4, i++) { L.put((i + j) % 3 === 2 ? tP : tL, X(u + tW / 2), yT + tD / 2, 0, 0, { role: 'demo table' }); nT++; }
      if (nT) out.targets.push({ what: 'the laptops', p: [X(cu0 + 0.3 + tW / 2), yC0 - 0.3], r: 0.4 });
      const gc = L.roll('display', 'games', { kind: ['wall'], goods: ['games'] }, { w: 1.8 }), gcf = L.fp(gc), gW = gcf.mx[0] - gcf.mn[0], gD2 = gcf.mx[1] - gcf.mn[1];
      const yG = yT + 0.3;
      let nG = 0;
      for (let u = cu0 + 0.5, i = 0; u + gW <= cu1 - 0.5; u += gW + 0.01, i++) {
        if (i && i % 3 === 0) u += 1.2;
        if (u + gW > cu1 - 0.5) break;
        L.put(gc, X(u + gW / 2), yG + gD2 / 2, 0, 0, { role: 'game case' });
        L.put(gc, X(u + gW / 2), yG + gD2 * 1.5 + 0.01, Math.PI, 0, { role: 'game case' });
        nG++;
      }
      if (nG) out.targets.push({ what: 'the video games', p: [X(cu0 + 0.5 + gW / 2), yG - 0.6], r: 0.4 });
      const gi0 = L.roll('shelving', null, { kind: ['island'], module: ['120'], frame: ['white', 'gray', 'black'], back: ['solid', 'pegboard'], strip: ['white'], topper: ['none'], goods: ['electronics'] }, { bays: 4.5, height: 1.6 }), gf = L.fp(gi0), gD = gf.mx[1] - gf.mn[1], gL = gf.mx[0] - gf.mn[0];
      const ec0 = L.roll('shelving', null, { kind: ['endcap'], module: ['120'], frame: ['white', 'gray', 'black'], back: ['solid', 'pegboard'], strip: ['white'], goods: ['electronics'] }, { height: 1.6 }), ef = L.fp(ec0), eD = ef.mx[1] - ef.mn[1];
      const gy0 = yG + 2 * gD2 + 1.8 + eD, gy1 = yB1 - eD - 0.1, CATS = ['electronics', 'housewares', 'electronics', 'toys'];
      if (gy1 - gy0 >= gL) {
        out.aisles = [];
        let nA = 0;
        for (let u = cu0, ri = 0; u + gD <= cu1; u += gD + 1.98, ri++) {
          const nP = Math.max(1, Math.floor((gy1 - gy0) / (gL + 0.01))), run = nP * (gL + 0.01), y0 = gy0 + (gy1 - gy0 - run) / 2;
          const ga = CATS[(ri + 1) % CATS.length], gb = CATS[ri % CATS.length];
          out.aisles.push(gb);
          const g = Object.assign({}, gi0, { goods: ga, goodsB: gb });
          for (let q = 0; q < nP; q++) L.put(g, X(u + gD / 2), y0 + q * (gL + 0.01) + gL / 2, inward, 0, { role: 'gondola', aisle: ri });
          L.put(Object.assign({}, ec0, { goods: ga }), X(u + gD / 2), y0 - eD / 2 - 0.01, Math.PI, 0, { role: 'end cap' });
          L.put(Object.assign({}, ec0, { goods: ga }), X(u + gD / 2), y0 + run + eD / 2 + 0.01, 0, 0, { role: 'end cap' });
          if (nA++ === 0) out.targets.push({ what: 'an aisle', p: [X(u + gD + 0.99), (gy0 + gy1) / 2], r: 0.4 });
        }
      }
      return out;
    };
    // ---- a home center's floor (research/bigbox-interiors.md 4; the department order UNSOURCED):
    // pallet racks the signature (orange or blue, shoppable goods low, wrapped overstock above, to
    // 6.1 m and clear of the lights), double rows running back with 3.2 m aisles; bagged goods
    // (soil, concrete) racked along the back partition, lumber down the far wall, the appliances
    // (the homes' refrigerators, washers and dryers) along the door's wall, a band of hardware
    // gondolas across the front. (The fenced garden center belongs outside: not drawn yet.)
    const homeFloor = () => {
      frontEnd({ lanes: 4 });
      const RT = 3.2, yC0 = 10.0, rkH = +Math.min(6.1, H - 1.3).toFixed(2), fin = R() < 0.6 ? 'orange' : 'blue';
      const rack = (goods, w = 2.74) => L.roll('rack', 'bigbox', { kind: ['pallet'], goods: [goods], finish: [fin] }, { w, d: 1.07, h: rkH });
      let nRk = 0;
      const bay = (sp, x, y, a, role) => L.put(Object.assign({}, sp, { colors: Object.assign({}, sp.colors, { stock: ((sp.colors.stock | 0) + ++nRk * 7919) >>> 0 }) }), x, y, a, 0, { role });
      const rS = rack('sacks'), rf = L.fp(rS), rW = rf.mx[0] - rf.mn[0], rD = rf.mx[1] - rf.mn[1];
      const yB1 = +(Ds - 0.05 - rD - RT).toFixed(3);
      if (yB1 - yC0 < 12) return { misfit: true };
      // the back partition: bagged goods, clear of the double doors and the restrooms
      for (const [ua, ub] of [[1.2, W / 2 - 1.6], [W / 2 + 1.6, rU0 - 1.0]]) for (let u = ua; u + rW <= ub; u += rW + 0.02) bay(rS, X(u + rW / 2), Ds - 0.05 - rf.mx[1], 0, 'pallet rack');
      out.targets.push({ what: 'the back racks', p: [X(W / 4), yB1 + RT / 2], r: 0.4 });
      // the far wall: lumber (the back corner left clear for the restrooms' doors)
      const rL = rack('lumber', 3.66), lf2 = L.fp(rL), lW = lf2.mx[0] - lf2.mn[0], lD = lf2.mx[1] - lf2.mn[1];
      for (let y = yC0 - 0.6; y + lW <= yB1; y += lW + 0.02) bay(rL, X(W - 0.05 - lf2.mx[1]), y + lW / 2, -inward, 'lumber rack');
      out.targets.push({ what: 'the lumber', p: [X(W - 0.05 - lD - 1.0), (yC0 + yB1) / 2], r: 0.4 });
      // the door's wall: the appliances
      const frig = L.roll('homekitchen', null, { kind: ['fridge'] }), wa = L.roll('laundry', 'home', { kind: ['front'] }), dr = L.roll('laundry', null, { kind: ['dryer'], coin: ['no'], shelf: ['no'] });
      const fD = Math.max(...[frig, wa, dr].map((q) => L.fp(q).mx[1] - L.fp(q).mn[1]));
      for (let y = yC0 - 0.6, i = 0, seq = [frig, frig, wa, dr]; ; i++) {
        const sp = seq[i % seq.length], f = L.fp(sp), w = f.mx[0] - f.mn[0];
        if (y + w > yB1 + RT - 0.6) break;
        L.put(Object.assign({}, sp, { seed: (sp.seed | 0) + i * 5 }), X(0.05 + f.mx[1]), y + w / 2, inward, 0, { role: 'appliance' });
        y += w + 0.08;
      }
      out.targets.push({ what: 'the appliances', p: [X(0.05 + fD + 0.9), (yC0 + yB1) / 2], r: 0.4 });
      // the middle: hardware gondolas across the front, then the rack rows
      const cu0 = 0.05 + fD + RT, cu1 = W - 0.05 - lD - RT;
      const gi0 = L.roll('shelving', null, { kind: ['island'], module: ['120'], frame: ['gray', 'white'], back: ['pegboard'], strip: ['white'], topper: ['none'], goods: ['hardware'] }, { bays: 4.5, height: 2.1 }), gf = L.fp(gi0), gD = gf.mx[1] - gf.mn[1], gL = gf.mx[0] - gf.mn[0];
      const ec0 = L.roll('shelving', null, { kind: ['endcap'], module: ['120'], frame: ['gray', 'white'], back: ['pegboard'], strip: ['white'], goods: ['hardware'] }, { height: 2.1 }), ef = L.fp(ec0), eD = ef.mx[1] - ef.mn[1];
      const hy0 = yC0 + eD + 0.1, nP = 1, hy1 = hy0 + nP * (gL + 0.01);
      let nA = 0;
      for (let u = cu0; u + gD <= cu1; u += gD + 1.98) {
        const g = Object.assign({}, gi0, { goods: nA % 3 === 2 ? 'electronics' : 'hardware', goodsB: 'hardware' });
        for (let k = 0; k < nP; k++) L.put(g, X(u + gD / 2), hy0 + k * (gL + 0.01) + gL / 2, inward, 0, { role: 'gondola', aisle: nA });
        L.put(ec0, X(u + gD / 2), hy0 - eD / 2 - 0.01, Math.PI, 0, { role: 'end cap' });
        L.put(ec0, X(u + gD / 2), hy1 + eD / 2 + 0.01, 0, 0, { role: 'end cap' });
        if (nA++ === 0) out.targets.push({ what: 'the hardware', p: [X(u + gD + 0.99), (hy0 + hy1) / 2], r: 0.4 });
      }
      // (the rack rows: back to back, a 0.15 m flue, running back from the cross aisle to the back
      // aisle; each row its own goods)
      const ry0 = hy1 + eD + 0.1 + RT, nB = Math.floor((yB1 - ry0) / (rW + 0.02));
      if (nB >= 1) {
        const GOODS = ['boxes', 'mixed', 'cans', 'crates', 'boxes', 'sacks'], dbl = 2 * rD + 0.15;
        const specs = {};
        for (let u = cu0, ri = 0; u + dbl <= cu1; u += dbl + RT, ri++) {
          const gd = GOODS[ri % GOODS.length], sp = specs[gd] || (specs[gd] = rack(gd));
          for (let k = 0; k < nB; k++) {
            const y = ry0 + k * (rW + 0.02) + rW / 2;
            bay(sp, X(u + rD / 2), y, -inward, 'pallet rack');
            bay(sp, X(u + rD + 0.15 + rD / 2), y, inward, 'pallet rack');
          }
          if (ri === 0) out.targets.push({ what: 'a rack aisle', p: [X(u + dbl + RT / 2), (ry0 + yB1) / 2], r: 0.4 });
        }
      }
      return out;
    };
    // ---- a warehouse club's floor (research/bigbox-interiors.md 5; the department order
    // UNSOURCED): exposed concrete; "the steel", pallet racks to ~5 m in double rows with 3.7 m
    // aisles, shoppable pallets low and wrapped overstock above; the walk-in coolers' glass fronts
    // along the back partition; the big-ticket things by the way in (jewelry cases, laptop tables),
    // the coffin freezers behind them; low tables of folded apparel and books across the middle's
    // front; a rack row down the far wall
    const clubFloor = () => {
      frontEnd({});
      out.floor = L.roll('floor', 'konbini', { pattern: ['polished-concrete'] });
      const RT = 3.7, yC0 = 10.4, rkH = +Math.min(5.0, H - 1.3).toFixed(2), fin = R() < 0.7 ? 'orange' : 'blue';
      const rack = (goods) => L.roll('rack', 'bigbox', { kind: ['pallet'], goods: [goods], finish: [fin] }, { w: 2.74, d: 1.07, h: rkH });
      let nRk = 0;
      const bay = (sp, x, y, a, role) => L.put(Object.assign({}, sp, { colors: Object.assign({}, sp.colors, { stock: ((sp.colors.stock | 0) + ++nRk * 7919) >>> 0 }) }), x, y, a, 0, { role });
      const r0 = rack('boxes'), rf = L.fp(r0), rW = rf.mx[0] - rf.mn[0], rD = rf.mx[1] - rf.mn[1];
      const wk0 = L.roll('cooler', 'grocery', { kind: ['walkin-front'], goods: ['dairy'] }), wkf = L.fp(wk0), wkW = wkf.mx[0] - wkf.mn[0], wkD = wkf.mx[1] - wkf.mn[1];
      const yB1 = +(Ds - 0.05 - Math.max(wkD, rD) - RT).toFixed(3);
      if (yB1 - yC0 < 12) return { misfit: true };
      // the back partition: the walk-in coolers' fronts (dairy on the door's half, frozen beyond)
      let nW = 0;
      for (const [ua, ub, gd] of [[1.2, W / 2 - 1.6, 'dairy'], [W / 2 + 1.6, rU0 - 1.0, 'frozen']]) {
        const wk = gd === 'dairy' ? wk0 : Object.assign({}, wk0, { goods: 'frozen' });
        for (let u = ua; u + wkW <= ub; u += wkW + 0.02) { L.put(wk, X(u + wkW / 2), Ds - 0.05 - wkf.mx[1], 0, 0, { role: 'cooler front' }); nW++; }
      }
      if (nW) out.targets.push({ what: 'the coolers', p: [X(W / 4), yB1 + RT / 2], r: 0.4 });
      // the far wall: a rack row
      const rF = rack('mixed');
      for (let y = yC0 - 0.6; y + rW <= yB1; y += rW + 0.02) bay(rF, X(W - 0.05 - rf.mx[1]), y + rW / 2, -inward, 'pallet rack');
      // the door's side (ZA): the jewelry cases and the laptop tables by the way in, the coffin
      // freezers behind
      const ZA = +Math.max(9, Math.min(12, 0.22 * W)).toFixed(3);
      const jw = L.roll('display', 'jeweler', { kind: ['jewelry'], goods: ['jewelry'], base: ['black', 'white'] }, { w: 1.5 }), jf = L.fp(jw), jW = jf.mx[0] - jf.mn[0], jD = jf.mx[1] - jf.mn[1];
      const tL = L.roll('apparel', null, { kind: ['table'], goods: ['gifts'], demo: ['laptops'], finish: ['black'] }, { w: 1.8, d: 0.9 }), tf = L.fp(tL), tW = tf.mx[0] - tf.mn[0], tD = tf.mx[1] - tf.mn[1];
      let nJ = 0;
      for (let u = 1.2; u + jW <= ZA - 0.6; u += jW + 0.02) { L.put(jw, X(u + jW / 2), yC0 + jD / 2, 0, 0, { role: 'jewelry case' }); nJ++; }
      if (nJ) out.targets.push({ what: 'the jewelry', p: [X(1.2 + jW / 2), yC0 - 0.6], r: 0.4 });
      const yL = yC0 + jD + 1.5;
      for (let u = 1.2; u + tW <= ZA - 0.6; u += tW + 1.2) L.put(tL, X(u + tW / 2), yL + tD / 2, 0, 0, { role: 'demo table' });
      const ch = L.roll('cooler', 'grocery', { kind: ['chest'], goods: ['frozen'] }), cf = L.fp(ch), cW = cf.mx[0] - cf.mn[0], cD = cf.mx[1] - cf.mn[1];
      let nC = 0;
      for (let u = 1.2; u + 2 * cD <= ZA - 0.6; u += 2 * cD + 1.8) for (let y = yL + tD + 1.8; y + cW <= yB1 - 0.3; y += cW + 0.01) {
        L.put(ch, X(u + cD / 2), y + cW / 2, -inward, 0, { role: 'coffin freezer' });
        L.put(ch, X(u + cD + cD / 2), y + cW / 2, inward, 0, { role: 'coffin freezer' });
        nC++;
      }
      if (nC) out.targets.push({ what: 'the freezers', p: [X(1.2 + 2 * cD + 0.9), yL + tD + 1.8 + cW], r: 0.4 });
      // the middle: low tables (folded apparel, books) across the front, the rack rows behind
      const cu0 = ZA + RT, cu1 = W - 0.05 - rD - RT;
      const tA = L.roll('apparel', null, { kind: ['table'], goods: ['folded'], demo: ['none'], finish: ['wood', 'black'] }, { w: 1.8, d: 1.0, h: 0.76 }), tB = L.roll('shoptable', null, { look: ['farm'], goods: ['housewares', 'playthings', 'towels', 'seasonal'] }, { w: 1.8, d: 1.0, h: 0.76 });
      const af = L.fp(tA), aW = af.mx[0] - af.mn[0], aD = af.mx[1] - af.mn[1];
      let yT = yC0 + 0.3;
      for (let j = 0; j < 2; j++, yT += aD + 1.2) for (let u = cu0 + 0.3, i = 0; u + aW <= cu1; u += aW + 1.2, i++) L.put((i + j) % 2 ? tB : tA, X(u + aW / 2), yT + aD / 2, 0, 0, { role: 'pallet table' });
      out.targets.push({ what: 'the tables', p: [X(cu0 + 0.3 + aW / 2), yC0 - 0.3], r: 0.4 });
      const ry0 = yT + 0.3 + RT - 1.2, nB = Math.floor((yB1 - ry0) / (rW + 0.02));
      if (nB >= 1) {
        const GOODS = ['boxes', 'mixed', 'cans', 'crates', 'boxes', 'sacks'], dbl = 2 * rD + 0.15, specs = {};
        for (let u = cu0, ri = 0; u + dbl <= cu1; u += dbl + RT, ri++) {
          const gd = GOODS[ri % GOODS.length], sp = specs[gd] || (specs[gd] = rack(gd));
          for (let k = 0; k < nB; k++) {
            const y = ry0 + k * (rW + 0.02) + rW / 2;
            bay(sp, X(u + rD / 2), y, -inward, 'pallet rack');
            bay(sp, X(u + rD + 0.15 + rD / 2), y, inward, 'pallet rack');
          }
          if (ri === 0) out.targets.push({ what: 'a rack aisle', p: [X(u + dbl + RT / 2), (ry0 + yB1) / 2], r: 0.4 });
        }
      }
      return out;
    };
    if (room.venue === 'club') return clubFloor();
    if (room.venue === 'homecenter') return homeFloor();
    if (room.venue === 'discount') return discountFloor();
    if (room.venue === 'electronics') return electronicsFloor();
    // ---- the sales floor -------------------------------------------------------------------------
    // the partition: open multideck cases (dairy, meat) in runs of up to six, clear of the double
    // doors and the restrooms' doors
    const md0 = L.roll('cooler', 'grocery', { kind: ['multideck'], goods: ['dairy'] }, { units: 6.5 }), mf = L.fp(md0), perU = (mf.mx[0] - mf.mn[0]) / 6, mdD = mf.mx[1] - mf.mn[1];
    for (const [ua, ub] of [[1.2, W / 2 - 1.6], [W / 2 + 1.6, rU0 - 1.0]]) {
      let u = ua;
      while (ub - u >= 2 * perU) {
        // (a run of n rolls a little wider than n units: one fewer until it fits short of ub)
        let n = Math.min(6, Math.floor((ub - u) / perU)), co, f, wd;
        for (;;) { co = Object.assign({}, md0, { units: n + 0.5 }); f = L.fp(co); wd = f.mx[0] - f.mn[0]; if (wd <= ub - u || n <= 2) break; n--; }
        if (wd > ub - u) break;
        L.put(co, X(u + wd / 2), Ds - 0.05 - f.mx[1], 0, 0, { role: 'refrigerated case' });
        u += wd + 0.02;
      }
    }
    out.targets.push({ what: 'the back cases', p: [W / 4, Ds - 0.05 - mdD - 0.6], r: 0.4 });
    // the far side wall: glass-door freezers, from the front end's back to the back cases' corner
    const fz0 = L.roll('cooler', 'grocery', { kind: ['reach-in'], goods: ['frozen'] }, { units: 6.5 }), ff = L.fp(fz0), fPer = (ff.mx[0] - ff.mn[0]) / 6, fzD = ff.mx[1] - ff.mn[1];
    const yF0 = 9.5, yF1 = Ds - 0.05 - mdD - 1.8;
    if (yF1 - yF0 < 8) return { misfit: true };
    for (let y = yF0; yF1 - y >= 2 * fPer;) {
      const n = Math.min(6, Math.floor((yF1 - y) / fPer)), co = Object.assign({}, fz0, { units: n + 0.5 }), f = L.fp(co), wd = f.mx[0] - f.mn[0];
      L.put(co, X(W - 0.05 - f.mx[1]), y + wd / 2, -inward, 0, { role: 'freezer' });
      y += wd + 0.02;
    }
    out.targets.push({ what: 'the freezers', p: [X(W - 0.05 - fzD - 0.6), (yF0 + yF1) / 2], r: 0.4 });
    // the bakery: the back of the door's side wall (7 m): deck ovens, a worktable and the pan racks
    // of loaves on the wall, the pastry case 1.6 m before them, the bakers' way in at each end
    const yK1 = yF1, yK0 = Math.max(yF0 + 8, yK1 - 7.2);
    let bakeryU = 0;
    if (yK1 - yK0 >= 5) {
      const ZB = [xr(0, 4.6)[0], yK0, xr(0, 4.6)[1], yK1], wall = sd > 0 ? 'w' : 'e';
      runAlong(L, ZB, wall, 0.2, yK1 - yK0 - 0.2, [L.roll('equipment', 'pizzeria', { kind: ['deck-oven'] }), L.roll('equipment', 'pizzeria', { kind: ['deck-oven'] }), L.roll('kitchen', 'diner', { kind: ['worktable'] }, { w: 1.8, d: 0.76 }), L.roll('kitchen', 'bakery', { kind: ['panrack'] }), L.roll('kitchen', 'bakery', { kind: ['panrack'] }), L.roll('kitchen', 'bakery', { kind: ['panrack'] })], [], { space: 0.08 });
      const cLen = Math.min(3.6, (yK1 - yK0 - 2.4) / 2), ct = L.roll('counter', 'bakery', { shape: ['straight'], front: ['case'], goods: ['pastry'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: cLen }), cf = L.fp(ct), cDeep = cf.mx[1] - cf.mn[1];
      const cu = 0.05 + 0.9 + 1.6 + cf.mx[1];
      for (let k = 0; k < 2; k++) L.put(ct, X(cu), yK0 + 1.2 + cLen / 2 + k * (cLen + 0.005), -inward, 0, { role: 'bakery case', group: 'bakery' });
      out.staff = [[xr(0, cu + 0.05)[0], yK0, xr(0, cu + 0.05)[1], yK1]];
      out.targets.push({ what: 'the bakery case', p: [X(cu + cDeep / 2 + 0.5), yK0 + 1.2 + cLen], r: 0.4 });
      bakeryU = cu + cDeep;
    }
    // the door's side wall before the bakery: bread shelving
    const sh0 = L.roll('shelving', 'grocery', { kind: ['wall'], goods: ['bread'], module: ['120'] }, { bays: 4.5 }), sf = L.fp(sh0), shD = sf.mx[1] - sf.mn[1];
    for (let y = yF0, yE = bakeryU ? yK0 - 1.2 : yF1; yE - y >= 2.5;) {
      const sh = Object.assign({}, sh0, { bays: Math.min(4, Math.floor((yE - y) / 1.22)) + 0.5 }), f = L.fp(sh), wd = f.mx[0] - f.mn[0];
      L.put(sh, X(0.05 + f.mx[1]), y + wd / 2, inward, 0, { role: 'bread shelves' });
      y += wd + 0.02;
    }
    // produce: stands in rows by the way in, 1.8 m between them (fruit heaped in their crates)
    const pr0 = L.roll('market', 'grocer', { kind: ['produce'] }, { w: 2.4, d: 1.0 }), pf = L.fp(pr0), pW = pf.mx[0] - pf.mn[0], pD = pf.mx[1] - pf.mn[1];
    const pu0 = 0.05 + shD + 2.2, pu1 = Math.min(W * 0.32, pu0 + 3 * (pW + 1.8)), pyE = Math.min(yF1, yF0 + 12, bakeryU ? yK0 - 1.8 : Infinity);
    let prodEnd = pu0;
    for (let y = yF0 + 0.5; y + pD <= pyE; y += pD + 1.8) for (let u = pu0; u + pW <= pu1; u += pW + 1.8) {
      L.put(Object.assign({}, pr0, { seed: (pr0.seed | 0) + Math.round(u * 7 + y * 13) }), X(u + pW / 2), y + pD / 2, 0, 0, { role: 'produce stand' });
      prodEnd = Math.max(prodEnd, u + pW);
    }
    out.targets.push({ what: 'the produce', p: [X(pu0 + pW / 2), yF0 - 0.2], r: 0.4 });
    frontEnd();
    // ---- the center: island gondolas in aisles running back, end caps at each end; each aisle one
    // category, both its sides (the dry grocery from the produce side, the household goods (paper,
    // cleaning, pet) together at the far end; an island's front faces the aisle past it)
    const gi0 = L.roll('shelving', null, { kind: ['island'], module: ['120'], frame: ['white', 'gray'], back: ['solid', 'pegboard'], strip: ['white'], topper: ['none'], goods: ['packaged'] }, { bays: 4.5, height: 2.0 }), gf = L.fp(gi0), gD = gf.mx[1] - gf.mn[1], gL = gf.mx[0] - gf.mn[0];
    const ec0 = L.roll('shelving', null, { kind: ['endcap'], module: ['120'], frame: ['white', 'gray'], back: ['solid', 'pegboard'], strip: ['white'], goods: ['snacks'] }, { height: 2.0 }), ef = L.fp(ec0), eD = ef.mx[1] - ef.mn[1];
    const gu0 = Math.max(prodEnd + 2.4, pu0 + 2.0, bakeryU ? bakeryU + 2.4 : 0), gu1 = W - 0.05 - fzD - 2.4, gy0 = yF0 + eD + 0.2, gy1 = yF1 - eD - 0.2;
    const nRuns = Math.max(0, Math.floor((gu1 - gu0 + 1.98) / (gD + 1.98))), nAis = nRuns + 1;
    const DRY = ['drinks', 'snacks', 'cereal', 'pasta', 'canned', 'baking', 'cans', 'packaged', 'sundries'], HOUSE = ['paper', 'cleaning', 'pet'];
    const cats = nAis >= 6 ? [...DRY.slice(0, nAis - 3), ...HOUSE] : DRY.slice(0, nAis);
    out.aisles = cats;
    let nA = 0;
    for (let u = gu0, ri = 0; u + gD <= gu1; u += gD + 1.98, ri++) {
      const nP = Math.max(1, Math.floor((gy1 - gy0) / (gL + 0.01))), run = nP * (gL + 0.01), y0 = gy0 + (gy1 - gy0 - run) / 2;
      const g = Object.assign({}, gi0, { goods: cats[ri + 1] || 'packaged', goodsB: cats[ri] || 'packaged' });
      for (let k = 0; k < nP; k++) L.put(g, X(u + gD / 2), y0 + k * (gL + 0.01) + gL / 2, inward, 0, { role: 'gondola', aisle: ri });
      const e = Object.assign({}, ec0, { goods: ['drinks', 'snacks', 'cereal', 'pasta', 'canned', 'paper', 'cleaning'].includes(cats[ri + 1]) ? cats[ri + 1] : 'snacks' });
      L.put(e, X(u + gD / 2), y0 - eD / 2 - 0.01, Math.PI, 0, { role: 'end cap' });
      L.put(e, X(u + gD / 2), y0 + run + eD / 2 + 0.01, 0, 0, { role: 'end cap' });
      if (nA++ === 0) out.targets.push({ what: 'an aisle', p: [X(u + gD + 0.99), (gy0 + gy1) / 2], r: 0.4 });
    }
    return out;
  };
  RECIPES.konbini = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [] };
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u), inward = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
    // the cooler wall along the back (doors toward the room)
    // (runs of up to six doors, side by side, one look, the back wall filled but for the staff door)
    const co0 = L.roll('cooler', 'konbini', { kind: ['reach-in'] }, { units: 6.5 }), c6 = L.fp(co0), perU = (c6.mx[0] - c6.mn[0]) / 6;
    let left = W - 1.3 - (room.hasBack ? 1.15 : 0), runs = [];
    while (left >= 2 * perU) { const n = Math.min(6, Math.floor(left / perU)); runs.push(n); left -= n * perU + 0.01; }
    let coolerFront = D;
    // (the run from 1.2 m off the staff door's wall; with no restroom hall beyond it, pushed to the
    // far corner instead, the odd remainder by the staff door: no dead pocket at the far end)
    const cTot = runs.reduce((a, n) => a + n * perU + 0.01, 0);
    let xr = sd > 0 ? (room.hasBack ? 1.2 : W - 0.03 - cTot) : room.hasBack ? W - 1.2 - cTot : 0.03;
    out.coolers = [xr, xr + runs.reduce((a, n) => a + n * perU + 0.01, 0)];
    for (const n of runs) {
      const co = Object.assign({}, co0, { units: n + 0.5 }), f = L.fp(co), wd = f.mx[0] - f.mn[0];
      const c = L.put(co, xr + wd / 2, D - 0.03 - f.mx[1], 0, 0, { role: 'coolers' });
      coolerFront = Math.min(coolerFront, c.rect[1]);
      out.targets.push({ what: 'the coolers', p: [xr + wd / 2, c.rect[1] - 0.4], r: 0.35 });
      xr += wd + 0.01;
    }
    // the counter: along the side wall by the door (the staff face the way in), from 0.9 m in, its
    // staff aisle and wall shelves (as long as the counter) behind it
    const jp = isJP(room), rStyle = jp ? 'konbini' : 'store';
    const ct = L.roll('counter', 'konbini', { shape: ['straight'], leftEnd: ['finished'], rightEnd: ['finished', 'hatch'] }, { length: Math.min(3.4, Math.max(1.8, (coolerFront - 2.4) * 0.6)) });
    const cf = L.fp(ct), cLen = cf.mx[0] - cf.mn[0], cDeep = cf.mx[1] - cf.mn[1];
    const back = L.roll('shelving', 'konbini', { kind: ['wall'] }, { bays: Math.min(4, Math.floor(cLen / 0.95)) + 0.5, depth: 0.4 });
    const bkf = L.fp(back), bkDeep = bkf.mx[1] - bkf.mn[1];
    const cy = 0.9 + cLen / 2, cx = X(0.05 + bkDeep + 0.95 + cf.mx[1]);
    const counter = L.put(ct, cx, cy, inward, 0, { role: 'counter' });
    out.staff = [[Math.min(X(0), X(0.05 + bkf.mx[1] - bkf.mn[1] + 0.95 + cDeep)), cy - cLen / 2 - 0.3, Math.max(X(0), X(0.05 + bkf.mx[1] - bkf.mn[1] + 0.95 + cDeep)), cy + cLen / 2 + 0.3]];
    L.put(back, X(0.05 + bkf.mx[1]), cy, inward, 0, { role: 'back shelves' });
    out.targets.push({ what: 'the counter', p: [X(0.05 + bkDeep + 0.95 + cDeep + 0.4), cy], r: 0.35 });
    out.targets.push({ what: 'the staff aisle', p: [X(0.05 + bkDeep + 0.45), cy], r: 0.3 });
    // on the counter: the register by the door end, the hot-snack case, the bun case
    let u = cy - cLen / 2 + 0.3;
    for (const kind of ['register', 'hot-snack', 'bun-case', 'espresso', 'register']) {
      const e = L.roll('equipment', kind === 'espresso' ? null : 'konbini', { kind: [kind] }), ef = L.fp(e), ew = ef.mx[0] - ef.mn[0];
      if (u + ew > cy + cLen / 2 - 0.1) break;
      L.put(e, X(0.05 + bkDeep + 0.95 + cf.mx[1] - 0.02 - (cf.mx[1] + cf.mn[1]) / 2), u + ew / 2, kind === 'register' ? inward + Math.PI : inward, counter.z1, { role: kind, on: counter });
      u += ew + 0.08;
    }
    const counterEdge = 0.05 + bkDeep + 0.95 + cDeep; // (from the counter's wall)
    // a candy rack against the counter's front at its far end, where the queue waits (impulse
    // goods at the register: INTERIORS_GUIDE.md 4, "Filling the sales floor")
    {
      const im = L.roll('merch', rStyle, { kind: ['impulse'] }, { bayW: 0.5, depth: 0.32, height: 1.3 }), imf = L.fp(im), iw = imf.mx[0] - imf.mn[0];
      if (cLen >= 2.0) L.put(im, X(counterEdge + 0.01 + imf.mx[1]), cy + cLen / 2 - 0.05 - iw / 2, inward, 0, { role: 'candy rack' });
    }
    // the open chilled case (bento, onigiri, sandwiches) on the far wall by the coolers, wall shelving
    // from the front glass zone up to it
    const sy0 = 1.4;
    let sy1 = coolerFront - 1.1, mdDeep = 0;
    const md = L.roll('cooler', 'konbini', { kind: ['multideck'], goods: ['prepared'] }, { units: 2.5 }), mdf = L.fp(md), mdLen = mdf.mx[0] - mdf.mn[0];
    if (sy1 - sy0 > mdLen + 1.0) {
      L.put(md, X(W - 0.05 - mdf.mx[1]), sy1 - mdLen / 2, -inward, 0, { role: 'chilled case' });
      out.targets.push({ what: 'the chilled case', p: [X(W - 0.05 - (mdf.mx[1] - mdf.mn[1]) - 0.45), sy1 - mdLen / 2], r: 0.35 });
      mdDeep = mdf.mx[1] - mdf.mn[1]; sy1 -= mdLen + 0.02;
    }
    const shelfEdge = (() => {
      let y = sy0, k = 0, deep = mdDeep;
      const sh0 = L.roll('shelving', 'konbini', { kind: ['wall'] }, { bays: 4.5 });
      while (y < sy1 - 0.9) {
        const sh = L.roll('shelving', 'konbini', { kind: ['wall'] }, { bays: Math.min(4, Math.floor((sy1 - y) / 0.95)) + 0.5 });
        Object.assign(sh, sh0, { bays: sh.bays });
        const f = L.fp(sh), len = f.mx[0] - f.mn[0];
        if (y + len > sy1) break;
        L.put(sh, X(W - 0.05 - f.mx[1]), y + len / 2, -inward, 0, { role: 'wall shelves' });
        out.targets.push({ what: 'the wall shelves', p: [X(W - 0.05 - (f.mx[1] - f.mn[1]) - 0.45), y + len / 2], r: 0.35 });
        deep = Math.max(deep, f.mx[1] - f.mn[1]); y += len + 0.02; k++;
      }
      return k || mdDeep ? 0.05 + deep : 0;
    })();
    // along the glass on the far side of the door, clear of the queue before the counter (its way
    // from the door): the copier in the far front corner, the ATM beside it, the service terminal
    // (tickets, bills), their backs to the glass; with room for one only, the ATM (every konbini has
    // one), half a metre off the side wall's shelves; the magazine rack between them and the door
    const cp = L.roll('kiosk', 'konbini', { kind: ['copier'] }), atm = L.roll('kiosk', 'konbini', { kind: ['atm-lobby'] });
    let farFrom = sd > 0 ? Math.max(door.x + door.w / 2 + 0.5, counterEdge + 1.2) : 0.05, farTo = sd > 0 ? W - 0.05 : Math.min(door.x - door.w / 2 - 0.5, W - counterEdge - 1.2);
    const wOf = (sp) => { const f = L.fp(sp); return f.mx[0] - f.mn[0]; };
    const both = farTo - farFrom >= wOf(cp) + wOf(atm) + 0.2;
    // (a narrow shop, the ATM on the glass leaving the magazines under 0.6 m: the ATM to the side
    // wall just behind the magazine rack, the glass all the magazines' (a Japanese konbini's front
    // window is its magazine rack, however small the shop))
    const mgD = 0.34, sideATM = !both && farTo - farFrom - 0.5 - wOf(atm) - 0.06 < 0.6 && farTo - farFrom >= 0.62 && wOf(atm) + 0.05 + mgD + 0.08 + 0.05 < sy0;
    if (!both && !sideATM) { if (sd > 0) farTo -= 0.5; else farFrom += 0.5; }
    if (!sideATM) for (const [spec, role] of [...(both ? [[cp, 'copier']] : []), [atm, 'ATM'], [L.roll('kiosk', 'konbini', { kind: ['terminal'] }), 'terminal']]) {
      const kf = L.fp(spec), kw = kf.mx[0] - kf.mn[0];
      if (farTo - farFrom < kw + 0.1) break;
      // (turned to the room, its own +x is the room's -x: its rect from x - mx to x - mn)
      const x = sd > 0 ? farTo + kf.mn[0] : farFrom + kf.mx[0], p = L.put(spec, x, 0.05 + kf.mx[1], Math.PI, 0, { role, atWindow: true });
      if (role !== 'copier') out.targets.push({ what: 'the ' + role, p: [(p.rect[0] + p.rect[2]) / 2, p.rect[3] + 0.45], r: 0.35 });
      if (sd > 0) farTo -= kw + 0.05; else farFrom += kw + 0.05;
    }
    // (too narrow a front for it: the ATM against the far side wall at the front, before its shelves)
    if (!L.pieces.some((p) => p.role === 'ATM')) {
      const af = L.fp(atm), aw = af.mx[0] - af.mn[0];
      // (clear of the front glass: nothing tall within 0.25 m of it; behind the magazine rack when
      // that runs into the corner)
      const ay = sideATM ? 0.05 + mgD + 0.08 : 0.3;
      if (ay + aw + 0.05 < sy0) {
        const p = L.put(atm, X(W - 0.05 - af.mx[1]), ay + aw / 2, -inward, 0, { role: 'ATM' });
        out.targets.push({ what: 'the ATM', p: [X(W - 0.05 - (af.mx[1] - af.mn[1]) - 0.45), p.y], r: 0.35 });
      }
    }
    // the magazine wall under the front glass, on the side away from the counter, clear of the door,
    // the whole width left (bays of up to 1.2 m, widened to fill it; two racks past 4.8 m); in
    // Japan its bottom tier the thick convenience-store comics about half the time
    // (INTERIORS_GUIDE.md 4, "Konbini" and "Filling the sales floor")
    {
      const mg0 = L.roll('merch', rStyle, { kind: ['magazine'], frame: ['white'], header: ['none'], goods: jp && R() < 0.5 ? ['comics'] : ['magazines'] }, { depth: mgD });
      let a = farFrom + 0.01;
      while (farTo - 0.01 - a >= 0.6) {
        const f = fitBays('magazine', farTo - 0.01 - a), mg = Object.assign({}, mg0, f), mf = L.fp(mg), mw = mf.mx[0] - mf.mn[0];
        L.put(mg, a + mw / 2, 0.05 + mf.mx[1], Math.PI, 0, { role: 'magazines', atWindow: true });
        a += mw + 0.005;
      }
    }
    // islands, front to back: gondolas a shelf 0.4 m deep a side, an aisle (0.9 m, a konbini's) all
    // round them, the queue before the counter wider (1.2 m)
    // (aisles 0.9 m and the queue 1.2 m; when tightening them to 0.85 and 1.05 fits one more island,
    // tightened: a missed island is a wide strip of dead floor)
    const isl0 = L.roll('shelving', 'konbini', { kind: ['island'] }, { depth: 0.4 }), ec0 = L.roll('shelving', 'konbini', { kind: ['endcap'] }, { depth: 0.4 });
    const pw0 = Math.max(depthOf(L, isl0), widthOf(L, ec0)), nFit = (ai, q) => Math.floor((W - (shelfEdge || 0.05) - ai - (counterEdge + q) + ai) / (pw0 + ai));
    const tight = nFit(0.85, 1.05) > nFit(0.9, 1.2);
    const AI = tight ? 0.85 : 0.9, ix0 = counterEdge + (tight ? 1.05 : 1.2), ix1 = W - (shelfEdge || 0.05) - AI, iy1 = coolerFront - 1.0;
    // (the front aisle 1.1 m behind the magazine wall, 0.95 m before the deeper copier and ATM)
    const iy0 = Math.max(0.05 + 0.4 + 1.1, ...L.pieces.filter((p) => p.rect[1] < 0.3 && p.rect[2] > ix0 - 0.5 && p.rect[0] < ix1 + 0.5 && p.z0 < 1).map((p) => p.rect[3] + 0.95));
    const isl = isl0;
    const ifp = L.fp(isl), iDeep = ifp.mx[1] - ifp.mn[1], ec = ec0, ef = L.fp(ec), eDeep = ef.mx[1] - ef.mn[1], eW = ef.mx[0] - ef.mn[0];
    const pitch = Math.max(iDeep, eW) + AI, nI = Math.floor((ix1 - ix0 + AI) / pitch);
    const runLen = iy1 - iy0 - 2 * eDeep;
    if (nI > 0 && runLen > 0.95) {
      for (let i = 0; i < nI; i++) {
        const xa = ix0 + ((ix1 - ix0) - (nI * pitch - AI)) / 2 + pitch * i + (pitch - AI) / 2, xx = X(xa);
        // (one gondola up to four bays; a longer run is two, end to end)
        const nb = Math.min(8, Math.floor(runLen / 0.95)), parts = nb > 4 ? [Math.ceil(nb / 2), Math.floor(nb / 2)] : [nb];
        const gs = parts.map((b) => L.roll('shelving', 'konbini', { kind: ['island'] }, { bays: b + 0.5, depth: 0.4 })).map((g) => Object.assign(g, { colors: isl.colors, frame: isl.frame, strip: isl.strip }));
        const lens = gs.map((g) => { const f = L.fp(g); return f.mx[0] - f.mn[0]; }), gl = lens.reduce((a, b) => a + b, 0), ym = (iy0 + iy1) / 2, grp = 'island' + i;
        let yy = ym - gl / 2;
        gs.forEach((g, k) => { L.put(g, xx, yy + lens[k] / 2, Math.PI / 2, 0, { role: 'island', group: grp }); yy += lens[k]; });
        L.put(ec, xx, ym - gl / 2 - ef.mx[1] + 0.005, 0, 0, { role: 'end cap', group: grp });
        L.put(ec, xx, ym + gl / 2 - ef.mn[1] - 0.005, Math.PI, 0, { role: 'end cap', group: grp });
        out.targets.push({ what: 'an island aisle', p: [xx + (pitch / 2) * (sd > 0 ? 1 : -1), ym], r: 0.3 });
      }
    } else {
      // (a narrow shop with no room for an island beside the queue: one past the counter's end,
      // where the queue is no longer, an aisle from the freezers the fill stands on the counter's
      // wall (0.8 m) and from the far wall's shelves; a strip down the middle is dead floor)
      const jx0 = 0.05 + 0.8 + AI, jy0 = cy + cLen / 2 + 0.3 + AI, nJ = Math.floor((ix1 - jx0 + AI) / pitch), jLen = iy1 - jy0 - 2 * eDeep;
      if (nJ > 0 && jLen > 0.95) {
        const xa = jx0 + ((ix1 - jx0) - (nJ * pitch - AI)) / 2 + (pitch - AI) / 2, xx = X(xa), nb = Math.min(4, Math.floor(jLen / 0.95));
        const g = Object.assign(L.roll('shelving', 'konbini', { kind: ['island'] }, { bays: nb + 0.5, depth: 0.4 }), { colors: isl.colors, frame: isl.frame, strip: isl.strip });
        const gf = L.fp(g), gl = gf.mx[0] - gf.mn[0], ym = jy0 + eDeep + (jLen) / 2;
        L.put(g, xx, ym, Math.PI / 2, 0, { role: 'island', group: 'island0' });
        L.put(ec, xx, ym - gl / 2 - ef.mx[1] + 0.005, 0, 0, { role: 'end cap', group: 'island0' });
        L.put(ec, xx, ym + gl / 2 - ef.mn[1] - 0.005, Math.PI, 0, { role: 'end cap', group: 'island0' });
        out.targets.push({ what: 'an island aisle', p: [X(xa + pitch / 2), ym], r: 0.3 });
      }
    }
    // the bare walls (every metre of a shop's wall sells something; a wall counts as bare unless a
    // piece stands right against it): frozen goods in upright freezers, more wall shelving, then
    // racks fitted to what is left (Japan: manga; the US: the newspapers, then magazines), slim
    // filler shelves in the gaps under 0.6 m, the sorted trash station
    out.fill = {
      reach: 0.3, minRun: 0.3, minLeft: 0.28, skipStaff: true, slide: true,
      floor: [
        { make: same(L, 'cooler', 'konbini', { kind: ['upright'], goods: ['frozen'] }, { units: 2.5 }), role: 'freezer', max: 2, repeat: true },
        { make: shelfRun(L, 'konbini', { goods: ['packaged', 'snacks', 'sundries'] }), role: 'wall shelves', repeat: true },
        ...(jp ? [{ make: rackRun(L, 'konbini', { frame: ['white'], header: ['none'] }, 'manga', { depth: 0.35 }), role: 'manga rack', repeat: true, step: 0.15 }]
          : [{ make: rackRun(L, 'store', null, 'news', { depth: 0.38 }), role: 'news rack', max: 1 }, { make: rackRun(L, 'store', { frame: ['white', 'black'], goods: ['magazines'] }, 'magazine', { depth: 0.34 }), role: 'magazine rack', repeat: true, step: 0.15 }]),
        { make: rackRun(L, rStyle, { frame: ['white'], goods: ['sundries', 'candy'] }, 'filler', { depth: 0.32, height: 1.35 }), role: 'filler shelf', repeat: true, step: 0.1 },
        { make: one(L, 'fixture', 'konbini', null), role: 'trash station', max: 1, near: 'door' },
      ],
      decor: { fix: { kind: ['frame', 'clock'] } },
    };
    out.floor = L.roll('floor', 'konbini', { pattern: ['sheet-vinyl', 'polished-concrete'] });
    out.wall = [0xf4f4f0, 0xeef0ee][Math.floor(R() * 2)];
    out.doors = [{ x: X(0.6), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: X(W - 0.6), side: sd > 0 ? 'right' : 'left' };
    return out;
  };

  // The cafe (INTERIORS_GUIDE.md 3, "Cafe" and "Cafe kinds"; RECIPE_REWORK.md "Venue kinds"): the
  // back line (a work counter along the back wall or down the kitchen's side wall, its machines on
  // it), the serving run across the room before it (the counter, a pastry case or a plain front, the
  // register at the end nearer the door; an ice cream parlor's dipping cabinet in it), the staff's
  // aisle between, the queue space before it; the seating in the front room by the kind
  // (I.VENUES.cafe): a coffee shop's wall bench and two-tops, an espresso bar's window ledge and
  // communal table, a kissaten's counter stools and booths, a tea room's clothed tables... The menu
  // board over the back line, the kind's pendants over the counter.
  RECIPES.cafe = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] }, scheme = room.scheme || 'counter';
    const kind = I.venueId('cafe', room.venue) || 'coffee', V = I.VENUES.cafe[kind], jpRoom = isJP(room);
    // (the kitchen end away from the front door; away from a restroom in a back corner; a donut shop's
    // drive-through on its lane's wall, K.drivePlan, its window on the staff's aisle)
    const dwin = kind === 'donuts' ? (room.windows || []).find((w) => w.drive === 'donut' && (w.wall === 'left' || w.wall === 'right')) : null;
    const kitchenAt = room.wc ? (room.wc === 'left' ? 'right' : 'left') : dwin ? dwin.wall : door.x < W / 2 ? 'right' : 'left';
    // (the drive-through's station on the kitchen end's wall: the kitchen door and the counter's end
    // stepped in 0.6 m past it; the counter scheme always)
    const dHere = !!dwin && dwin.wall === kitchenAt, dE = dHere ? 0.6 : 0;
    const wcOff = room.wc ? (room.wcW || WC_W) + WALL_T + 0.15 : 0, off = room.wc ? wcOff : room.hasBack ? 1.15 : 0;
    const side = scheme === 'side' && !dHere, sw = sideWall(W, kitchenAt === 'right');
    const blRoll = (len) => L.roll('counter', 'cafe', Object.assign({ shape: ['straight'], front: ['plain'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['wall'], rightEnd: ['wall'] }, V.blFix || {}), { length: len });
    const ctRoll = (len) => L.roll('counter', 'cafe', Object.assign({ shape: ['straight'], base: ['toe-kick'], leftEnd: ['finished'], rightEnd: ['finished', 'hatch'] }, V.ctFix || {}), { length: len });
    const eq = (k, dims) => L.roll('equipment', k === 'siphon' ? 'kissaten' : 'cafe', { kind: [k] }, dims);
    // (along the serving run: x in the counter scheme, y down the side wall in the side one)
    const alongOf = (p) => (side ? [p.rect[1], p.rect[3]] : [p.rect[0], p.rect[2]]);
    // a piece on the top of p (a counter, the back line), its middle u along the run, turned to the
    // staff (as the register is) or to the guests
    const onRun = (p, spec, u, role, toGuests) => {
      const f = L.fp(spec), a = p.a + (toGuests ? 0 : Math.PI), c = toRoom([(f.mn[0] + f.mx[0]) / 2, (f.mn[1] + f.mx[1]) / 2], 0, 0, a);
      const mid = side ? (p.rect[0] + p.rect[2]) / 2 : (p.rect[1] + p.rect[3]) / 2;
      return side ? L.put(spec, mid - c[0], u - c[1], a, p.z1, { role, on: p }) : L.put(spec, u - c[0], mid - c[1], a, p.z1, { role, on: p });
    };
    // pieces along a top from one end, 0.1 m apart (what won't fit left off)
    const lineUp = (p, specs, fromHi) => {
      const [a0, a1] = alongOf(p), put = [];
      let u = fromHi ? a1 - 0.15 : a0 + 0.15;
      for (const [spec, role] of specs) {
        const w = widthOf(L, spec);
        if (fromHi ? u - w < a0 + 0.1 : u + w > a1 - 0.1) break;
        put.push(onRun(p, spec, fromHi ? u - w / 2 : u + w / 2, role));
        u += fromHi ? -(w + 0.1) : w + 0.1;
      }
      return put;
    };
    // the serving run's pieces: the counter, and an ice cream parlor's dipping cabinet beside it
    // (a counter too short for both: the cabinet alone, the register on the back line)
    const runSpecs = (len) => {
      if (V.dipping) {
        const dw = (n) => 0.4 + 0.4 * n;
        let n = 4;
        while (n > 2 && len - dw(n) < 1.2) n--;
        const dc = L.roll('cooler', 'icecream', null, { units: n + 0.5 });
        return len - dw(n) >= 1.2 ? [[ctRoll(len - dw(n) - 0.01), 'counter'], [dc, 'dipping cabinet']] : [[dc, 'dipping cabinet']];
      }
      // (a run longer than one counter's 3.6 m: two butted, the pastry case and a plain length)
      if (len > 3.6) { const a = ctRoll(len / 2), b = ctRoll(len / 2); if (a.front === 'case') Object.assign(b, ctRoll(len / 2), { front: 'plain', length: a.length }); for (const k of ['body', 'top', 'base', 'species', 'depth', 'topH', 'colors']) b[k] = a[k]; /* (one counter in two lengths: one wood, one top) */ return [[a, 'counter'], [b, 'counter']]; }
      return [[ctRoll(len), 'counter']];
    };
    let blLen, bl, back, lineB, run, runLen = 0, mbAt = null, zx0 = 0.35, zx1 = W - 0.35, zy0 = 0.05, zy1;
    const doorNearLo = side ? true : door.x < W / 2;
    if (side) {
      // the back line down the side wall at the kitchen end, the serving run parallel to it (the
      // staff's aisle between, open at its back end to the kitchen door), the queue before it; what
      // the kind keeps behind the counter (racks, bread shelves) on down the wall past the back line
      const y0s = Math.max(1.4, Math.min(2.4, 0.22 * D)), y1s = D - 1.15;
      runLen = Math.min(Math.max(3.6, (V.counterMax || 3.4) + 0.7), y1s - y0s);
      if (runLen < 2.0 || W < 5.2) return { misfit: true };
      blLen = Math.min(V.blMax || 3.6, runLen);
      bl = blRoll(blLen);
      const bfp = L.fp(bl), blD = bfp.mx[1] - bfp.mn[1], blW = bfp.mx[0] - bfp.mn[0];
      back = L.put(bl, sw.at(bfp.mx[1]), y0s + blW / 2, sw.a, 0, { role: 'back line' });
      lineB = sw.wx + sw.inX * (0.02 + blD + 0.95);
      const cLen = Math.max(1.2, Math.min(V.counterMax || 3.4, runLen - 0.7));
      run = { u0: y0s, specs: runSpecs(cLen), a: sw.a, behind: [y0s + blW + 0.05, y0s + runLen] };
      const wall = kitchenAt === 'right' ? 'right' : 'left', glass = Math.max(0, ...(room.windows || []).filter((w) => w.wall === wall).map((w) => w.b + 0.1));
      const m0 = Math.max(y0s, glass), m1 = y0s + blLen;
      mbAt = m1 - m0 >= 1.0 ? { x: sw.at(0), y: (m0 + m1) / 2, a: sw.a, w: m1 - m0 - 0.1 } : null;
    } else {
      blLen = Math.min(V.blMax || 3.6, W - 1.6 - off);
      bl = blRoll(blLen);
      const bfp = L.fp(bl), blW = bfp.mx[0] - bfp.mn[0], blX = kitchenAt === 'right' ? 0.05 + off + blW / 2 : W - 0.05 - off - blW / 2;
      back = L.put(bl, blX, D - 0.02 + bfp.mn[1], Math.PI, 0, { role: 'back line' });
      lineB = back.rect[1] - 0.95;
      // (a restroom in a corner: the counter at the kitchen end, a metre for the staff past its end,
      // the way to the restroom's door at its other)
      const cLen = Math.max(1.2, Math.min(V.counterMax || 3.4, W - 2.6 - dE - (room.wc ? wcOff : 0)));
      if (room.wc && W - 2.6 - dE - wcOff < 1.2) return { misfit: true };
      const specs = runSpecs(cLen), cW = specs.reduce((a, [s]) => a + widthOf(L, s), 0) + 0.005 * (specs.length - 1);
      // (a drive-through's station: the counter at the kitchen end too, its staff's aisle by the window)
      const cX = room.wc || dHere ? (kitchenAt === 'right' ? W - 1.0 - dE - cW / 2 : 1.0 + dE + cW / 2) : kitchenAt === 'right' ? 0.05 + cW / 2 + 0.95 : W - 0.05 - cW / 2 - 0.95;
      const c = Math.max(1.0 + (kitchenAt === 'right' ? 0 : dE) + cW / 2, Math.min(W - 1.0 - (kitchenAt === 'right' ? dE : 0) - cW / 2, cX));
      // (the counter at the end nearer the door, the register on it; the back line's racks past it)
      run = { u0: c - cW / 2, specs: doorNearLo ? specs : specs.slice().reverse(), a: 0 };
      const kd = kitchenAt === 'right' ? W - 0.65 - dE : 0.65 + dE;
      run.behind = kitchenAt === 'right' ? [back.rect[2] + 0.05, Math.min(c + cW / 2 + 0.3, kd - 0.55)] : [Math.max(c - cW / 2 - 0.3, kd + 0.55), back.rect[0] - 0.05];
      mbAt = { x: blX, y: D, a: 0, w: blLen - 0.3 };
    }
    // the serving run's pieces end to end, their backs on the run's line
    const runP = [];
    {
      let u = run.u0;
      // (two lengths of counter butted: their meeting ends unfinished; a piece's own +x along the run
      // or against it)
      const plusU = side ? Math.sin(sw.a) > 0 : true;
      run.specs.forEach(([sp, role], i) => {
        if (role !== 'counter') return;
        const nb = (j) => run.specs[j] && run.specs[j][1] === 'counter';
        if (nb(i + 1)) sp[plusU ? 'rightEnd' : 'leftEnd'] = 'wall';
        if (nb(i - 1)) sp[plusU ? 'leftEnd' : 'rightEnd'] = 'wall';
      });
      for (const [spec, role] of run.specs) {
        const f = L.fp(spec), w = f.mx[0] - f.mn[0];
        const p = side ? L.put(spec, lineB + sw.inX * f.mx[1], u + w / 2, sw.a, 0, { role, group: 'counter' }) : L.put(spec, u + w / 2, lineB - f.mx[1], 0, 0, { role, group: 'counter' });
        runP.push(p);
        u += w + 0.005;
      }
    }
    const counter = (side || doorNearLo ? runP : runP.slice().reverse()).find((p) => p.role === 'counter') || null;
    const ext = [Math.min(...runP.map((p) => alongOf(p)[0])), Math.max(...runP.map((p) => alongOf(p)[1]))];
    // (the guests' side of the run: its front edge, the nearest to the room)
    const cFront = side ? (sw.inX < 0 ? Math.min(...runP.map((p) => p.rect[0])) : Math.max(...runP.map((p) => p.rect[2]))) : Math.min(...runP.map((p) => p.rect[1]));
    if (side) out.staff = [[Math.min(sw.wx, cFront), run.u0 - 0.3, Math.max(sw.wx, cFront), run.u0 + runLen]];
    else out.staff = [[ext[0] - 0.3, cFront, ext[1] + 0.3, D]];
    // (the drive-through's station at its window: the headsets and the POS, the coffee and the bag
    // handed out; the corner past the counter's end the staff's)
    if (dHere && !side) {
      const yc = (dwin.a + dwin.b) / 2, wu = L.roll('drivewindow', 'fastfood', null, { w: Math.max(1.5, dwin.b - dwin.a + 0.12), d: 0.55, h: Math.min(H - 0.1, dwin.head + 0.06) });
      wu.sill = dwin.sill;
      const wf = L.fp(wu);
      L.put(wu, sw.at(wf.mx[1], 0), yc, sw.a, 0, { role: 'drive-through window', atWindow: true });
      out.targets.push({ what: 'the drive-through window', p: [sw.at(wf.mx[1] - wf.mn[1] + 0.4, 0), yc], r: 0.3 });
      out.staff.push(kitchenAt === 'right' ? [ext[1], cFront - 0.9, W, D] : [0, cFront - 0.9, ext[0], D]);
    }
    const midU = (ext[0] + ext[1]) / 2;
    // (a kissaten's counter reached at its register's end: its stools take the rest)
    const tU = V.counterSeats && counter ? (side || doorNearLo ? alongOf(counter)[0] + 0.4 : alongOf(counter)[1] - 0.4) : midU;
    out.targets.push({ what: 'the counter', p: side ? [cFront + sw.inX * 0.45, tU] : [tU, cFront - 0.45], r: 0.35 });
    out.targets.push({ what: 'the staff aisle', p: side ? [lineB - sw.inX * 0.475, midU] : [midU, lineB + 0.475], r: 0.3 });
    // the register at the counter's end nearer the door (the front end, down the side wall); what
    // the kind keeps on its counter at the other end: an espresso bar's machine facing the guests, a
    // kissaten's siphons, a tea room's cake stand
    const rg = eq('register'), rgW = widthOf(L, rg), front = [];
    let topFree = null;
    if (counter) {
      const [a0, a1] = alongOf(counter), lo = side ? true : doorNearLo;
      onRun(counter, rg, lo ? a0 + 0.25 + rgW / 2 : a1 - 0.25 - rgW / 2, 'register');
      topFree = lo ? [a0 + 0.25 + rgW + 0.15, a1 - 0.12] : [a0 + 0.12, a1 - 0.25 - rgW - 0.15];
    } else front.push([rg, 'register']);
    const onCounter = (spec, role) => {
      if (!topFree) return null;
      const w = widthOf(L, spec);
      if (topFree[1] - topFree[0] < w) return null;
      const lo = side ? true : doorNearLo, u = lo ? topFree[1] - w / 2 : topFree[0] + w / 2;
      const p = onRun(counter, spec, u, role);
      if (lo) topFree[1] -= w + 0.1; else topFree[0] += w + 0.1;
      return p;
    };
    if (V.front === 'espresso' && !onCounter(eq('espresso'), 'espresso')) front.push([eq('espresso'), 'espresso']);
    if (V.front === 'siphon') {
      const room2 = topFree ? topFree[1] - topFree[0] : 0, sp = eq('siphon', { w: Math.max(0.5, Math.min(1.2, room2 - 0.05)) });
      if (!onCounter(sp, 'siphon')) front.push([eq('siphon', { w: 0.6 }), 'siphon']);
    }
    if (V.front === 'cakestand' || (V.cakestand && R() < V.cakestand)) onCounter(L.roll('dressing', kind === 'bakery' ? 'bakery' : 'tearoom', { kind: ['cakestand'] }), 'cake stand');
    // (a bakery's long counter: cakes under glass and in tiers along it)
    if (kind === 'bakery') for (const st of ['dome', 'tiered']) onCounter(L.roll('dressing', 'bakery', { kind: ['cakestand'], stand: [st] }), 'cake stand');
    // the back line's machines, by the kind, from its far end
    const BACK = {
      espresso: [['espresso', 'espresso'], ['grinder', 'grinder'], ['grinder', 'grinder']],
      grinders: [['grinder', 'grinder'], ['grinder', 'grinder']],
      short: [['espresso', 'espresso'], ['grinder', 'grinder']],
      cups: [['grinder', 'grinder']],
      shaved: [['shaved-ice', 'shaved ice']],
      tea: [],
      none: [],
    }[V.back === 'icecream' ? (jpRoom || ['tropical', 'gulf'].includes(I.lookOfRoom(room)) ? 'shaved' : 'none') : V.back || 'espresso'];
    lineUp(back, [...front, ...BACK.map(([k, role]) => [eq(k), role]), ...(V.back === 'tea' ? [[L.roll('dressing', 'tearoom', { kind: ['cakestand'], stand: ['dome'] }), 'cake stand'], [L.roll('dressing', 'tearoom', { kind: ['cakestand'], stand: ['tiered'] }), 'cake stand']] : [])], !side && kitchenAt !== 'right');
    // (an old coffee house's cups on their shelf against the wall, in the longest stretch its machines leave)
    if (V.back === 'cups') {
      const on = L.pieces.filter((q) => q.on === back || q.on === back.id).map(alongOf), [a0, a1] = alongOf(back), n0 = L.n; let u = a0 + 0.08, best = [0, 0];
      for (const [p, q] of [...on.sort((p, q) => p[0] - q[0]), [a1 - 0.08, a1]]) { if (p - 0.1 - u > best[1] - best[0]) best = [u, p - 0.1]; u = Math.max(u, q + 0.1); }
      L.n += 7600;
      if (best[1] - best[0] >= 0.85) { const cs = L.roll('tradefix', 'kissaten', { species: ['walnut', 'cherry'] }, { w: Math.min(1.9, best[1] - best[0]) }), f = L.fp(cs), m = (best[0] + best[1]) / 2; if (side) L.put(cs, sw.at(0.03 + f.mx[1]), m, sw.a, back.z1, { role: 'cup shelf', on: back }); else L.put(cs, m, D - 0.03 - f.mx[1], 0, back.z1, { role: 'cup shelf', on: back }); }
      L.n = n0;
    }
    // behind the counter, on along the wall past the back line: a donut shop's racks of donuts, a
    // bakery's bread shelves and racks, an ice cream parlor's soft-serve machine
    const BEHIND = { donuts: [['panrack', 'donut rack', 6]], bread: [['shelf', 'bread shelves', 2], ['panrack', 'bread rack', 2]], icecream: jpRoom ? [] : [['soft-serve', 'soft-serve', 1]] }[V.behind] || [];
    if (BEHIND.length && run.behind) {
      let [b0, b1] = run.behind;
      const fromLo = side || kitchenAt === 'right';
      for (const [k, role, max] of BEHIND) for (let i = 0; i < max; i++) {
        const spec = k === 'panrack' ? Object.assign(L.roll('kitchen', 'bakery', { kind: ['panrack'] }), { food: V.behind === 'donuts' ? 'donuts' : 'bread' }) : k === 'shelf' ? L.roll('shelving', null, { kind: ['wall'], frame: ['wood'], back: ['solid'], goods: ['bread'], strip: ['none'], topper: ['none'] }, { bays: Math.min(2, Math.floor((b1 - b0 - 0.05) / 0.95)) + 0.5, height: Math.min(2.0, H - 0.4), depth: 0.4 }) : eq(k);
        const f = L.fp(spec), w = f.mx[0] - f.mn[0];
        if (b1 - b0 < w + 0.02) break;
        const u = fromLo ? b0 + w / 2 : b1 - w / 2;
        // (down a side wall: never across its windows)
        if (side && (room.windows || []).some((g) => g.wall === (kitchenAt === 'right' ? 'right' : 'left') && f.mx[2] > g.sill && u + w / 2 > g.a - 0.05 && u - w / 2 < g.b + 0.05)) break;
        if (side) L.put(spec, sw.at(f.mx[1]), u, sw.a, 0, { role });
        else L.put(spec, u, D - 0.02 - f.mx[1], 0, 0, { role });
        if (fromLo) b0 += w + 0.03; else b1 -= w + 0.03;
      }
    }
    // the space before the run: the queue (1.6 m), or a kissaten's stools at its counter and the
    // aisle behind them
    let gap = 1.4;
    if (V.counterSeats && counter) {
      const st = L.roll('chair', null, { kind: ['stool'], height: ['counter'], frame: ['wood', 'chrome'], seat: ['padded-round'], cover: ['vinyl', 'leather', 'fabric'], back: ['none', 'low'], footrest: ['ring', 'rungs'] }), sf = L.fp(st), sD = sf.mx[1] - sf.mn[1];
      const [a0, a1] = alongOf(counter);
      const lo = side ? true : doorNearLo, s0 = lo ? a0 + 0.25 + rgW + 0.1 : a0 + 0.1, s1 = lo ? a1 - 0.1 : a1 - 0.25 - rgW - 0.1, ns = Math.floor((s1 - s0) / 0.6);
      const cf = side ? (sw.inX < 0 ? counter.rect[0] : counter.rect[2]) : counter.rect[1];
      for (let i = 0; i < ns; i++) {
        const u = s0 + (s1 - s0 - 0.6 * ns) / 2 + 0.6 * (i + 0.5);
        const p = side ? L.put(st, cf + sw.inX * (0.12 + sf.mx[1]), u, sw.a + Math.PI, 0, { role: 'counter stool', group: 'counter' }) : L.put(st, u, cf - 0.12 - sf.mx[1], Math.PI, 0, { role: 'counter stool', group: 'counter' });
        out.targets.push(...seatTargets(p, 'a stool'));
      }
      if (ns) gap = 0.12 + sD + 0.95;
    }
    if (side) {
      const q = cFront + sw.inX * gap;
      if (kitchenAt === 'right') zx1 = q; else zx0 = q;
      zy1 = D - 1.0;
      if (Math.abs(zx1 - zx0) < 1.6) return { misfit: true };
    } else zy1 = cFront - gap;
    // a window counter: a ledge along the front glass, stools before it (an espresso bar's in any
    // scheme)
    if (scheme === 'window' || V.ledge) {
      // (in the side scheme the ledge stops a queue's width short of a counter that reaches the front)
      let lo = 0.35, hi = W - 0.35;
      if (side && Math.min(...runP.map((p) => p.rect[1])) < 2.2) { if (sw.inX < 0) hi = Math.min(hi, cFront - 0.9); else lo = Math.max(lo, cFront + 0.9); }
      const y = frontLedge(L, room, lo, hi, out, 'cafe');
      if (y == null && scheme === 'window') return { misfit: true };
      // (a donut shop's window ledge that leaves its tables no floor: the plain layout instead)
      if (y != null && kind === 'donuts' && scheme === 'window' && W >= 6 && zy1 - y < 1.3) return { misfit: true };
      if (y != null) zy0 = y;
    }
    // the far wall (away from the door; from the kitchen in the side scheme): a coffee shop's wall
    // bench, a small table before each length and a chair across it; a kissaten's booths, a table
    // between each facing pair
    const far = side ? (kitchenAt === 'right' ? -1 : 1) : door.x < W / 2 ? 1 : -1, wx = far > 0 ? W : 0, inX = -far;
    const T = V.tables || {};
    const tb = L.roll('table', T.table || 'cafe', T.tfix || { shape: ['square', 'round'] }, T.tdims || null), ch0 = L.roll('chair', T.chair || 'cafe', T.cfix || { kind: ['side-chair'], height: ['low'] });
    const tf = L.fp(tb), cf2 = L.fp(ch0), tw = tf.mx[0] - tf.mn[0], dOf = (c) => tw / 2 + L.fp(c).mx[1] - 0.1, d = dOf(ch0);
    const setW = 2 * (d + cf2.mx[1]) + 0.1 + (T.mismatch ? 0.06 : 0);
    const chair = () => (T.mismatch ? L.roll('chair', T.chair || 'dining', Object.assign({ kind: ['side-chair'] }, T.cfix || {})) : ch0);
    const banqTable = (x, y, grp) => { const t = L.put(tb, x, y, 0, 0, { role: 'table', group: grp }); dress(t, grp); return t; };
    let nDress = 0;
    const dress = (t, grp) => {
      // (a tea room's cake stand on every other table)
      if (!T.stand || nDress++ % 2) return;
      const cs = L.roll('dressing', 'tearoom', { kind: ['cakestand'], stand: ['tiered'] }, { w: 0.26, h: 0.3 }), top = t.surfaces && t.surfaces[0];
      if (top && top.rect[2] - top.rect[0] >= 0.5) L.put(cs, (top.rect[0] + top.rect[2]) / 2, (top.rect[1] + top.rect[3]) / 2, 0, top.z, { role: 'cake stand', on: t, group: grp });
    };
    if (V.wall === 'banquette') {
      const bq = L.roll('booth', 'cafe', { layout: ['single'], people: ['2'] }), bqf = L.fp(bq), bqL = bqf.mx[0] - bqf.mn[0], bqD = bqf.mx[1] - bqf.mn[1];
      const b0 = Math.max(0.4, zy0), n = Math.floor((zy1 - b0 + 0.01) / (bqL + 0.01));
      if (n >= 2 && W >= 6) {
        const aB = Math.atan2(inX, 0), aC = Math.atan2(-inX, 0);
        for (let i = 0; i < n; i++) {
          const y = b0 + bqL / 2 + i * (bqL + 0.01) + (zy1 - b0 - n * (bqL + 0.01)) / 2, grp = 'banq' + i;
          L.put(bq, wx + inX * (0.05 + bqD / 2), y, aB, 0, { role: 'banquette', group: grp, atWindow: true });
          const tx = wx + inX * (0.05 + bqD + 0.08 + tw / 2);
          banqTable(tx, y, grp);
          out.targets.push(...seatTargets(L.put(ch0, tx + inX * d, y, aC, 0, { role: 'chair', group: grp }), 'a chair'));
          out.targets.push({ what: 'the banquette', p: [tx + inX * (d + cf2.mx[1] + 0.35), y], r: 0.35 });
        }
        const edge = 0.05 + bqD + 0.08 + tw + (d - tw / 2) + cf2.mx[1] + 0.9;
        if (far > 0) zx1 = Math.min(zx1, W - edge); else zx0 = Math.max(zx0, edge);
      }
    } else if (V.wall === 'booths') {
      // (a kissaten's booths, button-backed in a deep velvet: benches out from the wall in facing
      // pairs, a table between each pair, its end to the wall)
      const bo = L.roll('booth', 'cafe', { layout: ['single'], people: ['2'], back: ['button', 'channel'], cover: ['fabric'], kick: ['wood'], cap: ['wood', 'plain'], species: ['walnut', 'cherry'] });
      bo.colors = Object.assign({}, bo.colors, { cover: [0x6a1e26, 0x5a2a1e, 0x2e4a32, 0x7a3a2a][Math.floor(R() * 4)] });
      const bf = L.fp(bo), bLen = bf.mx[0] - bf.mn[0], bD = bf.mx[1] - bf.mn[1];
      const bt = L.roll('table', null, { shape: ['booth'], height: ['dining'], top: ['wood', 'marble'], base: ['pedestal-x', 'pedestal-disc'], frame: ['black-steel', 'iron'] }, { D: Math.min(1.2, bLen - 0.08), W: 0.6 }), btf = L.fp(bt), tW = btf.mx[0] - btf.mn[0], tL = btf.mx[1] - btf.mn[1], ov = 0.03;
      const unit = 2 * bD + tW - 2 * ov, b0 = Math.max(0.4, zy0), cnt = Math.floor((zy1 - b0 + 0.02) / (unit + 0.02));
      if (cnt >= 1 && Math.abs(zx1 - zx0) >= bLen + 1.6) {
        const aF = Math.atan2(0, -1), aB2 = Math.atan2(0, 1), aT = Math.atan2(-inX, 0);
        for (let i = 0; i < cnt; i++) {
          const c = b0 + (zy1 - b0) / 2 + (i - (cnt - 1) / 2) * (unit + 0.02), grp = 'booth' + i, bx = wx + inX * (0.05 + bLen / 2);
          L.put(bo, bx, c - unit / 2 + bD / 2, aF, 0, { role: 'booth', group: grp, atWindow: true });
          L.put(bo, bx, c + unit / 2 - bD / 2, aB2, 0, { role: 'booth', group: grp, atWindow: true });
          L.put(bt, wx + inX * (0.05 + tL / 2), c, aT, 0, { role: 'booth table', group: grp });
          out.targets.push({ what: 'a booth', p: [wx + inX * (0.05 + bLen + 0.3), c], r: 0.35 });
        }
        const edge = 0.05 + bLen + 0.9;
        if (far > 0) zx1 = Math.min(zx1, W - edge); else zx0 = Math.max(zx0, edge);
      }
    }
    // the middle: an espresso bar's or a chain cafe's communal table (two dining tables end to end,
    // chairs down both sides), a bakery's bread table near the door; kept clear of the two-tops
    const keep = [];
    const inWay = (r) => r[2] > door.x - door.w / 2 - 0.3 && r[0] < door.x + door.w / 2 + 0.3 && r[1] < 1.4;
    if (V.mid === 'communal') {
      const ct = L.roll('table', 'dining', { shape: ['rectangle'], top: ['wood'] }, { W: 1.8, D: 0.9 }), ctf = L.fp(ct), tL = ctf.mx[0] - ctf.mn[0], tD = ctf.mx[1] - ctf.mn[1];
      const cc = L.roll('chair', T.chair || 'cafe', { kind: ['side-chair'], height: ['low'] }), ccf = L.fp(cc), cd = tD / 2 + ccf.mx[1] - 0.1;
      const n = Math.min(2, Math.floor((zx1 - zx0 - 0.5) / tL)), sD2 = 2 * (cd + ccf.mx[1]) + 0.1;
      if (n >= 1 && zy1 - zy0 - 0.5 >= sD2) {
        const runL = n * tL, cx = (zx0 + zx1) / 2;
        // (as far from the door as the floor allows: its back half)
        let cy = Math.max(zy0 + 0.25 + sD2 / 2, zy1 - 0.25 - sD2 / 2 - (zy1 - zy0 - sD2 > 4 ? 1.2 : 0));
        const blk = [cx - runL / 2 - 0.15, cy - sD2 / 2, cx + runL / 2 + 0.15, cy + sD2 / 2];
        if (!inWay(blk)) {
          for (let k = 0; k < n; k++) {
            const x = cx - runL / 2 + tL * (k + 0.5);
            L.put(ct, x, cy, 0, 0, { role: 'communal table', group: 'communal' });
            const ns = Math.max(1, Math.floor((tL - 0.1) / 0.6));
            for (let j = 0; j < ns; j++) for (const sg of [-1, 1]) {
              const sx = x - tL / 2 + (tL * (j + 0.5)) / ns;
              out.targets.push(...seatTargets(L.put(cc, sx, cy + sg * cd, sg < 0 ? Math.PI : 0, 0, { role: 'chair', group: 'communal' }), 'a chair'));
            }
          }
          keep.push(blk);
        }
      }
    } else if (V.mid === 'displays') {
      // (America's a table of loaves, a front all round it: a stepped shelf turned its blank back on half the room)
      const ds = jpRoom ? L.roll('shelving', null, { kind: ['platform'], frame: ['wood'], goods: ['bread'] }, { bays: 2.5, depth: 0.8 }) : L.roll('shoptable', 'rustic', { look: ['farm', 'tier', 'crates'], goods: ['bread'], finish: ['wood'] }, { w: 1.6, d: 0.85 }), df = L.fp(ds), dW = df.mx[0] - df.mn[0], dD = df.mx[1] - df.mn[1];
      // (to the side away from the door in a wide room, the tables beside it)
      const cx = zx1 - zx0 >= dW + 1.8 + setW ? (door.x < W / 2 ? zx1 - 0.92 - dW / 2 : zx0 + 0.92 + dW / 2) : (zx0 + zx1) / 2, cy = zy0 + 0.25 + 0.9 + dD / 2 + (zy1 - zy0 > 6 ? 0.6 : 0);
      const blk = [cx - dW / 2, cy - dD / 2, cx + dW / 2, cy + dD / 2];
      if (zx1 - zx0 >= dW + 1.8 && cy + dD / 2 + 0.9 <= zy1 && !inWay(blk)) {
        L.put(ds, cx, cy, 0, 0, { role: 'bread display' });
        out.targets.push({ what: 'the bread display', p: [cx, blk[1] - 0.45], r: 0.3 });
        keep.push(blk);
      }
    }
    // the tables on a grid over the rest, an aisle round each, the way in kept clear; a kind's
    // most (an espresso bar, a bakery: a few). In the counter scheme the floor beside the counter's
    // end too, up to the staff's way along the back (from the counter's end, an aisle past it)
    const AI = V.aisle || 0.75, zones = [[zx0, zy0, zx1, zy1]];
    if (!side) {
      const right = (ext[0] + ext[1]) / 2 < W / 2, bz = right ? [ext[1] + 0.3 + 0.9, zy1 - 0.25, W - 0.35, lineB - 0.3] : [0.35, zy1 - 0.25, ext[0] - 0.3 - 0.9, lineB - 0.3];
      if (bz[2] - bz[0] >= 1.6 && bz[3] - bz[1] >= 1.3) zones.push(bz);
    }
    // (a kind's four-tops, a tea room's, where they seat nearly as many as two-tops would)
    const M = 0.15, cells = (sd) => zones.reduce((n, Z) => n + Math.max(0, Math.floor((Z[2] - Z[0] + AI - 2 * M) / (setW + AI))) * Math.max(0, Math.floor((Z[3] - Z[1] + AI - 2 * M) / (sd + AI))), 0);
    const sd2 = Math.max(tw, cf2.mx[0] - cf2.mn[0]), four = !!T.four && cells(setW) > 0 && 4 * cells(setW) >= 2 * cells(sd2), setD = four ? setW : sd2;
    const SIDES = four ? [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, -1, Math.PI], [0, 1, 0]] : [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]];
    let nT = 0;
    zones.forEach(([gx0, gy0, gx1, gy1], zi) => {
      // (a zone too narrow for a set across it takes its sets turned, the chairs fore and aft)
      // (a donut shop's shallow floor before its case: turned too where more go in that way)
      const many = (a, b) => Math.max(0, Math.floor((gx1 - gx0 + AI - 2 * M) / (a + AI))) * Math.max(0, Math.floor((gy1 - gy0 + AI - 2 * M) / (b + AI)));
      const turn = !four && gy1 - gy0 - 2 * M >= setW && (gx1 - gx0 - 2 * M < setW || (kind === 'donuts' && many(setD, setW) > many(setW, setD))), sW = turn ? setD : setW, sD = turn ? setW : setD;
      const sides = turn ? [[0, -1, Math.PI], [0, 1, 0]] : SIDES;
      const px = sW + AI, py = sD + AI, nx = Math.floor((gx1 - gx0 + AI - 2 * M) / px), ny = Math.floor((gy1 - gy0 + AI - 2 * M) / py);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        if (T.max != null && nT >= T.max) return;
        let x = gx0 + M + sW / 2 + i * px + ((gx1 - gx0 - 2 * M) - (nx * px - AI)) / 2;
        const y = gy0 + M + sD / 2 + j * py + ((gy1 - gy0 - 2 * M) - (ny * py - AI)) / 2;
        // (the way in kept clear: an end set slid aside along its row, off the door, when it can)
        const clr = sW / 2 + door.w / 2 + 0.3;
        if (Math.abs(x - door.x) < clr && y < sD / 2 + 1.4) {
          const right = x >= door.x, x2 = right ? door.x + clr + 0.01 : door.x - clr - 0.01;
          if ((right ? i === nx - 1 : i === 0) && x2 >= gx0 + M + sW / 2 && x2 <= gx1 - M - sW / 2) x = x2;
          else continue;
        }
        const r = [x - sW / 2, y - sD / 2, x + sW / 2, y + sD / 2];
        if (keep.some((k) => r[0] < k[2] + 0.9 && r[2] > k[0] - 0.9 && r[1] < k[3] + 0.9 && r[3] > k[1] - 0.9)) continue;
        // (beside the counter: clear of the sets already on the floor before it)
        if (zi && L.pieces.some((q) => !q.on && q.z0 < 1.2 && r[0] < q.rect[2] + AI && r[2] > q.rect[0] - AI && r[1] < q.rect[3] + AI && r[3] > q.rect[1] - AI)) continue;
        const grp = 'table' + zi + ':' + i + '.' + j, t = L.put(tb, x, y, 0, 0, { role: 'table', group: grp, atWindow: true });
        nT++;
        for (const [dx, dy, a] of sides) { const c = chair(), dd = T.mismatch ? dOf(c) : d; out.targets.push(...seatTargets(L.put(c, x + dx * dd, y + dy * dd, a, 0, { role: 'chair', group: grp }), 'a chair')); }
        dress(t, grp);
      }
    });
    // (a floor the grid left bare, a counter and a window ledge taking its depth: two-tops along the side walls, the
    // chairs fore and aft, clear of the way in and of everything standing)
    if (nT < 2 && T.max !== 0 && L.pieces.filter((q) => q.role === 'booth').length <= (kind === 'kissaten' ? 4 : 0) && !L.pieces.some((q) => q.role === 'banquette' || q.role === 'communal table')) {
      const cd = Math.max(tw, cf2.mx[0] - cf2.mn[0]), len = setW - 0.1, end = Math.min(D - 0.3, ...L.pieces.filter((q) => q.role === 'counter').map((q) => (side ? D - 0.9 : q.rect[1] - 0.95)));
      for (const right of [door.x < W / 2, door.x >= W / 2]) for (let y = 0.35, got = 0; y + len <= end && got < 3 && nT < 6; ) {
        const x = right ? W - 0.08 - cd / 2 : 0.08 + cd / 2, r = [x - cd / 2 - (right ? 0.75 : 0), y - 0.25, x + cd / 2 + (right ? 0 : 0.75), y + len + 0.25];
        // (the set itself off the door's way; the aisle beside it may be the way in)
        if ((x + cd / 2 > door.x - door.w / 2 - 0.15 && x - cd / 2 < door.x + door.w / 2 + 0.15 && r[1] < 1.5) || L.pieces.some((q) => !q.on && !q.flat && q.z0 < 1.5 && q.rect[0] < r[2] && q.rect[2] > r[0] && q.rect[1] < r[3] && q.rect[3] > r[1])) { y += 0.1; continue; }
        const grp = 'walltable' + (right ? 'R' : 'L') + got, yc = y + len / 2, t = L.put(tb, x, yc, 0, 0, { role: 'table', group: grp }); nT++; got++;
        for (const [dy, a] of [[-1, Math.PI], [1, 0]]) { const c = chair(), dd = T.mismatch ? dOf(c) : d; out.targets.push(...seatTargets(L.put(c, x, yc + dy * dd, a, 0, { role: 'chair', group: grp }), 'a chair')); }
        dress(t, grp); y += len + 0.35;
      }
    }
    // the menu board over the back line on its wall
    const mb = L.roll('walldecor', 'cafe', { kind: ['menuboard'] }, { w: Math.min(1.9, mbAt ? mbAt.w : 1) }), mfp = L.fp(mb);
    if (mbAt && H - 0.15 - (mfp.mx[2] - mfp.mn[2]) > bl.topH + 0.55) {
      const n = [Math.sin(mbAt.a), -Math.cos(mbAt.a)], bx = mbAt.x + n[0] * mfp.mx[1], by = mbAt.y + n[1] * mfp.mx[1], br = rectOf(mfp.mn, mfp.mx, bx, by, mbAt.a), top = H - 0.15 - mfp.mx[2]; let z = Math.min(top, 1.75);
      // (over a cup shelf on the back line; no board where the ceiling leaves it no wall)
      for (const q of L.pieces) if (q.role === 'cup shelf' && q.rect[0] < br[2] + 0.02 && q.rect[2] > br[0] - 0.02 && q.rect[1] < br[3] && q.rect[3] > br[1] && q.z1 + 0.04 > z + mfp.mn[2]) z = q.z1 + 0.04 - mfp.mn[2];
      if (z <= top + 1e-6) L.put(mb, bx, by, mbAt.a, z, { role: 'menu board' });
    }
    // the kind's pendants down the serving run (its one accent light; none where the room's own
    // light is the look, a donut shop's battens, a tea room's chandeliers)
    if (V.accent !== false) {
      const lamp = L.roll('ceiling', 'cafe', Object.assign({ kind: ['pendant'] }, V.lampFix || {}), { h: Math.min(1.2, H - 2.15) }), lfp = L.fp(lamp);
      if (H - lfp.mx[2] >= 2.14) {
        const len = ext[1] - ext[0], nL = Math.max(2, Math.round(len / 1.1)), mid = side ? (Math.min(...runP.map((p) => p.rect[0])) + Math.max(...runP.map((p) => p.rect[2]))) / 2 : (Math.min(...runP.map((p) => p.rect[1])) + Math.max(...runP.map((p) => p.rect[3]))) / 2;
        for (let i = 0; i < nL; i++) { const u = ext[0] + (len * (i + 0.5)) / nL; L.put(lamp, side ? mid : u, side ? u : mid, 0, H - lfp.mx[2], { role: 'lamp' }); }
      }
    }
    out.doors = [{ x: kitchenAt === 'right' ? W - 0.65 - dE : 0.65 + dE, w: 0.9, wall: 'back', kind: 'kitchen' }];
    if (room.hasBack) out.restroom = { x: kitchenAt === 'right' ? 0.6 : W - 0.6, side: kitchenAt === 'right' ? 'left' : 'right' };
    // the bare walls, by the kind (I.VENUES.cafe fill): the condiment station, armchairs, a wood
    // shelf of beans and mugs to sell, the bottled-drinks cooler, a bakery's bread shelves, a
    // kissaten's magazine rack, plants; then framed prints and a clock
    const FILL = {
      condiment: { make: one(L, 'station', 'cafe', { kind: ['condiment'] }), role: 'condiment station', max: 1 },
      armchairs: { make: same(L, 'lounge', 'lounge', { kind: ['club'], cover: ['fabric', 'leather'] }), role: 'armchair', seat: true, max: V.armchairs || 2, repeat: true },
      beans: { make: shelfRun(L, null, { frame: ['wood'], back: ['solid'], goods: ['packaged', 'gifts'], strip: ['none'], topper: ['none'] }), role: 'retail shelves', max: 2 },
      cooler: { make: one(L, 'cooler', 'cafe', { kind: ['upright'], goods: ['drinks'] }, { units: 1.5 }), role: 'drinks cooler', max: V.coolers || 1 },
      bread: { make: shelfRun(L, null, { frame: ['wood'], back: ['solid'], goods: ['bread'], strip: ['none'], topper: ['none'] }), role: 'bread shelves', max: 4, repeat: true },
      displays: { make: one(L, 'shelving', null, { kind: ['stepped'], frame: ['wood'], goods: ['bread'] }, { bays: 1.5 }), role: 'bread display', max: 2 },
      ledge: { make: (w) => (w >= 1.22 ? L.roll('fixture', 'bar', null, { w: Math.max(1.2, Math.min(3.0, w - 0.02)) }) : null), role: 'drink rail', stand: true, shrink: true, max: 2, aisle: 0.9 },
      magazines: { make: one(L, 'shelving', null, { kind: ['magazine'], frame: ['wood'], goods: ['magazines'] }, { bays: 1.5 }), role: 'magazine rack', max: 1 },
      hutch: { make: one(L, 'station', 'cafe', { kind: ['server'], hutch: ['shelf'], finish: ['wood'] }), role: 'server station', max: 1 },
      freezer: { make: one(L, 'cooler', 'grocery', { kind: ['chest'], goods: ['frozen'] }), role: 'freezer', max: 1 },
      bench: { make: same(L, 'lounge', null, { kind: ['bench'], back: ['slat'], cover: ['fabric'] }), role: 'bench', seat: true, max: 2 },
      plant: { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 3 },
    };
    out.fill = { floor: (V.fill || ['beans', 'cooler', 'plant']).map((k) => FILL[k]), decor: { style: 'cafe', fix: { kind: ['frame', 'clock'] } } };
    out.floor = L.roll('floor', 'cafe', V.floorFix || null);
    const walls = V.walls || [0xf2ece0, 0xe4dccc, 0x3a3a38, 0xd8e0d8];
    out.wall = walls[Math.floor(R() * walls.length)];
    return out;
  };


  // The bank: the banking hall (INTERIORS_GUIDE.md 4, Bank branch: public, controlled, restricted).
  // The teller line across the back of the hall from the vault's side wall (classic: panelled under a
  // brass grille, velvet ropes; modern: open or behind glass, belt stanchions), the tellers' aisle
  // behind it; the queue's stanchions before it, the check-writing stand in the middle of the hall, a
  // banker's desk or two down the side wall, the lobby ATM; terrazzo or marble. With a back zone deep
  // enough (K.BANK_BACK) the teller area is shut off: a glass partition from the line's end to the
  // back wall, the tellers' own door in that wall into the staff's work strip behind, and the vault
  // behind that strip (bankBack): its door is never in the customers' sight. Without one, a way round
  // the line's far end and the cash in the back office's safe.
  RECIPES.bank = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] };
    const classic = R() < 0.5, st = classic ? 'classic' : 'modern';
    // (one palette for the branch: the line, pods, check desk, stanchions, desks all one wood and one
    // stone, the ropes or belts one color: INTERIORS_GUIDE.md 1.7d, 1.7h)
    L.paint = {
      wood: pick(classic ? [0x4a3426, 0x6a4a32, 0x5a3a28] : [0x6a4a32, 0x8a6a4a, 0xc8b8a0, 0xa88a64], R),
      stone: pick(classic ? [0x5a5a5c, 0x2e2e30, 0xd8d0c4, 0x6a5a4e] : [0xd8d0c4, 0x5a5a5c, 0xe8e4dc, 0x2e2e30], R),
      belt: pick([0x1e2a4a, 0x8a1e22, 0x1a1a1c], R),
    };
    // (the vault opposite the front door; a building's back door (room.backAt) on the other side of it)
    // (a door near the middle: the vault on either side, the branch's own plan)
    const vSide = room.backAt != null ? (room.backAt < W / 2 ? 'right' : 'left') : Math.abs(door.x - W / 2) < 0.2 * W ? (R() < 0.5 ? 'left' : 'right') : door.x < W / 2 ? 'right' : 'left', vL = vSide === 'left';
    // the vault (with a back zone): its inner width, its door's piece (as wide as fits, a little
    // narrower than the room), the door's middle
    let vd = null, vw = 0, vx = 0;
    const aisle = 1.25;
    if (room.hasBack && (room.backD || 0) >= K.BANK_BACK - 0.01 && W >= 6.6 && H >= 2.6) {
      vw = +Math.max(2.6, Math.min(3.4, 0.3 * W)).toFixed(3);
      vd = L.roll('vault', 'bank', { kind: ['door'], metal: classic ? ['brass'] : ['steel'] }, { w: Math.min(2.6, vw - 0.1), h: Math.min(2.8, H - 0.12) });
      vx = vL ? vw / 2 : W - vw / 2;
    }
    // the teller line: from the vault's side wall (or the far wall), its other end shut off (with a
    // vault) or a way of a metre round it
    const pod0 = classic ? null : L.roll('bank', st, { kind: ['pod'] }, { w: 1.3 + 0.3 * R() }), podW = pod0 ? widthOf(L, pod0) : 0;
    // (one way of serving per branch, never two: a modern branch is either a teller line or a row of
    // universal bankers' pods with their cash recyclers, the line gone; more often pods where the
    // drive-up has its ATM out front, the cash work done outside)
    // the drive-up booth (DRIVE_THRU_PLAN.md, inside = outside): the lot's drive-up window on a side
    // wall (K.drivePlan: 1.0 m before the hall's back) is the teller's, in a booth BW wide at that
    // wall. On the vault's side (bSame) the line starts past it and the booth opens off the tellers'
    // aisle; on the far side, with a vault, the booth is a room of its own past the teller partition,
    // its door from the back office (bankBack); without one the line runs to it and no way round
    const dwin = W >= 7 ? (room.windows || []).find((w) => w.drive === 'bank' && (w.wall === 'left' || w.wall === 'right')) : null;
    const BW = 1.7, dR = !!dwin && dwin.wall === 'right', bSame = !!dwin && dR === !vL;
    const bCut = !dwin ? 0 : bSame || vd ? BW : BW - 1.0;
    // (with a vault, room past its end for the partition and the office door beside it)
    let tlLen = Math.max(1.6, Math.min(7.5, W - (vd ? 1.6 : 1.05) - 0.3 - bCut, 1.5 * Math.max(2, Math.round((W - 1.1) / 2.2))));
    // (a wide hall: the line kept to its side, the bankers' private offices and their aisle down the
    // other, 3.3 + 1.2 m, the usual branch: INTERIORS_GUIDE.md 4)
    if (W >= 10) tlLen = Math.max(3.0, Math.min(tlLen, W - 0.3 - 4.5 - 0.2));
    const podN = pod0 ? Math.min(5, Math.floor((tlLen + 0.6) / (podW + 0.6))) : 0;
    const podMode = podN >= 2 && R() < (dwin && dwin.atm ? 0.6 : 0.35);
    // (30 cm off its wall: clear of a side window's glass)
    const tOff = bSame ? BW + 0.05 : 0.3;
    let teller, tW;
    if (podMode) {
      // the pods in a row where the line would stand, 0.6 m between them, the bankers in behind
      const f = L.fp(pod0), run = podN * podW + (podN - 1) * 0.6, x0 = vL ? tOff : W - tOff - run, y = D - aisle - f.mx[1];
      const ps = [];
      for (let i = 0; i < podN; i++) {
        const p = L.put(pod0, x0 + podW / 2 + i * (podW + 0.6), y, 0, 0, { role: 'banker pod', group: 'pods' });
        ps.push(p);
        out.targets.push({ what: 'a banker pod', p: before(p, 0.5), r: 0.35 });
      }
      teller = { rect: [ps[0].rect[0], Math.min(...ps.map((p) => p.rect[1])), ps[ps.length - 1].rect[2], Math.max(...ps.map((p) => p.rect[3]))] };
      tW = run;
    } else {
      const tl = L.roll('bank', st, { kind: ['teller'], screen: classic ? ['grille'] : ['none', 'glass'] }, { w: tlLen }), tf = L.fp(tl);
      tW = tf.mx[0] - tf.mn[0];
      teller = L.put(tl, vL ? tOff + tW / 2 : W - tOff - tW / 2, D - aisle - tf.mx[1], 0, 0, { role: 'teller line' });
    }
    out.staff = [[teller.rect[0] - 0.3, teller.rect[1], teller.rect[2] + 0.3, D]];
    const tc = (teller.rect[0] + teller.rect[2]) / 2;
    if (!podMode) out.targets.push({ what: 'the teller windows', p: [tc, teller.rect[1] - 0.45], r: 0.35 });
    out.targets.push({ what: podMode ? "the bankers' side of the pods" : "the tellers' aisle", p: [vL ? teller.rect[2] - 0.4 : teller.rect[0] + 0.4, teller.rect[3] + 0.45], r: 0.3 });
    // (with a vault: the teller area shut off from the hall, a glass partition from the line's end to
    // the back wall; the tellers come and go by their own door behind the line)
    if (vd) {
      const run = D - teller.rect[1], n = Math.ceil((run - 0.01) / 2.4), pw = run / n;
      const gs = L.roll('partition', 'bank', { kind: ['glasswall'] }, { w: pw - 0.004, h: Math.min(2.1, H - 0.3) }), gd = L.fp(gs).mx[1] - L.fp(gs).mn[1];
      const gx = vL ? teller.rect[2] + gd / 2 + 0.005 : teller.rect[0] - gd / 2 - 0.005;
      for (let i = 0; i < n; i++) L.put(gs, gx, teller.rect[1] + pw / 2 + i * pw, Math.PI / 2, 0, { role: 'teller partition', group: 'tellerwall' });
      out.tellers = { x0: teller.rect[0], x1: teller.rect[2], end: vL ? gx + gd / 2 : gx - gd / 2 };
    }
    // the booth: its glass, the window unit at the window, a tube terminal per remote lane before it
    // along the wall (the lanes past the window lane, less the drive-up ATM's)
    if (dwin) {
      const sw = sideWall(W, dR), xi = sw.wx + sw.inX * BW, nT = Math.max(0, (dwin.lanes || 1) - 1 - (dwin.atm ? 1 : 0));
      const tube = nT ? L.roll('bank', 'bank', { kind: ['tube'] }, { h: H }) : null, tbf = tube ? L.fp(tube) : null, tbW = tube ? tbf.mx[0] - tbf.mn[0] : 0;
      const yA = dwin.a - 0.06 - (nT ? 0.05 + nT * (tbW + 0.04) : 0) - 0.15;
      const y0b = Math.min(teller.rect[1], yA), yb0 = y0b < teller.rect[1] - 0.01 ? Math.min(y0b, teller.rect[1] - 0.9) : teller.rect[1];
      const gs = (len) => L.roll('partition', 'bank', { kind: ['glasswall'] }, { w: len - 0.004, h: Math.min(2.1, H - 0.3) });
      const gd0 = L.fp(gs(1.2)), gd = gd0.mx[1] - gd0.mn[1];
      // (a run of glass panels from a to b: along x at y, or along y at x)
      const run = (a, b, at, alongY) => {
        const len = Math.abs(b - a);
        if (len < 0.85) return;
        const n = Math.ceil((len - 0.01) / 2.4), pw = len / n, g = gs(Math.max(0.9, pw));
        for (let i = 0; i < n; i++) { const c = Math.min(a, b) + pw * (i + 0.5); L.put(g, alongY ? at : c, alongY ? c : at, alongY ? Math.PI / 2 : 0, 0, { role: 'drive-up booth glass', group: 'boothwall' }); }
      };
      // (its front across from the wall, its outer face on the booth's edge; its side from there back
      // to the line's front (on the vault's side), or to the hall's back (a room of its own))
      run(sw.wx, xi, yb0 + gd / 2, false);
      if (bSame) { if (yb0 < teller.rect[1] - 0.01) run(yb0, teller.rect[1], xi - sw.inX * gd / 2, true); }
      else if (vd) run(yb0, D, xi - sw.inX * gd / 2, true);
      else if (yb0 < teller.rect[1] - 0.01) run(yb0, teller.rect[1], xi - sw.inX * gd / 2, true);
      const yc = (dwin.a + dwin.b) / 2, wu = L.roll('drivewindow', 'bank', null, { w: dwin.b - dwin.a + 0.12, d: 0.55, h: Math.min(H - 0.1, dwin.head + 0.06) });
      wu.sill = dwin.sill;
      const wf = L.fp(wu), uD = wf.mx[1] - wf.mn[1];
      L.put(wu, sw.at(wf.mx[1], 0), yc, sw.a, 0, { role: 'drive-up window', atWindow: true });
      for (let k = 0; k < nT; k++) L.put(tube, sw.at(tbf.mx[1], 0.02), dwin.a - 0.06 - 0.05 - tbW / 2 - k * (tbW + 0.04), sw.a, 0, { role: 'tube terminal' });
      out.targets.push({ what: 'the drive-up window', p: [sw.wx + sw.inX * (uD + 0.45), yc], r: 0.3 });
      out.staff.push([Math.min(sw.wx, xi), yb0, Math.max(sw.wx, xi), D]);
      out.booth = { x0: +Math.min(sw.wx, xi).toFixed(3), x1: +Math.max(sw.wx, xi).toFixed(3), y0: +yb0.toFixed(3), own: !bSame && !!vd, unit: uD, terminals: nT };
    }
    // the queue: a run of stanchions a metre before the line
    // (none before pods: their customers wait seated, called up by name)
    const sq = L.roll('bank', st, { kind: ['stanchion'] }, { w: Math.min(3.0, Math.max(1.2, tW * 0.45)) }), sf = L.fp(sq);
    const qY = teller.rect[1] - 1.0 - sf.mx[1];
    if (!podMode && qY - (sf.mx[1] - sf.mn[1]) / 2 > 1.6) L.put(sq, tc, qY, 0, 0, { role: 'stanchions' });
    // (a deep hall: the queue doubles back, a second run a metre before the first, so it uses the
    // floor before the line as a real one does: INTERIORS_GUIDE.md 1.7c)
    const serp = !podMode && qY - 1.0 - (sf.mx[1] - sf.mn[1]) / 2 > 4.5 && tW >= 3.0 && R() < 0.75;
    if (serp) L.put(sq, tc + (tc > W / 2 ? -0.6 : 0.6), qY - 1.0, 0, 0, { role: 'stanchions' });
    // the hall before the queue: the check-writing stand in its middle, clear of the way in
    const hallY1 = teller.rect[1] - 1.6 - (serp ? 1.0 : 0);
    const cd = L.roll('bank', st, { kind: ['checkdesk'] }), cf = L.fp(cd), cdW = cf.mx[0] - cf.mn[0], cdD = cf.mx[1] - cf.mn[1];
    let cdx = W / 2;
    if (Math.abs(cdx - door.x) < cdW / 2 + door.w / 2 + 0.6) cdx = door.x < W / 2 ? Math.min(W - 1.0 - cdW / 2, door.x + door.w / 2 + 0.6 + cdW / 2) : Math.max(1.0 + cdW / 2, door.x - door.w / 2 - 0.6 - cdW / 2);
    // (an island in the middle of the hall, or a ledge with its back to the front wall between the
    // door and the vault's side, where the windows light it)
    const lx0 = vL ? 1.4 : door.x + door.w / 2 + 0.8, lx1 = vL ? door.x - door.w / 2 - 0.8 : W - 1.4;
    const lx = (lx0 + lx1) / 2, lWin = (room.windows || []).some((w) => w.wall === 'front' && w.b > lx - cdW / 2 - 0.1 && w.a < lx + cdW / 2 + 0.1);
    if (R() < 0.4 && !lWin && lx1 - lx0 >= cdW && hallY1 - cdD > 2.2) {
      const c = L.put(cd, lx, 0.08 + cdD / 2, 0, 0, { role: 'check desk' });
      out.checkDesk = c;
      out.targets.push({ what: 'the check desk', p: [lx, c.rect[3] + 0.4], r: 0.35 });
    } else if (hallY1 - 1.9 >= cdD) {
      const cy = Math.max(1.4 + cdD / 2, Math.min(hallY1 - 0.95 - cdD / 2, hallY1 / 2));
      const c = L.put(cd, cdx, cy, 0, 0, { role: 'check desk' });
      out.checkDesk = c;
      out.targets.push({ what: 'the check desk', p: [cdx, c.rect[1] - 0.4], r: 0.35 });
    }
    // (pods: where a line's queue would stand, the waiting group, a low table between two pairs of
    // the hall's armchairs, the customers called up from it)
    const arm = same(L, 'lounge', 'lobby', { kind: ['club'] });
    if (podMode) {
      const ct = L.roll('table', null, { shape: ['rectangle'], height: ['coffee'] }), ctf = L.fp(ct), ctW = ctf.mx[0] - ctf.mn[0], ctD = ctf.mx[1] - ctf.mn[1];
      const ch = arm(), chf = L.fp(ch), chD = chf.mx[1] - chf.mn[1], chW = chf.mx[0] - chf.mn[0];
      // (a wide row of pods: two groups, side by side)
      const gw = Math.max(ctW, 2 * chW + 0.1), two = tW >= 2 * gw + 2.4;
      const gy = teller.rect[1] - 1.4 - chD - ctD / 2;
      for (const off of two ? [-(gw / 2 + 0.6), gw / 2 + 0.6] : [0]) {
      const gx = Math.max(1.2 + chW, Math.min(W - 1.2 - chW, (tc + W / 2) / 2 + off)), grp = 'waiting' + off;
      const n0 = L.pieces.length;
      if (gy - ctD / 2 - chD > 1.6) {
        L.put(ct, gx, gy, 0, 0, { role: 'coffee table', group: grp });
        for (const sd of [-1, 1]) for (const dx of [-1, 1]) {
          L.put(ch, gx + dx * (chW / 2 + 0.05), gy + sd * (ctD / 2 + 0.12 + chD / 2), sd > 0 ? Math.PI : 0, 0, { role: 'armchair', group: grp });
        }
        const mine = L.pieces.slice(n0), clash = mine.some((p) => L.pieces.slice(0, n0).some((q) => !q.on && !q.flat && q.z0 < 1.5 && Math.min(p.rect[2], q.rect[2] + 0.9) - Math.max(p.rect[0], q.rect[0] - 0.9) > 0 && Math.min(p.rect[3], q.rect[3] + 0.9) - Math.max(p.rect[1], q.rect[1] - 0.9) > 0));
        if (clash) L.pieces.length = n0;
        else for (const c of mine.filter((p) => p.role === 'armchair')) out.targets.push(...seatTargets(c, 'a chair'));
      }
      }
    }
    // a banker's desk or two down the wall on the door's side (the banker between desk and wall, a
    // chair for the customer across it), when the door is far enough off that wall
    const dWall = vL ? W : 0, inX = vL ? -1 : 1;
    let officeRun = null;
    {
      const dk = L.roll('office', 'office', { kind: ['desk'], desk: ['laminate'], gear: ['monitor'] }, { w: 1.4, d: 0.7 }), df = L.fp(dk), dD = df.mx[1] - df.mn[1], dLen = df.mx[0] - df.mn[0];
      let dkI = 0;
      const tcS = L.roll('office', 'office', { kind: ['taskchair'] }), gc = L.roll('chair', 'office', { kind: ['side-chair'] });
      const gcf = L.fp(gc);
      // (from the front, or past the front door's way in when the door is near this wall)
      const y0 = Math.abs(door.x - dWall) > 3.4 ? 0.6 : 2.4;
      // (a hall with room for them: the bankers in private offices down that wall, glass-fronted, a
      // doorway at each office's front end; a banker's desk is an office in most branches, the open
      // desks only past the last office: INTERIORS_GUIDE.md 1.7c)
      // (past the way in, 2.4 m, when the front door is near that wall)
      const OD = 3.3, OW = 2.8, gh = Math.min(2.1, H - 0.3), offices = [], oy0 = Math.abs(door.x - dWall) > OD + door.w / 2 + 0.9 ? y0 : 2.4;
      const near = (p, q, m) => Math.min(p.rect[2], q.rect[2] + m) - Math.max(p.rect[0], q.rect[0] - m) > 0 && Math.min(p.rect[3], q.rect[3] + m) - Math.max(p.rect[1], q.rect[1] - m) > 0;
      // (beside the teller line, when its end (or its partition) leaves the offices and an aisle of
      // 1.2 m clear: up to the line's front; else only up to the queue)
      const tEnd = out.tellers ? out.tellers.end : vL ? teller.rect[2] : teller.rect[0], yMax = Math.abs(dWall - tEnd) >= OD + 1.2 ? teller.rect[1] - 0.2 : hallY1;
      // (an office run down wall wx (ix: the way in from it), from ys to ye, a try every 0.2 m)
      // (some branches open plan: the bankers' desks out in the hall, no glass offices)
      const openPlan = R() < 0.3;
      officeRun = (wx, ix, ys, ye, tag) => {
        const got = [];
        if (openPlan || W - OD < 6.5 || ye - ys < OW) return got;
        const gF = L.roll('partition', 'bank', { kind: ['glasswall'] }, { w: OW - 1.0 - 0.004, h: gh }), gd = L.fp(gF).mx[1] - L.fp(gF).mn[1];
        const sl = (OD - 0.05 - gd - 0.01) / 2, gS = Object.assign({}, gF, { w: sl - 0.004 }); L.n++; // (one glass, one paint)
        let wallAt = null;
        for (let ya = ys; got.length < 3 && ya + OW <= ye + 1e-6; ) {
          const yb = ya + OW, ym = (ya + yb) / 2, grp = 'office' + tag + got.length, n0 = L.pieces.length;
          // (its glass meets the wall between the windows, never across one)
          const wn = wx === 0 ? 'left' : 'right', hits = (y0, y1) => (room.windows || []).some((w) => w.wall === wn && y1 > w.a - 0.05 && y0 < w.b + 0.05);
          if ((wallAt !== ya && hits(ya, ya + 0.2)) || hits(yb - 0.2, yb)) { wallAt = null; ya += 0.2; continue; }
          const side = (yy) => { for (let j = 0; j < 2; j++) L.put(gS, wx + ix * (0.05 + sl * (j + 0.5)), yy + (yy === ya ? gd / 2 : -gd / 2), 0, 0, { role: 'office glass', group: grp }); };
          if (wallAt !== ya) side(ya);
          side(yb);
          // (the front: glass from the doorway (1.0 m, at the end toward the street) to the far side)
          L.put(gF, wx + ix * (OD - gd / 2), (ya + 1.0 + yb) / 2, Math.PI / 2, 0, { role: 'office glass', group: grp });
          L.put(stocked(L, dk, ++dkI), wx + ix * (0.05 + 0.85 + dD / 2), ym, Math.atan2(ix, 0) + Math.PI, 0, { role: 'banker desk', group: grp });
          L.put(tcS, wx + ix * (0.05 + 0.38), ym, Math.atan2(-ix, 0) + Math.PI, 0, { role: 'banker chair', group: grp });
          const gx = wx + ix * (0.05 + 0.85 + dD + 0.12 + gcf.mx[1]), gs2 = [];
          for (const dy of [-0.38, 0.38]) gs2.push(L.put(gc, gx, ym + dy, Math.atan2(-ix, 0), 0, { role: 'guest chair', group: grp }));
          const mine = L.pieces.slice(n0), others = L.pieces.slice(0, n0).filter((q) => !q.on && !q.flat && q.z0 < 1.5 && !(q.group && q.group.startsWith('office' + tag)));
          if (mine.some((p) => others.some((q) => near(p, q, 0.9)))) { L.pieces.length = n0; wallAt = null; ya += 0.2; continue; }
          wallAt = yb;
          got.push([ya, yb]);
          for (const g of gs2) out.targets.push(...seatTargets(g, 'a chair'));
          ya = yb;
        }
        return got;
      };
      offices.push(...officeRun(dWall, inX, oy0, yMax, 'd'));
      // (the open desks: past the last office, or all of them with none)
      // (open plan: the desks the offices would have held out in the hall, more of them)
      const yo = offices.length ? offices[offices.length - 1][1] + 1.0 : y0, n = Math.min(openPlan ? 6 : 3, Math.floor((hallY1 - yo + 0.4) / (dLen + 1.0)));
      for (let i = 0; i < n; i++) {
        const y = yo + dLen / 2 + i * (dLen + 1.0), grp = 'banker' + i;
        // (the desk's front, where its user sits, toward the wall)
        const deskX = dWall + inX * (0.05 + 0.85 + dD / 2);
        const n0 = L.pieces.length;
        L.put(stocked(L, dk, ++dkI), deskX, y, Math.atan2(inX, 0) + Math.PI, 0, { role: 'banker desk', group: grp });
        L.put(tcS, dWall + inX * (0.05 + 0.38), y, Math.atan2(-inX, 0) + Math.PI, 0, { role: 'banker chair', group: grp });
        const gx = dWall + inX * (0.05 + 0.85 + dD + 0.12 + gcf.mx[1]);
        const g = L.put(gc, gx, y, Math.atan2(-inX, 0), 0, { role: 'guest chair', group: grp });
        // (not crowding the check desk: an aisle of 0.9 m kept round it, or the set is left out)
        // (nor the drive-up booth's glass)
        const k = out.checkDesk && out.checkDesk.rect, bk = out.booth && [out.booth.x0, out.booth.y0, out.booth.x1, D];
        const crowds = (k2) => k2 && L.pieces.slice(n0).some((p) => Math.min(p.rect[2], k2[2] + 0.9) - Math.max(p.rect[0], k2[0] - 0.9) > 0 && Math.min(p.rect[3], k2[3] + 0.9) - Math.max(p.rect[1], k2[1] - 0.9) > 0);
        if (crowds(k) || crowds(bk)) { L.pieces.length = n0; continue; }
        out.targets.push(...seatTargets(g, 'a chair'));
      }
      // (a wide hall: a second column of banker's sets beyond the first, an aisle of 1.1 m between,
      // each kept only clear of everything by 0.9 m)
      const T = offices.length ? OD + 1.1 : 0.05 + 0.85 + dD + 0.12 + 2 * gcf.mx[1] + 1.1, n2 = Math.min(openPlan ? 6 : 3, Math.floor((hallY1 - y0 + 0.4) / (dLen + 1.0)));
      if (W >= 12 || (openPlan && W >= 10)) for (let i = 0; i < n2; i++) {
        const y = y0 + dLen / 2 + i * (dLen + 1.0), grp = 'banker2-' + i, n0 = L.pieces.length;
        L.put(stocked(L, dk, ++dkI), dWall + inX * (T + 0.85 + dD / 2), y, Math.atan2(inX, 0) + Math.PI, 0, { role: 'banker desk', group: grp });
        L.put(tcS, dWall + inX * (T + 0.38), y, Math.atan2(-inX, 0) + Math.PI, 0, { role: 'banker chair', group: grp });
        const g = L.put(gc, dWall + inX * (T + 0.85 + dD + 0.12 + gcf.mx[1]), y, Math.atan2(-inX, 0), 0, { role: 'guest chair', group: grp });
        const mine = L.pieces.slice(n0), others = L.pieces.slice(0, n0).filter((q) => !q.on && !q.flat && q.z0 < 1.5);
        const far = (q) => q.group && q.group.startsWith('banker') ? 0.45 : 0.9;
        if (mine.some((p) => p.rect[3] > hallY1 + 0.6 || p.rect[0] < 0.6 || p.rect[2] > W - 0.6 || others.some((q) => near(p, q, far(q))))) { L.pieces.length = n0; continue; }
        out.targets.push(...seatTargets(g, 'a chair'));
      }
    }
    // the lobby ATM on the vault's side wall, near the front
    const atm = L.roll('kiosk', 'bank', { kind: ['atm-lobby'] }), af = L.fp(atm), aD = af.mx[1] - af.mn[1], aW = af.mx[0] - af.mn[0];
    let coinY = 0.6;
    if (hallY1 > aW + 1.2 && Math.abs(door.x - (vL ? 0 : W)) > 1.6) { L.put(atm, vL ? 0.05 + aD / 2 : W - 0.05 - aD / 2, 0.6 + aW / 2, Math.atan2(vL ? 1 : -1, 0), 0, { role: 'ATM' }); coinY += aW + 0.3; }
    // the coin counter beside it, its back to the same wall (most banks keep one in the lobby)
    if (R() < 0.75 && Math.abs(door.x - (vL ? 0 : W)) > 1.6) {
      const cc = L.roll('bank', st, { kind: ['coin'] }), ccf = L.fp(cc), ccW = ccf.mx[0] - ccf.mn[0];
      if (coinY + ccW + 1.0 < hallY1) {
        const p = L.put(cc, vL ? ccf.mx[1] + 0.05 : W - 0.05 - ccf.mx[1], coinY + ccW / 2, Math.atan2(vL ? 1 : -1, 0), 0, { role: 'coin counter' });
        // (1.0 m clear before it, else none)
        const fr = vL ? [p.rect[2], p.rect[1] - 0.1, p.rect[2] + 1.0, p.rect[3] + 0.1] : [p.rect[0] - 1.0, p.rect[1] - 0.1, p.rect[0], p.rect[3] + 0.1];
        if (L.pieces.some((q) => q !== p && !q.on && !q.flat && q.z0 < 1.5 && q.rect[0] < fr[2] && q.rect[2] > fr[0] && q.rect[1] < fr[3] && q.rect[3] > fr[1])) L.pieces.pop();
        else out.targets.push({ what: 'the coin counter', p: before(p, 0.5), r: 0.3 });
      }
    }
    // (a wide hall: more bankers' offices down the vault's side wall, past the ATM and the coin
    // counter, up to the queue)
    if (officeRun) {
      const vw2 = vL ? 0 : W, oys = Math.abs(door.x - vw2) > 3.3 + door.w / 2 + 0.9 ? 0.6 : 2.4;
      officeRun(vw2, vL ? 1 : -1, oys, hallY1, 'v');
    }
    // the clock over the tellers on the back wall, past the vault
    const ck = L.roll('walldecor', null, { kind: ['clock'] }), kf = L.fp(ck);
    const ckX = tc;
    if (H - 0.2 - kf.mx[2] >= 2.2) L.put(ck, ckX, D - kf.mx[1], 0, Math.min(H - 0.2 - kf.mx[2], 2.4), { role: 'clock' });
    // (the bank's own signs, one color a branch: its rates beside the clock, its loans in frames on the bare walls)
    const nS = L.n; L.n += 5000; const bs0 = L.roll('banksign', 'lobby', { kind: ['rates'] }); L.n = nS; let ads = bs0.colors.seed % 5, nB = 0;
    const bankSign = (kind) => { const n0 = L.n; L.n += 6000 + 7 * nB++; const s = L.roll('banksign', 'lobby', { kind: [kind], ad: [ads++ % 5] }); L.n = n0; s.colors = Object.assign({}, bs0.colors, { seed: s.colors.seed }); return s; };
    if (tW >= 3 && H >= 2.9) { const f = L.fp(bs0), z = Math.min(H - 0.3 - f.mx[2], 2.05); L.put(bs0, tc + (vL ? -1.15 : 1.15), D - 0.002 - f.mx[1], 0, z, { role: 'wall sign' }); }
    // the doors: the vault (bankBack lays it out), the office's door past the teller partition (the
    // staff's, kept locked in a real branch); with no back zone a staff door on the back wall
    if (vd) {
      out.vault = { side: vSide, w: vw, x: +vx.toFixed(3), door: vd };
      out.doors = [{ x: vL ? out.tellers.end + 0.65 : out.tellers.end - 0.65, w: 0.9, wall: 'back', kind: 'office' }];
    } else out.doors = [{ x: vL ? 0.65 : W - 0.65, w: 0.9, wall: 'back', kind: 'office' }];
    // the middle of a big hall: where the floor stands open, places to wait on a rug: armchairs two and two over a low
    // table, else a pair of them side on; 1.05 m clear all round, the way in from the door kept (their own numbers, so
    // nothing else here rolls differently)
    {
      const n0 = L.n; L.n += 9000; const F = MB.furnish, r2 = F.rng(hash(room.seed, 9001)), ch = arm(), f = L.fp(ch), cW = f.mx[0] - f.mn[0], cD = f.mx[1] - f.mn[1], ct = L.roll('table', null, { shape: ['square'], height: ['coffee'] }, { W: 0.62 }), tf = L.fp(ct), tW2 = tf.mx[0] - tf.mn[0], tD = tf.mx[1] - tf.mn[1];
      const gw = Math.max(tW2, 2 * cW + 0.16), gd = tD + 0.92 + 2 * cD, most = W * hallY1 > 110 ? 2 : 1, keep = [[door.x - 1.1, 0, door.x + 1.1, 2.6], ...(out.staff || [])];
      const open = (r, m) => !keep.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) && L.pieces.every((q) => q.on || q.flat || q.z0 > 1.5 || q.rect[0] > r[2] + m || q.rect[2] < r[0] - m || q.rect[1] > r[3] + m || q.rect[3] < r[1] - m);
      for (let k = 0; k < most; k++) {
        let best = null; for (const t of [0, 1]) { const w = t ? gd : gw, d = t ? gw : gd; for (let x = 1.7 + w / 2; x <= W - 1.7 - w / 2; x += 0.25) for (let y = 1.7 + d / 2; y <= teller.rect[1] - 1.5 - d / 2; y += 0.25) { const r = [x - w / 2, y - d / 2, x + w / 2, y + d / 2]; if (!open(r, 1.05)) continue; let m = 1.05; while (m < 3 && open(r, m + 0.2)) m += 0.2; const v = m - 0.12 * Math.hypot(x - W / 2, y - hallY1 / 2) + 0.05 * r2(); if (!best || v > best.v) best = { v, x, y, t }; } }
        if (!best) break; const { x, y, t } = best, a0 = t ? Math.PI / 2 : 0, c = Math.cos(a0), s = Math.sin(a0), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], group = 'middle' + k;
        L.put(L.roll('homegoods', 'home', { kind: ['rug'] }, { w: +Math.min(3, gw + 0.5).toFixed(2), d: +Math.min(2, tD + 1.3).toFixed(2) }), x, y, a0, 0, { role: 'rug', group }); L.put(ct, x, y, a0, 0, { role: 'coffee table', group });
        for (const sd of [-1, 1]) for (const dx of [-1, 1]) { const p = L.put(ch, ...at(dx * (cW / 2 + 0.08), sd * (tD / 2 + 0.46 + cD / 2)), a0 + (sd > 0 ? 0 : Math.PI), 0, { role: 'armchair', group }); out.targets.push(...seatTargets(p, 'a chair')); }
      }
      L.n = n0;
    }
    // the bare walls: the waiting sofa and armchairs, brochure stands, plants in tubs; then framed
    // prints and a clock
    out.fill = {
      floor: [
        { make: one(L, 'lounge', 'lobby', { kind: ['sofa'] }), role: 'sofa', seat: true, max: 1 },
        { make: varied(L, 'fixture', 'lobby', { kind: ['brochure'] }), role: 'brochures', max: 2 },
        { make: () => bankSign('stand'), role: 'sign stand', max: 1 },
        { make: arm, role: 'armchair', seat: true, max: 4, repeat: true },
        { make: varied(L, 'fixture', 'plant', { form: ['tree'] }), role: 'plant', max: 4 },
      ],
      // (three of its own posters for each framed print)
      decor: { fix: { kind: ['frame', 'clock'] }, make: (i) => (i % 4 === 3 ? null : bankSign('poster')) },
    };
    out.floor = L.roll('floor', 'store', { pattern: classic ? ['marble', 'terrazzo'] : ['terrazzo', 'polished-concrete', 'carpet-tile'], level: ['flush'] });
    out.wall = classic ? [0xf2ece0, 0xe8e0cc, 0xd8d0bc][Math.floor(R() * 3)] : [0xf4f4f0, 0xe4e6e8, 0xdcd8d0][Math.floor(R() * 3)];
    return out;
  };


  // a side wall's frame for the recipes below: which wall (x 0 or W), the way into the room from it
  // (inX), the turn a that puts a piece's back to that wall (its front into the room), and the x a
  // piece stands at against it (back: its footprint's back, fp.mx[1]; gap off the wall)
  // what stands on a front desk (their own numbers, so nothing else in the room rolls differently): a computer,
  // two on a long one, papers beside them, a cup of pens on the ledge. c: the desk as put
  const deskThings = (L, c) => {
    const n0 = L.n; L.n += 7000;
    const f = L.fp(c.spec), len = f.mx[0] - f.mn[0], dep = f.mx[1] - f.mn[1], cs = Math.cos(c.a), sn = Math.sin(c.a), rec = c.spec.family === 'reception', z = rec ? MB.furnish.RECEPTION_TOP + 0.002 : c.z1;
    const on = (kind, u, v, zz = z) => L.put(L.roll('homeoffice', 'modern', { kind: [kind], body: ['black'] }), c.x + cs * u - sn * v, c.y + sn * u + cs * v, c.a + Math.PI, zz, { role: 'on the desk', on: c });
    const v = rec ? 0.09 : 0, two = len >= 2.2;
    for (const u of two ? [-0.3, 0.22] : [-0.12]) on('laptop', len * u, v);
    on('papers', len * (two ? -0.04 : 0.28), rec ? 0.17 : 0.02);
    on('pencils', len * (two ? 0.42 : 0.4), rec ? -dep / 2 + 0.16 : 0.1, rec ? c.spec.height + 0.002 : z);
    L.n = n0;
    return c;
  };
  const sideWall = (W, right) => { const wx = right ? W : 0, inX = right ? -1 : 1; return { wx, inX, a: Math.atan2(inX, 0), at: (back, gap = 0.02) => wx + inX * (gap + back) }; };
  const depthOf = (L, spec) => { const f = L.fp(spec); return f.mx[1] - f.mn[1]; };
  // makers for fillRoom's lists: one piece rolled afresh each time; the same piece every time (a
  // row of matching washers); a run of wall shelving fitted to the wall left (whole bays of about
  // 0.95 m, up to four, one look all through the room)
  const one = (L, fid, style, fix, dims) => () => L.roll(fid, style, fix, dims);
  // n lengths of one counter end to end from x0, their joined ends plain and touching (a joined end
  // has no overhang, so each is stood by its own width); right: kept to the run's right end instead
  const butted = (L, ct, n, x0, y, role, right) => {
    const full = L.fp(ct), sps = [];
    for (let i = 0; i < n; i++) sps.push(Object.assign({}, ct, i > 0 ? { leftEnd: 'wall' } : {}, i < n - 1 ? { rightEnd: 'wall' } : {}));
    const wd = (sp) => L.fp(sp).mx[0] - L.fp(sp).mn[0] + 0.002;
    let x = right ? x0 + n * (full.mx[0] - full.mn[0] + 0.002) - sps.reduce((a, sp) => a + wd(sp), 0) : x0;
    return sps.map((sp) => { const p = L.put(sp, x - L.fp(sp).mn[0], y, 0, 0, { role, group: 'counter' }); x += wd(sp); return p; });
  };
  // (one bench a place: the first rolled, wherever else one stands)
  const bench = (L, style, fix) => () => L.bench0 || (L.bench0 = L.roll('lounge', style, fix));
  const same = (L, fid, style, fix, dims) => { let s0 = null; return () => s0 || (s0 = L.roll(fid, style, fix, dims)); };
  // the same piece every time, each copy with its own stock (colors.stock: what its shelves, racks
  // and pockets hold; the families draw it before their own seed): INTERIORS_GUIDE.md 1.7d
  const varied = (L, fid, style, fix, dims) => { let s0 = null, i = 0; return () => { s0 = s0 || L.roll(fid, style, fix, dims); return stocked(L, s0, ++i); }; };
  const stocked = (L, s0, i) => {
    const stock = hash(L.room.seed ^ 0x51ed, i * 7919 + (s0.colors.seed | 0)) % 1000000000, s = Object.assign({}, s0, { colors: Object.assign({}, s0.colors, { stock }) });
    // (an office's desks: a computer on nearly every one, papers only on about one in eight)
    if (s.family === 'office' && s.kind === 'desk' && s.gear !== 'none') s.gear = stock % 8 ? 'monitor' : 'papers';
    return s;
  };
  I.stocked = stocked;
  // (one shelving model a room, each run its own goods: stocked)
  const shelfRun = (L, style, fix) => {
    let s0 = null, i = 0;
    return (len) => {
      const b = Math.min(4, Math.floor((len - 0.05) / 0.95));
      if (b < 1) return null;
      s0 = s0 || L.roll('shelving', style, Object.assign({ kind: ['wall'] }, fix || {}), { bays: 4.5 });
      return stocked(L, Object.assign({}, s0, { bays: b + 0.5 }), ++i);
    };
  };
  // a bay-modular rack (js/furnish-shelving.js, family merch) fitted to a length: as few bays as its
  // kind's widest bay allows, each widened to fill it exactly (a one-bay kind as wide as it goes);
  // null when one bay at its narrowest won't go. { bays, bayW } for L.roll's dims.
  const RACK_BAY = { magazine: [0.6, 1.2], manga: [0.6, 1.0], news: [0.35, 0.6], impulse: [0.45, 0.65], filler: [0.25, 0.6] };
  const fitBays = (kind, len, maxBays = 4) => {
    const [lo, hi] = RACK_BAY[kind], one = kind === 'impulse' || kind === 'filler';
    const n = one ? 1 : Math.max(1, Math.min(maxBays, Math.ceil(len / hi - 1e-9)));
    const w = Math.floor(Math.min(hi, len / n) * 1000) / 1000;
    return w < lo ? null : { bays: n + 0.5, bayW: w };
  };
  I.fitBays = fitBays;
  // fill's maker for racks: one look all through the room, each fitted to the run left
  const rackRun = (L, style, fix, kind, dims) => {
    let s0 = null;
    return (len) => {
      const f = fitBays(kind, len - 0.03);
      if (!f) return null;
      s0 = s0 || L.roll('merch', style, Object.assign({}, fix || {}, { kind: [kind] }), dims);
      return Object.assign({}, s0, f);
    };
  };

  // the drink rail (a ledge, family fixture) along the front glass from lo to hi either side of the
  // door (the way in kept clear 0.7 m either side of it), stools before it facing the street; the y
  // the floor behind their sitters starts at, or null when none fit
  // (standing: no stools, a standing place every 0.6 m before it)
  // (one rail for the room, L.rail, cut to each length; st0: the caller's stool, else the style's:
  // INTERIORS_GUIDE.md 1.7d)
  const frontLedge = (L, room, lo, hi, out, style, standing, st0 = null) => {
    const door = room.doors[0], lg0 = L.rail || (L.rail = L.roll('fixture', 'bar', null)), lD = depthOf(L, lg0);
    st0 = st0 || L.roll('chair', style, { kind: ['stool'], height: ['bar'] });
    const sf = L.fp(st0);
    const dA = door.x - door.w / 2 - 0.7, dB = door.x + door.w / 2 + 0.7;
    let k = 0;
    for (const [a, b] of [[lo, Math.min(hi, dA)], [Math.max(lo, dB), hi]]) {
      if (b - a < 1.4) continue;
      const n = Math.ceil((b - a) / 3.6), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const lg = Object.assign({}, lg0, { w: +(w - 0.04).toFixed(3) }), lf = L.fp(lg), lw = lf.mx[0] - lf.mn[0], x = a + w * (i + 0.5), grp = 'ledge' + k++;
        const ledge = L.put(lg, x, 0.05 + lf.mx[1], Math.PI, 0, { role: 'drink rail', group: grp, atWindow: true });
        const ns = Math.floor((lw - 0.1) / 0.6);
        for (let j = 0; j < ns; j++) {
          const sx = x - lw / 2 + 0.05 + (lw - 0.1) * (j + 0.5) / ns, sy = ledge.rect[3] + 0.12 + sf.mx[1];
          if (standing) out.targets.push({ what: 'a standing place', p: [sx, sy], r: 0.3 });
          else out.targets.push(...seatTargets(L.put(st0, sx, sy, 0, 0, { role: 'stool', group: grp, atWindow: true }), 'a stool'));
        }
      }
    }
    return k ? 0.05 + lD + 0.12 + (sf.mx[1] - sf.mn[1]) + 0.85 - 0.25 : null;
  };

  // ---- venue kinds ----------------------------------------------------------------------------------
  // (the kinds, their odds and the roll live in js/interior-kinds.js, loaded with the editor: the 2D
  // roll at generation, b.interior, reads them without this catalog)
  I.VENUES = K.VENUES;
  I.venueId = K.venueId;
  I.TIERS = K.TIERS;
  I.venueOf = K.venueOf;
  I.venue = K.venue;
  I.barWall = K.barWall;

  // The bar: the back bar along the side wall away from the door, the bar itself parallel to it with
  // the bartenders' aisle (0.9 m) between, stools down its front; high tables and stools (or a pool
  // table under its lamp when the room is wide) in the rest of the room, a neon sign on the far wall,
  // pendants over the bar. Its back zone: the cellar (kegs on tap, the CO2, ice and cases) and a men's
  // and women's restroom pair (one restroom when the zone is narrow).
  RECIPES.bar = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] };
    // (glass on a wall between a and b along it, z0 to z1 up: a building's side windows, js/interiors.js
    // I.fromBuilding; the bar goes down the side without them when one has none)
    const glassOn = (wall, a, b, z0 = 0, z1 = H) => (room.windows || []).some((w) => w.wall === wall && b > w.a - 0.05 && a < w.b + 0.05 && w.head > z0 && w.sill < z1);
    // (a door near the middle: the bar down either side, the owner's choice)
    let right = Math.abs(door.x - W / 2) < 0.15 * W ? F.rng(((room.seed | 0) + 47) >>> 0)() < 0.5 : door.x < W / 2;
    if (glassOn(right ? 'right' : 'left', 0, D) && !glassOn(right ? 'left' : 'right', 0, D)) right = !right;
    const sw = sideWall(W, right), scheme = room.scheme || 'side', swName = right ? 'right' : 'left';
    // (a back bar's run on the side wall from y0 to y1 started past the glass in its first len: or
    // where it was, when that leaves too little)
    const pastGlass = (y0, y1, len) => { let y = y0; for (const w of (room.windows || []).filter((q) => q.wall === swName).sort((p, q) => p.a - q.a)) if (w.b + 0.1 > y && w.a - 0.1 < y + len) y = w.b + 0.1; return y1 - y >= Math.min(len, 2.4) ? y : y0; };
    // the venue's kind (I.VENUES.bar): its pieces' styles, its seating, its games
    const st = I.venueId('bar', room.venue) || I.venueId('bar', room.barStyle) || pick(['tavern', 'pub', 'dive', 'sports'], R), V = Object.assign({}, I.VENUES.bar[st], { wall: I.barWall(room, st) });
    const bst = V.bar, bbst = V.backbar, stand = !!V.standing;
    const barRoll = (fix, dims) => L.roll('bar', bst, Object.assign({}, V.barFix || {}, fix), dims);
    // (one bar, one wood: the bar, the back bar, its booths, tables and stools, the kind's own
    // stains; one stone on the bar and the back bar's counter: INTERIORS_GUIDE.md 1.7h)
    L.paint = { wood: F.STAIN[pick(V.woods || ['walnut', 'espresso', 'cherry', 'honey'], R)], stone: pick([0x3a3836, 0x8a8580, 0x5a4a3e, 0x2a2a2c], R) };
    // (one stool for the whole bar, the kind's: at the bar, the rail and the high tables; no
    // hinoki outside Japan)
    const jpBar = isJP(room);
    const stool = L.roll('chair', 'bar', Object.assign({ kind: ['stool'], height: ['bar'] }, jpBar ? {} : { species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'beech'] }, V.stoolFix || {})), sf = L.fp(stool), sD = sf.mx[1] - sf.mn[1];
    // (the lounge's seating, one suite: one club chair, one low table, the sofas in its cover)
    const club = same(L, 'lounge', 'lounge', { kind: ['club'], cover: ['velvet', 'leather'] });
    const lowTable = same(L, 'table', 'snack', { height: ['coffee'], shape: ['rectangle'] }, { W: 1.0 });
    // a back bar of the style, a low stepped one when it would not stand under the ceiling
    const backbar = (dims) => { const b = L.roll('backbar', bbst, V.bbFix || null, dims); return b.height > H - 0.2 ? L.roll('backbar', bbst, Object.assign({}, V.bbFix || {}, { kind: ['stepped'] }), dims) : b; };
    // stools along a bar's edge: from s0 to s1 along x (alongX) or y, at t across, turned a
    // (a standing bar's: a standing place every 0.6 m, no stools)
    const stoolRow = (s0, s1, t, alongX, a, grp = 'bar') => {
      const n = Math.floor((s1 - s0 + 0.02) / 0.62);
      for (let i = 0; i < n; i++) {
        const u = s0 + (s1 - s0 - 0.62 * n) / 2 + 0.62 * (i + 0.5);
        if (stand) out.targets.push({ what: 'a standing place', p: [alongX ? u : t, alongX ? t : u], r: 0.3 });
        else out.targets.push(...seatTargets(L.put(stool, alongX ? u : t, alongX ? t : u, a, 0, { role: 'bar stool', group: grp }), 'a stool'));
      }
      return n;
    };
    // pendants over a run, from (x0, y0) to (x1, y1)
    const pendants = (x0, y0, x1, y1) => {
      // (the one accent over the bar, of a piece with the room's general light: brass or black
      // pendants, paper lanterns under Japan's lanterns; green shades only as a pool table's lamp)
      const jpLook = ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'].includes(I.lookOfRoom(room));
      const lamp = V.lampFix || !jpLook ? L.roll('ceiling', 'tavern', Object.assign({ kind: ['pendant'], finish: ['brass', 'black'] }, V.lampFix || {}), { h: Math.min(1.0, H - 2.2) }) : L.roll('ceiling', 'izakaya', { kind: ['lantern'], finish: ['white', 'red'] }, { h: Math.min(1.0, H - 2.2) });
      const lf = L.fp(lamp), len = Math.hypot(x1 - x0, y1 - y0);
      if (H - lf.mx[2] < 2.15) return;
      const nL = Math.max(2, Math.round(len / 1.4));
      for (let i = 0; i < nL; i++) { const f = (i + 0.5) / nL; L.put(lamp, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 0, H - lf.mx[2], { role: 'lamp' }); }
    };
    // what the bar leaves: the rest of the room's x from zx0 to zx1, its tables to zy1; the drink
    // rail along the front glass from railLo to railHi; an island's floor kept from the tables
    let zx0 = 0.35, zx1 = W - 0.35, zy1 = D - 1.25, railLo = null, railHi = null, island = null, bbP = null;
    // (a corner kept for a restroom when the room has no back zone: the way past the bar's end)
    const pass = room.hasBack ? 1.4 : 2.15;
    // (a bar with servers on the floor, a pub's, a sports bar's, one serving food: a service well at
    // the bar's end nearer the back, where the servers pick up; no stools along it)
    const served = (!!V.served || !!room.food) && W * room.D >= 100, WELL = 1.0, WELL_MIN = 3.6; // (a small bar's stools and walls kept: no well, no station)
    // the well's slot for a straight bar turned a, its well at the end toward +dir (dir along y or x)
    const wellSide = (a, alongY, sg) => { const d = toRoom([1, 0], 0, 0, a)[alongY ? 1 : 0]; return d * sg > 0 ? 'right' : 'left'; };
    if (scheme === 'side') {
      // the back bar along the side wall away from the door, the bar parallel to it with the
      // bartenders' aisle between, stools down its front
      // (a standing bar's counter as long as the room allows: two runs butted when one won't reach)
      const yB1 = D - 1.0, yB0 = pastGlass(stand ? 1.4 : Math.max(1.4, Math.min(3.0, 0.25 * D)), yB1, 2.4);
      const bbLen = Math.min(stand ? 9.6 : 6.0, yB1 - yB0), runs = (len) => (stand ? Math.ceil(len / 4.8 - 1e-6) : 1);
      // (too short a room for a bar along the wall: no bar, tables only)
      let barFront = sw.wx;
      if (bbLen >= 2.4) {
        // (a side window over the run: the back bar on the longest stretch clear of its glass, the bar
        // before it as long as ever)
        let bA = yB0, bL = bbLen;
        if (glassOn(swName, yB0, yB0 + bbLen)) {
          const cuts = [yB0, ...(room.windows || []).filter((w) => w.wall === swName && w.b > yB0 && w.a < yB0 + bbLen).flatMap((w) => [w.a - 0.1, w.b + 0.1]), yB0 + bbLen];
          let best = null;
          for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] >= 1.8 && (!best || cuts[i + 1] - cuts[i] > best[1] - best[0])) best = [cuts[i], cuts[i + 1]];
          if (best) { bA = best[0]; bL = best[1] - best[0]; }
        }
        const nB = runs(bL), bb = backbar({ length: bL / nB }), bbD = depthOf(L, bb), bbW = widthOf(L, bb);
        for (let i = 0; i < nB; i++) { const p = L.put(stocked(L, bb, i + 1), sw.at(L.fp(bb).mx[1]), bA + bbW * (i + 0.5), sw.a, 0, { role: 'back bar' }); if (!i) bbP = p; }
        const fbLen = Math.min(bbLen - 0.9, stand ? 9.6 : 5.5);
        if (fbLen >= 1.6) {
          const nF = runs(fbLen), well = served && nF === 1 && fbLen >= WELL_MIN ? wellSide(sw.a, true, 1) : 'none';
          const fb = barRoll({ plan: ['straight'], well: [well] }, { length: fbLen / nF, wellW: WELL }), ff = L.fp(fb), fW1 = ff.mx[0] - ff.mn[0], fbW = fW1 * nF;
          // (its bartenders' side, +y, toward the wall; its front into the room)
          const fx = sw.wx + sw.inX * (0.02 + bbD + 0.9 + ff.mx[1]);
          const yc = yB0 + 0.9 + fbW / 2;
          for (let i = 1; i < nF; i++) L.put(fb, fx, yB0 + 0.9 + fW1 * (i + 0.5), sw.a, 0, { role: 'bar', group: 'bar' });
          const bar = L.put(fb, fx, yB0 + 0.9 + fW1 / 2, sw.a, 0, { role: 'bar' });
          barFront = right ? bar.rect[0] : bar.rect[2];
          out.targets.push({ what: "the bartenders' aisle", p: [sw.wx + sw.inX * (0.02 + bbD + 0.45), yc], r: 0.3 });
          stoolRow(yc - fbW / 2 + 0.1, yc + fbW / 2 - 0.1 - (well !== 'none' ? WELL : 0), barFront + sw.inX * (0.12 + sf.mx[1]), false, sw.a + Math.PI);
          if (well !== 'none') out.targets.push({ what: 'the service well', p: [barFront + sw.inX * 0.45, yc + fbW / 2 - WELL / 2], r: 0.3 });
          bar.group = 'bar';
          out.staff = [[right ? bar.rect[0] : 0, yB0, right ? W : bar.rect[2], yB0 + bbLen]];
          barFront += sw.inX * (0.12 + sD + 0.9);
          pendants(fx, yc - fbW / 2, fx, yc + fbW / 2);
        }
      }
      if (right) zx1 = barFront; else zx0 = barFront;
    } else if (scheme === 'back') {
      // the back bar along the back wall, the bar across the room before it, stools facing the back;
      // its staff end (the cellar door) away from the front door, a way past its other end to the
      // restroom
      const g0 = right ? pass : 1.0, g1 = right ? W - 1.0 : W - pass;
      if (g1 - g0 < 2.4 || D < 6.2) return { misfit: true };
      const fbLen = Math.min(4.8, g1 - g0), well = served && fbLen >= WELL_MIN ? (right ? 'left' : 'right') : 'none';
      const fb = barRoll({ plan: ['straight'], well: [well] }, { length: fbLen, wellW: WELL }), ff = L.fp(fb), fbW = ff.mx[0] - ff.mn[0];
      const bx0 = right ? g1 - fbW : g0, bx1 = bx0 + fbW;
      const k0 = right ? Math.max(bx0, g0) : g0 + 0.25, k1 = right ? W - 1.25 : Math.min(bx1, g1);
      const bb = backbar({ length: Math.min(4.8, k1 - k0) }), bbD = depthOf(L, bb), bbW = widthOf(L, bb);
      if (k1 - k0 < 1.8) return { misfit: true };
      bbP = L.put(bb, right ? k1 - bbW / 2 : k0 + bbW / 2, D - 0.02 - L.fp(bb).mx[1], 0, 0, { role: 'back bar' });
      const yc = D - 0.02 - bbD - 0.9 - ff.mx[1];
      const bar = L.put(fb, (bx0 + bx1) / 2, yc, 0, 0, { role: 'bar', group: 'bar' });
      out.targets.push({ what: "the bartenders' aisle", p: [(bx0 + bx1) / 2, D - 0.02 - bbD - 0.45], r: 0.3 });
      const sy = bar.rect[1] - 0.12 - sf.mx[1];
      stoolRow(bx0 + 0.1 + (well === 'left' ? WELL : 0), bx1 - 0.1 - (well === 'right' ? WELL : 0), sy, true, Math.PI);
      if (well !== 'none') out.targets.push({ what: 'the service well', p: [well === 'left' ? bx0 + WELL / 2 : bx1 - WELL / 2, bar.rect[1] - 0.45], r: 0.3 });
      out.staff = [[bx0, bar.rect[1], bx1, D]];
      zy1 = sy - sf.mx[1] - 0.9;
      if (zy1 < 2.2) return { misfit: true };
      pendants(bx0 + 0.3, (bar.rect[1] + bar.rect[3]) / 2, bx1 - 0.3, (bar.rect[1] + bar.rect[3]) / 2);
    } else if (scheme === 'L') {
      // an L in the corner away from the door: its long run down the side wall (the back bar behind
      // it), its return across the front end to the wall, stools round both; the bartenders in by
      // the open back end
      const bb0 = backbar({ length: 2.4 }), bbD = depthOf(L, bb0), ret = bbD + 1.85;
      const Yf = Math.max(2.0, Math.min(3.2, 0.28 * D)), Llong = Math.min(4.8, D - 1.0 - Yf - (room.hasBack ? 0 : 0.2));
      if (Llong < 2.4 || W < ret + 0.25 + 1.2 + 3.0) return { misfit: true };
      const A = right ? ret : Llong, B = right ? Llong : ret;
      const fb = barRoll({ plan: ['L'] }, { length: A, side: B }), lf = L.fp(fb);
      // (its return's end 2 cm off the wall; its return's die face at Yf)
      const a = right ? 0 : Math.PI / 2, x = right ? W - 0.02 - lf.mx[0] : 0.02 + lf.mx[1], y = right ? Yf + fb.side / 2 : Yf + fb.length / 2;
      const bar = L.put(fb, x, y, a, 0, { role: 'bar', group: 'bar' });
      const run = right ? fb.side : fb.length, dieX = right ? x - fb.length / 2 : x + fb.side / 2;
      const aisle = Math.abs(dieX - sw.wx) - 0.95 - bbD - 0.02;
      if (aisle < 0.85) { L.pieces.pop(); return { misfit: true }; }
      const by0 = Yf + 0.95 + 0.1, by1 = Math.min(D - 1.15, Yf + run + 0.6);
      if (by1 - by0 < 1.8) { L.pieces.pop(); return { misfit: true }; }
      const bb = backbar({ length: Math.min(4.8, by1 - by0) }), bbW = widthOf(L, bb);
      bbP = L.put(bb, sw.at(L.fp(bb).mx[1]), by0 + bbW / 2, sw.a, 0, { role: 'back bar' });
      out.targets.push({ what: "the bartenders' aisle", p: [sw.wx + sw.inX * (0.02 + bbD + 0.45), Yf + run / 2 + 0.4], r: 0.3 });
      const edgeX = right ? bar.rect[0] : bar.rect[2], edgeY = bar.rect[1];
      // (down the long run past the corner; along the return to the wall)
      stoolRow(Yf + 0.55, Yf + run - 0.1, edgeX + sw.inX * (0.12 + sf.mx[1]), false, sw.a + Math.PI);
      const r0 = right ? dieX + 0.45 : 0.3, r1 = right ? W - 0.3 : dieX - 0.45;
      stoolRow(r0, r1, edgeY - 0.12 - sf.mx[1], true, Math.PI);
      out.staff = [[right ? dieX : 0, Yf, right ? W : dieX, Yf + run]];
      pendants(dieX + sw.inX * 0.45, Yf + 0.5, dieX + sw.inX * 0.45, Yf + run - 0.2);
      const barFront = edgeX + sw.inX * (0.12 + sD + 0.9);
      if (right) zx1 = barFront; else zx0 = barFront;
      // (the drink rail stops short of the return's stools)
      if (right) railHi = Math.min(W - 0.35, dieX - 0.25 - 0.9); else railLo = Math.max(0.35, dieX + 0.25 + 0.9);
    } else if (scheme === 'island') {
      // a bar standing free in the room, stools all round but at its hatch; laid out below, once the
      // booths and the drink rail have their places
      if (W < 10 || D < 9.5) return { misfit: true };
      island = true;
    } else return { misfit: true };
    // (an aisle along the back wall to the back zone's doors)
    let zy0 = 0.35;
    // (Japan's: a snack bar's box seats down the far wall, INTERIORS_GUIDE.md 2: a sofa, its back to
    // the wall, the low snack table 0.32 m before its seat (FURNITURE_GUIDE.md 6.3), 0.6 m between
    // boxes; the bottle-keep shelf of named bottles hung on the same wall past them, 0.45 m up)
    const boxSeats = () => {
      const fw = sideWall(W, !right), nearDoor = Math.abs(door.x - fw.wx) < 2.6 + 0.6 + door.w / 2;
      const so = L.roll('lounge', 'lounge', { kind: [R() < 0.5 ? 'sofa' : 'loveseat'], cover: ['velvet', 'leather'] }), sof = L.fp(so), sLen = sof.mx[0] - sof.mn[0], sDp = sof.mx[1] - sof.mn[1];
      const tb = L.roll('table', 'snack', { height: ['coffee'], shape: ['rectangle'] }, { W: Math.max(0.9, Math.min(1.2, sLen - 0.5)) }), tf = L.fp(tb), tW = tf.mx[0] - tf.mn[0], tD = tf.mx[1] - tf.mn[1];
      const deep = 0.05 + sDp + 0.32 + tD;
      // (the box's customers in by the aisle behind the bar stools: the boxes need only their depth)
      const s0 = zy0 + (nearDoor ? 1.6 : 0), s1 = zy1 - 0.1, cnt = Math.min(2, Math.floor((s1 - s0 + 0.6) / (sLen + 0.6)));
      if (cnt < 1 || (right ? zx1 : W - zx0) < deep + 0.2) return;
      let last = s0;
      for (let i = 0; i < cnt; i++) {
        const c = s0 + sLen / 2 + i * (sLen + 0.6), grp = 'box' + i;
        L.put(so, fw.at(sof.mx[1], 0.05), c, fw.a, 0, { role: 'box seat', group: grp });
        L.put(tb, fw.wx + fw.inX * (0.05 + sDp + 0.32 + tD / 2), c, fw.a, 0, { role: 'snack table', group: grp });
        out.targets.push({ what: 'a box seat', p: [fw.wx + fw.inX * (deep + 0.45), c], r: 0.35 });
        last = c + sLen / 2;
      }
      // (the keep: past the boxes, else before them; its top 2.4 m up at most)
      const kp = L.roll('liquor', 'snack', { kind: ['keep'] }, { w: 1.2 + 0.6 * R(), h: Math.min(1.75, Math.max(1.1, H - 0.6 - 0.45)) }), kf = L.fp(kp), kW = kf.mx[0] - kf.mn[0], z = Math.min(0.45, 2.4 - kf.mx[2]);
      for (const ks of [last + 0.4, s0 - 0.4 - kW]) {
        if (ks < 0.3 || ks + kW > (room.hasBack ? D - 0.3 : D - 1.3)) continue;
        const p = L.put(kp, fw.at(kf.mx[1], 0.02), ks + kW / 2, fw.a, z, { role: 'bottle keep' });
        if (L.pieces.some((q) => q !== p && !q.on && !q.flat && q.rect[0] < p.rect[2] + 0.05 && q.rect[2] > p.rect[0] - 0.05 && q.rect[1] < p.rect[3] + 0.05 && q.rect[3] > p.rect[1] - 0.05 && q.z1 > p.z0 && q.z0 < p.z1)) { L.pieces.pop(); continue; }
        break;
      }
      if (right) zx0 = deep + 0.9; else zx1 = W - deep - 0.9;
      return true;
    };
    // a cocktail lounge's seating groups down the far wall: a sofa, its back to the wall, the low
    // table 0.32 m before its seat, two club chairs facing it across the table (INTERIORS_GUIDE.md
    // 2: low tables, lounge chairs, lower density); 0.6 m between groups, clear of the front door
    const loungeWall = () => {
      const fw = sideWall(W, !right), nearDoor = Math.abs(door.x - fw.wx) < 3.0 + 0.6 + door.w / 2;
      const ch = club(), so = L.roll('lounge', 'lounge', { kind: ['sofa'], cover: [ch.cover] }, null), sof = L.fp(so), sLen = sof.mx[0] - sof.mn[0], sDp = sof.mx[1] - sof.mn[1];
      so.colors = Object.assign({}, so.colors, { cover: ch.colors.cover });
      const cf = L.fp(ch), cW = cf.mx[0] - cf.mn[0], cD = cf.mx[1] - cf.mn[1];
      const tb = lowTable(), tf = L.fp(tb), tD = tf.mx[1] - tf.mn[1];
      // (a narrow room: the sofa and its table alone, a banquette group)
      const t0 = 0.05 + sDp + 0.32 + tD + 0.32, chairs = zx1 - zx0 >= t0 + cD + 1.4, deep = chairs ? t0 + cD : t0 - 0.32, span = chairs ? Math.max(sLen, 2 * cW + 0.1) : sLen;
      const s0 = zy0 + (nearDoor ? 1.6 : 0), s1 = zy1 - 0.1, cnt = Math.floor((s1 - s0 + 0.6) / (span + 0.6));
      if (cnt < 1 || zx1 - zx0 < deep + 1.0) return false;
      for (let i = 0; i < cnt; i++) {
        const c = s0 + (s1 - s0) / 2 + (i - (cnt - 1) / 2) * (span + 0.6), grp = 'lounge' + i;
        L.put(so, fw.at(sof.mx[1], 0.05), c, fw.a, 0, { role: 'lounge seat', group: grp, atWindow: true });
        out.targets.push({ what: 'a lounge group', p: [fw.wx + fw.inX * (deep + 0.45), c], r: 0.35 });
        L.put(tb, fw.wx + fw.inX * (0.05 + sDp + 0.32 + tD / 2), c, fw.a, 0, { role: 'lounge table', group: grp });
        if (chairs) for (const sg of [-1, 1]) L.put(ch, fw.wx + fw.inX * (t0 - cf.mn[1]), c + sg * (cW / 2 + 0.05), fw.a + Math.PI, 0, { role: 'lounge seat', group: grp });
      }
      if (right) zx0 = deep + 0.9; else zx1 = W - deep - 0.9;
      return true;
    };
    // a standing bar's drink rails down the far wall (a ledge at standing height, its back to the
    // wall), a standing place every 0.6 m before them; clear of the front door
    const ledgeWall = () => {
      const fw = sideWall(W, !right), nearDoor = Math.abs(door.x - fw.wx) < 1.2 + door.w / 2;
      const s0 = zy0 + (nearDoor ? 1.6 : 0.1), s1 = zy1 - 0.1;
      if (s1 - s0 < 1.2) return false;
      // (the room's one rail, L.rail, its module set by the first run laid: INTERIORS_GUIDE.md 1.7d)
      const n = Math.ceil((s1 - s0) / 3.6), w = (s1 - s0) / n;
      const base = L.rail || (L.rail = L.roll('fixture', 'bar', null)), lg0 = Object.assign({}, base, { w: +Math.min(3.6, w - 0.04).toFixed(3) }), lf = L.fp(lg0), lD = lf.mx[1] - lf.mn[1];
      if (zx1 - zx0 < lD + 0.5 + 1.2) return false;
      for (let i = 0; i < n; i++) {
        const c = s0 + w * (i + 0.5), grp = 'rail' + i;
        L.put(lg0, fw.at(lf.mx[1], 0.03), c, fw.a, 0, { role: 'drink rail', group: grp, atWindow: true });
        // (a tachinomi's paper menu tags on the wall over it)
        if (V.decor === 'izakaya') { const tg = L.roll('menutags', 'izakaya', null, { w: Math.min(3.0, w - 0.3) }), tf = L.fp(tg), tz = H - 0.12 - tf.mx[2]; if (tz >= 1.6) L.put(tg, fw.at(tf.mx[1], 0.01), c, fw.a, tz, { role: 'menu tags', group: grp }); }
        const ns = Math.floor((w - 0.14) / 0.6);
        for (let j = 0; j < ns; j++) out.targets.push({ what: 'a standing place', p: [fw.wx + fw.inX * (0.03 + lD + 0.3), c - (w - 0.14) / 2 + (w - 0.14) * (j + 0.5) / ns], r: 0.3 });
      }
      if (right) zx0 = 0.03 + lD + 0.6 + 0.9; else zx1 = W - 0.03 - lD - 0.6 - 0.9;
      return true;
    };
    // booths down the far wall: benches perpendicular to it, a table between each facing pair (its
    // end to the wall), the next pair's bench back to back with this one's; clear of the front door
    // (the kind's far wall, I.VENUES: a snack bar's box seats, booths when they don't fit)
    const wallDone = V.wall === 'box' ? boxSeats() : V.wall === 'lounge' ? loungeWall() : V.wall === 'ledge' ? ledgeWall() : V.wall !== 'booths';
    if (!wallDone && (V.wall === 'booths' || V.wall === 'box')) {
      const fw = sideWall(W, !right);
      const bo = L.roll('booth', 'pub', { layout: ['single'], people: ['2'] }), bf = L.fp(bo), bLen = bf.mx[0] - bf.mn[0], bD = bf.mx[1] - bf.mn[1];
      const tb = L.roll('table', null, { shape: ['booth'] }, { D: Math.min(1.2, bLen - 0.08) }), tf = L.fp(tb), tW = tf.mx[0] - tf.mn[0], tL = tf.mx[1] - tf.mn[1];
      const unit = 2 * bD + tW - 0.06, nearDoor = Math.abs(door.x - fw.wx) < bLen + 0.6 + door.w / 2;
      const s0 = zy0 + (nearDoor ? 1.6 : 0), s1 = zy1 - 0.1, cnt = Math.floor((s1 - s0 + 0.02) / (unit + 0.02));
      if (cnt >= 1 && zx1 - zx0 >= bLen + 1.0) {
        const at = (t, s) => [fw.wx + fw.inX * t, s], aF = Math.PI, aB = 0, aT = Math.atan2(-fw.inX, 0);
        for (let i = 0; i < cnt; i++) {
          const c = s0 + (s1 - s0) / 2 + (i - (cnt - 1) / 2) * (unit + 0.02), grp = 'booth' + i;
          L.put(bo, ...at(0.05 + bLen / 2, c - unit / 2 + bD / 2), aF, 0, { role: 'booth', group: grp, atWindow: true });
          L.put(bo, ...at(0.05 + bLen / 2, c + unit / 2 - bD / 2), aB, 0, { role: 'booth', group: grp, atWindow: true });
          L.put(tb, ...at(0.05 + tL / 2, c), aT, 0, { role: 'booth table', group: grp });
          out.targets.push({ what: 'a booth', p: [fw.wx + fw.inX * (0.05 + bLen + 0.3), c], r: 0.35 });
        }
        if (right) zx0 = 0.05 + bLen + 0.9; else zx1 = W - 0.05 - bLen - 0.9;
      }
    }
    // the drink rail along the front glass either side of the door (the way in kept clear 0.7 m
    // either side of it), stools before it facing the street; the tables start behind their sitters
    {
      const lo = railLo != null ? railLo : right ? zx0 : 0.35, hi = railHi != null ? railHi : right ? W - 0.35 : zx1;
      const y = V.rail ? frontLedge(L, room, lo, hi, out, 'bar', V.rail === 'standing', stool) : null;
      if (y != null) zy0 = y;
    }
    // the island: in the middle of what is left, as big as leaves an aisle round its stools; its hatch
    // (the staff's way in) on its side away from the door, no stools there
    let keep = null;
    if (island) {
      const A = Math.min(6.4, zx1 - zx0 - 2 * (0.25 + 0.12 + sD + 0.9)), B = Math.min(5.0, zy1 - zy0 - 2 * (0.25 + 0.12 + sD + 0.9));
      if (A < 5.2 || B < 4.4) return { misfit: true };
      const fb = barRoll({ plan: ['island'], taps: ['tower'] }, { length: A, side: B }); // (its taps on top)
      // (the hatch is on its +x side's far end: turned half round when the door is on that side)
      const cx = (zx0 + zx1) / 2, cy = (zy0 + zy1) / 2, flip = door.x > cx, a = flip ? Math.PI : 0;
      const bar = L.put(fb, cx, cy, a, 0, { role: 'bar', group: 'bar' });
      const [x0, y0, x1, y1] = bar.rect, t = 0.12 + sf.mx[1];
      // (the hatch side: the bar frame's +x, its far (+y) end, which turned is the room's)
      const hx = flip ? x0 : x1, hy0 = flip ? y0 : y1 - 1.0, hy1 = flip ? y0 + 1.0 : y1;
      stoolRow(x0 + 0.1, x1 - 0.1, y0 - t, true, Math.PI);
      stoolRow(x0 + 0.1, x1 - 0.1, y1 + t, true, 0);
      stoolRow(y0 + 0.1, y1 - 0.1, flip ? x1 + t : x0 - t, false, flip ? -Math.PI / 2 : Math.PI / 2);
      stoolRow(flip ? hy1 + 0.1 : y0 + 0.1, flip ? y1 - 0.1 : hy0 - 0.1, hx + (flip ? -t : t), false, flip ? Math.PI / 2 : -Math.PI / 2);
      out.staff = [[x0, y0, x1, y1]];
      // the liquor: two stepped back bars back to back down the middle of the well, an aisle (0.8 m
      // or more) between them and the underbars all round
      {
        const bl = Math.min(4.8, x1 - x0 - 2 * 0.95 - 2 * 0.85);
        if (bl < 1.8) return { misfit: true };
        const bb = L.roll('backbar', bbst, { kind: ['stepped'] }, { length: bl, depth: 0.5 }), bm = L.fp(bb).mx[1], my = (y0 + y1) / 2;
        if ((y1 - y0) / 2 - 0.95 - bm < 0.8) return { misfit: true };
        L.put(stocked(L, bb, 1), cx, my - bm, 0, 0, { role: 'back bar', group: 'liquor' });
        L.put(stocked(L, bb, 2), cx, my + bm, Math.PI, 0, { role: 'back bar', group: 'liquor' });
      }
      pendants(x0 + 0.5, (y0 + y1) / 2, x1 - 0.5, (y0 + y1) / 2);
      keep = [x0 - t - sD / 2 - 0.9, y0 - t - sD / 2 - 0.9, x1 + t + sD / 2 + 0.9, y1 + t + sD / 2 + 0.9];
    }
    // a pool table under its lamp, when there is room for it and its cue room round it
    const pool = L.roll('bargame', 'bar', { kind: ['pool'] }), pf = L.fp(pool), pW = pf.mx[0] - pf.mn[0], pD = pf.mx[1] - pf.mn[1];
    const poolFits = !island && zx1 - zx0 >= pD + 2.4 && zy1 - zy0 >= pW + 2.4 + 2.0;
    if (poolFits && V.pool > 0 && R() < V.pool) {
      const px = (zx0 + zx1) / 2, py = zy1 - 1.2 - pW / 2;
      L.put(pool, px, py, Math.PI / 2, 0, { role: 'pool table' });
      out.targets.push({ what: 'the pool table', p: [px, py - pW / 2 - 0.6], r: 0.35 });
      const bl = L.roll('ceiling', 'tavern', { kind: ['billiard'] }, { h: Math.min(1.0, H - 2.2) }), bf = L.fp(bl);
      if (H - bf.mx[2] >= 2.1) L.put(bl, px, py, Math.PI / 2, H - bf.mx[2], { role: 'pool lamp' });
      // (its cue room: a player 1.2 m off every side)
      keep = [px - pD / 2 - 1.2, py - pW / 2 - 1.2, px + pD / 2 + 1.2, py + pW / 2 + 1.2];
    }
    // the floor left, by the kind (I.VENUES.bar[st].floor): sets laid on a grid over it (an aisle
    // between them), none in the way in or the pool table's cue room
    const inWay = (x0, y0, x1, y1) => (x1 > door.x - door.w / 2 - 0.3 && x0 < door.x + door.w / 2 + 0.3 && y0 < 1.4) || (keep && x1 > keep[0] && x0 < keep[2] && y1 > keep[1] && y0 < keep[3]);
    // (m: the margin kept inside the floor's edges, none for a standing bar's sets: the floor's edges
    // are already its aisles)
    const grid = (setW, setD, ai, put, gx0 = zx0, gx1 = zx1, m = 0.25) => {
      const px = setW + ai, py = setD + ai, nx = Math.floor((gx1 - gx0 + ai - 2 * m) / px), ny = Math.floor((zy1 - zy0 + ai - 2 * m) / py);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = gx0 + m + setW / 2 + i * px + ((gx1 - gx0 - 2 * m) - (nx * px - ai)) / 2, y = zy0 + m + setD / 2 + j * py + ((zy1 - zy0 - 2 * m) - (ny * py - ai)) / 2;
        if (inWay(x - setW / 2, y - setD / 2, x + setW / 2, y + setD / 2)) continue;
        put(x, y, gx0.toFixed(1) + ':' + i + '.' + j);
      }
    };
    // table sets on the grid from gx0 to gx1: high tables with stools (an aisle of 0.85 m between
    // sets; four stools round a table big enough, two either side of a small one), the same tables
    // with standing places and no stools (a standing bar's), or dining-height four-tops with chairs
    // (a pub's: it serves food)
    const tableSets = (kind, gx0, gx1) => {
      if (kind === 'standing') {
        // a standing bar's floor (INTERIORS_GUIDE.md 2, tachinomi): high tables and upturned barrels
        // in turn, standing places round them 0.25 m off the edge, 0.8 m aisles between the drinkers
        const tb = L.roll('table', 'bar', { height: ['bar'], shape: ['square', 'round'] }), bl = L.roll('floorkit', null, { kind: ['barrel'] }, { h: 0.95 });
        const half = Math.max(widthOf(L, tb), widthOf(L, bl)) / 2, d = half + 0.25, setW = 2 * (d + 0.2);
        // (or, when it stands more, long standing islands down the floor: two drink ledges back to
        // back, their foot rails out, a standing place every 0.6 m down both sides)
        const gw = gx1 - gx0, gd = zy1 - zy0, ny = Math.floor((gd + 0.8) / (0.8 + 1.0 + 0.8)), len = Math.min(7.2, gw - 0.2);
        const nT = Math.floor((gw + 0.8) / (setW + 0.8)) * Math.floor((gd + 0.8) / (setW + 0.8)) * 4, nI = len >= 1.2 ? ny * 2 * Math.floor(len / 0.6) : 0;
        if (nI > nT) {
          const ns = Math.ceil(len / 3.6 - 1e-6), lg = L.roll('fixture', 'bar', null, { w: len / ns, d: 0.4 }), lw = widthOf(L, lg);
          grid(ns * lw, 1.8, 0.8, (x, y, k) => {
            const grp = 'island' + k;
            for (let i = 0; i < ns; i++) for (const sg of [-1, 1]) L.put(lg, x - (ns * lw) / 2 + lw * (i + 0.5), y + sg * 0.2, sg < 0 ? 0 : Math.PI, 0, { role: 'standing table', group: grp });
            const np = Math.floor((ns * lw) / 0.6);
            for (let j = 0; j < np; j++) for (const sg of [-1, 1]) out.targets.push({ what: 'a standing place', p: [x - (ns * lw) / 2 + (ns * lw) * (j + 0.5) / np, y + sg * 0.7], r: 0.3 });
          }, gx0, gx1, 0);
          return;
        }
        let n = 0;
        grid(setW, setW, 0.8, (x, y, k) => {
          const grp = 'table' + k, barrel = n++ % 2 === 1;
          L.put(barrel ? bl : tb, x, y, 0, 0, { role: barrel ? 'barrel table' : 'table', group: grp });
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) out.targets.push({ what: 'a standing place', p: [x + dx * d, y + dy * d], r: 0.3 });
        }, gx0, gx1, 0);
        return;
      }
      const dining = kind === 'dining';
      const tb = dining ? L.roll('table', 'dining', { shape: ['square'] }, { W: 0.8 }) : L.roll('table', 'bar', { height: ['bar'], shape: ['square', 'round'] });
      const ch = dining ? L.roll('chair', 'dining', Object.assign({ kind: ['side-chair'] }, jpBar ? {} : { species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'beech'] })) : stool;
      const tf = L.fp(tb), cf2 = L.fp(ch), tw = tf.mx[0] - tf.mn[0], d = tw / 2 + cf2.mx[1] - (dining ? 0.12 : 0.06), full = 2 * (d + cf2.mx[1]) + 0.1, cw2 = Math.max(tw, cf2.mx[0] - cf2.mn[0]);
      // (a floor too narrow for four round a table: tables for two down it, a seat before and behind)
      const slim = gx1 - gx0 < full + 0.5 && gx1 - gx0 >= cw2 + 0.5, four = tw >= 0.6 && !slim;
      const setW = slim ? cw2 : full, setD = four || slim ? full : cw2;
      const SIDES = slim ? [[0, -1, Math.PI], [0, 1, 0]] : four ? [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, -1, Math.PI], [0, 1, 0]] : [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]];
      grid(setW, setD, dining ? 0.95 : 0.85, (x, y, k) => {
        const grp = 'table' + k;
        L.put(tb, x, y, 0, 0, { role: 'table', group: grp });
        for (const [dx, dy, a] of SIDES) {
          if (kind === 'standing') out.targets.push({ what: 'a standing place', p: [x + dx * d, y + dy * d], r: 0.3 });
          else out.targets.push(...seatTargets(L.put(ch, x + dx * d, y + dy * d, a, 0, { role: dining ? 'chair' : 'stool', group: grp }), dining ? 'a chair' : 'a stool'));
        }
      }, gx0, gx1);
    };
    if (V.floor === 'high' || V.floor === 'standing' || V.floor === 'dining') tableSets(V.floor, zx0, zx1);
    else if (V.floor === 'mixed') {
      // a tavern's: high tables in the half of the floor nearer the bar, four-tops beyond
      const mid = (zx0 + zx1) / 2;
      if (zx1 - zx0 < 6) tableSets('high', zx0, zx1);
      else if (right) { tableSets('dining', zx0, mid); tableSets('high', mid, zx1); } else { tableSets('high', zx0, mid); tableSets('dining', mid, zx1); }
    } else if (V.floor === 'lounge') {
      // a lounge's groups on the floor: a loveseat facing the front, the low table before it, two
      // club chairs facing it across the table; 0.9 m between groups
      const ch = club(), so = L.roll('lounge', 'lounge', { kind: ['loveseat'], cover: [ch.cover] }), sof = L.fp(so), sLen = sof.mx[0] - sof.mn[0], sDp = sof.mx[1] - sof.mn[1];
      so.colors = Object.assign({}, so.colors, { cover: ch.colors.cover });
      const cf = L.fp(ch), cW = cf.mx[0] - cf.mn[0], cD = cf.mx[1] - cf.mn[1];
      const tb = lowTable(), tf = L.fp(tb), tD = tf.mx[1] - tf.mn[1];
      const setW = Math.max(sLen, 2 * cW + 0.1), setD = sDp + 0.32 + tD + 0.32 + cD;
      grid(setW, setD, 0.9, (x, y, k) => {
        const grp = 'group' + k, yb = y + setD / 2, yt = yb - sDp - 0.32 - tD / 2, yc = yt - tD / 2 - 0.32;
        L.put(so, x, yb - sof.mx[1], 0, 0, { role: 'lounge seat', group: grp });
        L.put(tb, x, yt, 0, 0, { role: 'lounge table', group: grp });
        for (const sg of [-1, 1]) L.put(ch, x + sg * (cW / 2 + 0.05), yc + cf.mn[1], Math.PI, 0, { role: 'lounge seat', group: grp });
        out.targets.push({ what: 'a lounge group', p: [x + (x > W / 2 ? -1 : 1) * (setW / 2 + 0.4), yt], r: 0.3 }); // (its way in from the floor's middle side)
      });
    } else if (V.floor === 'communal') {
      // long tables and benches (a beer hall's runs of tables butted end to end, a taproom's one
      // table each), front to back; a bench down each side, 1.0 m between the runs' benches
      const tb = L.roll('table', 'dining', { shape: ['rectangle'] }, { W: 1.8, D: 0.8 }), tf = L.fp(tb), tL = tf.mx[0] - tf.mn[0], tD = tf.mx[1] - tf.mn[1];
      const bn = L.roll('lounge', null, { kind: ['bench'], back: ['none'], finish: ['natural'], cover: ['fabric'] }, { w: tL - 0.1, d: 0.36 }), bf = L.fp(bn), bD = bf.mx[1] - bf.mn[1];
      const unitW = 2 * (bD + 0.1) + tD, ai = 1.0, gap = 1.2;
      const nx = Math.floor((zx1 - zx0 - 0.5 + ai) / (unitW + ai));
      for (let i = 0; i < nx; i++) {
        const x = zx0 + 0.25 + unitW / 2 + i * (unitW + ai) + (zx1 - zx0 - 0.5 - (nx * (unitW + ai) - ai)) / 2;
        // (runs down the floor: as many tables butted as the kind's long and the floor allow)
        let y = zy0 + 0.25, r = 0;
        while (zy1 - 0.25 - y >= tL) {
          const n = Math.min(V.long || 1, Math.floor((zy1 - 0.25 - y) / tL));
          let y0 = y, y1 = y + n * tL;
          // (out of the way in: start past it)
          if (inWay(x - unitW / 2, y0, x + unitW / 2, y1) && !(keep && x + unitW / 2 > keep[0] && x - unitW / 2 < keep[2] && y1 > keep[1] && y0 < keep[3])) { y = Math.max(y + 0.2, 1.5); continue; }
          if (keep && x + unitW / 2 > keep[0] && x - unitW / 2 < keep[2] && y1 > keep[1] && y0 < keep[3]) { y = keep[3] + 0.05; continue; }
          const grp = 'communal' + i + '.' + r++;
          for (let k = 0; k < n; k++) {
            const yc = y0 + tL * (k + 0.5);
            L.put(tb, x, yc, Math.PI / 2, 0, { role: 'communal table', group: grp });
            for (const sg of [-1, 1]) out.targets.push(...seatTargets(L.put(bn, x + sg * (tD / 2 + 0.1 - bf.mn[1]), yc, sg > 0 ? Math.PI / 2 : -Math.PI / 2, 0, { role: 'bench', group: grp }), 'a stool'));
          }
          y = y1 + gap;
        }
      }
    }
    const fw = sideWall(W, !right);
    if (st === 'sports') {
      // the sports bar's screens (INTERIORS_GUIDE.md 6.38): a row of sets on one rail over the back
      // bar, its bottom over the back bar's top and 2.1 m or more up, no wider than the back bar
      const scr = (mount, sets, dims) => L.roll('screen', 'sportsbar', { mount: [mount], sets: [sets], content: ['sports'] }, dims);
      if (bbP) {
        const bm = L.fp(bbP.spec);
        for (const n of ['four', 'three', 'two']) {
          const s = scr('row', n), f = L.fp(s), z = Math.max(2.1, bbP.z1 + 0.05);
          if (f.mx[0] - f.mn[0] > bm.mx[0] - bm.mn[0] || z + f.mx[2] > H - 0.05) continue;
          const [x, y] = toRoom([0, bm.mx[1] - f.mx[1]], bbP.x, bbP.y, bbP.a);
          // (not over a side window's glass)
          const hw = (f.mx[0] - f.mn[0]) / 2, along = Math.abs(Math.sin(bbP.a)) > 0.5;
          if (along && glassOn(x < W / 2 ? 'left' : 'right', y - hw, y + hw, z, z + f.mx[2])) continue;
          L.put(s, x, y, bbP.a, z, { role: 'screen', group: 'bar' });
          break;
        }
      }
      // sets on drop poles over the tables, their bottoms 2.3 m up, toward the floor's middle from
      // its ends; none under a lamp
      {
        const s0 = scr('ceiling', 'one'), f0 = L.fp(s0), k = f0.mx[2] - s0.drop;
        const s = scr('ceiling', 'one', { size: s0.size, drop: H - 2.3 - k }), f = L.fp(s), z = H - f.mx[2];
        const longX = zx1 - zx0 >= zy1 - zy0, len = longX ? zx1 - zx0 : zy1 - zy0, n = Math.min(4, Math.max(2, Math.floor(len / 3.5)));
        const lamps = L.pieces.filter((p) => p.z1 > H - 0.15 && /lamp/.test(p.role || ''));
        if (z >= 2.1 && len >= 3) for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n, x = longX ? zx0 + (zx1 - zx0) * u : (zx0 + zx1) / 2, y = longX ? (zy0 + zy1) / 2 : zy0 + (zy1 - zy0) * u;
          // (facing the middle: the near-end half turned round)
          const a = longX ? (u < 0.5 ? -Math.PI / 2 : Math.PI / 2) : u < 0.5 ? Math.PI : 0;
          const rect = rectOf(f.mn, f.mx, x, y, a);
          if (rect[0] < 0.1 || rect[2] > W - 0.1 || rect[1] < 0.1 || rect[3] > D - 0.1) continue; // (a narrow floor: the set would hang into the wall)
          if (lamps.some((p) => rect[0] < p.rect[2] + 0.3 && rect[2] > p.rect[0] - 0.3 && rect[1] < p.rect[3] + 0.3 && rect[3] > p.rect[1] - 0.3)) continue;
          L.put(s, x, y, a, z, { role: 'screen', group: 'ceiling screen' + i });
        }
      }
      // the far wall's big picture: a video wall, or one big set tipped down, over the booths
      {
        const vw = R() < 0.5, s = vw ? scr('videowall', R() < 0.5 ? 'grid' : 'strip') : scr('tilt', 'one', { size: 75 + 10 * R() }), f = L.fp(s);
        const below = L.pieces.filter((p) => Math.abs((p.rect[0] + p.rect[2]) / 2 - fw.wx) < 1.5).reduce((m, p) => Math.max(m, p.z1), 0);
        const z = Math.max(vw ? 1.2 : 1.5, below + 0.15), wd = f.mx[0] - f.mn[0];
        // (off a side window's glass: between the windows, else none)
        const fwName = fw.wx === 0 ? 'left' : 'right', y0s = Math.max(zy0 + wd / 2, Math.min(zy1 - wd / 2, D / 2));
        const tries = [y0s, ...(room.windows || []).filter((w) => w.wall === fwName).flatMap((w) => [w.a - 0.1 - wd / 2, w.b + 0.1 + wd / 2])].sort((a, b) => Math.abs(a - y0s) - Math.abs(b - y0s));
        const sy = tries.find((y) => y - wd / 2 >= zy0 && y + wd / 2 <= zy1 && !glassOn(fwName, y - wd / 2, y + wd / 2, z, z + f.mx[2]));
        if (z + f.mx[2] <= H - 0.1 && wd <= zy1 - zy0 && sy != null) L.put(s, fw.wx + fw.inX * f.mx[1], sy, fw.a, z, { role: 'screen' });
      }
    } else if (V.karaoke) {
      // a snack bar's karaoke set (INTERIORS_GUIDE.md 2): on the far wall over the box seats, its
      // bottom 0.15 m over what stands under it, clear of the bottle keep
      const s = L.roll('screen', 'snackbar', { mount: ['wall'], content: ['karaoke'] }), f = L.fp(s), wd = f.mx[0] - f.mn[0];
      for (const y of [D / 2, zy0 + wd / 2 + 0.3, zy1 - wd / 2 - 0.3, D / 3, (2 * D) / 3]) {
        if (y - wd / 2 < 0.3 || y + wd / 2 > (room.hasBack ? D - 0.3 : D - 1.3)) continue;
        const rect = rectOf(f.mn, f.mx, fw.wx + fw.inX * f.mx[1], y, fw.a);
        const below = L.pieces.filter((p) => p.rect[0] < rect[2] && p.rect[2] > rect[0] && p.rect[1] < rect[3] + 0.05 && p.rect[3] > rect[1] - 0.05).reduce((m, p) => Math.max(m, p.z1), 0);
        const z = Math.max(1.5, below + 0.15);
        if (z + f.mx[2] > H - 0.1 || L.pieces.some((p) => p.rect[0] < rect[2] && p.rect[2] > rect[0] && p.rect[1] < rect[3] + 0.05 && p.rect[3] > rect[1] - 0.05 && p.z1 > z)) continue;
        L.put(s, fw.wx + fw.inX * f.mx[1], y, fw.a, z, { role: 'karaoke' });
        break;
      }
    } else if (V.decor === 'tavern' && st !== 'pub' && st !== 'tavern') {
      // a neon sign high on the far wall (a dive's, a taproom's; a pub and a tavern keep to prints,
      // boards and heads)
      // (clear of a snack bar's bottle keep on that wall: beside it)
      const ne = L.roll('walldecor', 'tavern', { kind: ['neon'] }), nf = L.fp(ne), nW = nf.mx[0] - nf.mn[0], z = Math.min(H - 0.25 - nf.mx[2], 2.0);
      const kp = L.pieces.find((p) => p.role === 'bottle keep');
      // (and off a side window's glass: between the windows, else none)
      const fwName = fw.wx === 0 ? 'left' : 'right', glass = (room.windows || []).filter((w) => w.wall === fwName && w.head > z && w.sill < z + nf.mx[2]);
      const offGlass = (y) => !glass.some((w) => y + nW / 2 > w.a - 0.05 && y - nW / 2 < w.b + 0.05);
      const tries = [D / 2, ...glass.flatMap((w) => [w.a - 0.15 - nW / 2, w.b + 0.15 + nW / 2])].sort((a, b) => Math.abs(a - D / 2) - Math.abs(b - D / 2));
      const ny = tries.find((y) => y - nW / 2 >= 0.4 && y + nW / 2 <= D - 0.4 && offGlass(y) && (!kp || z > kp.z1 + 0.05 || y + nW / 2 < kp.rect[1] || y - nW / 2 > kp.rect[3]));
      if (H - 0.25 - nf.mx[2] >= 1.9 && ny != null) L.put(ne, fw.wx + fw.inX * nf.mx[1], ny, fw.a, z, { role: 'neon' });
    }
    out.doors = [{ x: right ? W - 0.65 : 0.65, w: 0.9, wall: 'back', kind: 'cellar' }];
    if (room.hasBack) out.restroom = { x: right ? 0.6 : W - 0.6, side: right ? 'left' : 'right', pair: room.W >= 9.5 };
    // the bare walls: the jukebox, the dart machine, pinball and a video game, the cigarette machine;
    // then the TVs, the signs and the mounted heads
    // (the servers' station: their terminal, the cutlery and the napkins)
    const station = served ? [{ make: one(L, 'station', st === 'sports' ? 'sportsbar' : 'pub', { kind: ['server'] }), role: 'server station', max: 1 }] : [];
    // the bare walls, by the kind: a bar with games its jukebox, the dart machine, pinball and a
    // video game, the cigarette machine; a lounge more club chairs and plants; a beer hall benches
    // along the walls; Japan's small bars a plant, the cigarette machine, a tachinomi's beer crates.
    // Then the decor: the TVs, the signs and the mounted heads; a lounge's framed pictures; Japan's
    // menu boards
    const FLOOR = {
      games: [
        { make: one(L, 'arcade', 'bar', { kind: ['jukebox'] }), role: 'jukebox', max: 1 },
        ...station,
        { make: one(L, 'bargame', 'bar', { kind: ['edarts'] }), role: 'dart machine', max: 2, aisle: 2.0 },
        { make: one(L, 'arcade', 'bar', { kind: ['pinball'] }), role: 'pinball', max: st === 'sports' ? 1 : 2 },
        { make: one(L, 'arcade', 'bar', { kind: ['upright'] }), role: 'arcade game', max: st === 'sports' ? 1 : 2 },
        { make: one(L, 'vending', 'period', { kind: ['cigarette'] }), role: 'cigarette machine', max: 1 },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 1 },
      ],
      lounge: [
        { make: club, role: 'armchair', seat: true, max: 4, repeat: true },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 3 },
      ],
      beerhall: [
        ...station,
        { make: same(L, 'lounge', null, { kind: ['bench'], back: ['slat'], finish: ['natural'], cover: ['fabric'] }), role: 'bench', seat: true, max: 6, repeat: true },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2 },
      ],
      // (a snack bar's or a counter bar's more bottle keep: the regulars' named bottles)
      jp: [
        { make: one(L, 'vending', 'period', { kind: ['cigarette'] }), role: 'cigarette machine', max: 1 },
        { make: (w) => (w >= 1.0 ? L.roll('liquor', 'snack', { kind: ['keep'] }, { w: Math.min(1.8, w - 0.05), h: Math.min(1.75, H - 0.6) }) : null), role: 'bottle keep', max: 2 },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2 },
      ],
      // a tachinomi's walls: the drinks fridge (a kaku-uchi's self-serve case), the beer crates, then
      // drink ledges with their foot rails along every free run, a standing place every 0.6 m
      tachinomi: [
        { make: one(L, 'cooler', 'cafe', { kind: ['upright'], goods: ['drinks'] }, { units: 1.5 }), role: 'drinks cooler', max: 1 },
        { make: one(L, 'liquor', null, { kind: ['crates'], crate: ['beer'] }), role: 'beer crates', max: 1 },
        { make: (w) => (w >= 1.22 ? L.roll('fixture', 'bar', null, { w: Math.max(1.2, Math.min(3.6, w - 0.02)) }) : null), role: 'drink rail', stand: true, shrink: true, max: 8, repeat: true, aisle: 0.9, over: (w) => L.roll('menutags', 'izakaya', null, { w: Math.min(3.0, w - 0.2) }), overRole: 'menu tags' },
      ],
    };
    const DECOR = {
      sportsbar: { style: 'sportsbar', fix: { kind: ['neon', 'menuboard'] } },
      tavern: { style: 'tavern', fix: { kind: ['head', 'neon', 'frame'] } },
      lounge: { fix: { kind: ['frame'] } },
      izakaya: { style: 'izakaya', fix: { kind: ['menuboard', 'frame'] } },
    };
    // (a bar's kind its own walls, VENUE_FIXTURES_PLAN.md 2: a pub's prints, chalk board and clock;
    // a tavern's deer heads; a dive's neon and photos; a taproom's chalk beer list)
    const KIND_DECOR = {
      pub: { style: 'tavern', fix: { kind: ['frame', 'menuboard', 'clock'], board: ['chalk'] } },
      tavern: { style: 'tavern', fix: { kind: ['head', 'frame', 'clock'], head: ['deer'] } },
      dive: { style: 'tavern', fix: { kind: ['neon', 'frame', 'menuboard'], board: ['letter'] } },
      taproom: { style: 'tavern', fix: { kind: ['menuboard', 'neon', 'frame'], board: ['chalk'] } },
    };
    out.fill = { floor: V.games ? FLOOR.games : FLOOR[st] || FLOOR.jp, decor: (!isJP(room) && KIND_DECOR[st]) || DECOR[V.decor] || DECOR.tavern };
    // (a tachinomi's paper menu tags on the walls between its boards)
    if (st === 'tachinomi') out.fill.decor = Object.assign({}, DECOR.izakaya, { make: (i) => (i % 3 !== 2 ? L.roll('menutags', 'izakaya', null, { w: 1.2 + 0.6 * R() }) : null) });
    out.floor = L.roll('floor', 'bar', V.floorFix || null);
    const walls = V.walls || [0x3a2a22, 0x5a3a2a, 0x2e3a2e, 0x6a5a48, 0xc8b89a];
    out.wall = walls[Math.floor(R() * walls.length)];
    return out;
  };

  // The izakaya (INTERIORS_GUIDE.md 2; FURNITURE_PACK_NEEDS_JP.md, "Izakaya and yokocho bars"): the
  // open kitchen down the side wall away from the door (a sake shelf, worktables with the yakitori
  // grill and the rice cooker, a stockpot, the reach-in; the hood over the grill), the counter
  // parallel to it across the cook's aisle, its stools 0.62 m apart; the zashiki, a raised tatami
  // platform (js/furnish-platform.js) across the back ('back') or down the far wall ('side'), its
  // low tables for four or six with zabuton round them (horigotatsu pits under them now and then),
  // lattice screens between its tables making private rooms, its step stone and the getabako on the
  // doma before it; tables and low stools on the doma where the floor is left; red and white
  // lanterns over the counter, menu tags over the zashiki. The narrowest (a yokocho's): the counter
  // only ('counter'), or across the back with a drink ledge down the wall ('end'). Its back zone, a
  // wide room's: a small store room (kegs, the CO2) and the Japanese toilet room.
  RECIPES.izakaya = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] }, scheme = room.scheme || 'back';
    const right = door.x < W / 2, sw = sideWall(W, right), fw = sideWall(W, !right), inX = sw.inX;
    // the cook line's hood where the building's services plan has it (K.servicesPlan: its exhaust
    // outside at it), else where K.izakayaLine puts it: the 'end' scheme's on the back wall, the
    // others' grill table centered under it on the cook's wall
    const svh = ((room.services && room.services.hoods) || []).find((h) => h.side || h.end);
    const line = svh ? { end: !!svh.end, x: svh.x, y: svh.y } : K.izakayaLine({ W, D, right, back: !!room.hasBack });
    const X = (u) => sw.wx + inX * u, xs = (u0, u1) => [Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1))];
    // (a piece's footprint centered at (cx, cy), turned a)
    const putAt = (spec, cx, cy, a, z, o) => { const f = L.fp(spec), c = toRoom([(f.mn[0] + f.mx[0]) / 2, (f.mn[1] + f.mx[1]) / 2], 0, 0, a); return L.put(spec, cx - c[0], cy - c[1], a, z, o); };
    // the floor kept clear: a corner restroom and the way to its door; the back zone's doors (the
    // store room's on the cook's side, the hall's on the far side); the way in at the front door
    const keep = [], T = WALL_T;
    if (room.wc) {
      const left = room.wc === 'left', ww = room.wcW || JP_WC.w, wd = JP_WC.d, dx = left ? ww / 2 : W - ww / 2;
      keep.push([left ? 0 : W - ww - T - 0.05, D - wd - T - 0.05, left ? ww + T + 0.05 : W, D], [dx - 0.7, D - wd - T - 1.15, dx + 0.7, D - wd - T]);
    }
    if (room.hasBack) keep.push([0, D - 1.3, 1.55, D], [W - 1.55, D - 1.3, W, D]);
    const doorZone = [door.x - door.w / 2 - 0.35, 0, door.x + door.w / 2 + 0.35, 1.45];
    const hitAny = (r, m = 0.04) => [...keep, doorZone].some((k) => rectHit(r, k)) || L.pieces.some((p) => !p.on && !p.flat && p.z0 < 1.6 && pieceRects(p).some((q) => rectHit(q, r, m)));
    // the counter's stools (counter height, wood), the tables' low stools, the cushions
    const stool = L.roll('chair', 'izakaya', { height: ['counter'], footrest: ['rungs'] }), sf = L.fp(stool), sD = sf.mx[1] - sf.mn[1];
    const lowStool = L.roll('chair', 'izakaya', { height: ['low'] }), lf = L.fp(lowStool);
    const zab = L.roll('lounge', 'washitsu', { kind: ['zabuton'] }), zf = L.fp(zab), zD = zf.mx[1] - zf.mn[1];
    // (a room 2.85 to 3.2 m wide, a Tokyo alley's: half a dozen stools along a counter down its length,
    // the bench and the counter a hand shallower than a bigger place's)
    const narrow = W < 3.7, slim = W < 3.2 && !line.end, wt0 = L.roll('kitchen', null, { kind: ['worktable'], splash: ['splash'] }, { d: narrow ? 0.61 : 0.7, w: 1.2 });
    if (slim) wt0.d = 0.45;
    const kd = depthOf(L, wt0);
    const aisle = narrow ? 0.7 : 0.85;
    const ctRoll = (len) => Object.assign(L.roll('counter', 'ramen', { shape: ['straight'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: len, depth: 0.6 }), slim ? { depth: 0.4 } : null);
    const cD = depthOf(L, ctRoll(2.0));
    // (across from the cook's wall: the cook line's front, the counter's back and front, the stools' backs)
    const uK = 0.02 + kd, uC0 = uK + aisle, uC1 = uC0 + cD, uS = uC1 + 0.12 + sD;
    const lanterns = (pts) => {
      const lp = L.roll('ceiling', 'izakaya', { kind: ['lantern'], finish: ['red', 'white'] }, { h: Math.min(0.9, H - 2.25) }), f = L.fp(lp);
      if (H - f.mx[2] < 2.15) return;
      for (const [x, y] of pts) L.put(lp, x, y, 0, H - f.mx[2], { role: 'lantern' });
    };
    // the zashiki: a platform W along by Dz deep, its middle at (cx, cy), turned a (its back to the
    // wall), pit: horigotatsu; its tables in a row, screens between them, the step stone at its
    // local stepX, the getabako against wall gw before its end at y gy; returns the platform
    const zDepth = (pit) => (pit ? 0.8 + 0.7 + 2 * zD + 0.32 : 0.8 + 2 * zD + 0.27);
    const zashiki = (Wp, Dz, cx, cy, a, edges, pit, stepAt) => {
      const sp = L.roll('platform', 'zashiki', { pit: [pit ? 'horigotatsu' : 'none'], edges: [edges], stepstone: ['stone'] }, { W: Wp, D: Dz, pitW: 1.3, pitD: 1.3 });
      const h = sp.h, NB = F.PLATFORM_NOSE, eL = edges === 'left' || edges === 'both', eR = edges === 'right' || edges === 'both';
      const ux0 = -Wp / 2 + (eL ? NB : 0) + 0.05, ux1 = Wp / 2 - (eR ? NB : 0) - 0.05, U = ux1 - ux0;
      const lat = L.roll('partition', 'izakaya', { kind: ['lattice'] }, { w: Math.min(1.8, Dz - 0.45), h: Math.min(1.8, H - h - 0.12) }), latOk = lat.h >= 1.6 && h + lat.h <= H - 0.08 && Dz - 0.45 >= 0.9;
      // (tables for six or for four, whichever seats more; screens between them when two or more)
      let best = null;
      for (const tw of [1.8, 1.2]) for (const parts of latOk ? [true, false] : [false]) {
        const ns = Math.floor((tw + 0.1) / 0.62), bay = (pit ? tw + 0.3 + 2 * 0.045 : Math.max(tw, ns * 0.62)) + 0.2, gap = parts ? 0.42 : 0.05, n = Math.floor((U + gap) / (bay + gap));
        if (n < 1 || (parts && n < 2)) continue;
        const seats = n * 2 * ns;
        if (!best || seats > best.seats || (seats === best.seats && parts && !best.parts)) best = { tw, ns, bay, gap, n, seats, parts };
      }
      if (!best) return null;
      const { tw, ns, bay, gap, n } = best, span = n * bay + (n - 1) * gap, b0 = (ux0 + ux1) / 2 - span / 2;
      const tbl = pit ? L.roll('table', 'izakaya', { shape: ['rectangle'] }, { W: tw, D: 0.8 }) : L.roll('table', 'chabudai', { shape: ['rectangle'] }, { W: tw, D: 0.8 });
      const tD = depthOf(L, tbl), pitD = tD + 0.7, pitW = tw + 0.3;
      const yf = -Dz / 2, ty = pit ? yf + 0.15 + zD + 0.06 + pitD / 2 : yf + 0.15 + zD + 0.04 + tD / 2, off = pit ? pitD / 2 + 0.06 : tD / 2 + 0.04;
      const bx = Array.from({ length: n }, (_, i) => b0 + bay / 2 + i * (bay + gap));
      if (pit) sp.pits = bx.map((x) => [+(x - pitW / 2).toFixed(3), +(ty - pitD / 2).toFixed(3), +(x + pitW / 2).toFixed(3), +(ty + pitD / 2).toFixed(3)]);
      sp.stepX = +Math.max(-Wp / 2 + 0.35, Math.min(Wp / 2 - 0.35, stepAt)).toFixed(3);
      const P = L.put(sp, cx, cy, a, 0, { role: 'zashiki' }), at = (lx, ly) => toRoom([lx, ly], P.x, P.y, P.a);
      bx.forEach((x, i) => {
        const grp = 'zashiki' + i, t = putAt(tbl, ...at(x, ty), a, pit ? 0.012 : h, { role: pit ? 'horigotatsu table' : 'low table', on: P, group: grp });
        putAt(L.roll('dressing', 'izakaya', null), ...at(x - 0.1, ty), a + R() * 0.6, t.z1, { role: 'caddy', on: t, group: grp });
        for (let k = 0; k < ns; k++) {
          const lx = x + (k - (ns - 1) / 2) * 0.62;
          putAt(zab, ...at(lx, ty - off - zD / 2), a + Math.PI, h, { role: 'zabuton', on: P, group: grp });
          putAt(zab, ...at(lx, ty + off + zD / 2), a, h, { role: 'zabuton', on: P, group: grp });
        }
        // the menu tags over each table on the wall behind
        const tg = L.roll('menutags', 'izakaya', null, { w: Math.min(3.0, bay - 0.2) }), tf = L.fp(tg), tz = H - 0.12 - tf.mx[2];
        if (tz > h + 1.5) putAt(tg, ...at(x, Dz / 2 - (tf.mx[1] - tf.mn[1]) / 2), a, tz, { role: 'menu tags' });
      });
      if (best.parts) for (let i = 0; i + 1 < n; i++) putAt(lat, ...at((bx[i] + bx[i + 1]) / 2, Dz / 2 - 0.03 - lat.w / 2), a + Math.PI / 2, h, { role: 'screen', on: P, group: 'zscreen' + i });
      const st = toRoom([sp.stepX, yf - 0.6], P.x, P.y, P.a);
      out.targets.push({ what: 'the zashiki step', p: st, r: 0.35 });
      return P;
    };
    // the getabako against the far wall, its far end 5 cm before y gy (toward the front)
    const getabako = (gy) => {
      const gb = L.roll('lockers', 'genkan', { kind: ['getabako'] }), gf = L.fp(gb), gw = gf.mx[0] - gf.mn[0];
      const p = L.put(gb, fw.at(gf.mx[1], 0.02), gy - 0.05 - gw / 2, fw.a, 0, { role: 'getabako' });
      if (p.rect[1] < 1.5 || [...keep, doorZone].some((k) => rectHit(p.rect, k)) || L.pieces.some((q) => q !== p && !q.on && !q.flat && q.z0 < p.z1 && pieceRects(q).some((r) => rectHit(r, p.rect, 0.04)))) { L.pieces.pop(); return null; }
      out.targets.push({ what: 'the getabako', p: before(p, 0.4), r: 0.35 });
      return p;
    };
    // the doma's tables: sets of a table for four (two for a narrow strip) with its low stools either
    // side, laid in columns in x0..x1, y0..y1 from the far wall's side, 0.85 m between columns and 0.8
    // between sets, each where it is clear of what stands
    const tables = (x0, y0, x1, y1) => {
      if (x1 - x0 < 0.9 || y1 - y0 < 1.3) return 0;
      const four = x1 - x0 >= 1.25, tb = four ? L.roll('table', 'izakaya', { shape: ['rectangle'] }, { W: 1.1, D: 0.76 }) : L.roll('table', 'izakaya', { shape: ['square'] }, { W: 0.7 });
      const tf = L.fp(tb), tW = tf.mx[0] - tf.mn[0], tD = tf.mx[1] - tf.mn[1], d = tD / 2 + lf.mx[1] - 0.06, sy = 2 * (d + lf.mx[1]);
      const nx = Math.floor((x1 - x0 + 0.85) / (tW + 0.85));
      let k = 0;
      // (down each column from the front, a set wherever it is clear, the next 0.8 m past it)
      for (let i = 0; i < nx; i++) for (let y = y0; y + sy <= y1 + 1e-6; ) {
        const cx = right ? x0 + tW / 2 + i * (tW + 0.85) : x1 - tW / 2 - i * (tW + 0.85), cy = y + sy / 2;
        const r = [cx - tW / 2, cy - sy / 2, cx + tW / 2, cy + sy / 2];
        if (hitAny(r)) { y += 0.1; continue; }
        y += sy + 0.8;
        const grp = 'table' + k++;
        const t = putAt(tb, cx, cy, 0, 0, { role: 'table', group: grp });
        const xsS = four ? [-tW / 4, tW / 4] : [0];
        for (const dx of xsS) for (const [dy, a] of [[-1, 0], [1, Math.PI]]) out.targets.push(...seatTargets(L.put(lowStool, cx + dx, cy + dy * d, a, 0, { role: 'stool', group: grp }), 'a stool'));
        putAt(L.roll('dressing', 'izakaya', null), cx, cy, R() * Math.PI * 2, t.z1, { role: 'caddy', on: t, group: grp });
      }
      return k;
    };
    // the cook line down the cook's wall from y0 to y1 (the sake shelf at the front end, worktables
    // with the grill and the rice cooker, the stockpot, the reach-in at the back), the counter and its
    // stools from y0 to cy1 (the staff in round its back end); lanterns over the counter
    // (the grill's worktable centered on the hood's place, line.y: 1.2 m, 0.9 where the line is short;
    // the sake shelf before it when 0.9 m is left there; behind it the stockpot, a second worktable,
    // the reach-in and the hand sink, what fits)
    const kitchen = (y0, y1, cy1, plat) => {
      const hy = line.y, wA = Math.min(1.2, 2 * (hy - y0), 2 * (y1 - hy));
      if (wA < 0.9 - 1e-6) return false;
      const a1 = hy + wA / 2 + 0.03, gap = hy - wA / 2 - 0.03 - y0;
      let list = [['pot', 0.55], ['wtB', 0.76], ['reach', 0.72], ['sink', 0.4]];
      // (no upright refrigerator or stockpot range in the narrowest: they would stand out into the
      // cook's aisle)
      if (slim) list = list.filter(([q]) => q !== 'reach' && q !== 'pot');
      const sum = () => list.reduce((s, [, w]) => s + w + 0.03, 0);
      for (const k of ['sink', 'pot', 'wtB', 'reach']) if (sum() > y1 - a1) list = list.filter(([q]) => q !== k);
      // (what is left over widens the second worktable)
      let extra = y1 - a1 - sum();
      const widths = Object.fromEntries(list);
      widths.wtA = wA;
      if (gap >= 0.9) { widths.liquor = Math.min(1.8, gap); list = [['liquor'], ['wtA'], ...list]; } else list = [['wtA'], ...list];
      for (const [k, cap] of [['wtB', 1.8], ['wtB', 2.4]]) if (widths[k] != null) { const g = Math.min(extra, cap - widths[k]); if (g > 0) { widths[k] += g; extra -= g; } }
      const mk = {
        liquor: () => L.roll('liquor', 'izakaya', { kind: ['wall'] }, { w: widths.liquor, d: 0.32, h: Math.min(2.0, H - 0.3) }),
        wtA: () => Object.assign({}, wt0, { w: +Math.min(2.44, widths.wtA).toFixed(3) }),
        wtB: () => Object.assign({}, wt0, { w: +Math.min(2.44, widths.wtB).toFixed(3) }),
        pot: () => L.roll('kitchen', 'noodle', { kind: ['stockpot'] }, { w: 0.55 }),
        reach: () => L.roll('kitchen', 'diner', { kind: ['reachin'], doors: ['half', 'full'] }, { w: 0.72, d: Math.min(0.86, kd + 0.08) }),
        sink: () => L.roll('kitchen', 'diner', { kind: ['handsink'] }, { w: 0.4 }),
      };
      let y = y0;
      const put = {};
      for (const [k] of list) {
        const spec = mk[k](), f = L.fp(spec), w = f.mx[0] - f.mn[0];
        // (the sake shelf ending before the grill's table, that table centered at the hood's place)
        if (k === 'liquor') y = hy - wA / 2 - 0.03 - w;
        else if (k === 'wtA') y = hy - w / 2;
        else y = Math.max(y, a1);
        if (y + w > y1 + 1e-6 || y < y0 - 1e-6) continue;
        put[k] = L.put(spec, sw.at(f.mx[1]), y + w / 2 - (toRoom([(f.mn[0] + f.mx[0]) / 2, 0], 0, 0, sw.a)[1]), sw.a, 0, { role: k === 'liquor' ? 'sake shelf' : 'cook line' });
        y += w + 0.03;
      }
      if (!put.wtA) return false;
      // on the worktables: the yakitori grill (under the hood), the rice cooker
      const onTop = (wt, kind, at) => {
        const e = L.roll('equipment', 'izakaya', { kind: [kind] }), ef = L.fp(e), ew = ef.mx[0] - ef.mn[0], wl = wt.rect[3] - wt.rect[1];
        if (ew > wl - 0.1) return null;
        const yy = at === 'mid' ? (wt.rect[1] + wt.rect[3]) / 2 : at === 'lo' ? wt.rect[1] + 0.06 + ew / 2 : wt.rect[3] - 0.06 - ew / 2;
        return putAt(e, X(0.02 + kd / 2 + 0.02), yy, sw.a, wt.spec.h, { role: kind, on: wt });
      };
      // (the grill in the middle of its table, under the hood; the cooker on the second table, else at
      // the first's back end when there is room)
      const grill = onTop(put.wtA, 'yakitori', 'mid'), rc = L.roll('equipment', 'izakaya', { kind: ['rice-cooker'] }), rcW = L.fp(rc).mx[0] - L.fp(rc).mn[0];
      if (put.wtB) onTop(put.wtB, 'rice-cooker', 'mid');
      else if (!grill || put.wtA.rect[3] - Math.max(...[grill.rect[1], grill.rect[3]]) - 0.12 >= rcW) onTop(put.wtA, 'rice-cooker', 'hi');
      // (the hood where the services plan has it, the plan's exhaust outside at it)
      if (svh) {
        const hood = L.roll('equipment', 'izakaya', { kind: ['hood'] }, { w: Math.min(1.8, Math.max(1.2, put.wtA.rect[3] - put.wtA.rect[1])), d: 0.9 }), hf = L.fp(hood);
        L.put(hood, sw.at(hf.mx[1], 0), hy, sw.a, 0, { role: 'hood' });
      }
      if (put.wtB) { const os = L.roll('kitchen', 'diner', { kind: ['overshelf'], shelves: ['single'] }, { w: Math.max(0.6, Math.min(2.4, put.wtB.rect[3] - put.wtB.rect[1] - 0.1)), d: 0.3 }), of = L.fp(os); if (of.mx[2] + 1.55 < H - 0.1) putAt(os, X(0.01 + (of.mx[1] - of.mn[1]) / 2), (put.wtB.rect[1] + put.wtB.rect[3]) / 2, sw.a, 1.55, { role: 'overshelf' }); }
      out.targets.push({ what: 'the cook line', p: [X(uK + aisle / 2), (put.wtA.rect[1] + put.wtA.rect[3]) / 2], r: 0.3 });
      // the counter: lengths of up to 3.6 m end to end, finished at its two ends
      const len = cy1 - y0;
      // (a counter of five stools or more beside a zashiki: the counter is what an izakaya is)
      if (len < 1.2 || (plat && Math.floor((len - 0.18) / 0.62) < 5)) return false;
      const nC = Math.ceil(len / 3.6 - 1e-9), cl = len / nC, segs = [];
      // (one counter, however many lengths: the first's wood and top for them all)
      let ct0 = null;
      for (let i = 0; i < nC; i++) {
        const own = ctRoll(2.0);
        ct0 = ct0 || own;
        // (its own +x end is the room's -y on the right wall, +y on the left)
        const lowEnd = right ? 'rightEnd' : 'leftEnd', highEnd = right ? 'leftEnd' : 'rightEnd';
        const sp = Object.assign({}, ct0, { length: +cl.toFixed(3) }, i > 0 ? { [lowEnd]: 'wall' } : {}, i < nC - 1 ? { [highEnd]: 'wall' } : {});
        const f = L.fp(sp);
        segs.push(L.put(sp, sw.at(f.mx[1], uC0), y0 + cl * (i + 0.5) + i * 0.002, sw.a, 0, { role: 'counter', group: 'counter' }));
      }
      out.staff = [[xs(0, uC1)[0], y0 - 0.3, xs(0, uC1)[1], y1]];
      out.targets.push({ what: 'the staff aisle', p: [X(uK + aisle / 2), (y0 + cy1) / 2], r: 0.3 });
      const ns = Math.floor((len - 0.2 + 0.02) / 0.62), sX = X(uC1 + 0.12 + sf.mx[1]), top = segs[0].z1;
      for (let i = 0; i < ns; i++) {
        const yy = y0 + (len - 0.62 * ns) / 2 + 0.62 * (i + 0.5);
        out.targets.push(...seatTargets(L.put(stool, sX, yy, sw.a + Math.PI, 0, { role: 'counter stool', group: 'counter' }), 'a stool'));
        // (a caddy between every other pair of stools, on one length of the counter, not over a joint)
        const seg = segs.find((q) => yy + 0.31 - 0.18 >= q.rect[1] && yy + 0.31 + 0.18 <= q.rect[3]);
        if (i % 2 === 0 && seg) putAt(L.roll('dressing', 'izakaya', { kind: ['caddy', 'chopsticks'] }), X(uC0 + cD * 0.62), yy + 0.31, sw.a + Math.PI, top, { role: 'caddy', on: seg });
      }
      const nL = Math.max(2, Math.round(len / 1.3));
      lanterns(Array.from({ length: nL }, (_, i) => [X(uC0 + cD * 0.7), y0 + (len * (i + 0.5)) / nL]));
      return true;
    };
    // where the cook's strip (u0..u1 off its wall) must stop: before the platform or kept floor there
    const stopAt = (u0, u1, plat) => { const [a, b] = xs(u0, u1); let y = D; for (const k of [...keep, ...(plat ? [plat.rect] : [])]) if (k[0] < b - 0.01 && k[2] > a + 0.01 && k[3] > 1.5) y = Math.min(y, k[1]); return y; };
    // (a room 4.5 m wide and 8.4 deep or more has its zashiki: room enough for it and a counter of five)
    const zCapable = W >= 4.4 && D >= 8.4;
    const [dx0, dx1] = xs(0, uS + 0.3), yk0 = rectHit([dx0, 0, dx1, 1.6], doorZone) ? 1.6 : 1.0;
    if (scheme === 'end') {
      // the narrowest: the cook line along the back wall, the counter across the room before it (the
      // staff's way in at its end on the cook's side), stools facing the back; a drink ledge with
      // stools down the far wall
      // (the narrowest rooms', K.izakayaLine: where its hood is on the back wall)
      if ((!line.end && !room._fallback) || W < 2.4 || D < 4) return { misfit: true };
      const ky0 = D - 0.02 - kd, cy = ky0 - aisle, cx0 = right ? 0.05 : 0.75, cx1 = right ? W - 0.75 : W - 0.05;
      const wtE = Object.assign({}, wt0, { w: +Math.min(2.44, W - 0.1 - 0.75).toFixed(3) }), wf = L.fp(wtE);
      const wtP = L.put(wtE, right ? 0.05 + (wf.mx[0] - wf.mn[0]) / 2 : W - 0.05 - (wf.mx[0] - wf.mn[0]) / 2, D - 0.02 - wf.mx[1], 0, 0, { role: 'cook line' });
      const gr = L.roll('equipment', 'izakaya', { kind: ['yakitori'] });
      if (L.fp(gr).mx[0] - L.fp(gr).mn[0] < wtP.rect[2] - wtP.rect[0] - 0.1) putAt(gr, (wtP.rect[0] + wtP.rect[2]) / 2, (wtP.rect[1] + wtP.rect[3]) / 2 + 0.03, 0, wtE.h, { role: 'yakitori', on: wtP });
      if (svh) { const hood = L.roll('equipment', 'izakaya', { kind: ['hood'] }, { w: 1.2, d: 0.9 }), hf = L.fp(hood); L.put(hood, svh.end ? svh.x : (wtP.rect[0] + wtP.rect[2]) / 2, D - hf.mx[1], 0, 0, { role: 'hood' }); }
      out.targets.push({ what: 'the cook line', p: [(cx0 + cx1) / 2, ky0 - aisle / 2], r: 0.3 });
      const ct = Object.assign(ctRoll(2.0), { length: +Math.max(1.2, Math.min(3.6, cx1 - cx0)).toFixed(3) }), cf = L.fp(ct);
      const cp = L.put(ct, (cx0 + cx1) / 2, cy - cf.mx[1], 0, 0, { role: 'counter', group: 'counter' });
      out.staff = [[cp.rect[0], cp.rect[1], cp.rect[2], D]];
      const ns = Math.floor((cp.rect[2] - cp.rect[0] - 0.2 + 0.02) / 0.62), sy = cp.rect[1] - 0.12 - sf.mx[1];
      for (let i = 0; i < ns; i++) out.targets.push(...seatTargets(L.put(stool, (cp.rect[0] + cp.rect[2]) / 2 + (i - (ns - 1) / 2) * 0.62, sy, Math.PI, 0, { role: 'counter stool', group: 'counter' }), 'a stool'));
      lanterns([[(cp.rect[0] + cp.rect[2]) / 2 - 0.5, (cp.rect[1] + cp.rect[3]) / 2], [(cp.rect[0] + cp.rect[2]) / 2 + 0.5, (cp.rect[1] + cp.rect[3]) / 2]]);
      // the drink ledge down the far wall, bar stools before it facing the wall
      const lg0 = L.roll('fixture', 'bar', null), lD = depthOf(L, lg0), bst = L.roll('chair', 'izakaya', { height: ['bar'], footrest: ['rungs'] });
      const ly0 = Math.max(1.6, yk0), ly1 = sy - sf.mx[1] - 0.75;
      if (ly1 - ly0 >= 1.2) {
        const lg = L.roll('fixture', 'bar', null, { w: Math.min(3.6, ly1 - ly0) }), lfp = L.fp(lg), lw = lfp.mx[0] - lfp.mn[0], yc = (ly0 + ly1) / 2;
        L.put(Object.assign(lg, { colors: lg0.colors }), fw.at(lfp.mx[1], 0.02), yc, fw.a, 0, { role: 'drink rail', group: 'ledge' });
        const nl = Math.floor((lw - 0.1) / 0.6);
        for (let j = 0; j < nl; j++) out.targets.push(...seatTargets(L.put(bst, fw.wx + fw.inX * (0.02 + lD + 0.12 + L.fp(bst).mx[1]), yc - lw / 2 + 0.05 + (lw - 0.1) * (j + 0.5) / nl, fw.a + Math.PI, 0, { role: 'stool', group: 'ledge' }), 'a stool'));
      }
    } else {
      if ((line.end && !room._fallback) || W - uS < 0.6) return { misfit: true };
      let plat = null, pf = D;
      if (scheme === 'back') {
        // the zashiki across the back, clear of the kept corners; the doma 0.9 m deep before it
        if (W < 3.9 || D < 6.4) return { misfit: true };
        const pit = R() < 0.4 && D >= 9.2, Dz = zDepth(pit);
        let px0 = 0, px1 = W;
        for (const k of keep) if (k[3] > D - Dz - 0.05) { if ((k[0] + k[2]) / 2 < W / 2) px0 = Math.max(px0, k[2] + 0.02); else px1 = Math.min(px1, k[0] - 0.02); }
        // (a platform 12 m long at most: a wider room's against the far wall)
        if (px1 - px0 > 12.02) { if (fw.wx === 0) px1 = px0 + 12.02; else px0 = px1 - 12.02; }
        const fl = px0 > 0.02, fr = px1 < W - 0.02, Wp = px1 - px0 - (fl ? 0 : 0.01) - (fr ? 0 : 0.01);
        // (the counter before it five stools long or more: else no zashiki)
        const cyEnd = Math.min(D - 0.01 - Dz - 0.34, stopAt(uC0, uS, null)) - 0.9;
        if (Wp >= 1.9 && Math.floor((cyEnd - yk0 - 0.18) / 0.62) >= 5) {
          const cx = (px0 + (fl ? 0 : 0.01) + px1 - (fr ? 0 : 0.01)) / 2;
          // (the step where the doma's aisle past the stools meets the platform)
          plat = zashiki(Wp, Dz, cx, D - 0.01 - Dz / 2, 0, fl && fr ? 'both' : fl ? 'left' : fr ? 'right' : 'front', pit, X(uS + 0.45) - cx);
          if (plat) pf = plat.rect[1] + 0.34;
        }
        // (without one it is the 'counter' scheme)
        if (!plat) return { misfit: true };
      } else if (scheme === 'side') {
        // the zashiki down the far wall, its private rooms in a row, the doma between it and the stools
        const Dz = zDepth(false);
        if (W - uS - 1.0 < Dz || D < 6.5) return { misfit: true };
        const z0 = Math.max(2.4, yk0 + 1.2);
        let z1 = D;
        for (const k of keep) { const [a, b] = xs(W - Dz - 0.05, W); if (k[0] < b && k[2] > a) z1 = Math.min(z1, k[1] - 0.02); }
        z1 = Math.min(z1, z0 + 12.01);
        const Wp = z1 - (z1 < D - 0.02 ? 0 : 0.01) - z0;
        if (Wp < 3.0) return { misfit: true };
        // (its local -x end is toward the front on the left wall, toward the back on the right)
        const fwLeft = fw.wx === 0, free = z1 < D - 0.02 ? 'both' : fwLeft ? 'left' : 'right';
        const frontLx = fwLeft ? -Wp / 2 + 0.5 : Wp / 2 - 0.5;
        plat = zashiki(Wp, Dz, fw.at(Dz / 2, 0.01), z0 + Wp / 2, fw.a, free, false, frontLx);
        if (!plat) return { misfit: true };
        getabako(z0);
      } else if (scheme === 'counter') {
        // (when no zashiki fits after all, the counter alone rather than no room)
        if (zCapable && !room._fallback) return { misfit: true };
      } else return { misfit: true };
      const yk1 = Math.min(stopAt(0, uK, plat) - 0.03, D - 0.05), cy1 = Math.min(yk1 - 0.85, stopAt(uC0, uS, plat) - 0.9);
      if (!kitchen(yk0, yk1, cy1, plat)) return { misfit: true };
      if (scheme === 'back' && plat) getabako(pf - 0.34);
      // the doma's tables on the far side of the stools' aisle, to the doma before the zashiki
      const [tx0, tx1] = xs(uS + 0.85, W - 0.05), ty1 = plat ? plat.rect[1] - 0.7 : D - 0.3;
      // (beside a zashiki down the far wall: 0.9 m clear before its edge and its step stone)
      if (scheme === 'side') tables(fw.wx === 0 ? Math.max(tx0, plat.rect[2] + 0.9) : tx0, 1.0, fw.wx === 0 ? tx1 : Math.min(tx1, plat.rect[0] - 0.9), D - 0.3);
      else tables(tx0, 1.0, tx1, ty1);
    }
    out.doors = room.hasBack ? [{ x: right ? W - 0.65 : 0.65, w: 0.9, wall: 'back', kind: 'cellar' }] : [];
    if (room.hasBack) out.restroom = { x: right ? 0.6 : W - 0.6, side: right ? 'left' : 'right' };
    // the bare walls: sake barrels, the sake shelf, the getabako, plants; then the menu board, frames
    // and menu tags
    out.fill = {
      floor: [
        { make: one(L, 'liquor', 'izakaya', { kind: ['komodaru'] }), role: 'sake barrels', max: 2 },
        { make: (len) => (len >= 1.0 ? L.roll('liquor', 'izakaya', { kind: ['wall'] }, { w: Math.min(1.6, len - 0.05), d: 0.32, h: Math.min(2.0, H - 0.3) }) : null), role: 'sake shelf', max: 1 },
        // (a getabako before a zashiki that has none yet)
        ...(L.pieces.some((p) => p.role === 'zashiki') && !L.pieces.some((p) => p.role === 'getabako') ? [{ make: one(L, 'lockers', 'genkan', { kind: ['getabako'] }), role: 'getabako', max: 1 }] : []),
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2 },
      ],
      decor: { style: 'izakaya', fix: { kind: ['menuboard', 'frame'] }, make: (i) => (i % 3 !== 2 ? L.roll('menutags', 'izakaya', null, { w: 1.2 + 0.6 * R() }) : null) },
    };
    // (sealed concrete, a muted tan quarry tile or a dark wood: never the bright red quarry)
    out.floor = L.roll('floor', 'ramen', [{ pattern: ['sealed-concrete'] }, { pattern: ['quarry'], colorway: ['b'] }, { pattern: ['wood-strip'], species: ['walnut'] }][Math.floor(F.rng((room.seed | 0) + 41)() * 3)]); // (its own stream: the recipe's rolls after it as they were)
    out.wall = [0x4a3424, 0x3a2a1e, 0x5a3e2a, 0xd8c8a8, 0xe4d6b8][Math.floor(R() * 5)];
    return out;
  };

  // The restaurant (INTERIORS_GUIDE.md 3, its kinds I.VENUES.restaurant): the dining room before the
  // kitchen. Its shell: the host stand by the door (a sit-down kind's), the dining floor, the server
  // stations on the walls, the kitchen's pass in the partition (the back zone's: a real kitchen, a
  // third of the floor, the restrooms beside it) or, with no room behind, the open line across the
  // back wall and the pass counter before it. Each kind its own layout:
  //   family: booths on the front glass and down both side walls, four-tops between (Japan's famires
  //     its drink bar and a call button on every table);
  //   pizzeria: the order counter across the back, the deck ovens behind it in sight, the slice warmer
  //     on it; booths on the glass and the far wall, small tables;
  //   steakhouse: a bar down the service wall, dark booths down the far wall, tablecloths, the meat
  //     case; low light, a candle on each table;
  //   seafood: the raw bar down the service wall (its shuckers behind it, the ice and the shellfish
  //     toward the stools), high-tops on the floor, the live tank;
  //   mexican: the order counter with the trompo and the griddle behind it, the salsa bar ('counter'),
  //     or seated booths and four-tops ('booths'; never Okinawa's taco-rice counter);
  //   bistro: a banquette down the far wall, close two-tops, a small zinc or marble bar;
  //   shokudo: the plastic-food sample case in the front glass, the ticket machine by the door now and
  //     then, the counter and its stools across the back, four-tops;
  //   sushi: the counter down the service wall, the chefs behind the fish case on it, a few tables;
  //   italian: a red-sauce place: checked cloths, booths down the far wall, a bar in a wide room
  //     (booths down the service wall in a narrow one), candles and sconces;
  //   buffet: steam-table islands down the middle of the floor, a drink station and a soft-serve
  //     machine on the walls, booths on every wall, four-tops;
  //   bbq: the order counter, the smoker on the line behind it in sight, a fixings bar, picnic
  //     tables and benches;
  //   platelunch: Hawaii's plate-lunch counter: the order counter and its menu board, the range and
  //     rice cooker behind, plain four-tops, a drinks cooler;
  //   fastfood: the order counter with two or three registers, fryers and the griddle behind it,
  //     the self-serve drink fountain, a tray return, fixed booths;
  //   soba: the counter and its stools before the noodle boiler, tables, a raised zashiki down the
  //     far wall in a wide, deep room, the sample case now and then;
  //   yakiniku: tables (and booths) with a gas grill in each, a drop hood over each from the ceiling;
  //   gyudon: a U counter round the staff well, stools all round it, the ticket machine by the door;
  //   kaiten: the conveyor lane down the floor from the back, booths along one side (its tables'
  //     ends to the belt), stools along the other, tables beyond.
  RECIPES.restaurant = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] };
    const vid = I.venueId('restaurant', room.venue) || 'family', V0 = I.VENUES.restaurant[vid];
    // (a table's dressing rolled once a place: every table carries the same caddy, VENUE_FIXTURES_PLAN.md 6)
    // (the dressing rolled once a place: the same caddy on every table, whichever call asks first)
    const dzOnce = {}, dz = (st, fx) => { const k = st + JSON.stringify(fx || null); if (dzOnce[k]) return dzOnce[k]; const s0 = L.roll('dressing', st, fx), kk = st + '#' + s0.kind; return (dzOnce[k] = dzOnce[kk] || (dzOnce[kk] = s0)); };
    const jp = isJP(room), look = I.lookOfRoom(room), scheme = room.scheme || (V0.schemes ? V0.schemes[0] : null);
    // (the kind's layout this place rolled: its side, far, front and floor; VENUE_FIXTURES_PLAN.md 6)
    const V = V0.layouts && V0.layouts[scheme] ? Object.assign({}, V0, V0.layouts[scheme]) : V0;
    // (Okinawa's taco rice: a counter, never a seated Mexican restaurant)
    if (vid === 'mexican' && scheme === 'booths' && look === 'okinawa') return { misfit: true };
    const sit = V.sit || (vid === 'mexican' && scheme === 'booths'), back = vid === 'mexican' && scheme === 'booths' ? 'pass' : V.back;
    // the service side: the kitchen's end, away from the front door (from a restroom in a corner); a
    // fast-food drive-through's on its lane's wall, the window on the staff's aisle (K.drivePlan)
    const dwin = vid === 'fastfood' && V.back === 'order' ? (room.windows || []).find((w) => w.drive === 'fastfood' && (w.wall === 'left' || w.wall === 'right')) : null;
    const right = room.wc ? room.wc === 'left' : dwin ? dwin.wall === 'right' : door.x < W / 2, sw = sideWall(W, right), fw = sideWall(W, !right), inX = sw.inX;
    const wcW = room.wcW || (jp ? JP_WC.w : WC_W), wcD = jp ? JP_WC.d : WC_D, T = WALL_T;
    // (the drive-through's station on the kitchen end's wall: the kitchen door and the staff's way
    // round the counter's end stepped in past it)
    const dHere = !!dwin && dwin.wall === (right ? 'right' : 'left'), kx = right ? W - 0.65 - (dHere ? 0.6 : 0) : 0.65 + (dHere ? 0.6 : 0);
    // (a piece's footprint centered at (cx, cy), turned a)
    const putAt = (spec, cx, cy, a, z, o) => { const f = L.fp(spec), c = toRoom([(f.mn[0] + f.mx[0]) / 2, (f.mn[1] + f.mx[1]) / 2], 0, 0, a); return L.put(spec, cx - c[0], cy - c[1], a, z, o); };
    const topOf = (p) => (p.surfaces && p.surfaces[0] ? p.surfaces[0].z : p.z1);
    // the floor kept clear: a corner restroom and the way to its door, the way in at the front door
    const keep = [];
    if (room.wc) {
      const left = room.wc === 'left', dIn = jp ? wcW / 2 : wcW - 0.55, dx = left ? dIn : W - dIn;
      keep.push([left ? 0 : W - wcW - T - 0.05, D - wcD - T - 0.05, left ? wcW + T + 0.05 : W, D], [dx - 0.65, D - wcD - T - 1.15, dx + 0.65, D - wcD - T]);
    }
    keep.push([door.x - door.w / 2 - 0.4, 0, door.x + door.w / 2 + 0.4, 1.7]);
    const hitAny = (r, m = 0.04) => keep.some((k) => rectHit(r, k)) || L.pieces.some((p) => !p.on && !p.flat && p.z0 < 1.6 && pieceRects(p).some((q) => rectHit(q, r, m)));
    // (a side wall's glass: what stands tall against that wall starts past it)
    const glassEnd = (x) => Math.max(0, ...(room.windows || []).filter((w) => w.wall === (x === 0 ? 'left' : 'right')).map((w) => w.b + 0.1));
    // what the dining floor has left: x from zx0 to zx1, y from zy0 to zy1
    let zx0 = 0.3, zx1 = W - 0.3, zy0 = 0.3, zy1 = room.hasBack ? D - 1.25 : D - 0.9;
    const setSide = (wx, edge) => { if (wx === 0) zx0 = Math.max(zx0, edge); else zx1 = Math.min(zx1, edge); };
    // the dressing on a table: the kind's caddy (Japan's famires its call button beside it)
    const caddyStyle = { family: jp ? 'famires' : 'family', pizzeria: 'pizzeria', mexican: 'taqueria', shokudo: 'shokudo', sushi: 'izakaya', seafood: 'diner', buffet: 'family', bbq: 'bbq', platelunch: 'diner', soba: 'shokudo', ramen: 'shokudo', yakiniku: 'shokudo', kaiten: 'izakaya' }[vid];
    const dress = (t, grp) => {
      if (!caddyStyle) return;
      const top = topOf(t);
      let c = [(t.rect[0] + t.rect[2]) / 2, (t.rect[1] + t.rect[3]) / 2];
      if (t.spec.top === 'grill') { const ex = t.rect[2] - t.rect[0], ey = t.rect[3] - t.rect[1]; if (Math.max(ex, ey) < 1.05) return; c = ex >= ey ? [t.rect[2] - 0.15, c[1]] : [c[0], t.rect[3] - 0.15]; }
      putAt(dz(caddyStyle, caddyStyle === 'famires' ? { kind: ['caddy', 'menu', 'tissue'] } : null), c[0], c[1], t.a + (R() - 0.5) * 0.6, top, { role: 'caddy', on: t, group: grp });
      if (caddyStyle === 'famires') putAt(dz('famires', { kind: ['call'] }), c[0] + 0.16, c[1] + 0.12, t.a, top, { role: 'call button', on: t, group: grp });
    };

    // ---- across the back: the open line and its counter -----------------------------------------
    // the line against the back wall (the partition, with a kitchen behind) from the restroom's end
    // to short of the kitchen door, the staff's aisle, the counter before it in lengths of up to 3.6 m
    // (its customers' side to the room): the pizzeria's deck ovens and makeline, the taqueria's trompo
    // and griddle under the hood, the shokudo's rice cooker and noodle boiler, a sit-down kind's range
    // (no kitchen behind it) and its pass counter
    const backBlock = () => {
      // (with a kitchen behind, the restrooms' end kept: a shallow back zone opens its pair of
      // restrooms straight off the dining room, the second door 2.9 m along)
      const mR = room.wc ? wcW + T + 0.35 : room.hasBack ? (W >= 9.5 ? 3.9 : 2.1) : 1.0, mK = (room.hasBack ? 1.0 : 1.2) + (dHere ? 0.6 : 0);
      const x0 = right ? mR : mK, x1 = right ? W - mK : W - mR;
      if (x1 - x0 < 1.8) return false;
      const lo = Math.max(x0, right ? 0 : kx + 0.6) + 0.02, hi = Math.min(x1, right ? kx - 0.6 : W) - 0.02;
      const wt = (w) => L.rolled('kitchen', back === 'pass' ? 'diner' : 'noodle', { kind: ['worktable'], splash: ['splash'] }, { w, d: 0.76 });
      const reach = () => L.rolled('kitchen', 'diner', { kind: ['reachin'] }, { w: 0.72 });
      const list = back === 'order' && vid === 'pizzeria' ? [L.rolled('equipment', 'pizzeria', { kind: ['deck-oven'] }), wt(1.5), L.rolled('kitchen', 'diner', { kind: ['prepfridge'] }, { w: 1.2 }), hi - lo >= 5.2 ? L.rolled('equipment', 'pizzeria', { kind: ['deck-oven'] }) : null]
        // (a barbecue joint's smoker on the line in sight, the cutting block beside it; fast food's
        // fryers either side of the griddle's table; plate lunch's range and the rice on a table)
        : back === 'order' && vid === 'bbq' ? [L.rolled('equipment', 'bbq', { kind: ['smoker'] }), wt(1.5), reach()]
          : back === 'order' && vid === 'fastfood' ? [L.rolled('equipment', 'diner', { kind: ['fryer'] }), wt(1.5), reach(), hi - lo >= 5.0 ? L.rolled('equipment', 'diner', { kind: ['fryer'] }) : null]
            : back === 'order' && vid === 'takeout' ? [L.rolled('kitchen', 'takeout', { kind: ['wok'] }), wt(1.5), reach()]
            : back === 'order' && vid === 'platelunch' ? [L.rolled('kitchen', 'diner', { kind: ['range'] }, { w: 0.9 }), wt(1.5), reach()]
              : back === 'order' ? [wt(1.5), wt(1.2), reach()]
                : back === 'counter' && vid === 'soba' ? [wt(1.2), L.rolled('equipment', 'ramen', { kind: ['noodle-boiler'] }), reach()]
                : back === 'counter' && vid === 'ramen' ? [L.rolled('equipment', 'ramen', { kind: ['noodle-boiler'] }), L.rolled('kitchen', 'noodle', { kind: ['stockpot'] }, { w: 0.55 }), wt(1.2), reach()]
                  : back === 'counter' ? [wt(1.5), L.rolled('kitchen', 'noodle', { kind: ['stockpot'] }, { w: 0.55 }), reach()]
            : [L.rolled('kitchen', 'diner', { kind: ['range'] }, { w: 0.9 }), wt(1.2), L.rolled('kitchen', 'diner', { kind: ['reachin'] }, { w: 0.72 })];
      let u = lo;
      const line = [];
      // (a shokudo with its kitchen behind: its counter before the partition, the staff's aisle behind
      // it to the kitchen's door and its pass, no line in the dining room)
      // (a ramen shop's line stays in sight behind its counter all the same)
      if (back === 'counter' && room.hasBack && vid !== 'ramen') list.length = 0;
      const roleOf = (sp) => (sp.kind === 'deck-oven' ? 'deck oven' : sp.kind === 'smoker' ? 'smoker' : 'cook line');
      // (the building's services plan, K.servicesPlan: the hot piece under the hood where the roof's
      // exhaust fan stands over it, the rest of the line from the end round it)
      const ph = room.services && (room.services.hoods || []).find((q) => q.line && Math.abs(q.y - D) < 0.8 && q.x > lo + 0.45 && q.x < hi - 0.45);
      const hotK = (sp) => sp && (sp.kind === 'range' || sp.kind === 'wok' || (vid !== 'shokudo' && (sp.kind === 'fryer' || sp.kind === 'noodle-boiler')));
      const hi0 = ph ? list.findIndex((sp) => hotK(sp)) : -1, hiM = ph && hi0 < 0 && vid === 'mexican' ? list.findIndex((sp) => sp && sp.kind === 'worktable') : hi0;
      if (ph && hiM >= 0) {
        // (a gap too small for anything at the line's end closed up: the hot piece to the end, while
        // still under the hood's fan)
        const sp0 = list[hiM], f0 = L.fp(sp0), w0 = f0.mx[0] - f0.mn[0];
        let a0 = Math.max(lo, Math.min(hi - w0, ph.x - w0 / 2));
        if (a0 - lo < 0.75 && Math.abs(lo - a0) <= 0.26) a0 = lo;
        else if (hi - w0 - a0 < 0.75 && Math.abs(hi - w0 - a0) <= 0.26) a0 = hi - w0;
        const taken = [[a0 - 0.03, a0 + w0 + 0.03]];
        line.push(putAt(sp0, a0 + w0 / 2, D - 0.02 - (f0.mx[1] - f0.mn[1]) / 2, 0, 0, { role: roleOf(sp0) }));
        for (let sp of list) {
          if (!sp || sp === sp0) continue;
          let f = L.fp(sp), w = f.mx[0] - f.mn[0];
          let t = lo, moved = true;
          while (moved) { moved = false; for (const [p0, p1] of taken) if (t < p1 && t + w > p0) { t = p1; moved = true; } }
          // (the worktable cut to the wall left past the hot piece, a 0.9 m one at the least: the
          // menu board over it, clear of the hood)
          if (t + w > hi && sp.kind === 'worktable') {
            let t2 = lo, mv = true;
            while (mv) { mv = false; for (const [p0, p1] of taken) if (t2 < p1 && t2 + 0.9 > p0) { t2 = p1; mv = true; } }
            const end = Math.min(hi, ...taken.map((q) => q[0]).filter((x) => x >= t2 + 0.9));
            if (end - t2 >= 0.9) { sp = wt(Math.floor((end - t2) * 20) / 20); f = L.fp(sp); w = f.mx[0] - f.mn[0]; t = t2; }
          }
          if (t + w > hi) continue;
          line.push(putAt(sp, t + w / 2, D - 0.02 - (f.mx[1] - f.mn[1]) / 2, 0, 0, { role: roleOf(sp) }));
          taken.push([t - 0.03, t + w + 0.03]);
        }
        list.length = 0;
      }
      for (const sp of list) {
        if (!sp) continue;
        const f = L.fp(sp), w = f.mx[0] - f.mn[0];
        if (u + w > hi) continue;
        line.push(putAt(sp, u + w / 2, D - 0.02 - (f.mx[1] - f.mn[1]) / 2, 0, 0, { role: roleOf(sp) }));
        u += w + 0.03;
      }
      if (!line.length && !(back === 'counter' && room.hasBack)) return false;
      const wts = line.filter((p) => p.spec.kind === 'worktable');
      // on the worktables: the trompo and the griddle, the rice cooker and the noodle boiler
      const onWt = (p, kinds, style) => {
        let a = p.rect[0] + 0.08;
        for (const k of kinds) {
          const e = L.rolled('equipment', style, { kind: [k] }), ef = L.fp(e), ew = ef.mx[0] - ef.mn[0];
          if (a + ew > p.rect[2] - 0.06) break;
          putAt(e, a + ew / 2, (p.rect[1] + p.rect[3]) / 2 + 0.03, 0, p.spec.h, { role: k, on: p });
          a += ew + 0.08;
        }
      };
      if (wts[0] && vid === 'mexican') onWt(wts[0], ['trompo', 'griddle'], 'taqueria');
      else if (wts[0] && vid === 'fastfood') onWt(wts[0], ['griddle'], 'diner');
      else if (wts[0] && (back === 'counter' || vid === 'platelunch')) onWt(wts[0], ['rice-cooker'], 'ramen');
      // the hood over the range, the trompo's griddle, the fryers, the noodle boiler
      const hot = line.find((p) => p.spec.kind === 'range' || p.spec.kind === 'wok') || (vid === 'mexican' ? wts[0] : null) || line.find((p) => vid !== 'shokudo' && (p.spec.kind === 'fryer' || p.spec.kind === 'noodle-boiler'));
      if (hot && H >= 2.75) {
        // (between the line's tall neighbors, a reach-in beside it: the hood narrowed to the gap)
        const tall = line.filter((q) => q !== hot && q.z1 > 1.9), gl = Math.max(lo, ...tall.filter((q) => q.rect[2] <= hot.rect[0] + 0.05).map((q) => q.rect[2] + 0.01)), gr = Math.min(hi, ...tall.filter((q) => q.rect[0] >= hot.rect[2] - 0.05).map((q) => q.rect[0] - 0.01));
        // (its 0.15 m overhang each side where the line goes on, none past the line's end)
        const ha = Math.max(gl, hot.rect[0] - 0.15), hb = Math.min(gr, hot.rect[2] + 0.15);
        const hood = L.rolled('equipment', 'diner', { kind: ['hood'] }, { w: Math.max(Math.min(1.2, gr - gl), Math.min(1.8, hb - ha, gr - gl)), d: 0.9 }), hf = L.fp(hood);
        const hx = Math.max(gl + (hf.mx[0] - hf.mn[0]) / 2, Math.min(gr - (hf.mx[0] - hf.mn[0]) / 2, (ha + hb) / 2));
        const p = L.put(hood, hx, D - hf.mx[1], 0, 0, { role: 'hood' });
        if (L.pieces.some((q) => q !== p && !q.on && q.zone === p.zone && q.z1 > p.z0 - 0.05 && rectHit(q.rect, p.rect))) L.pieces.pop();
      }
      const lineFront = line.length ? Math.min(...line.map((p) => p.rect[1])) : D;
      // the counter: the order counter (fast food), the shokudo's (wood, its stools before it), the pass
      const cStyle = back === 'counter' ? 'ramen' : 'fastfood', role = back === 'order' ? 'order counter' : back === 'counter' ? 'counter' : 'pass counter';
      const span = x1 - x0, nC = Math.ceil(span / 3.6 - 1e-9), cl = span / nC;
      const ct0 = L.rolled('counter', cStyle, { shape: ['straight'], front: ['plain', 'panelled', 'tile'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: cl, depth: 0.65 });
      const cf = L.fp(ct0), cW = cf.mx[0] - cf.mn[0], cy = lineFront - (line.length ? 0.95 : 0.9) - cf.mx[1];
      const segs = [];
      segs.push(...butted(L, ct0, nC, x0, cy, role));
      const cr = [segs[0].rect[0], segs[0].rect[1], segs[nC - 1].rect[2], segs[0].rect[3]], top = topOf(segs[0]);
      const segAt = (x, hw = 0) => segs.find((q) => x - hw >= q.rect[0] + 0.02 && x + hw <= q.rect[2] - 0.02);
      // (and the staff's way in round its kitchen end, kept clear)
      out.staff = [[cr[0] - 0.3, cr[1], cr[2] + 0.3, D], right ? [cr[2], cr[1] - 0.9, W, D] : [0, cr[1] - 0.9, cr[0], D]];
      out.targets.push({ what: 'the staff aisle', p: [(cr[0] + cr[2]) / 2, (cr[3] + lineFront) / 2], r: 0.3 });
      // (the drive-through's station at its window: the POS and the headsets, the bags handed out)
      if (dHere) {
        const yc = (dwin.a + dwin.b) / 2, wu = L.roll('drivewindow', 'fastfood', null, { w: Math.max(1.5, dwin.b - dwin.a + 0.12), d: 0.55, h: Math.min(H - 0.1, dwin.head + 0.06) });
        wu.sill = dwin.sill;
        const wf = L.fp(wu);
        L.put(wu, sw.at(wf.mx[1], 0), yc, sw.a, 0, { role: 'drive-through window', atWindow: true });
        out.targets.push({ what: 'the drive-through window', p: [sw.at(wf.mx[1] - wf.mn[1] + 0.4, 0), yc], r: 0.3 });
      }
      // the register at the end nearer the door, its keys to the staff; the slice warmer by it
      if (back === 'order') {
        out.targets.push({ what: 'the order counter', p: [(cr[0] + cr[2]) / 2, cr[1] - 0.45], r: 0.35 });
        const rg = L.rolled('equipment', vid === 'pizzeria' ? 'pizzeria' : 'taqueria', { kind: ['register'] }), rw = widthOf(L, rg), nearLo = door.x < (cr[0] + cr[2]) / 2;
        const rx = nearLo ? cr[0] + 0.15 + rw / 2 : cr[2] - 0.15 - rw / 2, rs = segAt(rx, rw / 2);
        if (rs) putAt(rg, rx, (cr[1] + cr[3]) / 2 + 0.05, Math.PI, top, { role: 'register', on: rs });
        // (fast food: a register every 0.9 m on from the first, two or three)
        if (vid === 'fastfood') for (let k = 1; k <= (cr[2] - cr[0] >= 4.0 ? 2 : 1); k++) { const x2 = nearLo ? rx + k * 0.9 : rx - k * 0.9, s2 = segAt(x2, rw / 2); if (s2) putAt(rg, x2, (cr[1] + cr[3]) / 2 + 0.05, Math.PI, top, { role: 'register', on: s2 }); }
        if (vid === 'pizzeria') {
          const sv = L.rolled('equipment', 'pizzeria', { kind: ['slice-warmer'] }), svw = widthOf(L, sv), sx = nearLo ? rx + rw / 2 + 0.2 + svw / 2 : rx - rw / 2 - 0.2 - svw / 2, ss = segAt(sx, svw / 2);
          if (ss) putAt(sv, sx, (cr[1] + cr[3]) / 2, 0, top, { role: 'slice warmer', on: ss });
        }
        // (orders packed and waiting along the rest of it, a menu card between: from their own numbers, so
        // nothing else of the room rolls differently)
        if (vid === 'takeout' || vid === 'fastfood' || vid === 'pizzeria' || vid === 'platelunch') {
          const n0 = L.n; L.n += 6000; const sgn = nearLo ? 1 : -1, taken = L.pieces.filter((p) => segs.includes(p.on)).map((p) => [p.rect[0] - 0.12, p.rect[2] + 0.12]), free = (x, w) => !taken.some(([a, b]) => x + w / 2 > a && x - w / 2 < b);
          const max = vid === 'fastfood' ? 2 : 3; let put = 0, tries = 0;
          for (let u = rw + 0.55; u < cr[2] - cr[0] - 0.2 && put < max && tries < 24; tries++) {
            const g = put % 2 === 1 ? L.roll('dressing', 'family', { kind: ['menu'] }) : L.roll('dressing', 'togo', { kind: ['togo'], set: [vid === 'pizzeria' ? 'pizzeria' : 'us'] }), gw = widthOf(L, g), x = (nearLo ? cr[0] : cr[2]) + sgn * (u + gw / 2), sg = segAt(x, gw / 2);
            if (!sg || !free(x, gw)) { u += 0.15; continue; }
            putAt(g, x, (cr[1] + cr[3]) / 2, 0, top, { role: put % 2 ? 'menu card' : 'packed orders', on: sg }); put++; u += gw + 0.4;
          }
          L.n = n0;
        }
      }
      // the shokudo's stools along its front, a caddy at every other one
      if (back === 'counter') {
        const st = L.roll('chair', 'ramen', { kind: ['stool'], height: ['counter'] }), sf = L.fp(st), ns = Math.floor((cr[2] - cr[0] - 0.2 + 0.02) / 0.62), sy = cr[1] - 0.06 - sf.mx[1];
        for (let i = 0; i < ns; i++) {
          const x = (cr[0] + cr[2]) / 2 + (i - (ns - 1) / 2) * 0.62;
          out.targets.push(...seatTargets(L.put(st, x, sy, Math.PI, 0, { role: 'counter stool', group: 'counter' }), 'a stool'));
          const sg = segAt(x + 0.31, 0.12);
          if (i % 2 === 0 && i + 1 < ns && sg) putAt(dz('shokudo', { kind: ['caddy', 'chopsticks'] }), x + 0.31, (cr[1] + cr[3]) / 2 - 0.08, 0, top, { role: 'caddy', on: sg });
        }
        zy1 = Math.min(zy1, sy + sf.mn[1] - 0.95);
      } else zy1 = Math.min(zy1, cr[1] - (back === 'order' ? 1.25 : 1.0));
      // the menu board over the line on the wall behind, clear of the hood and the ovens
      if (back !== 'pass') {
        // (the phase-3 kinds' a narrower board too, over a low piece of the line, when the full one meets
        // the hood or the reach-in)
        const old = ['shokudo', 'family', 'pizzeria', 'mexican', 'seafood', 'steakhouse', 'bistro', 'sushi'].includes(vid);
        for (const wTry of old ? [Math.min(1.9, hi - lo - 0.2)] : [Math.min(1.9, hi - lo - 0.2), 1.2, 0.9]) {
        const mb = L.roll('walldecor', vid === 'shokudo' ? 'izakaya' : 'diner', { kind: ['menuboard'] }, { w: wTry }), mf = L.fp(mb), mw = mf.mx[0] - mf.mn[0];
        const lineXs = old ? [] : L.pieces.filter((q) => !q.on && q.role === 'cook line' && q.rect[3] > D - 0.5).map((q) => (q.rect[0] + q.rect[2]) / 2);
        let hung = false;
        for (const mx of [(lo + hi) / 2, lo + mw / 2 + 0.05, hi - mw / 2 - 0.05, ...lineXs]) {
          const under = L.pieces.filter((q) => q.rect[2] > mx - mw / 2 && q.rect[0] < mx + mw / 2 && q.rect[3] > D - 0.5).reduce((m, q) => Math.max(m, q.role === 'hood' ? 0 : q.z1), 0);
          const z = Math.max(under + 0.1, 1.6);
          if (z + mf.mx[2] > H - 0.1) continue;
          const p = L.put(mb, mx, D - mf.mx[1], 0, z, { role: 'menu board' });
          if (L.pieces.some((q) => q !== p && !q.on && q.zone === p.zone && q.z1 > p.z0 && q.z0 < p.z1 && rectHit(q.rect, p.rect))) { L.pieces.pop(); continue; }
          hung = true;
          break;
        }
        if (hung) break;
        }
      }
      return true;
    };
    // ---- the gyudon shop's U counter ----------------------------------------------------------------
    // (INTERIORS_GUIDE.md 3: the horseshoe counter round the staff well, its open end to the line on
    // the back wall (or the kitchen's door with a kitchen behind), stools round its outside 0.62 m
    // apart; a room under 6.2 m wide takes the straight counter across the back instead)
    const uBlock = () => {
      const ct = (len) => L.rolled('counter', 'ramen', { shape: ['straight'], front: ['plain', 'panelled'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: len, depth: 0.6 });
      const cd = depthOf(L, ct(2.0)), ww = 1.1, Uw = 2 * cd + ww, n0 = L.pieces.length, t0 = out.targets.length;
      // (a wide shop, 10.8 m or more, two Us side by side, the line between them on the back wall)
      const st = L.roll('chair', 'ramen', { kind: ['stool'], height: ['counter'] }), sf = L.fp(st), Fw = Uw + 2 * (0.06 + sf.mx[1] - sf.mn[1]);
      const uc = Math.max(0.3 + 1.55 + Uw / 2, Math.min(W - 0.3 - 1.55 - Uw / 2, W / 2));
      const ucs = W >= 10.8 ? [Math.max(1.3 + Fw / 2, W * 0.3), Math.min(W - 1.3 - Fw / 2, W * 0.7)] : [uc];
      // the line on the back wall (no kitchen behind): the rice on a table, the simmering pot, a reach-in
      let lineFront = D;
      if (!room.hasBack) {
        const mR = room.wc ? wcW + T + 0.35 : 1.0, mK = 1.2, x0 = right ? mR : mK, x1 = right ? W - mK : W - mR;
        const lo = Math.max(x0, right ? 0 : kx + 0.6) + 0.02, hi = Math.min(x1, right ? kx - 0.6 : W) - 0.02;
        const list = [L.rolled('kitchen', 'noodle', { kind: ['worktable'], splash: ['splash'] }, { w: 1.2, d: 0.76 }), L.rolled('kitchen', 'noodle', { kind: ['stockpot'] }, { w: 0.55 }), L.rolled('kitchen', 'diner', { kind: ['reachin'] }, { w: 0.72 })];
        const tot = list.reduce((a, sp) => a + widthOf(L, sp) + 0.03, -0.03);
        let u = Math.max(lo, Math.min(hi - tot, uc - tot / 2));
        for (const sp of list) {
          const f = L.fp(sp), w = f.mx[0] - f.mn[0];
          if (u + w > hi) continue;
          const p = putAt(sp, u + w / 2, D - 0.02 - (f.mx[1] - f.mn[1]) / 2, 0, 0, { role: 'cook line' });
          if (sp.kind === 'worktable') { const rc = L.rolled('equipment', 'ramen', { kind: ['rice-cooker'] }), rw = widthOf(L, rc); if (rw < w - 0.12) putAt(rc, p.rect[0] + 0.08 + rw / 2, (p.rect[1] + p.rect[3]) / 2 + 0.03, 0, sp.h, { role: 'rice-cooker', on: p }); }
          u += w + 0.03;
        }
        const lp = L.pieces.slice(n0);
        if (!lp.length) return false;
        lineFront = Math.min(...lp.filter((q) => !q.on).map((q) => q.rect[1]));
      }
      const yF = 2.3, yB = room.hasBack ? D - 1.25 : lineFront - 0.95, aL = yB - (yF + cd + 0.002);
      const undo = () => { L.pieces.length = n0; out.targets.length = t0; return false; };
      if (aL < 1.8) return undo();
      const caddy = (seg, x, y, a) => putAt(dz('shokudo', { kind: ['caddy', 'chopsticks'] }), x, y, a, topOf(seg), { role: 'caddy', on: seg });
      out.staff = [];
      for (const uc of ucs) {
      // the front run across the U's closed end, its stools before it
      const front = putAt(ct(Uw), uc, yF + cd / 2, 0, 0, { role: 'counter', group: 'counter' });
      const nsF = Math.floor((Uw - 0.2 + 0.02) / 0.62);
      for (let i = 0; i < nsF; i++) {
        const x = uc + (i - (nsF - 1) / 2) * 0.62;
        out.targets.push(...seatTargets(L.put(st, x, yF - 0.06 - sf.mx[1], Math.PI, 0, { role: 'counter stool', group: 'counter' }), 'a stool'));
        if (i % 2 === 0 && i + 1 < nsF) caddy(front, x + 0.31, yF + 0.14, 0);
      }
      // the arms back to the line, in lengths of up to 3.6 m, stools down their outsides
      const nA = Math.ceil(aL / 3.6 - 1e-9), cl = aL / nA, base = ct(cl);
      for (const sg of [-1, 1]) {
        const ax = uc + sg * (ww / 2 + cd / 2), a = sg < 0 ? -Math.PI / 2 : Math.PI / 2, fe = sg < 0 ? 'rightEnd' : 'leftEnd', be = sg < 0 ? 'leftEnd' : 'rightEnd', segs = [];
        for (let i = 0; i < nA; i++) segs.push(putAt(Object.assign({}, base, { [fe]: 'wall', [be]: i < nA - 1 ? 'wall' : 'finished' }), ax, yF + cd + 0.002 + cl * (i + 0.5) + i * 0.002, a, 0, { role: 'counter', group: 'counter' }));
        const xe = uc + sg * (ww / 2 + cd), ns = Math.floor((aL - 0.2 + 0.02) / 0.62);
        for (let i = 0; i < ns; i++) {
          const y = yF + cd + 0.002 + aL / 2 + (i - (ns - 1) / 2) * 0.62;
          out.targets.push(...seatTargets(L.put(st, xe + sg * (0.06 + sf.mx[1]), y, -sg * Math.PI / 2, 0, { role: 'counter stool', group: 'counter' }), 'a stool'));
          const sgm = segs.find((q) => y + 0.31 > q.rect[1] + 0.12 && y + 0.31 < q.rect[3] - 0.12);
          if (i % 2 === 0 && i + 1 < ns && sgm) caddy(sgm, xe - sg * 0.14, y + 0.31, a);
        }
      }
      out.staff.push([uc - ww / 2, yF + cd, uc + ww / 2, D]);
      out.targets.push({ what: 'the staff well', p: [uc, (yF + cd + yB) / 2], r: 0.3 });
      }
      out.staff.push([Math.min(...ucs) - Uw / 2 - 0.3, yB, Math.max(...ucs) + Uw / 2 + 0.3, D]);
      // a wall counter down a side wall the U leaves room beside (the chains' solo diners' seats, facing
      // the wall), from past the entry to the back aisle: a counter at the U's height and its stools
      // where the aisle allows one, else a ledge at standing height and bar stools
      const wct = (len) => L.rolled('counter', 'ramen', { shape: ['straight'], front: ['plain', 'panelled'], base: ['toe-kick'], back: ['shelves'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: len, depth: 0.6 });
      const lg0 = L.roll('fixture', 'bar', null), cw0 = wct(2.0), cwD = depthOf(L, cw0), sD = sf.mx[1] - sf.mn[1], bs0 = L.roll('chair', 'ramen', { kind: ['stool'], height: ['bar'] }), bf = L.fp(bs0);
      for (const [wx, gap] of [[0, Math.min(...ucs) - Fw / 2], [W, W - Math.max(...ucs) - Fw / 2]]) {
        const low = gap >= 0.05 + cwD + 0.12 + sD + 1.0, lD = low ? cwD : depthOf(L, lg0), bs = low ? st : bs0, bD = low ? sD : bf.mx[1] - bf.mn[1];
        if (gap < 0.05 + lD + 0.12 + bD + 1.0) continue;
        const sg = wx === 0 ? 1 : -1, y0 = 1.4, y1 = yB - 0.2;
        if (y1 - y0 < 1.4) continue;
        const n = Math.ceil((y1 - y0) / 3.6 - 1e-9), w = (y1 - y0) / n;
        for (let i = 0; i < n; i++) {
          const yc = y0 + w * (i + 0.5), m0 = L.pieces.length, t1 = out.targets.length;
          const lg = low ? Object.assign({}, cw0, { length: +Math.max(1.2, Math.min(3.6, w - 0.04)).toFixed(3) }) : Object.assign(L.roll('fixture', 'bar', null, { w: w - 0.04 }), { colors: lg0.colors }), lw = widthOf(L, lg);
          putAt(lg, wx + sg * (0.05 + lD / 2), yc, sg > 0 ? Math.PI / 2 : -Math.PI / 2, 0, { role: 'wall counter', group: 'wallctr' + wx + i });
          const ns = Math.floor((lw - 0.1) / 0.6);
          for (let j = 0; j < ns; j++) out.targets.push(...seatTargets(putAt(bs, wx + sg * (0.05 + lD + 0.12 + bD / 2), yc - lw / 2 + 0.05 + (lw - 0.1) * (j + 0.5) / ns, sg > 0 ? -Math.PI / 2 : Math.PI / 2, 0, { role: 'stool', group: 'wallctr' + wx + i }), 'a stool'));
          const mine = L.pieces.slice(m0);
          if (mine.some((p) => L.pieces.slice(0, m0).some((q) => !q.on && q.z1 > p.z0 && q.z0 < p.z1 && rectHit(q.rect, p.rect)))) { L.pieces.length = m0; out.targets.length = t1; }
        }
      }
      zy1 = Math.min(zy1, yF - 0.06 - 2 * sf.mx[1] - 0.9);
      return true;
    };
    const uDone = V.u && W >= 6.2 ? uBlock() : false;
    if (!uDone && (back === 'counter' || back === 'order' || (back === 'pass' && !room.hasBack))) backBlock();

    // ---- down the service wall: the bar, the raw bar, the sushi counter -------------------------------
    // (from past the side glass and the host's corner to the back aisle; the staff in at its back end)
    // (worktables low enough to stand under the side glass, splash-less, as far as it runs: the rest
    // of the run past it; none when the glass comes down lower than a worktable)
    const sill = Math.min(9, ...(room.windows || []).filter((w) => w.wall === (sw.wx === 0 ? 'left' : 'right')).map((w) => w.sill));
    const underGlass = (s0, d) => {
      const out = [];
      let run = glassEnd(sw.wx) - s0;
      if (run <= 0 || sill < 0.93) return out;
      while (run > 0.05) { const w = Math.min(2.4, Math.max(1.0, run + 0.05)); out.push(L.rolled('kitchen', 'noodle', { kind: ['worktable'], splash: ['none'] }, { w, d })); run -= w + 0.03; }
      return out;
    };
    const sy0 = Math.max(V.side === 'sushi' ? 1.0 : 1.6, (V.side === 'rawbar' || V.side === 'sushi') && sill >= 0.93 ? 0 : glassEnd(sw.wx)), sy1 = Math.min(zy1 + (back === 'counter' || back === 'order' ? 0 : room.hasBack ? 0.35 : -0.2), D - 1.25);
    const stool = L.roll('chair', 'bar', { kind: ['stool'], height: ['bar'] }), stf = L.fp(stool), stD = stf.mx[1] - stf.mn[1];
    const stools = (spec, s0, s1, edge, grp, role = 'bar stool') => {
      const f = L.fp(spec), n = Math.floor((s1 - s0 + 0.02) / 0.62);
      for (let i = 0; i < n; i++) out.targets.push(...seatTargets(L.put(spec, edge + inX * (0.12 + f.mx[1]), s0 + (s1 - s0 - 0.62 * n) / 2 + 0.62 * (i + 0.5), sw.a + Math.PI, 0, { role, group: grp }), 'a stool'));
      return n;
    };
    // pieces against the service wall from s0 on (each centered, its back to the wall)
    const alongWall = (specs, s0, s1, role) => {
      let s = s0;
      const ps = [];
      for (const sp of specs) {
        if (!sp) continue;
        const f = L.fp(sp), w = f.mx[0] - f.mn[0], d = f.mx[1] - f.mn[1];
        if (s + w > s1 + 1e-6) continue;
        ps.push(putAt(sp, sw.wx + inX * (0.02 + d / 2), s + w / 2, sw.a, 0, { role }));
        s += w + 0.03;
      }
      return ps;
    };
    let sideDone = false, sideFront = null;
    if (V.side === 'bar' && W >= (vid === 'bistro' ? 7.5 : 8.5)) {
      // a steakhouse's or a bistro's bar: the back bar against the wall, the bar before it (the
      // bartenders' aisle between, open at the back end), stools down its front
      const len = Math.min(vid === 'bistro' ? 3.6 : 4.8, sy1 - sy0);
      if (len >= 2.6) {
        const bbst = vid === 'bistro' ? 'cocktail' : 'tavern';
        let bb = L.roll('backbar', bbst, null, { length: len });
        if (bb.height > H - 0.2) bb = L.roll('backbar', bbst, { kind: ['stepped'] }, { length: len });
        const bbD = depthOf(L, bb), bbW = widthOf(L, bb);
        putAt(bb, sw.wx + inX * (0.02 + bbD / 2), sy0 + bbW / 2, sw.a, 0, { role: 'back bar' });
        const fb = L.roll('bar', vid === 'bistro' ? 'dive' : 'tavern', vid === 'bistro' ? { plan: ['straight'], well: ['none'], top: ['zinc', 'marble'], front: ['panelled'], taps: ['none'] } : { plan: ['straight'], well: ['none'], species: ['walnut', 'cherry'] }, { length: len - 0.9 });
        const ff = L.fp(fb), fW = ff.mx[0] - ff.mn[0];
        const bar = L.put(fb, sw.wx + inX * (0.02 + bbD + 0.9 + ff.mx[1]), sy0 + fW / 2, sw.a, 0, { role: 'bar', group: 'bar' });
        const edge = right ? bar.rect[0] : bar.rect[2];
        stools(stool, sy0 + 0.1, sy0 + fW - 0.1, edge, 'bar');
        out.targets.push({ what: "the bartenders' aisle", p: [sw.wx + inX * (0.02 + bbD + 0.45), sy0 + len / 2], r: 0.3 });
        (out.staff = out.staff || []).push([Math.min(sw.wx, edge), sy0, Math.max(sw.wx, edge), sy0 + len]);
        setSide(sw.wx, edge + inX * (0.12 + stD + 0.9));
        sideDone = true;
        sideFront = { y1: sy0 - 0.75, y2: sy0 + len + 0.75 };
      }
    } else if (V.side === 'rawbar') {
      // the raw bar: the shuckers' worktable and the ice machine against the wall, the raw bar before
      // them (its ice bed and shellfish toward the stools, its ledge theirs), the shuckers' aisle
      // between, open at its back end
      const len = Math.min(7.2, sy1 - sy0);
      if (len >= 2.0) {
        const n = Math.ceil((len - 0.9) / 3.6 - 1e-6), rb = L.roll('market', 'rawbar', null, { w: Math.max(1.8, (len - 0.9) / n - 0.01) }), rf = L.fp(rb), rbW = rf.mx[0] - rf.mn[0], rbD = rf.mx[1] - rf.mn[1];
        const wall = alongWall([...underGlass(sy0, 0.61), L.rolled('kitchen', 'bar', { kind: ['icemaker'] }), L.rolled('kitchen', 'bar', { kind: ['worktable'], splash: ['splash'] }, { w: Math.min(2.4, Math.max(1.2, len - 1.8)), d: 0.61 }), L.rolled('kitchen', 'bar', { kind: ['sink3'] }, { w: 1.5 })], sy0, sy0 + len, 'shuckers line');
        const wD = Math.max(0.61, ...wall.map((p) => Math.abs(p.rect[2] - p.rect[0])));
        const runs = [];
        for (let i = 0; i < n; i++) if (sy0 + rbW * (i + 1) + 0.01 * i <= sy0 + len - 0.9 + 1e-6) runs.push(putAt(rb, sw.wx + inX * (0.02 + wD + 0.9 + rbD / 2), sy0 + rbW * (i + 0.5) + 0.01 * i, sw.a, 0, { role: 'raw bar', group: 'rawbar' }));
        if (runs.length) {
          const edge = right ? Math.min(...runs.map((p) => p.rect[0])) : Math.max(...runs.map((p) => p.rect[2])), y1 = Math.max(...runs.map((p) => p.rect[3]));
          stools(stool, sy0 + 0.1, y1 - 0.1, edge, 'rawbar');
          out.targets.push({ what: "the shuckers' aisle", p: [sw.wx + inX * (0.02 + wD + 0.45), (sy0 + y1) / 2], r: 0.3 });
          (out.staff = out.staff || []).push([Math.min(sw.wx, edge), sy0, Math.max(sw.wx, edge), sy0 + len]);
          setSide(sw.wx, edge + inX * (0.12 + stD + 0.9));
          sideDone = true;
        sideFront = { y1: sy0 - 0.75, y2: sy0 + len + 0.75 };
        } else for (const p of wall) L.pieces.splice(L.pieces.indexOf(p), 1);
      }
    } else if (V.side === 'sushi') {
      // the sushi counter: the chefs' worktables (the rice cooker on one) and the reach-in against the
      // wall, the counter across the chefs' aisle, the neta case on its top along the chefs' side, the
      // stools before it; the chefs in at its back end
      const len = Math.min(9.6, sy1 - sy0);
      if (len >= 2.4) {
        const wt = (w) => L.rolled('kitchen', 'noodle', { kind: ['worktable'], splash: ['splash'] }, { w, d: 0.7 });
        const wall = alongWall([...underGlass(sy0, 0.7), wt(Math.min(2.4, Math.max(1.2, len * 0.45))), L.rolled('kitchen', 'diner', { kind: ['reachin'], doors: ['half'] }, { w: 0.72, d: 0.78 }), wt(Math.min(2.4, Math.max(1.0, len * 0.35))), L.rolled('kitchen', 'diner', { kind: ['handsink'] }, { w: 0.4 })], sy0, sy0 + len, 'cook line');
        const w0 = wall.find((p) => p.spec.kind === 'worktable');
        if (w0) { const rc = L.rolled('equipment', 'izakaya', { kind: ['rice-cooker'] }), rw = widthOf(L, rc); if (rw < w0.rect[3] - w0.rect[1] - 0.12) putAt(rc, (w0.rect[0] + w0.rect[2]) / 2, w0.rect[1] + 0.06 + rw / 2, sw.a, w0.spec.h, { role: 'rice-cooker', on: w0 }); }
        const wD = Math.max(0.7, ...wall.map((p) => Math.abs(p.rect[2] - p.rect[0]))), cLen = len - 0.9, nC = Math.ceil(cLen / 3.6 - 1e-9), cl = cLen / nC;
        const ct0 = L.rolled('counter', 'ramen', { shape: ['straight'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: cl, depth: 0.78 }), cf = L.fp(ct0), cD = cf.mx[1] - cf.mn[1];
        const segs = [], cxm = sw.wx + inX * (0.02 + wD + 0.85 + cD / 2);
        for (let i = 0; i < nC; i++) {
          const lowEnd = right ? 'rightEnd' : 'leftEnd', highEnd = right ? 'leftEnd' : 'rightEnd';
          const sp = Object.assign({}, ct0, i > 0 ? { [lowEnd]: 'wall' } : {}, i < nC - 1 ? { [highEnd]: 'wall' } : {});
          segs.push(putAt(sp, cxm, sy0 + cl * (i + 0.5) + i * 0.002, sw.a, 0, { role: 'sushi counter', group: 'counter' }));
        }
        // (the neta case on each length, on the chefs' half of its top)
        for (const sg of segs) {
          const ne = L.rolled('display', 'sushi', null, { w: Math.min(2.4, sg.rect[3] - sg.rect[1] - 0.3) }), nf = L.fp(ne), nD = nf.mx[1] - nf.mn[1];
          putAt(ne, cxm - inX * (cD / 2 - 0.04 - nD / 2), (sg.rect[1] + sg.rect[3]) / 2, sw.a, topOf(sg), { role: 'neta case', on: sg });
        }
        const edge = right ? segs[0].rect[0] : segs[0].rect[2];
        const cs = L.roll('chair', 'izakaya', { height: ['counter'], footrest: ['rungs'] });
        stools(cs, sy0 + 0.1, sy0 + cLen - 0.1, edge, 'counter', 'counter stool');
        out.targets.push({ what: "the chefs' aisle", p: [sw.wx + inX * (0.02 + wD + 0.42), sy0 + cLen / 2], r: 0.3 });
        (out.staff = out.staff || []).push([Math.min(sw.wx, edge), sy0 - 0.3, Math.max(sw.wx, edge), sy0 + len]);
        // (the counter's lamps: pendants down it, the room's one accent)
        const lp = L.roll('ceiling', 'izakaya', { kind: ['pendant'], finish: ['black', 'white'] }, { h: Math.min(0.9, H - 2.25) }), lpf = L.fp(lp);
        if (H - lpf.mx[2] >= 2.15) { const nL = Math.max(2, Math.round(cLen / 1.3)); for (let i = 0; i < nL; i++) L.put(lp, cxm + inX * 0.1, sy0 + (cLen * (i + 0.5)) / nL, 0, H - lpf.mx[2], { role: 'lamp' }); }
        setSide(sw.wx, edge + inX * (0.12 + L.fp(cs).mx[1] - L.fp(cs).mn[1] + 0.9));
        sideDone = true;
        sideFront = { y1: sy0 - 0.75, y2: sy0 + len + 0.75 };
      }
    }

    // ---- the host stand by the door, the shokudo's ticket machine ----------------------------------
    // (beside the way in on its roomier side, its front to the door; the host's place behind it)
    let hostSide = 0, hostP = null;
    // (side: turned to face the way in, a ticket machine's buttons to those coming in; yIn: how far in
    // its near end stands)
    const entryPiece = (spec, role, side, yIn = 0.35) => {
      const f = L.fp(spec), fw0 = f.mx[0] - f.mn[0], fd0 = f.mx[1] - f.mn[1], ex = side ? fd0 : fw0, ey = side ? fw0 : fd0;
      for (const sg of door.x < W / 2 ? [1, -1] : [-1, 1]) {
        const x = door.x + sg * (door.w / 2 + (side && yIn < 1 ? 0.3 : 0.45) + ex / 2), y = yIn + ey / 2;
        if (x - ex / 2 < 0.35 || x + ex / 2 > W - 0.35) continue;
        const r = [x - ex / 2, y - ey / 2, x + ex / 2, y + ey / 2];
        if (keep.slice(room.wc ? 2 : 0, -1).some((k) => rectHit(r, k)) || keep.slice(room.wc ? 3 : 1).some((k) => rectHit(r, k)) || L.pieces.some((p) => !p.on && !p.flat && p.z0 < 1.6 && rectHit(p.rect, r, 0.3))) continue;
        // (side-on, the host's place beside it clear of what already stands there: a bar's stools)
        const hp = side ? [Math.min(x, x + sg * (ex / 2 + 0.75)), y - 0.4, Math.max(x, x + sg * (ex / 2 + 0.75)), y + 0.4] : null;
        if (hp && L.pieces.some((p) => !p.on && !p.flat && p.z0 < 1.6 && pieceRects(p).some((q) => rectHit(q, hp, 0)))) continue;
        const p = putAt(spec, x, y, side ? (sg > 0 ? -Math.PI / 2 : Math.PI / 2) : 0, 0, { role });
        const keepR = side ? [Math.min(x - ex / 2 - 0.3, x + sg * (ex / 2 + 0.9)), 0, Math.max(x + ex / 2 + 0.3, x + sg * (ex / 2 + 0.9)), y + ey / 2 + 0.3] : [x - ex / 2 - 0.3, 0, x + ex / 2 + 0.3, y + ey / 2 + 0.9];
        keep.push(keepR);
        return { p, sg, x, y, ex, ey, keepR, yIn };
      }
      return null;
    };
    // (the host stand 1.5 m in, room for a short line of guests inside the door, turned side-on to
    // face them as they come in; the host's place beside it, away from the way in)
    // (a buffet's is the cashier's, where the guests pay on the way in: 0.9 m in at most)
    // (hostRec: what to take up to stand it nearer the door, when a piece the kind must have finds no
    // wall for it, below)
    let hostRec = null;
    const hostAt = (hs, h) => { hostSide = h.sg; hostP = h.p; const tg = { what: "the host's place", p: [h.x + h.sg * (h.ex / 2 + 0.4), h.y], r: 0.3 }; out.targets.push(tg); hostRec = { hs, h, tg }; };
    if (sit && W >= 5.5) { const hs = L.rolled('station', 'restaurant', { kind: ['host'] }), h = (D >= 7 && vid !== 'buffet' && entryPiece(hs, 'host stand', true, 1.5)) || entryPiece(hs, 'host stand', true, 0.9) || entryPiece(hs, 'host stand', true, 0.35); if (h) hostAt(hs, h); }
    // ---- the waiting nook (some sit-down rooms; rolled once, on the room's own seed) ------------------
    // beside the way in (away from the host, else past the host's place): a bench on the front wall, a partition 1.1 m before it
    // closing the nook off from the dining room, open toward the door (to the side wall when that is
    // near, else standing free)
    // (none in a room with a bar: the guests wait there)
    let nookRec = null;
    if (sit && W >= 7 && D >= 7 && !L.pieces.some((q) => q.role === 'bar') && F.rng((((room.seed | 0) * 61) ^ 0x1b873593) >>> 0)() < (jp ? 0.25 : 0.4)) {
      const sides = hostSide ? [[-hostSide, door.x - hostSide * (door.w / 2 + 0.45)], [hostSide, hostSide > 0 ? hostP.rect[2] + 0.35 : hostP.rect[0] - 0.35]] : (door.x < W / 2 ? [1, -1] : [-1, 1]).map((g) => [g, door.x + g * (door.w / 2 + 0.45)]);
      for (const [sg, xa] of sides) {
        const avail = sg > 0 ? W - xa : xa;
        // (shorter, 0.4 m at a time, where what stands in the room is in the way)
        const bnY = 0.05 + 0.55 + 1.1 + 0.5;
        let len = avail - 0.3 <= 3.9 ? avail - 0.02 : 3.6;
        while (len >= 2.0 && hitAny([Math.min(xa, xa + sg * len), 0, Math.max(xa, xa + sg * len), bnY], 0.02)) len -= 0.4;
        if (len < 2.0) continue;
        const bn = L.bench0 = L.roll('lounge', null, { kind: ['bench'], back: ['none'], cover: ['fabric', 'vinyl'] }, { w: Math.min(1.8, len - 0.5) }), bf = L.fp(bn), bD = bf.mx[1] - bf.mn[1], bW = bf.mx[0] - bf.mn[0];
        const k0 = L.roll('partition', 'restaurant'), maxW = { halfwall: 3.0, glasswall: 2.4, slats: 2.4, planter: 2.0, lattice: 1.8 }[k0.kind] || 1.8;
        const n = Math.ceil(len / maxW), pw = (len - (n - 1) * 0.004) / n;
        const ps = L.roll('partition', 'restaurant', { kind: [k0.kind] }, { w: pw, h: Math.min(k0.h, H - 0.3) }), pf = L.fp(ps), pd = pf.mx[1] - pf.mn[1];
        const yPc = 0.05 + bD + 1.1 + pd / 2, xb = xa + sg * len;
        const r = [Math.min(xa, xb), 0, Math.max(xa, xb), yPc + pd / 2];
        if (hitAny(r, 0.02)) continue;
        const n0 = L.pieces.length;
        for (let i = 0; i < n; i++) L.put(ps, xa + sg * (pw / 2 + i * (pw + 0.004)), yPc, 0, 0, { role: 'partition', group: 'partition' });
        const bx = xa + sg * (0.2 + bW / 2), b = putAt(bn, bx, 0.05 + bD / 2, Math.PI, 0, { role: 'bench', group: 'wait' });
        const tg = b.seats && b.seats.length ? seatTargets(b, 'a bench') : [];
        out.targets.push(...tg);
        const keepR = [r[0], 0, r[2], yPc + pd / 2 + 0.3];
        keep.push(keepR);
        nookRec = { ps: L.pieces.slice(n0), keepR, tg };
        break;
      }
    }

    // ---- booths: down a wall, perpendicular to it ----------------------------------------------------
    // benches perpendicular to the wall, a table between each facing pair (its end to the wall), the
    // next pair's bench back to back with this one's; s0..s1 along the wall, at(s, t) the room point s
    // along it, t in from it, u along it and n in from it
    const bStyle = { family: jp ? 'famires' : 'diner', pizzeria: 'fastfood', steakhouse: 'steakhouse', seafood: 'pub', mexican: scheme === 'booths' ? 'pub' : 'fastfood', fastfood: 'fastfood', yakiniku: 'famires', kaiten: 'famires' }[vid] || 'diner';
    const bo = L.roll('booth', bStyle, { layout: ['single'], people: ['2'] }), bof = L.fp(bo), bLen = bof.mx[0] - bof.mn[0], bD = bof.mx[1] - bof.mn[1];
    const btb = vid === 'yakiniku' ? L.roll('table', 'yakiniku', { shape: ['rectangle'] }, { D: 0.8, W: 1.2 }) : L.roll('table', vid === 'steakhouse' ? 'restaurant' : vid === 'seafood' || vid === 'italian' || (vid === 'mexican' && scheme === 'booths') ? 'dining' : vid === 'fastfood' ? 'fastfood' : 'diner', { shape: vid === 'steakhouse' ? ['rectangle'] : vid === 'seafood' || vid === 'mexican' || vid === 'italian' ? ['rectangle'] : ['booth'] }, { D: Math.min(1.2, bLen - 0.08), W: 0.76 });
    const btf = L.fp(btb), unit = 2 * bD + (btf.mx[0] - btf.mn[0]) - 0.06;
    let nb = 0;
    const boothRun = (s0, s1, at, u, n) => {
      const cnt = Math.floor((s1 - s0 + 0.02) / (unit + 0.02));
      const aF = Math.atan2(u[0], -u[1]), aB = Math.atan2(-u[0], u[1]), aT = Math.atan2(-n[0], n[1]);
      let k = 0;
      for (let i = 0; i < cnt; i++) {
        const c = s0 + (s1 - s0) / 2 + (i - (cnt - 1) / 2) * (unit + 0.02), grp = 'booth' + nb++;
        const tl = btf.mx[1] - btf.mn[1];
        const r0 = [at(c - unit / 2, 0), at(c + unit / 2, 0.05 + bLen + 0.05)], rr = [Math.min(r0[0][0], r0[1][0]), Math.min(r0[0][1], r0[1][1]), Math.max(r0[0][0], r0[1][0]), Math.max(r0[0][1], r0[1][1])];
        if (hitAny(rr, 0)) continue;
        L.put(bo, ...at(c - unit / 2 + bD / 2, 0.05 + bLen / 2), aF, 0, { role: 'booth', group: grp, atWindow: true });
        L.put(bo, ...at(c + unit / 2 - bD / 2, 0.05 + bLen / 2), aB, 0, { role: 'booth', group: grp, atWindow: true });
        // (its table end to the wall as the benches are: at the glass with them)
        const t = putAt(btb, ...at(c, 0.05 + tl / 2), aT, 0, { role: 'booth table', group: grp, atWindow: true });
        out.targets.push({ what: 'a booth', p: at(c, 0.05 + bLen + 0.3), r: 0.35 });
        dress(t, grp);
        k++;
      }
      return k;
    };
    // along the front glass either side of the way in (and the host's place)
    if (V.front === 'booths') {
      const hk = keep.slice(room.wc ? 3 : 1);
      const lo = Math.min(door.x - door.w / 2 - 0.45, ...hk.map((k) => k[0])), hi = Math.max(door.x + door.w / 2 + 0.45, ...hk.map((k) => k[2]));
      let any = 0;
      if (zy1 - (0.05 + bLen + 1.0) >= 1.9) for (const [a, b] of [[0.05, lo], [hi, W - 0.05]]) any += boothRun(a, b, (s, t) => [s, t], [1, 0], [0, 1]);
      if (any) zy0 = Math.max(zy0, 0.05 + bLen + 1.0);
    }
    // (a small fast-food, plate-lunch or barbecue place, its floor too shallow for the booths before the glass
    // or many tables: a window counter with stools along the front either side of the way in)
    if ((vid === 'fastfood' || vid === 'platelunch' || vid === 'bbq' || (vid === 'takeout' && zy1 >= 1.3)) && zy0 < 1.0 && zy1 - zy0 < 3.0) {
      const y = frontLedge(L, room, Math.max(0.1, zx0 - 0.2), Math.min(W - 0.1, zx1 + 0.2), out, 'cafe');
      if (y != null) zy0 = Math.max(zy0, y);
    }
    const ledged = zy0 >= 1.0;
    // the sample case in the front glass beside the door, its plastic food to the street
    if (V.front === 'sample' && (vid !== 'soba' || R() < 0.5)) {
      const want = 1.2 + 0.6 * R();
      for (const sg of door.x < W / 2 ? [1, -1] : [-1, 1]) {
        const room0 = sg > 0 ? W - 0.1 - (door.x + door.w / 2 + 0.3) : door.x - door.w / 2 - 0.3 - 0.1;
        if (room0 < 0.9) continue;
        const sc = L.rolled('display', 'shokudo', { kind: ['sample'] }, { w: Math.min(want, room0) }), f = L.fp(sc), hw = (f.mx[0] - f.mn[0]) / 2;
        const x = door.x + sg * (door.w / 2 + 0.3 + hw);
        if (x - hw < 0.1 || x + hw > W - 0.1) continue;
        const r = [x - hw, 0.05, x + hw, 0.05 + f.mx[1] - f.mn[1]];
        if (L.pieces.some((p) => !p.on && !p.flat && rectHit(p.rect, r, 0.1))) continue;
        putAt(sc, x, 0.05 + (f.mx[1] - f.mn[1]) / 2, 0, 0, { role: 'sample case', atWindow: true });
        keep.push([r[0] - 0.05, 0, r[2] + 0.05, r[3] + 0.6]);
        break;
      }
    }
    // (the ticket machine just inside, beside the way in, its buttons to those coming in)
    if ((vid === 'shokudo' || vid === 'soba' || vid === 'gyudon' || vid === 'ramen') && W >= (vid === 'ramen' ? 5.5 : 4.5) && R() < { shokudo: 0.6, soba: 0.35, gyudon: 0.7, ramen: 0.85 }[vid]) { const t = entryPiece(L.roll('vending', 'shokken', { kind: ['ticket'] }), 'ticket machine', true); if (t) out.targets.push({ what: 'the ticket machine', p: [t.x - t.sg * (t.ex / 2 + 0.45), t.y], r: 0.3 }); }

    // ---- conveyor sushi: the lane down the floor --------------------------------------------------
    // (INTERIORS_GUIDE.md 3: the belt passes every seat; the booths at right angles to it, their
    // tables' ends to the belt, an aisle along the far wall behind them; stools along its other side
    // at the taps, 0.62 m apart; a narrow room's lane has stools down both sides and no booths)
    if (V.side === 'kaiten') {
      const cs = L.roll('chair', null, { kind: ['stool'], height: ['low'], back: ['none', 'low'], frame: ['chrome', 'powder'] }), csf = L.fp(cs), csD = csf.mx[1] - csf.mn[1];
      const booths = W >= 8, ly0 = Math.max(zy0, 1.9);
      let ly1 = Math.min(zy1, room.wc ? D - wcD - T - 1.2 : zy1);
      const lD = 1.1, tNear = booths ? 0.95 + 0.05 + bLen + 0.05 : 0.9 + 0.12 + csD, lx = fw.wx + fw.inX * (tNear + lD / 2);
      let lane = null;
      for (let len = Math.min(9.6, ly1 - ly0); len >= 2.4 && !lane; len -= 0.6) {
        const r = [lx - lD / 2, ly0, lx + lD / 2, ly0 + len];
        if (hitAny(r, 0.05)) continue;
        lane = putAt(L.rolled('display', 'kaiten', null, { w: len, d: lD }), lx, ly0 + len / 2, Math.PI / 2, 0, { role: 'sushi lane' });
      }
      if (lane) {
        const len = lane.rect[3] - lane.rect[1], ns = Math.max(1, Math.floor((len - 0.1) / 0.62)), yS = (i) => lane.rect[1] + (len - 0.62 * ns) / 2 + 0.62 * (i + 0.5);
        const stoolRow = (sg) => { const xe = lx + sg * lD / 2; for (let i = 0; i < ns; i++) out.targets.push(...seatTargets(L.put(cs, xe + sg * (0.06 + csf.mx[1]), yS(i), -sg * Math.PI / 2, 0, { role: 'counter stool', group: 'lane' }), 'a stool')); };
        stoolRow(fw.inX);
        if (booths) { const xe = lx - fw.inX * lD / 2; boothRun(lane.rect[1], lane.rect[3], (s, t) => [xe - fw.inX * t, s], [0, 1], [-fw.inX, 0]); }
        else stoolRow(-fw.inX);
        setSide(fw.wx, lx + fw.inX * (lD / 2 + 0.06 + csD + 0.9));
        sideDone = true;
      }
    }
    // ---- a soba shop's zashiki down the far wall ----------------------------------------------------
    // (a raised tatami platform, its back to the wall, low tables in a row with zabuton either side,
    // the step stone before it; a room 7.5 m wide and 8.5 deep or more)
    if (V.far === 'zashiki' && W >= 7.5 && zy1 >= 5.2) {
      const zab = L.roll('lounge', 'washitsu', { kind: ['zabuton'] }), zf = L.fp(zab), zD = zf.mx[1] - zf.mn[1], Dz = 0.8 + 2 * zD + 0.27;
      const z0 = Math.max(zy0, 2.2), z1 = Math.min(zy1, room.wc ? D - wcD - T - 1.2 : zy1), Wp = Math.min(9.0, z1 - z0);
      const r = [Math.min(fw.wx, fw.wx + fw.inX * (Dz + 0.9)), z0, Math.max(fw.wx, fw.wx + fw.inX * (Dz + 0.9)), z0 + Wp];
      if (Wp >= 3.0 && !hitAny(r, 0.05)) {
        const tbl = L.roll('table', 'chabudai', { shape: ['rectangle'] }, { W: 1.2, D: 0.8 }), tD = depthOf(L, tbl), ns = 2, bay = Math.max(1.2, ns * 0.62) + 0.2, n = Math.floor((Wp - 0.3 + 0.05) / (bay + 0.05));
        if (n >= 1) {
          const sp = L.roll('platform', 'zashiki', { pit: ['none'], edges: ['both'], stepstone: ['stone'] }, { W: Wp, D: Dz, pitW: 1.3, pitD: 1.3 });
          sp.stepX = +(fw.wx === 0 ? -Wp / 2 + 0.6 : Wp / 2 - 0.6).toFixed(3);
          const P = L.put(sp, fw.wx + fw.inX * (0.01 + Dz / 2), z0 + Wp / 2, fw.a, 0, { role: 'zashiki' }), at = (x, y) => toRoom([x, y], P.x, P.y, P.a), h = sp.h;
          const ty = -Dz / 2 + 0.15 + zD + 0.04 + tD / 2, off = tD / 2 + 0.04, span = n * bay + (n - 1) * 0.05;
          for (let i = 0; i < n; i++) {
            const x = -span / 2 + bay / 2 + i * (bay + 0.05), grp = 'zashiki' + i, t = putAt(tbl, ...at(x, ty), fw.a, h, { role: 'low table', on: P, group: grp });
            putAt(dz('shokudo', { kind: ['caddy', 'jug'] }), ...at(x - 0.25, ty), fw.a, t.z1, { role: 'caddy', on: t, group: grp });
            for (let k = 0; k < ns; k++) {
              const lx = x + (k - (ns - 1) / 2) * 0.62;
              putAt(zab, ...at(lx, ty - off - zD / 2), fw.a + Math.PI, h, { role: 'zabuton', on: P, group: grp });
              putAt(zab, ...at(lx, ty + off + zD / 2), fw.a, h, { role: 'zabuton', on: P, group: grp });
            }
          }
          out.targets.push({ what: 'the zashiki step', p: toRoom([sp.stepX, -Dz / 2 - 0.6], P.x, P.y, P.a), r: 0.35 });
          setSide(fw.wx, fw.wx + fw.inX * (Dz + 0.9));
        }
      }
    }
    // down the far wall (and a family restaurant's service wall, short of its server station's place)
    const farBooths = (wall, s0, s1) => {
      const at = (s, t) => [wall.wx + wall.inX * t, s];
      const k = boothRun(s0, s1, at, [0, 1], [wall.inX, 0]);
      if (k) setSide(wall.wx, wall.wx + wall.inX * (0.05 + bLen + 0.8));
      return k;
    };
    const fy0 = Math.max(zy0, Math.abs(door.x - fw.wx) < bLen + 0.9 + door.w / 2 ? 1.75 : zy0);
    // (only with an aisle left between them and the service wall's run)
    if (V.far === 'booths' && W >= 4.5 && zx1 - zx0 >= bLen + 0.05 + 0.9) farBooths(fw, fy0, (room.wc ? D - wcD - T - 1.2 : zy1) - 0.1);
    // (a taqueria's service wall kept clear by the way in for its salsa bar)
    if ((V.side === 'booths' || (V.side === 'bar' && vid === 'italian')) && !sideDone && W >= 6.4) farBooths(sw, Math.max(zy0, vid === 'mexican' && !jp ? 3.0 : 0, Math.abs(door.x - sw.wx) < bLen + 0.9 + door.w / 2 ? 1.75 : zy0), zy1 - (sit ? 1.7 : 0.1));
    // (the floor's set, rolled before the banquette so its two-tops take the same table and chair)
    const fl = V.floor === 'four' && vid === 'mexican' && scheme === 'booths' ? 'four-wood' : V.floor;
    const mk = {
      four: () => [L.roll('table', jp && vid === 'family' ? 'diner' : 'fastfood', { shape: ['square'] }, { W: 0.76 }), L.roll('chair', 'fastfood', { kind: ['side-chair'] }), 4, 0.65],
      'four-wood': () => [L.roll('table', 'dining', { shape: ['square'] }, { W: 0.8 }), L.roll('chair', 'dining', { kind: ['side-chair'] }), 4, 0.7],
      cloth: () => [L.roll('table', 'restaurant', { shape: ['square', 'round'] }, { W: 0.9 }), L.roll('chair', 'dining', { kind: ['side-chair', 'armchair'], back: ['upholstered', 'solid'] }), 4, 0.85],
      two: () => [L.roll('table', 'bistro', null), L.roll('chair', 'cafe', { kind: ['side-chair'], height: ['low'] }), 2, 0.7],
      high: () => [L.roll('table', 'bar', { height: ['bar'], shape: ['square', 'round'] }, { W: 0.76 }), stool, 4, 0.7],
      rect: () => [L.roll('table', 'izakaya', { shape: ['rectangle'] }, { W: 1.2, D: 0.75 }), L.roll('chair', jp ? 'dining' : 'fastfood', { kind: ['side-chair'] }), 'rect', 0.7],
      // (phase 3: a trattoria's checked cloths, a barbecue joint's picnic tables and benches, yakiniku's grill tables)
      checked: () => [L.roll('table', 'trattoria', { shape: ['square'] }, { W: 0.8 }), L.roll('chair', 'dining', { kind: ['side-chair'] }), 4, 0.75],
      picnic: () => [L.roll('table', 'dining', { shape: ['rectangle'] }, { W: 1.8, D: 0.8 }), L.roll('lounge', null, { kind: ['bench'], back: ['none'], finish: ['natural'], cover: ['fabric'] }, { w: 1.7, d: 0.36 }), 'bench', 0.95],
      grill: () => [L.roll('table', 'yakiniku', { shape: ['rectangle'] }, { W: 1.2, D: 0.8 }), L.roll('chair', 'dining', { kind: ['side-chair'] }), 'rect', 0.75],
    }[fl] || (() => null);
    const m0 = mk();
    // a bistro's banquette: benches down the far wall, a small table before each, a chair across it
    if (V.far === 'banquette') {
      const bq = L.roll('booth', 'cafe', { layout: ['single'], people: ['2'], cover: ['leather', 'fabric'] }), bqf = L.fp(bq), bqL = bqf.mx[0] - bqf.mn[0], bqD = bqf.mx[1] - bqf.mn[1];
      // (the house table and chair when the floor's are a chair's and small enough for a two-top)
      const fm = m0 && typeof m0[2] === 'number' && m0[1] !== stool && widthOf(L, m0[0]) <= 1.05 ? m0 : null;
      const tb = fm ? fm[0] : L.roll('table', 'bistro', null), tf = L.fp(tb), tw = tf.mx[0] - tf.mn[0], ch = fm ? fm[1] : L.roll('chair', 'cafe', { kind: ['side-chair'], height: ['low'] }), chf = L.fp(ch);
      const d = tw / 2 + chf.mx[1] - 0.1, bxA = Math.min(fw.wx, fw.wx + fw.inX * (0.05 + bqD + 0.08 + tw + d + chf.mx[1])), bxB = Math.max(fw.wx, fw.wx + fw.inX * (0.05 + bqD + 0.08 + tw + d + chf.mx[1]));
      // (below the waiting nook, or whatever else is kept clear at the front of the run)
      const b0 = Math.max(zy0, Math.abs(door.x - fw.wx) < 1.6 + door.w / 2 ? 1.75 : 0.4, ...keep.filter((k) => k[1] < 1 && k[0] < bxB && k[2] > bxA).map((k) => k[3] + 0.1)), b1 = (room.wc ? D - wcD - T - 1.2 : zy1) - 0.05;
      const n = Math.floor((b1 - b0 + 0.01) / (bqL + 0.01));
      for (let i = 0; i < n; i++) {
        const y = b0 + bqL / 2 + i * (bqL + 0.01) + (b1 - b0 - n * (bqL + 0.01)) / 2, grp = 'banq' + i, tx = fw.wx + fw.inX * (0.05 + bqD + 0.08 + tw / 2);
        L.put(bq, fw.wx + fw.inX * (0.05 + bqD / 2), y, Math.atan2(fw.inX, 0), 0, { role: 'banquette', group: grp, atWindow: true });
        L.put(tb, tx, y, 0, 0, { role: 'table', group: grp });
        out.targets.push(...seatTargets(L.put(ch, tx + fw.inX * d, y, Math.atan2(-fw.inX, 0), 0, { role: 'chair', group: grp }), 'a chair'));
        out.targets.push({ what: 'the banquette', p: [tx + fw.inX * (d + chf.mx[1] + 0.35), y], r: 0.35 });
      }
      if (n) setSide(fw.wx, fw.wx + fw.inX * (0.05 + bqD + 0.08 + tw + (d - tw / 2) + chf.mx[1] + 0.75));
    }

    // ---- the pieces a kind must have on its walls, before the tables take the floor ------------------
    // (against a wall, its front to the room, clear of the glass, the doors and what stands, an aisle
    // kept before it: the server station by the kitchen, from the back; the meat case, the drink bar
    // and the salsa bar where the guests come in, from the front; then the partition between its doors)
    const wallPiece = (spec, role, fromBack, aisle = 0.9, past = 0, near = false) => {
      const f = L.fp(spec), w = f.mx[0] - f.mn[0], d = f.mx[1] - f.mn[1], tall = f.mx[2] > 0.8;
      const glassOn = (wall, a, b) => tall && (room.windows || []).some((g) => g.wall === wall && Math.min(b, g.b) - Math.max(a, g.a) > 0.02);
      const tries = [];
      for (const wl of [sw, fw]) {
        const name = wl.wx === 0 ? 'left' : 'right', ys = [];
        for (let y = 1.6 + w / 2; y <= zy1 + 0.3 + past - w / 2 + 1e-6; y += 0.25) ys.push(y);
        if (fromBack) ys.reverse();
        for (const y of ys) if (!glassOn(name, y - w / 2, y + w / 2)) tries.push({ x: wl.wx + wl.inX * (0.02 + d / 2), y, a: wl.a, r: [Math.min(wl.wx, wl.wx + wl.inX * (0.02 + d + aisle)), y - w / 2, Math.max(wl.wx, wl.wx + wl.inX * (0.02 + d + aisle)), y + w / 2] });
      }
      // (not on the back wall when it may stand past the floor: a fast-food place's restrooms open there)
      if (room.hasBack && !past) for (let x = 0.4 + w / 2; x <= W - 0.4 - w / 2 + 1e-6; x += 0.25) {
        if (Math.abs(x - kx) < w / 2 + 0.9 || Math.abs(x - (right ? 0.6 : W - 0.6)) < w / 2 + 0.9 || Math.abs(x - out.passX) < w / 2 + 0.85) continue;
        tries.push({ x, y: D - 0.02 - d / 2, a: 0, r: [x - w / 2, D - 0.02 - d - aisle, x + w / 2, D] });
      }
      // (near: the places nearest the kitchen door first, none past 5 m of it: the bus station)
      if (near) { tries.sort((p, q) => Math.hypot(p.x - kx, p.y - D) - Math.hypot(q.x - kx, q.y - D)); tries.splice(0, tries.length, ...tries.filter((t) => Math.hypot(t.x - kx, t.y - D) <= 5)); }
      for (const t of tries) {
        const pr = rectOf([-w / 2, -d / 2], [w / 2, d / 2], t.x, t.y, t.a);
        if (pr[0] < 0.01 || pr[2] > W - 0.01 || hitAny(t.r, 0.05) || (out.staff || []).some((q) => rectHit(q, t.r))) continue;
        // (the back hall's door kept clear: its swing and the way up to it)
        if (room.hasBack && rectHit(rectOf([-w / 2, -d / 2], [w / 2, d / 2], t.x, t.y, t.a), [(right ? 0.6 : W - 0.6) - 0.55, D - 1.0, (right ? 0.6 : W - 0.6) + 0.55, D])) continue;
        // (and the kitchen's)
        if (rectHit(rectOf([-w / 2, -d / 2], [w / 2, d / 2], t.x, t.y, t.a), [kx - 0.55, D - 1.0, kx + 0.55, D])) continue;
        const p = putAt(spec, t.x, t.y, t.a, 0, { role });
        // (the room still walkable: every seat so far, the way to the kitchen's and the back hall's
        // doors, a corner restroom's)
        const g = I.grid({ room: { W, D }, pieces: L.pieces, walls: [], doors: room.doors }), reach = I.flood(g, door);
        const ways = [...out.targets.map((q) => [q.p[0], q.p[1], q.r || 0.2]), [kx, D - 0.45, 0.3], ...(room.hasBack ? [[right ? 0.6 : W - 0.6, D - 0.45, 0.3]] : [])];
        if (!ways.every(([x, y, r]) => reach(x, y, r)) || !reach(...before(p, 0.45), 0.3)) { L.pieces.pop(); continue; }
        keep.push(t.r); p.keepR = t.r;
        out.targets.push({ what: 'the ' + role, p: before(p, 0.45), r: 0.3 });
        return p;
      }
      return null;
    };
    out.passX = right ? Math.max(W / 2, zx1 - 1.0) : Math.min(W / 2, zx0 + 1.0);
    // (the kind's own piece first, then the server station; each tried at its full length, then shorter,
    // then with a narrower aisle before it)
    // (past: how far beyond the dining floor's back edge it may stand: a fast-food place's drinks and
    // its tray return beside the queue at the order counter)
    const wallTry = (make, ws, role, fromBack, past = 0, near = false) => {
      for (const aisle of [0.9, 0.75]) for (const w of ws) { const p = wallPiece(make(w), role, fromBack, aisle, past, near); if (p) return p; }
      return null;
    };
    // (INTERIORS_GUIDE.md 3: a dining room of 60 sq m and more busses to a station by the kitchen door: a
    // cabinet with its tubs, or in Japan a bus cart, the dishes then wheeled through; first, the
    // wall by the kitchen door being the one place it can go)
    // (a piece the kind must have that finds no wall with the bus station standing: the bus station
    // taken up, that piece put, the bus station tried again)
    let bus = null;
    const placeBus = () => { bus = sit && W * D >= 60 ? wallTry((w) => L.rolled('station', jp ? 'wagon' : 'bus', jp ? null : { kind: R() < 0.7 ? ['bus'] : ['buscart'] }, { w }), jp ? [1.0, 0.85] : [1.4, 1.1, 0.9], 'bus station', true, 0, true) : null; };
    // (and then, still none: the waiting nook taken up; then the host stand moved up by the door, side-on)
    const must = (put) => {
      if (put()) return;
      if (bus) {
        L.pieces.splice(L.pieces.indexOf(bus), 1); keep.splice(keep.indexOf(bus.keepR), 1); out.targets.splice(out.targets.findIndex((q) => q.what === 'the bus station'), 1); bus = null;
        const ok = put(); placeBus();
        if (ok) return;
      }
      if (nookRec) {
        for (const q of nookRec.ps) L.pieces.splice(L.pieces.indexOf(q), 1);
        keep.splice(keep.indexOf(nookRec.keepR), 1);
        for (const t of nookRec.tg) out.targets.splice(out.targets.indexOf(t), 1);
        nookRec = null;
        if (put()) return;
      }
      if (hostRec && hostRec.h.yIn > 0.35) {
        const { hs, h, tg } = hostRec;
        L.pieces.splice(L.pieces.indexOf(h.p), 1); keep.splice(keep.indexOf(h.keepR), 1); out.targets.splice(out.targets.indexOf(tg), 1); hostRec = null;
        const h2 = entryPiece(hs, 'host stand', true, 0.35);
        if (h2) hostAt(hs, h2);
        put();
        // (none by the door then: wherever it goes once the piece stands, the other side of the way in)
        const h3 = h2 ? null : (D >= 7 && entryPiece(hs, 'host stand', true, 1.5)) || entryPiece(hs, 'host stand', true, 0.9) || entryPiece(hs, 'host stand', true, 0.35);
        if (h3) hostAt(hs, h3);
      }
    };
    placeBus();
    if (vid === 'steakhouse') must(() => wallTry((w) => L.rolled('display', 'steakhouse', null, { w }), [1.5, 1.2], 'meat case', false));
    if (vid === 'family' && jp) must(() => wallTry((w) => L.roll('station', 'drinkbar', null, { w }), [1.8, 1.3], 'drink bar', false));
    if (vid === 'mexican' && !jp) must(() => wallTry((w) => L.rolled('station', 'taqueria', { kind: ['salsa'] }, { w }), [1.2, 0.95], 'salsa bar', !sit));
    if (vid === 'fastfood') { wallTry((w) => L.roll('station', 'drinkbar', null, { w }), [1.8, 1.3], 'drink fountain', false, 1.2); wallTry((w) => L.rolled('station', 'fastfood', { kind: ['trayreturn'] }, { w }), [1.2, 0.8, 0.6], 'tray return', false, 1.2); }
    if (vid === 'bbq') wallTry((w) => L.rolled('station', 'taqueria', { kind: ['salsa'] }, { w }), [1.2, 0.95], 'fixings bar', true);
    if (sit && W * D >= 35) must(() => wallTry((w) => L.rolled('station', jp && vid === 'family' ? 'famires' : 'restaurant', { kind: ['server'] }, { w }), [1.2, 0.95], 'server station', true));
    // ---- a buffet's steam-table islands ------------------------------------------------------------
    // (INTERIORS_GUIDE.md 3: two or three steam tables end to end down the middle of the floor, the
    // guests round them on both sides, 1.2 m kept clear all round; two islands in a floor 11 m wide)
    let isle = false;
    if (V.buffet) {
      const avail = Math.min(7.4, zy1 - zy0 - 2.4), nI = zx1 - zx0 >= 11 ? 2 : 1;
      if (avail >= 1.6 && zx1 - zx0 >= 3.4) {
        const n0 = Math.max(1, Math.min(3, Math.floor((avail + 0.02) / 2.0)));
        for (let k = 0; k < nI; k++) {
          const xc = nI === 1 ? (zx0 + zx1) / 2 : zx0 + (zx1 - zx0) * (k ? 0.73 : 0.27);
          // (in the middle of the floor; else one steam table fewer, or the run pushed back, clear of what
          // stands by the way in: the host's place, a waiting nook)
          let done = false;
          const tries = [];
          for (let n = n0; n >= 1; n--) tries.push([n, Math.min(3.0, Math.max(1.5, (avail - 0.02 * (n - 1)) / n))]);
          for (const w of [2.4, 1.8, 1.5]) if (w < tries[tries.length - 1][1] - 0.01) tries.push([1, w]);
          for (const [n, tw] of tries) {
            if (done) break;
            const st = L.rolled('station', 'buffet', { kind: ['steam'] }, { w: tw }), sf = L.fp(st), sW = sf.mx[0] - sf.mn[0], sD = sf.mx[1] - sf.mn[1];
            const runL = n * sW + (n - 1) * 0.01;
            for (const yc of [(zy0 + zy1) / 2, zy1 - 1.2 - runL / 2]) {
              if (yc - runL / 2 - 1.2 < zy0 - 0.01 && yc !== (zy0 + zy1) / 2) continue;
              if (hitAny([xc - sD / 2 - 0.9, yc - runL / 2 - 0.9, xc + sD / 2 + 0.9, yc + runL / 2 + 0.9], 0)) continue;
              for (let i = 0; i < n; i++) putAt(st, xc, yc - runL / 2 + sW * (i + 0.5) + 0.01 * i, Math.PI / 2, 0, { role: 'steam table', group: 'buffet' + k });
              isle = done = true;
              keep.push([xc - sD / 2 - 1.2, yc - runL / 2 - 1.2, xc + sD / 2 + 1.2, yc + runL / 2 + 1.2]);
              out.targets.push({ what: 'the buffet', p: [xc + sD / 2 + 0.6, yc], r: 0.3 }, { what: 'the buffet', p: [xc - sD / 2 - 0.6, yc], r: 0.3 });
              break;
            }
          }
        }
      }
    }

    // (a floor too small for an island: the steam tables against a wall, then the drink station and
    // the soft-serve machine)
    if (V.buffet) {
      if (!isle) must(() => wallTry((w) => L.rolled('station', 'buffet', { kind: ['steam'] }, { w }), [3.0, 2.4, 1.8, 1.5], 'steam table', false));
      must(() => wallTry((w) => L.roll('station', 'drinkbar', null, { w }), [2.4, 1.8, 1.3, 1.0], 'drink station', false, isle ? 0 : 1.0));
      wallTry(() => L.rolled('equipment', 'icecream', { kind: ['soft-serve'] }), [0], 'soft-serve', false);
    }
    // ---- the table sets on the floor --------------------------------------------------------------
    // four-tops (a chair a side), close two-tops (a chair either side, 0.6 m between: a bistro's),
    // tablecloth four-tops (a steakhouse's, 1.0 m between), high-tops with four stools (a raw bar's
    // floor), rectangular tables for four (two chairs a long side: Japan's); on a grid over the floor
    // left, none where it would stand in what is kept or stood
    // (a square four-top's floor seated as the same table's oblong for four, two a side, when that
    // seats more: a narrow floor's)
    const geom = (made) => {
      const [tb, ch, n, ai] = made, tf = L.fp(tb), cf = L.fp(ch), tw = tf.mx[0] - tf.mn[0], tdp = tf.mx[1] - tf.mn[1];
      const bar = ch === stool, d = n === 'bench' ? tdp / 2 + 0.1 - cf.mn[1] : (n === 'rect' ? tdp : tw) / 2 + cf.mx[1] - (bar ? 0.06 : 0.12);
      const setW = n === 'bench' ? Math.max(tw, cf.mx[0] - cf.mn[0]) + 0.1 : n === 'rect' ? Math.max(tw, 2 * (cf.mx[0] - cf.mn[0]) + 0.1) : 2 * (d + cf.mx[1]) + 0.1;
      const setD = n === 'rect' || n === 'bench' || n === 4 ? (n === 'rect' || n === 'bench' ? 2 * (d + cf.mx[1]) + 0.1 : setW) : Math.max(tdp, cf.mx[0] - cf.mn[0]);
      const fit = Math.floor((zx1 - zx0 + ai - 0.4) / (setW + ai)) * Math.floor((zy1 - zy0 + ai - 0.4) / (setD + ai)) * (n === 2 ? 2 : 4);
      return { tb, ch, n, ai, tf, cf, tw, tdp, bar, d, setW, setD, fit };
    };
    let made = m0 ? geom(m0) : null;
    if (made && made.n === 4 && !made.bar) {
      const alt = geom([Object.assign({}, made.tb, { shape: 'rectangle', W: 1.2, D: 0.76 }), made.ch, 'rect', made.ai]);
      if (alt.fit > made.fit) made = alt;
    }
    // (none fit: the same table for two, a chair either side)
    if (made && !made.fit && made.n !== 2 && made.n !== 'bench') { const two = geom([made.n === 'rect' ? Object.assign({}, made.tb, { shape: 'square', W: 0.76, D: 0.76 }) : made.tb, made.ch, 2, made.ai]); if (two.fit) made = two; }
    if (made && zx1 - zx0 > 1.2 && zy1 - zy0 > 1.2) {
      const { tb, ch, n, ai, tw, cf, bar, d } = made;
      const { setW, setD } = made;
      const SIDES = n === 4 ? [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, -1, Math.PI], [0, 1, 0]] : n === 2 ? [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]] : n === 'bench' ? [[0, -1, 0], [0, 1, Math.PI]] : [[-0.25, -1, Math.PI], [0.25, -1, Math.PI], [-0.25, 1, 0], [0.25, 1, 0]];
      const seatRole = bar ? 'stool' : n === 'bench' ? 'table bench' : 'chair';
      // (the layout's field, VENUE_FIXTURES_PLAN.md 6: rows staggered half a pitch, or square
      // four-tops turned 45 degrees: a turned set's chairs move in to the diagonals, so it fits the
      // same square)
      const ang = V.field === 'angled' && n === 4 && !bar ? Math.PI / 4 : 0, stag = V.field === 'stagger';
      const px = setW + ai, py = setD + ai, m = 0.2;
      let ng = 0, rows = null, cols = null;
      const sets = [];
      // (rows: the main grid's row lines, which a later grid and the gap fill keep to, so the room
      // reads as rows of tables down its length, not sets scattered wherever one fits)
      // (an aisle eased by up to a fifth, never under 0.6 m, when that fits one more column or row:
      // a floor just short of two columns of a steakhouse's sets takes both)
      const pitch = (len, set) => {
        const n0 = Math.floor((len + ai - 2 * m) / (set + ai)), a2 = Math.max(0.6, ai * 0.8), n1 = Math.floor((len + a2 - 2 * m) / (set + a2));
        return n1 > n0 ? [n1, set + Math.max(a2, (len - 2 * m - n1 * set) / Math.max(1, n1 - 1) - 1e-6)] : [n0, set + ai];
      };
      const grid = (gx0, gx1, gy0, gy1, near, keep) => {
        const [nx, px] = pitch(gx1 - gx0, setW);
        const ys = keep ? keep.filter((y) => y - setD / 2 >= gy0 + m - 1e-6 && y + setD / 2 <= gy1 - m + 1e-6) : null;
        const [nyg, py] = pitch(gy1 - gy0, setD), ny = ys ? ys.length : nyg;
        // (the grid's slack: centered, or pushed to an end of the floor, whichever keeps more sets clear
        // of the way in and what stands)
        const sx = (gx1 - gx0 - 2 * m) - (nx * px - (px - setW)), sy = (gy1 - gy0 - 2 * m) - (ny * py - (py - setD));
        const at = (i, j, fx, fy) => [gx0 + m + setW / 2 + i * px + sx * fx + (stag && j % 2 ? px / 2 : 0), ys ? ys[j] : gy0 + m + setD / 2 + j * py + sy * fy];
        const clear = (x, y) => (!stag || x + setW / 2 <= gx1 - m + 1e-6) && !hitAny([x - setW / 2, y - setD / 2, x + setW / 2, y + setD / 2], near);
        let best = null;
        for (const [fx, fy] of [[0.5, 0.5], [0.5, 1], [0.5, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]) {
          let c = 0;
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (clear(...at(i, j, fx, fy))) c++;
          if (!best || c > best.c) best = { c, fx, fy };
        }
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const [x, y] = at(i, j, best.fx, best.fy);
        if (!clear(x, y)) continue;
        const grp = 'table' + ng++, t = L.put(tb, x, y, ang, 0, { role: 'table', group: grp }), tg = [], ca = Math.cos(ang), sa = Math.sin(ang);
        for (const [dx, dy, a] of SIDES) {
          const ox = n === 'rect' ? dx * tw : dx * d, oy = dy * d, cx = x + ox * ca - oy * sa, cy = y + ox * sa + oy * ca;
          tg.push(...seatTargets(L.put(ch, cx, cy, a + ang, 0, { role: seatRole, group: grp }), bar ? 'a stool' : 'a chair'));
        }
        out.targets.push(...tg); sets.push({ grp, tg });
        dress(t, grp);
        }
      };
      grid(zx0, zx1, zy0, zy1, 0.55);
      { const tt = L.pieces.filter((q) => q.role === 'table' && /^table/.test(q.group || '')); if (tt.length) { rows = [...new Set(tt.map((q) => q.y))].sort((a, b) => a - b); cols = [...new Set(tt.map((q) => q.x))].sort((a, b) => a - b); } }
      // (and the floor before the service wall's run, the bar's or the counter's, from the glass)
      if (sideFront && sideFront.y1 - zy0 > setD + 0.4) grid(right ? zx1 - 0.3 : 0.3, right ? W - 0.3 : zx0 + 0.3, zy0, sideFront.y1, Math.max(0.55, ai), rows);
      // (and past its back end, where the service wall is free)
      if (sideFront && zy1 - sideFront.y2 > setD + 0.4) grid(right ? zx1 - 0.3 : 0.3, right ? W - 0.3 : zx0 + 0.3, sideFront.y2, zy1, Math.max(0.55, ai), rows);
      // (a grid's aisles eased to 0.6 m can shut a wall-side seat in: a set the walker can't sit at
      // dropped, one at a time, the gap fill then taking the floor it leaves)
      for (let k = 0; k < sets.length; k++) {
        const reach = I.flood(I.grid({ room: { W, D }, pieces: L.pieces, walls: [], doors: room.doors }), door);
        const bad = sets.find((st) => !st.tg.every((q) => reach(q.p[0], q.p[1], q.r)));
        if (!bad) break;
        for (let i = L.pieces.length - 1; i >= 0; i--) if (L.pieces[i].group === bad.grp) L.pieces.splice(i, 1);
        for (const q of bad.tg) out.targets.splice(out.targets.indexOf(q), 1);
        sets.splice(sets.indexOf(bad), 1); k--;
      }
      // (then whatever floor the grids left between the booths, the wall pieces and the way in: a set
      // wherever one clears what stands by its aisle, kept only while every seat, the kitchen's door and
      // the back hall's stay reachable)
      // (the room's own sets first, then two-tops of the same table and chairs in the gaps left: most
      // dining rooms mix their fours with deuces along the walls)
      // (a two-top also turned, its chairs to the front and back: the narrow strip by a wall's run)
      const gaps = (g, rot = false) => {
        const cm = Math.max(0.55, g.ai), S = g.n === 4 || g.n === 'bench' ? SIDES : g.n === 2 ? (rot ? [[0, -1, Math.PI], [0, 1, 0]] : [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) : [[-0.25, -1, Math.PI], [0.25, -1, Math.PI], [-0.25, 1, 0], [0.25, 1, 0]];
        const sw2 = rot ? g.setD : g.setW, sd2 = rot ? g.setW : g.setD;
        // (the rows carried on past the grid's ends at its pitch; on each row the grid's columns first,
        // at its pitch across the room, then wherever a set clears)
        const yl = [], xs0 = 0.3 + sw2 / 2, xs1 = W - 0.3 - sw2 / 2;
        if (rows && !rot) {
          const p0 = rows.length > 1 ? rows[1] - rows[0] : py;
          for (let y = rows[0] - p0; y - sd2 / 2 >= 0.3 - 1e-6; y -= p0) yl.push(y);
          yl.push(...rows);
          for (let y = rows[rows.length - 1] + p0; y + sd2 / 2 <= zy1 + 0.4 + 1e-6; y += p0) yl.push(y);
        } else for (let y = 0.3 + sd2 / 2; y <= zy1 + 0.4 - sd2 / 2 + 1e-6; y += 0.2) yl.push(y);
        const xl = [];
        if (cols && !rot) { const q0 = cols.length > 1 ? cols[1] - cols[0] : px; for (let x = cols[0] - Math.floor((cols[0] - xs0) / q0) * q0; x <= xs1 + 1e-6; x += q0) xl.push(x); }
        for (let x = xs0; x <= xs1 + 1e-6; x += 0.2) xl.push(x);
        for (const y of yl) for (const x of xl) {
          if (y - sd2 / 2 < 0.3 - 1e-6 || y + sd2 / 2 > zy1 + 0.4 + 1e-6) continue;
          if (hitAny([x - sw2 / 2, y - sd2 / 2, x + sw2 / 2, y + sd2 / 2], cm)) continue;
          const n0 = L.pieces.length, t0 = out.targets.length, grp = 'table' + ng++, t = L.put(g.tb, x, y, 0, 0, { role: 'table', group: grp }); t.gap = rot ? 'rot' : 'gap';
          for (const [dx, dy, a] of S) {
            const cx = g.n === 'rect' ? x + dx * g.tw : x + dx * g.d, cy = y + dy * g.d;
            out.targets.push(...seatTargets(L.put(g.ch, cx, cy, a, 0, { role: g.bar ? 'stool' : g.n === 'bench' ? 'table bench' : 'chair', group: grp }), g.bar ? 'a stool' : 'a chair'));
          }
          const reach = I.flood(I.grid({ room: { W, D }, pieces: L.pieces, walls: [], doors: room.doors }), door);
          const ways = [...out.targets.map((q) => [q.p[0], q.p[1], q.r || 0.2]), [kx, D - 0.45, 0.3], ...(room.hasBack ? [[right ? 0.6 : W - 0.6, D - 0.45, 0.3]] : [])];
          if (!ways.every(([qx, qy, r]) => reach(qx, qy, r))) { L.pieces.length = n0; out.targets.length = t0; continue; }
          dress(t, grp);
        }
      };
      gaps(made);
      const deuce = n === 'bench' ? null : n === 2 ? made : geom([n === 'rect' ? Object.assign({}, tb, { shape: 'square', W: 0.76, D: 0.76 }) : tb, ch, 2, ai]);
      if (deuce && n !== 2) gaps(deuce);
      if (deuce) gaps(deuce, true);
    }
    // (the same counter kinds, the tables' grid set from the back leaving the front glass's 1.6 m
    // free: the window counter there after all)
    if ((vid === 'fastfood' || vid === 'platelunch' || vid === 'bbq' || (vid === 'takeout' && zy1 >= 1.3)) && !ledged && !L.pieces.some((q) => !q.on && !q.flat && !q.zone && q.z0 < 1.6 && q.rect[1] < 1.65 && q.rect[2] > zx0 - 0.2 && q.rect[0] < zx1 + 0.2)) {
      frontLedge(L, room, Math.max(0.1, zx0 - 0.2), Math.min(W - 0.1, zx1 + 0.2), out, 'cafe');
    }
    // yakiniku: a drop hood over every grill, from the ceiling, its rim 1.3 m over the floor
    if (vid === 'yakiniku' && H - 1.3 >= 0.9) {
      for (const t of L.pieces.filter((q) => q.spec.family === 'table' && q.spec.top === 'grill')) {
        const hd = L.rolled('equipment', 'yakiniku', { kind: ['drophood'] }, { h: Math.min(2.9, H - 1.3) });
        L.put(hd, (t.rect[0] + t.rect[2]) / 2, (t.rect[1] + t.rect[3]) / 2, 0, H - hd.h, { role: 'grill hood', group: t.group });
      }
    }
    // (most of them in use: plates of beef, sauce and a beer at the end across from the caddy)
    if (vid === 'yakiniku') {
      const xr = F.rng(((room.seed | 0) + 173) >>> 0), n0 = L.n; L.n += 7400;
      for (const t of L.pieces.filter((q) => q.spec.family === 'table' && q.spec.top === 'grill')) {
        if (xr() > 0.65) continue;
        const ex = t.rect[2] - t.rect[0], ey = t.rect[3] - t.rect[1]; if (Math.max(ex, ey) < 1.05 || Math.min(ex, ey) < 0.6) continue;
        const sp = L.roll('tradefix', 'yakiniku', { kind: ['meat'] }), e = 0.02 + sp.w / 2; putAt(sp, ex >= ey ? t.rect[0] + e : (t.rect[0] + t.rect[2]) / 2, ex >= ey ? (t.rect[1] + t.rect[3]) / 2 : t.rect[1] + e, ex >= ey ? 0 : Math.PI / 2, topOf(t), { role: 'plates of beef', on: t, group: t.group });
      }
      L.n = n0;
    }

    // ---- the doors, the restrooms, what fills the walls --------------------------------------------
    out.doors = [{ x: kx, w: 0.9, wall: 'back', kind: 'kitchen' }];
    if (room.hasBack) out.restroom = { x: right ? 0.6 : W - 0.6, side: right ? 'left' : 'right', pair: W >= 9.5 };
    const big = W * D >= 100;
    // (fitted to the run left: as long as it allows, within the kind's sizes)
    const station = (style, kind, role, max = 1) => ({ make: (len) => (len >= { drinkbar: 1.25, salsa: 0.95, water: 0.65, server: 0.95 }[kind] ? L.rolled('station', style, { kind: [kind] }, { w: Math.min({ drinkbar: 2.4, salsa: 1.5, water: 1.0, server: 1.5 }[kind], len - 0.05) }) : null), role, max });
    const plant = { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2 };
    const cooler = { make: one(L, 'cooler', 'cafe', { kind: ['upright'], goods: ['drinks'] }, { units: 1.5 }), role: 'drinks cooler', max: 1 };
    const wine = { make: varied(L, 'liquor', 'wineshop', { kind: ['rack'] }), role: 'wine rack', max: 2 };
    const FLOOR = {
      family: [...(big ? [station(jp ? 'famires' : 'restaurant', 'server', 'server station')] : []), ...(jp ? [station('famires', 'water', 'water station')] : []), plant],
      pizzeria: [cooler, plant],
      steakhouse: [...(big ? [station('restaurant', 'server', 'server station')] : []), wine, plant],
      seafood: [{ make: one(L, 'livetank', 'seafood', null), role: 'live tank', max: 1 }, ...(big ? [station('restaurant', 'server', 'server station')] : []), plant],
      mexican: [...(scheme === 'booths' ? [] : [cooler]), plant],
      bistro: [wine, plant],
      shokudo: [station('shokudo', 'water', 'water station'), cooler, plant],
      sushi: [jp ? station('shokudo', 'water', 'water station') : station('restaurant', 'server', 'server station'), plant],
      italian: [wine, ...(big ? [station('restaurant', 'server', 'server station')] : []), plant],
      buffet: [...(big ? [station('restaurant', 'server', 'server station')] : []), plant],
      bbq: [cooler, { make: bench(L, null, { kind: ['bench'], back: ['slat'], finish: ['natural'], cover: ['fabric'] }), role: 'bench', seat: true, max: 1 }, plant],
      platelunch: [cooler, { make: bench(L, 'diner', { kind: ['bench'] }), role: 'bench', seat: true, max: 1 }, plant],
      fastfood: [{ make: one(L, 'station', 'fastfood', { kind: ['trayreturn'] }), role: 'trash station', max: 1 }, plant],
      takeout: [cooler, { make: bench(L, 'diner', { kind: ['bench'] }), role: 'bench', seat: true, max: 1 }, plant],
      soba: [station('shokudo', 'water', 'water station'), ...(L.pieces.some((p) => p.role === 'zashiki') ? [{ make: one(L, 'lockers', 'genkan', { kind: ['getabako'] }), role: 'getabako', max: 1 }] : []), plant],
      yakiniku: [jp ? station('shokudo', 'water', 'water station') : station('restaurant', 'server', 'server station'), plant],
      gyudon: [station('shokudo', 'water', 'water station'), plant],
      ramen: [station('shokudo', 'water', 'water station'), { make: bench(L, null, { kind: ['bench'], back: ['slat'], finish: ['natural'], cover: ['fabric'] }), role: 'bench', seat: true, max: 1 }, plant],
      kaiten: [station('shokudo', 'water', 'water station'), { make: bench(L, null, { kind: ['bench'], back: ['slat'], finish: ['natural'], cover: ['fabric'] }), role: 'bench', seat: true, max: 1 }, plant],
    };
    // ---- a few pieces of the place's own (VENUE_FIXTURES_PLAN.md 6): each kind's short list, each piece
    // at its odds, rolled once a place by the room's seed; a family restaurant's pie case and capsule
    // toys by the door, a pizzeria's arcade cabinet and claw machine, a sushi bar's glass-door sake
    // fridge, a famires' capsule toys by the register
    {
      const xr = F.rng(((room.seed | 0) + 57) >>> 0);
      const dessert = { make: same(L, 'cooler', 'cafe', { kind: ['upright'], goods: ['prepared'] }, { units: 1 }), role: 'dessert case', max: 1 };
      const gacha = { make: same(L, 'vending', 'gacha', null), role: 'capsule toys', max: 1 };
      const crane = { make: same(L, 'arcade', 'arcade', { kind: ['crane'] }), role: 'claw machine', max: 1 };
      const cab = { make: same(L, 'arcade', 'bar', { kind: ['upright'] }), role: 'arcade game', max: 1 };
      const fridge = { make: same(L, 'cooler', 'cafe', { kind: ['upright'], goods: ['drinks'] }, { units: 1 }), role: 'sake fridge', max: 1 };
      const EXTRA = {
        family: [[dessert, jp ? 0.2 : 0.55], [gacha, jp ? 0.6 : 0.4], [crane, jp ? 0 : 0.2]],
        pizzeria: [[cab, 0.6], [crane, 0.35], [gacha, 0.3]],
        steakhouse: [[dessert, 0.25]],
        italian: [[dessert, 0.35]],
        bistro: [[dessert, 0.3]],
        mexican: [[gacha, 0.3]],
        fastfood: [[gacha, 0.3], [crane, jp ? 0 : 0.2]],
        buffet: [[dessert, 0.4], [crane, jp ? 0 : 0.25]],
        sushi: [[fridge, 0.5]],
        kaiten: [[gacha, 0.5]],
        yakiniku: [[fridge, 0.4]],
        shokudo: [[gacha, 0.2]],
        ramen: [[fridge, 0.3]],
        soba: [[fridge, 0.3]],
      };
      const got = (EXTRA[vid] || []).filter(([, odds]) => xr() < odds).map(([e]) => e);
      if (got.length && FLOOR[vid]) FLOOR[vid].splice(Math.max(0, FLOOR[vid].length - 1), 0, ...got);
    }
    const tags = (i) => (i % 3 !== 2 ? L.roll('menutags', 'izakaya', null, { w: 1.2 + 0.6 * R() }) : null);
    // (the newer kinds' boards and frames rolled 1.0 to 1.4 m wide, so a 1.6 m slot of the fill's
    // decor runs takes them and no wall stands bare for a too-wide board)
    const narrow = (style, kinds) => (i) => L.roll('walldecor', style, { kind: [kinds[i % kinds.length]] }, { w: 1.0 + 0.4 * R() });
    const DECOR = {
      family: { style: 'cafe', fix: { kind: ['frame', 'clock'] } },
      pizzeria: { style: 'diner', fix: { kind: ['neon', 'clock'] } },
      steakhouse: { style: ['farm', 'southwest', 'okinawa'].includes(look) ? 'western' : 'lodge', fix: { kind: ['head', 'frame'] } },
      seafood: { style: 'nautical', fix: { kind: ['wheel', 'lifering', 'head', 'frame'] } },
      mexican: look === 'okinawa' ? { style: 'okinawa', fix: { kind: ['frame', 'menuboard'] } } : { style: 'tavern', fix: { kind: ['neon', 'frame'] } },
      bistro: { style: 'cafe', fix: { kind: ['menuboard', 'frame'] } },
      shokudo: { style: 'izakaya', fix: { kind: ['menuboard', 'frame'] }, make: tags },
      sushi: { style: 'izakaya', fix: { kind: ['frame', 'menuboard'] }, make: jp ? tags : null },
      italian: { style: 'tavern', fix: { kind: ['frame'] } },
      buffet: { style: 'cafe', fix: { kind: ['frame', 'clock'] } },
      bbq: { style: ['farm', 'southwest', 'gulf'].includes(look) ? 'western' : 'lodge', fix: { kind: ['head', 'frame'] } },
      platelunch: { style: 'cafe', fix: { kind: ['frame', 'menuboard'] }, make: narrow('cafe', ['menuboard', 'frame']) },
      takeout: { style: 'diner', fix: { kind: ['menuboard', 'frame'] }, make: narrow('diner', ['menuboard', 'frame']) },
      fastfood: { style: 'diner', fix: { kind: ['clock', 'menuboard'] }, make: narrow('diner', ['frame', 'menuboard']) },
      soba: { style: 'izakaya', fix: { kind: ['menuboard', 'frame'] }, make: (i) => (i % 3 === 1 ? tags(0) : narrow('izakaya', ['frame', 'menuboard'])(i)) },
      // (the chart of beef cuts first, then the menu on its tags and frames)
      yakiniku: { style: 'izakaya', fix: { kind: ['menuboard', 'frame'] }, make: (() => { let n = 0; return (i) => (n++ === 0 ? L.roll('tradefix', 'yakiniku', { kind: ['cuts'] }) : jp && n % 3 === 2 ? tags(0) : narrow('izakaya', ['frame', 'menuboard'])(i)); })() },
      gyudon: { style: 'izakaya', fix: { kind: ['menuboard', 'frame'] }, make: narrow('izakaya', ['menuboard', 'frame']) },
      ramen: { style: 'izakaya', fix: { kind: ['menuboard', 'frame'] }, make: (i) => (i % 3 === 1 ? tags(0) : narrow('izakaya', ['frame', 'menuboard'])(i)) },
      kaiten: { style: 'izakaya', fix: { kind: ['frame', 'menuboard'] }, make: narrow('izakaya', ['frame', 'menuboard']) },
    };
    if (['italian', 'buffet', 'bbq', 'platelunch', 'takeout', 'fastfood', 'soba', 'ramen', 'yakiniku', 'gyudon', 'kaiten'].includes(vid)) DECOR[vid].alt = true;
    out.fill = { floor: FLOOR[vid], decor: DECOR[vid] };
    out.floor = L.roll('floor', 'restaurant', V.floorFix || null);
    out.wall = V.walls[Math.floor(R() * V.walls.length)];
    // the tables laid: a dinner place at every seat of a dressed-up dining room, or, where people eat all
    // day, plates of food at some of the tables. Rolled on their own, so nothing else in the room moves
    const laid = ['steakhouse', 'bistro', 'italian'].includes(vid), eats = !jp && ['family', 'seafood', 'platelunch', 'buffet'].includes(vid);
    if (laid || eats) {
      const xr = F.rng(((room.seed | 0) + 137) >>> 0), n0 = L.n; L.n += 7000;
      const set = laid ? [L.roll('dressing', 'cover', { kind: ['cover'] })] : [0, 1, 2].map(() => L.roll('dressing', 'dinerplate', { kind: ['setting'] }));
      for (const t of L.pieces.filter((p) => (p.role === 'table' || p.role === 'booth table') && p.group && !p.on)) {
        if (eats && xr() > 0.5) continue;
        const f = L.fp(t.spec), C = Math.cos(t.a), S = Math.sin(t.a), tc = [(t.rect[0] + t.rect[2]) / 2, (t.rect[1] + t.rect[3]) / 2], half = [(f.mx[0] - f.mn[0]) / 2, (f.mx[1] - f.mn[1]) / 2], round = t.spec.shape === 'round', top = topOf(t); let moved = false;
        const own = (x, y) => [x * C + y * S, -x * S + y * C], lay = (lx, ly, ex, ey) => { // (at (lx, ly) on the table, the guest toward (ex, ey), both in the table's own directions)
          const x = tc[0] + lx * C - ly * S, y = tc[1] + lx * S + ly * C, dx = ex * C - ey * S, dy = ex * S + ey * C, sp = set[Math.floor(xr() * set.length)], g = L.fp(sp), h = [(g.mx[0] - g.mn[0]) / 2, (g.mx[1] - g.mn[1]) / 2], w = Math.abs(dy) * h[0] + Math.abs(dx) * h[1], d = Math.abs(dx) * h[0] + Math.abs(dy) * h[1], r = [x - w, y - d, x + w, y + d];
          const hit = L.pieces.filter((q) => q.on === t && pieceRects(q).some((e) => rectHit(e, r, 0.004))), c = hit[0];
          // (a small table with one guest at it: its caddy pushed over to the far side)
          if (hit.length === 1 && eats && c.role === 'caddy' && !moved) {
            const b = (Math.abs(dx) * (c.rect[2] - c.rect[0]) + Math.abs(dy) * (c.rect[3] - c.rect[1])) / 2, e = lx * ex + ly * ey - h[1] - b - 0.015, go = [tc[0] + dx * e - (c.rect[0] + c.rect[2]) / 2, tc[1] + dy * e - (c.rect[1] + c.rect[3]) / 2];
            if (e - b < -(Math.abs(ex) * half[0] + Math.abs(ey) * half[1]) + 0.04) return;
            moved = true; const n = L.put(c.spec, c.x + go[0], c.y + go[1], c.a, c.z, { role: c.role, on: t, group: c.group }); L.pieces.pop(); L.pieces[L.pieces.indexOf(c)] = n;
          } else if (hit.length) return;
          putAt(sp, x, y, Math.atan2(dx, -dy), top, { role: laid ? 'place setting' : 'plate', on: t, group: t.group });
        };
        const dep = Math.max(...set.map((q) => L.fp(q).mx[1] - L.fp(q).mn[1])), wid = Math.max(...set.map((q) => L.fp(q).mx[0] - L.fp(q).mn[0]));
        for (const c of L.pieces.filter((p) => ['chair', 'stool', 'booth', 'banquette'].includes(p.role) && p.group === t.group)) {
          if (eats && xr() > 0.8) continue; const one = c.role === 'chair' || c.role === 'stool';
          const [lx, ly] = own((c.rect[0] + c.rect[2]) / 2 - tc[0], (c.rect[1] + c.rect[3]) / 2 - tc[1]);
          if (round) { const l = Math.hypot(lx, ly) || 1, r = Math.min(half[0] - 0.05, Math.sqrt(Math.max(0, half[0] ** 2 - (wid / 2) ** 2)) - 0.008) - dep / 2; lay((lx / l) * r, (ly / l) * r, lx / l, ly / l); continue; }
          // (the table's side the seat is at; a long seat's places side by side along it)
          const ax = Math.abs(lx) / half[0] > Math.abs(ly) / half[1] ? 0 : 1, sg = Math.sign(ax ? ly : lx), o = half[1 - ax], n = one ? 1 : Math.max(1, Math.floor((2 * o) / Math.max(0.55, wid + 0.08))), e = half[ax] - dep / 2 - 0.02, lim = Math.max(0, o - wid / 2 - 0.02);
          if (e < dep / 2 - 0.02) continue;
          for (let i = 0; i < n; i++) { const q = Math.max(-lim, Math.min(lim, one ? (ax ? lx : ly) : -o + ((i + 0.5) * 2 * o) / n)); if (ax) lay(q, sg * e, 0, sg); else lay(sg * e, q, sg, 0); }
        }
      }
      L.n = n0;
    }
    return out;
  };

  // The dry cleaner (INTERIORS_GUIDE.md 4, "Dry cleaner"): the counter across the front part of the
  // room (the register on it), a way of a metre round one end; behind it the garment conveyor of
  // bagged orders along the back wall, the tag station by the counter's wall end, the finished-order
  // racks and the supplies shelving down the side walls, a folding table. Its back zone: the
  // pressing room (the press, the spotting board, the boiler, the bagger, racks) and one restroom;
  // with none, the pressing line and the bagger stand behind the counter. Every wall works: no bare
  // run either side of the counter.
  RECIPES.cleaners = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] };
    const passRight = door.x > W / 2;
    // (the counter all across but the way round: past 3.6 m two or three lengths butted, their joined
    // ends plain; the staff's floor behind it the whole width)
    const cTot = W - 1.05 - 0.3, nC = Math.ceil(cTot / 3.6 - 1e-9), cLen = cTot / nC;
    const ct = L.roll('counter', 'store', { shape: ['straight'], base: ['toe-kick'], leftEnd: ['finished'], rightEnd: ['finished'], back: ['shelves', 'drawers'] }, { length: cLen }), cf = L.fp(ct), cW = cf.mx[0] - cf.mn[0];
    // (a shallow lobby: 1.8-2.6 m of customers' floor before the counter; the depth goes to the work behind it)
    const cy = Math.max(1.8, Math.min(D - 2.6, 0.35 * D, 2.6)) - cf.mn[1];
    const cX0 = passRight ? 0.3 : W - 0.3 - nC * cW - (nC - 1) * 0.002, cps = [];
    cps.push(...butted(L, ct, nC, cX0, cy, 'counter', !passRight));
    const counter = { rect: [cps[0].rect[0], cps[0].rect[1], cps[nC - 1].rect[2], cps[0].rect[3]], y: cps[0].y };
    const cx = (counter.rect[0] + counter.rect[2]) / 2;
    // (the staff's floor: all behind the counter, wall to wall, the way round theirs too)
    out.staff = [[0, counter.rect[1], W, D]];
    out.targets.push({ what: 'the counter', p: [cx, counter.rect[1] - 0.45], r: 0.35 });
    // (the register at the end by the way round, where the clerk comes and goes)
    const rg = L.roll('equipment', 'cafe', { kind: ['register'] }), rf = L.fp(rg), rgW = rf.mx[0] - rf.mn[0];
    const rgX = passRight ? counter.rect[2] - 0.3 - rgW / 2 : counter.rect[0] + 0.3 + rgW / 2;
    L.put(rg, rgX, counter.y + (cf.mx[1] + cf.mn[1]) / 2, Math.PI, ct.topH, { role: 'register', on: cps.find((c) => rgX >= c.rect[0] && rgX <= c.rect[2]) || cps[0] });
    // behind the counter, down the side walls (backs to them): a lineup from y0 to y1 at the wall
    // (wallRight), each kept only when it and the 0.7 m before it overlap nothing; the y it reached
    const lineUp = (specs, wallRight, y0, y1, gap = 0.06) => {
      const sw = sideWall(W, wallRight);
      let y = y0;
      for (const [sp, role] of specs) {
        const f = L.fp(sp), wd = f.mx[0] - f.mn[0];
        if (y + wd > y1) continue;
        const p = L.put(sp, sw.at(f.mx[1], 0.03), y + wd / 2, sw.a, 0, { role });
        const fr = wallRight ? [p.rect[0] - 0.7, p.rect[1], p.rect[0], p.rect[3]] : [p.rect[2], p.rect[1], p.rect[2] + 0.7, p.rect[3]];
        if (L.pieces.some((q) => q !== p && !q.on && !q.flat && [p.rect, fr].some((r) => Math.min(r[2], q.rect[2]) - Math.max(r[0], q.rect[0]) > 0.01 && Math.min(r[3], q.rect[3]) - Math.max(r[1], q.rect[1]) > 0.01))) { L.pieces.pop(); continue; }
        out.targets.push({ what: 'the ' + role, p: before(p, 0.5), r: 0.3 });
        y += wd + gap;
      }
      return y;
    };
    // the tag station behind the counter by the register, at the way round's wall past the clerk's
    // way in (the clerk tags each order as it is written up), sized to the room
    const wallEnd = !passRight; // (the counter's end at a wall: the left one when the way round is on the right)
    // (short of the back zone's door by the way round, which a walker must turn into: a smaller one
    // nearer the counter when the full one would crowd it)
    const tgY1 = room.hasBack ? D - 0.8 : D - 0.05;
    const tg = L.roll('pressing', 'cleaners', { kind: ['tagger'] }, { w: W < 6 ? 0.8 : 1.0, d: 0.5 });
    if (lineUp([[tg, 'tag station']], !wallEnd, counter.rect[3] + 0.95, tgY1) === counter.rect[3] + 0.95)
      lineUp([[Object.assign({}, tg, { w: 0.8 }), 'tag station']], !wallEnd, counter.rect[3] + 0.8, tgY1);
    // the conveyor of bagged orders along the back wall (clear of the back zone's doors: they stand
    // near the walls; with no back zone, from the way round's wall to 1.05 m off the other's, where
    // the pressing line runs down to the corner)
    const cvA = room.hasBack ? 1.3 : passRight ? 1.05 : 0.15, cvB = room.hasBack ? 1.3 : passRight ? 0.15 : 1.05;
    const cvLen = Math.min(6.0, W - cvA - cvB), cvX = cvA + (W - cvA - cvB) / 2;
    let table = null;
    if (cvLen >= 2.4 && D - counter.rect[3] - 0.95 >= 1.3) {
      const cv = L.roll('laundry', 'cleaners', { kind: ['conveyor'] }, { w: cvLen }), vf = L.fp(cv);
      const conv = L.put(cv, cvX, D - 0.05 - vf.mx[1], 0, 0, { role: 'conveyor' });
      // (a very shallow shop: no tag station where the conveyor has to stand)
      const tgP = L.pieces.find((p) => p.role === 'tag station' && p.rect[2] > conv.rect[0] && p.rect[0] < conv.rect[2] && p.rect[3] > conv.rect[1] - 0.02);
      if (tgP) { L.pieces.splice(L.pieces.indexOf(tgP), 1); out.targets = out.targets.filter((q) => q.what !== 'the tag station'); }
      out.targets.push({ what: 'the conveyor', p: [cvX, conv.rect[1] - 0.45], r: 0.35 });
      // the folding table between the counter and the conveyor, when there is room for it
      const ft = Object.assign(L.roll('laundry', 'cleaners', { kind: ['folding'] }), { work: 'press' }), ff = L.fp(ft);
      const gap = conv.rect[1] - counter.rect[3], ftD = ff.mx[1] - ff.mn[1];
      // (a piece kept only when it and an aisle round it overlap nothing but the counter and conveyor)
      const clear = (p) => !L.pieces.some((q) => q !== p && !q.on && !q.flat && !q.zone && Math.min(p.rect[2], q.rect[2] + 0.9) - Math.max(p.rect[0], q.rect[0] - 0.9) > 0 && Math.min(p.rect[3], q.rect[3] + 0.9) - Math.max(p.rect[1], q.rect[1] - 0.9) > 0 && q.role !== 'counter' && q.role !== 'conveyor');
      // a deep floor behind the counter: an island of order racks (bagged orders both sides) an aisle
      // before the conveyor, the folding table between it and the counter when there is room
      const rackD = 0.6, islandOK = gap >= 0.95 + rackD + 0.9 + 0.9; // (the conveyor aisle, the rack, an aisle, the counter aisle)
      if (gap >= ftD + 1.9 || islandOK) table = () => {
        let front = conv.rect[1];
        if (islandOK) {
          const span = W - 2 * 1.6, n = Math.max(1, Math.ceil(span / 3.2 - 1e-9)), w = Math.min(3.2, span / n - 0.02), y = conv.rect[1] - 0.95 - rackD / 2;
          if (w >= 0.8) for (let i = 0; i < n; i++) {
            const p = L.put(Object.assign({}, L.roll('pressing', 'cleaners', { kind: ['orders'] }, { w, d: rackD, h: Math.min(2.0, H - 0.35) })), 1.6 + (span / n) * (i + 0.5), y, 0, 0, { role: 'order rack' });
            if (!clear(p)) L.pieces.pop(); else front = Math.min(front, p.rect[1]);
          }
        }
        // (the folding table, kept clear of the pressing line and the island by an aisle)
        if (front - counter.rect[3] >= ftD + 1.9) {
          // (a wide floor takes a rack of finished orders beside the table an aisle off, a narrower
          // one a cart at its end: no bare floor either side of a lone table)
          const y = (front + counter.rect[3]) / 2, tw = ff.mx[0] - ff.mn[0], span = W - 2 * 1.6, sg = (room.seed >>> 3) & 1 ? 1 : -1;
          const keep = (sp, x, role) => { const p = L.put(sp, x, y, 0, 0, { role }); if (clear(p)) return p; L.pieces.pop(); return null; };
          const rw = Math.min(3.2, span - tw - 0.95);
          if (rw >= 1.0) {
            const all = tw + 0.95 + rw, x0 = W / 2 - sg * all / 2;
            keep(ft, x0 + sg * tw / 2, 'folding table');
            keep(L.roll('pressing', 'cleaners', { kind: ['orders'] }, { w: rw - 0.04, d: rackD, h: Math.min(2.0, H - 0.35) }), x0 + sg * (tw + 0.95 + rw / 2), 'order rack');
          } else {
            const t = keep(ft, cx, 'folding table'), ca = L.roll('laundry', 'cleaners', { kind: ['cart'] }), cw = L.fp(ca).mx[0] - L.fp(ca).mn[0];
            if (t) {
              L.pieces.splice(L.pieces.indexOf(t), 1);
              const c = keep(ca, cx + sg * (tw + cw + 0.12) / 2, 'laundry cart');
              L.pieces.push(t);
              if (c && c.rect[0] < t.rect[2] && c.rect[2] > t.rect[0]) L.pieces.splice(L.pieces.indexOf(c), 1);
            }
          }
        }
      };
    }
    // with no pressing room behind: the pressing line down the counter's wall past the tag station
    // (the spotting board, the press, the boiler), the bagger down the other wall past the staff's
    // way in round the counter
    if (!room.hasBack) {
      lineUp([[L.roll('pressing', 'cleaners', { kind: ['press'] }), 'press'], [L.roll('pressing', 'cleaners', { kind: ['spotter'] }), 'spotting board'], [L.roll('utility', 'cleaners', { kind: ['boiler'] }), 'boiler']], wallEnd, counter.rect[3] + 0.05, D - 0.05, 0.1);
      lineUp([[L.roll('pressing', 'cleaners', { kind: ['bagger'] }), 'bagger']], !wallEnd, L.pieces.filter((p) => p.role === 'tag station').reduce((y, p) => Math.max(y, p.rect[3] + 0.06), counter.rect[3] + 0.95), D - 0.05);
    }
    if (table) table();
    // waiting chairs along the wall on the door's far side, in the customers' part
    const chair = L.roll('chair', 'fastfood', { kind: ['side-chair'], height: ['low'] }), chf = L.fp(chair), sw2 = sideWall(W, door.x < W / 2);
    for (let i = 0; i < 2; i++) {
      const y = 0.5 + 0.3 + i * 0.6;
      if (y + 0.3 < counter.rect[1] - 0.6 && Math.abs(door.x - sw2.wx) > 2.0) out.targets.push(...seatTargets(L.put(chair, sw2.at(chf.mx[1], 0.05), y, sw2.a, 0, { role: 'chair', group: 'wait' }), 'a chair'));
    }
    out.doors = [{ x: passRight ? W - 0.65 : 0.65, w: 0.9, wall: 'back', kind: 'pressing' }];
    if (room.hasBack) out.restroom = { x: passRight ? 0.6 : W - 0.6, side: passRight ? 'left' : 'right' };
    // the bare walls: behind the counter, the finished-order racks (fitted to the wall left), the
    // supplies shelving (hangers, poly, tags in cartons), a shelf of folded laundry, rolling rails;
    // the customers' side, racks of garment bags, hangers and shoe care, a bench and a plant; then
    // framed prints and a clock
    const ord0 = L.roll('pressing', 'cleaners', { kind: ['orders'] }, { w: 2.0, d: 0.6, h: Math.min(2.3, H - 0.35) });
    out.fill = {
      reach: 0.3, minRun: 0.4, minLeft: 0.3, slide: true,
      floor: [
        // (what the pressing room had no room for, the spotting board or the bagger: behind the
        // counter instead)
        ...['spotter', 'bagger', 'press'].map((k) => ({ make: () => (L.pieces.some((p) => p.family === 'pressing' && p.spec && p.spec.kind === k) ? null : L.roll('pressing', 'cleaners', { kind: [k] })), role: { spotter: 'spotting board', bagger: 'bagger', press: 'press' }[k], max: 1, staffOk: true, staffOnly: true })),
        { make: (len) => (len - 0.03 >= 0.6 ? Object.assign({}, ord0, { w: Math.min(3.2, len - 0.03) }) : null), role: 'order rack', repeat: true, staffOk: true, staffOnly: true, step: 0.3 },
        { make: (len) => (len - 0.03 >= 0.61 ? wireRack(L, ['boxes'], Math.min(1.2, len - 0.03), 'storeroom') : null), role: 'supplies', max: 2, staffOk: true, staffOnly: true, step: 0.2 },
        { make: same(L, 'fixture', 'cleaners', null), role: 'garment rail', repeat: true, max: 4, staffOk: true, staffOnly: true },
        { make: shelfRun(L, null, { frame: ['white', 'gray'], back: ['solid'], goods: ['packaged'], strip: ['none'], topper: ['none'] }), role: 'shelves', max: 1, staffOk: true, staffOnly: true },
        { make: rackRun(L, 'store', { frame: ['white', 'black'], goods: ['sundries'], header: ['none'] }, 'filler', { depth: 0.3, height: 1.4 }), role: 'retail rack', repeat: true, max: 6, step: 0.1 },
        { make: bench(L, 'diner', { kind: ['bench'] }), role: 'bench', seat: true, max: 1, near: 'door|counter' },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 1 },
      ],
      decor: { fix: { kind: ['frame', 'clock'] } },
    };
    out.floor = L.roll('floor', 'store', { pattern: ['vct', 'sheet-vinyl', 'tile'], level: ['flush'] });
    out.wall = [0xf2f0ea, 0xe8ecef, 0xdde6e0][Math.floor(R() * 3)];
    return out;
  };

  // The laundromat: front loaders down one side wall, stacked dryers down the other, folding tables
  // down the middle when it is wide enough, the detergent and change machines by the door, a row of
  // chairs at the front window.
  RECIPES.laundromat = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] };
    const washer = L.roll('laundry', 'laundromat', { kind: ['front', 'top'] }), dryer = L.roll('laundry', 'laundromat', { kind: ['stack', 'dryer'] });
    // (the dryers' wall has no door at its back end: they run into the corner; the washers stop short
    // of the utility door's way, a filler past them)
    const y0 = 1.6, y1 = D - 0.3;
    for (const [spec, right, role] of [[washer, door.x < W / 2, 'washer'], [dryer, door.x >= W / 2, 'dryer']]) {
      const w = sideWall(W, right), f = L.fp(spec), sw = f.mx[0] - f.mn[0] + 0.02, n = Math.floor(((role === 'dryer' ? D - 0.04 : y1) - y0) / sw);
      // (the dryers flush into the back corner, the slack at the front by the door)
      const yS = role === 'dryer' ? D - 0.04 - n * sw : y0;
      for (let i = 0; i < n; i++) {
        const p = L.put(spec, w.at(f.mx[1]), yS + sw * (i + 0.5), w.a, 0, { role });
        if (i === 0) out.targets.push({ what: 'the ' + role + 's', p: before(p, 0.5), r: 0.35 });
      }
    }
    // (the laundromat style pins its machines' coin boxes: a table or a cart has none)
    const ft = Object.assign(L.roll('laundry', 'laundromat', { kind: ['folding'], coin: ['no'] }), { work: 'wash' }), ff = L.fp(ft), fl = ff.mx[0] - ff.mn[0], fd = ff.mx[1] - ff.mn[1];
    const sideD = Math.max(depthOf(L, washer), depthOf(L, dryer)) + 0.02;
    const cart = L.roll('laundry', 'island', { kind: ['cart'] }), cf = L.fp(cart), cW = cf.mx[0] - cf.mn[0], cD = cf.mx[1] - cf.mn[1];
    let ym = y0 + 0.6, nMach = L.pieces.filter((p) => p.role === 'washer' || p.role === 'dryer').length;
    // the washer island down the middle when the room is wide enough (INTERIORS_GUIDE.md 4): a
    // bulkhead, its chase between two rows of washers standing back to back on its plinth, an aisle
    // of 2.1 m to the machines on either wall; the folding tables on down the middle past its end
    const bk0 = L.roll('laundry', 'island', { kind: ['bulkhead'] }, { w: 3, d: 2.3 }), bD = depthOf(L, bk0);
    if (W - 2 * sideD - 2 * 2.1 >= bD) {
      const iw = L.roll('laundry', 'laundromat', { kind: ['front'] }, { d: 0.72 }), iwf = L.fp(iw), pitch = iwf.mx[0] - iwf.mn[0] + 0.02;
      const n = Math.min(Math.floor((7.2 - 0.06) / pitch), Math.floor((y1 - 0.9 - fl - 0.6 - ym - 0.06) / pitch));
      if (n >= 2) {
        const bk = L.roll('laundry', 'island', { kind: ['bulkhead'] }, { w: n * pitch + 0.08, d: bD }), bf = L.fp(bk), bw = bf.mx[0] - bf.mn[0];
        const A = Math.PI / 2, X = W / 2, Y = ym + bw / 2;
        const isl = L.put(bk, X, Y, A, 0, { role: 'washer island', group: 'island' });
        // (each row on its surface: backs to the chase, fronts out; the surface's z the plinth's top)
        const sf = bf.surfaces;
        for (const [k, s] of sf.entries()) {
          const out0 = s.rect[1] < 0, a = out0 ? 0 : Math.PI, vBack = out0 ? s.rect[3] : s.rect[1];
          const v = out0 ? vBack - iwf.mx[1] : vBack + iwf.mx[1];
          for (let i = 0; i < n; i++) {
            const u = s.rect[0] + 0.01 + pitch * (i + 0.5);
            const [x, y] = toRoom([u, v], X, Y, A);
            const p = L.put(iw, x, y, A + a, s.z, { role: 'washer', group: 'island', on: isl });
            if (i === 0) out.targets.push({ what: 'the island washers ' + k, p: before(p, 0.5), r: 0.35 });
          }
        }
        nMach += 2 * n;
        ym = isl.rect[3] + 0.9;
      }
    }
    // the folding tables down the middle, an aisle (0.95 m) either side of them
    if (W - 2 * sideD - 2 * 0.95 >= fd + 0.9 + 0.05) {
      const n = Math.floor((y1 - 0.6 - ym) / (fl + 0.6));
      for (let i = 0; i < n; i++) L.put(Object.assign({}, ft, { colors: Object.assign({}, ft.colors, { seed: (ft.colors.seed + i * 7919) % 1e9 }) }), W / 2, ym + fl / 2 + i * (fl + 0.6), Math.PI / 2, 0, { role: 'folding table' });
      if (n) out.targets.push({ what: 'a folding table', p: [W / 2 - fd / 2 - 0.45, ym + fl / 2], r: 0.35 });
    }
    // the carts (about one for every seven machines): parked in a row across the middle's far end,
    // past the island or the tables, or at the island's near end when nothing is past it
    {
      const mid = L.pieces.filter((p) => p.role === 'folding table' || p.role === 'washer island');
      const yEnd = mid.length ? Math.max(...mid.map((p) => p.rect[3])) : y0;
      const k = Math.max(1, Math.min(4, Math.round(nMach / 7))), row = k * cW + (k - 1) * 0.1;
      // (against the back wall when what is left behind them is too little for a machine and its
      // aisle, 1.6 m: else that wall stands bare behind a row of carts)
      // (and clear of the building's service, the electrical panel's place on that wall: K.servicesPlan)
      let yC = yEnd + 0.3 + cD / 2, xC = W / 2, parked = false;
      if (D - (yC + cD / 2) < 1.6) {
        const sx = room.services && room.services.service ? room.services.service.x : -9, a0 = sideD + 1.0, b0 = W - sideD - 1.0;
        const spans = [[a0, Math.min(b0, sx - 1.3)], [Math.max(a0, sx + 1.3), b0]].filter(([u, v]) => v - u >= row).sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
        if (spans.length) { yC = Math.max(yC, D - 0.08 - cD / 2); xC = (spans[0][0] + spans[0][1]) / 2; parked = true; }
      }
      if (mid.length && yC + cD / 2 <= (parked ? D - 0.05 : y1 - 0.1) && row <= W - 2 * sideD - 2 * 1.0) {
        // (each with a wash of its own, one of them empty)
        const none = Math.floor(cart.colors.seed / 7) % (k + 1);
        for (let i = 0; i < k; i++) L.put(Object.assign({}, cart, { load: i === none ? 'none' : 'some', colors: Object.assign({}, cart.colors, { seed: (cart.colors.seed + i * 7919) % 1e9 }) }), xC - row / 2 + cW / 2 + i * (cW + 0.1), yC, 0, 0, { role: 'cart', group: 'carts' });
      }
    }
    // over the machines, on the walls: what each side is for, big; how it is done and what it costs; one look a place
    {
      const n0 = L.n; L.n += 5000; const look = ['letters', 'band', 'lit'][Math.floor(L.roll('laundrysign', 'coin', { kind: ['word'] }).colors.seed / 13) % 3]; let k0 = null;
      const sign = (fix, w) => { const s = L.roll('laundrysign', 'coin', Object.assign({ look: [look] }, fix), w ? { w } : undefined); if (k0) s.colors = Object.assign({}, k0, { seed: s.colors.seed }); else k0 = s.colors; return s; };
      const hang = (s, wall, at, top) => {
        const f = L.fp(s), h = f.mx[2] - f.mn[2], z = Math.min(H - 0.25 - h, Math.max(1.55, top + 0.22)); if (z < top + 0.06) return;
        const w = wall === 'back' ? null : sideWall(W, wall === 'right'), p = w ? L.put(s, w.at(f.mx[1], 0.002), at, w.a, z, { role: 'wall sign' }) : L.put(s, at, D - 0.002 - f.mx[1], 0, z, { role: 'wall sign' });
        if (L.pieces.some((q) => q !== p && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0 && Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > 0)) L.pieces.pop();
      };
      for (const [role, right, say, kinds] of [['washer', door.x < W / 2, 'WASH', ['steps']], ['dryer', door.x >= W / 2, 'DRY', ['prices']]]) {
        const row = L.pieces.filter((p) => p.role === role && p.group !== 'island' && (right ? p.rect[2] > W - 0.3 : p.rect[0] < 0.3)); if (!row.length) continue;
        const a = Math.min(...row.map((p) => p.rect[1])), b = Math.max(...row.map((p) => p.rect[3])), top = Math.max(...row.map((p) => p.z1)), wall = right ? 'right' : 'left', len = b - a;
        if (len < 1.5) continue; const two = len >= 5.2; hang(sign({ kind: ['word'], say: [say] }, Math.min(3.2, Math.max(1.2, len * 0.32))), wall, a + len * (two ? 0.68 : 0.5), top); if (two) hang(sign({ kind: kinds }), wall, a + len * 0.24, top);
      }
      if (W >= 6) hang(sign({ kind: ['word'], say: [k0 && k0.seed % 2 ? 'LAUNDRY' : 'FOLD'] }, Math.min(2.8, W * 0.3)), 'back', W / 2, 1.95);
      L.n = n0;
    }
    // by the door: the detergent machine; at the window, a row of chairs facing in
    // (the detergent machine against the washers' wall, between the front and the first washer)
    const vd = L.roll('vending', 'laundry', { kind: ['detergent'] }), vf = L.fp(vd), ww = sideWall(W, door.x < W / 2), vW = vf.mx[0] - vf.mn[0];
    if (y0 - 0.35 >= vW + 0.05 && Math.abs(door.x - ww.wx) > 1.6) {
      const p = L.put(vd, ww.at(vf.mx[1]), 0.35 + vW / 2, ww.a, 0, { role: 'detergent' });
      out.targets.push({ what: 'the detergent machine', p: before(p, 0.5), r: 0.35 });
    }
    const chair = L.roll('chair', 'fastfood', { kind: ['side-chair'], height: ['low'] }), chf = L.fp(chair);
    for (let x = 0.6; x < W - 0.6; x += 0.6) {
      if (Math.abs(x - door.x) < door.w / 2 + 0.7) continue;
      if (x < sideD + 1.2 || x > W - sideD - 1.2) continue;
      out.targets.push(...seatTargets(L.put(chair, x, 0.35 + chf.mx[1], Math.PI, 0, { role: 'chair', group: 'chairs', atWindow: true }), 'a chair'));
    }
    out.doors = [{ x: door.x < W / 2 ? W - 0.65 : 0.65, w: 0.9, wall: 'back', kind: 'utility' }];
    // the bare walls: more washers (the same machine), the drinks and snack machines, the change
    // machine, a plant; then a clock and framed notices
    out.fill = {
      floor: [
        { make: () => washer, role: 'washer', repeat: true, max: 10 },
        { make: one(L, 'vending', 'office', { kind: ['drinks', 'snacks'] }), role: 'vending', max: 2 },
        { make: one(L, 'vending', 'laundry', { kind: ['change'] }), role: 'change machine', max: 1 },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 1 },
      ],
      // (every other one the community notice board, cork, its cards and flyers pinned up)
      decor: { fix: { kind: ['frame', 'clock'] }, make: (i) => (i % 2 ? null : L.roll('office', 'store', { kind: ['board'], board: ['cork'] }, { w: 1.0, h: 0.75 })) },
    };
    out.floor = L.roll('floor', 'store', { pattern: ['vct', 'tile', 'sheet-vinyl'], level: ['flush'] });
    out.wall = [0xf4f4ee, 0xe0ecf0, 0xf0e8d0][Math.floor(R() * 3)];
    return out;
  };

  // General shops (INTERIORS_GUIDE.md 4, "General shops"; rooms 1, 9 and 14): the kind (I.VENUES.shop)
  // says what stands on the floor. Every kind: the cash wrap on the door's side wall past the
  // decompression zone (1.4 m in), its staff aisle and a wall of shelves behind it, the register on
  // it at the door's end and a candy rack at the queue's; the walls carry the stock (out.fill).
  // - variety, general store: gondolas down the floor, packaged goods on the walls, a drinks cooler;
  // - pharmacy: the pharmacy counter across the back (the dispensary's shelves behind it, its staff
  //   door in it), waiting chairs by the pickup end, gondolas of health and beauty before it;
  // - boutique, outfitter: a display table of folded goods past the decompression zone, round and
  //   four-way racks on the floor, fitting rooms at the back with a floor mirror, wall bays of hanging
  //   clothes; an outfitter's gear shelving on the walls too;
  // - gift shop: low tables and stepped displays on the floor, wall shelves and bays round them.
  // Japan's counter shop (room 22: rice crackers, sweets, tofu, rice, tea, miso, crafts; INTERIORS_GUIDE.md
  // 4): the glass case counter across the shop, the customers' floor before it (boxed goods on its
  // walls, a bench), the staff's side behind (the work table, shelves of stock on the back wall),
  // their way round the counter's far end from the door
  // The salon (rooms 30, 31; INTERIORS_GUIDE.md 4, "Salons"): the front desk and the waiting seats
  // at the window; a hair salon's stations down the side walls (a mirror and its counter, the chair
  // before it: about 1.6 m a chair, 1.2 m of aisle), the shampoo units side by side on the back wall
  // (their plumbing shared), an island of back-to-back stations down a wide room's middle; a
  // barbershop's chairs down one wall, the waiting chairs facing them; a nail salon's manicure tables
  // down one wall (the tech's back to it, the client before the table), the pedicure thrones down the
  // other (on the back wall in a narrow room, nearer the plumbing), the polish racks on what is left.
  // The office (rooms 2, 16, 28, 37; INTERIORS_GUIDE.md 4, "Offices"): a realtor's or a tax
  // preparer's storefront (the front desk, then rows of desks, the agent behind each facing the door,
  // a client chair or two before it), an American open office (islands of desks back to back down the
  // room), Japan's office (islands of facing desks by section, the section chief's desk at the head
  // of each facing down it). Pulling a chair out takes 0.45 m; 1.0-1.2 m behind seated people.
  // The gaming hall (rooms 26, 47; INTERIORS_GUIDE.md 4, "Pachinko and casinos"): Japan's pachinko
  // parlor (the prize counter by the door; islands of machines back to back down the room, an end
  // panel at each end, a chair before every machine, aisles 1.2 m behind the chairs) and a small
  // casino (slot banks down the side walls with their stools, a pit of blackjack tables in the middle,
  // a roulette table in a big room, the cashier's cage at the back).
  // The hall (rooms 45, 48, 49; INTERIORS_GUIDE.md 4, "Lobbies and halls"): a hotel lobby (the front
  // desk across the back, the guests' seating in groups before it: a sofa and two club chairs round a
  // coffee table), a banquet hall (round tables of six in a grid, 0.9 m between their chairs, the band
  // stand at the back, the buffet tables down a side wall) and a theatre lobby (the box office by the
  // door, the concession stand across the back with its popcorn machine, benches, posters).
  // The civic room (rooms 3, 4, 5; INTERIORS_GUIDE.md 4, "Chapels, classrooms, warehouses"): a chapel
  // (pews in two banks either side of a center aisle 1.5 m wide, 0.9 m from pew to pew; the chancel
  // at the far end: the altar table, the lectern to one side, chairs behind), a classroom (two-seat
  // tables in rows facing the teacher's desk and the board on the far wall, cubbies and bookcases on
  // the side walls) and a warehouse (back-to-back shelving in long rows with 2.4 m aisles, pallets
  // staged by the back, the shipping desk by the door).
  RECIPES.civic = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [], staff: [] }, kind = I.venueOf(room) || 'chapel';
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u);
    const clash = (p) => L.pieces.some((q) => q !== p && !q.on && !q.flat && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0.01 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.01);
    const tryPut = (spec, x, y, a, opts) => { const p = L.put(spec, x, y, a, 0, opts); if (clash(p)) { L.pieces.pop(); return null; } return p; };
    const seat = (p) => { if (p && p.seats && p.seats.length) out.targets.push(...seatTargets(p, 'a chair')); return p; };
    const yE = D - 0.05 - (room.hasBack ? 1.0 : 0.3);
    let fill = [], pins = null;
    if (kind === 'chapel') {
      // the chancel: the altar table across the middle 1.2 m off the far wall, the lectern to the
      // door's side, two chairs behind the altar
      const al = L.roll('hospfix', 'hospital', { kind: ['altar'] }, { w: 1.55 }), af = L.fp(al), wood = { finish: [al.finish], species: [al.species], look: [al.look] };
      // (a small chapel: the altar close to the wall, its chairs at its ends, the floor left to the pews)
      const small = W < 6 || D < 9;
      const alt = L.put(al, W / 2, yE - (small ? 0.35 : 1.0) - af.mx[1], 0, 0, { role: 'altar' });
      // (the colored glass over it, lit from behind, where the ceiling leaves room)
      const cg = L.roll('hospfix', 'hospital', { kind: ['window'] }), cgf = L.fp(cg);
      const cz = Math.min(1.5, (room.H || 2.7) - 0.12 - cgf.mx[2]);
      if (cz >= 0.95) L.put(cg, W / 2, D - 0.005 - cgf.mx[1], 0, +cz.toFixed(3), { role: 'colored glass window' });
      out.targets.push({ what: 'the altar', p: [W / 2, alt.rect[1] - 0.6], r: 0.4 });
      const lc = L.roll('banquet', 'club', { kind: ['podium'], finish: ['wood'], species: [al.species] });
      tryPut(lc, X(Math.max(0.9, W / 2 - 2.0)), alt.rect[1] - (small ? 0.4 : 1.3), 0, { role: 'lectern' });
      const ch = L.roll('chair', null, { kind: ['side-chair'], frame: ['wood'], height: ['low'], back: ['ladder', 'solid', 'upholstered'] });
      ch.colors = Object.assign({}, ch.colors, { wood: al.colors.wood, cover: 0x7d6c5a }); // (of the altar's wood)
      for (const k of [-1, 1]) seat(tryPut(ch, W / 2 + k * (small ? 1.2 : 0.5), small ? alt.y : alt.rect[3] + 0.5, 0, { role: 'chair' }));
      // the pews: benches in two banks (each up to 1.8 m long; two end to end in a wide room), the
      // center aisle 1.5 m, side aisles 0.9 m, from 2.0 m in to 2.4 m short of the altar; a small chapel's
      // pews run to the walls from a 1.2 m aisle, and start and stop closer)
      const cA = W < 6 ? 0.6 : 0.75, bank = (W - 2 * cA - 2 * (W < 6 ? 0.08 : small ? 0.6 : 0.9)) / 2, n = Math.max(1, Math.ceil(bank / 2.6 - 1e-9)), pl = Math.min(2.6, bank / n - 0.02);
      const pw = pl >= 1.4 ? L.roll('hospfix', 'hospital', Object.assign({ kind: ['pew'] }, wood), { w: pl }) : L.roll('lounge', null, { kind: ['bench'], back: ['slat', 'solid'], finish: ['natural', 'walnut', 'honey'] }, { w: Math.max(1.2, pl), d: 0.5 }), pD = depthOf(L, pw), pW = L.fp(pw).mx[0] - L.fp(pw).mn[0];
      if (bank >= 1.2) for (let y = (small ? 1.3 : 2.0) + pD / 2; y + pD / 2 <= alt.rect[1] - (small ? 1.1 : 2.4); y += 0.95) {
        for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
          const x = W / 2 + side * (cA + pW / 2 + k * (pW + 0.02)), p = tryPut(pw, x, y, Math.PI, { role: 'pew' });
          // (a pew is entered from its aisle end: 0.4 m of leg room before it, not a walkway)
          if (p && k === 0) out.targets.push({ what: 'a pew', p: [W / 2 + side * (cA - 0.3), y], r: 0.4 });
        }
      }
      fill = [{ make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2 }];
    } else if (kind === 'classroom') {
      // the whiteboard and the teacher's desk at the far end, the pupils' desks in rows facing them (js/furnish-school.js:
      // one look a room, the desks one make)
      const bw = Math.min(4.6, W - 2.8), bd = bw >= 1.8 ? L.roll('schoolfix', 'school', { kind: ['board'] }, { w: bw }) : L.roll('office', 'office', { kind: ['board'] }, { w: 1.2, h: 0.9 }), bdf = L.fp(bd);
      L.put(bd, W / 2, D - 0.005 - bdf.mx[1], 0, 0.92, { role: 'board' });
      const dk = L.roll('schoolfix', 'school', { kind: ['teacher'] }), look = { look: [dk.look], finish: [dk.finish], species: [dk.species] }, df = L.fp(dk);
      if (bd.family === 'schoolfix') bd.look = dk.look;
      // (the teacher's desk to one side by the board, the rows coming up beside it)
      const desk = L.put(dk, X(W - 0.75 - df.mx[0]), yE - 0.75 - df.mx[1], 0, 0, { role: "teacher's desk" });
      const tc = L.roll('office', 'office', { kind: ['taskchair'] });
      seat(tryPut(tc, desk.x, desk.rect[3] + 0.05 + depthOf(L, tc) / 2, 0, { role: 'desk chair' }));
      const pd = L.roll('schoolfix', 'school', Object.assign({ kind: ['pupil'] }, look)), pD = depthOf(L, pd), pf = L.fp(pd), pW = pf.mx[0] - pf.mn[0];
      // (an aisle of 0.62 m down each side of a column, up to 0.95 where the room is wider)
      const yTop = yE - (D < 7 ? 0.7 : 1.0), yF = 1.15, nx = Math.max(1, Math.min(6, Math.floor((W - 1.6 + 0.62) / (pW + 0.62)))), ny = Math.max(1, Math.min(6, Math.floor((yTop - yF + 0.35) / (pD + 0.35))));
      const px = pW + (nx > 1 ? Math.min(0.95, (W - 1.6 - nx * pW) / (nx - 1)) : 0.62), py = pD + (ny > 1 ? Math.min(0.7, (yTop - yF - ny * pD) / (ny - 1)) : 0.35);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = W / 2 + px * (i - (nx - 1) / 2), y = yTop - py * j - pD / 2;
        if (x + pW / 2 > desk.rect[0] - 0.65 && x - pW / 2 < desk.rect[2] + 0.65 && y + pD / 2 > desk.rect[1] - 0.75) continue;
        if (y - pD / 2 < 0.9 || (Math.abs(x - door.x) < pW / 2 + 0.55 && y - pD / 2 < 1.7)) continue; // (the way in from the door)
        if (tryPut(pd, x, y, Math.PI, { role: "pupil's desk" })) out.targets.push({ what: 'a chair', p: [x, y - pD / 4], r: 0.75 });
      }
      // (their pinboards on the walls, no two of one width; the flag; the computers and books along the sides)
      let np = 0;
      pins = (i) => (i % 2 === 0 && np < 3 ? L.roll('schoolfix', 'school', { kind: ['pins'], look: [dk.look] }, { w: [1.8, 1.3, 1.55][np++] }) : null);
      fill = [
        { make: shelfRun(L, 'bookstore', { goods: ['books'] }), role: 'bookcase', max: 2 },
        { make: (len) => (len - 0.03 >= 1.5 ? L.roll('schoolfix', 'school', Object.assign({ kind: ['comp'] }, look), { w: Math.min(3.0, len - 0.03) }) : null), role: 'computers', max: 1, step: 0.2 },
        { make: one(L, 'schoolfix', 'school', { kind: ['flag'] }), role: 'flag', max: 1 },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 1 },
      ];
    } else {
      // the shipping desk by the door; shelving in rows back to back (pairs) down the room, 2.4 m
      // aisles for the pallet jack; pallets staged across the back
      const dk = L.roll('office', 'store', { kind: ['desk'], desk: ['steel'] }, { w: 1.4, d: 0.7 }), df = L.fp(dk);
      const desk = L.put(dk, X(W - 0.5 - (df.mx[0] - df.mn[0]) / 2), 1.6, 0, 0, { role: 'shipping desk' });
      const tc = L.roll('office', 'store', { kind: ['taskchair'] });
      seat(tryPut(tc, desk.x, desk.rect[1] - 0.05 - depthOf(L, tc) / 2, Math.PI, { role: 'desk chair' }));
      const pal = L.roll('stock', null, { kind: ['pallet'], load: ['full', 'part'] }), pf = L.fp(pal), pD = pf.mx[1] - pf.mn[1], pW = pf.mx[0] - pf.mn[0];
      let yB = yE;
      for (let x = 1.4; x + pW <= W - 1.4; x += pW + 0.3) { const p = tryPut(pal, x + pW / 2, yE - 0.5 - pD / 2, 0, { role: 'pallet' }); if (p) yB = Math.min(yB, p.rect[1] - 2.4); }
      const rk = L.roll('rack', null, { kind: ['boltless'], goods: ['boxes', 'mixed', 'crates'], finish: ['gray', 'green', 'black'] }, { w: 1.83, d: 0.61, h: 2.13 }), rf = L.fp(rk), rD = rf.mx[1] - rf.mn[1], rW = rf.mx[0] - rf.mn[0];
      const pairW = 2 * rD + 0.02, px = pairW + 2.4, nx = Math.floor((W - 2 * 1.2 + 2.4) / px);
      const y0 = 3.4, nb = Math.floor((yB - y0) / (rW + 0.01));
      for (let i = 0; i < nx; i++) {
        const cx = (W - nx * px + 2.4) / 2 + px * i + pairW / 2;
        for (let k = 0; k < nb; k++) for (const side of [-1, 1]) tryPut(rk, cx + side * (rD / 2 + 0.01), y0 + (rW + 0.01) * (k + 0.5), side < 0 ? -Math.PI / 2 : Math.PI / 2, { role: 'shelving', group: 'row' + i });
        if (nb > 0) out.targets.push({ what: 'a shelving aisle', p: [cx + pairW / 2 + 1.2, y0 + 0.5], r: 0.4 });
      }
      fill = [
        { make: (len) => (len - 0.03 >= 0.95 ? L.roll('rack', null, { kind: ['boltless'], goods: ['boxes', 'mixed'], finish: [rk.finish] }, { w: Math.min(1.83, len - 0.03), d: 0.61, h: 2.13 }) : null), role: 'shelving', repeat: true, step: 0.2 },
        { make: one(L, 'stock', null, { kind: ['handtruck'] }), role: 'hand truck', max: 1 },
      ];
    }
    out.fill = { reach: 0.3, minRun: 0.3, minLeft: 0.28, slide: true, floor: fill, decor: { fix: { kind: kind === 'warehouse' ? ['clock'] : ['frame', 'clock'] }, ...(pins ? { make: pins } : {}) } };
    out.floor = L.roll('floor', 'store', { pattern: kind === 'warehouse' ? ['sealed-concrete', 'polished-concrete'] : kind === 'chapel' ? ['carpet', 'wood-strip'] : ['vct', 'sheet-vinyl', 'carpet-tile'], level: ['flush'], ...(kind === 'classroom' ? { colorway: ['d'] } : {}) }); // (a classroom's plain, no checkers)
    out.wall = (kind === 'warehouse' ? [0xd8d8d4, 0xe0dcd4, 0xc8ccd0] : kind === 'chapel' ? [0xf2ede2, 0xf6f4ee, 0xe8e0d0] : [0xf0ece0, 0xe4ecf0, 0xf0f0ea])[Math.floor(R() * 3)];
    out.doors = [{ x: X(0.65), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: X(W - 0.6), side: sd > 0 ? 'right' : 'left' };
    return out;
  };

  // The home (room 8; INTERIORS_GUIDE.md 4, "Homes"): a house's ground floor, open plan. The kitchen
  // run along the back wall from the far corner (the fridge at its end, a landing, the range under its
  // hood, the dishwasher beside the sink, cabinets in what is left, wall cabinets over the counters),
  // an island before it in a deep room (1.07 m aisle, its stools on the far side under the overhang),
  // the dining table between the kitchen and the living room (1.0 m behind its chairs), the living
  // room at the front: the TV over its media console on the far side wall (a fireplace under it in
  // some American houses), the sofa facing it, the coffee table, an armchair, a rug, an end table and
  // a floor lamp; the stairs up along the door's side wall. Japan's: the shoe cabinet (getabako) by
  // the door, a kitchen run without a dishwasher (most), a low table before the sofa.
  RECIPES.home = (L, room, R) => {
    const { W, D } = room, H = room.H || 2.7, door = room.doors[0], out = { targets: [], staff: [] }, jp = isJP(room);
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u);
    const clash = (p) => L.pieces.some((q) => q !== p && !q.on && !q.flat && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0.01 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.01);
    const tryPut = (spec, x, y, a, opts, z = 0) => { const p = L.put(spec, x, y, a, z, opts); if (clash(p)) { L.pieces.pop(); return null; } return p; };
    const seat = (p) => { if (p && p.seats && p.seats.length) out.targets.push(...seatTargets(p, 'a chair')); return p; };
    const T = WALL_T, wcW = room.wc ? room.wcW || wcSize(room).w : 0, wcD = room.wc ? wcSize(room).d : 0;
    // (the restroom's corner: the door's side or the far one)
    const wcNear = room.wc ? (room.wc === 'left') === sd > 0 : false, wcFar = !!room.wc && !wcNear;
    // (the side walls' windows: nothing tall stands against the glass)
    const nearWall = sd > 0 ? 'left' : 'right', farWall = sd > 0 ? 'right' : 'left';
    const winHit = (wall, a, b, z1, z0 = 0) => (room.windows || []).some((w) => w.wall === wall && z1 > w.sill + 0.05 && z0 < w.head && Math.min(b, w.b) - Math.max(a, w.a) > 0.05);
    // ---- the kitchen run ------------------------------------------------------------------------
    const ks = jp ? 'jp' : R() < 0.5 ? 'shaker' : 'builder';
    const b0 = L.roll('homekitchen', ks, { kind: ['base'] });
    const look = { finish: [b0.finish], stain: [b0.stain], top: [b0.top], door: [b0.door], appliance: [b0.appliance], fridge: [b0.fridge] };
    const part = (kind, w, fix) => L.roll('homekitchen', ks, Object.assign({ kind: [kind] }, look, fix || {}), w != null ? { w } : undefined);
    // (off a side wall whose window reaches the back corner)
    const u0 = W - 0.02 - (wcFar ? wcW + T + 0.1 : winHit(farWall, D - 0.8, D, 2.2) ? 0.3 : 0), u1 = 0.02 + (wcNear ? wcW + T + 0.1 : winHit(nearWall, D - 0.8, D, 2.2) ? 0.3 : 0), len = u0 - u1;
    if (len < 2.6) return { misfit: true };
    const fr = part('fridge'), rg = part('range'), wOf = (s) => L.fp(s).mx[0] - L.fp(s).mn[0];
    const dish = (!jp || R() < 0.3) && len >= 4.4;
    // (the run from the far corner: the fridge, its landing, the range, a counter, the dishwasher, the sink)
    const seq = [[fr, 'fridge'], [part('base', len >= 4.0 ? 0.45 : 0.3), 'counter'], [rg, 'range'], [part('base', len >= 4.0 ? 0.6 : 0.3), 'counter'], ...(dish ? [[part('dishwasher'), 'dishwasher']] : []), [part('sink', len >= 3.6 ? 0.84 : 0.76), 'sink']];
    let used = seq.reduce((a, [s]) => a + wOf(s), 0);
    // (cabinets in the rest, 0.3-0.9 m each)
    while (len - used >= 0.3) { const w = Math.min(0.9, len - used); seq.push([part('base', w), 'counter']); used += w; }
    let u = u0;
    const run = [];
    for (const [s, role] of seq) {
      const w = wOf(s), dp = depthOf(L, s), p = L.put(s, X(u - w / 2), D - dp / 2, 0, 0, { role, group: 'kitchen' });
      run.push({ p, role, w, u: u - w / 2 });
      u -= w;
    }
    const at = (role) => run.find((q) => q.role === role);
    for (const role of ['fridge', 'range', 'sink']) { const q = at(role); if (q) out.targets.push({ what: 'the ' + role, p: [q.p.x, q.p.rect[1] - 0.5], r: 0.45 }); }
    // the wall cabinets over the counters (18 in over them), the hood over the range
    for (const q of run) {
      if (q.role === 'fridge' || q.role === 'range') continue;
      L.put(part('upper', q.w - 0.004), q.p.x, D - 0.33 / 2, 0, 1.37, { role: 'wall cabinet', group: 'kitchen' });
    }
    const zH = 0.91 + 0.71, hh = Math.min(1.2, H - zH - 0.02);
    if (hh >= 0.6) { const rq = at('range'); L.put(part('hood', null, {}), rq.p.x, D - 0.25, 0, zH, { role: 'hood', group: 'kitchen' }); }
    // ---- the island -----------------------------------------------------------------------------
    let yK = D - 0.635 - 1.07; // (the kitchen's floor: the aisle before the run)
    const st = L.roll('chair', null, { kind: ['stool'], height: ['counter'], back: ['none', 'low'] }), stD = depthOf(L, st);
    if (D >= 9 && len >= 3.6 && W >= 5.5) {
      const iw = Math.max(1.2, Math.min(2.4, len * 0.45)), is = part('island', iw), iD = depthOf(L, is);
      const ix = run.length ? (run[0].p.x + run[run.length - 1].p.x) / 2 : W / 2;
      const ip = tryPut(is, ix, yK - iD / 2, Math.PI, { role: 'island', group: 'kitchen' });
      if (ip) {
        const ns = Math.max(1, Math.floor(iw / 0.6));
        for (let k = 0; k < ns; k++) seat(tryPut(st, ip.rect[0] + (iw * (k + 0.5)) / ns, ip.rect[1] - 0.02 - stD / 2, Math.PI, { role: 'stool', group: 'kitchen' }));
        yK = ip.rect[1] - stD - 0.05;
      }
    }
    // ---- the stairs up, along the door's side wall from the entry ------------------------------
    let stairX = 0;
    if (H >= 2.6 && H <= 3.4) {
      const ss = L.roll('stair', jp ? 'jp' : 'basement', { kind: ['up'], enclosure: ['rail'] }, { fh: Math.max(2.7, Math.min(3.3, H)) }), sf = L.fp(ss), sW = sf.mx[0] - sf.mn[0], sL = sf.mx[1] - sf.mn[1];
      // (from 1.3 m in, slid back past a window)
      let y0 = 1.3;
      while (y0 + sL <= yK - 0.3 && winHit(nearWall, y0, y0 + sL, 9)) y0 += 0.1;
      if (y0 + sL <= yK - 0.3) {
        const p = tryPut(ss, X(0.02 + sW / 2), y0 + sL / 2, 0, { role: 'stairs' });
        if (p) { stairX = sW + 0.02; out.targets.push({ what: 'the stairs', p: [X(0.02 + sW / 2), p.rect[1] - 0.45], r: 0.4 }); }
      }
    }
    // ---- the dining table -----------------------------------------------------------------------
    const ch = L.roll('chair', null, { kind: ['side-chair'], height: ['low'], frame: ['wood'], back: ['ladder', 'solid', 'upholstered', 'spindle'] }), chD = depthOf(L, ch);
    const six = !jp && W - stairX >= 5.2, tW = six ? 1.8 : 1.2;
    const tb = L.roll('table', null, { shape: ['rectangle'], height: ['dining'], top: ['wood'] }, { W: tW, D: 0.9 }), tD = depthOf(L, tb);
    const dx = (stairX + 0.3 + W - 0.3) / 2, dyT = yK - 1.0 - chD - 0.05;
    let yL = dyT; // (the living room's back line)
    const dt = tryPut(tb, sd > 0 ? dx : W - dx, dyT - tD / 2, 0, { role: 'dining table' });
    if (dt) {
      const n = six ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const x = dt.rect[0] + (tW * (k + 0.5)) / n;
        seat(tryPut(ch, x, dt.rect[3] + 0.05 + chD / 2, 0, { role: 'chair' }));
        seat(tryPut(ch, x, dt.rect[1] - 0.05 - chD / 2, Math.PI, { role: 'chair' }));
      }
      yL = dt.rect[1] - 0.05 - chD - 0.9;
    }
    // ---- Japan's koagari: a raised tatami corner (three mats or four and a half, 0.3-0.45 m up) in
    // the front corner away from the door, its back to the far wall, its front and its free side
    // edged in the kamachi, a step stone before it; a chabudai on it, cushions at its sides
    const far = sideWall(W, sd > 0);
    let kEnd = 0; // (the koagari's inner edge along the far wall: the living room starts past it)
    if (jp && W - stairX >= 6.5 && R() < 0.5) {
      const Wp = yL >= 5.6 ? 2.7 : 1.8, Dp = 2.7;
      if (yL >= Wp + 2.6) {
        const freeR = toRoom([1, 0], 0, 0, far.a)[1] > 0;
        const sp = L.roll('platform', 'zashiki', { pit: ['none'], edges: [freeR ? 'right' : 'left'], stepstone: ['stone'] }, { W: Wp, D: Dp });
        const P = tryPut(sp, far.wx + far.inX * (0.01 + Dp / 2), 0.02 + Wp / 2, far.a, { role: 'koagari' });
        if (P) {
          kEnd = P.rect[3];
          const h = sp.h, at = (lx, ly) => toRoom([lx, ly], P.x, P.y, P.a);
          const putOn = (spec, lx, ly, a, o) => { const f = L.fp(spec), c = toRoom([(f.mn[0] + f.mx[0]) / 2, (f.mn[1] + f.mx[1]) / 2], 0, 0, a), q = at(lx, ly); return L.put(spec, q[0] - c[0], q[1] - c[1], a, h, o); };
          const tw = Wp >= 2.7 ? 1.2 : 0.9, tbl = L.roll('table', 'chabudai', { shape: ['rectangle'] }, { W: tw, D: 0.75 }), tD = depthOf(L, tbl);
          putOn(tbl, 0, 0.05, far.a, { role: 'low table', on: P, group: 'koagari' });
          const zab = L.roll('lounge', 'washitsu', { kind: ['zabuton'] }), zD = depthOf(L, zab);
          for (const k of [-1, 1]) putOn(zab, 0, 0.05 + k * (tD / 2 + 0.06 + zD / 2), far.a + (k < 0 ? 0 : Math.PI), { role: 'zabuton', on: P, group: 'koagari' });
        }
      }
    }
    // ---- the living room ------------------------------------------------------------------------
    const ly0 = Math.max(1.6, kEnd + 0.9, Math.min(yL - 1.4, (0.4 + yL) / 2));
    let ly = ly0;
    if (yL >= 2.8) {
      const md = L.roll('homegoods', 'home', { kind: ['media'] }), mD = depthOf(L, md), mW = L.fp(md).mx[0] - L.fp(md).mn[0], mH = L.fp(md).mx[2];
      const hearth = !jp && W - stairX >= 6.5 && R() < 0.35 ? L.roll('hearth', 'tavern', { kind: ['brick'] }) : null;
      const tv = L.roll('screen', 'laundromat', { mount: ['wall'], content: ['news', 'sports'] }, { size: Math.min(65, Math.max(43, Math.round(mW * 30))) }), tf = L.fp(tv), tvW = tf.mx[0] - tf.mn[0], tvH = tf.mx[2] - tf.mn[2];
      // (the TV wall's stretch clear of its windows: the piece under the set and the set itself; the
      // console alone under a window's sill when the set fits nowhere)
      const slide = (fits) => { for (const d of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2]) { const y = ly0 + d; if (y >= Math.max(1.3, kEnd + 0.9) && y <= yL - 1.1 && fits(y)) return y; } return null; };
      let wallPiece = null, tvZ = 1.0;
      if (hearth) {
        const hf = L.fp(hearth), hW = hf.mx[0] - hf.mn[0], hz = Math.max(1.6, hf.mx[2] + 0.2), y = slide((y) => !winHit(farWall, y - hW / 2, y + hW / 2, hf.mx[2]) && !winHit(farWall, y - tvW / 2, y + tvW / 2, hz + tvH, hz));
        if (y != null && (wallPiece = tryPut(hearth, far.at(depthOf(L, hearth) / 2), y, far.a, { role: 'fireplace' }))) { ly = y; tvZ = hz; }
      }
      let withTv = !!wallPiece;
      if (!wallPiece) {
        let y = slide((y) => y - mW / 2 >= kEnd + 0.05 && !winHit(farWall, y - mW / 2, y + mW / 2, mH) && !winHit(farWall, y - tvW / 2, y + tvW / 2, 1.0 + tvH, 1.0));
        withTv = y != null;
        if (y == null) y = slide((y) => y - mW / 2 >= kEnd + 0.05 && !winHit(farWall, y - mW / 2, y + mW / 2, mH));
        if (y != null && (wallPiece = tryPut(md, far.at(mD / 2), y, far.a, { role: 'media console' }))) ly = y;
      }
      if (wallPiece && withTv) L.put(tv, far.at(depthOf(L, tv) / 2, wallPiece.family === 'hearth' ? depthOf(L, hearth) + 0.02 : 0.02), ly, far.a, tvZ, { role: 'tv', group: 'living' });
      // the sofa facing the wall 2.4-3.0 m off it, the coffee table before it, an armchair at its side
      const so = L.roll('lounge', jp ? 'lobby' : 'lounge', { kind: ['sofa'], cover: ['fabric', 'leather'] }), sf = L.fp(so), sW = sf.mx[0] - sf.mn[0], sD = sf.mx[1] - sf.mn[1];
      // (2.4-3.0 m from the wall, less in a narrow room, its back 0.9 m clear of the door's way and
      // the stairs; none closer than 1.8 m)
      const wpD = wallPiece ? Math.abs(wallPiece.rect[2] - wallPiece.rect[0]) : 0.45, du = X(door.x), near = Math.max(stairX, du + door.w / 2) + 0.9;
      const dist = Math.min(3.0, W - wpD - sD - near), off = wpD + dist + sD / 2;
      const sx = far.wx + far.inX * off, so0 = dist >= 1.8 ? tryPut(so, sx, ly, -far.a, { role: 'sofa', group: 'living' }) : null;
      if (so0) {
        // (sat in from before it, round the coffee table)
        out.targets.push({ what: 'the sofa', p: [sx - far.inX * (sD / 2 + 0.2), ly], r: sW / 2 });
        const ct = L.roll('table', null, { shape: ['rectangle'], height: ['coffee'], top: ['wood', 'glass', 'marble'] }), ctD = depthOf(L, ct);
        const cx = sx - far.inX * (sD / 2 + 0.42 + ctD / 2);
        tryPut(ct, cx, ly, -far.a, { role: 'coffee table', group: 'living' });
        const rugS = L.roll('homegoods', 'home', { kind: ['rug'] }, { w: Math.min(2.7, sW + 0.4), d: Math.min(1.8, Math.abs(sx - far.wx) - 0.6) });
        L.put(rugS, sx - far.inX * (sD / 2 + 0.42 + ctD / 2), ly, -far.a, 0, { role: 'rug', group: 'living' });
        const et = L.roll('homegoods', 'home', { kind: ['endtable'] }), etW = L.fp(et).mx[0] - L.fp(et).mn[0];
        tryPut(et, sx, so0.rect[3] + 0.05 + etW / 2, -far.a, { role: 'end table', group: 'living' });
        if (so0.rect[1] - 0.45 >= 0.6) tryPut(L.roll('homegoods', 'home', { kind: ['floorlamp'] }), sx, so0.rect[1] - 0.3, 0, { role: 'floor lamp', group: 'living' });
        const ac = L.roll('lounge', jp ? 'lobby' : 'lounge', { kind: ['club'], cover: [so.cover] }), acD = depthOf(L, ac);
        const acY = ly - (sW / 2 + 0.2 + acD / 2) - 0.3;
        if (acY - acD / 2 > 0.5) { const a = tryPut(ac, cx, acY, 0 + Math.PI, { role: 'armchair', group: 'living' }); if (a && a.seats) out.targets.push(...seatTargets(a, 'a chair').map((t) => Object.assign(t, { r: 0.9 }))); }
      }
    }
    // ---- the entry ------------------------------------------------------------------------------
    if (jp) {
      const gb = L.roll('homegoods', 'genkan', { kind: ['shoes'] }), gD = depthOf(L, gb), near = sideWall(W, sd < 0);
      tryPut(gb, near.at(gD / 2), 0.25 + (L.fp(gb).mx[0] - L.fp(gb).mn[0]) / 2, near.a, { role: 'shoe cabinet' });
    }
    out.fill = {
      reach: 0.3, minRun: 0.3, minLeft: 0.28, slide: true,
      floor: [
        { make: one(L, 'homegoods', 'home', { kind: ['sideboard'] }), role: 'sideboard', max: 1 },
        { make: ((f) => (len) => f(Math.min(len, 1.8)))(shelfRun(L, 'bookstore', { goods: ['books'] })), role: 'bookcase', max: 1 },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2 },
        ...(jp ? [] : [{ make: one(L, 'floorkit', 'colonial', { kind: ['coatrack'] }), role: 'coat rack', max: 1, near: 'door' }]),
      ],
      decor: { fix: { kind: ['frame', 'clock'] } },
    };
    out.floor = L.roll('floor', 'store', { pattern: ['wood-strip'], level: ['flush'] });
    out.wall = [0xf2eee4, 0xe8e2d4, 0xeef0ec, 0xdcd8cc, 0xe6e0d6][Math.floor(R() * 5)];
    out.doors = [];
    return out;
  };

  RECIPES.hall = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [], staff: [] }, kind = { playhouse: 'theatre' }[I.venueOf(room)] || I.venueOf(room) || 'lobby';
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u);
    const clash = (p) => L.pieces.some((q) => q !== p && !q.on && !q.flat && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0.01 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.01);
    const tryPut = (spec, x, y, a, opts) => { const p = L.put(spec, x, y, a, 0, opts); if (clash(p)) { L.pieces.pop(); return null; } return p; };
    const seat = (p) => { if (p && p.seats && p.seats.length) out.targets.push(...seatTargets(p, 'a chair')); return p; };
    const yE = D - 0.05 - (room.hasBack ? 1.0 : 0.3);
    // a counter across the back (the front desk, the concession stand), the staff behind it, clear
    // of the staff door's and the restroom's ends
    let lob = null; // (a lobby's armchair)
    const backCounter = (len, role, fix, own) => {
      const ct = own || L.roll('counter', 'store', Object.assign({ shape: ['straight'], base: ['toe-kick'], leftEnd: ['finished'], rightEnd: ['finished'] }, fix), { length: len }), cf = L.fp(ct);
      const c = L.put(ct, W / 2, yE - 0.9 - cf.mx[1], 0, 0, { role });
      out.staff.push([c.rect[0], c.rect[3], c.rect[2], D]);
      out.targets.push({ what: 'the ' + role, p: [W / 2, c.rect[1] - 0.45], r: 0.35 });
      return c;
    };
    if (kind === 'lobby') {
      const desk = backCounter(Math.max(1.6, Math.min(2.8, W - 3.0)), 'front desk', null, L.roll('reception', ['colonial', 'modern', 'modern', 'plain'][(room.seed | 0) % 4], null, { length: Math.max(1.6, Math.min(2.8, W - 3.0)), depth: 0.78 }));
      deskThings(L, desk);
      // the seating groups: a sofa (its back to the desk), the coffee table, two club chairs facing it
      const so = L.roll('lounge', null, { kind: ['sofa'] }), sf = L.fp(so), sW = sf.mx[0] - sf.mn[0], sD = sf.mx[1] - sf.mn[1];
      const cl = L.roll('lounge', null, { kind: ['club'], cover: [so.cover], legs: [so.legs] }), cD = depthOf(L, cl), cW = L.fp(cl).mx[0] - L.fp(cl).mn[0];
      const ct = L.roll('table', null, { shape: ['rectangle'], height: ['coffee'], top: ['wood', 'marble', 'glass'] }), tD = depthOf(L, ct);
      // (one cloth all over the lobby: the armchairs the sofa's, or a shade of their own beside it)
      cl.colors = Object.assign({}, cl.colors, { cover: so.colors.cover, wood: so.colors.wood });
      lob = cl;
      const gW = Math.max(sW, 2 * cW + 0.2), gD = sD + 0.4 + tD + 0.45 + cD, px = gW + 1.2, py = gD + 1.2;
      const nx = Math.floor((W - 2.0 + 1.2) / px), ny = Math.floor((desk.rect[1] - 1.5 - 2.0 + 1.2) / py); // (at least 1 m clear of the side walls: a way round each group)
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const gx = (W - nx * px + 1.2) / 2 + px * i + gW / 2, gy = 2.0 + py * j, ys = gy + gD - sD / 2;
        if (Math.abs(gx - door.x) < gW / 2 + 0.6 && j === 0) continue; // (the way in from the door)
        // (the sofa reached from its end: the coffee table stands 0.4 m before it)
        const s = tryPut(so, gx, ys, 0, { role: 'sofa', group: 'g' + i + j });
        if (!s) continue;
        const lEnd = s.rect[0] >= W - s.rect[2]; // (the end with the more room beside it)
        out.targets.push({ what: 'the sofa', p: [lEnd ? s.rect[0] - 0.45 : s.rect[2] + 0.45, (s.rect[1] + s.rect[3]) / 2], r: 0.45 });
        const low = tryPut(ct, gx, s.rect[1] - 0.4 - tD / 2, 0, { role: 'coffee table', group: 'g' + i + j });
        if (low) { const n0 = L.n; L.n += 7100; L.put(L.roll('floorkit', null, { kind: ['vase'] }), gx + 0.12, low.y, 0, low.z1, { role: 'vase', on: low }); L.n = n0; }
        // (the group on a rug, under the coffee table and the seats' front legs)
        L.put(L.roll('homegoods', 'home', { kind: ['rug'] }, { w: Math.min(2.7, gW + 0.2), d: 1.8 }), gx, s.rect[1] - 0.4 - tD / 2, 0, 0, { role: 'rug', group: 'g' + i + j });
        for (const k of [-1, 1]) {
          // (an armchair is sat in from its side: half its width and a step from the seat)
          const c = tryPut(cl, gx + k * (cW / 2 + 0.1), gy + cD / 2, Math.PI, { role: 'club chair', group: 'g' + i + j });
          if (c && c.seats) out.targets.push(...seatTargets(c, 'a chair').map((t) => Object.assign(t, { r: Math.max(t.r, cW / 2 + 0.45) })));
        }
      }
      // (a lobby not deep enough for a sofa's group: armchairs in twos facing across a low table, turned
      // sideways, 0.95 m of walk round them and the way from the door to the desk left open)
      if (!L.pieces.some((p) => p.role === 'sofa')) {
        const n0 = L.n; L.n += 7300;
        const gx2 = tD / 2 + 0.42 + cD, gy2 = Math.max(cW + 0.06, (L.fp(ct).mx[0] - L.fp(ct).mn[0]) / 2), y1 = desk.rect[1] - 1.4;
        for (const side of door.x < W / 2 ? [1, -1] : [-1, 1]) {
          let best = null;
          for (let x = gx2 + 0.95; x + gx2 <= W - 0.95; x += 0.1) for (let y = 1.7 + gy2; y + gy2 <= y1; y += 0.1) {
            if ((x - door.x) * side < gx2 + door.w / 2 + 0.25) continue;
            if (L.pieces.some((q) => !q.on && !q.flat && q.z0 < 1.5 && q.rect[0] < x + gx2 + 0.95 && q.rect[2] > x - gx2 - 0.95 && q.rect[1] < y + gy2 + 0.95 && q.rect[3] > y - gy2 - 0.95)) continue;
            const v = Math.abs(y - (1.7 + y1) / 2) + Math.abs(x - (side > 0 ? W * 0.72 : W * 0.28)) * 0.6; if (!best || v < best.v) best = { x, y, v };
          }
          if (!best) continue;
          const g = 'pair' + side, low = L.put(ct, best.x, best.y, Math.PI / 2, 0, { role: 'coffee table', group: g });
          L.put(L.roll('homegoods', 'home', { kind: ['rug'] }, { w: 2.7, d: 1.8 }), best.x, best.y, 0, 0, { role: 'rug', group: g });
          L.put(L.roll('floorkit', null, { kind: ['vase'] }), best.x, best.y + 0.12, 0, low.z1, { role: 'vase', on: low });
          for (const e of [-1, 1]) for (const k of [-1, 1]) { const c = L.put(cl, best.x + e * (tD / 2 + 0.42 + cD / 2), best.y + k * (cW / 2 + 0.03), -e * Math.PI / 2, 0, { role: 'club chair', group: g }); if (c.seats) out.targets.push(...seatTargets(c, 'a chair').map((t) => Object.assign(t, { r: Math.max(t.r, cW / 2 + 0.45) }))); }
        }
        L.n = n0;
      }
      // on the open floor between the door and the desk, a round table with its flowers, a walk of 1.2 m left round it
      {
        const n0 = L.n; L.n += 7200;
        const cn = L.roll('clubfix', 'club', { kind: ['center'] }), f = L.fp(cn), hw = Math.max(f.mx[0], f.mx[1]), m = hw + 1.1;
        let best = null;
        for (let x = hw + 1.4; x <= W - hw - 1.4; x += 0.2) for (let y = 2.2 + hw; y <= desk.rect[1] - 1.6 - hw; y += 0.2) {
          if (L.pieces.some((q) => !q.on && !q.flat && q.z0 < 1.5 && q.rect[0] < x + m && q.rect[2] > x - m && q.rect[1] < y + m && q.rect[3] > y - m)) continue;
          const v = Math.abs(x - door.x) + 0.5 * Math.abs(y - desk.rect[1] / 2); if (!best || v < best.v) best = { x, y, v };
        }
        if (best) L.put(cn, best.x, best.y, 0, 0, { role: 'center table' });
        L.n = n0;
      }
    } else if (kind === 'banquet') {
      // the band stand at the back middle; the buffet down the far wall; the rounds in the rest
      const st = L.roll('stage', 'neworleans', { kind: ['jazz'] }), stf = L.fp(st);
      let yT = yE;
      if (W >= 9 && D >= 10) { const p = tryPut(st, W / 2, yE - stf.mx[1], 0, { role: 'band stand' }); if (p) yT = p.rect[1] - 1.0; }
      const bf = L.roll('banquet', 'club', { kind: ['buffet'] }, { w: 2.2 }), one1 = { look: [bf.look], finish: [bf.finish], species: [bf.species] }, bfW = L.fp(bf).mx[0] - L.fp(bf).mn[0], bfD = depthOf(L, bf);
      const swF = sideWall(W, sd > 0);
      let nb = 0;
      for (let y = 2.4; y + bfW <= yT && nb < 2; y += bfW + 0.02) { if (tryPut(bf, swF.at(bfD / 2, 0.3), y + bfW / 2, swF.a, { role: 'buffet table' })) nb++; }
      if (nb) out.targets.push({ what: 'the buffet', p: [swF.wx + swF.inX * (0.3 + bfD + 0.5), 2.4 + bfW / 2], r: 0.35 });
      // (each round laid for eight, flowers in the middle, the hall's gilt or wood chairs tucked in: js/furnish-clubhouse.js)
      const rW = Math.min(W, D) < 7 ? 1.5 : 1.6, rt = L.roll('banquet', 'club', Object.assign({ kind: ['table'] }, one1), { w: rW, d: rW }), nS = 8;
      const ch = L.roll('banquet', 'club', Object.assign({ kind: ['chair'] }, one1)), chD = depthOf(L, ch);
      const rr = rW / 2 + chD / 2, foot = 2 * (rr + chD / 2), G = 0.65, pitch = foot + G; // (about 3 m between centers)
      // (measured from the buffet's wall: across the room past the buffet and its aisle)
      // (too small for the buffet and a round table both: the tables have it)
      if (nb && (W - 0.8 - (0.8 + 0.3 + bfD + 1.2) < foot || yT - 2.2 < foot)) {
        L.pieces.splice(0, L.pieces.length, ...L.pieces.filter((p) => p.role !== 'buffet table'));
        out.targets = out.targets.filter((q) => q.what !== 'the buffet');
        nb = 0;
      }
      const tight = !nb && (yT - 2.2 < foot || W - 1.6 < foot), slim = !nb && W < foot + 1.8, xa = slim ? 0.1 : tight ? 0.4 : 0.6 + (nb ? 0.3 + bfD + 0.8 : 0), xb = slim ? foot + 0.11 : W - (tight ? 0.4 : 0.6), ya = tight ? 1.5 : 1.8; // (slim: down the far wall, the way past them on the door's side)
      const nx = Math.floor((xb - xa + G) / pitch), ny = Math.floor((yT - ya + G) / pitch);
      // (the floor left over widens the ways between the tables, up to 0.6 m more each)
      const wider = (len, n) => pitch + (n > 1 ? Math.max(0, Math.min(0.6, (len - (n * pitch - G)) / (n - 1))) : 0), px = wider(xb - xa, nx), py = wider(yT - ya, ny);
      // (a deep floor before a band stand: the tables toward the front, a dance floor laid between, more
      // tables wherever a round and its walk still go)
      const stand = L.pieces.find((p) => p.role === 'band stand'), slack = yT - ya - ((ny - 1) * py + foot), spots = [];
      const q0 = stand && nx > 0 && ny > 0 && slack >= 2.4 ? [4.5, 3.6, 2.7].find((q) => q <= slack + 0.3 && q <= W - 4.5) : 0;
      if (q0) L.put(L.roll('banquet', 'club', { kind: ['floor'] }, { w: q0, d: q0 }), W / 2, stand.rect[1] - 0.25 - q0 / 2, 0, 0.001, { role: 'dance floor', flat: true });
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const u = xa + (xb - xa - ((nx - 1) * px + foot)) / 2 + px * i + foot / 2, cy = ya + (q0 ? 0 : slack / 2) + py * j + foot / 2;
        spots.push([swF.wx === 0 ? u : W - u, cy, 'round' + j + '-' + i]);
      }
      if (stand) {
        const h = foot / 2, on = q0 ? [W / 2 - q0 / 2, stand.rect[1] - 0.25 - q0, W / 2 + q0 / 2, stand.rect[1]] : null, off = (x, y, r, m) => r[0] >= x + h + m || r[2] <= x - h - m || r[1] >= y + h + m || r[3] <= y - h - m;
        for (let y = ya + h; y + h <= yE - 1.3; y += 0.2) for (let u = 0.6 + h; u + h <= W - 0.6; u += 0.2) {
          const x = swF.wx === 0 ? W - u : u;
          if (spots.some(([a, b]) => Math.hypot(a - x, b - y) < foot + 0.55) || (on && !off(x, y, on, 0.1)) || L.pieces.some((q) => !q.on && !q.flat && q.z0 < 1.5 && !off(x, y, q.rect, 0.75))) continue;
          spots.push([x, y, 'more' + spots.length]);
        }
      }
      for (const [xx, cy, grp] of spots) {
        if (!tryPut(rt, xx, cy, 0, { role: 'table', group: grp })) continue;
        // (all eight round it: a turned chair's box laps the round table's corner, the pieces don't)
        for (let k = 0; k < nS; k++) {
          const th = (Math.PI * 2 * k) / nS + Math.PI / nS;
          // (none between a table and the wall it stands by)
          if (slim && Math.cos(th) * swF.inX < -0.1) continue;
          const c = L.put(ch, xx + rr * Math.cos(th), cy + rr * Math.sin(th), th - Math.PI / 2, 0, { role: 'chair', group: grp });
          if (L.pieces.some((q) => q !== c && q.group !== grp && !q.on && !q.flat && Math.min(c.rect[2], q.rect[2]) - Math.max(c.rect[0], q.rect[0]) > 0.01 && Math.min(c.rect[3], q.rect[3]) - Math.max(c.rect[1], q.rect[1]) > 0.01)) L.pieces.pop();
          // (its turned box stands wider than it does: reached from a little farther)
          else out.targets.push({ what: 'a chair', p: [c.x, c.y], r: 0.95 });
        }
      }
    } else {
      // the concession stand across the back, its popcorn machine and register; the box office
      // by the door on the far side
      const cs = backCounter(Math.max(1.6, Math.min(3.6, W - 3.0)), 'concession stand', { front: ['case'], goods: ['boxed'], body: ['laminate'], back: ['shelves'], top: ['laminate', 'stainless'] });
      const pc = L.roll('equipment', 'snackbar', { kind: ['popcorn'] }), rg = L.roll('equipment', 'snackbar', { kind: ['register'] });
      L.put(pc, cs.rect[0] + 0.45, (cs.rect[1] + cs.rect[3]) / 2, Math.PI, cs.z1, { role: 'popcorn machine', on: cs });
      L.put(rg, cs.rect[2] - 0.45, (cs.rect[1] + cs.rect[3]) / 2, Math.PI, cs.z1, { role: 'register', on: cs });
      {
        // on a long one the hot case between them; behind it the soda fountain on the back wall, its
        // cups by it, and the menu board over it
        const n0 = L.n; L.n += 6000;
        const hs2 = L.roll('equipment', 'snackbar', { kind: ['hot-snack'] }), hf = L.fp(hs2), hw = hf.mx[0] - hf.mn[0], pf = L.fp(pc), gap = cs.rect[2] - 0.45 - 0.25 - (cs.rect[0] + 0.45 + (pf.mx[0] - pf.mn[0]) / 2);
        if (gap > hw + 0.5) L.put(hs2, cs.rect[0] + 0.45 + (pf.mx[0] - pf.mn[0]) / 2 + 0.12 + hw / 2, (cs.rect[1] + cs.rect[3]) / 2, Math.PI, cs.z1, { role: 'hot case', on: cs });
        const db = L.roll('station', 'drinkbar', null, { w: Math.min(2.4, cs.rect[2] - cs.rect[0] - 0.2), d: 0.62 }), df = L.fp(db);
        let top = 1.2;
        if (D - 0.03 - (df.mx[1] - df.mn[1]) - cs.rect[3] >= 1.0 && df.mx[0] - df.mn[0] <= W - 2.8) { const p = tryPut(db, W / 2, D - 0.03 - df.mx[1], 0, { role: 'soda fountain' }); if (p) top = p.z1; }
        const mb = L.roll('walldecor', null, { kind: ['menuboard'], board: ['lit', 'letter'] }, { w: Math.min(2.2, W - 2.8), h: 0.9 }), mf = L.fp(mb), H = room.H || 2.7;
        const z = Math.min(H - 0.2 - mf.mx[2], Math.max(1.75, top + 0.12)) - mf.mn[2];
        if (z + mf.mn[2] >= top + 0.03) L.put(mb, W / 2, D - 0.005 - mf.mx[1], 0, z, { role: 'menu board' });
        L.n = n0;
      }
      if (W >= 6) {
        const bo = L.roll('counter', 'store', { shape: ['straight'], base: ['toe-kick'], front: ['panelled', 'plain'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: 1.4 }); bo.pay = 'TICKETS'; const bof = L.fp(bo), bl = bof.mx[0] - bof.mn[0];
        const b = L.put(bo, X(W - 0.3 - bl / 2), 1.4 - bof.mn[1], 0, 0, { role: 'box office' });
        out.staff.push([b.rect[0], b.rect[3], b.rect[2], b.rect[3] + 0.8]);
        out.targets.push({ what: 'the box office', p: [(b.rect[0] + b.rect[2]) / 2, b.rect[1] - 0.45], r: 0.35 });
      }
      // high-top tables with two stools each in the middle, clear of the walls' benches and the queue
      const ht = L.roll('table', null, { shape: ['round'], height: ['bar'] }, { W: 0.7 }), hs = L.roll('chair', 'bar', { kind: ['stool'] }), hD = depthOf(L, hs);
      const p2 = 0.7 + 2 * (0.05 + hD) + 1.0, xa = 2.2, xb = W - 2.2, ya = 3.2, yb = cs.rect[1] - 2.2;
      const nx = Math.floor((xb - xa + 1.0) / p2), ny = Math.floor((yb - ya + 1.0) / p2);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = xa + (xb - xa - (nx * p2 - 1.0)) / 2 + p2 * i + (p2 - 1.0) / 2, y = ya + (yb - ya - (ny * p2 - 1.0)) / 2 + p2 * j + (p2 - 1.0) / 2;
        if (!tryPut(ht, x, y, 0, { role: 'high table' })) continue;
        for (const k of [-1, 1]) seat(tryPut(hs, x + k * (0.35 + 0.05 + hD / 2), y, k < 0 ? Math.PI / 2 : -Math.PI / 2, { role: 'stool' }));
      }
    }
    out.fill = {
      reach: 0.3, minRun: 0.3, minLeft: 0.28, slide: true,
      floor: [
        ...(kind === 'theatre' ? [{ make: one(L, 'vending', null, { kind: ['drinks', 'snacks'] }), role: 'vending machine', max: 2 }] : []),
        ...(kind === 'lobby' ? [{ make: () => lob, role: 'club chair', seat: true, max: 4 }, { make: one(L, 'clubfix', 'club', { kind: ['console'] }), role: 'console', max: 2 }] : []),
        ...(kind === 'theatre' ? [{ make: bench(L, null, { kind: ['bench'], back: ['none', 'slat'], cover: ['fabric', 'leather'] }), role: 'bench', seat: true, max: 3 }] : []),
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: kind === 'lobby' ? 4 : 2 },
      ],
      // (a theatre's walls: its film posters in their cases, no two alike)
      decor: { fix: { kind: ['frame', 'clock'] }, make: kind === 'theatre' ? (() => { let k = 0; const a = Math.floor(F.rng(room.seed + 71)() * F.FILMS.length); return () => { if (k >= F.FILMS.length) return null; const s = L.roll('walldecor', null, { kind: ['frame'] }, { w: 0.62, h: 0.9, d: 0.05 }); s.film = (a + k++) % F.FILMS.length; return s; }; })() : undefined },
    };
    out.floor = L.roll('floor', 'store', { pattern: kind === 'lobby' ? ['marble', 'terrazzo', 'carpet', 'wood-strip'] : ['carpet', 'carpet-tile'], level: ['flush'] });
    out.wall = (kind === 'theatre' ? [0x4a1e22, 0x2a2230, 0xe8dcc8] : kind === 'banquet' ? [0xf0e8d8, 0xe8e0d4, 0xdcd4c4] : [0xe8dcc8, 0xf0ebe2, 0xd8ccb8])[Math.floor(R() * 3)];
    out.doors = [{ x: X(0.65), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: X(W - 0.6), side: sd > 0 ? 'right' : 'left' };
    return out;
  };

  RECIPES.gaming = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [] }, kind = I.venueOf(room) || 'pachinko';
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u);
    const clash = (p) => L.pieces.some((q) => q !== p && !q.on && !q.flat && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0.01 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.01);
    const tryPut = (spec, x, y, a, opts) => { const p = L.put(spec, x, y, a, 0, opts); if (clash(p)) { L.pieces.pop(); return null; } return p; };
    const seat = (p) => { if (p && p.seats && p.seats.length) out.targets.push(...seatTargets(p, 'a chair')); return p; };
    const yE = D - 0.05 - (room.hasBack ? 1.0 : 0.5);
    let yS = 2.0;
    if (kind === 'pachinko') {
      // the prize counter on the far side by the front, its staff behind it
      const pz = L.roll('pachinko', 'parlor', { kind: ['prize'] }, { w: Math.max(1.6, Math.min(3.0, W * 0.35)) }), pf = L.fp(pz), pw = pf.mx[0] - pf.mn[0];
      if (W >= 3.9) {
        const p = L.put(pz, X(W - 0.4 - pw / 2), 1.3 - pf.mn[1], 0, 0, { role: 'prize counter' });
        out.staff = [[Math.min(p.rect[0], p.rect[2]), p.rect[3], Math.max(p.rect[0], p.rect[2]), p.rect[3] + 0.8]];
        out.targets.push({ what: 'the prize counter', p: [(p.rect[0] + p.rect[2]) / 2, p.rect[1] - 0.45], r: 0.35 });
        yS = p.rect[3] + 0.8 + 0.9;
      }
      // the islands: two rows of machines back to back, end panels at the ends, chairs before them
      const is0 = L.roll('pachinko', 'parlor', { kind: ['island'] }, { w: 2.4 }), iD = depthOf(L, is0);
      const ch = L.roll('pachinko', 'parlor', { kind: ['chair'] }), chD = depthOf(L, ch);
      const ec = L.roll('pachinko', 'parlor', { kind: ['endcap'] }, { w: Math.min(1.0, Math.max(0.85, 2 * iD)) }), eD = depthOf(L, ec);
      const colW = 2 * iD + 2 * (0.08 + chD), px = colW + 1.2, nx = Math.max(1, Math.floor((W - 2 * 0.9 + 1.2) / px));
      // (a shallow hall: the islands start 1.9 m in, beside the prize counter, none behind it)
      const pzP = L.pieces.find((p) => p.role === 'prize counter'), short = yE - yS - 2 * eD < 1.6 && pzP;
      if (short) yS = 1.9;
      const run = yE - yS - 2 * eD;
      if (run >= 1.6) {
        const nSeg = Math.ceil(run / 3.2 - 1e-9), sw = run / nSeg, meets = (cx) => cx + colW / 2 + 0.8 > pzP.rect[0] && cx - colW / 2 - 0.8 < pzP.rect[2];
        let cxs = Array.from({ length: nx }, (_, i) => (W - nx * px + 1.2) / 2 + px * i + colW / 2);
        // (one island at least, against the door's side)
        if (short) { cxs = cxs.filter((x) => !meets(x)); if (!cxs.length) cxs = [X(0.65 + colW / 2)]; }
        for (let i = 0; i < cxs.length; i++) {
          const cx = cxs[i];
          for (let k = 0; k < nSeg; k++) {
            const y = yS + eD + sw * (k + 0.5);
            for (const side of [-1, 1]) {
              const isl = Object.assign({}, is0, { w: sw - 0.005 }), p = tryPut(isl, cx + side * (iD / 2), y, side < 0 ? -Math.PI / 2 : Math.PI / 2, { role: 'pachinko island', group: 'island' + i });
              if (!p) continue;
              const n = Math.max(1, Math.floor((sw + 0.01) / 0.54)), mw = sw / n;
              for (let m = 0; m < n; m++) seat(tryPut(ch, cx + side * (iD + 0.08 + chD / 2), y - sw / 2 + mw * (m + 0.5), side < 0 ? Math.PI / 2 : -Math.PI / 2, { role: 'chair' }));
            }
          }
          tryPut(ec, cx, yS + eD / 2, 0, { role: 'end panel', group: 'island' + i });
          tryPut(ec, cx, yS + eD + run + eD / 2, Math.PI, { role: 'end panel', group: 'island' + i });
          out.targets.push({ what: 'an island aisle', p: [cx + colW / 2 + 0.6, (yS + yE) / 2], r: 0.3 });
        }
      }
    } else {
      // the cage: a counter across the back past the staff door, the cashier behind it
      const cg = L.roll('counter', 'store', { shape: ['straight'], base: ['toe-kick'], front: ['panelled', 'plain'], leftEnd: ['finished'], rightEnd: ['finished'] }, { length: Math.max(1.6, Math.min(3.6, W * 0.35)) }), cf = L.fp(cg), cl = cf.mx[0] - cf.mn[0];
      const cage = L.put(cg, X(1.4 + cl / 2), yE - 0.9 - cf.mx[1], 0, 0, { role: 'cage' });
      out.staff = [[Math.min(cage.rect[0], cage.rect[2]), cage.rect[3], Math.max(cage.rect[0], cage.rect[2]), D]];
      out.targets.push({ what: 'the cage', p: [(cage.rect[0] + cage.rect[2]) / 2, cage.rect[1] - 0.45], r: 0.35 });
      const yC = cage.rect[1] - 1.2;
      // slot banks down both side walls, a stool before each machine
      const st = L.roll('chair', null, { kind: ['stool'], height: ['counter'], legs: ['pedestal'], frame: ['chrome'], seat: ['padded-round'], cover: ['vinyl'], back: ['low'], footrest: ['ring'] }), sD = depthOf(L, st);
      const bk0 = L.roll('casino', 'slots', { kind: ['bank'] }, { w: 3.0 }), bD = depthOf(L, bk0);
      for (const right of [false, true]) {
        const sw = sideWall(W, right);
        for (let y = yS; y + 1.8 <= (right === (sd < 0) || W < 6 ? yC : yE); ) {
          const w = Math.min(3.6, (right === (sd < 0) || W < 6 ? yC : yE) - y), bk = Object.assign({}, bk0, { w: Math.floor(w / 0.6) * 0.6 }), p = tryPut(bk, sw.at(bD / 2, 0.03), y + bk.w / 2, sw.a, { role: 'slot bank' });
          if (!p) break;
          const n = Math.max(3, Math.floor(bk.w / 0.6));
          for (let m = 0; m < n; m++) seat(tryPut(st, sw.wx + sw.inX * (0.03 + bD + 0.05 + sD / 2), y + (bk.w * (m + 0.5)) / n, -sw.a, { role: 'stool' }));
          y += bk.w + 0.9;
        }
      }
      // the pit: blackjack tables (a roulette table first in a big room) facing the front, the
      // dealer's edge to the back, stools round the players' arc
      const reach = 0.03 + bD + 0.05 + sD + 1.2, u0 = reach, u1 = W - reach;
      const games = [];
      if (u1 - u0 >= 3.4 && yC - yS >= 4.0 && W >= 11) games.push(L.roll('casino', 'tables', { kind: ['roulette'] }));
      const bj = L.roll('casino', 'tables', { kind: ['blackjack'] });
      let y = yS + 0.7;
      while (true) {
        const sp = games.length ? games.shift() : bj, f = L.fp(sp), tw = f.mx[0] - f.mn[0], td = f.mx[1] - f.mn[1];
        // (nor in a hall too narrow to pass its stools)
        if (y + 0.7 + td + 0.8 > yC || u1 - u0 < 0.9 * tw) break;
        const n = Math.max(1, Math.floor((u1 - u0 + 1.2) / (tw + 1.4)));
        for (let i = 0; i < n; i++) {
          const x = u0 + (u1 - u0 - (n * (tw + 1.4) - 1.4)) / 2 + (tw + 1.4) * i + tw / 2, yc = y + 0.6 + td / 2;
          const t = tryPut(sp, x, yc, 0, { role: sp.kind === 'roulette' ? 'roulette table' : 'blackjack table' });
          if (!t) continue;
          // (the stools round the players' side: an arc for blackjack, along the front for roulette)
          const ns = sp.kind === 'roulette' ? Math.max(4, Math.floor(tw / 0.6)) : 5;
          for (let k = 0; k < ns; k++) {
            const a = sp.kind === 'roulette' ? null : Math.PI * (0.15 + (0.7 * k) / (ns - 1));
            const sx = a == null ? x - tw / 2 + (tw * (k + 0.5)) / ns : x + (tw / 2 + 0.28) * Math.cos(a), sy = a == null ? yc - td / 2 - 0.3 : yc + td / 2 - (td + 0.3) * Math.sin(a);
            seat(tryPut(st, sx, sy, Math.PI, { role: 'stool' }));
          }
        }
        y += 0.6 + td + 0.8 + 1.2;
      }
    }
    out.fill = {
      reach: 0.3, minRun: 0.3, minLeft: 0.28, slide: true,
      floor: [
        { make: one(L, 'vending', null, { kind: ['drinks'] }), role: 'drinks machine', max: kind === 'pachinko' ? 3 : 2 },
        { make: bench(L, null, { kind: ['bench'], cover: ['vinyl', 'leather'] }), role: 'bench', seat: true, max: 1, near: 'door' },
        // (a parlor's rest benches along its walls, between the islands' ends)
        ...(kind === 'pachinko' ? [{ make: bench(L, null, { kind: ['bench'], cover: ['vinyl', 'leather'] }), role: 'bench', seat: true, max: 3 }] : []),
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2, near: 'door|counter' },
      ],
      decor: { fix: { kind: ['frame', 'clock'] } },
    };
    out.floor = L.roll('floor', 'store', { pattern: ['carpet', 'carpet-tile'], level: ['flush'] });
    out.wall = (kind === 'pachinko' ? [0x2a2a3a, 0xe8e4f0, 0x3a2a2a, 0xf0ece4] : [0x3a1e22, 0x2a2420, 0x1e2a2a, 0x4a3a2a])[Math.floor(R() * 4)];
    out.doors = [{ x: X(0.65), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: X(W - 0.6), side: sd > 0 ? 'right' : 'left' };
    return out;
  };

  RECIPES.office = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [] }, kind = I.venueOf(room) || 'open';
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u);
    const clash = (p) => L.pieces.some((q) => q !== p && !q.on && !q.flat && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0.01 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.01);
    const tryPut = (spec, x, y, a, opts) => { const p = L.put(spec, x, y, a, 0, opts); if (clash(p)) { L.pieces.pop(); return null; } return p; };
    // (a task chair rolls out to its sitter: reached from a little farther)
    const seat = (p) => { if (p && p.seats && p.seats.length) out.targets.push(...seatTargets(p, 'a chair').map((q) => (p.role === 'desk chair' ? Object.assign(q, { r: 0.95 }) : q))); return p; };
    const jp = kind === 'jp', storefront = kind === 'realtor' || kind === 'tax';
    // (an office's own colors for its visitors' chairs, not a diner's; what is on a table people meet at)
    const dyed = (c) => { const [r, g, b] = [16, 8, 0].map((k) => (c >> k) & 255), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b); return d > 0.3 * hi && !(hi === r && g - b >= 0.2 * d); }; // (painted, not a color wood comes in)
    const calm = (c) => { const h = hash(room.seed | 0, 0xca1f), q = Object.assign({}, c.colors); if (q.cover != null) q.cover = [0x3c4250, 0x5a6472, 0x6a6c70, 0x3f5a58, 0x6a3038, 0x8a7a62][h % 6]; if (q.metal != null) q.metal = [0x34363a, 0x8a8e92, 0xd8dadc][(h >>> 5) % 3]; if (q.wood != null && dyed(q.wood)) q.wood = [0x34363a, 0x4a3626, 0x8a6a48][(h >>> 9) % 3]; return Object.assign({}, c, { colors: q }); };
    const dressed = (t, a) => { if (!t) return t; const n0 = L.n; L.n += 5000 + L.pieces.length; const s = L.roll('meetset', 'office', { places: [t.spec.W >= 2.05 ? 'three' : 'two'] }); L.n = n0; L.put(s, t.x, t.y, a, t.z1 - 0.0005, { role: 'on the desk', on: t, group: t.group }); return t; };
    const dk = L.roll('office', 'office', { kind: ['desk'], desk: jp ? ['steel'] : ['laminate', 'steel'], gear: ['monitor', 'papers'] }, { w: jp ? 1.2 : storefront ? 1.5 : 1.4, d: jp ? 0.7 : 0.75 });
    const df = L.fp(dk), dW = df.mx[0] - df.mn[0], dD = df.mx[1] - df.mn[1];
    const tc0 = L.roll('office', 'office', { kind: ['taskchair'] }), tc = storefront ? Object.assign({}, tc0, { colors: Object.assign({}, tc0.colors, { cover: [0x2a2a2c, 0x3c4250, 0x5a6472, 0x4a4038][(hash(room.seed | 0, 0xca1f) >>> 13) % 4] }) }) : tc0, tD = depthOf(L, tc);
    // the front desk (a Japanese office's reception counter) on the far side, facing the door
    let yS = 1.6, fz = null; // (fz: the front desk's zone, its chair's aisle behind it)
    const ct = W >= 4.5 ? L.roll('reception', jp ? 'modern' : ['colonial', 'modern', 'plain'][(room.seed | 0) % 3], null, { length: W >= 7 ? 1.8 : 1.4, depth: 0.75 }) : null;
    const frontDesk = () => {
      const cf = L.fp(ct), cl = cf.mx[0] - cf.mn[0];
      const desk = L.put(ct, X(W - 0.4 - cl / 2), 1.3 - cf.mn[1], 0, 0, { role: 'front desk' });
      deskThings(L, desk);
      seat(tryPut(tc, X(W - 0.4 - cl / 2), desk.rect[3] + 0.1 + tD / 2, 0, { role: 'desk chair' }));
      out.targets.push({ what: 'the front desk', p: [(desk.rect[0] + desk.rect[2]) / 2, desk.rect[1] - 0.45], r: 0.35 });
      yS = desk.rect[3] + 0.1 + tD + 0.9;
      fz = [Math.min(desk.rect[0], desk.rect[2]) - 0.9, 0, Math.max(desk.rect[0], desk.rect[2]) + 0.9, yS];
    };
    if (ct) frontDesk();
    // the back's aisle before the staff door and the restroom's
    const yE = D - 0.05 - (room.hasBack ? 1.0 : 0.5);
    let di = 0;
    const filer0 = varied(L, 'office', 'office', { kind: ['filer'], drawers: jp ? ['four', 'lateral3'] : ['lateral2', 'lateral3', 'four'] });
    const cc = storefront ? calm(L.roll('chair', null, { kind: ['side-chair'], height: ['low'], seat: ['padded-square'], cover: ['fabric', 'vinyl'], back: ['upholstered', 'solid'] })) : null, cD = cc ? depthOf(L, cc) : 0;
    const inn = [], iwalls = [], idoors = [], irooms = [];
    // islands down the room's depth: desks in facing pairs (back to back), a chair outside each; an
    // aisle 1.0 m (1.2 behind two chairs) between islands, 0.9 m off the walls for the filing
    const islands = (yEnd0, chief0, meet0) => {
      // (no chief's desk where it would leave no floor for the section's; a room too narrow for a pair:
      // one row of desks, their backs to the far wall)
      const chief = chief0 && yEnd0 - depthOf(L, chief0) - 1.1 - tD - yS >= 2 * dW ? chief0 : null;
      if (W < 2 * dD + 2 * (0.1 + tD) + 1.7) {
        const wx = sd > 0 ? W : 0, s2 = sd > 0 ? -1 : 1, n1 = Math.floor((yEnd0 - yS) / dW);
        let got = 0;
        for (let k = 0; k < n1; k++) {
          const y = yS + dW * (k + 0.5), d = tryPut(stocked(L, dk, ++di), wx + s2 * (0.05 + dD / 2), y, s2 < 0 ? -Math.PI / 2 : Math.PI / 2, { role: 'desk', group: 'island0' });
          if (d) { got++; seat(tryPut(tc, wx + s2 * (0.05 + dD + 0.1 + tD / 2), y, s2 < 0 ? Math.PI / 2 : -Math.PI / 2, { role: 'desk chair' })); }
        }
        return got;
      }
      const colW = 2 * dD + 2 * (0.1 + tD), px = colW + 1.2, nx = Math.max(1, Math.floor((W - 2 * 0.9 + 1.2) / px)), chD = chief ? depthOf(L, chief) : 0;
      const yEnd = yEnd0 - (chief ? chD + 0.1 + tD + 1.0 : 0), cxOf = (i) => (W - nx * px + 1.2) / 2 + px * i + colW / 2;
      // (an island clear of the front desk starts nearer the front, a way in left before it)
      const y0Of = (i) => (fz && (cxOf(i) + colW / 2 + 0.3 < fz[0] + 0.9 || cxOf(i) - colW / 2 - 0.3 > fz[2] - 0.9) ? Math.min(yS, Math.abs(cxOf(i) - door.x) < colW / 2 + door.w / 2 + 0.2 ? 2.2 : 1.5) : yS);
      // (a meeting table in part of one island's place, at its front or its back, when two rows of its desks are
      // left; else, with another island standing, in all of it)
      const mt = meet0 && meet0.at ? meet0 : null, nM = Math.ceil((2.0 + 0.9) / dW);
      let got = 0;
      for (let i = 0; i < nx; i++) {
        const cx = cxOf(i), yS = y0Of(i), n = Math.floor((yEnd - yS) / dW), part = n - nM >= 2, mi = mt && n > 0 && (part || (nx > 1 && yEnd0 - yS >= 2.6)) ? mt.i % nx : -1;
        if (n < 1) continue;
        if (i === mi && !part) { mt.put(cx, (yS + yEnd0) / 2, yEnd0 - yS >= 3.4); continue; }
        const k0 = i === mi && mt.at === 'front' ? nM : 0, k1 = i === mi && mt.at === 'back' ? n - nM : n;
        if (i === mi) mt.put(cx, k0 ? yS + 1.0 : yEnd0 - 1.0);
        for (let k = k0; k < k1; k++) {
          const y = yS + dW * (k + 0.5);
          for (const side of [-1, 1]) {
            // (the left desk's sitter on its left, facing right; the right's the other way)
            const d = tryPut(stocked(L, dk, ++di), cx + side * (dD / 2), y, side < 0 ? -Math.PI / 2 : Math.PI / 2, { role: 'desk', group: 'island' + i });
            if (d) { got++; seat(tryPut(tc, cx + side * (dD + 0.1 + tD / 2), y, side < 0 ? Math.PI / 2 : -Math.PI / 2, { role: 'desk chair' })); }
          }
        }
        // the section chief's desk at the island's head, across its end, facing down it
        if (chief) {
          const yc = yS + dW * k1 + 1.0 + chD / 2, c = tryPut(stocked(L, chief, ++di), cx, yc, Math.PI, { role: "chief's desk" });
          if (c) seat(tryPut(tc, cx, c.rect[3] + 0.1 + tD / 2, 0, { role: 'desk chair' }));
        }
      }
      return got;
    };
    if (!storefront) {
      const chief = jp ? L.roll('office', 'office', { kind: ['desk'], desk: ['steel'], pedestals: ['two'], gear: ['papers', 'monitor'] }, { w: 1.6, d: 0.8 }) : null;
      // (about six in ten keep a table to meet at, near the door for visitors or at the back)
      const hm = hash(room.seed | 0, 0x3ee7), mTs = same(L, 'table', 'dining', { shape: ['rectangle'] }, { W: 1.8, D: 0.9 }), mC = calm(L.roll('chair', null, { kind: ['side-chair'], height: ['low'], seat: ['padded-square'], cover: ['fabric', 'vinyl'], back: ['upholstered', 'solid'] })), mD = depthOf(L, mC);
      const meet = {
        at: ['front', 'back', null, 'back', null][(hm >>> 8) % 5], i: (hm >> 4) & 3,
        put(x, y, long) {
          const mT = Object.assign(mTs(), long ? { W: 2.4 } : {}), m = dressed(tryPut(mT, x, y, Math.PI / 2, { role: 'meeting table', group: 'meet' }), Math.PI / 2);
          if (m) for (const s2 of [-1, 1]) for (const q of long ? [-0.75, 0, 0.75] : [-0.45, 0.45]) seat(tryPut(mC, x + s2 * (depthOf(L, mT) / 2 + mD / 2 + 0.02), y + q, -s2 * Math.PI / 2, { role: 'meeting chair', group: 'meet' }));
        },
      };
      // (no desk fits past the front desk: the office does without a front desk)
      if (!islands(yE, chief, meet) && fz) { L.pieces.length = 0; out.targets.length = 0; fz = null; yS = 1.6; islands(yE, chief, meet); }
    }
    else {
      // ---- a storefront office (a realtor, a tax preparer), laid out by priority (INTERIORS_GUIDE.md
      // 1.7i, I.TIERS): an agent's desk with its client chair is what it cannot do without; then the
      // front desk, more desks and somewhere to wait; then, in a room with the space, a private
      // office, a closing room (where the papers are signed) and a second office. The wish list is
      // rolled, then tried: when the desks left on the open floor are too few for it, the waiting
      // area is cut down (a sofa set, a sofa and table, a loveseat, chairs), then the last room dropped.
      const T = WALL_T, h = hash(room.seed | 0, 0x0ff1ce), tax = kind === 'tax';
      const xr = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
      const desk = (x, y, a, o) => tryPut(stocked(L, dk, ++di), x, y, a, Object.assign({ role: 'desk' }, o || {}));
      const meetT = same(L, 'table', 'dining', { shape: ['rectangle'] }, { W: 2.1, D: 0.9 });
      const screen0 = same(L, 'partition', 'office', null, { w: Math.max(0.9, dD + 0.45), h: 1.2 });
      const rowD = cD + 0.05 + dD + 0.05 + tD;
      // a table with three chairs a long side, at (x, y); along: its length down the room
      const meeting = (x, y, along, group) => {
        const tb = meetT(), tw = depthOf(L, tb), t = dressed(tryPut(tb, x, y, along ? Math.PI / 2 : 0, { role: 'meeting table', group }), along ? Math.PI / 2 : 0), got = t ? [t] : [];
        if (t) for (const s2 of [-1, 1]) for (const q of [-0.7, 0, 0.7]) {
          const o = s2 * (tw / 2 + cD / 2 + 0.02), c = tryPut(cc, x + (along ? o : q), y + (along ? q : o), along ? -s2 * Math.PI / 2 : s2 > 0 ? 0 : Math.PI, { role: 'client chair', group });
          if (c) got.push(seat(c));
        }
        return got;
      };
      // ---- the rooms across the back: where a list of them stands (null: no width for it)
      const roomsAt = (list) => {
        const rD = 3.2, uL = 1.7, uR = W - (room.hasBack ? 1.6 : 0.3), A = uR - uL, y0 = D - rD, w = list.map((k) => (k === 'closing' ? 3.5 : 3.05));
        const used = w.reduce((a, b) => a + b, 0) + (list.length - 1) * T;
        if (used > A + 1e-6) return null;
        // (the closing room takes up to 1.4 m more; the rest of the run stays open floor)
        const ci = list.indexOf('closing'), slack = ci >= 0 ? Math.min(A - used, 1.4) : 0;
        if (ci >= 0) w[ci] += slack;
        const total = used + slack, u0 = (h >> 5) & 1 ? uL : uR - total, yk = y0 - T - 0.9;
        const zs = [[...xr(u0 - T, u0 + total + T)], [...xr(0, uL)], [...xr(uR, W)]].map(([a, b]) => [a, yk, b, D]);
        return { list, w, u0, total, y0, yk, zs, area: total * rD };
      };
      const buildRooms = (P) => {
        const { list, w, u0, total, y0 } = P, wall = (a, b, y1, y2) => { const q = xr(a, b); iwalls.push({ x0: q[0], y0: y1, x1: q[1], y1: y2 }); };
        wall(u0 - T, u0 + total + T, y0 - T, y0);
        wall(u0 - T, u0, y0, D);
        wall(u0 + total, u0 + total + T, y0, D);
        let u = u0, no = 0;
        list.forEach((k, i) => {
          if (i) wall(u - T, u, y0, D);
          const id = k === 'closing' ? 'closing' : 'office' + ++no, Z = [xr(u, u + w[i])[0], y0, xr(u, u + w[i])[1], D], n0 = L.pieces.length;
          // (the door 0.75 m in from the room's corner, clear of the corner for its sign)
          const dU = u + 1.2;
          idoors.push({ wall: 'inner', wi: 0, kind: 'office', x: +X(dU).toFixed(3), w: 0.9, swing: 1 });
          irooms.push({ id, kind: 'office', rect: Z });
          out.targets.push({ what: k === 'closing' ? 'the closing room' : 'the private office', p: [X(dU), y0 + 0.6], r: 0.3 });
          // (the closing room's table toward the back, its chairs clear of the door's swing)
          if (k === 'closing') meeting((Z[0] + Z[2]) / 2, D - 0.3 - (L.fp(meetT()).mx[0] - L.fp(meetT()).mn[0]) / 2, true, id);
          else {
            // (the desk at the room's far end facing its door, the agent behind it, two client chairs
            // before it; a filing cabinet in the corner past the door when the way round the desk is kept)
            const xd = X(u + w[i] - 0.2 - dW / 2), d = desk(xd, D - 0.2 - tD - 0.05 - dD / 2, Math.PI);
            if (d) {
              seat(tryPut(tc, xd, d.rect[3] + 0.05 + tD / 2, 0, { role: 'desk chair' }));
              for (const dx of [-0.31, 0.31]) seat(tryPut(cc, xd + dx, d.rect[1] - 0.05 - cD / 2, Math.PI, { role: 'client chair' }));
            }
            const fl = filer0(), ff = L.fp(fl), fd = ff.mx[1] - ff.mn[1];
            if (w[i] - 0.2 - dW - 0.05 - fd >= 0.7) tryPut(fl, X(u + 0.05 + fd / 2), D - 0.1 - (ff.mx[0] - ff.mn[0]) / 2, sd * Math.PI / 2, { role: 'filing cabinet' });
          }
          for (const p of L.pieces.slice(n0)) { p.inRoom = id; inn.push(p); }
          u += w[i] + T;
        });
      };
      // ---- the waiting area at the window, beside the door: 3 a sofa, a coffee table and an armchair;
      // 2 the sofa and its table; 1 a loveseat and its table; 0 a few chairs,
      // backs to the glass (with no stretch of it free, the fill's, along a wall)
      const so = same(L, 'lounge', 'lobby', { kind: ['sofa'] }), lv = same(L, 'lounge', 'lounge', { kind: ['loveseat'], cover: ['fabric', 'leather'] }), club = same(L, 'lounge', 'lobby', { kind: ['club'] }), cof = same(L, 'table', null, { shape: ['rectangle'], height: ['coffee'] });
      const waitAt = (lvl) => {
        // (the glass on the door's side first, out of the way; else between the door and the front desk)
        const slots = (need) => { const fU = fz ? Math.min(...[fz[0], fz[2]].map((x) => X(x))) : W, dU = sd > 0 ? door.x : W - door.x; return [[0.1, dU - door.w / 2 - 0.35], [dU + door.w / 2 + 0.35, fU]].find(([a, b]) => b - a >= need); };
        if (lvl < 1) {
          const cW = widthOf(L, cc) + 0.08, s = slots(2 * cW) || slots(cW);
          if (!s) return null;
          const n = Math.min(3, Math.floor((s[1] - s[0]) / cW));
          return {
            z: [xr(s[0] - 0.1, s[0] + n * cW + 0.1)].map(([a, b]) => [a, 0, b, 0.05 + cD + 0.7])[0],
            put() { for (let i = 0; i < n; i++) seat(tryPut(cc, X(s[0] + cW * (i + 0.5)), 0.05 + L.fp(cc).mx[1], Math.PI, { role: 'chair', group: 'waiting', atWindow: true })); },
          };
        }
        const S = lvl >= 2 ? so() : lv(), C = cof(), A = club(), sL = widthOf(L, S), sF = depthOf(L, S), cW = widthOf(L, C), cF = depthOf(L, C), aW = widthOf(L, A), aF = depthOf(L, A);
        const need = sL + (lvl >= 3 ? 0.1 + aF : 0), slot = slots(need);
        if (!slot) return null;
        const u0 = slot[0], yT = 0.05 + sF + 0.55 + cF / 2, uS = u0 + sL / 2;
        const deep = Math.max(yT + cF / 2, lvl >= 3 ? yT + aW / 2 : 0);
        return {
          z: [...xr(u0 - 0.1, u0 + need + 0.1)].reduce((q, x, i) => (i ? [q[0], 0, x, deep + 0.6] : [x]), []),
          put() {
            tryPut(S, X(uS), 0.05 + sF / 2, Math.PI, { role: 'sofa', group: 'waiting', atWindow: true });
            tryPut(C, X(uS), yT, 0, { role: 'coffee table', group: 'waiting' });
            const ac = lvl >= 3 ? tryPut(A, X(u0 + sL + 0.1 + aF / 2), yT, -sd * Math.PI / 2, { role: 'armchair', group: 'waiting', atWindow: true }) : null;
            // (a deep seat, its front toward the table: reached from its corner)
            if (ac) out.targets.push({ what: 'the armchair', p: [ac.x, ac.y], r: 1.0 });
            out.targets.push({ what: 'the sofa', p: [X(u0 + 0.1), 0.05 + sF + 0.3], r: 0.6 });
          },
        };
      };
      // ---- the open floor's desks, in one of four arrangements, round the zones kept; how many stood
      // (rows facing the door; stations, rows with a half wall or glass screen at each desk's end;
      // walls, the agents' backs to the side walls; a bullpen, desks back to back in islands and a
      // table to meet the clients at)
      const floorOf4 = (lay, zones, yO, closing) => {
        const hit = (x0, y0, x1, y1) => zones.some((z) => x1 > z[0] && x0 < z[2] && y1 > z[1] && y0 < z[3]);
        const pair = (n) => (n === 2 ? [-0.31, 0.31] : [0]), nc = dW >= 1.4 ? 2 : 1;
        let got = 0;
        if (lay === 'bullpen') {
          const own = closing ? 0 : 2.9;
          if (W < 6 || yO - own - yS < dW || zones.some((z) => z !== fz && z[1] < 1 && z[3] > yS)) return 0;
          got = islands(yO - own, null);
          if (own && !meeting(W / 2, yO - 1.4, false, 'meet').length) return 0;
          return got;
        }
        if (lay === 'walls') {
          const rowW = 0.2 + tD + 0.05 + dD + 0.05 + cD, both = W >= 2 * rowW + 1.4, py = dW + 0.7;
          if (W < rowW + 1.2) return 0;
          for (const side of both ? [1, -1] : [sd]) {
            const xw = side > 0 ? 0 : W, box = (y) => [Math.min(xw, xw + side * rowW), y, Math.max(xw, xw + side * rowW), y + dW];
            for (let y0 = 1.6; y0 + dW <= yO + 0.01;) {
              if (hit(...box(y0))) { y0 += 0.1; continue; }
              const y = y0 + dW / 2, d = desk(xw + side * (0.2 + tD + 0.05 + dD / 2), y, -side * Math.PI / 2);
              if (!d) { y0 += 0.1; continue; }
              got++;
              seat(tryPut(tc, xw + side * (0.2 + tD / 2), y, side * Math.PI / 2, { role: 'desk chair' }));
              for (const q of pair(nc)) seat(tryPut(cc, xw + side * (rowW - cD / 2), y + q, -side * Math.PI / 2, { role: 'client chair' }));
              y0 += py;
            }
          }
          // (a table to meet at down the middle, when there is no closing room)
          if (got && !closing && both && W - 2 * rowW >= 4.0) {
            const n = Math.min(2, Math.floor((yO - yS) / 3.4));
            for (let j = 0; j < n; j++) meeting(W / 2, yO - 1.3 - j * 3.4, true, 'meet' + j);
          }
          return got;
        }
        const scr = lay === 'stations' ? screen0() : null, px = dW + (scr ? 1.5 : 1.0), nx = Math.max(1, Math.floor((W - 1.0 + px - dW) / px));
        const xs = [...Array(nx).keys()].map((i) => (W - nx * px + px - dW) / 2 + px * i + dW / 2);
        const free = (x, y) => !hit(x - dW / 2 - 0.1, y, x + dW / 2 + 0.1, y + rowD);
        // (the first row where the most desks stand; what depth is left opens the aisles, to 1.4 m)
        let best = null;
        for (let yR = 1.9; yR + rowD <= yO + 0.95; yR += 0.1) {
          const ny = Math.floor((yE + 0.02 - yR + 0.9) / (rowD + 0.9));
          if (ny < 1) break;
          const py = rowD + 0.9 + Math.min(0.5, (yE - yR + 0.9) / ny - rowD - 0.9);
          let c = 0;
          for (let j = 0; j < ny; j++) for (const x of xs) if (free(x, yR + py * j)) c++;
          if (!best || c > best.c) best = { c, yR, py, ny };
        }
        if (!best) return 0;
        for (let j = 0; j < best.ny; j++) xs.forEach((x, i) => {
          const y0 = best.yR + best.py * j;
          if (!free(x, y0)) return;
          const d = desk(x, y0 + cD + 0.05 + dD / 2, Math.PI);
          if (!d) return;
          got++;
          seat(tryPut(tc, x, d.rect[3] + 0.05 + tD / 2, 0, { role: 'desk chair' }));
          for (const q of pair(nc)) seat(tryPut(cc, x + q, d.rect[1] - 0.05 - cD / 2, Math.PI, { role: 'client chair' }));
          // (the screen between this station and the next one along)
          if (scr && i < nx - 1) tryPut(scr, x + dW / 2 + 0.1, (d.rect[1] + d.rect[3]) / 2 + 0.1, Math.PI / 2, { role: 'divider' });
        });
        return got;
      };
      // ---- the wish list, in its order of priority, and what is dropped from its end
      const wish = [], odds = (n) => hash(room.seed | 0, 0x3a11 + n) % 100;
      if (odds(1) < (tax ? 55 : 80)) wish.push('office');
      if (odds(2) < (tax ? 20 : 65)) wish.push('closing');
      if (wish.includes('office') && odds(3) < (tax ? 20 : 45)) wish.push('office');
      // (some would sooner have the closing room than the office, where only one fits)
      if (wish[1] === 'closing' && odds(5) < 40) [wish[0], wish[1]] = [wish[1], wish[0]];
      let lvl = odds(4) < (tax ? 45 : 80) ? 3 : 0;
      // (planned again after a room came out with a fault or without its musts: one thing fewer)
      for (let i = 0; i < (room._drop || 0); i++) if (wish.length) wish.pop(); else if (lvl) lvl--;
      const LAYS = ['rows', 'walls', 'stations', 'bullpen'], lay = LAYS[hash(room.seed | 0, 0x71) % 4];
      const mark = () => [L.pieces.length, out.targets.length], undo = ([a, b]) => { L.pieces.length = a; out.targets.length = b; };
      const attempt = (rooms, wt) => {
        const at = rooms.length ? roomsAt(rooms) : null, wa = waitAt(wt);
        if ((rooms.length && !at) || (wt && !wa)) return null;
        // (the open floor keeps well over half of the room)
        if (at && at.area > 0.35 * W * D) return null;
        const zones = [...(fz ? [fz] : []), ...(at ? at.zs : []), ...(wa ? [wa.z] : [])], yO = at ? Math.min(yE, at.yk) : yE, closing = rooms.includes('closing');
        const run = (k) => { const m = mark(), n = floorOf4(k, zones, yO, closing); undo(m); return n; };
        // (the rolled arrangement, unless plain rows would seat far more agents)
        const nl = run(lay), nr = lay === 'rows' ? nl : run('rows'), pick = nl >= 1 && nl >= 0.6 * nr ? lay : 'rows', n = pick === lay ? nl : nr;
        return { at, wa, n, go() { floorOf4(pick, zones, yO, closing); if (at) buildRooms(at); if (wa) wa.put(); } };
      };
      const choose = () => {
        for (let k = wish.length; k >= 0; k--) for (let w = lvl; w >= 0; w--) {
          const a = attempt(wish.slice(0, k), w);
          // (a room earns its place: two desks on the floor for one, another for each one more)
          if (a && a.n >= (k ? k + 1 : 1)) return a;
        }
        return null;
      };
      let plan = choose();
      // (too small for a front desk and an agent both: the agent's desk is the front desk)
      if (!plan && fz) { L.pieces.length = 0; out.targets.length = 0; fz = null; yS = 1.6; plan = choose(); }
      if (plan) plan.go();
    }
    // the walls: filing cabinets (a Japanese office's steel storage), a kitchenette with its coffee in
    // an open office, a bench by the door; then the notice board, framed prints, a clock
    const filer = (len) => (len - 0.03 >= 0.8 ? filer0() : null);
    // a realtor's walls and window (family `realty`): a map of the district with a pin at each listing,
    // pictures of homes (one frame a place, a different house in each), the listings in the window
    const art = [];
    let win = null;
    if (kind === 'realtor') {
      const h0 = hash(room.seed | 0, 0x4ea1), st = isJP(room) ? 'realtorjp' : 'realtor';
      art.push({ spec: L.roll('realty', st, { kind: ['areamap'] }, { w: W < 5 ? 1.1 : 1.2 + (h0 % 7) * 0.1 }), role: 'listings map' });
      const pic = L.roll('realty', st, { kind: ['homepic'] }), np = Math.min(4, 2 + (W * D > 60 ? 1 : 0) + ((h0 >> 4) & 1));
      for (let i = 0; i < np; i++) art.push({ spec: Object.assign({}, pic, { colors: Object.assign({}, pic.colors, { stock: (h0 % 1000003) * 6 + i }) }), role: 'home picture' });
      const jpc = st === 'realtorjp', pz = jpc ? 0.27 : 0.4, gap = jpc ? 0.03 : 0.07, rows = jpc ? 4 : 2 + ((h0 >> 7) & 1);
      let card = null, ni = 0;
      win = (w, h) => {
        const n = Math.min(rows, Math.floor((h + gap) / pz));
        if (n < 1) return null;
        card = card || L.roll('realty', st, { kind: ['listings'] }, { h: +(n * pz - gap + 0.002).toFixed(3) });
        return stocked(L, Object.assign({}, card, { w: +w.toFixed(3) }), ++ni);
      };
    }
    out.fill = {
      art, window: win,
      reach: 0.3, minRun: 0.3, minLeft: 0.28, slide: true,
      floor: [
        { make: filer, role: 'filing cabinet', repeat: true, max: storefront ? 4 : 8 },
        ...(!storefront ? [{ make: one(L, 'office', 'office', { kind: ['kitchenette'] }, { w: 1.8 }), role: 'kitchenette', max: 1 }] : []),
        { make: cc ? () => cc : same(L, 'chair', null, { kind: ['side-chair'], height: ['low'], seat: ['padded-square'], back: ['upholstered'] }), role: 'chair', seat: true, max: storefront ? (L.pieces.some((p) => p.group === 'waiting') ? 0 : 3) : 1, near: 'door' },
        // (a few of the office's own, rolled once a place: a realtor's brochure stand, the coffee)
        ...(storefront && F.rng(((room.seed | 0) + 73) >>> 0)() < (kind === 'realtor' ? 0.6 : 0.2) ? [{ make: varied(L, 'fixture', 'lobby', { kind: ['brochure'] }), role: 'brochures', max: 1, near: 'door' }] : []),
        ...(storefront && F.rng(((room.seed | 0) + 79) >>> 0)() < 0.45 ? [{ make: same(L, 'office', 'office', { kind: ['coffee'] }), role: 'coffee', max: 1 }] : []),
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2, near: 'door|counter' },
      ],
      decor: { fix: { kind: ['frame', 'clock'] } },
    };
    if (irooms.length) out.inset = { walls: iwalls, doors: idoors, rooms: irooms, pieces: inn };
    out.floor = L.roll('floor', 'store', { pattern: jp ? ['carpet-tile'] : storefront ? ['carpet-tile', 'carpet', 'wood-strip'] : ['carpet-tile', 'polished-concrete', 'carpet'], level: ['flush'] });
    // (a storefront office's middle: a rug down a wood floor; its planters, fillOpen)
    if (storefront && W >= 6 && out.floor.pattern === 'wood-strip' && !L.pieces.some((p) => /meeting/.test(p.role || ''))) {
      const rg = L.roll('homegoods', 'home', { kind: ['rug'] }, { w: 2.7, d: 1.6 }), p = L.put(rg, W / 2, (yS + D - 1.2) / 2, Math.PI / 2, 0, { role: 'rug' });
      if (L.pieces.some((q) => q !== p && !q.on && !q.flat && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0.05 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.05)) L.pieces.splice(L.pieces.indexOf(p), 1);
    }
    out.wall = (jp ? [0xf4f4f0, 0xeeeeea, 0xe8ecee] : [0xf2f0ec, 0xe8e4dc, 0xe4e8ea])[Math.floor(R() * 3)];
    out.doors = [{ x: X(0.65), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: X(W - 0.6), side: sd > 0 ? 'right' : 'left' };
    return out;
  };

  RECIPES.salon = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [] }, kind = I.venueOf(room) || 'hair';
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u);
    const swD = sideWall(W, sd < 0), swF = sideWall(W, sd > 0); // (the door's side wall, the far one)
    const clash = (p) => L.pieces.some((q) => q !== p && !q.on && !q.flat && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0.01 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.01);
    const tryPut = (spec, x, y, a, opts) => { const p = L.put(spec, x, y, a, 0, opts); if (clash(p)) { L.pieces.pop(); return null; } return p; };
    const at = (sw, c) => sw.wx + sw.inX * c; // (x, c from the wall)
    const sStyle = kind === 'barber' ? 'barber' : 'salon';
    // the front desk: across the room on the far side, the customers before it, its screen on it
    // (a barbershop's: none, the register on the first station)
    let yS = 1.8, deskP = null, cl = 0;
    if (kind !== 'barber' && W >= 4.2) {
      const ct = L.roll('counter', 'store', { shape: ['straight'], base: ['toe-kick'], front: ['plain', 'panelled'], leftEnd: ['finished'], rightEnd: ['finished'], back: ['drawers', 'cupboards'] }, { length: W >= 6 ? 1.6 : 1.2 }), cf = L.fp(ct);
      cl = cf.mx[0] - cf.mn[0];
      const desk = (deskP = L.put(ct, X(W - 0.4 - cl / 2), 1.3 - cf.mn[1], 0, 0, { role: 'front desk' }));
      const e = L.roll('equipment', 'cafe', { kind: ['register'] });
      L.put(e, X(W - 0.4 - cl / 2), (desk.rect[1] + desk.rect[3]) / 2, Math.PI, ct.topH, { role: 'register', on: desk });
      out.staff = [[Math.min(desk.rect[0], desk.rect[2]), desk.rect[3], Math.max(desk.rect[0], desk.rect[2]), desk.rect[3] + 0.8]];
      out.targets.push({ what: 'the front desk', p: [(desk.rect[0] + desk.rect[2]) / 2, desk.rect[1] - 0.45], r: 0.35 });
      yS = desk.rect[3] + 0.9;
    }
    // a partition (some hair salons): reception kept from the styling floor, from the door's side wall
    // to 1.1 m short of the desk's inner end, 0.3 m behind the desk; the waiting chairs against its
    // front, facing the window (rolled once, on the room's own seed)
    let yPe = 0;
    if (kind === 'hair' && deskP && D >= 7 && F.rng((((room.seed | 0) * 53) ^ 0x2c1b3c6d) >>> 0)() < (isJP(room) ? 0.3 : 0.5)) {
      const Lp = W - 0.4 - cl - 1.1 - 0.05;
      if (Lp >= 1.5) {
        const k0 = L.roll('partition', 'salon'), maxW = { halfwall: 3.0, glasswall: 2.4, slats: 2.4, planter: 2.0 }[k0.kind] || 1.8;
        const n = Math.ceil(Lp / maxW), pw = (Lp - (n - 1) * 0.004) / n;
        const ps = L.roll('partition', 'salon', { kind: [k0.kind] }, { w: pw, h: Math.min(k0.h, room.H - 0.3) }), pf = L.fp(ps), pd = pf.mx[1] - pf.mn[1];
        const yPc = deskP.rect[3] + 0.3 + pd / 2;
        const got = [];
        for (let i = 0; i < n; i++) { const p = tryPut(ps, X(0.05 + pw / 2 + i * (pw + 0.004)), yPc, 0, { role: 'partition', group: 'partition' }); if (p) got.push(p); }
        if (got.length === n) {
          yPe = yPc + pd / 2;
          const wc = L.roll('chair', null, { kind: ['side-chair'], height: ['low'], seat: ['padded-square'], back: ['upholstered'] }), wf = L.fp(wc), wW = wf.mx[0] - wf.mn[0];
          let k = 0;
          for (let u = 0.35 + wW / 2; u + wW / 2 < Lp - 0.25 && k < 4; u += wW + 0.12) {
            if (Math.abs(X(u) - door.x) < door.w / 2 + 0.3 + wW / 2) continue;
            const c = tryPut(wc, X(u), yPc - pd / 2 - 0.03 - wf.mx[1], 0, { role: 'chair', group: 'wait' });
            if (c) { out.targets.push(...seatTargets(c, 'a chair')); k++; }
          }
          out.targets.push({ what: 'the way past the partition', p: [X(Lp + 0.05 + 0.55), yPc], r: 0.3 });
        } else for (const p of got) L.pieces.splice(L.pieces.indexOf(p), 1);
      }
    }
    const station = L.roll('salon', sStyle, { kind: ['station'] }), stD = depthOf(L, station);
    const chair = L.roll('salon', sStyle, { kind: [kind === 'barber' ? 'barber' : 'styling'] }), chD = depthOf(L, chair);
    const reach = 0.03 + stD + 0.3 + chD; // (a station row's depth off its wall)
    // the back wall's row (shampoo units; a narrow nail salon's pedicure thrones) between the side
    // walls' rows, an aisle off them, clear of the staff door and the restroom's (near the walls)
    const sideOff = kind === 'nails' ? 1.35 : reach + 0.45;
    const uA = Math.max(1.35, sideOff), uB = W - Math.max(room.hasBack ? 1.35 : 0.3, sideOff);
    let yBack = D - 0.05 - (room.hasBack ? 0.9 : 0);
    const backRow = (mk, pitch, max, role, stool) => {
      const n = Math.min(max, Math.floor((uB - uA) / pitch));
      if (n < 1) return 0;
      let got = 0;
      for (let i = 0; i < n; i++) {
        const sp = mk(), f = L.fp(sp), u = uA + (uB - uA - n * pitch) / 2 + pitch * (i + 0.5);
        const p = tryPut(sp, X(u), D - 0.05 - f.mx[1], 0, { role });
        if (!p) continue;
        got++;
        yBack = Math.min(yBack, p.rect[1]);
        if (stool) out.targets.push({ what: 'the ' + role, p: before(p, 0.8), r: 0.45 }); else out.targets.push(...seatTargets(p, 'a chair'));
        if (stool) tryPut(stool, X(u), p.rect[1] - 0.32, 0, { role: 'tech stool' });
      }
      return got;
    };
    const techStool = () => L.roll('chair', null, { kind: ['stool'], height: ['low'], legs: ['pedestal'], frame: ['chrome'], seat: ['padded-round'], cover: ['vinyl'], back: ['none'], footrest: ['none'] });
    const narrowNails = kind === 'nails' && W < 5.6 && D >= 6.2; // (a shorter one: manicure tables down its wall, no thrones)
    if (kind === 'hair' || (kind === 'barber' && W >= 4.6)) {
      const sh = L.roll('salon', 'salon', { kind: ['shampoo'] });
      backRow(() => sh, 0.9, kind === 'barber' ? 1 : W >= 7 ? 4 : 3, 'shampoo unit');
    } else if (narrowNails) {
      const pd = L.roll('salon', 'nails', { kind: ['pedicure'] });
      backRow(() => pd, 1.15, 4, 'pedicure chair', techStool());
    }
    // the rows down a wall from y0 to y1 at `pitch`: each a piece backed to the wall (or standing
    // `off` from it) and what goes before it
    // (the side rows run past the back row, to an aisle before the back wall's doors)
    const y1 = narrowNails ? yBack - 0.3 : D - 0.05 - (room.hasBack ? 1.0 : 0.3);
    const rowDown = (sw, y0, pitch, put) => { const n = Math.floor((y1 - y0) / pitch); let got = 0; for (let i = 0; i < n; i++) got += put(sw, y0 + pitch * (i + 0.5)) ? 1 : 0; return got; };
    const putStation = (sw, y) => {
      const st = tryPut(station, sw.at(L.fp(station).mx[1], 0.03), y, sw.a, { role: 'station' });
      if (!st) return false;
      const c = tryPut(chair, at(sw, 0.03 + stD + 0.3 + chD / 2), y, -sw.a, { role: kind === 'barber' ? 'barber chair' : 'styling chair' });
      if (!c) { L.pieces.pop(); return false; }
      out.targets.push(...seatTargets(c, 'a chair'));
      return true;
    };
    if (kind === 'hair') {
      rowDown(swF, yS, 1.6, putStation);
      if (W >= 2 * reach + 1.2) rowDown(swD, Math.max(1.9, yPe + 0.1), 1.6, putStation);
      // (a wide salon: back-to-back stations down the middle, their chairs facing out)
      if (W >= 2 * reach + 2 * 0.9 + 2 * (stD / 2 + 0.3 + chD) + 0.05) {
        const mx = W / 2;
        for (const side of [-1, 1]) {
          const sw = { wx: mx, inX: side, a: Math.atan2(side, 0), at: (back, gap = 0) => mx + side * (gap + back) };
          rowDown(sw, Math.max(yS + 0.4, yPe + 0.9), 1.6, (w, y) => (y < yBack - 1.6 ? putStation(w, y) : false));
        }
      }
    } else if (kind === 'barber') {
      const n = rowDown(swF, yS - 0.6, 1.7, putStation);
      // the register on the first station's counter
      const st = L.pieces.find((p) => p.role === 'station');
      if (st) L.put(L.roll('equipment', 'cafe', { kind: ['register'] }), (st.rect[0] + st.rect[2]) / 2, (st.rect[1] + st.rect[3]) / 2, -swF.a + Math.PI, st.spec.sh || 0.82, { role: 'register', on: st });
      // the waiting chairs down the other wall, facing the chairs; a second row of chairs in a wide shop
      const wc = L.roll('chair', 'fastfood', { kind: ['side-chair'], height: ['low'] }), wf = L.fp(wc);
      let k = 0;
      for (let y = yS - 0.3; y + 0.3 < Math.min(y1, yS - 0.3 + 0.62 * Math.max(3, n + 1)) && k < 8; y += 0.62) {
        const p = tryPut(wc, swD.at(wf.mx[1], 0.05), y, swD.a, { role: 'chair', group: 'wait' });
        if (p) { out.targets.push(...seatTargets(p, 'a chair')); k++; }
      }
      if (W >= 2 * reach + 1.4 + 0.6) rowDown(swD, yS - 0.3 + 0.62 * Math.max(3, n + 1) + 0.3, 1.7, putStation);
      // (a wide shop, as a wide salon: back-to-back stations down the middle, their chairs facing out,
      // so the floor between the rows is used: INTERIORS_GUIDE.md 1.7c)
      if (W >= 2 * reach + 2 * 0.9 + 2 * (stD / 2 + 0.3 + chD) + 0.05) {
        const mx = W / 2;
        for (const side of [-1, 1]) {
          const sw = { wx: mx, inX: side, a: Math.atan2(side, 0), at: (back, gap = 0) => mx + side * (gap + back) };
          rowDown(sw, yS + 0.4, 1.7, (w, y) => (y < yBack - 1.6 ? putStation(w, y) : false));
        }
      }
    } else {
      // manicure tables on the far wall: the tech's stool between it and the wall, the client's
      // chair before it
      const mt = L.roll('salon', 'nails', { kind: ['manicure'] }), mf = L.fp(mt), mW = mf.mx[0] - mf.mn[0], mD = mf.mx[1] - mf.mn[1];
      const cc = L.roll('chair', null, { kind: ['side-chair'], height: ['low'], frame: ['chrome', 'black-steel'], seat: ['padded-square'], cover: ['vinyl'], back: ['upholstered'] }), cD = depthOf(L, cc), ts = techStool();
      const putMani = (sw, y) => {
        const t = tryPut(mt, at(sw, 0.05 + 0.72 + mD / 2), y, sw.a, { role: 'manicure table' });
        if (!t) return false;
        const st = tryPut(ts, at(sw, 0.05 + 0.3), y, sw.a, { role: 'tech stool' });
        const c = tryPut(cc, at(sw, 0.05 + 0.72 + mD + 0.08 + cD / 2), y, -sw.a, { role: 'chair' });
        if (!c) { L.pieces.pop(); if (st) L.pieces.pop(); return false; }
        out.targets.push(...seatTargets(c, 'a chair'));
        return true;
      };
      rowDown(swF, yS, mW + 0.55, putMani);
      // (a wide, shallow salon has no wall long enough past the front desk: a row across the back,
      // the clients facing it from the front)
      if (!L.pieces.some((p) => p.role === 'manicure table') && W >= 5.6) for (let u = 3.6 + mW / 2; u + mW / 2 <= W - 0.9; u += mW + 0.7) {
        const yT = y1 - 0.72 - mD / 2, t = tryPut(mt, X(u), yT, 0, { role: 'manicure table' });
        if (!t) continue;
        const c = tryPut(cc, X(u), yT - mD / 2 - 0.08 - cD / 2, Math.PI, { role: 'chair' });
        if (!c) { L.pieces.pop(); continue; }
        tryPut(ts, X(u), y1 - 0.3, 0, { role: 'tech stool' });
        out.targets.push(...seatTargets(c, 'a chair'));
      }
      // pedicure thrones down the door's wall, past the waiting seats, the tech's stool before each
      if (!narrowNails && W >= 5.6) {
        const pd = L.roll('salon', 'nails', { kind: ['pedicure'] }), pf = L.fp(pd), pW = pf.mx[0] - pf.mn[0], pD = pf.mx[1] - pf.mn[1];
        rowDown(swD, Math.max(yS, 2.6), pW + 0.25, (sw, y) => {
          const p = tryPut(pd, sw.at(pf.mx[1], 0.05), y, sw.a, { role: 'pedicure chair' });
          if (!p) return false;
          // (its seat is up on the base behind the basin: reached from the floor before the tech's stool)
          out.targets.push({ what: 'the pedicure chair', p: before(p, 0.8), r: 0.45 });
          tryPut(ts, at(sw, 0.05 + pD + 0.3), y, sw.a, { role: 'tech stool' });
          return true;
        });
      }
    }
    // the customers' walls: retail shelves of product (a nail salon's polish racks), a bench by the
    // door, a plant; then framed prints, mirrors and a clock
    out.fill = {
      reach: 0.3, minRun: 0.3, minLeft: 0.28, slide: true,
      floor: [
        // (a salon's color bar, the mixing sink and the tubes, and its hood dryers on the walls first)
        ...(kind === 'hair' ? [{ make: one(L, 'salon', 'salon', { kind: ['colorbar'] }), role: 'color bar', max: 1, near: 'back' }, { make: one(L, 'salon', 'salon', { kind: ['hooddryer'] }), role: 'hood dryer', seat: true, max: 2, near: 'back' }] : []),
        { make: shelfRun(L, 'drugstore', { module: ['90'], goods: kind === 'nails' ? ['sundries'] : ['packaged', 'sundries'], frame: ['white', 'black', 'wood'], strip: ['none'], topper: ['none'] }), role: kind === 'nails' ? 'polish rack' : 'retail shelves', repeat: true, max: kind === 'barber' ? 1 : 3 },
        { make: bench(L, null, { kind: ['bench'], back: ['slat', 'none'], cover: ['fabric'] }), role: 'bench', seat: true, max: 1, near: 'door' },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 2, near: 'door|counter' },
      ],
      decor: { fix: { kind: ['frame', 'clock'] } },
    };
    out.floor = L.roll('floor', 'store', { pattern: kind === 'barber' ? ['checker', 'wood-strip', 'sealed-concrete'] : kind === 'nails' ? ['tile', 'sheet-vinyl', 'polished-concrete'] : ['polished-concrete', 'wood-strip', 'tile', 'sheet-vinyl'], level: ['flush'] });
    if (kind === 'barber' && out.floor.pattern === 'checker') out.floor.colorway = 'a'; // (black and white, the old barbershop's)
    out.wall = (kind === 'barber' ? [0xe8e4dc, 0x2e3436, 0x4a3a30, 0xd8d0c0] : kind === 'nails' ? [0xf8eef0, 0xf2f0ec, 0xe8eef4, 0xf6ece0] : [0xf2f0ec, 0xe4e0d8, 0x2a2c2e, 0xe8e0e4])[Math.floor(R() * 4)];
    out.doors = [{ x: X(0.65), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: X(W - 0.6), side: sd > 0 ? 'right' : 'left' };
    return out;
  };

  // a small family shop of a Japanese shopping street (I.VENUES.countershop: crackers, tofu, rice, sweets, crafts, miso,
  // tea, lacquer), its fixtures js/furnish-jptrades.js: a glass case to sell over, what the shop is known for on the
  // customers' floor, and the work done in sight behind the case. across: the case across the room, the work at the back;
  // side: the case down the far wall, the work behind it from the front window in
  const JP_TRADE = {
    // floor: along the customers' walls, turn about; work: behind the case, the first of them the one that is always there; isle: out on the floor
    sembei: { floor: [['steps'], ['shelf']], work: ['grill', 'shelf'], isle: true },
    tofu: { floor: [['steps'], ['shelf', 'miso']], work: ['tank', 'kettle', 'shelf'], isle: false },
    rice: { floor: [['bins'], ['sacks'], ['shelf']], work: ['mill', 'sacks', 'shelf'], isle: true },
    sweets: { floor: [['steps'], ['shelf', 'tea']], work: ['steam', 'shelf'], isle: true },
    crafts: { floor: [['shelf'], ['steps']], work: ['bench', 'shelf'], isle: true },
    miso: { floor: [['vats'], ['shelf']], work: ['steps', 'shelf'], isle: false },
    tea: { floor: [['shelf'], ['steps']], work: ['roaster', 'shelf'], isle: true },
    lacquer: { floor: [['steps'], ['shelf']], work: ['bench', 'shelf'], isle: true },
  };
  RECIPES.countershop = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [] }, trade = I.venueOf(room) || 'sweets', T = JP_TRADE[trade];
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u);
    const look = R() < 0.55 ? 'cedar' : 'smoke', wood = look === 'cedar' ? ['pine', 'maple', 'oak'][Math.floor(R() * 3)] : ['walnut', 'cherry'][Math.floor(R() * 2)];
    const piece = (kind, w, goods = trade === 'tofu' && kind === 'shelf' ? 'miso' : trade) => L.roll('tradefix', 'street', { kind: [kind], goods: [goods], look: [look], finish: ['wood'], species: [wood] }, w ? { w } : {});
    const ROLE = { shelf: 'trade shelf', steps: 'trade stand', bins: 'rice bins', sacks: 'rice sacks', vats: 'miso vats' }, wide = (s) => { const f = L.fp(s); return f.mx[0] - f.mn[0]; };
    // (the case in lengths of up to 1.9 m side by side, one model, each its own things in it)
    const len0 = (n) => { const q = Math.ceil(n / 1.9 - 1e-9); return [q, Math.min(1.9, n / q)]; };
    const side = W >= 5.5 && D >= 6 && R() < 0.5, cw = side ? Math.min(4.2, D - 0.28 - 1.5) : W - 0.05 - 0.95, [n, cl] = len0(Math.max(0.95, side ? cw : Math.min(cw, 5.6))), c0 = piece('case', cl), cf = L.fp(c0), w1 = cf.mx[0] - cf.mn[0], cd = cf.mx[1] - cf.mn[1], cases = [], uE = room.hasBack ? W - 1.3 : W - 0.05; // (uE: the way to the restroom left clear)
    const need = Math.max(0.42, ...T.work.map((k) => ({ shelf: 0.44, steps: 0.8, grill: 0.7, tank: 0.62, kettle: 0.76, mill: 0.8, sacks: 0.8, steam: 0.66, bench: 0.66, roaster: 0.8 })[k]));
    const till = () => L.roll('equipment', 'konbini', { kind: ['register'] });
    let staff, yFloor = D, xFloor = W; // (the customers' floor: how deep it is, and how wide)
    if (side) {
      // down the far wall: the staff's strip 0.9 m wide between the case and the work
      const a = -sd * Math.PI / 2, uB = W - 0.03 - need - 0.92, y0 = 0.28; // (uB: the case's back)
      for (let i = 0; i < n; i++) cases.push(L.put(i ? stocked(L, c0, i) : c0, X(uB - cf.mx[1]), y0 + (i + 0.5) * w1, a, 0, { role: 'counter' }));
      const e = till(), ef = L.fp(e), last = cases[cases.length - 1]; L.put(e, last.x, last.rect[3] - 0.12 - (ef.mx[0] - ef.mn[0]) / 2, a + Math.PI, last.z1, { role: 'register', on: last });
      let v = 0.28; const ends = D - 1.3; for (let i = 0; v < ends && i < 6; i++) { const k = T.work[Math.min(i, T.work.length - 1)], left = ends - v; if (left < 0.92) break; let s = piece(k, Math.min(1.7, left)); if (wide(s) > left) { s = piece('shelf', left); if (wide(s) > left) break; } const w = wide(s), f = L.fp(s); L.put(s, X(W - 0.03 - f.mx[1]), v + w / 2, a, 0, { role: ROLE[k] && s.kind === k ? ROLE[k] : s.kind === 'shelf' ? 'trade shelf' : 'trade work' }); v += w + 0.04; }
      const uF = uB - cd; xFloor = uF; staff = sd > 0 ? [X(uF), 0, W, D] : [0, 0, X(uF), D];
      out.targets.push({ what: 'the counter', p: [X(uF - 0.45), y0 + w1 / 2], r: 0.35 }, { what: 'behind the counter', p: [X(uB + 0.46), y0 + w1 / 2], r: 0.3 });
    } else {
      const yC = Math.max(2.1, Math.min(D * (T.isle ? 0.52 : 0.46), D - cd - 0.92 - need - 0.04));
      for (let i = 0; i < n; i++) cases.push(L.put(i ? stocked(L, c0, i) : c0, X(0.05 + (i + 0.5) * w1), yC - cf.mn[1], 0, 0, { role: 'counter' }));
      const c1 = cases[cases.length - 1], e = till(), ef = L.fp(e), ew = ef.mx[0] - ef.mn[0]; L.put(e, X(0.05 + n * w1 - 0.14 - ew / 2), (c1.rect[1] + c1.rect[3]) / 2, Math.PI, c1.z1, { role: 'register', on: c1 });
      // (the work along the back wall, clear of the staff's door)
      const room2 = D - c1.rect[3]; let u = 1.15; for (let i = 0; u < uE && i < 6; i++) { const k = T.work[Math.min(i, T.work.length - 1)], left = uE - u; if (left < 0.92) break; let s = piece(k, Math.min(1.7, left)); if (wide(s) > left || depthOf(L, s) + 0.88 > room2) { s = piece('shelf', left); if (wide(s) > left || depthOf(L, s) + 0.85 > room2) break; } const w = wide(s), f = L.fp(s); L.put(s, X(u + w / 2), D - 0.03 - f.mx[1], 0, 0, { role: ROLE[k] && s.kind === k ? ROLE[k] : s.kind === 'shelf' ? 'trade shelf' : 'trade work' }); u += w + 0.04; }
      yFloor = yC; staff = [0, c1.rect[1], W, D];
      out.targets.push({ what: 'the counter', p: [X(0.05 + w1 / 2), c1.rect[1] - 0.45], r: 0.35 }, { what: 'behind the counter', p: [X(0.05 + w1 / 2), c1.rect[3] + 0.45], r: 0.3 });
    }
    out.staff = [staff];
    // out on the floor: a table to walk round, two in a long shop, where 0.9 m is left all about it
    if (T.isle) {
      const s0 = piece('island', side ? 1.3 : Math.min(1.6, xFloor - 3.2)), f = L.fp(s0), iw = f.mx[0] - f.mn[0], id = f.mx[1] - f.mn[1], a = side ? Math.PI / 2 : 0, [pu, pv] = side ? [id, iw] : [iw, id], u = side ? (0.45 + xFloor - 0.05) / 2 : Math.max((xFloor + 0.45) / 2, sd > 0 ? door.x + door.w / 2 + 0.1 + pu / 2 : W - door.x + door.w / 2 + 0.1 + pu / 2);
      const vEnd = side ? D - 0.5 - 0.95 : yFloor - 0.95; let v = side ? 1.5 : 1.15; for (let i = 0; i < 2 && u + pu / 2 + 0.92 <= xFloor + (side ? 0 : 0.0) && u - pu / 2 >= 1.35 && v + pv <= vEnd + 1e-6; i++) { L.put(i ? stocked(L, s0, i) : s0, X(u), v + pv / 2, a, 0, { role: 'trade table' }); v += pv + 1.0; }
    }
    // the customers' walls: what the shop is known for, turn about, a bench to wait on, a plant by the door
    let turn = Math.floor(R() * T.floor.length); const run = (len) => { const [k, g] = T.floor[turn++ % T.floor.length]; const lo = k === 'vats' ? 1.0 : k === 'sacks' ? 0.8 : 0.9; if (len < lo + 0.01) return len >= 0.91 ? piece('shelf', Math.min(1.9, len)) : null; const m = Math.ceil(len / 1.9 - 1e-9); return piece(k, Math.max(lo, Math.min(1.9, len / m - 0.05)), g || trade); };
    out.fill = {
      reach: 0.3, minRun: 0.3, minLeft: 0.28, skipStaff: true, slide: true,
      floor: [
        { make: run, role: 'trade stand', repeat: true },
        { make: bench(L, null, { kind: ['bench'], back: ['slat'], finish: ['natural'], cover: ['fabric'] }), role: 'bench', seat: true, max: 1 },
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: 1, near: 'door' },
      ],
      decor: { fix: { kind: ['frame', 'clock'] } },
    };
    out.floor = L.roll('floor', 'store', { pattern: trade === 'tofu' ? ['tile'] : ['wood-strip'], level: ['flush'] });
    out.wall = [0xf0ebe0, 0xe8e0d0, 0xf4f0e8, 0xd8ccb4][Math.floor(R() * 4)];
    out.doors = [{ x: X(0.6), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: X(W - 0.6), side: sd > 0 ? 'right' : 'left' };
    return out;
  };

  // an antiques shop's floor (VENUE_FIXTURES_PLAN.md 3): no grid, but rows of furniture back to back,
  // 0.9 m aisles between and a cross aisle through a long row. Each kind of piece rolled once a shop
  // (L.antique) and every copy its own things on top (stocked); the shop's signature piece (a tall
  // clock, a carousel horse, a suit of armor, an anchor, a ship model) first, facing the door.
  // an antiques shop's set (antiqueRows): its pieces and rug, how much of the row it takes (span) and
  // place(o, u, yc): standing from u along the row, centered on the row's line yc. The dining chairs
  // face the table (merchandise, no seat targets); the club chairs face the door.
  function antiqueSet(L, kind, i) {
    const inward = (o) => (o.sd > 0 ? Math.PI / 2 : -Math.PI / 2);
    if (kind === 'dining') {
      const tb = L.antique('dtable'), ch = L.antique('chair'), tf = L.fp(tb), cf = L.fp(ch), tw = tf.mx[0] - tf.mn[0], cd = cf.mx[1] - cf.mn[1];
      const span = Math.max(tw + 2 * cd + 0.04, 1.6);
      return {
        span,
        place(o, u, yc) {
          const uc = u + span / 2, rg = L.roll('homegoods', 'home', { kind: ['rug'] }, { w: Math.max(1.6, Math.min(2.7, span)), d: 1.2 });
          L.put(rg, o.X(uc), yc, 0, 0, { role: 'rug' });
          L.put(stocked(L, tb, i), o.X(uc), yc - (tf.mn[1] + tf.mx[1]) / 2, 0, 0, { role: 'dining table' });
          for (const sg of [-1, 1]) L.put(ch, o.X(uc + sg * (tw / 2 + 0.02 - cf.mn[1])), yc, inward(o) + (sg > 0 ? Math.PI : 0), 0, { role: 'chair' });
        },
      };
    }
    const cl = L.antique('club'), et = L.antique('endtable'), cf = L.fp(cl), ef = L.fp(et), cw = cf.mx[0] - cf.mn[0], ew = ef.mx[0] - ef.mn[0];
    const span = Math.max(2 * cw + ew + 0.1, 1.6);
    return {
      span,
      place(o, u, yc, out) {
        const uc = u + span / 2, rg = L.roll('homegoods', 'home', { kind: ['rug'] }, { w: Math.max(1.6, Math.min(2.7, span)), d: 1.2 });
        L.put(rg, o.X(uc), yc, 0, 0, { role: 'rug' });
        L.put(et, o.X(uc), yc - (ef.mn[1] + ef.mx[1]) / 2, 0, 0, { role: 'end table' });
        for (const sg of [-1, 1]) {
          const pp = L.put(cl, o.X(uc + sg * (ew / 2 + 0.05 + cw / 2)), yc - (cf.mn[1] + cf.mx[1]) / 2, 0, 0, { role: 'armchair' });
          if (pp.seats && pp.seats.length) out.targets.push(...seatTargets(pp, 'a chair'));
        }
      },
    };
  }

  // a bookshop (VENUE_FIXTURES_PLAN.md 3b): new or used, and one of five layouts, rolled once; one
  // shelving model a shop (each copy its own stock); a reading nook; a few pieces of its own (a
  // display stand, a sale rack, a plush chair or two, a games section)
  const BOOK_LAYOUTS = { new: ['aisles', 'aisles', 'frontback', 'frontback', 'alcoves', 'open', 'open'], used: ['aisles', 'frontback', 'alcoves', 'alcoves', 'warren', 'warren'] };
  function bookShop(L, R, H) {
    const used = R() < (K.OLD_LOOKS.includes(I.lookOfRoom(L.room)) ? 0.6 : 0.4);
    const lay0 = BOOK_LAYOUTS[used ? 'used' : 'new'][Math.floor(R() * (used ? 6 : 7))];
    // (alcoves need the width for the way past them)
    const layout = lay0 === 'alcoves' && L.room.W < 5.5 ? 'aisles' : lay0;
    const species = ['oak', 'walnut', 'cherry', 'maple', 'pine'][Math.floor(R() * 5)];
    const wallH = used || layout === 'alcoves' ? Math.min(2.9, H - 0.4) : Math.min(2.4, H - 0.6), islH = used ? 1.8 : 1.5;
    const ex = new Set();
    if (R() < 0.7) ex.add('stand');
    if (R() < 0.6) ex.add('sale');
    if (R() < 0.5) ex.add('chairs');
    if (R() < 0.35) ex.add('games');
    const base = {}, master = () => base.wall || (base.wall = L.roll('shelving', 'bookshop', { kind: ['wall'], module: ['90'], species: [species] }, { bays: 4.5, depth: 0.4, height: wallH }));
    const spec = (kind) => base[kind] || (base[kind] = Object.assign(L.roll('shelving', 'bookshop', { kind: [kind], module: ['90'], species: [species] }, kind === 'wall' ? { bays: 4.5, depth: 0.4, height: wallH } : kind === 'island' || kind === 'endcap' ? { bays: 4.5, depth: 0.4, height: islH } : kind === 'stepped' ? { bays: 1.5, depth: 0.7 } : { bays: 1, depth: 0.8 }), { colors: Object.assign({}, master().colors) }));
    let i = 0;
    return {
      used, layout, ex,
      shelf: (kind, bays, goods) => stocked(L, Object.assign({}, spec(kind), { bays }, goods ? { goods } : {}), ++i),
      table: (() => { let t = null; return () => stocked(L, (t = t || L.roll('apparel', 'books', { kind: ['table'] }, { w: 1.4, d: 0.8, h: 0.76 })), ++i); })(),
    };
  }

  function bookFloor(L, R, out, o) {
    const { X, u0, u1, uL, y0, y1, yQ, W } = o, B = L.book, AI = 1.0, A = 0.9;
    const xs = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    let n = 0, first = true;
    const solid = () => L.pieces.filter((q) => !q.on && !q.flat && q.z0 < 1.5).map((q) => q.rect).concat(((out.inset && out.inset.rooms) || []).map((z) => z.rect));
    const clear = (r, m) => !solid().some((b) => b[0] < r[2] + m && b[2] > r[0] - m && b[1] < r[3] + m && b[3] > r[1] - m);
    const tgt = (p) => { if (first) { out.targets.push({ what: 'the floor fixtures', p, r: 0.3 }); first = false; } };
    // (a run of island shelving along the depth at u, ya to yb, in parts of up to four bays)
    const runY = (ua, ya, yb, goods, role) => {
      const nb = Math.min(8, Math.floor((yb - ya) / 0.95));
      if (nb < 1) return 0;
      const parts = nb > 4 ? [Math.ceil(nb / 2), Math.floor(nb / 2)] : [nb], gs = parts.map((b) => B.shelf('island', b + 0.5, goods)), lens = gs.map((g) => widthOf(L, g)), gl = lens.reduce((a, b) => a + b, 0), grp = 'isl' + n++;
      let yy = (ya + yb) / 2 - gl / 2;
      gs.forEach((g, k) => { L.put(g, X(ua), yy + lens[k] / 2, Math.PI / 2, 0, { role, group: grp }); yy += lens[k]; });
      tgt([X(ua + 0.4 + A / 2), (ya + yb) / 2]);
      return gl;
    };
    // (a run across the room at yc, ua to ub)
    const runX = (ua, ub, yc, goods, role, wallEnd = false) => {
      const nb = Math.min(8, Math.floor((ub - ua) / 0.95));
      if (nb < 1) return 0;
      const parts = nb > 4 ? [Math.ceil(nb / 2), Math.floor(nb / 2)] : [nb], gs = parts.map((b) => B.shelf('island', b + 0.5, goods)), lens = gs.map((g) => widthOf(L, g)), gl = lens.reduce((a, b) => a + b, 0), grp = 'isl' + n++;
      let uu = wallEnd ? ub - gl : (ua + ub) / 2 - gl / 2;
      gs.forEach((g, k) => { L.put(g, X(uu + lens[k] / 2), yc, 0, 0, { role, group: grp }); uu += lens[k]; });
      tgt([X((ua + ub) / 2), yc - 0.4 - A / 2]);
      return gl;
    };
    // (tables in a row across ua..ub at yc, as many as fit with an aisle between)
    const tables = (ua, ub, yc, max = 4) => {
      const c = Math.min(max, Math.floor((ub - ua + A) / (1.4 + A)));
      for (let k = 0; k < c; k++) { const u = ua + (ub - ua - (c * (1.4 + A) - A)) / 2 + k * (1.4 + A) + 0.7; L.put(B.table(), X(u), yc, 0, 0, { role: 'book table' }); tgt([X(u), yc - 0.4 - A / 2]); }
      return c;
    };
    // (the first clear spot for a footprint w x d, an aisle round it, scanning from the front or the back)
    // (wide: anywhere in the room up to its walls, a narrower margin; a corner for the reading nook)
    const spot = (w, d, back, wide = false) => {
      const [xa, xb] = wide ? [0.05, W - 0.05] : xs(u0, u1), ya = y0, yb = y1, m = A;
      for (let s = 0; s <= 200; s++) {
        const y = back ? yb - d / 2 - s * 0.1 : ya + d / 2 + s * 0.1;
        if (y - d / 2 < ya - 1e-6 || y + d / 2 > yb + 1e-6) break;
        for (let x = xa + w / 2; x + w / 2 <= xb + 1e-6; x += 0.1) { const r = [x - w / 2, y - d / 2, x + w / 2, y + d / 2]; if (clear(r, m)) return [x, y]; }
      }
      return null;
    };
    // (back to a side wall, facing in: the left wall's or the right's first clear stretch)
    const wallAt = (sp, role, back) => {
      const f = L.fp(sp), w = f.mx[0] - f.mn[0], d = f.mx[1] - f.mn[1];
      for (let s = 0; s <= 200; s++) {
        const y = back ? y1 - w / 2 - s * 0.1 : y0 + w / 2 + s * 0.1;
        if (y - w / 2 < y0 - 1e-6 || y + w / 2 > y1 + 1e-6) break;
        for (const left of [true, false]) {
          const x = left ? 0.03 + d / 2 : W - 0.03 - d / 2, r = [x - d / 2, y - w / 2, x + d / 2, y + w / 2];
          if (clear(r, A)) return L.put(sp, x, y, left ? Math.PI / 2 : -Math.PI / 2, 0, { role });
        }
      }
      return null;
    };
    const putAt = (sp, role, back, a = 0) => { const f = L.fp(sp), w = f.mx[0] - f.mn[0], d = f.mx[1] - f.mn[1], s = spot(a ? d : w, a ? w : d, back); return s ? L.put(sp, s[0] - (a ? 0 : (f.mn[0] + f.mx[0]) / 2), s[1] - (a ? 0 : (f.mn[1] + f.mx[1]) / 2), a, 0, { role }) : null; };
    const span = y1 - y0;
    if (B.layout === 'aisles' || B.layout === 'warren') {
      // gondolas down the depth (tables across the front when it's deep enough); a used shop's warren:
      // runs of different lengths, some from the front, some from the back, a cross aisle in a long room
      const yT = B.layout === 'aisles' && span >= 5 ? y0 + 0.8 + AI : y0;
      if (yT > y0) tables(u0, u1, y0 + 0.4);
      const pitch = 0.8 + (B.layout === 'warren' ? A : AI), ni = Math.floor((u1 - u0 + A) / pitch);
      for (let k = 0; k < ni; k++) {
        const ua = u0 + (u1 - u0 - (ni * pitch - A)) / 2 + k * pitch + 0.4;
        if (B.layout === 'aisles') { runY(ua, yT, y1, 'books', 'gondola'); continue; }
        const h = hash(L.room.seed ^ 0xb00c, k), f = 0.55 + ((h % 1000) / 1000) * 0.45, len = (y1 - yT) * f, fromBack = (h >> 10) & 1;
        if (span > 7 && (h >> 11) & 1) { const ym = yT + (y1 - yT) * (0.35 + ((h >> 12) % 30) / 100); runY(ua, yT, ym - A / 2, 'books', 'gondola'); runY(ua, ym + A / 2, y1, 'books', 'gondola'); }
        else runY(ua, fromBack ? y1 - len : yT, fromBack ? y1 : yT + len, 'books', 'gondola');
      }
    } else if (B.layout === 'frontback') {
      // tables and stands in the front, a block of runs across the back
      const ym = y0 + span * 0.45, rows = Math.max(1, Math.floor((ym - y0 + A) / (0.8 + A)));
      for (let r = 0; r < rows; r++) tables(u0, u1, y0 + 0.4 + r * (0.8 + A), 3);
      for (let yc = y0 + rows * (0.8 + A) + 0.4; yc + 0.4 <= y1 + 1e-6; yc += 0.8 + A) runX(yc - 0.4 < yQ ? u0 : uL, u1, yc, 'books', 'gondola');
    } else if (B.layout === 'alcoves') {
      // bookcases out from the far wall every 2.6 m, bays between them; tables down the middle
      const Ls = Math.max(2.0, Math.min(2.9, (u1 - u0) * 0.45)), uS = W - Ls - 0.02;
      for (let yc = y0 + 0.4; yc + 0.4 <= y1 + 0.9 + 1e-6; yc += 2.6) runX(uS, W - 0.02, yc, 'books', 'alcove', true);
      const um = Math.min(u1, uS - A);
      if (um - u0 >= 1.4) for (let yc = y0 + 0.4; yc + 0.4 <= y1 + 1e-6; yc += 0.8 + AI + 0.4) tables(u0, um, yc, 2);
    } else {
      // open floor: tables and low platforms of books in a grid
      const pf = B.shelf('platform', 1), pw = widthOf(L, pf), pd = depthOf(L, pf), cols = Math.floor((u1 - u0 + A) / (1.4 + A)), rows = Math.floor((span + AI) / (Math.max(0.8, pd) + AI));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const u = u0 + (u1 - u0 - (cols * (1.4 + A) - A)) / 2 + c * (1.4 + A) + 0.7, y = y0 + (span - (rows * (Math.max(0.8, pd) + AI) - AI)) / 2 + r * (Math.max(0.8, pd) + AI) + Math.max(0.8, pd) / 2;
        if ((r + c) % 2) L.put(B.shelf('platform', 1), X(u), y, 0, 0, { role: 'book platform' });
        else L.put(B.table(), X(u), y, 0, 0, { role: 'book table' });
        tgt([X(u), y - Math.max(0.8, pd) / 2 - A / 2]);
      }
      void pw;
    }
    // the reading nook: a club chair, an end table and a floor lamp on a rug (at the back)
    {
      const cl = B.club || (B.club = L.roll('lounge', null, { kind: ['club'] })), et = L.roll('homegoods', 'home', { kind: ['endtable'] }), lp = L.roll('homegoods', 'home', { kind: ['floorlamp'] });
      const cf = L.fp(cl), ef = L.fp(et), lf = L.fp(lp), cw = cf.mx[0] - cf.mn[0], cd = cf.mx[1] - cf.mn[1], ew = ef.mx[0] - ef.mn[0], lw = lf.mx[0] - lf.mn[0];
      const w = cw + ew + lw + 0.1, d = Math.max(cd, 0.6), s = spot(w, d, true) || spot(w, d, true, true);
      if (s) {
        const xa = s[0] - w / 2, rg = L.roll('homegoods', 'home', { kind: ['rug'] }, { w: Math.max(1.6, Math.min(2.4, w)), d: 1.2 });
        L.put(rg, s[0], s[1], 0, 0, { role: 'rug' });
        const pc = L.put(cl, xa + cw / 2 - (cf.mn[0] + cf.mx[0]) / 2, s[1] - (cf.mn[1] + cf.mx[1]) / 2, 0, 0, { role: 'reading chair' });
        if (pc.seats && pc.seats.length) out.targets.push(...seatTargets(pc, 'a chair'));
        L.put(et, xa + cw + 0.05 + ew / 2 - (ef.mn[0] + ef.mx[0]) / 2, s[1] - (ef.mn[1] + ef.mx[1]) / 2, 0, 0, { role: 'end table' });
        L.put(lp, xa + cw + ew + 0.1 + lw / 2 - (lf.mn[0] + lf.mx[0]) / 2, s[1] - (lf.mn[1] + lf.mx[1]) / 2, 0, 0, { role: 'floor lamp' });
      }
    }
    // a few pieces of its own
    if (B.ex.has('games')) {
      // the games section: a run of board games and rulebooks, sometimes a table to try one at
      wallAt(B.shelf('wall', 2.5, 'games'), 'game shelves', true);
      if (R() < 0.5) {
        const tb = L.roll('table', 'restaurant', { shape: ['square'], top: ['wood'] }, { W: 0.9 }), ch = B.club2 || (B.club2 = L.roll('chair', 'dining', { kind: ['side-chair'] })), tf = L.fp(tb), cf = L.fp(ch), tw = tf.mx[0] - tf.mn[0], cd = cf.mx[1] - cf.mn[1];
        const w = tw + 2 * cd + 0.04, s = spot(w, Math.max(tf.mx[1] - tf.mn[1], 0.6), true) || spot(w, Math.max(tf.mx[1] - tf.mn[1], 0.6), true, true);
        if (s) {
          L.put(tb, s[0], s[1] - (tf.mn[1] + tf.mx[1]) / 2, 0, 0, { role: 'game table' });
          for (const sg of [-1, 1]) { const ra = sg > 0 ? -Math.PI / 2 : Math.PI / 2, ccy = (cf.mn[1] + cf.mx[1]) / 2, ccx = (cf.mn[0] + cf.mx[0]) / 2, pc = L.put(ch, s[0] + sg * (tw / 2 + cd / 2 + 0.02) + ccy * Math.sin(ra), s[1] - ccx * Math.sin(ra), ra, 0, { role: 'chair' }); if (pc.seats && pc.seats.length) out.targets.push(...seatTargets(pc, 'a chair')); }
        }
      }
    }
    if (B.ex.has('stand')) putAt(B.shelf('stepped', 1.5), 'display stand', false) || wallAt(B.shelf('stepped', 1.5), 'display stand', false);
    if (B.ex.has('sale')) putAt(B.shelf('endcap', 1), 'sale rack', false) || wallAt(B.shelf('endcap', 1), 'sale rack', false);
    if (B.ex.has('chairs')) {
      const cl = B.club || (B.club = L.roll('lounge', null, { kind: ['club'] }));
      for (let k = 0; k < 1 + (R() < 0.5 ? 1 : 0); k++) { const pc = wallAt(cl, 'armchair', k === 0); if (pc && pc.seats && pc.seats.length) out.targets.push(...seatTargets(pc, 'a chair')); }
    }
  }

  function antiqueRows(L, R, out, o) {
    const { X, u0, u1, uL, y0, y1, yQ } = o, AI = 0.9, HD = 0.6, G = 0.06;
    const POOL = ['dresser', 'hutch', 'washstand', 'trunk', 'wardrobe', 'rolltop', 'tower', 'dining', 'parlor', 'quiltrack', 'dresser', 'jewelry', 'table', 'club'];
    const ROLE = { tower: 'antiques case', jewelry: 'antiques case', club: 'armchair', table: 'table', rolltop: 'rolltop desk', quiltrack: 'quilt rack' };
    const sig = ['clock', 'carousel', 'armor', 'anchor', 'ship'][Math.floor(R() * 5)];
    const sigSpec = sig === 'clock' ? L.antique('clock') : L.roll('curio', 'antiques', { kind: [sig] });
    const ny = Math.floor((y1 - y0 + AI) / (2 * HD + AI)), off = (y1 - y0 - (ny * (2 * HD + AI) - AI)) / 2;
    let n = 0, sigDone = false, k = 0;
    for (let j = 0; j < ny; j++) {
      const yc = y0 + off + j * (2 * HD + AI) + HD, start = yc - HD < yQ ? u0 : uL;
      // (two cursors, the row's front half (facing the door) and its back half: a piece goes to the
      // shorter; a deep one (a table, a club chair, a rolltop) stands across both)
      const cur = [start, start], miss = [0, 0];
      let crossed = false;
      for (let tries = 0; tries < 60 && Math.min(...cur) < u1 - 0.4; tries++) {
        const side = cur[0] <= cur[1] ? 0 : 1, first = !sigDone && side === 0;
        const kk = POOL[hash(L.room.seed ^ 0xa17, n * 31 + tries) % POOL.length];
        // (a set on its rug across the row: a dining table between two chairs, or two club chairs either
        // side of an end table)
        if (!first && (kk === 'dining' || kk === 'parlor')) {
          const u = Math.max(...cur), set = antiqueSet(L, kk, n + 1);
          if (u + set.span > u1) continue;
          set.place(o, u, yc, out);
          cur[0] = cur[1] = u + set.span + G; n++;
          continue;
        }
        const s0 = first ? sigSpec : L.antique(kk), sp = first ? s0 : stocked(L, s0, n + 1), f = L.fp(sp);
        const w = f.mx[0] - f.mn[0], d = f.mx[1] - f.mn[1], deep = d > HD;
        if (first) sigDone = true;
        if (d > 2 * HD) continue;
        // (a long row breaks for a cross aisle, so no aisle runs 6 m to a dead end)
        if (!crossed && Math.min(...cur) - start > 4.2 && u1 - Math.max(...cur) > 2.4) { cur[0] = cur[1] = Math.max(...cur) + AI; crossed = true; continue; }
        const u = deep ? Math.max(...cur) : cur[side];
        // (a piece too long for what is left: another tried; six misses close that half)
        if (u + w > u1) { if (!deep && ++miss[side] >= 6) cur[side] = u1; continue; }
        const rot = deep || !side ? 0 : Math.PI, y = deep ? yc - (f.mn[1] + f.mx[1]) / 2 : side ? yc + f.mx[1] : yc - f.mx[1];
        const pp = L.put(sp, X(u + w / 2), y, rot, 0, { role: first ? 'signature piece' : ROLE[kk] || kk });
        if (pp.seats && pp.seats.length) out.targets.push(...seatTargets(pp, 'a chair'));
        if (k++ === 0) out.targets.push({ what: 'the floor fixtures', p: [X(u + w / 2), yc - HD - AI / 2], r: 0.3 });
        if (deep) cur[0] = cur[1] = u + w + G; else cur[side] = u + w + G;
        n++;
      }
    }
  }

  RECIPES.shop = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] }, kind = I.venueOf(room) || 'variety';
    // (the cash wrap on the door's side; a drive-through pharmacy's across from its dispensary, which
    // the lane puts on its own wall)
    const dw0 = kind === 'pharmacy' && W >= 6 && D >= 8 ? (room.windows || []).find((w) => w.drive === 'pharmacy' && (w.wall === 'left' || w.wall === 'right')) : null;
    const sd = dw0 ? (dw0.wall === 'left' ? -1 : 1) : door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u), inward = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
    const apparel = kind === 'boutique' || kind === 'outfitter', aStyle = kind === 'outfitter' ? 'outfitter' : kind === 'gifts' ? 'gifts' : 'boutique';
    const narrow = W < 5.2;
    // (a liquor store's or a sake shop's drink: bottles on the walls and the gondolas, the cooler
    // doors across the back; a greengrocer's or a fish shop's stands of produce or iced fish)
    const drink = kind === 'liquor' || kind === 'sakaya', market = kind === 'grocer' || kind === 'fishmonger', grocery = kind === 'grocery';
    // (the specialty shops: a bookshop's, a card shop's, a marine supply's gondolas; a phone shop's
    // demo tables; a gallery's plinths, spaced wide; an antiques shop's mix of cases and furniture)
    const beds = kind === 'mattress', books = kind === 'books', cards = kind === 'cards', phones = kind === 'phones', gallery = kind === 'gallery', antiques = kind === 'antiques';
    // (an antiques shop's pieces: each kind rolled once, so its dressers are one dresser, its things each their own)
    if (antiques) {
      const pool = {};
      L.antique = (k) => pool[k] || (pool[k] = k === 'tower' ? L.roll('display', 'antiques', { kind: ['tower'] }) : k === 'club' ? L.roll('lounge', null, { kind: ['club'], legs: ['taper', 'bun', 'skirt'] }) : k === 'table' ? L.roll('table', 'restaurant', { shape: ['round', 'square'], top: ['wood'] }, { W: 0.9 }) : k === 'jewelry' ? L.roll('display', 'antiques', { kind: ['jewelry'] }) : k === 'dtable' ? L.roll('table', 'dining', { shape: ['rectangle'] }, { W: 1.2 }) : k === 'chair' ? L.roll('chair', 'dining', { kind: ['side-chair'] }) : k === 'endtable' ? L.roll('homegoods', 'home', { kind: ['endtable'] }) : L.roll('casegoods', k === 'wrapped' ? null : 'antiques', { kind: [k] }));
    }
    if (books) L.book = bookShop(L, R, room.H || 3.3);
    // (a general store: boards and crates of everything from flour to boots, barrels and tables down the floor; a variety
    // store: an aisle to each thing it sells. A shop's own goods, turn about, never one rack of groceries all round)
    const general = kind === 'general', variety = kind === 'variety', turnOf = (list) => { let i = Math.floor(R() * list.length); return () => list[i++ % list.length]; };
    const wood0 = { finish: ['wood'], species: [['oak', 'pine', 'walnut'][Math.floor(R() * 3)]] }, wLook = ['plank', 'crates', 'plank'][Math.floor(R() * 3)], tLook = ['crates', 'barrel', 'farm', 'trestle'][Math.floor(R() * 4)];
    const rustic = (next) => (len) => { if (len < 0.75) return null; const n = Math.ceil(len / 2.2 - 1e-9); return L.roll('shopwall', 'rustic', Object.assign({ look: [wLook], goods: [next()] }, wood0), { w: Math.max(0.7, len / n - 0.05), d: 0.42, h: 2.1 }); };
    const goodsTable = (goods) => L.roll('shoptable', 'rustic', Object.assign({ look: [tLook], goods: [goods] }, wood0), { w: 1.4, d: 0.8, h: 0.78 });
    const VAR = turnOf(['toys', 'housewares', 'paper', 'linens', 'hardware', 'cleaning', 'electronics']);
    const grid = general || apparel || kind === 'gifts' || market || phones || gallery || antiques || beds || books;
    const lStyle = kind === 'sakaya' ? 'sakaya' : 'liquorstore', lMix = kind === 'sakaya' ? ['sake'] : ['liquor'];
    // (the shop's stands all of one make: the first's size and paint, each its own goods)
    let std0 = null;
    const stand = (w) => {
      const s = L.roll('market', kind === 'grocer' || grocery ? 'grocer' : 'fishmonger', { kind: [kind === 'grocer' || grocery ? 'produce' : 'fish'] }, { w });
      std0 = std0 || s;
      return Object.assign(s, { d: std0.d, h: std0.h, colors: Object.assign({}, std0.colors, s.colors && s.colors.seed != null ? { seed: s.colors.seed } : null) });
    };
    // the cash wrap: along the door's side wall from 1.4 m in, the staff aisle (0.9 m) and a wall of
    // shelves behind it (none in a narrow shop: the aisle against the wall)
    const ct = L.roll('counter', 'store', Object.assign({ shape: ['straight'], leftEnd: ['finished'], rightEnd: ['finished'] }, antiques || books ? { body: ['wood'], front: ['panelled'], top: ['granite'] } : {}), { length: antiques ? 1.5 : Math.max(1.4, Math.min(2.4, (D - 2.4) * 0.4)) });
    const cf = L.fp(ct), cLen = cf.mx[0] - cf.mn[0], cDeep = cf.mx[1] - cf.mn[1];
    // (a clothing shop's: a wall bay of folded goods)
    // (a mattress store's shelves hold bedding, a phone shop's its cases and chargers: never groceries)
    const OWN = beds ? ['linens'] : phones ? ['electronics'] : null;
    const back = narrow || kind === 'gallery' ? null : kind === 'books' ? L.book.shelf('wall', Math.max(1, Math.min(3, Math.floor(cLen / 0.95))) + 0.5) : kind === 'antiques' ? L.roll('shelving', 'antiques', { kind: ['wall'] }, { bays: Math.max(1, Math.min(3, Math.floor(cLen / 0.95))) + 0.5, depth: 0.4 }) : drink ? L.roll('liquor', lStyle, { kind: ['wall'], mix: lMix }, { w: Math.max(0.9, Math.min(2.4, cLen)), d: 0.35 }) : apparel ? L.roll('apparel', aStyle, { kind: ['wall'], goods: ['folded'] }, { w: Math.max(0.9, Math.min(2.4, cLen)), d: 0.5 }) : general ? rustic(turnOf(['jars', 'pantry']))(Math.min(2.2, cLen)) : L.roll('shelving', 'drugstore', { kind: ['wall'], goods: OWN || ['sundries', 'packaged'] }, { bays: Math.max(1, Math.min(3, Math.floor(cLen / 0.95))) + 0.5, depth: 0.4 });
    const bkDeep = back ? depthOf(L, back) : 0, cy = 1.4 + cLen / 2, ce = 0.05 + bkDeep + 0.9; // (ce: the counter's back, from its wall)
    const counter = L.put(ct, X(ce + cf.mx[1]), cy, inward, 0, { role: 'counter' });
    if (back) L.put(back, X(0.05 + L.fp(back).mx[1]), cy, inward, 0, { role: 'back shelves' });
    const counterEdge = ce + cDeep;
    out.staff = [[Math.min(X(0), X(counterEdge)), cy - cLen / 2 - 0.3, Math.max(X(0), X(counterEdge)), cy + cLen / 2 + 0.3]];
    out.targets.push({ what: 'the counter', p: [X(counterEdge + 0.4), cy], r: 0.35 }, { what: 'the staff aisle', p: [X(ce - 0.45), cy], r: 0.3 });
    {
      const e = L.roll('equipment', 'konbini', { kind: ['register'] }), ef = L.fp(e), ew = ef.mx[0] - ef.mn[0];
      L.put(e, X(ce + cf.mx[1] - 0.02 - (cf.mx[1] + cf.mn[1]) / 2), cy - cLen / 2 + 0.3 + ew / 2, inward + Math.PI, counter.z1, { role: 'register', on: counter });
      const im = L.roll('merch', 'store', { kind: ['impulse'] }, { bayW: 0.5, depth: 0.32, height: 1.3 }), imf = L.fp(im), iw = imf.mx[0] - imf.mn[0];
      if (cLen >= 1.6 && !apparel && !market && !['gallery', 'antiques', 'phones', 'mattress'].includes(kind)) L.put(im, X(counterEdge + 0.01 + imf.mx[1]), cy + cLen / 2 - 0.05 - iw / 2, inward, 0, { role: 'candy rack' });
    }
    // the floor: from the queue's side of the cash wrap (1.2 m before it) to the far wall's stock (an
    // aisle off it), from past the decompression zone to the back's line
    const WALL_D = apparel ? 0.6 : market ? 1.05 : 0.45;
    let u0 = counterEdge + 1.2, u1 = W - WALL_D - 0.9, y0 = 1.6, y1 = D - WALL_D - 0.9;
    // a clothing shop's mannequins in its front windows, in the free strip inside the glass (nothing
    // else stands there), clear of the door: a group of two or three in one window, or a few spread
    // along the front, facing the street
    if (apparel) {
      const dk = door.w / 2 + 0.4, free = [];
      const wins = (room.windows || []).filter((w) => w.wall === 'front').map((w) => [w.a, w.b]), spans = wins.length ? wins : [[0.2, W - 0.2]];
      for (const [a, b] of spans) for (const [p, q] of [[Math.max(a, 0.1), Math.min(b, door.x - dk)], [Math.max(a, door.x + dk), Math.min(b, W - 0.1)]]) if (q - p >= 0.62) free.push([p, q]);
      const mix = R() < 0.55 ? 'group' : 'spread', most = Math.max(1, Math.min(W < 6 ? 2 : 4, 1 + Math.floor(R() * 4))), at = [];
      if (mix === 'group' && free.length) {
        const [p, q] = free.reduce((m, f) => (f[1] - f[0] > m[1] - m[0] ? f : m)), n = Math.min(3, Math.max(2, most), Math.floor((q - p) / 0.62)), mid = p + 0.31 * n + R() * (q - p - 0.62 * n);
        for (let i = 0; i < n; i++) at.push([mid + (i - (n - 1) / 2) * 0.62, i % 2 ? 0.1 : 0]);
      } else for (const [p, q] of free) { const n = Math.min(most, Math.max(1, Math.floor((q - p) / 1.3))); for (let i = 0; i < n && at.length < most; i++) at.push([p + ((q - p) * (i + 0.5)) / n, 0]); }
      for (const [x, back] of at) { const mq = L.roll('apparel', aStyle, { kind: ['mannequin'] }), mf = L.fp(mq); L.put(mq, x, 0.1 + back - mf.mn[1], 0, 0, { role: 'mannequin' }); }
    }
    const yAll = y1; // (the floor's own depth, before a back counter or a dispensary takes some)
    // the staff door, on the back wall at the counter's side (a pharmacy's in its dispensary)
    let staffU = 0.6;
    // a pharmacy (INTERIORS_GUIDE.md, shops: Pharmacy): the dispensary, a room of its own in a back
    // corner closed to customers (on the drive-through's wall when there is one, K.drivePlan). Its
    // front: the service casework (drop-off, pick-up, consult), wall over it to the ceiling, the
    // staff's locked door at its inner end; its inner side a wall. Inside: stock shelving down the
    // back wall and in rows, will-call by the pick-up end (and the drive-through's unit), the staff's
    // workstations on the inner wall, the refrigerator, the safe and a hand sink. Before it the queue's
    // stanchions, the waiting chairs, the blood-pressure kiosk; a consultation room beside it in a
    // big store. out.inset: its rooms, walls and doors (I.plan adds them). Japan's (調剤室): its front
    // the seated medication counters, open above them to a bulkhead so the waiting side sees in; the
    // drawer cabinets and the tablet packager inside, no will-call, no drive-through; stools at the
    // counters and rows of waiting chairs facing them.
    const dwin = kind === 'pharmacy' ? (room.windows || []).find((w) => w.drive === 'pharmacy' && (w.wall === 'left' || w.wall === 'right')) : null;
    let XS = X;
    if (kind === 'pharmacy' && W >= 6 && D >= 8 && (dwin || W >= 6.8 || D >= 9)) {
      // (on the drive-through's wall; else in the back corner away from the door, clear of the cash
      // wrap and its queue)
      const sdP = dwin ? (dwin.wall === 'left' ? 1 : -1) : -sd, X = sdP > 0 ? (u) => u : (u) => W - u;
      XS = X;
      const jp = isJP(room), PS = jp ? 'jp' : 'pharmacy';
      const T = K.WALL_T, xr = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
      const Wd = +(jp ? Math.min(8, Math.max(3.6, W * 0.45)) : Math.min(10, Math.max(4.2, W * 0.5))).toFixed(3), dd = +(jp ? Math.min(4.6, Math.max(3.4, D * 0.3)) : Math.min(5.5, Math.max(dwin ? 4.6 : 3.8, D * 0.3))).toFixed(3);
      const yd = +(D - dd).toFixed(3), yw0 = +(yd - T).toFixed(3), inn = [];
      const inRoom = (p, id) => { p.inRoom = id; inn.push(p); return p; };
      // (the front: a stub of wall at the side wall, the casework, the wall with the staff's door)
      const Ls = +Math.min(jp ? 4.5 : 8, Wd - 1.5).toFixed(3);
      const svc = jp ? L.roll('pharmacy', 'jp', { kind: ['medcounter'] }, { w: Ls, d: 0.7, h: 1.3 }) : L.roll('pharmacy', 'pharmacy', { kind: ['service'] }, { w: Ls, d: 0.8, h: Math.min(H - 0.3, 2.5) }), sf = L.fp(svc);
      const svcP = L.put(svc, X(0.3 + Ls / 2), yw0 - 0.08 - sf.mn[1], 0, 0, { role: jp ? 'medication counter' : 'pharmacy counter' });
      const zOver = jp ? Math.min(H - 0.35, 2.4) : svc.h;
      const sx = xr(0.3, 0.3 + Ls), walls = [], doors = [], rooms = [], tg = [];
      walls.push({ x0: xr(0, 0.3)[0], y0: yw0, x1: xr(0, 0.3)[1], y1: yd });
      if (H - zOver > 0.05) walls.push({ x0: sx[0], y0: yw0, x1: sx[1], y1: yd, z0: +zOver.toFixed(3) });
      const wD = walls.length;
      walls.push({ x0: xr(0.3 + Ls, Wd + T)[0], y0: yw0, x1: xr(0.3 + Ls, Wd + T)[1], y1: yd });
      walls.push({ x0: xr(Wd, Wd + T)[0], y0: yd, x1: xr(Wd, Wd + T)[1], y1: D });
      const dU = Wd - 0.55;
      doors.push({ wall: 'inner', wi: wD, kind: 'staff', x: +X(dU).toFixed(3), w: 0.9, swing: 1 });
      const dr = xr(0, Wd);
      rooms.push({ id: 'dispensary', kind: 'dispensary', rect: [dr[0], yd, dr[1], D] });
      tg.push({ what: 'the pharmacy counter', p: [X(0.3 + Ls * 0.25), jp ? svcP.rect[1] - 1.1 : yw0 - 0.6], r: 0.35 }, { what: 'the dispensary door', p: [X(dU), yw0 - 0.45], r: 0.3 });
      // (inside: the drive-through's unit on the side wall, its window from the plan)
      let unitY0 = D, unitD = 0;
      if (dwin) {
        const sw = sideWall(W, dwin.wall === 'right'), yc = (dwin.a + dwin.b) / 2;
        const wu = L.roll('drivewindow', 'pharmacy', null, { w: dwin.b - dwin.a + 0.12, d: 0.55, h: Math.min(H - 0.1, dwin.head + 0.06) });
        wu.sill = dwin.sill;
        const wf = L.fp(wu), up = inRoom(L.put(wu, sw.at(wf.mx[1], 0), yc, sw.a, 0, { role: 'pickup window', atWindow: true }), 'dispensary');
        unitY0 = up.rect[1]; unitD = wf.mx[1] - wf.mn[1];
        tg.push({ what: 'the pickup window', p: [X(unitD + 0.45), yc], r: 0.3 });
      }
      // (the back wall: from the inner end the refrigerator, the safe, a hand sink; stock shelving on
      // to the side wall)
      // (each piece's right end at u, going toward the side wall; u then past what it took up)
      const uOf = (p) => (sdP > 0 ? p.rect[0] : W - p.rect[2]);
      const back = (spec, u, role) => { const f = L.fp(spec), w = f.mx[0] - f.mn[0]; const p = inRoom(L.put(spec, X(u - w / 2), D - 0.03 - f.mx[1], 0, 0, { role }), 'dispensary'); const e = (sdP > 0 ? p.rect[2] : W - p.rect[0]) - u; if (e > 0) { p.x += sdP > 0 ? -e : e; p.rect = [p.rect[0] + (sdP > 0 ? -e : e), p.rect[1], p.rect[2] + (sdP > 0 ? -e : e), p.rect[3]]; } return p; };
      const wsD = 0.7;
      // (the stock room's door: past the dispensary when the stock room reaches that far (its far end
      // the restroom and the hall, about 5 m), else in the dispensary's back wall by the workstations)
      // (the stock room stops short of the restrooms and the hall, about 6.4 m from the far wall)
      const hasCons = !jp && W >= 14 && D >= 12, doorIn = room.hasBack && Wd + T + (hasCons ? 2.2 + T : 0) + 1.3 > W - 6.5;
      let u = Wd - wsD - 0.05;
      if (doorIn) { staffU = u - 0.5; u -= 1.05; }
      for (const [spec, role] of [[L.roll('pharmacy', PS, { kind: ['fridge'] }), 'pharmacy refrigerator'], [L.roll('pharmacy', 'pharmacy', { kind: ['safe'] }, { h: 1.2 }), 'safe'], [L.roll('kitchen', 'diner', { kind: ['handsink'] }, { w: 0.4 }), 'hand sink']]) {
        const f = L.fp(spec), w = f.mx[0] - f.mn[0];
        if (u - w < 1.5) break;
        u = uOf(back(spec, u, role)) - 0.05;
      }
      // (Japan's: the drawer cabinets, 1.8 m at most each)
      const sh1 = jp ? L.roll('pharmacy', 'jp', { kind: ['drawers'] }, { d: 0.42, h: Math.min(2.0, H - 0.4) }) : L.roll('pharmacy', 'pharmacy', { kind: ['stock'], sided: ['one'] }, { d: 0.42, h: Math.min(2.2, H - 0.4) });
      for (let k = 0; k < 6 && u - 0.05 >= 0.9; k++) {
        const w = Math.min(jp ? 1.8 : 3.6, Math.floor((u - 0.05) / 0.9) * 0.9), sp = Object.assign({}, sh1, { w });
        u = uOf(back(sp, u, jp ? 'drawer cabinets' : 'stock shelving')) - 0.02;
      }
      // (the inner wall: the staff's workstations, clear of the door's swing)
      const wy0 = Math.max(yd + 1.0, svcP.rect[3] + 1.0), wy1 = D - 0.5;
      // (Japan's: the tablet packager past them when there is room)
      const pk = jp ? L.roll('pharmacy', 'jp', { kind: ['packager'] }, { w: 0.75, d: 0.7, h: Math.min(1.6, H - 0.5) }) : null, pkW = pk && wy1 - wy0 >= 2.0 ? 0.8 : 0;
      if (wy1 - wy0 - pkW >= 1.2) {
        const ws = L.roll('pharmacy', PS, { kind: ['workstation'] }, { w: Math.min(4.8, wy1 - wy0 - pkW), d: wsD, h: Math.min(2.0, H - 0.4) }), wf = L.fp(ws);
        const a = sdP > 0 ? -Math.PI / 2 : Math.PI / 2;
        const wp = inRoom(L.put(ws, X(Wd - 0.02 - wf.mx[1]), wy0 + (wf.mx[0] - wf.mn[0]) / 2, a, 0, { role: 'workstation' }), 'dispensary');
        if (pkW) { const pf = L.fp(pk); inRoom(L.put(pk, X(Wd - 0.02 - pf.mx[1]), wp.rect[3] + 0.05 + (pf.mx[0] - pf.mn[0]) / 2, a, 0, { role: 'tablet packager' }), 'dispensary'); }
        tg.push({ what: 'the workstations', p: [X(Wd - wsD - 0.5), wy0 + 0.6], r: 0.3 });
      }
      // (will-call: on the side wall from behind the casework to the drive-through's unit)
      const cBack = svcP.rect[3], wcy0 = cBack + 0.9, wcy1 = Math.min(unitY0 - 0.05, D - 0.5);
      let wcDone = jp;
      if (!jp && wcy1 - wcy0 >= 1.2) {
        wcDone = true;
        const wc = L.roll('pharmacy', 'pharmacy', { kind: ['willcall'], file: ['bins'] }, { w: Math.min(3.6, wcy1 - wcy0), d: 0.5, h: Math.min(2.0, H - 0.4) }), wf = L.fp(wc), sw = sideWall(W, sdP < 0);
        inRoom(L.put(wc, sw.at(wf.mx[1], 0.02), wcy0 + (wf.mx[0] - wf.mn[0]) / 2, sw.a, 0, { role: 'will-call' }), 'dispensary');
        tg.push({ what: 'will-call', p: [X(0.5 + 0.45), wcy0 + 0.5], r: 0.3 });
      }
      // (rows of two-sided stock shelving across the middle, an aisle round each)
      const ru0 = Math.max(dwin ? unitD + 1.0 : 1.4, 1.4), ru1 = Wd - wsD - 1.0, rb0 = cBack + 1.0, rb1 = D - 0.45 - 0.95;
      if (ru1 - ru0 >= 1.8) {
        const rD = 0.66, nR = Math.max(0, Math.floor((rb1 - rb0 + 0.95) / (rD + 0.95)));
        for (let k = 0; k < nR; k++) {
          const yc = rb0 + rD / 2 + k * (rD + 0.95);
          let ua = ru0;
          // (no room for will-call on the side wall: the first row's pick-up end is its bag rack)
          if (!k && !wcDone) {
            const wl = Math.min(2.4, Math.max(1.2, (ru1 - ru0) * 0.45)), wc = L.roll('pharmacy', 'pharmacy', { kind: ['willcall'], file: ['bags'] }, { w: wl, d: 0.55, h: Math.min(1.9, H - 0.4) });
            inRoom(L.put(wc, X(ua + wl / 2), yc, 0, 0, { role: 'will-call' }), 'dispensary');
            tg.push({ what: 'will-call', p: [X(ua + wl / 2), yc - 0.33 - 0.45], r: 0.3 });
            ua += wl + 0.05; wcDone = true;
          }
          const w = Math.min(3.6, Math.floor((ru1 - ua) / 0.9) * 0.9);
          if (w < 0.9) continue;
          const sp = L.roll('pharmacy', PS, { kind: ['stock'], sided: ['two'] }, { w, d: rD, h: Math.min(2.0, H - 0.4) });
          inRoom(L.put(sp, X(ua + w / 2), yc, 0, 0, { role: 'stock shelving' }), 'dispensary');
        }
      }
      // (the customers' side: the queue's stanchions out from the casework between its first two
      // stations, the blood-pressure kiosk on the back wall past the dispensary)
      // (Japan's: a stool at each of the medication counter's stations instead)
      const stool = jp ? L.roll('chair', 'fastfood', { kind: ['side-chair'], height: ['low'] }) : null;
      if (jp) {
        const n = Math.max(2, Math.round(Ls / 1.0)), stw = Ls / n, cf2 = L.fp(stool);
        for (let k = 0; k < n; k++) out.targets.push(...seatTargets(L.put(stool, X(0.3 + (k + 0.5) * stw), svcP.rect[1] - 0.1 - cf2.mx[1] + 0.15, Math.PI, 0, { role: 'chair', group: 'counter' }), 'a stool'));
      } else {
        const st = L.roll('bank', 'bank', { kind: ['stanchion'] }, { w: 1.8 }), stf = L.fp(st), nP = L.pieces.length;
        const stP = L.put(st, X(0.3 + Ls / Math.max(2, Math.min(5, Math.floor((Ls - 0.16) / 1.5)))), yw0 - 0.1 - (stf.mx[0] - stf.mn[0]) / 2, Math.PI / 2, 0, { role: 'stanchions' });
        if (L.pieces.slice(0, nP).some((q) => !q.on && !q.flat && rectHit(q.rect, stP.rect, 0.1))) L.pieces.pop();
      }
      let uOut = Wd + T + 0.1;
      // (a consultation room beside it in a big store: a table and two chairs, its door off the floor)
      if (hasCons) {
        const cw = 2.2, cd = 2.4, cy0 = D - cd;
        const cr = xr(Wd + T, Wd + T + cw), cwi = walls.length;
        walls.push({ x0: xr(Wd + T, Wd + T + cw + T)[0], y0: cy0 - T, x1: xr(Wd + T, Wd + T + cw + T)[1], y1: cy0 });
        walls.push({ x0: xr(Wd + T + cw, Wd + T + cw + T)[0], y0: cy0, x1: xr(Wd + T + cw, Wd + T + cw + T)[1], y1: D });
        doors.push({ wall: 'inner', wi: cwi, kind: 'consult', x: +X(Wd + T + cw - 0.6).toFixed(3), w: 0.9, swing: 1 });
        rooms.push({ id: 'consult', kind: 'consult', rect: [cr[0], cy0, cr[1], D] });
        const tb = L.roll('table', 'dining', { shape: ['square'] }, { W: 0.76 }), tbf = L.fp(tb), ch = L.roll('chair', 'dining', { kind: ['side-chair'] }), chf = L.fp(ch);
        const tx = X(Wd + T + 0.2 + (tbf.mx[0] - tbf.mn[0]) / 2), ty = D - 0.05 - tbf.mx[1] - 0.3;
        inRoom(L.put(tb, tx, ty, 0, 0, { role: 'consult table', group: 'consult' }), 'consult');
        inRoom(L.put(ch, tx, ty - (tbf.mx[1] - tbf.mn[1]) / 2 - chf.mx[1] + 0.12, 0, 0, { role: 'chair', group: 'consult' }), 'consult');
        tg.push({ what: 'the consultation room', p: [X(Wd + T + cw - 0.6), cy0 + 0.5], r: 0.3 });
        uOut = Wd + T + cw + T + 0.1;
      }
      // (the stock room's door past it all, on the back wall)
      if (!doorIn) { staffU = uOut + 0.55; uOut += 1.15; }
      const kio = L.roll('pharmacy', 'pharmacy', { kind: ['kiosk'] }), kf = L.fp(kio), kw = kf.mx[0] - kf.mn[0];
      if (!jp && uOut + kw < W - (room.hasBack ? 1.5 : 0.3)) { L.put(kio, X(uOut + kw / 2), D - 0.05 - kf.mx[1], 0, 0, { role: 'blood pressure kiosk' }); tg.push({ what: 'the kiosk', p: [X(uOut + kw / 2), D - 0.05 - (kf.mx[1] - kf.mn[1]) - 0.4], r: 0.3 }); }
      out.staff.push([xr(0, Wd + T)[0], yw0 - 0.1, xr(0, Wd + T)[1], D]);
      out.targets.push(...tg);
      out.inset = { walls, doors, rooms, pieces: inn };
      // (the waiting chairs: on the far wall facing in, before the dispensary's front)
      const chair = L.roll('chair', 'fastfood', { kind: ['side-chair'], height: ['low'] }), chf = L.fp(chair), fw = sideWall(W, sdP > 0);
      // (Japan's: a row of chairs facing the counters, 1.4 m back from the stools)
      if (jp) {
        const nC = Math.floor((Ls + 0.3) / 0.55), yC = svcP.rect[1] - 0.1 - 0.5 - 1.4;
        if (yC - 0.3 > y0 + 1.0) for (let i = 0; i < nC; i++) out.targets.push(...seatTargets(L.put(chair, X(0.3 + 0.275 + i * 0.55), yC, Math.PI, 0, { role: 'chair', group: 'wait' }), 'a chair'));
      }
      for (let i = 0; i < (jp ? 0 : 3); i++) {
        const y = yw0 - 1.6 - i * 0.6;
        if (y < y0 + 1.5 || W - Wd < 3 || (sdP !== sd && y - 0.3 < cy + cLen / 2 + 1.2)) break;
        out.targets.push(...seatTargets(L.put(chair, fw.at(chf.mx[1], 0.05), y, fw.a, 0, { role: 'chair', group: 'wait' }), 'a chair'));
      }
      y1 = jp ? svcP.rect[1] - 0.1 - 0.5 - 1.4 - 0.3 - 1.0 : yw0 - 2.2;
    }
    // a neighborhood grocery: the deli and meat case across the back wall's far end (its glass to the
    // front, the staff aisle behind it, a worktable on the wall), the dairy and drinks coolers down the
    // far side wall short of the deli's queue, produce stands across the front past the decompression
    // zone; grocery gondolas between (below)
    if (grocery && W >= 5.5 && D >= 7) {
      const uE = W - (room.hasBack ? 1.5 : 0.05), dl = Math.min(3.0, Math.max(1.8, (uE - 1.25) * 0.5));
      const wt = L.roll('kitchen', 'diner', { kind: ['worktable'], splash: ['splash'] }, { w: dl, d: 0.7 }), wtf = L.fp(wt), wtD = wtf.mx[1] - wtf.mn[1];
      const mc = L.roll('display', null, { kind: ['meat'], base: ['steel', 'black'], goods: ['meat'] }, { w: dl }), mcf = L.fp(mc);
      L.put(wt, X(uE - dl / 2), D - 0.05 - wtf.mx[1], 0, 0, { role: 'deli worktable' });
      const cs = L.put(mc, X(uE - dl / 2), D - 0.05 - wtD - 0.9 - mcf.mx[1], 0, 0, { role: 'deli case' });
      out.staff.push([Math.min(X(uE - dl), X(uE)), cs.rect[3], Math.max(X(uE - dl), X(uE)), D]);
      out.targets.push({ what: 'the deli case', p: [X(uE - dl / 2), cs.rect[1] - 0.45], r: 0.35 }, { what: 'the deli', p: [X(uE - dl / 2), cs.rect[3] + 0.45], r: 0.3 });
      y1 = Math.min(y1, cs.rect[1] - 1.1);
      // (the coolers: dairy first, then drinks, from 1.4 m in to the deli's queue)
      const fw = sideWall(W, sd > 0), c0 = L.roll('cooler', 'grocery', { kind: ['reach-in'], goods: ['dairy'] }, { units: 4.5 }), c4 = L.fp(c0), perU = (c4.mx[0] - c4.mn[0]) / 4, cD = c4.mx[1] - c4.mn[1];
      let y = 1.4, run = 0;
      const yEnd = cs.rect[1] - 1.0;
      while (yEnd - y >= 2 * perU) {
        const n = Math.min(6, Math.floor((yEnd - y) / perU)), co = Object.assign(L.roll('cooler', 'grocery', { kind: ['reach-in'], goods: [run % 2 ? 'drinks' : 'dairy'] }, { units: n + 0.5 }), { frame: c0.frame, colors: c0.colors }), f = L.fp(co), wd = f.mx[0] - f.mn[0];
        if (y + wd > yEnd + 1e-6) break;
        L.put(co, fw.at(f.mx[1], 0.03), y + wd / 2, fw.a, 0, { role: 'coolers' });
        if (!run) out.targets.push({ what: 'the coolers', p: [fw.wx + fw.inX * (0.03 + cD + 0.45), y + wd / 2], r: 0.35 });
        y += wd + 0.01;
        run++;
      }
      if (run) u1 = Math.min(u1, W - 0.03 - cD - 1.0);
      // (produce across the front: one stand or two, their fronts to the door)
      const span0 = u1 - u0;
      if (span0 >= 3.0) {
        const n = span0 >= 4.0 ? 2 : 1, w = Math.min(2.4, (span0 - (n - 1) * 0.9) / n), sp = stand(w), sf = L.fp(sp), sdp = sf.mx[1] - sf.mn[1], sw0 = sf.mx[0] - sf.mn[0];
        for (let i = 0; i < n; i++) L.put(sp, X(u0 + (span0 - (n * sw0 + (n - 1) * 0.9)) / 2 + sw0 / 2 + i * (sw0 + 0.9)), y0 + 0.2 + sdp / 2, 0, 0, { role: 'produce stand' });
        out.targets.push({ what: 'the produce', p: [X(u0 + span0 / 2), y0 + 0.2 + sdp + 0.45], r: 0.35 });
        y0 += 0.2 + sdp + 1.0;
      }
    }
    // boutique, outfitter: fitting rooms on the back wall from past the staff door (in the staff's
    // sight from the cash wrap), clear of the restroom hall's door at the far end, a floor mirror
    // beyond them; the floor stops an aisle (1.2 m) short of their fronts
    if (apparel && W >= 5 && D >= 7) {
      const n = W >= 8 ? 3 : W >= 6.5 ? 2 : 1, fr0 = L.roll('apparel', aStyle, { kind: ['fitting'] }, { w: 1.0, d: 1.2 }), ff = L.fp(fr0), fw = ff.mx[0] - ff.mn[0];
      const uMax = W - (room.hasBack ? 1.5 : 0.05);
      let u = staffU + 0.45 + 0.6, front = D;
      for (let i = 0; i < n && u + fw <= uMax; i++) {
        const p = L.put(fr0, X(u + fw / 2), D - 0.03 - ff.mx[1], 0, 0, { role: 'fitting room' });
        front = Math.min(front, p.rect[1]);
        if (i === 0) out.targets.push({ what: 'a fitting room', p: [X(u + fw / 2), p.rect[1] - 0.5], r: 0.35 });
        u += fw;
      }
      const mi = L.roll('apparel', aStyle, { kind: ['mirror'] }), mf = L.fp(mi), mw = mf.mx[0] - mf.mn[0];
      if (front < D && u + 0.1 + mw <= uMax) L.put(mi, X(u + 0.1 + mw / 2), D - 0.03 - mf.mx[1], 0, 0, { role: 'mirror' });
      if (front < D) y1 = Math.min(y1, front - 1.2);
    }
    // a liquor store, a sake shop: the cooler doors across the back wall (beer, sake), from past the
    // staff door, clear of the restroom hall's door at the far end
    if (drink && W >= 4.5 && D >= 6) {
      const co0 = L.roll('cooler', 'konbini', { kind: ['reach-in'] }, { units: 4.5 }), c4 = L.fp(co0), perU = (c4.mx[0] - c4.mn[0]) / 4;
      const uEnd = W - (room.hasBack ? 1.5 : 0.05);
      let u = staffU + 0.45 + 0.3, front = D;
      while (uEnd - u >= 2 * perU) {
        const n = Math.min(6, Math.floor((uEnd - u) / perU)), co = Object.assign({}, co0, { units: n + 0.5 }), f = L.fp(co), wd = f.mx[0] - f.mn[0];
        if (u + wd > uEnd + 1e-6) break;
        const p = L.put(co, X(u + wd / 2), D - 0.03 - f.mx[1], 0, 0, { role: 'coolers' });
        if (front === D) out.targets.push({ what: 'the coolers', p: [X(u + wd / 2), p.rect[1] - 0.45], r: 0.35 });
        front = Math.min(front, p.rect[1]);
        u += wd + 0.01;
      }
      if (front < D) y1 = Math.min(y1, front - 1.1);
    }
    // the floor fixtures
    const span = u1 - u0;
    if (!grid) {
      // gondolas (shelves 0.4 m a side, end caps), 0.9 m aisles, down the floor's depth (a liquor
      // store's of bottles, cases of beer or sake stacked at their ends)
      const st = kind === 'general' || kind === 'marine' || grocery ? 'grocery' : drink ? 'liquor' : books ? 'bookstore' : cards ? null : 'drugstore';
      const mod = Object.assign({ module: ['90'] }, cards ? { goods: ['gifts', 'sundries'], frame: ['white', 'wood'], strip: ['none'] } : {});
      const ec = books ? L.roll('shelving', 'bookstore', { kind: ['island'], module: ['90'] }, { bays: 1.5, depth: 0.4 }) : drink ? L.roll('liquor', lStyle, { kind: ['crates'], mix: kind === 'sakaya' ? ['sake'] : ['beer'] }, { w: 0.9, d: 0.45 }) : L.roll('shelving', st, { kind: ['endcap'], ...mod }, { depth: 0.4 }), _ = variety && Object.assign(ec, { goods: 'toys' }), ef = L.fp(ec), eD = ef.mx[1] - ef.mn[1], eW = ef.mx[0] - ef.mn[0];
      const isl0 = L.roll('shelving', st, { kind: ['island'], ...mod }, { depth: 0.4 }), iD = depthOf(L, isl0), AI = books ? 1.0 : 0.9;
      const pitch = Math.max(iD, eW) + AI, nI = Math.floor((span + AI) / pitch), runLen = y1 - y0 - 2 * eD;
      // (a wide, shallow floor, its depth taken by the counter behind: the gondolas run across it
      // instead, an aisle through the middle of a long run)
      const nR = Math.floor((y1 - y0 + 0.1 + AI) / (iD + AI));
      if (runLen < 0.95 && nR > 0 && span >= 2 && kind !== 'marine') {
        const parts = span > 6 ? 2 : 1, len = (span - (parts - 1) * 1.1) / parts, bays = Math.min(6, Math.floor(len / 0.95));
        if (bays >= 1) for (let j = 0; j < nR; j++) for (let i = 0; i < parts; i++) {
          const y = (y0 + y1) / 2 + (j - (nR - 1) / 2) * (iD + AI);
          L.put(stocked(L, Object.assign({}, isl0, { bays: bays + 0.5, say: j }), 70 + j * 4 + i), X(u0 + len / 2 + i * (len + 1.1)), y, 0, 0, { role: 'gondola', group: 'row' + j + i });
          if (!i && !j) out.targets.push({ what: 'a gondola aisle', p: [X(u0 + len / 2), y - iD / 2 - 0.45], r: 0.3 });
        }
      }
      if (nI > 0 && runLen >= 0.95) for (let i = 0; i < nI; i++) {
        const ua = u0 + (span - (nI * pitch - AI)) / 2 + pitch * i + (pitch - AI) / 2, xx = X(ua);
        if (kind === 'marine') {
          // (a marine supply's islands are its gear: racks back to back down the floor, rope reels
          // facing one aisle and a parts board or a rod rack the other)
          const n = Math.ceil(runLen / 2.4), w = Math.min(2.4, runLen / n), grp = 'island' + i;
          for (const sdx of [-1, 1]) {
            const g = L.roll('gearwall', 'marine', { kind: [sdx < 0 ? 'ropes' : i % 2 ? 'rods' : 'parts'] }, { w, d: 0.4 }), gd = depthOf(L, g);
            for (let k = 0; k < n; k++) L.put(g, xx + sdx * (gd / 2 + 0.002), y0 + eD + w * (k + 0.5), sdx < 0 ? -Math.PI / 2 : Math.PI / 2, 0, { role: 'gear rack', group: grp });
          }
          out.targets.push({ what: 'a gear aisle', p: [X(ua + pitch / 2), (y0 + y1) / 2], r: 0.3 });
          continue;
        }
        // (a column clear of what shortened the floor, a dispensary beside it rather than before it,
        // runs on toward the back while it keeps a 0.9 m aisle round it: INTERIORS_GUIDE.md 1.7c)
        let y1c = y1;
        {
          const hw = Math.max(iD, eW) / 2 + 0.9, xa = Math.min(X(ua - hw), X(ua + hw)), xb = Math.max(X(ua - hw), X(ua + hw));
          const blocks = [...L.pieces.filter((q) => !q.on && !q.flat && q.z0 < 1.5).map((q) => q.rect), ...((out.inset && out.inset.rooms) || []).map((z) => z.rect), ...((out.inset && out.inset.walls) || []).map((w) => [w.x0, w.y0, w.x1, w.y1])];
          const clear = (yb) => !blocks.some((r) => r[0] < xb && r[2] > xa && r[1] < yb + eD + 0.9 && r[3] > y0);
          while (y1c + 0.1 <= yAll && clear(y1c + 0.1)) y1c += 0.1;
        }
        const runLenC = y1c - y0 - 2 * eD;
        const nb = Math.min(8, Math.floor(runLenC / 0.95)), parts = nb > 4 ? [Math.ceil(nb / 2), Math.floor(nb / 2)] : [nb];
        const gs = parts.map((b) => Object.assign(L.roll('shelving', st, { kind: ['island'], ...mod }, { bays: b + 0.5, depth: 0.4 }), { colors: isl0.colors, frame: isl0.frame, strip: isl0.strip, goods: variety ? VAR() : isl0.goods, say: i })); // (say: each aisle its own sign)
        const lens = gs.map((g) => widthOf(L, g)), gl = lens.reduce((a, b) => a + b, 0), ym = (y0 + y1c) / 2, grp = 'island' + i;
        let yy = ym - gl / 2;
        gs.forEach((g, k) => { L.put(g, xx, yy + lens[k] / 2, Math.PI / 2, 0, { role: 'gondola', group: grp }); yy += lens[k]; });
        L.put(ec, xx, ym - gl / 2 - ef.mx[1] + 0.005, 0, 0, { role: 'end cap', group: grp });
        L.put(ec, xx, ym + gl / 2 - ef.mn[1] - 0.005, Math.PI, 0, { role: 'end cap', group: grp });
        out.targets.push({ what: 'a gondola aisle', p: [X(ua + pitch / 2), ym], r: 0.3 });
      }
    } else {
      // apparel: a display table of folded goods first, past the decompression zone; then racks (round
      // and four-way in turn) on a grid, 0.9 m aisles; a gift shop: tables and stepped displays
      const giftsy = kind === 'gifts'; // (its tables each their own line of things: candles, toys, vases, local wares)
      const tb = giftsy ? goodsTable('gifts') : L.roll('apparel', apparel ? aStyle : 'gifts', { kind: ['table'], goods: apparel ? ['folded'] : ['gifts'], demo: [phones ? 'phones' : 'none'] }, { w: phones ? (W < 7 ? 1.2 : 1.6) : 1.4, d: phones ? (W < 7 ? 0.75 : 0.9) : 0.8 }), tf = L.fp(tb), tW = tf.mx[0] - tf.mn[0], tD = tf.mx[1] - tf.mn[1];
      let yA = y0;
      if (!market && !gallery && !beds && !antiques && !books && !general && kind !== 'outfitter' && span >= tW && y1 - y0 >= tD + 1.0) {
        L.put(tb, X(u0 + span / 2), y0 + tD / 2 + 0.2, 0, 0, { role: 'display table' });
        out.targets.push({ what: 'the display table', p: [X(u0 + span / 2), y0 + 0.2 + tD + 0.45], r: 0.35 });
        yA = y0 + 0.2 + tD + 0.9;
      }
            const make = (i) => (market ? stand(Math.max(1.4, Math.min(1.8, u1 - u0 - 0.05))) : beds ? L.roll('bed', 'showroom', { size: [['queen', 'full', 'king', 'twin'][i % 4]] }) : phones ? tb : gallery ? (i % 2 ? L.roll('sculpture', 'gallery', null) : L.roll('display', 'gallery', { kind: ['plinth'] })) : antiques || books ? L.roll('display', 'gallery', { kind: ['plinth'] }) : kind === 'gifts'
        ? (i % 2 ? L.roll('shelving', 'giftshop', { kind: ['stepped'] }, { bays: 1.5 }) : tb)
        : L.roll('apparel', aStyle, { kind: [i % 2 ? 'fourway' : 'round'] }, i % 2 ? { w: 1.3, d: 1.3 } : { w: 1.45 }));
      const works = gallery ? turnOf(['vessel', 'ring', 'heron', 'stones', 'twist', 'sail', 'knot', 'fluke']) : null; // (no two of a gallery's sculptures alike)
      const cellGoods = turnOf(general ? ['sweets', 'folded', 'hardware', 'toys', 'jars', 'candles', 'seasonal', 'housewares'] : giftsy ? ['candles', 'local', 'toys', 'vases', 'wrap', 'plush', 'teas', 'seasonal'] : ['boots', 'gear', 'fishing', 'folded']);
      const s0 = general ? goodsTable('jars') : make(0), s1 = general ? s0 : make(1), sx = Math.max(widthOf(L, s0), widthOf(L, s1)), sy = Math.max(depthOf(L, s0), depthOf(L, s1)), AI = gallery ? 1.8 : (phones && W >= 7) || beds ? 1.1 : 0.9, AX = beds ? 0.6 : AI, px = sx + AX, py = sy + AI;
      // (the grid across the whole floor past the cash wrap's queue: the counter's wall's stock, an
      // aisle off it, beyond the counter's far end)
      const uL = market ? u0 : WALL_D + 0.9, yQ = cy + cLen / 2 + 0.3 + 1.2, spanL = u1 - uL;
      const nx = Math.floor((spanL + AX) / px), ny = antiques || books || kind === 'outfitter' ? 0 : Math.floor((y1 - yA + AI) / py);
      let k = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const sp = beds ? make(i + j) : gallery ? ((i + j) % 2 ? L.roll('sculpture', 'gallery', { look: [works()] }) : make(0)) : general || (giftsy && (i + j) % 2 === 0) ? goodsTable(cellGoods()) : (i + j) % 2 ? s1 : s0, ua = uL + (spanL - (nx * px - AX)) / 2 + px * i + sx / 2, y = yA + (y1 - yA - (ny * py - AI)) / 2 + py * j + sy / 2;
        if (ua - sx / 2 < u0 - 1e-6 && y - sy / 2 < yQ) continue;
        const role = beds ? 'mattress' : phones ? 'demo table' : gallery ? 'plinth' : null;
        const pp = L.put(sp, X(ua), y, 0, 0, { role: role || (market ? (kind === 'grocer' ? 'produce stand' : 'fish case') : general ? 'display table' : giftsy ? (sp.family === 'shoptable' ? 'display table' : 'stepped display') : sp.kind === 'round' ? 'round rack' : 'four-way rack') });
        if (pp.seats && pp.seats.length) out.targets.push(...seatTargets(pp, 'a chair'));
        // (a mattress store dresses every other bed on a rug, a bedroom's look on the sales floor)
        if (beds && (i + j) % 2 === 0) {
          const bw = pp.rect[2] - pp.rect[0], rg = L.roll('homegoods', 'home', { kind: ['rug'] }, { w: Math.max(1.6, Math.min(2.7, bw + 0.5)), d: 1.8 });
          L.put(rg, (pp.rect[0] + pp.rect[2]) / 2, pp.rect[1] + 0.6, 0, 0, { role: 'rug' });
        }
        if (k++ === 0) out.targets.push({ what: 'the floor fixtures', p: [X(ua - sx / 2 - AI / 2), y], r: 0.3 });
      }
      // (a small mattress store the grid doesn't fit: the biggest beds that go one at a time, 0.75 m round each, from the far wall in)
      if (beds && !k) for (let i = 0; i < 4; i++) {
        for (const size of ['queen', 'full', 'twin']) {
          const sp = L.roll('bed', 'showroom', { size: [size] }), bw = widthOf(L, sp), bd = depthOf(L, sp);
          let got = null;
          for (let y = Math.max(1.5, bd / 2 + 1.1); y + bd / 2 <= D - (room.hasBack ? 1.0 : 0.3) && !got; y += 0.1) for (let u = W - 0.12 - bw / 2; u - bw / 2 >= 0.4 && !got; u -= 0.1) {
            const x = X(u), r = [x - bw / 2 - 0.75, y - bd / 2 - 0.85, x + bw / 2 + 0.75, y + bd / 2 + 0.3];
            if (!L.pieces.some((q) => !q.on && !q.flat && q.rect[0] < r[2] && q.rect[2] > r[0] && q.rect[1] < r[3] && q.rect[3] > r[1])) got = L.put(sp, x, y, 0, 0, { role: 'mattress' });
          }
          if (got) { if (got.seats && got.seats.length) out.targets.push(...seatTargets(got, 'a chair')); break; }
        }
        if (!L.pieces.some((q) => q.role === 'mattress')) break;
      }
      // (an outfitter: a tent pitched on the floor first, then racks, boots and gear on tables; a general store: barrels and
      // tables where its rows left room. Each wherever 0.85 m is left all round, off the way in and the queue)
      // (a greengrocer: bread, jars, flowers and sweets on tables between its stands)
      if (kind === 'outfitter' || general || kind === 'grocer') {
        const gro = kind === 'grocer', jpG = gro && isJP(room), table = (goods, look = tLook) => () => [L.roll('shoptable', 'rustic', Object.assign({ look: [look], goods: [goods] }, wood0), look === 'barrel' ? { w: 0.9, d: 0.7, h: 0.78 } : { w: 1.4, d: 0.8, h: 0.78 }), 'display table'], n0 = L.n; if (gro) L.n += 7900;
        const small = () => L.roll('shoptable', 'rustic', Object.assign({ look: ['barrel'], goods: [cellGoods()] }, wood0), { w: 0.9, d: 0.7, h: 0.78 }), g = () => [goodsTable(cellGoods()), 'display table'];
        const list = gro ? (jpG ? [table('jars', 'crates'), table('bouquets', 'barrel')] : [table('bread'), table('jars', 'crates'), table('bouquets', 'barrel'), table('sweets', 'barrel'), table('jars')]) : general ? [g, () => [small(), 'display table'], () => [small(), 'display table']] : [() => [L.roll('surplusfix', 'surplus', { kind: ['tent'] }), 'tent'], g, () => [make(0), 'round rack'], g, () => [make(1), 'four-way rack'], g, () => [make(0), 'round rack'], g];
        const lo = gro ? 1.55 : WALL_D + (general ? 0.85 : 0.8), qx = [Math.min(X(0), X(u0)), Math.max(X(0), X(u0))];
        const pitch = (all) => { for (const mk of all) {
          const [sp, role] = mk(), f = L.fp(sp), w = f.mx[0] - f.mn[0], d = f.mx[1] - f.mn[1]; let got = null;
          for (let y = (general ? y0 : 1.5) + d / 2; y + d / 2 <= y1 + 0.05 && !got; y += 0.1) for (let u = W - lo - w / 2; u - w / 2 >= lo && !got; u -= 0.1) {
            const x = X(u), r = [x - w / 2 - 0.85, y - d / 2 - 0.85, x + w / 2 + 0.85, y + d / 2 + 0.85];
            if (L.pieces.some((q) => !q.on && !q.flat && q.z0 < 1.5 && q.rect[0] < r[2] - 1e-6 && q.rect[2] > r[0] + 1e-6 && q.rect[1] < r[3] - 1e-6 && q.rect[3] > r[1] + 1e-6)) continue;
            if ((x - w / 2 < qx[1] && x + w / 2 > qx[0] && y - d / 2 < yQ - 0.6) || (Math.abs(x - door.x) < w / 2 + door.w / 2 + 0.1 && y - d / 2 < 2.0)) continue;
            got = L.put(sp, x - (f.mn[0] + f.mx[0]) / 2, y - (f.mn[1] + f.mx[1]) / 2, 0, 0, { role });
          }
        } };
        pitch(list);
        if (gro) L.n = n0;
        // (a floor the tent has all to itself: the tent out, clothes and gear on tables instead)
        const tent = kind === 'outfitter' && !L.pieces.some((p) => /^(display table|round rack|four-way rack)$/.test(p.role || '')) && L.pieces.findIndex((p) => p.role === 'tent');
        if (tent !== false && tent >= 0) { L.pieces.splice(tent, 1); pitch(list.slice(1)); }
      }
      if (antiques) antiqueRows(L, R, out, { X, u0, u1, uL, y0, y1, yQ, sd });
      if (books) bookFloor(L, R, out, { X, u0, u1, uL, y0, y1, yQ, sd, W });
      // (a phone shop shows its phones on two tables at least: more where the grid left floor free,
      // 0.9 m round each and 1.4 m off the side walls for their stock)
      if (phones) {
        const tables = () => L.pieces.filter((p) => p.role === 'demo table' || p.role === 'display table').length;
        for (let y = y0 + tD / 2 + 0.2; y + tD / 2 <= y1 && tables() < 2; y += 0.1) {
          for (let x = 1.4 + tW / 2; x + tW / 2 <= W - 1.4 && tables() < 2; x += 0.1) {
            const r = [x - tW / 2 - 0.9, y - tD / 2 - 0.9, x + tW / 2 + 0.9, y + tD / 2 + 0.9];
            if (L.pieces.some((q) => !q.on && !q.flat && q.z0 < 1.5 && q.rect[0] < r[2] && q.rect[2] > r[0] && q.rect[1] < r[3] && q.rect[3] > r[1])) continue;
            const pp = L.put(tb, x, y, 0, 0, { role: 'demo table' });
            out.targets.push({ what: 'the demo table', p: [x, pp.rect[1] - 0.45], r: 0.35 });
          }
        }
      }
    }
    // the walls: every metre of the customers' side carries stock (INTERIORS_GUIDE.md 4)
    const shelves = books ? (len) => { const b = Math.min(4, Math.floor((len - 0.05) / 0.95)); return b < 1 ? null : L.book.shelf('wall', b + 0.5); } : general ? rustic(turnOf(['pantry', 'hardware', 'boots', 'jars', 'housewares', 'gear', 'household', 'candles', 'seasonal'])) : variety ? ((run) => (len) => { const s = run(len); return s && Object.assign(s, { goods: VAR() }); })(shelfRun(L, 'drugstore', { module: ['90'], goods: ['toys'] })) : antiques ? shelfRun(L, 'antiques', { kind: ['wall'] }) : shelfRun(L, kind === 'general' || kind === 'marine' || grocery ? 'grocery' : 'drugstore', { module: ['90'], ...(apparel || kind === 'gifts' || cards ? { frame: ['wood', 'black'], strip: ['none'], back: ['solid', 'slatwall'] } : {}), goods: OWN ? OWN : kind === 'gifts' ? ['gifts', 'packaged'] : kind === 'pharmacy' ? ['sundries', 'packaged'] : kind === 'general' || grocery ? ['packaged', 'cans', 'snacks'] : ['packaged', 'sundries', 'snacks'] });
    const bay = (goods) => (len) => (len - 0.03 >= 0.9 ? L.roll('apparel', aStyle, { kind: ['wall'], goods }, { w: Math.min(2.4, len - 0.03) }) : null);
    const lWall = (mix, k = 'wall', hi = 2.4) => (len) => (len - 0.03 >= 0.9 ? L.roll('liquor', kind === 'sakaya' ? 'sakaya' : mix[0] === 'wine' ? 'wineshop' : 'liquorstore', { kind: [k], mix }, { w: Math.min(hi, len - 0.03) }) : null);
    const floor = books
      ? [{ make: shelves, role: 'wall shelves', repeat: true, step: 0.95 }]
      : cards
      ? [{ make: one(L, 'gearwall', 'party', { kind: ['balloons'] }), role: 'balloons', max: 1, near: 'counter' }, { make: one(L, 'gearwall', 'party', { kind: ['spinner'] }), role: 'card spinner', max: 2 }, { make: rackRun(L, 'store', { frame: ['wire', 'white'] }, 'magazine', { depth: 0.35, height: 1.6 }), role: 'card rack', repeat: true, max: 6, step: 0.1 }, { make: shelves, role: 'wall shelves', repeat: true }]
      : phones
      ? [{ make: one(L, 'gearwall', 'phones', { kind: ['headphones'] }), role: 'headphone wall', max: 1 }, { make: shelves, role: 'accessory wall', repeat: true }]
      : beds
      ? [{ make: shelves, role: 'pillow shelves', max: 2 }, { make: one(L, 'lounge', null, { kind: ['club'] }), role: 'chair', seat: true, max: 2 }]
      : gallery
      ? [{ make: bench(L, null, { kind: ['bench'], back: ['none'] }), role: 'bench', seat: true, max: 1 }, { make: one(L, 'display', 'gallery', { kind: ['plinth'] }), role: 'plinth', max: 4 }]
      : antiques
      ? [
          { make: (() => { const c = same(L, 'display', 'antiques', { kind: ['wall'] }); let n = 0; return () => stocked(L, c(), 900 + n++); })(), role: 'antiques case', repeat: true, max: 3 },
          ...['hutch', 'wardrobe', 'clock', 'dresser'].map((k) => ({ make: (() => { let n = 0; return () => stocked(L, L.antique(k), 950 + 10 * n++); })(), role: k === 'clock' ? 'tall clock' : k, max: 1 })),
          { make: shelves, role: 'wall shelves', repeat: true },
        ]
      : drink
      ? [{ make: lWall(lMix), role: 'bottle shelves', repeat: true, step: 0.2 }, ...(kind === 'liquor' ? [{ make: lWall(['wine'], 'rack', 1.8), role: 'wine rack', max: 3, step: 0.2 }] : [])]
      : market
        ? [...(kind === 'grocer' && isJP(room) ? ['sacks', 'vats'].map((k) => ({ make: (len) => (len >= 1.25 ? L.roll('tradefix', 'street', { kind: [k], goods: [k === 'vats' ? 'miso' : 'rice'], look: ['cedar'], species: ['pine'] }, { w: 1.1 }) : null), role: k === 'vats' ? 'miso vats' : 'rice sacks', max: 1, step: 0.2 })) : []), ...(kind === 'grocer' ? [{ make: (len) => (len - 0.03 >= 1.4 && !L.pieces.some((p) => p.role === 'produce stand') ? stand(Math.min(2.4, len - 0.03)) : null), role: 'produce stand', max: 1, step: 0.2 }, { make: rustic(turnOf(isJP(room) ? ['pantry', 'jars'] : ['pantry', 'jars', 'bread'])), role: 'wall shelves', max: 2, step: 0.2 }] : []), { make: (len) => (len - 0.03 >= 1.4 ? stand(Math.min(2.4, len - 0.03)) : null), role: kind === 'grocer' ? 'produce stand' : 'fish case', repeat: true, step: 0.2 }, { make: same(L, 'cooler', 'konbini', { kind: ['upright'], goods: ['drinks'] }, { units: 1.5 }), role: 'drinks cooler', max: 1 }]
      : apparel
      ? [...(kind === 'outfitter' ? [{ make: one(L, 'surplusfix', 'surplus', { kind: ['packs'] }), role: 'wall of packs', max: 1 }] : []), { make: kind === 'outfitter' ? ((cl, gear) => { let n = 0; return (len) => (n++ % 2 ? gear(len) || cl(len) : cl(len) || gear(len)); })(bay(['clothes', 'folded']), rustic(turnOf(['boots', 'gear', 'fishing', 'lures']))) : bay(['clothes', 'folded']), role: 'wall bay', repeat: true, step: 0.2 }, { make: one(L, 'apparel', aStyle, { kind: ['mirror'] }), role: 'mirror', max: 1 }]
      : kind === 'gifts'
        ? [{ make: shelves, role: 'wall shelves', repeat: true, max: 6 }, { make: bay(['folded']), role: 'wall bay', max: 2, step: 0.2 }]
        : [...(grocery ? [{ make: (len) => (len - 0.03 >= 1.2 ? stand(Math.min(2.4, len - 0.03)) : null), role: 'produce stand', max: 2, step: 0.2 }] : []), { make: shelves, role: 'wall shelves', repeat: true }, ...(grocery ? [] : kind !== 'pharmacy' ? [{ make: same(L, 'cooler', 'konbini', { kind: ['upright'], goods: ['drinks'] }, { units: 2.5 }), role: 'drinks cooler', max: 1 }] : [])];
    out.fill = {
      reach: 0.3, minRun: 0.3, minLeft: 0.28, skipStaff: true, slide: true,
      floor: [
        // (a marine supply's own gear on its walls first: a reel rack of rope, a board of anchors and fenders)
        ...(kind === 'marine'
          ? [
              { make: one(L, 'gearwall', 'marine', { kind: ['rods'] }), role: 'rod rack', max: 1 },
              { make: one(L, 'gearwall', 'marine', { kind: ['ropes'] }), role: 'rope rack', max: 1 },
              { make: one(L, 'gearwall', 'marine', { kind: ['outboard'] }), role: 'outboard motor', max: 1 },
              { make: one(L, 'gearwall', 'marine', { kind: ['parts'] }), role: 'parts board', max: 1 },
              { make: one(L, 'apparel', 'outfitter', { kind: ['wall'], goods: ['clothes'] }), role: 'foul-weather gear', max: 1 },
              { make: one(L, 'gearwall', 'marine', { kind: ['anchors'] }), role: 'anchor board', max: 1 },
            ]
          : []),
        ...floor,
        ...(OWN || gallery || antiques ? [] : [{ make: rackRun(L, 'store', { frame: ['white', 'black'], goods: books ? ['magazines'] : ['sundries', 'candy'] }, 'filler', { depth: 0.32, height: 1.35 }), role: 'filler shelf', repeat: true, step: 0.1 }]),
        { make: one(L, 'fixture', 'plant', null), role: 'plant', max: OWN ? 2 : 1, near: 'door' },
      ],
      decor: antiques ? { fix: { kind: ['frame', 'frame', 'clock', 'wheel', 'head'] }, make: (() => { const left = ['clocks', 'mirrors', 'platerail', 'figurehead'].filter((k) => k !== 'figurehead' || R() < 0.4); return () => { const k = left.shift(); return !k ? null : k === 'figurehead' ? L.roll('curio', 'antiques', { kind: [k] }) : stocked(L, L.roll('antwall', 'antiques', { kind: [k] }), 970); }; })() } : gallery ? { only: true, fix: { kind: ['frame'] }, make: ((hung) => () => L.roll('homeart', 'modern', { kind: [hung()], hang: ['one'], frame: ['gilt', 'black', 'white', 'natural'] }, { w: 1.4, h: 1.0 }))(turnOf(['landscape', 'abstract', 'sea', 'portrait', 'still', 'lines', 'abstract', 'botanical'])) } : { fix: { kind: ['frame', 'clock'] } },
    };
    if (gallery || antiques || beds || books) out.fill.floor.splice(out.fill.floor.findIndex((f) => f.role === 'filler shelf'), 1);
    out.floor = market ? L.roll('floor', 'store', { pattern: ['polished-concrete', 'sheet-vinyl', 'tile'], level: ['flush'] }) : L.roll('floor', 'store', antiques || general ? { pattern: ['wood-strip'], level: ['flush'] } : beds ? { pattern: ['wood-strip', 'polished-concrete', 'carpet'], level: ['flush'] } : apparel || ['gifts', 'sakaya', 'books', 'gallery'].includes(kind) ? { pattern: ['wood-strip', 'polished-concrete', 'carpet-tile'], level: ['flush'] } : { pattern: ['sheet-vinyl', 'polished-concrete', 'tile'], level: ['flush'] });
    out.wall = [0xf4f4f0, 0xeee8dc, 0xe8ecee, 0xf0ebe2][Math.floor(R() * 4)];
    if (kind === 'gallery') out.wall = 0xf8f8f6;
    if (books) out.wall = [0xe8dcc0, 0x8a4a42, 0x5a7a62, 0xf0e8d4, 0xd8c8a0][Math.floor(R() * 5)]; // (the shopfront's oxblood, bottle green, cream, old gold)
    if (antiques) out.wall = [0x7a9478, 0x9a5a4e, 0xd0b478, 0xece2c8, 0x6a8a9a][Math.floor(R() * 5)]; // (the shopfront's green, oxblood, old gold; cream; a deep blue)
    // (no rug laid on a carpet)
    if (/carpet/.test(out.floor.pattern)) for (let i = L.pieces.length - 1; i >= 0; i--) if (L.pieces[i].role === 'rug') L.pieces.splice(i, 1);
    out.doors = [{ x: XS(staffU), w: 0.9, wall: 'back', kind: 'staff' }];
    if (room.hasBack) out.restroom = { x: XS(W - 0.6), side: XS(0) < W / 2 ? 'right' : 'left' }; // (across from the staff door)
    return out;
  };

  // ---- back rooms (BACK_ROOMS_PLAN.md phase B) -----------------------------------------------------
  // When the building is deep enough, the front room stops at a partition (y = Df, WALL_T thick) and
  // the back zone behind it holds the trade's back room (a diner's kitchen, a konbini's stock room, a
  // cafe's back room) and a restroom, side by side across x, a cross wall between them. The front
  // recipe leaves a stretch of the partition free for the restroom's door (out.restroom) and names
  // the back room's door (out.doors[0]); the back room has the building's back exit.
  // a restroom's size: REST_W wide, at most REST_D deep (a single-user room, a bit over 3.5 sq m: an
  // accessible one's turning circle). Japan's is a toilet room a person's width (JP_WC), its door
  // narrower, no men's and women's pair; its sink the toilet tank's own.
  const REST_W = 1.7, REST_D = 2.2, JP_WC = { w: 1.05, d: 1.45, door: 0.7, jp: true };
  const isJP = (r) => r.region === 'jp' || r.recipe === 'izakaya' || (!r.region && r.recipe === 'konbini');
  // A room's accent (plan.accent, I.shell's key 'accent'): one wall in a second color (a feature
  // wall: the back wall behind the counter, or a side wall), or a two-tone wainscot round the
  // customers' walls (the lower part to a chair-rail height, the room's own paint above). Rolled
  // from the room's seed apart from the recipe's stream (a recipe may set its own: extra.accent,
  // false for none). By trade: a chain's brand color in a shop, deep colors in a restaurant or bar,
  // muted ones in an office or bank; Japan's rooms mostly plain white.
  const ACCENT = {
    shop: [0x2a4a8a, 0x8a2a2a, 0x2a6a4a, 0x2a2c30, 0x1a6a7a, 0xc8a050, 0x6a3a6a],
    cafe: [0x5a6a4a, 0xa85a3a, 0x2a3a4a, 0x3a2a24, 0xc89a5a, 0x3a5a5a],
    restaurant: [0x5a1a1e, 0x1e3a2a, 0x1e2a4a, 0x3a2a24, 0xa8743a, 0x4a3a2a],
    bar: [0x2a1e1a, 0x1e2a2a, 0x3a1a1e, 0x24242a, 0x3a3020],
    diner: [0xc83a32, 0x2a6a8a, 0x2a4a3a, 0xe8c040],
    salon: [0x2a2c30, 0xd8b8b0, 0x8a9a7e, 0x3a4a5a, 0xc8a8b8],
    office: [0x2a4a6a, 0x5a6a5a, 0x8a6a4a, 0x3a3c40],
    // (a bank's own colors on one wall: brand blue, green, gold, slate, sand; never near-black over a
    // dark floor)
    bank: [0x7a9ccc, 0x8ab8a0, 0xd8bc80, 0xa8b4c0, 0xe0d4b8],
    hall: [0x5a1a1e, 0x1e2a4a, 0x3a2a24, 0xc8a870],
    home: [0x8a9a7e, 0x5a6a7a, 0xc8b8a0, 0x9a7a6a, 0x3a4a5a],
    countershop: [0x7a8468, 0xb09a78, 0x8a6a50, 0x6a7478, 0xc0a890],
  };
  const ACCENT_ODDS = { konbini: 0, gaming: 0, civic: 0.2, laundromat: 0.35, cleaners: 0.35, countershop: 0.3, izakaya: 0.3, home: 0.35, bank: 0.5, office: 0.5, hall: 0.5 };
  I.rollAccent = (r) => {
    const rr = F.rng((((r.seed | 0) * 31) ^ 0x5bd1e995) >>> 0), jp = isJP(r), odds = ACCENT_ODDS[r.recipe] ?? (jp ? 0.25 : 0.6);
    if (rr() >= odds) return null;
    const pal = ACCENT[r.recipe] || ACCENT.shop;
    const color = pal[Math.floor(rr() * pal.length)];
    if (rr() < 0.3) return { mode: 'wainscot', walls: ['back', 'left', 'right'], z1: +(0.9 + 0.15 * rr()).toFixed(2), color };
    const u = rr();
    return { mode: 'wall', walls: [u < 0.65 ? 'back' : u < 0.83 ? 'left' : 'right'], z1: null, color };
  };
  const restSize = (r) => (isJP(r) ? JP_WC : { w: REST_W, d: REST_D, door: 0.85, jp: false });
  const restEnd = (y0, D, d = REST_D) => (D - y0 - d - WALL_T >= 0.4 ? +(y0 + d).toFixed(3) : D);
  const WALL_T = K.WALL_T;
  I.WALL_T = WALL_T;
  // (the back zone: js/interior-kinds.js K.backZone, the 2D side's services plan reads it too)
  const backZone = K.backZone;
  // put spec against a wall of zone rect Z = [x0, y0, x1, y1] ('n' at y0, 's' at y1, 'w' at x0, 'e' at
  // x1), facing into the zone, s along the wall from its low end (x or y) to the piece's near side;
  // o.gap: from the wall to the piece's back (2 cm), o.z, and L.put's options
  const onWall = (L, Z, wall, s, spec, o = {}) => {
    const fp = L.fp(spec), n = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[wall], a = Math.atan2(n[0], -n[1]);
    const alongX = wall === 'n' || wall === 's', ex = [Math.cos(a), Math.sin(a)], sg = (alongX ? ex[0] : ex[1]) > 0 ? 1 : -1;
    const c = (alongX ? Z[0] : Z[1]) + s + (sg > 0 ? -fp.mn[0] : fp.mx[0]);
    const back = fp.mx[1] + (o.gap != null ? o.gap : 0.02), base = { n: Z[1], s: Z[3], w: Z[0], e: Z[2] }[wall];
    const d = base + (wall === 'n' || wall === 'w' ? back : -back);
    return L.put(spec, alongX ? c : d, alongX ? d : c, a, o.z || 0, o);
  };
  const widthOf = (L, spec) => { const f = L.fp(spec); return f.mx[0] - f.mn[0]; };
  // a run of specs along a wall from s0 to s1, stepping over the avoid intervals; a spec that will not
  // fit is left out. Returns the pieces placed (each with .s, where it starts)
  const runAlong = (L, Z, wall, s0, s1, specs, avoid = [], o = {}) => {
    const out = [];
    let s = s0;
    for (const sp of specs) {
      if (!sp) continue;
      const w = widthOf(L, sp);
      let t = s, moved = true;
      while (moved) { moved = false; for (const [a, b] of avoid) if (t < b && t + w > a) { t = b; moved = true; } }
      if (t + w > s1) continue;
      const p = onWall(L, Z, wall, t, sp, o);
      p.s = t; out.push(p);
      s = t + w + (o.space != null ? o.space : 0.03);
    }
    return out;
  };
  // the point 0.55 m in front of a piece standing on a wall (where a walker stands to use it)
  const before = (p, d = 0.55) => { const f = [Math.sin(p.a), -Math.cos(p.a)], c = [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2], h = Math.abs(f[0]) > 0.5 ? (p.rect[2] - p.rect[0]) / 2 : (p.rect[3] - p.rect[1]) / 2; return [c[0] + f[0] * (h + d), c[1] + f[1] * (h + d)]; };
  const floorOf = (L, pats) => L.roll('floor', null, { pattern: pats, level: ['flush'] });
  // where the side walls' runs start (s from the partition): an aisle's clear past the room's door when
  // it is near that wall (clear), else 0.6 m
  // (c.sideMin: a side's runs starting at least that far in, past the way to the stairs down)
  const sides = (c, Z, clear = 1.15) => { const m = c.sideMin || {}; return { w: Math.max(m.w || 0, c.innerX - Z[0] < 1.3 ? clear : 0.6), e: Math.max(m.e || 0, c.innerX - Z[0] > Z[2] - Z[0] - 1.3 ? clear : 0.6) }; };
  // how far a run along the back wall reaches into the room (at least min), and 5 cm more
  const lineDepth = (line, min) => Math.max(min, ...line.map((p) => p.rect[3] - p.rect[1])) + 0.05;
  // the targets in front of pieces on a wall (what: their name, else 'the' and their kind)
  const aim = (t, ps, what) => { for (const p of ps) t.push({ what: what || 'the ' + (p.spec.kind || p.family), p: before(p), r: 0.35 }); };
  // a wire rack of goods (in the kitchen's style unless told), 1.2 m by 0.46 unless told
  const wireRack = (L, goods, w = 1.2, style = 'kitchen', fix = {}) => L.roll('rack', style, Object.assign({ kind: ['wire'], goods }, fix), { w, d: 0.46 });
  // a side run stops an aisle (0.95 m) short of the back wall's line: one stands at the line with
  // the run behind
  const AISLE = 0.95;
  // (where a side wall's run ends: an aisle before the back wall's line, or 0.25 m short of stairs
  // down along the back wall at that end, c.backDeep)
  const endOf = (c, wall, dep, deepS) => Math.min(dep - deepS - AISLE, c.backDeep && c.backDeep[wall] != null ? dep - c.backDeep[wall] : Infinity);
  const BACK = (I.BACK = {});
  // the kitchen (INTERIORS_GUIDE.md 3, "Back of house: dish pit, stores, bussing"): the cook line on
  // the back wall (range under its hood, the fryer, a worktable under an overshelf, the pot sink);
  // the dish pit beside the door from the floor, on the partition or down the side wall the door is
  // by (the soiled table with its scrap sink and pre-rinse nearest the door, the door-type machine,
  // the clean table, then the racks of clean dishes toward the line; a small kitchen's
  // three-compartment sink and a drying rack); the hand sink on the door's other side; a walk-in in
  // a back corner of a big kitchen, else reach-ins; dry stores (sacks, cans, cases), produce (a rack
  // of lugs, a dunnage of sacks) and ingredient bins down the walls left; a prep table in the middle
  // when it is deep enough; quarry tile
  BACK.kitchen = (L, Z, c) => {
    const st = 'diner', len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [], walls = [], R = c.R, H = c.H || 3;
    const doorS = c.innerX - Z[0], doorWall = doorS < len / 2 ? 'w' : 'e';
    // ---- a walk-in in a back corner (a big kitchen): its front facing the room, its box behind; on
    // the side away from the door from the floor first (the guide: a bar's 1.8 x 1.8, a full-service
    // kitchen's 2.4 deep)
    const avoidS = c.avoidS.slice();
    // (the building's services plan, K.servicesPlan: the hood where the roof's exhaust fan stands over
    // it (its middle hoodS along the back wall), the walk-in only where its condensing unit is outside)
    const sv = L.room.services, ph = sv && (sv.hoods || []).find((q) => !q.line && q.x > Z[0] + 0.75 && q.x < Z[2] - 0.75 && Math.abs(q.y - Z[3]) < 0.8);
    const hoodS = ph ? ph.x - Z[0] : null, walkAvoid = hoodS != null ? [[hoodS - 0.8, hoodS + 0.8]] : [];
    let wk = null;
    const wd = dep >= 5.2 ? 2.4 : 1.8, ww = len >= 7 ? 2.4 : 1.8;
    if (H >= 2.6 && len >= 5.2 && dep >= wd + 0.95 + 0.85 + 0.9 && len * dep >= 26 && !(sv && !sv.walkin)) {
      for (const side of doorWall === 'w' ? ['e', 'w'] : ['w', 'e']) {
        const s = side === 'w' ? 0 : len - ww;
        if (c.backDeep && c.backDeep[side] != null) continue;
        if ([...avoidS, ...walkAvoid].some(([u, v]) => s - WALL_T - 0.05 < v && s + ww + WALL_T + 0.05 > u)) continue;
        const sp = L.roll('kitchen', st, { kind: ['walkin'] }, { w: ww, h: Math.min(2.4, H - 0.1) }), f = L.fp(sp);
        const p = onWall(L, Z, 's', s, sp, { role: 'walk-in', gap: wd - (f.mx[1] - f.mn[1]) });
        const yF = p.rect[1];
        if (s > 0.01) walls.push({ x0: Z[0] + s - WALL_T, y0: yF - 0.001, x1: Z[0] + s, y1: Z[3], caps: true });
        if (s + ww < len - 0.01) walls.push({ x0: Z[0] + s + ww, y0: yF - 0.001, x1: Z[0] + s + ww + WALL_T, y1: Z[3], caps: true });
        walls.push({ x0: Z[0] + s, y0: p.rect[1], x1: Z[0] + s + ww, y1: p.rect[3], z0: p.z1, caps: true });
        t.push({ what: 'the walk-in', p: before(p, 0.7), r: 0.35 });
        avoidS.push([s - WALL_T - 0.05, s + ww + WALL_T + 0.05]);
        wk = { p, side, s, deep: Z[3] - yF };
        break;
      }
    }
    // ---- the dish pit by the door from the floor ----------------------------------------------------
    // (the stretches of partition either side of the door, to the wall or the pass; the side wall the
    // door is by, from past the door's swing to an aisle short of the line)
    const dI = c.avoidN.find(([u, v]) => doorS > u && doorS < v) || [doorS - 0.55, doorS + 0.55];
    const others = c.avoidN.filter((q) => q !== dI);
    const lowEnd = Math.max(0.05, ...others.filter(([, v]) => v <= dI[0] + 1e-6).map(([, v]) => v));
    const highEnd = Math.min(len - 0.05, ...others.filter(([u]) => u >= dI[1] - 1e-6).map(([u]) => u));
    const sd = sides(c, Z);
    let lineDeep = 0.96;
    const deepAt = (side) => (wk && wk.side === side ? Math.max(lineDeep, wk.deep) : lineDeep);
    const nearSide = Math.min(doorS, len - doorS) < 1.6 ? doorWall : null;
    // (candidate runs: [wall, s from, direction, room]; the partition's side away from the pass first)
    const passAt = others.find(([u]) => u >= dI[1]) ? 'hi' : others.find(([, v]) => v <= dI[0]) ? 'lo' : null;
    const nRun = { lo: ['n', dI[0], -1, dI[0] - lowEnd], hi: ['n', dI[1], 1, highEnd - dI[1]] };
    const runs = (passAt === 'hi' ? ['lo', 'hi'] : passAt === 'lo' ? ['hi', 'lo'] : nRun.lo[3] >= nRun.hi[3] ? ['lo', 'hi'] : ['hi', 'lo']).map((k) => nRun[k]);
    if (nearSide) runs.splice(1, 0, [nearSide, sd[nearSide], 1, endOf(c, nearSide, dep, deepAt(nearSide)) - sd[nearSide]]);
    // (then the far side wall, the last resorts after the far side of the pass)
    const farSide = nearSide === 'w' ? 'e' : nearSide === 'e' ? 'w' : doorWall === 'w' ? 'e' : 'w', farRun = [farSide, sd[farSide], 1, endOf(c, farSide, dep, deepAt(farSide)) - sd[farSide]];
    // (the far side of the pass, the last resort)
    if (passAt === 'hi') {
      const g = others.filter(([u]) => u >= dI[1]).sort((p, q) => p[0] - q[0])[0], nx = Math.min(len - 0.05, ...others.filter(([u]) => u >= g[1]).map(([u]) => u));
      runs.push(['n', g[1], 1, nx - g[1]]);
    } else if (passAt === 'lo') {
      const g = others.filter(([, v]) => v <= dI[0]).sort((p, q) => q[1] - p[1])[0], nx = Math.max(0.05, ...others.filter(([, v]) => v <= g[0]).map(([, v]) => v));
      runs.push(['n', g[0], -1, g[0] - nx]);
    }
    runs.push(farRun);
    // lay specs along wall from s0 in direction dir, edge to edge (a negative gap butts pieces that
    // overhang their own width: the machine's hood and handle over the tables' ends)
    const placedOn = [];
    const along = (wall, s0, dir, specs, gaps, o = {}) => {
      let s = s0;
      return specs.map((sp, i) => {
        const w = widthOf(L, sp);
        if (i) s += dir * gaps[i - 1];
        const p = onWall(L, Z, wall, dir > 0 ? s : s - w, sp, Object.assign({ gap: wall === 'n' ? 0 : 0.02 }, o[i] || {}));
        p.wall = wall; placedOn.push(p);
        s += dir * w;
        return p;
      });
    };
    // (which way the dishes travel, as the dish tables' flow: their own +x is ltr)
    const flowOf = (wall, dir) => { const a = { n: Math.PI, s: 0, w: Math.PI / 2, e: -Math.PI / 2 }[wall], ax = wall === 'n' || wall === 's' ? Math.cos(a) : Math.sin(a); return ax * dir > 0 ? 'ltr' : 'rtl'; };
    const ext = (sp) => (widthOf(L, sp) - sp.w) / 2;
    let pit = null, pitRun = null, sinkInPit = false, pitLate = false;
    // (a door-type machine in a kitchen of 22 sq m and more: a smaller one keeps its walls for stores)
    for (const full of len * dep >= 22 ? [true, false] : [false]) {
      for (const run of runs) {
        const [wall, s0, dir, room] = run, flow = flowOf(wall, dir);
        if (full && room >= 2.95) {
          const extra = room - 2.95;
          const soiled = L.roll('kitchen', st, { kind: ['dishtable'], side: ['soiled'], flow: [flow] }, { w: Math.min(2.0, 1.4 + extra * 0.4) });
          const mach = L.roll('kitchen', st, { kind: ['dishmachine'] });
          const clean = L.roll('kitchen', st, { kind: ['dishtable'], side: ['clean'], flow: [flow] }, { w: Math.min(1.5, 0.75 + extra * 0.3) });
          const specs = [soiled, mach, clean], gaps = [-ext(mach) - ext(soiled), -ext(mach) - ext(clean)];
          const used = widthOf(L, soiled) + widthOf(L, mach) + widthOf(L, clean) + gaps[0] + gaps[1];
          // (the racks of clean dishes past the clean table, toward the line: a dish-rack dolly, a wire
          // rack of racks when there is the room)
          let left = room - used - 0.03;
          if (left >= 0.6) { specs.push(L.roll('kitchen', st, { kind: ['rackdolly'] }, { h: 0.85 + 0.5 * R() })); gaps.push(0.04); left -= 0.6; }
          if (left >= 0.7) { specs.push(L.roll('rack', 'kitchen', { kind: ['wire'], goods: ['dishes'] }, { w: Math.min(1.2, left - 0.05), d: 0.56 })); gaps.push(0.04); }
          pit = along(wall, s0, dir, specs, gaps, { 0: { role: 'dish table', group: 'dish pit' }, 1: { role: 'dish machine', group: 'dish pit' }, 2: { role: 'dish table', group: 'dish pit' }, 3: { role: 'dish racks' }, 4: { role: 'dish racks' } });
          pitRun = run;
          // (the clean table's overshelf of plates and pans, clear of the machine's handle)
          const cl = pit[2], cw = widthOf(L, clean);
          if (cw - 0.12 >= 0.6 && H >= 2.5) {
            const os = L.roll('kitchen', st, { kind: ['overshelf'], shelves: ['single'] }, { w: Math.min(cw - 0.12, 1.2), d: 0.36 }), of = L.fp(os), ow = widthOf(L, os);
            const mid = wall === 'n' || wall === 's' ? (cl.rect[0] + cl.rect[2]) / 2 - Z[0] : (cl.rect[1] + cl.rect[3]) / 2 - Z[1];
            onWall(L, Z, wall, mid - ow / 2, os, { gap: 0, z: of.atZ || 1.55, role: 'overshelf' });
          }
          break;
        }
        if (!full && room >= 2.15) {
          // the small kitchen's dish pit: the three-compartment sink and a drying rack of dish racks
          const sink = L.roll('kitchen', st, { kind: ['sink3'] }, { w: Math.min(1.8, Math.max(1.5, room - 0.7)) });
          // (no closet: the mop sink beside it on the same plumbing wall when the drying rack won't go
          // too; the rack then packed first of the stores)
          const mop = c.closet === false ? L.roll('restroom', 'staff', { kind: ['mopsink'] }) : null;
          const rk = L.roll('rack', 'kitchen', { kind: ['wire'], goods: ['dishes'] }, { w: Math.min(1.2, Math.max(0.61, room - widthOf(L, sink) - 0.06 - (mop ? widthOf(L, mop) + 0.04 : 0))), d: 0.56 });
          const all3 = mop && widthOf(L, sink) + widthOf(L, rk) + widthOf(L, mop) + 0.08 <= room;
          if (mop && !all3 && widthOf(L, sink) + widthOf(L, mop) + 0.04 <= room) { pit = along(wall, s0, dir, [sink, mop], [0.04], { 0: { role: 'sink' }, 1: { role: 'mop sink' } }); pitLate = true; }
          else pit = along(wall, s0, dir, all3 ? [sink, rk, mop] : [sink, rk], [0.04, 0.04], { 0: { role: 'sink' }, 1: { role: 'drying rack' }, 2: { role: 'mop sink' } });
          pitRun = run; sinkInPit = true;
          break;
        }
      }
      if (pit) break;
    }
    // (a kitchen with no stretch for both: the sink alone by the door, its drying rack the first of the
    // stores packed)
    let dryingRack = pitLate;
    if (!pit) for (const run of runs) if (run[3] >= 1.55) {
      pit = along(run[0], run[1], run[2], [L.roll('kitchen', st, { kind: ['sink3'] }, { w: 1.5 })], [], { 0: { role: 'sink' } });
      pitRun = run; sinkInPit = true; dryingRack = true;
      break;
    }
    aim(t, (pit || []).slice(0, 3));
    // the hand sink by the door: the partition's other side (or the side the pit isn't)
    const hsRun = [pitRun === nRun.lo ? nRun.hi : nRun.lo, nRun.hi].find((q) => q !== pitRun && q[3] >= 0.5);
    if (hsRun) along('n', hsRun[1], hsRun[2], [L.roll('kitchen', st, { kind: ['handsink'] })], [], { 0: { role: 'hand sink' } });
    // ---- the cook line's core on the back wall: the range under its hood, the fryer, a worktable
    const range = L.roll('kitchen', st, { kind: ['range'] }, { w: len >= 5 && R() < 0.5 ? 1.2 : 0.9 });
    // (its third piece: a worktable; a small kitchen's refrigerated prep table, worktop and cold store; the three-compartment
    // sink when no wall by the door took the dish pit)
    const third = !pit ? L.roll('kitchen', st, { kind: ['sink3'] }, { w: 1.5 }) : len * dep < 22 ? L.roll('kitchen', st, { kind: ['prepfridge'] }, { w: 1.2 }) : L.roll('kitchen', st, { kind: ['worktable'], splash: ['splash'] }, { w: len >= 5 ? 1.2 : 0.9, d: 0.76 });
    const fryer = L.roll('equipment', st, { kind: ['fryer'] });
    let line = null;
    // (the range under the plan's hood first, the rest of the line round it)
    if (hoodS != null) {
      // (nudged up to 0.25 m to clear the doors' ways: the fan outside stays over the hood)
      const rw = widthOf(L, range), s0 = [0, -0.1, 0.1, -0.2, 0.2, -0.25, 0.25].map((d) => Math.max(0.05, Math.min(len - 0.05 - rw, hoodS - rw / 2 + d))).find((t) => Math.abs(t + rw / 2 - hoodS) <= 0.26 && !avoidS.some(([u, v]) => t < v && t + rw > u));
      // (then packed toward its end of the wall, as far as the hood's 0.26 m allows: the line runs on
      // from it toward the middle with the most wall left)
      // (whichever way leaves the longer stretch of wall past the range and its fryer: a small
      // kitchen's drying rack goes there)
      let sA = s0;
      if (sA != null) {
        const ok = (t) => t >= 0.05 && t + rw <= len - 0.05 && Math.abs(t + rw / 2 - hoodS) <= 0.26 && !avoidS.some(([u, v]) => t < v && t + rw > u);
        // (the longest stretch of the wall free of the doors' ways and the pieces)
        const free = (used) => {
          const cuts = [...avoidS, ...used].sort((p, q) => p[0] - q[0]);
          let at = 0.05, m = 0;
          for (const [u, v] of cuts) { m = Math.max(m, u - at); at = Math.max(at, v); }
          return Math.max(m, len - 0.05 - at);
        };
        const fw = widthOf(L, fryer), left = (t) => {
          const c = t + rw / 2, d0 = c < len / 2 ? 1 : -1;
          for (const d of [d0, -d0]) {
            const f0 = d > 0 ? t + rw + 0.02 : t - 0.02 - fw;
            if (f0 < 0.05 || f0 + fw > len - 0.05 || avoidS.some(([u, v]) => f0 < v && f0 + fw > u)) continue;
            return free([[t, t + rw], [f0, f0 + fw]]);
          }
          return free([[t, t + rw]]);
        };
        let best = null;
        for (const out of [-1, 1]) {
          let t = s0;
          while (ok(t + out * 0.02)) t += out * 0.02;
          if (best == null || left(t) > left(best) + 0.01) best = t;
        }
        sA = best;
      }
      if (sA != null) {
        const s0 = sA, p0 = onWall(L, Z, 's', s0, range);
        p0.s = s0;
        // (the fryer beside the range under the hood, toward the room's middle first, else the other
        // side; the third piece past it, a worktable (its overshelf) clear of the hood)
        const hw0 = Math.max(1.2, rw + 0.3) / 2 + 0.08, c0 = s0 + rw / 2, taken = [[s0 - 0.02, s0 + rw + 0.02]];
        const dir0 = c0 < len / 2 ? 1 : -1;
        const besideOf = (sp, clearHood) => {
          const w = widthOf(L, sp), lo0 = Math.min(...taken.map((q) => q[0])), hi0 = Math.max(...taken.map((q) => q[1]));
          for (const dir of [dir0, -dir0]) {
            const s1 = dir > 0 ? Math.max(hi0, clearHood ? c0 + hw0 : 0) : Math.min(lo0, clearHood ? c0 - hw0 : len) - w;
            if (s1 < 0.05 || s1 + w > len - 0.05 || avoidS.some(([u, v]) => s1 < v && s1 + w > u)) continue;
            const p = onWall(L, Z, 's', s1, sp);
            p.s = s1; taken.push([s1 - 0.02, s1 + w + 0.02]);
            return [p];
          }
          return runAlong(L, Z, 's', 0.05, len - 0.05, [sp], [...avoidS, ...taken, ...(clearHood ? [[c0 - hw0, c0 + hw0]] : [])], { space: 0.02 });
        };
        const fr = besideOf(fryer, false), th = besideOf(third, third.kind === 'worktable');
        line = [p0, ...fr, ...th];
      }
    }
    if (!line) line = runAlong(L, Z, 's', 0.05, len - 0.05, [range, fryer, third], avoidS, { space: 0.02 });
    lineDeep = Math.max(lineDepth(line, 0.9), 0.9);
    if (!pit && line.some((p) => p.spec.kind === 'sink3')) { pit = line.filter((p) => p.spec.kind === 'sink3'); pitRun = ['s', 0, 1, 0]; sinkInPit = true; dryingRack = true; }
    const rp = line.find((p) => p.spec.kind === 'range');
    let hoodP = null;
    if (rp && H >= 2.75) {
      // (the hood over the range, within the stretch of wall the range stands in)
      const hood = L.roll('equipment', st, { kind: ['hood'] }, { w: Math.max(1.2, widthOf(L, rp.spec) + 0.3), d: 0.9 }), hw = widthOf(L, hood), rw = widthOf(L, rp.spec);
      const lo = Math.max(0, ...avoidS.filter(([, v]) => v <= rp.s + 0.01).map(([, v]) => v)), hi = Math.min(len, ...avoidS.filter(([u]) => u >= rp.s + rw - 0.01).map(([u]) => u));
      if (hi - lo >= hw) hoodP = onWall(L, Z, 's', Math.max(lo, Math.min(hi - hw, rp.s + rw / 2 - hw / 2)), hood, { role: 'hood', gap: 0 });
    }
    // ---- the walls left: segments to pack the stores into ----------------------------------------
    const lineEnd = line.length ? Math.max(...line.map((p) => p.s + widthOf(L, p.spec))) : 0.05;
    const nPieces = placedOn.filter((p) => p.wall === 'n');
    // (how far down a side wall the partition's run in that corner reaches: past its depth, and past
    // the aisle before it when it is narrow enough to be reached only from in front of the corner)
    const nDepthAt = (side) => Math.max(0, ...nPieces.filter((p) => (side === 'w' ? p.rect[0] - Z[0] : Z[2] - p.rect[2]) < 0.95).map((p) => p.rect[3] - Z[1] + (Math.abs((p.rect[0] + p.rect[2]) / 2 - (side === 'w' ? Z[0] : Z[2])) < 1.5 ? 0.92 : 0)));
    const segs = [];
    for (const side of ['w', 'e']) {
      const sidePit = placedOn.filter((p) => p.wall === side), s1 = endOf(c, side, dep, deepAt(side));
      // (down the door's wall, an aisle past the partition's run first: the way in from the door)
      let s0 = Math.max(sd[side], nDepthAt(side) > 0 ? nDepthAt(side) + 0.03 : 0, side === nearSide ? Math.max(0, ...nPieces.map((p) => p.rect[3] - Z[1])) + 0.95 : 0);
      if (sidePit.length) s0 = Math.max(s0, ...sidePit.map((p) => p.rect[3] - Z[1] + 0.04));
      if (s1 - s0 >= 0.3) segs.push({ wall: side, s0, s1, cur: s0, avoid: [] });
    }
    const sideUsed = (side) => segs.some((q) => q.wall === side) || placedOn.some((p) => p.wall === side);
    // (the partition left: past the pit and the hand sink, clear of the pass, short of a side's run)
    {
      const nUsed = nPieces.map((p) => [p.rect[0] - Z[0] - 0.03, p.rect[2] - Z[0] + 0.03]);
      const a = sideUsed('w') ? 0.95 : 0.05, b = len - (sideUsed('e') ? 0.95 : 0.05);
      if (b - a >= 0.3) segs.push({ wall: 'n', s0: a, s1: b, cur: a, avoid: c.avoidN.concat(nUsed) });
    }
    // (the line set under the plan's hood: the back wall either side of it and its hood)
    if (hoodS != null) {
      const used = line.map((p) => [p.s - 0.02, p.s + widthOf(L, p.spec) + 0.02]);
      // (nothing tall under the hood)
      if (hoodP) used.push([hoodP.rect[0] - Z[0] - 0.02, hoodP.rect[2] - Z[0] + 0.02]);
      segs.push({ wall: 's', s0: 0.05, s1: len - 0.05, cur: 0.05, avoid: avoidS.concat(used) });
    } else if (len - 0.05 - lineEnd >= 0.3) segs.push({ wall: 's', s0: lineEnd + 0.02, s1: len - 0.05, cur: lineEnd + 0.02, avoid: avoidS });
    // put spec on the first segment of the walls asked (in that order) where it fits
    const placed = [];
    const pack = (spec, prefs, role) => {
      if (!spec) return null;
      const w = widthOf(L, spec);
      for (const wall of prefs) for (const g of segs) {
        if (g.wall !== wall) continue;
        let s = g.cur, moved = true;
        while (moved) { moved = false; for (const [u, v] of g.avoid) if (s < v && s + w > u) { s = v; moved = true; } }
        if (s + w > g.s1 + 1e-6) continue;
        // (on the partition, an aisle kept past what stands out from a side wall near its corner)
        if (wall === 'n') {
          const fd = L.fp(spec).mx[1] - L.fp(spec).mn[1], near = placed.concat(placedOn).filter((q) => (q.wall === 'w' || q.wall === 'e') && q.rect[1] - Z[1] < fd + 0.95);
          if (near.some((q) => q.wall === 'w' && s < q.rect[2] - Z[0] + 0.95) || near.some((q) => q.wall === 'e' && s + w > q.rect[0] - Z[0] - 0.95)) continue;
        }
        const p = onWall(L, Z, wall, s, spec, { gap: wall === 'n' ? 0 : 0.02, role });
        g.cur = s + w + (wall === 's' ? 0.02 : 0.04);
        p.wall = wall; placed.push(p);
        return p;
      }
      return null;
    };
    const dryW = doorWall === 'w' ? 'e' : 'w', coldW = wk ? wk.side : dryW === 'w' ? 'e' : 'w';
    const SIDES = [dryW, doorWall], STORE = [...SIDES, 'n', 's'];
    // the stores the kitchen must have: cold (reach-ins, or a walk-in), dry stores and produce (each
    // narrower when it won't go in); the mop sink when there's no closet
    const tryWidths = (mk, ws, prefs, role) => { for (const w of ws) { const p = pack(mk(w), prefs, role); if (p) return p; } return null; };
    // (no pit yet: the three-compartment sink on whatever wall will take it, before the stores)
    if (!pit) { const q = pack(L.roll('kitchen', st, { kind: ['sink3'] }, { w: 1.5 }), STORE, 'sink'); if (q) { pit = [q]; pitRun = [q.wall, 0, 1, 0]; sinkInPit = true; dryingRack = true; } }
    // (the mop sink first when there's no closet: the kitchen is where the mop is filled)
    if (c.closet === false && !placedOn.some((p) => p.spec.kind === 'mopsink') && !pack(L.roll('restroom', 'staff', { kind: ['mopsink'] }), STORE, 'mop sink')) {
      // (no wall past the corners' aisles: tight in the corner of a side wall away from the door, just
      // past what stands on the partition there)
      const ms = L.roll('restroom', 'staff', { kind: ['mopsink'] }), mw = widthOf(L, ms);
      for (const side of [dryW, doorWall]) {
        if (side === nearSide) continue;
        // (what stands on the partition in that corner reached past the mop sink's end: 0.5 m of its front left clear)
        const md = L.fp(ms).mx[1] - L.fp(ms).mn[1], inC = placed.concat(placedOn).filter((p) => p.wall === 'n' && (side === 'w' ? p.rect[0] - Z[0] : Z[2] - p.rect[2]) < 0.95);
        // (else far enough down the wall to walk up to it between)
        const s = Math.max(sd[side], ...inC.map((p) => p.rect[3] - Z[1] + 0.03)) + (inC.some((p) => (side === 'w' ? p.rect[2] - Z[0] : Z[2] - p.rect[0]) < md + 0.02 + 0.5) ? 0.85 : 0);
        if (s + mw > endOf(c, side, dep, deepAt(side))) continue;
        const p = onWall(L, Z, side, s, ms, { gap: 0.02, role: 'mop sink' });
        if (L.pieces.some((q) => q !== p && q.zone === p.zone && !q.on && !q.inWall && rectHit(q.rect, p.rect))) { L.pieces.splice(L.pieces.indexOf(p), 1); continue; }
        p.wall = side; placed.push(p);
        for (const g of segs) if (g.wall === side) g.cur = Math.max(g.cur, s + mw + 0.04);
        break;
      }
    }
    // (a small kitchen's refrigerated prep table on the line is its cold store: the wall goes to racks)
    const lineCold = len * dep < 22 && line.some((p) => p.spec.kind === 'prepfridge');
    if (!wk && !lineCold) tryWidths((w) => L.roll('kitchen', st, { kind: ['reachin'] }, { w }), len * dep >= 20 ? [1.3, 0.75, 0.7] : [0.75, 0.7], [coldW, ...STORE], 'reach-in');
    if (dryingRack) tryWidths((w) => L.roll('rack', 'kitchen', { kind: ['wire'], goods: ['dishes'] }, { w, d: 0.56 }), [0.9, 0.61], [pitRun[0], ...STORE], 'drying rack');
    const rackOf = (goods, w, kind = 'wire') => L.roll('rack', 'kitchen', { kind: [kind], goods: [goods] }, { w, d: kind === 'dunnage' ? 0.56 : 0.46 });
    const dryR = tryWidths((w) => rackOf(R() < 0.5 ? 'sacks' : 'cans', w), [1.2, 0.9, 0.61], STORE, 'dry stores');
    const prodR = tryWidths((w) => rackOf('produce', w), [1.2, 0.9, 0.61], STORE, 'produce rack');
    // (a kitchen with the wall for one rack: a pantry rack, sacks, produce, cans and cases a level each)
    if (!dryR !== !prodR) { const q = dryR || prodR; q.spec = Object.assign({}, q.spec, { goods: 'pantry' }); q.role = 'pantry rack'; }
    // the line's own extras on the back wall: the pot sink (when the pit has a machine), the prep
    // fridge, a second worktable
    if (!sinkInPit) pack(L.roll('kitchen', st, { kind: ['sink3'] }, { w: 1.5 }), ['s'], 'pot sink');
    pack(L.roll('kitchen', st, { kind: ['prepfridge'] }, { w: 1.4 }), ['s', coldW], 'prep fridge');
    // (then what fills the rest: more stores, a dunnage of sacks or produce, ingredient bins, cases, a
    // trash can; only the can when the water heater and panel need a wall here)
    if (!c.needUtil && !c.roomUtil) {
      if (!wk) pack(L.roll('kitchen', st, { kind: ['reachin'] }, { w: 0.75 }), [coldW], 'reach-in');
      const fill = [
        [rackOf(R() < 0.5 ? 'boxes' : 'mixed', 1.2), 'dry stores'],
        [rackOf(R() < 0.5 ? 'produce' : 'sacks', 1.2, 'dunnage'), 'dunnage'],
        [L.roll('kitchen', 'takeout', { kind: ['bins'] }), 'ingredient bin'],
        [L.roll('kitchen', 'takeout', { kind: ['bins'] }), 'ingredient bin'],
        [rackOf('boxes', 0.9), 'dry stores'],
        [L.roll('kitchen', st, { kind: ['worktable'], splash: ['splash'] }, { w: 0.9, d: 0.76 }), 'worktable'],
        [rackOf('mixed', 0.61), 'dry stores'],
        [L.roll('stock', 'kitchen', { kind: ['bin'] }), 'trash can'],
      ];
      for (const [sp, role] of fill) pack(sp, STORE, role);
    } else pack(L.roll('stock', 'kitchen', { kind: ['bin'] }), STORE, 'trash can');
    // (an overshelf over each worktable on the back wall)
    if (H >= 2.5) for (const p of [...line, ...placed]) if (p.spec.kind === 'worktable' && Math.abs(p.rect[3] - Z[3]) < 0.05) {
      const w = widthOf(L, p.spec), os = L.roll('kitchen', st, { kind: ['overshelf'], shelves: [R() < 0.5 ? 'single' : 'double'] }, { w: Math.max(0.6, w - 0.1), d: 0.36 }), of = L.fp(os), ow = widthOf(L, os);
      if (ow <= w) onWall(L, Z, 's', p.rect[0] - Z[0] + (w - ow) / 2, os, { gap: 0, z: of.atZ || 1.55, role: 'overshelf' });
    }
    aim(t, line);
    aim(t, placed.filter((p) => p.role === 'reach-in' || p.role === 'dry stores' || p.role === 'produce rack').slice(0, 3));
    // (the island: an aisle of 0.95 m or more all round it, between the partition's run and the line)
    const mine = [...placedOn, ...placed];
    const nDeep = Math.max(0.5, ...mine.filter((p) => p.rect[1] - Z[1] < 0.05).map((p) => p.rect[3] - Z[1]));
    const sDeep = Math.max(lineDeep, ...mine.filter((p) => Z[3] - p.rect[3] < 0.05).map((p) => Z[3] - p.rect[1]), wk ? wk.deep : 0);
    const sideDeep = (side) => Math.max(0, ...mine.filter((p) => (side === 'w' ? p.rect[0] - Z[0] : Z[2] - p.rect[2]) < 0.05 && p.rect[1] - Z[1] > 0.05 && Z[3] - p.rect[3] > 0.05).map((p) => p.rect[2] - p.rect[0]));
    const ix0 = Z[0] + sideDeep('w') + 0.95, ix1 = Z[2] - sideDeep('e') - 0.95, iw = Math.min(1.8, ix1 - ix0);
    if (dep - nDeep - sDeep - 2 * 0.95 >= 0.76 && iw >= 1.0) {
      const isl = L.roll('kitchen', st, { kind: ['worktable'], splash: ['none'] }, { w: iw, d: 0.76 });
      L.put(isl, (ix0 + ix1) / 2, Z[1] + nDeep + 0.95 + (dep - nDeep - sDeep - 1.9) / 2, 0, 0, { role: 'prep table' });
    }
    return { targets: t, walls, floor: floorOf(L, ['quarry']) };
  };
  // the konbini's stock room: the walk-in behind the cooler wall (its front and door facing the room),
  // steel racks of cases and crates, the roll cage and the hand truck by the back door, the mop sink
  // and its bucket, a worktable for a desk; sealed concrete
  BACK.stock = (L, Z, c) => {
    const st = 'konbini', len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [], walls = [];
    // the walk-in: over the coolers' run, 1.5 m deep off the partition, clear of the door
    let avoidN = c.avoidN.slice(), clearW = 0, clearE = 0, doors = [], wf = null;
    // the walk-in front (FURNITURE_GUIDE.md 6.13): the drink wall's glass doors in the partition, the
    // box behind them standing in the stock room, its clerk door in its right side onto an aisle
    // (0.95 m, clear of the east wall's run) where the staff stock it; the reach-ins it replaces taken
    // out of the front room. Only off a back hall's partition (c.part) under a ceiling 2.85 m up.
    if (c.coolers && c.part && (c.H || 3) >= 2.85 && dep >= 2.45 + 1.0) {
      const dLo = c.innerX - 0.45 - 0.2, dHi = c.innerX + 0.45 + 0.2;
      let lo = Math.max(c.coolers[0], Z[0]), hi = Math.min(c.coolers[1], Z[2] - 0.8 - 0.95);
      if (dHi > lo && dLo < hi) { if (dLo - lo >= hi - dHi) hi = dLo; else lo = dHi; }
      if (lo - Z[0] < 1.0) lo = Z[0];
      const n = Math.min(10, Math.floor((hi - lo - 0.2 - 0.05 - 0.05) / 0.81));
      if (n >= 3) {
        // (shallow, the least it can be, when the water heater and panel must find a wall here too)
        const depth = c.needUtil ? 2.45 : Math.max(2.45, Math.min(3.2, dep - 1.0)), R = c.R;
        const sp = L.roll('cooler', st, { kind: ['walkin-front'], clerk: ['side'], goods: [['drinks', 'cans', 'dairy'][Math.floor(R() * 3)]] }, { units: n + 0.5, depth, height: Math.min(2.75, c.H - 0.1) });
        const f = L.fp(sp), outer = f.box ? f.box.x1 - f.box.x0 : 0, fw = outer - 0.2;
        const bx0 = lo === Z[0] ? Z[0] : lo, xc = bx0 + outer / 2, Df = Z[1] - WALL_T;
        if (outer > 0 && bx0 + outer <= hi + 1e-6) {
          const p = L.put(sp, xc, Df + sp.depth / 2, 0, 0, { role: 'walk-in front' });
          p.inWall = true;
          wf = { p, x0: bx0, x1: bx0 + outer, y1: Df + sp.depth };
          // (its doors' opening in the partition, as high as the frame's header; nobody walks it)
          doors.push({ wall: 'inner', wi: c.part.wi, kind: 'walk-in', x: +xc.toFixed(3), w: +(fw + 0.004).toFixed(3), top: 2.38, swing: 1, fixed: true });
          const clerk = f.clerk || { at: sp.depth / 4 }, cy = Df + sp.depth / 2 + clerk.at;
          t.push({ what: "the walk-in's clerk door", p: [wf.x1 + 0.45, cy], r: 0.3 });
          // (the front room's reach-ins where the doors now are, and what stood on them)
          const gone = new Set(L.pieces.filter((q) => !q.zone && q.role === 'coolers' && q.rect[0] < wf.x1 + 0.05 && q.rect[2] > wf.x0 - 0.05));
          for (const q of L.pieces) if (q.on && gone.has(q.on)) gone.add(q);
          for (let i = L.pieces.length - 1; i >= 0; i--) if (gone.has(L.pieces[i])) L.pieces.splice(i, 1);
          avoidN.push([wf.x0 - Z[0] - 0.05, wf.x1 - Z[0] + 1.0]);
          if (wf.x0 - Z[0] < 2.2) clearW = wf.y1 - Z[1] + 0.95;
        }
      }
    }
    // (the services plan's walk-in, K.servicesPlan: none where it has no condensing unit outside)
    if (!wf && c.coolers && dep >= 3.4 && len >= 5.2 && !(L.room.services && !L.room.services.walkin)) {
      const dLo = c.innerX - 0.45 - 0.15, dHi = c.innerX + 0.45 + 0.15;
      let lo = Math.max(c.coolers[0], Z[0]), hi = Math.min(c.coolers[1], Z[2]);
      // (clear of the inner door: the walk-in on the door's longer side)
      if (dHi > lo && dLo < hi) { if (dLo - lo >= hi - dHi) hi = dLo; else lo = dHi; }
      // (a walk-in less than an aisle off a side wall goes up against it)
      if (lo - Z[0] < 1.0) lo = Z[0];
      if (Z[2] - hi < 1.0) hi = Z[2];
      const atW = lo === Z[0], atE = hi === Z[2];
      const room = hi - lo - (atW ? 0 : WALL_T) - (atE ? 0 : WALL_T);
      if (room >= 1.8) {
        const wk = L.roll('kitchen', st, { kind: ['walkin'] }, { w: Math.min(3.0, room) });
        const ww = widthOf(L, wk), wd = 1.5;
        const s = atW ? 0 : atE ? len - ww : (lo + hi) / 2 - ww / 2 - Z[0];
        const p = onWall(L, Z, 'n', s, wk, { role: 'walk-in', gap: wd - L.fp(wk).mx[1] + L.fp(wk).mn[1] });
        const yF = p.rect[3];
        if (s > 0.01) walls.push({ x0: Z[0] + s - WALL_T, y0: Z[1], x1: Z[0] + s, y1: yF + 0.001, caps: true });
        if (s + ww < len - 0.01) walls.push({ x0: Z[0] + s + ww, y0: Z[1], x1: Z[0] + s + ww + WALL_T, y1: yF + 0.001, caps: true });
        walls.push({ x0: Z[0] + s, y0: p.rect[1], x1: Z[0] + s + ww, y1: p.rect[3], z0: p.z1, caps: true });
        t.push({ what: 'the walk-in', p: before(p, 0.7), r: 0.35 });
        avoidN.push([s - WALL_T - 0.05, s + ww + WALL_T + 0.05]);
        // (the side runs start an aisle past the walk-in when it is within an aisle of their wall)
        if (s < 1.0) clearW = yF - Z[1] + 0.95;
        if (len - s - ww < 1.0) clearE = yF - Z[1] + 0.95;
      }
    }
    // (an antiques shop's back room is its workshop: the repair bench and pieces waiting their turn, no bottles)
    const anti = !!L.antique, office = L.room.recipe === 'office', quiet = anti || !!L.book || office;
    const rack = () => L.roll('rack', st, { kind: ['boltless'], goods: office ? ['boxes'] : quiet ? ['boxes', 'crates', 'mixed'] : ['boxes', 'crates', 'bottles', 'mixed'] }, { w: 1.2, d: 0.46 });
    runAlong(L, Z, 'n', 0.05, len - 0.05, [rack(), anti ? L.antique('wrapped') : rack()], avoidN);
    // (no closet off the hall: the mop sink and its bucket on the back wall, first)
    // (beside a walk-in front the mop sink goes down the far side instead)
    const back = runAlong(L, Z, 's', 0.05, len - 0.05, [...(c.closet === false && !wf ? [L.roll('restroom', 'staff', { kind: ['mopsink'] }), L.roll('stock', st, { kind: ['bucket'] })] : []), rack(), rack(), rack(), rack()], wf && Z[3] - wf.y1 < 0.95 + 0.5 ? c.avoidS.concat([[wf.x0 - Z[0] - 0.05, wf.x1 - Z[0] + 0.95]]) : c.avoidS);
    aim(t, back.filter((q) => q.spec.family === 'rack').slice(0, 1), 'the racks');
    // (the back run's deepest piece past the door, a rack's or a mop sink's: the side runs stop short
    // of it, its front kept clear)
    const deepS = Math.max(0.55, ...back.map((q) => q.rect[3] - q.rect[1] + 0.1)), sd = sides(c, Z, 1.5), clear = { w: clearW, e: clearE };
    const backNear = c.backX - Z[0] < len / 2 ? 'w' : 'e';
    // by the back door: the roll cage, the hand truck, totes; the other side: mop sink, bucket, desk
    const startOf = (w) => Math.max(sd[w], clear[w]);
    // (beside a walk-in front, with no closet: the mop sink and bucket first down the longer side)
    const far0 = backNear === 'w' ? 'e' : 'w', lenOf = (w) => endOf(c, w, dep, deepS) - startOf(w);
    const mopAt = wf && c.closet === false ? (lenOf(backNear) > lenOf(far0) ? backNear : far0) : null, mop = () => [L.roll('restroom', 'staff', { kind: ['mopsink'] }), L.roll('stock', st, { kind: ['bucket'] })];
    runAlong(L, Z, backNear, startOf(backNear), endOf(c, backNear, dep, deepS), [...(mopAt === backNear ? mop() : []), L.roll('stock', st, { kind: ['cage'] }), L.roll('stock', 'stockroom', { kind: ['handtruck'] }), L.roll('stock', st, { kind: ['totes'] })], [], { space: 0.08 });
    const far = backNear === 'w' ? 'e' : 'w';
    runAlong(L, Z, far, startOf(far), endOf(c, far, dep, deepS), [...(mopAt === far ? mop() : c.closet !== undefined ? [] : mop()), ...(anti ? [L.roll('table', null, { shape: ['rectangle'], height: ['dining'], top: ['wood'] }, { W: 1.2, D: 0.76 }), L.antique('trunk')] : [L.roll('kitchen', st, { kind: ['worktable'], splash: ['none'] }, { w: 0.9, d: 0.61 }), L.roll('stock', st, { kind: ['cartons'] })])], [], { space: 0.06 });
    // (the walk-in's clerk aisle kept: nothing within 0.95 m of its right side, nothing behind it
    // within 0.95 m)
    if (wf) {
      const keep = [[wf.x1, Z[1], wf.x1 + 0.95, wf.y1 + 0.95], [Z[0], wf.y1, wf.x1 + 0.95, wf.y1 + 0.95]];
      wf.keep = keep;
      const gone = new Set(L.pieces.filter((q) => q.zone === L.zone && q !== wf.p && !q.on && !q.flat && keep.some((k) => q.rect[0] < k[2] && q.rect[2] > k[0] && q.rect[1] < k[3] && q.rect[3] > k[1])));
      for (const q of L.pieces) if (q.on && gone.has(q.on)) gone.add(q);
      for (let i = L.pieces.length - 1; i >= 0; i--) if (gone.has(L.pieces[i])) L.pieces.splice(i, 1);
      // (a target aimed at a rack the box took the place of)
      const b = wf.p.rect;
      for (let i = t.length - 1; i >= 0; i--) if (t[i].p[0] > b[0] - 0.25 && t[i].p[0] < b[2] + 0.25 && t[i].p[1] > b[1] - 0.25 && t[i].p[1] < b[3] + 0.25) t.splice(i, 1);
    }
    return { targets: t, walls, doors, keep: wf ? wf.keep : [], floor: floorOf(L, ['sealed-concrete', 'polished-concrete']) };
  };
  // the cafe's back room: the sink and dish machine on the back wall, the hand sink by the door, wire
  // racks of cups, beans and boxes, the reach-in; sealed concrete or quarry tile
  BACK.backroom = (L, Z, c) => {
    const st = 'cafe', len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [];
    const line = runAlong(L, Z, 's', 0.05, len - 0.05, [L.roll('kitchen', st, { kind: ['sink3'] }, { w: Math.min(2.0, Math.max(1.5, len - 2.4)) }), L.roll('kitchen', st, { kind: ['dishmachine'] }), L.roll('kitchen', st, { kind: ['worktable'], splash: ['splash'] }, { w: 0.9, d: 0.61 })], c.avoidS, { space: 0.02 });
    aim(t, line);
    runAlong(L, Z, 'n', 0.05, len - 0.05, [L.roll('kitchen', st, { kind: ['handsink'] }), wireRack(L, ['boxes', 'mixed'])], c.avoidN, { gap: 0 });
    const deepS = lineDepth(line, 0.65), sd = sides(c, Z), dry = c.coldWall === 'w' ? 'e' : 'w';
    const cold = runAlong(L, Z, c.coldWall, sd[c.coldWall], endOf(c, c.coldWall, dep, deepS), [L.roll('kitchen', st, { kind: ['reachin'] }, { w: 0.75 }), wireRack(L, ['boxes', 'cans'], 0.9)]);
    aim(t, cold.slice(0, 1), 'the reach-in');
    runAlong(L, Z, dry, sd[dry], endOf(c, dry, dep, deepS), [...(c.closet === false ? [L.roll('restroom', 'staff', { kind: ['mopsink'] })] : []), wireRack(L, ['boxes'], 1.2, 'storeroom', { finish: ['chrome'] }), L.roll('stock', 'kitchen', { kind: ['cartons'] }), L.roll('stock', 'kitchen', { kind: ['bin'] })], [], { space: 0.06 });
    return { targets: t, floor: floorOf(L, ['sealed-concrete', 'quarry']) };
  };
  // the bar's cellar: kegs on tap on the back wall with the CO2 beside them, the ice machine and racks
  // of bottles and crates on one side, cases of stock, the keg hand truck and the mop sink on the other;
  // sealed concrete
  BACK.cellar = (L, Z, c) => {
    const st = 'bar', len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [], iz = c.style === 'izakaya';
    const kegs = L.roll('cellar', st, { kind: ['kegs'], layout: ['tapped'] }, { w: Math.min(1.7, Math.max(0.9, len - 2.0)) });
    // (an izakaya's store room: its kegs, the CO2, the kegbox of bottles)
    const backSpecs = iz ? [kegs, L.roll('cellar', 'izakaya', { kind: ['co2'] }), L.roll('cellar', 'izakaya', { kind: ['kegbox'] })] : [kegs, L.roll('cellar', st, { kind: ['co2'] }), L.roll('cellar', st, { kind: ['kegs'], layout: ['stack'] }, { w: 0.9 })];
    const line = runAlong(L, Z, 's', 0.05, len - 0.05, backSpecs, c.avoidS, { space: 0.05 });
    // (what the back wall had no room for, stairs down along it: down the cold side first)
    const left = backSpecs.filter((sp) => !line.some((p) => p.spec === sp));
    aim(t, line.slice(0, 1), 'the kegs');
    const deepS = lineDepth(line, 0.55), sd = sides(c, Z), dry = c.coldWall === 'w' ? 'e' : 'w';
    runAlong(L, Z, c.coldWall, sd[c.coldWall], endOf(c, c.coldWall, dep, deepS), [...left, L.roll('kitchen', st, { kind: ['icemaker'] }), wireRack(L, ['bottles', 'crates'], 1.2, 'stockroom')]);
    // (the mop sink is the closet's when there is one)
    runAlong(L, Z, dry, sd[dry], endOf(c, dry, dep, deepS), [...(c.closet ? [] : [L.roll('restroom', 'staff', { kind: ['mopsink'] }), L.roll('stock', 'stockroom', { kind: ['bucket'] })]), L.roll('stock', 'stockroom', { kind: ['crates', 'cartons'] }), L.roll('stock', 'stockroom', { kind: ['handtruck'] })], [], { space: 0.06 });
    return { targets: t, floor: floorOf(L, ['sealed-concrete', 'quarry']) };
  };
  // the cleaner's pressing room: the spotting board and the press along the back wall, the boiler,
  // racks of hangers and boxes down the sides; sealed concrete
  BACK.pressing = (L, Z, c) => {
    const st = 'cleaners', len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [];
    const line = runAlong(L, Z, 's', 0.05, len - 0.05, [L.roll('pressing', st, { kind: ['spotter'] }), L.roll('pressing', st, { kind: ['press'] }), L.roll('utility', 'cleaners', { kind: ['boiler'] })], c.avoidS, { space: 0.15 });
    aim(t, line.slice(0, 1), 'the spotting board');
    const deepS = lineDepth(line, 0.9), sd = sides(c, Z), dry = c.coldWall === 'w' ? 'e' : 'w';
    // the bagger first, its back to the partition (the finished work goes out through the door to the
    // conveyor), clear of the door and the pressing line, 1.0 m before it; where the partition has no
    // room for it, down the dry side wall in the folding table's place
    const mine = (p) => p.zone === L.zone && !p.on && !p.flat;
    const free = (r, skip) => !L.pieces.some((p) => p !== skip && mine(p) && Math.min(p.rect[2], r[2]) - Math.max(p.rect[0], r[0]) > 0 && Math.min(p.rect[3], r[3]) - Math.max(p.rect[1], r[1]) > 0);
    const bs = L.roll('pressing', st, { kind: ['bagger'] }), bagger = [];
    // (0.9 m in from the side walls, their runs' corners, 1.0 m before it; in a small room, 0.3 and 0.75)
    for (const m of [0.9, 0.3]) {
      const got = runAlong(L, Z, 'n', m, len - m, [bs], c.avoidN.map(([a, b]) => [a - 0.3, b + 0.3]), { space: 0.1, role: 'bagger' });
      for (const p of got) if (!free([p.rect[0], p.rect[3], p.rect[2], p.rect[3] + (m > 0.5 ? 1.0 : 0.75)], p) || !free(p.rect, p)) L.pieces.splice(L.pieces.indexOf(p), 1);
      bagger.push(...got.filter((p) => L.pieces.includes(p)));
      if (bagger.length) break;
    }
    // (the boiler the pressing line had no room for, past the back door: on the partition too)
    if (!line.some((p) => p.spec.kind === 'boiler')) {
      const bo = L.roll('utility', 'cleaners', { kind: ['boiler'] });
      const used = bagger.map((p) => [p.rect[0] - Z[0] - 0.1, p.rect[2] - Z[0] + 0.1]);
      const got = runAlong(L, Z, 'n', 0.3, len - 0.3, [bo], [...c.avoidN.map(([a, b]) => [a - 0.3, b + 0.3]), ...used], { role: 'boiler' });
      for (const p of got) if (!free([p.rect[0], p.rect[3], p.rect[2], p.rect[3] + 0.9], p) || !free(p.rect, p)) L.pieces.splice(L.pieces.indexOf(p), 1);
    }
    const bagged = bagger.length > 0;
    // (a side wall's run beside a bagger that leaves no 0.75 m between them starts that far past its
    // front: the way in goes round the bagger's corner)
    const past = (wall, deep) => bagger.reduce((s, p) => ((wall === 'w' ? p.rect[0] - Z[0] : Z[2] - p.rect[2]) - deep < 0.75 ? Math.max(s, p.rect[3] + 0.8 - Z[1]) : s), sd[wall]);
    sd[dry] = past(dry, 0.95); sd[c.coldWall] = past(c.coldWall, 0.5);
    runAlong(L, Z, c.coldWall, sd[c.coldWall], endOf(c, c.coldWall, dep, deepS), [wireRack(L, ['boxes'], 1.2, 'storeroom'), L.roll('stock', 'stockroom', { kind: ['bin'] })]);
    const dryRun = runAlong(L, Z, dry, sd[dry], endOf(c, dry, dep, deepS), [...(c.closet === false ? [L.roll('restroom', 'staff', { kind: ['mopsink'] })] : []), bagged ? L.roll('laundry', 'cleaners', { kind: ['folding'] }) : L.roll('pressing', st, { kind: ['bagger'] }), L.roll('utility', 'utility', { kind: ['broomrack'] })], [], { space: 0.06 });
    // (a side run that would stand in the bagger's way: the bagger kept, that piece taken out)
    for (const p of bagger) if (L.pieces.includes(p)) for (const q of L.pieces.slice()) if (q !== p && mine(q) && !free([p.rect[0], p.rect[1], p.rect[2], p.rect[3] + 1.0], q) && !line.includes(q) && Math.min(p.rect[2], q.rect[2]) - Math.max(p.rect[0], q.rect[0]) > 0 && Math.min(p.rect[3] + 1.0, q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0) L.pieces.splice(L.pieces.indexOf(q), 1);
    for (const p of dryRun) if (p.spec.kind === 'bagger') p.role = 'bagger';
    // (nor in the boiler's, on the partition)
    for (const p of dryRun) if (L.pieces.includes(p) && !free([p.rect[0] + 0.01, p.rect[1] + 0.01, p.rect[2] - 0.01, p.rect[3] - 0.01], p)) L.pieces.splice(L.pieces.indexOf(p), 1);
    // (no closet off the hall and the dry side had no room for the mop sink: on whichever wall takes
    // it, a small room's bin given up for it last)
    const hasMop = () => L.pieces.some((p) => mine(p) && p.spec && p.spec.kind === 'mopsink');
    if (c.closet === false && !hasMop()) {
      const ms = L.roll('restroom', 'staff', { kind: ['mopsink'] });
      // (a tight room: 0.1 m of the pressing line's aisle first, then the bin)
      for (const pass of [0, 1, 2]) {
        if (pass > 1) { const bin = L.pieces.find((p) => mine(p) && p.spec && p.spec.kind === 'bin'); if (bin) L.pieces.splice(L.pieces.indexOf(bin), 1); else break; }
        for (const w of [dry, c.coldWall, 'n', 's']) {
          const ns = w === 'n' || w === 's', got = runAlong(L, Z, w, ns ? 0.3 : sd[w], ns ? len - 0.3 : endOf(c, w, dep, deepS) + (pass ? 0.1 : 0), [ms], w === 'n' ? c.avoidN.map(([a, b]) => [a - 0.3, b + 0.3]) : w === 's' ? c.avoidS : [], { role: 'mop sink' });
          for (const p of got) if (!free(p.rect, p)) L.pieces.splice(L.pieces.indexOf(p), 1);
          if (hasMop()) break;
        }
        if (hasMop()) break;
      }
    }
    // (a mop sink at the bagger's corner, no 0.75 m between them: the bagger slid along to the far corner)
    const ms0 = L.pieces.find((p) => mine(p) && p.spec && p.spec.kind === 'mopsink'), bg = bagger.find((p) => L.pieces.includes(p));
    if (ms0 && bg && ms0.rect[1] - bg.rect[3] < 0.75) {
      const west = ms0.rect[0] < bg.rect[0], tight = west ? bg.rect[0] - ms0.rect[2] < 0.75 : ms0.rect[0] - bg.rect[2] < 0.75;
      const w = bg.rect[2] - bg.rect[0], x0 = west ? Z[2] - 0.05 - w : Z[0] + 0.05, r = [x0, bg.rect[1], x0 + w, bg.rect[3]];
      if (tight && free([r[0], r[1], r[2], r[3] + 0.75], bg) && !c.avoidN.some(([a, b]) => r[0] - Z[0] < b + 0.3 && r[2] - Z[0] > a - 0.3)) {
        L.pieces.splice(L.pieces.indexOf(bg), 1);
        bagger.splice(0, bagger.length, onWall(L, Z, 'n', x0 - Z[0], bs, { role: 'bagger' }));
      }
    }
    aim(t, [...bagger.filter((p) => L.pieces.includes(p)), ...dryRun.filter((p) => p.role === 'bagger')], 'the bagger');
    // the finishing forms (shirt, jacket, pants), one to three standing free in a row before the
    // pressing line, their backs to it past its aisle, 0.9 m clear before each and 0.4 between
    const kinds = ['shirt', 'jacket', 'pants']; // (a seeded shuffle: a random comparator sorts differently in each engine)
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(c.R() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    let fx = Z[0] + Math.max(sd.w, 0.6) + 0.5;
    for (const form of kinds) {
      const sp = L.roll('pressing', st, { kind: ['form'], form: [form] }), f = L.fp(sp), fw = f.mx[0] - f.mn[0], fd = f.mx[1] - f.mn[1];
      const yB = Z[3] - deepS - AISLE, y = yB - f.mx[1];
      if (yB - fd - 0.9 < Z[1] + 0.6) break;
      let put = null;
      for (; fx + fw <= Z[2] - Math.max(sd.e, 0.6) - 0.5; fx += 0.1) {
        const r = [fx, yB - fd, fx + fw, yB];
        if (free([r[0] - 0.2, r[1] - 0.9, r[2] + 0.2, r[3]]) && free([r[0], r[1] - 1.0, r[2], r[3]].map((v, i) => (i === 1 ? Math.max(Z[1], v) : v)))) { put = L.put(sp, fx - f.mn[0], y, 0, 0, { role: 'finishing form' }); break; }
      }
      if (!put) break;
      t.push({ what: 'a finishing form', p: before(put, 0.45), r: 0.3 });
      fx = put.rect[2] + 0.4;
    }
    return { targets: t, floor: floorOf(L, ['sealed-concrete']) };
  };
  // a single restroom: the toilet in the far corner on the back wall, its grab bars on the side wall
  // next to it, the lavatory with its mirror and dispensers on the other side wall, a baby changer on
  // the door's wall when there is room; tile floor, a tile wainscot
  BACK.restroom = (L, Z, c) => {
    const st = c.style, len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [];
    // (Japan's toilet room, a person's width: the toilet in the middle of its back wall, a washlet
    // on it and its tank's hand basin for the sink, the paper beside it; nothing else fits)
    if (len < 1.3) {
      // (Japan's: the toilet's centerline 0.42-0.45 m off one side wall, a small corner basin in the
      // other back corner, INTERIORS_GUIDE.md 1.3; too narrow for both, the toilet centered alone)
      const tl = L.roll('restroom', st, Object.assign({ kind: ['toilet'], flush: ['tank'] }, c.jp ? { seat: ['washlet'] } : {})), tlW = widthOf(L, tl);
      const R = c.R, cl = 0.42 + 0.03 * R(), toW = R() < 0.5;
      const bw = Math.min(0.3 + 0.05 * R(), len - cl - tlW / 2 - 0.04);
      const bs = c.jp && bw >= 0.3 ? L.roll('restroom', 'konbini', { kind: ['lavatory'], basin: ['corner'] }, { w: bw }) : null, bW = bs ? widthOf(L, bs) : 0;
      const fits = bs && len - (cl + tlW / 2) >= bW + 0.035;
      const s = fits ? (toW ? cl - tlW / 2 : len - cl - tlW / 2) : (len - tlW) / 2;
      const toilet = onWall(L, Z, 's', s, tl, { role: 'toilet', gap: 0.0 });
      t.push({ what: 'the toilet', p: before(toilet, 0.35), r: 0.25 });
      if (fits) {
        // (its corner is its own +x, +y: turned a quarter, its front to +x, it sits in the left corner)
        const f = L.fp(bs);
        if (toW) L.put(bs, Z[2] - f.mx[0], Z[3] - f.mx[1], 0, 0, { role: 'lavatory' });
        else L.put(bs, Z[0] + f.mx[1], Z[3] - f.mx[0], Math.PI / 2, 0, { role: 'lavatory' });
      }
      return { targets: t, floor: floorOf(L, ['hex', 'tile']), tile: true };
    }
    // (a compact one, under 2.4 m deep: the lavatory on the wall away from the door's hinge, which
    // is always its low end, out of its swing)
    const compact = dep < 2.4, doorLow = !compact && c.innerX - Z[0] < len / 2, tw = doorLow ? 'e' : 'w', lw = doorLow ? 'w' : 'e';
    const tl = L.roll('restroom', st, { kind: ['toilet'] }), tlW = widthOf(L, tl);
    const s = doorLow ? len - 0.46 - tlW / 2 : 0.46 - tlW / 2;
    const toilet = onWall(L, Z, 's', Math.max(0.02, Math.min(len - tlW - 0.02, s)), tl, { role: 'toilet', gap: 0.0 });
    t.push({ what: 'the toilet', p: before(toilet, 0.45), r: 0.3 });
    // (a house's powder room: no grab bars, dispensers or changer, a pedestal or a vanity)
    const home = st === 'home';
    if (!home) {
      const gb = L.roll('restroom', st, { kind: ['grabbars'] }, { w: Math.min(1.3, dep - 0.4) }), gbW = widthOf(L, gb);
      // (the bar's far end toward the back wall: s measured from the partition)
      onWall(L, Z, tw, Math.max(0.05, dep - 0.08 - gbW), gb, { role: 'grab bar', gap: 0 });
    }
    // the lavatory midway down its wall (clear of the door's swing), the mirror and dispensers with it
    const lv = L.roll('restroom', st, { kind: ['lavatory'], basin: home ? ['pedestal', 'vanity'] : ['wall', 'pedestal'] }, { w: 0.5 }), lvW = widthOf(L, lv);
    // (a compact one: the lavatory just past the door's swing, the way to the toilet beside it)
    const ls = compact ? 0.8 : Math.max(1.1, Math.min(dep - lvW - 0.6, dep / 2 - lvW / 2));
    if (ls + lvW <= dep - 0.05) {
      const lav = onWall(L, Z, lw, ls, lv, { role: 'lavatory', gap: 0 });
      t.push({ what: 'the lavatory', p: before(lav, 0.4), r: 0.3 });
      const mr = L.roll('restroom', st, { kind: ['mirror'] }, { w: Math.min(0.6, lvW + 0.1), h: 1.85 });
      onWall(L, Z, lw, ls + lvW / 2 - widthOf(L, mr) / 2, mr, { role: 'mirror', gap: 0, on: lav });
      const ds = L.roll('restroom', st, { kind: ['dispensers'] }, { w: 0.5, h: 1.45 }), dW = widthOf(L, ds);
      const sd = lw === 'w' ? ls + lvW + 0.08 : ls - dW - 0.08;
      if (!home && sd > 0.9 && sd + dW < dep - 0.05) onWall(L, Z, lw, sd, ds, { role: 'dispensers', gap: 0, on: lav });
    }
    // (the men's: a urinal on the back wall, in the corner away from the toilet; none in a compact
    // single-user room)
    if (c.which === 'men' && !compact && len >= 1.9) {
      const ur = L.roll('restroom', st, { kind: ['urinal'] }), uW = widthOf(L, ur);
      const us = doorLow ? 0.15 : len - 0.15 - uW;
      if (len - tlW - 0.46 - 0.3 >= uW + 0.15) { const u = onWall(L, Z, 's', us, ur, { role: 'urinal', gap: 0 }); t.push({ what: 'the urinal', p: before(u, 0.4), r: 0.3 }); }
    }
    const ch = home ? null : L.roll('restroom', st, { kind: ['changer'] });
    if (ch) runAlong(L, Z, 'n', 0.05, len - 0.05, [ch], c.avoidN.concat([[doorLow ? len - 0.95 : 0, doorLow ? len : 0.95]]), { gap: 0, role: 'changer' });
    return { targets: t, floor: floorOf(L, ['hex', 'tile']), tile: true };
  };
  // a busy place's men's or women's room (INTERIORS_GUIDE.md 1.3; c.which): a row of partition stalls
  // along the back wall, the wide one with grab bars at the end away from the door, the men's with
  // urinals in place of the others; a vanity of basins under a long mirror on the door's wall, the
  // door at that wall's low end, its leaf back against the side wall; towels on the far side wall. One
  // partition, one toilet and one urinal model through both rooms (c.set, shared by the pair).
  const MULTI = { d: 3.25, stall: 0.92, wide: 1.54, ur: 0.78, min: 2.5 };
  BACK.restrooms = (L, Z, c) => {
    const len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [], set = c.set || {};
    const roll = (k, fix, dims) => Object.assign({}, set[k] || (set[k] = L.roll('restroom', 'diner', Object.assign({ kind: [k] }, fix), dims)));
    const stall = roll('stall', {}, { w: 0.92, d: 1.5, h: 1.8 }), tl = roll('toilet', { flush: ['valve'] }), tlW = widthOf(L, tl);
    const men = c.which === 'men', extra = Math.max(0, len - 0.02 - MULTI.wide), n = Math.floor(extra / (men ? MULTI.ur : MULTI.stall) + 1e-6);
    const putStall = (s1, w) => {
      const st = onWall(L, Z, 's', s1 - w, Object.assign({}, stall, { w }), { role: 'stall', gap: 0 });
      onWall(L, Z, 's', w > 1.2 ? s1 - 0.46 - tlW / 2 : s1 - w / 2 - tlW / 2, tl, { role: 'toilet', gap: 0, on: st });
      t.push({ what: 'a stall', p: before(st, 0.45), r: 0.3 });
      return st;
    };
    // (the wide one: the toilet 0.46 m off the side wall, its bar on that wall)
    const wide = putStall(len - 0.01, MULTI.wide - 0.035);
    const gb = roll('grabbars', {}, { w: 1.2 });
    onWall(L, Z, 'e', dep - 0.1 - widthOf(L, gb), gb, { role: 'grab bar', gap: 0, on: wide });
    let s = len - MULTI.wide;
    if (men) {
      const ur = roll('urinal'), uW = widthOf(L, ur), step = extra / Math.max(1, n);
      for (let i = 0; i < n; i++) { const u = onWall(L, Z, 's', step * (i + 0.5) - uW / 2, ur, { role: 'urinal', gap: 0 }); t.push({ what: 'a urinal', p: before(u, 0.4), r: 0.3 }); }
    } else for (let i = 0; i < n; i++) { const w = Math.min(1.1, s / (n - i)); putStall(s, w - 0.025); s -= w; }
    // (the basins: past the door, two to three of them)
    const v0 = c.innerX - Z[0] + 0.62, vw = Math.min(2.2, len - v0 - 0.12);
    if (vw >= 0.6) {
      const lv = Object.assign(roll('lavatory', { basin: ['vanity'] }, { w: +vw.toFixed(2), d: 0.54 }), { w: +vw.toFixed(2) }), mr = L.roll('restroom', 'diner', { kind: ['mirror'], frame: ['plain'] }, { w: Math.min(1.8, Math.max(0.5, +(vw - 0.1).toFixed(2))), h: 1.9 });
      const lav = onWall(L, Z, 'n', v0, lv, { role: 'lavatory', gap: 0 });
      onWall(L, Z, 'n', v0 + vw / 2 - widthOf(L, mr) / 2, mr, { role: 'mirror', gap: 0, on: lav });
      t.push({ what: 'the basins', p: before(lav, 0.4), r: 0.3 });
      const ds = roll('dispensers', {}, { w: 0.5, h: 1.45 }), dW = widthOf(L, ds), a = 0.62, b = dep - 1.62;
      if (b - a >= dW) onWall(L, Z, 'e', a + (b - a - dW) / 2, ds, { role: 'dispensers', gap: 0 });
    }
    return { targets: t, floor: set.floor || (set.floor = floorOf(L, ['tile'])), tile: true };
  };
  // the janitor's and utility closet off the back hall (INTERIORS_GUIDE.md 1.4): the mop basin and the
  // water heater along its back wall, the electrical panel and the broom rack on the side walls past
  // the door's swing; sealed concrete
  BACK.closet = (L, Z, c) => {
    const len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [];
    const line = runAlong(L, Z, 's', 0.05, len - 0.05, [L.roll('restroom', 'staff', { kind: ['mopsink'] }), L.roll('utility', 'utility', { kind: ['heater'] })], c.avoidS, { space: 0.05 });
    aim(t, line.slice(0, 1), 'the mop sink');
    const deepS = lineDepth(line, 0.6), s0 = 0.95, s1 = dep - deepS - 0.05;
    if (s1 - s0 > 0.3) {
      // (the panel's clear floor, 0.38 m each way of its middle, short of the mop sink)
      const pn = L.roll('utility', 'utility', { kind: ['panel'] }), ps = Math.max(0.88, Math.min(s0, dep - lineDepth(line, 0) - 0.385 - widthOf(L, pn) / 2));
      runAlong(L, Z, 'w', ps, s1, [pn]);
      runAlong(L, Z, 'e', s0, s1, [L.roll('utility', 'utility', { kind: ['broomrack'] })]);
    }
    return { targets: t, floor: floorOf(L, ['sealed-concrete']) };
  };
  // the vault: safe deposit walls down its back and one side, the vault shelving and the box table
  // down the other side, the floor sealed concrete or terrazzo; its way in (the door's opening) kept
  // clear
  BACK.vault = (L, Z, c) => {
    const st = 'bank', len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [];
    const dp = (w) => L.roll('vault', st, { kind: ['deposit'], metal: [c.metal] }, { w, d: 0.5, h: Math.min(2.3, c.H - 0.3) });
    const nB = Math.max(1, Math.ceil((len - 0.1) / 2.4)), bw = (len - 0.1 - (nB - 1) * 0.01) / nB;
    const back = runAlong(L, Z, 's', 0.05, len - 0.05, Array.from({ length: nB }, () => dp(Math.max(0.9, Math.min(2.4, bw)))), [], { space: 0.01 });
    aim(t, back.slice(0, 1), 'the deposit boxes');
    const deepS = lineDepth(back, 0.5), cl = 0.95 + (c.innerX - Z[0] < len / 2 ? 0 : 0);
    // (the side runs from the vault's front wall: the door swings out, the day gate's sweep is in the
    // opening's width, clear of them)
    const s0 = 0.1;
    const wSide = c.innerX - Z[0] < len / 2 ? 'e' : 'w', oSide = wSide === 'e' ? 'w' : 'e';
    void cl;
    if (len >= 2.0 + 0.5 + 0.5) runAlong(L, Z, wSide, s0, dep - deepS - 0.05, [dp(Math.min(2.4, dep - deepS - s0 - 0.1))], [], { space: 0.01 });
    const shW = Math.max(0.9, Math.min(1.2, dep - deepS - 0.05 - s0 - 0.9 - 0.1)), past = Math.max(0.05, 1.166 - s0 - shW); // (the box table past the day gate's leaf, js/interiors.js I.problems)
    const side = runAlong(L, Z, oSide, s0, dep - deepS - (past > 0.05 ? -0.045 : 0.05), [L.roll('vault', st, { kind: ['shelf'] }, { w: shW, d: 0.45, h: Math.min(2.1, c.H - 0.3) }), L.roll('vault', st, { kind: ['table'] }, { w: 0.9, d: 0.6 })], [], { space: past });
    aim(t, side, 'the vault shelving');
    return { targets: t, floor: floorOf(L, ['sealed-concrete', 'terrazzo']) };
  };
  // The staff's table (INTERIORS_GUIDE.md 1.7c: a back room's open floor used as a real one uses it):
  // a square table with four chairs (two where four do not fit) on the most open spot of zone Z,
  // 0.8 m clear round the set, away from the room's door; kept only when every target t can still be
  // reached from the door. Returns whether it stood.
  const staffTable = (L, Z, c, t) => {
    const mt = L.roll('table', 'diner', { shape: ['square'] }), mc = L.roll('chair', null, { kind: ['side-chair'], height: ['low'] });
    const tf = L.fp(mt), cf = L.fp(mc), tw = tf.mx[0] - tf.mn[0], cd = cf.mx[1] - cf.mn[1], half = tw / 2 + 0.05;
    const others = L.pieces.filter((q) => q.zone === L.zone && !q.on && !q.flat && q.z0 < 1.5);
    const free = (r) => r[0] >= Z[0] + 0.05 && r[2] <= Z[2] - 0.05 && r[1] >= Z[1] + 0.05 && r[3] <= Z[3] - 0.05 && !others.some((q) => q.rect[0] < r[2] && q.rect[2] > r[0] && q.rect[1] < r[3] && q.rect[3] > r[1]);
    const d0 = [Math.max(Z[0] + 0.3, Math.min(Z[2] - 0.3, c.innerX)), Z[1] + 0.35], was = t.filter((g) => reachIn(L, Z, d0, g.p));
    for (const four of [true, false]) {
      const ex = half + cd - 0.12 + 0.05, ey = four ? ex : tw / 2;
      let best = null;
      for (let x = Z[0] + ex + 0.85; x <= Z[2] - ex - 0.85; x += 0.1) for (let y = Z[1] + ey + 0.85; y <= Z[3] - ey - 0.85; y += 0.1) {
        if (Math.hypot(x - d0[0], y - d0[1]) < 1.6) continue;
        // (no chair in the door's swing: the set clear of the square before it, its leaf's width deep)
        if (x + ex > c.innerX - 0.55 && x - ex < c.innerX + 0.55 && y - ey < Z[1] + 1.0) continue;
        if (!free([x - ex - 0.8, y - ey - 0.8, x + ex + 0.8, y + ey + 0.8])) continue;
        const sc = Math.min(...others.map((q) => Math.max(q.rect[0] - x, x - q.rect[2], q.rect[1] - y, y - q.rect[3])), 9);
        if (!best || sc > best.sc) best = { x, y, sc };
      }
      if (!best) continue;
      const n0 = L.pieces.length, n1 = t.length, grp = 'staff table';
      L.put(mt, best.x, best.y, 0, 0, { role: 'staff table', group: grp });
      for (const [dx, dy, a] of four ? [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, -1, Math.PI], [0, 1, 0]] : [[-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) {
        const ch = L.put(mc, best.x + dx * (half + cf.mx[1] - 0.12), best.y + dy * (half + cf.mx[1] - 0.12), a, 0, { role: 'chair', group: grp });
        t.push(...seatTargets(ch, 'a chair'));
      }
      // (the chairs are reached within their 0.75 m by I.problems; here what could be reached still can)
      if (was.every((g) => reachIn(L, Z, d0, g.p))) return true;
      L.pieces.length = n0; t.length = n1;
    }
    return false;
  };
  // the bank's back office: the manager's desk and chair, filing cabinets and the safe along the
  // walls, a kitchenette and mini fridge (the staff's break corner), the time clock; carpet tile
  BACK.office = (L, Z, c) => {
    const st = 'office', len = Z[2] - Z[0], dep = Z[3] - Z[1], t = [];
    const line = runAlong(L, Z, 's', 0.05, len - 0.05, [L.roll('office', 'breakroom', { kind: ['kitchenette'] }, { w: Math.min(2.4, Math.max(1.2, len - 2.6)) }), L.roll('office', 'breakroom', { kind: ['minifridge'] }), L.roll('office', st, { kind: ['filer'], drawers: ['four', 'lateral3'] })], c.avoidS, { space: 0.03 });
    aim(t, line.slice(0, 1), 'the kitchenette');
    const deepS = lineDepth(line, 0.65), sd = sides(c, Z);
    const dk = L.roll('office', st, { kind: ['desk'], gear: ['monitor', 'papers'] }, { w: 1.4, d: 0.7 });
    const desk = runAlong(L, Z, c.coldWall, sd[c.coldWall], endOf(c, c.coldWall, dep, deepS), [dk, L.roll('office', st, { kind: ['safe'], safe: ['dial'] })], [], { space: 0.05 });
    if (desk[0] && desk[0].spec.kind === 'desk') {
      // (the chair before the desk, pushed in a little)
      const p = desk[0], tc = L.roll('office', st, { kind: ['taskchair'] }), f = [Math.sin(p.a), -Math.cos(p.a)], cf = L.fp(tc), hd = Math.abs(f[0]) > 0.5 ? (p.rect[2] - p.rect[0]) / 2 : (p.rect[3] - p.rect[1]) / 2;
      const cx = (p.rect[0] + p.rect[2]) / 2 + f[0] * (hd + cf.mx[1] - 0.12), cy = (p.rect[1] + p.rect[3]) / 2 + f[1] * (hd + cf.mx[1] - 0.12);
      L.put(tc, cx, cy, p.a + Math.PI, 0, { role: 'desk chair', group: 'officedesk' });
      p.group = 'officedesk';
      t.push({ what: 'the desk', p: [cx + f[0] * 0.5, cy + f[1] * 0.5], r: 0.35 });
      // (a desk that shuts the room off, set beside the stairs down in a narrow office: none)
      const d0 = [c.innerX, Z[1] + 0.35];
      if (!t.every((g) => reachIn(L, Z, d0, g.p))) {
        const gone = new Set(L.pieces.filter((q) => q.group === 'officedesk'));
        for (let i = L.pieces.length - 1; i >= 0; i--) if (gone.has(L.pieces[i])) L.pieces.splice(i, 1);
        t.splice(t.findIndex((g) => g.what === 'the desk'), 1);
      }
    }
    const dry = c.coldWall === 'w' ? 'e' : 'w';
    const dr = runAlong(L, Z, dry, sd[dry], endOf(c, dry, dep, deepS), [L.roll('office', st, { kind: ['filer'], drawers: ['two', 'three'] }), L.roll('utility', 'utility', { kind: ['ladder'] })], [], { space: 0.06 });
    // (a run that shuts the way to the kitchenette or the desk off, a narrow office's: none; tested
    // 8 cm wider all round, the room's own grid falling a little differently)
    if (dr.length && !t.every((g) => reachIn(L, Z, [c.innerX, Z[1] + 0.35], g.p, dr.map((p) => ({ x0: p.rect[0] - 0.08, y0: p.rect[1] - 0.08, x1: p.rect[2] + 0.08, y1: p.rect[3] + 0.08 }))))) { const gone = new Set(dr); for (let i = L.pieces.length - 1; i >= 0; i--) if (gone.has(L.pieces[i])) L.pieces.splice(i, 1); }
    // (the staff's break table on the open floor, a big office's)
    if (len * dep >= 20) staffTable(L, Z, c, t);
    return { targets: t, floor: floorOf(L, ['carpet-tile', 'vct']) };
  };
  // the bank's back zone (INTERIORS_GUIDE.md 4, Bank branch): restricted, staff only. Across its front
  // on the vault's side the staff's work strip (the tellers' door from behind the line opens into it);
  // behind the strip the vault in its corner behind thick walls, its door facing the strip, never the
  // hall, and the staff restroom beside it; the office the rest, its door from the hall past the teller
  // partition and the back exit on its back wall. The vault door is a working door: the slab swings out
  // into the strip on its hinge (the end away from the office), the day gate behind it into the vault.
  // The building's back door (r.backAt, room x: js/yard.js storeDoor drew it on the back wall when the
  // building was generated, I.fromBuilding found it): the back zone's exit goes there. pinAt(r, lo,
  // hi): r.backAt when a door fits there (lo..hi, the door's middle), else null. A layout that cannot
  // take it moves its own rooms (the restrooms to the other end, the hall's leg to the wall) and
  // notes r.backPin: 'at' (the door where it was), 'moved' (the rooms moved for it), 'own' (it could
  // not: its own spot, locked; js/interiors-live.js opens only the building's own door)
  const pinAt = (r, lo, hi) => (r.backAt != null && r.backAt >= lo - 1e-6 && r.backAt <= hi + 1e-6 ? r.backAt : null);
  const bankBack = (L, r, bz, extra, R) => {
    const { W, D } = r, y0 = bz.y0, v = extra.vault, VWt = F.VAULT_WALL, left = v.side === 'left', vw = v.w;
    // (mirrored for a vault on the right: X(x) from the vault's side wall)
    const X = (x) => (left ? x : W - x), span = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    const rect = (a, ya, b, yb) => { const [x0, x1] = span(a, b); return [x0, ya, x1, yb]; };
    const wall = (a, ya, b, yb, o = {}) => { const [x0, x1] = span(a, b); return Object.assign({ x0, y0: ya, x1, y1: yb }, o); };
    // the strip: 1.7-2.2 m, the vault door's swing and a way past it
    const ys = +(y0 + Math.max(1.7, Math.min(2.2, D - y0 - VWt - 2.6))).toFixed(3);
    const sz = restSize(r), rw = sz.w, restOK = W - (vw + VWt + rw + WALL_T) >= 2.6 && D - ys - WALL_T >= sz.d;
    const sx = vw + VWt + (restOK ? rw + WALL_T : 0);
    if (W - sx < 2.4) return null;
    const vRect = rect(0, ys + VWt, vw, D), strip = rect(0, y0, sx, ys), offRect = rect(sx, y0, W, D);
    // (the restroom a single-user room deep, a chase behind it)
    const ry1 = restEnd(ys + WALL_T, D, sz.d), restRect = restOK ? rect(vw + VWt, ys + WALL_T, vw + VWt + rw, ry1) : null, chase = restOK && ry1 < D ? rect(vw + VWt, ry1 + WALL_T, vw + VWt + rw, D) : null;
    // the walls: the partition (index 0, the hall's face, wall to wall), the vault's front (thick), its
    // cross wall, and the restroom's front and side
    const walls = [{ x0: 0, y0: bz.Df, x1: W, y1: y0 }, wall(0, ys, vw + VWt, ys + VWt, { caps: true }), wall(vw, ys + VWt, vw + VWt, D)];
    if (restOK) walls.push(wall(vw + VWt, ys, sx, ys + WALL_T, { caps: true }), wall(sx - WALL_T, ys + WALL_T, sx, D));
    if (chase) walls.push(wall(vw + VWt, ry1, sx - WALL_T, ry1 + WALL_T));
    const clampX = (x, Z, h) => Math.max(Z[0] + h + 0.08, Math.min(Z[2] - h - 0.08, x));
    // the vault door: the gap its frame fills (the plan door's x, w), the opening in the frame (the
    // leaves': a..b), hinged at the end away from the strip's way in; the day gate at the other end
    const vf = L.fp(v.door), gw = +(vf.mx[0] - vf.mn[0] + 0.004).toFixed(3), op = F.vaultOpening(v.door);
    const oa = +(v.x + op.ox0).toFixed(3), ob = +(oa + op.ow).toFixed(3), lf = { a: oa, b: ob, h: op.oh, metal: v.door.metal };
    const top = +(vf.mx[2] + 0.002).toFixed(3);
    const vDoor = { wall: 'inner', wi: 1, kind: 'vault', x: v.x, w: gw, top, swing: -1, into: 1, use: -0.8, leaf: Object.assign({ hinge: left ? 'start' : 'end' }, lf) };
    const gate = { wall: 'inner', wi: 1, kind: 'daygate', x: v.x, w: gw, top, swing: 1, use: 0.1, same: true, leaf: Object.assign({ hinge: left ? 'end' : 'start' }, lf) };
    // the tellers' door: behind the line, in the strip, as far from the vault door as it goes
    const t = extra.tellers, tLo = Math.max(t.x0, strip[0]) + 0.55, tHi = Math.min(t.x1, strip[2]) - 0.55;
    if (tHi < tLo) return null;
    const tDoor = { wall: 'inner', wi: 0, kind: 'staff', x: +(left ? tHi : tLo).toFixed(3), w: 0.9, swing: 1 };
    const main = extra.doors[0], inner = { wall: 'inner', wi: 0, kind: 'office', x: +clampX(main.x, offRect, 0.45).toFixed(3), w: 0.9, swing: 1 };
    // (the office door past the teller partition, or none fits: the plain back rooms)
    if (left ? inner.x - 0.45 < t.end + 0.1 : inner.x + 0.45 > t.end - 0.1) return null;
    const doors = [vDoor, gate, tDoor, inner];
    // (a drive-up booth that is a room of its own, past the teller partition: its door from the
    // office, beside the window unit, RECIPES.bank)
    const bo = extra.booth && extra.booth.own ? extra.booth : null, bR = bo && bo.x1 > W - 0.01;
    // (hinged on its side away from the lane's wall, the office's run down that wall kept past its swing)
    const boothDoor = bo ? { wall: 'inner', wi: 0, kind: 'staff', x: +(bR ? bo.x1 - bo.unit - 0.5 : bo.x0 + bo.unit + 0.5).toFixed(3), w: 0.8, swing: 1, hinge: bR ? 'start' : 'end' } : null;
    if (boothDoor && (boothDoor.x - 0.4 < offRect[0] + 0.05 || boothDoor.x + 0.4 > offRect[2] - 0.05 || Math.abs(boothDoor.x - inner.x) < 0.95)) return null;
    if (boothDoor) doors.push(boothDoor);
    let rDoor = null;
    if (restOK) { rDoor = { wall: 'inner', wi: 3, kind: 'restroom', x: +clampX(X(vw + VWt + rw / 2), restRect, sz.door / 2).toFixed(3), w: sz.door, swing: 1 }; doors.push(rDoor); }
    const pin = pinAt(r, offRect[0] + 0.55, offRect[2] - 0.55);
    if (r.backAt != null) r.backPin = pin == null ? 'own' : 'at';
    const bx = pin != null ? pin : left ? offRect[2] - 0.7 : offRect[0] + 0.7;
    const backDoor = { wall: 'back', kind: 'back', x: +bx.toFixed(3), w: 0.9 };
    doors.push(backDoor);
    const zone = (Z, door, back, o = {}) => Object.assign({ avoidN: [[door.x - Z[0] - door.w / 2 - 0.1, door.x - Z[0] + door.w / 2 + 0.1]], avoidS: back ? [[back.x - Z[0] - back.w / 2 - 0.15, back.x - Z[0] + back.w / 2 + 0.15]] : [], innerX: door.x, backX: back ? back.x : Z[0], R, H: r.H, coldWall: left ? 'e' : 'w', style: 'staff', metal: v.door.metal, jp: sz.jp }, o);
    // the vault door's frame in its wall: its back flush with the vault side's face
    L.zone = 0;
    L.put(v.door, v.x, ys + VWt - vf.mx[1], 0, 0, { role: 'vault door' });
    L.zone = 1;
    // (the office's wall on the strip's side open as deep as the strip: its runs start past it)
    const zo = zone(offRect, inner, backDoor, { sideMin: Object.assign(boothDoor ? { [bR ? 'e' : 'w']: 1.0 } : {}, { [left ? 'w' : 'e']: ys - y0 + 0.4 }) });
    if (boothDoor) zo.avoidN.push([boothDoor.x - offRect[0] - 0.5, boothDoor.x - offRect[0] + 0.5]);
    const way = wayDown(L, r, offRect, zo, 'office');
    const m = BACK.office(L, way ? way.Z : offRect, zo);
    if (way) settleWay(L, way, (m.targets = m.targets || []));
    // (the office's side open to the staff's strip, and the way through it, kept clear)
    else if (r.freestanding) { const op = offRect[1] + ys - y0 + 0.4; utilityCorner(L, offRect, [{ x: inner.x, w: inner.w, y: offRect[1] }, { x: backDoor.x, w: backDoor.w, y: D }], (m.targets = m.targets || []), m.walls || [], [left ? [offRect[0], offRect[1], offRect[0] + 0.9, op] : [offRect[2] - 0.9, offRect[1], offRect[2], op]]); }
    L.zone = 3;
    const vv = BACK.vault(L, vRect, zone(vRect, vDoor, null));
    let rr = null;
    if (restOK) { L.zone = 4; rr = BACK.restroom(L, restRect, zone(restRect, rDoor, null)); }
    L.zone = 0;
    const lib = MB.furnishMaterials.lib, fmOf = (f) => { if (!f) return null; const id = `floor.${f.pattern}.${Math.max(0, 'abcdefgh'.indexOf(f.colorway))}`; return lib[id] ? id : `floor.${f.pattern}.0`; };
    const rooms = [{ id: 'office', kind: 'office', rect: offRect, floorMat: fmOf(m.floor) }, { id: 'workroom', kind: 'office', rect: strip, floorMat: fmOf(m.floor) }, { id: 'vault', kind: 'vault', rect: vRect, floorMat: fmOf(vv.floor) }];
    if (rr) rooms.push({ id: 'restroom', kind: 'restroom', rect: restRect, floorMat: fmOf(rr.floor), tile: true });
    if (chase) rooms.push({ id: 'chase', kind: 'chase', rect: chase, floorMat: null });
    // (behind the line, the vault door's front and the strip reached from the tellers' side)
    const tg = [{ what: 'the vault door', p: [X(Math.min(sx - 0.4, vw + VWt + 0.3)), ys - 0.5], r: 0.3 }];
    return { rooms, walls, doors, targets: [...tg, ...(m.targets || []), ...(vv.targets || []), ...((rr && rr.targets) || [])] };
  };

  // the way down in a building of its own (INTERIORS_GUIDE.md 1.4; the stair family, FURNITURE_GUIDE.md
  // 6.36): basement stairs, or a bar's or a restaurant's cellar hatch, in back room Z (zone ctx c),
  // laid before the room's own fill.
  // - stairs: along the back wall when the room is wide (turned, the deep end at a side wall, the
  //   entry toward the room, 0.9 m clear before it; the wall it takes added to c.avoidS); else down a
  //   side wall, the entry toward the partition with the floor before it clear to the partition, and
  //   the room filled in what is left (way.Z: its wall on that side the stairs' guard or box, the
  //   runs along it starting 1.4 m in and the partition's 0.8 m off it, so the way to the stairs
  //   stays open). A guard round the
  //   opening (enclosure rail) or a partition box with its door (walls). A bar's are the pub's wood,
  //   the rest a basement's paint or steel.
  // - a hatch: in a back corner as the stairs down a side wall, its ladder end toward the partition;
  //   open (its fold-up rail up) or shut (flush, walked over).
  // Japan's rooms have none (no basement under a konbini or a small shop). The room keeps WAY_REST m
  // of its width for its own line (a kitchen its cook line). Returns {p, Z (the rect left to fill),
  // keep (rects kept clear: the piece, the floor before its entry), target} or null.
  const WAY_REST = { kitchen: 4.2, backroom: 3.0, cellar: 2.0, pressing: 2.6, office: 2.6, stock: 2.6 };
  const wayDown = (L, r, Z, c, kind) => {
    // (a building on a slab, no basement under it: modern fast food, a convenience store, a strip,
    // I.fromBuilding's room.slab)
    if (!r.freestanding || isJP(r) || r.slab) return null;
    const len = Z[2] - Z[0], dep = Z[3] - Z[1], R = F.rng((r.seed | 0) + 41), bar = r.recipe === 'bar';
    const rest = WAY_REST[kind] || 2.4;
    // (a compact flight: a going of 0.26-0.27 m, 0.92-1.0 m wide, to a basement 3 m down, so the
    // fewest treads show)
    const stair = (enc) => () => L.roll('stair', bar ? 'pub' : 'basement', { kind: ['down'], enclosure: [enc] }, { going: 0.26 + 0.01 * R(), fh: 3.0, w: 0.92 + 0.08 * R() });
    // (open, its rail up: the way down to the cellar under it, cellarOf; R() still drawn, the rolls after it the same;
    // the last try anywhere the flight, its run under the floor and its landing, does not fit)
    const hatch = () => L.roll('stair', bar ? 'pub' : 'shop', { kind: ['hatch'], state: [R() < 2 ? 'open' : 'closed'] });
    const flights = (R() < 0.4 ? ['walls', 'rail'] : ['rail', 'walls']).map(stair);
    const tries = bar ? (R() < 0.3 ? [...flights, hatch] : [hatch, ...flights]) : [...flights, hatch];
    // (a kitchen's walk-in first: the corner the services plan has it in kept, its condensing unit
    // outside)
    const wkP = kind === 'kitchen' && L.room && L.room.services && L.room.services.walkin;
    // (and the range under the plan's hood, its exhaust fan outside over it)
    const hdP = kind === 'kitchen' && L.room && L.room.services && (L.room.services.hoods || []).find((q) => !q.line && q.x > Z[0] && q.x < Z[2] && Math.abs(q.y - Z[3]) < 0.8);
    // (a stock room's walk-in the same: the drink wall's run it stands behind, the services plan's)
    const wkS = kind === 'stock' && c.coolers && L.room && L.room.services && L.room.services.walkin;
    const kept = [...(wkP ? [[wkP.x - wkP.w / 2 - 0.35 - Z[0], wkP.x + wkP.w / 2 + 0.35 - Z[0]]] : []), ...(wkS ? [[c.coolers[0] - 0.35 - Z[0], c.coolers[1] + 1.35 - Z[0]]] : []), ...(hdP ? [[hdP.x - 1.3 - Z[0], hdP.x + 1.3 - Z[0]]] : [])];
    const free = (a, b) => a >= -1e-6 && b <= len + 1e-6 && !c.avoidS.some(([u, v]) => a < v && b > u) && !kept.some(([u, v]) => a < v && b > u);
    const at0 = (fp, a) => rectOf(fp.mn, fp.mx, 0, 0, a);
    // (the side away from the room's door first)
    const doorLow = c.innerX - Z[0] < len / 2;
    for (const mk of tries) {
      // (ex: the flight's run on under the floor past the opening, and the landing at its foot, in the
      // cellar: kept inside the room)
      const spec = mk(), fp = L.fp(spec), hatchK = spec.kind === 'hatch', clear = hatchK && spec.state === 'closed' ? 0 : 0.9, bel = fp.below || 0;
      let put = null;
      // along the back wall (stairs in a wide room): a = -PI/2 has its entry toward -x, its deep end
      // at the east wall
      if (!hatchK) for (const a of doorLow ? [-Math.PI / 2, Math.PI / 2] : [Math.PI / 2, -Math.PI / 2]) {
        const q = at0(fp, a), pl = q[2] - q[0], pw = q[3] - q[1];
        if (len < pl + bel + clear + rest || dep < pw + 2.3) break;
        const east = a < 0, s0 = east ? len - 0.02 - bel - pl : 0.02 + bel, span = east ? [s0 - clear - 0.05, len] : [0, s0 + pl + clear + 0.05];
        if (!free(span[0], span[1])) continue;
        const y0 = Z[3] - 0.02 - pw, ex = east ? Z[0] + s0 : Z[0] + s0 + pl;
        put = { a, x: Z[0] + s0 - q[0], y: Z[3] - 0.02 - q[3], span, clearR: east ? [ex - clear, y0, ex, Z[3]] : [ex, y0, ex + clear, Z[3]], entry: [east ? ex - 0.45 : ex + 0.45, (y0 + Z[3]) / 2] };
        break;
      }
      // in a back corner, down a side wall: a = 0, the entry (a hatch's ladder end) toward the
      // partition, the floor before it clear to the partition
      if (!put) {
        const q = at0(fp, 0), pw = q[2] - q[0], pl = q[3] - q[1], cl = Math.max(0.9, clear);
        // (or turned round, a = PI: the entry at the back wall, 0.9 m off it, the flight running
        // on under the floor toward the front, when the room is too shallow for its run and landing
        // the other way; a way of 0.75 m beside it to that entry; the opening may end at the partition,
        // the run going on under it and the front room to the landing)
        const flip = dep < pl + bel + 0.02 + cl, band = pw + (flip ? 0.75 : len - pw - 0.25 >= rest + 0.5 ? 0.25 : 0.1);
        if ((flip ? dep < pl + 0.02 + cl + 0.05 || Z[3] - 0.02 - cl - pl - bel < 0.05 : false) || len - band < rest) continue;
        // (tight, its guard 0.9 m or less off the partition: only on a side kept clear of the room's
        // door, its swing and its way, and never the side left open to the room beside, c.sideMin)
        const tight = flip && dep < pl + 0.02 + cl + 0.9;
        for (const west of doorLow ? [false, true] : [true, false]) {
          if (!free(west ? 0 : len - band, west ? band : len)) continue;
          const x0 = west ? Z[0] + 0.02 : Z[2] - 0.02 - pw;
          if (tight && ((c.sideMin && c.sideMin[west ? 'w' : 'e']) || Math.abs(c.innerX - (x0 + pw / 2)) < pw / 2 + 1.5)) continue;
          if (flip) {
            const qf = at0(fp, Math.PI), yt = Z[3] - 0.02 - cl;
            put = { a: Math.PI, x: x0 - qf[0], y: yt - qf[3], clearR: [x0, yt, x0 + pw, Z[3]], entry: [x0 + pw / 2, (yt + Z[3]) / 2], side: west ? 'w' : 'e', band };
          } else {
            const ye = Z[3] - 0.02 - bel - pl;
            put = { a: 0, x: x0 - q[0], y: Z[3] - 0.02 - bel - q[3], clearR: [x0, Z[1], x0 + pw, ye], entry: [x0 + pw / 2, Math.max(Z[1] + 0.45, ye - 0.45)], side: west ? 'w' : 'e', band };
          }
          break;
        }
      }
      if (!put) continue;
      const p = L.put(spec, put.x, put.y, put.a, 0, { role: hatchK ? 'cellar hatch' : 'basement stairs' });
      // (the cellar goes under this back room: I.plan's cellarOf)
      L.cellarZ = Z.slice();
      let Zf = Z;
      if (put.span) { c.avoidS.push(put.span.map((v) => +v.toFixed(3))); const q = at0(fp, put.a); c.backDeep = { [put.a < 0 ? 'e' : 'w']: q[3] - q[1] + 0.02 + 0.25 }; }
      else {
        // (the room filled beside the stairs, a gap of 0.23 m off their guard where the room is wide
        // enough: its avoid intervals moved to the narrower rect's frame,
        // its runs along the stairs' side starting past the way to them)
        const sh = put.side === 'w' ? put.band : 0, nl = len - put.band;
        Zf = put.side === 'w' ? [Z[0] + put.band, Z[1], Z[2], Z[3]] : [Z[0], Z[1], Z[2] - put.band, Z[3]];
        const mv = (l) => l.map(([u, v]) => [+(u - sh).toFixed(3), +(v - sh).toFixed(3)]).filter(([u, v]) => v > 0 && u < nl);
        c.avoidN = mv(c.avoidN).concat([put.side === 'w' ? [0, 0.8] : [nl - 0.8, nl]]); c.avoidS = mv(c.avoidS);
        c.sideMin = { [put.side]: 1.4 };
      }
      return { p, Z: Zf, keep: [p.rect, ...(put.clearR ? [put.clearR] : [])], target: { what: hatchK ? 'the cellar hatch' : 'the stairs down', p: put.entry, r: 0.3 } };
    }
    return null;
  };
  // a building of its own with neither a closet nor a way down (a back too small for either): its
  // services in the trade's room instead (INTERIORS_GUIDE.md 1.4), the water heater and the
  // electrical panel side by side on a wall, 0.9 m clear before them, off the doors' ways (doors:
  // the room's own, each {x, w, y}); the mop sink with them when the room has none
  // (within rect Z alone: can a walker 0.5 m across get from point a to point b round the pieces?)
  const reachIn = (L, Z, a, b, walls = []) => {
    const st = 0.1, r = 0.25, h = st / 2 + 0.005, nx = Math.ceil((Z[2] - Z[0]) / st), ny = Math.ceil((Z[3] - Z[1]) / st), free = new Uint8Array(nx * ny), seen = new Uint8Array(nx * ny);
    const P = L.pieces.filter((q) => !q.on && !q.flat && q.z0 < 1.5).map((q) => q.rect).concat(walls.filter((w) => (w.z0 || 0) < 1.5).map((w) => [w.x0, w.y0, w.x1, w.y1]));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = Z[0] + (i + 0.5) * st, y = Z[1] + (j + 0.5) * st;
      if (x < Z[0] + r || x > Z[2] - r || y < Z[1] + r || y > Z[3] - r) continue;
      // (a cell any part of which comes within r of a piece is shut, as the room's own grid (I.grid)
      // shuts it: a gap that only a cell's middle passes is no way through)
      if (!P.some((q) => x + h > q[0] - r && x - h < q[2] + r && y + h > q[1] - r && y - h < q[3] + r)) free[j * nx + i] = 1;
    }
    const cell = (p) => [Math.max(0, Math.min(nx - 1, Math.floor((p[0] - Z[0]) / st))), Math.max(0, Math.min(ny - 1, Math.floor((p[1] - Z[1]) / st)))];
    const [i0, j0] = cell(a), q = [];
    if (free[j0 * nx + i0]) { seen[j0 * nx + i0] = 1; q.push(j0 * nx + i0); }
    while (q.length) { const c = q.pop(), i = c % nx, j = (c - i) / nx; for (const [di, dj] of NB) { const u = i + di, v = j + dj, k = v * nx + u; if (u >= 0 && v >= 0 && u < nx && v < ny && !seen[k] && free[k]) { seen[k] = 1; q.push(k); } } }
    const [i1, j1] = cell(b);
    for (let j = j1 - 2; j <= j1 + 2; j++) for (let i = i1 - 2; i <= i1 + 2; i++) if (i >= 0 && j >= 0 && i < nx && j < ny && seen[j * nx + i]) return true;
    return false;
  };
  const utilityCorner = (L, Z, doors, targets, walls = [], keep = []) => {
    const zi = L.zone, hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01;
    const mine = () => L.pieces.filter((q) => q.zone === zi && !q.on);
    const ways = (ds) => ds.map((d) => [d.x - d.w / 2 - 0.15, d.y - 1.1, d.x + d.w / 2 + 0.15, d.y + 1.1]);
    const all = [...(mine().some((q) => q.spec.kind === 'mopsink') ? [] : [L.roll('restroom', 'staff', { kind: ['mopsink'] })]), L.roll('utility', 'utility', { kind: ['heater'] }), L.roll('utility', 'utility', { kind: ['panel'] })];
    // (all three, else the heater and the panel, else the heater)
    for (const specs of [all, all.slice(-2), all.slice(-2, -1)]) if (utilityRun(L, Z, specs, ways(doors), mine, hit, doors, targets, walls, keep)) return true;
    return false;
  };
  const utilityRun = (L, Z, specs, ways, mine, hit, doors, targets, walls, keep = []) => {
    const ws = specs.map((sp) => widthOf(L, sp)), run = ws.reduce((a, b) => a + b, 0) + 0.05 * (specs.length - 1);
    for (const wall of ['s', 'w', 'e', 'n']) {
      const along = wall === 'n' || wall === 's', wl = along ? Z[2] - Z[0] : Z[3] - Z[1];
      for (let s0 = 0.05; s0 + run <= wl - 0.05 + 1e-6; s0 += 0.1) {
        const n0 = L.pieces.length, placed = [];
        let t = s0, ok = true;
        specs.forEach((sp, k) => { const p = onWall(L, Z, wall, t, sp, { role: { mopsink: 'mop sink', heater: 'water heater', panel: 'electrical panel' }[sp.kind] }); placed.push(p); t += ws[k] + 0.05; });
        // (the run's floor and the 0.9 m before it: nothing standing there, no door's way)
        const f = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[wall], deep = Math.max(...placed.map((p) => (along ? p.rect[3] - p.rect[1] : p.rect[2] - p.rect[0])));
        const R0 = [Math.min(...placed.map((p) => p.rect[0])), Math.min(...placed.map((p) => p.rect[1])), Math.max(...placed.map((p) => p.rect[2])), Math.max(...placed.map((p) => p.rect[3]))];
        const front = R0.slice();
        if (f[0] > 0) front[2] = R0[0] + deep + 0.9; else if (f[0] < 0) front[0] = R0[2] - deep - 0.9;
        if (f[1] > 0) front[3] = R0[1] + deep + 0.9; else if (f[1] < 0) front[1] = R0[3] - deep - 0.9;
        if (mine().some((q) => !placed.includes(q) && q.z0 < 2.2 && hit(q.rect, front)) || ways.some((w) => hit(w, front)) || walls.some((w) => hit([w.x0, w.y0, w.x1, w.y1], front)) || keep.some((k) => hit(k, R0))) ok = false;
        const c = [(R0[0] + R0[2]) / 2, (R0[1] + R0[3]) / 2], hd = along ? (R0[3] - R0[1]) / 2 : (R0[2] - R0[0]) / 2, tp = [c[0] + f[0] * (hd + 0.5), c[1] + f[1] * (hd + 0.5)];
        // (reached from the room's door: not shut in behind something)
        // (and the room's own targets still reached round it: a walk-in's clerk door, the racks)
        const d0 = [doors[0].x, doors[0].y + (doors[0].y < (Z[1] + Z[3]) / 2 ? 0.35 : -0.35)];
        if (ok && reachIn(L, Z, d0, tp, walls) && targets.every((g) => g.p[0] < Z[0] || g.p[0] > Z[2] || g.p[1] < Z[1] || g.p[1] > Z[3] || reachIn(L, Z, d0, g.p, walls))) {
          targets.push({ what: 'the water heater', p: tp, r: 0.35 });
          return true;
        }
        L.pieces.length = n0;
      }
    }
    return false;
  };
  // after the room's fill: whatever it put on the way down or before its entry taken away (with what
  // stood on it, and the targets at it); the way's own target added
  const settleWay = (L, way, targets) => {
    const hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01;
    const gone = new Set(L.pieces.filter((q) => q !== way.p && q.zone === way.p.zone && !q.on && q.z0 < 2.2 && way.keep.some((k) => hit(q.rect, k))));
    for (let k = 0; k < 3; k++) for (const q of L.pieces) if (q.on && gone.has(q.on)) gone.add(q);
    if (gone.size) {
      const lost = [...gone];
      L.pieces.splice(0, L.pieces.length, ...L.pieces.filter((q) => !gone.has(q)));
      for (let i = targets.length - 1; i >= 0; i--) { const t = targets[i]; if (lost.some((q) => t.p[0] > q.rect[0] - 0.9 && t.p[0] < q.rect[2] + 0.9 && t.p[1] > q.rect[1] - 0.9 && t.p[1] < q.rect[3] + 0.9)) targets.splice(i, 1); }
    }
    targets.push(way.target);
  };
  // lay out the back zone round a back hall (INTERIORS_GUIDE.md 1.2): an open doorway from the front
  // room into a hall along the partition, the restrooms and the janitor's closet opening off its back
  // wall, the hall turning down a leg to the rear exit at its end; beside them the trade's own room
  // (kitchen, cellar, stock room), its own door from the front room. Every door stays in a wall that
  // runs across the room. From the side wall the restroom is on:
  //   [restroom][restroom][closet][leg] | the trade's room
  // Restrooms by occupant load: two single-user rooms at 50 or more (never in Japan), the hall 1.1 m
  // wide there (0.9 under). What does not fit goes in turn: the second restroom, then the closet.
  // null when even one restroom and the leg leave the trade's room under 3 m, a konbini's under 5.2
  // (the old layout then).
  const BUSY = 100;
  const CLOSET_W = 1.4, LEG_W = 1.1, OCC = { bar: 0.9, diner: 1.4, cafe: 1.4, izakaya: 1.0, restaurant: 1.4 };
  // (the trade's room at least this wide: a konbini keeps the 5.2 m its walk-in needs, the closet
  // going first and its mop sink to the stock room)
  const MAIN_MIN = { konbini: 5.2 };
  const hallRooms = (L, r, bz, extra, R, o = {}) => {
    const { W, D } = r, y0 = bz.y0, rs = extra.restroom, main = (extra.doors || [])[0], T = WALL_T;
    const mainKind = r.recipe === 'bar' && r.food ? 'kitchen' : { diner: 'kitchen', cafe: 'backroom', konbini: 'stock', shop: 'stock', countershop: 'stock', salon: 'stock', office: 'stock', gaming: 'stock', hall: 'stock', civic: 'stock', home: 'stock', bar: 'cellar', cleaners: 'pressing', izakaya: 'cellar', restaurant: 'kitchen' }[r.recipe];
    const lib = MB.furnishMaterials.lib, fmOf = (f) => { if (!f) return null; const id = `floor.${f.pattern}.${Math.max(0, 'abcdefgh'.indexOf(f.colorway))}`; return lib[id] ? id : `floor.${f.pattern}.0`; };
    const clampX = (x, Z, h) => Math.max(Z[0] + h + 0.08, Math.min(Z[2] - h - 0.08, x));
    const sz = restSize(r), load = (W * bz.Df) / (OCC[r.recipe] || 5.6), canOut = mainKind === 'kitchen' || mainKind === 'stock';
    let left = rs.side === 'left';
    let hw = load >= 50 ? 1.1 : 0.9;
    // (Japan's toilet room its own depth: a few cm too many for a chase behind it widen the hall)
    if (sz.jp && wantsWC(r)) { const extra = D - (y0 + hw + T) - sz.d; if (extra > 0 && extra < 0.4) hw += extra; }
    const ry0 = +(y0 + hw + T).toFixed(3);
    // (a restroom needs 2.0 m behind the hall's wall, Japan's toilet room its own depth; the closet
    // 2.0, its mop sink clear of the door's swing)
    const wcFits = wantsWC(r) && D - ry0 >= (sz.jp ? sz.d - 0.01 : 2.0), closetFits = D - ry0 >= 2.0;
    if (wantsWC(r) && !wcFits) return null;
    const nWC = !wcFits ? 0 : !sz.jp && load >= 50 ? 2 : 1;
    // (a busy place, BUSY people or more: men's and women's rooms with stalls (BACK.restrooms), where the
    // zone is deep enough and the trade's room keeps 39% of the width (45% in a building of its own, whose way down stands
    // there too), a kitchen 7 m for its stores)
    const busy = (W * bz.Df) / (OCC[r.recipe] || (r.recipe === 'hall' ? 1.4 : 5.6)), big = nWC === 2 && busy >= BUSY && D - ry0 >= 3.0 ? [3.4, 3.0, MULTI.min].filter((w) => busy >= 180 || w < 3.4) : [];
    let bigW = 0;
    // (x from the restroom's side wall: a span a..a+w as room x)
    const X = (a, w) => (left ? [a, a + w] : [W - a - w, W - a]);
    // (o.closetFirst: a building of its own with no way down keeps its utility closet before a second
    // restroom)
    const order = [];
    for (const n of nWC === 2 ? [2, 1] : [nWC]) for (const cl of closetFits ? [true, false] : [false]) order.push([n, cl]);
    if (o.closetFirst) order.sort((p, q) => q[1] - p[1]);
    const pickOf = (legW) => {
      for (const cl of closetFits ? [true, false] : [false]) for (const w of big) { // (a narrower pair before the closet goes)
        const items = ['restroom', 'restroom', ...(cl ? ['closet'] : [])], used = items.reduce((a, k) => a + (k === 'closet' ? CLOSET_W : w) + T, 0) + legW + T;
        if (W - used >= Math.max(MAIN_MIN[r.recipe] || 3.0, mainKind === 'kitchen' ? 7.0 : 0, (r.freestanding ? 0.45 : 0.39) * W)) { bigW = w; return { items, used, legW }; }
      }
      bigW = 0;
      for (const [n, cl] of order) {
        const items = [...Array(n).fill('restroom'), ...(cl ? ['closet'] : [])];
        const used = items.reduce((a, k) => a + (k === 'closet' ? CLOSET_W : sz.w) + T, 0) + legW + T;
        if (W - used >= (MAIN_MIN[r.recipe] || 3.0)) return { items, used, legW };
      }
      return null;
    };
    let pick = pickOf(LEG_W);
    if (!pick) return null;
    // the building's back door (r.backAt; s: its distance from the restrooms' side wall) is the rear
    // exit at the leg's end (INTERIORS_GUIDE.md 1.5: never through the kitchen): where the leg ends;
    // else the leg moved to the side wall nearer the door and widened to take it ([leg][restroom]
    // [closet] | the trade's room; the restrooms going to that end, the hall's way in and the trade's
    // room's door trading places); else the layout's own spot (locked)
    let hint = { hall: rs.x, main: main.x }, pinned = null, legFirst = false;
    if (r.backAt != null) {
      const s = left ? r.backAt : W - r.backAt, cellsW = pick.used - LEG_W - T;
      if (s >= cellsW + 0.5 - 1e-6 && s <= cellsW + LEG_W - 0.5 + 1e-6) pinned = 'leg';
      else {
        const flip = s >= cellsW + 0.5, s2 = flip ? W - s : s;
        const p2 = s2 >= 0.5 - 1e-6 && s2 + 0.5 <= 2.6 ? pickOf(Math.max(LEG_W, +(s2 + 0.5).toFixed(3))) : null;
        if (p2) { pick = p2; legFirst = true; pinned = 'leg'; if (flip) { left = !left; hint = { hall: main.x, main: rs.x }; } }
      }
      r.backPin = pinned == null ? 'own' : legFirst ? 'moved' : 'at';
    }
    const walls = [{ x0: 0, y0: bz.Df, x1: W, y1: y0 }];
    const rooms = [], doors = [], targets = [], chases = [];
    let a = legFirst ? pick.legW + T : 0;
    const cells = pick.items.map((k) => { const w = k === 'closet' ? CLOSET_W : bigW || sz.w, x = X(a, w); a += w + T; return { k, x }; });
    const leg = legFirst ? X(0, pick.legW) : X(a, LEG_W), mainR = left ? [pick.used, y0, W, D] : [0, y0, W - pick.used, D];
    const block = left ? [0, pick.used - T] : [W - pick.used + T, W];
    // the hall's back wall (index 1) over the cells, a wall after each cell, the wall to the trade's room
    if (legFirst) {
      // (the leg along the side wall: the hall's back wall from the leg to the trade's room's wall, the
      // leg's own wall, a wall after each cell, the last one the trade's room's)
      const sp = (a0, a1, y, y1) => { const q = X(a0, a1 - a0); return { x0: q[0], y0: y, x1: q[1], y1 }; };
      if (cells.length) walls.push(sp(pick.legW, pick.used - T, y0 + hw, ry0));
      walls.push(sp(pick.legW, pick.legW + T, y0 + hw, D));
      cells.forEach((c, i) => { const e = (left ? c.x[1] : W - c.x[0]); walls.push(sp(e, e + T, i === cells.length - 1 ? y0 : ry0, D)); });
    } else {
      if (cells.length) walls.push(left ? { x0: 0, y0: y0 + hw, x1: leg[0], y1: ry0 } : { x0: leg[1], y0: y0 + hw, x1: W, y1: ry0 });
      for (const c of cells) walls.push(left ? { x0: c.x[1], y0: ry0, x1: c.x[1] + T, y1: D } : { x0: c.x[0] - T, y0: ry0, x1: c.x[0], y1: D });
      walls.push(left ? { x0: leg[1], y0, x1: leg[1] + T, y1: D } : { x0: leg[0] - T, y0, x1: leg[0], y1: D });
    }
    // the doors: the hall's open doorway where the front room keeps its way to the restroom, the
    // trade's room its own, the rear exit at the leg's end; the diner's kitchen and the konbini's
    // stock room a delivery door of their own
    const hallD = { wall: 'inner', wi: 0, kind: 'hall', x: +clampX(hint.hall, [block[0], 0, block[1], 0], 0.45).toFixed(3), w: 0.9, swing: 1, fixed: true };
    const inner = { wall: 'inner', wi: 0, kind: main.kind || 'kitchen', x: +clampX(hint.main, mainR, 0.45).toFixed(3), w: 0.9, swing: 1 };
    // (pinned: the building's back door the one way out, at the leg's end)
    const backD = { wall: 'back', kind: 'back', x: +(pinned ? r.backAt : (leg[0] + leg[1]) / 2).toFixed(3), w: 0.9 };
    const delivery = canOut && !pinned ? { wall: 'back', kind: 'back', x: +(left ? mainR[2] - 0.7 : mainR[0] + 0.7).toFixed(3), w: 0.9 } : null;
    const zone = (Z, door, back, more) => Object.assign({ avoidN: [[door.x - Z[0] - door.w / 2 - 0.1, door.x - Z[0] + door.w / 2 + 0.1]], avoidS: back ? [[back.x - Z[0] - back.w / 2 - 0.15, back.x - Z[0] + back.w / 2 + 0.15]] : [], innerX: door.x, backX: back ? back.x : Z[0], R, H: r.H, coldWall: left ? 'e' : 'w', style: r.recipe, coolers: extra.coolers, jp: isJP(r) }, more || {});
    // the kitchen's pass (INTERIORS_GUIDE.md 2, 3): a window in the partition where the plates come
    // out, the front room's side 0.9 m clear, nearest the bar (a pub) or the counter (a diner), clear
    // of the kitchen's own door; nothing on the kitchen's side against it
    let pass = null;
    if (mainKind === 'kitchen' && r.H >= 2.6) {
      const spec = L.roll('kitchen', null, { kind: ['pass'] }, { w: 1.2 }), fp = L.fp(spec), win = fp.window;
      if (win) {
        const half = (fp.mx[0] - fp.mn[0]) / 2, fronts = L.pieces.filter((p) => !p.zone && p.role !== 'bus station' && !p.on && !p.flat && (p.z0 < 1.5 || (p.z0 < fp.mx[2] && p.rect[3] > bz.Df - 0.3)));
        const at = (L.pieces.find((p) => !p.zone && (p.role === 'bar' || p.role === 'counter')) || {}).rect;
        // (a restaurant's by its dining floor's service side, extra.passX)
        const wx = extra.passX != null ? extra.passX : at ? (at[0] + at[2]) / 2 : (mainR[0] + mainR[2]) / 2;
        let best = null;
        for (let x = mainR[0] + half + 0.3; x <= mainR[2] - half - 0.3 + 1e-6; x += 0.1) {
          if (Math.abs(x - inner.x) < half + inner.w / 2 + 0.3) continue;
          const clear = [x - half - 0.1, bz.Df - 0.9, x + half + 0.1, bz.Df];
          if (fronts.some((p) => rectHit(p.rect, clear))) continue;
          if (best == null || Math.abs(x - wx) < Math.abs(best - wx)) best = x;
        }
        if (best != null) pass = { spec, x: +best.toFixed(3), win, half };
        // (a diner's bus station in the way of the pass: moved along the wall to the pass's side away
        // from the kitchen door, or, with no wall for it there, nearer the door; else taken up)
        const bus = L.pieces.find((p) => !p.zone && p.role === 'bus station');
        if (pass && bus && rectHit(bus.rect, [pass.x - half - 0.1, bz.Df - 0.9, pass.x + half + 0.1, bz.Df])) {
          L.pieces.splice(L.pieces.indexOf(bus), 1);
          const bw = bus.rect[2] - bus.rect[0], others = fronts.filter((p) => p !== bus), sideA = Math.sign(pass.x - inner.x) || 1;
          for (const x of [pass.x + sideA * (half + 0.15 + bw / 2), pass.x - sideA * (half + 0.15 + bw / 2)]) {
            const rr = [x - bw / 2, bus.rect[1], x + bw / 2, bus.rect[3]];
            if (rr[0] < 0.05 || rr[2] > r.W - 0.05 || Math.abs(x - inner.x) < bw / 2 + inner.w / 2 + 0.3 || others.some((p) => rectHit(p.rect, [rr[0] - 0.05, rr[1] - 0.9, rr[2] + 0.05, rr[3]]))) continue;
            const zn = L.zone; L.zone = 0; L.put(bus.spec, x, bus.y, bus.a, 0, { role: 'bus station' }); L.zone = zn;
            break;
          }
        }
      }
    }
    // the trade's room (zone 1), the hall and its leg (2, 3), then the cells
    const hasCloset = pick.items.includes('closet');
    const zm = zone(mainR, inner, delivery, { closet: hasCloset });
    if (pass) zm.avoidN.push([pass.x - mainR[0] - pass.half - 0.15, pass.x - mainR[0] + pass.half + 0.15]);
    L.zone = 1;
    const way = wayDown(L, r, mainR, zm, mainKind);
    const m = BACK[mainKind](L, way ? way.Z : mainR, Object.assign(zm, { part: { wi: 0 }, needUtil: !!r.freestanding && !hasCloset }));
    if (way) settleWay(L, way, (m.targets = m.targets || []));
    doors.push(...(m.doors || []));
    rooms.push({ id: mainKind, kind: mainKind, rect: mainR, floorMat: fmOf(m.floor) });
    targets.push(...(m.targets || []));
    const hallFloor = fmOf(floorOf(L, ['vct', 'sheet-vinyl']));
    rooms.push({ id: 'hall', kind: 'hall', rect: [block[0], y0, block[1], y0 + hw], floorMat: hallFloor });
    rooms.push({ id: 'hall-leg', kind: 'hall', rect: [leg[0], y0 + hw, leg[1], D], floorMat: hallFloor });
    doors.push(hallD, inner);
    // (a pharmacy whose building's back door drew the restrooms to its dispensary's side: the hall's
    // way in then the dispensary's, staff only, its stock shelving taken off the stretch before it)
    for (const p of L.pieces.filter((q) => q.inRoom === 'dispensary' && (q.role === 'stock shelving' || q.role === 'drawer cabinets') && rectHit(q.rect, [hallD.x - hallD.w / 2 - 0.1, bz.Df - 0.9, hallD.x + hallD.w / 2 + 0.1, bz.Df]))) L.pieces.splice(L.pieces.indexOf(p), 1);
    // (a kitchen with no room for a way down, its walk-in and its hood on its walls: a cellar hatch in
    // the back hall's floor, shut, flush and walked over (INTERIORS_GUIDE.md 1.4), 0.2 m in from the
    // hall and at least 1.2 m short of the back door)
    let hallHatch = false;
    if (!way && r.freestanding && !isJP(r) && !r.slab && mainKind === 'kitchen') {
      const lr = [leg[0], y0 + hw, leg[1], D], spec = L.roll('stair', 'shop', { kind: ['hatch'], state: ['closed'] }, { w: 0.9, l: 1.2 }), fp = L.fp(spec);
      if (fp.mx[0] - fp.mn[0] <= lr[2] - lr[0] - 0.04 && fp.mx[1] - fp.mn[1] <= lr[3] - lr[1] - 1.4) {
        L.zone = rooms.length;
        const hp = L.put(spec, (lr[0] + lr[2]) / 2 - (fp.mn[0] + fp.mx[0]) / 2, lr[1] + 0.2 - fp.mn[1], 0, 0, { role: 'cellar hatch' });
        targets.push({ what: 'the cellar hatch', p: [+((hp.rect[0] + hp.rect[2]) / 2).toFixed(3), +((hp.rect[1] + hp.rect[3]) / 2).toFixed(3)], r: 0.3 });
        hallHatch = true;
      }
    }
    // (the pass in its wall, turned so its kitchen side faces the kitchen; its hole a leafless gap
    // with a sill, so the kitchen shows through it and nobody walks through)
    if (pass) {
      L.zone = 0;
      L.put(pass.spec, pass.x, (bz.Df + y0) / 2, Math.PI, 0, { role: 'pass' });
      const g0 = pass.x - pass.win.x1, g1 = pass.x - pass.win.x0;
      doors.push({ wall: 'inner', wi: 0, kind: 'pass', x: +((g0 + g1) / 2).toFixed(3), w: +(g1 - g0).toFixed(3), sill: +pass.win.z0.toFixed(3), top: +pass.win.z1.toFixed(3), swing: 1, fixed: true });
    }
    let nR = 0;
    const set = {};
    for (const c of cells) {
      const isWC = c.k === 'restroom', multi = isWC && bigW > 0, end = isWC ? (multi && D - ry0 <= 4.7 ? D : restEnd(ry0, D, multi ? 4.4 : sz.d)) : D;
      const Z = [c.x[0], ry0, c.x[1], end];
      const dw = isWC ? sz.door : 0.8, d = { wall: 'inner', wi: 1, kind: c.k, x: +clampX(multi ? Z[0] : (c.x[0] + c.x[1]) / 2, Z, dw / 2).toFixed(3), w: dw, swing: 1 };
      doors.push(d);
      L.zone = rooms.length + 1;
      const which = nWC === 2 && isWC ? (nR++ === 0 ? { which: 'women' } : { which: 'men' }) : {};
      const f = BACK[multi ? 'restrooms' : isWC ? 'restroom' : 'closet'](L, Z, zone(Z, d, null, multi ? Object.assign({ set }, which) : which));
      rooms.push({ id: isWC ? (nWC === 2 ? (which.which === 'women' ? 'womens' : 'mens') : 'restroom') : 'closet', kind: c.k, rect: Z, floorMat: fmOf(f.floor), ...(isWC ? { tile: true } : {}) });
      targets.push(...(f.targets || []));
      // (a restroom less deep than its cell: a closed chase behind it, the pipes')
      if (end < D - 0.01) { walls.push({ x0: c.x[0], y0: end, x1: c.x[1], y1: end + T }); chases.push([c.x[0], end + T, c.x[1], D]); }
    }
    if (r.freestanding && !way && !hasCloset) {
      L.zone = 1;
      const uc = () => utilityCorner(L, mainR, [{ x: inner.x, w: inner.w, y: mainR[1] }, ...(delivery ? [{ x: delivery.x, w: delivery.w, y: D }] : []), ...(pass ? [{ x: pass.x, w: 2 * pass.half, y: mainR[1] }] : [])], targets, m.walls || [], m.keep || []);
      // (a room too full for them, a konbini's beside its walk-in: one rack the fewer, then again)
      if (!uc()) { const rk = L.pieces.filter((q) => q.zone === 1 && q.family === 'rack'); if (rk.length) { L.pieces.splice(L.pieces.indexOf(rk[rk.length - 1]), 1); uc(); } }
    }
    L.zone = 0;
    for (const q of chases) rooms.push({ id: 'chase', kind: 'chase', rect: q, floorMat: null });
    doors.push(backD);
    if (delivery) doors.push(delivery);
    targets.push({ what: 'the back door', p: [backD.x, D - 0.6], r: 0.3 }, { what: 'the way into the back hall', p: [hallD.x, bz.Df - 0.45], r: 0.3 });
    return { rooms, walls: walls.concat(m.walls || []), doors, targets, way: !!way, hatch: hallHatch, closet: hasCloset };
  };
  // the back zone: round a back hall when it fits, else the old way (one restroom beside the trade's
  // room, the exit through that room)
  const backRooms = (L, r, bz, extra, R) => {
    if (!extra.restroom || !(extra.doors || [])[0]) return null;
    // (the pieces as they were, not just their count: a hall layout may move a front-room piece, the
    // diner's bus station out of the pass's way)
    const n0 = L.pieces.slice(), n1 = L.n, h = hallRooms(L, r, bz, extra, R);
    // (a building of its own with neither a closet nor a way down: again, the closet first)
    if (h && r.freestanding && !h.way && !h.closet) {
      L.pieces.splice(0, L.pieces.length, ...n0); L.n = n1;
      return hallRooms(L, r, bz, extra, R, { closetFirst: true }) || h;
    }
    if (h) return h;
    L.pieces.splice(0, L.pieces.length, ...n0);
    return oldBackRooms(L, r, bz, extra, R);
  };
  // the old layout: the restroom (or a pair) beside the trade's room, the back exit through it
  const oldBackRooms = (L, r, bz, extra, R) => {
    const { W, D, H } = r, y0 = bz.y0, rs = extra.restroom, main = (extra.doors || [])[0];
    if (!rs || !main) return null;
    let left = rs.side === 'left';
    const mainKind = { diner: 'kitchen', cafe: 'backroom', konbini: 'stock', shop: 'stock', countershop: 'stock', salon: 'stock', office: 'stock', gaming: 'stock', hall: 'stock', civic: 'stock', home: 'stock', bar: 'cellar', cleaners: 'pressing', izakaya: 'cellar', restaurant: 'kitchen' }[r.recipe];
    const lib = MB.furnishMaterials.lib, fmOf = (f) => { if (!f) return null; const id = `floor.${f.pattern}.${Math.max(0, 'abcdefgh'.indexOf(f.colorway))}`; return lib[id] ? id : `floor.${f.pattern}.0`; };
    const clampX = (x, Z, h) => Math.max(Z[0] + h + 0.08, Math.min(Z[2] - h - 0.08, x));
    const zone = (Z, door, back) => ({ avoidN: [[door.x - Z[0] - door.w / 2 - 0.1, door.x - Z[0] + door.w / 2 + 0.1]], avoidS: back ? [[back.x - Z[0] - back.w / 2 - 0.15, back.x - Z[0] + back.w / 2 + 0.15]] : [], innerX: door.x, backX: back ? back.x : Z[0], R, H, coldWall: left ? 'e' : 'w', style: r.recipe, coolers: extra.coolers, jp: isJP(r) });
    // (no customers' restroom: the back room the zone's whole width)
    if (!wantsWC(r)) {
      const mainRect = [0, y0, W, D];
      const inner = { wall: 'inner', wi: 0, kind: main.kind || 'kitchen', x: +clampX(main.x, mainRect, 0.45).toFixed(3), w: 0.9, swing: 1 };
      const pin = pinAt(r, 0.55, W - 0.55);
      if (r.backAt != null) r.backPin = pin == null ? 'own' : 'at';
      const backDoor = { wall: 'back', kind: 'back', x: +(pin != null ? pin : inner.x > W / 2 ? 0.7 : W - 0.7).toFixed(3), w: 0.9 };
      L.zone = 1;
      const zm = zone(mainRect, inner, backDoor), way = wayDown(L, r, mainRect, zm, mainKind);
      const m = BACK[mainKind](L, way ? way.Z : mainRect, Object.assign(zm, { roomUtil: !!r.freestanding && !way }));
      if (way) settleWay(L, way, (m.targets = m.targets || []));
      else if (r.freestanding) utilityCorner(L, mainRect, [{ x: inner.x, w: inner.w, y: mainRect[1] }, { x: backDoor.x, w: backDoor.w, y: D }], (m.targets = m.targets || []), m.walls || []);
      L.zone = 0;
      return { rooms: [{ id: mainKind, kind: mainKind, rect: mainRect, floorMat: fmOf(m.floor) }], walls: [{ x0: 0, y0: bz.Df, x1: W, y1: y0 }].concat(m.walls || []), doors: [inner, backDoor], targets: [...(m.targets || [])] };
    }
    // (a men's and women's pair when the front asks for one and the zone keeps its 3 m back room;
    // else one restroom)
    // (a restroom a person's size: REST_W wide, REST_D deep off the partition; a deeper zone keeps a
    // closed chase behind it, the pipes' and nobody's)
    const sz = restSize(r), pair = !!rs.pair && !sz.jp && W - 2 * sz.w - 2 * WALL_T >= 3.0;
    const rw = sz.w, span = pair ? 2 * rw + WALL_T : rw, ry1 = restEnd(y0, D, sz.d);
    // (the building's back door, r.backAt, in the restrooms: they go to the other end, the trade's
    // room's door and theirs trading places)
    const mainOf = (lf) => (lf ? [span + WALL_T, y0, W, D] : [0, y0, W - span - WALL_T, D]), fitsIn = (Z) => pinAt(r, Z[0] + 0.55, Z[2] - 0.55) != null;
    let hint = { rest: rs.x, main: main.x };
    const flip = r.backAt != null && !fitsIn(mainOf(left)) && fitsIn(mainOf(!left));
    if (flip) { left = !left; hint = { rest: main.x, main: rs.x }; }
    const restRect = left ? [0, y0, rw, ry1] : [W - rw, y0, W, ry1], mainRect = left ? [span + WALL_T, y0, W, D] : [0, y0, W - span - WALL_T, D];
    const rest2 = pair ? (left ? [rw + WALL_T, y0, span, ry1] : [W - span, y0, W - rw - WALL_T, ry1]) : null;
    const chase = ry1 < D ? (left ? [0, ry1 + WALL_T, span, D] : [W - span, ry1 + WALL_T, W, D]) : null;
    if (mainRect[2] - mainRect[0] < 3.0) return null;
    const inner = { wall: 'inner', wi: 0, kind: main.kind || 'kitchen', x: +clampX(hint.main, mainRect, 0.45).toFixed(3), w: 0.9, swing: 1 };
    const rDoor = { wall: 'inner', wi: 0, kind: 'restroom', x: +clampX(hint.rest, restRect, sz.door / 2).toFixed(3), w: sz.door, swing: 1 };
    const pin = pinAt(r, mainRect[0] + 0.55, mainRect[2] - 0.55);
    if (r.backAt != null) r.backPin = pin == null ? 'own' : flip ? 'moved' : 'at';
    const bx = pin != null ? pin : inner.x - mainRect[0] > mainRect[2] - inner.x ? mainRect[0] + 0.7 : mainRect[2] - 0.7;
    const backDoor = { wall: 'back', kind: 'back', x: +bx.toFixed(3), w: 0.9 };
    const walls = [{ x0: 0, y0: bz.Df, x1: W, y1: y0 }, { x0: left ? span : W - span - WALL_T, y0, x1: left ? span + WALL_T : W - span, y1: D }];
    if (pair) walls.push({ x0: left ? rw : W - rw - WALL_T, y0, x1: left ? rw + WALL_T : W - rw, y1: ry1 });
    if (chase) walls.push({ x0: left ? 0 : W - span, y0: ry1, x1: left ? span : W, y1: ry1 + WALL_T });
    L.zone = 1;
    const zm = zone(mainRect, inner, backDoor), way = wayDown(L, r, mainRect, zm, mainKind);
    const m = BACK[mainKind](L, way ? way.Z : mainRect, Object.assign(zm, { roomUtil: !!r.freestanding && !way }));
    if (way) settleWay(L, way, (m.targets = m.targets || []));
    else if (r.freestanding) utilityCorner(L, mainRect, [{ x: inner.x, w: inner.w, y: mainRect[1] }, { x: backDoor.x, w: backDoor.w, y: D }], (m.targets = m.targets || []), m.walls || []);
    L.zone = 2;
    const rr = BACK.restroom(L, restRect, Object.assign(zone(restRect, rDoor, null), pair ? { which: 'women' } : {}));
    // (the pair's second, the men's: its door in the partition near its own middle)
    let rr2 = null, rDoor2 = null;
    if (pair) {
      rDoor2 = { wall: 'inner', wi: 0, kind: 'restroom', x: +clampX(left ? rest2[2] - 0.6 : rest2[0] + 0.6, rest2, 0.425).toFixed(3), w: 0.85, swing: 1 };
      L.zone = 3;
      rr2 = BACK.restroom(L, rest2, Object.assign(zone(rest2, rDoor2, null), { which: 'men' }));
    }
    L.zone = 0;
    return {
      rooms: [{ id: mainKind, kind: mainKind, rect: mainRect, floorMat: fmOf(m.floor) }, { id: pair ? 'womens' : 'restroom', kind: 'restroom', rect: restRect, floorMat: fmOf(rr.floor), tile: true }, ...(pair ? [{ id: 'mens', kind: 'restroom', rect: rest2, floorMat: fmOf(rr2.floor), tile: true }] : []), ...(chase ? [{ id: 'chase', kind: 'chase', rect: chase, floorMat: null }] : [])],
      walls: walls.concat(m.walls || []), doors: [inner, rDoor, ...(pair ? [rDoor2] : []), backDoor], targets: [...(m.targets || []), ...(rr.targets || []), ...((rr2 && rr2.targets) || [])],
    };
  };

  // the lit exit signs over the ways out: the front door (on the wall over it, or hung just inside
  // when glass runs up over the door) and the back exit. Japan's (room.region 'jp'; with no region a
  // konbini is Japanese) are the green running-figure door signs; the US's say EXIT.
  const exitSigns = (L, r, doors, rooms) => {
    const region = r.region || (r.recipe === 'konbini' ? 'jp' : 'us'), H = r.H, z0 = L.zone;
    for (const d of doors) {
      // (a house's doors: no exit signs)
      if ((d.kind !== 'front' && d.kind !== 'back') || r.recipe === 'home') continue;
      const top = d.top || 2.1, glassOver = d.kind === 'front' && !!r.transom;
      const fix = region === 'jp' ? { face: ['door'], arrow: ['none'] } : { face: ['red', 'red', 'green'], arrow: ['none'] };
      // (a back door's sign in the room it opens from: the back hall's leg, or the trade's room)
      const zi = d.kind === 'back' && rooms ? rooms.findIndex((q, i) => i > 0 && d.x > q.rect[0] && d.x < q.rect[2] && q.rect[3] >= r.D - 0.01) : -1;
      L.zone = d.kind === 'back' && rooms && rooms.length > 1 ? (zi > 0 ? zi : 1) : 0;
      if (!glassOver && H - 0.05 - top - 0.06 >= (region === 'jp' ? 0.21 : 0.33)) {
        const sg = L.roll('exitsign', region, Object.assign({ mount: ['wall'] }, fix)), fp = L.fp(sg);
        const z = top + 0.06;
        if (z + fp.mx[2] > H - 0.05) continue;
        if (d.wall === 'front') L.put(sg, d.x, fp.mx[1], Math.PI, z, { role: 'exit sign' });
        else L.put(sg, d.x, r.D - fp.mx[1], 0, z, { role: 'exit sign' });
      } else if (H - 0.3 >= 2.25) {
        const sg = L.roll('exitsign', region, Object.assign({ mount: ['ceiling'], lamps: ['none'] }, fix), { h: Math.min(0.45, H - 2.25) }), fp = L.fp(sg);
        L.put(sg, d.x, d.wall === 'front' ? 0.45 : r.D - 0.45, 0, H - fp.mx[2], { role: 'exit sign' });
      }
    }
    L.zone = z0;
  };

  // the door signs (FURNITURE_GUIDE.md 6.37): a plaque on the latch side of each door between rooms
  // (the hinge is a door's low end), centered 0.38 m past its gap on the face it is come to from: a
  // restroom's pictogram (women, men; a single-user room all-gender, Japan's the pair), the office's,
  // the no-entry sign on a staff door; the US's tactile ones with their braille 1.22 m up, the rest
  // centered 1.5 m up. Then the hall arrows: beside the way into the back hall on the front room's
  // side, pointing to it, and opposite that way on the hall's back wall, pointing to the restrooms.
  // Each only where the wall is bare: no door's gap, nothing standing before it.
  I.exitSigns = exitSigns;
  const doorSigns = (L, plan) => {
    const r = plan.room, jp = isJP(r), look = jp ? 'jp' : 'us', z0 = L.zone, R = F.rng(((r.seed | 0) * 7 + 5) >>> 0);
    const STAFF = ['kitchen', 'stock', 'cellar', 'pressing', 'backroom', 'closet', 'staff', 'utility'];
    const roomAt = (x, y) => plan.rooms.findIndex((q) => x > q.rect[0] && x < q.rect[2] && y > q.rect[1] && y < q.rect[3]);
    const gapsOn = (wi) => plan.doors.filter((d) => d.wall === 'inner' && d.wi === wi).map((d) => [d.x - d.w / 2 - 0.06, d.x + d.w / 2 + 0.06]);
    const put = (spec, x, w, z) => {
      const f = L.fp(spec), hw = (f.mx[0] - f.mn[0]) / 2, zi = roomAt(x, w.y0 - 0.05);
      if (zi < 0) return null;
      const Z = plan.rooms[zi].rect;
      if (x - hw < Z[0] + 0.05 || x + hw > Z[2] - 0.05 || x - hw < w.x0 || x + hw > w.x1) return null;
      if (plan.doors.some((d) => d.wall === 'inner' && plan.walls[d.wi] === w && Math.abs(d.x - x) < d.w / 2 + 0.06 + hw)) return null;
      // (no other wall meeting this one there: a private office's side wall)
      if (plan.walls.some((q) => q !== w && q.x0 < x + hw + 0.02 && q.x1 > x - hw - 0.02 && q.y0 < w.y0 - 0.005 && q.y1 > w.y0 - 0.03)) return null;
      // (nothing standing before it, no shelf over it)
      const before = [x - hw - 0.03, w.y0 - 0.35, x + hw + 0.03, w.y0];
      if (plan.pieces.some((q) => !q.flat && q.z1 > z - 0.1 && q.z0 < z + (f.mx[2] - f.mn[2]) + 0.1 && q.rect[0] < before[2] && q.rect[2] > before[0] && q.rect[1] < before[3] && q.rect[3] > before[1])) return null;
      L.zone = zi;
      const p = L.put(spec, x, w.y0 - f.mx[1], 0, z, { role: 'door sign' });
      L.zone = z0;
      return p;
    };
    const zOf = (spec) => { const f = L.fp(spec), h = f.mx[2] - f.mn[2]; return spec.braille === 'strip' ? 1.2 : 1.5 - h / 2; };
    for (const d of plan.doors) {
      if (d.wall !== 'inner' || d.fixed || d.look === 'bookcase') continue; // (a secret door has no sign)
      const w = plan.walls[d.wi];
      if (!w || w.x1 - w.x0 < w.y1 - w.y0) continue;
      const behind = plan.rooms[roomAt(d.x, w.y1 + 0.05)] || {};
      let fix;
      if (d.kind === 'restroom') fix = { kind: ['restroom'], pict: [behind.id === 'womens' ? 'women' : behind.id === 'mens' ? 'men' : jp ? 'pair' : 'allgender'] };
      else if (d.kind === 'office') fix = { kind: ['office'] };
      else if (STAFF.includes(d.kind)) fix = { kind: ['staff'] };
      else continue;
      const sp = L.roll('sign', look, Object.assign({ mount: ['flat'] }, fix, jp || fix.pict && fix.pict[0] === 'pair' ? { braille: ['none'] } : { braille: ['strip'], plate: ['square'] }));
      put(sp, d.hinge === 'end' ? d.x - d.w / 2 - 0.38 : d.x + d.w / 2 + 0.38, w, zOf(sp));
    }
    // the hall arrows
    const hall = plan.doors.find((d) => d.kind === 'hall'), wcs = plan.doors.filter((d) => d.kind === 'restroom' && d.wi === 1);
    if (hall && wcs.length) {
      const w0 = plan.walls[hall.wi], wc = wcs.reduce((a, b) => (Math.abs(b.x - hall.x) < Math.abs(a.x - hall.x) ? b : a));
      const pict = [jp || wcs.length > 1 ? 'pair' : 'allgender'];
      const ar = (dir) => L.roll('sign', look, { kind: ['arrow'], mount: ['flat'], dir: [dir], pict, braille: ['none'] }, { w: 0.4 + 0.1 * R() });
      // (in the front room, beside the way in, pointing to it)
      for (const sg of [1, -1]) {
        const sp = ar(sg > 0 ? 'left' : 'right'), hw = widthOf(L, sp) / 2;
        if (put(sp, hall.x + sg * (hall.w / 2 + 0.15 + hw), w0, 1.65 - L.fp(sp).mx[2] / 2)) break;
      }
      // (in the hall, on its back wall across from the way in, pointing to the nearest restroom)
      const w1 = plan.walls[wc.wi];
      if (w1 && Math.abs(wc.x - hall.x) > 0.6) { const sp = ar(wc.x > hall.x ? 'right' : 'left'); put(sp, hall.x, w1, 1.65 - L.fp(sp).mx[2] / 2); }
    }
  };

  // ---- the plan ------------------------------------------------------------------------------
  // Each trade's front: the door (leaves: 1, 2 or either; open: swing or slide, the sliders opening
  // by themselves) and the shopfront's sill; side: glazed side walls toward the front.
  const FRONTS = (I.FRONTS = {
    diner: { leaves: 2, open: 'swing', sill: 0.8, side: true },
    cafe: { leaves: 'either', open: 'swing', sill: 0.45, side: true },
    konbini: { leaves: 2, open: 'slide', sill: 0.3, side: false },
    bank: { leaves: 2, open: 'swing', sill: 0.9, side: false },
    bar: { leaves: 1, open: 'swing', sill: 0.9, side: false },
    izakaya: { leaves: 1, open: 'slide', sill: 0.9, side: false },
    restaurant: { leaves: 'either', open: 'swing', sill: 0.75, side: false },
    cleaners: { leaves: 1, open: 'swing', sill: 0.5, side: false },
    laundromat: { leaves: 'either', open: 'swing', sill: 0.5, side: false },
    shop: { leaves: 1, open: 'swing', sill: 0.5, side: false },
    countershop: { leaves: 1, open: 'slide', sill: 0.5, side: false },
    salon: { leaves: 1, open: 'swing', sill: 0.5, side: false },
    office: { leaves: 1, open: 'swing', sill: 0.8, side: false },
    gaming: { leaves: 2, open: 'slide', sill: 0.9, side: false },
    hall: { leaves: 2, open: 'swing', sill: 0.6, side: false },
    bigbox: { leaves: 2, open: 'slide', sill: 0.6, side: false },
    civic: { leaves: 2, open: 'swing', sill: 0.9, side: false },
    works: { leaves: 1, open: 'swing', sill: 0.9, side: false, solid: true },
    home: { leaves: 1, open: 'swing', sill: 0.9, side: false, solid: true },
  });
  // ---- filling the bare walls ---------------------------------------------------------------------
  // After the recipe and the back rooms: every run of front-room wall left bare (I.bareWalls) gets
  // the trade's own pieces stood against it (fill.floor, tried in turn along the run: a game, a rack
  // of goods, a plant, lobby seating), each kept only when it overlaps nothing, keeps an aisle
  // (0.8 m) clear before it, stays off the glass and out of a door's swing, and leaves every seat,
  // counter and aisle (plan.targets) still reachable from the front door; then what is still bare
  // gets the trade's wall decor (fill.decor) hung on it. A real room uses its walls.
  // fill.floor: [{ make: (len) => spec or null (a piece up to len long), role, seat, repeat, max,
  // step (a rack: tried again this much shorter), near (a loose filler's spot: I.nearSpot) }]
  // A shop's loose fillers (a plant, the bins, a gumball machine, a fan) stand only where shops put
  // them: by the front door (within 3 m of it) or the register (within 1.6 m of the counter); a
  // corner past both takes a rack, never a lone bin (INTERIORS_GUIDE.md 4, "Filling the sales floor")
  const SHOP_NEAR = { konbini: 'door|counter', cleaners: 'door|counter', laundromat: 'door|counter', shop: 'door|counter', countershop: 'door|counter', salon: 'door|counter', office: 'door|counter', gaming: 'door|counter', hall: 'door|counter', civic: 'door|counter', home: 'door' };
  I.SHOP_FILLERS = /^(plant|trash station|trashcan|gumball|kerosene|floorfan|watercooler|bench|tanuki|umbrella stand)$/;
  I.nearSpot = (plan, p, near) => {
    const c = [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2], d0 = (plan.doors || [])[0];
    const rd = (r) => Math.hypot(Math.max(r[0] - c[0], 0, c[0] - r[2]), Math.max(r[1] - c[1], 0, c[1] - r[3]));
    // (the counter: the register's, or in a laundromat the change counter, else the change machine)
    const counters = plan.pieces.filter((q) => !q.zone && !q.on && (q.role === 'counter' || q.role === 'change machine' || q.role === 'detergent'));
    // (back: in the room's back half, a salon's color bar and dryers)
    return near.split('|').some((k) => k === 'back' ? c[1] >= ((plan.rooms && plan.rooms[0] ? plan.rooms[0].rect[3] : plan.room.D) * 0.5) : (k === 'door' ? !!d0 && Math.hypot(c[0] - (d0.at ? d0.at[0] : d0.x), c[1] - (d0.at ? d0.at[1] : 0)) <= 3.0 : counters.some((q) => rd(q.rect) <= 1.6)));
  };
  const fillRoom = (L, plan, fill) => {
    if (!fill) return;
    const { W, H } = plan.room, Z = plan.rooms[0].rect, Df = Z[3];
    L.zone = 0;
    // the turn that puts a piece's back to a wall, and the room point s along it, t out from it
    const WAY = {
      front: { a: Math.PI, at: (s, t) => [s, Z[1] + t] },
      back: { a: 0, at: (s, t) => [s, Df - t] },
      left: { a: Math.PI / 2, at: (s, t) => [Z[0] + t, s] },
      right: { a: -Math.PI / 2, at: (s, t) => [Z[2] - t, s] },
    };
    const zOver = (a, b) => !(a.z1 <= b.z0 + 0.005 || b.z1 <= a.z0 + 0.005);
    const hit = (r, q) => Math.min(r[2], q[2]) - Math.max(r[0], q[0]) > 0.01 && Math.min(r[3], q[3]) - Math.max(r[1], q[1]) > 0.01;
    // is the newest piece p clear of everything (and its aisle), and is the room still walkable?
    // (hung: a picture over everyone's heads needs no aisle, no door's clearance, no walkway)
    const ok = (p, wall, aisle, hung, staffOk) => {
      const [x0, y0, x1, y1] = p.rect;
      if (x0 < Z[0] - 0.005 || y0 < Z[1] - 0.005 || x1 > Z[2] + 0.005 || y1 > Z[3] + 0.005 || p.z1 > H - 0.02) return false;
      for (const q of L.pieces) if (q !== p && !q.on && !q.flat && zOver(p, q) && hit(p.rect, q.rect)) return false;
      for (const w of plan.walls || []) if (hit(p.rect, [w.x0, w.y0, w.x1, w.y1])) return false;
      // (nothing tall before the glass, not even round a corner)
      for (const g of plan.windows || []) {
        if (p.z1 <= g.sill + 0.05 || p.z0 >= g.head) continue;
        const near = { front: y0 < 0.3, back: y1 > Df - 0.3, left: x0 < 0.3, right: x1 > W - 0.3 }[g.wall];
        const a = g.wall === 'front' || g.wall === 'back' ? x0 : y0, b = g.wall === 'front' || g.wall === 'back' ? x1 : y1;
        if (near && Math.min(b, g.b) - Math.max(a, g.a) > 0.02) return false;
      }
      if (hung) return true;
      if (!staffOk) for (const q of fill.staff || []) if (hit(p.rect, q)) return false;
      // (clear of every door's way through and an inner door's swing: a square its width deep)
      for (const d of plan.doors) {
        const at = d.at || doorMid(plan, d);
        const r = alongY(plan, d) ? [at[0] - d.w - 0.4, at[1] - d.w / 2 - 0.4, at[0] + d.w + 0.4, at[1] + d.w / 2 + 0.4] : [at[0] - d.w / 2 - 0.4, at[1] - d.w - 0.4, at[0] + d.w / 2 + 0.4, at[1] + d.w + 0.4];
        if (p.z0 < 2.2 && hit(p.rect, r)) return false;
      }
      if (aisle > 0 && p.z0 < 1.5) {
        const A = { front: [x0, y1, x1, y1 + aisle], back: [x0, y0 - aisle, x1, y0], left: [x1, y0, x1 + aisle, y1], right: [x0 - aisle, y0, x0, y1] }[wall];
        for (const q of L.pieces) if (q !== p && !q.on && !q.flat && q.z0 < 1.5 && hit(A, q.rect)) return false;
      }
      if (p.z0 >= 1.5) return true;
      const g = I.grid(plan), reach = I.flood(g, plan.doors[0]);
      if (!(plan.targets || []).every((t) => reach(t.p[0], t.p[1], t.r || 0.2))) return false;
      const c = [(x0 + x1) / 2, (y0 + y1) / 2], fp = { front: [c[0], y1 + 0.45], back: [c[0], y0 - 0.45], left: [x1 + 0.45, c[1]], right: [x0 - 0.45, c[1]] }[wall];
      return reach(fp[0], fp[1], 0.35);
    };
    // (pre: a cheap test of where it landed, before the walkways are flooded)
    const tryPut = (spec, wall, s, gap, role, aisle, z = 0, staffOk = false, pre = null) => {
      const f = L.fp(spec), wd = f.mx[0] - f.mn[0], w = WAY[wall];
      const [x, y] = w.at(s + wd / 2, gap + f.mx[1]);
      const p = L.put(spec, x, y, w.a, z, { role, group: null });
      if ((!pre || pre(p)) && ok(p, wall, aisle, z > 0, staffOk)) return p;
      L.pieces.pop();
      return null;
    };
    // the room's look (the lighting pass set it): its plants for the fill's, its floor pieces after
    // the trade's, its mat and umbrella stand at the front door (js/furnish-plants.js,
    // js/furnish-floorkit.js, ROOM_DETAILS_PLAN.md)
    const look = plan.look || I.lookOfRoom(plan.room), jp = JP_LOOKS.includes(look), recipe = plan.room.recipe;
    const rr = F.rng(((plan.room.seed | 0) * 31 + 17) >>> 0);
    const lookKinds = (fid) => ((F.families[fid].styles || {})[look] || {}).kind || [];
    // (a shop's loose fillers, the plant, the bins, the gumball machine: by the door or the register)
    const shop = SHOP_NEAR[recipe] || null;
    const nearSpot = (p, near) => I.nearSpot(plan, p, near);
    // (three plants tried in turn, each kept till it finds its place: a new one built at every step
    // along a wall took most of the time a room took)
    const pots = [];
    let potN = 0;
    const plantOf = () => {
      const i = potN++ % 3;
      if (pots[i] && !L.pieces.some((q) => q.spec === pots[i])) L.n++;
      else pots[i] = L.roll('plant', look, { mount: ['floor'] });
      return pots[i];
    };
    fill.floor = (fill.floor || []).map((c) => (c.role === 'plant' ? Object.assign({}, c, { make: plantOf }, shop && !c.near ? { near: shop } : {}) : c));
    const EXTRA = { coatrack: ['bar', 'cafe', 'diner', 'bank', 'restaurant'], woodstove: ['bar', 'cafe', 'diner', 'restaurant'], kerosene: ['bar', 'cafe', 'diner', 'cleaners', 'laundromat', 'konbini', 'izakaya', 'restaurant'], barrel: ['bar', 'cafe'], crates: ['bar', 'cafe', 'izakaya'], icechest: ['bar', 'diner'], gumball: ['diner', 'laundromat', 'konbini'], watercooler: ['bank', 'laundromat', 'cleaners'], floorfan: ['bar', 'izakaya', 'cafe', 'diner', 'cleaners', 'laundromat'], tanuki: ['bar', 'diner', 'cafe', 'izakaya', 'restaurant'], easel: ['cafe', 'bar', 'bank', 'restaurant'], highchair: ['diner', 'cafe', 'restaurant'], trashcan: ['cafe', 'diner', 'laundromat', 'konbini'] };
    const extra = lookKinds('floorkit').filter((k) => EXTRA[k] && EXTRA[k].includes(recipe));
    for (let i = extra.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [extra[i], extra[j]] = [extra[j], extra[i]]; }
    for (const k of extra.slice(0, 3)) fill.floor.push(Object.assign({ make: one(L, 'floorkit', look, { kind: [k] }), role: k, max: 1, aisle: 0.8 }, shop ? { near: shop } : {}));
    const door = plan.doors[0];
    if (door && door.wall === 'front') {
      // (a mat just inside, as wide as the door)
      // (a walk-off mat: 0.9 x 1.5 m to 1.2 x 1.8 m in a shop, wider than its door; smaller in Japan's)
      const mat = L.roll('floorkit', look, { kind: ['mat'], mat: ['entry'] }, { w: Math.min(2.4, Math.max(1.2, door.w + 0.5)), d: jp ? 0.9 : Math.min(1.5, Math.max(0.9, (Z[3] - Z[1]) * 0.12)) }), mf = L.fp(mat);
      // (square with the door, slid clear of the side wall a door in a corner is against)
      L.put(mat, Math.max(Z[0] + 0.02 - mf.mn[0], Math.min(Z[2] - 0.02 - mf.mx[0], door.x)), Z[1] + 0.05 - mf.mn[1], 0, 0, { role: 'entry mat' });
      // (an umbrella stand beside it, a Japanese shop's locking rack; an Okinawan shop's shisa pair)
      const sides = door.x > (Z[0] + Z[2]) / 2 ? [-1, 1] : [1, -1];
      if (look === 'okinawa') {
        for (const sg of [-1, 1]) { const sh = L.roll('floorkit', look, { kind: ['shisa'], side: [sg < 0 ? 'left' : 'right'] }), wd = widthOf(L, sh); tryPut(sh, 'front', sg < 0 ? door.x - door.w / 2 - 0.42 - wd : door.x + door.w / 2 + 0.42, 0.05, 'shisa', 0.6); }
      } else if (lookKinds('floorkit').includes('umbrella')) {
        const um = L.roll('floorkit', look, { kind: ['umbrella'], rack: [jp ? 'lock' : 'stand'] }), wd = widthOf(L, um);
        for (const sg of sides) if (tryPut(um, 'front', sg < 0 ? door.x - door.w / 2 - 0.42 - wd : door.x + door.w / 2 + 0.42, 0.05, 'umbrella stand', 0.6)) break;
      }
    }
    const used = new Map();
    // the floor pieces along each bare run, longest first (the runs read again after each run)
    for (let pass = 0; pass < 30; pass++) {
      // (a shop's fill reads a wall as bare when nothing stands right against it, fill.reach, and
      // fills runs down to fill.minRun: its racks come in bays that narrow to a gap)
      const runs = I.bareWalls(plan, fill.reach || 0.9).filter((r) => r.len >= (fill.minRun || 0.6) && !r.done);
      const run = runs.find((r) => !fill.tried || !fill.tried.has(r.wall + r.a));
      if (!run) break;
      (fill.tried || (fill.tried = new Set())).add(run.wall + run.a);
      let s = run.a + 0.05, end = run.b - 0.05;
      // (fill.skipStaff: a run that starts or ends on the staff's floor, behind a counter, filled only
      // past it: none of the trade's fill goes there)
      if (fill.skipStaff) for (const q of fill.staff || []) {
        const [qa, qb, gap] = { front: [q[0], q[2], q[1] - Z[1]], back: [q[0], q[2], Df - q[3]], left: [q[1], q[3], q[0] - Z[0]], right: [q[1], q[3], Z[2] - q[2]] }[run.wall];
        if (gap > 0.3) continue;
        if (s >= qa - 0.05 && s < qb) s = qb + 0.05;
        if (end > qa && end <= qb + 0.05) end = qa - 0.05;
      }
      const minLeft = fill.minLeft || 0.4;
      // (fill.slide, a shop's: where nothing goes in at the run's start, a corner by the glass or a
      // door's way, the run tried again 0.15 m on, to its end: a blocked start leaves no wall bare)
      for (let k = 0, guard = 0; guard < (fill.slide ? 400 : 40) && end - s > minLeft; guard++) {
        if (k >= (fill.floor || []).length) { if (fill.slide && end - s - 0.15 > minLeft) { s += 0.15; k = 0; continue; } break; }
        const c = fill.floor[k];
        if (c.max && (used.get(c) || 0) >= c.max) { k++; continue; }
        // (a piece that comes in lengths, a drink ledge, shortened when it won't go in: a door's swing)
        // (a rack, c.step: shortened a bay's few centimetres at a time, so a corner it won't quite fill
        // still takes a rack, not a lone bin)
        let spec = null, p = null, wd = 0;
        for (let t = 0, avail = end - s; t < (c.shrink ? 4 : c.step ? 24 : 1) && !p && avail > minLeft; t++, avail -= c.step || 0.6) {
          spec = c.make(avail, run.wall);
          if (!spec) break;
          wd = L.fp(spec).mx[0] - L.fp(spec).mn[0];
          // (c.near: a loose filler, a plant or a bin, only where a shop puts one: by the front door
          // or the register, never wedged in a dead corner; c.staffOnly: the staff's own, a cleaner's
          // order racks, only on their floor)
          const pre = c.near || c.staffOnly ? (q) => (!c.near || nearSpot(q, c.near)) && (!c.staffOnly || (fill.staff || []).some((r) => hit(q.rect, r))) : null;
          if (wd <= end - s + 0.001) p = tryPut(spec, run.wall, s, c.gap != null ? c.gap : 0.03, c.role, c.aisle != null ? c.aisle : 0.8, 0, !!c.staffOk, pre);
        }
        if (spec) {
          if (p) {
            used.set(c, (used.get(c) || 0) + 1);
            if (c.seat) plan.targets.push(...seatTargets(p, 'a chair'));
            // (a drink ledge's standing places before it, one every 0.6 m)
            if (c.stand) { const f = L.fp(spec), n = Math.floor((wd - 0.1) / 0.6); for (let j = 0; j < n; j++) plan.targets.push({ what: 'a standing place', p: toRoom([f.mn[0] + 0.05 + (wd - 0.1) * (j + 0.5) / n, f.mn[1] - 0.3], p.x, p.y, p.a), r: 0.3 }); }
            // (what hangs over it: a tachinomi's paper menu tags on the wall above its ledge)
            if (c.over) { const o = c.over(wd), of = L.fp(o), ow = of.mx[0] - of.mn[0], oz = H - 0.12 - of.mx[2]; if (ow <= wd && oz >= 1.6) tryPut(o, run.wall, s + (wd - ow) / 2, 0.01, c.overRole || 'wall decor', 0, oz); }
            s += wd + 0.05;
            if (c.repeat) continue;
          }
        }
        k++;
      }
    }
    // the decor on what is still bare: one piece a metre and a half, centred in the run, hung at eye
    // height (or under the ceiling's 20 cm)
    const WALLS = ['front', 'back', 'left', 'right'];
    // things on the tables and counters, by the look: a bud vase or a table card on a dining table, a
    // tip jar or a lucky cat and a cash tray by the register, a bell on the cleaner's counter, a
    // potted plant on the bank's check desk
    const onTop = (t, spec, at, role) => {
      const top = t.surfaces && t.surfaces[0];
      if (!top || !spec) return null;
      const f = L.fp(spec), [a0, b0, a1, b1] = top.rect, r = Math.max(f.mx[0] - f.mn[0], f.mx[1] - f.mn[1]) / 2 + 0.03;
      if (a1 - a0 < 2 * r + 0.05 || b1 - b0 < 2 * r + 0.05) return null;
      const xy = at === 'end' ? (a1 - a0 > b1 - b0 ? [a1 - r - 0.04, (b0 + b1) / 2] : [(a0 + a1) / 2, b1 - r - 0.04]) : [(a0 + a1) / 2 - 0.08, (b0 + b1) / 2 - 0.08];
      const p = L.put(spec, xy[0], xy[1], t.a, top.z, { role, on: t, group: t.group || null });
      if (L.pieces.some((q) => q !== p && (q.on === t || (q.on && q.on.on === t)) && zOver(p, q) && hit(p.rect, q.rect)) || L.pieces.some((q) => q !== p && q !== t && !q.on && !q.flat && q.z0 < p.z1 && q.z1 > p.z0 && hit(p.rect, q.rect))) { L.pieces.pop(); return null; }
      return p;
    };
    const fk = lookKinds('floorkit');
    // (one table piece a place, a bud vase or a tent card on every table, the same one: rolled once)
    let tt0;
    const tablePiece = () => {
      if (tt0 === undefined) { const k = fk.includes('vase') && rr() < 0.6 ? 'vase' : fk.includes('tentcard') ? 'tentcard' : null; tt0 = k ? [k, L.roll('floorkit', look, k === 'vase' ? { kind: ['vase'], vase: ['bud'] } : { kind: [k] })] : null; }
      return tt0;
    };
    for (const t of L.pieces.slice()) {
      if (t.zone || t.on) continue;
      if (t.role === 'table' && (recipe === 'cafe' || recipe === 'diner' || recipe === 'restaurant') && !L.pieces.some((q) => q.on === t)) {
        const tp = tablePiece();
        if (tp) onTop(t, tp[1], 'mid', tp[0]);
      } else if (t.role === 'counter' && recipe === 'cafe' && fk.includes('tipjar')) onTop(t, L.roll('floorkit', look, { kind: ['tipjar'] }), 'end', 'tip jar');
      else if (t.role === 'counter' && recipe === 'konbini') {
        if (fk.includes('cashtray')) onTop(t, L.roll('floorkit', look, { kind: ['cashtray'] }), 'mid', 'cash tray');
        if (fk.includes('luckycat')) onTop(t, L.roll('floorkit', look, { kind: ['luckycat'] }), 'end', 'lucky cat');
      } else if (t.role === 'counter' && recipe === 'cleaners') onTop(t, L.roll('floorkit', look, { kind: ['bell'] }), 'end', 'bell');
      else if (t.role === 'check desk') onTop(t, L.roll('plant', look, { mount: ['table'] }), 'end', 'desk plant');
    }
    // a noren over the doorway to the back, in Japan's looks: hung on the wall over the door, its
    // hem 1.6 m up or more
    if (jp) for (const d of plan.doors) {
      const toBack = (d.wall === 'back' && Df >= plan.room.D - 0.05) || (d.wall === 'inner' && !sideways(plan, d) && Math.abs(plan.walls[d.wi].y0 - Df) < 0.3 && (d.swing || 1) > 0);
      if (!toBack || d.fixed) continue;
      const top = (d.top || 2.1) + 0.06, h = Math.min(0.6, top - 1.6);
      if (h < 0.45 || top > H - 0.05) continue;
      const nr = L.roll('wallkit', look, { kind: ['noren'] }, { w: d.w + 0.1, h }), f = L.fp(nr);
      const yw = d.wall === 'back' ? Df : plan.walls[d.wi].y0;
      const p = L.put(nr, d.x, yw - f.mx[1], 0, top - f.mx[2], { role: 'noren' });
      if (L.pieces.some((q) => q !== p && !q.on && !q.flat && zOver(p, q) && hit(p.rect, q.rect))) L.pieces.pop();
    }
    // the sconces (the lighting pass's, fill.sconce), one every few metres of bare wall, their
    // bottoms at 1.75 m
    // (a bar's last, only on the runs the decor left bare: its hanging general light and the pendants
    // over its bar are the room's light, a sconce no more than a wall's)
    const sconces = (min) => {
      for (const run of I.bareWalls(plan).filter((r) => r.len >= min && WALLS.includes(r.wall))) {
        const n = Math.max(1, Math.floor(run.len / fill.sconce.every));
        for (let i = 0; i < n; i++) {
          const spec = fill.sconce.make(), f = L.fp(spec), wd = f.mx[0] - f.mn[0];
          if (H - 0.1 - (f.mx[2] - f.mn[2]) < 1.75) continue;
          tryPut(spec, run.wall, run.a + (run.len * (i + 0.5)) / n - wd / 2, 0, 'sconce', 0, 1.75 - f.mn[2]);
        }
      }
    };
    if (fill.sconce && !fill.sconce.last) sconces(1.0);
    // the trade's own pictures (fill.art, [{ spec, role }], before the rest of the decor): each in the
    // middle of the longest stretch of wall free at its height, over the desks and cabinets as well as
    // on bare wall; the front of a room set into this one counts as a wall, and first
    for (const { spec, role } of fill.art || []) {
      const f = L.fp(spec), wd = f.mx[0] - f.mn[0], h = f.mx[2] - f.mn[2], z0 = Math.min(H - 0.25 - h, Math.max(1.0, 1.65 - h / 2)), z = z0 - f.mn[2];
      if (z0 < 0.95) continue;
      const faces = [
        ...['back', 'left', 'right'].map((k) => ({ k: 1, lo: k === 'back' ? Z[0] : Z[1], hi: k === 'back' ? Z[2] : Z[3], a: WAY[k].a, at: (s) => WAY[k].at(s, f.mx[1]), wall: k })),
        ...(plan.walls || []).map((w, wi) => ({ w, wi })).filter(({ w }) => w.x1 - w.x0 > w.y1 - w.y0 && w.y1 < Df - 0.3).map(({ w, wi }) => ({ k: 5, lo: w.x0, hi: w.x1, a: 0, at: (s) => [s, w.y0 - f.mx[1]], wi })),
      ];
      let best = null;
      for (const c of faces) {
        const shut = plan.doors.filter((d) => (c.wall ? d.wall === c.wall || (c.wall === 'back' && d.wall === 'inner' && !sideways(plan, d) && Math.abs(plan.walls[d.wi].y0 - Df) < 0.3) : d.wall === 'inner' && d.wi === c.wi)).map((d) => [d.x - d.w / 2 - 0.45, d.x + d.w / 2 + 0.45]);
        const free = (s) => {
          if (shut.some(([a, b]) => s + wd / 2 > a && s - wd / 2 < b)) return false;
          const p = L.put(spec, ...c.at(s), c.a, z, { role, group: null }), y = ok(p, c.wall || 'back', 0, true, false);
          L.pieces.pop();
          return y;
        };
        for (let s = c.lo + wd / 2 + 0.1, from = null; ; s += 0.1) {
          const y = s <= c.hi - wd / 2 - 0.1 + 1e-6 && free(s);
          if (y && from === null) from = s;
          if (!y && from !== null) { const len = (s - 0.1 - from + wd) * c.k; if (!best || len > best.len) best = { len, c, s: from + (s - 0.1 - from) / 2 }; from = null; }
          if (s > c.hi) break;
        }
      }
      if (best) L.put(spec, ...best.c.at(best.s), best.c.a, z, { role, group: null });
    }
    // what hangs inside the front window, facing the street (fill.window(w, h): a piece up to that
    // wide and tall, or null), over whatever stands under it
    if (fill.window) for (const g of (plan.windows || []).filter((w) => w.wall === 'front')) {
      const len = g.b - g.a - 0.16, top = Math.min(g.head - 0.06, H - 0.3, 2.3), n = Math.ceil(len / 2.6);
      if (len < 0.44) continue;
      for (let i = 0; i < n; i++) {
        const spec = fill.window(len / n, top - Math.max(0.95, g.sill + 0.05));
        if (!spec) continue;
        const f = L.fp(spec), p = L.put(spec, g.a + 0.08 + (len * (i + 0.5)) / n, 0.04 - f.mn[1], 0, top - f.mx[2], { role: 'listings', group: null, atWindow: true });
        if (L.pieces.some((q) => q !== p && !q.on && !q.flat && zOver(p, q) && hit(p.rect, q.rect))) L.pieces.pop();
      }
    }
    if (!fill.decor) { if (fill.sconce && fill.sconce.last) sconces(1.8); return; }
    // (a hall hangs pictures and its region's own pieces, never a row of mirrors or an office's calendar, pinboard or coat hooks)
    // (only: nothing but its own on the walls, a gallery's paintings)
    const wk = fill.decor.only ? [] : lookKinds('wallkit').filter((k) => k !== 'noren' && !(recipe === 'hall' && ['mirror', 'calendar', 'board', 'hooks', 'pennants', 'plates', 'shelf', 'ac'].includes(k)));
    let nDecor = 0;
    for (const run of I.bareWalls(plan).filter((r) => r.len >= 0.9 && WALLS.includes(r.wall))) {
      const n = Math.max(1, Math.floor(run.len / 1.6));
      for (let i = 0; i < n; i++) {
        // (every other piece from the look's wall kit: a mirror, a shelf, snowshoes, a ristra, a kamidana)
        // (i and nDecor step together, so a run's slots are all kit or all decor; a recipe's decor with
        // alt set alternates them within the run, a run of high air conditioners and narrow kit pieces
        // no longer leaving a wall bare)
        const kit = wk.length && (fill.decor.alt ? nDecor++ % 2 === 1 : (i + nDecor++) % 2 === 1);
        const own = !kit && fill.decor.make ? fill.decor.make(i + nDecor) : null;
        let spec = own || (kit ? L.roll('wallkit', look, { kind: wk }) : L.roll('walldecor', fill.decor.style || null, fill.decor.fix || { kind: ['frame', 'clock'] }));
        // (one clock a room: another one rolled is something else of the trade's, or nothing)
        if (spec.kind === 'clock' && L.pieces.some((q) => q.family === 'walldecor' && q.spec.kind === 'clock')) {
          const fx = fill.decor.fix || {}, rest = (fx.kind || ['frame', 'clock']).filter((k) => k !== 'clock');
          if (!rest.length) continue;
          const n0 = L.n; L.n += 5000 + n0; spec = L.roll('walldecor', fill.decor.style || null, Object.assign({}, fx, { kind: rest })); L.n = n0;
        }
        const f = L.fp(spec), wd = f.mx[0] - f.mn[0];
        if (wd > run.len / n - 0.2) continue;
        // (its middle at 1.7 m; anything deeper than a frame, a mounted head or a TV, kept over the
        // walkers' heads: its underside at 1.55 m or more; under the ceiling's 20 cm; a kamidana and an
        // air conditioner up under the ceiling)
        const h = f.mx[2] - f.mn[2], deep = f.mx[1] - f.mn[1] > 0.1, high = kit && (spec.kind === 'kamidana' || spec.kind === 'ac');
        const z0 = high ? H - 0.15 - h : Math.min(H - 0.2 - h, Math.max(deep ? 1.55 : 1.2, 1.7 - h / 2));
        if (z0 < (deep ? 1.55 : 1.0)) continue;
        const z = z0 - f.mn[2];
        tryPut(spec, run.wall, run.a + (run.len * (i + 0.5)) / n - wd / 2, 0, 'wall decor', 0, z);
      }
    }
    // (alt decor: a run still bare for 2.2 m or more, its slots' kit pieces hung high or refused, a
    // frame in its middle; twice, for the longest)
    // (any other room's: over 2.4 m)
    for (let pass = 0, n0 = L.n; pass < 2; pass++, fill.decor.alt || (L.n = n0)) for (const run of I.bareWalls(plan).filter((r) => r.len >= (fill.decor.alt ? 2.2 : 2.4) && WALLS.includes(r.wall))) {
      const spec = L.roll('walldecor', fill.decor.style || null, { kind: ['frame'] }, { w: Math.min(1.2, run.len - 0.8) }), f = L.fp(spec), wd = f.mx[0] - f.mn[0], h = f.mx[2] - f.mn[2];
      const z0 = Math.min(H - 0.2 - h, Math.max(1.2, 1.7 - h / 2));
      if (z0 >= 1.0) tryPut(spec, run.wall, run.a + run.len / 2 - wd / 2, 0, 'wall decor', 0, z0 - f.mn[2]);
    }
    if (fill.sconce && fill.sconce.last) sconces(1.8);
  };

  // ---- the lighting ---------------------------------------------------------------------------------
  // Every room is lit by its fixtures (family `light`, js/furnish-lights.js): the trade's general
  // light over the front room in the look of its regional pack (I.lookOf), a light in every back
  // room, sconces on the bare walls of a bar or a dining room, a banker's lamp on a banker's desk, a
  // candle on a bar table. The shell (I.shell) hangs a point light at each fixture's lights.
  // (the looks of the regional packs: js/interior-kinds.js)
  const LOOK_PACKS = K.LOOK_PACKS, JP_LOOKS = K.JP_LOOKS;
  I.LOOKS = K.LOOKS;
  I.lookOf = K.lookOf;
  I.lookOfRoom = K.lookOfRoom;
  // the general light: { kind, forms (the look's choice of them), step (m between them) }
  // ---- filling the open floor ------------------------------------------------------------------
  // After the walls (fillRoom): a front room's floor left open in a patch a real place would use
  // (REGION_PACK_GUIDE.md 5a, INTERIORS_GUIDE.md 1.7c) gets another of the room's own islands: a
  // table with its chairs, a gondola and its end caps, a rack, a check desk, a lobby's seating, the
  // recipe's own pieces copied as they stand (the room's look kept). The largest clear square
  // (OPEN_A clear round the island, counters' customer floor, doors' ways and the staff's floor
  // kept) takes one in its middle, kept only when every seat, counter and aisle is still reached
  // from the front door; again until no island fits. Rolled once: no draws of its own.
  const OPEN_A = 0.9;
  const ISLAND = /^(table|chair|stool|caddy|communal table|high table|gondola|end cap|round rack|four-way rack|display table|stepped display|bread display|filler shelf|check desk|washer island|folding table|coffee table|sofa|club chair|armchair|bench|desk|desk chair|guest chair|rack|stock rack|machine|game|game machine|slot|pachinko|end panel)$/;
  // (never copied alone: a chair is a table's, a desk's)
  const SEAT_ONLY = /^(chair|stool|caddy|desk chair|guest chair|club chair|armchair|bench)$/;
  // (pieces whose customer floor stays open: 1.6 m round them)
  const SERVES = /counter|teller|bar$|back line|front desk|host|register|pharmacy|lectern|altar|stanchion|atm|coin|kiosk|service|order|pickup|cash|prize/;
  const fillOpen = (L, plan, zi = 0) => {
    const Z = plan.rooms && plan.rooms[zi] && plan.rooms[zi].rect;
    if (!Z || plan.room.recipe === 'home') return;
    const G = 0.1, { W, D } = plan.room, nx = Math.ceil(W / G), ny = Math.ceil(D / G);
    const hit = (r, q, m = 0) => Math.min(r[2], q[2]) - Math.max(r[0], q[0]) > 0.01 - m && Math.min(r[3], q[3]) - Math.max(r[1], q[1]) > 0.01 - m;
    const low = (q) => !q.on && !q.flat && q.z0 < 1.6;
    // the room's islands: its floor pieces clustered (a group, or touching), standing off its walls
    const mine = L.pieces.filter((q) => q.zone === zi && low(q) && !q.inWall && !q.through);
    const seen = new Set(), islands = [];
    for (const q of mine) {
      if (seen.has(q)) continue;
      const cl = [q]; seen.add(q);
      for (let k = 0; k < cl.length; k++) for (const o of mine) if (!seen.has(o) && ((cl[k].group && o.group === cl[k].group) || hit(cl[k].rect, o.rect, 0.3))) { seen.add(o); cl.push(o); }
      const R0 = [Math.min(...cl.map((o) => o.rect[0])), Math.min(...cl.map((o) => o.rect[1])), Math.max(...cl.map((o) => o.rect[2])), Math.max(...cl.map((o) => o.rect[3]))];
      if (R0[0] < Z[0] + 0.4 || R0[1] < Z[1] + 0.4 || R0[2] > Z[2] - 0.4 || R0[3] > Z[3] - 0.4) continue;
      if (!cl.every((o) => ISLAND.test(o.role || '')) || cl.every((o) => SEAT_ONLY.test(o.role || ''))) continue;
      const dress = L.pieces.filter((o) => o.on && cl.includes(o.on));
      // (its seats' and its fronts' targets, copied with it)
      const tg = (plan.targets || []).filter((t) => t.p[0] > R0[0] - 0.3 && t.p[0] < R0[2] + 0.3 && t.p[1] > R0[1] - 0.3 && t.p[1] < R0[3] + 0.3);
      islands.push({ cl, dress, tg, R0, w: R0[2] - R0[0], d: R0[3] - R0[1] });
    }
    // (the commonest island first: the room's own pattern, a table set, a gondola)
    const sig = (is) => is.key || is.cl.map((o) => o.role).sort().join('+');
    const count = {};
    for (const is of islands) count[sig(is)] = (count[sig(is)] || 0) + 1;
    const kinds = [...new Map(islands.sort((a, b) => count[sig(b)] - count[sig(a)] || a.w * a.d - b.w * b.d).map((is) => [sig(is), is])).values()];
    // (an island made of pieces at (x, y, a), its targets with it; key: whose count it is held to)
    const made = (cl, tg, key) => {
      for (const o of cl) { const f = footprint(o.spec); o.rect = rectOf(f.mn, f.mx, o.x, o.y, o.a); }
      const R0 = [Math.min(...cl.map((o) => o.rect[0])), Math.min(...cl.map((o) => o.rect[1])), Math.max(...cl.map((o) => o.rect[2])), Math.max(...cl.map((o) => o.rect[3]))];
      return { cl, dress: [], tg, R0, w: R0[2] - R0[0], d: R0[3] - R0[1], key };
    };
    // a run of gondolas shortened a bay at a time (the same shelving, its end caps brought in), for
    // open floor too short for the room's own run
    for (const is of [...kinds]) {
      const gs = is.cl.filter((o) => o.role === 'gondola'), es = is.cl.filter((o) => o.role === 'end cap');
      if (!gs.length || gs.length + es.length !== is.cl.length || gs.some((g) => Math.abs(g.a - gs[0].a) > 1e-3)) continue;
      const g0 = gs[0], ax = [Math.cos(g0.a), Math.sin(g0.a)], c = [(is.R0[0] + is.R0[2]) / 2, (is.R0[1] + is.R0[3]) / 2];
      const len = (sp) => { const f = footprint(sp); return f.mx[0] - f.mn[0]; }, GL = gs.reduce((t, g) => t + len(g.spec), 0);
      const B = gs.reduce((t, g) => t + Math.floor(g.spec.bays || 1), 0);
      for (let b = Math.min(B - 1, 6); b >= 2; b--) {
        const sp = Object.assign({}, g0.spec, { bays: b + 0.5 }), lg = len(sp), cl = [{ spec: sp, x: c[0], y: c[1], a: g0.a, z: 0, role: 'gondola' }];
        for (const e of es) {
          const u = e.x - c[0], v = e.y - c[1], de = u * ax[0] + v * ax[1], nd = de - Math.sign(de) * (GL - lg) / 2;
          cl.push({ spec: e.spec, x: c[0] + u - ax[0] * (de - nd), y: c[1] + v - ax[1] * (de - nd), a: e.a, z: e.z, role: 'end cap' });
        }
        kinds.push(made(cl, is.tg, sig(is)));
      }
    }
    // (a trade with no island of its own on the floor: a salon's product table)
    if (!zi && plan.room.recipe === 'salon' && kinds.every((k) => k.key !== 'retail')) {
      // (its shampoos, a barber's tonics; a smaller one where the front desk comes close)
      const goods = [plan.room.venue === 'barber' ? 'grooming' : 'beauty'], look = [['tier'], ['round'], ['farm']][(plan.room.seed >>> 0) % 3];
      for (const [w, d, lk] of [[1.2, 0.7, look], [0.9, 0.5, ['farm']]]) kinds.push(made([{ spec: L.roll('shoptable', null, { look: lk, goods }, { w, d }), x: 0, y: 0, a: 0, z: 0, role: 'display table' }], [], 'retail'));
      count.retail = 1;
    }
    // (a storefront office's open floor: a round table and its clients' chairs, four or two)
    if (!zi && plan.room.recipe === 'office' && /^(realtor|tax)$/.test(plan.room.venue || '') && !L.pieces.some((q) => q.role === 'meeting table')) {
      const c0 = L.pieces.find((q) => q.role === 'client chair'), n0 = L.n; L.n += 7300;
      const tb = c0 && L.roll('table', 'dining', { shape: ['round'], height: ['dining'] }, { W: 1, D: 1 }); L.n = n0;
      if (c0) for (const four of [true, false]) {
        const r = 0.5 + depthOf(L, c0.spec) / 2 + 0.02, cl = [{ spec: tb, x: 0, y: 0, a: 0, z: 0, role: 'meeting table' }];
        for (const [x, y, a] of [[0, -r, Math.PI], [0, r, 0], ...(four ? [[-r, 0, Math.PI / 2], [r, 0, -Math.PI / 2]] : [])]) cl.push({ spec: c0.spec, x, y, a, z: 0, role: 'client chair' });
        kinds.push(made(cl, [], 'meet'));
      }
      count.meet = 1;
    }
    // (a storefront office's, between its rows of desks: a potted plant or two, no wider than the way past allows)
    if (!zi && plan.room.recipe === 'office' && /^(realtor|tax)$/.test(plan.room.venue || '')) {
      const pl = L.roll('plant', 'urban', { kind: ['snake'], mount: ['floor'], pot: ['concrete', 'fiberglass'] }, { w: 0.44, d: 0.44, h: 1.0 });
      // (a row of them set close, a low hedge down the way through; never one pot alone out on the floor)
      for (const k of [4, 3, 2]) kinds.push(made([...Array(k).keys()].map((i) => ({ spec: pl, x: 0, y: (i - (k - 1) / 2) * 0.46, a: 0, z: 0, role: 'planter' })), [], 'planter'));
      count.planter = 1;
    }
    // (a stock room's: shelving back to back down its middle, the room's own wall racks' kind)
    if (zi && kinds.every((k) => k.key !== 'center')) {
      const wr = L.pieces.find((q) => q.zone === zi && q.spec.family === 'rack' && !q.on);
      for (const w of [2.4, 1.8, 1.2]) {
        const sp = wr ? Object.assign({}, wr.spec, { w, d: 0.46 }) : L.roll('rack', null, { kind: ['boltless'], goods: ['boxes'], finish: ['gray'] }, { w, d: 0.46, h: 1.85 });
        const f = footprint(sp), hd = (f.mx[1] - f.mn[1]) / 2;
        kinds.push(made([{ spec: sp, x: 0, y: -hd - 0.01, a: 0, z: 0, role: 'stock rack' }, { spec: sp, x: 0, y: hd + 0.01, a: Math.PI, z: 0, role: 'stock rack' }], [], 'center'));
      }
      count.center = 1;
    }
    // the floor kept: walls, insets, every low piece, the doors' ways, the staff's floor, the
    // counters' customer floor, a hole
    const kept = [...(plan.walls || []).map((w) => [w.x0, w.y0, w.x1, w.y1]), ...(zi ? [] : insetRooms(plan).map((z) => z.rect)), ...(plan.staff || []), ...floorHoles(plan)];
    for (const d of plan.doors) {
      const at = d.at, s = d.w / 2 + 0.6, e = d.w + 0.9;
      if (!at) continue;
      kept.push(alongY(plan, d) ? [at[0] - e, at[1] - s, at[0] + e, at[1] + s] : [at[0] - s, at[1] - e, at[0] + s, at[1] + e]);
    }
    const blocked = [];
    const occupancy = () => {
      const occ = new Uint8Array(nx * ny);
      const mark = (r) => { for (let j = Math.max(0, Math.floor(r[1] / G)); j < Math.min(ny, Math.ceil(r[3] / G)); j++) for (let i = Math.max(0, Math.floor(r[0] / G)); i < Math.min(nx, Math.ceil(r[2] / G)); i++) occ[j * nx + i] = 1; };
      for (const r of kept) mark(r);
      for (const r of blocked) mark(r);
      for (const q of L.pieces) {
        if (!low(q)) continue;
        if (q.zone === zi && SERVES.test(q.role || '')) mark([q.rect[0] - 1.6, q.rect[1] - 1.6, q.rect[2] + 1.6, q.rect[3] + (plan.room.recipe === 'salon' ? 0.9 : 1.6)]); // (behind a salon's desk is its styling floor, not a queue)
        else for (const r of pieceRects(q)) mark(r);
      }
      return occ;
    };
    // the most open spot a w x d island takes, OPEN_A clear round it: [cx, cy] or null (each spot
    // scored by how much more than OPEN_A it keeps clear, to 1 m; the first best, scanning the room)
    const i0 = Math.round(Z[0] / G), i1 = Math.round(Z[2] / G), j0 = Math.round(Z[1] / G), j1 = Math.round(Z[3] / G);
    const spot = (occ, w, d) => {
      const S = new Int32Array((nx + 1) * (ny + 1));
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S[(j + 1) * (nx + 1) + i + 1] = occ[j * nx + i] + S[j * (nx + 1) + i + 1] + S[(j + 1) * (nx + 1) + i] - S[j * (nx + 1) + i];
      const clear = (a, b, c, e) => a >= i0 && b >= j0 && c <= i1 && e <= j1 && !(S[e * (nx + 1) + c] - S[b * (nx + 1) + c] - S[e * (nx + 1) + a] + S[b * (nx + 1) + a]);
      const cw = Math.ceil((w + 2 * OPEN_A) / G - 1e-6), cd = Math.ceil((d + 2 * OPEN_A) / G - 1e-6);
      let best = -1, at = null;
      for (let j = j0; j + cd <= j1; j++) for (let i = i0; i + cw <= i1; i++) {
        if (!clear(i, j, i + cw, j + cd)) continue;
        let e = 0;
        while (e < 10 && clear(i - e - 1, j - e - 1, i + cw + e + 1, j + cd + e + 1)) e++;
        if (e > best) { best = e; at = [(i + cw / 2) * G, (j + cd / 2) * G]; }
      }
      return at;
    };
    // (an island turned a quarter about its middle, when the open floor runs the other way)
    const turned = (is, rot, o) => {
      const c = [(is.R0[0] + is.R0[2]) / 2, (is.R0[1] + is.R0[3]) / 2], u = o.x - c[0], v = o.y - c[1];
      return rot ? [c[0] - v, c[1] + u, o.a + Math.PI / 2] : [o.x, o.y, o.a];
    };
    const vd = I.VENUES && I.VENUES[plan.room.recipe] && plan.room.venue ? I.VENUES[plan.room.recipe][plan.room.venue] : null, tMax = vd && vd.tables ? vd.tables.max : null;
    const zl = L.zone;
    L.zone = zi;
    let n = 0;
    const added = {};
    for (let tries = 0; tries < 24 && n < 12; tries++) {
      const occ = occupancy();
      let pick = null;
      for (const is of kinds) {
        if ((added[sig(is)] || 0) >= Math.max(1, count[sig(is)])) continue;
        // (a venue's own cap on its tables: an espresso bar's few, a bakery's three)
        if (tMax != null && L.pieces.filter((q) => q.zone === zi && q.role === 'table').length + is.cl.filter((o) => o.role === 'table').length > tMax && is.cl.some((o) => o.role === 'table')) continue;
        for (const rot of [0, 1]) {
          const at = spot(occ, rot ? is.d : is.w, rot ? is.w : is.d);
          if (at) { pick = { is, rot, at }; break; }
        }
        if (pick) break;
      }
      if (!pick) break;
      const { is, rot, at } = pick, c = [(is.R0[0] + is.R0[2]) / 2, (is.R0[1] + is.R0[3]) / 2], dx = at[0] - c[0], dy = at[1] - c[1];
      const n0 = L.pieces.length, grp = 'open' + n, map = new Map(), seats = [];
      for (const o of is.cl) {
        const [x, y, a] = turned(is, rot, o);
        const p = L.put(o.spec, x + dx, y + dy, a, o.z, { role: o.role, group: grp });
        map.set(o, p);
      }
      for (const t of is.tg) { const [x, y] = turned(is, rot, { x: t.p[0], y: t.p[1], a: 0 }); seats.push(Object.assign({}, t, { p: [x + dx, y + dy, ...t.p.slice(2)] })); }
      for (const o of is.dress) { const [x, y, a] = turned(is, rot, o); L.put(o.spec, x + dx, y + dy, a, o.z, { role: o.role, group: grp, on: map.get(o.on) }); }
      const g = I.grid(plan), reach = I.flood(g, plan.doors[0]);
      if ([...(plan.targets || []), ...seats].every((t) => reach(t.p[0], t.p[1], t.r || 0.2))) {
        (plan.targets = plan.targets || []).push(...seats);
        added[sig(is)] = (added[sig(is)] || 0) + 1;
        n++;
      } else {
        L.pieces.length = n0;
        blocked.push([at[0] - 0.3, at[1] - 0.3, at[0] + 0.3, at[1] + 0.3]);
      }
    }
    L.zone = zl;
    if (n) plan.openFilled = (plan.openFilled || 0) + n;
    // (what is left open past the kept floor: the largest clear square, [x0, y0, side], for the tests)
    {
      const occ = occupancy(), w = i1 - i0, dp = new Int16Array(w * (j1 - j0));
      let best = 0, bi = 0, bj = 0;
      for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < w; i++) {
        const gi = i0 + i, gj = j0 + j, v = gi >= nx || gj >= ny || occ[gj * nx + gi] ? 0 : !i || !j ? 1 : 1 + Math.min(dp[j * w + i - 1], dp[(j - 1) * w + i], dp[(j - 1) * w + i - 1]);
        dp[j * w + i] = v;
        if (v > best) { best = v; bi = i; bj = j; }
      }
      (zi ? (plan.openBack = plan.openBack || {}) : plan)[zi ? plan.rooms[zi].id : 'openLeft'] = [+((i0 + bi - best + 1) * G).toFixed(1), +((j0 + bj - best + 1) * G).toFixed(1), +(best * G).toFixed(1)];
    }
  };
  // (a bar's kind its own light in the plain looks, VENUE_FIXTURES_PLAN.md 2: a pub's schoolhouse
  // globes, a dive's cages, a tavern's iron chandeliers over tin pendants, a taproom's string
  // lights, a sports bar's bright cans; the old towns', the coasts' and Japan's looks keep theirs)
  const BAR_LIGHT = {
    pub: { kind: 'pendant', forms: ['schoolhouse', 'globe'], step: 2.2 },
    dive: { kind: 'pendant', forms: ['cage', 'cone'], step: 2.2 },
    tavern: { kind: 'pendant', forms: ['tin', 'bell'], step: 2.2, feature: ['chandelier', ['wagon', 'arms']] },
    taproom: { kind: 'festoon', step: 2.4 },
    sports: { kind: 'downlight', step: 1.8 },
  };
  const generalLight = (recipe, look) => {
    const jp = JP_LOOKS.includes(look), has = (...l) => l.includes(look);
    switch (recipe) {
      case 'konbini': return { kind: 'batten', forms: ['wrap'], step: 2.2 };
      // (a family shop: paper lamps or plain globes over the floor, no office tubes)
      case 'countershop': return { kind: 'pendant', forms: has('jp-old', 'jp-snow', 'onsen') ? ['paper'] : has('okinawa') ? ['rattan', 'globe'] : ['paper', 'globe', 'dome'], step: 2.1 };
      // (an izakaya's room lit by its ceiling, the red and white chochin the recipe's own, over the counter)
      case 'izakaya': return has('okinawa') ? { kind: 'lantern', forms: ['ryukyu'], step: 2.8 } : has('jp-old', 'jp-snow', 'onsen') ? { kind: 'pendant', forms: ['paper'], step: 2.6 } : { kind: 'downlight', step: 2.2 };
      case 'bank': return has('colonial', 'vintage', 'gulf', 'lodge', 'southwest', 'vegas', 'socal', 'tropical', 'nautical') ? { kind: 'downlight', step: 2.0, feature: has('lodge') ? ['chandelier', ['antler']] : has('southwest') ? ['chandelier', ['wagon']] : has('colonial', 'vintage', 'gulf', 'vegas') ? ['chandelier', ['arms']] : null } : { kind: 'troffer', step: 2.4 };
      case 'diner': return has('gulf', 'tropical', 'southwest', 'farm') ? { kind: 'fan', step: 3.0 } : jp || has('suburban') ? { kind: 'troffer', step: 2.4 } : { kind: 'downlight', step: 2.0 };
      case 'cafe': return has('urban', 'socal', 'vegas', 'jp-urban') ? { kind: 'track', step: 2.6 } : has('jp-old', 'jp-snow', 'onsen') ? { kind: 'pendant', forms: ['paper'], step: 2.2 } : has('okinawa', 'tropical') ? { kind: 'fan', forms: ['cane', 'wood'], step: 3.0 } : { kind: 'pendant', step: 2.2 };
      // (a bar in the old towns: pendants over the floor, one iron chandelier in the middle; never a
      // ceiling full of chandeliers, a banquet hall's)
      case 'bar': return has('lodge') ? { kind: 'chandelier', forms: ['antler'], step: 3.2 } : has('farm', 'southwest') ? { kind: 'chandelier', forms: ['wagon'], step: 3.2 } : has('colonial', 'vintage') ? { kind: 'pendant', forms: ['tin', 'dome'], step: 2.6, feature: ['chandelier', ['arms']] } : has('vegas') ? { kind: 'downlight', step: 2.0 } : has('gulf', 'tropical') ? { kind: 'fan', step: 3.0 } : has('okinawa') ? { kind: 'lantern', forms: ['ryukyu'], step: 2.0 } : jp ? { kind: 'lantern', forms: ['chochin'], step: 2.0 } : has('nautical') ? { kind: 'lantern', forms: ['gaslamp'], step: 2.2 } : has('socal', 'urban') ? { kind: 'festoon', step: 2.4 } : { kind: 'pendant', forms: ['cage', 'dome', 'cone'], step: 2.2 };
      // (a house: recessed cans)
      case 'home': return { kind: 'downlight', step: jp ? 2.4 : 2.2 };
      default: return jp ? { kind: 'batten', forms: ['wrap', 'tubes'], step: 2.4 } : has('urban', 'vegas') ? { kind: 'linear', step: 2.6 } : { kind: 'troffer', step: 2.4 };
    }
  };
  // a restaurant's general light by its kind (I.VENUES.restaurant) and its look: a family
  // restaurant's downlights (Japan's famires its troffers), a pizzeria's pendants, a steakhouse's
  // downlights low (its lodge's antler chandeliers), a seafood house's fans on the Gulf and lanterns on
  // the New England shore, a Mexican place's tin pendants, a bistro's globes, a shokudo's battens (its
  // old towns' paper pendants), a sushi bar's downlights
  const restaurantLight = (vk, look) => {
    const jp = JP_LOOKS.includes(look), has = (...l) => l.includes(look);
    switch (vk) {
      case 'family': return jp ? { kind: 'troffer', step: 2.4 } : has('farm', 'southwest', 'gulf', 'tropical') ? { kind: 'fan', step: 3.0 } : { kind: 'downlight', step: 2.2 };
      case 'pizzeria': return { kind: 'pendant', forms: ['cone', 'dome', 'schoolhouse'], step: 2.2 };
      case 'steakhouse': return has('lodge') ? { kind: 'chandelier', forms: ['antler'], step: 3.2 } : has('southwest', 'farm') ? { kind: 'chandelier', forms: ['wagon'], step: 3.2 } : { kind: 'downlight', step: 2.2 };
      case 'seafood': return has('gulf', 'tropical', 'okinawa') ? { kind: 'fan', step: 3.0 } : has('nautical') ? { kind: 'lantern', forms: ['gaslamp'], step: 2.2 } : { kind: 'pendant', forms: ['cage', 'dome'], step: 2.2 };
      case 'mexican': return has('okinawa', 'tropical') ? { kind: 'fan', step: 3.0 } : { kind: 'pendant', forms: ['tin', 'cage', 'dome'], step: 2.2 };
      case 'bistro': return { kind: 'pendant', forms: ['globe', 'schoolhouse', 'dome'], step: 2.0 };
      case 'shokudo': return has('jp-old', 'jp-snow', 'onsen') ? { kind: 'pendant', forms: ['paper'], step: 2.2 } : { kind: 'batten', forms: ['wrap', 'tubes'], step: 2.2 };
      // (phase 3: a red-sauce place's chandeliers in the old towns, else dome and tin pendants (its
      // sconces and candles besides); a buffet's troffers, the Strip's downlights; barbecue's fans in
      // the hot country, cage pendants elsewhere; plate lunch under fans; fast food's troffers; soba's
      // paper pendants in the old towns; yakiniku's downlights between its hoods; gyudon's and
      // conveyor sushi's bright battens)
      case 'italian': return has('colonial', 'vintage', 'nautical') ? { kind: 'chandelier', forms: ['arms'], step: 3.2 } : { kind: 'pendant', forms: ['dome', 'tin', 'schoolhouse'], step: 2.2 };
      case 'buffet': return has('vegas') ? { kind: 'downlight', step: 2.0 } : { kind: 'troffer', step: 2.4 };
      case 'bbq': return has('gulf', 'southwest', 'farm', 'tropical') ? { kind: 'fan', step: 3.0 } : { kind: 'pendant', forms: ['cage', 'schoolhouse'], step: 2.4 };
      case 'platelunch': return { kind: 'fan', step: 3.0 };
      case 'takeout': return { kind: 'troffer', step: 2.4 };
      case 'fastfood': return jp ? { kind: 'batten', forms: ['wrap'], step: 2.4 } : { kind: 'troffer', step: 2.4 };
      case 'soba': return has('jp-old', 'jp-snow', 'onsen') ? { kind: 'pendant', forms: ['paper'], step: 2.2 } : { kind: 'batten', forms: ['wrap', 'tubes'], step: 2.2 };
      case 'yakiniku': return { kind: 'downlight', step: 2.0 };
      case 'gyudon': case 'kaiten': case 'ramen': return jp ? { kind: 'batten', forms: ['wrap', 'tubes'], step: 2.2 } : { kind: 'troffer', step: 2.4 };
      default: return { kind: 'downlight', step: 2.0 };
    }
  };
  // hanging kinds: their drop kept over the walkers' heads (2.1 m clear under them)
  const HANG = { pendant: 0.5, chandelier: 0.6, fan: 0.3, lantern: 0.5, linear: 0.5, festoon: 0.3, track: 0.2 };
  const lightRoom = (L, plan, fill, R) => {
    const { H } = plan.room, look = I.lookOfRoom(plan.room);
    plan.look = look;
    const zOver = (a, b) => !(a.z1 <= b.z0 + 0.005 || b.z1 <= a.z0 + 0.005);
    const hit = (r, q) => Math.min(r[2], q[2]) - Math.max(r[0], q[0]) > 0.01 && Math.min(r[3], q[3]) - Math.max(r[1], q[1]) > 0.01;
    // (a big box's lights cool white, as a supermarket's are)
    const roll = (kind, forms, dims) => L.roll('light', look, Object.assign(F.lightFix(kind, look, forms), plan.room.recipe === 'bigbox' ? { temp: ['cool', 'neutral'] } : plan.room.recipe === 'countershop' || plan.room.recipe === 'hall' ? { glow: ['cream', 'white'], temp: ['warm', 'soft'] } : {}), dims); // (a family shop's paper lamps: never red over the goods)
    // a ceiling light of this kind at (x, y) in rect Z, turned a; null when it can't hang there
    const hang = (spec, Z, x, y, a = 0, role = 'light') => {
      const f = L.fp(spec);
      const p = L.put(spec, x, y, a, H - f.mx[2], { role });
      const [x0, y0, x1, y1] = p.rect;
      let good = x0 >= Z[0] + 0.05 && y0 >= Z[1] + 0.05 && x1 <= Z[2] - 0.05 && y1 <= Z[3] - 0.05 && p.z0 >= 2.05;
      if (good) for (const q of L.pieces) if (q !== p && zOver(p, q) && hit(p.rect, q.rect)) { good = false; break; }
      if (good) for (const w of plan.walls || []) if (hit(p.rect, [w.x0, w.y0, w.x1, w.y1])) { good = false; break; }
      if (good && !L.zone) for (const z of insetRooms(plan)) if (hit(p.rect, z.rect)) { good = false; break; }
      if (good) return p;
      L.pieces.pop();
      return null;
    };
    const specFor = (kind, forms) => {
      const drop = HANG[kind];
      if (drop != null && H - 2.15 < drop) return null;
      return roll(kind, forms, drop != null ? { h: Math.min(kind === 'track' ? 0.28 : 1.0, H - 2.15) } : null);
    };
    // a grid over rect Z, step apart; each spot nudged when something is in the way, else a
    // downlight there
    const grid = (Z, g) => {
      const w = Z[2] - Z[0], d = Z[3] - Z[1];
      const nx = Math.max(1, Math.round(w / g.step)), ny = Math.max(1, Math.round(d / g.step));
      const main = specFor(g.kind, g.forms), dl = specFor('downlight');
      const NUDGE = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]];
      let n = 0;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = Z[0] + (w * (i + 0.5)) / nx, y = Z[1] + (d * (j + 0.5)) / ny;
        let done = false;
        for (const spec of [main, dl]) {
          if (!spec || done) continue;
          for (const [u, v] of NUDGE) if (hang(spec, Z, x + u, y + v)) { done = true; n++; break; }
        }
      }
      return n;
    };
    // the front room
    const Z = plan.rooms[0].rect;
    L.zone = 0;
    // (one family for a bar's general light, its pendants over the bar the one accent: a cocktail
    // lounge's, a counter bar's and a snack bar's downlights, in any look; a tachinomi's bare tube
    // battens, its lanterns only over the counter; a beer hall's chandeliers)
    const vk = plan.room.recipe === 'bar' && plan.room.venue, sk = plan.room.recipe === 'shop' && !JP_LOOKS.includes(look) && I.venueOf(plan.room);
    // (a cafe's kind its own: an espresso bar's track, a donut shop's battens, a tea room's
    // chandeliers, a kissaten's warm pendants, a chain's downlights; I.VENUES.cafe light)
    const vc = plan.room.recipe === 'cafe' && plan.room.venue && I.VENUES.cafe[plan.room.venue], hasL = (...l) => l.includes(look), jpL = JP_LOOKS.includes(look);
    const CAFE_LIGHT = {
      track: { kind: 'track', step: 2.4 },
      bright: jpL ? { kind: 'batten', forms: ['wrap'], step: 2.2 } : hasL('urban', 'vegas') ? { kind: 'linear', step: 2.6 } : { kind: 'troffer', forms: ['opal', 'prismatic'], step: 2.4 },
      bakery: hasL('jp-old', 'jp-snow', 'onsen') ? { kind: 'pendant', forms: ['paper'], step: 2.2 } : { kind: 'pendant', forms: ['schoolhouse', 'dome', 'drum'], step: 2.2 },
      chandelier: { kind: 'chandelier', forms: ['arms'], step: 3.0 },
      kissaten: { kind: 'pendant', forms: ['bell', 'tin'], step: 2.0 }, // (no white dome: a kissaten's light is warm and low)
      chain: { kind: 'downlight', step: 2.0 },
      icecream: hasL('gulf', 'tropical', 'okinawa') ? { kind: 'fan', forms: ['cane', 'wood', 'metal'], step: 3.0 } : { kind: 'pendant', forms: ['globe', 'schoolhouse'], step: 2.2 },
    };
    // (a big box: linear strips hung under the deck in rows, BIGBOX_PLAN.md)
    // (an antiques shop: warm pendants and a chandelier over the middle, VENUE_FIXTURES_PLAN.md 3; no troffers)
    const ant = plan.room.recipe === 'shop' && (plan.room.venue === 'antiques' || plan.room.venue === 'books') && !jpL ? { kind: 'pendant', forms: ['schoolhouse', 'bell', 'tin', 'dome'], step: 2.4, feature: ['chandelier', ['arms']] } : null;
    // (a hall is where people dress up: a hotel lobby's chandelier over its recessed lights, a banquet hall's
    // chandeliers, a theatre lobby's globes; no office panels)
    const hk = plan.room.recipe === 'hall' ? { playhouse: 'theatre' }[I.venueOf(plan.room)] || I.venueOf(plan.room) || 'lobby' : null, HALL = { lobby: { kind: 'downlight', step: 2.4, feature: jpL ? undefined : ['chandelier', hasL('lodge') ? ['antler'] : hasL('southwest', 'farm') ? ['wagon'] : ['arms']] }, banquet: jpL ? { kind: 'downlight', step: 2.2 } : { kind: 'chandelier', forms: hasL('lodge') ? ['antler'] : hasL('southwest', 'farm') ? ['wagon'] : ['arms'], step: 3.4 }, theatre: { kind: 'pendant', forms: ['globe', 'schoolhouse', 'drum'], step: 2.8 } };
    const g = ant || (hk && HALL[hk] ? HALL[hk] : plan.room.recipe === 'bigbox' ? { kind: 'linear', step: 3.0 } : vc && vc.light && CAFE_LIGHT[vc.light] ? CAFE_LIGHT[vc.light] : plan.room.recipe === 'restaurant' ? restaurantLight(plan.room.venue, look) : sk === 'general' || (sk === 'grocer' && !isJP(plan.room)) ? { kind: 'pendant', forms: ['tin', 'schoolhouse', 'bell'], step: 2.4 } : sk === 'outfitter' ? { kind: 'pendant', forms: ['cone', 'cage', 'dome'], step: 2.4 } : vk === 'lounge' ? { kind: 'downlight', step: 2.2 } : vk === 'counter' || vk === 'snack' ? { kind: 'downlight', step: 1.8 } : vk === 'tachinomi' ? { kind: 'batten', forms: ['tubes'], step: 2.4 } : vk === 'beerhall' && !JP_LOOKS.includes(look) ? { kind: 'chandelier', forms: ['arms', 'wagon'], step: 3.4 } : vk && BAR_LIGHT[vk] && hasL('suburban', 'urban', 'socal', 'vegas', 'classic', 'midwest') ? BAR_LIGHT[vk] : generalLight(plan.room.recipe, look));
    // (a feature fixture first, over the middle of the floor: a lobby's chandelier)
    if (g.feature && Z[2] - Z[0] > 4 && Z[3] - Z[1] > 4) {
      const sp = specFor(g.feature[0], g.feature[1]);
      if (sp) hang(sp, Z, (Z[0] + Z[2]) / 2, (Z[1] + Z[3]) / 2, 0, 'feature light');
    }
    grid(Z, g);
    // the back rooms: a bulkhead in a small one, battens in a big one
    const old = ['jp-old', 'nautical', 'farm', 'lodge', 'jp-snow', 'vintage'].includes(look);
    (plan.rooms || []).forEach((rm, i) => {
      if (i === 0 || rm.kind === 'chase') return;
      L.zone = i;
      const [x0, y0, x1, y1] = rm.rect, area = (x1 - x0) * (y1 - y0);
      const big = area > 9 && rm.kind !== 'restroom';
      const n = grid(rm.rect, big ? { kind: 'batten', forms: ['tubes', 'wrap'], step: 2.6 } : { kind: 'bulkhead', forms: rm.kind === 'restroom' || !old ? ['oval'] : ['caged'], step: 3.0 });
      if (!n) grid(rm.rect, { kind: 'downlight', step: 2.0 });
    });
    L.zone = 0;
    // on the tables: a candle on a bar's; a banker's lamp on a banker's desk (one candle a place, the same jar on every table)
    let candle0 = null;
    for (const t of L.pieces.slice()) {
      if (t.zone) continue;
      const top = t.surfaces && t.surfaces[0];
      if (!top) continue;
      let spec = null;
      if (plan.room.recipe === 'bar' && !['tachinomi', 'beerhall'].includes(plan.room.venue) && (t.role === 'table' || t.role === 'lounge table')) spec = candle0 || (candle0 = roll('candle', ['jar']));
      // (a steakhouse's and a bistro's candle on every table: their one accent)
      else if (plan.room.recipe === 'restaurant' && ['steakhouse', 'bistro', 'italian'].includes(plan.room.venue) && (t.role === 'table' || t.role === 'booth table')) spec = candle0 || (candle0 = roll('candle', ['jar']));
      else if (t.role === 'banker desk') spec = roll('banker');
      if (!spec) continue;
      const f = L.fp(spec), [a0, b0, a1, b1] = top.rect, r = Math.max(f.mx[0] - f.mn[0], f.mx[1] - f.mn[1]) / 2 + 0.03;
      if (a1 - a0 < 2 * r + 0.05 || b1 - b0 < 2 * r + 0.05) continue;
      // (a candle in the middle; a lamp at the desk's far corner)
      const at = spec.kind === 'candle' ? [(a0 + a1) / 2 + 0.06, (b0 + b1) / 2 + 0.06] : [a0 + r + 0.02, b0 + r + 0.02];
      const p = L.put(spec, at[0], at[1], t.a, top.z, { role: spec.kind === 'candle' ? 'candle' : 'desk lamp', on: t, group: t.group || null });
      if (L.pieces.some((q) => q !== p && q.on === t && hit(p.rect, q.rect) && zOver(p, q))) L.pieces.pop();
    }
    // sconces on the bare walls before the decor (fillRoom hangs them)
    const SCONCE = { bar: true, hall: true, diner: ['gulf', 'colonial', 'vintage', 'lodge', 'nautical', 'southwest', 'tropical', 'jp-old', 'onsen', 'jp-snow'], cafe: ['colonial', 'vintage', 'lodge', 'gulf', 'nautical', 'jp-old', 'onsen'], bank: ['colonial', 'vintage', 'gulf', 'lodge', 'nautical'], restaurant: ['steakhouse', 'bistro', 'italian'].includes(plan.room.venue) ? true : null }[plan.room.recipe];
    // (a cafe's sconces only where they are its one accent: no pendants over its counter)
    if (fill && (plan.room.recipe === 'cafe' ? !!(vc && vc.sconce) : SCONCE === true || (SCONCE && SCONCE.includes(look)))) fill.sconce = { make: () => roll('sconce'), every: 2.6, last: plan.room.recipe === 'bar' || plan.room.recipe === 'restaurant' || plan.room.recipe === 'hall' };
  };

  // ---- layout schemes --------------------------------------------------------------------------
  // A trade's front-room schemes (the recipe reads room.scheme; one that does not fit the room
  // returns { misfit: true }); the first is the recipe's own, always tried.
  I.SCHEMES = { bar: ['side', 'back', 'L', 'island'], cafe: ['counter', 'window', 'side'], izakaya: ['back', 'side', 'counter', 'end'] };
  // (a restaurant's schemes are its kind's: I.VENUES.restaurant[kind].schemes, a taqueria's counter or booths)
  // the small venues that keep a restroom in a back corner when there is no back zone for one
  const WC_TRADES = ['bar', 'diner', 'cafe', 'izakaya', 'restaurant', 'home'], WC_W = 1.6, WC_D = 1.9;
  // (a cafe keeps a restroom about half the time: many have none. In Japan a small place has none
  // about half the time: its customers off to the station's or the konbini's. A big one always does)
  const wantsWC = (r) => !WC_TRADES.includes(r.recipe) || r.W * r.D >= 60 || (isJP(r) ? F.rng((r.seed | 0) + 17)() < 0.45 : r.recipe !== 'cafe' || F.rng((r.seed | 0) + 17)() < 0.5);
  const wcSize = (r) => (isJP(r) ? JP_WC : { w: WC_W, d: WC_D, door: 0.85, jp: false });
  const candidates = (r, bz) => {
    const vn = I.venue(r);
    let sch = (r.schemes || (vn && vn.schemes) || I.SCHEMES[r.recipe] || [null]).slice();
    // (a kind's schemes are the owner's choice, not the best fit: one rolled by the room's seed, the
    // kind's first kept behind it in case the rolled one does not fit)
    if (r.recipe === 'restaurant' && !r.schemes && vn && vn.schemes && sch.length > 1) {
      const k = sch[Math.floor(F.rng((r.seed | 0) + 31)() * sch.length)];
      sch = k === sch[0] ? [k] : [k, sch[0]];
    }
    const wcs = !bz && wantsWC(r) && r.wc !== false && WC_TRADES.includes(r.recipe) && r.W >= 4.6 && r.D >= 5 ? ['left', 'right', null] : [null];
    const out = [];
    for (const scheme of sch) for (const w of wcs) out.push({ scheme, wc: w });
    return out;
  };
  // a restroom in a back corner of the front room: its rect, its two walls (the partition with its
  // door, the side wall), the door 0.5 m in from the partition's inner end, swinging in
  const corner = (r, side) => {
    const { W, D } = r, T = WALL_T, left = side === 'left', { w: ww, d: wd, door: dw, jp } = wcSize(r);
    const rect = left ? [0, D - wd, ww, D] : [W - ww, D - wd, W, D];
    const walls = [
      { x0: left ? 0 : W - ww - T, y0: D - wd - T, x1: left ? ww + T : W, y1: D - wd },
      { x0: left ? ww : W - ww - T, y0: D - wd, x1: left ? ww + T : W - ww, y1: D },
    ];
    // (Japan's toilet room: its door in the middle of its width)
    const dIn = jp ? ww / 2 : ww - 0.55;
    const door = { wall: 'inner', wi: 0, kind: 'restroom', x: +(left ? dIn : W - dIn).toFixed(3), w: dw, swing: 1 };
    return { side, rect, walls, door };
  };
  const rectHit = (a, b, m = 0) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 - m && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01 - m;
  // lay out the front room for candidate c on L: the recipe, then the corner restroom carved out of
  // it (what stood in it or in the way to its door taken away, a piece's whole group with it) and
  // fitted out. null when the scheme does not fit.
  const layOut = (L, r, front, c, R) => {
    const extra = RECIPES[r.recipe](L, Object.assign({}, front, { scheme: c.scheme, wc: c.wc, wcW: wcSize(r).w }), R);
    if (!extra || extra.misfit) return null;
    if (!c.wc) return { extra, wc: null, lost: [] };
    const wc = corner(r, c.wc), T = WALL_T;
    const keep = [[wc.rect[0] - (c.wc === 'right' ? T : 0), wc.rect[1] - T, wc.rect[2] + (c.wc === 'left' ? T : 0), wc.rect[3]], [wc.door.x - 0.6, wc.rect[1] - T - 1.05, wc.door.x + 0.6, wc.rect[1] - T]];
    const gone = new Set();
    for (const p of L.pieces) if (!p.zone && !p.on && keep.some((k) => rectHit(p.rect, k))) gone.add(p);
    for (const p of L.pieces) if (p.group && [...gone].some((q) => q.group === p.group && !q.zone)) gone.add(p);
    for (const p of L.pieces) if (p.on && gone.has(p.on)) gone.add(p);
    const lost = L.pieces.filter((p) => gone.has(p));
    L.pieces.splice(0, L.pieces.length, ...L.pieces.filter((p) => !gone.has(p)));
    const near = (t) => keep.some((k) => t.p[0] > k[0] - 0.3 && t.p[0] < k[2] + 0.3 && t.p[1] > k[1] - 0.3 && t.p[1] < k[3] + 0.3) || lost.some((p) => t.p[0] > p.rect[0] - 0.9 && t.p[0] < p.rect[2] + 0.9 && t.p[1] > p.rect[1] - 0.9 && t.p[1] < p.rect[3] + 0.9);
    extra.targets = (extra.targets || []).filter((t) => !near(t));
    L.zone = 1;
    const zc = { avoidN: [[wc.door.x - wc.rect[0] - wc.door.w / 2 - 0.1, wc.door.x - wc.rect[0] + wc.door.w / 2 + 0.1]], avoidS: [], innerX: wc.door.x, backX: wc.rect[0], R, H: r.H, coldWall: c.wc === 'left' ? 'e' : 'w', style: r.recipe, jp: wcSize(r).jp };
    const rr = BACK.restroom(L, wc.rect, zc);
    L.zone = 0;
    const lib = MB.furnishMaterials.lib, fmOf = (f) => { if (!f) return null; const id = `floor.${f.pattern}.${Math.max(0, 'abcdefgh'.indexOf(f.colorway))}`; return lib[id] ? id : `floor.${f.pattern}.0`; };
    wc.rooms = [{ id: 'restroom', kind: 'restroom', rect: wc.rect, floorMat: fmOf(rr.floor), tile: true }];
    wc.doors = [wc.door];
    wc.targets = [...(rr.targets || []), { what: 'the restroom door', p: [wc.door.x, wc.rect[1] - T - 0.45], r: 0.3 }];
    // (a table set the restroom left out of reach goes too: its seats, its table, all its group)
    for (let k = 0; k < 3; k++) {
      const plan = litePlan(r, front, L, extra, wc), reach = I.flood(I.grid(plan), plan.doors[0]);
      const drop = new Set(), one = new Set();
      for (const t of extra.targets) {
        if (reach(t.p[0], t.p[1], t.r || 0.2)) continue;
        const q = L.pieces.find((p) => !p.zone && p.seats.some((st) => Math.hypot(st.p[0] - t.p[0], st.p[1] - t.p[1]) < 0.01));
        // (a bar stool alone, the bar kept)
        if (q && q.group && q.group !== 'bar') drop.add(q.group); else if (q) one.add(q);
      }
      if (!drop.size && !one.size) break;
      const gone2 = L.pieces.filter((p) => !p.zone && (drop.has(p.group) || one.has(p)));
      for (const p of L.pieces) if (p.on && gone2.includes(p.on)) gone2.push(p);
      lost.push(...gone2);
      L.pieces.splice(0, L.pieces.length, ...L.pieces.filter((p) => !gone2.includes(p)));
      extra.targets = extra.targets.filter((t) => !gone2.some((p) => p.seats.some((st) => Math.hypot(st.p[0] - t.p[0], st.p[1] - t.p[1]) < 0.01)));
    }
    return { extra, wc, lost };
  };
  // the front room (and a corner restroom) as a plan the checks read
  const litePlan = (r, front, L, extra, wc) => {
    const plan = { room: Object.assign({}, r, { D: front.D }), rooms: [{ rect: [0, 0, r.W, front.D] }, ...(wc && wc.rooms ? wc.rooms : [])], walls: wc ? wc.walls : [], pieces: L.pieces, doors: [...r.doors, ...(wc && wc.doors ? wc.doors : [])], windows: r.windows, targets: [...(extra.targets || []), ...(wc && wc.targets ? wc.targets : [])] };
    for (const d of plan.doors) d.at = d.wall === 'inner' ? doorMid(plan, d) : [d.x, 0];
    return plan;
  };
  // what a finished room of a trade must have: a bar something to play, a big one its booths
  const MUST = {
    // (an izakaya: its counter facing the cook line; a zashiki when the room is wide and deep enough)
    izakaya: (plan) => {
      const roles = plan.pieces.filter((p) => !p.zone).map((p) => p.role || '');
      if (!roles.includes('counter') || !roles.includes('cook line') || !roles.includes('counter stool')) return false;
      // (none asked of a room no zashiki fits after all: I.plan's last try)
      return !!plan.room._fallback || !(plan.room.W >= 4.5 && plan.rooms[0].rect[3] >= 8.4) || roles.includes('zashiki');
    },
    bar: (plan) => !I.venueLacks(plan).length,
    cafe: (plan) => !I.venueLacks(plan).length,
    restaurant: (plan) => !I.restaurantLacks(plan).length,
  };
  // a kind's priority list (I.TIERS, js/interior-kinds.js; INTERIORS_GUIDE.md 1.7i), and what a plan
  // of it lacks: every must, and each expected thing its floor area is big enough for
  I.tiersOf = (room) => { const v = I.venueOf(room); return (I.TIERS && (I.TIERS[room.recipe + ':' + v] || I.TIERS[room.recipe])) || null; };
  // (what a plan has: its pieces' roles, out front or in a room the recipe walled off, and those rooms)
  I.rolesOf = (plan) => {
    const own = (plan.rooms || []).map((z, i) => (i === 0 || /^(office\d|closing)$/.test(z.id) ? i : -1)), out = new Set();
    for (const p of plan.pieces) if (p.role && own.includes(p.zone || 0)) out.add(p.role);
    for (const z of plan.rooms || []) { if (/^office\d$/.test(z.id)) out.add(z.id === 'office1' ? 'private office' : 'second office'); if (z.id === 'closing') out.add('closing room'); }
    return out;
  };
  I.tierLacks = (plan) => {
    const t = I.tiersOf(plan.room), out = [];
    if (!t) return out;
    const has = I.rolesOf(plan), area = plan.room.W * plan.rooms[0].rect[3];
    for (const any of t.must) if (![].concat(any).some((q) => has.has(q))) out.push([].concat(any)[0]);
    for (const e of t.expected || []) if (area >= e.from && plan.room.W >= (e.wide || 0) && plan.room.D >= (e.deep || 0) && ![].concat(e.any).some((q) => has.has(q))) out.push([].concat(e.any)[0]);
    return out;
  };
  // what a laid-out restaurant lacks for its kind (I.VENUES.restaurant): a sit-down kind its host stand
  // (a room 6 m wide) and its server station (55 sq m: a smaller one serves from its pass); a pizzeria its order counter and deck oven; a
  // taqueria its order counter and its salsa bar (Okinawa's taco rice its hot sauce on the counter); a steakhouse its meat case, a seafood house its raw
  // bar, a sushi bar its counter and fish case, a shokudo its sample case, Japan's famires its drink
  // bar; with no kitchen behind it, the open line across the back
  I.restaurantLacks = (plan) => {
    const roles = plan.pieces.filter((p) => !p.zone).map((p) => p.role || ''), Df = plan.rooms[0].rect[3], area = plan.room.W * Df, out = [];
    const v = I.venue(plan.room) || { id: 'family', sit: true }, booths = v.id === 'mexican' && plan.scheme === 'booths', sit = v.sit || booths;
    const has = (q) => roles.includes(q), need = (q, when = true) => { if (when && !has(q)) out.push(q); };
    need('host stand', sit && plan.room.W >= 6);
    need('server station', sit && area >= 55);
    if (v.id === 'pizzeria') { need('order counter'); need('deck oven'); }
    if (v.id === 'mexican' && !booths) need('order counter');
    if (v.id === 'mexican' && !isJP(plan.room)) need('salsa bar', area >= 35);
    if (v.id === 'steakhouse') need('meat case', area >= 50);
    if (v.id === 'seafood') need('raw bar', plan.room.W >= 6);
    if (v.id === 'sushi') { need('sushi counter'); need('neta case'); }
    if (v.id === 'shokudo') { need('sample case', plan.room.W >= 4.5); need('counter'); }
    if (v.id === 'family' && isJP(plan.room)) need('drink bar', area >= 50);
    // (phase 3) an Italian place its booths (a big one); a buffet its steam tables and its drink
    // station; a barbecue joint its order counter and its smoker in sight, its benches (40 sq m of floor or more); a plate-lunch
    // counter its order counter, register and menu board; fast food its order counter, register,
    // drink fountain and tray return; soba its counter (and a wide, deep one its zashiki); yakiniku
    // its grill hoods (a ceiling high enough to hang them); gyudon its counter and stools; conveyor
    // sushi its lane and the stools along it (and a wide one its booths)
    const nOf = (q) => roles.filter((r) => r === q).length, W = plan.room.W;
    if (v.id === 'italian') need('booth', area >= 60);
    if (v.id === 'buffet') { need('steam table', area >= 45); need('drink station', area >= 45); }
    if (v.id === 'bbq') { need('order counter'); need('smoker'); need('table bench', area >= 40 && plan.scheme !== 'tables'); }
    if (v.id === 'platelunch') { need('order counter'); need('register'); need('menu board'); }
    if (v.id === 'takeout') { need('order counter'); need('register'); need('menu board'); }
    if (v.id === 'fastfood') { need('order counter'); need('register'); need('drink fountain', area >= 25); need('tray return', area >= 35); }
    if (v.id === 'soba') { need('counter'); need('zashiki', W >= 7.5 && plan.rooms[0].rect[3] >= 8.5); }
    if (v.id === 'yakiniku') need('grill hood', plan.room.H >= 2.75);
    if (v.id === 'ramen') { need('counter'); if (nOf('counter stool') < (W >= 7 ? 5 : 3)) out.push('counter stools'); }
    if (v.id === 'gyudon') { need('counter'); if (nOf('counter stool') < (W >= 6.2 ? 6 : 3)) out.push('counter stools'); }
    if (v.id === 'kaiten') { need('sushi lane'); need('counter stool'); need('booth', W >= 8); }
    const kitchen = (plan.rooms || []).some((q) => q.kind === 'kitchen') || has('cook line') || has('deck oven') || has('smoker');
    if (!kitchen) out.push('kitchen');
    return out;
  };
  // a kind's own seating (the roles that say it: a lounge's sofa groups, a snack bar's box seats)
  const venueSeating = (v) => (v.floor === 'communal' ? (v.wall === 'booths' ? ['communal table', 'booth'] : ['communal table']) : v.floor === 'lounge' ? ['lounge seat', 'armchair'] : { booths: ['booth', 'box seat'], box: ['box seat', 'booth'], ledge: ['drink rail'] }[v.wall]);
  // what a laid-out bar lacks for its kind (I.VENUES): its bar and back bar; a sports bar its
  // screens; a kind with games something to play; a big room (50 sq m) its kind's seating
  I.venueLacks = (plan) => {
    const roles = plan.pieces.filter((p) => !p.zone).map((p) => p.role || ''), area = plan.room.W * plan.rooms[0].rect[3], out = [];
    if (plan.room.recipe === 'cafe') return cafeLacks(plan, roles, area);
    const v = I.venue(plan.room) || Object.assign({ id: 'tavern' }, I.VENUES.bar.tavern);
    // (the bar itself, the liquor on the back bar behind it or, an island's, in its middle)
    if (!roles.includes('bar')) out.push('bar');
    if (!roles.includes('back bar')) out.push('back bar');
    // (a sports bar is its screens: three or more)
    if (v.id === 'sports' && roles.filter((q) => q === 'screen').length < 3) out.push('screens');
    if (v.games && !roles.some((q) => /jukebox|dart|pinball|arcade|pool|shuffleboard/.test(q))) out.push('games');
    const need = venueSeating(v);
    if (area >= 50 && need && !need.some((q) => roles.includes(q))) out.push(need[0]);
    return out;
  };
  // what a laid-out cafe lacks for its kind (I.VENUES.cafe): its counter (or an ice cream parlor's
  // dipping cabinet) and its register; an espresso bar its machine and its communal table or window
  // ledge; a donut shop its racks; a bakery its bread; a tea room its cake stands; a kissaten its
  // siphons and its counter stools; a chain cafe its condiment station
  const cafeLacks = (plan, roles, area) => {
    const out = [], v = I.venue(plan.room) || { id: 'coffee' }, has = (q) => roles.includes(q);
    if (!has(v.dipping ? 'dipping cabinet' : 'counter')) out.push(v.dipping ? 'dipping cabinet' : 'counter');
    if (!has('register')) out.push('register');
    const need = { espresso: ['espresso'], donuts: ['donut rack'], bakery: ['bread'], tearoom: ['cake stand'], kissaten: ['siphon', 'counter stool'], chain: area >= 50 ? ['condiment station'] : [] }[v.id] || [];
    for (const q of need) if (q === 'bread' ? !roles.some((r) => /^bread /.test(r)) : !has(q)) out.push(q);
    if (v.id === 'espresso' && area >= 40 && !has('communal table') && !has('stool')) out.push('communal table');
    return out;
  };
  // a plan's seats and standing places (a tachinomi's: its targets 'a standing place')
  I.places = (plan) => plan.pieces.filter((p) => !p.zone).reduce((n, p) => n + p.seats.length, 0) + (plan.targets || []).filter((t) => t.what === 'a standing place').length;
  // a candidate's score: seats laid out, less each piece the restroom cost (more for a working one:
  // the bar, a counter), a restroom welcome, a long bare wall a little against it; a candidate with
  // problems is out (-1000 and worse)
  const KEY_ROLES = /^(bar|back bar|counter|back line|register|espresso|pastry case|pool table|work counter|cook line|zashiki|dipping cabinet|siphon|order counter|pass counter|deck oven|raw bar|sushi counter|neta case|host stand|sample case|sushi lane|steam table|smoker)$/;
  const tryLayout = (r, front, c) => {
    const L = Layout(r), lay = layOut(L, r, front, c, F.rng((r.seed | 0) + 7));
    if (!lay) return -2000;
    const { extra, wc, lost } = lay;
    const plan = litePlan(r, front, L, extra, wc);
    const probs = I.problems(plan).filter((t) => !/exit sign/.test(t));
    if (probs.length && G.__schemeDebug) G.__schemeDebug(c, probs);
    if (probs.length) return -1000 - probs.length;
    // (a restaurant without what its kind must have, a small buffet's drink station crowded out by its
    // booths: behind every one that has it)
    if (r.recipe === 'restaurant') { const lacks = I.restaurantLacks(Object.assign(plan, { scheme: c.scheme })).filter((q) => q !== 'kitchen').length; if (lacks) return -900 - lacks; }
    const seats = L.pieces.filter((p) => !p.zone).reduce((n, p) => n + p.seats.length, 0) + (extra.targets || []).filter((t) => t.what === 'a standing place').length;
    const keyLost = lost.filter((p) => KEY_ROLES.test(p.role || '')).length;
    const runs = I.bareWalls(plan), bare = runs.reduce((n, w) => n + (w.len > 1.5 ? w.len - 1.5 : 0), 0);
    // (a room that lost what its trade is, a bar its bar or its back bar, a diner its counter, is out)
    if (keyLost) return -1500 - keyLost;
    // (one without the services plan's line hood is out: the exhaust fan stands over it outside)
    // (and an izakaya's: its cook line's, K.izakayaLine)
    const lineH = ((r.services && r.services.hoods) || []).filter((h) => h.line || h.side || h.end);
    if (lineH.some((h) => !L.pieces.some((p) => p.role === 'hood' && Math.hypot((p.rect[0] + p.rect[2]) / 2 - h.x, (p.rect[1] + p.rect[3]) / 2 - h.y) < 0.3))) return -1400;
    let score = seats - 0.6 * lost.length + (wc ? 8 : 0) - 0.15 * bare;
    // (a bar seated like a bar: a seat for every 3.2 sq m of its floor, 4.5 in a small one, less a
    // pool table's 25; and a stretch of wall left for the jukebox or a game)
    // (an izakaya's zashiki seats weigh more: its parties' and its banquets' tables)
    if (r.recipe === 'izakaya') { const z = L.pieces.find((p) => p.role === 'zashiki'); if (z) score += 0.3 * L.pieces.filter((p) => p.on === z).reduce((n, p) => n + p.seats.length, 0); }
    if (r.recipe === 'bar') {
      const area = r.W * front.D - (wc ? (wcSize(r).w + WALL_T) * (wcSize(r).d + WALL_T) : 0), pool = L.pieces.some((p) => p.role === 'pool table') ? 25 : 0;
      const per = (I.venue(r) || I.VENUES.bar.tavern).perSeat;
      // (a big room under-seated out of the running, not merely behind: the near-best pick never takes
      // it; a small one keeps its restroom first)
      if (seats < (area - pool) / (area < 50 ? Math.max(4.5, per) : per)) score -= r.W * r.D >= 100 ? 12 : 6;
      if (!runs.some((w) => w.len >= 1.4)) score -= 4;
      // (a layout that keeps the kind's own seating first: its box seats, its sofa groups, its long
      // tables; the bar's other seating behind)
      const v = I.venue(r), sig = v && venueSeating(v), roles = L.pieces.filter((p) => !p.zone).map((p) => p.role);
      if (sig && area >= 50 && roles.includes(sig[0])) score += 6;
      // (a standing bar's counter as long as the room allows: its run weighs, the drinkers along it)
      if (v && v.standing) score += 1.5 * L.pieces.filter((p) => p.role === 'bar').reduce((n, p) => n + Math.max(p.rect[2] - p.rect[0], p.rect[3] - p.rect[1]), 0);
    }
    return score;
  };

  // room: { recipe, seed, W, D, H, door: { x, w } } -> { room, pieces, doors, floor, wall, targets }
  // ---- the building's services (INTERIORS_GUIDE.md 1.8) -------------------------------------------
  // services(L, plan): what keeps a working room running, once its furniture is in, from its services
  // plan (room.services, K.servicesPlan, the same one the outside draws): on the ceiling the supply
  // diffusers round each rooftop unit's zone and a return grille under each unit (US; a 2x2 4-way, a
  // linear slot in a dressy room, a round one in an old one, an exposed spiral duct with drops in a tall
  // bar or cafe), Japan's ceiling cassettes (or its wall splits) one for each outdoor condenser, the
  // restrooms' exhaust fans, the sprinklers on their grid (US, sprinklered: 4.2 m apart, 3.4 in a
  // kitchen, NFPA 13), the smoke detectors (heat in a kitchen; 9 m, NFPA 72), the emergency lights (US
  // twin-heads on the wall by each exit and down the room; Japan's round ones on the ceiling); on the
  // walls the thermostat (Japan's controller), the pull station by each exit and the horn/strobes (US,
  // with an alarm), an extinguisher by each exit (and the class K by the hood), the panel bank with its
  // 0.9 m clear in front (NEC 110.26) near the electrical service, the water heater. Everything clear of
  // the lights, hoods, signs and each other (their drawn boxes), ceiling pieces flush at H.
  const SVC_RING = (() => { const out = [[0, 0]]; for (const d of [0.3, 0.6, 0.9, 1.2]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) out.push([a * d, b * d]); return out; })();
  const SVC_SMALL = SVC_RING.slice(0, 17);
  // (a cassette farther when it must: between a counter's pendants and the lights' rows; its condenser
  // outside counted on it)
  const SVC_WIDE = (() => { const out = SVC_RING.slice(); for (const d of [1.5, 1.8, 2.1, 2.4, 2.7]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [1, 0.5], [-1, 0.5], [1, -0.5], [-1, -0.5]]) out.push([a * d, b * d]); return out; })();
  const services = (L, plan) => {
    const r = plan.room, sv = r.services;
    if (!sv) return null;
    const H = r.H, W = r.W, jp = sv.region === 'jp', us = !jp, rooms = plan.rooms || [{ kind: 'front', rect: [0, 0, W, r.D] }];
    const look = I.lookOfRoom(r), old = K.OLD_LOOKS.includes(look), vid = r.venue || null, R = F.rng((r.seed | 0) + 41);
    const place = !!K.placeOf(r.recipe, r.venue), open = (x, y) => !place || zoneAt(x, y) === 0, insets = I.insetRooms(plan), got = { units: 0, cassettes: 0, splits: 0, returns: 0, supplies: 0, hoods: 0, sprinklers: 0, detectors: 0, emergency: 0, panel: null, heater: null, missed: [] };
    // (a workshop's floor is all round its rooms: whatever is in no room of its own)
    const zoneAt = (x, y, w = false) => { for (let i = rooms.length - 1; i >= 0; i--) { const z = rooms[i].rect; if ((rooms[i].kind === 'works') === w && x > z[0] + 0.05 && x < z[2] - 0.05 && y > z[1] + 0.05 && y < z[3] - 0.05) return i; } return w ? -1 : zoneAt(x, y, true); };
    // (what a piece runs into: its room's walls, the walls between rooms, another piece's box, a
    // window's glass, a door's way through and swing; a ceiling piece also anything reaching within
    // 0.45 m of the ceiling under it, a light, a hood, a walk-in's top, with m to spare)
    const clash = (p, ceil, skip) => {
      const Z = rooms[p.zone] && rooms[p.zone].rect, e = ceil ? 0.1 : -0.005;
      if (!Z || p.rect[0] < Z[0] + e || p.rect[1] < Z[1] + e || p.rect[2] > Z[2] - e || p.rect[3] > Z[3] - e) return true;
      if (p.zone === 0 && insets.some((z) => rectHit(p.rect, z.rect, ceil ? 0.1 : 0))) return true;
      for (const w of plan.walls || []) if (rectHit(p.rect, [w.x0, w.y0, w.x1, w.y1], ceil ? 0.1 : 0) && p.z1 > (w.z0 || 0) - 0.02) return true;
      for (const q of L.pieces) {
        if (q === p || q.flat || (skip && skip(q))) continue;
        if (ceil && q.z1 > H - 0.45 && rectHit(p.rect, q.rect, 0.12)) return true;
        if (q.z1 > p.z0 - 0.04 && p.z1 > q.z0 - 0.04 && rectHit(p.rect, q.rect, 0.05)) return true;
      }
      if (ceil) return false;
      for (const w of plan.windows || []) {
        if (p.z1 <= w.sill || p.z0 >= w.head + 0.05) continue;
        const [x0, y0, x1, y1] = p.rect, near = { front: y0 < 0.3, back: y1 > r.D - 0.3, left: x0 < 0.3, right: x1 > W - 0.3 }[w.wall];
        const a = w.wall === 'front' || w.wall === 'back' ? x0 : y0, b = w.wall === 'front' || w.wall === 'back' ? x1 : y1;
        if (near && Math.min(b, w.b) - Math.max(a, w.a) > -0.1) return true;
      }
      for (const d of plan.doors || []) {
        if (!d.at || p.z0 > (d.top || 2.1) + 0.05) continue;
        const along = alongY(plan, d) ? 'y' : 'x', hw = d.w / 2 + 0.12, deep = d.w + 0.15;
        const box = along === 'x' ? [d.at[0] - hw, d.at[1] - deep, d.at[0] + hw, d.at[1] + deep] : [d.at[0] - deep, d.at[1] - hw, d.at[0] + deep, d.at[1] + hw];
        if (rectHit(p.rect, box)) return true;
      }
      return false;
    };
    // a ceiling piece near (x, y), nudged round its spot (ring), flush under the ceiling; in zone zi
    // when given
    const ceil = (spec, x, y, role, ring = SVC_RING, zi = null, a = 0) => {
      const f = L.fp(spec), z = H - f.mx[2];
      for (const [dx, dy] of ring) {
        const px = x + dx, py = y + dy, zz = zoneAt(px, py);
        if (zz < 0 || (zi != null && zz !== zi) || rooms[zz].kind === 'chase') continue;
        L.zone = zz;
        const p = L.put(spec, px, py, a, z, { role });
        if (!clash(p, true)) return p;
        L.pieces.pop();
      }
      return null;
    };
    // (a place of js/venue-defs.js: its lamps and lights hang where its areas want them, so a unit's grille
    // or cassette goes to the nearest free ceiling, over any room but a restroom, a closet or a hall)
    const ceilFar = (spec, x, y, role) => {
      if (!place) return null;
      const at = [];
      for (let i = 0.5; i < W; i += 0.3) for (let j = 0.5; j < r.D; j += 0.3) { const z = zoneAt(i, j); if (z >= 0 && !['restroom', 'closet', 'hall', 'chase'].includes(rooms[z].kind)) at.push([Math.hypot(i - x, j - y) + (z ? 1.5 : 0), i, j, z]); }
      for (const [, i, j, z] of at.sort((p, q) => p[0] - q[0])) { const p = ceil(spec, i, j, role, [[0, 0]], z) || ceil(spec, i, j, role, [[0, 0]], z, Math.PI / 2); if (p) return p; }
      return null;
    };
    // a wall piece in zone zi nearest (x, y) within reach, its bottom at z (o.front: the floor kept
    // clear before it, deep and wide; o.walls: the walls it may go on)
    const onWallNear = (spec, zi, x, y, z, role, o = {}) => {
      const Z = rooms[zi].rect, f = L.fp(spec), w = f.mx[0] - f.mn[0], cands = [];
      const spans = { n: [Z[0], Z[2]], s: [Z[0], Z[2]], w: [Z[1], Z[3]], e: [Z[1], Z[3]] };
      for (const wall of o.walls || ['n', 's', 'w', 'e']) {
        const [a, b] = spans[wall];
        for (let s = 0.05; s + w <= b - a - 0.05; s += 0.15) {
          const c = a + s + w / 2, pt = wall === 'n' ? [c, Z[1]] : wall === 's' ? [c, Z[3]] : wall === 'w' ? [Z[0], c] : [Z[2], c], dd = Math.hypot(pt[0] - x, pt[1] - y);
          if (dd <= (o.reach || 99)) cands.push([dd, wall, s]);
        }
      }
      cands.sort((p, q) => p[0] - q[0]);
      let kept = 0;
      for (const [, wall, s] of cands.slice(0, o.tries || 80)) {
        L.zone = zi;
        const p = onWall(L, Z, wall, s, spec, { gap: 0, z: o.base ? z : z - f.mn[2], role });
        let bad = clash(p, false, o.evict);
        // (never in the floor another piece keeps clear before it: the panel's 0.9 m)
        if (!bad && p.z0 < 2.0 && L.pieces.some((q) => q !== p && q.clear && rectHit(q.clear, p.rect))) bad = true;
        if (!bad && o.front) {
          // (the floor before it kept clear, o.front deep and o.width wide: nothing under 2 m stands there)
          const fr = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[wall], cx = (p.rect[0] + p.rect[2]) / 2, cy = (p.rect[1] + p.rect[3]) / 2, hw = Math.max(o.width || 0, wall === 'n' || wall === 's' ? p.rect[2] - p.rect[0] : p.rect[3] - p.rect[1]) / 2;
          const ex = wall === 'n' ? [cx - hw, p.rect[3], cx + hw, p.rect[3] + o.front] : wall === 's' ? [cx - hw, p.rect[1] - o.front, cx + hw, p.rect[1]] : wall === 'w' ? [p.rect[2], cy - hw, p.rect[2] + o.front, cy + hw] : [p.rect[0] - o.front, cy - hw, p.rect[0], cy + hw];
          if (ex[0] < Z[0] - 0.005 || ex[1] < Z[1] - 0.005 || ex[2] > Z[2] + 0.005 || ex[3] > Z[3] + 0.005) bad = true;
          else if (L.pieces.some((q) => q !== p && !q.flat && q.z0 < 2.0 && !(o.evict && o.evict(q)) && rectHit(q.rect, ex))) bad = true;
          else if ((plan.walls || []).some((wl) => rectHit([wl.x0, wl.y0, wl.x1, wl.y1], ex))) bad = true;
          else if (o.reach0 && !o.reach0(cx + fr[0] * 0.6, cy + fr[1] * 0.6)) bad = true;
          if (!bad) p.clear = ex;
        }
        if (!bad && o.evict) {
          // (the wall decor in its way taken down, with what stands on it)
          const gone = L.pieces.filter((q) => q !== p && o.evict(q) && q.z1 > p.z0 - 0.04 && p.z1 > q.z0 - 0.04 && rectHit(p.rect, q.rect, 0.05));
          p.gone = gone;
        }
        if (!bad && o.keep) { if (keeps(p)) return p; if (++kept >= 6) return null; continue; }
        if (!bad) return p;
        L.pieces.pop();
      }
      return null;
    };
    const svc = (fix, dims) => L.roll('services', jp ? 'jp' : 'us', fix, dims);
    const kindOf = (zi) => rooms[zi].kind;
    const kitchenZ = rooms.map((z, i) => i).filter((i) => kindOf(i) === 'kitchen');
    const frontR = rooms[0].rect;
    const gridPts = (Z, step, inset = 0) => {
      const w = Z[2] - Z[0] - 2 * inset, h = Z[3] - Z[1] - 2 * inset, nx = Math.max(1, Math.ceil(w / step - 1e-6)), ny = Math.max(1, Math.ceil(h / step - 1e-6)), out = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push([Z[0] + inset + (w * (i + 0.5)) / nx, Z[1] + inset + (h * (j + 0.5)) / ny]);
      return out;
    };

    // (a floor piece kept only when every target reached before it still is)
    // (the walkers' grid built once, each piece kept marked into it: I.grid's rule, 0.25 m round it)
    let g0 = null;
    const mark = (free, g, p) => {
      if (!p || p.z0 > 1.5 || p.flat || p.on) return;
      const rr = 0.25, st = g.step, [x0, y0, x1, y1] = p.rect;
      for (let j = Math.max(0, Math.floor((y0 - rr) / st)); j < Math.min(g.ny, Math.ceil((y1 + rr) / st)); j++)
        for (let i = Math.max(0, Math.floor((x0 - rr) / st)); i < Math.min(g.nx, Math.ceil((x1 + rr) / st)); i++) free[j * g.nx + i] = 0;
    };
    const reachAll = (p) => {
      if (!plan.doors || !plan.doors[0]) return () => true;
      const g = g0 || (g0 = I.grid(plan)), free = g.free.slice();
      mark(free, g, p);
      const f = I.flood(Object.assign({}, g, { free }), plan.doors[0]);
      return (t) => f(t.p[0], t.p[1], t.r || 0.2);
    };
    const keeps = (p) => {
      if (!p) return p;
      const ok = reachAll(p), was = reach0All.filter((t) => !ok(t));
      if (was.length) { L.pieces.splice(L.pieces.indexOf(p), 1); return null; }
      mark(g0 && g0.free, g0, p);
      // (the wall decor it takes the place of taken down, with what stands on it)
      const gone = p.gone || [];
      delete p.gone;
      if (gone.length) {
        const keep = L.pieces.filter((q) => !gone.includes(q) && !gone.includes(q.on));
        L.pieces.length = 0; L.pieces.push(...keep);
        // (a frame or two hung in what the wide one leaves, either side of the panel)
        for (const g of gone) for (let k = 0; k < 2; k++) { const fr = L.roll('walldecor', null, { kind: ['frame', 'clock'] }), ff = L.fp(fr); onWallNear(fr, g.zone || 0, (g.rect[0] + g.rect[2]) / 2, (g.rect[1] + g.rect[3]) / 2, 1.7 - (ff.mx[2] - ff.mn[2]) / 2, 'wall decor', { reach: 1.6 }); }
        L.zone = 0;
      }
      return p;
    };
    const reach0All = (() => { const ok = reachAll(null); return (plan.targets || []).filter((t) => ok(t)); })();
    // ---- the air -------------------------------------------------------------------------------
    // (the wallkit's decorative air conditioners: the plan's units stand for them)
    // (Japan's splits: the ones hung there kept, as many as the plan has; the rest give way to a frame)
    const nSplit = jp ? sv.units.filter((u) => u.kind === 'split').length : 0, oldAc = L.pieces.filter((p) => p.family === 'wallkit' && p.spec.kind === 'ac');
    const keptAc = oldAc.slice(0, nSplit);
    for (const q of oldAc.slice(nSplit)) {
      L.pieces.splice(L.pieces.indexOf(q), 1);
      const fr = L.roll('walldecor', null, { kind: ['frame', 'clock'] }), ff = L.fp(fr);
      onWallNear(fr, q.zone || 0, (q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2, 1.7 - (ff.mx[2] - ff.mn[2]) / 2, 'wall decor', { reach: 2.5 });
    }
    if (us) {
      const sk = old ? 'round' : H >= 3.4 && (['bar', 'cafe'].includes(r.recipe) || ['urban', 'socal'].includes(look)) && R() < 0.5 ? 'duct' : r.recipe === 'bank' || ['steakhouse', 'lounge', 'bistro'].includes(vid) ? 'slot' : 'diffuser';
      const face = R() < 0.6 ? 'cones' : 'plaque', rface = R() < 0.6 ? 'perf' : 'bar';
      // (one spec for each kind of piece, shared: the same model every time)
      const supSpec = sk === 'diffuser' ? svc({ kind: ['diffuser'], face: [face] }) : sk === 'slot' ? svc({ kind: ['slot'] }, { w: 1.5 }) : sk === 'round' ? svc({ kind: ['round'] }, { w: 0.4 }) : null, sup = () => supSpec;
      const retSpec = svc({ kind: ['return'], face: [rface] }, { d: 0.6 });
      const units = sv.units.filter((u) => u.kind === 'rtu');
      // (a return grille under each unit)
      for (const u of units) { if (ceil(retSpec, u.x, Math.min(u.y, frontR[3] - 0.5), 'return grille', SVC_RING, 0) || ceilFar(retSpec, u.x, u.y, 'return grille') || (place && ceilFar(svc({ kind: ['round'] }, { w: 0.25 }), u.x, u.y, 'return grille'))) got.returns++; /* (a closet's: a small round one) */ else got.missed.push('return'); }
      got.units = units.length;
      if (sk === 'duct') {
        // (an exposed spiral duct across each unit's zone, its drops down to round diffusers)
        for (const u of units) {
          const len = Math.max(1.8, Math.min(6, W / units.length - 0.8));
          if (ceil(svc({ kind: ['duct'] }, { w: len, d: 0.4, h: Math.min(0.9, H - 2.5) }), u.x, Math.min(frontR[3] - 0.6, u.y + 1.6), 'supply duct', SVC_RING, 0)) got.supplies++;
          else got.missed.push('duct');
        }
      } else {
        for (const [x, y] of gridPts(frontR, 3.6, 0.3)) {
          if (units.some((u) => Math.hypot(u.x - x, u.y - y) < 1.0) || !open(x, y)) continue;
          if (ceil(sup(), x, y, 'supply diffuser', SVC_SMALL, 0)) got.supplies++;
        }
      }
      // (a supply in each back room bigger than a closet; the kitchen's air made up by its hood's unit)
      let backSup = null;
      rooms.forEach((z, i) => {
        if (!i || (!['kitchen', 'stock', 'backroom', 'cellar', 'pressing', 'office', 'vault'].includes(z.kind) && !(place && !['restroom', 'closet', 'chase', 'hall'].includes(z.kind)))) return;
        const Z = z.rect, c = [(Z[0] + Z[2]) / 2, (Z[1] + Z[3]) / 2];
        if ((Z[2] - Z[0]) * (Z[3] - Z[1]) >= 5 && ceil(backSup || (backSup = svc({ kind: ['diffuser'], face: [face] })), c[0], c[1], 'supply diffuser', SVC_RING, i)) got.supplies++;
      });
    } else {
      // Japan: the cassettes in the ceiling, or the splits high on the side walls
      got.units = sv.units.length;
      let reuse = keptAc.length;
      got.splits = reuse;
      for (const u of sv.units) {
        if (u.kind === 'split' && reuse > 0) { reuse--; continue; }
        if (u.kind === 'cassette') { const cs = svc({ kind: ['cassette'] }, { w: 0.84 }); if (ceil(cs, u.x, u.y, 'air conditioner', SVC_WIDE, 0) || ceilFar(cs, u.x, u.y, 'air conditioner')) { got.cassettes++; continue; } } // (no room in the ceiling: one on a wall, and the other way about)
        const ac = L.roll('wallkit', 'jp-urban', { kind: ['ac'] }), f = L.fp(ac), h = f.mx[2] - f.mn[2];
        const p = onWallNear(ac, 0, u.wall === 'left' ? 0 : W, u.y, H - 0.15 - h, 'air conditioner', { walls: [u.wall === 'left' ? 'w' : 'e', 's', 'w', 'e'] });
        const inCeil = (cs) => ceilFar(cs, u.x, u.y, 'air conditioner') || (!place && [0.5, 0.35, 0.65].some((v) => ceil(cs, W / 2, rooms[0].rect[3] * v, 'air conditioner', SVC_WIDE, 0))); // (no wall for it: over the middle of the room)
        if (p) got.splits++; else if (u.kind === 'split' && inCeil(svc({ kind: ['cassette'] }, { w: 0.84 }))) got.cassettes++; else got.missed.push(u.kind);
      }
    }
    // the restrooms' exhaust fans
    const exSpec = svc({ kind: ['exhaust'] }, { w: 0.25 });
    rooms.forEach((z, i) => { if (z.kind === 'restroom') { const Z = z.rect; ceil(exSpec, (Z[0] + Z[2]) / 2, (Z[1] + Z[3]) / 2, 'exhaust fan', SVC_SMALL, i); } });

    // ---- life safety ---------------------------------------------------------------------------
    if (us && sv.sprinklered) {
      const dressy = ['steakhouse', 'lounge', 'bistro', 'italian'].includes(vid) || r.recipe === 'bank';
      const fin = old ? 'brass' : R() < 0.5 ? 'chrome' : 'white';
      const headFront = svc({ kind: ['sprinkler'], head: [dressy ? 'concealed' : 'pendent'], finish: [dressy ? 'white' : fin] }), headBack = svc({ kind: ['sprinkler'], head: ['pendent'], finish: ['chrome'] });
      rooms.forEach((z, i) => {
        if (z.kind === 'chase') return;
        // (closer than the 4.6 m the code allows, 3.4 in a kitchen's, so a head nudged round a light
        // still covers its share)
        const kitchen = z.kind === 'kitchen', step = kitchen ? 3.0 : 3.6;
        for (const [x, y] of gridPts(z.rect, step)) { if (!i && !open(x, y)) continue; if (ceil(i ? headBack : headFront, x, y, 'sprinkler', SVC_RING.slice(0, 25), i)) got.sprinklers++; else got.missed.push('sprinkler'); }
      });
    }
    {
      const smoke = svc({ kind: ['detector'], sense: ['smoke'] }), heat = svc({ kind: ['detector'], sense: ['heat'] });
      rooms.forEach((z, i) => {
        if (['chase', 'restroom', 'closet'].includes(z.kind)) return;
        for (const [x, y] of gridPts(z.rect, 9)) if ((i || open(x, y)) && ceil(z.kind === 'kitchen' ? heat : smoke, x, y, 'detector', SVC_RING, i)) got.detectors++;
      });
    }
    // (a house: its smoke detectors and its thermostat, none of a business's life safety, its panel
    // and water heater in the basement or the garage)
    if (r.recipe === 'home') {
      const t = svc({ kind: ['thermostat'], region: [jp ? 'jp' : 'us'] }), th = L.fp(t);
      onWallNear(t, 0, sv.kitchenRight ? W - 0.5 : 0.5, frontR[3] * 0.5, 1.3 - (th.mx[2] - th.mn[2]) / 2, 'thermostat', { keep: true, front: 0.6, tries: 60 });
      L.zone = 0;
      return got;
    }
    // (the exits: the front door, the back's)
    const exits = (plan.doors || []).filter((d) => (d.kind === 'front' || d.kind === 'back') && d.at);
    const inside = (d) => [d.at[0], d.wall === 'front' ? 0.3 : d.wall === 'back' ? r.D - 0.3 : d.at[1]];
    if (us) {
      const twin = svc({ kind: ['emergency'], em: ['twin'], region: ['us'] }), tf = L.fp(twin), zt = Math.min(2.4, H - 0.15 - (tf.mx[2] - tf.mn[2]));
      for (const d of exits) { const q = inside(d), zi = zoneAt(q[0], q[1]); if (zi >= 0 && onWallNear(twin, zi, q[0], q[1], zt, 'emergency light', { reach: 5 })) got.emergency++; }
      // (down a big room: one more for each 80 m2)
      const more = Math.floor(((frontR[2] - frontR[0]) * (frontR[3] - frontR[1])) / 80);
      for (let k = 0; k < more; k++) if (onWallNear(twin, 0, (W * (k + 0.5)) / more, frontR[3], zt, 'emergency light', { walls: ['w', 'e', 's'] })) got.emergency++;
    } else {
      const rnd = svc({ kind: ['emergency'], em: ['round'], region: ['jp'] });
      for (const [x, y] of gridPts(frontR, 7, 0.5)) if (open(x, y) && ceil(rnd, x, y, 'emergency light', SVC_RING, 0)) got.emergency++;
      for (const d of exits) if (d.kind === 'back') { const q = inside(d), zi = zoneAt(q[0], q[1] - 0.5); if (zi >= 0 && ceil(rnd, q[0], q[1] - 0.6, 'emergency light', SVC_RING, zi)) got.emergency++; }
    }
    // the thermostat (Japan's controller): the front room, toward the back, its top 1.2-1.37 m up
    {
      const t = svc({ kind: ['thermostat'], region: [jp ? 'jp' : 'us'] }), th = L.fp(t);
      onWallNear(t, 0, sv.kitchenRight ? W - 0.5 : 0.5, frontR[3], 1.3 - (th.mx[2] - th.mn[2]) / 2, 'thermostat', { keep: true, front: 0.6, tries: 60 });
    }
    // the fire alarm (US, sprinklered or a big room): a pull station within 1.5 m of each exit, its
    // handle 1.1-1.2 m up; horn/strobes 2.0 m up, one for every 100 m2 and one in the kitchen
    if (us && (sv.sprinklered || W * r.D >= 140)) {
      const pullSpec = svc({ kind: ['pull'] }), hsSpec = svc({ kind: ['hornstrobe'] });
      for (const d of exits) { const q = inside(d), zi = zoneAt(q[0], q[1]); if (zi >= 0) onWallNear(pullSpec, zi, q[0], q[1], 1.07, 'pull station', { keep: true, reach: 1.9, front: 0.5 }); }
      const n = Math.max(1, Math.round(((frontR[2] - frontR[0]) * (frontR[3] - frontR[1])) / 100));
      for (let k = 0; k < n; k++) onWallNear(hsSpec, 0, (W * (k + 0.5)) / n, frontR[3] * 0.6, 2.0, 'horn strobe', { walls: ['w', 'e', 's'] });
      for (const i of kitchenZ) { const Z = rooms[i].rect; onWallNear(hsSpec, i, (Z[0] + Z[2]) / 2, Z[1], 2.0, 'horn strobe'); }
    }
    // the extinguishers: one within reach of each exit (a back room's own counts), the class K within
    // 3 m of each hood (NFPA 10: 30 ft), its top under 1.5 m
    const ext = L.pieces.filter((p) => p.family === 'utility' && p.spec.kind === 'extinguisher');
    let extSpec = null;
    for (const d of exits) {
      const q = inside(d), zi = zoneAt(q[0], q[1]);
      if (zi < 0 || ext.some((p) => Math.hypot(p.x - q[0], p.y - q[1]) < 6)) continue;
      const p = onWallNear(extSpec || (extSpec = L.roll('utility', 'utility', { kind: ['extinguisher'] })), zi, q[0], q[1], 0, 'extinguisher', { keep: true, base: true, reach: 4, front: 0.5 });
      if (p) ext.push(p);
    }
    const hoods = L.pieces.filter((p) => p.role === 'hood');
    got.hoods = hoods.map((p) => ({ x: +((p.rect[0] + p.rect[2]) / 2).toFixed(3), y: +((p.rect[1] + p.rect[3]) / 2).toFixed(3) }));
    let kSpec = null;
    if (us) for (const hp of hoods) {
      const k = kSpec || (kSpec = svc({ kind: ['kclass'] })), kf = L.fp(k), c = [(hp.rect[0] + hp.rect[2]) / 2, (hp.rect[1] + hp.rect[3]) / 2];
      const zi = hp.zone;
      const p = onWallNear(k, zi, c[0], c[1], Math.max(0.1, 1.5 - (kf.mx[2] - kf.mn[2])), 'class K extinguisher', { keep: true, reach: 3.5, front: 0.45 });
      if (!p) got.missed.push('class K');
    }
    // ---- the panel and the water heater: on a back-of-house wall near the service (the closet's or the
    // utility corner's kept), 0.9 m clear before the panel and reachable ---------------------------------
    const backZ = rooms.map((z, i) => i).filter((i) => i && !['restroom', 'chase', 'hall'].includes(kindOf(i)));
    const order = (backZ.length ? backZ : [0]).sort((a, b) => { const d = (i) => { const Z = rooms[i].rect; return Math.hypot(Math.max(Z[0], Math.min(Z[2], sv.service.x)) - sv.service.x, Math.max(Z[1], Math.min(Z[3], sv.service.y)) - sv.service.y); }; return d(a) - d(b); });
    const isUtil = (p, k) => (p.family === 'utility' && p.spec.kind === k) || (k === 'panel' && p.family === 'panelbank');
    let panel = L.pieces.find((p) => p.role === 'electrical panel' || isUtil(p, 'panel'));
    if (!panel) {
      const g = g0 || (g0 = I.grid(plan)), reach = plan.doors && plan.doors[0] ? I.flood(g, plan.doors[0]) : null;
      // (the bank its size, else one panel alone where it will not fit)
      const pb = L.roll('panelbank', jp ? 'jp' : backZ.length && W * r.D >= 100 ? 'us' : 'small', null, { h: H }), pb1 = L.roll('panelbank', 'small', { disconnect: ['none'] }, { h: H });
      for (const [zi, spec] of [...order.map((zi) => [zi, pb]), ...order.map((zi) => [zi, pb1])]) {
        const Z = rooms[zi].rect, pbx = spec;
        panel = keeps(onWallNear(pbx, zi, Math.max(Z[0], Math.min(Z[2], sv.service.x)), Math.max(Z[1], Math.min(Z[3], sv.service.y)), 0, 'electrical panel', { base: true, front: 0.9, width: 0.76, tries: 200, evict: (q) => (q.role === 'wall decor' || q.family === 'walldecor') && !keptAc.includes(q), reach0: reach ? (x, y) => reach(x, y, 0.3) : null }));
        if (panel) break;
      }
    }
    if (panel) {
      const f = [Math.sin(panel.a), -Math.cos(panel.a)], c = [(panel.rect[0] + panel.rect[2]) / 2, (panel.rect[1] + panel.rect[3]) / 2], hd = Math.abs(f[0]) > 0.5 ? (panel.rect[2] - panel.rect[0]) / 2 : (panel.rect[3] - panel.rect[1]) / 2;
      got.panel = { x: +c[0].toFixed(3), y: +c[1].toFixed(3), front: [+(c[0] + f[0] * (hd + 0.45)).toFixed(3), +(c[1] + f[1] * (hd + 0.45)).toFixed(3)], zone: panel.zone };
    }
    let heater = L.pieces.find((p) => p.role === 'water heater' || isUtil(p, 'heater'));
    if (!heater && (kitchenZ.length || hoods.length || ['cleaners', 'laundromat'].includes(r.recipe))) {
      for (const zi of order) {
        const Z = rooms[zi].rect;
        if (kindOf(zi) === 'closet') continue;
        heater = keeps(onWallNear(L.roll('utility', 'utility', { kind: ['heater'] }), zi, Math.max(Z[0], Math.min(Z[2], sv.heater.x)), Math.max(Z[1], Math.min(Z[3], sv.heater.y)), 0, 'water heater', { base: true, front: 0.6 }));
        if (heater) { heater.svc = true; break; } // (the building's own, its services plan: not a back's utility corner)
      }
    }
    if (heater) got.heater = { x: +heater.x.toFixed(3), y: +heater.y.toFixed(3), fuel: sv.heater.fuel };
    L.zone = 0;
    return got;
  };
  // ---- the cellar ------------------------------------------------------------------------------
  // Under the back room the way down is in (wayDown: L.cellarZ), widened to take the whole flight
  // (or a hatch's ladder) and the landing at its foot: a concrete floor at z = -fh (the stair's own
  // floor-to-floor), foundation walls, the floor's underside overhead cut round the opening. Along
  // its walls the room's storage, out of the way of the flight and its landing (0.9 m clear): a
  // bar's kegs and its CO2 by the stairs, the rest boltless shelving of the trade's stock; a batten
  // overhead. INTERIORS_GUIDE.md 1.4. Its pieces are plan.cellar.pieces, not the ground floor's.
  const cellarOf = (L, plan, r) => {
    const way = plan.pieces.find((p) => (p.role === 'basement stairs' || p.role === 'cellar hatch') && p.hole);
    if (!way || !L.cellarZ) return null;
    const { W, D } = plan.room, fp = footprint(way.spec), fh = fp.sunk || way.spec.fh || 2.6;
    // (the flight's whole run below, from its own boxes; the landing past its foot)
    const run = fp.boxes.filter((b) => b.min[2] < -0.3).map((b) => rectOf(b.min, b.max, way.x, way.y, way.a));
    if (!run.length) return null;
    const yEnd = Math.max(...fp.boxes.map((b) => b.max[1])), xs = [Math.min(...fp.boxes.map((b) => b.min[0])), Math.max(...fp.boxes.map((b) => b.max[0]))];
    const land = rectOf([xs[0], yEnd, 0], [xs[1], yEnd + 0.9, 0], way.x, way.y, way.a);
    const hull = [...run, land, L.cellarZ];
    const E = 0.02, rc = [Math.max(E, Math.min(...hull.map((q) => q[0]))), Math.max(E, Math.min(...hull.map((q) => q[1]))), Math.min(W - E, Math.max(...hull.map((q) => q[2]))), Math.min(D - E, Math.max(...hull.map((q) => q[3])))].map((v) => +v.toFixed(3));
    const z = -fh, zone = way.zone || 0, R = F.rng((r.seed | 0) + 59), n0 = L.pieces.length, zl = L.zone;
    L.zone = zone;
    // (kept clear: the flight and its landing, 0.1 m round them)
    const keep = [...run, land].map((q) => [q[0] - 0.1, q[1] - 0.1, q[2] + 0.1, q[3] + 0.1]);
    const hit = (q, list) => list.some((k) => Math.min(q[2], k[2]) - Math.max(q[0], k[0]) > 0.01 && Math.min(q[3], k[3]) - Math.max(q[1], k[1]) > 0.01);
    const placed = [];
    const hr = Math.min(2.13, fh - 0.25 - 0.12);
    const bar = r.recipe === 'bar' || r.recipe === 'izakaya', food = ['restaurant', 'diner', 'cafe', 'bar'].includes(r.recipe);
    const goods = bar ? ['bottles', 'crates', 'boxes'] : food ? ['cans', 'sacks', 'pantry', 'boxes'] : ['boxes', 'mixed', 'crates'];
    // (each wall: from its start, the widest that fits clear of the way and of each other, its front
    // 0.8 m clear; a = the turn that puts its back to that wall)
    const walls = [['back', 0], ['front', Math.PI], ['left', Math.PI / 2], ['right', -Math.PI / 2]];
    const kegs = bar ? L.roll('cellar', r.region === 'jp' ? 'izakaya' : null, { kind: ['kegs'], layout: ['stack'] }, { w: 1.2 }) : null;
    let kegsDone = !kegs;
    for (const [wall, a] of walls) {
      const along = wall === 'back' || wall === 'front', lo = along ? rc[0] : rc[1], hi = along ? rc[2] : rc[3];
      for (let u = lo + 0.05; u < hi - 0.5; ) {
        let done = false;
        for (const w of [1.22, 0.92, 0.76]) {
          if (u + w > hi - 0.05) continue;
          const spec = !kegsDone ? kegs : L.roll('rack', null, { kind: ['boltless'], goods: [goods[Math.floor(R() * goods.length)]], finish: ['gray', 'black', 'green'] }, { w, d: 0.46, h: hr }), f = L.fp(spec);
          const fw = f.mx[0] - f.mn[0], fd = f.mx[1] - f.mn[1];
          if (fw > w + 0.3 || u + fw > hi - 0.05) continue;
          const c = u + fw / 2;
          const x = wall === 'back' || wall === 'front' ? c : wall === 'left' ? rc[0] + 0.03 + fd / 2 : rc[2] - 0.03 - fd / 2;
          const y = wall === 'back' ? rc[3] - 0.03 - fd / 2 : wall === 'front' ? rc[1] + 0.03 + fd / 2 : c;
          // (its centre at (x, y): the piece's origin set off by its own centre, turned)
          const dx = (f.mn[0] + f.mx[0]) / 2, dy = (f.mn[1] + f.mx[1]) / 2, px = x - (Math.cos(a) * dx - Math.sin(a) * dy), py = y - (Math.sin(a) * dx + Math.cos(a) * dy);
          const q = rectOf(f.mn, f.mx, px, py, a);
          // (its front strip: 0.8 m before it, kept clear of the way and of the others' boxes)
          const fr = wall === 'back' ? [q[0], q[1] - 0.8, q[2], q[1]] : wall === 'front' ? [q[0], q[3], q[2], q[3] + 0.8] : wall === 'left' ? [q[2], q[1], q[2] + 0.8, q[3]] : [q[0] - 0.8, q[1], q[0], q[3]];
          if (q[0] < rc[0] - 0.01 || q[2] > rc[2] + 0.01 || q[1] < rc[1] - 0.01 || q[3] > rc[3] + 0.01) continue;
          if (hit(q, keep) || hit(q, placed.map((t) => t.q)) || hit(fr, placed.map((t) => t.q)) || hit(fr, keep.slice(0, run.length)) || hit(q, placed.map((t) => t.fr))) continue;
          const p = L.put(spec, px, py, a, z, { role: !kegsDone ? 'cellar kegs' : 'cellar shelving' });
          placed.push({ q, fr });
          if (!kegsDone) { kegsDone = true; const co = L.roll('cellar', null, { kind: ['co2'] }), cf = L.fp(co), cw = cf.mx[0] - cf.mn[0]; if (u + fw + 0.1 + cw < hi - 0.05) { const c2 = u + fw + 0.1 + cw / 2, cd = cf.mx[1] - cf.mn[1]; const x2 = along ? c2 : wall === 'left' ? rc[0] + 0.03 + cd / 2 : rc[2] - 0.03 - cd / 2, y2 = along ? (wall === 'back' ? rc[3] - 0.03 - cd / 2 : rc[1] + 0.03 + cd / 2) : c2, q2 = rectOf(cf.mn, cf.mx, x2, y2, a); if (!hit(q2, keep) && !hit(q2, placed.map((t) => t.q))) { L.put(co, x2, y2, a, z, { role: 'cellar CO2' }); placed.push({ q: q2, fr: q2 }); u += 0.1 + cw; } } }
          void p;
          u += fw + 0.05; done = true; break;
        }
        if (!done) u += 0.2;
      }
    }
    // a batten overhead in the middle of the cellar, clear of the opening
    const lt = L.roll('light', null, F.lightFix('batten', 'utility')), lf = L.fp(lt), lh = lf.mx[2] - lf.mn[2];
    const lc = [(rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2];
    L.put(lt, lc[0], lc[1], rc[2] - rc[0] >= rc[3] - rc[1] ? 0 : Math.PI / 2, -0.25 - lh - lf.mn[2], { role: 'cellar light' });
    // and one over the landing at the way's foot, the flight lit from below (switched at the top),
    // when the batten is over 1.8 m off
    const lm = [(land[0] + land[2]) / 2, (land[1] + land[3]) / 2];
    if (Math.hypot(lm[0] - lc[0], lm[1] - lc[1]) > 1.8) {
      const l2 = L.roll('light', null, F.lightFix('batten', 'utility')), f2 = L.fp(l2);
      L.put(l2, lm[0], lm[1], land[2] - land[0] >= land[3] - land[1] ? 0 : Math.PI / 2, -0.25 - (f2.mx[2] - f2.mn[2]) - f2.mn[2], { role: 'cellar light' });
    }
    const pieces = L.pieces.splice(n0);
    L.zone = zl;
    return { rect: rc, z: +z.toFixed(3), zone, pieces };
  };
  const frontX = (door, dw, W) => { const own = door && door.x != null, m = dw / 2 + (own && door.w ? 0.06 : 0.3); return Math.max(m, Math.min(W - m, own ? door.x : W / 2)); };
  // a room with no back rooms: the door on its back wall is the building's own back door (room.backAt),
  // where nothing stands before it; true when it is. (elsewhere it stays a door kept shut)
  const backToBuilding = (doors, pieces, r) => {
    if (r.backAt == null || r.backPin !== 'no back zone') return false;
    const x = r.backAt, w = 0.9, box = [x - 0.55, r.D - 1.05, x + 0.55, r.D + 0.1];
    if (x < w / 2 + 0.06 || x > r.W - w / 2 - 0.06) return false;
    if (pieces.some((p) => !p.zone && !p.on && !p.flat && p.z0 < 2.1 && pieceRects(p).some((q) => rectHit(q, box)))) return false;
    let d = doors.find((q) => q.wall === 'back');
    if (!d) doors.push((d = { wall: 'back', w }));
    Object.assign(d, { x, w, kind: 'back' });
    d.at = [x, r.D];
    return true;
  };
  // I.fitDoors(plan, room): a saved room's doorways (js/room-bake.js) brought into line with the
  // building's, room as I.fromBuilding reads it now; the rest of the room as it was saved
  I.fitDoors = (plan, room) => {
    const f = plan.doors.find((d) => d.wall === 'front');
    if (f && room && room.door && room.door.x != null && Math.abs(room.W - plan.room.W) < 0.01) {
      const x = frontX(room.door, f.w, room.W);
      if (Math.abs(x - f.x) > 0.001 && Math.abs(x - f.x) < 0.7) {
        f.x = x;
        if (f.at) f.at = [x, f.at[1]];
        const mine = (plan.windows || []).filter((w) => w.wall === 'front'), now = (room.windows || []).filter((w) => w.wall === 'front');
        if (mine.length === now.length) mine.forEach((w, i) => { w.a = now[i].a; w.b = now[i].b; });
      }
    }
    const b = plan.doors.find((d) => d.wall === 'back');
    if (!b || b.kind !== 'back') backToBuilding(plan.doors, plan.pieces, plan.room);
    return plan;
  };
  // A place of js/venue-defs.js (VENUE_ENGINE_PLAN.md) in room r (I.plan's, its doors, windows and services
  // worked out): carved, furnished and checked by js/venue-furnish.js, then its services put in as any
  // room's. room.near: the cards of the places round it (js/venue-check.js K.card), to be unlike. null: it
  // can't be built there without breaking a rule.
  // a lay-in ceiling over a room lit by troffers (plan.grid: where its bars start, room x and y; js/furnish.js
  // F.wearShader draws them every 0.6 m): the troffers and the vents 0.6 m across slid a hand or two so their
  // edges lie on the bars, wherever that hits nothing else up there. None in a tall shed or a big box
  const layIn = (plan) => {
    const { H, recipe } = plan.room, G = 0.6, up = plan.pieces.filter((p) => p.rect && !p.on && p.z1 > H - 0.35);
    const lay = up.filter((p) => p.z1 > H - 0.02 && ((p.family === 'light' && p.spec.kind === 'troffer') || (p.family !== 'light' && /^(diffuser|return)$/.test(p.spec.kind || '') && [p.rect[2] - p.rect[0], p.rect[3] - p.rect[1]].every((s) => Math.abs(s / G - Math.round(s / G)) < 0.08))));
    const first = lay.find((p) => p.family === 'light');
    if (!first || H > 4.3 || recipe === 'bigbox' || recipe === 'home' || plan.pieces.some((p) => p.role === 'airplane bay')) return; // (a hangar, however low, is a shed)
    // (a troffer comes in two sizes, one tile or two: each made the nearer one, one where two won't go)
    const near = (q, r) => { const m = lay.includes(q) ? 0.45 : -0.001; return q.rect[0] < r[2] + m && q.rect[2] > r[0] - m && q.rect[1] < r[3] + m && q.rect[3] > r[1] - m; }; // (a tile between any two of them)
    const sized = new Map(), size = (p, w) => {
      const k = JSON.stringify(p.spec) + w; if (!sized.has(k)) sized.set(k, Object.assign({}, p.spec, { w, d: G }));
      const c = [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2], turned = Math.abs(Math.sin(p.a)) > 0.5, hw = (turned ? G : w) / 2, hd = (turned ? w : G) / 2;
      return { spec: sized.get(k), rect: [c[0] - hw, c[1] - hd, c[0] + hw, c[1] + hd] };
    };
    for (const p of lay) if (p.family === 'light' && Math.abs(Math.sin(2 * p.a)) < 0.01) {
      const hit = (r) => up.some((q) => q !== p && near(q, r));
      let q = size(p, p.spec.w < 0.9 ? G : 2 * G); if (hit(q.rect)) q = size(p, G); Object.assign(p, q);
    }
    const g = [first.rect[0], first.rect[1]].map((v, k) => { const s = first.rect[k + 2] - v, m = v + (s - G * Math.round(s / G)) / 2; return m - G * Math.floor(m / G); });
    for (const p of lay) {
      const w = p.rect[2] - p.rect[0], d = p.rect[3] - p.rect[1], mv = [p.rect[0] + w / 2, p.rect[1] + d / 2].map((c, k) => { const s = G * Math.round((k ? d : w) / G), a = c - s / 2 - g[k]; return G * Math.round(a / G) - a; });
      if (Math.abs(mv[0]) + Math.abs(mv[1]) < 1e-4) continue;
      const Z = plan.rooms[p.zone || 0].rect, area = p.area && (plan.areas || []).find((a) => a.id === p.area), A = area ? area.rect : Z;
      const ok = (r, gap) => r[0] > A[0] + 0.02 && r[1] > A[1] + 0.02 && r[2] < A[2] - 0.02 && r[3] < A[3] - 0.02 && !(plan.walls || []).some((q) => q.x0 < r[2] && q.x1 > r[0] && q.y0 < r[3] && q.y1 > r[1]) && !up.some((q) => q !== p && (gap || !lay.includes(q)) && near(q, r)) && (gap || !lay.some((q) => q !== p && q.rect[0] < r[2] - 0.001 && q.rect[2] > r[0] + 0.001 && q.rect[1] < r[3] - 0.001 && q.rect[3] > r[1] + 0.001));
      // (the nearest crossing first, else the ones either side of it)
      const n = (k) => [mv[k], mv[k] + (mv[k] > 0 ? -G : G)], t = [];
      for (const x of n(0)) for (const y of n(1)) t.push([Math.hypot(x, y), x, y]);
      t.sort((a, b) => a[0] - b[0]); const by = (gap) => t.find(([, x, y]) => ok([p.rect[0] + x, p.rect[1] + y, p.rect[2] + x, p.rect[3] + y], gap)), to = by(true) || by(false);
      if (to) { p.x += to[1]; p.y += to[2]; p.rect = [p.rect[0] + to[1], p.rect[1] + to[2], p.rect[2] + to[1], p.rect[3] + to[2]]; }
    }
    plan.grid = g.map((v) => +v.toFixed(4));
  };
  I.layIn = layIn;
  const placeRoom = (room, r, id) => {
    const V = MB.venueFurnish, def = (MB.venueDefs || {})[id], region = r.region === 'jp' ? 'jp' : 'us', d0 = r.doors[0];
    if (!V || !def) return null;
    const out = V.build(def, { W: r.W, D: r.D, region, door: { x: d0.x, w: d0.w }, windows: r.windows, backAt: r.backAt != null ? r.backAt : null, ...(r.bays ? { bays: r.bays } : {}) }, { seed: (r.seed | 0) + 1, look: I.lookOfRoom(r), H: r.H, near: room.near || [], ...(room.mood ? { mood: room.mood } : {}) });
    if (!out || out.wrong.length) return null;
    const L = out.L, q = out.room;
    for (const k of ['backAt', 'freestanding', 'slab', 'frame', 'leaf', 'bays', 'edits', 'mood', 'services']) if (r[k] != null) q[k] = r[k];
    Object.assign(q, { venue: r.venue, ...(r.recipe === 'bar' ? { barStyle: r.venue } : {}), seed: r.seed | 0, food: out.areas.some((a) => a.kind === 'kitchen') });
    Object.assign(out.doors[0], { leaves: d0.leaves, open: d0.open, glass: d0.glass, top: d0.top });
    for (const d of out.doors) if (d.kind === 'bay') d.look = ((r.bays || []).find((b) => Math.abs(b.x - d.x) < 0.05) || {}).look || 'rollup';
    out.transom = r.transom || null; out.accent = null; out.scheme = null;
    // (its hoods where its ranges are: what the outside shows over them, K.servicesOf)
    const mid = (p) => ({ x: +((p.rect[0] + p.rect[2]) / 2).toFixed(3), y: +((p.rect[1] + p.rect[3]) / 2).toFixed(3) }), hoods = out.pieces.filter((p) => p.role === 'hood').map(mid);
    // (and its walk-in: the condensing unit outside)
    const wk = out.pieces.find((p) => p.role === 'walk-in');
    q.services = Object.assign({}, r.services, { hoods, walkin: wk ? Object.assign(mid(wk), { w: +(wk.rect[2] - wk.rect[0]).toFixed(3), d: +(wk.rect[3] - wk.rect[1]).toFixed(3) }) : null, heater: Object.assign({}, r.services.heater, { fuel: hoods.length ? 'gas' : 'electric' }) });
    out.services = services(L, out);
    layIn(out);
    if (out.services.heater) q.services.heater = Object.assign({}, out.services.heater, { fuel: q.services.heater.fuel });
    out.card = MB.venueCheck.card(out, def);
    I.editRoom(L, out, room.edits);
    return out;
  };
  I.plan = (room) => {
    const R = F.rng((room.seed | 0) + 7);
    const fr = FRONTS[room.recipe] || FRONTS.shop, rr = F.rng((room.seed | 0) + 3);
    const r = Object.assign({ H: 3.2 }, room);
    // (a bar that serves food, INTERIORS_GUIDE.md 2: a pub, a bar and grill; most bigger US bars, never
    // a small one; Japan's izakaya are a trade of their own)
    // (its style chosen first: a sports bar has a kitchen, a dive none)
    // (an izakaya is Japan's)
    if (r.recipe === 'izakaya') r.region = 'jp';
    // (the venue's kind, I.venueOf: named by the room or rolled once from its seed; barStyle its old
    // name, kept the same)
    if (I.VENUES[r.recipe]) { r.venue = I.venueOf(r); if (r.recipe === 'bar') r.barStyle = r.venue; }
    // (fast food stands on a slab: no basement, I.fromBuilding's room.slab)
    if (r.recipe === 'restaurant' && r.venue === 'fastfood') r.slab = true;
    if (r.recipe === 'bar' && r.food === undefined) {
      r.food = K.barFood(r);
    }
    // the front door: the trade's kind (a pair of glass doors, one, or automatic sliders), its width
    // from the building when it has one; kept 0.3 m inside the wall's ends (the building's own is where
    // the building has it, frontX: a room's doorway a step along from the building's shows the ground
    // and the wall between the two)
    const leaves = room.door && room.door.leaves ? room.door.leaves : fr.leaves === 'either' ? (rr() < 0.5 ? 1 : 2) : fr.leaves;
    const dw = room.door && room.door.w ? room.door.w : leaves === 2 ? 1.8 : 0.95;
    const dx = frontX(room.door, dw, r.W);
    r.doors = [{ wall: 'front', kind: 'front', x: dx, w: dw, leaves: dw >= 1.5 ? 2 : 1, open: (room.door && room.door.open) || fr.open, glass: !fr.solid, top: (room.door && room.door.top) || 2.2 }];
    // the building's services (K.servicesPlan, INTERIORS_GUIDE.md 1.8): the building's own (I.fromBuilding,
    // the plan its roof and walls are drawn from), else planned here from the room's seed
    r.services = room.services || K.servicesPlan(Object.assign({}, r, { door: { x: dx } }));
    // windows: shopfront glass either side of the door (and a transom over it), the trade's sill;
    // the side walls glazed toward the front for a diner or a cafe
    const head = Math.min(r.H - 0.35, 2.6);
    // (a building's own openings when it has them: the room in the city, js/interiors-live.js)
    if (Array.isArray(room.windows)) { r.windows = room.windows; r.transom = room.transom || null; }
    else {
      r.windows = [[0.3, dx - dw / 2 - 0.15], [dx + dw / 2 + 0.15, r.W - 0.3]].filter(([a, b]) => b - a > 0.5).map(([a, b]) => ({ wall: 'front', a, b, sill: fr.sill, head }));
      r.transom = { z0: 2.25, z1: head };
      // (a house: a window 0.9-1.2 m wide in the middle of each stretch of front wall, no transom)
      if (fr.solid) { r.windows = r.windows.filter((w) => w.b - w.a >= 1.2).map((w) => { const c = (w.a + w.b) / 2, hw = Math.min(0.6, (w.b - w.a) / 2 - 0.3); return Object.assign(w, { a: +(c - hw).toFixed(3), b: +(c + hw).toFixed(3), head: Math.min(head, 2.1) }); }); r.transom = null; }
      if (fr.side) for (const wall of ['left', 'right']) { const b = Math.min(r.D * 0.45, 4.6); if (b - 0.5 > 0.8) r.windows.push({ wall, a: 0.5, b, sill: 0.95, head }); }
    }
    // (a place made with tools/venue.mjs: the builder's, js/venue-furnish.js; the odd space it can't
    // be built in is another kind of bar, or the older kind it replaced, its kitchen's services with it)
    const place = K.placeOf(r.recipe, r.venue);
    // (a works: another floor plan where one won't go in, and failing them all a plain warehouse behind the same doors)
    if (r.recipe === 'works') {
      for (let k = 0; place && k < 4; k++) { const s = { seed: (room.seed | 0) + k * 1009 }, got = placeRoom(Object.assign({}, room, s), Object.assign({}, r, s), place.place); if (got) return got; }
      return I.plan(Object.assign({}, room, { recipe: 'civic', venue: 'warehouse', bays: undefined, edits: undefined, services: undefined, windows: (r.windows || []).filter((w) => !w.overhead) }));
    }
    if (place && place.replaces) {
      const got = placeRoom(room, r, place.place); if (got) return got;
      // (the building's own services stay where the outside has them; with none given, all worked out anew
      // for the older kind; and no side window into its back rooms, as I.fromBuilding leaves them out)
      const was = Object.assign({}, r, { venue: place.replaces, door: { x: dx } }), sv = room.services ? K.servicesPlan(was) : null, bw = backZone(was);
      return I.plan(Object.assign({}, room, { venue: place.replaces, services: sv ? Object.assign({}, r.services, { hoods: sv.hoods, heater: sv.heater, walkin: sv.walkin }) : undefined }, bw && room.windows ? { windows: room.windows.filter((w) => w.wall === 'front' || w.b <= bw.Df - 0.15) } : {}));
    }
    // (a pharmacy stays one: the older kind, its pickup window where the lane outside has it)
    if (place) return placeRoom(room, r, place.place) || I.plan(Object.assign({}, room, { barStyle: undefined, venue: K.samePharmacy(r.venue, 'pharmacy') ? 'pharmacy' : I.venueOf(Object.assign({}, r, { venue: undefined, barStyle: undefined, noPlace: true })) }));
    // the back zone, when there is room for one: the front recipe lays out the room before the
    // partition (its D the partition's), then the back rooms behind it
    const bz = backZone(r);
    // (a room too shallow for back rooms: the building's back door has none to open into)
    if (!bz && r.backAt != null) r.backPin = 'no back zone';
    // (side windows stop short of the partition: none open into a back room)
    if (bz) r.windows = r.windows.filter((w) => (w.wall !== 'left' && w.wall !== 'right') || w.b <= bz.Df - 0.1);
    // the front room's layout: each scheme the trade has (I.SCHEMES: a bar along a side wall, across
    // the back, an L or an island) and, in a small venue with no back zone, a restroom in either back
    // corner or none; each candidate laid out on its own, scored (seats, problems, pieces lost to the
    // restroom, bare walls), one of the best kept (by the room's seed, so rooms vary)
    const front = bz ? Object.assign({}, r, { D: bz.Df, hasBack: true, backD: bz.Db }) : r;
    // (planned again after a room came out without the trade's must-haves: that candidate skipped,
    // the restroom it had kept if any other candidate keeps it too)
    const skip = room._skip || [], cands0 = candidates(r, bz);
    let cands = cands0.filter((c) => !skip.includes(c.scheme + '|' + c.wc));
    if (room._wc && cands.some((c) => c.wc === room._wc)) cands = cands.filter((c) => c.wc === room._wc);
    if (!cands.length) cands.push(cands0[0]);
    let pc = cands[0], scores = null;
    if (cands.length > 1) {
      scores = cands.map((c) => ({ c, s: tryLayout(r, front, c) }));
      // (the kind's rolled scheme whenever it fits at all: the one behind it only when it does not)
      const vr = I.venue(r);
      // (and seats the room near as well as the kind's own does: a sushi bar's counter alone is for a
      // small room, not a big one left bare)
      if (r.recipe === 'restaurant' && vr && vr.schemes && !r.schemes) {
        const own = scores.filter((o) => o.c.scheme === cands[0].scheme && o.s > -500), base = scores.filter((o) => o.c.scheme !== cands[0].scheme && o.s > -500);
        const ob = Math.max(...own.map((o) => o.s)), bb = Math.max(...base.map((o) => o.s));
        if (own.length && (!base.length || ob >= bb - Math.max(3, 0.1 * Math.abs(bb)))) scores = own;
        else if (base.length) scores = base;
      }
      const best = Math.max(...scores.map((o) => o.s));
      const near = scores.filter((o) => o.s > -500 && o.s >= best - Math.max(2, 0.2 * Math.abs(best)));
      // (a bar's pick salted by its kind: a pub and a tavern of one seed are not one plan,
      // VENUE_FIXTURES_PLAN.md 2)
      const salt = r.recipe === 'bar' && vr ? [...vr.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) : 0;
      if (near.length) pc = near[Math.floor(F.rng((((room.seed | 0) + 13) ^ salt) >>> 0)() * near.length)].c;
      else pc = scores.find((o) => o.s === best).c;
    }
    const L = Layout(r);
    const lay = layOut(L, r, front, pc, R);
    // (nothing fits: the trade's own scheme, which always does, with no restroom in a corner; an
    // izakaya's each fit only some widths: the best of all of them)
    if (!lay) {
      if (room._fallback) throw new Error(`interiors: no layout for a ${r.recipe} ${r.W} x ${r.D}`);
      const vn0 = I.venue(r);
      return I.plan(Object.assign({}, room, { schemes: r.recipe === 'izakaya' ? I.SCHEMES.izakaya.slice() : [r.recipe === 'restaurant' && vn0 && vn0.schemes ? vn0.schemes[0] : (I.SCHEMES[r.recipe] || [null])[0]], wc: false, _fallback: true }));
    }
    const extra = lay.extra, wc = lay.wc;
    const back = bz ? (extra.vault ? bankBack : backRooms)(L, r, bz, extra, R) : null;
    // (no back zone after all: planned again from scratch as one room, the same as a shallow one)
    if (bz && !back) return I.plan(Object.assign({}, room, { back: false }));
    // (an antiques shop's back room: a piece waiting its turn never stands through another)
    if (L.antique) for (const q of L.pieces.filter((o) => o.zone && o.family === 'casegoods')) if (L.pieces.some((o) => o !== q && o.zone === q.zone && !o.on && !o.flat && Math.min(o.rect[2], q.rect[2]) - Math.max(o.rect[0], q.rect[0]) > 0.01 && Math.min(o.rect[3], q.rect[3]) - Math.max(o.rect[1], q.rect[1]) > 0.01 && o.z0 < q.z1)) L.pieces.splice(L.pieces.indexOf(q), 1);
    const ex2 = extra;
    const lib = MB.furnishMaterials.lib, fm = ex2.floor ? `floor.${ex2.floor.pattern}.${Math.max(0, 'abcdefgh'.indexOf(ex2.floor.colorway))}` : null;
    const floorMat = fm && lib[fm] ? fm : fm ? `floor.${ex2.floor.pattern}.0` : null;
    const rooms = [{ id: 'front', kind: 'front', rect: [0, 0, r.W, back ? bz.Df : r.D], floorMat }, ...(back ? back.rooms : wc ? wc.rooms : [])];
    const doors = back ? [...r.doors, ...back.doors] : [...r.doors, ...(wc ? wc.doors : []), ...(ex2.doors || []).filter((d) => !wc || d.wall !== 'back' || d.x + d.w / 2 < wc.rect[0] - 0.1 || d.x - d.w / 2 > wc.rect[2] + 0.1)];
    // (rooms the recipe set into the front room, a pharmacy's dispensary: their walls after the
    // others, their doors' walls renumbered, their pieces in their own zones)
    let walls0 = back ? back.walls : wc ? wc.walls : [];
    if (ex2.inset) {
      const base = walls0.length;
      walls0 = [...walls0, ...ex2.inset.walls];
      rooms.push(...ex2.inset.rooms);
      doors.push(...ex2.inset.doors.map((d) => Object.assign({}, d, { wi: d.wi + base })));
      for (const p of ex2.inset.pieces) { const zi = rooms.findIndex((z) => z.id === p.inRoom); if (zi > 0) p.zone = zi; }
    }
    // (no back rooms: the staff's back door the building's own, where the layout leaves it clear)
    if (!bz) backToBuilding(doors, L.pieces, r);
    exitSigns(L, r, doors, rooms);
    // (a door into a hall hinged at the end nearer the hall's own end: open, its leaf folds back
    // against that wall, not across the hall; the leaf's side, d.hinge)
    for (const d of doors) {
      if (d.wall !== 'inner' || d.leaf || d.hinge) continue;
      const w = walls0[d.wi];
      if (!w || w.x1 - w.x0 < w.y1 - w.y0) continue;
      const sg = d.swing || 1, py = sg > 0 ? w.y1 + 0.3 : w.y0 - 0.3, z = rooms.find((q) => q.kind === 'hall' && d.x > q.rect[0] && d.x < q.rect[2] && py > q.rect[1] && py < q.rect[3]);
      if (z && z.rect[2] - (d.x + d.w / 2) < d.x - d.w / 2 - z.rect[0] - 0.05) d.hinge = 'end';
    }
    const out = { room: r, rooms, walls: walls0, pieces: L.pieces, doors, windows: r.windows, transom: r.transom, floor: ex2.floor, floorMat, wall: ex2.wall, accent: ex2.accent === false ? null : ex2.accent || I.rollAccent(r), scheme: pc.scheme || null, vestibule: ex2.vestibule || null, targets: [...(ex2.targets || []), ...(back ? back.targets : wc ? wc.targets : [])] };
    if (scores) out.schemes = scores.map((o) => ({ scheme: o.c.scheme, wc: o.c.wc, score: +o.s.toFixed(2) }));
    // each door's middle (the room's frame: x, y)
    for (const d of out.doors) d.at = doorMid(out, d);
    // (the partition's doors kept clear on the dining room's side: a piece the front recipe stood
    // against its back wall before it knew where the back zone's doors would fall, a restroom pair's
    // second door, taken out with what stands on it)
    if (back) {
      const gone = new Set();
      for (const d of out.doors) {
        if (d.wall !== 'inner' || d.kind !== 'restroom' || sideways(out, d) || Math.abs(out.walls[d.wi].y0 - bz.Df) > 0.05) continue;
        const r0 = [d.x - d.w / 2 - 0.05, bz.Df - 0.9, d.x + d.w / 2 + 0.05, bz.Df];
        for (const p of L.pieces) if (!p.zone && !p.on && !p.flat && p.z0 < 1.6 && pieceRects(p).some((q) => rectHit(q, r0))) gone.add(p);
      }
      if (gone.size) { out.cleared = [...gone].map((p) => p.role); const kept = L.pieces.filter((p) => !gone.has(p) && !gone.has(p.on)); L.pieces.length = 0; L.pieces.push(...kept); }
    }
    // (the bare walls filled last, when every door and target is known)
    // (the staff's floor behind the counters: plan.staff, rects)
    out.staff = ex2.staff || [];
    if (ex2.fill) ex2.fill.staff = out.staff;
    // (a door between rooms swings back against the side wall nearer it, not out across the way in:
    // hinged at its high end where that wall is that way and nothing stands in the swing)
    for (const d of out.doors) {
      if (d.wall !== 'inner' || d.hinge || d.leaf || d.fixed || d.open === 'slide' || (d.leaves || 1) > 1 || d.kind === 'restroom' || sideways(out, d)) continue;
      const z = out.rooms[I.doorZone(out, d)], Z = z && z.rect;
      if (!Z || Z[2] - d.x - d.w / 2 > d.x - d.w / 2 - Z[0] - 0.3) continue;
      const n0 = I.problems(out).length;
      d.hinge = 'end';
      if (I.problems(out).length > n0) delete d.hinge;
    }
    doorSigns(L, out);
    lightRoom(L, out, ex2.fill, R);
    fillRoom(L, out, ex2.fill);
    fillOpen(L, out);
    out.rooms.forEach((z, zi) => { if (zi && (/^(stock|backroom|cellar)$/.test(z.kind) || /^(stock|backroom|cellar)$/.test(z.id))) fillOpen(L, out, zi); });
    // (the trade's must-haves, once the walls are filled: else the next best layout)
    const ok = MUST[r.recipe];
    if (ok && cands.length > 1 && !ok(out)) return I.plan(Object.assign({}, room, { _skip: [...skip, pc.scheme + '|' + pc.wc], _wc: room._wc || pc.wc }));
    // (a storefront office with a fault, or without what it cannot do without: one wish fewer)
    if (r.recipe === 'office' && /^(realtor|tax)$/.test(I.venueOf(r)) && (room._drop || 0) < 6 && (I.tierLacks(out).length || I.problems(out).length)) return I.plan(Object.assign({}, room, { _drop: (room._drop || 0) + 1 }));
    if (HOUSE[r.recipe]) drinks(L, out, r);
    // (the building's services, once the room is final)
    out.services = services(L, out);
    layIn(out);
    // (the room's pieces named, and the hand edits made over them: I.editRoom)
    I.editRoom(L, out, room.edits);
    // (the cellar under the back room the way down is in)
    const cel = cellarOf(L, out, r);
    if (cel) out.cellar = cel;
    return out;
  };

  // ---- what the guests are drinking ----------------------------------------------------------------
  // A glass before some of a bar's seats, a cup before some of a cafe's: whatever top the seat faces, the drink
  // a hand's width in from its edge and to the right. By the kind of place (the first is the commonest); four
  // or five models a room, repeated. Rolled on their own: nothing else of the room moves
  const HOUSE = {
    bar: { dive: ['pint', 'tumbler', 'pint'], pub: ['pint', 'pint', 'tumbler'], tavern: ['pint', 'tumbler', 'pint'], sports: ['pint', 'pint', 'stein'], lounge: ['cocktail', 'tumbler', 'cocktail'], cocktail: ['cocktail', 'tumbler', 'cocktail'], beerhall: ['stein', 'stein', 'pint'], taproom: ['pint'], snack: ['tumbler', 'cocktail'], counter: ['stein', 'tumbler'], tachinomi: ['stein', 'stein', 'tumbler'], any: ['pint', 'tumbler', 'cocktail'] },
    izakaya: { any: ['stein', 'stein', 'tumbler'] },
    cafe: { icecream: [], any: ['coffee'] },
  };
  const drinks = (L, out, r) => {
    const set = HOUSE[r.recipe], vid = I.venueOf(r), list = set[vid] || set.any; if (!list.length) return;
    const xr = F.rng(((r.seed | 0) + 211) >>> 0), n0 = L.n, share = r.recipe === 'cafe' ? 0.4 : 0.5, made = []; L.n += 8200;
    for (let i = 0; i < (r.recipe === 'cafe' ? 4 : 5); i++) made.push(L.roll('tradefix', 'drinks', { kind: [list[i % list.length]] }));
    const nuts = r.recipe === 'bar' ? L.roll('tradefix', 'drinks', { kind: ['nuts'] }) : null, tops = L.pieces.filter((p) => !p.zone && p.surfaces && p.surfaces.length && !p.on);
    for (const s of L.pieces.filter((p) => !p.zone && p.seats && p.seats.length)) for (const q of s.seats) {
      const go = xr() < share, pick2 = Math.floor(xr() * made.length), bowl = xr() < 0.14, spin = xr(); if (!go) continue;
      let [fx, fy] = q.facing; const spot = (sp, side, deep) => {
        const f = L.fp(sp), rad = Math.max(f.mx[0] - f.mn[0], f.mx[1] - f.mn[1]) / 2;
        for (const t of tops) for (const e of t.surfaces) {
          if (!e.rect || e.z < q.p[2] - 0.05 || e.z > q.p[2] + 0.5) continue;
          let t0 = -1; for (let u = 0.15; u <= 0.85; u += 0.03) { const x = q.p[0] + fx * u, y = q.p[1] + fy * u; if (x > e.rect[0] && x < e.rect[2] && y > e.rect[1] && y < e.rect[3]) { t0 = u; break; } }
          if (t0 < 0) continue;
          for (const [a, b] of [[side, deep], [-side, deep], [side * 0.5, deep + 0.1], [0, deep]]) {
            const x = q.p[0] + fx * (t0 + b) - fy * a, y = q.p[1] + fy * (t0 + b) + fx * a, box = [x - rad, y - rad, x + rad, y + rad];
            if (box[0] < e.rect[0] + 0.005 || box[2] > e.rect[2] - 0.005 || box[1] < e.rect[1] + 0.005 || box[3] > e.rect[3] - 0.005) continue;
            if (L.pieces.some((p) => p !== t && !p.flat && p.z1 > e.z + 0.002 && p.z0 < e.z + 0.17 && pieceRects(p).some((o) => o[0] < box[2] + 0.012 && o[2] > box[0] - 0.012 && o[1] < box[3] + 0.012 && o[3] > box[1] - 0.012))) continue;
            return [t, e.z, x, y];
          }
        }
        return null;
      };
      const set1 = (sp, at, role) => { const f = L.fp(sp), a = spin * Math.PI * 2, c = toRoom([(f.mn[0] + f.mx[0]) / 2, (f.mn[1] + f.mx[1]) / 2], 0, 0, a); L.put(sp, at[2] - c[0], at[3] - c[1], a, at[1], { role, on: at[0], group: at[0].group }); };
      let at = spot(made[pick2], 0.12, 0.13);
      // (a bench with no back is sat on either way)
      if (!at && s.spec.kind === 'bench') { fx = -fx; fy = -fy; at = spot(made[pick2], 0.12, 0.13); }
      if (!at) continue; set1(made[pick2], at, r.recipe === 'cafe' ? 'cup of coffee' : 'drink');
      if (bowl && nuts) { const b = spot(nuts, -0.1, 0.2); if (b) set1(nuts, b, 'bowl of nuts'); }
    }
    L.n = n0;
  };

  // ---- edits by hand (the interior designer, js/interiors-live.js) --------------------------------
  // Each piece gets a key, its role (or family) and its count among those: 'stool#3'; the same room
  // names its pieces the same every time. edits (the building's b.interior.edits): one per piece,
  // {key, x, y, a, z?, spec?} where it stands now and what it is (spec: the whole catalog spec),
  // {key, del: true} taken out, or {key: 'add#n', add: true, spec, x, y, a, z} brought in from the
  // catalog. What stands on a piece (p.on: a lamp on a table, glasses on a bar) goes with it, moved
  // and turned the same; an edit whose piece the layout no longer has is skipped.
  I.pieceKeys = (pieces) => {
    const n = {};
    for (const p of pieces) { const b = p.role || p.family; n[b] = (n[b] || 0) + 1; p.key = b + '#' + n[b]; }
  };
  I.editRoom = (L, out, edits) => {
    I.pieceKeys(L.pieces);
    if (!Array.isArray(edits) || !edits.length) return;
    const P = L.pieces, valid = (s) => s && F.families[s.family] && !F.problems(s).length;
    // (the piece put again: what L.put works out from its spec and place, the rest of it kept)
    const reput = (p, spec, x, y, a, z) => {
      const q = L.put(spec, x, y, a, z, { group: p.group, role: p.role, on: p.on, atWindow: p.atWindow });
      P.pop();
      for (const k in p) if (!(k in q)) q[k] = p[k];
      q.zone = p.zone; q.key = p.key; q.edited = true;
      return q;
    };
    for (const e of edits) {
      if (!e || !e.key) continue;
      if (e.add) {
        if (!valid(e.spec)) continue;
        const z = (out.rooms || []).findIndex((Z) => e.x >= Z.rect[0] && e.x <= Z.rect[2] && e.y >= Z.rect[1] && e.y <= Z.rect[3]);
        const q = L.put(e.spec, +e.x || 0, +e.y || 0, +e.a || 0, +e.z || 0, { role: 'added' });
        q.zone = Math.max(0, z); q.key = e.key; q.edited = true;
        continue;
      }
      const i = P.findIndex((p) => p.key === e.key);
      if (i < 0) continue;
      const p = P[i];
      // (p and all that stands on it, and on that)
      const kin = new Set([p]);
      for (let k = 0; k < 3; k++) for (const q of P) if (q.on && kin.has(q.on)) kin.add(q);
      if (e.del) { const kept = P.filter((q) => !kin.has(q)); P.length = 0; P.push(...kept); continue; }
      const spec = valid(e.spec) ? e.spec : p.spec, x = e.x != null ? +e.x : p.x, y = e.y != null ? +e.y : p.y, a = e.a != null ? +e.a : p.a, z = e.z != null ? +e.z : p.z;
      const np = reput(p, spec, x, y, a, z), da = a - p.a, c = Math.cos(da), s = Math.sin(da), dz = z - p.z;
      const moved = new Map([[p, np]]);
      P[i] = np;
      for (let j = 0; j < P.length; j++) {
        const q = P[j];
        if (q === np || !kin.has(q)) continue;
        const ox = q.x - p.x, oy = q.y - p.y;
        const nq = reput(q, q.spec, x + c * ox - s * oy, y + s * ox + c * oy, q.a + da, q.z + dz);
        moved.set(q, nq);
        P[j] = nq;
      }
      for (const q of moved.values()) if (q.on && moved.has(q.on)) q.on = moved.get(q.on);
    }
    // (surfaces point at their piece: kept pointing at the one standing now)
    for (const p of P) for (const sf of p.surfaces || []) sf.of = p;
  };

  // a finished plan (a baked one, js/room-bake.js) with the hand edits laid over it
  I.withEdits = (plan, edits) => {
    if (Array.isArray(edits) && edits.length) { const L = Layout(plan.room); L.pieces = plan.pieces; I.editRoom(L, plan, edits); plan.room.edits = edits; }
    return plan;
  };

  // ---- the room's lights ---------------------------------------------------------------------------
  // I.planLights(plan): each light fixture's own (family light, meta.lights) and one under each
  // ceiling piece, in three's axes (the room's frame: x, up, -y): {at, warm, color, power, range,
  // spot?, zone}. Lights a metre apart are merged (their power summed): a row of candles, a festoon.
  // spot: {dir, angle, spill?}, a light that points (a can, a track head; a shaded pendant and a
  // ceiling panel down, spill the share they send outside the cone). opt.cap: the most lights (the
  // shader's lamps take up to 64: I.roomLights).
  // (the fixtures that throw their light down: a shaded pendant, a panel or a strip on the ceiling)
  const DOWN_FORMS = { pendant: /^(dome|cone|bell|tin|drum|rattan)$/ }, DOWN_KINDS = { troffer: [1.4, 0.02], batten: [1.35, 0.12], linear: [1.3, 0.12], fan: [1.2, 0.1] };
  const LAMPS = new Set(['light', 'partylight', 'litfloor', 'ceilinglamp', 'floorlamp', 'tablelamp', 'walllamp', 'royalfix', 'feastfix', 'bourbonfix']);
  I.planLights = (plan, opt = {}) => {
    const raw = [];
    const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
    for (const p of [...plan.pieces, ...((plan.cellar && plan.cellar.pieces) || [])]) {
      if (p.family === 'ceiling') { raw.push({ at: [p.x, p.z0 - 0.05, -p.y], warm: true, color: 0xffe6c0, power: 4, range: 6, zone: p.zone || 0, spot: { dir: [0, -1, 0], angle: 1.35, spill: 0.05, pen: 0.5 } }); continue; }
      // (the clubhouse's shaded lamps: two shades on a wall, one on a side table)
      if (p.family === 'clubfix' && (p.spec.kind === 'sconce' || p.spec.kind === 'side')) {
        const up = p.spec.kind === 'side', q = toRoom([0, up ? 0 : -0.16], p.x, p.y, p.a);
        raw.push({ at: [q[0], up ? p.z1 - 0.1 : (p.z0 + p.z1) / 2 + 0.12, -q[1]], warm: true, color: 0xffdcb0, power: 1.6, range: 4, zone: p.zone || 0 }); continue;
      }
      const fl = LAMPS.has(p.family) && footprint(p.spec).lights;
      if (!fl) continue;
      for (const l of fl) {
        const q = toRoom(l.p, p.x, p.y, p.a), c = rgb(l.color);
        const o = { at: [q[0], p.z + l.p[2], -q[1]], warm: c[2] < 0.85 * c[0], color: l.color, power: l.power, range: l.range, zone: p.zone || 0 };
        if (l.spot) { const d = l.spot.dir, ca = Math.cos(p.a), sa = Math.sin(p.a); o.spot = { dir: [ca * d[0] - sa * d[1], d[2], -(sa * d[0] + ca * d[1])], angle: l.spot.angle, pen: l.spot.pen || 0.15 }; if (l.spot.spill) o.spot.spill = l.spot.spill; }
        else if (DOWN_KINDS[p.spec.kind]) o.spot = { dir: [0, -1, 0], angle: DOWN_KINDS[p.spec.kind][0], spill: DOWN_KINDS[p.spec.kind][1], pen: 0.5 };
        else if (DOWN_FORMS[p.spec.kind] && DOWN_FORMS[p.spec.kind].test(p.spec.form)) o.spot = { dir: [0, -1, 0], angle: 0.55, spill: 0.08, pen: 0.3 };
        raw.push(o);
      }
    }
    raw.sort((a, b) => b.power - a.power);
    // (merged a metre apart; wider, half a metre at a time, while the room has more than its cap: an
    // engine pays for every light, a room needs no more than a light every few metres)
    const cap = opt.cap || Math.max(12, Math.min(32, Math.ceil((plan.room.W * plan.room.D) / 6)));
    const merge = (rad) => {
      const out = [];
      for (const l of raw) {
        const dist = (m) => Math.hypot(m.at[0] - l.at[0], m.at[1] - l.at[1], m.at[2] - l.at[2]);
        const c = out.find((m) => m.zone === l.zone && dist(m) < rad);
        if (!c) { out.push(Object.assign({}, l, { at: l.at.slice(), n: 1 })); continue; }
        const t = c.power + l.power, dd = dist(c);
        c.at = c.at.map((v, k) => (v * c.power + l.at[k] * l.power) / t);
        // (its reach still covers the light it took in)
        c.power = t; c.range = +Math.max(c.range, l.range + dd).toFixed(2); c.n++;
        // (two lamps pointing the same way still do; else the pair lights all round)
        if (!(c.spot && l.spot && c.spot.dir[0] * l.spot.dir[0] + c.spot.dir[1] * l.spot.dir[1] + c.spot.dir[2] * l.spot.dir[2] > 0.95)) delete c.spot;
      }
      return out;
    };
    let lights = merge(1.0);
    for (let rad = 1.5; lights.length > cap && rad < 6; rad += 0.5) lights = merge(rad);
    for (const l of lights) { l.at = l.at.map((v) => +v.toFixed(3)); l.power = +l.power.toFixed(2); delete l.n; areaLit(plan, l); }
    return lights;
  };

  // ---- the room's shell as numbers ---------------------------------------------------------------
  // I.shell(plan): the floor, the walls cut round their openings, the glass in its frames, the door
  // frames and transoms, the ceiling and its lit panels, as triangles in three's axes (the room's
  // frame: x along the front, up, -y), by material: parts[key] = {pos, nrm, uv} (uv in metres).
  // Keys: floor (plan.floorMat; floor:<material> a back room's), wall (plan.wall), backwall (behind the
  // partition), tile (a restroom's wainscot), glass, frame, door, pull, dark, ceiling, panel.
  // Each door's leaves apart: doors[i] = {door, auto, leaves: [{kind, sign, lw, x0, rot0, at (the
  // pivot, three's axes), parts}]}, a leaf's parts in its pivot's frame. lights: where a room's
  // lights hang (three's axes), warm or not. Pure (no three.js): the browser builds meshes from it
  // (I.threeSteps) and so does Godot (the cookbook's interiors).
  // plan.bows ready to build: a, b: how much of the wall is open; runs: each stretch of the bent wall, from A along t,
  // quad: the floor before it, back to the wall's line; in: a point of the room by it
  const bowsOf = (plan) => (plan.bows || []).map((q) => {
    const { W, D } = plan.room, lie = q.wall === 'front' || q.wall === 'back', base = { front: 0, back: D, left: 0, right: W }[q.wall], k = lie ? 0 : 1, foot = (p, by = 0) => { const c = base + (base ? -by : by); return lie ? [p[0], c] : [c, p[1]]; };
    const runs = q.pts.slice(1).map((B, i) => { const A = q.pts[i], len = Math.hypot(B[0] - A[0], B[1] - A[1]), quad = [A, B, foot(B), foot(A)], area = quad.reduce((s, p, j) => { const n = quad[(j + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1]; }, 0) / 2, m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], ins = foot(m, 0.12); ins[k] = Math.max(0.05, Math.min((lie ? W : D) - 0.05, ins[k])); return { A, B, len, t: len ? [(B[0] - A[0]) / len, (B[1] - A[1]) / len] : [1, 0], quad, ccw: area > 0, deep: Math.abs(area), in: ins }; });
    return { wall: q.wall, a: q.pts[0][k], b: q.pts[q.pts.length - 1][k], runs, wins: q.wins || [] };
  });
  // What a room's joinery is: a board of wood in a place that has some (a bar, a restaurant, a bookshop), a strip of dark
  // rubber in a shop or a back room; the same color round its doors. Rolled once from the room's seed.
  const WOODY = /^(bar|restaurant|izakaya|cafe|diner|bank|office|home|salon|hall)$/, WOODY2 = /book|antiqu|realt|estate|gallery|museum|club|music|record|tailor|jewel|wine|whisk|lounge|pub|tea|cigar|yarn|florist|toy|candy|bakery/;
  I.joinery = (plan) => {
    const r = plan.room || {}, h = hash(r.seed | 0, 9041), w = typeof plan.wall === 'number' ? plan.wall : typeof plan.wall === 'string' ? parseInt(plan.wall.slice(1), 16) : 0xe8e4da, l = (0.3 * (w >> 16) + 0.59 * ((w >> 8) & 255) + 0.11 * (w & 255)) / 255;
    if (r.recipe === 'works' || r.recipe === 'bigbox' || !Number.isFinite(l)) return null;
    const wood = WOODY.test(r.recipe || '') || WOODY2.test((r.venue || '') + ' ' + (r.place || ''));
    const back = [0x3a3a3c, 0x4a4642, 0x5c5852][h % 3];
    if (!wood) return { base: [0x2c2c2e, 0x4a4642, 0x6e6a64, 0x3a3430][h % 4], door: [0x4a4c50, 0x6a6c70, 0x3a3a3c, 0xd8d6d0][(h >> 4) % 4], high: 0.1, proud: 0.007, back };
    // (pale paint on a dark wall and stained wood on a pale one, more often than not)
    const c = l < 0.42 ? [0xe6e0d2, 0x2e1c12, 0xd8d0bc, 0x4a2e1c][h % 4] : [0x4a2e1c, 0x6e4a2c, 0xf0ece2, 0x33241a, 0x8a6440][h % 5];
    return { base: c, door: c, high: 0.13, proud: 0.014, back };
  };
  I.shell = (plan) => {
    const { W, D, H } = plan.room, WL = WALLS(W, D), bigBox = plan.room.recipe === 'bigbox';
    const parts = {};
    const P = (bag, key) => bag[key] || (bag[key] = { pos: [], nrm: [], uv: [] });
    const tri = (bag, key, a, b, c, n, ua, ub, uc) => { const p = P(bag, key); p.pos.push(...a, ...b, ...c); p.nrm.push(...n, ...n, ...n); p.uv.push(...ua, ...ub, ...uc); };
    // a vertical rectangle on the room's floor plan from (x0, y0) to (x1, y1), z0 to z1 high
    const quadV = (bag, key, x0, y0, x1, y1, z0, z1) => {
      const l = Math.hypot(x1 - x0, y1 - y0) || 1, n = [(y1 - y0) / l, 0, (x1 - x0) / l]; // (three's: room (dy, -dx) -> (dy, 0, dx))
      const A = [x0, z0, -y0], B = [x1, z0, -y1], C = [x1, z1, -y1], Dd = [x0, z1, -y0];
      tri(bag, key, A, B, C, n, [0, z0], [l, z0], [l, z1]); tri(bag, key, A, C, Dd, n, [0, z0], [l, z1], [0, z1]);
    };
    // a level rectangle at height z (facing up, or down)
    const quadH = (bag, key, x0, y0, x1, y1, z, down) => {
      const A = [x0, z, -y0], B = [x1, z, -y0], C = [x1, z, -y1], Dd = [x0, z, -y1], n = [0, down ? -1 : 1, 0];
      if (down) { tri(bag, key, A, C, B, n, [x0, y0], [x1, y1], [x1, y0]); tri(bag, key, A, Dd, C, n, [x0, y0], [x0, y1], [x1, y1]); }
      else { tri(bag, key, A, B, C, n, [x0, y0], [x1, y0], [x1, y1]); tri(bag, key, A, C, Dd, n, [x0, y0], [x1, y1], [x0, y1]); }
    };
    // a box: centre c (three's axes), size [along, up, through], turned phi about up
    // a door's hardware on both faces of a leaf 0.04 thick: a lever on a rose at 1.0 m, the lever
    // toward the hinge (dir -1 or 1 along the leaf), and for a door to the outside a deadbolt's
    // cylinder over it (INTERIORS_GUIDE.md 1.7b: hollow-metal back doors)
    const hardware = (lp, x, dir, keyed) => {
      for (const f of [1, -1]) {
        box(lp, 'pull', [x, 1.0, f * 0.026], [0.065, 0.065, 0.012]);
        box(lp, 'pull', [x, 1.0, f * 0.044], [0.022, 0.022, 0.026]);
        box(lp, 'pull', [x + dir * 0.055, 1.0, f * 0.064], [0.13, 0.022, 0.016]);
        if (keyed) { box(lp, 'pull', [x, 1.15, f * 0.026], [0.06, 0.06, 0.012]); box(lp, 'pull', [x, 1.15, f * 0.038], [0.04, 0.04, 0.014]); }
      }
    };
    const box = (bag, key, c, s, phi = 0) => {
      const cs = Math.cos(phi), sn = Math.sin(phi), hx = s[0] / 2, hy = s[1] / 2, hz = s[2] / 2;
      const P3 = (x, y, z) => [c[0] + x * cs + z * sn, c[1] + y, c[2] - x * sn + z * cs];
      const R = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs];
      const face = (n, a, b, cc, d, su, sv) => { tri(bag, key, a, b, cc, n, [0, 0], [su, 0], [su, sv]); tri(bag, key, a, cc, d, n, [0, 0], [su, sv], [0, sv]); };
      face(R(0, 0, 1), P3(-hx, -hy, hz), P3(hx, -hy, hz), P3(hx, hy, hz), P3(-hx, hy, hz), s[0], s[1]);
      face(R(0, 0, -1), P3(hx, -hy, -hz), P3(-hx, -hy, -hz), P3(-hx, hy, -hz), P3(hx, hy, -hz), s[0], s[1]);
      face(R(1, 0, 0), P3(hx, -hy, hz), P3(hx, -hy, -hz), P3(hx, hy, -hz), P3(hx, hy, hz), s[2], s[1]);
      face(R(-1, 0, 0), P3(-hx, -hy, -hz), P3(-hx, -hy, hz), P3(-hx, hy, hz), P3(-hx, hy, -hz), s[2], s[1]);
      face(R(0, 1, 0), P3(-hx, hy, hz), P3(hx, hy, hz), P3(hx, hy, -hz), P3(-hx, hy, -hz), s[0], s[2]);
      face(R(0, -1, 0), P3(-hx, -hy, -hz), P3(hx, -hy, -hz), P3(hx, -hy, hz), P3(-hx, -hy, hz), s[0], s[2]);
    };
    // a secret door: a bookcase hung on its leaf (hinged at x 0, reaching s * w), its books on the side
    // f of it (z), a lever on the back. The case is short of the free jamb so that its corner clears it
    // as it swings away.
    const secretCase = (lp, s, w, f) => {
      const B = (key, x0, x1, y0, y1, z0, z1) => box(lp, key, [(s * (x0 + x1)) / 2, (y0 + y1) / 2, (f * (z0 + z1)) / 2], [x1 - x0, y1 - y0, z1 - z0]);
      const x0 = 0.01, x1 = w - 0.035, zb = 0.02, zf = 0.23, t = 0.025, n = 6, top = 2.06;
      B('door', 0, w - 0.01, 0.005, 2.08, -zb, zb);
      B('bookwood', x0, x0 + t, 0.01, top, zb, zf); B('bookwood', x1 - t, x1, 0.01, top, zb, zf);
      B('bookwood', x0 + t, x1 - t, 0.01, 0.1, zb, zf - 0.015); B('bookwood', x0 + t, x1 - t, top - 0.07, top, zb, zf);
      const step = (top - 0.17) / n, KEYS = ['bookred', 'bookgreen', 'bookblue', 'booktan', 'bookdark'];
      for (let r = 0; r < n; r++) {
        const y = 0.1 + r * step;
        if (r) B('bookwood', x0 + t, x1 - t, y - 0.02, y, zb, zf - 0.005);
        // (the books: widths and heights by their place, a gap at a row's end, one pulled forward: the latch)
        let x = x0 + t + 0.004;
        for (let k = 0; ; k++) {
          const h = (r * 37 + k * 23 + ((k * k * 7) % 31)) % 17, bw = 0.024 + (h % 6) * 0.005, bh = (step - 0.03) * (0.72 + ((h * 5) % 9) * 0.03);
          if (x + bw > x1 - t - 0.004 - (r % 3 === 1 ? 0.1 : 0)) break;
          const latch = r === 3 && k === 5;
          B(latch ? 'bookred' : KEYS[(h + r + (k >> 2)) % 5], x, x + bw - 0.002, y, y + bh, zb, zf - 0.035 - (h % 3) * 0.008 + (latch ? 0.05 : 0));
          x += bw;
        }
      }
      // (inside, a plain door's lever)
      const xl = s * (w - 0.09);
      box(lp, 'pull', [xl, 1.0, -f * 0.026], [0.065, 0.065, 0.012]); box(lp, 'pull', [xl, 1.0, -f * 0.044], [0.022, 0.022, 0.026]); box(lp, 'pull', [xl - s * 0.055, 1.0, -f * 0.064], [0.13, 0.022, 0.016]);
    };
    const at = (wall, u) => { const [p, d] = WL[wall]; return [p[0] + d[0] * u, p[1] + d[1] * u]; };
    const phiOf = (wall) => Math.atan2(WL[wall][1][1], WL[wall][1][0]);
    // a bar in a wall's plane from u0 to u1, z0 to z1, t thick through the wall
    const bar = (bag, key, wall, u0, u1, z0, z1, t = 0.07) => { const c = at(wall, (u0 + u1) / 2); box(bag, key, [c[0], (z0 + z1) / 2, -c[1]], [Math.max(0.001, u1 - u0), z1 - z0, t], phiOf(wall)); };
    // the floor: one, or each room's (a back room's in its own material: key floor:<material>)
    // (cut round the holes in it: stairs down, an open hatch)
    const holes0 = floorHoles(plan), areas = plan.areas && plan.areas.length ? plan.areas : null;
    if (areas) {
      // (each area's own; under a door the floor of the area on its wall's low side)
      const lay = (key, rect) => { for (const f of minus([rect], holes0)) quadH(parts, key, f[0], f[1], f[2], f[3], 0.001); };
      for (const a of areas) lay(areaFloor(a, plan.rooms[a.room]), a.rect);
      plan.rooms.forEach((rm, i) => { if (!areas.some((a) => a.room === i)) lay(!rm.floorMat ? 'floor' : 'floor:' + rm.floorMat, rm.rect); });
      (plan.walls || []).forEach((w, wi) => {
        const gaps = innerGaps(plan, wi).filter((g) => !g.sill), { alongX, P2 } = wallRun(w, gaps);
        for (const [g0, g1] of gaps) { const m = P2((g0 + g1) / 2, 0), a = areaAt(plan, m[0] - (alongX ? 0 : 0.1), m[1] - (alongX ? 0.1 : 0)); lay(a ? areaFloor(a, plan.rooms[a.room]) : 'floor', [...P2(g0, 0), ...P2(g1, 1)]); }
      });
    } else if (plan.rooms && plan.rooms.length > 1) {
      for (const f of minus(frontFloor(plan), holes0)) quadH(parts, 'floor', f[0], f[1], f[2], f[3], 0.001);
      plan.rooms.forEach((rm, i) => { if (i) for (const f of minus([rm.rect], holes0)) quadH(parts, !rm.floorMat ? 'floor' : 'floor:' + rm.floorMat, f[0], f[1], f[2], f[3], 0.001); });
    }
    else for (const f of minus([[0, 0, W, D]], holes0)) quadH(parts, 'floor', f[0], f[1], f[2], f[3], 0.001);
    const holes = { front: [], back: [], left: [], right: [] };
    for (const w of plan.windows || []) holes[w.wall].push({ a: w.a, b: w.b, z0: w.sill, z1: w.head });
    for (const d of plan.doors) if (holes[d.wall]) holes[d.wall].push({ a: d.x - d.w / 2, b: d.x + d.w / 2, z0: 0, z1: d.wall === 'front' && plan.transom && d.kind !== 'bay' ? plan.transom.z1 : d.wall === 'front' ? d.top || 2.2 : d.top || 2.1 });
    // (plan.bows: the floor run out past a wall's line to a bent wall of the building, js/inside.js N.bowOf)
    const bows = bowsOf(plan);
    for (const q of bows) holes[q.wall].push({ a: q.a, b: q.b, z0: 0, z1: H });
    // (behind the partition the walls are the back of house's plain paint: key backwall)
    const Df = frontDepth(plan);
    // (the accent: a customers' wall it names in its color, all of it or below its chair rail z1)
    const acc = plan.accent;
    // (an area's own paint, on the wall face A to B with the room at (x, y) before it: true when it has one)
    const areaV = (x, y, A, B, za, zb) => {
      const a = areas && areaAt(plan, x, y), f = a && a.finish;
      if (!f || f.wall == null) return false;
      const z1 = f.low ? f.low.top : 0;
      // (a material's face shows from its front only: turned to the room)
      if ((f.wallMat || (f.low && f.low.mat)) && (x - A[0]) * (B[1] - A[1]) - (y - A[1]) * (B[0] - A[0]) < 0) [A, B] = [B, A];
      if (f.low && za < z1) quadV(parts, f.low.mat || 'paint:' + hex6(f.low.color), A[0], A[1], B[0], B[1], za, Math.min(zb, z1));
      if (zb > z1) {
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = f.paper ? Math.max(1, Math.round(l / f.paper.w)) : 1, P = (i) => [A[0] + ((B[0] - A[0]) * i) / n, A[1] + ((B[1] - A[1]) * i) / n];
        // (a striped paper: its two colors in turn)
        for (let i = 0; i < n; i++) quadV(parts, f.wallMat || 'paint:' + hex6(f.paper && i % 2 ? f.paper.color : f.wall), ...P(i), ...P(i + 1), Math.max(za, z1), zb);
      }
      if (f.trim) trimV(f, x, y, A, B, za, zb, z1);
      return true;
    };
    // a wall's joinery, standing out from it: the skirting and the cornice, the chair rail over its lower
    // wall with a metal line, that wall's panels, picture frames on the wall over it (finish.trim: {wood,
    // base, cornice, rail: colors; panels: how wide each, m; frames, line: colors})
    const TRIM = { base: 0.14, cornice: 0.1, rail: 0.06, stile: 0.07 };
    const trimV = (f, x, y, A, B, za, zb, z1) => {
      const t = f.trim, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
      if (l < 0.02) return;
      const ux = dx / l, uy = dy / l, s = (x - A[0]) * -uy + (y - A[1]) * ux > 0 ? 1 : -1, phi = Math.atan2(uy, ux);
      const on = (color, u0, u1, v0, v1, d) => {
        const a = Math.max(v0, za), b = Math.min(v1, zb), u = (u0 + u1) / 2;
        if (color == null || b - a < 0.004 || u1 - u0 < 0.004) return;
        box(parts, 'paint:' + hex6(color), [A[0] + ux * u - (uy * s * d) / 2, (a + b) / 2, -(A[1] + uy * u + (ux * s * d) / 2)], [u1 - u0, b - a, d], phi);
      };
      // (a frame of four strips, its panel within)
      const frame = (color, u0, u1, v0, v1, w, d) => { if (za > v0 + 0.01 || zb < v1 - 0.01) return; on(color, u0, u1, v0, v0 + w, d); on(color, u0, u1, v1 - w, v1, d); on(color, u0, u0 + w, v0 + w, v1 - w, d); on(color, u1 - w, u1, v0 + w, v1 - w, d); };
      const across = (w, gap, fn) => { const n = Math.max(1, Math.round(l / w)), c = l / n; if (c > gap * 2 + 0.16) for (let i = 0; i < n; i++) fn(c * i + gap, c * (i + 1) - gap); };
      on(t.base, 0, l, 0, TRIM.base, 0.018);
      on(t.cornice, 0, l, H - TRIM.cornice, H, 0.05); on(t.cornice, 0, l, H - TRIM.cornice - 0.05, H - TRIM.cornice, 0.022);
      if (z1) {
        on(t.rail, 0, l, z1 - TRIM.rail, z1, 0.03);
        if (t.line != null) on(t.line, 0, l, z1 - TRIM.rail - 0.012, z1 - TRIM.rail, 0.014);
        if (t.panels) across(t.panels, TRIM.stile, (a, b) => frame(t.wood, a, b, TRIM.base + 0.06, z1 - TRIM.rail - 0.07, 0.03, 0.012));
      }
      if (t.frames != null) across(1.25, 0.1, (a, b) => frame(t.frames, a, b, (z1 || TRIM.base) + 0.14, H - TRIM.cornice - 0.2, 0.022, 0.01));
    };
    // (where the areas end along a wall: x's, or y's for a wall running front to back)
    const areaEnds = (alongX, lo, hi) => (areas || []).flatMap((a) => (alongX ? [a.rect[0], a.rect[2]] : [a.rect[1], a.rect[3]])).filter((u) => u > lo + 0.001 && u < hi - 0.001);
    // the strip along the foot of a wall face from A to B, o the way into the room; none where an area's finish has its
    // own, or its wall is tiled or paneled in a material
    const joined = I.joinery(plan), foot = (A, B, o, back) => {
      if (!joined) return;
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 0.03) return;
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, a = areas && areaAt(plan, mx + o[0] * 0.1, my + o[1] * 0.1), f = a && a.finish;
      if (f && (f.trim || f.wallMat || (f.low && f.low.mat))) return;
      const t = back ? 0.007 : joined.proud, h = back ? 0.1 : joined.high, key = 'paint:' + hex6(back ? joined.back : joined.base), p = (q) => [q[0] + o[0] * t, q[1] + o[1] * t];
      let P = p(A), Q = p(B), A1 = A, B1 = B; if ((B[1] - A[1]) * o[0] - (B[0] - A[0]) * o[1] < 0) { [P, Q] = [Q, P]; [A1, B1] = [B, A]; }
      quadV(parts, key, P[0], P[1], Q[0], Q[1], 0, h);
      const v = (q, z) => [q[0], z, -q[1]], up = [0, 1, 0]; tri(parts, key, v(P, h), v(Q, h), v(B1, h), up, [0, 0], [l, 0], [l, t]); tri(parts, key, v(P, h), v(B1, h), v(A1, h), up, [0, 0], [l, t], [0, t]);
      quadV(parts, key, A1[0], A1[1], P[0], P[1], 0, h); quadV(parts, key, Q[0], Q[1], B1[0], B1[1], 0, h);
    };
    // a door's casing on a wall face: two uprights and a head, 7 cm wide. at2(u): the face's point at u; o as foot's
    const casing = (at2, u0, u1, lo2, hi2, top, o, back) => {
      if (!joined || top + 0.07 > H - 0.02) return;
      const m = at2((u0 + u1) / 2), a = areas && areaAt(plan, m[0] + o[0] * 0.15, m[1] + o[1] * 0.15); const own = a && a.finish && a.finish.trim; if (own && (plan.type !== 'bare' || own.base == null)) return;
      const d = back ? 0.012 : 0.02, key = 'paint:' + hex6(own ? own.base : back ? joined.back : joined.door), A = at2(u0), B = at2(u1), phi = Math.atan2(B[1] - A[1], B[0] - A[0]);
      const b = (p, q, z0, z1) => { if (q - p < 0.02) return; const c = at2((p + q) / 2); box(parts, key, [c[0] + (o[0] * d) / 2, (z0 + z1) / 2, -(c[1] + (o[1] * d) / 2)], [q - p, z1 - z0, d], phi); };
      b(Math.max(lo2, u0 - 0.07), u0, 0, top + 0.07); b(u1, Math.min(hi2, u1 + 0.07), 0, top + 0.07); b(u0, u1, top, top + 0.07);
    };
    const INTO = { front: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] };
    const paintV = (key, wall, A, B, za, zb) => {
      if (za < 0.001 && zb > 0.3) foot(A, B, INTO[wall], key === 'backwall');
      if (areas) { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, o = { front: [0, 0.1], back: [0, -0.1], left: [0.1, 0], right: [-0.1, 0] }[wall]; if (areaV(mx + o[0], my + o[1], A, B, za, zb)) return undefined; }
      if (key !== 'wall' || !acc || !acc.walls.includes(wall)) return quadV(parts, key, A[0], A[1], B[0], B[1], za, zb);
      const z1 = acc.z1 == null ? Infinity : acc.z1;
      if (za < z1) quadV(parts, 'accent', A[0], A[1], B[0], B[1], za, Math.min(zb, z1));
      if (zb > z1) quadV(parts, 'wall', A[0], A[1], B[0], B[1], Math.max(za, z1), zb);
    };
    for (const wall in WL) {
      const side = wall === 'left' || wall === 'right', len = WL[wall][2];
      const cuts = [...new Set([0, len, ...holes[wall].flatMap((h) => [h.a, h.b]), ...(side && Df ? [Df] : []), ...areaEnds(!side, 0, len)])].sort((a, b) => a - b);
      for (let i = 0; i < cuts.length - 1; i++) {
        const u0 = cuts[i], u1 = cuts[i + 1], mid = (u0 + u1) / 2, A = at(wall, u0), B = at(wall, u1);
        const key = Df && (wall === 'back' || (side && mid > Df)) ? 'backwall' : 'wall';
        let z = 0;
        for (const h of holes[wall].filter((h) => h.a <= mid && h.b >= mid).sort((a, b) => a.z0 - b.z0)) { if (h.z0 > z) paintV(key, wall, A, B, z, h.z0); z = Math.max(z, h.z1); }
        if (z < H) paintV(key, wall, A, B, z, H);
      }
    }
    for (const d of plan.doors) if (holes[d.wall] && d.wall !== 'front' && d.kind !== 'bay' && d.kind !== 'opening') casing((u) => at(d.wall, u), d.x - d.w / 2, d.x + d.w / 2, 0.02, WL[d.wall][2] - 0.02, 2.1, INTO[d.wall], d.kind === 'back' || (Df && d.wall === 'back'));
    for (const q of bows) q.runs.forEach((r, i) => {
      const own = areas && areaAt(plan, r.in[0], r.in[1]), fk = own ? areaFloor(own, plan.rooms[own.room]) : 'floor', level = (key, z, down) => { const p3 = r.quad.map(([x, y]) => [x, z, -y]), n = [0, down ? -1 : 1, 0], o = r.ccw !== !!down ? [0, 1, 2, 3] : [0, 3, 2, 1]; for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) tri(parts, key, p3[o[a]], p3[o[b]], p3[o[c]], n, r.quad[o[a]], r.quad[o[b]], r.quad[o[c]]); };
      if (r.deep > 0.004) { level(fk, 0.001, false); level('ceiling', H, true); } if (r.len < 0.02) return;
      const P = (u) => [r.A[0] + r.t[0] * u, r.A[1] + r.t[1] * u], face = (u0, u1, za, zb) => { if (u1 - u0 > 0.004 && zb - za > 0.004 && !areaV(r.in[0], r.in[1], P(u0), P(u1), za, zb)) quadV(parts, 'wall', ...P(u0), ...P(u1), za, zb); }, wins = q.wins.filter((w) => w.i === i).sort((a, b) => a.a - b.a); let u = 0;
      for (const w of wins) {
        face(u, w.a, 0, H); face(w.a, w.b, 0, w.z0); face(w.a, w.b, Math.min(H, w.z1), H); u = w.b; const z1 = Math.min(H, w.z1), phi = Math.atan2(r.t[1], r.t[0]), B = (u0, u1, z0, zt, t = 0.07) => { const c = P((u0 + u1) / 2); box(parts, 'frame', [c[0], (z0 + zt) / 2, -c[1]], [u1 - u0, zt - z0, t], phi); };
        quadV(parts, 'glass', ...P(w.a), ...P(w.b), w.z0, z1); B(w.a, w.b, w.z0 - 0.03, w.z0 + 0.03, 0.12); B(w.a, w.b, z1 - 0.05, z1); const n = Math.ceil((w.b - w.a) / 1.5); for (let k = 0; k <= n; k++) { const m = w.a + ((w.b - w.a) * k) / n; B(Math.max(w.a, m - 0.025), Math.min(w.b, m + 0.025), w.z0, z1); }
      }
      face(u, r.len, 0, H);
    });
    // the glass in its frames: sill, head, jambs, mullions no more than 1.5 m apart
    // (a big door in the front wall, shut: a roll-up's slats with its tracks and its drum, or a boat shed's pair of
    // board doors, their rails and battens on the inside)
    const bigDoor = (a, b, top, look) => {
      const P = (key, x0, x1, z0, z1, y, t) => box(parts, key, [(x0 + x1) / 2, (z0 + z1) / 2, -y], [x1 - x0, z1 - z0, t]);
      quadV(parts, 'dark', a, -0.05, b, -0.05, 0, top);
      if (look === 'boards') {
        const n = Math.max(6, Math.round((b - a) / 0.22)), m = (a + b) / 2;
        for (let k = 0; k < n; k++) P('leaf', a + ((b - a) * k) / n + 0.004, a + ((b - a) * (k + 1)) / n - 0.004, 0.02, top - 0.01, -0.03, 0.03);
        for (const [x0, x1] of [[a + 0.03, m - 0.02], [m + 0.02, b - 0.03]]) for (const z of [0.25, top / 2 - 0.09, top - 0.43]) P('leaf', x0, x1, z, z + 0.18, 0.0, 0.04);
        P('pull', m - 0.5, m + 0.5, 1.15, 1.22, 0.035, 0.03);
      } else {
        const n = Math.max(5, Math.round(top / 0.3));
        for (let k = 0; k < n; k++) P('rollup', a, b, (top * k) / n + 0.008, (top * (k + 1)) / n, -0.025, 0.035);
        P('frame', a, b, 0, 0.06, -0.02, 0.05);
        for (const x of [a - 0.09, b + 0.01]) P('rollup', x, x + 0.08, 0, Math.min(H - 0.02, top + 0.1), 0.04, 0.08);
        if (H - top > 0.45) P('rollup', a - 0.1, b + 0.1, top + 0.02, top + 0.4, 0.2, 0.38); else P('rollup', a - 0.1, b + 0.1, top, Math.min(H - 0.01, top + 0.12), 0.05, 0.1);
      }
    };
    for (const w of plan.windows || []) {
      if (w.open) continue; // (open to the next room, over a rail: js/inside.js N.askBare)
      if (w.overhead) { bigDoor(w.a, w.b, w.head, w.look); continue; }
      const A = at(w.wall, w.a), B = at(w.wall, w.b);
      // (a big box's windows filmed over with its graphics, as a grocery's are: no seeing out, so the
      // world can go dark while you shop, js/interiors-live.js)
      quadV(parts, bigBox && !plan.room.industry ? 'film' : 'glass', A[0], A[1], B[0], B[1], w.sill, w.head);
      bar(parts, 'frame', w.wall, w.a, w.b, w.sill - 0.03, w.sill + 0.03, 0.12); bar(parts, 'frame', w.wall, w.a, w.b, w.head - 0.05, w.head);
      const n = Math.ceil((w.b - w.a) / 1.5);
      for (let k = 0; k <= n; k++) { const u = w.a + ((w.b - w.a) * k) / n; bar(parts, 'frame', w.wall, Math.max(w.a, u - 0.025), Math.min(w.b, u + 0.025), w.sill, w.head); }
    }
    // the doors: the front's glass leaves in aluminum stiles and rails (one or a pair; sliders with a
    // header and its sensor), the transom over them; a plain door at the back, swinging in, a dark
    // passage behind it. Each leaf pivots at its hinge (a swing door) or slides along the wall.
    const doors = [];
    for (const d of plan.doors) {
      const a = d.x - d.w / 2, b = d.x + d.w / 2, rec = { door: d, auto: (d.wall === 'front' && d.open === 'slide') || !!d.auto, leaves: [] };
      doors.push(rec);
      if (d.kind === 'opening') { rec.fixed = true; rec.auto = false; continue; } // (just a way through: no leaf)
      if (d.kind === 'bay') { bigDoor(a, b, d.top || 3.6, d.look); rec.auto = false; continue; }
      // (a works' front door: a solid leaf in the paint it has outside)
      if (d.wall === 'front' && d.glass === false && plan.room.leaf) {
        const top = d.top || 2.2, end = d.x > W / 2, s = end ? -1 : 1, lp = {};
        for (const [u0, u1, z0, z1] of [[a - 0.05, a, 0, top + 0.05], [b, b + 0.05, 0, top + 0.05], [a, b, top, top + 0.05]]) box(parts, 'frame', [(u0 + u1) / 2, (z0 + z1) / 2, 0], [u1 - u0, z1 - z0, 0.07]);
        if (plan.room.slim) { // (drawn in the designer: a wide one a pair, each with two raised panels a side)
          const two = d.w >= 1.4, lw = two ? d.w / 2 : d.w;
          for (const q of two ? [1, -1] : [s]) {
            const p = {}, m = lw / 2; box(p, 'leaf', [q * m, top / 2, 0], [lw - 0.012, top - 0.01, 0.045]);
            for (const [z0, z1] of [[0.2, 0.86], [1.12, top - 0.16]]) for (const v of [-1, 1]) box(p, 'leaf', [q * m, (z0 + z1) / 2, v * 0.027], [lw - 0.28, z1 - z0, 0.01]);
            hardware(p, q * (lw - 0.07), -q, false); rec.leaves.push({ kind: 'swing', sign: q, rot0: 0, lw, x0: q > 0 ? a : b, at: [q > 0 ? a : b, 0, 0], parts: p });
          }
          rec.auto = false; continue;
        }
        box(lp, 'leaf', [(s * d.w) / 2, top / 2, 0], [d.w - 0.02, top - 0.01, 0.045]);
        hardware(lp, s * (d.w - 0.09), -s, false);
        rec.leaves.push({ kind: 'swing', sign: s, rot0: 0, lw: d.w, x0: end ? b : a, at: [end ? b : a, 0, 0], parts: lp });
        rec.auto = false;
        continue;
      }
      // (a vault door: its piece is the door, standing open; the gap has no leaf)
      if (d.fixed) { rec.auto = false; rec.fixed = true; continue; }
      if (d.wall === 'inner' && d.leaf) {
        // the vault's: the opening d.leaf.a..b in its frame, hinged at d.leaf.hinge ('start' its low
        // end, 'end' its high), swinging to the side d.swing (u along the leaf from the hinge, X(u) the
        // leaf's own x, +z toward the room's -y)
        // (the wall any way round: O the way out of the vault, the leaves drawn as for a vault past its
        // wall, turned with it: s which way along the wall the leaf reaches, in that turned frame)
        const w = plan.walls[d.wi], lf = d.leaf, end = lf.hinge === 'end', sw = sideways(plan, d), out = d.kind === 'vault' ? d.swing : -d.swing, O = sw ? [out, 0] : [0, out], turn = Math.atan2(O[0], -O[1]), s = (end ? -1 : 1) * (sw ? out : -out), lw = lf.b - lf.a, lp = {}, oh = lf.h || 2.1;
        const pivot = (u, v) => { const near = sw ? (out < 0 ? w.x0 : w.x1) : out < 0 ? w.y0 : w.y1, far = sw ? (out < 0 ? w.x1 : w.x0) : out < 0 ? w.y1 : w.y0, y = d.kind === 'vault' ? near + out * v : far + out * v; return sw ? [y, 0, -u] : [u, 0, -y]; };
        const B = (u0, u1, y0, y1, z0, z1, key) => box(lp, key, [(s * (u0 + u1)) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.max(0.001, u1 - u0), y1 - y0, z1 - z0]);
        const metal = lf.metal === 'brass' ? 'brass' : 'pull';
        if (d.kind === 'vault') {
          // the slab (dt thick) in the opening's jamb liners, shut flush with the wall's face (y0); its
          // hinge out on the frame's face (e before it, h past the opening's edge) so that, swung 90
          // degrees, it stands clear of the opening; the plate, the wheel and the two dials on its
          // face, the bolts along its free edge, the hinge's barrel and arms
          const dt = 0.25, e = 0.1, h = dt + e + 0.02, u0 = h + 0.06, u1 = h + lw - 0.06, zc = -(e + dt / 2);
          B(u0, u1, 0.03, oh - 0.03, zc - dt / 2, zc + dt / 2, 'vaultsteel');
          B(u0 + 0.12, u1 - 0.12, 0.2, oh - 0.2, -e, -e + 0.012, 'vaultplate');
          const uc = (u0 + u1) / 2, wz = 1.1;
          B(uc - 0.06, uc + 0.06, wz - 0.06, wz + 0.06, -e, -e + 0.1, metal);
          B(uc - 0.32, uc + 0.32, wz - 0.015, wz + 0.015, -e + 0.08, -e + 0.11, metal);
          B(uc - 0.015, uc + 0.015, wz - 0.32, wz + 0.32, -e + 0.08, -e + 0.11, metal);
          // (a four-spoke handle, every part touching: a boss on the plate, the hub out from it, the
          // spokes from the hub, a knob on each spoke's end)
          B(uc - 0.11, uc + 0.11, wz - 0.11, wz + 0.11, -e, -e + 0.03, metal);
          for (const [du, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const cu = uc + du * 0.32, cz = wz + dz * 0.32; B(cu - 0.035, cu + 0.035, cz - 0.035, cz + 0.035, -e + 0.07, -e + 0.12, metal); }
          for (const dz of [0.5, -0.5]) B(uc - 0.05, uc + 0.05, wz + dz - 0.05, wz + dz + 0.05, -e, -e + 0.04, metal);
          for (let k = 0; k < 5; k++) { const z = 0.3 + (k * (oh - 0.6)) / 4; B(u1, u1 + 0.03, z - 0.035, z + 0.035, zc - 0.05, zc + 0.05, metal); }
          B(-0.06, 0.06, 0.1, oh - 0.1, -0.06, 0.06, 'pull');
          for (const z of [0.35, oh - 0.35]) B(0.06, u0 + 0.1, z - 0.06, z + 0.06, -0.05, 0, 'pull');
          rec.leaves.push({ kind: 'swing', sign: -s, rot0: turn, at: pivot(end ? lf.b + h : lf.a - h, e), lw, parts: lp });
        } else {
          // the day gate: an iron frame of bars in the opening on the vault's side, shut against the
          // jamb liners' inner edge
          const u0 = 0.0, u1 = lw - 0.13;
          B(u0, u1, 0.03, 0.08, -0.02, 0.02, 'iron'); B(u0, u1, oh - 0.15, oh - 0.1, -0.02, 0.02, 'iron'); B(u0, u1, 1.0, 1.04, -0.02, 0.02, 'iron');
          B(u0, u0 + 0.05, 0.03, oh - 0.1, -0.025, 0.025, 'iron'); B(u1 - 0.05, u1, 0.03, oh - 0.1, -0.025, 0.025, 'iron');
          const nb = Math.max(4, Math.round((u1 - u0 - 0.1) / 0.11));
          for (let k = 1; k < nb; k++) { const u = u0 + 0.05 + ((u1 - u0 - 0.1) * k) / nb; B(u - 0.009, u + 0.009, 0.08, oh - 0.15, -0.009, 0.009, 'iron'); }
          B(u1 - 0.16, u1 - 0.06, 0.95, 1.12, -0.04, 0.04, metal);
          rec.leaves.push({ kind: 'swing', sign: s, rot0: turn, at: pivot(end ? lf.b - 0.065 : lf.a + 0.065, 0.06), lw: u1, parts: lp });
        }
        rec.auto = false;
        continue;
      }
      if (d.wall === 'inner' && d.open !== 'slide') {
        // a plain door in a wall between rooms, hinged at its low end (its high end: d.hinge 'end'),
        // swinging to the side d.swing
        const w = plan.walls[d.wi], lp = {}, yc = (w.y0 + w.y1) / 2, s = d.hinge === 'end' ? -1 : 1, leaf = plan.room.industry ? 'steeldoor' : 'door';
        // (d.lite: a window in it, a singing room's)
        if (d.look === 'bookcase') secretCase(lp, s, d.w, (sideways(plan, d) ? -1 : 1) * (d.swing || 1));
        else if (d.lite && d.w > 0.6) {
          const m = (s * d.w) / 2, gw = d.w - 0.44, x0 = m - gw / 2, x1 = m + gw / 2, sw = (d.w - 0.02 - gw) / 2;
          box(lp, 'door', [m, 0.525, 0], [d.w - 0.02, 1.05, 0.04]); box(lp, 'door', [m, 1.965, 0], [d.w - 0.02, 0.23, 0.04]);
          for (const e of [-1, 1]) box(lp, 'door', [m + e * (gw / 2 + sw / 2), 1.45, 0], [sw, 0.8, 0.04]);
          quadV(lp, 'glass', x0, 0, x1, 0, 1.05, 1.85);
        } else if (d.look === 'gilt') { // (a palace's: cream, two panels in gilt moldings each side)
          box(lp, 'paint:e9dfc8', [(s * d.w) / 2, 1.04, 0], [d.w - 0.02, 2.08, 0.04]);
          for (const [z0, z1] of [[0.2, 0.86], [1.16, 1.94]]) for (const v of [-1, 1]) { const P = (u0, u1, a0, a1) => box(lp, 'paint:c6a24e', [(s * (u0 + u1)) / 2, (a0 + a1) / 2, v * 0.023], [u1 - u0, a1 - a0, 0.007]), l = 0.14, h = d.w - 0.16; P(l, h, z0, z0 + 0.018); P(l, h, z1 - 0.018, z1); P(l, l + 0.018, z0 + 0.018, z1 - 0.018); P(h - 0.018, h, z0 + 0.018, z1 - 0.018); }
        } else box(lp, leaf, [(s * d.w) / 2, 1.04, 0], [d.w - 0.02, 2.08, 0.04]);
        if (d.look !== 'bookcase') hardware(lp, s * (d.w - 0.09), -s, false);
        // (in a wall running front to back the leaf lies along y: turned a quarter, so it opens the other way round)
        if (sideways(plan, d)) rec.leaves.push({ kind: 'swing', sign: -s * (d.swing || 1), rot0: Math.PI / 2, at: [(w.x0 + w.x1) / 2, 0, -(s > 0 ? a : b)], lw: d.w, parts: lp });
        else rec.leaves.push({ kind: 'swing', sign: s * (d.swing || 1), rot0: 0, at: [s > 0 ? a : b, 0, -yc], lw: d.w, parts: lp });
        rec.auto = false;
        continue;
      }
      if (d.wall !== 'front' && d.wall !== 'inner') {
        const A = at(d.wall, a), B = at(d.wall, b), lp = {};
        // (a back door to the outside: hollow-metal steel, never wood)
        box(lp, d.kind === 'back' ? 'steeldoor' : 'door', [d.w / 2, 1.04, 0], [d.w - 0.02, 2.08, 0.04]);
        hardware(lp, d.w - 0.09, -1, d.kind === 'back' || !!d.out);
        rec.leaves.push({ kind: 'swing', sign: d.wall === 'right' ? 1 : -1, rot0: phiOf(d.wall), at: [A[0], 0, -A[1]], lw: d.w, parts: lp });
        const out = d.wall === 'back' ? [0, 0.3] : d.wall === 'left' ? [-0.3, 0] : [0.3, 0];
        // (a back door to the outside, d.out: the street behind it, no dark passage)
        if (!d.out) quadV(parts, 'dark', A[0] + out[0], A[1] + out[1], B[0] + out[0], B[1] + out[1], 0, 2.1);
        bar(parts, 'frame', d.wall, a - 0.05, b + 0.05, 2.1, 2.16);
        rec.auto = false;
        continue;
      }
      // (the front's glass, or a pair of sliders in a wall inside: a big box's vestibule, its inner doors)
      const top = d.top || 2.2, n = d.leaves || 1, lw = d.w / n, iw = d.wall === 'inner' ? plan.walls[d.wi] : null, isw = sideways(plan, d), zc = iw ? -(iw.y0 + iw.y1) / 2 : 0;
      const fbar = isw ? (u0, u1, z0, z1, t = 0.07) => box(parts, 'frame', [(iw.x0 + iw.x1) / 2, (z0 + z1) / 2, -(u0 + u1) / 2], [u1 - u0, z1 - z0, t], Math.PI / 2) : iw ? (u0, u1, z0, z1, t = 0.07) => box(parts, 'frame', [(u0 + u1) / 2, (z0 + z1) / 2, zc], [u1 - u0, z1 - z0, t]) : (u0, u1, z0, z1, t) => bar(parts, 'frame', d.wall, u0, u1, z0, z1, t);
      fbar(a - 0.05, a, 0, top + 0.05); fbar(b, b + 0.05, 0, top + 0.05); fbar(a, b, top, top + 0.05, d.open === 'slide' ? 0.22 : 0.07);
      for (let k = 0; k < n; k++) {
        const u0 = a + k * lw, u1 = u0 + lw, hingeAtEnd = n > 1 ? k === n - 1 : !iw && d.x > W / 2, hu = hingeAtEnd ? u1 : u0;
        // (the leaf drawn from its hinge: +x for a hinge at its left, -x at its right)
        const s = hingeAtEnd ? -1 : 1, lp = {}, L = (x0, x1, z0, z1, key, t) => box(lp, key, [(s * (x0 + x1)) / 2, (z0 + z1) / 2, 0], [Math.max(0.001, x1 - x0), z1 - z0, t]);
        const gx0 = s > 0 ? 0.05 : -(lw - 0.05), gx1 = s > 0 ? lw - 0.05 : -0.05;
        quadV(lp, 'glass', gx0, 0, gx1, 0, 0.12, top - 0.08);
        L(0, 0.05, 0, top, 'frame', 0.05); L(lw - 0.05, lw, 0, top, 'frame', 0.05);
        L(0.05, lw - 0.05, 0, 0.12, 'frame', 0.05); L(0.05, lw - 0.05, top - 0.08, top, 'frame', 0.05);
        // (slim, a room drawn in the designer: a bar each side of the glass, held off it at both ends)
        if (d.open === 'swing' && !plan.room.slim) L(lw - 0.12, lw - 0.09, 0.9, 1.25, 'pull', 0.14);
        else if (d.open === 'swing') for (const v of [-1, 1]) { const P = (x0, x1, z0, z1, y, t) => box(lp, 'pull', [(s * (x0 + x1)) / 2, (z0 + z1) / 2, v * y], [x1 - x0, z1 - z0, t]); P(lw - 0.094, lw - 0.076, 0.88, 1.28, 0.062, 0.018); for (const z of [0.93, 1.21]) P(lw - 0.091, lw - 0.079, z, z + 0.012, 0.028, 0.056); }
        rec.leaves.push({ kind: d.open === 'slide' ? 'slide' : 'swing', sign: s, rot0: isw ? Math.PI / 2 : 0, lw, x0: isw ? iw.x0 - 0.03 : hu, at: isw ? [iw.x0 - 0.03, 0, -hu] : [hu, 0, iw ? -iw.y0 + 0.03 : 0], parts: lp });
      }
      if (iw) continue;
      if (d.open === 'slide') { const c = at(d.wall, d.x); box(parts, 'frame', [c[0], top + 0.02, -c[1] - 0.12], [0.18, 0.05, 0.06]); }
      if (plan.transom && plan.transom.z1 - top > 0.15) { const A = at(d.wall, a), B = at(d.wall, b); quadV(parts, 'glass', A[0], A[1], B[0], B[1], top + 0.05, plan.transom.z1); bar(parts, 'frame', d.wall, a, b, plan.transom.z1 - 0.05, plan.transom.z1); }
    }
    // (what is built in, js/inside.js N.askBare: columns, steps, rails)
    for (const b of plan.blocks || []) { if (b.ghost) continue; const [x0, y0, x1, y1] = b.rect, key = b.mat || 'paint:' + hex6(b.color), n0 = parts[key] ? parts[key].pos.length : 0; box(parts, key, [(x0 + x1) / 2, (b.z0 + b.z1) / 2, -(y0 + y1) / 2], [x1 - x0, b.z1 - b.z0, y1 - y0]); if (b.rise) for (let p = parts[key].pos, i = n0; i < p.length; i += 3) p[i + 1] += (b.rise * (-p[i + 2] - y0)) / (y1 - y0); if (b.riseX) for (let p = parts[key].pos, i = n0; i < p.length; i += 3) p[i + 1] += (b.riseX * (p[i] - x0)) / (x1 - x0); } // (rise: a handrail's slope, up along the room; riseX: across it)
    // the walls between rooms: both faces, cut round their doors (a header over each), the gaps'
    // jambs and soffits; a free end capped; a wall off the floor (z0) its underside
    const IN_TOP = 2.1;
    (plan.walls || []).forEach((w, wi) => {
      const z0 = w.z0 || 0, gaps = innerGaps(plan, wi), { alongX, lo, hi, cuts: cuts0, P2 } = wallRun(w, gaps), Ht = Math.min(H, w.top || H);
      const cuts = areas ? [...new Set([...cuts0, ...areaEnds(alongX, lo, hi)])].sort((a, b) => a - b) : cuts0;
      const seg = (key, A, B, za, zb) => quadV(parts, key, A[0], A[1], B[0], B[1], za, zb);
      // a face at the wall's side q (0: the low side, 1: the high), from u0 to u1, za to zb, facing out
      // (only the partition's face toward the front room is the front's paint)
      const K = (q) => ((wi === 0 || w.hall) && q === 0 ? 'wall' : 'backwall');
      const outOf = (q) => (alongX ? [0, q ? 1 : -1] : [q ? 1 : -1, 0]);
      const face = (q, u0, u1, za, zb) => { if (za < 0.001 && zb > 0.3) foot(P2(u0, q), P2(u1, q), outOf(q), K(q) === 'backwall' && !w.hall); const rev = alongX ? q === 1 : q === 0, k = K(q), A = P2(rev ? u1 : u0, q), B = P2(rev ? u0 : u1, q); if (areas) { const m = P2((u0 + u1) / 2, q), e = q ? 0.1 : -0.1; if (areaV(m[0] + (alongX ? 0 : e), m[1] + (alongX ? e : 0), A, B, za, zb)) return; } if (k === 'wall' && wi === 0 && alongX) paintV(k, 'back', A, B, za, zb); else seg(k, A, B, za, zb); };
      // a face across the wall's thickness at u, facing +u (dir 1) or -u (dir -1)
      const end = (u, dir, za, zb) => { const f = alongX === dir > 0; seg('backwall', P2(u, f ? 0 : 1), P2(u, f ? 1 : 0), za, zb); };
      for (let i = 0; i < cuts.length - 1; i++) {
        const u0 = cuts[i], u1 = cuts[i + 1], mid = (u0 + u1) / 2, g = gaps.find(([a, b]) => mid > a && mid < b);
        for (const q of [0, 1]) face(q, u0, u1, g ? g.top || IN_TOP : z0, Ht);
        if (g && g.sill) for (const q of [0, 1]) face(q, u0, u1, z0, g.sill);
      }
      // (each gap's jambs, facing into it, and its soffit; a window's sill)
      for (const g of gaps) { const [a, b] = g, top = g.top || IN_TOP, sl = g.sill || 0; end(a, 1, sl, top); end(b, -1, sl, top); const A = P2(a, 0), B = P2(b, 1); quadH(parts, 'backwall', A[0], A[1], B[0], B[1], top, true); if (sl) quadH(parts, 'backwall', A[0], A[1], B[0], B[1], sl, false); }
      for (const g of gaps) { const d = plan.doors.find((e) => e.wall === 'inner' && e.wi === wi && Math.abs(e.x - (g[0] + g[1]) / 2) < 0.02); if (g.sill || z0 > 0 || !d || d.leaf || d.fixed || d.kind === 'vault' || d.open === 'slide' || g[1] - g[0] > 3 || (d.leaves || 1) > 1) continue; for (const q of [0, 1]) casing((u) => P2(u, q), g[0], g[1], lo, hi, g.top || IN_TOP, outOf(q), K(q) === 'backwall' && !w.hall); }
      if (w.caps) { end(lo, -1, z0, Ht); end(hi, 1, z0, Ht); }
      if (z0 > 0) quadH(parts, 'backwall', w.x0, w.y0, w.x1, w.y1, z0, true);
      if (Ht < H) quadH(parts, 'backwall', w.x0, w.y0, w.x1, w.y1, Ht, false);
    });
    // (a big box's entry vestibule: a low box under the open deck, its lid both faces)
    if (plan.vestibule) { const [x0, y0, x1, y1] = plan.vestibule, vh = plan.vestibule[4] || 3; quadH(parts, 'backwall', x0, y0, x1, y1, vh, true); quadH(parts, 'backwall', x0, y0, x1, y1 + WALL_T, vh + 0.002, false); }
    // a restroom's tile wainscot, 1.2 m up its four walls (3 mm proud), round its door
    for (const rm of plan.rooms || []) {
      if (!rm.tile) continue;
      const [x0, y0, x1, y1] = rm.rect, e = 0.003, TZ = 1.2;
      const gapsOn = (y) => plan.doors.filter((d) => d.wall === 'inner' && !sideways(plan, d) && Math.abs(d.at[1] - y) < 0.2 && d.x > x0 && d.x < x1).map((d) => [d.x - d.w / 2, d.x + d.w / 2]);
      const gapsAt = (x) => plan.doors.filter((d) => sideways(plan, d) && Math.abs(d.at[0] - x) < 0.2 && d.x > y0 && d.x < y1).map((d) => [d.x - d.w / 2, d.x + d.w / 2]);
      const spans = (a, b, gaps) => { const out = []; let u = a; for (const [g0, g1] of gaps.sort((p, q) => p[0] - q[0])) { if (g0 > u) out.push([u, g0]); u = Math.max(u, g1); } if (u < b) out.push([u, b]); return out; };
      for (const [a, b] of spans(x0, x1, gapsOn(y0 - WALL_T / 2))) quadV(parts, 'tile', b, y0 + e, a, y0 + e, 0, TZ);
      for (const [a, b] of spans(x0, x1, gapsOn(y1 + WALL_T / 2))) quadV(parts, 'tile', a, y1 - e, b, y1 - e, 0, TZ);
      for (const [a, b] of spans(y0, y1, gapsAt(x0 - WALL_T / 2))) quadV(parts, 'tile', x0 + e, a, x0 + e, b, 0, TZ);
      for (const [a, b] of spans(y0, y1, gapsAt(x1 + WALL_T / 2))) quadV(parts, 'tile', x1 - e, b, x1 - e, a, 0, TZ);
    }
    // (cut round the stairs up)
    const up0 = [...(plan.pieces || []).filter((p) => p.ceilHole).map((p) => p.ceilHole), ...(plan.ceilCuts || [])], upOwn = (areas || []).filter((a) => a.finish && a.finish.ceiling != null);
    for (const c of minus([[0, 0, W, D]], [...up0, ...upOwn.map((a) => a.rect)])) quadH(parts, 'ceiling', c[0], c[1], c[2], c[3], H, true);
    for (const a of upOwn) for (const c of minus([a.rect], up0)) quadH(parts, 'ceil:' + hex6(a.finish.ceiling), c[0], c[1], c[2], c[3], H, true);
    for (const q of plan.rooms || []) if (q.top && q.top < H) quadH(parts, 'ceiling', q.rect[0], q.rect[1], q.rect[2], q.rect[3], q.top, true); // (a low room under a high roof: its own ceiling)
    // (a glass ceiling: white bars across it both ways, the panes about a meter and a half)
    for (const a of upOwn) if (a.finish.laylight) { const [x0, y0, x1, y1] = a.rect, nx = Math.max(1, Math.round((x1 - x0) / 1.5)), ny = Math.max(1, Math.round((y1 - y0) / 1.5)); for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, h = i % 3 ? 0.03 : 0.08; quadH(parts, 'ceil:f4f2ec', Math.max(x0, x - h), y0, Math.min(x1, x + h), y1, H - 0.006, true); } for (let i = 0; i <= ny; i++) { const y = y0 + ((y1 - y0) * i) / ny, h = i % 3 ? 0.03 : 0.08; quadH(parts, 'ceil:f4f2ec', x0, Math.max(y0, y - h), x1, Math.min(y1, y + h), H - 0.01, true); } }
    // (a big box: no ceiling under its roof, the painted steel deck and its open-web joists across
    // the room every 1.8 m (their top and bottom chords), the girders front to back every 12 m)
    if (bigBox) {
      // (they stop at a stairwell or elevator going up: ax 0 along the width, 1 along the depth)
      const clear = (ax, v, t, len) => { let l = [[0, len]]; for (const c of up0) if (v + t > c[1 - ax] && v - t < c[3 - ax]) l = l.flatMap(([a, b]) => (c[ax + 2] <= a || c[ax] >= b ? [[a, b]] : [[a, c[ax]], [c[ax + 2], b]])).filter(([a, b]) => b - a > 0.02); return l; };
      for (let y = 1.8; y < D - 0.5; y += 1.8) for (const [a, b] of clear(0, y, 0.05, W)) { box(parts, 'joist', [(a + b) / 2, H - 0.04, -y], [b - a, 0.06, 0.1]); box(parts, 'joist', [(a + b) / 2, H - 0.6, -y], [b - a, 0.06, 0.1]); }
      const nG = Math.max(1, Math.round(W / 12));
      for (let i = 1; i < nG; i++) for (const [a, b] of clear(1, (W * i) / nG, 0.14, D)) box(parts, 'joist', [(W * i) / nG, H - 0.45, -(a + b) / 2], [b - a, 0.8, 0.28], Math.PI / 2);
    }
    // the lights: each fixture's own (family light, meta.lights), and under each ceiling piece; a
    // room with no light of its own gets rows of lit ceiling panels. Lights a metre apart are merged
    // (their power summed), so a row of candles or a festoon is one light.
    const lights = I.planLights(plan);
    const lit = (zi) => lights.some((l) => l.zone === zi);
    // (a room with no light of its own: rows of panels; none hangs in the hole a stairs goes up through)
    const open = (x, y) => up0.some((c) => x > c[0] - 0.1 && x < c[2] + 0.1 && y > c[1] - 0.1 && y < c[3] + 0.1);
    const panelsIn = (zone, x0, y0, x1, y1) => {
      const nx = Math.max(1, Math.round((x1 - x0) / 2.5)), ny = Math.max(1, Math.round((y1 - y0) / 2.5));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / nx, y = y0 + ((y1 - y0) * (j + 0.5)) / ny, hw = Math.min(0.6, (x1 - x0) / 2 - 0.2);
        if (!open(x, y)) quadH(parts, 'panel', x - hw, y - 0.15, x + hw, y + 0.15, H - 0.01, true);
        lights.push({ at: [x, H - 0.3, -y], warm: false, color: 0xfffaf0, power: 5, range: 7, zone, panel: true });
      }
    };
    const rms = plan.rooms && plan.rooms.length ? plan.rooms : [{ rect: [0, 0, W, D] }];
    if (!lit(0)) {
      const f = rms[0].rect;
      for (let x = 1.25; x < f[2]; x += 2.5) for (let y = 1.5; y < f[3]; y += 2.5) {
        if (!open(x, y)) quadH(parts, 'panel', x - 0.6, y - 0.15, x + 0.6, y + 0.15, H - 0.01, true);
        lights.push({ at: [x, H - 0.3, -y], warm: false, color: 0xfffaf0, power: 5, range: 7, zone: 0, panel: true });
      }
    }
    rms.forEach((rm, i) => { if (i && rm.kind !== 'chase' && !lit(i)) panelsIn(i, ...rm.rect); }); // (a chase: closed, dark)
    if (areas) for (const l of lights) if (l.panel) areaLit(plan, l);
    // the cellar (plan.cellar, cellarOf): its floor at z, its walls, the underside of the floor over
    // it cut round the way down
    const cl = plan.cellar;
    if (cl) {
      const [x0, y0, x1, y1] = cl.rect, z = cl.z, zc = -0.25;
      quadH(parts, 'floor:floor.sealed-concrete.0', x0, y0, x1, y1, z + 0.001);
      for (const f of minus([cl.rect], holes0)) quadH(parts, 'cellarceil', f[0], f[1], f[2], f[3], zc, true);
      quadV(parts, 'cellarwall', x1, y0, x0, y0, z, zc); quadV(parts, 'cellarwall', x0, y1, x1, y1, z, zc);
      quadV(parts, 'cellarwall', x0, y0, x0, y1, z, zc); quadV(parts, 'cellarwall', x1, y1, x1, y0, z, zc);
    }
    return { parts, doors, lights };
  };
  // I.roomLights(plan, shellLights): the room's lamps for the shader (js/furnish.js F.setRoomLights):
  // every fixture's own, up to F.ROOM_LIGHTS, and the shell's ceiling panels where a room has none;
  // each with its room's box (the room frame's x, z) to light only that room.
  // (each trade's lamps: gain on their power, the fill off its surfaces (bounce; wall, a floor under
  // what the walls get), spill the share of their spill kept, up the share a bare lamp (a lantern, a
  // globe, a festoon) sends above it: a bar dim, its ceiling dark and the screens the brightest
  // thing; a diner bright and warm; a konbini brightest). tint: [color, share] the lamps' color
  // drawn toward, whatever the look's lamps: a konbini's cool fluorescent white)
  I.LIGHT_LEVELS = {
    // (a bar of a few cans on black walls lifted till its seats read, still the dimmest of them)
    bar: { even: 0.36, lift: 1, gain: 0.8, bounce: 0.04, wall: 3.5, spill: 0.35, up: 0.1 }, diner: { gain: 1.1, bounce: 0.2, wall: 0.1, spill: 1, up: 1 },
    konbini: { gain: 1.25, bounce: 0.2, wall: 0.1, spill: 1, up: 1, tint: [0xeef4ff, 0.85] }, cafe: { even: 0.4, lift: 1, gain: 1.1, bounce: 0.13, wall: 0.4, spill: 0.7, up: 0.7, tint: [0xfff4e4, 0.4] },
    bank: { even: 0.62, gain: 1.1, bounce: 0.25, wall: 0.1, spill: 1, up: 1 }, laundromat: { gain: 1.2, bounce: 0.25, wall: 0.1, spill: 1, up: 1, tint: [0xf2f6ff, 0.6] },
    cleaners: { gain: 1.15, bounce: 0.25, wall: 0.1, spill: 1, up: 1, tint: [0xf4f6fa, 0.4] },
    izakaya: { gain: 0.95, bounce: 0.1, wall: 1.2, spill: 0.6, up: 0.5, tint: [0xffe2b8, 0.3] },
    // (a restaurant warm and even, its kind's dim taking a steakhouse and a bistro down)
    restaurant: { even: 0.65, lift: 1, gain: 1.0, bounce: 0.13, wall: 0.6, spill: 0.75, up: 0.6, tint: [0xfff4e4, 0.42] },
    // (the stair and the floors over a shop: warm white lamps, pale walls, js/upstairs.js)
    // (a drawn building's halls: dark paneling still reads, js/inside-live.js)
    restroom: { gain: 1.8, bounce: 0.3, wall: 0.5, spill: 1, up: 1, tint: [0xfff8ee, 0.5] }, // (a room of its own: few lamps, close walls)
    'bare-room': { gain: 1.3, bounce: 0.22, wall: 0.2, spill: 1, up: 1, tint: [0xfffaf2, 0.6] }, // (walls and lamps alone, js/inside-plan.js P.bare)
    'club-hall': { gain: 1.5, bounce: 0.16, wall: 1.6, spill: 1, up: 1 },
    // (a works: a tall shed under plain white lamps)
    works: { gain: 1.2, bounce: 0.25, wall: 0.1, spill: 1, up: 1, tint: [0xf4f7fb, 0.8] },
    // (a barn: a few lamps, daylight at its doors and windows, old boards that must still read, js/barn-inside.js)
    barn: { gain: 3.1, bounce: 1.6, wall: 0.8, spill: 1, up: 1, tint: [0xfff1dc, 0.4] },
    // (a farm's cold store: white tubes on white panels, js/barn-rooms.js)
    'cold-room': { gain: 2.5, bounce: 0.55, wall: 0.5, spill: 1, up: 1, tint: [0xe9f2ff, 0.92] },
    flats: { gain: 2.1, bounce: 1.3, wall: 1.2, spill: 1, up: 1, tint: [0xfff6ea, 0.45] },
  };
  // (a school: plain white tubes all through, none of a shop's warm lamps)
  for (const k of ['school-hall', 'school-lobby', 'school-office', 'classroom', 'science-lab', 'art-room', 'school-library', 'school-cafeteria', 'gym', 'gym-lockers', 'auditorium', 'band-room']) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xfbfcfc, 0.9] };
  // (a museum: clean white light in its halls and workrooms; its shows a little warmer, on dark walls)
  for (const k of ['museum-hall', 'museum-lobby', 'museum-collections', 'conservation-lab']) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xfbfcfc, 0.9] };
  for (const k of ['exhibit-whaling', 'exhibit-jazz', 'exhibit-photography', 'exhibit-painter']) I.LIGHT_LEVELS[k] = { gain: 1.15, bounce: 0.16, wall: 0.3, spill: 1, up: 1, tint: [0xfff6ea, 0.6] };
  // (a police station: plain bright light; dispatch dimmer, for its screens)
  // (under the ground floor: bare tubes, a little yellow)
  for (const k of ['cellar-hall', 'mechanical-room', 'basement-storage', 'firing-range', 'old-cells', 'cold-case-store', 'found-property', 'exhibit-workshop', 'old-vault', 'server-room', 'maker-space', 'old-engine-company', 'hose-washing', 'search-maze']) I.LIGHT_LEVELS[k] = { gain: 1.0, bounce: 0.14, wall: 0.12, spill: 1, up: 0.8, tint: [0xfff8ea, 0.9] };
  for (const k of ['police-hall', 'police-lobby', 'police-records', 'community-room', 'patrol-room', 'armory', 'patrol-gear', 'evidence-room', 'custody', 'interview-room', 'sally-port', 'detective-bureau', 'chiefs-office', 'police-conference', 'police-break', 'sergeants-office', 'police-gym', 'crime-lab', 'police-lockers', 'fire-hall', 'engine-bays', 'turnout-room', 'wash-down', 'air-room', 'watch-office', 'crew-laundry', 'fire-lobby', 'training-room', 'pole-landing', 'pole-room', 'hose-room', 'first-aid-room', 'medical-supply', 'fire-shop', 'day-room', 'fire-kitchen', 'bunk-room', 'hose-tower', 'fire-chief', 'fire-officers', 'fire-gym', 'crew-lockers']) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xfbfcfc, 0.9] };
  // (a town hall: plain bright light in its offices; warmer where people meet and in the mayor's; bare tubes under the ground)
  for (const k of ['town-hall-hall', 'town-lobby', 'town-clerk', 'tax-collector', 'permit-office', 'town-records', 'town-offices', 'town-break-room']) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xfbfcfc, 0.9] };
  for (const k of ['council-chamber', 'hearing-room', 'mayors-office', 'town-meeting-room', 'historical-society']) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.2, spill: 1, up: 1, tint: [0xfff6ea, 0.7] };
  for (const k of ['fallout-shelter', 'voting-storage', 'holiday-storage']) I.LIGHT_LEVELS[k] = { gain: 1.0, bounce: 0.14, wall: 0.12, spill: 1, up: 0.8, tint: [0xfff8ea, 0.9] };
  // (a hospital: plain white panels all through; warmer in the quiet rooms and under the ground, low where films are read)
  for (const k of ['hospital-hall', 'hospital-lobby', 'hospital-check-in', 'hospital-waiting', 'emergency-waiting', 'triage', 'emergency-ward', 'trauma-room', 'cast-room', 'isolation-room', 'blood-draw', 'hospital-lab', 'blood-bank', 'security-post', 'staff-lounge', 'hospital-receiving', 'ultrasound-room', 'x-ray-room', 'ct-suite', 'mri-suite', 'hospital-pharmacy', 'hospital-cafeteria', 'patient-room', 'kids-room', 'birth-room', 'nursery', 'intensive-care', 'recovery-ward', 'operating-room', 'scrub-room', 'scope-room', 'sterile-processing', 'anesthesia-store', 'equipment-store', 'supply-room', 'linen-closet', 'cleaning-closet', 'scrubs-lockers', 'staff-shower', 'nurses-station', 'medicine-room', 'hospital-playroom', 'hospital-therapy', 'hospital-billing', 'hospital-laundry', 'morgue']) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xfbfcfc, 0.9] };
  for (const k of ['hospital-chapel', 'hospital-director', 'hospital-meetings', 'on-call-room']) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.2, spill: 1, up: 1, tint: [0xfff6ea, 0.7] };
  for (const k of ['hospital-records', 'generator-room', 'hospital-workshop', 'main-stores', 'electrical-closet', 'oxygen-store', 'old-equipment', 'old-ward', 'old-operating-theater', 'old-water-cure', 'old-apothecary', 'specimen-room']) I.LIGHT_LEVELS[k] = { gain: 1.0, bounce: 0.14, wall: 0.12, spill: 1, up: 0.8, tint: [0xfff8ea, 0.9] };
  // <navy light>
  // (a Navy base: plain bright light, warmer for the officers, low where screens are watched, bare bulbs in the battery)
  for (const k of ["navy-personnel", "duty-office", "quarterdeck", "navy-classroom", "navy-armory", "navy-brig", "night-bunks", "navy-briefing", "charts-and-plans", "navy-meeting-room", "secure-files", "navy-records", "navy-operations", "navy-legal", "navy-press", "radar-room", "harbor-control", "navy-hall"]) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xfbfcfc, 0.9] };
  for (const k of ["navy-senior-office", "wardroom", "captains-office", "navy-chapel"]) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.2, spill: 1, up: 1, tint: [0xfff6ea, 0.7] };
  for (const k of ["base-security", "navy-intelligence", "command-room", "navy-radio-room"]) I.LIGHT_LEVELS[k] = { gain: 0.85, bounce: 0.14, wall: 0.1, spill: 1, up: 0.9, tint: [0xf4f8fc, 0.8] };
  for (const k of ["navy-generator", "navy-pumps", "base-stores", "tunnel-landing", "emergency-stores"]) I.LIGHT_LEVELS[k] = { gain: 1.0, bounce: 0.14, wall: 0.12, spill: 1, up: 0.8, tint: [0xfff8ea, 0.9] };
  for (const k of ["bunker-guard-post", "plotting-room", "phone-exchange", "battery-officer", "shell-store", "old-generator", "bunker-bunks", "bunker-galley", "bunker-washroom", "powder-store", "gun-battery", "tunnel-hall"]) I.LIGHT_LEVELS[k] = { gain: 0.62, bounce: 0.14, wall: 0.12, spill: 1, up: 0.7, tint: [0xfff0d8, 0.85] };
  // </navy light>
  // <harbor light>
  for (const k of ["barracks-lobby", "study-hall", "barracks-laundry", "barracks-supplies", "navy-galley", "navy-gym", "navy-mat-room", "base-clinic-desk", "base-clinic", "base-dentist", "boat-bays", "dive-locker", "boat-ready-room", "boat-gear", "engine-shop", "machine-shop", "boat-paint-shop", "rope-loft", "navy-lockers", "navy-showers", "navy-break", "pass-office", "gate-guard-room"]) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xfbfcfc, 0.9] };
  for (const k of ["navy-kitchen", "barracks-lounge", "barracks-games", "barracks-room", "chiefs-mess", "navy-counselor", "navy-mess"]) I.LIGHT_LEVELS[k] = { gain: 1.05, bounce: 0.14, wall: 0.2, spill: 1, up: 1, tint: [0xfff4e4, 0.7] };
  for (const k of ["weapons-magazine", "bunk-bay", "bikes-and-boards"]) I.LIGHT_LEVELS[k] = { gain: 0.95, bounce: 0.14, wall: 0.12, spill: 1, up: 0.9, tint: [0xfaf8f0, 0.9] };
  // </harbor light>
  I.LIGHT_LEVELS['reading-room'] = { gain: 0.8, bounce: 0.12, wall: 0.1, spill: 1, up: 0.8, tint: [0xf4f8fc, 0.8] };
  I.LIGHT_LEVELS['dispatch-center'] = { gain: 0.95, bounce: 0.14, wall: 0.1, spill: 1, up: 1, tint: [0xf4f8fc, 0.8] };
  const tinted = (c, t) => {
    if (!t) return c;
    const ch = (v, k) => (v >> k) & 255, m = (k) => Math.round(ch(c, k) + (ch(t[0], k) - ch(c, k)) * t[1]);
    return (m(16) << 16) | (m(8) << 8) | m(0);
  };
  // (a place with no light of its own above: as its definition says it is lit (venues/*.json, style.light), else a shop's
  // plain bright. Its lamps drawn toward white, the way an eye takes a room it stands in: a warm lamp's own color laid on
  // every wall is orange)
  const MOODS = { bright: { even: 0.62, gain: 1.2, bounce: 0.17, wall: 0.1, spill: 1, up: 1, tint: [0xfffaf3, 0.7] }, warm: { even: 0.5, gain: 1.15, bounce: 0.15, wall: 0.1, spill: 1, up: 1, tint: [0xfff6ea, 0.65] }, dim: { gain: 1, bounce: 0.09, wall: 0.03, spill: 1, up: 1, tint: [0xfff4e4, 0.25] } };
  const moodOf = (room) => { const d = room.place && MB.venueDefs && MB.venueDefs[room.place], l = d && d.style && d.style.light; return MOODS[l] ? l : room.recipe === 'gaming' ? 'dim' : /^(home|hall)$/.test(room.recipe) ? 'warm' : 'bright'; };
  // (even: about as much light on every square meter whatever lamps were rolled, thirty track lights or six cans, the way
  // an eye settles to a room: each room's lamps up or down toward it, not all the way; what cans leave dark, the ceiling
  // and the walls, more off the floor. A lamp's light: its power by the share of the ball it shines into)
  const flux = (l) => l.power * (l.dir ? ((1 - Math.cos(l.angle)) / 2) * 0.8 + (l.spill || 0) * 0.5 : 0.75);
  const lightOn = (lamps, rect) => lamps.reduce((s, l) => s + flux(l), 0) / Math.max(1, (rect[2] - rect[0]) * (rect[3] - rect[1]));
  const evened = (lamps, rms, to, lift) => { const k = rms.map((r, z) => { const e = lightOn(lamps.filter((l) => l.zone === z), r.rect); return e > 0 ? Math.max(lift ? 1 : 0.5, Math.min(lift ? 2.8 : 1.5, Math.pow(to / e, 0.55))) : 1; }); return lamps.map((l) => (k[l.zone] ? Object.assign(l, { power: l.power * k[l.zone] }) : l)); };
  // (lift: a place meant to be dim, only ever up: a steakhouse of a few cans was black)
  // (the level as its lamps, I.roomLights', leave it)
  I.roomLevelOf = (plan, lamps) => {
    const L = I.roomLevel(plan); if (!L.even || !lamps || !lamps.length) return L;
    const rms = plan.rooms && plan.rooms.length ? plan.rooms : [{ rect: [0, 0, plan.room.W, plan.room.D] }], big = rms.reduce((b, r, i) => ((r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1]) > (rms[b].rect[2] - rms[b].rect[0]) * (rms[b].rect[3] - rms[b].rect[1]) ? i : b), 0), e = lightOn(lamps.filter((l) => l.zone === big), rms[big].rect);
    return e > 0 ? Object.assign({}, L, { bounce: L.bounce * Math.max(L.lift ? 1 : 0.8, Math.min(L.lift ? 4 : 2.4, Math.pow(L.even / e, 0.5))) }) : L;
  };
  I.roomLevel = (plan) => {
    const L = I.LIGHT_LEVELS[plan.room.light] || I.LIGHT_LEVELS[plan.room.place] || (/^(restaurant|cafe)$/.test(plan.room.recipe) && moodOf(plan.room) === 'bright' && plan.room.place ? MOODS.bright : null) || I.LIGHT_LEVELS[plan.room.recipe] || MOODS[moodOf(plan.room)];
    // (a dive darker still, a cocktail lounge darker again: the kind's dim, I.VENUES)
    const v = I.venue(plan.room);
    return v && v.dim ? Object.assign({}, L, { gain: L.gain * v.dim }, L.even ? { even: L.even * v.dim } : null) : L;
  };
  I.roomLights = (plan, shellLights) => {
    const lv = I.roomLevel(plan);
    const { W, D } = plan.room, rms = plan.rooms && plan.rooms.length ? plan.rooms : [{ rect: [0, 0, W, D] }], m = 0.08;
    // (rm.lit: just how far its lamps reach, where rooms stand wall to wall, js/upstairs.js)
    const box = (zi) => { const q = rms[zi] || rms[0], r = q.rect; if (q.lit) return [q.lit[0], -q.lit[3], q.lit[2], -q.lit[1]]; return [r[0] - m, -r[3] - m, r[2] + m, -r[1] + m]; };
    const panels = (shellLights || []).filter((l) => l.panel).map((l) => Object.assign({}, l, { spot: l.spot || { dir: [0, -1, 0], angle: 1.4, spill: 0, pen: 0.5 } }));
    // (stairs and elevators: an open stair lit from the chandelier over it, a stairwell by the lamp on its back wall, a
    // car by its ceiling. An enclosed one has its own box: it stands outside the hall's)
    const wells = plan.pieces.filter((p) => p.family === 'shaft' && !(p.spec.span === 'top' && /^(grand|straight)$/.test(p.spec.kind)) && !(p.spec.span !== 'bottom' && /^(lift|service)$/.test(p.spec.kind))).map((p) => {
      const r = p.rect, open = /^(grand|straight)$/.test(p.spec.kind), well = p.spec.kind === 'stairwell', h = p.z1 || plan.room.H, q = toRoom([0, well ? p.spec.d / 2 - 0.55 : 0], p.x, p.y, p.a);
      return { at: [q[0], open ? h + 0.4 : well ? (p.spec.span === 'top' ? h - 0.75 : 2.45) : 2.2, -q[1]], warm: true, color: 0xffe6c0, power: open ? 7 : well ? 5 : 2.5, range: open ? 8 : well ? 8 : 3.5, zone: p.zone || 0, own: open ? null : [r[0] - 0.4, -r[3] - 0.4, r[2] + 0.4, -r[1] + 0.4] };
    });
    // (and one over the floor before each elevator, on every floor)
    for (const p of plan.pieces) if (p.family === 'shaft' && /^(lift|service)$/.test(p.spec.kind)) { const q = toRoom([0, -p.spec.d / 2 - 1.5], p.x, p.y, p.a); wells.push({ at: [q[0], plan.room.H - 0.9, -q[1]], warm: true, color: 0xffe6c0, power: 5, range: 5.5, zone: p.zone || 0, own: null }); }
    // (restrooms of their own: a soft light over the whole of each, their downlights reach only the floor)
    if (plan.room.light === 'restroom') for (let k = 0, n = Math.max(1, Math.round(Math.max(W, D) / 3)); k < n; k++) { const f = (k + 0.5) / n; wells.push({ at: [W > D ? W * f : W / 2, plan.room.H - 0.45, -(W > D ? D / 2 : D * f)], warm: false, color: 0xfff4e2, power: 5, range: 6, zone: 0, own: [-m, -D - m, W + m, m] }); }
    const own = I.planLights(plan, { cap: (F.ROOM_LIGHTS || 64) - panels.length - wells.length }).concat(wells);
    // (a bare lamp in a trade that keeps its ceiling dark: a wide cone down, the rest spilled up)
    const bare = lv.up < 1 ? { dir: [0, -1, 0], angle: 1.9, pen: 0.4, spill: lv.up } : null;
    const list = own.concat(panels).slice(0, F.ROOM_LIGHTS || 64).map((l) => (bare && !l.spot ? Object.assign({}, l, { spot: bare, upOnly: 1 }) : l)).map((l) => ({
      at: l.at, color: tinted(l.color != null ? l.color : l.warm ? 0xffe6c0 : 0xfffaf0, lv.tint), power: (l.power != null ? l.power : 5) * lv.gain, range: l.range || 6,
      dir: l.spot ? l.spot.dir : null, angle: l.spot ? l.spot.angle : 0, pen: l.spot ? l.spot.pen : 0.45, spill: l.spot ? (l.upOnly ? l.spot.spill : (l.spot.spill || 0) * lv.spill) : 0, box: l.own || box(l.zone || 0), zone: l.zone || 0,
    }));
    return lv.even ? evened(list, rms, lv.even, lv.lift) : list;
  };
  // the shell's materials (three's terms: colour, roughness, metalness; glass see-through; dark
  // unlit; panel glowing; double: drawn from both sides)
  // (a works' front door and its big ones; apart from the rest, which every saved room was made with)
  const WORKS_MATS = { leaf: { color: 0x7a7e84, rough: 0.6 }, rollup: { color: 0xb4b8bc, rough: 0.5, metal: 0.15 },
    // (a secret door's bookcase)
    bookwood: { color: 0x4a2e1e, rough: 0.55 }, bookred: { color: 0x7a2a26, rough: 0.7 }, bookgreen: { color: 0x2f4d3a, rough: 0.7 }, bookblue: { color: 0x2b3f5e, rough: 0.7 }, booktan: { color: 0xa88a5c, rough: 0.7 }, bookdark: { color: 0x33272b, rough: 0.7 } };
  I.SHELL_MATS = {
    wall: { rough: 0.85, double: true }, ceiling: { color: 0xf2f0ea, rough: 0.9, double: true }, floor: { color: 0xd8d4cc, rough: 0.8 },
    glass: { color: 0xbcd4e0, opacity: 0.22, rough: 0.04, metal: 0.1, double: true }, frame: { color: 0x2c2e30, rough: 0.35, metal: 0.7 },
    door: { color: 0x5a4a3a, rough: 0.6 }, steeldoor: { color: 0x7a7e84, rough: 0.5 },
    vaultsteel: { color: 0xc4c8cc, rough: 0.3, metal: 0.8 }, vaultplate: { color: 0x8a8e92, rough: 0.45, metal: 0.5 }, brass: { color: 0xc9a14a, rough: 0.25, metal: 0.9 }, iron: { color: 0x2a2c30, rough: 0.5, metal: 0.6 }, pull: { color: 0xd8dadc, rough: 0.2, metal: 0.9 }, dark: { color: 0x101012, unlit: true, double: true },
    deck: { color: 0xeceeef, rough: 0.8, double: true }, film: { color: 0xe4e8ea, opacity: 0.96, rough: 0.5, double: true }, joist: { color: 0xdfe1e3, rough: 0.6, metal: 0.2 },
    panel: { color: 0xffffff, glow: 0xfffaf0, glowStrength: 1.4 }, bulb: { color: 0xffd890, glow: 0xffc468, glowStrength: 1.3 }, tile: { color: 0xe4e8e6, rough: 0.3 },
    backwall: { color: 0xe8e5dc, rough: 0.85, double: true },
    accent: { rough: 0.85, double: true },
    // (a cellar's: poured or block foundation walls, the floor's underside over it)
    cellarwall: { color: 0x9c978d, rough: 0.92, double: true }, cellarceil: { color: 0x7d7a74, rough: 0.95, double: true },
  };

  // ---- the room in three.js --------------------------------------------------------------------
  // I.three(THREE, plan, {renderer, lod}): a Group in the room's frame (x along the front, y in, z
  // up; three's (x, z, -y)): floor, walls cut round their openings, the glass in its frames, the
  // doors, the ceiling (named 'ceiling'), the lights and the pieces. Each door is
  // group.userData.doors[i] = {door, leaves: [{obj, kind, sign, lw}], t (0 shut .. 1 open), auto};
  // I.setDoor(d, t) swings or slides its leaves.
  const WALLS = (W, D) => ({ front: [[0, 0], [1, 0], W], back: [[0, D], [1, 0], W], left: [[0, 0], [0, 1], D], right: [[W, 0], [0, 1], D] });
  // the pieces a room is built of (front: without the back rooms' and the cellar's)
  I.piecesFor = (plan, front) => (front ? plan.pieces.filter((p) => !p.zone) : [...plan.pieces, ...((plan.cellar && plan.cellar.pieces) || [])]);
  I.three = (THREE, plan, o = {}) => {
    const it = I.threeSteps(THREE, plan, o);
    let r;
    do r = it.next(); while (!r.done);
    return r.value;
  };
  // the same, a step at a time (a generator: each piece one step; the group its return value), for
  // building a room over several frames. The shell comes from I.shell, a mesh per material.
  // o.set: the room's own lamps and materials (js/furnish.js F.roomSet). o.front: only the front room's
  // pieces (a room seen from down the street: its back rooms' doors are shut).
  I.threeSteps = function* (THREE, plan, o = {}) {
    const grp = new THREE.Group(), lod = o.lod || 0, sh = plan.shell || I.shell(plan), mats = {}; // (plan.shell, plan.mats: a stair and the floors over it, js/upstairs.js)
    const mat = (key) => {
      if (mats[key]) return mats[key];
      if (key === 'floor' && plan.floorMat) return (mats[key] = F.material(THREE, plan.floorMat, o.renderer, o.set));
      if (key.startsWith('floor:')) return (mats[key] = F.material(THREE, key.slice(6).split('#')[0], o.renderer, o.set));
      // (an area's paint, paint:#rrggbb a wall's, ceil:#rrggbb a ceiling's)
      // (the color as named: three takes a hex as sRGB itself; plan.wall and its accent are turned twice
      // below, and their recipes' colors chosen to suit)
      const paint = /^(paint|ceil):(#.+)$/.exec(key);
      // (a big box's ceiling is its roof's painted deck)
      const own = plan.mats && plan.mats[key], m = own || (paint && I.SHELL_MATS[paint[1] === 'ceil' ? 'ceiling' : 'wall']) || I.SHELL_MATS[key === 'ceiling' && plan.room && plan.room.recipe === 'bigbox' ? 'deck' : key] || WORKS_MATS[key] || {}, side = m.double ? THREE.DoubleSide : THREE.FrontSide;
      const ownFrame = (key === 'frame' || key === 'leaf') && plan.room && Array.isArray(plan.room[key]) && plan.room[key];
      // (a set's shell materials are used again by its next room, in that one's colors)
      const kept = o.set && o.set.shell, name = own ? 'own:' + key : paint ? paint[1] + ':' + Object.keys(mats).filter((k) => k.startsWith(paint[1] + ':')).length : ownFrame ? key + (plan.room.slim ? ':slim' : ':own') : m === I.SHELL_MATS.deck ? 'deck' : key === 'ceiling' && plan.grid ? 'ceiling:grid' : key;
      const made = (sm) => { if (kept) { if (kept.has(name)) { const q = kept.get(name); q.color.copy(sm.color); if (q.userData.grid && sm.userData.grid) q.userData.grid.value.copy(sm.userData.grid.value); sm = q; } else kept.set(name, sm); } return (mats[key] = sm); };
      if (m.unlit) { const um = new THREE.MeshBasicMaterial({ color: m.color, side }); um.share = { like: 'unlit' }; return made(um); }
      if (ownFrame) {
        const fc = new THREE.Color().setRGB(ownFrame[0], ownFrame[1], ownFrame[2]), sm = new THREE.MeshStandardMaterial({ color: fc, roughness: key === 'leaf' ? 0.6 : 0.4, metalness: key === 'leaf' ? 0 : 0.25 });
        if (plan.room.slim) { sm.emissive = fc.clone(); sm.emissiveIntensity = 0.45; } // (the room's own lamps never reach the side toward the hall)
        sm.onBeforeCompile = (s2) => F.roomLightShader(THREE, s2, { wall: false, set: o.set });
        sm.share = { like: 'frame', hook: (s2, set) => F.roomLightShader(THREE, s2, { wall: false, set }) };
        return made(sm);
      }
      // (a deep paint turned twice came out black, a hole for a wall: the darker it is, the nearer to its color as named)
      const deep = (c) => { const a = new THREE.Color(c), l = 0.3 * a.r + 0.59 * a.g + 0.11 * a.b, t = Math.max(0, Math.min(1, (0.2 - l) / 0.14)); return a.clone().convertSRGBToLinear().lerp(a, t * t * (3 - 2 * t)); };
      const col = own ? (own.rgb ? new THREE.Color().setRGB(...own.rgb) : new THREE.Color(own.color)) : paint ? new THREE.Color(paint[2]) : key === 'wall' ? deep(plan.wall) : key === 'accent' ? deep(plan.accent ? plan.accent.color : plan.wall) : new THREE.Color(m.color);
      const sm = new THREE.MeshStandardMaterial({ color: col, roughness: m.rough ?? 0.8, metalness: m.metal || 0, side, transparent: m.opacity != null, opacity: m.opacity ?? 1, depthWrite: m.opacity == null, emissive: m.glow || 0, emissiveIntensity: m.glowStrength || 0 });
      // (lit by the room's lamps in the shader, as the pieces are: js/furnish.js F.roomLightShader)
      const isWall = (own && own.wall) || (paint && paint[1] === 'paint') || key === 'wall' || key === 'backwall' || key === 'tile' || key === 'accent';
      // (a metal with nothing to reflect draws black: the door pulls, the vault's steel take the
      // furniture's reflected room, js/furnish.js F.envMap)
      if ((m.metal || 0) > 0.2) { sm.envMap = F.envMap(THREE, o.renderer); sm.envMapIntensity = 0.7; }
      // (paint's stipple and scuffs on what is painted: js/furnish.js F.wearShader)
      const worn = key === 'tile' ? { smudge: 0.2, scuff: 0.1 } : isWall || /^cellar/.test(key) ? { paint: 1, scuff: 0.3, smudge: 0.12 } : key === 'ceiling' || (paint && paint[1] === 'ceil') ? { paint: 1 } : {};
      if (key === 'ceiling' && plan.grid && m !== I.SHELL_MATS.deck) { sm.userData.grid = { value: new THREE.Vector3(plan.grid[0], plan.grid[1], 1) }; worn.grid = sm.userData.grid; }
      const shell = isWall || key === 'ceiling' || (paint && paint[1] === 'ceil');
      sm.onBeforeCompile = (s2) => { F.roomLightShader(THREE, s2, { wall: isWall, shell, set: o.set }); F.wearShader(THREE, s2, worn); };
      // (one for all the rooms, in white: js/room-batch.js. What tells two apart, and the same shader for a shared set)
      sm.share = { like: 'shell' + JSON.stringify([isWall ? 1 : 0, shell ? 1 : 0, worn.smudge || 0, worn.scuff || 0, worn.paint || 0, worn.grid ? 1 : 0]), hook: (s2, set) => { F.roomLightShader(THREE, s2, { wall: isWall, shell, set }); F.wearShader(THREE, s2, worn.grid ? Object.assign({}, worn, { grid: { value: new THREE.Vector3(0, 0, 1) } }) : worn); } };
      return made(sm);
    };
    const meshes = (parts, parent) => {
      for (const key in parts) {
        const p = parts[key], g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nrm, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
        // (a tinted floor, wood, carpet, concrete: the front room's in its rolled color, the stain of
        // its species or its carpet's dye; the material paints detail about a mid grey it multiplies)
        if (key === 'floor' || key.startsWith('floor:')) {
          const lib = MB.furnishMaterials.lib, [fm, ft] = key.slice(6).split('#');
          const fc = ft ? lib[fm] && lib[fm].tint && '#' + ft : key === 'floor' && plan.floorMat && lib[plan.floorMat] && lib[plan.floorMat].tint && plan.floor && plan.floor.colors && plan.floor.colors.floor;
          const c = !fc ? null : ft ? new THREE.Color(fc) : new THREE.Color(fc).convertSRGBToLinear(), k = c ? 1 / 0.8 : 1, va = new Float32Array(p.pos.length);
          for (let i = 0; i < va.length; i += 3) { va[i] = c ? Math.min(1, c.r * k) : 1; va[i + 1] = c ? Math.min(1, c.g * k) : 1; va[i + 2] = c ? Math.min(1, c.b * k) : 1; }
          g.setAttribute('color', new THREE.Float32BufferAttribute(va, 3));
        }
        const m = new THREE.Mesh(g, mat(key));
        m.name = key; m.receiveShadow = key !== 'glass' && key !== 'dark';
        m.castShadow = key === 'frame' || key === 'door' || key === 'pull';
        parent.add(m);
      }
    };
    meshes(sh.parts, grp);
    // each door's leaves on their own pivots
    grp.userData.doors = sh.doors.map((d) => ({ door: d.door, auto: d.auto, fixed: !!d.fixed, t: d.fixed ? 1 : 0, leaves: d.leaves.map((l) => {
      const piv = new THREE.Group();
      piv.position.set(...l.at); piv.rotation.y = l.rot0;
      meshes(l.parts, piv); grp.add(piv);
      return { obj: piv, kind: l.kind, sign: l.sign, rot0: l.rot0, lw: l.lw, x0: l.x0, at: l.at };
    }) }));
    // the room's lamps, every one, lit in the shader (js/furnish.js F.setRoomLights; the uniforms
    // shared, so loaded here for a room shown where it is built, at the world's origin: the review
    // sheet; the game loads them itself once the room stands in the city, js/interiors-live.js)
    grp.userData.roomLights = I.roomLights(plan, sh.lights);
    grp.userData.roomLevel = I.roomLevelOf(plan, grp.userData.roomLights);
    if (o.lights !== false) F.setRoomLights(THREE, grp.userData.roomLights, null, grp.userData.roomLevel);
    // (the glow round those that hang where you see them: not the cans and panels in the ceiling)
    if (F.glows && plan.room && !plan.up) {
      const hung = plan.pieces.filter((p) => /pendant|chandelier|lamp|sconce|light/.test(p.family) && !p.flat && !/^(troffer|batten|linear|downlight|track)$/.test(p.spec.kind)), seen = grp.userData.roomLights.filter((l) => l.at[1] < plan.room.H - 0.3 && hung.some((p) => Math.hypot(p.x - l.at[0], -p.y - l.at[2]) < 0.45));
      const gl = seen.length ? F.glows(THREE, seen) : null; if (gl) grp.add(gl);
    }
    // (and the light worked out for it, js/room-light.js: here for the same review sheets, in the game by the workers)
    if (o.lights !== false && MB.roomLight) F.setRoomShade(THREE, F.roomShade(THREE, MB.roomLight.solve(Object.assign(MB.roomLight.ask(plan, grp.userData.roomLights), { shape: (s) => F.grouped(s, 1) }))));
    // (each spec built once, its copies sharing the geometry: a room's chairs are all one chair;
    // o.built: specs already built at this lod, by their JSON)
    // The back rooms' pieces each in their room's group (grp.userData.zones[i], i its index in
    // plan.rooms), always shown; each door's zone: the room it opens into
    const zones = (grp.userData.zones = {});
    grp.userData.doors.forEach((rec) => { const zi = I.doorZone(plan, rec.door); if (zi) rec.zone = zi; });
    const made = new Map(), at = new Map();
    for (const p of o.bare ? [] : I.piecesFor(plan, o.front)) { // (bare: its pieces are drawn together by the caller)
      const key = JSON.stringify(p.spec);
      if (!made.has(key)) { made.set(key, F.three(THREE, p.spec, lod, o.renderer, o.built ? o.built.get(key) : null, o.set)); yield p.spec.family; }
      // (the copies of a spec in one room drawn together: an InstancedMesh, one draw a material)
      const k2 = key + '|' + (p.zone || 0);
      if (!at.has(k2)) at.set(k2, { key, zone: p.zone || 0, ps: [] });
      at.get(k2).ps.push(p);
    }
    const parentOf = (zi) => {
      if (!zi) return grp;
      if (!zones[zi]) { zones[zi] = new THREE.Group(); zones[zi].name = 'zone:' + zi; grp.add(zones[zi]); }
      return zones[zi];
    };
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
    for (const { key, zone, ps } of at.values()) {
      const src = made.get(key);
      let mesh;
      if (ps.length === 1) {
        mesh = src.parent ? src.clone() : src;
        mesh.position.set(ps[0].x, ps[0].z, -ps[0].y); mesh.rotation.y = ps[0].a;
      } else {
        mesh = new THREE.InstancedMesh(src.geometry, src.material, ps.length);
        ps.forEach((p, i) => mesh.setMatrixAt(i, M4.compose(V.set(p.x, p.z, -p.y), Q.setFromAxisAngle(UP, p.a), S1)));
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.computeBoundingSphere) mesh.computeBoundingSphere(); else mesh.frustumCulled = false;
        mesh.castShadow = src.castShadow; mesh.receiveShadow = src.receiveShadow;
        mesh.userData = Object.assign({}, src.userData, { count: ps.length });
      }
      parentOf(zone).add(mesh);
    }
    return grp;
  };
  // the back room (its index in plan.rooms) a door between rooms opens into, or 0 (d.into: the side
  // it leads to, when it swings the other way: the vault's door)
  I.doorZone = (plan, d) => {
    if (d.wall !== 'inner') return 0;
    return backRoom(plan, d, (d.into || d.swing || 1) * 0.3);
  };
  const backRoom = (plan, d, off) => {
    const sw = sideways(plan, d), x = sw ? d.at[0] + off : d.x, y = sw ? d.x : d.at[1] + off;
    const zi = (plan.rooms || []).findIndex((z, i) => i > 0 && x > z.rect[0] && x < z.rect[2] && y > z.rect[1] && y < z.rect[3]);
    return zi > 0 ? zi : 0;
  };
  // a door t of the way open (0 shut, 1 open): swing doors turn 90 degrees into the room, sliders
  // slide over the glass beside them
  I.setDoor = (rec, t) => {
    rec.t = Math.max(0, Math.min(1, t));
    const e = rec.t * rec.t * (3 - 2 * rec.t);
    for (const l of rec.leaves) {
      if (l.kind === 'swing') l.obj.rotation.y = l.rot0 + l.sign * e * (Math.PI / 2);
      else {
        // (along its wall, and 5 cm off it)
        const u = -l.sign * e * (l.lw - 0.04), c = Math.cos(l.rot0 || 0), s = Math.sin(l.rot0 || 0);
        l.obj.position.x = l.x0 + u * c + 0.05 * e * s; l.obj.position.z = (l.at ? l.at[2] : 0) - u * s + 0.05 * e * c;
      }
    }
  };

  // What the walker bumps into and stands on, in the room's frame (x, y, height; 9 numbers a
  // triangle): the floor, the walls (the front door's gap left open while it is open), the pieces'
  // collision boxes (not the things on tops, nor the lamps), and each shut door's leaves.
  // (o.leaves: an open door between rooms stands where it swung to, a wall to walk round; an engine
  // whose leaves collide on their own leaves it out)
  I.solids = (plan, open = [], o = {}) => {
    const { W, D, H } = plan.room, out = [];
    const tri = (a, b, c) => out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const quadV = (A, B, z0, z1) => { tri([A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z1]); tri([A[0], A[1], z0], [B[0], B[1], z1], [A[0], A[1], z1]); };
    // (the floor cut round its holes: stairs down, an open hatch; their treads and shafts are the
    // pieces' own boxes)
    for (const [x0, y0, x1, y1] of minus([[0, 0, W, D]], floorHoles(plan))) { tri([x0, y0, 0], [x1, y0, 0], [x1, y1, 0]); tri([x0, y0, 0], [x1, y1, 0], [x0, y1, 0]); }
    const WL = WALLS(W, D), at = (wall, u) => { const [p, d] = WL[wall]; return [p[0] + d[0] * u, p[1] + d[1] * u]; }, bows = bowsOf(plan);
    for (const q of bows) for (const r of q.runs) { if (r.deep > 0.004) { const [a, b, c, e] = r.quad.map((p) => [p[0], p[1], 0]); tri(a, b, c); tri(a, c, e); } if (r.len > 0.02) quadV(r.A, r.B, 0, H); }
    for (const wall in WL) {
      const len = WL[wall][2], gaps = plan.doors.filter((d, i) => d.wall === wall && (d.wall === 'front' || (d.wall === 'back' && d.out) || d.kind === 'opening')).map((d) => [d.x - d.w / 2, d.x + d.w / 2, d.top || 2.2]).concat(bows.filter((q) => q.wall === wall).map((q) => [q.a, q.b, H]));
      // (past: ways through it that are not at the floor, the head of a stair; js/inside.js N.askBare)
      const past = (plan.windows || []).filter((w) => w.pass && w.wall === wall), run = !past.length ? (a, b, z0) => quadV(at(wall, a), at(wall, b), z0, H) : (a, b, z0) => {
        const us = [...new Set([a, b, ...past.flatMap((w) => [w.a, w.b])])].filter((v) => v >= a && v <= b).sort((p, q) => p - q);
        for (let i = 0; i < us.length - 1; i++) { const m = (us[i] + us[i + 1]) / 2, w = past.find((q) => m > q.a && m < q.b), A = at(wall, us[i]), B = at(wall, us[i + 1]); if (!w) quadV(A, B, z0, H); else { if (w.sill > z0) quadV(A, B, z0, w.sill); if (w.head < H) quadV(A, B, Math.max(z0, w.head), H); } }
      };
      let u = 0;
      for (const [a, b, top] of gaps.sort((p, q) => p[0] - q[0])) { if (a > u) run(u, a, 0); run(a, b, top); u = b; }
      if (u < len) run(u, len, 0);
    }
    plan.doors.forEach((d, i) => {
      if (open[i] || d.fixed) {
        if (o.leaves && d.wall === 'inner' && d.kind !== 'opening') { const yc = d.at[1], lf = d.leaf, a = lf ? (lf.hinge === 'end' ? lf.b : lf.a) : d.hinge === 'end' ? d.x + d.w / 2 : d.x - d.w / 2, lw = lf ? lf.b - lf.a : d.w - 0.02, xc = d.at[0]; if (sideways(plan, d)) quadV([xc, a], [xc + (d.swing || 1) * lw, a], 0, 2.1); else quadV([a, yc], [a, yc + (d.swing || 1) * lw], 0, 2.1); }
        return;
      }
      if (d.kind === 'opening') return;
      if (d.wall === 'front') quadV(at('front', d.x - d.w / 2), at('front', d.x + d.w / 2), 0, d.top || 2.2);
      // (a shut back door to the outside, js/interiors-live.js d.out: its leaf in the back wall's gap)
      if (d.wall === 'back' && d.out) quadV(at('back', d.x - d.w / 2), at('back', d.x + d.w / 2), 0, d.top || 2.2);
      // (a shut door between rooms: its leaf on the wall's middle line)
      if (d.wall === 'inner') { const [xc, yc] = d.at; if (sideways(plan, d)) quadV([xc, d.x - d.w / 2], [xc, d.x + d.w / 2], 0, 2.1); else quadV([d.x - d.w / 2, yc], [d.x + d.w / 2, yc], 0, 2.1); }
    });
    // the walls between rooms: each face, a header over its doors' gaps
    (plan.walls || []).forEach((w, wi) => {
      const z0 = w.z0 || 0, gaps = innerGaps(plan, wi), { lo, hi, cuts, P2 } = wallRun(w, gaps);
      for (let i = 0; i < cuts.length - 1; i++) {
        const u0 = cuts[i], u1 = cuts[i + 1], mid = (u0 + u1) / 2, g = gaps.find(([a, b]) => mid > a && mid < b);
        for (const q of [0, 1]) quadV(P2(u0, q), P2(u1, q), g ? g.top : z0, H);
        if (g && g.sill) for (const q of [0, 1]) quadV(P2(u0, q), P2(u1, q), z0, g.sill);
      }
      // (the ends, a wall's ends being where a walker could slip round it)
      quadV(P2(lo, 0), P2(lo, 1), z0, H); quadV(P2(hi, 0), P2(hi, 1), z0, H);
    });
    for (const b of plan.blocks || []) {
      if (b.soft) continue; const [x0, y0, x1, y1] = b.rect, c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; for (let k = 0; k < 4; k++) quadV(c[k], c[(k + 1) % 4], b.z0, b.z1);
      tri([x0, y0, b.z1], [x1, y0, b.z1], [x1, y1, b.z1]); tri([x0, y0, b.z1], [x1, y1, b.z1], [x0, y1, b.z1]);
    }
    // (the cellar: its floor walked on, its walls)
    const cl = plan.cellar;
    if (cl) {
      const [x0, y0, x1, y1] = cl.rect, z = cl.z;
      tri([x0, y0, z], [x1, y0, z], [x1, y1, z]); tri([x0, y0, z], [x1, y1, z], [x0, y1, z]);
      quadV([x0, y0], [x1, y0], z, -0.25); quadV([x1, y0], [x1, y1], z, -0.25); quadV([x1, y1], [x0, y1], z, -0.25); quadV([x0, y1], [x0, y0], z, -0.25);
    }
    // (a mat or a rug is walked over, a noren pushed through: no solid)
    for (const p of [...plan.pieces, ...((cl && cl.pieces) || [])]) {
      if (p.on || p.flat || p.role === 'noren' || p.z0 > 1.7) continue;
      for (const bx of footprint(p.spec).boxes) {
        const c = [[bx.min[0], bx.min[1]], [bx.max[0], bx.min[1]], [bx.max[0], bx.max[1]], [bx.min[0], bx.max[1]]].map((q) => toRoom(q, p.x, p.y, p.a));
        const z0 = p.z + bx.min[2], z1 = p.z + bx.max[2];
        for (let k = 0; k < 4; k++) quadV(c[k], c[(k + 1) % 4], z0, z1);
        tri([c[0][0], c[0][1], z1], [c[1][0], c[1][1], z1], [c[2][0], c[2][1], z1]); tri([c[0][0], c[0][1], z1], [c[2][0], c[2][1], z1], [c[3][0], c[3][1], z1]);
      }
    }
    return out;
  };

  // ---- a building's ground floor as a room -----------------------------------------------------
  // The trades with a recipe, by the room number the window shader paints (view3d.js roomUse).
  // (js/interior-kinds.js: the trades by room number, the kind a room number pins)
  I.RECIPE_BY_USE = K.RECIPE_BY_USE;
  I.CODE_VENUE = K.CODE_VENUE;
  // I.fromBuilding(b, wins, fh): the room spec (for I.plan) of building b's ground floor, entered by
  // its front door, from the windows its facade drew (view3d's, each {x, y, z, w, h, nx, ny, use});
  // and where it sits: {room, frame: {o, u, n, z}, cuts, carve, wins (the windows modelled)}, or
  // null. The room is the footprint's front part (at most 20 m along the front, 18 m deep), in from
  // the outer walls by E.
  // I.freestanding(b, others): building b stands on its own (INTERIORS_GUIDE.md 1.4): its own
  // services, so its back has a utility closet, stairs to a basement or a cellar hatch. Not when it
  // is a row of shops (resolved.shops: a unit of a strip shares the services) or when another
  // building's footprint comes within 0.3 m of its own (a party wall: a row, a street wall, a pair).
  // others: the map's buildings (MB.doc's, when not given).
  // a building on a slab, no basement under it (INTERIORS_GUIDE.md 1.4): the roadside pads (fast
  // food, donuts, a convenience store, a bank or pharmacy pad: MB.defaults.padBefore), the strips,
  // plazas, big boxes and stands, and a fast-food restaurant wherever it stands
  const SLAB_CHARS = ['fastfood', 'donut', 'convenience', 'gas', 'strip', 'plaza', 'bigbox', 'mall', 'shack', 'carlot', 'pharmacy'];
  const slabOf = (b, venue) => {
    const B = MB.buildings, ty = (B && B.type && B.type(b.buildingType)) || {}, pads = (MB.defaults && MB.defaults.padBefore) || {};
    return !!(pads[b.buildingType] || SLAB_CHARS.includes(ty.character) || venue === 'fastfood' || /fast-?food|drive/.test(b.buildingType || ''));
  };
  I.freestanding = (b, others) => {
    const r = b && b.resolved, fp = r && r.footprint;
    if (!fp || fp.length < 3) return false;
    if (r.shops && r.shops.length > 1) return false;
    if (!others) { try { others = MB.doc && MB.doc.list ? MB.doc.list('buildings') : []; } catch (e) { others = []; } }
    const GAP = 0.3, box = (q) => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))];
    const bb = box(fp);
    // (the least distance from point p to segment ab)
    const segD = (p, a, c) => { const dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0; return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]); };
    const near = (P, Q) => P.some((p) => Q.some((a, i) => segD(p, a, Q[(i + 1) % Q.length]) < GAP));
    const inside = (p, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > p[1]) !== (Q[j][1] > p[1]) && p[0] < ((Q[j][0] - Q[i][0]) * (p[1] - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
    for (const o of others || []) {
      const q = o !== b && o.id !== b.id && o.resolved && o.resolved.footprint;
      if (!q || q.length < 3) continue;
      const ob = box(q);
      if (ob[0] > bb[2] + GAP || ob[2] < bb[0] - GAP || ob[1] > bb[3] + GAP || ob[3] < bb[1] - GAP) continue;
      if (near(fp, q) || near(q, fp) || inside(q[0], fp) || inside(fp[0], q)) return false;
    }
    return true;
  };
  // I.shopDoors(b, wins): a row of shops' front doors (resolved.shops, more than one), in order
  // along the front; [] for a building of one shop. Each is a shop's own room (I.fromBuilding's
  // unit), as the outside draws it: one door, one shop, one room.
  I.shopDoors = (b, wins) => {
    const r = b && b.resolved;
    if (!r || !r.shops || r.shops.length < 2 || !wins || !wins.length) return [];
    const fd = r.frontDir || [0, -1], zLow = Math.min(...wins.map((w) => w.z - w.h / 2)), t = [-fd[1], fd[0]];
    if (r.spans && wins.some((w) => w.unit != null)) return wins.filter((w) => w.unit != null).sort((p, q) => p.unit - q.unit); // (named by js/view3d.js, in order)
    const all = wins.filter((w) => w.h >= 2 && w.z - w.h / 2 < zLow + 0.3 && w.nx * fd[0] + w.ny * fd[1] > 0.9 && (w.role === 1.75 || !w.solid)), own = all.filter((w) => w.role === 1.5);
    return (own.length >= r.shops.length ? own : all).sort( // (the row's own doors, not a big store's beside them nor its panes)
      (p, q) => p.x * t[0] + p.y * t[1] - (q.x * t[0] + q.y * t[1]));
  };
  I.fromBuilding = (b, wins, fh, unit) => {
    const E = 0.15, r = b.resolved, fp = r && r.footprint;
    if (!fp || fp.length < 3) return null;
    const tagged = r.spans && unit != null ? I.shopDoors(b, wins)[unit | 0] : null, own1 = tagged ? r.shops[tagged.unit] : null; // (a gas station's store or its garage)
    const wdef = r.lot && r.lot.works ? (MB.venueDefs || {})[r.lot.works] : own1 && own1.recipe === 'works' ? (MB.venueDefs || {})[own1.venue.slice(6)] : null; // (a works on its lot, js/works-plan.js)
    const use = wdef ? 51 : wins.map((w) => Math.floor(w.use || 0)).find((k) => I.RECIPE_BY_USE[k]);
    if (!use) return null;
    // the front door: the lowest glazed opening at least 2 m tall facing the way the front does
    // (a house's: its solid front door, the garage's left out)
    const fd = r.frontDir || [0, -1], home = !!(MB.yard && MB.yard.isHome && MB.yard.isHome(b)), ws = home ? wins.filter((w) => w.role !== 2.6) : wins;
    const zLow = Math.min(...ws.map((w) => w.z - w.h / 2));
    const sd = unit != null ? I.shopDoors(b, wins) : [];
    // (an inn's, a casino's or a chapel's front door is solid wood: a business open to the public is walked into all the same, js/storefront-rules.js 'room')
    const pub = !!(MB.storefrontRules && MB.storefrontRules.applies(b) && MB.storefrontRules.isPublic(b)), solidDoor = (w) => pub && w.solid && (w.role == null || w.role === 2 || w.role === 2.4) && w.w >= 0.9 && w.w <= 2.8;
    const door = sd.length ? sd[Math.max(0, Math.min(sd.length - 1, unit | 0))] : ws.filter((w) => w.h >= 2 && w.z - w.h / 2 < zLow + 0.3 && w.nx * fd[0] + w.ny * fd[1] > 0.9 && (w.role === 1.75 || !w.solid || (wdef && w.role === 2.2 && w.w <= 1.2) || (home && (!w.role || w.role === 2) && w.w <= 1.8) || solidDoor(w))).sort((p, q) => (pub ? !!p.solid - !!q.solid : 0) || q.h - p.h || q.w - p.w)[0];
    if (!door) return null;
    const z0 = door.z - door.h / 2;
    // the front wall: the footprint's side the door is on
    let best = null;
    for (let i = 0; i < fp.length; i++) {
      const P = fp[i], Q = fp[(i + 1) % fp.length], dx = Q[0] - P[0], dy = Q[1] - P[1], l2 = dx * dx + dy * dy;
      if (l2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((door.x - P[0]) * dx + (door.y - P[1]) * dy) / l2)), d = Math.hypot(P[0] + dx * t - door.x, P[1] + dy * t - door.y);
      if (!best || d < best.d) best = { d, P, Q };
    }
    if (!best || best.d > 0.5) return null;
    const n = [-door.nx, -door.ny]; // (in)
    let A = best.P, B = best.Q, u = [B[0] - A[0], B[1] - A[1]];
    const ul = Math.hypot(u[0], u[1]);
    u = [u[0] / ul, u[1] / ul];
    if (u[0] * n[1] - u[1] * n[0] < 0) { [A, B] = [B, A]; u = [-u[0], -u[1]]; }
    // (the front line squared to the door's normal: the room's axes are the door's)
    u = [n[1], -n[0]];
    const along = (p) => (p[0] - A[0]) * u[0] + (p[1] - A[1]) * u[1], inn = (p) => (p[0] - A[0]) * n[0] + (p[1] - A[1]) * n[1];
    const a0 = Math.min(along(A), along(B)), a1 = Math.max(along(A), along(B)), depth = Math.max(...fp.map(inn)), dAt = along([door.x, door.y]);
    let x0 = a0 + E, x1 = a1 - E;
    if (r.stair && !sd.length) { if (r.stair.k) x1 = a0 + r.stair.x - 0.08; else x0 = a0 + r.stair.x + r.stair.w + 0.08; } // (the stair up to the flats beside it)
    // (a big box: one sales floor the whole building, up to 60 x 50 m, its ceiling the roof deck,
    // BIGBOX_PLAN.md; every other room at most 20 x 18 and 4.2 high)
    const B1 = MB.buildings, big = !!(B1 && B1.character && B1.type && B1.character(B1.type(b.buildingType) || {}) === 'bigbox'), capW = big ? 60 : 20;
    // (a row's unit: its own bay of the front, view3d's shopBays: equal shares, a pilaster 0.34 m
    // wide between them; its own trade's glass says what it is)
    let shop = null, useU = use;
    if (sd.length) {
      const n2 = r.shops.length, spans = r.stair || r.spans ? MB.buildings.shopSpans(r, a1 - a0) : null, uw = (a1 - a0) / n2, k = spans ? Math.max(0, spans.findIndex(([p, q]) => dAt - a0 >= p && dAt - a0 <= q)) : Math.max(0, Math.min(n2 - 1, Math.floor((dAt - a0) / uw)));
      shop = Object.assign({ k }, r.shops[k]);
      x0 = a0 + k * uw + (k > 0 ? 0.17 + E : E); x1 = a0 + (k + 1) * uw - (k < n2 - 1 ? 0.17 + E : E);
      if (r.spans) { x0 = a0 + spans[k][0] + E; x1 = a0 + spans[k][1] - E; }
      else if (spans) { x0 = a0 + spans[k][0] + (!k ? E : k === r.stair.k ? 0.08 : 0.17 + E); x1 = a0 + spans[k][1] - (k === n2 - 1 ? E : k === r.stair.k - 1 ? 0.08 : 0.17 + E); }
      // (its room number by its shop's trade, as the 2D roll has it: B.roomUser's shop)
      const B2 = MB.buildings, ty = B2 && B2.type ? B2.type(b.buildingType) || {} : {};
      const ru = B2 && B2.roomUser ? B2.roomUser(b, r, ty, fh || 3.6, b.seed | 0) : null, own = ru && shop.trade ? Math.floor(ru.shop(k, shop.trade)) : 0;
      if (I.RECIPE_BY_USE[own]) useU = own;
    }
    // (a drive-through's window on a side wall: the room against that wall, when the door still falls
    // in it, so the window opens into the room, js/furniture.js F.pad)
    const dwv = wins.find((w) => w.drive && Math.abs(w.nx * u[0] + w.ny * u[1]) > 0.9), dSide = dwv ? Math.sign(dwv.nx * u[0] + dwv.ny * u[1]) : 0;
    if (x1 - x0 > capW && dSide > 0 && dAt >= x1 - capW + 1) x0 = x1 - capW;
    else if (x1 - x0 > capW && dSide < 0 && dAt <= x0 + capW - 1) x1 = x0 + capW;
    else if (x1 - x0 > capW) { x0 = Math.max(x0, Math.min(dAt - capW / 2, x1 - capW)); x1 = x0 + capW; }
    // (a house's attached garage: the room stops short of its door, the garage's wall 0.5 m past it)
    if (home) for (const g of wins) {
      if (g.role !== 2.6 || g.nx * fd[0] + g.ny * fd[1] < 0.9) continue;
      const gA = along([g.x, g.y]);
      if (gA > dAt) x1 = Math.min(x1, gA - g.w / 2 - 0.5); else x0 = Math.max(x0, gA + g.w / 2 + 0.5);
    }
    // (a front wider than one room's 20 m: a unit of something bigger, not a building of its own)
    const whole = !shop && a1 - a0 - 2 * E <= capW;
    const W = +(x1 - x0).toFixed(3), D = +Math.min(big ? 50 : wdef ? 34 : 18, depth - 2 * E).toFixed(3), H = +Math.max(2.8, Math.min(big ? 8 : wdef ? 6 : 4.2, (fh || 3.6) - 0.3)).toFixed(3);
    // (what the place is: rolled when the building was generated, b.interior (js/buildings.js
    // B.rollInterior), else by its room number)
    // (a row's unit rolls its own, by its shop's trade and kind: the building's one roll is no unit's)
    const roll = !shop && b.interior && b.interior.recipe && b.interior.recipe !== 'home' ? b.interior : null; // (a home's old roll: houses are not walk-in)
    const recipe = roll ? roll.recipe : own1 ? own1.recipe : K.recipeOf(useU, shop ? shop.trade : r.trade, MB.buildings && MB.buildings.character ? MB.buildings.character(MB.buildings.type(b.buildingType) || {}) : '', !!(MB.yard && MB.yard.isHome && MB.yard.isHome(b)));
    if (!recipe) return null;
    if (W < (recipe === 'izakaya' ? 2.6 : pub ? 3.6 : 4) || D < (pub ? 3.6 : 4)) return null;
    // (a row of shops with no back wall for each shop's own door: none, as js/buildings.js rolls it)
    if (r.shops && r.shops.length > 1 && MB.yard && MB.yard.rowDoors && !MB.yard.rowDoors(b, MB.yard.ccw(r.footprint)).length) return null;
    const o = [A[0] + u[0] * x0 + n[0] * E, A[1] + u[1] * x0 + n[1] * E];
    const rx = (p) => (p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1], ry = (p) => (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1];
    // the windows: the ground floor's glass on the front and the two sides (the back's stay painted;
    // so do the sides' behind the partition, when the room has back rooms: their walls are solid)
    // (room 32 is a cleaner's or a coin laundry: the building's trade says which)
    // (Japan's packs: its exit signs)
    // (and the pack's look: its lights and details, I.lookOf)
    let region = 'us', pack = null;
    try { const B = MB.buildings; if (B && B.biome && B.biomeAt) { const bio = B.biome(r.biome || B.biomeAt(door.x, door.y)); pack = bio && bio.id; if (B.leftHandPack && B.leftHandPack(bio)) region = 'jp'; } } catch (e) { void e; }
    if (recipe === 'izakaya') region = 'jp';
    let venue = shop ? shop.venue || K.namedVenue(b, Object.assign({}, r, { trade: shop.trade }), recipe, useU) : (roll && roll.venue) || K.namedVenue(b, r, recipe, use);
    // (a row's bar of no named kind: a place of js/venue-defs.js is known before its windows are cut, as its
    // saved room has it, else rolled as I.plan would)
    const or = shop && recipe === 'bar' ? K.openBar(b, shop.trade, venue) : null;
    if (shop && recipe === 'bar' && (!venue || or)) {
      const saved = MB.roomBake ? MB.roomBake.entry(b, unit) : null, v = saved ? saved.v || null : I.venueOf({ recipe, region, look: I.lookOf(pack, region), seed: K.roomSeed(b.id + '#' + shop.k), W, D, H, book: b.book, ...(or ? { or } : K.kindsOf(useU) ? { kinds: K.kindsOf(useU) } : {}) });
      if (K.placeOf(recipe, v)) venue = v;
    }
    // (the same for a shop of another trade whose kind has a place in its stead)
    else if (shop && K.hasPlaces(recipe)) {
      const saved = MB.roomBake ? MB.roomBake.entry(b, unit) : null, size = { recipe, region, look: I.lookOf(pack, region), seed: K.roomSeed(b.id + '#' + shop.k), W, D, H, book: b.book }, was = (venue && I.venueId(recipe, venue)) || (saved ? null : I.venueOf(size)), v = saved ? saved.v || null : K.placeFor(recipe, was, size);
      if (v && K.placeOf(recipe, v)) venue = v;
    }
    const place = K.placeOf(recipe, venue && I.venueId(recipe, venue));
    const fr = FRONTS[recipe] || FRONTS.shop, bz = place ? null : backZone({ recipe, venue: roll ? roll.venue : undefined, W, D });
    const out = { windows: [], wins: [door], cuts: [] };
    const cutOf = (w, extra = 0) => ({ cx: w.x, cy: w.y, ux: -w.ny, uy: w.nx, hu: w.w / 2 + extra, hd: 0.3, z0: w.z - w.h / 2 - extra, z1: w.z + w.h / 2 + extra });
    for (const w of wins) {
      if (w === door || w.solid || !(w.use > 0) || w.z - w.h / 2 > z0 + (fh || 3.6) * 0.8) continue;
      const dn = w.nx * n[0] + w.ny * n[1], du = w.nx * u[0] + w.ny * u[1];
      const wall = dn < -0.9 ? 'front' : du < -0.9 ? 'left' : du > 0.9 ? 'right' : null;
      if (!wall || (place && place.dark && wall !== 'front')) continue;
      // (a side window only on this room's own side wall: a row's middle unit has party walls)
      if ((wall === 'left' && Math.abs(rx([w.x, w.y]) + E) > 0.6) || (wall === 'right' && Math.abs(rx([w.x, w.y]) - W - E) > 0.6)) continue;
      const c = wall === 'front' ? rx([w.x, w.y]) : ry([w.x, w.y]), len = wall === 'front' ? W : bz ? bz.Df + 0.05 - 0.15 : D;
      let a = c - w.w / 2, bb = c + w.w / 2;
      // (a row's unit: its shop window runs to the pilaster, a little past the room's own span)
      if (shop && wall === 'front') { if (a < 0.05 && a > -0.45) a = 0.05; if (bb > len - 0.05 && bb < len + 0.4) bb = len - 0.05; }
      const sill = w.z - w.h / 2 - z0, head = w.z + w.h / 2 - z0;
      if (a < 0.05 || bb > len - 0.05 || head > H - 0.05 || sill < 0) continue;
      // (w.drive: the lot's drive-through window, js/view3d.js driveWindow: its station stands inside it)
      out.windows.push(Object.assign({ wall, a: +a.toFixed(3), b: +bb.toFixed(3), sill: +sill.toFixed(3), head: +head.toFixed(3) }, w.drive ? { drive: w.drive, ...(w.lanes ? { lanes: w.lanes, atm: !!w.atm } : {}) } : {}));
      out.wins.push(w);
      out.cuts.push(cutOf(w));
    }
    out.cuts.unshift(cutOf(door));
    const dx = rx([door.x, door.y]);
    // (a works' big doors, drawn on the building by js/view3d.js dockWall: shut, seen from inside: bays the floor plan
    // stands behind (def.works: true), or a trade's overhead doors among its windows, js/venue-rules.js R.worksFront)
    const bays = [];
    if (wdef && recipe === 'works') for (const w of wins) {
      if (!(w.role === 2.8 || w.role === 2.9) || w.nx * n[0] + w.ny * n[1] > -0.9) continue;
      const c = rx([w.x, w.y]), h = +Math.min(H - 0.12, w.h + 0.05).toFixed(3), look = w.role === 2.9 ? 'boards' : 'rollup'; if (c - w.w / 2 < 0 || c + w.w / 2 > W) continue;
      if (wdef.works === true) bays.push({ x: +c.toFixed(3), w: +w.w.toFixed(3), h, look }); else out.windows.push({ wall: 'front', overhead: true, look, a: +(c - w.w / 2).toFixed(3), b: +(c + w.w / 2).toFixed(3), sill: 0, head: h });
    }
    // the back door: the building's own on its back wall (js/yard.js storeDoor, rolled with the
    // building: a steel door, its windows giving way), when the room reaches that wall: the room's back
    // exit goes there (room.backAt, x; the back zone's layout takes it, js/interiors-live.js opens it)
    const backY = +(depth - E).toFixed(3);
    const bd = backY - D <= 0.45 ? wins.find((w) => w.solid && (w.steel || w.role === 2.2 || w.role === 2.0) && w.nx * n[0] + w.ny * n[1] > 0.9 && Math.abs(w.z - w.h / 2 - z0) < 0.3 && Math.abs(ry([w.x, w.y]) - backY) < 0.3 && rx([w.x, w.y]) > 0.5 && rx([w.x, w.y]) < W - 0.5) : null;
    const backAt = bd ? +rx([bd.x, bd.y]).toFixed(3) : null;
    // (a big box is a US supermarket so far: Japan's roadside drug stores, home centres and bowling
    // boxes wait on their own (BIGBOX_PLAN.md))
    if (recipe === 'bigbox' && region !== 'us') return null;
    // (the venue's kind: the one rolled with the building (b.interior), else the one it names (its
    // trade's, its type's, its room number's: K.namedVenue); else I.plan rolls one)
    // (the hand edits: the building's, or in a row this shop's own, e.unit)
    const eds = ((b.interior && b.interior.edits) || []).filter((e) => (e.unit == null ? null : e.unit) === (shop ? shop.k : null));
    const room = { recipe, region, look: I.lookOf(pack, region), ...(venue && I.venueId(recipe, venue) ? { venue: I.venueId(recipe, venue) } : K.kindsOf(useU) ? { kinds: K.kindsOf(useU) } : {}), seed: K.roomSeed(shop ? b.id + '#' + shop.k : b.id), W, D, H, ...(b.book ? { book: b.book } : {}),
      freestanding: whole && I.freestanding(b), ...(slabOf(b, venue) ? { slab: true } : {}), ...(backAt != null ? { backAt } : {}), ...(eds.length ? { edits: eds } : {}),
      door: { x: +dx.toFixed(3), w: +door.w.toFixed(3), leaves: door.w >= 1.5 ? 2 : 1, open: fr.open, top: Math.min(2.2, door.h) }, windows: out.windows,
      transom: door.h > 2.35 ? { z0: 2.25, z1: +Math.min(H - 0.05, door.h).toFixed(3) } : null,
      ...(r.lot && r.lot.fuel && recipe === 'shop' ? { mood: r.lot.look } : {}), ...(bays.length ? { bays } : {}), ...(recipe === 'works' && Array.isArray(door.k) ? { leaf: door.k.map((v) => +(+v).toFixed(4)) } : {}),
      // (the storefront's frames in the facade's own door frame color, linear rgb: inside = outside)
      ...(Array.isArray(door.frame) ? { frame: door.frame.map((v) => +(+v).toFixed(4)) } : {}) };
    // (its services as the outside draws them, K.servicesOf: the plan's points carried into this frame)
    const sv = K.servicesOf && K.servicesOf(b);
    if (sv && sv.room.recipe === recipe) room.services = K.mapServices(sv.plan, ([x, y]) => { const p = sv.at(x, y); return [rx(p), ry(p)]; });
    // the door's gap through the city's wall (Walk Around: js/walk.js carves)
    const carve = { cx: door.x - door.nx * 0.05, cy: door.y - door.ny * 0.05, ux: -door.ny, uy: door.nx, hu: door.w / 2 - 0.03, hd: 0.6, z0: z0 - 0.6, z1: z0 + door.h };
    // (backY: the building's back wall, in the room's frame: a room that reaches it has a back door
    // to the outside, js/interiors-live.js)
    return { room, frame: { o, u, n, z: z0 }, cuts: out.cuts, carve, wins: out.wins, backY, frontY: +Math.min(0, ry([door.x, door.y])).toFixed(3) };
  };
  // a room point (x, y, height) in map coordinates
  I.toMap = (fr, x, y, h) => [fr.o[0] + fr.u[0] * x + fr.n[0] * y, fr.o[1] + fr.u[1] * x + fr.n[1] * y, fr.z + h];

  // ---- for engines -------------------------------------------------------------------------------
  // I.record(b, wins, fh): building b's room for the world package (world.json, a building's
  // resolved.interior: WORLD_FORMAT_V1.md), or null. The room's frame (origin, along the front,
  // inward, the floor's height: map space), its size, doors and windows (in the room's frame: x along
  // the front, y in, z up), and the pieces placed, each piece's catalog spec shared through specs
  // (js/furnish.js F.build(spec) makes it).
  // (baked: the building's own saved layout, js/room-bake.js, else laid out now)
  I.record = (b, wins, fh, baked) => {
    const at = I.fromBuilding(b, wins, fh);
    if (!at) return null;
    const plan = baked || I.plan(at.room), specs = [], seen = new Map(), r4 = (v) => +(+v).toFixed(4);
    const hex = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);
    return {
      recipe: at.room.recipe, seed: at.room.seed,
      frame: { origin: at.frame.o.map(r4), along: at.frame.u.map(r4), inward: at.frame.n.map(r4), floor: r4(at.frame.z) },
      size: { width: at.room.W, depth: at.room.D, height: at.room.H },
      // (revision 4: every door's kind and middle (at: x, y); a door between rooms is on wall 'inner',
      // walls[wall index] its wall)
      doors: plan.doors.map((d) => Object.assign({ wall: d.wall, kind: d.kind || d.wall, x: r4(d.x), width: r4(d.w), height: d.wall === 'front' ? d.top || 2.2 : d.top || 2.1, leaves: d.fixed ? 0 : d.leaves || 1, open: d.open || 'swing', auto: d.wall === 'front' && d.open === 'slide', at: d.at.map(r4) }, d.wall === 'inner' ? { wallIndex: d.wi, swing: d.swing || 1 } : {}, d.hinge === 'end' || (d.wall === 'front' && (d.leaves || 1) === 1 && d.open !== 'slide' && d.x > at.room.W / 2) ? { hinge: 'end' } : {}, d.fixed ? { fixed: true } : {})),
      windows: (plan.windows || []).map((w) => ({ wall: w.wall, from: w.a, to: w.b, sill: w.sill, head: w.head })),
      transom: plan.transom ? { bottom: plan.transom.z0, top: plan.transom.z1 } : null,
      wallColor: hex(plan.wall), floorMaterial: plan.floorMat,
      // (revision 5: the accent, its walls ('back', 'left', 'right') painted accentColor below
      // accentTop, all the way up when null)
      accent: plan.accent ? { walls: plan.accent.walls, accentColor: hex(plan.accent.color), accentTop: plan.accent.z1 } : null,
      // (revision 4: the rooms (front first; a kitchen, stock room or back room and a restroom behind
      // a partition when the building is deep enough), each its rect [x0, y0, x1, y1] and floor; the
      // walls between them as boxes (z0 above the floor: a header over a walk-in); a piece's room)
      rooms: (plan.rooms || []).map((z) => ({ id: z.id, kind: z.kind, rect: z.rect.map(r4), floorMaterial: z.floorMat, tiled: !!z.tile })),
      // (the areas of those rooms, when they have their own finishes: colors as #rrggbb)
      ...(plan.areas ? { areas: plan.areas.map((a) => { const f = a.finish || {}; return { id: a.id, kind: a.kind, room: a.room, rect: a.rect.map(r4), wallColor: f.wall != null ? hex(f.wall) : null, lowWall: f.low ? { color: hex(f.low.color), top: f.low.top } : null, ...(f.wallMat ? { wallMaterial: f.wallMat } : {}), ...(f.low && f.low.mat ? { lowWallMaterial: f.low.mat } : {}), ...(f.paper ? { stripes: { color: hex(f.paper.color), width: f.paper.w } } : {}), ceilingColor: f.ceiling != null ? hex(f.ceiling) : null, floorMaterial: f.floorMat || null, floorColor: f.floor != null ? hex(f.floor) : null }; }) } : {}),
      walls: (plan.walls || []).map((w) => ({ from: [r4(w.x0), r4(w.y0)], to: [r4(w.x1), r4(w.y1)], bottom: r4(w.z0 || 0) })),
      pieces: plan.pieces.map((p) => {
        const j = JSON.stringify(p.spec);
        if (!seen.has(j)) { seen.set(j, specs.length); specs.push(p.spec); }
        return { family: p.family, spec: seen.get(j), x: r4(p.x), y: r4(p.y), z: r4(p.z), angle: r4(p.a), room: p.zone || 0 };
      }),
      specs,
    };
  };
  // I.engineRoom(b, wins, fh): building b's room as plain numbers, for a game engine (the Godot
  // cookbook, spike/cookbook_node.mjs in mapbuilder-godot), or null when it has none. wins: the
  // building's openings as view3d draws them (V3.buildingParts(b).wins). Everything the room's own
  // is in three's axes in the room's frame (place it at (o.x, z, -o.y), turned atan2(u.y, u.x)
  // about up, as interiors-live does):
  //   {building, recipe, room {W, D, H}, frame {o, u, n, z}, cuts (as V3.setCuts takes them),
  //    carve (the door's gap through the building's wall, map space), wins (indexes into wins of the
  //    openings the room replaces: hide them), door (the front door's opening), wall (its colour),
  //    floorMat, shell {parts, doors, lights} (I.shell), solids (I.solids with the doors open, three's
  //    axes: the leaves collide on their own), pieces [{spec (key into specs), x, y, z, a, zone}], specs,
  //    rooms [{kind, rect}], doorZones (each door's back room: an index into rooms, 0 for none),
  //    holes (the floor's: stairs down, an open hatch; [{rect, entry}])}
  I.engineRoom = (b, wins, fh, baked) => {
    const at = I.fromBuilding(b, wins, fh);
    if (!at) return null;
    const plan = baked || I.plan(at.room), specs = {}, keys = new Map();
    const pieces = plan.pieces.map((p) => {
      const j = JSON.stringify(p.spec);
      if (!keys.has(j)) { keys.set(j, 's' + keys.size); specs['s' + (keys.size - 1)] = p.spec; }
      return { spec: keys.get(j), x: +p.x.toFixed(4), y: +p.y.toFixed(4), z: +p.z.toFixed(4), a: +p.a.toFixed(5), family: p.family, zone: p.zone || 0 };
    });
    const s = I.solids(plan, plan.doors.map(() => true)), solids = new Array(s.length);
    for (let i = 0; i < s.length; i += 3) { solids[i] = s[i]; solids[i + 1] = s[i + 2]; solids[i + 2] = -s[i + 1]; }
    return {
      building: b.id, recipe: at.room.recipe, room: { W: at.room.W, D: at.room.D, H: at.room.H }, frame: at.frame, cuts: at.cuts, carve: at.carve,
      wins: at.wins.map((w) => wins.indexOf(w)).filter((i) => i >= 0), door: at.wins[0], wall: plan.wall, accent: plan.accent ? plan.accent.color : null, floorMat: plan.floorMat,
      shell: I.shell(plan), solids, pieces, specs,
      // (the rooms (front first) and, a door at a time, the back room it opens into (0: none): an
      // engine need not hide any: a room stands whole)
      rooms: (plan.rooms || []).map((z) => ({ kind: z.kind, rect: z.rect })), doorZones: plan.doors.map((d) => I.doorZone(plan, d)),
      // (the floor's holes (stairs down, an open hatch; the shell and the solids are cut there): each
      // {rect [x0, y0, x1, y1], entry (the way in, a unit vector: its other three sides guarded)})
      holes: plan.pieces.filter((p) => p.hole).map((p) => ({ rect: p.hole.map((v) => +v.toFixed(4)), entry: [Math.round(Math.sin(p.a)), Math.round(-Math.cos(p.a))] })),
    };
  };
})();
