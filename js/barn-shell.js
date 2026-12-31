/* The walls, roof, floors and loft of a farm building seen from inside: boards, logs or sheet metal, each drawn. Pure: worked
 * out from the numbers saved with the plan (js/barn-inside.js), no rolls but those of its own seed. The outside of the
 * building is js/view3d.js and js/barn-3d.js, untouched; this stands just inside it.
 *   barnShell.make(rec)     { parts: { material key: { pos, nrm, uv } }, doors: [], lights } in three's axes, as js/interiors.js I.shell
 *   barnShell.solids(rec)   what else is walked on or bumped into: the loft, the inner walls. Room frame, 9 numbers a triangle
 *   barnShell.line(o)       (s) => how high the boards of the roof are, s from its side wall
 *   barnShell.loftAt(P, x, y), barnShell.walls(P)
 * rec: { o: the outside (js/barn-rules.js), P: the plan (js/barn-carve.js), look, seed }
 * The frame: x along the front, y into the building, meters, 0 the outer face of the walls.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), S = (MB.barnShell = {}), IN = 0.1, DECK = 0.25, DROP = 0.2;
  S.IN = IN; S.DECK = DECK;
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const over = (a, b, e = 0.01) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1];
  // rects less others
  const less = (list, holes) => { let l = list.map((q) => q.slice()); for (const k of holes) l = l.flatMap((q) => { if (!over(q, k, 0.001)) return [q]; const o = [], y0 = Math.max(q[1], k[1]), y1 = Math.min(q[3], k[3]); if (k[1] > q[1] + 0.001) o.push([q[0], q[1], q[2], k[1]]); if (k[3] < q[3] - 0.001) o.push([q[0], k[3], q[2], q[3]]); if (k[0] > q[0] + 0.001) o.push([q[0], y0, k[0], y1]); if (k[2] < q[2] - 0.001) o.push([k[2], y0, q[2], y1]); return o; }); return l; };
  S.less = less;

  // ---- the colors by look: wall, roof, floor boards, the trim, the bare earth
  const LOOKS = {
    hewn: { wall: '#9a7a58', roof: '#86684a', floor: '#8f7458', part: '#a07e58', trim: '#6e5038', wood: 'oak' },
    gray: { wall: '#a69c8c', roof: '#93897a', floor: '#94897a', part: '#aca190', trim: '#857a6c', wood: 'pine' },
    sawn: { wall: '#cbab7c', roof: '#c4a272', floor: '#b0926a', part: '#d2b283', trim: '#b08a58', wood: 'pine' },
    white: { wall: '#e6e1d4', roof: '#7d6c59', floor: '#8a7862', part: '#e9e5da', trim: '#776552', wood: 'pine' },
    log: { wall: '#b98a52', roof: '#a97c4a', floor: '#a07a50', part: '#bd925c', trim: '#8c6034', wood: 'pine' },
  };
  S.LOOKS = LOOKS;
  const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

  S.rise = (o) => (o.roof === 'flat' ? 0 : (o.ridge === 'x' ? o.D : o.W) * (o.roof === 'gambrel' ? 0.5 : 0.36));
  S.line = (o) => { const span = o.ridge === 'x' ? o.D : o.W, R = S.rise(o), e = o.fh - DROP, X = span / 2; return (s) => { const f = Math.max(0, X - Math.abs(s - X)) / X; if (o.roof === 'flat') return e; return e + (o.roof === 'gambrel' ? (f < 0.42 ? (f / 0.42) * 0.68 : 0.68 + ((f - 0.42) / 0.58) * 0.32) : f) * R; }; };
  S.loftAt = (P, x, y) => !!P.loft && P.loft.floors.some((f) => x > f[0] - 0.01 && x < f[2] + 0.01 && y > f[1] - 0.01 && y < f[3] + 0.01);
  // each wall between two areas once: boards before stall fronts before rails
  S.walls = (P) => { const by = new Map(), rank = { board: 0, stall: 1, rail: 2 }; for (const w of P.walls) { const k = [...w.a, ...w.b].map((v) => v.toFixed(1)).join(), had = by.get(k); if (!had || rank[w.how] < rank[had.how]) by.set(k, Object.assign({}, w, { gate: w.gate || (had && had.gate) || null })); else if (w.gate && !had.gate) had.gate = w.gate; } return [...by.values()]; };
  S.SHUT = /^(room|wc)$/; // (a back room, a toilet: its own ceiling)
  S.topOf = (P, w) => { if (w.stall) return 2.45; const x = (w.a[0] + w.b[0]) / 2, y = (w.a[1] + w.b[1]) / 2, h = Math.abs(w.a[0] - w.b[0]) > 0.1 ? [0, 0.3] : [0.3, 0]; return S.loftAt(P, x + h[0], y + h[1]) || S.loftAt(P, x - h[0], y - h[1]) ? P.loft.z - DECK : 2.45; };
  // a lean-to: how high its roof is `d` out from the barn's wall; the way into it, [from, to] along that wall
  S.PASS = 2.08; S.leanAt = (l, d) => l.at[0] + ((l.at[1] - l.at[0]) * d) / l.w; S.passOf = (rec, l) => { const x = l.side === 'left' ? 0 : rec.o.W, w = rec.P.walls.find((q) => q.how === 'outer' && Math.abs(q.a[0] - x) < 0.1 && q.gate); return w ? w.gate : null; };
  // a window that the way into the lean-to runs into: boarded over
  // how many panes the building draws in a window, across and up (js/view3d.js PANES and its window shader): `pn` as it keeps them there
  S.panes = (w) => { const p = w.pn, h = Math.max(w.w, w.h) >= 2.3 || (w.use || 0) > 0.5 || w.h <= 1.05 ? 1 : 2; return !p ? [1, h] : p[2] === 4 ? [2, 1] : p[2] ? [Math.max(1, p[0]), 2] : [Math.max(1, p[0]), p[0] > 1 || p[1] > 1 ? 2 * Math.max(1, p[1]) : h]; };
  S.gone = (rec, w) => (rec.o.lean || []).some((l) => { const p = l.side === w.wall && l.at && S.passOf(rec, l); return p && w.x + w.w / 2 > p[0] - 0.2 && w.x - w.w / 2 < p[1] + 0.2; });
  // what lies below the floor: the milkers' pit and the gutters behind the cows, [x0, y0, x1, y1, how deep]
  S.PIT = 0.9; S.sunk = (P) => [...P.areas.filter((a) => a.kind === 'pit').map((a) => [...a.rect, S.PIT]), ...(P.gutters || []).map((r) => [...r, 0.2])];
  // the holes in the loft's floor: the stair and the hay drops
  S.holes = (P) => (P.loft ? [...(P.stair && P.stair.rect ? [P.stair.rect] : []), ...P.loft.chutes] : []);

  function kit() {
    const parts = {}, at = (k) => parts[k] || (parts[k] = { pos: [], nrm: [], uv: [] });
    // four corners [x, y, z] of the room, the side it is seen from, and their places on the material
    const quad = (key, a, b, c, d, n, ua, ub, uc, ud) => {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], p = at(key), l = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] >= 0 ? [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]] : [[a, ua], [c, uc], [b, ub], [a, ua], [d, ud], [c, uc]];
      for (const [v, u] of l) { p.pos.push(v[0], v[2], -v[1]); p.nrm.push(n[0], n[2], -n[1]); p.uv.push(u[0], u[1]); }
    };
    // a box, the grain along its longest side
    const box = (key, x0, x1, y0, y1, z0, z1, skip = '') => {
      if (x1 - x0 < 0.002 || y1 - y0 < 0.002 || z1 - z0 < 0.002) return; const L = [x1 - x0, y1 - y0, z1 - z0], ax = L.indexOf(Math.max(...L)), uv = (v, n) => { const o = [0, 1, 2].filter((i) => i !== ax && !n[i]); return n[ax] ? [v[(ax + 1) % 3], v[(ax + 2) % 3]] : [v[ax] * 0.4 /* (the fibre drawn long: a narrow stick shows no rings) */, v[o[0]] + v[ax ? 0 : 1] * 0.37]; };
      const Q = (n, ...c) => quad(key, ...c, n, ...c.map((v) => uv(v, n)));
      if (!skip.includes('l')) Q([-1, 0, 0], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]); if (!skip.includes('r')) Q([1, 0, 0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
      if (!skip.includes('f')) Q([0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); if (!skip.includes('b')) Q([0, 1, 0], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
      if (!skip.includes('d')) Q([0, 0, -1], [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]); if (!skip.includes('u')) Q([0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    };
    // a board on edge between two points, `n` the way its broad face looks, w wide, t thick
    const bar = (key, a, b, n, w, t) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, u = d.map((v) => v / L), s = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], P = (e, i, j) => [0, 1, 2].map((k) => (e ? b : a)[k] + s[k] * i * w / 2 + n[k] * j * t); quad(key, P(0, -1, 1), P(1, -1, 1), P(1, 1, 1), P(0, 1, 1), n, [0, 0], [L, 0], [L, w], [0, w]); for (const i of [-1, 1]) quad(key, P(0, i, 0), P(1, i, 0), P(1, i, 1), P(0, i, 1), s.map((v) => v * i), [0, 0], [L, 0], [L, t], [0, t]); for (const e of [0, 1]) quad(key, P(e, -1, 0), P(e, 1, 0), P(e, 1, 1), P(e, -1, 1), u.map((v) => (e ? v : -v)), [0, 0], [w, 0], [w, t], [0, t]); };
    return { parts, quad, box, bar };
  }

  S.kit = kit;
  // a drain in a floor: a cast frame, its slots
  S.drain = ({ box, quad }, cx, cy, z, s = 0.16) => { box('floor:stainless#b4b8ba', cx - s, cx + s, cy - s, cy + s, z - 0.01, z + 0.004, 'd'); for (let i = 0; i < 7; i++) { const y = cy - s + 0.045 + (i * (2 * s - 0.09)) / 6; for (const g of [-1, 1]) { const a = cx + (g < 0 ? -s + 0.03 : 0.012), b = cx + (g < 0 ? -0.012 : s - 0.03); quad('floor:iron#141414', [a, y - 0.007, z + 0.0048], [b, y - 0.007, z + 0.0048], [b, y + 0.007, z + 0.0048], [a, y + 0.007, z + 0.0048], [0, 0, 1], [0, 0], [1, 0], [1, 1], [0, 1]); } } };

  // the lamps that have to light what no window does: all of a hall without windows, a toilet's stall, a shop's attic (elsewhere daylight does it)
  S.lampsOn = (rec, plan) => {
    const Q = MB.barnRules, blind = Q.ROOMS[rec.o.kind] || rec.o.kind === 'shed' ? !S.WASHED[rec.o.kind] && !Q.usable(rec.o).length : false, wc = rec.P.areas.filter((a) => a.kind === 'wc').map((a) => a.rect);
    for (const p of plan.pieces) { if (p.family !== 'barnframe' || p.spec.kind !== 'lamp') continue; const own = wc.find((q) => p.x > q[0] && p.x < q[2] && p.y > q[1] && p.y < q[3]); const attic = rec.o.kind === 'barnshop' && rec.P.loft && p.z0 > rec.P.loft.z; if (!blind && !own && !attic) continue; plan.shell.lights.push({ at: [p.x, p.z0 + 0.12, -p.y], panel: true, color: 0xffeacb, power: own ? 0.7 : attic ? 2 : 2.4, range: own ? 3 : 9, zone: 0, own: own ? [own[0], -own[3], own[2], -own[1]] : undefined, spot: { dir: [0, -1, 0], angle: 1.45, pen: 0.6, spill: 0.55 } }); }
  };
  S.make = (rec) => {
    if (S.WASHED && S.WASHED[rec.o.kind]) return S.room(rec); // (js/barn-rooms.js)
    const { o, P } = rec, { W, D } = o, k = kit(), { quad, box, bar } = k, r = rng((rec.seed | 0) + 991), of = LOOKS[rec.look] || LOOKS.hewn, aged = rec.frame && rec.frame !== rec.look && LOOKS[rec.frame], look = aged ? { ...of, roof: shade(aged.roof, 0.82), floor: shade(aged.floor, 0.9), trim: shade(aged.trim, 0.9) } : of, steel = o.look === 'steel', cast = o.kind === 'cane' && !steel /* (an Okinawan cane shed's walls: poured concrete) */, logs = rec.look === 'log', line = S.line(o), acrossX = o.ridge !== 'x';
    const tones = (hex, n = 5, e = 0.2) => Array.from({ length: n }, (_, i) => `floor:${look.wood}${shade(hex, 1 - e / 2 + (e * i) / (n - 1))}`), pick = (l) => l[Math.floor(r() * l.length)], solid = (m, hex, q = 1) => `floor:${m}${shade(hex, q)}`;
    const wallK = tones(look.wall), roofK = tones(look.roof), floorK = tones(look.floor, 5, 0.26), partK = tones(look.part), partKs = partK, trimK = `floor:${look.wood}${look.trim}`, gapK = `floor:${look.wood}${shade(look.wall, 0.3)}`, iron = 'floor:iron#3a3734', tin = ['#b9bec0', '#b1b7ba', '#c0c4c5'].map((c) => 'floor:galvanized' + c);
    const U = () => r() * 3;

    // ---- the four walls
    const lf9 = steel && MB.barnRules && MB.barnRules.leaf(o);
    const WALLS = { front: { L: W, n: [0, 1, 0], at: (u, d, z) => [u, d, z] }, back: { L: W, n: [0, -1, 0], at: (u, d, z) => [u, D - d, z] }, left: { L: D, n: [1, 0, 0], at: (u, d, z) => [d, u, z] }, right: { L: D, n: [-1, 0, 0], at: (u, d, z) => [W - d, u, z] } };
    const holesOf = (s) => [...o.doors.filter((d) => d.wall === s).map((d) => { const w = d.w - (d.big ? (steel ? 0.8 : 0.4) : 0); return { a: d.x - w / 2, b: d.x + w / 2, z0: -1, z1: d.h - (d.big ? 0.06 : 0), door: d }; }), ...(MB.barnRules ? MB.barnRules.usable(o) : o.windows).filter((w) => w.wall === s && !S.gone(rec, w)).map((w) => ({ a: w.x - w.w / 2, b: w.x + w.w / 2, z0: w.z, z1: w.z + w.h, win: w })), ...(o.lean || []).filter((l) => l.side === s && l.at).map((l) => S.passOf(rec, l)).filter(Boolean).map((p) => ({ a: p[0], b: p[1], z0: -1, z1: S.PASS, door: { pass: true } }))];
    // (what is left of an upright strip once its openings are out: [z0, z1] each)
    const clear = (hs, a, b, top) => { let l = [[0, top]]; for (const h of hs) if (h.a < b - 0.004 && h.b > a + 0.004) l = l.flatMap(([p, q]) => [[p, Math.min(q, h.z0)], [Math.max(p, h.z1), q]].filter(([u, v]) => v - u > 0.01)); return l; };
    for (const s in WALLS) {
      const w = WALLS[s], gable = o.roof !== 'flat' && (s === 'front' || s === 'back') === acrossX, topAt = (u) => (gable ? line(u) : line(IN)), hs = holesOf(s), holes9 = hs, cutsAt = (list) => [...new Set([...list, ...hs.flatMap((h) => [h.a, h.b])].map((v) => +v.toFixed(3)))].filter((v) => v > IN - 0.001 && v < w.L - IN + 0.001).sort((a, b) => a - b);
      const strip = (key, a, b, z0, top, d) => { const q = (u, z) => w.at(u, d, z), ta = top == null ? topAt(a) : top, tb = top == null ? topAt(b) : top, v = U(); quad(key, q(a, z0), q(b, z0), q(b, tb), q(a, ta), w.n, [z0, a + v], [z0, b + v], [tb, b + v], [ta, a + v]); };
      // (the dark behind the boards, seen between them)
      const knee = gable && o.roof === 'gambrel' ? [w.L * 0.21, w.L * 0.79] : [], coarse = cutsAt([IN, w.L - IN, ...(gable ? [w.L / 2, ...knee] : []), ...Array.from({ length: Math.floor(w.L / 2) }, (_, i) => i * 2 + 1)]);
      for (let i = 0; i + 1 < coarse.length; i++) for (const [p, q] of clear(hs, coarse[i], coarse[i + 1], 99)) strip(steel ? tin[0] : cast ? 'floor:concrete#c6c1b4' : gapK, coarse[i], coarse[i + 1], p, q > 90 ? null : q, IN - (steel || cast ? 0 : 0.012));
      if (steel) { // (sheet metal: its ribs, every quarter meter)
        for (let u = IN + 0.1; u < w.L - IN; u += 0.25) for (const [p, q] of clear(lf9 && s === 'front' ? [...hs, { a: lf9.x - lf9.w / 2 - 0.12, b: lf9.x + lf9.w / 2 + 0.12, z0: -1, z1: lf9.h + 0.1 }] : hs, u - 0.03, u + 0.03, topAt(u) - 0.03)) { const a = w.at(u - 0.03, IN, p), b = w.at(u + 0.03, IN + 0.022, q); box(pick(tin), Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), p, q, 'd'); }
      } else if (cast) { // (the joints of its forms, a course to a lift)
        for (let z = 0.9; z < topAt(IN) - 0.3; z += 0.9) for (let i = 0; i + 1 < coarse.length; i++) for (const [p, q] of clear(hs, coarse[i], coarse[i + 1], 99)) if (z > p + 0.02 && z < q - 0.02) strip('floor:concrete#a29d91', coarse[i], coarse[i + 1], z - 0.004, z + 0.004, IN + 0.0008);
      } else if (logs) { // (round logs up to the eave, chinked; boards over them in the gable)
        const lf = s === 'front' && MB.barnRules && MB.barnRules.leaf(o), hs = lf ? [...holes9, { a: lf.x - lf.w / 2 - 0.04, b: lf.x + lf.w / 2 + 0.04, z0: -1, z1: lf.h - 0.02 }] : holes9, /* (no logs behind the big doors) */ e = line(IN) - 0.02, h = 0.25, n = Math.ceil(e / h), us = cutsAt([IN, w.L - IN, ...(lf ? [lf.x - lf.w / 2 - 0.04, lf.x + lf.w / 2 + 0.04] : [])]), chink = 'floor:concrete#c9bda4';
        for (let j = 0; j < n; j++) { const z0 = j * h, z1 = Math.min(e, z0 + h), key = pick(wallK), v = U(), runs = []; let from = null; for (let i = 0; i + 1 < us.length; i++) { const free = !hs.some((q) => q.a < us[i + 1] - 0.004 && q.b > us[i] + 0.004 && q.z0 < z1 - 0.03 && q.z1 > z0 + 0.03); if (free && from == null) from = us[i]; if (!free && from != null) { runs.push([from, us[i]]); from = null; } } if (from != null) runs.push([from, us[us.length - 1]]);
          for (const q of hs) for (const [p9, q9] of [[z0, Math.min(z1, q.z0)], [Math.max(z0, q.z1), z1]]) if (q9 - p9 > 0.005 && q.z0 < z1 - 0.03 && q.z1 > z0 + 0.03) quad(key, w.at(Math.max(IN, q.a), IN + 0.02, p9), w.at(Math.min(w.L - IN, q.b), IN + 0.02, p9), w.at(Math.min(w.L - IN, q.b), IN + 0.02, q9), w.at(Math.max(IN, q.a), IN + 0.02, q9), w.n, [q.a, p9], [q.b, p9], [q.b, q9], [q.a, q9]);
          for (const [a, b] of runs) { const m = 6, zc = (z0 + z1) / 2, R = 0.125, pt = (i) => { const t = -1.25 + (2.5 * i) / m; return [IN - 0.03 + (Math.cos(t) - Math.cos(1.25)) * R * 1.15, zc + (Math.sin(t) / Math.sin(1.25)) * (z1 - z0) * 0.46, t]; }; for (let i = 0; i < m; i++) { const A = pt(i), B = pt(i + 1), t = (A[2] + B[2]) / 2, nn = [w.n[0] * Math.cos(t), w.n[1] * Math.cos(t), Math.sin(t)]; quad(key, w.at(a, A[0], A[1]), w.at(b, A[0], A[1]), w.at(b, B[0], B[1]), w.at(a, B[0], B[1]), nn, [a + v, A[1]], [b + v, A[1]], [b + v, B[1]], [a + v, B[1]]); } const c0 = z1 - (z1 - z0) * 0.07; quad(chink, w.at(a, IN - 0.004, c0), w.at(b, IN - 0.004, c0), w.at(b, IN - 0.004, z1 + (z1 - z0) * 0.07), w.at(a, IN - 0.004, z1 + (z1 - z0) * 0.07), w.n, [a, 0], [b, 0], [b, 0.05], [a, 0.05]); } }
        if (gable) boards(cutsAt(row(IN, w.L - IN, 0.2)), e);
      } else boards(cutsAt(row(IN, w.L - IN, 0.2, [...(gable ? [w.L / 2, ...knee] : [])])), 0);
      function row(a, b, q, more = []) { const l = [a, ...more]; let u = a; while (u < b - 0.12) { u += q * (0.8 + 0.4 * r()); if (u < b - 0.08) l.push(u); } l.push(b); return l.sort((x, y) => x - y); }
      function boards(us, z9) { let key = pick(wallK); for (let i = 0; i + 1 < us.length; i++) { const a = us[i], b = us[i + 1]; key = pick(wallK); if (b - a < 0.02) continue; for (const [p, q] of clear(hs, a, b, 99)) if (q > z9) { const g0 = 0.0035; strip(key, a + g0, b - g0, Math.max(p, z9), q > 90 ? null : q, IN); } } }
      // the openings: their depth, a casing of boards round them, the windows' sash and glass
      for (const h of hs) {
        const { a, b } = h, z0 = Math.max(0, h.z0), z1 = h.z1, B = (key, u0, u1, d0, d1, p, q) => { const A = w.at(u0, d0, p), C = w.at(u1, d1, q); box(key, Math.min(A[0], C[0]), Math.max(A[0], C[0]), Math.min(A[1], C[1]), Math.max(A[1], C[1]), p, q); }, c = 0.1, j = 0.02, d1 = logs ? IN + 0.085 : IN + 0.025;
        B(trimK, a - c, a + j, h.door ? -0.03 : 0.0, d1, z0 - (h.win ? c : 0), z1 + c); B(trimK, b - j, b + c, h.door ? -0.03 : 0.0, d1, z0 - (h.win ? c : 0), z1 + c); B(trimK, a + j, b - j, h.door ? -0.03 : 0.0, d1, z1 - j, z1 + c);
        if (h.win) {
          B(trimK, a + j, b - j, 0, d1, z0 - c, z0 + j); B(trimK, a - c - 0.03, b + c + 0.03, IN, d1 + 0.05, z0 - 0.005, z0 + 0.022);
          const wk = `floor:${look.wood}#e4dfd2`, m = 0.045, x0 = a + j, x1 = b - j, y0 = z0 + 0.022, y1 = z1 - j, e0 = 0.035, e1 = 0.07; B(wk, x0, x0 + m, e0, e1, y0, y1); B(wk, x1 - m, x1, e0, e1, y0, y1); B(wk, x0 + m, x1 - m, e0, e1, y0, y0 + m); B(wk, x0 + m, x1 - m, e0, e1, y1 - m, y1);
          const [nx9, ny9] = h.win.pane || o.pane || [3, 2]; for (let i = 1; i < nx9; i++) { const u = x0 + ((x1 - x0) * i) / nx9; B(wk, u - 0.011, u + 0.011, e0 + 0.006, e1 - 0.006, y0 + m, y1 - m); } for (let i = 1; i < ny9; i++) { const zm = y0 + ((y1 - y0) * i) / ny9, t = i * 2 === ny9 && h.win.h > 1.05 ? 0.024 : 0.0115; B(wk, x0 + m, x1 - m, e0 + 0.004, e1 - 0.004, zm - t, zm + t); }
          quad('glass', w.at(x0 + m, 0.052, y0 + m), w.at(x1 - m, 0.052, y0 + m), w.at(x1 - m, 0.052, y1 - m), w.at(x0 + m, 0.052, y1 - m), w.n, [0, 0], [1, 0], [1, 1], [0, 1]);
        }
      }
      // the hay door high in the gable: two leaves shut, ledges and a brace on each, its strap hinges
      if (gable && !steel && P.loft) {
        const h = MB.barnRules.hayDoor(o.fh, S.rise(o), w.L, o.look === 'west'), u = w.L / 2, B = (key, u0, u1, d0, d1, p, q) => { const A = w.at(u0, d0, p), C = w.at(u1, d1, q); box(key, Math.min(A[0], C[0]), Math.max(A[0], C[0]), Math.min(A[1], C[1]), Math.max(A[1], C[1]), p, q); }, d = IN + 0.004, z0 = h.sill, z1 = h.sill + h.h, x0 = u - h.w / 2, x1 = u + h.w / 2;
        for (const [p, q] of [[x0 - 0.1, x0], [x1, x1 + 0.1]]) B(trimK, p, q, d, d + 0.05, z0 - 0.1, z1 + 0.1); B(trimK, x0, x1, d, d + 0.05, z1, z1 + 0.1); B(trimK, x0, x1, d, d + 0.06, z0 - 0.1, z0);
        for (const g9 of [-1, 1]) { const p = g9 < 0 ? x0 + 0.006 : u + 0.006, q = g9 < 0 ? u - 0.006 : x1 - 0.006, n = Math.max(3, Math.round((q - p) / 0.17)); for (let i = 0; i < n; i++) B(pick(partK), p + ((q - p) * i) / n + 0.003, p + ((q - p) * (i + 1)) / n - 0.003, d, d + 0.014, z0 + 0.008, z1 - 0.008); for (const z of [z0 + 0.2, z1 - 0.3]) { B(trimK, p + 0.02, q - 0.02, d + 0.014, d + 0.04, z, z + 0.13); const x = g9 < 0 ? p + 0.01 : q - 0.41; B(iron, x, x + 0.4, d + 0.04, d + 0.047, z + 0.045, z + 0.08); } const A = w.at(g9 < 0 ? p + 0.08 : q - 0.08, d + 0.014, z0 + 0.35), C = w.at(g9 < 0 ? q - 0.08 : p + 0.08, d + 0.014, z1 - 0.32); bar(trimK, A, C, w.n, 0.12, 0.024); }
        B(iron, u - 0.24, u + 0.24, d + 0.043, d + 0.056, (z0 + z1) / 2 - 0.02, (z0 + z1) / 2 + 0.02);
      }
    }

    // ---- the backs of the big doors by the road, always shut, round the everyday door in them (js/barn-rules.js Q.leaf): two leaves
    // of boards on ledges and braces
    const lf = MB.barnRules && MB.barnRules.leaf(o); if (lf) {
      const trimK = steel ? 'floor:powder#7d8386' : `floor:${look.wood}${look.trim}`, partK = steel ? tin : partKs;
      const w = WALLS.front, d = IN, dr = o.doors[0], hole = [dr.x - dr.w / 2 - 0.1, dr.x + dr.w / 2 + 0.1, dr.h + 0.1], B = (key, u0, u1, d0, d1, p, q) => { const A = w.at(u0, d0, p), C = w.at(u1, d1, q); box(key, A[0], C[0], Math.min(A[1], C[1]), Math.max(A[1], C[1]), p, q); }, round = (key, u0, u1, d0, d1, p, q) => { if (p >= hole[2] || u1 <= hole[0] || u0 >= hole[1]) return B(key, u0, u1, d0, d1, p, q); B(key, u0, Math.max(u0, hole[0]), d0, d1, p, q); B(key, Math.min(u1, hole[1]), u1, d0, d1, p, q); if (q > hole[2]) B(key, Math.max(u0, hole[0]), Math.min(u1, hole[1]), d0, d1, hole[2], q); };
      for (const g9 of [-1, 1]) { const u = lf.x + g9 * (lf.w / 2 + 0.04); B(trimK, u - 0.07, u + 0.07, d - 0.01, d + (logs ? 0.11 : 0.03), 0, lf.h + 0.02); } B(trimK, lf.x - lf.w / 2 - 0.11, lf.x + lf.w / 2 + 0.11, d - 0.01, d + (logs ? 0.12 : 0.04), lf.h - 0.07, lf.h + 0.1); const zt = lf.h - 0.06, za = 0.3, zb = hole[2] + 0.1, zc = zt - 0.3; for (const g9 of [-1, 1]) {
        const p = g9 < 0 ? lf.x - lf.w / 2 : lf.x + 0.007, q = g9 < 0 ? lf.x - 0.007 : lf.x + lf.w / 2, n = Math.round((q - p) / 0.19); for (let i = 0; i < n; i++) round(pick(partK), p + ((q - p) * i) / n + 0.003, p + ((q - p) * (i + 1)) / n - 0.003, d - 0.004, d + 0.016, 0.03, zt);
        for (const z of [za, zb, zc]) round(trimK, p + 0.13, q - 0.13, d + 0.015, d + 0.042, z, z + 0.15); for (const [a, b] of [[p, p + 0.13], [q - 0.13, q]]) round(trimK, a, b, d + 0.015, d + 0.042, 0.03, zt);
        const u0 = p + 0.2, u1 = q - 0.2, up = g9 < 0; bar(trimK, w.at(up ? u0 : u1, d + 0.016, zb + 0.15), w.at(up ? u1 : u0, d + 0.016, zc), w.n, 0.13, 0.024); const v0 = up ? p + 0.2 : hole[1] + 0.1, v1 = up ? hole[0] - 0.1 : q - 0.2; if (v1 - v0 > 0.5) bar(trimK, w.at(up ? v0 : v1, d + 0.016, za + 0.15), w.at(up ? v1 : v0, d + 0.016, zb), w.n, 0.13, 0.024);
        for (const z of [zb, zc]) for (const x of [p + 0.05, q - 0.09]) B(iron, x, x + 0.04, d + 0.04, d + 0.05, z + 0.055, z + 0.095);
      }
    }

    // ---- the underside of the roof: boards along the building, or sheet metal down the slope
    if (o.roof !== 'flat') {
      const span = acrossX ? W : D, len = acrossX ? D : W, at = (s, l, z) => (acrossX ? [s, l, z] : [l, s, z]), ks = o.roof === 'gambrel' ? [IN, span * 0.21, span / 2] : [IN, span / 2];
      for (const side of [0, 1]) for (let j = 0; j + 1 < ks.length; j++) {
        const s0 = ks[j], s1 = ks[j + 1], X = (s) => (side ? span - s : s), z0 = line(s0), z1 = line(s1), L = Math.hypot(s1 - s0, z1 - z0), c = (s1 - s0) / L, q = (z1 - z0) / L, na = [q * (side ? -1 : 1), 0, -c], n = acrossX ? na : [0, na[0], na[2]], pt = (t, l, d = 0) => at(X(s0 + t * c + q * d), l, z0 + t * q - c * d);
        const sheet = (key, t0, t1, l0, l1, d, v) => quad(key, pt(t0, l0, d), pt(t0, l1, d), pt(t1, l1, d), pt(t1, l0, d), n, [l0 + v, t0], [l1 + v, t0], [l1 + v, t1], [l0 + v, t1]);
        if (steel) { for (let l = IN; l < len - IN; l += 1) { const l1 = Math.min(len - IN, l + 1); quad(pick(tin), pt(0, l), pt(0, l1), pt(L, l1), pt(L, l), n, [0, l], [0, l1], [L, l1], [L, l]); for (const e of [0.2, 0.45, 0.7, 0.95]) if (l + e < l1) bar(tin[0], pt(0, l + e), pt(L, l + e), n, 0.05, 0.02); } continue; }
        sheet(gapK, 0, L, IN, len - IN, 0, 0); const rows = Math.max(1, Math.round(L / 0.2)); for (let i = 0; i < rows; i++) { const t0 = (L * i) / rows + 0.0035, t1 = (L * (i + 1)) / rows - 0.0035; let l = IN; const first = 1.2 + 2.4 * r(); for (let m = 0; l < len - IN - 0.01; m++) { let e = m ? l + 3.6 : l + first; if (e > len - IN - 0.6) e = len - IN; sheet(pick(roofK), t0, t1, l + 0.002, e - 0.002, 0.012, U()); l = e; } }
      }
    }

    // (a flat roof: boards laid over the joists; sheet metal, its ribs)
    else {
      const z = line(IN), ds = [0, 0, -1], up = (key, x0, x1, y0, y1, d, v) => quad(key, [x0, y0, z - d], [x1, y0, z - d], [x1, y1, z - d], [x0, y1, z - d], ds, [x0 + v, y0], [x1 + v, y0], [x1 + v, y1], [x0 + v, y1]);
      if (steel) { up(tin[0], IN, W - IN, IN, D - IN, 0, 0); for (let y = IN + 0.1; y < D - IN - 0.03; y += 0.25) box(pick(tin), IN, W - IN, y - 0.03, y + 0.03, z - 0.022, z, 'u'); }
      else { up(gapK, IN, W - IN, IN, D - IN, 0, 0); const rows = Math.round((D - 2 * IN) / 0.2), g = (D - 2 * IN) / rows; for (let i = 0; i < rows; i++) { let x = IN; const first = 1.2 + 2.4 * r(); for (let m = 0; x < W - IN - 0.01; m++) { let e = m ? x + 3.6 : x + first; if (e > W - IN - 0.6) e = W - IN; up(pick(roofK), x + 0.002, e - 0.002, IN + g * i + 0.0035, IN + g * (i + 1) - 0.0035, 0.012, U()); x = e; } } }
    }

    // ---- the floors
    const planks = (rects, z, along, keys, q = 0.22, under = true) => { for (const f of rects) { if (under) quad(gapK, [f[0], f[1], z - 0.006], [f[2], f[1], z - 0.006], [f[2], f[3], z - 0.006], [f[0], f[3], z - 0.006], [0, 0, 1], [0, 0], [1, 0], [1, 1], [0, 1]); const X = along === 'x', s0 = X ? f[1] : f[0], s1 = X ? f[3] : f[2], l0 = X ? f[0] : f[1], l1 = X ? f[2] : f[3], n = Math.max(1, Math.round((s1 - s0) / q)); for (let i = 0; i < n; i++) { const a = s0 + ((s1 - s0) * i) / n + 0.003, b = s0 + ((s1 - s0) * (i + 1)) / n - 0.003; let l = l0; const first = 1.4 + 2.2 * r(); for (let m = 0; l < l1 - 0.01; m++) { let e = m ? l + 3.6 : l + first; if (e > l1 - 0.6) e = l1; const v = U(), c = X ? [[l + 0.0015, a], [e - 0.0015, a], [e - 0.0015, b], [l + 0.0015, b]] : [[a, l + 0.0015], [b, l + 0.0015], [b, e - 0.0015], [a, e - 0.0015]], t = (p) => (X ? [p[0] + v, p[1]] : [p[1] + v, p[0]]); quad(pick(keys), ...c.map((p) => [p[0], p[1], z]), [0, 0, 1], ...c.map(t)); l = e; } } } };
    const flat = (key, f, z, down) => quad(key, [f[0], f[1], z], [f[2], f[1], z], [f[2], f[3], z], [f[0], f[3], z], [0, 0, down ? -1 : 1], [f[0], f[1]], [f[2], f[1]], [f[2], f[3]], [f[0], f[3]]);
    const cows9 = o.kind === 'dairybarn', slab = steel || cows9 || /^(cane|rice|packing|teaworks|oldrice)$/.test(o.kind) || rec.look === 'white' || rec.look === 'sawn', sunk = S.sunk(P), concrete = 'floor:concrete' + (rec.look === 'white' ? '#b9b4a8' : '#aca79c'), dirt = 'floor:soil#8d7657', woody = /^(stand|barnshop|office)$/.test(o.kind), BAY = /^(machine|shop|store|plows|seedling)$/, EARTH = new Set(cows9 ? ['straw', 'calves'] : ['box', 'pen', 'tie', 'calves', 'calving', 'cows', 'wagon', 'gear', 'haybay']);
    for (const q of less([[0, 0, W, D]], sunk)) flat(slab ? concrete : dirt, q, -0.014);
    // (the pit: poured walls, a washed floor with its drain; the gutters: the wet dark under their grates)
    for (const [x0, y0, x1, y1, d] of sunk) {
      const pit = d > 0.5, key = pit ? 'floor:concrete#c2c1b8' : 'floor:concrete#5b5850', wl = (a, b, n) => quad(key, [...a, -d], [...b, -d], [...b, 0], [...a, 0], n, [a[0] + a[1], 0], [b[0] + b[1], 0], [b[0] + b[1], d], [a[0] + a[1], d]); wl([x0, y0], [x1, y0], [0, 1, 0]); wl([x0, y1], [x1, y1], [0, -1, 0]); wl([x0, y0], [x0, y1], [1, 0, 0]); wl([x1, y0], [x1, y1], [-1, 0, 0]);
      flat(pit ? 'floor:concrete#a5a39a' : 'floor:concrete#46433c', [x0, y0, x1, y1], -d); if (!pit) continue;
      const cx = (x0 + x1) / 2, cv = 0.06; for (const [a, b, c, e, n] of [[x0, y0, x0, y1, [1, 0]], [x1, y0, x1, y1, [-1, 0]]]) quad('floor:concrete#a5a39a', [a, b, -d + cv], [c, e, -d + cv], [c + n[0] * cv, e, -d + 0.0005], [a + n[0] * cv, b, -d + 0.0005], [n[0] * 0.7, 0, 0.7], [b, 0], [e, 0], [e, 0.09], [b, 0.09]); S.drain(k, cx, y1 - 0.7, -d); box('floor:concrete#d8b23c', x0 - 0.05, x0 + 0.004, y0, y1, -0.03, 0.0025, 'l'); box('floor:concrete#d8b23c', x1 - 0.004, x1 + 0.05, y0, y1, -0.03, 0.0025, 'r');
    }
    for (const l of o.lean || []) flat(dirt, l.side === 'left' ? [-l.w + 0.05, l.y0 + 0.05, 0, l.y1 - 0.05] : [W, l.y0 + 0.05, W + l.w - 0.05, l.y1 - 0.05], 0);
    const done = []; for (const a of P.areas) { const f = a.rect.slice(), rest = less([[Math.max(0, f[0]), Math.max(0, f[1]), Math.min(W, f[2]), Math.min(D, f[3])]], [...done, ...sunk]); done.push(f); for (const q of rest) if (q[2] - q[0] > 0.02 && q[3] - q[1] > 0.02) {
      if (BAY.test(a.kind)) { const hard = slab || /shop|store/.test(a.kind); flat(hard ? concrete : 'floor:soil#8d7657', q, 0); if (hard) flat('floor:concrete#6f6b62', [q[0], (q[1] + q[3]) / 2 - 0.006, q[2], (q[1] + q[3]) / 2 + 0.006], 0.0012); }
      else if (woody && a.kind === 'floor') planks([q], 0, 'x', floorK, 0.16);
      else if (a.kind === 'wc' && slab && !woody) flat(concrete, q, 0);
      else if (EARTH.has(a.kind)) flat(a.kind === 'haybay' || a.kind === 'gear' || a.kind === 'wagon' ? (slab ? concrete : dirt) : 'floor:soil#a08a62', q, 0);
      else if ((cows9 && /cows|parlor|holding|pit/.test(a.kind)) || a.kind === 'aisle' || a.kind === 'walk' || a.kind === 'floor' || a.kind === 'stair' || a.kind === 'wash') { if (slab || a.kind === 'wash' || o.kind === 'potting') { flat(concrete, q, 0); if (a.kind !== 'stair') for (let y = q[1] + 3; y < q[3] - 0.5; y += 3) flat('floor:concrete#6f6b62', [q[0], y - 0.006, q[2], y + 0.006], 0.0012); } else planks([q], 0, a.kind === 'stair' ? 'y' : deep(q) > wide(q) ? 'x' : 'y', floorK, 0.27); }
      else planks([q], 0, wide(q) > deep(q) ? 'x' : 'y', floorK, 0.18);
    } }

    // ---- the walls between the rooms: boards on both sides of their studs, a cap, a door frame and its door standing open
    for (const w of S.walls(P)) {
      if (w.how !== 'board') continue; const X = Math.abs(w.a[0] - w.b[0]) > Math.abs(w.a[1] - w.b[1]), c = X ? w.a[1] : w.a[0], u0 = Math.max(IN, Math.min(X ? w.a[0] : w.a[1], X ? w.b[0] : w.b[1])), u1 = Math.min((X ? W : D) - IN, Math.max(X ? w.a[0] : w.a[1], X ? w.b[0] : w.b[1])), top = S.topOf(P, w), t = 0.045, B = (key, a, b, d0, d1, p, q, sk) => (X ? box(key, a, b, c + d0, c + d1, p, q, sk) : box(key, c + d0, c + d1, a, b, p, q, sk));
      const gate = w.gate, runs = gate ? [[u0, gate[0], 0], [gate[1], u1, 0], [gate[0], gate[1], 2.08]] : [[u0, u1, 0]];
      for (const [a, b, z0] of runs) { if (b - a < 0.03) continue; const n = Math.max(1, Math.round((b - a) / 0.19)); B(gapK, a, b, -t + 0.0025, t - 0.0025, z0, top - 0.004); for (const g9 of [-1, 1]) for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n + 0.003, q = a + ((b - a) * (i + 1)) / n - 0.003; B(pick(partK), p, q, g9 < 0 ? -t : t - 0.014, g9 < 0 ? -t + 0.014 : t, z0, top, 'd'); } }
      if (top < 2.5) B(trimK, u0, u1, -t - 0.025, t + 0.025, top, top + 0.045); B(trimK, u0, gate ? gate[0] : u1, -t - 0.016, t + 0.016, 0, 0.12); if (gate) B(trimK, gate[1], u1, -t - 0.016, t + 0.016, 0, 0.12);
      if (gate) { for (const [a, b] of [[gate[0] - 0.09, gate[0] + 0.012], [gate[1] - 0.012, gate[1] + 0.09]]) B(trimK, a, b, -t - 0.02, t + 0.02, 0, 2.17); B(trimK, gate[0] + 0.012, gate[1] - 0.012, -t - 0.02, t + 0.02, 2.07, 2.17); }
      if (top > 2.9) for (const [a, b] of runs.filter((q) => !q[2])) for (const g9 of [-1, 1]) B(trimK, a, b, g9 < 0 ? -t - 0.028 : t - 0.002, g9 < 0 ? -t + 0.002 : t + 0.028, 2.3, 2.43);
      // (posts at its ends, where it stops at a way)
      for (const e of [u0, u1]) if (e > IN + 0.05 && e < (X ? W : D) - IN - 0.05) B(trimK, e - 0.06, e + 0.06, -0.06, 0.06, 0, top);
    }
    // (bare boards braced: two rails and the braces between them)
    for (const q of P.braces || []) { const f = q.c + q.s * 0.044, n = q.X ? [0, q.s, 0] : [q.s, 0, 0], at = (u, z) => (q.X ? [u, f, z] : [f, u, z]), m = Math.max(1, Math.round((q.b - q.a) / 1.7)), hi9 = 1.22; for (const z of [hi9, 2.36]) if (z < 2 || !(S.topOf(P, { a: q.X ? [q.a, q.c] : [q.c, q.a], b: q.X ? [q.b, q.c] : [q.c, q.b] }) > 2.9)) bar(trimK, at(q.a, z === hi9 ? z : 2.26), at(q.b, z === hi9 ? z : 2.26), n, 0.13, 0.028); for (let i = 0; i < m; i++) { const a = q.a + ((q.b - q.a) * i) / m, b = q.a + ((q.b - q.a) * (i + 1)) / m, up = i % 2 === 0; bar(trimK, at(a + 0.05, up ? 0.17 : 1.13), at(b - 0.05, up ? 1.13 : 0.17), n, 0.12, 0.024); } }
    // (a walled room with no loft over it has its own ceiling of boards)
    for (const a of P.areas) { const K = MB.barnRules.AREAS[a.kind], own = S.SHUT.test(a.kind); if (!own && (!K || !K.walled) || (a.kind !== 'wc' && S.loftAt(P, (a.rect[0] + a.rect[2]) / 2, (a.rect[1] + a.rect[3]) / 2))) continue; if (a.kind === 'room' && P.areas.some((q) => q.kind === 'wc')) { const q = P.areas.find((k) => k.kind === 'wc').rect; for (const f of less([[Math.max(IN, a.rect[0]), Math.max(IN, a.rect[1]), Math.min(W - IN, a.rect[2]), Math.min(D - IN, a.rect[3])]], [q])) ceil9(f); continue; } const f = [Math.max(IN, a.rect[0]), Math.max(IN, a.rect[1]), Math.min(W - IN, a.rect[2]), Math.min(D - IN, a.rect[3])]; ceil9(f); }
    function ceil9(f) { planks([f], 2.51, 'x', partK, 0.2); flat(partK[2], f, 2.45, true); for (let y = f[1] + 0.3; y < f[3]; y += 0.6) box(trimK, f[0], f[2], y - 0.025, y + 0.025, 2.33, 2.46, 'u'); }

    // ---- the loft: its boards, the joists under them, a beam along its open edges, trim round what goes through it
    if (P.loft) {
      const l = P.loft, z = l.z, holes = S.holes(P), floors = less(l.floors.map((f) => [Math.max(IN, f[0]), Math.max(IN, f[1]), Math.min(W - IN, f[2]), Math.min(D - IN, f[3])]), holes);
      planks(floors, z, 'y', floorK, 0.2, false); for (const f of floors) { const n = Math.max(1, Math.round(wide(f) / 0.4)); for (let i = 0; i < n; i++) { const a = f[0] + (wide(f) * i) / n + 0.003, b = f[0] + (wide(f) * (i + 1)) / n - 0.003; quad(pick(roofK), [a, f[1], z - 0.03], [b, f[1], z - 0.03], [b, f[3], z - 0.03], [a, f[3], z - 0.03], [0, 0, -1], [f[1], a], [f[1], b], [f[3], b], [f[3], a]); } quad(gapK, [f[0], f[1], z - 0.029], [f[2], f[1], z - 0.029], [f[2], f[3], z - 0.029], [f[0], f[3], z - 0.029], [0, 0, 1], [0, 0], [1, 0], [1, 1], [0, 1]); for (let y = Math.ceil((f[1] + 0.05) / 0.6) * 0.6; y < f[3] - 0.03; y += 0.6) box(trimK, f[0], f[2], y - 0.03, y + 0.03, z - 0.23, z - 0.03, 'u'); }
      const edge = (...q9) => { const [a, b, c, d] = q9.map((v, i) => Math.max(IN, Math.min((i % 2 ? D : W) - IN, v))); const X = Math.abs(a - c) > Math.abs(b - d); if (X) box(trimK, Math.min(a, c), Math.max(a, c), b - 0.05, b + 0.05, z - DECK, z + 0.004); else box(trimK, a - 0.05, a + 0.05, Math.min(b, d), Math.max(b, d), z - DECK, z + 0.004); };
      for (const e of l.rails) edge(...e); for (const h of holes) { const big = h === (P.stair && P.stair.rect); for (const e of [[h[0], h[1], h[2], h[1]], [h[0], h[3], h[2], h[3]], [h[0], h[1], h[0], h[3]], [h[2], h[1], h[2], h[3]]]) if (S.loftAt(P, (e[0] + e[2]) / 2, (e[1] + e[3]) / 2)) { const t = big ? 0.03 : 0.025; box(trimK, Math.min(e[0], e[2]) - t, Math.max(e[0], e[2]) + t, Math.min(e[1], e[3]) - t, Math.max(e[1], e[3]) + t, z - DECK, z + 0.003); } }
      // the platform at the hay door: hung from the gable on brackets, so that nothing stands before the big door
      if (l.stage) S.stageOf(rec, k, { floorK, trimK, roofK, planks, box, bar });
    }

    // ---- a shed leaning on the barn's side: its three walls, posts and plate, the boards and rafters of its low roof
    for (const l of o.lean || []) {
      if (!l.at) continue; const X = (d) => (l.side === 'left' ? -d : W + d), sg = l.side === 'left' ? 1 : -1, w0 = l.w - IN, y0 = l.y0 + IN, y1 = l.y1 - IN, zr = (d) => S.leanAt(l, d) - 0.16, bx = (key, d0, d1, a, b, p, q) => box(key, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), a, b, p, q), up = (key, p, q, za, zb, n) => { const v = U(); quad(key, [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], zb], [p[0], p[1], za], n, [0, v], [0, v + 0.2], [zb, v + 0.2], [za, v]); };
      quad(gapK, [X(w0 + 0.012), y0, 0], [X(w0 + 0.012), y1, 0], [X(w0 + 0.012), y1, zr(w0)], [X(w0 + 0.012), y0, zr(w0)], [sg, 0, 0], [0, 0], [0, 1], [1, 1], [1, 0]); for (let y = y0; y < y1 - 0.02;) { const e = Math.min(y1, y + 0.16 + 0.08 * r()); up(pick(wallK), [X(w0), y + 0.0035], [X(w0), e - 0.0035], zr(w0), zr(w0), [sg, 0, 0]); y = e; }
      for (const [y, n] of [[y0, 1], [y1, -1]]) { quad(gapK, [X(0), y - n * 0.012, 0], [X(w0), y - n * 0.012, 0], [X(w0), y - n * 0.012, zr(w0)], [X(0), y - n * 0.012, zr(0)], [0, n, 0], [0, 0], [0, 1], [1, 1], [1, 0]); for (let d = 0; d < w0 - 0.02;) { const e = Math.min(w0, d + 0.16 + 0.08 * r()); up(pick(wallK), [X(d + 0.0035), y], [X(e - 0.0035), y], zr(d), zr(e), [0, n, 0]); d = e; } for (const z of [0.55, 1.6]) box(trimK, Math.min(X(0.02), X(w0)), Math.max(X(0.02), X(w0)), n > 0 ? y : y - 0.045, n > 0 ? y + 0.045 : y, z, z + 0.11); }
      // (the barn's own side of it: boards over the barn's outside, the windows and the way through framed)
      { const LN = 0.235, hs = holesOf(l.side).filter((h) => h.b > y0 && h.a < y1), face = (key, a, b, p, q, d) => { const v = U(); quad(key, [X(d), a, p], [X(d), b, p], [X(d), b, q], [X(d), a, q], [-sg, 0, 0], [p, v], [p, v + b - a], [q, v + b - a], [q, v]); }, top = zr(LN), us = [...new Set([y0, y1, ...hs.flatMap((h) => [Math.max(y0, h.a), Math.min(y1, h.b)])].map((v) => +v.toFixed(3)))].sort((a, b) => a - b);
        for (let i = 0; i + 1 < us.length; i++) { const n = Math.max(1, Math.round((us[i + 1] - us[i]) / 0.19)), w9 = (us[i + 1] - us[i]) / n; for (const [p, q] of clear(hs, us[i], us[i + 1], top)) face(gapK, us[i], us[i + 1], p, q, LN - 0.012); for (let j = 0; j < n; j++) for (const [p, q] of clear(hs, us[i] + w9 * j, us[i] + w9 * (j + 1), top)) face(pick(wallK), us[i] + w9 * j + 0.0035, us[i] + w9 * (j + 1) - 0.0035, p, q, LN); }
        for (const h of hs) { const p = Math.max(0, h.z0), c = 0.09, e = LN + 0.022; bx(trimK, 0.0, e, h.a - c, h.a + 0.01, p - (h.win ? c : 0), h.z1 + c); bx(trimK, 0.0, e, h.b - 0.01, h.b + c, p - (h.win ? c : 0), h.z1 + c); bx(trimK, 0.0, e, h.a + 0.01, h.b - 0.01, h.z1 - 0.01, h.z1 + c); if (h.win) bx(trimK, 0.0, e + 0.03, h.a - c - 0.02, h.b + c + 0.02, p - c, p + 0.01); } bx(trimK, LN - 0.002, LN + 0.05, y0, y1, zr(LN) - 0.2, zr(LN) - 0.04); for (const y of [y0 - 0.02, y1 - 0.2]) bx(trimK, 0.0, 0.36, y, y + 0.22, 0, zr(0.36) - 0.02); }
      // (posts, the rails the boards are nailed to, a plate at each side)
      const m = Math.max(2, Math.round((y1 - y0) / 2.7)); for (let i = 0; i <= m; i++) { const y = y0 + 0.07 + ((y1 - y0 - 0.14) * i) / m; bx(trimK, w0 - 0.14, w0, y - 0.07, y + 0.07, 0, zr(w0) - 0.2); } for (const z of [0.55, 1.6]) bx(trimK, w0 - 0.045, w0 - 0.001, y0, y1, z, z + 0.11); bx(trimK, w0 - 0.15, w0 - 0.001, y0, y1, zr(w0) - 0.21, zr(w0) - 0.07); bx(trimK, 0.03, 0.1, y0, y1, zr(0) - 0.21, zr(0) - 0.05);
      const run = Math.hypot(w0, zr(w0) - zr(0)), nn = [((zr(w0) - zr(0)) / run) * -sg * -1, 0, -w0 / run], pt = (d, y, h = 0) => [X(d), y, zr(d) + h]; quad(gapK, pt(0, y0, 0.012), pt(w0, y0, 0.012), pt(w0, y1, 0.012), pt(0, y1, 0.012), nn, [0, 0], [0, 1], [1, 1], [1, 0]);
      const rows9 = Math.round(run / 0.19); for (let i = 0; i < rows9; i++) { const a = (w0 * i) / rows9 + 0.003, b = (w0 * (i + 1)) / rows9 - 0.003; let y = y0, f9 = 1.4 + 2 * r(); while (y < y1 - 0.01) { let e = y + f9; f9 = 3.6; if (e > y1 - 0.6) e = y1; const v = U(); quad(pick(roofK), pt(a, y + 0.0015), pt(b, y + 0.0015), pt(b, e - 0.0015), pt(a, e - 0.0015), nn, [y + v, a], [y + v, b], [e + v, b], [e + v, a]); y = e; } }
      const nr = Math.round((y1 - y0) / 0.75); for (let i = 0; i <= nr; i++) { const y = y0 + 0.03 + ((y1 - y0 - 0.06) * i) / nr; for (const e of [-1, 1]) quad(trimK, pt(0.01, y + e * 0.025), pt(w0, y + e * 0.025), pt(w0, y + e * 0.025, -0.14), pt(0.01, y + e * 0.025, -0.14), [0, e, 0], [0, 0], [w0 * 0.4, 0], [w0 * 0.4, 0.14], [0, 0.14]); quad(trimK, pt(0.01, y - 0.025, -0.14), pt(w0, y - 0.025, -0.14), pt(w0, y + 0.025, -0.14), pt(0.01, y + 0.025, -0.14), nn, [0, 0], [w0 * 0.4, 0], [w0 * 0.4, 0.05], [0, 0.05]); }
    }

    // ---- daylight: in at the big doors and the windows
    const lights = [], DAY = 0xe6eefc, lamp = (p, dir, power, range, angle = 1.35) => lights.push({ at: [p[0], p[2], -p[1]], panel: true, color: DAY, power, range, zone: 0, spot: { dir: [dir[0], -0.35, -dir[1]], angle, pen: 0.6, spill: 0.25 } });
    for (const s in WALLS) { const w = WALLS[s], ws = holesOf(s).filter((h) => h.win), n = Math.min(ws.length, s === 'left' || s === 'right' ? 3 : 1); for (let i = 0; i < n; i++) { const l = ws.sort((a, b) => a.a - b.a).slice(Math.floor((ws.length * i) / n), Math.floor((ws.length * (i + 1)) / n)), u = l.reduce((q, h) => q + (h.a + h.b) / 2, 0) / l.length; lamp(w.at(u, 0.4, 1.9), w.n, 2.2, 6); } }
    return { parts: k.parts, doors: [], lights };
  };

  // the platform at the hay door over the open drive floor (or on the loft's floor at the back): deck, joists, brackets, rails
  S.stageOf = (rec, k, { floorK, trimK, planks, box, bar }) => {
    const { o, P } = rec, { stage: s, z } = P.loft, f = [Math.max(IN, s.rect[0]), Math.max(IN, s.rect[1]), Math.min(o.W - IN, s.rect[2]), Math.min(o.D - IN, s.rect[3])], X = o.ridge !== 'x', zs = s.z, T = trimK, back = X ? f[3] > o.D - 0.5 : f[2] > o.W - 0.5, ends = X ? [f[0], f[2]] : [f[1], f[3]]; void z; void k;
    planks([f], zs, X ? 'x' : 'y', floorK, 0.2, false); k.quad(floorK[1], [f[0], f[1], zs - 0.035], [f[2], f[1], zs - 0.035], [f[2], f[3], zs - 0.035], [f[0], f[3], zs - 0.035], [0, 0, -1], [0, 0], [f[2] - f[0], 0], [f[2] - f[0], f[3] - f[1]], [0, f[3] - f[1]]);
    const n = Math.max(3, Math.ceil((ends[1] - ends[0]) / 1.5) + 1), wallAt = X ? (back ? f[3] : f[1]) : back ? f[2] : f[0], outAt = X ? (back ? f[1] : f[3]) : back ? f[0] : f[2], sg = outAt > wallAt ? 1 : -1, B = (a, b, c0, c1, p, q) => (X ? box(T, a, b, Math.min(c0, c1), Math.max(c0, c1), p, q) : box(T, Math.min(c0, c1), Math.max(c0, c1), a, b, p, q));
    for (let i = 0; i < n; i++) { const u = ends[0] + 0.05 + ((ends[1] - ends[0] - 0.1) * i) / (n - 1), at = (v, w) => (X ? [u, v, w] : [v, u, w]); B(u - 0.045, u + 0.045, wallAt, outAt, zs - 0.2, zs - 0.035); B(u - 0.05, u + 0.05, wallAt, wallAt + sg * 0.1, zs - 1.35, zs - 0.2); for (const e of [-1, 1]) bar(T, at(wallAt + sg * 0.06, zs - 1.25), at(outAt - sg * 0.12, zs - 0.2), X ? [e, 0, 0] : [0, e, 0], 0.11, 0.035); }
    B(ends[0], ends[1], outAt - sg * 0.05, outAt, zs - 0.22, zs + 0.004);
    // its rail: along the open side but where the ladder comes up, and at the ends
    const lad = X ? [s.ladder[0], s.ladder[2]] : [s.ladder[1], s.ladder[3]], rail = (a, b) => { if (b - a < 0.2) return; for (const q of [0.5, 1.02]) B(a, b, outAt - sg * 0.07, outAt - sg * 0.03, zs + q - 0.045, zs + q + 0.045); const m = Math.max(2, Math.ceil((b - a) / 1.3) + 1); for (let i = 0; i < m; i++) { const u = a + 0.045 + ((b - a - 0.09) * i) / (m - 1); B(u - 0.045, u + 0.045, outAt - sg * 0.13, outAt - sg * 0.04, zs, zs + 1.09); } };
    rail(ends[0], Math.min(ends[1], lad[0] - 0.02)); rail(Math.max(ends[0], lad[1] + 0.02), ends[1]);
    for (const [e, g9] of [[ends[0], 1], [ends[1], -1]]) for (const q of [0.5, 1.02]) B(Math.min(e, e + g9 * 0.04), Math.max(e, e + g9 * 0.04), wallAt, outAt - sg * 0.04, zs + q - 0.045, zs + q + 0.045);
  };

  // ---- what is stood on and bumped into beyond the pieces and the outer walls ---------------------------------------------------
  S.solids = (rec) => {
    const { o, P } = rec, out = [], q = (a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d), wall = (x0, y0, x1, y1, z0, z1) => q([x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]), box = (r, z0, z1, top) => { wall(r[0], r[1], r[2], r[1], z0, z1); wall(r[2], r[1], r[2], r[3], z0, z1); wall(r[2], r[3], r[0], r[3], z0, z1); wall(r[0], r[3], r[0], r[1], z0, z1); if (top) flat(r, z1); }, flat = (r, z) => q([r[0], r[1], z], [r[2], r[1], z], [r[2], r[3], z], [r[0], r[3], z]);
    for (const w of S.walls(P)) { if (w.how !== 'board') continue; const X = Math.abs(w.a[0] - w.b[0]) > Math.abs(w.a[1] - w.b[1]), c = X ? w.a[1] : w.a[0], u0 = Math.min(X ? w.a[0] : w.a[1], X ? w.b[0] : w.b[1]), u1 = Math.max(X ? w.a[0] : w.a[1], X ? w.b[0] : w.b[1]), top = S.topOf(P, w); for (const [a, b] of w.gate ? [[u0, w.gate[0]], [w.gate[1], u1]] : [[u0, u1]]) if (b - a > 0.02) box(X ? [a, c - 0.05, b, c + 0.05] : [c - 0.05, a, c + 0.05, b], 0, top); }
    // (down in the pit: its floor, its walls all round)
    for (const [x0, y0, x1, y1, d] of S.sunk(P)) if (d > 0.5) { flat([x0, y0, x1, y1], -d); wall(x0, y0, x0, y1, -d, 0); wall(x1, y0, x1, y1, -d, 0); wall(x0, y0, x1, y0, -d, 0); wall(x0, y1, x1, y1, -d, 0); }
    if (P.loft) { const l = P.loft; for (const f of less(l.floors, P.stair && P.stair.rect ? [P.stair.rect] : [])) flat(f, l.z); if (l.stage) { const s = l.stage.rect, X = o.ridge !== 'x', back = X ? s[3] > o.D - 0.5 : s[2] > o.W - 0.5, L = l.stage.ladder; flat(s, l.stage.z); const e = X ? (back ? s[1] : s[3]) : back ? s[0] : s[2]; for (const [a, b] of X ? [[s[0], L[0]], [L[2], s[2]]] : [[s[1], L[1]], [L[3], s[3]]]) if (b > a) X ? wall(a, e, b, e, l.stage.z, l.stage.z + 1.07) : wall(e, a, e, b, l.stage.z, l.stage.z + 1.07); if (X) { wall(s[0], s[1], s[0], s[3], l.stage.z, l.stage.z + 1.07); wall(s[2], s[1], s[2], s[3], l.stage.z, l.stage.z + 1.07); } else { wall(s[0], s[1], s[2], s[1], l.stage.z, l.stage.z + 1.07); wall(s[0], s[3], s[2], s[3], l.stage.z, l.stage.z + 1.07); } } }
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
