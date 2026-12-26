// The flats over the shops, furnished (APARTMENTS_PLAN.md step 5; the pieces: HOME_FURNITURE_LIST.md).
//
//   MB.flatFurnish.floors(flats, sh)   js/flats.js MB.flats.plan's result with its furniture: each flat gets
//       .home   who lives there and what they like: { taste, mixed, who, tidy, rich, ... }
//       .pieces [{ spec, x, y, z (over the flat's floor), a, room (its index in the flat's rooms), role, bx }]
//               (bx: what a walker bumps into, in the building's frame: [x0, y0, x1, y1, z0, z1])
//       .stubs  [[x0, y0, x1, y1, room]]: short walls built for it (the open end of a built-in tub)
//   sh: js/upstairs.js Up.shell: { W, D, fh, H (a room's height), seed, wins: [per floor: [{ wall, a, b, z0, z1 }]] }
//
// Worked out once, when the building is placed, and saved with it (js/room-bake.js). A room is furnished as people
// do it: what it can't do without first and where it works best, then what goes with that (the nightstand by the
// bed, the lamp by the chair), then the walls, then the small things. Nothing is put down that shuts a door, blocks
// a window or cuts a part of the room off: each piece that stands on the floor is tried on the room's own plan.
// The frame: x along the front, y in from it. A piece's front is toward its own -y (js/interiors.js).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = (G.MB = G.MB || {});
  const FF = (MB.flatFurnish = {});
  const T = 0.12, HP = Math.PI / 2, STEP = 0.1;
  const rngOf = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const TASTES = ['colonial', 'farmhouse', 'midcentury', 'modern', 'dated'];
  const A = { n: Math.PI, s: 0, w: HP, e: -HP }; // (a piece's turn with its back on that wall)
  const OPP = { n: 's', s: 'n', w: 'e', e: 'w' }, SIDES = ['n', 's', 'w', 'e'], alongX = (w) => w === 'n' || w === 's';
  const hit = (a, b, e = 0.005) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  const r3 = (v) => +v.toFixed(3);
  // (l in an order R rolls: never a sort by coin flips, which the browser may run another way the next time)
  const mixUp = (l, R) => l.map((v) => [R(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);

  // ---- who lives there ------------------------------------------------------------------------------------
  const WOODS = { colonial: ['walnut', 'cherry'], farmhouse: ['honey', 'natural'], midcentury: ['walnut', 'honey'], modern: ['whiteoak', 'espresso', 'natural'], dated: ['honey', 'cherry', 'walnut'] };
  const METALS = { colonial: ['brass', 'nickel'], farmhouse: ['black', 'nickel'], midcentury: ['brass', 'nickel'], modern: ['black', 'nickel'], dated: ['brass', 'nickel'] };
  const CLOTHS = { colonial: [[0x8a3a34, 0xd8c08a], [0x3e5a72, 0xd8cba8], [0x5a6e50, 0xe8e0cc], [0xb89a5a, 0x6a3a30]], farmhouse: [[0x8aa0a8, 0xf0ebe0], [0xa84a3e, 0xf0ebe0], [0x7a8a6a, 0xe8dcc0], [0xc8a868, 0x5a6a70]], midcentury: [[0xd0742e, 0xe6dcc4], [0x3a6a74, 0xd8b45a], [0x6a8a72, 0xe0a848], [0xb8502e, 0x4a4238]], modern: [[0x5e7078, 0xe4e2dc], [0x4a4e54, 0xc8beb0], [0x8a9a8c, 0xe4e2dc], [0xb87a5a, 0xd8d0c4]], dated: [[0xc89a7a, 0x8a9ab0], [0xa8b89a, 0xd8b8a0], [0x9a5a4a, 0xe0d4b8], [0x7a8a9a, 0xd8c0b0]] };
  const PAINTED = { colonial: [0xe8e2d2, 0x7d8f86, 0x5a6e78], farmhouse: [0xf0ece0, 0x8aa09a, 0xa8b49a, 0xc8b89a], midcentury: [0xe8e2d2, 0xd8b45a], modern: [0xf0efeb, 0x3a4654, 0x8a9a8c], dated: [0xf0eadc, 0xc8d0c0, 0xe0c8b8] };
  const home = (flat, seed) => {
    const R = rngOf(seed ^ 0x51ed), pick = (l) => l[Math.floor(R() * l.length)], beds = flat.beds;
    const taste = pick(['colonial', 'colonial', 'farmhouse', 'midcentury', 'modern', 'modern', 'dated']), mixed = R() < (beds === 2 ? 0.3 : 0.2);
    const who = beds === 0 ? pick(['one', 'one', 'student']) : beds === 1 ? pick(['one', 'couple', 'couple', 'elder']) : beds === 2 ? pick(['family', 'roommates', 'couple', 'family', 'elder']) : pick(['family', 'family', 'roommates']);
    const cloth = pick(CLOTHS[taste]);
    return {
      taste, mixed, who, tidy: r3(R()), rich: r3(who === 'student' || who === 'roommates' ? R() * 0.55 : R()), beds,
      woods: mixUp(WOODS[taste], R), metal: pick(METALS[taste]), cloth: cloth[0], cloth2: cloth[1], painted: pick(PAINTED[taste]),
      heat: null, plate: pick({ colonial: ['brass', 'white'], farmhouse: ['white', 'black'], midcentury: ['almond', 'white'], modern: ['white', 'black', 'steel'], dated: ['almond', 'white'] }[taste]),
    };
  };
  FF.home = home;

  // ---- a room as furniture sees it ---------------------------------------------------------------------------
  const outer = (sh, r) => ({ n: r[1] < 0.02, s: r[3] > sh.D - 0.02, w: r[0] < 0.02, e: r[2] > sh.W - 0.02 });
  function roomOf(flat, i, sh, wins, ctx) {
    const q = flat.rooms[i], out = outer(sh, q.rect), h = T / 2, r = q.rect;
    const B = [r[0] + (out.w ? 0 : h), r[1] + (out.n ? 0 : h), r[2] - (out.e ? 0 : h), r[3] - (out.s ? 0 : h)];
    const R = { i, kind: q.kind, B, out, W: B[2] - B[0], D: B[3] - B[1], H: sh.H, keep: [], occ: [], uses: [], gaps: { n: [], s: [], w: [], e: [] }, wins: { n: [], s: [], w: [], e: [] }, pts: [], doors: [], wet: new Set(), pieces: ctx.pieces, F: ctx.F, ctx };
    R.area = R.W * R.D;
    flat.doors.forEach((d) => {
      const into = d.to === i, from = d.from === i;
      if (!into && !from) return;
      const v = d.vert, side = v ? (Math.abs(d.at - r[0]) < 0.02 ? 'w' : 'e') : Math.abs(d.at - r[1]) < 0.02 ? 'n' : 's';
      const T1 = flat.rooms[d.to], F1 = d.from >= 0 ? flat.rooms[d.from] : null, jx = v ? 1 : 0;
      // (as js/upstairs.js hangs it: into the room; a shallow closet's out of it, unless that is a hall)
      const outw = T1.kind === 'closet' && F1 && F1.kind !== 'hall' && Math.min(T1.rect[2] - T1.rect[0], T1.rect[3] - T1.rect[1]) < 1.3, leafIn = !d.open && (outw ? from : into);
      const swingRoom = outw ? F1 : T1, lo = swingRoom.rect[jx], hi = swingRoom.rect[jx + 2], hinge = d.c - d.w / 2 - lo < hi - d.c - d.w / 2 ? 'lo' : 'hi';
      const g = d.whole ? 0.4 : d.open ? 0.75 : leafIn ? d.w + 0.06 : 0.62, w = d.w / 2 + 0.05, u0 = d.c - w, u1 = d.c + w, b = B;
      R.keep.push(side === 'n' ? [u0, b[1], u1, b[1] + g] : side === 's' ? [u0, b[3] - g, u1, b[3]] : side === 'w' ? [b[0], u0, b[0] + g, u1] : [b[2] - g, u0, b[2], u1]);
      R.gaps[side].push({ a: d.c - d.w / 2 - (d.whole ? 0 : 0.1), b: d.c + d.w / 2 + (d.whole ? 0 : 0.1), z1: d.whole ? 9 : 2.32 });
      R.pts.push(side === 'n' ? [d.c, b[1] + 0.3] : side === 's' ? [d.c, b[3] - 0.3] : side === 'w' ? [b[0] + 0.3, d.c] : [b[2] - 0.3, d.c]);
      R.doors.push({ side, c: d.c, w: d.w, open: !!d.open, whole: !!d.whole, front: !!d.front, leafIn, hinge, other: into ? (F1 ? F1.kind : 'landing') : T1.kind });
    });
    if (q.closet) { // (a closet built into the room: its front, and its pair of doors)
      const c = q.closet.rect, s = q.closet.side, f = T;
      const box = s === 'w' ? [B[0], c[1] - f, c[2] + f, c[3] + f] : s === 'e' ? [c[0] - f, c[1] - f, B[2], c[3] + f] : s === 'n' ? [c[0] - f, B[1], c[2] + f, c[3] + f] : [c[0] - f, c[1] - f, c[2] + f, B[3]];
      const bx = [Math.max(B[0], box[0]), Math.max(B[1], box[1]), Math.min(B[2], box[2]), Math.min(B[3], box[3])], v = s === 'w' || s === 'e', m = v ? (c[1] + c[3]) / 2 : (c[0] + c[2]) / 2, w = Math.min(1.4, (v ? c[3] - c[1] : c[2] - c[0]) - 0.2), g = w / 2 + 0.05, k = w / 2 + 0.06;
      R.occ.push({ rect: bx, z0: 0, z1: sh.H, fixed: true });
      R.keep.push(s === 'w' ? [bx[2], m - k, bx[2] + g, m + k] : s === 'e' ? [bx[0] - g, m - k, bx[0], m + k] : s === 'n' ? [m - k, bx[3], m + k, bx[3] + g] : [m - k, bx[1] - g, m + k, bx[1]]);
      R.pts.push(s === 'w' ? [bx[2] + 0.35, m] : s === 'e' ? [bx[0] - 0.35, m] : s === 'n' ? [m, bx[3] + 0.35] : [m, bx[1] - 0.35]);
      R.reach = { box: bx, side: s, inner: c };
    }
    for (const w of wins) {
      const side = { front: 'n', back: 's', left: 'w', right: 'e' }[w.wall], j = alongX(side) ? 0 : 1;
      // (one a wall stands across, js/flats.js' last resort: each room keeps its part of it clear)
      const whole = w.a > r[j] - 0.02 && w.b < r[j + 2] + 0.02, a = Math.max(w.a, r[j]), b = Math.min(w.b, r[j + 2]);
      if (R.out[side] && b - a > 0.05) R.wins[side].push({ a, b, s: w.z0, h: w.z1, side, ...(whole ? {} : { part: true }) });
    }
    flat.rooms.forEach((o, k) => { if (k === i || !['bath', 'kitchen', 'great', 'studio'].includes(o.kind)) return; for (const [s, on] of [['w', Math.abs(o.rect[2] - r[0])], ['e', Math.abs(o.rect[0] - r[2])], ['n', Math.abs(o.rect[3] - r[1])], ['s', Math.abs(o.rect[1] - r[3])]]) if (on < 0.02 && (alongX(s) ? Math.min(o.rect[2], r[2]) - Math.max(o.rect[0], r[0]) : Math.min(o.rect[3], r[3]) - Math.max(o.rect[1], r[1])) > 0.6) R.wet.add(s); });
    return R;
  }

  // ---- putting things down ------------------------------------------------------------------------------------
  const turn = (p, a) => [Math.cos(a) * p[0] - Math.sin(a) * p[1], Math.sin(a) * p[0] + Math.cos(a) * p[1]];
  const boxAt = (mn, mx, x, y, a) => { const c = [[mn[0], mn[1]], [mx[0], mn[1]], [mx[0], mx[1]], [mn[0], mx[1]]].map((p) => turn(p, a)); return [x + Math.min(...c.map((q) => q[0])), y + Math.min(...c.map((q) => q[1])), x + Math.max(...c.map((q) => q[0])), y + Math.max(...c.map((q) => q[1]))]; };
  const fpOf = (spec) => MB.interiors.footprint(spec);
  // the floor of the room someone 0.5 m wide can stand on, and whether every door and place to use is joined
  function joined(R, extra) {
    const [x0, y0, x1, y1] = R.B, nx = Math.max(1, Math.round((x1 - x0) / STEP)), ny = Math.max(1, Math.round((y1 - y0) / STEP)), g = new Uint8Array(nx * ny), pad = 0.3;
    const block = (r) => { const a = Math.max(0, Math.ceil((r[0] - pad - x0) / STEP - 0.5)), b = Math.min(nx - 1, Math.floor((r[2] + pad - x0) / STEP - 0.5)), c = Math.max(0, Math.ceil((r[1] - pad - y0) / STEP - 0.5)), d = Math.min(ny - 1, Math.floor((r[3] + pad - y0) / STEP - 0.5)); for (let j = c; j <= d; j++) g.fill(1, j * nx + a, j * nx + b + 1); };
    // (kept off the walls too, as far as the room has it)
    const mx = Math.min(0.28, (x1 - x0) / 2 - 0.08), my = Math.min(0.28, (y1 - y0) / 2 - 0.08);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (i + 0.5) * STEP, v = (j + 0.5) * STEP; if (u < mx || v < my || x1 - x0 - u < mx || y1 - y0 - v < my) g[j * nx + i] = 1; }
    for (const o of R.occ) if (!o.walk && !o.thin && o.z0 < 1.7) block(o.rect);
    for (const r of extra || []) block(r);
    const cell = (p) => { // (the free cell nearest it, within a step)
      const cx = Math.max(0, Math.min(nx - 1, Math.floor((p[0] - x0) / STEP))), cy = Math.max(0, Math.min(ny - 1, Math.floor((p[1] - y0) / STEP)));
      let best = -1, bd = 9; for (let j = Math.max(0, cy - 3); j <= Math.min(ny - 1, cy + 3); j++) for (let i = Math.max(0, cx - 3); i <= Math.min(nx - 1, cx + 3); i++) if (!g[j * nx + i]) { const d = Math.hypot(i - cx, j - cy); if (d < bd) { bd = d; best = j * nx + i; } }
      return best;
    };
    const pts = [...R.pts, ...R.uses.filter((u) => u.pt).map((u) => u.pt)];
    if (!pts.length) return true;
    const s = cell(pts[0]); if (s < 0) return false;
    const seen = new Uint8Array(nx * ny), q = [s]; seen[s] = 1;
    while (q.length) { const p = q.pop(), x = p % nx, y = (p / nx) | 0; if (x > 0 && !seen[p - 1] && !g[p - 1]) { seen[p - 1] = 1; q.push(p - 1); } if (x < nx - 1 && !seen[p + 1] && !g[p + 1]) { seen[p + 1] = 1; q.push(p + 1); } if (y > 0 && !seen[p - nx] && !g[p - nx]) { seen[p - nx] = 1; q.push(p - nx); } if (y < ny - 1 && !seen[p + nx] && !g[p + nx]) { seen[p + nx] = 1; q.push(p + nx); } }
    return pts.every((p) => { const c = cell(p); return c >= 0 && seen[c]; });
  }
  // may a piece be there? pose { x, y, a, rect, z0, z1 }. o: walk (a rug), over (may stand in another's space for use),
  // thin (hung flat on the wall), win: true (may cover a window: what hangs at it)
  function free(R, p, o = {}) {
    const [x0, y0, x1, y1] = p.rect, B = R.B, e = 0.012 + (o.into || 0);
    if (x0 < B[0] - e || y0 < B[1] - e || x1 > B[2] + e || y1 > B[3] + e || p.z1 > R.H + 0.01) return false;
    if (o.walk) return !R.occ.some((q) => (q.fixed || q.walk || (o.clearOf && o.clearOf(q))) && hit(q.rect, p.rect));
    if (!o.thin && !o.onKeep && p.z0 < 2.06 && R.keep.some((k) => hit(k, p.rect))) return false;
    if (R.occ.some((q) => !q.walk && q.z0 < p.z1 - 0.004 && q.z1 > p.z0 + 0.004 && !(o.with && o.with.includes(q)) && hit(q.rect, p.rect, 0.008))) return false;
    if (!o.over && p.z0 < 1.7 && !o.thin && R.uses.some((u) => u.rect && hit(u.rect, p.rect, 0.01))) return false;
    if (!o.win) for (const s of SIDES) {
      const near = s === 'n' ? y0 < B[1] + 0.3 : s === 's' ? y1 > B[3] - 0.3 : s === 'w' ? x0 < B[0] + 0.3 : x1 > B[2] - 0.3; if (!near) continue;
      const a = alongX(s) ? x0 : y0, b = alongX(s) ? x1 : y1;
      for (const w of R.wins[s]) if (p.z1 > w.s - 0.06 && p.z0 < w.h + 0.1 && b > w.a - 0.12 && a < w.b + 0.12 && !(o.lowWin && p.z1 < w.s + 0.12)) return false;
      if (o.thin || p.z0 > 2.06) for (const g of R.gaps[s]) if (p.z0 < g.z1 && b > g.a && a < g.b) return false;
    }
    return true;
  }
  const useRect = (p, wall, d) => (wall === 'n' ? [p.rect[0], p.rect[3], p.rect[2], p.rect[3] + d] : wall === 's' ? [p.rect[0], p.rect[1] - d, p.rect[2], p.rect[1]] : wall === 'w' ? [p.rect[2], p.rect[1], p.rect[2] + d, p.rect[3]] : [p.rect[0] - d, p.rect[1], p.rect[0], p.rect[3]]);
  // the piece put down for good. o: role, room, use (metres kept free in front of it), pt (that must be walked up to)
  function lay(R, spec, p, o = {}) {
    const fp = fpOf(spec), q = { spec, x: r3(p.x), y: r3(p.y), z: r3(p.z || 0), a: +p.a.toFixed(4), room: R.i, role: o.role || spec.kind || spec.family, bx: [] };
    if (!o.walk && !o.thin && p.z0 < 1.7 && !o.top) for (const b of fp.boxes) q.bx.push([...boxAt(b.min, b.max, p.x, p.y, p.a), p.z + b.min[2], p.z + b.max[2]].map(r3));
    R.pieces.push(q);
    const occ = { rect: p.rect, z0: p.z0, z1: p.z1, walk: !!o.walk, thin: !!o.thin, piece: q, wall: p.wall, role: q.role };
    if (!o.top) R.occ.push(occ);
    if (o.use && p.wall) { const u = useRect(p, p.wall, o.use); R.uses.push({ rect: u, by: occ, ...(o.pt === false ? {} : { pt: [(u[0] + u[2]) / 2, (u[1] + u[3]) / 2] }) }); }
    q.occ = occ;
    return q;
  }
  // where a piece stands with its back on a wall, its middle at u along it
  function pose(R, spec, wall, u, gap = 0, z = 0) {
    const fp = fpOf(spec), def = R.F.families[spec.family], a = A[wall], r0 = boxAt(fp.mn, fp.mx, 0, 0, a), B = R.B, ins = def.inset ? def.inset(spec) : 0;
    let x, y;
    if (ins || def.id === 'windowdress') { const d = spec.d / 2 - ins + gap; x = wall === 'w' ? B[0] + d : wall === 'e' ? B[2] - d : u; y = wall === 'n' ? B[1] + d : wall === 's' ? B[3] - d : u; }
    else { x = wall === 'w' ? B[0] + gap - r0[0] : wall === 'e' ? B[2] - gap - r0[2] : u - (r0[0] + r0[2]) / 2; y = wall === 'n' ? B[1] + gap - r0[1] : wall === 's' ? B[3] - gap - r0[3] : u - (r0[1] + r0[3]) / 2; }
    return { x, y, z, a, wall, u, rect: [r0[0] + x, r0[1] + y, r0[2] + x, r0[3] + y], z0: z + fp.mn[2], z1: z + fp.mx[2] };
  }
  const span = (R, wall) => (alongX(wall) ? [R.B[0], R.B[2]] : [R.B[1], R.B[3]]);
  // the spec against a wall where it fits. o: walls (in the order to try, or tried mixed: any), at: 'mid', 'corner', 'any',
  // near: [x, y], u: just there; use, over, z, gap, check(p)
  function against(R, spec, o = {}) {
    if (!spec) return null;
    const rnd = R.ctx.rnd, fp = fpOf(spec), w = fp.mx[0] - fp.mn[0], cand = [];
    (o.walls || SIDES).forEach((s, si) => {
      const [a, b] = span(R, s), lo = a + w / 2 + 0.002, hi = b - w / 2 - 0.002;
      if (hi < lo - 1e-6) return;
      const us = o.u != null ? [o.u] : []; if (o.u == null) { const n = Math.max(1, Math.round((hi - lo) / 0.1)); for (let k = 0; k <= n; k++) us.push(lo + ((hi - lo) * k) / n); if (hi - lo < 0.02) us.length = 1; }
      for (const u of us) {
        const m = (a + b) / 2, off = Math.abs(u - m) / Math.max(0.1, (b - a) / 2), edge = Math.min(u - lo, hi - u);
        let v = (o.mixed ? 0 : si * 10) + rnd() * 0.3;
        if (o.near) { const p = pose(R, spec, s, u, 0); v += Math.hypot((p.rect[0] + p.rect[2]) / 2 - o.near[0], (p.rect[1] + p.rect[3]) / 2 - o.near[1]) * 2; } else if (o.at === 'mid') v += off * 3; else if (o.at === 'corner') v += edge * 3; else v += Math.min(edge, 0.4) * 1.2 + rnd() * 1.5;
        if (o.score) v += o.score(s, u);
        if (Number.isFinite(v)) cand.push([v, s, u]);
      }
    });
    cand.sort((p, q) => p[0] - q[0]);
    let looks = 0;
    for (const [, s, u] of cand) {
      const p = pose(R, spec, s, u, o.gap || 0, o.z || 0);
      if (!free(R, p, o)) continue;
      if (o.use && !o.over) { const q = useRect(p, s, o.use), B = R.B; if (q[0] < B[0] - 0.01 || q[1] < B[1] - 0.01 || q[2] > B[2] + 0.01 || q[3] > B[3] + 0.01 || R.occ.some((k) => !k.walk && k.z0 < 1.7 && hit(k.rect, q, 0.02))) continue; }
      if (o.check && !o.check(p)) continue;
      if (p.z0 < 1.7 && !o.thin && !o.walk) {
        if (++looks > 40) return null;
        const u1 = o.use && useRect(p, s, o.use), was = R.uses.length;
        if (u1 && o.pt !== false) R.uses.push({ pt: [(u1[0] + u1[2]) / 2, (u1[1] + u1[3]) / 2] });
        const ok = joined(R, [p.rect]); R.uses.length = was;
        if (!ok) continue;
      }
      return lay(R, spec, p, o);
    }
    return null;
  }
  // the spec free on the floor at (x, y) turned a
  function place(R, spec, x, y, a, o = {}) {
    if (!spec) return null;
    const fp = fpOf(spec), z = o.z || 0, p = { x, y, z, a, rect: boxAt(fp.mn, fp.mx, x, y, a), z0: z + fp.mn[2], z1: z + fp.mx[2] };
    if (!o.top) { if (!free(R, p, o)) return null; if (o.check && !o.check(p)) return null; if (!o.walk && p.z0 < 1.7 && !joined(R, [p.rect])) return null; }
    return lay(R, spec, p, o);
  }

  // ---- choosing pieces -------------------------------------------------------------------------------------------
  // roll(fid, { kinds, slots, dims, colors, max: { w }, taste }): a piece of the household's taste, one of `kinds` where given
  // (another taste's where theirs has none of them)
  function roller(F, H, seed) {
    let n = 0;
    const R = rngOf(seed ^ 0x77a1), pick = (l) => l[Math.floor(R() * l.length)];
    const roll = (fid, o = {}) => {
      const def = F.families[fid]; if (!def) return null;
      const order = [o.taste || (H.mixed && !o.strict && R() < 0.55 ? pick(TASTES) : H.taste), ...mixUp(TASTES, R)];
      const has = (t) => !o.kinds || !def.styles[t].kind || def.styles[t].kind.some((k) => o.kinds.includes(k));
      const t = order.find((q) => def.styles[q] && has(q)) || (o.kinds ? order[0] : null); if (!t) return null;
      const st = Object.assign({}, def.styles[t]); if (o.kinds) { const k = (st.kind || def.slots.kind).filter((q) => o.kinds.includes(q)); st.kind = k.length ? k : o.kinds; }
      for (const k in o.slots || {}) if (def.slots[k]) st[k] = [].concat(o.slots[k]);
      for (let tries = 0; tries < 14; tries++) {
        const s = F.roll(fid, (seed + ++n * 7919) >>> 0, st);
        s.style = t;
        if (o.kinds && !o.kinds.includes(s.kind)) continue;
        if (o.max && Object.keys(o.max).some((d) => s[d] > o.max[d])) continue;
        if (o.min && Object.keys(o.min).some((d) => s[d] < o.min[d])) continue;
        if (o.dims) for (const d in o.dims) { const g = typeof def.dims[d] === 'function' ? def.dims[d](s) : def.dims[d]; s[d] = r3(Math.max(g[0], Math.min(g[1], o.dims[d]))); }
        if (s.colors) {
          if ('wood' in s.colors && !o.ownWood) { if (s.finish === 'wood' || s.finish === undefined) s.colors.wood = F.STAIN[H.wood || H.woods[0]]; else if (s.finish === 'painted') s.colors.wood = H.painted; }
          if (o.colors) Object.assign(s.colors, o.colors);
        }
        if (F.problems(s).length) continue;
        return s;
      }
      return null;
    };
    return { roll, pick, R };
  }

  // things on a piece's top. what: [[family, opts]...]; each a free place on it, the first toward the back
  function dress(R, piece, what, o = {}) {
    if (!piece) return 0;
    const fp = fpOf(piece.spec), tops = fp.surfaces.slice().sort((a, b) => b.rect[2] - b.rect[0] - (a.rect[2] - a.rect[0])), top = o.top || tops[0], { roll, rnd } = R.ctx;
    if (!top) return 0;
    const taken = (piece.taken = piece.taken || []), [x0, y0, x1, y1] = top.rect; let n = 0;
    for (const [fid, q = {}] of what) {
      const s = roll(fid, q); if (!s) continue;
      const f = fpOf(s), a = q.turn != null ? q.turn : 0, r0 = boxAt(f.mn, f.mx, 0, 0, a), w = r0[2] - r0[0], d = r0[3] - r0[1], e = 0.012;
      if (w > x1 - x0 - 2 * e + 0.02 || d > y1 - y0 + 0.02) continue;
      let got = null;
      for (let t = 0; t < 26 && !got; t++) {
        const u = q.at != null && t < 6 ? q.at : rnd(), v = q.mid ? 0.5 : q.fwd != null ? q.fwd : 0.72 + rnd() * 0.22;
        const lx = x0 + e + w / 2 + (x1 - x0 - 2 * e - w) * u, ly = Math.max(y0 + e + d / 2, Math.min(y1 - e - d / 2, y0 + (y1 - y0) * v)), r = [lx - w / 2, ly - d / 2, lx + w / 2, ly + d / 2];
        if (taken.some((k) => hit(k, r, -0.012))) continue;
        got = { lx: lx - (r0[0] + r0[2]) / 2, ly: ly - (r0[1] + r0[3]) / 2, r };
      }
      if (!got) continue;
      const p = turn([got.lx, got.ly], piece.a), z = piece.z + top.z + 0.001, tall = z + f.mx[2];
      // (nothing standing up into what hangs over it, or in front of the glass more than a lamp would)
      const at = { x: piece.x + p[0], y: piece.y + p[1], z, a: piece.a + a, z0: z, z1: tall }; at.rect = boxAt(f.mn, f.mx, at.x, at.y, at.a);
      if (R.occ.some((k) => !k.walk && k !== piece.occ && k.z0 < tall && k.z1 > z + 0.02 && hit(k.rect, at.rect, 0.01))) continue;
      const B = R.B; if (at.rect[0] < B[0] - 0.01 || at.rect[1] < B[1] - 0.01 || at.rect[2] > B[2] + 0.01 || at.rect[3] > B[3] + 0.01) continue;
      taken.push(got.r);
      const lp = lay(R, s, at, { role: q.role || s.kind, top: true }); R.occ.push({ rect: at.rect, z0: z, z1: tall, piece: lp, small: true });
      n++;
    }
    return n;
  }
  FF.kit = { rngOf, roomOf, free, lay, pose, against, place, roller, dress, joined, span, boxAt, turn, fpOf, hit, r3, A, OPP, SIDES, alongX, TASTES, HP };

  // ---- the flat ----------------------------------------------------------------------------------------------------
  FF.flat = function (flat, sh, wins, seed) {
    const F = MB.furnish, H = home(flat, seed), ro = roller(F, H, seed), ctx = { F, H, sh, flat, pieces: [], stubs: [], miss: [], rnd: ro.R, roll: ro.roll, pick: ro.pick, chance: (p) => ro.R() < p, shuffle: (l) => l.map((v) => [ro.R(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]) };
    const rooms = flat.rooms.map((q, i) => roomOf(flat, i, sh, wins, ctx));
    ctx.rooms = rooms;
    // (each room one wood, two over a flat; who sleeps where: the biggest bedroom the grown-ups')
    const beds = rooms.filter((r) => r.kind === 'bed').sort((a, b) => b.area - a.area);
    beds.forEach((r, k) => { r.who = k === 0 ? (H.who === 'couple' || H.who === 'family' || H.who === 'elder' ? 'two' : 'one') : H.who === 'family' ? (k === 1 ? 'child' : ctx.pick(['child', 'teen', 'baby'])) : H.who === 'roommates' ? 'one' : 'guest'; });
    H.pet = ctx.chance(0.3) ? ctx.pick(['dog', 'cat', 'cat']) : null;
    H.laundry = null;
    // (one heating system to a building)
    H.heat = ['radiator', 'radiator', 'cover', 'baseboard', 'register', 'panel'][Math.floor(rngOf(sh.seed ^ 0x4ea7)() * 6)];
    const RM = FF.rooms, ORDER = ['bath', 'kitchen', 'great', 'studio', 'bed', 'dining', 'living', 'study', 'closet', 'hall'];
    for (const kind of ORDER) for (const R of rooms) if (R.kind === kind) { H.wood = H.woods[(R.i * 7 + (seed >>> 3)) % 3 ? 0 : 1] || H.woods[0]; RM[kind](R, ctx); }
    for (const R of rooms) FF.finish(R, ctx);
    for (const p of ctx.pieces) { delete p.occ; delete p.taken; }
    flat.home = Object.assign({}, H); delete flat.home.wood;
    flat.pieces = ctx.pieces; flat.stubs = ctx.stubs; flat.miss = ctx.miss;
    return flat;
  };
  FF.VERSION = 1;
  FF.floors = function (flats, sh) {
    if (!flats || !flats.floors) return flats;
    flats.floors.forEach((f, k) => f.flats.forEach((q, i) => FF.flat(q, sh, sh.wins[k] || [], (Math.imul(sh.seed ^ 0x3b1f, 31) + k * 977 + i * 131 + 7) >>> 0)));
    flats.furnished = FF.VERSION;
    return flats;
  };
})();
