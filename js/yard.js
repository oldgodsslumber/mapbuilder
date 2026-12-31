// The yard: what you can change by hand about one building's lot. Kept on the building as
// building.yard = {drive: 'left' | 'right' | 'none', driveWidth, walk: 'none',
// door: {side: 'front' | 'left' | 'right' | 'rear', t: 0..1}, blank: [side, ...],
// doors: 'back' | 'both' | 'none' (the back and side doors), garden: n | 'none'}; anything
// left out is worked out as usual. Sides are named as seen from the street. Fences made here
// are ordinary fences (world.fences) that remember their lot.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, P = MB.poly, T = MB.tools;
  const h = U.h;
  const Y = (MB.yard = {});
  const SIDES = [['front', 'Front'], ['left', 'Left side'], ['right', 'Right side'], ['rear', 'Back']];

  // A home: a house on its own (residential, not an apartment block, not a designed building).
  // Back and side doors, automatic porches and gardens are for homes only.
  Y.isHome = function (b) {
    if (!b || !b.resolved) return false;
    // (a design is no home, unless it asks to be dressed as one of its type: homeYard, a gassho house)
    if (b.designId) { const d = MB.doc.list('designs').find((x) => x.id === b.designId); if (!d || !d.homeYard) return false; }
    const type = MB.buildings.type(b.buildingType);
    return !!type && (type.fills || []).some((f) => f.use === 'residential') && !/apartment/.test(type.id || '');
  };
  // An outline turned anticlockwise (the same array each time for the same outline, so what is
  // remembered against it, like a house's doors, is found again).
  const CCW = new WeakMap();
  Y.ccw = function (fp) {
    if (P.area(fp) >= 0) return fp;
    let c = CCW.get(fp);
    if (!c) CCW.set(fp, (c = fp.slice().reverse()));
    return c;
  };
  // Which side of the building each wall of an anticlockwise outline is, seen from the street.
  Y.sides = function (fp, fd) {
    return fp.map((p, i) => {
      const q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len;
      if (!fd) return 'side';
      const dot = nx * fd[0] + ny * fd[1];
      if (dot > 0.7) return 'front';
      if (dot < -0.7) return 'rear';
      return nx * -fd[1] + ny * fd[0] > 0 ? 'right' : 'left';
    });
  };
  // The wall a hand-placed door is on and how far along it: {i, d}, or null to leave it be.
  Y.door = function (b, fp) {
    if (b.resolved && b.resolved.industry) return industryDoor(b, fp); // (its front door as planned: js/industry-plan.js)
    const dr = b.yard && b.yard.door, r = b.resolved;
    if (!dr && r && r.frontDir) {
      // a house built in pairs (type.semi, type.garageUnder): its front door toward the end away
      // from its partner, so the two doors stand apart and the shared wall (or the garages) between
      const pf = pairFront(b, fp);
      if (pf) return { i: pf.i, d: pf.atStart ? pf.len - pf.door : pf.door, pair: true };
    }
    if (!dr && r && r.frontDir) {
      // a skinny house over a car bay (Y.carportUnder): the door in the middle of the wall beside
      // the bay, never in it
      const cp = Y.carportUnder(b, fp);
      if (cp) return { i: cp.i, d: cp.s0 < 0.5 ? (cp.s1 + cp.len) / 2 : cp.s0 / 2, bay: true };
    }
    const fixed = r && (r.bowDoor || (r.carriageway && r.carriageway.door));
    if (!dr && r && r.frontDir && fixed) {
      // a bowfront's door, on the flat half of the front beside the bay (buildings.js r.bowDoor); a
      // courtyard house's, clear of its carriageway's gates (r.carriageway.door)
      const sides = Y.sides(fp, r.frontDir);
      let best = null;
      for (let i = 0; i < fp.length; i++) {
        if (sides[i] !== 'front') continue;
        const p = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 2.2) continue;
        const d = ((fixed[0] - p[0]) * (q[0] - p[0]) + (fixed[1] - p[1]) * (q[1] - p[1])) / len;
        const off = Math.abs(((fixed[0] - p[0]) * (q[1] - p[1]) - (fixed[1] - p[1]) * (q[0] - p[0])) / len);
        if (d > 0.6 && d < len - 0.6 && (!best || off < best.off)) best = { i, d, off };
      }
      if (best && best.off < 0.5) return { i: best.i, d: best.d };
    }
    if (!dr || !r || !r.frontDir) return null;
    const sides = Y.sides(fp, r.frontDir);
    let best = -1, bl = 2.2;
    for (let i = 0; i < fp.length; i++) {
      const q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - fp[i][0], q[1] - fp[i][1]);
      if (sides[i] === dr.side && len > bl) {
        best = i;
        bl = len;
      }
    }
    if (best < 0) return null;
    return { i: best, d: U.clamp((dr.t == null ? 0.5 : dr.t) * bl, 0.9, bl - 0.9) };
  };
  // A paired house's front (Y.door, Y.garageUnder): its front wall i (of fp) and len, atStart
  // (the partner lies at the wall's start, fp[i]; else at its end), and door: how far the front door
  // stands from the end away from the partner. Null if it isn't a paired type or has no partner.
  function pairFront(b, fp) {
    const B = MB.buildings, type = B.type(b.buildingType), r = b.resolved;
    if (!type || !(type.semi || type.garageUnder) || !r.frontDir) return null;
    const lot = b.lot && D.get('lots', b.lot), side = lot ? B.pairSide(lot) : 0, f = lot && B.frontFrame(lot);
    if (!side || !f) return null;
    const sides = Y.sides(fp, r.frontDir);
    let i = -1, len = 0;
    for (let k = 0; k < fp.length; k++) {
      const q = fp[(k + 1) % fp.length], l = Math.hypot(q[0] - fp[k][0], q[1] - fp[k][1]);
      if (sides[k] === 'front' && l > len) {
        i = k;
        len = l;
      }
    }
    if (i < 0 || len < 4) return null;
    const p = fp[i], q = fp[(i + 1) % fp.length];
    // the wall runs with the lot's u, or against it; the partner is at its far end when they agree
    const withU = (q[0] - p[0]) * f.u[0] + (q[1] - p[1]) * f.u[1] > 0, atEnd = withU === side > 0;
    return { i, len, atStart: !atEnd, door: Math.min(1.25, len * 0.2) };
  }
  // A garage under a paired row house (type.garageUnder): its door on the front wall at the
  // partner's end, so two garages stand side by side behind one apron. {i, s0, s1} along wall i of
  // fp, or null.
  Y.garageUnder = function (b, fp) {
    const pf = pairFront(b, fp);
    if (!pf) return null;
    const w = Math.min(2.7, pf.len - 3.2);
    if (w < 2.3) return null;
    return pf.atStart ? { i: pf.i, s0: 0.15, s1: 0.15 + w } : { i: pf.i, s0: pf.len - 0.15 - w, s1: pf.len - 0.15 };
  };
  // A car bay cut under the first floor of a skinny house (type.carportUnder, Tokyo): open to the
  // street, no door, at one end of the front wall (seeded). {i, s0, s1} along wall i of fp, or null.
  // (worked out on the outline turned anticlockwise, whichever way fp runs; a and c are the bay's
  // ends on the ground and n its outward normal, so every caller puts it in the same place)
  Y.carportUnder = function (b, fp0) {
    const B = MB.buildings, type = B.type(b.buildingType), r = b.resolved;
    if (!type || !(type.carportUnder || type.tuckUnder) || !r || !r.frontDir || !fp0 || fp0.length < 3) return null;
    const fp = Y.ccw(fp0);
    const sides = Y.sides(fp, r.frontDir);
    let i = -1, len = 0;
    for (let k = 0; k < fp.length; k++) {
      const q = fp[(k + 1) % fp.length], l = Math.hypot(q[0] - fp[k][0], q[1] - fp[k][1]);
      if (sides[k] === 'front' && l > len) (i = k), (len = l);
    }
    // (the rest of the wall, at least 1.9 m, takes the front door and its steps: Y.door)
    // (an LA dingbat, type.tuckUnder: a row of bays the width of the front, 2.7 m each, beside a
    // strip of wall for the stair and the door)
    const tuck = !!type.tuckUnder, bays = tuck ? Math.max(1, Math.floor((len - 2.2) / 2.7)) : 1;
    const w = tuck ? bays * 2.7 : Math.min(2.8, len - 2.3);
    if (i < 0 || w < 2.4 || len - w < 1.9) return null;
    const s0 = (b.seed >>> 0) % 2 ? 0.2 : len - 0.2 - w, s1 = s0 + w;
    const p = fp[i], q = fp[(i + 1) % fp.length], tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len;
    return { a: [p[0] + tx * s0, p[1] + ty * s0], c: [p[0] + tx * s1, p[1] + ty * s1], nx: ty, ny: -tx, w, i, s0, s1, len, bays, tuck };
  };
  // A house's other ways out: a back door onto the yard and, on some houses, a side door near the
  // back corner (the kitchen door by the drive). [{i, d, side: 'rear' | 'left' | 'right', glass}],
  // i the wall of the anticlockwise outline fp, d how far along it. The same every time for a
  // house (seeded), so the garden can lay its patio out at the back door. b.yard.doors: null
  // (automatic) | 'back' (back door only) | 'both' (back and side) | 'none'.
  const HOME_DOORS = new WeakMap();
  // Every flight of steps a building draws, as zones on the map: [{x, y, nx, ny, hw, reach}], out
  // from the door (view3d liftedDoors: a landing and a tread per 0.18 m of the floor's lift, up to
  // 1.2 m either side of a double door), from the back and side doors added here, and from each
  // porch's edge (its deck height on top of the floor's lift). Gardens and yard trees keep off them.
  Y.stepZones = function (b) {
    const out = [], V3 = MB.view3d;
    if (!b || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) return out;
    const lift = V3 && V3.foundLift ? V3.foundLift(b) : 0.5, dreach = 0.75 + 0.3 * Math.round((lift + 0.15) / 0.18);
    for (const d of V3 && V3.doors ? V3.doors(b) : []) out.push({ x: d.x, y: d.y, nx: d.nx, ny: d.ny, hw: 1.35, reach: dreach });
    const bb = Y.built ? Y.built(b) : b, cfp = Y.ccw(bb.resolved.footprint);
    // a house built as a main part and wings (buildings.js r.massing; a split-level's two halves):
    // each wing draws its own doors and steps, up from its own floor (view3d addBuilding sections)
    // (and a detached part's, standing on its own ground with no foundation: a townhome row's homes,
    // buildings.js homesComplex, each with its own door and steps)
    for (const sct of bb.resolved.sections || []) {
      if (!sct.footprint || sct.footprint.length < 3 || !V3 || !V3.doors) continue;
      const wing = { id: b.id, seed: b.seed, buildingType: b.buildingType, _sec: true, resolved: Object.assign({}, bb.resolved, sct, { sections: null, massing: null, features: sct.features || [] }) };
      const wr = 0.75 + 0.3 * Math.round(((sct.detached ? 0.08 : lift) + (sct.z || 0) + 0.15) / 0.18);
      for (const d of V3.doors(wing)) out.push({ x: d.x, y: d.y, nx: d.nx, ny: d.ny, hw: 1.35, reach: wr });
    }
    for (const xd of Y.extraDoors(b, cfp)) {
      const p0 = cfp[xd.i], p1 = cfp[(xd.i + 1) % cfp.length], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, tx = (p1[0] - p0[0]) / len, ty = (p1[1] - p0[1]) / len;
      out.push({ x: p0[0] + tx * xd.d, y: p0[1] + ty * xd.d, nx: ty, ny: -tx, hw: 1.0, reach: dreach }); // (out of a counter-clockwise wall)
    }
    const ex = Y.extras(b);
    for (const st of ex ? ex.steps : []) out.push({ x: st.x, y: st.y, nx: st.nx, ny: st.ny, hw: st.hw + 0.1, reach: 0.3 + 0.3 * Math.round((lift + (st.z || 0)) / 0.18) });
    return out;
  };
  // A walk-in shop's back door (its ground floor one of B.WALKIN, the rooms js/interiors-live.js
  // walks into): a steel door on its longest back wall near one end, drawn with the building (the
  // windows give way) and the interior's own back exit (js/interiors.js plans its back rooms round
  // it). Not on a row of shops, a designed building, or a front wider than one room's 20 m.
  // Y.storeRoll(b, fp): the roll ({i: fp's wall, d: m along it} or null), made once when the building
  // is generated and kept in b.interior.back (js/buildings.js B.rollInterior); Y.storeDoor(b, fp) the
  // door drawn: the kept one while it still stands on a back wall, else rolled again.
  Y.storeRoll = function (b, fp, where) {
    const r = b.resolved, B = MB.buildings;
    if (!r || !r.frontDir || !fp || fp.length < 3 || b.designId || (r.shops && r.shops.length > 1) || !B.WALKIN) return null;
    if (Y.isHome(b)) return null; // (a shop with a home over it: the house's own doors, Y.extraDoors)
    const type = B.type(b.buildingType) || {}, fh = r.floorHeight || type.floorHeight || 3.6;
    if (B.WALKIN.includes(Math.floor(B.roomUser(b, r, type, fh).ground()))) {
      const sides = Y.sides(fp, r.frontDir), spot = Y.door(b, fp);
      const L = (i) => { const q = fp[(i + 1) % fp.length]; return Math.hypot(q[0] - fp[i][0], q[1] - fp[i][1]); };
      let back = -1;
      for (let i = 0; i < fp.length; i++) if (sides[i] === 'rear' && L(i) >= 3.0 && !(spot && spot.i === i) && (back < 0 || L(i) > L(back))) back = i;
      const frontLen = spot ? L(spot.i) : 0;
      if (back >= 0 && frontLen <= 20.4) {
        const rng = U.mulberry32(B.hash('backdoor|' + b.seed)), len = L(back), lo = rng() < 0.5, roll = rng() * 0.5, inset = B.character(type) === 'pharmacy' && len > 11 ? 4.2 + roll : 0.95 + roll; // (a pharmacy's clear of its corners: the dispensary is in the one by the drive-through)
        // (where = 'lo' | 'hi' | 'mid': set by hand, B.applyPick: near the wall's start, its end, or its middle)
        // (clear of the strip the stair up stands in)
        const s = r.stair, a = s && s.x > len / 2 ? len - s.x : 0, c = s && s.x <= len / 2 ? len - s.x - s.w : len;
        if (where === 'mid') return { i: back, d: +((a + c) / 2).toFixed(3) };
        const atLo = where ? where === 'lo' : lo;
        return { i: back, d: +U.clamp(atLo ? a + inset : c - inset, a + 0.9, c - 0.9).toFixed(3) };
      }
    }
    return null;
  };
  // (a kept door still on a back wall of fp at least 3 m long, 0.9 m in from its ends)
  Y.storeFits = function (b, fp, k) {
    if (!k || !b.resolved || !b.resolved.frontDir || !fp || k.i >= fp.length) return false;
    const q = fp[(k.i + 1) % fp.length], len = Math.hypot(q[0] - fp[k.i][0], q[1] - fp[k.i][1]);
    const s = b.resolved.stair, u = len - k.d;
    if (s && !(b.resolved.shops && b.resolved.shops.length > 1) && u > s.x - 0.6 && u < s.x + s.w + 0.6) return false;
    return len >= 3.0 && k.d >= 0.9 - 1e-6 && k.d <= len - 0.9 + 1e-6 && Y.sides(fp, b.resolved.frontDir)[k.i] === 'rear';
  };
  // A building's front door on an anticlockwise outline fp: {i, d} (the hand-placed one, Y.door; else
  // the middle of the wall that faces the street most squarely, the longest of those, as view3d draws it)
  Y.frontDoor = function (b, fp) {
    // (a works': the office's door beside its big doors, js/works-plan.js)
    const wd = b.resolved && b.resolved.lot && b.resolved.lot.works && b.resolved.lot.doorAt;
    if (wd && fp && fp.length > 2) {
      let near = null;
      for (let i = 0; i < fp.length; i++) {
        const p = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = ((wd[0] - p[0]) * (q[0] - p[0]) + (wd[1] - p[1]) * (q[1] - p[1])) / len, off = Math.abs((wd[0] - p[0]) * (q[1] - p[1]) - (wd[1] - p[1]) * (q[0] - p[0])) / len;
        if (d > 0 && d < len && (!near || off < near.off)) near = { i, d, off };
      }
      if (near && near.off < 0.5) return { i: near.i, d: near.d };
    }
    const spot = Y.door(b, fp), fd = b.resolved && b.resolved.frontDir;
    if (spot) return { i: spot.i, d: spot.d };
    if (!fd || !fp || fp.length < 3) return null;
    let best = -1, bd = 0.5, bl = 0;
    for (let i = 0; i < fp.length; i++) {
      const p = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 2.2) continue;
      const dot = ((q[1] - p[1]) / len) * fd[0] - ((q[0] - p[0]) / len) * fd[1];
      if (dot > bd + 0.01 || (best >= 0 && dot > bd - 0.01 && len > bl)) { best = i; bd = Math.max(bd, dot); bl = len; }
    }
    return best < 0 ? null : { i: best, d: bl / 2 };
  };
  // A row of shops (r.shops, two or more) whose ground floor is walked into: a steel back door for each
  // shop, on the longest back wall, near one end of that shop's share of it (each its own roll). The
  // room built behind the front (js/interiors.js fromBuilding) takes the one inside its own span.
  Y.rowDoors = function (b, fp) {
    const r = b.resolved, B = MB.buildings;
    if (!r || !r.frontDir || !r.shops || r.shops.length < 2 || b.designId || !B.WALKIN || Y.isHome(b)) return [];
    const type = B.type(b.buildingType) || {}, fh = r.floorHeight || type.floorHeight || 3.6;
    if (!B.WALKIN.includes(Math.floor(B.roomUser(b, r, type, fh).ground()))) return [];
    const sides = Y.sides(fp, r.frontDir), L = (i) => { const q = fp[(i + 1) % fp.length]; return Math.hypot(q[0] - fp[i][0], q[1] - fp[i][1]); };
    let back = -1;
    for (let i = 0; i < fp.length; i++) if (sides[i] === 'rear' && L(i) >= 3.0 && (back < 0 || L(i) > L(back))) back = i;
    if (back < 0) return [];
    // (the back wall runs the other way: its k-th shop from this end is the front's last but k)
    const n = r.shops.length, len = L(back), out = [], spans = r.stair || r.spans ? B.shopSpans(r, len).map(([a, c]) => [len - c, len - a]).reverse() : null;
    if (len / n < 2.2) return [];
    for (let k = 0; k < n; k++) {
      const rng = U.mulberry32(B.hash('backdoor|' + b.seed + '|' + k)), lo = rng() < 0.5, inset = 0.95 + rng() * 0.5, a = spans ? spans[k][0] : (k * len) / n, uw = spans ? spans[k][1] - a : len / n;
      out.push({ i: back, d: +(a + U.clamp(lo ? inset : uw - inset, 0.9, uw - 0.9)).toFixed(3), side: 'rear', glass: false, store: true });
    }
    return out;
  };
  const STORE_DOORS = new WeakMap();
  Y.storeDoor = function (b, fp) {
    if (!fp || fp.length < 3) return [];
    const memo = STORE_DOORS.get(fp), iv = b.interior;
    if (memo && memo.seed === b.seed && memo.type === b.buildingType && memo.iv === iv) return memo.out;
    // (the building's roll, b.interior: its door, or none; a building rolled before doors were (or none
    // at all): rolled here, the same every time)
    const kept = iv && iv.use != null ? iv.back : undefined;
    const k = kept === undefined ? Y.storeRoll(b, fp) : kept && Y.storeFits(b, fp, kept) ? kept : kept ? Y.storeRoll(b, fp) : null;
    const out = k ? [{ i: k.i, d: k.d, side: 'rear', glass: false, store: true }] : Y.rowDoors(b, fp);
    STORE_DOORS.set(fp, { seed: b.seed, type: b.buildingType, iv, out });
    return out;
  };
  const industryDoor = (b, fp) => {
    const p = b.resolved.industry, d = p.floors[0].doors.find((q) => q.kind === 'front') || p.floors[0].doors.find((q) => q.leads[1] === 'out'), lot = MB.doc.get('lots', b.lot); if (!d || !lot) return null;
    const at = MB.buildings.frontFrame(lot).world(d.at[0], d.at[1]); for (let i = 0; i < fp.length; i++) { const p0 = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p0[0], q[1] - p0[1]) || 1, t = ((at[0] - p0[0]) * (q[0] - p0[0]) + (at[1] - p0[1]) * (q[1] - p0[1])) / len, off = Math.abs((at[0] - p0[0]) * (q[1] - p0[1]) - (at[1] - p0[1]) * (q[0] - p0[0])) / len; if (off < 0.15 && t > 0.2 && t < len - 0.2) return { i, d: t }; }
    return null;
  };
  Y.extraDoors = function (b, fp) {
    if (b.resolved && b.resolved.industry) return [];
    const r = b.resolved, B = MB.buildings;
    const flats = !!(b.homePlan && !b.designId && MB.flatGrounds && MB.flatGrounds.takes(MB.buildings.type(b.buildingType))); // (a way out to the shared ground behind)
    if (!Y.isHome(b) && !flats) return Y.storeDoor(b, fp);
    if (!r.frontDir || !fp || fp.length < 3) return [];
    const type = B.type(b.buildingType);
    const mode = (b.yard && b.yard.doors) || 'auto';
    if (mode === 'none') return [];
    const memo = HOME_DOORS.get(fp);
    if (memo && memo.yard === b.yard) return memo.out;
    const sides = Y.sides(fp, r.frontDir), spot = Y.door(b, fp), out = [];
    const rng = U.mulberry32(B.hash('doors|' + b.seed));
    const L = (i) => { const q = fp[(i + 1) % fp.length]; return Math.hypot(q[0] - fp[i][0], q[1] - fp[i][1]); };
    const busy = (i) => spot && spot.i === i;
    // the back door: on the longest back wall, off its middle a little (the kitchen end)
    let back = -1;
    for (let i = 0; i < fp.length; i++) if (sides[i] === 'rear' && L(i) >= 2.6 && !busy(i) && (back < 0 || L(i) > L(back))) back = i;
    // (every roll is made whatever the mode, so choosing one never moves the other door)
    const glassy = rng() < 0.55, offRoll = rng(), sideRoll = rng();
    if (back >= 0) {
      const len = L(back), off = (offRoll - 0.5) * Math.min(len - 2.2, len * 0.5);
      out.push({ i: back, d: U.clamp(len / 2 + off, 0.9, len - 0.9), side: 'rear', glass: glassy && !flats });
    }
    // a side door near the back corner, on some houses (never through a shared party wall)
    const party = !!(type.setbacks && type.setbacks.side === 0);
    const wantSide = mode === 'both' || (mode === 'auto' && sideRoll < 0.4);
    if (!party && wantSide) {
      const cands = [];
      for (let i = 0; i < fp.length; i++) if ((sides[i] === 'left' || sides[i] === 'right') && L(i) >= 3.4 && !busy(i)) cands.push(i);
      if (cands.length) {
        const i = cands[Math.floor(rng() * cands.length)], len = L(i), p = fp[i], q = fp[(i + 1) % fp.length];
        // which end of the wall is further back from the street
        const fd = r.frontDir, backEnd = p[0] * fd[0] + p[1] * fd[1] < q[0] * fd[0] + q[1] * fd[1] ? 0 : 1;
        const inset = 1.0 + rng() * 0.9, d = backEnd === 0 ? inset : len - inset;
        out.push({ i, d: U.clamp(d, 0.9, len - 0.9), side: sides[i], glass: rng() < 0.4 });
      }
    }
    HOME_DOORS.set(fp, { yard: b.yard, out });
    return out;
  };
  const set = (b, patch, label) => D.transact(label, () => {
    const yard = Object.assign({}, b.yard || {}, patch);
    for (const k of Object.keys(yard)) if (yard[k] == null || (Array.isArray(yard[k]) && !yard[k].length)) delete yard[k];
    D.update('buildings', b.id, { yard: Object.keys(yard).length ? yard : null });
  });

  // ---- fencing a lot -----------------------------------------------------------------------

  // The lot line as a fence run. 'sides': every side but the street front. 'back': from the
  // front of the house round the back, closed against the house's front corners.
  Y.fenceLine = function (b, mode) {
    const lot = D.get('lots', b.lot), r = b.resolved;
    if (!lot || !lot.polygon || lot.polygon.length < 3) return null;
    const ring = lot.polygon, n = ring.length;
    if (mode === 'back' && r && r.frontDir && r.footprint && r.footprint.length > 2) {
      const fd = r.frontDir, face = Math.max(...r.footprint.map((p) => p[0] * fd[0] + p[1] * fd[1])) - 0.4;
      const depth = (p) => p[0] * fd[0] + p[1] * fd[1] - face; // > 0: in front of the house
      // start from a corner in front of the house, so the kept run is one piece
      let s = ring.findIndex((p) => depth(p) > 0);
      if (s < 0) return [...ring.map((p) => p.slice()), ring[0].slice()];
      const pts = [];
      for (let k = 0; k < n; k++) {
        const a = ring[(s + k) % n], c = ring[(s + k + 1) % n], da = depth(a), dc = depth(c);
        if (da <= 0) pts.push(a.slice());
        if ((da > 0) !== (dc > 0)) {
          const t = da / (da - dc);
          pts.push([U.r2(a[0] + (c[0] - a[0]) * t), U.r2(a[1] + (c[1] - a[1]) * t)]);
        }
      }
      if (pts.length < 2) return null;
      // close each end against the nearest front corner of the house
      const fronts = r.footprint.filter((p) => depth(p) > -0.9);
      const near = (q) => fronts.slice().sort((u, v) => Math.hypot(u[0] - q[0], u[1] - q[1]) - Math.hypot(v[0] - q[0], v[1] - q[1]))[0];
      const a0 = near(pts[0]), a1 = near(pts[pts.length - 1]);
      return [...(a0 ? [[U.r2(a0[0]), U.r2(a0[1])]] : []), ...pts, ...(a1 ? [[U.r2(a1[0]), U.r2(a1[1])]] : [])];
    }
    // every side but the front: find the lot edge that is the street front and leave it out
    const f = lot.front;
    if (f && f.length > 1) {
      const mid = [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2];
      let bi = -1, bd = 1.5;
      for (let i = 0; i < n; i++) {
        const a = ring[i], c = ring[(i + 1) % n], l2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 || 1;
        const t = U.clamp(((mid[0] - a[0]) * (c[0] - a[0]) + (mid[1] - a[1]) * (c[1] - a[1])) / l2, 0, 1);
        const d = Math.hypot(a[0] + (c[0] - a[0]) * t - mid[0], a[1] + (c[1] - a[1]) * t - mid[1]);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
      if (bi >= 0) {
        const pts = [];
        for (let k = 1; k <= n; k++) pts.push(ring[(bi + k) % n].slice());
        return pts;
      }
    }
    return [...ring.map((p) => p.slice()), ring[0].slice()];
  };
  Y.fences = (b) => D.list('fences').filter((f) => f.lot && f.lot === b.lot);
  Y.fence = function (b, mode) {
    const pts = mode === 'none' ? null : Y.fenceLine(b, mode);
    if (mode !== 'none' && !pts) return MB.ui.toast('This lot has no outline to fence.');
    D.transact(mode === 'none' ? 'Remove lot fence' : 'Fence lot', () => {
      for (const f of Y.fences(b)) D.remove('fences', f.id);
      if (pts) D.add('fences', { id: D.uid('fe', 'fences'), points: pts, style: MB.fences.type({ style: T.opts.fenceStyle }).id, lot: b.lot });
    });
  };

  // ---- porches, awnings and car parks ------------------------------------------------------

  Y.AWNINGS = [['#8a2f2a', 'Red'], ['#2f5d3f', 'Green'], ['#27405f', 'Navy'], ['#26282b', 'Black'], ['#c9b48a', 'Tan'], ['#e9e6dc', 'White']];
  // What the yard adds to a building, for the map and the 3D view alike:
  //   boxes:   [{x, y, z0, z1, hx, hy, ang, color, ground, footing}] z above the building's floor,
  //            or above the ground where it stands when `ground` is set; with `footing` (a porch
  //            deck) z0 is ignored and the box is built up from the lowest ground under it to z1;
  //            hx runs along `ang`; color is 'trim', 'roof', 'wall', 'deck' or a hex colour
  //   awnings: [{a, b, nx, ny, depth, top, low, color}] a sloping sheet out from the wall a-b
  //   doors:   [{x, y, z, w, h, nx, ny, ground}] a garage door
  //   outlines: [{kind, polygon}] for the map
  // Porches: chosen in the yard options, or worked out for a house. A house that the style
  // library gives a porch (the 'porch' feature) gets one at its front door, in a kind that suits
  // it; some houses get a landing, an open deck or a little roofed porch at the back door too.
  // y.porch / y.backPorch: null (automatic) | 'none' | 'stoop' | 'door' | 'full' (front only) |
  // 'deck' (back only: no roof, a guard rail) | 'stack' (back only: Chicago's porch on every floor
  // and its stair, type.backPorches 'stacked'). -> {front, back, rear (the back door), roomy}
  Y.porches = function (b) {
    b = Y.built(b);
    const y = b.yard || {}, r = b.resolved, out = { front: null, back: null };
    if (!r || !r.footprint) return out;
    const B = MB.buildings, type = B.type(b.buildingType);
    // (automatic porches only on homes of up to three floors)
    const house = Y.isHome(b) && !!r.frontDir && r.floors <= 3;
    // a business that asks for porches (type.porchKinds: an inn, a general store) gets a front one
    // (and one whose porches are all stoops, at any height: B.stoopsOnly)
    const porched = house || (!!type && Array.isArray(type.porchKinds) && !!r.frontDir && (r.floors <= 3 || MB.buildings.stoopsOnly(type)));
    const rng = B.rng(b.seed | 0, 'porches');
    const pickW = (pairs) => { let t = rng() * pairs.reduce((s2, q) => s2 + q[1], 0); for (const q of pairs) if ((t -= q[1]) <= 0) return q[0]; return pairs[pairs.length - 1][0]; };
    const colonial = r.biome === 'northeast-colonial', grand = !!type && (type.id === 'mansion' || !!type.grand);
    // (a pack whose yards are Japanese, biome.garden 'japanese': no porches of its own, front or
    // back; one chosen by hand still stands)
    const pk = r.biome && B.biome(r.biome), jpYard = !!(pk && pk.garden === 'japanese');
    if (y.porch && y.porch !== 'none') out.front = y.porch;
    else if (!y.porch && porched && !jpYard && (r.features || []).includes('porch'))
      out.front = type && Array.isArray(type.porchKinds) ? pickW(type.porchKinds) : colonial ? pickW([['stoop', 6], ['door', 4]]) : grand ? pickW([['door', 3], ['full', 2]]) : pickW([['door', 45], ['full', 35], ['stoop', 20]]);
    // (under a bracketed front overhang only steps: feature 'front-overhang')
    if (!y.porch && out.front && out.front !== 'stoop' && (r.features || []).includes('front-overhang')) out.front = 'stoop';
    // a shop in a narrow row building gets steps, not a railed porch across its shop windows (js/storefront-rules.js)
    if (!y.porch && out.front === 'door' && r.trade && MB.storefrontRules && MB.storefrontRules.applies(b)) { const fp = r.footprint, xs = fp.map((p) => p[0] * r.frontDir[1] - p[1] * r.frontDir[0]); if (Math.max(...xs) - Math.min(...xs) < 9) out.front = 'stoop'; }
    const rear = house ? (Y.extraDoors(b, Y.ccw(r.footprint)).find((x) => x.side === 'rear') || null) : null;
    // a roomy property (an estate's lot, a mansion) gets a bigger deck, and gets one more often
    const lot = b.lot && D.get('lots', b.lot);
    out.roomy = !!grand || (!!lot && !!lot.polygon && Math.abs(P.area(lot.polygon)) >= 1400);
    const roll = rng();
    if (y.backPorch && y.backPorch !== 'none') out.back = rear ? (y.backPorch === 'full' ? 'door' : y.backPorch === 'stack' && r.floors < 2 ? 'deck' : y.backPorch) : null;
    else if (!y.backPorch && rear && !jpYard && type && type.backPorches === 'stacked' && r.floors >= 2 && roll < (type.backPorchShare != null ? type.backPorchShare : 0.8)) out.back = 'stack';
    else if (!y.backPorch && rear && !jpYard && !(type && type.backPorches === 'none')) { // (a Japanese house: no back deck or porch, type.backPorches 'none')
      const [deck, door, stoop] = out.roomy ? [0.55, 0.67, 0.82] : [0.25, 0.37, 0.62];
      out.back = roll < deck ? 'deck' : roll < door ? 'door' : roll < stoop ? 'stoop' : null;
    }
    // (flats: the ground behind is everybody's, js/flat-grounds.js, so steps down to it and no railed deck)
    if (!y.backPorch && b.homePlan && (out.back === 'deck' || out.back === 'door') && MB.flatGrounds && MB.flatGrounds.takes(type)) out.back = type.foundation === 0 ? null : 'stoop';
    out.rear = rear;
    return out;
  };
  // How far each kind of porch reaches out from its wall (an open deck: 3-3.6 m, 4-5 m on a roomy lot).
  Y.PORCH_DEPTH = { stoop: 1.2, door: 2.2, full: 2.4, deck: 3.4, boardwalk: 3.0, stack: 2.4 };
  // Worked out once per building until anything in the map changes (the map draws it every frame,
  // and the garden and the 3D view ask for it too). Read only: the result is shared.
  let extrasVersion = 0;
  D.on('load', () => extrasVersion++);
  D.on('op', (op) => {
    if (/^roads\.|^lots$|^styleLibrary\./.test(op.path)) extrasVersion++; // a building's own edits show in its resolved/yard
  });
  const EXTRAS = new WeakMap();
  // A house in a main part and lower wings (buildings.js r.massing) is built in 3D as its main part
  // with the wings as sections (view3d addBuilding), so its doors, porches and steps stand on the main
  // part's walls. Everything here works on that view, or the garden lays a deck's furniture where no
  // deck is built (it floated at floor height) and the deck's own stairs miss the house.
  const BUILT = new WeakMap();
  Y.built = function (b) {
    const r = b && b.resolved;
    if (!r || !r.massing || b._sec || b._mass) return b;
    const c = BUILT.get(b);
    if (c && c.resolved === r && c.yard === b.yard) return c.view;
    const m = r.massing, view = Object.assign({}, b, { _mass: true, _of: b, resolved: Object.assign({}, r, m.main, { massing: null, sections: m.wings }) });
    BUILT.set(b, { resolved: r, yard: b.yard, view });
    return view;
  };
  Y.extras = function (b) {
    b = b._of || b;
    const c = EXTRAS.get(b);
    if (c && c.version === extrasVersion && c.resolved === b.resolved && c.yard === b.yard) return c.value;
    const work = () => makeExtras(Y.built(b)), value = MB.lotBake ? MB.lotBake.hold(b, 'extras', work) : work(); // (as saved with the map: js/lot-bake.js)
    EXTRAS.set(b, { version: extrasVersion, resolved: b.resolved, yard: b.yard, value });
    return value;
  };
  function makeExtras(b) {
    const y = b.yard || {}, r = b.resolved;
    if (!r || !r.footprint) return null;
    const pr = Y.porches(b), type = MB.buildings.type(b.buildingType);
    if (!(pr.front || pr.back || y.awning || y.carport)) return null;
    // steps: [{x, y, nx, ny, hw, z, open}] down from z (above the floor) to the ground, out along
    //        (nx, ny); `open` (an open deck's) are wooden stairs when they climb high
    // covers: [{x, y}] doors a porch stands at (they get no steps of their own)
    // roofs: [{pts: [4 corners: wall left, wall right, front right, front left], hi, lo}] a sloped
    //   porch roof, its underside hi above the floor at the wall and lo at the front edge
    // porchAreas: [{a, tx, ty, nx, ny, c, W, dp, d, style, front, deckTop}] for the garden (furniture)
    const out = { boxes: [], beams: [], awnings: [], doors: [], outlines: [], steps: [], covers: [], roofs: [], porchAreas: [] };
    const fh = r.floorHeight || 3;
    const fp = Y.ccw(r.footprint);
    // the wall a door stands on, and where along it
    const wallAt = (dx, dy) => {
      let wall = null;
      for (let i = 0; i < fp.length; i++) {
        const a = fp[i], c = fp[(i + 1) % fp.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (len < 1) continue;
        const tx = (c[0] - a[0]) / len, ty = (c[1] - a[1]) / len, d = (dx - a[0]) * tx + (dy - a[1]) * ty;
        const off = Math.abs((dx - a[0]) * ty - (dy - a[1]) * tx);
        if (off < 0.08 && d > -0.05 && d < len + 0.05 && (!wall || off < wall.off)) wall = { a, len, tx, ty, d, off };
      }
      return wall;
    };
    // a porch on wall w at door distance d: a deck built up from the ground to just under the floor,
    // steps down off its front, and (unless a stoop) posts, a rail and a roof
    const porch = (w, style, front) => {
      const { a, len, tx, ty, d } = w, nx = ty, ny = -tx, ang = Math.atan2(ty, tx);
      const at = (s2, o) => [a[0] + tx * s2 + nx * o, a[1] + ty * s2 + ny * o];
      const box = (s2, o, hx, hy, z0, z1, color, footing, down) => {
        const p = at(s2, o);
        out.boxes.push({ x: p[0], y: p[1], z0, z1, hx, hy, ang, color, footing: !!footing, down: !!down });
      };
      // a sloped member (a stair's stringer or handrail) from one point to another, w wide, h deep
      const beam = (s0, o0, z0, s1, o1, z1, w, h, color) => out.beams.push({ a: [...at(s0, o0), z0], b: [...at(s1, o1), z1], w, h, color });
      if (style === 'boardwalk') {
        // a Western covered boardwalk: plank floor the width of the front, wall to wall so it runs
        // on into the next store's, rough timber posts at its edge carrying a plain shed roof
        const dpb = Y.PORCH_DEPTH.boardwalk, deckTop = 0.22, // (raised off the street, a step up: at -0.05 it sank under the yard's grass)
          plank = '#8a7058', timber = '#6a5341';
        // (REGION_PACK_GUIDE.md 7/8b: a sill under it, then single planks with a gap between)
        box(len / 2, dpb / 2, len / 2, dpb / 2, 0, deckTop - 0.035, timber, true);
        { const nb = Math.max(4, Math.round(dpb / 0.16)), bw = dpb / nb;
          for (let i = 0; i < nb; i++) box(len / 2, bw * (i + 0.5), len / 2, bw / 2 - 0.007, deckTop - 0.035, deckTop, i % 3 === 1 ? '#80664f' : plank); }
        box(len / 2, dpb + 0.015, len / 2, 0.02, deckTop - 0.24, deckTop - 0.01, timber); // the fascia plank
        const sp = at(d, dpb);
        out.steps.push({ x: sp[0], y: sp[1], nx, ny, hw: 0.9, z: deckTop });
        const dpnt = at(d, 0);
        out.covers.push({ x: dpnt[0], y: dpnt[1] });
        out.outlines.push({ kind: 'porch', polygon: [at(0, 0), at(len, 0), at(len, dpb), at(0, dpb)] });
        out.porchAreas.push({ a, tx, ty, nx, ny, c: len / 2, W: len, dp: dpb, d, style, front: !!front, deckTop, area: null });
        const top = Math.min(3.2, fh - 0.25), n = Math.max(2, Math.round(len / 3.2) + 1);
        for (let i = 0; i < n; i++) {
          const s2 = 0.12 + ((len - 0.24) * i) / (n - 1);
          if (Math.abs(s2 - d) < 1) continue; // never a post in front of the door
          box(s2, dpb - 0.14, 0.1, 0.1, deckTop, top - 0.2, timber); out.boxes[out.boxes.length - 1].pole = true; // a peeled log
          for (const sg of [-1, 1]) { // knee braces up to the beam, either side
            const e = s2 + sg * 0.55;
            if (e > 0.05 && e < len - 0.05) beam(s2 + sg * 0.06, dpb - 0.14, top - 0.78, e, dpb - 0.14, top - 0.25, 0.08, 0.08, timber);
          }
        }
        box(len / 2, dpb - 0.14, len / 2, 0.11, top - 0.24, top, timber); // the beam along the front
        out.roofs.push({ pts: [at(0, 0), at(len, 0), at(len, dpb + 0.25), at(0, dpb + 0.25)], hi: top + 0.45, lo: top - 0.02 });
        return true;
      }
      if (style === 'stack') {
        // Chicago's stacked back porches (type.backPorches 'stacked'): an open wooden porch on every
        // floor across the back, square posts the full height to a flat roof over the top one, a
        // rail round each level, and beside them a stair zigzagging down: two flights a floor,
        // out from the wall to a landing and back, then off the lowest porch to the yard
        const pr2 = MB.buildings.rng(b.seed | 0, 'back-porch'), wood = pr2() < 0.55 ? '#8f8b82' : '#a8916a';
        const levels = Math.max(2, Math.min(r.floors | 0, 3)), dp = 2.4, sw = 1.9;
        const W = Math.min(len - sw - 0.4, Math.max(3.2, Math.min(5.2, len * 0.55)));
        if (W < 2.6) return false;
        // the stair on the side with more room
        const roomR = len - (d + W / 2), right = roomR >= d - W / 2;
        const c = right ? U.clamp(d, W / 2 + 0.2, len - W / 2 - sw - 0.2) : U.clamp(d, W / 2 + sw + 0.2, len - W / 2 - 0.2);
        const sL = c - W / 2, sR = c + W / 2, top = (levels - 1) * fh + Math.min(2.5, fh - 0.4);
        const deckTop = -0.05;
        // the decks: the lowest on posts down to the ground, the rest hung between the posts
        box(c, dp / 2, W / 2, dp / 2, 0, deckTop, wood, true);
        for (let k = 1; k < levels; k++) box(c, dp / 2, W / 2, dp / 2, k * fh - 0.22, k * fh - 0.04, wood);
        // posts: the corners, the middle on a wide one, against the wall too
        const ps = [sL + 0.08, sR - 0.08];
        if (W > 4) ps.push(c);
        for (const s2 of ps) for (const o of [0.12, dp - 0.08]) box(s2, o, 0.07, 0.07, deckTop, top, wood);
        // the roof over the top porch: flat, a fascia board round its edge
        box(c, dp / 2 + 0.1, W / 2 + 0.15, dp / 2 + 0.15, top, top + 0.14, wood);
        out.roofs.push({ pts: [at(sL - 0.15, 0), at(sR + 0.15, 0), at(sR + 0.15, dp + 0.25), at(sL - 0.15, dp + 0.25)], hi: top + 0.16, lo: top + 0.1 });
        // a rail round every level: handrail, bottom rail and balusters, open where the stair meets it
        const rail = (L, s0, o0, s1, o1) => {
          const l = Math.hypot(s1 - s0, o1 - o0), alongS = Math.abs(s1 - s0) >= Math.abs(o1 - o0), ms = (s0 + s1) / 2, mo = (o0 + o1) / 2;
          if (l < 0.25) return;
          box(ms, mo, alongS ? l / 2 : 0.045, alongS ? 0.045 : l / 2, L + 0.9, L + 0.98, wood);
          box(ms, mo, alongS ? l / 2 : 0.03, alongS ? 0.03 : l / 2, L + 0.06, L + 0.12, wood);
          const nb = Math.round(l / 0.13);
          for (let i = 1; i < nb; i++) box(s0 + ((s1 - s0) * i) / nb, o0 + ((o1 - o0) * i) / nb, 0.02, 0.02, L + 0.12, L + 0.9, wood);
        };
        const sideIn = right ? sR - 0.06 : sL + 0.06, sideOut = right ? sL + 0.06 : sR - 0.06;
        for (let k = 0; k < levels; k++) {
          const L = k === 0 ? deckTop : k * fh - 0.04;
          rail(L, sL + 0.06, dp - 0.06, sR - 0.06, dp - 0.06);
          rail(L, sideOut, 0.06, sideOut, dp - 0.06);
          // the stair side: open by the wall, where the flight comes up
          rail(L, sideIn, 1.1, sideIn, dp - 0.06);
        }
        // the stair: in its bay beside the porches, a flight out to a landing and one back up. Each
        // flight: open treads on two sloped stringers, a sloped handrail on its open side on square
        // balusters. A platform the width of the bay at every porch level joins the porch to the
        // flights; the landings' and platforms' posts run down to the ground (the house may stand up
        // on its foundation: the lowest platform is built up from the ground like the porch deck)
        const sb = right ? sR + 0.05 : sL - 0.05 - sw, fw = (sw - 0.1) / 2, rise = 0.19;
        const outerOf = (s0) => (Math.abs(s0 - sb) < 0.01 ? s0 + 0.035 : s0 + fw - 0.035);
        const flight = (s0, oFrom, oTo, z0, z1) => {
          const n = Math.max(3, Math.round((z1 - z0) / rise)), run = (oTo - oFrom) / n;
          for (let i = 0; i < n; i++) {
            const o = oFrom + run * (i + 0.5), zt = z0 + ((z1 - z0) * (i + 1)) / (n + 1);
            box(s0 + fw / 2, o, fw / 2 - 0.04, Math.abs(run) / 2 + 0.02, zt - 0.04, zt, wood); // a tread
          }
          for (const e of [s0 + 0.035, s0 + fw - 0.035]) beam(e, oFrom - run * 0.3, z0 - 0.12, e, oTo + run * 0.3, z1 - 0.12, 0.05, 0.24, wood); // its stringers
          const e = outerOf(s0);
          beam(e, oFrom, z0 + 0.95, e, oTo, z1 + 0.95, 0.06, 0.06, wood); // the handrail
          for (let i = 0; i <= n; i += 2) { const o = oFrom + run * i, zb = z0 + ((z1 - z0) * i) / (n + 1); box(e, o, 0.02, 0.02, zb, zb + 0.95, wood); } // its balusters
        };
        const oIn = 0.45, oOut = dp - 0.6, outerS = right ? sb + sw - 0.06 : sb + 0.06;
        let topPost = deckTop;
        for (let k = 0; k < levels; k++) {
          const L = k === 0 ? deckTop : k * fh - 0.04;
          if (k === 0) {
            // the bottom floor's landing: the whole bay, built up from the ground beside the lowest
            // porch, a rail along its open side, steps down off its front to the yard
            box(sb + sw / 2, dp / 2, sw / 2, dp / 2, 0, deckTop, wood, true);
            rail(deckTop, outerS, 0.06, outerS, dp - 0.06);
            const sp = at(sb + sw / 2, dp);
            out.steps.push({ x: sp[0], y: sp[1], nx, ny, hw: sw / 2 - 0.15, z: deckTop, open: true });
          } else box(sb + sw / 2, oIn / 2, sw / 2, oIn / 2, L - 0.14, L, wood); // the platform off this porch
          if (k > 0) rail(L, outerS, 0.06, outerS, oIn); // (its open side)
          topPost = L + 1.0;
        }
        for (let k = 0; k < levels - 1; k++) {
          const L0 = k === 0 ? deckTop : k * fh - 0.04, L1 = (k + 1) * fh - 0.04, mid = (L0 + L1) / 2;
          // (the flight off level k leaves from beside the porch by the wall, out to the landing)
          const sA = right ? sb : sb + fw + 0.1, sB = right ? sb + fw + 0.1 : sb;
          flight(sA, oIn, oOut, L0, mid);
          box(sb + sw / 2, dp - 0.3, sw / 2, 0.3, mid - 0.14, mid, wood); // the landing
          rail(mid, sb + 0.06, dp - 0.06, sb + sw - 0.06, dp - 0.06); // its rail round the outside
          rail(mid, outerS, oOut, outerS, dp - 0.06);
          flight(sB, oOut, oIn, mid, L1);
        }
        // the posts: the landings' outer corners and the platforms' outer corner, ground to top rail
        for (const s2 of [sb + 0.06, sb + sw - 0.06]) box(s2, dp - 0.06, 0.06, 0.06, 0, topPost - (levels > 1 ? fh / 2 : 0), wood, false, true);
        box(outerS, oIn - 0.06, 0.06, 0.06, 0, topPost, wood, false, true);
        // down off the lowest porch to the yard
        const sp = at(c, dp);
        out.steps.push({ x: sp[0], y: sp[1], nx, ny, hw: 0.75, z: deckTop, open: true });
        out.covers.push({ x: at(d, 0)[0], y: at(d, 0)[1] });
        out.outlines.push({ kind: 'porch', polygon: [at(Math.min(sL, sb), 0), at(Math.max(sR, sb + sw), 0), at(Math.max(sR, sb + sw), dp), at(Math.min(sL, sb), dp)] });
        out.porchAreas.push({ a, tx, ty, nx, ny, c, W, dp, d, style, front: false, deckTop, area: null, stack: levels, stair: { s0: sb, w: sw, right } });
        return true;
      }
      const stoop = style === 'stoop', full = style === 'full', open = style === 'deck';
      // an open deck: its own size for each house, wider and deeper on a roomy lot (Y.porches roomy)
      const dr = MB.buildings.rng(b.seed | 0, 'deck'), dw = dr(), dd = dr();
      // (a house with a bowfront, buildings.js r.bowDoor: its door is in the middle of the flat
      // half beside the bay, and a full porch, a three-decker's stack, spans only that half)
      const bowed = full && front && r.bowDoor;
      let W = bowed ? Math.min(len - 0.3, 2 * Math.min(d, len - d) - 0.15) : stoop ? 1.9 : full ? len - 0.3 : open ? Math.min(len - 0.6, Math.max(3.2, pr.roomy ? 7.5 + dw * 3 : 4.5 + dw * 2)) : Math.min(len - 0.4, Math.max(3.2, Math.min(6.5, len * 0.6)));
      let dp = open ? Math.round((pr.roomy ? 4 + dd : Y.PORCH_DEPTH.deck - 0.4 + dd * 0.6) * 10) / 10 : Y.PORCH_DEPTH[style] || 2.2, c = bowed ? d : full || W >= len - 0.5 ? len / 2 : U.clamp(d, W / 2 + 0.2, len - W / 2 - 0.2);
      // (a front stoop near a wall end narrows to keep its flight down its middle, under the door,
      // rather than sliding off to one side of it: down to 1.7 m, the steps' width and a little)
      if (stoop && front && Math.abs(c - d) > 0.02) { const w2 = 2 * (Math.min(d, len - d) - 0.2); if (w2 >= 1.7) { W = w2; c = d; } }
      if (W <= 1.2) return false;
      const deckTop = -0.05;
      box(c, dp / 2, W / 2, dp / 2, 0, deckTop, 'deck', true);
      // a high front stoop's landing (view3d V3.stoopRail): a trim-framed lattice skirt under it, not
      // open posts, and a rail along both sides back to the wall (below)
      const highStoop = stoop && front && MB.view3d && MB.view3d.stoopRail && MB.view3d.stoopRail(b);
      if (highStoop) out.boxes[out.boxes.length - 1].skirt = true;
      // (a low front stoop is a solid block down to the ground: a slab on a dark skirt looked to lean
      // out over the steps)
      const lowStoop = stoop && front && !highStoop && !(type && type.areaway);
      if (lowStoop) out.boxes[out.boxes.length - 1].solid = true;
      const sp = at(d, dp);
      out.steps.push({ x: sp[0], y: sp[1], nx, ny, hw: 0.75, z: deckTop, open });
      const dpnt = at(d, 0);
      out.covers.push({ x: dpnt[0], y: dpnt[1] });
      out.outlines.push({ kind: 'porch', polygon: [at(c - W / 2, 0), at(c + W / 2, 0), at(c + W / 2, dp), at(c - W / 2, dp)] });
      // a New York row house's areaway (type.areaway): the sunken yard beside its stoop, on the side
      // with more room, {s0, s1} along the wall and D out from it (view3d draws it, the garden keeps off it)
      let area = null;
      if (stoop && front && type && type.areaway) {
        const roomR = len - (c + W / 2), roomL = c - W / 2, right = roomR >= roomL;
        if (Math.max(roomR, roomL) >= 1.6) area = { s0: right ? c + W / 2 + 0.05 : 0.08, s1: right ? len - 0.08 : c - W / 2 - 0.05, D: Math.min(2.1, dp + 0.9), right };
      }
      out.porchAreas.push({ a, tx, ty, nx, ny, c, W, dp, d, style, front: !!front, deckTop, area });
      if (stoop && !highStoop) return false;
      // a guard rail along the deck's open edges: a handrail and a bottom rail with slim balusters
      // between them, a stout post at each corner, a gap where the steps go down
      const z = (h) => deckTop + h;
      // a Craftsman bungalow's front porch (type.craftsmanPorch): a solid knee wall in the house's
      // own siding instead of the rail, under a broad cap; tapered columns on clinker-brick or
      // river-stone piers instead of the slim posts (view3d.js draws a box's taper)
      const craft = front && type && type.craftsmanPorch && style === 'full', pierK = craft && (b.seed >>> 0) % 3 === 0 ? '#8a8478' : '#6e3f30';
      const rail = (s0, o0, s1, o1) => {
        const l = Math.hypot(s1 - s0, o1 - o0), alongS = Math.abs(s1 - s0) >= Math.abs(o1 - o0), ms = (s0 + s1) / 2, mo = (o0 + o1) / 2;
        if (l < 0.25) return;
        if (craft) {
          box(ms, mo, alongS ? l / 2 : 0.07, alongS ? 0.07 : l / 2, deckTop, z(0.86), 'wall'); // the knee wall
          box(ms, mo, alongS ? l / 2 + 0.03 : 0.11, alongS ? 0.11 : l / 2 + 0.03, z(0.86), z(0.93), 'trim'); // its cap
          return;
        }
        box(ms, mo, alongS ? l / 2 : 0.04, alongS ? 0.04 : l / 2, z(0.9), z(0.96), 'trim');
        box(ms, mo, alongS ? l / 2 : 0.025, alongS ? 0.025 : l / 2, z(0.08), z(0.13), 'trim');
        const nb = Math.round(l / 0.12);
        for (let i = 1; i < nb; i++) box(s0 + ((s1 - s0) * i) / nb, o0 + ((o1 - o0) * i) / nb, 0.017, 0.017, z(0.13), z(0.9), 'trim');
      };
      const post = (s2, o, h) => {
        box(s2, o, 0.045, 0.045, deckTop, z(h), 'trim');
        box(s2, o, 0.06, 0.06, z(h), z(h + 0.05), 'trim'); // its cap
      };
      const sL = c - W / 2 + 0.06, sR = c + W / 2 - 0.06, oF = dp - 0.06, gap0 = d - 0.8, gap1 = d + 0.8;
      // the front edge, open at the steps, and the two ends back to the wall
      if (gap0 > sL + 0.2) rail(sL, oF, gap0, oF);
      if (gap1 < sR - 0.2) rail(gap1, oF, sR, oF);
      rail(sL, 0.05, sL, oF);
      rail(sR, 0.05, sR, oF);
      if (stoop) {
        // the stoop's landing: a turned newel post at each front corner (view3d draws a box marked
        // newel as a lathe: plinth, shaft, collar, cap and ball), the stair's rails carry on from them
        for (const s2 of [sL, sR]) { box(s2, oF, 0.06, 0.06, deckTop, z(1.12), 'trim'); out.boxes[out.boxes.length - 1].newel = true; }
        return false;
      }
      if (open) {
        // an open deck: rail posts at the corners, either side of the steps and every 2 m or so
        const ps = [sL, sR];
        if (gap0 > sL + 0.2) ps.push(gap0);
        if (gap1 < sR - 0.2) ps.push(gap1);
        for (const [s0, s1] of [[sL, Math.min(gap0, sR)], [Math.max(gap1, sL), sR]]) for (let n = Math.floor((s1 - s0) / 2.1), i = 1; i < n; i++) ps.push(s0 + ((s1 - s0) * i) / n);
        for (const s2 of ps) post(s2, oF, 1.0);
        for (const s2 of [sL, sR]) for (let n = Math.floor(oF / 2.1), i = 1; i < n; i++) post(s2, (oF * i) / n, 1.0);
        return false;
      }
      // a roofed porch: slim columns on a base, with a capital, carry a beam; the roof slopes down to
      // it from the wall, tucked in under the eaves
      // a two- or three-family's front (type.stackedPorches): the same porch again on each floor
      // above, a deck and a rail on every level, the posts running up to one roof over the top one
      const stack = front && type && type.stackedPorches ? Math.max(1, Math.min(r.floors | 0, 3)) : 1, lift = (stack - 1) * fh;
      const top = Math.min(2.45, fh - 0.55) + lift, hi = Math.min(fh - 0.08, top - lift + dp * 0.35) + lift, n = Math.max(2, Math.round(W / 2.6) + 1), posts = [];
      for (let i = 0; i < n; i++) {
        const s2 = c - W / 2 + 0.1 + ((W - 0.2) * i) / (n - 1);
        // never a column in the way of the steps: one that falls in their opening becomes a pair
        // flanking them (evenly spaced, the middle one of three stood square in front of the door)
        if (s2 > gap0 && s2 < gap1) {
          for (const g of [gap0, gap1]) if (g > c - W / 2 + 0.05 && g < c + W / 2 - 0.05 && !posts.some((q) => Math.abs(q - g) < 0.5)) posts.push(g);
        } else if (!posts.some((q) => Math.abs(q - s2) < 0.5)) posts.push(s2);
      }
      for (const s2 of posts) {
        if (craft) {
          box(s2, dp - 0.18, 0.24, 0.24, deckTop, z(0.95), pierK); // the pier
          box(s2, dp - 0.18, 0.27, 0.27, z(0.95), z(1.0), 'trim'); // its cap
          out.boxes.push(Object.assign({}, out.boxes[out.boxes.length - 1], { z0: z(1.0), z1: top - 0.28, hx: 0.17, hy: 0.17, color: 'trim', taper: 0.62 })); // the tapered column
          box(s2, dp - 0.18, 0.15, 0.15, top - 0.28, top - 0.2, 'trim'); // its head
          continue;
        }
        box(s2, dp - 0.1, 0.075, 0.075, deckTop, z(0.22), 'trim');
        box(s2, dp - 0.1, 0.05, 0.05, z(0.22), top - 0.32, 'trim');
        box(s2, dp - 0.1, 0.07, 0.07, top - 0.32, top - 0.2, 'trim');
      }
      for (let k = 1; k < stack; k++) {
        const L = k * fh;
        box(c, dp / 2, W / 2, dp / 2, L - 0.28, L - 0.05, 'deck'); // the floor of the porch above, its edge a band
        box(c, dp - 0.1, W / 2, 0.07, L - 0.4, L - 0.2, 'trim');
        const ra = (s0, o0, s1, o1) => {
          const l = Math.hypot(s1 - s0, o1 - o0), alongS = Math.abs(s1 - s0) >= Math.abs(o1 - o0), ms = (s0 + s1) / 2, mo = (o0 + o1) / 2;
          box(ms, mo, alongS ? l / 2 : 0.04, alongS ? 0.04 : l / 2, L + 0.85, L + 0.92, 'trim');
          box(ms, mo, alongS ? l / 2 : 0.025, alongS ? 0.025 : l / 2, L + 0.03, L + 0.08, 'trim');
          const nb = Math.round(l / 0.12);
          for (let i = 1; i < nb; i++) box(s0 + ((s1 - s0) * i) / nb, o0 + ((o1 - o0) * i) / nb, 0.017, 0.017, L + 0.08, L + 0.85, 'trim');
        };
        ra(sL, oF, sR, oF);
        ra(sL, 0.05, sL, oF);
        ra(sR, 0.05, sR, oF);
      }
      box(c, dp - 0.1, W / 2, 0.07, top - 0.2, top, 'trim');
      const ov = 0.3, lo = hi + ((top - hi) * (dp + ov)) / (dp - 0.1);
      out.roofs.push({ pts: [at(c - W / 2 - 0.2, 0), at(c + W / 2 + 0.2, 0), at(c + W / 2 + 0.2, dp + ov), at(c - W / 2 - 0.2, dp + ov)], hi, lo });
      return true;
    };
    const door = (pr.front || y.awning) && MB.view3d && MB.view3d.doors ? MB.view3d.doors(b)[0] : null;
    const fw = door ? wallAt(door.x, door.y) : null;
    let roofed = false;
    if (fw && pr.front) roofed = porch(fw, pr.front, true);
    if (fw && y.awning && !roofed) {
      const { a, len, tx, ty, d } = fw, nx = ty, ny = -tx;
      const at = (s2, o) => [a[0] + tx * s2 + nx * o, a[1] + ty * s2 + ny * o];
      const all = y.awning === 'front', W = all ? len - 0.8 : 2.1, c = all ? len / 2 : U.clamp(d, W / 2 + 0.1, len - W / 2 - 0.1);
      const top = all ? Math.min(fh - 0.1, 3.1) : Math.min(fh - 0.2, 2.6);
      if (W > 1) out.awnings.push({ a: at(c - W / 2, 0), b: at(c + W / 2, 0), nx, ny, depth: all ? 1.3 : 1.0, top, low: top - (all ? 0.45 : 0.35), color: y.awningColor || Y.AWNINGS[0][0] });
    }
    if (pr.back && pr.rear) {
      const p0 = fp[pr.rear.i], p1 = fp[(pr.rear.i + 1) % fp.length], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const bx = p0[0] + ((p1[0] - p0[0]) * pr.rear.d) / L, by = p0[1] + ((p1[1] - p0[1]) * pr.rear.d) / L;
      const bw = wallAt(bx, by);
      if (bw) porch(bw, pr.back, false);
    }
    if (y.carport && MB.furniture) {
      const dr = MB.furniture.dress(b), rc = dr && dr.drive;
      if (rc && rc.v1 > 3.5) {
        const L = Math.min(5.8, rc.v1 - 0.6), uc = (rc.u0 + rc.u1) / 2, vc = rc.v1 - L / 2, hw = (rc.u1 - rc.u0) / 2 + 0.2;
        const c = dr.world(uc, vc), f = dr.world(uc, vc + 1), ang = Math.atan2(f[1] - c[1], f[0] - c[0]);
        const cs = Math.cos(ang), sn = Math.sin(ang), at = (l, w) => [c[0] + cs * l - sn * w, c[1] + sn * l + cs * w];
        const put = (l, w, hx, hy, z0, z1, color) => {
          const p = at(l, w);
          out.boxes.push({ x: p[0], y: p[1], z0, z1, hx, hy, ang, color, ground: true });
        };
        if (y.carport === 'garage') {
          put(0, 0, L / 2, hw, 0, 2.6, 'wall');
          put(0, 0, L / 2 + 0.25, hw + 0.25, 2.6, 2.8, 'roof');
          const p = at(-L / 2, 0);
          out.doors.push({ x: p[0], y: p[1], z: 1.08, w: Math.max(1.8, hw * 2 - 0.7), h: 2.1, nx: -cs, ny: -sn, ground: true });
        } else {
          for (const l of [-L / 2 + 0.1, L / 2 - 0.1]) for (const w of [-hw + 0.08, hw - 0.08]) put(l, w, 0.06, 0.06, 0, 2.3, 'trim');
          put(0, 0, L / 2 + 0.2, hw + 0.2, 2.3, 2.44, 'roof');
        }
        out.outlines.push({ kind: y.carport, polygon: [at(-L / 2, -hw), at(L / 2, -hw), at(L / 2, hw), at(-L / 2, hw)] });
      }
    }
    return out;
  }

  // ---- the inspector's yard section --------------------------------------------------------

  Y.inspect = function (b) {
    const ui = MB.ui, r = b.resolved, y = b.yard || {};
    if (!r || !r.footprint) return [];
    const out = [h('div', { class: 'panel-title', style: { marginTop: '14px' } }, 'Lot & yard')];
    const custom = !!b.designId;
    if (!custom) {
      out.push(ui.field('Driveway', ui.select(y.drive || '', [['', 'Automatic'], ['left', 'Left of the house'], ['right', 'Right of the house'], ['none', 'None']], (v) => set(b, { drive: v || null }, 'Change driveway'))));
      if (y.drive !== 'none') out.push(ui.field('Driveway width (m)', ui.num(y.driveWidth || null, { min: 2.3, max: 9, step: 0.1, placeholder: 'auto' }, (v) => set(b, { driveWidth: v ? U.clamp(v, 2.3, 9) : null }, 'Change driveway'))));
      out.push(ui.field('Front walk', ui.select(y.walk || '', [['', 'Automatic'], ['none', 'None']], (v) => set(b, { walk: v || null }, 'Change front walk'))));
      out.push(ui.actions([h('button', { class: 'btn', title: 'Turn the automatic driveway off and draw your own, any shape, with the Surfaces tool', onclick: () => {
        set(b, { drive: 'none' }, 'Draw driveway');
        Object.assign(T.opts, { surfKind: 'asphalt', surfMode: 'polygon', surfErase: false });
        T.saveOpts();
        T.set('surface');
      } }, 'Draw my own driveway…')]));
      if (r.frontDir) {
        const dr = y.door || null;
        out.push(ui.field('Front door on', ui.select(dr ? dr.side : '', [['', 'Automatic (middle of the front)'], ...SIDES.map(([id, name]) => [id, name])], (v) => set(b, { door: v ? { side: v, t: dr ? dr.t : 0.5 } : null }, 'Move door'))));
        if (dr) {
          const slider = h('input', { type: 'range', min: 0, max: 100, step: 1, value: Math.round((dr.t == null ? 0.5 : dr.t) * 100), onchange: (e) => set(b, { door: { side: dr.side, t: +e.target.value / 100 } }, 'Move door') });
          out.push(ui.field('Along the wall', slider));
        }
        const blank = new Set(y.blank || []), have = new Set(Y.sides(r.footprint, r.frontDir));
        out.push(h('div', { class: 'field' }, h('span', null, 'Windows on'), h('span', { class: 'group', style: { flexWrap: 'wrap', justifyContent: 'flex-end', gap: '4px' } }, SIDES.filter(([id]) => have.has(id)).map(([id, name]) => ui.chip(name.replace(' side', ''), !blank.has(id), (blank.has(id) ? 'Put the windows back on the ' : 'Take every window off the ') + name.toLowerCase(), () => {
          const next = new Set(blank);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          set(b, { blank: [...next] }, 'Change windows');
        })))));
      }
    }
    out.push(ui.field('Porch', ui.select(y.porch || '', [['', 'Automatic'], ['none', 'None'], ['stoop', 'Steps and a landing'], ['door', 'Porch at the door'], ['full', 'Porch across the front'], ['boardwalk', 'Covered boardwalk']], (v) => set(b, { porch: v || null }, 'Change porch'))));
    if (!custom && r.frontDir) {
      out.push(ui.field('Back & side doors', ui.select(y.doors || '', [['', 'Automatic'], ['back', 'A back door'], ['both', 'A back door and a side door'], ['none', 'None']], (v) => set(b, { doors: v || null }, 'Change doors'))));
      if (y.doors !== 'none') out.push(ui.field('Back porch', ui.select(y.backPorch || '', [['', 'Automatic'], ['none', 'None'], ['stoop', 'Steps and a landing'], ['deck', 'An open deck'], ['door', 'Porch at the door'], ['stack', 'A porch on every floor, with a stair']], (v) => set(b, { backPorch: v || null }, 'Change back porch'))));
    }
    out.push(ui.field('Awning', ui.select(y.awning || '', [['', 'None'], ['door', 'Over the door'], ['front', 'Across the front']], (v) => set(b, { awning: v || null }, 'Change awning'))));
    if (y.awning) out.push(ui.field('Awning colour', ui.select(y.awningColor || Y.AWNINGS[0][0], Y.AWNINGS, (v) => set(b, { awningColor: v }, 'Change awning'))));
    // a garage built with the house (buildings.js garagePlan): left to chance, none, or one kind
    if (!custom && MB.buildings.type(b.buildingType) && MB.buildings.type(b.buildingType).driveway > 0 && Y.isHome(b)) out.push(ui.field('Garage', ui.select(y.garage || '', [['', 'Automatic'], ['none', 'None'], ['attached', 'Attached to the house'], ['detached', 'Detached, out back']], (v) => set(b, { garage: v || null }, 'Change garage'))));
    if (!custom) out.push(ui.field('Car park', ui.select(y.carport || '', [['', 'None'], ['carport', 'Carport over the driveway'], ['garage', 'Garage at the end of the driveway']], (v) => set(b, { carport: v || null }, 'Change car park'))));
    if (MB.garden && !custom && (MB.garden.applies(Object.assign({}, b, { yard: Object.assign({}, y, { garden: null }) })))) {
      // planted and furnished automatically; another roll gives a different garden, or none at all
      const g = y.garden;
      out.push(h('div', { class: 'field' }, h('span', null, 'Garden'), h('span', { class: 'group', style: { gap: '4px' } },
        ui.chip('Automatic', g == null, 'Fences, a patio with furniture, shrubs and flowers, chosen for the house', () => set(b, { garden: null }, 'Change garden')),
        ui.chip(typeof g === 'number' ? 'Another (' + (g + 1) + ')' : 'Another', typeof g === 'number', 'Roll a different garden for this house', () => set(b, { garden: (typeof g === 'number' ? g : 0) + 1 }, 'Change garden')),
        ui.chip('None', g === 'none', 'No automatic fences, patio or planting', () => set(b, { garden: 'none' }, 'Change garden')))));
    }
    const mine = Y.fences(b), Fe = MB.fences;
    out.push(ui.field('Fence design', ui.select(mine.length ? Fe.type(mine[0]).id : Fe.type({ style: T.opts.fenceStyle }).id, Fe.TYPES.map((t) => [t.id, t.group + ' · ' + t.name]), (v) => {
      T.opts.fenceStyle = v;
      T.saveOpts();
      if (mine.length) D.transact('Change lot fence', () => mine.forEach((f) => D.update('fences', f.id, { style: v, height: null })));
      else MB.ui.refreshInspector();
    })));
    out.push(ui.actions([
      h('button', { class: 'btn', title: 'A fence from the front of the house round the back yard', onclick: () => Y.fence(b, 'back') }, 'Fence back yard'),
      h('button', { class: 'btn', title: 'A fence along every side of the lot but the street front', onclick: () => Y.fence(b, 'sides') }, 'Fence sides & back'),
      mine.length ? h('button', { class: 'btn', onclick: () => Y.fence(b, 'none') }, 'Remove') : null,
    ]));
    out.push(ui.actions([
      h('button', { class: 'btn', title: 'Place trees and bushes: pick a species in the bar, then click or drag in the yard', onclick: () => T.set('trees') }, 'Plant trees & bushes…'),
      h('button', { class: 'btn', title: 'Draw a flower bed with the Surfaces tool', onclick: () => {
        Object.assign(T.opts, { surfKind: 'flowers', surfMode: 'polygon', surfErase: false });
        T.saveOpts();
        T.set('surface');
      } }, 'Flower bed…'),
    ]));
    out.push(ui.note(custom ? 'A custom design keeps its own doors and windows (edit them in the Building Designer) and gets no automatic driveway. Fences made here are ordinary fences: select one to reshape or delete it.' : 'Sides are named as you see the house from the street. A porch or awning goes on the wall with the front door; a roofed porch takes the place of a door awning. A carport or garage needs a driveway to stand on. A driveway moves only where there is room for it beside the house. Fences made here are ordinary fences: select one to reshape or delete it. They do not follow the lot if you reshape it later; fence it again.'));
    return out;
  };
})();
