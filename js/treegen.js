// Generated trees: street trees from road types, yard trees from auto-fill, and forest / park
// fill. None of these are stored tree by tree: each comes from a seed, so it regenerates the same.
// Editing one (move or delete) records a removal (and, for a move, a hand-placed tree), so the
// edit sticks when the road, lot or area regenerates.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, P = MB.poly, B = MB.buildings, Tr = MB.trees, T = MB.tools;
  const REMOVALS = 'treeRemovals', AREAS = 'treeAreas';
  const TG = (MB.treegen = {});

  Tr.SPECIES.push(
    { id: 'elm', name: 'Elm', color: '#4f8f4a', crown: 6 },
    { id: 'honey-locust', name: 'Honey locust', color: '#8fb34f', crown: 4.5 },
    { id: 'cottonwood', name: 'Cottonwood', color: '#6fa352', crown: 6 },
    { id: 'douglas-fir', name: 'Douglas fir', color: '#24543d', crown: 4 },
    { id: 'cedar', name: 'Cedar', color: '#2f6650', crown: 3.6 },
    { id: 'palm', name: 'Palm', color: '#5fae6a', crown: 3 },
    { id: 'live-oak', name: 'Live oak', color: '#3f7240', crown: 8 },
    { id: 'magnolia', name: 'Magnolia', color: '#4d8a5c', crown: 5 },
    { id: 'mesquite', name: 'Mesquite', color: '#8a9a55', crown: 4.5 },
    { id: 'palo-verde', name: 'Palo verde', color: '#a3b34a', crown: 4 },
    // New York's street trees (the NYC packs)
    { id: 'london-plane', name: 'London plane', color: '#5f9a4f', crown: 6 },
    { id: 'pin-oak', name: 'Pin oak', color: '#3f7a3c', crown: 5 },
    { id: 'ginkgo', name: 'Ginkgo', color: '#8fb85a', crown: 3.4 },
    { id: 'linden', name: 'Little-leaf linden', color: '#5a9550', crown: 4.2 },
    { id: 'callery-pear', name: 'Callery pear', color: '#6fa858', crown: 3.6 },
    // the Rocky Mountain West (the Jackson Hole packs)
    { id: 'lodgepole-pine', name: 'Lodgepole pine', color: '#2f5a3e', crown: 2.6 },
    { id: 'engelmann-spruce', name: 'Engelmann spruce', color: '#2a5244', crown: 3.4 },
    { id: 'blue-spruce', name: 'Blue spruce', color: '#5f8a8a', crown: 3.2 },
    { id: 'subalpine-fir', name: 'Subalpine fir', color: '#28503c', crown: 2.4 },
    { id: 'quaking-aspen', name: 'Quaking aspen', color: '#8fbf5a', crown: 3 },
    { id: 'narrowleaf-cottonwood', name: 'Narrowleaf cottonwood', color: '#78a855', crown: 4 },
    { id: 'willow', name: 'Bush · willow', color: '#7a9a5a', crown: 2.2, shrub: true },
    // Boston (the Boston packs)
    { id: 'norway-maple', name: 'Norway maple', color: '#2f6a3a', crown: 5 },
    { id: 'saucer-magnolia', name: 'Saucer magnolia', color: '#6f9a58', crown: 3.2 },
    { id: 'ailanthus', name: 'Ailanthus', color: '#7aa055', crown: 3.6 },
    { id: 'zelkova', name: 'Japanese zelkova', color: '#5f9a4f', crown: 4.4 },
    // Washington (the DC packs)
    { id: 'willow-oak', name: 'Willow oak', color: '#4f7f45', crown: 6 },
    { id: 'yoshino-cherry', name: 'Yoshino cherry', color: '#e8c3cf', crown: 3.6 },
    { id: 'crape-myrtle', name: 'Crape myrtle', color: '#c86a8a', crown: 2.2 },
    // Chicago (the Chicago packs)
    { id: 'green-ash', name: 'Green ash', color: '#5a8f48', crown: 4.4 },
    { id: 'silver-maple', name: 'Silver maple', color: '#7aa868', crown: 6 },
    { id: 'hackberry', name: 'Hackberry', color: '#5f8a4c', crown: 4.6 },
    { id: 'bur-oak', name: 'Bur oak', color: '#46703c', crown: 6.5 },
    // New Orleans (the NOLA packs)
    { id: 'bald-cypress', name: 'Bald cypress', color: '#5f8a4a', crown: 3.4 },
    { id: 'banana', name: 'Banana', color: '#8fc05a', crown: 2.4 },
    // California, Las Vegas and Honolulu (the West packs)
    { id: 'fan-palm', name: 'Fan palm', color: '#5f9a58', crown: 2.4 },
    { id: 'queen-palm', name: 'Queen palm', color: '#6fae62', crown: 2.8 },
    { id: 'coconut-palm', name: 'Coconut palm', color: '#6aa85a', crown: 3.2 },
    { id: 'jacaranda', name: 'Jacaranda', color: '#9a82d0', crown: 4.4 },
    { id: 'monkeypod', name: 'Monkeypod', color: '#4f8a46', crown: 7.5 },
    { id: 'eucalyptus', name: 'Eucalyptus', color: '#8aa88a', crown: 4.2 },
    { id: 'monterey-cypress', name: 'Monterey cypress', color: '#2f5a42', crown: 5 },
    { id: 'ficus', name: 'Ficus', color: '#3f7a45', crown: 4.6 },
    { id: 'plumeria', name: 'Plumeria', color: '#7aa860', crown: 2.6 },
    // San Francisco's own street trees (the SF packs; the city's urban forest counts): the Brisbane
    // box (the most planted), the Victorian box, the New Zealand Christmas tree (pohutukawa, crimson
    // in early summer) and the red flowering gum (coral-red clusters)
    { id: 'brisbane-box', name: 'Brisbane box', color: '#3d6c45', crown: 4.2 },
    { id: 'victorian-box', name: 'Victorian box', color: '#3f6a3c', crown: 3.4 },
    { id: 'nz-christmas-tree', name: 'New Zealand Christmas tree', color: '#55745a', crown: 4.6 },
    { id: 'red-flowering-gum', name: 'Red flowering gum', color: '#4a7448', crown: 3.8 },
    // Tokyo (the Tokyo packs): street dogwoods and trident maples, and the garden trees by the
    // gate: a pruned black pine, a Japanese maple, a camphor
    { id: 'hanamizuki', name: 'Flowering dogwood (hanamizuki)', color: '#d9b8c4', crown: 2.6 },
    { id: 'trident-maple', name: 'Trident maple', color: '#6f9a4a', crown: 3.4 },
    { id: 'japanese-black-pine', name: 'Japanese black pine (pruned)', color: '#2f5a3a', crown: 2.4 },
    { id: 'japanese-maple', name: 'Japanese maple', color: '#b8483a', crown: 2.4 },
    { id: 'camphor', name: 'Camphor tree', color: '#4f8a3f', crown: 6 },
    // Okinawa (the Okinawa packs): the coral tree in scarlet flower, the tropical almond's flat
    // tiers, the old wide banyan with its aerial roots, the leaning flat-topped Ryukyu pine, and
    // the stubby cycad by gates and tombs
    { id: 'deigo', name: 'Coral tree (deigo)', color: '#a8603e', crown: 4.5 },
    { id: 'tropical-almond', name: 'Tropical almond', color: '#5a8f45', crown: 5 },
    { id: 'gajumaru', name: 'Banyan (gajumaru)', color: '#3a6f3f', crown: 6 },
    { id: 'ryukyu-pine', name: 'Ryukyu pine', color: '#3a5f3a', crown: 4.5 },
    { id: 'cycad', name: 'Cycad (sotetsu)', color: '#4f7a3a', crown: 1.6 },
    // the villages (phase 4): the fukugi, a tall narrow dark evergreen planted in rows inside every
    // compound wall against the typhoons; the pandanus (screw pine) at the beach on its stilt roots
    { id: 'fukugi', name: 'Fukugi (windbreak tree)', color: '#2f5a34', crown: 3.2 },
    { id: 'pandanus', name: 'Pandanus (screw pine)', color: '#5f8a45', crown: 2.6 },
    // rural Japan (RURAL_JAPAN_PACKS_PLAN.md): the sugi (Japanese cedar) planted in dark ranks up
    // every hill and in a windbreak round the farmhouse; the hinoki, a softer blunter cypress; a
    // bamboo grove at each hamlet's edge; the persimmon by every house, orange fruit on bare
    // branches in autumn; the konara oak of the coppice woods; the red pine, its trunk orange
    // (phase 2: the samurai quarters' weeping cherry, pink, its branches hanging to the fence tops)
    { id: 'weeping-cherry', name: 'Weeping cherry (shidarezakura)', color: '#e0b8c4', crown: 4.6 },
    // (the canal banks' weeping willow, a fall of pale green to the water)
    { id: 'weeping-willow', name: 'Weeping willow', color: '#8aa85a', crown: 5 },
    { id: 'sugi', name: 'Sugi (Japanese cedar)', color: '#2a4a30', crown: 3.2 },
    { id: 'hinoki', name: 'Hinoki cypress', color: '#35553a', crown: 3.4 },
    { id: 'bamboo', name: 'Bamboo grove (madake)', color: '#7a9a4a', crown: 3.4 },
    { id: 'persimmon', name: 'Persimmon (kaki)', color: '#5f8a3f', crown: 4.2 },
    { id: 'konara-oak', name: 'Konara oak', color: '#5a7f3e', crown: 5.2 },
    { id: 'japanese-red-pine', name: 'Japanese red pine', color: '#3a5a3a', crown: 4.2 },
    // (phase 3, Snow Country: the Japanese larch of Hokkaido's windbreak rows, a soft pale-green
    // spire; the Sakhalin fir, dark and narrow; the beech of the snow mountains, its bark smooth grey)
    { id: 'japanese-larch', name: 'Japanese larch (karamatsu)', color: '#7a9a52', crown: 3.6 },
    { id: 'sakhalin-fir', name: 'Sakhalin fir (todomatsu)', color: '#25453a', crown: 3.0 },
    { id: 'beech', name: 'Japanese beech (buna)', color: '#5f8a42', crown: 5.4 },
    // what grows under the trees of a forest
    { id: 'fern', name: 'Undergrowth · ferns', color: '#5f9a4a', crown: 1.1, shrub: true },
    { id: 'mountain-laurel', name: 'Bush · mountain laurel', color: '#2f5f3a', crown: 2.4, shrub: true },
    { id: 'huckleberry', name: 'Bush · huckleberry', color: '#4c7a3c', crown: 1.4, shrub: true },
    { id: 'bramble', name: 'Bush · bramble thicket', color: '#3e6b35', crown: 2, shrub: true },
    { id: 'sagebrush', name: 'Bush · sagebrush', color: '#8f9f7a', crown: 1.3, shrub: true },
    { id: 'creosote', name: 'Bush · creosote', color: '#7a8a4a', crown: 1.7, shrub: true },
    { id: 'palmetto', name: 'Bush · saw palmetto', color: '#5a8f5a', crown: 1.8, shrub: true },
    // Okinawa's hedges and wall-tops: hibiscus (green, red flowers at the close level) and
    // bougainvillea (a magenta mass)
    { id: 'hibiscus', name: 'Bush · hibiscus', color: '#3f7238', crown: 1.4, shrub: true },
    { id: 'bougainvillea', name: 'Bush · bougainvillea', color: '#b8407a', crown: 1.8, shrub: true },
    // big trees and desert plants of the American woods (js/woods.js): the coast redwood, the loblolly of the South, the saguaro
    // of the Sonoran desert, the Joshua tree of the Mojave
    { id: 'redwood', name: 'Coast redwood', color: '#2f5f3f', crown: 6.4 },
    { id: 'loblolly-pine', name: 'Loblolly pine', color: '#4a7a48', crown: 4 },
    { id: 'saguaro', name: 'Saguaro', color: '#6a8a52', crown: 3 },
    { id: 'joshua-tree', name: 'Joshua tree', color: '#7f9560', crown: 4 },
    // rural Japan: a tea bush, clipped in a rounded row (and the tea fields of phase 2)
    { id: 'tea-bush', name: 'Bush · tea', color: '#3f6a34', crown: 1.4, shrub: true },
    // farm crops (furniture.js farmyard), planted in rows; never part of 'Mixed species'
    { id: 'apple', name: 'Apple tree', color: '#5f8f45', crown: 2.6, crop: true },
    { id: 'balsam-fir', name: 'Balsam fir (Christmas tree)', color: '#2c5a40', crown: 1.25, crop: true },
    { id: 'blueberry', name: 'Bush · blueberry', color: '#4a7448', crown: 0.85, shrub: true, crop: true }
  );

  // Default fill per greenery kind: trees per 100 m² at density 1 is 2.5.
  // Clearings start at 0 (an even fill); the area's Clearings slider opens gaps on purpose.
  const FILL = { meadow: { density: 0, clearings: 0 }, forest: { density: 0.85, clearings: 0 }, 'pine-belt': { density: 1, clearings: 0, species: 'japanese-black-pine', grow: 2 }, park: { density: 0.18, clearings: 0 }, lawn: { density: 0.03, clearings: 0 } };
  const MAX_PER_100 = 2.5;
  const fillOf = (kind, wood) => (kind === 'forest' && wood && MB.woods ? { density: MB.woods.USUAL, clearings: 0 } : FILL[kind]); // (a wood has its own density: its slider starts in the middle)
  // Undergrowth: bushes and ferns under the trees, in thickets with open floor between. 0..1 per
  // area (treeArea.undergrowth); an area that has never had it set takes its kind's usual amount.
  const UNDER = { meadow: 0.5, forest: 0.5, 'pine-belt': 0.08, park: 0.06, lawn: 0 }, UNDER_CELL = 3, UNDER_PER_100 = 3;
  TG.undergrowth = (g, ta) => (ta && ta.undergrowth != null ? ta.undergrowth : UNDER[g.kind] || 0);
  TG.UNDER_PER_100 = UNDER_PER_100;
  // Which bushes: the biome's own list if it has one, else what suits its trees.
  TG.shrubMix = function (biome) {
    if (biome.shrubSpecies && biome.shrubSpecies.length) return biome.shrubSpecies;
    const has = (id) => (biome.treeSpecies || []).some((s) => s.v === id);
    const mix = (...list) => list.map(([v, w]) => ({ v, w }));
    if (has('mesquite') || has('palo-verde')) return mix(['sagebrush', 4], ['creosote', 3]);
    if (has('live-oak') || has('magnolia')) return mix(['palmetto', 4], ['fern', 3], ['bramble', 1]);
    if (has('lodgepole-pine') || has('engelmann-spruce') || has('quaking-aspen')) return mix(['sagebrush', 3], ['huckleberry', 3], ['willow', 1]);
    if (has('douglas-fir') || has('cedar')) return mix(['fern', 5], ['huckleberry', 3], ['bramble', 1]);
    return mix(['fern', 4], ['mountain-laurel', 2], ['huckleberry', 2], ['bramble', 2]);
  };

  // ---- removals ----------------------------------------------------------------------------

  let removed = null, version = 0, blockVersion = 0;
  const bump = () => {
    removed = null;
    version++;
    blockVersion++;
  };
  D.on('load', bump);
  // Reshaping the land can drown trees or dry them out: recount once the brush rests.
  let landTimer = 0;
  MB.bus.on('terrain', () => {
    clearTimeout(landTimer);
    landTimer = setTimeout(() => {
      bump();
      MB.bus.emit('trees');
      V.request();
    }, 350);
  });
  // Near the sea on a gentle shore: the ground here is below the sea plus h, or so is any of eight
  // points r metres round it. A steep bank is not shore: ground that stands `bluff` metres over the
  // sea within those r metres drops into it like a cliff, so the top is dry land right to its edge.
  TG.shore = function (x, y, r, h, bluff) {
    const Tn = MB.terrain;
    if (!Tn || !Tn.exists()) return false;
    const sea = Tn.seaLevel(), z = Tn.groundAt(x, y);
    if (z < sea + h) return true;
    if (!r || z >= sea + (bluff || Infinity)) return false;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      if (Tn.groundAt(x + Math.cos(a) * r, y + Math.sin(a) * r) < sea + h) return true;
    }
    return false;
  };
  // No generated tree stands in water (under the sea, or inside a painted lake, pond or river), on the
  // beach sand (view3d GROUND draws it up to about 0.9 m over the sea), or within 4 m of a gently
  // sloping shore. Above a steep bank (3 m up within those 4 m) a tree may stand at the edge.
  const wet = (TG.wet = function (x, y) {
    if (TG.shore(x, y, 4, 0.9, 3)) return true;
    return !!MB.areas.hit('water', x, y);
  });
  D.on('op', (op) => {
    const p = op.path;
    // sports fields, placed objects and golf areas only block fill trees (offProperty), so they
    // re-filter the forests rather than grow them again
    if (p === 'lots' || p === 'surfaces' || p === 'footpaths' || p === 'roundabouts' || p === 'sports' || p === 'objects' || p === 'golf' || p === R.SEGS || p === R.NODES || p === R.TYPES) blockVersion++;
    if (p === 'water' || p === 'surfaces' || p === 'greenery' || p === 'rail.stations' || p === REMOVALS || p === AREAS || p === 'biomeRegions' || p === 'meta' || p === MB.markings.MARKS || p.startsWith('styleLibrary.')) bump();
  });
  function removedSet(source, id) {
    if (!removed) {
      removed = new Map();
      for (const r of D.list(REMOVALS)) {
        const k = r.source + '|' + r.id;
        if (!removed.has(k)) removed.set(k, new Set());
        removed.get(k).add(r.index);
      }
    }
    return removed.get(source + '|' + id);
  }
  TG.clearRemovals = function (source, id) {
    const gone = D.list(REMOVALS).filter((r) => r.source === source && r.id === id);
    D.removeItems(REMOVALS, gone);
  };
  // (the trees saved with the map for this lot or street, js/lot-bake.js, or those worked out now)
  const held = (o, kind, list, path) => (MB.lotBake ? MB.lotBake.hold(o, kind, () => list, path) : list) || [];
  const keep = (list, source, id) => {
    const gone = removedSet(source, id);
    return gone ? list.filter((t) => !gone.has(t.src.index)) : list;
  };

  const speciesFor = (biomeId, rng, override) => override || B.pick(rng, B.biome(biomeId).treeSpecies || [{ v: 'maple', w: 1 }]);
  const tree = (x, y, species, rng, source, id, index) => ({ x: U.r2(x), y: U.r2(y), species, scale: Math.round((0.8 + rng() * 0.5) * 100) / 100, src: { source, id, index } });

  // ---- street trees ------------------------------------------------------------------------

  // Is this street tree standing in the roadway of a different road?
  function inOtherRoad(seg, tr) {
    const seen = new Set([seg.id]);
    for (const n of [seg.from, seg.to]) {
      for (const o of R.segsAt(n)) {
        if (seen.has(o.id)) continue;
        seen.add(o.id);
        const og = R.geo(o), reach = R.dims(o).roadway / 2 + 0.8, b = og.bbox;
        if (tr.x < b[0] - reach || tr.x > b[2] + reach || tr.y < b[1] - reach || tr.y > b[3] + reach) continue;
        if (G.nearestOnPoly(og.poly, tr.x, tr.y).d < reach) return true;
      }
    }
    return false;
  }
  let segCache = new WeakMap(); // keyed by the segment's geometry object
  TG.stats = { streets: 0 }; // (street runs worked out, for tests)
  TG.forget = () => {
    segCache = new WeakMap();
    lotCache = new WeakMap();
  };
  // The buildings whose walls stand near a box (their resolved views), and a signature of them: a
  // street tree's crown keeps off those walls, and the trees are worked out again when they change.
  const fpBox = new WeakMap(), fpId = new WeakMap();
  let fpNext = 1;
  // (buildings in 20 m cells by their lots, rebuilt when a building or a lot is added, moved or
  // removed; the 2D view asks for street trees every frame)
  let wallGrid = null, wallGridVer = -1, wallVer = 0;
  D.on('op', (op) => { if (op.path === 'buildings' || op.path === 'lots') wallVer++; });
  D.on('load', () => wallVer++);
  const WCELL = 20;
  function wallCells(box, fn) {
    for (let cx = Math.floor(box[0] / WCELL); cx <= Math.floor(box[2] / WCELL); cx++) for (let cy = Math.floor(box[1] / WCELL); cy <= Math.floor(box[3] / WCELL); cy++) fn(cx + ',' + cy);
  }
  function wallsNear(box) {
    if (!wallGrid || wallGridVer !== wallVer) {
      wallGrid = new Map();
      wallGridVer = wallVer;
      for (const b of D.list('buildings')) {
        const lot = b.lot && D.get('lots', b.lot), poly = lot && lot.polygon ? lot.polygon : b.resolved && b.resolved.footprint;
        if (!poly || poly.length < 3) continue;
        wallCells(G.bbox(poly, 1), (k) => { if (!wallGrid.has(k)) wallGrid.set(k, []); wallGrid.get(k).push(b); });
      }
    }
    const near = [], seen = new Set();
    let sig = '';
    const list = [];
    wallCells(box, (k) => { for (const b of wallGrid.get(k) || []) if (!seen.has(b)) seen.add(b), list.push(b); });
    for (const b of list) {
      const r = b.resolved;
      if (!r || !r.footprint || r.footprint.length < 3) continue;
      let bb = fpBox.get(r);
      if (!bb) fpBox.set(r, (bb = G.bbox(r.footprint)));
      if (!G.boxOverlap(bb, box)) continue;
      near.push(r);
      let id = fpId.get(r);
      if (!id) fpId.set(r, (id = fpNext++));
      sig += id + ',';
    }
    return { near, sig };
  }
  // A tree's crown kept off the walls near it: drawn smaller where a wall is close (its crown no
  // nearer than 0.8 of its radius to the wall, as a yard tree's), down to 0.6 of the species; or
  // left out (null)
  function offWalls(t, near) {
    const crownR = MB.view3d && MB.view3d.crownRadius;
    if (!crownR) return t;
    let d = Infinity;
    for (const r of near) {
      if (G.pointInPoly(r.footprint, t.x, t.y)) return null;
      d = Math.min(d, G.nearestOnPoly([...r.footprint, r.footprint[0]], t.x, t.y).d);
    }
    const R0 = crownR(t);
    if (R0 * 0.8 <= d) return t;
    const s = (t.scale * d) / (0.8 * R0);
    if (s < 0.6) return null;
    t.scale = Math.floor(s * 100) / 100;
    return t;
  }
  // A street tree's pit of earth in a sidewalk with no grass strip: a square `w` metres a side
  // (0: none), its middle `off` metres out from the curb line. It sits in the curb-side strip and
  // leaves the walk behind it clear: 0.9-1.5 m square, at least 0.9 m of walk behind it. The pit
  // used to be up to 1.5 m wide in the middle of the walk, nearly curb to building line.
  TG.pit = function (dims, seg) {
    const sw = dims.verge > 0 ? 0 : dims.sidewalk;
    if (!(sw > 0.9)) return { w: 0, off: 0 };
    // (a real pit is 0.9-1.5 m square, behind a 15 cm kerb band, and leaves at least 0.9 m of walk)
    const w = Math.max(0.9, Math.min(1.5, sw - 0.9));
    return { w, off: seg && seg.walk === 'wide' ? Math.max(1.1, 0.15 + w / 2) : 0.15 + w / 2 };
  };
  // ---- utility poles and their wires -------------------------------------------------------
  // Every pole and lamp post along the streets (furniture.js polesOn) and every wire strung between
  // them, in 40 m cells, rebuilt when the roads, lots or zones change. A tree keeps its crown off a
  // pole and under the wires: one that won't is drawn smaller, as a pruned tree, or left out.
  let poleIdx = null, poleKey = '';
  const PC = 40;
  function poleIndex() {
    const F = MB.furniture;
    if (!F || !F.polesOn || !F.version) return null;
    const segs = D.list(R.SEGS), key = F.version() + '|' + segs.length + '|' + D.list('zones').length;
    if (poleIdx && poleKey === key) return poleIdx;
    const cells = new Map(), put = (x0, y0, x1, y1, o) => {
      for (let cx = Math.floor(Math.min(x0, x1) / PC); cx <= Math.floor(Math.max(x0, x1) / PC); cx++)
        for (let cy = Math.floor(Math.min(y0, y1) / PC); cy <= Math.floor(Math.max(y0, y1) / PC); cy++) {
          const k = cx + ',' + cy;
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(o);
        }
    };
    poleIdx = cells; // (set first: nothing polesOn calls may come back here)
    poleKey = key;
    for (const seg of segs) {
      const ps = F.polesOn(seg);
      for (const p of ps) put(p.x, p.y, p.x, p.y, { x: p.x, y: p.y });
      const wired = ps.filter((p) => p.wires);
      for (let i = 0; i < wired.length - 1; i++) {
        const a = wired[i], b = wired[i + 1];
        if (b.breakBefore) continue;
        put(a.x, a.y, b.x, b.y, { a: [a.x, a.y], b: [b.x, b.y], h: a.jp ? 7.05 : 7.95 }); // (the lowest wire: view3d.js US_WIRES, JP_WIRES)
      }
    }
    return cells;
  }
  // (false: leave the tree out; else its scale may come down)
  function offPoles(t) {
    const idx = poleIndex();
    if (!idx || !MB.view3d || !MB.view3d.crownRadius || !MB.view3d.treeTop) return true;
    const seen = new Set();
    let s = t.scale || 1;
    const cx0 = Math.floor(t.x / PC), cy0 = Math.floor(t.y / PC);
    for (let cx = cx0 - 1; cx <= cx0 + 1; cx++) for (let cy = cy0 - 1; cy <= cy0 + 1; cy++) {
      for (const o of idx.get(cx + ',' + cy) || []) {
        if (seen.has(o)) continue;
        seen.add(o);
        const at = Object.assign({}, t, { scale: s }), cr = MB.view3d.crownRadius(at);
        if (o.a) {
          const dx = o.b[0] - o.a[0], dy = o.b[1] - o.a[1], L2 = dx * dx + dy * dy || 1, u = U.clamp(((t.x - o.a[0]) * dx + (t.y - o.a[1]) * dy) / L2, 0, 1);
          const d = Math.hypot(t.x - o.a[0] - dx * u, t.y - o.a[1] - dy * u);
          if (d > cr + 0.2) continue;
          const top = MB.view3d.treeTop(at);
          if (top <= o.h - 0.4) continue;
          s *= (o.h - 0.4) / top; // (pruned to stand under the wire)
        } else {
          const d = Math.hypot(t.x - o.x, t.y - o.y);
          if (d > cr * 0.85 + 0.25) continue;
          s *= Math.max(0, d - 0.25) / (cr * 0.85); // (its crown clear of the pole)
        }
        if (s < 0.6) return false;
      }
    }
    if (s < (t.scale || 1)) t.scale = Math.floor(s * 100) / 100;
    return true;
  }
  TG.offPoles = offPoles;
  const SIGHT = 2.6; // (a young crown's half and a bit: how far past a sign's edge a street tree stands)
  TG.forSeg = function (seg) {
    const type = R.type(seg);
    const dims = R.dims(seg, type), spacing = dims.treeSpacing;
    // a wide median's own rows of trees (type.medianTrees, a spacing: New Orleans' neutral ground)
    const medSp = type.medianTrees && (type.median || 0) >= 6 && seg.trees !== false ? type.medianTrees : 0;
    if (!spacing && !medSp) return [];
    const Lv = MB.levels;
    const g = R.geo(seg), side = (seg.walk || '') + '|' + seg.trees + '|' + dims.roadway + (Lv ? '|' + Lv.key(seg) : ''); // the kerb moves with the parking layout
    let c = segCache.get(g);
    const fv = MB.furniture ? MB.furniture.version() : 0;
    // (the driveways along it: a building edit can move them, on its own road only)
    const cuts = MB.furniture ? MB.furniture.cutsOn(seg.id) : [], boards = MB.furniture && MB.furniture.signsOn ? MB.furniture.signsOn(seg.id) : [], cutSig = cuts.concat(boards).map((w) => w.side + ':' + w.s.toFixed(3) + (w.r ? ':' + w.r : '')).join(' ');
    const dm0 = R.dims(seg, type), walls = wallsNear(G.bbox(g.poly, dm0.total / 2 + 10));
    if (c && c.version === version && c.type === type && c.fv === fv && c.side === side && c.cutSig === cutSig && c.wallSig === walls.sig) return c.trees;
    // in the grass strip where there is one, else in its pit by the curb (TG.pit)
    const pit = TG.pit(dims, seg);
    const off = dims.roadway / 2 + (dims.verge ? dims.verge * 0.5 + 0.08 : pit.w ? pit.off : dims.sidewalk ? dims.sidewalk * 0.5 : 1.5);
    const t0 = V.roadTrim(seg, seg.from, g.len) + 3, t1 = V.roadTrim(seg, seg.to, g.len) + 3;
    const usable = g.len - t0 - t1;
    const out = [];
    if (usable > 2) {
      const walks = D.list(MB.markings.MARKS).filter((m) => m.kind === 'crosswalk' && m.segment === seg.id).map((m) => m.at * g.len);
      const mid = G.polyAt(g.poly, g.cum, g.len / 2);
      const biome = B.biomeAt(mid.x, mid.y);
      const rng = U.mulberry32(B.hash('street|' + seg.id));
      const n = spacing ? Math.max(1, Math.floor(usable / spacing)) : 0;
      const onGround = Lv && Lv.groundTest(seg); // none on bridges, in cuts or over tunnels
      // (none under a monorail station, its walkways or stairs: rail.js Rail.monorailStation)
      const monoKeep = MB.rail && MB.rail.monorailStation ? D.list('rail.stations').map((st) => MB.rail.monorailStation(st)).filter(Boolean).flatMap((L) => L.keepOut) : [];
      let index = 0;
      const rows = [];
      if (spacing) for (const side of [1, -1]) rows.push({ side, off, n });
      // (the median's rows in from its kerbs, clear of a track down the middle)
      if (medSp) for (const side of [1, -1]) rows.push({ side, off: type.median / 2 - 1.9, n: Math.max(1, Math.floor(usable / medSp)), med: true });
      for (const { side, off, n, med } of rows) {
        for (let i = 0; i < n; i++, index++) {
          let s = t0 + (usable * (i + 0.5)) / n + (rng() - 0.5) * (med ? medSp : spacing) * 0.2;
          // (before a business's sign: along to where it can be read past, no further than to the next tree's half)
          const sign = !med && boards.find((w) => w.side === side && Math.abs(w.s - s) < w.hw + SIGHT);
          if (sign) { const to = [-1, 1].map((e) => sign.s + e * (sign.hw + SIGHT + 0.05)).sort((p, q) => Math.abs(p - s) - Math.abs(q - s)).find((p) => p > t0 && p < t0 + usable && Math.abs(p - s) < spacing * 0.4 && !boards.some((w) => w.side === side && Math.abs(w.s - p) < w.hw + SIGHT)); if (to == null) { rng(); continue; } s = to; }
          const species = speciesFor(biome, rng, type.streetTreeSpecies);
          const tr = (() => {
            const p = G.polyAt(g.poly, g.cum, s), o = med ? side * off + (dims.shift || 0) : side * off;
            return tree(p.x - p.ty * o, p.y + p.tx * o, species, rng, 'road', seg.id, index);
          })();
          if (onGround && !onGround(s)) continue;
          if (walks.some((w) => Math.abs(w - s) < 4)) continue; // keep crosswalks clear
          if (!med && cuts.some((w) => w.side === side && Math.abs(w.s - s) < (w.r || 3.5))) continue; // and driveways
          if (inOtherRoad(seg, tr)) continue; // sharp corners and wide junctions
          if (monoKeep.some((k) => G.pointInPoly(k, tr.x, tr.y))) continue;
          if (wet(tr.x, tr.y)) continue;
          if (!offWalls(tr, walls.near)) continue; // (a crown through a shop front or a row house)
          if (!offPoles(tr)) continue; // (nor through a pole or up into its wires)
          out.push(tr);
        }
      }
    }
    TG.stats.streets++;
    c = { version, type, fv, side, cutSig, wallSig: walls.sig, trees: keep(held(seg, 'trees', out, R.SEGS), 'road', seg.id) };
    segCache.set(g, c);
    return c.trees;
  };

  // ---- yard trees --------------------------------------------------------------------------

  let lotCache = new WeakMap(); // keyed by building.resolved
  const SEA_PINES = new Set(['rjp-shore-house', 'rjp-rebuild', 'rjp-net-owner', 'rjp-hill-house', 'rjp-minshuku', 'rjp-hotel', 'rjp-fisher-row']);
  // (how far back a lot running down to the sea is dry, in from its street, all across)
  TG.seaEdge = (lot) => { const { len, world, ext } = B.frontFrame(lot), v1 = ext(lot.polygon).v1; let vd = v1; for (const f of [0.2, 0.5, 0.8]) for (let v = 0; v < v1; v += 0.5) { const q = world(len * f, v); if (B.wetAt(q[0], q[1])) { vd = Math.min(vd, v); break; } } return vd; };
  TG.seaPines = (b) => !!(b && SEA_PINES.has(b.buildingType) && B.waterBehind && B.waterBehind(D.get('lots', b.lot)));
  TG.forBuilding = function (b) {
    const r = b.resolved;
    if (!r) return [];
    let c = lotCache.get(r);
    if (c && c.version === version) return c.trees;
    const lot = D.get('lots', b.lot), type = B.type(b.buildingType);
    const out = [];
    // a farm's crop in its rows (furniture.js farmyard: apple trees, Christmas trees, blueberries,
    // a nursery's saplings), instead of yard trees
    const farm = MB.furniture && MB.furniture.yard && B.FARMS.includes(B.character(type)) ? MB.furniture.yard(b) : null;
    if (lot && farm && farm.crops) {
      farm.crops.forEach((c, i) => {
        const p = farm.world(c.u, c.v);
        out.push({ x: U.r2(p[0]), y: U.r2(p[1]), species: c.species, scale: c.scale, src: { source: 'lot', id: lot.id, index: i } });
      });
    } else if (lot && r.home) {
      // (laid out with the rest of its yard, js/home-plan.js: each crown the size it has there)
      const f = B.frontFrame(lot), rng = U.mulberry32(B.hash('yard|' + b.seed + '|' + b.lot)), row = speciesFor(r.biome, rng), orch = r.home.areas.find((a) => a.kind === 'orchard');
      r.home.trees.forEach((q, i) => {
        const p = f.world(q.u, q.v), o = orch && orch.rect, fruit = o && q.u > o[0] && q.u < o[2] && q.v > o[1] && q.v < o[3], t = tree(p[0], p[1], fruit ? 'apple' : q.row ? row : speciesFor(r.biome, rng), rng, 'lot', lot.id, i);
        const R1 = () => { t.scale = 1; return MB.view3d && MB.view3d.crownRadius ? MB.view3d.crownRadius(t) : Tr.species(t.species).crown / 2; }; let R = R1();
        // (one too big to stand there even young: another that is not; the smallest of them kept small)
        if (q.r < R * 0.45) { const r2 = U.mulberry32(B.hash('small|' + b.seed + '|' + i)); let best = [t.species, R]; for (let k = 0; k < 10 && best[1] * 0.45 > q.r; k++) { t.species = speciesFor(r.biome, r2); R = R1(); if (R < best[1]) best = [t.species, R]; } [t.species, R] = best; }
        t.scale = Math.floor(U.clamp(q.r / R, 0.25, 1.5) * 100) / 100; out.push(t);
      });
    } else if (lot && r.industry) {
      // (a warehouse's or a trucking place's: in the strips its plan leaves in planting, js/industry-3d.js)
      const f = B.frontFrame(lot), rng = U.mulberry32(B.hash('yard|' + b.seed + '|' + b.lot)), row = speciesFor(r.biome, rng);
      MB.industry3d.trees(b).forEach((q, i) => { const p = f.world(q.u, q.v), t = tree(p[0], p[1], row, rng, 'lot', lot.id, i); t.scale = 1; const R1 = MB.view3d && MB.view3d.crownRadius ? MB.view3d.crownRadius(t) : Tr.species(t.species).crown / 2; t.scale = Math.floor(U.clamp(q.r / R1, 0.3, 1.2) * 100) / 100; if (R1 * t.scale < q.r + 0.04) out.push(t); });
    } else if (lot) {
      const dsg = b.designId ? D.list('designs').find((x) => x.id === b.designId) : null; // (a design may keep fewer: a gassho house's, room for its kura)
      const [n0, n1] = (dsg && dsg.yardTrees) || type.yardTrees || [0, 0];
      const rng = U.mulberry32(B.hash('yard|' + b.seed + '|' + b.lot));
      const want = n0 + Math.floor(rng() * (n1 - n0 + 1));
      const box = G.bbox(lot.polygon);
      const yard = P.offset([{ polygon: lot.polygon }], -1.8); // keep trunks off the lot line
      const clear = r.footprint.length > 2 ? P.offset([{ polygon: r.footprint }], 2, true) : [];
      // nor in the driveway or on the front walk (furniture.js), with room for a crown beside them
      const paved = MB.furniture && MB.furniture.shapes ? MB.furniture.shapes(b).map((sh) => P.offset([{ polygon: sh.polygon }], sh.kind === 'drive' ? 1.6 : 1.1, true)).flat() : [];
      if (paved.length) clear.push(...paved);
      // nor through a detached garage (buildings.js r.garage)
      if (r.garage && r.garage.kind === 'detached') clear.push(...P.offset([{ polygon: r.garage.polygon }], 2, true));
      // nor through a porch or deck (yard.js), its steps or the ground just round it
      const ex = MB.yard && MB.yard.extras ? MB.yard.extras(b) : null;
      for (const pa of ex ? ex.porchAreas : []) {
        const at = (s2, o) => [pa.a[0] + pa.tx * s2 + pa.nx * o, pa.a[1] + pa.ty * s2 + pa.ny * o], s0 = pa.c - pa.W / 2 - 1.2, s1 = pa.c + pa.W / 2 + 1.2, o1 = pa.dp + 2.5;
        clear.push({ polygon: [at(s0, -0.5), at(s1, -0.5), at(s1, o1), at(s0, o1)] });
      }
      // nor on any flight of steps (yard.js stepZones: doors, back and side doors, porches), with
      // half a metre round it
      for (const z of MB.yard && MB.yard.stepZones ? MB.yard.stepZones(b) : []) {
        const tx = -z.ny, ty = z.nx, at = (s2, o) => [z.x + tx * s2 + z.nx * o, z.y + ty * s2 + z.ny * o];
        clear.push({ polygon: [at(-z.hw - 0.5, -0.3), at(z.hw + 0.5, -0.3), at(z.hw + 0.5, z.reach + 0.5), at(-z.hw - 0.5, z.reach + 0.5)] });
      }
      // (nor where a Japanese home's plan has something, or keeps the ground open: js/niwa.js)
      if (r.niwa) { const f = B.frontFrame(lot); for (const a of r.niwa.areas) { const q = a.rect, m = 0.35; clear.push({ polygon: [[q[0] - m, q[1] - m], [q[2] + m, q[1] - m], [q[2] + m, q[3] + m], [q[0] - m, q[3] + m]].map((p) => f.world(p[0], p[1])) }); } }
      // a business on a paved lot (furniture.js F.pad): its trees stand in the planted strip along
      // the street, never in the parking or on the entries
      const pad = MB.furniture && MB.furniture.pad ? MB.furniture.pad(b) : null;
      if (pad) for (const sh of MB.furniture.padShapes(b)) clear.push(...P.offset([{ polygon: sh.polygon }], 0.5, true));
      // (and a casino's pylon, with room for a crown beside its legs and board)
      if (pad) for (const sg of pad.signs) if (sg.t === 'heart') clear.push({ polygon: [pad.world(sg.u - 4.6, -1), pad.world(sg.u + 4.6, -1), pad.world(sg.u + 4.6, 3), pad.world(sg.u - 4.6, 3)] });
      else if (sg.t === 'casino') clear.push({ polygon: [pad.world(sg.u - 5, -1), pad.world(sg.u + 5, -1), pad.world(sg.u + 5, sg.v + sg.w + 4), pad.world(sg.u - 5, sg.v + sg.w + 4)] });
      // (and a business's sign, so it is seen from the road: js/front-plan.js)
      if (pad && MB.frontPlan) for (const q of MB.frontPlan.sightOf(b)) clear.push({ polygon: q });
      // a shopping centre's planted islands, a tree in each (furniture.js center)
      if (pad && pad.trees) pad.trees.forEach((t, i) => {
        const p = pad.world(t.u, t.v); if (MB.frontPlan && MB.frontPlan.sightOf(b).some((q) => G.pointInPoly(q, p[0], p[1]))) return;
        const t2 = tree(p[0], p[1], speciesFor(r.biome, rng), rng, 'lot', lot.id, 1000 + i);
        // (its crown clear of the walls round it: drawn smaller where it must be, or left out)
        if (MB.view3d && MB.view3d.crownRadius) {
          const R0 = MB.view3d.crownRadius(t2), near = MB.doc.list('buildings').reduce((m, o) => { const f = o.resolved && o.resolved.footprint; return f && f.length > 2 && f.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 60) ? Math.min(m, G.pointInPoly(f, p[0], p[1]) ? 0 : G.nearestOnPoly([...f, f[0]], p[0], p[1]).d) : m; }, Infinity), fit = near / 0.8 - 0.1;
          if (R0 > fit) { const s = (t2.scale * fit) / R0; if (s < 0.5) return; t2.scale = Math.floor(s * 100) / 100; }
        }
        out.push(t2);
      });
      // how far a point in a paved lot is from the nearest other building's walls (within reach)
      const lb = pad ? lot.polygon.reduce((m, q) => [Math.min(m[0], q[0]), Math.min(m[1], q[1]), Math.max(m[2], q[0]), Math.max(m[3], q[1])], [Infinity, Infinity, -Infinity, -Infinity]) : null;
      const others = pad ? MB.doc.list('buildings').filter((o) => o !== b && o.resolved && o.resolved.footprint && o.resolved.footprint.length > 2 && o.resolved.footprint.some((q) => q[0] > lb[0] - 12 && q[0] < lb[2] + 12 && q[1] > lb[1] - 12 && q[1] < lb[3] + 12)) : [];
      const padNeighbourRoom = (x, y, reach) => {
        let d = Infinity;
        for (const o of others) {
          const fp = o.resolved.footprint;
          d = Math.min(d, G.pointInPoly(fp, x, y) ? 0 : G.nearestOnPoly([...fp, fp[0]], x, y).d);
          if (d <= 0) break;
        }
        return Math.min(d, reach * 2);
      };
      const flen = lot.front && lot.front.length === 2 ? G.dist(lot.front[0][0], lot.front[0][1], lot.front[1][0], lot.front[1][1]) : 0;
      // where to try: anywhere in the yard, or for a business, along the middle of its street strip
      const spot = () => (pad ? pad.world(rng() * flen, pad.strip * (0.4 + rng() * 0.2)) : [box[0] + rng() * (box[2] - box[0]), box[1] + rng() * (box[3] - box[1])]);
      const inYard = (x, y) => (pad ? G.pointInPoly(lot.polygon, x, y) : yard.some((s) => P.inShape(s, x, y)));
      // A house's tree keeps its whole crown over its own lot (no crown through a fence or over the
      // neighbour's) and off the walls; one that won't fit is drawn smaller, down to 0.7 of the
      // species, or left out. A business's street-strip trees may lean over the sidewalk.
      const ring = [...lot.polygon, lot.polygon[0]], foot = r.footprint.length > 2 ? [...r.footprint, r.footprint[0]] : null;
      const garageRing = r.garage && r.garage.kind === 'detached' ? [...r.garage.polygon, r.garage.polygon[0]] : null;
      const crownR = MB.view3d && MB.view3d.crownRadius ? MB.view3d.crownRadius : (t) => (Tr.species(t.species).crown * (t.scale || 1) * 1.35) / 2;
      // (Okinawa: an open stair up the front corner and a water tank out back count as walls)
      const ost = MB.view3d && MB.view3d.outsideStair ? MB.view3d.outsideStair(b) : null, stairRing = ost ? [...ost.quad, ost.quad[0]] : null;
      const gtk = MB.view3d && MB.view3d.groundTank ? MB.view3d.groundTank(b) : null;
      // (a fuel depot's tank yard, its bund wall counting as a wall too)
      const stk = MB.view3d && MB.view3d.storageTanks ? MB.view3d.storageTanks(b) : null, bundRing = stk ? [...stk.bund, stk.bund[0]] : null;
      // (Snow Country: a wind lobby at the door, the oil tank beside the house)
      const lob = MB.view3d && MB.view3d.windLobby ? MB.view3d.windLobby(b) : null, lobRing = lob ? [...lob.quad, lob.quad[0]] : null, otk = MB.view3d && MB.view3d.oilTank ? MB.view3d.oilTank(b) : null;
      const xq = (MB.view3d && MB.view3d.frontExtras ? MB.view3d.frontExtras(b) : []).map((g) => ({ q: g.quad, ring: [...g.quad, g.quad[0]] })); // (Onsen Towns: curved gable, foot bath)
      const xRoom = (x, y) => xq.reduce((m, g) => Math.min(m, G.pointInPoly(g.q, x, y) ? 0 : G.nearestOnPoly(g.ring, x, y).d / 0.8), Infinity);
      const room = (x, y) => Math.min(xRoom(x, y), G.nearestOnPoly(ring, x, y).d, foot ? G.nearestOnPoly(foot, x, y).d / 0.8 : Infinity, garageRing ? G.nearestOnPoly(garageRing, x, y).d / 0.8 : Infinity,
        stairRing ? (G.pointInPoly(ost.quad, x, y) ? 0 : G.nearestOnPoly(stairRing, x, y).d / 0.8) : Infinity, gtk ? Math.max(0, Math.hypot(x - gtk.x, y - gtk.y) - gtk.r) / 0.8 : Infinity,
        bundRing ? (G.pointInPoly(stk.bund, x, y) ? 0 : G.nearestOnPoly(bundRing, x, y).d / 0.8) : Infinity,
        lobRing ? (G.pointInPoly(lob.quad, x, y) ? 0 : G.nearestOnPoly(lobRing, x, y).d / 0.8) : Infinity, otk ? Math.max(0, Math.hypot(x - otk.x, y - otk.y) - otk.r) / 0.8 : Infinity);
      // a village compound's windbreak (biome.windbreak {species, share, spacing}): a row of fukugi
      // inside the side and back walls, each crown inside the lot, clear of the house and paving
      // A fishing port house or inn whose lot runs down to the sea (SEA_PINES, a type-id set, so
      // no migration): a row of black pines along the seaward edge only, the shore's windbreak
      const sea = !pad && TG.seaPines(b);
      const wb = !pad && (B.biome(r.biome).windbreak || (sea ? { species: 'japanese-black-pine', spacing: 3.2, seaward: true } : null));
      if (wb && U.mulberry32(B.hash('windbreak|' + b.seed + '|' + b.lot))() < (wb.share == null ? 1 : wb.share)) {
        const wr = U.mulberry32(B.hash('windbreak-row|' + b.seed + '|' + b.lot)), sp = wb.spacing || 2.5, poly = lot.polygon, fr = lot.front && lot.front.length === 2 ? lot.front : null;
        const isFront = (a, c) => fr && [a, c].every((q) => fr.some((f) => Math.hypot(f[0] - q[0], f[1] - q[1]) < 0.6));
        let k = 0;
        if (wb.seaward) {
          // (the seaward row: parallel to the street, at the last dry depth across the lot, which
          // may run past the waterline, each crown kept on dry ground inside the lot)
          const { len: fl, world: fw, ext } = B.frontFrame(lot), le = ext(poly);
          let vd = le.v1;
          for (const f of [0.2, 0.5, 0.8]) for (let v = 0; v < le.v1; v += 0.5) { const q = fw(fl * f, v); if (wet(q[0], q[1])) { vd = Math.min(vd, v); break; } }
          for (let u = Math.max(0, le.u0) + sp / 2; u < Math.min(fl, le.u1) - sp / 4; u += sp) {
            const t = tree(0, 0, wb.species, wr, 'lot', lot.id, 500 + k++);
            t.scale = Math.round((0.95 + wr() * 0.25) * 100) / 100;
            const R0 = crownR(t) + 0.15, [x, y] = fw(u + (wr() - 0.5) * 0.4, vd - R0 - 0.2);
            if (!G.pointInPoly(poly, x, y) || clear.some((s2) => P.inShape(s2, x, y))) continue;
            if (room(x, y) < R0 - 0.1 || out.some((q) => Math.hypot(q.x - x, q.y - y) < sp * 0.8)) continue;
            if (wet(x, y) || MB.areas.hit('surfaces', x, y)) continue;
            const a2 = fw(u, vd - 0.2);
            if (wet(a2[0], a2[1])) continue;
            t.x = U.r2(x);
            t.y = U.r2(y);
            out.push(t);
          }
        }
        for (let e = 0; e < (wb.seaward ? 0 : poly.length); e++) {
          const a = poly[e], c = poly[(e + 1) % poly.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (L < sp || isFront(a, c)) continue;
          const tx = (c[0] - a[0]) / L, ty = (c[1] - a[1]) / L;
          for (let u = sp / 2; u < L - sp / 4; u += sp) {
            const t = tree(0, 0, wb.species || 'fukugi', wr, 'lot', lot.id, 500 + k++);
            t.scale = Math.round((0.85 + wr() * 0.25) * 100) / 100;
            const R0 = crownR(t) + 0.15;
            // (inward: whichever side of the edge is in the lot)
            let x = a[0] + tx * u - ty * R0, y = a[1] + ty * u + tx * R0;
            if (!G.pointInPoly(poly, x, y)) { x = a[0] + tx * u + ty * R0; y = a[1] + ty * u - tx * R0; }
            if (!G.pointInPoly(poly, x, y) || clear.some((s) => P.inShape(s, x, y))) continue;
            if (room(x, y) < R0 - 0.1 || out.some((q) => Math.hypot(q.x - x, q.y - y) < sp * 0.8)) continue;
            if (wet(x, y) || MB.areas.hit('surfaces', x, y)) continue;
            t.x = U.r2(x);
            t.y = U.r2(y);
            out.push(t);
          }
        }
      }
      for (let i = 0, tries = 0; i < want && tries < want * 14; tries++) {
        const [x, y] = spot();
        if (!inYard(x, y) || clear.some((s) => P.inShape(s, x, y))) continue;
        if (out.some((t) => Math.hypot(t.x - x, t.y - y) < (pad ? 6 : 4))) continue;
        if (wet(x, y) || MB.areas.hit('surfaces', x, y)) continue; // not in the water, nor through a deck or a gravel yard
        const t = tree(x, y, speciesFor(r.biome, rng), rng, 'lot', lot.id, i);
        if (!pad) {
          const R0 = crownR(t), fit = room(x, y);
          if (R0 > fit) {
            const s = (t.scale * fit) / R0;
            if (s < 0.7) continue;
            t.scale = Math.floor(s * 100) / 100;
          }
        } else {
          // (a street-strip tree leans over the sidewalk, but never into the next lot's walls: a
          // downtown casino built to its lot line beside a chapel's parking)
          const R0 = crownR(t), own = foot ? G.nearestOnPoly(foot, x, y).d / 0.8 - 0.1 : Infinity, fit = Math.min(padNeighbourRoom(x, y, R0 + 1) / 0.8 - 0.1, r.lot ? own : Infinity); // (nor, where a lot is laid out with its building near the street, into its own)
          if (R0 > fit) {
            const s = (t.scale * fit) / R0;
            if (s < 0.7) continue;
            t.scale = Math.floor(s * 100) / 100;
          }
          // (an older lot's: only drawn smaller, never left out, so every other tree stays where it was)
          const R1 = crownR(t); if (R1 > own) t.scale = Math.floor(Math.max(0.35, (t.scale * own) / R1) * 100) / 100;
        }
        out.push(t);
        i++;
      }
    }
    c = { version, trees: keep(held(b, 'trees', out.filter(offPoles)), 'lot', b.lot) }; // (yard, pad and windbreak trees clear of the poles and wires)
    lotCache.set(r, c);
    return c.trees;
  };

  // ---- forest and park fill ----------------------------------------------------------------

  // greenery id -> its tree area, rebuilt when the areas change (they bump `version`)
  let areaIndex = null, areaIndexKey = '';
  TG.areaOf = (greeneryId) => {
    const list = D.list(AREAS), key = version + '|' + list.length;
    if (!areaIndex || areaIndexKey !== key) {
      areaIndex = new Map();
      for (const a of list) if (!areaIndex.has(a.greenery)) areaIndex.set(a.greenery, a); // the first, as find() gave
      areaIndexKey = key;
    }
    return areaIndex.get(greeneryId);
  };
  // Smooth value noise in 0..1, used to open clearings.
  function noise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const hsh = (a, b) => (B.hash(seed + '|' + a + '|' + b) % 10000) / 10000;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const top = hsh(xi, yi) + (hsh(xi + 1, yi) - hsh(xi, yi)) * sx, bot = hsh(xi, yi + 1) + (hsh(xi + 1, yi + 1) - hsh(xi, yi + 1)) * sx;
    return top + (bot - top) * sy;
  }
  // Fill trees give way to property and roads: none stand on a lot or in a road corridor.
  const lotBoxes = new WeakMap();
  // a park's or wood's trees clear of the poles and wires along its streets (copies: the raw
  // layout keeps its sizes for when the poles move); the undergrowth stays as it is
  function areaOffPoles(trees) {
    if (!poleIdx) return trees;
    const out = [];
    for (const t of trees) {
      if (t.src && t.src.source === 'under') { out.push(t); continue; }
      const c = Object.assign({}, t);
      if (offPoles(c)) out.push(c.scale === t.scale ? t : c);
    }
    return out;
  }
  TG.offProperty = offProperty;
  TG.property = (g) => property(g).map((b) => b.shape); // (the lots, roads, paths, pitches and paving in a shape's reach)
  function property(g) {
    const box = MB.areas.box(g), blocks = [];
    for (const l of D.list('lots')) {
      let lb = lotBoxes.get(l.polygon);
      if (!lb) lotBoxes.set(l.polygon, (lb = G.bbox(l.polygon)));
      if (G.boxOverlap(lb, box)) blocks.push({ shape: { polygon: l.polygon }, box: lb });
    }
    for (const f of MB.sports ? D.list('sports') : []) {
      const sb = MB.sports.build(f);
      if (G.boxOverlap(sb.box, box)) blocks.push({ shape: { polygon: sb.outline }, box: sb.box });
    }
    for (const o of MB.objects ? D.list('objects') : []) {
      const ob = MB.objects.build(o), obox = ob.box;
      if (G.boxOverlap(obox, box)) blocks.push({ shape: { polygon: ob.outline }, box: obox });
    }
    for (const gb of MB.golf ? MB.golf.treeBlocks() : []) if (G.boxOverlap(gb.box, box)) blocks.push(gb); // fairways, greens, tees, bunkers
    for (const sf of D.list('surfaces')) {
      const sb = MB.areas.box(sf);
      if (G.boxOverlap(sb, box)) blocks.push({ shape: { polygon: sf.polygon, holes: sf.holes || [] }, box: sb });
    }
    for (const s of D.list(R.SEGS)) {
      if (!G.boxOverlap(G.bbox(R.geo(s).poly, R.dims(s).total / 2 + 1), box)) continue;
      for (const sh of MB.zones.roadCorridor(s)) blocks.push({ shape: sh, box: G.bbox(sh.polygon) });
    }
    for (const f of D.list('footpaths')) {
      if (!G.boxOverlap(MB.paths.box(f), box)) continue;
      for (const sh of MB.paths.corridor(f, 1)) blocks.push({ shape: sh, box: G.bbox(sh.polygon) });
    }
    const RBm = MB.roundabouts;
    for (const rb of RBm ? D.list(RBm.RBS) : []) {
      const o = RBm.shape(rb).outer + 0.5, rbox = [rb.x - o, rb.y - o, rb.x + o, rb.y + o];
      if (G.boxOverlap(rbox, box)) blocks.push({ shape: { polygon: P.circle(rb.x, rb.y, o, 24) }, box: rbox });
    }
    return blocks;
  }
  function offProperty(g, trees) {
    const box = MB.areas.box(g), CELL = 40, blocks = property(g);
    if (!blocks.length) return trees;
    const grid = new Map();
    for (const bl of blocks) {
      const x0 = Math.floor(Math.max(bl.box[0], box[0]) / CELL), x1 = Math.floor(Math.min(bl.box[2], box[2]) / CELL);
      const y0 = Math.floor(Math.max(bl.box[1], box[1]) / CELL), y1 = Math.floor(Math.min(bl.box[3], box[3]) / CELL);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const k = cx + ',' + cy;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(bl);
      }
    }
    return trees.filter((t) => {
      const list = grid.get(Math.floor(t.x / CELL) + ',' + Math.floor(t.y / CELL));
      if (!list) return true;
      for (const bl of list) if (t.x >= bl.box[0] && t.x <= bl.box[2] && t.y >= bl.box[1] && t.y <= bl.box[3] && P.inShape(bl.shape, t.x, t.y)) return false;
      return true;
    });
  }
  // Hand-placed trees standing where a lot, a road or a roundabout now is are removed with the
  // same edit (so one undo brings them back).
  D.on('precommit', (live) => {
    if (!D.list(Tr.TREES).length) return;
    const gone = new Set(), lots = new Set(), segs = new Set(), rbs = new Set();
    for (const op of live.slice()) {
      if (op.path === 'lots' && op.t !== 'rem') lots.add(op.t === 'upd' ? op.id : op.obj.id);
      else if (op.path === R.SEGS && op.t !== 'rem') segs.add(op.t === 'upd' ? op.id : op.obj.id);
      else if (op.path === R.NODES && op.t === 'upd') for (const s of R.segsAt(op.id)) segs.add(s.id);
      else if (op.path === 'roundabouts' && op.t !== 'rem') rbs.add(op.t === 'upd' ? op.id : op.obj.id);
    }
    for (const id of lots) {
      const lot = D.get('lots', id);
      if (!lot || lot.orphaned || !lot.polygon || lot.polygon.length < 3) continue;
      const lb = G.bbox(lot.polygon);
      const r = Math.hypot(lb[2] - lb[0], lb[3] - lb[1]) / 2 + 1;
      for (const t of Tr.within((lb[0] + lb[2]) / 2, (lb[1] + lb[3]) / 2, r)) if (G.pointInPoly(lot.polygon, t.x, t.y)) gone.add(t);
    }
    for (const id of segs) {
      const s = R.seg(id);
      if (!s) continue;
      const g = R.geo(s), half = R.dims(s).roadway / 2 + 0.5, b = g.bbox;
      const r = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + half + 1;
      for (const t of Tr.within((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, r)) if (G.nearestOnPoly(g.poly, t.x, t.y).d < half) gone.add(t);
    }
    const RBm = MB.roundabouts;
    for (const id of rbs) {
      const rb = RBm && RBm.get(id);
      if (rb) for (const t of Tr.within(rb.x, rb.y, RBm.shape(rb).outer)) gone.add(t);
    }
    if (gone.size) D.removeItems(Tr.TREES, [...gone]);
  });

  const areaCache = new Map(); // greenery id -> {polygon, version, raw, blockVersion, trees}
  D.on('load', () => areaCache.clear());
  // Trees standing close together in a forest grow taller than the same tree on a street, up to near three quarters of the real
  // one's height; more of it goes up than out, and they stand further apart, so as much of the sky is covered as before.
  //   TG.stand(species, grow)   { scale, tall, keep }: times its size, times its height again, and how many of them there are
  // (grow: how big this wood's trees are, 1 the usual; saplings stay saplings. A tree already that tall is left as it is.)
  const stands = new Map();
  TG.stand = (species, grow = 1) => {
    const key = species + '|' + grow; let s = stands.get(key);
    if (s) return s;
    const real = MB.treeForms && MB.treeForms.REAL[species], V3 = MB.view3d;
    if (!V3 || !V3.treeSize) return { scale: 1, tall: 1, keep: 1 };
    let k = 1;
    if (real && !Tr.species(species).shrub) { const z = V3.treeSize({ x: 0, y: 0, species, scale: 1.05 }, 0.5, 0.5); k = U.clamp((0.75 * real[0] * Math.min(1, grow)) / ((z.trunkH + z.crownH) * grow), 1, 3); }
    const scale = Math.pow(k, 0.4), r = (v) => Math.round(v * 1000) / 1000;
    stands.set(key, (s = { scale: r(scale), tall: r(k / scale), keep: r(1 / (scale * scale)) }));
    return s;
  };
  const grown = (t, grow, rng) => {
    const s = TG.stand(t.species, grow);
    t.scale = Math.round(t.scale * grow * s.scale * 100) / 100;
    if (s.tall > 1) t.tall = Math.round(s.tall * 100) / 100;
    return rng() <= s.keep;
  };
  TG.forArea = function (g) {
    const ta = TG.areaOf(g.id);
    const def = g.wood ? fillOf(g.kind, g.wood) : FILL[g.kind];
    if (!ta && !def) return [];
    let c = areaCache.get(g.id);
    if (c && c.polygon === g.polygon && c.version === version && c.kind === g.kind && c.layout === (MB.parks ? MB.parks.kindOf(g) : g.layout || null)) {
      poleIndex();
      if (c.blockVersion !== blockVersion || c.poleKey !== poleKey) {
        c.trees = areaOffPoles(offProperty(g, c.raw));
        c.blockVersion = blockVersion;
        c.poleKey = poleKey;
      }
      return c.trees;
    }
    const density = ta ? ta.density : def.density, clearings = ta && ta.clearings != null ? ta.clearings : def ? def.clearings : 0;
    const seed = ta ? ta.seed : B.hash(g.id) % 100000;
    const out = [];
    const wild = g.kind === 'forest' && g.wood && MB.woods ? MB.woods : null, packAt = wild && wild.packsIn(G.bbox(g.polygon)); // (js/woods.js: each tree of the wood where it stands)
    const parkL = MB.parks && g.kind === 'park' ? MB.parks.layout(g) : null; // (its paths, plaza, pond, fieldhouse: parks.js)
    if (density > 0.001) {
      const cell = Math.sqrt(100 / ((wild ? 1 : density) * MAX_PER_100));
      const box = G.bbox(g.polygon), shape = { polygon: g.polygon, holes: g.holes || [] };
      const c0 = Math.floor(box[0] / cell), r0 = Math.floor(box[1] / cell);
      const cols = Math.ceil(box[2] / cell) - c0, rows = Math.ceil(box[3] / cell) - r0;
      const centroid = P.centroid(g.polygon);
      const biome = B.biomeAt(centroid[0], centroid[1]);
      const clearScale = 28 + clearings * 40;
      if (cols * rows < 400000) {
        for (let cy = 0; cy < rows; cy++) {
          for (let cx = 0; cx < cols; cx++) {
            const index = cy * cols + cx;
            const rng = U.mulberry32(B.hash(seed + '|' + (c0 + cx) + '|' + (r0 + cy)));
            const x = (c0 + cx + 0.15 + rng() * 0.7) * cell, y = (r0 + cy + 0.15 + rng() * 0.7) * cell;
            if (clearings > 0 && noise(x / clearScale, y / clearScale, seed) < clearings * 0.55) continue;
            if (!P.inShape(shape, x, y) || wet(x, y)) continue;
            if (parkL && MB.parks.clearOf(parkL, x, y)) continue; // (a park's paths, plaza and pond: parks.js)
            if (wild) {
              const w = wild.at(g, packAt(x, y)); if (rng() > (w.density * density) / wild.USUAL) continue;
              const t = tree(x, y, (ta && ta.species) || B.pick(rng, w.trees), rng, 'area', g.id, index); if (grown(t, w.grow, rng)) out.push(t); continue;
            }
            const t = tree(x, y, speciesFor(biome, rng, (ta && ta.species) || (def && def.species)), rng, 'area', g.id, index);
            if (g.kind !== 'forest' || grown(t, 1, rng)) out.push(t); // (a pine belt plants black pines whatever the pack)
            if (def && def.grow) t.scale = Math.round(t.scale * def.grow * 100) / 100; // (grown tall in a belt, not a garden's clipped size)
          }
        }
      }
    }
    // the undergrowth, on a finer grid of its own; noise gathers it into thickets
    const under = TG.undergrowth(g, ta), low = [];
    if (g.kind === 'meadow') low.push(...MB.meadow.fill(g, under, (x, y, species, rng, index) => tree(x, y, species, rng, 'under', g.id, index)));
    else if (under > 0.001) {
      const box = G.bbox(g.polygon), shape = { polygon: g.polygon, holes: g.holes || [] }, cell = UNDER_CELL;
      const c0 = Math.floor(box[0] / cell), r0 = Math.floor(box[1] / cell);
      const cols = Math.ceil(box[2] / cell) - c0, rows = Math.ceil(box[3] / cell) - r0;
      const centroid = P.centroid(g.polygon), mix = TG.shrubMix(B.biome(B.biomeAt(centroid[0], centroid[1])));
      const clearScale = 28 + clearings * 40;
      // a cell holds a bush with chance top * (noise squared * 3.6): thick in places, bare in others
      let top = Math.min(1, (under * UNDER_PER_100 * cell * cell) / 100);
      if (cols * rows < 1500000) {
        for (let cy = 0; cy < rows; cy++) {
          for (let cx = 0; cx < cols; cx++) {
            const rng = U.mulberry32(B.hash(seed + '|u|' + (c0 + cx) + '|' + (r0 + cy)));
            const roll = rng();
            if (!wild && roll > top * 3.6) continue;
            const x = (c0 + cx + 0.1 + rng() * 0.8) * cell, y = (r0 + cy + 0.1 + rng() * 0.8) * cell;
            const w = wild && wild.at(g, packAt(x, y)); if (w) top = Math.min(1, (((under * w.shrubs) / UNDER.forest) * UNDER_PER_100 * cell * cell) / 100);
            const n = noise(x / 13, y / 13, seed + 17);
            if (roll > top * 3.6 * n * n) continue;
            if (clearings > 0 && noise(x / clearScale, y / clearScale, seed) < clearings * 0.55) continue;
            if (!P.inShape(shape, x, y) || wet(x, y)) continue;
            if (parkL && MB.parks.clearOf(parkL, x, y)) continue;
            const t = tree(x, y, B.pick(rng, w ? w.under : mix), rng, 'under', g.id, cy * cols + cx);
            t.scale = Math.round((0.7 + rng() * 0.7) * 100) / 100;
            low.push(t);
          }
        }
      }
    }
    // bushes first, so the map draws the tree crowns over them
    const raw = keep(low, 'under', g.id).concat(keep(out, 'area', g.id));
    poleIndex();
    c = { polygon: g.polygon, version, kind: g.kind, layout: MB.parks ? MB.parks.kindOf(g) : g.layout || null, raw, blockVersion, poleKey, trees: areaOffPoles(offProperty(g, raw)) };
    areaCache.set(g.id, c);
    return c.trees;
  };

  // Every forest, park and lawn carries a treeArea record (density, clearings, seed, species), so
  // the engine can fill it with its own foliage tools from the same numbers.
  D.on('precommit', (live) => {
    if (!live.some((op) => op.path === 'greenery')) return;
    const have = new Map(D.list(AREAS).map((a) => [a.greenery, a]));
    // an area changed from one kind to another takes the new kind's usual tree cover, unless it was set by hand
    for (const op of live) {
      if (op.path !== 'greenery' || op.t !== 'upd' || !op.before || op.before.kind == null) continue;
      const g = D.get('greenery', op.id), ta = have.get(op.id), was = fillOf(op.before.kind, op.before.wood || (g && g.wood)), now = g && fillOf(g.kind, g.wood);
      if (ta && was && now && ta.density === was.density) D.update(AREAS, ta.id, { density: now.density, clearings: ta.clearings === was.clearings ? now.clearings : ta.clearings });
    }
    for (const g of D.list('greenery')) {
      const def = fillOf(g.kind, g.wood);
      if (def && !have.has(g.id)) D.add(AREAS, { id: 'ta-' + g.id, greenery: g.id, density: def.density, clearings: def.clearings, seed: B.hash(g.id) % 100000, species: null });
      if (!def && have.has(g.id)) D.remove(AREAS, have.get(g.id).id);
      have.delete(g.id);
    }
    for (const a of have.values()) D.remove(AREAS, a.id);
  });

  // ---- all generated trees near a place ----------------------------------------------------

  TG.inBox = function (b) {
    const out = [];
    const z = V.cam.zoom;
    if (z >= 0.3 || TG.forceAll) {
      for (const s of D.list(R.SEGS)) {
        if (!R.dims(s).treeSpacing && !R.type(s).medianTrees) continue;
        const gb = R.geo(s).bbox; // cached with the geometry; padded by 12 m here
        if (gb[0] - 12 <= b[2] && gb[2] + 12 >= b[0] && gb[1] - 12 <= b[3] && gb[3] + 12 >= b[1]) for (const t of TG.forSeg(s)) out.push(t);
      }
      for (const bd of B.visible(b)) for (const t of TG.forBuilding(bd)) out.push(t);
    }
    if (z >= 0.2 || TG.forceAll) {
      for (const g of D.list('greenery')) {
        if (!G.boxOverlap(MB.areas.box(g), b)) continue;
        for (const t of TG.forArea(g)) if (t.x >= b[0] - 6 && t.x <= b[2] + 6 && t.y >= b[1] - 6 && t.y <= b[3] + 6) out.push(t);
      }
    }
    return out;
  };
  TG.within = (x, y, r) => TG.inBox([x - r, y - r, x + r, y + r]).filter((t) => Math.hypot(t.x - x, t.y - y) <= r);
  // Record that a generated tree was taken out (call inside a transaction).
  TG.remove = function (trees) {
    D.addItems(REMOVALS, trees.map((t) => ({ source: t.src.source, id: t.src.id, index: t.src.index })));
  };

  Tr.extraDraw.push((ctx, b) => Tr.paint(ctx, TG.inBox(b)));

  // ---- greenery inspector: tree fill -------------------------------------------------------

  MB.areas.defs.greenery.inspectExtra = function (objs) {
    const ui = MB.ui, h = U.h;
    if (objs.length !== 1) return [];
    const g = objs[0], ta = TG.areaOf(g.id);
    if (!ta) return [ui.note('Farmland has no tree fill.')];
    const upd = (patch) => D.transact('Edit tree fill', () => D.update(AREAS, ta.id, patch));
    const slider = (key, label) => {
      const inp = h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: key === 'undergrowth' ? TG.undergrowth(g, ta) : ta[key], id: 'fill-' + key });
      inp.addEventListener('input', () => {
        if (!D.inTx()) D.begin('Edit tree fill');
        D.update(AREAS, ta.id, { [key]: +inp.value });
        V.request();
      });
      inp.addEventListener('change', () => D.inTx() && D.commit());
      return ui.field(label, inp);
    };
    return [
      ...((g.kind === 'forest' || g.kind === 'meadow') && MB.woods ? MB.woods.inspect(g) : []),
      ui.title('Tree fill'),
      slider('density', 'Density'),
      slider('clearings', 'Clearings'),
      slider('undergrowth', 'Undergrowth'),
      ui.field('Species', ui.select(ta.species || '', [['', g.wood ? 'What grows there' : 'From the regional pack'], ...Tr.SPECIES.map((s) => [s.id, s.name])], (v) => upd({ species: v || null }))),
      ui.readout('Trees', String(TG.forArea(g).filter((t) => t.src.source !== 'under').length)),
      ui.readout('Bushes', String(TG.forArea(g).filter((t) => t.src.source === 'under').length)),
      ui.actions([h('button', { class: 'btn', onclick: () => D.transact('Reroll trees', () => { D.update(AREAS, ta.id, { seed: Math.floor(Math.random() * 100000) }); TG.clearRemovals('area', g.id); TG.clearRemovals('under', g.id); }) }, 'Reroll trees')]),
      ui.note('Undergrowth is the bushes and ferns under the trees. Which ones grow comes from the region.'),
    ];
  };

  // ---- Tree tool: the erase brush and single-tree edits reach generated trees too ------------

  const tool = T.byId.trees;
  const baseStamp = tool.stamp;
  tool.stamp = function (x, y, erase) {
    if (erase) TG.remove(TG.within(x, y, T.opts.brushRadius));
    return baseStamp.call(this, x, y, erase);
  };
  // Pick mode: click a tree to grab it, drag to move it, or press Delete to remove it.
  T.defOpts({ treeMode: 'scatter' });
  const base = { onDown: tool.onDown, onMove: tool.onMove, onUp: tool.onUp, onKey: tool.onKey, draw: tool.draw, subbar: tool.subbar, onCancel: tool.onCancel };
  const nearest = (ev) => {
    const r = Math.max(3, 10 / V.cam.zoom);
    let best = null, bd = r;
    for (const t of [...Tr.within(ev.x, ev.y, r), ...TG.within(ev.x, ev.y, r)]) {
      const d = Math.hypot(t.x - ev.x, t.y - ev.y);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  };
  // Take a tree out of the map, whichever kind it is (inside a transaction).
  const takeOut = (t) => (t.src ? TG.remove([t]) : D.removeItems(Tr.TREES, [t]));
  Object.defineProperty(tool, 'hint', {
    configurable: true,
    get: () => (T.opts.treeMode === 'pick' ? 'Click a tree to pick it · drag to move it · Delete removes it · works on generated trees too, and the change sticks' : 'Drag to scatter trees · click for a single tree · [ ] brush size · Shift erases'),
  });
  Object.assign(tool, {
    picked: null, grab: null,
    onDown(ev) {
      if (T.opts.treeMode !== 'pick') return base.onDown.call(this, ev);
      if (!V.editable('trees')) return MB.ui.toast('The Trees layer is hidden or locked.');
      this.picked = nearest(ev);
      this.grab = this.picked ? { moved: false, sx: ev.sx, sy: ev.sy } : null;
    },
    onMove(ev) {
      if (T.opts.treeMode !== 'pick') return base.onMove.call(this, ev);
      this.cur = [ev.x, ev.y];
      const g = this.grab;
      if (!g) {
        this.hover = nearest(ev);
        return;
      }
      if (!g.moved) {
        if (Math.hypot(ev.sx - g.sx, ev.sy - g.sy) < 4) return;
        g.moved = true;
        // Moving turns it into a hand-placed tree (a generated one is recorded as removed).
        D.begin('Move tree');
        const t = this.picked;
        takeOut(t);
        this.picked = Object.assign({ x: t.x, y: t.y, species: t.species, scale: t.scale }, t.tall ? { tall: t.tall } : {}); // (a forest's tree keeps its height: TG.stand)
        D.addItems(Tr.TREES, [this.picked]);
      }
      D.removeItems(Tr.TREES, [this.picked]);
      this.picked = Object.assign({}, this.picked, { x: U.r2(ev.x), y: U.r2(ev.y) });
      D.addItems(Tr.TREES, [this.picked]);
    },
    onUp(ev) {
      if (T.opts.treeMode !== 'pick') return base.onUp.call(this, ev);
      if (this.grab && this.grab.moved) D.commit();
      this.grab = null;
    },
    onCancel() {
      if (T.opts.treeMode !== 'pick') return base.onCancel.call(this);
      if (this.grab && this.grab.moved && D.inTx()) D.cancel();
      this.grab = this.picked = null;
    },
    onKey(e) {
      if (T.opts.treeMode === 'pick' && (e.key === 'Delete' || e.key === 'Backspace') && this.picked) {
        const t = this.picked;
        this.picked = null;
        D.transact('Remove tree', () => takeOut(t));
        return true;
      }
      return base.onKey.call(this, e);
    },
    subbar() {
      const ui = MB.ui;
      const modes = ui.group(ui.optChip('Scatter', 'treeMode', 'scatter', 'Paint trees with a brush'), ui.optChip('Pick', 'treeMode', 'pick', 'Move or delete single trees, including generated ones'));
      return T.opts.treeMode === 'pick' ? [modes] : [modes, ...base.subbar.call(this)];
    },
    draw(ctx) {
      if (T.opts.treeMode !== 'pick') return base.draw.call(this, ctx);
      for (const [t, color] of [[this.hover, 'rgba(255,255,255,0.6)'], [this.picked, V.COLORS.accent]]) {
        if (!t) continue;
        const [sx, sy] = V.w2s(t.x, t.y);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(7, (Tr.species(t.species).crown / 2) * V.cam.zoom + 3), 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    },
  });
})();
