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
      const p = { family: spec.family, spec, x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3), a: +a.toFixed(4), rect: rectOf(fp.mn, fp.mx, x, y, a), z0: z + fp.mn[2], z1: z + fp.mx[2], group: o.group || null, role: o.role || null, on: o.on || null, atWindow: !!o.atWindow };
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
    // windows: nothing tall against the glass but what belongs there (a booth's back, a magazine rack)
    for (const w of plan.windows || []) for (const p of P) {
      if (p.on || p.atWindow || p.z1 <= w.sill + 0.05 || p.z0 >= w.head) continue;
      const [x0, y0, x1, y1] = p.rect, near = { front: y0 < 0.25, back: y1 > D - 0.25, left: x0 < 0.25, right: x1 > W - 0.25 }[w.wall];
      const a = w.wall === 'front' || w.wall === 'back' ? x0 : y0, b = w.wall === 'front' || w.wall === 'back' ? x1 : y1;
      if (near && Math.min(b, w.b) - Math.max(a, w.a) > 0.05) out.push(`${p.family}${p.role ? ' ' + p.role : ''} blocks a window on the ${w.wall} wall`);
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
  const seatTargets = (p, what) => p.seats.map((q) => ({ what, p: [q.p[0], q.p[1]], r: what === 'a chair' ? 0.75 : 0.65 }));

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
    L.put(gr, blX, (back.rect[1] + back.rect[3]) / 2 - (gfp.mx[1] + gfp.mn[1]) / 2, 0, topH, { role: 'griddle', on: back });
    // the counter across the room, its back an aisle (0.95 m) from the back line
    // (about three quarters of the room wide, the staff's way in at the kitchen end, a 1 m walk round
    // the other; past 3.6 m two lengths butted, their joined ends plain)
    const cTot = Math.max(1.2, Math.min(W * 0.78, W - 2.05)), nC = cTot > 3.6 ? 2 : 1, cLen = cTot / nC;
    const ct = L.roll('counter', 'diner', { shape: ['straight'], leftEnd: ['finished'], rightEnd: ['finished', 'hatch'] }, { length: cLen });
    const cfp = L.fp(ct), cW = cfp.mx[0] - cfp.mn[0];
    const cX0 = kitchenAt === 'right' ? W - 0.05 - 0.95 - nC * cW : 0.05 + 0.95, cY = blFront - 0.95 - cfp.mx[1];
    const cps = [];
    for (let i = 0; i < nC; i++) {
      const sp = nC === 1 ? ct : Object.assign({}, ct, i === 0 ? { rightEnd: 'wall' } : { leftEnd: 'wall' });
      cps.push(L.put(sp, cX0 + cW * (i + 0.5) + i * 0.002, cY, 0, 0, { role: 'counter', group: 'counter' }));
    }
    const counter = { rect: [cps[0].rect[0], cps[0].rect[1], cps[nC - 1].rect[2], cps[0].rect[3]], z1: cps[0].z1 };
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
    out.floor = L.roll('floor', 'diner', null);
    out.wall = [0xf2ead8, 0xe8e2d0, 0xd8e8e0, 0xf4e8c8][Math.floor(R() * 4)];
    return out;
  };

  // The konbini: the register counter along the side wall nearer the door (wall shelves behind it
  // for the staff), the reach-in cooler wall along the back, wall shelving down the other side, the
  // magazine rack under the front glass, island gondolas front to back with end caps, the copier in
  // a front corner.
  RECIPES.konbini = (L, room, R) => {
    const { W, D } = room, door = room.doors[0], out = { targets: [] };
    const sd = door.x < W / 2 ? 1 : -1, X = (u) => (sd > 0 ? u : W - u), inward = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
    // the cooler wall along the back (doors toward the room)
    // (runs of up to six doors, side by side, one look, the back wall filled but for the staff door)
    const co0 = L.roll('cooler', 'konbini', { kind: ['reach-in'] }, { units: 6.5 }), c6 = L.fp(co0), perU = (c6.mx[0] - c6.mn[0]) / 6;
    let left = W - 1.3, runs = [];
    while (left >= 2 * perU) { const n = Math.min(6, Math.floor(left / perU)); runs.push(n); left -= n * perU + 0.01; }
    let coolerFront = D;
    let xr = sd > 0 ? 1.2 : W - 1.2 - runs.reduce((a, n) => a + n * perU + 0.01, 0);
    for (const n of runs) {
      const co = Object.assign({}, co0, { units: n + 0.5 }), f = L.fp(co), wd = f.mx[0] - f.mn[0];
      const c = L.put(co, xr + wd / 2, D - 0.03 - f.mx[1], 0, 0, { role: 'coolers' });
      coolerFront = Math.min(coolerFront, c.rect[1]);
      out.targets.push({ what: 'the coolers', p: [xr + wd / 2, c.rect[1] - 0.4], r: 0.35 });
      xr += wd + 0.01;
    }
    // the counter: along the side wall by the door (the staff face the way in), from 0.9 m in, its
    // staff aisle and wall shelves (as long as the counter) behind it
    const ct = L.roll('counter', 'konbini', { shape: ['straight'], leftEnd: ['finished'], rightEnd: ['finished', 'hatch'] }, { length: Math.min(3.4, Math.max(1.8, (coolerFront - 2.4) * 0.6)) });
    const cf = L.fp(ct), cLen = cf.mx[0] - cf.mn[0], cDeep = cf.mx[1] - cf.mn[1];
    const back = L.roll('shelving', 'konbini', { kind: ['wall'] }, { bays: Math.min(4, Math.floor(cLen / 0.95)) + 0.5, depth: 0.4 });
    const bkf = L.fp(back), bkDeep = bkf.mx[1] - bkf.mn[1];
    const cy = 0.9 + cLen / 2, cx = X(0.05 + bkDeep + 0.95 + cf.mx[1]);
    const counter = L.put(ct, cx, cy, inward, 0, { role: 'counter' });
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
    // the magazine rack under the front glass, on the side away from the counter, clear of the door
    const mg = L.roll('shelving', 'konbini', { kind: ['magazine'] }, { bays: 2.5 });
    const mf = L.fp(mg), mLen = mf.mx[0] - mf.mn[0];
    // the copier in the far front corner, the magazine rack along the glass between it and the door
    const cp = L.roll('kiosk', 'konbini', { kind: ['copier'] }), cpf = L.fp(cp), cpW = cpf.mx[0] - cpf.mn[0];
    let farFrom = sd > 0 ? door.x + door.w / 2 + 0.5 : 0.05, farTo = sd > 0 ? W - 0.05 : door.x - door.w / 2 - 0.5;
    if (farTo - farFrom >= cpW + 0.1) {
      L.put(cp, sd > 0 ? W - 0.05 + cpf.mn[0] : 0.05 + cpf.mx[0], 0.05 + cpf.mx[1], Math.PI, 0, { role: 'copier', atWindow: true });
      if (sd > 0) farTo -= cpW + 0.1; else farFrom += cpW + 0.1;
    }
    if (farTo - farFrom >= mLen) L.put(mg, (farFrom + farTo) / 2, 0.05 + mf.mx[1], Math.PI, 0, { role: 'magazines', atWindow: true });
    // islands, front to back, an aisle (1.05 m) all round them
    const ix0 = counterEdge + 1.05, ix1 = W - (shelfEdge || 0.05) - 1.05, iy0 = 0.05 + 0.4 + 1.1, iy1 = coolerFront - 1.05;
    const isl = L.roll('shelving', 'konbini', { kind: ['island'] });
    const ifp = L.fp(isl), iDeep = ifp.mx[1] - ifp.mn[1], ec = L.roll('shelving', 'konbini', { kind: ['endcap'] }), ef = L.fp(ec), eDeep = ef.mx[1] - ef.mn[1], eW = ef.mx[0] - ef.mn[0];
    const pitch = Math.max(iDeep, eW) + 1.05, nI = Math.floor((ix1 - ix0 + 1.05) / pitch);
    const runLen = iy1 - iy0 - 2 * eDeep;
    if (nI > 0 && runLen > 0.95) {
      for (let i = 0; i < nI; i++) {
        const xa = ix0 + ((ix1 - ix0) - (nI * pitch - 1.05)) / 2 + pitch * i + (pitch - 1.05) / 2, xx = X(xa);
        // (one gondola up to four bays; a longer run is two, end to end)
        const nb = Math.min(8, Math.floor(runLen / 0.95)), parts = nb > 4 ? [Math.ceil(nb / 2), Math.floor(nb / 2)] : [nb];
        const gs = parts.map((b) => L.roll('shelving', 'konbini', { kind: ['island'] }, { bays: b + 0.5 })).map((g) => Object.assign(g, { colors: isl.colors, frame: isl.frame, strip: isl.strip }));
        const lens = gs.map((g) => { const f = L.fp(g); return f.mx[0] - f.mn[0]; }), gl = lens.reduce((a, b) => a + b, 0), ym = (iy0 + iy1) / 2, grp = 'island' + i;
        let yy = ym - gl / 2;
        gs.forEach((g, k) => { L.put(g, xx, yy + lens[k] / 2, Math.PI / 2, 0, { role: 'island', group: grp }); yy += lens[k]; });
        L.put(ec, xx, ym - gl / 2 - ef.mx[1] + 0.005, 0, 0, { role: 'end cap', group: grp });
        L.put(ec, xx, ym + gl / 2 - ef.mn[1] - 0.005, Math.PI, 0, { role: 'end cap', group: grp });
        out.targets.push({ what: 'an island aisle', p: [xx + (pitch / 2) * (sd > 0 ? 1 : -1), ym], r: 0.3 });
      }
    }
    out.floor = L.roll('floor', 'konbini', { pattern: ['sheet-vinyl', 'polished-concrete'] });
    out.wall = [0xf4f4f0, 0xeef0ee][Math.floor(R() * 2)];
    out.doors = [{ x: X(0.6), w: 0.9, wall: 'back', kind: 'staff' }];
    return out;
  };

  // The cafe: the back line (a work counter along the back wall, the espresso machine and grinder on
  // it), the serving counter across the room (a pastry case or a plain front, the register), a queue
  // space before it, and small tables for two in the front room; a menu board over the back line,
  // pendants over the counter.
  RECIPES.cafe = (L, room, R) => {
    const { W, D, H } = room, door = room.doors[0], out = { targets: [] };
    const kitchenAt = door.x < W / 2 ? 'right' : 'left';
    const blLen = Math.min(3.6, W - 1.6);
    const bl = L.roll('counter', 'cafe', { shape: ['straight'], front: ['plain'], base: ['toe-kick'], back: ['shelves', 'cupboards'], leftEnd: ['wall'], rightEnd: ['wall'] }, { length: blLen });
    const bfp = L.fp(bl), blW = bfp.mx[0] - bfp.mn[0], blX = kitchenAt === 'right' ? 0.05 + blW / 2 : W - 0.05 - blW / 2;
    const back = L.put(bl, blX, D - 0.02 + bfp.mn[1], Math.PI, 0, { role: 'back line' });
    let u = blX - blW / 2 + 0.15;
    for (const kind of ['espresso', 'grinder', 'grinder']) {
      const e = L.roll('equipment', 'cafe', { kind: [kind] }), ef = L.fp(e), ew = ef.mx[0] - ef.mn[0];
      if (u + ew > blX + blW / 2 - 0.1) break;
      L.put(e, u + ew / 2, (back.rect[1] + back.rect[3]) / 2 - (ef.mx[1] + ef.mn[1]) / 2, 0, bl.topH, { role: kind, on: back });
      u += ew + 0.1;
    }
    const cLen = Math.min(3.4, W - 2.6);
    const ct = L.roll('counter', 'cafe', { shape: ['straight'], base: ['toe-kick'], leftEnd: ['finished'], rightEnd: ['finished', 'hatch'] }, { length: cLen });
    const cfp = L.fp(ct), cW = cfp.mx[0] - cfp.mn[0];
    const cX = kitchenAt === 'right' ? 0.05 + cW / 2 + 0.95 : W - 0.05 - cW / 2 - 0.95;
    const counter = L.put(ct, Math.max(1.0 + cW / 2, Math.min(W - 1.0 - cW / 2, cX)), back.rect[1] - 0.95 - cfp.mx[1], 0, 0, { role: 'counter' });
    out.targets.push({ what: 'the counter', p: [(counter.rect[0] + counter.rect[2]) / 2, counter.rect[1] - 0.45], r: 0.35 });
    out.targets.push({ what: 'the staff aisle', p: [(counter.rect[0] + counter.rect[2]) / 2, (counter.rect[3] + back.rect[1]) / 2], r: 0.3 });
    const rg = L.roll('equipment', 'cafe', { kind: ['register'] }), rf = L.fp(rg);
    L.put(rg, counter.rect[0] + 0.25 + (rf.mx[0] - rf.mn[0]) / 2, counter.y + (cfp.mx[1] + cfp.mn[1]) / 2, Math.PI, counter.z1, { role: 'register', on: counter });
    // tables for two in the front room, an aisle round each, the queue space (1.6 m) before the counter
    const tb = L.roll('table', 'cafe', { shape: ['square', 'round'] }), ch = L.roll('chair', 'cafe', { kind: ['side-chair'], height: ['low'] });
    const tf = L.fp(tb), cf2 = L.fp(ch), tw = tf.mx[0] - tf.mn[0], d = tw / 2 + cf2.mx[1] - 0.1, setW = 2 * (d + cf2.mx[1]) + 0.1, setD = Math.max(tw, cf2.mx[0] - cf2.mn[0]);
    let zx0 = 0.35, zx1 = W - 0.35;
    const zy0 = 0.05, zy1 = counter.rect[1] - 1.6;
    // a banquette down the side wall away from the door: benches back to the wall, a small table
    // before each, a chair across it; the free tables take the rest
    {
      const far = door.x < W / 2 ? 1 : -1, wx = far > 0 ? W : 0, inX = -far; // (wall x, the way in)
      const bq = L.roll('booth', 'cafe', { layout: ['single'], people: ['2'] }), bqf = L.fp(bq), bqL = bqf.mx[0] - bqf.mn[0], bqD = bqf.mx[1] - bqf.mn[1];
      const n = Math.floor((zy1 - 0.4 + 0.01) / (bqL + 0.01));
      if (n >= 2 && W >= 6) {
        const aB = Math.atan2(inX, 0), aC = Math.atan2(-inX, 0);
        for (let i = 0; i < n; i++) {
          const y = 0.4 + bqL / 2 + i * (bqL + 0.01) + (zy1 - 0.4 - n * (bqL + 0.01)) / 2, grp = 'banq' + i;
          L.put(bq, wx + inX * (0.05 + bqD / 2), y, aB, 0, { role: 'banquette', group: grp, atWindow: true });
          const tx = wx + inX * (0.05 + bqD + 0.08 + tw / 2);
          L.put(tb, tx, y, 0, 0, { role: 'table', group: grp });
          out.targets.push(...seatTargets(L.put(ch, tx + inX * d, y, aC, 0, { role: 'chair', group: grp }), 'a chair'));
          out.targets.push({ what: 'the banquette', p: [tx + inX * (d + cf2.mx[1] + 0.35), y], r: 0.35 });
        }
        const edge = 0.05 + bqD + 0.08 + tw + (d - tw / 2) + cf2.mx[1] + 0.9;
        if (far > 0) zx1 = W - edge; else zx0 = edge;
      }
    }
    const px = setW + 0.95, py = setD + 0.95, nx = Math.floor((zx1 - zx0 + 0.95 - 0.5) / px), ny = Math.floor((zy1 - zy0 + 0.95 - 0.5) / py);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = zx0 + 0.25 + setW / 2 + i * px + ((zx1 - zx0 - 0.5) - (nx * px - 0.95)) / 2, y = zy0 + 0.25 + setD / 2 + j * py + ((zy1 - zy0 - 0.5) - (ny * py - 0.95)) / 2;
      if (Math.abs(x - door.x) < setW / 2 + door.w / 2 + 0.3 && y < setD / 2 + 1.4) continue; // (the way in kept clear)
      const grp = 'table' + i + '.' + j, t = L.put(tb, x, y, 0, 0, { role: 'table', group: grp });
      for (const [dx, a] of [[-1, Math.PI / 2], [1, -Math.PI / 2]]) out.targets.push(...seatTargets(L.put(ch, x + dx * d, y, a, 0, { role: 'chair', group: grp }), 'a chair'));
      void t;
    }
    const mb = L.roll('walldecor', 'cafe', { kind: ['menuboard'] }, { w: Math.min(1.9, blLen - 0.3) }), mfp = L.fp(mb);
    if (H - 0.15 - (mfp.mx[2] - mfp.mn[2]) > bl.topH + 0.55) L.put(mb, blX, D - mfp.mx[1], 0, Math.min(H - 0.15 - mfp.mx[2], 1.75), { role: 'menu board' });
    const lamp = L.roll('ceiling', 'cafe', { kind: ['pendant'] }, { h: Math.min(1.2, H - 2.15) }), lfp = L.fp(lamp);
    if (H - lfp.mx[2] >= 2.14) {
      const nL = Math.max(2, Math.round((counter.rect[2] - counter.rect[0]) / 1.1));
      for (let i = 0; i < nL; i++) L.put(lamp, counter.rect[0] + ((counter.rect[2] - counter.rect[0]) * (i + 0.5)) / nL, (counter.rect[1] + counter.rect[3]) / 2, 0, H - lfp.mx[2], { role: 'lamp' });
    }
    out.doors = [{ x: kitchenAt === 'right' ? W - 0.65 : 0.65, w: 0.9, wall: 'back', kind: 'kitchen' }];
    out.floor = L.roll('floor', 'cafe', null);
    out.wall = [0xf2ece0, 0xe4dccc, 0x3a3a38, 0xd8e0d8][Math.floor(R() * 4)];
    return out;
  };

  // ---- the plan ------------------------------------------------------------------------------
  // Each trade's front: the door (leaves: 1, 2 or either; open: swing or slide, the sliders opening
  // by themselves) and the shopfront's sill; side: glazed side walls toward the front.
  const FRONTS = (I.FRONTS = {
    diner: { leaves: 2, open: 'swing', sill: 0.8, side: true },
    cafe: { leaves: 'either', open: 'swing', sill: 0.45, side: true },
    konbini: { leaves: 2, open: 'slide', sill: 0.3, side: false },
    shop: { leaves: 1, open: 'swing', sill: 0.5, side: false },
  });
  // room: { recipe, seed, W, D, H, door: { x, w } } -> { room, pieces, doors, floor, wall, targets }
  I.plan = (room) => {
    const R = F.rng((room.seed | 0) + 7);
    const fr = FRONTS[room.recipe] || FRONTS.shop, rr = F.rng((room.seed | 0) + 3);
    const r = Object.assign({ H: 3.2 }, room);
    // the front door: the trade's kind (a pair of glass doors, one, or automatic sliders), its width
    // from the building when it has one; kept 0.3 m inside the wall's ends
    const leaves = room.door && room.door.leaves ? room.door.leaves : fr.leaves === 'either' ? (rr() < 0.5 ? 1 : 2) : fr.leaves;
    const dw = room.door && room.door.w ? room.door.w : leaves === 2 ? 1.8 : 0.95;
    const dx = Math.max(dw / 2 + 0.3, Math.min(r.W - dw / 2 - 0.3, room.door && room.door.x != null ? room.door.x : r.W / 2));
    r.doors = [{ wall: 'front', kind: 'front', x: dx, w: dw, leaves: dw >= 1.5 ? 2 : 1, open: fr.open, glass: true }];
    // windows: shopfront glass either side of the door (and a transom over it), the trade's sill;
    // the side walls glazed toward the front for a diner or a cafe
    const head = Math.min(r.H - 0.35, 2.6);
    r.windows = [[0.3, dx - dw / 2 - 0.15], [dx + dw / 2 + 0.15, r.W - 0.3]].filter(([a, b]) => b - a > 0.5).map(([a, b]) => ({ wall: 'front', a, b, sill: fr.sill, head }));
    r.transom = { z0: 2.25, z1: head };
    if (fr.side) for (const wall of ['left', 'right']) { const b = Math.min(r.D * 0.45, 4.6); if (b - 0.5 > 0.8) r.windows.push({ wall, a: 0.5, b, sill: 0.95, head }); }
    const L = Layout(r);
    const extra = RECIPES[r.recipe](L, r, R);
    const lib = MB.furnishMaterials.lib, fm = extra.floor ? `floor.${extra.floor.pattern}.${Math.max(0, 'abcd'.indexOf(extra.floor.colorway))}` : null;
    const floorMat = fm && lib[fm] ? fm : fm ? `floor.${extra.floor.pattern}.0` : null;
    return { room: r, pieces: L.pieces, doors: [...r.doors, ...(extra.doors || [])], windows: r.windows, transom: r.transom, floor: extra.floor, floorMat, wall: extra.wall, targets: extra.targets || [] };
  };
})();
