// Building Designer: a building you shape yourself, saved as a reusable design in world.designs.
// The window shows the drawing and the 3D building side by side. A design is its main part plus
// any number of sections; each has its own outline, floors and roof and stands on the ground or
// on top of another part (a tower beside a nave, a smaller upper half on a wider lower half).
// Every wall follows a rule (rows of windows, a door) or carries doors and windows placed by hand.
// A design is placed with the Place building tool; it still takes its colours and materials
// from the biome unless they are fixed here.
//
// The window is laid out as choose, then change: one bar picks a part and one of its walls; the
// drawing (Plan or Wall view) and the 3D view both mark the chosen wall in blue; the settings
// column has three tabs (Building, the part, the wall) and opens the one for whatever was chosen.
//
// Outlines are in metres around the design's own origin, anticlockwise, side i running from
// corner i to corner i+1. A hand-placed opening is {id, kind: 'window' | 'door', x, z, w, h}:
// its middle is x metres along the side and z metres above the foot of its part.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, G = MB.geom, P = MB.poly, B = MB.buildings, T = MB.tools, ui = MB.ui;
  const h = U.h;
  const DESIGNS = 'designs';
  const vocab = MB.defaults.vocab;
  const Dz = (MB.designer = {});
  // sec: '' for the main part or a section's id. mode: 'plan' (outlines) or 'wall' (one side, face on).
  // floor: null for the whole building, or one floor (0 = the ground floor) to work on by itself.
  const state = { id: null, sec: '', side: 0, floor: null, mode: 'plan', tab: 'part', faced: null, tool: 'move', doorType: 'painted', open: null, root: null, modal: null, preview: null, draft: null, drawing: null, cursor: null, drag: null, biome: null, resolved: null, canvas: null, host3d: null, view: { cx: 0, cy: 0, s: 10 } };

  const SHAPES = {
    Rectangle: [[-9, -6], [9, -6], [9, 6], [-9, 6]],
    'L-shape': [[-9, -7], [9, -7], [9, 0], [0, 0], [0, 7], [-9, 7]],
    'T-shape': [[-11, -7], [11, -7], [11, -1], [4, -1], [4, 8], [-4, 8], [-4, -1], [-11, -1]],
    'U-shape': [[-11, -7], [11, -7], [11, 8], [5, 8], [5, 0], [-5, 0], [-5, 8], [-11, 8]],
    // curved: { pts, bulges: [side, metres] } (a circle is four quarter arcs)
    Round: { pts: [[0, -8], [8, 0], [0, 8], [-8, 0]], bulges: [0, 1, 2, 3].map((i) => [i, U.r2(8 - 8 / Math.SQRT2)]) },
    'Bow front': { pts: [[-9, -6], [9, -6], [9, 6], [-9, 6]], bulges: [[0, 2.5]] },
  };
  const FEATURES = [['cupola', 'Cupola'], ['dome', 'Dome on a drum'], ['gold-dome', 'Gold dome on a drum'], ['great-dome', 'Great dome in a ring of columns'], ['portico', 'Columned porch at each door'], ['pediment', 'Grand portico (with a columned porch)'], ['chimney', 'Chimney'], ['ac-units', 'Rooftop units'], ['fire-escape', 'Fire escape'], ['water-tower', 'Water tower'], ['penthouse', 'Penthouse set back on the roof'], ['abat-vent', 'Abat-vent (a pent roof over the ground floor)'], ['parapet-gables', 'Parapet gable ends'], ['quoins', 'Quoins at the front corners'], ['front-overhang', 'Bracketed front overhang'], ['deco-crown', 'Art Deco crown'], ['balconies', 'Balconies on every upper floor']];
  const pretty = ui.pretty;
  const opts = (kind) => vocab[kind].map((v) => [v, pretty(v)]);
  const r1 = (v) => Math.round(v * 10) / 10;

  const cur = () => (state.id ? D.get(DESIGNS, state.id) : null);
  const shown = () => state.draft || cur();
  // the part being worked on: the design itself, or one of its sections
  const partOf = (d, sid) => (d && sid ? (d.sections || []).find((s) => s.id === sid) || d : d);
  const part = () => partOf(shown(), state.sec);
  const partName = (d, p) => (p === d ? 'Main part' : p.name || 'Section');
  const fhOf = (d, p) => p.floorHeight || d.floorHeight || 3.5;

  // ---- floors --------------------------------------------------------------------------------
  // Floors are counted for the whole building, from the ground up: a part's first floor is the
  // number of floors under it (the main part, and anything on the ground, start on floor 0). The
  // Plan view can show one floor at a time, with the floor under it faint beneath; an outline
  // changed there changes that floor and the ones above it, and the part is split in two where
  // the change starts.
  const floorsOf = (p) => (p.structure ? 1 : Math.max(1, p.floors | 0));
  function levelOf(d, p, seen) {
    if (!p || p === d || !p.on) return 0;
    seen = seen || new Set();
    if (seen.has(p.id)) return 0;
    seen.add(p.id);
    const under = p.on === 'main' ? d : (d.sections || []).find((x) => x.id === p.on);
    return under ? levelOf(d, under, seen) + floorsOf(under) : 0;
  }
  const partsOf = (d) => (d ? [d, ...(d.sections || [])] : []);
  const onFloor = (d, p, f) => f >= levelOf(d, p) && f < levelOf(d, p) + floorsOf(p);
  // (buried: a part with rooms under the ground beside the building, a bunker or a tunnel, and nothing over it)
  const partsAt = (d, f) => partsOf(d).filter((p) => !p.buried && onFloor(d, p, f));
  // the highest floor anything reaches
  // the parts that are rooms inside: not a porch or a mast, nor a gable or dormer too low to stand up in
  const roomy = (d, p) => !p.structure && fhOf(d, p) >= 2.4, topRoom = (d) => Math.max(0, ...partsOf(d).filter((p) => roomy(d, p) && !p.buried).map((p) => levelOf(d, p) + floorsOf(p) - 1));
  const topFloor = (d) => Math.max(0, ...partsOf(d).map((p) => levelOf(d, p) + floorsOf(p) - 1));
  function floorRange(d, p) {
    const a = levelOf(d, p) + 1, b = a + floorsOf(p) - 1;
    return a === b ? 'floor ' + a : 'floors ' + a + '–' + b;
  }
  // go to a floor (null: the whole building), one above the top to add to it; the part being
  // worked on becomes one that is there
  function setFloor(f) {
    const d = cur();
    if (!d) return;
    f = f == null ? null : U.clamp(f, state.mode === 'inside' ? -1 : 0, topFloor(d) + 1); // (-1: the basement, for the rooms in it)
    state.floor = f;
    state.open = null;
    state.drawing = state.cursor = null;
    if (f != null && f >= 0) {
      const here = partsAt(d, f);
      if (here.length && !here.includes(partOf(d, state.sec))) {
        const p = here[0];
        state.sec = p === d ? '' : p.id;
        state.side = p === d ? d.frontSide || 0 : 0;
      }
      // an empty floor above the top: drawing its outline adds it
      if (!here.length) {
        state.mode = 'plan'; // (nothing to go inside yet)
        state.drawing = [];
      }
    }
    render();
  }
  function civicType() {
    const types = D.list(B.TYPES);
    return (types.find((t) => (t.fills || []).some((f) => f.use === 'civic')) || types[0]).id;
  }
  function fresh() {
    return {
      id: D.uid('d', DESIGNS), name: 'New design', footprint: U.clone(SHAPES.Rectangle), frontSide: 0, floors: 2, floorHeight: 4, roof: 'hip', buildingType: civicType(),
      wallMaterial: null, wallColor: null, roofColor: null, trimColor: null, windowStyle: null, features: [], facadeRules: [{ side: 0, door: 0.5 }], sections: [],
    };
  }
  Dz.usage = (id) => D.list(B.BUILD).filter((b) => b.designId === id).length;

  // ---- edits ---------------------------------------------------------------------------------

  function upd(patch, label) {
    D.transact(label || 'Edit design', () => D.update(DESIGNS, state.id, patch));
    render();
  }
  // change the part being worked on
  function updPart(patch, label) {
    const d = cur();
    if (!state.sec || partOf(d, state.sec) === d) return upd(patch, label);
    upd({ sections: d.sections.map((s) => (s.id === state.sec ? Object.assign({}, s, patch) : s)) }, label);
  }
  // Change the part being worked on, from the floor shown up. When that floor is above the part's
  // first one, the part is split there first: it keeps its floors below with a flat roof, and a new
  // section standing on it takes the rest with the change (and whatever stood on the part).
  function splitsAt(d, p) {
    const f = state.floor;
    return f != null && !p.structure && f > levelOf(d, p) && f < levelOf(d, p) + floorsOf(p);
  }
  function commitPart(patch, label) {
    const d = cur(), p = partOf(d, state.sec);
    if (!splitsAt(d, p)) return updPart(patch, label);
    const k = state.floor - levelOf(d, p), fh = fhOf(d, p), cut = k * fh, eps = 0.05;
    const r2 = (v) => Math.round(v * 100) / 100;
    // the walls' doors and windows: those below the cut stay, those above it go up with the new part
    const below = (rules) => (rules || []).map((r) => (r.openings ? Object.assign({}, r, { openings: r.openings.filter((o) => o.z + o.h / 2 <= cut + eps) }) : r));
    const above = (rules) => (rules || []).map((r) => {
      const o = Object.assign({}, r);
      delete o.door; // (an even-rows door is on a part's first floor: the upper part gets none)
      delete o.doorType;
      if (o.openings) o.openings = o.openings.filter((x) => x.z - x.h / 2 >= cut - eps).map((x) => Object.assign({}, x, { z: r2(x.z - cut) }));
      return o;
    }).filter((r) => Object.keys(r).length > 1);
    const sid = D.uid('ds', DESIGNS), pid = p === d ? 'main' : p.id;
    const look = p === d ? {} : Object.assign({}, p);
    for (const key of ['id', 'name', 'on', 'footprint', 'floors', 'facadeRules', 'frontSide']) delete look[key];
    const q = Object.assign(look, {
      id: sid, name: (p === d ? 'Upper floors' : partName(d, p) + ' upper'), footprint: patch.footprint || U.clone(p.footprint), on: pid,
      floors: floorsOf(p) - k, floorHeight: fh, roof: p.roof || 'flat', spire: p.spire || 0, facadeRules: above(patch.facadeRules || p.facadeRules),
    });
    const lower = { floors: k, roof: B.flatRoof(p.roof || 'flat') ? p.roof || 'flat' : 'flat', spire: 0, facadeRules: below(p.facadeRules) };
    // whatever stood on the part now stands on its upper floors
    const restOn = (s) => (s.on === pid ? Object.assign({}, s, { on: sid }) : s);
    let full;
    if (p === d) full = Object.assign(lower, { sections: (d.sections || []).map(restOn).concat([q]) });
    else full = { sections: d.sections.map((s) => (s === p ? Object.assign({}, s, lower) : restOn(s))).concat([q]) };
    state.sec = sid;
    state.side = U.clamp(state.side, 0, q.footprint.length - 1);
    state.open = null;
    upd(full, label);
  }
  function add(source) {
    const d = source ? Object.assign(U.clone(source), { id: D.uid('d', DESIGNS), name: source.name + ' copy' }, source.inside && MB.inside.styleOf(source) ? { insideStyle: MB.inside.styleOf(source) } : {}) : fresh();
    D.transact('Add design', () => D.add(DESIGNS, d));
    pick(d);
  }
  // the design's floor f, for the Inside view (js/designer-inside.js): its outlines, and its doors and windows
  // (the basement, -1: under the whole of the ground floor and whatever is buried beside it, no doors or windows of its own)
  const outlines = (d, f) => (f < 0 ? [...partsAt(d, 0), ...partsOf(d).filter((p) => p.buried)] : partsAt(d, f)).filter((p) => p.footprint.length >= 3 && roomy(d, p)).map(outlinePts);
  const ways = (d, f) => (f < 0 ? Object.assign([], { above: () => null }) : waysAt(d, f));
  const waysAt = (d, f) => Object.assign(partsAt(d, f).filter((p) => roomy(d, p)).flatMap((p) => p.footprint.flatMap((_, i) => {
    const fh = fhOf(d, p), z0 = (f - levelOf(d, p)) * fh;
    return sideOpenings(d, p, i).filter((o) => o.z > z0 && o.z < z0 + fh).map((o) => { const s = alongSide(p, i, o.x); const porch = o.kind === 'door' && f === 0 && partsOf(d).some((q) => q.structure === 'porch' && MB.poly.inShape({ polygon: q.footprint, holes: [] }, s.at[0] + s.n[0] * 0.4, s.at[1] + s.n[1] * 0.4)); return { x: s.at[0], y: s.at[1], n: s.n, w: o.w, ...(porch ? { porch } : {}), kind: o.kind, ...(o.door === 'metal' ? { steel: true } : {}), ...(o.kind === 'door' && o.h > 2.6 ? { color: o.color || B.doorType(o.door).color } : {}), sill: Math.max(0, o.z - o.h / 2 - z0), head: o.z + o.h / 2 - z0 }; });
  })), { above: () => (f < topFloor(d) ? { fh: d.ownHeights ? levels(d)[f].fh : fhOf(d, d), ways: ways(d, f + 1) } : null) }); // (above: the floor over it, for a room of several floors)
  // A design whose floors are not all one height (ownHeights: a palace's tall floors, a tower's low ones over them, a
  // cellar's own in cellarHeight): where each floor stands and how high it is, by floor; null for the rest, every floor
  // of theirs d.floorHeight. The parts on one floor all stand at one height.
  const levels = (d) => {
    if (!d || !d.ownHeights) return null; const out = {}, low = d.cellarHeight || fhOf(d, d); out[-1] = { z: -low, fh: low };
    for (let k = 0; k <= topRoom(d); k++) { const p = partsAt(d, k).filter((q) => roomy(d, q))[0]; if (p) out[k] = { z: Math.round((B.sectionBase(d, p) + (k - levelOf(d, p)) * fhOf(d, p)) * 1000) / 1000, fh: fhOf(d, p) }; }
    return out;
  };
  function pick(d) {
    state.id = d.id;
    state.sec = '';
    state.side = d.frontSide || 0;
    state.floor = null;
    state.mode = 'plan';
    state.tab = 'part';
    state.open = state.drawing = null;
    render();
  }
  // choose a part (sec: '' for the main part) and one of its walls, and open the settings tab for it
  function choose(sec, side, tab) {
    state.sec = sec;
    state.side = side;
    state.open = null;
    if (tab) state.tab = tab;
    render();
  }
  function remove(d) {
    const n = Dz.usage(d.id);
    if (n) return ui.toast(`"${d.name}" stands on the map ${n} time${n > 1 ? 's' : ''}. Delete those buildings or give them another design first.`, 'warn');
    D.transact('Delete design', () => D.remove(DESIGNS, d.id));
    if (T.opts.buildDesign === d.id) {
      T.opts.buildDesign = null;
      T.saveOpts();
    }
    state.id = null;
    render();
  }
  function setRule(side, patch, label) {
    const p = partOf(cur(), state.sec);
    const r = Object.assign(B.sideRule(p, side), patch);
    const rest = (p.facadeRules || []).filter((x) => x.side !== side);
    const entry = { side };
    if (!r.windows) entry.windows = false;
    if (r.windowStyle) entry.windowStyle = r.windowStyle;
    if (r.spacing) entry.spacing = r.spacing;
    if (r.door != null) entry.door = r.door;
    if (r.door != null && r.doorType) entry.doorType = r.doorType;
    if (r.openings) entry.openings = r.openings;
    if (r.bulge) entry.bulge = U.clamp(Math.round(r.bulge * 100) / 100, -sideChord(p, side) / 2, sideChord(p, side) / 2);
    if (Object.keys(entry).length > 1) rest.push(entry);
    rest.sort((a, b) => a.side - b.side);
    updPart({ facadeRules: rest }, label);
  }

  // bend a side of the part being worked on (0 straightens it), from the floor shown up
  function curveSide(side, v) {
    const p = U.clone(partOf(cur(), state.sec));
    setBulgeIn(p, side, U.clamp(v, -sideChord(p, side) / 2, sideChord(p, side) / 2));
    if (!valid(outlinePts(p))) return ui.toast('Bent that far the wall would cross the outline.', 'warn');
    commitPart({ facadeRules: p.facadeRules }, v ? 'Curve wall' : 'Straighten wall');
  }

  // ---- sections ------------------------------------------------------------------------------

  function addSection() {
    const d = cur(), under = partOf(d, state.sec), onId = under === d ? 'main' : under.id;
    // a smaller copy of the outline it stands on, set in a couple of metres all round
    let fp = null;
    const inner = P.offset([{ polygon: under.footprint }], -Math.min(2.5, Math.sqrt(Math.abs(P.area(under.footprint))) * 0.16));
    if (inner.length && inner[0].polygon.length >= 3) fp = P.round(inner[0].polygon);
    if (!fp || !valid(fp)) fp = U.clone(under.footprint);
    if (P.area(fp) < 0) fp.reverse();
    const sec = { id: D.uid('ds', DESIGNS), name: 'Section ' + ((d.sections || []).length + 2), footprint: fp, on: onId, floors: under.floors, floorHeight: fhOf(d, under), roof: under.roof || 'flat', facadeRules: [] };
    const sections = (d.sections || []).map((s) => (s === under ? Object.assign({}, s, { roof: 'flat', spire: 0 }) : s)).concat([sec]);
    const patch = { sections };
    // what it stands on gets a flat roof, so nothing pokes up through the new floors
    if (under === d) Object.assign(patch, { roof: B.flatRoof(d.roof) ? d.roof : 'flat', spire: 0 });
    state.sec = sec.id;
    state.side = 0;
    state.mode = 'plan';
    state.tab = 'part';
    state.open = null;
    upd(patch, 'Add section');
  }
  function removeSection() {
    const d = cur(), sec = partOf(d, state.sec);
    if (sec === d) return;
    // whatever stood on it now stands where it stood
    const sections = d.sections.filter((s) => s !== sec).map((s) => (s.on === sec.id ? Object.assign({}, s, { on: sec.on || '' }) : s));
    state.sec = '';
    state.side = d.frontSide;
    state.open = null;
    upd({ sections }, 'Remove section');
  }
  // what a section may stand on: the ground, the main part, or any section that is not above it
  function standOptions(d, sec) {
    const above = new Set([sec.id]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const s of d.sections || []) if (!above.has(s.id) && above.has(s.on)) (above.add(s.id), (grew = true));
    }
    return [['', 'The ground'], ['main', 'On top of the main part'], ...(d.sections || []).filter((s) => !above.has(s.id)).map((s) => [s.id, 'On top of ' + (s.name || 'section')])];
  }

  // ---- outline geometry ----------------------------------------------------------------------

  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function selfCrosses(pts) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const a = pts[i], b = pts[(i + 1) % n], c = pts[j], d = pts[(j + 1) % n];
        if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true;
      }
    }
    return false;
  }
  const valid = (pts) => pts.length >= 3 && !selfCrosses(pts) && Math.abs(P.area(pts)) >= 4;
  // The side that looks most like a front: the lowest one on the drawing.
  function lowestSide(pts) {
    let best = 0, by = Infinity;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], my = (p[1] + q[1]) / 2 - Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.01;
      if (my < by) {
        by = my;
        best = i;
      }
    });
    return best;
  }
  // drawn: clicked out on the drawing, so it stays where it was drawn when it is one floor's
  function replaceOutline(pts, label, drawn, bulges) {
    pts = P.round(pts);
    if (P.area(pts) < 0) pts.reverse();
    if (!valid(pts)) return ui.toast('That outline crosses itself or is too small.', 'warn');
    const d = cur(), p = partOf(d, state.sec), split = splitsAt(d, p);
    const front = lowestSide(pts);
    state.side = front;
    state.open = null;
    // the curved sides of a shape, and the main part's door on its front
    const rules = (withDoor) => {
      const out = (bulges || []).map(([side, bulge]) => ({ side, bulge }));
      if (withDoor) {
        const f = out.find((r) => r.side === front);
        if (f) f.door = 0.5;
        else out.push({ side: front, door: 0.5 });
      }
      return out.sort((a, b) => a.side - b.side);
    };
    if (p === d && !split) return upd({ footprint: pts, frontSide: front, facadeRules: rules(true) }, label || 'Change outline');
    // a section keeps its place: the new shape is centred where the old one was
    const c0 = P.centroid(p.footprint), c1 = P.centroid(pts);
    const fp = drawn && state.floor != null ? pts : pts.map((q) => [U.r2(q[0] - c1[0] + c0[0]), U.r2(q[1] - c1[1] + c0[1])]);
    commitPart({ footprint: fp, facadeRules: rules(false) }, label || 'Change outline');
  }
  // an outline drawn on an empty floor above the top: a new one-floor section on the part under it
  function addFloorPart(pts) {
    pts = P.round(pts);
    if (P.area(pts) < 0) pts.reverse();
    if (!valid(pts)) return ui.toast('That outline crosses itself or is too small.', 'warn');
    const d = cur(), f = state.floor, unders = partsAt(d, f - 1).filter((p) => !p.structure);
    if (!unders.length) return ui.toast('There is nothing on the floor below for this floor to stand on.', 'warn');
    const c = P.centroid(pts), under = unders.find((p) => P.inShape({ polygon: p.footprint, holes: [] }, c[0], c[1])) || unders[0];
    const sec = { id: D.uid('ds', DESIGNS), name: 'Added floor', footprint: pts, on: under === d ? 'main' : under.id, floors: 1, floorHeight: fhOf(d, under), roof: under.roof || 'flat', facadeRules: [] };
    // what it stands on gets a flat roof, so nothing pokes up through the new floor
    const flat = (q) => (B.flatRoof(q.roof || 'flat') ? {} : { roof: 'flat', spire: 0 });
    const patch = { sections: (d.sections || []).map((s) => (s === under ? Object.assign({}, s, flat(s)) : s)).concat([sec]) };
    if (under === d) Object.assign(patch, flat(d));
    state.sec = sec.id;
    state.side = lowestSide(pts);
    state.open = null;
    upd(patch, 'Add a floor');
  }
  // t: how far along the side (0 to 1) the new corner goes; on a curve it goes on the arc
  function insertCorner(edge, pt, t) {
    const d = cur(), p = partOf(d, state.sec), pts = U.clone(p.footprint), arc = B.sideArc(p, edge);
    let halves = null;
    if (arc) {
      t = U.clamp(t == null ? 0.5 : t, 0.05, 0.95);
      pt = B.arcAt(arc, t).map((v) => U.r2(v));
      const sg = Math.sign(arc.s), sag = (f) => U.r2(sg * arc.R * (1 - Math.cos((arc.th * f) / 2)));
      halves = [sag(t), sag(1 - t)];
    }
    pts.splice(edge + 1, 0, pt);
    // a wall with hand-placed openings goes back to its rule when it is split in two
    // (copies: the rule of the side split is changed below, and the live design must stay as it was for Undo)
    const rules = (p.facadeRules || []).map((r) => Object.assign({}, r, r.side > edge ? { side: r.side + 1 } : null));
    const src = rules.find((r) => r.side === edge);
    if (src) {
      delete src.openings;
      const copy = Object.assign({}, src, { side: edge + 1 });
      delete copy.door;
      if (halves) {
        src.bulge = halves[0];
        copy.bulge = halves[1];
      }
      if (Object.keys(copy).length > 1) rules.push(copy);
    }
    rules.sort((a, b) => a.side - b.side);
    const patch = { footprint: pts, facadeRules: rules.filter((r) => Object.keys(r).length > 1) };
    if (p === d) patch.frontSide = d.frontSide > edge ? d.frontSide + 1 : d.frontSide;
    state.open = null;
    commitPart(patch, 'Add corner');
  }
  function removeCorner(vi) {
    const d = cur(), p = partOf(d, state.sec);
    if (p.footprint.length <= 3) return ui.toast('An outline needs at least three corners.');
    const pts = p.footprint.filter((q, i) => i !== vi);
    if (!valid(pts)) return ui.toast('Removing that corner would make the outline cross itself.', 'warn');
    const prev = (vi + p.footprint.length - 1) % p.footprint.length;
    const rules = (p.facadeRules || []).filter((r) => r.side !== vi).map((r) => {
      const o = Object.assign({}, r, r.side > vi ? { side: r.side - 1 } : null);
      if (r.side === prev) delete o.bulge; // (the side that takes in the next one is straight again)
      return o;
    }).filter((r) => Object.keys(r).length > 1);
    if (!valid(B.flatOutline({ footprint: pts, facadeRules: rules }).pts)) return ui.toast('Removing that corner would make the outline cross itself.', 'warn');
    const patch = { footprint: pts, facadeRules: rules };
    if (p === d) {
      let front = d.frontSide;
      if (front === vi) front = vi === 0 ? pts.length - 1 : vi - 1;
      else if (front > vi) front--;
      patch.frontSide = front;
    }
    state.side = Math.min(state.side, pts.length - 1);
    state.open = null;
    commitPart(patch, 'Remove corner');
  }

  // ---- walls: the automatic rows, and openings placed by hand ---------------------------------

  const WIN = () => MB.view3d.WINDOWS || {};
  function sideStyle(d, p, i) {
    const r = B.sideRule(p, i);
    return r.windowStyle || d.windowStyle || (state.resolved && state.resolved.windowStyle) || 'double-hung-1over1';
  }
  function sideSpacing(d, p, i) {
    const r = B.sideRule(p, i);
    return r.spacing || (WIN()[sideStyle(d, p, i)] || [1, 1.5, 3])[2];
  }
  const sideLen = (p, i) => B.sideLength(p, i); // (along the curve, on a curved side)
  const sideChord = (p, i) => {
    const a = p.footprint[i], b = p.footprint[(i + 1) % p.footprint.length];
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  // the points a side runs through, corner to corner (many along a curve)
  function sidePts(p, i) {
    const arc = B.sideArc(p, i), a = p.footprint[i], b = p.footprint[(i + 1) % p.footprint.length];
    if (!arc) return [a, b];
    const m = Math.max(12, B.arcFacets(arc) * 2), out = [];
    for (let j = 0; j <= m; j++) out.push(j === 0 ? a : j === m ? b : B.arcAt(arc, j / m));
    return out;
  }
  const outlinePts = (p) => p.footprint.flatMap((_, i) => sidePts(p, i).slice(0, -1));
  // the point x metres along a side, and its outward direction there
  function alongSide(p, i, x) {
    const arc = B.sideArc(p, i), a = p.footprint[i], b = p.footprint[(i + 1) % p.footprint.length], len = sideLen(p, i) || 1;
    if (!arc) {
      const l = sideChord(p, i) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
      return { at: [a[0] + tx * x, a[1] + ty * x], n: [ty, -tx] };
    }
    const q = B.arcAt(arc, U.clamp(x / len, 0, 1)), sg = Math.sign(arc.s);
    return { at: q, n: [((q[0] - arc.C[0]) / arc.R) * sg, ((q[1] - arc.C[1]) / arc.R) * sg] };
  }
  // What the rule puts on a side, written out as openings: the same sums the 3D view does.
  function autoOpenings(d, p, i) {
    const rule = B.sideRule(p, i), len = sideLen(p, i), fh = fhOf(d, p), out = [];
    const arc = B.sideArc(p, i);
    if (arc) {
      // a curve: as the 3D view builds it, a window on every few facets and the door on one (B.arcRows)
      const m = B.arcFacets(arc), rows = B.arcRows(rule, m, len, B.arcSpacing(d, rule)), fl = rows.fl;
      const style = sideStyle(d, p, i), spec = WIN()[style] || [1, 1.5, 3];
      if (rows.door >= 0) {
        const dt = rule.doorType ? B.doorType(rule.doorType) : null, dh = dt ? Math.min(dt.h, fh - 0.2) : 2.3;
        out.push({ kind: 'door', door: rule.doorType || 'painted', x: r1(fl * (rows.door + 0.5)), z: dh / 2, w: dt ? Math.min(dt.w, fl - 0.4) : Math.min(1.1, fl - 0.4), h: dh });
      }
      const wh = r1(Math.min(spec[1], fh - 0.5)), ww = r1(Math.min(spec[0], fl - 0.35));
      if (ww >= 0.4) {
        for (let f = 0; f < p.floors; f++) {
          const zc = f * fh + (style === 'storefront' ? wh / 2 + 0.35 : fh * 0.55);
          for (const j of rows.win) if (!(f === 0 && j === rows.door)) out.push({ kind: 'window', x: r1(fl * (j + 0.5)), z: r1(zc), w: ww, h: wh });
        }
      }
      return out;
    }
    if (len < ((MB.view3d && MB.view3d.WALL_MIN_DESIGNED) || 1)) return out; // (the 3D view's shortest designed wall)
    const style = sideStyle(d, p, i), spec = WIN()[style] || [1, 1.5, 3];
    const bays = Math.max(1, Math.floor(len / (rule.spacing || spec[2]))), gap = len / bays;
    let doorBay = -1, doorW = 0, doorAt = 0;
    if (rule.door != null) {
      doorBay = U.clamp(Math.floor(rule.door * bays), 0, bays - 1);
      const dt = rule.doorType ? B.doorType(rule.doorType) : null, dh = dt ? Math.min(dt.h, fh - 0.2) : 2.3;
      doorW = dt ? Math.min(dt.w, len - 0.4) : len > 14 ? 1.7 : 1.1;
      doorAt = gap * (doorBay + 0.5);
      out.push({ kind: 'door', door: rule.doorType || 'painted', x: r1(doorAt), z: dh / 2, w: doorW, h: dh });
    }
    if (rule.windows) {
      const wh = r1(Math.min(spec[1], fh - 0.5)), ww = r1(Math.min(spec[0], gap - 0.35));
      if (ww >= 0.4) {
        for (let f = 0; f < p.floors; f++) {
          const zc = f * fh + (style === 'storefront' ? wh / 2 + 0.35 : fh * 0.55);
          for (let k = 0; k < bays; k++) if (!(f === 0 && doorBay >= 0 && (k === doorBay || Math.abs(gap * (k + 0.5) - doorAt) < (doorW + ww) / 2 + 0.25))) out.push({ kind: 'window', x: r1(gap * (k + 0.5)), z: r1(zc), w: ww, h: wh });
        }
      }
    }
    return out;
  }
  const withIds = (list) => list.map((o) => Object.assign({ id: D.uid('o', DESIGNS) }, o)); // (D.uid counts on, so ids made together differ)
  function sideOpenings(d, p, i) {
    const rule = B.sideRule(p, i);
    return rule.openings || autoOpenings(d, p, i);
  }
  const byHand = () => !!B.sideRule(partOf(cur(), state.sec), state.side).openings;
  function setOpenings(list, label) {
    setRule(state.side, { openings: list, door: null }, label);
  }
  function editByHand() {
    const d = cur(), p = partOf(d, state.sec);
    setOpenings(withIds(autoOpenings(d, p, state.side)), 'Edit wall by hand');
  }
  function backToRule() {
    const p = partOf(cur(), state.sec), had = (B.sideRule(p, state.side).openings || []).find((o) => o.kind === 'door');
    state.open = null;
    setRule(state.side, { openings: null, door: had ? U.clamp(had.x / Math.max(1, sideLen(p, state.side)), 0.05, 0.95) : null }, 'Wall back to automatic');
  }
  // keep an opening on its wall
  function fitOpening(o, len, height) {
    o.w = U.clamp(r1(o.w), 0.4, Math.max(0.4, len - 0.4));
    o.h = U.clamp(r1(o.h), 0.4, Math.max(0.4, height - 0.2));
    o.x = U.clamp(r1(o.x), o.w / 2 + 0.2, Math.max(o.w / 2 + 0.2, len - o.w / 2 - 0.2));
    o.z = U.clamp(Math.round(o.z * 20) / 20, o.h / 2, Math.max(o.h / 2, height - o.h / 2 - 0.1));
    return o;
  }
  function changeOpening(id, patch, label) {
    const d = cur(), p = partOf(d, state.sec), len = sideLen(p, state.side), H = p.floors * fhOf(d, p);
    const list = (B.sideRule(p, state.side).openings || []).map((o) => (o.id === id ? fitOpening(Object.assign({}, o, patch), len, H) : o));
    setOpenings(list, label || 'Change opening');
  }
  function removeOpening(id) {
    const p = partOf(cur(), state.sec);
    state.open = null;
    setOpenings((B.sideRule(p, state.side).openings || []).filter((o) => o.id !== id), 'Remove opening');
  }
  // the same window on every floor, above and below this one
  function repeatUp(id) {
    const d = cur(), p = partOf(d, state.sec), fh = fhOf(d, p), list = (B.sideRule(p, state.side).openings || []).slice();
    const o = list.find((x) => x.id === id);
    if (!o) return;
    const mine = Math.floor(o.z / fh), rel = o.z - mine * fh;
    for (let f = 0; f < p.floors; f++) {
      if (f === mine) continue;
      const z = f * fh + rel;
      if (list.some((x) => Math.abs(x.x - o.x) < (x.w + o.w) / 2 && Math.abs(x.z - z) < (x.h + o.h) / 2)) continue;
      list.push(Object.assign({}, o, withIds([{}])[0], { z: r1(z), kind: 'window' }));
    }
    setOpenings(list, 'Repeat on every floor');
  }

  // ---- the drawing ---------------------------------------------------------------------------

  let CW = 600, CH = 520;
  function fit() {
    const d = shown();
    const pts = [...(state.drawing || [])];
    if (d) for (const p of [d, ...(d.sections || [])]) pts.push(...outlinePts(p));
    let x0 = -10, x1 = 10, y0 = -10, y1 = 10;
    for (const p of pts) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
    const m = state.mode === 'inside' ? 1.24 : 1.5, s = Math.min(CW / ((x1 - x0) * m), CH / ((y1 - y0) * m));
    state.view = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: state.drawing ? Math.min(s, 9) : s };
    if (state.mode === 'inside') Dz.inside.zoomed(state.view); // (closer in: the wheel)
  }
  const toC = (p) => [CW / 2 + (p[0] - state.view.cx) * state.view.s, CH / 2 - (p[1] - state.view.cy) * state.view.s];
  const toW = (x, y) => [state.view.cx + (x - CW / 2) / state.view.s, state.view.cy - (y - CH / 2) / state.view.s];
  const snap = (p, fine) => (fine ? [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10] : [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]);
  // the wall view: the selected side seen from outside, its first corner on the left
  // how far the part's foot stands up on the foundation, as the 3D view builds it (a part on top
  // of another, or standing apart on its own ground, has none)
  function liftOf(d, p) {
    if (p !== d && p.on) return 0;
    if (!previewPv || !MB.view3d.foundLift) return d.foundation || 0;
    const r = previewPv.building.resolved, sec = p !== d && (r.sections || []).find((x) => x.id === p.id);
    return sec && sec.detached ? 0 : MB.view3d.foundLift(previewPv.building);
  }
  function wallView() {
    const d = shown(), p = part();
    const len = Math.max(1, sideLen(p, state.side)), fh = fhOf(d, p), H = p.floors * fh, lift = liftOf(d, p);
    const s = Math.min((CW - 90) / len, (CH - 150) / (H + lift));
    // stood in the middle of the drawing, not down at its foot, with room above for the key
    // (gy is the wall's foot; the ground is lift below it)
    const gy = Math.min(CH - 55, Math.max(110 + (H + lift) * s, (CH + (H + lift) * s) / 2 + 10)) - lift * s;
    return { len, fh, H, s, lift, x0: (CW - len * s) / 2, gy };
  }
  const wallC = (v, x, z) => [v.x0 + x * v.s, v.gy - z * v.s];
  const wallW = (v, cx, cy) => [(cx - v.x0) / v.s, (v.gy - cy) / v.s];

  function sizeCanvas() {
    const cv = state.canvas;
    if (!cv) return null;
    const w = Math.max(240, cv.clientWidth || 600), hh = Math.max(200, cv.clientHeight || 520);
    const dpr = window.devicePixelRatio || 1;
    const changed = w !== CW || hh !== CH;
    CW = w;
    CH = hh;
    if (cv.width !== Math.round(CW * dpr) || cv.height !== Math.round(CH * dpr)) {
      cv.width = Math.round(CW * dpr);
      cv.height = Math.round(CH * dpr);
    }
    if (changed && !state.drag) fit();
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }
  function drawCanvas() {
    const ctx = sizeCanvas();
    if (!ctx) return;
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, CW, CH);
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (state.mode === 'inside' && shown()) Dz.inside.draw(ctx);
    else if (state.mode === 'wall' && shown() && !state.drawing) drawWall(ctx);
    else drawPlan(ctx);
  }
  function drawPlan(ctx) {
    const v = state.view;
    // grid: every metre when there is room, every five always
    const [wx0, wy1] = toW(0, 0), [wx1, wy0] = toW(CW, CH);
    for (const step of v.s >= 7 ? [1, 5] : [5]) {
      ctx.strokeStyle = step === 1 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.ceil(wx0 / step) * step; x <= wx1; x += step) {
        const cx = Math.round(toC([x, 0])[0]) + 0.5;
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, CH);
      }
      for (let y = Math.ceil(wy0 / step) * step; y <= wy1; y += step) {
        const cy = Math.round(toC([0, y])[1]) + 0.5;
        ctx.moveTo(0, cy);
        ctx.lineTo(CW, cy);
      }
      ctx.stroke();
    }
    const d = shown(), F = state.floor;
    const trace = (pts) => {
      const c = pts.map(toC);
      ctx.beginPath();
      c.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath();
    };
    if (d && F != null && F > 0) {
      // one floor at a time: the floor under it, in light see-through blue, to draw against
      for (const p of partsAt(d, F - 1)) {
        if (p.footprint.length < 3) continue;
        trace(outlinePts(p));
        ctx.fillStyle = 'rgba(110,160,230,0.13)';
        ctx.fill();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(140,180,240,0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (d) {
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(F == null ? 'All floors' : 'Floor ' + (F + 1) + (partsAt(d, F).length ? '' : ' (new)') + (F > 0 ? ' · floor ' + F + ' faint underneath' : ''), 12, 16);
      ctx.textAlign = 'center';
    }
    const mineHere = d && (F == null || onFloor(d, part(), F));
    if (d && !state.drawing && mineHere) {
      const mine = part();
      // the other parts, faint, so this one can be lined up against them
      for (const p of [d, ...(d.sections || [])]) {
        if (p === mine || p.footprint.length < 3 || (F != null && !onFloor(d, p, F))) continue;
        const c = outlinePts(p).map(toC);
        ctx.beginPath();
        c.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.closePath();
        ctx.fillStyle = 'rgba(201,194,176,0.08)';
        ctx.fill();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(216,210,194,0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
        const ct = toC(P.centroid(p.footprint));
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.fillText(partName(d, p), ct[0], ct[1]);
      }
      const pts = mine.footprint, n = pts.length, c = pts.map(toC), flat = outlinePts(mine);
      ctx.beginPath();
      flat.map(toC).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = selfCrosses(flat) ? 'rgba(228,87,46,0.3)' : 'rgba(201,194,176,0.22)';
      ctx.fill();
      for (let i = 0; i < n; i++) {
        const len = sideLen(mine, i) || 1;
        const sel = i === state.side, front = mine === d && i === d.frontSide;
        ctx.strokeStyle = sel ? '#4da3ff' : front ? '#f2c14e' : '#d8d2c2';
        ctx.lineWidth = sel ? 4 : front ? 3 : 2;
        ctx.beginPath();
        sidePts(mine, i).map(toC).forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.stroke();
        // a point along the wall on the canvas, and outward from it (the canvas's y is flipped)
        const onC = (x) => {
          const s0 = alongSide(mine, i, x), q = toC(s0.at);
          return [q[0], q[1], s0.n[0], -s0.n[1]];
        };
        // the windows and doors of the floor shown (the part's first floor for the whole building), as ticks along the wall
        const fh = fhOf(d, mine), f0 = (F == null ? 0 : F - levelOf(d, mine)) * fh;
        for (const o of sideOpenings(d, mine, i)) {
          const mid = o.z - o.h / 2 + Math.min(0.3, o.h / 2);
          if (mid < f0 || mid > f0 + fh) continue;
          const [px, py, nx, ny] = onC(o.x);
          if (o.kind === 'door') {
            ctx.fillStyle = '#e4572e';
            ctx.fillRect(px - 4 + nx * 3, py - 4 + ny * 3, 8, 8);
          } else {
            ctx.fillStyle = '#7fb2d6';
            ctx.fillRect(px - 2 - nx * 3, py - 2 - ny * 3, 4, 4);
          }
        }
        const [cx, cy, nx, ny] = onC(len / 2);
        ctx.fillStyle = sel ? '#9cc9ff' : front ? '#f2c14e' : 'rgba(255,255,255,0.6)';
        ctx.fillText((front ? 'FRONT · ' : '') + r1(len) + ' m', cx + nx * 16, cy + ny * 16);
        if (sel && !state.drawing) {
          // the bend handle: drag it out or in to curve the wall
          const bend = !!B.sideArc(mine, i), hx = cx, hy = cy;
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = bend ? '#4da3ff' : '#14171c';
          ctx.strokeStyle = '#9cc9ff';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-4.5, -4.5, 9, 9);
          ctx.strokeRect(-4.5, -4.5, 9, 9);
          ctx.restore();
        }
      }
      c.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = '#14171c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }
    if (state.drawing) {
      const pts = state.cursor ? [...state.drawing, state.cursor] : state.drawing;
      const c = pts.map(toC);
      ctx.beginPath();
      c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      if (c.length > 2) ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      state.drawing.map(toC).forEach((p, i) => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], i ? 4 : 6, 0, Math.PI * 2);
        ctx.fillStyle = i ? '#fff' : '#4da3ff';
        ctx.fill();
      });
      if (!state.drawing.length) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('Click to place the first corner', CW / 2, CH / 2);
      }
    }
  }
  function drawWall(ctx) {
    const d = shown(), p = part(), v = wallView(), hand = !!B.sideRule(p, state.side).openings;
    const [x0, yTop] = wallC(v, 0, v.H), [x1, yFoot] = wallC(v, v.len, 0), yBot = yFoot + v.lift * v.s;
    // the ground, and the foundation wall standing up out of it
    ctx.fillStyle = 'rgba(111,143,90,0.25)';
    ctx.fillRect(0, yBot, CW, CH - yBot);
    if (v.lift > 0) {
      ctx.fillStyle = 'rgba(150,146,138,0.55)';
      ctx.fillRect(x0 - 2, yFoot, x1 - x0 + 4, yBot - yFoot);
      if (yBot - yFoot >= 11) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillText('Foundation · ' + r1(v.lift) + ' m', (x0 + x1) / 2, (yFoot + yBot) / 2);
      }
    }
    // the wall, one storey at a time
    ctx.fillStyle = 'rgba(201,194,176,0.22)';
    ctx.fillRect(x0, yTop, x1 - x0, yFoot - yTop);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.textAlign = 'right';
    const lv = levelOf(d, p);
    if (state.floor != null && onFloor(d, p, state.floor)) {
      // the floor being worked on
      const [, ya] = wallC(v, 0, (state.floor - lv + 1) * v.fh), [, yb] = wallC(v, 0, (state.floor - lv) * v.fh);
      ctx.fillStyle = 'rgba(77,163,255,0.12)';
      ctx.fillRect(x0, ya, x1 - x0, yb - ya);
    }
    for (let f = 0; f < p.floors; f++) {
      const y = Math.round(wallC(v, 0, f * v.fh)[1]) + 0.5;
      if (f) {
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
      }
      ctx.fillStyle = state.floor === lv + f ? '#9cc9ff' : 'rgba(255,255,255,0.45)';
      ctx.fillText('Floor ' + (lv + f + 1), x0 - 8, wallC(v, 0, (f + 0.5) * v.fh)[1]);
    }
    ctx.textAlign = 'center';
    // a metre scale along the foot of the wall
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    const step = v.s * 1 >= 22 ? 1 : v.s * 2 >= 22 ? 2 : 5;
    for (let m = 0; m <= v.len + 0.01; m += step) {
      const cx = Math.round(wallC(v, m, 0)[0]) + 0.5;
      ctx.fillRect(cx, yBot, 1, 5);
      ctx.fillText(String(m), cx, yBot + 14);
    }
    ctx.strokeStyle = '#d8d2c2';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, yTop, x1 - x0, yFoot - yTop);
    for (const o of sideOpenings(d, p, state.side)) {
      const [ax, ay] = wallC(v, o.x - o.w / 2, o.z + o.h / 2), w = o.w * v.s, hh = o.h * v.s;
      const sel = hand && o.id === state.open;
      ctx.globalAlpha = hand ? 1 : 0.6;
      const dt = o.kind === 'door' ? B.doorType(o.door) : null;
      ctx.fillStyle = !dt ? '#35546c' : dt.role < 2 ? '#3f6f8a' : o.color || dt.color || '#8a4a32';
      ctx.fillRect(ax, ay, w, hh);
      if (dt) {
        // enough of its pattern to tell the kinds apart
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (dt.role > 2.7) for (let y = ay + 4; y < ay + hh; y += 4) (ctx.moveTo(ax, y), ctx.lineTo(ax + w, y));
        else if (dt.role > 2.5) for (let k = 1; k < 4; k++) (ctx.moveTo(ax, ay + (hh * k) / 4), ctx.lineTo(ax + w, ay + (hh * k) / 4));
        else if (dt.role > 2.3 || dt.role > 1.6 && dt.role < 2) (ctx.moveTo(ax + w / 2, ay), ctx.lineTo(ax + w / 2, ay + hh));
        ctx.stroke();
      }
      ctx.strokeStyle = sel ? '#4da3ff' : o.kind === 'door' ? '#e4572e' : '#9cc9e6';
      ctx.lineWidth = sel ? 2.5 : 1.5;
      ctx.strokeRect(ax, ay, w, hh);
      ctx.globalAlpha = 1;
      if (sel) {
        // handles: the right edge sets the width, the top edge the height
        ctx.fillStyle = '#fff';
        ctx.fillRect(ax + w - 4, ay + hh / 2 - 4, 8, 8);
        ctx.fillRect(ax + w / 2 - 4, ay - 4, 8, 8);
        ctx.fillStyle = '#9cc9ff';
        ctx.fillText(r1(o.w) + ' × ' + r1(o.h) + ' m', ax + w / 2, ay - 14);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(partName(d, p) + ' · wall ' + (state.side + 1) + (p === d && state.side === d.frontSide ? ' (front)' : '') + ' · ' + r1(v.len) + ' m wide, ' + r1(v.H) + ' m tall · seen from outside', (CW + 104) / 2, 18);
    if (!hand) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText('Even rows: press “Place them by hand” to move, add or remove doors and windows one by one.', CW / 2, CH - 16);
    }
    drawKey(ctx, d, p);
  }
  // a small plan in the corner of the wall view: which wall this is; click another to turn to it
  function keyView(p) {
    const box = 84, pad = 10, pts = outlinePts(p);
    const [x0, y0, x1, y1] = G.bbox(pts);
    const s = (box - 16) / Math.max(1, x1 - x0, y1 - y0), cx = pad + box / 2, cy = pad + box / 2;
    return { box, pad, at: (q) => [cx + (q[0] - (x0 + x1) / 2) * s, cy - (q[1] - (y0 + y1) / 2) * s] };
  }
  function drawKey(ctx, d, p) {
    const k = keyView(p), pts = p.footprint, n = pts.length;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(k.pad, k.pad, k.box, k.box);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(k.pad + 0.5, k.pad + 0.5, k.box, k.box);
    for (let i = 0; i < n; i++) {
      const on = i === state.side;
      ctx.strokeStyle = on ? '#4da3ff' : p === d && i === d.frontSide ? '#e4572e' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = on ? 3.5 : 1.5;
      ctx.beginPath();
      sidePts(p, i).map(k.at).forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('click a wall', k.pad + k.box / 2, k.pad + k.box + 9);
    ctx.font = '11px system-ui, sans-serif';
  }
  function hitKey(x, y) {
    const p = partOf(cur(), state.sec);
    if (!p) return -1;
    const k = keyView(p), n = p.footprint.length;
    if (x < k.pad || y < k.pad || x > k.pad + k.box || y > k.pad + k.box) return -1;
    let best = -1, bd = 10;
    for (let i = 0; i < n; i++) {
      const c = sidePts(p, i).map(k.at);
      for (let j = 0; j + 1 < c.length; j++) {
        const a = c[j], b = c[j + 1];
        const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = U.clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l2, 0, 1);
        const dist = Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y);
        if (dist < bd) (bd = dist), (best = i);
      }
    }
    return best;
  }

  // the part being worked on can be changed on the drawing when it is on the floor shown
  const editable = () => {
    const d = cur();
    return !!d && (state.floor == null || onFloor(d, partOf(d, state.sec), state.floor));
  };
  function hitCorner(x, y) {
    const p = partOf(cur(), state.sec);
    if (!p || !editable()) return -1;
    return p.footprint.findIndex((q) => {
      const c = toC(q);
      return Math.hypot(c[0] - x, c[1] - y) < 9;
    });
  }
  // the side under the pointer, and how far along it (t, 0 to 1; along the curve on a curved side)
  function hitSideOf(p, x, y) {
    let best = null;
    p.footprint.forEach((q, i) => {
      const c = sidePts(p, i).map(toC), seg = [];
      let total = 0;
      for (let k = 0; k + 1 < c.length; k++) total += seg[k] = Math.hypot(c[k + 1][0] - c[k][0], c[k + 1][1] - c[k][1]);
      let run = 0;
      for (let k = 0; k + 1 < c.length; k++) {
        const a = c[k], b = c[k + 1], l2 = seg[k] ** 2 || 1;
        const u = U.clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l2, 0, 1);
        const dist = Math.hypot(a[0] + (b[0] - a[0]) * u - x, a[1] + (b[1] - a[1]) * u - y);
        if (dist < 8 && (!best || dist < best.dist)) best = { i, t: (run + seg[k] * u) / (total || 1), dist };
        run += seg[k];
      }
    });
    return best;
  }
  // the bend handle of the chosen wall, in the middle of it
  function hitBend(x, y) {
    const d = cur();
    if (!d || !editable() || state.mode !== 'plan') return false;
    const p = partOf(d, state.sec), q = toC(alongSide(p, state.side, sideLen(p, state.side) / 2).at);
    return Math.hypot(q[0] - x, q[1] - y) < 8;
  }
  // a wall's bulge from where its middle is dragged to: metres out from the straight line
  function bulgeAt(p, i, w, fine) {
    const a = p.footprint[i], b = p.footprint[(i + 1) % p.footprint.length], c = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / c, ny = -(b[0] - a[0]) / c;
    let s = (w[0] - (a[0] + b[0]) / 2) * nx + (w[1] - (a[1] + b[1]) / 2) * ny;
    s = fine ? Math.round(s * 20) / 20 : Math.round(s * 4) / 4;
    return Math.abs(s) < 0.2 ? 0 : U.clamp(s, -c / 2, c / 2);
  }
  function setBulgeIn(p, i, s) {
    const rules = (p.facadeRules || []).map((r) => Object.assign({}, r));
    let r = rules.find((x) => x.side === i);
    if (!r) rules.push((r = { side: i }));
    if (s) r.bulge = U.r2(s);
    else delete r.bulge;
    p.facadeRules = rules.filter((x) => Object.keys(x).length > 1).sort((a, b) => a.side - b.side);
  }
  const hitSide = (x, y) => (cur() && editable() ? hitSideOf(partOf(cur(), state.sec), x, y) : null);
  // an opening under the pointer in the wall view, and which part of it: body, or a handle
  function hitOpening(x, y) {
    const d = cur(), p = partOf(d, state.sec), v = wallView();
    const list = B.sideRule(p, state.side).openings || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i], [ax, ay] = wallC(v, o.x - o.w / 2, o.z + o.h / 2), w = o.w * v.s, hh = o.h * v.s;
      if (o.id === state.open) {
        if (Math.abs(x - (ax + w)) < 7 && Math.abs(y - (ay + hh / 2)) < 7) return { o, grip: 'w' };
        if (Math.abs(x - (ax + w / 2)) < 7 && Math.abs(y - ay) < 7) return { o, grip: 'h' };
      }
      if (x >= ax - 2 && x <= ax + w + 2 && y >= ay - 2 && y <= ay + hh + 2) return { o, grip: 'move' };
    }
    return null;
  }
  function finishDrawing() {
    const pts = state.drawing, d = cur();
    state.drawing = state.cursor = null;
    if (!pts || pts.length < 3) return render();
    if (state.floor != null && !partsAt(d, state.floor).length) addFloorPart(pts);
    else replaceOutline(pts, 'Draw outline', true);
  }
  function wallDown(e, x, y) {
    const ki = hitKey(x, y);
    if (ki >= 0) return ki !== state.side && choose(state.sec, ki, 'wall');
    if (!byHand()) return;
    const d = cur(), p = partOf(d, state.sec), v = wallView();
    const hit = hitOpening(x, y);
    if (hit) {
      state.open = hit.o.id;
      state.tab = 'wall';
      state.draft = U.clone(d);
      state.drag = { open: hit.o.id, grip: hit.grip, sx: x, sy: y, from: U.clone(hit.o), moved: false };
      return render();
    }
    const [wx, wz] = wallW(v, x, y);
    if (state.tool === 'move' || wx < 0 || wx > v.len || wz < 0 || wz > v.H) {
      if (state.open) ((state.open = null), render());
      return;
    }
    // a new door stands on the floor that was clicked; a new window sits at window height on it
    const floor = U.clamp(Math.floor(wz / v.fh), 0, p.floors - 1), spec = WIN()[sideStyle(d, p, state.side)] || [1, 1.5, 3];
    const o = state.tool === 'door'
      ? ((dt) => ({ kind: 'door', door: state.doorType, x: wx, z: floor * v.fh + Math.min(dt.h, v.fh - 0.2) / 2, w: dt.w, h: Math.min(dt.h, v.fh - 0.2) }))(B.doorType(state.doorType))
      : { kind: 'window', x: wx, z: floor * v.fh + v.fh * 0.55, w: spec[0], h: Math.min(spec[1], v.fh - 0.5) };
    const made = fitOpening(withIds([o])[0], v.len, v.H);
    state.open = made.id;
    state.tab = 'wall';
    setOpenings((B.sideRule(p, state.side).openings || []).concat([made]), state.tool === 'door' ? 'Add door' : 'Add window');
  }
  function wallMove(e, x, y) {
    const g = state.drag, v = wallView();
    if (!g.moved && Math.hypot(x - g.sx, y - g.sy) < 3) return;
    g.moved = true;
    const p = partOf(state.draft, state.sec), rule = (p.facadeRules || []).find((r) => r.side === state.side);
    const o = rule && (rule.openings || []).find((q) => q.id === g.open);
    if (!o) return;
    const dx = (x - g.sx) / v.s, dz = -(y - g.sy) / v.s, fine = e.shiftKey ? 0.05 : 0.1;
    const q = (n) => Math.round(n / fine) * fine;
    if (g.grip === 'move') Object.assign(o, { x: q(g.from.x + dx), z: q(g.from.z + dz) });
    else if (g.grip === 'w') o.w = q(g.from.w + dx * 2);
    else {
      // the top edge moves; the foot stays where it is
      const hNew = Math.max(0.4, q(g.from.h + dz));
      o.h = hNew;
      o.z = g.from.z - g.from.h / 2 + hNew / 2;
    }
    fitOpening(o, v.len, v.H);
    drawCanvas();
    schedulePreview();
  }
  function bindCanvas(cv) {
    const at = (e) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * CW, ((e.clientY - r.top) / r.height) * CH];
    };
    cv.addEventListener('wheel', (e) => { if (state.mode !== 'inside') return; e.preventDefault(); Dz.inside.wheel(e, ...at(e)); }, { passive: false });
    cv.addEventListener('mousedown', (e) => {
      // (a name half typed is taken in first: it draws the window anew)
      const typed = document.activeElement; if (typed && typed !== document.body && state.root && state.root.contains(typed)) typed.blur();
      if (state.mode === 'inside' && (e.button === 1 || e.button === 2)) { e.preventDefault(); return Dz.inside.pan(...at(e)); }
      if (e.button !== 0 || !cur()) return;
      const [x, y] = at(e);
      if (state.mode === 'inside') return Dz.inside.down(e, x, y);
      if (state.mode === 'wall' && !state.drawing) return wallDown(e, x, y);
      if (state.drawing) {
        if (state.drawing.length >= 3) {
          const f = toC(state.drawing[0]);
          if (Math.hypot(f[0] - x, f[1] - y) < 11) return finishDrawing();
        }
        state.drawing.push(snap(toW(x, y), e.shiftKey));
        const fin = document.getElementById('dz-finish');
        if (fin) fin.disabled = state.drawing.length < 3;
        return drawCanvas();
      }
      const vi = hitCorner(x, y);
      if (vi >= 0) {
        state.draft = U.clone(cur());
        state.drag = { vi };
        return;
      }
      if (hitBend(x, y)) {
        state.draft = U.clone(cur());
        state.drag = { bend: state.side };
        return;
      }
      const s = hitSide(x, y);
      if (s) {
        if (s.i !== state.side || state.tab !== 'wall') choose(state.sec, s.i, 'wall');
        return;
      }
      // a click on another part's wall picks that part; a drag inside this part slides the whole of it
      const d = cur();
      for (const p of [d, ...(d.sections || [])]) {
        if (p === partOf(d, state.sec) || (state.floor != null && !onFloor(d, p, state.floor))) continue;
        const hs = hitSideOf(p, x, y);
        if (hs) {
          return choose(p === d ? '' : p.id, hs.i, 'wall');
        }
      }
      const mine = partOf(d, state.sec);
      if (editable() && (mine !== d || splitsAt(d, mine)) && P.inShape({ polygon: mine.footprint, holes: [] }, ...toW(x, y))) {
        state.draft = U.clone(d);
        state.drag = { slide: true, from: toW(x, y), orig: U.clone(mine.footprint) };
      }
    });
    function onMove(e) {
      if (!cv.isConnected) return;
      const [x, y] = at(e);
      if (state.mode === 'inside') return Dz.inside.move(e, x, y);
      if (state.drawing) {
        state.cursor = snap(toW(x, y), e.shiftKey);
        return drawCanvas();
      }
      if (!state.drag || !state.draft) return;
      if (state.drag.open) return wallMove(e, x, y);
      const p = partOf(state.draft, state.sec);
      if (state.drag.bend != null) setBulgeIn(p, state.drag.bend, bulgeAt(p, state.drag.bend, toW(x, y), e.shiftKey));
      else if (state.drag.slide) {
        const w = toW(x, y), mv = snap([w[0] - state.drag.from[0], w[1] - state.drag.from[1]], e.shiftKey);
        p.footprint = state.drag.orig.map((q) => [U.r2(q[0] + mv[0]), U.r2(q[1] + mv[1])]);
      } else p.footprint[state.drag.vi] = snap(toW(x, y), e.shiftKey);
      drawCanvas();
      schedulePreview();
    }
    function onUp() {
      if (state.mode === 'inside') return cv.isConnected && Dz.inside.up();
      if (!state.drag || !cv.isConnected) return;
      const draft = state.draft, was = cur(), g = state.drag;
      state.drag = state.draft = null;
      if (!draft || !was) return;
      const p = partOf(draft, state.sec), p0 = partOf(was, state.sec);
      if (g.open) {
        if (!g.moved) return render();
        const rule = (p.facadeRules || []).find((r) => r.side === state.side);
        return setOpenings(rule ? rule.openings : [], g.grip === 'move' ? 'Move opening' : 'Resize opening');
      }
      if (g.bend != null) {
        if (JSON.stringify(p.facadeRules || []) === JSON.stringify(p0.facadeRules || [])) return render();
        if (!valid(outlinePts(p))) {
          ui.toast('Bent that far the wall would cross the outline.', 'warn');
          return render();
        }
        return commitPart({ facadeRules: p.facadeRules }, 'Curve wall');
      }
      if (JSON.stringify(p.footprint) === JSON.stringify(p0.footprint)) return render();
      if (!valid(outlinePts(p)) || P.area(p.footprint) < 0) {
        ui.toast('That would make the outline cross itself.', 'warn');
        return render();
      }
      commitPart({ footprint: p.footprint }, g.slide ? 'Move section' : 'Move corner');
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    cv.addEventListener('dblclick', (e) => {
      if (state.mode === 'inside' || (state.mode === 'wall' && !state.drawing)) return;
      if (state.drawing) return state.drawing.length > 3 ? (state.drawing.pop(), finishDrawing()) : null;
      const [x, y] = at(e);
      if (hitCorner(x, y) >= 0) return;
      const s = hitSide(x, y);
      if (s) insertCorner(s.i, snap(toW(x, y), e.shiftKey), s.t);
    });
    cv.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (state.drawing || state.mode === 'inside') return;
      const [x, y] = at(e);
      if (state.mode === 'wall') {
        const hit = byHand() && hitOpening(x, y);
        if (hit) removeOpening(hit.o.id);
        return;
      }
      const vi = hitCorner(x, y);
      if (vi >= 0) removeCorner(vi);
    });
    // the window listeners outlive the canvas unless they are taken off when the designer closes
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }
  // Ctrl+Z / Ctrl+Y undo and redo (the dialog keeps the editor's own keys off); Delete removes the
  // chosen opening; the arrow keys nudge it. Nothing while a dialog sits over the designer.
  function onKey(e) {
    // (the window (MB.ui.designerShell) passes keys on only while it is the top dialog)
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    if (ui.undoKeys(e, render)) return;
    if ((e.key === 'PageUp' || e.key === 'PageDown') && cur() && !state.drag) {
      const f = state.floor;
      if (state.mode === 'inside') { const k = (f || 0) + (e.key === 'PageUp' ? 1 : -1); if (k >= -1 && k <= topRoom(cur())) setFloor(k); return e.preventDefault(); }
      if (e.key === 'PageUp') setFloor(f == null ? 0 : f + 1);
      else if (f != null) setFloor(f ? f - 1 : null);
      return e.preventDefault();
    }
    if (state.mode === 'inside') return void Dz.inside.key(e);
    if (state.mode !== 'wall' || !state.open || !byHand()) return;
    const o = (B.sideRule(partOf(cur(), state.sec), state.side).openings || []).find((q) => q.id === state.open);
    if (!o) return;
    const step = e.shiftKey ? 0.05 : 0.1;
    if (e.key === 'Delete' || e.key === 'Backspace') removeOpening(o.id);
    else if (e.key === 'ArrowLeft') changeOpening(o.id, { x: o.x - step }, 'Move opening');
    else if (e.key === 'ArrowRight') changeOpening(o.id, { x: o.x + step }, 'Move opening');
    else if (e.key === 'ArrowUp') changeOpening(o.id, { z: o.z + step }, 'Move opening');
    else if (e.key === 'ArrowDown') changeOpening(o.id, { z: o.z - step }, 'Move opening');
    else return;
    e.preventDefault();
  }

  // ---- live 3D view --------------------------------------------------------------------------

  // The design on a stand-in lot at the origin, resolved exactly as it would be on the map.
  Dz.resolvePreview = function (d, biome) {
    let rad = 4;
    for (const p of [d, ...(d.sections || [])]) for (const q of p.footprint) rad = Math.max(rad, Math.abs(q[0]), Math.abs(q[1]));
    const s = rad * 1.5 + 6;
    const lot = { id: '_preview', polygon: [[-s, -s], [s, -s], [s, s], [-s, s]], front: [[-s, -s], [s, -s]], zone: null };
    const b = { id: '_preview', lot: lot.id, buildingType: d.buildingType, seed: 7, designId: d.id, overrides: { biome: biome || D.world.meta.baseBiome }, locked: [] };
    b.resolved = B.resolveWith(b, lot, d);
    return { building: b, street: -s };
  };
  // Drags and nudges ask for the 3D view through here: at most one rebuild per frame.
  let shell = null; // the open window (MB.ui.designerShell)
  const schedulePreview = () => shell && shell.schedule();
  // The 3D building is rebuilt only when what it is built from changed (the design, the biome,
  // its building type); the chosen-wall mark and the camera turn are redone every time.
  let previewKey = null, previewPv = null, previewOn = null;
  // The building up to one floor, for the 3D view while that floor is worked on: the parts above
  // it left off, and those that go higher stopped at it with a flat top.
  function clipTo(d, f) {
    if (!d || f == null || f >= topFloor(d)) return d; if (f < 0) f = 0;
    const lv = new Map(partsOf(d).map((p) => [p, levelOf(d, p)]));
    const cut = (p) => {
      const a = lv.get(p);
      if (p.structure || a + floorsOf(p) - 1 <= f) return p;
      const floors = f - a + 1, H = floors * fhOf(d, p) + 0.05;
      return Object.assign({}, p, {
        floors, roof: B.flatRoof(p.roof || 'flat') ? p.roof || 'flat' : 'flat', spire: 0,
        facadeRules: (p.facadeRules || []).map((r) => (r.openings ? Object.assign({}, r, { openings: r.openings.filter((o) => o.z + o.h / 2 <= H) }) : r)),
      });
    };
    const out = Object.assign({}, cut(d), { sections: (d.sections || []).filter((x) => lv.get(x) <= f).map(cut) });
    if (out.floors !== d.floors) out.features = (d.features || []).filter((x) => x === 'portico'); // (a cupola or a chimney sat on the roof cut off)
    return out;
  }
  function refreshPreview() {
    if (shell) shell.cancel();
    const d0 = shown(), d = clipTo(d0, state.floor);
    if (!d || d.footprint.length < 3 || !valid(d.footprint)) {
      state.resolved = null;
      previewKey = previewPv = null;
      if (state.preview) state.preview.set(null);
      return;
    }
    const key = JSON.stringify([d, B.biome(state.biome || D.world.meta.baseBiome) || null, B.type(d.buildingType) || null]);
    if (key !== previewKey) {
      previewPv = Dz.resolvePreview(d, state.biome);
      previewKey = key;
      previewOn = null; // the 3D view has not got this one yet
    }
    state.resolved = previewPv.building.resolved;
    if (!state.preview) return;
    if (previewOn !== state.preview) {
      state.preview.set(previewPv.building, { street: previewPv.street });
      previewOn = state.preview;
    }
    // the chosen wall, marked in blue; the camera turns to it when another wall is chosen
    const r = state.resolved, sec = state.sec ? (r.sections || []).find((s) => s.id === state.sec) : null;
    const poly = sec ? sec.footprint : r.footprint, n = poly ? poly.length : 0;
    if (!n || (state.sec && !sec)) return state.preview.mark(null);
    // (a curved side is several facets of the built outline: the mark follows them)
    const pm = partOf(d0, state.sec), fmap = pm && pm.footprint.length ? B.flatOutline(pm).map : null;
    const [k0, km] = fmap && fmap[state.side] && fmap.length <= n ? fmap[U.clamp(state.side, 0, fmap.length - 1)] : [U.clamp(state.side, 0, n - 1), 1];
    const i = U.clamp(k0, 0, n - 1), a = poly[i], b = poly[(i + km) % n];
    const pts = [];
    for (let j = 0; j <= km; j++) pts.push(poly[(i + j) % n]);
    // (the main part and the parts on it stand up on the foundation; a part standing apart on its own ground)
    const foot = sec && sec.detached ? 0.08 : MB.view3d.foundLift ? MB.view3d.foundLift(previewPv.building) : 0;
    let z0 = foot + (sec ? sec.z : 0), z1 = z0 + (sec ? sec.height : r.height);
    const p0 = partOf(d0, state.sec);
    if (state.floor != null && onFloor(d0, p0, state.floor)) {
      // just the floor being worked on
      const fh = (sec || r).floorHeight || fhOf(d0, p0);
      z0 += (state.floor - levelOf(d0, p0)) * fh;
      z1 = z0 + fh;
    }
    state.preview.mark({ a, b, pts, z0, z1 });
    const faceKey = state.id + '|' + state.sec + '|' + i;
    if (state.faced !== faceKey) {
      state.faced = faceKey;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      state.preview.face((b[1] - a[1]) / l, -(b[0] - a[0]) / l);
    }
  }

  // ---- the settings column -------------------------------------------------------------------

  const row = ui.row, section = ui.section, check = ui.check;
  // The shared colour picker (colour-picker.js) for a design's colours: the regional pack's own
  // choices for that colour, a few classic paints, and the colours other designs already use.
  const CLASSIC = [['White', '#ffffff'], ['Cream', '#f1ece0'], ['Black', '#26282b'], ['Charcoal', '#4a4d52'], ['Hunter green', '#2f5d3f'], ['Barn red', '#8a2f2a'], ['Navy', '#27405f'], ['Grey', '#8e9296']];
  function colourChip(value, key, title, set, disabled, id) {
    const pack = B.biome(state.biome || D.world.meta.baseBiome) || {};
    const list = pack[key + 's'] || [], hexes = typeof list === 'string' ? list.split(',').map((x) => x.split(':')[0]) : list.map((o) => (o && o.v) || o);
    const own = hexes.filter((x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).map((x) => [x.toUpperCase(), x]);
    return MB.colourPicker.chip({
      value, title, disabled, id,
      groups: [...(own.length ? [['Regional pack', own]] : []), ['Classic', CLASSIC]],
      onMap: () => D.list(DESIGNS).flatMap((x) => [x.wallColor, x.roofColor, x.trimColor]).filter(Boolean),
      onChange: set,
    });
  }
  function colorRow(d, key, label) {
    const own = d[key] != null, shownCol = own ? d[key] : (state.resolved && state.resolved[key]) || '#888888';
    const chip = colourChip(shownCol, key, label, (hex) => upd({ [key]: hex }), !own);
    return h('div', { class: 'lib-row dz-color' }, h('span', null, label), chip, check('From the regional pack', !own, (on) => upd({ [key]: on ? null : shownCol })));
  }
  // a door's own colour, or the colour its kind comes in
  function doorColorRow(o) {
    const dt = B.doorType(o.door), own = !!o.color, base = dt.color || (state.resolved && state.resolved.trimColor) || '#888888';
    const chip = colourChip(own ? o.color : base, 'trimColor', 'Door colour', (hex) => changeOpening(o.id, { color: hex }, 'Change door colour'), !own, 'dz-door-color');
    return h('div', { class: 'lib-row dz-color' }, h('span', null, dt.role < 2 ? 'Frame colour' : 'Colour'), chip, check('As it comes', !own, (on) => changeOpening(o.id, { color: on ? null : base }, 'Change door colour')));
  }
  // The settings column has three tabs, from the whole design down to one wall. Choosing a part
  // or a wall anywhere (the bar above the drawing, the drawing itself) opens the tab for it.
  const seg = (items, on, id) => h('span', { class: 'seg', id: id || null }, items.map(([key, label, fn, tip, bid]) => h('button', { class: 'btn small' + (key === on ? ' on' : ''), id: bid || null, title: tip || null, onclick: () => key !== on && fn() }, label)));
  function wallLabel(d, p, i) {
    return 'Wall ' + (i + 1) + (p === d && i === d.frontSide ? ' · front' : '');
  }
  function buildingTab(d) {
    const res = state.resolved;
    return [
      section('What it is',
        row('Counts as', ui.select(d.buildingType, D.list(B.TYPES).map((t) => [t.id, t.name]), (v) => upd({ buildingType: v }), { title: 'The building type the game sees' })),
        row('Set back', ui.num(d.setback != null ? d.setback : null, { min: 0, max: 80, step: 0.5, placeholder: 'middle' }, (v) => upd({ setback: v == null ? null : U.clamp(v, 0, 80) }, 'Change setback')), 'm from the street'),
        h('div', { class: 'note' }, 'Leave Set back empty to stand the building in the middle of its lot.'),
        row('Foundation', ui.num(d.foundation != null ? d.foundation : null, { min: 0, max: 2.5, step: 0.05, placeholder: 'usual', id: 'dz-foundation', title: 'How far the ground floor stands up on its foundation wall' }, (v) => upd({ foundation: v == null ? null : U.clamp(Math.round(v * 100) / 100, 0, 2.5) }, 'Change foundation')), 'm above the ground'),
        h('div', { class: 'note' }, 'Leave Foundation empty for the usual: a house stands about half a metre up, anything else on a slab. 0 sets it on a slab; higher raises the ground floor, and its doors get steps up to them.'),
        h('div', { class: 'checks wrap' }, check('Parking lot round it', !!d.parking, (on) => upd({ parking: on }, on ? 'Add parking lot' : 'Remove parking lot'), 'dz-parking')),
        h('div', { class: 'checks wrap' }, FEATURES.map(([id, label]) => check(label, (d.features || []).includes(id), (on) => upd({ features: on ? [...(d.features || []), id] : d.features.filter((x) => x !== id) }), 'dz-feat-' + id)))),
      section('Look',
        row('Walls', ui.select(d.wallMaterial || '', [['', 'From the regional pack'], ...opts('wallMaterials')], (v) => upd({ wallMaterial: v || null }))),
        row('Windows', ui.select(d.windowStyle || '', [['', 'From the regional pack'], ...opts('windowStyles')], (v) => upd({ windowStyle: v || null }))),
        [d, ...(d.sections || [])].some((q) => !B.flatRoof(q.roof || 'flat') && !(q.spire > 0)) ? row('Roof', ui.select(d.roofMaterial || '', [['', 'From the regional pack'], ...opts('roofMaterials').filter((x) => x[0] !== 'membrane')], (v) => upd({ roofMaterial: v || null }))) : null,
        colorRow(d, 'wallColor', 'Wall colour'),
        colorRow(d, 'roofColor', 'Roof colour'),
        colorRow(d, 'trimColor', 'Trim colour'),
        row('Preview in', ui.select(state.biome || D.world.meta.baseBiome, MB.ui.packOptions(D.list(B.BIOMES)), (v) => ((state.biome = v), render())), 'regional pack')),
      res ? h('div', { class: 'note' }, `${Math.round(Math.abs(P.area(d.footprint)))} m² main footprint · ${1 + (d.sections || []).length} part${(d.sections || []).length ? 's' : ''} · ${r1(Math.max(d.floors * fhOf(d, d), ...(d.sections || []).map((s) => B.sectionBase(d, s) + s.floors * fhOf(d, s))))} m to the highest eaves`) : null,
    ];
  }
  function partTab(d, p) {
    const main = p === d, n = p.footprint.length, fh = fhOf(d, p);
    const carries = (d.sections || []).some((s) => s.on === (main ? 'main' : p.id));
    const base = main ? 0 : B.sectionBase(d, p);
    return [
      section(main ? 'Main part' : 'Section',
        main ? h('div', { class: 'note' }, 'The part the building is placed by. Add a section for a tower, a wing or a smaller top floor.') : null,
        main ? null : row('Name', ui.text(p.name || '', (v) => updPart({ name: v || 'Section' }, 'Rename section'), { id: 'dz-sec-name', spellcheck: false })),
        main ? null : row('Stands on', ui.select(p.on || '', standOptions(d, p), (v) => updPart({ on: v }, 'Move section')), base ? r1(base) + ' m up' : 'the ground'),
        row('Built as', ui.select(p.structure || '', B.STRUCTURES, (v) => updPart({ structure: v || undefined }, 'Change how the part is built'))),
        p.structure === 'light-tower' ? [
          row('Tower height', ui.num(p.towerHeight || 32, { min: 12, max: 80, step: 0.5, title: 'From the ground to the top of the lantern' }, (v) => v != null && updPart({ towerHeight: U.clamp(v, 12, 80) })), 'metres'),
          h('div', { class: 'note' }, 'An iron skeleton tower: a stair cylinder and eight legs leaning in, a watch room, a gallery and the lantern, brown to the gallery and black above. The outline sets how wide its legs stand.'),
        ] : p.structure === 'antler-arch' ? [
          row('Arch height', ui.num(p.archHeight || 5.5, { min: 3, max: 9, step: 0.1, title: 'From the ground to the top of the pile' }, (v) => v != null && updPart({ archHeight: U.clamp(v, 3, 9) })), 'metres'),
          h('div', { class: 'note' }, 'Shed elk antlers piled into an arch over a walk, as at the corners of Jackson\'s Town Square. The outline\'s long side is the arch\'s width, its short side how thick the pile is; the opening leaves about 1.3 m of pile each side.'),
        ] : p.structure === 'obelisk' ? [
          row('Height', ui.num(p.obeliskHeight || 40, { min: 8, max: 130, step: 0.5, title: 'From the ground to the tip' }, (v) => v != null && updPart({ obeliskHeight: U.clamp(v, 8, 130) })), 'metres'),
          h('div', { class: 'note' }, 'A stone obelisk on a stepped base: a square shaft tapering to a pyramid at the top. The outline sets the width of its base; its walls set the stone.'),
        ] : p.structure === 'water-tower' ? [
          row('Height', ui.num(p.tankHeight || 36, { min: 14, max: 60, step: 0.5, title: 'From the ground to the top of the tank\'s roof' }, (v) => v != null && updPart({ tankHeight: U.clamp(v, 14, 60) })), 'metres'),
          h('div', { class: 'note' }, 'A town water tower: a round steel tank with a cone roof and a catwalk, on four legs splayed in under it, braced, a riser pipe up the middle. The outline sets how wide the legs stand; its walls\' colour paints it.'),
        ] : p.structure === 'lookout' ? [
          row('Height', ui.num(p.towerHeight || 22, { min: 10, max: 40, step: 0.5, title: 'From the ground to the top of the cab\'s roof' }, (v) => v != null && updPart({ towerHeight: U.clamp(v, 10, 40) })), 'metres'),
          h('div', { class: 'note' }, 'A fire lookout: a glassed cab with a catwalk round it and a pyramid roof, on four timber legs splayed in under it, braced every few metres. The outline sets how wide the legs stand; its walls\' colour paints the timber, its trim the cab, its roof colour the roof.'),
        ] : p.structure === 'lattice-tower' ? [
          row('Height', ui.num(p.towerHeight || 160, { min: 60, max: 260, step: 1, title: 'From the ground to the tip of the antenna' }, (v) => v != null && updPart({ towerHeight: U.clamp(v, 60, 260) })), 'metres'),
          h('div', { class: 'note' }, 'A steel lattice broadcast tower: four legs splayed out to concrete footings, tapering as it rises, two glazed observation decks and an antenna mast, painted in bands of red and white. The outline sets how wide the legs stand.'),
        ] : p.structure === 'torii' || p.structure === 'temple-gate' || p.structure === 'ishigaki' ? [
          row('Height', ui.num(p.floorHeight || (p.structure === 'temple-gate' ? 20 : 10), { min: p.structure === 'temple-gate' ? 10 : 2, max: p.structure === 'temple-gate' ? 28 : p.structure === 'torii' ? 20 : 24, step: 0.5, title: 'From the ground to the top' }, (v) => v != null && updPart({ floorHeight: v })), 'metres'),
          h('div', { class: 'note' }, p.structure === 'torii' ? 'A torii: two round pillars, a tie beam through them and a heavy top lintel curving up at its ends. The outline\'s long side is its width; its walls\' colour paints the timber (red, or plain wood), its roof colour the lintel\'s top.'
            : p.structure === 'temple-gate' ? 'A two-storey temple gate: red columns, an open passage through its middle bay with a great red paper lantern hung in it, a roof over the ground storey, an upper storey with a balcony and a deep tiled roof. The outline\'s long side is its front.'
              : 'A castle\'s stone base: dressed stone walls battered in a concave curve, flared at the foot and steep at the top, a flat top to stand a turret on (a section on the main part).'),
        ] : p.structure === 'colonnade' ? [
          row('Height', ui.num(p.colonnadeHeight || 14, { min: 6, max: 30, step: 0.5, title: 'From the ground to the top of the attic' }, (v) => v != null && updPart({ colonnadeHeight: U.clamp(v, 6, 30) })), 'metres'),
          h('div', { class: 'note' }, 'A stepped podium the size of the outline with round columns all round its edge, an entablature and an attic on them, open between the columns. Draw a section inside it for the room the columns stand round.'),
        ] : p.structure === 'signal-mast' ? [
          row('Height', ui.num(p.floorHeight || 16, { min: 8, max: 30, step: 0.5 }, (v) => v != null && updPart({ floorHeight: v })), 'metres'),
          h('div', { class: 'note' }, 'A yacht club\'s signal mast: a white pole with a yardarm and a gaff, flying a pennant, an ensign and signal flags.'),
        ] : p.structure === 'porch' ? [
          row('Ceiling height', ui.num(fh, { min: 2.4, max: 6, step: 0.1 }, (v) => v != null && updPart({ floorHeight: U.clamp(v, 2.4, 6) })), 'metres'),
          h('div', { class: 'note' }, 'A deck with a railing, posts and a roof. Draw it against a wall and its roof slopes away from the wall; draw it with more than four corners for a round pavilion with a pointed roof. Porches that overlap open into each other.'),
        ] : p.structure === 'shelter' ? [
          row('Eaves height', ui.num(fh, { min: 2.4, max: 12, step: 0.1 }, (v) => v != null && updPart({ floorHeight: U.clamp(v, 2.4, 12) })), 'metres'),
          row('Roof', ui.select(p.roof || 'flat', opts('roofTypes'), (v) => updPart({ roof: v }))),
          row('Benches', ui.select(p.benches || 'none', B.BENCHES, (v) => updPart({ benches: v }))),
          h('div', { class: 'note' }, 'A roof on posts with open sides, over a concrete pad. Draw it against a wall of the main part for a porch overhang, or on its own for a shelter. Its roof ridge runs along its longest side.'),
        ] : [
        row('Floors', ui.num(p.floors, { min: 1, max: 60, step: 1 }, (v) => v != null && updPart({ floors: U.clamp(Math.round(v), 1, 60) }))),
        row('Floor height', ui.num(fh, { min: 2.4, max: 12, step: 0.1 }, (v) => v != null && updPart({ floorHeight: U.clamp(v, 2.4, 12) })), 'metres'),
        row('Roof', ui.select(p.roof || 'flat', opts('roofTypes'), (v) => updPart({ roof: v }))),
        ],
        p.structure ? null : row('Steeple', ui.num(p.spire || null, { min: 0, max: 80, step: 0.5, placeholder: 'none', title: 'A steeple this many metres tall takes the place of the roof' }, (v) => updPart({ spire: v ? U.clamp(v, 0, 80) : 0 })), 'm tall'),
        carries && !B.flatRoof(p.roof || 'flat') ? h('div', { class: 'note warn' }, 'Another section stands on this one: a flat roof here keeps this roof from poking up through it.') : null,
        !B.flatRoof(p.roof || 'flat') && n !== 4 ? h('div', { class: 'note' }, 'On this outline the roof is built one section per wing. An outline with odd angles or curves gets a simple hip to a point (a cone on a round one); one with dents, or with a wall curved in, gets a flat roof.') : null,
        h('div', { class: 'note' }, 'Change the outline in the Plan view: drag its corners, or pick a shape above the drawing.'),
        main ? null : h('div', { class: 'dz-sidenav' }, h('button', { class: 'btn small danger', id: 'dz-sec-del', onclick: removeSection }, 'Delete this section'))),
    ];
  }
  function wallTab(d, p) {
    const main = p === d, n = p.footprint.length, side = U.clamp(state.side, 0, n - 1), rule = B.sideRule(p, side), len = sideLen(p, side);
    const fh = fhOf(d, p), hand = !!rule.openings;
    const door = h('input', { type: 'range', min: 0.05, max: 0.95, step: 0.05, value: rule.door == null ? 0.5 : rule.door, id: 'dz-door-pos' });
    door.addEventListener('change', () => setRule(side, { door: +door.value }));
    const o = hand ? rule.openings.find((q) => q.id === state.open) : null;
    const toHand = () => ((state.mode = 'wall'), editByHand());
    const toRule = () => {
      if (rule.openings.length && !window.confirm('Go back to even rows on this wall? The doors and windows placed by hand here are thrown away (Undo brings them back).')) return;
      backToRule();
    };
    return [
      section(`Wall ${side + 1} of ${n} · ${r1(len)} m` + (main && side === d.frontSide ? ' · front' : '') + (main ? '' : ' · ' + partName(d, p)),
        row('Curve', ui.num(rule.bulge ? r1(rule.bulge) : null, { min: -r1(sideChord(p, side) / 2), max: r1(sideChord(p, side) / 2), step: 0.1, placeholder: 'straight', id: 'dz-curve', title: 'How far the middle of the wall bows out from the straight line; negative bends it in' }, (v) => curveSide(side, v || 0)), 'm out at its middle'),
        rule.bulge ? h('div', { class: 'note' }, 'At most half the wall’s straight length, ' + r1(sideChord(p, side) / 2) + ' m, which makes a half circle. Drag the diamond in the middle of the wall in the Plan view to bend it by eye.') : null,
        main ? h('div', { class: 'dz-sidenav' }, h('button', { class: 'btn small', id: 'dz-make-front', disabled: side === d.frontSide, title: 'The front faces the street when the design is placed', onclick: () => upd({ frontSide: side }, 'Set front') }, side === d.frontSide ? 'This is the front' : 'Make this the front')) : null,
        h('div', { class: 'lib-h' }, 'Doors and windows'),
        h('div', { class: 'dz-sidenav' },
          seg([['rule', 'Even rows', toRule, 'Windows in even rows and one door, laid out for you', 'dz-auto'], ['hand', 'By hand', toHand, 'Separate doors and windows you move, resize, add and remove in the Wall view', 'dz-hand']], hand ? 'hand' : 'rule', 'dz-wall-how')),
        hand
          ? [
            h('div', { class: 'note' }, ((nw, nd) => `${nw} window${nw === 1 ? '' : 's'} and ${nd} door${nd === 1 ? '' : 's'}, placed by hand. `)(rule.openings.filter((q) => q.kind === 'window').length, rule.openings.filter((q) => q.kind === 'door').length) + (state.mode === 'wall' ? 'Click one in the drawing to change it, or use + Window and + Door above it.' : ''),
              state.mode === 'wall' ? null : h('button', { class: 'btn small', id: 'dz-open-wall', onclick: () => ((state.mode = 'wall'), render()) }, 'Open the Wall view')),
            o ? [
              h('div', { class: 'lib-h' }, o.kind === 'door' ? 'Chosen door' : 'Chosen window'),
              row('Kind', ui.select(o.kind, [['window', 'Window'], ['door', 'Door']], (v) => changeOpening(o.id, v === 'door' ? { kind: 'door', door: state.doorType, h: Math.max(o.h, 2), z: Math.floor(o.z / fh) * fh + Math.max(o.h, 2) / 2 } : { kind: 'window' }))),
              o.kind === 'door' ? row('Door type', ui.select(B.DOORS[o.door] ? o.door : 'painted', B.DOOR_LIST, (v) => {
                // a new kind comes at its own size, standing on the same floor
                const dt = B.doorType(v), nh = Math.min(dt.h, fh - 0.2);
                state.doorType = v;
                changeOpening(o.id, { door: v, w: dt.w, h: nh, z: Math.floor(o.z / fh) * fh + nh / 2 }, 'Change door type');
              }, { id: 'dz-door-type' })) : null,
              o.kind === 'door' ? doorColorRow(o) : null,
              row('From left', ui.num(r1(o.x), { min: 0, max: len, step: 0.1, title: 'Metres from the left corner to its middle' }, (v) => v != null && changeOpening(o.id, { x: v })), 'm to its middle'),
              row('Sill height', ui.num(r1(o.z - o.h / 2 - Math.floor(o.z / fh) * fh), { min: 0, max: fh, step: 0.05 }, (v) => v != null && changeOpening(o.id, { z: Math.floor(o.z / fh) * fh + v + o.h / 2 })), 'm, floor ' + (Math.floor(o.z / fh) + 1)),
              row('Width', ui.num(r1(o.w), { min: 0.4, max: 30, step: 0.1 }, (v) => v != null && changeOpening(o.id, { w: v })), 'metres'),
              row('Height', ui.num(r1(o.h), { min: 0.4, max: 30, step: 0.1 }, (v) => v != null && changeOpening(o.id, { h: v, z: o.z - o.h / 2 + v / 2 })), 'metres'),
              h('div', { class: 'dz-sidenav' },
                o.kind === 'window' && p.floors > 1 ? h('button', { class: 'btn small', id: 'dz-repeat', title: 'Put the same window in the same place on every other floor', onclick: () => repeatUp(o.id) }, 'Repeat on every floor') : null,
                h('button', { class: 'btn small danger', id: 'dz-open-del', onclick: () => removeOpening(o.id) }, 'Remove')),
            ] : null,
          ]
          : [
            check('Windows', rule.windows, (on) => setRule(side, { windows: on }), 'dz-side-windows'),
            rule.windows ? row('Window style', ui.select(rule.windowStyle || '', [['', 'Same as the building'], ...opts('windowStyles')], (v) => setRule(side, { windowStyle: v || null }))) : null,
            rule.windows ? row('Spacing', ui.num(rule.spacing, { min: 0.8, max: 15, step: 0.1, placeholder: String(sideSpacing(d, p, side)), title: 'Metres between windows; leave it empty for the style’s own' }, (v) => setRule(side, { spacing: v ? U.clamp(v, 0.8, 15) : null })), 'm apart') : null,
            check('A door', rule.door != null, (on) => setRule(side, { door: on ? 0.5 : null }), 'dz-side-door'),
            rule.door != null ? row('Door position', door, 'left to right') : null,
            rule.door != null ? row('Door type', ui.select(rule.doorType || 'painted', B.DOOR_LIST, (v) => setRule(side, { doorType: v }, 'Change door type'), { id: 'dz-rule-door-type' })) : null,
          ]),
    ];
  }
  function settings(d) {
    const p = partOf(d, state.sec), main = p === d;
    const tab = (id, label) => h('button', { class: 'btn small' + (state.tab === id ? ' on' : ''), id: 'dz-tab-' + id, onclick: () => ((state.tab = id), render()) }, label);
    return [
      h('div', { class: 'seg dz-tabs' }, tab('building', 'Building'), tab('part', main ? 'Main part' : partName(d, p)), tab('wall', wallLabel(d, p, U.clamp(state.side, 0, p.footprint.length - 1)))),
      state.tab === 'building' ? buildingTab(d) : state.tab === 'wall' ? wallTab(d, p) : partTab(d, p),
    ];
  }

  // ---- the window ----------------------------------------------------------------------------

  function place(d) {
    T.opts.buildDesign = d.id;
    T.opts.buildMode = 'place';
    T.saveOpts();
    state.modal.close();
    T.set('building');
    ui.toast(`Click a lot to place "${d.name}", or click open ground to give it a lot of its own.`);
  }
  // Floor: [▼] [All floors / Floor n] [▲]. One floor at a time shows that floor's outlines, the
  // one under it faint, and the 3D view cut off above it; one above the top is there to add to.
  function floorBar(d) {
    if (!d) return null;
    const top = topFloor(d), f = state.floor;
    const inside = state.mode === 'inside', choices = inside ? [] : [['all', 'All floors']]; // (inside: one floor at a time, those there are)
    const low = inside ? -1 : 0; for (let i = low; i <= top + (inside ? 0 : 1); i++) choices.push([String(i), (i < 0 ? 'Basement' : 'Floor ' + (i + 1)) + (i > top ? ' (new)' : '')]);
    return h('span', { class: 'seg dz-floors', id: 'dz-floors' },
      h('button', { class: 'btn small', id: 'dz-floor-down', title: 'The floor below (Page Down)', disabled: f == null || (inside && f <= low), onclick: () => setFloor(f || inside ? f - 1 : null) }, '▼'),
      ui.select(f == null ? 'all' : String(f), choices, (v) => setFloor(v === 'all' ? null : +v), { id: 'dz-floor', title: 'Work on one floor at a time' }),
      h('button', { class: 'btn small', id: 'dz-floor-up', title: 'The floor above (Page Up)', disabled: f != null && f > top - (inside ? 1 : 0), onclick: () => setFloor(f == null ? 0 : f + 1) }, '▲'));
  }
  // (taking a box out of the page while it is typed in saves it, which asks for another drawing: done after this one)
  let drawing = false, again = false;
  function render() {
    if (drawing) { again = true; return; }
    drawing = true; try { renderOnce(); } finally { drawing = false; } if (again) { again = false; render(); }
  }
  function renderOnce() {
    if (!state.root || !state.root.isConnected) return;
    const items = D.list(DESIGNS);
    let d = items.find((i) => i.id === state.id) || items[0] || null;
    state.id = d ? d.id : null;
    if (d) {
      if (partOf(d, state.sec) === d) state.sec = '';
      state.side = U.clamp(state.side, 0, partOf(d, state.sec).footprint.length - 1);
      if (state.floor != null) {
        // a part chosen that is not on the floor shown: go to its first floor
        state.floor = Math.min(state.floor, topFloor(d) + 1);
        const p = partOf(d, state.sec);
        if (partsAt(d, state.floor).length && !onFloor(d, p, state.floor)) state.floor = levelOf(d, p);
      }
    }
    if (!state.drag) state.draft = null;
    fit();
    refreshPreview();
    const keep = state.root.querySelector('.dz-settings');
    const top = keep ? keep.scrollTop : 0;
    const p = d ? partOf(d, state.sec) : null, hand = p ? !!B.sideRule(p, state.side).openings : false;
    const shapeChips = Object.keys(SHAPES).map((name) => h('button', { class: 'chip', title: 'Replace this part’s outline with this shape', onclick: () => (Array.isArray(SHAPES[name]) ? replaceOutline(U.clone(SHAPES[name]), 'Change outline') : replaceOutline(U.clone(SHAPES[name].pts), 'Change outline', false, SHAPES[name].bulges)) }, name));
    const tab = (id, label, tip) => h('button', { class: 'btn small' + (state.mode === id ? ' on' : ''), id: 'dz-mode-' + id, title: tip, onclick: () => ((state.mode = id), (state.drawing = null), id === 'wall' && (state.tab = 'wall'), render()) }, label);
    const toolChip = (id, label, tip) => h('button', { class: 'chip' + (state.tool === id ? ' on' : ''), id: 'dz-tool-' + id, title: tip, onclick: () => ((state.tool = id), render()) }, label);
    const planTools = state.drawing
      ? [h('span', { class: 'dim' }, 'Drawing a new outline:'), h('button', { class: 'chip on', id: 'dz-finish', disabled: state.drawing.length < 3, onclick: finishDrawing }, 'Finish'), h('button', { class: 'chip', onclick: () => ((state.drawing = state.cursor = null), render()) }, 'Cancel')]
      : [h('span', { class: 'dim' }, 'Outline:'), ...shapeChips, h('button', { class: 'chip', id: 'dz-draw', title: 'Click out your own outline corner by corner', onclick: () => ((state.drawing = []), render()) }, 'Draw my own')];
    const wallTools = hand
      ? [toolChip('move', 'Move', 'Drag a door or window to move it; drag its handles to resize it'), toolChip('window', '+ Window', 'Click the wall to add a window'), toolChip('door', '+ Door', 'Click the wall to add a door of the kind picked beside this'),
        ui.select(state.doorType, B.DOOR_LIST, (v) => ((state.doorType = v), (state.tool = 'door'), render()), { id: 'dz-new-door-type', title: 'The kind of door + Door adds' })]
      : [h('button', { class: 'chip', id: 'dz-hand2', title: 'Turn this wall’s rows into separate doors and windows you can move, resize, add and remove', onclick: () => ((state.tab = 'wall'), editByHand()) }, 'Place them by hand')];
    const inside = state.mode === 'inside';
    if (!inside && state.floor < 0) state.floor = 0; if (inside) { state.floor = U.clamp(state.floor || 0, -1, d ? topRoom(d) : 0); Dz.inside.sync(); } // (always one floor, and one that is there)
    const note = inside ? Dz.inside.note() : state.drawing ? 'Click each corner in turn; click the first corner again (or Finish) to close the outline. Hold Shift for 10 cm steps.'
      : state.mode === 'wall' ? (hand ? 'Click a door or window to choose it · drag to move · drag the white handles to resize · right-click or Delete removes · arrow keys nudge · Shift for finer steps.' : 'These doors and windows follow the even rows set in the Wall tab. Press Place them by hand to move, add or remove them one by one.')
        : state.floor != null && d && !partsAt(d, state.floor).length ? 'Nothing on this floor yet: press Draw my own and click out its outline over the faint floor below to add it.'
        : (state.floor != null ? 'Changes here go from this floor up; the part is split at this floor if it starts lower. ' : '') + 'Click a wall to choose it · drag the diamond in its middle to curve it · drag a corner to move it · double-click a wall to add a corner · right-click a corner to remove it' + (p !== d ? ' · drag inside a section to slide it' : '') + '. Blue ticks are windows, red blocks are doors; the chosen wall is blue here and in 3D.';
    // one bar for choosing what to work on: a part, then one of its walls
    const parts = d ? [d, ...(d.sections || [])] : [];
    const wallChips = p ? p.footprint.map((_, i) => h('button', { class: 'chip small' + (i === state.side ? ' on' : ''), id: 'dz-side-' + i, title: r1(sideLen(p, i)) + ' m' + (p === d && i === d.frontSide ? ' · faces the street' : ''), onclick: () => choose(state.sec, i, 'wall') }, String(i + 1) + (p === d && i === d.frontSide ? ' front' : ''))) : [];
    state.root.replaceChildren(
      h('div', { class: 'lib-main' },
        inside ? Dz.inside.lineup() : h('div', { class: 'lib-list' },
          items.map((i) => h('button', { class: 'lib-item' + (d && i.id === d.id ? ' on' : ''), onclick: () => pick(i) }, i.name)),
          h('button', { class: 'btn small', id: 'dz-new', onclick: () => add() }, '+ New design')),
        d ? h('div', { class: 'dz-work' },
          h('div', { class: 'lib-head' },
            ui.text(d.name, (v) => v && upd({ name: v }, 'Rename design'), { class: 'lib-name', id: 'dz-name', spellcheck: false }),
            h('button', { class: 'btn small', onclick: () => add(d) }, 'Duplicate'),
            h('button', { class: 'btn small danger', onclick: () => remove(d) }, 'Delete')),
          inside ? null : h('div', { class: 'dz-tools dz-pick', id: 'dz-parts' },
            h('span', { class: 'dz-step' }, 'Part'),
            parts.map((q) => h('button', { class: 'chip' + (q === p ? ' on' : ''), title: q === d ? 'The main part: the one the design is placed by' : 'A section with its own outline, floors and roof', onclick: () => choose(q === d ? '' : q.id, q === d ? d.frontSide : 0, 'part') },
              partName(d, q) + ' · ' + floorRange(d, q) + (q !== d && q.on ? ' ↑' : ''))),
            h('button', { class: 'chip', id: 'dz-add-sec', title: 'Add a section with its own outline and number of floors, on top of the part chosen now. It can be set down on the ground beside it instead.', onclick: addSection }, '+ Section'),
            h('span', { class: 'dz-step' }, 'Wall'),
            wallChips),
          h('div', { class: 'dz-split' + (inside && Dz.inside.wide() ? ' dz-over' : '') },
            h('div', { class: 'dz-pane' },
              h('div', { class: 'dz-tools' }, h('span', { class: 'seg' }, tab('plan', 'Plan', 'The outlines, seen from above'), tab('wall', 'Wall', 'The chosen wall, face on: place its doors and windows'), tab('inside', 'Inside', 'What goes in it, one floor at a time: whole places, or areas you paint')), floorBar(d), h('span', { class: 'dz-gap' }), inside ? Dz.inside.tools() : state.mode === 'wall' && !state.drawing ? wallTools : planTools),
              state.canvas,
              h('div', { class: 'note' }, note)),
            inside ? Dz.inside.pane3d() : h('div', { class: 'dz-pane' }, state.host3d)))
          : h('div', { class: 'dz-work' }, h('div', { class: 'note' }, 'No designs yet. A design is a building you shape yourself: a town hall, a church, a tower block.'), h('div', null, h('button', { class: 'btn primary', onclick: () => add() }, 'Start a design'))),
        d ? h('div', { class: 'dz-settings' + (inside ? ' dz-inside' : '') }, inside ? Dz.inside.settings() : settings(d)) : null));
    const st = state.root.querySelector('.dz-settings');
    if (st) st.scrollTop = top;
    const placeBtn = document.getElementById('dz-place');
    if (placeBtn) placeBtn.disabled = !d;
    drawCanvas();
  }

  Dz.open = function (id) {
    if (id && D.get(DESIGNS, id)) state.id = id;
    const first = cur() || D.list(DESIGNS)[0];
    state.sec = '';
    state.side = first ? first.frontSide : 0;
    state.floor = null;
    state.mode = 'plan';
    if (Dz.inside) Dz.inside.reset();
    state.tab = 'part';
    state.faced = null;
    state.tool = 'move';
    state.open = state.drawing = state.draft = state.drag = state.preview = null;
    previewKey = previewPv = previewOn = null;
    state.canvas = h('canvas', { class: 'dz-canvas' });
    shell = ui.designerShell(state, {
      title: 'Building Designer', cls: 'building-designer', undoId: 'dz-undo', redoId: 'dz-redo', placeId: 'dz-place',
      note: 'Designs are saved with the map. Changes show on every placed copy.',
      afterHistory: render, escape: () => state.mode === 'inside' && Dz.inside.escape(), place: () => cur() && place(cur()), onKey, closed: () => Dz.inside && Dz.inside.close(),
      canvas: state.canvas, bindCanvas, drawCanvas, refresh: refreshPreview,
    });
    render();
    requestAnimationFrame(() => (fit(), drawCanvas()));
    shell.start((host) => MB.view3d.preview(host));
  };


  Dz.state = state;
  Dz.kit = { topFloor: topRoom, fhOf: (d) => fhOf(d, d), cur, shown, upd, render, drawCanvas, toC, toW, outlines, ways, levels, view: () => state.view };

  ui.topbarExtras.push(() => h('button', { class: 'btn', id: 'designer-btn', title: 'Design your own buildings: outline, sections, floors, roof, doors and windows', onclick: () => Dz.open() }, 'Building Designer'));
})();
