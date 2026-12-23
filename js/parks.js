// Park layouts (BOSTON_PACKS_PLAN.md "The Common and a public garden"). A park (greenery kind
// 'park') given a layout (g.layout) is laid out inside its outline; nothing is stored but the
// choice, the rest is worked out from the outline every time (and kept while it stands):
//   'common': a town common. A cast-iron fence on a granite kerb round the edge, with a gate where
//   each path comes in; gravel paths from the gates to a round plaza in the middle, where a
//   bandstand stands; a pond in the widest stretch between two paths; an equestrian statue on a
//   granite plinth beside the main path. The pond is a frog pond: a shallow paddling pool in a
//   concrete rim. Parks are not scaled (GTA scale): the paths and pieces are true size, a smaller
//   park just gets fewer of them.
//   'garden': a public garden. The same fence and gates; a long lagoon down the middle, pinched at
//   its waist, where a footbridge on granite piers crosses it; a path round the lagoon, paths in
//   from the gates, flower beds beside them, the statue by the main path.
//   'cemetery': a New Orleans cemetery of above-ground tombs. Wall vaults (a thick plastered wall
//   of burial niches) round the block with one gate in the middle of its longest side; inside, on
//   crushed shell, rows of family tombs back to back facing narrow aisles, a few society tombs,
//   low coping graves; a main avenue in from the gate and a cross avenue. No trees.
//   'tombs': Okinawan hillside family tombs (OKINAWA_PACKS_PLAN.md). Turtleback tombs
//   (kamekobaka: a low curved shell over the vault) and gabled tombs (hafubaka), 5-10 m wide, each
//   with a walled forecourt in front and an arched stone door, facing downhill (out to the nearest
//   edge on flat ground), spread out over the park rather than in rows; trees grow between them.
// The view (view3d rebuildSurfaces) draws the paths as gravel surfaces and the pieces; the fences
// come with the others (view3d allFences); trees keep off the paths, plaza and pond (treegen).
(function () {
  const U = MB.util, G = MB.geom, D = MB.doc, P = MB.poly;
  const Pk = (MB.parks = {});
  Pk.LAYOUTS = [['', 'Open (trees only)'], ['common', 'Town common: fence, paths, bandstand, frog pond, statue'], ['garden', 'Public garden: fence, lagoon and footbridge, flower beds, statue'], ['cemetery', 'Cemetery of above-ground tombs (New Orleans)'], ['fieldhouse', 'Neighbourhood park: fieldhouse and terrace, paths (Chicago)'], ['tombs', 'Hillside family tombs (Okinawa)']];
  const PATH_W = 3.4, GATE_W = 4.6, MIN_AREA = 2500;
  const cache = new WeakMap(); // greenery -> {polygon, layout, out}
  // a park never given a layout takes its regional pack's: every park in a Chicago pack gets a
  // fieldhouse (CHICAGO_PACKS_PLAN.md "a park fieldhouse on each park"); 'open' is Open chosen
  Pk.PACK_LAYOUTS = { 'chi-flats': 'fieldhouse', 'chi-bungalow': 'fieldhouse', 'chi-loop': 'fieldhouse' };
  Pk.kindOf = function (g) {
    if (!g || g.kind !== 'park' || !g.polygon || g.polygon.length < 3) return '';
    if (g.layout) return g.layout === 'open' ? '' : g.layout;
    const B = MB.buildings;
    if (!B || !B.biomeAt) return '';
    const c = P.centroid(g.polygon);
    return Pk.PACK_LAYOUTS[B.biomeAt(c[0], c[1])] || '';
  };

  // the layout of one park: {paths: [shapes], plaza: {c, r}, bandstand: {c, r}, pond: {poly, c} | null,
  // statue: {c, dir} | null, gates: [[x, y]], fence: [[points]]}, or null (no layout, too small)
  Pk.layout = (g) => (MB.lotBake && g ? MB.lotBake.hold(g, 'layout', () => layout(g), 'greenery') : layout(g)); // (as saved with the map: js/lot-bake.js)
  function layout(g) {
    const kind = Pk.kindOf(g);
    if (!kind) return null;
    const c0 = cache.get(g), des = kind === 'fieldhouse' && MB.buildings ? MB.buildings.design(FIELDHOUSE) : null;
    const tv = kind === 'tombs' && MB.terrain ? MB.terrain.version : 0; // (the tombs face downhill)
    if (c0 && c0.polygon === g.polygon && c0.layout === kind && c0.des === des && c0.tv === tv) return c0.out;
    const out = kind === 'common' ? common(g) : kind === 'garden' ? garden(g) : kind === 'cemetery' ? cemetery(g) : kind === 'fieldhouse' ? fieldhouse(g, des) : kind === 'tombs' ? tombs(g) : null;
    cache.set(g, { polygon: g.polygon, layout: kind, des, tv, out });
    return out;
  };
  Pk.all = () => D.list('greenery').map((g) => ({ g, L: Pk.layout(g) })).filter((x) => x.L);

  // the park's outline counter-clockwise, its shape, distance to its edge, and its middle (the
  // centroid if well inside, else the point furthest in); null if it has no middle 12 m clear
  function frame(g) {
    const ring = P.area(g.polygon) < 0 ? g.polygon.slice().reverse() : g.polygon;
    const area = Math.abs(P.area(ring));
    if (area < MIN_AREA) return null;
    const shape = { polygon: ring, holes: g.holes || [] };
    let c = P.centroid(ring);
    const edgeD = (x, y) => G.nearestOnPoly(ring.concat([ring[0]]), x, y).d;
    if (!P.inShape(shape, c[0], c[1]) || edgeD(c[0], c[1]) < 15) {
      const box = G.bbox(ring);
      let best = null;
      for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) {
        const x = box[0] + ((box[2] - box[0]) * i) / 16, y = box[1] + ((box[3] - box[1]) * j) / 16;
        if (!P.inShape(shape, x, y)) continue;
        const d = edgeD(x, y);
        if (!best || d > best.d) best = { d, x, y };
      }
      if (!best || best.d < 12) return null;
      c = [best.x, best.y];
    }
    return { ring, n: ring.length, area, shape, c, edgeD, size: Math.sqrt(area) };
  }
  // the gates: the middle of each long side and each sharp-ish corner, the ones too close in angle
  // (seen from c) to one kept already left out; at most eight, in order of angle
  function gatesOf(ring, c) {
    const n = ring.length, cand = [];
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l >= 30) cand.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w: l });
      const pv = ring[(i + n - 1) % n], ux = a[0] - pv[0], uy = a[1] - pv[1], vx = b[0] - a[0], vy = b[1] - a[1];
      const turn = Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
      if (turn > 0.6 && Math.hypot(ux, uy) > 20 && l > 20) cand.push({ p: a.slice(), w: 25 + turn * 10, corner: true });
    }
    cand.sort((p, q) => q.w - p.w);
    const gates = [];
    for (const k of cand) {
      const ang = Math.atan2(k.p[1] - c[1], k.p[0] - c[0]);
      if (gates.some((q) => Math.abs(Math.atan2(Math.sin(q.ang - ang), Math.cos(q.ang - ang))) < 0.45)) continue;
      gates.push({ p: k.p, ang, corner: !!k.corner, len: Math.hypot(k.p[0] - c[0], k.p[1] - c[1]) });
      if (gates.length >= 8) break;
    }
    return gates.sort((p, q) => p.ang - q.ang);
  }
  const stripOf = (a, b, w) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
    return { polygon: [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], holes: [] };
  };
  const circle = (cc, r, k = 28, sx = 1, sy = 1, rot = 0) => {
    const pts = [];
    for (let i = 0; i < k; i++) {
      const t = (i / k) * Math.PI * 2, x = Math.cos(t) * r * sx, y = Math.sin(t) * r * sy;
      pts.push([cc[0] + x * Math.cos(rot) - y * Math.sin(rot), cc[1] + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    return pts;
  };

  function common(g) {
    const F = frame(g);
    if (!F) return null;
    const { ring, shape, c, edgeD, size } = F, inner = edgeD(c[0], c[1]);
    const plazaR = U.clamp(size * 0.06, 7, 13);
    if (inner < plazaR + 8) return null;
    const gates = gatesOf(ring, c);
    if (gates.length < 2) return null;
    // the paths: a strip from the plaza out to each gate (a metre past the fence), clipped to the
    // park, with the plaza, as gravel
    const strip = stripOf;
    const pieces = [{ polygon: circle(c, plazaR), holes: [] }];
    for (const q of gates) {
      const d = q.len || 1, out = [q.p[0] + ((q.p[0] - c[0]) / d) * 1.2, q.p[1] + ((q.p[1] - c[1]) / d) * 1.2];
      pieces.push(strip(c, out, PATH_W));
    }
    const paths = P.intersect(P.union(pieces, 1), [{ polygon: ring, holes: [] }], 1).map((s) => ({ polygon: P.round(s.polygon), holes: (s.holes || []).map((h) => P.round(h)) }));
    // how far a point stands from the paths' middle lines
    const pathD = (x, y) => Math.min(...gates.map((q) => G.nearestOnPoly([c, q.p], x, y).d));
    // the pond: in the widest gap between two paths, partway out
    let pond = null;
    let gi = 0, gap = -1;
    for (let i = 0; i < gates.length; i++) {
      const a = gates[i].ang, b = gates[(i + 1) % gates.length].ang + (i + 1 === gates.length ? Math.PI * 2 : 0);
      if (b - a > gap) (gap = b - a), (gi = i);
    }
    if (gap > 0.7) {
      const mid = gates[gi].ang + gap / 2, dir = [Math.cos(mid), Math.sin(mid)];
      // how far out the park reaches that way
      let reach = plazaR + 10;
      while (reach < size * 1.5 && P.inShape(shape, c[0] + dir[0] * (reach + 2), c[1] + dir[1] * (reach + 2))) reach += 2;
      const at = plazaR + (reach - plazaR) * 0.52, pc = [c[0] + dir[0] * at, c[1] + dir[1] * at];
      let r = Math.min((reach - plazaR) * 0.26, at * Math.sin(Math.min(gap / 2, 1.2)) * 0.55, 22);
      while (r >= 5 && (pathD(pc[0], pc[1]) < r * 1.3 + PATH_W / 2 + 2 || edgeD(pc[0], pc[1]) < r * 1.3 + 4)) r -= 1;
      if (r >= 5) pond = { kind: 'frog', c: pc.map((v) => U.r2(v)), r: U.r2(r), poly: P.round(circle(pc, r, 24, 1.3, 1, mid)) };
    }
    // the statue: beside the main path (the longest), a third of the way in from its gate, facing out
    let statue = null;
    {
      const q = gates.slice().sort((a, b) => b.len - a.len)[0], d = q.len || 1, ux = (q.p[0] - c[0]) / d, uy = (q.p[1] - c[1]) / d;
      const t = Math.max(plazaR + 6, d * 0.66), off = PATH_W / 2 + 5;
      const sc = [c[0] + ux * t - uy * off, c[1] + uy * t + ux * off];
      if (P.inShape(shape, sc[0], sc[1]) && edgeD(sc[0], sc[1]) > 4 && (!pond || Math.hypot(sc[0] - pond.c[0], sc[1] - pond.c[1]) > pond.r * 1.3 + 6)) statue = { c: sc.map((v) => U.r2(v)), dir: [U.r2(ux), U.r2(uy)] };
    }
    const fence = fenceOf(ring, gates);
    return { kind: 'common', c: c.map((v) => U.r2(v)), plazaR, bandstand: { c: c.map((v) => U.r2(v)), r: Math.min(5, plazaR * 0.55) }, paths, pond, statue, gates: gates.map((q) => q.p), fence, lines: gates.map((q) => [c, q.p]), beds: [], bridge: null };
  }
  // the fence: round the edge 1 m in, broken at each gate
  function fenceOf(ring, gates, inset = 1) {
    const fenceRing = P.offset([{ polygon: ring }], -inset);
    const fr = fenceRing.length ? (P.area(fenceRing[0].polygon) < 0 ? fenceRing[0].polygon.slice().reverse() : fenceRing[0].polygon) : ring;
    const fence = [];
    {
      // walk the ring in short steps, leaving out the stretches near a gate
      const pts = fr.concat([fr[0]]), runs = [];
      let cur = [], last = null;
      const nearGate = (x, y) => gates.some((q) => Math.hypot(x - q.p[0], y - q.p[1]) < (q.w || GATE_W) / 2 + 1);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / 1.5));
        for (let k = 0; k < m; k++) {
          const p = [a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m];
          if (nearGate(p[0], p[1])) {
            // (the run ends at the last step short of the gate)
            if (cur.length && last && last !== cur[cur.length - 1]) cur.push(last);
            if (cur.length >= 2) runs.push(cur);
            cur = [];
            last = null;
          } else {
            if (k === 0 || !cur.length) cur.push(p);
            last = p;
          }
        }
        // (the corner itself, unless at a gate)
        if (!nearGate(b[0], b[1]) && cur.length) cur.push(b.slice());
      }
      if (cur.length >= 2) runs.push(cur);
      // a run that ends where the first began is one fence round the corner
      if (runs.length > 1) {
        const f = runs[0], l = runs[runs.length - 1];
        if (Math.hypot(f[0][0] - l[l.length - 1][0], f[0][1] - l[l.length - 1][1]) < 2) runs[0] = l.concat(f.slice(1)), runs.pop();
      }
      // (only the corners kept, as the fence draws straight runs between its points)
      for (const r of runs) {
        const kept = [r[0]];
        for (let i = 1; i < r.length - 1; i++) {
          const a = kept[kept.length - 1], b = r[i], d = r[i + 1];
          const cr = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]);
          if (Math.abs(cr) > 0.05) kept.push(b);
        }
        kept.push(r[r.length - 1]);
        let len = 0;
        for (let i = 1; i < kept.length; i++) len += Math.hypot(kept[i][0] - kept[i - 1][0], kept[i][1] - kept[i - 1][1]);
        if (len > 1.5) fence.push(kept.map((p) => [U.r2(p[0]), U.r2(p[1])]));
      }
    }
    return fence;
  }

  function garden(g) {
    const F = frame(g);
    if (!F) return null;
    const { ring, shape, c, edgeD } = F;
    // the long way across the park: the main axis of its outline, walked every 2 m
    let sxx = 0, syy = 0, sxy = 0, m = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      for (let j = 0; j < k; j++) {
        const x = a[0] + ((b[0] - a[0]) * j) / k - c[0], y = a[1] + ((b[1] - a[1]) * j) / k - c[1];
        sxx += x * x, syy += y * y, sxy += x * y, m++;
      }
    }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), ax = [Math.cos(th), Math.sin(th)], ac = [-ax[1], ax[0]];
    const reach = (d) => {
      let r = 4;
      while (r < 400 && P.inShape(shape, c[0] + d[0] * (r + 2), c[1] + d[1] * (r + 2))) r += 2;
      return r;
    };
    const A = Math.min(reach(ax), reach([-ax[0], -ax[1]])) * 0.62, B = Math.min(reach(ac), reach([-ac[0], -ac[1]])) * 0.42;
    const LA = Math.min(A, 75), LB = Math.min(B, LA * 0.42);
    if (LA < 18 || LB < 7) return null;
    // the lagoon: long down the axis, pinched at its waist
    const lag = [], at = (u, v) => [c[0] + ax[0] * u + ac[0] * v, c[1] + ax[1] * u + ac[1] * v];
    for (let i = 0; i < 44; i++) {
      const t = (i / 44) * Math.PI * 2, ct = Math.cos(t);
      lag.push(at(ct * LA, Math.sin(t) * LB * (0.45 + 0.9 * Math.abs(ct))));
    }
    const waist = LB * 0.45;
    // the path round it, 3.5 m off its bank; the gates' paths in to the nearest point of that
    const loopD = 3.5 + PATH_W / 2;
    const loopShape = P.offset([{ polygon: lag, holes: [] }], loopD, true)[0];
    if (!loopShape) return null;
    const loop = loopShape.polygon;
    const gates = gatesOf(ring, c);
    if (gates.length < 2) return null;
    const lines = [loop.concat([loop[0]])];
    const lagS = [{ polygon: lag, holes: [] }];
    const pieces = P.diff(P.offset(lagS, 3.5 + PATH_W, true), P.offset(lagS, 3.5, true), 1);
    for (const q of gates) {
      const near = G.nearestOnPoly(loop.concat([loop[0]]), q.p[0], q.p[1]), d = q.len || 1;
      const out = [q.p[0] + ((q.p[0] - c[0]) / d) * 1.2, q.p[1] + ((q.p[1] - c[1]) / d) * 1.2], np = [near.x, near.y];
      pieces.push(stripOf(np, out, PATH_W));
      lines.push([np, q.p]);
    }
    // the footbridge across the waist, the path carried on over it
    const b0 = at(0, -(waist + loopD)), b1 = at(0, waist + loopD);
    pieces.push(stripOf(b0, at(0, -waist + 0.5), PATH_W), stripOf(at(0, waist - 0.5), b1, PATH_W));
    lines.push([b0, b1]);
    const paths = P.intersect(P.union(pieces, 1), [{ polygon: ring, holes: [] }], 1).map((s) => ({ polygon: P.round(s.polygon), holes: (s.holes || []).map((h) => P.round(h)) }));
    const lineD = (x, y) => Math.min(...lines.map((l) => G.nearestOnPoly(l, x, y).d));
    const inLag = (x, y) => P.inShape({ polygon: lag, holes: [] }, x, y);
    // flower beds: beside each gate's path, a third of the way in, both sides; and at the lagoon's ends
    const beds = [];
    const bedAt = (p, rot, rx, ry) => {
      if (!P.inShape(shape, p[0], p[1]) || edgeD(p[0], p[1]) < rx + 3 || inLag(p[0], p[1]) || G.nearestOnPoly(lag.concat([lag[0]]), p[0], p[1]).d < rx + 2) return;
      if (lineD(p[0], p[1]) < PATH_W / 2 + ry + 0.6) return;
      if (beds.some((b) => Math.hypot(b.c[0] - p[0], b.c[1] - p[1]) < b.rx + rx + 1.5)) return;
      beds.push({ c: p.map((v) => U.r2(v)), rx, ry, rot: U.r2(rot), poly: P.round(circle(p, rx, 16, 1, ry / rx, rot)) });
    };
    for (const l of lines.slice(1, 1 + gates.length)) {
      const [np, gp] = l, dx = gp[0] - np[0], dy = gp[1] - np[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, rot = Math.atan2(uy, ux);
      for (const f of [0.35, 0.7]) for (const s of [1, -1]) {
        const off = PATH_W / 2 + 2.6;
        bedAt([np[0] + dx * f - uy * off * s, np[1] + dy * f + ux * off * s], rot, 3.2, 1.5);
      }
    }
    for (const s of [1, -1]) bedAt(at(s * (LA + loopD + 7), 0), th + Math.PI / 2, 4, 2);
    // the statue: beside the longest path in, a little way from its gate, facing out
    let statue = null;
    {
      const l = lines.slice(1, 1 + gates.length).sort((p, q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0];
      const [np, gp] = l, d = Math.hypot(gp[0] - np[0], gp[1] - np[1]) || 1, ux = (gp[0] - np[0]) / d, uy = (gp[1] - np[1]) / d;
      for (const t of [0.5, 0.3, 0.7]) {
        const sc = [np[0] + ux * d * t - uy * (PATH_W / 2 + 5), np[1] + uy * d * t + ux * (PATH_W / 2 + 5)];
        if (d > 14 && P.inShape(shape, sc[0], sc[1]) && edgeD(sc[0], sc[1]) > 4 && !inLag(sc[0], sc[1]) && G.nearestOnPoly(lag.concat([lag[0]]), sc[0], sc[1]).d > 5 && !beds.some((b) => Math.hypot(b.c[0] - sc[0], b.c[1] - sc[1]) < b.rx + 4)) {
          statue = { c: sc.map((v) => U.r2(v)), dir: [U.r2(ux), U.r2(uy)] };
          break;
        }
      }
    }
    return {
      kind: 'garden', c: c.map((v) => U.r2(v)), plazaR: 0, bandstand: null, paths, statue, beds, gates: gates.map((q) => q.p), fence: fenceOf(ring, gates),
      pond: { kind: 'lagoon', c: c.map((v) => U.r2(v)), r: U.r2(LB), poly: P.round(lag) },
      bridge: { a: at(0, -waist - 1.2).map((v) => U.r2(v)), b: at(0, waist + 1.2).map((v) => U.r2(v)), w: PATH_W },
      lines: lines.map((l) => l.map((p) => [U.r2(p[0]), U.r2(p[1])])),
    };
  }

  function cemetery(g) {
    const F = frame(g);
    if (!F) return null;
    const { ring, shape, c } = F;
    const rng = U.mulberry32(MB.buildings.hash('cemetery|' + g.id));
    // the grid runs with the longest side, the gate in its middle
    let li = 0, ll = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > ll) (ll = l), (li = i);
    }
    const a0 = ring[li], b0 = ring[(li + 1) % ring.length], ax = [(b0[0] - a0[0]) / ll, (b0[1] - a0[1]) / ll];
    let ac = [-ax[1], ax[0]]; // (across, pointing in from the gate side)
    const gm = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2];
    if (!P.inShape(shape, gm[0] + ac[0] * 4, gm[1] + ac[1] * 4)) ac = [-ac[0], -ac[1]];
    const WALL = 2.6, gate = { p: gm, w: 5, dir: ac.slice() };
    const walls = fenceOf(ring, [gate], WALL / 2 + 0.05);
    // inside the walls: a 1.6 m walk along them, then the tombs
    const inner = P.offset([{ polygon: ring, holes: [] }], -(WALL + 1.6));
    if (!inner.length) return null;
    const inS = { polygon: inner[0].polygon, holes: [] };
    const L = (u, v) => [gm[0] + ax[0] * u + ac[0] * v, gm[1] + ax[1] * u + ac[1] * v];
    const box = G.bbox(ring);
    const span = Math.hypot(box[2] - box[0], box[3] - box[1]);
    // the avenues: the main one in from the gate (u = 0), a cross one halfway in
    let vFar = WALL;
    while (vFar < span && P.inShape(shape, ...L(0, vFar + 2))) vFar += 2;
    const vMid = vFar / 2, AV = 2.6; // (half widths of the avenues)
    const fits = (pts) => pts.every((p) => P.inShape(inS, p[0], p[1]));
    const tombs = [];
    const ROW = 3.6, AISLE = 2.4;
    // across the block: aisle, a row facing back to it, a row back to back facing on, aisle...
    for (let v = WALL + 1.6 + AISLE; v + 2 * ROW < vFar - WALL - 1.6; v += AISLE + 2 * ROW + 0.3) {
      for (const [v0, face] of [[v, -1], [v + ROW + 0.3, 1]]) {
        if (Math.abs(v0 + ROW / 2 - vMid) < AV + ROW / 2) continue; // (the cross avenue)
        for (const sgn of [1, -1]) {
          let u = AV + 0.4;
          while (u < span) {
            const roll = rng();
            const kind = roll < 0.04 && face === -1 ? 'society' : roll < 0.2 ? 'coping' : roll < 0.25 ? 'empty' : 'family';
            const w = kind === 'society' ? 7 + rng() * 2 : kind === 'coping' ? 1.6 + rng() * 0.6 : 2.1 + rng() * 0.9;
            const d = kind === 'society' ? 2 * ROW + 0.3 : kind === 'coping' ? 2.6 : ROW - 0.2 - rng() * 0.8;
            const u0 = u, u1 = u + w, vv0 = face === -1 ? v0 : v0 + ROW - d, vv1 = vv0 + d;
            const corners = [L(sgn * u0, vv0), L(sgn * u1, vv0), L(sgn * u1, vv1), L(sgn * u0, vv1)];
            if (!corners.every((p) => P.inShape(shape, p[0], p[1]))) break;
            if (kind !== 'empty' && fits(corners)) {
              const cc = L(sgn * (u0 + u1) / 2, (vv0 + vv1) / 2);
              tombs.push({ kind, c: cc.map((x) => U.r2(x)), w: U.r2(w), d: U.r2(d), face: [U.r2(ac[0] * face), U.r2(ac[1] * face)], h: U.r2(kind === 'society' ? 4.2 + rng() * 0.8 : kind === 'coping' ? 0.3 + rng() * 0.4 : 2.2 + rng() * 1.3), seed: Math.floor(rng() * 1e6) });
            }
            u = u1 + (kind === 'society' ? 0.8 : 0.35 + rng() * 0.25);
          }
        }
      }
    }
    if (tombs.length < 6) return null;
    return {
      kind: 'cemetery', c: c.map((v) => U.r2(v)), plazaR: 0, bandstand: null, pond: null, statue: null, beds: [], bridge: null,
      paths: [{ polygon: P.round(P.offset([{ polygon: ring, holes: [] }], -(WALL - 0.2))[0].polygon), holes: [] }], pathColor: '#d9d3c5',
      gates: [gm.map((v) => U.r2(v))], gate: { c: gm.map((v) => U.r2(v)), w: gate.w, dir: ac.map((v) => U.r2(v)) },
      fence: [], walls, tombs, lines: [], interior: true,
    };
  }

  // Okinawan family tombs: each a tomb (u across its front, v out of the front) and a walled
  // forecourt before it; placed by darts thrown at the park, kept apart and 3 m in from the edge
  function tombs(g) {
    const F = frame(g);
    if (!F) return null;
    const { ring, shape, edgeD, area } = F;
    const rng = U.mulberry32(MB.buildings.hash('tombs|' + g.id));
    const Tn = MB.terrain, hAt = (x, y) => (Tn && Tn.heightAt ? Tn.heightAt(x, y) : 0);
    const box = G.bbox(ring), placed = [], out = [];
    const tries = Math.min(600, Math.round(area / 25));
    for (let i = 0; i < tries && placed.length < 40; i++) {
      const x = box[0] + rng() * (box[2] - box[0]), y = box[1] + rng() * (box[3] - box[1]);
      if (!P.inShape(shape, x, y)) continue;
      // downhill, or out to the nearest edge where the ground is flat
      const gx = hAt(x + 3, y) - hAt(x - 3, y), gy = hAt(x, y + 3) - hAt(x, y - 3), gl = Math.hypot(gx, gy);
      let f;
      if (gl / 6 > 0.03) f = [-gx / gl, -gy / gl];
      else {
        const n = G.nearestOnPoly(ring.concat([ring[0]]), x, y), l = Math.hypot(n.x - x, n.y - y) || 1;
        f = [(n.x - x) / l, (n.y - y) / l];
      }
      const kind = rng() < 0.65 ? 'turtle' : 'gable';
      const w = kind === 'turtle' ? 7 + rng() * 3 : 5.5 + rng() * 2.5, d = kind === 'turtle' ? 5 + rng() * 1.5 : 4 + rng() * 1.2;
      const fc = 3.5 + rng() * 2.5, h = kind === 'turtle' ? 2.3 + rng() * 0.7 : 2.0 + rng() * 0.6;
      const t = [-f[1], f[0]], at = (u, v) => [x + t[0] * u + f[0] * v, y + t[1] * u + f[1] * v];
      const hw = w / 2 + 0.3, foot = [at(-hw, -d), at(hw, -d), at(hw, fc), at(-hw, fc)];
      if (!foot.every((q) => P.inShape(shape, q[0], q[1]) && edgeD(q[0], q[1]) > 3)) continue;
      const mid = at(0, (fc - d) / 2), r = Math.hypot(hw, (d + fc) / 2);
      if (placed.some((q) => Math.hypot(q.c[0] - mid[0], q.c[1] - mid[1]) < q.r + r + 2.5)) continue;
      placed.push({ c: mid, r });
      out.push({ kind, c: [U.r2(x), U.r2(y)], face: [U.r2(f[0]), U.r2(f[1])], w: U.r2(w), d: U.r2(d), fc: U.r2(fc), h: U.r2(h), seed: Math.floor(rng() * 1e6), foot: foot.map((q) => [U.r2(q[0]), U.r2(q[1])]) });
    }
    if (out.length < 2) return null;
    return {
      kind: 'tombs', c: F.c.map((v) => U.r2(v)), plazaR: 0, bandstand: null, pond: null, statue: null, beds: [], bridge: null,
      // (the forecourts are its paths, so the map shows them and the view's surfaces pass draws the pieces)
      paths: out.map((q) => { const [fx, fy] = q.face, tx = -fy, ty = fx, hw = q.w / 2 + 0.3, at = (u, v) => [U.r2(q.c[0] + tx * u + fx * v), U.r2(q.c[1] + ty * u + fy * v)]; return { polygon: [at(-hw, 0), at(hw, 0), at(hw, q.fc), at(-hw, q.fc)], holes: [] }; }),
      pathColor: '#d6cfbc', gates: [], fence: [], walls: [], lines: [], okTombs: out, blocks: out.map((q) => q.foot),
    };
  }

  // A Chicago neighbourhood park (CHICAGO_PACKS_PLAN.md "Park fieldhouse"): the park district's
  // fieldhouse (landmark design d-chi-fieldhouse, true size) stands back from the park's longest
  // side, its front to the park, a raised stone terrace across its front with a balustrade and
  // steps down in the middle; concrete paths from the steps to a small plaza in the middle and from
  // there out to the edges. No fence. The building is worked out like an aerial terminal's (view3d
  // terminalBuilding): a design resolved on a lot of its own, not stored in the map.
  const FIELDHOUSE = 'd-chi-fieldhouse', TERRACE_D = 9;
  function fieldhouse(g, des) {
    const F = frame(g), B = MB.buildings;
    if (!F || !des || !B) return null;
    const { ring, shape, c, edgeD } = F, n = ring.length;
    const design = Object.assign({}, des, { setback: 0 });
    const inside = (pts, m) => pts.every((p) => P.inShape(shape, p[0], p[1]) && edgeD(p[0], p[1]) >= m);
    const edges = [];
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l >= 40) edges.push({ a, b, l });
    }
    edges.sort((p, q) => q.l - p.l);
    let found = null;
    for (const e of edges.slice(0, 4)) {
      const t = [(e.b[0] - e.a[0]) / e.l, (e.b[1] - e.a[1]) / e.l], nIn = [-t[1], t[0]], mid = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
      for (const depth of [18, 24, 32]) {
        const p = [mid[0] + nIn[0] * depth, mid[1] + nIn[1] * depth];
        const lot = Object.assign({ id: 'park-fh-lot' }, B.freeLot(design, p[0], p[1], nIn));
        const b = { id: 'park-fh-' + g.id, seed: g.id + ':fieldhouse', buildingType: 'landmark' };
        b.resolved = B.resolveWith(b, lot, design);
        const r = b.resolved;
        if (!r || !r.footprint || r.footprint.length < 3) continue;
        const polys = [r.footprint, ...(r.sections || []).map((s) => s.footprint).filter((f) => f && f.length >= 3)];
        // the terrace: out from the main block's front wall (the edge facing into the park)
        const fp = r.footprint, fc = P.centroid(fp);
        let best = -Infinity, e0 = null, e1 = null;
        for (let i = 0; i < fp.length; i++) {
          const q0 = fp[i], q1 = fp[(i + 1) % fp.length], m = [(q0[0] + q1[0]) / 2 - fc[0], (q0[1] + q1[1]) / 2 - fc[1]];
          const d = m[0] * nIn[0] + m[1] * nIn[1];
          if (d > best) (best = d), (e0 = q0), (e1 = q1);
        }
        const out = (q, k) => [q[0] + nIn[0] * k, q[1] + nIn[1] * k];
        const terrace = [e0, e1, out(e1, TERRACE_D), out(e0, TERRACE_D)].map((q) => q.map((v) => U.r2(v)));
        if (!inside(polys.flat(), 2) || !inside(terrace, 2)) continue;
        // the park's middle must stay clear of it, for the plaza
        const near = (x, y, m) => polys.concat([terrace]).some((q) => G.pointInPoly(q, x, y) || G.nearestOnPoly(q.concat([q[0]]), x, y).d < m);
        if (near(c[0], c[1], 12)) continue;
        const sm = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2];
        found = { b, polys, terrace, near, nIn, steps: out(sm, TERRACE_D + 2.4).map((v) => U.r2(v)), front: [e0, e1] };
        break;
      }
      if (found) break;
    }
    if (!found) return null;
    const { b, polys, terrace, near, nIn, steps } = found;
    const plazaR = 6;
    // paths out to the edges, but none through the fieldhouse or its terrace
    const gates = gatesOf(ring, c).filter((q) => {
      for (let k = 0; k <= 1.0001; k += 2 / Math.max(2, q.len)) if (near(c[0] + (q.p[0] - c[0]) * k, c[1] + (q.p[1] - c[1]) * k, PATH_W / 2 + 1)) return false;
      return true;
    });
    const pieces = [{ polygon: circle(c, plazaR), holes: [] }, stripOf(steps, c, PATH_W)];
    for (const q of gates) {
      const d = q.len || 1;
      pieces.push(stripOf(c, [q.p[0] + ((q.p[0] - c[0]) / d) * 1.2, q.p[1] + ((q.p[1] - c[1]) / d) * 1.2], PATH_W));
    }
    const blocks = polys.concat([terrace]).map((q) => ({ polygon: q, holes: [] }));
    const paths = P.diff(P.intersect(P.union(pieces, 1), [{ polygon: ring, holes: [] }], 1), blocks, 1).map((s) => ({ polygon: P.round(s.polygon), holes: (s.holes || []).map((h) => P.round(h)) }));
    return {
      kind: 'fieldhouse', c: c.map((v) => U.r2(v)), plazaR, bandstand: null, paths, pond: null, statue: null, beds: [], bridge: null,
      gates: gates.map((q) => q.p), fence: [], lines: [[steps, c], ...gates.map((q) => [c, q.p])], pathColor: '#c4c0b6',
      building: b, terrace: { poly: terrace, dir: nIn.map((v) => U.r2(v)), steps }, blocks: polys.concat([terrace]),
    };
  }

  // ---- for the view and the trees ----------------------------------------------------------
  // the paths as gravel surfaces (view3d rebuildSurfaces)
  Pk.surfaces = function () {
    const out = [];
    for (const { L } of Pk.all()) for (const s of L.paths) out.push({ polygon: s.polygon, holes: s.holes, _type: { pat: 'gravel', color: L.pathColor || '#bdb092' } });
    return out;
  };
  // the fences (view3d allFences, fences.js's map drawing)
  Pk.fences = function () {
    const out = [];
    for (const { g, L } of Pk.all()) {
      L.fence.forEach((points, i) => out.push({ id: 'park-' + g.id + '-' + i, points, style: 'wrought-iron', height: 1.25, park: true }));
      (L.walls || []).forEach((points, i) => out.push({ id: 'park-' + g.id + '-w' + i, points, style: 'oven-wall', park: true }));
    }
    return out;
  };
  // whether a tree at (x, y) in greenery g would stand on a path, the plaza, the pond or a piece
  Pk.keepsClear = (g, x, y) => Pk.clearOf(Pk.layout(g), x, y);
  // (the same for a layout already in hand: treegen asks once per park, not once per tree)
  Pk.clearOf = function (L, x, y) {
    if (!L) return false;
    if (L.interior) return true; // (a cemetery: no trees inside its walls)
    if (L.plazaR && Math.hypot(x - L.c[0], y - L.c[1]) < L.plazaR + 3) return true;
    if (L.pond) {
      if (L.pond.kind === 'lagoon') {
        if (P.inShape({ polygon: L.pond.poly, holes: [] }, x, y) || G.nearestOnPoly(L.pond.poly.concat([L.pond.poly[0]]), x, y).d < 3) return true;
      } else if (Math.hypot(x - L.pond.c[0], y - L.pond.c[1]) < L.pond.r * 1.3 + 3) return true;
    }
    if (L.statue && Math.hypot(x - L.statue.c[0], y - L.statue.c[1]) < 6) return true;
    for (const b of L.beds || []) if (Math.hypot(x - b.c[0], y - b.c[1]) < b.rx + 1.5) return true;
    for (const q of L.blocks || []) if (G.pointInPoly(q, x, y) || G.nearestOnPoly(q.concat([q[0]]), x, y).d < 3) return true; // (a fieldhouse and its terrace)
    for (const l of L.lines) if (G.nearestOnPoly(l, x, y).d < PATH_W / 2 + 2.5) return true;
    return false;
  };

  // ---- the greenery inspector: a park's layout ------------------------------------------------
  const def = MB.areas && MB.areas.defs && MB.areas.defs.greenery;
  if (def) {
    const base = def.inspectExtra;
    def.inspectExtra = function (objs) {
      const out = base ? base(objs) : [];
      if (objs.length !== 1 || objs[0].kind !== 'park') return out;
      const g = objs[0], ui = MB.ui, L = Pk.layout(g);
      const rows = [
        ui.title('Layout'),
        ui.field('Layout', ui.select(Pk.kindOf(g), Pk.LAYOUTS, (v) => D.transact('Change park layout', () => D.update('greenery', g.id, { layout: v || 'open' })))),
      ];
      const kind = Pk.kindOf(g);
      if (!g.layout && kind) rows.push(ui.note('This regional pack lays out its parks this way; choose Open to leave it plain.'));
      if (kind && !L) rows.push(ui.note('Too small or too narrow for this layout: it needs about 50 × 50 m.'));
      else if (kind === 'common') rows.push(ui.note('An iron fence with a gate where each path comes in, gravel paths to a bandstand in the middle, a frog pond and a statue where there is room.'));
      else if (kind === 'cemetery') rows.push(ui.note('Wall vaults round the block with a gate in the longest side; rows of whitewashed family tombs back to back along shell aisles, a few society tombs, low coping graves; an avenue in from the gate and one across.'));
      else if (kind === 'tombs') rows.push(ui.note('Turtleback and gabled family tombs spread over the park, each with a walled forecourt and a stone door, facing downhill (out to the nearest edge where it is flat); trees grow between them. It needs about 50 \u00d7 50 m.'));
      else if (kind === 'fieldhouse') rows.push(ui.note('The park district\u2019s fieldhouse back from the longest side, a stone terrace with a balustrade across its front, concrete paths from its steps to a plaza and out to the edges. It needs about 80 \u00d7 70 m.'));
      else if (kind === 'garden') rows.push(ui.note('An iron fence and gates, a lagoon down the middle with a footbridge over its waist, a path round it, flower beds beside the paths and a statue.'));
      return rows.concat(out);
    };
  }
})();
