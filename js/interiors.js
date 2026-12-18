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
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };

  // ---- pieces --------------------------------------------------------------------------------
  // A piece's footprint (its collision boxes, in its own frame), from its L1 build; cached by spec.
  const fpCache = new Map();
  const footprint = (spec) => {
    const key = JSON.stringify(spec);
    if (fpCache.has(key)) return fpCache.get(key);
    const { meta } = F.build(spec, 1);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const c of meta.collide) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], c.min[k]); mx[k] = Math.max(mx[k], c.max[k]); }
    const out = { mn, mx, boxes: meta.collide, seats: meta.seats || [], surfaces: meta.surfaces || [], clearance: meta.clearance || {}, mount: meta.mount };
    if (fpCache.size > 4000) fpCache.clear();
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
      for (const k in dims || {}) {
        const r = typeof def.dims[k] === 'function' ? def.dims[k](s) : def.dims[k];
        s[k] = +Math.max(r[0], Math.min(r[1], dims[k])).toFixed(3);
      }
      return s;
    };
    // place spec at (x, y) turned a; z: its base height (wall and ceiling pieces, things on a top);
    // group: pieces of one group may overlap (a booth and its table)
    L.put = (spec, x, y, a = 0, z = 0, o = {}) => {
      const fp = footprint(spec);
      const p = { family: spec.family, spec, x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3), a: +a.toFixed(4), rect: rectOf(fp.mn, fp.mx, x, y, a), z0: z + fp.mn[2], z1: z + fp.mx[2], group: o.group || null, role: o.role || null, on: o.on || null };
      p.seats = fp.seats.map((q) => ({ p: [...toRoom(q.p, x, y, a), z + q.p[2]], facing: toRoom(q.facing, 0, 0, a), h: q.h }));
      p.surfaces = fp.surfaces.map((q) => ({ rect: rectOf([q.rect[0], q.rect[1]], [q.rect[2], q.rect[3]], x, y, a), z: z + q.z, of: p }));
      L.pieces.push(p);
      return p;
    };
    L.fp = footprint;
    return L;
  }
  I.footprint = footprint;

  // ---- checks --------------------------------------------------------------------------------
  // What is wrong with a laid-out room: pieces outside it, pieces overlapping (other than within a
  // group, or a thing standing on another), seats and the counter out of reach of the front door.
  I.problems = (plan) => {
    const out = [], { W, D, H } = plan.room, eps = 0.005;
    const P = plan.pieces;
    for (const p of P) {
      const [x0, y0, x1, y1] = p.rect;
      if (x0 < -eps || y0 < -eps || x1 > W + eps || y1 > D + eps) out.push(`${p.family}${p.role ? ' ' + p.role : ''} outside the room (${p.rect.map((v) => v.toFixed(2))})`);
      if (p.z1 > H + eps) out.push(`${p.family} above the ceiling (${p.z1.toFixed(2)} > ${H})`);
    }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j];
      if ((a.group && a.group === b.group) || a.on === b || b.on === a) continue;
      if (a.z1 <= b.z0 + eps || b.z1 <= a.z0 + eps) continue;
      const ox = Math.min(a.rect[2], b.rect[2]) - Math.max(a.rect[0], b.rect[0]), oy = Math.min(a.rect[3], b.rect[3]) - Math.max(a.rect[1], b.rect[1]);
      if (ox > 0.01 && oy > 0.01) out.push(`${a.family}${a.role ? ' ' + a.role : ''} overlaps ${b.family}${b.role ? ' ' + b.role : ''} (${ox.toFixed(2)} x ${oy.toFixed(2)})`);
    }
    // reach: a walker 0.5 m across, on a 0.1 m grid, from inside the front door to a point in front of
    // every seat and to the counter's front
    const g = I.grid(plan), reach = I.flood(g, plan.doors[0]);
    for (const t of plan.targets || []) if (!reach(t.p[0], t.p[1], t.r || 0.2)) out.push(`${t.what} at (${t.p[0].toFixed(2)}, ${t.p[1].toFixed(2)}) cannot be reached from the door`);
    return out;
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
      if (p.z0 > 1.5 || p.on) continue;
      const [x0, y0, x1, y1] = p.rect;
      for (let j = Math.max(0, Math.floor((y0 - r) / step)); j < Math.min(ny, Math.ceil((y1 + r) / step)); j++)
        for (let i = Math.max(0, Math.floor((x0 - r) / step)); i < Math.min(nx, Math.ceil((x1 + r) / step)); i++) free[j * nx + i] = 0;
    }
    return { nx, ny, step, free };
  };
  I.flood = (g, door) => {
    const { nx, ny, step, free } = g, seen = new Uint8Array(nx * ny), q = [];
    const i0 = Math.min(nx - 1, Math.max(0, Math.floor(door.x / step))), j0 = Math.min(ny - 1, Math.floor(0.3 / step));
    if (free[j0 * nx + i0]) { seen[j0 * nx + i0] = 1; q.push(j0 * nx + i0); }
    while (q.length) {
      const c = q.pop(), i = c % nx, j = (c - i) / nx;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj, k = b * nx + a;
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
    fn.count = seen.reduce((a, v) => a + v, 0);
    return fn;
  };

  // ---- recipes -------------------------------------------------------------------------------
  const RECIPES = (I.RECIPES = {});
  // the target in front of a seat: where the walker stands to sit down
  // (a walker reaches a seat when it can stand within 0.65 m of it: behind a stool, at a booth's open end)
  const seatTargets = (p, what) => p.seats.map((q) => ({ what, p: [q.p[0], q.p[1]], r: 0.65 }));

  // The diner: booths along the front windows (perpendicular to the glass), the counter with its
  // stools across the room, the back line (a work counter with the griddle, a fryer) along the back
  // wall, the kitchen door at one end of it; a menu board over the back line, signs on the side
  // walls, lights over the counter and the booths, a caddy on every booth table.
  RECIPES.diner = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [], walls: [] };
    // the back line: a work counter turned to face the wall (its shelves to the staff)
    const kitchenAt = door.x < W / 2 ? 'right' : 'left'; // the kitchen door at the end away from the front door
    const kd = { w: 0.9, x: kitchenAt === 'right' ? W - 0.65 : 0.65 };
    const blLen = Math.min(3.6, W - 1.6);
    const bl = L.roll('counter', 'diner', { shape: ['straight'], front: ['plain'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['wall'], rightEnd: ['wall'] }, { length: blLen });
    const bfp = L.fp(bl), blX = kitchenAt === 'right' ? 0.05 + (bfp.mx[0] - bfp.mn[0]) / 2 : W - 0.05 - (bfp.mx[0] - bfp.mn[0]) / 2;
    const blY = D - 0.02 + bfp.mn[1]; // turned (a = PI): its front (-y) against the back wall
    const back = L.put(bl, blX, blY, Math.PI, 0, { role: 'back line' });
    const topH = bl.topH, blFront = back.rect[1];
    // on it the griddle, and a fryer on the floor at its end (if there is room)
    const gr = L.roll('equipment', 'diner', { kind: ['griddle'] }, { w: Math.min(1.2, blLen * 0.4) });
    const gfp = L.fp(gr);
    L.put(gr, blX, D - 0.06 + gfp.mn[1], 0, topH, { role: 'griddle', on: back });
    // the counter across the room, its back an aisle (0.95 m) from the back line
    const cLen = Math.min(3.6, W - 2.6);
    const ct = L.roll('counter', 'diner', { shape: ['straight'], leftEnd: ['finished'], rightEnd: ['finished', 'hatch'] }, { length: cLen });
    const cfp = L.fp(ct), cX = kitchenAt === 'right' ? 0.05 + (cfp.mx[0] - cfp.mn[0]) / 2 + 0.95 : W - 0.05 - (cfp.mx[0] - cfp.mn[0]) / 2 - 0.95;
    const cY = blFront - 0.95 - cfp.mx[1];
    const counter = L.put(ct, Math.max(1.0 + cLen / 2, Math.min(W - 1.0 - cLen / 2, cX)), cY, 0, 0, { role: 'counter' });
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
    // booths along the front windows, perpendicular to the glass, a table in each; not in front of
    // the door, and only if the aisle behind them stays 1 m wide
    const bo = L.roll('booth', 'diner', { layout: ['double'], people: ['2'] });
    const bfp2 = L.fp(bo), bLen = bfp2.mx[1] - bfp2.mn[1], bDeep = bfp2.mx[0] - bfp2.mn[0];
    const tb = L.roll('table', 'diner', { shape: ['booth'] }, { D: Math.min(1.0, bDeep - 0.1) });
    const stoolBack = sY + sfp.mn[1] - 1.1; // (an aisle behind the stools' sitters)
    if (stoolBack + 0.5 - (0.05 + bDeep) >= 1.0) {
      const doorL = door.x - door.w / 2 - 0.6, doorR = door.x + door.w / 2 + 0.6;
      let k = 0;
      for (const [x0, x1] of [[0.05, doorL], [doorR, W - 0.05]]) {
        const n = Math.floor((x1 - x0) / bLen);
        for (let i = 0; i < n; i++) {
          const x = x0 + bLen * (i + 0.5) + ((x1 - x0) - n * bLen) / 2, y = 0.05 + bDeep / 2, grp = 'booth' + k++;
          const b = L.put(bo, x, y, Math.PI / 2, 0, { role: 'booth', group: grp });
          const t = L.put(tb, x, y - bDeep / 2 + 0.05 + tb.D / 2, 0, 0, { role: 'booth table', group: grp });
          out.targets.push({ what: 'a booth', p: [x, b.rect[3] + 0.3], r: 0.35 });
          const cd = L.roll('dressing', 'diner', null);
          L.put(cd, x, t.rect[1] + 0.2, R() * Math.PI * 2, t.z1, { role: 'caddy', on: t, group: grp });
        }
      }
    }
    // between the window booths and the stools: booths along the side walls (their tables against the
    // wall), then four-seat tables down the middle, each kept an aisle (1 m) from the rest
    const y0 = 0.05 + bDeep + 1.0, y1 = stoolBack;
    let sideX = 0;
    if (y1 - y0 >= bLen) {
      const n = Math.floor((y1 - y0) / bLen);
      for (const [wx, side] of [[0, 1], [W, -1]]) {
        for (let i = 0; i < n; i++) {
          const y = y0 + bLen * (i + 0.5), x = wx + side * (0.05 + bDeep / 2), grp = 'sbooth' + side + i;
          L.put(bo, x, y, 0, 0, { role: 'booth', group: grp });
          const t = L.put(tb, wx + side * (0.05 + tb.D / 2), y, Math.PI / 2, 0, { role: 'booth table', group: grp });
          out.targets.push({ what: 'a booth', p: [wx + side * (0.05 + bDeep + 0.3), y], r: 0.35 });
          L.put(L.roll('dressing', 'diner', null), wx + side * 0.25, y, R() * Math.PI * 2, t.z1, { role: 'caddy', on: t, group: grp });
        }
      }
      sideX = 0.05 + bDeep;
    }
    const mt = L.roll('table', 'diner', { shape: ['square'] }), mc = L.roll('chair', null, { kind: ['side-chair'], height: ['low'], frame: ['chrome'], legs: ['four-straight'], seat: ['padded-square'], back: ['upholstered'], cover: ['vinyl'], arms: ['none'] });
    const tfp = L.fp(mt), cfp2 = L.fp(mc), set = (tfp.mx[0] - tfp.mn[0]) + 2 * (cfp2.mx[1] - cfp2.mn[1]) + 0.1, pitchT = set + 1.0;
    const mx0 = sideX + 1.0, mx1 = W - sideX - 1.0, nx = Math.floor((mx1 - mx0 + 1.0) / pitchT), ny = Math.floor((y1 - y0 + 1.0) / pitchT);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = mx0 + set / 2 + i * pitchT + ((mx1 - mx0) - (nx * pitchT - 1.0)) / 2, y = y0 + set / 2 + j * pitchT + ((y1 - y0) - (ny * pitchT - 1.0)) / 2, grp = 'table' + i + '.' + j;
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
    // a caddy on the counter at every other stool
    for (let i = 0; i < nS; i += 2) {
      const cd = L.roll('dressing', 'diner', null), x = (counter.rect[0] + counter.rect[2]) / 2 + (i - (nS - 1) / 2) * pitch;
      L.put(cd, x, (counter.rect[1] + counter.rect[3]) / 2, 0, counter.z1, { role: 'caddy', on: counter });
    }
    // the menu board over the back line, signs on the side walls, lights from the ceiling
    const mb = L.roll('walldecor', 'diner', { kind: ['menuboard'] }, { w: Math.min(1.9, blLen - 0.3) });
    const mfp = L.fp(mb);
    if (H - 0.15 - (mfp.mx[2] - mfp.mn[2]) > topH + 0.55) L.put(mb, blX, D - mfp.mx[1], 0, Math.min(H - 0.15 - mfp.mx[2], 1.75), { role: 'menu board' });
    for (const [x, a] of [[0, Math.PI / 2], [W, -Math.PI / 2]]) {
      const sg = L.roll('walldecor', 'diner', { kind: ['neon', 'clock'] }), sfp2 = L.fp(sg), z = Math.min(H - 0.2 - sfp2.mx[2], 1.6);
      const y = 0.5 * (stoolBack + Math.max(1.5, 0.05 + bDeep + 0.3));
      if (z > 1.2) L.put(sg, x === 0 ? sfp2.mx[1] : W - sfp2.mx[1], y, a, z, { role: 'wall sign' });
    }
    const lamp = L.roll('ceiling', 'diner', { kind: ['pendant'] });
    const lfp = L.fp(lamp), drop = Math.min(lfp.mx[2], H - 2.1);
    if (drop > 0.2) {
      const nL = Math.max(2, Math.round((counter.rect[2] - counter.rect[0]) / 1.2));
      for (let i = 0; i < nL; i++) L.put(lamp, counter.rect[0] + ((counter.rect[2] - counter.rect[0]) * (i + 0.5)) / nL, (counter.rect[1] + counter.rect[3]) / 2, 0, H - lfp.mx[2], { role: 'lamp' });
    }
    out.doors = [{ x: kd.x, w: kd.w, wall: 'back', kind: 'kitchen' }];
    out.floor = L.roll('floor', 'diner', null);
    out.wall = [0xf2ead8, 0xe8e2d0, 0xd8e8e0, 0xf4e8c8][Math.floor(R() * 4)];
    return out;
  };

  // ---- the plan ------------------------------------------------------------------------------
  // room: { recipe, seed, W, D, H, door: { x, w } } -> { room, pieces, doors, floor, wall, targets }
  I.plan = (room) => {
    const R = F.rng((room.seed | 0) + 7);
    const r = Object.assign({ H: 3.2 }, room, { doors: [Object.assign({ wall: 'front', kind: 'front' }, room.door || { x: room.W / 2, w: 1.0 })] });
    const L = Layout(r);
    const extra = RECIPES[r.recipe](L, r, R);
    const lib = MB.furnishMaterials.lib, fm = extra.floor ? `floor.${extra.floor.pattern}.${Math.max(0, 'abcd'.indexOf(extra.floor.colorway))}` : null;
    const floorMat = fm && lib[fm] ? fm : fm ? `floor.${extra.floor.pattern}.0` : null;
    return { room: r, pieces: L.pieces, doors: [...r.doors, ...(extra.doors || [])], floor: extra.floor, floorMat, wall: extra.wall, targets: extra.targets || [] };
  };
})();
