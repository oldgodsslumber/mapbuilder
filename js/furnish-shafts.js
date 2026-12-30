// Stairs and elevators from floor to floor (js/stair-shape.js has their sizes): family `shaft`, one floor's worth of
// one, its front at -y, z = 0 this floor and h the floor above.
// kind: grand (a wide flight to a landing, two back), straight, stairwell (enclosed, doubling back), lift, service.
// span: bottom, middle or top of its run. What goes up from a floor belongs to that floor: a top has only the hole
// it comes up through, the rail round that hole or its walls and doors, and what hangs at an elevator's head.
// against: the sides that stand on a wall of the building, where the hole above needs no rail.
// The elevator's car stands at the bottom floor with its doors and the hall's open; it does not move yet: car, doors
// and counterweight are parts of their own (car.*, car.door.*, hall.door.*, weight.*) so that it can.
// Loads after js/furnish-clubhouse.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, S = MB.stairShape, { lin } = K, Z = [0, 0, 1], Y = [0, 1, 0], X = [1, 0, 0];
  const { SPECIES, palette, SJ, ctx } = F.shopKit, KINDS = ['grand', 'straight', 'stairwell', 'lift', 'service'], T = S.TREAD, SW = S.WALL;
  const dim = (k, v) => k.map((q) => Math.min(1, q * v)), WL = { as: { joint: true, sharp: true, wall: true } }, J = { as: { joint: true } }, SLAB = 0.3, GUARD = 1.07, RAIL = 0.92;
  // a house's own stair: painted (null: wood) risers and strings, its balusters, its rail, the runner on the steps, its walls, metal
  const LOOK = {
    baronial: { paint: null, bal: 'turned', runner: [0x24432f, 0xc8a050], wall: 0xe6d8b8, metal: ['brass', 0xc8a050], car: 'panel' },
    federal: { paint: 0xf4f1e8, bal: 'square', runner: [0x2c4058, 0xf0ece0], wall: 0xf0ece2, metal: ['brass', 0xc8a050], car: 'panel' },
    lodge: { paint: null, bal: 'iron', runner: [0x6a3a2a, 0xc89a68], wall: 0xead9b8, metal: ['iron', 0x3a3632], car: 'board' },
    crest: { paint: 0x2a2c2e, bal: 'iron', runner: [0x8c8676, 0x2a2c2e], wall: 0xf2eee6, metal: ['chrome', 0xc8ccd0], car: 'panel' },
    // (a yacht club's four: js/inside.js N.STYLES)
    mahogany: { paint: null, bal: 'turned', runner: [0x7a2a24, 0xc8a050], wall: 0xefe4d0, metal: ['brass', 0xc8a050], car: 'panel' },
    navy: { paint: 0xf4f1e8, bal: 'square', runner: [0x22344e, 0xf0ece0], wall: 0xe8ecee, metal: ['brass', 0xc8a050], car: 'panel' },
    shingle: { paint: 0xefe8da, bal: 'square', runner: [0x4a6a70, 0xe2d2b4], wall: 0xefe6d4, metal: ['brass', 0x94713c], car: 'board' },
    teak: { paint: null, bal: 'iron', runner: [0xd8ccb4, 0x22344e], wall: 0xf2ece0, metal: ['chrome', 0xc8ccd0], car: 'board' },
  };
  // a convex outline cut by a*y + b*z <= c
  const clip = (P, a, b, c) => { const out = [], f = (p) => a * p[0] + b * p[1] - c; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = f(p), v = f(q); if (u <= 1e-9) out.push(p); if ((u < -1e-9 && v > 1e-9) || (u > 1e-9 && v < -1e-9)) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.002; }); };

  function build(s, lod, m) {
    const c = ctx(s, lod, m), { hi, N, Q } = c, L = LOOK[s.look], FH = s.h, up = s.span !== 'top', from = s.span !== 'bottom', el = s.kind === 'lift' || s.kind === 'service', cars = el ? s.cars : 1;
    const [W, D] = s.long ? [S.shaftSize(s.kind, FH, cars)[0], s.long] : S.shaftSize(s.kind, FH, cars, s.turns, s.side, s.slim), C = S.climb(s.kind, W, D, FH, s), wd = s.species, kW = lin(s.colors.wood), pm = L.paint == null ? wd : 'gloss', kP = L.paint == null ? dim(kW, 0.9) : lin(L.paint), kWall = lin(s.colors.wall != null ? s.colors.wall : L.wall), [mm, mh] = s.kind === 'service' ? ['stainless', 0xb8bcc0] : L.metal, mk = lin(mh), steel = lin(0x9aa0a4), dark = lin(0x26282b), against = String(s.against).split('+'), collide = [];
    const cl = (a, b, u, v, z0, z1) => collide.push({ min: [a - W / 2 - 0.012, u - D / 2 - 0.012, z0], max: [b - W / 2 + 0.012, v - D / 2 + 0.012, z1] });
    // everything below in its own meters: u along the front from its left end, v back from it
    const box = (n, mat, a, b, u, v, z0, z1, k, o = {}) => { c.box(n, mat, a - W / 2, b - W / 2, u - D / 2, v - D / 2, z0, z1, hi && o.r ? o.r : 0, k, hi && o.r ? (o.wall ? { as: { joint: true, wall: true } } : J) : o.wall ? WL : SJ); if (!o.nc || s.kind === 'stairwell' || el) cl(a, b, u, v, z0, z1); };
    const rod = (n, mat, p, q, r, k, sides) => c.rod(n, mat, [p[0] - W / 2, p[1] - D / 2, p[2]], [q[0] - W / 2, q[1] - D / 2, q[2]], r, k, { n: sides || N(10, 4) });
    const lathe = (n, mat, p, ax, prof, seg, k) => c.lathe(n, mat, [p[0] - W / 2, p[1] - D / 2, p[2]], ax, prof, seg, k);
    // an outline in v and z drawn across u from a to b
    const side = (n, mat, a, b, pts, k) => { if (pts.length < 3) return; Q.poly(n, mat, [(a + b) / 2 - W / 2, -D / 2, 0], Y, Z, pts, b - a, k); };

    // ---- rails ---------------------------------------------------------------------------------------------
    const NH = L.bal === 'iron' ? 0.022 : 0.044;
    const newel = (n, u, v, z, h, o = {}) => {
      const r = 0.044, e = L.bal === 'iron' && !hi ? 0 : 0.012; cl(u - NH - e, u + NH + e, v - NH - e, v + NH + e, z, z + h + (L.bal === 'iron' ? 0.036 : 0.062)); if (L.bal === 'iron') { box(n, 'iron', u - 0.022, u + 0.022, v - 0.022, v + 0.022, z, z + h + (hi ? -0.03 : 0.036), dark, { r: 0.003, wall: o.wall, nc: true }); if (hi) lathe(n + '.cap', 'brass', [u, v, z + h - 0.0305], Z, [[0, 0.02], [0.008, 0.032], [0.035, 0.036], [0.058, 0.022], [0.066, 0.006]], 14, lin(0xc8a050)); return; }
      box(n, pm, u - r, u + r, v - r, v + r, z, z + h - 0.06, kP, { r: 0.004, wall: o.wall, nc: true }); box(n + '.top', wd, u - r - 0.012, u + r + 0.012, v - r - 0.012, v + r + 0.012, z + h - 0.0605, z + h + (hi ? -0.03 : 0.062), kW, { r: 0.006, nc: true }); if (hi) lathe(n + '.cap', wd, [u, v, z + h - 0.0305], Z, [[0, 0.03], [0.012, 0.024], [0.03, 0.04], [0.055, 0.044], [0.08, 0.03], [0.092, 0.008]], 14, kW);
    };
    const baluster = (n, u, v, z0, z1) => {
      if (L.bal === 'iron') { const h = z1 - z0; rod(n, 'iron', [u, v, z0], [u, v, z1], 0.007, dark, N(6, 4)); if (hi) lathe(n + '.knot', 'iron', [u, v, z0 + h * 0.5 - 0.05], Z, [[0, 0.008], [0.03, 0.02], [0.07, 0.02], [0.1, 0.008]], 8, dark); return; }
      if (L.bal === 'square' || !hi) return box(n, pm, u - 0.014, u + 0.014, v - 0.014, v + 0.014, z0, z1, kP, { nc: true, r: hi ? 0.002 : 0 });
      const h = z1 - z0; lathe(n, pm, [u, v, z0], Z, [[0, 0.018], [h * 0.16, 0.018], [h * 0.19, 0.01], [h * 0.24, 0.019], [h * 0.34, 0.021], [h * 0.62, 0.011], [h * 0.8, 0.011], [h * 0.83, 0.017], [h, 0.017]], 8, kP);
    };
    const handrail = (n, p, q, wall) => { const mat = wall || L.bal !== 'iron' || L.metal[0] !== 'chrome' ? wd : 'gloss', k = mat === wd ? kW : dark; rod(n, mat, p, q, 0.029, k, N(12, 4)); const g = 5; for (let i = 0; i < g; i++) { const a = p.map((w, j) => w + ((q[j] - w) * i) / g), b = p.map((w, j) => w + ((q[j] - w) * (i + 1)) / g); cl(Math.min(a[0], b[0]) - 0.032, Math.max(a[0], b[0]) + 0.032, Math.min(a[1], b[1]) - 0.032, Math.max(a[1], b[1]) + 0.032, Math.min(a[2], b[2]) - (wall ? 0.09 : RAIL + 0.17), Math.max(a[2], b[2]) + 0.035); } };
    // a level run from a to b at floor z, a newel at each end asked for
    const level = (n, a, b, z, h, ends = [1, 1], wall = false) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t], x = Math.abs(d[0]) > 0.5, lo = [Math.min(a[0], b[0]), Math.min(a[1], b[1])], up9 = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      if (ends[0]) newel(n + '.post0', ...a, z, h + 0.13, { wall }); if (ends[1]) newel(n + '.post1', ...b, z, h + 0.13, { wall }); const e0 = ends[0] ? 0.03 : 0, e1 = ends[1] ? 0.03 : 0, p = at(e0), q = at(len - e1); if (len < 0.25) return;
      box(n + '.shoe', pm, x ? Math.min(p[0], q[0]) : lo[0] - 0.03, x ? Math.max(p[0], q[0]) : up9[0] + 0.03, x ? lo[1] - 0.03 : Math.min(p[1], q[1]), x ? up9[1] + 0.03 : Math.max(p[1], q[1]), z, z + 0.04, kP, { r: 0.004, wall, nc: true });
      handrail(n + '.rail', [...p, z + h - 0.029], [...q, z + h - 0.029]); const k = Math.max(1, Math.round((len - 0.1) / 0.125)); for (let i = 0; i < k; i++) baluster(`${n}.bal.${i}`, ...at(0.05 + ((len - 0.1) * (i + 0.5)) / k), z + 0.0395, z + h - 0.05);
    };

    // ---- a flight --------------------------------------------------------------------------------------------
    // rails: which of its sides (lo, hi in u) have a balustrade; wall: which have a rail on a wall
    const flight = (n, f, { rails = [], walls = [], runner = false } = {}) => {
      const [a, , b] = f.r, v0 = f.up > 0 ? f.r[1] : f.r[3], y = (q) => v0 + f.up * q, rise = (f.z1 - f.z0) / f.n, len = (f.n - 1) * T, zn = (q) => f.z0 + rise * (q / T + 1), full = f.r[3] - f.r[1], ground = f.z0 < 0.01, st = 0.05, ua = a + st, ub = b - st;
      const run = (name, mat, p, q, u, v, z0, z1, k, o) => box(name, mat, u, v, Math.min(y(p), y(q)), Math.max(y(p), y(q)), z0, z1, k, o);
      for (let i = 0; i < f.n - 1; i++) {
        const z = f.z0 + (i + 1) * rise, zb = f.z0 + i * rise, s0 = i * T, s1 = s0 + T;
        run(`${n}.tread.${i}`, wd, s0 - (i || ground ? 0.028 : 0), s1 + (i < f.n - 2 ? 0.0195 : 0), ua, ub, z - 0.038, z, kW, { r: 0.006 }); run(`${n}.riser.${i}`, pm, s0, s0 + 0.02, ua, ub, i ? zb - 0.0002 : f.z0, z - 0.0375, kP);
        if (runner && !hi) run(`${n}.runner.${i}`, 'fabric', s0 + 0.004, s1, ua + 0.3, ub - 0.3, z - 0.001, z + 0.008, lin(L.runner[0]), { nc: true });
        if (runner && hi) { const w0 = ua + 0.28, w1 = ub - 0.28, kr = lin(L.runner[0]), kb = lin(L.runner[1]); for (const [p, q, k, tag] of [[w0 + 0.06, w1 - 0.06, kr, ''], [w0, w0 + 0.0598, kb, '.l'], [w1 - 0.0598, w1, kb, '.r']]) { run(`${n}.runner${tag}.${i}`, 'fabric', s0 - (i || ground ? 0.022 : 0), s1 - 0.0005, p, q, z - 0.0005, z + 0.007, k, { nc: true }); run(`${n}.runner.rise${tag}.${i}`, 'fabric', s0 - 0.0065, s0 + 0.0005, p, q, zb + (i ? 0.0075 : 0.002), z - 0.0385, k, { nc: true }); } if (hi) { for (const g of [w0 - 0.03, w1 + 0.012]) run(`${n}.rod.eye.${i}`, 'brass', s0 - 0.024, s0 + 0.0005, g, g + 0.018, zb + (i ? 0.011 : 0.004), zb + (i ? 0.029 : 0.022), lin(0xc8a050), { nc: true }); const zc = zb + (i ? 0.02 : 0.013); rod(`${n}.rod.${i}`, 'brass', [w0 - 0.02, y(s0 - 0.016), zc], [w1 + 0.02, y(s0 - 0.016), zc], 0.006, lin(0xc8a050), 6); } }
        cl(ua, ub, Math.min(y(s0 - 0.03), y(s1 + 0.02)), Math.max(y(s0 - 0.03), y(s1 + 0.02)), Math.max(ground ? 0 : f.z0 - 0.2, z - 0.35), z + 0.008);
      }
      // (its last riser, and the strip of floor between it and the floor's own edge)
      const top = f.z1 - (f.lands ? 0.05 : 0), s9 = len; if (full - len > 0.02) { run(n + '.lip', wd, s9 - 0.028, full, ua, ub, f.z1 - 0.038, f.z1, kW, { r: 0.006, wall: true }); run(n + '.lip.bed', pm, s9, full, ua, ub, f.z1 - SLAB, f.z1 - 0.0375, kP, { wall: true }); } else run(n + '.riser.last', pm, s9 - 0.0005, s9 + 0.0195, ua, ub, f.z1 - rise - 0.0002, top - (f.lands ? 0 : 0.0), kP, { wall: true }); void top;
      // the strings, closed, from just over the nosings; the plaster under the steps
      const line = (d) => (q) => zn(q) + d, up9 = line(0.045), dn = line(-0.29), P9 = (hiL, loL, cut, at = 0) => clip(clip([[at, loL(at)], [cut, loL(cut)], [cut, hiL(cut)], [at, hiL(at)]], 0, -1, -(ground ? 0 : f.z0 - 0.24)), 0, 1, f.z1).map(([q, z]) => [y(q), z]);
      const turn = (pts) => (f.up > 0 ? pts : pts.slice().reverse());
      for (const [i, u] of [[0, a], [1, b - st]]) side(`${n}.string.${i}`, pm, u, u + st, turn(P9(up9, dn, len, ground && rails.includes(i ? 'hi' : 'lo') ? NH * 2 + 0.001 : 0)), kP);
      { const lo9 = line(-0.285), z9 = ground ? 0 : f.z0 - 0.24, s9 = Math.max(0, (len * (z9 - lo9(0))) / (lo9(len) - lo9(0))), k9 = len > 5.2 ? 2 : 1; for (let i = 0; i < k9; i++) { const a9 = s9 + ((len - s9) * i) / k9, b9 = s9 + ((len - s9) * (i + 1)) / k9; side(`${n}.under.${i}`, 'plastic', ua - 0.0005, ub + 0.0005, turn(clip(clip([[a9, line(-0.285)(a9)], [b9, line(-0.285)(b9)], [b9, line(-0.22)(b9)], [a9, line(-0.22)(a9)]], 0, -1, -(ground ? 0 : f.z0 - 0.24)), 0, 1, f.z1).map(([q, z]) => [y(q), z])), lin(0xece6d8)); } }
      const g = Math.max(6, Math.ceil(len / 0.4)); for (let i = 0; i < g; i++) { const p = (len * i) / g, q = (len * (i + 1)) / g; for (const u of [a, b - st]) cl(u, u + st, Math.min(y(p), y(q)), Math.max(y(p), y(q)), Math.max(ground ? 0 : f.z0 - 0.24, dn(p)), Math.min(f.z1, up9(q))); cl(ua, ub, Math.min(y(p), y(q)), Math.max(y(p), y(q)), Math.max(ground ? 0 : f.z0 - 0.24, dn(p)), dn(q) + 0.05); }
      for (const w of rails) {
        const u = w === 'lo' ? a + 0.025 : b - 0.025, k = w === 'lo' ? 0 : 1, q0 = ground ? NH + 0.001 : -NH - 0.002, q1 = len + NH + 0.002, inTop = full - len > 0.02 || f.lands; newel(`${n}.newel.${k}a`, u, y(q0), f.z0, ground ? 1.3 : 1.2); if (inTop) newel(`${n}.newel.${k}b`, u, y(q1), f.z1, 1.2, { wall: true });
        const e = inTop ? q1 - NH + 0.002 : len - 0.03, a0 = q0 + NH - 0.002, p0 = [u, y(a0), zn(Math.max(0, a0)) + RAIL - (ground ? 0 : rise * 0.35)], p1 = [u, y(e), f.z1 + RAIL]; handrail(`${n}.rail.${k}`, p0, p1);
        const zr = (q) => p0[2] + ((p1[2] - p0[2]) * (q - a0)) / (e - a0), cnt = Math.floor((len - 0.16) / (T / 2)); for (let i = 0; i < cnt; i++) { const q = 0.12 + (i + 0.5) * (T / 2); if (q > len - 0.04) break; baluster(`${n}.bal.${k}.${i}`, u, y(q), Math.min(f.z1, zn(q) + 0.045) - 0.004, zr(q) - 0.022); }
      }
      for (const w of walls) { const u = w === 'lo' ? a + 0.07 : b - 0.07, uw = w === 'lo' ? a : b, k = w === 'lo' ? 0 : 1; handrail(`${n}.wallrail.${k}`, [u, y(0.05), zn(0.05) + RAIL], [u, y(len), zn(len) + RAIL], true); for (const q of [0.25, len / 2, len - 0.2]) rod(`${n}.bracket.${k}.${q.toFixed(1)}`, mm, [uw, y(q), zn(q) + RAIL - 0.07], [u, y(q), zn(q) + RAIL - 0.02], 0.008, mk, 6); }
    };
    // a landing between floors, or a stairwell's floor
    const pad = (n, r, z, o = {}) => { box(n, wd, r[0], r[2], r[1], r[3], z - 0.03, z, kW, { wall: o.wall, r: 0.004 }); box(n + '.bed', pm, r[0] + 0.0004, r[2] - 0.0004, r[1] + 0.0004, r[3] - 0.0004, z - 0.24, z - 0.0295, kP, { wall: o.wall }); };

    // ---- the hole it comes up through ------------------------------------------------------------------------
    // open stairs: the floor's cut edge faced in wood, a rail round it but where one steps off
    const hole = (gaps) => {
      const e = 0.02; for (const [n, r] of [['w', [0, 0, e, D]], ['e', [W - e, 0, W, D]], ['s', [e, 0, W - e, e]], ['n', [e, D - e, W - e, D]]]) box('edge.' + n, pm, r[0], r[2], r[1], r[3], -SLAB, 0, kP, { wall: true });
      const o = 0.055, ends = { s: [[-o, -o], [W + o, -o]], n: [[-o, D + o], [W + o, D + o]], w: [[-o, -o], [-o, D + o]], e: [[W + o, -o], [W + o, D + o]] }, want = (k) => !against.includes(k), side9 = { w: 'left', e: 'right', n: 'back', s: 'front' };
      const posts = new Set(), put = (k, p, q) => { const t = [p, q].map((v) => { const id = v.map((w) => w.toFixed(2)).join(); if (posts.has(id)) return 0; posts.add(id); return 1; }); const len = Math.hypot(q[0] - p[0], q[1] - p[1]), shift = (v, w, on) => (on ? v : [v[0] + ((w[0] - v[0]) * 0.03) / len, v[1] + ((w[1] - v[1]) * 0.03) / len]); level('guard.' + k, shift(p, q, t[0]), shift(q, p, t[1]), 0, GUARD, t, true); };
      for (const k of ['w', 'e', 'n', 's']) { if (!want(side9[k])) continue; const [p, q] = ends[k], gap = gaps[k]; if (!gap) { put(k, p, q); continue; } let at = 0; const len = q[0] - p[0]; for (const [g0, g1] of [...gap, [len, len]]) { if (g0 + o - at > 0.3) put(k + at.toFixed(0), [p[0] + at, p[1]], [p[0] + Math.min(len, g0 + (g0 < len ? o : 0)), p[1]]); at = g1 + o; } }
    };

    // ---- walls round it, a door in the front one -------------------------------------------------------------
    const zTop = up ? FH : FH - SLAB, zLow = 0;
    // (into: the door in a side wall instead, [from, to] back from the front)
    const along = (n, mat, a, b, u, v, z0, z1, k, o) => (s.side === 'right' ? box(n, mat, W - v, W - u, a, b, z0, z1, k, o) : box(n, mat, u, v, a, b, z0, z1, k, o)); // (a box in that wall's own terms: a, b along it, u, v in from its outside)
    const shell = (n, doors, dh, mat = 'plastic', k = kWall, into = null) => {
      const own = into ? (s.side === 'right' ? 'e' : 'w') : '';
      if (into) { along(`${n}.${own}0`, mat, 0, into[0], 0, SW, zLow, zTop, k, { wall: true }); along(`${n}.${own}head`, mat, into[0], into[1], 0, SW, dh, zTop, k, { wall: true }); along(`${n}.${own}1`, mat, into[1], D, 0, SW, zLow, zTop, k, { wall: true }); }
      for (const [q, a, b] of [['w', 0, SW], ['e', W - SW, W]]) if (q !== own) box(`${n}.${q}`, mat, a, b, 0, D, zLow, zTop, k, { wall: true }); box(n + '.n', mat, SW, W - SW, D - SW, D, zLow, zTop, k, { wall: true });
      let at = SW; doors.forEach(([d0, d1], i) => { box(`${n}.s${i}`, mat, at, d0, 0, SW, zLow, zTop, k, { wall: true }); box(`${n}.head.${i}`, mat, d0, d1, 0, SW, dh, zTop, k, { wall: true }); at = d1; }); box(n + '.s9', mat, at, W - SW, 0, SW, zLow, zTop, k, { wall: true });
      if (hi) { const kb = L.paint == null ? kP : lin(0xf4f1e8), bb = pm; for (const [q, r] of [['w', [-0.014, -0.014, 0.0005, D + 0.014]], ['e', [W - 0.0005, -0.014, W + 0.014, D + 0.014]], ['n', [0.0005, D - 0.0005, W - 0.0005, D + 0.014]]]) if (!against.includes({ w: 'left', e: 'right', n: 'back' }[q])) { if (q !== own) box('base.' + q, bb, r[0], r[2], r[1], r[3], 0, 0.14, kb, { wall: true, nc: true }); else for (const [i, a, b] of [[0, -0.014, into[0] - 0.0895], [1, into[1] + 0.0895, D + 0.014]]) along('base.' + q + i, bb, a, b, -0.014, 0.0005, 0, 0.14, kb, { wall: true, nc: true }); } let u = 0.0005; doors.forEach(([d0, d1], i) => { if (d0 - 0.09 - u > 0.05) box('base.s' + i, bb, u, d0 - 0.0895, -0.014, 0.0005, 0, 0.14, kb, { wall: true, nc: true }); u = d1 + 0.0895; }); if (W - u > 0.05) box('base.s9', bb, u, W - 0.0005, -0.014, 0.0005, 0, 0.14, kb, { wall: true, nc: true }); }
    };
    // a cased opening in the front wall, on both its faces
    const casing = (n, d0, d1, dh, mat, k, faces = [0, 1], box9 = box) => { const box = box9; for (const f of faces) { const [p, q] = f ? [SW - 0.0005, SW + 0.018] : [-0.018, 0.0005]; for (const [i, a, b] of [[0, d0 - 0.09, d0], [1, d1, d1 + 0.09]]) box(`${n}.side.${f}${i}`, mat, a, b, p, q, 0, dh, k, { wall: true, r: 0.004, nc: true }); box(`${n}.top.${f}`, mat, d0 - 0.105, d1 + 0.105, p - (f ? 0 : 0.008), q + (f ? 0.008 : 0), dh - 0.0005, dh + 0.11, k, { wall: true, r: 0.004, nc: true }); } for (const [i, a, b] of [[0, d0 - 0.0005, d0 + 0.015], [1, d1 - 0.015, d1 + 0.0005]]) box(`${n}.jamb.${i}`, mat, a, b, 0, SW, 0, dh, k, { wall: true }); box(n + '.jamb.2', mat, d0 + 0.0145, d1 - 0.0145, 0, SW, dh - 0.015, dh + 0.0005, k, { wall: true }); };

    // ==== each kind ===========================================================================================
    if (s.kind === 'grand') {
      const [mid, lf, rt] = C.flights, p = C.pads[0], z = p.z;
      if (up) {
        flight('flight', Object.assign({ lands: true }, mid), { rails: ['lo', 'hi'], runner: true }); flight('left', lf, { rails: ['lo', 'hi'], runner: true }); flight('right', rt, { rails: ['lo', 'hi'], runner: true }); pad('landing', p.r, z);
        const r = p.r, i = 0.05; level('landing.back', [r[0] + i, r[3] - i], [r[2] - i, r[3] - i], z, 1.0); level('landing.left', [r[0] + i, r[1] + 0.12], [r[0] + i, r[3] - i - 0.03], z, 1.0, [0, 0]); level('landing.right', [r[2] - i, r[1] + 0.12], [r[2] - i, r[3] - i - 0.03], z, 1.0, [0, 0]);
        // (what it stands on: paneled piers under the landing's corners, and a paneled closet between the two at the back)
        const zb = z - 0.2395; for (const [k, u, v] of [['a', 0.09, r[1] + 0.12], ['b', W - 0.09, r[1] + 0.12], ['c', 0.09, D - 0.09], ['d', W - 0.09, D - 0.09]]) { box('pier.' + k, pm, u - 0.08, u + 0.08, v - 0.08, v + 0.08, hi ? 0.1395 : 0, hi ? zb - 0.0795 : zb, kP, { r: 0.005 }); if (hi) for (const [q, h] of [[0, 0.14], [zb - 0.08, zb]]) box(`pier.${k}.band.${q ? 1 : 0}`, pm, u - 0.09, u + 0.09, v - 0.09, v + 0.09, q ? q : 0, h - (q ? 0.001 : 0), dim(kP, 1.04), { r: 0.004, nc: true }); }
        const bk = D - 0.12; box('closet', pm, 0.17, W - 0.17, bk, bk + 0.05, 0, zb, kP); if (hi) { const n = 6, w = (W - 0.4) / n; for (let q = 0; q < n; q++) for (const f of [-1, 1]) { const v = f < 0 ? bk : bk + 0.05; box(`closet.panel.${q}${f < 0 ? 'f' : 'b'}`, pm, 0.2 + q * w + 0.05, 0.2 + (q + 1) * w - 0.05, v - (f < 0 ? 0.014 : 0.0005), v + (f < 0 ? 0.0005 : 0.014), 0.2, zb - 0.12, dim(kP, 1.06), { r: 0.004, nc: true }); } }
      }
      // (where it goes on up, the wide flight's foot is in the front too: open all along it, a post either side of that foot)
      if (from) { hole({ s: up ? [[0, W]] : [[lf.r[0], lf.r[2]], [rt.r[0], rt.r[2]]] }); if (up && !against.includes('front')) for (const [k, u] of [['l', lf.r[2] + 0.055], ['r', rt.r[0] - 0.055]]) newel('guard.foot.' + k, u, -0.055, 0, GUARD + 0.13, { wall: true }); }
    } else if (s.kind === 'straight') {
      if (up) flight('flight', C.flights[0], { rails: ['lo', 'hi'], runner: true });
      if (from) hole(up ? { n: [[0, W]], s: [[0, W]] } : { n: [[0, W]] });
    } else if (s.kind === 'stairwell') {
      const dh = 2.1, d = [W / 2 - 0.48, W / 2 + 0.48], [a, b, a2, b2] = C.flights, [low, high, mid, high2] = C.pads; if (s.side) { const v = [0.25, 1.15]; shell('wall', [], dh, 'plastic', kWall, v); casing('casing', v[0], v[1], dh, pm, L.paint == null ? kP : lin(0xf4f1e8), [0, 1], along); } else { shell('wall', [d], dh); casing('casing', d[0], d[1], dh, pm, L.paint == null ? kP : lin(0xf4f1e8)); }
      // its door: a steel one, closed, a narrow light of wired glass, a lever each side, a closer
      const kD = lin(0x6f7a78), y0 = 0.045, y1 = 0.09, g0 = d[1] - 0.29, g1 = d[1] - 0.17, a0 = d[0] + 0.0175, a1 = d[1] - 0.0175, e = 0.0175; if (s.leaf !== false) { box('door.a', 'gloss', a0, g0, y0, y1, 0.008, dh - e, kD, { wall: true }); box('door.b', 'gloss', g1, a1, y0, y1, 0.008, dh - e, kD, { wall: true }); box('door.c', 'gloss', g0, g1, y0, y1, 0.008, 1.0, kD, { wall: true }); box('door.d', 'gloss', g0, g1, y0, y1, 1.75, dh - e, kD, { wall: true }); box('door.light', 'glass', g0 - 0.0005, g1 + 0.0005, 0.063, 0.071, 0.9995, 1.7505, lin(0xcfe0dc), { wall: true }); }
      for (const f of hi && s.leaf !== false ? [0, 1] : []) { const v = f ? y1 : y0, t = f ? 1 : -1; cl(d[1] - 0.21, d[1] - 0.04, Math.min(v, v + t * 0.06), Math.max(v, v + t * 0.06), 0.98, 1.06); lathe(`lever.rose.${f}`, mm, [d[1] - 0.075, v - t * 0.0004, 1.02], [0, t, 0], [[0, 0.026], [0.01, 0.024]], 14, mk); rod(`lever.neck.${f}`, mm, [d[1] - 0.075, v + t * 0.008, 1.02], [d[1] - 0.075, v + t * 0.05, 1.02], 0.009, mk, 8); rod(`lever.${f}`, mm, [d[1] - 0.066, v + t * 0.05, 1.02], [d[1] - 0.2, v + t * 0.05, 1.02], 0.009, mk, 8); }
      if (hi && s.leaf !== false) { box('closer', 'aluminum', d[0] + 0.1, d[0] + 0.36, y1 - 0.0005, y1 + 0.05, 1.98, 2.05, steel, { wall: true, nc: true }); }
      if (from) pad('floor', low.r, 0, { wall: true });
      if (up) { flight('flight', Object.assign({ lands: true }, a), { rails: ['lo'], walls: ['hi'] }); flight('back', mid ? Object.assign({ lands: true }, b) : b, { rails: ['hi'], walls: ['lo'] }); pad('landing', high.r, high.z, { wall: true });
        // (two turns to a tall floor: the landing between them, over the door)
        if (mid) { pad('mid', mid.r, mid.z, { wall: true }); flight('flight2', Object.assign({ lands: true }, a2), { rails: ['lo'], walls: ['hi'] }); flight('back2', b2, { rails: ['hi'], walls: ['lo'] }); pad('landing2', high2.r, high2.z, { wall: true }); } }
      else level('guard', [a.r[0] + 0.02, low.r[3] - 0.05], [a.r[2] - 0.02, low.r[3] - 0.05], 0, GUARD, [1, 0], true);
      if (hi) { const u = W / 2; box('lamp.back', 'powder', u - 0.3, u + 0.3, D - SW - 0.05, D - SW + 0.0005, 2.6 > zTop - 0.2 ? zTop - 0.4 : 2.6, (2.6 > zTop - 0.2 ? zTop - 0.4 : 2.6) + 0.12, steel, { wall: true, nc: true }); const z = 2.6 > zTop - 0.2 ? zTop - 0.4 : 2.6; box('lamp', 'lamp', u - 0.28, u + 0.28, D - SW - 0.09, D - SW - 0.0495, z + 0.01, z + 0.11, lin(0xfff4dc), { wall: true, nc: true }); }
    } else {
      // ---- an elevator: its shaft, each hall door, the pit, the car, the weight and what they hang from ----
      const sv = s.kind === 'service', dw = sv ? 1.22 : 1.07, dh = 2.13, doors = C.cars.map((r) => { const u = (r[0] + r[2]) / 2; return [u - dw / 2, u + dw / 2]; }), kD = sv ? lin(0xb8bcc0) : L.metal[0] === 'iron' ? lin(0x6a5a48) : mk, md = sv ? 'stainless' : L.metal[0] === 'iron' ? 'gloss' : mm, gy = lin(0x8e9294);
      shell('wall', doors, dh); const PIT = 1.2, zF = 0;
      if (!from) { box('pit.floor', 'plastic', 0, W, 0, D, -PIT - 0.15, -PIT, gy, { wall: true }); for (const [n, r] of [['w', [0, 0, SW, D]], ['e', [W - SW, 0, W, D]], ['s', [SW, 0, W - SW, SW]], ['n', [SW, D - SW, W - SW, D]]]) box('pit.' + n, 'plastic', r[0], r[2], r[1], r[3], -PIT - 0.0005, 0, gy, { wall: true }); }
      else if (hi) for (let i = 0; i < 1; i++) { /* (the floor's edge is the shaft's own wall) */ }
      C.cars.forEach((r, i) => {
        const q = '.' + i, [d0, d1] = doors[i], um = (d0 + d1) / 2, bot = !from, zLo = bot ? -PIT : 0, vm = r[1] + 0.12 + (r[3] - r[1] - 0.42) / 2 + 0.02;
        casing('hall.frame' + q, d0, d1, dh, sv ? 'stainless' : mm, sv ? kD : mk, [0]); box('hall.sill' + q, 'aluminum', d0 + 0.0155, d1 - 0.0155, 0.0005, SW + 0.02, -0.02, 0.004, steel, { wall: true, nc: true });
        // the hall's doors: two that part in the middle (a service car's as well), slid back where the car is
        for (const [k, t] of [[0, -1], [1, 1]]) { const a = bot ? (t < 0 ? d0 - dw / 2 + 0.03 : d1 - 0.03) : t < 0 ? d0 - 0.02 : um - 0.0002, b = a + dw / 2 + (bot ? 0 : 0.0202); box(`hall.door${q}.${k}`, md, Math.max(a, r[0] + 0.004), Math.min(b, r[2] - 0.004), SW + 0.021, SW + 0.046, 0.01, dh + 0.03, kD, { wall: true }); if (hi && !bot && !sv) box(`hall.door.panel${q}.${k}`, md, a + (t < 0 ? 0.08 : 0.06), b - (t < 0 ? 0.06 : 0.08), SW + 0.014, SW + 0.0215, 0.25, dh - 0.16, dim(kD, 0.9), { wall: true, r: 0.003, nc: true }); }
        box('hall.track' + q, 'galvanized', r[0] + 0.02, r[2] - 0.02, SW - 0.0005, SW + 0.06, dh + 0.0295, dh + 0.13, steel, { wall: true, nc: true });
        // the call plate and the lamps over the door: which floor, by the one lit
        const cu = d1 + 0.2 < (doors[i + 1] ? doors[i + 1][0] - 0.12 : W - 0.06) ? d1 + 0.2 : d0 - 0.2; box('call' + q, sv ? 'stainless' : mm, cu - 0.045, cu + 0.045, -0.008, 0.0005, 0.94, 1.2, sv ? kD : mk, { wall: true, nc: true }); if (hi) { for (const [k, z, on] of [[0, 1.12, up], [1, 1.02, from]]) if (on) lathe(`call.button${q}.${k}`, k ? 'chrome' : 'lamp', [cu, -0.0076, z], [0, -1, 0], [[0, 0.018], [0.006, 0.016]], 16, lin(k ? 0xd8dadc : 0xffe2a0)); box('lamps' + q, sv ? 'stainless' : mm, um - 0.2, um + 0.2, -0.014, 0.0005, dh + 0.16, dh + 0.25, sv ? kD : mk, { wall: true, r: 0.003, nc: true }); for (let k = 0; k < 5; k++) lathe(`lamps.dot${q}.${k}`, k === (bot ? 0 : from && up ? 2 : 4) ? 'lamp' : 'plastic', [um - 0.14 + k * 0.07, -0.0136, dh + 0.205], [0, -1, 0], [[0, 0.018], [0.005, 0.014]], 12, k === (bot ? 0 : from && up ? 2 : 4) ? lin(0xffd890) : lin(0x4a4640)); }
        // guide rails up both sides on brackets, the weight's behind; the cables
        for (const [k, u, t] of [[0, r[0], 1], [1, r[2], -1]]) { box(`guide${q}.${k}`, 'galvanized', t > 0 ? u : u - 0.02, t > 0 ? u + 0.02 : u, vm - 0.05, vm + 0.05, zLo, zTop, steel, { wall: true }); box(`guide.blade${q}.${k}`, 'galvanized', t > 0 ? u + 0.0195 : u - 0.08, t > 0 ? u + 0.08 : u - 0.0195, vm - 0.007, vm + 0.007, zLo + 0.002, zTop - 0.002, dim(steel, 1.1), { wall: true }); }
        const wv = r[3] - 0.13, wa = um - 0.55, wb = um + 0.55; for (const [k, u] of [[0, wa - 0.06], [1, wb + 0.02]]) box(`weight.guide${q}.${k}`, 'galvanized', u, u + 0.04, wv - 0.02, r[3], zLo, zTop, steel, { wall: true });
        const car = { z: 2.52 }, head = zTop - 0.42, wt = 2.0, wz = Math.max(0.3, head - 0.7 - wt), za = bot ? car.z + 0.14 : 0, zb = up ? FH : head; if (hi) for (let k = 0; k < 4; k++) { rod(`cable${q}.${k}`, 'iron', [um - 0.09 + k * 0.06, vm, za], [um - 0.09 + k * 0.06, vm, zb], 0.007, lin(0x4a4c4e), 5); if (!up) rod(`weight.cable${q}.${k}`, 'iron', [um - 0.09 + k * 0.06, wv, wz + wt - 0.001], [um - 0.09 + k * 0.06, wv, head], 0.007, lin(0x4a4c4e), 5); } if (hi) cl(um - 0.12, um + 0.12, vm - 0.02, vm + 0.02, za, zb);
        if (!up) {
          // (the weight, at the top while the car is at the bottom; the beam and the wheels they hang from)
          box('weight' + q, 'iron', wa + 0.0195, wb - 0.0195, wv - 0.06, wv + 0.06, wz, wz + wt, lin(0x55595c), { wall: true }); if (hi) for (let k = 1; k < 9; k++) box(`weight.plate${q}.${k}`, 'iron', wa + 0.05, wb - 0.05, wv - 0.066, wv - 0.0595, wz + k * 0.21 - 0.006, wz + k * 0.21, lin(0x33363a), { wall: true, nc: true }); if (hi) for (const g of [-0.45, 0.45]) box(`weight.shoe${q}.${g > 0 ? 1 : 0}`, 'iron', um + g - (g < 0 ? 0.136 : -0.07), um + g + (g < 0 ? -0.07 : 0.136), wv - 0.03, wv + 0.03, wz + wt - 0.2, wz + wt - 0.1, dark, { wall: true, nc: true });
          for (const u of [um - 0.2, um + 0.14]) box(`beam${q}.${u > um ? 1 : 0}`, 'iron', u, u + 0.06, r[1], r[3] + 0.0005, head + 0.12, head + 0.24, lin(0x7a2f28), { wall: true }); for (const [k, v] of [[0, vm + 0.1215], [1, wv - 0.1215]]) { lathe(`wheel${q}.${k}`, 'iron', [um - 0.13, v, head + 0.0], X, [[0, 0.1], [0.012, 0.115], [0.248, 0.115], [0.26, 0.1]], N(24, 8), lin(0x3c4044)); for (const g of [-1, 1]) rod(`wheel.axle${q}.${k}${g > 0 ? 1 : 0}`, 'iron', [um + g * 0.128, v, head], [um + g * 0.17, v, head], 0.02, steel, 8); for (const u of [um - 0.18, um + 0.15]) box(`wheel.hanger${q}.${k}${u > um ? 1 : 0}`, 'iron', u, u + 0.03, v - 0.03, v + 0.03, head - 0.035, head + 0.1205, dark, { wall: true, nc: true }); cl(um - 0.2, um + 0.2, v - 0.13, v + 0.13, head - 0.13, head + 0.14); }
        }
        if (bot) {
          for (const u of [um - 0.4, um + 0.4]) { lathe(`buffer${q}.${u > um ? 1 : 0}`, 'iron', [u, vm, -PIT - 0.0005], Z, [[0, 0.1], [0.05, 0.1], [0.06, 0.06], [0.6, 0.06], [0.62, 0.09], [0.66, 0.09]], N(16, 8), lin(0xc8a020)); cl(u - 0.1, u + 0.1, vm - 0.1, vm + 0.1, -PIT, -PIT + 0.67); }
          // the car: platform and frame, three sides and the returns beside its door, a rail, its panel of buttons, a lit ceiling
          const a = r[0] + 0.14, b = r[2] - 0.14, y0 = SW + 0.075, y1 = r[3] - 0.3, cz = 2.4, cm = sv ? 'stainless' : wd, kc = sv ? lin(0xb4b8bc) : kW, ci = 0.04, wall = (n, r9, z0, z1, mat, k, o) => box(`car.${n}${q}`, mat, r9[0], r9[2], r9[1], r9[3], z0, z1, k, Object.assign({ wall: true }, o));
          wall('platform', [a, y0 - 0.02, b, y1], -0.16, -0.0195, 'iron', dark); wall('floor', [a + 0.0005, y0 - 0.0195, b - 0.0005, y1 - 0.0005], -0.02, 0, sv ? 'treadplate' : 'marble', sv ? lin(0x9aa0a4) : lin(0xe6e0d2)); if (!sv && hi) wall('carpet', [a + ci + 0.14, y0 + 0.16, b - ci - 0.14, y1 - ci - 0.14], -0.0005, 0.009, 'fabric', lin(L.runner[0]), { nc: true });
          wall('side.l', [a, y0, a + ci, y1], -0.0005, cz, cm, kc); wall('side.r', [b - ci, y0, b, y1], -0.0005, cz, cm, kc); wall('back', [a + ci, y1 - ci, b - ci, y1], -0.0005, cz, cm, kc); for (const [n, u, v] of [['l', a + ci, d0 - 0.01], ['r', d1 + 0.01, b - ci]]) wall('return.' + n, [u - 0.0005, y0, v, y0 + 0.05], -0.0005, cz, sv ? 'stainless' : mm, sv ? kc : mk); wall('return.top', [d0 - 0.0105, y0, d1 + 0.0105, y0 + 0.05], dh, cz, sv ? 'stainless' : mm, sv ? kc : mk);
          wall('roof', [a, y0, b, y1], cz - 0.0005, cz + 0.05, 'iron', gy); for (const [n, v] of [['0', y0 + 0.022], ['1', y0 + 0.022]]) { const l = n === '0', p = l ? d0 - dw / 2 + 0.04 : d1 - 0.04; if (p > a - 0.1) wall('door.' + n, [Math.max(l ? r[0] + 0.03 : 0, p), y0 - 0.026, Math.min(p + dw / 2, r[2] - 0.03), y0 - 0.0005 - 0.0], 0.01, dh + 0.02, md, kD, { nc: false }); void v; }
          // (hung in its sling: a stile each side, the beam over it, shoes on the guide rails)
          for (const [n, u, v] of [['l', a - 0.045, a + 0.0005], ['r', b - 0.0005, b + 0.045]]) { wall('stile.' + n, [u, vm - 0.06, v, vm + 0.06], -0.16, cz + 0.0995, 'iron', dark, { nc: true }); if (hi) for (const z of [0.0, cz - 0.02]) wall(`shoe.${n}${z ? 1 : 0}`, [n === 'l' ? u - 0.03 : v - 0.0005, vm - 0.035, n === 'l' ? u + 0.0005 : v + 0.03, vm + 0.035], z, z + 0.12, 'iron', lin(0x55595c), { nc: true }); } wall('beam', [a - 0.045, vm - 0.05, b + 0.045, vm + 0.05], cz + 0.099, car.z + 0.1405, 'iron', dark); wall('beam.foot', [um - 0.3, vm - 0.1, um + 0.3, vm + 0.1], cz + 0.0495, cz + 0.0995, 'iron', dark, { nc: true });
          if (hi) {
            // (paneled in wood, a brass rail; a service car's plain steel with bumpers)
            const zr = 0.9, rail = (n, p, o9) => { rod(`car.rail.${n}${q}`, sv ? 'chrome' : mm, p[0], p[1], 0.018, sv ? steel : mk, 12); for (const t of [0.12, 0.88]) { const e = p[0].map((w, j) => w + (p[1][j] - w) * t); rod(`car.rail.post.${n}${t > 0.5 ? 1 : 0}${q}`, sv ? 'chrome' : mm, e, [e[0] + o9[0], e[1] + o9[1], e[2]], 0.009, sv ? steel : mk, 8); } cl(Math.min(p[0][0], p[1][0]) - 0.02, Math.max(p[0][0], p[1][0]) + 0.02, Math.min(p[0][1], p[1][1]) - 0.02, Math.max(p[0][1], p[1][1]) + 0.02, zr - 0.02, zr + 0.02); }, f = 0.062;
            rail('l', [[a + ci + f, y0 + 0.2, zr], [a + ci + f, y1 - ci - 0.1, zr]], [-f - 0.012, 0]); rail('r', [[b - ci - f, y0 + 0.2, zr], [b - ci - f, y1 - ci - 0.1, zr]], [f + 0.012, 0]); rail('b', [[a + ci + 0.15, y1 - ci - f, zr], [b - ci - 0.15, y1 - ci - f, zr]], [0, f + 0.012]);
            const pane = (n, lo, len, z0, z1, k, put) => { const cnt = Math.max(1, Math.round(len / 0.55)), w = len / cnt; for (let j = 0; j < cnt; j++) put(`${n}.${j}`, lo + j * w + 0.035, lo + (j + 1) * w - 0.035, z0, z1, k); };
            if (sv) for (const z of [0.25, 0.95]) { wall(`bumper.l${z > 0.5 ? 1 : 0}`, [a + ci - 0.0005, y0 + 0.06, a + ci + 0.025, y1 - ci - 0.03], z - 0.13, z - 0.03, 'rubber', dark, { nc: true }); wall(`bumper.r${z > 0.5 ? 1 : 0}`, [b - ci - 0.025, y0 + 0.06, b - ci + 0.0005, y1 - ci - 0.03], z - 0.13, z - 0.03, 'rubber', dark, { nc: true }); wall(`bumper.b${z > 0.5 ? 1 : 0}`, [a + ci + 0.03, y1 - ci - 0.025, b - ci - 0.03, y1 - ci + 0.0005], z - 0.13, z - 0.03, 'rubber', dark, { nc: true }); }
            else for (const [z0, z1, k] of [[0.14, 0.78, dim(kc, 1.12)], [1.0, cz - 0.2, dim(kc, 1.2)]]) { const t = z0 < 0.5 ? 0 : 1; pane('panel.l' + t, y0 + 0.08, y1 - ci - y0 - 0.1, z0, z1, k, (n, p, w, z, e, kk) => wall(n, [a + ci - 0.0005, p, a + ci + 0.014, w], z, e, wd, kk, { r: 0.004, nc: true })); pane('panel.r' + t, y0 + 0.08, y1 - ci - y0 - 0.1, z0, z1, k, (n, p, w, z, e, kk) => wall(n, [b - ci - 0.014, p, b - ci + 0.0005, w], z, e, wd, kk, { r: 0.004, nc: true })); pane('panel.b' + t, a + ci + 0.04, b - a - 2 * ci - 0.08, z0, z1, k, (n, p, w, z, e, kk) => wall(n, [p, y1 - ci - 0.014, w, y1 - ci + 0.0005], z, e, wd, kk, { r: 0.004, nc: true })); }
            const pu = (d1 + b - ci) / 2 + 0.005, pv = y0 + 0.05; wall('buttons', [pu - 0.08, pv - 0.0005, pu + 0.08, pv + 0.008], 0.85, 1.55, sv ? 'chrome' : 'brass', sv ? lin(0xd8dadc) : lin(0xd8b468), { nc: true, r: 0.002 }); for (let k = 0; k < 8; k++) lathe(`car.button.${k}${q}`, k === 1 ? 'lamp' : 'china', [pu + (k % 2 ? 0.032 : -0.032), pv + 0.0076, 0.96 + Math.floor(k / 2) * 0.085], Y, [[0, 0.015], [0.005, 0.013]], 12, k === 1 ? lin(0xffe2a0) : lin(0xf2efe6)); wall('buttons.lamp', [pu - 0.05, pv + 0.0076, pu + 0.05, pv + 0.012], 1.42, 1.5, 'screen', lin(0x3a2410), { nc: true });
            wall('ceiling', [a + ci + 0.05, y0 + 0.1, b - ci - 0.05, y1 - ci - 0.05], cz - 0.05, cz - 0.0, sv ? 'stainless' : wd, sv ? kc : dim(kc, 1.1), { nc: true }); for (const u of [0.25, 0.75]) for (const v of [0.3, 0.72]) lathe(`car.light.${u > 0.5 ? 1 : 0}${v > 0.5 ? 1 : 0}${q}`, 'lamp', [a + (b - a) * u, y0 + (y1 - y0) * v, cz - 0.0496], [0, 0, -1], [[0, 0.07], [0.008, 0.062]], 20, lin(0xfff2d4));
          }
        }
      });
    }
    const meta = { mount: 'floor', wall: true, collide, clearance: { front: el ? 1.4 : 1.2, back: 0, side: 0 }, shaft: { W, D, kind: s.kind, span: s.span } }; if (from) meta.opening = { rect: [-W / 2, -D / 2, W / 2, D / 2], z: 0, depth: SLAB }; if (!from && el) meta.sunk = 1.35; return meta;
  }

  // the piece for a floor of one: its spec (js/inside-3d.js)
  // (leaf false: a stairwell's doorway without its door, which js/inside-live.js hangs to open)
  F.shaftSpec = ({ kind, h, cars = 1, span, look, against = '', seed = 1, wall = null, species, leaf = true, turns = 1, side = null, slim = false, long = 0, split = false }) => { const el = kind === 'lift' || kind === 'service', [w, d0] = S.shaftSize(kind, h, el ? cars : 1, turns, side, slim), d = long || d0, l = { baronial: ['wood', 'walnut'], federal: ['painted', 'oak'], lodge: ['wood', 'oak'], crest: ['wood', 'walnut'], mahogany: ['wood', 'cherry'], navy: ['painted', 'oak'], shingle: ['painted', 'pine'], teak: ['wood', 'oak'] }[look] || ['wood', 'oak'], s = F.roll('shaft', seed, { kind: [kind], span: [span], look: [look], cars: [el ? cars : 1], species: [species || l[1]], finish: [l[0]], against: ['none'] }); return Object.assign(s, { kind, span, look, cars: el ? cars : 1, against: against || 'none', species: species || l[1], h, w, d }, long ? { long } : {}, split ? { split: 1 } : {}, turns > 1 && kind === 'stairwell' ? { turns } : {}, slim && kind === 'stairwell' ? { slim } : {}, side && kind === 'stairwell' ? { side, leaf: false } : leaf ? {} : { leaf: false }, wall != null ? { colors: Object.assign({}, s.colors, { wall }) } : {}); };
  const el = (s) => s.kind === 'lift' || s.kind === 'service', size = (s) => { const v = S.shaftSize(s.kind, s.h || 3.6, el(s) ? s.cars : 1, s.turns, s.side, s.slim); return s.long ? [v[0], s.long] : v; }, UPB = { grand: 90000, straight: 40000, stairwell: 40000, lift: 10500, service: 10500 };
  F.family({
    id: 'shaft', name: 'Stairs and elevators, floor to floor', kind: 'fixture',
    // (what tests/furniture-check.mjs builds of it: one of each kind at each floor, by turns in every look and floor height)
    sweep: () => KINDS.flatMap((kind, i) => ['bottom', 'middle', 'top'].map((span, j) => F.shaftSpec({ kind, span, h: [3.6, 3, 4.2][(i + j) % 3], look: Object.keys(LOOK)[(i * 3 + j) % 8], cars: kind === 'lift' ? 1 + j : 1, against: ['', 'left', 'right', 'back', 'left+back'][(i * 3 + j) % 5], seed: 1 + i * 3 + j }))).concat([5.4, 9].flatMap((h, i) => ['bottom', 'middle', 'top'].map((span, j) => F.shaftSpec({ kind: 'stairwell', span, h, turns: 2, look: 'navy', seed: 31 + i * 3 + j }))), ...['left', 'right'].map((side, i) => ['bottom', 'middle', 'top'].map((span, j) => F.shaftSpec({ kind: 'stairwell', span, h: i ? 4.4 : 5, side, slim: !!i, look: 'navy', seed: 41 + i * 3 + j })))),
    budget: (s) => { const n = el(s) ? s.cars : s.split || s.turns > 1 ? 2 : 1; return { l0: UPB[s.kind] * n, l1: (UPB[s.kind] / 4) * n }; },
    slots: { kind: KINDS, span: ['bottom', 'middle', 'top'], look: Object.keys(LOOK), cars: [1, 2, 3], against: ['none', 'left', 'right', 'back', 'left+back', 'right+back'], finish: ['wood', 'painted'], species: Object.keys(SPECIES) },
    dims: { h: (s) => (s.turns > 1 ? [4.8, 9.1] : [3.0, s.long || el(s) ? 6 : 5.0]), w: (s) => { const v = size(s)[0]; return [v, v]; }, d: (s) => { const v = size(s)[1]; return [v, v]; } },
    rules: (s) => (s.cars > 1 && s.kind && !el(s) ? ['only elevators come in pairs'] : []), styles: { club: { look: Object.keys(LOOK) } }, palette,
    details: (s) => (el(s) ? (s.span === 'bottom' ? ['wall', 'hall.door', 'car.floor', 'guide', 'pit', 'call'] : ['wall', 'hall.door', 'guide', 'call']) : s.span === 'top' ? ['guard'] : ['flight.tread', 'flight.rail']), build,
  });
})();
