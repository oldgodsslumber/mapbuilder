// Raising and sinking roads (BRIDGES_PLAN.md). A road node may carry `level`: metres above (+) or
// below (-) the ground there; missing or 0 = on the ground, as before. A segment with a raised or
// sunk end runs a straight line between its two end heights instead of following the ground
// (terrain.js profileOf), and what gets built along it is worked out from how far that line is
// above or below the ground: a bridge, an embankment or cutting, an open cut with walls, or a
// tunnel. A segment may force one of those with `structure`.
// Where a road being drawn crosses another far enough above or below it, no junction is made.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, G = MB.geom;
  const Lv = (MB.levels = {
    STEP: 2, // Page Up / Page Down while drawing
    FINE: 0.5, // ...with Shift
    MIN: -30,
    MAX: 40,
    CLEAR: 5, // surface-to-surface height difference at a crossing that makes it an overpass
    BRIDGE: 2.5, // more than this above the ground: a bridge
    CUT: 2.5, // more than this below the ground: an open cut with retaining walls
    TUNNEL: 7, // this far below: a tunnel (the road is hidden, the ground above left alone)
    OVERPASS: 6, // how high Make overpass lifts a road
    STRUCTURES: [['', 'Auto'], ['bridge', 'Bridge'], ['embankment', 'Embankment'], ['cut', 'Cut'], ['tunnel', 'Tunnel']],
  });
  const R = MB.roads;

  Lv.of = (n) => (n && +n.level) || 0;
  Lv.round = (v) => Math.round(U.clamp(v, Lv.MIN, Lv.MAX) * 2) / 2;
  // Does a segment of `graph` leave the ground's own line? (either end raised or sunk, or forced)
  Lv.leveled = (seg, graph) => {
    graph = graph || R;
    return !!(seg && (seg.structure || Lv.of(graph.node(seg.from)) || Lv.of(graph.node(seg.to))));
  };
  Lv.text = (v) => (!v ? 'On the ground' : (v > 0 ? '+' : '−') + U.r2(Math.abs(v)) + ' m');
  // The steepest a road may climb: highways and ramps gentler than streets.
  Lv.maxGrade = (seg) => {
    const t = R.type(seg);
    return t.divided || t.ramp || t.id === 'highway' ? 0.05 : 0.08;
  };
  // The steepest stretch of a segment's profile, as a fraction (0.06 = 6%), over at least 8 m.
  Lv.grade = (seg) => {
    const prof = MB.terrain && MB.terrain.exists() ? MB.terrain.roadProfile(seg) : null;
    if (!prof || prof.length < 2) return 0;
    let worst = 0;
    for (let i = 0, j = 0; i < prof.length; i++) {
      while (j < prof.length - 1 && prof[j].s - prof[i].s < 8) j++;
      const ds = prof[j].s - prof[i].s;
      if (ds >= 7.9) worst = Math.max(worst, Math.abs(prof[j].z - prof[i].z) / ds);
    }
    return worst;
  };
  Lv.steep = (seg) => Lv.leveled(seg) && Lv.grade(seg) > Lv.maxGrade(seg) + 0.005;

  // The level a new node gets where a segment is split at curve parameter t: in between its ends'.
  Lv.splitProps = (graph) => (seg, t) => {
    const a = Lv.of(graph.node(seg.from)), b = Lv.of(graph.node(seg.to));
    if (!a && !b) return {};
    const v = Lv.round(a + (b - a) * t);
    return v ? { level: v } : {};
  };

  // Height of the road surface `s` metres along an existing segment.
  Lv.zAlong = (seg, s) => {
    const prof = MB.terrain.roadProfile(seg);
    let i = 0;
    while (i < prof.length - 2 && prof[i + 1].s < s) i++;
    const a = prof[i], b = prof[i + 1] || a, u = b.s > a.s ? U.clamp((s - a.s) / (b.s - a.s), 0, 1) : 0;
    return a.z + (b.z - a.z) * u;
  };
  // Height of a path being drawn from node a to node b, fraction u of the way along at (x, y).
  Lv.pathZ = (a, b, u, x, y) => {
    const Tn = MB.terrain;
    const la = Lv.of(a), lb = Lv.of(b);
    if (!la && !lb) return Tn.nodeHeight({ x, y });
    return Tn.nodeHeight(a) + (Tn.nodeHeight(b) - Tn.nodeHeight(a)) * u;
  };
  // For graph.addPath: true where the path crosses `seg` far enough above or below it that the two
  // should not meet. hit: {ta, tb, x, y}; a, b: the path's end nodes.
  Lv.passes = (seg, hit, a, b) => {
    const Tn = MB.terrain;
    if (!Tn || !Tn.exists()) return false;
    if (!Lv.of(a) && !Lv.of(b) && !Lv.leveled(seg)) return false;
    const zPath = Lv.pathZ(a, b, hit.ta, hit.x, hit.y), zSeg = Lv.zAlong(seg, R.tToDist(seg, hit.tb));
    return Math.abs(zPath - zSeg) >= Lv.CLEAR;
  };

  // For things that stand beside a road (street trees, poles): null when the whole road is on the
  // ground, else a test of whether `s` metres along it is (not on a bridge, in a cut or a tunnel).
  Lv.groundTest = (seg) => {
    if (!Lv.leveled(seg) || !MB.terrain) return null;
    const prof = MB.terrain.roadProfile(seg), len = prof[prof.length - 1].s || 1;
    return (s) => {
      const p = prof[Math.round(U.clamp(s / len, 0, 1) * (prof.length - 1))];
      return !(p.bridge || p.cut || p.tunnel);
    };
  };
  // A key that changes whenever a segment's heights do, for caches of things along it.
  Lv.key = (seg) => (Lv.leveled(seg) ? Lv.of(R.node(seg.from)) + '/' + Lv.of(R.node(seg.to)) + '/' + (seg.structure || '') : '');

  // ---- bridge styles (BRIDGES_PLAN.md phase 2) -----------------------------------------------
  // A segment may carry bridgeStyle and railing ('' / missing = Auto). Auto picks from the longest
  // bridge stretch, the road type and the regional pack where the bridge stands.
  Lv.BRIDGE_STYLES = [['', 'Auto'], ['beam', 'Concrete beam'], ['truss', 'Steel truss'], ['girder', 'Steel girder'], ['arch', 'Stone arch'], ['trestle', 'Timber trestle']];
  Lv.RAILINGS = [['', 'As the style'], ['parapet', 'Concrete parapet'], ['steel', 'Steel rail'], ['stone', 'Stone wall'], ['timber', 'Timber'], ['none', 'None']];
  Lv.STYLE_RAILING = { beam: 'parapet', truss: 'steel', girder: 'steel', arch: 'stone', trestle: 'timber' };
  Lv.STONE_PACKS = new Set(['old-town-marblehead', 'coastal-new-england', 'classic-northeast-urban']); // stone arches, stone portals
  Lv.TIMBER_PACKS = new Set(['rural-farmland', 'pacific-northwest']);
  const styleName = (id) => (Lv.BRIDGE_STYLES.find((x) => x[0] === id) || [0, id])[1];
  // where along a segment it is a bridge: [{s0, s1, mid: [x, y]}], from its profile
  Lv.bridgeRuns = (seg) => {
    const Tn = MB.terrain;
    if (!Tn) return [];
    const prof = Tn.roadProfile(seg), out = [];
    for (let i = 0; i < prof.length; i++) {
      if (!prof[i].bridge) continue;
      let j = i;
      while (j + 1 < prof.length && prof[j + 1].bridge) j++;
      const m = prof[(i + j) >> 1];
      out.push({ s0: prof[Math.max(0, i - 1)].s, s1: prof[Math.min(prof.length - 1, j + 1)].s, mid: [m.x, m.y] });
      i = j;
    }
    return out;
  };
  // The whole length of the bridge a run belongs to: a bridge carried on through a node into the
  // next segment (and on) counts as one, so one bridge gets one style.
  Lv.bridgeSpan = (seg, run) => {
    let total = run.s1 - run.s0;
    const len = MB.terrain.roadProfile(seg).slice(-1)[0].s;
    const walk = (s, nodeId) => {
      for (let guard = 0; guard < 30; guard++) {
        const at = R.segsAt(nodeId);
        if (at.length !== 2) return;
        const nx = at.find((o) => o.id !== s.id);
        const runs = Lv.bridgeRuns(nx), nlen = MB.terrain.roadProfile(nx).slice(-1)[0].s, fromStart = nx.from === nodeId;
        const r = runs.find((q) => (fromStart ? q.s0 < 0.5 : q.s1 > nlen - 0.5));
        if (!r) return;
        total += r.s1 - r.s0;
        if (fromStart ? r.s1 < nlen - 0.5 : r.s0 > 0.5) return;
        s = nx;
        nodeId = fromStart ? nx.to : nx.from;
      }
    };
    if (run.s0 < 0.5) walk(seg, seg.from);
    if (run.s1 > len - 0.5) walk(seg, seg.to);
    return total;
  };
  Lv.packAt = (x, y) => (MB.buildings && MB.buildings.biomeAt ? MB.buildings.biomeAt(x, y) : '') || '';
  Lv.autoStyle = (seg, run) => {
    const t = R.type(seg), d = R.dims(seg, t), span = run ? Lv.bridgeSpan(seg, run) : 0, pack = run ? Lv.packAt(run.mid[0], run.mid[1]) : '';
    if (t.surface === 'dirt') return 'trestle';
    if (t.divided || t.ramp || t.id === 'highway' || d.lanes >= 4) return span > 240 ? 'truss' : 'beam';
    if (Lv.TIMBER_PACKS.has(pack) && span <= 45) return 'trestle';
    if (Lv.STONE_PACKS.has(pack)) return span <= 90 ? 'arch' : 'truss';
    return span > 160 ? 'truss' : 'beam';
  };
  // {style, railing, auto, styleAuto} for one bridge stretch of a segment (the longest when no run given)
  Lv.bridgeOf = (seg, run) => {
    if (!run) run = Lv.bridgeRuns(seg).sort((p, q) => q.s1 - q.s0 - (p.s1 - p.s0))[0];
    const auto = Lv.autoStyle(seg, run), style = seg.bridgeStyle || auto;
    return { style, railing: seg.railing || Lv.STYLE_RAILING[style] || 'parapet', auto: !seg.bridgeStyle, styleAuto: auto };
  };
  Lv.styleName = styleName;

  // ---- edits --------------------------------------------------------------------------------

  // Set the level of some road nodes (in a transaction of its own).
  Lv.setNodes = function (ids, v, label) {
    v = Lv.round(v);
    D.transact(label || 'Change road height', () => {
      for (const id of ids) if (R.node(id) && !R.node(id).roundabout) D.update(R.NODES, id, { level: v || undefined });
    });
  };
  // Raise or sink whole segments: every end node of them goes to `v`; the roads beyond become the
  // ramps up and down.
  Lv.setSegs = function (segs, v) {
    const ids = new Set();
    for (const s of segs) if (!s.roundabout) ids.add(s.from).add(s.to);
    Lv.setNodes([...ids], v, v > 0 ? 'Raise road' : v < 0 ? 'Sink road' : 'Lower road to the ground');
  };
  // A plain crossing of two roads that run straight through it: the two pairs of arms that line up.
  Lv.crossingPairs = function (nodeId) {
    const segs = R.segsAt(nodeId);
    if (segs.length !== 4 || segs.some((s) => s.roundabout || s.from === s.to)) return null;
    const dirs = segs.map((s) => {
      const g = R.geo(s), p = s.from === nodeId ? G.polyAt(g.poly, g.cum, Math.min(6, g.len)) : G.polyAt(g.poly, g.cum, Math.max(0, g.len - 6));
      const n = R.node(nodeId), l = Math.hypot(p.x - n.x, p.y - n.y) || 1;
      return [(p.x - n.x) / l, (p.y - n.y) / l];
    });
    const dot = (i, j) => dirs[i][0] * dirs[j][0] + dirs[i][1] * dirs[j][1];
    for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]]) {
      if (dot(a, b) < -0.85 && dot(c, d) < -0.85) return [[segs[a], segs[b]], [segs[c], segs[d]]];
    }
    return null;
  };
  // Take a plain crossing apart: the road `pair` keeps going straight over (lifted Lv.OVERPASS), the
  // other stays on the ground, each on a node of its own at the same spot.
  Lv.makeOverpass = function (nodeId, pairIndex) {
    const pairs = Lv.crossingPairs(nodeId);
    if (!pairs) return false;
    const over = pairs[pairIndex || 0], n = R.node(nodeId);
    D.transact('Make overpass', () => {
      const id = D.uid('n', R.NODES);
      D.add(R.NODES, { id, x: n.x, y: n.y, level: Math.max(Lv.OVERPASS, Lv.of(n) + Lv.OVERPASS) });
      for (const s of over) D.update(R.SEGS, s.id, s.from === nodeId ? { from: id } : { to: id });
    });
    return true;
  };

  // ---- inspector pieces (tools.js) -----------------------------------------------------------

  // Height controls for a junction or road node.
  Lv.nodeFields = function (n) {
    const ui = MB.ui, h = U.h, v = Lv.of(n);
    const out = [
      ui.field('Height (m)', ui.num(v || 0, { min: Lv.MIN, max: Lv.MAX, step: 0.5, title: 'How far above (+) or below (−) the ground the road is here. 0 follows the ground.' }, (x) => x != null && Lv.setNodes([n.id], x))),
      ui.actions([
        h('button', { class: 'btn', title: 'Lower by ' + Lv.STEP + ' m', onclick: () => Lv.setNodes([n.id], v - Lv.STEP) }, '− ' + Lv.STEP + ' m'),
        h('button', { class: 'btn', title: 'Raise by ' + Lv.STEP + ' m', onclick: () => Lv.setNodes([n.id], v + Lv.STEP) }, '+ ' + Lv.STEP + ' m'),
        v ? h('button', { class: 'btn', onclick: () => Lv.setNodes([n.id], 0) }, 'To the ground') : null,
      ]),
    ];
    const pairs = Lv.crossingPairs(n.id);
    if (pairs) {
      const name = (pair) => pair[0].name || pair[1].name || R.type(pair[0]).name.toLowerCase();
      out.push(ui.note('Two roads cross straight through here. Make one go over the other, with no junction:'));
      out.push(ui.actions(pairs.map((pair, i) => h('button', { class: 'btn', title: 'Lift this road ' + Lv.OVERPASS + ' m over the other; the roads beyond become its ramps', onclick: () => Lv.makeOverpass(n.id, i) }, 'Lift the ' + name(pair) + ' over'))));
    }
    return out;
  };
  // Raise / sink / structure controls for some road segments, plus a warning for steep ramps.
  Lv.segFields = function (segs) {
    const ui = MB.ui, h = U.h, out = [];
    segs = segs.filter((s) => !s.roundabout);
    if (!segs.length) return out;
    const ends = new Set();
    for (const s of segs) ends.add(Lv.of(R.node(s.from))).add(Lv.of(R.node(s.to)));
    const one = ends.size === 1 ? [...ends][0] : null;
    let amount = one || Lv.OVERPASS;
    out.push(ui.readout('Height', one == null ? 'Ends at different heights' : Lv.text(one)));
    out.push(ui.field('Raise or sink by (m)', ui.num(Math.abs(amount), { min: 0.5, max: Lv.MAX, step: 0.5 }, (x) => x != null && (amount = Math.abs(x)))));
    out.push(ui.actions([
      h('button', { class: 'btn', title: 'Lift both ends of the road; the roads beyond become ramps', onclick: () => Lv.setSegs(segs, Math.abs(amount)) }, 'Raise'),
      h('button', { class: 'btn', title: 'Sink both ends below the ground: an open cut, or a tunnel when deep', onclick: () => Lv.setSegs(segs, -Math.abs(amount)) }, 'Sink'),
      one !== 0 ? h('button', { class: 'btn', onclick: () => Lv.setSegs(segs, 0) }, 'To the ground') : null,
    ]));
    const st = new Set(segs.map((s) => s.structure || ''));
    out.push(ui.field('Built as', ui.select(st.size === 1 ? [...st][0] : 'mixed', (st.size === 1 ? [] : [['mixed', 'Mixed']]).concat(Lv.STRUCTURES), (v) => v !== 'mixed' &&
      D.transact('Change how the road is built', () => segs.forEach((s) => D.update(R.SEGS, s.id, { structure: v || undefined }))))));
    // bridge style and railing, where any of them is a bridge somewhere
    const bridged = segs.filter((sg) => Lv.bridgeRuns(sg).length);
    if (bridged.length) {
      const bs = new Set(bridged.map((sg) => sg.bridgeStyle || '')), rl = new Set(bridged.map((sg) => sg.railing || ''));
      const autoName = bridged.length === 1 ? 'Auto (' + styleName(Lv.bridgeOf(bridged[0]).styleAuto).toLowerCase() + ')' : 'Auto';
      const styles = Lv.BRIDGE_STYLES.map(([v, n]) => [v, v ? n : autoName]);
      out.push(ui.field('Bridge style', ui.select(bs.size === 1 ? [...bs][0] : 'mixed', (bs.size === 1 ? [] : [['mixed', 'Mixed']]).concat(styles), (v) => v !== 'mixed' &&
        D.transact('Change bridge style', () => bridged.forEach((sg) => D.update(R.SEGS, sg.id, { bridgeStyle: v || undefined }))))));
      out.push(ui.field('Railing', ui.select(rl.size === 1 ? [...rl][0] : 'mixed', (rl.size === 1 ? [] : [['mixed', 'Mixed']]).concat(Lv.RAILINGS), (v) => v !== 'mixed' &&
        D.transact('Change bridge railing', () => bridged.forEach((sg) => D.update(R.SEGS, sg.id, { railing: v || undefined }))))));
    }
    const steep = segs.filter((s) => Lv.steep(s));
    if (steep.length) out.push(ui.note('Too steep: ' + Math.round(Math.max(...steep.map(Lv.grade)) * 100) + '% where this road type should stay under ' + Math.round(Lv.maxGrade(steep[0]) * 100) + '%. Lengthen the ramp, or raise the next junction along part of the way.'));
    if (steep.length) out[out.length - 1].classList.add('warn');
    return out;
  };
})();
