// Gardens: what a home's lot is planted and furnished with, worked out (never stored) from the
// lot, the house, its driveway and walk, the same way every time, like driveways (furniture.js).
// Each house gets its own mix from its seed: a fence round the back yard and maybe one along the
// street, shrubs along the front of the house, flower beds (under the windows, beside the walk),
// and out back a patio with a table and chairs, an umbrella, a grill or loungers.
// The yard section of the inspector can ask for another garden or none (building.yard.garden:
// 'none' or a number, the reroll count).
//
// Porches (yard.js) get furniture too: rocking chairs, a chair and a side table, a bench.
//
// MB.garden.of(b) -> null | {world, local, fences: [[points]], fenceStyles: [style], props: [...], flen}
//   props, in the lot's frame (u along the street side, v into the lot, metres):
//     {t: 'patio', u0, u1, v0, v1, mat: 'concrete' | 'brick' | 'flag' | 'deck'}
//     {t: 'bed', u0, u1, v0, v1, flowers: [colour, ...]}
//     {t: 'bush', u, v, r, h, shape: 'round' | 'cone', color}
//     {t: 'table', u, v, r, round}, {t: 'chair' | 'lounger' | 'bench', u, v, ang}
//     {t: 'umbrella', u, v, r, color}, {t: 'grill' | 'biggrill', u, v}, {t: 'planter', u, v, color}
//     {t: 'firepit', u, v, r}, {t: 'adirondack', u, v, ang, color} (a lawn chair)
//     on a porch: {t: 'rocker' | 'armchair' | 'sidetable' | 'porchbench', u, v, ang, porch}; an open
//       back deck carries a dining set, a grill and lawn chairs. porch is the index into yard
//       extras' porchAreas, and a piece with it stands on the porch floor, not the ground
//   fur: {frame, seat} colours shared by the furniture of one patio or one porch.
//   ang: the way a seat faces, in the lot's frame.
// MB.garden.fences() -> every garden's fences as fence records, shared lot lines fenced once.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, P = MB.poly, B = MB.buildings, V = MB.view;
  const Gd = (MB.garden = {});

  // version: what every garden depends on (styles, the shore and painted water). One garden also
  // follows its own building (its resolved/yard), its own lot (lotEdits) and its driveway and
  // front walk (furniture.js dress, which moves with the road): an edit to a road or a lot lets
  // go of the gardens it reaches, not all of them.
  // fenceVersion: the fences of all gardens together, which also change when any building does.
  let version = 0, fenceVersion = 0, lotEditN = 0;
  const lotEdits = new Map(); // lot id -> when it was last edited
  D.on('load', () => (version++, fenceVersion++, lotEdits.clear()));
  D.on('op', (op) => {
    if (/^styleLibrary\.|^surfaces$|^trees$|^water$/.test(op.path)) (version++, fenceVersion++);
    else if (op.path === 'lots') {
      const id = op.t === 'upd' ? op.id : op.obj && op.obj.id;
      if (id != null) lotEdits.set(id, ++lotEditN);
      else version++;
      fenceVersion++;
    } else if (op.path === 'buildings' || /^roads\./.test(op.path)) fenceVersion++;
  });
  // Reshaping the land moves the shore: work the gardens out again (the 3D fences rebuild on the
  // same event, so the cache has to go at once, not after the brush rests)
  if (MB.bus) MB.bus.on('terrain', () => (version++, fenceVersion++));
  // on the beach, a yard short of it, under the sea or in a painted lake, pond or river: no fence,
  // bed or patio there. The beach is the sand the 3D ground shows up to about 0.9 m above the sea
  // (view3d GROUND); a hedge stops about a metre before the sand, unless the lot ends in a steep bank
  // (2 m up within that metre), where it may run to the edge (treegen shore).
  const SHORE = 0.9;
  const wet = (x, y) => (MB.treegen && MB.treegen.shore ? MB.treegen.shore(x, y, 1, SHORE, 2) : false) || !!(MB.areas && MB.areas.hit('water', x, y));

  const FLOWERS = ['#e0457b', '#f2c230', '#f5f2ea', '#b34fd1', '#e8692c', '#d8303a', '#f59ac0', '#6f7fe0'];
  const SHRUBS = ['#3d6e35', '#4a7a3b', '#2f5f33', '#567f3c', '#3f6a40'];
  const UMBRELLAS = ['#c8423a', '#2f6fa8', '#e8e2d0', '#3f7a52', '#e3b23c', '#7a4a8c'];
  // porch furniture: painted white or green wood, natural wood, black wicker
  const PORCH_FURNITURE = [{ frame: '#efece4', seat: '#efece4' }, { frame: '#efece4', seat: '#efece4' }, { frame: '#3d5a3f', seat: '#3d5a3f' }, { frame: '#8a6440', seat: '#8a6440' }, { frame: '#2a2a2a', seat: '#5a3a2e' }];
  const FURNITURE = [{ frame: '#f0efea', seat: '#f0efea' }, { frame: '#2b2c2e', seat: '#5d6a74' }, { frame: '#8a6a48', seat: '#8a6a48' }, { frame: '#3b4a3c', seat: '#c9c2ae' }];
  // Adirondack lawn chairs: painted white, green, red, blue, or natural wood
  const LAWN_CHAIRS = ['#efece4', '#3d5a3f', '#a8382f', '#2f5f8a', '#9a7350'];
  const PATIO = { concrete: '#b5b1a8', brick: '#9a5444', flag: '#a39d90', deck: '#8b6b4c' };
  Gd.PATIO = PATIO;

  // which houses get a garden: homes on their own lots (not apartment blocks, works or shops)
  Gd.applies = (b) => !!(b && b.lot && MB.yard && MB.yard.isHome(b)) && !(b.yard && b.yard.garden === 'none');

  const cache = new Map();
  Gd.stats = { made: 0, fenced: 0 }; // (gardens and garden fences worked out, for tests)
  const dressSig = (d) => (d ? JSON.stringify(d, (k, v) => (k === 'seg' ? v && v.id : v)) : '');
  Gd.of = function (b) {
    if (!Gd.applies(b)) return null;
    const c = cache.get(b.id), lotEdit = lotEdits.get(b.lot) || 0;
    const dr = MB.furniture ? MB.furniture.dress(b) : null;
    if (c && c.version === version && c.resolved === b.resolved && c.yard === b.yard && c.lotEdit === lotEdit) {
      if (c.dr === dr) return c.value;
      // the driveway worked out again (any road edit does that): the same as before, the same garden
      const dj = dressSig(dr);
      if (dj === c.dj) return (c.dr = dr), c.value;
    }
    let value = null;
    try { value = make(b); } catch (e) { value = null; }
    Gd.stats.made++;
    cache.set(b.id, { version, resolved: b.resolved, yard: b.yard, lotEdit, dr, dj: dressSig(dr), value });
    if (cache.size > 20000) cache.clear();
    return value;
  };

  function make(b) {
    const r = b.resolved, fp = r.footprint, lot = D.get('lots', b.lot);
    if (!fp || fp.length < 3 || !lot || !lot.front || lot.front.length < 2 || !lot.polygon) return null;
    const type = B.type(b.buildingType) || {};
    const { len: flen, u, v, local, world, ext } = B.frontFrame(lot);
    if (flen < 4) return null;
    const be = ext(fp), le = ext(lot.polygon);
    const reroll = b.yard && typeof b.yard.garden === 'number' ? b.yard.garden : 0;
    const rng = U.mulberry32(B.hash('garden|' + b.seed + '|' + b.lot + '|' + reroll));
    const pick = (list) => list[Math.floor(rng() * list.length)];
    const weighted = (pairs) => { let t = rng() * pairs.reduce((s, p) => s + p[1], 0); for (const p of pairs) if ((t -= p[1]) <= 0) return p[0]; return pairs[pairs.length - 1][0]; };

    // what is already there: the driveway and walk, yard trees, the house itself
    const dr = MB.furniture ? MB.furniture.dress(b) : null;
    const drive = dr && dr.drive, walk = dr && dr.walk;
    const trees = MB.treegen && MB.treegen.forBuilding ? MB.treegen.forBuilding(b).map((t) => local([t.x, t.y])) : [];
    const near = P.offset([{ polygon: fp }], 0.25, true);
    // a detached garage (buildings.js r.garage) out back: nothing planted on it or hard against it
    const gar = b.resolved.garage;
    if (gar && gar.kind !== 'attached') near.push(...P.offset([{ polygon: gar.polygon }], 0.6, true));
    const inLotW = (p) => G.pointInPoly(lot.polygon, p[0], p[1]);
    const inLot = (pu, pv) => inLotW(world(pu, pv));
    const inHouse = (pu, pv) => { const p = world(pu, pv); return near.some((s) => P.inShape(s, p[0], p[1])); };
    const onRect = (rc, pu, pv, pad) => rc && pu > rc.u0 - pad && pu < rc.u1 + pad && pv > (rc.v0 != null ? rc.v0 : 0) - pad && pv < rc.v1 + pad;
    const onPaving = (pu, pv, pad) => onRect(drive, pu, pv, pad) || onRect(walk, pu, pv, pad) || onRect(dr && dr.bikes, pu, pv, pad + 0.3); // (and where the bicycles stand)
    const nearTree = (pu, pv, d) => trees.some((t) => Math.hypot(t[0] - pu, t[1] - pv) < d);
    // porches (yard.js), in the lot's frame: nothing is planted on one
    const ex = MB.yard && MB.yard.extras ? MB.yard.extras(b) : null;
    const porches = (ex ? ex.porchAreas : []).map((pa) => {
      const at = (s2, o) => local([pa.a[0] + pa.tx * s2 + pa.nx * o, pa.a[1] + pa.ty * s2 + pa.ny * o]);
      const q = [at(pa.c - pa.W / 2, 0), at(pa.c + pa.W / 2, 0), at(pa.c + pa.W / 2, pa.dp + 1.1), at(pa.c - pa.W / 2, pa.dp + 1.1)];
      if (pa.area) q.push(at(pa.area.s0, 0), at(pa.area.s1, pa.area.D + 0.2)); // (and its areaway)
      return { pa, at, u0: Math.min(...q.map((p) => p[0])), u1: Math.max(...q.map((p) => p[0])), v0: Math.min(...q.map((p) => p[1])), v1: Math.max(...q.map((p) => p[1])) };
    });
    const onPorch = (pu, pv, pad) => porches.some((pc) => pu > pc.u0 - pad && pu < pc.u1 + pad && pv > pc.v0 - pad && pv < pc.v1 + pad);
    const clear = (pu, pv, pad) => inLot(pu, pv) && !inHouse(pu, pv) && !onPaving(pu, pv, pad || 0.3) && !onPorch(pu, pv, 0.35) && !wet(...world(pu, pv));
    const rectClear = (rc, pad) => [[rc.u0, rc.v0], [rc.u1, rc.v0], [rc.u1, rc.v1], [rc.u0, rc.v1], [(rc.u0 + rc.u1) / 2, (rc.v0 + rc.v1) / 2]].every(([pu, pv]) => clear(pu, pv, pad)) && !trees.some((t) => t[0] > rc.u0 - 0.6 && t[0] < rc.u1 + 0.6 && t[1] > rc.v0 - 0.6 && t[1] < rc.v1 + 0.6);

    const biome = r.biome || '', colonial = biome === 'northeast-colonial', grand = type.id === 'mansion' || !!type.grand;
    const party = !!(type.setbacks && type.setbacks.side === 0);
    // a roomy property (yard.js: an estate's lot, a mansion): a bigger deck, a grill station, a fire pit
    const roomy = MB.yard && MB.yard.porches ? !!MB.yard.porches(b).roomy : grand;
    const props = [], fences = [], fenceStyles = [];
    const front = be.v0, back = le.v1 - be.v1; // front yard depth, back yard depth

    // ---- fences ----
    // the back yard: the lot line behind a cut across the lot, closed against the house; the cut
    // stays behind the end of the driveway so the fence never crosses it
    // (a regional pack may wall its back yards its own way, biome.backFence: {share, styles}: the
    // Desert Southwest's block walls round every yard)
    const bf = MB.buildings && MB.buildings.biome(biome) ? MB.buildings.biome(biome).backFence : null;
    const backStyle = bf && bf.styles && !grand ? weighted(bf.styles)
      : grand ? weighted([['hedge-tall', 3], ['brick-wall', 2], ['stone-wall', 2], ['wrought-iron', 1]])
      : colonial ? weighted([['privacy', 3], ['picket', 3], ['stone-wall', 1.5], ['hedge-low', 1], ['brick-wall', 1]])
        : weighted([['privacy', 5], ['chain-link', 2], ['picket', 1.5], ['split-rail', 1], ['hedge-tall', 1], ['ranch', 0.7]]);
    if (back > 3 && rng() < (bf && bf.share != null ? bf.share : grand ? 0.75 : party ? 0.8 : colonial ? 0.6 : 0.55)) {
      let cut = be.v0 + (be.v1 - be.v0) * (0.35 + rng() * 0.3);
      if (drive) cut = Math.max(cut, drive.v1 + 0.4);
      if (cut < le.v1 - 2.5) {
        const run = clipBehind(lot.polygon, local, cut);
        if (run && run.length >= 2) {
          // close each end against the house, along the cut, when the house reaches the cut
          const ends = [];
          for (const end of [run[0], run[run.length - 1]]) {
            const q = local(end), toward = q[0] < (be.u0 + be.u1) / 2 ? be.u0 : be.u1;
            ends.push(cut > be.v0 && cut < be.v1 ? world(toward, cut) : null);
          }
          const pts = [...(ends[0] ? [ends[0]] : []), ...run, ...(ends[1] ? [ends[1]] : [])].map((p) => [U.r2(p[0]), U.r2(p[1])]);
          if (cut >= be.v1 && ends.every((x) => !x)) pts.push(pts[0].slice()); // behind the house: a closed pen
          fences.push(pts);
          fenceStyles.push(backStyle);
        }
      }
    }
    // the street front: low and see-through, broken for the walk and the driveway. A regional pack
    // may fence its front yards its own way (biome.frontFence: {share, styles: [[style, weight]]},
    // row houses included): New York's and Boston's rows, Washington's, the Garden District's iron,
    // the three-deckers' chain-link.
    const ff = (MB.buildings && MB.buildings.biome(biome)) ? MB.buildings.biome(biome).frontFence : null;
    if ((!party || ff) && front >= 2.6 && rng() < (ff ? ff.share : grand ? 0.6 : colonial ? 0.45 : 0.28)) {
      const style = ff ? (ff.styles.length === 1 ? ff.styles[0][0] : weighted(ff.styles))
        : grand ? weighted([['stone-wall', 3], ['wrought-iron', 2], ['hedge-low', 2]])
        : colonial ? weighted([['picket', 5], ['wrought-iron', 2], ['stone-wall', 1.5], ['hedge-low', 1]])
          : weighted([['picket', 4], ['hedge-low', 2], ['split-rail', 1.5], ['ranch', 1]]);
      const vF = 0.45, gaps = [];
      if (walk) gaps.push([walk.u0 - 0.35, walk.u1 + 0.35]);
      if (drive) gaps.push([drive.u0 - 0.3, drive.u1 + 0.3]);
      gaps.sort((p, q) => p[0] - q[0]);
      let s = Math.max(le.u0, 0) + 0.3;
      const end = Math.min(le.u1, flen) - 0.3;
      // it follows the lot's front line, vF inside it: a lot on a curving street has a curved front,
      // and a straight run between two points inside the lot cut across the curve into the road
      const frontAt = (u) => { for (let v = le.v0 - 0.2; v < be.v0 - 0.6; v += 0.1) if (inLot(u, v)) return v; return null; };
      const runFence = (a, b) => {
        let pts = [];
        const flush = () => { if (pts.length >= 2 && Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]) > 1.2) { fences.push(pts.map((p) => [U.r2(p[0]), U.r2(p[1])])); fenceStyles.push(style); } pts = []; };
        const n = Math.max(1, Math.ceil((b - a) / 1.5));
        for (let i = 0; i <= n; i++) {
          const u = a + ((b - a) * i) / n, f = frontAt(u), v = f == null ? null : f + vF;
          if (v == null || v > be.v0 - 0.6 || !inLot(u, v)) { flush(); continue; }
          pts.push(world(u, v));
        }
        flush();
      };
      for (const [g0, g1] of [...gaps, [end, end + 1]]) {
        const t1 = Math.min(g0, end);
        if (t1 - s > 1.2) runFence(s, t1);
        s = Math.max(s, g1);
      }
    }

    // ---- planting along the front of the house ----
    const plan = weighted([['bed+shrubs', 4], ['shrubs', 3], ['bed', 2], ['none', grand ? 0.3 : 1]]);
    const flowers = [];
    for (let i = 0, n = 2 + Math.floor(rng() * 3); i < n; i++) flowers.push(pick(FLOWERS));
    const shrubCol = pick(SHRUBS), shrubShape = rng() < 0.3 ? 'cone' : 'round';
    const walkMid = walk ? (walk.u0 + walk.u1) / 2 : null;
    if (plan !== 'none' && front > 1.6) {
      const bedDepth = Math.min(1.2, front - 0.6), v0 = be.v0 - bedDepth - 0.1, v1 = be.v0 - 0.12;
      // the front wall's run, broken where the walk comes up to the door and across a front porch
      const fpc = porches.find((pc) => pc.pa.front);
      const gap0 = fpc ? Math.min(fpc.u0 - 0.4, walkMid != null ? walkMid - 1.0 : Infinity) : walkMid != null ? walkMid - 1.0 : null;
      const gap1 = fpc ? Math.max(fpc.u1 + 0.4, walkMid != null ? walkMid + 1.0 : -Infinity) : walkMid != null ? walkMid + 1.0 : null;
      const runs = gap0 != null ? [[be.u0 + 0.2, gap0], [gap1, be.u1 - 0.2]] : [[be.u0 + 0.2, be.u1 - 0.2]];
      for (const [r0, r1] of runs) {
        if (r1 - r0 < 1.2) continue;
        // follow the wall: keep only the stretch the house actually stands behind
        let s0 = r0, s1 = r1;
        while (s0 < s1 && !inHouse(s0, be.v0 + 0.6)) s0 += 0.3;
        while (s1 > s0 && !inHouse(s1, be.v0 + 0.6)) s1 -= 0.3;
        if (s1 - s0 < 1.2) continue;
        const bed = { t: 'bed', u0: s0, u1: s1, v0, v1, flowers };
        const bedOk = plan.includes('bed') && rectClear(bed, 0.2);
        if (bedOk) props.push(bed);
        if (plan.includes('shrubs')) {
          const step = 1.3 + rng() * 0.8;
          for (let su = s0 + 0.5; su <= s1 - 0.4; su += step) {
            const sv = bedOk ? v0 + 0.45 : be.v0 - 0.6, rr = 0.38 + rng() * 0.3;
            if (!clear(su, sv, 0.4) || nearTree(su, sv, 1.2)) continue;
            props.push({ t: 'bush', u: su, v: sv, r: rr, h: shrubShape === 'cone' ? rr * 2.6 : rr * 1.5, shape: shrubShape, color: shrubCol });
          }
        }
      }
      // a border either side of the front walk
      if (walk && rng() < 0.35 && walk.v1 > 3) for (const [w0, w1] of [[walk.u0 - 0.55, walk.u0 - 0.08], [walk.u1 + 0.08, walk.u1 + 0.55]]) {
        const bed = { t: 'bed', u0: w0, u1: w1, v0: 1.0, v1: walk.v1 - 0.6, flowers };
        if (rectClear(bed, 0.02)) props.push(bed);
      }
    }
    // a specimen shrub or two at the front corners
    for (const cu of [be.u0 - 0.9, be.u1 + 0.9]) {
      if (rng() > 0.4) continue;
      const cv = be.v0 + 0.3 + rng() * 1.2, rr = 0.5 + rng() * 0.35;
      if (clear(cu, cv, 0.5) && !nearTree(cu, cv, 1.5)) props.push({ t: 'bush', u: cu, v: cv, r: rr, h: rr * (rng() < 0.4 ? 2.8 : 1.6), shape: rng() < 0.4 ? 'cone' : 'round', color: pick(SHRUBS) });
    }

    // ---- out back: a patio with furniture ----
    // A back deck (yard.js porches 'deck') carries the dining set itself (see the porches below):
    // then only a roomy property gets a patio too, round a fire pit out on the lawn.
    const bpc = porches.find((pc) => !pc.pa.front), deckBack = !!bpc && bpc.pa.style === 'deck';
    if (back > 4.5 && (deckBack ? roomy && back > bpc.pa.dp + 8 : rng() < (grand ? 0.9 : 0.72))) {
      const set = deckBack ? 'firepit' : weighted([['dining', 5], ['loungers', 2], ['bench', 1], ['firepit', roomy ? 2.5 : 0]]);
      const mat = set === 'firepit' ? weighted([['flag', 3], ['brick', 2], ['concrete', 1]]) : grand ? weighted([['flag', 3], ['brick', 2], ['deck', 1]]) : colonial ? weighted([['brick', 3], ['flag', 2], ['deck', 1]]) : weighted([['concrete', 3], ['deck', 3], ['brick', 1.5], ['flag', 1.5]]);
      // the back door (yard.js): the patio is laid where it opens, and nothing stands on its steps
      // (on the walls the house is built with: a house in wings keeps its doors on its main part)
      const bfp = MB.yard && MB.yard.built ? MB.yard.built(b).resolved.footprint : fp;
      const cfp = MB.yard && MB.yard.ccw ? MB.yard.ccw(bfp) : bfp;
      const xd = MB.yard && MB.yard.extraDoors ? MB.yard.extraDoors(b, cfp).find((x) => x.side === 'rear') : null;
      // a back porch or deck (yard.js) and its steps (about 1.5 m) come first: the patio starts beyond
      const bp = !!bpc, porchOut = bpc ? bpc.pa.dp + (deckBack ? 2.2 : 0.9) : 0;
      let door = null;
      if (xd) {
        const p0 = cfp[xd.i], p1 = cfp[(xd.i + 1) % cfp.length], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
        door = local([p0[0] + ((p1[0] - p0[0]) * xd.d) / len, p0[1] + ((p1[1] - p0[1]) * xd.d) / len]);
      }
      // a fire pit's patio is a square about 5 m across, room for the ring and four chairs round it
      const w = set === 'firepit' ? Math.min(be.u1 - be.u0 - 0.4, 5) : Math.min(be.u1 - be.u0 - 0.4, (grand ? 6 : 3.4) + rng() * 2);
      let dp = set === 'firepit' ? Math.min(back - 1.6, 5) : Math.min(back - 1.6, (grand ? 4.5 : 2.8) + rng() * 1.4);
      if (door && set !== 'firepit') dp = Math.min(back - 1.6, Math.max(dp, 3.7)); // room beyond the steps
      const slack = Math.max(0, be.u1 - be.u0 - w - 0.4);
      let uc = (be.u0 + be.u1) / 2 + (rng() - 0.5) * slack;
      if (door) uc = U.clamp(door[0] + (rng() - 0.5) * (w - 1.6), door[0] - w / 2 + 0.7, door[0] + w / 2 - 0.7);
      let patio = null;
      // against the back wall, or as close to it as the house's outline allows
      // (a fire pit stands off on the lawn, a step or two further out)
      const out0 = (door ? door[1] + porchOut : be.v1) - 0.05 + (set === 'firepit' ? 1.5 : 0);
      for (let pv = out0; pv < out0 + 2.2 + (set === 'firepit' ? 4 : 0) && !patio; pv += 0.3) {
        const rc = { t: 'patio', u0: uc - w / 2, u1: uc + w / 2, v0: pv, v1: pv + dp, mat };
        if (w > (set === 'firepit' ? 4.2 : 2.2) && dp > (set === 'firepit' ? 4.2 : 2) && rectClear(rc, 0.05)) patio = rc;
      }
      if (patio) {
        props.push(patio);
        // the door's steps reach about 1.5 m out: keep a clear way from them
        const steps = door && !bp && door[0] > patio.u0 && door[0] < patio.u1 && Math.abs(door[1] - patio.v0) < 0.6 ? { u: door[0], v1: door[1] + 1.6 } : null;
        const fur = pick(FURNITURE);
        let cu = (patio.u0 + patio.u1) / 2, cv = (patio.v0 + patio.v1) / 2 + 0.2;
        // beside the steps if one side of the patio has room for the set, else out beyond them
        let aside = false;
        const besideSteps = (width) => {
          if (!steps) return;
          const left = steps.u - 0.8 - patio.u0, right = patio.u1 - (steps.u + 0.8);
          if (Math.max(left, right) < width) return;
          cu = left > right ? patio.u0 + left / 2 : patio.u1 - right / 2;
          aside = true;
        };
        if (set === 'firepit') {
          // a ring of stone with a fire laid in it, and four wooden lawn chairs round it facing in
          cv = (patio.v0 + patio.v1) / 2;
          props.push({ t: 'firepit', u: cu, v: cv, r: 0.55 });
          const n = rng() < 0.5 ? 4 : 3, a0 = rng() * Math.PI, lawn = pick(LAWN_CHAIRS);
          for (let k = 0; k < n; k++) {
            const ang = a0 + (k / n) * Math.PI * 2;
            props.push({ t: 'adirondack', u: cu + Math.cos(ang) * 1.75, v: cv + Math.sin(ang) * 1.75, ang: ang + Math.PI, color: lawn });
          }
        } else if (set === 'dining') {
          const round = rng() < 0.5, tr = round ? 0.5 : 0.55;
          besideSteps(2 * tr + 1.3);
          if (steps && !aside) cv = Math.max(cv, steps.v1 + tr + 0.45);
          props.push({ t: 'table', u: cu, v: cv, r: tr, round });
          const n = rng() < 0.6 ? 4 : 2;
          for (let k = 0; k < n; k++) {
            const ang = (k / n) * Math.PI * 2 + (n === 2 ? Math.PI / 2 : Math.PI / 4);
            props.push({ t: 'chair', u: cu + Math.cos(ang) * (tr + 0.42), v: cv + Math.sin(ang) * (tr + 0.42), ang: ang + Math.PI });
          }
          if (rng() < 0.55) props.push({ t: 'umbrella', u: cu, v: cv, r: 1.1 + rng() * 0.4, color: pick(UMBRELLAS) });
        } else if (set === 'loungers') {
          besideSteps(2.2);
          if (steps && !aside) cv = Math.max(cv, steps.v1 + 0.95);
          for (const o of [-0.5, 0.5]) props.push({ t: 'lounger', u: cu + o * 1.4, v: cv, ang: -Math.PI / 2 });
          props.push({ t: 'table', u: cu, v: cv + 0.6, r: 0.22, round: true });
        } else {
          besideSteps(1.7);
          if (aside || !steps || patio.v1 - 0.65 > steps.v1) props.push({ t: 'bench', u: cu, v: patio.v1 - 0.45, ang: -Math.PI / 2 });
        }
        // the grill at the end away from the door
        // (with the furniture beside the steps, that is the door's own end: only if clear of them)
        // (on a roomy property a grill station: a hooded grill on a cart with side shelves)
        const big = roomy && patio.u1 - patio.u0 > 4, gw = big ? 0.85 : 0.45;
        const gu = steps ? (steps.u > cu === !aside ? patio.u0 + gw : patio.u1 - gw) : patio.u1 - gw;
        if (set !== 'firepit' && rng() < (big ? 0.75 : 0.5) && (!steps || Math.abs(gu - steps.u) > 1.0 + gw - 0.45) && !(aside && Math.abs(gu - cu) < 1.6 + gw - 0.45)) props.push({ t: big ? 'biggrill' : 'grill', u: gu, v: patio.v0 + 0.55 });
        // (planters at the patio's corners are gone: they read as cartoon posts. The draws stay, so
        // every lot keeps the layout it had.)
        if (rng() < 0.55) pick(FLOWERS), pick(FLOWERS);
        props.forEach((p) => { if (p.t !== 'patio' && p.t !== 'bed' && p.t !== 'bush' && p.t !== 'planter') p.fur = fur; });
      }
    }
    // a border along the back of the lot: flowers with shrubs set into it, in stretches so a yard
    // tree or the patio only breaks the stretch it stands in
    let border = false;
    if (back > 6 && rng() < (grand ? 0.8 : colonial ? 0.6 : 0.45)) {
      const bv1 = le.v1 - 0.45, bv0 = bv1 - (1.0 + rng() * 0.6), u0 = le.u0 + 0.5, u1 = le.u1 - 0.5;
      const bflowers = [];
      for (let i = 0, n = 2 + Math.floor(rng() * 3); i < n; i++) bflowers.push(pick(FLOWERS));
      const bcol = pick(SHRUBS), pieces = Math.max(1, Math.round((u1 - u0) / 3.5)), pw = (u1 - u0) / pieces;
      for (let k = 0; k < pieces; k++) {
        const bed = { t: 'bed', u0: u0 + k * pw + 0.15, u1: u0 + (k + 1) * pw - 0.15, v0: bv0, v1: bv1, flowers: bflowers };
        if (bed.u1 - bed.u0 < 1.2 || !rectClear(bed, 0.1) || props.some((p) => p.t === 'patio' && onRect(p, (bed.u0 + bed.u1) / 2, bed.v0, 0.8))) continue;
        props.push(bed);
        border = true;
        if (rng() < 0.7) {
          const rr = 0.45 + rng() * 0.3;
          props.push({ t: 'bush', u: (bed.u0 + bed.u1) / 2 + (rng() - 0.5) * (pw * 0.4), v: (bv0 + bv1) / 2 + 0.15, r: rr, h: rr * 1.7, shape: 'round', color: bcol });
        }
      }
    }
    // shrubs along the back fence
    if (fences.length && back > 3 && !border) for (let k = 0, n = 1 + Math.floor(rng() * 4); k < n; k++) {
      const su = le.u0 + 1 + rng() * Math.max(0, le.u1 - le.u0 - 2), sv = le.v1 - 1.0 - rng() * 0.6, rr = 0.45 + rng() * 0.4;
      if (clear(su, sv, 0.5) && !nearTree(su, sv, 1.5) && !props.some((p) => p.t === 'patio' && onRect(p, su, sv, 0.6))) props.push({ t: 'bush', u: su, v: sv, r: rr, h: rr * 1.5, shape: 'round', color: pick(SHRUBS) });
    }
    // ---- on the porches: a rocking chair or two, a chair and a side table, a bench ----
    porches.forEach((pc, pi) => {
      const pa = pc.pa;
      if (pa.style === 'stoop' || pa.W < 2.6) return;
      if (pa.style === 'deck') {
        // an open deck: a dining set on the roomier side of the door; at the other end a grill by the
        // rail and, on a big deck, a pair of lawn chairs with a side table
        const fur = pick(FURNITURE), lo = pa.c - pa.W / 2 + 0.3, hi = pa.c + pa.W / 2 - 0.3;
        const o0 = pc.at(pa.c, 0), o1 = pc.at(pa.c, 1), outAng = Math.atan2(o1[1] - o0[1], o1[0] - o0[0]);
        const sides = [[lo, pa.d - 0.9], [pa.d + 0.9, hi]].filter(([x0, x1]) => x1 - x0 > 0.8).sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
        const add = (t, s2, o, extra) => { const q = pc.at(s2, o); props.push(Object.assign({ t, u: q[0], v: q[1], porch: pi, fur }, extra || {})); return q; };
        if (sides[0] && sides[0][1] - sides[0][0] >= 2.4 && pa.dp >= 2.6) {
          const [x0, x1] = sides[0], room = x1 - x0, mid = (x0 + x1) / 2;
          // six round a long table on a roomy deck, else four round a square or round one
          const six = roomy && room >= 3.3 && pa.dp >= 3.4 && rng() < 0.65, round = !six && rng() < 0.5, tr = six ? 0.62 : round ? 0.5 : 0.55;
          const q = add('table', mid, pa.dp / 2 + 0.1, { r: tr, round });
          const seat = (du, dv, ang) => props.push({ t: 'chair', u: q[0] + du, v: q[1] + dv, ang, porch: pi, fur });
          if (six) {
            // (a long table runs along u: 1.2 r either way along it, 0.8 r across)
            for (const s2 of [-0.42, 0.42]) { seat(s2, -(tr * 0.8 + 0.42), Math.PI / 2); seat(s2, tr * 0.8 + 0.42, -Math.PI / 2); }
            seat(-(tr * 1.2 + 0.42), 0, 0);
            seat(tr * 1.2 + 0.42, 0, Math.PI);
          } else for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
            seat(Math.cos(ang) * (tr + 0.42), Math.sin(ang) * (tr + 0.42), ang + Math.PI);
          }
          if (rng() < 0.45) add('umbrella', mid, pa.dp / 2 + 0.1, { r: 1.1 + rng() * 0.3, color: pick(UMBRELLAS) });
        }
        const other = sides[1] || (sides[0] && sides[0][1] - sides[0][0] < 2.4 ? sides[0] : null);
        if (other) {
          const [x0, x1] = other, mid = (x0 + x1) / 2, room = x1 - x0, big = roomy && room >= 2;
          if (room >= (big ? 1.9 : 1.1) && rng() < 0.85) add(big ? 'biggrill' : 'grill', mid, pa.dp - (big ? 0.75 : 0.6));
          if (roomy && room >= 2.4 && pa.dp >= 3.8 && rng() < 0.7) {
            const lawn = pick(LAWN_CHAIRS);
            add('adirondack', mid - 0.55, 1.1, { ang: outAng, color: lawn });
            add('sidetable', mid, 1.1);
            add('adirondack', mid + 0.55, 1.1, { ang: outAng, color: lawn });
          }
        }
        return;
      }
      const set = weighted([['rockers', 3], ['chair+table', 3], ['pair+table', 2], ['bench', 2], ['none', pa.front ? 2 : 4]]);
      const fur = pick(PORCH_FURNITURE);
      // facing out from the wall, in the lot's frame
      const o0 = pc.at(pa.c, 0), o1 = pc.at(pa.c, 1), ang = Math.atan2(o1[1] - o0[1], o1[0] - o0[0]);
      const depth = pa.dp * 0.5, lo = pa.c - pa.W / 2 + 0.55, hi = pa.c + pa.W / 2 - 0.55;
      // the stretch either side of the door (which keeps a clear way in), the roomier one first
      const sides = [[lo, pa.d - 0.95], [pa.d + 0.95, hi]].filter(([x0, x1]) => x1 - x0 > 0.7).sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
      const put = (t, s2, extra) => { const q = pc.at(s2, depth); props.push(Object.assign({ t, u: q[0], v: q[1], ang, porch: pi, fur }, extra || {})); };
      if (set !== 'none' && sides.length) {
        const [x0, x1] = sides[0], mid = (x0 + x1) / 2, room = x1 - x0;
        if (set === 'rockers') {
          if (room > 1.9) { put('rocker', mid - 0.5); put('rocker', mid + 0.5); }
          else put('rocker', mid);
          if (sides[1] && rng() < 0.5) put('rocker', (sides[1][0] + sides[1][1]) / 2);
        } else if (set === 'chair+table') {
          if (room > 1.3) { put(rng() < 0.5 ? 'rocker' : 'armchair', mid - 0.3); put('sidetable', mid + 0.35); }
          else put('armchair', mid);
        } else if (set === 'pair+table') {
          if (room > 2.0) { put('armchair', mid - 0.65); put('sidetable', mid); put('armchair', mid + 0.65); }
          else put('armchair', mid);
        } else if (room > 1.7) put('porchbench', mid);
        else put('armchair', mid);
      }
      // (the pot of flowers beside the steps is gone too; its draws stay, as above)
      if (rng() < 0.45) pick(FLOWERS);
    });
    if (!props.length && !fences.length) return null;
    return { world, local, fences, fenceStyles, props, flen };
  }
  // the lot line behind v = cut (in the lot's frame), as one run from one side to the other
  function clipBehind(ring, local, cut) {
    const n = ring.length, depth = (p) => local(p)[1] - cut;
    const s = ring.findIndex((p) => depth(p) < 0);
    if (s < 0) return null;
    const pts = [];
    for (let k = 0; k < n; k++) {
      const a = ring[(s + k) % n], c = ring[(s + k + 1) % n], da = depth(a), dc = depth(c);
      if (da >= 0) pts.push(a.slice());
      if ((da >= 0) !== (dc >= 0)) {
        const t = da / (da - dc);
        pts.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
      }
    }
    return pts.length >= 2 ? pts : null;
  }

  // the fences of every garden, as ordinary fence records for the fence drawing (2D and 3D)
  // Neighbours share lot lines: where one garden already fences a line, the next leaves it be
  // (one fence between two yards, not two side by side). A fence stops at the water's edge.
  let fenceCache = null, fenceKeep = new Map(); // building id -> {g, deps, pieces}: its fences as last worked out
  const uids = new WeakMap();
  let uidN = 0;
  const uidOf = (o) => uids.get(o) || (uids.set(o, ++uidN), uidN);
  // (tests) forget every garden and its fences
  Gd.forget = () => {
    cache.clear();
    fenceKeep = new Map();
    fenceCache = null;
  };
  Gd.fences = function () {
    if (fenceCache && fenceCache.version === fenceVersion) return fenceCache.out;
    const out = [], CELL = 20, grid = new Map();
    const cells = (x0, y0, x1, y1, fn) => { for (let cx = Math.floor(Math.min(x0, x1) / CELL); cx <= Math.floor(Math.max(x0, x1) / CELL); cx++) for (let cy = Math.floor(Math.min(y0, y1) / CELL); cy <= Math.floor(Math.max(y0, y1) / CELL); cy++) fn(cx + ',' + cy); };
    // what a garden fenced, for the neighbours after it
    const lines = (points, owner, g) => {
      for (let k = 0; k < points.length - 1; k++) {
        const a = points[k], c = points[k + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (l < 0.05) continue;
        const t = { a, l, ux: (c[0] - a[0]) / l, uy: (c[1] - a[1]) / l, owner, g };
        // (a metre round its box, whichever way it runs)
        cells(Math.min(a[0], c[0]) - 1, Math.min(a[1], c[1]) - 1, Math.max(a[0], c[0]) + 1, Math.max(a[1], c[1]) + 1, (key) => { if (!grid.has(key)) grid.set(key, []); grid.get(key).push(t); });
      }
    };
    // is the piece a-b already fenced, along a line some other garden has?
    const shared = (a, b, owner) => {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      const list = grid.get(Math.floor(mx / CELL) + ',' + Math.floor(my / CELL)) || [];
      return list.some((t) => {
        if (t.owner === owner || Math.abs(ux * t.ux + uy * t.uy) < 0.95) return false;
        const q = U.clamp((mx - t.a[0]) * t.ux + (my - t.a[1]) * t.uy, 0, t.l), px = t.a[0] + t.ux * q, py = t.a[1] + t.uy * q;
        return Math.hypot(mx - px, my - py) < 0.4;
      });
    };
    const kept = new Map();
    for (const b of D.list('buildings')) {
      const g = Gd.of(b);
      if (!g) continue;
      // Its pieces are those of last time while its garden is the same and so are the gardens
      // before it whose fence lines reach its own (they may have fenced a line it shares).
      let deps = '';
      const seen = new Set();
      for (const points of g.fences) for (let k = 0; k < points.length - 1; k++) {
        const a = points[k], c = points[k + 1];
        cells(a[0], a[1], c[0], c[1], (key) => { for (const t of grid.get(key) || []) if (!seen.has(t.owner)) seen.add(t.owner), (deps += t.owner + ':' + uidOf(t.g) + ' '); });
      }
      const was = fenceKeep.get(b.id);
      const pieces = was && was.g === g && was.deps === deps ? was.pieces : [];
      kept.set(b.id, { g, deps, pieces });
      if (pieces !== (was && was.pieces)) Gd.stats.fenced++;
      const fresh = !was || pieces !== was.pieces;
      const at = out.length;
      if (!fresh) out.push(...pieces);
      // a detached garage (buildings.js r.garage) stands in the fence line: the fence stops at its walls
      const dg = b.resolved.garage && b.resolved.garage.kind !== 'attached' ? b.resolved.garage.polygon : null;
      // (an alley garage stands just inside the back lot line: the fence leaves its doors clear)
      const dgOut = dg && b.resolved.garage.kind === 'alley' ? P.offset([{ polygon: dg }], 0.8, true) : null;
      g.fences.forEach((points, i) => {
        if (!fresh) return lines(points, b.id, g);
        // in pieces of about a metre, keeping the ones nobody else has fenced, joined back into runs
        const runs = [];
        let cur = null, lastEnd = null;
        for (let k = 0; k < points.length - 1; k++) {
          const a = points[k], c = points[k + 1], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1])));
          for (let j = 0; j < n; j++) {
            const p0 = [a[0] + ((c[0] - a[0]) * j) / n, a[1] + ((c[1] - a[1]) * j) / n], p1 = [a[0] + ((c[0] - a[0]) * (j + 1)) / n, a[1] + ((c[1] - a[1]) * (j + 1)) / n];
            // (a piece standing in the water, where a lot runs down to the shore, is left out too)
            if (shared(p0, p1, b.id) || wet((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2) || (dg && G.pointInPoly(dg, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)) || (dgOut && dgOut.some((sh) => P.inShape(sh, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)))) {
              if (cur && cur[cur.length - 1] !== lastEnd) cur.push(lastEnd); // the run ends where the last kept piece did
              cur = null;
              continue;
            }
            if (!cur) { cur = [p0]; runs.push(cur); }
            lastEnd = j === n - 1 ? c : p1;
            if (j === n - 1) cur.push(c); // keep the corners as they were
          }
        }
        let m = 0;
        for (const run of runs) {
          const pts = run.map((p) => [U.r2(p[0]), U.r2(p[1])]).filter((p, k, arr) => !k || Math.hypot(p[0] - arr[k - 1][0], p[1] - arr[k - 1][1]) > 0.01);
          if (pts.length < 2) continue;
          let len = 0;
          for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
          if (len < 1.2) continue;
          out.push({ id: 'garden-' + b.id + '-' + i + (m ? '-' + m : ''), points: pts, style: g.fenceStyles[i], garden: true });
          m++;
        }
        lines(points, b.id, g);
      });
      if (fresh) for (let k = at; k < out.length; k++) pieces.push(out[k]);
    }
    fenceKeep = kept;
    fenceCache = { version: fenceVersion, out };
    return out;
  };

  // ---- the map ----------------------------------------------------------------------------
  V.addLayer({
    id: 'gardens', name: 'Gardens', order: 56,
    draw(ctx) {
      const z = V.cam.zoom;
      if (z < 1.6) return;
      const bb = V.bounds(), pad = 60;
      V.worldSpace(ctx);
      for (const bl of D.list('buildings')) {
        const fp = bl.resolved && bl.resolved.footprint;
        if (!fp || fp[0][0] < bb[0] - pad || fp[0][0] > bb[2] + pad || fp[0][1] < bb[1] - pad || fp[0][1] > bb[3] + pad) continue;
        const g = Gd.of(bl);
        if (!g) continue;
        const rect = (p, color) => {
          ctx.beginPath();
          V.tracePoly(ctx, [g.world(p.u0, p.v0), g.world(p.u1, p.v0), g.world(p.u1, p.v1), g.world(p.u0, p.v1)]);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
        };
        const dot = (pu, pv, rad, color) => {
          const c = g.world(pu, pv);
          ctx.beginPath();
          ctx.arc(c[0], c[1], rad, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        };
        for (const p of g.props) {
          if (p.t === 'patio') rect(p, PATIO[p.mat]);
          else if (p.t === 'bed') {
            rect(p, '#5a4433');
            const n = Math.min(24, Math.round((p.u1 - p.u0) * (p.v1 - p.v0) * 3));
            for (let k = 0; k < n; k++) dot(p.u0 + (((k * 0.618) % 1) * (p.u1 - p.u0)), p.v0 + (((k * 0.382 + 0.2) % 1) * (p.v1 - p.v0)), 0.12, p.flowers[k % p.flowers.length]);
          }
        }
        for (const p of g.props) {
          if (p.t === 'bush') dot(p.u, p.v, p.r, p.color);
          else if (p.t === 'umbrella') dot(p.u, p.v, p.r, p.color);
          else if (p.t === 'table') dot(p.u, p.v, p.r, p.fur ? p.fur.frame : '#ddd');
          else if (p.t === 'planter') dot(p.u, p.v, 0.25, p.color);
          else if (p.t === 'firepit') { dot(p.u, p.v, p.r, '#8d8a84'); dot(p.u, p.v, p.r * 0.5, '#e8742a'); }
        }
      }
      V.screenSpace(ctx);
    },
  });
})();
