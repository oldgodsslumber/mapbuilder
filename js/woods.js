/* What grows wild in each part of the world, and the menu of the Parks & woods tool. A region's street and yard trees are its
 * pack's own (treeSpecies); its woods are here: a few kinds each, with their trees, the bushes under them and how close they
 * stand. A painted forest remembers the kind of wood it is (greenery.wood: mixed, pine, grove, young...), and every tree in it
 * is of that wood where the tree stands, so a forest across two regions changes at the border and follows a change of region.
 * One picked from another part of the world (greenery.woodFrom) is that wood wherever it is. A forest without either, from a map
 * made before, grows its pack's street trees as it always has (treegen.js).
 *
 *   MB.woods.floraOf(packId)       the part of the world the pack is in, a key of FLORA
 *   MB.woods.at(forest, packId)    the wood it is there: { name, trees, under, density, shrubs, grow }
 *   MB.woods.scatter(x, y, rng)    a tree for the Trees brush there
 */
(function () {
  const MB = window.MB, D = MB.doc, T = MB.tools, V = MB.view, U = MB.util, h = U.h, B = () => MB.buildings, W = (MB.woods = {});
  const BIOMES = 'styleLibrary.biomes', VER = ((document.currentScript && document.currentScript.src.match(/v=(\d+)/)) || [])[1] || '0';
  const mix = (s) => s.split(',').map((e) => { const [v, w] = e.split(':'); return { v, w: +w || 1 }; });
  // role, name, a line about it, trees, bushes, density (1: 250 trees a hectare), how much grows under them, how tall
  const w = (role, name, note, trees, under, density = 0.85, shrubs = 0.5, grow = 1) => ({ role, name, note, trees: mix(trees), under: mix(under), density, shrubs, grow });
  const F = (name, label, ...woods) => ({ name, label, woods });
  const FLORA = (W.FLORA = {
    newengland: F('New England', 'New England',
      w('mixed', 'Mixed woods', 'Maple, oak, birch and a few pines', 'maple:4,oak:4,birch:2,pitch-pine:2,elm:1', 'fern:4,mountain-laurel:3,huckleberry:2,bramble:1'),
      w('pine', 'Pine woods', 'Pitch pines over huckleberry', 'pitch-pine:9,oak:1,birch:1', 'huckleberry:5,fern:2,mountain-laurel:1', 0.8, 0.45),
      w('grove', 'Birch grove', 'White trunks, ferns below', 'birch:9,maple:1', 'fern:5,huckleberry:1', 0.9, 0.35),
      w('young', 'Young growth', 'An old field going back to woods', 'birch:4,maple:3,oak:2,pitch-pine:1', 'bramble:5,huckleberry:2,fern:2', 1, 0.8, 0.55)),
    midatlantic: F('Mid-Atlantic', 'the Mid-Atlantic',
      w('mixed', 'Oak and maple woods', 'Tall hardwoods, the usual woods here', 'oak:4,maple:4,pin-oak:2,hackberry:1,elm:1', 'fern:3,mountain-laurel:3,bramble:2'),
      w('river', 'Riverside woods', 'Plane trees, ash and silver maple', 'london-plane:4,silver-maple:4,green-ash:3,elm:1', 'fern:3,bramble:3', 0.75, 0.6),
      w('pine', 'Pine barrens', 'Pitch pines on sandy ground', 'pitch-pine:9,oak:2', 'huckleberry:5,mountain-laurel:1', 0.65, 0.6, 0.85),
      w('young', 'Young growth', 'Saplings and brambles', 'maple:4,oak:3,green-ash:2,ailanthus:1', 'bramble:5,fern:2', 1, 0.8, 0.55)),
    midwest: F('Midwest', 'the Midwest',
      w('mixed', 'Oak woods', 'Bur oak, oak, maple and hackberry', 'oak:4,bur-oak:3,maple:2,hackberry:2,elm:1', 'fern:2,bramble:3,huckleberry:1'),
      w('river', 'River-bottom woods', 'Cottonwoods and silver maples by water', 'cottonwood:4,silver-maple:4,green-ash:3,elm:1', 'bramble:3,fern:2,willow:2', 0.75, 0.6),
      w('open', 'Oak savanna', 'Wide old oaks far apart in grass', 'bur-oak:9,oak:1', 'bramble:1', 0.2, 0.06, 1.15),
      w('young', 'Young growth', 'Saplings in an old field', 'maple:3,green-ash:3,oak:2,cottonwood:2', 'bramble:5,fern:1', 1, 0.75, 0.55)),
    south: F('South', 'the South',
      w('mixed', 'Live oak woods', 'Spreading oaks and magnolias over palmetto', 'live-oak:5,magnolia:2,oak:2,hackberry:2,loblolly-pine:2', 'palmetto:5,fern:3,bramble:1', 0.65, 0.55),
      w('pine', 'Piney woods', 'Tall loblolly pines over palmetto', 'loblolly-pine:9,oak:1', 'palmetto:5,bramble:1,fern:1', 0.8, 0.4, 1.2),
      w('river', 'Cypress swamp', 'Bald cypress standing close', 'bald-cypress:10', 'palmetto:3,fern:3', 1, 0.3, 1.5),
      w('young', 'Young growth', 'Saplings and brambles', 'loblolly-pine:3,oak:3,magnolia:1,hackberry:2', 'bramble:4,palmetto:3', 1, 0.8, 0.55)),
    rockies: F('Rocky Mountains', 'the Rockies',
      w('mixed', 'Spruce and fir forest', 'Dark mountain evergreens', 'engelmann-spruce:4,subalpine-fir:3,lodgepole-pine:2,douglas-fir:1', 'huckleberry:4,fern:1', 1, 0.35),
      w('pine', 'Lodgepole pines', 'Thin straight pines, close together', 'lodgepole-pine:9,subalpine-fir:1', 'huckleberry:4,sagebrush:1', 1, 0.2),
      w('grove', 'Aspen grove', 'Pale trunks, light leaves', 'quaking-aspen:9,narrowleaf-cottonwood:1', 'huckleberry:2,sagebrush:2,fern:1', 0.95, 0.35),
      w('river', 'River cottonwoods', 'Cottonwood, spruce and willow by water', 'narrowleaf-cottonwood:6,blue-spruce:2,quaking-aspen:1', 'willow:6,sagebrush:1', 0.55, 0.7),
      w('young', 'Young pines', 'Growing back after a fire', 'lodgepole-pine:7,quaking-aspen:3', 'huckleberry:3,sagebrush:2', 1, 0.5, 0.5)),
    desert: F('Desert Southwest', 'the desert',
      w('mixed', 'Saguaro desert', 'Tall cactus among mesquite and palo verde', 'saguaro:8,palo-verde:3,mesquite:1', 'creosote:5,sagebrush:3', 0.16, 0.5),
      w('pine', 'Mesquite scrub', 'Low trees far apart, creosote between', 'mesquite:5,palo-verde:4', 'creosote:5,sagebrush:3', 0.14, 0.5, 0.85),
      w('river', 'Desert wash', 'Thicker trees along a dry creek', 'mesquite:5,palo-verde:5', 'creosote:3,sagebrush:3', 0.4, 0.6),
      w('grove', 'Palm oasis', 'Fan palms round a spring', 'fan-palm:8,mesquite:2', 'creosote:2,sagebrush:1', 0.5, 0.3),
      w('open', 'Open desert', 'Almost all brush', 'saguaro:4,mesquite:2,palo-verde:2', 'creosote:5,sagebrush:4', 0.03, 0.45, 0.75)),
    mojave: F('Mojave Desert', 'the Mojave',
      w('mixed', 'Joshua tree desert', 'Spiky, forking trees far apart', 'joshua-tree:9,mesquite:1', 'creosote:5,sagebrush:4', 0.14, 0.45),
      w('river', 'Desert wash', 'Mesquite along a dry creek', 'mesquite:8,palo-verde:1', 'creosote:3,sagebrush:3', 0.35, 0.6),
      w('grove', 'Palm oasis', 'Fan palms round a spring', 'fan-palm:8,mesquite:2', 'creosote:2,sagebrush:1', 0.5, 0.3),
      w('open', 'Open desert', 'Almost all brush', 'joshua-tree:3,mesquite:1', 'creosote:6,sagebrush:3', 0.03, 0.45, 0.8)),
    northwest: F('Pacific Northwest', 'the Northwest',
      w('mixed', 'Fir and cedar forest', 'Tall evergreens over ferns', 'douglas-fir:5,cedar:4,maple:1', 'fern:6,huckleberry:3', 1, 0.7, 1.15),
      w('pine', 'Fir forest', 'Nothing but Douglas fir', 'douglas-fir:10', 'fern:4,huckleberry:2', 1, 0.4, 1.15),
      w('river', 'Maple bottoms', 'Maples and cottonwoods by water', 'maple:6,cottonwood:3,cedar:1', 'fern:5,bramble:3,willow:1', 0.75, 0.75),
      w('young', 'Young firs', 'Replanted after cutting', 'douglas-fir:8,cedar:1,birch:1', 'bramble:4,fern:3,huckleberry:2', 1, 0.7, 0.5)),
    california: F('Southern California', 'Southern California',
      w('mixed', 'Oak woodland', 'Live oaks spaced out on dry grass', 'live-oak:9,eucalyptus:1', 'sagebrush:4,creosote:1', 0.32, 0.3),
      w('open', 'Chaparral', 'Thick brush, hardly a tree', 'live-oak:1', 'sagebrush:5,creosote:3', 0.05, 1, 0.6),
      w('river', 'Canyon sycamores', 'Sycamores and oaks down a creek', 'london-plane:5,live-oak:4,cottonwood:1', 'sagebrush:2,bramble:2,fern:1', 0.55, 0.5),
      w('grove', 'Eucalyptus grove', 'Tall gums planted long ago', 'eucalyptus:10', 'sagebrush:1', 0.8, 0.1, 1.2)),
    bay: F('San Francisco Bay', 'the Bay Area',
      w('mixed', 'Oak woodland', 'Live oaks on the hills', 'live-oak:8,brisbane-box:1,london-plane:1', 'bramble:2,sagebrush:3,fern:1', 0.4, 0.35),
      w('pine', 'Redwood canyon', 'Giant redwoods in the fog, ferns below', 'redwood:8,douglas-fir:2', 'fern:7,huckleberry:2', 0.75, 0.65, 1.25),
      w('grove', 'Cypress grove', 'Wind-shaped cypress by the sea', 'monterey-cypress:10', 'bramble:1', 0.65, 0.12),
      w('river', 'Eucalyptus grove', 'Tall gums planted long ago', 'eucalyptus:10', 'bramble:2', 0.8, 0.15, 1.2)),
    hawaii: F('Hawaii', 'Hawaii',
      w('mixed', 'Rain forest', 'Broad green trees, thick below', 'monkeypod:4,gajumaru:3,tropical-almond:3,banana:3,pandanus:2', 'fern:7,hibiscus:2', 0.85, 0.9),
      w('grove', 'Coconut grove', 'Leaning palms', 'coconut-palm:10', 'fern:1', 0.6, 0.06),
      w('open', 'Dry woods', 'Thorny trees on the dry side', 'mesquite:7,monkeypod:1', 'creosote:1,bramble:2', 0.35, 0.3),
      w('river', 'Shore trees', 'Almond, screw pine and palms', 'tropical-almond:4,pandanus:4,coconut-palm:2', 'hibiscus:3,fern:1', 0.6, 0.3)),
    japan: F('Japan', 'Japan',
      w('mixed', 'Village woods', 'Oak, zelkova, red pine and wild cherry', 'konara-oak:6,zelkova:2,japanese-red-pine:2,camphor:1,yoshino-cherry:1,japanese-maple:1', 'fern:3,rhododendron:3,hydrangea:1', 0.9, 0.5),
      w('pine', 'Cedar forest', 'Sugi and hinoki planted in dark ranks', 'sugi:7,hinoki:3', 'fern:4', 1, 0.25, 1.15),
      w('grove', 'Bamboo grove', 'Green stems and shade', 'bamboo:10', 'fern:1', 1, 0.05),
      w('open', 'Red pine woods', 'Orange trunks on a dry hill', 'japanese-red-pine:8,konara-oak:2', 'rhododendron:5,fern:1', 0.65, 0.4),
      w('river', 'Shrine grove', 'Great old camphors, zelkova and cedar', 'camphor:4,zelkova:3,sugi:3,ginkgo:1', 'fern:2,hydrangea:2', 0.65, 0.2, 1.2)),
    snow: F('Northern Japan', 'the snow country',
      w('mixed', 'Beech woods', 'Gray trunks of the snow mountains', 'beech:7,konara-oak:2,birch:1', 'fern:5,hydrangea:2,rhododendron:1', 0.85, 0.5),
      w('pine', 'Cedar forest', 'Sugi planted in dark ranks', 'sugi:9,hinoki:1', 'fern:4', 1, 0.25, 1.15),
      w('grove', 'Birch and fir', 'The woods of Hokkaido', 'birch:5,sakhalin-fir:5', 'fern:4,hydrangea:1', 0.9, 0.45),
      w('river', 'Larch woods', 'Pale spires in rows', 'japanese-larch:10', 'fern:3', 1, 0.25),
      w('young', 'Young growth', 'Saplings on cleared ground', 'birch:5,beech:2,japanese-larch:2', 'fern:4,bramble:3', 1, 0.7, 0.55)),
    okinawa: F('Okinawa', 'Okinawa',
      w('mixed', 'Island forest', 'Banyan, almond, pine and camphor', 'gajumaru:4,ryukyu-pine:3,tropical-almond:3,camphor:2,cycad:1', 'fern:5,palmetto:3,hibiscus:1', 0.9, 0.75),
      w('pine', 'Ryukyu pines', 'Leaning, flat-topped pines', 'ryukyu-pine:10', 'palmetto:2,fern:2', 0.6, 0.35),
      w('grove', 'Fukugi grove', 'Tall dark windbreak trees', 'fukugi:9,gajumaru:1', 'fern:2', 1, 0.15),
      w('river', 'Shore trees', 'Screw pine, almond and palms', 'pandanus:5,tropical-almond:4,coconut-palm:1,cycad:1', 'hibiscus:3,palmetto:1', 0.65, 0.35)),
  });
  const PACKS = [[/^(coastal-new|northeast-col|classic-north|bos-)/, 'newengland'], [/^(nyc|dc)-/, 'midatlantic'], [/^(suburban-mid|rural-farm|dense-down|chi-)/, 'midwest'], [/^(southern|nola-)/, 'south'], [/^jh-/, 'rockies'], [/^desert/, 'desert'], [/^lv-/, 'mojave'], [/^pacific/, 'northwest'], [/^(la|sd)-/, 'california'], [/^sf-/, 'bay'], [/^hnl-/, 'hawaii'], [/^rj-snow/, 'snow'], [/^(tky|rj)-/, 'japan'], [/^oki-/, 'okinawa']];
  const PLACES = { 'New England': 'newengland', 'Mid-Atlantic': 'midatlantic', Midwest: 'midwest', South: 'south', 'Mountain West': 'rockies', Southwest: 'desert', 'West Coast': 'california', Hawaii: 'hawaii', Okinawa: 'okinawa', Hokkaido: 'snow', Tohoku: 'snow' };
  const known = new Map();
  D.on('load', () => known.clear()); D.on('op', (op) => { if (op.path === BIOMES) known.clear(); });
  W.floraOf = function (pack) {
    if (known.has(pack)) return known.get(pack);
    const hit = PACKS.find(([re]) => re.test(pack)), b = D.get(BIOMES, pack);
    // (a pack of one's own: where it says it is, else the woods that share the most trees with it)
    const mine = () => {
      const p = (b && MB.defaults.packPlace(b)) || {}; if (PLACES[p.region]) return PLACES[p.region]; if (p.country === 'Japan') return 'japan';
      const own = new Set(((b && b.treeSpecies) || []).map((s) => s.v)); let best = 'newengland', n = 0;
      for (const k in FLORA) { const c = new Set(FLORA[k].woods.flatMap((q) => q.trees.map((s) => s.v)).filter((v) => own.has(v))).size; if (c > n) { n = c; best = k; } } return best;
    };
    const f = hit ? hit[1] : mine(); known.set(pack, f); return f;
  };
  const find = (flora, role) => { const l = FLORA[flora].woods; return l.find((q) => q.role === role) || l[0]; };
  W.at = (g, pack) => find(FLORA[g.woodFrom] ? g.woodFrom : W.floraOf(pack), g.wood);
  // the packs a painted shape lies in: one for all of it, or asked for at each tree
  W.packsIn = function (box) {
    const near = D.list('biomeRegions').some((r) => MB.geom.boxOverlap(MB.areas.box(r), box)), one = D.world.meta.baseBiome;
    return near ? (x, y) => B().biomeAt(x, y) : () => one;
  };
  W.scatter = (x, y, rng) => B().pick(rng, find(W.floraOf(B().biomeAt(x, y)), 'mixed').trees);
  // the species of a part of the world, wild and planted, for the Trees brush's list
  W.speciesHere = (pack) => new Set([...FLORA[W.floraOf(pack)].woods.flatMap((q) => [...q.trees, ...q.under]), ...((D.get(BIOMES, pack) || {}).treeSpecies || [])].map((s) => s.v));

  // ---- the tool: what is in hand ------------------------------------------------------------------
  T.defOpts({ wood: 'mixed', woodFrom: null, meadow: 'meadow', meadowFrom: null });
  const here = () => B().biomeAt(V.cam.x, V.cam.y), packName = (id) => (MB.where ? MB.where.nameOf(id) : id);
  const def = MB.areas.defs.greenery, isWood = () => T.opts.greenKind === 'forest';
  def.make = (kind) => (kind === 'meadow' ? { kind, wood: T.opts.meadow || 'meadow', ...(FLORA[T.opts.meadowFrom] ? { woodFrom: T.opts.meadowFrom } : {}) } : kind === 'forest' ? { kind, wood: T.opts.wood || 'mixed', ...(FLORA[T.opts.woodFrom] ? { woodFrom: T.opts.woodFrom } : {}) } : { kind });
  def.same = (a, b) => (a.kind !== 'forest' && a.kind !== 'meadow') || (a.wood === b.wood && (a.woodFrom || null) === (b.woodFrom || null));
  def.patch = (kind) => (kind === 'forest' ? { wood: 'mixed' } : kind === 'meadow' ? { wood: 'meadow' } : {});
  const isMeadow = () => T.opts.greenKind === 'meadow', kindAt = (g, pack) => (g.kind === 'meadow' ? MB.meadow : W).at(g, pack);
  const label = (g, pack) => kindAt(g, pack).name + ' · ' + (FLORA[g.woodFrom] ? FLORA[g.woodFrom].name : packName(pack));
  const GROUND = [['park', 'Park', 'Grass, paths and shade trees'], ['lawn', 'Lawn', 'Open grass, a tree here and there'], ['farmland', 'Farmland', 'Plowed earth, crops, hay'], ['pine-belt', 'Pine belt', 'Black pines along the shore']];
  // (what the brush is about to put down, written beside it)
  def.tag = (x, y) => (isWood() || isMeadow() ? label(def.make(T.opts.greenKind), B().biomeAt(x, y)) : (GROUND.find((q) => q[0] === T.opts.greenKind) || ['', ''])[1]);

  // ---- the menu ---------------------------------------------------------------------------------
  const pic = (id, cls) => h('img', { class: cls, src: `assets/woods/${id}.jpg?v=${VER}`, alt: '', draggable: false });
  let far = false;
  const close = () => menu.close();
  W.pick = function (kind, role, from) {
    Object.assign(T.opts, { greenKind: kind, greenErase: false }, kind === 'forest' ? { wood: role, woodFrom: from || null } : kind === 'meadow' ? { meadow: role, meadowFrom: from || null } : {}); T.saveOpts(); close();
    if (!T.current || T.current.id !== 'greenery') T.set('greenery'); V.request();
  };
  const on = (role, from) => T.current && T.current.id === 'greenery' && isWood() && T.opts.wood === role && (T.opts.woodFrom || null) === from;
  const card = (q, flora, from) => h('button', { class: 'wood-card' + (on(q.role, from) ? ' on' : ''), dataset: { wood: (from || '') + ':' + q.role }, onclick: () => W.pick('forest', q.role, from) }, pic(flora + '-' + q.role, 'region-pic'), h('b', null, q.name), h('span', null, q.note));
  const mcard = (q, flora, from) => h('button', { class: 'wood-card' + (T.current && T.current.id === 'greenery' && isMeadow() && T.opts.meadow === q.role && (T.opts.meadowFrom || null) === from ? ' on' : ''), dataset: { meadow: (from || '') + ':' + q.role }, onclick: () => W.pick('meadow', q.role, from) }, pic(flora + '-m-' + q.role, 'region-pic'), h('b', null, q.name), h('span', null, q.note));
  const menu = MB.pickMenu('woods-menu', () => {
    const pack = here(), mine = W.floraOf(pack), jp = ['japan', 'snow', 'okinawa'].includes(mine);
    if (far) return [h('div', { class: 'wood-far-top' }, h('button', { class: 'btn wood-back', onclick: () => { far = false; menu.refill(); } }, '‹ Woods and meadows from here'), h('span', { class: 'dim' }, 'Only what you paint is from there. The map stays in ' + packName(pack) + '.')),
      h('div', { class: 'wood-far' }, Object.keys(FLORA).filter((k) => k !== mine).flatMap((k) => [h('div', { class: 'build-head' }, h('span', null, FLORA[k].name)), h('div', { class: 'wood-cards' }, FLORA[k].woods.map((q) => card(q, k, k)), MB.meadow.MEADOWS[k].map((q) => mcard(q, k, k)))]))];
    return [h('div', { class: 'wood-title' }, 'Woods in ' + packName(pack)), h('div', { class: 'wood-cards' }, FLORA[mine].woods.map((q) => card(q, mine, null))),
      h('div', { class: 'wood-title' }, 'Meadows and wild grass'), h('div', { class: 'wood-cards' }, MB.meadow.MEADOWS[mine].map((q) => mcard(q, mine, null))),
      h('div', { class: 'wood-title' }, 'Open ground'), h('div', { class: 'wood-cards' }, GROUND.filter((q) => q[0] !== 'pine-belt' || jp).map(([id, name, note]) => h('button', { class: 'wood-card' + (T.current && T.current.id === 'greenery' && T.opts.greenKind === id ? ' on' : ''), dataset: { green: id }, onclick: () => W.pick(id) }, pic(id, 'region-pic'), h('b', null, name), h('span', null, note)))),
      h('button', { class: 'link pick-all wood-more', onclick: () => { far = true; menu.refill(); } }, 'Woods and meadows from other places…')];
  });
  W.menu = menu; W.open = () => { far = false; menu.open(); };
  const tool = T.byId.greenery;
  tool.menu = { isOpen: menu.isOpen, close, open: W.open };
  const off = tool.deactivate; tool.deactivate = function () { close(); return off && off.apply(this, arguments); };
  def.chips = function () {
    const ui = MB.ui, wildK = isWood() || isMeadow(), g = def.make(isMeadow() ? 'meadow' : 'forest'), pack = here(), name = wildK ? kindAt(g, pack).name + (FLORA[g.woodFrom] ? ' · ' + FLORA[g.woodFrom].name : '') : def.tag();
    return [ui.group(ui.chip([pic(wildK ? (FLORA[g.woodFrom] ? g.woodFrom : W.floraOf(pack)) + (isMeadow() ? '-m-' : '-') + kindAt(g, pack).role : T.opts.greenKind, 'region-chip'), name + ' ▴'], !T.opts.greenErase, 'Choose other woods, or a park, lawn or field', () => (menu.isOpen() ? close() : W.open()), 'menu-chip'))];
  };

  // ---- a forest's own panel -----------------------------------------------------------------------
  W.inspect = function (g) {
    const ui = MB.ui, c = MB.poly.centroid(g.polygon), pack = B().biomeAt(c[0], c[1]), mine = W.floraOf(pack);
    const set = (wood, from) => D.transact('Change the woods', () => { const ta = MB.treegen.areaOf(g.id); D.update('greenery', g.id, { wood, woodFrom: from || undefined }); if (ta && !g.wood) D.update('treeAreas', ta.id, { density: W.USUAL, clearings: 0, species: null }); });
    if (g.kind === 'meadow') {
      const list = (k, from) => MB.meadow.MEADOWS[k].map((q) => [(from || '') + ':' + q.role, q.name]);
      return [ui.field('Meadow', ui.select((FLORA[g.woodFrom] ? g.woodFrom : '') + ':' + MB.meadow.at(g, pack).role, [{ group: 'From ' + packName(pack), options: list(mine) }, ...Object.keys(FLORA).filter((k) => k !== mine || g.woodFrom === k).map((k) => ({ group: FLORA[k].name, options: list(k, k) }))], (v) => { const [from, role] = v.split(':'); D.transact('Change the meadow', () => D.update('greenery', g.id, { wood: role, woodFrom: from || undefined })); }, { id: 'meadow-kind' })), ui.note('Thicker or thinner: the Undergrowth slider. A few trees in it: Density.')];
    }
    if (!g.wood) return [ui.note('This forest is from an older map and grows its region\'s street trees.'), ui.actions([h('button', { class: 'btn', id: 'wood-update', onclick: () => set('mixed') }, 'Plant ' + FLORA[mine].woods[0].name.toLowerCase() + ' instead')])];
    const opts = (k, from) => FLORA[k].woods.map((q) => [(from || '') + ':' + q.role, q.name]), now = FLORA[g.woodFrom] ? g.woodFrom + ':' + W.at(g, pack).role : ':' + W.at(g, pack).role;
    return [ui.field('Woods', ui.select(now, [{ group: 'From ' + packName(pack), options: opts(mine) }, ...Object.keys(FLORA).filter((k) => k !== mine || g.woodFrom === k).map((k) => ({ group: FLORA[k].name, options: opts(k, k) }))], (v) => { const [from, role] = v.split(':'); set(role, from); }, { id: 'wood-kind' })),
      ui.note(FLORA[g.woodFrom] ? 'Picked from ' + FLORA[g.woodFrom].label + ': it stays like this whatever region it is in.' : 'It follows the region it stands in.')];
  };
  W.USUAL = 0.5; // (where the Density slider starts: the wood's own density; to the left thinner, to the right thicker)
})();
