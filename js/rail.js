// Rail: a second graph, separate from roads, with rail types, grades, named coloured lines and
// stations. Trains are not simulated; this is authored data for the engine.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, T = MB.tools, P = MB.poly;
  const h = U.h;
  const LINES = 'rail.lines', STATIONS = 'rail.stations';

  const Rail = (MB.rail = MB.makeGraph({ name: 'rail', NODES: 'rail.nodes', SEGS: 'rail.segments', nodePrefix: 'rn', segPrefix: 'rs', halfWidth: () => 2.5 }));
  Rail.LINES = LINES;
  Rail.STATIONS = STATIONS;

  Rail.TYPES = [
    { id: 'commuter', name: 'Commuter rail', grades: ['surface', 'elevated', 'trench'], color: '#a071d9', width: 4.2 },
    { id: 'subway', name: 'Subway', grades: ['underground', 'surface', 'elevated'], color: '#e0714a', width: 3.6 },
    { id: 'light-rail', name: 'Light rail / streetcar', grades: ['street', 'surface'], color: '#4fb37a', width: 3 },
    { id: 'freight', name: 'Freight', grades: ['surface'], color: '#9a8a78', width: 4.2 },
    // Aerial lines (JACKSON_HOLE_PLAN.md): a cable on towers, the cabins hanging from it. They pass
    // over everything: no graded ground, no crossings, lots keep clear only of the towers.
    //   span: the most between towers; tower: how tall one stands; cabin: [length, width, height];
    //   every: metres between cabins on each cable (0: one big cabin each way, as a tram has)
    { id: 'gondola', name: 'Gondola', grades: ['aerial'], color: '#d24b3c', width: 6, aerial: true, span: 110, tower: 14, cabin: [2.2, 2, 2.3], every: 45 },
    // A straddle-beam monorail (OKINAWA_PACKS_PLAN.md phase 3, Naha): a concrete beam per track on
    // T-shaped piers about every 21 m, about 10 m up, usually down an avenue's median. It passes over
    // the roads with no crossings; lots keep clear only of a narrow band under the beams.
    { id: 'monorail', name: 'Monorail', grades: ['monorail'], color: '#c0282d', width: 3.2, monorail: true, span: 21 },
    { id: 'aerial-tram', name: 'Aerial tram', grades: ['aerial'], color: '#d8a12a', width: 9, aerial: true, span: 420, tower: 30, cabin: [7, 4.2, 3.4], every: 0 },
  ];
  Rail.GRADES = {
    underground: { name: 'Underground', z: -12 },
    trench: { name: 'Trench', z: -6 },
    surface: { name: 'Surface', z: 0 },
    street: { name: 'Street-running', z: 0 },
    elevated: { name: 'Elevated', z: 8 },
    aerial: { name: 'Aerial (on towers)', z: 0 },
    monorail: { name: 'On its beam', z: 10 },
  };
  // Heights (levels.js, BRIDGES_PLAN.md phase 3): track nodes carry `level` like road nodes. The
  // old grades are now presets for that height; a segment's own `grade` is only 'street'
  // (street-running, sharing the road) or 'surface' (its own track, at whatever height).
  Rail.PRESETS = { surface: 0, elevated: 8, trench: -6, underground: -12, monorail: 10 };
  const Lvl = () => MB.levels;
  // How a stretch of track is built: 'underground' (tunnel), 'elevated' (bridge), 'trench' (cut),
  // 'surface' or 'street', from its profile.
  const gradeOfSample = (p) => (p.tunnel ? 'underground' : p.bridge ? 'elevated' : p.cut ? 'trench' : 'surface');
  const leveled = (seg) => seg.grade !== 'street' && Lvl() && Lvl().leveled(seg, Rail) && MB.terrain;
  // [{poly, grade}]: the track in pieces by how each is built
  Rail.pieces = function (seg) {
    const g = Rail.geo(seg);
    if (Rail.aerial(seg)) return [{ poly: g.poly, grade: 'aerial' }];
    if (!leveled(seg)) return [{ poly: g.poly, grade: seg.grade === 'street' ? 'street' : 'surface' }];
    const out = [];
    let cur = null;
    for (const p of MB.terrain.railProfile(seg)) {
      const k = gradeOfSample(p);
      if (!cur || cur.grade !== k) {
        const last = cur && cur.poly[cur.poly.length - 1];
        out.push((cur = { grade: k, poly: last ? [last] : [] }));
      }
      cur.poly.push([p.x, p.y]);
    }
    return out.filter((q) => q.poly.length > 1);
  };
  // how the track is built `s` metres along it
  Rail.gradeAt = function (seg, s) {
    if (Rail.aerial(seg)) return 'aerial';
    if (!leveled(seg)) return seg.grade === 'street' ? 'street' : 'surface';
    const prof = MB.terrain.railProfile(seg), len = prof[prof.length - 1].s || 1;
    return gradeOfSample(prof[Math.round(U.clamp(s / len, 0, 1) * (prof.length - 1))]);
  };
  // the whole segment underground (built as a tunnel, or both ends deep)? Cheap: no terrain needed.
  Rail.buried = (seg) => {
    if (seg.grade === 'street' || !Lvl() || Rail.aerial(seg)) return false;
    const a = Lvl().of(Rail.node(seg.from)), b = Lvl().of(Rail.node(seg.to));
    return seg.structure === 'tunnel' || (a <= -Lvl().TUNNEL && b <= -Lvl().TUNNEL);
  };
  Rail.type = (id) => Rail.TYPES.find((t) => t.id === id) || Rail.TYPES[0];
  Rail.aerial = (seg) => !!(seg && Rail.type(seg.railType).aerial);
  Rail.monorail = (seg) => !!(seg && Rail.type(seg.railType).monorail);
  // A monorail's piers along one segment, in order: [{x, y, s, tx, ty}]. About every `span` metres,
  // evenly; one at each end node unless another monorail segment there has a smaller id (it takes
  // that pier). A pier that would stand in a road crossing the line's path is slid along to clear it
  // (a pier stands in a median, not across the traffic).
  Rail.BEAM = { wide: 0.85, deep: 1.5 }; // the beam's section, metres
  const pierCache = new Map(); // (by segment, until a road or track moves)
  D.on('load', () => pierCache.clear());
  D.on('op', (op) => { if (op.path === R.NODES || op.path === R.SEGS || op.path === Rail.NODES || op.path === Rail.SEGS) pierCache.clear(); });
  Rail.monorailPiers = function (seg) {
    const g = Rail.geo(seg);
    if (!g || !Rail.monorail(seg)) return [];
    const hit = pierCache.get(seg.id);
    if (hit) return hit;
    const span = Rail.type(seg.railType).span || 21, n = Math.max(1, Math.ceil(g.len / span)), out = [];
    const ownsEnd = (nodeId) => !Rail.segsAt(nodeId).some((o) => o.id !== seg.id && Rail.monorail(o) && o.id < seg.id);
    const across = (x, y, tx, ty) => {
      // a road under the point that runs across the line (not along it, as a median does)
      for (const r of D.list(R.SEGS)) {
        const rg = R.geo(r);
        if (x < rg.bbox[0] - 30 || x > rg.bbox[2] + 30 || y < rg.bbox[1] - 30 || y > rg.bbox[3] + 30) continue;
        const q = G.nearestOnPoly(rg.poly, x, y), d = R.dims(r, R.type(r));
        if (q.d > d.roadway / 2 + 0.6) continue;
        const a = rg.poly[Math.max(0, q.i)], b = rg.poly[Math.min(rg.poly.length - 1, q.i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        if (Math.abs(((b[0] - a[0]) * tx + (b[1] - a[1]) * ty) / l) < 0.85) return true;
      }
      return false;
    };
    for (let k = 0; k <= n; k++) {
      if (k === 0 && !ownsEnd(seg.from)) continue;
      if (k === n && !ownsEnd(seg.to)) continue;
      let s = (g.len * k) / n;
      if (k > 0 && k < n) {
        for (const d of [0, 3, -3, 6, -6, 9, -9, 12, -12]) {
          const q = G.polyAt(g.poly, g.cum, U.clamp(s + d, 1, g.len - 1));
          if (!across(q.x, q.y, q.tx, q.ty)) { s = U.clamp(s + d, 1, g.len - 1); break; }
        }
      }
      const q = G.polyAt(g.poly, g.cum, s);
      out.push({ x: U.r2(q.x), y: U.r2(q.y), s: U.r2(s), tx: q.tx, ty: q.ty });
    }
    pierCache.set(seg.id, out);
    return out;
  };
  // Where the cable is held up along one segment, in order: [{x, y, s, tx, ty, ground, z, kind}],
  // kind 'terminal' (a line's end or a station: the cable comes down into a building, 6 m up),
  // 'tower' (between, or at a joint where the line turns). z is the cable's height there. A span that
  // would pass under 8 m of the ground below it lifts the towers at its ends.
  Rail.TERMINAL_Z = 6;
  Rail.aerialSupports = function (seg) {
    const t = Rail.type(seg.railType), g = Rail.geo(seg), Tn = MB.terrain;
    const gz = (x, y) => (Tn && Tn.exists && Tn.exists() ? Tn.heightAt(x, y) : 0);
    const at = (s0, kind) => {
      const p = G.polyAt(g.poly, g.cum, s0);
      return { x: p.x, y: p.y, s: s0, tx: p.tx, ty: p.ty, kind };
    };
    const stops = D.list(STATIONS).filter((st) => st.segment === seg.id).map((st) => st.at * g.len).filter((v) => v > 15 && v < g.len - 15);
    const sup = [at(0, Rail.aerialEnd(seg, seg.from) === 'terminal' ? 'terminal' : 'tower'), at(g.len, Rail.aerialEnd(seg, seg.to) === 'terminal' ? 'terminal' : 'tower')];
    for (const v of stops) sup.push(at(v, 'terminal'));
    sup.sort((p, q) => p.s - q.s);
    // towers in each run between terminals, no more than a span apart
    const out = [];
    for (let i = 0; i < sup.length - 1; i++) {
      const a = sup[i], b = sup[i + 1], L = b.s - a.s, n = Math.max(1, Math.ceil(L / t.span));
      out.push(a);
      for (let k = 1; k < n; k++) out.push(at(a.s + (L * k) / n, 'tower'));
    }
    out.push(sup[sup.length - 1]);
    for (const p of out) {
      p.ground = gz(p.x, p.y);
      p.z = p.ground + (p.kind === 'terminal' ? Rail.TERMINAL_Z : t.tower);
    }
    // the base station: the lower of the line's end terminals, where riders come in from the
    // street, is the bigger building (Rail.terminalSize)
    const ends = [out[0], out[out.length - 1]].filter((p) => p.kind === 'terminal');
    if (ends.length) ends.reduce((a, b) => (b.ground < a.ground - 0.5 ? b : a)).base = true;
    // clearance: the straight cable between two supports keeps 8 m over the ground
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < out.length - 1; i++) {
        const a = out[i], b = out[i + 1];
        let need = 0;
        for (let k = 1; k < 8; k++) {
          const f = k / 8, p = G.polyAt(g.poly, g.cum, a.s + (b.s - a.s) * f), line = a.z + (b.z - a.z) * f;
          // near a terminal the cable is meant to come down
          const nearEnd = (a.kind === 'terminal' && f < 0.2) || (b.kind === 'terminal' && f > 0.8);
          if (!nearEnd) need = Math.max(need, gz(p.x, p.y) + 8 - line);
        }
        if (need > 0.1) for (const q of [a, b]) if (q.kind === 'tower') q.z += need;
      }
    }
    return out;
  };
  // A terminal's building, half sizes along and across the line and the height of its eaves:
  // a base station is longer and wider, two storeys
  Rail.terminalSize = function (seg, p) {
    const t = Rail.type(seg.railType), along = t.every ? 9 : 12, across = t.width / 2 + 4.5;
    return p.base ? { along: along * 1.5, across: across + 2.5, top: Rail.TERMINAL_Z + 6.5 } : { along, across, top: Rail.TERMINAL_Z + 2.4 };
  };
  // the line's end at a node: a terminal (the line stops, or a station is there) or a joint tower
  Rail.aerialEnd = (seg, nodeId) => {
    const others = Rail.segsAt(nodeId).filter((s) => s.id !== seg.id && Rail.aerial(s));
    return others.length ? 'joint' : 'terminal';
  };
  Rail.line = (id) => (id ? D.get(LINES, id) : null);
  Rail.colorOf = (seg) => (Rail.line(seg.line) || {}).color || Rail.type(seg.railType).color;

  // ---- stations follow their segment through edits ------------------------------------------

  MB.bus.on('graph-split', ({ graph, segId, pieces, cuts }) => {
    if (graph !== Rail) return;
    for (const st of D.list(STATIONS).filter((s) => s.segment === segId)) {
      let i = 0;
      while (i < pieces.length - 1 && st.at > cuts[i + 1]) i++;
      D.update(STATIONS, st.id, { segment: pieces[i], at: U.clamp((st.at - cuts[i]) / (cuts[i + 1] - cuts[i] || 1), 0, 1) });
    }
  });
  MB.bus.on('graph-reverse', ({ graph, segId }) => {
    if (graph !== Rail) return;
    for (const st of D.list(STATIONS).filter((s) => s.segment === segId)) D.update(STATIONS, st.id, { at: 1 - st.at });
  });
  D.on('precommit', (ops) => {
    if (!ops.some((op) => op.path === Rail.SEGS || op.path === LINES)) return;
    for (const st of D.list(STATIONS).slice()) if (!Rail.seg(st.segment)) D.remove(STATIONS, st.id);
    for (const s of D.list(Rail.SEGS)) if (s.line && !D.get(LINES, s.line)) D.update(Rail.SEGS, s.id, { line: null });
  });

  Rail.stationPos = function (st) {
    const seg = Rail.seg(st.segment);
    if (!seg) return null;
    const g = Rail.geo(seg);
    return G.polyAt(g.poly, g.cum, st.at * g.len);
  };

  // Surface, trench and elevated track takes up ground, so lots keep clear of it.
  // (the track's ground is buffered once per geometry, not once per lot laid out)
  const railBuf = new WeakMap();
  MB.zones.blockers.push((box) => {
    const out = [];
    for (const s of D.list(Rail.SEGS)) {
      if (s.grade === 'street' || Rail.buried(s)) continue;
      const g = Rail.geo(s), b = g.bbox;
      if (Rail.aerial(s)) {
        // only the towers' feet (and a terminal at each end of the line) take up ground
        if (box[2] < b[0] - 12 || box[0] > b[2] + 12 || box[3] < b[1] - 12 || box[1] > b[3] + 12) continue;
        const sq = (x, y, r) => out.push({ polygon: [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]] });
        for (const p of Rail.aerialSupports(s)) {
          if (p.kind !== 'terminal') sq(p.x, p.y, 3);
          else { const z = Rail.terminalSize(s, p); sq(p.x, p.y, Math.max(z.along, z.across) + 1.5); }
        }
        continue;
      }
      if (box[2] < b[0] - 5 || box[0] > b[2] + 5 || box[3] < b[1] - 5 || box[1] > b[3] + 5) continue;
      if (Rail.monorail(s)) {
        // up on its beams: only a band under them (a building there would run into the beam)
        const w = Rail.bedHalf(s) + 1;
        let c = railBuf.get(g);
        if (!c || c.w !== w) railBuf.set(g, (c = { w, buf: P.buffer(g.poly, w) }));
        out.push(...c.buf);
        continue;
      }
      // (as wide as its bed: two tracks are 3.8 m wider than one, Rail.spec)
      const w = 4.5 + (Rail.bedHalf(s) - Rail.type(s.railType).width / 2);
      let c = railBuf.get(g);
      if (!c || c.w !== w) railBuf.set(g, (c = { w, buf: P.buffer(g.poly, w) }));
      out.push(...c.buf);
    }
    // a station's platforms and its building, with a metre and a half round them
    for (const st of D.list(STATIONS)) {
      const L = Rail.stationLayout(st);
      if (!L || Math.abs(L.x - (box[0] + box[2]) / 2) > (box[2] - box[0]) / 2 + L.half + 20 || Math.abs(L.y - (box[1] + box[3]) / 2) > (box[3] - box[1]) / 2 + L.half + 20) continue;
      for (const pg of L.keepOut) out.push({ polygon: pg });
    }
    return out;
  });
  // Track that moves or goes frees the ground it was on: the box covers where it was as well as
  // where it is. Nodes removed in the same edit (a dead end deleted with its track) are remembered.
  const goneNodes = new Map();
  D.on('op', (op) => {
    if (op.path === Rail.NODES && op.t === 'rem') goneNodes.set(op.obj.id, op.obj);
  });
  D.on('change', () => goneNodes.clear());
  const at = (id) => Rail.node(id) || goneNodes.get(id);
  const grow = (box, pts) => {
    for (const p of pts) box = box ? [Math.min(box[0], p[0] - 8), Math.min(box[1], p[1] - 8), Math.max(box[2], p[0] + 8), Math.max(box[3], p[1] + 8)] : [p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8];
    return box;
  };
  const segPts = (s) => [s.from, s.to].map(at).filter(Boolean).map((n) => [n.x, n.y]).concat(s.curve || []);
  MB.zones.dirtyBoxFns.push((op) => {
    if (op.path === Rail.SEGS) {
      let box = null;
      if (op.t !== 'upd') box = grow(box, segPts(op.obj));
      else {
        const cur = Rail.seg(op.id);
        if (cur) box = grow(grow(box, segPts(cur)), segPts(Object.assign({}, cur, op.before)));
      }
      return box;
    }
    if (op.path === Rail.NODES && op.t === 'upd') {
      const n = Rail.node(op.id);
      if (!n) return null;
      let box = grow(null, [[n.x, n.y], [op.before.x != null ? op.before.x : n.x, op.before.y != null ? op.before.y : n.y]]);
      for (const s of Rail.segsAt(op.id)) box = grow(box, Rail.geo(s).poly);
      return box;
    }
    // a station added, moved or gone: its platforms and building take or free ground along its track
    if (op.path === STATIONS) {
      let box = null;
      for (const st of [op.obj, op.t === 'upd' ? Object.assign({}, D.get(STATIONS, op.id), op.before) : null, op.t === 'upd' ? D.get(STATIONS, op.id) : null]) {
        const seg = st && Rail.seg(st.segment);
        if (seg) box = grow(box, Rail.geo(seg).poly.map((p) => [p[0], p[1]]));
      }
      return box && [box[0] - 15, box[1] - 15, box[2] + 15, box[3] + 15];
    }
    return null;
  });

  // ---- where rail meets road ----------------------------------------------------------------
  // Derived, never stored: level crossing, bridge (the track far enough over the road) or underpass
  // (the road far enough over the track), from the two heights there. A tunnel has none.

  let crossings = null;
  D.on('load', () => (crossings = null));
  D.on('op', (op) => {
    // only the geometry of either network moves a crossing (not markings, lanes or stations)
    if (op.path === R.NODES || op.path === R.SEGS || op.path === R.TYPES || op.path === Rail.NODES || op.path === Rail.SEGS) crossings = null;
  });
  Rail.crossings = function () {
    if (crossings) return crossings;
    crossings = [];
    for (const rs of D.list(Rail.SEGS)) {
      if (Rail.buried(rs) || Rail.aerial(rs) || Rail.monorail(rs)) continue; // (an aerial line or a monorail passes over)
      const rg = Rail.geo(rs), Lv = Lvl();
      for (const s of D.list(R.SEGS)) {
        const g = R.geo(s);
        if (!G.boxOverlap(rg.bbox, g.bbox)) continue;
        for (let i = 0; i < rg.poly.length - 1; i++) {
          for (let j = 0; j < g.poly.length - 1; j++) {
            const x = G.segInt(rg.poly[i], rg.poly[i + 1], g.poly[j], g.poly[j + 1]);
            if (!x) continue;
            if (rs.grade === 'street') continue; // street-running track shares the road
            let kind = 'level';
            if (Lv && MB.terrain && (Lv.leveled(rs, Rail) || Lv.leveled(s))) {
              const sr = rg.cum[i] + Math.hypot(x.x - rg.poly[i][0], x.y - rg.poly[i][1]), sd = g.cum[j] + Math.hypot(x.x - g.poly[j][0], x.y - g.poly[j][1]);
              if (Rail.gradeAt(rs, sr) === 'underground') continue;
              const d = Lv.zAlong(rs, sr, Rail) - Lv.zAlong(s, sd);
              kind = d >= Lv.RAIL_CLEAR ? 'bridge' : d <= -Lv.CLEAR ? 'underpass' : 'level';
            }
            crossings.push({ x: x.x, y: x.y, kind, rail: rs.id, road: s.id });
          }
        }
      }
    }
    return crossings;
  };

  // ---- how a line is built, from its pack (TOKYO_PACKS_PLAN.md phase 1b) ----------------------
  // A pack's biome.transit: {commuter (the car), tracks, gauge, overhead, lineFence, sleepers,
  // crossing, platform (metres, a station's platforms), station (the building type at one end)}. Tokyo's: six-car 'jp-private' trains on two narrow-gauge tracks under steel
  // portals, a mesh fence along the bed, 'jp' crossings; elsewhere one standard-gauge track, no
  // wires, no fence, 'us' crossings.

  // the pack's transit where a point stands: the pack of the nearest street (as its lamps), else
  // of the lot there
  Rail.transitAt = function (x, y) {
    let best = null, bd = 60;
    if (MB.zones && MB.zones.streetPack) for (const seg of D.list(R.SEGS)) {
      const g = R.geo(seg);
      if (!g || g.bbox[0] > x + bd || g.bbox[2] < x - bd || g.bbox[1] > y + bd || g.bbox[3] < y - bd) continue;
      const d = G.nearestOnPoly(g.poly, x, y).d;
      if (d < bd) (bd = d), (best = seg);
    }
    const id = (best && MB.zones.streetPack(best.id)) || (Lvl() ? Lvl().packAt(x, y) : ''), bm = id && MB.buildings.biome(id);
    return (bm && bm.transit) || {};
  };
  Rail.TRACK_SPACING = 3.8; // metres between two tracks' centres
  Rail.LOOP_TURNOUT = 30; // metres a passing loop takes to swing out to its track beside the main (stationLayout)
  // a station's footbridge (st.footbridge, kosenkyo: the bigger country stations' way over): its
  // deck's half width along the line, each stair's width and run, the clearance under the deck
  // over the rails' tops (more under overhead wires)
  Rail.FOOTBRIDGE = { deck: 1.2, stair: 1.5, run: 8.0, under: 5.3, underWired: 6.4 };
  Rail.WALK_RAMP = 3.8; // metres a passing loop's walkway ramp runs down from the platform's end (stationLayout)
  Rail.WALK_DECK = 1.2; // metres wide, its deck across the tracks
  // whether a second train waits on a station's passing loop (half of them, by the station's id)
  Rail.loopWaits = (st) => { let h = 7; for (const c of String(st.id)) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h % 2 === 0; };
  // a passing loop's offset from the main track at s along the segment (L: the station's layout)
  Rail.loopOffset = (L, s) => { const q = L && L.loop; if (!q || s <= q.s0 || s >= q.s1) return 0; const f = Math.min(1, (s - q.s0) / q.T, (q.s1 - s) / q.T); return q.side * q.d * (f * f * (3 - 2 * f)); };
  // {tracks, gauge, overhead, fence, sleepers, canopy (the platform canopies' colour; else the
  // line's)}: a commuter line takes its pack's (at its middle)
  Rail.spec = function (seg) {
    const plain = { tracks: 1, gauge: 1.435, overhead: null, fence: false, sleepers: false };
    if (seg && Rail.monorail(seg)) return Object.assign(plain, { tracks: 2, gauge: 0 }); // (a beam each way)
    if (!seg || seg.railType !== 'commuter' || seg.grade === 'street') return plain;
    const g = Rail.geo(seg), mid = G.polyAt(g.poly, g.cum, g.len / 2), tr = Rail.transitAt(mid.x, mid.y);
    return { tracks: Math.max(1, Math.min(4, tr.tracks || 1)), gauge: tr.gauge || 1.435, overhead: tr.overhead || null, fence: !!tr.lineFence, sleepers: !!tr.sleepers, canopy: tr.canopy || null, rural: /^rj-/.test(tr.station || '') };
  };
  // A monorail station laid out (view3d monorailStation, street trees): it straddles the street up
  // on the beams, a platform outside each beam. A walkway at the concourse's floor runs out from
  // each side (from opposite ends) over the carriageway to the middle of the pavement, where a
  // stair comes down along it, away from the station. Without a street under it, the walkway runs
  // 4 m out. {seg, x, y, tx, ty, nx, ny, half, pIn, pOut, walk, stairs: [{side, a, dir}],
  // keepOut: [poly] (the station, its walkways and stairs, a margin round them: no street tree)}
  Rail.MONO_STAIR_RUN = 9; // (the most a stair runs along the pavement, for the keep-outs)
  Rail.monorailStation = function (st) {
    const seg = Rail.seg(st.segment), p = Rail.stationPos(st);
    if (!seg || !p || !Rail.monorail(seg)) return null;
    const spec = Rail.spec(seg), tracks = Rail.trackOffsets(spec), train = (Rail.trainLength && Rail.trainLength(seg, p.x, p.y)) || 30;
    const half = train / 2 + 3, pIn = Math.max(...tracks.map(Math.abs)) + 1.49 + 0.08, pOut = pIn + 3.2, tx = p.tx, ty = p.ty, nx = -ty, ny = tx;
    let walk = pOut + 4;
    const r = R.hitSegment(p.x, p.y, 2, true);
    if (r) {
      const rg = R.geo(r.seg), q = G.polyAt(rg.poly, rg.cum, r.s), d = R.dims(r.seg, R.type(r.seg));
      if (Math.abs(q.tx * tx + q.ty * ty) > 0.85) walk = Math.max(pOut + 1.5, d.roadway / 2 + (d.verge || 0) + (d.sidewalk ? d.sidewalk / 2 : 1));
    }
    const W = (a, o) => [U.r2(p.x + tx * a + nx * o), U.r2(p.y + ty * a + ny * o)];
    const rect = (a0, a1, o0, o1) => [W(a0, o0), W(a1, o0), W(a1, o1), W(a0, o1)];
    const stairs = [1, -1].map((sg) => ({ side: sg, a: sg * (half - 2.5), dir: sg }));
    const keepOut = [rect(-half - 1.5, half + 1.5, -pOut - 1.5, pOut + 1.5)];
    for (const q of stairs) {
      keepOut.push(rect(q.a - 2.6, q.a + 2.6, q.side * pOut, q.side * (walk + 2)));
      keepOut.push(rect(Math.min(q.a, q.a + q.dir * Rail.MONO_STAIR_RUN) - 2, Math.max(q.a, q.a + q.dir * Rail.MONO_STAIR_RUN) + 2, q.side * (walk - 2), q.side * (walk + 2)));
    }
    return { seg: seg.id, x: p.x, y: p.y, tx, ty, nx, ny, half, pIn, pOut, walk, stairs, keepOut };
  };
  // half a station's platform length: as long as the train that stops there and 3 m more at each
  // end (Rail.trainLength, set by the 3D view), at least its pack's (transit.platform) or 30 m.
  // The line fence stays open along it; lots keep off it (stationLayout).
  Rail.platformHalf = function (st) {
    const p = Rail.stationPos(st), seg = Rail.seg(st.segment), tr = p ? Rail.transitAt(p.x, p.y) : {};
    const train = p && seg && seg.grade !== 'street' && Rail.trainLength ? Rail.trainLength(seg, p.x, p.y) : 0;
    // (a halt, st.halt: as long as the train and no longer, 20 m at least)
    if (st.halt) return Math.max(10, train ? train / 2 + 3 : 0);
    return Math.max(tr.platform ? tr.platform / 2 : 30, train ? train / 2 + 3 : 0);
  };
  // A surface station laid out (the 3D view, lot blockers, the export, the clash audit): null for
  // street stops, underground and aerial stations.
  //   {seg, s, x, y, tx, ty, nx, ny, half (platform half length), off (platform centre from the
  //    line's centre), width, platforms: [poly], building: null | {type, x, y, along, across,
  //    face: [x, y] (its front, away from the line), footprint: [poly], back: [x, y] (the door onto
  //    the platform), forecourt: null | poly (paving from its front out to the road)}, gates: [{x, y}] (ticket gate cabinets on the platform at the building's door),
  //    keepOut: [poly] (where lots may not go: the platforms and building, with room round them)}
  // The building (biome.transit.station) stands behind one platform at the end nearer a road.
  Rail.STATION_BLD = { along: 8, across: 3.5 };
  // a hashigami station's concourse (transit.concourse): half its length along the line, its floor
  // over the platforms, the run of the stairs up to it
  Rail.CONCOURSE = { along: 5, z: 6.8, run: 11 };
  // (cached per station until a road, track, station or zone changes: lot layout asks often)
  const layoutCache = new Map();
  D.on('op', (op) => { if (op.path !== 'lots' && op.path !== 'buildings') layoutCache.clear(); }); // (not on lots and buildings: lot layout writes those)
  D.on('load', () => layoutCache.clear());
  Rail.stationLayout = function (st) {
    const key = st.id + '|' + st.segment + '|' + st.at;
    if (!layoutCache.has(key)) layoutCache.set(key, stationLayout(st));
    return layoutCache.get(key);
  };
  function stationLayout(st) {
    const seg = Rail.seg(st.segment), p = Rail.stationPos(st);
    if (!seg || !p || seg.grade === 'street' || Rail.aerial(seg) || Rail.monorail(seg)) return null; // (a monorail's station straddles the street up on the beams: view3d monorailStation)
    const g = Rail.geo(seg), s = st.at * g.len;
    if (Rail.gradeAt(seg, s) === 'underground') return null;
    const spec = Rail.spec(seg), tr = Rail.transitAt(p.x, p.y), half = Rail.platformHalf(st), off = Rail.bedHalf(seg, spec) + 2.2, width = 3.6;
    const tx = p.tx, ty = p.ty, nx = -ty, ny = tx;
    const W = (a, o) => [U.r2(p.x + tx * a + nx * o), U.r2(p.y + ty * a + ny * o)]; // a along the line, o to its left
    const rect = (a0, a1, o0, o1) => [W(a0, o0), W(a1, o0), W(a1, o1), W(a0, o1)];
    // a single-track line whose pack has one platform at a station (transit.platforms 1, rural
    // Japan): it stands on the side with the shortest walk to a road, the building's side
    const B0 = Rail.STATION_BLD, ends = [];
    const walk = (a, o, side) => { for (let k = 0; k <= 40; k++) { const q = W(a, o + side * k); if (R.hitSegment(q[0], q[1], 0, true)) return k; } return 1e9; };
    // each end of each platform: the one with the shortest walk out of its front to a road takes
    // the building, and a paved forecourt runs from its front to that road
    for (const end of [1, -1]) for (const side of [1, -1]) {
      const a = end * (half - B0.along - 2), o = side * (off + width / 2 + 0.2 + B0.across), c = W(a, o);
      ends.push({ end, side, a, o, c, d: walk(a, o + side * B0.across, side) });
    }
    ends.sort((q, r) => q.d - r.d || r.end - q.end || r.side - q.side);
    // a passing loop (st.loop, a single-track line's station where trains pass): a second track
    // swung out Rail.TRACK_SPACING on the side away from the building, through the platforms and a
    // turnout's length (Rail.LOOP_TURNOUT) beyond each end; its platform beyond it
    const loop = st.loop && !st.halt && spec.tracks === 1 && s - half - Rail.LOOP_TURNOUT > 2 && s + half + Rail.LOOP_TURNOUT < g.len - 2 ? { side: -ends[0].side, d: Rail.TRACK_SPACING, s0: s - half - Rail.LOOP_TURNOUT, s1: s + half + Rail.LOOP_TURNOUT, T: Rail.LOOP_TURNOUT } : null;
    const sides = !loop && (tr.platforms === 1 || st.halt) && spec.tracks === 1 ? [ends[0].side] : [1, -1];
    const offOf = (sg) => off + (loop && sg === loop.side ? loop.d : 0);
    const out = { seg: seg.id, s, x: p.x, y: p.y, tx, ty, nx, ny, half, off, width, sides, platforms: sides.map((sg) => rect(-half, half, sg * (offOf(sg) - width / 2), sg * (offOf(sg) + width / 2))), building: null, gates: [], loop };
    out.keepOut = sides.map((sg) => rect(-half - 1.5, half + 1.5, sg * (offOf(sg) - width / 2), sg * (offOf(sg) + width / 2 + 1.5)));
    if (loop) out.keepOut.push(rect(-half - loop.T - 2, half + loop.T + 2, loop.side * (off - 2), loop.side * (loop.d + off - 1))); // (the loop's bed out to the turnouts)
    // a halt (st.halt, a country line's unstaffed stop): no building, no gates; a timber shelter on
    // the back half of each platform's middle, open to the track
    if (st.halt) {
      out.halt = true;
      out.shelters = sides.map((sg) => ({ side: sg, footprint: rect(-1.7, 1.7, sg * (off + width / 2 - 1.5), sg * (off + width / 2 - 0.1)), face: [U.r2(-nx * sg), U.r2(-ny * sg)] }));
      return out;
    }
    if (tr.station) {
      const e = ends[0], sd = e.side, fc = e.d < 1e9 ? e.d : 0;
      out.building = { type: tr.station, x: e.c[0], y: e.c[1], along: B0.along, across: B0.across, side: sd, end: e.end, face: [U.r2(nx * sd), U.r2(ny * sd)], footprint: rect(e.a - B0.along, e.a + B0.along, e.o - B0.across, e.o + B0.across), back: W(e.a, sd * (off + width / 2 + 0.2)), forecourt: fc > 0.5 ? rect(e.a - B0.along - 1, e.a + B0.along + 1, e.o + sd * B0.across, e.o + sd * (B0.across + fc + 0.5)) : null };
      out.keepOut.push(rect(e.a - B0.along - 2, e.a + B0.along + 2, e.o - sd * (B0.across + 2), e.o + sd * (B0.across + Math.max(2, fc + 1))));
      // four gate cabinets across the door, on the platform's back half
      for (let k = 0; k < 4; k++) { const q = W(e.a + (k - 1.5) * 1.1, sd * (off + width / 2 - 0.75)); out.gates.push({ x: q[0], y: q[1] }); }
      // a Tokyo station's concourse over the tracks (transit.concourse, the hashigami station): a
      // glazed bridge 10 m along the line from the far platform's outer edge over the building,
      // `z` above the platforms, on columns on the platforms, a stair up to it from each platform
      if (tr.concourse) {
        const C = Rail.CONCOURSE, a0 = e.a - C.along, a1 = e.a + C.along;
        out.concourse = {
          footprint: rect(a0, a1, -sd * (off + width / 2), sd * (off + width / 2 + 0.2 + 2 * B0.across)), z: C.z,
          columns: [1, -1].flatMap((sg) => [a0 + 0.6, a1 - 0.6].map((a) => W(a, sg * (off + width / 2 - 0.4)))),
          // each stair runs along its platform's middle from the concourse's inner edge back into the platform
          stairs: [1, -1].map((sg) => ({ top: W(e.a - e.end * C.along, sg * off), bottom: W(e.a - e.end * (C.along + C.run), sg * off), width: 1.8 })),
        };
      }
    }
    // a passing loop's walkway (kounai fumikiri): the passengers cross to the loop's platform at
    // grade, at the end with the shortest walk out (the building's). A ramp down the back half of
    // each platform's end (Rail.WALK_RAMP long, from the platform's top to the rail's), then a deck
    // across both tracks, flush with the rails' tops (Rail.WALK_DECK wide), short of the
    // departure signals 6 m beyond the platforms
    // a footbridge (st.footbridge, kosenkyo) where a station has a platform each side: at the end
    // away from the building, 3 m in from the platforms' ends, a covered deck across both tracks
    // (Rail.FOOTBRIDGE.under over the rails' tops) on steel columns on the platforms, a covered
    // stair down each platform's middle toward the platforms' middle. It takes the place of a
    // passing loop's walkway.
    const FB = Rail.FOOTBRIDGE;
    if (st.footbridge && sides.length === 2 && !out.concourse && half > FB.run + 8) {
      const en = -ends[0].end, ad = en * (half - 3), aT = ad - en * FB.deck, aF = aT - en * FB.run;
      const o0 = -(offOf(-1) + 1.15), o1 = offOf(1) + 1.15;
      out.footbridge = {
        end: en, a: ad, s: s + ad, o0, o1, under: spec.overhead ? FB.underWired : FB.under,
        deck: rect(ad - FB.deck, ad + FB.deck, o0, o1),
        stairs: [1, -1].map((sg) => ({ side: sg, o: sg * offOf(sg), aTop: aT, aFoot: aF, top: W(aT, sg * offOf(sg)), bottom: W(aF, sg * offOf(sg)), width: FB.stair, poly: rect(Math.min(aT, aF), Math.max(aT, aF), sg * offOf(sg) - FB.stair / 2 - 0.15, sg * offOf(sg) + FB.stair / 2 + 0.15) })),
        columns: [1, -1].flatMap((sg) => [ad - FB.deck + 0.1, ad + FB.deck - 0.1].flatMap((a) => [offOf(sg) - 1.0, offOf(sg) + 1.0].map((o) => ({ a, o: sg * o })))),
      };
      out.keepOut.push(rect(ad - FB.deck - 0.5, ad + FB.deck + 0.5, o0 - 0.5, o1 + 0.5));
    } else if (loop) {
      const en = ends[0].end, r0 = half, r1 = half + Rail.WALK_RAMP, d1 = r1 + Rail.WALK_DECK;
      const back = (sg) => sg * (offOf(sg) + width / 2 - 0.1), inner = (sg) => sg * (offOf(sg) + width / 2 - 1.5);
      out.walkway = {
        end: en, s: s + en * (r1 + d1) / 2, ramp: Rail.WALK_RAMP,
        ramps: [1, -1].map((sg) => ({ side: sg, poly: rect(en * r0, en * r1, inner(sg), back(sg)), top: W(en * r0, (inner(sg) + back(sg)) / 2), foot: W(en * r1, (inner(sg) + back(sg)) / 2) })),
        deck: rect(en * r1, en * d1, back(-1), back(1)),
      };
      out.keepOut.push(rect(en * (r0 - 0.5), en * (d1 + 0.5), back(-1) - 0.5, back(1) + 0.5));
    }
    return out;
  }
  // A station's departure signals: one per track beyond each end of the platforms, for the trains
  // leaving that way, on the side traffic keeps to (a train running +t keeps to the track on its
  // keep side; a single track has one each way), facing the trains coming up to it, 6 m past the
  // platform's end and clear of level crossings. [{x, y, s, o, track, dir, face, style}]
  Rail.stationSignals = function (st) {
    const seg = Rail.seg(st.segment), L = Rail.stationLayout(st);
    if (!seg || !L || L.halt) return []; // (a halt on a single line: no signals of its own)
    const g = Rail.geo(seg), spec = Rail.spec(seg), keep = R.keep(), tr = Rail.transitAt(L.x, L.y);
    const xs = Rail.crossingsOn(seg).map((q) => q.s), offs = Rail.trackOffsets(spec), out = [];
    for (const c of offs) for (const d of [1, -1]) {
      if (offs.length > 1 && d !== -keep * Math.sign(c || -keep)) continue;
      const s = L.s + d * (L.half + 6);
      if (s < 3 || s > g.len - 3 || xs.some((x) => Math.abs(x - s) < 12)) continue;
      const p = G.polyAt(g.poly, g.cum, s), side = -d * keep, lo = L.loop && side === L.loop.side ? Rail.loopOffset(L, s) : 0, o = c + side * 1.75 + lo, nx = -p.ty, ny = p.tx; // (beyond a passing loop's track on its side)
      out.push({ x: U.r2(p.x + nx * o), y: U.r2(p.y + ny * o), s: U.r2(s), o: U.r2(o), track: c, dir: d, face: [U.r2(-p.tx * d), U.r2(-p.ty * d)], style: tr.crossing === 'jp' ? 'jp' : 'us' });
    }
    return out;
  };
  // the centres of a line's tracks, across it (0 for one track)
  Rail.trackOffsets = (spec) => Array.from({ length: spec.tracks }, (_, k) => (k - (spec.tracks - 1) / 2) * Rail.TRACK_SPACING);
  // half the width of the ballast bed
  Rail.bedHalf = (seg, spec) => Rail.type(seg.railType).width / 2 + ((spec || Rail.spec(seg)).tracks - 1) * (Rail.TRACK_SPACING / 2);
  // where along a segment it crosses roads at grade: [{s, c}] (c: the crossing)
  Rail.crossingsOn = function (seg) {
    const g = Rail.geo(seg), out = [];
    for (const c of Rail.crossings()) {
      if (c.rail !== seg.id || c.kind !== 'level') continue;
      const n = G.nearestOnPoly(g.poly, c.x, c.y);
      out.push({ s: g.cum[n.i] + n.f * ((g.cum[n.i + 1] || g.cum[n.i]) - g.cum[n.i]), c });
    }
    return out;
  };
  // Where a train `total` metres long can stand on the segment, its middle as near `want` as it
  // can with every level crossing clear by 6 m (no train across a road): s, or null
  Rail.trainSpot = function (seg, want, total) {
    const len = Rail.geo(seg).len, xs = Rail.crossingsOn(seg).map((q) => q.s);
    if (len < total + 2) return null;
    const ok = (s) => s - total / 2 >= 0 && s + total / 2 <= len && xs.every((x) => Math.abs(x - s) > total / 2 + 6);
    for (let d = 0; d <= len; d += 5) for (const s of [want + d, want - d]) if (ok(s)) return s;
    return null;
  };

  // The overhead's portals (biome.transit.overhead): one every 40 m from 6 m in, none within 9 m of
  // a level crossing (not over a road) nor in a tunnel. [{s, x, y, z, nx, ny, mast}] (n: the unit
  // normal to the left; mast: how far each side of the centre line its two masts stand)
  Rail.portals = function (seg, spec) {
    spec = spec || Rail.spec(seg);
    if (!spec.overhead) return [];
    const prof = MB.terrain.railProfile(seg), cum = [0];
    for (let i = 1; i < prof.length; i++) cum.push(cum[i - 1] + Math.hypot(prof[i].x - prof[i - 1].x, prof[i].y - prof[i - 1].y));
    const len = cum[cum.length - 1], xs = Rail.crossingsOn(seg).map((q) => q.s), mast = Rail.bedHalf(seg, spec) + 0.45, out = [];
    for (let s = 6; s < len - 4; s += 40) {
      if (xs.some((x) => Math.abs(x - s) < 9)) continue;
      let i = 0;
      while (i < prof.length - 2 && cum[i + 1] < s) i++;
      const a = prof[i], b = prof[i + 1];
      if (a.tunnel || b.tunnel) continue;
      const f = cum[i + 1] > cum[i] ? U.clamp((s - cum[i]) / (cum[i + 1] - cum[i]), 0, 1) : 0, l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      out.push({ s, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, nx: -(b.y - a.y) / l, ny: (b.x - a.x) / l, mast });
    }
    return out;
  };

  // The mesh fence along a line whose pack fences it (biome.transit.lineFence): both sides of the
  // bed on the ground (not on bridges, in cuts or tunnels), open at level crossings and stations.
  // As fence records, drawn with the map's fences: [{id, points, style, height, rail}]
  let lineFenceCache = null;
  D.on('change', () => (lineFenceCache = null));
  D.on('load', () => (lineFenceCache = null));
  Rail.lineFences = function () {
    if (lineFenceCache) return lineFenceCache;
    const out = [];
    for (const seg of D.list(Rail.SEGS)) {
      const spec = Rail.spec(seg);
      if (!spec.fence || Rail.buried(seg)) continue;
      const g = Rail.geo(seg), off = Rail.bedHalf(seg, spec) + 0.9;
      // open where a road crosses (its whole width and 1.5 m more) and along a station's platforms
      const gaps = Rail.crossingsOn(seg).map((q) => { const dm = R.dims(R.seg(q.c.road)); return [q.s - dm.total / 2 - 1.5, q.s + dm.total / 2 + 1.5]; });
      for (const st of D.list(STATIONS)) if (st.segment === seg.id) { const h = Rail.platformHalf(st) + 3 + (st.loop && !st.halt && spec.tracks === 1 ? Rail.LOOP_TURNOUT : 0); gaps.push([st.at * g.len - h, st.at * g.len + h]); }
      const open = (s) => gaps.some(([a, b]) => s > a && s < b) || Rail.gradeAt(seg, s) !== 'surface';
      for (const side of [1, -1]) {
        let run = [];
        const flush = () => { if (run.length > 1) out.push({ id: 'rail-' + seg.id + '-' + side + '-' + out.length, points: run, style: 'chain-link', height: 1.8, rail: true, segment: seg.id }); run = []; };
        const n = Math.max(2, Math.ceil(g.len / 4));
        for (let i = 0; i <= n; i++) {
          const s = (g.len * i) / n, p = G.polyAt(g.poly, g.cum, s);
          if (open(s)) { flush(); continue; }
          run.push([U.r2(p.x - p.ty * off * side), U.r2(p.y + p.tx * off * side)]);
        }
        flush();
      }
    }
    lineFenceCache = out;
    return out;
  };

  // A level crossing laid out (for the 3D view, the export and the tests), in its pack's style
  // (biome.transit.crossing: 'jp', else 'us'):
  //   {style, x, y, rail, road, reach (how far the road's width runs along the track), panel: [4 corners], stopLines: [[a, b]], posts: [{x, y, face}],
  //    arms: [{x, y, dir, length}], signs: [{x, y, face, kind}]}
  // face: the unit direction the post's lamps and sign look (toward the traffic coming); arms
  // pivot at their post's gate box, drawn raised, and `dir` is the way each lowers across its lane.
  // A Japanese crossing on a lane under 4 m wide has posts but no arms.
  Rail.crossingLayout = function (c) {
    const seg = R.seg(c.road), rs = Rail.seg(c.rail);
    if (!seg || !rs) return null;
    const rg = R.geo(seg), lg = Rail.geo(rs), dm = R.dims(seg);
    const rn = G.nearestOnPoly(rg.poly, c.x, c.y), ln = G.nearestOnPoly(lg.poly, c.x, c.y);
    const ra = rg.poly[Math.min(rn.i, rg.poly.length - 2)], rb = rg.poly[Math.min(rn.i, rg.poly.length - 2) + 1];
    const la = lg.poly[Math.min(ln.i, lg.poly.length - 2)], lb = lg.poly[Math.min(ln.i, lg.poly.length - 2) + 1];
    const rl = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]) || 1, ll = Math.hypot(lb[0] - la[0], lb[1] - la[1]) || 1;
    const t = [(rb[0] - ra[0]) / rl, (rb[1] - ra[1]) / rl], q = [(lb[0] - la[0]) / ll, (lb[1] - la[1]) / ll];
    const sin = Math.max(0.35, Math.abs(t[0] * q[1] - t[1] * q[0]));
    const tr = Rail.transitAt(c.x, c.y), style = tr.crossing === 'jp' ? 'jp' : 'us';
    const spec = Rail.spec(rs), hb = Rail.bedHalf(rs, spec) + 0.4, W = dm.roadway / 2;
    // the bed's half length along the road, and the road's half width along the track
    const along = hb / sin, across = W / sin;
    const P = (a, b) => [U.r2(c.x + q[0] * a + t[0] * b), U.r2(c.y + q[1] * a + t[1] * b)]; // a along the track, b along the road
    const out = { style, x: c.x, y: c.y, rail: c.rail, road: c.road, reach: U.r2(across), panel: [P(-across, -along), P(across, -along), P(across, along), P(-across, along)], stopLines: [], posts: [], arms: [], signs: [] };
    const keep = R.keep(), lane = style === 'jp' && dm.roadway < 4 ? 0 : 1;
    // each approach: coming along the road toward the crossing from either side
    for (const dir of [1, -1]) {
      const a = [t[0] * dir, t[1] * dir]; // the way the traffic comes
      const side = [a[1] * keep, -a[0] * keep]; // its own side of the road (the right, or the left where traffic keeps left)
      const at = (back, o) => [U.r2(c.x - a[0] * back + side[0] * o), U.r2(c.y - a[1] * back + side[1] * o)];
      const back = along + 1.2; // (the posts stand just clear of the bed)
      out.stopLines.push([at(back + 2.2, 0), at(back + 2.2, W - 0.3)]);
      const face = [U.r2(-a[0]), U.r2(-a[1])];
      out.posts.push({ ...xy(at(back, W + 0.55)), face });
      // (an arm a little nearer the track than its post)
      if (lane) out.arms.push({ ...xy(at(back - 0.75, W + 0.3)), dir: [U.r2(-side[0]), U.r2(-side[1])], length: U.r2(Math.max(2.4, W - 0.2)) });
      const sR = rg.cum[rn.i] + rn.f * ((rg.cum[rn.i + 1] || rg.cum[rn.i]) - rg.cum[rn.i]), room = dir > 0 ? sR : rg.len - sR; // (the road this side of the crossing)
      if (room > back + 34) out.signs.push({ ...xy(at(back + 30, W + 0.6)), face, kind: style === 'jp' ? 'jp-crossing-ahead' : 'us-rxr' });
    }
    return out;
  };
  const xy = (p) => ({ x: p[0], y: p[1] });

  // ---- drawing -----------------------------------------------------------------------------

  // Paint rail items [{poly, type, grade, color}].
  Rail.paint = function (ctx, items, alpha) {
    const z = V.cam.zoom;
    V.worldSpace(ctx);
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    const stroke = (list, width, color, dash, cap) => {
      if (!list.length) return;
      ctx.beginPath();
      for (const it of list) V.tracePoly(ctx, it.poly);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash || []);
      ctx.lineCap = cap || 'round';
      ctx.stroke();
    };
    const px = (n) => n / z;
    for (const it of items) {
      const w = Math.max(it.type.width, px(3));
      const one = [it];
      if (it.grade === 'underground') {
        stroke(one, Math.max(w * 0.7, px(2.5)), it.color, [px(9), px(6)], 'butt');
        continue;
      }
      if (it.grade === 'aerial') {
        // the two cables, thin, with a dash of cabins along them
        stroke(one, Math.max(px(3.5), it.type.width * 0.5), '#15171a');
        stroke(one, Math.max(px(1.6), it.type.width * 0.25), it.color);
        stroke(one, Math.max(px(3), it.type.width * 0.4), it.color, [px(2), px(16)], 'butt');
        continue;
      }
      if (it.grade === 'elevated') stroke(one, w + Math.max(3, px(5)), '#aab0b8'); // viaduct deck
      else if (it.grade === 'trench') stroke(one, w + Math.max(4, px(6)), '#101214'); // cutting
      stroke(one, w + px(2.5), '#15171a');
      stroke(one, w, it.color);
      if (it.grade === 'street') stroke(one, w * 0.45, '#3b3f45');
      else if (z >= 0.8) stroke(one, w * 0.72, 'rgba(20,22,26,0.55)', [0.5, 1.6], 'butt'); // sleepers
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    V.screenSpace(ctx);
  };

  V.addLayer({
    id: 'rail', name: 'Rail', order: 70,
    draw(ctx) {
      const b = V.bounds(), z = V.cam.zoom;
      const items = [];
      for (const s of D.list(Rail.SEGS)) {
        const g = Rail.geo(s);
        if (!G.boxOverlap(G.bbox(g.poly, 6), b)) continue;
        const type = Rail.type(s.railType), color = Rail.colorOf(s);
        for (const pc of Rail.pieces(s)) items.push({ poly: pc.poly, type, grade: pc.grade, color });
      }
      // lowest first, so elevated track draws over surface track
      const rank = { underground: 0, trench: 1, surface: 2, street: 2, elevated: 3, aerial: 4 };
      items.sort((p, q) => rank[p.grade] - rank[q.grade]);
      Rail.paint(ctx, items);
      if (z >= 0.5 && V.layer('roads').visible) {
        for (const c of Rail.crossings()) {
          if (c.x < b[0] || c.x > b[2] || c.y < b[1] || c.y > b[3]) continue;
          const [sx, sy] = V.w2s(c.x, c.y);
          if (c.kind === 'level') {
            ctx.beginPath();
            ctx.arc(sx, sy, 7, 0, Math.PI * 2);
            ctx.fillStyle = '#f4f4f4';
            ctx.fill();
            ctx.strokeStyle = '#d6453a';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(sx - 3.5, sy - 3.5);
            ctx.lineTo(sx + 3.5, sy + 3.5);
            ctx.moveTo(sx + 3.5, sy - 3.5);
            ctx.lineTo(sx - 3.5, sy + 3.5);
            ctx.strokeStyle = '#14161a';
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.rect(sx - 7, sy - 7, 14, 14);
            ctx.strokeStyle = c.kind === 'bridge' ? '#d9dde3' : '#e0b84a';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 2]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }
      for (const st of D.list(STATIONS)) drawStation(ctx, st, null);
    },
  });

  function drawStation(ctx, st, ring) {
    const p = Rail.stationPos(st);
    if (!p) return;
    const z = V.cam.zoom;
    const seg = Rail.seg(st.segment);
    const [sx, sy] = V.w2s(p.x, p.y);
    const a = -Math.atan2(p.ty, p.tx);
    const len = Math.max(16, Math.min(60 * z, 90)), wid = Math.max(9, Math.min(9 * z, 22));
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.roundRect(-len / 2, -wid / 2, len, wid, wid / 2);
    ctx.fillStyle = st.kind === 'underground' ? '#22262b' : '#f1f2f4';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ring || Rail.colorOf(seg);
    if (st.kind === 'underground') ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (st.kind === 'elevated') {
      ctx.strokeStyle = '#8b9099';
      ctx.lineWidth = 1;
      ctx.strokeRect(-len / 2 - 3, -wid / 2 - 3, len + 6, wid + 6);
    }
    ctx.restore();
    if (st.kind === 'underground') {
      // headhouse: the entrance building on the surface, set to one side of the track
      const hx = sx + (-p.ty) * (wid / 2 + 9), hy = sy - p.tx * (wid / 2 + 9);
      ctx.fillStyle = '#f1f2f4';
      ctx.strokeStyle = Rail.colorOf(seg);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(hx - 5, hy - 5, 10, 10);
      ctx.fill();
      ctx.stroke();
    }
    if (z > 0.2) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(16,18,20,0.9)';
      ctx.strokeText(st.name, sx, sy + wid / 2 + 16);
      ctx.fillStyle = '#fff';
      ctx.fillText(st.name, sx, sy + wid / 2 + 16);
    }
  }

  // ---- lines -------------------------------------------------------------------------------

  const PALETTE = ['#1f4fa0', '#d6453a', '#e08a2c', '#2e9a57', '#8a4fc7', '#8b6b4a', '#c7458f', '#3aa7b8'];
  Rail.editLine = function (line) {
    const name = h('input', { type: 'text', class: 'grow', value: line ? line.name : '', placeholder: 'e.g. Blue Line' });
    const color = h('input', { type: 'color', value: line ? line.color : PALETTE[D.list(LINES).length % PALETTE.length] });
    const save = () => {
      const n = name.value.trim();
      if (!n) return name.focus();
      m.close();
      if (line) D.transact('Edit rail line', () => D.update(LINES, line.id, { name: n, color: color.value }));
      else {
        const id = D.uid('ln', LINES);
        D.transact('Add rail line', () => D.add(LINES, { id, name: n, color: color.value }));
        T.opts.railLine = id;
        T.saveOpts();
      }
    };
    name.addEventListener('keydown', (e) => e.key === 'Enter' && save());
    const buttons = [h('button', { class: 'btn', onclick: () => m.close() }, 'Cancel'), h('button', { class: 'btn primary', onclick: save }, line ? 'Save' : 'Add line')];
    if (line) {
      buttons.unshift(h('button', { class: 'btn danger', onclick: () => {
        m.close();
        D.transact('Delete rail line', () => D.remove(LINES, line.id)); // its track stays, unassigned
        MB.bus.emit('tool');
      } }, 'Delete line'));
    }
    const m = MB.ui.modal({ title: line ? 'Rail line' : 'New rail line', body: h('div', { class: 'row' }, h('label', null, 'Name'), name, color), buttons });
  };

  // ---- selectable kinds --------------------------------------------------------------------

  T.graphKinds(Rail, {
    layer: 'rail', order: 70,
    width: (s) => Rail.type(s.railType).width,
    inspectSegs(segs) {
      const ui = MB.ui;
      const one = (key) => (new Set(segs.map((s) => s[key])).size === 1 ? segs[0][key] : undefined);
      const type = one('railType') ? Rail.type(one('railType')) : null;
      const upd = (label, patch) => D.transact(label, () => segs.forEach((s) => D.update(Rail.SEGS, s.id, patch)));
      const grades = type ? type.grades : Object.keys(Rail.GRADES);
      const street = grades.includes('street');
      const presets = grades.filter((g) => Rail.PRESETS[g]).map((g) => [Rail.GRADES[g].name + ' (' + MB.levels.text(Rail.PRESETS[g]) + ')', Rail.PRESETS[g]]);
      const running = new Set(segs.map((s) => (s.grade === 'street' ? 'street' : 'surface')));
      return [
        ui.title(segs.length === 1 ? 'Rail track' : segs.length + ' rail tracks'),
        ui.field('Type', ui.select(one('railType') || '', [...(type ? [] : [['', 'Mixed']]), ...Rail.TYPES.map((t) => [t.id, t.name])], (v) => {
          if (!v) return;
          const t = Rail.type(v);
          D.transact('Change rail type', () => segs.forEach((s) => D.update(Rail.SEGS, s.id, { railType: v, grade: t.aerial ? 'aerial' : s.grade === 'street' && t.grades.includes('street') ? 'street' : 'surface' })));
        })),
        street ? ui.field('Runs', ui.select(running.size === 1 ? [...running][0] : '', [...(running.size === 1 ? [] : [['', 'Mixed']]), ['surface', 'On its own track'], ['street', 'Along the street']], (v) => v && upd('Change how the track runs', { grade: v }))) : null,
        // (in the street: set in paving, or in the grass of a wide median: New Orleans' neutral ground)
        street && segs.every((s) => s.grade === 'street') ? ui.field('Track bed', ui.select(one('trackbed') === undefined ? '?' : one('trackbed') || '', [...(one('trackbed') === undefined ? [['?', 'Mixed']] : []), ['', 'By the road (grass down a wide median)'], ['grass', 'Grass'], ['paved', 'Paved']], (v) => v !== '?' && upd('Change the track bed', { trackbed: v || null }))) : null,
        ui.field('Line', ui.select(one('line') === undefined ? '?' : one('line') || '', [...(one('line') === undefined ? [['?', 'Mixed']] : []), ['', 'No line'], ...D.list(LINES).map((l) => [l.id, l.name])], (v) => v !== '?' && upd('Assign line', { line: v || null }))),
        ui.readout('Length', U.fmtLen(segs.reduce((a, s) => a + Rail.geo(s).len, 0))),
        ...(segs.every((s) => s.grade === 'street' || Rail.aerial(s)) ? [] : MB.levels.segFields(segs.filter((s) => s.grade !== 'street' && !Rail.aerial(s)), Rail, presets)),
        segs.every((s) => s.grade !== 'street' && !Rail.aerial(s) && !Rail.monorail(s)) ? ui.check('Snow shed over the track', segs.every((s) => s.snowShed), (on) => upd(on ? 'Add a snow shed' : 'Remove the snow shed', { snowShed: on ? true : undefined }), 'rail-snowshed') : null,
        segs.some((s) => Rail.aerial(s)) ? ui.note('An aerial line rides a cable on towers over whatever is below. Lots keep clear of its towers and its terminals; a station on it is drawn as a terminal.') : null,
        ui.actions([
          h('button', { class: 'btn', onclick: () => D.transact('Reverse track', () => segs.forEach((s) => Rail.reverse(s))) }, 'Reverse direction'),
          segs.some((s) => s.curve && s.curve.length) ? h('button', { class: 'btn', onclick: () => upd('Straighten track', { curve: [] }) }, 'Straighten') : null,
          ui.deleteBtn(),
        ]),
      ];
    },
    inspectNode(n) {
      const ui = MB.ui;
      const set = (k) => (v) => v != null && D.transact('Move rail node', () => D.update(Rail.NODES, n.id, { [k]: U.r2(v) }));
      return [
        ui.title(Rail.segsAt(n.id).length > 2 ? 'Rail junction' : 'Rail node'),
        ui.field('X (east, m)', ui.num(n.x, { step: 1 }, set('x'))),
        ui.field('Y (north, m)', ui.num(n.y, { step: 1 }, set('y'))),
        ...MB.levels.nodeFields(n, Rail),
        ui.actions([ui.deleteBtn()]),
      ];
    },
  });

  MB.kinds.add({
    path: STATIONS, layer: 'rail', order: 72,
    pick(ev) {
      for (const st of D.list(STATIONS)) {
        const p = Rail.stationPos(st);
        if (!p) continue;
        const [sx, sy] = V.w2s(p.x, p.y);
        if (Math.hypot(sx - ev.sx, sy - ev.sy) <= Math.max(12, 20 * V.cam.zoom)) return st;
      }
      return null;
    },
    highlight: (ctx, st, color) => drawStation(ctx, st, color === T.COLOR.sel ? V.COLORS.accent : color === T.COLOR.danger ? V.COLORS.danger : '#fff'),
    inBox: (b) => D.list(STATIONS).filter((st) => { const p = Rail.stationPos(st); return p && p.x >= b[0] && p.x <= b[2] && p.y >= b[1] && p.y <= b[3]; }),
    // Dragging slides a station along the track (and onto another track if dropped there).
    mover(items) {
      return {
        apply(dx, dy, ev) {
          if (items.length !== 1) return;
          const hit = Rail.hitSegment(ev.x, ev.y, 30 / V.cam.zoom, false);
          if (hit) D.update(STATIONS, items[0].id, { segment: hit.seg.id, at: Math.round((hit.s / (Rail.geo(hit.seg).len || 1)) * 1000) / 1000 });
        },
      };
    },
    remove: (st) => D.remove(STATIONS, st.id),
    inspect(objs) {
      const ui = MB.ui;
      if (objs.length > 1) return [ui.title(objs.length + ' stations'), ui.actions([ui.deleteBtn()])];
      const st = objs[0], seg = Rail.seg(st.segment);
      const upd = (patch) => D.transact('Edit station', () => D.update(STATIONS, st.id, patch));
      const line = seg && Rail.line(seg.line);
      return [
        ui.title('Station'),
        ui.field('Name', ui.text(st.name, (v) => upd({ name: v || st.name }), { id: 'station-name' })),
        ui.field('Kind', ui.select(st.kind, [['surface', 'Surface'], ['elevated', 'Elevated'], ['underground', 'Underground (with headhouse)']], (v) => upd({ kind: v }))),
        st.kind === 'surface' || !st.kind ? ui.check('Halt: a short platform and a shelter, no station building', !!st.halt, (on) => upd({ halt: on ? true : undefined }), 'station-halt') : null,
        st.kind === 'surface' || !st.kind ? ui.check('Passing loop: a second track and platform (single track)', !!st.loop, (on) => upd({ loop: on ? true : undefined }), 'station-loop') : null,
        (st.kind === 'surface' || !st.kind) && !st.halt ? ui.check('Footbridge over the tracks (where there is a platform each side)', !!st.footbridge, (on) => upd({ footbridge: on ? true : undefined }), 'station-footbridge') : null,
        ui.readout('Line', line ? line.name : 'No line'),
        ui.actions([ui.deleteBtn()]),
        ui.note('Every station is exported as a point of interest. Drag it to slide it along the track.'),
      ];
    },
  });

  // ---- Rail tool ---------------------------------------------------------------------------

  T.defOpts({ railType: 'commuter', railGrade: 'surface', railLine: null });
  const curType = () => Rail.type(T.opts.railType);
  // 'street' or 'surface': the old grade chips other than these set the height instead (railTool.level)
  const curGrade = () => (T.opts.railGrade === 'street' && curType().grades.includes('street') ? 'street' : curType().grades.includes('surface') || curType().monorail ? 'surface' : curType().grades[0]); // (a monorail is 'surface' track at its preset height)
  let railTool = null;
  const curLine = () => Rail.line(T.opts.railLine);

  T.register((railTool = T.makePathTool({
    id: 'rail', name: 'Rail', key: 'l', group: 'build', graph: Rail, layer: 'rail', minLength: 4,
    icon: '<path d="M8 3L6 21M16 3l2 18M7.500 7h9M7 12h10M6.500 17h11"/>',
    hintStart: 'Click to start track · 1 straight · 2 curve · pick the type, height and line below · Alt ignores snapping',
    props: () => ({ railType: curType().id, grade: curGrade(), line: curLine() ? curLine().id : null }),
    levels: true, maxGrade: 0.03, levelChips: true,
    // Only track of the same type (and both street-running or both not) forms a junction; other
    // track just crosses. Track far enough above or below passes over or under (levels.js).
    crosses: (s) => s.railType === curType().id && (s.grade === 'street') === (curGrade() === 'street'),
    // Street-running track rides along roads: free points stick to the road centerline.
    freeSnap(ev, snap) {
      if (curGrade() !== 'street' || !T.opts.snap || ev.alt) return snap;
      const z = V.cam.zoom;
      const n = R.hitNode(ev.x, ev.y, 12 / z);
      if (n) return { kind: 'free', x: n.x, y: n.y };
      const s = R.hitSegment(ev.x, ev.y, 10 / z, true);
      return s ? { kind: 'free', x: U.r2(s.x), y: U.r2(s.y) } : snap;
    },
    ghost(ctx, poly) {
      Rail.paint(ctx, [{ poly, type: curType(), grade: curGrade(), color: curLine() ? curLine().color : curType().color }], 0.7);
    },
    subbar() {
      const ui = MB.ui;
      const setType = (t) => {
        T.opts.railType = t.id;
        if (!t.grades.includes(T.opts.railGrade)) T.opts.railGrade = t.grades[0];
        if (t.monorail && railTool) railTool.level = Rail.PRESETS.monorail; // (up on its beams from the first point)
        T.saveOpts();
      };
      const line = curLine();
      const lineSel = ui.select(line ? line.id : '', [['', 'No line'], ...D.list(LINES).map((l) => [l.id, l.name])], (v) => ((T.opts.railLine = v || null), T.saveOpts()));
      return [
        ui.group(Rail.TYPES.map((t) => ui.chip([ui.swatch(t.color), t.name], curType().id === t.id, t.name, () => setType(t)))),
        ui.group(curType().grades.map((g) => {
          const z = Rail.PRESETS[g], lvl = railTool ? railTool.level || 0 : 0;
          const on = g === 'street' ? curGrade() === 'street' : curGrade() !== 'street' && lvl === (z || 0);
          const tip = g === 'street' ? 'Track along the street, sharing the road' : g === 'surface' ? 'Track on the ground' : Rail.GRADES[g].name + ': the next points go ' + MB.levels.text(z) + ' (Page Up / Page Down to adjust)';
          return ui.chip(Rail.GRADES[g].name, on, tip, () => {
            T.opts.railGrade = g === 'street' ? 'street' : 'surface';
            if (railTool) railTool.level = z || 0;
            T.saveOpts(); // (refreshes the chips)
            MB.bus.emit('hint');
          });
        })),
        ui.group(line ? ui.swatch(line.color) : null, lineSel,
          line ? h('button', { class: 'chip', onclick: () => Rail.editLine(line) }, 'Edit') : null,
          h('button', { class: 'chip', onclick: () => Rail.editLine(null) }, '+ Line')),
        ui.modeChips(),
        ui.group(ui.snapChips()[0]),
      ];
    },
  })));

  // ---- Station placer ----------------------------------------------------------------------

  T.register({
    id: 'station', name: 'Station', key: 'n', cursor: 'crosshair', group: 'build',
    icon: '<rect x="4" y="9" width="16" height="7" rx="3.500"/><path d="M2 12.500h2M20 12.500h2M9 12.500h6"/>',
    hint: 'Click on a rail track to place a station, then name it in the inspector',
    hover: null,
    pick: (ev) => (V.editable('rail') ? Rail.hitSegment(ev.x, ev.y, 24 / V.cam.zoom, false) : null),
    onMove(ev) {
      this.hover = this.pick(ev);
    },
    onDown(ev) {
      if (!V.editable('rail')) return MB.ui.toast('The Rail layer is hidden or locked.');
      const hit = this.pick(ev);
      if (!hit) return MB.ui.toast('Stations go on a rail track: click a track.');
      const g = Rail.gradeAt(hit.seg, hit.s), kind = g === 'underground' ? 'underground' : g === 'elevated' ? 'elevated' : 'surface';
      const st = { id: D.uid('st', STATIONS), name: 'Station ' + (D.list(STATIONS).length + 1), segment: hit.seg.id, at: Math.round((hit.s / (Rail.geo(hit.seg).len || 1)) * 1000) / 1000, kind };
      D.transact('Add station', () => D.add(STATIONS, st));
      MB.sel.only(MB.sel.key(STATIONS, st.id));
      setTimeout(() => {
        const inp = document.getElementById('station-name');
        if (inp) {
          inp.focus();
          inp.select();
        }
      }, 80);
    },
    deactivate() {
      this.hover = null;
    },
    draw(ctx) {
      for (const it of MB.sel.items()) MB.kinds.byPath[it.path].highlight(ctx, it.obj, T.COLOR.sel);
      if (this.hover && V.mouse.inside) T.drawSnap(ctx, { kind: 'seg', x: this.hover.x, y: this.hover.y });
    },
  });
})();
