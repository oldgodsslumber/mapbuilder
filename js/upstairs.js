// The way up over a shop (APARTMENTS_PLAN.md step 3): the street door between the shops (resolved.stair,
// js/buildings.js B.stairOf), the lobby and the straight stair behind it, the landings, and the flats over
// the shops (js/flats.js), their walls and doors, and their furniture (js/flat-furnish.js). One walk-in "room" of its own (js/interiors-live.js, unit 'up'), standing in the
// building beside its shops' rooms: its floors at every level, its walls cut at the building's own windows.
//
//   Up.at(b, wins, fh)      where it stands: {room, frame, cuts, carve, wins, frontY, floors: [{wins, cuts}]}, or null
//   Up.shell(b, at)         the floors as js/flats.js MB.flats.plan takes them
//   Up.plan(b, at, flats)   (flats: that plan, as saved when the building was placed; none: bare floors)
//                           what js/interiors.js I.threeSteps draws: {room, doors, rooms, pieces, shell, mats, ...};
//                           furniture: a list a floor (js/interiors-live.js builds the floor you come to)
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

  Up.shell = (b, at) => ({
    W: at.room.W, D: at.room.D, fh: at.room.fh, H: at.room.H, floors: at.floors.length, shops: (b.resolved.shops || [1]).length, seed: MB.buildings.hash('flats|' + b.seed) >>> 0,
    x0: at.core.stair.x0, hall: b.resolved.stair.h, wins: at.floors.slice(1).map((f, k) => f.holes.map((h) => ({ wall: h.wall, a: h.a, b: h.b, z0: r3(h.z0 - (k + 1) * at.room.fh), z1: r3(h.z1 - (k + 1) * at.room.fh) }))),
  });

  // ---- the shape -----------------------------------------------------------------------------------
  // everything as four-cornered faces and boxes, by material; what stops a walker kept apart (`hard`)
  const PAINT = [0xe9e2d2, 0xdfe3dc, 0xe6dccb, 0xd9dfe2, 0xece7dc, 0xe2d7bf];
  // the flats' walls (a color a flat, its baths and kitchen another) and their floors, by room
  const WALLS = [0xe8e0cf, 0xb5c2a2, 0xe6d3a0, 0xa9bccb, 0xeceae2, 0xd8b99a, 0xcfa79c, 0x9fb5a6, 0xd9c6cf, 0xb8b2a6];
  const BATH = ['floor.hex.0', 'floor.hex.1', 'floor.penny.0', 'floor.penny.1', 'floor.tile.0'], KITCHEN = ['floor.checker.0', 'floor.checker.2', 'floor.tile.1', 'floor.vct.2', 'floor.quarry.0', null];
  // (which way a door's leaf turns: js/interiors.js I.setDoor, counterclockwise in plan from rot0)
  const HALF = Math.PI / 2;
  Up.plan = function (b, at, flats) {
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
      const us = [...new Set([a, b1, ...holes.flatMap((h) => [h.a, h.b]), ...(o.cuts || [])])].sort((p, q) => p - q).filter((u) => u >= a - 1e-6 && u <= b1 + 1e-6);
      for (let i = 0; i < us.length - 1; i++) {
        const u0 = us[i], u1 = us[i + 1], hs = holes.filter((h) => h.a < (u0 + u1) / 2 && h.b > (u0 + u1) / 2).sort((p, q) => p.z0 - q.z0);
        let z = z0; const spans = [];
        for (const h of hs) { if (h.z0 > z + 1e-3) spans.push([z, h.z0]); z = Math.max(z, h.z1); }
        if (z < z1 - 1e-3) spans.push([z, z1]);
        for (const [d, sg] of faces) {
          const m = P((u0 + u1) / 2, d + sg * 0.05, 0), key = o.paint ? o.paint(m[0], m[1]) : 'plaster';
          for (const [q0, q1] of spans) if (sg > 0 !== v) quad(key, P(u1, d, q0), P(u0, d, q0), P(u0, d, q1), P(u1, d, q1)); else quad(key, P(u0, d, q0), P(u1, d, q0), P(u1, d, q1), P(u0, d, q1));
          if (o.base !== false && !hs.some((h) => h.z0 < z0 + 0.05)) { const t0 = Math.min(d, d + sg * 0.016), t1 = Math.max(d, d + sg * 0.016); if (v) box('trim', pos + t0, u0, z0, pos + t1, u1, z0 + 0.15); else box('trim', u0, pos + t0, z0, u1, pos + t1, z0 + 0.15); }
        }
        // (a window stops a walker as the wall does; a door's gap does not)
        const way = hs.find((h) => h.door), ds = o.face ? [0] : [-T / 2, T / 2];
        for (const d of ds) { if (!way) solid(P(u0, d, z0), P(u1, d, z0), P(u1, d, z1), P(u0, d, z1)); else if (way.z1 < z1 - 0.01) solid(P(u0, d, way.z1), P(u1, d, way.z1), P(u1, d, z1), P(u0, d, z1)); }
      }
      for (const h of holes) {
        const d0 = o.face ? (o.face > 0 ? -E : 0) : -T / 2, d1 = o.face ? (o.face > 0 ? 0 : E) : T / 2, key = h.whole ? 'plaster' : 'trim';
        quad(key, P(h.a, d0, h.z0), P(h.a, d1, h.z0), P(h.a, d1, h.z1), P(h.a, d0, h.z1)); quad(key, P(h.b, d1, h.z0), P(h.b, d0, h.z0), P(h.b, d0, h.z1), P(h.b, d1, h.z1));
        quad(key, P(h.a, d1, h.z1), P(h.b, d1, h.z1), P(h.b, d0, h.z1), P(h.a, d0, h.z1));
        if (h.z0 > z0 + 0.05) quad(key, P(h.a, d0, h.z0), P(h.b, d0, h.z0), P(h.b, d1, h.z0), P(h.a, d1, h.z0));
        else if (!o.face) for (const d of ds2) solid(P(h.a, d[0], z0), P(h.a, d[1], z0), P(h.a, d[1], h.z1), P(h.a, d[0], h.z1)), solid(P(h.b, d[0], z0), P(h.b, d[1], z0), P(h.b, d[1], h.z1), P(h.b, d[0], h.z1));
        const bx = (ua, ub, d, sg, za, zb, t) => { const t0 = Math.min(d, d + sg * t), t1 = Math.max(d, d + sg * t); if (v) box('trim', pos + t0, ua, za, pos + t1, ub, zb); else box('trim', ua, pos + t0, za, ub, pos + t1, zb); };
        if (h.whole) continue; // (one hall round a corner: no door frame)
        const cw = h.narrow ? 0.06 : 0.09;
        // (the stop its leaf shuts against)
        if (h.leaf) for (const [p, q, y0, y1] of [[h.a, h.a + 0.012, z0, h.z1], [h.b - 0.012, h.b, z0, h.z1], [h.a, h.b, h.z1 - 0.012, h.z1]]) { const w0 = h.leaf > 0 ? -T / 2 + 0.01 : 0, w1 = w0 + T / 2 - 0.01; if (v) box('trim', pos + w0, p, y0, pos + w1, q, y1); else box('trim', p, pos + w0, y0, q, pos + w1, y1); }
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
    const lamp = (x, y, z, power, range, zone = 0, fl = null) => { disc('fixture', x, y, 0.17, z - 0.03, 0.17, z); disc('bowl', x, y, 0.15, z - 0.07, 0.155, z - 0.03); disc('bowl', x, y, 0.09, z - 0.115, 0.15, z - 0.07, true);
      lights.push({ at: [x, z - 0.22, -y], panel: true, spot: { dir: [0, -1, 0], angle: 1.6, spill: 0.35, pen: 0.6 }, color: 0xfff0dc, power, range, zone, fl }); };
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

    // ---- the flats of a floor: the walls between their rooms, the doors in them, what each room is painted
    // (a room's lamps light it to the middle of its walls, never the next room's; an outside wall's reveals too)
    const litOf = (q) => [q[0] < 0.02 ? -0.4 : q[0], q[1] < 0.02 ? -0.4 : q[1], q[2] > W - 0.02 ? W + 0.4 : q[2], q[3] > D - 0.02 ? D + 0.4 : q[3]];
    const plan = { doors: [], leaves: [], rooms: [], furniture: {} },  h32 = (s) => MB.buildings.hash(s + '|' + b.seed) >>> 0;
    const flatsOf = (k) => { const F = flats && flats.floors && flats.floors[k - 1]; return F && !F.bad && F.flats.length ? F : null; };
    const dressFloor = (k, FL, Z) => {
      const Zs = Z + H, c = core.floors[k - 1], segs = [], holes = [], rooms = [], add = (v, pos, a, b1) => {
        const s = segs.find((q) => q.v === v && Math.abs(q.pos - pos) < 0.02);
        if (s) s.runs.push([a, b1]); else segs.push({ v, pos, runs: [[a, b1]] });
      };
      const over = FL.flats.some((f) => f.rooms.some((r) => r.rect[1] < 0.01 && r.rect[0] < x1 - 0.1 && r.rect[2] > x0 + 0.1)); // (a room over the lobby)
      // the landing's own walls first: the flats' stand on their lines
      if (c.x0 > 0.3) add(true, c.x0, over && c.top ? yF : 0, yL);
      if (c.x1 < W - 0.3) add(true, c.x1, over && c.top ? yF : 0, yL);
      add(false, yL, c.x0, c.x1);
      if (over && c.top) add(false, yF, c.x0, c.x1);
      FL.flats.forEach((f, fi) => {
        const base = rooms.length, tone = (h32('tone|' + k) + fi * 3) % WALLS.length, wet = (tone + 1 + (h32('wet|' + k + '|' + fi) % (WALLS.length - 1))) % WALLS.length;
        const bath = BATH[h32('bath|' + k + '|' + fi) % BATH.length], kit = KITCHEN[h32('kit|' + k + '|' + fi) % KITCHEN.length];
        for (const r of f.rooms) {
          const [rx0, ry0, rx1, ry1] = r.rect;
          rooms.push({ rect: r.rect, kind: r.kind, flat: fi, fl: k, paint: 'paint' + (r.kind === 'bath' || r.kind === 'kitchen' ? wet : tone), floorMat: r.kind === 'bath' ? bath : r.kind === 'kitchen' && kit ? kit : null });
          if (rx0 > 0.02) add(true, rx0, ry0, ry1);
          if (rx1 < W - 0.02) add(true, rx1, ry0, ry1);
          if (ry0 > 0.02) add(false, ry0, rx0, rx1);
          if (ry1 < D - 0.02) add(false, ry1, rx0, rx1);
        }
        const doorway = (v, pos, dc, w, to, kind, o = {}) => { // (to: the side its leaf turns to, +1 or -1; lo, hi: the room's walls there)
          const top = kind === 'flat' ? 2.08 : 2.04, a = dc - w / 2, b1 = dc + w / 2, xy = (u, d) => (v ? [pos + d, u] : [u, pos + d]);
          holes.push({ v, pos, a: r3(a), b: r3(b1), z0: Z, z1: r3(Z + top), door: true, narrow: kind !== 'flat', leaf: to });
          const halves = o.pair ? [['lo', w / 2 - 0.016], ['hi', w / 2 - 0.016]] : [[a - o.lo < o.hi - b1 ? 'lo' : 'hi', w - 0.03]], d = { wall: 'inner', at: xy(dc, 0), x: xy(dc, 0)[0], w: r3(w), kind, open: 'swing', z: Z, top, swung: [] };
          const leaves = halves.map(([side, lw]) => {
            const u = side === 'lo' ? a + 0.014 : b1 - 0.014, dir = side === 'lo' ? 1 : -1, off = to * (T / 2 - 0.024), p = xy(u, off), q = xy(u, off + to * lw);
            d.swung.push([p[0], p[1], q[0], q[1]]);
            return { kind: 'swing', lw, at: [p[0], Z, -p[1]], rot0: v ? dir * HALF : dir > 0 ? 0 : Math.PI, sign: (v ? -1 : 1) * dir * to, parts: leaf(lw, top - 0.02, kind === 'flat' ? 'flatdoor' : 'leaf', o.pair ? 'pull' : 'knob') };
          });
          d.shut = [...xy(a, 0), ...xy(b1, 0)];
          plan.doors.push(d); plan.leaves.push({ door: d, auto: false, leaves });
        };
        for (const d of f.doors) {
          const T1 = f.rooms[d.to].rect, F1 = d.from >= 0 ? f.rooms[d.from] : null, i = d.vert ? 0 : 1, j = 1 - i;
          if (d.open) { holes.push({ v: d.vert, pos: d.at, a: r3(d.c - d.w / 2), b: r3(d.c + d.w / 2), z0: Z, z1: d.whole ? Z + H : r3(Z + 2.2), door: true, narrow: true, whole: !!d.whole }); continue; }
          // (into the room; a closet's out of it, unless that is a hall)
          const out = f.rooms[d.to].kind === 'closet' && F1 && F1.kind !== 'hall' && Math.min(T1[2] - T1[0], T1[3] - T1[1]) < 1.3, R = out ? F1.rect : T1, to = (R[i] + R[i + 2]) / 2 > d.at ? 1 : -1;
          doorway(d.vert, d.at, d.c, d.w, to, d.front ? 'flat' : f.rooms[d.to].kind === 'closet' ? 'closet' : 'room', { lo: R[j], hi: R[j + 2] });
        }
        // a bedroom's built-in closet: its front with a pair of doors, and its ends where they stand free
        f.rooms.forEach((r, ri) => {
          if (!r.closet) return;
          const q = r.closet.rect, s = r.closet.side, v = s === 'w' || s === 'e', j = v ? 1 : 0, pos = s === 'w' ? q[2] + T / 2 : s === 'e' ? q[0] - T / 2 : s === 'n' ? q[3] + T / 2 : q[1] - T / 2, back = s === 'w' ? r.rect[0] : s === 'e' ? r.rect[2] : s === 'n' ? r.rect[1] : r.rect[3];
          const ends = [q[j], q[j + 2]].map((u, e) => { const wall1 = r.rect[j + e * 2], flush = Math.abs(u - wall1) < T / 2 + 0.06; if (flush) return wall1; const at1 = u + (e ? T / 2 : -T / 2); add(!v, at1, Math.min(pos, back), Math.max(pos, back)); return at1; });
          add(v, pos, ends[0], ends[1]);
          const mid1 = (q[j] + q[j + 2]) / 2, w = Math.min(1.4, q[j + 2] - q[j] - 0.2);
          doorway(v, pos, mid1, w, s === 'w' || s === 'n' ? 1 : -1, 'closet', { pair: true });
          void ri; void base;
        });
      });
      const roomAt = (x, y) => rooms.find((r) => x > r.rect[0] && x < r.rect[2] && y > r.rect[1] && y < r.rect[3]);
      const paint = (x, y) => { const r = roomAt(x, y); return r ? r.paint : 'plaster'; };
      const xs = rooms.flatMap((r) => [r.rect[0], r.rect[2]]), ys = rooms.flatMap((r) => [r.rect[1], r.rect[3]]);
      for (const s of segs) {
        const runs = [];
        for (const [p, q] of s.runs.sort((m, n) => m[0] - n[0])) { const l = runs[runs.length - 1]; if (l && p < l[1] + 0.02) l[1] = Math.max(l[1], q); else runs.push([p, q]); }
        const end = s.v ? D : W;
        // (an end that meets no outside wall runs to the far face of the wall it meets)
        for (const [p, q] of runs) wall(s.v, s.pos, p > 0.02 ? p - T / 2 : 0, q < end - 0.02 ? q + T / 2 : end, Z, Z + H, { holes: holes.filter((h) => h.v === s.v && Math.abs(h.pos - s.pos) < 0.02), cuts: s.v ? ys : xs, paint });
      }
      // the furniture, a piece's zone its room's place in the plan's list; and what of it a walker bumps into
      const first = 1 + plan.rooms.length, lamped = new Set(), list = (plan.furniture[k] = []);
      FL.flats.forEach((f, fi) => {
        const base = rooms.findIndex((r) => r.flat === fi);
        for (const p of f.pieces || []) {
          list.push({ spec: p.spec, family: p.spec.family, role: p.role, x: p.x, y: p.y, z: r3(p.z + Z), a: p.a, zone: first + base + p.room, flat: fi });
          if (p.spec.family === 'ceilinglamp') lamped.add(base + p.room);
          for (const [bx0, by0, bx1, by1, bz0, bz1] of p.bx) {
            const za = Z + bz0, zb = Z + bz1, c = [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]];
            for (let i = 0; i < 4; i++) { const A = c[i], B = c[(i + 1) % 4]; solid([...A, za], [...B, za], [...B, zb], [...A, zb]); }
            stand(bx0, by0, bx1, by1, zb);
          }
        }
        // (the short walls built for a tub's open end)
        for (const [sx0, sy0, sx1, sy1, ri] of f.stubs || []) {
          box(rooms[base + ri].paint, sx0, sy0, Z, sx1, sy1, Zs); const c = [[sx0, sy0], [sx1, sy0], [sx1, sy1], [sx0, sy1]];
          for (let i = 0; i < 4; i++) { const A = c[i], B = c[(i + 1) % 4]; solid([...A, Z], [...B, Z], [...B, Zs], [...A, Zs]); }
        }
      });
      // the floors and the lamps, by room
      for (const [i0, r] of rooms.entries()) {
        flat(r.floorMat ? 'floor:' + r.floorMat : 'floor', ...r.rect, Z);
        const zone = 1 + plan.rooms.length, [p0, q0, p1, q1] = r.rect, rw = p1 - p0, rd = q1 - q0, A = rw * rd;
        plan.rooms.push({ rect: r.rect, lit: litOf(r.rect), kind: r.kind, flat: r.flat, fl: k, floorMat: r.floorMat || 'floor.wood-strip.0' });
        if ((r.kind === 'closet' && A < 1.1) || lamped.has(i0)) continue; // (its own ceiling light)
        const n = A > 17 ? 2 : 1;
        for (let i = 0; i < n; i++) lamp(rw > rd ? p0 + (rw * (i + 0.5)) / n : (p0 + p1) / 2, rw > rd ? (q0 + q1) / 2 : q0 + (rd * (i + 0.5)) / n, Z + H, r.kind === 'closet' ? 2.4 : A < 6 ? 3.6 : A < 11 ? 5 : n > 1 ? 5.5 : 6.5, 8, zone, k);
      }
      // the landing's floor round the well
      const o1 = !c.top && hallLeft ? x0 : lane[0], o2 = !c.top && !hallLeft ? x1 : lane[1];
      if (!(over && c.top)) flat('floor', c.x0, 0, c.x1, yF, Z);
      flat('floor', c.x0, yT, c.x1, yL, Z); flat('floor', c.x0, yF, o1, yT, Z); flat('floor', o2, yF, c.x1, yT, Z);
      return { over: over && c.top, paint, xs, ys };
    };

    // a door's leaf from its hinge along x: two panels a side, a knob each side (or a small pull)
    const leaf = (lw, top, key, grip) => {
      const lf = {}, bx = (key1, x, y, z, sx, sy, sz) => {
        const q = lf[key1] || (lf[key1] = { pos: [], nrm: [], uv: [] });
        for (const [i, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
          const s = [sx / 2, sy / 2, sz / 2], c = [x, y, z], j = (i + 1) % 3, k = (i + 2) % 3, P = (a, e) => { const v = c.slice(); v[i] += sg * s[i]; v[j] += a * s[j]; v[k] += e * s[k]; return v; }, nr = [0, 0, 0]; nr[i] = sg;
          const cs = sg > 0 ? [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)] : [P(-1, 1), P(1, 1), P(1, -1), P(-1, -1)];
          for (const v of [0, 1, 2, 0, 2, 3]) { q.pos.push(...cs[v]); q.nrm.push(...nr); q.uv.push(0, 0); }
        }
      };
      const th = grip === 'street' ? 0.045 : 0.035, e = lw < 0.6 ? 0.09 : 0.13;
      bx(key, lw / 2, top / 2 + 0.005, 0, lw, top - 0.01, th);
      for (const f of [1, -1]) {
        for (const [a, c] of [[0.14, top * 0.42], [top * 0.5, top - 0.14]]) {
          const u0 = e, u1 = lw - e, zf = f * (th / 2 + 0.0055);
          for (const [x, y, w, h] of [[(u0 + u1) / 2, a, u1 - u0, 0.028], [(u0 + u1) / 2, c, u1 - u0, 0.028], [u0, (a + c) / 2, 0.028, c - a], [u1, (a + c) / 2, 0.028, c - a]]) bx(key, x, y, zf, w, h, 0.014);
          if (u1 - u0 > 0.24) bx(key, (u0 + u1) / 2, (a + c) / 2, f * (th / 2 + 0.0025), u1 - u0 - 0.14, c - a - 0.14, 0.01);
        }
        const g = lw - (lw < 0.6 ? 0.045 : 0.07), z = th / 2;
        if (grip === 'pull') { bx('metal', g, 1.0, f * (z + 0.012), 0.024, 0.024, 0.024); continue; }
        bx('metal', g, 1.02, f * (z + 0.006), 0.06, 0.06, 0.014); bx('metal', g, 1.02, f * (z + 0.027), 0.02, 0.02, 0.03); bx('metal', g, 1.02, f * (z + 0.052), 0.055, 0.055, 0.03);
        if (key !== 'leaf') bx('metal', g, 1.2, f * (z + 0.005), 0.045, 0.045, 0.012);
      }
      return lf;
    };

    // ---- each floor over the shops: its floor and ceiling round the stair's well, the outside walls cut
    // at their windows, the flats (or, with none, the walls round the landing, a doorway each side)
    const well = [lane[0], yF, lane[1], yT], round = (key, z, down, hole) => { for (const q of hole ? [[0, 0, W, hole[1]], [0, hole[3], W, D], [0, hole[1], hole[0], hole[3]], [hole[2], hole[1], W, hole[3]]] : [[0, 0, W, D]]) flat(key, ...q, z, down); };
    for (let k = 1; k <= top; k++) {
      const c = core.floors[k - 1], Z = k * fh, F = floors[k], Zc = Z + H, openX = !c.top && (hallLeft ? x0 : x1), hole = [openX && hallLeft ? x0 : well[0], yF, openX && !hallLeft ? x1 : well[2], yT];
      const FL = flatsOf(k), in1 = FL ? dressFloor(k, FL, Z) : null;
      if (!in1) round('floor', Z, false, hole);
      round('ceiling', Zc, true, c.top ? null : hole);
      for (const q of [[0, -0.02, W, yF], [0, yT, W, D], [0, yF, hole[0], yT], [hole[2], yF, W, yT]]) if (q[2] - q[0] > 0.01) stand(...q, Z);
      // (the floor's edge round the well)
      for (const [A, B] of [[[hole[0], yF], [hole[2], yF]], [[hole[2], yF], [hole[2], yT]], [[hole[0], yT], [hole[0], yF]]]) quad('trim', [...A, Z - SLAB], [...B, Z - SLAB], [...B, Z], [...A, Z]);
      const hs = (wl) => F.holes.filter((h) => h.wall === wl).map((h) => Object.assign({ sash: true }, h)), px = in1 ? { cuts: in1.xs, paint: in1.paint } : {}, py = in1 ? { cuts: in1.ys, paint: in1.paint } : {};
      wall(false, 0, 0, W, Z, Zc, { face: 1, holes: hs('front'), ...px }); wall(false, D, 0, W, Z, Zc, { face: -1, holes: hs('back'), ...px });
      wall(true, 0, 0, D, Z, Zc, { face: 1, holes: hs('left'), ...py }); wall(true, W, 0, D, Z, Zc, { face: -1, holes: hs('right'), ...py });
      const dm = (yT + yL) / 2;
      if (!in1) {
        const way = () => [{ a: r3(dm - 0.455), b: r3(dm + 0.455), z0: Z, z1: Z + 2.1, door: true }];
        if (c.x0 > 0.3) wall(true, c.x0, 0, yL, Z, Zc, { holes: way() });
        if (c.x1 < W - 0.3) wall(true, c.x1, 0, yL, Z, Zc, { holes: way() });
        wall(false, yL, c.x0, c.x1, Z, Zc);
        for (const [a0, a1] of [[0, c.x0], [c.x1, W]]) { const n = Math.round((a1 - a0) / 4.2) || (a1 - a0 > 1.5 ? 1 : 0), m = Math.max(1, Math.round(D / 4.6)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [a0, 0, a1, D]; plan.rooms.push({ rect: q, lit: litOf(q), fl: k, floorMat: 'floor.wood-strip.0' }); lamp(a0 + ((a1 - a0) * (i + 0.5)) / n, (D * (j + 0.5)) / m, Zc, 5, 7.5, plan.rooms.length, k); } }
      }
      // (the slab's thickness inside the lane's walls, and the top floor's guard at the head of the well)
      for (const X of [lane[0], lane[1]]) quad('plaster', [X, 0, Z - SLAB], [X, yL, Z - SLAB], [X, yL, Z], [X, 0, Z]);
      if (c.top && !(in1 && in1.over)) balustrade(false, yF, lane[0], Z, lane[1], Z, GUARD);
      lamp(mid, dm, Zc, 4.5, 6); if (!c.top) { plan.rooms.push({ rect: c.hall, lit: litOf([c.x0, 0, c.x1, yL]), fl: k, floorMat: 'floor.wood-strip.0' }); lamp((c.hall[0] + c.hall[2]) / 2, yF, Zc, 4, 6, plan.rooms.length, k); }
    }

    // ---- the street door: painted as the outside paints it
    const lw = dr.w - 0.02, sx = r3(dr.x - dr.w / 2 + 0.01), door = { wall: 'front', x: dr.x, w: dr.w, kind: 'street', open: 'swing', top: dr.top, z: 0, shut: [sx, 0, sx + dr.w, 0], swung: [[sx, 0, sx, dr.w - 0.1]] };
    const doors = [{ door, auto: false, leaves: [{ kind: 'swing', sign: 1, rot0: 0, lw, at: [sx, 0, 0.1], parts: leaf(lw, dr.top, 'streetdoor', 'street') }] }, ...plan.leaves];
    const kP = PAINT[(b.seed >>> 0) % PAINT.length], rgb = (c, f = 1) => (Array.isArray(c) ? c.map((v) => v * f) : null);
    return {
      room, up: true, doors: [door, ...plan.doors], pieces: [], furniture: plan.furniture, cv: flats && flats.cv, walls: [], rooms: [{ rect: [x0, 0, x1, yL], lit: litOf([x0, 0, x1, yL]), floorMat: 'floor.hex.0' }, ...plan.rooms], flats: flats || null, floorMat: 'floor.wood-strip.0', floor: { colors: { floor: ['#ac8c64', '#977752', '#bb9d74', '#8c704c'][(b.seed >>> 3) % 4] } },
      hard: new Float32Array(hard), shell: { parts, doors, lights },
      mats: {
        plaster: { color: kP, rough: 0.9, double: true, wall: true }, ceiling: { color: 0xf1efe8, rough: 0.92, double: true }, trim: { color: 0xeeebe2, rough: 0.55, double: true }, sash: Array.isArray(at.trim) ? { rgb: rgb(at.trim), rough: 0.5, double: true } : { color: 0xf0eee8, rough: 0.5, double: true },
        riser: { color: 0xe6e2d8, rough: 0.6, double: true }, rail: { color: 0x4a2f1e, rough: 0.45, double: true }, metal: { color: 0xb08d4a, rough: 0.3, metal: 0.8, double: true }, fixture: { color: 0xb08d4a, rough: 0.4, double: true },
        leaf: { color: 0xf0ede4, rough: 0.45, double: true }, flatdoor: { color: [0x4a2f1e, 0x3a4a3e, 0x5a2a24, 0x2f3b4a, 0xe8e2d4, 0x6a4a2e][(b.seed >>> 5) % 6], rough: 0.45, double: true },
        ...Object.fromEntries(WALLS.map((c, i) => ['paint' + i, { color: c, rough: 0.88, double: true, wall: true }])),
        bowl: { color: 0xfff4e0, glow: 0xffe6c0, glowStrength: 1.1, rough: 0.5, double: true }, streetdoor: Array.isArray(at.door.k) ? { rgb: rgb(at.door.k), rough: 0.5, double: true } : { color: 0x2f4a3a, rough: 0.5, double: true },
      },
    };
  };

  Up.solids = function (plan, open) {
    const out = Array.from(plan.hard);
    plan.doors.forEach((d, i) => { for (const [ax, ay, bx, by] of open[i] ? d.swung : [d.shut]) { const z0 = d.z, z1 = d.z + d.top; out.push(ax, ay, z0, bx, by, z0, bx, by, z1, ax, ay, z0, bx, by, z1, ax, ay, z1); } });
    return out;
  };
})();
