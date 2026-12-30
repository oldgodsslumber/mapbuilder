/* Wild grass and wildflowers, and the meadows, prairies, dunes and marshes made of them. Grass stands in patches a few steps
 * across, each a plant to the rest of the app (a species of the Trees list, marked `meadow`), so it is drawn at every distance,
 * exported and moved like a bush. What grows where is by the part of the world (woods.js floraOf):
 *   a painted Meadow (greenery kind 'meadow', .wood which one, .woodFrom where from)   thick, and seen from far off
 *   open ground nobody has built on or painted                                         loose, round the camera only
 *   the floor of a forest                                                              fallen leaves, needles, moss
 *
 *   MB.meadow.MEADOWS[flora]          [{ role, name, note, under: [{v, w}], thick }]
 *   MB.meadow.at(area, packId)        the meadow it is there
 *   MB.meadow.fill(area, thick, make) its patches, make(x, y, species, rng, index)  (treegen.js forArea)
 *   MB.meadow.near(H, x, y, r)        { plants, floor } wild round a point          (closeup.js)
 *   MB.meadow.lawnAt(x, y)            the color of the short grass there, or null for none
 *   MB.meadow.flower(color, x, y)     which garden flower stands there: tulip, daisy, lavender...
 */
(function () {
  const MB = window.MB, D = MB.doc, U = MB.util, G = MB.geom, P = MB.poly, B = MB.buildings, Tr = MB.trees, TG = MB.treegen, W = MB.woods, SG = MB.shrubgen, F = MB.treeForms, M = (MB.meadow = {});

  // ---- the plants ----------------------------------------------------------------------------------
  // grass: id, name, color, across, high (meters), the color of its heads (linear) if it has any, how many blades carry one
  const GRASS = [
    ['meadow-grass', 'meadow grass', '#7f9a48', 3.2, 0.7], ['prairie-grass', 'tall prairie grass', '#a5894a', 3.2, 1.5, [0.2, 0.115, 0.05], 0.45], ['dry-grass', 'dry hill grass', '#c4a868', 3.2, 0.6, [0.62, 0.45, 0.2], 0.3],
    ['bunchgrass', 'bunchgrass', '#a59c68', 1.1, 0.5], ['dune-grass', 'dune grass', '#a4ae72', 2.6, 0.85], ['marsh-grass', 'marsh grass', '#8d9c4a', 3.2, 0.9], ['reeds', 'cattails and reeds', '#7a8a48', 2.6, 1.9, [0.12, 0.05, 0.02], 0.3],
    ['susuki', 'susuki (silver grass)', '#a89a5e', 2.6, 1.7, [0.6, 0.52, 0.4], 0.6],
  ];
  // flowers: id, name, color on the map, high, color (linear), how it carries them (disc: a flower facing up; cup; spike: up the
  // stem; plume: a loose head), and how large one is
  const FLOWERS = [
    ['lupine', 'lupines', '#6a58b8', 0.85, [0.2, 0.09, 0.62], 'spike', 0.1], ['black-eyed-susan', 'black-eyed Susans', '#e0a820', 0.8, [0.9, 0.42, 0.02], 'disc', 0.1], ['poppy', 'poppies', '#e8782a', 0.45, [0.95, 0.24, 0.01], 'cup', 0.09],
    ['daisy', 'daisies', '#e6e4d8', 0.6, [0.88, 0.86, 0.78], 'disc', 0.08], ['goldenrod', 'goldenrod', '#d0aa28', 1.1, [0.8, 0.45, 0.02], 'plume', 0.08], ['bluebonnet', 'bluebonnets', '#4a62c0', 0.42, [0.08, 0.13, 0.72], 'spike', 0.085],
    ['paintbrush', 'Indian paintbrush', '#d8482c', 0.5, [0.85, 0.09, 0.02], 'spike', 0.08], ['coneflower', 'coneflowers', '#c06a9c', 0.95, [0.6, 0.12, 0.34], 'disc', 0.1], ['aster', 'asters', '#8a78c4', 0.7, [0.32, 0.18, 0.66], 'disc', 0.065],
    ['fireweed', 'fireweed', '#c04a94', 1.35, [0.66, 0.06, 0.36], 'spike', 0.1], ['desert-marigold', 'desert marigolds', '#e4c43a', 0.4, [0.92, 0.6, 0.03], 'disc', 0.075], ['cosmos', 'cosmos', '#dc8ab4', 1, [0.8, 0.26, 0.48], 'disc', 0.11], ['spider-lily', 'red spider lilies', '#d03028', 0.5, [0.8, 0.03, 0.02], 'cup', 0.13],
  ];
  M.color = {}; M.heads = {}; M.models = {};
  for (const [id, name, color, crown, h, heads, share] of GRASS) {
    Tr.SPECIES.push({ id, name: 'Wild grass · ' + name, color, crown, shrub: true, meadow: true }); F.SHRUB[id] = [h, crown, 'grass', heads, share]; M.models[id] = ['Gen_Grass_' + id, 'Gen_Grass_' + id + '_b']; if (heads) M.heads[id] = heads;
  }
  for (const [id, name, color, h, bloom, way] of FLOWERS) {
    Tr.SPECIES.push({ id, name: 'Wildflowers · ' + name, color, crown: 2.6, shrub: true, meadow: true }); F.SHRUB[id] = [h, 2.6, way === 'spike' || way === 'plume' ? 'spikes' : 'drift', bloom, 0.6, 'green']; M.models[id] = ['Gen_Wild_' + id, 'Gen_Wild_' + id + '_b']; M.color[id] = bloom;
  }

  // ---- what grows where ----------------------------------------------------------------------------
  const mix = (s) => s.split(',').map((e) => { const [v, w] = e.split(':'); return { v, w: +w || 1 }; }), m = (role, name, note, under, thick = 1) => ({ role, name, note, under: mix(under), thick });
  const DUNES = (own) => m('dunes', 'Beach dunes', 'Pale grass bent by the wind', 'dune-grass:9' + (own || ''), 0.6);
  M.MEADOWS = {
    newengland: [m('meadow', 'Wildflower meadow', 'Daisies, lupines and black-eyed Susans', 'meadow-grass:5,daisy:3,lupine:3,black-eyed-susan:2'), m('tall', 'Old field', 'Goldenrod and asters in high grass', 'meadow-grass:6,goldenrod:4,aster:2,bramble:0.4'), DUNES(',rose:0.5'), m('marsh', 'Salt marsh', 'Cordgrass, reeds at the edge', 'marsh-grass:9,reeds:1')],
    midatlantic: [m('meadow', 'Wildflower meadow', 'Coneflowers, daisies and Susans', 'meadow-grass:5,black-eyed-susan:3,coneflower:2,daisy:2'), m('tall', 'Old field', 'Goldenrod and asters in high grass', 'meadow-grass:6,goldenrod:4,aster:3,bramble:0.4'), DUNES(), m('marsh', 'Cattail marsh', 'Reeds over wet ground', 'marsh-grass:5,reeds:5')],
    midwest: [m('meadow', 'Prairie in bloom', 'Coneflowers and Susans in the grass', 'prairie-grass:4,meadow-grass:2,coneflower:3,black-eyed-susan:3,goldenrod:1'), m('tall', 'Tall prairie', 'Rust and gold, chest high', 'prairie-grass:10,goldenrod:0.6'), m('marsh', 'Cattail marsh', 'Reeds over wet ground', 'marsh-grass:4,reeds:6')],
    south: [m('meadow', 'Bluebonnet field', 'Blue drifts with paintbrush', 'meadow-grass:4,bluebonnet:7,paintbrush:2'), m('tall', 'Broom sedge field', 'High gold grass, a palmetto here and there', 'prairie-grass:9,palmetto:0.3,black-eyed-susan:0.6'), DUNES(',palmetto:0.4'), m('marsh', 'Cordgrass marsh', 'Flat green miles by the water', 'marsh-grass:10,reeds:0.5')],
    rockies: [m('meadow', 'Mountain meadow', 'Lupine, paintbrush and fireweed', 'meadow-grass:5,lupine:4,paintbrush:2,daisy:1,fireweed:1'), m('dry', 'Sage steppe', 'Sagebrush and bunchgrass', 'bunchgrass:7,sagebrush:4,paintbrush:0.4', 0.7), m('marsh', 'Willow bottoms', 'Sedge and willow along a creek', 'marsh-grass:8,willow:1.4')],
    desert: [m('dry', 'Desert grassland', 'Bunchgrass with bare ground between', 'bunchgrass:9,creosote:0.7', 0.55), m('meadow', 'Desert in bloom', 'Poppies and marigolds after rain', 'desert-marigold:4,poppy:4,bunchgrass:4,lupine:1', 0.7)],
    mojave: [m('dry', 'Desert grassland', 'Bunchgrass with bare ground between', 'bunchgrass:9,creosote:1', 0.45), m('meadow', 'Desert in bloom', 'Marigolds and poppies after rain', 'desert-marigold:6,poppy:2,bunchgrass:4', 0.65)],
    northwest: [m('meadow', 'Mountain meadow', 'Lupine, paintbrush and daisies', 'meadow-grass:5,lupine:4,paintbrush:2,daisy:2'), m('tall', 'Clearcut in flower', 'Fireweed and bramble', 'meadow-grass:5,fireweed:5,bramble:1,fern:1'), DUNES(), m('marsh', 'Reed marsh', 'Reeds over wet ground', 'marsh-grass:5,reeds:5')],
    california: [m('dry', 'Golden hills', 'Dry blond grass, knee high', 'dry-grass:10'), m('meadow', 'Poppy field', 'Orange poppies, a little lupine', 'dry-grass:3,poppy:7,lupine:1.5'), DUNES()],
    bay: [m('dry', 'Golden hills', 'Dry blond grass, knee high', 'dry-grass:10,poppy:0.4'), m('meadow', 'Poppy field', 'Orange poppies and lupine', 'meadow-grass:3,poppy:6,lupine:3'), DUNES(',lupine:0.5'), m('marsh', 'Salt marsh', 'Low green marsh by the bay', 'marsh-grass:10')],
    hawaii: [m('dry', 'Fountain grass', 'Blond tufts on old lava', 'dry-grass:6,bunchgrass:4', 0.8), m('meadow', 'Green pasture', 'Deep grass, white daisies', 'meadow-grass:9,daisy:1.5')],
    japan: [m('tall', 'Susuki field', 'Silver plumes, taller than you', 'susuki:10'), m('meadow', 'Cosmos field', 'Pink and white in autumn', 'cosmos:8,daisy:1.5,meadow-grass:1.5'), m('lily', 'Spider lilies', 'Red flowers of the autumn fields', 'spider-lily:6,meadow-grass:5'), m('marsh', 'Reed bed', 'Reeds along slow water', 'reeds:7,marsh-grass:3')],
    snow: [m('tall', 'Susuki field', 'Silver plumes, taller than you', 'susuki:10'), m('meadow', 'Lupine field', 'Hokkaido in June', 'lupine:6,daisy:2,meadow-grass:4'), m('marsh', 'Reed marsh', 'Wide wet reed beds', 'reeds:6,marsh-grass:5')],
    okinawa: [m('tall', 'Susuki field', 'Silver plumes in the wind', 'susuki:9,meadow-grass:1'), m('meadow', 'White daisy field', 'The island weed, in flower all year', 'daisy:6,meadow-grass:5'), DUNES()],
  };
  // open ground, unpainted: what, and how much of it is covered
  const wild = (s, cover) => ({ mix: mix(s), cover }), OPEN = {
    newengland: wild('meadow-grass:9,daisy:0.7,goldenrod:0.5,black-eyed-susan:0.3', 0.34), midatlantic: wild('meadow-grass:9,daisy:0.6,goldenrod:0.6,black-eyed-susan:0.4', 0.32), midwest: wild('meadow-grass:5,prairie-grass:5,black-eyed-susan:0.5,coneflower:0.4', 0.36), south: wild('meadow-grass:9,prairie-grass:1.5,black-eyed-susan:0.4', 0.3),
    rockies: wild('bunchgrass:6,meadow-grass:3,sagebrush:0.8,lupine:0.5,paintbrush:0.3', 0.34), desert: wild('bunchgrass:9,desert-marigold:0.5', 0.2), mojave: wild('bunchgrass:9,desert-marigold:0.4', 0.15), northwest: wild('meadow-grass:9,daisy:0.6,fern:0.6,lupine:0.3', 0.36),
    california: wild('dry-grass:10,poppy:0.5', 0.42), bay: wild('dry-grass:8,meadow-grass:2,poppy:0.5', 0.4), hawaii: wild('meadow-grass:8,dry-grass:2,daisy:0.3', 0.34), japan: wild('meadow-grass:8,susuki:1.6,daisy:0.4,cosmos:0.2', 0.3), snow: wild('meadow-grass:8,susuki:1.2,daisy:0.5,lupine:0.4', 0.32), okinawa: wild('meadow-grass:8,susuki:1.6,daisy:0.8', 0.32),
  };
  const find = (flora, role) => { const l = M.MEADOWS[flora]; return l.find((q) => q.role === role) || l.find((q) => q.role === 'meadow') || l[0]; };
  M.at = (g, pack) => find(M.MEADOWS[g.woodFrom] ? g.woodFrom : W.floraOf(pack), g.wood);

  // Smooth noise, 0..1, from the grid under a point (no lists, no strings: it is asked for each plant)
  const grid = (i, j, s) => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const smooth = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = grid(i, j, s), b = grid(i + 1, j, s), c = grid(i, j + 1, s), d = grid(i + 1, j + 1, s); return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; };
  // One kind out of a mix, in drifts: every kind has its own slow wave over the land, and where one runs high it takes over
  const drift = (list, x, y, r) => { let best = list[0].v, top = -1e9; list.forEach((e, i) => { const q = 0.7 * smooth(x / 15 + i * 7.3, y / 15 - i * 3.1, 11 + i) + 0.3 * grid(Math.round(x * 50), Math.round(y * 50), 31 + i), s = Math.log(Math.max(0.02, q)) / e.w; if (s > top) (top = s), (best = e.v); }); return best; };

  const CELL = (M.CELL = 2.6);
  M.fill = function (g, thick, make) {
    const box = G.bbox(g.polygon), shape = { polygon: g.polygon, holes: g.holes || [] }, packAt = W.packsIn(box), c0 = Math.floor(box[0] / CELL), r0 = Math.floor(box[1] / CELL), cols = Math.ceil(box[2] / CELL) - c0, rows = Math.ceil(box[3] / CELL) - r0, out = [];
    if (cols * rows > 1500000 || thick < 0.001) return out;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const rng = U.mulberry32((grid(c0 + i, r0 + j, 5) * 4294967296) >>> 0), x = (c0 + i + 0.1 + rng() * 0.8) * CELL, y = (r0 + j + 0.1 + rng() * 0.8) * CELL, roll = rng();
      if (!P.inShape(shape, x, y) || TG.wet(x, y)) continue;
      const w = M.at(g, packAt(x, y)), p = Math.min(1, (thick / 0.5) * w.thick); if (roll > p * (p > 0.95 ? 1 : 0.45 + 1.1 * smooth(x / 9, y / 9, 3))) continue;
      out.push(make(x, y, drift(w.under, x, y), rng, j * cols + i));
    }
    return out;
  };

  // ---- wild ground round the camera ----------------------------------------------------------------
  // Worked out in squares, kept until the map changes. Nothing on a lot, a road, a path, a pitch or water, nor on painted ground.
  const SQ = 32, squares = new Map(); let ver = 0, made = null;
  const forget = () => { ver++; squares.clear(); };
  D.on('load', forget); D.on('change', forget);
  M.version = (H) => ver + '|' + H.groundVersion() + '|' + H.sea(); // (changes when what grows where may have)
  const NEEDLES = new Set(['pine', 'spire', 'openpine', 'redwood']), BROWN = [[0.12, 0.06, 0.025], [0.16, 0.09, 0.035], [0.09, 0.048, 0.02], [0.19, 0.11, 0.03]], RUST = [[0.16, 0.075, 0.035], [0.2, 0.1, 0.05]], MOSS = [[0.05, 0.1, 0.015], [0.07, 0.13, 0.02]], DAMP = new Set(['northwest', 'bay', 'japan', 'snow', 'hawaii']);
  const square = (H, sx, sy) => {
    const box = [sx * SQ, sy * SQ, (sx + 1) * SQ, (sy + 1) * SQ], poly = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]], packAt = W.packsIn(box), green = D.list('greenery').filter((g) => G.boxOverlap(MB.areas.box(g), box));
    const land = MB.terrain.exists(), sea = H.sea(), V3 = MB.view3d, pts = [], plants = [], floor = [];
    const on = (x, y) => { for (let i = green.length - 1; i >= 0; i--) if (P.inShape({ polygon: green[i].polygon, holes: green[i].holes || [] }, x, y)) return green[i]; return null; };
    const sit = (x, y) => { const z = H.meshGroundAt(x, y); if (land && (z - sea < 1.1 || z - sea > 160)) return null; return Math.hypot(H.meshGroundAt(x + 1, y) - z, H.meshGroundAt(x, y + 1) - z) > 0.6 ? null : z; };
    const n = Math.floor(SQ / CELL);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const I = sx * n + i, J = sy * n + j, x = box[0] + ((i + 0.1 + 0.8 * grid(I, J, 1)) * SQ) / n, y = box[1] + ((j + 0.1 + 0.8 * grid(I, J, 2)) * SQ) / n, flora = W.floraOf(packAt(x, y)), o = OPEN[flora];
      if (on(x, y) || TG.wet(x, y)) continue; const z = sit(x, y); if (z == null) continue;
      const shore = land && z - sea < 3 && !/desert|mojave|rockies/.test(flora), cover = shore ? 0.5 : o.cover, k = grid(I, J, 3); if (k > cover * (0.3 + 1.4 * smooth(x / 13, y / 13, 9))) continue;
      const species = shore ? 'dune-grass' : drift(o.mix, x, y); pts.push({ x, y, z, species, scale: 0.55 + 0.4 * grid(I, J, 4) });
    }
    // (clear all round, not only at its middle: a patch is a few steps across)
    const R = 1.1, probes = pts.flatMap((t, i) => [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].map(([a, b]) => ({ x: t.x + a * t.scale, y: t.y + b * t.scale, i }))), ok = new Map(); for (const q of TG.offProperty({ polygon: poly }, probes)) ok.set(q.i, (ok.get(q.i) || 0) + 1);
    pts.forEach((t, i) => { if (ok.get(i) === 5) plants.push(V3.plantRec(t, t.z)); });
    // a forest's floor
    const woods = green.filter((g) => g.kind === 'forest' || g.kind === 'pine-belt');
    if (woods.length) { const f = [], q = 20; for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) { const I = sx * q + i, J = sy * q + j, k = grid(I, J, 21); if (k > 0.72) continue; const x = box[0] + ((i + grid(I, J, 22)) * SQ) / q, y = box[1] + ((j + grid(I, J, 23)) * SQ) / q, g = on(x, y); if (!g || (g.kind !== 'forest' && g.kind !== 'pine-belt') || TG.wet(x, y)) continue; const z = sit(x, y); if (z == null) continue; const pack = packAt(x, y), first = g.kind === 'pine-belt' ? 'japanese-black-pine' : g.wood ? W.at(g, pack).trees[0].v : 'maple', pine = NEEDLES.has(F.of(first, false)), flora = W.floraOf(pack); if (/desert|mojave/.test(flora)) continue; const moss = DAMP.has(flora) && k < 0.14, C = moss ? MOSS : pine ? RUST : BROWN; f.push({ id: moss ? 'Gen_Moss' : pine ? 'Gen_Needles' : 'Gen_Litter', x, y, z, rot: grid(I, J, 24) * 6.28, s: 0.7 + 0.7 * grid(I, J, 25), k: C[Math.floor(grid(I, J, 26) * C.length)] }); }
      floor.push(...TG.offProperty({ polygon: poly }, f)); }
    return { plants, floor };
  };
  M.near = function (H, x, y, r) {
    const now = M.version(H); if (now !== made) (made = now), squares.clear();
    const plants = [], floor = [], fr = Math.min(r, 38); if (squares.size > 400) squares.clear();
    for (let i = Math.floor((x - r) / SQ); i <= Math.floor((x + r) / SQ); i++) for (let j = Math.floor((y - r) / SQ); j <= Math.floor((y + r) / SQ); j++) {
      const key = i + ',' + j; let s = squares.get(key); if (!s) squares.set(key, (s = square(H, i, j)));
      for (const t of s.plants) if (Math.hypot(t.x - x, t.y - y) < r) plants.push(t); for (const t of s.floor) if (Math.hypot(t.x - x, t.y - y) < fr) floor.push(t);
    }
    return { plants, floor };
  };
  // The ground under wild country, laid like a painted surface wherever nobody has built (view3d.js rebuildSurfaces): sand under
  // dunes, dried grass under dry hills, dark earth and leaves under the woods. None where the region's own ground is already right.
  const LAID = { dunes: { pat: 'sand', color: '#cbbb92' }, dry: { pat: 'grass', color: '#8f7d49' }, woods: { pat: 'forest', color: '#5d5239' }, farm: { pat: 'crops', color: '#7a6248' } }, LEAFY = new Set(['newengland', 'midatlantic', 'midwest', 'south', 'rockies', 'northwest', 'bay', 'japan', 'snow']), laid = new Map();
  M.grounds = function () {
    const out = [], live = new Set();
    for (const g of D.list('greenery')) {
      if ((g.kind !== 'meadow' && g.kind !== 'forest' && g.kind !== 'farmland') || !g.polygon || g.polygon.length < 3) continue;
      const c = P.centroid(g.polygon), pack = B.biomeAt(c[0], c[1]), bare = (B.biome(pack) || {}).ground, role = g.kind === 'meadow' ? M.at(g, pack).role : g.kind === 'farmland' ? 'farm' : 'woods';
      const kind = role === 'farm' ? 'farm' : role === 'woods' ? (!bare || bare === 'grass' || bare === 'paddy') && LEAFY.has(W.floraOf(pack)) && 'woods' : role === 'dunes' ? bare !== 'desert' && 'dunes' : role === 'dry' && bare !== 'desert' && bare !== 'dry' && W.floraOf(pack) !== 'rockies' && 'dry';
      if (!kind) continue;
      const off = TG.property(g), key = JSON.stringify([kind, g.polygon, g.holes || 0, off]);
      let l = laid.get(g.id);
      if (!l || l.key !== key) laid.set(g.id, (l = { key, shapes: off.length ? P.diff([{ polygon: g.polygon, holes: g.holes || [] }], off.map((q) => ({ polygon: q.polygon, holes: q.holes || [] })), 1) : [{ polygon: g.polygon, holes: g.holes || [] }] }));
      live.add(g.id);
      for (const q of l.shapes) out.push({ id: g.id, polygon: q.polygon, holes: q.holes, angle: 0, under: true, _type: LAID[kind] });
    }
    for (const id of [...laid.keys()]) if (!live.has(id)) laid.delete(id);
    return out;
  };

  // The squares the camera will want next, one a frame, so a rebuild on the way never waits for them
  M.ahead = function (H, x, y, r) {
    if (M.version(H) !== made || squares.size > 300) return;
    for (let i = Math.floor((x - r) / SQ); i <= Math.floor((x + r) / SQ); i++) for (let j = Math.floor((y - r) / SQ); j <= Math.floor((y + r) / SQ); j++) { const key = i + ',' + j; if (squares.has(key)) continue; squares.set(key, square(H, i, j)); return; }
  };
  // the short grass between: none on sand; thin in the shade of a wood
  const LAWN = [0.07, 0.125, 0.028], DRY = [0.17, 0.15, 0.05];
  const SOWN = [LAWN, [0.3, 0.215, 0.085]].map((k) => Object.assign([...k], { up: 0.06 })); // (painted grass lies a little over the ground)
  let lawnKey = null, lawnOf = null, sownVer = null, sown = [];
  M.lawnAt = function (x, y) {
    const packAt = lawnOf && lawnKey === ver ? lawnOf : ((lawnKey = ver), (lawnOf = W.packsIn([-1e7, -1e7, 1e7, 1e7]))), ground = (B.biome(packAt(x, y)) || {}).ground;
    // (painted grass is as it was painted, and dry hills blond, wherever they are)
    if (sownVer !== ver) (sownVer = ver), (sown = [...D.list('surfaces').filter((q) => /^grass/.test(q.kind)), ...D.list('greenery').filter((q) => q.kind === 'meadow').reverse()].map((g) => ({ g, box: MB.areas.box(g) })));
    for (const { g, box } of sown) if (x > box[0] && x < box[2] && y > box[1] && y < box[3] && P.inShape({ polygon: g.polygon, holes: g.holes || [] }, x, y)) { if (g.kind !== 'meadow') return g.kind === 'grass-dry' ? SOWN[1] : SOWN[0]; if (M.at(g, packAt(x, y)).role === 'dry') return ground === 'desert' ? null : DRY; break; }
    if (ground === 'desert') return null; if (ground === 'dry') return DRY;
    return LAWN;
  };

  // ---- close up: the models --------------------------------------------------------------------------
  const { R, Part, norm, cross, jitterDir, leafCard } = SG.kit, BLADE = ['Grass.png', 0.075, 0.03, 0.09, 0.97];
  // a blade: three triangles bending over, lit like the ground it stands on
  const blade = (part, x, z, th, h, w, lean, y0 = 0) => { const c = Math.cos(th), s = Math.sin(th), N = [c * 0.25, 0.95, s * 0.25], sx = -s * w, sz = c * w, v = (q) => BLADE[2] + (BLADE[4] - BLADE[2]) * q, a = part.vert([x - sx, y0, z - sz], N, BLADE[1], v(0)), b = part.vert([x + sx, y0, z + sz], N, BLADE[3], v(0)), mx = x + c * lean * h * 0.35, mz = z + s * lean * h * 0.35, d = part.vert([mx - sx * 0.75, y0 + h * 0.6, mz - sz * 0.75], N, BLADE[1], v(0.6)), e = part.vert([mx + sx * 0.75, y0 + h * 0.6, mz + sz * 0.75], N, BLADE[3], v(0.6)), t = [x + c * lean * h, y0 + h * (1 - lean * 0.28), z + s * lean * h], q = part.vert(t, N, BLADE[1], v(1)); part.idx.push(a, b, e, a, e, d, d, e, q); return t; };
  // tufts of blades over a patch `across` wide, thinner to its edge
  const patch = (rand, part, o, tip) => { const Rr = o.across / 2; for (let i = 0; i < o.tufts; i++) { const q = Math.sqrt((i + 0.5) / o.tufts), a = i * 2.399963 + rand() * 0.6, r = Rr * q * 0.94, x = Math.cos(a) * r, z = Math.sin(a) * r, H = o.h * (1.02 - 0.28 * q * q) * (0.75 + 0.3 * rand()); for (let j = 0; j < o.blades; j++) { const th = rand() * 6.28, d = rand() * o.spread, t = blade(part, x + Math.cos(th) * d, z + Math.sin(th) * d, th, H * (0.6 + 0.45 * rand()), o.wide * (0.8 + 0.5 * rand()), o.lean * (0.4 + rand())); if (tip && j < o.heads) tip(t, th); } } };
  const OF = { // tufts, blades in one, how wide a blade, how far they lean, how far a tuft spreads
    'meadow-grass': [26, 7, 0.012, 0.34, 0.16], 'prairie-grass': [22, 8, 0.013, 0.22, 0.14], 'dry-grass': [28, 7, 0.01, 0.36, 0.16], bunchgrass: [4, 24, 0.008, 0.55, 0.07], 'dune-grass': [17, 9, 0.011, 0.42, 0.1], 'marsh-grass': [30, 6, 0.013, 0.16, 0.16], reeds: [20, 6, 0.018, 0.14, 0.14], susuki: [9, 20, 0.011, 0.42, 0.14],
  };
  const HEADED = { 'prairie-grass': [2, 0.012, 0.2], 'dry-grass': [2, 0.011, 0.1], reeds: [1, 0.024, 0.17], susuki: [4, 0.0055, 0.34] };
  for (const [id, , , across, h] of GRASS) for (const v of ['', '_b']) SG.add('Gen_Grass_' + id + v, (rand) => {
    const lf = new Part(BLADE, 'Grass'), hd = new Part(BLADE, 'heads'), [tufts, blades, wide, lean, spread] = OF[id], H = HEADED[id];
    patch(rand, lf, { across, h, tufts, blades, wide, lean, spread, heads: H ? H[0] : 0 }, H && ((t, th) => { // a seed head on its own stalk: a plume that nods, a cattail stiff
      const L = H[2] * (0.8 + 0.4 * rand()), up = id === 'reeds' ? 0 : 0.35, y0 = t[1] * 0.86; for (let k = 0; k < (id === 'susuki' ? 9 : 2); k++) blade(hd, t[0], t[2], th + k * 1.57 + (id === 'susuki' ? (rand() - 0.5) * 1.6 : 0), L, H[1], up + 0.4 * rand() * (id === 'reeds' ? 0 : 1), y0); }));
    return { parts: [lf, hd], h, w: across, crown: [0, h, across / 2] };
  });
  for (const [id, , , h, , way, size] of FLOWERS) for (const v of ['', '_b']) SG.add('Gen_Wild_' + id + v, (rand) => {
    const lf = new Part(BLADE, 'Grass'), pic = way === 'cup' ? R.flowerRed : id === 'daisy' || id === 'aster' || id === 'black-eyed-susan' ? R.flowerYellow : id === 'coneflower' || id === 'cosmos' ? R.flowerPink : R.flowerCream, fl = new Part(pic, 'Flowers'), eye = new Part(BLADE, 'heads');
    patch(rand, lf, { across: 2.6, h: h * 0.62, tufts: 17, blades: 6, wide: 0.011, lean: 0.36, spread: 0.15, heads: 0 });
    const n = way === 'spike' ? 34 : way === 'plume' ? 24 : 46;
    for (let i = 0; i < n; i++) { const a = i * 2.399963 + rand() * 0.8, r = 1.24 * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * r, z = Math.sin(a) * r, H = h * (0.72 + 0.28 * rand()), th = rand() * 6.28, t = blade(lf, x, z, th, H, 0.006, 0.12);
      if (way === 'spike') { const m = 5, L = H * 0.5; for (let k = 0; k < m; k++) { const q = k / (m - 1), s = size * (1.15 - 0.75 * q), b = th + k * 2.1; fl.card(pic, [t[0] + Math.cos(b) * s * 0.18, t[1] - L * (1 - q) + 0.02, t[2] + Math.sin(b) * s * 0.18], [Math.cos(b), 0.35, Math.sin(b)], s, s, rand() * 6.28, [Math.cos(b) * 0.4, 0.9, Math.sin(b) * 0.4]); } }
      else if (way === 'plume') for (let k = 0; k < 6; k++) { const b = th + (rand() - 0.5) * 1.4, d = 0.05 + 0.2 * (k / 6); fl.card(pic, [t[0] + Math.cos(b) * d, t[1] + 0.02 - d * 0.4 + rand() * 0.05, t[2] + Math.sin(b) * d], [Math.cos(b) * 0.5, 1, Math.sin(b) * 0.5], size, size, rand() * 6.28, [0, 1, 0]); }
      else if (way === 'cup') { for (let k = 0; k < 3; k++) { const b = th + k * 2.09; fl.card(pic, [t[0] + Math.cos(b) * size * 0.12, t[1] + size * 0.1, t[2] + Math.sin(b) * size * 0.12], [Math.cos(b), id === 'spider-lily' ? 0.2 : 0.75, Math.sin(b)], size, size, rand() * 6.28, [0, 1, 0]); } }
      else { const b = rand() * 6.28, f = norm([Math.cos(b) * 0.45, 1, Math.sin(b) * 0.45]); fl.card(pic, t, f, size, size, rand() * 6.28, [0, 1, 0]); if (id === 'black-eyed-susan' || id === 'coneflower') { const c = [0, 1, 2].map((e) => t[e] + f[e] * 0.012); blade(eye, c[0], c[2], b, size * 0.3, size * 0.16, 0, c[1] - 0.008); blade(eye, c[0], c[2], b + 1.57, size * 0.3, size * 0.16, 0, c[1] - 0.008); } } }
    return { parts: [lf, fl, eye], h, w: 2.6, crown: [0, h, 1.3] };
  });
  M.heads['black-eyed-susan'] = [0.05, 0.02, 0.01]; M.heads.coneflower = [0.3, 0.09, 0.02];
  // what lies on a forest's floor: leaves flat on the ground, a skein of needles, a cushion of moss
  const flat = (part, r, rand, n, w, L) => { for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * 0.8, y = 0.015 + rand() * 0.03, b = rand() * 6.28, dir = norm([Math.cos(b), (rand() - 0.5) * 0.3, Math.sin(b)]); leafCard(part, r, [Math.cos(a) * d, y, Math.sin(a) * d], dir, norm(cross(cross(dir, [0, 1, 0]), dir)), w * (0.8 + 0.5 * rand()), L * (0.8 + 0.5 * rand()), [0, 1, 0]); } };
  SG.add('Gen_Litter', (rand) => { const p = new Part(R.leafRound, 'Leaves'); flat(p, R.leafRound, rand, 34, 0.055, 0.075); flat(p, R.leafLong, rand, 10, 0.03, 0.09); return { parts: [p], h: 0.05, w: 1.6, crown: [0, 0.05, 0.8] }; });
  SG.add('Gen_Needles', (rand) => { const p = new Part(R.sprig, 'Leaves_Pine'); flat(p, R.sprig, rand, 22, 0.14, 0.26); return { parts: [p], h: 0.05, w: 1.6, crown: [0, 0.05, 0.8] }; });
  SG.add('Gen_Moss', (rand) => { const c = new Part(R.cluster, 'core'); for (let i = 0; i < 4; i++) { const a = i * 2.4, d = i ? 0.28 : 0; c.blob([Math.cos(a) * d, 0, Math.sin(a) * d], 0.26 + rand() * 0.14, 0.07 + rand() * 0.05, 0.22 + rand() * 0.14, 8); } return { parts: [c], h: 0.1, w: 1, crown: [0, 0.1, 0.5] }; });

  // ---- garden flowers --------------------------------------------------------------------------------
  // Which one: by its color, the same kind in a clump a step or two across
  const KIND = { white: ['daisy', 'tulip', 'iris', 'daisy'], yellow: ['daffodil', 'daisy', 'tulip', 'daffodil', 'sunflower'], orange: ['tulip', 'daisy', 'daffodil'], red: ['tulip', 'tulip', 'daisy'], pink: ['daisy', 'tulip', 'daisy'], violet: ['lavender', 'iris', 'lavender'] };
  const hue = ([r, g, b]) => (Math.min(r, g, b) > 0.55 ? 'white' : b > r * 0.72 && b > g * 1.3 ? 'violet' : g > r * 0.5 ? 'yellow' : g > r * 0.2 && b < r * 0.12 ? 'orange' : b > r * 0.2 ? 'pink' : 'red');
  M.flower = (k, x, y) => { const h = hue(k), l = KIND[h]; return l[Math.floor(grid(Math.floor(x / 1.5), Math.floor(y / 1.5), Math.round((k[0] * 7 + k[1] * 13 + k[2] * 29) * 100)) * l.length)]; };
  // how high against the bed's usual, its head's half width and height in meters (the middle distance: view3d.js)
  M.GARDEN = { tulip: [1.05, 0.05, 0.11, 2], daffodil: [1, 0.075, 0.06, 2], daisy: [0.95, 0.075, 0.04, 3], lavender: [0.85, 0.045, 0.26, 3], iris: [1.35, 0.07, 0.12, 2], sunflower: [2.9, 0.15, 0.06, 1] };
  const strap = (part, rand, n, h, w, lean) => { for (let i = 0; i < n; i++) { const th = i * 2.1 + rand(); blade(part, Math.cos(th) * 0.015, Math.sin(th) * 0.015, th, h * (0.75 + 0.35 * rand()), w, lean); } };
  const garden = (id, h, make) => SG.add('Gen_Bed_' + id, (rand) => { const lf = new Part(BLADE, 'stem'), fl = new Part(id === 'daffodil' || id === 'sunflower' ? R.flowerYellow : id === 'iris' ? R.flowerViolet : R.flowerCream, 'Flowers'), eye = new Part(BLADE, 'eye'); make(lf, fl, eye, rand); return { parts: [lf, fl, eye], h, w: 0.24, crown: [0, h, 0.12] }; });
  garden('tulip', 0.36, (lf, fl, eye, rand) => { strap(lf, rand, 3, 0.24, 0.018, 0.4); const pet = R.leafRound, f2 = fl; f2.tex = pet[0]; for (const [x, z, h] of [[0, 0, 0.3], [0.05, 0.035, 0.26]]) { blade(lf, x, z, 1, h, 0.005, 0); for (let k = 0; k < 6; k++) { const a = k * 1.047, c = Math.cos(a), s = Math.sin(a), o = k % 2 ? 0.021 : 0.026, n = norm([c, 0.25, s]); leafCard(fl, pet, [x + c * o, h + 0.022, z + s * o], norm([c * (k % 2 ? -0.15 : 0.12), 1, s * (k % 2 ? -0.15 : 0.12)]), n, 0.042, 0.075, norm([c * 0.7, 0.8, s * 0.7])); } } });
  garden('daffodil', 0.34, (lf, fl, eye, rand) => { strap(lf, rand, 5, 0.27, 0.009, 0.3); for (let i = 0; i < 2; i++) { const a = 1 + i * 2.6, c = Math.cos(a), s = Math.sin(a), h = 0.32 - i * 0.05, f = norm([c, 0.25, s]); blade(lf, 0.03 * i, 0, a, h, 0.005, 0.1); const t = [0.03 * i + c * 0.04, h, s * 0.04]; fl.card(R.flowerYellow, t, f, 0.12, 0.12, 0.3, norm([c * 0.6, 0.8, s * 0.6])); for (let k = 0; k < 4; k++) fl.card(R.flowerYellow, [t[0] + f[0] * (0.01 + k * 0.009), t[1] + f[1] * (0.01 + k * 0.009), t[2] + f[2] * (0.01 + k * 0.009)], f, 0.035 + k * 0.006, 0.035 + k * 0.006, k, [0, 1, 0]); } });
  garden('daisy', 0.32, (lf, fl, eye, rand) => { strap(lf, rand, 6, 0.17, 0.01, 0.7); for (let i = 0; i < 5; i++) { const a = i * 2.4, r = 0.08 * Math.sqrt(i / 5), h = 0.32 - 0.02 * i, x = Math.cos(a) * r, z = Math.sin(a) * r; blade(lf, x, z, a, h, 0.004, 0.08); const t = [x + Math.cos(a) * 0.026, h * 0.98, z + Math.sin(a) * 0.026], f = norm([Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5]); fl.card(R.flowerCream, t, f, 0.085, 0.085, rand() * 6, [0, 1, 0]); fl.card(R.flowerCream, [t[0], t[1] + 0.003, t[2]], f, 0.075, 0.075, rand() * 6, [0, 1, 0]); eye.card(BLADE, [t[0] + f[0] * 0.007, t[1] + f[1] * 0.007, t[2] + f[2] * 0.007], f, 0.02, 0.02, 0.4, [0, 1, 0]); } });
  garden('lavender', 0.4, (lf, fl, eye, rand) => { strap(lf, rand, 12, 0.2, 0.005, 0.5); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 13), t = blade(lf, Math.cos(a) * 0.03, Math.sin(a) * 0.03, a, 0.4 - 0.1 * q, 0.0035, 0.35 * q); for (let k = 0; k < 4; k++) { const b = a + k * 1.8; fl.card(R.flowerCream, [t[0] - Math.cos(a) * 0.012 * k * q, t[1] - k * 0.027, t[2] - Math.sin(a) * 0.012 * k * q], [Math.cos(b), 0.5, Math.sin(b)], 0.032, 0.032, k, [0, 1, 0]); } } });
  garden('iris', 0.44, (lf, fl, eye, rand) => { for (let i = 0; i < 6; i++) blade(lf, (i - 2.5) * 0.018, 0, i % 2 ? 0 : 3.14, 0.34 * (0.8 + 0.3 * rand()), 0.013, 0.14); blade(lf, 0, 0, 1, 0.41, 0.006, 0); for (let k = 0; k < 3; k++) { const a = k * 2.09, c = Math.cos(a), s = Math.sin(a); fl.card(R.flowerViolet, [c * 0.028, 0.395, s * 0.028], [c, 0.45, s], 0.09, 0.09, 0, norm([c * 0.6, 0.8, s * 0.6])); fl.card(R.flowerViolet, [c * 0.012, 0.44, s * 0.012], [c, 0.05, s], 0.06, 0.07, 3.14, norm([c * 0.6, 0.8, s * 0.6])); } });
  garden('sunflower', 1, (lf, fl, eye, rand) => { blade(lf, 0, 0, 0, 0.98, 0.013, 0); blade(lf, 0, 0, 1.57, 0.98, 0.013, 0); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.18 + i * 0.1; leafCard(lf, BLADE, [Math.cos(a) * 0.12, y, Math.sin(a) * 0.12], norm([Math.cos(a), 0.15, Math.sin(a)]), [0, 1, 0], 0.13, 0.22, [0, 1, 0]); } const f = norm([0.75, 0.6, 0.1]), at = (d) => [f[0] * d, 0.97 + f[1] * d, f[2] * d]; for (let k = 0; k < 3; k++) fl.card(R.flowerYellow, at(0.004 * k), f, 0.27 - 0.02 * k, 0.27 - 0.02 * k, k * 0.35, [0.3, 0.9, 0]); for (let k = 0; k < 3; k++) eye.card(BLADE, at(0.014 + 0.003 * k), f, 0.085, 0.085, k * 0.52, [0.3, 0.9, 0]); });
})();
