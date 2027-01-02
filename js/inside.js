// What goes inside a design (js/designer.js, its Inside view): the arithmetic, no page.
// design.inside = [zone], each on one floor:
//   { id, floor, name, place, rect, seed, face?, at?, areas? }  a whole place (js/venue-defs.js or a type of the
//       lineup) in rect = [x0, y0, x1, y1], the design's own meters. areas: its areas drawn by hand, each
//       { id, type, rect }, in the same meters; without them the builder divides the floor itself, from seed.
//       only: the kinds of area it keeps to, of all its type can have; sure: those it has whatever its odds.
//       bow: the sides ('s' ..) where the building's own wall bends away from rect: its floor runs out to that wall.
//       tall: the floors it is high (a gym, an auditorium: 2), nothing over it. dock: its big doors, on the wall
//       across from its way in, kept clear.
//       edits: single pieces changed by hand, { key, x, y, a, z?, spec? } where a piece of its layout stands now,
//       { key, del: true } one taken out, { key: 'add#n', add: true, spec, ... } one brought in: in the design's
//       meters, a counterclockwise. laid: the layout those keys are of (N.hash of what the builder was asked).
//   { id, floor, hall: true, rect, seed }  a gallery hall: what the places are entered from.
//   { id, floor, to, shaft, name, rect, face, cars?, seed }  stairs or an elevator (N.SHAFTS): one thing, the same
//       rect on every floor from `floor` to `to`. face: the side its doors, or its first step, are on.
//       long: a stairwell through floors of several heights (design.ownHeights): how deep its shaft is on all of them.
//   { id, floor, bare: { .. }, rect, name, repeat? }  a room with walls and doors and nothing in it yet: N.askBare.
//       repeat: the same room on that many floors, one over the other, worked out and saved once.
// face: the side it is entered from, 's' | 'n' | 'e' | 'w', and at: how far along that side (0-1), when the
// user chose them; else worked out from the halls, the building's own doors and the places round it.
(function (g) {
  const MB = (g.MB = g.MB || {}), N = (MB.inside = {});
  const G = 0.5, E = 0.15, T = 0.06, r2 = (v) => Math.round(v * 100) / 100;
  const SIDES = ['s', 'e', 'n', 'w'], across = { s: 'n', n: 's', e: 'w', w: 'e' };
  N.HALL = 'gallery hall';
  // The looks a kind of building has one of all through, its halls and its own places alike (the club's moods,
  // js/venue-rules.js): design.insideStyle, else one of them by the design's id.
  N.STYLES = { 'golf-clubhouse': [['baronial', 'Dark wood and bottle green'], ['federal', 'White paint and navy'], ['lodge', 'Timber and tan leather'], ['crest', 'Cream and black marble']],
    'yacht-club': [['mahogany', 'Mahogany and marble'], ['navy', 'Navy and white paint'], ['shingle', 'Shingle and tan leather'], ['teak', 'Teak and pale stone']],
    'civic-school': [['maple', 'Maroon and gold'], ['navy', 'Navy and white'], ['forest', 'Green and gold'], ['scarlet', 'Red and black']],
    'civic-museum': [['granite', 'White stone and pale oak'], ['brick', 'Cream and old brick'], ['slate', 'Pale gray and slate blue'], ['olive', 'Cream and olive']],
    'civic-police-station': [['bluegold', 'Navy and gold'], ['steel', 'Gray and silver'], ['ranger', 'Green and tan'], ['burgundy', 'Burgundy and brass']] };
  N.STYLES['civic-fire-station'] = N.STYLES['civic-town-hall'] = N.STYLES['civic-police-station'];
  // (rest areas in a road department's colors, truck stops in a fuel company's: js/furnish-rest.js)
  N.STYLES['rest-area'] = [['parkway', 'Stone and dark green'], ['interstate', 'Brick and road-sign blue'], ['prairie', 'Limestone and barn red'], ['mesa', 'Adobe and turquoise']];
  N.STYLES['truck-stop'] = N.STYLES['service-plaza'] = [['gasred', 'Red and yellow'], ['gasblue', 'Blue and red'], ['gasgreen', 'Green and gold'], ['gasorange', 'Orange and navy']];
  N.STYLES['civic-hospital'] = [['lagoon', 'White and teal'], ['maplewood', 'Maple and green'], ['sunup', 'Cream and orange'], ['regent', 'Oak and navy']];
  N.STYLES['civic-navy-base'] = [['bluegold', 'Navy and gold'], ['steel', 'Ship gray'], ['ranger', 'Sea green and brass'], ['burgundy', 'Signal red']];
  N.STYLES['civic-airport'] = [['bluegold', 'Navy and yellow'], ['steel', 'Gray and amber'], ['ranger', 'Wood and green'], ['burgundy', 'White and red']];
  N.STYLES['landmark-old-casino'] = [['mahogany', 'Mahogany and brass']];
  // the kind of building a design is laid out as: its own, or that of the buildings on the map made with it (a house's
  // design standing there as a golf club)
  N.kindOf = (d) => { if (!d) return ''; if (N.LINEUPS[d.buildingType] || !MB.doc || !MB.doc.world) return d.buildingType; const b = MB.doc.list('buildings').find((q) => q.designId === d.id && N.LINEUPS[q.buildingType]); return b ? b.buildingType : d.buildingType; };
  N.styleOf = (d) => { const l = d && N.STYLES[N.kindOf(d)]; if (!l) return null; if (l.some(([k]) => k === d.insideStyle)) return d.insideStyle; let n = 0; for (const c of String(d.id)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return l[n % l.length][0]; };
  // (whose halls are not a club's: js/venue-furnish.js V.hall)
  const HALLS = { 'civic-school': 'school', 'civic-museum': 'museum', 'civic-police-station': 'police', 'civic-town-hall': 'town', 'civic-fire-station': 'fire', 'rest-area': 'rest', 'service-plaza': 'rest', 'truck-stop': 'showers', 'civic-hospital': 'hospital', 'civic-navy-base': 'navy', 'civic-airport': 'airport' };
  // what a building's look adds to each thing the builder is asked; and the look its stairs and elevators are made in
  N.house = (d) => { const m = N.styleOf(d); return m ? { mood: m, ...(HALLS[N.kindOf(d)] ? { of: HALLS[N.kindOf(d)] } : {}) } : {}; };
  N.shaftLook = (style) => (/^(maple|forest|scarlet|granite|brick|slate|olive|bluegold|steel|ranger|burgundy|lagoon|maplewood|sunup|regent)$/.test(style || '') ? 'federal' : style || 'federal');
  const wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], areaOf = (r) => wide(r) * deep(r);
  const meet = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  const over = (a, b, by = 0.05) => { const m = meet(a, b); return wide(m) > by && deep(m) > by; };
  const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  N.inPolys = (polys, x, y) => polys.some((p) => inPoly(p, x, y));
  // is z on that floor? (stairs and elevators: on every one they reach)
  const onF = (N.on = (z, floor) => (z.shaft ? floor >= z.floor && floor <= z.to : z.repeat ? floor >= z.floor && floor < z.floor + z.repeat : z.floor === floor));
  // what takes floor of its own: not a stair standing open in a room or a hall
  const solid = (z) => !z.shaft || !N.SHAFTS[z.shaft].open;
  N.at = (list, floor, x, y) => (list || []).slice().sort((a, b) => !!a.shaft - !!b.shaft).filter((z) => onF(z, floor) && x > z.rect[0] && x < z.rect[2] && y > z.rect[1] && y < z.rect[3]).pop() || null;
  N.uid = (list, pre) => { let n = 1; const has = new Set(list.map((z) => z.id)); while (has.has(pre + n)) n++; return pre + n; };

  // the side of r called s: its line, how it runs, and the way out of it
  const edge = (r, s) => (s === 's' ? { c: r[1], a: r[0], b: r[2], x: true, n: [0, -1] } : s === 'n' ? { c: r[3], a: r[0], b: r[2], x: true, n: [0, 1] } : s === 'w' ? { c: r[0], a: r[1], b: r[3], x: false, n: [-1, 0] } : { c: r[2], a: r[1], b: r[3], x: false, n: [1, 0] });
  const run = (r, s, q, tol) => { const e = edge(r, s), f = edge(q, across[s]); if (Math.abs(e.c - f.c) > tol) return null; const a = Math.max(e.a, f.a), b = Math.min(e.b, f.b); return b - a > 0.3 ? [a, b] : null; };
  N.edge = edge;

  // ---- the free floor -----------------------------------------------------------------------
  // a grid of half meters: 1 where the building has floor and no zone stands
  const grid = (polys, list, floor, skip) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of polys) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 < x0) return null;
    x0 = Math.floor(x0 / G) * G; y0 = Math.floor(y0 / G) * G; const nx = Math.ceil((x1 - x0) / G), ny = Math.ceil((y1 - y0) / G), free = new Uint8Array(nx * ny), zs = (list || []).filter((z) => onF(z, floor) && z.id !== skip && solid(z));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * G, y = y0 + (j + 0.5) * G; if (N.inPolys(polys, x, y) && !zs.some((z) => x > z.rect[0] && x < z.rect[2] && y > z.rect[1] && y < z.rect[3])) free[j * nx + i] = 1; }
    return { x0, y0, nx, ny, free };
  };
  // the best rectangle of free floor round a point, worth(w, d) higher the better; null: none there
  N.room = (polys, list, floor, pt, worth = (w, d) => Math.min(w, d) * Math.sqrt(w * d), skip) => {
    const g0 = grid(polys, list, floor, skip); if (!g0) return null;
    const { x0, y0, nx, ny, free } = g0, ci = Math.floor((pt[0] - x0) / G), cj = Math.floor((pt[1] - y0) / G);
    if (ci < 0 || cj < 0 || ci >= nx || cj >= ny || !free[cj * nx + ci]) return null;
    const reach = (j) => { let a = ci, b = ci; if (!free[j * nx + ci]) return null; while (a > 0 && free[j * nx + a - 1]) a--; while (b < nx - 1 && free[j * nx + b + 1]) b++; return [a, b]; };
    let best = null; let lo = [0, nx - 1];
    for (let j0 = cj; j0 >= 0; j0--) { const p = reach(j0); if (!p) break; lo = [Math.max(lo[0], p[0]), Math.min(lo[1], p[1])]; let q = lo; for (let j1 = cj; j1 < ny; j1++) { const o = reach(j1); if (!o) break; q = [Math.max(q[0], o[0]), Math.min(q[1], o[1])]; const v = worth((q[1] - q[0] + 1) * G, (j1 - j0 + 1) * G); if (!best || v > best.v) best = { v, r: [q[0], j0, q[1] + 1, j1 + 1] }; } }
    return best && N.settle(polys, list, floor, [x0 + best.r[0] * G, y0 + best.r[1] * G, x0 + best.r[2] * G, y0 + best.r[3] * G], skip);
  };
  // each side of r brought to a wall or a neighbor less than `tol` off it, in or out
  N.settle = (polys, list, floor, r, skip, tol = 0.8) => {
    const out = r.slice(), zs = (list || []).filter((z) => onF(z, floor) && z.id !== skip && solid(z));
    SIDES.forEach((s) => {
      const e = edge(out, s), k = { w: 0, s: 1, e: 2, n: 3 }[s], sign = s === 'e' || s === 'n' ? 1 : -1; let to = null;
      for (const z of zs) { const f = edge(z.rect, across[s]); if (Math.min(e.b, f.b) - Math.max(e.a, f.a) > 0.3 && Math.abs(f.c - e.c) < tol && (to == null || Math.abs(f.c - e.c) < Math.abs(to - e.c))) to = f.c; }
      if (to == null) {
        // (a wall near it: the innermost of where it crosses along this side)
        const hits = []; for (const t of [0.04, 0.3, 0.5, 0.7, 0.96]) { const m = e.a + (e.b - e.a) * t; let h = null; for (const p of polys) for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], [a0, a1, b0, b1] = e.x ? [A[0], A[1], B[0], B[1]] : [A[1], A[0], B[1], B[0]]; if (a0 > m === b0 > m) continue; const c = a1 + ((b1 - a1) * (m - a0)) / (b0 - a0); if (Math.abs(c - e.c) < tol && (h == null || Math.abs(c - e.c) < Math.abs(h - e.c))) h = c; } if (h != null) hits.push(h); }
        if (hits.length) to = sign > 0 ? Math.min(...hits) : Math.max(...hits);
      }
      if (to != null) out[k] = to;
    });
    return out.map(r2);
  };
  // hall: a hall may run round stairs and elevators, which stand in it
  N.fits = (polys, list, floor, r, skip, hall) => {
    if (wide(r) < 1 || deep(r) < 1) return false;
    if ((list || []).some((z) => onF(z, floor) && z.id !== skip && (z.shaft ? !hall && solid(z) : true) && over(z.rect, r))) return false;
    return !N.outside(polys, r);
  };
  // does part of r lie outside the building? (its corners and middles, and every half meter: a courtyard inside it)
  N.outside = (polys, r) => {
    for (const x of [r[0] + 0.3, (r[0] + r[2]) / 2, r[2] - 0.3]) for (const y of [r[1] + 0.3, (r[1] + r[3]) / 2, r[3] - 0.3]) if (!N.inPolys(polys, x, y)) return true;
    let n = 0, out = 0; for (let x = r[0] + 0.3; x < r[2] - 0.2; x += G) for (let y = r[1] + 0.3; y < r[3] - 0.2; y += G) { n++; if (!N.inPolys(polys, x, y)) out++; }
    return out > n * 0.03;
  };
  // rects that meet edge to edge (or lap) made one where the two together are a rect, the biggest eight kept
  N.joined = (rects) => {
    const l = rects.map((r) => r.slice()), T = 0.2; let more = true;
    while (more) { more = false; for (let i = 0; i < l.length && !more; i++) for (let j = 0; j < l.length && !more; j++) if (i !== j) { const a = l[i], b = l[j], inn = b[0] > a[0] - T && b[1] > a[1] - T && b[2] < a[2] + T && b[3] < a[3] + T, k = [0, 1].find((q) => Math.abs(a[q] - b[q]) < T && Math.abs(a[q + 2] - b[q + 2]) < T && b[1 - q] < a[3 - q] + T && a[1 - q] < b[3 - q] + T); if (inn || k != null) { l[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; l.splice(j, 1); more = true; } } }
    if (l.length > 8) return N.cover(l);
    return l.sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1])).slice(0, 8);
  };
  // more rects than eight: as few as cover the same floor, the slivers between them (the thickness of a wall) taken in
  N.cover = (l, most = 8) => {
    const xs = [...new Set(l.flatMap((r) => [r[0], r[2]]))].sort((a, b) => a - b), ys = [...new Set(l.flatMap((r) => [r[1], r[3]]))].sort((a, b) => a - b), nx = xs.length - 1, ny = ys.length - 1, out = [];
    const on = xs.slice(1).map((x, i) => ys.slice(1).map((y, j) => l.some((r) => (x + xs[i]) / 2 > r[0] && (x + xs[i]) / 2 < r[2] && (y + ys[j]) / 2 > r[1] && (y + ys[j]) / 2 < r[3])));
    const thin = (n, at, c) => { const got = []; for (let i = 0; i < n; i++) if (!at(i)) { let k = i; while (k < n && !at(k)) k++; if (c[k] - c[i] < 0.46) for (let q = i; q < k; q++) got.push(q); i = k; } return got; };
    for (let pass = 0; pass < 2; pass++) { const fill = [];
    for (let j = 0; j < ny; j++) for (const i of thin(nx, (i) => on[i][j], xs)) fill.push([i, j]); for (let i = 0; i < nx; i++) for (const j of thin(ny, (j) => on[i][j], ys)) fill.push([i, j]); for (const [i, j] of fill) on[i][j] = true; }
    const left = on.map((c) => c.slice());
    while (out.length < most) {
      let best = null; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { let top = ny; for (let c = a; c < nx && on[c][b]; c++) { let d = b; while (d < top && on[c][d]) d++; top = d; let v = 0; for (let i = a; i <= c; i++) for (let j = b; j < top; j++) if (left[i][j]) v += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]); if (v > 0.01 && (!best || v > best.v + 1e-6)) best = { v, a, b, c, d: top }; } }
      if (!best) break; out.push([xs[best.a], ys[best.b], xs[best.c + 1], ys[best.d]]); for (let i = best.a; i <= best.c; i++) for (let j = best.b; j < best.d; j++) left[i][j] = false;
    }
    return out;
  };
  // the list with no stairs or elevator going past the building's top floor (floors taken off since it was drawn)
  N.reach = (list, top) => (!(list || []).some((z) => z.shaft && z.to > top) ? list || [] : list.map((z) => (z.shaft && z.to > top ? Object.assign({}, z, { to: top, floor: Math.min(z.floor, Math.max(0, top - 1)) }) : z)));
  // a place dropped with a click: the free floor there, cut to a fair size for it
  N.spot = (polys, list, floor, pt, size) => {
    const r = N.room(polys, list, floor, pt); if (!r) return null; const [lo, hi] = size || [40, 200], want = Math.min(hi * 0.85, Math.max(lo * 2.4, 110));
    if (areaOf(r) <= want * 1.25) return r;
    // (near square where there is the floor for it, against whichever wall is near on each axis)
    const w = Math.min(wide(r), Math.max(Math.sqrt(want) * 1.12, want / deep(r))), d = Math.min(deep(r), want / w), out = r.slice();
    [w, d].forEach((len, k) => { const a = r[k], b = r[k + 2]; if (b - a - len < 1.5) return; let from = Math.round((pt[k] - len / 2) / G) * G; if (pt[k] - a < len * 0.75) from = a; else if (b - pt[k] < len * 0.75) from = b - len; out[k] = r2(Math.max(a, from)); out[k + 2] = r2(Math.min(b, Math.max(a, from) + len)); });
    return N.settle(polys, list, floor, out);
  };

  // ---- where it is entered ------------------------------------------------------------------
  // ways: the building's own doors and windows on this floor, [{ x, y, n: [nx, ny], w, kind, sill, head }]
  const onSide = (r, s, o, tol = 0.75) => { const e = edge(r, s), c = e.x ? o.y : o.x, m = e.x ? o.x : o.y; return o.n[0] * e.n[0] + o.n[1] * e.n[1] > 0.8 && Math.abs(c - e.c) < tol && m > e.a && m < e.b ? m : null; };
  N.entry = (z, list, ways) => {
    const zs = list.filter((q) => q.floor === z.floor && q.id !== z.id && !q.shaft), up = list.filter((q) => q.shaft && onF(q, z.floor)), found = [];
    // (the run of wall along a hall that no stair or elevator in the hall stands against)
    const open = (s, t) => { if (!t) return t; const e = edge(z.rect, s); let l = [t]; for (const q of up) { const b = q.rect, f = edge(b, across[s]), a0 = e.x ? b[0] : b[1], a1 = e.x ? b[2] : b[3]; if (Math.abs(f.c - e.c) > 0.9) continue; l = l.flatMap(([a, c]) => [[a, Math.min(c, a0)], [Math.max(a, a1), c]].filter(([u, v]) => v - u > 0.3)); } return l.sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] || null; };
    for (const s of SIDES) {
      const e = edge(z.rect, s), len = e.b - e.a; if (len < 2) continue;
      const d = ways.filter((o) => o.kind === 'door').map((o) => ({ m: onSide(z.rect, s, o), o })).filter((q) => q.m != null).sort((p, q) => q.o.w - p.o.w)[0];
      if (d) found.push({ s, m: d.m, w: d.o.w, v: 6 + d.o.w, out: true });
      for (const q of zs) { const t = open(s, run(z.rect, s, q.rect, 0.3)); if (!t || t[1] - t[0] < 1.3) continue; found.push({ s, m: (t[0] + t[1]) / 2, w: q.hall && t[1] - t[0] > 3 ? 1.6 : 1.1, run: t, v: q.hall ? 9 + Math.min(1, (t[1] - t[0]) / len) : /lobby|foyer/i.test(q.name || '') ? 4 : 2, to: q.id, hall: !!q.hall }); }
    }
    found.sort((a, b) => b.v - a.v);
    let p = z.face ? found.find((q) => q.s === z.face) : /^club-lobby$/.test(z.place) ? found.find((q) => q.out) || found[0] : found[0];
    if (!p) { const s = z.face || 's', e = edge(z.rect, s); p = { s, m: (e.a + e.b) / 2, w: 1.2, v: 0, none: true }; } else p = Object.assign({}, p);
    const e = edge(z.rect, p.s); if (z.at != null) p.m = e.a + (e.b - e.a) * z.at;
    p.w = Math.min(z.doorway || p.w, 1.8, e.b - e.a - 1); /* (doorway: a room's own door as wide as it says, a bedroom's a single one) */ p.m = Math.max(e.a + p.w / 2 + 0.5, Math.min(e.b - p.w / 2 - 0.5, p.m)); p.x = e.x ? p.m : e.c; p.y = e.x ? e.c : p.m; p.found = found; return p;
  };

  // ---- its own meters -----------------------------------------------------------------------
  // A place is worked out with its front at y = 0. frame(z, face): there and back.
  N.frame = (z, s, polys) => {
    const r = z.rect, q = r.slice(); // (the room inside its walls: the building's own are thicker)
    const wall = (k, s0) => { const e = edge(r, s0), m = (e.a + e.b) / 2, d = 0.6, x = e.x ? m : e.c + e.n[0] * d, y = e.x ? e.c + e.n[1] * d : m; return N.inPolys(polys, x, y) ? T : E; };
    q[0] += wall(0, 'w'); q[1] += wall(1, 's'); q[2] -= wall(2, 'e'); q[3] -= wall(3, 'n');
    const to = { s: (x, y) => [x - q[0], y - q[1]], n: (x, y) => [q[2] - x, q[3] - y], e: (x, y) => [y - q[1], q[2] - x], w: (x, y) => [q[3] - y, x - q[0]] }[s];
    const back = { s: (u, v) => [q[0] + u, q[1] + v], n: (u, v) => [q[2] - u, q[3] - v], e: (u, v) => [q[2] - v, q[1] + u], w: (u, v) => [q[0] + v, q[3] - u] }[s];
    const box = (f) => (b) => { const [x0, y0] = f(b[0], b[1]), [x1, y1] = f(b[2], b[3]); return [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)].map(r2); };
    const flat = s === 's' || s === 'n';
    return { W: r2(flat ? wide(q) : deep(q)), D: r2(flat ? deep(q) : wide(q)), to, back, toBox: box(to), backBox: box(back), turn: { s: 0, e: 90, n: 180, w: 270 }[s] };
  };
  const WALL = { s: { s: 'front', n: 'back', w: 'left', e: 'right' }, n: { n: 'front', s: 'back', e: 'left', w: 'right' }, e: { e: 'front', w: 'back', s: 'left', n: 'right' }, w: { w: 'front', e: 'back', n: 'left', s: 'right' } };
  // The floor between side s of a place (z.bow) and the building's bent wall beyond it, in the place's own meters:
  // { wall, pts: from its line out along the wall and back to it, wins: that wall's windows, i: which stretch of pts,
  // a, b along it }
  N.bowOf = (z, s, polys, ways, f, wall) => {
    const e = edge(z.rect, s), sg = e.x ? e.n[1] : e.n[0], lie = wall === 'front' || wall === 'back', base = { front: 0, back: f.D, left: 0, right: f.W }[wall], lim = lie ? f.W : f.D, out = wall === 'front' || wall === 'left' ? -1 : 1;
    // (the wall straight out from m along the side: the first one met past the line)
    const far = (m) => { let c = null; for (const p of polys) for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], [a0, a1, b0, b1] = e.x ? [A[0], A[1], B[0], B[1]] : [A[1], A[0], B[1], B[0]]; if (a0 > m === b0 > m) continue; const q = a1 + ((b1 - a1) * (m - a0)) / (b0 - a0), d = (q - e.c) * sg; if (d > -0.3 && (c == null || d > c)) c = d; } return c; };
    const ms = [e.a + T, e.b - T]; for (const p of polys) for (const [x, y] of p) { const m = e.x ? x : y, d = ((e.x ? y : x) - e.c) * sg; if (m > e.a + 0.3 && m < e.b - 0.3 && d > -0.3 && d < 6 && !ms.some((q) => Math.abs(q - m) < 0.05)) ms.push(m); } ms.sort((a, b) => a - b);
    // (its face inside: the wall is 0.15 thick)
    let l = ms.map((m) => { const d = far(m); if (d == null) return null; const [x, y] = e.x ? [m, e.c + sg * Math.max(-T, d - E * 1.06)] : [e.c + sg * Math.max(-T, d - E * 1.06), m], q = f.to(x, y), k = lie ? 0 : 1; q[k] = Math.max(0, Math.min(lim, q[k])); const v = (q[1 - k] - base) * out; q[1 - k] = v < 0.02 ? base : q[1 - k]; return q; }).filter(Boolean); const k = lie ? 0 : 1; l.sort((a, b) => a[k] - b[k]);
    const off = (q) => (q[1 - k] - base) * out; while (l.length > 1 && off(l[0]) < 0.02 && off(l[1]) < 0.02) l.shift(); while (l.length > 1 && off(l[l.length - 1]) < 0.02 && off(l[l.length - 2]) < 0.02) l.pop(); if (l.length < 2) return null;
    const foot = (q) => (lie ? [q[0], base] : [base, q[1]]); if (off(l[0]) > 0.02) l.unshift(foot(l[0])); if (off(l[l.length - 1]) > 0.02) l.push(foot(l[l.length - 1])); const pts = l.map((q) => q.map((v) => Math.round(v * 1000) / 1000)), wins = [];
    for (const o of ways) { if (o.kind === 'door') continue; const [x, y] = f.to(o.x, o.y); for (let i = 0; i < pts.length - 1; i++) { const [A, B] = [pts[i], pts[i + 1]], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 0.8) continue; const t = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], u = (x - A[0]) * t[0] + (y - A[1]) * t[1], d = Math.abs((x - A[0]) * t[1] - (y - A[1]) * t[0]); if (d > 0.4 || u < 0.1 || u > len - 0.1) continue; const a = Math.max(0.05, u - o.w / 2), b = Math.min(len - 0.05, u + o.w / 2); if (b - a > 0.3) { wins.push({ i, a: r2(a), b: r2(b), z0: r2(o.sill), z1: r2(o.head) }); break; } } }
    return { wall, pts, wins };
  };
  // what the builder is asked (js/inside-plan.js): the room, its door, its windows, its areas where drawn
  N.ask = (z, list, polys, ways, more) => {
    const p = N.entry(z, list, ways), f = N.frame(z, p.s, polys), W = f.W, D = f.D, windows = []; let backAt = null;
    for (const s of SIDES) for (const o of ways) {
      if (onSide(z.rect, s, o) == null) continue; const wall = WALL[p.s][s], [u, v] = f.to(o.x, o.y), m = wall === 'front' || wall === 'back' ? u : v, lim = wall === 'front' || wall === 'back' ? W : D;
      if (o.kind === 'door') { if (wall === 'back') backAt = r2(Math.max(0.9, Math.min(W - 0.9, m))); continue; }
      const a = Math.max(0.2, m - o.w / 2), b = Math.min(lim - 0.2, m + o.w / 2); if (b - a > 0.3) windows.push({ wall, a: r2(a), b: r2(b), sill: r2(o.sill), head: r2(o.head) });
    }
    // (a room of several floors: the windows of those above it are its own as well)
    for (let k = 1, up = ways.above && ways.above(); k < (z.tall || 1) && up; k++, up = up.ways.above && up.ways.above()) for (const s of SIDES) for (const o of up.ways) {
      if (o.kind === 'door' || onSide(z.rect, s, o) == null) continue; const wall = WALL[p.s][s], [u, v] = f.to(o.x, o.y), flat = wall === 'front' || wall === 'back', m = flat ? u : v, a = Math.max(0.2, m - o.w / 2), b = Math.min((flat ? W : D) - 0.2, m + o.w / 2); if (b - a > 0.3) windows.push({ wall, a: r2(a), b: r2(b), sill: r2(o.sill + k * up.fh), head: r2(o.head + k * up.fh) });
    }
    // (a bent wall: glass from end to end as far as its furniture goes, the floor out to it added when it stands)
    const bows = (z.bow || []).map((s) => N.bowOf(z, s, polys, ways, f, WALL[p.s][s])).filter(Boolean); for (const b of bows) { const k = b.wall === 'front' || b.wall === 'back' ? 0 : 1, a = b.pts[0][k], c = b.pts[b.pts.length - 1][k], lim = k ? D : W; for (let i = windows.length - 1; i >= 0; i--) if (windows[i].wall === b.wall && windows[i].a < c && windows[i].b > a) windows.splice(i, 1); windows.push({ wall: b.wall, a: r2(Math.max(0.15, a)), b: r2(Math.min(lim - 0.15, c)), sill: 0.05, head: 2.8 }); }
    const [du] = f.to(p.x, p.y), door = { x: r2(du), w: r2(p.w) }, q = { place: z.place || null, ...(z.only ? { only: z.only } : {}), ...(z.sure ? { sure: z.sure } : {}), seed: z.seed | 0, W, D, door, windows: windows.filter((w) => w.wall !== 'front' || w.sill > 2.8 || w.b < door.x - door.w / 2 - 0.1 || w.a > door.x + door.w / 2 + 0.1), backAt };
    // (off a hall the door may be anywhere along it: the builder moves it if nothing fits with it in the middle)
    if (p.run && z.at == null) { const s = p.s === 's' || p.s === 'n' ? p.run.map((m) => f.to(m, p.y)[0]) : p.run.map((m) => f.to(p.x, m)[0]); q.span = [r2(Math.min(...s)), r2(Math.max(...s))]; }
    // (entered from outside: a way on into each hall it stands against, wherever along there its floor allows)
    // (through: a room between two halls, a way on into the other)
    if (p.out || z.through) { const on = p.found.filter((k) => k.hall && k.run && (p.out || k.s !== p.s)).map((k) => { const flat = k.s === 's' || k.s === 'n', l = k.run.map((m) => (flat ? f.to(m, p.y) : f.to(p.x, m))).map(([u, v]) => (/front|back/.test(WALL[p.s][k.s]) ? u : v)); return { to: k.to, wall: WALL[p.s][k.s], lo: r2(Math.min(...l)), hi: r2(Math.max(...l)), ...(z.through ? { staff: true } : {}) }; }); if (on.length) q.thru = on; }
    // (a door of the building on one of its side walls: there, and as wide)
    for (const s of SIDES) for (const o of ways) { const wall = WALL[p.s][s]; if (o.kind !== 'door' || !/left|right/.test(wall) || onSide(z.rect, s, o) == null) continue; const v = r2(f.to(o.x, o.y)[1]); if (v - o.w / 2 > 0.1 && v + o.w / 2 < D - 0.1) q.thru = [...(q.thru || []), { to: 'outside', wall, lo: v, hi: v, at: v, w: r2(o.w), ...(o.head > 2.6 ? { top: r2(o.head) } : {}) }]; }
    // (dock: a big bay, the building's roll-up doors across from its own way in: kept clear)
    // (a room opening off this one instead of a hall: its doorway kept clear on this side)
    for (const k of list) if (k.floor === z.floor && k !== z && !k.hall && !k.shaft && k.rect[0] < z.rect[2] + 0.3 && k.rect[2] > z.rect[0] - 0.3 && k.rect[1] < z.rect[3] + 0.3 && k.rect[3] > z.rect[1] - 0.3) { const e = N.entry(k, list, ways), n = edge(k.rect, e.s).n, x = e.x + n[0] * 0.3, y = e.y + n[1] * 0.3, on = (r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]; if (e.out || !on(z.rect) || list.some((q) => q.hall && q.floor === z.floor && on(q.rect))) continue; const wall = WALL[p.s][across[e.s]], [u, v] = f.to(e.x, e.y), m = r2(wall === 'front' || wall === 'back' ? u : v); q.thru = [...(q.thru || []), { to: k.id, wall, lo: m, hi: m, at: m, w: r2(e.w), staff: true }]; }
    if (z.dock) for (const s of SIDES) for (const o of ways) if (o.kind === 'door' && o.w > 2.4 && WALL[p.s][s] === 'back' && onSide(z.rect, s, o) != null) { const u = r2(f.to(o.x, o.y)[0]); q.thru = [...(q.thru || []), { to: 'outside', wall: 'back', lo: u, hi: u, at: u, w: r2(Math.min(o.w, 2 * Math.min(u, W - u) - 0.2)), ...(o.head > 2.6 ? { top: r2(o.head) } : {}) }]; }
    if (z.areas) { const snap = (v, lim) => (v < 0.2 ? 0 : v > lim - 0.2 ? lim : r2(v)); q.areas = z.areas.map((a) => { const b = f.toBox(a.rect); return { id: a.id, type: a.type, rect: [snap(b[0], W), snap(b[1], D), snap(b[2], W), snap(b[3], D)] }; }); }
    if (bows.length) q.bows = bows; Object.assign(q, more); if (z.tall && z.tall !== 1 && q.H) q.H = r2(z.tall * (q.H + 0.3) - 0.3); // (under 1: a ceiling hung lower than the floor above, js/civic-designs.js's small fire station)
    return { q, entry: p, frame: f };
  };

  // The same for a hall. entries: the ways in of the places round it, [{ to, x, y, w }] (N.entry, as the builder
  // left them). Where it runs into another hall or a lobby it is open; stairs and elevators beside it have a door on it.
  // A room with walls and doors and nothing in it yet (z.bare), all of it as drawn, in the design's meters:
  //   finish: { wall, ceiling, floorMat, floor, .. } (js/interiors.js areaAt's), lamp: { kind, form, every, h?, z?, gain? }
  //   rooms: [{ rect, finish?, lamp? }] where walls part it, walls: [[x0, y0, x1, y1]] those walls
  //   doors: [{ x, y, w, top?, hang?: { steel?, color? } }] its ways through, on a side of it or in one of its walls (a leaf
  //     hung there: hang); the building's own doors on it come by themselves
  //   views: [{ x, y, w, sill, head, pass? }] open to the next room over a rail, or past the head of a stair (pass)
  //   fit: { id, at, tone? } what stands in it, laid by hand (js/louis-fit.js)
  //   blocks: [{ rect, z0, z1, color | mat, soft?, ghost? }] what is built in: columns, steps, rails (soft: nothing to walk
  //     into; ghost: only that, nothing drawn; kit: a rail or a stair, js/inside-plan.js KITS)
  N.askBare = (z, list, polys, ways, more) => {
    const f = N.frame(z, 's', polys), { W, D } = f, B = z.bare, H = r2((z.tall || 1) * (more.H + 0.3) - 0.3), side = { s: 'front', n: 'back', w: 'left', e: 'right' }, doors = [], windows = [], box = (r) => f.toBox(r);
    const on = (o, tol = 0.35) => SIDES.map((s) => { const e = edge(z.rect, s), m = e.x ? o.x : o.y; return { s, d: Math.abs((e.x ? o.y : o.x) - e.c), at: e.x ? f.to(m, 0)[0] : f.to(0, m)[1], on: m > e.a && m < e.b }; }).filter((q) => q.on && q.d < tol).sort((p, q) => p.d - q.d)[0], lim = (s) => (s === 's' || s === 'n' ? W : D);
    for (const d of B.doors || []) { const q = on(d); doors.push(q ? { wall: side[q.s], x: r2(q.at), w: Math.min(d.w, r2(2 * Math.min(q.at, lim(q.s) - q.at))), ...(d.top ? { top: d.top } : {}), ...(d.hang ? { hang: d.hang } : {}) } : { wall: 'inner', at: f.to(d.x, d.y).map(r2), w: d.w, ...(d.top ? { top: d.top } : {}), ...(d.swing ? { swing: d.swing } : {}), ...(d.hang ? { hang: d.hang } : {}) }); }
    for (const d of B.views || []) { const q = on(d); if (q) windows.push({ wall: side[q.s], a: r2(q.at - d.w / 2), b: r2(q.at + d.w / 2), sill: d.sill, head: Math.min(H, d.head), open: true, ...(d.pass ? { pass: true } : {}) }); }
    const glaze = (o, up) => { for (const s of SIDES) { const m = onSide(z.rect, s, o); if (m == null) continue; const at = s === 's' || s === 'n' ? f.to(m, 0)[0] : f.to(0, m)[1]; if (o.kind === 'door' && !up) doors.push({ wall: side[s], x: r2(at), w: r2(o.w), top: r2(Math.min(o.head, H)), hang: { out: true, ...(o.steel ? { steel: true } : {}), ...(o.w > 2.4 && o.head > 2.6 && o.color ? { roll: true, color: o.color } : {}) } }); else if (o.kind !== 'door') { const a = Math.max(0.05, at - o.w / 2), b = Math.min(lim(s) - 0.05, at + o.w / 2); if (b - a > 0.3) windows.push({ wall: side[s], a: r2(a), b: r2(b), sill: r2(o.sill + up), head: r2(Math.min(H, o.head + up)) }); } } };
    for (const o of ways) glaze(o, 0); for (let k = 1, z9 = 0, up = ways.above && ways.above(); k < (z.tall || 1) && up; k++, up = up.ways.above && up.ways.above()) { z9 += up.fh; for (const o of up.ways) glaze(o, z9); } // (z9: the floors under it, this one as high as the next)
    const rooms = (B.rooms || [{ rect: z.rect }]).map((q) => ({ ...q, rect: box(q.rect).map((v, i) => r2(Math.max(0, Math.min(i % 2 ? D : W, v)))) }));
    return { q: { op: 'bare', seed: z.seed | 0, W, D, H, doors, windows, rooms, walls: (B.walls || []).map(box), blocks: (B.blocks || []).map((b) => ({ ...b, rect: box(b.rect) })), finish: B.finish || {}, lamp: B.lamp || null, ...(B.fit ? { fit: Object.assign({}, B.fit, { at: ((c) => [B.fit.at[0] - c[0], B.fit.at[1] - c[1]].map((v) => Math.round(v * 1000) / 1000))(box(z.rect)) }) } : {}), stood: list.filter((q) => q.shaft && solid(q) && onF(q, z.floor) && over(q.rect, z.rect)).map((q) => box(q.rect)) }, entry: { s: 's', x: z.rect[0], y: z.rect[1], w: 0 }, frame: f };
  };
  N.askHall = (z, list, polys, ways, entries, more) => {
    if (z.bare) return N.askBare(z, list, polys, ways, more);
    if (z.floor < 0) more = Object.assign({}, more, { of: z.of || 'cellar' }); // (of: 'tunnel', a way through to a bunker)
    const f = N.frame(z, 's', polys), W = f.W, D = f.D, doors = [], windows = [], side = { s: 'front', n: 'back', w: 'left', e: 'right' };
    const add = (s, m, w, open) => { const [u, v] = s === 's' || s === 'n' ? f.to(m, z.rect[1]) : f.to(z.rect[0], m), lim = s === 's' || s === 'n' ? W : D, x = s === 's' || s === 'n' ? u : v; w = Math.min(w, lim - 0.1); if (w > 0.5) doors.push({ wall: side[s], x: r2(Math.max(w / 2 + 0.05, Math.min(lim - w / 2 - 0.05, x))), w: r2(w), ...(open ? { open: true } : {}) }); };
    const near = (x, y) => SIDES.map((s) => { const e = edge(z.rect, s), m = e.x ? x : y; return { s, m, d: Math.abs((e.x ? y : x) - e.c), on: m > e.a - 0.1 && m < e.b + 0.1 }; }).filter((q) => q.on && q.d < 1).sort((p, q) => p.d - q.d)[0];
    for (const e of entries) if (e.to === z.id) { const q = near(e.x, e.y); if (q) add(q.s, q.m, e.w); }
    for (const o of ways) for (const s of SIDES) { const m = onSide(z.rect, s, o); if (m == null) continue; if (o.kind === 'door') add(s, m, o.w); else { const e = edge(z.rect, s), a = Math.max(e.a + 0.2, m - o.w / 2) - e.a, b = Math.min(e.b - 0.2, m + o.w / 2) - e.a; if (b - a > 0.3) windows.push({ wall: side[s], a: r2(a), b: r2(b), sill: r2(o.sill), head: r2(o.head) }); } }
    for (const q of list) if (q.floor === z.floor && q.hall && q.id !== z.id) for (const s of SIDES) { const t = run(z.rect, s, q.rect, 0.3); if (t && t[1] - t[0] > 0.8) add(s, (t[0] + t[1]) / 2, t[1] - t[0], true); }
    for (const q of list) if (q.shaft && onF(q, z.floor) && !over(q.rect, z.rect)) for (const g of N.landings(q, list, polys, z.floor)) { const n = g.on && g.on.id === z.id && near(g.x, g.y); for (const c of N.carDoors(q)) { const e = n && (c ? near(c[0], c[1]) : n); if (e) add(e.s, e.m, 1.1); } }
    // (a window with an elevator or a stairwell behind it: the building keeps it, the hall has wall there)
    for (const q of list) if (q.shaft && solid(q) && onF(q, z.floor) && over(q.rect, z.rect)) { const b = f.toBox(q.rect), by = { front: [b[1], b[0], b[2]], back: [D - b[3], b[0], b[2]], left: [b[0], b[1], b[3]], right: [W - b[2], b[1], b[3]] }; for (let i = windows.length - 1; i >= 0; i--) { const [gap, lo, hi] = by[windows[i].wall]; if (gap < 0.6 && Math.min(hi, windows[i].b) - Math.max(lo, windows[i].a) > 0.05) windows.splice(i, 1); } }
    // (two on one stretch of wall are one)
    doors.sort((a, b) => b.w - a.w); const own = doors.filter((d, i) => !doors.slice(0, i).some((o) => o.wall === d.wall && Math.abs(o.x - d.x) < (o.w + d.w) / 2));
    if (z.tall < 1 && more.H) more = Object.assign({}, more, { H: r2(z.tall * (more.H + 0.3) - 0.3) });
    // (the stairs and elevators standing in it: its furniture goes elsewhere)
    const keep = [...N.stood(z, list, polys), ...N.under(z, list)].map((r) => f.toBox(r).map(r2));
    return { q: Object.assign({ hall: true, seed: z.seed | 0, W, D, ...(keep.length ? { keep } : {}), doors: own, windows: windows.filter((w) => !own.some((d) => d.wall === w.wall && w.a < d.x + d.w / 2 + 0.1 && w.b > d.x - d.w / 2 - 0.1)) }, more), entry: { s: 's', x: z.rect[0], y: z.rect[1], w: 0 }, frame: f };
  };
  // the floor of a hall that stairs and elevators standing in it take, and the way onto them
  N.stood = (z, list, polys) => list.filter((q) => q.shaft && solid(q) && onF(q, z.floor) && over(q.rect, z.rect)).flatMap((q) => { const g = N.landing(q, list, polys, z.floor); return [q.rect, [g.x - 0.7, g.y - 0.7, g.x + 0.7, g.y + 0.7], ...N.carDoors(q).filter(Boolean).map(([x, y]) => [x - 0.7, y - 0.7, x + 0.7, y + 0.7])]; });

  // ---- single pieces ------------------------------------------------------------------------
  N.hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  const r3 = (v) => Math.round(v * 1000) / 1000, RAD = Math.PI / 180;
  // an edit from the design's meters to the room's own, and a place in the room back to the design's
  N.editIn = (e, f) => { if (e.x == null) return e; const [x, y] = f.to(e.x, e.y); return Object.assign({}, e, { x: r3(x), y: r3(y), ...(e.a != null ? { a: r3(e.a - f.turn * RAD) } : {}) }); };
  N.editOut = (e, f) => { const [x, y] = f.back(e.x, e.y); return Object.assign({}, e, { x: r3(x), y: r3(y), ...(e.a != null ? { a: r3(e.a + f.turn * RAD) } : {}) }); };
  // the box of a piece turned by a and stood at x, y: its corners
  N.corners = (b, x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); };
  N.around = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
  // Where a piece would stand with the pointer at pt (all in the room's meters): what goes on a wall with its back
  // to the nearest one, what is small on the top it is over, the rest just there, turned as asked.
  N.stand = (plan, info, pt, turn = 0) => {
    const b = info.box, small = Math.max(b[2] - b[0], b[3] - b[1]) < 0.75 && info.high - info.low < 0.8, hangs = info.high <= 0.06; let z = hangs ? plan.H : 0, a = turn, x, y, wall = false;
    if (info.anchor === 'wall' || info.anchor === 'back') {
      const faces = [[[0, 1], 0, 0, plan.W], [[0, -1], plan.D, 0, plan.W], [[1, 0], 0, 0, plan.D], [[-1, 0], plan.W, 0, plan.D]]; for (const w of plan.walls) { const lie = w[2] - w[0] >= w[3] - w[1]; if (lie) faces.push([[0, 1], w[3], w[0], w[2]], [[0, -1], w[1], w[0], w[2]]); else faces.push([[1, 0], w[2], w[1], w[3]], [[-1, 0], w[0], w[1], w[3]]); }
      let best = null; for (const [n, base, lo, hi] of faces) { const lie = n[1] !== 0, d = lie ? (pt[1] - base) * n[1] : (pt[0] - base) * n[0], u = lie ? pt[0] : pt[1]; if (d < -0.05 || d > 1.3 || u < lo || u > hi) continue; if (!best || d < best.d) best = { d, n, base, lo, hi, u, lie }; }
      if (best) { const { n, base, lo, hi, lie } = best, hw = (b[2] - b[0]) / 2, u = Math.max(lo + Math.min(hw, (hi - lo) / 2), Math.min(hi - Math.min(hw, (hi - lo) / 2), best.u)), v = base + (lie ? n[1] : n[0]) * (b[3] + 0.02); a = Math.atan2(n[0], -n[1]); const m = (b[0] + b[2]) / 2; x = lie ? u - Math.cos(a) * m : v; y = lie ? v : u - Math.sin(a) * m; wall = true; if (!hangs && info.high - info.low < 1.4 && b[3] - b[1] < 0.22 && info.low >= -0.01) z = Math.max(0.3, 1.5 - (info.high - info.low) / 2); }
    }
    if (x == null) { const c = Math.cos(a), s = Math.sin(a), mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2; x = pt[0] - c * mx + s * my; y = pt[1] - s * mx - c * my; }
    if (!wall && !hangs && (small || info.anchor === 'on')) for (const p of plan.pieces) for (const t of p.tops || []) if (pt[0] > t[0] && pt[0] < t[2] && pt[1] > t[1] && pt[1] < t[3] && t[4] > z && t[4] < 1.7) z = t[4];
    return { x: r3(x), y: r3(y), a: r3(a), z: r3(z) };
  };
  // does what stands there run into something, or out of the room?
  N.clash = (plan, rect, z0, z1, not) => rect[0] < -0.01 || rect[1] < -0.01 || rect[2] > plan.W + 0.01 || rect[3] > plan.D + 0.01 || plan.pieces.some((p) => p.key !== not && !p.flat && over(p.rect, rect, 0.03) && p.z < z1 - 0.03 && p.top > z0 + 0.03) || plan.walls.some((w) => over(w, rect, 0.02));

  // ---- drawing areas ------------------------------------------------------------------------
  const cutOut = (r, by) => { const m = meet(r, by); if (wide(m) <= 0.01 || deep(m) <= 0.01) return [r]; return [[r[0], r[1], r[2], m[1]], [r[0], m[3], r[2], r[3]], [r[0], m[1], m[0], m[3]], [m[2], m[1], r[2], m[3]]].filter((q) => wide(q) > 0.01 && deep(q) > 0.01); };
  // the floor of a drawn place no area covers yet
  N.gaps = (z) => { let l = [z.rect]; for (const a of z.areas || []) l = l.flatMap((r) => cutOut(r, a.rect)); return l.filter((r) => areaOf(r) > 0.05); };
  // areas stretched over the bare floor beside them: all of it, or strips narrower than `under`
  N.fill = (z, under = 1e9) => {
    const areas = z.areas.map((a) => Object.assign({}, a, { rect: a.rect.slice() }));
    for (let n = 0; n < 60; n++) {
      const gaps = N.gaps({ rect: z.rect, areas }); let best = null;
      for (const a of areas) for (const s of SIDES) {
        const k = { w: 0, s: 1, e: 2, n: 3 }[s], sign = s === 'e' || s === 'n' ? 1 : -1; let far = sign > 0 ? z.rect[k] : z.rect[k];
        for (const b of areas) { if (b === a) continue; const e = edge(a.rect, s), f = edge(b.rect, across[s]); if (Math.min(e.b, f.b) - Math.max(e.a, f.a) > 0.02 && (f.c - e.c) * sign > -0.02) far = sign > 0 ? Math.min(far, f.c) : Math.max(far, f.c); }
        const by = (far - a.rect[k]) * sign; if (by < 0.02 || by > under) continue; const strip = a.rect.slice(); strip[k] = far; const got = gaps.reduce((t, q) => { const m = meet(q, strip); return t + Math.max(0, wide(m)) * Math.max(0, deep(m)); }, 0);
        if (got > 0.02 && (!best || got > best.got)) best = { a, k, far, got };
      }
      if (!best) break; best.a.rect[best.k] = best.far;
    }
    return areas;
  };
  const touching = (a, b) => SIDES.some((s) => { const t = run(a, s, b, 0.05); return t && t[1] - t[0] > 0.8; });
  // An area painted at rect: into the drawn place it is over or against, or the start of one. open(z): the areas
  // of a whole place painted over, as the builder divided it (null: not known yet). walled(type).
  N.paint = (list, floor, type, rect, { open = () => null, walled = () => false, polys, names } = {}) => {
    if (type === N.HALL) { const id = N.uid(list, 'h'); return { list: [...list.flatMap((z) => (z.floor !== floor || !over(z.rect, rect) ? [z] : z.hall || z.areas ? trim(z, rect) : squeeze(z, rect))), { id, floor, hall: true, name: 'Gallery hall', rect: rect.slice(), seed: 1 }], id }; }
    const mid = [(rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2]; let z = N.at(list, floor, ...mid); if (z && z.hall) return { fail: 'That is the hall. Shorten it first, or paint beside it.' };
    if (!z) z = list.find((q) => q.floor === floor && q.areas && !q.place0 && touching(q.rect, rect)) || null;
    if (list.some((q) => q !== z && q.floor === floor && over(q.rect, rect))) return { fail: 'It runs into the place beside it.' };
    if (z && !z.areas) { const a = open(z); if (!a) return { fail: 'Still working out that place: try again in a moment.' }; z = Object.assign({}, z, { areas: a }); }
    const was = z; if (!z) z = { id: N.uid(list, 'z'), floor, name: names && names(type) || 'My own place', place: null, own: true, rect: rect.slice(), seed: 1, areas: [] };
    const areas = [], n = new Set(z.areas.map((a) => a.id)); let k = 1; const fresh = () => { while (n.has('a' + k)) k++; n.add('a' + k); return 'a' + k; };
    for (const a of z.areas) { const bits = cutOut(a.rect, rect).sort((p, q) => areaOf(q) - areaOf(p)); bits.filter((b, i) => !i || (!walled(a.type) && Math.min(wide(b), deep(b)) >= 1.8)).filter((b) => Math.min(wide(b), deep(b)) >= 0.9).forEach((b, i) => areas.push({ id: i ? fresh() : a.id, type: a.type, rect: b })); }
    areas.push({ id: fresh(), type, rect: rect.slice() });
    const box = [Math.min(z.rect[0], rect[0]), Math.min(z.rect[1], rect[1]), Math.max(z.rect[2], rect[2]), Math.max(z.rect[3], rect[3])];
    if (list.some((q) => q.id !== z.id && q.floor === floor && over(q.rect, box))) return { fail: 'It would wrap round the place beside it. A place is a rectangle: start another one there.' };
    z = Object.assign({}, z, { rect: box, areas }); z.areas = N.fill(z, 0.95);
    return { list: was ? list.map((q) => (q.id === z.id ? z : q)) : [...list, z], id: z.id, area: areas[areas.length - 1].id };
  };
  // a zone cut back from a rectangle taken out of it
  const biggest = (r, by) => cutOut3(r, by).sort((a, b) => areaOf(b) - areaOf(a))[0], cutOut3 = (r, m) => [[r[0], r[1], r[2], m[1]], [r[0], m[3], r[2], r[3]], [r[0], r[1], m[0], r[3]], [m[2], r[1], r[2], r[3]]].map((q) => meet(q, r)).filter((q) => wide(q) > 1.2 && deep(q) > 1.2);
  // the biggest part of r none of the others stand on
  N.bare = (r, others) => { let b = r; for (const o of others) if (over(b, o)) b = biggest(b, o) || b; return b; };
  const squeeze = (z, by) => { const r = biggest(z.rect, by); return r ? [Object.assign({}, z, { rect: r })] : []; };
  const trim = (z, by) => { const r = biggest(z.rect, by); if (!r) return []; return [N.resize(z, r)]; };
  // a zone given another rectangle: its drawn areas stretched to it, borders in proportion
  N.resize = (z, r) => {
    const o = z.rect, X = (v) => r2(r[0] + ((v - o[0]) / wide(o)) * wide(r)), Y = (v) => r2(r[1] + ((v - o[1]) / deep(o)) * deep(r));
    // (moved whole: the pieces set by hand go with it)
    const slid = Math.abs(wide(o) - wide(r)) < 0.02 && Math.abs(deep(o) - deep(r)) < 0.02, dx = r[0] - o[0], dy = r[1] - o[1];
    return Object.assign({}, z, { rect: r.map(r2) }, z.edits && slid ? { edits: z.edits.map((e) => (e.x == null ? e : Object.assign({}, e, { x: e.x + dx, y: e.y + dy }, e.from ? { from: [e.from[0] + dx, e.from[1] + dy] } : {}))) } : z.edits ? { edits: z.edits.map((e) => (!e.add ? e : Object.assign({}, e, { x: Math.max(r[0] + 0.4, Math.min(r[2] - 0.4, e.x)), y: Math.max(r[1] + 0.4, Math.min(r[3] - 0.4, e.y)) }))) } : {}, z.areas ? { areas: z.areas.map((a) => Object.assign({}, a, { rect: [X(a.rect[0]), Y(a.rect[1]), X(a.rect[2]), Y(a.rect[3])] })) } : {});
  };
  // the border of a drawn place's areas near a point: { x: does it run up and down, c, a, b }
  N.border = (z, px, py, tol) => {
    let best = null;
    for (const a of z.areas || []) for (const s of SIDES) { const e = edge(a.rect, s), d = Math.abs((e.x ? py : px) - e.c), m = e.x ? px : py, zk = edge(z.rect, s); if (d > tol || m < e.a || m > e.b || Math.abs(zk.c - e.c) < 0.05) continue; if (!best || d < best.d) best = { d, up: !e.x, c: e.c, a: e.a, b: e.b }; }
    if (!best) return null;
    // (the run of it that moves together: every area ending on that line, from one end of the line to the other)
    for (let grew = true; grew; ) { grew = false; for (const a of z.areas) for (const s of best.up ? ['e', 'w'] : ['n', 's']) { const e = edge(a.rect, s); if (Math.abs(e.c - best.c) < 0.03 && e.a < best.b - 0.03 && e.b > best.a + 0.03 && (e.a < best.a - 0.03 || e.b > best.b + 0.03)) { best.a = Math.min(best.a, e.a); best.b = Math.max(best.b, e.b); grew = true; } } }
    return best;
  };
  N.moveBorder = (z, b, to) => {
    const lo = b.up ? 0 : 1, hi = lo + 2, A = b.up ? 1 : 0, on = (r) => r[A] >= b.a - 0.03 && r[A + 2] <= b.b + 0.03; let mn = -1e9, mx = 1e9;
    for (const a of z.areas) if (on(a.rect)) { if (Math.abs(a.rect[hi] - b.c) < 0.03) mn = Math.max(mn, a.rect[lo] + 1.1); if (Math.abs(a.rect[lo] - b.c) < 0.03) mx = Math.min(mx, a.rect[hi] - 1.1); }
    const c = r2(Math.max(mn, Math.min(mx, to)));
    return Object.assign({}, z, { areas: z.areas.map((a) => { if (!on(a.rect)) return a; const r = a.rect.slice(); if (Math.abs(r[hi] - b.c) < 0.03) r[hi] = c; if (Math.abs(r[lo] - b.c) < 0.03) r[lo] = c; return Object.assign({}, a, { rect: r }); }) });
  };

  // ---- stairs and elevators -----------------------------------------------------------------
  // open: it stands in a room or a hall, with a rail round the floor cut above it; the rest have walls and doors.
  // Sizes: risers at most 178 mm, treads 280 mm, flights and landings at least 1.12 m (the US building code's);
  // elevators by a maker's shaft for a 2500 lb car, 2.54 x 1.78 m inside its walls.
  N.SHAFTS = {
    grand: { name: 'Grand staircase', open: true, tip: 'A wide flight to a landing, then two back to the floor above: for a lobby or a stair hall' },
    straight: { name: 'Straight stair', open: true, tip: 'One flight straight up, a rail beside it' },
    stairwell: { name: 'Stairwell', tip: 'Enclosed, doubling back on itself, a door on every floor' },
    lift: { name: 'Elevator', tip: 'Opens onto a hall or a lobby on every floor' },
    service: { name: 'Service elevator', tip: 'Deeper and plainer: carts, food and furniture' },
  };
  // their sizes and parts: js/stair-shape.js, which js/furnish-shafts.js draws them by
  const { steps, shaftSize, climb } = MB.stairShape; Object.assign(N, { steps, shaftSize, climb });
  // (a stairwell as deep as it is told on every floor: two turns to a floor where one would not fit in that)
  N.splits = (z, fh) => !!z.long && shaftSize(z.shaft, fh)[1] > z.long + 0.02;
  // its own meters to the design's
  N.shaftFrame = (z) => { const r = z.rect, f = { s: (u, v) => [r[0] + u, r[1] + v], n: (u, v) => [r[2] - u, r[3] - v], e: (u, v) => [r[2] - v, r[1] + u], w: (u, v) => [r[0] + v, r[3] - u] }[z.face], flat = z.face === 's' || z.face === 'n'; return { W: flat ? wide(r) : deep(r), D: flat ? deep(r) : wide(r), back: f, box: (b) => { const p = f(b[0], b[1]), q = f(b[2], b[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; }, turn: { s: 0, e: 90, n: 180, w: 270 }[z.face] }; };
  // Where you step off it on a floor: { x, y, on: the zone there or null, out: outside the building }. A straight
  // stair is left at its far end on every floor but its first; the rest at their front.
  N.landing = (z, list, polys, floor, foot) => {
    const f = N.shaftFrame(z), far = z.shaft === 'straight' && floor > z.floor && !foot, [x, y] = f.back(z.shaft === 'grand' && floor > z.floor ? 0.8 : f.W / 2, far ? f.D + 0.5 : -0.5);
    return { x, y, out: !N.inPolys(polys, x, y), on: N.at(list.filter((q) => !q.shaft), floor, x, y) };
  };
  // before each door of elevators side by side; one alone (null): its landing
  N.carDoors = (z) => { if (!(z.cars > 1)) return [null]; const f = N.shaftFrame(z); return climb(z.shaft, f.W, f.D, 3.6).cars.map((r) => f.back((r[0] + r[2]) / 2, -0.5)); };
  // (a straight stair going on up is met at both its ends: where it arrives, and where the next flight starts)
  N.landings = (z, list, polys, floor) => [false].concat(z.shaft === 'straight' && floor > z.floor && floor < z.to ? [true] : []).map((foot) => N.landing(z, list, polys, floor, foot));
  const greets = (z) => z.hall || /lobby|foyer/i.test(z.name + ' ' + z.place);
  const worth = (z, list, P) => { let v = 0; for (let k = z.floor; k <= z.to; k++) { const g = N.landing(z, list, P[k] || [], k); v += g.out ? -4 : !g.on ? 1 : greets(g.on) ? 4 : N.SHAFTS[z.shaft].open ? 2 : -1; } return v; };
  // does it stand on floor all the way up, clear of other stairs? P: the outlines of every floor
  N.fitsShaft = (z, list, P) => {
    const r = z.rect; if (list.some((q) => q.shaft && q.id !== z.id && q.to >= z.floor && q.floor <= z.to && over(q.rect, r))) return false;
    for (let k = z.floor; k <= z.to; k++) for (const x of [r[0] + 0.2, (r[0] + r[2]) / 2, r[2] - 0.2]) for (const y of [r[1] + 0.2, (r[1] + r[3]) / 2, r[3] - 0.2]) if (!N.inPolys(P[k] || [], x, y)) return false;
    return true;
  };
  // stairs and elevators keep inside the building's own walls (E and a little): moved in where r stands against them
  const IN = 0.17;
  N.inside = (polys, r) => { const w = N.settle(polys, [], 0, r, null, 0.4), o = r.slice(); for (const k of [0, 1]) { const lo = w[k] !== r[k] || !N.inPolys(polys, ...(k ? [(r[0] + r[2]) / 2, r[1] - IN] : [r[0] - IN, (r[1] + r[3]) / 2])) ? w[k] + IN - r[k] : 0, hi = w[k + 2] !== r[k + 2] || !N.inPolys(polys, ...(k ? [(r[0] + r[2]) / 2, r[3] + IN] : [r[2] + IN, (r[1] + r[3]) / 2])) ? w[k + 2] - IN - r[k + 2] : 0, m = lo > 0 && lo < 0.6 ? lo : hi < 0 && hi > -0.6 ? hi : 0; o[k] = r2(r[k] + m); o[k + 2] = r2(r[k + 2] + m); } return o; };
  // Stairs or an elevator put with the pointer at pt: brought flush to the walls and halls near it, and faced where
  // it opens best (or as asked: face). q: { shaft, floor, to, cars }. Null: no room for it there.
  N.perch = (q, list, P, fh, pt, face, tol = 0.9) => {
    const [w, d] = N.shaftSize(q.shaft, fh, q.cars); let best = null;
    for (const s of face ? [face] : SIDES) {
      const flat = s === 's' || s === 'n', bw = flat ? w : d, bd = flat ? d : w, r0 = [pt[0] - bw / 2, pt[1] - bd / 2, pt[0] + bw / 2, pt[1] + bd / 2], here = P[q.at == null ? q.floor : q.at] || [];
      const wall = N.settle(here, [], 0, r0, null, tol), zs = list.filter((z) => z.id !== q.id && z.floor <= q.to && (z.shaft ? z.to : z.floor) >= q.floor), r = r0.slice();
      for (const k of [0, 1]) {
        const lo = r0[k], hi = r0[k + 2], by = []; for (const [c, e] of [[wall[k], lo], [wall[k + 2], hi]]) if (Math.abs(c - e) > 0.0051) by.push(c - e); // (settle rounds to the centimeter)
        for (const z of zs) { if (Math.min(z.rect[3 - k], r0[3 - k]) - Math.max(z.rect[1 - k], r0[1 - k]) < 0.3) continue; for (const c of [z.rect[k], z.rect[k + 2]]) by.push(c - lo, c - hi); }
        const m = by.filter((v) => Math.abs(v) < tol).sort((u, v) => Math.abs(u) - Math.abs(v))[0] || 0; r[k] = r2(lo + m); r[k + 2] = r2(hi + m);
      }
      let first = true; for (const rr of [N.inside(here, r), N.inside(here, r0.map(r2))]) { const z = { shaft: q.shaft, floor: q.floor, to: q.to, ...(q.cars > 1 ? { cars: q.cars } : {}), rect: rr, face: s, id: q.id }; if (!N.fitsShaft(z, list, P)) { first = false; continue; } const v = worth(z, list, P) - (first ? 0 : 0.5); if (!best || v > best.v) best = { v, z }; break; }
    }
    return best && best.z;
  };
  // the places it takes floor from, cut back round it on every floor it reaches: { list, cut: their names }
  N.clear = (list, z) => {
    if (N.SHAFTS[z.shaft].open) return { list, cut: [] }; const cut = [];
    return { cut, list: list.flatMap((q) => { if (q.shaft || q.hall || q.floor < z.floor || q.floor > z.to || !over(q.rect, z.rect)) return [q]; cut.push(q.name); return q.areas ? trim(q, z.rect) : squeeze(q, z.rect); }) };
  };
  // the open stairs standing in a place, and the floor round them its furniture keeps off
  N.under = (z, list) => list.filter((q) => q.shaft && !solid(q) && onF(q, z.floor) && over(q.rect, z.rect)).map((q) => { const r = q.rect.slice(), k = { w: 0, s: 1, e: 2, n: 3 }; const grow = (s, by) => (r[k[s]] += s === 'e' || s === 'n' ? by : -by); if (z.floor > q.floor) for (const s of SIDES) grow(s, 0.15); grow(q.face, 1.1); if (q.shaft === 'straight') grow(across[q.face], 1.1); return r; });
  // the holes cut in a place's floor by what comes up through it (an elevator's pit on its first floor too), and the
  // sides of an open one with a wall against them, where it needs no rail: left, right or back of its front
  N.holes = (z, list) => list.filter((q) => q.shaft && onF(q, z.floor) && (z.floor > q.floor || /^(lift|service)$/.test(q.shaft)) && over(q.rect, z.rect)).map((q) => q.rect);
  N.against = (q, list, polys, floor) => {
    const f = N.shaftFrame(q), W = f.W, D = f.D, g = 0.3, own = (u, v) => { const p = f.back(u, v); return N.inPolys(polys, ...p) ? (N.at(list.filter((k) => !k.shaft), floor, ...p) || { id: '' }).id : null; }, me = own(W / 2, D / 2);
    return [['left', [-g, D * 0.2], [-g, D * 0.8]], ['right', [W + g, D * 0.2], [W + g, D * 0.8]], ['back', [W * 0.2, D + g], [W * 0.8, D + g]]].filter(([, a, b]) => own(...a) !== me && own(...b) !== me).map(([k]) => k);
  };
  // Before a hall is asked for: the places whose doors are on it (js/designer-inside.js, js/inside-live.js), and, those
  // worked out ({ entry, frame, plan }), where they let into it
  N.besideHall = (z, list, ways) => list.filter((q) => { if (q.floor !== z.floor || q.shaft || q.hall) return false; const e = N.entry(q, list, ways); return e.to === z.id || ((e.out || q.through) && e.found.some((k) => k.to === z.id)); });
  N.intoHall = (z, by) => by.flatMap((b) => [b.entry, ...((b.plan && b.plan.thru) || []).filter((k) => k.to === z.id).map((k) => { const [x, y] = b.frame.back(...(k.wall === 'back' ? [k.x, b.frame.D] : k.wall === 'left' ? [0, k.x] : k.wall === 'right' ? [b.frame.W, k.x] : [k.x, 0])); return { to: z.id, x, y, w: k.w }; })]);
  // the builder's own door, where it moved it along the hall
  N.settled = (a, p) => { if (p && p.door != null) { const [x, y] = a.frame.back(p.door, 0); if (a.entry.s === 's' || a.entry.s === 'n') a.entry.x = x; else a.entry.y = y; } };
  // what of a layout stands or hangs where stairs and elevators are, to be taken out: edits
  N.outOfWay = (z, p, frame, list, polys) => { const clear = p && p.json ? [...N.under(z, list), ...(z.hall ? N.stood(z, list, polys) : [])].map(frame.toBox) : []; return clear.length ? [...p.pieces, ...(p.over || [])].filter((q) => clear.some((c) => Math.min(c[2], q.rect[2]) - Math.max(c[0], q.rect[0]) > 0.012 && Math.min(c[3], q.rect[3]) - Math.max(c[1], q.rect[1]) > 0.012)).map((q) => ({ key: q.key, del: true })) : []; };
  // the edits to lay over a layout asked for with `key`: those by hand, and what is out of the way of the stairs
  N.editsOver = (z, key, frame, hits, p) => { const same = z.laid === N.hash(key || ''), mine = z.edits || [], good = (e) => e.add || same || N.holds(e, p, frame), use = mine.filter(good).map((e) => N.editIn(e, frame)); use.push(...hits.filter((q) => !use.some((e) => e.key === q.key))); return { use, stale: mine.some((e) => !good(e)) }; };
  // a change made by hand still good in another layout: the same piece stands where it stood when it was made (its role, from)
  N.holds = (e, p, frame) => { if (!e.from || !p || !p.pieces) return false; const q = p.pieces.find((k) => k.key === e.key); if (!q || q.role !== e.role) return false; const [x, y] = frame.back(q.x, q.y); return Math.hypot(x - e.from[0], y - e.from[1]) < 0.6; };
  // the room height a design's places are built to, and from floor to floor
  N.heights = (d, fh) => ({ H: Math.max(2.6, Math.min(4.2, (d && d.floorHeight ? d.floorHeight : 3.5) - 0.3)), fh: Math.max(2.4, Math.min(8, fh || 3.5)) });
  // (one floor of a design with heights of its own, js/designer.js levels)
  N.level = (l) => ({ H: r2(l.fh - 0.3), fh: l.fh, z: l.z });
  // Floors are counted from the ground, 0; the basement is -1, as big as the floor over it and kept beside the list of
  // outlines (P[-1]), so a building's floors stay what P.length says.
  N.floorName = (k) => (k < 0 ? 'Basement' : 'Floor ' + (k + 1)); N.low = (list) => ((list || []).some((z) => z.floor < 0) ? -1 : 0);
  const FL = (k) => (k < 0 ? 'the basement' : 'floor ' + (k + 1));
  // has it the size its steps need at this floor height?
  N.sized = (z, fh) => { if (z.long) return true; const f = N.shaftFrame(z), [w, d] = N.shaftSize(z.shaft, fh, z.cars); return f.W > w - 0.06 && f.W < w + 0.5 && Math.abs(f.D - d) < 0.06; };
  // what is amiss with stairs or an elevator: advice, in words
  N.shaftNotes = (z, list, P, fh) => {
    const out = []; if (z.to === z.floor) return [P.length < 2 && !P[-1] ? 'It goes nowhere: this building has one floor.' : 'It goes nowhere yet: choose the floor it runs up to.'];
    if (fh && !N.sized(z, fh)) out.push('The floors are another height now, and its steps no longer fit it. Press Make it fit.');
    for (let k = z.floor; k <= z.to; k++) if (N.outside(P[k] || [], z.rect)) { out.push(`Part of it is outside the building on ${FL(k)}.`); break; }
    if (!solid(z)) for (let k = z.floor; k <= z.to; k++) { const on = list.filter((q) => !q.shaft && q.floor === k && over(q.rect, z.rect, 0.25)); if (on.length > 1 && on.some((q) => !q.hall)) out.push(`On ${FL(k)} it stands across the wall between ${on[0].name} and ${on[1].name}.`); }
    for (let k = z.floor; k <= z.to; k++) for (const g of N.landings(z, list, P[k] || [], k)) { if (g.out) out.push(`On ${FL(k)} it opens against the outside wall. Turn it.`); else if (!g.on) out.push(`On ${FL(k)} it opens onto bare floor. Put a hall there.`); else if (!greets(g.on) && !(!solid(z) && over(g.on.rect, z.rect))) out.push(`On ${FL(k)} it opens into ${g.on.name}. Stairs and elevators should open onto a hall or a lobby.`); }
    return out;
  };
  // The same for a whole floor. crowd(z): the people a place holds.
  N.floorNotes = (list, P, floor, crowd, outs = []) => {
    const out = [], top = P.length - 1, here = list.filter((z) => onF(z, floor)), past = here.filter((z) => !z.shaft && N.outside(P[floor] || [], z.rect)), st = here.filter((z) => z.shaft && !/^(lift|service)$/.test(z.shaft)), polys = P[floor] || [];
    // (the building's own door right where an inside wall ends: it opens into neither side)
    for (const o of outs) if (o.kind === 'door') {
      const by = here.filter((z) => !z.shaft).flatMap((z) => SIDES.flatMap((q) => { const e = edge(z.rect, q), m = e.x ? o.x : o.y, on = Math.min(e.b, m + o.w / 2) - Math.max(e.a, m - o.w / 2); return o.n[0] * e.n[0] + o.n[1] * e.n[1] > 0.8 && Math.abs((e.x ? o.y : o.x) - e.c) < 0.75 && on > 0.05 ? [{ z, whole: on > o.w - 0.1 }] : []; }));
      if (by.length > 1 && !by.some((q) => q.whole)) out.push(`A door of the building stands right where the wall between ${by[0].z.name} and ${by[1].z.name} ends. Move that wall, or move the door in the Wall view.`);
    }
    if (past.length) out.push(`Part of ${past.map((z) => z.name).join(', ')} is outside the building.`);
    if (floor < 0 && here.some((z) => !z.shaft) && !st.some((z) => z.to > floor)) out.push(here.some((z) => z.shaft) ? 'Only an elevator leads down here. It needs stairs too.' : 'Nothing leads down here yet. Choose stairs on the floor above and set them to start from the basement.');
    if (floor > 0 && here.some((z) => !z.shaft) && !here.some((z) => z.shaft && z.floor < floor)) out.push('Nothing leads up here yet. Add stairs or an elevator from the lineup.');
    else if (floor > 0 && here.some((z) => !z.shaft) && !st.some((z) => z.floor < floor)) out.push('Only an elevator leads up here. It needs stairs too.');
    const full = here.filter((z) => !z.shaft && !z.hall && crowd(z) > 49).sort((a, b) => crowd(b) - crowd(a))[0], ways = st.filter((z) => z.floor < floor);
    if (floor > 0 && full && ways.length) {
      const xs = polys.flat().map((p) => p[0]), ys = polys.flat().map((p) => p[1]), diag = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), mid = (z) => [(z.rect[0] + z.rect[2]) / 2, (z.rect[1] + z.rect[3]) / 2]; let far = 0; for (const a of ways) for (const b of ways) far = Math.max(far, Math.hypot(mid(a)[0] - mid(b)[0], mid(a)[1] - mid(b)[1]));
      if (ways.length < 2) out.push(`${full.name} holds more than 49 people, so this floor needs a second stair, well away from the first.`); else if (far < diag / 3) out.push('The two stairs are close together. Put them at least a third of the floor’s diagonal apart.');
    }
    const m2 = polys.reduce((t, p) => t + Math.abs(MB.poly ? MB.poly.area(p) : 0), 0); if (top >= 2 && m2 >= 279 && !list.some((z) => z.shaft === 'lift')) out.push('A building of three floors this size would have an elevator.');
    return out;
  };

  // ---- laid out for you ---------------------------------------------------------------------
  // The places a kind of building is made of, by name; min, max: the least and the most width along the hall; rear: at the back of
  // it; m2 the floor it asks for; more: only where there is floor left for it.
  N.LINEUPS = {
    'golf-clubhouse': [
      { name: 'Lobby', place: 'club-lobby', lead: true },
      { name: 'Dining room', place: 'steakhouse', rear: true, m2: 220 },
      { name: "Members' bar", place: 'upscale-bar', rear: true, m2: 180 },
      { name: "Men's locker room", place: 'club-lockers', rear: true, m2: 165, min: 11 },
      { name: "Women's locker room", place: 'club-lockers', rear: true, m2: 165, min: 11 },
      { name: 'Pro shop', place: 'golf-shop', m2: 110, min: 9 },
      { name: 'Bag room', place: 'bag-room', m2: 65, min: 7 },
      { name: 'Massage rooms', place: 'massage-parlor', m2: 80, min: 12, only: ['reception', 'massage room', 'linen room', 'waiting chairs'] },
      { name: 'Ballroom', place: 'ballroom', up: true, rear: true, m2: 300, min: 14 },
      { name: 'Grill room', place: 'bistro', up: true, rear: true, m2: 200 },
      { name: "Members' lounge", place: 'club-lobby', up: true, lead: true, only: ['fireside lounge', 'club library', 'card room'] },
      { name: 'Banquet room', place: 'ballroom', up: true, m2: 150, min: 11 },
      { name: 'Fitness studio', place: 'yoga-studio', up: true, m2: 80, min: 9, max: 10.5 },
      { name: 'Club salon', place: 'nail-salon', up: true, m2: 70, min: 7 },
    ],
    'yacht-club': [
      { name: 'Lobby', place: 'yacht-lobby', lead: true },
      { name: 'Dining room', place: 'seafood', rear: true, m2: 220 },
      { name: "Members' bar", place: 'upscale-bar', rear: true, m2: 170 },
      { name: 'Sailing school', place: 'sailing-school', m2: 130, min: 10 },
      { name: 'Launch office', place: 'launch-office', rear: true, m2: 75, min: 8 },
      { name: 'Race office', place: 'race-office', m2: 85, min: 8 },
      { name: "Men's locker room", place: 'club-lockers', rear: true, m2: 150, min: 11 },
      { name: "Women's locker room", place: 'club-lockers', rear: true, m2: 150, min: 11 },
      { name: 'Club store', place: 'ship-store', m2: 90, min: 8 },
      { name: 'Sail room', place: 'sail-room', m2: 110, min: 9 },
      { name: 'Ballroom', place: 'ballroom', up: true, rear: true, m2: 300, min: 14 },
      { name: 'Grill room', place: 'bistro', up: true, rear: true, m2: 200 },
      { name: "Members' lounge", place: 'yacht-lobby', up: true, lead: true, only: ['fireside lounge', 'half model gallery', 'chart room'] },
      { name: 'Banquet room', place: 'ballroom', up: true, m2: 150, min: 11 },
      { name: 'Library and card room', place: 'club-lobby', up: true, m2: 120, min: 8.5, only: ['fireside lounge', 'club library', 'card room'] },
    ],
    'civic-school': [
      { name: 'Lobby', place: 'school-lobby', lead: true },
      { name: 'Main office', place: 'school-office', m2: 75, min: 7 },
      { name: 'Cafeteria', place: 'school-cafeteria', m2: 220, min: 14 },
      { name: 'Gym', place: 'gym', rear: true, m2: 380, min: 18 },
      { name: 'Auditorium', place: 'auditorium', rear: true, m2: 260, min: 13 },
      { name: 'Band room', place: 'band-room', rear: true, m2: 70, min: 7 },
      { name: "Girls' locker room", place: 'gym-lockers', rear: true, m2: 60, min: 5 },
      { name: "Boys' locker room", place: 'gym-lockers', rear: true, m2: 60, min: 5 },
      { name: 'Library', place: 'school-library', up: true, m2: 130, min: 11 },
      { name: 'Classroom', place: 'classroom', up: true, m2: 75, min: 8, max: 10.5 },
      { name: 'Classroom', place: 'classroom', up: true, rear: true, m2: 75, min: 8, max: 10.5 },
      { name: 'Science lab', place: 'science-lab', up: true, rear: true, m2: 85, min: 9, max: 12 },
      { name: 'Art room', place: 'art-room', up: true, rear: true, m2: 80, min: 8.5, max: 12 },
      { name: 'Classroom', place: 'classroom', up: true, m2: 75, min: 8, max: 10.5 },
    ],
    'civic-fire-station': [
      { name: 'Lobby', place: 'fire-lobby', lead: true },
      { name: 'Engine bays', place: 'engine-bays', rear: true, m2: 260, min: 13 },
      { name: 'Training room', place: 'training-room', m2: 105, min: 8 },
      { name: 'Watch office', place: 'watch-office', m2: 26, min: 4.6 },
      { name: 'Gear room', place: 'turnout-room', rear: true, m2: 36, min: 4.4 },
      { name: 'Wash-down', place: 'wash-down', rear: true, m2: 20, min: 4.2 },
      { name: 'Air tanks', place: 'air-room', rear: true, m2: 20, min: 4.2 },
      { name: 'Hose room', place: 'hose-room', rear: true, m2: 46, min: 5.4 },
      { name: 'Tool shop', place: 'fire-shop', rear: true, m2: 60, min: 5 },
      { name: 'First aid', place: 'first-aid-room', m2: 17, min: 4 },
      { name: 'Medical supplies', place: 'medical-supply', m2: 30, min: 4 },
      { name: 'Day room', place: 'day-room', up: true, m2: 66, min: 7.5 },
      { name: 'Kitchen', place: 'fire-kitchen', up: true, m2: 80, min: 8 },
      { name: 'Chief’s office', place: 'fire-chief', up: true, m2: 40, min: 5 },
      { name: 'Officers', place: 'fire-officers', up: true, m2: 42, min: 5 },
      { name: 'Bunk room', place: 'bunk-room', up: true, rear: true, m2: 14, min: 3.1 },
      { name: 'Bunk room', place: 'bunk-room', up: true, rear: true, m2: 14, min: 3.1 },
      { name: 'Bunk room', place: 'bunk-room', up: true, rear: true, m2: 14, min: 3.1 },
      { name: 'Fitness room', place: 'fire-gym', up: true, rear: true, m2: 48, min: 5.6 },
      { name: 'Locker room', place: 'crew-lockers', up: true, rear: true, m2: 26, min: 4 },
    ],
    'civic-navy-base': [
      { name: 'Quarterdeck', place: 'quarterdeck', lead: true },
      { name: 'Duty office', place: 'duty-office', m2: 38, min: 4.4 },
      { name: 'Personnel office', place: 'navy-personnel', m2: 72, min: 6.5 },
      { name: 'Classroom', place: 'navy-classroom', m2: 60, min: 6.5 },
      { name: 'Security office', place: 'base-security', rear: true, m2: 54, min: 6 },
      { name: 'Armory', place: 'navy-armory', rear: true, m2: 48, min: 6 },
      { name: 'Holding cells', place: 'navy-brig', rear: true, m2: 92, min: 7.6 },
      { name: 'Chapel', place: 'navy-chapel', m2: 60, min: 6.5 },
      { name: 'Command room', place: 'command-room', up: true, m2: 122, min: 7.8 },
      { name: 'Briefing room', place: 'navy-briefing', up: true, m2: 96, min: 7 },
      { name: 'Radio room', place: 'navy-radio-room', up: true, rear: true, m2: 38, min: 4.6 },
      { name: 'Intelligence office', place: 'navy-intelligence', up: true, m2: 68, min: 6.5 },
      { name: 'Charts and plans', place: 'charts-and-plans', up: true, m2: 62, min: 6.5 },
      { name: 'Captain’s office', place: 'captains-office', up: true, m2: 74, min: 7 },
      { name: 'Second in command', place: 'navy-senior-office', up: true, m2: 58, min: 6.5 },
      { name: 'Officers’ wardroom', place: 'wardroom', up: true, m2: 90, min: 7 },
      { name: 'Operations office', place: 'navy-operations', up: true, m2: 92, min: 7 },
      { name: 'Meeting room', place: 'navy-meeting-room', up: true, m2: 70, min: 6.8 },
      { name: 'Secure files', place: 'secure-files', up: true, rear: true, m2: 32, min: 4 },
      { name: 'Night bunks', place: 'night-bunks', up: true, rear: true, m2: 40, min: 5 },
      { name: 'Legal office', place: 'navy-legal', up: true, m2: 54, min: 6.5 },
      { name: 'Records', place: 'navy-records', up: true, rear: true, m2: 40, min: 5 },
    ],
    'civic-airport': [
      { name: 'Lobby and tickets', place: 'airport-lobby', lead: true },
      { name: 'Car rental', place: 'car-rental', m2: 42, min: 5 },
      { name: 'Airport manager', place: 'airport-manager', m2: 48, min: 5.5 },
      { name: 'Boarding lounge', place: 'boarding-lounge', rear: true, m2: 100, min: 7 },
      { name: 'Baggage room', place: 'baggage-room', rear: true, m2: 34, min: 4 },
      { name: 'Flight planning', place: 'flight-planning', rear: true, m2: 40, min: 5 },
      { name: 'Pilots’ lounge', place: 'pilots-lounge', rear: true, m2: 50, min: 5.5 },
      { name: 'Flight simulators', place: 'flight-simulators', up: true, m2: 54, min: 6.5 },
      { name: 'Classroom', place: 'flight-classroom', up: true, m2: 84, min: 7 },
      { name: 'Flight school office', place: 'flight-school-office', up: true, m2: 48, min: 5.5 },
      { name: 'Airport history', place: 'airport-history', up: true, m2: 100, min: 7 },
      { name: 'Airfield radio room', place: 'airport-radio', up: true, rear: true, m2: 70, min: 6.5 },
      { name: 'Flight briefing', place: 'flight-briefing', up: true, rear: true, m2: 48, min: 5.5 },
    ],
    'civic-hospital': [
      { name: 'Main lobby', place: 'hospital-lobby', lead: true },
      { name: 'Check-in', place: 'hospital-check-in', m2: 48, min: 5 },
      { name: 'Emergency waiting', place: 'emergency-waiting', m2: 80, min: 7 },
      { name: 'Triage', place: 'triage', m2: 60, min: 6 },
      { name: 'Emergency ward', place: 'emergency-ward', rear: true, m2: 210, min: 11 },
      { name: 'Trauma room', place: 'trauma-room', rear: true, m2: 36, min: 5.4 },
      { name: 'X-ray', place: 'x-ray-room', rear: true, m2: 56, min: 6 },
      { name: 'CT scan', place: 'ct-suite', rear: true, m2: 72, min: 7 },
      { name: 'Lab', place: 'hospital-lab', rear: true, m2: 46, min: 4.2 },
      { name: 'Pharmacy', place: 'hospital-pharmacy', m2: 56, min: 6 },
      { name: 'Cafeteria', place: 'hospital-cafeteria', m2: 130, min: 9 },
      { name: 'Kitchen', place: 'hospital-kitchen', rear: true, m2: 100, min: 7 },
      { name: 'Operating room', place: 'operating-room', up: true, rear: true, m2: 64, min: 6.4 },
      { name: 'Scrub', place: 'scrub-room', up: true, rear: true, m2: 24, min: 3 },
      { name: 'Recovery', place: 'recovery-ward', up: true, rear: true, m2: 130, min: 7 },
      { name: 'Intensive care', place: 'intensive-care', up: true, m2: 160, min: 7.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Patient room', place: 'patient-room', up: true, m2: 36, min: 4.4 },
      { name: 'Nurses’ station', place: 'nurses-station', up: true, m2: 56, min: 4.2 },
      { name: 'Supplies', place: 'supply-room', up: true, rear: true, m2: 34, min: 4 },
    ],
    'civic-town-hall': [
      { name: 'Lobby', place: 'town-lobby', lead: true },
      { name: 'Town clerk', place: 'town-clerk', m2: 66, min: 6 },
      { name: 'Tax collector', place: 'tax-collector', m2: 60, min: 6 },
      { name: 'Council chamber', place: 'council-chamber', rear: true, m2: 120, min: 9 },
      { name: 'Permits', place: 'permit-office', rear: true, m2: 60, min: 6 },
      { name: 'Town records', place: 'town-records', rear: true, m2: 36, min: 4.6 },
      { name: 'Mayor’s office', place: 'mayors-office', up: true, m2: 76, min: 8 },
      { name: 'Meeting room', place: 'town-meeting-room', up: true, m2: 56, min: 6 },
      { name: 'Assessor', place: 'town-offices', up: true, m2: 70, min: 6 },
      { name: 'Hearing room', place: 'hearing-room', up: true, rear: true, m2: 70, min: 6.5 },
      { name: 'Historical society', place: 'historical-society', up: true, rear: true, m2: 90, min: 7 },
      { name: 'Planning', place: 'town-offices', up: true, rear: true, m2: 60, min: 6 },
      { name: 'Break room', place: 'town-break-room', up: true, rear: true, m2: 40, min: 5 },
    ],
    'civic-police-station': [
      { name: 'Lobby', place: 'police-lobby', lead: true },
      { name: 'Community room', place: 'community-room', m2: 76, min: 7 },
      { name: 'Dispatch', place: 'dispatch-center', m2: 64, min: 7 },
      { name: 'Records', place: 'police-records', m2: 60, min: 6.5 },
      { name: 'Booking and cells', place: 'custody', rear: true, m2: 190, min: 11 },
      { name: 'Patrol room', place: 'patrol-room', rear: true, m2: 90, min: 8 },
      { name: 'Evidence', place: 'evidence-room', rear: true, m2: 56, min: 6.5 },
      { name: 'Armory', place: 'armory', rear: true, m2: 20, min: 3.4 },
      { name: 'Interview room', place: 'interview-room', rear: true, m2: 14, min: 3 },
      { name: 'Detectives', place: 'detective-bureau', up: true, m2: 110, min: 8 },
      { name: 'Chief’s office', place: 'chiefs-office', up: true, m2: 80, min: 8 },
      { name: 'Conference room', place: 'police-conference', up: true, m2: 60, min: 6 },
      { name: 'Break room', place: 'police-break', up: true, m2: 60, min: 6 },
      { name: 'Crime lab', place: 'crime-lab', up: true, rear: true, m2: 56, min: 6.5 },
      { name: 'Fitness room', place: 'police-gym', up: true, rear: true, m2: 90, min: 8 },
      { name: 'Locker room', place: 'police-lockers', up: true, rear: true, m2: 90, min: 8 },
    ],    'civic-museum': [
      { name: 'Lobby', place: 'museum-lobby', lead: true },
      { name: 'Museum shop', place: 'gift-shop', m2: 110, min: 8 },
      { name: 'Museum café', place: 'bakery', m2: 120, min: 9 },
      { name: 'Whaling', place: 'exhibit-whaling', rear: true, m2: 280, min: 14 },
      { name: 'The Golden Age of Jazz', place: 'exhibit-jazz', rear: true, m2: 260, min: 14 },
      { name: 'Collections and loading', place: 'museum-collections', rear: true, m2: 100, min: 8 },
      { name: 'Art studio', place: 'art-room', m2: 80, min: 8.5 },
      { name: 'The History of Photography', place: 'exhibit-photography', up: true, rear: true, m2: 260, min: 14 },
      { name: 'Erasmus Tillby Crowe', place: 'exhibit-painter', up: true, rear: true, m2: 270, min: 14 },
      { name: 'Founders’ Hall', place: 'ballroom', up: true, m2: 220, min: 13 },
      { name: 'Conservation lab', place: 'conservation-lab', up: true, m2: 60, min: 7 },
    ],
  };
  // One hall across the building and the lineup along both sides of it, the lobby at the front door. Null where the
  // floor is too small or too odd a shape for that.
  // tall: { fh } where there are floors above: a stair hall between the lobby and the gallery hall. Its core comes
  // back with the list (list.core), for N.layoutAll to put the stairs in and lay the floors above on.
  const REST = 3.2;
  const restrooms = (l, floor) => l.map((rect, i) => ({ floor, name: ['Women’s restroom', 'Men’s restroom'][i], place: null, own: true, rect: rect.map(r2), seed: 3 + i + floor * 2, areas: [{ id: 'a1', type: 'restroom', rect: rect.map(r2) }] }));
  N.layout = (polys, ways, lineup, floor, roll = 0, tall = null) => {
    const xs = polys.flat().map((p) => p[0]), ys = polys.flat().map((p) => p[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    const main = N.room(polys, [], floor, c, (w, d) => w * d) || null; if (!main) return null;
    const front = ways.filter((o) => o.kind === 'door').sort((a, b) => !!a.porch - !!b.porch || b.w - a.w)[0], s = front ? (Math.abs(front.n[0]) > 0.7 ? (front.n[0] > 0 ? 'e' : 'w') : front.n[1] > 0 ? 'n' : 's') : 's';
    // (worked out with the front down, then turned)
    const f = N.frame({ rect: main }, s, []), W = wide(s === 's' || s === 'n' ? main : [main[1], main[0], main[3], main[2]]), D = areaOf(main) / W; if (W < 14 || D < 11) return null;
    // (how far to move walls at `at` so that none ends in a window of the sides `lines` they run into: k 0, walls
    // across the depth, their windows on the ends; k 1, walls along it, on the back and the front)
    const sills = ways.filter((o) => o.kind !== 'door').map((o) => { const [x, y] = f.to(o.x, o.y), [nx, ny] = [f.to(o.x + o.n[0], o.y + o.n[1])[0] - x, f.to(o.x + o.n[0], o.y + o.n[1])[1] - y]; return { p: [x + E, y + E], k: Math.abs(nx) > 0.7 ? 0 : 1, w: o.w / 2 + 0.12 }; });
    const shy = (at, lines, k, most) => { const on = sills.filter((o) => o.k === k && lines.some((l) => Math.abs(o.p[k] - l) < 0.8)), hits = (d) => at.filter((v) => on.some((o) => Math.abs(o.p[1 - k] - v - d) < o.w)).length; let best = 0, n = hits(0); for (let d = 0.1; n && d <= most + 1e-6; d += 0.1) for (const e of [d, -d]) if (hits(e) < n) { best = e; n = hits(e); } return best; };
    const hall = tall ? (D > 17 ? 2.9 : 3.05) : 2.6, list = lineup.filter((q) => !q.lead && !q.up), lead = lineup.find((q) => q.lead && !q.up), out = []; let core = null;
    const two = D > 17, y00 = two ? r2(D - hall > 17.5 ? Math.max(7.8, Math.min(9, (D - hall) * 0.4)) : 7) : 0, y0 = r2(y00 + shy([y00, y00 + hall], [0, W], 0, two ? 1 : 0)), y1 = r2(y0 + hall), turnBox = (r) => { const b = f.backBox([r[0] - E, r[1] - E, r[2] - E, r[3] - E]); return b; };
    const slice = (l, a, b, ya, yb, take) => { const room = (b - a) * (yb - ya), pick = []; let t = 0; for (const q of l) { if (pick.length && t + q.m2 * 0.45 > room) continue; pick.push(q); t += q.m2; } if (!pick.length) return; const order = roll % 2 ? pick.slice().reverse() : pick; let x = a;
      // (each its share of the width, none under its least where the rest can spare it)
      const ws = order.map((q) => (q.m2 / t) * (b - a)), lack = order.map((q, i) => Math.max(0, (q.min || 0) - ws[i])), give = order.map((q, i) => Math.max(0, ws[i] - (q.min || 5))), n = lack.reduce((s, v) => s + v, 0), g = give.reduce((s, v) => s + v, 0), k = g ? Math.min(1, n / g) : 0; order.forEach((q, i) => (ws[i] += (n ? lack[i] * Math.min(1, g / n) : 0) - give[i] * k));
      // (and none over its most, where another can take the rest)
      const free = order.map((q, i) => (q.max ? 0 : ws[i])).reduce((s, v) => s + v, 0); if (free) { let spare = 0; order.forEach((q, i) => { if (q.max && ws[i] > q.max) { spare += ws[i] - q.max; ws[i] = q.max; } }); order.forEach((q, i) => { if (!q.max) ws[i] += (spare * ws[i]) / free; }); }
      order.forEach((q, i) => { const w = i === order.length - 1 ? b - x : Math.round(ws[i] / G) * G, end = i === order.length - 1 ? b : r2(x + w + shy([x + w], [ya, yb], 1, 0.9)); take(q, [x, ya, end, yb]); x = end; }); };
    const put = (q, r) => out.push({ id: 'z' + (out.length + 1), floor, name: q.name, place: q.place, ...(q.only ? { only: q.only } : {}), rect: turnBox(r), seed: 1 + roll * 13 + out.length });
    const left = list.slice(), use = (q) => left.splice(left.indexOf(q), 1), du = front ? f.to(front.x, front.y)[0] + E : W / 2;
    slice(list.filter((q) => q.rear || !two), 0, W, y1, D, (q, r) => { put(q, r); use(q); });
    if (two) {
      // (the lobby round the front door, out into a wing where the door is on one)
      let a = Math.max(0, Math.round((du - 6.5) / G) * G), b = Math.min(W, a + 13); if (a < 4) a = 0; if (W - b < 4) b = W; let lb = turnBox([a, 0, b, y0]);
      if (front) { const [px, py] = [front.x - front.n[0] * 1.2, front.y - front.n[1] * 1.2], wing = N.at([{ rect: main, floor }], floor, px, py) ? null : N.room(polys, [{ id: 'm', floor, rect: main }], floor, [px, py], (w, d) => w * d); if (wing) { const u = f.toBox(wing); a = Math.max(0, r2(u[0] + E)); b = Math.min(W, r2(u[2] + E)); lb = turnBox([a, 0, b, y0]); lb = [Math.min(lb[0], wing[0]), Math.min(lb[1], wing[1]), Math.max(lb[2], wing[2]), Math.max(lb[3], wing[3])]; } }
      // (the stair hall behind the lobby, the grand stair on one side of it and the elevator on the other)
      if (tall && y0 >= 7) { const SW = 9.8, winged = lb[1] < turnBox([a, 0, b, y0])[1] - 3 || lb[3] > turnBox([a, 0, b, y0])[3] + 3 || lb[0] < turnBox([a, 0, b, y0])[0] - 3 || lb[2] > turnBox([a, 0, b, y0])[2] + 3; if (winged) { const s0 = Math.max(0, Math.min(W - SW, r2(du - 3.1))), whole = [a, 0, b, y0]; core = { s0, s1: r2(s0 + SW), wing: biggest(lb, turnBox([-1, 0, W + 1, D + 1])) }; if (core.wing) { lb = core.wing; a = core.s0; b = core.s1; } else core = null; void whole; } }
      if (lead) out.push({ id: 'z' + (out.length + 1), floor, name: lead.name, place: lead.place, rect: lb.map(r2), seed: 1 + roll * 13 });
      // (the public restrooms beside the stair hall, one over the other on every floor)
      if (core && W - core.s1 > REST + 6) { core.rest = [[core.s1, 0, core.s1 + REST, y0 / 2], [core.s1, y0 / 2, core.s1 + REST, y0]]; b = core.s1 + REST; }
      const wings = [[0, a], [b, W]].filter(([p, q]) => q - p >= 5).sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
      // (the biggest first, each to the wing with the most floor left)
      const into = wings.map(([p, q]) => ({ p, q, room: (q - p) * y0, l: [] })); for (const q of left.slice().sort((u, v) => v.m2 - u.m2)) { const w = into.slice().sort((u, v) => v.room - u.room)[0]; if (w) { w.l.push(q); w.room -= q.m2; } }
      for (const w of into) slice(w.l, w.p, w.q, 0, y0, put);
    }
    out.push({ id: 'h1', floor, hall: true, name: 'Gallery hall', rect: turnBox([0, y0, W, y1]), seed: 1 });
    if (core) out.push({ id: 'h2', floor, hall: true, name: 'Stair hall', rect: turnBox([core.s0, 0, core.s1, y0]), seed: 2 });
    if (core && core.rest) for (const z of restrooms(core.rest.map(turnBox), floor)) out.push(Object.assign({ id: 'z' + (out.length + 1) }, z));
    // (each brought to the building's own walls where they run a little askew)
    const done = out.map((z) => N.resize(z, N.settle(polys, out, floor, z.rect, z.id, 0.45))); done.core = { ...(core || {}), s, W, D, y0, y1, two, turnBox, slice }; return done;
  };
  // Every floor of the building: the ground floor, stairs and elevators, and the floors above on the same halls.
  // P: each floor's outlines; W: each floor's doors and windows. Null where the ground floor can't be laid out.
  // areasOf(place): the kinds of area it can have; once(kind): 'up' | 'ground' for a kind a building has one of.
  N.layoutAll = (P, ways, lineup, roll, fh, { areasOf = () => [], once = () => null } = {}) => {
    const ground = N.layout(P[0], ways[0], lineup, 0, roll, { fh }); if (!ground) return null;
    const c = ground.core, top = P.length - 1, all = ground.slice(), turn = c.turnBox, FACE = { s: { s: 's', n: 'n', e: 'e', w: 'w' }, n: { s: 'n', n: 's', e: 'w', w: 'e' }, e: { s: 'e', e: 'n', n: 'w', w: 's' }, w: { s: 'w', w: 'n', n: 'e', e: 's' } }[c.s];
    const hall = ground.find((z) => z.id === 'h1'), sh = ground.find((z) => z.id === 'h2'), size = (k) => N.shaftSize(k, fh), ups = [];
    // (box in the layout's own meters, front down; face as seen there)
    const shaft = (kind, b, face) => { const z = { id: 's' + (ups.length + 1), floor: 0, to: top, shaft: kind, name: N.SHAFTS[kind].name, rect: N.inside(P[0], turn(b).map(r2)), face: FACE[face], seed: 1 + ups.length }; let t = top; while (t > 0 && !N.fitsShaft(Object.assign({}, z, { to: t }), [...all, ...ups], P)) t--; if (t > 0) ups.push(Object.assign(z, { to: t })); };
    if (sh) { const [gw, gd] = size('grand'), [lw, ld] = size('lift'), y = r2((c.y0 - gd) / 2); shaft('grand', [c.s0 + 0.2, y, c.s0 + 0.2 + gw, y + gd], 's'); shaft('lift', [c.s1 - ld, r2((c.y0 - lw) / 2), c.s1, r2((c.y0 + lw) / 2)], 'w'); }
    // (the stairwell at one end of the gallery hall, the service elevator at the end by the dining room)
    { const [, sd] = size('stairwell'), [, vd] = size('service'), eat = ground.find((z) => /Dining/.test(z.name)), along = c.s === 's' || c.s === 'n' ? 0 : 1, mid = (z) => (z.rect[along] + z.rect[along + 2]) / 2, end0 = turn([0, c.y0, 1, c.y1]), first = eat ? Math.abs(mid(eat) - (end0[along] + end0[along + 2]) / 2) < Math.abs(mid(eat) - mid(hall)) : true;
      shaft('stairwell', first ? [c.W - sd, c.y0, c.W, c.y1] : [0, c.y0, sd, c.y1], first ? 'w' : 'e'); shaft('service', first ? [0, c.y0, vd, c.y1] : [c.W - vd, c.y0, c.W, c.y1], first ? 'e' : 'w'); }
    for (let k = 1; k <= top; k++) {
      const here = [], id = (p) => p + (all.length + here.length + 1) + 'f', put = (q, b, raw) => { const rect = N.settle(P[k], here, k, raw || turn(b), null, 0.45); if (N.fits(P[k], [...here, ...ups], k, rect, null, q.hall)) here.push(Object.assign({ id: id(q.hall ? 'h' : 'z'), floor: k, name: q.name, rect, seed: 2 + roll * 13 + here.length + k * 5 }, q.hall ? { hall: true } : { place: q.place, ...(q.only ? { only: q.only } : {}) })); };
      put({ hall: true, name: 'Gallery hall' }, [0, c.y0, c.W, c.y1]); if (sh) put({ hall: true, name: 'Landing' }, [c.s0, 0, c.s1, c.y0]); if (!here.length) continue;
      const l = lineup.filter((q) => q.up).map((q) => (k === 1 ? q : Object.assign({}, q, { name: q.name + ', floor ' + (k + 1) }))), lead = l.find((q) => q.lead); c.slice(l.filter((q) => q.rear), 0, c.W, c.y1, c.D, put); if (lead && c.wing) put(lead, null, c.wing);
      if (c.rest) for (const z of restrooms(c.rest.map(turn), k)) { const r = N.settle(P[k], here, k, z.rect, null, 0.45); if (N.fits(P[k], [...here, ...ups], k, r)) here.push(N.resize(Object.assign({ id: id('z') }, z), r)); }
      // (the biggest first, each to the side with the most floor left)
      const sides = (sh ? [[0, c.s0], [c.rest ? c.rest[0][2] : c.s1, c.W]] : [[0, c.W]]).filter(([a, b]) => c.y0 > 0 && b - a >= 5).map(([a, b]) => ({ a, b, room: (b - a) * c.y0, l: [] })); for (const q of l.filter((p) => !p.rear && !p.lead).sort((p, q) => q.m2 - p.m2)) { const s = sides.slice().sort((p, q) => q.room - p.room)[0]; if (s) { s.l.push(q); s.room -= q.m2; } } for (const s of sides) c.slice(s.l, s.a, s.b, 0, c.y0, put);
      all.push(...here);
    }
    return [...N.share(all, areasOf, once), ...ups];
  };
  // One library, not one a floor: a kind a building has one of goes to the floor it suits, the quiet ones up and the
  // ones by the door at the bottom, and is sure of its room there. The other places leave it out, and what they
  // had for it goes to the rest of their areas.
  N.share = (list, areasOf, once) => {
    const out = list.map((z) => Object.assign({}, z)), has = (z) => (z.shaft || z.hall || z.areas ? [] : z.only || areasOf(z.place)), kinds = [...new Set(out.flatMap(has))].filter(once);
    for (const k of kinds) { const l = out.filter((z) => has(z).includes(k)); if (l.length < 2) continue; l.sort((a, b) => (once(k) === 'up' ? b.floor - a.floor : a.floor - b.floor) || areaOf(b.rect) - areaOf(a.rect)); l[0].sure = [...(l[0].sure || []), k]; for (const z of l.slice(1)) z.only = has(z).filter((q) => q !== k); }
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
