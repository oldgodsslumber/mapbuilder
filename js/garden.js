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
//     {t: 'pool', u0, u1, v0, v1} (a swimming pool, its coping round it: type.odds.pool)
//     on a porch: {t: 'rocker' | 'armchair' | 'sidetable' | 'porchbench', u, v, ang, porch}; an open
//       back deck carries a dining set, a grill and lawn chairs. porch is the index into yard
//       extras' porchAreas, and a piece with it stands on the porch floor, not the ground
//   a Japanese yard (a regional pack's garden: 'japanese'; japaneseYard below), its ground a
//     'gravel' or 'concrete' patio, an 'engawa' patio (a wooden veranda, lift metres up):
//     {t: 'pot', u, v, r, h, pot, color, bloom}, {t: 'laundry', u, v, len, wash: [{o, w, h, k}]}
//     (two stands and two poles along u), {t: 'shed', u, v, w, d, h, color} (doors toward the
//     house, -v), {t: 'lantern', u, v, h} (stone), {t: 'basin', u, v, r}, {t: 'stone', u, v, r, h}
//     (a stepping stone), {t: 'rock', u, v, r}, {t: 'niwaki', u, v, h, pads: [{du, dv, z, r}], color}
//     (a tree clipped into cloud pads), {t: 'azalea', u, v, r, h, color, bloom}, {t: 'potstand', u, v,
//     w, pots: [{o, tier, r, pot, color, bloom}]} (two shelves of pots against the front wall)
//   a desert yard (a regional pack's garden: 'desert'; desertYard below): 'dg' / 'dg-rose' patios
//     (decomposed granite), {t: 'wash', pts, w}, {t: 'rock', u, v, r, color}, {t: 'agave' | 'barrel' |
//     'prickly' | 'yucca' | 'ocotillo' | 'saguaro', u, v, r, ...}; lantana is an 'azalea' with fine: true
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
  // a mountain yard (biome.garden 'mountain': Jackson's packs): silver sagebrush, Rocky Mountain
  // juniper and serviceberry, wildflowers (lupine, paintbrush, balsamroot, fireweed, yarrow), boulders
  const MTN_SHRUBS = ['#8f9c84', '#7f8c74', '#3f5a44', '#47604a', '#5f7048'];
  const WILDFLOWERS = ['#7a5ab8', '#d8402a', '#e8c02a', '#c8508a', '#f2efe4', '#6a7ad0'];
  const MTN_ROCKS = ['#8d877c', '#7a756c', '#9a9488', '#857f74'];
  // a ranch's name on its entry gate (biome.ranchGate): invented brands and places, never a real ranch
  const RANCH_NAMES = ['LAZY K', 'BAR T', 'SAGE FLAT', 'DOUBLE R', 'CROOKED S', 'TWO PINES', 'HIGH MEADOW', 'COLD SPRING', 'WILLOW BEND', 'RUNNING ELK', 'BROKEN SPUR', 'LONE BUTTE'];
  const RANCH_LINES = ['RANCH', 'RANCH', 'RANCH', 'HOMESTEAD', 'HORSE CO.', 'CATTLE CO.'];
  const UMBRELLAS = ['#c8423a', '#2f6fa8', '#e8e2d0', '#3f7a52', '#e3b23c', '#7a4a8c'];
  // porch furniture: painted white or green wood, natural wood, black wicker
  const PORCH_FURNITURE = [{ frame: '#efece4', seat: '#efece4' }, { frame: '#efece4', seat: '#efece4' }, { frame: '#3d5a3f', seat: '#3d5a3f' }, { frame: '#8a6440', seat: '#8a6440' }, { frame: '#2a2a2a', seat: '#5a3a2e' }];
  const FURNITURE = [{ frame: '#f0efea', seat: '#f0efea' }, { frame: '#2b2c2e', seat: '#5d6a74' }, { frame: '#8a6a48', seat: '#8a6a48' }, { frame: '#3b4a3c', seat: '#c9c2ae' }];
  // Adirondack lawn chairs: painted white, green, red, blue, or natural wood
  const LAWN_CHAIRS = ['#efece4', '#3d5a3f', '#a8382f', '#2f5f8a', '#9a7350'];
  const PATIO = { concrete: '#b5b1a8', brick: '#9a5444', flag: '#a39d90', deck: '#8b6b4c', gravel: '#aca79b', engawa: '#97724c', dg: '#b09474', 'dg-rose': '#a98a76', bark: '#5e4636', earth: '#9a8b70', coral: '#cdc4ab', moss: '#64743f', drive: '#5c5d60' }; // (earth: a Japanese farmhouse's work yard, packed and swept)
  // a Japanese yard's things (japaneseYard): glazed and terracotta pots, clipped evergreens,
  // a steel shed's paint, washing on the line
  const JP_POTS = ['#a0583a', '#8a4a32', '#3f5a78', '#6b6f73', '#cfc8b8', '#2f3a44'];
  const JP_LEAF = ['#3d6e35', '#2f5f33', '#4f7d3a', '#5d8a3e', '#36603a'];
  const JP_BLOOM = ['#e0457b', '#f2c230', '#f5f2ea', '#d8303a', '#b34fd1', '#f59ac0'];
  const JP_SHEDS = ['#d9d2bf', '#c8c2b0', '#9aa3a0', '#e2ddd0', '#7d8a86', '#b9b4a6'];
  const JP_WASH = ['#f4f2ec', '#f4f2ec', '#e9e4d8', '#8fb4d8', '#e8a0a8', '#f2d57a', '#9fc79a', '#3a4a6a', '#c9c4bb'];
  Gd.PATIO = PATIO;

  // which houses get a garden: homes on their own lots (not apartment blocks, works or shops)
  // (and a business's front: js/front-plan.js)
  Gd.applies = (b) => (!!(b && b.lot && MB.yard && MB.yard.isHome(b)) && !(b.yard && b.yard.garden === 'none')) || !!(b && b.lot && b.resolved && b.resolved.niwa) || !!(MB.frontPlan && MB.frontPlan.applies(b));

  const cache = new Map();
  Gd.stats = { made: 0, fenced: 0 }; // (gardens and garden fences worked out, for tests)
  const dressSig = (d) => (d ? JSON.stringify(d, (k, v) => (k === 'seg' ? v && v.id : v)) : '');
  Gd.of = function (b) {
    if (!Gd.applies(b)) return null;
    const c = cache.get(b.id), lotEdit = lotEdits.get(b.lot) || 0, lotObj = D.get('lots', b.lot), lp = lotObj && lotObj.polygon;
    const dr = MB.furniture ? MB.furniture.dress(b) : null;
    // (and the lot's own outline: a lot laid again round a neighbor's rezone is a new garden)
    if (c && c.version === version && c.resolved === b.resolved && c.yard === b.yard && c.lotEdit === lotEdit && c.lp === lp) {
      if (c.dr === dr) return c.value;
      // the driveway worked out again (any road edit does that): the same as before, the same garden
      const dj = dressSig(dr);
      if (dj === c.dj) return (c.dr = dr), c.value;
    }
    const work = () => {
      let out = null;
      try { out = make(b); } catch (e) { out = null; }
      if (out) try { out.props = offSteps(b, out); } catch (e) { /* (keep the garden as made) */ }
      return out;
    };
    const value = MB.lotBake ? MB.lotBake.hold(b, 'garden', work) : work(); // (as saved with the map: js/lot-bake.js)
    Gd.stats.made++;
    cache.set(b.id, { version, resolved: b.resolved, yard: b.yard, lotEdit, lp, dr, dj: dressSig(dr), value });
    if (cache.size > 20000) cache.clear();
    return value;
  };

  // Nothing stands on a flight of steps: every door's (view3d liftedDoors: up to 1.1 m either side
  // of the door, about 1.8 m out) and every porch's (yard.js extras steps). A last pass over what
  // make() laid out, whichever way it was planned.
  function offSteps(b, g) {
    const zones = MB.yard && MB.yard.stepZones ? MB.yard.stepZones(b) : []; // (yard.js: doors, back and side doors, porches)
    const on = (x, y, m) => zones.some((z) => {
      const dx = x - z.x, dy = y - z.y, s = dx * -z.ny + dy * z.nx, o = dx * z.nx + dy * z.ny;
      return Math.abs(s) < z.hw + m && o > -0.2 && o < z.reach + m;
    });
    // and nothing lands on another thing: a bush on a bush, a pot in a chair (an umbrella's canopy
    // stands over its table and chairs; shrubs may touch in a clump)
    const kept = [];
    return g.props.filter((p) => {
      if (p.u == null || p.v == null || p.t === 'patio' || p.t === 'bed' || p.t === 'home' || p.porch != null) return true; // (home: what a planned yard's own things stand on or beside, js/home-yard.js)
      const [x, y] = g.world(p.u, p.v), r = p.t === 'potstand' ? (p.w || 0.6) / 2 : p.r || 0.25;
      if (on(x, y, r * 0.5)) return false;
      if (p.t !== 'umbrella') {
        for (const q of kept) {
          const both = p.t === 'bush' && q.t === 'bush';
          if (Math.hypot(p.u - q.u, p.v - q.v) < (r + q.rr) * (both ? 0.3 : 0.55)) return false;
        }
        kept.push({ u: p.u, v: p.v, t: p.t, rr: r });
      }
      return true;
    });
  }
  function make(b) {
    const r = b.resolved, fp = r.footprint, lot = D.get('lots', b.lot);
    if (!fp || fp.length < 3 || !lot || !lot.front || lot.front.length < 2 || !lot.polygon) return null;
    const type = B.type(b.buildingType) || {};
    const dsg = b.designId ? D.list('designs').find((x) => x.id === b.designId) : null; // (a design may ask for a kura or a fire pond)
    const { len: flen, u, v, local, world, ext } = B.frontFrame(lot);
    if (flen < 4) return null;
    const be = ext(fp), le = ext(lot.polygon);
    const reroll = b.yard && typeof b.yard.garden === 'number' ? b.yard.garden : 0;
    const rng = U.mulberry32(B.hash('garden|' + b.seed + '|' + b.lot + '|' + reroll));
    const pick = (list) => list[Math.floor(rng() * list.length)];
    if (MB.frontPlan && MB.frontPlan.applies(b)) { const fr = MB.frontPlan.make(b, reroll); return fr && (fr.props.length || fr.fences.length) ? { world, local, fences: fr.fences, fenceStyles: fr.fenceStyles, props: fr.props, flen, front: fr.plan.mode } : null; }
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
    // (how far a spot is from the lot's edge: a plant's reach kept over its own lot whichever way
    // the edge runs, not only along the lot's own axes)
    const lotRing = [...lot.polygon, lot.polygon[0]], lotD = (pu, pv) => { const p = world(pu, pv); return G.nearestOnPoly(lotRing, p[0], p[1]).d; };
    const inHouse = (pu, pv) => { const p = world(pu, pv); return near.some((s) => P.inShape(s, p[0], p[1])); };
    // how far a spot is from the house's walls (and a detached garage's): a tall plant's reach must clear them
    const fpRing = [...fp, fp[0]], garRing = gar && gar.kind !== 'attached' ? [...gar.polygon, gar.polygon[0]] : null;
    const wallD = (pu, pv) => { const p = world(pu, pv); return Math.min(G.nearestOnPoly(fpRing, p[0], p[1]).d, garRing ? G.nearestOnPoly(garRing, p[0], p[1]).d : Infinity); };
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
    // (rad: a plant's radius: most of it stays over the lot too, not only its centre)
    let pool = null; // (a swimming pool out back, once laid: everything after keeps off it)
    const clear = (pu, pv, pad, rad) => !(pool && pu > pool.u0 - 0.8 && pu < pool.u1 + 0.8 && pv > pool.v0 - 0.8 && pv < pool.v1 + 0.8) && inLot(pu, pv) && (!rad || lotD(pu, pv) >= rad * 0.6) && !inHouse(pu, pv) && !onPaving(pu, pv, pad || 0.3) && !onPorch(pu, pv, 0.35) && !wet(...world(pu, pv)) && !gatePost(pu, pv, (rad || 0) + 0.35);
    // (a ranch gate's posts, once set: nothing planted against them)
    const gatePost = (pu, pv, d) => props.some((q) => q.t === 'ranchgate' && (Math.hypot(q.u0 - pu, q.v - pv) < d + 0.2 || Math.hypot(q.u1 - pu, q.v - pv) < d + 0.2));
    const rectClear = (rc, pad) => [[rc.u0, rc.v0], [rc.u1, rc.v0], [rc.u1, rc.v1], [rc.u0, rc.v1], [(rc.u0 + rc.u1) / 2, (rc.v0 + rc.v1) / 2]].every(([pu, pv]) => clear(pu, pv, pad)) && !trees.some((t) => t[0] > rc.u0 - 0.6 && t[0] < rc.u1 + 0.6 && t[1] > rc.v0 - 0.6 && t[1] < rc.v1 + 0.6);

    const biome = (dsg && dsg.homeYard && dsg.yardPack) || r.biome || '', colonial = biome === 'northeast-colonial', grand = type.id === 'mansion' || !!type.grand;
    const party = !!(type.setbacks && type.setbacks.side === 0);
    // a roomy property (yard.js: an estate's lot, a mansion): a bigger deck, a grill station, a fire pit
    const roomy = MB.yard && MB.yard.porches ? !!MB.yard.porches(b).roomy : grand;
    const props = [], fences = [], fenceStyles = [];
    const front = be.v0, back = le.v1 - be.v1; // front yard depth, back yard depth
    // a Japanese pack's yards (biome.garden 'japanese'): an older house (type.jpGarden 'traditional',
    // or 'some' for about one in three) keeps a small traditional garden out back
    const packB = MB.buildings && MB.buildings.biome(biome);
    const jpStyle = !!(packB && packB.garden === 'japanese');
    const jpTrad = jpStyle && (type.jpGarden === 'traditional' || (type.jpGarden === 'some' && rng() < 0.3));
    const mountain = !!(packB && packB.garden === 'mountain'); // (no hedges, pickets or white rail in the mountains)

    // a home whose yard is laid out as areas (js/home-plan.js): furnished and planted by its plan (js/home-yard.js)
    if (r.home) {
      const hy = MB.homeYard.make(b, { world, rng, pick, weighted });
      props.push(...hy.props); fences.push(...hy.fences); fenceStyles.push(...hy.fenceStyles);
      porchSets();
      // Okinawa: the pair of shisa on the gateposts of a walled front (biome.gateShisa, as below), either
      // side of the way in on foot, a gate hung in it or only the gap
      const sw = packB && packB.gateShisa ? (r.home.edges || []).filter((e) => e.kind === 'stone wall').flatMap((e) => [e.a, e.b]) : [], fw = sw.length ? r.home.areas.find((a) => a.kind === 'front walk' && a.to === 'street') : null;
      const nearW = (list, m) => list.reduce((p, q) => (!p || Math.abs(q[0] - m) < Math.abs(p[0] - m) ? q : p), null), sg = fw ? { a: nearW(sw.filter((q) => q[0] <= fw.rect[0] + 0.1), fw.rect[0]), b: nearW(sw.filter((q) => q[0] >= fw.rect[2] - 0.1), fw.rect[2]) } : null;
      if (sg && sg.a && sg.b && sg.b[0] - sg.a[0] < 3.5 && MB.buildings.rng(b.seed, 'gate-shisa')() < packB.gateShisa) {
        const ft = (MB.fences ? MB.fences.TYPES : []).find((x) => x.id === (((MB.homeRules.YARDS[(MB.homeRules.HOUSES[type.id] || {}).yard] || {}).styles || {})['stone wall'] || 'stone-wall')) || { height: 1, color: '#c9c4b8' }, sr = MB.buildings.rng(b.seed, 'gate-shisa-look'), color = ['#b0583a', '#b0583a', '#c08a3a', '#8e8b84', '#4a5a6a'][Math.floor(sr() * 5)];
        const l = Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]) || 1, t = [(sg.b[0] - sg.a[0]) / l, (sg.b[1] - sg.a[1]) / l];
        for (const [q, s] of [[sg.a, -0.25], [sg.b, 0.25]]) { const u = q[0] + t[0] * s, v = q[1] + t[1] * s; if (inLot(u, v) && !(drive && u > drive.u0 - 0.35 && u < drive.u1 + 0.35)) props.push({ t: 'shisa', u: U.r2(u), v: U.r2(v), h: ft.height, post: ft.cap || ft.color, color, open: sr() < 0.5 }); }
      }
      // a ranch on a valley lot (biome.ranchGate): the log gate over its driveway, a buck-and-rail fence
      // along the front running up to its posts. A front its plan has already fenced keeps that fence.
      const gr = packB && packB.ranchGate && drive && !party && front >= 7 && le.u1 - le.u0 >= 20 ? MB.buildings.rng(b.seed, 'ranch-gate') : null;
      if (gr && gr() < 0.3) {
        const frontV = (u) => { for (let v = le.v0 - 0.2; v < be.v0 - 0.6; v += 0.1) if (inLot(u, v)) return v; return null; }, vF = 0.45;
        const pu0 = drive.u0 - 0.45, pu1 = drive.u1 + 0.45, f = frontV((drive.u0 + drive.u1) / 2), gv = f == null ? null : f + vF, STREET = ['picket fence', 'low hedge', 'stone wall', 'iron fence', 'log rail', 'chain link'];
        const postOk = (pu) => inLot(pu, gv) && !nearTree(pu, gv, 1.0) && !onRect(walk, pu, gv, 0.3) && !inHouse(pu, gv), free = (u, v, d) => !props.some((q) => q.u != null && Math.hypot(q.u - u, q.v - v) < (q.r || 0.3) + d);
        if (gv != null && gv < be.v0 - 3 && postOk(pu0) && postOk(pu1)) {
          for (let i = props.length - 1; i >= 0; i--) { const q = props[i]; if (q.t !== 'home' && q.u != null && (Math.hypot(q.u - pu0, q.v - gv) < (q.r || 0.3) + 0.3 || Math.hypot(q.u - pu1, q.v - gv) < (q.r || 0.3) + 0.3)) props.splice(i, 1); }
          props.push({ t: 'ranchgate', u0: U.r2(pu0), u1: U.r2(pu1), v: U.r2(gv), h: 4.6, name: RANCH_NAMES[Math.floor(gr() * RANCH_NAMES.length)], line: RANCH_LINES[Math.floor(gr() * RANCH_LINES.length)] });
          if (!(r.home.edges || []).some((e) => STREET.includes(e.kind))) {
            const gaps = [[pu0, pu1], ...(walk ? [[walk.u0 - 0.35, walk.u1 + 0.35]] : [])], u0 = Math.max(le.u0, 0) + 0.3, u1 = Math.min(le.u1, flen) - 0.3, ok = (u, v) => v != null && v < be.v0 - 0.6 && inLot(u, v) && !nearTree(u, v, 0.55) && free(u, v, 0.12);
            const stops = gaps.sort((p, q) => p[0] - q[0]).concat([[u1, u1]]); let s = u0;
            for (const [g0, g1] of stops) {
              const n = Math.max(1, Math.ceil((g0 - s) / 0.75)); let run = [];
              const flush = () => { if (run.length > 1 && Math.hypot(run[run.length - 1][0] - run[0][0], run[run.length - 1][1] - run[0][1]) > 1.2) { fences.push(run.map((p) => [U.r2(p[0]), U.r2(p[1])])); fenceStyles.push('buck-and-rail'); } run = []; };
              if (g0 - s > 1.2) for (let i = 0; i <= n; i++) { const u = s + ((g0 - s) * i) / n, fv = frontV(u), v = fv == null ? null : fv + vF; if (ok(u, v)) run.push(world(u, v)); else flush(); }
              flush(); s = Math.max(s, g1);
            }
          }
        }
      }
      return props.length || fences.length ? { world, local, fences, fenceStyles, props, flen } : null;
    }

    // ---- fences ----
    // the back yard: the lot line behind a cut across the lot, closed against the house; the cut
    // stays behind the end of the driveway so the fence never crosses it
    // (a regional pack may wall its back yards its own way, biome.backFence: {share, styles}: the
    // Desert Southwest's block walls round every yard)
    const bf = MB.buildings && MB.buildings.biome(biome) ? MB.buildings.biome(biome).backFence : null;
    const backStyle = jpStyle ? (jpTrad && rng() < 0.55 ? 'bamboo-fence' : grand ? weighted([['block-wall', 2], ['hedge-tall', 1], ['bamboo-fence', 1.5]]) : bf && bf.styles ? weighted(bf.styles) : 'block-wall')
      : bf && bf.styles && !grand ? weighted(bf.styles)
      // (a desert estate: stone or block walls, iron; no hedges in the desert)
      : grand && packB && packB.garden === 'desert' ? weighted([['block-wall', 2], ['stone-wall', 2], ['wrought-iron', 1]])
      : mountain ? weighted(grand ? [['buck-and-rail', 3], ['stone-wall', 1.5], ['split-rail', 1]] : [['buck-and-rail', 2], ['split-rail', 2], ['privacy', 1.5]])
      : grand ? weighted([['hedge-tall', 3], ['brick-wall', 2], ['stone-wall', 2], ['wrought-iron', 1]])
      : colonial ? weighted([['privacy', 3], ['picket', 3], ['stone-wall', 1.5], ['hedge-low', 1], ['brick-wall', 1]])
        : weighted([['privacy', 5], ['chain-link', 2], ['picket', 1.5], ['split-rail', 1], ['hedge-tall', 1], ['ranch', 0.7]]);
    if (back > 3 && rng() < (bf && bf.share != null ? bf.share : grand ? 0.75 : party ? 0.8 : colonial ? 0.6 : 0.55)) {
      let cut = be.v0 + (be.v1 - be.v0) * (0.35 + rng() * 0.3);
      if (drive) cut = Math.max(cut, drive.v1 + 0.4);
      // (nor through a yard tree's trunk: the cut moves back behind any tree standing on it, in the
      // side yards, or anywhere across the lot once the cut is behind the house)
      for (let pass = 0; pass < 6; pass++) {
        const hit = trees.find((t) => Math.abs(t[1] - cut) < 0.9 && (cut >= be.v1 || t[0] < be.u0 - 0.2 || t[0] > be.u1 + 0.2));
        if (!hit) break;
        cut = hit[1] + 0.95;
      }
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
    // (a type may have its own: a temple's plastered wall, type.frontFence, wins over the pack's)
    const ff = type.frontFence || ((MB.buildings && MB.buildings.biome(biome)) ? MB.buildings.biome(biome).frontFence : null);
    // a ranch on a valley lot (biome.ranchGate): a log entry gate over the driveway at the lot line,
    // a buck-and-rail fence along the front running up to its posts (its own roll: nothing else moves)
    const gateR = packB && packB.ranchGate && drive && !party && front >= 7 && le.u1 - le.u0 >= 20 ? MB.buildings.rng(b.seed, 'ranch-gate') : null;
    const gate = !!(gateR && gateR() < 0.3);
    if ((!party || ff) && front >= 2.6 && (gate || rng() < (ff ? ff.share : grand ? 0.6 : colonial ? 0.45 : 0.28))) {
      const style = gate ? 'buck-and-rail' : jpTrad && !type.frontFence && rng() < 0.55 ? 'hedge-ikegaki' : ff ? (ff.styles.length === 1 ? ff.styles[0][0] : weighted(ff.styles))
        : packB && packB.garden === 'desert' ? weighted([['stone-wall', 3], ['wrought-iron', 3]]) // (no hedges, no pickets in the desert)
        : mountain ? weighted([['buck-and-rail', 3], ['split-rail', 2], ['stone-wall', grand ? 1.5 : 0.4]])
        : grand ? weighted([['stone-wall', 3], ['wrought-iron', 2], ['hedge-low', 2]])
        : colonial ? weighted([['picket', 5], ['wrought-iron', 2], ['stone-wall', 1.5], ['hedge-low', 1]])
          : weighted([['picket', 4], ['hedge-low', 2], ['split-rail', 1.5], ['ranch', 1]]);
      const vF = 0.45, gaps = [];
      if (walk) gaps.push([walk.u0 - 0.35, walk.u1 + 0.35]);
      if (drive) gaps.push(gate ? [drive.u0 - 0.45, drive.u1 + 0.45] : [drive.u0 - 0.3, drive.u1 + 0.3]);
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
      // the gate: a log post each side of the drive on the fence line, a beam across 4.6 m up for
      // a stock trailer to pass under, the ranch's name board hung from it
      if (gate) {
        const pu0 = drive.u0 - 0.45, pu1 = drive.u1 + 0.45, f = frontAt((drive.u0 + drive.u1) / 2), gv = f == null ? null : f + vF;
        const postOk = (pu) => inLot(pu, gv) && !nearTree(pu, gv, 1.0) && !onRect(walk, pu, gv, 0.3) && !inHouse(pu, gv);
        if (gv != null && gv < be.v0 - 3 && postOk(pu0) && postOk(pu1)) props.push({ t: 'ranchgate', u0: U.r2(pu0), u1: U.r2(pu1), v: U.r2(gv), h: 4.6, name: RANCH_NAMES[Math.floor(gateR() * RANCH_NAMES.length)], line: RANCH_LINES[Math.floor(gateR() * RANCH_LINES.length)] });
      }
      // Okinawa: a hinpun, the screen wall standing free just inside the gateway, square across the
      // walk halfway to the door (type.odds.hinpun; its own roll)
      const hod = (type.odds || {}).hinpun;
      if (walk && hod && be.v0 - le.v0 >= 3.6 && MB.buildings.rng(b.seed, 'hinpun')() < hod) {
        const hu = (walk.u0 + walk.u1) / 2, f = frontAt(hu), hv = f == null ? null : (f + vF + be.v0) / 2;
        if (hv != null && inLot(hu - 1.7, hv) && inLot(hu + 1.7, hv)) {
          fences.push([world(hu - 1.6, hv), world(hu + 1.6, hv)].map((p) => [U.r2(p[0]), U.r2(p[1])]));
          fenceStyles.push('hinpun');
        }
      }
      // Okinawa: a pair of shisa on square gateposts either side of the walk through a front wall
      // (biome.gateShisa: how often), one mouth open, one shut; its own roll
      const bio = MB.buildings && MB.buildings.biome ? MB.buildings.biome(biome) : null, ft = MB.fences ? MB.fences.TYPES.find((x) => x.id === style) : null;
      if (walk && bio && bio.gateShisa && ft && ft.kind === 'wall' && MB.buildings.rng(b.seed, 'gate-shisa')() < bio.gateShisa) {
        const sr = MB.buildings.rng(b.seed, 'gate-shisa-look'), SK = ['#b0583a', '#b0583a', '#c08a3a', '#8e8b84', '#4a5a6a'], color = SK[Math.floor(sr() * SK.length)];
        for (const gu of [walk.u0 - 0.3, walk.u1 + 0.3]) {
          const f = frontAt(gu);
          // (never on the drive or the bicycles' spot: a car-bay house's gate opens on its paving)
          const onPave = (rc) => rc && gu > rc.u0 - 0.35 && gu < rc.u1 + 0.35 && f + vF > (rc.v0 || 0) - 0.35 && f + vF < rc.v1 + 0.35;
          if (f == null || !inLot(gu, f + vF) || onPave(drive) || onPave(dr && dr.bikes)) continue;
          props.push({ t: 'shisa', u: gu, v: f + vF, h: ft.height, post: ft.cap || ft.color, color, open: sr() < 0.5 });
        }
      }
    }

    if (r.niwa) { // (laid out as areas: js/niwa.js)
      props.push(...MB.niwa.furnish(b, { le, be, trees, corners: [...fp, ...(gar ? gar.polygon : [])].map((p) => local(p)), bare: (pu, pv) => inLot(pu, pv) && !inHouse(pu, pv) && !onPaving(pu, pv, 0) && !wet(...world(pu, pv)) }));
      return { world, local, fences, fenceStyles, props, flen };
    }
    if (jpStyle) {
      japaneseYard();
      return props.length || fences.length ? { world, local, fences, fenceStyles, props, flen } : null;
    }
    // ---- planting along the front of the house ----
    // (a desert pack's yards, biome.garden 'desert': gravel and desert plants, desertYard below)
    // (San Francisco's, biome.garden 'coastal': the same machinery with the fog belt's plants: desertYard)
    const coastal = !!(packB && packB.garden === 'coastal');
    const desert = coastal || !!(packB && packB.garden === 'desert');
    if (desert) desertYard(true);
    else {
    const plan = weighted([['bed+shrubs', 4], ['shrubs', 3], ['bed', 2], ['none', grand ? 0.3 : 1]]);
    const flowers = [];
    for (let i = 0, n = 2 + Math.floor(rng() * 3); i < n; i++) flowers.push(pick(mountain ? WILDFLOWERS : FLOWERS));
    const shrubCol = pick(mountain ? MTN_SHRUBS : SHRUBS), shrubShape = rng() < 0.3 ? 'cone' : 'round';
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
            if (!clear(su, sv, 0.4, rr) || nearTree(su, sv, 1.2)) continue;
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
      if (clear(cu, cv, 0.5, rr) && !nearTree(cu, cv, 1.5)) { const bp = { t: 'bush', u: cu, v: cv, r: rr, h: rr * (rng() < 0.4 ? 2.8 : 1.6), shape: rng() < 0.4 ? 'cone' : 'round', color: pick(mountain ? MTN_SHRUBS : SHRUBS) }, bc = bp.color; if (mountain && MTN_SHRUBS.indexOf(bc) < 2) bp.sage = true; props.push(bp); }
    }
    // a mountain yard: a boulder or two out front, sagebrush and a wildflower clump by them
    if (mountain && front > 4) for (let i = 0, n = 1 + Math.floor(rng() * 2.4); i < n; i++) {
      const ru = be.u0 + rng() * (be.u1 - be.u0), rv = 1.2 + rng() * Math.max(0.5, be.v0 - 3.2), r = 0.35 + rng() * 0.3;
      if (!clear(ru, rv, r + 0.35, r) || wallD(ru, rv) < r + 0.5 || nearTree(ru, rv, r + 1)) continue; // (its whole drawn reach clear of the walk, the drive and the walls)
      props.push({ t: 'rock', u: ru, v: rv, r, color: pick(MTN_ROCKS) });
      const su = ru + (rng() < 0.5 ? -1 : 1) * (r + 0.55), sr = 0.35 + rng() * 0.2;
      if (clear(su, rv, sr + 0.2, sr) && !nearTree(su, rv, 1.0)) props.push(rng() < 0.6 ? { t: 'bush', u: su, v: rv, r: sr, h: sr * 1.3, shape: 'round', color: pick(MTN_SHRUBS.slice(0, 2)), sage: true } : { t: 'azalea', u: su, v: rv, r: sr, h: sr * 0.6, fine: true, color: '#5a7038', bloom: pick(WILDFLOWERS) });
    }
    }

    // a swimming pool out back (type.odds.pool: a resort villa's, a condo's, now and then a foreign
    // house's): toward the far end of the back yard, clear of the trees (their trunks 1.2 m off its
    // edge), a pair of loungers on its house side; the patio and beds then keep off it
    const pod = (type.odds || {}).pool;
    if (pod && back > 7 && MB.buildings.rng(b.seed, 'pool')() < pod) {
      const pw0 = Math.min(be.u1 - be.u0 - 1, 9 + rng() * 3), pd0 = Math.min(back - 4, 4 + rng() * 1.5), cu = (be.u0 + be.u1) / 2;
      const treeOff = (rc) => trees.every((t) => Math.max(rc.u0 - t[0], 0, t[0] - rc.u1) + Math.max(rc.v0 - t[1], 0, t[1] - rc.v1) > 1.2);
      // (a smaller pool where the trees leave less room)
      search: for (const k of [1, 0.7]) for (const pv1 of [le.v1 - 1.6, le.v1 - 3, le.v1 - 4.5]) for (const du of [0, -2, 2, -4, 4, -6, 6]) {
        const pw = pw0 * k, pd = Math.max(3, pd0 * k);
        const rc = { t: 'pool', u0: cu + du - pw / 2, u1: cu + du + pw / 2, v0: pv1 - pd, v1: pv1 };
        if (pw < 5 || pd < 3 || rc.v0 < be.v1 + 2.5 || !treeOff(rc) || !rectClear({ u0: rc.u0 - 0.6, u1: rc.u1 + 0.6, v0: rc.v0 - 0.6, v1: rc.v1 + 0.6 }, 0.2)) continue;
        pool = rc;
        props.push(rc);
        for (const lu of [rc.u0 + 1.0, rc.u0 + 2.4]) {
          const lv = rc.v0 - 1.5;
          if (clear(lu, lv, 0.3, 1) && !nearTree(lu, lv, 1.2)) props.push({ t: 'lounger', u: lu, v: lv, ang: 0 });
        }
        break search;
      }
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
    if (desert) desertYard(false);
    else if (back > 6 && rng() < (grand ? 0.8 : colonial ? 0.6 : 0.45)) {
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
          // (its reach over its own lot: a bed along a slanting edge keeps a bush off it)
          const bu = (bed.u0 + bed.u1) / 2 + (rng() - 0.5) * (pw * 0.4), bv = (bv0 + bv1) / 2 + 0.15;
          if (lotD(bu, bv) >= rr * 0.6) props.push({ t: 'bush', u: bu, v: bv, r: rr, h: rr * 1.7, shape: 'round', color: bcol });
        }
      }
    }
    // shrubs along the back fence
    if (!desert && fences.length && back > 3 && !border) for (let k = 0, n = 1 + Math.floor(rng() * 4); k < n; k++) {
      const su = le.u0 + 1 + rng() * Math.max(0, le.u1 - le.u0 - 2), sv = le.v1 - 1.0 - rng() * 0.6, rr = 0.45 + rng() * 0.4;
      if (clear(su, sv, 0.5, rr) && !nearTree(su, sv, 1.5) && !props.some((p) => (p.t === 'patio' || p.t === 'pool') && onRect(p, su, sv, 0.6))) props.push({ t: 'bush', u: su, v: sv, r: rr, h: rr * 1.5, shape: 'round', color: pick(SHRUBS) });
    }
    // ---- on the porches: a rocking chair or two, a chair and a side table, a bench ----
    porchSets();
    function porchSets() { porches.forEach((pc, pi) => {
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
    }); }
    if (!props.length && !fences.length) return null;
    return { world, local, fences, fenceStyles, props, flen };

    // A Japanese house's yard: no lawn furniture, no grill, no flower borders. By the front door a
    // row of potted plants against the wall; a clipped evergreen at a corner. Out back the ground
    // is gravel or concrete, washing hangs on a pair of laundry stands, a steel storage shed stands
    // in a back corner; behind an older house (jpTrad) a wooden veranda (engawa) runs along the
    // back wall, a flat stone before it, stepping stones across the gravel to a stone lantern and a
    // water basin, a rock or two and clipped shrubs.
    // A desert yard (biome.garden 'desert': the Desert Southwest, Las Vegas' valley): no lawn, no
    // flower beds, no clipped green shrubs. Out front, decomposed granite in pieces round the walk
    // and the drive, now and then a dry wash of river rock winding across it with boulders at its
    // ends, agaves, barrel cactus and lantana in flower along the house, and out in the yard a
    // prickly pear, a yucca or an ocotillo, on a roomy front a saguaro. Out back (atFront false), a
    // few of the same along the back wall, clear of the patio and the pool.
    //   {t: 'wash', pts: [[u, v]], w} (river rock), {t: 'rock', u, v, r, color} (a boulder),
    //   {t: 'agave', u, v, r, n, spin, color}, {t: 'barrel', u, v, r, h, bloom},
    //   {t: 'prickly', u, v, r, pads: [{du, dv, z, r, a, fruit}]} (a: the way the pad faces),
    //   {t: 'yucca', u, v, r, trunk, n}, {t: 'ocotillo', u, v, r, canes: [{a, lean, h}], bloom},
    //   {t: 'saguaro', u, v, r, h, tr, arms: [{a, z, out, up}]}; lantana is an 'azalea' in flower.
    function desertYard(atFront) {
      // the front door's steps (as japaneseYard)
      const fdoor = (MB.view3d && MB.view3d.doors ? MB.view3d.doors(b) : []).filter((d2) => -(d2.nx * v[0] + d2.ny * v[1]) > 0.3).map((d2) => local([d2.x, d2.y]))[0];
      // nothing on anything else: the plants and boulders by their radius, the wash by its points
      const free = (pu, pv, r) => !(fdoor && Math.abs(pu - fdoor[0]) < 1.0 + r && pv > fdoor[1] - 1.8 - r && pv < fdoor[1] + 0.3) && !props.some((q) => (q.t === 'wash' ? q.pts.some((w2) => Math.hypot(w2[0] - pu, w2[1] - pv) < q.w / 2 + r + 0.1) : q.u != null && q.r != null && Math.hypot(q.u - pu, q.v - pv) < (q.r + r) * 0.8) || ((q.t === 'patio' && q.mat !== 'dg' && q.mat !== 'dg-rose') || q.t === 'pool') && onRect(q, pu, pv, r + 0.3));
      // (the big ones, an ocotillo's canes, a saguaro's arms: their reach clear of the paving and the lot line all round)
      const okAt = (pu, pv, r, treeD) => clear(pu, pv, Math.max(0.25, r * 0.4), r) && wallD(pu, pv) > r + 0.15 && [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([du, dv]) => inLot(pu + du * r * 0.45, pv + dv * r * 0.45)) && !nearTree(pu, pv, treeD != null ? treeD : r + 0.7) && free(pu, pv, r);
      const AGAVE = ['#7f9a8e', '#86a08a', '#6f8f5a', '#8aa39a', '#93a77a'];
      // San Francisco's front gardens (biome.garden 'coastal'): the fog belt's drought plants. An
      // aeonium's rosettes on bare branching stems (green, or the near-black 'Zwartkop'), New Zealand
      // flax's fan of strap leaves (bronze, green or striped), lavender in flower, a hydrangea's big
      // blue or pink heads, an agave
      //   {t: 'aeonium', u, v, r, heads: [{du, dv, h, r}], color}, {t: 'flax', u, v, r, h, n, spin, color, edge}
      const plantAt = (kind, pu, pv) => {
        if (kind === 'aeonium') {
          const r = 0.3 + rng() * 0.2, heads = [];
          if (!okAt(pu, pv, r)) return false;
          for (let k = 0, n = 3 + Math.floor(rng() * 5); k < n; k++) { const a = rng() * Math.PI * 2, o = k ? r * (0.3 + rng() * 0.55) : 0; heads.push({ du: Math.cos(a) * o, dv: Math.sin(a) * o, h: 0.14 + rng() * 0.3, r: 0.1 + rng() * 0.06 }); }
          props.push({ t: 'aeonium', u: pu, v: pv, r, heads, color: rng() < 0.35 ? '#341820' : pick(['#5f8a3a', '#6a9240', '#76984a']) });
          return true;
        }
        if (kind === 'flax') {
          const r = 0.45 + rng() * 0.3;
          if (!okAt(pu, pv, r)) return false;
          const look = weighted([['bronze', 3], ['green', 2], ['striped', 1.5]]);
          props.push({ t: 'flax', u: pu, v: pv, r, h: r * (1.6 + rng() * 0.6), n: 22 + Math.floor(rng() * 10), spin: rng() * Math.PI * 2,
            color: look === 'bronze' ? pick(['#4a2020', '#532426', '#5a2a22']) : look === 'green' ? pick(['#3a5226', '#42582a']) : '#56602e', edge: look === 'striped' ? '#c8b45a' : look === 'green' ? '#7a3a26' : null });
          return true;
        }
        if (kind === 'lavender') { const r = 0.3 + rng() * 0.15; if (!okAt(pu, pv, r)) return false; props.push({ t: 'azalea', u: pu, v: pv, r, h: r * 0.9, fine: true, color: pick(['#7f8c6e', '#86927a']), bloom: pick(['#8a6ad0', '#7a5ac0', '#9a7ad8']) }); return true; }
        if (kind === 'hydrangea') { const r = 0.5 + rng() * 0.2; if (!okAt(pu, pv, r)) return false; props.push({ t: 'azalea', u: pu, v: pv, r, h: r * 0.85, color: pick(['#3f6a35', '#46703a']), bloom: pick(['#7a8ad8', '#6a7ad0', '#e08ab0', '#f2eef0']) }); return true; }
        if (kind === 'agave') { const r = 0.45 + rng() * 0.3; if (!okAt(pu, pv, r)) return false; props.push({ t: 'agave', u: pu, v: pv, r, n: 12 + Math.floor(rng() * 6), spin: rng() * Math.PI * 2, color: pick(AGAVE) }); }
        else if (kind === 'barrel') {
          // one barrel, or a clump of two or three
          const r = 0.22 + rng() * 0.13;
          if (!okAt(pu, pv, r + 0.25)) return false;
          props.push({ t: 'barrel', u: pu, v: pv, r, h: r * (1.2 + rng() * 0.7), bloom: rng() < 0.5 });
          for (let k = 0, n = rng() < 0.5 ? 1 + Math.floor(rng() * 2) : 0; k < n; k++) {
            const a = rng() * Math.PI * 2, r2 = r * (0.55 + rng() * 0.3), du = Math.cos(a) * (r + r2 + 0.06), dv = Math.sin(a) * (r + r2 + 0.06);
            if (clear(pu + du, pv + dv, 0.2, r2) && !props.some((q) => q !== props[props.length - 1] && q.u != null && q.r != null && Math.hypot(q.u - pu - du, q.v - pv - dv) < (q.r + r2) * 0.9)) props.push({ t: 'barrel', u: pu + du, v: pv + dv, r: r2, h: r2 * (1.1 + rng() * 0.5), bloom: rng() < 0.4 });
          }
        } else if (kind === 'lantana') { const r = 0.45 + rng() * 0.25; if (!okAt(pu, pv, r)) return false; props.push({ t: 'azalea', u: pu, v: pv, r, h: r * 0.62, fine: true, color: pick(['#566f34', '#4f6a30', '#5d7738']), bloom: pick(['#f29a2e', '#e8c13a', '#b06bd0', '#f0d84a', '#e8572e']) }); }
        else if (kind === 'yucca') { const r = 0.55 + rng() * 0.2; if (!okAt(pu, pv, r)) return false; props.push({ t: 'yucca', u: pu, v: pv, r, trunk: rng() < 0.5 ? 0.15 : 0.4 + rng() * 0.8, n: 26 + Math.floor(rng() * 8) }); }
        else if (kind === 'prickly') {
          // pads: each an oval r tall, facing a (its plane across that way), leaned tau in its own
          // plane; one or two grow from its top edge, fanned out to either side
          const pads = [];
          const pad = (du, dv, z, r, a, tau, depth) => {
            pads.push({ du, dv, z, r, a, tau, fruit: depth > 0 && rng() < 0.35 });
            if (depth >= 2) return;
            const tx = -Math.sin(a), ty = Math.cos(a), hw = r * 0.78;
            const R = (sx, sz, tt) => [sx * Math.cos(tt) + sz * Math.sin(tt), sz * Math.cos(tt) - sx * Math.sin(tt)];
            for (let k = 0, n = rng() < 0.65 ? 2 : 1; k < n; k++) {
              const sd = n === 2 ? (k ? 1 : -1) : rng() < 0.5 ? 1 : -1, e = sd * (0.45 + rng() * 0.25), r2 = r * (0.82 + rng() * 0.14), tc = tau + sd * (0.35 + rng() * 0.25);
              const [es, ez] = R(Math.sin(e) * hw, Math.cos(e) * r, tau), [cs, cz] = R(0, r2 * 0.82, tc);
              pad(du + tx * (es + cs), dv + ty * (es + cs), z + ez + cz, r2, a + (rng() - 0.5) * 0.7, tc, depth + 1);
            }
          };
          const n0 = 2 + Math.floor(rng() * 2), r0 = 0.18 + rng() * 0.05;
          for (let k = 0; k < n0; k++) { const a = (k / n0) * Math.PI * 2 + rng() * 0.8, o = 0.1 + rng() * 0.12; pad(Math.cos(a) * o, Math.sin(a) * o, r0 * 0.85, r0, a + Math.PI / 2 + (rng() - 0.5) * 0.6, (rng() - 0.5) * 0.5, 0); }
          const r = Math.max(...pads.map((q) => Math.hypot(q.du, q.dv) + q.r * 0.7)) + 0.05;
          if (!okAt(pu, pv, r)) return false;
          props.push({ t: 'prickly', u: pu, v: pv, r, pads });
        } else if (kind === 'ocotillo') {
          const r = 0.8 + rng() * 0.35, canes = [];
          if (!okAt(pu, pv, r, 2.2)) return false;
          for (let k = 0, n = 9 + Math.floor(rng() * 6); k < n; k++) canes.push({ a: (k / n) * Math.PI * 2 + rng() * 0.5, lean: 0.12 + rng() * 0.22, h: 2.0 + rng() * 1.6 });
          props.push({ t: 'ocotillo', u: pu, v: pv, r, canes, bloom: rng() < 0.55 });
        } else if (kind === 'saguaro') {
          // a column with up to three arms, well off the house and the trees
          const r = 0.85, h = 3.4 + rng() * 2.6, tr = 0.2 + rng() * 0.07, arms = [];
          if (!okAt(pu, pv, r, 3.2) || !clear(pu, pv + 2.2, 0.2) || inHouse(pu, pv + 2.4)) return false;
          for (let k = 0, n = h < 4 ? (rng() < 0.5 ? 1 : 0) : 1 + Math.floor(rng() * 3), a0 = rng() * Math.PI * 2; k < n; k++) arms.push({ a: a0 + (k / Math.max(1, n)) * Math.PI * 2 + (rng() - 0.5) * 0.8, z: h * (0.4 + rng() * 0.2), out: 0.35 + rng() * 0.2, up: Math.min(h * 0.4, 0.9 + rng() * 1.2) });
          props.push({ t: 'saguaro', u: pu, v: pv, r, h, tr, arms });
        }
        return true;
      };
      if (!atFront) {
        // out back: a few plants along the back wall
        if (back < 3) return;
        for (let k = 0, n = 1 + Math.floor(rng() * 3); k < n; k++) {
          const pu = le.u0 + 1.2 + rng() * Math.max(0, le.u1 - le.u0 - 2.4), pv = le.v1 - 1.1 - rng() * 0.5;
          plantAt(coastal ? weighted([['flax', 3], ['aeonium', 2], ['hydrangea', 2], ['lavender', 1.5]]) : weighted([['agave', 3], ['prickly', 2], ['yucca', 1.5], ['ocotillo', back > 6 ? 1 : 0]]), pu, pv);
        }
        return;
      }
      if (front < 1.2) return;
      // ---- the ground: decomposed granite in pieces round the walk, the drive and the bicycles ----
      const fv0 = le.v0 + 0.4, fv1 = be.v0 + 0.3, mat = coastal ? (rng() < 0.55 ? 'bark' : 'gravel') : rng() < 0.6 ? 'dg' : 'dg-rose', pieces = [];
      let runs = [[le.u0 + 0.3, le.u1 - 0.3]];
      for (const r2 of [drive, walk, dr && dr.bikes]) if (r2) runs = runs.flatMap(([a, c]) => [[a, Math.min(c, r2.u0 - 0.05)], [Math.max(a, r2.u1 + 0.05), c]]).filter(([a, c]) => c - a > 0.6);
      if (rng() < 0.9) for (const [a, c] of runs) {
        let rc = { t: 'patio', u0: a, u1: c, v0: fv0, v1: fv1, mat };
        const ok = (q) => [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1 - 0.4], [q.u0, q.v1 - 0.4]].every(([pu, pv]) => inLot(pu, pv) && !wet(...world(pu, pv)));
        for (let k = 0; k < 4 && !ok(rc); k++) rc = Object.assign({}, rc, { u0: rc.u0 + 0.25, u1: rc.u1 - 0.25, v0: rc.v0 + 0.2 });
        if (rc.u1 - rc.u0 > 0.6 && rc.v1 - rc.v0 > 0.8 && ok(rc)) { props.push(rc); pieces.push(rc); }
      }
      // ---- a dry wash of river rock across the widest piece, a boulder at each end ----
      const big = pieces.slice().sort((p2, q2) => q2.u1 - q2.u0 - (p2.u1 - p2.u0))[0];
      const yv1 = be.v0 - 1.4; // (the house's planting strip stays clear)
      if (!coastal && big && big.u1 - big.u0 > 4 && yv1 - big.v0 > 2.2 && rng() < 0.6) {
        const w = 0.6 + rng() * 0.35, amp = Math.min(0.55, (yv1 - big.v0 - w) / 2 - 0.15), vm = (big.v0 + yv1) / 2, ph = rng() * Math.PI * 2;
        let best = [], cur = [];
        for (let pu = big.u0 + 0.5; pu <= big.u1 - 0.5; pu += 0.45) {
          const pv = vm + amp * Math.sin(ph + (pu - big.u0) * 0.9);
          if (clear(pu, pv, 0.15, w / 2) && !nearTree(pu, pv, w / 2 + 0.4) && free(pu, pv, w / 2)) cur.push([U.r2(pu), U.r2(pv)]);
          else { if (cur.length > best.length) best = cur; cur = []; }
        }
        if (cur.length > best.length) best = cur;
        if (best.length >= 6) {
          props.push({ t: 'wash', pts: best, w });
          for (const e of [best[0], best[best.length - 1]]) {
            const rr = 0.28 + rng() * 0.22, sd = rng() < 0.5 ? 1 : -1, bu = e[0], bv = e[1] + sd * (w / 2 + rr * 0.6);
            if (okAt(bu, bv, rr, rr + 0.5)) props.push({ t: 'rock', u: bu, v: bv, r: rr, color: pick(['#9c7d62', '#8f7a68', '#a48a6e', '#7d6a5a']) });
          }
        }
      }
      // ---- along the house: agaves, barrel cactus and lantana, round the walk and the porch ----
      const walkMid = walk ? (walk.u0 + walk.u1) / 2 : null, fpc = porches.find((pc) => pc.pa.front);
      for (let pu = be.u0 + 0.6; pu <= be.u1 - 0.5; pu += 1.4 + rng() * 0.8) {
        if (walkMid != null && Math.abs(pu - walkMid) < 1.3) continue;
        if (fpc && pu > fpc.u0 - 0.6 && pu < fpc.u1 + 0.6) continue;
        if (rng() < 0.2) continue;
        let sv = be.v0 - 0.85;
        // (follow the wall: a little further out where the house steps forward)
        for (let k = 0; k < 4 && inHouse(pu, sv + 0.35); k++) sv -= 0.4;
        if (sv < le.v0 + 0.8) continue;
        plantAt(coastal ? weighted([['aeonium', 3], ['flax', 2.5], ['lavender', 2.5], ['hydrangea', 1.5], ['agave', 1.5]]) : weighted([['agave', 3], ['barrel', 2.5], ['lantana', 2], ['yucca', 0.8]]), pu, sv);
      }
      // ---- out in the yard: a prickly pear, a yucca, an ocotillo; a saguaro on a roomy front ----
      if (yv1 - le.v0 > 1.8) {
        const spots = [];
        for (let su = le.u0 + 1.2; su <= le.u1 - 1.2; su += 0.7) for (let sv = le.v0 + 1.4; sv <= yv1; sv += 0.7) spots.push([su, sv]);
        for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
        const want = [];
        if (!coastal && (roomy || front > 7) && rng() < 0.45) want.push('saguaro');
        for (let k = 0, n = 1 + Math.floor(rng() * (front > 6 ? 3 : 2)); k < n; k++) want.push(coastal ? weighted([['flax', 3], ['aeonium', 2], ['agave', 1.5], ['hydrangea', 1.5]]) : weighted([['prickly', 3], ['yucca', 2], ['ocotillo', 1.6], ['agave', 1.5], ['barrel', 1]]));
        for (const kind of want) for (const [su, sv] of spots) if (plantAt(kind, su, sv)) break;
        // and a boulder or two
        for (let k = 0, n = rng() < 0.6 ? 1 + Math.floor(rng() * 2) : 0; k < n; k++) {
          const rr = 0.3 + rng() * 0.3;
          for (const [su, sv] of spots) if (okAt(su, sv, rr, rr + 0.5)) { props.push({ t: 'rock', u: su, v: sv, r: rr, color: pick(['#9c7d62', '#8f7a68', '#a48a6e', '#7d6a5a']) }); break; }
        }
      }
    }
    function japaneseYard() {
      const taken = []; // [u0, u1, v0, v1] of what is placed, so nothing stands on anything else
      const free = (u0, u1, v0, v1) => !taken.some((t) => u0 < t[1] && u1 > t[0] && v0 < t[3] && v1 > t[2]);
      const take = (u0, u1, v0, v1) => taken.push([u0, u1, v0, v1]);
      // (Okinawa: a water tank on its stand behind the house, an open stair up the front corner)
      const gtk = MB.view3d && MB.view3d.groundTank ? MB.view3d.groundTank(b) : null, ost = MB.view3d && MB.view3d.outsideStair ? MB.view3d.outsideStair(b) : null;
      // (a headman's gatehouse across the front, buildings.js gatehouse: kept clear, the way through it too)
      const gh = b.resolved && b.resolved.gatehouse;
      // (a shrine's torii, buildings.js shrineTorii: kept clear)
      const tri = b.resolved && b.resolved.torii;
      if (tri) { const qs = tri.poly.map((p) => local(p)), us = qs.map((q) => q[0]), vs = qs.map((q) => q[1]); take(Math.min(...us) - 0.8, Math.max(...us) + 0.8, Math.min(...vs) - 1.2, Math.max(...vs) + 1.2); }
      let ghV1 = null;
      if (gh) { const qs = gh.poly.map((p) => local(p)), us = qs.map((q) => q[0]), vs = qs.map((q) => q[1]); ghV1 = Math.max(...vs); take(Math.min(...us) - 0.6, Math.max(...us) + 0.6, Math.min(...vs) - 1.2, Math.max(...vs) + 1.2); }
      if (gtk) { const q = local([gtk.x, gtk.y]); take(q[0] - gtk.r - 0.3, q[0] + gtk.r + 0.3, q[1] - gtk.r - 0.3, q[1] + gtk.r + 0.3); }
      if (ost) { const qs = ost.quad.map((p) => local(p)), us = qs.map((q) => q[0]), vs = qs.map((q) => q[1]); take(Math.min(...us) - 0.2, Math.max(...us) + 0.2, Math.min(...vs) - 0.2, Math.max(...vs) + 0.2); }
      // (Snow Country: a wind lobby at the front door, the oil tank on its legs beside the house)
      const lob = MB.view3d && MB.view3d.windLobby ? MB.view3d.windLobby(b) : null, otk = MB.view3d && MB.view3d.oilTank ? MB.view3d.oilTank(b) : null;
      if (lob) { const qs = lob.quad.map((p) => local(p)), us = qs.map((q) => q[0]), vs = qs.map((q) => q[1]); take(Math.min(...us) - 0.4, Math.max(...us) + 0.4, Math.min(...vs) - 0.4, Math.max(...vs) + 1.2); }
      if (otk) { const q = local([otk.x, otk.y]); take(q[0] - otk.r - 0.3, q[0] + otk.r + 0.3, q[1] - otk.r - 0.3, q[1] + otk.r + 0.3); }
      // (Onsen Towns: the bathhouse's curved gable over its door, the tourist office's foot bath)
      for (const g of MB.view3d && MB.view3d.frontExtras ? MB.view3d.frontExtras(b) : []) { const qs = g.quad.map((p) => local(p)), us = qs.map((q) => q[0]), vs = qs.map((q) => q[1]); take(Math.min(...us) - 0.4, Math.max(...us) + 0.4, Math.min(...vs) - 0.4, Math.max(...vs) + 0.6); }
      const okAt = (pu, pv, r, pad) => clear(pu, pv, pad != null ? pad : 0.1) && lotD(pu, pv) >= r * 0.6 && !nearTree(pu, pv, r + 0.3) && clear(pu - r, pv - r, 0.05) && clear(pu + r, pv + r, 0.05) && free(pu - r, pu + r, pv - r, pv + r);
      const pot = (pu, pv, small) => {
        const r0 = (small ? 0.11 : 0.13) + rng() * 0.09, h = r0 * 1.6 + rng() * 0.2;
        props.push({ t: 'pot', u: pu, v: pv, r: r0, h, pot: pick(JP_POTS), color: pick(JP_LEAF), bloom: rng() < 0.35 ? pick(JP_BLOOM) : null });
        take(pu - r0, pu + r0, pv - r0, pv + r0);
        return r0;
      };
      // the front door's steps (view3d liftedDoors: the door's width and 0.3 m either side, up to
      // about 1.5 m out): nothing is set on them or hard against them
      const fdoor = (MB.view3d && MB.view3d.doors ? MB.view3d.doors(b) : []).filter((d2) => -(d2.nx * v[0] + d2.ny * v[1]) > 0.3).map((d2) => local([d2.x, d2.y]))[0];
      if (fdoor) take(fdoor[0] - 1.0, fdoor[0] + 1.0, fdoor[1] - 1.8, fdoor[1] + 0.2);
      // (the amahaji's eave and posts along the front wall, view3d V3.AMAHAJI out)
      if ((b.resolved.features || []).includes('amahaji')) take(be.u0 - 0.3, be.u1 + 0.3, be.v0 - (MB.view3d ? MB.view3d.AMAHAJI || 1.8 : 1.8) - 0.3, be.v0);
      // ---- the front: potted plants along the wall beside the door, on the side away from the car ----
      if (walk && front > 0.6 && rng() < 0.8) {
        const wm = fdoor ? fdoor[0] : (walk.u0 + walk.u1) / 2, side = drive ? ((drive.u0 + drive.u1) / 2 > wm ? -1 : 1) : rng() < 0.5 ? -1 : 1;
        let pu = side > 0 ? Math.max(walk.u1, wm + 1.0) + 0.4 : Math.min(walk.u0, wm - 1.0) - 0.4;
        const pv = be.v0 - 0.48;
        // a stepped plant stand against the wall, its two shelves of small pots; else pots in a row
        // (a narrower stand where the wide one won't fit)
        const stand = rng() < 0.4, sw0 = 0.9 + rng() * 0.5, fits = (w2) => { const u2 = pu + side * (w2 / 2 - 0.1); return okAt(u2 - w2 / 2 + 0.1, be.v0 - 0.4, 0.25, 0.1) && okAt(u2 + w2 / 2 - 0.1, be.v0 - 0.4, 0.25, 0.1) && !onRect(drive, u2, be.v0 - 0.4, w2 / 2 + 0.2); };
        const sw = stand ? [sw0, 0.7].find(fits) : null, su = sw ? pu + side * (sw / 2 - 0.1) : 0;
        if (sw) {
          const pots = [];
          for (const tier of [0, 1]) for (let o = -sw / 2 + 0.14; o < sw / 2 - 0.1; o += 0.22 + rng() * 0.06) pots.push({ o, tier, r: 0.08 + rng() * 0.03, pot: pick(JP_POTS), color: pick(JP_LEAF), bloom: rng() < 0.4 ? pick(JP_BLOOM) : null });
          props.push({ t: 'potstand', u: su, v: be.v0 - 0.42, w: sw, pots });
          take(su - sw / 2, su + sw / 2, be.v0 - 0.7, be.v0);
        } else for (let k = 0, n = 3 + Math.floor(rng() * 5); k < n; k++) {
          if (!okAt(pu, pv, 0.2, 0.12) || onRect(drive, pu, pv, 0.3)) break;
          pu += side * (pot(pu, pv) * 2 + 0.12);
        }
      }
      // the front garden, where there is one: a pine or holly clipped into cloud pads (niwaki) or a
      // low clipped azalea, in the stretch of the front away from the car, the walk and the pots
      const niwaki = (pu, pv, hgt) => {
        const pads = [{ du: 0, dv: 0, z: hgt - 0.25, r: 0.45 + rng() * 0.12 }], n = 2 + Math.floor(rng() * 3), a0 = rng() * Math.PI * 2;
        for (let k = 0; k < n; k++) {
          const a = a0 + (k / n) * Math.PI * 2 + (rng() - 0.5) * 0.8, o = 0.4 + rng() * 0.3;
          pads.push({ du: Math.cos(a) * o, dv: Math.sin(a) * o, z: hgt * (0.4 + (k / n) * 0.36 + rng() * 0.06), r: 0.32 + rng() * 0.14 });
        }
        props.push({ t: 'niwaki', u: pu, v: pv, h: hgt, pads, color: pick(['#2f4f2c', '#36583a', '#3d5f34', '#2b4a33']) });
        take(pu - 0.75, pu + 0.75, pv - 0.75, pv + 0.75);
      };
      const azalea = (pu, pv, rr) => {
        props.push({ t: 'azalea', u: pu, v: pv, r: rr, h: rr * 0.75, color: pick(['#3f6a35', '#486f38', '#3a6233']), bloom: rng() < 0.6 ? pick(['#e0457b', '#f07aa8', '#c93d8f', '#f5f2ea', '#e8533f']) : null });
        take(pu - rr, pu + rr, pv - rr, pv + rr);
      };
      // a farmhouse's work yard (type.farmYard, rural Japan: the niwa): the open ground between the
      // road and the house, packed earth and gravel side to side, where the rice is threshed and dried;
      // a stack of firewood against the side of the house, a hazekake rack along one edge
      if (type.farmYard && front > 6 && MB.buildings.rng(b.seed, 'farmYard')() < type.farmYard) {
        const fv0 = ghV1 != null ? ghV1 + 1.4 : le.v0 + 1.0, fv1 = be.v0 - 0.4;
        let rc = { t: 'patio', u0: le.u0 + 0.6, u1: le.u1 - 0.6, v0: fv0, v1: fv1, mat: 'earth' };
        const ok = (q) => [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]].every(([pu, pv]) => inLot(pu, pv) && !wet(...world(pu, pv)));
        for (let k = 0; k < 6 && !ok(rc); k++) rc = Object.assign({}, rc, { u0: rc.u0 + 0.3, u1: rc.u1 - 0.3, v0: rc.v0 + 0.2 });
        const yardOk = fv1 - fv0 > 2 && ok(rc);
        if (yardOk) props.push(rc);
        for (const sd of rng() < 0.5 ? [-1, 1] : [1, -1]) {
          const su = sd > 0 ? be.u1 + 0.5 : be.u0 - 0.5, len = Math.min(3.2, be.v1 - be.v0 - 1.5), sv = be.v0 + 0.8 + len / 2;
          if (len > 1.5 && okAt(su, sv - len / 2 + 0.3, 0.3, 0.05) && okAt(su, sv + len / 2 - 0.3, 0.3, 0.05)) {
            props.push({ t: 'woodpile', u: su, v: sv, len, h: 1.1 + rng() * 0.4 });
            take(su - 0.4, su + 0.4, sv - len / 2, sv + len / 2);
            break;
          }
        }
        if (rng() < 0.5) {
          const hu = rng() < 0.5 ? le.u0 + 1.2 : le.u1 - 1.2, hv = (fv0 + fv1) / 2, len = Math.min(8, fv1 - fv0 - 1.5);
          const along = () => { for (let o = -len / 2; o <= len / 2 + 0.01; o += 0.8) if (!okAt(hu, hv + o, 0.3, 0.05)) return false; return true; };
          if (len > 3 && along()) { props.push({ t: 'hazekake', u: hu, v: hv, len, h: 1.7 }); take(hu - 0.4, hu + 0.4, hv - len / 2, hv + len / 2); }
        }
        if (yardOk) take(rc.u0, rc.u1, rc.v0, rc.v1); // (the open yard: nothing planted on it)
      }
      // the front yard's ground: gravel more often than grass, laid in pieces between the walk, the
      // car's paving and the bicycles
      if (front > 1.2 && rng() < (jpTrad ? 0.75 : 0.55) && !(type.farmYard && front > 6)) {
        const fv0 = le.v0 + 0.5, fv1 = be.v0 + 0.3;
        let runs = [[le.u0 + 0.3, le.u1 - 0.3]];
        for (const r2 of [drive, walk, dr && dr.bikes]) if (r2) runs = runs.flatMap(([a, c]) => [[a, Math.min(c, r2.u0 - 0.05)], [Math.max(a, r2.u1 + 0.05), c]]).filter(([a, c]) => c - a > 0.6);
        for (const [a, c] of runs) {
          let rc = { t: 'patio', u0: a, u1: c, v0: fv0, v1: fv1, mat: 'gravel' };
          const ok = (q) => [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1 - 0.4], [q.u0, q.v1 - 0.4]].every(([pu, pv]) => inLot(pu, pv) && !wet(...world(pu, pv)));
          for (let k = 0; k < 4 && !ok(rc); k++) rc = Object.assign({}, rc, { u0: rc.u0 + 0.25, u1: rc.u1 - 0.25, v0: rc.v0 + 0.2 });
          if (rc.u1 - rc.u0 > 0.6 && rc.v1 - rc.v0 > 0.8 && ok(rc)) props.push(rc);
        }
      }
      if (front > 1.5) {
        const fv = be.v0 - Math.min(front * 0.5, 1.5), spots = [];
        for (let su = le.u0 + 0.8; su <= le.u1 - 0.8; su += 0.5) if (okAt(su, fv, 0.6, 0.35) && !nearTree(su, fv, 1.6)) spots.push(su);
        if (spots.length) {
          // the spot furthest from the walk, else the first
          const wm = walk ? (walk.u0 + walk.u1) / 2 : (le.u0 + le.u1) / 2;
          spots.sort((p2, q2) => Math.abs(q2 - wm) - Math.abs(p2 - wm));
          const su = spots[0];
          if (front > 2.0 && rng() < 0.65) niwaki(su, fv, 1.4 + rng() * 1.0);
          else azalea(su, fv, 0.4 + rng() * 0.2);
          // and sometimes an azalea or two beside it
          for (let k = 0, n = rng() < 0.5 ? 1 + Math.floor(rng() * 2) : 0; k < n; k++) {
            const au = su + (su < wm ? 1 : -1) * (0.9 + k * 0.8), rr = 0.3 + rng() * 0.15;
            if (okAt(au, fv + 0.2, rr, 0.3)) azalea(au, fv + 0.2, rr);
          }
        }
      }
      // beside the house at a front corner, now and then a low azalea
      if (front > 1.0) for (const cu of [be.u0 - 0.55, be.u1 + 0.55]) {
        if (rng() > 0.3) continue;
        const cv = be.v0 + 0.3 + rng() * 0.6, rr = 0.3 + rng() * 0.15;
        if (okAt(cu, cv, rr, 0.3) && !nearTree(cu, cv, 1.2)) azalea(cu, cv, rr);
      }
      // ---- out back ----
      if (back < 1.0) return;
      const yu0 = le.u0 + 0.3, yu1 = le.u1 - 0.3, yv1 = le.v1 - 0.3;
      const inYard = (rc) => [[rc.u0, rc.v0], [rc.u1, rc.v0], [rc.u1, rc.v1], [rc.u0, rc.v1]].every(([pu, pv]) => inLot(pu, pv) && !wet(...world(pu, pv)));
      // the ground: gravel or concrete wall to wall (under the house it is hidden); gravel under a
      // seaside lot's black pines (treegen.js SEA_PINES)
      const ground = jpTrad || (MB.treegen && MB.treegen.seaPines && MB.treegen.seaPines(b)) ? 'gravel' : weighted([['gravel', 4], ['concrete', 2.5], ['none', 0.6]]);
      if (ground !== 'none') {
        let rc = { t: 'patio', u0: yu0, u1: yu1, v0: be.v1 - 0.3, v1: yv1, mat: ground };
        for (let k = 0; k < 4 && !inYard(rc); k++) rc = { t: 'patio', u0: rc.u0 + 0.3, u1: rc.u1 - 0.3, v0: rc.v0, v1: rc.v1 - 0.2, mat: ground };
        if (rc.v1 - rc.v0 > 1 && rc.u1 - rc.u0 > 1.5 && inYard(rc)) props.push(rc);
      }
      // the house's own stretch of back wall, and its back door (yard.js extraDoors)
      const hu0 = Math.max(be.u0, yu0) + 0.3, hu1 = Math.min(be.u1, yu1) - 0.3;
      const bfp = MB.yard && MB.yard.built ? MB.yard.built(b).resolved.footprint : fp;
      const cfp = MB.yard && MB.yard.ccw ? MB.yard.ccw(bfp) : bfp;
      const xd = MB.yard && MB.yard.extraDoors ? MB.yard.extraDoors(b, cfp).find((x) => x.side === 'rear') : null;
      let door = null;
      if (xd) {
        const p0 = cfp[xd.i], p1 = cfp[(xd.i + 1) % cfp.length], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
        door = local([p0[0] + ((p1[0] - p0[0]) * xd.d) / len, p0[1] + ((p1[1] - p0[1]) * xd.d) / len]);
        take(door[0] - 0.9, door[0] + 0.9, be.v1 - 0.2, be.v1 + 1.6); // its steps and a way out
      }
      // an older house: the veranda along the back wall, on the longer side of the back door
      let ver = null;
      if (jpTrad && back > 2.6) {
        let e0 = hu0, e1 = hu1;
        if (door && door[0] > e0 && door[0] < e1) (door[0] - e0 > e1 - door[0] ? (e1 = door[0] - 1.0) : (e0 = door[0] + 1.0));
        const wallAt = (pu) => inHouse(pu, be.v1 - 0.45);
        while (e0 < e1 && !wallAt(e0)) e0 += 0.3;
        while (e1 > e0 && !wallAt(e1)) e1 -= 0.3;
        if (e1 - e0 >= 2.2) {
          ver = { t: 'patio', u0: e0, u1: e1, v0: be.v1 - 0.05, v1: be.v1 + 0.9, mat: 'engawa', lift: 0.25 };
          props.push(ver);
          take(e0, e1, be.v1 - 0.2, be.v1 + 1.0);
        }
      }
      // a merchant's storehouse (type.kura): a two-storey plastered kura in a back corner, its door
      // toward the house, first in the yard so the rest plants round it
      const kuraOdds = dsg && dsg.yardKura != null ? dsg.yardKura : type.kura;
      if (kuraOdds && back > 6 && (kuraOdds === true || kuraOdds >= 1 || MB.buildings.rng(b.seed, 'kura')() < kuraOdds)) {
        const w = 3.6, d = 4.2, h = 5.4, right = rng() < 0.5;
        // (the back corners; a kura the type or design always wants tries further in and the middle too)
        const spots = [right, !right].map((r2) => [r2 ? yu1 - w / 2 - 0.2 : yu0 + w / 2 + 0.2, yv1 - d / 2 - 0.2]);
        if (kuraOdds >= 1) for (const sd of [1, -1]) for (const fv of [0.75, 0.35]) spots.push([sd > 0 ? be.u1 + 0.9 + w / 2 : be.u0 - 0.9 - w / 2, be.v0 + (be.v1 - be.v0) * fv]); // (beside the house)
        if (kuraOdds >= 1) for (const k2 of [2, 4]) spots.push([yu1 - w / 2 - 0.2 - k2, yv1 - d / 2 - 0.2], [yu0 + w / 2 + 0.2 + k2, yv1 - d / 2 - 0.2], [(yu0 + yu1) / 2 + (right ? k2 : -k2) - 3, yv1 - d / 2 - 0.2]);
        for (const [su, sv] of spots) {
          if (sv - d / 2 < be.v1 + 1.6 && su + w / 2 > be.u0 - 0.5 && su - w / 2 < be.u1 + 0.5) continue; // (not into the house)
          const corners = [[su - w / 2, sv - d / 2], [su + w / 2, sv - d / 2], [su + w / 2, sv + d / 2], [su - w / 2, sv + d / 2]];
          if (corners.every(([cu, cv]) => okAt(cu, cv, 0.1, 0.05)) && free(su - w / 2 - 0.4, su + w / 2 + 0.4, sv - d / 2 - 1.2, sv + d / 2 + 0.4) && !trees.some((q) => q[0] > su - w / 2 - 0.6 && q[0] < su + w / 2 + 0.6 && q[1] > sv - d / 2 - 0.6 && q[1] < sv + d / 2 + 0.6)) {
            props.push({ t: 'kura', u: su, v: sv, w, d, h });
            take(su - w / 2 - 0.4, su + w / 2 + 0.4, sv - d / 2 - 1.2, sv + d / 2 + 0.4);
            break;
          }
        }
      }
      // a fire pond (a design's firePond: a gassho village keeps water by every house): a stone-
      // curbed pool of still water in the side yard, else out back, clear of the house and the kura
      if (dsg && dsg.firePond) {
        const w = 4.2, d = 2.8, spots = [];
        for (const sd of [1, -1]) spots.push([sd > 0 ? be.u1 + 1.2 + w / 2 : be.u0 - 1.2 - w / 2, (be.v0 + be.v1) / 2]);
        spots.push([(be.u0 + be.u1) / 2, be.v1 + 1.6 + d / 2]);
        for (const sd of [1, -1]) spots.push([sd > 0 ? be.u1 + 1.2 + w / 2 : be.u0 - 1.2 - w / 2, be.v0 + d / 2 + 0.5], [sd > 0 ? be.u1 + 1.2 + w / 2 : be.u0 - 1.2 - w / 2, be.v1 - d / 2 - 0.5]); // (further along the side yards)
        for (const [su, sv] of spots) {
          const corners = [[su - w / 2, sv - d / 2], [su + w / 2, sv - d / 2], [su + w / 2, sv + d / 2], [su - w / 2, sv + d / 2]];
          if (corners.every(([cu, cv]) => okAt(cu, cv, 0.1, 0.05)) && free(su - w / 2 - 0.4, su + w / 2 + 0.4, sv - d / 2 - 0.4, sv + d / 2 + 0.4) && !trees.some((q) => q[0] > su - w / 2 - 1 && q[0] < su + w / 2 + 1 && q[1] > sv - d / 2 - 1 && q[1] < sv + d / 2 + 1)) {
            props.push({ t: 'firepond', u: su, v: sv, w, d });
            take(su - w / 2 - 0.4, su + w / 2 + 0.4, sv - d / 2 - 0.4, sv + d / 2 + 0.4);
            break;
          }
        }
      }
      // a village house's kitchen house (type.kitchenHouse, the toora): a smaller red-tile building
      // on the west side of the main house, beside it where the side yard is wide enough, else in
      // the west corner out back; it dodges the windbreak's trunks
      if (type.kitchenHouse && MB.buildings.rng(b.seed, 'toora')() < type.kitchenHouse) {
        // (a smaller one, a little nearer the house, where the yard behind is shallow: a tile house's)
        const small = yv1 - be.v1 < 8, o0 = world(0, 0), o1 = world(1, 0), west = o1[0] - o0[0] < 0 ? 1 : -1, w = small ? 3.0 : 3.4, d = small ? 3.4 : 4.2, h = 2.5, gap = small ? 0.9 : 1.2;
        const fits = (su, sv) => sv - d / 2 > be.v0 && [[su - w / 2, sv - d / 2], [su + w / 2, sv - d / 2], [su + w / 2, sv + d / 2], [su - w / 2, sv + d / 2]].every(([cu, cv]) => inLot(cu, cv) && !inHouse(cu, cv)) && free(su - w / 2 - 0.4, su + w / 2 + 0.4, sv - d / 2 - 0.4, sv + d / 2 + 0.4) && !trees.some((q) => q[0] > su - w / 2 - 1.5 && q[0] < su + w / 2 + 1.5 && q[1] > sv - d / 2 - 1.5 && q[1] < sv + d / 2 + 1.5);
        const cands = [];
        for (let k = 0; k <= 6; k++) cands.push([west > 0 ? be.u1 + 0.7 + w / 2 + k * 0.4 : be.u0 - 0.7 - w / 2 - k * 0.4, (be.v0 + be.v1) / 2 + 0.5]);
        for (let k = 0; k <= 14; k++) for (const dv of [0, 0.8, 1.6]) cands.push([west > 0 ? yu1 - w / 2 - 0.3 - k * 0.5 : yu0 + w / 2 + 0.3 + k * 0.5, be.v1 + gap + d / 2 + dv]); // (in from the west corner as far as the house's middle)
        // (always wholly on the west side of the house's middle: out back, in from the west corner no
        // further than that)
        const hm = (be.u0 + be.u1) / 2, onWest = (su) => (west > 0 ? su - w / 2 >= hm : su + w / 2 <= hm);
        const at2 = cands.find(([su, sv]) => onWest(su) && fits(su, sv));
        if (at2) {
          props.push({ t: 'toora', u: at2[0], v: at2[1], w, d, h });
          take(at2[0] - w / 2 - 0.4, at2[0] + w / 2 + 0.4, at2[1] - d / 2 - 0.6, at2[1] + d / 2 + 0.4);
        }
      }
      // laundry: two stands and two poles along the back of the house, washing on most days
      if (back > 1.5 && rng() < 0.75) {
        // as near the house as it fits: out past the veranda and the back door's steps, or shorter
        // and to one side of them
        let len = Math.min(3.4, hu1 - hu0), lu = (hu0 + hu1) / 2, lv = null;
        // (and no tree anywhere along the line, not only at its two stands)
        const fits = (cu, cv, cl) => cl > 1.4 && cv < yv1 - 0.35 && okAt(cu - cl / 2, cv, 0.25, 0.1) && okAt(cu + cl / 2, cv, 0.25, 0.1) && free(cu - cl / 2 - 0.2, cu + cl / 2 + 0.2, cv - 0.35, cv + 0.35) && !trees.some((q) => q[0] > cu - cl / 2 - 0.6 && q[0] < cu + cl / 2 + 0.6 && Math.abs(q[1] - cv) < 0.7);
        for (const dv of [0.9, 1.3, 1.8, 2.4]) {
          const cv = be.v1 + dv + (ver ? 0.7 : 0);
          if (fits(lu, cv, len)) { lv = cv; break; }
          if (door) {
            // beside the door: the wider side
            const a = door[0] - hu0 > hu1 - door[0], c0 = a ? hu0 : door[0] + 1.0, c1 = a ? door[0] - 1.0 : hu1, cl = Math.min(3.4, c1 - c0);
            if (fits((c0 + c1) / 2, cv, cl)) { lu = (c0 + c1) / 2; len = cl; lv = cv; break; }
          }
        }
        if (lv != null) {
          const wash = [];
          if (rng() < 0.75) {
            let o = -len / 2 + 0.25;
            while (o < len / 2 - 0.4 && wash.length < 8) {
              const towel = rng() < 0.5, w = towel ? 0.35 + rng() * 0.25 : 0.5 + rng() * 0.15, h = towel ? 0.45 + rng() * 0.35 : 0.6 + rng() * 0.15;
              if (o + w > len / 2 - 0.15) break;
              wash.push({ o: o + w / 2, w, h, k: pick(JP_WASH), pole: rng() < 0.5 ? 0 : 1 });
              o += w + 0.06 + rng() * 0.25;
            }
          }
          props.push({ t: 'laundry', u: lu, v: lv, len, wash });
          take(lu - len / 2 - 0.2, lu + len / 2 + 0.2, lv - 0.35, lv + 0.35);
        }
      }
      // a steel storage shed in a back corner, its doors to the house
      let shedRight = null;
      if (back > 1.9 && rng() < 0.6) {
        const w = 1.2 + rng() * 0.8, d = 0.75 + rng() * 0.15, h = 1.6 + rng() * 0.3, right = rng() < 0.5;
        for (const r2 of [right, !right]) {
          const su = r2 ? yu1 - w / 2 : yu0 + w / 2, sv = yv1 - d / 2;
          if (sv - d / 2 < be.v1 + 0.5) break;
          if (okAt(su - w / 2 + 0.1, sv, 0.1, 0.05) && okAt(su + w / 2 - 0.1, sv, 0.1, 0.05) && okAt(su, sv - d / 2, 0.05, 0.05) && !nearTree(su, sv, Math.min(w, d) / 2 * 0.7 + 0.3) && free(su - w / 2, su + w / 2, sv - d / 2 - 0.6, sv + d / 2)) { // (and no trunk through its middle)
            props.push({ t: 'shed', u: su, v: sv, w, d, h, color: pick(JP_SHEDS) });
            take(su - w / 2, su + w / 2, sv - d / 2 - 0.6, sv + d / 2);
            shedRight = r2;
            break;
          }
        }
      }
      if (jpTrad && back > 3.2) {
        // a stone lantern in the other back corner, a water basin beside it
        const right = shedRight != null ? !shedRight : rng() < 0.5, sd = right ? -1 : 1;
        const lu = right ? yu1 - 0.6 : yu0 + 0.6, lv = yv1 - 0.6;
        if (okAt(lu, lv, 0.35, 0.1)) {
          props.push({ t: 'lantern', u: lu, v: lv, h: 1.1 + rng() * 0.45 });
          take(lu - 0.35, lu + 0.35, lv - 0.35, lv + 0.35);
          const bu = lu + sd * 0.95, bv = lv - 0.15;
          let goal = [lu + sd * 0.4, lv - 0.8];
          if (okAt(bu, bv, 0.32, 0.1)) { props.push({ t: 'basin', u: bu, v: bv, r: 0.3 }); take(bu - 0.32, bu + 0.32, bv - 0.32, bv + 0.32); goal = [bu, bv - 0.7]; }
          // stepping stones from the veranda (or the back door) out to the basin
          const from = ver ? [(ver.u0 + ver.u1) / 2, ver.v1 + 0.35] : door ? [door[0], be.v1 + 1.7] : null;
          if (from) {
            if (ver && okAt(from[0], from[1], 0.36, 0.05)) { props.push({ t: 'stone', u: from[0], v: from[1], r: 0.36, h: 0.2 }); take(from[0] - 0.36, from[0] + 0.36, from[1] - 0.36, from[1] + 0.36); }
            const dist = Math.hypot(goal[0] - from[0], goal[1] - from[1]), n = Math.floor(dist / 0.62);
            for (let k = 1; k <= n; k++) {
              const t = k / (n + 0.5), zig = (k % 2 ? 1 : -1) * 0.12;
              const dx = (goal[0] - from[0]) / (dist || 1), dy = (goal[1] - from[1]) / (dist || 1);
              const su = from[0] + (goal[0] - from[0]) * t - dy * zig, sv = from[1] + (goal[1] - from[1]) * t + dx * zig, r0 = 0.2 + rng() * 0.08;
              if (!okAt(su, sv, r0, 0.05)) continue;
              props.push({ t: 'stone', u: su, v: sv, r: r0, h: 0.06 });
              take(su - r0, su + r0, sv - r0, sv + r0);
            }
          }
          // a rock or two by the lantern
          for (let k = 0, n = 1 + Math.floor(rng() * 2); k < n; k++) {
            const ru = lu + sd * (0.3 + rng() * 1.4), rv = lv - 0.5 - rng() * 0.9, rr = 0.22 + rng() * 0.22;
            if (okAt(ru, rv, rr, 0.1)) { props.push({ t: 'rock', u: ru, v: rv, r: rr }); take(ru - rr, ru + rr, rv - rr, rv + rr); }
          }
        }
        // clipped shrubs along the back
        for (let k = 0, n = 2 + Math.floor(rng() * 3); k < n; k++) {
          const su = yu0 + 0.5 + rng() * Math.max(0, yu1 - yu0 - 1), sv = yv1 - 0.45 - rng() * 0.8, rr = 0.3 + rng() * 0.3;
          if (okAt(su, sv, rr, 0.2) && !nearTree(su, sv, 1.2)) { props.push({ t: 'bush', u: su, v: sv, r: rr, h: rr * 1.2, shape: 'round', color: pick(JP_LEAF) }); take(su - rr, su + rr, sv - rr, sv + rr); }
        }
      } else if (back > 1.4 && rng() < 0.45) {
        // a newer house: a few pots along the back wall
        let pu = hu0 + 0.3 + rng() * 0.6;
        const pv = be.v1 + 0.3;
        for (let k = 0, n = 2 + Math.floor(rng() * 4); k < n && pu < hu1; k++) {
          if (okAt(pu, pv, 0.22, 0.1)) pu += pot(pu, pv, true) * 2 + 0.12;
          else pu += 0.5;
        }
      }
    }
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
    // every building's walls, in the same grid: no fence piece runs through any of them (a row
    // house next door built right to the lot line, a neighbour's wall over it)
    const walls = new Map();
    for (const o of D.list('buildings')) {
      const fp = o.resolved && o.resolved.footprint;
      if (!fp || fp.length < 3) continue;
      const bx = G.bbox(fp, 0);
      cells(bx[0], bx[1], bx[2], bx[3], (key) => { if (!walls.has(key)) walls.set(key, []); walls.get(key).push(fp); });
    }
    const inWall = (x, y) => (walls.get(Math.floor(x / CELL) + ',' + Math.floor(y / CELL)) || []).some((fp) => G.pointInPoly(fp, x, y) && G.nearestOnPoly([...fp, fp[0]], x, y).d > 0.12);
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
            if (shared(p0, p1, b.id) || wet((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2) || [0.2, 0.5, 0.8].some((f) => inWall(p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f)) || (dg && G.pointInPoly(dg, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)) || (dgOut && dgOut.some((sh) => P.inShape(sh, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)))) {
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
          if (len < (b.resolved.home ? 0.15 : 1.2)) continue; // (a planned yard's runs end at its gates: js/home-carve.js)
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

  // (a planned yard's things, seen from above)
  const HOME = { tub: '#5d8a3e', barrel: '#5d8a3e', topiary: '#2f5a33', trough: '#5d8a3e', bench: '#9c8468', terrace: '#a39d90', court: '#b3aa98', pool: '#4fb0cf', shed: '#7d6a54', poolhouse: '#6b6e72', greenhouse: '#bcd6d6', gazebo: '#6b6e72', boathouse: '#6b6e72', tennis: '#4a7a5a', raised: '#5d8a3e', row: '#5d8a3e', playset: '#a87b4a', sandbox: '#d9c79a', boat: '#e9e4d4', compost: '#5a4a30', woodpile: '#7a5a3c', bins: '#4a4d52', dock: '#9c8468', gangway: '#b4b8ba', float: '#9c8468', kayaks: '#d8502f', pergola: '#a89270', arbor: '#a89270', fountain: '#5f93a8' };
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
        const line = (a, c, w, color) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = (-(c[1] - a[1]) / l) * (w / 2), y = ((c[0] - a[0]) / l) * (w / 2); ctx.beginPath(); V.tracePoly(ctx, [g.world(a[0] - x, a[1] - y), g.world(c[0] - x, c[1] - y), g.world(c[0] + x, c[1] + y), g.world(a[0] + x, a[1] + y)]); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };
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
          else if (p.t === 'pot') dot(p.u, p.v, p.r + 0.05, p.color);
          else if (p.t === 'niwaki') for (const q of p.pads) dot(p.u + q.du, p.v + q.dv, q.r, p.color);
          else if (p.t === 'azalea') dot(p.u, p.v, p.r, p.bloom || p.color);
          else if (p.t === 'potstand') rect({ u0: p.u - p.w / 2, u1: p.u + p.w / 2, v0: p.v - 0.2, v1: p.v + 0.2 }, '#7a6a58');
          else if (p.t === 'stone' || p.t === 'rock' || p.t === 'basin') dot(p.u, p.v, p.r, '#8f8c84');
          else if (p.t === 'lantern') dot(p.u, p.v, 0.3, '#9a978f');
          else if (p.t === 'ranchgate') { rect({ u0: p.u0 - 0.6, u1: p.u1 + 0.6, v0: p.v - 0.15, v1: p.v + 0.15 }, '#7a5a3c'); dot(p.u0, p.v, 0.2, '#5c3f28'); dot(p.u1, p.v, 0.2, '#5c3f28'); }
          else if (p.t === 'home') { if (p.k === 'path') for (let i = 0; i + 1 < p.pts.length; i++) line(p.pts[i], p.pts[i + 1], p.w, PATIO[p.mat]); else if (p.k === 'strip') line(p.a, p.b, p.w, '#6f8a4a'); else if (p.rect && HOME[p.k]) rect({ u0: p.rect[0], v0: p.rect[1], u1: p.rect[2], v1: p.rect[3] }, HOME[p.k]); else if (p.rect && p.color && p.k !== 'bench') dot(p.u, p.v, 0.25, p.color); }
          else if (p.t === 'shed') rect({ u0: p.u - p.w / 2, u1: p.u + p.w / 2, v0: p.v - p.d / 2, v1: p.v + p.d / 2 }, p.color);
          else if (p.t === 'laundry') rect({ u0: p.u - p.len / 2, u1: p.u + p.len / 2, v0: p.v - 0.04, v1: p.v + 0.04 }, '#9aa0a6');
        }
      }
      V.screenSpace(ctx);
    },
  });
})();
