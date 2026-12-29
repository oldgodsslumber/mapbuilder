// Surfaces: ground coverings painted with a brush or clicked out as a polygon: wooden docks,
// gravel, concrete, mud and the like. Decoration only: lots and roads take no notice of them,
// though fill trees keep off them. Stored in world.surfaces as {id, polygon, holes?, kind, angle?}.
// pat: the pattern the 3D view draws. raised: metres the top stands above the water (docks and
// quays). wall: solid sides down to the bed instead of piles. beach: sand that runs on under the water.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, G = MB.geom, P = MB.poly, V = MB.view;
  const S = (MB.surfaces = { PATH: 'surfaces' });

  S.TYPES = [
    { id: 'dock', group: 'Wood', name: 'Wooden dock', pat: 'plank', color: '#8a6d4b', raised: 0.6 },
    { id: 'boardwalk', group: 'Wood', name: 'Boardwalk', pat: 'plank', color: '#a39c8e' },
    { id: 'decking', group: 'Wood', name: 'Wood decking', pat: 'plank', color: '#9c6b43' },
    { id: 'quay', group: 'Waterfront', name: 'Stone quay', pat: 'flag', color: '#8f8b83', raised: 1.1, wall: true },
    { id: 'quay-concrete', group: 'Waterfront', name: 'Concrete wharf', pat: 'concrete', color: '#a9a69e', raised: 1.3, wall: true },
    { id: 'beach', group: 'Waterfront', name: 'Beach', pat: 'beach', color: '#e2d2a4', beach: true },
    { id: 'concrete', group: 'Paved', name: 'Concrete', pat: 'concrete', color: '#b3b0a8' },
    { id: 'asphalt', group: 'Paved', name: 'Asphalt', pat: 'asphalt', color: '#55585e' },
    { id: 'cobblestone', group: 'Paved', name: 'Cobblestone', pat: 'cobble', color: '#827c74' },
    { id: 'brick', group: 'Paved', name: 'Brick paving', pat: 'brick', color: '#9c5a46' },
    { id: 'flagstone', group: 'Paved', name: 'Flagstone', pat: 'flag', color: '#96928a' },
    { id: 'parking', group: 'Parking', name: 'Parking lot', pat: 'asphalt', color: '#4b4e54', parking: true },
    { id: 'parking-concrete', group: 'Parking', name: 'Parking lot (concrete)', pat: 'concrete', color: '#aeaba3', parking: true },
    { id: 'gravel', group: 'Loose', name: 'Gravel', pat: 'gravel', color: '#aaa499' },
    { id: 'sand', group: 'Loose', name: 'Sand', pat: 'sand', color: '#d9c99c' },
    { id: 'dirt', group: 'Loose', name: 'Bare dirt', pat: 'dirt', color: '#8b7150' },
    { id: 'mud', group: 'Loose', name: 'Mud', pat: 'mud', color: '#5e4c39' },
    { id: 'mulch', group: 'Loose', name: 'Bark mulch', pat: 'mulch', color: '#6b4a33' },
    { id: 'flowers', group: 'Loose', name: 'Flower bed', pat: 'flowers', color: '#4f7f3c' },
    { id: 'grass', group: 'Natural', name: 'Green grass', pat: 'grass', color: '#54692f' },
    { id: 'grass-dry', group: 'Natural', name: 'Dry grass', pat: 'grass', color: '#8f7d49' },
    { id: 'grass-worn', group: 'Natural', name: 'Worn grass', pat: 'worn', color: '#5c6835' },
    { id: 'rock', group: 'Natural', name: 'Bare rock', pat: 'rock', color: '#8d877c' },
    { id: 'pebbles', group: 'Natural', name: 'Pebbles', pat: 'pebbles', color: '#a89c88' },
    { id: 'forest-floor', group: 'Natural', name: 'Forest floor', pat: 'forest', color: '#65503a' },
    { id: 'cracked', group: 'Natural', name: 'Cracked dry earth', pat: 'cracked', color: '#b09a78' },
    { id: 'snow', group: 'Natural', name: 'Snow', pat: 'snow', color: '#e9eef2' },
  ];
  S.PATS = ['plank', 'gravel', 'concrete', 'asphalt', 'cobble', 'brick', 'flag', 'sand', 'dirt', 'mud', 'mulch', 'flowers', 'turf', 'beach', 'fairway', 'green', 'rough', 'tee', 'grass', 'worn', 'rock', 'pebbles', 'forest', 'cracked', 'snow', 'soil', 'hay', 'vines', 'paddy', 'stubble', 'straw', 'track', 'crops', 'corn', 'coil']; // (fairway to tee: golf.js; soil to track: a farm's fields, crops: painted farmland)
  // how far in from its outline each frays into the ground round it (loose), or lets a little green creep over it (paving), in meters
  S.EDGE = { gravel: 1.3, sand: 2.6, dirt: 2.4, mud: 2.2, mulch: 0.6, grass: 1.8, worn: 2.6, rock: 1.8, pebbles: 1.8, forest: 2.8, cracked: 2.2, snow: 2.8, crops: 1.4, concrete: 0.3, asphalt: 0.4, cobble: 0.6, brick: 0.4, flag: 0.5 };
  S.type = (s) => S.TYPES.find((t) => t.id === (s && s.kind)) || S.TYPES.find((t) => t.id === 'concrete');
  // The direction the pattern runs, radians: the one set by hand, or along the longest side.
  S.angle = function (s) {
    if (s.angle != null) return (s.angle * Math.PI) / 180;
    let best = 0, ang = 0;
    const p = s.polygon;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > best) {
        best = l;
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      }
    }
    return ang;
  };

  // ---- raised decks ------------------------------------------------------------------------
  // A dock, quay or wharf is level, a set height above the water it is painted over (the sea, or
  // the highest pond/river it touches), and never lower than just above the ground. Anything
  // placed on one (a tree, a building, a prop) stands on that deck, not on the ground under it.
  S.deckLevel = function (s, t) {
    const Tn = MB.terrain;
    t = t || S.type(s);
    if (!t.raised || !s.polygon || s.polygon.length < 3) return null;
    const shape = { polygon: s.polygon, holes: s.holes || [] }, box = G.bbox(s.polygon);
    let lvl = Tn.exists() ? Tn.seaLevel() : Tn.BASE - 0.4;
    for (const w of D.list('water')) {
      if (!w.polygon || w.polygon.length < 3) continue;
      const wl = Tn.waterLevel(w);
      if (wl <= lvl || !G.boxOverlap(G.bbox(w.polygon), box)) continue;
      const ws = { polygon: w.polygon, holes: w.holes || [] };
      if (s.polygon.some((p) => P.inShape(ws, p[0], p[1])) || P.intersect([shape], [ws], 0).length) lvl = wl;
    }
    return lvl + t.raised;
  };
  let decks = null; // [{shape, box, deck}], dropped when a surface, the water or the sea level changes
  D.on('op', (op) => {
    if (/^surfaces$|^water$|^terrain$/.test(op.path)) decks = null;
  });
  D.on('load', () => (decks = null));
  S.decks = function () {
    if (!decks) {
      decks = [];
      for (const s of D.list(S.PATH)) {
        const deck = S.deckLevel(s);
        if (deck != null) decks.push({ shape: { polygon: s.polygon, holes: s.holes || [] }, box: G.bbox(s.polygon), deck });
      }
    }
    return decks;
  };
  // The top of whatever deck covers (x, y), or null where there is none. The deck's surface is
  // drawn at max(deck, ground + 0.14), so this matches what you see.
  S.deckAt = function (x, y) {
    let top = null;
    for (const d of S.decks()) {
      if (x < d.box[0] || x > d.box[2] || y < d.box[1] || y > d.box[3] || !P.inShape(d.shape, x, y)) continue;
      top = Math.max(top == null ? -Infinity : top, d.deck);
    }
    return top == null ? null : Math.max(top, MB.terrain.groundAt(x, y) + 0.14);
  };
  // The ground something placed at (x, y) stands on: the deck there, or else the terrain.
  S.standAt = function (x, y) {
    const g = MB.terrain.groundAt(x, y), d = S.deckAt(x, y);
    return d == null ? g : Math.max(g, d);
  };

  // A building's ground z, lifted onto any deck under its footprint (corners and middle).
  S.liftPad = function (b, z) {
    const fp = b.resolved && b.resolved.footprint;
    if (!fp || !fp.length || !S.decks().length) return z;
    let cx = 0, cy = 0;
    for (const p of fp) {
      cx += p[0] / fp.length;
      cy += p[1] / fp.length;
      const d = S.deckAt(p[0], p[1]);
      if (d != null) z = Math.max(z, d);
    }
    const d = S.deckAt(cx, cy);
    return d != null ? Math.max(z, d) : z;
  };

  // ---- parking lots ------------------------------------------------------------------------
  // A parking lot is a surface that stripes itself; nothing is stored but the outline, the
  // direction and the stall angle. Stalls first line the lot's edges, following them round
  // bends, wherever there is room for a stall and a driving aisle in front of it; whatever is
  // left in the middle is filled with straight double rows. An edge that meets other paving
  // (a painted driveway, another lot) is left open as the way in.
  // Returns {lines: [[x0, y0, x1, y1]], spaces: [[x, y, deg]], count, quads, mouths}. No stall
  // stands across a way in from the road (access.js).
  const STALL_W = 2.5, STALL_L = 5, EDGE = 0.25, TURN = 6, HARD = (S.HARD = { asphalt: 1, concrete: 1, cobble: 1, brick: 1, flag: 1, gravel: 1 }); // paving a lot can be driven in from
  const lotCache = new WeakMap(); // polygon -> {key, value}
  let rev = 0; // the striping depends on the other paving and on the ways in from the roads (access.js)
  D.on('op', (op) => {
    if (/^surfaces$|^roads\.|^lots$/.test(op.path)) rev++;
  });
  D.on('load', () => rev++);
  // do two convex quads overlap by more than a sliver?
  const overlap = (A, B) => {
    for (const Q of [A, B]) {
      for (let i = 0; i < 4; i++) {
        const p = Q[i], q = Q[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, ny = (p[0] - q[0]) / l;
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (const v of A) {
          const d = v[0] * nx + v[1] * ny;
          if (d < a0) a0 = d;
          if (d > a1) a1 = d;
        }
        for (const v of B) {
          const d = v[0] * nx + v[1] * ny;
          if (d < b0) b0 = d;
          if (d > b1) b1 = d;
        }
        if (a1 - b0 < 0.08 || b1 - a0 < 0.08) return false;
      }
    }
    return true;
  };
  const boxOf = (q) => [Math.min(q[0][0], q[1][0], q[2][0], q[3][0]), Math.min(q[0][1], q[1][1], q[2][1], q[3][1]), Math.max(q[0][0], q[1][0], q[2][0], q[3][0]), Math.max(q[0][1], q[1][1], q[2][1], q[3][1])];
  const apart = (a, b) => a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1];
  S.parking = function (s) {
    const none = { lines: [], spaces: [], count: 0 };
    if (!S.type(s).parking || !s.polygon || s.polygon.length < 3) return none;
    const sa = s.stallAngle === 45 || s.stallAngle === 60 ? s.stallAngle : 90;
    const key = rev + '|' + sa + '|' + (s.angle == null ? 'a' : s.angle) + '|' + (s.holes ? s.holes.length + ':' + s.holes.reduce((n, h) => n + h.length, 0) : 0);
    const had = lotCache.get(s.polygon);
    if (had && had.key === key) return had.value;
    const th = (sa * Math.PI) / 180;
    const depth = sa === 90 ? STALL_L : STALL_L * Math.sin(th) + STALL_W * Math.cos(th); // of a row, square to the aisle
    const aisle = sa === 90 ? 5.5 : sa === 60 ? 4.6 : 3.7, step = STALL_W / Math.sin(th), lean = sa === 90 ? 0 : depth / Math.tan(th);
    const shape = { polygon: s.polygon, holes: s.holes || [] };
    const inside = (x, y) => P.inShape(shape, x, y);
    // other paving this lot can be entered from
    const lotBox = G.bbox(s.polygon, 5);
    const paved = D.list(S.PATH).filter((o) => o !== s && o.id !== s.id && o.polygon && o.polygon.length > 2 && HARD[S.type(o).pat] && G.boxOverlap(G.bbox(o.polygon), lotBox)).map((o) => ({ polygon: o.polygon, holes: o.holes || [] }));
    const open = (x, y) => paved.some((o) => P.inShape(o, x, y));

    const drivable = (x, y) => inside(x, y) || open(x, y); // an aisle may run on a driveway painted beside the lot
    // the ways in from the road (access.js): no stall stands across one
    const ways = MB.access ? MB.access.lotEntries(s).map((e) => MB.access.corridor(s, e)).filter(Boolean) : [];
    const stalls = [], lines = [], spaces = [], mouths = [];
    let needAisle = true;
    // One stall: f0 -> f1 is its mouth on the aisle (one step long), (nx, ny) points from the
    // mouth to the back, sh slides the back along the row (angled stalls).
    const place = (f0, f1, nx, ny, sh, turn) => {
      const l = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) || 1, tx = (f1[0] - f0[0]) / l, ty = (f1[1] - f0[1]) / l;
      const b0 = [f0[0] + nx * depth + tx * sh, f0[1] + ny * depth + ty * sh], b1 = [f1[0] + nx * depth + tx * sh, f1[1] + ny * depth + ty * sh];
      const q = [f0, f1, b1, b0], cx = (f0[0] + f1[0] + b0[0] + b1[0]) / 4, cy = (f0[1] + f1[1] + b0[1] + b1[1]) / 4;
      if (!inside(cx, cy)) return false;
      for (const p of q) if (!inside(p[0] + (cx - p[0]) * 0.03, p[1] + (cy - p[1]) * 0.03)) return false;
      for (const w of ways) if (overlap(q, w)) return false;
      // the aisle in front: clear of stalls and inside the lot
      const g0 = [f0[0] + tx * 0.3, f0[1] + ty * 0.3], g1 = [f1[0] - tx * 0.3, f1[1] - ty * 0.3];
      const az = [g0, g1, [g1[0] - nx * aisle, g1[1] - ny * aisle], [g0[0] - nx * aisle, g0[1] - ny * aisle]];
      if (needAisle) for (const h of [0.5, 1]) for (const m of [0, 0.5, 1]) if (!drivable(g0[0] + (g1[0] - g0[0]) * m - nx * aisle * h, g0[1] + (g1[1] - g0[1]) * m - ny * aisle * h)) return false;
      if (turn) for (const d of [-(l / 2 + TURN), l / 2 + TURN]) if (!inside(cx + tx * d, cy + ty * d)) return false; // room to turn round the end of a middle row
      const qb = boxOf(q), ab = boxOf(az);
      for (const o of stalls) {
        if (!apart(qb, o.qb) && overlap(q, o.q)) return false;
        if (!apart(qb, o.ab) && overlap(q, o.az)) return false;
        if (!apart(ab, o.qb) && overlap(az, o.q)) return false;
      }
      stalls.push({ q, az, qb, ab });
      spaces.push([U.r2(cx), U.r2(cy), Math.round((Math.atan2(b0[1] - f0[1], b0[0] - f0[0]) * 180) / Math.PI)]);
      mouths.push([U.r2((f0[0] + f1[0]) / 2), U.r2((f0[1] + f1[1]) / 2)]);
      for (const [p, e] of [[f0, b0], [f1, b1]]) {
        // neighbours share a line, also round a bend where their sides do not quite meet
        if (lines.some((o) => Math.abs(o[0] - p[0]) + Math.abs(o[1] - p[1]) < 0.7 && Math.abs(o[2] - e[0]) + Math.abs(o[3] - e[1]) < 0.7)) continue;
        lines.push([U.r2(p[0]), U.r2(p[1]), U.r2(e[0]), U.r2(e[1])]);
      }
      return true;
    };
    // A row of stalls along a line, sliding on past anything in the way. side: +1 = stalls
    // stand to the left of the line, -1 = to the right, 0 = whichever side is inside the lot
    // (a lot edge). inset: how far the backs stand off the line.
    const row = (pts, side, inset, way, turn, edge) => {
      const cum = G.cum(pts), len = cum[cum.length - 1];
      if (len < step) return;
      let at = ((len % step) / 2) || 0;
      while (at + step <= len + 1e-6) {
        const a = G.polyAt(pts, cum, at), b = G.polyAt(pts, cum, at + step);
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / l, ty = (b.y - a.y) / l, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        let sd = side;
        if (!sd) sd = inside(mx - ty * 0.8, my + tx * 0.8) ? 1 : inside(mx + ty * 0.8, my - tx * 0.8) ? -1 : 0;
        let ok = false;
        if (sd) {
          const ix = -ty * sd, iy = tx * sd; // from the line towards the stalls' mouths
          const isOpen = edge && [1, 2.5, 4].some((d) => open(mx - ix * d, my - iy * d));
          if (!isOpen) {
            const off = inset + depth, sh = lean * way;
            const f0 = [a.x + ix * off, a.y + iy * off], f1 = [f0[0] + tx * step, f0[1] + ty * step];
            ok = place(f0, f1, -ix, -iy, sh, turn);
          }
        }
        at += ok ? step : 0.5;
      }
    };
    // 1. round the edges: runs of edge between sharp corners, longest first
    const chains = [];
    for (const ring of [shape.polygon, ...shape.holes]) {
      const n = ring.length, cut = [];
      for (let i = 0; i < n; i++) {
        const p = ring[(i + n - 1) % n], c = ring[i], q = ring[(i + 1) % n];
        const a0 = Math.atan2(c[1] - p[1], c[0] - p[0]), a1 = Math.atan2(q[1] - c[1], q[0] - c[0]);
        let d = Math.abs(a1 - a0);
        if (d > Math.PI) d = 2 * Math.PI - d;
        if (d > 0.5) cut.push(i);
      }
      if (!cut.length) chains.push(ring.concat([ring[0]]));
      else {
        for (let k = 0; k < cut.length; k++) {
          const from = cut[k], to = cut[(k + 1) % cut.length], pts = [];
          for (let i = from; ; i = (i + 1) % n) {
            pts.push(ring[i]);
            if (i === to && pts.length > 1) break;
          }
          chains.push(pts);
        }
      }
    }
    const ang = S.angle(s), cs = Math.cos(ang), sn = Math.sin(ang), o = s.polygon[0];
    const toW = (u, v) => [o[0] + u * cs - v * sn, o[1] + u * sn + v * cs];
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of s.polygon) {
      const dx = p[0] - o[0], dy = p[1] - o[1], u = dx * cs + dy * sn, v = dy * cs - dx * sn;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    // a strip too narrow for a stall and an aisle is a row of stalls reached from outside it
    if (v1 - v0 < EDGE + depth + aisle) needAisle = false;
    const lenOf = (pts) => { const c = G.cum(pts); return c[c.length - 1]; };
    chains.map((c) => [c, lenOf(c)]).sort((x, y) => y[1] - x[1]).forEach(([c]) => row(c, 0, EDGE, 1, false, true));
    // 2. the middle: straight double rows along the lot's direction, served by the edge rows' aisles
    const band = EDGE + depth + aisle, span = v1 - v0 - 2 * band, mod = 2 * depth + aisle;
    const k = Math.floor((span + aisle + 0.01) / mod);
    if (k >= 1) {
      const start = v0 + band + (span - (k * mod - aisle)) / 2;
      for (let i = 0; i < k; i++) {
        const v = start + i * mod + depth, line = [toW(u0, v), toW(u1, v)];
        row(line, -1, 0, i % 2 ? 1 : -1, true, false);
        row(line, 1, 0, i % 2 ? 1 : -1, true, false);
      }
    } else if (span >= depth) {
      const v = v0 + band + (span - depth) / 2;
      row([toW(u0, v), toW(u1, v)], 1, 0, 1, true, false);
    }
    // (quads and mouths: each stall's outline and the middle of its open end, for access.js)
    const value = { lines, spaces, count: spaces.length, quads: stalls.map((st) => st.q), mouths };
    lotCache.set(s.polygon, { key, value });
    return value;
  };

  // The panel's ways in for one parking lot (access.js): each on its road, how far the drive is,
  // which way cars may go, and a way to remove it; add one by clicking the lot's edge, turn them
  // all off, or go back to working them out.
  function waysIn(s, ui) {
    const Ac = MB.access, h = U.h, Rd = MB.roads;
    const place = Ac.lot(s), ents = place.entries;
    const manual = Array.isArray(s.access), off = s.access === 'none';
    const setAccess = (v, label) => D.transact(label, () => D.update(S.PATH, s.id, { access: v }));
    const asManual = () => ents.filter((e) => e.at != null).map((e) => ({ at: e.at, lanes: e.lanes }));
    const roadName = (e) => {
      const sg = e.seg && Rd.seg(e.seg);
      return sg ? (sg.name || Rd.type(sg).name) : 'no road within ' + Ac.REACH + ' m';
    };
    const out = [ui.readout('Ways in', off ? 'None (turned off)' : ents.length ? ents.length + (manual ? ' (set by hand)' : ' (worked out)') : 'None: no road within ' + Ac.REACH + ' m')];
    ents.forEach((e, i) => {
      const what = roadName(e) + (e.drive != null ? ', ' + Math.round(e.drive) + ' m drive' : '') + (e.via ? ', over painted paving' : '');
      out.push(h('div', { class: 'field' }, h('span', { title: what }, 'Way in ' + (i + 1)),
        h('span', { style: { display: 'flex', gap: '4px' } }, ui.select(e.lanes, [['both', 'Both ways'], ['in', 'In only'], ['out', 'Out only']], (v) => {
          const m = asManual();
          if (m[i]) m[i].lanes = v;
          setAccess(m, 'Change way in');
        }),
        h('button', { class: 'btn', title: 'Remove this way in', onclick: () => {
          const m = asManual();
          m.splice(i, 1);
          setAccess(m.length ? m : 'none', 'Remove way in');
        } }, '×'))));
      out.push(ui.note('From ' + what + '.'));
    });
    if (place.unreached) out.push(ui.readout('Spaces no way in reaches', String(place.unreached)));
    out.push(ui.actions([
      h('button', { class: 'btn', title: 'Then click the lot\'s edge where cars come in', onclick: () => {
        ui.toast('Click the lot\'s edge where cars come in from the road (right-click to cancel)');
        V.pickOnce((ev) => {
          const hit = Ac.atOf(s, ev.x, ev.y);
          if (!hit || hit.d > 6) return ui.toast('That is not on the lot\'s edge', 'warn');
          setAccess(asManual().concat([{ at: hit.at, lanes: 'both' }]), 'Add way in');
        });
      } }, 'Add a way in'),
      manual || off ? h('button', { class: 'btn', onclick: () => setAccess(null, 'Work out ways in') }, 'Work them out') : null,
      !off ? h('button', { class: 'btn', title: 'Cars cannot drive in (a lot reached on foot)', onclick: () => setAccess('none', 'No way in') }, 'No way in') : null,
    ].filter(Boolean)));
    out.push(ui.note('Ways in are where cars turn off the road into the lot, kept for traffic. They are worked out (the edge nearest a street within ' + Ac.REACH + ' m, or painted paving that reaches one) unless you set them here; the selected lot shows them in yellow. Stalls are left out where a way in crosses the first row.'));
    return out;
  }

  MB.areas.define({
    id: 'surfaces', name: 'Surfaces', order: 24, pickOrder: 43, path: S.PATH, field: 'kind', idPrefix: 'sf', optKey: 'surf', alpha: 0.95, minArea: 0.2, fieldLabel: 'Surface',
    kinds: () => S.TYPES.map((t) => ({ id: t.id, name: t.name, group: t.group, color: t.color, edge: 'rgba(0,0,0,0.45)' })),
    make: (kind) => ({ kind }),
    drawExtra(ctx) {
      const z = V.cam.zoom, b = V.bounds();
      if (z < 1.2) return;
      V.worldSpace(ctx);
      ctx.strokeStyle = 'rgba(238,238,232,0.92)';
      ctx.lineWidth = Math.max(0.12, 1 / z);
      ctx.lineCap = 'butt';
      ctx.beginPath();
      for (const s of D.list(S.PATH)) {
        if (!S.type(s).parking || !G.boxOverlap(MB.areas.box(s), b)) continue;
        for (const l of S.parking(s).lines) {
          ctx.moveTo(l[0], l[1]);
          ctx.lineTo(l[2], l[3]);
        }
      }
      ctx.stroke();
      // a selected lot's ways in from the road (access.js): a line from the kerb into the lot, a
      // dot at the kerb and an arrow the way cars go (both ways: an arrow each way)
      if (MB.access && MB.sel) {
        ctx.strokeStyle = ctx.fillStyle = '#ffd23f';
        ctx.lineWidth = Math.max(0.35, 2 / z);
        const tri = (p, dx, dy, sz) => {
          ctx.beginPath();
          ctx.moveTo(p[0] + dx * sz, p[1] + dy * sz);
          ctx.lineTo(p[0] - dy * sz * 0.6, p[1] + dx * sz * 0.6);
          ctx.lineTo(p[0] + dy * sz * 0.6, p[1] - dx * sz * 0.6);
          ctx.closePath();
          ctx.fill();
        };
        for (const s of D.list(S.PATH)) {
          if (!S.type(s).parking || !MB.sel.has(MB.sel.key(S.PATH, s.id))) continue;
          for (const e of MB.access.lotEntries(s)) {
            const k = e.kerb || e.inner, n = e.inner;
            const dx = n[0] - k[0], dy = n[1] - k[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
            ctx.beginPath();
            ctx.moveTo(k[0], k[1]);
            ctx.lineTo(n[0] + ux * 3, n[1] + uy * 3);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(k[0], k[1], Math.max(0.6, 4 / z), 0, Math.PI * 2);
            ctx.fill();
            const sz = Math.max(1.2, 7 / z), tip = [n[0] + ux * 3, n[1] + uy * 3];
            if (e.lanes !== 'out') tri(tip, ux, uy, sz);
            if (e.lanes !== 'in') tri([k[0] + ux * 1.5, k[1] + uy * 1.5], -ux, -uy, sz);
          }
        }
      }
      V.screenSpace(ctx);
    },
    inspectExtra(objs) {
      const ui = MB.ui;
      const angs = new Set(objs.map((o) => (o.angle == null ? null : o.angle)));
      const shown = angs.size === 1 && [...angs][0] != null ? [...angs][0] : Math.round((((S.angle(objs[0]) * 180) / Math.PI) % 180 + 180) % 180);
      const lots = objs.every((o) => S.type(o).parking);
      const sa = new Set(objs.map((o) => o.stallAngle || 90));
      return [
        lots ? ui.field('Stalls', ui.select(sa.size === 1 ? String([...sa][0]) : '', [...(sa.size === 1 ? [] : [['', 'Mixed']]), ['90', 'Straight in (90°)'], ['60', 'Angled 60°'], ['45', 'Angled 45°']], (v) => v && D.transact('Change stalls', () => objs.forEach((o) => D.update(S.PATH, o.id, { stallAngle: +v }))))) : null,
        lots ? ui.readout('Spaces', String(objs.reduce((n, o) => n + S.parking(o).count, 0))) : null,
        ...(lots && objs.length === 1 && MB.access ? waysIn(objs[0], ui) : []),
        ui.field(lots ? 'Row direction (°)' : 'Pattern angle (°)', ui.num(shown, { min: 0, max: 179, step: 5 }, (v) => v != null && !isNaN(v) && D.transact('Turn pattern', () => objs.forEach((o) => D.update(S.PATH, o.id, { angle: U.clamp(Math.round(v), 0, 179) }))))),
        ui.note('Surfaces show their texture in the 3D view: boards, joints and stones run along the longest side unless you set an angle. A wooden dock stands on piles just above the water. A quay or wharf is level too, with solid walls down into the water and mooring posts along its edge: paint it across the shoreline. A beach is sand that carries on under the water, darker where it is wet. Every other surface lies on the ground and stops at the water. Roads, sidewalks and driveways are drawn over them.' + (lots ? ' A parking lot stripes itself: stalls line its edges, following them round bends, wherever a stall and a driving aisle fit, and the middle is filled with double rows along the longest side (or the direction set here). An edge that touches a painted driveway or another paved surface is left open as the way in.' : '')),
      ];
    },
    tool: {
      id: 'surface', name: 'Surfaces', short: 'Surface', key: 'j', group: 'land', mode: 'polygon', brushMin: 1,
      icon: '<path d="M3 6h18M3 10h18M3 14h18M3 18h18M8 6v4M15 10v4M10 14v4M17 6v4M6 10v4M18 14v4"/>',
    },
  });
})();
