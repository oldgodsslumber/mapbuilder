// The way up over a shop (APARTMENTS_PLAN.md step 3): the street door between the shops (resolved.stair,
// js/buildings.js B.stairOf), the lobby and the straight stair behind it, the landings, and the floors over
// the shops, bare for now. One walk-in "room" of its own (js/interiors-live.js, unit 'up'), standing in the
// building beside its shops' rooms: its floors at every level, its walls cut at the building's own windows.
//
//   Up.at(b, wins, fh)      where it stands: {room, frame, cuts, carve, wins, frontY, floors: [{wins, cuts}]}, or null
//   Up.plan(b, at)          what js/interiors.js I.threeSteps draws: {room, doors, rooms, pieces, shell, mats, ...}
//   Up.solids(plan, open)   what the walker bumps into and stands on (room frame, 9 numbers a triangle)
//   Up.floorAt(at, z)       the floor (0 the street's) someone at map height z is on
//
// The frame: x along the front from the inside of the building's left wall, y in from the front wall's
// inside, z up from the street door's sill. The stair, landings and halls are MB.flats.core's.
(function () {
  const MB = window.MB;
  const Up = (MB.upstairs = {});
  const E = 0.25, T = 0.12, SLAB = 0.3, GUARD = 1.07, RAIL = 0.86;
  const r3 = (v) => +v.toFixed(3);

  Up.at = function (b, wins, fh) {
    const r = b && b.resolved, st = r && r.stair, fp = r && r.footprint, door = st && wins.find((w) => w.stair === 1);
    if (!door || !fp || fp.length !== 4) return null;
    const n = [-door.nx, -door.ny], u = [n[1], -n[0]], along = (p) => p[0] * u[0] + p[1] * u[1], inn = (p) => p[0] * n[0] + p[1] * n[1];
    const as = fp.map(along), ds = fp.map(inn), a0 = Math.min(...as), d0 = Math.min(...ds), W = r3(Math.max(...as) - a0 - 2 * E), D = r3(Math.max(...ds) - d0 - 2 * E);
    const z0 = door.z - door.h / 2, ox = a0 + E, oy = d0 + E, o = [u[0] * ox + n[0] * oy, u[1] * ox + n[1] * oy];
    const x0 = Math.max(0, Math.min(W - MB.flats.BAND, r3(st.x - E))), core = MB.flats.core({ W, D, fh, floors: r.floors, x0, hall: st.h });
    if (!core) return null;
    const cutOf = (w) => ({ cx: w.x, cy: w.y, ux: -w.ny, uy: w.nx, hu: w.w / 2, hd: 0.4, z0: w.z - w.h / 2, z1: w.z + w.h / 2 });
    const floors = Array.from({ length: r.floors }, () => ({ wins: [], cuts: [], holes: [] }));
    for (const w of wins) {
      const fl = Math.floor((w.z - z0) / fh), F = floors[fl];
      if (w.solid || w.stair || w.role != null || fl < 1 || !F) continue;
      const dn = w.nx * n[0] + w.ny * n[1], du = w.nx * u[0] + w.ny * u[1], wall = dn < -0.9 ? 'front' : dn > 0.9 ? 'back' : du < -0.9 ? 'left' : du > 0.9 ? 'right' : null;
      if (!wall) continue;
      const c = wall === 'front' || wall === 'back' ? along([w.x, w.y]) - ox : inn([w.x, w.y]) - oy, len = wall === 'front' || wall === 'back' ? W : D;
      const h = { wall, a: r3(c - w.w / 2), b: r3(c + w.w / 2), z0: r3(w.z - w.h / 2 - z0), z1: r3(w.z + w.h / 2 - z0), pn: w.pn || null, frame: w.frame };
      if (h.a < 0.05 || h.b > len - 0.05 || h.z1 > fl * fh + fh - SLAB - 0.03) continue;
      F.holes.push(h); F.wins.push(w); F.cuts.push(cutOf(w));
    }
    const over = wins.find((w) => w.stair === 2), dx = r3(along([door.x, door.y]) - ox);
    const room = { recipe: 'flats', up: true, seed: b.seed | 0, W, D, H: r3(fh - SLAB), fh, door: { x: dx, w: r3(door.w), leaves: 1, open: 'swing', top: r3(door.h) }, windows: [] };
    return {
      room, core, floors, door, over: over ? [r3(over.z - over.h / 2 - z0), r3(over.z + over.h / 2 - z0)] : null, trim: door.frame,
      frame: { o, u, n, z: z0 }, cuts: [door, over].filter(Boolean).map(cutOf), wins: [door, over].filter(Boolean),
      carve: { cx: door.x - door.nx * 0.05, cy: door.y - door.ny * 0.05, ux: -door.ny, uy: door.nx, hu: door.w / 2 - 0.03, hd: 0.6, z0: z0 - 0.6, z1: z0 + door.h },
      backY: r3(D + E), frontY: -E, pits: [],
    };
  };
  Up.floorAt = (at, z) => Math.max(0, Math.min(at.floors.length - 1, Math.floor((z - at.frame.z + 1.2) / at.room.fh)));

  // ---- the shape -----------------------------------------------------------------------------------
  // everything as four-cornered faces and boxes, by material; what stops a walker kept apart (`hard`)
  const PAINT = [0xe9e2d2, 0xdfe3dc, 0xe6dccb, 0xd9dfe2, 0xece7dc, 0xe2d7bf];
  Up.plan = function (b, at) {
    const { room, core, floors } = at, { W, D, H, fh } = room, S = core.stair, { x0, x1, yF, yT, yL } = S, parts = {}, hard = [], lights = [];
    const quad = (key, A, B, C, Q, uv) => {
      const p = parts[key] || (parts[key] = { pos: [], nrm: [], uv: [] }), t = (v) => [v[0], v[2], -v[1]], a = t(A), e1 = t(B).map((v, i) => v - a[i]), e2 = t(Q).map((v, i) => v - a[i]);
      let nr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const l = Math.hypot(...nr) || 1; nr = nr.map((v) => v / l);
      const L1 = Math.hypot(...e1), L2 = Math.hypot(...e2), U = uv || [[0, 0], [L1, 0], [L1, L2], [0, L2]];
      for (const [q, w] of [[A, U[0]], [B, U[1]], [C, U[2]], [A, U[0]], [C, U[2]], [Q, U[3]]]) { p.pos.push(...t(q)); p.nrm.push(...nr); p.uv.push(...w); }
    };
    const solid = (A, B, C, Q) => hard.push(...A, ...B, ...C, ...A, ...C, ...Q);
    const flat = (key, X0, Y0, X1, Y1, z, down) => { if (X1 - X0 < 1e-3 || Y1 - Y0 < 1e-3) return; const c = [[X0, Y0, z], [X1, Y0, z], [X1, Y1, z], [X0, Y1, z]], q = down ? [c[0], c[3], c[2], c[1]] : c; quad(key, ...q, q.map((v) => [v[0], v[1]])); };
    const stand = (X0, Y0, X1, Y1, z) => solid([X0, Y0, z], [X1, Y0, z], [X1, Y1, z], [X0, Y1, z]);
    const box = (key, X0, Y0, Z0, X1, Y1, Z1) => {
      const c = (x, y, z) => [x ? X1 : X0, y ? Y1 : Y0, z ? Z1 : Z0];
      quad(key, c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1)); quad(key, c(1, 1, 0), c(0, 1, 0), c(0, 1, 1), c(1, 1, 1));
      quad(key, c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1)); quad(key, c(0, 1, 0), c(0, 0, 0), c(0, 0, 1), c(0, 1, 1));
      quad(key, c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1)); quad(key, c(0, 1, 0), c(1, 1, 0), c(1, 0, 0), c(0, 0, 0));
    };
    // A wall along x (v false) at y = at, or along y (v true) at x = at, from a to b. face: 0 both sides
    // (T thick), else only the side facing +1 or -1 (an outside wall's inside, its reveals E deep the other way). holes: [{a, b,
    // z0, z1, door}]. base: a baseboard; trim round each hole.
    const wall = (v, pos, a, b1, z0, z1, o = {}) => {
      const P = (u, d, z) => (v ? [pos + d, u, z] : [u, pos + d, z]), holes = (o.holes || []).filter((h) => h.b > a + 0.01 && h.a < b1 - 0.01), faces = o.face ? [[0, o.face]] : [[-T / 2, -1], [T / 2, 1]];
      const us = [...new Set([a, b1, ...holes.flatMap((h) => [h.a, h.b])])].sort((p, q) => p - q).filter((u) => u >= a - 1e-6 && u <= b1 + 1e-6);
      for (let i = 0; i < us.length - 1; i++) {
        const u0 = us[i], u1 = us[i + 1], hs = holes.filter((h) => h.a < (u0 + u1) / 2 && h.b > (u0 + u1) / 2).sort((p, q) => p.z0 - q.z0);
        let z = z0; const spans = [];
        for (const h of hs) { if (h.z0 > z + 1e-3) spans.push([z, h.z0]); z = Math.max(z, h.z1); }
        if (z < z1 - 1e-3) spans.push([z, z1]);
        for (const [d, sg] of faces) {
          for (const [q0, q1] of spans) if (sg > 0 !== v) quad('plaster', P(u1, d, q0), P(u0, d, q0), P(u0, d, q1), P(u1, d, q1)); else quad('plaster', P(u0, d, q0), P(u1, d, q0), P(u1, d, q1), P(u0, d, q1));
          if (o.base !== false && !hs.some((h) => h.z0 < z0 + 0.05)) { const t0 = Math.min(d, d + sg * 0.016), t1 = Math.max(d, d + sg * 0.016); if (v) box('trim', pos + t0, u0, z0, pos + t1, u1, z0 + 0.15); else box('trim', u0, pos + t0, z0, u1, pos + t1, z0 + 0.15); }
        }
        // (a window stops a walker as the wall does; a door's gap does not)
        const way = hs.find((h) => h.door), ds = o.face ? [0] : [-T / 2, T / 2];
        for (const d of ds) { if (!way) solid(P(u0, d, z0), P(u1, d, z0), P(u1, d, z1), P(u0, d, z1)); else if (way.z1 < z1 - 0.01) solid(P(u0, d, way.z1), P(u1, d, way.z1), P(u1, d, z1), P(u0, d, z1)); }
      }
      for (const h of holes) {
        const d0 = o.face ? (o.face > 0 ? -E : 0) : -T / 2, d1 = o.face ? (o.face > 0 ? 0 : E) : T / 2, key = 'trim';
        quad(key, P(h.a, d0, h.z0), P(h.a, d1, h.z0), P(h.a, d1, h.z1), P(h.a, d0, h.z1)); quad(key, P(h.b, d1, h.z0), P(h.b, d0, h.z0), P(h.b, d0, h.z1), P(h.b, d1, h.z1));
        quad(key, P(h.a, d1, h.z1), P(h.b, d1, h.z1), P(h.b, d0, h.z1), P(h.a, d0, h.z1));
        if (h.z0 > z0 + 0.05) quad(key, P(h.a, d0, h.z0), P(h.b, d0, h.z0), P(h.b, d1, h.z0), P(h.a, d1, h.z0));
        else if (!o.face) for (const d of ds2) solid(P(h.a, d[0], z0), P(h.a, d[1], z0), P(h.a, d[1], h.z1), P(h.a, d[0], h.z1)), solid(P(h.b, d[0], z0), P(h.b, d[1], z0), P(h.b, d[1], h.z1), P(h.b, d[0], h.z1));
        const bx = (ua, ub, d, sg, za, zb, t) => { const t0 = Math.min(d, d + sg * t), t1 = Math.max(d, d + sg * t); if (v) box('trim', pos + t0, ua, za, pos + t1, ub, zb); else box('trim', ua, pos + t0, za, ub, pos + t1, zb); };
        const cw = h.narrow ? 0.06 : 0.09;
        for (const [d, sg] of faces) {
          bx(h.a - cw, h.a, d, sg, h.z0 > z0 + 0.05 ? h.z0 - 0.02 : z0, h.z1, 0.022); bx(h.b, h.b + cw, d, sg, h.z0 > z0 + 0.05 ? h.z0 - 0.02 : z0, h.z1, 0.022); bx(h.a - cw - 0.01, h.b + cw + 0.01, d, sg, h.z1, h.z1 + 0.11, 0.028);
          if (h.z0 > z0 + 0.05) { bx(h.a - 0.12, h.b + 0.12, d, sg, h.z0 - 0.05, h.z0 - 0.02, 0.06); bx(h.a - 0.09, h.b + 0.09, d, sg, h.z0 - 0.13, h.z0 - 0.05, 0.02); }
        }
        // the window's sashes and panes, mid way through the wall
        if (h.sash) {
          const m = (d0 + d1) / 2, bar = (ua, ub, za, zb, dd = 0, t = 0.018) => { if (v) box('sash', pos + m + dd - t, ua, za, pos + m + dd + t, ub, zb); else box('sash', ua, pos + m + dd - t, za, ub, pos + m + dd + t, zb); };
          const f = 0.05, zc = (h.z0 + h.z1) / 2, pn = h.pn || [1, 1, 0], nx = Math.max(1, pn[0]), ny = Math.max(1, pn[1]);
          quad('glass', P(h.a, m, h.z0), P(h.b, m, h.z0), P(h.b, m, h.z1), P(h.a, m, h.z1));
          bar(h.a, h.a + f, h.z0, h.z1); bar(h.b - f, h.b, h.z0, h.z1); bar(h.a + f, h.b - f, h.z0, h.z0 + 0.07); bar(h.a + f, h.b - f, h.z1 - f, h.z1);
          if (!h.fixed) bar(h.a + f, h.b - f, zc - 0.022, zc + 0.022, 0, 0.026);
          const iw = h.b - h.a - 2 * f;
          for (let i = 1; i < nx; i++) { const u = h.a + f + (iw * i) / nx; bar(u - 0.011, u + 0.011, h.z0 + 0.07, h.z1 - f, 0, 0.012); }
          if (!h.fixed) for (const [za, zb] of [[h.z0 + 0.07, zc - 0.022], [zc + 0.022, h.z1 - f]]) for (let i = 1; i < ny; i++) { const z = za + ((zb - za) * i) / ny; bar(h.a + f, h.b - f, z - 0.011, z + 0.011, 0, 0.012); }
        }
      }
    };
    const ds2 = [[-T / 2, T / 2]];
    const lamp = (x, y, z, power, range) => { disc('fixture', x, y, 0.17, z - 0.03, 0.17, z); disc('bowl', x, y, 0.15, z - 0.07, 0.155, z - 0.03); disc('bowl', x, y, 0.09, z - 0.115, 0.15, z - 0.07, true);
      lights.push({ at: [x, z - 0.22, -y], panel: true, spot: { dir: [0, -1, 0], angle: 1.6, spill: 0.35, pen: 0.6 }, color: 0xfff0dc, power, range, zone: 0 }); };
    // (a round dish: a ring from radius ra at za up to rb at zb, closed underneath)
    const disc = (key, x, y, ra, za, rb, zb, cap) => { const N = 16; for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI, b = ((i + 1) / N) * 2 * Math.PI, P = (r, t, z) => [x + r * Math.cos(t), y + r * Math.sin(t), z]; quad(key, P(ra, a, za), P(ra, b, za), P(rb, b, zb), P(rb, a, zb)); if (cap || key === 'fixture') quad(key, [x, y, za], P(ra, b, za), P(ra, (a + b) / 2, za), P(ra, a, za)); } };
    const lane = [x0 > 0.05 ? x0 + T / 2 : 0, x1 < W - 0.05 ? x1 - T / 2 : W], mid = (lane[0] + lane[1]) / 2, inL = x0 > 0.05, inR = x1 < W - 0.05, hallLeft = core.floors.some((c) => c.x0 < x0 - 0.05), top = core.floors.length;
    // a guard or a rail along y at x = X, from (ya, za) to (yb, zb), its foot at za - h: balusters and a rail
    const balustrade = (v, pos, ua, za, ub, zb, h) => {
      const P = (u, d, z) => (v ? [pos + d, u, z] : [u, pos + d, z]), n = Math.max(1, Math.round(Math.abs(ub - ua) / 0.13)), zAt = (u) => za + ((zb - za) * (u - ua)) / (ub - ua || 1);
      for (let i = 0; i <= n; i++) { const u = ua + ((ub - ua) * i) / n, z = zAt(u), e = i && i < n ? 0.014 : 0.045, up = i && i < n ? 0 : 0.08, A = P(u - e, -e, z), B = P(u + e, e, z + h + up); box(e > 0.02 ? 'rail' : 'trim', Math.min(A[0], B[0]), Math.min(A[1], B[1]), z, Math.max(A[0], B[0]), Math.max(A[1], B[1]), z + h + up); }
      for (const [d, s] of [[-0.03, 1], [0.03, -1]]) quad('rail', P(ua, d, za + h - 0.05), P(ub, d, zb + h - 0.05), P(ub, d, zb + h + 0.01), P(ua, d, za + h + 0.01)), void s;
      quad('rail', P(ua, -0.03, za + h + 0.01), P(ub, -0.03, zb + h + 0.01), P(ub, 0.03, zb + h + 0.01), P(ua, 0.03, za + h + 0.01)); quad('rail', P(ua, 0.03, za + h - 0.05), P(ub, 0.03, zb + h - 0.05), P(ub, -0.03, zb + h - 0.05), P(ua, -0.03, za + h - 0.05));
      solid(P(ua, 0, za), P(ub, 0, zb), P(ub, 0, zb + h), P(ua, 0, za + h));
    };

    // ---- the street door's lobby
    const dr = room.door, front = [{ a: r3(dr.x - dr.w / 2), b: r3(dr.x + dr.w / 2), z0: 0, z1: dr.top, door: true, narrow: true }];
    if (at.over) front.push({ a: front[0].a, b: front[0].b, z0: at.over[0], z1: at.over[1], sash: true, fixed: true, pn: [3, 1, 0], narrow: true });
    flat('floor:floor.hex.0', lane[0], 0, lane[1], yF, 0.002); stand(lane[0], -0.02, lane[1], yF, 0);
    wall(false, 0, lane[0], lane[1], 0, H, { face: 1, holes: front });
    flat('ceiling', lane[0], 0, lane[1], yF, H, true); quad('plaster', [lane[1], yF, H], [lane[0], yF, H], [lane[0], yF, fh], [lane[1], yF, fh]);
    lamp(mid, yF * 0.55, H, 5, 7);
    // the stair's side walls on the ground floor, the lobby's with them (each its lane's face only)
    for (const [X, sg, on] of [[lane[0], 1, true], [lane[1], -1, true]]) if (on) {
      quad('plaster', ...(sg > 0 ? [[X, 0, 0], [X, yT, 0], [X, yT, fh], [X, 0, fh]] : [[X, yT, 0], [X, 0, 0], [X, 0, fh], [X, yT, fh]])); solid([X, 0, 0], [X, yT, 0], [X, yT, fh], [X, 0, fh]);
      box('trim', Math.min(X, X + sg * 0.016), 0, 0, Math.max(X, X + sg * 0.016), yF, 0.15);
    }

    // ---- each flight
    const slope = S.rise / S.tread, side = hallLeft ? lane[1] : lane[0], sgn = hallLeft ? -1 : 1;
    for (let f = 0; f < top; f++) {
      const Z = f * fh, open = f > 0 ? (hallLeft ? x0 : x1) : null, xa = open != null && hallLeft ? x0 : lane[0], xb = open != null && !hallLeft ? x1 : lane[1];
      for (let i = 0; i < S.risers; i++) {
        const y = yF + i * S.tread, z = Z + i * S.rise, zt = Z + (i + 1) * S.rise;
        quad('riser', [xa, y, z], [xb, y, z], [xb, y, zt - 0.03], [xa, y, zt - 0.03]);
        if (i < S.risers - 1) { box('floor', xa, y - 0.025, zt - 0.03, xb, y + S.tread, zt); stand(xa, y - 0.01, xb, y + S.tread + 0.01, zt); } else box('floor', xa, y - 0.025, zt - 0.03, xb, y + 0.05, zt - 0.001);
      }
      // the handrail on its wall
      const ra = yF + 0.1, rb = yT, hz = (y) => Z + S.rise + (y - yF) * slope + RAIL, R0 = side + sgn * 0.05, R1 = side + sgn * 0.095, lo = Math.min(R0, R1), hi = Math.max(R0, R1);
      for (const [A, B, C, Q] of [[[lo, 0], [lo, 0.05], [lo, 0], 0], [[hi, 0], [hi, 0.05], [hi, 0], 0]]) { void B; void C; void Q; quad('rail', [A[0], ra, hz(ra)], [A[0], rb, hz(rb)], [A[0], rb, hz(rb) + 0.05], [A[0], ra, hz(ra) + 0.05]); }
      quad('rail', [lo, ra, hz(ra) + 0.05], [hi, ra, hz(ra) + 0.05], [hi, rb, hz(rb) + 0.05], [lo, rb, hz(rb) + 0.05]); quad('rail', [hi, ra, hz(ra)], [lo, ra, hz(ra)], [lo, rb, hz(rb)], [hi, rb, hz(rb)]);
      for (const y of [ra + 0.3, (ra + rb) / 2, rb - 0.3]) box('metal', Math.min(side, R0), y - 0.012, hz(y) - 0.02, Math.max(side, R0) + 0.001, y + 0.012, hz(y) + 0.01);
      if (!f) continue;
      // (a flight over another: its underside, and on the hall's side its string, its balusters, and
      // a panel under it down to the floor where it is low)
      const under = (y) => Z - SLAB + (y - yF) * slope, X = open, nose = (y) => Z + S.rise + (y - yF) * slope;
      quad('ceiling', [xa, yF, under(yF)], [xa, yT, under(yT)], [xb, yT, under(yT)], [xb, yF, under(yF)]);
      for (const d of [-0.02, 0.02]) quad('trim', [X + d, yF - 0.03, Z], [X + d, yT, under(yT)], [X + d, yT, nose(yT) + 0.04], [X + d, yF - 0.03, nose(yF) + 0.04]);
      const yp = yF + Math.min(S.run, (SLAB + 1) / slope), ys = yF + SLAB / slope;
      for (const d of [-0.02, 0.02]) quad('trim', [X + d, ys, Z], [X + d, yp, Z], [X + d, yp, under(yp)], [X + d, ys, Z + 0.001]);
      quad('trim', [X - 0.02, yp, Z], [X + 0.02, yp, Z], [X + 0.02, yp, under(yp)], [X - 0.02, yp, under(yp)]);
      balustrade(true, X, yF, nose(yF), yT, nose(yT), RAIL);
      solid([X, yF, Z], [X, yT, under(yT)], [X, yT, nose(yT)], [X, yF, nose(yF)]); solid([X, yF, Z], [X, yp, Z], [X, yp, under(yp)], [X, yF, Z + 0.01]);
      balustrade(true, X, yp + 0.05, Z, yT, Z, GUARD);
    }

    // ---- each floor over the shops: its floor and ceiling round the stair's well, the outside walls cut
    // at their windows, the walls round the landing (a doorway each side, where the flats' doors will be)
    const well = [lane[0], yF, lane[1], yT], round = (key, z, down, hole) => { for (const q of hole ? [[0, 0, W, hole[1]], [0, hole[3], W, D], [0, hole[1], hole[0], hole[3]], [hole[2], hole[1], W, hole[3]]] : [[0, 0, W, D]]) flat(key, ...q, z, down); };
    for (let k = 1; k <= top; k++) {
      const c = core.floors[k - 1], Z = k * fh, F = floors[k], Zc = Z + H, openX = !c.top && (hallLeft ? x0 : x1), hole = [openX && hallLeft ? x0 : well[0], yF, openX && !hallLeft ? x1 : well[2], yT];
      round('floor', Z, false, hole); round('ceiling', Zc, true, c.top ? null : hole);
      for (const q of [[0, -0.02, W, yF], [0, yT, W, D], [0, yF, hole[0], yT], [hole[2], yF, W, yT]]) if (q[2] - q[0] > 0.01) stand(...q, Z);
      // (the floor's edge round the well)
      for (const [A, B] of [[[hole[0], yF], [hole[2], yF]], [[hole[2], yF], [hole[2], yT]], [[hole[0], yT], [hole[0], yF]]]) quad('trim', [...A, Z - SLAB], [...B, Z - SLAB], [...B, Z], [...A, Z]);
      const hs = (wl) => F.holes.filter((h) => h.wall === wl).map((h) => Object.assign({ sash: true }, h));
      wall(false, 0, 0, W, Z, Zc, { face: 1, holes: hs('front') }); wall(false, D, 0, W, Z, Zc, { face: -1, holes: hs('back') });
      wall(true, 0, 0, D, Z, Zc, { face: 1, holes: hs('left') }); wall(true, W, 0, D, Z, Zc, { face: -1, holes: hs('right') });
      const dm = (yT + yL) / 2, way = () => [{ a: r3(dm - 0.455), b: r3(dm + 0.455), z0: Z, z1: Z + 2.1, door: true }];
      if (c.x0 > 0.3) wall(true, c.x0, 0, yL, Z, Zc, { holes: way() });
      if (c.x1 < W - 0.3) wall(true, c.x1, 0, yL, Z, Zc, { holes: way() });
      wall(false, yL, c.x0, c.x1, Z, Zc);
      if (!c.top) { const X = hallLeft ? (inR ? x1 : null) : inL ? x0 : null; if (X != null && Math.abs(X - (hallLeft ? c.x1 : c.x0)) > 0.05) wall(true, X, 0, yL, Z, Zc); }
      // (the slab's thickness inside the lane's walls, and the top floor's guard at the head of the well)
      for (const X of [lane[0], lane[1]]) quad('plaster', [X, 0, Z - SLAB], [X, yL, Z - SLAB], [X, yL, Z], [X, 0, Z]);
      if (c.top) balustrade(false, yF, lane[0], Z, lane[1], Z, GUARD);
      lamp(mid, dm, Zc, 4.5, 6); if (!c.top) lamp((c.hall[0] + c.hall[2]) / 2, yF, Zc, 4, 6);
      for (const [a0, a1] of [[0, c.x0], [c.x1, W]]) { const n = Math.round((a1 - a0) / 4.2) || (a1 - a0 > 1.5 ? 1 : 0), m = Math.max(1, Math.round(D / 4.6)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) lamp(a0 + ((a1 - a0) * (i + 0.5)) / n, (D * (j + 0.5)) / m, Zc, 5, 7.5); }
    }

    // ---- the street door: painted as the outside paints it, two panels a side
    const lf = {}, lw = dr.w - 0.02, bx = (key, x, y, z, sx, sy, sz) => {
      const q = lf[key] || (lf[key] = { pos: [], nrm: [], uv: [] });
      for (const [i, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
        const s = [sx / 2, sy / 2, sz / 2], c = [x, y, z], j = (i + 1) % 3, k = (i + 2) % 3, P = (a, e) => { const v = c.slice(); v[i] += sg * s[i]; v[j] += a * s[j]; v[k] += e * s[k]; return v; }, nr = [0, 0, 0]; nr[i] = sg;
        const cs = sg > 0 ? [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)] : [P(-1, 1), P(1, 1), P(1, -1), P(-1, -1)];
        for (const v of [0, 1, 2, 0, 2, 3]) { q.pos.push(...cs[v]); q.nrm.push(...nr); q.uv.push(0, 0); }
      }
    };
    bx('streetdoor', lw / 2, dr.top / 2, 0, lw, dr.top - 0.02, 0.045);
    for (const f of [1, -1]) {
      for (const [a, c] of [[0.14, dr.top * 0.42], [dr.top * 0.5, dr.top - 0.14]]) {
        const u0 = 0.13, u1 = lw - 0.13, zf = f * 0.028;
        for (const [x, y, w, h] of [[(u0 + u1) / 2, a, u1 - u0, 0.028], [(u0 + u1) / 2, c, u1 - u0, 0.028], [u0, (a + c) / 2, 0.028, c - a], [u1, (a + c) / 2, 0.028, c - a]]) bx('streetdoor', x, y, zf, w, h, 0.014);
        bx('streetdoor', (u0 + u1) / 2, (a + c) / 2, f * 0.025, u1 - u0 - 0.14, c - a - 0.14, 0.01);
      }
      bx('metal', lw - 0.08, 1.02, f * 0.03, 0.06, 0.06, 0.014); bx('metal', lw - 0.08, 1.02, f * 0.05, 0.02, 0.02, 0.03); bx('metal', lw - 0.08, 1.02, f * 0.075, 0.055, 0.055, 0.03); bx('metal', lw - 0.08, 1.2, f * 0.028, 0.045, 0.045, 0.012);
    }
    const door = { wall: 'front', x: dr.x, w: dr.w, kind: 'street', open: 'swing', top: dr.top };
    const doors = [{ door, auto: false, leaves: [{ kind: 'swing', sign: 1, rot0: 0, lw, at: [r3(dr.x - dr.w / 2 + 0.01), 0, 0.1], parts: lf }] }];
    const kP = PAINT[(b.seed >>> 0) % PAINT.length], rgb = (c, f = 1) => (Array.isArray(c) ? c.map((v) => v * f) : null);
    return {
      room, up: true, doors: [door], pieces: [], walls: [], rooms: [{ rect: [0, 0, W, D], floorMat: 'floor.hex.0' }], floorMat: 'floor.wood-strip.0', floor: { colors: { floor: ['#ac8c64', '#977752', '#bb9d74', '#8c704c'][(b.seed >>> 3) % 4] } },
      hard: new Float32Array(hard), shell: { parts, doors, lights },
      mats: {
        plaster: { color: kP, rough: 0.9, double: true, wall: true }, ceiling: { color: 0xf1efe8, rough: 0.92, double: true }, trim: { color: 0xeeebe2, rough: 0.55, double: true }, sash: Array.isArray(at.trim) ? { rgb: rgb(at.trim), rough: 0.5, double: true } : { color: 0xf0eee8, rough: 0.5, double: true },
        riser: { color: 0xe6e2d8, rough: 0.6, double: true }, rail: { color: 0x4a2f1e, rough: 0.45, double: true }, metal: { color: 0xb08d4a, rough: 0.3, metal: 0.8, double: true }, fixture: { color: 0xb08d4a, rough: 0.4, double: true },
        bowl: { color: 0xfff4e0, glow: 0xffe6c0, glowStrength: 1.1, rough: 0.5, double: true }, streetdoor: Array.isArray(at.door.k) ? { rgb: rgb(at.door.k), rough: 0.5, double: true } : { color: 0x2f4a3a, rough: 0.5, double: true },
      },
    };
  };

  Up.solids = function (plan, open) {
    const out = Array.from(plan.hard), d = plan.room.door, a = d.x - d.w / 2, b = d.x + d.w / 2;
    if (!open[0]) out.push(a, 0, 0, b, 0, 0, b, 0, d.top, a, 0, 0, b, 0, d.top, a, 0, d.top);
    // (open: its leaf along the lobby's side)
    else out.push(a, 0, 0, a, d.w - 0.1, 0, a, d.w - 0.1, d.top, a, 0, 0, a, d.w - 0.1, d.top, a, 0, d.top);
    return out;
  };
})();
