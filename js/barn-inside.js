/* A farm building's inside furnished: the plan of js/barn-carve.js with what it is built of and what stands in it placed as
 * pieces of the furniture catalog. Run in a worker (js/furnish-worker.js, its message `barn`) or in Node; js/barn-live.js
 * saves what it gives and never asks twice.
 *   barnInside.place({ o, seed, layout, loft })   { format, o, P, look, seed, H, plan }: plan as js/room-flat.js packs one
 *   barnInside.outer(p)                           the pieces that are the building itself (its frame): never in the way
 * o: the outside as js/barn-rules.js says it. The same seed gives the same inside. Seeded rolls only.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), N = (MB.barnInside = {}), PI = Math.PI, r3 = (v) => Math.round(v * 1000) / 1000, wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1];
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const LOOK = { gray: 'gray', dairy: 'white', steel: 'sawn', west: 'log', block: 'white' };
  // (a building that is no barn: a shop by the road, a potting shed: limed or bare boards)
  const PLAIN = { rice: ['sawn', 'hewn', 'gray', 'sawn'], packing: ['sawn', 'hewn', 'white', 'sawn'], teaworks: ['hewn', 'sawn', 'white', 'hewn'], stand: ['white', 'sawn', 'hewn', 'white'], nurseryshop: ['sawn', 'white', 'gray', 'sawn'], potting: ['white', 'sawn', 'white', 'gray'], office: ['hewn', 'sawn', 'log', 'hewn'], barnshop: ['hewn', 'sawn', 'white', 'hewn'] };
  N.lookOf = (o, seed) => LOOK[o.look] || (PLAIN[o.kind] ? PLAIN[o.kind][((seed >>> 3) * 7) % 4] : ((seed >>> 0) * 7) % 5 < 3 ? 'hewn' : 'sawn');

  N.place = ({ o, seed, layout, loft }) => {
    const S = MB.barnShell, I = MB.interiors, r = rng((seed | 0) ^ 0x5bd1), P = MB.barnCarve.carve(o, { seed, layout: layout != null ? layout : Math.floor(r() * 4), loft: loft != null ? loft : Math.floor(r() * 4) }), look = N.lookOf(o, seed), frame = look === 'white' ? ['white', 'gray', 'hewn'][Math.floor(rng((seed | 0) ^ 0x3a7)() * 3)] : look /* (whitewash goes on walls and stalls: the timbers stay bare) */, { W, D } = o, washed = (S.WASHED || {})[o.kind] || 0, H = washed || r3(o.fh + S.rise(o)), L = I.Layout({ seed }), once = new Map(), one = (k, f) => { if (!once.has(k)) once.set(k, f()); return once.get(k); };
    const kit = (fid, k, dims, more = {}) => one(fid + k + JSON.stringify([dims, more]), () => { const s = L.roll(fid, 'barn', Object.assign({ kind: [k], look: [/^(barnframe|loftkit)$/.test(fid) ? frame : look] }, more), dims); if (/^(harvestkit|farmstand|kakikit)$/.test(fid) && /^(persimmons|berries)$/.test(o.farm)) s.crop = o.farm === 'berries' ? 'berry' : 'kaki'; return s; }), acrossX = o.ridge !== 'x', len = acrossX ? D : W, span = acrossX ? W : D, line = S.line(o), z = P.loft ? P.loft.z : 0;
    // across the building and along it, to the room
    const at = (s, l) => (acrossX ? [s, l] : [l, s]), turn = acrossX ? 0 : PI / 2, put = (spec, x, y, a, h, q) => { const p = L.put(spec, x, y, a, h, q); if (q && q.frame) { p.flat = true; p.role = 'frame'; } delete p.frame; return p; };

    // ---- the frame: a bay to each window, its bent between two of them
    const gap = 0.12, sides = o.windows.filter((w) => w.wall === (acrossX ? 'left' : 'front')).length, n = Math.max(1, acrossX && sides > 1 ? Math.round(sides * Math.max(1, Math.round(len / sides / 5))) : Math.round(len / 3.6)), g0 = len / n, bays = g0 < 2.02 ? Math.round(len / 3) : g0 > 5 ? Math.ceil(len / 4.6) : n, gd = len / bays, e = line(gap) - 0.03, h = r3(line(span / 2) - 0.03 + (o.roof === 'flat' ? 0.02 : 0));
    const inset = 0.11, halls = !!MB.barnRules.ROOMS[o.kind] || o.kind === 'shed', d0 = o.doors[0], way = MB.barnRules.leaf(o) || (halls && !acrossX && d0 && d0.wall === 'front' ? { x: d0.x, w: Math.max(2.4, d0.w), h: d0.h } : null), fronts = o.doors.filter((d) => d.wall === 'front' && d.big), cutsAt = Array.from({ length: bays + 1 }, (_, i) => inset + ((len - inset * 2) * i) / bays), bents = halls && fronts.length > 1 ? Array.from({ length: fronts.length + 1 }, (_, i) => Math.max(inset, Math.min(len - inset, (len * i) / fronts.length))) : way && !acrossX ? besideDoor(o, way, inset) : cutsAt, nb = bents.length - 1, bd = (len - inset * 2) / nb; void gd;
    if (!washed) for (let i = 0; i < nb; i++) { const mid = (bents[i] + bents[i + 1]) / 2; put(kit('barnframe', 'bay', { w: span - gap * 2, d: r3(bents[i + 1] - bents[i]), e: r3(e), h: r3(h) }, { roof: [o.roof === 'gambrel' || o.roof === 'flat' ? o.roof : 'gable'], way: [(halls && !acrossX && fronts.length > 1) || (way && !acrossX && way.x > bents[i] && way.x < bents[i + 1]) ? 'left' : 'none'] }), ...at(span / 2, mid), turn, 0, { frame: true }); }

    // ---- under the loft's edge: a post where one part of a row ends and the next begins
    if (P.loft && P.stair && P.stair.free) { const s = P.stair.rect, x = P.stair.side === 'right' ? s[2] + 0.11 : s[0] - 0.11; for (const y of [s[1] - 0.16, s[3] + 0.16]) put(kit('barnframe', 'post', { w: 0.9, d: 0.32, h: r3(z - S.DECK) }), x, y, PI / 2, 0, { role: 'post' }); }
    else if (P.loft) {
      const under = z - S.DECK, gates = [...P.areas.filter((a) => a.gate).map((a) => a.gate), ...S.walls(P).filter((w) => w.gate).map((w) => (Math.abs(w.a[0] - w.b[0]) > 0.1 ? [w.gate[0], w.a[1], w.gate[1], w.a[1]] : [w.a[0], w.gate[0], w.a[0], w.gate[1]]))], posts = [];
      for (const q of P.loft.rails) { const X = Math.abs(q[0] - q[2]) > Math.abs(q[1] - q[3]), c = X ? q[1] : q[0], a = Math.min(X ? q[0] : q[1], X ? q[2] : q[3]), b = Math.max(X ? q[0] : q[1], X ? q[2] : q[3]); if (b - a < 1.6) continue;
        const inside = X ? (S.loftAt(P, (a + b) / 2, c + 0.2) ? 1 : -1) : S.loftAt(P, c + 0.2, (a + b) / 2) ? 1 : -1, cc = c + inside * 0.11, marks = new Set(); for (const k of P.areas) { const f = k.rect; if (k.kind === 'aisle') continue; for (const v of X ? [f[0], f[2]] : [f[1], f[3]]) if (v > a + 0.4 && v < b - 0.4 && (X ? c > f[1] - 0.2 && c < f[3] + 0.2 : c > f[0] - 0.2 && c < f[2] + 0.2)) marks.add(r3(v)); }
        const way = (v) => gates.some((t) => (X ? Math.abs(t[1] - c) < 0.4 && v > t[0] - 0.16 && v < t[2] + 0.16 : Math.abs(t[0] - c) < 0.4 && v > t[1] - 0.16 && v < t[3] + 0.16)) || (P.stair && (X ? v > P.stair.rect[0] - 0.2 && v < P.stair.rect[2] + 0.2 && Math.abs(P.stair.rect[1] - c) < 0.5 : v > P.stair.rect[1] - 0.14 && v < P.stair.rect[3] + 0.14)) || (X && P.areas.some((k) => k.kind === 'aisle' && v > k.rect[0] + 0.15 && v < k.rect[2] - 0.15));
        for (const v of marks) { const [x, y] = X ? [v, cc] : [cc, v]; if (way(v) || posts.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.7)) continue; posts.push([x, y]); put(kit('barnframe', 'post', { w: 1.2, d: 0.32, h: r3(under) }), x, y, X ? 0 : PI / 2, 0, { role: 'post' }); } }
    }

    // ---- up to the loft, and what is on it
    if (P.stair && P.stair.rect && P.loft) {
      const s = P.stair.rect, X = wide(s) > deep(s), run = X ? wide(s) : deep(s), wd = X ? deep(s) : wide(s), lnd = P.stair.landing || s, up = P.stair.free ? (P.stair.side === 'right' ? 1 : -1) : X ? (lnd[0] + lnd[2] > s[0] + s[2] ? 1 : -1) : lnd[1] + lnd[3] > s[1] + s[3] ? 1 : -1, ex = Math.max(0, (2.6 - run) / 2); /* (a narrow barn's: its foot a little out into the way, never steeper than can be climbed) */ put(kit('loftkit', 'stair', { w: r3(Math.min(1.12, wd - 0.02)), d: r3(Math.max(2.6, run - 0.02)), h: z }), (s[0] + s[2]) / 2 - (X ? up * ex : 0), (s[1] + s[3]) / 2 - (X ? 0 : up * ex), X ? (up > 0 ? -PI / 2 : PI / 2) : up > 0 ? 0 : PI, 0, { role: 'stairs' });
      // (a rail along both sides of its opening)
      for (const side of [0, 1]) { const c = X ? s[1 + side * 2] : s[side * 2], out = side ? 1 : -1, m = X ? [(s[0] + s[2]) / 2, c + out * 0.07] : [c + out * 0.07, (s[1] + s[3]) / 2]; if (S.loftAt(P, m[0], m[1])) rails(m[0], m[1], run - 0.1, X); }
    }
    function rails(x, y, L0, X, noGate = true, face = 0) { const m = Math.max(1, Math.ceil(L0 / 3.38)), w = L0 / m; for (let i = 0; i < m; i++) { const u = -L0 / 2 + w * (i + 0.5); if (w < 0.5) continue; put(kit('loftkit', !noGate && i === Math.floor(m / 2) && w > 1.3 && w < 2.4 ? 'gate' : 'rail', { w: r3(w - 0.004) }), x + (X ? u : 0), y + (X ? 0 : u), (X ? 0 : PI / 2) + face, z, { role: 'rail' }); } }
    if (P.loft) {
      const l = P.loft, sr = P.stair && P.stair.rect;
      for (const q of l.rails) { const X = Math.abs(q[0] - q[2]) > Math.abs(q[1] - q[3]), c = X ? q[1] : q[0]; let a = Math.min(X ? q[0] : q[1], X ? q[2] : q[3]), b = Math.max(X ? q[0] : q[1], X ? q[2] : q[3]); a = Math.max(a, S.IN + 0.02); b = Math.min(b, (X ? W : D) - S.IN - 0.02);
        const inside = X ? (S.loftAt(P, (a + b) / 2, c + 0.2) ? 1 : -1) : S.loftAt(P, c + 0.2, (a + b) / 2) ? 1 : -1; if (b - a < 0.5) continue; const L0 = b - a, m = (a + b) / 2, cc = c + inside * 0.08; let parts = [[a, b, false]]; if (L0 > 5.5) { const u = m + (L0 > 9 ? L0 * 0.18 : 0); parts = [[a, u - 1, false], [u - 1, u + 1, true], [u + 1, b, false]]; }
        for (const [p, v, gate] of parts) X ? rails((p + v) / 2, cc, v - p, true, !gate) : rails(cc, (p + v) / 2, v - p, false, !gate); }
      void sr; for (const c of l.chutes) put(kit('loftkit', 'hatch', { w: 0.8, d: 0.8, h: 0.12 }), (c[0] + c[2]) / 2, (c[1] + c[3]) / 2, (c[0] + c[2]) / 2 < W / 2 ? PI / 2 : -PI / 2, z - 0.1, { role: 'hatch' }).flat = true;
      if (l.stage) { const q = l.stage.ladder, s = l.stage.rect, X = wide(s) > deep(s), hi = l.stage.z - z, back = X ? s[3] > D - 0.5 : s[2] > W - 0.5, cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2, d = 0.42, a = X ? (back ? 0 : PI) : back ? -PI / 2 : PI / 2, off = X ? [0, back ? q[3] - d / 2 - cy : q[1] + d / 2 - cy] : [back ? q[2] - d / 2 - cx : q[0] + d / 2 - cx, 0]; put(kit('loftkit', 'ladder', { w: 0.55, d, h: r3(Math.min(4.8, hi + 0.85)) }), cx + off[0], cy + off[1], a, z, { role: 'ladder' }); }
      // the rail under the ridge for the hay, its carrier run out over the drive floor
      if (!halls) hay9(l); }
    function hay9(l) {
      const top = h - 0.31, m = Math.ceil((len - 0.3) / 4.9), td = (len - 0.3) / m; for (let i = 0; i < m; i++) put(kit('loftkit', 'track', { w: 0.2, d: r3(td - 0.003), h: 0.36 }), ...at(span / 2, 0.15 + td * (i + 0.5)), turn, top - 0.36, { role: 'track', frame: true });
      const hang = 2.3 + 1.2 * r(); put(kit('loftkit', 'trolley', { h: r3(hang) }), ...at(span / 2, clampY(l, len, acrossX, span)), turn, top - 0.36 + 0.115 - hang, { role: 'trolley', frame: true });
    }

    // ---- the lamps: over the way through, under the loft, and one to each closed room
    const lamp = (x, y, top, drop) => { const p = put(kit('barnframe', 'lamp', { w: 0.4, h: r3(Math.max(0.7, Math.min(2.6, drop))) }), x, y, 0, top - Math.max(0.7, Math.min(2.6, drop)), { role: 'light', frame: true }); return p; };
    const blind = halls && !MB.barnRules.usable(o).length; // (no window: the lamps have it all to do)
    const inside9 = (q, x, y) => x > q[0] - 0.3 && x < q[2] + 0.3 && y > q[1] - 0.3 && y < q[3] + 0.3, hung = [], lampAt = bents.slice(1).map((v) => v - 0.19), kn = o.roof === 'gambrel' ? (span / 2 - gap) * 0.58 : (span / 2 - gap) * 0.46, collar = line(span / 2 - kn - 0.08) - 0.03 - (o.roof === 'flat' ? 0.56 : 0.62), every = Math.max(1, Math.round(5.6 / bd)); if (!washed) for (let i = Math.floor(every / 2); i < nb; i += every) if (lampAt[i] < len - 1 || (halls && nb < 3)) { const u = Math.min(lampAt[i], len - 0.6), up = S.loftAt(P, ...at(span / 2, u)); lamp(...at(span / 2 + 0.0, u), collar + 0.0, up ? 0.7 : halls ? collar - 2.45 : 2.6); if (halls && (span > 8.2 || blind) && !up) for (const g of [0.22, 0.78]) hung.push([span * g, u]); }
    // (a hall wide enough for more: at the feet of the rafters too, from the bent they are bolted to; under a shop's attic, from its joists)
    for (const [s, u] of hung) { const t = line(s) - 0.36; lamp(...at(s, u + 0.09), t, Math.max(0.7, t - 2.5)); }
    if (halls && P.loft) { const f = P.loft.floors[0]; for (const gx of wide(f) > 5 ? [0.27, 0.73] : [0.5]) for (const gy of [0.22, 0.78]) lamp(f[0] + wide(f) * gx, Math.round((f[1] + deep(f) * gy) / 0.6) * 0.6, z - 0.23, 0.7); }
    if (P.loft || halls) for (const a of P.areas) { if (/aisle|walk/.test(a.kind) || (halls && !S.SHUT.test(a.kind))) continue; if (halls) { const f = a.rect, m = Math.max(1, Math.round(wide(f) / 4)), up = a.kind === 'room' && S.loftAt(P, (f[0] + f[2]) / 2, (f[1] + f[3]) / 2); const wc = a.kind === 'room' && P.areas.find((q) => q.kind === 'wc'); for (let i = 0; i < m; i++) if (!wc || !inside9(wc.rect, f[0] + (wide(f) * (i + 0.5)) / m, (f[1] + f[3]) / 2)) lamp(f[0] + (wide(f) * (i + 0.5)) / m, (f[1] + f[3]) / 2, up ? z - 0.23 : 2.33, 0.7); continue; } const f = a.rect, x = (f[0] + f[2]) / 2, y = (f[1] + f[3]) / 2, K = MB.barnRules.AREAS[a.kind] || {}; if (!S.loftAt(P, x, y)) { if (K.walled) lamp(x, y, 2.33, 0.7); continue; } if (a.kind === 'stair' || !K.walled && (deep(f) < 2.5 || r() < 0.35)) continue; lamp(x, Math.round((y - 0.3) / 0.6) * 0.6 + 0.0, z - 0.23, 0.7); }

    // (a washed room's: tubes in sealed housings on its ceiling)
    if (washed) { const tube = L.roll('light', 'works', { kind: ['batten'] }, { w: 1.25 }), m = MB.interiors.footprint(tube), nx = Math.max(1, Math.round(W / 3.4)), ny = Math.max(1, Math.round(D / 3)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) put(tube, (W * (i + 0.5)) / nx, (D * (j + 0.5)) / ny, 0, washed - m.mx[2], { role: 'light', frame: true }); }
    for (const l of o.lean || []) if (l.at) { const n = Math.max(1, Math.round((l.y1 - l.y0) / 6)); for (let i = 0; i < n; i++) lamp(l.side === 'left' ? -1.2 : W + 1.2, l.y0 + ((l.y1 - l.y0) * (i + 0.5)) / n, S.leanAt(l, 1.2) - 0.17, 0.8); }
    if (N.furnish) N.furnish({ o, P, L, S, r, put, kit, look, seed, H, line, one, z, W, D, len, acrossX, posts: washed ? [] : bents.slice(1, -1).map((v) => v - 0.1), way, washed }); // (what stands in it: js/barn-fit.js)

    // ---- the plan as every room's is
    const ways = o.doors.map((d) => ({ wall: d.wall, kind: 'opening', x: d.x, w: r3(d.w - (d.big ? (o.look === 'steel' ? 0.8 : 0.4) : 0)), top: r3(d.h - (d.big ? 0.06 : 0)), big: !!d.big })), areas = [{ id: 'a0', kind: 'barn', room: 0, rect: [0, 0, W, D], finish: { light: { gain: 1 } } }];
    const plan = { room: { W, D, H, recipe: 'bigbox', venue: 'warehouse', place: 'barn', light: o.kind === 'coldstore' ? 'cold-room' : 'barn', seed, industry: true }, rooms: [{ rect: [0, 0, W, D], floorMat: 'soil' }], areas, walls: [], doors: ways, windows: MB.barnRules.usable(o).map((w) => ({ wall: w.wall, a: r3(w.x - w.w / 2), b: r3(w.x + w.w / 2), sill: w.z, head: r3(w.z + w.h) })), pieces: L.pieces.map((p) => { const q = Object.assign({}, p); delete q.wall; return q; }), floor: null, floorMat: 'soil', wall: S.LOOKS[look].wall, accent: null, targets: [], staff: [], leaves: [], shafts: [], cuts: P.areas.filter((a) => a.kind === 'pit').map((a) => a.rect.slice(0, 4)), ceilCuts: [] };
    return { format: 1, o, P, look, frame, seed, H, plan: MB.roomFlat.flat(plan) };
  };
  // the bents of a barn whose big doors are in its long side: a wide bay behind them, posts clear of the leaves and as far as can
  // be of the windows, the bays beside it cut in two where they are long
  function besideDoor(o, way, inset) {
    const c = way.x, W = o.W, ws = o.windows.filter((w) => w.wall === 'front' || w.wall === 'back'), lap = (p) => ws.reduce((s, w) => s + Math.max(0, Math.min(p + 0.12, w.x + w.w / 2) - Math.max(p - 0.12, w.x - w.w / 2)), 0); let best = null;
    for (let k = 0; k <= 30; k++) { const h = way.w / 2 + 0.12 + k * 0.05; if (h > 3.05) break; const l = c - h, q = c + h, cost = lap(l) + lap(q) + k * 0.002; if (!best || cost < best.cost - 1e-9) best = { cost, l: l + 0.1, q: q + 0.1 }; }
    if (best.l - inset < 1.1) best.l = inset; if (W - inset - best.q < 1.1) best.q = W - inset; /* (a door at the corner: no post between) */
    const cut = (a, b) => { if (b - a < 0.01) return []; const n = Math.max(1, Math.ceil((b - a) / 5 - 1e-6)); return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n); }; return [...new Set([...cut(inset, best.l), best.l, ...cut(best.q, W - inset), W - inset])];
  }
  function clampY(l, len, acrossX, span) { const s = l.stage ? (acrossX ? (l.stage.rect[1] + l.stage.rect[3]) / 2 : (l.stage.rect[0] + l.stage.rect[2]) / 2) : len / 2; void span; return s < len / 2 ? Math.min(len * 0.36, s + 5) : Math.max(len * 0.6, s - 6); }
})(typeof window !== 'undefined' ? window : globalThis);
