// Seed data for a new world's styleLibrary. Once a world exists, its own copy is what gets edited
// (in the Style Library view). Style kits store intent ("clapboard", "double-hung-6over6"), never
// textures: the 2D map and 3D preview draw a simple stand-in, the engine maps names to real assets.
(function () {
  const MB = window.MB;

  // Vocabulary the Style Library offers. Names are what gets exported.
  const vocab = {
    wallMaterials: ['clapboard', 'shingle', 'brick', 'stucco', 'vinyl-siding', 'wood-siding', 'stone', 'concrete', 'glass', 'metal-panel', 'adobe',
      'board-and-batten', 'fiber-cement', 'painted-brick', 'brick-veneer', 'fieldstone', 'log', 'corrugated-metal', 'half-timber', 'brownstone', 'granite', 'limestone', 'greystone', 'terra-cotta'],
    roofTypes: ['gable', 'hip', 'flat', 'mansard', 'gambrel', 'shed', 'cross-gable', 'saltbox', 'jerkinhead', 'pyramid', 'butterfly', 'parapet'],
    roofMaterials: ['asphalt-shingle', 'standing-seam-metal', 'slate', 'clay-tile', 'wood-shake', 'membrane'],
    windowStyles: ['double-hung-6over6', 'double-hung-2over2', 'double-hung-1over1', 'casement', 'picture', 'bay', 'storefront', 'curtain-wall', 'ribbon', 'arched', 'industrial-grid', 'small-punched'],
    surfaces: ['asphalt', 'dirt', 'concrete', 'cobblestone'],
  };

  // 'a:3,b' -> [{v:'a', w:3}, {v:'b', w:1}]
  const W = (s) => s.split(',').map((p) => {
    const [v, w] = p.trim().split(':');
    return { v, w: w ? +w : 1 };
  });

  // Named colours offered next to every colour box in the building inspector.
  vocab.swatches = {
    wallColor: [['White', '#f2efe6'], ['Cream', '#e8dcc0'], ['Sand', '#d8cdb8'], ['Tan', '#c2b59b'], ['Taupe', '#a79b84'], ['Butter yellow', '#e3cf8a'], ['Sage', '#9aa58f'], ['Forest green', '#4f5d48'],
      ['Sky blue', '#b9cfe0'], ['Slate blue', '#5f7a92'], ['Navy', '#2b3a55'], ['Dove grey', '#b8bdc0'], ['Charcoal', '#3d4347'], ['Barn red', '#7c2f2a'], ['Blush', '#e8c9c0'], ['Adobe', '#c9a27e'], ['Terracotta', '#b56b4b'],
      ['Red brick', '#8a4a3a'], ['Dark red brick', '#6b3a2e'], ['Orange brick', '#a35f4a'], ['Buff brick', '#b08a6a'], ['Brown brick', '#5f4a42'], ['Grey brick', '#9a9390'], ['Grey stone', '#a8a39a'], ['Log brown', '#7a5a3c']],
    roofColor: [['Charcoal', '#3a3d42'], ['Black', '#26282b'], ['Weathered grey', '#6a6f73'], ['Brown', '#5a5148'], ['Cedar', '#7a5f48'], ['Terracotta', '#b5553c'], ['Green', '#3f5a48'], ['Blue-grey', '#4f5d6b'], ['Galvanised', '#8a8f93'], ['Red', '#7a3028']],
    trimColor: [['White', '#ffffff'], ['Cream', '#f1ece0'], ['Black', '#2a2d33'], ['Dark green', '#2f4a3a'], ['Dark red', '#5a2f28'], ['Navy', '#1f3040'], ['Grey', '#8a8f93'], ['Brown', '#4a4038']],
  };
  // Some materials bring their own colours: a brick wall is brick-coloured unless it is painted.
  // (A biome's "Brick colours" list replaces the brick entry.)
  vocab.materialColors = {
    brick: W('#8a4a3a:4,#7a3f33:3,#a35f4a:3,#6b3a2e:2,#b08a6a:2,#5f4a42,#9a9390'),
    stone: W('#a8a39a:3,#8f8a80:2,#c2bcae:2,#77736c'),
    fieldstone: W('#9a9282:3,#857c6c:2,#b3aa98'),
    log: W('#7a5a3c:3,#8f6a45:2,#5f4630'),
    'clay-tile': W('#b5553c:4,#a8603f:2,#8a4a3a,#c47a4f'),
    'wood-shake': W('#7a6a58:3,#6a6258:2,#8a7a65'),
    // a dark chocolate-red sandstone, dressed smooth
    brownstone: W('#5e4034:4,#6a4838:3,#553a30:2,#73503f'),
    // Quincy granite: grey, dressed in big smooth blocks
    granite: W('#9a9a96:3,#8a8b88:2,#a8a6a0:2,#7f817f'),
    // Indiana limestone: warm pale buff and cream
    limestone: W('#d8d0bc:3,#e2dac6:2,#cfc5ae:2,#d9d3c4'),
    // Bedford limestone laid rock-faced: a grey-buff, rough-split front
    greystone: W('#b9b2a2:3,#aaa596:2,#c4bdaa:2,#9f9a8c'),
    // glazed architectural terra-cotta: cream and ivory, now and then a pale grey or a buff
    'terra-cotta': W('#ece4d0:4,#e6dcc4:3,#f2ece0:2,#d9d3c6,#d8c4a0'),
  };
  vocab.brickLike = ['brick', 'brick-veneer'];

  // What this version added to the built-in biomes and building types. Kept apart from the
  // original lists so a map made earlier can be given exactly these additions when it is opened.
  const BRICKS = 'brickColors';
  const added = {
    biomes: {
      'classic-northeast-urban': { wallColors: '#6b3a2e,#d8d2c4,#4f5a52', wallMaterials: 'brick-veneer:2,painted-brick:2,fiber-cement', roofTypes: 'parapet:2,cross-gable', roofColors: '#2f3134,#6a6f73', roofMaterials: 'asphalt-shingle:5,membrane:3,slate:2,standing-seam-metal', [BRICKS]: '#8a4a3a:4,#7a3f33:4,#6b3a2e:3,#a35f4a:2,#5f4a42' },
      'coastal-new-england': { wallColors: '#e3d9c6,#8fa3ad,#5f7a6a,#c7b299,#3f4f4a,#e3cf8a', wallMaterials: 'board-and-batten:2,fiber-cement:2,painted-brick', roofTypes: 'saltbox:2,cross-gable:2,jerkinhead', roofColors: '#2f3336,#7a6a58,#6f7477', roofMaterials: 'asphalt-shingle:6,wood-shake:3,slate,standing-seam-metal', [BRICKS]: '#8a4a3a:4,#7a3f33:3,#a35f4a:2,#6b3a2e' },
      'suburban-midwest': { wallColors: '#9aa58f,#b9c4cc,#7d8a94,#e9dcc0,#6f5f52,#a4583f', wallMaterials: 'fiber-cement:3,brick-veneer:3,board-and-batten,stone', roofTypes: 'cross-gable:3,jerkinhead', roofColors: '#2f3134,#7a6f62,#4f4a52', roofMaterials: 'asphalt-shingle:9,standing-seam-metal', [BRICKS]: '#8a4a3a:3,#a35f4a:3,#b08a6a:3,#5f4a42:2,#9a9390' },
      'desert-southwest': { wallColors: '#e3c9a8,#cfa98a,#f3ead9,#9c7a5e', wallMaterials: 'painted-brick,fieldstone', roofTypes: 'parapet:4,pyramid', roofColors: '#a8603f,#d8c7a8', roofMaterials: 'clay-tile:6,membrane:4,standing-seam-metal', [BRICKS]: '#b08a6a:4,#a35f4a:2,#c9a27e:2' },
      'pacific-northwest': { wallColors: '#3f4f45,#93886f,#55626b,#2f3a3d,#b9b3a2', wallMaterials: 'board-and-batten:2,fiber-cement:2,log,fieldstone', roofTypes: 'cross-gable:2,saltbox,butterfly', roofColors: '#55585c,#3f4a3f', roofMaterials: 'asphalt-shingle:5,standing-seam-metal:4,wood-shake:2', [BRICKS]: '#7a3f33:3,#5f4a42:3,#8a4a3a:2,#9a9390' },
      'southern-gulf': { wallColors: '#f6e9d2,#d7e6ec,#f0d9d0,#cfe0c4,#e9e2f0,#e3cf8a', wallMaterials: 'painted-brick:2,fiber-cement:2,board-and-batten', roofTypes: 'cross-gable:2,pyramid,jerkinhead', roofColors: '#7d8386,#9a5a48,#3f4246', roofMaterials: 'asphalt-shingle:5,standing-seam-metal:4,clay-tile', [BRICKS]: '#8a4a3a:4,#a35f4a:3,#b08a6a:2,#7a3f33' },
      'dense-downtown': { wallMaterials: 'brick-veneer,corrugated-metal', roofTypes: 'parapet:5', roofMaterials: 'membrane:9,standing-seam-metal', [BRICKS]: '#8a4a3a:4,#6b3a2e:3,#b08a6a:2,#9a9390:2,#5f4a42' },
      'rural-farmland': { wallColors: '#8a3a30,#e9e4d6,#6f7f6a,#a9a08a', wallMaterials: 'board-and-batten:3,corrugated-metal:2,log,fieldstone', roofTypes: 'saltbox,cross-gable', roofColors: '#8a8f93,#4a4d52,#3f5a48', roofMaterials: 'standing-seam-metal:5,asphalt-shingle:4,wood-shake', [BRICKS]: '#8a4a3a:4,#7a3f33:3,#a35f4a:2' },
    },
    // roof types a building type may now also use (only where it restricts roofs at all)
    typeRoofs: {
      'single-family': ['cross-gable', 'saltbox', 'jerkinhead', 'pyramid', 'butterfly'], townhouse: ['parapet'], 'small-apartment': ['parapet', 'cross-gable'], 'mid-rise-apartment': ['parapet'],
      'corner-shop': ['parapet'], 'strip-retail': ['parapet'], 'gas-station': ['parapet'], 'office-low-rise': ['parapet'], 'office-tower': ['parapet'], warehouse: ['parapet'],
      'civic-school': ['parapet'], 'civic-town-hall': ['cross-gable', 'pyramid'], 'civic-church': ['cross-gable'], 'civic-fire-station': ['parapet'],
    },
    typeWalls: { warehouse: ['corrugated-metal'] },
  };
  // Append the additions to a list of biomes and building types (in place); entries a map
  // already has are left alone.
  const applyAdded = function (biomeList, typeList) {
    for (const b of biomeList || []) {
      const extra = added.biomes[b.id];
      if (!extra) continue;
      for (const key in extra) {
        const list = b[key] || (b[key] = []);
        for (const e of W(extra[key])) if (!list.some((x) => x.v === e.v)) list.push(e);
      }
    }
    for (const t of typeList || []) {
      for (const [key, map] of [['roofTypes', added.typeRoofs], ['wallMaterials', added.typeWalls]]) {
        if (!Array.isArray(t[key]) || !map[t.id]) continue;
        for (const v of map[t.id]) if (!t[key].includes(v)) t[key].push(v);
      }
    }
  };

  // Widths in meters. `lanes` is the default; a segment may override within lanesMin..lanesMax.
  // centerLine: none | dashed | solid | double. parking: none | one | both.
  const roadTypes = [
    {
      id: 'dirt-road', name: 'Dirt road', surface: 'dirt',
      lanes: 1, lanesMin: 1, lanesMax: 2, oneWay: false, laneWidth: 3.0,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 15,
    },
    {
      id: 'alley', name: 'Alley', surface: 'asphalt',
      lanes: 1, lanesMin: 1, lanesMax: 1, oneWay: false, laneWidth: 4.5,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 10,
      service: true, // lots back onto it; Auto-zone skips it, the Zoning tool can still zone it
    },
    {
      id: 'residential-street', name: 'Residential street', surface: 'asphalt',
      lanes: 2, lanesMin: 2, lanesMax: 2, oneWay: false, laneWidth: 3.0,
      sidewalk: 1.8, parking: 'both', median: 0, shoulder: 0,
      centerLine: 'dashed', turnLanes: false, streetTreeSpacing: 12, speedLimitMph: 25,
    },
    {
      id: 'one-way-street', name: 'One-way street', surface: 'asphalt',
      lanes: 1, lanesMin: 1, lanesMax: 2, oneWay: true, laneWidth: 3.3,
      sidewalk: 1.8, parking: 'one', median: 0, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 25,
    },
    {
      id: 'collector-road', name: 'Collector road', surface: 'asphalt',
      // a step up from a residential street: wider lanes and sidewalks, still parked on both sides
      lanes: 2, lanesMin: 2, lanesMax: 4, oneWay: false, laneWidth: 3.5,
      sidewalk: 2.4, parking: 'both', median: 0, shoulder: 0,
      centerLine: 'double', turnLanes: true, streetTreeSpacing: null, speedLimitMph: 30,
    },
    {
      id: 'avenue', name: 'Avenue', surface: 'asphalt',
      lanes: 4, lanesMin: 4, lanesMax: 6, oneWay: false, laneWidth: 3.3,
      sidewalk: 3.0, parking: 'none', median: 3.0, shoulder: 0,
      centerLine: 'none', turnLanes: true, streetTreeSpacing: 10, speedLimitMph: 35,
    },
    {
      id: 'highway', name: 'Highway', surface: 'asphalt',
      lanes: 4, lanesMin: 4, lanesMax: 8, oneWay: false, laneWidth: 3.7,
      sidewalk: 0, parking: 'none', median: 4.0, shoulder: 3.0, divided: true,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 55,
    },
    {
      id: 'highway-ramp', name: 'Highway ramp', surface: 'asphalt',
      // one way onto or off a highway: where it meets one it runs in alongside the lanes going its
      // way, on their outside edge, instead of cutting across to the centre line
      lanes: 1, lanesMin: 1, lanesMax: 2, oneWay: true, laneWidth: 3.7,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 1.2,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 45,
      service: true, ramp: true,
    },
    {
      id: 'roundabout-ring', name: 'Roundabout ring', surface: 'asphalt',
      lanes: 1, lanesMin: 1, lanesMax: 2, oneWay: true, laneWidth: 4.2,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 15,
      service: true, ring: true, // the circulating road of a roundabout; placed by the Roundabout mode, not drawn by hand
    },
  ];

  // color = tint used for the biome region on the map.
  const biomes = [
    {
      id: 'classic-northeast-urban', name: 'Classic Northeast urban', color: '#b0603e',
      wallColors: W('#8a4a3a:4,#7a3f33:3,#a35f4a:2,#c9c2b0:2,#8f9a9c,#b9a57c,#5d6b77'),
      wallMaterials: W('brick:5,clapboard:3,vinyl-siding:2,stone'),
      roofTypes: W('flat:5,gable:2,mansard:2,hip'), roofColors: W('#3a3d42:3,#4a4640:2,#5a5148'),
      windowStyles: W('double-hung-2over2:4,double-hung-1over1:3,bay:2,arched'),
      trimColors: W('#f1ece0:3,#2a2d33:2,#5a2f28'),
      treeSpecies: W('maple:3,honey-locust:3,oak:2,elm:2'),
    },
    {
      id: 'coastal-new-england', name: 'Coastal New England', color: '#5f8fb0',
      // village lots with real yards: frontage and depth in metres, by density
      lots: { residential: { estate: [40, 60], low: [20, 36], medium: [15, 30], high: [13, 28] }, commercial: { low: [22, 34], medium: [16, 28], high: [26, 32] }, office: { low: [18, 30], medium: [20, 30], high: [26, 34] }, industrial: { low: [26, 40], medium: [36, 50], high: [50, 70] } },
      // weathered cedar greys and browns (#8f8a80, #a69a86, #6e6658) beside the paint colours
      wallColors: W('#f2efe6:4,#b8bdc0:3,#2b3a55:2,#7c2f2a:2,#a79b84:2,#d9c98f,#6f8a8a,#8f8a80:2,#a69a86:2,#6e6658'),
      wallMaterials: W('clapboard:5,shingle:5,brick'),
      roofTypes: W('gable:6,gambrel:2,hip:2'), roofColors: W('#4a4d52:3,#5a5550:2,#3c3f44:2,#6b5a4c'),
      windowStyles: W('double-hung-6over6:6,double-hung-2over2:3,bay'),
      trimColors: W('#ffffff:5,#2a2d33,#1f3040'),
      treeSpecies: W('maple:3,oak:3,pitch-pine:2,birch:2'),
    },
    {
      id: 'suburban-midwest', name: 'Suburban Midwest', color: '#b3a26a',
      wallColors: W('#d8cdb8:4,#c2b59b:3,#a9b0b3:2,#e6e1d3:2,#8d9aa5,#b56b4b:2'),
      wallMaterials: W('vinyl-siding:5,brick:3,wood-siding'),
      roofTypes: W('gable:5,hip:5'), roofColors: W('#55504a:3,#3f4246:2,#6a5d50'),
      windowStyles: W('double-hung-1over1:5,picture:3,casement:2'),
      trimColors: W('#ffffff:4,#e8e0d0:2,#4a4038'),
      treeSpecies: W('maple:4,oak:3,elm:2,honey-locust:2,cottonwood'),
    },
    {
      id: 'desert-southwest', name: 'Desert Southwest', color: '#d08a4a',
      wallColors: W('#d9b99b:4,#c9a27e:3,#e8d9c0:3,#b88a6a:2,#f0e6d6:2,#a86f52'),
      wallMaterials: W('stucco:7,adobe:3'),
      roofTypes: W('flat:6,hip:3,gable'), roofColors: W('#b5553c:4,#c9b79c:3,#8a4a3a'),
      windowStyles: W('casement:4,picture:3,small-punched:3,arched:2'),
      trimColors: W('#6b4a35:3,#2f6f73:2,#f0e6d6'),
      treeSpecies: W('mesquite:4,palo-verde:4,palm:2'),
    },
    {
      id: 'pacific-northwest', name: 'Pacific Northwest', color: '#3f7a66',
      wallColors: W('#5a6b5d:3,#6f7a7d:3,#3d4a52:2,#8a7a65:2,#a8a59a:2,#4f5d48,#7a4b3a'),
      wallMaterials: W('wood-siding:6,shingle:3,stucco'),
      roofTypes: W('gable:6,shed:2,hip:2'), roofColors: W('#3a3d40:3,#4b4a45:2,#2f3a35'),
      windowStyles: W('casement:4,picture:4,double-hung-1over1:2'),
      trimColors: W('#e8e4d8:3,#2a2d33:2,#8a5a3a'),
      treeSpecies: W('douglas-fir:5,cedar:3,maple:2'),
    },
    {
      id: 'southern-gulf', name: 'Southern / Gulf', color: '#c9a7c9',
      wallColors: W('#f4f1e8:4,#f0e2c0:2,#c9dfe0:2,#e8c9c0:2,#b9d2b5,#dcd0e8'),
      wallMaterials: W('clapboard:5,brick:3,stucco:2'),
      roofTypes: W('hip:6,gable:3,flat'), roofColors: W('#6a6f73:3,#4a4d52:2,#8a4a3a'),
      windowStyles: W('double-hung-6over6:4,double-hung-2over2:4,arched'),
      trimColors: W('#ffffff:5,#2f4a3a,#2a2d33'),
      treeSpecies: W('live-oak:5,magnolia:3,palm:3'),
    },
    {
      id: 'dense-downtown', name: 'Dense downtown', color: '#7f8fa3',
      wallColors: W('#8fa3b3:4,#6f7f8f:3,#a8a39a:3,#5a6068:2,#8a4a3a:2,#c9c5bb:2,#3f4a55'),
      wallMaterials: W('glass:5,concrete:3,brick:3,stone:2,metal-panel'),
      roofTypes: W('flat:10'), roofColors: W('#4a4d52:3,#5a5d60:2,#3a3c40'),
      windowStyles: W('curtain-wall:5,ribbon:3,storefront:2,small-punched:2,double-hung-1over1'),
      trimColors: W('#2a2d33:3,#c9c5bb:2'),
      treeSpecies: W('honey-locust:5,maple:2'),
    },
    {
      id: 'rural-farmland', name: 'Rural farmland', color: '#8fa35a',
      wallColors: W('#f2efe6:5,#7c2f2a:3,#c9c2b0:2,#d9c98f,#8f9a8c'),
      wallMaterials: W('clapboard:5,wood-siding:3,metal-panel:2'),
      roofTypes: W('gable:6,gambrel:3,shed'), roofColors: W('#5a5550:3,#7a7f83:2,#6b3a30'),
      windowStyles: W('double-hung-2over2:5,double-hung-6over6:3,casement:2'),
      trimColors: W('#ffffff:5,#7c2f2a,#2a2d33'),
      treeSpecies: W('oak:4,maple:3,cottonwood:2,elm'),
    },
  ];

  // Northeast Colonial (modelled on Old Town Marblehead, one of the largest surviving colonial
  // districts in the country; called that until world version 31). Wood houses from the 1600s to early 1800s, crowded onto crooked lanes: clapboard above all, in
  // the old earth colours (barn red, ochre, colonial blue, sage, cream), steep gable, gambrel
  // and saltbox roofs, small-paned windows, white or cream trim, a little brick for the grand houses.
  biomes.push({
    id: 'northeast-colonial', name: 'Northeast Colonial', color: '#a8553f',
    wallColors: W('#f2efe6:5,#e8dcc0:4,#d1b060:4,#7c2f2a:3,#5f7a92:3,#c5c8c4:3,#8a9aa3:2,#8f9a7c:2,#6b5644:2,#4f5d48,#b8734f'),
    // house lots here are a fraction of a suburban one: frontage and depth in metres, by density
    lots: {
      residential: { estate: [24, 40], low: [14, 28], medium: [10.5, 24], high: [11, 24] },
      commercial: { low: [19, 24], medium: [16.5, 24], high: [21, 26] },
      office: { low: [15, 24], medium: [17, 26], high: [21, 28] },
    },
    wallMaterials: W('clapboard:8,shingle:2,brick'),
    roofTypes: W('gable:6,gambrel:3,saltbox:2,hip:2,cross-gable'), roofColors: W('#3a3d42:3,#4a4640:3,#5a5148:2,#6b5a4c'),
    roofMaterials: W('asphalt-shingle:5,wood-shake:4,slate:2'),
    [BRICKS]: W('#7a3f33:4,#8a4a3a:3,#6b3a2e:2'),
    windowStyles: W('double-hung-6over6:8,double-hung-2over2:2'),
    trimColors: W('#ffffff:4,#f1ece0:3,#2f4a3a,#2a2d33'),
    treeSpecies: W('maple:3,elm:3,oak:2,honey-locust'),
  });

  // fills: which zones auto-fill with this type ('use/density:weight').
  // floors: [min, max]. setbacks and max footprint in meters. A null list means "anything the
  // biome offers"; a list restricts the biome's options to the overlap.
  const F = (s) => s.split(',').map((p) => {
    const [ud, w] = p.trim().split(':');
    const [use, density] = ud.split('/');
    return { use, density, w: w ? +w : 1 };
  });
  const T = (o) => Object.assign({ floorHeight: 3.2, wallMaterials: null, roofTypes: null, windowStyles: null, yardTrees: [0, 0], notch: 0, stepBack: false }, o);
  const buildingTypes = [
    T({ id: 'single-family', name: 'Single-family house', fills: F('residential/low:6,residential/medium:3'), floors: [1, 2], floorHeight: 3.0, setbacks: { front: 7, side: 2.5, rear: 9 }, driveway: 3.5, maxWidth: 15, maxDepth: 12, roofTypes: ['gable', 'hip', 'gambrel', 'flat', 'shed'], yardTrees: [0, 3], notch: 0.35 }),
    T({ id: 'townhouse', name: 'Townhouse / row house', fills: F('residential/high:2'), floors: [2, 4], floorHeight: 3.1, setbacks: { front: 3, side: 0, rear: 6 }, maxWidth: 60, maxDepth: 13, roofTypes: ['flat', 'gable', 'mansard'], yardTrees: [0, 1] }),
    T({ id: 'small-apartment', name: 'Small apartment (3–5 floors)', fills: F('residential/high:4'), floors: [3, 5], setbacks: { front: 4, side: 2, rear: 6 }, maxWidth: 40, maxDepth: 22, roofTypes: ['flat', 'hip', 'mansard', 'gable'], yardTrees: [0, 2] }),
    T({ id: 'mid-rise-apartment', name: 'Mid-rise apartment', fills: F('residential/high:3'), floors: [5, 9], setbacks: { front: 4, side: 3, rear: 6 }, maxWidth: 60, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['ribbon', 'small-punched', 'double-hung-1over1', 'casement', 'picture'], yardTrees: [0, 1] }),
    T({ id: 'corner-shop', name: 'Corner shop / mixed-use', fills: F('commercial/low:1,commercial/medium:4'), floors: [2, 4], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 5 }, maxWidth: 40, maxDepth: 18, roofTypes: ['flat', 'gable', 'mansard'], windowStyles: ['storefront', 'double-hung-2over2', 'double-hung-1over1', 'bay', 'double-hung-6over6'] }),
    T({ id: 'strip-retail', name: 'Strip retail', minLot: [30, 44], fills: F('commercial/low:3,commercial/medium:1'), floors: [1, 1], floorHeight: 4.5, setbacks: { front: 21, side: 2, rear: 3 }, maxWidth: 80, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['storefront'], yardTrees: [0, 1] }),
    T({ id: 'gas-station', name: 'Gas station', fills: F('commercial/low:2'), floors: [1, 1], floorHeight: 4, setbacks: { front: 10, side: 6, rear: 6 }, maxWidth: 14, maxDepth: 9, roofTypes: ['flat'], windowStyles: ['storefront'] }),
    T({ id: 'office-low-rise', name: 'Office low-rise', fills: F('office/low:5,office/medium:3,commercial/high:2'), floors: [2, 5], floorHeight: 3.8, setbacks: { front: 5, side: 3, rear: 5 }, maxWidth: 50, maxDepth: 30, roofTypes: ['flat', 'hip'], windowStyles: ['ribbon', 'curtain-wall', 'small-punched'], yardTrees: [0, 2] }),
    T({ id: 'office-tower', name: 'Office tower', fills: F('office/high:5,office/medium:1,commercial/high:2'), floors: [8, 30], floorHeight: 3.9, setbacks: { front: 3, side: 2, rear: 3 }, maxWidth: 60, maxDepth: 45, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'concrete', 'stone', 'metal-panel'], stepBack: true }),
    T({ id: 'warehouse', name: 'Warehouse / industrial', fills: F('industrial/low:2,industrial/medium:5,industrial/high:2'), floors: [1, 2], floorHeight: 5.5, setbacks: { front: 8, side: 4, rear: 4 }, maxWidth: 120, maxDepth: 80, roofTypes: ['flat', 'gable', 'shed'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['metal-panel', 'brick', 'concrete'] }),
    T({ id: 'civic-school', name: 'School', fills: F('civic/low:3,civic/medium:3'), floors: [1, 3], floorHeight: 3.8, setbacks: { front: 10, side: 6, rear: 8 }, maxWidth: 70, maxDepth: 40, roofTypes: ['flat', 'hip', 'gable'], yardTrees: [1, 4], notch: 0.5 }),
    T({ id: 'civic-town-hall', name: 'Town hall', fills: F('civic/medium:2,civic/high:3'), floors: [2, 3], floorHeight: 4.2, setbacks: { front: 8, side: 5, rear: 6 }, maxWidth: 36, maxDepth: 28, roofTypes: ['hip', 'mansard', 'gable'], windowStyles: ['arched', 'double-hung-6over6', 'double-hung-2over2'], yardTrees: [1, 3] }),
    T({ id: 'civic-church', name: 'Church', fills: F('civic/low:2'), floors: [1, 2], floorHeight: 6, setbacks: { front: 8, side: 5, rear: 6 }, maxWidth: 20, maxDepth: 34, roofTypes: ['gable'], windowStyles: ['arched'], yardTrees: [1, 3] }),
    T({ id: 'civic-fire-station', name: 'Fire station', fills: F('civic/low:2,civic/medium:2,civic/high:2'), floors: [1, 2], floorHeight: 4.5, setbacks: { front: 12, side: 4, rear: 5 }, maxWidth: 26, maxDepth: 22, roofTypes: ['flat', 'hip', 'gable'] }),
    // a police station and a hospital stand on a parking lot of their own (furniture.js F.pad): cruisers
    // in a police station's stalls, ambulances by a hospital's door. A hospital is too big for a
    // civic lot; it comes as a design (civic-designs.js) to put on a lot drawn for it.
    T({ id: 'civic-police-station', name: 'Police station', character: 'police', fills: F('civic/low:1,civic/medium:2,civic/high:1'), floors: [1, 2], floorHeight: 4, setbacks: { front: 14, side: 4, rear: 5 }, maxWidth: 26, maxDepth: 16, roofTypes: ['flat', 'parapet', 'hip'], windowStyles: ['small-punched', 'double-hung-1over1', 'ribbon'], wallMaterials: ['brick', 'concrete', 'brick-veneer', 'stone'], yardTrees: [0, 2] }),
    // A golf course's clubhouse: a big Colonial or shingled club building, set well back, never
    // put down by zoning (fills: []): drawn on the course's lot by hand or from a design. Golf carts
    // parked along a side wall and a flagpole out front (furniture.js F.club).
    T({ id: 'golf-clubhouse', name: 'Golf clubhouse', character: 'clubhouse', fills: [], floors: [1, 3], floorHeight: 3.4, setbacks: { front: 20, side: 10, rear: 10 }, maxWidth: 60, maxDepth: 30, roofTypes: ['hip', 'gable', 'cross-gable', 'gambrel'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'wood-siding', 'brick'], yardTrees: [2, 5] }),
    T({ id: 'civic-hospital', name: 'Hospital', character: 'hospital', fills: [], floors: [2, 7], floorHeight: 4.2, setbacks: { front: 22, side: 6, rear: 8 }, maxWidth: 70, maxDepth: 40, roofTypes: ['flat', 'parapet'], windowStyles: ['ribbon', 'small-punched', 'curtain-wall'], wallMaterials: ['concrete', 'brick', 'stone', 'brick-veneer'], yardTrees: [1, 3] }),
    // a landmark: a design placed by hand that is nothing else (a light tower, a monument); no fills
    T({ id: 'landmark', name: 'Landmark (placed by hand)', fills: [], floors: [1, 1], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 0 }, maxWidth: 60, maxDepth: 60, roofTypes: ['flat'], yardTrees: [0, 0] }),
  ];

  // A mansion: the house of an estate-density lot. Wide, two or three tall floors, set well back
  // in its grounds. Mostly (`wings`) a slim main block with wings in an L, T, U, a front pavilion or
  // a stepped side wing (buildings.js wingMassing), not one deep box. Its look comes from the biome.
  buildingTypes.push(T({ id: 'mansion', name: 'Mansion', fills: F('residential/estate:1'), floors: [2, 3], floorHeight: 3.5, setbacks: { front: 14, side: 6, rear: 14 }, driveway: 5, minWidth: 21, maxWidth: 30, minDepth: 12, maxDepth: 17, roofTypes: ['hip', 'gable', 'gambrel', 'mansard', 'cross-gable'], yardTrees: [3, 8], notch: 0.8, wings: 0.9 }));
  // A colonial house: small, tall for its size, tight to the lane, no driveway. It is what
  // low and medium density residential fills with in Northeast Colonial, and nowhere else.
  buildingTypes.push(T({
    id: 'colonial-house', name: 'Colonial house',
    fills: [{ use: 'residential', density: 'low', w: 4, biome: 'northeast-colonial' }, { use: 'residential', density: 'medium', w: 4, biome: 'northeast-colonial' }],
    floors: [2, 3], tallShare: 0.15, floorHeight: 2.8, setbacks: { front: 1, side: 1, rear: 6 }, driveway: 0, maxWidth: 12, maxDepth: 7, roofTypes: ['gable', 'gambrel', 'saltbox', 'hip', 'cross-gable'], yardTrees: [0, 2], notch: 0.3,
  }));
  // A colonial row house: wall to wall with its neighbours, eaves to the lane. rowHouse makes
  // the fill come in runs of a few lots, never one house alone with blank side walls.
  buildingTypes.push(T({
    id: 'colonial-row', name: 'Colonial row house', rowHouse: true,
    fills: [{ use: 'residential', density: 'low', w: 0.6, biome: 'northeast-colonial' }, { use: 'residential', density: 'medium', w: 1.6, biome: 'northeast-colonial' }],
    floors: [2, 3], tallShare: 0.3, floorHeight: 2.8, setbacks: { front: 0.8, side: 0, rear: 6 }, driveway: 0, maxWidth: 16, maxDepth: 8, roofTypes: ['gable', 'gambrel'], yardTrees: [0, 1], notch: 0,
  }));
  // Industry by density. Low: workshops with a few roll-up bays and a small yard (a garage, a
  // contractor, a fabricator). Medium: the warehouse with its truck court. High: factories (several
  // tall floors, roof lights, a stack, tanks out back) and big distribution sheds.
  buildingTypes.push(
    T({ id: 'workshop', name: 'Workshop / small works', character: 'workshop', fills: F('industrial/low:6,industrial/medium:1,commercial/low:1'), floors: [1, 1], floorHeight: 5, setbacks: { front: 10, side: 3, rear: 4 }, driveway: 0, minWidth: 15, maxWidth: 30, minDepth: 11, maxDepth: 20, roofTypes: ['flat', 'shed', 'gable'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['metal-panel', 'corrugated-metal', 'concrete', 'painted-brick'] }),
    T({ id: 'factory', name: 'Factory / plant', character: 'factory', fills: F('industrial/high:5,industrial/medium:1'), floors: [2, 4], floorHeight: 5.5, setbacks: { front: 8, side: 5, rear: 14 }, maxWidth: 140, maxDepth: 90, roofTypes: ['flat', 'parapet'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete', 'metal-panel', 'corrugated-metal'] }),
    T({ id: 'distribution-center', name: 'Distribution center', character: 'warehouse', bigLot: true, fills: F('industrial/high:3'), floors: [1, 1], floorHeight: 11, setbacks: { front: 8, side: 5, rear: 6 }, maxWidth: 200, maxDepth: 120, roofTypes: ['flat', 'parapet'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'concrete'] }),
  );
  // Northeast Colonial's working waterfront, which is what its industrial zones fill with: wooden
  // gable sheds with tall boat doors to a gravel yard (furniture.js F.yard). A repair shop has
  // hulls up on stands and a sailboat on its cradle; a builder a long shed with lumber stacked and a
  // hull taking shape outside; a storage yard rows of boats on stands and trailers, winter-wrapped
  // ones and a dinghy rack, round a small shed. Garages here are shingled or clapboarded workshops.
  const OT = (s) => F(s).map((f) => Object.assign(f, { biome: 'northeast-colonial' }));
  buildingTypes.push(
    T({ id: 'boat-shop', name: 'Boat repair shop', character: 'boatshop', coast: true, fills: OT('industrial/low:4,industrial/medium:4,industrial/high:2'), floors: [1, 1], floorHeight: 6.2, setbacks: { front: 8, side: 2.5, rear: 3 }, driveway: 0, minWidth: 10, maxWidth: 15, minDepth: 15, maxDepth: 24, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'small-punched'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'boatbuilder', name: 'Wooden boat builder', character: 'boatbuild', coast: true, fills: OT('industrial/low:2,industrial/medium:3,industrial/high:2'), floors: [1, 1], floorHeight: 5.4, setbacks: { front: 8, side: 2.5, rear: 3 }, driveway: 0, minWidth: 9, maxWidth: 13, minDepth: 20, maxDepth: 32, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'small-punched'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'boat-storage', name: 'Boat storage yard', character: 'boatyard', coast: true, fills: OT('industrial/low:3,industrial/medium:4,industrial/high:5'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 8, side: 2.5, rear: 2.5 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 9, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'small-punched'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'northeast-colonial-garage', name: 'Garage (Northeast Colonial)', character: 'workshop', coast: true, fills: OT('industrial/low:2,industrial/medium:1'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 8, side: 2.5, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 20, minDepth: 10, maxDepth: 16, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'small-punched'], wallMaterials: ['shingle', 'clapboard', 'brick'] }),
  );
  // Northeast Colonial's shops, which are what its commercial zones fill with at every density: a wood or
  // brick block on the sidewalk with flats above and a row of shops along the ground floor, one
  // every `unitWidth` metres or so (two to four). Each shop is glazed wall to wall between
  // pilasters, with its own door, name board, hanging sign and sometimes an awning, and keeps one
  // trade (`trades`, picked per shop): antiques, a boutique, a marine supply or a realtor, which
  // decides its colours and what is behind the glass. And the old bank on the corner: brick, tall windows, columns at the door,
  // walk-in only (no drive-through lot).
  buildingTypes.push(
    T({ id: 'northeast-colonial-shop', name: 'Shop (Northeast Colonial)', character: 'shop', trades: W('antique:3,boutique:3,marine:1.6,realtor:1.6'), unitWidth: 6.5, flush: true, fills: OT('commercial/low:6,commercial/medium:6,commercial/high:5'), floors: [2, 3], tallShare: 0.3, floorHeight: 3.5, setbacks: { front: 0, side: 0.6, rear: 5 }, driveway: 0, minWidth: 13, maxWidth: 24, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'brick', 'painted-brick'] }),
    T({ id: 'northeast-colonial-bank', name: 'Bank (Northeast Colonial)', character: 'bankhall', flush: true, fills: OT('commercial/low:0.35,commercial/medium:0.5,commercial/high:0.7'), floors: [2, 3], tallShare: 0.25, floorHeight: 4.0, setbacks: { front: 1.5, side: 1, rear: 5 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'gable', 'parapet'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'painted-brick', 'stone'] }),
  );
  // The rest of Northeast Colonial's zones. Estate: the merchant's mansion of the 1760s, square and tall
  // (three floors under a hip or gambrel roof), close to the lane behind a fence, a garden at the
  // back. High density: Federal rows of three tall floors in brick or clapboard, wall to wall, and
  // the three-floor double house of the 1800s that held two families. Offices: a Federal house
  // turned to offices (a lawyer, an insurer, the harbourmaster's agent) and, at high density, a
  // brick block of the 1870s with offices over the street.
  buildingTypes.push(
    T({ id: 'northeast-colonial-mansion', name: 'Merchant mansion (Northeast Colonial)', grand: true, fills: OT('residential/estate:1'), floors: [3, 3], floorHeight: 3.3, setbacks: { front: 3, side: 3, rear: 10 }, driveway: 0, minWidth: 14, maxWidth: 19, minDepth: 11, maxDepth: 14, wings: 0.3, roofTypes: ['hip', 'gambrel', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'brick'], yardTrees: [2, 5], notch: 0 }),
    T({ id: 'northeast-colonial-federal-row', name: 'Federal row house (Northeast Colonial)', rowHouse: true, fills: OT('residential/high:3'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 0.6, side: 0, rear: 6 }, driveway: 0, maxWidth: 18, maxDepth: 10, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['brick', 'clapboard'], yardTrees: [0, 1], notch: 0 }),
    T({ id: 'northeast-colonial-double-house', name: 'Double house (Northeast Colonial)', fills: OT('residential/high:2'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 1.2, side: 1, rear: 6 }, driveway: 0, minWidth: 9, maxWidth: 13, maxDepth: 10, roofTypes: ['gable', 'gambrel', 'hip'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [0, 2], notch: 0.2 }),
    T({ id: 'northeast-colonial-office', name: 'Office in a Federal house (Northeast Colonial)', character: 'office', fills: OT('office/low:4,office/medium:3,office/high:1'), floors: [2, 3], tallShare: 0.4, floorHeight: 3.1, setbacks: { front: 1.2, side: 1, rear: 5 }, driveway: 0, minWidth: 10, maxWidth: 14, maxDepth: 11, roofTypes: ['hip', 'gable', 'gambrel'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'brick', 'painted-brick'], yardTrees: [0, 1], notch: 0 }),
    T({ id: 'northeast-colonial-brick-block', name: 'Brick office block (Northeast Colonial)', character: 'office', flush: true, fills: OT('office/medium:1,office/high:3'), floors: [3, 4], tallShare: 0.35, floorHeight: 3.6, setbacks: { front: 0, side: 0.5, rear: 5 }, driveway: 0, minWidth: 14, maxWidth: 22, maxDepth: 16, roofTypes: ['parapet', 'flat', 'hip'], windowStyles: ['double-hung-2over2', 'double-hung-6over6', 'arched'], wallMaterials: ['brick', 'painted-brick'], yardTrees: [0, 0], notch: 0 }),
  );
  // Coastal New England's houses: a harbour village of the 1700s to the 1920s, plus postwar Capes.
  // Cape Cods and shingle cottages on the side streets, sea captains' houses (now and then a widow's
  // walk, the cupola) on the better ones, big Shingle Style summer "cottages" on the estates, and in
  // the denser parts the two- and three-family houses (gable end to the street, a porch on every floor).
  const CNE = (s) => F(s).map((f) => Object.assign(f, { biome: 'coastal-new-england' }));
  buildingTypes.push(
    T({ id: 'cne-shingle-estate', name: 'Shingle Style cottage (Coastal NE)', grand: true, fills: CNE('residential/estate:3'), floors: [2, 3], tallShare: 0.4, floorHeight: 3.2, setbacks: { front: 12, side: 6, rear: 14 }, driveway: 4, minWidth: 20, maxWidth: 28, minDepth: 12, maxDepth: 16, wings: 0.8, roofTypes: ['gambrel', 'cross-gable', 'gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle'], yardTrees: [3, 7], notch: 0.5, odds: { porch: 0.95, chimney: 0.9, dormers: 0.6 }, porchKinds: [['full', 4], ['door', 1]] }),
    T({ id: 'cne-captains-mansion', name: "Sea captain's mansion (Coastal NE)", grand: true, fills: CNE('residential/estate:2'), floors: [2, 3], tallShare: 0.6, floorHeight: 3.4, setbacks: { front: 9, side: 5, rear: 12 }, driveway: 4, minWidth: 15, maxWidth: 20, minDepth: 12, maxDepth: 15, wings: 0.5, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'brick'], yardTrees: [2, 5], notch: 0, odds: { porch: 0.5, chimney: 0.95, cupola: 0.6 }, porchKinds: [['door', 3], ['full', 1]] }),
    T({ id: 'cne-cape', name: 'Cape Cod house (Coastal NE)', fills: CNE('residential/low:5,residential/medium:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 9 }, driveway: 3.2, minWidth: 9, maxWidth: 12.5, minDepth: 7.5, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'], yardTrees: [1, 3], notch: 0.35, odds: { porch: 0.2, chimney: 0.95, dormers: 0.6 }, porchKinds: [['stoop', 3], ['door', 2]] }),
    T({ id: 'cne-cottage', name: 'Shingle cottage (Coastal NE)', fills: CNE('residential/low:3,residential/medium:2'), floors: [1, 2], tallShare: 0.5, floorHeight: 2.9, setbacks: { front: 5, side: 2.5, rear: 8 }, driveway: 3, minWidth: 8, maxWidth: 12, minDepth: 8, maxDepth: 11, roofTypes: ['gable', 'gambrel', 'cross-gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle'], yardTrees: [1, 3], notch: 0.3, odds: { porch: 0.85, chimney: 0.6, dormers: 0.4 }, porchKinds: [['full', 5], ['door', 2]] }),
    T({ id: 'cne-farmhouse', name: 'Farmhouse with an ell (Coastal NE)', fills: CNE('residential/low:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 8, side: 4, rear: 10 }, driveway: 3.5, minWidth: 8, maxWidth: 11, minDepth: 11, maxDepth: 15, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard'], yardTrees: [2, 5], notch: 0.9, odds: { porch: 0.6, chimney: 0.8 }, porchKinds: [['door', 2], ['full', 1]] }),
    T({ id: 'cne-captains-house', name: "Sea captain's house (Coastal NE)", fills: CNE('residential/medium:3'), floors: [2, 3], tallShare: 0.35, floorHeight: 3.1, setbacks: { front: 4, side: 2, rear: 8 }, driveway: 3, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [1, 3], notch: 0.25, odds: { porch: 0.4, chimney: 0.9, cupola: 0.3 }, porchKinds: [['door', 3], ['stoop', 2]] }),
    T({ id: 'cne-victorian', name: 'Victorian village house (Coastal NE)', fills: CNE('residential/medium:2'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 5, side: 2, rear: 8 }, driveway: 3, minWidth: 9, maxWidth: 12, minDepth: 11, maxDepth: 14, roofTypes: ['cross-gable', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [1, 3], notch: 0.5, odds: { porch: 0.9, chimney: 0.6, dormers: 0.3 }, porchKinds: [['full', 3], ['door', 2]] }),
    T({ id: 'cne-two-family', name: 'Two-family house (Coastal NE)', stackedPorches: true, fills: CNE('residential/high:5'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 1.5, rear: 7 }, driveway: 2.8, minWidth: 7.5, maxWidth: 9, minDepth: 12, maxDepth: 15, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.9, chimney: 0.3, dormers: 0.35 }, porchKinds: [['full', 4], ['door', 1]] }),
    T({ id: 'cne-three-family', name: 'Three-family house (Coastal NE)', stackedPorches: true, fills: CNE('residential/high:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 3, side: 1.5, rear: 7 }, driveway: 2.8, minWidth: 7.5, maxWidth: 9.5, minDepth: 12, maxDepth: 15, roofTypes: ['flat', 'gable'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.9, chimney: 0.2 }, porchKinds: [['full', 3], ['door', 1]] }),
    T({ id: 'cne-inn-apartments', name: 'Old inn, now apartments (Coastal NE)', fills: CNE('residential/high:1'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 4, side: 2.5, rear: 8 }, driveway: 3.5, minWidth: 14, maxWidth: 20, minDepth: 11, maxDepth: 14, roofTypes: ['gambrel', 'gable', 'hip'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [1, 2], notch: 0.3, odds: { porch: 0.8, chimney: 0.8, dormers: 0.5 }, porchKinds: [['full', 3]] }),
  );

  // Coastal New England's commerce: a harbour village's Main Street. A general store with a porch
  // across its front, seafood shacks and ice cream stands with picnic tables (and lobster traps),
  // village shops; on Main Street a row of shops (gifts, galleries, outfitters, a chandlery,
  // books, ice cream), inns, seafood restaurants; downtown a brick block and a shingled harbour hotel.
  const SHOPS = W('gifts:3,gallery:2,outfitter:2,chandlery:1.5,books:1,icecream:1');
  buildingTypes.push(
    T({ id: 'cne-general-store', name: 'General store (Coastal NE)', character: 'shop', trades: W('general'), fills: CNE('commercial/low:3,commercial/medium:0.5'), floors: [1, 2], tallShare: 0.6, floorHeight: 3.6, setbacks: { front: 4, side: 2, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 11, minDepth: 14, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle'], odds: { porch: 0.9, chimney: 0.4 }, porchKinds: [['full', 1]] }),
    T({ id: 'cne-seafood-shack', name: 'Seafood shack (Coastal NE)', character: 'shack', trades: W('seafood'), fills: CNE('commercial/low:3,commercial/medium:0.5'), minLot: [18, 24], floors: [1, 1], floorHeight: 3.4, setbacks: { front: 12, side: 3, rear: 4 }, driveway: 0, minWidth: 7, maxWidth: 11, minDepth: 6, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'cne-ice-cream', name: 'Ice cream stand (Coastal NE)', character: 'shack', trades: W('icecream'), fills: CNE('commercial/low:1'), minLot: [16, 22], floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 3, rear: 4 }, driveway: 0, minWidth: 5, maxWidth: 8, minDepth: 5, maxDepth: 7, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-2over2'], wallMaterials: ['clapboard', 'shingle'] }),
    T({ id: 'cne-village-shop', name: 'Village shop (Coastal NE)', character: 'shop', trades: W('gifts:3,gallery:2,books:1,outfitter:1'), fills: CNE('commercial/low:3,commercial/medium:1'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 2, side: 2, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'cross-gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'cne-shop-row', name: 'Main Street shops (Coastal NE)', character: 'shop', trades: SHOPS, unitWidth: 6.5, flush: true, fills: CNE('commercial/medium:5,commercial/high:1'), floors: [2, 3], tallShare: 0.3, floorHeight: 3.5, setbacks: { front: 0, side: 0.5, rear: 5 }, driveway: 0, minWidth: 13, maxWidth: 24, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'brick', 'painted-brick'] }),
    T({ id: 'cne-inn', name: 'Inn / B&B (Coastal NE)', character: 'inn', trades: W('inn'), fills: CNE('commercial/medium:2,commercial/low:1'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.1, setbacks: { front: 5, side: 3, rear: 8 }, driveway: 3.5, minWidth: 13, maxWidth: 18, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [1, 3], notch: 0.4, odds: { porch: 0.95, chimney: 0.9, dormers: 0.5 }, porchKinds: [['full', 3], ['door', 1]] }),
    T({ id: 'cne-seafood-restaurant', name: 'Seafood restaurant (Coastal NE)', character: 'restaurant', fills: CNE('commercial/medium:2,commercial/low:1'), minLot: [21, 30], floors: [1, 2], tallShare: 0.3, floorHeight: 4.0, setbacks: { front: 16, side: 3, rear: 5 }, minWidth: 12, maxWidth: 18, minDepth: 11, maxDepth: 15, roofTypes: ['gable', 'hip', 'gambrel'], windowStyles: ['picture', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'], yardTrees: [0, 2] }),
    T({ id: 'cne-brick-block', name: 'Brick Main Street block (Coastal NE)', character: 'shop', trades: W('gifts:2,outfitter:2,books:1,chandlery:1,gallery:1'), unitWidth: 6.5, flush: true, fills: CNE('commercial/high:4,commercial/medium:1'), floors: [3, 4], tallShare: 0.4, floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 16, maxWidth: 26, minDepth: 12, maxDepth: 16, roofTypes: ['parapet', 'flat'], windowStyles: ['double-hung-2over2', 'double-hung-1over1', 'arched'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'cne-harbour-hotel', name: 'Harbour hotel (Coastal NE)', character: 'hotel', fills: CNE('commercial/high:2'), minLot: [24, 30], floors: [3, 4], floorHeight: 3.2, setbacks: { front: 12, side: 3, rear: 5 }, minWidth: 18, maxWidth: 40, minDepth: 13, maxDepth: 16, roofTypes: ['gambrel', 'gable', 'hip'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'], yardTrees: [1, 3] }),
  );

  // Coastal New England's offices and fisheries. Offices: a law or insurance office in a sea
  // captain's house, a shingled professional building, a brick bank and office block, an old
  // textile mill turned into offices (its stair tower the cupola). Industry is the fishing
  // waterfront, not boatyards (those are Northeast Colonial's): lobster pounds and bait shops in small
  // shingled sheds with traps stacked outside, fish processors and cold storage, a brick cannery.
  buildingTypes.push(
    T({ id: 'cne-captains-office', name: "Office in a captain's house (Coastal NE)", character: 'office', fills: CNE('office/low:5,office/medium:2'), floors: [2, 3], tallShare: 0.4, floorHeight: 3.1, setbacks: { front: 4, side: 2, rear: 6 }, driveway: 3, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [0, 2], odds: { porch: 0.4, chimney: 0.8, cupola: 0.2 }, porchKinds: [['door', 3], ['stoop', 2]] }),
    T({ id: 'cne-professional', name: 'Shingled professional building (Coastal NE)', character: 'office', fills: CNE('office/medium:3,office/low:1,office/high:1'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.3, setbacks: { front: 6, side: 3, rear: 6 }, driveway: 4, minWidth: 14, maxWidth: 22, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'gambrel', 'cross-gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'], yardTrees: [1, 2], notch: 0.3, odds: { dormers: 0.5 } }),
    T({ id: 'cne-bank-block', name: 'Brick bank and office block (Coastal NE)', character: 'office', flush: true, fills: CNE('office/high:3,office/medium:1'), floors: [3, 4], tallShare: 0.4, floorHeight: 3.7, setbacks: { front: 0, side: 0.5, rear: 5 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 12, maxDepth: 18, roofTypes: ['parapet', 'flat', 'hip'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick', 'painted-brick', 'stone'] }),
    T({ id: 'cne-mill', name: 'Converted mill (Coastal NE)', character: 'office', fills: CNE('office/high:2'), minLot: [24, 30], floors: [3, 4], tallShare: 0.5, floorHeight: 4.0, setbacks: { front: 6, side: 3, rear: 6 }, driveway: 4, minWidth: 24, maxWidth: 44, minDepth: 13, maxDepth: 16, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-2over2'], wallMaterials: ['brick'], yardTrees: [0, 2], odds: { cupola: 0.7 } }),
    T({ id: 'cne-lobster-pound', name: 'Lobster pound (Coastal NE)', character: 'fishhouse', trades: W('lobster'), coast: true, fills: CNE('industrial/low:3,industrial/medium:1'), floors: [1, 1], floorHeight: 4.2, setbacks: { front: 10, side: 2.5, rear: 3 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 10, maxDepth: 16, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'small-punched'], wallMaterials: ['shingle'] }),
    T({ id: 'cne-bait-tackle', name: 'Bait & tackle / fish house (Coastal NE)', character: 'fishhouse', trades: W('bait'), coast: true, fills: CNE('industrial/low:3'), floors: [1, 2], tallShare: 0.3, floorHeight: 3.6, setbacks: { front: 9, side: 2.5, rear: 3 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 9, maxDepth: 13, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'small-punched'], wallMaterials: ['shingle', 'clapboard'] }),
    // a fish pier: a fish house by the street and a wooden pier out over the water behind it, with a
    // lobster boat tied up alongside (furniture.js yard: pier). Only on lots that run down to the water.
    T({ id: 'cne-fish-pier', name: 'Fish pier (Coastal NE)', character: 'fishhouse', trades: W('wharf'), waterfront: true, coast: true, fills: CNE('industrial/low:3,industrial/medium:3,industrial/high:2'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 9, side: 3, rear: 4 }, driveway: 0, minWidth: 10, maxWidth: 15, minDepth: 10, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'small-punched'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'cne-fish-processor', name: 'Fish processor (Coastal NE)', character: 'warehouse', fills: CNE('industrial/medium:3,industrial/high:1'), minLot: [26, 28], floors: [1, 2], tallShare: 0.3, floorHeight: 6, setbacks: { front: 10, side: 4, rear: 4 }, minWidth: 22, maxWidth: 45, minDepth: 16, maxDepth: 30, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'corrugated-metal', 'shingle'] }),
    T({ id: 'cne-cold-storage', name: 'Ice house and cold storage (Coastal NE)', character: 'warehouse', fills: CNE('industrial/medium:2,industrial/high:1'), minLot: [26, 28], floors: [1, 1], floorHeight: 8, setbacks: { front: 10, side: 4, rear: 4 }, minWidth: 22, maxWidth: 50, minDepth: 18, maxDepth: 36, roofTypes: ['flat', 'parapet'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'concrete'] }),
    T({ id: 'cne-cannery', name: 'Cannery (Coastal NE)', character: 'factory', fills: CNE('industrial/high:3'), minLot: [40, 50], floors: [2, 3], floorHeight: 5, setbacks: { front: 8, side: 4, rear: 10 }, minWidth: 28, maxWidth: 60, minDepth: 16, maxDepth: 30, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['brick'] }),
  );

  // The northeast packs' farms. A low industrial lot near water is a boatyard or a fishery (the
  // types above marked coast); inland it is one of these (inland): a farm stand or barn by the road
  // behind a gravel lot, its crop filling the ground round and behind it (furniture.js farmyard).
  // Apple orchards and pumpkin patches with pick-your-own stands, a Christmas tree farm's red barn
  // among rows of firs of every age, blueberry rows, a plant nursery's greenhouses and potted
  // shrubs, a hay barn in a mown field with round bales.
  const NE = (s) => [...OT(s), ...CNE(s)];
  const STAND = ['#ece8dc', '#ece8dc', '#8a2f26', '#9a8a6a', '#7a2a22'], BARN = ['#8a2f26', '#8a2f26', '#7a2a22', '#a0392c', '#ece8dc', '#8a8378'];
  buildingTypes.push(
    T({ id: 'farm-orchard', name: 'Apple orchard', character: 'orchard', inland: true, fills: NE('industrial/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 6, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['board-and-batten', 'clapboard'], wallColors: STAND }),
    T({ id: 'farm-pumpkins', name: 'Pumpkin patch', character: 'pumpkins', inland: true, fills: NE('industrial/low:2'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 5, maxDepth: 7, roofTypes: ['gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['board-and-batten', 'clapboard'], wallColors: STAND }),
    T({ id: 'farm-christmas-trees', name: 'Christmas tree farm', character: 'treefarm', inland: true, fills: NE('industrial/low:2'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 10, maxWidth: 14, minDepth: 8, maxDepth: 11, roofTypes: ['gambrel', 'gable'], windowStyles: ['double-hung-6over6', 'small-punched'], wallMaterials: ['board-and-batten', 'clapboard'], wallColors: BARN }),
    T({ id: 'farm-berries', name: 'Berry farm', character: 'berries', inland: true, fills: NE('industrial/low:1.5'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 6, maxWidth: 9, minDepth: 5, maxDepth: 7, roofTypes: ['gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['board-and-batten', 'clapboard', 'shingle'], wallColors: STAND }),
    T({ id: 'farm-nursery', name: 'Plant nursery', character: 'nursery', inland: true, fills: NE('industrial/low:1.5'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 9, maxWidth: 14, minDepth: 7, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'picture'], wallMaterials: ['board-and-batten', 'clapboard', 'shingle'], wallColors: STAND }),
    T({ id: 'farm-hay', name: 'Hay barn', character: 'haybarn', inland: true, fills: NE('industrial/low:2'), floors: [1, 1], floorHeight: 6, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 9, maxDepth: 13, roofTypes: ['gambrel', 'gable'], windowStyles: ['small-punched'], wallMaterials: ['board-and-batten'], wallColors: BARN }),
    // where an inland run is too short for a farm (zones.js Z.FARM_MIN): a roadside place
    T({ id: 'ne-country-store', name: 'Country store', character: 'shop', trades: W('general'), roadside: true, fills: NE('industrial/low:3'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.5, setbacks: { front: 7, side: 3, rear: 6 }, driveway: 0, minWidth: 9, maxWidth: 13, minDepth: 11, maxDepth: 16, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'board-and-batten'], odds: { porch: 0.9, chimney: 0.4 }, porchKinds: [['full', 1]] }),
    T({ id: 'ne-delivery-depot', name: 'Delivery depot', character: 'workshop', roadside: true, fills: NE('industrial/low:2'), floors: [1, 1], floorHeight: 5, setbacks: { front: 10, side: 3, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 10, maxDepth: 16, roofTypes: ['gable', 'shed'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'board-and-batten', 'corrugated-metal'] }),
    T({ id: 'ne-last-stop', name: 'Last-stop gas and store', character: 'gas', roadside: true, fills: NE('industrial/low:2'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 14, side: 4, rear: 5 }, maxWidth: 14, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'storefront'], wallMaterials: ['clapboard', 'shingle'] }),
  );

  // The suburban packs' shopping centres (zones.js Z.centers): medium density commerce is a strip
  // plaza, a grocery store at one end of a row of shops with a sea of parking in front and a pad
  // or two by the road; high density an enclosed mall, department stores at its ends, parking
  // all round; a run of lots too short for either a small strip of shops (roadside).
  // (buildings.js retailCenter adds the anchors and pads; furniture.js lays out the parking)
  const SUBURBS = ['suburban-midwest', 'desert-southwest', 'pacific-northwest', 'southern-gulf'];
  const SUB = (s) => SUBURBS.flatMap((bm) => F(s).map((f) => Object.assign(f, { biome: bm })));
  const RETAIL = W('salon:2,pizza:2,cleaners,nails:2,takeout:2,phones,tax,liquor,cards,mattress');
  buildingTypes.push(
    T({ id: 'sub-plaza', name: 'Strip plaza (grocery-anchored)', character: 'plaza', spread: 'plaza', trades: RETAIL, unitWidth: 8, maxUnits: 16, fills: SUB('commercial/medium:3,commercial/high:1'), floors: [1, 1], floorHeight: 5.4, setbacks: { front: 30, side: 6, rear: 14 }, driveway: 0, minWidth: 60, maxWidth: 120, minDepth: 20, maxDepth: 24, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'fiber-cement'], yardTrees: [0, 0] }),
    T({ id: 'sub-mall', name: 'Enclosed mall', character: 'mall', spread: 'mall', fills: SUB('commercial/high:3'), floors: [2, 2], floorHeight: 5.6, setbacks: { front: 40, side: 8, rear: 20 }, driveway: 0, minWidth: 110, maxWidth: 200, minDepth: 40, maxDepth: 54, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'brick-veneer', 'concrete'], yardTrees: [0, 0] }),
    T({ id: 'sub-small-strip', name: 'Small strip of shops', character: 'strip', roadside: true, trades: RETAIL, unitWidth: 7.5, maxUnits: 7, fills: SUB('commercial/medium:1,commercial/high:1'), minLot: [30, 44], floors: [1, 1], floorHeight: 4.6, setbacks: { front: 21, side: 2, rear: 3 }, maxWidth: 60, maxDepth: 17, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'fiber-cement'], yardTrees: [0, 2] }),
  );

  // The suburban packs' high density housing (zones.js Z.centers 'complex'): runs of lots become a
  // garden-apartment complex (three-storey walk-ups round parking courts, a clubhouse and pool by
  // the entry) or a townhome community (rows of two-storey townhomes with garages on private
  // streets); a run too short for either a single walk-up with its own parking lot (roadside).
  // (buildings.js homesComplex lays out the buildings, drives and courts; the type's own building
  // is the clubhouse or the mail pavilion by the entry)
  buildingTypes.push(
    T({ id: 'sub-garden-apartments', name: 'Garden-apartment complex', character: 'apartments', spread: 'complex', fills: SUB('residential/high:3'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 14, side: 6, rear: 10 }, driveway: 0, minWidth: 15, maxWidth: 19, minDepth: 10, maxDepth: 12, roofTypes: ['hip', 'gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['vinyl-siding', 'brick-veneer', 'fiber-cement', 'stucco'], yardTrees: [0, 0], odds: { porch: 0, chimney: 0, dormers: 0 } }),
    T({ id: 'sub-townhomes', name: 'Townhome community', character: 'townhomes', spread: 'complex', fills: SUB('residential/high:2'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 12, side: 6, rear: 10 }, driveway: 0, minWidth: 8, maxWidth: 10, minDepth: 6, maxDepth: 8, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['vinyl-siding', 'fiber-cement', 'brick-veneer', 'stucco'], yardTrees: [0, 0], odds: { porch: 0, chimney: 0, dormers: 0 } }),
    T({ id: 'sub-walkup', name: 'Walk-up apartments', character: 'walkup', roadside: true, fills: SUB('residential/high:1'), minLot: [30, 40], floors: [2, 3], floorHeight: 2.9, setbacks: { front: 20, side: 3, rear: 5 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 11, maxDepth: 14, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-1over1', 'picture', 'casement'], wallMaterials: ['vinyl-siding', 'brick-veneer', 'fiber-cement', 'stucco'], yardTrees: [1, 3], odds: { porch: 0, chimney: 0, dormers: 0 } }),
  );

  // Commerce by kind. Each stands on its own paved lot (furniture.js F.pad) with parking stalls,
  // entries from the street, a sign and lights; the drive-through kinds keep a lane down one side
  // (the driveway strip) and round the back. minLot: the smallest lot [frontage, depth] it suits.
  buildingTypes.push(
    T({ id: 'fast-food', name: 'Fast-food restaurant', character: 'fastfood', fills: F('commercial/low:3,commercial/medium:1'), minLot: [40, 52], floors: [1, 1], floorHeight: 4.4, setbacks: { front: 21, side: 2, rear: 6.5 }, driveway: 4.6, minWidth: 10, maxWidth: 14, minDepth: 13, maxDepth: 18, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'stone', 'fiber-cement'] }),
    // a coffee and donut shop: the small drive-through box of every Northeast commercial strip
    T({ id: 'donut-shop', name: 'Coffee and donut shop (drive-through)', character: 'donut', fills: F('commercial/low:3,commercial/medium:2'), minLot: [30, 40], floors: [1, 1], floorHeight: 4.0, setbacks: { front: 16, side: 2, rear: 6 }, driveway: 4.2, minWidth: 9, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'fiber-cement', 'brick'] }),
    T({ id: 'convenience-store', name: 'Convenience store', character: 'convenience', fills: F('commercial/low:2,commercial/medium:1'), minLot: [32, 44], floors: [1, 1], floorHeight: 4.2, setbacks: { front: 16, side: 3, rear: 4 }, minWidth: 14, maxWidth: 22, minDepth: 11, maxDepth: 15, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'concrete', 'painted-brick'] }),
    T({ id: 'bank', name: 'Bank (drive-through)', character: 'bank', fills: F('commercial/low:1,commercial/medium:1'), minLot: [36, 48], floors: [1, 2], floorHeight: 4.2, setbacks: { front: 16, side: 2, rear: 6.5 }, driveway: 5.4, minWidth: 12, maxWidth: 18, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'parapet', 'hip', 'mansard'], windowStyles: ['arched', 'double-hung-1over1', 'picture'], wallMaterials: ['brick', 'stone', 'brick-veneer'] }),
    T({ id: 'pharmacy', name: 'Pharmacy (drive-through)', character: 'pharmacy', fills: F('commercial/low:1,commercial/medium:1'), minLot: [44, 56], floors: [1, 1], floorHeight: 5, setbacks: { front: 21, side: 2, rear: 6.5 }, driveway: 5.4, minWidth: 18, maxWidth: 26, minDepth: 16, maxDepth: 22, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'brick'] }),
    T({ id: 'restaurant', name: 'Sit-down restaurant', character: 'restaurant', fills: F('commercial/low:2,commercial/medium:2'), minLot: [40, 52], floors: [1, 1], floorHeight: 4.2, setbacks: { front: 21, side: 3, rear: 5 }, minWidth: 11, maxWidth: 18, minDepth: 11, maxDepth: 16, roofTypes: ['gable', 'hip', 'flat', 'mansard', 'parapet'], windowStyles: ['picture', 'double-hung-1over1', 'double-hung-6over6', 'bay'], yardTrees: [0, 2] }),
    T({ id: 'hotel', name: 'Hotel', character: 'hotel', fills: F('commercial/high:2'), minLot: [26, 32], floors: [5, 12], floorHeight: 3.2, setbacks: { front: 14, side: 3, rear: 5 }, maxWidth: 50, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['double-hung-1over1', 'casement', 'picture', 'small-punched'], wallMaterials: ['stucco', 'brick', 'brick-veneer', 'concrete', 'fiber-cement'] }),
    T({ id: 'roadside-hotel', name: 'Roadside hotel', character: 'hotel', fills: F('commercial/low:1'), minLot: [32, 42], floors: [2, 4], floorHeight: 3.1, setbacks: { front: 18, side: 4.5, rear: 4 }, driveway: 4, minWidth: 20, maxWidth: 40, minDepth: 13, maxDepth: 16, roofTypes: ['flat', 'parapet', 'hip', 'mansard'], windowStyles: ['double-hung-1over1', 'casement', 'small-punched'], wallMaterials: ['stucco', 'fiber-cement', 'brick-veneer', 'brick'] }),
    T({ id: 'parking-garage', name: 'Parking garage', character: 'garage', fills: F('commercial/high:1,office/high:1'), minLot: [26, 28], floors: [4, 7], floorHeight: 3.1, setbacks: { front: 2, side: 1, rear: 2 }, maxWidth: 60, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete'] }),
  );
  // ---- New York City (NYC_PACKS_PLAN.md) ------------------------------------------------------
  // Three packs, built wall to wall at the sidewalk: Brownstone & Prewar (row houses on stoops,
  // tenements, prewar apartment houses), Outer Boroughs (frame houses, brick rows, six-storey
  // apartment houses, shop rows on the avenues) and Manhattan Towers (cast-iron lofts, setback and
  // Art Deco towers, postwar slabs). Every zone fills from the pack's own types, so no drive-through
  // or strip plaza turns up on a Brooklyn avenue.
  const NYC_TREES = W('london-plane:5,honey-locust:3,pin-oak:2,ginkgo:2,linden:2');
  biomes.push(
    {
      id: 'nyc-brownstone', name: 'NYC Brownstone & Prewar', color: '#7a4a3a',
      lots: {
        residential: { estate: [8.5, 30], low: [6.5, 30], medium: [6, 30], high: [12, 30] },
        commercial: { low: [7.5, 28], medium: [10, 28], high: [30, 40] },
        office: { low: [12, 30], medium: [18, 32], high: [30, 40] },
        industrial: { low: [12, 30], medium: [20, 32], high: [30, 45] },
      },
      wallColors: W('#e3d9c6:2,#c9bfae:2,#8a8378,#3d4347'),
      wallMaterials: W('brownstone:5,brick:5,stone:2'),
      [BRICKS]: W('#8a4a3a:4,#7a3f33:3,#a35f4a:3,#6b3a2e:2,#b08a6a:2,#9a9390'),
      roofTypes: W('flat:9,mansard'), roofColors: W('#3a3d42:3,#4a4640:2,#2f3134'),
      roofMaterials: W('membrane:6,slate:2'),
      windowStyles: W('double-hung-1over1:4,double-hung-2over2:4,arched:2,bay'),
      trimColors: W('#2a2d33:4,#2f4a3a:2,#5a2f28:2,#e8dcc0:2'),
      treeSpecies: NYC_TREES,
    },
    {
      id: 'nyc-outer-boroughs', name: 'NYC Outer Boroughs', color: '#b08a5a',
      lots: {
        residential: { estate: [16, 36], low: [11, 30], medium: [6.5, 30], high: [30, 36] },
        commercial: { low: [7.5, 26], medium: [9, 28], high: [20, 30] },
        office: { low: [12, 30], medium: [18, 30], high: [26, 34] },
        industrial: { low: [15, 30], medium: [25, 40], high: [40, 60] },
      },
      wallColors: W('#e3d9c6:3,#c9c2b0:2,#b9c4cc:2,#e8dcc0:2,#9aa58f,#d8cdb8:2,#8d9aa5'),
      wallMaterials: W('brick:6,vinyl-siding:3,clapboard:2,half-timber,stucco'),
      [BRICKS]: W('#b08a6a:4,#a35f4a:3,#8a4a3a:3,#5f4a42:2,#c2a27e:2,#9a9390'),
      roofTypes: W('flat:5,gable:3,hip:2,cross-gable'), roofColors: W('#3a3d42:3,#5a5148:2,#6a6f73:2,#7a3028'),
      roofMaterials: W('asphalt-shingle:5,membrane:4,slate'),
      windowStyles: W('double-hung-1over1:6,picture:2,double-hung-6over6,casement'),
      trimColors: W('#ffffff:4,#2a2d33:2,#5a2f28,#e8dcc0'),
      treeSpecies: W('london-plane:4,maple:3,pin-oak:2,callery-pear:2,honey-locust'),
    },
    {
      id: 'nyc-manhattan-towers', name: 'NYC Manhattan Towers', color: '#8a8fa0',
      lots: {
        residential: { estate: [10, 30], low: [8, 30], medium: [12, 30], high: [30, 40] },
        commercial: { low: [8, 30], medium: [12, 32], high: [35, 45] },
        office: { low: [10, 30], medium: [25, 40], high: [45, 60] },
        industrial: { low: [12, 30], medium: [20, 35], high: [30, 45] },
      },
      wallColors: W('#c9c2b0:3,#a8a39a:2,#8a8378,#e3d9c6:2'),
      wallMaterials: W('stone:5,brick:4,glass:2,metal-panel'),
      [BRICKS]: W('#b08a6a:4,#9a9390:3,#8a4a3a:2,#c2a27e:2,#6b3a2e'),
      roofTypes: W('flat:9,parapet:2'), roofColors: W('#3a3d42:3,#4a4d52:2'),
      roofMaterials: W('membrane:9,slate'),
      windowStyles: W('double-hung-1over1:4,double-hung-2over2:2,curtain-wall:2,arched'),
      trimColors: W('#2a2d33:3,#c9c5bb:3,#3f4a3c'),
      treeSpecies: W('honey-locust:5,london-plane:3,ginkgo:2'),
    },
  );
  const NYB = (s) => F(s).map((f) => Object.assign(f, { biome: 'nyc-brownstone' }));
  const NYO = (s) => F(s).map((f) => Object.assign(f, { biome: 'nyc-outer-boroughs' }));
  const NYT = (s) => F(s).map((f) => Object.assign(f, { biome: 'nyc-manhattan-towers' }));
  const NYC_SHOPS = W('general:3,pizza:2,cleaners:2,takeout:2,salon:2,liquor,phones,nails,books');
  // (no minWidth: a row house is as wide as its lot, wall to wall with the next; flush: the whole
  // row on one building line, none set back a little more than the next)
  const ROW = { rowHouse: true, flush: true, cornice: true, driveway: 0, yardTrees: [0, 1], notch: 0, roofTypes: ['flat'], porchKinds: [['stoop', 1]], odds: { porch: 1, chimney: 0, dormers: 0 } };
  buildingTypes.push(
    // Brownstone & Prewar: row houses on stoops, the garden floor half down; tenements and prewar apartment houses
    T(Object.assign({ id: 'nyc-brownstone-row', name: 'Brownstone row house (NYC)', foundation: 1.5, areaway: true, streetWall: true, fills: NYB('residential/medium:4,residential/low:3'), floors: [4, 4], floorHeight: 3.3, setbacks: { front: 3.5, side: 0, rear: 10 }, maxWidth: 7.5, minDepth: 13, maxDepth: 15, windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['brownstone'] }, ROW)),
    T(Object.assign({ id: 'nyc-italianate-row', name: 'Italianate row house (NYC)', foundation: 1.5, areaway: true, streetWall: true, fills: NYB('residential/medium:2,residential/low:2'), floors: [3, 4], tallShare: 0.6, floorHeight: 3.3, setbacks: { front: 3.5, side: 0, rear: 10 }, maxWidth: 7.5, minDepth: 12, maxDepth: 14, windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['brownstone', 'brick'] }, ROW)),
    T(Object.assign({ id: 'nyc-neo-grec-row', name: 'Neo-Grec row house (NYC)', foundation: 1.5, areaway: true, streetWall: true, fills: NYB('residential/medium:2,residential/low:1'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.2, setbacks: { front: 3, side: 0, rear: 10 }, maxWidth: 7.5, minDepth: 12, maxDepth: 15, windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brownstone', 'brick'] }, ROW)),
    T(Object.assign({ id: 'nyc-mansion-row', name: 'Limestone mansion row (NYC)', foundation: 1.0, areaway: true, streetWall: true, grand: true, fills: NYB('residential/estate:3'), floors: [5, 5], floorHeight: 3.6, setbacks: { front: 2, side: 0, rear: 10 }, maxWidth: 10, minDepth: 15, maxDepth: 18, windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone'] }, ROW, { roofTypes: ['flat', 'mansard'], porchKinds: [['stoop', 2], ['door', 1]] })),
    T({ id: 'nyc-tenement', name: 'Tenement walk-up (NYC)', streetWall: true, cornice: true, flush: true, fills: NYB('residential/high:4,residential/medium:1'), floors: [5, 6], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 7, maxWidth: 14, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], yardTrees: [0, 0], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 0.8, chimney: 0, dormers: 0, fireEscape: 0.9, waterTower: 0.35 } }),
    T({ id: 'nyc-prewar-apartments', name: 'Prewar apartment house (NYC)', streetWall: true, court: 0.6, cornice: true, flush: true, bigLot: true, stepBack: true, fills: NYB('residential/high:3'), floors: [10, 15], floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 20, maxWidth: 30, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-6over6'], wallMaterials: ['brick', 'stone'], yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0, dormers: 0, waterTower: 0.85 } }),
    T({ id: 'nyc-corner-store', name: 'Store under a walk-up (NYC)', streetWall: true, character: 'shop', trades: NYC_SHOPS, flush: true, cornice: true, fills: NYB('commercial/low:4,commercial/medium:1'), floors: [4, 5], tallShare: 0.5, floorHeight: 3.1, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 6, maxWidth: 9, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick', 'brownstone'], odds: { fireEscape: 0.7, waterTower: 0.2 } }),
    T({ id: 'nyc-shop-row', name: 'Shops under apartments (NYC)', streetWall: true, character: 'shop', trades: NYC_SHOPS, unitWidth: 6, flush: true, cornice: true, fills: NYB('commercial/medium:4,commercial/low:1'), floors: [4, 6], tallShare: 0.4, floorHeight: 3.1, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 9, maxWidth: 16, minDepth: 15, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], odds: { fireEscape: 0.8, waterTower: 0.3 } }),
    T({ id: 'nyc-department-store', name: 'Department store block (NYC)', streetWall: true, character: 'shop', trades: W('general'), unitWidth: 9, flush: true, cornice: true, fills: NYB('commercial/high:3'), floors: [6, 8], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 24, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone', 'brick'], odds: { waterTower: 0.5 } }),
    T({ id: 'nyc-loft', name: 'Loft building (NYC)', streetWall: true, character: 'office', flush: true, cornice: true, fills: NYB('office/low:3,office/medium:3,office/high:1'), floors: [6, 10], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 10, maxWidth: 28, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'industrial-grid'], wallMaterials: ['brick'], odds: { fireEscape: 0.5, waterTower: 0.6 } }),
    T({ id: 'nyc-prewar-office', name: 'Prewar office building (NYC)', streetWall: true, character: 'office', flush: true, cornice: true, stepBack: true, fills: NYB('office/high:3'), floors: [10, 16], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 24, maxWidth: 36, minDepth: 20, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'brick'], odds: { waterTower: 0.5 } }),
    T({ id: 'nyc-garage', name: 'Garage and body shop (NYC)', streetWall: true, character: 'workshop', flush: true, fills: NYB('industrial/low:3'), floors: [1, 2], tallShare: 0.4, floorHeight: 4.6, setbacks: { front: 0, side: 0, rear: 3 }, driveway: 0, minWidth: 10, maxWidth: 14, minDepth: 18, maxDepth: 26, roofTypes: ['flat', 'parapet'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'nyc-warehouse', name: 'Brick warehouse (NYC)', streetWall: true, character: 'warehouse', flush: true, fills: NYB('industrial/medium:3,industrial/low:1'), floors: [3, 5], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 20, maxDepth: 28, roofTypes: ['flat', 'parapet'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'], odds: { fireEscape: 0.3, waterTower: 0.3 } }),
    T({ id: 'nyc-factory-loft', name: 'Factory loft (NYC)', streetWall: true, character: 'factory', flush: true, fills: NYB('industrial/high:3'), floors: [5, 8], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 44, minDepth: 26, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'], odds: { fireEscape: 0.4, waterTower: 0.7 } }),

    // Outer Boroughs: frame houses with drives, brick rows and pairs, six-storey apartment houses, shop rows on the avenues
    T({ id: 'nyo-tudor-house', name: 'Tudor house (NYC)', grand: true, fills: NYO('residential/estate:3'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 7, side: 3, rear: 9 }, driveway: 3.2, minWidth: 10, maxWidth: 14, minDepth: 9, maxDepth: 12, roofTypes: ['cross-gable', 'gable'], windowStyles: ['casement', 'double-hung-6over6'], wallMaterials: ['half-timber', 'brick', 'stucco'], yardTrees: [1, 3], notch: 0.4, odds: { porch: 0.3, chimney: 0.9, dormers: 0.3 }, porchKinds: [['stoop', 2], ['door', 1]] }),
    T({ id: 'nyo-frame-house', name: 'Frame house (NYC)', fills: NYO('residential/low:5,residential/estate:1'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4, side: 1.2, rear: 8 }, driveway: 2.8, minWidth: 6.5, maxWidth: 8.5, minDepth: 11, maxDepth: 14, roofTypes: ['gable', 'hip', 'flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['vinyl-siding', 'clapboard', 'shingle'], yardTrees: [0, 1], notch: 0.2, odds: { porch: 0.85, chimney: 0.2, dormers: 0.2 }, porchKinds: [['full', 3], ['stoop', 2], ['door', 1]] }),
    T(Object.assign({ id: 'nyo-brick-row', name: 'Attached brick row house (NYC)', streetWall: true, fills: NYO('residential/medium:3,residential/low:1'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4, side: 0, rear: 9 }, maxWidth: 6.5, minDepth: 11, maxDepth: 13, windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['brick'] }, ROW, { porchKinds: [['stoop', 3], ['door', 1]] })),
    // a postwar row with its garage under the living floors (garageUnder: the garage door at the
    // partner's end, a shared apron to the street, the stoop at the other end up to the raised floor)
    T(Object.assign({ id: 'nyo-garage-row', name: 'Garage-under row house (NYC)', streetWall: true, garageUnder: true, foundation: 1.4, fills: NYO('residential/medium:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 5.8, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 11, maxDepth: 13, windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick'] }, ROW, { cornice: true })),
    // semi-detached pairs (semi: built against its partner's wall, the driveway down the other side,
    // the front door at the outer end), brick or siding, some with Tudor gables
    T({ id: 'nyo-semi-detached', name: 'Semi-detached house (NYC)', semi: true, fills: NYO('residential/low:4'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4.5, side: 0, rear: 9 }, driveway: 2.8, minWidth: 6, maxWidth: 7.5, minDepth: 10, maxDepth: 13, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick', 'brick', 'vinyl-siding', 'half-timber'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.9, chimney: 0.3, dormers: 0 }, porchKinds: [['stoop', 3], ['door', 1]] }),
    T(Object.assign({ id: 'nyo-tudor-row', name: 'Tudor row house (NYC)', streetWall: true, fills: NYO('residential/medium:2'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4.5, side: 0, rear: 9 }, maxWidth: 7, minDepth: 11, maxDepth: 13, windowStyles: ['casement', 'double-hung-6over6'], wallMaterials: ['brick', 'half-timber'] }, ROW, { cornice: false, roofTypes: ['gable', 'cross-gable'] })),
    T({ id: 'nyo-apartment-house', name: 'Six-storey apartment house (NYC)', cornice: true, flush: true, fills: NYO('residential/high:4'), floors: [6, 6], floorHeight: 3.0, setbacks: { front: 1.5, side: 0, rear: 8 }, driveway: 0, minWidth: 22, maxWidth: 32, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0.7, chimney: 0, dormers: 0, fireEscape: 0.6, waterTower: 0.5 } }),
    T({ id: 'nyo-garden-apartments', name: 'Garden apartments (NYC)', cornice: true, fills: NYO('residential/high:2'), floors: [4, 4], floorHeight: 3.0, setbacks: { front: 5, side: 2, rear: 8 }, driveway: 0, minWidth: 22, maxWidth: 30, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'hip'], windowStyles: ['casement', 'double-hung-6over6'], wallMaterials: ['brick'], yardTrees: [2, 4], notch: 0.5, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0, dormers: 0 } }),
    T({ id: 'nyo-taxpayer', name: 'Taxpayer row of shops (NYC)', streetWall: true, character: 'shop', trades: NYC_SHOPS, unitWidth: 6, flush: true, cornice: true, fills: NYO('commercial/low:4,commercial/medium:2'), floors: [1, 2], tallShare: 0.4, floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'stucco'] }),
    T({ id: 'nyo-diner', name: 'Diner (NYC)', character: 'restaurant', fills: NYO('commercial/low:1,commercial/medium:1'), minLot: [18, 24], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 6, side: 2, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 7, maxDepth: 10, roofTypes: ['flat'], windowStyles: ['picture'], wallMaterials: ['metal-panel', 'stucco'] }),
    T({ id: 'nyo-avenue-block', name: 'Avenue shops and apartments (NYC)', streetWall: true, character: 'shop', trades: NYC_SHOPS, unitWidth: 6.5, flush: true, cornice: true, fills: NYO('commercial/medium:3,commercial/high:4'), floors: [2, 4], tallShare: 0.5, floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 9, maxWidth: 30, minDepth: 14, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'nyo-medical-office', name: 'Medical office in a house (NYC)', character: 'office', fills: NYO('office/low:4,office/medium:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 4, side: 1.5, rear: 8 }, driveway: 3, minWidth: 8, maxWidth: 11, minDepth: 11, maxDepth: 14, roofTypes: ['gable', 'hip', 'flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'vinyl-siding', 'stucco'], odds: { porch: 0.4 }, porchKinds: [['stoop', 2], ['door', 1]] }),
    T({ id: 'nyo-professional', name: 'Professional building (NYC)', character: 'office', flush: true, cornice: true, fills: NYO('office/medium:3,office/high:2'), floors: [3, 5], floorHeight: 3.5, setbacks: { front: 1, side: 0, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'ribbon'], wallMaterials: ['brick', 'stone'] }),
    T({ id: 'nyo-office-block', name: 'Borough office block (NYC)', streetWall: true, character: 'office', flush: true, cornice: true, fills: NYO('office/high:3'), floors: [6, 9], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 30, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'ribbon'], wallMaterials: ['brick', 'stone'], odds: { waterTower: 0.3 } }),
    T({ id: 'nyo-auto-repair', name: 'Auto repair row (NYC)', character: 'workshop', fills: NYO('industrial/low:4'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 4, side: 0, rear: 4 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['brick', 'painted-brick', 'stucco'] }),
    T({ id: 'nyo-wholesale', name: 'Wholesale warehouse (NYC)', character: 'warehouse', fills: NYO('industrial/medium:3,industrial/low:1'), floors: [1, 2], tallShare: 0.4, floorHeight: 5.5, setbacks: { front: 6, side: 2, rear: 4 }, minWidth: 18, maxWidth: 34, minDepth: 18, maxDepth: 30, roofTypes: ['flat', 'parapet'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['brick', 'concrete'] }),
    T({ id: 'nyo-bus-depot', name: 'Bus depot (NYC)', character: 'warehouse', fills: NYO('industrial/high:2'), floors: [1, 1], floorHeight: 8, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 30, maxWidth: 60, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'] }),
    T({ id: 'nyo-factory', name: 'Borough factory (NYC)', character: 'factory', fills: NYO('industrial/high:3,industrial/medium:1'), floors: [3, 5], floorHeight: 4.6, setbacks: { front: 4, side: 3, rear: 8 }, minWidth: 28, maxWidth: 60, minDepth: 24, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'], odds: { fireEscape: 0.2, waterTower: 0.4 } }),

    // Manhattan Towers: cast-iron lofts, setback towers, Art Deco crowns, postwar slabs on plazas
    T({ id: 'nyt-cast-iron-store', name: 'Cast-iron loft store (NYC)', streetWall: true, castIron: true, character: 'shop', trades: W('gallery:3,books:2,general:2,outfitter'), unitWidth: 7.5, flush: true, cornice: true, fills: NYT('commercial/low:4,commercial/medium:3'), floors: [5, 6], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 7.5, maxWidth: 24, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['stone', 'painted-brick'], odds: { fireEscape: 0.4, waterTower: 0.4 } }),
    T({ id: 'nyt-department-store', name: 'Midtown department store (NYC)', streetWall: true, character: 'shop', trades: W('general'), unitWidth: 10, flush: true, cornice: true, fills: NYT('commercial/high:3'), floors: [8, 12], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 30, maxWidth: 44, minDepth: 28, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone', 'brick'], odds: { waterTower: 0.5 } }),
    T({ id: 'nyt-hotel', name: 'Grand hotel tower (NYC)', streetWall: true, character: 'hotel', flush: true, cornice: true, stepBack: true, fills: NYT('commercial/high:2'), floors: [16, 26], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 28, maxWidth: 40, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'brick'], odds: { waterTower: 0.4 } }),
    T({ id: 'nyt-cast-iron-loft', name: 'Cast-iron loft (NYC)', streetWall: true, castIron: true, character: 'office', flush: true, cornice: true, fills: NYT('office/low:4,industrial/low:2,industrial/medium:1'), floors: [5, 7], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 8, maxWidth: 26, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['stone', 'painted-brick'], odds: { fireEscape: 0.6, waterTower: 0.6 } }),
    T({ id: 'nyt-setback-tower', name: 'Setback office tower (NYC)', streetWall: true, character: 'office', flush: true, cornice: true, stepBack: true, tiers: [[0.5, 3], [0.7, 3], [0.86, 2.5]], fills: NYT('office/medium:4,office/high:2'), floors: [14, 26], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 22, maxWidth: 40, minDepth: 22, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'stone'], odds: { waterTower: 0.3 } }),
    T({ id: 'nyt-deco-tower', name: 'Art Deco tower (NYC)', streetWall: true, character: 'office', flush: true, cornice: true, stepBack: true, tiers: [[0.3, 3], [0.55, 3.5], [0.75, 3], [0.88, 2.5]], fills: NYT('office/high:4'), floors: [30, 60], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 34, maxWidth: 55, minDepth: 30, maxDepth: 48, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'brick'], odds: { decoCrown: 0.9 } }),
    T({ id: 'nyt-postwar-slab', name: 'Postwar office slab on a plaza (NYC)', character: 'office', fills: NYT('office/high:2,office/medium:1'), floors: [22, 40], floorHeight: 3.9, setbacks: { front: 14, side: 6, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 46, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'metal-panel'] }),
    T({ id: 'nyt-walkup', name: 'Downtown walk-up (NYC)', streetWall: true, cornice: true, flush: true, fills: NYT('residential/low:3,residential/estate:1,residential/medium:1'), floors: [4, 6], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], yardTrees: [0, 0], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 0.8, chimney: 0, dormers: 0, fireEscape: 0.9, waterTower: 0.3 } }),
    T({ id: 'nyt-prewar-apartments', name: 'Prewar apartment house (Manhattan)', streetWall: true, court: 0.6, cornice: true, flush: true, stepBack: true, fills: NYT('residential/medium:3'), floors: [10, 16], floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 12, maxWidth: 26, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-6over6'], wallMaterials: ['brick', 'stone'], yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0, dormers: 0, waterTower: 0.85 } }),
    T({ id: 'nyt-apartment-tower', name: 'Apartment tower (NYC)', streetWall: true, cornice: true, flush: true, stepBack: true, fills: NYT('residential/high:3'), floors: [20, 34], floorHeight: 3.1, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'stone'], yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0.5, chimney: 0, dormers: 0, waterTower: 0.4 } }),
    T({ id: 'nyt-garage', name: 'Parking garage (Manhattan)', streetWall: true, character: 'garage', flush: true, fills: NYT('industrial/medium:1,industrial/high:1'), floors: [4, 6], floorHeight: 3.1, setbacks: { front: 0, side: 0, rear: 2 }, driveway: 0, minWidth: 20, maxWidth: 34, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['brick', 'concrete'] }),
    T({ id: 'nyt-printing-plant', name: 'Printing plant (NYC)', streetWall: true, character: 'factory', flush: true, fills: NYT('industrial/high:3'), floors: [6, 10], floorHeight: 4.6, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 28, maxWidth: 44, minDepth: 26, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'], odds: { fireEscape: 0.3, waterTower: 0.6 } }),
  );
  // ---- Jackson Hole, Wyoming (JACKSON_HOLE_PLAN.md) ------------------------------------------
  // Jackson Town: the Town Square's Western main streets (false-fronted stores wall to wall under
  // covered boardwalks, log and board-and-batten, steep standing-seam roofs), East Jackson's log
  // cabins and the employee housing along the highway. Low everywhere: the town holds it down.
  biomes.push({
    id: 'jh-town', name: 'Jackson Town', color: '#8a6a4a',
    lots: {
      residential: { estate: [30, 50], low: [15, 45], medium: [15, 40], high: [30, 45] },
      commercial: { low: [9, 30], medium: [9, 30], high: [40, 50] },
      office: { low: [15, 40], medium: [18, 40], high: [24, 40] },
      industrial: { low: [20, 40], medium: [30, 45], high: [40, 60] },
    },
    wallColors: W('#8a6a4a:3,#a08262:2,#6e4f3a:2,#7a4a38:2,#8c8a80:2,#c2b59b'),
    wallMaterials: W('board-and-batten:4,log:3,wood-siding:3,fieldstone,brick'),
    [BRICKS]: W('#8a4a3a:3,#7a3f33:2,#a35f4a'),
    roofTypes: W('gable:6,cross-gable:2,shed'), roofColors: W('#3f5a48:3,#7a4a38:2,#3a3d42:2,#5a5148:2'),
    roofMaterials: W('standing-seam-metal:7,asphalt-shingle:2,wood-shake'),
    windowStyles: W('double-hung-1over1:3,double-hung-2over2:3,casement:2,picture'),
    trimColors: W('#4a3a2c:3,#5a2f28:2,#2f4a3a:2,#8a6a4a:2'),
    treeSpecies: W('blue-spruce:3,narrowleaf-cottonwood:3,quaking-aspen:3,lodgepole-pine:1'),
  });
  const JHT = (s) => F(s).map((f) => Object.assign(f, { biome: 'jh-town' }));
  const JH_SHOPS = W('gallery:4,outfitter:4,general:2,gifts:3,books,icecream');
  // a Western store (falseFront: the street wall carried up square past the gable; a covered
  // boardwalk across its front, wall to wall with the next store's)
  const WEST = { streetWall: true, flush: true, falseFront: true, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['boardwalk', 1]] };
  buildingTypes.push(
    T({ id: 'jht-log-cabin', name: 'Log cabin (Jackson)', fills: JHT('residential/low:4'), floors: [1, 2], tallShare: 0.35, floorHeight: 2.9, setbacks: { front: 6, side: 2.5, rear: 8 }, driveway: 3, minWidth: 7, maxWidth: 10, minDepth: 7, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['log'], yardTrees: [1, 3], notch: 0.2, porchKinds: [['full', 3], ['door', 2]], odds: { porch: 0.8, chimney: 0.7, dormers: 0.2 } }),
    T({ id: 'jht-bungalow', name: 'Frame bungalow (Jackson)', fills: JHT('residential/low:3'), floors: [1, 1], floorHeight: 2.9, setbacks: { front: 6, side: 2.5, rear: 8 }, driveway: 3, minWidth: 8, maxWidth: 11, minDepth: 9, maxDepth: 12, roofTypes: ['gable', 'cross-gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['board-and-batten', 'wood-siding'], yardTrees: [1, 3], notch: 0.3, porchKinds: [['door', 3], ['full', 1]], odds: { porch: 0.6, chimney: 0.4 } }),
    T({ id: 'jht-mountain-house', name: 'Mountain house (Jackson)', fills: JHT('residential/medium:4,residential/estate:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 2.5, rear: 8 }, driveway: 3.2, minWidth: 9, maxWidth: 13, minDepth: 10, maxDepth: 13, roofTypes: ['gable', 'cross-gable'], windowStyles: ['casement', 'picture', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'wood-siding', 'log', 'fieldstone'], yardTrees: [1, 3], notch: 0.4, porchKinds: [['door', 2], ['full', 1]], odds: { porch: 0.6, chimney: 0.8, dormers: 0.3 } }),
    T({ id: 'jht-timber-estate', name: 'Timber and stone house (Jackson)', grand: true, fills: JHT('residential/estate:3'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 10, side: 5, rear: 12 }, driveway: 4, minWidth: 16, maxWidth: 24, minDepth: 11, maxDepth: 15, wings: 0.7, roofTypes: ['cross-gable', 'gable'], windowStyles: ['picture', 'casement'], wallMaterials: ['log', 'board-and-batten', 'fieldstone'], yardTrees: [3, 6], notch: 0.5, porchKinds: [['full', 2], ['door', 1]], odds: { porch: 0.7, chimney: 0.95 } }),
    T({ id: 'jht-employee-housing', name: 'Employee housing (Jackson)', fills: JHT('residential/high:4'), floors: [3, 4], tallShare: 0.5, floorHeight: 2.9, setbacks: { front: 6, side: 4, rear: 8 }, driveway: 0, minWidth: 20, maxWidth: 32, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'shed'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'board-and-batten', 'corrugated-metal'], yardTrees: [1, 3], notch: 0.3, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0 } }),
    T(Object.assign({ id: 'jht-false-front', name: 'False-front store (Jackson)', character: 'shop', trades: JH_SHOPS, fills: JHT('commercial/low:5,commercial/medium:3'), floors: [1, 2], tallShare: 0.45, floorHeight: 3.6, setbacks: { front: 3, side: 0, rear: 6 }, minWidth: 7, maxWidth: 13, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'wood-siding', 'log'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, WEST)),
    T(Object.assign({ id: 'jht-western-block', name: 'Western business block (Jackson)', character: 'shop', trades: JH_SHOPS, unitWidth: 7, cornice: true, fills: JHT('commercial/medium:3,commercial/high:1'), floors: [2, 3], tallShare: 0.35, floorHeight: 3.5, setbacks: { front: 3, side: 0, rear: 6 }, minWidth: 14, maxWidth: 28, minDepth: 15, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick', 'log', 'fieldstone', 'board-and-batten'], odds: { porch: 1, chimney: 0, dormers: 0 } }, WEST, { falseFront: false })),
    T(Object.assign({ id: 'jht-saloon', name: 'Saloon (Jackson)', character: 'restaurant', fills: JHT('commercial/medium:1,commercial/low:1'), floors: [2, 2], floorHeight: 3.7, setbacks: { front: 3, side: 0, rear: 6 }, minWidth: 12, maxWidth: 18, minDepth: 16, maxDepth: 22, roofTypes: ['gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['log', 'board-and-batten'], odds: { porch: 1, chimney: 0.6, dormers: 0 } }, WEST)),
    T({ id: 'jht-lodge-hotel', name: 'Lodge hotel (Jackson)', character: 'hotel', fills: JHT('commercial/high:3'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.2, setbacks: { front: 5, side: 3, rear: 8 }, driveway: 4, minWidth: 28, maxWidth: 46, minDepth: 14, maxDepth: 20, wings: 0.6, roofTypes: ['cross-gable', 'gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['log', 'board-and-batten', 'fieldstone'], yardTrees: [1, 3], notch: 0.5, porchKinds: [['full', 1]], odds: { porch: 0.8, chimney: 0.9, dormers: 0.5 } }),
    T({ id: 'jht-motel', name: 'Western motel (Jackson)', character: 'hotel', fills: JHT('commercial/medium:1,commercial/high:1'), minLot: [30, 36], floors: [2, 2], floorHeight: 2.9, setbacks: { front: 12, side: 3, rear: 4 }, driveway: 4, minWidth: 22, maxWidth: 40, minDepth: 11, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['log', 'board-and-batten', 'wood-siding'] }),
    T({ id: 'jht-timber-office', name: 'Timber and stone office (Jackson)', character: 'office', fills: JHT('office/medium:4,office/high:2,office/low:2'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 4, side: 2, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 12, maxDepth: 18, roofTypes: ['gable', 'cross-gable'], windowStyles: ['casement', 'picture', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'fieldstone', 'log', 'wood-siding'], yardTrees: [0, 2] }),
    T({ id: 'jht-log-office', name: 'Office in a log house (Jackson)', character: 'office', fills: JHT('office/low:4'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 5, side: 2.5, rear: 7 }, driveway: 3, minWidth: 8, maxWidth: 12, minDepth: 8, maxDepth: 11, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['log'], yardTrees: [1, 2], porchKinds: [['full', 2], ['door', 1]], odds: { porch: 0.8, chimney: 0.6 } }),
    T({ id: 'jht-metal-shop', name: 'Metal shop and garage (Jackson)', character: 'workshop', fills: JHT('industrial/low:4,industrial/medium:2'), floors: [1, 1], floorHeight: 5, setbacks: { front: 6, side: 3, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 20, minDepth: 12, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel', 'board-and-batten'] }),
    T({ id: 'jht-lumber-yard', name: 'Lumber yard shed (Jackson)', character: 'warehouse', fills: JHT('industrial/medium:3,industrial/high:3'), floors: [1, 1], floorHeight: 6, setbacks: { front: 8, side: 4, rear: 4 }, minWidth: 20, maxWidth: 40, minDepth: 14, maxDepth: 24, roofTypes: ['gable', 'shed'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'board-and-batten'] }),
    // the taller end of town: workforce apartment blocks of four storeys, the resort hotels at the
    // foot of the town ski hill, three- and four-storey office blocks on the main streets
    T({ id: 'jht-workforce-block', name: 'Workforce apartment block (Jackson)', fills: JHT('residential/high:3'), floors: [4, 4], floorHeight: 2.95, setbacks: { front: 5, side: 4, rear: 8 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 14, maxDepth: 18, stoneBase: 1, roofTypes: ['gable', 'shed'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'wood-siding', 'metal-panel'], yardTrees: [1, 3], notch: 0.4, porchKinds: [['door', 1]], odds: { porch: 0.5, chimney: 0, balconies: 0.9 } }),
    T({ id: 'jht-resort-hotel', name: 'Resort hotel (Jackson)', character: 'hotel', fills: JHT('commercial/high:2'), floors: [4, 5], floorHeight: 3.2, setbacks: { front: 6, side: 4, rear: 8 }, driveway: 4, minWidth: 30, maxWidth: 46, minDepth: 16, maxDepth: 22, wings: 0.6, notch: 0.4, stoneBase: 1, deepEaves: true, roofTypes: ['cross-gable', 'gable'], windowStyles: ['casement', 'picture'], wallMaterials: ['wood-siding', 'board-and-batten', 'log'], yardTrees: [1, 3], odds: { chimney: 0.7, balconies: 0.9 } }),
    T({ id: 'jht-office-block', name: 'Brick and timber office block (Jackson)', character: 'office', fills: JHT('office/high:3,office/medium:1'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.5, setbacks: { front: 3, side: 2, rear: 6 }, driveway: 0, minWidth: 16, maxWidth: 30, minDepth: 14, maxDepth: 20, stoneBase: 1, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-1over1', 'casement', 'picture'], wallMaterials: ['brick', 'board-and-batten', 'wood-siding'], yardTrees: [0, 2], odds: { balconies: 0.2 } }),
  );
  // Valley Ranch & Homestead: the open valley between the town and the mountains. Homestead cabins
  // and mountain-modern estates set far back on big lots; ranches and dude ranches as farms (low
  // industrial land, joined runs of lots: log house or lodge, log barn with lean-tos, guest
  // cabins, hay meadows and sagebrush pasture inside buck-and-rail); a trading post, a café, gas
  // and feed by the road; equipment yards and metal barns.
  biomes.push({
    id: 'jh-valley', name: 'Valley Ranch & Homestead', color: '#9a9a6a',
    lots: {
      residential: { estate: [60, 90], low: [40, 70], medium: [25, 45], high: [30, 45] },
      commercial: { low: [25, 40], medium: [30, 45], high: [40, 60] },
      office: { low: [20, 40], medium: [25, 40], high: [30, 45] },
      industrial: { low: [40, 60], medium: [40, 60], high: [50, 70] },
    },
    wallColors: W('#8a6a4a:3,#a08262:2,#6e5a48:2,#8a7a66:2,#7a4a38'),
    wallMaterials: W('log:4,board-and-batten:4,wood-siding:2,fieldstone'),
    [BRICKS]: W('#8a4a3a:2,#7a3f33'),
    roofTypes: W('gable:6,cross-gable:2,shed'), roofColors: W('#3f5a48:3,#7a4a38:3,#6f7477:2,#5a5148:2'),
    roofMaterials: W('standing-seam-metal:7,wood-shake:2,asphalt-shingle'),
    windowStyles: W('double-hung-1over1:3,casement:2,picture:2'),
    trimColors: W('#4a3a2c:4,#5a2f28:2,#2f4a3a'),
    treeSpecies: W('narrowleaf-cottonwood:3,quaking-aspen:3,willow:2,lodgepole-pine:1,douglas-fir:1'),
    shrubSpecies: W('sagebrush:6,willow:1'),
  });
  const JHV = (s) => F(s).map((f) => Object.assign(f, { biome: 'jh-valley' }));
  buildingTypes.push(
    T({ id: 'jhv-homestead', name: 'Homestead cabin (Valley)', fills: JHV('residential/low:4'), floors: [1, 2], tallShare: 0.3, floorHeight: 2.9, setbacks: { front: 18, side: 8, rear: 12 }, driveway: 3, minWidth: 7, maxWidth: 11, minDepth: 7, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['log'], yardTrees: [0, 2], notch: 0.3, porchKinds: [['full', 2], ['door', 1]], odds: { porch: 0.7, chimney: 0.8 } }),
    T({ id: 'jhv-ranch-house', name: 'Ranch house (Valley)', fills: JHV('residential/low:2,residential/medium:4'), floors: [1, 1], floorHeight: 2.9, setbacks: { front: 12, side: 5, rear: 10 }, driveway: 3.2, minWidth: 12, maxWidth: 18, minDepth: 8, maxDepth: 11, roofTypes: ['gable', 'cross-gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'log', 'wood-siding'], yardTrees: [1, 3], notch: 0.5, porchKinds: [['full', 1], ['door', 2]], odds: { porch: 0.5, chimney: 0.6 } }),
    T({ id: 'jhv-mountain-modern', name: 'Mountain-modern estate (Valley)', grand: true, fills: JHV('residential/estate:4'), floors: [1, 2], tallShare: 0.6, floorHeight: 3.4, setbacks: { front: 30, side: 10, rear: 15 }, driveway: 4, minWidth: 22, maxWidth: 34, minDepth: 12, maxDepth: 18, wings: 0.9, roofTypes: ['cross-gable', 'gable', 'shed'], windowStyles: ['picture', 'curtain-wall'], wallMaterials: ['fieldstone', 'board-and-batten', 'log'], yardTrees: [2, 5], notch: 0.7, porchKinds: [['door', 1]], odds: { porch: 0.5, chimney: 0.95 } }),
    T({ id: 'jhv-wilson-apartments', name: 'Village apartments (Valley)', fills: JHV('residential/high:4'), floors: [2, 3], tallShare: 0.5, floorHeight: 2.9, setbacks: { front: 8, side: 4, rear: 8 }, driveway: 0, minWidth: 18, maxWidth: 28, minDepth: 11, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['wood-siding', 'board-and-batten'], yardTrees: [1, 3], porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0 } }),
    T({ id: 'jhv-trading-post', name: 'Trading post (Valley)', character: 'shop', trades: W('general:3,outfitter:2,gifts'), falseFront: true, fills: JHV('commercial/low:4,commercial/medium:2'), floors: [1, 2], tallShare: 0.4, floorHeight: 3.6, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['log', 'board-and-batten'], porchKinds: [['boardwalk', 1]], odds: { porch: 1, chimney: 0.5 } }),
    T({ id: 'jhv-cafe', name: 'Roadside café (Valley)', character: 'restaurant', fills: JHV('commercial/low:2,commercial/medium:2'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 14, side: 4, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 10, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['log', 'board-and-batten'], porchKinds: [['full', 1]], odds: { porch: 0.8, chimney: 0.4 } }),
    T({ id: 'jhv-gas-feed', name: 'Gas and feed (Valley)', character: 'gas', roadside: true, fills: JHV('commercial/low:1,industrial/low:2'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 14, side: 4, rear: 5 }, maxWidth: 14, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'storefront'], wallMaterials: ['board-and-batten', 'log'] }),
    T({ id: 'jhv-feed-store', name: 'Feed and tack store (Valley)', character: 'shop', trades: W('general'), roadside: true, fills: JHV('industrial/low:2,commercial/medium:1'), floors: [1, 1], floorHeight: 4.2, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 12, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['small-punched', 'double-hung-2over2'], wallMaterials: ['board-and-batten', 'corrugated-metal'], porchKinds: [['full', 1]], odds: { porch: 0.8 } }),
    T({ id: 'jhv-guest-lodge', name: 'Guest lodge (Valley)', character: 'hotel', fills: JHV('commercial/high:3,commercial/medium:1'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.1, setbacks: { front: 14, side: 5, rear: 10 }, driveway: 4, minWidth: 24, maxWidth: 40, minDepth: 12, maxDepth: 18, wings: 0.6, roofTypes: ['cross-gable', 'gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['log', 'fieldstone'], yardTrees: [2, 4], notch: 0.5, porchKinds: [['full', 1]], odds: { porch: 0.9, chimney: 0.95 } }),
    T({ id: 'jhv-log-office', name: 'Office in a log house (Valley)', character: 'office', fills: JHV('office/low:4,office/medium:3,office/high:2'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 10, side: 4, rear: 8 }, driveway: 3, minWidth: 9, maxWidth: 16, minDepth: 9, maxDepth: 13, roofTypes: ['gable', 'cross-gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['log', 'board-and-batten'], yardTrees: [1, 3], porchKinds: [['full', 2], ['door', 1]], odds: { porch: 0.7, chimney: 0.6 } }),
    // ranches (B.RANCHES; buildings.js farmstead, furniture.js farmyard): by the road a pole hay shed
    // or a dude ranch's office cabin; the house or lodge, the barn and the cabins out to one side
    T({ id: 'jhv-ranch', name: 'Cattle ranch (Valley)', character: 'ranch', inland: true, fills: JHV('industrial/low:5'), floors: [1, 1], floorHeight: 5.5, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 12, maxWidth: 16, minDepth: 8, maxDepth: 11, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['board-and-batten', 'log'], wallColors: ['#7a5a3c', '#6e5a48', '#8a7a66'] }),
    T({ id: 'jhv-dude-ranch', name: 'Dude ranch (Valley)', character: 'duderanch', inland: true, fills: JHV('industrial/low:3'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 6, maxDepth: 8, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['log'], wallColors: ['#7a5a3c', '#8f6a45', '#6e4f3a'] }),
    T({ id: 'jhv-equipment-yard', name: 'Ranch equipment yard (Valley)', character: 'workshop', fills: JHV('industrial/medium:4,industrial/high:1'), floors: [1, 1], floorHeight: 5.5, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 12, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'jhv-metal-barn', name: 'Metal barn (Valley)', character: 'warehouse', fills: JHV('industrial/high:4,industrial/medium:2'), floors: [1, 1], floorHeight: 6.5, setbacks: { front: 12, side: 5, rear: 6 }, minWidth: 20, maxWidth: 40, minDepth: 16, maxDepth: 28, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
  );
  // Teton Village: the ski base village. Hotels and condo lodges packed round the plaza at the foot
  // of the lifts, chalets and big timber homes up the slope. A stone base a storey or two high under
  // cedar and timber (type.stoneBase), deep eaves on heavy brackets (type.deepEaves), balconies on
  // every upper floor (odds.balconies). Lodgepole, spruce and subalpine fir, aspen in clumps.
  biomes.push({
    id: 'jh-village', name: 'Teton Village', color: '#5f6f5a',
    lots: {
      residential: { estate: [60, 80], low: [25, 40], medium: [8, 30], high: [40, 50] },
      commercial: { low: [12, 30], medium: [30, 45], high: [50, 70] },
      office: { low: [20, 35], medium: [25, 40], high: [30, 45] },
      industrial: { low: [30, 45], medium: [40, 60], high: [50, 70] },
    },
    wallColors: W('#7a5f48:3,#8a6a4a:2,#6a5341:2,#a08262:2,#e8dcc0,#4a4d52'),
    wallMaterials: W('wood-siding:4,board-and-batten:3,log:2,stucco'),
    [BRICKS]: W('#8a4a3a'),
    roofTypes: W('gable:6,cross-gable:3'), roofColors: W('#3a3d42:4,#5a5148:2,#3f5a48:2,#7a4a38'),
    roofMaterials: W('standing-seam-metal:6,asphalt-shingle:2,wood-shake:2'),
    windowStyles: W('casement:3,picture:3,double-hung-1over1:2'),
    trimColors: W('#4a3a2c:4,#2a2d33:2,#5a2f28,#2f4a3a'),
    treeSpecies: W('lodgepole-pine:3,engelmann-spruce:3,subalpine-fir:3,quaking-aspen:2'),
    shrubSpecies: W('huckleberry:3,willow:2,sagebrush:1'),
  });
  const JTV = (s) => F(s).map((f) => Object.assign(f, { biome: 'jh-village' }));
  // a lodge's look: a stone base, cedar above, deep bracketed eaves
  const LODGE = { stoneBase: 1, deepEaves: true, roofTypes: ['gable', 'cross-gable'], windowStyles: ['casement', 'picture'], wallMaterials: ['wood-siding', 'board-and-batten', 'log'] };
  buildingTypes.push(
    T(Object.assign({ id: 'jtv-chalet', name: 'Chalet (Teton Village)', fills: JTV('residential/low:4,residential/estate:1'), floors: [2, 3], tallShare: 0.4, floorHeight: 2.9, setbacks: { front: 6, side: 3, rear: 8 }, driveway: 3.2, minWidth: 9, maxWidth: 13, minDepth: 10, maxDepth: 13, yardTrees: [2, 4], notch: 0.2, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0.8, balconies: 0.85 } }, LODGE, { roofTypes: ['gable'], wallMaterials: ['wood-siding', 'stucco', 'board-and-batten'] })),
    T(Object.assign({ id: 'jtv-mountain-home', name: 'Timber and stone mountain home (Teton Village)', grand: true, fills: JTV('residential/estate:4'), floors: [2, 2], floorHeight: 3.3, setbacks: { front: 12, side: 6, rear: 12 }, driveway: 4, minWidth: 18, maxWidth: 28, minDepth: 12, maxDepth: 16, wings: 0.8, yardTrees: [3, 6], notch: 0.6, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0.95, balconies: 0.5 } }, LODGE)),
    T(Object.assign({ id: 'jtv-townhomes', name: 'Ski-in townhome row (Teton Village)', streetWall: true, rowHouse: true, flush: true, fills: JTV('residential/medium:4'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 5, side: 0, rear: 8 }, driveway: 0, maxWidth: 8, minDepth: 12, maxDepth: 14, yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 0.8, chimney: 0.6, balconies: 0.8 } }, LODGE, { roofTypes: ['gable'] })),
    T(Object.assign({ id: 'jtv-condo-lodge', name: 'Condo lodge (Teton Village)', fills: JTV('residential/high:4'), floors: [4, 7], floorHeight: 3.0, setbacks: { front: 6, side: 4, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 14, maxDepth: 20, yardTrees: [1, 3], notch: 0.4, porchKinds: [['door', 1]], odds: { porch: 0.5, chimney: 0.5, balconies: 0.95 } }, LODGE)),
    T(Object.assign({ id: 'jtv-slopeside-hotel', name: 'Slopeside hotel (Teton Village)', character: 'hotel', fills: JTV('commercial/high:4,commercial/medium:1'), floors: [5, 8], floorHeight: 3.2, setbacks: { front: 6, side: 4, rear: 8 }, driveway: 4, minWidth: 34, maxWidth: 56, minDepth: 16, maxDepth: 22, wings: 0.6, notch: 0.4, odds: { chimney: 0.6, balconies: 0.95 } }, LODGE, { stoneBase: 2 })),
    T(Object.assign({ id: 'jtv-village-shops', name: 'Village shops and lodging (Teton Village)', character: 'shop', trades: W('outfitter:5,gallery:2,gifts:2,icecream'), unitWidth: 8, streetWall: true, flush: true, fills: JTV('commercial/low:4,commercial/medium:4'), floors: [2, 4], tallShare: 0.5, floorHeight: 3.3, setbacks: { front: 3, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 30, minDepth: 14, maxDepth: 20, odds: { chimney: 0.3, balconies: 0.7 } }, LODGE)),
    T(Object.assign({ id: 'jtv-timber-office', name: 'Timber office (Teton Village)', character: 'office', fills: JTV('office/low:4,office/medium:3,office/high:2'), floors: [2, 4], tallShare: 0.4, floorHeight: 3.3, setbacks: { front: 5, side: 3, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 12, maxDepth: 18, yardTrees: [1, 2], odds: { balconies: 0.3 } }, LODGE)),
    T({ id: 'jtv-operations', name: 'Resort operations building (Teton Village)', character: 'office', fills: JTV('office/high:2,office/medium:1'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.6, setbacks: { front: 6, side: 4, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 34, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['picture', 'small-punched'], wallMaterials: ['metal-panel', 'board-and-batten'], stoneBase: 1 }),
    T({ id: 'jtv-maintenance', name: 'Maintenance garage (Teton Village)', character: 'workshop', fills: JTV('industrial/low:4,industrial/medium:2'), floors: [1, 1], floorHeight: 6, setbacks: { front: 8, side: 4, rear: 4 }, driveway: 0, minWidth: 16, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'jtv-snowcat-barn', name: 'Snowcat barn (Teton Village)', character: 'warehouse', fills: JTV('industrial/medium:3,industrial/high:4'), floors: [1, 1], floorHeight: 7.5, setbacks: { front: 10, side: 5, rear: 6 }, minWidth: 24, maxWidth: 44, minDepth: 18, maxDepth: 30, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
  );
  const hotelBefore = { front: 8 };
  const commerceBefore = { 'corner-shop': 'commercial/low:3,commercial/medium:4', 'strip-retail': 'commercial/low:4,commercial/medium:1', 'gas-station': 'commercial/low:1', workshop: 'industrial/low:6,industrial/medium:1' };
  const industryBefore = { warehouseFills: 'industrial/low:5,industrial/medium:5,industrial/high:5' };
  const colonialBefore = { wallColors: '#7c2f2a,#d1b060,#e8dcc0,#f2efe6,#5f7a92,#8f9a7c,#8a9aa3,#6b5644,#4f5d48,#b8734f,#3d4347' };

  // What a building type is built as: it decides the pieces only that kind of building has (a
  // steeple, engine bays, a pump canopy...) and, here, the walls, roofs and windows that suit it.
  // Without this a shop or a fire station took the biome's house look: clapboard, gables, sash windows.
  const typeLooks = {"corner-shop":{"character":"shop","roofTypes":["flat","parapet","mansard"],"wallMaterials":["brick","painted-brick","brick-veneer","stucco","stone"],"windowStyles":["storefront","double-hung-2over2","double-hung-1over1","bay","double-hung-6over6"]},"strip-retail":{"character":"strip","roofTypes":["flat","parapet"],"wallMaterials":["stucco","brick-veneer","concrete","painted-brick"],"windowStyles":["storefront"]},"gas-station":{"character":"gas","roofTypes":["flat","parapet"],"wallMaterials":["metal-panel","stucco","concrete","brick-veneer"],"windowStyles":["storefront"]},"office-low-rise":{"character":"office","roofTypes":["flat","parapet"],"wallMaterials":["brick","concrete","glass","metal-panel","brick-veneer","stone"],"windowStyles":["ribbon","curtain-wall","small-punched"]},"office-tower":{"character":"office"},"warehouse":{"character":"warehouse","roofTypes":["flat","parapet","shed"],"wallMaterials":["metal-panel","corrugated-metal","concrete","brick"],"windowStyles":["industrial-grid","small-punched"]},"civic-school":{"character":"school","roofTypes":["flat","parapet","hip"],"wallMaterials":["brick","brick-veneer","concrete","painted-brick"],"windowStyles":["double-hung-2over2","casement","picture","ribbon"]},"civic-town-hall":{"character":"hall","roofTypes":["hip","mansard","gable"],"wallMaterials":["brick","stone","painted-brick","brick-veneer"],"windowStyles":["arched","double-hung-6over6","double-hung-2over2"]},"civic-church":{"character":"church","roofTypes":["gable"],"wallMaterials":["clapboard","brick","stone","shingle","fieldstone"],"windowStyles":["arched"]},"civic-fire-station":{"character":"firehouse","roofTypes":["flat","parapet","hip"],"wallMaterials":["brick","painted-brick","brick-veneer","concrete"],"windowStyles":["double-hung-2over2","double-hung-1over1","small-punched"]}};
  const typeLooksBefore = {"corner-shop":{"roofTypes":["flat","gable","mansard","parapet"],"wallMaterials":[],"windowStyles":["storefront","double-hung-2over2","double-hung-1over1","bay","double-hung-6over6"]},"strip-retail":{"roofTypes":["flat","parapet"],"wallMaterials":[],"windowStyles":["storefront"]},"gas-station":{"roofTypes":["flat","parapet"],"wallMaterials":[],"windowStyles":["storefront"]},"office-low-rise":{"roofTypes":["flat","hip","parapet"],"wallMaterials":[],"windowStyles":["ribbon","curtain-wall","small-punched"]},"warehouse":{"roofTypes":["flat","gable","shed","parapet"],"wallMaterials":["metal-panel","brick","concrete","corrugated-metal"],"windowStyles":["industrial-grid","small-punched"]},"civic-school":{"roofTypes":["flat","hip","gable","parapet","cross-gable"],"wallMaterials":[],"windowStyles":[]},"civic-town-hall":{"roofTypes":["hip","mansard","gable","cross-gable","pyramid"],"wallMaterials":[],"windowStyles":["arched","double-hung-6over6","double-hung-2over2"]},"civic-church":{"roofTypes":["gable","cross-gable"],"wallMaterials":[],"windowStyles":["arched"]},"civic-fire-station":{"roofTypes":["flat","hip","gable","parapet"],"wallMaterials":[],"windowStyles":[]}};
  // Give the looks to a list of building types. A list the map's owner has changed is left alone.
  const applyLooks = function (typeList) {
    for (const t of typeList || []) {
      const look = typeLooks[t.id], was = typeLooksBefore[t.id] || {};
      if (!look) continue;
      if (!t.character) t.character = look.character;
      for (const key of ['roofTypes', 'wallMaterials', 'windowStyles']) {
        if (!look[key]) continue;
        const cur = Array.isArray(t[key]) ? t[key] : [];
        if (cur.every((v) => (was[key] || []).includes(v))) t[key] = look[key].slice();
      }
    }
  };
  vocab.characters = [['', 'Nothing special'], ['shop', 'Shop with rooms above'], ['strip', 'Strip of shops'], ['gas', 'Gas station'], ['office', 'Office'], ['warehouse', 'Warehouse'], ['workshop', 'Workshop'], ['fishhouse', 'Lobster pound / bait shop / fish pier'], ['clubhouse', 'Golf clubhouse'], ['factory', 'Factory'], ['boatshop', 'Boat repair shop'], ['boatbuild', 'Boat builder'], ['boatyard', 'Boat storage yard'], ['orchard', 'Apple orchard'], ['pumpkins', 'Pumpkin patch'], ['treefarm', 'Christmas tree farm'], ['berries', 'Berry farm'], ['nursery', 'Plant nursery'], ['haybarn', 'Hay barn'], ['plaza', 'Strip plaza (anchored)'], ['mall', 'Enclosed mall'], ['apartments', 'Garden-apartment complex'], ['townhomes', 'Townhome community'], ['walkup', 'Walk-up apartments'], ['fastfood', 'Fast food'], ['donut', 'Coffee and donut shop'], ['convenience', 'Convenience store'], ['bank', 'Bank'], ['bankhall', 'Bank (walk-in, no drive-through)'], ['pharmacy', 'Pharmacy'], ['restaurant', 'Restaurant'], ['shack', 'Seafood shack / ice cream stand'], ['inn', 'Inn (a house with a sign)'], ['hotel', 'Hotel'], ['garage', 'Parking garage'], ['school', 'School'], ['hall', 'Town hall'], ['church', 'Church'], ['firehouse', 'Fire station'], ['police', 'Police station'], ['hospital', 'Hospital']];
  // Bare materials come in their own colours, not the biome's house paints.
  Object.assign(vocab.materialColors, {
    concrete: W('#b4b1aa:3,#a19e97:2,#c6c2b8:2,#8f8d88'),
    'metal-panel': W('#b9bec2:3,#9aa3aa:2,#d6d3c8:2,#7f8a8f,#5f7384,#c9c2ae'),
    'corrugated-metal': W('#a9afb3:3,#8f979c:2,#c4c0b2:2,#5f6f66,#7a4a40,#6f7f8f'),
    glass: W('#6f8fa3:3,#5d7f95:2,#7f9aa8,#4f6a7a'),
  });

  // ---- Boston (BOSTON_PACKS_PLAN.md) ---------------------------------------------------------
  // Boston Brick Rows: Beacon Hill's flat-front Federal rows, the South End's bowfront rows on high
  // stoops, the Back Bay's rows behind front gardens, apartment hotels; red brick, mansards in slate.
  // Boston Three-Deckers: the streetcar suburbs' three-family houses in close rows, porches stacked
  // up the front, brick squares of shops at the car stops. Boston Downtown & Waterfront: granite
  // blocks and wharf warehouses, the post-1872 brick rebuild, North End tenements, lofts and towers.
  // Ordinary buildings at true size; the plan's big single buildings are landmark designs.
  biomes.push(
    {
      id: 'bos-brick-rows', name: 'Boston Brick Rows', color: '#8a4a3a',
      lots: {
        residential: { estate: [12, 34], low: [7.6, 34], medium: [6.5, 27], high: [15, 34] },
        commercial: { low: [7.6, 27], medium: [8, 30], high: [24, 34] },
        office: { low: [7.6, 34], medium: [15, 34], high: [24, 36] },
        industrial: { low: [8, 20], medium: [15, 30], high: [30, 45] },
      },
      wallColors: W('#e3d9c6:2,#c9bfae:2,#8a8378'),
      wallMaterials: W('brick:9,brownstone:2,stone'),
      [BRICKS]: W('#8a4a3a:4,#7a3f33:4,#9a5440:2,#6b3a2e:2,#b08a6a'),
      roofTypes: W('mansard:5,flat:4,gable'), roofColors: W('#3a3d42:3,#4a4d52:2,#4f5d6b:2'),
      roofMaterials: W('slate:7,membrane:3'),
      windowStyles: W('double-hung-2over2:4,double-hung-6over6:3,arched:2,bay'),
      trimColors: W('#1f2226:4,#2f4a3a:2,#ffffff:2,#e8dcc0'),
      treeSpecies: W('honey-locust:4,callery-pear:2,linden:2,london-plane:2,elm,saucer-magnolia'),
      // gas lamps on cast-iron posts instead of wooden poles and wires, and brick sidewalks
      streetLamps: 'gas', sidewalks: 'brick',
    },
    {
      id: 'bos-three-deckers', name: 'Boston Three-Deckers', color: '#a9b89a',
      lots: {
        residential: { estate: [20, 40], low: [12, 30], medium: [12, 30], high: [30, 36] },
        commercial: { low: [9, 24], medium: [15, 28], high: [24, 32] },
        office: { low: [12, 30], medium: [18, 30], high: [24, 36] },
        industrial: { low: [15, 30], medium: [25, 40], high: [40, 60] },
      },
      wallColors: W('#f2efe6:3,#c9c9c2:3,#e8dfb0:2,#a9b89a:2,#8fa3b8:2,#c2b08a:2,#b8bdc0'),
      wallMaterials: W('clapboard:5,vinyl-siding:4,shingle:2,brick:2'),
      [BRICKS]: W('#8a4a3a:3,#a35f4a:2,#b08a6a:2,#7a3f33'),
      roofTypes: W('flat:6,gable:3,hip:2'), roofColors: W('#3a3d42:3,#5a5148:2,#6a6f73:2'),
      roofMaterials: W('membrane:5,asphalt-shingle:5'),
      windowStyles: W('double-hung-1over1:5,double-hung-2over2:3'),
      trimColors: W('#ffffff:6,#2a2d33,#e8dcc0'),
      treeSpecies: W('norway-maple:4,linden:2,honey-locust:2,callery-pear:2,maple'),
    },
    {
      id: 'bos-downtown', name: 'Boston Downtown & Waterfront', color: '#9a9390',
      lots: {
        residential: { estate: [20, 30], low: [7, 14], medium: [8, 20], high: [10, 22] },
        commercial: { low: [7, 16], medium: [15, 25], high: [30, 40] },
        office: { low: [12, 20], medium: [20, 30], high: [35, 45] },
        industrial: { low: [12, 30], medium: [12, 60], high: [35, 55] },
      },
      wallColors: W('#c9c2b0:3,#a8a39a:2,#e3d9c6:2'),
      wallMaterials: W('brick:5,granite:3,stone:2,brownstone'),
      [BRICKS]: W('#8a4a3a:4,#7a3f33:3,#b08a6a:2,#9a5440:2,#6b3a2e'),
      roofTypes: W('flat:8,mansard:2,gable'), roofColors: W('#3a3d42:3,#4a4d52:2,#4f6a5a'),
      roofMaterials: W('membrane:7,slate:2'),
      windowStyles: W('double-hung-2over2:3,double-hung-1over1:3,arched:2,industrial-grid:2,curtain-wall'),
      trimColors: W('#2a2d33:3,#2f4a3a:2,#c9c5bb:2,#5a2f28'),
      treeSpecies: W('honey-locust:3,linden:2,london-plane:2,zelkova:2'),
      streetLamps: 'acorn', sidewalks: 'brick',
    },
  );
  const BBR = (s) => F(s).map((f) => Object.assign(f, { biome: 'bos-brick-rows' }));
  const BTD = (s) => F(s).map((f) => Object.assign(f, { biome: 'bos-three-deckers' }));
  const BDT = (s) => F(s).map((f) => Object.assign(f, { biome: 'bos-downtown' }));
  const BOS_SHOPS = W('general:3,gallery:2,books:2,gifts:2,salon,liquor,cleaners');
  const DECKER_SHOPS = W('general:3,pizza:2,takeout:2,cleaners:2,liquor,salon,nails');
  const NORTH_END_SHOPS = W('pizza:3,takeout:2,general:2,icecream:2,seafood');
  // a Boston row: wall to wall, one building line, the cornice or mansard carried along the row
  const BROW = { rowHouse: true, flush: true, cornice: true, streetWall: true, driveway: 0, yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 1, chimney: 0.3, dormers: 0.7 } };
  buildingTypes.push(
    // Boston Brick Rows
    T(Object.assign({ id: 'bbr-back-bay-row', name: 'Back Bay row house (Boston)', bow: ['round', 'angled'], bowShare: 0.75, foundation: 1.0, fills: BBR('residential/low:4'), floors: [4, 5], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 6, side: 0, rear: 10 }, maxWidth: 8, minDepth: 14, maxDepth: 17, roofTypes: ['mansard', 'flat'], windowStyles: ['double-hung-2over2', 'bay', 'arched'], wallMaterials: ['brick', 'brick', 'brownstone'] }, BROW)),
    T(Object.assign({ id: 'bbr-back-bay-flat-row', name: 'Back Bay flat-front row (Boston)', foundation: 0.9, fills: BBR('residential/low:2'), floors: [4, 4], floorHeight: 3.4, setbacks: { front: 6, side: 0, rear: 10 }, maxWidth: 8, minDepth: 14, maxDepth: 17, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'brownstone', 'stone'] }, BROW)),
    T(Object.assign({ id: 'bbr-beacon-hill-row', name: 'Beacon Hill row house (Boston)', foundation: 0.5, fills: BDT('residential/medium:3'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 6 }, maxWidth: 7, minDepth: 11, maxDepth: 14, roofTypes: ['flat', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'] }, BROW, { porchKinds: [['door', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'bbr-south-end-bowfront', name: 'South End bowfront row (Boston)', bow: 'round', bowShare: 0.9, foundation: 1.6, areaway: true, fills: BBR('residential/medium:4'), floors: [4, 4], floorHeight: 3.3, setbacks: { front: 3, side: 0, rear: 8 }, maxWidth: 7, minDepth: 13, maxDepth: 15, roofTypes: ['mansard'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick'] }, BROW)),
    T(Object.assign({ id: 'bbr-south-end-flat', name: 'South End flat-front row (Boston)', foundation: 0.9, fills: BBR('residential/medium:2'), floors: [3, 4], tallShare: 0.6, floorHeight: 3.2, setbacks: { front: 3, side: 0, rear: 8 }, maxWidth: 7, minDepth: 12, maxDepth: 14, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-2over2', 'double-hung-6over6'], wallMaterials: ['brick'] }, BROW)),
    T(Object.assign({ id: 'bbr-greek-revival-row', name: 'Greek Revival row house (Boston)', foundation: 0.8, fills: BBR('residential/medium:1'), floors: [4, 4], floorHeight: 3.3, setbacks: { front: 3, side: 0, rear: 8 }, maxWidth: 8, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'] }, BROW)),
    T(Object.assign({ id: 'bbr-back-bay-mansion', name: 'Back Bay mansion (Boston)', bow: ['round', 'angled'], bowShare: 0.5, grand: true, foundation: 1.0, fills: BBR('residential/estate:3'), floors: [5, 5], floorHeight: 3.7, setbacks: { front: 6, side: 0, rear: 10 }, maxWidth: 12, minDepth: 15, maxDepth: 19, roofTypes: ['mansard', 'flat'], windowStyles: ['double-hung-2over2', 'arched', 'bay'], wallMaterials: ['brownstone', 'stone', 'brick'] }, BROW, { porchKinds: [['stoop', 2], ['door', 1]] })),
    T(Object.assign({ id: 'bbr-limestone-townhouse', name: 'Beaux-Arts limestone town house (Boston)', grand: true, foundation: 0.8, fills: BBR('residential/estate:2'), floors: [5, 5], floorHeight: 3.7, setbacks: { front: 6, side: 0, rear: 10 }, maxWidth: 12, minDepth: 15, maxDepth: 18, roofTypes: ['mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone'] }, BROW, { porchKinds: [['door', 2], ['stoop', 1]], odds: { porch: 1, chimney: 0.3, dormers: 0.8, balconies: 0.3 } })),
    T({ id: 'bbr-apartment-hotel', name: 'Back Bay apartment hotel (Boston)', streetWall: true, flush: true, cornice: true, bigLot: true, foundation: 0.8, fills: BBR('residential/high:3'), floors: [6, 8], tallShare: 0.5, floorHeight: 3.3, setbacks: { front: 4, side: 0, rear: 8 }, driveway: 0, minWidth: 15, maxWidth: 30, minDepth: 16, maxDepth: 24, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'bay', 'arched'], wallMaterials: ['brick', 'stone'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0, dormers: 0.3 } }),
    T(Object.assign({ id: 'bbr-lodging-house', name: 'Lodging house (Boston)', bow: 'round', bowShare: 0.7, foundation: 1.4, fills: BBR('residential/high:2'), floors: [4, 5], tallShare: 0.5, floorHeight: 3.2, setbacks: { front: 3, side: 0, rear: 8 }, maxWidth: 8, minDepth: 13, maxDepth: 15, roofTypes: ['mansard', 'flat'], windowStyles: ['double-hung-2over2'], wallMaterials: ['brick'] }, BROW)),
    T({ id: 'bbr-infill-condo', name: 'Brick infill condominiums (Boston)', streetWall: true, flush: true, cornice: true, fills: BBR('residential/high:1'), floors: [5, 6], floorHeight: 3.1, setbacks: { front: 3, side: 0, rear: 8 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['casement', 'picture'], wallMaterials: ['brick', 'glass'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.4 } }),
    T(Object.assign({ id: 'bbr-corner-shop', name: 'Shop in a row house (Boston)', character: 'shop', trades: BOS_SHOPS, foundation: 0.3, fills: BBR('commercial/low:4'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 6 }, maxWidth: 8, minDepth: 12, maxDepth: 15, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['brick'] }, BROW, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'bbr-shopping-row', name: 'Shopping street row (Boston)', bow: ['angled', 'round'], bowShare: 0.6, character: 'shop', trades: W('gallery:3,salon:2,books:2,gifts:2,general'), foundation: 0.9, fills: BBR('commercial/medium:4,commercial/low:1'), floors: [4, 5], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 5, side: 0, rear: 8 }, maxWidth: 8, minDepth: 14, maxDepth: 17, roofTypes: ['mansard', 'flat'], windowStyles: ['bay', 'double-hung-2over2'], wallMaterials: ['brick', 'brownstone'] }, BROW)),
    T({ id: 'bbr-shop-block', name: 'Brick shop block (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: BOS_SHOPS, unitWidth: 7, fills: BBR('commercial/medium:2'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick'] }),
    T({ id: 'bbr-victorian-hotel', name: 'Victorian hotel (Boston)', character: 'hotel', streetWall: true, flush: true, cornice: true, fills: BBR('commercial/high:3'), floors: [6, 8], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 22, maxWidth: 34, minDepth: 20, maxDepth: 28, roofTypes: ['mansard'], windowStyles: ['double-hung-2over2', 'arched', 'bay'], wallMaterials: ['brick', 'brownstone', 'stone'], odds: { dormers: 0.7, cupola: 0.4 } }),
    T({ id: 'bbr-market-block', name: 'Brick and brownstone store block (Boston)', character: 'shop', trades: W('general:3,books,gallery'), streetWall: true, flush: true, cornice: true, unitWidth: 8, fills: BBR('commercial/high:2'), floors: [5, 5], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 20, maxWidth: 32, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brick', 'brownstone'] }),
    T(Object.assign({ id: 'bbr-townhouse-office', name: 'Town house offices (Boston)', bow: ['round', 'angled'], bowShare: 0.6, character: 'office', foundation: 1.0, fills: BBR('office/low:4'), floors: [4, 5], tallShare: 0.4, floorHeight: 3.4, setbacks: { front: 5, side: 0, rear: 10 }, maxWidth: 8, minDepth: 14, maxDepth: 17, roofTypes: ['mansard', 'flat'], windowStyles: ['double-hung-2over2', 'bay'], wallMaterials: ['brick', 'brownstone'] }, BROW)),
    T({ id: 'bbr-club-building', name: 'Beaux-Arts club building (Boston)', character: 'office', streetWall: true, flush: true, cornice: true, fills: BBR('office/medium:3'), floors: [5, 7], floorHeight: 3.8, setbacks: { front: 2, side: 0, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone'] }),
    T({ id: 'bbr-romanesque-office', name: 'Romanesque office block (Boston)', character: 'office', streetWall: true, flush: true, cornice: true, fills: BBR('office/medium:2,office/high:1'), floors: [5, 7], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 18, maxDepth: 26, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brownstone', 'brick'] }),
    T({ id: 'bbr-limestone-office', name: 'Limestone and brick office block (Boston)', character: 'office', streetWall: true, flush: true, cornice: true, stepBack: true, fills: BBR('office/high:3'), floors: [10, 12], floorHeight: 3.7, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 22, maxWidth: 34, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'brick'] }),
    T({ id: 'bbr-postwar-tower', name: 'Postwar tower on a granite plinth (Boston)', character: 'office', minLot: [30, 36], fills: BBR('office/high:1'), floors: [16, 28], floorHeight: 3.8, setbacks: { front: 10, side: 5, rear: 5 }, driveway: 0, minWidth: 20, maxWidth: 34, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'stone'], stoneBase: 1 }),
    T({ id: 'bbr-carriage-house', name: 'Carriage house on the alley (Boston)', character: 'workshop', streetWall: true, flush: true, fills: BBR('industrial/low:4'), floors: [2, 2], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 3 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'flat'], windowStyles: ['arched', 'double-hung-6over6'], wallMaterials: ['brick'], odds: { dormers: 0.4 } }),
    T({ id: 'bbr-alley-garage', name: 'Alley garage (Boston)', character: 'workshop', fills: BBR('industrial/low:2'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 1, side: 0, rear: 3 }, driveway: 0, minWidth: 6, maxWidth: 12, minDepth: 8, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'bbr-parking-garage', name: 'Brick parking garage (Boston)', character: 'garage', streetWall: true, flush: true, fills: BBR('industrial/medium:3'), floors: [4, 5], floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 2 }, driveway: 0, minWidth: 15, maxWidth: 30, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'bbr-laundry-loft', name: 'Laundry and bakery loft (Boston)', character: 'warehouse', streetWall: true, flush: true, cornice: true, fills: BBR('industrial/medium:2'), floors: [3, 4], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'] }),
    T({ id: 'bbr-piano-works', name: 'Brick piano works (Boston)', character: 'factory', fills: BBR('industrial/high:3'), floors: [5, 5], floorHeight: 4.2, setbacks: { front: 3, side: 3, rear: 6 }, driveway: 0, minWidth: 28, maxWidth: 44, minDepth: 18, maxDepth: 26, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'], odds: { cupola: 0.7 } }),

    // Boston Three-Deckers
    T({ id: 'btd-three-decker', name: 'Three-decker (Boston)', bow: ['round', 'angled'], bowShare: 0.85, stackedPorches: true, cornice: true, foundation: 0.8, fills: BTD('residential/medium:5,residential/high:1'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 3, side: 1.3, rear: 8 }, driveway: 2.6, minWidth: 6.5, maxWidth: 7.6, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding', 'vinyl-siding'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.95, chimney: 0.1, dormers: 0 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-queen-anne-decker', name: 'Queen Anne three-decker (Boston)', bow: 'angled', bowShare: 0.5, stackedPorches: true, foundation: 0.8, fills: BTD('residential/medium:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 3, side: 1.3, rear: 8 }, driveway: 2.6, minWidth: 6.5, maxWidth: 7.6, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['shingle', 'clapboard'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.95, chimney: 0.2, dormers: 0.3 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-two-decker', name: 'Two-decker (Boston)', bow: ['round', 'angled'], bowShare: 0.6, stackedPorches: true, foundation: 0.8, fills: BTD('residential/medium:2,residential/low:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 1.5, rear: 8 }, driveway: 2.6, minWidth: 6.5, maxWidth: 8, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'flat', 'hip'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding', 'shingle'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.9, chimney: 0.2, dormers: 0.2 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-mansard-cottage', name: 'Mansard cottage (Boston)', fills: BTD('residential/low:3'), floors: [1, 2], tallShare: 0.6, floorHeight: 3.0, setbacks: { front: 4, side: 2, rear: 8 }, driveway: 2.6, minWidth: 7, maxWidth: 9, minDepth: 9, maxDepth: 12, roofTypes: ['mansard'], windowStyles: ['double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'vinyl-siding'], yardTrees: [0, 2], notch: 0.2, odds: { porch: 0.6, chimney: 0.5, dormers: 0.8 }, porchKinds: [['door', 2], ['full', 1]] }),
    T({ id: 'btd-workers-cottage', name: 'Gable-front worker\'s cottage (Boston)', fills: BTD('residential/low:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 3, side: 1.5, rear: 8 }, driveway: 2.6, minWidth: 6, maxWidth: 7.5, minDepth: 10, maxDepth: 13, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['clapboard', 'vinyl-siding'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.7, chimney: 0.3 }, porchKinds: [['door', 2], ['full', 1]] }),
    T({ id: 'btd-cape', name: 'Postwar Cape (Boston)', fills: BTD('residential/low:1'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 5, side: 2, rear: 8 }, driveway: 2.8, minWidth: 8, maxWidth: 10, minDepth: 7, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['vinyl-siding', 'shingle'], yardTrees: [1, 2], notch: 0, odds: { porch: 0.3, chimney: 0.6, dormers: 0.6 }, porchKinds: [['door', 1]] }),
    T({ id: 'btd-queen-anne-house', name: 'Queen Anne house on the hill (Boston)', grand: true, fills: BTD('residential/estate:3'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.1, setbacks: { front: 6, side: 3, rear: 10 }, driveway: 3, minWidth: 10, maxWidth: 14, minDepth: 11, maxDepth: 15, roofTypes: ['cross-gable', 'hip'], windowStyles: ['double-hung-1over1', 'double-hung-2over2', 'bay'], wallMaterials: ['shingle', 'clapboard'], yardTrees: [2, 4], notch: 0.5, odds: { porch: 0.95, chimney: 0.8, dormers: 0.3, cupola: 0.3 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-colonial-revival', name: 'Colonial Revival house (Boston)', grand: true, fills: BTD('residential/estate:2'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 6, side: 3, rear: 10 }, driveway: 3, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6', 'double-hung-1over1'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [2, 4], notch: 0.2, odds: { porch: 0.9, chimney: 0.9, dormers: 0.4 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-courtyard-apartments', name: 'Brick courtyard apartments (Boston)', court: 0.7, bigLot: true, cornice: true, fills: BTD('residential/high:3'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 3, side: 2, rear: 8 }, driveway: 0, minWidth: 22, maxWidth: 34, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-6over6'], wallMaterials: ['brick'], yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0 } }),
    T({ id: 'btd-six-family', name: 'Double three-decker (Boston)', stackedPorches: true, cornice: true, foundation: 0.8, fills: BTD('residential/high:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 3, side: 1.5, rear: 8 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'clapboard', 'vinyl-siding'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.95, chimney: 0 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-infill', name: 'Four-storey infill apartments (Boston)', cornice: true, fills: BTD('residential/high:1'), floors: [4, 5], tallShare: 0.4, floorHeight: 3.0, setbacks: { front: 2, side: 1.5, rear: 8 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['fiber-cement', 'brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.5 } }),
    T({ id: 'btd-corner-store', name: 'Corner store (Boston)', character: 'shop', trades: DECKER_SHOPS, fills: BTD('commercial/low:4'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 0, side: 1, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 10, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'vinyl-siding'] }),
    T({ id: 'btd-taxpayer', name: 'One-storey shop row (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: DECKER_SHOPS, unitWidth: 6, fills: BTD('commercial/low:2,commercial/medium:1'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'btd-square-block', name: 'Square block of shops and flats (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: DECKER_SHOPS, unitWidth: 6.5, fills: BTD('commercial/medium:4'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.3, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], odds: { cupola: 0.2 } }),
    T({ id: 'btd-diner', name: 'Diner (Boston)', character: 'restaurant', fills: BTD('commercial/medium:1'), minLot: [15, 24], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 6, side: 2, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 16, minDepth: 7, maxDepth: 9, roofTypes: ['flat'], windowStyles: ['picture'], wallMaterials: ['metal-panel'] }),
    T({ id: 'btd-theatre-block', name: 'Theatre and shop block (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general:2,takeout,books,salon'), unitWidth: 7, fills: BTD('commercial/high:3'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'stone'] }),
    T({ id: 'btd-corner-bank', name: 'Corner bank (Boston)', character: 'office', fills: BTD('commercial/high:1,office/medium:1'), floors: [2, 2], floorHeight: 4.4, setbacks: { front: 2, side: 1, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['stone', 'granite'] }),
    T({ id: 'btd-house-office', name: 'Office in a three-decker (Boston)', character: 'office', stackedPorches: true, fills: BTD('office/low:4'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 3, side: 1.5, rear: 8 }, driveway: 2.6, minWidth: 6.5, maxWidth: 8, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['vinyl-siding', 'clapboard'], odds: { porch: 0.8 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-professional', name: 'Brick professional building (Boston)', character: 'office', streetWall: true, flush: true, cornice: true, fills: BTD('office/medium:3,office/low:1'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'btd-hall-block', name: 'Hall block (Boston)', character: 'office', cornice: true, fills: BTD('office/medium:1,office/high:1'), floors: [3, 3], floorHeight: 3.8, setbacks: { front: 1, side: 1, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 22, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'btd-exchange', name: 'Brick telephone exchange (Boston)', character: 'office', cornice: true, fills: BTD('office/high:3'), floors: [4, 6], floorHeight: 4.0, setbacks: { front: 3, side: 2, rear: 6 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'btd-factory-offices', name: 'Factory turned offices (Boston)', character: 'office', fills: BTD('office/high:1'), floors: [4, 5], floorHeight: 4.2, setbacks: { front: 3, side: 3, rear: 6 }, driveway: 0, minWidth: 22, maxWidth: 34, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'btd-body-shop', name: 'Auto body shop (Boston)', character: 'workshop', fills: BTD('industrial/low:4'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 4, side: 1, rear: 4 }, driveway: 0, minWidth: 10, maxWidth: 18, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['brick', 'painted-brick', 'concrete'] }),
    T({ id: 'btd-coal-yard', name: 'Coal and ice yard shed (Boston)', character: 'warehouse', fills: BTD('industrial/low:2,industrial/medium:1'), floors: [1, 1], floorHeight: 5.5, setbacks: { front: 6, side: 2, rear: 4 }, minWidth: 12, maxWidth: 24, minDepth: 12, maxDepth: 20, roofTypes: ['gable', 'shed'], windowStyles: ['small-punched'], wallMaterials: ['board-and-batten', 'corrugated-metal'] }),
    T({ id: 'btd-bottling-plant', name: 'Brick bakery and bottling plant (Boston)', character: 'factory', fills: BTD('industrial/medium:3'), floors: [2, 3], tallShare: 0.5, floorHeight: 4.4, setbacks: { front: 3, side: 3, rear: 6 }, minWidth: 18, maxWidth: 34, minDepth: 18, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'btd-car-barn', name: 'Streetcar barn (Boston)', character: 'warehouse', fills: BTD('industrial/medium:1,industrial/high:1'), floors: [1, 1], floorHeight: 7.5, setbacks: { front: 6, side: 3, rear: 4 }, minWidth: 22, maxWidth: 40, minDepth: 30, maxDepth: 50, roofTypes: ['gable', 'flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'btd-brewery', name: 'Brick brewery works (Boston)', character: 'factory', minLot: [36, 50], fills: BTD('industrial/high:3'), floors: [4, 5], floorHeight: 4.6, setbacks: { front: 4, side: 4, rear: 8 }, minWidth: 26, maxWidth: 44, minDepth: 22, maxDepth: 36, roofTypes: ['flat', 'gable'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { cupola: 0.6 } }),
    T({ id: 'btd-rail-warehouse', name: 'Rail-side warehouse (Boston)', character: 'warehouse', fills: BTD('industrial/high:2,industrial/medium:1'), floors: [2, 4], floorHeight: 4.6, setbacks: { front: 6, side: 2, rear: 4 }, minWidth: 24, maxWidth: 50, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['brick', 'concrete'] }),

    // Boston Downtown & Waterfront
    T({ id: 'bdt-wharf-condos', name: 'Wharf warehouse condominiums (Boston)', fills: BDT('residential/estate:3'), floors: [5, 5], floorHeight: 3.6, setbacks: { front: 3, side: 2, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 20, minDepth: 22, maxDepth: 28, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['granite'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { dormers: 0.3 } }),
    T({ id: 'bdt-glass-residence', name: 'Residential tower on a podium (Boston)', minLot: [20, 28], stepBack: true, fills: BDT('residential/estate:1,residential/high:1'), floors: [20, 32], floorHeight: 3.2, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 0, minWidth: 18, maxWidth: 28, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.4 } }),
    T({ id: 'bdt-federal-lane-house', name: 'Federal brick house on a lane (Boston)', streetWall: true, flush: true, fills: BDT('residential/low:4'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 3 }, driveway: 0, maxWidth: 7, minDepth: 9, maxDepth: 11, roofTypes: ['gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.7, dormers: 0.7 } }),
    T({ id: 'bdt-early-wood-house', name: 'Early wooden house (Boston)', fills: BDT('residential/low:1'), floors: [2, 3], tallShare: 0.5, floorHeight: 2.8, setbacks: { front: 0, side: 0.5, rear: 3 }, driveway: 0, maxWidth: 8, minDepth: 8, maxDepth: 11, roofTypes: ['gable'], windowStyles: ['casement', 'double-hung-6over6'], wallMaterials: ['clapboard'], wallColors: ['#3f3a34', '#5a4a3c', '#6a5f52'], yardTrees: [0, 0], notch: 0.3, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.9 } }),
    T({ id: 'bdt-north-end-walkup', name: 'North End walk-up (Boston)', streetWall: true, flush: true, cornice: true, fills: BDT('residential/medium:4'), floors: [4, 4], floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, maxWidth: 8, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [0, 0], notch: 0, porchKinds: [['stoop', 1], ['door', 1]], odds: { porch: 0.9, fireEscape: 0.6 } }),
    T(Object.assign({ id: 'bdt-federal-square-row', name: 'Federal row on an old square (Boston)', foundation: 0.8, fills: BDT('residential/medium:2'), floors: [4, 4], floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 6 }, maxWidth: 8, minDepth: 12, maxDepth: 15, roofTypes: ['flat', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'] }, BROW)),
    T({ id: 'bdt-tenement', name: 'North End tenement (Boston)', streetWall: true, flush: true, cornice: true, fills: BDT('residential/high:4'), floors: [5, 6], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 7, maxWidth: 12, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [0, 0], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 0.8, chimney: 0, fireEscape: 0.9 } }),
    T({ id: 'bdt-brick-apartments', name: 'Brick-faced apartment block (Boston)', streetWall: true, flush: true, cornice: true, stepBack: true, fills: BDT('residential/high:2'), floors: [8, 12], floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'bdt-north-end-shop', name: 'Shop under a tenement (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: NORTH_END_SHOPS, fills: BDT('commercial/low:4'), floors: [4, 5], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 6, maxWidth: 9, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-2over2'], wallMaterials: ['brick'], odds: { fireEscape: 0.7 } }),
    T({ id: 'bdt-granite-block', name: 'Granite commercial block (Boston)', streetWall: true, flush: true, character: 'shop', trades: W('general:2,books,gallery,outfitter'), unitWidth: 7, fills: BDT('commercial/medium:3,commercial/low:1'), floors: [4, 4], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 16, maxDepth: 22, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['granite'], odds: { dormers: 0.4 } }),
    T({ id: 'bdt-commercial-palace', name: 'Post-fire commercial block (Boston)', streetWall: true, flush: true, cornice: true, castIron: true, character: 'shop', trades: W('general:2,books,gallery,outfitter'), unitWidth: 7.5, fills: BDT('commercial/medium:3'), floors: [5, 6], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 25, minDepth: 18, maxDepth: 24, roofTypes: ['mansard', 'flat'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['brick', 'granite', 'stone'], odds: { dormers: 0.6 } }),
    T({ id: 'bdt-department-store', name: 'Department store block (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), unitWidth: 10, fills: BDT('commercial/high:3'), floors: [8, 10], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 28, maxWidth: 40, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone', 'brick'] }),
    T({ id: 'bdt-grand-hotel', name: 'Grand hotel (Boston)', streetWall: true, flush: true, cornice: true, stepBack: true, character: 'hotel', fills: BDT('commercial/high:2'), floors: [10, 14], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'brick'], stoneBase: 1 }),
    T({ id: 'bdt-counting-house', name: 'Granite counting house (Boston)', streetWall: true, flush: true, cornice: true, character: 'office', fills: BDT('office/low:3'), floors: [3, 4], tallShare: 0.5, floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 10, maxWidth: 18, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['granite'] }),
    T({ id: 'bdt-wedge-office', name: 'Brick office over shops (Boston)', streetWall: true, flush: true, cornice: true, character: 'office', fills: BDT('office/low:2,office/medium:1'), floors: [4, 4], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 9, maxWidth: 18, minDepth: 12, maxDepth: 20, roofTypes: ['flat', 'mansard'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['brick'] }),
    T({ id: 'bdt-romanesque-office', name: 'Romanesque office block (Boston downtown)', streetWall: true, flush: true, cornice: true, character: 'office', fills: BDT('office/medium:3'), floors: [7, 9], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 18, maxWidth: 28, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['brownstone', 'granite', 'brick'] }),
    T({ id: 'bdt-beaux-arts-office', name: 'Beaux-Arts office block (Boston)', streetWall: true, flush: true, cornice: true, stepBack: true, character: 'office', fills: BDT('office/medium:2,office/high:1'), floors: [10, 12], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 20, maxWidth: 30, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'granite'], stoneBase: 1 }),
    T({ id: 'bdt-deco-tower', name: 'Setback Art Deco tower (Boston)', streetWall: true, flush: true, cornice: true, stepBack: true, tiers: [[0.45, 3], [0.7, 3], [0.86, 2.5]], character: 'office', fills: BDT('office/high:2'), floors: [20, 30], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 26, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'brick'], odds: { decoCrown: 0.7 } }),
    T({ id: 'bdt-concrete-civic', name: 'Concrete civic office block (Boston)', character: 'office', fills: BDT('office/high:1'), floors: [8, 12], floorHeight: 3.9, setbacks: { front: 10, side: 5, rear: 5 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['small-punched', 'ribbon'], wallMaterials: ['concrete'] }),
    T({ id: 'bdt-glass-tower', name: 'Glass tower on a granite base (Boston)', character: 'office', minLot: [34, 42], fills: BDT('office/high:3'), floors: [28, 45], floorHeight: 3.9, setbacks: { front: 10, side: 4, rear: 4 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 24, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], stoneBase: 1 }),
    T({ id: 'bdt-seafood-shed', name: 'Seafood wholesaler (Boston)', character: 'warehouse', fills: BDT('industrial/low:3'), floors: [1, 1], floorHeight: 5, setbacks: { front: 4, side: 1, rear: 3 }, minWidth: 12, maxWidth: 24, minDepth: 18, maxDepth: 28, roofTypes: ['gable', 'flat'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'brick'] }),
    T({ id: 'bdt-loading-shed', name: 'Garage and loading shed (Boston)', character: 'workshop', fills: BDT('industrial/low:2'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 2, side: 0, rear: 3 }, driveway: 0, minWidth: 10, maxWidth: 20, minDepth: 14, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'bdt-wharf-warehouse', name: 'Granite wharf warehouse (Boston)', character: 'warehouse', streetWall: true, flush: true, fills: BDT('industrial/medium:4'), floors: [4, 5], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 3 }, driveway: 0, minWidth: 10, maxWidth: 14, minDepth: 30, maxDepth: 55, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'small-punched'], wallMaterials: ['granite'] }),
    T({ id: 'bdt-leather-loft', name: 'Leather District loft (Boston)', character: 'warehouse', streetWall: true, flush: true, cornice: true, fills: BDT('industrial/medium:2,industrial/high:1'), floors: [6, 8], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 3 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 22, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { fireEscape: 0.4 } }),
    T({ id: 'bdt-fort-point-loft', name: 'Fort Point warehouse loft (Boston)', character: 'warehouse', streetWall: true, flush: true, cornice: true, fills: BDT('industrial/high:4'), floors: [6, 8], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 26, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'], stoneBase: 1 }),
    T({ id: 'bdt-cold-storage', name: 'Cold storage block (Boston)', character: 'warehouse', fills: BDT('industrial/high:1'), floors: [5, 6], floorHeight: 4.0, setbacks: { front: 2, side: 0, rear: 4 }, driveway: 0, minWidth: 22, maxWidth: 36, minDepth: 24, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'bdt-fish-pier', name: 'Fish pier processing shed (Boston)', character: 'fishhouse', trades: W('wharf'), waterfront: true, fills: BDT('industrial/high:2,industrial/medium:1'), floors: [2, 2], floorHeight: 4.2, setbacks: { front: 6, side: 3, rear: 2 }, driveway: 0, minWidth: 16, maxWidth: 28, minDepth: 14, maxDepth: 22, roofTypes: ['gable', 'flat'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['brick', 'corrugated-metal'] }),
  );

  // ---- Washington, DC (DC_PACKS_PLAN.md): DC Rowhouse, DC Downtown, DC Federal City ----
  // Red-brick rows with projecting bays in fenced front yards; a height-limited downtown of
  // flat-topped boxes all stopped at 130 ft (39.6 m); limestone federal blocks with red tile roofs
  // (big single buildings drawn at 50-75% of true size). Generic: no real building is copied.
  biomes.push(
    {
      id: 'dc-rowhouse', name: 'DC Rowhouse', color: '#9a3f33',
      lots: {
        residential: { estate: [18, 40], low: [15, 40], medium: [6, 30], high: [36, 40] },
        commercial: { low: [6, 30], medium: [8, 30], high: [28, 36] },
        office: { low: [6, 30], medium: [18, 34], high: [32, 40] },
        industrial: { low: [10, 30], medium: [20, 34], high: [36, 48] },
      },
      wallColors: W('#e3d9c6:2,#d8cdb0:2,#c9bfae'),
      wallMaterials: W('brick:9,brownstone:2,painted-brick:2,stone'),
      [BRICKS]: W('#9a3a2e:5,#a8442f:3,#7f3328:3,#b5603f:2,#c9a46a'),
      roofTypes: W('flat:7,mansard:2,gable'), roofColors: W('#3a3d42:3,#4a4555:2,#5a4a52'),
      roofMaterials: W('membrane:6,slate:4'),
      windowStyles: W('double-hung-1over1:4,double-hung-2over2:4,arched:2,bay'),
      trimColors: W('#1f2226:4,#2f4a3a:2,#5a2a24:2,#ffffff:2,#e8dcc0'),
      treeSpecies: W('willow-oak:4,maple:3,pin-oak:2,zelkova:2,elm,linden,london-plane,ginkgo,crape-myrtle,magnolia'),
      // post-top globe lamps and brick sidewalks
      streetLamps: 'globe', sidewalks: 'brick',
    },
    {
      id: 'dc-downtown', name: 'DC Downtown', color: '#a8a39a',
      lots: {
        residential: { estate: [16, 35], low: [6, 30], medium: [24, 40], high: [45, 50] },
        commercial: { low: [8, 30], medium: [24, 40], high: [50, 60] },
        office: { low: [20, 30], medium: [36, 45], high: [60, 60] },
        industrial: { low: [20, 35], medium: [36, 50], high: [60, 70] },
      },
      wallColors: W('#d8d3c6:3,#c9c4b8:3,#b8b2a4:2,#e2ddd0:2'),
      wallMaterials: W('concrete:5,glass:4,limestone:3,brick:3,metal-panel'),
      [BRICKS]: W('#9a3a2e:3,#c9a46a:3,#8a4a3a:2,#b5603f'),
      roofTypes: W('flat:10'), roofColors: W('#3a3d42:3,#5a5d62:2'),
      roofMaterials: W('membrane:10'),
      windowStyles: W('small-punched:4,curtain-wall:3,ribbon:2,double-hung-1over1:2'),
      trimColors: W('#5a4a3a:3,#3a3d42:3,#8a8d92:2'),
      treeSpecies: W('willow-oak:4,maple:2,zelkova:2,honey-locust:2,linden:2,elm'),
      streetLamps: 'globe', sidewalks: 'brick',
    },
    {
      id: 'dc-federal', name: 'DC Federal City', color: '#d8d0bc',
      lots: {
        residential: { estate: [40, 60], low: [6, 25], medium: [5, 20], high: [50, 60] },
        commercial: { low: [12, 20], medium: [30, 40], high: [60, 70] },
        office: { low: [30, 40], medium: [80, 60], high: [140, 80] },
        industrial: { low: [20, 30], medium: [40, 50], high: [70, 70] },
      },
      wallColors: W('#e2dac6:3,#d8d0bc:3,#c9c4b8:2'),
      wallMaterials: W('limestone:7,concrete:3,brick:2,stone'),
      [BRICKS]: W('#9a3a2e:3,#8a4a3a:2,#b5603f:2'),
      roofTypes: W('hip:4,mansard:3,flat:4'), roofColors: W('#a8553a:5,#9a4a32:3,#3a3d42:2'),
      roofMaterials: W('clay-tile:6,membrane:4'),
      windowStyles: W('double-hung-6over6:3,arched:2,small-punched:2,ribbon:2,double-hung-1over1:2'),
      trimColors: W('#6a5a3a:3,#c9c4b8:3,#3a3d42:2'),
      treeSpecies: W('elm:4,yoshino-cherry:3,willow-oak:3,oak:2,magnolia:2'),
      streetLamps: 'globe',
    },
  );
  const DCR = (s) => F(s).map((f) => Object.assign(f, { biome: 'dc-rowhouse' }));
  const DCD = (s) => F(s).map((f) => Object.assign(f, { biome: 'dc-downtown' }));
  const DCF = (s) => F(s).map((f) => Object.assign(f, { biome: 'dc-federal' }));
  const DC_SHOPS = W('general:3,takeout:2,cleaners:2,salon:2,liquor,books,gallery');
  // a Washington row: wall to wall behind a front yard (the public "parking"), an English basement
  // half sunk, a low stoop, a projecting bay up one side of most fronts
  const DROW = { rowHouse: true, flush: true, cornice: true, streetWall: true, driveway: 0, yardTrees: [0, 1], notch: 0, foundation: 1.0, porchKinds: [['stoop', 1]], odds: { porch: 1, chimney: 0.2, dormers: 0.5, fireEscape: 0, waterTower: 0 } };
  // a downtown box: wall to wall, flat to the sidewalk, flat on top under the height limit
  const DBOX = { streetWall: true, flush: true, driveway: 0, notch: 0, setbacks: { front: 0, side: 0, rear: 4 }, roofTypes: ['flat'] };
  buildingTypes.push(
    // DC Rowhouse: residential
    T(Object.assign({ id: 'dcr-beaux-arts-mansion', name: 'Beaux-Arts mansion (DC)', grand: true, fills: DCR('residential/estate:3'), floors: [4, 4], floorHeight: 3.8, setbacks: { front: 4, side: 0, rear: 10 }, maxWidth: 16, minDepth: 15, maxDepth: 20, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['limestone', 'limestone', 'brick'], stoneBase: 1 }, DROW, { porchKinds: [['door', 2], ['stoop', 1]], odds: { porch: 1, chimney: 0.3, dormers: 0.6, balconies: 0.3 } })),
    T(Object.assign({ id: 'dcr-romanesque-mansion', turret: 0.8, name: 'Romanesque mansion (DC)', bow: 'round', bowShare: 0.8, grand: true, fills: DCR('residential/estate:2'), floors: [3, 4], floorHeight: 3.7, setbacks: { front: 4, side: 0, rear: 10 }, maxWidth: 14, minDepth: 15, maxDepth: 19, roofTypes: ['flat', 'mansard'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brownstone', 'brick'], stoneBase: 1 }, DROW)),
    T(Object.assign({ id: 'dcr-georgian-revival-house', name: 'Georgian Revival brick house (DC)', grand: true, fills: DCR('residential/estate:2'), floors: [3, 3], floorHeight: 3.5, setbacks: { front: 4, side: 0, rear: 10 }, maxWidth: 16, minDepth: 13, maxDepth: 17, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'] }, DROW, { porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.8, dormers: 0.7 } })),
    T({ id: 'dcr-queen-anne-house', name: 'Queen Anne frame house (DC)', fills: DCR('residential/low:3'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.2, foundation: 0.8, setbacks: { front: 6, side: 2, rear: 10 }, driveway: 0, minWidth: 9, maxWidth: 11, minDepth: 12, maxDepth: 16, roofTypes: ['cross-gable', 'gable', 'hip'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'clapboard'], yardTrees: [1, 2], notch: 0.3, porchKinds: [['full', 1]], odds: { porch: 1, chimney: 0.5, dormers: 0.5 } }),
    T({ id: 'dcr-brick-foursquare', name: 'Brick foursquare (DC)', fills: DCR('residential/low:3'), floors: [2, 2], floorHeight: 3.2, foundation: 0.8, setbacks: { front: 6, side: 2, rear: 10 }, driveway: 0, minWidth: 9, maxWidth: 10, minDepth: 9, maxDepth: 11, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [1, 2], notch: 0, porchKinds: [['full', 1]], odds: { porch: 1, chimney: 0.6, dormers: 0.8 } }),
    T({ id: 'dcr-semi-pair', name: 'Semi-detached brick pair (DC)', semi: true, fills: DCR('residential/low:2'), floors: [2, 2], floorHeight: 3.1, foundation: 0.8, setbacks: { front: 6, side: 2, rear: 10 }, driveway: 0, minWidth: 6, maxWidth: 7, minDepth: 11, maxDepth: 13, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['full', 1]], odds: { porch: 1, chimney: 0.3, dormers: 0.4 } }),
    T(Object.assign({ id: 'dcr-bay-front-row', turret: 0.15, name: 'Bay-front row house (DC)', bow: ['square', 'angled', 'square'], bowShare: 0.85, fills: DCR('residential/medium:5'), floors: [3, 3], floorHeight: 3.3, setbacks: { front: 4, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'] }, DROW)),
    T(Object.assign({ id: 'dcr-second-empire-row', name: 'Second Empire row house (DC)', bow: 'square', bowShare: 0.6, fills: DCR('residential/medium:2'), floors: [3, 3], floorHeight: 3.3, setbacks: { front: 4, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['mansard'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick', 'painted-brick'] }, DROW)),
    T(Object.assign({ id: 'dcr-romanesque-row', turret: 0.45, name: 'Romanesque row house (DC)', bow: ['round', 'angled'], bowShare: 0.8, fills: DCR('residential/medium:2'), floors: [3, 3], floorHeight: 3.4, setbacks: { front: 4, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['flat', 'mansard'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brick', 'brownstone'], stoneBase: 1 }, DROW)),
    T(Object.assign({ id: 'dcr-porch-front-row', name: 'Porch-front row house (DC)', fills: DCR('residential/medium:3'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 4, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 10, maxDepth: 12, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }, DROW, { foundation: 1.2, porchKinds: [['full', 1]], odds: { porch: 1, chimney: 0.1, dormers: 0 } })),
    T({ id: 'dcr-court-apartments', name: 'Apartment house round a court (DC)', court: 0.7, stoneBase: 1, cornice: true, fills: DCR('residential/high:4'), floors: [6, 8], tallShare: 0.4, floorHeight: 3.1, setbacks: { front: 3, side: 1, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick', 'brick', 'limestone'], notch: 0, porchKinds: [['door', 1]], odds: { fireEscape: 0.2, waterTower: 0 } }),
    T({ id: 'dcr-deco-apartments', name: 'Art Deco apartment house (DC)', cornice: true, fills: DCR('residential/high:2'), floors: [6, 8], floorHeight: 3.0, setbacks: { front: 3, side: 1, rear: 8 }, driveway: 0, minWidth: 24, maxWidth: 36, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['brick'], notch: 0, porchKinds: [['door', 1]], odds: { decoCrown: 0.2, waterTower: 0 } }),
    // DC Rowhouse: shops, offices, works
    T({ id: 'dcr-corner-store', name: 'Corner store in a row (DC)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: DC_SHOPS, fills: DCR('commercial/low:3'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 6, maxWidth: 8, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'dcr-rowhouse-shop', name: 'Shop in a rowhouse (DC)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: DC_SHOPS, fills: DCR('commercial/low:2'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 6, maxWidth: 7, minDepth: 12, maxDepth: 15, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-2over2'], wallMaterials: ['brick'] }),
    T({ id: 'dcr-avenue-shop-row', name: 'Avenue commercial row (DC)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: DC_SHOPS, fills: DCR('commercial/medium:4'), floors: [2, 3], tallShare: 0.6, floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 12, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'dcr-rowhouse-restaurant', name: 'Rowhouse restaurant (DC)', streetWall: true, flush: true, cornice: true, character: 'restaurant', fills: DCR('commercial/medium:2'), floors: [3, 3], floorHeight: 3.3, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 6, maxWidth: 9, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'dcr-movie-theatre', name: 'Neighbourhood movie theatre (DC)', streetWall: true, flush: true, cornice: true, character: 'hall', fills: DCR('commercial/high:2'), floors: [2, 3], floorHeight: 4.6, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 18, maxWidth: 26, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['arched', 'small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'dcr-residential-hotel', name: 'Residential hotel (DC)', streetWall: true, flush: true, cornice: true, character: 'hotel', stoneBase: 1, fills: DCR('commercial/high:2'), floors: [6, 8], tallShare: 0.5, floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 34, minDepth: 18, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'limestone'] }),
    T({ id: 'dcr-department-branch', name: 'Department store branch (DC)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: DCR('commercial/high:1'), floors: [4, 4], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 34, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['limestone', 'brick'] }),
    T(Object.assign({ id: 'dcr-rowhouse-office', name: 'Office in a rowhouse (DC)', character: 'office', bow: 'square', bowShare: 0.7, fills: DCR('office/low:4'), floors: [3, 3], floorHeight: 3.3, setbacks: { front: 4, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }, DROW)),
    T(Object.assign({ id: 'dcr-townhouse-office', name: 'Association town house (DC)', character: 'office', fills: DCR('office/low:2'), floors: [4, 4], floorHeight: 3.4, setbacks: { front: 4, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'limestone'] }, DROW)),
    T({ id: 'dcr-association-hq', name: 'Mansion turned association headquarters (DC)', character: 'office', grand: true, stoneBase: 1, cornice: true, fills: DCR('office/medium:3'), floors: [4, 4], floorHeight: 3.8, setbacks: { front: 4, side: 1, rear: 8 }, driveway: 0, minWidth: 14, maxWidth: 18, minDepth: 16, maxDepth: 22, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['limestone'], porchKinds: [['door', 1]] }),
    T({ id: 'dcr-avenue-office', name: 'Brick avenue office (DC)', streetWall: true, flush: true, cornice: true, character: 'office', fills: DCR('office/medium:2,office/high:1'), floors: [5, 6], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 16, maxWidth: 30, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'dcr-bank-office', name: 'Bank and office block (DC)', streetWall: true, flush: true, cornice: true, character: 'office', stoneBase: 1, fills: DCR('office/high:3'), floors: [7, 9], tallShare: 0.5, floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 22, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['limestone', 'brick'] }),
    T({ id: 'dcr-alley-stable', name: 'Alley stable and carriage house (DC)', character: 'workshop', fills: DCR('industrial/low:3'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 1, side: 0, rear: 3 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 8, maxDepth: 12, roofTypes: ['flat', 'shed'], windowStyles: ['small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'dcr-auto-repair', name: 'Brick auto-repair garage (DC)', character: 'workshop', fills: DCR('industrial/low:2'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 1, side: 0, rear: 3 }, driveway: 0, minWidth: 9, maxWidth: 14, minDepth: 14, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'painted-brick'] }),
    T({ id: 'dcr-car-barn', name: 'Streetcar barn (DC)', character: 'warehouse', streetWall: true, cornice: true, fills: DCR('industrial/medium:2'), floors: [2, 2], floorHeight: 5.5, setbacks: { front: 1, side: 0, rear: 4 }, driveway: 0, minWidth: 18, maxWidth: 34, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'dcr-dairy-plant', name: 'Dairy and laundry plant (DC)', character: 'factory', fills: DCR('industrial/medium:2'), floors: [3, 3], floorHeight: 4.2, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 0, minWidth: 16, maxWidth: 30, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'dcr-brewery', name: 'Brick brewery (DC)', character: 'factory', cornice: true, fills: DCR('industrial/high:3'), floors: [4, 5], floorHeight: 4.2, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 26, maxDepth: 40, roofTypes: ['flat', 'mansard'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'dcr-warehouse-lofts', name: 'Brick warehouse lofts (DC)', character: 'warehouse', streetWall: true, flush: true, cornice: true, fills: DCR('industrial/high:2'), floors: [5, 5], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 20, maxWidth: 36, minDepth: 26, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'double-hung-1over1'], wallMaterials: ['brick'] }),

    // DC Downtown: everything stops under the height limit, 39.6 m (12 floors) on commercial
    // streets, 27.4 m (9) on residential ones
    T(Object.assign({ id: 'dcd-federal-mansion', name: 'Federal-era mansion kept as a club (DC)', grand: true, fills: DCD('residential/estate:2'), floors: [3, 3], floorHeight: 3.6, setbacks: { front: 3, side: 0, rear: 10 }, maxWidth: 16, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'] }, DROW, { porchKinds: [['door', 1]], foundation: 0.8, odds: { porch: 1, chimney: 0.9, dormers: 0.7 } })),
    T(Object.assign({ id: 'dcd-beaux-arts-townhouse', name: 'Beaux-Arts limestone town house (DC)', grand: true, stoneBase: 1, fills: DCD('residential/estate:2'), floors: [4, 4], floorHeight: 3.8, setbacks: { front: 3, side: 0, rear: 10 }, maxWidth: 14, minDepth: 15, maxDepth: 19, roofTypes: ['mansard', 'flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['limestone'] }, DROW, { porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.3, dormers: 0.7, balconies: 0.3 } })),
    T(Object.assign({ id: 'dcd-leftover-row', name: 'Leftover row house at the edge of the core (DC)', bow: 'square', bowShare: 0.7, fills: DCD('residential/low:3'), floors: [3, 3], floorHeight: 3.3, setbacks: { front: 3, side: 0, rear: 8 }, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick', 'painted-brick'] }, DROW)),
    T(Object.assign({ id: 'dcd-alley-row', name: 'Small alley-front row house (DC)', fills: DCD('residential/low:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 0, rear: 4 }, maxWidth: 5, minDepth: 8, maxDepth: 10, roofTypes: ['flat', 'shed'], windowStyles: ['double-hung-2over2'], wallMaterials: ['brick', 'painted-brick'] }, DROW, { foundation: 0.3, porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'dcd-midrise-apartments', name: 'Mid-rise apartment block (DC)', cornice: true, stoneBase: 1, fills: DCD('residential/medium:3'), floors: [8, 9], tallShare: 0.6, floorHeight: 3.0, maxWidth: 36, minWidth: 20, minDepth: 18, maxDepth: 28, windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick', 'brick', 'concrete'], porchKinds: [['door', 1]] }, DBOX)),
    T(Object.assign({ id: 'dcd-office-conversion', name: 'Office block turned flats (DC)', fills: DCD('residential/medium:2'), floors: [9, 9], floorHeight: 3.0, maxWidth: 36, minWidth: 20, minDepth: 18, maxDepth: 28, windowStyles: ['small-punched', 'ribbon'], wallMaterials: ['concrete'], porchKinds: [['door', 1]], odds: { balconies: 0.6 } }, DBOX)),
    T(Object.assign({ id: 'dcd-apartment-box', name: 'Twelve-storey apartment block (DC)', stoneBase: 1, fills: DCD('residential/high:3'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.2, maxWidth: 50, minWidth: 30, minDepth: 24, maxDepth: 40, windowStyles: ['curtain-wall', 'ribbon', 'small-punched'], wallMaterials: ['brick', 'metal-panel', 'glass'], porchKinds: [['door', 1]], odds: { balconies: 0.4 } }, DBOX)),
    T(Object.assign({ id: 'dcd-coop-slab', name: 'Co-op apartment slab (DC)', fills: DCD('residential/high:2'), floors: [10, 12], floorHeight: 3.0, maxWidth: 50, minWidth: 30, minDepth: 16, maxDepth: 22, windowStyles: ['ribbon', 'small-punched'], wallMaterials: ['concrete', 'brick'], porchKinds: [['door', 1]], odds: { balconies: 0.9 } }, DBOX)),
    T(Object.assign({ id: 'dcd-victorian-commercial', name: 'Victorian commercial row (DC)', cornice: true, castIron: true, character: 'shop', trades: DC_SHOPS, fills: DCD('commercial/low:3'), floors: [3, 4], floorHeight: 3.6, maxWidth: 10, minWidth: 6, minDepth: 14, maxDepth: 20, windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'painted-brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-kept-facade-shop', name: 'Shop in a kept facade (DC)', cornice: true, character: 'shop', trades: W('takeout:3,general:2,cleaners'), fills: DCD('commercial/low:2'), floors: [3, 3], floorHeight: 3.6, maxWidth: 12, minWidth: 6, minDepth: 14, maxDepth: 20, windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-hotel', name: 'Downtown hotel (DC)', cornice: true, stoneBase: 1, character: 'hotel', fills: DCD('commercial/medium:3'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.3, maxWidth: 40, minWidth: 22, minDepth: 22, maxDepth: 36, windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['limestone', 'brick', 'concrete'] }, DBOX)),
    T(Object.assign({ id: 'dcd-department-store', name: 'Department store (DC)', cornice: true, character: 'shop', trades: W('general'), fills: DCD('commercial/medium:2'), floors: [6, 8], floorHeight: 4.2, maxWidth: 40, minWidth: 24, minDepth: 26, maxDepth: 38, windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['limestone'] }, DBOX)),
    T(Object.assign({ id: 'dcd-mixed-use-block', name: 'Mixed-use block over shops (DC)', character: 'shop', trades: DC_SHOPS, fills: DCD('commercial/high:3'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.3, maxWidth: 60, minWidth: 34, minDepth: 30, maxDepth: 50, windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'brick', 'metal-panel'], odds: { balconies: 0.3 } }, DBOX)),
    T(Object.assign({ id: 'dcd-convention-hall', name: 'Convention hall (DC)', character: 'hall', fills: DCD('commercial/high:1'), floors: [3, 3], floorHeight: 7.5, maxWidth: 60, minWidth: 40, minDepth: 40, maxDepth: 56, windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'limestone'] }, DBOX)),
    T(Object.assign({ id: 'dcd-retained-front-office', name: 'Office behind kept row fronts (DC)', character: 'office', stepBack: true, tiers: [[0.25, 6]], fills: DCD('office/low:3'), floors: [12, 12], floorHeight: 3.3, maxWidth: 30, minWidth: 18, minDepth: 22, maxDepth: 30, windowStyles: ['curtain-wall', 'double-hung-1over1'], wallMaterials: ['glass', 'brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-small-office', name: 'Small limestone office (DC)', character: 'office', cornice: true, fills: DCD('office/low:2'), floors: [6, 8], floorHeight: 3.4, maxWidth: 30, minWidth: 16, minDepth: 18, maxDepth: 28, windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['limestone', 'brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-k-street-box', name: 'Precast office box (DC)', character: 'office', fills: DCD('office/medium:4,office/high:1'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.3, maxWidth: 45, minWidth: 30, minDepth: 30, maxDepth: 44, windowStyles: ['small-punched', 'ribbon'], wallMaterials: ['concrete'] }, DBOX)),
    T(Object.assign({ id: 'dcd-limestone-office', name: 'Limestone avenue office (DC)', character: 'office', cornice: true, stoneBase: 1, fills: DCD('office/medium:2'), floors: [11, 12], floorHeight: 3.3, maxWidth: 45, minWidth: 30, minDepth: 30, maxDepth: 44, windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['limestone'] }, DBOX)),
    T(Object.assign({ id: 'dcd-trophy-office', name: 'Glass and stone trophy office (DC)', character: 'office', stoneBase: 1, fills: DCD('office/high:3'), floors: [12, 12], floorHeight: 3.3, maxWidth: 60, minWidth: 40, minDepth: 40, maxDepth: 58, windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'glass', 'limestone'] }, DBOX)),
    T(Object.assign({ id: 'dcd-parking-garage', name: 'Parking garage (DC)', character: 'warehouse', fills: DCD('industrial/low:3'), floors: [6, 7], floorHeight: 3.0, maxWidth: 34, minWidth: 18, minDepth: 28, maxDepth: 34, windowStyles: ['ribbon'], wallMaterials: ['concrete'] }, DBOX)),
    T(Object.assign({ id: 'dcd-substation', name: 'Electric substation (DC)', character: 'warehouse', fills: DCD('industrial/low:1'), floors: [2, 2], floorHeight: 5.0, maxWidth: 24, minWidth: 14, minDepth: 18, maxDepth: 30, windowStyles: ['small-punched'], wallMaterials: ['brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-printing-plant', name: 'Brick printing plant (DC)', character: 'factory', cornice: true, fills: DCD('industrial/medium:3'), floors: [4, 4], floorHeight: 4.2, maxWidth: 48, minWidth: 24, minDepth: 30, maxDepth: 46, windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-bus-garage', name: 'Bus garage (DC)', character: 'warehouse', fills: DCD('industrial/medium:2'), floors: [1, 1], floorHeight: 7.0, maxWidth: 48, minWidth: 30, minDepth: 36, maxDepth: 48, windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'] }, DBOX)),
    T(Object.assign({ id: 'dcd-rail-warehouse', name: 'Rail-side brick warehouse (DC)', character: 'warehouse', cornice: true, fills: DCD('industrial/high:3'), floors: [4, 5], floorHeight: 4.0, maxWidth: 66, minWidth: 34, minDepth: 40, maxDepth: 66, windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-freight-warehouse', name: 'Concrete freight warehouse (DC)', character: 'warehouse', fills: DCD('industrial/high:2'), floors: [6, 6], floorHeight: 4.0, maxWidth: 66, minWidth: 34, minDepth: 40, maxDepth: 66, windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['concrete'] }, DBOX)),

    // DC Federal City: the big single buildings at 50-75% of true size
    T({ id: 'dcf-official-residence', name: 'Official residence in walled grounds (DC)', grand: true, fills: DCF('residential/estate:3'), floors: [3, 3], floorHeight: 3.8, foundation: 0.6, setbacks: { front: 16, side: 8, rear: 12 }, driveway: 3, minWidth: 20, maxWidth: 26, minDepth: 14, maxDepth: 18, roofTypes: ['hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick', 'painted-brick'], yardTrees: [3, 6], notch: 0, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.9, dormers: 0.6, cupola: 0.4 } }),
    T({ id: 'dcf-embassy-house', name: 'Beaux-Arts embassy house (DC)', grand: true, stoneBase: 1, cornice: true, fills: DCF('residential/estate:2'), floors: [4, 4], floorHeight: 3.9, setbacks: { front: 10, side: 4, rear: 10 }, driveway: 3, minWidth: 18, maxWidth: 26, minDepth: 15, maxDepth: 20, roofTypes: ['mansard', 'flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['limestone'], yardTrees: [2, 4], notch: 0, porchKinds: [['door', 1]], odds: { porch: 1, balconies: 0.4, dormers: 0.6 } }),
    T({ id: 'dcf-modernist-townhouse', name: 'Modernist townhouse (DC)', rowHouse: true, flush: true, streetWall: true, fills: DCF('residential/low:4'), floors: [2, 3], floorHeight: 3.0, setbacks: { front: 3, side: 0, rear: 6 }, driveway: 0, minWidth: 6, maxWidth: 7, minDepth: 10, maxDepth: 12, roofTypes: ['flat', 'shed'], windowStyles: ['picture', 'casement'], wallMaterials: ['brick', 'brick', 'stucco'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'dcf-infill-townhouse', name: 'Infill townhouse row (DC)', rowHouse: true, flush: true, streetWall: true, cornice: true, fills: DCF('residential/low:2'), floors: [3, 3], floorHeight: 3.1, setbacks: { front: 3, side: 0, rear: 6 }, driveway: 0, minWidth: 6, maxWidth: 7, minDepth: 11, maxDepth: 13, roofTypes: ['flat'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['brick', 'fiber-cement'], yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]] }),
    T(Object.assign({ id: 'dcf-alley-cottage', name: 'Alley cottage row (DC)', fills: DCF('residential/medium:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 0, side: 0, rear: 4 }, maxWidth: 4.8, minDepth: 7, maxDepth: 9, roofTypes: ['shed', 'flat'], windowStyles: ['double-hung-2over2', 'double-hung-6over6'], wallMaterials: ['painted-brick', 'brick'] }, DROW, { foundation: 0.2, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.3, dormers: 0 } })),
    T(Object.assign({ id: 'dcr-federal-row', name: 'Federal row house (DC)', fills: DCF('residential/medium:3'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.1, setbacks: { front: 0, side: 0, rear: 6 }, maxWidth: 7, minDepth: 9, maxDepth: 12, roofTypes: ['gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['painted-brick', 'brick'] }, DROW, { foundation: 0.5, porchKinds: [['door', 2], ['stoop', 1]], odds: { porch: 1, chimney: 0.7, dormers: 0.8 } })),
    T({ id: 'dcf-modernist-slab', name: 'Modernist slab apartments (DC)', fills: DCF('residential/high:3'), floors: [9, 12], floorHeight: 2.9, setbacks: { front: 10, side: 6, rear: 10 }, driveway: 0, minWidth: 36, maxWidth: 50, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['concrete', 'brick'], yardTrees: [2, 4], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 1 } }),
    T({ id: 'dcf-river-apartments', name: 'River apartment block (DC)', fills: DCF('residential/high:2'), floors: [10, 12], floorHeight: 2.9, setbacks: { front: 8, side: 5, rear: 8 }, driveway: 0, minWidth: 30, maxWidth: 48, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['concrete', 'brick'], yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 1 } }),
    T({ id: 'dcf-refreshment-pavilion', name: 'Refreshment pavilion (DC)', character: 'shop', trades: W('icecream:2,gifts:2,takeout'), fills: DCF('commercial/low:3'), floors: [1, 1], floorHeight: 4.2, setbacks: { front: 3, side: 2, rear: 3 }, driveway: 0, minWidth: 8, maxWidth: 14, minDepth: 6, maxDepth: 10, roofTypes: ['hip', 'flat'], windowStyles: ['arched'], wallMaterials: ['limestone', 'stone'] }),
    T({ id: 'dcf-museum-cafe', name: 'Museum café pavilion (DC)', character: 'restaurant', fills: DCF('commercial/low:2'), floors: [1, 2], floorHeight: 4.0, setbacks: { front: 3, side: 2, rear: 3 }, driveway: 0, minWidth: 8, maxWidth: 14, minDepth: 8, maxDepth: 12, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'limestone'] }),
    T({ id: 'dcf-beaux-arts-hotel', name: 'Beaux-Arts hotel (DC)', streetWall: true, flush: true, cornice: true, stoneBase: 1, character: 'hotel', fills: DCF('commercial/medium:3'), floors: [9, 10], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 28, maxWidth: 40, minDepth: 22, maxDepth: 34, roofTypes: ['mansard', 'flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['limestone'] }),
    T({ id: 'dcf-market-hall-restaurant', name: 'Restaurant in a kept market hall (DC)', streetWall: true, flush: true, character: 'restaurant', fills: DCF('commercial/medium:2'), floors: [2, 2], floorHeight: 4.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 18, maxDepth: 30, roofTypes: ['gable', 'hip'], windowStyles: ['arched'], wallMaterials: ['brick'] }),
    T({ id: 'dcf-concrete-megablock', name: 'Concrete office megablock over a plaza (DC)', character: 'office', fills: DCF('commercial/high:2'), floors: [8, 8], floorHeight: 3.8, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 44, maxWidth: 66, minDepth: 40, maxDepth: 62, roofTypes: ['flat'], windowStyles: ['small-punched', 'ribbon'], wallMaterials: ['concrete'] }),
    T({ id: 'dcf-museum', name: 'Limestone museum (DC)', character: 'hall', stoneBase: 1, cornice: true, fills: DCF('commercial/high:2'), floors: [3, 3], floorHeight: 6.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 0, minWidth: 40, maxWidth: 66, minDepth: 30, maxDepth: 52, roofTypes: ['flat', 'hip'], windowStyles: ['arched', 'small-punched'], wallMaterials: ['limestone', 'limestone', 'concrete'], porchKinds: [['door', 1]] }),
    T({ id: 'dcf-temporary-building', name: 'Temporary federal building (DC)', character: 'office', fills: DCF('office/low:2'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 38, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stucco', 'concrete'] }),
    T({ id: 'dcf-federal-annex', name: 'Brick federal annex (DC)', character: 'office', cornice: true, fills: DCF('office/low:3'), floors: [4, 4], floorHeight: 3.6, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 38, minDepth: 16, maxDepth: 30, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'] }),
    T({ id: 'dcf-agency-building', name: 'Beaux-Arts agency building (DC)', character: 'office', cornice: true, stoneBase: 1, grand: true, fills: DCF('office/medium:3'), floors: [6, 7], floorHeight: 4.4, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 50, maxWidth: 76, minDepth: 30, maxDepth: 52, roofTypes: ['mansard', 'hip'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['limestone'] }),
    T({ id: 'dcf-concrete-agency', name: 'Concrete agency office (DC)', character: 'office', fills: DCF('office/medium:2,office/high:1'), floors: [8, 10], floorHeight: 3.7, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 50, maxWidth: 76, minDepth: 30, maxDepth: 52, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['concrete'] }),
    T({ id: 'dcf-departmental-block', name: 'Departmental block round its courts (DC)', character: 'office', cornice: true, stoneBase: 1, grand: true, court: 0.8, fills: DCF('office/high:4'), floors: [7, 8], floorHeight: 4.6, setbacks: { front: 10, side: 4, rear: 8 }, driveway: 0, minWidth: 90, maxWidth: 130, minDepth: 40, maxDepth: 64, roofTypes: ['hip', 'mansard'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['limestone'] }),
    T({ id: 'dcf-maintenance-yard', name: 'Park maintenance yard (DC)', character: 'workshop', fills: DCF('industrial/low:3'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 4, side: 2, rear: 3 }, driveway: 4, minWidth: 12, maxWidth: 24, minDepth: 10, maxDepth: 20, roofTypes: ['flat', 'gable'], windowStyles: ['small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'dcf-substation', name: 'Federal substation (DC)', character: 'warehouse', fills: DCF('industrial/low:1'), floors: [2, 2], floorHeight: 5.0, setbacks: { front: 4, side: 2, rear: 3 }, driveway: 0, minWidth: 12, maxWidth: 22, minDepth: 12, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['limestone', 'brick'] }),
    T({ id: 'dcf-heating-plant', name: 'Brick heating plant (DC)', character: 'factory', fills: DCF('industrial/medium:3'), floors: [3, 3], floorHeight: 5.4, setbacks: { front: 4, side: 3, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 24, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'dcf-printing-works', name: 'Government printing works (DC)', character: 'factory', streetWall: true, flush: true, cornice: true, fills: DCF('industrial/medium:2'), floors: [6, 8], floorHeight: 3.9, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 30, maxWidth: 40, minDepth: 30, maxDepth: 46, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'dcf-navy-yard-shop', name: 'Navy-yard shop hall (DC)', character: 'factory', waterfront: true, fills: DCF('industrial/high:3'), floors: [2, 2], floorHeight: 6.0, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 40, maxDepth: 66, roofTypes: ['gable'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'dcf-navy-yard-lofts', name: 'Navy-yard shop turned offices (DC)', character: 'office', fills: DCF('industrial/high:2'), floors: [4, 5], floorHeight: 4.2, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 0, minWidth: 30, maxWidth: 50, minDepth: 30, maxDepth: 50, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid', 'curtain-wall'], wallMaterials: ['brick'] }),
  );

  // ---- Chicago (CHICAGO_PACKS_PLAN.md): Chicago Flats, Bungalow Belt, Loop & Lakefront ----
  // A masonry city on 25 x 125 ft lots: greystones and brick flats standing apart across narrow
  // gangways behind front yards (no street wall in the neighbourhoods), bungalows in the belt
  // beyond, terra-cotta offices and base-and-tower skyscrapers in the Loop. Generic: nothing copied.
  biomes.push(
    {
      id: 'chi-flats', name: 'Chicago Flats', color: '#b9b2a2',
      lots: {
        residential: { estate: [15.2, 38], low: [7.6, 38], medium: [7.6, 38], high: [36, 38] },
        commercial: { low: [7.6, 30], medium: [15, 30], high: [30, 38] },
        office: { low: [7.6, 30], medium: [15, 38], high: [30, 38] },
        industrial: { low: [12, 30], medium: [30, 45], high: [60, 80] },
      },
      wallColors: W('#e8e0cc:2,#d9d2c0:2,#c9c4b8'),
      wallMaterials: W('brick:7,greystone:4,clapboard:2,vinyl-siding'),
      [BRICKS]: W('#8a3a2e:4,#7a3328:3,#6b4a3a:3,#9a5a3a:2,#c9a46a:2'),
      roofTypes: W('flat:8,gable:3'), roofColors: W('#3a3d42:3,#4a4d52:2,#5a4a42'),
      roofMaterials: W('membrane:7,asphalt-shingle:3'),
      windowStyles: W('double-hung-1over1:6,arched:2,bay'),
      trimColors: W('#1f2226:3,#2f4a3a:2,#5a2a24:2,#3a3d42:2,#f2efe6'),
      treeSpecies: W('honey-locust:4,silver-maple:3,maple:3,green-ash:3,linden:2,hackberry:2,elm'),
      // cobra heads on steel poles down the streets; the wires run in the alleys
      streetLamps: 'cobra',
    },
    {
      id: 'chi-bungalow', name: 'Chicago Bungalow Belt', color: '#8a4a3a',
      lots: {
        residential: { estate: [23, 45], low: [9.1, 38], medium: [7.6, 38], high: [30, 38] },
        commercial: { low: [7.6, 30], medium: [15, 30], high: [45, 60] },
        office: { low: [12, 30], medium: [20, 38], high: [30, 40] },
        industrial: { low: [15, 38], medium: [45, 60], high: [90, 120] },
      },
      wallColors: W('#e8e0cc:2,#d9cfb8:2,#b8bdc0'),
      wallMaterials: W('brick:9,stucco,vinyl-siding'),
      [BRICKS]: W('#7a3328:4,#6b4a3a:3,#8a4a3a:3,#c9a46a:2,#a86a3a:2'),
      roofTypes: W('hip:7,gable:2,flat:2'), roofColors: W('#4a3a2e:3,#3a4a3a:2,#6a3a2e:2,#5a5d62:2'),
      roofMaterials: W('asphalt-shingle:8,membrane:2'),
      windowStyles: W('double-hung-1over1:5,casement:2,picture:2,bay'),
      trimColors: W('#4a3a2e:3,#2f4a3a:2,#e8dcc0:2,#ffffff'),
      treeSpecies: W('silver-maple:4,maple:3,honey-locust:3,green-ash:3,linden,callery-pear,bur-oak'),
      streetLamps: 'cobra',
    },
    {
      id: 'chi-loop', name: 'Chicago Loop & Lakefront', color: '#c9c2b0',
      lots: {
        residential: { estate: [12, 38], low: [6, 30], medium: [15, 38], high: [40, 50] },
        commercial: { low: [8, 30], medium: [20, 40], high: [60, 60] },
        office: { low: [15, 30], medium: [30, 45], high: [50, 60] },
        industrial: { low: [15, 30], medium: [30, 45], high: [60, 60] },
      },
      wallColors: W('#e8e2d2:3,#d8d0bc:2,#c9c4b8:2'),
      wallMaterials: W('terra-cotta:4,brick:4,stone:3,glass:4,greystone'),
      [BRICKS]: W('#8a3a2e:3,#6b4a3a:3,#9a5a3a:2,#c9a46a:2'),
      roofTypes: W('flat:10'), roofColors: W('#3a3d42:3,#5a5d62:2'),
      roofMaterials: W('membrane:10'),
      windowStyles: W('double-hung-1over1:4,curtain-wall:4,arched:2,ribbon:2'),
      trimColors: W('#2f4a3a:3,#5a4a3a:2,#1f2226:3,#e8e2d2'),
      treeSpecies: W('honey-locust:4,linden:3,ginkgo:2,elm'),
      streetLamps: 'cobra',
    },
  );
  const CHF = (s) => F(s).map((f) => Object.assign(f, { biome: 'chi-flats' }));
  const CHB = (s) => F(s).map((f) => Object.assign(f, { biome: 'chi-bungalow' }));
  const CHL = (s) => F(s).map((f) => Object.assign(f, { biome: 'chi-loop' }));
  const CHI_SHOPS = W('general:4,liquor:3,takeout:2,cleaners:2,salon:2,pizza,tax');
  // a Chicago flat: standing alone across a gangway (no street wall), behind a front yard, on a
  // raised basement with stairs up to the first floor
  const GANG = { driveway: 0, notch: 0, yardTrees: [0, 1], porchKinds: [['stoop', 1]] };
  buildingTypes.push(
    // Chicago Flats: houses and flats
    T(Object.assign({ id: 'chf-greystone-house', name: 'Greystone house (Chicago)', bow: 'angled', bowShare: 0.7, turret: 0.4, grand: true, cornice: true, foundation: 1.3, fills: CHF('residential/estate:3'), floors: [3, 3], floorHeight: 3.5, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 9, maxWidth: 13, minDepth: 16, maxDepth: 20, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['greystone'], odds: { porch: 1, chimney: 0.4, dormers: 0.3 } }, GANG)),
    T(Object.assign({ id: 'chf-queen-anne-mansion', name: 'Queen Anne brick mansion (Chicago)', bow: 'round', bowShare: 0.7, turret: 0.7, grand: true, foundation: 1.0, fills: CHF('residential/estate:2'), floors: [3, 3], floorHeight: 3.4, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 10, maxWidth: 13, minDepth: 15, maxDepth: 19, roofTypes: ['cross-gable', 'hip'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.8, dormers: 0.6 } }, GANG, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chf-classical-house', name: 'Classical Revival brick house (Chicago)', grand: true, cornice: true, foundation: 1.0, fills: CHF('residential/estate:2'), floors: [2, 3], floorHeight: 3.4, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 10, maxWidth: 13, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.6, dormers: 0.5 } }, GANG, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'chf-frame-cottage', name: 'Frame workers’ cottage (Chicago)', foundation: 1.3, fills: CHF('residential/low:4'), floors: [1, 1], floorHeight: 3.3, setbacks: { front: 4.5, side: 0.6, rear: 14 }, minWidth: 5.5, maxWidth: 6.4, minDepth: 11, maxDepth: 15, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding', 'wood-siding'], odds: { porch: 1, chimney: 0.4, dormers: 0.2 } }, GANG)),
    T(Object.assign({ id: 'chf-brick-cottage', name: 'Brick workers’ cottage (Chicago)', cornice: true, foundation: 1.3, fills: CHF('residential/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 4.5, side: 0.6, rear: 14 }, minWidth: 5.5, maxWidth: 6.4, minDepth: 11, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.3, dormers: 0 } }, GANG)),
    T(Object.assign({ id: 'chf-frame-victorian', name: 'Frame Victorian house (Chicago)', foundation: 1.0, fills: CHF('residential/low:2'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 4.5, side: 0.6, rear: 14 }, minWidth: 5.8, maxWidth: 6.4, minDepth: 12, maxDepth: 15, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding'], odds: { porch: 1, chimney: 0.3, dormers: 0.2 } }, GANG, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chf-greystone-two-flat', name: 'Greystone two-flat (Chicago)', bow: 'angled', bowShare: 0.85, cornice: true, foundation: 1.3, fills: CHF('residential/medium:4'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['greystone'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG)),
    T(Object.assign({ id: 'chf-brick-two-flat', name: 'Brick two-flat (Chicago)', bow: 'angled', bowShare: 0.55, cornice: true, foundation: 1.2, fills: CHF('residential/medium:4'), floors: [2, 2], floorHeight: 3.3, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG)),
    T(Object.assign({ id: 'chf-frame-two-flat', name: 'Frame two-flat (Chicago)', stackedPorches: true, foundation: 1.0, fills: CHF('residential/medium:2'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 14, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['clapboard', 'vinyl-siding'], odds: { porch: 1, chimney: 0.2, dormers: 0.1 } }, GANG, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chf-three-flat', name: 'Three-flat (Chicago)', bow: 'angled', bowShare: 0.7, cornice: true, foundation: 1.2, fills: CHF('residential/medium:3'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 17, maxDepth: 21, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['greystone', 'brick', 'brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG)),
    T({ id: 'chf-courtyard-building', name: 'Courtyard apartment building (Chicago)', court: 0.85, cornice: true, foundation: 0.8, fills: CHF('residential/high:4'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 4, side: 0.6, rear: 8 }, driveway: 0, minWidth: 28, maxWidth: 44, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'chf-four-plus-one', name: 'Four-plus-one apartments (Chicago)', fills: CHF('residential/high:2'), floors: [5, 5], floorHeight: 2.9, setbacks: { front: 4, side: 1, rear: 8 }, driveway: 0, minWidth: 22, maxWidth: 36, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.6 } }),
    // Chicago Flats: streetcar-street shops, offices, works
    T({ id: 'chf-store-and-flats', name: 'Store-and-flats (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: CHI_SHOPS, fills: CHF('commercial/low:4'), floors: [2, 2], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 6.5, maxWidth: 8, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick', 'greystone'] }),
    T({ id: 'chf-corner-tavern', name: 'Corner tavern with flats over (Chicago)', streetWall: true, flush: true, cornice: true, character: 'restaurant', fills: CHF('commercial/low:2'), floors: [2, 2], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 6.5, maxWidth: 8, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'chf-taxpayer-row', name: 'One-storey taxpayer shops (Chicago)', streetWall: true, flush: true, character: 'shop', trades: CHI_SHOPS, fills: CHF('commercial/low:2,commercial/medium:1'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 15, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick', 'terra-cotta'] }),
    T({ id: 'chf-streetcar-block', name: 'Streetcar-street commercial block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: CHI_SHOPS, bow: 'round', bowShare: 0, fills: CHF('commercial/medium:4'), floors: [3, 3], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick', 'greystone'] }),
    T({ id: 'chf-terra-cotta-block', name: 'Terra-cotta commercial block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: CHI_SHOPS, fills: CHF('commercial/medium:2'), floors: [2, 2], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['terra-cotta'] }),
    T({ id: 'chf-department-store', name: 'Six-corners department store (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: CHF('commercial/high:3'), floors: [4, 6], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['terra-cotta'] }),
    T({ id: 'chf-movie-palace', name: 'Movie palace (Chicago)', streetWall: true, flush: true, cornice: true, character: 'hall', fills: CHF('commercial/high:2'), floors: [3, 3], floorHeight: 5.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 22, maxWidth: 30, minDepth: 28, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['arched', 'small-punched'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chf-storefront-office', name: 'Storefront office (Chicago)', streetWall: true, flush: true, cornice: true, character: 'office', fills: CHF('office/low:3'), floors: [2, 2], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 6.5, maxWidth: 8, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['brick'] }),
    T({ id: 'chf-office-two-flat', name: 'Two-flat turned offices (Chicago)', streetWall: true, flush: true, cornice: true, character: 'office', fills: CHF('office/low:2'), floors: [2, 3], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 6.5, maxWidth: 8, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['greystone', 'brick'] }),
    T({ id: 'chf-neighbourhood-bank', name: 'Neighbourhood bank and offices (Chicago)', streetWall: true, flush: true, cornice: true, stoneBase: 1, character: 'office', fills: CHF('office/medium:4'), floors: [4, 6], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 13, maxWidth: 15, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone', 'terra-cotta'] }),
    T({ id: 'chf-neighbourhood-tower', name: 'Neighbourhood office tower (Chicago)', streetWall: true, flush: true, cornice: true, stoneBase: 1, character: 'office', fills: CHF('office/high:3'), floors: [10, 14], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['terra-cotta', 'stone'], odds: { decoCrown: 0.3 } }),
    T({ id: 'chf-loft-offices', name: 'Factory loft turned offices (Chicago)', streetWall: true, flush: true, cornice: true, character: 'office', fills: CHF('office/high:2'), floors: [5, 6], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'] }),
    T({ id: 'chf-alley-garage', name: 'Brick alley garage (Chicago)', character: 'workshop', fills: CHF('industrial/low:3'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 1, side: 0, rear: 3 }, driveway: 0, minWidth: 9, maxWidth: 12, minDepth: 12, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'chf-bow-truss-shop', name: 'Bow-truss workshop (Chicago)', character: 'workshop', fills: CHF('industrial/low:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 1, side: 0, rear: 3 }, driveway: 0, minWidth: 10, maxWidth: 12, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'chf-factory-loft', name: 'Brick factory loft (Chicago)', character: 'factory', streetWall: true, cornice: true, fills: CHF('industrial/medium:4'), floors: [4, 6], floorHeight: 4.0, setbacks: { front: 2, side: 0, rear: 4 }, driveway: 0, minWidth: 22, maxWidth: 30, minDepth: 24, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { waterTower: 0.3 } }),
    T({ id: 'chf-bottling-plant', name: 'Brick bottling plant (Chicago)', character: 'factory', fills: CHF('industrial/medium:2'), floors: [2, 3], floorHeight: 4.6, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 0, minWidth: 22, maxWidth: 30, minDepth: 24, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'chf-concrete-warehouse', name: 'Concrete warehouse on a siding (Chicago)', character: 'warehouse', fills: CHF('industrial/high:3'), floors: [6, 8], floorHeight: 4.0, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 58, minDepth: 40, maxDepth: 70, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete'], odds: { waterTower: 0.3 } }),
    T({ id: 'chf-sawtooth-plant', name: 'Sawtooth-roof plant (Chicago)', character: 'factory', fills: CHF('industrial/high:2'), floors: [1, 1], floorHeight: 6.5, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 4, minWidth: 40, maxWidth: 58, minDepth: 40, maxDepth: 70, roofTypes: ['shed', 'flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),

    // Chicago Bungalow Belt
    T({ id: 'chb-prairie-house', name: 'Prairie School house (Chicago)', grand: true, deepEaves: true, foundation: 0.5, fills: CHB('residential/estate:3'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 7, side: 2, rear: 14 }, driveway: 0, minWidth: 14, maxWidth: 19, minDepth: 11, maxDepth: 15, roofTypes: ['hip'], windowStyles: ['casement'], wallMaterials: ['stucco', 'brick'], yardTrees: [1, 3], notch: 0.3, porchKinds: [['deck', 1]], odds: { porch: 1, chimney: 0.9, dormers: 0 } }),
    T({ id: 'chb-tudor-house', name: 'Tudor Revival brick house (Chicago)', grand: true, foundation: 0.6, fills: CHB('residential/estate:2'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 7, side: 2, rear: 14 }, driveway: 0, minWidth: 12, maxWidth: 17, minDepth: 11, maxDepth: 14, roofTypes: ['cross-gable', 'gable'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['brick', 'brick', 'half-timber'], yardTrees: [1, 3], notch: 0.3, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.9, dormers: 0.3 } }),
    T(Object.assign({ id: 'chb-bungalow', name: 'Chicago bungalow', bow: ['angled', 'angled', 'square'], bowShare: 0.6, foundation: 1.0, fills: CHB('residential/low:6'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 6, side: 0.6, rear: 14 }, minWidth: 7, maxWidth: 8.4, minDepth: 15, maxDepth: 18, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.6, dormers: 0.75 } }, GANG, { porchKinds: [['stoop', 2], ['door', 1]] })),
    T(Object.assign({ id: 'chb-brick-georgian', name: 'Brick Georgian (Chicago)', foundation: 0.8, fills: CHB('residential/low:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 0.6, rear: 14 }, minWidth: 7.5, maxWidth: 8.4, minDepth: 9, maxDepth: 11, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.5, dormers: 0 } }, GANG, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'chb-cape-cod', name: 'Postwar Cape Cod (Chicago)', foundation: 0.6, fills: CHB('residential/low:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 6, side: 0.6, rear: 14 }, minWidth: 7.5, maxWidth: 8.4, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['brick', 'vinyl-siding'], odds: { porch: 1, chimney: 0.5, dormers: 0.9 } }, GANG, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'chb-belt-two-flat', name: 'Bungalow-belt two-flat (Chicago)', cornice: true, foundation: 1.0, fills: CHB('residential/medium:4'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 6, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 15, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG, { stackedPorches: true, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chb-duplex', name: 'Brick duplex (Chicago)', semi: true, foundation: 0.6, fills: CHB('residential/medium:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 10, maxDepth: 12, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG, { porchKinds: [['door', 1]] })),
    T({ id: 'chb-courtyard-apartments', name: 'Belt courtyard apartments (Chicago)', court: 0.85, cornice: true, foundation: 0.8, fills: CHB('residential/high:3'), floors: [3, 3], floorHeight: 3.1, setbacks: { front: 4, side: 0.6, rear: 8 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'chb-postwar-walkup', name: 'Postwar walk-up apartments (Chicago)', fills: CHB('residential/high:2'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 4, side: 1, rear: 8 }, driveway: 0, minWidth: 18, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.7 } }),
    T({ id: 'chb-taxpayer-row', name: 'Arterial taxpayer shops (Chicago)', streetWall: true, flush: true, character: 'shop', trades: CHI_SHOPS, fills: CHB('commercial/low:4'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 9, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick', 'terra-cotta'] }),
    T({ id: 'chb-corner-tavern', name: 'Belt corner tavern (Chicago)', streetWall: true, flush: true, cornice: true, character: 'restaurant', fills: CHB('commercial/low:2'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 9, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'chb-shops-and-offices', name: 'Shops-and-offices block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: CHI_SHOPS, fills: CHB('commercial/medium:4'), floors: [2, 2], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chb-commercial-block', name: 'Brick commercial block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: CHI_SHOPS, fills: CHB('commercial/medium:2'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'chb-outlying-store', name: 'Outlying department store (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: CHB('commercial/high:3'), floors: [3, 5], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 30, maxWidth: 44, minDepth: 30, maxDepth: 46, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chb-supermarket', name: 'Supermarket (Chicago)', character: 'shop', trades: W('general'), fills: CHB('commercial/high:2'), floors: [1, 1], floorHeight: 5.5, setbacks: { front: 18, side: 2, rear: 4 }, driveway: 6, minWidth: 30, maxWidth: 40, minDepth: 30, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick'] }),
    T({ id: 'chb-professional-office', name: 'Brick professional office (Chicago)', character: 'office', fills: CHB('office/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 4, side: 1, rear: 6 }, driveway: 0, minWidth: 9, maxWidth: 12, minDepth: 12, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['picture', 'ribbon'], wallMaterials: ['brick'] }),
    T({ id: 'chb-bungalow-office', name: 'Bungalow turned office (Chicago)', character: 'office', foundation: 1.0, fills: CHB('office/low:2'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 4, side: 1, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 9, minDepth: 14, maxDepth: 18, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], porchKinds: [['stoop', 1]], odds: { dormers: 0.6 } }),
    T({ id: 'chb-outlying-bank', name: 'Outlying bank (Chicago)', character: 'office', streetWall: true, flush: true, cornice: true, stoneBase: 1, fills: CHB('office/medium:4'), floors: [2, 4], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 16, maxWidth: 20, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['stone'] }),
    T({ id: 'chb-terminal-office', name: 'Office building at the L terminal (Chicago)', character: 'office', streetWall: true, flush: true, cornice: true, fills: CHB('office/high:3'), floors: [8, 12], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chb-modern-slab', name: 'Modern office slab (Chicago)', character: 'office', fills: CHB('office/high:2'), floors: [8, 12], floorHeight: 3.6, setbacks: { front: 8, side: 2, rear: 6 }, driveway: 0, minWidth: 22, maxWidth: 30, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['concrete', 'glass'] }),
    T({ id: 'chb-auto-body', name: 'Auto body shop (Chicago)', character: 'workshop', fills: CHB('industrial/low:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 4, minWidth: 12, maxWidth: 15, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'chb-garage-row', name: 'Row of rental garages (Chicago)', character: 'workshop', fills: CHB('industrial/low:2'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 4, minWidth: 12, maxWidth: 15, minDepth: 7, maxDepth: 9, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'chb-postwar-plant', name: 'Postwar plant (Chicago)', character: 'factory', fills: CHB('industrial/medium:3'), floors: [1, 1], floorHeight: 6.5, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 6, minWidth: 30, maxWidth: 44, minDepth: 30, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['brick', 'metal-panel'] }),
    T({ id: 'chb-truck-terminal', name: 'Truck terminal (Chicago)', character: 'warehouse', fills: CHB('industrial/medium:2'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 14, side: 3, rear: 6 }, driveway: 8, minWidth: 30, maxWidth: 44, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'brick'] }),
    T({ id: 'chb-meatpacking-plant', name: 'Meatpacking plant (Chicago)', character: 'factory', fills: CHB('industrial/high:3'), floors: [4, 6], floorHeight: 4.2, setbacks: { front: 8, side: 4, rear: 8 }, driveway: 6, minWidth: 50, maxWidth: 80, minDepth: 40, maxDepth: 80, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'], odds: { waterTower: 0.4 } }),
    T({ id: 'chb-rail-shops', name: 'Railway car shops (Chicago)', character: 'factory', fills: CHB('industrial/high:2'), floors: [1, 1], floorHeight: 9.0, setbacks: { front: 8, side: 4, rear: 8 }, driveway: 6, minWidth: 50, maxWidth: 80, minDepth: 30, maxDepth: 60, roofTypes: ['gable'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),

    // Chicago Loop & Lakefront
    T({ id: 'chl-gold-coast-mansion', name: 'Gold Coast mansion (Chicago)', bow: 'round', bowShare: 0.6, turret: 0.6, grand: true, cornice: true, foundation: 1.2, fills: CHL('residential/estate:3'), floors: [3, 4], floorHeight: 3.6, setbacks: { front: 4, side: 0, rear: 10 }, driveway: 0, minWidth: 10, maxWidth: 14, minDepth: 15, maxDepth: 20, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['greystone', 'brick', 'brownstone'], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 1, chimney: 0.6, dormers: 0.5 } }),
    T({ id: 'chl-georgian-town-mansion', name: 'Georgian Revival town mansion (Chicago)', grand: true, cornice: true, foundation: 0.8, fills: CHL('residential/estate:2'), floors: [4, 4], floorHeight: 3.5, setbacks: { front: 4, side: 0, rear: 10 }, driveway: 0, minWidth: 10, maxWidth: 14, minDepth: 14, maxDepth: 18, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], notch: 0, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.8, dormers: 0.5 } }),
    T({ id: 'chl-brick-row', name: 'Brick row house (Chicago)', rowHouse: true, streetWall: true, flush: true, cornice: true, bow: 'angled', bowShare: 0.6, foundation: 1.2, fills: CHL('residential/low:4'), floors: [3, 3], floorHeight: 3.3, setbacks: { front: 3, side: 0, rear: 8 }, driveway: 0, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'greystone'], yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 1, chimney: 0.3, dormers: 0.5 } }),
    T({ id: 'chl-new-townhouse-row', name: 'New townhouse row (Chicago)', rowHouse: true, streetWall: true, flush: true, cornice: true, foundation: 0.8, fills: CHL('residential/low:2'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 3, side: 0, rear: 8 }, driveway: 0, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]] }),
    T({ id: 'chl-six-flat', name: 'Vintage six-flat (Chicago)', cornice: true, foundation: 1.0, fills: CHL('residential/medium:4'), floors: [3, 4], floorHeight: 3.2, setbacks: { front: 3, side: 0.6, rear: 8 }, driveway: 0, minWidth: 12, maxWidth: 14, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick', 'greystone'], notch: 0, porchKinds: [['stoop', 1]] }),
    T({ id: 'chl-midrise-condo', name: 'Concrete mid-rise condominium (Chicago)', fills: CHL('residential/medium:2'), floors: [8, 10], floorHeight: 3.0, setbacks: { front: 3, side: 0.6, rear: 8 }, driveway: 0, minWidth: 12, maxWidth: 14, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['concrete', 'glass'], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.9 } }),
    T({ id: 'chl-lakefront-coop', name: 'Lakefront co-op tower (Chicago)', cornice: true, stoneBase: 1, fills: CHL('residential/high:3'), floors: [12, 20], floorHeight: 3.3, setbacks: { front: 4, side: 2, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 36, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'brick'], notch: 0, porchKinds: [['door', 1]], odds: { waterTower: 0.35 } }),
    T({ id: 'chl-steel-glass-apartments', name: 'Steel-and-glass apartment slab (Chicago)', fills: CHL('residential/high:2'), floors: [20, 26], floorHeight: 2.9, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 34, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'chl-balcony-tower', name: 'Concrete balcony tower (Chicago)', fills: CHL('residential/high:2'), floors: [20, 30], floorHeight: 2.9, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 34, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete'], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 1 } }),
    T({ id: 'chl-glass-condo-tower', name: 'Glass condominium tower (Chicago)', minLot: [36, 44], fills: CHL('residential/high:2'), floors: [30, 55], floorHeight: 3.1, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 32, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], notch: 0, porchKinds: [['door', 1]], stoneBase: 1, odds: { balconies: 0.5 } }),
    T({ id: 'chl-river-north-shops', name: 'River North brick shops (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('gallery:3,boutique:2,general,takeout'), fills: CHL('commercial/low:4'), floors: [2, 3], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'chl-garage-shops', name: 'Shops under a parking garage (Chicago)', streetWall: true, flush: true, character: 'shop', trades: W('general:2,takeout,phones'), fills: CHL('commercial/low:2'), floors: [6, 8], floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 26, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete'] }),
    T({ id: 'chl-loft-store', name: 'Loft-store with a cast-iron front (Chicago)', streetWall: true, flush: true, cornice: true, castIron: true, character: 'shop', trades: W('general:2,boutique,gallery'), fills: CHL('commercial/medium:4'), floors: [5, 8], floorHeight: 3.9, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 20, minDepth: 24, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chl-state-street-store', name: 'Terra-cotta department store (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: CHL('commercial/high:3'), floors: [10, 14], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 58, minDepth: 40, maxDepth: 56, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['terra-cotta'] }),
    T({ id: 'chl-grand-hotel', name: 'Grand hotel round a light court (Chicago)', streetWall: true, flush: true, cornice: true, stoneBase: 1, court: 0.7, character: 'hotel', fills: CHL('commercial/high:2'), floors: [20, 25], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 58, minDepth: 36, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'stone'], odds: { waterTower: 0.3 } }),
    T({ id: 'chl-stone-office-block', name: 'Brick-and-stone office block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'office', fills: CHL('office/low:4'), floors: [5, 8], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brick', 'stone', 'brownstone'] }),
    T({ id: 'chl-chicago-school-office', name: 'Chicago School office round a light court (Chicago)', streetWall: true, flush: true, cornice: true, stoneBase: 1, court: 0.6, character: 'office', fills: CHL('office/medium:4'), floors: [12, 18], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 26, maxWidth: 30, minDepth: 30, maxDepth: 42, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chl-base-and-tower', name: 'Base-and-tower skyscraper (Chicago)', streetWall: true, flush: true, cornice: true, stepBack: true, tiers: [[0.6, 11]], character: 'office', fills: CHL('office/high:3'), floors: [32, 44], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 48, minDepth: 40, maxDepth: 56, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stone', 'terra-cotta'], stoneBase: 1, odds: { decoCrown: 0.8 } }),
    T({ id: 'chl-steel-glass-slab', name: 'Steel-and-glass slab on a plaza (Chicago)', character: 'office', fills: CHL('office/high:2,office/medium:1'), floors: [30, 50], floorHeight: 3.9, setbacks: { front: 14, side: 6, rear: 4 }, driveway: 0, minWidth: 26, maxWidth: 34, minDepth: 26, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'metal-panel'] }),
    T({ id: 'chl-glass-supertall', name: 'Glass supertall (Chicago)', character: 'office', minLot: [44, 50], fills: CHL('office/high:1'), floors: [60, 80], floorHeight: 4.0, setbacks: { front: 10, side: 6, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 38, minDepth: 30, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'metal-panel'], stepBack: true, tiers: [[0.45, 3], [0.75, 3]], stoneBase: 1 }),
    T({ id: 'chl-parking-garage', name: 'Loop parking garage (Chicago)', streetWall: true, flush: true, character: 'warehouse', fills: CHL('industrial/low:3'), floors: [5, 8], floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 20, minDepth: 26, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'brick'] }),
    T({ id: 'chl-loading-dock', name: 'Alley loading-dock building (Chicago)', streetWall: true, flush: true, character: 'warehouse', fills: CHL('industrial/low:2'), floors: [2, 3], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'chl-timber-warehouse', name: 'Heavy-timber brick warehouse (Chicago)', streetWall: true, flush: true, cornice: true, character: 'warehouse', fills: CHL('industrial/medium:4'), floors: [6, 8], floorHeight: 3.9, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { fireEscape: 0.6, waterTower: 0.4 } }),
    T({ id: 'chl-cold-storage', name: 'Brick cold-storage block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'warehouse', fills: CHL('industrial/medium:2'), floors: [6, 6], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['brick'] }),
    T({ id: 'chl-catalogue-warehouse', name: 'Concrete catalogue warehouse (Chicago)', character: 'warehouse', fills: CHL('industrial/high:3'), floors: [8, 12], floorHeight: 4.0, setbacks: { front: 2, side: 2, rear: 4 }, driveway: 0, minWidth: 44, maxWidth: 58, minDepth: 44, maxDepth: 58, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete'], odds: { waterTower: 0.4 } }),
    T({ id: 'chl-power-station', name: 'Riverside power station (Chicago)', character: 'factory', fills: CHL('industrial/high:2'), floors: [3, 3], floorHeight: 8.0, setbacks: { front: 4, side: 3, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 58, minDepth: 30, maxDepth: 50, roofTypes: ['flat', 'gable'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }),
  );
  // ---- New Orleans (NEW_ORLEANS_PACKS_PLAN.md): French Quarter, Shotgun Neighbourhoods, Garden District ----
  // The old Creole city built to the sidewalk in stucco and soft brick under iron galleries and
  // balconies, every opening shuttered; the shotgun streets raised on brick piers in strong colours;
  // the Garden District's raised houses and galleried mansions behind iron fences under live oaks.
  // Generic: nothing copied.
  biomes.push(
    {
      id: 'nola-quarter', name: 'NOLA French Quarter', color: '#d9a066',
      lots: {
        residential: { estate: [18, 30], low: [9, 24], medium: [8.5, 26], high: [24, 30] },
        commercial: { low: [9, 22], medium: [10, 26], high: [30, 36] },
        office: { low: [9, 26], medium: [16, 30], high: [30, 40] },
        industrial: { low: [10, 26], medium: [20, 36], high: [36, 40] },
      },
      // lime-washed stucco in earth and mineral colours
      wallColors: W('#d9a066:3,#e8d2a8:3,#f0e2c4:2,#e0a088:2,#d8a0a0:2,#c87a5a,#ecd98a:2,#a8b08a,#9aa8b0'),
      wallMaterials: W('stucco:6,brick:3,clapboard:2'),
      [BRICKS]: W('#b8603e:4,#c4704a:3,#a85a3e:2,#d08a5e'),
      roofTypes: W('gable:4,hip:4,flat:2'), roofColors: W('#4f5a66:4,#5a5f66:2,#a8603f:2,#6a6e72'),
      roofMaterials: W('slate:6,clay-tile:2,standing-seam-metal:2'),
      windowStyles: W('double-hung-6over6:5,arched:2,double-hung-2over2:2'),
      trimColors: W('#f0e8d8:4,#2f4a3a:3,#1f2226:2,#e8dcc0'),
      shutterColors: W('#2f4a3a:6,#1f2e26:3,#5a2a24,#4a3a2e,#4a5a6a'),
      treeSpecies: W('crape-myrtle:3,banana:3,palm:2,magnolia,live-oak'),
      streetLamps: 'gas',
    },
    {
      id: 'nola-shotgun', name: 'NOLA Shotgun Neighbourhoods', color: '#9a7ab0',
      lots: {
        residential: { estate: [18, 37], low: [7.6, 37], medium: [10.5, 37], high: [10.5, 37] },
        commercial: { low: [9, 20], medium: [9, 30], high: [30, 40] },
        office: { low: [9, 30], medium: [15, 30], high: [24, 36] },
        industrial: { low: [12, 30], medium: [24, 40], high: [45, 60] },
      },
      // weatherboard in strong colours: butter yellow, lavender, turquoise, coral, mint, salmon, sky
      wallColors: W('#f0d270:3,#b8a0d0:3,#6ac0c0:2,#f08a70:2,#a8e0b8:2,#f0a888:2,#90c0e8:2,#f4f0e6:2,#e88aa8'),
      wallMaterials: W('clapboard:5,wood-siding:4,stucco,shingle'),
      [BRICKS]: W('#a85a3e:3,#8a4a3a:2,#c4704a'),
      roofTypes: W('hip:5,gable:4'), roofColors: W('#5a5d62:3,#7a7d80:2,#4f5a66:2,#6a4a3a'),
      roofMaterials: W('asphalt-shingle:4,standing-seam-metal:4,slate'),
      windowStyles: W('double-hung-2over2:6,double-hung-6over6:2,arched'),
      trimColors: W('#ffffff:5,#f0e8d8:2,#2f4a3a,#5a3a6a,#3a5a6a'),
      shutterColors: W('#2f4a3a:3,#ffffff:2,#3a5a6a:2,#5a6a4a,#1f2e26,#7a3a4a'),
      treeSpecies: W('crape-myrtle:5,live-oak:2,banana:3,bald-cypress,hackberry,palm'),
    },
    {
      id: 'nola-garden', name: 'NOLA Garden District & Uptown', color: '#5a8a5a',
      lots: {
        residential: { estate: [30, 45], low: [15, 37], medium: [12, 37], high: [18, 37] },
        commercial: { low: [9, 30], medium: [12, 30], high: [40, 50] },
        office: { low: [15, 37], medium: [18, 36], high: [30, 45] },
        industrial: { low: [12, 30], medium: [24, 40], high: [45, 60] },
      },
      wallColors: W('#f4f0e6:5,#e8e4da:3,#d8d8d0:2,#f0d890:2,#b8c8a8:2,#f0d0c8,#d8c8b0'),
      wallMaterials: W('clapboard:6,wood-siding:2,stucco:2,shingle,brick'),
      [BRICKS]: W('#a85a3e:3,#8a4a3a:2'),
      roofTypes: W('hip:6,gable:3,cross-gable:2'), roofColors: W('#4f5a66:4,#5a5d62:2,#6a4a3a,#a8603f'),
      roofMaterials: W('slate:5,standing-seam-metal:3,asphalt-shingle:2,clay-tile'),
      windowStyles: W('double-hung-6over6:4,double-hung-2over2:4,bay'),
      trimColors: W('#ffffff:6,#f0e8d8:2,#2f4a3a:2'),
      shutterColors: W('#2f4a3a:6,#1f2226:2,#ffffff,#4a5a4a'),
      treeSpecies: W('live-oak:6,magnolia:3,crape-myrtle:3,palm,banana'),
      sidewalks: 'brick',
    },
  );
  const NFQ = (s) => F(s).map((f) => Object.assign(f, { biome: 'nola-quarter' }));
  const NSG = (s) => F(s).map((f) => Object.assign(f, { biome: 'nola-shotgun' }));
  const NGD = (s) => F(s).map((f) => Object.assign(f, { biome: 'nola-garden' }));
  const NOLA_SHOPS = W('gifts:3,antique:3,gallery:2,books,icecream,boutique');
  const NOLA_CORNER = W('general:4,takeout:2,cleaners,liquor');
  // the Quarter: wall to wall at the sidewalk, no yards, shutters on everything
  const QWALL = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, yardTrees: [0, 0], notch: 0, shutters: 'mixed', porchKinds: [['door', 1]] };
  // a shotgun street: up on piers on a narrow lot, close to the sidewalk, a narrow alley down one side
  const SHOT = { setbacks: { front: 2, side: 0.9, rear: 10 }, driveway: 0, yardTrees: [0, 1], notch: 0, shutters: 'louvered', shutterShare: 0.85, porchKinds: [['stoop', 3], ['door', 1]] };
  buildingTypes.push(
    // NOLA French Quarter
    T(Object.assign({ id: 'nfq-courtyard-mansion', name: 'Creole courtyard townhouse (New Orleans)', grand: true, cornice: true, fills: NFQ('residential/estate:3'), floors: [3, 3], floorHeight: 4.0, minWidth: 16, maxWidth: 18, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['stucco', 'stucco', 'brick'], odds: { ironGallery: 0.4, ironBalcony: 0.9, chimney: 0.6 } }, QWALL, { ironGallery: 'double' })),
    T(Object.assign({ id: 'nfq-american-townhouse', name: 'American townhouse (New Orleans)', cornice: true, fills: NFQ('residential/estate:2'), floors: [3, 3], floorHeight: 3.9, minWidth: 9, maxWidth: 10, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], odds: { ironBalcony: 0.85, chimney: 0.8 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-creole-cottage', name: 'Creole cottage (New Orleans)', fills: NFQ('residential/low:5'), floors: [1, 1], floorHeight: 3.7, foundation: 0.3, minWidth: 8.4, maxWidth: 9, minDepth: 7, maxDepth: 8, roofTypes: ['gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'stucco', 'clapboard'], odds: { porch: 1, dormers: 0.9, chimney: 0.8 } }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-two-bay-cottage', name: 'Two-bay Creole cottage (New Orleans)', fills: NFQ('residential/low:2'), floors: [1, 1], floorHeight: 3.6, foundation: 0.3, minWidth: 6, maxWidth: 6.5, minDepth: 7, maxDepth: 8, roofTypes: ['gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'clapboard'], odds: { porch: 1, dormers: 0.7, chimney: 0.6 } }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-creole-townhouse', name: 'Creole townhouse (New Orleans)', cornice: true, fills: NFQ('residential/medium:4'), floors: [2, 3], tallShare: 0.6, floorHeight: 3.9, minWidth: 8, maxWidth: 8.5, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['stucco'], odds: { ironBalcony: 0.85, chimney: 0.7 } }, QWALL)),
    T(Object.assign({ id: 'nfq-greek-townhouse', name: 'Greek Revival townhouse (New Orleans)', cornice: true, fills: NFQ('residential/medium:3'), floors: [3, 3], floorHeight: 3.8, minWidth: 8, maxWidth: 8.5, minDepth: 13, maxDepth: 16, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], odds: { ironBalcony: 0.75, chimney: 0.8 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-double-gallery-townhouse', name: 'Townhouse under a double iron gallery (New Orleans)', cornice: true, fills: NFQ('residential/medium:2'), floors: [3, 3], floorHeight: 3.8, minWidth: 8, maxWidth: 8.5, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'brick'], odds: { chimney: 0.6 } }, QWALL, { ironGallery: 'double' })),
    T(Object.assign({ id: 'nfq-townhouse-row', name: 'Row of brick townhouses under one roof (New Orleans)', rowHouse: true, cornice: true, fills: NFQ('residential/high:3'), floors: [4, 4], floorHeight: 3.6, minWidth: 22, maxWidth: 30, minDepth: 13, maxDepth: 17, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], odds: { ironGallery: 0.5, ironBalcony: 0.9, chimney: 0.8 } }, QWALL, { ironGallery: 'double', shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-courtyard-apartments', name: 'Stucco apartments round a courtyard (New Orleans)', fills: NFQ('residential/high:1'), floors: [4, 5], floorHeight: 3.1, minWidth: 22, maxWidth: 28, minDepth: 18, maxDepth: 24, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['stucco'], odds: { ironBalcony: 1 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-store-house', name: 'Creole store-house (New Orleans)', cornice: true, character: 'shop', trades: NOLA_SHOPS, fills: NFQ('commercial/low:4'), floors: [2, 2], floorHeight: 4.0, minWidth: 8, maxWidth: 9, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['stucco', 'brick'], odds: { ironBalcony: 0.85 } }, QWALL)),
    T(Object.assign({ id: 'nfq-corner-store-house', name: 'Store-house under an iron gallery (New Orleans)', cornice: true, character: 'shop', trades: NOLA_SHOPS, fills: NFQ('commercial/low:2'), floors: [2, 2], floorHeight: 4.0, minWidth: 8, maxWidth: 9, minDepth: 14, maxDepth: 18, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'brick'] }, QWALL, { ironGallery: 'single' })),
    T(Object.assign({ id: 'nfq-gallery-shop-townhouse', name: 'Shop townhouse under a double gallery (New Orleans)', cornice: true, character: 'shop', trades: NOLA_SHOPS, fills: NFQ('commercial/medium:4'), floors: [3, 3], floorHeight: 3.9, minWidth: 9, maxWidth: 12, minDepth: 15, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'storefront'], wallMaterials: ['brick', 'stucco'] }, QWALL, { ironGallery: 'double', shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-creole-bar', name: 'Bar in a Creole building (New Orleans)', cornice: true, character: 'restaurant', fills: NFQ('commercial/medium:2'), floors: [2, 2], floorHeight: 4.0, minWidth: 9, maxWidth: 12, minDepth: 14, maxDepth: 20, roofTypes: ['hip', 'gable', 'flat'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'brick'], odds: { ironBalcony: 0.8 } }, QWALL)),
    T(Object.assign({ id: 'nfq-grand-hotel', name: 'Grand hotel under two iron galleries (New Orleans)', cornice: true, stoneBase: 1, character: 'hotel', fills: NFQ('commercial/high:3'), floors: [6, 8], floorHeight: 3.6, minWidth: 28, maxWidth: 34, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'stucco'] }, QWALL, { ironGallery: 'double', shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-motor-hotel', name: 'Motor hotel in the Creole manner (New Orleans)', character: 'hotel', fills: NFQ('commercial/high:1'), floors: [4, 5], floorHeight: 3.2, minWidth: 28, maxWidth: 34, minDepth: 24, maxDepth: 30, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco'], odds: { ironBalcony: 1 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-townhouse-offices', name: 'Creole townhouse turned offices (New Orleans)', cornice: true, character: 'office', fills: NFQ('office/low:3'), floors: [3, 3], floorHeight: 3.8, minWidth: 8, maxWidth: 9, minDepth: 13, maxDepth: 17, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'brick'], odds: { ironBalcony: 0.7 } }, QWALL)),
    T(Object.assign({ id: 'nfq-greek-bank', name: 'Greek Revival bank (New Orleans)', cornice: true, grand: true, character: 'office', fills: NFQ('office/medium:3'), floors: [2, 3], floorHeight: 4.6, minWidth: 14, maxWidth: 18, minDepth: 18, maxDepth: 24, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['granite', 'stone', 'stucco'] }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-beaux-arts-office', name: 'Beaux-Arts office block (New Orleans)', cornice: true, stoneBase: 1, character: 'office', fills: NFQ('office/medium:2'), floors: [5, 6], floorHeight: 3.7, minWidth: 14, maxWidth: 18, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['limestone', 'terra-cotta'], odds: { ironBalcony: 0.4 } }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-avenue-office', name: 'Avenue office building (New Orleans)', cornice: true, stoneBase: 1, character: 'office', fills: NFQ('office/high:3'), floors: [10, 14], floorHeight: 3.6, minWidth: 26, maxWidth: 34, minDepth: 24, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'terra-cotta'] }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-office-slab', name: 'Postwar office slab (New Orleans)', character: 'office', fills: NFQ('office/high:1'), floors: [12, 15], floorHeight: 3.6, minWidth: 26, maxWidth: 34, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['concrete', 'glass'] }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-carriage-house', name: 'Brick carriage house (New Orleans)', character: 'workshop', fills: NFQ('industrial/low:3'), floors: [2, 2], floorHeight: 3.6, minWidth: 8, maxWidth: 10, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-cooperage', name: 'Brick cooperage (New Orleans)', character: 'workshop', fills: NFQ('industrial/low:2'), floors: [1, 1], floorHeight: 4.6, minWidth: 8, maxWidth: 10, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['arched'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-coffee-warehouse', name: 'Coffee and cotton warehouse (New Orleans)', cornice: true, character: 'warehouse', fills: NFQ('industrial/medium:4'), floors: [3, 4], floorHeight: 4.0, minWidth: 18, maxWidth: 20, minDepth: 24, maxDepth: 32, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-riverfront-warehouse', name: 'Riverfront warehouse (New Orleans)', cornice: true, character: 'warehouse', fills: NFQ('industrial/high:3'), floors: [4, 6], floorHeight: 4.0, minWidth: 30, maxWidth: 38, minDepth: 30, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),

    // NOLA Shotgun Neighbourhoods
    T(Object.assign({ id: 'nsg-raised-center-hall', name: 'Raised center-hall house (New Orleans)', grand: true, piers: [1.5, 2.4], fills: NSG('residential/estate:3'), floors: [1, 1], floorHeight: 4.0, minWidth: 13, maxWidth: 15, minDepth: 13, maxDepth: 15, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'wood-siding'], odds: { porch: 1, chimney: 0.8, dormers: 0.6 } }, SHOT, { setbacks: { front: 4, side: 1.5, rear: 10 }, porchKinds: [['full', 1]], yardTrees: [1, 2] })),
    T(Object.assign({ id: 'nsg-eastlake-double', name: 'Eastlake double-wide shotgun (New Orleans)', piers: [0.8, 1.1], fills: NSG('residential/estate:2'), floors: [1, 1], floorHeight: 3.9, minWidth: 11, maxWidth: 13, minDepth: 16, maxDepth: 20, roofTypes: ['hip', 'cross-gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { porch: 1, chimney: 0.5 } }, SHOT, { setbacks: { front: 4, side: 1.5, rear: 10 }, porchKinds: [['full', 1]], yardTrees: [1, 2] })),
    T(Object.assign({ id: 'nsg-single-shotgun', name: 'Single shotgun (New Orleans)', piers: [0.6, 1.0], fills: NSG('residential/low:5'), floors: [1, 1], floorHeight: 3.7, minWidth: 4.6, maxWidth: 5.6, minDepth: 15, maxDepth: 20, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { porch: 1, chimney: 0.3, dormers: 0 } }, SHOT)),
    T(Object.assign({ id: 'nsg-side-gallery-shotgun', name: 'Side-hall shotgun (New Orleans)', piers: [0.6, 1.0], fills: NSG('residential/low:2'), floors: [1, 1], floorHeight: 3.7, minWidth: 5.6, maxWidth: 5.8, minDepth: 15, maxDepth: 20, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { porch: 1, chimney: 0.3, dormers: 0 } }, SHOT, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'nsg-creole-cottage', name: 'Weatherboard Creole cottage (New Orleans)', piers: [0.4, 0.8], fills: NSG('residential/low:2'), floors: [1, 1], floorHeight: 3.6, minWidth: 5.6, maxWidth: 5.8, minDepth: 8, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard'], odds: { porch: 1, chimney: 0.7, dormers: 0.8 } }, SHOT, { shutters: 'batten', setbacks: { front: 2, side: 0.9, rear: 10 } })),
    T(Object.assign({ id: 'nsg-double-shotgun', name: 'Double shotgun (New Orleans)', piers: [0.6, 1.0], fills: NSG('residential/medium:5'), floors: [1, 1], floorHeight: 3.7, minWidth: 8.4, maxWidth: 8.8, minDepth: 15, maxDepth: 20, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { porch: 1, chimney: 0.4 } }, SHOT, { porchKinds: [['full', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'nsg-camelback', name: 'Camelback shotgun (New Orleans)', piers: [0.6, 1.0], camelback: [0.38, 0.5], fills: NSG('residential/medium:3'), floors: [1, 1], floorHeight: 3.6, minWidth: 7, maxWidth: 8.8, minDepth: 16, maxDepth: 20, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { porch: 1, chimney: 0.3 } }, SHOT, { porchKinds: [['full', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'nsg-craftsman-shotgun', name: 'Craftsman shotgun (New Orleans)', deepEaves: true, piers: [0.6, 0.9], fills: NSG('residential/medium:2'), floors: [1, 1], floorHeight: 3.3, minWidth: 8, maxWidth: 8.8, minDepth: 15, maxDepth: 19, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['wood-siding', 'shingle'], odds: { porch: 1, chimney: 0.4 } }, SHOT, { porchKinds: [['full', 1]], shutterShare: 0.4 })),
    T(Object.assign({ id: 'nsg-double-gallery-double', name: 'Two-storey double behind stacked galleries (New Orleans)', stackedPorches: true, piers: [0.6, 0.9], fills: NSG('residential/high:3'), floors: [2, 2], floorHeight: 3.6, minWidth: 8.4, maxWidth: 8.8, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { porch: 1, chimney: 0.4 } }, SHOT, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'nsg-brick-lowrise', name: 'Brick low-rise round a green court (New Orleans)', foundation: 0.5, fills: NSG('residential/high:2'), floors: [2, 3], floorHeight: 3.0, minWidth: 8.4, maxWidth: 8.8, minDepth: 18, maxDepth: 24, roofTypes: ['hip'], roofMaterials: ['clay-tile'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['brick'], odds: { ironBalcony: 0.7, chimney: 0 } }, SHOT, { shutters: null, porchKinds: [['door', 1]] })),
    T({ id: 'nsg-corner-store', name: 'Corner store under a gallery (New Orleans)', streetWall: true, flush: true, ironGallery: 'single', character: 'shop', trades: NOLA_CORNER, fills: NSG('commercial/low:4'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0.6, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 7.8, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'gable', 'flat'], windowStyles: ['double-hung-2over2', 'storefront'], wallMaterials: ['wood-siding', 'clapboard', 'brick'], shutters: 'louvered', shutterShare: 0.6, odds: { ironGallery: 0.8 } }),
    T({ id: 'nsg-corner-bar', name: 'Neighbourhood corner bar (New Orleans)', streetWall: true, flush: true, character: 'restaurant', fills: NSG('commercial/low:2'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0.6, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 7.8, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'brick', 'stucco'], shutters: 'louvered', odds: { ironBalcony: 0.3 } }),
    T({ id: 'nsg-main-street-shop', name: 'Main-street shop with a balcony (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general:2,books,antique,boutique,takeout,cleaners'), fills: NSG('commercial/medium:4'), floors: [2, 2], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 8.4, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-2over2'], wallMaterials: ['brick', 'wood-siding', 'stucco'], shutters: 'louvered', shutterShare: 0.5, odds: { ironBalcony: 0.75 } }),
    T({ id: 'nsg-storefront-row', name: 'Brick storefront row (New Orleans)', streetWall: true, flush: true, character: 'shop', trades: W('general:2,takeout,phones,salon,cleaners'), fills: NSG('commercial/medium:2'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 8.4, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick'] }),
    T({ id: 'nsg-department-store', name: 'Avenue department store (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: NSG('commercial/high:3'), floors: [3, 5], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'nsg-market-hall', name: 'Warehouse turned market hall (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general:2,seafood,gifts'), fills: NSG('commercial/high:2'), floors: [2, 3], floorHeight: 5.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 26, maxDepth: 36, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'], shutters: 'batten' }),
    T(Object.assign({ id: 'nsg-shotgun-office', name: 'Shotgun turned office (New Orleans)', character: 'office', piers: [0.6, 0.9], fills: NSG('office/low:3'), floors: [1, 1], floorHeight: 3.7, minWidth: 6.5, maxWidth: 8.4, minDepth: 15, maxDepth: 19, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'] }, SHOT)),
    T({ id: 'nsg-society-hall', name: 'Benevolent society hall (New Orleans)', character: 'office', cornice: true, foundation: 0.6, fills: NSG('office/medium:3'), floors: [2, 2], floorHeight: 4.4, setbacks: { front: 2, side: 1, rear: 6 }, driveway: 0, minWidth: 11, maxWidth: 13, minDepth: 18, maxDepth: 24, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'clapboard'], porchKinds: [['door', 1]], shutters: 'louvered' }),
    T({ id: 'nsg-utility-office', name: 'Brick utility office (New Orleans)', character: 'office', cornice: true, fills: NSG('office/medium:1'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 2, side: 1, rear: 6 }, driveway: 0, minWidth: 11, maxWidth: 13, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], porchKinds: [['door', 1]] }),
    T({ id: 'nsg-loft-offices', name: 'Warehouse lofts turned offices (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'office', fills: NSG('office/high:3'), floors: [4, 5], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 22, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { ironBalcony: 0.4 } }),
    T({ id: 'nsg-medical-office', name: 'Mid-century medical office (New Orleans)', character: 'office', fills: NSG('office/high:1'), floors: [4, 6], floorHeight: 3.6, setbacks: { front: 6, side: 2, rear: 6 }, driveway: 0, minWidth: 18, maxWidth: 20, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'brick'] }),
    T({ id: 'nsg-auto-garage', name: 'Brick auto garage (New Orleans)', character: 'workshop', fills: NSG('industrial/low:3'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 1, side: 0.6, rear: 4 }, driveway: 4, minWidth: 10, maxWidth: 14, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'] }),
    T({ id: 'nsg-canal-workshop', name: 'Workshop shed on the canal (New Orleans)', character: 'workshop', fills: NSG('industrial/low:2'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 4, minWidth: 10, maxWidth: 14, minDepth: 14, maxDepth: 22, roofTypes: ['gable', 'shed'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal'] }),
    T({ id: 'nsg-brick-warehouse', name: 'Brick warehouse (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'warehouse', fills: NSG('industrial/medium:3'), floors: [2, 3], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 20, maxWidth: 24, minDepth: 26, maxDepth: 36, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'], shutters: 'batten' }),
    T({ id: 'nsg-rice-mill', name: 'Rice mill with a tank on the roof (New Orleans)', cornice: true, character: 'factory', fills: NSG('industrial/medium:2'), floors: [3, 4], floorHeight: 4.2, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 0, minWidth: 20, maxWidth: 24, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { waterTower: 0.8 } }),
    T({ id: 'nsg-wharf-shed', name: 'Riverfront wharf shed (New Orleans)', character: 'warehouse', fills: NSG('industrial/high:3'), floors: [1, 1], floorHeight: 8.0, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 6, minWidth: 36, maxWidth: 54, minDepth: 18, maxDepth: 26, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'nsg-sugar-refinery', name: 'Brick sugar refinery (New Orleans)', cornice: true, character: 'factory', fills: NSG('industrial/high:2'), floors: [5, 8], floorHeight: 4.2, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 4, minWidth: 36, maxWidth: 54, minDepth: 30, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { waterTower: 0.4 } }),

    // NOLA Garden District & Uptown
    T({ id: 'ngd-greek-mansion', name: 'Greek Revival mansion under a double gallery (New Orleans)', grand: true, stackedPorches: true, foundation: 0.9, fills: NGD('residential/estate:3'), floors: [2, 2], floorHeight: 4.3, setbacks: { front: 9, side: 5, rear: 12 }, driveway: 0, minWidth: 15, maxWidth: 20, minDepth: 18, maxDepth: 22, roofTypes: ['hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'clapboard'], yardTrees: [2, 4], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.9, dormers: 0.5 } }),
    T({ id: 'ngd-italianate-villa', name: 'Italianate villa (New Orleans)', grand: true, bow: 'angled', bowShare: 0.6, foundation: 0.9, fills: NGD('residential/estate:2'), floors: [2, 2], floorHeight: 4.1, setbacks: { front: 9, side: 5, rear: 12 }, driveway: 0, minWidth: 14, maxWidth: 18, minDepth: 16, maxDepth: 20, roofTypes: ['hip'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['clapboard', 'stucco'], yardTrees: [2, 4], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.8, ironBalcony: 0.5 } }),
    T({ id: 'ngd-queen-anne-villa', name: 'Queen Anne villa with a turret (New Orleans)', grand: true, bow: 'round', bowShare: 0.8, turret: 0.8, foundation: 0.9, fills: NGD('residential/estate:2'), floors: [2, 2], floorHeight: 3.7, setbacks: { front: 9, side: 5, rear: 12 }, driveway: 0, minWidth: 14, maxWidth: 18, minDepth: 15, maxDepth: 19, roofTypes: ['cross-gable', 'hip'], windowStyles: ['double-hung-2over2', 'bay'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [2, 4], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', shutterShare: 0.6, odds: { porch: 1, chimney: 0.8, dormers: 0.5 } }),
    T({ id: 'ngd-raised-center-hall', name: 'Raised center-hall cottage (New Orleans)', piers: [1.5, 2.4], fills: NGD('residential/low:4'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 6, side: 1.5, rear: 10 }, driveway: 0, minWidth: 12, maxWidth: 13.5, minDepth: 11, maxDepth: 13, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard'], yardTrees: [1, 3], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.8, dormers: 0.8 } }),
    T({ id: 'ngd-craftsman-bungalow', name: 'Craftsman bungalow (New Orleans)', deepEaves: true, piers: [0.6, 0.9], fills: NGD('residential/low:2'), floors: [1, 1], floorHeight: 3.3, setbacks: { front: 6, side: 1.5, rear: 10 }, driveway: 0, minWidth: 10, maxWidth: 12, minDepth: 14, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['wood-siding', 'shingle', 'clapboard'], yardTrees: [1, 3], notch: 0, porchKinds: [['full', 1]], odds: { porch: 1, chimney: 0.6, dormers: 0.5 } }),
    T({ id: 'ngd-raised-basement-bungalow', name: 'Raised-basement bungalow (New Orleans)', foundation: 2.5, fills: NGD('residential/low:2'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 6, side: 1.5, rear: 10 }, driveway: 0, minWidth: 10, maxWidth: 12, minDepth: 12, maxDepth: 15, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['stucco', 'wood-siding'], yardTrees: [1, 3], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 1, chimney: 0.4 } }),
    T({ id: 'ngd-double-gallery-house', name: 'Double-gallery house (New Orleans)', stackedPorches: true, piers: [0.6, 1.0], fills: NGD('residential/medium:4'), floors: [2, 2], floorHeight: 3.9, setbacks: { front: 4, side: 1.2, rear: 10 }, driveway: 0, minWidth: 8.5, maxWidth: 9.6, minDepth: 16, maxDepth: 20, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'wood-siding'], yardTrees: [1, 2], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.7 } }),
    T({ id: 'ngd-colonial-revival', name: 'Colonial Revival house (New Orleans)', piers: [0.5, 0.8], fills: NGD('residential/medium:2'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 4, side: 1.2, rear: 10 }, driveway: 0, minWidth: 8.5, maxWidth: 9.6, minDepth: 12, maxDepth: 15, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard'], yardTrees: [1, 2], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', shutterShare: 0.7, odds: { porch: 1, chimney: 0.7, dormers: 0.5 } }),
    T({ id: 'ngd-camelback-double', name: 'Camelback double on a side street (New Orleans)', piers: [0.6, 1.0], camelback: [0.38, 0.5], fills: NGD('residential/medium:1'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 4, side: 1.2, rear: 10 }, driveway: 0, minWidth: 8.5, maxWidth: 9.6, minDepth: 16, maxDepth: 20, roofTypes: ['hip'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], yardTrees: [0, 1], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1 } }),
    T({ id: 'ngd-double-gallery-double', name: 'Double-gallery double (New Orleans)', stackedPorches: true, piers: [0.6, 1.0], fills: NGD('residential/high:3'), floors: [2, 2], floorHeight: 3.8, setbacks: { front: 4, side: 1.2, rear: 10 }, driveway: 0, minWidth: 9, maxWidth: 15, minDepth: 16, maxDepth: 20, roofTypes: ['hip'], windowStyles: ['double-hung-2over2'], wallMaterials: ['clapboard', 'wood-siding'], yardTrees: [1, 2], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.5 } }),
    T({ id: 'ngd-mansion-apartments', name: 'Mansion divided into apartments (New Orleans)', grand: true, foundation: 0.9, fills: NGD('residential/high:2'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 4, side: 1.2, rear: 10 }, driveway: 0, minWidth: 13, maxWidth: 15.5, minDepth: 16, maxDepth: 20, roofTypes: ['hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'stucco'], yardTrees: [1, 2], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.7, ironBalcony: 0.3 } }),
    T({ id: 'ngd-court-apartments', name: 'Courtyard apartments (New Orleans)', court: 0.8, cornice: true, fills: NGD('residential/high:2'), floors: [3, 3], floorHeight: 3.1, setbacks: { front: 4, side: 1, rear: 8 }, driveway: 0, minWidth: 15, maxWidth: 16, minDepth: 20, maxDepth: 26, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['brick', 'stucco'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]], odds: { ironBalcony: 0.5 } }),
    T({ id: 'ngd-cottage-shop', name: 'Cottage turned shop (New Orleans)', character: 'shop', trades: W('antique:2,boutique:2,icecream,gifts,books'), piers: [0.5, 0.8], fills: NGD('commercial/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 2, side: 0.9, rear: 8 }, driveway: 0, minWidth: 6.5, maxWidth: 7.2, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], porchKinds: [['full', 1]], shutters: 'louvered' }),
    T({ id: 'ngd-corner-store', name: 'Corner store under a gallery (New Orleans Uptown)', streetWall: true, flush: true, ironGallery: 'single', character: 'shop', trades: NOLA_CORNER, fills: NGD('commercial/low:2'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0.6, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 7.8, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-2over2', 'storefront'], wallMaterials: ['wood-siding', 'brick'], shutters: 'louvered', shutterShare: 0.6, odds: { ironGallery: 0.8 } }),
    T({ id: 'ngd-gallery-shop', name: 'Shop building under a gallery (New Orleans Uptown)', streetWall: true, flush: true, cornice: true, ironGallery: 'single', character: 'shop', trades: W('boutique:3,antique:2,gallery,books,icecream'), fills: NGD('commercial/medium:4'), floors: [2, 2], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 12, minDepth: 16, maxDepth: 22, roofTypes: ['flat', 'hip'], windowStyles: ['storefront', 'double-hung-2over2'], wallMaterials: ['brick', 'wood-siding', 'stucco'], shutters: 'louvered', shutterShare: 0.6, odds: { ironGallery: 0.5, ironBalcony: 0.8 } }),
    T({ id: 'ngd-shop-double-gallery', name: 'Double-gallery house with shops below (New Orleans)', stackedPorches: true, character: 'shop', trades: W('boutique:2,antique:2,gifts,books'), fills: NGD('commercial/medium:2'), floors: [2, 2], floorHeight: 3.9, setbacks: { front: 3, side: 1, rear: 8 }, driveway: 0, minWidth: 9, maxWidth: 10, minDepth: 16, maxDepth: 20, roofTypes: ['hip'], windowStyles: ['double-hung-6over6', 'storefront'], wallMaterials: ['clapboard', 'wood-siding'], porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1 } }),
    T({ id: 'ngd-avenue-hotel', name: 'Avenue hotel (New Orleans)', cornice: true, stoneBase: 1, character: 'hotel', fills: NGD('commercial/high:3'), floors: [6, 10], floorHeight: 3.4, setbacks: { front: 6, side: 3, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 40, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'terra-cotta'], porchKinds: [['door', 1]], odds: { ironBalcony: 0.3 } }),
    T({ id: 'ngd-mediterranean-hotel', name: 'Mediterranean apartment-hotel (New Orleans)', character: 'hotel', fills: NGD('commercial/high:2'), floors: [5, 7], floorHeight: 3.3, setbacks: { front: 6, side: 3, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 40, minDepth: 22, maxDepth: 32, roofTypes: ['hip'], roofMaterials: ['clay-tile'], windowStyles: ['casement', 'arched'], wallMaterials: ['stucco'], porchKinds: [['door', 1]], odds: { ironBalcony: 0.7 } }),
    T({ id: 'ngd-mansion-offices', name: 'Mansion turned offices (New Orleans)', grand: true, character: 'office', foundation: 0.9, fills: NGD('office/low:3'), floors: [2, 2], floorHeight: 4.1, setbacks: { front: 8, side: 2, rear: 10 }, driveway: 0, minWidth: 12, maxWidth: 16, minDepth: 16, maxDepth: 20, roofTypes: ['hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'stucco'], yardTrees: [1, 3], porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1 } }),
    T({ id: 'ngd-modern-office', name: 'Small modern office (New Orleans)', character: 'office', fills: NGD('office/low:2'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 8, side: 2, rear: 6 }, driveway: 4, minWidth: 12, maxWidth: 16, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['brick', 'glass'], yardTrees: [1, 2] }),
    T({ id: 'ngd-avenue-office', name: 'Brick office on the avenue (New Orleans)', character: 'office', cornice: true, fills: NGD('office/medium:3'), floors: [3, 5], floorHeight: 3.8, setbacks: { front: 4, side: 1, rear: 6 }, driveway: 0, minWidth: 16, maxWidth: 20, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], porchKinds: [['door', 1]] }),
    T({ id: 'ngd-medical-tower', name: 'Mid-century medical tower (New Orleans)', character: 'office', fills: NGD('office/high:3'), floors: [8, 12], floorHeight: 3.6, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 22, maxWidth: 30, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['concrete', 'brick'], porchKinds: [['door', 1]] }),
    T({ id: 'ngd-campus-block', name: 'University building (New Orleans)', character: 'office', cornice: true, fills: NGD('office/high:2'), floors: [4, 6], floorHeight: 4.0, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 18, maxDepth: 24, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'limestone'], porchKinds: [['door', 1]], yardTrees: [2, 4] }),
    T({ id: 'ngd-carriage-workshop', name: 'Carriage house turned workshop (New Orleans)', character: 'workshop', fills: NGD('industrial/low:3'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 3, minWidth: 8, maxWidth: 10, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'brick'], shutters: 'batten' }),
    T({ id: 'ngd-auto-garage', name: 'Brick auto garage (New Orleans Uptown)', character: 'workshop', fills: NGD('industrial/low:2'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 1, side: 1, rear: 4 }, driveway: 4, minWidth: 10, maxWidth: 12, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'ngd-brewery', name: 'Brick brewery (New Orleans)', cornice: true, character: 'factory', fills: NGD('industrial/medium:3'), floors: [3, 4], floorHeight: 4.4, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 0, minWidth: 20, maxWidth: 24, minDepth: 26, maxDepth: 36, roofTypes: ['flat', 'mansard'], windowStyles: ['arched'], wallMaterials: ['brick'], odds: { waterTower: 0.5 } }),
    T({ id: 'ngd-laundry-plant', name: 'Laundry plant (New Orleans)', character: 'factory', fills: NGD('industrial/medium:2'), floors: [1, 2], floorHeight: 4.6, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 4, minWidth: 20, maxWidth: 24, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick'] }),
    T({ id: 'ngd-cotton-warehouse', name: 'Cotton warehouse a block long (New Orleans)', cornice: true, character: 'warehouse', fills: NGD('industrial/high:3'), floors: [2, 3], floorHeight: 5.0, setbacks: { front: 2, side: 2, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 56, minDepth: 30, maxDepth: 50, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'], shutters: 'batten' }),
    T({ id: 'ngd-wharf-shed', name: 'Uptown wharf shed (New Orleans)', character: 'warehouse', fills: NGD('industrial/high:2'), floors: [1, 1], floorHeight: 8.0, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 6, minWidth: 40, maxWidth: 56, minDepth: 18, maxDepth: 26, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
  );
  const autoZonePresets = [
    { id: 'ne-urban-res-medium', name: 'Classic Northeast urban · residential · medium', biome: 'classic-northeast-urban', use: 'residential', density: 'medium' },
    { id: 'ne-urban-res-high', name: 'Classic Northeast urban · residential · high', biome: 'classic-northeast-urban', use: 'residential', density: 'high' },
    { id: 'ne-urban-com-medium', name: 'Classic Northeast urban · commercial · medium', biome: 'classic-northeast-urban', use: 'commercial', density: 'medium' },
    { id: 'coastal-res-low', name: 'Coastal New England · residential · low', biome: 'coastal-new-england', use: 'residential', density: 'low' },
    { id: 'coastal-res-medium', name: 'Coastal New England · residential · medium', biome: 'coastal-new-england', use: 'residential', density: 'medium' },
    { id: 'coastal-res-estate', name: 'Coastal New England · residential · estate (mansions)', biome: 'coastal-new-england', use: 'residential', density: 'estate' },
    { id: 'northeast-colonial-res-medium', name: 'Northeast Colonial · residential · medium', biome: 'northeast-colonial', use: 'residential', density: 'medium' },
    { id: 'coastal-com-low', name: 'Coastal New England · commercial · low', biome: 'coastal-new-england', use: 'commercial', density: 'low' },
    { id: 'downtown-office-high', name: 'Dense downtown · office · high', biome: 'dense-downtown', use: 'office', density: 'high' },
    { id: 'nyc-brownstone-res-medium', name: 'NYC Brownstone & Prewar · residential · medium (row houses)', biome: 'nyc-brownstone', use: 'residential', density: 'medium' },
    { id: 'nyc-outer-res-medium', name: 'NYC Outer Boroughs · residential · medium', biome: 'nyc-outer-boroughs', use: 'residential', density: 'medium' },
    { id: 'nyc-towers-office-high', name: 'NYC Manhattan Towers · office · high', biome: 'nyc-manhattan-towers', use: 'office', density: 'high' },
    { id: 'jh-town-com-low', name: 'Jackson Town · commercial · low (Western storefronts)', biome: 'jh-town', use: 'commercial', density: 'low' },
    { id: 'jh-town-res-low', name: 'Jackson Town · residential · low (log cabins)', biome: 'jh-town', use: 'residential', density: 'low' },
    { id: 'jh-valley-ind-low', name: 'Valley Ranch & Homestead · industrial · low (ranches)', biome: 'jh-valley', use: 'industrial', density: 'low' },
    { id: 'jh-valley-res-estate', name: 'Valley Ranch & Homestead · residential · estate', biome: 'jh-valley', use: 'residential', density: 'estate' },
    { id: 'jh-village-res-high', name: 'Teton Village · residential · high (condo lodges)', biome: 'jh-village', use: 'residential', density: 'high' },
    { id: 'jh-village-com-high', name: 'Teton Village · commercial · high (slopeside hotels)', biome: 'jh-village', use: 'commercial', density: 'high' },
    { id: 'bos-brick-res-medium', name: 'Boston Brick Rows · residential · medium (South End bowfronts)', biome: 'bos-brick-rows', use: 'residential', density: 'medium' },
    { id: 'bos-brick-res-low', name: 'Boston Brick Rows · residential · low (Back Bay rows)', biome: 'bos-brick-rows', use: 'residential', density: 'low' },
    { id: 'bos-deckers-res-medium', name: 'Boston Three-Deckers · residential · medium (three-deckers)', biome: 'bos-three-deckers', use: 'residential', density: 'medium' },
    { id: 'bos-deckers-com-medium', name: 'Boston Three-Deckers · commercial · medium (square blocks)', biome: 'bos-three-deckers', use: 'commercial', density: 'medium' },
    { id: 'bos-downtown-ind-high', name: 'Boston Downtown · industrial · high (waterfront lofts)', biome: 'bos-downtown', use: 'industrial', density: 'high' },
    { id: 'bos-downtown-res-high', name: 'Boston Downtown · residential · high (North End tenements)', biome: 'bos-downtown', use: 'residential', density: 'high' },
    { id: 'bos-downtown-office-high', name: 'Boston Downtown · office · high', biome: 'bos-downtown', use: 'office', density: 'high' },
    { id: 'dc-row-res-medium', name: 'DC Rowhouse · residential · medium (bay-front rows)', biome: 'dc-rowhouse', use: 'residential', density: 'medium' },
    { id: 'dc-row-res-high', name: 'DC Rowhouse · residential · high (apartment houses)', biome: 'dc-rowhouse', use: 'residential', density: 'high' },
    { id: 'dc-row-com-medium', name: 'DC Rowhouse · commercial · medium (avenue shop rows)', biome: 'dc-rowhouse', use: 'commercial', density: 'medium' },
    { id: 'dc-downtown-office-medium', name: 'DC Downtown · office · medium (height-limit boxes)', biome: 'dc-downtown', use: 'office', density: 'medium' },
    { id: 'dc-downtown-res-high', name: 'DC Downtown · residential · high', biome: 'dc-downtown', use: 'residential', density: 'high' },
    { id: 'dc-federal-office-high', name: 'DC Federal City · office · high (departmental blocks)', biome: 'dc-federal', use: 'office', density: 'high' },
    { id: 'dc-federal-res-medium', name: 'DC Federal City · residential · medium (Federal rows, alley cottages)', biome: 'dc-federal', use: 'residential', density: 'medium' },
    { id: 'chi-flats-res-medium', name: 'Chicago Flats · residential · medium (two-flats and greystones)', biome: 'chi-flats', use: 'residential', density: 'medium' },
    { id: 'chi-flats-res-low', name: 'Chicago Flats · residential · low (workers\u2019 cottages)', biome: 'chi-flats', use: 'residential', density: 'low' },
    { id: 'chi-flats-com-medium', name: 'Chicago Flats · commercial · medium (streetcar-street blocks)', biome: 'chi-flats', use: 'commercial', density: 'medium' },
    { id: 'chi-belt-res-low', name: 'Chicago Bungalow Belt · residential · low (bungalows)', biome: 'chi-bungalow', use: 'residential', density: 'low' },
    { id: 'chi-belt-com-low', name: 'Chicago Bungalow Belt · commercial · low (arterial taxpayers)', biome: 'chi-bungalow', use: 'commercial', density: 'low' },
    { id: 'chi-loop-office-high', name: 'Chicago Loop & Lakefront · office · high (skyscrapers)', biome: 'chi-loop', use: 'office', density: 'high' },
    { id: 'chi-loop-res-high', name: 'Chicago Loop & Lakefront · residential · high (lakefront towers)', biome: 'chi-loop', use: 'residential', density: 'high' },
    { id: 'chi-loop-com-high', name: 'Chicago Loop & Lakefront · commercial · high (State Street stores)', biome: 'chi-loop', use: 'commercial', density: 'high' },
    { id: 'nola-quarter-res-medium', name: 'NOLA French Quarter · residential · medium (Creole townhouses)', biome: 'nola-quarter', use: 'residential', density: 'medium' },
    { id: 'nola-quarter-res-low', name: 'NOLA French Quarter · residential · low (Creole cottages)', biome: 'nola-quarter', use: 'residential', density: 'low' },
    { id: 'nola-quarter-com-medium', name: 'NOLA French Quarter · commercial · medium (shops under iron galleries)', biome: 'nola-quarter', use: 'commercial', density: 'medium' },
    { id: 'nola-shotgun-res-low', name: 'NOLA Shotgun Neighbourhoods · residential · low (single shotguns)', biome: 'nola-shotgun', use: 'residential', density: 'low' },
    { id: 'nola-shotgun-res-medium', name: 'NOLA Shotgun Neighbourhoods · residential · medium (doubles and camelbacks)', biome: 'nola-shotgun', use: 'residential', density: 'medium' },
    { id: 'nola-shotgun-com-low', name: 'NOLA Shotgun Neighbourhoods · commercial · low (corner stores and bars)', biome: 'nola-shotgun', use: 'commercial', density: 'low' },
    { id: 'nola-garden-res-estate', name: 'NOLA Garden District · residential · estate (galleried mansions)', biome: 'nola-garden', use: 'residential', density: 'estate' },
    { id: 'nola-garden-res-low', name: 'NOLA Garden District · residential · low (raised cottages)', biome: 'nola-garden', use: 'residential', density: 'low' },
    { id: 'region-res-low', name: 'Regional pack under the road · residential · low', biome: null, use: 'residential', density: 'low' },
  ];

  applyAdded(biomes, buildingTypes);
  applyLooks(buildingTypes);

  MB.defaults = {
    colonialBefore,
    // the pack once called Old Town Marblehead: its old ids and default names -> the new ones
    // (doc.js migration 30 -> 31 renames them in saved maps)
    renamed: {'old-town-marblehead': 'northeast-colonial', 'old-town-garage': 'northeast-colonial-garage', 'old-town-shop': 'northeast-colonial-shop', 'old-town-bank': 'northeast-colonial-bank', 'old-town-mansion': 'northeast-colonial-mansion', 'old-town-federal-row': 'northeast-colonial-federal-row', 'old-town-double-house': 'northeast-colonial-double-house', 'old-town-office': 'northeast-colonial-office', 'old-town-brick-block': 'northeast-colonial-brick-block', 'old-town-res-medium': 'northeast-colonial-res-medium'},
    renamedNames: {'Old Town Marblehead': 'Northeast Colonial', 'Garage (Old Town)': 'Garage (Northeast Colonial)', 'Shop (Old Town)': 'Shop (Northeast Colonial)', 'Bank (Old Town)': 'Bank (Northeast Colonial)', 'Merchant mansion (Old Town)': 'Merchant mansion (Northeast Colonial)', 'Federal row house (Old Town)': 'Federal row house (Northeast Colonial)', 'Double house (Old Town)': 'Double house (Northeast Colonial)', 'Office in a Federal house (Old Town)': 'Office in a Federal house (Northeast Colonial)', 'Brick office block (Old Town)': 'Brick office block (Northeast Colonial)', 'Old Town Marblehead · residential · medium': 'Northeast Colonial · residential · medium'},
    industryBefore,
    commerceBefore,
    hotelBefore,
    vocab,
    applyAdded,
    applyLooks,
    baseBiome: 'coastal-new-england',
    nycPacks: ['nyc-brownstone', 'nyc-outer-boroughs', 'nyc-manhattan-towers'],
    jacksonPacks: ['jh-town', 'jh-valley', 'jh-village'],
    bostonPacks: ['bos-brick-rows', 'bos-three-deckers', 'bos-downtown'],
    dcPacks: ['dc-rowhouse', 'dc-downtown', 'dc-federal'],
    chicagoPacks: ['chi-flats', 'chi-bungalow', 'chi-loop'],
    nolaPacks: ['nola-quarter', 'nola-shotgun', 'nola-garden'],
    styleLibrary() {
      return MB.util.clone({ biomes, buildingTypes, roadTypes, autoZonePresets });
    },
  };
})();
