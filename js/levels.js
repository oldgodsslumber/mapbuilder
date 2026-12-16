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
  // Roads and rail share this model (BRIDGES_PLAN.md phase 3): `graph` is MB.roads when left out.
  const isRail = (graph) => !!graph && graph === MB.rail;
  const profile = (seg, graph) => (isRail(graph) ? MB.terrain.railProfile(seg) : MB.terrain.roadProfile(seg));
  Lv.profile = profile;
  Lv.isRail = isRail;
  Lv.RAIL_GRADE = 0.03; // the steepest track should climb

  Lv.of = (n) => (n && +n.level) || 0;
  Lv.round = (v) => Math.round(U.clamp(v, Lv.MIN, Lv.MAX) * 2) / 2;
  // Does a segment of `graph` leave the ground's own line? (either end raised or sunk, or forced)
  Lv.leveled = (seg, graph) => {
    graph = graph || R;
    if (isRail(graph) && graph.aerial(seg)) return false; // an aerial line hangs from its towers
    return !!(seg && (seg.structure || Lv.of(graph.node(seg.from)) || Lv.of(graph.node(seg.to))));
  };
  Lv.text = (v) => (!v ? 'On the ground' : (v > 0 ? '+' : '−') + U.r2(Math.abs(v)) + ' m');
  // The steepest a road may climb: highways and ramps gentler than streets.
  Lv.maxGrade = (seg, graph) => {
    if (isRail(graph)) return Lv.RAIL_GRADE;
    const t = R.type(seg);
    return t.divided || t.ramp || t.id === 'highway' ? 0.05 : 0.08;
  };
  // The steepest stretch of a segment's profile, as a fraction (0.06 = 6%), over at least 8 m.
  Lv.grade = (seg, graph) => {
    const prof = MB.terrain && MB.terrain.exists() ? profile(seg, graph) : null;
    if (!prof || prof.length < 2) return 0;
    let worst = 0;
    for (let i = 0, j = 0; i < prof.length; i++) {
      while (j < prof.length - 1 && prof[j].s - prof[i].s < 8) j++;
      const ds = prof[j].s - prof[i].s;
      if (ds >= 7.9) worst = Math.max(worst, Math.abs(prof[j].z - prof[i].z) / ds);
    }
    return worst;
  };
  Lv.steep = (seg, graph) => Lv.leveled(seg, graph) && Lv.grade(seg, graph) > Lv.maxGrade(seg, graph) + 0.005;

  // The level a new node gets where a segment is split at curve parameter t: in between its ends'.
  Lv.splitProps = (graph) => (seg, t) => {
    const a = Lv.of(graph.node(seg.from)), b = Lv.of(graph.node(seg.to));
    if (!a && !b) return {};
    const v = Lv.round(a + (b - a) * t);
    return v ? { level: v } : {};
  };

  // Height of the road surface `s` metres along an existing segment.
  Lv.zAlong = (seg, s, graph) => {
    const prof = profile(seg, graph);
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
  Lv.passesFor = (graph) => (seg, hit, a, b) => {
    const Tn = MB.terrain;
    graph = graph || R;
    if (!Tn || !Tn.exists()) return false;
    if (!Lv.of(a) && !Lv.of(b) && !Lv.leveled(seg, graph)) return false;
    const zPath = Lv.pathZ(a, b, hit.ta, hit.x, hit.y), zSeg = Lv.zAlong(seg, graph.tToDist(seg, hit.tb), graph);
    return Math.abs(zPath - zSeg) >= (isRail(graph) ? Lv.RAIL_CLEAR : Lv.CLEAR);
  };
  Lv.RAIL_CLEAR = 5.5;
  Lv.passes = Lv.passesFor(R);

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
  Lv.BRIDGE_STYLES = [['', 'Auto'], ['beam', 'Concrete beam'], ['truss', 'Steel truss'], ['girder', 'Steel girder'], ['jp-rc', 'Concrete rigid-frame viaduct'], ['arch', 'Stone arch'], ['trestle', 'Timber trestle'], ['causeway', 'Causeway (low concrete trestle)'], ['covered', 'Covered bridge'], ['bascule', 'Drawbridge (bascule)'], ['suspension', 'Suspension']];
  Lv.HAND_STYLES = new Set(['covered', 'bascule', 'suspension']); // phase 4: never picked by Auto
  Lv.RAILINGS = [['', 'As the style'], ['parapet', 'Concrete parapet'], ['steel', 'Steel rail'], ['stone', 'Stone wall'], ['timber', 'Timber'], ['none', 'None']];
  Lv.STYLE_RAILING = { beam: 'parapet', truss: 'steel', girder: 'steel', 'jp-rc': 'parapet', arch: 'stone', trestle: 'timber', causeway: 'parapet', covered: 'none', bascule: 'steel', suspension: 'steel' };
  Lv.STONE_PACKS = new Set(['northeast-colonial', 'coastal-new-england', 'classic-northeast-urban']); // stone arches, stone portals
  Lv.TIMBER_PACKS = new Set(['rural-farmland', 'pacific-northwest']);
  const styleName = (id) => (Lv.BRIDGE_STYLES.find((x) => x[0] === id) || [0, id])[1];
  // where along a segment it is a bridge: [{s0, s1, mid: [x, y]}], from its profile
  Lv.bridgeRuns = (seg, graph) => {
    const Tn = MB.terrain;
    if (!Tn) return [];
    const prof = profile(seg, graph), out = [];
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
  // bridgeExtent also gives how much of the bridge lies before this run (along the segment's own
  // direction), so a design laid out over the whole bridge (suspension towers, a drawbridge's
  // opening) can place its parts; those designs are symmetric, so a reversed neighbour agrees.
  Lv.bridgeExtent = (seg, run, graph) => {
    graph = graph || R;
    const len = profile(seg, graph).slice(-1)[0].s;
    const walk = (s, nodeId) => {
      let total = 0;
      for (let guard = 0; guard < 30; guard++) {
        const at = graph.segsAt(nodeId);
        if (at.length !== 2) return;
        const nx = at.find((o) => o.id !== s.id);
        const runs = Lv.bridgeRuns(nx, graph), nlen = profile(nx, graph).slice(-1)[0].s, fromStart = nx.from === nodeId;
        const r = runs.find((q) => (fromStart ? q.s0 < 0.5 : q.s1 > nlen - 0.5));
        if (!r) return total;
        total += r.s1 - r.s0;
        if (fromStart ? r.s1 < nlen - 0.5 : r.s0 > 0.5) return total;
        s = nx;
        nodeId = fromStart ? nx.to : nx.from;
      }
      return total;
    };
    const before = run.s0 < 0.5 ? walk(seg, seg.from) : 0, after = run.s1 > len - 0.5 ? walk(seg, seg.to) : 0;
    return { before, total: before + (run.s1 - run.s0) + after };
  };
  Lv.bridgeSpan = (seg, run, graph) => Lv.bridgeExtent(seg, run, graph).total;
  Lv.CAUSEWAY_PACKS = new Set(['southern-gulf', 'nola-quarter', 'nola-shotgun', 'nola-garden']);
  Lv.packAt = (x, y) => (MB.buildings && MB.buildings.biomeAt ? MB.buildings.biomeAt(x, y) : '') || '';
  Lv.autoStyle = (seg, run, graph) => {
    const span = run ? Lv.bridgeSpan(seg, run, graph) : 0, pack = run ? Lv.packAt(run.mid[0], run.mid[1]) : '';
    if (isRail(graph)) {
      if (seg.railType === 'monorail') return 'monorail-beam'; // (its own beams and piers: view3d monorailLine)
      // the El for subways; old stone viaducts in the stone-built packs; trusses over long gaps
      // (an El runs on girders however long it is down an avenue: a truss only for a long crossing
      // whose middle is over water)
      // a pack's own viaduct (Tokyo's: concrete rigid frames, transit.viaduct), but a truss for a
      // long crossing over water
      const tv = MB.rail && MB.rail.transitAt && run ? MB.rail.transitAt(run.mid[0], run.mid[1]).viaduct : null;
      if (tv && seg.railType !== 'light-rail') return span > 120 && MB.buildings && MB.buildings.wetAt && MB.buildings.wetAt(run.mid[0], run.mid[1]) ? 'truss' : tv;
      if (seg.railType === 'subway') return span > 120 && run && MB.buildings && MB.buildings.wetAt && MB.buildings.wetAt(run.mid[0], run.mid[1]) ? 'truss' : 'girder';
      if (seg.railType === 'light-rail') return span > 160 ? 'truss' : 'beam';
      if (Lv.TIMBER_PACKS.has(pack) && seg.railType === 'freight' && span <= 60) return 'trestle';
      if (Lv.STONE_PACKS.has(pack) && span <= 120) return 'arch';
      return span > 50 ? 'truss' : 'beam';
    }
    const t = R.type(seg), d = R.dims(seg, t);
    if (t.surface === 'dirt') return 'trestle';
    // the Gulf's and New Orleans' long low crossings over a lake or bay: a causeway
    if (span > 300 && Lv.CAUSEWAY_PACKS.has(pack)) return 'causeway';
    if (t.divided || t.ramp || t.id === 'highway' || d.lanes >= 4) return span > 240 ? 'truss' : 'beam';
    if (Lv.TIMBER_PACKS.has(pack) && span <= 45) return 'trestle';
    if (Lv.STONE_PACKS.has(pack)) return span <= 90 ? 'arch' : 'truss';
    return span > 160 ? 'truss' : 'beam';
  };
  // {style, railing, auto, styleAuto} for one bridge stretch of a segment (the longest when no run given)
  Lv.bridgeOf = (seg, run, graph) => {
    if (!run) run = Lv.bridgeRuns(seg, graph).sort((p, q) => q.s1 - q.s0 - (p.s1 - p.s0))[0];
    const auto = Lv.autoStyle(seg, run, graph), style = seg.bridgeStyle || auto;
    // track gets steel railings on any style but stone
    const rail = isRail(graph) ? (style === 'monorail-beam' ? 'none' : style === 'arch' ? 'stone' : style === 'jp-rc' ? 'parapet' : style === 'trestle' ? 'timber' : style === 'covered' ? 'none' : 'steel') : null;
    return { style, railing: seg.railing || rail || Lv.STYLE_RAILING[style] || 'parapet', auto: !seg.bridgeStyle, styleAuto: auto };
  };
  Lv.styleName = styleName;

  // ---- edits --------------------------------------------------------------------------------

  // Set the level of some road nodes (in a transaction of its own).
  Lv.setNodes = function (ids, v, label, graph) {
    graph = graph || R;
    v = Lv.round(v);
    D.transact(label || (isRail(graph) ? 'Change track height' : 'Change road height'), () => {
      for (const id of ids) if (graph.node(id) && !graph.node(id).roundabout) D.update(graph.NODES, id, { level: v || undefined });
    });
  };
  // Raise or sink whole segments: every end node of them goes to `v`; the roads beyond become the
  // ramps up and down.
  Lv.setSegs = function (segs, v, graph) {
    const ids = new Set(), what = isRail(graph) ? 'track' : 'road';
    for (const s of segs) if (!s.roundabout) ids.add(s.from).add(s.to);
    Lv.setNodes([...ids], v, v > 0 ? 'Raise ' + what : v < 0 ? 'Sink ' + what : 'Lower ' + what + ' to the ground', graph);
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

  // A diamond interchange where a road crosses a highway (the Midwest's signature transport): the
  // road lifted over the highway as Make overpass does, and four one-way ramps (road type
  // 'highway-ramp'), one in each quarter: on each side of the highway an off-ramp leaving the
  // carriageway on that side before the bridge and an on-ramp joining it after (traffic drives on
  // the right), each from a point on the highway `along` metres out to one on the road `out`
  // metres from the middle. GTA scale: about three quarters of a real diamond's. Returns the ramp
  // segment ids, or null when the crossing is not a highway and a road running straight through.
  Lv.diamondPairs = function (nodeId) {
    const pairs = Lv.crossingPairs(nodeId);
    if (!pairs) return null;
    const hi = pairs.findIndex((p) => p.every((s) => R.type(s).divided)), ri = 1 - hi;
    if (hi < 0 || pairs[ri].some((s) => R.type(s).divided || R.type(s).ramp)) return null;
    return { hwy: pairs[hi], road: pairs[ri], roadIndex: ri };
  };
  Lv.makeDiamond = function (nodeId, o) {
    o = o || {};
    const dp = Lv.diamondPairs(nodeId), n = R.node(nodeId);
    if (!dp || !D.get('styleLibrary.roadTypes', 'highway-ramp')) return null;
    // the way out along an arm, and the point `d` out along it (short arms shorten the diamond)
    const arm = (s) => {
      const g = R.geo(s), from = s.from === nodeId;
      return { len: g.len, at: (d) => G.polyAt(g.poly, g.cum, from ? Math.min(d, g.len) : Math.max(0, g.len - d)) };
    };
    const hA = dp.hwy.map(arm), rA = dp.road.map(arm);
    const along = Math.min(o.along || 230, ...hA.map((a) => a.len - 25)), out = Math.min(o.out || 60, ...rA.map((a) => a.len - 20));
    if (along < 80 || out < 25) return null;
    const unit = (p) => { const l = Math.hypot(p.x - n.x, p.y - n.y) || 1; return [(p.x - n.x) / l, (p.y - n.y) / l]; };
    const ids = [];
    D.transact('Make diamond interchange', () => {
      // the road over: its arms onto a node of their own, lifted
      const up = D.uid('n', R.NODES);
      D.add(R.NODES, { id: up, x: n.x, y: n.y, level: Math.max(Lv.OVERPASS, Lv.of(n) + Lv.OVERPASS) });
      for (const s of dp.road) D.update(R.SEGS, s.id, s.from === nodeId ? { from: up } : { to: up });
      const sp = Lv.splitProps(R);
      for (let hi = 0; hi < 2; hi++) for (let ri = 0; ri < 2; ri++) {
        const H = hA[hi].at(along), Q = rA[ri].at(out), hd = unit(H), rd = unit(Q);
        // on this side of the highway (rd), traffic runs so that its right is rd: t = (-rd.y, rd.x)
        const t = [-rd[1], rd[0]], downstream = hd[0] * t[0] + hd[1] * t[1] > 0;
        const a = { kind: 'seg', x: downstream ? Q.x : H.x, y: downstream ? Q.y : H.y }, b = { kind: 'seg', x: downstream ? H.x : Q.x, y: downstream ? H.y : Q.y };
        const ctrl = R.rampCtrl ? R.rampCtrl(a, b, 'highway-ramp') : null;
        const res = R.addPath(a, b, ctrl, { roadType: 'highway-ramp', lanes: null, speedLimitMph: null }, { splitProps: sp, passes: Lv.passesFor(R) });
        if (res && res.segIds) ids.push(...res.segIds);
      }
    });
    return ids;
  };

  // ---- inspector pieces (tools.js) -----------------------------------------------------------

  // Height controls for a junction or road node.
  Lv.nodeFields = function (n, graph) {
    const ui = MB.ui, h = U.h, v = Lv.of(n), what = isRail(graph) ? 'track' : 'road';
    const set = (x) => Lv.setNodes([n.id], x, null, graph);
    const out = [
      ui.field('Height (m)', ui.num(v || 0, { min: Lv.MIN, max: Lv.MAX, step: 0.5, title: 'How far above (+) or below (−) the ground the ' + what + ' is here. 0 follows the ground.' }, (x) => x != null && set(x))),
      ui.actions([
        h('button', { class: 'btn', title: 'Lower by ' + Lv.STEP + ' m', onclick: () => set(v - Lv.STEP) }, '− ' + Lv.STEP + ' m'),
        h('button', { class: 'btn', title: 'Raise by ' + Lv.STEP + ' m', onclick: () => set(v + Lv.STEP) }, '+ ' + Lv.STEP + ' m'),
        v ? h('button', { class: 'btn', onclick: () => set(0) }, 'To the ground') : null,
      ]),
    ];
    if (isRail(graph)) return out;
    const pairs = Lv.crossingPairs(n.id);
    if (pairs) {
      const name = (pair) => pair[0].name || pair[1].name || R.type(pair[0]).name.toLowerCase();
      out.push(ui.note('Two roads cross straight through here. Make one go over the other, with no junction:'));
      out.push(ui.actions(pairs.map((pair, i) => h('button', { class: 'btn', title: 'Lift this road ' + Lv.OVERPASS + ' m over the other; the roads beyond become its ramps', onclick: () => Lv.makeOverpass(n.id, i) }, 'Lift the ' + name(pair) + ' over'))));
      if (Lv.diamondPairs(n.id)) out.push(ui.actions([h('button', { class: 'btn', title: 'Lift the road over the highway and add an on-ramp and an off-ramp on each side', onclick: () => { if (!Lv.makeDiamond(n.id)) MB.ui.toast('Not enough room: the highway needs about 250 m each way and the road 80 m.'); } }, 'Diamond interchange')]));
    }
    return out;
  };
  // Raise / sink / structure controls for some road segments, plus a warning for steep ramps.
  // presets: [[label, metres]] for one-click heights (rail's old grades)
  Lv.segFields = function (segs, graph, presets) {
    const ui = MB.ui, h = U.h, out = [], rail = isRail(graph), what = rail ? 'track' : 'road', SEGS = (graph || R).SEGS;
    graph = graph || R;
    segs = segs.filter((s) => !s.roundabout);
    if (!segs.length) return out;
    const ends = new Set();
    for (const s of segs) ends.add(Lv.of(graph.node(s.from))).add(Lv.of(graph.node(s.to)));
    const one = ends.size === 1 ? [...ends][0] : null;
    let amount = one || Lv.OVERPASS;
    out.push(ui.readout('Height', one == null ? 'Ends at different heights' : Lv.text(one)));
    out.push(ui.field('Raise or sink by (m)', ui.num(Math.abs(amount), { min: 0.5, max: Lv.MAX, step: 0.5 }, (x) => x != null && (amount = Math.abs(x)))));
    out.push(ui.actions([
      h('button', { class: 'btn', title: 'Lift both ends of the ' + what + '; the ' + what + ' beyond becomes the ramps', onclick: () => Lv.setSegs(segs, Math.abs(amount), graph) }, 'Raise'),
      h('button', { class: 'btn', title: 'Sink both ends below the ground: an open cut, or a tunnel when deep', onclick: () => Lv.setSegs(segs, -Math.abs(amount), graph) }, 'Sink'),
      one !== 0 ? h('button', { class: 'btn', onclick: () => Lv.setSegs(segs, 0, graph) }, 'To the ground') : null,
    ]));
    if (presets && presets.length) out.push(ui.actions(presets.map(([label, m]) => h('button', { class: 'btn' + (one === m ? ' on' : ''), title: Lv.text(m) + ' at both ends', onclick: () => Lv.setSegs(segs, m, graph) }, label))));
    const st = new Set(segs.map((s) => s.structure || ''));
    out.push(ui.field('Built as', ui.select(st.size === 1 ? [...st][0] : 'mixed', (st.size === 1 ? [] : [['mixed', 'Mixed']]).concat(Lv.STRUCTURES), (v) => v !== 'mixed' &&
      D.transact('Change how the ' + what + ' is built', () => segs.forEach((s) => D.update(SEGS, s.id, { structure: v || undefined }))))));
    // bridge style and railing, where any of them is a bridge somewhere
    const bridged = segs.filter((sg) => Lv.bridgeRuns(sg, graph).length);
    if (bridged.length) {
      const bs = new Set(bridged.map((sg) => sg.bridgeStyle || '')), rl = new Set(bridged.map((sg) => sg.railing || ''));
      const autoName = bridged.length === 1 ? 'Auto (' + styleName(Lv.bridgeOf(bridged[0], null, graph).styleAuto).toLowerCase() + ')' : 'Auto';
      const styles = Lv.BRIDGE_STYLES.map(([v, n]) => [v, v ? n : autoName]);
      out.push(ui.field('Bridge style', ui.select(bs.size === 1 ? [...bs][0] : 'mixed', (bs.size === 1 ? [] : [['mixed', 'Mixed']]).concat(styles), (v) => v !== 'mixed' &&
        D.transact('Change bridge style', () => bridged.forEach((sg) => D.update(SEGS, sg.id, { bridgeStyle: v || undefined }))))));
      out.push(ui.field('Railing', ui.select(rl.size === 1 ? [...rl][0] : 'mixed', (rl.size === 1 ? [] : [['mixed', 'Mixed']]).concat(Lv.RAILINGS), (v) => v !== 'mixed' &&
        D.transact('Change bridge railing', () => bridged.forEach((sg) => D.update(SEGS, sg.id, { railing: v || undefined }))))));
      const one = bs.size === 1 ? [...bs][0] : '';
      if (Lv.HAND_STYLES.has(one)) {
        const span = Math.round(Math.max(...bridged.map((sg) => Lv.bridgeSpan(sg, Lv.bridgeRuns(sg, graph).sort((p, q) => q.s1 - q.s0 - (p.s1 - p.s0))[0], graph))));
        out.push(ui.note({
          covered: 'A covered bridge: board walls and a roof on stone abutments, a stone pier about every 40 m. Best on a short, narrow crossing (' + span + ' m here).',
          bascule: 'A drawbridge: the leaves over the opening in the middle lift for boats, so no pier stands in it. Each side has a big pier with a counterweight, and a control house stands by one of them.',
          suspension: 'A suspension bridge: two towers a fifth of the way in from each end, main cables from anchorages over the towers, hangers down to the deck.' + (span < 150 ? ' At ' + span + ' m the towers will look tall for the span; this style suits long crossings.' : ''),
        }[one]));
      }
    }
    const steep = segs.filter((s) => Lv.steep(s, graph));
    if (steep.length) out.push(ui.note('Too steep: ' + Math.round(Math.max(...steep.map((s) => Lv.grade(s, graph))) * 100) + '% where ' + (rail ? 'track' : 'this road type') + ' should stay under ' + Math.round(Lv.maxGrade(steep[0], graph) * 100) + '%. Lengthen the ramp, or raise the next ' + (rail ? 'node' : 'junction') + ' along part of the way.'));
    if (steep.length) out[out.length - 1].classList.add('warn');
    return out;
  };
})();
