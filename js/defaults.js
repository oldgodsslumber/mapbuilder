// Seed data for a new world's styleLibrary. Once a world exists, its own copy is what gets edited
// (in the Style Library view). Style kits store intent ("clapboard", "double-hung-6over6"), never
// textures: the 2D map and 3D preview draw a simple stand-in, the engine maps names to real assets.
(function () {
  const MB = window.MB;

  // Vocabulary the Style Library offers. Names are what gets exported.
  const vocab = {
    wallMaterials: ['clapboard', 'shingle', 'brick', 'stucco', 'vinyl-siding', 'wood-siding', 'stone', 'concrete', 'glass', 'metal-panel', 'adobe',
      'board-and-batten', 'fiber-cement', 'painted-brick', 'brick-veneer', 'fieldstone', 'log', 'corrugated-metal', 'half-timber', 'brownstone', 'granite', 'limestone', 'greystone', 'terra-cotta', 'scored-stucco',
      // Japan (JAPAN_FOUNDATION_PLAN.md): small mosaic tile on mansions, autoclaved concrete panels,
      // the pressed copper fronts of old shops, rain-streaked concrete (Okinawa)
      'tile-cladding', 'alc-panel', 'copper-front', 'weathered-concrete',
      // Okinawa's coral limestone walls (Shuri, the villages)
      'coral-stone',
      // a traditional Japanese house: white plaster between dark timber posts over a cedar-board
      // base (shikkui and koshi-ita), and dark cedar boarding all over (shitami-ita, yakisugi)
      'jp-plaster-timber', 'jp-cedar-board',
      // the Edo towns' fireproof storehouse fronts (rural Japan phase 2): black polished plaster
      // (kuro-shikkui), and square grey tiles set diagonally in raised white plaster joints (namako)
      'kuro-shikkui', 'namako'],
    roofTypes: ['gable', 'hip', 'flat', 'mansard', 'gambrel', 'shed', 'cross-gable', 'saltbox', 'jerkinhead', 'pyramid', 'butterfly', 'parapet', 'irimoya'],
    roofMaterials: ['asphalt-shingle', 'standing-seam-metal', 'slate', 'clay-tile', 'wood-shake', 'membrane', 'kawara', 'ryukyu-tile', 'kayabuki'],
    windowStyles: ['double-hung-6over6', 'double-hung-2over2', 'double-hung-1over1', 'casement', 'picture', 'bay', 'storefront', 'curtain-wall', 'ribbon', 'arched', 'industrial-grid', 'small-punched', 'chicago', 'french-door', 'sliding-sash',
      // a traditional Japanese house's windows: a close wooden lattice (koshi), a grid of small
      // lights in a wooden frame like a shoji's
      'jp-lattice', 'jp-shoji',
      // Okinawa's narrow frame of glass louvres
      'jalousie',
      // an Edo town house's low upper floor: plaster slats over a wide low opening (mushiko)
      'mushiko'],
    surfaces: ['asphalt', 'dirt', 'concrete', 'cobblestone', 'coral-sand'],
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
    brick: W('@red-brick:12,@buff-brick:2,@dark-brick,@grey-brick'),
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
    // a traditional Japanese house's plaster (the texture paints its timber and boards dark) and
    // its cedar boarding, oiled brown or charred near black
    'jp-plaster-timber': W('#ece6d8:3,#e6dfcf:2,#f2eee4'),
    'jp-cedar-board': W('#4a3a2c:3,#3a302a:2,#2e2824:2,#5a4632'),
    'kuro-shikkui': W('#1f2226:3,#26282b:2,#2c2a28'),
    namako: W('#ece8de:3,#e4e0d6:2'), // (the plaster's white: the painter darkens the tiles)
  };
  vocab.brickLike = ['brick', 'brick-veneer'];

  // Shared materials. A colour list anywhere (a pack's wall, brick, roof, trim or shutter colours, a
  // material's own colours above, a type's paint) may name one of these as '@name' with a weight,
  // and it stands for the whole palette at that weight (B.pick expands it each time a building is
  // built). They live here, not in the saved map, so improving red brick improves it in every pack
  // and every saved map that uses it. A pack lists its own colours only where no shared one fits.
  // Every material colour above is one too ('@limestone', '@clay-tile').
  const palettes = Object.assign({}, vocab.materialColors, {
    // bricks: the common American red; the brighter, harder red of Washington and Chicago; the
    // soft orange-red local brick of New Orleans; buff and yellow; dark brown; grey
    'red-brick': W('#8a4a3a:4,#7a3f33:3,#a35f4a:3,#6b3a2e:2'),
    'bright-red-brick': W('#9a3a2e:4,#8a3a2e:3,#a8442f:2,#7f3328:2,#7a3328:2,#b5603f:2,#9a5a3a'),
    'soft-brick': W('#b8603e:4,#c4704a:3,#a85a3e:3,#d08a5e'),
    'buff-brick': W('#b08a6a:3,#c2a27e:2,#c9a46a:2,#c9a27e'),
    'dark-brick': W('#5f4a42:2,#6b4a3a:2'),
    'grey-brick': W('#9a9390'),
    // roofs seen from the street: slate and dark membrane; asphalt shingle browns and greys; tin
    // and standing-seam metal
    slate: W('#3a3d42:3,#4a4d52:2,#2f3134,#4f5a66'),
    asphalt: W('#55504a:3,#4a4640:3,#5a5148:2,#3f4246:2,#6a5d50,#7a6f62'),
    tin: W('#6a6f73:3,#5a5d62:3,#7a7d80:2,#7d8386'),
    // trim: white and cream paint; black and charcoal; the heritage greens and oxbloods; stone
    'white-trim': W('#ffffff:5,#f0e8d8:2,#f1ece0:2,#e8dcc0'),
    'dark-trim': W('#1f2226:3,#2a2d33:3,#3a3d42'),
    'heritage-trim': W('#2f4a3a:3,#5a2f28:2,#5a2a24'),
    'stone-trim': W('#c9c5bb:3,#c9c4b8:2,#8a8d92'),
    // shutters: the deep greens
    'shutter-green': W('#2f4a3a:6,#1f2e26:3'),
    // Japan (JAPAN_FOUNDATION_PLAN.md): smoked silver-grey kawara; glazed kawara in blue-black,
    // brown and the odd deep blue; the 45 x 95 mm mosaic tile of mansions; ceramic siding; old
    // mortar render; galvalume metal; copper gone to patina; Okinawa's red tile
    ibushi: W('#5c6066:4,#6b6f75:3,#4f5358:2,#777b80'),
    'glazed-kawara': W('#2f3338:4,#4a3f38:2,#2c3a4f:2,#5a4a3e'),
    'jp-tile': W('#c9b9a0:4,#a8927a:3,#8a7a6a:2,#d8d2c6:2,#6f6a64'),
    'jp-siding': W('#e6e0d2:4,#f0ece4:3,#bdb7aa:2,#c8b8a0:2,#8a8580'),
    mortar: W('#c4c0b6:3,#b0aa9e:3,#d6cfbf:2,#9a958a'),
    galvalume: W('#9aa0a4:3,#4a4e52:3,#2e3134:2,#5a4a40'),
    // rural Japan (RURAL_JAPAN_PACKS_PLAN.md): thatch straw greying with age; the red, blue and green
    // paint on the tin that sheathes an old thatched roof
    kaya: W('#7a6a4e:3,#6a5c44:3,#8a7a58:2,#5a5040'),
    'tin-thatch': W('#8a3a2e:3,#2f4f6f:3,#3f5a48:2,#7a2f2a'),
    'copper-patina': W('#5f8f7a:3,#6f9a85:2,#4f7a68:2,#8a6a4a'),
    'ryukyu-red': W('#b8553a:4,#a84a34:3,#c4664a:2,#9a4030'),
  });

  // What this version added to the built-in biomes and building types. Kept apart from the
  // original lists so a map made earlier can be given exactly these additions when it is opened.
  const BRICKS = 'brickColors';
  const added = {
    biomes: {
      'classic-northeast-urban': { wallColors: '#6b3a2e,#d8d2c4,#4f5a52', wallMaterials: 'brick-veneer:2,painted-brick:2,fiber-cement', roofTypes: 'parapet:2,cross-gable', roofColors: '#2f3134,#6a6f73', roofMaterials: 'asphalt-shingle:5,membrane:3,slate:2,standing-seam-metal', [BRICKS]: '@red-brick:13,@dark-brick' },
      'coastal-new-england': { wallColors: '#e3d9c6,#8fa3ad,#5f7a6a,#c7b299,#3f4f4a,#e3cf8a', wallMaterials: 'board-and-batten:2,fiber-cement:2,painted-brick', roofTypes: 'saltbox:2,cross-gable:2,jerkinhead', roofColors: '#2f3336,#7a6a58,#6f7477', roofMaterials: 'asphalt-shingle:6,wood-shake:3,slate,standing-seam-metal', [BRICKS]: '@red-brick:10' },
      'suburban-midwest': { wallColors: '#9aa58f,#b9c4cc,#7d8a94,#e9dcc0,#6f5f52,#a4583f', wallMaterials: 'fiber-cement:3,brick-veneer:3,board-and-batten,stone', roofTypes: 'cross-gable:3,jerkinhead', roofColors: '#2f3134,#7a6f62,#4f4a52', roofMaterials: 'asphalt-shingle:9,standing-seam-metal', [BRICKS]: '@red-brick:6,@buff-brick:3,@dark-brick:2,@grey-brick' },
      'desert-southwest': { wallColors: '#e3c9a8,#cfa98a,#f3ead9,#9c7a5e', wallMaterials: 'painted-brick,fieldstone', roofTypes: 'parapet:4,pyramid', roofColors: '#a8603f,#d8c7a8', roofMaterials: 'clay-tile:6,membrane:4,standing-seam-metal', [BRICKS]: '@red-brick:2,@buff-brick:6' },
      'pacific-northwest': { wallColors: '#3f4f45,#93886f,#55626b,#2f3a3d,#b9b3a2', wallMaterials: 'board-and-batten:2,fiber-cement:2,log,fieldstone', roofTypes: 'cross-gable:2,saltbox,butterfly', roofColors: '#55585c,#3f4a3f', roofMaterials: 'asphalt-shingle:5,standing-seam-metal:4,wood-shake:2', [BRICKS]: '@red-brick:5,@dark-brick:3,@grey-brick' },
      'southern-gulf': { wallColors: '#f6e9d2,#d7e6ec,#f0d9d0,#cfe0c4,#e9e2f0,#e3cf8a', wallMaterials: 'painted-brick:2,fiber-cement:2,board-and-batten', roofTypes: 'cross-gable:2,pyramid,jerkinhead', roofColors: '#7d8386,#9a5a48,#3f4246', roofMaterials: 'asphalt-shingle:5,standing-seam-metal:4,clay-tile', [BRICKS]: '@red-brick:8,@buff-brick:2' },
      'dense-downtown': { wallMaterials: 'brick-veneer,corrugated-metal', roofTypes: 'parapet:5', roofMaterials: 'membrane:9,standing-seam-metal', [BRICKS]: '@red-brick:7,@buff-brick:2,@dark-brick,@grey-brick:2' },
      'rural-farmland': { wallColors: '#8a3a30,#e9e4d6,#6f7f6a,#a9a08a', wallMaterials: 'board-and-batten:3,corrugated-metal:2,log,fieldstone', roofTypes: 'saltbox,cross-gable', roofColors: '#8a8f93,#4a4d52,#3f5a48', roofMaterials: 'standing-seam-metal:5,asphalt-shingle:4,wood-shake', [BRICKS]: '@red-brick:9' },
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
    // Japan (JAPAN_FOUNDATION_PLAN.md): narrow streets with no sidewalk that lots front and
    // auto-zone fills (unlike the alley); white edge lines on the shoulders, white centre lines
    // (centerColor), and a roji under 4 m keeps its buildings 2 m from its centre line
    // (B.narrowRoadSetback).
    {
      id: 'jp-roji', name: 'Roji (Japanese footway lane, 2 m)', surface: 'concrete',
      lanes: 1, lanesMin: 1, lanesMax: 1, oneWay: false, laneWidth: 2.0,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 5, noCars: true,
    },
    // Okinawa's villages (OKINAWA_PACKS_PLAN.md phase 4): a lane of swept white coral sand between
    // the compound walls, no kerbs, no lines
    {
      id: 'sand-lane', name: 'Coral-sand lane (Okinawa village, 4 m)', surface: 'coral-sand',
      lanes: 1, lanesMin: 1, lanesMax: 1, oneWay: false, laneWidth: 4.0,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 10,
    },
    {
      id: 'jp-lane', name: 'Japanese lane (4 m, edge lines)', surface: 'asphalt',
      lanes: 1, lanesMin: 1, lanesMax: 1, oneWay: false, laneWidth: 3.0,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0.5,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 20,
    },
    {
      id: 'jp-street', name: 'Japanese street (6 m)', surface: 'asphalt',
      lanes: 2, lanesMin: 2, lanesMax: 2, oneWay: false, laneWidth: 2.75,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0.25,
      centerLine: 'dashed', centerColor: 'white', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 20,
    },
    // a covered shopping street (shotengai, Tokyo phase 2): 6 m of paving under a pitched arcade
    // roof on steel columns at both edges (view3d arcadeRoof), no cars, shops front both sides
    {
      id: 'jp-shotengai', name: 'Covered shopping street (Japan, 6 m arcade)', surface: 'concrete',
      lanes: 1, lanesMin: 1, lanesMax: 1, oneWay: false, laneWidth: 6.0,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 5, noCars: true, arcade: true,
    },
    // a mountain road under a snow shed (rural Japan, Snow Country): a 6 m road under a concrete roof
    // on columns, a wall on the hill side, open to the valley (view3d snowShedRoof); no poles
    {
      id: 'jp-snowshed', name: 'Mountain road under a snow shed (Japan)', surface: 'asphalt',
      lanes: 2, lanesMin: 2, lanesMax: 2, oneWay: false, laneWidth: 2.75,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 0.5,
      centerLine: 'solid', centerColor: 'yellow', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 25, snowShed: true,
    },
    {
      id: 'jp-arterial', name: 'Japanese arterial (4 lanes, planted median)', surface: 'asphalt',
      lanes: 4, lanesMin: 4, lanesMax: 6, oneWay: false, laneWidth: 3.25,
      sidewalk: 3.5, parking: 'none', median: 2.0, shoulder: 0.5,
      centerLine: 'none', turnLanes: true, streetTreeSpacing: 10, speedLimitMph: 30,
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
      // New Orleans: two carriageways either side of a wide grass median (the neutral ground) that
      // a streetcar line can run down, its rails set in the turf; live oaks along both sides of it
      id: 'neutral-ground', name: 'Boulevard with neutral ground', surface: 'asphalt',
      lanes: 4, lanesMin: 2, lanesMax: 4, oneWay: false, laneWidth: 3.2,
      sidewalk: 2.4, parking: 'none', median: 14, shoulder: 0,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: 14, medianTrees: 11, speedLimitMph: 30,
    },
    {
      // a river levee (New Orleans): a crest path on a grassed earth bank, the ground graded up to it
      // at about 1 in 3 both sides (terrain.js leveeOf); it ramps down to a road it meets. A service
      // road: no lots front it, no street lights.
      id: 'levee', name: 'Levee (crest path on a grassed bank)', surface: 'asphalt',
      lanes: 1, lanesMin: 1, lanesMax: 2, oneWay: false, laneWidth: 3.6,
      sidewalk: 0, parking: 'none', median: 0, shoulder: 1.2,
      centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 15,
      service: true, levee: { height: 6, slope: 3 },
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
      // Classic Northeast urban (CLASSIC_NE_URBAN_PLAN.md): the old mill and insurance cities of
      // southern New England and upstate New York (Hartford, Providence, Worcester, Springfield,
      // Lowell, Albany). Three-deckers and brick "perfect sixes" on 40 ft lots, Italianate brick
      // rows, Main Street blocks with cornices, long brick textile mills by the river, and a
      // downtown of limestone insurance towers. The Boston three-decker types are recycled.
      id: 'classic-northeast-urban', name: 'Classic Northeast urban', color: '#b0603e',
      transit: { streetcar: 'pcc' }, // (its trolleys: cream-and-green PCC cars under a trolley wire)
      lots: {
        residential: { estate: [24, 42], low: [13, 30], medium: [12, 30], high: [24, 34] },
        commercial: { low: [9, 24], medium: [14, 28], high: [24, 34] },
        office: { low: [12, 30], medium: [18, 30], high: [28, 38] },
        industrial: { low: [18, 34], medium: [30, 44], high: [72, 56] },
      },
      wallColors: W('#8a4a3a:4,#7a3f33:3,#a35f4a:2,#c9c2b0:2,#8f9a9c,#b9a57c,#5d6b77'),
      wallMaterials: W('brick:5,clapboard:3,vinyl-siding:2,stone'),
      [BRICKS]: W('@red-brick:6,@dark-brick:2,@buff-brick'),
      roofTypes: W('flat:5,gable:2,mansard:2,hip'), roofColors: W('@slate:4,@asphalt:3,#6a6f73,#2f3134'),
      roofMaterials: W('asphalt-shingle:5,slate:3,membrane:2'),
      windowStyles: W('double-hung-2over2:4,double-hung-1over1:3,bay:2,arched'),
      trimColors: W('#f1ece0:3,@dark-trim:2,#5a2f28,@white-trim'),
      treeSpecies: W('maple:3,honey-locust:3,oak:2,elm:2,norway-maple:2,london-plane,linden'),
      frontFence: { share: 0.55, styles: [['chain-link', 4], ['wrought-iron', 2], ['picket', 1]] },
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
      // Suburban Midwest (SUBURBAN_MIDWEST_PLAN.md): the postwar-to-now suburbs of Columbus,
      // Indianapolis, Kansas City, the Twin Cities and the Chicago collar counties. Vinyl and brick
      // veneer over wood frame, low asphalt roofs, an attached garage on almost every house; ranches,
      // split-levels and two-storey 1990s houses on 70-80 ft lots, older foursquares and bungalows
      // on 50 ft lots in the inner ring; strip plazas, big boxes and office parks on the arterials.
      // Nothing much above five storeys but the odd office tower at an interchange.
      id: 'suburban-midwest', name: 'Suburban Midwest', color: '#b3a26a',
      lots: {
        residential: { estate: [36, 60], low: [21, 40], medium: [15, 38], high: [30, 45] },
        commercial: { low: [42, 55], medium: [56, 80], high: [64, 90] },
        office: { low: [30, 40], medium: [50, 60], high: [70, 90] },
        industrial: { low: [30, 50], medium: [60, 80], high: [100, 130] },
      },
      wallColors: W('#d8cdb8:4,#c2b59b:3,#a9b0b3:2,#e6e1d3:2,#8d9aa5,#b56b4b:2,#6f7a6a,#3f4a52'),
      wallMaterials: W('vinyl-siding:6,brick-veneer:3,brick:2,fiber-cement:2,wood-siding'),
      [BRICKS]: W('@red-brick:5,@buff-brick:3,@soft-brick:2,@dark-brick:2'),
      roofTypes: W('gable:5,hip:5'), roofColors: W('@asphalt:7,#2f3134,#4f4a52,#7a6f62'),
      roofMaterials: W('asphalt-shingle:9,standing-seam-metal'),
      windowStyles: W('double-hung-1over1:5,picture:3,casement:2'),
      trimColors: W('@white-trim:4,#e8e0d0:2,#4a4038,@dark-trim'),
      shutterColors: W('@shutter-green:2,@dark-trim:3,#5a2f28,#3f4a5a'),
      treeSpecies: W('maple:3,silver-maple:3,green-ash:2,honey-locust:3,bur-oak:2,callery-pear:2,norway-maple,hackberry,oak,cottonwood'),
      frontFence: { share: 0.06, styles: [['split-rail', 2], ['picket', 2], ['hedge-low', 1]] },
      streetLamps: 'cobra',
      // about half the commercial street sides are plazas and malls; the rest big boxes, hotels, pads
      centerShare: 0.5,
    },
    {
      // Desert Southwest (DESERT_SOUTHWEST_PLAN.md): the suburbs of Phoenix, Tucson, Albuquerque and
      // Las Vegas. Stucco in the earth tans over wood frame and block, red clay tile on low hips and
      // gables, flat parapet roofs in the Pueblo and Territorial manner; one-storey ranches and
      // two-storey tract houses with two- and three-car garages behind a six-foot block wall round
      // every back yard; xeriscaped front yards, no fence in front.
      id: 'desert-southwest', name: 'Desert Southwest', color: '#d08a4a',
      ground: 'desert', // (view3d GROUND_RAMPS: sand and caliche, not lawn)
      lots: {
        residential: { estate: [34, 55], low: [18, 34], medium: [14, 28], high: [30, 45] },
        commercial: { low: [42, 55], medium: [56, 80], high: [64, 90] },
        office: { low: [30, 40], medium: [50, 60], high: [70, 90] },
        industrial: { low: [30, 50], medium: [60, 80], high: [100, 130] },
      },
      wallColors: W('#d9b99b:4,#c9a27e:3,#e8d9c0:3,#b88a6a:2,#f0e6d6:2,#a86f52,#c2b29a:2'),
      wallMaterials: W('stucco:8,adobe:2,brick-veneer,stone'),
      roofTypes: W('hip:5,flat:4,gable:3'), roofColors: W('@clay-tile:5,#c9b79c:2,#8a4a3a,@asphalt'),
      roofMaterials: W('clay-tile:7,asphalt-shingle:2,standing-seam-metal'),
      windowStyles: W('casement:3,picture:3,double-hung-1over1:2,small-punched:2,arched:2'),
      trimColors: W('#6b4a35:3,#2f6f73:2,#f0e6d6,@white-trim'),
      treeSpecies: W('mesquite:4,palo-verde:4,palm:3,crape-myrtle,live-oak'),
      garden: 'desert', // (garden.js desertYard: gravel, river rock and desert plants, no lawn beds)
      backFence: { share: 0.92, styles: [['block-wall', 1]] },
      streetLamps: 'cobra',
      centerShare: 0.5,
    },
    {
      // Pacific Northwest (PACIFIC_NORTHWEST_PLAN.md): the suburbs and streetcar neighbourhoods of
      // Portland, Seattle's Eastside and Tacoma. Painted wood and fibre-cement siding in the
      // rain-forest greys, greens and browns, cedar shingle, low gables and shed roofs under the
      // firs; Craftsman bungalows and foursquares on 50 ft lots, ramblers and split-entries in the
      // postwar plats, skinny three-storey townhouses and five-over-one apartments in the centres.
      id: 'pacific-northwest', name: 'Pacific Northwest', color: '#3f7a66',
      transit: { streetcar: 'max' }, // (its light rail: white low-floor cars with a blue stripe)
      lots: {
        residential: { estate: [30, 55], low: [18, 34], medium: [15, 30], high: [30, 40] },
        commercial: { low: [36, 46], medium: [50, 70], high: [60, 85] },
        office: { low: [24, 34], medium: [50, 60], high: [70, 90] },
        industrial: { low: [30, 50], medium: [60, 80], high: [100, 130] },
      },
      wallColors: W('#5a6b5d:3,#6f7a7d:3,#3d4a52:2,#8a7a65:2,#a8a59a:2,#4f5d48,#7a4b3a,#d8d4c6:2,#2f3a3d'),
      wallMaterials: W('wood-siding:5,fiber-cement:4,shingle:3,board-and-batten:2,stucco,brick-veneer'),
      [BRICKS]: W('@red-brick:4,@dark-brick:3,@grey-brick'),
      roofTypes: W('gable:6,shed:2,hip:2'), roofColors: W('@asphalt:3,#3a3d40:3,#4b4a45:2,#2f3a35'),
      roofMaterials: W('asphalt-shingle:7,standing-seam-metal:2,wood-shake'),
      windowStyles: W('casement:4,picture:4,double-hung-1over1:2'),
      trimColors: W('#e8e4d8:3,@white-trim:2,@dark-trim:2,#8a5a3a'),
      treeSpecies: W('douglas-fir:5,cedar:3,maple:3,yoshino-cherry,callery-pear,norway-maple,willow'),
      frontFence: { share: 0.12, styles: [['picket', 2], ['hedge-low', 3], ['split-rail', 1]] },
      streetLamps: 'cobra',
      centerShare: 0.45,
    },
    {
      // Southern / Gulf (SOUTHERN_GULF_PLAN.md): the Gulf South's suburbs and small towns, from
      // Houston and Baton Rouge to Mobile and the Florida Panhandle. Brick-veneer ranches and
      // two-storeys on slab, Acadian cottages under steep roofs with deep porches, raised houses on
      // piers above the floods, shotguns and Creole cottages in the old towns; tin and shingle roofs
      // under live oaks; nothing tall but an office tower in an energy corridor.
      id: 'southern-gulf', name: 'Southern / Gulf', color: '#c9a7c9',
      lots: {
        residential: { estate: [36, 60], low: [20, 38], medium: [12, 34], high: [30, 45] },
        commercial: { low: [40, 52], medium: [56, 80], high: [64, 90] },
        office: { low: [26, 36], medium: [50, 60], high: [70, 90] },
        industrial: { low: [30, 50], medium: [60, 80], high: [100, 130] },
      },
      wallColors: W('#f4f1e8:4,#f0e2c0:2,#c9dfe0:2,#e8c9c0:2,#b9d2b5,#dcd0e8,#e8e0cc:2'),
      wallMaterials: W('brick-veneer:4,clapboard:4,fiber-cement:2,brick:2,stucco'),
      [BRICKS]: W('@red-brick:6,@soft-brick:3,@buff-brick:2,@dark-brick'),
      roofTypes: W('hip:6,gable:4,flat'), roofColors: W('@tin:4,@asphalt:3,#8a4a3a,#3f4246'),
      roofMaterials: W('asphalt-shingle:6,standing-seam-metal:4'),
      windowStyles: W('double-hung-6over6:3,double-hung-2over2:3,double-hung-1over1:3,arched'),
      trimColors: W('@white-trim:5,@heritage-trim,@dark-trim'),
      shutterColors: W('@shutter-green:3,@dark-trim:2,#3f5a6a,#ffffff'),
      treeSpecies: W('live-oak:5,magnolia:3,palm:2,crape-myrtle:3,bald-cypress,willow-oak:2'),
      frontFence: { share: 0.12, styles: [['picket', 2], ['chain-link', 2], ['wrought-iron', 1], ['hedge-low', 1]] },
      streetLamps: 'cobra',
      centerShare: 0.5,
    },
    {
      id: 'dense-downtown', name: 'Dense downtown', color: '#7f8fa3',
      wallColors: W('#8fa3b3:4,#6f7f8f:3,#a8a39a:3,#5a6068:2,#8a4a3a:2,#c9c5bb:2,#3f4a55'),
      wallMaterials: W('glass:5,concrete:3,brick:3,stone:2,metal-panel'),
      roofTypes: W('flat:10'), roofColors: W('#4a4d52:3,#5a5d60:2,#3a3c40'),
      windowStyles: W('curtain-wall:5,ribbon:3,storefront:2,small-punched:2,double-hung-1over1'),
      trimColors: W('#2a2d33:3,#c9c5bb:2'),
      treeSpecies: W('honey-locust:5,maple:2'),
      streetLamps: 'cobra', // (steel poles with cobra heads: US_PACK_DETAIL_AUDIT.md)
    },
    {
      // Rural farmland (RURAL_FARMLAND_PLAN.md): the Corn Belt and the Plains' farm country and its
      // small towns. White clapboard I-houses and foursquares on the farmsteads, ranches and
      // manufactured homes along the section roads, a two-storey brick Main Street with a bank and an
      // opera house, the co-op's grain elevator by the tracks, implement dealers and Quonset huts;
      // wooden poles and wires down every road.
      id: 'rural-farmland', name: 'Rural farmland', color: '#8fa35a',
      transit: { freight: 'hopper' }, // (its grain trains: covered hoppers behind a diesel on the freight lines)
      ground: 'dry', // (view3d GROUND_RAMPS: summer grass and stubble)
      lots: {
        residential: { estate: [60, 90], low: [40, 70], medium: [16, 42], high: [30, 40] },
        commercial: { low: [40, 50], medium: [8, 36], high: [20, 36] },
        office: { low: [16, 36], medium: [20, 36], high: [30, 40] },
        industrial: { low: [60, 120], medium: [60, 80], high: [100, 130] },
      },
      wallColors: W('#f2efe6:5,#7c2f2a:3,#c9c2b0:2,#d9c98f,#8f9a8c'),
      wallMaterials: W('clapboard:5,vinyl-siding:3,wood-siding:2,metal-panel:2,brick'),
      [BRICKS]: W('@red-brick:6,@buff-brick:2,@dark-brick'),
      roofTypes: W('gable:6,gambrel:3,hip:2,shed'), roofColors: W('@asphalt:3,@tin:2,#6b3a30'),
      roofMaterials: W('asphalt-shingle:6,standing-seam-metal:4'),
      windowStyles: W('double-hung-2over2:5,double-hung-6over6:3,double-hung-1over1:3,casement'),
      trimColors: W('@white-trim:5,#7c2f2a,@dark-trim'),
      treeSpecies: W('oak:4,maple:3,cottonwood:3,elm,bur-oak:2,hackberry,green-ash,silver-maple'),
      frontFence: { share: 0.12, styles: [['picket', 2], ['ranch', 2], ['chain-link', 1]] },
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
    roofTypes: W('gable:6,gambrel:3,saltbox:2,hip:2,cross-gable'), roofColors: W('@asphalt:5,#3a3d42:3,#6b5a4c'),
    roofMaterials: W('asphalt-shingle:5,wood-shake:4,slate:2'),
    [BRICKS]: W('@red-brick:9'),
    windowStyles: W('double-hung-6over6:8,double-hung-2over2:2'),
    trimColors: W('@white-trim:7,#2f4a3a,#2a2d33'),
    treeSpecies: W('maple:3,elm:3,oak:2,honey-locust'),
    // gas lamps on cast-iron posts and brick sidewalks, the old town's (US_PACK_DETAIL_AUDIT.md)
    streetLamps: 'gas', sidewalks: 'brick',
  });

  // fills: which zones auto-fill with this type ('use/density:weight').
  // floors: [min, max]. setbacks and max footprint in meters. A null list means "anything the
  // biome offers"; a list restricts the biome's options to the overlap.
  const F = (s) => s.split(',').map((p) => {
    const [ud, w] = p.trim().split(':');
    const [use, density] = ud.split('/');
    return { use, density, w: w ? +w : 1 };
  });
  // a regional pack's fills: F's list with every entry kept to the pack
  const PF = (biome) => (s) => F(s).map((f) => Object.assign(f, { biome }));
  // a pack recycling types already listed: also('pack', [[typeId, 'use/density:weight,...'], ...])
  const also = (biome, list) => { for (const [id, s] of list) { const t = buildingTypes.find((x) => x.id === id); if (t) t.fills = t.fills.concat(PF(biome)(s)); } };
  const T = (o) => Object.assign({ floorHeight: 3.2, wallMaterials: null, roofTypes: null, windowStyles: null, yardTrees: [0, 0], notch: 0, stepBack: false }, o);
  const buildingTypes = [
    T({ id: 'single-family', name: 'Single-family house', fills: F('residential/low:6,residential/medium:3'), floors: [1, 2], floorHeight: 3.0, setbacks: { front: 7, side: 2.5, rear: 9 }, driveway: 3.5, maxWidth: 15, maxDepth: 12, roofTypes: ['gable', 'hip', 'gambrel', 'flat', 'shed'], yardTrees: [0, 3], notch: 0.35 }),
    T({ id: 'townhouse', name: 'Townhouse / row house', fills: F('residential/high:2'), floors: [2, 4], floorHeight: 3.1, setbacks: { front: 3, side: 0, rear: 6 }, maxWidth: 60, maxDepth: 13, roofTypes: ['flat', 'gable', 'mansard'], yardTrees: [0, 1] }),
    T({ id: 'small-apartment', name: 'Small apartment (3–5 floors)', fills: F('residential/high:4'), floors: [3, 5], setbacks: { front: 4, side: 2, rear: 6 }, maxWidth: 40, maxDepth: 22, roofTypes: ['flat', 'hip', 'mansard', 'gable'], yardTrees: [0, 2] }),
    T({ id: 'mid-rise-apartment', name: 'Mid-rise apartment', fills: F('residential/high:3'), floors: [5, 9], setbacks: { front: 4, side: 3, rear: 6 }, maxWidth: 60, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['ribbon', 'small-punched', 'double-hung-1over1', 'casement', 'picture'], yardTrees: [0, 1] }),
    T({ id: 'corner-shop', name: 'Corner shop / mixed-use', fills: F('commercial/low:1,commercial/medium:4'), floors: [2, 4], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 5 }, maxWidth: 16, maxDepth: 16, roofTypes: ['flat', 'gable', 'mansard'], windowStyles: ['storefront', 'double-hung-2over2', 'double-hung-1over1', 'bay', 'double-hung-6over6'] }),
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
  const OT = PF('northeast-colonial');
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
    // (the audit: a colonial village center's coffee, bakery, grocer, tavern, restaurant, barber and salon beside its antiques)
    T({ id: 'nec-village-row', name: 'Village shops and eateries (Northeast Colonial)', character: 'shop', trades: W('cafe:2,bakery:1.2,grocer:1.2,restaurant:1.5,pub:1,bar/tavern:1,salon:0.8,barber:0.5,books:1,pharmacy:0.6,gifts:1,cleaners:0.4'), unitWidth: 6.5, flush: true, fills: OT('commercial/low:3,commercial/medium:6,commercial/high:4'), floors: [2, 3], tallShare: 0.3, floorHeight: 3.5, setbacks: { front: 0, side: 0.6, rear: 5 }, driveway: 0, minWidth: 13, maxWidth: 24, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'brick', 'painted-brick'] }),
    T({ id: 'nec-tavern', name: 'Old tavern (Northeast Colonial)', character: 'shop', trades: W('bar/tavern:2,restaurant:2,pub:1'), flush: true, fills: OT('commercial/low:1.5,commercial/medium:1.5'), floors: [2, 3], tallShare: 0.3, floorHeight: 3.5, setbacks: { front: 0, side: 0.6, rear: 5 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'brick', 'painted-brick'] }),
    T({ id: 'northeast-colonial-bank', name: 'Bank (Northeast Colonial)', character: 'bankhall', flush: true, fills: OT('commercial/low:0.35,commercial/medium:0.5,commercial/high:0.7'), floors: [2, 3], tallShare: 0.25, floorHeight: 4.0, setbacks: { front: 1.5, side: 1, rear: 5 }, driveway: 0, minWidth: 9, maxWidth: 13, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'gable', 'parapet'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'painted-brick', 'stone'] }),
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
  const CNE = PF('coastal-new-england');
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
    T({ id: 'cne-general-store', name: 'General store (Coastal NE)', character: 'shop', trades: W('general'), fills: [...CNE('commercial/low:3,commercial/medium:0.5'), ...OT('commercial/low:2,commercial/medium:0.5')], floors: [1, 2], tallShare: 0.6, floorHeight: 3.6, setbacks: { front: 4, side: 2, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 11, minDepth: 14, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle'], odds: { porch: 0.9, chimney: 0.4 }, porchKinds: [['full', 1]] }),
    T({ id: 'cne-seafood-shack', name: 'Seafood shack (Coastal NE)', character: 'shack', trades: W('seafood'), fills: CNE('commercial/low:3,commercial/medium:0.5'), minLot: [18, 24], floors: [1, 1], floorHeight: 3.4, setbacks: { front: 12, side: 3, rear: 4 }, driveway: 0, minWidth: 7, maxWidth: 11, minDepth: 6, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'cne-ice-cream', name: 'Ice cream stand (Coastal NE)', character: 'shack', trades: W('icecream'), fills: CNE('commercial/low:1'), minLot: [16, 22], floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 3, rear: 4 }, driveway: 0, minWidth: 5, maxWidth: 8, minDepth: 5, maxDepth: 7, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-2over2'], wallMaterials: ['clapboard', 'shingle'] }),
    T({ id: 'cne-village-shop', name: 'Village shop (Coastal NE)', character: 'shop', trades: W('gifts:3,gallery:2,books:1,outfitter:1'), fills: CNE('commercial/low:3,commercial/medium:1'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 2, side: 2, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'cross-gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'cne-cafe-cottage', name: 'Coffee shop / bakery (Coastal NE)', character: 'shop', trades: W('cafe:3,bakery:2,market:1'), fills: CNE('commercial/low:2,commercial/medium:1.5'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 2, side: 2, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'cross-gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'cne-harbor-tavern', name: 'Harbor tavern (Coastal NE)', character: 'shop', trades: W('pub:2,bar/tavern:2,restaurant/seafood:1'), fills: CNE('commercial/low:1,commercial/medium:1.5'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 2, side: 2, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 14, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'gambrel', 'cross-gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'] }),
    // (the audit: a harbor town's real estate offices, summer rentals and sales in the window)
    T({ id: 'cne-realty-office', name: 'Real estate office (Coastal NE)', character: 'shop', trades: W('realtor'), fills: CNE('commercial/low:1,commercial/medium:1.2,commercial/high:0.5'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 2, side: 2, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'cross-gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['shingle', 'clapboard'] }),
    T({ id: 'cne-shop-row', name: 'Main Street shops (Coastal NE)', character: 'shop', trades: SHOPS, unitWidth: 6.5, flush: true, fills: CNE('commercial/medium:5,commercial/high:1'), floors: [2, 3], tallShare: 0.3, floorHeight: 3.5, setbacks: { front: 0, side: 0.5, rear: 5 }, driveway: 0, minWidth: 13, maxWidth: 24, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'brick', 'painted-brick'] }),
    // (the business mix audit, BUSINESS_MIX_AUDIT.md: a harbor town's Main Street eats, drinks and shops for its groceries, not only for gifts)
    T({ id: 'cne-main-street-row', name: 'Main Street shops and eateries (Coastal NE)', character: 'shop', trades: W('boutique:2,gifts:1.5,cafe:2,bakery:1.5,restaurant:1.5,pub:1,bar/tavern:0.7,grocer:1.2,books:0.8,gallery:1,outfitter:1,salon:0.6,icecream:0.6,realtor:1'), unitWidth: 6.5, flush: true, fills: CNE('commercial/medium:5,commercial/high:2,commercial/low:0.5'), floors: [2, 3], tallShare: 0.3, floorHeight: 3.5, setbacks: { front: 0, side: 0.5, rear: 5 }, driveway: 0, minWidth: 13, maxWidth: 24, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'gambrel', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'shingle', 'brick', 'painted-brick'] }),
    // (the audit: the town's savings bank, the colonial bank hall)
    T({ id: 'cne-savings-bank', name: 'Savings bank (Coastal NE)', character: 'bankhall', flush: true, fills: CNE('commercial/medium:0.6,commercial/high:0.8,commercial/low:0.25'), floors: [2, 3], tallShare: 0.25, floorHeight: 4.0, setbacks: { front: 1.5, side: 1, rear: 5 }, driveway: 0, minWidth: 9, maxWidth: 13, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'gable', 'parapet'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'painted-brick', 'stone'] }),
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
    T({ id: 'fast-food', name: 'Fast-food restaurant', character: 'fastfood', fills: F('commercial/low:3,commercial/medium:1'), minLot: [23, 34], floors: [1, 1], floorHeight: 4.4, setbacks: { front: 13, side: 2, rear: 6.5 }, driveway: 4.6, minWidth: 10, maxWidth: 14, minDepth: 13, maxDepth: 18, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'stone', 'fiber-cement'] }),
    // a coffee and donut shop: the small drive-through box of every Northeast commercial strip
    T({ id: 'donut-shop', name: 'Coffee and donut shop (drive-through)', character: 'donut', fills: F('commercial/low:3,commercial/medium:2'), minLot: [22, 30], floors: [1, 1], floorHeight: 4.0, setbacks: { front: 11, side: 2, rear: 6 }, driveway: 4.2, minWidth: 9, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'fiber-cement', 'brick'] }),
    T({ id: 'convenience-store', name: 'Convenience store', character: 'convenience', fills: F('commercial/low:2,commercial/medium:1'), minLot: [23, 32], floors: [1, 1], floorHeight: 4.2, setbacks: { front: 12, side: 3, rear: 4 }, minWidth: 14, maxWidth: 22, minDepth: 11, maxDepth: 15, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'concrete', 'painted-brick'] }),
    T({ id: 'bank', name: 'Bank (drive-through)', character: 'bank', fills: F('commercial/low:1,commercial/medium:1'), minLot: [23, 34], floors: [1, 2], floorHeight: 4.2, setbacks: { front: 12, side: 2, rear: 6.5 }, driveway: 5.4, minWidth: 10, maxWidth: 14, minDepth: 10, maxDepth: 13, roofTypes: ['flat', 'parapet', 'hip', 'mansard'], windowStyles: ['arched', 'double-hung-1over1', 'picture'], wallMaterials: ['brick', 'stone', 'brick-veneer'] }),
    T({ id: 'pharmacy', name: 'Pharmacy (drive-through)', character: 'pharmacy', fills: F('commercial/low:1,commercial/medium:1'), minLot: [34, 44], floors: [1, 1], floorHeight: 5, setbacks: { front: 14, side: 2, rear: 6.5 }, driveway: 5.4, minWidth: 18, maxWidth: 26, minDepth: 16, maxDepth: 22, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stucco', 'brick'] }),
    T({ id: 'restaurant', name: 'Sit-down restaurant', character: 'restaurant', fills: F('commercial/low:2,commercial/medium:2'), minLot: [23, 32], floors: [1, 1], floorHeight: 4.2, setbacks: { front: 13, side: 3, rear: 5 }, minWidth: 11, maxWidth: 18, minDepth: 11, maxDepth: 16, roofTypes: ['gable', 'hip', 'flat', 'mansard', 'parapet'], windowStyles: ['picture', 'double-hung-1over1', 'double-hung-6over6', 'bay'], yardTrees: [0, 2] }),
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
      streetLamps: 'crook', // (bishop's crook lamp posts down the side streets: view3d lampPost)
      sidewalks: 'slate', // (bluestone flags: view3d slateWalk, the close level their joints)
      transit: { entrance: 'nyc', car: 'nyc' }, // (its subway entrances and cars: view3d TRANSIT)
      frontFence: { share: 0.45, styles: [['wrought-iron', 1]] },
      lots: {
        residential: { estate: [8.5, 30], low: [6.5, 30], medium: [6, 30], high: [12, 30] },
        commercial: { low: [7.5, 28], medium: [10, 28], high: [30, 40] },
        office: { low: [12, 30], medium: [18, 32], high: [30, 40] },
        industrial: { low: [12, 30], medium: [20, 32], high: [30, 45] },
      },
      wallColors: W('#e3d9c6:2,#c9bfae:2,#8a8378,#3d4347'),
      wallMaterials: W('brownstone:5,brick:5,stone:2'),
      [BRICKS]: W('@buff-brick:2,@red-brick:12,@grey-brick'),
      roofTypes: W('flat:9,mansard'), roofColors: W('@slate:4,#4a4640:2'),
      roofMaterials: W('membrane:6,slate:2'),
      windowStyles: W('double-hung-1over1:4,double-hung-2over2:4,arched:2,bay'),
      trimColors: W('@heritage-trim:4,#2a2d33:4,#e8dcc0:2'),
      treeSpecies: NYC_TREES,
    },
    {
      id: 'nyc-outer-boroughs', name: 'NYC Outer Boroughs', color: '#b08a5a',
      transit: { entrance: 'nyc', car: 'nyc' }, // (its subway entrances and cars: view3d TRANSIT)
      frontFence: { share: 0.7, styles: [['chain-link', 4], ['wrought-iron', 4], ['hedge-low', 1]] },
      lots: {
        residential: { estate: [16, 36], low: [11, 30], medium: [6.5, 30], high: [30, 36] },
        commercial: { low: [7.5, 26], medium: [9, 28], high: [20, 30] },
        office: { low: [12, 30], medium: [18, 30], high: [26, 34] },
        industrial: { low: [15, 30], medium: [25, 40], high: [40, 60] },
      },
      wallColors: W('#e3d9c6:3,#c9c2b0:2,#b9c4cc:2,#e8dcc0:2,#9aa58f,#d8cdb8:2,#8d9aa5'),
      wallMaterials: W('brick:6,vinyl-siding:3,clapboard:2,half-timber,stucco'),
      [BRICKS]: W('@dark-brick:2,@red-brick:6,@buff-brick:6,@grey-brick'),
      roofTypes: W('flat:5,gable:3,hip:2,cross-gable'), roofColors: W('#3a3d42:3,#5a5148:2,#6a6f73:2,#7a3028'),
      roofMaterials: W('asphalt-shingle:5,membrane:4,slate'),
      windowStyles: W('double-hung-1over1:6,picture:2,double-hung-6over6,casement'),
      trimColors: W('@white-trim:5,#2a2d33:2,#5a2f28'),
      treeSpecies: W('london-plane:4,maple:3,pin-oak:2,callery-pear:2,honey-locust'),
    },
    {
      id: 'nyc-manhattan-towers', name: 'NYC Manhattan Towers', color: '#8a8fa0',
      streetLamps: 'cobra', // (the city's steel poles and cobra heads; no wires overhead)
      transit: { entrance: 'nyc', car: 'nyc' }, // (its subway entrances and cars: view3d TRANSIT)
      lots: {
        residential: { estate: [10, 30], low: [8, 30], medium: [12, 30], high: [30, 40] },
        commercial: { low: [8, 30], medium: [12, 32], high: [35, 45] },
        office: { low: [10, 30], medium: [25, 40], high: [45, 60] },
        industrial: { low: [12, 30], medium: [20, 35], high: [30, 45] },
      },
      wallColors: W('#c9c2b0:3,#a8a39a:2,#8a8378,#e3d9c6:2'),
      wallMaterials: W('stone:5,brick:4,glass:2,metal-panel'),
      [BRICKS]: W('@red-brick:3,@buff-brick:6,@grey-brick:3'),
      roofTypes: W('flat:9,parapet:2'), roofColors: W('@slate:5'),
      roofMaterials: W('membrane:9,slate'),
      windowStyles: W('double-hung-1over1:4,double-hung-2over2:2,curtain-wall:2,arched'),
      trimColors: W('#2a2d33:3,#c9c5bb:3,#3f4a3c'),
      treeSpecies: W('honey-locust:5,london-plane:3,ginkgo:2'),
    },
  );
  const NYB = PF('nyc-brownstone');
  const NYO = PF('nyc-outer-boroughs');
  const NYT = PF('nyc-manhattan-towers');
  const NYC_SHOPS = W('general:3,pizza:2,cleaners:2,takeout:2,salon:2,liquor,phones,nails,books,laundry');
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
    // (the business mix audit, batch 2: the avenue's coffee, bakery, red-sauce and bistro dinners, the bar, the barber and the deli)
    T({ id: 'nyc-avenue-eateries', name: 'Avenue eateries and shops (NYC)', streetWall: true, character: 'shop', trades: W('cafe:2,bakery:1,restaurant/italian:1,restaurant/bistro:0.8,bar/tavern:1,pub:0.6,barber:1,grocer:1,pharmacy:0.6,salon:0.5'), unitWidth: 6, flush: true, cornice: true, fills: NYB('commercial/low:2,commercial/medium:3,commercial/high:1.5'), floors: [4, 5], tallShare: 0.5, floorHeight: 3.1, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 9, maxWidth: 16, minDepth: 15, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick', 'brownstone'], odds: { fireEscape: 0.8, waterTower: 0.3 } }),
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
    // (the audit: Queens' and Brooklyn's avenue bakeries, coffee, Irish bars, barbers, delis and taquerias)
    T({ id: 'nyo-neighborhood-row', name: 'Neighborhood shops and eateries (NYC)', streetWall: true, character: 'shop', trades: W('bakery:1.5,cafe:1.2,restaurant/italian:0.8,restaurant/mexican:0.8,restaurant:0.6,bar/tavern:1.2,pub:0.8,barber:1.5,grocer:1.2,pharmacy:0.8'), unitWidth: 6, flush: true, cornice: true, fills: NYO('commercial/low:2,commercial/medium:3,commercial/high:1.5'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 9, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'stucco'] }),
    T({ id: 'nyo-medical-office', name: 'Medical office in a house (NYC)', character: 'office', fills: NYO('office/low:4,office/medium:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 4, side: 1.5, rear: 8 }, driveway: 3, minWidth: 8, maxWidth: 11, minDepth: 11, maxDepth: 14, roofTypes: ['gable', 'hip', 'flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'vinyl-siding', 'stucco'], odds: { porch: 0.4 }, porchKinds: [['stoop', 2], ['door', 1]] }),
    T({ id: 'nyo-professional', name: 'Professional building (NYC)', character: 'office', flush: true, cornice: true, fills: NYO('office/medium:3,office/high:2'), floors: [3, 5], floorHeight: 3.5, setbacks: { front: 1, side: 0, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'ribbon'], wallMaterials: ['brick', 'stone'] }),
    T({ id: 'nyo-office-block', name: 'Borough office block (NYC)', streetWall: true, character: 'office', flush: true, cornice: true, fills: NYO('office/high:3'), floors: [6, 9], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 30, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'ribbon'], wallMaterials: ['brick', 'stone'], odds: { waterTower: 0.3 } }),
    T({ id: 'nyo-auto-repair', name: 'Auto repair row (NYC)', character: 'workshop', fills: NYO('industrial/low:4'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 4, side: 0, rear: 4 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['brick', 'painted-brick', 'stucco'] }),
    T({ id: 'nyo-wholesale', name: 'Wholesale warehouse (NYC)', character: 'warehouse', fills: NYO('industrial/medium:3,industrial/low:1'), floors: [1, 2], tallShare: 0.4, floorHeight: 5.5, setbacks: { front: 6, side: 2, rear: 4 }, minWidth: 18, maxWidth: 34, minDepth: 18, maxDepth: 30, roofTypes: ['flat', 'parapet'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['brick', 'concrete'] }),
    T({ id: 'nyo-bus-depot', name: 'Bus depot (NYC)', character: 'warehouse', fills: NYO('industrial/high:2'), floors: [1, 1], floorHeight: 8, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 30, maxWidth: 60, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'] }),
    T({ id: 'nyo-factory', name: 'Borough factory (NYC)', character: 'factory', fills: NYO('industrial/high:3,industrial/medium:1'), floors: [3, 5], floorHeight: 4.6, setbacks: { front: 4, side: 3, rear: 8 }, minWidth: 28, maxWidth: 60, minDepth: 24, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'], odds: { fireEscape: 0.2, waterTower: 0.4 } }),

    // Manhattan Towers: cast-iron lofts, setback towers, Art Deco crowns, postwar slabs on plazas
    T({ id: 'nyt-cast-iron-store', name: 'Cast-iron loft store (NYC)', streetWall: true, castIron: true, character: 'shop', trades: W('gallery:3,books:2,general:2,outfitter'), unitWidth: 7.5, flush: true, cornice: true, fills: NYT('commercial/low:4,commercial/medium:3'), floors: [5, 6], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 7.5, maxWidth: 24, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['stone', 'painted-brick'], odds: { fireEscape: 0.4, waterTower: 0.4 } }),
    // (the audit: Midtown's ground floors are lunch places, coffee, bars and pharmacies, not only galleries)
    T({ id: 'nyt-avenue-eateries', name: 'Midtown eateries under a loft (NYC)', streetWall: true, castIron: true, character: 'shop', trades: W('restaurant:1.5,restaurant/steakhouse:0.6,cafe:2,bar/tavern:1,pub:1,pharmacy:1,bakery:0.6,grocer:0.8,takeout:0.8'), unitWidth: 7.5, flush: true, cornice: true, fills: NYT('commercial/low:3,commercial/medium:3,commercial/high:1'), floors: [5, 6], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 7.5, maxWidth: 24, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['stone', 'brick'], odds: { waterTower: 0.4 } }),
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
  // Thin zones filled (PACK_AUDIT step 4): a carriage house turned home (the mews), a columned
  // savings bank, self-storage in an old warehouse, a postwar white-brick tower; the rest recycled
  // between the three New York packs (Brownstone's shops, lofts and rows in Manhattan's low zones).
  buildingTypes.push(
    T(Object.assign({ id: 'nyc-carriage-house', name: 'Carriage house turned home (NYC)', streetWall: true, fills: NYB('residential/estate:1,residential/low:1').concat(NYT('residential/estate:1,residential/low:2')), floors: [2, 3], tallShare: 0.4, floorHeight: 3.3, setbacks: { front: 0, side: 0, rear: 8 }, maxWidth: 8, minDepth: 10, maxDepth: 13, windowStyles: ['arched', 'double-hung-6over6'], wallMaterials: ['brick', 'painted-brick', 'stucco'] }, ROW, { porchKinds: [['door', 1]] })),
    T({ id: 'nyc-savings-bank', name: 'Savings bank (NYC)', character: 'bankhall', streetWall: true, flush: true, cornice: true, grand: true, stoneBase: 1, fills: NYB('commercial/high:2,office/low:2').concat(NYO('commercial/high:2,office/low:2'), NYT('office/low:1')), floors: [2, 3], tallShare: 0.3, floorHeight: 5.2, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['limestone', 'stone'] }),
    T({ id: 'nyc-self-storage', name: 'Self-storage in an old warehouse (NYC)', character: 'warehouse', streetWall: true, flush: true, cornice: true, fills: NYB('industrial/medium:2,industrial/high:1').concat(NYO('industrial/medium:1')), floors: [4, 6], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 18, maxWidth: 32, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['brick', 'painted-brick'], odds: { waterTower: 0.3 } }),
    T({ id: 'nyt-white-brick', name: 'Postwar white-brick apartments (NYC)', fills: NYT('residential/high:2'), floors: [16, 24], floorHeight: 2.9, setbacks: { front: 8, side: 4, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['picture', 'casement'], wallMaterials: ['brick'], wallColors: W('#e8e4da:4,#d9d4c6:2'), yardTrees: [1, 3] }),
  );
  also('nyc-brownstone', [['nyc-prewar-office', 'office/medium:1']]);
  also('nyc-manhattan-towers', [['nyc-corner-store', 'commercial/low:2'], ['nyc-shop-row', 'commercial/low:1,commercial/medium:2'], ['nyc-loft', 'office/low:2'], ['nyc-garage', 'industrial/low:2'], ['nyc-mansion-row', 'residential/estate:2'], ['nyc-italianate-row', 'residential/low:1'], ['nyt-prewar-apartments', 'residential/high:1']]);
  // ---- Jackson Hole, Wyoming (JACKSON_HOLE_PLAN.md) ------------------------------------------
  // Jackson Town: the Town Square's Western main streets (false-fronted stores wall to wall under
  // covered boardwalks, log and board-and-batten, steep standing-seam roofs), East Jackson's log
  // cabins and the employee housing along the highway. Low everywhere: the town holds it down.
  biomes.push({
    id: 'jh-town', name: 'Jackson Town', color: '#8a6a4a', garden: 'mountain', hitchRails: true,
    lots: {
      residential: { estate: [30, 50], low: [15, 45], medium: [15, 40], high: [30, 45] },
      commercial: { low: [9, 30], medium: [9, 30], high: [40, 50] },
      office: { low: [15, 40], medium: [18, 40], high: [24, 40] },
      industrial: { low: [20, 40], medium: [30, 45], high: [40, 60] },
    },
    wallColors: W('#8a6a4a:3,#a08262:2,#6e4f3a:2,#7a4a38:2,#8c8a80:2,#c2b59b'),
    wallMaterials: W('board-and-batten:4,log:3,wood-siding:3,fieldstone,brick'),
    [BRICKS]: W('@red-brick:6'),
    roofTypes: W('gable:6,cross-gable:2,shed'), roofColors: W('#3f5a48:3,#7a4a38:2,#3a3d42:2,#5a5148:2'),
    roofMaterials: W('standing-seam-metal:7,asphalt-shingle:2,wood-shake'),
    windowStyles: W('double-hung-1over1:3,double-hung-2over2:3,casement:2,picture'),
    trimColors: W('@heritage-trim:4,#4a3a2c:3,#8a6a4a:2'),
    treeSpecies: W('blue-spruce:3,narrowleaf-cottonwood:3,quaking-aspen:3,lodgepole-pine:1'),
  });
  const JHT = PF('jh-town');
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
    // (the audit: the town square's saloons, steakhouses, coffee and bakery)
    T(Object.assign({ id: 'jht-eatery-front', name: 'Saloon and eatery false front (Jackson)', character: 'shop', trades: W('bar/tavern:1.6,restaurant/steakhouse:1,restaurant:1.2,cafe:1.5,bakery:1,pub:0.6'), fills: JHT('commercial/low:2,commercial/medium:2'), floors: [1, 2], tallShare: 0.45, floorHeight: 3.6, setbacks: { front: 3, side: 0, rear: 6 }, minWidth: 7, maxWidth: 13, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'wood-siding', 'log'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, WEST)),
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
    id: 'jh-valley', name: 'Valley Ranch & Homestead', color: '#9a9a6a', garden: 'mountain', ranchGate: true,
    lots: {
      residential: { estate: [60, 90], low: [40, 70], medium: [25, 45], high: [30, 45] },
      commercial: { low: [25, 40], medium: [30, 45], high: [40, 60] },
      office: { low: [20, 40], medium: [25, 40], high: [30, 45] },
      industrial: { low: [40, 60], medium: [40, 60], high: [50, 70] },
    },
    wallColors: W('#8a6a4a:3,#a08262:2,#6e5a48:2,#8a7a66:2,#7a4a38'),
    wallMaterials: W('log:4,board-and-batten:4,wood-siding:2,fieldstone'),
    [BRICKS]: W('@red-brick:3'),
    roofTypes: W('gable:6,cross-gable:2,shed'), roofColors: W('#3f5a48:3,#7a4a38:3,#6f7477:2,#5a5148:2'),
    roofMaterials: W('standing-seam-metal:7,wood-shake:2,asphalt-shingle'),
    windowStyles: W('double-hung-1over1:3,casement:2,picture:2'),
    trimColors: W('@heritage-trim:3,#4a3a2c:4'),
    treeSpecies: W('narrowleaf-cottonwood:3,quaking-aspen:3,willow:2,lodgepole-pine:1,douglas-fir:1'),
    shrubSpecies: W('sagebrush:6,willow:1'),
  });
  const JHV = PF('jh-valley');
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
    id: 'jh-village', name: 'Teton Village', color: '#5f6f5a', garden: 'mountain',
    lots: {
      residential: { estate: [60, 80], low: [25, 40], medium: [8, 30], high: [40, 50] },
      commercial: { low: [12, 30], medium: [30, 45], high: [50, 70] },
      office: { low: [20, 35], medium: [25, 40], high: [30, 45] },
      industrial: { low: [30, 45], medium: [40, 60], high: [50, 70] },
    },
    wallColors: W('#7a5f48:3,#8a6a4a:2,#6a5341:2,#a08262:2,#e8dcc0,#4a4d52'),
    wallMaterials: W('wood-siding:4,board-and-batten:3,log:2,stucco'),
    [BRICKS]: W('@red-brick'),
    roofTypes: W('gable:6,cross-gable:3'), roofColors: W('#3a3d42:4,#5a5148:2,#3f5a48:2,#7a4a38'),
    roofMaterials: W('standing-seam-metal:6,asphalt-shingle:2,wood-shake:2'),
    windowStyles: W('casement:3,picture:3,double-hung-1over1:2'),
    trimColors: W('@heritage-trim:2,#4a3a2c:4,#2a2d33:2'),
    treeSpecies: W('lodgepole-pine:3,engelmann-spruce:3,subalpine-fir:3,quaking-aspen:2'),
    shrubSpecies: W('huckleberry:3,willow:2,sagebrush:1'),
  });
  const JTV = PF('jh-village');
  // a lodge's look: a stone base, cedar above, deep bracketed eaves
  const LODGE = { stoneBase: 1, deepEaves: true, roofTypes: ['gable', 'cross-gable'], windowStyles: ['casement', 'picture'], wallMaterials: ['wood-siding', 'board-and-batten', 'log'] };
  buildingTypes.push(
    T(Object.assign({ id: 'jtv-chalet', name: 'Chalet (Teton Village)', fills: JTV('residential/low:4,residential/estate:1'), floors: [2, 3], tallShare: 0.4, floorHeight: 2.9, setbacks: { front: 6, side: 3, rear: 8 }, driveway: 3.2, minWidth: 9, maxWidth: 13, minDepth: 10, maxDepth: 13, yardTrees: [2, 4], notch: 0.2, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0.8, balconies: 0.85 } }, LODGE, { roofTypes: ['gable'], wallMaterials: ['wood-siding', 'stucco', 'board-and-batten'] })),
    T(Object.assign({ id: 'jtv-mountain-home', name: 'Timber and stone mountain home (Teton Village)', grand: true, fills: JTV('residential/estate:4'), floors: [2, 2], floorHeight: 3.3, setbacks: { front: 12, side: 6, rear: 12 }, driveway: 4, minWidth: 18, maxWidth: 28, minDepth: 12, maxDepth: 16, wings: 0.8, yardTrees: [3, 6], notch: 0.6, porchKinds: [['door', 1]], odds: { porch: 0.6, chimney: 0.95, balconies: 0.5 } }, LODGE)),
    T(Object.assign({ id: 'jtv-townhomes', name: 'Ski-in townhome row (Teton Village)', streetWall: true, rowHouse: true, flush: true, fills: JTV('residential/medium:4'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 5, side: 0, rear: 8 }, driveway: 0, maxWidth: 8, minDepth: 12, maxDepth: 14, yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]], odds: { porch: 0.8, chimney: 0.6, balconies: 0.8 } }, LODGE, { roofTypes: ['gable'] })),
    T(Object.assign({ id: 'jtv-condo-lodge', name: 'Condo lodge (Teton Village)', fills: JTV('residential/high:4'), floors: [4, 7], floorHeight: 3.0, setbacks: { front: 6, side: 4, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 14, maxDepth: 20, yardTrees: [1, 3], notch: 0.4, porchKinds: [['door', 1]], odds: { porch: 0.5, chimney: 0.5, balconies: 0.95 } }, LODGE)),
    T(Object.assign({ id: 'jtv-slopeside-hotel', name: 'Slopeside hotel (Teton Village)', character: 'hotel', fills: JTV('commercial/high:4,commercial/medium:1'), floors: [5, 8], floorHeight: 3.2, setbacks: { front: 6, side: 4, rear: 8 }, driveway: 4, minWidth: 34, maxWidth: 56, minDepth: 16, maxDepth: 22, wings: 0.6, notch: 0.4, odds: { chimney: 0.6, balconies: 0.95 } }, LODGE, { stoneBase: 2 })),
    T(Object.assign({ id: 'jtv-village-shops', name: 'Village shops and lodging (Teton Village)', character: 'shop', trades: W('outfitter:5,gallery:2,gifts:2,icecream'), unitWidth: 8, streetWall: true, flush: true, fills: JTV('commercial/low:4,commercial/medium:4'), floors: [2, 4], tallShare: 0.5, floorHeight: 3.3, setbacks: { front: 3, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 30, minDepth: 14, maxDepth: 20, odds: { chimney: 0.3, balconies: 0.7 } }, LODGE)),
    // (the audit: the village's apres-ski bars, restaurants and coffee among the rental shops)
    T(Object.assign({ id: 'jtv-apres-row', name: 'Apres-ski bars and eateries (Teton Village)', character: 'shop', trades: W('bar/tavern:2,pub:1.5,restaurant:1.5,cafe:1.5,bakery:0.6'), unitWidth: 8, streetWall: true, flush: true, fills: JTV('commercial/low:2,commercial/medium:3'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.3, setbacks: { front: 3, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 30, minDepth: 14, maxDepth: 20, odds: { chimney: 0.3, balconies: 0.7 } }, LODGE)),
    T(Object.assign({ id: 'jtv-timber-office', name: 'Timber office (Teton Village)', character: 'office', fills: JTV('office/low:4,office/medium:3,office/high:2'), floors: [2, 4], tallShare: 0.4, floorHeight: 3.3, setbacks: { front: 5, side: 3, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 12, maxDepth: 18, yardTrees: [1, 2], odds: { balconies: 0.3 } }, LODGE)),
    T({ id: 'jtv-operations', name: 'Resort operations building (Teton Village)', character: 'office', fills: JTV('office/high:2,office/medium:1'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.6, setbacks: { front: 6, side: 4, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 34, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['picture', 'small-punched'], wallMaterials: ['metal-panel', 'board-and-batten'], stoneBase: 1 }),
    T({ id: 'jtv-maintenance', name: 'Maintenance garage (Teton Village)', character: 'workshop', fills: JTV('industrial/low:4,industrial/medium:2'), floors: [1, 1], floorHeight: 6, setbacks: { front: 8, side: 4, rear: 4 }, driveway: 0, minWidth: 16, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'jtv-snowcat-barn', name: 'Snowcat barn (Teton Village)', character: 'warehouse', fills: JTV('industrial/medium:3,industrial/high:4'), floors: [1, 1], floorHeight: 7.5, setbacks: { front: 10, side: 5, rear: 6 }, minWidth: 24, maxWidth: 44, minDepth: 18, maxDepth: 30, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
  );
  // Thin zones filled (PACK_AUDIT step 4): the plan's duplex, a county road shop, condo cabins and a
  // ski shop; the rest recycled across the three Jackson packs (a Town type standing in the valley,
  // a Village garage in the Town) so every zone has at least two types of its own.
  buildingTypes.push(
    T({ id: 'jht-duplex', name: 'Mountain duplex (Jackson)', semi: true, fills: JHT('residential/medium:3').concat(JHV('residential/medium:2')), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 0, rear: 8 }, driveway: 3, minWidth: 7, maxWidth: 9, minDepth: 10, maxDepth: 13, roofTypes: ['gable'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'wood-siding', 'log'], yardTrees: [1, 2], porchKinds: [['door', 2], ['full', 1]], odds: { porch: 0.6, chimney: 0.5 } }),
    T({ id: 'jht-road-shop', name: 'County road shop (Jackson)', character: 'workshop', fills: JHT('industrial/high:2,industrial/medium:1'), floors: [1, 1], floorHeight: 6.5, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 16, maxDepth: 24, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T(Object.assign({ id: 'jtv-cabin-condos', name: 'Condo cabins (Teton Village)', fills: JTV('residential/medium:3,residential/high:1'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 6, side: 3, rear: 8 }, driveway: 0, minWidth: 16, maxWidth: 24, minDepth: 12, maxDepth: 15, yardTrees: [1, 3], notch: 0.3, porchKinds: [['door', 1]], odds: { porch: 0.5, chimney: 0.6, balconies: 0.9 } }, LODGE)),
    T(Object.assign({ id: 'jtv-ski-shop', name: 'Ski rental and shop (Teton Village)', character: 'shop', trades: W('outfitter:6,gifts,icecream'), fills: JTV('commercial/low:3,commercial/medium:1'), floors: [1, 2], tallShare: 0.4, floorHeight: 3.6, setbacks: { front: 4, side: 2, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 18, minDepth: 10, maxDepth: 16, odds: { chimney: 0.3 } }, LODGE)),
  );
  also('jh-valley', [['jhv-homestead', 'residential/estate:2'], ['jht-employee-housing', 'residential/high:2'], ['jht-motel', 'commercial/high:2'], ['jht-timber-office', 'office/low:1,office/medium:2,office/high:2'], ['jht-log-office', 'office/low:2']]);
  also('jh-town', [['jtv-maintenance', 'industrial/low:2']]);
  also('jh-village', [['jtv-maintenance', 'industrial/high:1'], ['jtv-mountain-home', 'residential/low:1'], ['jtv-village-shops', 'commercial/high:1'], ['jtv-operations', 'office/low:1'], ['jtv-snowcat-barn', 'industrial/low:1']]);
  const hotelBefore = { front: 8 };
  // the types cut down to the size the place really is (REGION_PACK_GUIDE.md 5a, its size table): a
  // branch bank is 100-180 sq m, not 290; one hotel sundries store or pawn shop, not a warehouse; a
  // corner shop a storefront or two, not 40 m of one. Migration 110 lowers a map's own sizes to
  // these, never raises them
  const shrunk = ['bank', 'northeast-colonial-bank', 'cne-savings-bank', 'cnu-branch-bank', 'rfl-town-bank', 'okn-bank', 'hnw-sundries-store', 'lvs-pawn-shop', 'corner-shop'];
  // the commercial blocks 12 m and more across that were one shop: real ones are a row of
  // storefronts, 6-7 m each (one door, one shop, one room); migration 110 gives a map's own copy
  // its unitWidth when it has none
  const split = { 'chf-streetcar-block': 6.5, 'chf-terra-cotta-block': 6.5, 'chb-shops-and-offices': 6.5, 'chb-commercial-block': 6.5, 'chf-taxpayer-row': 6.5, 'lad-broadway-shop': 7, 'sfd-chinatown-shop': 6, 'chl-loft-store': 7 };
  // the roadside pads' front setbacks and least lots before they were cut to fit a village's
  // commercial lots (doc.js migration 109): a row of stalls and the aisle in front, not three
  const padBefore = { 'fast-food': [21, [40, 52]], 'donut-shop': [16, [30, 40]], 'convenience-store': [16, [32, 44]], bank: [16, [36, 48]], pharmacy: [21, [44, 56]], restaurant: [21, [40, 52]] };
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
  vocab.characters = [['', 'Nothing special'], ['shop', 'Shop with rooms above'], ['strip', 'Strip of shops'], ['gas', 'Gas station'], ['office', 'Office'], ['warehouse', 'Warehouse'], ['workshop', 'Workshop'], ['fishhouse', 'Lobster pound / bait shop / fish pier'], ['clubhouse', 'Golf clubhouse'], ['factory', 'Factory'], ['boatshop', 'Boat repair shop'], ['boatbuild', 'Boat builder'], ['boatyard', 'Boat storage yard'], ['orchard', 'Apple orchard'], ['pumpkins', 'Pumpkin patch'], ['treefarm', 'Christmas tree farm'], ['berries', 'Berry farm'], ['nursery', 'Plant nursery'], ['haybarn', 'Hay barn'], ['canefield', 'Sugarcane farm (Okinawa)'], ['paddy', 'Rice paddy farm (Japan)'], ['carlot', 'Used-car lot'], ['plaza', 'Strip plaza (anchored)'], ['mall', 'Enclosed mall'], ['apartments', 'Garden-apartment complex'], ['townhomes', 'Townhome community'], ['walkup', 'Walk-up apartments'], ['fastfood', 'Fast food'], ['donut', 'Coffee and donut shop'], ['convenience', 'Convenience store'], ['bank', 'Bank'], ['bankhall', 'Bank (walk-in, no drive-through)'], ['pharmacy', 'Pharmacy'], ['bigbox', 'Big-box store'], ['restaurant', 'Restaurant'], ['shack', 'Seafood shack / ice cream stand'], ['inn', 'Inn (a house with a sign)'], ['hotel', 'Hotel'], ['garage', 'Parking garage'], ['school', 'School'], ['hall', 'Town hall'], ['church', 'Church'], ['firehouse', 'Fire station'], ['police', 'Police station'], ['hospital', 'Hospital']];
  // Bare materials come in their own colours, not the biome's house paints.
  Object.assign(vocab.materialColors, {
    // Japan: the tile, panel and copper walls and both tile roofs come in their own colours
    'tile-cladding': W('@jp-tile'),
    'alc-panel': W('#d8d4ca:3,#c9c5bb:2,#e4e0d6:2,#b8b4aa'),
    'copper-front': W('@copper-patina'),
    'weathered-concrete': W('#b4b1aa:3,#a6a39c:3,#c2beb4:2,#9a978f'),
    'coral-stone': W('#f2ecdc:3,#ece4d0:2,#f8f2e4:2,#ddd6c2'),
    kawara: W('@ibushi:3,@glazed-kawara:2'),
    'ryukyu-tile': W('@ryukyu-red'),
    kayabuki: W('@kaya'),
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
      transit: { entrance: 'boston', car: 'boston' }, // (its subway entrances and cars: view3d TRANSIT)
      frontFence: { share: 0.9, styles: [['wrought-iron', 1]] },
      lots: {
        residential: { estate: [12, 34], low: [7.6, 34], medium: [6.5, 27], high: [15, 34] },
        commercial: { low: [7.6, 27], medium: [8, 30], high: [24, 34] },
        office: { low: [7.6, 34], medium: [15, 34], high: [24, 36] },
        industrial: { low: [8, 20], medium: [15, 30], high: [30, 45] },
      },
      wallColors: W('#e3d9c6:2,#c9bfae:2,#8a8378'),
      wallMaterials: W('brick:9,brownstone:2,stone'),
      [BRICKS]: W('@buff-brick,@red-brick:10,#9a5440:2'),
      roofTypes: W('mansard:5,flat:4,gable'), roofColors: W('@slate:5,#4f5d6b:2'),
      roofMaterials: W('slate:7,membrane:3'),
      windowStyles: W('double-hung-2over2:4,double-hung-6over6:3,arched:2,bay'),
      trimColors: W('@white-trim:3,#1f2226:4,#2f4a3a:2'),
      treeSpecies: W('honey-locust:4,callery-pear:2,linden:2,london-plane:2,elm,saucer-magnolia'),
      // gas lamps on cast-iron posts instead of wooden poles and wires, and brick sidewalks
      streetLamps: 'gas', sidewalks: 'brick',
    },
    {
      id: 'bos-three-deckers', name: 'Boston Three-Deckers', color: '#a9b89a',
      transit: { entrance: 'boston', car: 'boston' }, // (its subway entrances and cars: view3d TRANSIT)
      frontFence: { share: 0.7, styles: [['chain-link', 5], ['stone-wall', 2], ['wrought-iron', 1]] },
      lots: {
        residential: { estate: [20, 40], low: [12, 30], medium: [12, 30], high: [30, 36] },
        commercial: { low: [9, 24], medium: [15, 28], high: [24, 32] },
        office: { low: [12, 30], medium: [18, 30], high: [24, 36] },
        industrial: { low: [15, 30], medium: [25, 40], high: [40, 60] },
      },
      wallColors: W('#f2efe6:3,#c9c9c2:3,#e8dfb0:2,#a9b89a:2,#8fa3b8:2,#c2b08a:2,#b8bdc0'),
      wallMaterials: W('clapboard:5,vinyl-siding:4,shingle:2,brick:2'),
      [BRICKS]: W('@buff-brick:2,@red-brick:6'),
      roofTypes: W('flat:6,gable:3,hip:2'), roofColors: W('#3a3d42:3,#5a5148:2,#6a6f73:2'),
      roofMaterials: W('membrane:5,asphalt-shingle:5'),
      windowStyles: W('double-hung-1over1:5,double-hung-2over2:3'),
      trimColors: W('@white-trim:7,#2a2d33'),
      treeSpecies: W('norway-maple:4,linden:2,honey-locust:2,callery-pear:2,maple'),
    },
    {
      id: 'bos-downtown', name: 'Boston Downtown & Waterfront', color: '#9a9390',
      transit: { entrance: 'boston', car: 'boston' }, // (its subway entrances and cars: view3d TRANSIT)
      lots: {
        residential: { estate: [20, 30], low: [7, 14], medium: [8, 20], high: [10, 22] },
        commercial: { low: [7, 16], medium: [15, 25], high: [30, 40] },
        office: { low: [12, 20], medium: [20, 30], high: [35, 45] },
        industrial: { low: [12, 30], medium: [12, 60], high: [35, 55] },
      },
      wallColors: W('#c9c2b0:3,#a8a39a:2,#e3d9c6:2'),
      wallMaterials: W('brick:5,granite:3,stone:2,brownstone'),
      [BRICKS]: W('@buff-brick:2,@red-brick:8,#9a5440:2'),
      roofTypes: W('flat:8,mansard:2,gable'), roofColors: W('@slate:5,#4f6a5a'),
      roofMaterials: W('membrane:7,slate:2'),
      windowStyles: W('double-hung-2over2:3,double-hung-1over1:3,arched:2,industrial-grid:2,curtain-wall'),
      trimColors: W('@heritage-trim:3,#2a2d33:3,#c9c5bb:2'),
      treeSpecies: W('honey-locust:3,linden:2,london-plane:2,zelkova:2'),
      streetLamps: 'acorn', sidewalks: 'brick',
    },
  );
  const BBR = PF('bos-brick-rows');
  const BTD = PF('bos-three-deckers');
  const BDT = PF('bos-downtown');
  const BOS_SHOPS = W('general:3,gallery:2,books:2,gifts:2,salon,liquor,cleaners,pub');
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
    // (the audit: Beacon Hill's and Back Bay's cafes, bistros, boutiques and antiques)
    T({ id: 'bbr-charles-street-row', name: 'Charles Street shops (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('cafe:2,restaurant/bistro:1.5,boutique:2,antique:1.5,bakery:1,grocer:1,pub:1,salon:0.8,books:0.6'), unitWidth: 7, fills: BBR('commercial/medium:2.5,commercial/low:2'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick'] }),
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
    T({ id: 'btd-three-decker', backPorches: 'stacked', name: 'Three-decker (Boston)', bow: ['round', 'angled'], bowShare: 0.85, stackedPorches: true, cornice: true, foundation: 0.8, fills: BTD('residential/medium:5,residential/high:1'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 3, side: 1.3, rear: 8 }, driveway: 2.6, minWidth: 6.5, maxWidth: 7.6, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding', 'vinyl-siding'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.95, chimney: 0.1, dormers: 0 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-queen-anne-decker', backPorches: 'stacked', name: 'Queen Anne three-decker (Boston)', bow: 'angled', bowShare: 0.5, stackedPorches: true, foundation: 0.8, fills: BTD('residential/medium:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 3, side: 1.3, rear: 8 }, driveway: 2.6, minWidth: 6.5, maxWidth: 7.6, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['shingle', 'clapboard'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.95, chimney: 0.2, dormers: 0.3 }, porchKinds: [['full', 1]] }),
    T({ id: 'btd-two-decker', backPorches: 'stacked', name: 'Two-decker (Boston)', bow: ['round', 'angled'], bowShare: 0.6, stackedPorches: true, foundation: 0.8, fills: BTD('residential/medium:2,residential/low:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 1.5, rear: 8 }, driveway: 2.6, minWidth: 6.5, maxWidth: 8, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'flat', 'hip'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding', 'shingle'], yardTrees: [0, 1], notch: 0, odds: { porch: 0.9, chimney: 0.2, dormers: 0.2 }, porchKinds: [['full', 1]] }),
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
    // (the audit: Dorchester's and Somerville's squares: the pub, the barber, the bakery, the coffee)
    T({ id: 'btd-neighborhood-row', name: 'Neighborhood square shops (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('cafe:1,bakery:1,barber:1.5,pub:1.5,bar/tavern:1,restaurant:1,grocer:1.2,market:0.6,pharmacy:0.5,phones:0.5'), unitWidth: 6.5, fills: BTD('commercial/low:2,commercial/medium:3'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.3, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], odds: { cupola: 0.2 } }),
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
    // (the audit: the North End's red-sauce restaurants, espresso bars and pastry shops)
    T({ id: 'bdt-north-end-cafe', name: 'Italian restaurant / pastry shop under a tenement (Boston)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('restaurant/italian:3,cafe/espresso:2,bakery:2,grocer:1,pub:0.5'), fills: BDT('commercial/low:4,commercial/medium:1'), floors: [4, 5], tallShare: 0.5, floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 6, maxWidth: 9, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-2over2'], wallMaterials: ['brick'], odds: { fireEscape: 0.7 } }),
    T({ id: 'bdt-granite-block', name: 'Granite commercial block (Boston)', streetWall: true, flush: true, character: 'shop', trades: W('general:2,books,gallery,outfitter'), unitWidth: 7, fills: BDT('commercial/medium:3,commercial/low:1'), floors: [4, 4], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 16, maxDepth: 22, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['granite'], odds: { dormers: 0.4 } }),
    // (the audit: Downtown Crossing's coffee, lunch places, pubs and pharmacies)
    T({ id: 'bdt-downtown-row', name: 'Downtown shops and eateries (Boston)', streetWall: true, flush: true, character: 'shop', trades: W('cafe:2,restaurant:2,pub:1.5,boutique:1.5,pharmacy:1,phones:0.6,bakery:0.8,barber:0.5'), unitWidth: 7, fills: BDT('commercial/medium:3,commercial/high:1'), floors: [4, 4], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 16, maxDepth: 22, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['granite'], odds: { dormers: 0.4 } }),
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
      transit: { entrance: 'dc', car: 'dc' }, // (its subway entrances and cars: view3d TRANSIT)
      frontFence: { share: 0.9, styles: [['wrought-iron', 1]] },
      lots: {
        residential: { estate: [18, 40], low: [15, 40], medium: [6, 30], high: [36, 40] },
        commercial: { low: [6, 30], medium: [8, 30], high: [28, 36] },
        office: { low: [6, 30], medium: [18, 34], high: [32, 40] },
        industrial: { low: [10, 30], medium: [20, 34], high: [36, 48] },
      },
      wallColors: W('#e3d9c6:2,#d8cdb0:2,#c9bfae'),
      wallMaterials: W('brick:9,brownstone:2,painted-brick:2,stone'),
      [BRICKS]: W('@buff-brick,@bright-red-brick:13'),
      roofTypes: W('flat:7,mansard:2,gable'), roofColors: W('#3a3d42:3,#4a4555:2,#5a4a52'),
      roofMaterials: W('membrane:6,slate:4'),
      windowStyles: W('double-hung-1over1:4,double-hung-2over2:4,arched:2,bay'),
      trimColors: W('@white-trim:3,@heritage-trim:4,#1f2226:4'),
      treeSpecies: W('willow-oak:4,maple:3,pin-oak:2,zelkova:2,elm,linden,london-plane,ginkgo,crape-myrtle,magnolia'),
      // post-top globe lamps and brick sidewalks
      streetLamps: 'globe', sidewalks: 'brick',
    },
    {
      id: 'dc-downtown', name: 'DC Downtown', color: '#a8a39a',
      transit: { entrance: 'dc', car: 'dc' }, // (its subway entrances and cars: view3d TRANSIT)
      lots: {
        residential: { estate: [16, 35], low: [6, 30], medium: [24, 40], high: [45, 50] },
        commercial: { low: [8, 30], medium: [24, 40], high: [50, 60] },
        office: { low: [20, 30], medium: [36, 45], high: [60, 60] },
        industrial: { low: [20, 35], medium: [36, 50], high: [60, 70] },
      },
      wallColors: W('#d8d3c6:3,#c9c4b8:3,#b8b2a4:2,#e2ddd0:2'),
      wallMaterials: W('concrete:5,glass:4,limestone:3,brick:3,metal-panel'),
      [BRICKS]: W('@red-brick:2,@buff-brick:3,@bright-red-brick:4'),
      roofTypes: W('flat:10'), roofColors: W('#3a3d42:3,#5a5d62:2'),
      roofMaterials: W('membrane:10'),
      windowStyles: W('small-punched:4,curtain-wall:3,ribbon:2,double-hung-1over1:2'),
      trimColors: W('#5a4a3a:3,#3a3d42:3,#8a8d92:2'),
      treeSpecies: W('willow-oak:4,maple:2,zelkova:2,honey-locust:2,linden:2,elm'),
      streetLamps: 'globe', sidewalks: 'brick',
    },
    {
      id: 'dc-federal', name: 'DC Federal City', color: '#d8d0bc',
      transit: { entrance: 'dc', car: 'dc' }, // (its subway entrances and cars: view3d TRANSIT)
      lots: {
        residential: { estate: [40, 60], low: [6, 25], medium: [5, 20], high: [50, 60] },
        commercial: { low: [12, 20], medium: [30, 40], high: [60, 70] },
        office: { low: [30, 40], medium: [80, 60], high: [140, 80] },
        industrial: { low: [20, 30], medium: [40, 50], high: [70, 70] },
      },
      wallColors: W('#e2dac6:3,#d8d0bc:3,#c9c4b8:2'),
      wallMaterials: W('limestone:7,concrete:3,brick:2,stone'),
      [BRICKS]: W('@red-brick:2,@bright-red-brick:5'),
      roofTypes: W('hip:4,mansard:3,flat:4'), roofColors: W('#a8553a:5,#9a4a32:3,#3a3d42:2'),
      roofMaterials: W('clay-tile:6,membrane:4'),
      windowStyles: W('double-hung-6over6:3,arched:2,small-punched:2,ribbon:2,double-hung-1over1:2'),
      trimColors: W('#6a5a3a:3,#c9c4b8:3,#3a3d42:2'),
      treeSpecies: W('elm:4,yoshino-cherry:3,willow-oak:3,oak:2,magnolia:2'),
      streetLamps: 'globe',
    },
  );
  const DCR = PF('dc-rowhouse');
  const DCD = PF('dc-downtown');
  const DCF = PF('dc-federal');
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
    // (the audit: U Street's and the H Street corridor's coffee, bars, restaurants, bakeries and barbers)
    T({ id: 'dcr-avenue-eateries', name: 'Avenue eateries and shops (DC)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('cafe:2,restaurant:1.2,restaurant/bistro:0.6,bar/tavern:1.2,pub:0.8,bakery:0.8,barber:0.8,grocer:0.8,pharmacy:0.5'), fills: DCR('commercial/low:2,commercial/medium:3,commercial/high:1'), floors: [2, 3], tallShare: 0.6, floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 12, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'painted-brick'] }),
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
    T(Object.assign({ id: 'dcd-office-conversion', name: 'Office block turned flats (DC)', fills: DCD('residential/medium:2'), floors: [9, 9], floorHeight: 3.0, maxWidth: 36, minWidth: 20, minDepth: 18, maxDepth: 28, windowStyles: ['small-punched', 'ribbon'], wallMaterials: ['concrete'], porchKinds: [['door', 1]], odds: { penthouse: 0.5, balconies: 0.6 } }, DBOX)),
    T(Object.assign({ id: 'dcd-apartment-box', cornerChamfer: 3.5, name: 'Twelve-storey apartment block (DC)', stoneBase: 1, fills: DCD('residential/high:3'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.2, maxWidth: 50, minWidth: 30, minDepth: 24, maxDepth: 40, windowStyles: ['curtain-wall', 'ribbon', 'small-punched'], wallMaterials: ['brick', 'metal-panel', 'glass'], porchKinds: [['door', 1]], odds: { penthouse: 0.7, balconies: 0.4 } }, DBOX)),
    T(Object.assign({ id: 'dcd-coop-slab', name: 'Co-op apartment slab (DC)', fills: DCD('residential/high:2'), floors: [10, 12], floorHeight: 3.0, maxWidth: 50, minWidth: 30, minDepth: 16, maxDepth: 22, windowStyles: ['ribbon', 'small-punched'], wallMaterials: ['concrete', 'brick'], porchKinds: [['door', 1]], odds: { balconies: 0.9 } }, DBOX)),
    T(Object.assign({ id: 'dcd-victorian-commercial', name: 'Victorian commercial row (DC)', cornice: true, castIron: true, character: 'shop', trades: DC_SHOPS, fills: DCD('commercial/low:3'), floors: [3, 4], floorHeight: 3.6, maxWidth: 10, minWidth: 6, minDepth: 14, maxDepth: 20, windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'painted-brick'] }, DBOX)),
    // (the audit: downtown's lunch places, coffee, bars and pharmacies)
    T(Object.assign({ id: 'dcd-lunch-row', name: 'Downtown eateries in a Victorian row (DC)', cornice: true, castIron: true, character: 'shop', trades: W('restaurant:2,restaurant/steakhouse:0.5,cafe:2,bar/tavern:1,pub:1,pharmacy:1,takeout:1,bakery:0.5'), fills: DCD('commercial/low:2,commercial/medium:2,commercial/high:1'), floors: [3, 4], floorHeight: 3.6, maxWidth: 10, minWidth: 6, minDepth: 14, maxDepth: 20, windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'painted-brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-kept-facade-shop', name: 'Shop in a kept facade (DC)', cornice: true, character: 'shop', trades: W('takeout:3,general:2,cleaners'), fills: DCD('commercial/low:2'), floors: [3, 3], floorHeight: 3.6, maxWidth: 12, minWidth: 6, minDepth: 14, maxDepth: 20, windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-hotel', cornerChamfer: 3.5, odds: { penthouse: 0.5 }, name: 'Downtown hotel (DC)', cornice: true, stoneBase: 1, character: 'hotel', fills: DCD('commercial/medium:3'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.3, maxWidth: 40, minWidth: 22, minDepth: 22, maxDepth: 36, windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['limestone', 'brick', 'concrete'] }, DBOX)),
    T(Object.assign({ id: 'dcd-department-store', name: 'Department store (DC)', cornice: true, character: 'shop', trades: W('general'), fills: DCD('commercial/medium:2'), floors: [6, 8], floorHeight: 4.2, maxWidth: 40, minWidth: 24, minDepth: 26, maxDepth: 38, windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['limestone'] }, DBOX)),
    T(Object.assign({ id: 'dcd-mixed-use-block', cornerChamfer: 3.5, name: 'Mixed-use block over shops (DC)', character: 'shop', trades: DC_SHOPS, fills: DCD('commercial/high:3'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.3, maxWidth: 60, minWidth: 34, minDepth: 30, maxDepth: 50, windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'brick', 'metal-panel'], odds: { penthouse: 0.7, balconies: 0.3 } }, DBOX)),
    T(Object.assign({ id: 'dcd-convention-hall', name: 'Convention hall (DC)', character: 'hall', fills: DCD('commercial/high:1'), floors: [3, 3], floorHeight: 7.5, maxWidth: 60, minWidth: 40, minDepth: 40, maxDepth: 56, windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'limestone'] }, DBOX)),
    T(Object.assign({ id: 'dcd-retained-front-office', odds: { penthouse: 0.7 }, name: 'Office behind kept row fronts (DC)', character: 'office', stepBack: true, tiers: [[0.25, 6]], fills: DCD('office/low:3'), floors: [12, 12], floorHeight: 3.3, maxWidth: 30, minWidth: 18, minDepth: 22, maxDepth: 30, windowStyles: ['curtain-wall', 'double-hung-1over1'], wallMaterials: ['glass', 'brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-small-office', name: 'Small limestone office (DC)', character: 'office', cornice: true, fills: DCD('office/low:2'), floors: [6, 8], floorHeight: 3.4, maxWidth: 30, minWidth: 16, minDepth: 18, maxDepth: 28, windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['limestone', 'brick'] }, DBOX)),
    T(Object.assign({ id: 'dcd-k-street-box', cornerChamfer: 3.5, odds: { penthouse: 0.8 }, name: 'Precast office box (DC)', character: 'office', fills: DCD('office/medium:4,office/high:1'), floors: [11, 12], tallShare: 0.6, floorHeight: 3.3, maxWidth: 45, minWidth: 30, minDepth: 30, maxDepth: 44, windowStyles: ['small-punched', 'ribbon'], wallMaterials: ['concrete'] }, DBOX)),
    T(Object.assign({ id: 'dcd-limestone-office', cornerChamfer: 3.5, odds: { penthouse: 0.6 }, name: 'Limestone avenue office (DC)', character: 'office', cornice: true, stoneBase: 1, fills: DCD('office/medium:2'), floors: [11, 12], floorHeight: 3.3, maxWidth: 45, minWidth: 30, minDepth: 30, maxDepth: 44, windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['limestone'] }, DBOX)),
    T(Object.assign({ id: 'dcd-trophy-office', cornerChamfer: 3.5, odds: { penthouse: 0.9 }, name: 'Glass and stone trophy office (DC)', character: 'office', stoneBase: 1, fills: DCD('office/high:3'), floors: [12, 12], floorHeight: 3.3, maxWidth: 60, minWidth: 40, minDepth: 40, maxDepth: 58, windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'glass', 'limestone'] }, DBOX)),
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
    T({ id: 'dcf-museum', entrance: 'bronze', foundation: 1.2, name: 'Limestone museum (DC)', character: 'hall', stoneBase: 1, cornice: true, fills: DCF('commercial/high:2'), floors: [3, 3], floorHeight: 6.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 0, minWidth: 40, maxWidth: 66, minDepth: 30, maxDepth: 52, roofTypes: ['flat', 'hip'], windowStyles: ['arched', 'small-punched'], wallMaterials: ['limestone', 'limestone', 'concrete'], porchKinds: [['door', 1]] }),
    T({ id: 'dcf-temporary-building', name: 'Temporary federal building (DC)', character: 'office', fills: DCF('office/low:2'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 38, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['stucco', 'concrete'] }),
    T({ id: 'dcf-federal-annex', name: 'Brick federal annex (DC)', character: 'office', cornice: true, fills: DCF('office/low:3'), floors: [4, 4], floorHeight: 3.6, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 38, minDepth: 16, maxDepth: 30, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'] }),
    T({ id: 'dcf-agency-building', entrance: 'bronze', foundation: 1.2, name: 'Beaux-Arts agency building (DC)', character: 'office', cornice: true, stoneBase: 1, grand: true, fills: DCF('office/medium:3'), floors: [6, 7], floorHeight: 4.4, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 50, maxWidth: 76, minDepth: 30, maxDepth: 52, roofTypes: ['mansard', 'hip'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['limestone'] }),
    T({ id: 'dcf-concrete-agency', name: 'Concrete agency office (DC)', character: 'office', fills: DCF('office/medium:2,office/high:1'), floors: [8, 10], floorHeight: 3.7, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 50, maxWidth: 76, minDepth: 30, maxDepth: 52, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['concrete'] }),
    T({ id: 'dcf-departmental-block', entrance: 'bronze', foundation: 1.2, name: 'Departmental block round its courts (DC)', character: 'office', cornice: true, stoneBase: 1, grand: true, court: 0.8, fills: DCF('office/high:4'), floors: [7, 8], floorHeight: 4.6, setbacks: { front: 10, side: 4, rear: 8 }, driveway: 0, minWidth: 90, maxWidth: 130, minDepth: 40, maxDepth: 64, roofTypes: ['hip', 'mansard'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['limestone'] }),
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
      transit: { entrance: 'chicago', car: 'chicago' }, // (its subway entrances and cars: view3d TRANSIT)
      lots: {
        residential: { estate: [15.2, 38], low: [7.6, 38], medium: [7.6, 38], high: [36, 38] },
        commercial: { low: [7.6, 30], medium: [15, 30], high: [30, 38] },
        office: { low: [7.6, 30], medium: [15, 38], high: [30, 38] },
        industrial: { low: [12, 30], medium: [30, 45], high: [60, 80] },
      },
      wallColors: W('#e8e0cc:2,#d9d2c0:2,#c9c4b8'),
      wallMaterials: W('brick:7,greystone:4,clapboard:2,vinyl-siding'),
      [BRICKS]: W('@buff-brick:2,@dark-brick:3,@bright-red-brick:9'),
      roofTypes: W('flat:8,gable:3'), roofColors: W('@slate:5,#5a4a42'),
      roofMaterials: W('membrane:7,asphalt-shingle:3'),
      windowStyles: W('double-hung-1over1:6,arched:2,bay'),
      trimColors: W('@dark-trim:5,@heritage-trim:4,#f2efe6'),
      treeSpecies: W('honey-locust:4,silver-maple:3,maple:3,green-ash:3,linden:2,hackberry:2,elm'),
      // cobra heads on steel poles down the streets; the wires run in the alleys
      streetLamps: 'cobra',
    },
    {
      id: 'chi-bungalow', name: 'Chicago Bungalow Belt', color: '#8a4a3a',
      transit: { entrance: 'chicago', car: 'chicago' }, // (its subway entrances and cars: view3d TRANSIT)
      lots: {
        residential: { estate: [23, 45], low: [9.1, 38], medium: [7.6, 38], high: [30, 38] },
        commercial: { low: [7.6, 30], medium: [15, 30], high: [45, 60] },
        office: { low: [12, 30], medium: [20, 38], high: [30, 40] },
        industrial: { low: [15, 38], medium: [45, 60], high: [90, 120] },
      },
      wallColors: W('#e8e0cc:2,#d9cfb8:2,#b8bdc0'),
      wallMaterials: W('brick:9,stucco,vinyl-siding'),
      [BRICKS]: W('@bright-red-brick:4,@red-brick:3,@buff-brick:2,@dark-brick:3,#a86a3a:2'),
      roofTypes: W('hip:7,gable:2,flat:2'), roofColors: W('#4a3a2e:3,#3a4a3a:2,#6a3a2e:2,#5a5d62:2'),
      roofMaterials: W('asphalt-shingle:8,membrane:2'),
      windowStyles: W('double-hung-1over1:5,casement:2,picture:2,bay'),
      trimColors: W('@white-trim:3,#4a3a2e:3,#2f4a3a:2'),
      treeSpecies: W('silver-maple:4,maple:3,honey-locust:3,green-ash:3,linden,callery-pear,bur-oak'),
      streetLamps: 'cobra',
    },
    {
      id: 'chi-loop', name: 'Chicago Loop & Lakefront', color: '#c9c2b0',
      transit: { entrance: 'chicago', car: 'chicago' }, // (its subway entrances and cars: view3d TRANSIT)
      lots: {
        residential: { estate: [12, 38], low: [6, 30], medium: [15, 38], high: [40, 50] },
        commercial: { low: [8, 30], medium: [20, 40], high: [60, 60] },
        office: { low: [15, 30], medium: [30, 45], high: [50, 60] },
        industrial: { low: [15, 30], medium: [30, 45], high: [60, 60] },
      },
      wallColors: W('#e8e2d2:3,#d8d0bc:2,#c9c4b8:2'),
      wallMaterials: W('terra-cotta:4,brick:4,stone:3,glass:4,greystone'),
      [BRICKS]: W('@buff-brick:2,@dark-brick:3,@bright-red-brick:5'),
      roofTypes: W('flat:10'), roofColors: W('#3a3d42:3,#5a5d62:2'),
      roofMaterials: W('membrane:10'),
      windowStyles: W('double-hung-1over1:4,curtain-wall:4,arched:2,ribbon:2'),
      trimColors: W('#2f4a3a:3,#5a4a3a:2,#1f2226:3,#e8e2d2'),
      treeSpecies: W('honey-locust:4,linden:3,ginkgo:2,elm'),
      streetLamps: 'cobra',
    },
  );
  const CHF = PF('chi-flats');
  const CHB = PF('chi-bungalow');
  const CHL = PF('chi-loop');
  const CHI_SHOPS = W('general:4,liquor:3,takeout:2,cleaners:2,salon:2,pizza,tax');
  // a Chicago flat: standing alone across a gangway (no street wall), behind a front yard, on a
  // raised basement with stairs up to the first floor
  const GANG = { driveway: 0, notch: 0, yardTrees: [0, 1], porchKinds: [['stoop', 1]] };
  buildingTypes.push(
    // Chicago Flats: houses and flats
    T(Object.assign({ id: 'chf-greystone-house', alleyGarage: 0.6, name: 'Greystone house (Chicago)', bow: 'angled', bowShare: 0.7, turret: 0.4, grand: true, cornice: true, foundation: 1.3, fills: CHF('residential/estate:3'), floors: [3, 3], floorHeight: 3.5, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 9, maxWidth: 13, minDepth: 16, maxDepth: 20, roofTypes: ['flat', 'mansard'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['greystone'], odds: { porch: 1, chimney: 0.4, dormers: 0.3 } }, GANG)),
    T(Object.assign({ id: 'chf-queen-anne-mansion', alleyGarage: 0.6, name: 'Queen Anne brick mansion (Chicago)', bow: 'round', bowShare: 0.7, turret: 0.7, grand: true, foundation: 1.0, fills: CHF('residential/estate:2'), floors: [3, 3], floorHeight: 3.4, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 10, maxWidth: 13, minDepth: 15, maxDepth: 19, roofTypes: ['cross-gable', 'hip'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.8, dormers: 0.6 } }, GANG, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chf-classical-house', alleyGarage: 0.6, name: 'Classical Revival brick house (Chicago)', grand: true, cornice: true, foundation: 1.0, fills: CHF('residential/estate:2'), floors: [2, 3], floorHeight: 3.4, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 10, maxWidth: 13, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.6, dormers: 0.5 } }, GANG, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'chf-frame-cottage', alleyGarage: 0.6, name: 'Frame workers’ cottage (Chicago)', foundation: 1.3, fills: CHF('residential/low:4'), floors: [1, 1], floorHeight: 3.3, setbacks: { front: 4.5, side: 0.6, rear: 14 }, minWidth: 5.5, maxWidth: 6.4, minDepth: 11, maxDepth: 15, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding', 'wood-siding'], odds: { porch: 1, chimney: 0.4, dormers: 0.2 } }, GANG)),
    T(Object.assign({ id: 'chf-brick-cottage', alleyGarage: 0.7, name: 'Brick workers’ cottage (Chicago)', cornice: true, foundation: 1.3, fills: CHF('residential/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 4.5, side: 0.6, rear: 14 }, minWidth: 5.5, maxWidth: 6.4, minDepth: 11, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.3, dormers: 0 } }, GANG)),
    T(Object.assign({ id: 'chf-frame-victorian', alleyGarage: 0.7, name: 'Frame Victorian house (Chicago)', foundation: 1.0, fills: CHF('residential/low:2'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 4.5, side: 0.6, rear: 14 }, minWidth: 5.8, maxWidth: 6.4, minDepth: 12, maxDepth: 15, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding'], odds: { porch: 1, chimney: 0.3, dormers: 0.2 } }, GANG, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chf-greystone-two-flat', backPorches: 'stacked', alleyGarage: 0.75, name: 'Greystone two-flat (Chicago)', bow: 'angled', bowShare: 0.85, cornice: true, foundation: 1.3, fills: CHF('residential/medium:4'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['greystone'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG)),
    T(Object.assign({ id: 'chf-brick-two-flat', backPorches: 'stacked', alleyGarage: 0.75, name: 'Brick two-flat (Chicago)', bow: 'angled', bowShare: 0.55, cornice: true, foundation: 1.2, fills: CHF('residential/medium:4'), floors: [2, 2], floorHeight: 3.3, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG)),
    T(Object.assign({ id: 'chf-frame-two-flat', backPorches: 'stacked', alleyGarage: 0.7, name: 'Frame two-flat (Chicago)', stackedPorches: true, foundation: 1.0, fills: CHF('residential/medium:2'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 14, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['clapboard', 'vinyl-siding'], odds: { porch: 1, chimney: 0.2, dormers: 0.1 } }, GANG, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chf-three-flat', backPorches: 'stacked', alleyGarage: 0.6, name: 'Three-flat (Chicago)', bow: 'angled', bowShare: 0.7, cornice: true, foundation: 1.2, fills: CHF('residential/medium:3'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 5, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 17, maxDepth: 21, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['greystone', 'brick', 'brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG)),
    T({ id: 'chf-courtyard-building', name: 'Courtyard apartment building (Chicago)', court: 0.85, cornice: true, foundation: 0.8, fills: CHF('residential/high:4'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 4, side: 0.6, rear: 8 }, driveway: 0, minWidth: 28, maxWidth: 44, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'chf-four-plus-one', name: 'Four-plus-one apartments (Chicago)', fills: CHF('residential/high:2'), floors: [5, 5], floorHeight: 2.9, setbacks: { front: 4, side: 1, rear: 8 }, driveway: 0, minWidth: 22, maxWidth: 36, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.6 } }),
    // Chicago Flats: streetcar-street shops, offices, works
    T({ id: 'chf-store-and-flats', name: 'Store-and-flats (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: CHI_SHOPS, fills: CHF('commercial/low:4'), floors: [2, 2], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 6.5, maxWidth: 8, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick', 'greystone'] }),
    T({ id: 'chf-corner-tavern', name: 'Corner tavern with flats over (Chicago)', streetWall: true, flush: true, cornice: true, character: 'restaurant', fills: CHF('commercial/low:2'), floors: [2, 2], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 6.5, maxWidth: 8, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'chf-taxpayer-row', name: 'One-storey taxpayer shops (Chicago)', streetWall: true, flush: true, character: 'shop', unitWidth: 6.5, trades: CHI_SHOPS, fills: CHF('commercial/low:2,commercial/medium:1'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 15, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick', 'terra-cotta'] }),
    T({ id: 'chf-streetcar-block', name: 'Streetcar-street commercial block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', unitWidth: 6.5, trades: CHI_SHOPS, bow: 'round', bowShare: 0, fills: CHF('commercial/medium:4'), floors: [3, 3], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick', 'greystone'] }),
    // (the audit: Pilsen's and Wicker Park's Polish and Mexican bakeries, taquerias, coffee and barbers)
    T({ id: 'chf-neighborhood-row', name: 'Neighborhood shops and eateries (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', unitWidth: 6.5, trades: W('bakery:1.6,restaurant/mexican:1.5,cafe:1.2,barber:1.2,grocer:1,market:0.6,restaurant:0.6,pub:0.6,pharmacy:0.5'), fills: CHF('commercial/low:2,commercial/medium:3,commercial/high:1'), floors: [2, 3], tallShare: 0.4, floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick', 'greystone'] }),
    T({ id: 'chf-terra-cotta-block', name: 'Terra-cotta commercial block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', unitWidth: 6.5, trades: CHI_SHOPS, fills: CHF('commercial/medium:2'), floors: [2, 2], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1', 'chicago'], wallMaterials: ['terra-cotta'] }),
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
    T({ id: 'chb-prairie-house', alleyGarage: 0.7, name: 'Prairie School house (Chicago)', grand: true, deepEaves: true, foundation: 0.5, fills: CHB('residential/estate:3'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 7, side: 2, rear: 14 }, driveway: 0, minWidth: 14, maxWidth: 19, minDepth: 11, maxDepth: 15, roofTypes: ['hip'], windowStyles: ['casement'], wallMaterials: ['stucco', 'brick'], yardTrees: [1, 3], notch: 0.3, porchKinds: [['deck', 1]], odds: { porch: 1, chimney: 0.9, dormers: 0 } }),
    T({ id: 'chb-tudor-house', alleyGarage: 0.7, name: 'Tudor Revival brick house (Chicago)', grand: true, foundation: 0.6, fills: CHB('residential/estate:2'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 7, side: 2, rear: 14 }, driveway: 0, minWidth: 12, maxWidth: 17, minDepth: 11, maxDepth: 14, roofTypes: ['cross-gable', 'gable'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['brick', 'brick', 'half-timber'], yardTrees: [1, 3], notch: 0.3, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0.9, dormers: 0.3 } }),
    T(Object.assign({ id: 'chb-bungalow', alleyGarage: 0.85, name: 'Chicago bungalow', bow: ['angled', 'angled', 'square'], bowShare: 0.6, foundation: 1.0, fills: CHB('residential/low:6'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 6, side: 0.6, rear: 14 }, minWidth: 7, maxWidth: 8.4, minDepth: 15, maxDepth: 18, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.6, dormers: 0.75 } }, GANG, { porchKinds: [['stoop', 2], ['door', 1]] })),
    T(Object.assign({ id: 'chb-brick-georgian', alleyGarage: 0.85, name: 'Brick Georgian (Chicago)', foundation: 0.8, fills: CHB('residential/low:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 0.6, rear: 14 }, minWidth: 7.5, maxWidth: 8.4, minDepth: 9, maxDepth: 11, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.5, dormers: 0 } }, GANG, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'chb-cape-cod', alleyGarage: 0.8, name: 'Postwar Cape Cod (Chicago)', foundation: 0.6, fills: CHB('residential/low:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 6, side: 0.6, rear: 14 }, minWidth: 7.5, maxWidth: 8.4, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['brick', 'vinyl-siding'], odds: { porch: 1, chimney: 0.5, dormers: 0.9 } }, GANG, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'chb-belt-two-flat', backPorches: 'stacked', alleyGarage: 0.8, name: 'Bungalow-belt two-flat (Chicago)', cornice: true, foundation: 1.0, fills: CHB('residential/medium:4'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 6, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 15, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG, { stackedPorches: true, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'chb-duplex', alleyGarage: 0.8, name: 'Brick duplex (Chicago)', semi: true, foundation: 0.6, fills: CHB('residential/medium:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 0.6, rear: 12 }, minWidth: 6, maxWidth: 6.5, minDepth: 10, maxDepth: 12, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { porch: 1, chimney: 0.2, dormers: 0 } }, GANG, { porchKinds: [['door', 1]] })),
    T({ id: 'chb-courtyard-apartments', name: 'Belt courtyard apartments (Chicago)', court: 0.85, cornice: true, foundation: 0.8, fills: CHB('residential/high:3'), floors: [3, 3], floorHeight: 3.1, setbacks: { front: 4, side: 0.6, rear: 8 }, driveway: 0, minWidth: 24, maxWidth: 30, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['brick'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'chb-postwar-walkup', name: 'Postwar walk-up apartments (Chicago)', fills: CHB('residential/high:2'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 4, side: 1, rear: 8 }, driveway: 0, minWidth: 18, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.7 } }),
    T({ id: 'chb-taxpayer-row', name: 'Arterial taxpayer shops (Chicago)', streetWall: true, flush: true, character: 'shop', trades: CHI_SHOPS, fills: CHB('commercial/low:4'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 9, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick', 'terra-cotta'] }),
    T({ id: 'chb-corner-tavern', name: 'Belt corner tavern (Chicago)', streetWall: true, flush: true, cornice: true, character: 'restaurant', fills: CHB('commercial/low:2'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 9, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'chb-shops-and-offices', name: 'Shops-and-offices block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', unitWidth: 6.5, trades: CHI_SHOPS, fills: CHB('commercial/medium:4'), floors: [2, 2], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['terra-cotta', 'brick'] }),
    // (the audit: the bungalow belt's bakeries, taquerias, family restaurants, coffee and barbers)
    T({ id: 'chb-neighborhood-row', name: 'Arterial shops and eateries (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', unitWidth: 6.5, trades: W('bakery:1.5,restaurant/mexican:1,restaurant/family:1,cafe:1,barber:1.2,grocer:0.8,pharmacy:0.6,salon:0.4'), fills: CHB('commercial/low:2,commercial/medium:2,commercial/high:1'), floors: [1, 2], tallShare: 0.5, floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chb-commercial-block', name: 'Brick commercial block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', unitWidth: 6.5, trades: CHI_SHOPS, fills: CHB('commercial/medium:2'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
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
    // (the audit: the Loop's ground floors: lunch places, coffee, taverns, steakhouses and pharmacies)
    T({ id: 'chl-loop-eateries', name: 'Loop eateries under offices (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', unitWidth: 7, trades: W('restaurant:1.5,restaurant/steakhouse:0.6,cafe:2,bar/tavern:1,pub:0.8,pharmacy:1,bakery:0.5,takeout:1'), fills: CHL('commercial/low:3,commercial/medium:3,commercial/high:1'), floors: [4, 8], floorHeight: 3.9, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 20, minDepth: 24, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['chicago', 'double-hung-1over1'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chl-garage-shops', name: 'Shops under a parking garage (Chicago)', streetWall: true, flush: true, character: 'shop', trades: W('general:2,takeout,phones'), fills: CHL('commercial/low:2'), floors: [6, 8], floorHeight: 3.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 26, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete'] }),
    T({ id: 'chl-loft-store', name: 'Loft-store with a cast-iron front (Chicago)', streetWall: true, flush: true, cornice: true, castIron: true, character: 'shop', unitWidth: 7, trades: W('general:2,boutique,gallery'), fills: CHL('commercial/medium:4'), floors: [5, 8], floorHeight: 3.9, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 20, minDepth: 24, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['chicago', 'double-hung-1over1', 'arched'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'chl-state-street-store', name: 'Terra-cotta department store (Chicago)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: CHL('commercial/high:3'), floors: [10, 14], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 58, minDepth: 40, maxDepth: 56, roofTypes: ['flat'], windowStyles: ['chicago', 'double-hung-1over1'], wallMaterials: ['terra-cotta'] }),
    T({ id: 'chl-grand-hotel', name: 'Grand hotel round a light court (Chicago)', streetWall: true, flush: true, cornice: true, stoneBase: 1, court: 0.7, character: 'hotel', fills: CHL('commercial/high:2'), floors: [20, 25], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 40, maxWidth: 58, minDepth: 36, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'stone'], odds: { waterTower: 0.3 } }),
    T({ id: 'chl-stone-office-block', name: 'Brick-and-stone office block (Chicago)', streetWall: true, flush: true, cornice: true, character: 'office', fills: CHL('office/low:4'), floors: [5, 8], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 15, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brick', 'stone', 'brownstone'] }),
    T({ id: 'chl-chicago-school-office', name: 'Chicago School office round a light court (Chicago)', streetWall: true, flush: true, cornice: true, stoneBase: 1, court: 0.6, character: 'office', fills: CHL('office/medium:4'), floors: [12, 18], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 26, maxWidth: 30, minDepth: 30, maxDepth: 42, roofTypes: ['flat'], windowStyles: ['chicago', 'chicago', 'bay'], wallMaterials: ['terra-cotta', 'brick'] }),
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
      transit: { streetcar: 'perley' }, // (its streetcars: olive-green Perley Thomas cars under a trolley wire)
      lots: {
        residential: { estate: [18, 30], low: [9, 24], medium: [8.5, 26], high: [24, 30] },
        commercial: { low: [9, 22], medium: [10, 26], high: [30, 36] },
        office: { low: [9, 26], medium: [16, 30], high: [30, 40] },
        industrial: { low: [10, 26], medium: [20, 36], high: [36, 40] },
      },
      // lime-washed stucco in earth and mineral colours
      wallColors: W('#d9a066:3,#e8d2a8:3,#f0e2c4:2,#e0a088:2,#d8a0a0:2,#c87a5a,#ecd98a:2,#a8b08a,#9aa8b0'),
      wallMaterials: W('stucco:6,scored-stucco:3,brick:3,clapboard:2'),
      [BRICKS]: W('@soft-brick:10'),
      roofTypes: W('gable:4,hip:4,flat:2'), roofColors: W('#4f5a66:4,#5a5f66:2,#a8603f:2,#6a6e72'),
      roofMaterials: W('slate:6,clay-tile:2,standing-seam-metal:2'),
      windowStyles: W('double-hung-6over6:5,french-door:4,arched:2,double-hung-2over2:2'),
      trimColors: W('@white-trim:5,#2f4a3a:3,#1f2226:2'),
      shutterColors: W('@shutter-green:9,#5a2a24,#4a3a2e,#4a5a6a'),
      treeSpecies: W('crape-myrtle:3,banana:3,palm:2,magnolia,live-oak'),
      streetLamps: 'gas',
      sidewalks: 'brick', // (the banquettes)
    },
    {
      id: 'nola-shotgun', name: 'NOLA Shotgun Neighbourhoods', color: '#9a7ab0',
      transit: { streetcar: 'perley' }, // (its streetcars: olive-green Perley Thomas cars under a trolley wire)
      lots: {
        residential: { estate: [18, 37], low: [7.6, 37], medium: [10.5, 37], high: [10.5, 37] },
        commercial: { low: [9, 20], medium: [9, 30], high: [30, 40] },
        office: { low: [9, 30], medium: [15, 30], high: [24, 36] },
        industrial: { low: [12, 30], medium: [24, 40], high: [45, 60] },
      },
      // weatherboard in strong colours: butter yellow, lavender, turquoise, coral, mint, salmon, sky
      wallColors: W('#f0d270:3,#b8a0d0:3,#6ac0c0:2,#f08a70:2,#a8e0b8:2,#f0a888:2,#90c0e8:2,#f4f0e6:2,#e88aa8'),
      wallMaterials: W('clapboard:5,wood-siding:4,stucco,shingle'),
      [BRICKS]: W('@red-brick:2,@soft-brick:4'),
      roofTypes: W('hip:5,gable:4'), roofColors: W('@tin:5,#4f5a66:2,#6a4a3a'),
      roofMaterials: W('asphalt-shingle:4,standing-seam-metal:4,slate'),
      windowStyles: W('double-hung-2over2:6,double-hung-6over6:2,arched,french-door'),
      trimColors: W('@white-trim:7,#2f4a3a,#5a3a6a,#3a5a6a'),
      shutterColors: W('@shutter-green:4,#ffffff:2,#3a5a6a:2,#5a6a4a,#7a3a4a'),
      treeSpecies: W('crape-myrtle:5,live-oak:2,banana:3,bald-cypress,hackberry,palm'),
    },
    {
      id: 'nola-garden', name: 'NOLA Garden District & Uptown', color: '#5a8a5a',
      transit: { streetcar: 'perley' }, // (its streetcars: olive-green Perley Thomas cars under a trolley wire)
      frontFence: { share: 0.9, styles: [['wrought-iron', 1]] },
      lots: {
        residential: { estate: [30, 45], low: [15, 37], medium: [12, 37], high: [18, 37] },
        commercial: { low: [9, 30], medium: [12, 30], high: [40, 50] },
        office: { low: [15, 37], medium: [18, 36], high: [30, 45] },
        industrial: { low: [12, 30], medium: [24, 40], high: [45, 60] },
      },
      wallColors: W('#f4f0e6:5,#e8e4da:3,#d8d8d0:2,#f0d890:2,#b8c8a8:2,#f0d0c8,#d8c8b0'),
      wallMaterials: W('clapboard:6,wood-siding:2,stucco:2,shingle,brick'),
      [BRICKS]: W('@soft-brick:3,@red-brick:2'),
      roofTypes: W('hip:6,gable:3,cross-gable:2'), roofColors: W('#4f5a66:4,#5a5d62:2,#6a4a3a,#a8603f'),
      roofMaterials: W('slate:5,standing-seam-metal:3,asphalt-shingle:2,clay-tile'),
      windowStyles: W('double-hung-6over6:4,double-hung-2over2:4,bay'),
      trimColors: W('@white-trim:8,#2f4a3a:2'),
      shutterColors: W('#2f4a3a:6,#1f2226:2,#ffffff,#4a5a4a'),
      treeSpecies: W('live-oak:6,magnolia:3,crape-myrtle:3,palm,banana'),
      sidewalks: 'brick',
    },
  );
  const NFQ = PF('nola-quarter');
  const NSG = PF('nola-shotgun');
  const NGD = PF('nola-garden');
  const NOLA_SHOPS = W('gifts:3,antique:3,gallery:2,books,icecream,boutique,jazz');
  const NOLA_CORNER = W('general:4,takeout:2,cleaners,liquor');
  // the Quarter: wall to wall at the sidewalk, no yards, shutters on everything
  const QWALL = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, yardTrees: [0, 0], notch: 0, shutters: 'mixed', porchKinds: [['door', 1]] };
  // a shotgun street: up on piers on a narrow lot, close to the sidewalk, a narrow alley down one side
  const SHOT = { setbacks: { front: 2, side: 0.9, rear: 10 }, driveway: 0, yardTrees: [0, 1], notch: 0, shutters: 'louvered', shutterShare: 0.85, porchKinds: [['stoop', 3], ['door', 1]] };
  buildingTypes.push(
    // NOLA French Quarter
    T(Object.assign({ id: 'nfq-courtyard-mansion', rearCourt: 0.9, name: 'Creole courtyard townhouse (New Orleans)', grand: true, cornice: true, fills: NFQ('residential/estate:3'), floors: [3, 3], floorHeight: 4.0, minWidth: 16, maxWidth: 18, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'flat'], windowStyles: ['french-door', 'double-hung-6over6', 'arched'], wallMaterials: ['scored-stucco', 'stucco', 'brick'], odds: { ironGallery: 0.4, ironBalcony: 0.9, chimney: 0.6 } }, QWALL, { ironGallery: 'double' })),
    T(Object.assign({ id: 'nfq-american-townhouse', name: 'American townhouse (New Orleans)', cornice: true, fills: NFQ('residential/estate:2'), floors: [3, 3], floorHeight: 3.9, minWidth: 9, maxWidth: 10, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], odds: { parapetGables: 0.7, ironBalcony: 0.85, chimney: 0.8 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-creole-cottage', name: 'Creole cottage (New Orleans)', fills: NFQ('residential/low:5'), floors: [1, 1], floorHeight: 3.7, foundation: 0.3, minWidth: 8.4, maxWidth: 9, minDepth: 7, maxDepth: 8, roofTypes: ['gable'], windowStyles: ['french-door', 'french-door', 'double-hung-6over6'], wallMaterials: ['stucco', 'stucco', 'clapboard'], odds: { parapetGables: 0.5, porch: 1, dormers: 0.9, chimney: 0.8, abatVent: 0.8 } }, QWALL, { shutters: 'batten', porchKinds: [['stoop', 1]] })),
    T(Object.assign({ id: 'nfq-two-bay-cottage', name: 'Two-bay Creole cottage (New Orleans)', fills: NFQ('residential/low:2'), floors: [1, 1], floorHeight: 3.6, foundation: 0.3, minWidth: 6, maxWidth: 6.5, minDepth: 7, maxDepth: 8, roofTypes: ['gable'], windowStyles: ['french-door', 'double-hung-6over6'], wallMaterials: ['stucco', 'clapboard'], odds: { parapetGables: 0.4, porch: 1, dormers: 0.7, chimney: 0.6, abatVent: 0.7 } }, QWALL, { shutters: 'batten', porchKinds: [['stoop', 1]] })),
    T(Object.assign({ id: 'nfq-creole-townhouse', rearCourt: 0.35, name: 'Creole townhouse (New Orleans)', cornice: true, fills: NFQ('residential/medium:4'), floors: [2, 3], tallShare: 0.6, floorHeight: 3.9, minWidth: 8, maxWidth: 8.5, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'gable'], windowStyles: ['french-door', 'double-hung-6over6', 'arched'], wallMaterials: ['stucco', 'scored-stucco'], odds: { parapetGables: 0.5, ironBalcony: 0.85, abatVent: 0.6, chimney: 0.7 } }, QWALL)),
    T(Object.assign({ id: 'nfq-greek-townhouse', name: 'Greek Revival townhouse (New Orleans)', cornice: true, fills: NFQ('residential/medium:3'), floors: [3, 3], floorHeight: 3.8, minWidth: 8, maxWidth: 8.5, minDepth: 13, maxDepth: 16, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], odds: { parapetGables: 0.6, ironBalcony: 0.75, chimney: 0.8 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-double-gallery-townhouse', name: 'Townhouse under a double iron gallery (New Orleans)', cornice: true, fills: NFQ('residential/medium:2'), floors: [3, 3], floorHeight: 3.8, minWidth: 8, maxWidth: 8.5, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'brick'], odds: { chimney: 0.6 } }, QWALL, { ironGallery: 'double' })),
    T(Object.assign({ id: 'nfq-townhouse-row', name: 'Row of brick townhouses under one roof (New Orleans)', rowHouse: true, cornice: true, fills: NFQ('residential/high:3'), floors: [4, 4], floorHeight: 3.6, minWidth: 22, maxWidth: 30, minDepth: 13, maxDepth: 17, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick'], odds: { ironGallery: 0.5, ironBalcony: 0.9, chimney: 0.8 } }, QWALL, { ironGallery: 'double', shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-courtyard-apartments', name: 'Stucco apartments round a courtyard (New Orleans)', fills: NFQ('residential/high:1'), floors: [4, 5], floorHeight: 3.1, minWidth: 22, maxWidth: 28, minDepth: 18, maxDepth: 24, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['stucco'], odds: { ironBalcony: 1 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-store-house', name: 'Creole store-house (New Orleans)', cornice: true, character: 'shop', trades: NOLA_SHOPS, fills: NFQ('commercial/low:4'), floors: [2, 2], floorHeight: 4.0, minWidth: 8, maxWidth: 9, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'hip', 'flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['stucco', 'scored-stucco', 'brick'], odds: { parapetGables: 0.4, ironBalcony: 0.85, abatVent: 0.6 } }, QWALL)),
    T(Object.assign({ id: 'nfq-corner-store-house', cornerGallery: true, name: 'Store-house under an iron gallery (New Orleans)', cornice: true, character: 'shop', trades: NOLA_SHOPS, fills: NFQ('commercial/low:2'), floors: [2, 2], floorHeight: 4.0, minWidth: 8, maxWidth: 9, minDepth: 14, maxDepth: 18, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'brick'] }, QWALL, { ironGallery: 'single' })),
    T(Object.assign({ id: 'nfq-gallery-shop-townhouse', cornerGallery: true, name: 'Shop townhouse under a double gallery (New Orleans)', cornice: true, character: 'shop', trades: NOLA_SHOPS, fills: NFQ('commercial/medium:4'), floors: [3, 3], floorHeight: 3.9, minWidth: 9, maxWidth: 12, minDepth: 15, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'storefront'], wallMaterials: ['brick', 'stucco'] }, QWALL, { ironGallery: 'double', shutters: 'louvered' })),
    // (the business mix audit, batch 3: the Quarter eats: Creole dining rooms, oyster bars, coffee and beignets, bars with music)
    T(Object.assign({ id: 'nfq-eatery-townhouse', cornerGallery: true, name: 'Restaurant and cafe under a gallery (New Orleans)', cornice: true, character: 'shop', trades: W('restaurant:2,restaurant/seafood:1.5,cafe:1.5,bakery:0.8,bar/tavern:1,jazz:0.8,pub:0.5'), fills: NFQ('commercial/low:2,commercial/medium:3,commercial/high:0.4'), floors: [2, 3], tallShare: 0.5, floorHeight: 3.9, minWidth: 9, maxWidth: 12, minDepth: 15, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'storefront'], wallMaterials: ['brick', 'stucco'] }, QWALL, { ironGallery: 'double', shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-creole-bar', name: 'Bar in a Creole building (New Orleans)', cornice: true, character: 'restaurant', fills: NFQ('commercial/medium:2'), floors: [2, 2], floorHeight: 4.0, minWidth: 9, maxWidth: 12, minDepth: 14, maxDepth: 20, roofTypes: ['hip', 'gable', 'flat'], windowStyles: ['french-door', 'double-hung-6over6'], wallMaterials: ['stucco', 'brick'], odds: { ironBalcony: 0.8, abatVent: 0.6 } }, QWALL)),
    T(Object.assign({ id: 'nfq-grand-hotel', cornerGallery: true, name: 'Grand hotel under two iron galleries (New Orleans)', cornice: true, stoneBase: 1, character: 'hotel', fills: NFQ('commercial/high:3'), floors: [6, 8], floorHeight: 3.6, minWidth: 28, maxWidth: 34, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'stucco'] }, QWALL, { ironGallery: 'double', shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-motor-hotel', name: 'Motor hotel in the Creole manner (New Orleans)', character: 'hotel', fills: NFQ('commercial/high:1'), floors: [4, 5], floorHeight: 3.2, minWidth: 28, maxWidth: 34, minDepth: 24, maxDepth: 30, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco'], odds: { ironBalcony: 1 } }, QWALL, { shutters: 'louvered' })),
    T(Object.assign({ id: 'nfq-townhouse-offices', name: 'Creole townhouse turned offices (New Orleans)', cornice: true, character: 'office', fills: NFQ('office/low:3'), floors: [3, 3], floorHeight: 3.8, minWidth: 8, maxWidth: 9, minDepth: 13, maxDepth: 17, roofTypes: ['hip', 'gable'], windowStyles: ['french-door', 'double-hung-6over6'], wallMaterials: ['stucco', 'brick'], odds: { parapetGables: 0.4, ironBalcony: 0.7, abatVent: 0.5 } }, QWALL)),
    T(Object.assign({ id: 'nfq-greek-bank', name: 'Greek Revival bank (New Orleans)', cornice: true, grand: true, character: 'office', fills: NFQ('office/medium:3'), floors: [2, 3], floorHeight: 4.6, minWidth: 14, maxWidth: 18, minDepth: 18, maxDepth: 24, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['granite', 'scored-stucco', 'stucco'] }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-beaux-arts-office', name: 'Beaux-Arts office block (New Orleans)', cornice: true, stoneBase: 1, character: 'office', fills: NFQ('office/medium:2'), floors: [5, 6], floorHeight: 3.7, minWidth: 14, maxWidth: 18, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['limestone', 'terra-cotta'], odds: { ironBalcony: 0.4 } }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-avenue-office', name: 'Avenue office building (New Orleans)', cornice: true, stoneBase: 1, character: 'office', fills: NFQ('office/high:3'), floors: [10, 14], floorHeight: 3.6, minWidth: 26, maxWidth: 34, minDepth: 24, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'terra-cotta'] }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-office-slab', name: 'Postwar office slab (New Orleans)', character: 'office', fills: NFQ('office/high:1'), floors: [12, 15], floorHeight: 3.6, minWidth: 26, maxWidth: 34, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['concrete', 'glass'] }, QWALL, { shutters: null })),
    T(Object.assign({ id: 'nfq-carriage-house', name: 'Brick carriage house (New Orleans)', character: 'workshop', fills: NFQ('industrial/low:3'), floors: [2, 2], floorHeight: 3.6, minWidth: 8, maxWidth: 10, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-cooperage', name: 'Brick cooperage (New Orleans)', character: 'workshop', fills: NFQ('industrial/low:2'), floors: [1, 1], floorHeight: 4.6, minWidth: 8, maxWidth: 10, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['arched'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-coffee-warehouse', name: 'Coffee and cotton warehouse (New Orleans)', cornice: true, character: 'warehouse', fills: NFQ('industrial/medium:4'), floors: [3, 4], floorHeight: 4.0, minWidth: 18, maxWidth: 20, minDepth: 24, maxDepth: 32, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),
    T(Object.assign({ id: 'nfq-riverfront-warehouse', name: 'Riverfront warehouse (New Orleans)', cornice: true, character: 'warehouse', fills: NFQ('industrial/high:3'), floors: [4, 6], floorHeight: 4.0, minWidth: 30, maxWidth: 38, minDepth: 30, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }, QWALL, { shutters: 'batten' })),

    // NOLA Shotgun Neighbourhoods
    T(Object.assign({ id: 'nsg-raised-center-hall', name: 'Raised center-hall house (New Orleans)', grand: true, piers: [1.5, 2.4], fills: NSG('residential/estate:3'), floors: [1, 1], floorHeight: 4.0, minWidth: 13, maxWidth: 15, minDepth: 13, maxDepth: 15, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'wood-siding'], odds: { porch: 1, chimney: 0.8, dormers: 0.6 } }, SHOT, { setbacks: { front: 4, side: 1.5, rear: 10 }, porchKinds: [['full', 1]], yardTrees: [1, 2] })),
    T(Object.assign({ id: 'nsg-eastlake-double', name: 'Eastlake double-wide shotgun (New Orleans)', porchFrieze: true, piers: [0.8, 1.1], fills: NSG('residential/estate:2'), floors: [1, 1], floorHeight: 3.9, minWidth: 11, maxWidth: 13, minDepth: 16, maxDepth: 20, roofTypes: ['hip', 'cross-gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { quoins: 0.45, porch: 1, chimney: 0.5 } }, SHOT, { setbacks: { front: 4, side: 1.5, rear: 10 }, porchKinds: [['full', 1]], yardTrees: [1, 2] })),
    T(Object.assign({ id: 'nsg-single-shotgun', name: 'Single shotgun (New Orleans)', piers: [0.6, 1.0], fills: NSG('residential/low:5'), floors: [1, 1], floorHeight: 3.7, minWidth: 4.6, maxWidth: 5.6, minDepth: 15, maxDepth: 20, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { frontOverhang: 0.6, quoins: 0.35, porch: 1, chimney: 0.3, dormers: 0 } }, SHOT)),
    T(Object.assign({ id: 'nsg-side-gallery-shotgun', name: 'Side-hall shotgun (New Orleans)', sideGallery: true, porchFrieze: true, piers: [0.6, 1.0], fills: NSG('residential/low:2'), floors: [1, 1], floorHeight: 3.7, minWidth: 5.6, maxWidth: 5.8, minDepth: 15, maxDepth: 20, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { quoins: 0.3, porch: 1, chimney: 0.3, dormers: 0 } }, SHOT, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'nsg-creole-cottage', name: 'Weatherboard Creole cottage (New Orleans)', piers: [0.4, 0.8], fills: NSG('residential/low:2'), floors: [1, 1], floorHeight: 3.6, minWidth: 5.6, maxWidth: 5.8, minDepth: 8, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['french-door', 'double-hung-6over6'], wallMaterials: ['clapboard'], odds: { porch: 1, chimney: 0.7, dormers: 0.8 } }, SHOT, { shutters: 'batten', setbacks: { front: 2, side: 0.9, rear: 10 } })),
    T(Object.assign({ id: 'nsg-double-shotgun', name: 'Double shotgun (New Orleans)', piers: [0.6, 1.0], fills: NSG('residential/medium:5'), floors: [1, 1], floorHeight: 3.7, minWidth: 8.4, maxWidth: 8.8, minDepth: 15, maxDepth: 20, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { frontOverhang: 0.6, quoins: 0.35, porch: 1, chimney: 0.4 } }, SHOT, { porchKinds: [['full', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'nsg-camelback', name: 'Camelback shotgun (New Orleans)', piers: [0.6, 1.0], camelback: [0.38, 0.5], fills: NSG('residential/medium:3'), floors: [1, 1], floorHeight: 3.6, minWidth: 7, maxWidth: 8.8, minDepth: 16, maxDepth: 20, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { frontOverhang: 0.5, quoins: 0.3, porch: 1, chimney: 0.3 } }, SHOT, { porchKinds: [['full', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'nsg-craftsman-shotgun', name: 'Craftsman shotgun (New Orleans)', deepEaves: true, piers: [0.6, 0.9], fills: NSG('residential/medium:2'), floors: [1, 1], floorHeight: 3.3, minWidth: 8, maxWidth: 8.8, minDepth: 15, maxDepth: 19, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['wood-siding', 'shingle'], odds: { porch: 1, chimney: 0.4 } }, SHOT, { porchKinds: [['full', 1]], shutterShare: 0.4 })),
    T(Object.assign({ id: 'nsg-double-gallery-double', name: 'Two-storey double behind stacked galleries (New Orleans)', stackedPorches: true, piers: [0.6, 0.9], fills: NSG('residential/high:3'), floors: [2, 2], floorHeight: 3.6, minWidth: 8.4, maxWidth: 8.8, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'], odds: { porch: 1, chimney: 0.4 } }, SHOT, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'nsg-brick-lowrise', name: 'Brick low-rise round a green court (New Orleans)', foundation: 0.5, fills: NSG('residential/high:2'), floors: [2, 3], floorHeight: 3.0, minWidth: 8.4, maxWidth: 8.8, minDepth: 18, maxDepth: 24, roofTypes: ['hip'], roofMaterials: ['clay-tile'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['brick'], odds: { ironBalcony: 0.7, chimney: 0 } }, SHOT, { shutters: null, porchKinds: [['door', 1]] })),
    T({ id: 'nsg-corner-store', cornerGallery: true, name: 'Corner store under a gallery (New Orleans)', streetWall: true, flush: true, ironGallery: 'single', character: 'shop', trades: NOLA_CORNER, fills: NSG('commercial/low:4'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0.6, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 7.8, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'gable', 'flat'], windowStyles: ['double-hung-2over2', 'storefront'], wallMaterials: ['wood-siding', 'clapboard', 'brick'], shutters: 'louvered', shutterShare: 0.6, odds: { ironGallery: 0.8 } }),
    T({ id: 'nsg-corner-bar', name: 'Neighbourhood corner bar (New Orleans)', streetWall: true, flush: true, character: 'restaurant', fills: NSG('commercial/low:2'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0.6, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 7.8, minDepth: 12, maxDepth: 16, roofTypes: ['hip', 'flat'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'brick', 'stucco'], shutters: 'louvered', odds: { ironBalcony: 0.3 } }),
    T({ id: 'nsg-main-street-shop', name: 'Main-street shop with a balcony (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general:2,books,antique,boutique,takeout,cleaners'), fills: NSG('commercial/medium:4'), floors: [2, 2], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 8.4, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-2over2'], wallMaterials: ['brick', 'wood-siding', 'stucco'], shutters: 'louvered', shutterShare: 0.5, odds: { ironBalcony: 0.75 } }),
    T({ id: 'nsg-storefront-row', name: 'Brick storefront row (New Orleans)', streetWall: true, flush: true, character: 'shop', trades: W('general:2,takeout,phones,salon,cleaners'), fills: NSG('commercial/medium:2'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 7, maxWidth: 8.4, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick'] }),
    T({ id: 'nsg-department-store', name: 'Avenue department store (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: NSG('commercial/high:3'), floors: [3, 5], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['terra-cotta', 'brick'] }),
    T({ id: 'nsg-market-hall', name: 'Warehouse turned market hall (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general:2,seafood,gifts'), fills: NSG('commercial/high:2'), floors: [2, 3], floorHeight: 5.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 26, maxDepth: 36, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'], shutters: 'batten' }),
    T(Object.assign({ id: 'nsg-shotgun-office', name: 'Shotgun turned office (New Orleans)', character: 'office', piers: [0.6, 0.9], odds: { frontOverhang: 0.5, quoins: 0.3 }, fills: NSG('office/low:3'), floors: [1, 1], floorHeight: 3.7, minWidth: 6.5, maxWidth: 8.4, minDepth: 15, maxDepth: 19, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'clapboard'] }, SHOT)),
    T({ id: 'nsg-society-hall', name: 'Benevolent society hall (New Orleans)', character: 'office', cornice: true, foundation: 0.6, fills: NSG('office/medium:3'), floors: [2, 2], floorHeight: 4.4, setbacks: { front: 2, side: 1, rear: 6 }, driveway: 0, minWidth: 11, maxWidth: 13, minDepth: 18, maxDepth: 24, roofTypes: ['gable', 'flat'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'clapboard'], porchKinds: [['door', 1]], shutters: 'louvered' }),
    T({ id: 'nsg-utility-office', name: 'Brick utility office (New Orleans)', character: 'office', cornice: true, fills: NSG('office/medium:1'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 2, side: 1, rear: 6 }, driveway: 0, minWidth: 11, maxWidth: 13, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], porchKinds: [['door', 1]] }),
    T({ id: 'nsg-loft-offices', name: 'Warehouse lofts turned offices (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'office', fills: NSG('office/high:3'), floors: [4, 5], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 22, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { ironBalcony: 0.4 } }),
    T({ id: 'nsg-medical-office', name: 'Mid-century medical office (New Orleans)', character: 'office', fills: NSG('office/high:1'), floors: [4, 6], floorHeight: 3.6, setbacks: { front: 6, side: 2, rear: 6 }, driveway: 0, minWidth: 18, maxWidth: 20, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'brick'] }),
    T({ id: 'nsg-auto-garage', name: 'Brick auto garage (New Orleans)', character: 'workshop', fills: NSG('industrial/low:3'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 1, side: 0.6, rear: 4 }, driveway: 4, minWidth: 10, maxWidth: 14, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'concrete'] }),
    T({ id: 'nsg-canal-workshop', name: 'Workshop shed on the canal (New Orleans)', character: 'workshop', fills: NSG('industrial/low:2'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 4, minWidth: 10, maxWidth: 14, minDepth: 14, maxDepth: 22, roofTypes: ['gable', 'shed'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal'] }),
    T({ id: 'nsg-brick-warehouse', name: 'Brick warehouse (New Orleans)', streetWall: true, flush: true, cornice: true, character: 'warehouse', fills: NSG('industrial/medium:3'), floors: [2, 3], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, minWidth: 20, maxWidth: 24, minDepth: 26, maxDepth: 36, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'], shutters: 'batten' }),
    // a streetcar barn (1890-1930): a long one-storey brick shed, its narrow end to the street, a
    // row of tall arched car doors across it, a door to each track (view3d 'car-bays')
    T({ id: 'nsg-streetcar-barn', name: 'Streetcar barn (New Orleans)', cornice: true, character: 'warehouse', carBarn: true, fills: NSG('industrial/medium:2'), floors: [1, 1], floorHeight: 7.2, setbacks: { front: 3, side: 2, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 34, minDepth: 48, maxDepth: 70, roofTypes: ['flat', 'gable'], windowStyles: ['arched'], wallMaterials: ['brick'] }),
    T({ id: 'nsg-rice-mill', name: 'Rice mill with a tank on the roof (New Orleans)', cornice: true, character: 'factory', fills: NSG('industrial/medium:2'), floors: [3, 4], floorHeight: 4.2, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 0, minWidth: 20, maxWidth: 24, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { waterTower: 0.8 } }),
    T({ id: 'nsg-wharf-shed', name: 'Riverfront wharf shed (New Orleans)', character: 'warehouse', fills: NSG('industrial/high:3'), floors: [1, 1], floorHeight: 8.0, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 6, minWidth: 36, maxWidth: 54, minDepth: 18, maxDepth: 26, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'nsg-sugar-refinery', name: 'Brick sugar refinery (New Orleans)', cornice: true, character: 'factory', fills: NSG('industrial/high:2'), floors: [5, 8], floorHeight: 4.2, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 4, minWidth: 36, maxWidth: 54, minDepth: 30, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], odds: { waterTower: 0.4 } }),

    // NOLA Garden District & Uptown
    T({ id: 'ngd-greek-mansion', name: 'Greek Revival mansion under a double gallery (New Orleans)', grand: true, stackedPorches: true, foundation: 0.9, fills: NGD('residential/estate:3'), floors: [2, 2], floorHeight: 4.3, setbacks: { front: 9, side: 5, rear: 12 }, driveway: 0, minWidth: 15, maxWidth: 20, minDepth: 18, maxDepth: 22, roofTypes: ['hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['stucco', 'clapboard'], yardTrees: [2, 4], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.9, dormers: 0.5 } }),
    T({ id: 'ngd-italianate-villa', name: 'Italianate villa (New Orleans)', grand: true, bow: 'angled', bowShare: 0.6, foundation: 0.9, fills: NGD('residential/estate:2'), floors: [2, 2], floorHeight: 4.1, setbacks: { front: 9, side: 5, rear: 12 }, driveway: 0, minWidth: 14, maxWidth: 18, minDepth: 16, maxDepth: 20, roofTypes: ['hip'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['clapboard', 'stucco'], yardTrees: [2, 4], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.8, ironBalcony: 0.5 } }),
    T({ id: 'ngd-queen-anne-villa', name: 'Queen Anne villa with a turret (New Orleans)', grand: true, bow: 'round', bowShare: 0.8, turret: 0.8, foundation: 0.9, fills: NGD('residential/estate:2'), floors: [2, 2], floorHeight: 3.7, setbacks: { front: 9, side: 5, rear: 12 }, driveway: 0, minWidth: 14, maxWidth: 18, minDepth: 15, maxDepth: 19, roofTypes: ['cross-gable', 'hip'], windowStyles: ['double-hung-2over2', 'bay'], wallMaterials: ['clapboard', 'shingle'], yardTrees: [2, 4], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', shutterShare: 0.6, odds: { porch: 1, chimney: 0.8, dormers: 0.5 } }),
    T({ id: 'ngd-raised-center-hall', name: 'Raised center-hall cottage (New Orleans)', piers: [1.5, 2.4], fills: NGD('residential/low:4'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 6, side: 1.5, rear: 10 }, driveway: 0, minWidth: 12, maxWidth: 13.5, minDepth: 11, maxDepth: 13, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard'], yardTrees: [1, 3], notch: 0, porchKinds: [['full', 1]], shutters: 'louvered', odds: { porch: 1, chimney: 0.8, dormers: 0.8 } }),
    T({ id: 'ngd-craftsman-bungalow', craftsmanPorch: true, name: 'Craftsman bungalow (New Orleans)', deepEaves: true, piers: [0.6, 0.9], fills: NGD('residential/low:2'), floors: [1, 1], floorHeight: 3.3, setbacks: { front: 6, side: 1.5, rear: 10 }, driveway: 0, minWidth: 10, maxWidth: 12, minDepth: 14, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'casement'], wallMaterials: ['wood-siding', 'shingle', 'clapboard'], yardTrees: [1, 3], notch: 0, porchKinds: [['full', 1]], odds: { porch: 1, chimney: 0.6, dormers: 0.5 } }),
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
    // (the audit: Magazine Street's cafes, restaurants, oyster bars and neighborhood bars beside its boutiques)
    T({ id: 'ngd-magazine-street-row', name: 'Magazine Street eateries under a gallery (New Orleans Uptown)', streetWall: true, flush: true, cornice: true, ironGallery: 'single', character: 'shop', trades: W('cafe:2,restaurant:1.5,restaurant/seafood:0.8,bar/tavern:1,bakery:0.8,grocer:0.6,barber:0.5,boutique:0.6'), fills: NGD('commercial/low:2,commercial/medium:3,commercial/high:0.4'), floors: [2, 2], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 12, minDepth: 16, maxDepth: 22, roofTypes: ['flat', 'hip'], windowStyles: ['storefront', 'double-hung-2over2'], wallMaterials: ['brick', 'wood-siding', 'stucco'], shutters: 'louvered', shutterShare: 0.6, odds: { ironGallery: 0.5, ironBalcony: 0.8 } }),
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
  // Suburban Midwest (SUBURBAN_MIDWEST_PLAN.md): its own types for every zone. The suburban
  // strip it shares with the other American packs (gas stations, fast food, drug stores) is
  // recycled, not copied: those generic types take a fill in this pack too (also()).
  const SMW = PF('suburban-midwest');
  // most Midwest houses since the 1950s have an attached garage, two cars wide from the 1970s on
  const SMW_HOUSE = { driveway: 3.5, yardTrees: [1, 3], notch: 0.25 };
  buildingTypes.push(
    // residential estate: executive houses on half-acre to acre lots (1990s-now)
    T(Object.assign({ id: 'smw-executive-colonial', name: 'Executive two-storey house (Midwest)', grand: true, fills: SMW('residential/estate:4'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 15, side: 5, rear: 15 }, minWidth: 15, maxWidth: 21, minDepth: 10, maxDepth: 13, wings: 0.5, roofTypes: ['hip', 'cross-gable'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['brick-veneer', 'vinyl-siding', 'fiber-cement'], garages: { attached: 0.95, detached: 0 }, garageBays: [0, 1, 2], shutters: 'louvered', shutterShare: 0.5, odds: { porch: 1, chimney: 0.6, dormers: 0.2 } }, SMW_HOUSE, { porchKinds: [['door', 2], ['full', 1]] })),
    T(Object.assign({ id: 'smw-modern-farmhouse', name: 'Modern farmhouse (Midwest)', grand: true, fills: SMW('residential/estate:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 15, side: 5, rear: 15 }, minWidth: 14, maxWidth: 19, minDepth: 10, maxDepth: 12, wings: 0.4, roofTypes: ['gable', 'cross-gable'], roofMaterials: ['standing-seam-metal', 'asphalt-shingle'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['board-and-batten', 'fiber-cement'], wallColors: W('#f2efe6:4,#ffffff:2,#2f3134'), trimColors: W('@dark-trim'), garages: { attached: 0.9, detached: 0.05 }, garageBays: [0, 2, 1], odds: { porch: 1, chimney: 0.4, dormers: 0.2 } }, SMW_HOUSE, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'smw-estate-ranch', name: 'Sprawling brick ranch (Midwest)', grand: true, fills: SMW('residential/estate:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 15, side: 5, rear: 15 }, minWidth: 18, maxWidth: 26, minDepth: 11, maxDepth: 14, wings: 0.6, roofTypes: ['hip'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick', 'stone'], garages: { attached: 1, detached: 0 }, garageBays: [0, 1, 1], odds: { porch: 1, chimney: 0.8 } }, SMW_HOUSE, { porchKinds: [['door', 1]] })),
    // residential low: the subdivision houses (1950s ranches to 2000s two-storeys)
    T(Object.assign({ id: 'smw-ranch', name: 'Ranch house (Midwest)', fills: SMW('residential/low:5'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 9, side: 2.5, rear: 12 }, minWidth: 12, maxWidth: 17, minDepth: 8, maxDepth: 10.5, roofTypes: ['hip', 'gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick', 'vinyl-siding', 'brick-veneer'], garages: { attached: 0.65, detached: 0.15 }, garageBays: [3, 3, 0], shutters: 'louvered', shutterShare: 0.4, odds: { porch: 1, chimney: 0.5 } }, SMW_HOUSE, { porchKinds: [['stoop', 2], ['door', 1]] })),
    T(Object.assign({ id: 'smw-split-level', name: 'Split-level house (Midwest)', splitLevel: 1, fills: SMW('residential/low:3'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 9, side: 2.5, rear: 12 }, minWidth: 12, maxWidth: 16, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['vinyl-siding', 'brick-veneer', 'wood-siding'], garages: { attached: 0.7, detached: 0.05 }, garageBays: [1, 2, 0], shutters: 'louvered', shutterShare: 0.4, odds: { porch: 1, chimney: 0.3 } }, SMW_HOUSE, { notch: 0, porchKinds: [['stoop', 1]] })),
    T(Object.assign({ id: 'smw-two-storey', name: 'Two-storey subdivision house (Midwest)', fills: SMW('residential/low:4'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 9, side: 2.5, rear: 12 }, minWidth: 10.5, maxWidth: 13.5, minDepth: 9, maxDepth: 11, roofTypes: ['gable', 'cross-gable', 'hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['vinyl-siding', 'brick-veneer', 'fiber-cement'], garages: { attached: 0.95, detached: 0 }, garageBays: [0, 3, 1], shutters: 'louvered', shutterShare: 0.5, odds: { porch: 1, chimney: 0.3, dormers: 0.1 } }, SMW_HOUSE, { porchKinds: [['door', 2], ['full', 1]] })),
    T(Object.assign({ id: 'smw-cape-cod', name: 'Postwar Cape Cod (Midwest)', fills: SMW('residential/low:2,residential/medium:1'), floors: [1, 1], floorHeight: 2.9, setbacks: { front: 8, side: 2.5, rear: 12 }, minWidth: 8.5, maxWidth: 10.5, minDepth: 7.5, maxDepth: 9, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'double-hung-6over6'], wallMaterials: ['vinyl-siding', 'clapboard', 'brick'], garages: { attached: 0.15, detached: 0.45 }, garageBays: [3, 1, 0], shutters: 'louvered', shutterShare: 0.6, odds: { porch: 1, chimney: 0.6, dormers: 0.9 } }, SMW_HOUSE, { porchKinds: [['stoop', 2], ['door', 1]] })),
    // residential medium: the inner-ring streets of 50 ft lots (1905-1930) and the duplexes
    T(Object.assign({ id: 'smw-foursquare', name: 'American foursquare (Midwest)', foundation: 0.9, fills: SMW('residential/medium:3'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 7, side: 1.8, rear: 12 }, minWidth: 8.5, maxWidth: 9.5, minDepth: 9, maxDepth: 10.5, roofTypes: ['hip'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding', 'brick', 'stucco'], garages: { attached: 0, detached: 0.6 }, garageBays: [2, 1, 0], odds: { porch: 1, chimney: 0.6, dormers: 0.85 } }, SMW_HOUSE, { notch: 0, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'smw-craftsman-bungalow', craftsmanPorch: true, name: 'Craftsman bungalow (Midwest)', deepEaves: true, foundation: 0.8, fills: SMW('residential/medium:3'), floors: [1, 1], floorHeight: 3.1, setbacks: { front: 7, side: 1.8, rear: 12 }, minWidth: 8, maxWidth: 10, minDepth: 11, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['clapboard', 'shingle', 'brick', 'stucco'], garages: { attached: 0, detached: 0.55 }, garageBays: [2, 1, 0], odds: { porch: 1, chimney: 0.7, dormers: 0.6 } }, SMW_HOUSE, { notch: 0, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'smw-ranch-duplex', name: 'Ranch duplex (Midwest)', semi: true, fills: SMW('residential/medium:2'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 8, side: 2.5, rear: 12 }, minWidth: 8, maxWidth: 10, minDepth: 9, maxDepth: 11, roofTypes: ['hip', 'gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick', 'vinyl-siding'], garages: { attached: 0.8, detached: 0 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0.1 } }, SMW_HOUSE, { porchKinds: [['stoop', 1]] })),
    // residential high: (the shared complexes, sub-*) and the newer four-storey apartments
    T({ id: 'smw-four-storey-apartments', name: 'Four-storey apartment building (Midwest)', character: 'walkup', roadside: true, fills: SMW('residential/high:1'), minLot: [40, 44], floors: [4, 4], floorHeight: 3.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 48, minDepth: 18, maxDepth: 21, roofTypes: ['flat', 'parapet'], windowStyles: ['casement', 'picture'], wallMaterials: ['fiber-cement', 'brick-veneer'], yardTrees: [1, 2], odds: { balconies: 0.8 } }),
    // commercial low: the arterial pads
    T({ id: 'smw-custard-stand', name: 'Frozen custard stand (Midwest)', character: 'shack', fills: SMW('commercial/low:2'), minLot: [30, 40], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 16, side: 3, rear: 6 }, driveway: 4.2, minWidth: 9, maxWidth: 13, minDepth: 8, maxDepth: 11, roofTypes: ['flat', 'parapet', 'mansard'], windowStyles: ['storefront'], wallMaterials: ['brick-veneer', 'stone', 'fiber-cement'] }),
    T({ id: 'smw-family-restaurant', name: 'Family restaurant / supper club (Midwest)', character: 'restaurant', fills: SMW('commercial/low:2,commercial/medium:1'), minLot: [40, 50], floors: [1, 1], floorHeight: 4.2, setbacks: { front: 20, side: 3, rear: 5 }, minWidth: 16, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['hip', 'mansard', 'gable'], windowStyles: ['picture', 'bay'], wallMaterials: ['brick', 'stone', 'wood-siding'], yardTrees: [0, 2] }),
    T({ id: 'smw-sports-bar', name: 'Neighbourhood tavern and grill (Midwest)', character: 'restaurant', fills: SMW('commercial/low:2'), minLot: [36, 44], floors: [1, 1], floorHeight: 4.4, setbacks: { front: 16, side: 2, rear: 5 }, minWidth: 12, maxWidth: 18, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'parapet', 'gable'], windowStyles: ['storefront', 'small-punched'], wallMaterials: ['brick', 'brick-veneer', 'wood-siding'] }),
    T({ id: 'smw-tire-and-auto', name: 'Tire and auto service (Midwest)', character: 'workshop', fills: SMW('commercial/low:2,industrial/low:1'), minLot: [36, 44], floors: [1, 1], floorHeight: 5.0, setbacks: { front: 14, side: 3, rear: 5 }, driveway: 0, minWidth: 16, maxWidth: 22, minDepth: 10, maxDepth: 14, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['brick-veneer', 'metal-panel', 'concrete'] }),
    // commercial medium and high: big boxes beside the plazas and malls; the interchange hotels
    T({ id: 'smw-big-box', name: 'Big-box store (Midwest)', character: 'bigbox', fills: SMW('commercial/medium:2,commercial/high:2'), minLot: [56, 76], floors: [1, 1], floorHeight: 7.5, setbacks: { front: 24, side: 5, rear: 8 }, driveway: 0, minWidth: 40, maxWidth: 54, minDepth: 34, maxDepth: 46, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['concrete', 'brick-veneer', 'metal-panel'] }),
    T({ id: 'smw-interstate-hotel', name: 'Interstate hotel (Midwest)', character: 'hotel', fills: SMW('commercial/high:2,commercial/medium:1'), minLot: [40, 50], floors: [4, 5], floorHeight: 3.0, setbacks: { front: 16, side: 4, rear: 6 }, driveway: 4, minWidth: 34, maxWidth: 50, minDepth: 17, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['casement', 'small-punched'], wallMaterials: ['fiber-cement', 'stucco', 'brick-veneer'] }),
    // office low: the single-storey professional buildings on the arterials (1960s-now)
    T({ id: 'smw-dental-office', name: 'Brick medical / dental office (Midwest)', character: 'office', fills: SMW('office/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 10, maxDepth: 14, roofTypes: ['hip', 'gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick', 'brick-veneer', 'stone'], yardTrees: [1, 2] }),
    T({ id: 'smw-office-condos', name: 'Office condominiums (Midwest)', character: 'office', fills: SMW('office/low:2'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 0, minWidth: 22, maxWidth: 34, minDepth: 12, maxDepth: 14, roofTypes: ['hip', 'gable'], windowStyles: ['picture', 'storefront'], wallMaterials: ['brick-veneer', 'fiber-cement'], yardTrees: [1, 2] }),
    // office medium: the office park (1970s-2000s) and the flex buildings
    T({ id: 'smw-office-park', name: 'Office-park building (Midwest)', character: 'office', fills: SMW('office/medium:4,office/high:1'), floors: [2, 3], floorHeight: 3.9, setbacks: { front: 20, side: 8, rear: 10 }, driveway: 0, minWidth: 30, maxWidth: 44, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['brick-veneer', 'glass', 'concrete'], yardTrees: [2, 4] }),
    T({ id: 'smw-medical-office', name: 'Medical office building (Midwest)', character: 'office', fills: SMW('office/medium:2'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 18, side: 6, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 36, minDepth: 20, maxDepth: 26, roofTypes: ['flat', 'parapet'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['brick', 'stone', 'glass'], yardTrees: [1, 3] }),
    T({ id: 'smw-flex-building', name: 'Flex / R&D building (Midwest)', character: 'office', fills: SMW('office/medium:2,industrial/medium:1'), floors: [1, 1], floorHeight: 5.6, setbacks: { front: 16, side: 6, rear: 10 }, driveway: 0, minWidth: 40, maxWidth: 58, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['storefront', 'ribbon'], wallMaterials: ['concrete', 'brick-veneer'] }),
    // office high: the corporate campus and the odd tower at an interchange (1970s-now)
    T({ id: 'smw-corporate-hq', name: 'Corporate headquarters (Midwest)', character: 'office', fills: SMW('office/high:4'), floors: [4, 6], floorHeight: 4.0, setbacks: { front: 30, side: 12, rear: 14 }, driveway: 0, minWidth: 44, maxWidth: 64, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'stone', 'concrete'], yardTrees: [3, 6] }),
    T({ id: 'smw-interchange-tower', name: 'Office tower at an interchange (Midwest)', character: 'office', fills: SMW('office/high:1'), floors: [8, 12], floorHeight: 3.9, setbacks: { front: 24, side: 10, rear: 12 }, driveway: 0, minWidth: 30, maxWidth: 40, minDepth: 24, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], yardTrees: [2, 4] }),
    // industrial low: pole barns, block shops and self-storage
    T({ id: 'smw-pole-building', name: 'Steel pole building (Midwest)', character: 'workshop', fills: SMW('industrial/low:4'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 10, side: 3, rear: 5 }, driveway: 0, minWidth: 15, maxWidth: 24, minDepth: 12, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'corrugated-metal'] }),
    T({ id: 'smw-block-shop', name: 'Concrete-block contractor shop (Midwest)', character: 'workshop', fills: SMW('industrial/low:2'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 10, side: 3, rear: 5 }, driveway: 0, minWidth: 14, maxWidth: 22, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['concrete', 'painted-brick'] }),
    T({ id: 'smw-self-storage', name: 'Self-storage row (Midwest)', character: 'workshop', fills: SMW('industrial/low:2'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 8, side: 2, rear: 4 }, driveway: 6, minWidth: 24, maxWidth: 40, minDepth: 7, maxDepth: 9, roofTypes: ['flat', 'gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel'] }),
    // industrial medium: tilt-up light industrial (1980s-now) and the metal machine shop
    T({ id: 'smw-tilt-up', name: 'Tilt-up light-industrial building (Midwest)', character: 'warehouse', fills: SMW('industrial/medium:4'), floors: [1, 1], floorHeight: 8.5, setbacks: { front: 14, side: 6, rear: 10 }, driveway: 6, minWidth: 40, maxWidth: 60, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['concrete'] }),
    T({ id: 'smw-machine-shop', name: 'Metal-building machine shop (Midwest)', character: 'factory', fills: SMW('industrial/medium:2'), floors: [1, 1], floorHeight: 6.5, setbacks: { front: 12, side: 5, rear: 8 }, driveway: 6, minWidth: 24, maxWidth: 36, minDepth: 20, maxDepth: 30, roofTypes: ['gable'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['metal-panel'] }),
    // industrial high: the food plant (and the shared distribution centre)
    T({ id: 'smw-food-plant', name: 'Food-processing plant (Midwest)', character: 'factory', fills: SMW('industrial/high:3'), floors: [1, 2], floorHeight: 6.5, setbacks: { front: 14, side: 8, rear: 10 }, driveway: 8, minWidth: 50, maxWidth: 80, minDepth: 40, maxDepth: 60, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['concrete', 'metal-panel', 'brick'], odds: { waterTower: 0.25 } }),
  );
  also('suburban-midwest', [['gas-station', 'commercial/low:2'], ['fast-food', 'commercial/low:3,commercial/medium:1'], ['convenience-store', 'commercial/low:2'], ['bank', 'commercial/low:1,commercial/medium:1'], ['pharmacy', 'commercial/low:1,commercial/medium:1'], ['strip-retail', 'commercial/low:2'], ['roadside-hotel', 'commercial/low:1'], ['restaurant', 'commercial/medium:1'], ['distribution-center', 'industrial/high:3'], ['warehouse', 'industrial/medium:1,industrial/high:1']]);
  // Pacific Northwest (PACIFIC_NORTHWEST_PLAN.md): its own types for every zone, the strip pads
  // recycled
  const PNW = PF('pacific-northwest');
  const PNW_HOUSE = { driveway: 3.2, yardTrees: [1, 3], notch: 0.2 };
  buildingTypes.push(
    // residential estate: Northwest contemporary and lodge houses under the firs (1960s-now)
    T(Object.assign({ id: 'pnw-contemporary', name: 'Northwest contemporary house', grand: true, deepEaves: true, fills: PNW('residential/estate:3'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 14, side: 5, rear: 14 }, minWidth: 14, maxWidth: 20, minDepth: 10, maxDepth: 13, wings: 0.6, roofTypes: ['shed', 'gable'], windowStyles: ['picture', 'casement'], wallMaterials: ['wood-siding', 'board-and-batten', 'fiber-cement'], garages: { attached: 0.9, detached: 0 }, garageBays: [0, 2, 1], odds: { porch: 1, chimney: 0.6 } }, PNW_HOUSE, { yardTrees: [3, 6], porchKinds: [['deck', 1], ['door', 1]] })),
    T(Object.assign({ id: 'pnw-lodge-house', name: 'Lodge-style Craftsman estate (Northwest)', grand: true, deepEaves: true, fills: PNW('residential/estate:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 14, side: 5, rear: 14 }, minWidth: 15, maxWidth: 20, minDepth: 11, maxDepth: 13, wings: 0.5, roofTypes: ['gable', 'cross-gable'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['shingle', 'wood-siding', 'stone'], garages: { attached: 0.9, detached: 0.05 }, garageBays: [0, 1, 1], odds: { porch: 1, chimney: 0.9, dormers: 0.3 } }, PNW_HOUSE, { yardTrees: [3, 6], porchKinds: [['full', 1]] })),
    // residential low: the postwar plats (ramblers, split-entries) and the new two-storeys
    T(Object.assign({ id: 'pnw-rambler', name: 'Rambler (Northwest)', fills: PNW('residential/low:4'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 7, side: 2, rear: 10 }, minWidth: 11, maxWidth: 15, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'hip'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'brick-veneer', 'fiber-cement'], garages: { attached: 0.55, detached: 0.1 }, garageBays: [3, 2, 0], odds: { porch: 1, chimney: 0.6 } }, PNW_HOUSE, { porchKinds: [['stoop', 2], ['door', 1]] })),
    T(Object.assign({ id: 'pnw-split-entry', name: 'Split-entry house (Northwest)', splitLevel: 1, fills: PNW('residential/low:3'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 7, side: 2, rear: 10 }, minWidth: 11, maxWidth: 14, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'fiber-cement'], garages: { attached: 0.75, detached: 0 }, garageBays: [1, 2, 0], odds: { porch: 1, chimney: 0.4 } }, PNW_HOUSE, { notch: 0, porchKinds: [['stoop', 1]] })),
    T(Object.assign({ id: 'pnw-craftsman-two-storey', name: 'New Craftsman-style two-storey (Northwest)', deepEaves: true, fills: PNW('residential/low:4'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 1.8, rear: 9 }, minWidth: 9.5, maxWidth: 12, minDepth: 10, maxDepth: 12, roofTypes: ['gable', 'cross-gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['fiber-cement', 'shingle', 'board-and-batten'], garages: { attached: 0.9, detached: 0 }, garageBays: [1, 4, 0], odds: { porch: 1, chimney: 0.2, dormers: 0.2 } }, PNW_HOUSE, { porchKinds: [['full', 2], ['door', 1]] })),
    // residential medium: the streetcar neighbourhoods (1905-1935) and the infill
    T(Object.assign({ id: 'pnw-craftsman-bungalow', craftsmanPorch: true, name: 'Craftsman bungalow (Northwest)', deepEaves: true, foundation: 1.0, fills: PNW('residential/medium:4'), floors: [1, 1], floorHeight: 3.1, setbacks: { front: 5, side: 1.5, rear: 10 }, minWidth: 8, maxWidth: 10, minDepth: 11, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['wood-siding', 'shingle', 'clapboard'], garages: { attached: 0, detached: 0.5 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0.7, dormers: 0.6 } }, PNW_HOUSE, { notch: 0, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'pnw-old-foursquare', name: 'Old Portland / Seattle box (Northwest)', foundation: 1.1, fills: PNW('residential/medium:3'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 5, side: 1.5, rear: 10 }, minWidth: 8.5, maxWidth: 9.5, minDepth: 9, maxDepth: 11, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['wood-siding', 'shingle', 'clapboard'], garages: { attached: 0, detached: 0.45 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0.6, dormers: 0.85 } }, PNW_HOUSE, { notch: 0, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'pnw-skinny-house', name: 'Skinny infill house (Northwest)', fills: PNW('residential/medium:2'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 4, side: 1.5, rear: 8 }, minWidth: 5, maxWidth: 6.5, minDepth: 12, maxDepth: 15, roofTypes: ['shed', 'gable'], windowStyles: ['casement', 'picture'], wallMaterials: ['fiber-cement', 'board-and-batten', 'metal-panel'], garages: { attached: 0, detached: 0 }, odds: { porch: 1, chimney: 0 } }, PNW_HOUSE, { notch: 0, driveway: 0, porchKinds: [['stoop', 1]] })),
    // residential high: (the shared complexes) and the five-over-one apartments
    T({ id: 'pnw-five-over-one', name: 'Five-over-one apartments (Northwest)', character: 'walkup', roadside: true, fills: PNW('residential/high:2'), minLot: [40, 38], floors: [6, 6], floorHeight: 3.0, setbacks: { front: 4, side: 3, rear: 5 }, driveway: 0, minWidth: 32, maxWidth: 50, minDepth: 20, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['casement', 'picture'], wallMaterials: ['fiber-cement', 'metal-panel', 'brick-veneer'], yardTrees: [1, 2], odds: { balconies: 0.9 } }),
    // commercial low: the drive-through espresso stand, the brewpub, the teriyaki strip
    T({ id: 'pnw-espresso-stand', name: 'Drive-through espresso stand (Northwest)', character: 'donut', venue: 'espresso', fills: PNW('commercial/low:3,commercial/medium:1'), minLot: [24, 30], floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 4, minWidth: 4.5, maxWidth: 6, minDepth: 4, maxDepth: 5, roofTypes: ['flat', 'shed', 'gable'], windowStyles: ['storefront'], wallMaterials: ['wood-siding', 'board-and-batten', 'metal-panel'] }),
    T({ id: 'pnw-brewpub', name: 'Brewpub (Northwest)', venue: 'taproom', character: 'restaurant', fills: PNW('commercial/low:2,commercial/medium:1'), minLot: [36, 44], floors: [1, 2], floorHeight: 4.6, setbacks: { front: 12, side: 3, rear: 5 }, minWidth: 14, maxWidth: 22, minDepth: 16, maxDepth: 22, roofTypes: ['gable', 'shed'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['wood-siding', 'corrugated-metal', 'brick'], yardTrees: [0, 2] }),
    // commercial medium and high: mixed-use blocks in the town centres (2005-now)
    T({ id: 'pnw-mixed-use', name: 'Mixed-use apartments over shops (Northwest)', character: 'shop', trades: W('general:2,takeout:2,salon,phones,cleaners'), fills: PNW('commercial/medium:2,commercial/high:2'), minLot: [40, 40], floors: [4, 5], floorHeight: 3.2, setbacks: { front: 2, side: 2, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 48, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['storefront', 'casement'], wallMaterials: ['fiber-cement', 'metal-panel', 'brick-veneer'], odds: { balconies: 0.8 } }),
    T({ id: 'pnw-big-box', name: 'Big-box store (Northwest)', character: 'bigbox', fills: PNW('commercial/medium:1,commercial/high:2'), minLot: [56, 76], floors: [1, 1], floorHeight: 7.5, setbacks: { front: 24, side: 5, rear: 8 }, driveway: 0, minWidth: 40, maxWidth: 54, minDepth: 34, maxDepth: 46, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['concrete', 'metal-panel', 'wood-siding'] }),
    T({ id: 'pnw-hotel', name: 'Suburban hotel (Northwest)', character: 'hotel', fills: PNW('commercial/high:1'), minLot: [40, 50], floors: [4, 6], floorHeight: 3.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 4, minWidth: 34, maxWidth: 48, minDepth: 17, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['casement', 'picture'], wallMaterials: ['fiber-cement', 'metal-panel'] }),
    // office low: the bungalow turned office and the low wood office building
    T({ id: 'pnw-house-office', name: 'Bungalow turned office (Northwest)', character: 'office', deepEaves: true, foundation: 0.9, fills: PNW('office/low:3'), floors: [1, 1], floorHeight: 3.1, setbacks: { front: 5, side: 1.5, rear: 8 }, driveway: 0, minWidth: 8, maxWidth: 10, minDepth: 11, maxDepth: 14, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['wood-siding', 'shingle'], porchKinds: [['full', 1]], yardTrees: [1, 2] }),
    T({ id: 'pnw-wood-office', name: 'Low wood-and-glass office (Northwest)', character: 'office', deepEaves: true, fills: PNW('office/low:2'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 16, maxWidth: 26, minDepth: 12, maxDepth: 16, roofTypes: ['shed', 'gable', 'flat'], windowStyles: ['picture', 'ribbon'], wallMaterials: ['wood-siding', 'board-and-batten', 'glass'], yardTrees: [2, 4] }),
    // office medium and high: the tech office parks and campuses (1980s-now)
    T({ id: 'pnw-tech-park', name: 'Tech office-park building (Northwest)', character: 'office', fills: PNW('office/medium:4,office/high:1'), floors: [2, 4], floorHeight: 4.0, setbacks: { front: 18, side: 8, rear: 10 }, driveway: 0, minWidth: 30, maxWidth: 46, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'metal-panel', 'wood-siding'], yardTrees: [3, 6] }),
    T({ id: 'pnw-medical-office', name: 'Medical office building (Northwest)', character: 'office', fills: PNW('office/medium:2'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 16, side: 6, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 36, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['brick', 'glass', 'fiber-cement'], yardTrees: [2, 4] }),
    T({ id: 'pnw-tech-campus', name: 'Tech campus building (Northwest)', character: 'office', fills: PNW('office/high:4'), floors: [4, 6], floorHeight: 4.0, setbacks: { front: 26, side: 12, rear: 14 }, driveway: 0, minWidth: 40, maxWidth: 60, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'wood-siding', 'concrete'], yardTrees: [4, 8] }),
    T({ id: 'pnw-midrise-office', name: 'Glass mid-rise office (Northwest)', character: 'office', fills: PNW('office/high:1'), floors: [7, 10], floorHeight: 3.9, setbacks: { front: 16, side: 8, rear: 10 }, driveway: 0, minWidth: 30, maxWidth: 40, minDepth: 24, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], yardTrees: [2, 4] }),
    // industrial low: pole buildings, lumber yards and the craft brewery
    T({ id: 'pnw-pole-building', name: 'Steel pole building (Northwest)', character: 'workshop', fills: PNW('industrial/low:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 10, side: 3, rear: 5 }, driveway: 0, minWidth: 15, maxWidth: 24, minDepth: 12, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'corrugated-metal'] }),
    T({ id: 'pnw-lumber-yard', name: 'Lumber yard shed (Northwest)', character: 'warehouse', fills: PNW('industrial/low:2,industrial/medium:1'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 6, minWidth: 20, maxWidth: 34, minDepth: 12, maxDepth: 18, roofTypes: ['shed', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['wood-siding', 'corrugated-metal'] }),
    T({ id: 'pnw-craft-brewery', name: 'Production brewery (Northwest)', character: 'factory', fills: PNW('industrial/low:2,industrial/medium:1'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 4, minWidth: 18, maxWidth: 28, minDepth: 20, maxDepth: 30, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid', 'storefront'], wallMaterials: ['corrugated-metal', 'concrete', 'brick'] }),
    // the ferry terminal (signature transport): only where the lot runs down to the water
    // (type.waterfront), its slip out past the shore with a ferry in it (type.ferry: furniture.js)
    T({ id: 'pnw-ferry-terminal', name: 'Ferry terminal (Northwest)', character: 'warehouse', waterfront: true, ferry: true, fills: PNW('industrial/medium:3,industrial/high:2'), floors: [1, 2], floorHeight: 4.5, setbacks: { front: 10, side: 4, rear: 2 }, driveway: 8, minWidth: 22, maxWidth: 30, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'shed'], windowStyles: ['picture', 'casement'], wallMaterials: ['wood-siding', 'board-and-batten'] }),
    // industrial medium and high: valley tilt-ups, the plywood mill, the aircraft hangar plant
    T({ id: 'pnw-tilt-up', name: 'Valley tilt-up warehouse (Northwest)', character: 'warehouse', fills: PNW('industrial/medium:4,industrial/high:1'), floors: [1, 1], floorHeight: 9.0, setbacks: { front: 14, side: 6, rear: 10 }, driveway: 6, minWidth: 40, maxWidth: 60, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['concrete'] }),
    T({ id: 'pnw-plywood-mill', name: 'Plywood and lumber mill (Northwest)', character: 'factory', fills: PNW('industrial/high:3'), floors: [1, 2], floorHeight: 7.0, setbacks: { front: 14, side: 8, rear: 10 }, driveway: 8, minWidth: 50, maxWidth: 80, minDepth: 30, maxDepth: 50, roofTypes: ['gable', 'shed'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'wood-siding'], odds: { waterTower: 0.2 } }),
    T({ id: 'pnw-assembly-hangar', name: 'Aircraft assembly hangar (Northwest)', character: 'factory', fills: PNW('industrial/high:1'), floors: [1, 1], floorHeight: 18.0, setbacks: { front: 16, side: 10, rear: 12 }, driveway: 8, minWidth: 60, maxWidth: 90, minDepth: 45, maxDepth: 70, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel'] }),
  );
  also('pacific-northwest', [['gas-station', 'commercial/low:2'], ['fast-food', 'commercial/low:2,commercial/medium:1'], ['convenience-store', 'commercial/low:2'], ['bank', 'commercial/low:1,commercial/medium:1'], ['pharmacy', 'commercial/low:1,commercial/medium:1'], ['strip-retail', 'commercial/low:2'], ['restaurant', 'commercial/low:1,commercial/medium:1'], ['distribution-center', 'industrial/high:3'], ['warehouse', 'industrial/medium:1']]);
  // Desert Southwest (DESERT_SOUTHWEST_PLAN.md): its own types for every zone, the strip pads
  // recycled
  const DSW = PF('desert-southwest');
  const DSW_HOUSE = { driveway: 3.6, yardTrees: [0, 2], notch: 0.3 };
  const TILE = ['clay-tile'];
  buildingTypes.push(
    // residential estate: the hacienda round its courtyard, the Pueblo Revival house, the desert
    // contemporary (1980s-now, foothill lots)
    T(Object.assign({ id: 'dsw-hacienda', name: 'Spanish Colonial hacienda (Southwest)', grand: true, court: 0.6, courtMin: 13, fills: DSW('residential/estate:3'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 14, side: 5, rear: 14 }, minWidth: 18, maxWidth: 26, minDepth: 16, maxDepth: 22, roofTypes: ['hip', 'gable'], roofMaterials: TILE, windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], garages: { attached: 0.5, detached: 0.45 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.7 } }, DSW_HOUSE, { notch: 0, porchKinds: [['full', 1], ['door', 1]] })),
    T(Object.assign({ id: 'dsw-pueblo-revival', name: 'Pueblo Revival house (Southwest)', grand: true, fills: DSW('residential/estate:2,residential/low:1'), floors: [1, 2], floorHeight: 3.2, setbacks: { front: 12, side: 4, rear: 12 }, minWidth: 14, maxWidth: 22, minDepth: 11, maxDepth: 16, wings: 0.6, roofTypes: ['parapet'], windowStyles: ['casement', 'small-punched'], wallMaterials: ['adobe', 'stucco'], wallColors: W('#c9a27e:3,#b88a6a:3,#a86f52:2,#d9b99b'), trimColors: W('#2f6f73:2,#6b4a35:2'), garages: { attached: 0.85, detached: 0.05 }, garageBays: [0, 2, 1], odds: { porch: 1, chimney: 0.9 } }, DSW_HOUSE, { porchKinds: [['full', 1], ['door', 1]] })),
    T(Object.assign({ id: 'dsw-desert-contemporary', name: 'Desert contemporary house (Southwest)', grand: true, deepEaves: true, fills: DSW('residential/estate:2'), floors: [1, 2], floorHeight: 3.3, setbacks: { front: 14, side: 5, rear: 14 }, minWidth: 16, maxWidth: 24, minDepth: 11, maxDepth: 15, wings: 0.6, roofTypes: ['flat', 'shed'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco', 'stone', 'metal-panel'], wallColors: W('#e8d9c0:2,#c2b29a:2,#6f6a62,#f0e6d6'), trimColors: W('@dark-trim'), garages: { attached: 0.95, detached: 0 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.4 } }, DSW_HOUSE, { porchKinds: [['deck', 1], ['door', 1]] })),
    // residential low: the tract houses (1955-now)
    T(Object.assign({ id: 'dsw-tile-ranch', name: 'Stucco ranch under tile (Southwest)', fills: DSW('residential/low:5'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 7, side: 1.8, rear: 9 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'gable'], roofMaterials: TILE, windowStyles: ['double-hung-1over1', 'picture', 'arched'], wallMaterials: ['stucco'], garages: { attached: 0.95, detached: 0 }, garageBays: [0, 3, 1], odds: { porch: 1, chimney: 0.3 } }, DSW_HOUSE, { porchKinds: [['door', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'dsw-two-storey-tract', name: 'Two-storey stucco tract house (Southwest)', fills: DSW('residential/low:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 1.6, rear: 8 }, minWidth: 10.5, maxWidth: 13.5, minDepth: 10, maxDepth: 12, roofTypes: ['hip', 'gable'], roofMaterials: TILE, windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['stucco'], garages: { attached: 1, detached: 0 }, garageBays: [0, 3, 1], odds: { porch: 1, chimney: 0.1 } }, DSW_HOUSE, { porchKinds: [['door', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'dsw-block-ranch', name: 'Painted block ranch (Southwest)', fills: DSW('residential/low:2,residential/medium:1'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 8, side: 2, rear: 10 }, minWidth: 11, maxWidth: 15, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'hip', 'flat'], roofMaterials: ['asphalt-shingle', 'membrane'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['painted-brick', 'concrete'], garages: { attached: 0.5, detached: 0 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0.4 } }, DSW_HOUSE, { porchKinds: [['stoop', 1], ['full', 1]] })),
    // residential medium: the old barrios' row houses and the patio homes
    T({ id: 'dsw-sonoran-row', name: 'Sonoran row house (Southwest)', streetWall: true, flush: true, rowHouse: true, fills: DSW('residential/medium:3'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 10, maxDepth: 14, roofTypes: ['parapet'], windowStyles: ['casement', 'small-punched'], wallMaterials: ['adobe', 'stucco'], wallColors: W('#e3a27a:2,#d9b99b:2,#7fa8a0,#e8c46a,#c98a8a,#f0e6d6'), trimColors: W('#2f6f73:2,#6b4a35,@white-trim'), yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]] }),
    T(Object.assign({ id: 'dsw-patio-home', name: 'Patio home (Southwest)', fills: DSW('residential/medium:3'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 5, side: 1.5, rear: 6 }, minWidth: 9, maxWidth: 11, minDepth: 12, maxDepth: 15, roofTypes: ['hip', 'flat'], roofMaterials: TILE, windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['stucco'], garages: { attached: 0.9, detached: 0 }, garageBays: [1, 3, 0], odds: { porch: 1, chimney: 0 } }, DSW_HOUSE, { notch: 0, porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'dsw-casita-duplex', name: 'Casita duplex (Southwest)', semi: true, fills: DSW('residential/medium:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 6, side: 2, rear: 8 }, minWidth: 8, maxWidth: 10, minDepth: 9, maxDepth: 11, roofTypes: ['parapet', 'flat'], windowStyles: ['casement', 'small-punched'], wallMaterials: ['stucco'], garages: { attached: 0.5, detached: 0 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0 } }, DSW_HOUSE, { porchKinds: [['door', 1]] })),
    // residential high: (the shared complexes) and a three-storey stucco walk-up
    T({ id: 'dsw-stucco-walkup', name: 'Stucco walk-up apartments (Southwest)', character: 'walkup', roadside: true, fills: DSW('residential/high:1'), minLot: [36, 40], floors: [3, 3], floorHeight: 3.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 16, maxDepth: 20, roofTypes: ['hip', 'parapet'], roofMaterials: TILE, windowStyles: ['casement', 'picture'], wallMaterials: ['stucco'], yardTrees: [1, 2], odds: { balconies: 0.8 } }),
    // commercial low: taco shops and Mexican restaurants beside the chains
    T({ id: 'dsw-taco-shop', name: 'Taco shop (Southwest)', character: 'restaurant', fills: DSW('commercial/low:3,commercial/medium:1'), minLot: [30, 40], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 14, side: 2, rear: 5 }, minWidth: 9, maxWidth: 13, minDepth: 10, maxDepth: 14, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'painted-brick'], wallColors: W('#e8c46a,#e3a27a,#7fa8a0,#f0e6d6:2,#c98a8a') }),
    T({ id: 'dsw-mission-restaurant', name: 'Mission-style restaurant (Southwest)', character: 'restaurant', fills: DSW('commercial/low:2,commercial/medium:1'), minLot: [40, 50], floors: [1, 1], floorHeight: 4.4, setbacks: { front: 18, side: 3, rear: 5 }, minWidth: 14, maxWidth: 22, minDepth: 14, maxDepth: 20, roofTypes: ['hip', 'gable', 'parapet'], roofMaterials: TILE, windowStyles: ['arched', 'picture'], wallMaterials: ['stucco', 'adobe'], yardTrees: [1, 2] }),
    T({ id: 'dsw-tire-shop', name: 'Tire and auto shop (Southwest)', character: 'workshop', fills: DSW('commercial/low:1,industrial/low:1'), minLot: [36, 44], floors: [1, 1], floorHeight: 5.0, setbacks: { front: 14, side: 3, rear: 5 }, driveway: 0, minWidth: 16, maxWidth: 22, minDepth: 10, maxDepth: 14, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['stucco', 'concrete'] }),
    // commercial medium and high: big boxes, the resort hotel
    T({ id: 'dsw-big-box', name: 'Big-box store (Southwest)', character: 'bigbox', fills: DSW('commercial/medium:2,commercial/high:2'), minLot: [56, 76], floors: [1, 1], floorHeight: 7.5, setbacks: { front: 24, side: 5, rear: 8 }, driveway: 0, minWidth: 40, maxWidth: 54, minDepth: 34, maxDepth: 46, roofTypes: ['parapet', 'flat'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'concrete'] }),
    T({ id: 'dsw-resort-hotel', name: 'Resort hotel (Southwest)', character: 'hotel', fills: DSW('commercial/high:2,commercial/medium:1'), minLot: [44, 60], floors: [3, 4], floorHeight: 3.2, setbacks: { front: 18, side: 6, rear: 8 }, driveway: 4, wings: 0.7, minWidth: 34, maxWidth: 52, minDepth: 18, maxDepth: 28, roofTypes: ['hip', 'parapet'], roofMaterials: TILE, windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], yardTrees: [2, 4], odds: { balconies: 0.7 } }),
    // office low and medium: stucco professional offices, office parks, medical
    T({ id: 'dsw-professional-office', name: 'Stucco professional office (Southwest)', character: 'office', fills: DSW('office/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 20, minDepth: 10, maxDepth: 14, roofTypes: ['hip', 'parapet'], roofMaterials: TILE, windowStyles: ['picture', 'arched'], wallMaterials: ['stucco'], yardTrees: [1, 2] }),
    T({ id: 'dsw-adobe-office', name: 'Territorial adobe office (Southwest)', character: 'office', fills: DSW('office/low:2'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 6, side: 2, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 10, maxDepth: 14, roofTypes: ['parapet'], windowStyles: ['double-hung-6over6', 'small-punched'], wallMaterials: ['adobe'], porchKinds: [['full', 1]], yardTrees: [0, 2] }),
    T({ id: 'dsw-office-park', name: 'Stucco office-park building (Southwest)', character: 'office', fills: DSW('office/medium:4,office/high:1'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 20, side: 8, rear: 10 }, driveway: 0, minWidth: 30, maxWidth: 44, minDepth: 20, maxDepth: 26, roofTypes: ['flat', 'parapet'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['stucco', 'glass', 'stone'], yardTrees: [1, 3] }),
    T({ id: 'dsw-medical-office', name: 'Medical office building (Southwest)', character: 'office', fills: DSW('office/medium:2'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 18, side: 6, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 36, minDepth: 20, maxDepth: 26, roofTypes: ['flat', 'parapet'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['stucco', 'stone', 'glass'], yardTrees: [1, 2] }),
    // office high: the corridor mid-rises (1970s-now)
    T({ id: 'dsw-corridor-midrise', name: 'Glass and stone corridor office (Southwest)', character: 'office', fills: DSW('office/high:4'), floors: [4, 8], floorHeight: 4.0, setbacks: { front: 20, side: 10, rear: 12 }, driveway: 0, minWidth: 34, maxWidth: 50, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'stone', 'stucco'], yardTrees: [2, 4] }),
    T({ id: 'dsw-corridor-tower', name: 'Corridor office tower (Southwest)', character: 'office', fills: DSW('office/high:1'), floors: [10, 14], floorHeight: 3.9, setbacks: { front: 20, side: 10, rear: 12 }, driveway: 0, minWidth: 30, maxWidth: 40, minDepth: 24, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'stone'], yardTrees: [2, 4] }),
    // industrial low: block shops, steel buildings, self-storage
    T({ id: 'dsw-block-shop', name: 'Block-wall contractor shop (Southwest)', character: 'workshop', fills: DSW('industrial/low:3'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 10, side: 3, rear: 5 }, driveway: 0, minWidth: 14, maxWidth: 22, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['concrete', 'stucco'] }),
    T({ id: 'dsw-steel-building', name: 'Steel building (Southwest)', character: 'workshop', fills: DSW('industrial/low:2'), floors: [1, 1], floorHeight: 5.2, setbacks: { front: 10, side: 3, rear: 5 }, driveway: 0, minWidth: 15, maxWidth: 24, minDepth: 12, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel'] }),
    T({ id: 'dsw-self-storage', name: 'Stucco self-storage (Southwest)', character: 'workshop', fills: DSW('industrial/low:2'), floors: [1, 2], floorHeight: 3.2, setbacks: { front: 8, side: 2, rear: 4 }, driveway: 6, minWidth: 24, maxWidth: 40, minDepth: 8, maxDepth: 14, roofTypes: ['flat', 'parapet'], windowStyles: ['small-punched'], wallMaterials: ['stucco', 'metal-panel'] }),
    // industrial medium and high: tilt-ups, the data centre, the chip fab
    T({ id: 'dsw-tilt-up', name: 'Tilt-up warehouse (Southwest)', character: 'warehouse', fills: DSW('industrial/medium:4,industrial/high:1'), floors: [1, 1], floorHeight: 9.0, setbacks: { front: 14, side: 6, rear: 10 }, driveway: 6, minWidth: 40, maxWidth: 60, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['concrete'] }),
    T({ id: 'dsw-data-center', name: 'Data centre (Southwest)', character: 'factory', fills: DSW('industrial/medium:1,industrial/high:2'), floors: [1, 2], floorHeight: 7.0, setbacks: { front: 20, side: 10, rear: 12 }, driveway: 6, minWidth: 50, maxWidth: 80, minDepth: 30, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['concrete', 'metal-panel'] }),
    T({ id: 'dsw-chip-fab', name: 'Semiconductor fab (Southwest)', character: 'factory', fills: DSW('industrial/high:2'), floors: [2, 2], floorHeight: 9.0, setbacks: { front: 24, side: 12, rear: 14 }, driveway: 8, minWidth: 60, maxWidth: 90, minDepth: 45, maxDepth: 65, roofTypes: ['flat'], windowStyles: ['ribbon', 'small-punched'], wallMaterials: ['metal-panel', 'concrete'] }),
  );
  also('desert-southwest', [['gas-station', 'commercial/low:2'], ['fast-food', 'commercial/low:3,commercial/medium:1'], ['convenience-store', 'commercial/low:2'], ['bank', 'commercial/low:1,commercial/medium:1'], ['pharmacy', 'commercial/low:1,commercial/medium:1'], ['strip-retail', 'commercial/low:2'], ['roadside-hotel', 'commercial/low:1'], ['distribution-center', 'industrial/high:2'], ['warehouse', 'industrial/medium:1']]);
  // Southern / Gulf (SOUTHERN_GULF_PLAN.md): its own types for every zone; the New Orleans
  // shotguns, Creole cottages and corner stores and the strip pads recycled
  const SGF = PF('southern-gulf');
  const SGF_HOUSE = { driveway: 3.5, yardTrees: [1, 3], notch: 0.25 };
  buildingTypes.push(
    // residential estate: Greek Revival and Acadian estates, the coastal house on stilts
    T(Object.assign({ id: 'sgf-greek-revival', name: 'Greek Revival house (Gulf)', grand: true, foundation: 1.0, fills: SGF('residential/estate:3'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 16, side: 6, rear: 14 }, minWidth: 15, maxWidth: 20, minDepth: 12, maxDepth: 15, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard', 'brick', 'stucco'], wallColors: W('#f4f1e8:4,#f0e2c0'), shutters: 'louvered', shutterShare: 0.9, garages: { attached: 0.1, detached: 0.6 }, garageBays: [0, 1, 1], odds: { porch: 1, chimney: 0.9, dormers: 0.3 } }, SGF_HOUSE, { yardTrees: [3, 6], porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'sgf-acadian-estate', name: 'Acadian-style estate (Gulf)', grand: true, foundation: 0.6, fills: SGF('residential/estate:2'), floors: [1, 2], floorHeight: 3.2, setbacks: { front: 16, side: 6, rear: 14 }, minWidth: 16, maxWidth: 22, minDepth: 11, maxDepth: 14, wings: 0.5, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-1over1'], wallMaterials: ['brick', 'brick-veneer', 'clapboard'], shutters: 'louvered', shutterShare: 0.8, garages: { attached: 0.8, detached: 0.1 }, garageBays: [0, 1, 1], odds: { porch: 1, chimney: 0.8, dormers: 0.8 } }, SGF_HOUSE, { yardTrees: [3, 6], porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'sgf-stilt-house', name: 'Coastal house on stilts (Gulf)', grand: true, piers: [2.4, 3.2], fills: SGF('residential/estate:2,residential/low:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 10, side: 3, rear: 10 }, minWidth: 10, maxWidth: 14, minDepth: 11, maxDepth: 14, roofTypes: ['hip', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['double-hung-1over1', 'picture'], wallMaterials: ['fiber-cement', 'clapboard'], wallColors: W('#c9dfe0:2,#f4f1e8:2,#e8c9c0,#f0e2c0,#b9d2b5,#dcd0e8'), shutters: 'batten', shutterShare: 0.5, garages: { attached: 0, detached: 0 }, odds: { porch: 1, chimney: 0, balconies: 0.8 } }, SGF_HOUSE, { porchKinds: [['full', 1]] })),
    // residential low: the slab-on-grade subdivisions (1955-now) and the Acadian cottage
    T(Object.assign({ id: 'sgf-brick-ranch', name: 'Brick ranch (Gulf)', fills: SGF('residential/low:5'), floors: [1, 1], floorHeight: 2.9, setbacks: { front: 8, side: 2, rear: 10 }, minWidth: 13, maxWidth: 18, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-1over1', 'double-hung-6over6'], wallMaterials: ['brick-veneer', 'brick'], shutters: 'louvered', shutterShare: 0.6, garages: { attached: 0.8, detached: 0.05 }, garageBays: [1, 4, 0], odds: { porch: 1, chimney: 0.5 } }, SGF_HOUSE, { porchKinds: [['door', 2], ['full', 1]] })),
    T(Object.assign({ id: 'sgf-acadian-cottage', name: 'Acadian cottage (Gulf)', foundation: 0.6, fills: SGF('residential/low:3'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 8, side: 2, rear: 10 }, minWidth: 11, maxWidth: 15, minDepth: 10, maxDepth: 12, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-1over1'], wallMaterials: ['brick-veneer', 'fiber-cement', 'clapboard'], shutters: 'louvered', shutterShare: 0.7, garages: { attached: 0.6, detached: 0.15 }, garageBays: [1, 2, 0], odds: { porch: 1, chimney: 0.6, dormers: 0.9 } }, SGF_HOUSE, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'sgf-two-storey-brick', name: 'Two-storey brick-front house (Gulf)', fills: SGF('residential/low:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 7, side: 1.6, rear: 9 }, minWidth: 10.5, maxWidth: 13.5, minDepth: 10, maxDepth: 12, roofTypes: ['hip', 'gable', 'cross-gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick-veneer', 'fiber-cement'], shutters: 'louvered', shutterShare: 0.5, garages: { attached: 0.95, detached: 0 }, garageBays: [0, 4, 1], odds: { porch: 1, chimney: 0.3 } }, SGF_HOUSE, { porchKinds: [['door', 2], ['full', 1]] })),
    // residential medium: the old town's raised cottages (and the recycled shotguns)
    T(Object.assign({ id: 'sgf-raised-cottage', name: 'Raised cottage on piers (Gulf)', piers: [0.9, 1.4], fills: SGF('residential/medium:3'), floors: [1, 1], floorHeight: 3.5, setbacks: { front: 5, side: 1.5, rear: 9 }, minWidth: 9, maxWidth: 12, minDepth: 11, maxDepth: 14, roofTypes: ['hip', 'gable'], roofMaterials: ['standing-seam-metal', 'asphalt-shingle'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['clapboard', 'wood-siding'], shutters: 'louvered', shutterShare: 0.6, garages: { attached: 0, detached: 0.3 }, garageBays: [1, 0, 0], odds: { porch: 1, chimney: 0.5 } }, SGF_HOUSE, { notch: 0, porchKinds: [['full', 1]] })),
    // residential high: (the shared complexes) and the breezeway apartments
    T({ id: 'sgf-breezeway-apartments', name: 'Breezeway apartments (Gulf)', character: 'walkup', roadside: true, fills: SGF('residential/high:1'), minLot: [36, 40], floors: [2, 3], floorHeight: 3.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 40, minDepth: 14, maxDepth: 18, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick-veneer', 'fiber-cement'], yardTrees: [1, 2], odds: { balconies: 0.6 } }),
    // commercial low: the seafood shack, the barbecue joint, the snowball stand
    T({ id: 'sgf-seafood-shack', name: 'Seafood restaurant (Gulf)', character: 'restaurant', piers: [0.8, 1.4], fills: SGF('commercial/low:2,commercial/medium:1'), minLot: [36, 44], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 14, side: 3, rear: 5 }, minWidth: 12, maxWidth: 18, minDepth: 12, maxDepth: 18, roofTypes: ['gable', 'hip'], roofMaterials: ['standing-seam-metal'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['wood-siding', 'board-and-batten'], porchKinds: [['full', 1]], yardTrees: [0, 2] }),
    T({ id: 'sgf-barbecue-joint', name: 'Barbecue joint (Gulf)', character: 'restaurant', fills: SGF('commercial/low:2'), minLot: [34, 40], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 12, side: 3, rear: 5 }, minWidth: 10, maxWidth: 16, minDepth: 12, maxDepth: 16, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['storefront', 'small-punched'], wallMaterials: ['corrugated-metal', 'wood-siding', 'painted-brick'], porchKinds: [['full', 1]] }),
    T({ id: 'sgf-snowball-stand', name: 'Snowball stand (Gulf)', character: 'shack', fills: SGF('commercial/low:2'), minLot: [24, 30], floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 4, rear: 6 }, minWidth: 4.5, maxWidth: 6.5, minDepth: 4, maxDepth: 5.5, roofTypes: ['gable', 'shed'], windowStyles: ['storefront'], wallMaterials: ['wood-siding'], wallColors: W('#e8c9c0,#c9dfe0,#f0e2c0,#dcd0e8,#b9d2b5') }),
    // commercial medium and high: big boxes and hotels by the interstate
    T({ id: 'sgf-big-box', name: 'Big-box store (Gulf)', character: 'bigbox', fills: SGF('commercial/medium:2,commercial/high:2'), minLot: [56, 76], floors: [1, 1], floorHeight: 7.5, setbacks: { front: 24, side: 5, rear: 8 }, driveway: 0, minWidth: 40, maxWidth: 54, minDepth: 34, maxDepth: 46, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['concrete', 'brick-veneer'] }),
    T({ id: 'sgf-interstate-hotel', name: 'Interstate hotel (Gulf)', character: 'hotel', fills: SGF('commercial/high:2,commercial/medium:1'), minLot: [40, 50], floors: [4, 5], floorHeight: 3.0, setbacks: { front: 16, side: 4, rear: 6 }, driveway: 4, minWidth: 34, maxWidth: 50, minDepth: 17, maxDepth: 20, roofTypes: ['flat', 'parapet'], windowStyles: ['casement', 'small-punched'], wallMaterials: ['stucco', 'brick-veneer', 'fiber-cement'] }),
    // office low and medium: the brick office, the cottage law office, office parks
    T({ id: 'sgf-brick-office', name: 'Colonial brick office (Gulf)', character: 'office', fills: SGF('office/low:3'), floors: [1, 2], floorHeight: 3.5, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 10, maxDepth: 14, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-6over6'], wallMaterials: ['brick', 'brick-veneer'], shutters: 'louvered', shutterShare: 0.9, yardTrees: [1, 3] }),
    T({ id: 'sgf-cottage-office', name: 'Raised cottage turned law office (Gulf)', character: 'office', piers: [0.9, 1.3], fills: SGF('office/low:2'), floors: [1, 1], floorHeight: 3.5, setbacks: { front: 5, side: 1.5, rear: 8 }, driveway: 0, minWidth: 9, maxWidth: 12, minDepth: 11, maxDepth: 14, roofTypes: ['hip'], windowStyles: ['double-hung-6over6'], wallMaterials: ['clapboard'], shutters: 'louvered', shutterShare: 0.8, porchKinds: [['full', 1]], yardTrees: [1, 2] }),
    T({ id: 'sgf-office-park', name: 'Office-park building (Gulf)', character: 'office', fills: SGF('office/medium:4,office/high:1'), floors: [2, 4], floorHeight: 3.9, setbacks: { front: 20, side: 8, rear: 10 }, driveway: 0, minWidth: 30, maxWidth: 44, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['brick-veneer', 'glass', 'concrete'], yardTrees: [2, 4] }),
    T({ id: 'sgf-medical-office', name: 'Medical office building (Gulf)', character: 'office', fills: SGF('office/medium:2'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 18, side: 6, rear: 8 }, driveway: 0, minWidth: 26, maxWidth: 36, minDepth: 20, maxDepth: 26, roofTypes: ['flat', 'hip'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['brick', 'glass'], yardTrees: [1, 3] }),
    // office high: the energy-corridor towers (1975-now)
    T({ id: 'sgf-corridor-tower', name: 'Energy-corridor office tower (Gulf)', character: 'office', fills: SGF('office/high:3'), floors: [8, 16], floorHeight: 3.9, setbacks: { front: 20, side: 10, rear: 12 }, driveway: 0, minWidth: 30, maxWidth: 42, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'stone'], yardTrees: [2, 4] }),
    T({ id: 'sgf-corporate-campus', name: 'Corporate campus building (Gulf)', character: 'office', fills: SGF('office/high:2'), floors: [4, 6], floorHeight: 4.0, setbacks: { front: 26, side: 12, rear: 14 }, driveway: 0, minWidth: 44, maxWidth: 64, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'concrete', 'brick'], yardTrees: [3, 6] }),
    // industrial: metal buildings, boat works, the shrimp dock, the chemical plant
    T({ id: 'sgf-metal-building', name: 'Metal building (Gulf)', character: 'workshop', fills: SGF('industrial/low:4'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 10, side: 3, rear: 5 }, driveway: 0, minWidth: 15, maxWidth: 24, minDepth: 12, maxDepth: 18, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'corrugated-metal'] }),
    T({ id: 'sgf-boat-works', name: 'Boat works (Gulf)', character: 'boatshop', fills: SGF('industrial/low:2,industrial/medium:1'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 6, minWidth: 18, maxWidth: 28, minDepth: 18, maxDepth: 28, roofTypes: ['gable'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'sgf-tilt-up', name: 'Tilt-up warehouse (Gulf)', character: 'warehouse', fills: SGF('industrial/medium:4,industrial/high:1'), floors: [1, 1], floorHeight: 9.0, setbacks: { front: 14, side: 6, rear: 10 }, driveway: 6, minWidth: 40, maxWidth: 60, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['concrete'] }),
    // a ferry landing (signature transport): only where the lot runs down to the water, a smaller
    // open-decked car ferry in its slip (type.ferry 'gulf': furniture.js)
    T({ id: 'sgf-ferry-landing', name: 'Ferry landing (Gulf)', character: 'warehouse', waterfront: true, ferry: 'gulf', fills: SGF('industrial/low:2,industrial/medium:2'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 10, side: 4, rear: 2 }, driveway: 8, minWidth: 14, maxWidth: 20, minDepth: 10, maxDepth: 14, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding', 'corrugated-metal'] }),
    // a shrimp dock: a plank shed at the water with a long wide dock out from it, two to four shrimp
    // trawlers tied up along it, outrigger booms raised (furniture.js, type.shrimp)
    T({ id: 'sgf-shrimp-dock', name: 'Shrimp dock (Gulf)', character: 'fishhouse', trades: W('wharf'), waterfront: true, shrimp: true, fills: SGF('industrial/low:2,industrial/medium:2'), floors: [1, 1], floorHeight: 4.2, setbacks: { front: 9, side: 3, rear: 3 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'shed'], windowStyles: ['double-hung-2over2', 'small-punched'], wallMaterials: ['wood-siding', 'corrugated-metal'] }),
    T({ id: 'sgf-seafood-plant', name: 'Seafood processing plant (Gulf)', character: 'fishhouse', fills: SGF('industrial/medium:2'), floors: [1, 1], floorHeight: 5.5, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 6, minWidth: 24, maxWidth: 36, minDepth: 18, maxDepth: 28, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['metal-panel', 'concrete'] }),
    T({ id: 'sgf-chemical-plant', name: 'Chemical plant buildings (Gulf)', character: 'factory', fills: SGF('industrial/high:3'), floors: [2, 3], floorHeight: 6.0, setbacks: { front: 16, side: 10, rear: 12 }, driveway: 8, minWidth: 50, maxWidth: 80, minDepth: 34, maxDepth: 54, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['metal-panel', 'concrete'], odds: { waterTower: 0.4 } }),
    T({ id: 'sgf-fabrication-shed', name: 'Shipyard fabrication shed (Gulf)', character: 'factory', fills: SGF('industrial/high:2'), floors: [1, 1], floorHeight: 16.0, setbacks: { front: 14, side: 8, rear: 10 }, driveway: 8, minWidth: 50, maxWidth: 80, minDepth: 30, maxDepth: 50, roofTypes: ['gable'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'corrugated-metal'] }),
  );
  also('southern-gulf', [['nsg-single-shotgun', 'residential/medium:3'], ['nsg-double-shotgun', 'residential/medium:2'], ['nsg-creole-cottage', 'residential/medium:1'], ['ngd-raised-center-hall', 'residential/low:1,residential/estate:1'], ['nsg-corner-store', 'commercial/low:2'], ['nsg-corner-bar', 'commercial/low:1'], ['gas-station', 'commercial/low:2'], ['fast-food', 'commercial/low:3,commercial/medium:1'], ['convenience-store', 'commercial/low:2'], ['bank', 'commercial/low:1,commercial/medium:1'], ['pharmacy', 'commercial/low:1,commercial/medium:1'], ['strip-retail', 'commercial/low:2'], ['distribution-center', 'industrial/high:2'], ['warehouse', 'industrial/medium:1']]);
  // Classic Northeast urban (CLASSIC_NE_URBAN_PLAN.md): the mill and insurance city's own types
  // for every zone; the Boston three-deckers, corner stores and works recycled beside them
  const CNU = PF('classic-northeast-urban');
  buildingTypes.push(
    T({ id: 'cnu-italianate-villa', name: 'Italianate villa (Northeast city)', grand: true, deepEaves: true, foundation: 0.9, fills: CNU('residential/estate:3'), floors: [2, 3], floorHeight: 3.4, setbacks: { front: 8, side: 3, rear: 12 }, driveway: 3, minWidth: 11, maxWidth: 15, minDepth: 12, maxDepth: 15, roofTypes: ['hip'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick', 'clapboard'], yardTrees: [2, 4], notch: 0.3, porchKinds: [['full', 1], ['door', 1]], odds: { porch: 1, chimney: 0.8 } }),
    T({ id: 'cnu-mill-duplex', name: 'Brick mill-housing double (Northeast city)', semi: true, cornice: true, foundation: 0.6, fills: CNU('residential/low:3'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 1.2, rear: 9 }, driveway: 0, minWidth: 6, maxWidth: 7.5, minDepth: 9, maxDepth: 11, roofTypes: ['gable'], windowStyles: ['double-hung-6over6', 'double-hung-2over2'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]] }),
    T({ id: 'cnu-perfect-six', name: 'Brick "perfect six" (Northeast city)', stackedPorches: true, cornice: true, foundation: 0.9, fills: CNU('residential/medium:3,residential/high:1'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 4, side: 1.4, rear: 8 }, driveway: 2.6, minWidth: 9, maxWidth: 11, minDepth: 15, maxDepth: 19, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['full', 1]], odds: { porch: 1 } }),
    T({ id: 'cnu-italianate-row', name: 'Italianate brick row (Northeast city)', rowHouse: true, streetWall: true, flush: true, cornice: true, foundation: 1.0, fills: CNU('residential/medium:2'), floors: [3, 3], floorHeight: 3.2, setbacks: { front: 2, side: 0, rear: 8 }, driveway: 0, maxWidth: 6.5, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]] }),
    T({ id: 'cnu-apartment-block', name: 'Brick apartment block (Northeast city)', cornice: true, foundation: 0.8, fills: CNU('residential/high:3'), floors: [4, 6], floorHeight: 3.0, setbacks: { front: 3, side: 1, rear: 8 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]] }),
    T({ id: 'cnu-main-street-block', name: 'Main Street commercial block (Northeast city)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general:2,cleaners,salon,takeout,tax,phones,liquor'), unitWidth: 7, fills: CNU('commercial/medium:4,commercial/low:1'), floors: [3, 4], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 26, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick', 'stone'] }),
    // (the audit: the mill city's corner bars, bakeries, barbers and coffee)
    T({ id: 'cnu-shop-row', name: 'Neighborhood shops and eateries (Northeast city)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('cafe:1.5,bakery:1.5,barber:1,pub:1,bar/tavern:1,restaurant:1.2,grocer:1.2,pharmacy:0.6,salon:0.8,books:0.5,boutique:0.6,realtor:1.6,tax:0.6'), unitWidth: 7, fills: CNU('commercial/medium:3,commercial/low:2,commercial/high:1'), floors: [3, 4], floorHeight: 3.5, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 26, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick', 'stone'] }),
    // (the audit: the city's savings bank)
    T({ id: 'cnu-branch-bank', name: 'Branch bank (Northeast city)', character: 'bankhall', flush: true, fills: CNU('commercial/medium:0.7,commercial/high:1,commercial/low:0.3'), floors: [2, 3], tallShare: 0.25, floorHeight: 4.0, setbacks: { front: 1.5, side: 1, rear: 5 }, driveway: 0, minWidth: 10, maxWidth: 13, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'gable', 'parapet'], windowStyles: ['double-hung-6over6', 'arched'], wallMaterials: ['brick', 'painted-brick', 'stone'] }),
    T({ id: 'cnu-department-store', name: 'Downtown department store (Northeast city)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general'), fills: CNU('commercial/high:3'), floors: [5, 7], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 34, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['brick', 'terra-cotta', 'limestone'] }),
    T({ id: 'cnu-railroad-hotel', name: 'Railroad hotel (Northeast city)', streetWall: true, flush: true, cornice: true, character: 'hotel', fills: CNU('commercial/high:2'), floors: [6, 9], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 22, maxWidth: 32, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'limestone'] }),
    T({ id: 'cnu-savings-bank', name: 'Classical savings bank (Northeast city)', streetWall: true, flush: true, cornice: true, stoneBase: 1, character: 'office', fills: CNU('office/medium:3,office/low:1'), floors: [2, 2], floorHeight: 5.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 20, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['limestone', 'granite'] }),
    T({ id: 'cnu-insurance-tower', name: 'Limestone insurance tower (Northeast city)', streetWall: true, flush: true, cornice: true, stoneBase: 1, character: 'office', fills: CNU('office/high:4,office/medium:1'), floors: [10, 18], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 32, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['limestone', 'granite'], odds: { decoCrown: 0.35 } }),
    T({ id: 'cnu-modern-tower', name: 'Modern office tower (Northeast city)', character: 'office', fills: CNU('office/high:2'), floors: [16, 26], floorHeight: 3.8, setbacks: { front: 6, side: 3, rear: 6 }, driveway: 0, minWidth: 28, maxWidth: 36, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'concrete', 'granite'] }),
    T({ id: 'cnu-machine-shop', name: 'Brick sawtooth machine shop (Northeast city)', character: 'factory', fills: CNU('industrial/medium:3,industrial/low:1'), floors: [1, 2], floorHeight: 5.2, setbacks: { front: 2, side: 1, rear: 4 }, driveway: 4, minWidth: 18, maxWidth: 30, minDepth: 20, maxDepth: 34, roofTypes: ['shed', 'flat'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'] }),
    T({ id: 'cnu-textile-mill', name: 'Brick textile mill (Northeast city)', character: 'factory', cornice: true, fills: CNU('industrial/high:4'), floors: [4, 5], floorHeight: 4.0, setbacks: { front: 4, side: 3, rear: 6 }, driveway: 0, minWidth: 50, maxWidth: 66, minDepth: 16, maxDepth: 20, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid', 'double-hung-2over2'], wallMaterials: ['brick'], odds: { waterTower: 0.3 } }),
    T({ id: 'cnu-arms-works', name: 'Brick arms and tool works (Northeast city)', character: 'factory', cornice: true, fills: CNU('industrial/high:2,industrial/medium:1'), floors: [3, 4], floorHeight: 4.2, setbacks: { front: 4, side: 2, rear: 6 }, driveway: 4, minWidth: 30, maxWidth: 44, minDepth: 22, maxDepth: 30, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'] }),
  );
  also('classic-northeast-urban', [['btd-queen-anne-house', 'residential/estate:2'], ['btd-colonial-revival', 'residential/estate:1,residential/low:1'], ['btd-workers-cottage', 'residential/low:3'], ['btd-mansard-cottage', 'residential/low:2'], ['btd-two-decker', 'residential/low:1,residential/medium:2'], ['btd-three-decker', 'residential/medium:5,residential/high:1'], ['btd-six-family', 'residential/high:2'], ['btd-courtyard-apartments', 'residential/high:2'], ['btd-corner-store', 'commercial/low:4'], ['btd-taxpayer', 'commercial/low:2,commercial/medium:1'], ['btd-diner', 'commercial/low:1,commercial/medium:1'], ['btd-theatre-block', 'commercial/high:2'], ['btd-house-office', 'office/low:3'], ['btd-professional', 'office/low:2,office/medium:2'], ['btd-corner-bank', 'office/medium:1'], ['btd-exchange', 'office/high:2'], ['btd-body-shop', 'industrial/low:3'], ['btd-coal-yard', 'industrial/low:1'], ['btd-bottling-plant', 'industrial/medium:2'], ['btd-brewery', 'industrial/high:2']]);
  // Rural farmland (RURAL_FARMLAND_PLAN.md): the farm country's own types for every zone; the
  // northeast packs' hay barns, orchards and farm stands, country stores and last-stop gas recycled
  const RFL = PF('rural-farmland');
  const RFL_HOUSE = { driveway: 3.4, yardTrees: [2, 5], notch: 0.3 };
  buildingTypes.push(
    // residential estate and low: the farmsteads and the houses along the section roads
    T(Object.assign({ id: 'rfl-victorian-farmhouse', name: 'Victorian farmhouse (farm country)', grand: true, foundation: 0.8, fills: RFL('residential/estate:3'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 20, side: 10, rear: 20 }, minWidth: 11, maxWidth: 15, minDepth: 10, maxDepth: 14, wings: 0.6, roofTypes: ['cross-gable', 'gable'], windowStyles: ['double-hung-2over2'], wallMaterials: ['clapboard', 'vinyl-siding'], wallColors: W('#f2efe6:5,#e6dcb2,#dfe3e2'), garages: { attached: 0, detached: 0.7 }, garageBays: [1, 2, 0], odds: { porch: 1, chimney: 0.7, dormers: 0.2 } }, RFL_HOUSE, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'rfl-brick-farmhouse', name: 'Brick Italianate farmhouse (farm country)', grand: true, foundation: 0.8, fills: RFL('residential/estate:2'), floors: [2, 2], floorHeight: 3.3, setbacks: { front: 20, side: 10, rear: 20 }, minWidth: 11, maxWidth: 14, minDepth: 10, maxDepth: 13, wings: 0.4, roofTypes: ['hip', 'gable'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick'], garages: { attached: 0, detached: 0.7 }, garageBays: [1, 2, 0], odds: { porch: 1, chimney: 0.9 } }, RFL_HOUSE, { porchKinds: [['full', 1], ['door', 1]] })),
    T(Object.assign({ id: 'rfl-i-house', name: 'I-house (farm country)', foundation: 0.6, fills: RFL('residential/low:3,residential/estate:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 16, side: 8, rear: 16 }, minWidth: 11, maxWidth: 14, minDepth: 6, maxDepth: 7.5, roofTypes: ['gable'], windowStyles: ['double-hung-2over2', 'double-hung-6over6'], wallMaterials: ['clapboard', 'vinyl-siding'], wallColors: W('#f2efe6:6,#e6dcb2'), garages: { attached: 0, detached: 0.6 }, garageBays: [1, 2, 0], odds: { porch: 1, chimney: 0.8 } }, RFL_HOUSE, { notch: 0.6, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'rfl-rural-ranch', name: 'Rural ranch house (farm country)', fills: RFL('residential/low:4'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 16, side: 8, rear: 16 }, minWidth: 13, maxWidth: 18, minDepth: 8, maxDepth: 10.5, roofTypes: ['gable', 'hip'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['vinyl-siding', 'brick', 'wood-siding'], garages: { attached: 0.7, detached: 0.15 }, garageBays: [1, 3, 0], odds: { porch: 1, chimney: 0.4 } }, RFL_HOUSE, { porchKinds: [['stoop', 1], ['door', 1]] })),
    T(Object.assign({ id: 'rfl-manufactured-home', name: 'Manufactured home (farm country)', fills: RFL('residential/low:2,residential/medium:1'), floors: [1, 1], floorHeight: 2.6, setbacks: { front: 14, side: 6, rear: 14 }, minWidth: 4.3, maxWidth: 4.9, minDepth: 18, maxDepth: 22, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['vinyl-siding', 'metal-panel'], wallColors: W('#f2efe6:3,#c9c2b0:2,#a9b0b3,#d9c98f'), garages: { attached: 0, detached: 0.2 }, garageBays: [1, 0, 0], odds: { porch: 1, chimney: 0 } }, RFL_HOUSE, { notch: 0, porchKinds: [['deck', 1], ['stoop', 1]] })),
    // residential medium: the town's streets (1880-1930)
    T(Object.assign({ id: 'rfl-gable-front', name: 'Gable-front-and-wing house (farm town)', foundation: 0.7, fills: RFL('residential/medium:4'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 7, side: 2.5, rear: 14 }, minWidth: 8, maxWidth: 11, minDepth: 10, maxDepth: 13, roofTypes: ['cross-gable', 'gable'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['clapboard', 'vinyl-siding'], garages: { attached: 0, detached: 0.6 }, garageBays: [2, 1, 0], odds: { porch: 1, chimney: 0.5 } }, RFL_HOUSE, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'rfl-town-foursquare', name: 'Foursquare (farm town)', foundation: 0.9, fills: RFL('residential/medium:3'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 7, side: 2.5, rear: 14 }, minWidth: 8.5, maxWidth: 9.5, minDepth: 9, maxDepth: 10.5, roofTypes: ['hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['clapboard', 'vinyl-siding', 'brick'], garages: { attached: 0, detached: 0.6 }, garageBays: [2, 1, 0], odds: { porch: 1, chimney: 0.6, dormers: 0.85 } }, RFL_HOUSE, { notch: 0, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'rfl-town-bungalow', name: 'Bungalow (farm town)', deepEaves: true, foundation: 0.7, fills: RFL('residential/medium:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 7, side: 2.5, rear: 14 }, minWidth: 8, maxWidth: 10, minDepth: 11, maxDepth: 13, roofTypes: ['gable'], windowStyles: ['double-hung-1over1'], wallMaterials: ['clapboard', 'stucco', 'vinyl-siding'], garages: { attached: 0, detached: 0.5 }, garageBays: [2, 1, 0], odds: { porch: 1, chimney: 0.6, dormers: 0.5 } }, RFL_HOUSE, { notch: 0, porchKinds: [['full', 1]] })),
    // residential high: the town's few apartments
    T({ id: 'rfl-senior-apartments', name: 'Senior apartments (farm town)', fills: RFL('residential/high:3'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 8, side: 3, rear: 8 }, driveway: 0, minWidth: 22, maxWidth: 34, minDepth: 10, maxDepth: 13, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'vinyl-siding'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'rfl-eight-plex', name: 'Two-storey eight-plex (farm town)', fills: RFL('residential/high:2'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 8, side: 3, rear: 8 }, driveway: 0, minWidth: 18, maxWidth: 24, minDepth: 10, maxDepth: 12, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['vinyl-siding', 'brick'], yardTrees: [0, 2], notch: 0, porchKinds: [['stoop', 1]] }),
    // commercial low: the highway's edge of town
    T({ id: 'rfl-town-cafe', name: 'Town café (farm country)', character: 'restaurant', fills: RFL('commercial/low:2'), minLot: [24, 30], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 12, side: 3, rear: 5 }, minWidth: 10, maxWidth: 14, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'flat'], windowStyles: ['storefront', 'picture'], wallMaterials: ['wood-siding', 'metal-panel', 'brick'] }),
    T({ id: 'rfl-dollar-store', name: 'Discount variety store (farm country)', character: 'shop', trades: W('general'), fills: RFL('commercial/low:2'), minLot: [36, 44], floors: [1, 1], floorHeight: 4.6, setbacks: { front: 16, side: 3, rear: 5 }, minWidth: 16, maxWidth: 22, minDepth: 24, maxDepth: 30, roofTypes: ['gable', 'flat'], windowStyles: ['storefront'], wallMaterials: ['metal-panel'] }),
    T({ id: 'rfl-implement-dealer', name: 'Farm implement dealer', character: 'workshop', roadside: true, fills: RFL('commercial/low:2,industrial/low:2'), minLot: [40, 50], floors: [1, 1], floorHeight: 6.5, setbacks: { front: 20, side: 4, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 34, minDepth: 16, maxDepth: 24, roofTypes: ['gable'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['metal-panel'] }),
    // commercial medium and high: Main Street (1880-1920)
    T({ id: 'rfl-main-street-block', name: 'Main Street brick block (farm town)', streetWall: true, flush: true, cornice: true, character: 'shop', trades: W('general:3,cleaners,salon,takeout,tax,cards'), fills: RFL('commercial/medium:5,commercial/high:2'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick'] }),
    T({ id: 'rfl-false-front', name: 'Frame false-front store (farm town)', streetWall: true, flush: true, character: 'shop', trades: W('general:3,cards'), fills: RFL('commercial/medium:2,commercial/low:1'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 0, side: 0, rear: 8 }, driveway: 0, minWidth: 6, maxWidth: 9, minDepth: 14, maxDepth: 22, roofTypes: ['gable'], windowStyles: ['storefront', 'double-hung-2over2'], wallMaterials: ['clapboard', 'wood-siding'] }),
    T({ id: 'rfl-opera-house', name: 'Opera house block (farm town)', streetWall: true, flush: true, cornice: true, character: 'hall', fills: RFL('commercial/high:2,commercial/medium:1'), floors: [3, 3], floorHeight: 4.0, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 22, minDepth: 24, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'rfl-county-hotel', name: 'Brick county-seat hotel (farm town)', streetWall: true, flush: true, cornice: true, character: 'hotel', fills: RFL('commercial/high:2'), floors: [3, 3], floorHeight: 3.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 16, maxWidth: 24, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'] }),
    T({ id: 'rfl-town-bank', name: 'Stone-front town bank (farm town)', streetWall: true, flush: true, cornice: true, stoneBase: 1, character: 'bankhall', fills: RFL('commercial/medium:1,office/medium:2'), floors: [1, 2], floorHeight: 4.4, setbacks: { front: 0, side: 0, rear: 6 }, driveway: 0, minWidth: 8, maxWidth: 11, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['limestone', 'brick'] }),
    // office: insurance and the vet on the highway, the co-op and county offices in town
    T({ id: 'rfl-insurance-office', name: 'Insurance and farm office (farm country)', character: 'office', fills: RFL('office/low:3'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 15, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'hip', 'flat'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick', 'vinyl-siding'], yardTrees: [0, 2] }),
    T({ id: 'rfl-vet-clinic', name: 'Large-animal vet clinic (farm country)', character: 'office', fills: RFL('office/low:2'), floors: [1, 1], floorHeight: 4.2, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 22, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['picture', 'industrial-grid'], wallMaterials: ['metal-panel', 'brick'] }),
    T({ id: 'rfl-co-op-office', name: 'Farmers’ co-op office (farm town)', character: 'office', fills: RFL('office/medium:3'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 22, minDepth: 12, maxDepth: 18, roofTypes: ['flat', 'gable'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['brick', 'metal-panel'] }),
    T({ id: 'rfl-county-building', name: 'County office building (farm town)', character: 'office', cornice: true, fills: RFL('office/high:3,office/medium:1'), floors: [2, 3], floorHeight: 3.8, setbacks: { front: 10, side: 4, rear: 8 }, driveway: 0, minWidth: 20, maxWidth: 30, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'ribbon'], wallMaterials: ['brick', 'limestone'], yardTrees: [1, 3] }),
    T({ id: 'rfl-clinic', name: 'Rural hospital and clinic (farm town)', character: 'office', fills: RFL('office/high:2'), floors: [1, 2], floorHeight: 4.2, setbacks: { front: 16, side: 6, rear: 8 }, driveway: 0, wings: 0.6, minWidth: 30, maxWidth: 44, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['brick', 'concrete'], yardTrees: [1, 3] }),
    // industrial low: the grain farm (the shared farms beside it) and the Quonset shop
    T({ id: 'rfl-grain-farm', name: 'Grain farm with machine shed', character: 'haybarn', inland: true, fills: RFL('industrial/low:4'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 16, maxWidth: 24, minDepth: 12, maxDepth: 16, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel'], wallColors: W('#a9afb3:3,#c9c2b0:2,#8a2f26,#d6d3c8') }),
    T({ id: 'rfl-quonset-shop', name: 'Quonset shop (farm country)', character: 'workshop', roadside: true, fills: RFL('industrial/low:2,industrial/medium:1'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 12, side: 4, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 16, minDepth: 18, maxDepth: 28, roofTypes: ['gambrel'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal'] }),
    // industrial medium and high: the co-op by the tracks, the plants
    T({ id: 'rfl-feed-mill', name: 'Co-op feed mill (farm town)', character: 'factory', fills: RFL('industrial/medium:3'), floors: [2, 3], floorHeight: 5.0, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 6, minWidth: 14, maxWidth: 22, minDepth: 14, maxDepth: 20, roofTypes: ['gable', 'shed'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'rfl-grain-elevator', elevator: true, name: 'Concrete grain elevator (farm town)', character: 'factory', fills: RFL('industrial/medium:2,industrial/high:2'), floors: [1, 1], floorHeight: 22.0, setbacks: { front: 12, side: 6, rear: 8 }, driveway: 6, minWidth: 22, maxWidth: 32, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['concrete'] }),
    T({ id: 'rfl-ethanol-plant', name: 'Ethanol plant (farm country)', character: 'factory', fills: RFL('industrial/high:3'), floors: [2, 3], floorHeight: 7.0, setbacks: { front: 16, side: 10, rear: 12 }, driveway: 8, minWidth: 40, maxWidth: 60, minDepth: 26, maxDepth: 40, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'concrete'], odds: { waterTower: 0.3 } }),
    T({ id: 'rfl-meat-plant', name: 'Meat-packing plant (farm country)', character: 'factory', fills: RFL('industrial/high:2'), floors: [1, 2], floorHeight: 6.0, setbacks: { front: 16, side: 10, rear: 12 }, driveway: 8, minWidth: 50, maxWidth: 80, minDepth: 34, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['small-punched', 'ribbon'], wallMaterials: ['metal-panel', 'concrete'] }),
  );
  also('rural-farmland', [['farm-hay', 'industrial/low:3'], ['farm-orchard', 'industrial/low:1'], ['farm-pumpkins', 'industrial/low:1'], ['farm-berries', 'industrial/low:0.5'], ['ne-country-store', 'industrial/low:2,commercial/low:1'], ['ne-last-stop', 'industrial/low:1'], ['gas-station', 'commercial/low:2'], ['convenience-store', 'commercial/low:1'], ['fast-food', 'commercial/low:1'], ['warehouse', 'industrial/medium:1']]);
  // The other packs' thin zones (PACK_AUDIT): each fills from a type of the same place already
  // built, so every zone of every pack has two types or more.
  also('northeast-colonial', [['cne-captains-mansion', 'residential/estate:1'], ['northeast-colonial-brick-block', 'office/low:1']]);
  also('bos-brick-rows', [['bbr-club-building', 'office/low:1'], ['bbr-laundry-loft', 'industrial/high:1']]);
  also('chi-flats', [['chf-loft-offices', 'office/medium:1']]);
  also('chi-bungalow', [['chb-professional-office', 'office/medium:1']]);
  also('chi-loop', [['chl-river-north-shops', 'commercial/medium:1'], ['chl-chicago-school-office', 'office/low:1']]);
  also('nola-quarter', [['nfq-greek-bank', 'office/low:1'], ['nfq-cooperage', 'industrial/medium:1'], ['nfq-coffee-warehouse', 'industrial/high:1']]);
  also('nola-shotgun', [['nsg-society-hall', 'office/low:1']]);
  also('nola-garden', [['ngd-mansion-offices', 'office/medium:1']]);

  // ---- West Coast, Las Vegas and Honolulu (WEST_PACKS_PLAN.md): two packs a city ----
  // Los Angeles (the flats and boulevards; downtown and Wilshire), San Francisco (the Victorian and
  // Edwardian rows; downtown and SoMa), San Diego (the beach towns under the 30 ft coastal limit;
  // downtown and the Gaslamp), Las Vegas (the Strip and downtown; the valley's tracts) and Honolulu
  // (Waikiki and downtown; the neighbourhoods). Houses and rows at true size, the resorts and big
  // plants at 50-75%. Generic: no real building or business is copied.
  biomes.push(
    {
      // stucco Spanish Revival and Craftsman bungalows on 50 x 150 ft lots, dingbats and courtyard
      // apartments, boulevards of 1920s blocks under the old 150 ft limit, fan palms and jacarandas
      id: 'la-flats', name: 'LA Flats & Boulevards', color: '#e0a060',
      lots: {
        residential: { estate: [30, 50], low: [15, 46], medium: [15, 40], high: [30, 46] },
        commercial: { low: [40, 50], medium: [24, 40], high: [40, 50] },
        office: { low: [15, 40], medium: [24, 40], high: [36, 46] },
        industrial: { low: [30, 46], medium: [50, 70], high: [80, 110] },
      },
      wallColors: W('#f0e6d6:4,#e8d9c0:3,#f4efe6:3,#e8c4b0:2,#d9b99b:2,#c9d8c8,#e8d090,#b8c8d8'),
      wallMaterials: W('stucco:9,wood-siding:2,shingle,brick'),
      [BRICKS]: W('@red-brick:3,@buff-brick:2'),
      roofTypes: W('hip:4,gable:4,flat:3'), roofColors: W('@clay-tile:6,@asphalt:2,#6a6e72'),
      roofMaterials: W('clay-tile:6,asphalt-shingle:3,membrane'),
      windowStyles: W('casement:4,double-hung-1over1:3,arched:2,picture:2'),
      trimColors: W('@white-trim:3,#6b4a35:2,#2f4a3a:2,@dark-trim'),
      treeSpecies: W('fan-palm:5,jacaranda:3,ficus:2,queen-palm:2,eucalyptus,live-oak'),
      backFence: { share: 0.6, styles: [['block-wall', 3], ['picket', 1]] },
      streetLamps: 'cobra',
      centerShare: 0.5,
    },
    {
      // Broadway's Beaux-Arts and Deco blocks stopped at 150 ft, the garment lofts, then the
      // towers since 1957 and the Wilshire condo towers
      id: 'la-downtown', name: 'LA Downtown & Wilshire', color: '#c08a5a',
      lots: {
        residential: { estate: [15, 40], low: [12, 30], medium: [20, 40], high: [36, 50] },
        commercial: { low: [10, 30], medium: [20, 40], high: [40, 50] },
        office: { low: [15, 35], medium: [30, 45], high: [50, 60] },
        industrial: { low: [20, 40], medium: [36, 50], high: [50, 70] },
      },
      wallColors: W('#e2d6bc:3,#d8c8a8:3,#c9bfae:2,#b8a88a:2,#f0e6d6'),
      wallMaterials: W('terra-cotta:3,brick:4,limestone:2,glass:3,concrete:2,stucco:2'),
      [BRICKS]: W('@buff-brick:5,@red-brick:3'),
      roofTypes: W('flat:9,parapet:2'), roofColors: W('@slate:3,#5a5d62:2'),
      roofMaterials: W('membrane:9'),
      windowStyles: W('double-hung-1over1:4,chicago:2,curtain-wall:3,arched'),
      trimColors: W('#2a2d33:3,#c9c5bb:3,#6b4a35'),
      treeSpecies: W('fan-palm:4,ficus:3,jacaranda:2,queen-palm'),
      streetLamps: 'cobra',
    },
    {
      // painted wood rows on 25 x 100 ft lots: Italianate and Queen Anne with angled bays, Stick
      // with square ones, Edwardian flats, the Marina's and the Sunset's stucco over garages
      id: 'sf-rows', name: 'SF Victorian & Edwardian Rows', color: '#b8a0c8',
      transit: { streetcar: 'cable' }, // (its cable cars: view3d TRANSIT_CARS.cable)
      lots: {
        residential: { estate: [12, 30.5], low: [7.6, 30.5], medium: [7.6, 30.5], high: [15, 30.5] },
        commercial: { low: [7.6, 30.5], medium: [7.6, 30.5], high: [15, 30.5] },
        office: { low: [7.6, 30.5], medium: [15, 30.5], high: [23, 30.5] },
        industrial: { low: [7.6, 30.5], medium: [15, 30.5], high: [36, 45] },
      },
      wallColors: W('#f4efe6:3,#e8d090:2,#a8c8d8:2,#c8b0d8:2,#b8d0b0:2,#e8b0a8:2,#d8d0c0:2,#8aa0b8,#e0c8a0'),
      wallMaterials: W('wood-siding:7,shingle:2,stucco:4,brick'),
      [BRICKS]: W('@red-brick:3,@buff-brick:2'),
      roofTypes: W('flat:6,gable:3,hip:2'), roofColors: W('#4f5a66:3,#5a5d62:2,@clay-tile'),
      roofMaterials: W('membrane:5,asphalt-shingle:3,slate'),
      windowStyles: W('double-hung-2over2:5,double-hung-1over1:3,bay:2,picture'),
      trimColors: W('@white-trim:6,#2a2d33:2,#6a3a4a,#3a5a6a,#c9a24a'),
      // (the city's most planted street trees: SF Urban Forest counts)
      treeSpecies: W('brisbane-box:4,london-plane:3,victorian-box:2,nz-christmas-tree:2,ficus:2,red-flowering-gum,ginkgo'),
      // (the front gardens: flax, aeoniums, lavender and hydrangeas in bark or gravel, no lawn, behind
      // an iron railing: garden.js desertYard's coastal mode)
      garden: 'coastal',
      frontFence: { share: 0.5, styles: [['wrought-iron', 5], ['hedge-low', 1]] },
    },
    {
      // SoMa's brick warehouses and lofts, Chinatown's shops under flats, Beaux-Arts office blocks,
      // glass towers and residential towers to ~240 m
      id: 'sf-downtown', name: 'SF Downtown & SoMa', color: '#8a8a9a',
      transit: { streetcar: 'cable' }, // (its cable cars: view3d TRANSIT_CARS.cable)
      lots: {
        residential: { estate: [15, 30], low: [8, 30], medium: [15, 35], high: [35, 45] },
        commercial: { low: [8, 30], medium: [15, 35], high: [35, 50] },
        office: { low: [10, 30], medium: [25, 40], high: [45, 55] },
        industrial: { low: [15, 35], medium: [25, 45], high: [40, 60] },
      },
      wallColors: W('#d8d3c6:3,#c9c4b8:3,#b8b2a4:2,#e2ddd0:2,#a8a39a'),
      wallMaterials: W('brick:4,stone:3,granite:2,glass:3,concrete:2,terra-cotta'),
      [BRICKS]: W('@red-brick:5,@buff-brick:3,@dark-brick'),
      roofTypes: W('flat:9,parapet:2'), roofColors: W('@slate:4,#5a5d62'),
      roofMaterials: W('membrane:9'),
      windowStyles: W('double-hung-1over1:4,chicago:2,curtain-wall:3,arched:2,industrial-grid'),
      trimColors: W('#2a2d33:4,#c9c5bb:3,#3f4a3c'),
      treeSpecies: W('london-plane:4,brisbane-box:3,ficus:2,ginkgo:2,nz-christmas-tree'),
    },
    {
      // the beach towns: cottages, Spanish and Craftsman bungalows and stucco courts, nothing over
      // the 30 ft coastal height limit
      id: 'sd-beach', name: 'San Diego Beach Towns', color: '#e8c890',
      lots: {
        residential: { estate: [20, 40], low: [12, 30.5], medium: [7.6, 30.5], high: [30, 40] },
        commercial: { low: [12, 30], medium: [8, 30], high: [30, 40] },
        office: { low: [12, 30], medium: [15, 30], high: [25, 40] },
        industrial: { low: [15, 30], medium: [25, 40], high: [40, 50] },
      },
      wallColors: W('#f4efe6:4,#e8f0f0:2,#a8d0d8:2,#f0d8a8:2,#e8c4b0:2,#c8d8b8,#d0b898,#8ab0c8'),
      wallMaterials: W('stucco:6,wood-siding:3,shingle:2,board-and-batten'),
      roofTypes: W('gable:4,hip:3,flat:3,shed'), roofColors: W('@clay-tile:3,@asphalt:3,#8a8e92'),
      roofMaterials: W('clay-tile:3,asphalt-shingle:4,standing-seam-metal:2'),
      windowStyles: W('casement:3,picture:3,double-hung-1over1:3,arched'),
      trimColors: W('@white-trim:6,#2f6f73:2,#3a5a6a,#6b4a35'),
      treeSpecies: W('fan-palm:4,queen-palm:3,eucalyptus:2,coconut-palm,ficus'),
      streetLamps: 'cobra',
    },
    {
      // the Gaslamp's Victorian commercial blocks, Little Italy's mid-rises, glass towers kept under
      // ~500 ft by the airport's flight paths, the canneries and the shipyard
      id: 'sd-downtown', name: 'San Diego Downtown & Gaslamp', color: '#d0a070',
      lots: {
        residential: { estate: [10, 30], low: [8, 30], medium: [15, 35], high: [35, 45] },
        commercial: { low: [8, 30], medium: [12, 32], high: [36, 50] },
        office: { low: [10, 30], medium: [25, 40], high: [40, 55] },
        industrial: { low: [20, 40], medium: [36, 50], high: [60, 90] },
      },
      wallColors: W('#e2d6bc:3,#d8c8a8:2,#f0e6d6:2,#c9bfae:2,#e8c4b0'),
      wallMaterials: W('brick:4,stucco:3,glass:4,concrete:2,metal-panel'),
      [BRICKS]: W('@red-brick:5,@buff-brick:2'),
      roofTypes: W('flat:9,parapet:2'), roofColors: W('@slate:3,@clay-tile'),
      roofMaterials: W('membrane:9,clay-tile'),
      windowStyles: W('double-hung-2over2:3,double-hung-1over1:3,curtain-wall:3,arched:2'),
      trimColors: W('#2a2d33:3,@white-trim:2,#6b4a35:2,#2f4a3a'),
      treeSpecies: W('queen-palm:4,fan-palm:3,jacaranda:2,ficus:2,coconut-palm'),
      streetLamps: 'cobra',
    },
    {
      // resort towers on casino podiums (drawn at 50-75%), downtown's casinos, motels, wedding
      // chapels and sign shops, on the desert floor
      id: 'lv-strip', name: 'Las Vegas Strip & Downtown', color: '#d84a8a',
      ground: 'desert', // (view3d GROUND_RAMPS: sand and caliche, not lawn)
      lots: {
        residential: { estate: [24, 40], low: [15, 30], medium: [20, 36], high: [40, 60] },
        commercial: { low: [30, 40], medium: [40, 60], high: [90, 120] },
        office: { low: [20, 35], medium: [35, 50], high: [50, 70] },
        industrial: { low: [25, 40], medium: [40, 60], high: [60, 90] },
      },
      wallColors: W('#f0e6d6:3,#e8d9c0:2,#f4f0ec:3,#d8b8a0:2,#c8a888,#e0c8d8,#b8d0d8'),
      wallMaterials: W('stucco:7,glass:3,concrete:2,metal-panel:2,stone'),
      roofTypes: W('flat:6,hip:3,parapet:2'), roofColors: W('@clay-tile:3,#c9b79c:2,#8a8e92:2'),
      roofMaterials: W('membrane:5,clay-tile:3'),
      windowStyles: W('curtain-wall:3,picture:3,casement:2,storefront:2,double-hung-1over1'),
      trimColors: W('@white-trim:3,@dark-trim:2,#c9a24a:2,#a83a5a'),
      treeSpecies: W('fan-palm:6,palo-verde:2,mesquite:2,queen-palm'),
      garden: 'desert', // (garden.js desertYard: gravel, river rock and desert plants, no lawn beds)
      backFence: { share: 0.8, styles: [['block-wall', 1]] },
      streetLamps: 'cobra',
    },
    {
      // the valley's tracts: one- and two-storey stucco houses under concrete tile, each back yard
      // behind a block wall, garden apartments and power centres on the arterials
      id: 'lv-valley', name: 'Las Vegas Valley', color: '#e0b070',
      ground: 'desert', // (view3d GROUND_RAMPS: sand and caliche, not lawn)
      lots: {
        residential: { estate: [30, 45], low: [15, 30.5], medium: [12, 25], high: [36, 50] },
        commercial: { low: [42, 55], medium: [60, 80], high: [80, 110] },
        office: { low: [30, 40], medium: [50, 60], high: [60, 80] },
        industrial: { low: [30, 50], medium: [60, 80], high: [100, 130] },
      },
      wallColors: W('#e8d9c0:4,#d9b99b:3,#c2b29a:3,#f0e6d6:2,#b8a088,#d8c8b0:2'),
      wallMaterials: W('stucco:9,stone,brick-veneer'),
      roofTypes: W('hip:5,gable:4,flat:2'), roofColors: W('@clay-tile:4,#c9b79c:3,#8a7060:2,#9a8a78'),
      roofMaterials: W('clay-tile:8,asphalt-shingle'),
      windowStyles: W('picture:3,double-hung-1over1:3,casement:2,arched'),
      trimColors: W('@white-trim:4,#6b4a35:2,#c2b29a'),
      treeSpecies: W('fan-palm:4,palo-verde:3,mesquite:3,queen-palm,crape-myrtle'),
      garden: 'desert', // (garden.js desertYard: gravel, river rock and desert plants, no lawn beds)
      backFence: { share: 0.95, styles: [['block-wall', 1]] },
      streetLamps: 'cobra',
      centerShare: 0.5,
    },
    {
      // Waikiki's hotel and condo towers with a lanai on every floor (the 300 ft limit), Hawaiian
      // Regional low-rises under double-pitched hips, downtown's office towers, the harbour
      id: 'hnl-waikiki', name: 'Honolulu Waikiki & Downtown', color: '#40b0b0',
      lots: {
        residential: { estate: [18, 30], low: [15, 30], medium: [20, 35], high: [45, 45] },
        commercial: { low: [12, 30], medium: [20, 35], high: [45, 60] },
        office: { low: [15, 30], medium: [25, 40], high: [40, 50] },
        industrial: { low: [20, 35], medium: [30, 45], high: [45, 60] },
      },
      wallColors: W('#f4f0ec:5,#e8e0d0:3,#d8e8e8:2,#e8d8c0:2,#c8d8c8,#f0d8c8'),
      wallMaterials: W('concrete:5,stucco:5,glass:2,wood-siding'),
      roofTypes: W('flat:6,hip:4'), roofColors: W('#4f5a66:2,#6a5a4a:2,@clay-tile,#8a8e92'),
      roofMaterials: W('membrane:6,asphalt-shingle:2,wood-shake,clay-tile'),
      windowStyles: W('casement:3,picture:3,curtain-wall:2,ribbon:2,double-hung-1over1'),
      trimColors: W('@white-trim:4,#2f6f73:2,#6b4a35:2,@dark-trim'),
      treeSpecies: W('coconut-palm:6,monkeypod:3,plumeria:3,banana,fan-palm'),
      streetLamps: 'cobra',
    },
    {
      // plantation-style single-wall houses up on posts under hip roofs, Hawaiian Regional houses,
      // walk-ups and two-storey shop blocks, coconut palms, monkeypods and plumeria
      id: 'hnl-neighborhoods', name: 'Honolulu Neighbourhoods', color: '#7ab06a',
      lots: {
        residential: { estate: [25, 40], low: [15, 30], medium: [12, 30], high: [30, 40] },
        commercial: { low: [12, 30], medium: [15, 30], high: [36, 45] },
        office: { low: [15, 30], medium: [20, 35], high: [30, 45] },
        industrial: { low: [20, 35], medium: [30, 45], high: [45, 60] },
      },
      wallColors: W('#f4f0ec:3,#d8e8d0:2,#e8e0b0:2,#b8d8e0:2,#f0d0c0:2,#e8e8e0:2,#c8d8b0,#d8c0a8'),
      wallMaterials: W('wood-siding:5,board-and-batten:2,concrete:3,stucco:2'),
      roofTypes: W('hip:7,gable:2,flat'), roofColors: W('@tin:3,#6a5a4a:2,#4f5a66:2,#8a3a2a'),
      roofMaterials: W('standing-seam-metal:4,asphalt-shingle:4,wood-shake'),
      windowStyles: W('casement:4,double-hung-1over1:3,picture:2'),
      trimColors: W('@white-trim:6,#2f4a3a:2,#6b4a35:2'),
      treeSpecies: W('coconut-palm:4,monkeypod:3,plumeria:3,banana:2,fan-palm'),
      streetLamps: 'cobra',
    },
  );
  const LAF = PF('la-flats'), LAD = PF('la-downtown'), SFR = PF('sf-rows'), SFD = PF('sf-downtown'), SDB = PF('sd-beach');
  const SDD = PF('sd-downtown'), LVS = PF('lv-strip'), LVV = PF('lv-valley'), HNW = PF('hnl-waikiki'), HNN = PF('hnl-neighborhoods');
  // a house on its own lot: a driveway down one side, a tree or two
  const WHOUSE = { driveway: 3.2, yardTrees: [0, 2], notch: 0.2 };
  // San Francisco's rows: wall to wall, a short stair up from the sidewalk, no side yards
  const SROW = { rowHouse: true, flush: true, streetWall: true, driveway: 0, yardTrees: [0, 0], notch: 0, setbacks: { front: 2.4, side: 0, rear: 8 }, porchKinds: [['stoop', 1]], odds: { porch: 1, chimney: 0.15, dormers: 0 } };
  // a downtown block: built to the sidewalk
  const WWALL = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 5 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]] };
  // Honolulu's plantation houses: single-wall, up on posts, deep hip roofs
  const PLANT = { piers: [0.5, 0.9], driveway: 3, yardTrees: [1, 2], notch: 0.2, porchKinds: [['full', 1], ['stoop', 1]], odds: { porch: 1, chimney: 0 } };
  const WEST_SHOPS = W('general:3,takeout:2,salon,cleaners,phones,liquor,juice');
  buildingTypes.push(
    // LA Flats & Boulevards
    T(Object.assign({ id: 'laf-spanish-estate', name: 'Spanish Colonial Revival estate (Los Angeles)', grand: true, fills: LAF('residential/estate:3'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 12, side: 4, rear: 12 }, minWidth: 18, maxWidth: 24, minDepth: 14, maxDepth: 18, wings: 0.6, roofTypes: ['hip', 'gable'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], garages: { attached: 0.3, detached: 0.6 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.8, balconies: 0.4 } }, WHOUSE, { porchKinds: [['door', 1], ['full', 1]] })),
    T(Object.assign({ id: 'laf-hillside-modern', name: 'Hillside modern house (Los Angeles)', grand: true, deepEaves: true, fills: LAF('residential/estate:2'), floors: [1, 2], floorHeight: 3.3, setbacks: { front: 10, side: 4, rear: 12 }, minWidth: 16, maxWidth: 24, minDepth: 11, maxDepth: 15, wings: 0.5, roofTypes: ['flat', 'shed'], windowStyles: ['picture'], wallMaterials: ['stucco', 'glass', 'wood-siding'], wallColors: W('#f4f0ec:3,#e8e0d0,#6f6a62'), garages: { attached: 0.9, detached: 0 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.4 } }, WHOUSE, { porchKinds: [['deck', 1]] })),
    T(Object.assign({ id: 'laf-spanish-bungalow', name: 'Spanish Revival bungalow (Los Angeles)', fills: LAF('residential/low:4'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 7.5, side: 1.5, rear: 14 }, minWidth: 10, maxWidth: 12, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'flat', 'hip'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], garages: { attached: 0, detached: 0.9 }, garageBays: [0, 1, 1], odds: { porch: 1, chimney: 0.6 } }, WHOUSE, { porchKinds: [['door', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'laf-craftsman-bungalow', craftsmanPorch: true, name: 'Craftsman bungalow (Los Angeles)', deepEaves: true, fills: LAF('residential/low:3'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 7.5, side: 1.5, rear: 14 }, minWidth: 10, maxWidth: 12, minDepth: 13, maxDepth: 16, roofTypes: ['gable'], roofMaterials: ['asphalt-shingle'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['wood-siding', 'shingle'], wallColors: W('#8a7a5a:2,#6f7a5a:2,#a8906a,#f0e6d6,#7a8a8a'), garages: { attached: 0, detached: 0.9 }, garageBays: [0, 1, 1], odds: { porch: 1, chimney: 0.8 } }, WHOUSE, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'laf-spanish-duplex', name: 'Spanish Revival duplex (Los Angeles)', fills: LAF('residential/medium:2,residential/low:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 1.5, rear: 12 }, minWidth: 10, maxWidth: 12, minDepth: 13, maxDepth: 17, roofTypes: ['hip', 'flat'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], garages: { attached: 0, detached: 0.8 }, garageBays: [0, 2], odds: { porch: 1, chimney: 0.3 } }, WHOUSE, { porchKinds: [['stoop', 1]] })),
    T({ id: 'laf-dingbat', name: 'Stucco dingbat apartments (Los Angeles)', tuckUnder: true, fills: LAF('residential/medium:4,residential/high:1'), floors: [2, 3], floorHeight: 2.9, foundation: 0, setbacks: { front: 5, side: 1, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 13.5, minDepth: 22, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco'], wallColors: W('#f4f0ec:3,#e8d8c8:2,#c8d8e0,#e0c8d0,#d8e0c0'), yardTrees: [0, 1], notch: 0, porchKinds: [['stoop', 1]], odds: { balconies: 0 } }),
    T({ id: 'laf-courtyard-apartments', name: 'Spanish courtyard apartments (Los Angeles)', court: 0.7, fills: LAF('residential/high:3'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 5, side: 2, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 28, minDepth: 26, maxDepth: 34, roofTypes: ['hip', 'gable', 'flat'], roofMaterials: ['clay-tile'], windowStyles: ['casement', 'arched'], wallMaterials: ['stucco'], yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.3 } }),
    T({ id: 'laf-apartment-block', name: 'Stucco apartments over parking (Los Angeles)', fills: LAF('residential/high:2'), floors: [3, 4], floorHeight: 3.0, foundation: 0.6, setbacks: { front: 5, side: 2, rear: 5 }, driveway: 0, minWidth: 24, maxWidth: 28, minDepth: 26, maxDepth: 36, roofTypes: ['flat', 'parapet'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco', 'fiber-cement'], yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.8 } }),
    T({ id: 'laf-mini-mall', name: 'Corner mini-mall round its parking (Los Angeles)', character: 'strip', roadside: true, trades: WEST_SHOPS, unitWidth: 6.5, maxUnits: 6, fills: LAF('commercial/low:3,commercial/medium:1'), minLot: [36, 40], floors: [1, 1], floorHeight: 4.2, setbacks: { front: 18, side: 2, rear: 3 }, maxWidth: 40, maxDepth: 14, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['stucco'], yardTrees: [0, 1] }),
    T({ id: 'laf-coffee-shop', name: 'Mid-century coffee shop under a butterfly roof (Los Angeles)', character: 'restaurant', fills: LAF('commercial/low:2,commercial/medium:1'), minLot: [36, 40], floors: [1, 1], floorHeight: 4.6, setbacks: { front: 16, side: 3, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 12, maxDepth: 16, roofTypes: ['butterfly'], windowStyles: ['picture', 'storefront'], wallMaterials: ['stone', 'stucco', 'glass'], wallColors: W('#e8c46a,#f0e6d6:2,#c87a5a,#7fa8a0'), yardTrees: [0, 1] }),
    T(Object.assign({ id: 'laf-boulevard-block', name: 'Spanish-Deco boulevard block (Los Angeles)', cornice: true, character: 'shop', trades: W('general:2,boutique,books,salon,takeout,cleaners'), unitWidth: 7, fills: LAF('commercial/medium:4,commercial/high:1'), floors: [2, 2], floorHeight: 4.0, minWidth: 14, maxWidth: 24, minDepth: 18, maxDepth: 26, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront', 'arched', 'casement'], wallMaterials: ['stucco', 'terra-cotta', 'brick'] }, WWALL)),
    T(Object.assign({ id: 'laf-department-store', name: 'Deco boulevard department store (Los Angeles)', cornice: true, stepBack: true, tiers: [[0.8, 2]], character: 'shop', trades: W('general'), fills: LAF('commercial/high:3'), floors: [4, 6], floorHeight: 4.2, minWidth: 28, maxWidth: 40, minDepth: 26, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['terra-cotta', 'stucco'], odds: { decoCrown: 0.5 } }, WWALL)),
    T(Object.assign({ id: 'laf-movie-palace', name: 'Boulevard movie palace (Los Angeles)', cornice: true, character: 'hall', fills: LAF('commercial/high:2'), floors: [3, 4], floorHeight: 4.6, minWidth: 26, maxWidth: 36, minDepth: 30, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['stucco', 'terra-cotta'] }, WWALL)),
    T(Object.assign({ id: 'laf-bungalow-office', name: 'Bungalow turned offices (Los Angeles)', character: 'office', fills: LAF('office/low:3'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 7.5, side: 1.5, rear: 10 }, minWidth: 10, maxWidth: 12, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'hip'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'] }, WHOUSE, { porchKinds: [['door', 1]] })),
    T({ id: 'laf-medical-office', name: 'Stucco medical building (Los Angeles)', character: 'office', fills: LAF('office/low:2,office/medium:2'), floors: [2, 3], floorHeight: 3.6, setbacks: { front: 6, side: 2, rear: 8 }, driveway: 0, minWidth: 12, maxWidth: 22, minDepth: 16, maxDepth: 24, roofTypes: ['flat', 'parapet'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['stucco', 'stone'], yardTrees: [0, 1] }),
    T(Object.assign({ id: 'laf-deco-tower', name: 'Deco boulevard office tower (Los Angeles)', cornice: true, stepBack: true, tiers: [[0.6, 2.5], [0.85, 2]], character: 'office', fills: LAF('office/high:3,office/medium:1'), floors: [8, 13], floorHeight: 3.8, minWidth: 20, maxWidth: 32, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'chicago'], wallMaterials: ['terra-cotta', 'stucco'], wallColors: W('#e8e0c8:3,#d8c8a8:2,#c8d0c0'), odds: { decoCrown: 0.9 } }, WWALL)),
    T({ id: 'laf-midcentury-office', name: 'Mid-century office on the boulevard (Los Angeles)', character: 'office', fills: LAF('office/medium:2,office/high:2'), floors: [5, 10], floorHeight: 3.8, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 36, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['glass', 'stone', 'concrete'], yardTrees: [1, 2] }),
    T({ id: 'laf-auto-body', name: 'Stucco auto-body shop (Los Angeles)', character: 'workshop', fills: LAF('industrial/low:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 8, side: 2, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 14, maxDepth: 24, roofTypes: ['flat', 'parapet'], windowStyles: ['industrial-grid'], wallMaterials: ['stucco', 'concrete'] }),
    T({ id: 'laf-bow-truss-warehouse', name: 'Bow-truss warehouse (Los Angeles)', character: 'warehouse', fills: LAF('industrial/low:2,industrial/medium:2'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 0, minWidth: 20, maxWidth: 30, minDepth: 30, maxDepth: 44, roofTypes: ['gable'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['brick', 'stucco'] }),
    T({ id: 'laf-sound-stage', name: 'Studio sound stage (Los Angeles)', character: 'warehouse', fills: LAF('industrial/medium:3,industrial/high:1'), floors: [1, 1], floorHeight: 13.0, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 40, minDepth: 40, maxDepth: 54, roofTypes: ['gable', 'flat'], windowStyles: ['small-punched'], wallMaterials: ['stucco', 'concrete'], wallColors: W('#e8dcc8:3,#d8c8b0:2,#f0e6d6') }),
    T({ id: 'laf-aerospace-plant', name: 'Aerospace assembly plant (Los Angeles)', character: 'factory', fills: LAF('industrial/high:3'), floors: [1, 1], floorHeight: 12.0, setbacks: { front: 12, side: 6, rear: 8 }, driveway: 0, minWidth: 54, maxWidth: 80, minDepth: 50, maxDepth: 80, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['concrete', 'metal-panel'] }),

    // LA Downtown & Wilshire
    T(Object.assign({ id: 'lad-hill-victorian', name: 'Queen Anne mansion on the hill (Los Angeles)', grand: true, turret: 0.6, fills: LAD('residential/estate:3'), floors: [2, 3], floorHeight: 3.4, setbacks: { front: 6, side: 2, rear: 8 }, minWidth: 11, maxWidth: 14, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'hip', 'cross-gable'], roofMaterials: ['asphalt-shingle', 'slate'], windowStyles: ['double-hung-2over2', 'bay'], wallMaterials: ['wood-siding', 'shingle'], wallColors: W('#e8d090,#c8b0d8,#a8c8d8,#f4efe6:2,#b8d0b0'), garages: { attached: 0, detached: 0.3 }, garageBays: [1, 1], odds: { porch: 1, chimney: 0.8 } }, WHOUSE, { porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'lad-apartment-hotel', name: 'Brick apartment hotel (Los Angeles)', cornice: true, fills: LAD('residential/low:3,residential/medium:2,residential/estate:1'), floors: [4, 6], floorHeight: 3.1, minWidth: 11, maxWidth: 18, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], odds: { fireEscape: 0.7 } }, WWALL)),
    T({ id: 'lad-courtyard-apartments', name: 'Spanish courtyard apartments (Wilshire)', court: 0.6, fills: LAD('residential/low:2,residential/medium:2'), floors: [3, 4], floorHeight: 3.0, setbacks: { front: 5, side: 2, rear: 5 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 22, maxDepth: 30, roofTypes: ['hip', 'flat'], roofMaterials: ['clay-tile'], windowStyles: ['casement', 'arched'], wallMaterials: ['stucco'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.4 } }),
    T({ id: 'lad-podium-apartments', name: 'Apartments on a podium (Los Angeles)', fills: LAD('residential/medium:2,residential/high:2'), floors: [6, 7], floorHeight: 3.1, setbacks: { front: 2, side: 0, rear: 4 }, driveway: 0, minWidth: 30, maxWidth: 46, minDepth: 30, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['casement', 'picture'], wallMaterials: ['stucco', 'fiber-cement', 'metal-panel'], wallColors: W('#e8e0d0:2,#6f6a62,#c87a5a,#f4f0ec:2,#a8b0b8'), yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.8 } }),
    T({ id: 'lad-condo-tower', name: 'Wilshire condo tower (Los Angeles)', fills: LAD('residential/high:3'), minLot: [36, 46], floors: [20, 34], floorHeight: 3.2, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 4, minWidth: 26, maxWidth: 36, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'picture'], wallMaterials: ['glass', 'concrete'], yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.8 } }),
    T(Object.assign({ id: 'lad-broadway-shop', name: 'Two-storey Broadway shop block (Los Angeles)', cornice: true, character: 'shop', unitWidth: 7, trades: W('general:3,boutique:2,phones,takeout,cards'), fills: LAD('commercial/low:3,commercial/medium:1'), floors: [2, 3], floorHeight: 4.0, minWidth: 8, maxWidth: 20, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['brick', 'terra-cotta'] }, WWALL)),
    T(Object.assign({ id: 'lad-taqueria', name: 'Taquería in an old storefront (Los Angeles)', character: 'restaurant', fills: LAD('commercial/low:2'), floors: [1, 2], floorHeight: 4.2, minWidth: 8, maxWidth: 14, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['brick', 'stucco'], wallColors: W('#e8c46a,#c87a5a,#7fa8a0,#f0e6d6') }, WWALL)),
    T(Object.assign({ id: 'lad-movie-palace', name: 'Broadway movie palace (Los Angeles)', cornice: true, character: 'hall', fills: LAD('commercial/medium:2,commercial/high:1'), floors: [4, 6], floorHeight: 4.4, minWidth: 18, maxWidth: 30, minDepth: 36, maxDepth: 46, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-1over1'], wallMaterials: ['terra-cotta', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'lad-department-store', name: 'Beaux-Arts department store (Los Angeles)', cornice: true, stoneBase: 1, character: 'shop', trades: W('general'), fills: LAD('commercial/high:3,commercial/medium:1'), floors: [8, 12], floorHeight: 4.0, minWidth: 30, maxWidth: 44, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['chicago', 'double-hung-1over1', 'storefront'], wallMaterials: ['terra-cotta', 'brick'] }, WWALL)),
    T(Object.assign({ id: 'lad-grand-hotel', name: 'Grand hotel of the height-limit era (Los Angeles)', cornice: true, stoneBase: 1, character: 'hotel', fills: LAD('commercial/high:2'), floors: [12, 13], floorHeight: 3.4, minWidth: 30, maxWidth: 44, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['brick', 'terra-cotta'] }, WWALL)),
    T(Object.assign({ id: 'lad-bank-block', name: 'Beaux-Arts banking hall (Los Angeles)', cornice: true, grand: true, character: 'bankhall', fills: LAD('office/low:2,office/medium:1'), floors: [2, 3], floorHeight: 5.0, minWidth: 14, maxWidth: 24, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['limestone', 'granite'] }, WWALL)),
    T(Object.assign({ id: 'lad-garment-loft', name: 'Garment-district loft (Los Angeles)', cornice: true, character: 'office', fills: LAD('office/low:2,industrial/medium:2,industrial/low:1'), floors: [8, 12], floorHeight: 3.9, minWidth: 14, maxWidth: 30, minDepth: 24, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['chicago', 'industrial-grid'], wallMaterials: ['brick', 'concrete'], odds: { fireEscape: 0.5 } }, WWALL)),
    T(Object.assign({ id: 'lad-beaux-arts-office', name: 'Beaux-Arts office block at the 150 ft limit (Los Angeles)', cornice: true, stoneBase: 1, character: 'office', fills: LAD('office/medium:4,office/high:1'), floors: [12, 13], floorHeight: 3.6, minWidth: 22, maxWidth: 36, minDepth: 24, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'chicago'], wallMaterials: ['terra-cotta', 'brick', 'limestone'] }, WWALL)),
    T(Object.assign({ id: 'lad-deco-tower', name: 'Setback Deco tower (Los Angeles)', cornice: true, stepBack: true, tiers: [[0.45, 3], [0.7, 3], [0.88, 2.5]], character: 'office', fills: LAD('office/medium:1,office/high:2'), floors: [14, 28], floorHeight: 3.8, minWidth: 26, maxWidth: 40, minDepth: 26, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['terra-cotta', 'limestone'], odds: { decoCrown: 0.8 } }, WWALL)),
    T({ id: 'lad-glass-tower', name: 'Glass office tower on a plaza (Los Angeles)', character: 'office', minLot: [44, 54], fills: LAD('office/high:4'), floors: [30, 60], floorHeight: 3.9, setbacks: { front: 12, side: 5, rear: 5 }, driveway: 0, minWidth: 30, maxWidth: 44, minDepth: 30, maxDepth: 42, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], stoneBase: 1, yardTrees: [1, 3] }),
    T(Object.assign({ id: 'lad-garage-workshop', name: 'Brick garage and workshop (Los Angeles)', character: 'workshop', fills: LAD('industrial/low:3'), floors: [1, 2], floorHeight: 4.6, minWidth: 12, maxWidth: 24, minDepth: 18, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'lad-produce-market', name: 'Produce market shed (Los Angeles)', character: 'warehouse', fills: LAD('industrial/medium:2,industrial/high:1'), floors: [1, 1], floorHeight: 6.5, setbacks: { front: 4, side: 0, rear: 4 }, minWidth: 30, maxWidth: 44, minDepth: 30, maxDepth: 44, roofTypes: ['flat', 'gable'], windowStyles: ['small-punched'], wallMaterials: ['concrete', 'brick'] }, WWALL)),
    T(Object.assign({ id: 'lad-cold-storage', name: 'Cold-storage block by the tracks (Los Angeles)', character: 'warehouse', fills: LAD('industrial/high:3'), floors: [5, 8], floorHeight: 4.0, minWidth: 30, maxWidth: 50, minDepth: 30, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['brick', 'concrete'] }, WWALL)),

    // SF Victorian & Edwardian Rows
    T(Object.assign({ id: 'sfr-queen-anne-mansion', name: 'Queen Anne mansion (San Francisco)', grand: true, turret: 0.8, bow: 'angled', bowShare: 0.8, foundation: 1.6, fills: SFR('residential/estate:3'), floors: [3, 3], floorHeight: 3.4, minWidth: 9, maxWidth: 12, minDepth: 16, maxDepth: 20, roofTypes: ['gable', 'hip', 'cross-gable'], roofMaterials: ['asphalt-shingle', 'slate'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'shingle'] }, SROW, { rowHouse: false, setbacks: { front: 2.5, side: 0.6, rear: 8 } })),
    T(Object.assign({ id: 'sfr-edwardian-villa', name: 'Edwardian villa (San Francisco)', grand: true, bow: 'round', bowShare: 0.8, cornice: true, foundation: 1.4, fills: SFR('residential/estate:2'), floors: [3, 3], floorHeight: 3.4, minWidth: 9, maxWidth: 12, minDepth: 16, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['double-hung-1over1'], wallMaterials: ['wood-siding', 'shingle', 'stucco'] }, SROW, { setbacks: { front: 2.5, side: 0, rear: 8 } })),
    T(Object.assign({ id: 'sfr-italianate-row', name: 'Italianate row house with a slanted bay (San Francisco)', bow: 'angled', bowShare: 0.9, cornice: true, foundation: 1.8, fills: SFR('residential/low:3,residential/medium:1'), floors: [2, 2], floorHeight: 3.6, minWidth: 6.8, maxWidth: 7.4, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['wood-siding'] }, SROW)),
    T(Object.assign({ id: 'sfr-stick-row', name: 'Stick-style row house with a square bay (San Francisco)', bow: 'square', bowShare: 0.9, cornice: true, foundation: 1.8, fills: SFR('residential/low:2'), floors: [2, 2], floorHeight: 3.5, minWidth: 6.8, maxWidth: 7.4, minDepth: 14, maxDepth: 18, roofTypes: ['flat', 'gable'], windowStyles: ['double-hung-2over2', 'double-hung-1over1'], wallMaterials: ['wood-siding'] }, SROW)),
    T(Object.assign({ id: 'sfr-queen-anne-row', name: 'Queen Anne row house (San Francisco)', bow: 'angled', bowShare: 0.8, turret: 0.25, foundation: 1.8, fills: SFR('residential/low:2,residential/medium:1'), floors: [2, 2], floorHeight: 3.4, minWidth: 6.8, maxWidth: 7.4, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'cross-gable'], roofMaterials: ['asphalt-shingle'], windowStyles: ['double-hung-1over1', 'double-hung-2over2'], wallMaterials: ['wood-siding', 'shingle'] }, SROW)),
    T(Object.assign({ id: 'sfr-sunset-stucco', name: 'Stucco row house over its garage (San Francisco)', bow: ['angled', 'square', 'round'], bowShare: 0.7, foundation: 2.6, fills: SFR('residential/low:2,residential/medium:1'), floors: [1, 2], floorHeight: 3.0, minWidth: 7, maxWidth: 7.6, minDepth: 13, maxDepth: 16, roofTypes: ['flat', 'gable'], roofMaterials: ['clay-tile', 'membrane'], windowStyles: ['picture', 'arched', 'casement'], wallMaterials: ['stucco'], wallColors: W('#f4efe6:3,#e8d8c0,#d8e0e8,#e8d0c8,#e0e8d0') }, SROW, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'sfr-edwardian-flats', name: 'Edwardian flats, one over the other (San Francisco)', bow: ['angled', 'round'], bowShare: 0.9, cornice: true, foundation: 1.2, fills: SFR('residential/medium:4,residential/high:1'), floors: [3, 3], floorHeight: 3.2, minWidth: 7, maxWidth: 7.6, minDepth: 18, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['wood-siding', 'shingle'] }, SROW)),
    T(Object.assign({ id: 'sfr-marina-stucco', name: 'Marina-style stucco flats under tile (San Francisco)', bow: 'round', bowShare: 0.6, foundation: 2.4, fills: SFR('residential/medium:2'), floors: [2, 3], floorHeight: 3.0, minWidth: 7, maxWidth: 7.6, minDepth: 16, maxDepth: 20, roofTypes: ['flat', 'hip'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], wallColors: W('#f4efe6:3,#e8d8c0:2,#f0e0c8') }, SROW, { porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'sfr-corner-apartments', name: 'Edwardian corner apartments (San Francisco)', bow: ['angled', 'round'], bowShare: 0.8, cornice: true, foundation: 0.6, fills: SFR('residential/high:3'), floors: [4, 4], floorHeight: 3.1, minWidth: 13, maxWidth: 14.4, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['wood-siding', 'stucco', 'brick'], }, SROW, { rowHouse: false, porchKinds: [['door', 1]], odds: { porch: 1, chimney: 0, dormers: 0, fireEscape: 0.5 } })),
    T(Object.assign({ id: 'sfr-corner-store', name: 'Corner store under flats (San Francisco)', bow: 'angled', bowShare: 0.6, cornice: true, character: 'shop', trades: WEST_SHOPS, fills: SFR('commercial/low:4,commercial/medium:1'), floors: [2, 3], floorHeight: 3.4, minWidth: 7, maxWidth: 7.6, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'sfr-cafe-row', name: 'Café in a row house front (San Francisco)', cornice: true, character: 'restaurant', fills: SFR('commercial/low:2,commercial/medium:1'), floors: [2, 2], floorHeight: 3.5, minWidth: 7, maxWidth: 7.6, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-2over2'], wallMaterials: ['wood-siding', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'sfr-commercial-block', name: 'Victorian commercial block (San Francisco)', bow: 'angled', bowShare: 0.7, cornice: true, character: 'shop', trades: W('general:2,books,boutique,cleaners,salon,takeout'), unitWidth: 7, fills: SFR('commercial/medium:4,office/low:1'), floors: [2, 3], floorHeight: 3.6, minWidth: 7, maxWidth: 15, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-2over2'], wallMaterials: ['wood-siding', 'brick'] }, WWALL)),
    T(Object.assign({ id: 'sfr-residential-hotel', name: 'Neighbourhood residential hotel (San Francisco)', bow: 'angled', bowShare: 0.6, cornice: true, character: 'hotel', fills: SFR('commercial/high:3'), floors: [4, 5], floorHeight: 3.2, minWidth: 13, maxWidth: 15, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick', 'wood-siding', 'stucco'], odds: { fireEscape: 0.8 } }, WWALL)),
    T(Object.assign({ id: 'sfr-neighbourhood-theater', name: 'Neighbourhood movie theater (San Francisco)', cornice: true, character: 'hall', fills: SFR('commercial/high:1'), floors: [2, 3], floorHeight: 5.0, minWidth: 13, maxWidth: 15, minDepth: 24, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['stucco'] }, WWALL)),
    T(Object.assign({ id: 'sfr-victorian-offices', name: 'Victorian row turned offices (San Francisco)', character: 'office', bow: 'angled', bowShare: 0.8, cornice: true, foundation: 1.6, fills: SFR('office/low:3,office/medium:1'), floors: [2, 2], floorHeight: 3.6, minWidth: 6.8, maxWidth: 7.4, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['double-hung-2over2'], wallMaterials: ['wood-siding'] }, SROW)),
    T(Object.assign({ id: 'sfr-edwardian-office', name: 'Edwardian brick office building (San Francisco)', cornice: true, character: 'office', fills: SFR('office/medium:3,office/high:2'), floors: [3, 4], floorHeight: 3.8, minWidth: 13, maxWidth: 22, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'chicago'], wallMaterials: ['brick'] }, WWALL)),
    T({ id: 'sfr-clinic', name: 'Mid-century clinic building (San Francisco)', character: 'office', fills: SFR('office/high:2'), floors: [4, 5], floorHeight: 3.6, setbacks: { front: 3, side: 1, rear: 5 }, driveway: 0, minWidth: 18, maxWidth: 22, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['stucco', 'concrete'], yardTrees: [0, 1] }),
    T(Object.assign({ id: 'sfr-garage-workshop', name: 'Garage and workshop (San Francisco)', character: 'workshop', fills: SFR('industrial/low:3,industrial/medium:1'), floors: [1, 2], floorHeight: 4.4, minWidth: 7, maxWidth: 14, minDepth: 18, maxDepth: 26, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['wood-siding', 'stucco', 'corrugated-metal'] }, WWALL)),
    T(Object.assign({ id: 'sfr-bakery', name: 'Neighbourhood bakery works (San Francisco)', cornice: true, character: 'workshop', fills: SFR('industrial/low:2'), floors: [2, 2], floorHeight: 4.0, minWidth: 7, maxWidth: 7.6, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['brick', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'sfr-light-industrial', name: 'Brick light-industrial building (San Francisco)', cornice: true, character: 'warehouse', fills: SFR('industrial/medium:3,industrial/high:2'), floors: [2, 3], floorHeight: 4.4, minWidth: 13, maxWidth: 30, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'arched'], wallMaterials: ['brick'] }, WWALL)),
    T(Object.assign({ id: 'sfr-cable-car-barn', name: 'Brick cable-car barn (San Francisco)', carBarn: true, cornice: true, character: 'warehouse', fills: SFR('industrial/high:2'), floors: [2, 2], floorHeight: 5.6, minWidth: 26, maxWidth: 32, minDepth: 30, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['arched'], wallMaterials: ['brick'] }, WWALL)),

    // SF Downtown & SoMa
    T(Object.assign({ id: 'sfd-nob-hill-apartments', name: 'Nob Hill apartment house (San Francisco)', cornice: true, stoneBase: 1, fills: SFD('residential/estate:3,residential/medium:2,residential/high:1'), floors: [10, 14], floorHeight: 3.2, minWidth: 15, maxWidth: 28, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['stone', 'brick', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'sfd-residential-hotel', name: 'Brick residential hotel (San Francisco)', cornice: true, fills: SFD('residential/low:3,residential/medium:1'), floors: [4, 6], floorHeight: 3.1, minWidth: 8, maxWidth: 18, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick'], odds: { fireEscape: 0.9 } }, WWALL)),
    T(Object.assign({ id: 'sfd-live-work-loft', name: 'SoMa live/work lofts (San Francisco)', fills: SFD('residential/medium:2,residential/low:1,industrial/low:1,office/low:1'), floors: [4, 5], floorHeight: 3.6, minWidth: 14, maxWidth: 30, minDepth: 20, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'curtain-wall'], wallMaterials: ['metal-panel', 'concrete', 'stucco'], wallColors: W('#6f6a62:2,#a8b0b8:2,#c87a5a,#e8e0d0:2,#3a3d42') }, WWALL)),
    T(Object.assign({ id: 'sfd-residential-tower', name: 'Glass residential tower (San Francisco)', fills: SFD('residential/high:3'), minLot: [36, 44], floors: [30, 55], floorHeight: 3.1, minWidth: 26, maxWidth: 36, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], odds: { balconies: 0.4 } }, WWALL, { setbacks: { front: 4, side: 3, rear: 5 } })),
    T(Object.assign({ id: 'sfd-chinatown-shop', name: 'Chinatown shop under flats (San Francisco)', cornice: true, character: 'shop', unitWidth: 6, trades: W('general:3,gifts:3,takeout:2,seafood'), fills: SFD('commercial/low:3,commercial/medium:1'), floors: [3, 4], floorHeight: 3.4, minWidth: 8, maxWidth: 14, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['brick', 'painted-brick', 'stucco'], wallColors: W('#e8d8c0:2,#d8a088,#c8d0b0,#f0e6d6'), trimColors: W('#a83a2a:2,#2f6f4a,#c9a24a'), odds: { balconies: 0.6, fireEscape: 0.4 } }, WWALL)),
    T(Object.assign({ id: 'sfd-banquet-restaurant', name: 'Banquet restaurant (San Francisco)', cornice: true, character: 'restaurant', fills: SFD('commercial/low:2,commercial/medium:1'), floors: [2, 3], floorHeight: 3.8, minWidth: 8, maxWidth: 18, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['storefront', 'arched'], wallMaterials: ['brick', 'stucco'], trimColors: W('#a83a2a:2,#2f6f4a,#c9a24a') }, WWALL)),
    T(Object.assign({ id: 'sfd-department-store', name: 'Union-Square-style department store (San Francisco)', cornice: true, stoneBase: 1, character: 'shop', trades: W('general'), fills: SFD('commercial/high:3,commercial/medium:1'), floors: [6, 9], floorHeight: 4.2, minWidth: 30, maxWidth: 46, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['storefront', 'chicago'], wallMaterials: ['granite', 'terra-cotta', 'stone'] }, WWALL)),
    T(Object.assign({ id: 'sfd-hotel-block', name: 'Edwardian hotel (San Francisco)', cornice: true, stoneBase: 1, character: 'hotel', fills: SFD('commercial/medium:2,commercial/high:2'), floors: [8, 12], floorHeight: 3.3, minWidth: 15, maxWidth: 36, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'bay'], wallMaterials: ['brick', 'stone', 'terra-cotta'] }, WWALL)),
    T(Object.assign({ id: 'sfd-loft-office', name: 'Brick loft offices (SoMa)', cornice: true, character: 'office', fills: SFD('office/low:3,office/medium:1'), floors: [3, 5], floorHeight: 4.2, minWidth: 10, maxWidth: 28, minDepth: 20, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }, WWALL)),
    T(Object.assign({ id: 'sfd-beaux-arts-office', name: 'Beaux-Arts office block (San Francisco)', cornice: true, stoneBase: 1, character: 'office', fills: SFD('office/medium:4,office/high:1'), floors: [10, 16], floorHeight: 3.7, minWidth: 22, maxWidth: 36, minDepth: 22, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['chicago', 'double-hung-1over1'], wallMaterials: ['granite', 'terra-cotta', 'stone'] }, WWALL)),
    T(Object.assign({ id: 'sfd-crowned-tower', name: 'Granite tower with a crown (San Francisco)', stepBack: true, tiers: [[0.6, 2.5], [0.8, 2.5], [0.92, 2]], character: 'office', fills: SFD('office/high:2'), minLot: [44, 50], floors: [25, 48], floorHeight: 3.9, minWidth: 30, maxWidth: 42, minDepth: 28, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'ribbon'], wallMaterials: ['granite', 'stone'], odds: { decoCrown: 0.8 } }, WWALL)),
    T({ id: 'sfd-glass-tower', name: 'Glass office tower (San Francisco)', character: 'office', minLot: [44, 50], fills: SFD('office/high:4'), floors: [30, 58], floorHeight: 3.9, setbacks: { front: 6, side: 4, rear: 5 }, driveway: 0, minWidth: 30, maxWidth: 44, minDepth: 30, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], stoneBase: 1, yardTrees: [0, 2] }),
    T(Object.assign({ id: 'sfd-brick-warehouse', name: 'SoMa brick warehouse (San Francisco)', cornice: true, character: 'warehouse', fills: SFD('industrial/medium:4,industrial/low:2'), floors: [3, 5], floorHeight: 4.2, minWidth: 14, maxWidth: 40, minDepth: 22, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'] }, WWALL)),
    T(Object.assign({ id: 'sfd-parking-garage', name: 'Parking garage (San Francisco)', character: 'garage', fills: SFD('industrial/medium:1,industrial/high:1'), floors: [5, 7], floorHeight: 3.1, minWidth: 22, maxWidth: 36, minDepth: 28, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['concrete'] }, WWALL)),
    T(Object.assign({ id: 'sfd-pier-shed', name: 'Waterfront pier shed (San Francisco)', character: 'warehouse', fills: SFD('industrial/high:3'), floors: [1, 2], floorHeight: 7.0, minWidth: 30, maxWidth: 54, minDepth: 36, maxDepth: 54, roofTypes: ['gable', 'flat'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['concrete', 'stucco'], wallColors: W('#e8e0c8:3,#d8d0b8:2') }, WWALL)),

    // San Diego Beach Towns (nothing over the 30 ft coastal limit)
    T(Object.assign({ id: 'sdb-bluff-modern', name: 'Modern house on the bluff (San Diego)', grand: true, deepEaves: true, fills: SDB('residential/estate:3'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 8, side: 2, rear: 10 }, minWidth: 14, maxWidth: 20, minDepth: 12, maxDepth: 18, roofTypes: ['flat', 'shed'], windowStyles: ['picture'], wallMaterials: ['stucco', 'glass', 'wood-siding'], wallColors: W('#f4f0ec:3,#e8e0d0,#8a8e92'), garages: { attached: 0.9, detached: 0 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.3, balconies: 0.6 } }, WHOUSE, { porchKinds: [['deck', 1]] })),
    T(Object.assign({ id: 'sdb-spanish-villa', name: 'Spanish Revival villa (San Diego)', grand: true, fills: SDB('residential/estate:2'), floors: [1, 2], floorHeight: 3.2, setbacks: { front: 8, side: 2.5, rear: 10 }, minWidth: 14, maxWidth: 18, minDepth: 12, maxDepth: 18, wings: 0.6, roofTypes: ['hip', 'gable'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], garages: { attached: 0.4, detached: 0.5 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.8 } }, WHOUSE, { porchKinds: [['door', 1], ['full', 1]] })),
    T(Object.assign({ id: 'sdb-beach-cottage', name: 'Beach cottage (San Diego)', fills: SDB('residential/low:4,residential/medium:1'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 4, side: 1.2, rear: 6 }, minWidth: 7, maxWidth: 10, minDepth: 9, maxDepth: 14, roofTypes: ['gable', 'hip'], roofMaterials: ['asphalt-shingle', 'standing-seam-metal'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['wood-siding', 'shingle', 'board-and-batten'], garages: { attached: 0, detached: 0.3 }, garageBays: [0, 1], odds: { porch: 1, chimney: 0.2 } }, WHOUSE, { porchKinds: [['full', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'sdb-spanish-bungalow', name: 'Spanish Revival bungalow (San Diego)', fills: SDB('residential/low:3'), floors: [1, 1], floorHeight: 3.1, setbacks: { front: 5, side: 1.2, rear: 8 }, minWidth: 9, maxWidth: 10.5, minDepth: 11, maxDepth: 15, roofTypes: ['gable', 'flat', 'hip'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'casement'], wallMaterials: ['stucco'], garages: { attached: 0, detached: 0.6 }, garageBays: [0, 1], odds: { porch: 1, chimney: 0.5 } }, WHOUSE, { porchKinds: [['door', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'sdb-craftsman', craftsmanPorch: true, name: 'Craftsman bungalow (San Diego)', deepEaves: true, fills: SDB('residential/low:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 5, side: 1.2, rear: 8 }, minWidth: 9, maxWidth: 10.5, minDepth: 12, maxDepth: 15, roofTypes: ['gable'], roofMaterials: ['asphalt-shingle'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['wood-siding', 'shingle'], garages: { attached: 0, detached: 0.6 }, garageBays: [0, 1], odds: { porch: 1, chimney: 0.7 } }, WHOUSE, { porchKinds: [['full', 1]] })),
    T({ id: 'sdb-beach-duplex', name: 'Two-storey beach duplex (San Diego)', fills: SDB('residential/medium:4'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 3, side: 0.9, rear: 5 }, driveway: 0, minWidth: 5.6, maxWidth: 5.8, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'shed', 'gable'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco', 'wood-siding'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.7, chimney: 0 } }),
    T({ id: 'sdb-skinny-house', name: 'Skinny three-storey beach house (San Diego)', fills: SDB('residential/medium:2'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 3, side: 0.9, rear: 5 }, driveway: 0, minWidth: 5.6, maxWidth: 5.8, minDepth: 13, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['picture'], wallMaterials: ['stucco', 'wood-siding', 'metal-panel'], wallColors: W('#f4f0ec:3,#8ab0c8,#6f6a62,#e8f0f0'), yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.8, chimney: 0 } }),
    T({ id: 'sdb-stucco-court', name: 'Stucco bungalow court (San Diego)', court: 0.7, fills: SDB('residential/high:3'), floors: [1, 2], floorHeight: 3.0, setbacks: { front: 4, side: 1.5, rear: 5 }, driveway: 0, minWidth: 22, maxWidth: 26, minDepth: 26, maxDepth: 32, roofTypes: ['flat', 'hip'], roofMaterials: ['clay-tile'], windowStyles: ['casement', 'arched'], wallMaterials: ['stucco'], yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]] }),
    T({ id: 'sdb-beach-apartments', name: 'Three-storey beach apartments (San Diego)', fills: SDB('residential/high:2'), floors: [3, 3], floorHeight: 2.95, setbacks: { front: 4, side: 1.5, rear: 5 }, driveway: 0, minWidth: 20, maxWidth: 26, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco', 'wood-siding'], yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 1 } }),
    T({ id: 'sdb-surf-shop', name: 'Surf shop (San Diego)', character: 'shop', trades: W('outfitter:3,general,boutique,takeout'), fills: SDB('commercial/low:4'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 2, side: 0.5, rear: 5 }, driveway: 0, minWidth: 8, maxWidth: 11, minDepth: 12, maxDepth: 18, roofTypes: ['flat', 'gable'], windowStyles: ['storefront'], wallMaterials: ['wood-siding', 'stucco', 'board-and-batten'], wallColors: W('#e8f0f0:2,#6ac0c0,#f0d270,#f08a70,#f4f0ec') }),
    T({ id: 'sdb-taco-stand', name: 'Fish-taco stand (San Diego)', character: 'restaurant', fills: SDB('commercial/low:2,commercial/medium:1'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 3, side: 0.5, rear: 5 }, driveway: 0, minWidth: 7, maxWidth: 10, minDepth: 10, maxDepth: 14, roofTypes: ['flat', 'shed'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'wood-siding'], wallColors: W('#e8c46a,#7fa8a0,#f0e6d6:2,#c98a8a') }),
    T(Object.assign({ id: 'sdb-surf-town-block', name: 'Two-storey surf-town shop block (San Diego)', character: 'shop', trades: W('outfitter:2,general,boutique,takeout,gifts:2,icecream'), unitWidth: 7, fills: SDB('commercial/medium:4,office/low:1'), floors: [2, 2], floorHeight: 3.8, minWidth: 8, maxWidth: 16, minDepth: 14, maxDepth: 22, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront', 'double-hung-1over1'], wallMaterials: ['stucco', 'wood-siding', 'brick'], odds: { balconies: 0.4 } }, WWALL)),
    T({ id: 'sdb-beach-hotel', name: 'Three-storey beach hotel (San Diego)', character: 'hotel', fills: SDB('commercial/high:3'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 4, side: 2, rear: 5 }, driveway: 0, minWidth: 22, maxWidth: 34, minDepth: 16, maxDepth: 24, roofTypes: ['flat', 'hip'], roofMaterials: ['clay-tile', 'membrane'], windowStyles: ['casement', 'arched'], wallMaterials: ['stucco'], yardTrees: [1, 3], odds: { balconies: 1 } }),
    T({ id: 'sdb-motor-inn', name: 'Two-storey motor inn (San Diego)', character: 'hotel', roadside: true, fills: SDB('commercial/high:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 8, side: 2, rear: 4 }, driveway: 4, minWidth: 22, maxWidth: 32, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'hip'], windowStyles: ['picture'], wallMaterials: ['stucco'], wallColors: W('#f4f0ec:2,#e8c46a,#7fa8a0,#e8b0a8'), yardTrees: [1, 2], odds: { balconies: 0.6 } }),
    T(Object.assign({ id: 'sdb-cottage-office', name: 'Beach cottage turned offices (San Diego)', character: 'office', fills: SDB('office/low:3,office/medium:1'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 4, side: 1.2, rear: 6 }, minWidth: 8, maxWidth: 10, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'hip'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['wood-siding', 'shingle', 'stucco'] }, WHOUSE, { porchKinds: [['full', 1], ['door', 1]] })),
    T({ id: 'sdb-stucco-office', name: 'Two-storey stucco office (San Diego)', character: 'office', fills: SDB('office/medium:3,office/high:1'), floors: [2, 2], floorHeight: 3.5, setbacks: { front: 5, side: 2, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 22, minDepth: 12, maxDepth: 20, roofTypes: ['flat', 'hip'], roofMaterials: ['clay-tile', 'membrane'], windowStyles: ['picture', 'arched'], wallMaterials: ['stucco'], yardTrees: [1, 2] }),
    T({ id: 'sdb-medical-office', name: 'Three-storey medical office (San Diego)', character: 'office', fills: SDB('office/high:2'), floors: [3, 3], floorHeight: 3.1, setbacks: { front: 6, side: 3, rear: 6 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['stucco', 'glass'], yardTrees: [1, 2] }),
    T({ id: 'sdb-surfboard-shaper', name: 'Surfboard shaping shop (San Diego)', character: 'workshop', fills: SDB('industrial/low:3'), floors: [1, 1], floorHeight: 4.4, setbacks: { front: 4, side: 1, rear: 4 }, driveway: 0, minWidth: 8, maxWidth: 16, minDepth: 14, maxDepth: 22, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'stucco', 'board-and-batten'] }),
    T({ id: 'sdb-boat-shed', name: 'Boatyard shed (San Diego)', character: 'workshop', fills: SDB('industrial/low:1,industrial/medium:2,industrial/high:1'), floors: [1, 1], floorHeight: 7.5, setbacks: { front: 6, side: 3, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 18, maxDepth: 30, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'metal-panel'] }),
    T({ id: 'sdb-brewery', name: 'Craft brewery in a tilt-up (San Diego)', character: 'warehouse', fills: SDB('industrial/medium:3,industrial/high:2'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 6, side: 3, rear: 4 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 18, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['concrete', 'metal-panel', 'stucco'] }),
    T({ id: 'sdb-marine-supply', name: 'Marine-supply warehouse (San Diego)', character: 'warehouse', fills: SDB('industrial/high:2'), floors: [1, 1], floorHeight: 6.5, setbacks: { front: 8, side: 4, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 34, minDepth: 24, maxDepth: 38, roofTypes: ['flat', 'gable'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'concrete'] }),

    // San Diego Downtown & Gaslamp
    T(Object.assign({ id: 'sdd-victorian-house', name: 'Victorian house (San Diego)', grand: true, turret: 0.4, fills: SDD('residential/estate:3'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 4, side: 1.2, rear: 8 }, minWidth: 8, maxWidth: 12, minDepth: 14, maxDepth: 18, roofTypes: ['gable', 'cross-gable', 'hip'], roofMaterials: ['asphalt-shingle'], windowStyles: ['double-hung-2over2', 'bay'], wallMaterials: ['wood-siding', 'shingle'], wallColors: W('#e8d090,#c8b0d8,#a8c8d8,#f4efe6:2,#b8d0b0,#e8b0a8') }, WHOUSE, { driveway: 0, porchKinds: [['full', 1]] })),
    T(Object.assign({ id: 'sdd-row-townhome', name: 'Modern row townhome (Little Italy)', rowHouse: true, fills: SDD('residential/low:3,residential/estate:1'), floors: [3, 3], floorHeight: 3.1, minWidth: 6, maxWidth: 7.6, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco', 'metal-panel', 'brick'], wallColors: W('#f4f0ec:2,#c87a5a,#6f6a62,#e8d8c0'), odds: { balconies: 0.6 } }, WWALL, { setbacks: { front: 2, side: 0, rear: 6 } })),
    T(Object.assign({ id: 'sdd-brick-walkup', name: 'Gaslamp brick walk-up (San Diego)', cornice: true, fills: SDD('residential/low:2,residential/medium:2'), floors: [3, 4], floorHeight: 3.3, minWidth: 8, maxWidth: 16, minDepth: 16, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-2over2', 'arched'], wallMaterials: ['brick'] }, WWALL)),
    T(Object.assign({ id: 'sdd-mid-rise', name: 'Little Italy mid-rise apartments (San Diego)', fills: SDD('residential/medium:4,residential/high:1'), floors: [5, 7], floorHeight: 3.1, minWidth: 16, maxWidth: 34, minDepth: 22, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['casement', 'picture'], wallMaterials: ['stucco', 'fiber-cement', 'metal-panel'], wallColors: W('#f4f0ec:2,#c87a5a,#e8d8c0,#6f6a62,#d8c8a8'), odds: { balconies: 0.8 } }, WWALL)),
    T({ id: 'sdd-condo-tower', name: 'Glass condo tower (San Diego)', fills: SDD('residential/high:4'), minLot: [36, 44], floors: [24, 40], floorHeight: 3.2, setbacks: { front: 4, side: 3, rear: 5 }, driveway: 0, minWidth: 26, maxWidth: 34, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'concrete'], yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.7 } }),
    T(Object.assign({ id: 'sdd-gaslamp-block', name: 'Gaslamp Victorian commercial block (San Diego)', cornice: true, character: 'shop', trades: W('general:2,boutique:2,gifts,takeout,salon'), unitWidth: 7, fills: SDD('commercial/low:3,commercial/medium:3,office/low:1'), floors: [2, 3], floorHeight: 4.0, minWidth: 8, maxWidth: 24, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-2over2', 'storefront'], wallMaterials: ['brick'], odds: { ironBalcony: 0.2 } }, WWALL)),
    T(Object.assign({ id: 'sdd-cantina', name: 'Cantina in an old brick front (San Diego)', cornice: true, character: 'restaurant', fills: SDD('commercial/low:2,commercial/medium:1'), floors: [2, 2], floorHeight: 4.0, minWidth: 8, maxWidth: 16, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['arched', 'storefront'], wallMaterials: ['brick', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'sdd-gaslamp-hotel', name: 'Victorian hotel (San Diego)', cornice: true, character: 'hotel', fills: SDD('commercial/medium:2,commercial/high:1'), floors: [4, 5], floorHeight: 3.6, minWidth: 14, maxWidth: 30, minDepth: 20, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['brick'] }, WWALL)),
    T({ id: 'sdd-bayfront-hotel', name: 'Bayfront hotel tower (San Diego)', character: 'hotel', fills: SDD('commercial/high:3'), minLot: [40, 50], floors: [20, 36], floorHeight: 3.3, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 4, minWidth: 34, maxWidth: 46, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'concrete'], yardTrees: [1, 3], odds: { balconies: 0.6 } }),
    T(Object.assign({ id: 'sdd-gaslamp-office', name: 'Victorian office building (San Diego)', cornice: true, character: 'office', fills: SDD('office/low:3,office/medium:1'), floors: [3, 4], floorHeight: 3.8, minWidth: 8, maxWidth: 20, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['arched', 'double-hung-2over2'], wallMaterials: ['brick'] }, WWALL)),
    T(Object.assign({ id: 'sdd-revival-office', name: 'Spanish Revival office building (San Diego)', cornice: true, stoneBase: 1, character: 'office', fills: SDD('office/medium:3,office/high:1'), floors: [6, 10], floorHeight: 3.7, minWidth: 22, maxWidth: 34, minDepth: 22, maxDepth: 32, roofTypes: ['flat', 'hip'], roofMaterials: ['clay-tile', 'membrane'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stucco', 'terra-cotta'] }, WWALL)),
    T({ id: 'sdd-glass-office', name: 'Glass office tower (San Diego)', character: 'office', minLot: [40, 50], fills: SDD('office/high:4'), floors: [20, 36], floorHeight: 3.9, setbacks: { front: 8, side: 4, rear: 5 }, driveway: 0, minWidth: 30, maxWidth: 42, minDepth: 28, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], yardTrees: [1, 2] }),
    T({ id: 'sdd-auto-shop', name: 'Stucco auto shop (San Diego)', character: 'workshop', fills: SDD('industrial/low:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 14, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['stucco', 'concrete'] }),
    T({ id: 'sdd-cannery', name: 'Tuna cannery (San Diego)', character: 'factory', fills: SDD('industrial/medium:3,industrial/high:1,industrial/low:1'), floors: [2, 3], floorHeight: 5.0, setbacks: { front: 6, side: 3, rear: 4 }, driveway: 0, minWidth: 24, maxWidth: 40, minDepth: 26, maxDepth: 40, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'corrugated-metal'] }),
    T({ id: 'sdd-shipyard-shed', name: 'Shipyard fabrication shed (San Diego)', character: 'factory', fills: SDD('industrial/high:3'), floors: [1, 1], floorHeight: 18.0, setbacks: { front: 8, side: 6, rear: 6 }, driveway: 0, minWidth: 34, maxWidth: 50, minDepth: 44, maxDepth: 70, roofTypes: ['gable'], windowStyles: ['ribbon'], wallMaterials: ['metal-panel', 'corrugated-metal'] }),
    T({ id: 'sdd-aerospace-plant', name: 'Aircraft parts plant (San Diego)', character: 'factory', fills: SDD('industrial/high:2,industrial/medium:1'), floors: [1, 2], floorHeight: 8.0, setbacks: { front: 10, side: 5, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 50, minDepth: 30, maxDepth: 56, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['concrete', 'metal-panel'] }),

    // Las Vegas Strip & Downtown (the resorts at GTA scale: 50-75% of true size)
    T(Object.assign({ id: 'lvs-desert-ranch', name: 'Mid-century desert ranch estate (Las Vegas)', grand: true, deepEaves: true, fills: LVS('residential/estate:3'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 10, side: 4, rear: 10 }, minWidth: 18, maxWidth: 26, minDepth: 13, maxDepth: 18, wings: 0.7, roofTypes: ['flat', 'hip'], roofMaterials: ['membrane', 'clay-tile'], windowStyles: ['picture'], wallMaterials: ['stucco', 'stone'], garages: { attached: 0.9, detached: 0 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.6 } }, WHOUSE, { porchKinds: [['door', 1], ['deck', 1]] })),
    T(Object.assign({ id: 'lvs-desert-modern', name: 'Desert modern house (Las Vegas)', grand: true, deepEaves: true, fills: LVS('residential/estate:2'), floors: [1, 2], floorHeight: 3.3, setbacks: { front: 10, side: 4, rear: 10 }, minWidth: 16, maxWidth: 22, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'butterfly'], windowStyles: ['picture'], wallMaterials: ['stucco', 'stone', 'glass'], garages: { attached: 0.9, detached: 0 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0.3 } }, WHOUSE, { porchKinds: [['deck', 1]] })),
    T(Object.assign({ id: 'lvs-block-ranch', name: 'Block ranch house (Las Vegas)', fills: LVS('residential/low:4'), floors: [1, 1], floorHeight: 2.9, setbacks: { front: 7, side: 1.8, rear: 9 }, minWidth: 11, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['hip', 'gable', 'flat'], roofMaterials: ['asphalt-shingle', 'clay-tile'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['stucco', 'painted-brick'], garages: { attached: 0.6, detached: 0 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0.2 } }, WHOUSE, { porchKinds: [['stoop', 1], ['door', 1]] })),
    T(Object.assign({ id: 'lvs-duplex', name: 'Stucco duplex (Las Vegas)', semi: true, fills: LVS('residential/low:2,residential/medium:1'), floors: [1, 1], floorHeight: 2.9, setbacks: { front: 6, side: 1.8, rear: 8 }, minWidth: 10, maxWidth: 12, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'flat'], windowStyles: ['picture'], wallMaterials: ['stucco'], garages: { attached: 0.3, detached: 0 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0 } }, WHOUSE, { porchKinds: [['door', 1]] })),
    T({ id: 'lvs-fourplex', name: 'Two-storey stucco fourplex (Las Vegas)', fills: LVS('residential/medium:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 2, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 18, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco'], yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.5 } }),
    T({ id: 'lvs-motel-apartments', name: 'Motel turned weekly apartments (Las Vegas)', character: 'hotel', fills: LVS('residential/medium:2,commercial/low:1'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 8, side: 2, rear: 4 }, driveway: 4, minWidth: 18, maxWidth: 30, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['picture'], wallMaterials: ['stucco', 'painted-brick'], wallColors: W('#f4f0ec:2,#e8c46a,#7fa8a0,#e8b0a8,#b8d0d8'), yardTrees: [0, 1], odds: { balconies: 0.6 } }),
    T({ id: 'lvs-condo-tower', name: 'High-rise condo tower (Las Vegas)', fills: LVS('residential/high:3'), minLot: [40, 50], floors: [20, 36], floorHeight: 3.2, setbacks: { front: 12, side: 5, rear: 8 }, driveway: 4, minWidth: 28, maxWidth: 38, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'concrete'], yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.6 } }),
    T({ id: 'lvs-garden-apartments', name: 'Three-storey garden apartments (Las Vegas)', fills: LVS('residential/high:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 0, minWidth: 28, maxWidth: 40, minDepth: 16, maxDepth: 22, roofTypes: ['hip', 'flat'], roofMaterials: ['clay-tile'], windowStyles: ['picture', 'casement'], wallMaterials: ['stucco'], yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.8 } }),
    T({ id: 'lvs-wedding-chapel', name: 'Wedding chapel (Las Vegas)', character: 'hall', parking: true, fills: LVS('commercial/low:3,commercial/medium:1'), floors: [1, 1], floorHeight: 4.8, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 0, minWidth: 10, maxWidth: 14, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], windowStyles: ['arched'], wallMaterials: ['stucco', 'wood-siding'], wallColors: W('#f4f0ec:4,#f0e0e8,#e8f0f8'), yardTrees: [1, 2] }),
    T({ id: 'lvs-motel', name: 'Two-storey motel with a big sign (Las Vegas)', character: 'hotel', roadside: true, fills: LVS('commercial/low:3,commercial/medium:1'), minLot: [30, 40], floors: [2, 2], floorHeight: 3.0, setbacks: { front: 12, side: 3, rear: 4 }, driveway: 4, minWidth: 20, maxWidth: 32, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['picture'], wallMaterials: ['stucco'], wallColors: W('#f4f0ec:2,#e8c46a,#7fa8a0,#e8b0a8,#b8d0d8,#d84a8a'), yardTrees: [0, 2], odds: { balconies: 0.7 } }),
    T(Object.assign({ id: 'lvs-downtown-casino', name: 'Downtown casino block (Las Vegas)', cornice: true, character: 'hotel', fills: LVS('commercial/medium:3,commercial/high:1'), floors: [3, 6], floorHeight: 4.0, minWidth: 20, maxWidth: 44, minDepth: 26, maxDepth: 44, roofTypes: ['flat'], windowStyles: ['storefront', 'picture'], wallMaterials: ['stucco', 'metal-panel', 'glass'], wallColors: W('#f4f0ec:2,#e8c46a,#d84a8a,#4a8ad8,#c9a24a') }, WWALL)),
    T(Object.assign({ id: 'lvs-pawn-shop', name: 'Pawn and bail-bond shop (Las Vegas)', character: 'shop', trades: W('general:2,phones,cards,liquor'), fills: LVS('commercial/medium:2,commercial/low:1'), floors: [1, 1], floorHeight: 4.4, minWidth: 10, maxWidth: 16, minDepth: 14, maxDepth: 18, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'painted-brick'] }, WWALL, { setbacks: { front: 8, side: 1, rear: 4 } })),
    T({ id: 'lvs-resort-tower', name: 'Resort hotel tower over its casino (Las Vegas)', character: 'hotel', fills: LVS('commercial/high:4'), minLot: [80, 100], floors: [24, 38], floorHeight: 3.2, setbacks: { front: 24, side: 10, rear: 12 }, driveway: 6, wings: 0.8, minWidth: 44, maxWidth: 64, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'stucco'], wallColors: W('#f4f0ec:2,#e8d8b8:2,#c9a24a,#d8c8a8,#b8c8d8'), yardTrees: [3, 6] }),
    T({ id: 'lvs-casino-podium', name: 'Casino and showroom podium (Las Vegas)', character: 'hall', parking: true, fills: LVS('commercial/high:2'), minLot: [80, 100], floors: [2, 3], floorHeight: 6.0, setbacks: { front: 26, side: 8, rear: 10 }, driveway: 6, minWidth: 60, maxWidth: 90, minDepth: 44, maxDepth: 70, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'metal-panel', 'stone'], yardTrees: [2, 5] }),
    T({ id: 'lvs-stucco-office', name: 'Stucco office (Las Vegas)', character: 'office', fills: LVS('office/low:3,office/medium:1'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 12, maxDepth: 20, roofTypes: ['flat', 'hip'], roofMaterials: ['clay-tile', 'membrane'], windowStyles: ['picture'], wallMaterials: ['stucco'], yardTrees: [1, 2] }),
    T({ id: 'lvs-law-office', name: 'Mid-century law office (Las Vegas)', character: 'office', deepEaves: true, fills: LVS('office/low:2'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 8, side: 3, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['picture'], wallMaterials: ['stone', 'stucco'], yardTrees: [1, 2] }),
    T({ id: 'lvs-office-block', name: 'Mid-rise office block (Las Vegas)', character: 'office', fills: LVS('office/medium:3,office/high:1'), floors: [3, 6], floorHeight: 3.8, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 0, minWidth: 24, maxWidth: 36, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['stucco', 'glass', 'concrete'], yardTrees: [1, 2] }),
    T({ id: 'lvs-glass-office', name: 'Glass office tower (Las Vegas)', character: 'office', minLot: [44, 54], fills: LVS('office/high:3'), floors: [12, 20], floorHeight: 3.9, setbacks: { front: 12, side: 5, rear: 6 }, driveway: 0, minWidth: 28, maxWidth: 40, minDepth: 24, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], yardTrees: [1, 3] }),
    T({ id: 'lvs-sign-shop', name: 'Sign fabrication shop (Las Vegas)', character: 'workshop', fills: LVS('industrial/low:3,industrial/medium:1'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 8, side: 3, rear: 4 }, driveway: 0, minWidth: 16, maxWidth: 28, minDepth: 18, maxDepth: 30, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'corrugated-metal', 'stucco'] }),
    T({ id: 'lvs-tilt-up', name: 'Tilt-up warehouse (Las Vegas)', character: 'warehouse', fills: LVS('industrial/medium:3,industrial/high:2'), floors: [1, 1], floorHeight: 9.0, setbacks: { front: 10, side: 4, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 50, minDepth: 30, maxDepth: 50, roofTypes: ['flat', 'parapet'], windowStyles: ['small-punched'], wallMaterials: ['concrete'], wallColors: W('#e8d9c0:3,#d9c8b0:2,#c2b29a') }),
    T({ id: 'lvs-resort-laundry', name: 'Resort laundry plant (Las Vegas)', character: 'factory', fills: LVS('industrial/high:2'), floors: [1, 2], floorHeight: 6.5, setbacks: { front: 10, side: 5, rear: 6 }, driveway: 0, minWidth: 30, maxWidth: 50, minDepth: 30, maxDepth: 50, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'metal-panel'] }),

    // Las Vegas Valley
    T(Object.assign({ id: 'lvv-mediterranean-estate', name: 'Mediterranean estate behind a gate (Las Vegas)', grand: true, fills: LVV('residential/estate:3'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 12, side: 5, rear: 12 }, minWidth: 18, maxWidth: 26, minDepth: 14, maxDepth: 20, wings: 0.6, roofTypes: ['hip'], roofMaterials: ['clay-tile'], windowStyles: ['arched', 'picture'], wallMaterials: ['stucco', 'stone'], garages: { attached: 1, detached: 0 }, garageBays: [0, 0, 1, 2], odds: { porch: 1, chimney: 0.5, balconies: 0.5 } }, WHOUSE, { porchKinds: [['full', 1], ['door', 1]] })),
    T(Object.assign({ id: 'lvv-tile-ranch', name: 'Stucco tract ranch under concrete tile (Las Vegas)', fills: LVV('residential/low:4'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 6, side: 1.5, rear: 7 }, minWidth: 11.5, maxWidth: 14, minDepth: 12, maxDepth: 15, roofTypes: ['hip', 'gable'], roofMaterials: ['clay-tile'], windowStyles: ['picture', 'double-hung-1over1', 'arched'], wallMaterials: ['stucco'], garages: { attached: 1, detached: 0 }, garageBays: [0, 3, 1], odds: { porch: 1, chimney: 0.1 } }, WHOUSE, { porchKinds: [['door', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'lvv-two-storey-tract', name: 'Two-storey stucco tract house (Las Vegas)', fills: LVV('residential/low:3,residential/estate:1'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 1.5, rear: 7 }, minWidth: 11, maxWidth: 13.5, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'gable'], roofMaterials: ['clay-tile'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['stucco'], garages: { attached: 1, detached: 0 }, garageBays: [0, 3, 1], odds: { porch: 1, chimney: 0.1 } }, WHOUSE, { porchKinds: [['door', 2], ['stoop', 1]] })),
    T(Object.assign({ id: 'lvv-patio-home', name: 'Patio home on a small lot (Las Vegas)', fills: LVV('residential/medium:3'), floors: [1, 2], floorHeight: 2.9, setbacks: { front: 5, side: 1.2, rear: 5 }, minWidth: 9, maxWidth: 9.5, minDepth: 12, maxDepth: 15, roofTypes: ['hip', 'gable'], roofMaterials: ['clay-tile'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['stucco'], garages: { attached: 1, detached: 0 }, garageBays: [1, 3, 0], odds: { porch: 1, chimney: 0 } }, WHOUSE, { notch: 0, porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'lvv-townhome', name: 'Stucco townhome row (Las Vegas)', rowHouse: true, fills: LVV('residential/medium:2'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 0, rear: 5 }, minWidth: 6.5, maxWidth: 8, minDepth: 12, maxDepth: 15, roofTypes: ['hip', 'gable'], roofMaterials: ['clay-tile'], windowStyles: ['picture'], wallMaterials: ['stucco'], garages: { attached: 1, detached: 0 }, garageBays: [0, 1], odds: { porch: 1, chimney: 0 } }, WHOUSE, { driveway: 0, notch: 0, porchKinds: [['door', 1]] })),
    T({ id: 'lvv-garden-apartments', name: 'Garden-apartment complex (Las Vegas)', character: 'apartments', spread: 'complex', fills: LVV('residential/high:3'), floors: [2, 3], floorHeight: 3.0, setbacks: { front: 14, side: 6, rear: 10 }, driveway: 0, minWidth: 15, maxWidth: 19, minDepth: 10, maxDepth: 12, roofTypes: ['hip', 'gable'], roofMaterials: ['clay-tile'], windowStyles: ['picture', 'double-hung-1over1'], wallMaterials: ['stucco'], yardTrees: [0, 0], odds: { porch: 0, chimney: 0, dormers: 0, balconies: 0.7 } }),
    T({ id: 'lvv-strip-center', name: 'Stucco strip center (Las Vegas)', character: 'strip', roadside: true, trades: W('general:2,takeout:2,salon,phones,cleaners,tax'), unitWidth: 8, maxUnits: 8, fills: LVV('commercial/low:2,commercial/medium:2'), minLot: [40, 50], floors: [1, 1], floorHeight: 4.6, setbacks: { front: 22, side: 2, rear: 3 }, maxWidth: 64, maxDepth: 17, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['stucco'], yardTrees: [0, 1] }),
    T({ id: 'lvv-locals-casino', name: 'Neighbourhood casino (Las Vegas)', character: 'hall', parking: true, fills: LVV('commercial/medium:2,commercial/high:1'), floors: [1, 2], floorHeight: 6.0, setbacks: { front: 26, side: 8, rear: 8 }, driveway: 0, minWidth: 40, maxWidth: 60, minDepth: 30, maxDepth: 44, roofTypes: ['flat', 'parapet'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'stone'], yardTrees: [1, 3] }),
    T({ id: 'lvv-power-center-box', name: 'Power-center big box (Las Vegas)', character: 'bigbox', fills: LVV('commercial/high:3'), minLot: [70, 90], floors: [1, 1], floorHeight: 7.5, setbacks: { front: 30, side: 6, rear: 8 }, driveway: 0, minWidth: 44, maxWidth: 60, minDepth: 36, maxDepth: 50, roofTypes: ['parapet', 'flat'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'concrete'] }),
    T({ id: 'lvv-medical-office', name: 'Stucco medical office (Las Vegas)', character: 'office', fills: LVV('office/low:3,office/medium:1'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 10, side: 3, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 24, minDepth: 12, maxDepth: 18, roofTypes: ['hip', 'flat'], roofMaterials: ['clay-tile', 'membrane'], windowStyles: ['picture'], wallMaterials: ['stucco', 'stone'], yardTrees: [1, 2] }),
    T({ id: 'lvv-call-center', name: 'Tilt-up office building (Las Vegas)', character: 'office', fills: LVV('office/medium:2,office/high:2'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 18, side: 8, rear: 10 }, driveway: 0, minWidth: 30, maxWidth: 46, minDepth: 20, maxDepth: 28, roofTypes: ['flat', 'parapet'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['concrete', 'stucco', 'glass'], yardTrees: [1, 3] }),
    T({ id: 'lvv-self-storage', name: 'Self-storage rows (Las Vegas)', character: 'workshop', fills: LVV('industrial/low:3'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 3, rear: 3 }, driveway: 0, minWidth: 20, maxWidth: 40, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'gable'], windowStyles: ['small-punched'], wallMaterials: ['stucco', 'metal-panel'] }),
    T({ id: 'lvv-tilt-up', name: 'Tilt-up warehouse (Las Vegas Valley)', character: 'warehouse', fills: LVV('industrial/medium:3,industrial/high:1'), floors: [1, 1], floorHeight: 9.0, setbacks: { front: 12, side: 5, rear: 6 }, driveway: 0, minWidth: 34, maxWidth: 60, minDepth: 30, maxDepth: 56, roofTypes: ['flat', 'parapet'], windowStyles: ['small-punched'], wallMaterials: ['concrete'], wallColors: W('#e8d9c0:3,#d9c8b0:2,#c2b29a') }),

    // Honolulu Waikiki & Downtown
    T(Object.assign({ id: 'hnw-regional-house', name: 'Hawaiian Regional house (Honolulu)', grand: true, deepEaves: true, fills: HNW('residential/estate:3'), floors: [1, 2], floorHeight: 3.3, setbacks: { front: 6, side: 2, rear: 8 }, minWidth: 12, maxWidth: 16, minDepth: 12, maxDepth: 16, wings: 0.5, roofTypes: ['hip'], roofMaterials: ['wood-shake', 'asphalt-shingle'], windowStyles: ['casement', 'picture'], wallMaterials: ['wood-siding', 'stucco'], garages: { attached: 0.5, detached: 0.2 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0 } }, WHOUSE, { porchKinds: [['full', 1], ['deck', 1]] })),
    T(Object.assign({ id: 'hnw-beach-cottage', name: 'Old Waikiki cottage on posts (Honolulu)', fills: HNW('residential/estate:1,residential/low:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 4, side: 1.5, rear: 6 }, minWidth: 8, maxWidth: 11, minDepth: 9, maxDepth: 13, roofTypes: ['hip'], roofMaterials: ['standing-seam-metal', 'asphalt-shingle'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'board-and-batten'] }, PLANT)),
    T({ id: 'hnw-walkup', name: 'Three-storey walk-up with open stairs (Honolulu)', fills: HNW('residential/low:3,residential/medium:2'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 4, side: 1.5, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 18, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['casement', 'picture'], wallMaterials: ['concrete', 'stucco'], wallColors: W('#f4f0ec:3,#e8e0d0,#d8e8e8,#e8d8c0'), yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.6 } }),
    T({ id: 'hnw-low-rise-condo', name: 'Concrete low-rise condo with lanai (Honolulu)', fills: HNW('residential/medium:3,residential/high:1'), floors: [6, 8], floorHeight: 2.9, setbacks: { front: 5, side: 2, rear: 5 }, driveway: 0, minWidth: 16, maxWidth: 30, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['picture', 'casement'], wallMaterials: ['concrete', 'stucco'], yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 1 } }),
    T({ id: 'hnw-condo-tower', name: 'Condo tower with a lanai on every floor (Honolulu)', fills: HNW('residential/high:4'), minLot: [40, 44], floors: [22, 36], floorHeight: 3.0, setbacks: { front: 6, side: 4, rear: 6 }, driveway: 0, minWidth: 26, maxWidth: 36, minDepth: 18, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['picture', 'curtain-wall'], wallMaterials: ['concrete', 'stucco', 'glass'], wallColors: W('#f4f0ec:4,#e8e0d0:2,#d8e0e0'), yardTrees: [1, 3], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 1 } }),
    T({ id: 'hnw-plate-lunch', name: 'Plate-lunch counter (Honolulu)', character: 'restaurant', fills: HNW('commercial/low:3'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 3, side: 0.5, rear: 4 }, driveway: 0, minWidth: 8, maxWidth: 12, minDepth: 10, maxDepth: 16, roofTypes: ['flat', 'hip'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'wood-siding'], wallColors: W('#f4f0ec:2,#e8c46a,#7fa8a0,#e8b0a8') }),
    T(Object.assign({ id: 'hnw-sundries-store', name: 'Sundries store under a hotel (Honolulu)', character: 'shop', trades: W('general:3,gifts:3,icecream'), fills: HNW('commercial/low:2,commercial/medium:1'), floors: [2, 3], floorHeight: 3.6, minWidth: 8, maxWidth: 12, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['storefront', 'picture'], wallMaterials: ['concrete', 'stucco'], odds: { balconies: 0.6 } }, WWALL)),
    T(Object.assign({ id: 'hnw-shopping-arcade', name: 'Open-air shopping arcade (Honolulu)', deepEaves: true, character: 'shop', trades: W('gifts:3,boutique:2,general,takeout,icecream'), unitWidth: 7, fills: HNW('commercial/medium:3,office/low:1'), floors: [2, 3], floorHeight: 3.8, minWidth: 16, maxWidth: 32, minDepth: 18, maxDepth: 30, roofTypes: ['hip', 'flat'], roofMaterials: ['wood-shake', 'membrane'], windowStyles: ['storefront', 'picture'], wallMaterials: ['stucco', 'concrete', 'wood-siding'] }, WWALL, { setbacks: { front: 3, side: 0, rear: 5 } })),
    T({ id: 'hnw-boutique-hotel', name: 'Mid-rise hotel with lanai (Honolulu)', character: 'hotel', fills: HNW('commercial/medium:2,commercial/high:1'), floors: [6, 10], floorHeight: 3.0, setbacks: { front: 4, side: 2, rear: 5 }, driveway: 0, minWidth: 18, maxWidth: 30, minDepth: 16, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['picture', 'casement'], wallMaterials: ['concrete', 'stucco'], yardTrees: [1, 2], odds: { balconies: 1 } }),
    T({ id: 'hnw-hotel-tower', name: 'Beachfront hotel tower (Honolulu)', character: 'hotel', fills: HNW('commercial/high:4'), minLot: [44, 50], floors: [22, 36], floorHeight: 3.1, setbacks: { front: 10, side: 5, rear: 6 }, driveway: 4, wings: 0.5, minWidth: 34, maxWidth: 50, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['picture', 'curtain-wall'], wallMaterials: ['concrete', 'stucco', 'glass'], wallColors: W('#f4f0ec:4,#f0e0d0:2,#e8d8c8,#d8e8e8'), yardTrees: [2, 4], odds: { balconies: 1 } }),
    T({ id: 'hnw-regional-office', name: 'Hawaiian Regional office under a hip roof (Honolulu)', character: 'office', deepEaves: true, fills: HNW('office/low:3,office/medium:1'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 5, side: 2, rear: 6 }, driveway: 0, minWidth: 12, maxWidth: 24, minDepth: 12, maxDepth: 20, roofTypes: ['hip'], roofMaterials: ['wood-shake', 'clay-tile'], windowStyles: ['casement', 'picture'], wallMaterials: ['stucco', 'concrete'], yardTrees: [1, 2] }),
    T(Object.assign({ id: 'hnw-midcentury-office', name: 'Mid-century office with sun screens (Honolulu)', character: 'office', fills: HNW('office/medium:3,office/high:1'), floors: [5, 10], floorHeight: 3.7, minWidth: 18, maxWidth: 34, minDepth: 18, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete'] }, WWALL)),
    T({ id: 'hnw-office-tower', name: 'Downtown office tower (Honolulu)', character: 'office', minLot: [36, 44], fills: HNW('office/high:4'), floors: [18, 30], floorHeight: 3.8, setbacks: { front: 8, side: 4, rear: 5 }, driveway: 0, minWidth: 26, maxWidth: 38, minDepth: 24, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'concrete'], yardTrees: [1, 2] }),
    T({ id: 'hnw-auto-shop', name: 'Auto shop (Honolulu)', character: 'workshop', fills: HNW('industrial/low:3'), floors: [1, 1], floorHeight: 4.8, setbacks: { front: 5, side: 1.5, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 22, minDepth: 14, maxDepth: 24, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'corrugated-metal'] }),
    T({ id: 'hnw-hotel-laundry', name: 'Hotel laundry and supply (Honolulu)', character: 'workshop', fills: HNW('industrial/low:1,industrial/medium:2'), floors: [1, 2], floorHeight: 5.0, setbacks: { front: 5, side: 2, rear: 4 }, driveway: 0, minWidth: 16, maxWidth: 30, minDepth: 18, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete'] }),
    T({ id: 'hnw-harbor-warehouse', name: 'Harbour warehouse (Honolulu)', character: 'warehouse', fills: HNW('industrial/medium:3,industrial/high:2'), floors: [1, 1], floorHeight: 7.5, setbacks: { front: 6, side: 3, rear: 4 }, driveway: 0, minWidth: 22, maxWidth: 40, minDepth: 24, maxDepth: 44, roofTypes: ['gable', 'flat'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete'] }),
    T({ id: 'hnw-cannery', name: 'Fruit cannery (Honolulu)', character: 'factory', fills: HNW('industrial/high:3'), floors: [2, 3], floorHeight: 5.0, setbacks: { front: 6, side: 4, rear: 5 }, driveway: 0, minWidth: 28, maxWidth: 44, minDepth: 28, maxDepth: 44, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'corrugated-metal'] }),

    // Honolulu Neighbourhoods
    T(Object.assign({ id: 'hnn-regional-estate', name: 'Hawaiian Regional estate (Honolulu)', grand: true, deepEaves: true, fills: HNN('residential/estate:3'), floors: [1, 2], floorHeight: 3.4, setbacks: { front: 8, side: 3, rear: 10 }, minWidth: 16, maxWidth: 22, minDepth: 13, maxDepth: 18, wings: 0.6, roofTypes: ['hip'], roofMaterials: ['wood-shake', 'asphalt-shingle'], windowStyles: ['casement', 'picture', 'french-door'], wallMaterials: ['wood-siding', 'stucco', 'stone'], garages: { attached: 0.6, detached: 0.2 }, garageBays: [0, 1, 2], odds: { porch: 1, chimney: 0 } }, WHOUSE, { porchKinds: [['full', 1], ['deck', 1]] })),
    T(Object.assign({ id: 'hnn-plantation-manager-house', name: 'Plantation manager\'s house (Honolulu)', grand: true, fills: HNN('residential/estate:2'), floors: [1, 2], floorHeight: 3.4, setbacks: { front: 8, side: 3, rear: 10 }, minWidth: 14, maxWidth: 18, minDepth: 12, maxDepth: 16, roofTypes: ['hip'], roofMaterials: ['standing-seam-metal', 'wood-shake'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['wood-siding'], wallColors: W('#f4f0ec:3,#e8e0b0,#d8e8d0') }, PLANT, { porchKinds: [['full', 1]], yardTrees: [2, 3] })),
    T(Object.assign({ id: 'hnn-plantation-cottage', name: 'Plantation-style single-wall house on posts (Honolulu)', fills: HNN('residential/low:5,residential/medium:1'), floors: [1, 1], floorHeight: 2.9, setbacks: { front: 5, side: 1.5, rear: 8 }, minWidth: 8, maxWidth: 11, minDepth: 9, maxDepth: 13, roofTypes: ['hip', 'gable'], roofMaterials: ['standing-seam-metal', 'asphalt-shingle'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'board-and-batten'] }, PLANT)),
    T(Object.assign({ id: 'hnn-block-house', name: 'Post-war hollow-tile house (Honolulu)', fills: HNN('residential/low:3'), floors: [1, 1], floorHeight: 2.8, setbacks: { front: 5, side: 1.5, rear: 8 }, minWidth: 10, maxWidth: 12, minDepth: 9, maxDepth: 12, roofTypes: ['hip'], roofMaterials: ['asphalt-shingle', 'standing-seam-metal'], windowStyles: ['casement', 'picture'], wallMaterials: ['concrete', 'stucco'], garages: { attached: 0.5, detached: 0 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0 } }, WHOUSE, { porchKinds: [['stoop', 1], ['door', 1]] })),
    T(Object.assign({ id: 'hnn-ohana-house', name: 'House with an ohana unit above (Honolulu)', fills: HNN('residential/medium:3'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 4, side: 1.2, rear: 6 }, minWidth: 9, maxWidth: 9.6, minDepth: 11, maxDepth: 15, roofTypes: ['hip'], roofMaterials: ['asphalt-shingle', 'standing-seam-metal'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['wood-siding', 'concrete', 'stucco'], garages: { attached: 0.6, detached: 0 }, garageBays: [3, 1, 0], odds: { porch: 1, chimney: 0, balconies: 0.4 } }, WHOUSE, { porchKinds: [['stoop', 1], ['door', 1]] })),
    T({ id: 'hnn-walkup', name: 'Three-storey walk-up (Honolulu)', fills: HNN('residential/high:4'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 4, side: 2, rear: 4 }, driveway: 0, minWidth: 16, maxWidth: 26, minDepth: 16, maxDepth: 24, roofTypes: ['flat', 'hip'], windowStyles: ['casement', 'picture'], wallMaterials: ['concrete', 'stucco'], wallColors: W('#f4f0ec:3,#d8e8d0,#e8e0b0,#b8d8e0'), yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.6 } }),
    T({ id: 'hnn-garden-apartments', name: 'Two-storey garden apartments (Honolulu)', fills: HNN('residential/high:2,residential/medium:1'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 5, side: 2, rear: 5 }, driveway: 0, minWidth: 10, maxWidth: 24, minDepth: 12, maxDepth: 20, roofTypes: ['hip'], roofMaterials: ['asphalt-shingle', 'standing-seam-metal'], windowStyles: ['casement'], wallMaterials: ['wood-siding', 'concrete'], yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]], odds: { balconies: 0.5 } }),
    T(Object.assign({ id: 'hnn-crack-seed-store', name: 'Neighbourhood store under a covered walk (Honolulu)', character: 'shop', trades: W('general:4,takeout,icecream,liquor'), fills: HNN('commercial/low:3,commercial/medium:1'), floors: [1, 2], floorHeight: 3.6, minWidth: 8, maxWidth: 14, minDepth: 12, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['storefront'], wallMaterials: ['wood-siding', 'concrete'], wallColors: W('#e8e0b0,#d8e8d0,#b8d8e0,#f4f0ec:2') }, WWALL, { odds: { frontOverhang: 0.8 } })),
    T(Object.assign({ id: 'hnn-saimin-shop', name: 'Noodle shop (Honolulu)', character: 'restaurant', fills: HNN('commercial/low:2,commercial/medium:1'), floors: [1, 2], floorHeight: 3.6, minWidth: 8, maxWidth: 14, minDepth: 12, maxDepth: 20, roofTypes: ['flat', 'hip'], windowStyles: ['storefront', 'casement'], wallMaterials: ['wood-siding', 'concrete', 'stucco'] }, WWALL)),
    T(Object.assign({ id: 'hnn-shop-block', name: 'Two-storey shop block with a covered walk (Honolulu)', character: 'shop', trades: W('general:2,takeout:2,salon,cleaners,gifts'), unitWidth: 7, fills: HNN('commercial/medium:4,office/low:1'), floors: [2, 2], floorHeight: 3.6, minWidth: 14, maxWidth: 28, minDepth: 14, maxDepth: 22, roofTypes: ['flat', 'hip'], windowStyles: ['storefront', 'casement'], wallMaterials: ['wood-siding', 'concrete'], odds: { frontOverhang: 0.8 } }, WWALL)),
    T({ id: 'hnn-shopping-center', name: 'Neighbourhood shopping center (Honolulu)', character: 'strip', roadside: true, trades: W('general:2,takeout:3,salon,phones,cleaners'), unitWidth: 8, maxUnits: 8, fills: HNN('commercial/high:3'), minLot: [36, 40], floors: [1, 1], floorHeight: 4.4, setbacks: { front: 18, side: 2, rear: 3 }, maxWidth: 60, maxDepth: 17, roofTypes: ['flat', 'hip'], windowStyles: ['storefront'], wallMaterials: ['concrete', 'stucco'], yardTrees: [0, 2] }),
    T(Object.assign({ id: 'hnn-house-office', name: 'Plantation house turned office (Honolulu)', character: 'office', fills: HNN('office/low:3,office/medium:1'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 5, side: 1.5, rear: 8 }, minWidth: 8, maxWidth: 11, minDepth: 9, maxDepth: 13, roofTypes: ['hip'], roofMaterials: ['standing-seam-metal'], windowStyles: ['casement', 'double-hung-1over1'], wallMaterials: ['wood-siding'] }, PLANT, { porchKinds: [['full', 1]] })),
    T({ id: 'hnn-medical-office', name: 'Concrete medical office (Honolulu)', character: 'office', fills: HNN('office/medium:3,office/high:2'), floors: [2, 3], floorHeight: 3.6, setbacks: { front: 5, side: 2, rear: 6 }, driveway: 0, minWidth: 14, maxWidth: 26, minDepth: 14, maxDepth: 22, roofTypes: ['flat', 'hip'], windowStyles: ['ribbon', 'casement'], wallMaterials: ['concrete', 'stucco'], yardTrees: [1, 2] }),
    T({ id: 'hnn-civic-office', name: 'Hawaiian Regional civic building (Honolulu)', character: 'office', deepEaves: true, fills: HNN('office/high:2'), floors: [3, 4], floorHeight: 3.7, setbacks: { front: 8, side: 4, rear: 6 }, driveway: 0, minWidth: 20, maxWidth: 34, minDepth: 18, maxDepth: 26, roofTypes: ['hip'], roofMaterials: ['clay-tile', 'wood-shake'], windowStyles: ['casement', 'ribbon'], wallMaterials: ['concrete', 'stucco'], yardTrees: [1, 3] }),
    T({ id: 'hnn-auto-shop', name: 'Auto repair shop (Honolulu)', character: 'workshop', fills: HNN('industrial/low:3'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 5, side: 1.5, rear: 4 }, driveway: 0, minWidth: 12, maxWidth: 22, minDepth: 14, maxDepth: 24, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete'] }),
    T({ id: 'hnn-quonset', name: 'Quonset hut workshop (Honolulu)', character: 'workshop', fills: HNN('industrial/low:2,industrial/medium:2'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 6, side: 2, rear: 4 }, driveway: 0, minWidth: 10, maxWidth: 16, minDepth: 18, maxDepth: 30, roofTypes: ['gable'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal'] }),
  );
  // the generic strip types and a few of the same place's, where they belong
  also('la-flats', [['gas-station', 'commercial/low:1'], ['fast-food', 'commercial/low:1'], ['convenience-store', 'commercial/low:1'], ['pharmacy', 'commercial/medium:1'], ['warehouse', 'industrial/low:1,industrial/medium:1'], ['distribution-center', 'industrial/high:1']]);
  also('la-downtown', [['laf-dingbat', 'residential/low:1'], ['laf-deco-tower', 'office/medium:1']]);
  also('sf-downtown', [['sfr-edwardian-villa', 'residential/estate:1'], ['sfr-edwardian-flats', 'residential/low:1'], ['sfr-garage-workshop', 'industrial/low:1']]);
  also('sd-beach', [['gas-station', 'commercial/low:1']]);
  also('sd-downtown', [['warehouse', 'industrial/low:1,industrial/medium:1']]);
  also('lv-strip', [['gas-station', 'commercial/low:1'], ['fast-food', 'commercial/low:1'], ['convenience-store', 'commercial/low:1'], ['warehouse', 'industrial/low:1'], ['distribution-center', 'industrial/high:2']]);
  also('lv-valley', [['dsw-desert-contemporary', 'residential/estate:1'], ['dsw-stucco-walkup', 'residential/high:1'], ['gas-station', 'commercial/low:2'], ['fast-food', 'commercial/low:2'], ['convenience-store', 'commercial/low:1'], ['bank', 'commercial/low:1,commercial/medium:1'], ['pharmacy', 'commercial/medium:1'], ['dsw-professional-office', 'office/low:1'], ['dsw-office-park', 'office/medium:2,office/high:1'], ['dsw-tire-shop', 'industrial/low:1'], ['warehouse', 'industrial/medium:1'], ['distribution-center', 'industrial/high:3']]);
  also('hnl-neighborhoods', [['hnw-harbor-warehouse', 'industrial/medium:2,industrial/high:2'], ['hnw-cannery', 'industrial/high:2'], ['bank', 'commercial/high:1']]);

  // ---- Tokyo (TOKYO_PACKS_PLAN.md): Residential Wards first ----
  // The west and south wards: small detached houses with a hand's width between them, skinny
  // three-storey houses over a car bay, wooden apato with open steel stairs, tiled mansions stepped
  // back from the road (the road slant plane, type.slant), a station shopping street, block walls,
  // concrete poles and their wires. True-size houses; the station building, ward office and depot
  // at 60-75%. Heights kept under the zone limits (the plan's cap table, tests/tokyo-packs.mjs).
  // Generic: no real building, brand or business.
  biomes.push({
    id: 'tky-residential', name: 'Tokyo Residential Wards', color: '#c8b89a',
    lots: {
      residential: { estate: [18, 25], low: [8, 12.5], medium: [7, 12.5], high: [16, 22] },
      commercial: { low: [7, 13], medium: [9, 15], high: [20, 24] },
      office: { low: [8, 13], medium: [12, 18], high: [20, 24] },
      industrial: { low: [8, 14], medium: [15, 20], high: [24, 30] },
    },
    wallColors: W('@jp-siding:6,@mortar:2,@jp-tile:3,#f0ece4,#4a4e52,#2e3134'),
    wallMaterials: W('fiber-cement:7,stucco:3,tile-cladding:3,alc-panel:2,wood-siding,concrete,glass,jp-plaster-timber:1.5,jp-cedar-board:1.5'),
    roofTypes: W('gable:3,hip:2,shed:3,flat:2,irimoya'), roofColors: W('#3a3d42:3,#5a5148:2,#4f5a66:2,@galvalume:3,@ibushi:2,@glazed-kawara'),
    roofMaterials: W('slate:3,standing-seam-metal:3,kawara:2,membrane'),
    windowStyles: W('sliding-sash:8,picture,casement,jp-lattice:1.5,jp-shoji'),
    // (aluminium window frames, grey or dark bronze, or stained wood; never the American white casing)
    trimColors: W('#9aa0a4:5,#4a4e52:3,#6b4a35:1.5,#3a2e24'),
    treeSpecies: W('ginkgo:3,zelkova:3,hanamizuki:3,yoshino-cherry:2,london-plane,trident-maple,japanese-maple:3,camphor'),
    frontFence: { share: 0.7, styles: [['block-wall-low', 5], ['hedge-ikegaki', 1.2], ['aluminium-fence', 1.5], ['aluminium-fence-bronze', 1]] },
    backFence: { share: 0.85, styles: [['block-wall', 1]] },
    // its houses' yards are Japanese (garden.js japaneseYard): gravel or concrete, laundry poles,
    // a steel shed, potted plants by the door; a stone lantern, a basin and stepping stones behind
    // an older house (type.jpGarden)
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp', // (yards: cab-over wing trucks at the docks, furniture.js yard)
    // its private railway (TOKYO_PACKS_PLAN.md phase 1b, rail.js Rail.spec): six-car painted commuter
    // trains on two narrow-gauge tracks on concrete sleepers, steel portals and wires over them, a
    // mesh fence along the bed, Japanese level crossings
    transit: { entrance: 'tokyo', car: 'tokyo-metro', commuter: 'jp-private', tracks: 2, gauge: 1.067, sleepers: true, overhead: 'jp', lineFence: true, crossing: 'jp', viaduct: 'jp-rc', platform: 132, station: 'jp-station-small', concourse: true },
  });
  const TKR = PF('tky-residential');
  // a little detached house: a paved front for one car nose-in (type.frontPad), a hand's width each side, a plain door
  const JHOUSE = { driveway: 0, frontPad: true, backPorches: 'none', yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.9, bikeRack: 0.15 } };
  // built to the street line, wall to wall (a shopping street)
  const JROW = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 2 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]] };
  // a block of flats or offices set a metre back, its own walls all round
  // a traditional house's trim: dark stained wood
  const JTRIM = W('#3a2e24:3,#4a3a2c:2,#2e2824');
  const JBLOCK = { setbacks: { front: 1, side: 0.8, rear: 1.5 }, driveway: 0, yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]] };
  const TKY_SHOPS = W('general:3,takeout:3,salon:2,cleaners,phones,books');
  buildingTypes.push(
    // residential estate: the old villas and the architects' houses
    T(Object.assign({ id: 'tkr-prewar-villa', jpGarden: 'traditional', name: 'Prewar villa behind its garden wall (Tokyo)', grand: true, fills: TKR('residential/estate:3'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 10, maxWidth: 12, minDepth: 9, maxDepth: 13, wings: 0.4, roofTypes: ['hip', 'irimoya'], roofMaterials: ['kawara', 'slate'], windowStyles: ['jp-shoji', 'jp-lattice', 'casement'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board', 'stucco'], trimColors: JTRIM, yardTrees: [2, 4] }, { driveway: 0, notch: 0, backPorches: 'none', porchKinds: [['door', 1]], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.6 } })),
    T(Object.assign({ id: 'tkr-modern-house', name: 'Architect-designed concrete house (Tokyo)', fills: TKR('residential/estate:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 4, side: 1.5, rear: 3 }, minWidth: 9, maxWidth: 13, minDepth: 9, maxDepth: 13, roofTypes: ['flat', 'shed'], windowStyles: ['picture'], wallMaterials: ['concrete', 'metal-panel', 'glass'], wallColors: W('#c9c6be:3,#2e3134:2,#f0ece4:2,#4a4e52'), garages: { attached: 0.6, detached: 0 }, garageBays: [1, 1], yardTrees: [1, 2] }, { driveway: 0, notch: 0, backPorches: 'none', porchKinds: [['door', 1]], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.7 } })),
    // residential low: the little detached houses
    T(Object.assign({ id: 'tkr-house', jpGarden: 'some', name: 'Two-storey detached house (Tokyo)', fills: TKR('residential/low:6'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4.5, side: 0.6, rear: 0.8 }, minWidth: 5.5, maxWidth: 7.2, minDepth: 6, maxDepth: 8, roofTypes: ['gable', 'hip', 'shed'], roofMaterials: ['slate', 'standing-seam-metal', 'kawara'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'stucco', 'alc-panel'] }, JHOUSE)),
    T(Object.assign({ id: 'tkr-showa-house', jpGarden: 'traditional', name: 'Postwar wooden house under kawara (Tokyo)', fills: TKR('residential/low:3,residential/estate:1'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 2, side: 0.8, rear: 1.5 }, minWidth: 5.5, maxWidth: 7, minDepth: 6.5, maxDepth: 8.5, roofTypes: ['gable', 'irimoya'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'jp-shoji', 'sliding-sash'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board', 'stucco'], trimColors: JTRIM }, JHOUSE, { yardTrees: [1, 1] })),
    // the old single- or two-storey wooden house: cedar boards or plaster between timbers, lattice
    // windows, a sliding lattice door under a little tiled canopy, a kawara roof with deep eaves
    T(Object.assign({ id: 'tkr-wooden-house', jpGarden: 'traditional', name: 'Traditional wooden house (Tokyo)', fills: TKR('residential/low:2,residential/estate:2'), floors: [1, 2], floorHeight: 2.8, setbacks: { front: 2.5, side: 0.9, rear: 2 }, minWidth: 6, maxWidth: 9, minDepth: 7, maxDepth: 9.5, roofTypes: ['irimoya', 'gable', 'hip'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'jp-shoji'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'], trimColors: JTRIM }, JHOUSE, { yardTrees: [1, 2] })),
    T(Object.assign({ id: 'tkr-kyosho', name: 'Skinny three-storey house over a car bay (Tokyo)', carportUnder: true, foundation: 0, fills: TKR('residential/low:2,residential/medium:2'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 1.5, side: 0.5, rear: 0.8 }, minWidth: 5, maxWidth: 6.2, minDepth: 8, maxDepth: 10, roofTypes: ['flat', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['fiber-cement', 'alc-panel', 'metal-panel'], wallColors: W('#f0ece4:2,#4a4e52:2,#2e3134,@jp-siding:3') }, JHOUSE)),
    // residential medium: apato, low mansions, pairs of skinny houses
    T(Object.assign({ id: 'tkr-apato', name: 'Wooden apato with an open stair (Tokyo)', bigLot: true, fills: TKR('residential/medium:4'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 2, side: 0.8, rear: 1 }, minWidth: 9, maxWidth: 12, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'shed'], roofMaterials: ['slate', 'standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'wood-siding'] }, JHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, outsideGallery: 1, wallAc: 0.9, bikeRack: 0.8 } })),
    T(Object.assign({ id: 'tkr-low-mansion', name: 'Three-storey mansion with balconies (Tokyo)', bigLot: true, fills: TKR('residential/medium:3'), floors: [3, 3], floorHeight: 3.0, minWidth: 10, maxWidth: 12.5, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['tile-cladding', 'stucco'] }, JBLOCK, { odds: { jpBalconies: 1, laundry: 0.8, bikeRack: 0.7, vending: 0.15 } })),
    T(Object.assign({ id: 'tkr-kyosho-pair', name: 'Pair of skinny three-storey houses (Tokyo)', semi: true, fills: TKR('residential/medium:3'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 1.5, side: 0, rear: 0.8 }, minWidth: 4.5, maxWidth: 6.5, minDepth: 8, maxDepth: 10, roofTypes: ['shed', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'alc-panel'] }, JHOUSE)),
    // residential high: tiled mansions, arterial mansions, danchi rows
    T(Object.assign({ id: 'tkr-mansion', name: 'Tiled mansion stepped back from the road (Tokyo)', slant: { road: 1.25 }, fills: TKR('residential/high:5'), floors: [5, 7], floorHeight: 3.0, minWidth: 12, maxWidth: 14.5, minDepth: 13, maxDepth: 19, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['tile-cladding'], wallColors: W('@jp-tile:4,#e8e2d4') }, JBLOCK, { odds: { jpBalconies: 1, laundry: 0.85, bikeRack: 0.8, vending: 0.25 } })),
    T(Object.assign({ id: 'tkr-arterial-mansion', name: 'Arterial mansion over shops (Tokyo)', slant: { road: 1.25 }, character: 'shop', trades: TKY_SHOPS, unitWidth: 6, fills: TKR('residential/high:2,commercial/high:1'), floors: [8, 14], floorHeight: 3.0, minWidth: 13, maxWidth: 15, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'storefront'], wallMaterials: ['tile-cladding', 'concrete'] }, JBLOCK, { setbacks: { front: 0.5, side: 0.5, rear: 1.5 }, odds: { jpBalconies: 1, laundry: 0.7, bikeRack: 0.6 } })),
    T(Object.assign({ id: 'tkr-danchi', name: 'Danchi walk-up slab (Tokyo)', bigLot: true, fills: TKR('residential/high:2'), floors: [4, 5], floorHeight: 2.8, setbacks: { front: 5, side: 3, rear: 5 }, minWidth: 24, maxWidth: 28, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['concrete'], wallColors: W('#e8e2d4:3,#d8d0c0:2,#c8d0d0'), yardTrees: [2, 4] }, JBLOCK, { setbacks: { front: 5, side: 3, rear: 5 }, yardTrees: [2, 4], odds: { jpBalconies: 1, laundry: 0.9, bikeRack: 0.9 } })),
    // commercial low: the station shopping street, the convenience store
    T(Object.assign({ id: 'tkr-shop', name: 'Station-street shop with flats over (Tokyo)', character: 'shop', trades: TKY_SHOPS, fills: TKR('commercial/low:5,commercial/medium:1'), floors: [2, 3], floorHeight: 3.2, minWidth: 5, maxWidth: 8, minDepth: 8, maxDepth: 12, roofTypes: ['flat', 'shed'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['fiber-cement', 'tile-cladding', 'stucco', 'metal-panel'] }, JROW, { odds: { bikeRack: 0.5, vending: 0.2, wallAc: 0.7 } })),
    T(Object.assign({ id: 'jp-konbini', name: 'Convenience store (Japan)', character: 'shop', trades: W('general'), bigLot: true, fills: TKR('commercial/low:2,commercial/medium:1'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 3, side: 1, rear: 2 }, minWidth: 11, maxWidth: 13, minDepth: 11, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'stucco'], wallColors: W('#f0ece4:3,#e8e8e4') }, JBLOCK, { setbacks: { front: 3, side: 1, rear: 2 }, odds: { bikeRack: 0.9, vending: 0.5 } })),
    // commercial medium
    T(Object.assign({ id: 'tkr-shotengai-block', name: 'Shopping-street block (Tokyo)', character: 'shop', trades: TKY_SHOPS, unitWidth: 6, fills: TKR('commercial/medium:4'), floors: [3, 5], floorHeight: 3.2, minWidth: 7, maxWidth: 9, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['tile-cladding', 'metal-panel', 'alc-panel'] }, JROW, { odds: { bikeRack: 0.5, vending: 0.2 } })),
    T(Object.assign({ id: 'tkr-famires', name: 'Family restaurant over its car park (Tokyo)', character: 'restaurant', bigLot: true, fills: TKR('commercial/medium:2'), floors: [2, 2], floorHeight: 4.0, setbacks: { front: 4, side: 1.5, rear: 2 }, minWidth: 13, maxWidth: 16, minDepth: 11, maxDepth: 14, roofTypes: ['flat', 'hip'], roofMaterials: ['standing-seam-metal'], windowStyles: ['picture', 'storefront'], wallMaterials: ['stucco', 'metal-panel'], wallColors: W('#f0e6d0:2,#e8c8a0,#f0ece4') }, JBLOCK, { setbacks: { front: 4, side: 1.5, rear: 2 } })),
    T(Object.assign({ id: 'tkr-clinic', name: 'Clinic building (Tokyo)', character: 'office', fills: TKR('commercial/medium:2,office/medium:1'), floors: [3, 4], floorHeight: 3.4, minWidth: 7, maxWidth: 9, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['tile-cladding', 'alc-panel'] }, JBLOCK, { odds: { bikeRack: 0.6, wallAc: 0.7 } })),
    // commercial high
    T(Object.assign({ id: 'tkr-station-mall', name: 'Station building with a supermarket (Tokyo)', character: 'shop', trades: W('general'), fills: TKR('commercial/high:2'), floors: [5, 7], floorHeight: 4.0, minWidth: 18, maxWidth: 20, minDepth: 18, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['storefront', 'ribbon'], wallMaterials: ['metal-panel', 'tile-cladding', 'glass'] }, JROW, { odds: { bikeRack: 1, vending: 0.4 } })),
    T(Object.assign({ id: 'tkr-shop-mansion', name: 'Mansion over a two-storey shop base (Tokyo)', slant: { road: 1.5 }, character: 'shop', trades: TKY_SHOPS, unitWidth: 6, fills: TKR('commercial/high:3'), floors: [6, 9], floorHeight: 3.0, minWidth: 14, maxWidth: 18, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'storefront'], wallMaterials: ['tile-cladding'] }, JROW, { setbacks: { front: 0.5, side: 0, rear: 2 }, odds: { jpBalconies: 1, laundry: 0.7, bikeRack: 0.6 } })),
    // office low: a house turned office, the police box
    T(Object.assign({ id: 'tkr-house-office', name: 'House turned office (Tokyo)', character: 'office', fills: TKR('office/low:4'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 0.6, rear: 1 }, minWidth: 6, maxWidth: 7.5, minDepth: 7, maxDepth: 10, roofTypes: ['gable', 'flat', 'shed'], roofMaterials: ['slate', 'standing-seam-metal'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['fiber-cement', 'stucco'] }, JHOUSE)),
    // a small ground-level station building (rail.js Rail.stationLayout): placed by the railway at a
    // platform's end, never by zoning (no fills); ticket gates at its door onto the platform
    T(Object.assign({ id: 'jp-station-small', name: 'Small station building (Japan)', character: 'office', fills: [], floors: [1, 1], floorHeight: 4.2, setbacks: { front: 0, side: 0, rear: 0 }, minWidth: 16, maxWidth: 16, minDepth: 7, maxDepth: 7, roofTypes: ['flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['picture'], wallMaterials: ['tile-cladding'], wallColors: W('#e8e2d4:2,#f0ece4') }, JBLOCK)),
    T(Object.assign({ id: 'jp-koban', name: 'Police box (koban)', character: 'office', fills: TKR('office/low:1,commercial/low:1'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 1.5, side: 1, rear: 2 }, minWidth: 5, maxWidth: 6, minDepth: 5, maxDepth: 6.5, roofTypes: ['flat', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['picture'], wallMaterials: ['tile-cladding', 'concrete'], wallColors: W('#e8e2d4:2,#c9b8a0,#f0ece4') }, JBLOCK)),
    // office medium
    T(Object.assign({ id: 'tkr-office', name: 'Small office block (Tokyo)', character: 'office', slant: { road: 1.25 }, fills: TKR('office/medium:4'), floors: [4, 6], floorHeight: 3.5, minWidth: 9, maxWidth: 11, minDepth: 11, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['tile-cladding', 'alc-panel', 'metal-panel'] }, JBLOCK, { odds: { wallAc: 0.8, vending: 0.2 } })),
    T(Object.assign({ id: 'tkr-branch', name: 'Bank or estate-agent branch (Tokyo)', character: 'office', fills: TKR('office/medium:2,commercial/medium:1'), floors: [3, 4], floorHeight: 3.6, minWidth: 9, maxWidth: 11, minDepth: 11, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['storefront', 'ribbon'], wallMaterials: ['glass', 'tile-cladding', 'stone'] }, JBLOCK)),
    // office high
    T(Object.assign({ id: 'tkr-arterial-office', name: 'Office building on the arterial (Tokyo)', character: 'office', fills: TKR('office/high:4'), floors: [7, 8], floorHeight: 3.6, minWidth: 16, maxWidth: 18, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['metal-panel', 'glass', 'tile-cladding'] }, JBLOCK, { odds: { vending: 0.3 } })),
    T(Object.assign({ id: 'tkr-ward-office', name: 'Ward office (Tokyo)', character: 'office', fills: TKR('office/high:1'), floors: [6, 8], floorHeight: 3.8, setbacks: { front: 6, side: 2, rear: 3 }, minWidth: 16, maxWidth: 18, minDepth: 14, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'tile-cladding'], yardTrees: [1, 3] }, JBLOCK, { setbacks: { front: 6, side: 2, rear: 3 }, yardTrees: [1, 3], odds: { bikeRack: 1, vending: 0.6 } })),
    // industrial
    T(Object.assign({ id: 'tkr-garage', name: 'Car repair garage under roll shutters (Tokyo)', character: 'workshop', fills: TKR('industrial/low:4'), floors: [1, 2], floorHeight: 4.0, setbacks: { front: 1.5, side: 0.5, rear: 1 }, minWidth: 6, maxWidth: 7.5, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'shed'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'metal-panel', 'alc-panel'] }, JBLOCK, { setbacks: { front: 1.5, side: 0.5, rear: 1 }, odds: { vending: 0.3 } })),
    T(Object.assign({ id: 'tkr-builders-yard', name: "Builder's yard and shed (Tokyo)", character: 'workshop', fills: TKR('industrial/low:2'), floors: [1, 1], floorHeight: 4.5, setbacks: { front: 5, side: 0.5, rear: 1 }, minWidth: 6, maxWidth: 7.5, minDepth: 6, maxDepth: 8, roofTypes: ['shed', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal'] }, JBLOCK, { setbacks: { front: 5, side: 0.5, rear: 1 } })),
    T(Object.assign({ id: 'tkr-depot', name: 'Delivery depot (Tokyo)', character: 'warehouse', fills: TKR('industrial/medium:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 4, side: 1, rear: 1.5 }, minWidth: 12, maxWidth: 14, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'gable'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'corrugated-metal'] }, JBLOCK, { setbacks: { front: 4, side: 1, rear: 1.5 } })),
    T(Object.assign({ id: 'tkr-laundry-works', name: 'Laundry works (Tokyo)', character: 'factory', fills: TKR('industrial/medium:2'), floors: [2, 3], floorHeight: 4.0, minWidth: 12, maxWidth: 14, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'sliding-sash'], wallMaterials: ['alc-panel', 'concrete'] }, JBLOCK, { odds: { wallAc: 0.8, smokestack: 0 } })),
    T(Object.assign({ id: 'tkr-rail-depot', name: 'Private railway depot shed (Tokyo)', character: 'warehouse', fills: TKR('industrial/high:3'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 3, side: 2, rear: 2 }, minWidth: 18, maxWidth: 20, minDepth: 24, maxDepth: 28, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'corrugated-metal'] }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 2 } }))
  );
  also('tky-residential', [['warehouse', 'industrial/high:2']]);
  // ---- Tokyo Shitamachi Lanes (TOKYO_PACKS_PLAN.md phase 2) ----
  // The old low city east of the palace: temple town, wooden lanes, row houses on a reclaimed
  // island, the back streets. Two-storey wooden houses wall to wall on lanes of 2-4 m, shophouses
  // behind mortar or copper signboard fronts, covered shopping streets, temples behind plastered
  // walls, the bathhouse with its chimney, the family workshop under the flat. Pots of plants on the
  // lane in front of every door, a drying deck on the roof. Heights under the plan's cap table
  // (narrow lanes cap floor area, so the lanes stay two or three storeys; the mansions line the
  // main roads). Generic: no real building, brand or business.
  biomes.push({
    id: 'tky-shitamachi', name: 'Tokyo Shitamachi Lanes', color: '#b8a888',
    lots: {
      residential: { estate: [16, 22], low: [6, 12], medium: [4.5, 13.5], high: [15, 20] },
      commercial: { low: [5.4, 13], medium: [6, 14], high: [15, 22] },
      office: { low: [6, 13], medium: [9, 16], high: [15, 22] },
      industrial: { low: [7, 14], medium: [12, 20], high: [24, 30] },
    },
    wallColors: W('@mortar:4,@jp-siding:4,#3a3430:2,#8a8f93'),
    wallMaterials: W('fiber-cement:4,stucco:4,corrugated-metal:2,wood-siding:2,copper-front,tile-cladding,jp-cedar-board:1.5,jp-plaster-timber,brick:0.5,concrete:0.5'),
    roofTypes: W('gable:5,shed:2,flat:2,irimoya'), roofColors: W('@ibushi:5,@galvalume:3,#3a3d42'),
    roofMaterials: W('kawara:5,standing-seam-metal:3,slate,membrane'),
    windowStyles: W('sliding-sash:7,small-punched:2,storefront,jp-lattice:1.5,jp-shoji'),
    trimColors: W('@dark-trim:3,#9aa0a4:3,#4a3a30:2'),
    treeSpecies: W('yoshino-cherry:3,ginkgo:2,zelkova,london-plane,japanese-maple:2'),
    frontFence: { share: 0.3, styles: [['block-wall-low', 3], ['hedge-ikegaki', 1], ['bamboo-fence', 1]] },
    backFence: { share: 0.7, styles: [['block-wall', 2], ['bamboo-fence', 1]] },
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp', // (yards: cab-over wing trucks at the docks, furniture.js yard)
    // its shopping streets: lily-of-the-valley lamps on both kerbs (furniture.js polesOn)
    shopLamps: 'suzuran',
    // the one streetcar line left (the Toden): a single 13 m car, cream with a coloured band;
    // a private line across it built as Residential's (rail.js Rail.spec)
    transit: { entrance: 'tokyo', car: 'tokyo-metro', streetcar: 'toden', commuter: 'jp-commuter', tracks: 2, gauge: 1.067, sleepers: true, overhead: 'jp', lineFence: true, crossing: 'jp', viaduct: 'jp-rc', platform: 132, station: 'jp-station-small', concourse: true },
  });
  const TKS = PF('tky-shitamachi');
  // a little house on a lane: no front yard to speak of, pots on the lane at the door
  const SHOUSE = { driveway: 0, backPorches: 'none', yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.9, rojiPots: 0.85, dryingDeck: 0.3, bikeRack: 0.3 } };
  // a shop or workshop built to the lane wall to wall, the family living above
  const SKROW = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 1.5 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]] };
  const TKS_SHOPS = W('sembei:2,tofu:2,sake:2,rice,greengrocer:2,general:2,takeout,salon');
  buildingTypes.push(
    // residential estate: the merchant's house with its storehouse, the temple residence
    T(Object.assign({ id: 'tks-merchant-house', jpGarden: 'traditional', kura: true, name: "Merchant's house with a storehouse (Tokyo)", fills: TKS('residential/estate:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 1.5, side: 1, rear: 7 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 10, roofTypes: ['irimoya', 'gable'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'jp-shoji'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board', 'stucco'], trimColors: JTRIM, frontFence: { share: 0.6, styles: [['bamboo-fence', 1]] } }, SHOUSE, { yardTrees: [1, 2], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.5, rojiPots: 0.6 } })),
    T(Object.assign({ id: 'tks-temple-house', jpGarden: 'traditional', name: 'Temple residence behind its wall (Tokyo)', deepEaves: true, fills: TKS('residential/estate:2'), floors: [1, 2], floorHeight: 3.0, setbacks: { front: 4, side: 2, rear: 4 }, minWidth: 10, maxWidth: 12, minDepth: 9, maxDepth: 11, roofTypes: ['irimoya'], roofMaterials: ['kawara'], windowStyles: ['jp-shoji', 'jp-lattice'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board'], trimColors: JTRIM, frontFence: { share: 1, styles: [['temple-wall', 1]] } }, SHOUSE, { yardTrees: [2, 3], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.2 } })),
    // residential low: the wooden house on the lane, the skinny rebuild
    T(Object.assign({ id: 'tks-wooden-house', name: 'Two-storey wooden house on a lane (Tokyo)', foundation: 0.4, fills: TKS('residential/low:6,residential/estate:1'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 0, side: 0.5, rear: 1 }, minWidth: 5, maxWidth: 6, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'shed'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['fiber-cement', 'stucco', 'jp-cedar-board'] }, SHOUSE)),
    T(Object.assign({ id: 'tks-rebuild', name: 'Skinny three-storey rebuild (Tokyo)', carportUnder: true, foundation: 0, fills: TKS('residential/low:3,residential/medium:1'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 0.5, side: 0.4, rear: 0.8 }, minWidth: 4.8, maxWidth: 5.6, minDepth: 8, maxDepth: 10, roofTypes: ['flat', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'alc-panel'] }, SHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.9, rojiPots: 0.5, jpBalconies: 0.6, laundry: 0.9 } })),
    // residential medium: row houses on the roji, the mortar row, the wooden apato
    T(Object.assign({ id: 'tks-nagaya', name: 'Row house (nagaya) on a roji (Tokyo)', rowHouse: true, fills: TKS('residential/medium:5'), floors: [2, 2], floorHeight: 2.8, minWidth: 3.6, maxWidth: 4.5, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['jp-cedar-board', 'fiber-cement', 'stucco'] }, SHOUSE, SKROW, { odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.6, rojiPots: 0.95, dryingDeck: 0.35, bikeRack: 0.4 } })),
    T(Object.assign({ id: 'tks-mortar-row', name: 'Mortar-fronted row (Tokyo)', rowHouse: true, fills: TKS('residential/medium:3'), floors: [2, 2], floorHeight: 2.8, minWidth: 3.6, maxWidth: 4.5, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco', 'corrugated-metal'], wallColors: W('@mortar:4,#8a8f93:2') }, SHOUSE, SKROW, { odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.7, rojiPots: 0.9, dryingDeck: 0.4, bikeRack: 0.4 } })),
    T(Object.assign({ id: 'tks-apato', name: 'Wooden apato with an open stair (Shitamachi)', bigLot: true, fills: TKS('residential/medium:2'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 1, side: 0.6, rear: 1 }, minWidth: 8, maxWidth: 11, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal', 'kawara'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'wood-siding'] }, SHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, outsideGallery: 1, wallAc: 0.9, bikeRack: 0.8, rojiPots: 0.4 } })),
    // residential high: the main-road mansion, the public housing block
    T(Object.assign({ id: 'tks-mansion', name: 'Main-road mansion (Shitamachi)', slant: { road: 1.25 }, character: 'shop', trades: TKS_SHOPS, unitWidth: 6, fills: TKS('residential/high:4'), floors: [7, 11], floorHeight: 3.0, minWidth: 13, maxWidth: 14.5, minDepth: 13, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'storefront'], wallMaterials: ['tile-cladding'], wallColors: W('@jp-tile:4,#e8e2d4') }, JBLOCK, { setbacks: { front: 0.5, side: 0.5, rear: 1.5 }, odds: { jpBalconies: 1, laundry: 0.85, bikeRack: 0.7 } })),
    T(Object.assign({ id: 'tks-toei', name: 'Public housing block (Shitamachi)', bigLot: true, fills: TKS('residential/high:2'), floors: [5, 8], floorHeight: 2.9, setbacks: { front: 3, side: 2, rear: 3 }, minWidth: 13, maxWidth: 14.5, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['concrete'], wallColors: W('#e8e2d4:3,#d8d0c0:2,#d0c8b8') }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 3 }, yardTrees: [1, 2], odds: { jpBalconies: 1, laundry: 0.9, bikeRack: 0.9 } })),
    // commercial low: the signboard shophouse, the corner shop, the bathhouse
    T(Object.assign({ id: 'tks-kanban-shop', name: 'Shophouse behind a signboard front (Tokyo)', character: 'shop', trades: TKS_SHOPS, falseFront: true, cornice: true, fills: TKS('commercial/low:5'), floors: [2, 3], floorHeight: 3.0, minWidth: 4.5, maxWidth: 5.4, minDepth: 9, maxDepth: 11, roofTypes: ['gable'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['copper-front', 'stucco'], wallColors: W('@mortar:2') }, SKROW, { odds: { noren: 0.7, rojiPots: 0.4, bikeRack: 0.4 } })),
    T(Object.assign({ id: 'tks-corner-shop', name: 'Corner sweet shop and tobacco stand (Tokyo)', character: 'shop', trades: W('general:2,sembei'), fills: TKS('commercial/low:2'), floors: [2, 2], floorHeight: 2.9, minWidth: 5, maxWidth: 5.4, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal', 'kawara'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['fiber-cement', 'stucco'] }, SKROW, { odds: { vending: 0.9, noren: 0.3, rojiPots: 0.5 } })),
    T(Object.assign({ id: 'tks-sento', name: 'Neighbourhood bathhouse (sento) (Tokyo)', character: 'shop', trades: W('sento'), bigLot: true, fills: TKS('commercial/low:0.5,residential/medium:0.12'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 2, side: 1, rear: 2 }, minWidth: 11, maxWidth: 13, minDepth: 12, maxDepth: 14, roofTypes: ['irimoya'], roofMaterials: ['kawara'], windowStyles: ['small-punched'], wallMaterials: ['stucco', 'jp-cedar-board'], trimColors: JTRIM, deepEaves: true }, JBLOCK, { setbacks: { front: 2, side: 1, rear: 2 }, odds: { smokestack: 1, noren: 1, bikeRack: 0.9 } })),
    // commercial medium: the covered shopping street, the izakaya, the clinic (recycled)
    T(Object.assign({ id: 'tks-shotengai', name: 'Covered shopping street shop (Tokyo)', character: 'shop', trades: TKS_SHOPS, unitWidth: 5.5, fills: TKS('commercial/medium:5'), floors: [2, 4], floorHeight: 3.2, minWidth: 5.4, maxWidth: 6, minDepth: 10, maxDepth: 12, roofTypes: ['flat', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['fiber-cement', 'tile-cladding', 'stucco', 'copper-front'] }, SKROW, { odds: { noren: 0.4, bikeRack: 0.6, vending: 0.15 } })),
    T(Object.assign({ id: 'tks-izakaya', name: 'Izakaya house with lanterns (Tokyo)', character: 'restaurant', trades: W('izakaya'), fills: TKS('commercial/medium:2,commercial/low:1'), floors: [2, 2], floorHeight: 3.0, minWidth: 4.5, maxWidth: 5.4, minDepth: 9, maxDepth: 11, roofTypes: ['gable'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'stucco'], trimColors: JTRIM }, SKROW, { odds: { noren: 1, chochin: 1, rojiPots: 0.4 } })),
    // commercial high: shops under a mansion, the small business hotel
    T(Object.assign({ id: 'tks-shop-mansion', name: 'Shops under a mansion (Shitamachi)', slant: { road: 1.5 }, character: 'shop', trades: TKS_SHOPS, unitWidth: 5.5, fills: TKS('commercial/high:3'), floors: [6, 9], floorHeight: 3.0, minWidth: 13, maxWidth: 15, minDepth: 14, maxDepth: 19, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'storefront'], wallMaterials: ['tile-cladding'] }, SKROW, { setbacks: { front: 0.5, side: 0, rear: 2 }, odds: { jpBalconies: 1, laundry: 0.7, bikeRack: 0.6 } })),
    T(Object.assign({ id: 'tks-business-hotel', name: 'Small business hotel (Shitamachi)', character: 'hotel', fills: TKS('commercial/high:2'), floors: [5, 8], floorHeight: 3.0, minWidth: 10, maxWidth: 12, minDepth: 13, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['small-punched', 'sliding-sash'], wallMaterials: ['tile-cladding', 'concrete'] }, JBLOCK, { setbacks: { front: 1, side: 0.5, rear: 1.5 }, odds: { vending: 0.4 } })),
    // office low: the workshop-house turned office (the koban is shared)
    T(Object.assign({ id: 'tks-shop-office', name: 'Workshop-house turned office (Tokyo)', character: 'office', fills: TKS('office/low:4'), floors: [2, 3], floorHeight: 3.0, minWidth: 5, maxWidth: 6, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'shed', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['corrugated-metal', 'stucco', 'fiber-cement'] }, SKROW, { odds: { rojiPots: 0.5, bikeRack: 0.4, wallAc: 0.7 } })),
    // office medium: the pencil office, the credit-union branch
    T(Object.assign({ id: 'tks-pencil-office', name: 'Pencil office building (Shitamachi)', character: 'office', slant: { road: 1.25 }, fills: TKS('office/medium:4'), floors: [4, 6], floorHeight: 3.4, minWidth: 6.5, maxWidth: 8, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['picture', 'ribbon'], wallMaterials: ['tile-cladding', 'alc-panel', 'metal-panel'] }, JBLOCK, { setbacks: { front: 0.5, side: 0.3, rear: 1 }, odds: { wallAc: 0.8 } })),
    T(Object.assign({ id: 'tks-shinkin', name: 'Credit-union branch (Shitamachi)', character: 'office', fills: TKS('office/medium:2,commercial/medium:0.5'), floors: [3, 4], floorHeight: 3.4, minWidth: 9, maxWidth: 11, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['storefront', 'ribbon'], wallMaterials: ['stone', 'tile-cladding'] }, JBLOCK)),
    // office high: the ward branch office, the main-road office
    T(Object.assign({ id: 'tks-ward-office', name: 'Ward branch office (Shitamachi)', character: 'office', fills: TKS('office/high:2'), floors: [7, 10], floorHeight: 3.6, setbacks: { front: 4, side: 2, rear: 3 }, minWidth: 13, maxWidth: 14.5, minDepth: 13, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete'] }, JBLOCK, { setbacks: { front: 4, side: 2, rear: 3 }, yardTrees: [1, 2], odds: { bikeRack: 1, vending: 0.5 } })),
    T(Object.assign({ id: 'tks-main-road-office', name: 'Mid-rise office on the main road (Shitamachi)', character: 'office', fills: TKS('office/high:3'), floors: [8, 10], floorHeight: 3.6, minWidth: 13, maxWidth: 14.5, minDepth: 13, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['tile-cladding', 'metal-panel'] }, JBLOCK, { setbacks: { front: 1, side: 0.5, rear: 1.5 }, odds: { vending: 0.3 } })),
    // industrial low: the family workshop (machi-koba), the print shop
    T(Object.assign({ id: 'tks-machi-koba', name: 'Family workshop under the flat (machi-koba) (Tokyo)', character: 'workshop', fills: TKS('industrial/low:5'), floors: [2, 3], floorHeight: 3.6, minWidth: 5.5, maxWidth: 7, minDepth: 10, maxDepth: 12, roofTypes: ['gable', 'shed', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid', 'sliding-sash'], wallMaterials: ['corrugated-metal', 'stucco'], wallColors: W('#8a8f93:2,@mortar:2,#5a5e62') }, SKROW, { odds: { rojiPots: 0.4, wallAc: 0.6, dryingDeck: 0.2 } })),
    T(Object.assign({ id: 'tks-print-shop', name: 'Printing and bookbinding shop (Tokyo)', character: 'workshop', fills: TKS('industrial/low:2'), floors: [2, 3], floorHeight: 3.6, minWidth: 5.5, maxWidth: 7, minDepth: 10, maxDepth: 12, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'sliding-sash'], wallMaterials: ['alc-panel', 'stucco'] }, SKROW, { odds: { wallAc: 0.7, bikeRack: 0.5 } })),
    // industrial medium: the small factory shed, the shoe works
    T(Object.assign({ id: 'tks-factory-shed', name: 'Small factory shed (Shitamachi)', character: 'factory', fills: TKS('industrial/medium:4'), floors: [1, 2], floorHeight: 4.5, setbacks: { front: 2, side: 0.5, rear: 1 }, minWidth: 10, maxWidth: 12, minDepth: 14, maxDepth: 17, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal'] }, JBLOCK, { setbacks: { front: 2, side: 0.5, rear: 1 }, odds: { smokestack: 0 } })),
    T(Object.assign({ id: 'tks-shoe-works', name: 'Leather and shoe works (Shitamachi)', character: 'factory', fills: TKS('industrial/medium:2'), floors: [3, 4], floorHeight: 3.4, minWidth: 10, maxWidth: 12, minDepth: 13, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['concrete', 'alc-panel'] }, JBLOCK, { odds: { wallAc: 0.8, smokestack: 0 } })),
    // industrial high: the brick riverside warehouse, the concrete warehouse (and the recycled one)
    T(Object.assign({ id: 'tks-brick-warehouse', name: 'Brick riverside warehouse (Tokyo)', character: 'warehouse', fills: TKS('industrial/high:2'), floors: [2, 3], floorHeight: 4.5, setbacks: { front: 3, side: 2, rear: 2 }, minWidth: 18, maxWidth: 20, minDepth: 20, maxDepth: 26, roofTypes: ['gable'], roofMaterials: ['slate', 'standing-seam-metal'], windowStyles: ['arched', 'industrial-grid'], wallMaterials: ['brick'], wallColors: W('@red-brick:3,@dark-brick') }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 2 } })),
    T(Object.assign({ id: 'tks-warehouse', name: 'Concrete warehouse (Shitamachi)', character: 'warehouse', fills: TKS('industrial/high:3'), floors: [4, 5], floorHeight: 4.2, setbacks: { front: 3, side: 2, rear: 2 }, minWidth: 18, maxWidth: 20, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['concrete', 'metal-panel'] }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 2 } }))
  );
  // shared with Residential: the police box, the clinic, the recycled warehouse
  also('tky-shitamachi', [['jp-konbini', 'commercial/low:1'], ['jp-koban', 'office/low:1,commercial/low:0.5'], ['tkr-clinic', 'commercial/medium:1'], ['warehouse', 'industrial/high:1']]);
  // ---- Tokyo Station Fronts (TOKYO_PACKS_PLAN.md phase 3) ----
  // The sub-centres round the big terminals: a forest of narrow 6-12 storey buildings on the old
  // plots, each a different height and colour, every floor of a mixed-tenant (zakkyo) building a
  // different bar, clinic, karaoke or restaurant with its own sign, tall sign boards up the corners
  // (tate-kanban), alleys of tiny two-storey bars under lanterns (yokocho), pachinko parlours,
  // department-store terminals and the glass towers of the redevelopments. Heights under the
  // plan's cap table. Generic: no real building, brand or business.
  biomes.push({
    id: 'tky-ekimae', name: 'Tokyo Station Fronts', color: '#c8a0a8',
    lots: {
      residential: { estate: [14, 20], low: [7, 13], medium: [10, 16], high: [40, 45] },
      commercial: { low: [5, 15], medium: [9, 18], high: [40, 45] },
      office: { low: [7, 15], medium: [12, 20], high: [45, 50] },
      industrial: { low: [8, 15], medium: [15, 20], high: [25, 30] },
    },
    wallColors: W('@jp-tile:4,#ecebe6:3,#8a8d90:2,#2a2c2e:1.5,#c84a3a:0.4,#e3b52a:0.4,#2f6db3:0.4'),
    wallMaterials: W('tile-cladding:4,metal-panel:3,glass:3,concrete:2,alc-panel:2,stucco,fiber-cement,jp-plaster-timber:0.3,jp-cedar-board:0.3'),
    roofTypes: W('flat:9,shed,gable:0.5,irimoya:0.2'), roofColors: W('@galvalume:2,#3a3d42:2,@ibushi'),
    roofMaterials: W('membrane:6,standing-seam-metal:2,kawara'),
    windowStyles: W('sliding-sash:3,ribbon:3,curtain-wall:3,small-punched:2,storefront:1.5,jp-lattice:0.3'),
    trimColors: W('#9aa0a4:3,@dark-trim:2,#2a2c2e:2'),
    treeSpecies: W('ginkgo:3,zelkova:3,london-plane:2,hanamizuki'),
    frontFence: { share: 0.1, styles: [['block-wall-low', 2], ['hedge-ikegaki', 1]] },
    backFence: { share: 0.4, styles: [['block-wall', 2]] },
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp', // (yards: cab-over wing trucks at the docks, furniture.js yard)
    // grey interlocking pavers with a yellow tactile strip
    sidewalks: 'pavers',
    transit: { entrance: 'tokyo', car: 'tokyo-metro', commuter: 'jp-commuter', tracks: 2, gauge: 1.067, sleepers: true, overhead: 'jp', lineFence: true, crossing: 'jp', viaduct: 'jp-rc', platform: 132, station: 'jp-station-small', concourse: true },
  });
  const TKE = PF('tky-ekimae');
  // a building to the street wall to wall, as every station-front block is
  const EROW = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 1 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]] };
  const TKE_BARS = W('izakaya:3,ramen:2,karaoke:2,takeout,salon,phones');
  buildingTypes.push(
    // residential estate: the old garden house left behind the station, the design-apartment house
    T(Object.assign({ id: 'tke-garden-house', jpGarden: 'traditional', name: 'Old garden house behind the station (Tokyo)', fills: TKE('residential/estate:3'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 1.5, rear: 4 }, minWidth: 9, maxWidth: 11, minDepth: 9, maxDepth: 11, roofTypes: ['irimoya', 'hip'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'jp-shoji', 'sliding-sash'], wallMaterials: ['jp-plaster-timber', 'stucco'], trimColors: W('#4a3a30:2,@dark-trim'), frontFence: { share: 1, styles: [['hedge-ikegaki', 2], ['block-wall-low', 1]] } }, JHOUSE, { yardTrees: [1, 2], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.6 } })),
    T(Object.assign({ id: 'tke-design-flats', name: 'Small design-apartment house (Tokyo)', fills: TKE('residential/estate:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 2, side: 1, rear: 2 }, minWidth: 9, maxWidth: 11, minDepth: 10, maxDepth: 12, roofTypes: ['flat'], windowStyles: ['picture', 'ribbon'], wallMaterials: ['concrete', 'metal-panel'], wallColors: W('#c9c7c2:3,#ecebe6,#3a3c3e') }, JBLOCK, { odds: { wallAc: 0.8, bikeRack: 0.5 } })),
    // residential low: the three-storey house on a back lane (the skinny house and the apato are recycled)
    T(Object.assign({ id: 'tke-backlane-house', name: 'Three-storey house on a back lane (Tokyo)', fills: TKE('residential/low:4'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 0.5, side: 0.5, rear: 1 }, minWidth: 5.5, maxWidth: 6.5, minDepth: 8, maxDepth: 11, roofTypes: ['flat', 'shed'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'stucco', 'alc-panel'] }, JHOUSE, { setbacks: { front: 0.5, side: 0.5, rear: 1 }, frontPad: false, odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.9, bikeRack: 0.4, dryingDeck: 0.2 } })),
    // residential medium: the one-room mansion, flats over shops
    T(Object.assign({ id: 'tke-one-room', name: 'One-room mansion (Station Fronts)', slant: { road: 1.25 }, fills: TKE('residential/medium:4'), floors: [5, 10], floorHeight: 3.0, minWidth: 7, maxWidth: 9, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['tile-cladding', 'alc-panel'], wallColors: W('@jp-tile:3,#ecebe6:2,#8a8d90') }, JBLOCK, { setbacks: { front: 0.5, side: 0.5, rear: 1 }, odds: { jpBalconies: 1, laundry: 0.6, bikeRack: 0.8, wallAc: 0.5 } })),
    T(Object.assign({ id: 'tke-flats-over-shops', name: 'Flats over shops (Station Fronts)', slant: { road: 1.5 }, character: 'shop', trades: TKE_BARS, unitWidth: 5, fills: TKE('residential/medium:2,commercial/medium:0.5'), floors: [6, 12], floorHeight: 3.0, minWidth: 9, maxWidth: 10, minDepth: 13, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'storefront'], wallMaterials: ['tile-cladding', 'concrete'] }, EROW, { odds: { jpBalconies: 1, laundry: 0.5, floorSigns: 0.4, wallAc: 0.5 } })),
    // residential high: the tower mansion over its shop podium (the arterial mansion is recycled)
    T(Object.assign({ id: 'tke-tower-mansion', name: 'Tower mansion over a shop podium (Tokyo)', bigLot: true, minLot: [36, 40], stepBack: true, tiers: [[0.1, 4]], fills: TKE('residential/high:3'), floors: [30, 45], floorHeight: 3.2, setbacks: { front: 3, side: 3, rear: 4 }, minWidth: 28, maxWidth: 34, minDepth: 28, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'sliding-sash'], wallMaterials: ['concrete', 'glass', 'tile-cladding'], wallColors: W('#d8d4ca:3,#ecebe6:2,#8a8d90') }, { driveway: 0, yardTrees: [2, 4], notch: 0, porchKinds: [['door', 1]], odds: { jpBalconies: 1, laundry: 0 } })),
    // commercial low: the pencil building, the yokocho bar row, the ramen shop
    T(Object.assign({ id: 'tke-pencil', name: 'Pencil building (Station Fronts)', character: 'shop', trades: TKE_BARS, fills: TKE('commercial/low:5,commercial/medium:1'), floors: [5, 6], floorHeight: 3.4, minWidth: 5, maxWidth: 7, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'small-punched', 'storefront'], wallMaterials: ['tile-cladding', 'metal-panel', 'alc-panel'] }, EROW, { odds: { floorSigns: 0.95, tateKanban: 0.85, wallAc: 0.9, roofSign: 0.3 } })),
    T(Object.assign({ id: 'tke-yokocho', name: 'Yokocho bar row (Tokyo)', character: 'restaurant', trades: W('izakaya:3,ramen'), rowHouse: true, fills: TKE('commercial/low:3'), floors: [2, 2], floorHeight: 2.6, minWidth: 3, maxWidth: 4, minDepth: 7, maxDepth: 9, roofTypes: ['shed', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['jp-lattice', 'small-punched'], wallMaterials: ['corrugated-metal', 'jp-cedar-board', 'stucco'], wallColors: W('#3a3430:2,#8a8f93,#5a4a3a,@mortar') }, EROW, { odds: { noren: 1, chochin: 0.9, wallAc: 0.5 } })),
    T(Object.assign({ id: 'tke-ramen', name: 'Ramen and standing-soba shop (Tokyo)', character: 'restaurant', trades: W('ramen'), fills: TKE('commercial/low:2'), floors: [2, 3], floorHeight: 3.2, minWidth: 5, maxWidth: 6.5, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['tile-cladding', 'stucco'] }, EROW, { odds: { noren: 1, vending: 0.5, wallAc: 0.8 } })),
    // commercial medium: the zakkyo building, the taller pencil, the pachinko parlour, the business hotel
    T(Object.assign({ id: 'tke-zakkyo', name: 'Mixed-tenant (zakkyo) building (Tokyo)', slant: { road: 1.5 }, character: 'shop', trades: TKE_BARS, fills: TKE('commercial/medium:5'), floors: [7, 12], floorHeight: 3.4, minWidth: 8, maxWidth: 12, minDepth: 13, maxDepth: 17, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'ribbon', 'storefront'], wallMaterials: ['tile-cladding', 'metal-panel', 'concrete'] }, EROW, { odds: { floorSigns: 1, tateKanban: 0.9, wallAc: 0.8, roofSign: 0.4, screen: 0.12 } })),
    T(Object.assign({ id: 'tke-tall-pencil', name: 'Tall pencil building (Station Fronts)', character: 'shop', trades: TKE_BARS, fills: TKE('commercial/medium:3'), floors: [7, 10], floorHeight: 3.4, minWidth: 6, maxWidth: 8, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'small-punched', 'storefront'], wallMaterials: ['tile-cladding', 'metal-panel', 'alc-panel', 'glass'] }, EROW, { odds: { floorSigns: 0.95, tateKanban: 0.9, wallAc: 0.9, roofSign: 0.3 } })),
    T(Object.assign({ id: 'tke-pachinko', name: 'Pachinko parlour (Tokyo)', character: 'shop', trades: W('pachinko'), bigLot: true, fills: TKE('commercial/medium:1.2'), floors: [2, 3], floorHeight: 4.5, minWidth: 16, maxWidth: 18, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'tile-cladding'], wallColors: W('#ecebe6:2,#2a2c2e,#c84a3a') }, EROW, { odds: { bigFascia: 1, roofSign: 0.9, bikeRack: 0.6 } })),
    T(Object.assign({ id: 'tke-business-hotel', name: 'Business hotel (Station Fronts)', character: 'hotel', fills: TKE('commercial/medium:1.5'), floors: [9, 12], floorHeight: 3.0, minWidth: 9, maxWidth: 11, minDepth: 15, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['tile-cladding', 'alc-panel'], wallColors: W('#ecebe6:2,@jp-tile:2,#8a8d90') }, EROW)),
    // commercial high: the department-store terminal (low, and with its tower), the big discount store, the glass fashion tower
    T(Object.assign({ id: 'tke-terminal', name: 'Department-store terminal (Tokyo)', character: 'shop', trades: W('fashion:2,general'), bigLot: true, fills: TKE('commercial/high:3'), floors: [8, 12], floorHeight: 4.6, setbacks: { front: 2, side: 0, rear: 2 }, minWidth: 30, maxWidth: 36, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['ribbon', 'storefront', 'small-punched'], wallMaterials: ['stone', 'tile-cladding'], wallColors: W('#d8d0c0:3,@jp-tile:2,#b8b0a0') }, EROW, { setbacks: { front: 2, side: 0, rear: 2 }, odds: { roofSign: 1, screen: 0.4 } })),
    T(Object.assign({ id: 'tke-terminal-tower', name: 'Terminal with an office and hotel tower (Tokyo)', character: 'shop', trades: W('fashion:2,general'), bigLot: true, minLot: [36, 40], stepBack: true, tiers: [[0.25, 6]], fills: TKE('commercial/high:1.5'), floors: [30, 45], floorHeight: 4.2, setbacks: { front: 2, side: 0, rear: 2 }, minWidth: 30, maxWidth: 36, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'stone', 'tile-cladding'] }, EROW, { setbacks: { front: 2, side: 0, rear: 2 }, odds: { screen: 0.5 } })),
    T(Object.assign({ id: 'tke-big-store', name: 'Electronics and discount store (Tokyo)', character: 'shop', trades: W('electronics'), bigLot: true, fills: TKE('commercial/high:2'), floors: [7, 9], floorHeight: 4.2, minWidth: 22, maxWidth: 28, minDepth: 22, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['small-punched', 'storefront'], wallMaterials: ['metal-panel', 'tile-cladding'] }, EROW, { odds: { floorSigns: 1, tateKanban: 0.8, bigFascia: 0.7, roofSign: 1, screen: 0.4 } })),
    T(Object.assign({ id: 'tke-fashion-tower', name: 'Glass shopping tower (Tokyo)', character: 'shop', trades: W('fashion'), bigLot: true, fills: TKE('commercial/high:2'), floors: [10, 14], floorHeight: 4.4, minWidth: 22, maxWidth: 28, minDepth: 22, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'] }, EROW, { odds: { roofSign: 0.6, screen: 0.7 } })),
    // office low: the small office over a shop (the koban is shared)
    T(Object.assign({ id: 'tke-small-office', name: 'Small office over a shop (Station Fronts)', character: 'office', fills: TKE('office/low:4'), floors: [5, 8], floorHeight: 3.4, minWidth: 6, maxWidth: 8, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['sliding-sash', 'ribbon', 'storefront'], wallMaterials: ['tile-cladding', 'metal-panel'] }, EROW, { odds: { floorSigns: 0.6, tateKanban: 0.3, wallAc: 0.8 } })),
    // office medium: the mid-rise office, the cram school and clinic tower
    T(Object.assign({ id: 'tke-office', name: 'Mid-rise office (Station Fronts)', character: 'office', slant: { road: 1.5 }, fills: TKE('office/medium:4'), floors: [9, 13], floorHeight: 3.8, minWidth: 11, maxWidth: 16, minDepth: 15, maxDepth: 19, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['metal-panel', 'glass', 'tile-cladding'] }, EROW, { odds: { roofSign: 0.3 } })),
    T(Object.assign({ id: 'tke-juku', name: 'Cram school and clinic tower (Tokyo)', character: 'office', fills: TKE('office/medium:2'), floors: [7, 10], floorHeight: 3.4, minWidth: 8, maxWidth: 10, minDepth: 13, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['tile-cladding', 'alc-panel'] }, EROW, { odds: { floorSigns: 1, tateKanban: 0.6, roofSign: 0.5 } })),
    // office high: the superblock office tower, the tower with a hotel on top
    T(Object.assign({ id: 'tke-office-tower', name: 'Superblock office tower (Tokyo)', character: 'office', bigLot: true, minLot: [40, 45], fills: TKE('office/high:3'), floors: [30, 52], floorHeight: 4.2, setbacks: { front: 8, side: 5, rear: 6 }, minWidth: 30, maxWidth: 36, minDepth: 28, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'stone'], wallColors: W('#8a9aa8:2,#b8b4aa:2,#3a4a58,#d8d4ca'), yardTrees: [4, 8] }, { driveway: 0, notch: 0, porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'tke-hotel-tower', name: 'Tower with a hotel on top (Tokyo)', character: 'hotel', bigLot: true, minLot: [40, 45], fills: TKE('office/high:2'), floors: [30, 45], floorHeight: 4.0, setbacks: { front: 8, side: 5, rear: 6 }, minWidth: 30, maxWidth: 34, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'stone'], yardTrees: [3, 6] }, { driveway: 0, notch: 0, porchKinds: [['door', 1]] })),
    // industrial low: the delivery depot in a back street (the car repair garage is recycled)
    T(Object.assign({ id: 'tke-depot', name: 'Delivery depot in a back street (Tokyo)', character: 'warehouse', fills: TKE('industrial/low:4'), floors: [1, 2], floorHeight: 4.0, setbacks: { front: 2, side: 0.5, rear: 1 }, minWidth: 7, maxWidth: 9, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'concrete'] }, JBLOCK, { setbacks: { front: 2, side: 0.5, rear: 1 } })),
    // industrial medium: the multi-storey car park, the substation / telephone exchange
    T(Object.assign({ id: 'tke-car-park', name: 'Multi-storey car park (Tokyo)', character: 'warehouse', fills: TKE('industrial/medium:3'), floors: [4, 5], floorHeight: 3.0, setbacks: { front: 2, side: 1, rear: 1 }, minWidth: 14, maxWidth: 16, minDepth: 16, maxDepth: 19, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['concrete'], wallColors: W('#b8b4aa:2,#c9c5bb') }, JBLOCK, { setbacks: { front: 2, side: 1, rear: 1 }, odds: { roofSign: 0.5 } })),
    T(Object.assign({ id: 'tke-exchange', name: 'Substation and telephone exchange (Tokyo)', character: 'warehouse', fills: TKE('industrial/medium:2'), floors: [3, 4], floorHeight: 4.5, setbacks: { front: 3, side: 1, rear: 2 }, minWidth: 14, maxWidth: 16, minDepth: 15, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['tile-cladding', 'concrete'], wallColors: W('#c9b9a0:2,#b8b4aa') }, JBLOCK, { setbacks: { front: 3, side: 1, rear: 2 } })),
    // industrial high: the district heating plant, the goods shed, the mechanical parking tower
    T(Object.assign({ id: 'tke-heating-plant', name: 'District heating plant (Tokyo)', character: 'factory', fills: TKE('industrial/high:2'), floors: [3, 6], floorHeight: 5.0, setbacks: { front: 4, side: 2, rear: 3 }, minWidth: 18, maxWidth: 22, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['metal-panel', 'concrete'] }, JBLOCK, { setbacks: { front: 4, side: 2, rear: 3 }, odds: { smokestack: 1 } })),
    T(Object.assign({ id: 'tke-goods-shed', name: 'Rail goods shed (Tokyo)', character: 'warehouse', fills: TKE('industrial/high:2'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 3, side: 2, rear: 2 }, minWidth: 20, maxWidth: 24, minDepth: 12, maxDepth: 15, roofTypes: ['gable', 'flat'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'brick'] }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 2 } })),
    T(Object.assign({ id: 'tke-parking-tower', name: 'Mechanical parking tower (Tokyo)', character: 'warehouse', fills: TKE('industrial/high:1.5'), floors: [6, 8], floorHeight: 2.4, setbacks: { front: 2, side: 1, rear: 1 }, minWidth: 7, maxWidth: 8, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel'], wallColors: W('#c9c5bb:2,#8a8d90') }, JBLOCK, { setbacks: { front: 2, side: 1, rear: 1 }, odds: { roofSign: 0.6 } })),
  );
  // shared with the other Tokyo packs: the skinny house, the apato, the arterial mansion, the
  // police box, the convenience store, the clinic, the car repair garage
  also('tky-ekimae', [['tkr-kyosho', 'residential/low:2'], ['tkr-apato', 'residential/low:1'], ['tkr-arterial-mansion', 'residential/high:2'], ['jp-koban', 'office/low:1'], ['jp-konbini', 'commercial/low:1.5'], ['tkr-clinic', 'office/low:0.5'], ['tkr-garage', 'industrial/low:2']]);
  // ---- Tokyo Business Core (TOKYO_PACKS_PLAN.md phase 4) ------------------------------------
  // The old company town between the palace and the main station, and the superblock districts:
  // granite-faced blocks that all stop at the old 31 m line, and since 2000 glass towers set back
  // above a 31 m stone podium that keeps that line on the street (type.podium, J7). Wide paver
  // sidewalks under plane, zelkova and ginkgo rows, buried cables (tall slim steel lamps, no poles),
  // few signs. Heights under the plan's cap table. Generic: no real building, brand or business.
  biomes.push({
    id: 'tky-marunouchi', name: 'Tokyo Business Core', color: '#a8a49a',
    lots: {
      residential: { estate: [20, 28], low: [14, 20], medium: [20, 26], high: [40, 45] },
      commercial: { low: [12, 20], medium: [26, 32], high: [42, 46] },
      office: { low: [28, 34], medium: [32, 36], high: [46, 48] },
      industrial: { low: [12, 18], medium: [22, 28], high: [34, 38] },
    },
    wallColors: W('#b8b2a6:3,#d8d4ca:2,#8a9aa8:2,#ecebe6'),
    wallMaterials: W('granite:4,limestone:2,glass:4,metal-panel:2,terra-cotta,brick,concrete'),
    roofTypes: W('flat:10,hip:0.3,mansard:0.2'), roofColors: W('#3a3d42:3,#6b6f74:2,@slate'),
    roofMaterials: W('membrane:8,slate'),
    windowStyles: W('curtain-wall:4,ribbon:3,double-hung-1over1,small-punched'),
    trimColors: W('#c9c5bb:3,#8a8d92:2,@dark-trim'),
    treeSpecies: W('london-plane:3,zelkova:3,ginkgo:3,camphor'),
    frontFence: { share: 0.05, styles: [['hedge-ikegaki', 1]] },
    backFence: { share: 0.2, styles: [['block-wall', 1]] },
    garden: 'japanese',
    // the cables are buried here: tall slim steel lamps down both sides, no poles or wires
    streetLamps: 'jp-tall',
    sidewalks: 'pavers',
    trucks: 'jp',
    transit: { entrance: 'tokyo', car: 'tokyo-metro', commuter: 'jp-commuter', tracks: 2, gauge: 1.067, sleepers: true, overhead: 'jp', lineFence: true, crossing: 'jp', viaduct: 'jp-rc', platform: 132, station: 'jp-station-small', concourse: true },
  });
  const TKM = PF('tky-marunouchi');
  // a granite block to the street wall to wall, as every block on the old 31 m line is
  const MROW = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 2 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]] };
  // a podium tower: flush to the street up to 31 m in stone, the glass tower set back above it
  const MPOD = { podium: 31, podiumInset: 6, podiumMaterials: ['granite', 'granite', 'limestone'], podiumWindows: ['small-punched', 'ribbon'] };
  const MSTONE = ['granite', 'granite', 'limestone', 'terra-cotta'];
  buildingTypes.push(
    // residential estate: the villa in a walled garden on the edge, the prewar concrete apartment house
    T(Object.assign({ id: 'tkm-walled-villa', name: 'Villa in a walled garden (Tokyo)', fills: TKM('residential/estate:3'), floors: [2, 3], floorHeight: 3.4, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 12, maxWidth: 15, minDepth: 10, maxDepth: 13, roofTypes: ['hip'], roofMaterials: ['slate'], windowStyles: ['double-hung-1over1', 'casement'], wallMaterials: ['stucco', 'limestone'], wallColors: W('#ece6d8:3,#d8d0bc:2,#f2eee4'), trimColors: W('#c9c5bb:2,@dark-trim'), frontFence: { share: 1, styles: [['block-wall', 1]] } }, { driveway: 0, yardTrees: [2, 4], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0, chimney: 0.3, dormers: 0, wallAc: 0.3 } })),
    T(Object.assign({ id: 'tkm-dojunkai', name: 'Prewar concrete apartment house (Tokyo)', fills: TKM('residential/estate:2,residential/low:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 2, side: 1, rear: 2 }, minWidth: 12, maxWidth: 18, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], windowStyles: ['small-punched', 'double-hung-1over1'], wallMaterials: ['concrete', 'stucco'], wallColors: W('#d8d0bc:2,#c9c2b0:2,#e6dfcf') }, JBLOCK, { odds: { wallAc: 0.8, laundry: 0.4 } })),
    // residential low: company housing (the prewar apartment house is shared from estate)
    T(Object.assign({ id: 'tkm-shataku', name: 'Company housing block (Tokyo)', fills: TKM('residential/low:3'), floors: [4, 6], floorHeight: 2.9, setbacks: { front: 3, side: 2, rear: 3 }, minWidth: 18, maxWidth: 24, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['concrete', 'tile-cladding'], wallColors: W('#ecebe6:3,#d8d4ca:2,#c9c5bb') }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 3 }, odds: { jpBalconies: 1, laundry: 0.7, wallAc: 0.6, bikeRack: 0.5 } })),
    // residential medium: the postwar slab, the serviced residence
    T(Object.assign({ id: 'tkm-apartment-slab', name: 'Postwar apartment slab (Tokyo)', fills: TKM('residential/medium:3'), floors: [8, 12], floorHeight: 3.0, setbacks: { front: 3, side: 2, rear: 3 }, minWidth: 18, maxWidth: 24, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['tile-cladding'], wallColors: W('#ecebe6:3,#f2eee4:2,@jp-tile') }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 3 }, odds: { jpBalconies: 1, laundry: 0.5, wallAc: 0.4 } })),
    T(Object.assign({ id: 'tkm-serviced', name: 'Serviced residence (Tokyo)', fills: TKM('residential/medium:2'), floors: [10, 12], floorHeight: 3.1, setbacks: { front: 3, side: 2, rear: 3 }, minWidth: 16, maxWidth: 20, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'granite'], wallColors: W('#8a9aa8:2,#b8b2a6:2') }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 3 }, yardTrees: [1, 2] })),
    // residential high: the luxury residential tower on a hotel-like podium
    T(Object.assign({ id: 'tkm-residence-tower', name: 'Luxury residential tower (Tokyo)', bigLot: true, minLot: [36, 40], fills: TKM('residential/high:3'), floors: [30, 45], floorHeight: 3.4, setbacks: { front: 4, side: 3, rear: 4 }, minWidth: 28, maxWidth: 34, minDepth: 28, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], wallColors: W('#8a9aa8:3,#5d7f95:2,#3a4a58') }, MPOD, { podium: 13, podiumInset: 4, podiumAll: true, podiumMaterials: ['limestone', 'granite'], podiumWindows: ['ribbon'] }, { driveway: 0, yardTrees: [2, 4], notch: 0, porchKinds: [['door', 1]], odds: { jpBalconies: 0.6, laundry: 0 } })),
    // commercial low: the ground-floor arcade in a 31 m block (the ramen shop and the convenience store are shared)
    T(Object.assign({ id: 'tkm-arcade-block', name: 'Shop arcade in a 31 m block (Tokyo)', character: 'shop', trades: W('fashion:2,cafe:2,general,books'), unitWidth: 6, fills: TKM('commercial/low:4'), floors: [8, 8], floorHeight: 3.8, minWidth: 12, maxWidth: 20, minDepth: 15, maxDepth: 19, roofTypes: ['flat'], windowStyles: ['small-punched', 'double-hung-1over1'], wallMaterials: MSTONE }, MROW, { cornice: true })),
    // commercial medium: the hotel in a 31 m block, the arcade on the moat edge
    T(Object.assign({ id: 'tkm-classic-hotel', name: 'Hotel in a 31 m block (Tokyo)', character: 'hotel', fills: TKM('commercial/medium:3'), floors: [9, 9], floorHeight: 3.45, minWidth: 24, maxWidth: 30, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], windowStyles: ['double-hung-1over1', 'small-punched'], wallMaterials: ['granite', 'limestone', 'brick'] }, MROW, { cornice: true, odds: { roofSign: 0.5 } })),
    T(Object.assign({ id: 'tkm-moat-arcade', name: 'Shopping arcade on the moat edge (Tokyo)', character: 'shop', trades: W('restaurant:2,fashion,cafe,general'), unitWidth: 7, fills: TKM('commercial/medium:2'), floors: [4, 6], floorHeight: 4.0, minWidth: 22, maxWidth: 30, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['ribbon', 'storefront'], wallMaterials: ['metal-panel', 'tile-cladding', 'granite'] }, MROW)),
    // commercial high: the department store on the main street, the podium tower with shops
    T(Object.assign({ id: 'tkm-dept-store', name: 'Department store on the main street (Tokyo)', character: 'shop', trades: W('fashion:2,general'), bigLot: true, fills: TKM('commercial/high:3'), floors: [8, 8], floorHeight: 3.8, minWidth: 30, maxWidth: 36, minDepth: 28, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['small-punched', 'storefront'], wallMaterials: ['granite', 'limestone'] }, MROW, { cornice: true, odds: { roofSign: 0.8, screen: 0.2 } })),
    T(Object.assign({ id: 'tkm-podium-tower-shops', name: 'Tower over a shopping podium (Tokyo)', character: 'shop', trades: W('fashion:2,restaurant,general'), bigLot: true, minLot: [36, 40], fills: TKM('commercial/high:2'), floors: [30, 40], floorHeight: 4.2, minWidth: 32, maxWidth: 38, minDepth: 30, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], wallColors: W('#8a9aa8:3,#5d7f95:2,#b8b2a6') }, MROW, MPOD, { podiumWindows: ['storefront', 'ribbon'], odds: { screen: 0.3 } })),
    // office low: the granite 31 m block, the prewar brick office
    T(Object.assign({ id: 'tkm-31m-block', name: 'Granite 31 m office block (Tokyo)', character: 'office', fills: TKM('office/low:5'), floors: [8, 8], floorHeight: 3.8, minWidth: 22, maxWidth: 32, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['small-punched', 'double-hung-1over1'], wallMaterials: MSTONE, wallColors: W('#b8b2a6:2,#d8d4ca') }, MROW, { cornice: true })),
    T(Object.assign({ id: 'tkm-brick-office', name: 'Prewar red-brick office (Tokyo)', character: 'office', fills: TKM('office/low:1.5'), floors: [3, 3], floorHeight: 4.0, setbacks: { front: 2, side: 1, rear: 3 }, minWidth: 20, maxWidth: 28, minDepth: 14, maxDepth: 18, roofTypes: ['mansard', 'hip'], roofMaterials: ['slate'], windowStyles: ['double-hung-1over1'], wallMaterials: ['brick'], trimColors: W('#ece4d0:3,#f2ece0') }, JBLOCK, { setbacks: { front: 2, side: 1, rear: 3 }, yardTrees: [1, 2], odds: { quoins: 0.8 } })),
    // office medium: the postwar 31 m office, the modern 31 m infill
    T(Object.assign({ id: 'tkm-postwar-office', name: 'Postwar 31 m office (Tokyo)', character: 'office', fills: TKM('office/medium:3'), floors: [9, 9], floorHeight: 3.45, minWidth: 24, maxWidth: 32, minDepth: 24, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['ribbon'], wallMaterials: ['tile-cladding', 'metal-panel', 'concrete'], wallColors: W('#d8d4ca:2,#b8b2a6:2,#8a8d92') }, MROW, { cornice: true })),
    T(Object.assign({ id: 'tkm-infill', name: 'Modern 31 m infill (Tokyo)', character: 'office', fills: TKM('office/medium:2'), floors: [8, 9], floorHeight: 3.75, minWidth: 20, maxWidth: 28, minDepth: 22, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'granite'], wallColors: W('#8a9aa8:2,#b8b2a6') }, MROW)),
    // office high: the podium tower on the old line, the superblock tower on a plaza
    T(Object.assign({ id: 'tkm-podium-tower', name: 'Glass tower over a 31 m stone podium (Tokyo)', character: 'office', bigLot: true, minLot: [40, 44], fills: TKM('office/high:4'), floors: [30, 45], floorHeight: 4.4, minWidth: 36, maxWidth: 42, minDepth: 32, maxDepth: 38, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass'], wallColors: W('#8a9aa8:3,#5d7f95:2,#3a4a58') }, MROW, MPOD)),
    T(Object.assign({ id: 'tkm-plaza-tower', name: 'Superblock tower on a plaza (Tokyo)', character: 'office', bigLot: true, minLot: [40, 44], fills: TKM('office/high:2'), floors: [25, 40], floorHeight: 4.2, setbacks: { front: 14, side: 5, rear: 6 }, minWidth: 28, maxWidth: 34, minDepth: 24, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'metal-panel'], wallColors: W('#8a9aa8:2,#b8b4aa:2,#3a4a58'), yardTrees: [4, 8] }, { driveway: 0, notch: 0, porchKinds: [['door', 1]] })),
    // industrial low: the service yard building, the substation
    T(Object.assign({ id: 'tkm-service', name: 'Service and loading building (Tokyo)', character: 'warehouse', fills: TKM('industrial/low:3'), floors: [2, 3], floorHeight: 4.5, setbacks: { front: 2, side: 1, rear: 1 }, minWidth: 10, maxWidth: 14, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], windowStyles: ['small-punched', 'industrial-grid'], wallMaterials: ['concrete', 'metal-panel'] }, JBLOCK, { setbacks: { front: 2, side: 1, rear: 1 } })),
    T(Object.assign({ id: 'tkm-substation', name: 'City substation (Tokyo)', character: 'warehouse', fills: TKM('industrial/low:2'), floors: [1, 2], floorHeight: 5.0, setbacks: { front: 3, side: 1.5, rear: 2 }, minWidth: 10, maxWidth: 14, minDepth: 10, maxDepth: 14, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['concrete', 'granite'], wallColors: W('#c9c5bb:2,#b8b2a6') }, JBLOCK, { setbacks: { front: 3, side: 1.5, rear: 2 } })),
    // industrial medium: the district heating and cooling plant (the car park is shared)
    T(Object.assign({ id: 'tkm-dhc', name: 'District heating and cooling plant (Tokyo)', character: 'factory', fills: TKM('industrial/medium:3'), floors: [3, 4], floorHeight: 5.0, setbacks: { front: 3, side: 2, rear: 2 }, minWidth: 18, maxWidth: 24, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['metal-panel', 'concrete', 'granite'] }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 2 }, odds: { smokestack: 1 } })),
    // industrial high: the rail maintenance shed, the mail sorting terminal
    T(Object.assign({ id: 'tkm-rail-shed', name: 'Rail maintenance shed (Tokyo)', character: 'warehouse', fills: TKM('industrial/high:2'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 3, side: 2, rear: 3 }, minWidth: 18, maxWidth: 24, minDepth: 26, maxDepth: 32, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['brick', 'metal-panel'] }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 3 } })),
    T(Object.assign({ id: 'tkm-mail-terminal', name: 'Mail sorting terminal (Tokyo)', character: 'warehouse', fills: TKM('industrial/high:2'), floors: [4, 7], floorHeight: 5.0, setbacks: { front: 3, side: 2, rear: 3 }, minWidth: 24, maxWidth: 32, minDepth: 22, maxDepth: 30, roofTypes: ['flat'], windowStyles: ['ribbon', 'small-punched'], wallMaterials: ['tile-cladding', 'concrete', 'granite'] }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 3 } })),
  );
  // shared: the ramen shop and the convenience store, the police box, the car park
  also('tky-marunouchi', [['tke-ramen', 'commercial/low:1.5'], ['jp-konbini', 'commercial/low:1'], ['jp-koban', 'office/low:0.5'], ['tke-car-park', 'industrial/medium:2'], ['tke-tower-mansion', 'residential/high:1.5']]);
  // Tokyo Bayside & Works (TOKYO_PACKS_PLAN.md phase 5): the southern and eastern edge on the bay.
  // Small family machine shops wall to wall on narrow lanes, warehouses and sawtooth sheds on the
  // canals, logistics centres with a spiral truck ramp, the incinerator stack, danchi rows and
  // slabs, and the tower mansions on old shipyard land. Concrete poles in the works streets.
  // Heights under the plan's cap table. Generic: no real building, brand or business.
  biomes.push({
    id: 'tky-bayside', name: 'Tokyo Bayside & Works', color: '#8fa6a8',
    lots: {
      residential: { estate: [14, 20], low: [7, 13], medium: [34, 26], high: [44, 46] },
      commercial: { low: [13, 19], medium: [36, 42], high: [50, 50] },
      office: { low: [10, 15], medium: [24, 28], high: [44, 46] },
      industrial: { low: [7, 13], medium: [30, 40], high: [66, 54] },
    },
    wallColors: W('#9aa0a4:3,#e6e0d2:3,#5f8a8a:2,#ecebe6:2,@jp-tile:2'),
    wallMaterials: W('corrugated-metal:3,metal-panel:3,alc-panel:3,concrete:3,tile-cladding:2,glass:2,fiber-cement'),
    roofTypes: W('flat:4,gable:3,shed'), roofColors: W('@galvalume:3,#3a3d42:2,#5f8a8a'),
    roofMaterials: W('membrane:4,standing-seam-metal:4'),
    windowStyles: W('industrial-grid:3,ribbon:3,sliding-sash:3,curtain-wall:2'),
    trimColors: W('#9aa0a4:3,@dark-trim:2'),
    treeSpecies: W('london-plane:3,zelkova:2,camphor:2,yoshino-cherry'),
    frontFence: { share: 0.15, styles: [['block-wall-low', 2], ['hedge-ikegaki', 1]] },
    backFence: { share: 0.4, styles: [['block-wall', 2]] },
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp-port', // (yards: cab-over wing trucks, and 40 ft container chassis behind cab-over tractors)
    transit: { entrance: 'tokyo', car: 'tokyo-metro', streetcar: 'agt', commuter: 'jp-commuter', tracks: 2, gauge: 1.067, sleepers: true, overhead: 'jp', lineFence: true, crossing: 'jp', viaduct: 'jp-rc', platform: 132, station: 'jp-station-small', concourse: true },
  });
  const TKB = PF('tky-bayside');
  // a machine shop wall to wall with its neighbours, its shutter open on the lane
  const WROW = { streetWall: true, flush: true, setbacks: { front: 0.5, side: 0, rear: 1 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]] };
  buildingTypes.push(
    // residential estate: the old fishing-village house, the canal-side townhouse
    T(Object.assign({ id: 'tkb-fisher-house', name: 'Old fishing-village house (Tokyo Bayside)', fills: TKB('residential/estate:3'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 1, side: 0.6, rear: 1 }, minWidth: 6, maxWidth: 8, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'irimoya'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'], trimColors: W('#4a3a30:2,@dark-trim') }, SHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.7, rojiPots: 0.9, bikeRack: 0.3 } })),
    T(Object.assign({ id: 'tkb-canal-townhouse', name: 'Canal-side townhouse (Tokyo Bayside)', fills: TKB('residential/estate:2'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 2, side: 1, rear: 2 }, minWidth: 6, maxWidth: 8, minDepth: 9, maxDepth: 11, roofTypes: ['flat', 'shed'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['fiber-cement', 'alc-panel', 'metal-panel'], wallColors: W('#ecebe6:2,#9aa0a4,#3a3c3e') }, JHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.8, bikeRack: 0.4 } })),
    // residential low: the workshop-house (the skinny house is recycled)
    T(Object.assign({ id: 'tkb-koba-house', name: 'Workshop-house, the works downstairs (Tokyo Bayside)', character: 'workshop', fills: TKB('residential/low:4'), floors: [2, 3], floorHeight: 2.9, minWidth: 6, maxWidth: 8, minDepth: 9, maxDepth: 11, roofTypes: ['gable', 'flat', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['corrugated-metal', 'alc-panel', 'fiber-cement'], wallColors: W('#9aa0a4:2,#e6e0d2:2,#5f8a8a') }, WROW, { odds: { wallAc: 0.8, bikeRack: 0.5, dryingDeck: 0.3 } })),
    // residential high: the tower mansion on its podium, the danchi high-rise slab
    T(Object.assign({ id: 'tkb-tower-mansion', name: 'Bayside tower mansion (Tokyo)', bigLot: true, minLot: [40, 40], fills: TKB('residential/high:3'), floors: [35, 55], floorHeight: 3.2, setbacks: { front: 4, side: 3, rear: 4 }, minWidth: 28, maxWidth: 32, minDepth: 28, maxDepth: 32, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'sliding-sash'], wallMaterials: ['concrete', 'tile-cladding', 'glass'], wallColors: W('#ecebe6:3,#d8d4ca:2,#8a9aa8') }, { podium: 10, podiumInset: 3, podiumAll: true, podiumMaterials: ['tile-cladding', 'concrete'], podiumWindows: ['storefront', 'ribbon'] }, { driveway: 0, yardTrees: [2, 4], notch: 0, porchKinds: [['door', 1]], odds: { jpBalconies: 1, laundry: 0 } })),
    T(Object.assign({ id: 'tkb-danchi-slab', name: 'Danchi high-rise slab (Tokyo Bayside)', bigLot: true, fills: TKB('residential/high:2'), floors: [11, 14], floorHeight: 2.9, setbacks: { front: 5, side: 3, rear: 5 }, minWidth: 34, maxWidth: 40, minDepth: 11, maxDepth: 13, roofTypes: ['flat'], windowStyles: ['sliding-sash'], wallMaterials: ['concrete'], wallColors: W('#e8e2d4:3,#d8d0c0:2,#c8d0d0') }, JBLOCK, { setbacks: { front: 5, side: 3, rear: 5 }, yardTrees: [2, 4], odds: { jpBalconies: 1, laundry: 0.9, bikeRack: 0.9 } })),
    // commercial low: the workers' set-meal shop (the convenience store is shared)
    T(Object.assign({ id: 'tkb-shokudo', name: 'Workers\' set-meal shop (Tokyo Bayside)', character: 'restaurant', trades: W('restaurant:2,ramen'), fills: TKB('commercial/low:3'), floors: [2, 2], floorHeight: 3.0, minWidth: 6, maxWidth: 8, minDepth: 10, maxDepth: 12, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash', 'storefront'], wallMaterials: ['corrugated-metal', 'fiber-cement', 'tile-cladding'] }, WROW, { odds: { noren: 1, chochin: 0.3, vending: 0.6, wallAc: 0.7 } })),
    // commercial medium: the roadside home centre (the pachinko parlour is shared)
    T(Object.assign({ id: 'tkb-home-center', name: 'Roadside home centre (Tokyo Bayside)', character: 'bigbox', bigLot: true, minLot: [36, 42], fills: TKB('commercial/medium:3'), floors: [1, 2], floorHeight: 5.0, setbacks: { front: 14, side: 3, rear: 4 }, driveway: 0, minWidth: 26, maxWidth: 32, minDepth: 20, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'alc-panel'], wallColors: W('#ecebe6:2,#e6e0d2,#5f8a8a') })),
    // commercial high: the waterfront shopping building, the wholesale market hall
    T(Object.assign({ id: 'tkb-mall', name: 'Waterfront shopping building (Tokyo Bayside)', character: 'shop', trades: W('fashion:2,restaurant,general,electronics'), unitWidth: 9, bigLot: true, fills: TKB('commercial/high:3'), floors: [3, 5], floorHeight: 5.0, setbacks: { front: 6, side: 3, rear: 4 }, minWidth: 34, maxWidth: 40, minDepth: 30, maxDepth: 36, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'storefront'], wallMaterials: ['glass', 'metal-panel'], wallColors: W('#8a9aa8:2,#ecebe6:2,#5f8a8a') }, JBLOCK, { setbacks: { front: 6, side: 3, rear: 4 }, yardTrees: [2, 4], odds: { roofSign: 0.6, screen: 0.3 } })),
    T(Object.assign({ id: 'tkb-market', name: 'Wholesale market hall (Tokyo Bayside)', character: 'warehouse', bigLot: true, fills: TKB('commercial/high:2'), floors: [2, 4], floorHeight: 6.0, setbacks: { front: 6, side: 3, rear: 4 }, minWidth: 36, maxWidth: 42, minDepth: 28, maxDepth: 34, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['ribbon', 'industrial-grid'], wallMaterials: ['concrete', 'metal-panel'], wallColors: W('#c9c5bb:2,#e6e0d2') }, JBLOCK, { setbacks: { front: 6, side: 3, rear: 4 } })),
    // office low: the works office (the police box is shared)
    T(Object.assign({ id: 'tkb-works-office', name: 'Works office (Tokyo Bayside)', character: 'office', fills: TKB('office/low:4'), floors: [2, 3], floorHeight: 3.4, minWidth: 8, maxWidth: 11, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['alc-panel', 'metal-panel'] }, JBLOCK, { odds: { wallAc: 0.8, bikeRack: 0.4 } })),
    // office medium: the logistics company office, the data centre
    T(Object.assign({ id: 'tkb-office', name: 'Logistics company office (Tokyo Bayside)', character: 'office', fills: TKB('office/medium:3'), floors: [6, 10], floorHeight: 3.8, minWidth: 16, maxWidth: 20, minDepth: 15, maxDepth: 19, roofTypes: ['flat'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['metal-panel', 'tile-cladding', 'glass'] }, JBLOCK, { odds: { roofSign: 0.4 } })),
    T(Object.assign({ id: 'tkb-data-centre', name: 'Data centre (Tokyo Bayside)', character: 'warehouse', fills: TKB('office/medium:2'), floors: [5, 8], floorHeight: 5.0, setbacks: { front: 3, side: 2, rear: 2 }, minWidth: 18, maxWidth: 22, minDepth: 18, maxDepth: 22, roofTypes: ['flat'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'concrete'], wallColors: W('#c9c5bb:2,#9aa0a4:2,#ecebe6') }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 2 }, })),
    // office high: the waterfront office tower on a plaza, the bayside hotel tower
    T(Object.assign({ id: 'tkb-office-tower', name: 'Waterfront office tower (Tokyo Bayside)', character: 'office', bigLot: true, minLot: [40, 42], fills: TKB('office/high:3'), floors: [20, 30], floorHeight: 4.4, setbacks: { front: 10, side: 4, rear: 5 }, minWidth: 26, maxWidth: 30, minDepth: 24, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'metal-panel'], wallColors: W('#8a9aa8:3,#5d7f95:2,#b8b4aa'), yardTrees: [3, 6] }, { driveway: 0, notch: 0, porchKinds: [['door', 1]] })),
    T(Object.assign({ id: 'tkb-bay-hotel', name: 'Bayside hotel tower (Tokyo)', character: 'hotel', bigLot: true, minLot: [40, 42], fills: TKB('office/high:2'), floors: [20, 28], floorHeight: 4.0, setbacks: { front: 10, side: 4, rear: 5 }, minWidth: 24, maxWidth: 28, minDepth: 20, maxDepth: 24, roofTypes: ['flat'], windowStyles: ['curtain-wall'], wallMaterials: ['glass', 'tile-cladding'], wallColors: W('#8a9aa8:2,#ecebe6:2'), yardTrees: [3, 6] }, { driveway: 0, notch: 0, porchKinds: [['door', 1]] })),
    // industrial low: the machi-koba machine shop, the plating works
    T(Object.assign({ id: 'tkb-machi-koba', name: 'Machi-koba machine shop (Tokyo Bayside)', character: 'workshop', fills: TKB('industrial/low:5'), floors: [1, 2], floorHeight: 4.5, minWidth: 6, maxWidth: 7, minDepth: 10, maxDepth: 12, roofTypes: ['gable', 'shed', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid', 'sliding-sash'], wallMaterials: ['corrugated-metal', 'alc-panel'], wallColors: W('#9aa0a4:3,#5f8a8a:2,#e6e0d2:2') }, WROW, { odds: { wallAc: 0.5, bikeRack: 0.4 } })),
    T(Object.assign({ id: 'tkb-plating', name: 'Sheet-metal and plating works (Tokyo Bayside)', character: 'workshop', fills: TKB('industrial/low:2'), floors: [1, 2], floorHeight: 5.0, minWidth: 7, maxWidth: 9, minDepth: 10, maxDepth: 12, roofTypes: ['flat', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete'] }, WROW, { odds: { smokestack: 0.3 } })),
    // industrial medium: the canal warehouse, the sawtooth factory
    T(Object.assign({ id: 'tkb-warehouse', name: 'Canal warehouse (Tokyo Bayside)', character: 'warehouse', fills: TKB('industrial/medium:3'), floors: [2, 4], floorHeight: 5.5, setbacks: { front: 4, side: 2, rear: 2 }, minWidth: 22, maxWidth: 26, minDepth: 26, maxDepth: 32, roofTypes: ['flat', 'gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['alc-panel', 'metal-panel', 'corrugated-metal'] }, JBLOCK, { setbacks: { front: 4, side: 2, rear: 2 } })),
    T(Object.assign({ id: 'tkb-sawtooth', name: 'Small factory with a sawtooth roof (Tokyo Bayside)', character: 'factory', fills: TKB('industrial/medium:2'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 3, side: 2, rear: 2 }, minWidth: 20, maxWidth: 26, minDepth: 20, maxDepth: 28, roofTypes: ['flat'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete'], wallColors: W('#9aa0a4:2,#5f8a8a:2,#e6e0d2') }, JBLOCK, { setbacks: { front: 3, side: 2, rear: 2 }, odds: { smokestack: 0 } })),
    // industrial high: the logistics centre with its spiral truck ramp, the shipyard shed, the incinerator
    T(Object.assign({ id: 'tkb-logistics', name: 'Multi-storey logistics centre (Tokyo Bayside)', character: 'warehouse', bigLot: true, fills: TKB('industrial/high:3'), floors: [4, 6], floorHeight: 6.0, setbacks: { front: 5, side: 3, rear: 4 }, minWidth: 54, maxWidth: 60, minDepth: 34, maxDepth: 40, roofTypes: ['flat'], windowStyles: ['ribbon', 'industrial-grid'], wallMaterials: ['metal-panel', 'alc-panel'], wallColors: W('#ecebe6:2,#9aa0a4:2,#5f8a8a') }, JBLOCK, { setbacks: { front: 5, side: 3, rear: 4 }, odds: { truckRamp: 1 } })),
    T(Object.assign({ id: 'tkb-shipyard', name: 'Steel works and shipyard shed (Tokyo Bayside)', character: 'warehouse', bigLot: true, fills: TKB('industrial/high:2'), floors: [1, 1], floorHeight: 14.0, setbacks: { front: 5, side: 3, rear: 4 }, minWidth: 30, maxWidth: 36, minDepth: 40, maxDepth: 46, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'metal-panel'], wallColors: W('#9aa0a4:2,#5f8a8a:2,#7a6a5a') }, JBLOCK, { setbacks: { front: 5, side: 3, rear: 4 } })),
    T(Object.assign({ id: 'tkb-incinerator', name: 'Waste incinerator and power plant (Tokyo Bayside)', character: 'factory', bigLot: true, fills: TKB('industrial/high:2'), floors: [3, 6], floorHeight: 6.0, setbacks: { front: 6, side: 4, rear: 4 }, minWidth: 34, maxWidth: 40, minDepth: 28, maxDepth: 34, roofTypes: ['flat'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['metal-panel', 'concrete'], wallColors: W('#ecebe6:2,#c8d0d0,#5f8a8a') }, JBLOCK, { setbacks: { front: 6, side: 4, rear: 4 }, odds: { smokestack: 1 } })),
  );
  // shared: the skinny house, the danchi walk-up and the apato, the convenience store, the
  // pachinko parlour, the police box
  also('tky-bayside', [['tkr-kyosho', 'residential/low:2'], ['tkr-danchi', 'residential/medium:3'], ['tkr-apato', 'residential/medium:1.5'], ['jp-konbini', 'commercial/low:2'], ['tke-pachinko', 'commercial/medium:1.5'], ['jp-koban', 'office/low:1']]);

  // ---- Okinawa (OKINAWA_PACKS_PLAN.md): Okinawa Concrete Towns first ----
  // The typhoon-built town fabric of the main island outside the old centres: flat-roofed
  // reinforced-concrete houses painted white and cream, each with its water tanks on the roof,
  // breeze-block (hana-block) screens and garden walls, rolling shutters, a shisa on the gatepost
  // or the ridge; owner-over-rental blocks with an open stair up the front; red-tile hips on the
  // newer houses; the corner store, the soba shop, the trunk road's drive-ins and shopping centres.
  // Heights under the plan's cap table (tests/okinawa-packs.mjs). Generic: no real building,
  // brand or business.
  biomes.push({
    id: 'oki-town', name: 'Okinawa Concrete Towns', color: '#e8e0c8',
    lots: {
      residential: { estate: [22, 28], low: [13, 18], medium: [14, 20], high: [24, 30] },
      commercial: { low: [10, 18], medium: [12, 20], high: [40, 50] },
      office: { low: [12, 20], medium: [18, 26], high: [30, 36] },
      industrial: { low: [18, 26], medium: [28, 36], high: [44, 56] },
    },
    // painted concrete (render, 'stucco', takes these paints): white and warm white most, cream,
    // pale grey, pale yellow, salmon, mint, sky blue; bare and rain-streaked concrete in their own greys
    wallColors: W('#f2f0ea:6,#ece6d8:4,#e8dcc0:3,#d8d8d2:3,#ede0a8:2,#e8c4b0:2,#cfe3d4:2,#c8dce4:2'),
    wallMaterials: W('stucco:7,weathered-concrete:3,concrete:1.5,tile-cladding:1'),
    // flat roofs with parapets, the slab painted grey, green or heat-shield white; red tile on the hips
    roofTypes: W('parapet:6,flat:3,hip:3'), roofColors: W('#9a9890:3,#6f8f7a:2,#e8e8e4:2'),
    roofMaterials: W('membrane:7,ryukyu-tile:3'),
    windowStyles: W('sliding-sash:7,jalousie:2,picture'),
    // aluminium frames: silver, white, bronze
    trimColors: W('#b9bcbf:5,#f0eee8:2,#5a4a3a:2'),
    treeSpecies: W('deigo:3,tropical-almond:3,fan-palm:3,ryukyu-pine:2,gajumaru:2,monkeypod,cycad'),
    shrubSpecies: W('hibiscus:4,bougainvillea:3,palmetto'),
    frontFence: { share: 0.8, styles: [['hana-block-wall', 4], ['block-wall-low', 2], ['hedge-hibiscus', 1]] },
    backFence: { share: 0.7, styles: [['block-wall', 1]] },
    garages: 0, // (carports on a concrete apron, never garages)
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp',
    gateShisa: 0.6, // (a pair of shisa on the gateposts of a walled front, garden.js)
    ishiganto: true, // (a stone plaque where a road ends at a T, furniture.js)
  });
  const OKT = PF('oki-town');
  // a concrete house: a paved apron at the front for the car, a door, water tanks on the roof
  const OKHOUSE = { driveway: 0, frontPad: true, backPorches: 'none', yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.9, shisa: 0.5, wallAc: 0.7 } };
  // a shop street: built to the line, wall to wall, roll shutters
  const OKWALL = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], shutters: 'rolling' };
  // a block of flats or offices set back on its own lot
  const OKBLOCK = { driveway: 0, yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]] };
  const NOPORCH = { porch: 0, chimney: 0, dormers: 0 };
  const OKI_SHOPS = W('general:4,liquor,takeout,soba,salon,phones');
  const OKC = ['stucco', 'weathered-concrete'];
  buildingTypes.push(
    // residential estate: the red-tile villa, the landowner's courtyard house
    T(Object.assign({ id: 'okt-tile-villa', name: 'Red-tile concrete villa (Okinawa)', grand: true, wings: 0.5, deepEaves: true, fills: OKT('residential/estate:3'), floors: [2, 2], floorHeight: 3.1, setbacks: { front: 6, side: 2, rear: 6 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco'] }, OKHOUSE, { yardTrees: [1, 3], odds: { porch: 0, chimney: 0, dormers: 0, shisa: 1, roofTank: 0.5, wallAc: 0.6 } })),
    T(Object.assign({ id: 'okt-court-house', name: "Landowner's courtyard house (Okinawa)", court: 0.7, fills: OKT('residential/estate:2'), floors: [1, 2], floorHeight: 3.0, setbacks: { front: 7, side: 2.5, rear: 6 }, minWidth: 12, maxWidth: 16, minDepth: 12, maxDepth: 15, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: OKC }, OKHOUSE, { yardTrees: [1, 3], odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.9, roofTerrace: 0.6, shisa: 0.7, wallAc: 0.6 } })),
    // residential low: the slab house, the two-storey concrete house, the red-tile house
    T(Object.assign({ id: 'okt-slab-house', name: 'Concrete-block slab house (Okinawa)', fills: OKT('residential/low:3'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 4, side: 1, rear: 3 }, minWidth: 8, maxWidth: 10, minDepth: 8, maxDepth: 11, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['jalousie', 'sliding-sash'], wallMaterials: ['weathered-concrete', 'weathered-concrete', 'stucco'] }, OKHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.95, rebarStubs: 0.35, hanaBlock: 0.5, shisa: 0.4, wallAc: 0.6 } })),
    T(Object.assign({ id: 'okt-rc-house', name: 'Two-storey concrete house with tanks on the roof (Okinawa)', shutters: 'rolling', shutterShare: 0.6, fills: OKT('residential/low:5'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4, side: 1, rear: 3 }, minWidth: 8, maxWidth: 10.5, minDepth: 8, maxDepth: 11, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'stucco', 'weathered-concrete', 'tile-cladding'] }, OKHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.9, roofTerrace: 0.5, rebarStubs: 0.3, outsideStair: 0.3, shisa: 0.4, wallAc: 0.8 } })),
    T(Object.assign({ id: 'okt-tile-house', name: 'Concrete house under a red-tile hip (Okinawa)', fills: OKT('residential/low:3,residential/estate:1'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4.5, side: 1.2, rear: 3 }, minWidth: 8, maxWidth: 10, minDepth: 8, maxDepth: 10.5, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco'] }, OKHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, shisa: 0.9, roofTank: 0.4, wallAc: 0.8 } })),
    // residential medium: the owner-over-rental block, a pair of terrace rentals
    T(Object.assign({ id: 'okt-owner-rental', name: 'Owner-over-rental block with an open stair (Okinawa)', tanks: [2, 3], shutters: 'rolling', shutterShare: 0.5, fills: OKT('residential/medium:4'), floors: [3, 4], floorHeight: 2.9, setbacks: { front: 3, side: 1, rear: 3 }, minWidth: 10, maxWidth: 12, minDepth: 11, maxDepth: 14, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'stucco', 'weathered-concrete'] }, OKBLOCK, { odds: { ...NOPORCH, outsideStair: 0.9, hanaBlock: 0.9, roofTank: 1, rebarStubs: 0.25, roofTerrace: 0.7, jpBalconies: 0.6, laundry: 0.6, shisa: 0.3, wallAc: 0.8 } })),
    T(Object.assign({ id: 'okt-rental-pair', name: 'Pair of two-storey terrace rentals (Okinawa)', semi: true, fills: OKT('residential/medium:2'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 3, side: 0, rear: 3 }, minWidth: 5.5, maxWidth: 7, minDepth: 8, maxDepth: 10, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'weathered-concrete'] }, OKHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 1, rebarStubs: 0.3, wallAc: 0.8 } })),
    // residential high: walk-up apartments, the mansion slab, prefectural housing
    T(Object.assign({ id: 'okt-walkup', name: 'Walk-up apartments (Okinawa)', tanks: [2, 3], shutters: 'rolling', shutterShare: 0.5, fills: OKT('residential/high:3,residential/medium:1'), floors: [4, 5], floorHeight: 2.9, setbacks: { front: 4, side: 2, rear: 4 }, minWidth: 16, maxWidth: 20, minDepth: 10, maxDepth: 12, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'weathered-concrete'] }, OKBLOCK, { odds: { ...NOPORCH, hanaBlock: 1, jpBalconies: 0.8, laundry: 0.7, roofTank: 1, wallAc: 0.6 } })),
    T(Object.assign({ id: 'okt-mansion', name: 'Mansion slab on the trunk road (Okinawa)', tallShare: 0.3, minLot: [24, 30], fills: OKT('residential/high:3'), floors: [8, 14], floorHeight: 2.95, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 16, maxWidth: 18, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco', 'tile-cladding'] }, OKBLOCK, { odds: { ...NOPORCH, jpBalconies: 1, laundry: 0.5, roofTank: 0.5, roofSign: 0.3 } })),
    T(Object.assign({ id: 'okt-public-housing', name: 'Prefectural housing block (Okinawa)', bigLot: true, tanks: [2, 3], fills: OKT('residential/high:2'), floors: [4, 5], floorHeight: 2.8, setbacks: { front: 6, side: 4, rear: 6 }, minWidth: 24, maxWidth: 28, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['weathered-concrete', 'stucco'] }, OKBLOCK, { yardTrees: [2, 4], odds: { ...NOPORCH, outsideStair: 0.6, jpBalconies: 0.8, laundry: 0.8, roofTank: 1, hanaBlock: 0.5 } })),
    // commercial low: the corner store, the soba shop (and the convenience store, shared)
    T(Object.assign({ id: 'okt-corner-store', name: 'Concrete corner store (Okinawa)', character: 'shop', trades: OKI_SHOPS, shutters: 'rolling', fills: OKT('commercial/low:4'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 0.5, side: 0.5, rear: 3 }, minWidth: 7, maxWidth: 9, minDepth: 9, maxDepth: 13, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete'] }, OKBLOCK, { odds: { frontOverhang: 0.7, vending: 1, roofTank: 0.8, rebarStubs: 0.2 } })),
    T(Object.assign({ id: 'okt-soba-shop', name: 'Okinawa soba shop (Okinawa)', character: 'restaurant', fills: OKT('commercial/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 3, side: 1, rear: 4 }, minWidth: 7, maxWidth: 8, minDepth: 9, maxDepth: 11, roofTypes: ['flat', 'hip'], roofMaterials: ['membrane', 'ryukyu-tile'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco'] }, OKBLOCK, { odds: { noren: 0.9, shisa: 0.5, roofTank: 0.6, vending: 0.3 } })),
    // commercial medium: the shop-house, the drive-in (and the pachinko hall, shared)
    T(Object.assign({ id: 'okt-shop-house', name: 'Shop-house with two floors of flats (Okinawa)', character: 'shop', trades: OKI_SHOPS, unitWidth: 6, fills: OKT('commercial/medium:4,commercial/low:1'), floors: [3, 3], floorHeight: 3.4, minWidth: 7, maxWidth: 12, minDepth: 12, maxDepth: 15, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete', 'tile-cladding'] }, OKWALL, { odds: { hanaBlock: 0.5, roofTank: 1, rebarStubs: 0.2, wallAc: 0.6, vending: 0.3 } })),
    T(Object.assign({ id: 'okt-drive-in', name: 'Drive-in diner on the trunk road (Okinawa)', character: 'restaurant', roadside: true, bigLot: true, fills: OKT('commercial/medium:2'), floors: [1, 1], floorHeight: 4.2, setbacks: { front: 6, side: 2, rear: 2 }, minWidth: 12, maxWidth: 16, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['picture', 'storefront'], wallMaterials: ['stucco', 'metal-panel'], wallColors: W('#f2f0ea:2,#e8c4b0,#c8dce4') }, OKBLOCK, { odds: { frontOverhang: 0.9, roofSign: 0.6 } })),
    // commercial high: the shopping centre, the business hotel, the car dealer
    T(Object.assign({ id: 'okt-shopping-center', name: 'Roadside shopping centre (Okinawa)', character: 'bigbox', roadside: true, minLot: [40, 50], fills: OKT('commercial/high:3'), floors: [1, 2], floorHeight: 5.0, setbacks: { front: 12, side: 3, rear: 4 }, minWidth: 30, maxWidth: 36, minDepth: 26, maxDepth: 32, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'stucco'] }, OKBLOCK)),
    T(Object.assign({ id: 'okt-business-hotel', name: 'Business hotel slab (Okinawa)', character: 'hotel', fills: OKT('commercial/high:3'), floors: [8, 11], floorHeight: 3.0, setbacks: { front: 4, side: 2, rear: 4 }, minWidth: 12, maxWidth: 16, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'ribbon'], wallMaterials: ['stucco', 'tile-cladding'] }, OKBLOCK, { odds: { roofSign: 0.8, roofTank: 0.3 } })),
    T(Object.assign({ id: 'okt-car-dealer', name: 'Car dealer and showroom (Okinawa)', character: 'shop', trades: W('general'), roadside: true, fills: OKT('commercial/high:2'), floors: [1, 2], floorHeight: 5.0, setbacks: { front: 14, side: 3, rear: 6 }, minWidth: 18, maxWidth: 26, minDepth: 14, maxDepth: 20, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'curtain-wall'], wallMaterials: ['glass', 'metal-panel'] }, OKBLOCK)),
    // office low: the house turned office, the farm co-op branch (and the police box, shared)
    T(Object.assign({ id: 'okt-house-office', name: 'Concrete house turned office (Okinawa)', character: 'office', fills: OKT('office/low:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4, side: 1, rear: 3 }, minWidth: 8, maxWidth: 10, minDepth: 8, maxDepth: 11, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: OKC }, OKHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.9, shisa: 0.3, wallAc: 0.8 } })),
    T(Object.assign({ id: 'okt-coop-office', name: 'Farm co-op branch office (Okinawa)', character: 'office', bigLot: true, fills: OKT('office/low:2'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 6, side: 2, rear: 5 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: OKC }, OKBLOCK, { odds: { roofTank: 0.7, hanaBlock: 0.4 } })),
    // office medium: the concrete office block, the clinic
    T(Object.assign({ id: 'okt-office-block', name: 'Concrete office block with breeze-block screens (Okinawa)', character: 'office', fills: OKT('office/medium:4'), floors: [4, 6], floorHeight: 3.7, setbacks: { front: 4, side: 2, rear: 4 }, minWidth: 12, maxWidth: 14, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete', 'concrete'] }, OKBLOCK, { odds: { hanaBlock: 0.6, roofTank: 0.6 } })),
    T(Object.assign({ id: 'okt-clinic', name: 'Clinic block (Okinawa)', character: 'office', fills: OKT('office/medium:3,commercial/medium:1'), floors: [3, 4], floorHeight: 3.6, setbacks: { front: 5, side: 2, rear: 5 }, minWidth: 10, maxWidth: 14, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['stucco', 'tile-cladding'] }, OKBLOCK, { odds: { roofTank: 0.6, wallAc: 0.6 } })),
    // office high: the civic office under deep eaves, the regional office tower
    T(Object.assign({ id: 'okt-civic-office', name: 'Civic office under deep eaves (Okinawa)', character: 'office', deepEaves: true, fills: OKT('office/high:2'), floors: [5, 8], floorHeight: 3.8, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 18, maxWidth: 22, minDepth: 16, maxDepth: 22, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'stucco'] }, OKBLOCK, { yardTrees: [2, 4] })),
    T(Object.assign({ id: 'okt-office-tower', name: 'Regional office tower (Okinawa)', character: 'office', minLot: [30, 36], fills: OKT('office/high:3'), floors: [9, 12], floorHeight: 3.7, setbacks: { front: 6, side: 4, rear: 5 }, minWidth: 20, maxWidth: 22, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['glass', 'metal-panel', 'stucco'] }, OKBLOCK)),
    // industrial: the auto shop, the block works (and the Quonset, shared), the warehouse, the
    // town distillery, the food plant
    T(Object.assign({ id: 'okt-auto-shop', name: 'Auto repair shop under roll shutters (Okinawa)', character: 'workshop', shutters: 'rolling', fills: OKT('industrial/low:3'), floors: [1, 1], floorHeight: 4.8, setbacks: { front: 5, side: 1.5, rear: 4 }, minWidth: 10, maxWidth: 16, minDepth: 12, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'weathered-concrete'] }, OKBLOCK, { odds: { roofTank: 0.5 } })),
    T(Object.assign({ id: 'okt-block-works', name: 'Concrete block works (Okinawa)', character: 'workshop', fills: OKT('industrial/low:2'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 6, side: 2, rear: 4 }, minWidth: 10, maxWidth: 14, minDepth: 12, maxDepth: 16, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete'] }, OKBLOCK)),
    T(Object.assign({ id: 'okt-warehouse', name: 'Concrete warehouse (Okinawa)', character: 'warehouse', fills: OKT('industrial/medium:3'), floors: [1, 2], floorHeight: 6.0, setbacks: { front: 6, side: 3, rear: 4 }, minWidth: 18, maxWidth: 24, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'weathered-concrete'] }, OKBLOCK)),
    T(Object.assign({ id: 'okt-distillery', name: 'Town distillery (Okinawa)', character: 'factory', fills: OKT('industrial/medium:2'), floors: [2, 2], floorHeight: 5.0, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 16, maxWidth: 22, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['industrial-grid', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete'] }, OKBLOCK, { odds: { smokestack: 0.3, roofTank: 0.8 } })),
    T(Object.assign({ id: 'okt-factory', name: 'Food and drinks plant (Okinawa)', character: 'factory', fills: OKT('industrial/high:3'), floors: [2, 3], floorHeight: 5.5, setbacks: { front: 8, side: 5, rear: 10 }, minWidth: 30, maxWidth: 40, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'metal-panel'] }, OKBLOCK, { odds: { smokestack: 0.4 } })),
  );
  // shared: the convenience store, the pachinko hall, the police box, the Quonset workshop, the
  // harbour warehouse and the distribution centre
  also('oki-town', [['jp-konbini', 'commercial/low:2'], ['tke-pachinko', 'commercial/medium:1'], ['jp-koban', 'office/low:1'], ['hnn-quonset', 'industrial/low:2'], ['hnw-harbor-warehouse', 'industrial/high:1.5'], ['distribution-center', 'industrial/high:1.5']]);
  // ---- Okinawa: Naha City & Arcades (OKINAWA_PACKS_PLAN.md phase 2) ----
  // The prefectural capital: the main shopping street with its canopies and blade signs, the
  // covered market arcades off it, mid-rise concrete apartment slabs, the new town's towers, the
  // port; Shuri's walled red-tile houses on the hill as its estate zone (under Shuri's 10 m
  // scenic cap). Shop streets get tall steel lamps and no wires (biome.shopLamps); the lanes keep
  // their concrete poles. Generic: no real building, brand or business.
  biomes.push({
    id: 'oki-naha', name: 'Naha City & Arcades', color: '#c04a3a',
    lots: {
      residential: { estate: [20, 26], low: [7, 15], medium: [12, 18], high: [24, 30] },
      commercial: { low: [6, 14], medium: [10, 20], high: [36, 44] },
      office: { low: [10, 18], medium: [18, 25], high: [30, 36] },
      industrial: { low: [16, 24], medium: [26, 36], high: [40, 55] },
    },
    wallColors: W('#f2f0ea:5,#ece6d8:4,#e8dcc0:3,#d8d8d2:3,#ede0a8,#e8c4b0,#c8dce4'),
    wallMaterials: W('stucco:6,weathered-concrete:2,concrete:1,tile-cladding:2,glass:2,metal-panel,coral-stone'),
    roofTypes: W('flat:6,parapet:3,hip:1'), roofColors: W('#9a9890:3,#6f8f7a:2,#e8e8e4:2'),
    roofMaterials: W('membrane:8,ryukyu-tile:2'),
    windowStyles: W('sliding-sash:6,ribbon:2,storefront,jalousie,curtain-wall'),
    trimColors: W('#b9bcbf:5,#f0eee8:2,#5a4a3a:2'),
    treeSpecies: W('fan-palm:4,deigo:3,tropical-almond:3,ryukyu-pine:2,gajumaru:2,coconut-palm'),
    shrubSpecies: W('hibiscus:4,bougainvillea:3'),
    frontFence: { share: 0.6, styles: [['hana-block-wall', 3], ['block-wall-low', 2], ['coral-wall', 1], ['hedge-hibiscus', 1]] },
    backFence: { share: 0.7, styles: [['block-wall', 1]] },
    garages: 0,
    garden: 'japanese',
    poles: 'jp-concrete',
    shopLamps: 'jp-tall', // (the shopping streets: tall steel lamps, the cables buried)
    sidewalks: 'pavers',
    trucks: 'jp',
    gateShisa: 0.6,
    ishiganto: true,
  });
  const OKN = PF('oki-naha');
  // a Shuri house: one storey of dark boards under a Ryukyu-tile hip with deep eaves and a front
  // verandah, a coral wall all round, the hinpun inside the gate, a shisa on the ridge
  const OKTILE = { deepEaves: true, driveway: 0, backPorches: 'none', yardTrees: [1, 2], notch: 0, porchKinds: [['full', 1]], frontFence: { share: 1, styles: [['coral-wall', 1]] }, trimColors: W('#3a2e24:3,#4a3a2c:2') };
  const NAHA_SHOPS = W('gifts:3,general:2,boutique,takeout,soba,izakaya');
  buildingTypes.push(
    // residential estate: the Shuri house, the hillside villa
    T(Object.assign({ id: 'okn-shuri-house', name: 'Shuri walled house under red tile (Okinawa)', fills: OKN('residential/estate:3'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 5, side: 3, rear: 6 }, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'stucco'] }, OKTILE, { odds: { porch: 1, chimney: 0, dormers: 0, hinpun: 0.8, shisa: 1, roofTank: 0.4 } })),
    T(Object.assign({ id: 'okn-hill-villa', name: 'Hillside concrete villa with a roof terrace (Okinawa)', fills: OKN('residential/estate:2'), floors: [2, 3], floorHeight: 3.0, setbacks: { front: 6, side: 2.5, rear: 6 }, minWidth: 11, maxWidth: 14, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco'] }, OKHOUSE, { yardTrees: [1, 3], odds: { porch: 0, chimney: 0, dormers: 0, roofTerrace: 0.8, roofTank: 0.8, shisa: 0.5, wallAc: 0.7 } })),
    // residential low: the narrow townhouse over its car bay, the Shuri concrete house
    T(Object.assign({ id: 'okn-townhouse', name: 'Narrow three-storey townhouse over a car bay (Okinawa)', carportUnder: true, foundation: 0, shutters: 'rolling', shutterShare: 0.6, fills: OKN('residential/low:4,residential/medium:1'), floors: [3, 3], floorHeight: 2.9, setbacks: { front: 1, side: 0.5, rear: 2 }, minWidth: 5, maxWidth: 6.2, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'tile-cladding', 'weathered-concrete'] }, OKHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 1, rebarStubs: 0.2, wallAc: 0.8 } })),
    T(Object.assign({ id: 'okn-shuri-rc', name: 'Shuri concrete house behind a coral wall (Okinawa)', bigLot: true, fills: OKN('residential/low:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 3, side: 1, rear: 3 }, minWidth: 8, maxWidth: 11, minDepth: 8, maxDepth: 9.5, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco'], frontFence: { share: 0.8, styles: [['coral-wall', 2], ['hana-block-wall', 1]] } }, OKHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.7, shisa: 0.8, wallAc: 0.7 } })),
    // residential medium: the tighter owner-over-rental block, a walk-up
    T(Object.assign({ id: 'okn-owner-rental', name: 'Four-storey owner-over-rental block (Naha)', tanks: [2, 3], shutters: 'rolling', shutterShare: 0.5, fills: OKN('residential/medium:4'), floors: [4, 4], floorHeight: 2.9, setbacks: { front: 2, side: 0.5, rear: 3 }, minWidth: 9, maxWidth: 11, minDepth: 11, maxDepth: 13, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'weathered-concrete', 'tile-cladding'] }, OKBLOCK, { odds: { ...NOPORCH, outsideStair: 0.8, hanaBlock: 0.8, roofTank: 1, rebarStubs: 0.2, roofTerrace: 0.6, jpBalconies: 0.6, laundry: 0.6, wallAc: 0.8 } })),
    T(Object.assign({ id: 'okn-walkup', name: 'Walk-up apartments on a double lot (Naha)', bigLot: true, tanks: [2, 3], shutters: 'rolling', shutterShare: 0.5, fills: OKN('residential/medium:2,residential/high:1'), floors: [4, 5], floorHeight: 2.9, setbacks: { front: 3, side: 1.5, rear: 3 }, minWidth: 14, maxWidth: 18, minDepth: 10, maxDepth: 12, roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'weathered-concrete'] }, OKBLOCK, { odds: { ...NOPORCH, hanaBlock: 1, jpBalconies: 0.8, laundry: 0.7, roofTank: 1, wallAc: 0.6 } })),
    // residential high: the apartment slab, the new town's condo tower, public housing
    T(Object.assign({ id: 'okn-slab', name: 'Apartment slab (Naha)', tallShare: 0.4, fills: OKN('residential/high:4'), floors: [7, 14], floorHeight: 2.95, setbacks: { front: 5, side: 3, rear: 5 }, minWidth: 16, maxWidth: 18, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco', 'tile-cladding', 'weathered-concrete'] }, OKBLOCK, { odds: { ...NOPORCH, jpBalconies: 1, laundry: 0.6, roofTank: 0.6, roofSign: 0.3 } })),
    T(Object.assign({ id: 'okn-condo-tower', name: 'New-town condo tower (Naha)', tallShare: 0.2, bigLot: true, minLot: [34, 30], fills: OKN('residential/high:2'), floors: [18, 30], floorHeight: 3.0, setbacks: { front: 6, side: 5, rear: 6 }, minWidth: 20, maxWidth: 24, minDepth: 16, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'curtain-wall'], wallMaterials: ['stucco', 'tile-cladding', 'glass'] }, OKBLOCK, { odds: { ...NOPORCH, jpBalconies: 1, laundry: 0.2 } })),
    T(Object.assign({ id: 'okn-public-housing', name: 'Public housing slab with stair towers (Naha)', bigLot: true, tanks: [2, 3], fills: OKN('residential/high:2'), floors: [6, 11], floorHeight: 2.85, setbacks: { front: 6, side: 4, rear: 6 }, minWidth: 24, maxWidth: 30, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['weathered-concrete', 'stucco'] }, OKBLOCK, { yardTrees: [2, 4], odds: { ...NOPORCH, outsideStair: 0.7, jpBalconies: 0.9, laundry: 0.8, roofTank: 0.8 } })),
    // commercial low: the arcade shop row, the izakaya (and the convenience store, shared)
    T(Object.assign({ id: 'okn-arcade-shop', name: 'Arcade shop with rooms over (Naha)', character: 'shop', trades: NAHA_SHOPS, unitWidth: 4.5, fills: OKN('commercial/low:4'), floors: [2, 3], floorHeight: 3.4, minWidth: 4.5, maxWidth: 6, minDepth: 10, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['stucco', 'tile-cladding', 'weathered-concrete'] }, OKWALL, { setbacks: { front: 0, side: 0, rear: 3 }, odds: { floorSigns: 0.4, roofTank: 0.7, rebarStubs: 0.2 } })),
    T(Object.assign({ id: 'okn-izakaya', name: 'Izakaya and bar under lanterns (Naha)', character: 'restaurant', trades: W('izakaya'), fills: OKN('commercial/low:3'), floors: [2, 2], floorHeight: 3.3, minWidth: 4.5, maxWidth: 6, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['stucco', 'weathered-concrete', 'jp-cedar-board'] }, OKWALL, { setbacks: { front: 0, side: 0, rear: 3 }, odds: { noren: 0.7, chochin: 0.9, floorSigns: 0.5, roofTank: 0.6 } })),
    // commercial medium: the main street's shop blocks under their canopies, the shop under offices
    T(Object.assign({ id: 'okn-main-street', name: 'Main-street shop block under a canopy (Naha)', character: 'shop', trades: NAHA_SHOPS, unitWidth: 6, tallShare: 0.3, fills: OKN('commercial/medium:4'), floors: [4, 8], floorHeight: 3.4, minWidth: 8, maxWidth: 10, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash', 'ribbon'], wallMaterials: ['tile-cladding', 'stucco', 'metal-panel'] }, OKWALL, { odds: { sidewalkCanopy: 1, tateKanban: 0.7, floorSigns: 0.7, roofSign: 0.4, roofTank: 0.4 } })),
    T(Object.assign({ id: 'okn-shop-office', name: 'Shop under offices (Naha)', character: 'shop', trades: NAHA_SHOPS, unitWidth: 8, fills: OKN('commercial/medium:3,office/low:1'), floors: [4, 6], floorHeight: 3.5, minWidth: 8, maxWidth: 10, minDepth: 13, maxDepth: 17, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'storefront'], wallMaterials: ['tile-cladding', 'stucco', 'concrete'] }, OKWALL, { odds: { sidewalkCanopy: 0.5, floorSigns: 0.6, roofTank: 0.4 } })),
    // commercial high: the department store, the tourist hotel, the new town's mall
    T(Object.assign({ id: 'okn-department-store', name: 'Department store on the main street (Naha)', character: 'shop', trades: W('general'), unitWidth: 12, minLot: [36, 44], fills: OKN('commercial/high:2'), floors: [7, 9], floorHeight: 4.4, minWidth: 26, maxWidth: 32, minDepth: 26, maxDepth: 34, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'small-punched'], wallMaterials: ['tile-cladding', 'metal-panel', 'stone'] }, OKWALL, { setbacks: { front: 0, side: 0, rear: 5 }, odds: { roofSign: 1, sidewalkCanopy: 0.6 } })),
    T(Object.assign({ id: 'okn-hotel', name: 'Tourist hotel slab (Naha)', character: 'hotel', fills: OKN('commercial/high:3'), floors: [10, 14], floorHeight: 3.1, setbacks: { front: 4, side: 2, rear: 5 }, minWidth: 16, maxWidth: 22, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'ribbon'], wallMaterials: ['stucco', 'tile-cladding'] }, OKBLOCK, { odds: { jpBalconies: 0.5, roofSign: 0.6 } })),
    T(Object.assign({ id: 'okn-mall', name: 'New-town shopping mall (Naha)', character: 'mall', minLot: [36, 44], fills: OKN('commercial/high:2'), floors: [3, 4], floorHeight: 5.0, setbacks: { front: 8, side: 3, rear: 6 }, minWidth: 28, maxWidth: 32, minDepth: 26, maxDepth: 30, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['curtain-wall', 'storefront'], wallMaterials: ['glass', 'metal-panel', 'stucco'] }, OKBLOCK)),
    // office low: the small office over a shop (and the police box, shared)
    T(Object.assign({ id: 'okn-office-over-shop', name: 'Small office over a shop (Naha)', character: 'office', fills: OKN('office/low:4'), floors: [3, 4], floorHeight: 3.5, minWidth: 7, maxWidth: 10, minDepth: 12, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['tile-cladding', 'stucco'] }, OKWALL, { setbacks: { front: 0, side: 0, rear: 3 }, odds: { floorSigns: 0.6, roofTank: 0.6 } })),
    // office medium: the concrete office with sun screens, the bank branch
    T(Object.assign({ id: 'okn-office-block', name: 'Concrete office with sun screens (Naha)', character: 'office', sunScreen: ['fins', 'hana-block'], fills: OKN('office/medium:4'), floors: [6, 9], floorHeight: 3.7, setbacks: { front: 3, side: 1.5, rear: 4 }, minWidth: 13, maxWidth: 15, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['concrete', 'stucco', 'weathered-concrete'] }, OKBLOCK, { odds: { roofTank: 0.4 } })),
    T(Object.assign({ id: 'okn-bank', name: 'Stone-clad bank branch (Naha)', character: 'bankhall', fills: OKN('office/medium:2,commercial/medium:1'), floors: [3, 5], floorHeight: 4.0, setbacks: { front: 3, side: 2, rear: 4 }, minWidth: 10, maxWidth: 13, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['stone', 'granite'] }, OKBLOCK)),
    // office high: the civic tower on its podium, the new town's office tower
    T(Object.assign({ id: 'okn-civic-tower', name: 'Civic tower with deep eaves and fins (Naha)', character: 'office', bigLot: true, deepEaves: true, sunScreen: 'fins', fills: OKN('office/high:2'), floors: [12, 15], floorHeight: 4.0, setbacks: { front: 10, side: 6, rear: 8 }, minWidth: 22, maxWidth: 28, minDepth: 16, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'stucco'] }, OKBLOCK, { yardTrees: [2, 4] })),
    T(Object.assign({ id: 'okn-office-tower', name: 'New-town office tower (Naha)', character: 'office', fills: OKN('office/high:3'), floors: [14, 20], floorHeight: 3.9, setbacks: { front: 8, side: 5, rear: 6 }, minWidth: 18, maxWidth: 20, minDepth: 18, maxDepth: 22, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'metal-panel'] }, OKBLOCK)),
    // industrial: the port workshop, the printing works, the cold store, the bus depot
    T(Object.assign({ id: 'okn-port-shop', name: 'Port workshop (Naha)', character: 'workshop', shutters: 'rolling', fills: OKN('industrial/low:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 5, side: 2, rear: 4 }, minWidth: 10, maxWidth: 12, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete'] }, OKBLOCK)),
    T(Object.assign({ id: 'okn-printworks', name: 'Printing works (Naha)', character: 'workshop', fills: OKN('industrial/low:2,industrial/medium:1'), floors: [2, 3], floorHeight: 4.0, setbacks: { front: 3, side: 1, rear: 4 }, minWidth: 12, maxWidth: 14, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['concrete', 'weathered-concrete'] }, OKBLOCK, { odds: { roofTank: 0.6 } })),
    T(Object.assign({ id: 'okn-cold-store', name: 'Cold store (Naha)', character: 'warehouse', fills: OKN('industrial/medium:3'), floors: [3, 4], floorHeight: 5.0, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 18, maxWidth: 20, minDepth: 20, maxDepth: 24, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel'] }, OKBLOCK)),
    T(Object.assign({ id: 'okn-bus-depot', name: 'Bus depot sheds (Naha)', character: 'warehouse', fills: OKN('industrial/high:3'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 10, side: 4, rear: 6 }, minWidth: 28, maxWidth: 32, minDepth: 30, maxDepth: 36, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'corrugated-metal'] }, OKBLOCK)),
  );
  // shared: the convenience store, the police box, the harbour warehouse, the distribution centre
  also('oki-naha', [['jp-konbini', 'commercial/low:1'], ['jp-koban', 'office/low:1'], ['hnw-harbor-warehouse', 'industrial/high:2'], ['distribution-center', 'industrial/high:1']]);
  // ---- Okinawa: Ryukyu Villages (OKINAWA_PACKS_PLAN.md phase 4) ----
  // The northern and outer-island villages: household compounds behind coral-stone walls, an open
  // gateway with the hinpun just inside, the main house under a low red-tile hip with its amahaji
  // eave across the front and the kitchen house (toora) on its west side, all inside a ring of fukugi
  // windbreak trees; white coral-sand lanes; concrete houses beside the old ones since the war;
  // sugarcane to the edge of the village. Nothing over four storeys (13.5 m).
  biomes.push({
    id: 'oki-village', name: 'Ryukyu Villages', color: '#b5482f',
    lots: {
      residential: { estate: [24, 30], low: [16, 22], medium: [16, 22], high: [26, 32] },
      commercial: { low: [12, 18], medium: [14, 20], high: [44, 54] },
      office: { low: [16, 22], medium: [22, 30], high: [34, 40] },
      industrial: { low: [34, 44], medium: [30, 40], high: [50, 62] },
    },
    wallColors: W('#f2f0ea:5,#ece6d8:4,#e8dcc0:3,#d8d8d2:2,#cfe3d4,#e8c4b0'),
    wallMaterials: W('jp-cedar-board:4,stucco:4,weathered-concrete:2,coral-stone:1'),
    roofTypes: W('hip:6,flat:3,parapet:1'), roofColors: W('#9a9890:3,#6f8f7a:2,#e8e8e4:2'),
    roofMaterials: W('ryukyu-tile:6,membrane:3'),
    windowStyles: W('sliding-sash:6,jalousie:2,jp-lattice:2'),
    trimColors: W('#4a3a2c:4,#8a857c:2,#f0eee8:2'),
    treeSpecies: W('fukugi:6,gajumaru:2,ryukyu-pine:2,deigo:2,cycad:2,banana:2,pandanus'),
    shrubSpecies: W('hibiscus:4,bougainvillea:2,palmetto'),
    frontFence: { share: 0.95, styles: [['coral-wall', 6], ['hedge-hibiscus', 1]] },
    backFence: { share: 0.9, styles: [['coral-wall', 1]] },
    windbreak: { species: 'fukugi', share: 0.8, spacing: 2.5 }, // (a row inside the side and back walls, treegen.js)
    garages: 0,
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp',
    gateShisa: 0.5,
    ishiganto: true,
  });
  const OKV = PF('oki-village');
  // a village house: no car apron, a door with steps, the compound wall all round
  const VHOUSE = { driveway: 0, backPorches: 'none', yardTrees: [1, 2], notch: 0, porchKinds: [['door', 1]] };
  // the old timber house: dark boards under a low red-tile hip with deep eaves and the amahaji
  const VOLD = Object.assign({}, VHOUSE, { deepEaves: true, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board'], trimColors: W('#4a3a2c:3,#3a2e24:2') });
  const VBLOCK = { driveway: 0, yardTrees: [0, 1], notch: 0, porchKinds: [['door', 1]] };
  const VSHOPS = W('general:5,liquor:2,takeout');
  buildingTypes.push(
    // residential estate: the old family compound, the headman's house
    T(Object.assign({ id: 'okv-old-compound', name: 'Old family compound under red tile (Ryukyu village)', kitchenHouse: 1, fills: OKV('residential/estate:4'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 7, side: 4, rear: 7 }, minWidth: 11, maxWidth: 13, minDepth: 8, maxDepth: 10 }, VOLD, { odds: { porch: 0, chimney: 0, dormers: 0, amahaji: 1, hinpun: 1, shisa: 1, roofTank: 0.3 } })),
    T(Object.assign({ id: 'okv-headman-house', name: "Headman's house (Ryukyu village)", kitchenHouse: 1, wings: 0.4, grand: true, fills: OKV('residential/estate:2'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 8, side: 4, rear: 7 }, minWidth: 13, maxWidth: 16, minDepth: 9, maxDepth: 11 }, VOLD, { odds: { porch: 0, chimney: 0, dormers: 0, amahaji: 1, hinpun: 1, shisa: 1 } })),
    // residential low: the red-tile village house, the flat-roof concrete house, concrete under red tile
    T(Object.assign({ id: 'okv-tile-house', name: 'Red-tile village house with its kitchen house (Ryukyu village)', kitchenHouse: 0.7, fills: OKV('residential/low:4'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 9, maxWidth: 11, minDepth: 7.5, maxDepth: 9 }, VOLD, { odds: { porch: 0, chimney: 0, dormers: 0, amahaji: 0.9, hinpun: 0.9, shisa: 0.9 } })),
    T(Object.assign({ id: 'okv-rc-house', name: 'Flat-roof concrete village house (Ryukyu village)', fills: OKV('residential/low:3'), floors: [1, 2], floorHeight: 2.9, setbacks: { front: 5, side: 2, rear: 4 }, minWidth: 8, maxWidth: 10, minDepth: 8, maxDepth: 10, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['jalousie', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete'] }, VHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.9, rebarStubs: 0.3, hinpun: 0.4, shisa: 0.6, wallAc: 0.6 } })),
    T(Object.assign({ id: 'okv-rc-tile-house', name: 'Concrete house under red tile (Ryukyu village)', fills: OKV('residential/low:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 5, side: 2, rear: 4 }, minWidth: 9, maxWidth: 11, minDepth: 8, maxDepth: 10, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco'] }, VHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, shisa: 0.9, hinpun: 0.5, wallAc: 0.6 } })),
    // residential medium: the two-family concrete house, the guest house in a red-tile house
    T(Object.assign({ id: 'okv-two-family', name: 'Two-family concrete house with an outside stair (Ryukyu village)', fills: OKV('residential/medium:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 4, side: 1.5, rear: 4 }, minWidth: 9, maxWidth: 11, minDepth: 9, maxDepth: 11, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'weathered-concrete'] }, VHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, outsideStair: 0.9, roofTank: 1, hanaBlock: 0.5, shisa: 0.4, wallAc: 0.7 } })),
    T(Object.assign({ id: 'okv-guesthouse', name: 'Guest house in a red-tile house (Ryukyu village)', kitchenHouse: 0.5, fills: OKV('residential/medium:2'), floors: [1, 2], floorHeight: 3.1, setbacks: { front: 5, side: 2.5, rear: 4 }, minWidth: 10, maxWidth: 12, minDepth: 8, maxDepth: 10, wallMaterials: ['jp-cedar-board', 'stucco'] }, VOLD, { odds: { porch: 0, chimney: 0, dormers: 0, amahaji: 0.8, hinpun: 0.7, shisa: 1 } })),
    // residential high: teachers' and municipal housing, village rental apartments
    T(Object.assign({ id: 'okv-teachers-housing', name: "Teachers' and municipal housing (Ryukyu village)", tanks: [2, 3], fills: OKV('residential/high:3'), floors: [3, 3], floorHeight: 2.8, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 18, maxWidth: 22, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'weathered-concrete'] }, VBLOCK, { odds: { porch: 0, chimney: 0, dormers: 0, outsideStair: 0.7, hanaBlock: 0.8, roofTank: 1, jpBalconies: 0.5, laundry: 0.6 } })),
    T(Object.assign({ id: 'okv-rentals', name: 'Village rental apartments (Ryukyu village)', fills: OKV('residential/high:2'), floors: [2, 3], floorHeight: 2.8, setbacks: { front: 5, side: 2, rear: 5 }, minWidth: 14, maxWidth: 18, minDepth: 9, maxDepth: 11, roofTypes: ['flat', 'hip'], roofMaterials: ['membrane', 'ryukyu-tile'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco'] }, VBLOCK, { odds: { porch: 0, chimney: 0, dormers: 0, jpBalconies: 0.9, laundry: 0.5, roofTank: 0.6 } })),
    // commercial low: the co-op store, the soba shop in a red-tile house
    T(Object.assign({ id: 'okv-coop-store', name: 'Village co-op store (Ryukyu village)', character: 'shop', trades: VSHOPS, shutters: 'rolling', fills: OKV('commercial/low:4'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 3, side: 1.5, rear: 4 }, minWidth: 9, maxWidth: 12, minDepth: 9, maxDepth: 12, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete'] }, VBLOCK, { odds: { frontOverhang: 0.8, vending: 1, roofTank: 0.8 } })),
    T(Object.assign({ id: 'okv-soba-house', name: 'Soba shop in a red-tile house (Ryukyu village)', character: 'restaurant', fills: OKV('commercial/low:3'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 5, side: 2, rear: 5 }, minWidth: 9, maxWidth: 11, minDepth: 8, maxDepth: 10 }, VOLD, { odds: { porch: 0, chimney: 0, dormers: 0, amahaji: 1, noren: 0.9, shisa: 1 } })),
    // commercial medium: the shop under rooms, the café in a red-tile house
    T(Object.assign({ id: 'okv-shop-house', name: 'Shop under rooms (Ryukyu village)', character: 'shop', trades: VSHOPS, shutters: 'rolling', fills: OKV('commercial/medium:3'), floors: [2, 2], floorHeight: 3.3, setbacks: { front: 2, side: 1, rear: 4 }, minWidth: 8, maxWidth: 11, minDepth: 10, maxDepth: 13, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete'] }, VBLOCK, { odds: { frontOverhang: 0.7, roofTank: 1, hanaBlock: 0.4, wallAc: 0.6 } })),
    T(Object.assign({ id: 'okv-tile-cafe', name: 'Café in a red-tile house (Ryukyu village)', character: 'restaurant', fills: OKV('commercial/medium:2'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 10 }, VOLD, { yardTrees: [1, 3], odds: { porch: 0, chimney: 0, dormers: 0, amahaji: 1, hinpun: 0.6, shisa: 1 } })),
    // commercial high: the farmers' market, the red-tile resort lodge
    T(Object.assign({ id: 'okv-farm-market', name: "Farmers' market under red tile (Ryukyu village)", character: 'strip', roadside: true, minLot: [36, 44], fills: OKV('commercial/high:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 14, side: 3, rear: 4 }, minWidth: 24, maxWidth: 32, minDepth: 14, maxDepth: 18, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'weathered-concrete'] }, VBLOCK)),
    T(Object.assign({ id: 'okv-resort-lodge', name: 'Red-tile resort lodge (Ryukyu village)', character: 'hotel', wings: 0.6, fills: OKV('commercial/high:2'), floors: [2, 3], floorHeight: 3.2, setbacks: { front: 8, side: 4, rear: 8 }, minWidth: 24, maxWidth: 32, minDepth: 12, maxDepth: 16, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco'] }, VBLOCK, { yardTrees: [2, 4], odds: { shisa: 1, jpBalconies: 0.6 } })),
    // office low: the community hall, the post office
    T(Object.assign({ id: 'okv-community-hall', name: 'Community hall under red tile (Ryukyu village)', character: 'office', fills: OKV('office/low:3,office/medium:1'), floors: [1, 2], floorHeight: 3.8, setbacks: { front: 9, side: 3, rear: 5 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco'] }, VBLOCK, { odds: { shisa: 0.8 } })),
    T(Object.assign({ id: 'okv-post-office', name: 'Post office and agency (Ryukyu village)', character: 'office', fills: OKV('office/low:2'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 6, side: 2, rear: 5 }, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['stucco'] }, VBLOCK, { odds: { roofTank: 0.7 } })),
    // office medium: the village office (and the farm co-op office, shared)
    T(Object.assign({ id: 'okv-village-office', name: 'Village office with red-tile hips (Ryukyu village)', character: 'office', deepEaves: true, fills: OKV('office/medium:3'), floors: [2, 3], floorHeight: 3.8, setbacks: { front: 10, side: 5, rear: 8 }, minWidth: 16, maxWidth: 22, minDepth: 12, maxDepth: 16, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['concrete', 'stucco', 'coral-stone'] }, VBLOCK, { yardTrees: [2, 4], odds: { shisa: 0.6 } })),
    // office high: the modernist town hall, the agricultural research station
    T(Object.assign({ id: 'okv-town-hall', name: 'Okinawan modernist town hall (Ryukyu village)', character: 'office', sunScreen: 'hana-block', minLot: [34, 40], fills: OKV('office/high:3'), floors: [3, 3], floorHeight: 3.8, setbacks: { front: 10, side: 6, rear: 8 }, minWidth: 22, maxWidth: 28, minDepth: 18, maxDepth: 22, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'weathered-concrete'] }, VBLOCK, { yardTrees: [2, 4], odds: { roofTerrace: 0.6 } })),
    T(Object.assign({ id: 'okv-research-station', name: 'Agricultural research station (Ryukyu village)', character: 'office', fills: OKV('office/high:2'), floors: [2, 3], floorHeight: 3.8, setbacks: { front: 10, side: 5, rear: 8 }, minWidth: 18, maxWidth: 24, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['stucco', 'weathered-concrete'] }, VBLOCK, { yardTrees: [2, 4], odds: { roofTank: 0.8 } })),
    // industrial low: the pottery with its climbing kiln, the cane farm (and the Quonset, shared)
    T(Object.assign({ id: 'okv-pottery', name: 'Pottery with a climbing kiln (Ryukyu village)', character: 'workshop', roadside: true, fills: OKV('industrial/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 6, side: 3, rear: 11 }, minWidth: 10, maxWidth: 14, minDepth: 8, maxDepth: 10, roofTypes: ['hip', 'gable'], roofMaterials: ['ryukyu-tile'], windowStyles: ['sliding-sash'], wallMaterials: ['jp-cedar-board', 'stucco'] }, VBLOCK, { odds: { climbingKiln: 1, shisa: 0.8 } })),
    T(Object.assign({ id: 'okv-cane-farm', name: 'Cane farm and shed (Ryukyu village)', character: 'canefield', inland: true, fills: OKV('industrial/low:3'), floors: [1, 1], floorHeight: 4.5, setbacks: { front: 10, side: 3, rear: 3 }, minWidth: 10, maxWidth: 14, minDepth: 8, maxDepth: 11, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'concrete'] }, VBLOCK)),
    // industrial medium: the awamori distillery, the cane collection yard
    T(Object.assign({ id: 'okv-distillery', name: 'Awamori distillery under red tile (Ryukyu village)', character: 'factory', fills: OKV('industrial/medium:3'), floors: [1, 2], floorHeight: 5.0, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 12, maxDepth: 16, roofTypes: ['hip'], roofMaterials: ['ryukyu-tile'], windowStyles: ['industrial-grid', 'sliding-sash'], wallMaterials: ['stucco', 'coral-stone'] }, VBLOCK, { odds: { smokestack: 0.4, shisa: 0.8 } })),
    T(Object.assign({ id: 'okv-cane-yard', name: 'Cane collection yard (Ryukyu village)', character: 'warehouse', fills: OKV('industrial/medium:2'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 10, side: 4, rear: 6 }, minWidth: 16, maxWidth: 24, minDepth: 12, maxDepth: 18, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete'] }, VBLOCK)),
    // industrial high: the sugar mill, the feed and fertiliser plant
    T(Object.assign({ id: 'okv-sugar-mill', name: 'Sugar mill with its stack (Ryukyu village)', character: 'factory', minLot: [48, 58], fills: OKV('industrial/high:3'), floors: [2, 2], floorHeight: 6.0, setbacks: { front: 10, side: 6, rear: 12 }, minWidth: 26, maxWidth: 34, minDepth: 20, maxDepth: 28, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'concrete', 'weathered-concrete'] }, VBLOCK, { odds: { smokestack: 1 } })),
    T(Object.assign({ id: 'okv-feed-plant', name: 'Feed and fertiliser plant (Ryukyu village)', character: 'factory', fills: OKV('industrial/high:2'), floors: [2, 2], floorHeight: 5.5, setbacks: { front: 8, side: 5, rear: 10 }, minWidth: 22, maxWidth: 30, minDepth: 18, maxDepth: 24, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['concrete', 'metal-panel'] }, VBLOCK)),
  );
  // shared: the convenience store, the police box, the farm co-op office, the Quonset workshop
  also('oki-village', [['jp-konbini', 'commercial/low:1'], ['jp-koban', 'office/low:1'], ['okt-coop-office', 'office/medium:2'], ['hnn-quonset', 'industrial/low:1']]);
  // ---- Okinawa: Base Towns & Resort Coast (OKINAWA_PACKS_PLAN.md phase 5) ----
  // The west-coast strip beside the bases and up the coral coast: from the late 1950s private
  // builders put up flat-roofed concrete-block "foreign houses" for US personnel, one storey on open
  // lawns, many now cafés and shops; the gate streets of licensed bars and restaurants with English
  // signs and neon; the seaside resort mall; resort hotels and condos on the coast; used-car lots,
  // surplus warehouses and a fuel depot's tank yard. The bases themselves are not modelled: the
  // base-fence lets the user draw their edge. Nothing over 13 storeys (42 m). Generic: no real
  // building, brand or business.
  biomes.push({
    id: 'oki-coast', name: 'Okinawa Base Towns & Resort Coast', color: '#5aa0c8',
    lots: {
      residential: { estate: [24, 30], low: [18, 22], medium: [16, 24], high: [28, 34] },
      commercial: { low: [8, 16], medium: [12, 20], high: [50, 60] },
      office: { low: [18, 22], medium: [20, 28], high: [30, 36] },
      industrial: { low: [20, 28], medium: [30, 40], high: [45, 60] },
    },
    // white block repainted pastel; the bars in strong colours
    wallColors: W('#f4f2ec:6,#c8dce4:2,#cfe3d4:2,#ede0a8:2,#e8c4b0:2,#d84a3a,#2f6f9a,#e8b040,#ece6d8:3'),
    wallMaterials: W('stucco:7,concrete:2,weathered-concrete:1.5'),
    roofTypes: W('flat:7,parapet:2,hip:2'), roofColors: W('#9a9890:3,#e8e8e4:3,#6f8f7a'),
    roofMaterials: W('membrane:7,ryukyu-tile:2'),
    windowStyles: W('sliding-sash:4,jalousie:3,picture:2'),
    trimColors: W('#b9bcbf:4,#f0eee8:3,#2f6f9a'),
    treeSpecies: W('fan-palm:5,coconut-palm:3,tropical-almond:3,monkeypod:2,pandanus:2,deigo,cycad'),
    shrubSpecies: W('hibiscus:4,bougainvillea:3,palmetto'),
    // the foreign houses stand on open lawns: few front walls
    frontFence: { share: 0.3, styles: [['block-wall-low', 2], ['hedge-hibiscus', 2], ['chain-link', 1]] },
    backFence: { share: 0.6, styles: [['block-wall', 2], ['chain-link', 1]] },
    garages: 0,
    poles: 'jp-concrete',
    trucks: 'jp-port',
    gateShisa: 0.2,
    ishiganto: true,
  });
  const OKCO = PF('oki-coast');
  // a foreign house: one storey of painted block under a flat slab with a low parapet, jalousie
  // windows, a drive to the side, open lawn round it
  const FHOUSE = { driveway: 3, backPorches: 'none', yardTrees: [1, 3], notch: 0, porchKinds: [['door', 2], ['stoop', 1]], roofTypes: ['parapet', 'flat'], roofMaterials: ['membrane'], windowStyles: ['jalousie', 'jalousie', 'sliding-sash', 'picture'], wallMaterials: ['stucco'] };
  const CWALL = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], shutters: 'rolling', shutterShare: 0.3 };
  const CBLOCK = { driveway: 0, yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]] };
  const GATE_SHOPS = W('fashion:2,bar:2,tattoo,gifts,surplus,takeout');
  buildingTypes.push(
    // residential estate: the foreign house on its lawn, the resort villa with its pool
    T(Object.assign({ id: 'okc-foreign-house', name: 'Foreign house on a lawn, 1958-1972 (Okinawa base towns)', fills: OKCO('residential/estate:4'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 9, side: 4, rear: 8 }, minWidth: 11, maxWidth: 14, minDepth: 8, maxDepth: 10 }, FHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.6, wallAc: 0.7, pool: 0.1 } })),
    T(Object.assign({ id: 'okc-resort-villa', name: 'Resort villa with a pool (Okinawa coast)', grand: true, wings: 0.5, fills: OKCO('residential/estate:2'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 7, side: 4, rear: 13 }, minWidth: 12, maxWidth: 16, minDepth: 9, maxDepth: 12, roofTypes: ['hip', 'flat'], roofMaterials: ['ryukyu-tile', 'membrane'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['stucco'] }, CBLOCK, { yardTrees: [1, 3], odds: { porch: 0, chimney: 0, dormers: 0, pool: 0.95, shisa: 0.5, jpBalconies: 0.5 } })),
    // residential low: the foreign-house duplex (and the town's two-storey concrete house, shared)
    T(Object.assign({ id: 'okc-foreign-duplex', name: 'Foreign-house duplex, 1960-1972 (Okinawa base towns)', semi: true, fills: OKCO('residential/low:4'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 7, side: 0, rear: 6 }, minWidth: 7, maxWidth: 9, minDepth: 8, maxDepth: 10 }, FHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.5, wallAc: 0.7 } })),
    T(Object.assign({ id: 'okc-pastel-house', name: 'Repainted foreign house, now a family home (Okinawa base towns)', fills: OKCO('residential/low:2'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 9, maxWidth: 11, minDepth: 8, maxDepth: 10 }, FHOUSE, { odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.8, rebarStubs: 0.2, wallAc: 0.8, shisa: 0.3 } })),
    // residential medium: the foreign-house terrace, off-base family apartments
    T(Object.assign({ id: 'okc-foreign-terrace', name: 'Foreign-house terrace, 1962-1975 (Okinawa base towns)', rowHouse: true, fills: OKCO('residential/medium:3'), floors: [1, 2], floorHeight: 3.0, setbacks: { front: 6, side: 0, rear: 6 }, minWidth: 6, maxWidth: 8, minDepth: 9, maxDepth: 11 }, FHOUSE, { driveway: 0, odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.7, wallAc: 0.8 } })),
    T(Object.assign({ id: 'okc-offbase-apartments', name: 'Off-base family apartments (Okinawa base towns)', tanks: [2, 3], fills: OKCO('residential/medium:3'), floors: [3, 3], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 10, maxDepth: 13, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco', 'concrete'] }, CBLOCK, { odds: { porch: 0, chimney: 0, dormers: 0, jpBalconies: 1, hanaBlock: 0.4, roofTank: 0.8, wallAc: 0.9 } })),
    // residential high: the off-base mansion block, the resort condo
    T(Object.assign({ id: 'okc-mansion', name: 'Off-base mansion block with ocean balconies (Okinawa coast)', minLot: [28, 34], fills: OKCO('residential/high:3'), floors: [6, 10], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 18, maxWidth: 24, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco', 'tile-cladding'] }, CBLOCK, { odds: { porch: 0, chimney: 0, dormers: 0, jpBalconies: 1, roofTank: 0.4, wallAc: 0.9 } })),
    T(Object.assign({ id: 'okc-resort-condo', name: 'Resort condominium with a pool (Okinawa coast)', fills: OKCO('residential/high:2'), floors: [8, 12], floorHeight: 3.1, setbacks: { front: 10, side: 5, rear: 12 }, minWidth: 20, maxWidth: 26, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['picture', 'curtain-wall'], wallMaterials: ['stucco', 'concrete'] }, CBLOCK, { yardTrees: [2, 4], odds: { porch: 0, chimney: 0, dormers: 0, jpBalconies: 1, pool: 0.8 } })),
    // commercial low: the A-sign bar, the taco-rice and burger diner, the dive shop
    T(Object.assign({ id: 'okc-asign-bar', name: 'A-sign bar with neon, 1953- (Okinawa gate street)', character: 'shop', trades: W('bar:4,diner,takeout'), fills: OKCO('commercial/low:4'), floors: [2, 2], floorHeight: 3.4, minWidth: 6, maxWidth: 8, minDepth: 11, maxDepth: 14, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['stucco', 'concrete'], wallColors: W('#d84a3a,#2f6f9a,#e8b040,#1e2a3a,#f4f2ec:2,#3a8a6a') }, CWALL, { odds: { neon: 1, wallAc: 0.6 } })),
    T(Object.assign({ id: 'okc-diner', name: 'Taco-rice and burger diner (Okinawa base towns)', character: 'restaurant', fills: OKCO('commercial/low:3'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 12, side: 1.5, rear: 4 }, minWidth: 8, maxWidth: 12, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'picture'], wallMaterials: ['stucco'], wallColors: W('#f4f2ec:3,#c8302a,#2a8a8a,#e8c43a') }, CBLOCK, { odds: { neon: 0.4 } })),
    T(Object.assign({ id: 'okc-dive-shop', name: 'Dive and surf shop (Okinawa coast)', character: 'shop', trades: W('dive:3,gifts'), fills: OKCO('commercial/low:2'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 3, side: 1, rear: 4 }, minWidth: 7, maxWidth: 9, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'jalousie'], wallMaterials: ['stucco'] }, CBLOCK, { yardTrees: [0, 1], odds: { roofTank: 0.6 } })),
    // commercial medium: the gate street's shop blocks, the foreign house turned café
    T(Object.assign({ id: 'okc-gate-street', name: 'Gate-street shop block with English signs (Okinawa base towns)', character: 'shop', trades: GATE_SHOPS, fills: OKCO('commercial/medium:4'), floors: [2, 3], floorHeight: 3.4, minWidth: 8, maxWidth: 12, minDepth: 12, maxDepth: 16, roofTypes: ['flat', 'parapet'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'sliding-sash', 'jalousie'], wallMaterials: ['stucco', 'concrete', 'weathered-concrete'] }, CWALL, { odds: { neon: 0.5, roofTank: 0.7, wallAc: 0.7, hanaBlock: 0.3 } })),
    T(Object.assign({ id: 'okc-foreign-cafe', name: 'Foreign house turned café (Okinawa base towns)', character: 'restaurant', fills: OKCO('commercial/medium:3'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 8, side: 3, rear: 6 }, minWidth: 10, maxWidth: 13, minDepth: 8, maxDepth: 10, wallColors: W('#c8dce4,#cfe3d4,#ede0a8,#e8c4b0,#f4f2ec') }, FHOUSE, { driveway: 0, yardTrees: [1, 2], odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.5 } })),
    // commercial high: the seaside resort mall, the resort hotel (and the business hotel, shared)
    T(Object.assign({ id: 'okc-resort-mall', name: 'Seaside resort mall (Okinawa coast)', character: 'plaza', minLot: [50, 60], fills: OKCO('commercial/high:3'), floors: [2, 3], floorHeight: 5.0, setbacks: { front: 10, side: 3, rear: 5 }, minWidth: 28, maxWidth: 40, minDepth: 18, maxDepth: 26, roofTypes: ['flat', 'hip'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['storefront', 'curtain-wall'], wallMaterials: ['stucco'], wallColors: W('#e8b040,#d84a3a,#2f6f9a,#3a9a7a,#f4f2ec:2,#c86aa8') }, CBLOCK)),
    T(Object.assign({ id: 'okc-resort-hotel', name: 'Resort hotel on the coral coast (Okinawa coast)', character: 'hotel', wings: 0.7, minLot: [50, 60], fills: OKCO('commercial/high:3'), floors: [8, 13], floorHeight: 3.1, setbacks: { front: 15, side: 6, rear: 10 }, minWidth: 32, maxWidth: 44, minDepth: 14, maxDepth: 18, roofTypes: ['flat', 'hip'], roofMaterials: ['membrane', 'ryukyu-tile'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['stucco'], wallColors: W('#f4f2ec:4,#ece6d8:3,#e8dcc0:2') }, CBLOCK, { yardTrees: [2, 5], odds: { jpBalconies: 1, roofTank: 0.3 } })),
    // office low: the foreign house turned office, the rental and real-estate office
    T(Object.assign({ id: 'okc-foreign-office', name: 'Foreign house turned office (Okinawa base towns)', character: 'office', fills: OKCO('office/low:3'), floors: [1, 1], floorHeight: 3.0, setbacks: { front: 7, side: 3, rear: 6 }, minWidth: 10, maxWidth: 13, minDepth: 8, maxDepth: 10 }, FHOUSE, { driveway: 0, odds: { porch: 0, chimney: 0, dormers: 0, roofTank: 0.6, wallAc: 0.8 } })),
    T(Object.assign({ id: 'okc-rental-office', name: 'Rental and real-estate office (Okinawa base towns)', character: 'office', fills: OKCO('office/low:2'), floors: [1, 2], floorHeight: 3.6, setbacks: { front: 4, side: 1.5, rear: 4 }, minWidth: 8, maxWidth: 11, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'picture'], wallMaterials: ['stucco', 'concrete'] }, CBLOCK, { odds: { roofTank: 0.6, wallAc: 0.8 } })),
    // office medium: the off-base office block (and the town's, shared)
    T(Object.assign({ id: 'okc-office-block', name: 'Off-base office block (Okinawa base towns)', character: 'office', fills: OKCO('office/medium:3'), floors: [3, 5], floorHeight: 3.7, setbacks: { front: 5, side: 2, rear: 5 }, minWidth: 14, maxWidth: 20, minDepth: 12, maxDepth: 16, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'curtain-wall'], wallMaterials: ['concrete', 'stucco', 'glass'] }, CBLOCK, { odds: { roofTank: 0.4 } })),
    // office high: the hotel and office complex (and the town's tower, shared)
    T(Object.assign({ id: 'okc-office-complex', name: 'Hotel and office complex on a podium (Okinawa coast)', character: 'office', minLot: [30, 36], fills: OKCO('office/high:3'), floors: [6, 9], floorHeight: 3.8, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 20, maxWidth: 26, minDepth: 16, maxDepth: 20, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['curtain-wall', 'ribbon'], wallMaterials: ['glass', 'concrete', 'metal-panel'] }, CBLOCK)),
    T(Object.assign({ id: 'okc-civic-center', name: 'Base-town civic centre with sun screens (Okinawa base towns)', character: 'office', sunScreen: 'hana-block', minLot: [28, 34], fills: OKCO('office/high:2'), floors: [4, 6], floorHeight: 3.8, setbacks: { front: 10, side: 5, rear: 6 }, minWidth: 20, maxWidth: 26, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'stucco'] }, CBLOCK, { yardTrees: [2, 4], odds: { roofTerrace: 0.4 } })),
    // industrial low: the used-car lot (and the town's auto shop and the Quonset hut, shared)
    T(Object.assign({ id: 'okc-car-lot', name: 'Used-car lot with its office cabin (Okinawa base towns)', character: 'carlot', fills: OKCO('industrial/low:3'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 16, side: 2, rear: 3 }, minWidth: 6, maxWidth: 9, minDepth: 5, maxDepth: 7, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'metal-panel'] }, CBLOCK, { yardTrees: [0, 0] })),
    // industrial medium: the surplus and supply warehouse (and the hotel laundry, shared)
    T(Object.assign({ id: 'okc-surplus-warehouse', name: 'Surplus and supply warehouse (Okinawa base towns)', character: 'warehouse', fills: OKCO('industrial/medium:3'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 10, side: 3, rear: 4 }, minWidth: 16, maxWidth: 24, minDepth: 14, maxDepth: 20, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'weathered-concrete'] }, CBLOCK, { yardTrees: [0, 0] })),
    // industrial high: the fuel depot's tank yard (and the harbour warehouse, shared)
    T(Object.assign({ id: 'okc-tank-farm', name: 'Fuel depot: storage tanks in a bund behind the office (Okinawa coast)', character: 'workshop', minLot: [45, 60], fills: OKCO('industrial/high:3'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 8, side: 3, rear: 36 }, minWidth: 10, maxWidth: 14, minDepth: 8, maxDepth: 10, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'industrial-grid'], wallMaterials: ['concrete', 'metal-panel'] }, CBLOCK, { yardTrees: [0, 0], odds: { storageTanks: 1 } })),
  );
  // shared: the town's concrete house, auto shop and offices, the convenience store, the Quonset
  // hut, the hotel laundry, the harbour warehouse, the business hotel (not the town's office tower:
  // at 12 storeys it tops the coast's 42 m)
  also('oki-coast', [['okt-rc-house', 'residential/low:2'], ['jp-konbini', 'commercial/low:1'], ['okt-business-hotel', 'commercial/high:1'], ['jp-koban', 'office/low:1'], ['okt-office-block', 'office/medium:2'], ['okt-auto-shop', 'industrial/low:1'], ['hnn-quonset', 'industrial/low:1'], ['hnw-hotel-laundry', 'industrial/medium:2'], ['hnw-harbor-warehouse', 'industrial/high:2']]);

  // ---- Rural Japan: Satoyama Farm Villages (RURAL_JAPAN_PACKS_PLAN.md phase 1) ----
  // The ordinary rural Japan of the plains and valleys: a valley floor of paddies, hamlets along the
  // foot of the hills, sugi and hinoki plantations climbing behind, a bamboo grove at each hamlet's
  // edge, a persimmon by every house. Farmhouses (minka) of one storey of plaster and dark timber
  // under tall irimoya or hip roofs of tile, thatch, or old thatch sheathed in painted tin; postwar
  // two-storey farmhouses under big glazed-tile irimoya roofs; siding houses since 1990. Each
  // household keeps a white kura and a shed. The farm co-op, the rice silo, the bypass at the valley
  // mouth (the shared roadside types). Outside the use zones: no absolute height cap; the silo is the
  // one tall thing (26 m test cap, 5 storeys).
  biomes.push({
    id: 'rj-satoyama', name: 'Satoyama Farm Villages', color: '#6f9a4a',
    lots: {
      residential: { estate: [34, 36], low: [22, 26], medium: [16, 22], high: [24, 30] },
      commercial: { low: [14, 20], medium: [16, 24], high: [44, 54] },
      office: { low: [14, 20], medium: [22, 28], high: [34, 40] },
      industrial: { low: [40, 50], medium: [28, 36], high: [48, 60] },
    },
    wallColors: W('@jp-siding:4,#ece6d8:3,#d8d2c4:2,#e4dccb:2'),
    wallMaterials: W('jp-plaster-timber:4,jp-cedar-board:3,fiber-cement:4,stucco:2,corrugated-metal:2,concrete:1'),
    roofTypes: W('irimoya:5,hip:2,gable:2,shed:1,flat:1'), roofColors: W('@galvalume:4,@ibushi:2,#6a3a2e:1,#3f5a48:1'),
    roofMaterials: W('kawara:6,kayabuki:2,standing-seam-metal:3,membrane:1'),
    windowStyles: W('sliding-sash:5,jp-shoji:2,jp-lattice:2,picture:1,ribbon:1,small-punched:1,storefront:1,industrial-grid:1'),
    trimColors: W('#3a2e24:4,#9aa0a4:2,#5a4a3a:2'),
    treeSpecies: W('sugi:6,hinoki:3,persimmon:3,bamboo:3,konara-oak:2,japanese-red-pine:2,zelkova:2,yoshino-cherry,japanese-maple,camphor'),
    shrubSpecies: W('rhododendron:3,tea-bush:2,hydrangea:2,boxwood'),
    frontFence: { share: 0.4, styles: [['hedge-ikegaki', 4], ['stone-terrace', 2], ['block-wall-low', 1]] },
    backFence: { share: 0.3, styles: [['hedge-wild', 1]] },
    windbreak: { species: 'sugi', share: 0.5, spacing: 3 }, // (the igune and kainyo: a row of sugi inside the side and back lot lines)
    garages: 0,
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp',
    ground: 'paddy',
  });
  const RJS = PF('rj-satoyama');
  // an old farmhouse: one storey of plaster and dark posts under a tall irimoya or hip, deep eaves,
  // a raised floor, the engawa and stepping stones (jpGarden), a kura and the open work yard
  const MINKA = { driveway: 0, backPorches: 'none', deepEaves: true, foundation: 0.5, jpGarden: 'traditional', farmYard: 1, notch: 0, yardTrees: [1, 3], porchKinds: [['door', 1]], roofTypes: ['irimoya', 'hip'], windowStyles: ['jp-shoji', 'jp-lattice', 'sliding-sash'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board'], trimColors: W('#3a2e24:4,#4a3a2c:2') };
  const RHOUSE = { driveway: 0, backPorches: 'none', notch: 0, yardTrees: [1, 2], porchKinds: [['door', 1]] };
  const RBLOCK = { driveway: 0, yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]] };
  const RSHOPS = W('general:4,liquor:2,rice');
  const NOFRILL = { porch: 0, chimney: 0, dormers: 0 };
  buildingTypes.push(
    // residential estate: the old farmhouse compound, the headman's house behind its gatehouse
    T(Object.assign({ id: 'rjs-minka', name: 'Old farmhouse compound (Satoyama)', kura: 1, wings: 0.4, fills: RJS('residential/estate:4'), floors: [1, 1], floorHeight: 3.4, roofPitch: 1.4, setbacks: { front: 12, side: 5, rear: 8 }, minWidth: 13, maxWidth: 17, minDepth: 9, maxDepth: 12, roofMaterials: ['kawara', 'kayabuki', 'standing-seam-metal'] }, MINKA, { odds: Object.assign({ wallAc: 0.2 }, NOFRILL) })),
    T(Object.assign({ id: 'rjs-headman', name: "Headman's house behind its gatehouse (Satoyama)", kura: 1, wings: 0.5, grand: true, gatehouse: 1, fills: RJS('residential/estate:2'), floors: [1, 2], floorHeight: 3.4, roofPitch: 1.25, setbacks: { front: 14, side: 6, rear: 10 }, minWidth: 15, maxWidth: 19, minDepth: 10, maxDepth: 13, roofMaterials: ['kawara', 'kayabuki'], frontFence: { share: 1, styles: [['temple-wall', 1]] } }, MINKA, { odds: Object.assign({}, NOFRILL) })),
    // residential low: the postwar farmhouse, the new farm-family house, the tin-roof cottage
    T(Object.assign({ id: 'rjs-farm-house', name: 'Postwar farmhouse under a big tile irimoya (Satoyama)', kura: 0.5, farmYard: 0.8, jpGarden: 'traditional', fills: RJS('residential/low:4'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 11, maxWidth: 14, minDepth: 8, maxDepth: 10, roofTypes: ['irimoya'], roofMaterials: ['kawara'], windowStyles: ['sliding-sash', 'jp-shoji'], wallMaterials: ['jp-plaster-timber', 'stucco'], trimColors: W('#3a2e24:3,#9aa0a4:2') }, RHOUSE, { odds: Object.assign({ wallAc: 0.6, laundry: 0.4 }, NOFRILL) })),
    T(Object.assign({ id: 'rjs-new-house', name: 'New farm-family house in siding (Satoyama)', frontPad: true, fills: RJS('residential/low:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 9, maxWidth: 11, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'hip'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement'], trimColors: W('#9aa0a4:3,#5a4a3a:2') }, RHOUSE, { odds: Object.assign({ wallAc: 0.8, jpBalconies: 0.6, laundry: 0.5 }, NOFRILL) })),
    T(Object.assign({ id: 'rjs-tin-cottage', name: 'Old cottage under painted tin over thatch (Satoyama)', fills: RJS('residential/low:2'), floors: [1, 1], floorHeight: 3.2, roofPitch: 1.4, tinThatch: true, roofColors: W('@tin-thatch'), deepEaves: true, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 9, maxWidth: 11, minDepth: 7, maxDepth: 9, roofTypes: ['irimoya', 'hip'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['jp-cedar-board'], trimColors: W('#3a2e24:3,#4a3a2c:2') }, RHOUSE, { odds: Object.assign({ wallAc: 0.2 }, NOFRILL) })),
    // residential medium: the two-generation house, the municipal row
    T(Object.assign({ id: 'rjs-two-gen', name: 'Two-generation farmhouse (Satoyama)', fills: RJS('residential/medium:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 12, maxWidth: 15, minDepth: 9, maxDepth: 11, roofTypes: ['irimoya', 'hip'], roofMaterials: ['kawara'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco', 'fiber-cement'], trimColors: W('#9aa0a4:3,#3a2e24:2') }, RHOUSE, { odds: Object.assign({ wallAc: 0.8, jpBalconies: 0.5, laundry: 0.5 }, NOFRILL) })),
    T(Object.assign({ id: 'rjs-municipal-row', name: "Teachers' and municipal row (Satoyama)", rowHouse: true, fills: RJS('residential/medium:2'), floors: [1, 2], floorHeight: 2.8, setbacks: { front: 5, side: 0, rear: 5 }, minWidth: 6, maxWidth: 7, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco'], trimColors: W('#9aa0a4:2,#5a4a3a:1') }, RHOUSE, { yardTrees: [0, 1], odds: Object.assign({ wallAc: 0.7, laundry: 0.6 }, NOFRILL) })),
    // residential high: the prefectural walk-up, the rural apato over its car park
    T(Object.assign({ id: 'rjs-pref-housing', name: 'Prefectural housing walk-up (Satoyama)', bigLot: true, fills: RJS('residential/high:3'), floors: [3, 4], floorHeight: 2.8, setbacks: { front: 6, side: 4, rear: 6 }, minWidth: 20, maxWidth: 28, minDepth: 9, maxDepth: 11, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco'] }, RBLOCK, { odds: Object.assign({ jpBalconies: 1, laundry: 0.7, outsideGallery: 0.4 }, NOFRILL) })),
    T(Object.assign({ id: 'rjs-apato', name: 'Rural apato over its car park (Satoyama)', frontPad: true, fills: RJS('residential/high:2'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 8, side: 2, rear: 5 }, minWidth: 14, maxWidth: 18, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'stucco'] }, RBLOCK, { odds: Object.assign({ outsideGallery: 0.9, wallAc: 0.9, laundry: 0.5 }, NOFRILL) })),
    // commercial low: the village general store, the farm co-op store
    T(Object.assign({ id: 'rjs-general-store', name: 'Village general store (Satoyama)', character: 'shop', trades: RSHOPS, fills: RJS('commercial/low:4'), floors: [1, 2], floorHeight: 3.4, setbacks: { front: 3, side: 1.5, rear: 4 }, minWidth: 8, maxWidth: 11, minDepth: 9, maxDepth: 12, roofTypes: ['gable', 'irimoya'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'stucco'] }, RBLOCK, { odds: { frontOverhang: 0.7, vending: 1, wallAc: 0.5 } })),
    T(Object.assign({ id: 'rjs-coop-store', name: 'Farm co-op store over its car park (Satoyama)', character: 'shop', trades: W('general:3,rice:2,hardware'), roadside: true, fills: RJS('commercial/low:3'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 10, side: 3, rear: 4 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['stucco', 'metal-panel'] }, RBLOCK, { odds: { vending: 1, bigFascia: 0.6 } })),
    // commercial medium: the roadside station, the soba house in a farmhouse
    T(Object.assign({ id: 'jp-roadside-station', name: 'Roadside station (michi-no-eki)', character: 'strip', trades: W('rice:2,general:2,takeout,gifts'), roadside: true, minLot: [40, 50], fills: RJS('commercial/medium:3'), floors: [1, 2], floorHeight: 4.5, setbacks: { front: 20, side: 4, rear: 6 }, minWidth: 26, maxWidth: 34, minDepth: 14, maxDepth: 18, roofTypes: ['irimoya', 'gable'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['storefront', 'picture'], wallMaterials: ['jp-cedar-board', 'stucco'] }, RBLOCK, { yardTrees: [2, 4], odds: { vending: 1 } })),
    T(Object.assign({ id: 'rjs-soba-house', name: 'Soba restaurant in an old farmhouse (Satoyama)', character: 'restaurant', fills: RJS('commercial/medium:3'), floors: [1, 1], floorHeight: 3.4, roofPitch: 1.3, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 11, maxWidth: 14, minDepth: 8, maxDepth: 11, roofMaterials: ['kawara', 'kayabuki'] }, MINKA, { farmYard: 0, kura: 0, odds: Object.assign({ noren: 0.9 }, NOFRILL) })),
    // commercial high: the drug store or supermarket box (shared roadside; with the shopping centre, home centre, pachinko recycled)
    T(Object.assign({ id: 'jp-roadside-store', name: 'Roadside drug store or supermarket', character: 'bigbox', roadside: true, minLot: [40, 50], fills: RJS('commercial/high:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 22, side: 3, rear: 4 }, minWidth: 30, maxWidth: 40, minDepth: 22, maxDepth: 28, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'stucco'] }, RBLOCK, { odds: { bigFascia: 1 } })),
    // office low: the co-op branch, the rural post office
    T(Object.assign({ id: 'rjs-coop-office', name: 'Agricultural co-op branch (Satoyama)', character: 'office', fills: RJS('office/low:3'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 8, side: 3, rear: 6 }, minWidth: 12, maxWidth: 16, minDepth: 9, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['stucco', 'concrete'] }, RBLOCK, { odds: { vending: 0.5 } })),
    T(Object.assign({ id: 'rjs-post-office', name: 'Rural post office (Satoyama)', character: 'office', fills: RJS('office/low:2'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 6, side: 2, rear: 5 }, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 11, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['stucco', 'fiber-cement'] }, RBLOCK)),
    // office medium: the community hall
    T(Object.assign({ id: 'rjs-community-hall', name: 'Community hall under a tile irimoya (Satoyama)', character: 'office', fills: RJS('office/medium:3'), floors: [1, 2], floorHeight: 3.8, setbacks: { front: 10, side: 4, rear: 8 }, minWidth: 14, maxWidth: 18, minDepth: 11, maxDepth: 14, roofTypes: ['irimoya'], roofMaterials: ['kawara'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco', 'jp-plaster-timber'] }, RBLOCK, { yardTrees: [2, 4] })),
    // office medium: the village shrine in its grove, the temple behind its gate (shared rural Japan)
    T(Object.assign({ id: 'jp-shrine-small', name: 'Village shrine in its grove (Japan)', torii: true, jpGarden: 'traditional', fills: RJS('office/medium:2'), floors: [1, 1], floorHeight: 3.4, roofPitch: 1.3, deepEaves: true, setbacks: { front: 14, side: 5, rear: 6 }, minWidth: 6, maxWidth: 8, minDepth: 6, maxDepth: 8, roofTypes: ['irimoya', 'gable'], roofMaterials: ['kawara', 'standing-seam-metal'], roofColors: W('#5a8a7a:2,#4a4e52:2,#3a3e42'), windowStyles: ['jp-lattice'], wallMaterials: ['jp-cedar-board'], wallColors: W('#8a6a48:2,#6a5038'), trimColors: W('#3a2e24') }, RBLOCK, { yardTrees: [4, 7], odds: Object.assign({}, NOFRILL) })),
    T(Object.assign({ id: 'jp-temple', name: 'Village temple behind its gate (Japan)', gatehouse: 1, jpGarden: 'traditional', kura: 0.4, fills: RJS('office/medium:2'), floors: [1, 1], floorHeight: 4.6, roofPitch: 1.35, deepEaves: true, setbacks: { front: 16, side: 6, rear: 8 }, minWidth: 13, maxWidth: 17, minDepth: 11, maxDepth: 14, roofTypes: ['irimoya'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'jp-shoji'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board'], trimColors: W('#3a2e24'), frontFence: { share: 1, styles: [['temple-wall', 1]] } }, RBLOCK, { yardTrees: [3, 5], odds: Object.assign({}, NOFRILL) })),
    // office high: the town hall, the school (shared)
    T(Object.assign({ id: 'rjs-town-hall', name: 'Concrete town hall (Satoyama)', character: 'office', minLot: [34, 40], fills: RJS('office/high:3'), floors: [3, 5], floorHeight: 3.9, setbacks: { front: 14, side: 6, rear: 10 }, minWidth: 22, maxWidth: 30, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'weathered-concrete', 'tile-cladding'] }, RBLOCK, { yardTrees: [2, 4] })),
    T(Object.assign({ id: 'jp-school', name: 'Three-storey concrete school (Japan)', character: 'school', minLot: [34, 40], fills: RJS('office/high:2'), floors: [3, 3], floorHeight: 3.8, setbacks: { front: 20, side: 10, rear: 12 }, minWidth: 40, maxWidth: 52, minDepth: 10, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['stucco', 'concrete'], wallColors: W('#ece8dc:4,#e4dccb:2,#d8d2c4') }, RBLOCK, { yardTrees: [2, 5] })),
    // industrial low: the paddy farm, the orchard farm (the farm path)
    T(Object.assign({ id: 'rjs-paddy-farm', name: 'Rice paddy farm (Satoyama)', character: 'paddy', inland: true, fills: RJS('industrial/low:5'), floors: [1, 1], floorHeight: 4.5, setbacks: { front: 10, side: 3, rear: 3 }, minWidth: 10, maxWidth: 14, minDepth: 8, maxDepth: 11, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'jp-cedar-board'] }, RBLOCK)),
    T(Object.assign({ id: 'rjs-orchard', name: 'Persimmon and pear orchard (Satoyama)', character: 'orchard', inland: true, fills: RJS('industrial/low:2'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 10, side: 3, rear: 3 }, minWidth: 9, maxWidth: 12, minDepth: 7, maxDepth: 9, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'jp-cedar-board'] }, RBLOCK)),
    // (the tea farm: clipped tea hedges in rows along the contour, frost fans on poles; furniture.js farmyard 'tea')
    T(Object.assign({ id: 'rjs-tea-farm', name: 'Hillside tea farm (Satoyama)', character: 'orchard', crop: 'tea', inland: true, fills: RJS('industrial/low:1'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 10, side: 3, rear: 3 }, minWidth: 9, maxWidth: 12, minDepth: 7, maxDepth: 9, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'jp-cedar-board'] }, RBLOCK)),
    // industrial medium: the rice-drying and machine shed, the timber yard (and the builder's yard, shared)
    T(Object.assign({ id: 'rjs-rice-shed', name: 'Rice-drying and machine shed (Satoyama)', character: 'workshop', fills: RJS('industrial/medium:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 8, side: 3, rear: 5 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['corrugated-metal'] }, RBLOCK, { odds: { smokestack: 0.4 } })),
    // (the tea factory, aracha: a long low shed with a ridge ventilator, a slim flue from the dryers)
    T(Object.assign({ id: 'rjs-tea-factory', name: 'Tea factory (Satoyama)', character: 'workshop', fills: RJS('industrial/medium:2'), floors: [1, 1], floorHeight: 5.5, setbacks: { front: 8, side: 3, rear: 5 }, minWidth: 16, maxWidth: 22, minDepth: 10, maxDepth: 12, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal'] }, RBLOCK, { odds: { smokestack: 0.85, ridgeVent: 1 } })),
    T(Object.assign({ id: 'rjs-timber-yard', name: 'Sugi timber yard and open shed (Satoyama)', character: 'warehouse', fills: RJS('industrial/medium:2'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 10, side: 4, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 10, maxDepth: 14, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['jp-cedar-board', 'corrugated-metal'] }, RBLOCK)),
    // industrial high: the rice silo (country elevator, buildings.js grainElevator at 75%), the food plant
    T(Object.assign({ id: 'rjs-rice-silo', name: 'Rice silo, the country elevator (Satoyama)', character: 'factory', elevator: true, minLot: [48, 60], fills: RJS('industrial/high:3'), floors: [1, 1], floorHeight: 18.0, setbacks: { front: 14, side: 6, rear: 8 }, minWidth: 24, maxWidth: 32, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['small-punched'], wallMaterials: ['concrete'] }, RBLOCK)),
    T(Object.assign({ id: 'rjs-food-plant', name: 'Rural food plant (Satoyama)', character: 'factory', fills: RJS('industrial/high:2'), floors: [2, 2], floorHeight: 5.5, setbacks: { front: 10, side: 5, rear: 10 }, minWidth: 22, maxWidth: 30, minDepth: 16, maxDepth: 22, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'concrete'] }, RBLOCK, { odds: { smokestack: 0.3 } })),
  );
  // shared: the wooden house, the apato, the convenience store, the family restaurant, the shopping
  // centre, home centre and pachinko on the bypass, the police box, the clinic, the builder's yard,
  // the feed plant
  also('rj-satoyama', [['tkr-wooden-house', 'residential/low:1'], ['tkr-apato', 'residential/high:1'], ['jp-konbini', 'commercial/low:1'], ['tkr-famires', 'commercial/medium:2'], ['okt-shopping-center', 'commercial/high:1'], ['tkb-home-center', 'commercial/high:2'], ['tke-pachinko', 'commercial/high:1'], ['jp-koban', 'office/low:1'], ['tkr-clinic', 'office/medium:2'], ['tkr-builders-yard', 'industrial/medium:1'], ['okv-feed-plant', 'industrial/high:1']]);

  // ---- Rural Japan: Castle & Post Towns (RURAL_JAPAN_PACKS_PLAN.md phase 2) ----
  // The Edo-period towns: the merchant quarters of the old castle towns (Takayama, Kurashiki), the
  // black kura-zukuri streets (Kawagoe), the post towns of the old highways (Narai, Tsumago, Ouchi),
  // the samurai quarters behind black board fences (Kakunodate, Hagi), and the modern castle-town
  // city round them. Two-storey wooden town houses wall to wall on narrow deep plots, each a sliding
  // lattice front under a pent roof, the low upper floor with mushiko slats, gables to the side and
  // the tile eaves to the street; kura-zukuri in black plaster under heavy ridges; Taisho fronts and
  // old banks in the Western manner; the station's business hotels and the department store; the
  // sake brewery and the silk mill behind. Preserved streets lit by wooden lanterns, the cables
  // buried. Test caps: 14 storeys, 44 m (the city mansion).
  biomes.push({
    id: 'rj-oldtown', name: 'Castle & Post Towns', color: '#7a5a3a',
    lots: {
      // (width, depth: the machiya's narrow deep plots, eel's beds)
      residential: { estate: [24, 30], low: [6.5, 18], medium: [5, 14], high: [26, 30] },
      commercial: { low: [6.5, 18], medium: [7.5, 18], high: [36, 40] },
      office: { low: [12, 18], medium: [18, 22], high: [34, 38] },
      industrial: { low: [10, 18], medium: [26, 30], high: [44, 50] },
    },
    wallColors: W('#ece6d8:4,#e6dfcf:2,@mortar:1'),
    wallMaterials: W('jp-plaster-timber:4,jp-cedar-board:4,kuro-shikkui:2,namako:1,stucco:1,tile-cladding:1,concrete:1'),
    roofTypes: W('gable:6,irimoya:2,hip:1,flat:1'), roofColors: W('@ibushi:5,#3a3d42:2'),
    roofMaterials: W('kawara:9,kayabuki:1,standing-seam-metal:1,membrane:1'),
    windowStyles: W('jp-lattice:6,mushiko:2,jp-shoji:1,sliding-sash:2,small-punched:1,storefront:1,picture:1,ribbon:1,double-hung-1over1:1'),
    trimColors: W('#3a2e24:4,#6a3328:2,#1f2226'),
    treeSpecies: W('yoshino-cherry:4,weeping-cherry:3,weeping-willow:2,japanese-black-pine:3,ginkgo:2,zelkova:2,japanese-maple,camphor'),
    shrubSpecies: W('rhododendron:3,hydrangea:2,boxwood'),
    frontFence: { share: 0.3, styles: [['kuroita-bei', 3], ['temple-wall', 1], ['bamboo-fence', 1]] },
    backFence: { share: 0.6, styles: [['block-wall', 1], ['bamboo-fence', 1]] },
    garden: 'japanese',
    poles: 'jp-concrete',
    shopLamps: 'jp-lantern', // (the preserved shopping streets: wooden lanterns, the cables buried)
    trucks: 'jp',
  });
  const RJO = PF('rj-oldtown');
  // a town house wall to wall on its narrow deep plot: the lattice front, the pent roof over the
  // ground floor, the low upper floor with mushiko, gables to the sides
  const MACHIYA = { streetWall: true, flush: true, setbacks: { front: 0, side: 0, rear: 4 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], hisashi: true, upperWindows: 'mushiko', eavesFront: true, roofTypes: ['gable'], roofMaterials: ['kawara'], roofColors: W('@ibushi'), trimColors: W('#3a2e24:3,#6a3328:2'), odds: { porch: 0, chimney: 0, dormers: 0, noren: 0.8, chochin: 0.2, rojiPots: 0.6 } };
  const OBLOCK = { driveway: 0, yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]] };
  const ONOFRILL = { porch: 0, chimney: 0, dormers: 0 };
  const OSHOPS = W('sake:2,crafts:2,sweets:2,miso,tea,gifts,soba');
  buildingTypes.push(
    // residential estate: the samurai house behind its black fence and roofed gate, the merchant's villa
    T(Object.assign({ id: 'rjo-samurai-house', name: 'Samurai house behind its black fence (Castle & Post Towns)', jpGarden: 'traditional', deepEaves: true, gatehouse: 0.7, fills: RJO('residential/estate:4'), floors: [1, 1], floorHeight: 3.4, roofPitch: 1.2, setbacks: { front: 10, side: 5, rear: 10 }, minWidth: 12, maxWidth: 15, minDepth: 9, maxDepth: 12, roofTypes: ['irimoya'], roofMaterials: ['kawara', 'kayabuki'], windowStyles: ['jp-shoji', 'jp-lattice'], wallMaterials: ['jp-plaster-timber'], trimColors: W('#3a2e24'), frontFence: { share: 1, styles: [['kuroita-bei', 4], ['temple-wall', 1]] } }, OBLOCK, { yardTrees: [2, 4], odds: Object.assign({}, ONOFRILL) })),
    T(Object.assign({ id: 'rjo-merchant-villa', name: "Merchant's villa with its kura (Castle & Post Towns)", jpGarden: 'traditional', kura: true, fills: RJO('residential/estate:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 8 }, minWidth: 11, maxWidth: 14, minDepth: 9, maxDepth: 11, roofTypes: ['gable', 'irimoya'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'jp-shoji'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board'], trimColors: W('#3a2e24'), frontFence: { share: 1, styles: [['temple-wall', 1]] } }, OBLOCK, { yardTrees: [1, 3], odds: Object.assign({}, ONOFRILL) })),
    // residential low: the machiya house, the townhouse rebuild
    T(Object.assign({ id: 'rjo-machiya-house', name: 'Town house (machiya) (Castle & Post Towns)', kura: 0.6, fills: RJO('residential/low:5'), floors: [2, 2], floorHeight: 2.9, minWidth: 5.4, maxWidth: 6.5, minDepth: 11, maxDepth: 13, windowStyles: ['jp-lattice'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'] }, MACHIYA, { udatsu: 0.2, odds: Object.assign({}, MACHIYA.odds, { noren: 0.3 }) })),
    T(Object.assign({ id: 'rjo-rebuild', name: 'Townhouse rebuild in siding (Castle & Post Towns)', carportUnder: true, fills: RJO('residential/low:2'), floors: [2, 3], floorHeight: 2.9, setbacks: { front: 1, side: 0.5, rear: 3 }, minWidth: 5.4, maxWidth: 7, minDepth: 9, maxDepth: 11, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement'] }, OBLOCK, { odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.8, laundry: 0.6 } })),
    // residential medium: the nagaya row
    T(Object.assign({ id: 'rjo-nagaya', name: 'Row of tenements (nagaya) (Castle & Post Towns)', rowHouse: true, fills: RJO('residential/medium:4'), floors: [1, 2], floorHeight: 2.8, minWidth: 4.5, maxWidth: 5.4, minDepth: 8, maxDepth: 10, windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'] }, MACHIYA, { upperWindows: null, hisashi: false, odds: { porch: 0, chimney: 0, dormers: 0, rojiPots: 0.9, wallAc: 0.5 } })),
    // residential high: the city mansion (and the prefectural walk-up, shared)
    T(Object.assign({ id: 'rjo-mansion', name: 'City mansion (Castle & Post Towns)', tallShare: 0.3, slant: { road: 1.25 }, minLot: [24, 30], fills: RJO('residential/high:3'), floors: [8, 14], floorHeight: 3.0, setbacks: { front: 5, side: 3, rear: 5 }, minWidth: 18, maxWidth: 24, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['tile-cladding'] }, OBLOCK, { odds: { jpBalconies: 1, laundry: 0.6 } })),
    // commercial low: the machiya shop, the post-town inn front
    T(Object.assign({ id: 'rjo-machiya-shop', name: 'Machiya shop under its noren (Castle & Post Towns)', character: 'shop', trades: OSHOPS, unitWidth: 5.4, fills: RJO('commercial/low:5'), floors: [2, 2], floorHeight: 3.0, minWidth: 5.4, maxWidth: 6.5, minDepth: 11, maxDepth: 13, windowStyles: ['jp-lattice'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'] }, MACHIYA, { udatsu: 0.3, odds: Object.assign({}, MACHIYA.odds, { noren: 1 }) })),
    T(Object.assign({ id: 'rjo-post-inn', name: 'Post-town inn front (Castle & Post Towns)', character: 'shop', trades: W('soba:2,sweets,gifts'), fills: RJO('commercial/low:3'), floors: [2, 2], floorHeight: 3.0, minWidth: 6, maxWidth: 6.5, minDepth: 11, maxDepth: 13, roofTypes: ['gable'], roofMaterials: ['kawara', 'kayabuki'], windowStyles: ['jp-lattice'], wallMaterials: ['jp-cedar-board'] }, MACHIYA, { upperWindows: 'jp-lattice', roofMaterials: ['kawara', 'kayabuki'], odds: Object.assign({}, MACHIYA.odds, { noren: 0.9, chochin: 0.6 }) })),
    // commercial medium: the kura-zukuri shop, the Taisho front, the sake brewer's shop
    T(Object.assign({ id: 'rjo-kura-shop', name: 'Black kura-zukuri shop (Castle & Post Towns)', character: 'shop', trades: W('crafts:2,sweets:2,gifts,tea,lacquer'), heavyRidge: true, deepEaves: true, fills: RJO('commercial/medium:4'), floors: [2, 2], floorHeight: 3.2, minWidth: 6, maxWidth: 9, minDepth: 11, maxDepth: 13, windowStyles: ['small-punched'], wallMaterials: ['kuro-shikkui'], trimColors: W('#1f2226') }, MACHIYA, { upperWindows: 'small-punched', trimColors: W('#1f2226'), odds: Object.assign({}, MACHIYA.odds, { noren: 0.7 }) })),
    T(Object.assign({ id: 'rjo-taisho-front', name: 'Taisho Western-style front (Castle & Post Towns)', character: 'shop', trades: W('pharmacy,gifts,sweets'), falseFront: true, cornice: true, fills: RJO('commercial/medium:2'), floors: [2, 2], floorHeight: 3.4, minWidth: 6, maxWidth: 9, minDepth: 10, maxDepth: 12, roofTypes: ['gable'], roofMaterials: ['kawara'], windowStyles: ['double-hung-1over1', 'storefront'], wallMaterials: ['stucco', 'tile-cladding'], wallColors: W('#e8e2d4:2,#d8cfbc,#a8b4a8') }, MACHIYA, { hisashi: false, upperWindows: null, odds: { porch: 0, chimney: 0, dormers: 0 } })),
    T(Object.assign({ id: 'rjo-brewer', name: "Sake brewer's shop under its cedar ball (Castle & Post Towns)", character: 'shop', trades: W('sake'), sakabayashi: true, fills: RJO('commercial/medium:2'), floors: [2, 2], floorHeight: 3.2, minWidth: 6.5, maxWidth: 7.5, minDepth: 11, maxDepth: 13, windowStyles: ['jp-lattice'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'] }, MACHIYA, { odds: Object.assign({}, MACHIYA.odds, { noren: 1 }) })),
    // commercial high: the castle-town department store (with the business hotel and the bypass's shopping centre, recycled)
    T(Object.assign({ id: 'rjo-dept-store', name: 'Castle-town department store (Castle & Post Towns)', character: 'shop', trades: W('fashion:2,gifts,sweets'), streetWall: true, minLot: [32, 36], fills: RJO('commercial/high:3'), floors: [5, 7], floorHeight: 4.2, setbacks: { front: 0.5, side: 0, rear: 3 }, minWidth: 26, maxWidth: 34, minDepth: 22, maxDepth: 28, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'ribbon'], wallMaterials: ['tile-cladding', 'concrete'] }, OBLOCK, { odds: { roofSign: 0.8, bigFascia: 0.6 } })),
    // office low: the old bank in the Western manner (and the house-front office, shared)
    T(Object.assign({ id: 'rjo-old-bank', name: 'Old bank in the Western manner (Castle & Post Towns)', character: 'office', cornice: true, fills: RJO('office/low:3'), floors: [2, 2], floorHeight: 4.2, setbacks: { front: 2, side: 1, rear: 4 }, minWidth: 9, maxWidth: 12, minDepth: 10, maxDepth: 13, roofTypes: ['hip', 'flat'], roofMaterials: ['kawara', 'membrane'], windowStyles: ['double-hung-1over1', 'arched'], wallMaterials: ['stone', 'brick'] }, OBLOCK)),
    // office medium: the chamber of commerce, the museum in a kura row
    T(Object.assign({ id: 'rjo-chamber', name: 'Chamber of commerce under a tile canopy (Castle & Post Towns)', character: 'office', fills: RJO('office/medium:3'), floors: [3, 4], floorHeight: 3.6, setbacks: { front: 3, side: 2, rear: 4 }, minWidth: 12, maxWidth: 16, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['tile-cladding', 'stucco'] }, OBLOCK, { odds: { frontOverhang: 0.8 } })),
    T(Object.assign({ id: 'rjo-kura-museum', name: 'Museum in a row of kura (Castle & Post Towns)', character: 'office', heavyRidge: true, deepEaves: true, fills: RJO('office/medium:2'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 6, side: 2, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 7, maxDepth: 9, roofTypes: ['gable'], roofMaterials: ['kawara'], windowStyles: ['small-punched'], wallMaterials: ['namako', 'jp-plaster-timber', 'kuro-shikkui'], trimColors: W('#1f2226:2,#3a2e24') }, OBLOCK, { yardTrees: [1, 3], odds: Object.assign({}, ONOFRILL) })),
    // office high: the city hall (and the regional office block, shared)
    T(Object.assign({ id: 'rjo-city-hall', name: 'Modernist city hall (Castle & Post Towns)', character: 'office', deepEaves: true, minLot: [30, 38], fills: RJO('office/high:3'), floors: [5, 8], floorHeight: 3.9, setbacks: { front: 14, side: 6, rear: 10 }, minWidth: 24, maxWidth: 30, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'weathered-concrete'] }, OBLOCK, { yardTrees: [2, 5] })),
    // industrial low: the craft workshop (and the family workshop, shared)
    T(Object.assign({ id: 'rjo-workshop', name: 'Lacquer, paper or woodwork shop (Castle & Post Towns)', character: 'workshop', fills: RJO('industrial/low:4'), floors: [1, 2], floorHeight: 3.4, setbacks: { front: 2, side: 1, rear: 4 }, minWidth: 7, maxWidth: 10, minDepth: 10, maxDepth: 13, roofTypes: ['gable'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board'] }, OBLOCK, { odds: Object.assign({}, ONOFRILL) })),
    // industrial medium: the sake brewery, the miso and soy works
    T(Object.assign({ id: 'rjo-brewery', name: 'Sake brewery sheds round a yard (Castle & Post Towns)', character: 'factory', fills: RJO('industrial/medium:3'), floors: [2, 2], floorHeight: 5.0, setbacks: { front: 4, side: 2, rear: 6 }, minWidth: 16, maxWidth: 24, minDepth: 12, maxDepth: 16, roofTypes: ['gable'], roofMaterials: ['kawara'], windowStyles: ['small-punched'], wallMaterials: ['jp-plaster-timber', 'kuro-shikkui'] }, OBLOCK, { odds: { smokestack: 0.8 } })),
    T(Object.assign({ id: 'rjo-miso-works', name: 'Miso and soy works (Castle & Post Towns)', character: 'factory', fills: RJO('industrial/medium:2'), floors: [1, 2], floorHeight: 4.5, setbacks: { front: 4, side: 2, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 12, maxDepth: 16, roofTypes: ['gable'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['small-punched'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'] }, OBLOCK, { odds: { smokestack: 0.4 } })),
    // industrial high: the silk mill (and the warehouse, shared)
    T(Object.assign({ id: 'rjo-silk-mill', name: 'Silk mill under its long roofs (Castle & Post Towns)', character: 'factory', fills: RJO('industrial/high:3'), floors: [2, 2], floorHeight: 5.0, setbacks: { front: 8, side: 5, rear: 10 }, minWidth: 30, maxWidth: 40, minDepth: 14, maxDepth: 18, roofTypes: ['gable'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['industrial-grid', 'double-hung-1over1'], wallMaterials: ['brick', 'jp-cedar-board'] }, OBLOCK, { odds: { smokestack: 0.7 } })),
  );
  // shared: the merchant's house (Tokyo), the town house rebuild, the apato, the prefectural walk-up,
  // the business hotel, the shopping centre on the bypass, the house-front office, the regional
  // office block, the family workshop, the warehouse
  also('rj-oldtown', [['jp-konbini', 'commercial/medium:1'], ['tks-merchant-house', 'residential/estate:1'], ['tkr-house', 'residential/low:1'], ['tkr-apato', 'residential/medium:2'], ['rjs-pref-housing', 'residential/high:2'], ['tke-business-hotel', 'commercial/high:2'], ['okt-shopping-center', 'commercial/high:1'], ['tks-shop-office', 'office/low:2'], ['tkr-arterial-office', 'office/high:2'], ['tks-machi-koba', 'industrial/low:2'], ['tkb-warehouse', 'industrial/high:2']]);

  // ---- Rural Japan: Snow Country (RURAL_JAPAN_PACKS_PLAN.md phase 3) ----
  // The Sea of Japan side from Hokuriku to Tohoku, the mountains of Niigata and Nagano, and
  // Hokkaido. The snow town: shop streets under continuous wooden snow arcades (gangi, Takada's
  // the longest); houses raised on a storey of concrete with the garage and the store in it and
  // the front door up a stair; steep painted-metal roofs in red, blue and green with snow stops
  // over the doors; Hokkaido's flat and butterfly no-fall roofs, a wind lobby at the door and the
  // heating-oil tank on legs beside the house; ski-resort condominium towers of the late 1980s.
  // The mountain village: gassho houses under thatch near 60 degrees, the gable windows of the
  // attic floors. Red-and-white arrow poles along the roads; the snow-melt pipe down the middle of
  // the town streets staining the asphalt rust-orange. No front walls: snow has to be pushed off
  // the lot. Test caps: 20 storeys, 62 m (the resort condos).
  biomes.push({
    id: 'rj-snow', name: 'Snow Country', color: '#7a92a8',
    lots: {
      residential: { estate: [32, 36], low: [16, 24], medium: [16, 24], high: [26, 32] },
      commercial: { low: [6, 24], medium: [9, 26], high: [40, 50] },
      office: { low: [14, 22], medium: [20, 28], high: [32, 40] },
      industrial: { low: [40, 50], medium: [28, 36], high: [44, 56] },
    },
    wallColors: W('@jp-siding:4,@galvalume:2,#c8b8a0:2,#8a6a4a:1,#4a3a2c:2'),
    wallMaterials: W('fiber-cement:4,metal-panel:3,jp-cedar-board:3,jp-plaster-timber:2,concrete:2,stucco:1'),
    roofTypes: W('gable:5,irimoya:1,butterfly:2,flat:2,hip:1'), roofColors: W('#8a2e2a:3,#2f4f6f:3,#3f5a48:2,@galvalume:3,#5a4a40:2'),
    roofMaterials: W('standing-seam-metal:7,kawara:1,membrane:1'),
    windowStyles: W('sliding-sash:6,picture:2,jp-lattice:1,small-punched:1'),
    trimColors: W('#9aa0a4:3,#4a3a2c:3,#e8e8e4:2'),
    treeSpecies: W('sugi:5,japanese-larch:3,birch:3,beech:2,sakhalin-fir:2,persimmon:2,japanese-red-pine,zelkova'),
    shrubSpecies: W('rhododendron:2,hydrangea:2,boxwood'),
    frontFence: { share: 0.05, styles: [['hedge-ikegaki', 1]] }, // (no front walls: the snow is pushed off the lot)
    backFence: { share: 0.2, styles: [['hedge-wild', 1]] },
    windbreak: { species: 'sugi', share: 0.4, spacing: 3 },
    garages: 0, // (the raised base is the garage)
    garden: 'japanese',
    poles: 'jp-concrete',
    shopLamps: 'jp-tall', // (the gangi streets: tall lamps at the road's edge, clear of the arcades)
    shopLampKerb: true,
    arrowPoles: true, // (red-and-white arrow poles at the road's edge, to find it under the drifts)
    meltPipes: true, // (the snow-melt pipe down the middle of the town streets, its rust-orange stain)
    trucks: 'jp',
  });
  const RJY = PF('rj-snow');
  const YMINKA = { driveway: 0, backPorches: 'none', deepEaves: true, foundation: 0.5, jpGarden: 'traditional', notch: 0, yardTrees: [1, 3], porchKinds: [['door', 1]], windowStyles: ['jp-shoji', 'jp-lattice', 'sliding-sash'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board'], trimColors: W('#3a2e24:4,#4a3a2c:2') };
  const YHOUSE = { driveway: 0, backPorches: 'none', notch: 0, yardTrees: [0, 2], porchKinds: [['door', 1]], frontFence: { share: 0, styles: [] } };
  const YBLOCK = { driveway: 0, yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]] };
  const YNOFRILL = { porch: 0, chimney: 0, dormers: 0 };
  const YROOF = W('#8a2e2a:3,#2f4f6f:3,#3f5a48:2,@galvalume:2');
  // a gangi shop: wall to wall, its front set back 1.8 m behind a timber snow arcade on the lot's own land
  const GANGI = { streetWall: true, flush: true, setbacks: { front: 1.8, side: 0, rear: 4 }, driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], eavesFront: true, roofTypes: ['gable'], trimColors: W('#3a2e24:3,#4a3a2c:2'), odds: { porch: 0, chimney: 0, dormers: 0, noren: 0.5 } };
  buildingTypes.push(
    // residential estate: the gassho house, the old snow-country farmhouse under painted tin
    T(Object.assign({ id: 'rjy-gassho', name: 'Gassho house under its steep thatch (Snow Country)', gableWindows: true, kura: 0.5, farmYard: 0.6, fills: RJY('residential/estate:4'), floors: [1, 1], floorHeight: 3.6, roofPitch: 2.4, setbacks: { front: 12, side: 6, rear: 8 }, minWidth: 16, maxWidth: 20, minDepth: 9.5, maxDepth: 11, roofTypes: ['gable'], roofMaterials: ['kayabuki'], roofColors: W('@kaya') }, YMINKA, { windowStyles: ['jp-shoji', 'jp-lattice'], odds: Object.assign({}, YNOFRILL) })),
    T(Object.assign({ id: 'rjy-farmhouse', name: 'Old snow-country farmhouse under painted tin (Snow Country)', kura: 0.5, wings: 0.6, farmYard: 0.8, fills: RJY('residential/estate:3'), floors: [1, 2], floorHeight: 3.4, roofPitch: 1.4, tinThatch: true, setbacks: { front: 10, side: 5, rear: 8 }, minWidth: 13, maxWidth: 17, minDepth: 9, maxDepth: 12, roofTypes: ['irimoya'], roofMaterials: ['standing-seam-metal'], roofColors: W('@tin-thatch') }, YMINKA, { odds: Object.assign({ wallAc: 0.2 }, YNOFRILL) })),
    // residential low: the house on its concrete base, the Hokkaido no-fall house, the steep-roof house
    T(Object.assign({ id: 'rjy-raised-house', name: 'House on a raised concrete base (Snow Country)', snowBase: true, foundation: 1.75, snowStops: 0.6, frontPad: true, fills: RJY('residential/low:5'), floors: [2, 2], floorHeight: 2.9, roofPitch: 1.25, setbacks: { front: 5, side: 3, rear: 6 }, minWidth: 8, maxWidth: 10, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement'], trimColors: W('#9aa0a4:3,#4a3a2c:2') }, YHOUSE, { odds: Object.assign({ wallAc: 0.5, laundry: 0.3 }, YNOFRILL) })),
    T(Object.assign({ id: 'rjy-hokkaido-house', name: 'Hokkaido house under a no-fall roof (Snow Country)', windLobby: 0.8, oilTank: 0.8, frontPad: true, fills: RJY('residential/low:3'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 8, maxWidth: 10, minDepth: 8, maxDepth: 10, roofTypes: ['butterfly', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], roofColors: W('@galvalume:3,#2f4f6f'), windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['metal-panel', 'fiber-cement'], wallColors: W('#e8e4da:2,#c8b8a0:2,#8a6a4a,#4a4e52'), trimColors: W('#e8e8e4:3,#4a3a2c') }, YHOUSE, { odds: Object.assign({ wallAc: 0.1 }, YNOFRILL) })),
    T(Object.assign({ id: 'rjy-steep-house', name: 'Steep-roof house shedding its snow (Snow Country)', snowStops: 0.3, frontPad: true, fills: RJY('residential/low:3'), floors: [2, 2], floorHeight: 2.9, roofPitch: 1.25, setbacks: { front: 6, side: 3.5, rear: 6 }, minWidth: 8, maxWidth: 10, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'jp-cedar-board'] }, YHOUSE, { odds: Object.assign({ wallAc: 0.5, laundry: 0.4 }, YNOFRILL) })),
    // residential medium: the two-family house on its base, the Hokkaido row
    T(Object.assign({ id: 'rjy-two-family', name: 'Two-family house on a raised base (Snow Country)', snowBase: true, foundation: 1.75, snowStops: 0.5, frontPad: true, fills: RJY('residential/medium:3'), floors: [2, 2], floorHeight: 2.9, roofPitch: 1.2, setbacks: { front: 5, side: 2.5, rear: 5 }, minWidth: 11, maxWidth: 13, minDepth: 8, maxDepth: 10, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement'] }, YHOUSE, { odds: Object.assign({ wallAc: 0.6, laundry: 0.4 }, YNOFRILL) })),
    T(Object.assign({ id: 'rjy-row', name: 'Hokkaido row housing (Snow Country)', rowHouse: true, windLobby: 1, fills: RJY('residential/medium:2'), floors: [1, 2], floorHeight: 2.8, setbacks: { front: 5, side: 0, rear: 5 }, minWidth: 6, maxWidth: 7, minDepth: 8, maxDepth: 10, roofTypes: ['flat', 'gable'], roofMaterials: ['standing-seam-metal', 'membrane'], roofColors: W('@galvalume:2,#2f4f6f'), windowStyles: ['sliding-sash'], wallMaterials: ['metal-panel', 'fiber-cement'], trimColors: W('#e8e8e4:2,#9aa0a4') }, YHOUSE, { yardTrees: [0, 1], odds: Object.assign({ wallAc: 0.1 }, YNOFRILL) })),
    // residential high: the snow-town apartments (enclosed stairs), the ski-resort condominium tower (75%)
    T(Object.assign({ id: 'rjy-apartments', name: 'Snow-town apartments, the stairs inside (Snow Country)', windLobby: 1, minLot: [24, 30], fills: RJY('residential/high:3'), floors: [3, 5], floorHeight: 2.9, setbacks: { front: 6, side: 4, rear: 6 }, minWidth: 18, maxWidth: 24, minDepth: 10, maxDepth: 12, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco', 'tile-cladding', 'metal-panel'] }, YBLOCK, { odds: { jpBalconies: 0.8, laundry: 0.2, wallAc: 0.3 } })),
    T(Object.assign({ id: 'rjy-resort-condo', name: 'Ski-resort condominium tower (Snow Country)', tallShare: 0.3, bigLot: true, fills: RJY('residential/high:2'), floors: [12, 20], floorHeight: 3.0, setbacks: { front: 10, side: 6, rear: 10 }, minWidth: 22, maxWidth: 28, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['tile-cladding', 'stucco'], wallColors: W('#e8e2d4:2,#d8cfbc,#c8b8a0') }, YBLOCK, { yardTrees: [2, 4], odds: { jpBalconies: 1, laundry: 0.1 } })),
    // commercial low: the gangi shop row, the ski rental shop
    T(Object.assign({ id: 'rjy-gangi-shop', name: 'Shop under its gangi snow arcade (Snow Country)', character: 'shop', trades: W('sake:2,general:2,sweets,rice,soba'), gangi: 'timber', unitWidth: 5.4, fills: RJY('commercial/low:5'), floors: [2, 2], floorHeight: 3.2, minWidth: 5.4, maxWidth: 6, minDepth: 12, maxDepth: 15, roofMaterials: ['kawara', 'standing-seam-metal'], roofColors: W('@ibushi:2,#8a2e2a,#2f4f6f'), windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber', 'fiber-cement'] }, GANGI)),
    T(Object.assign({ id: 'rjy-ski-shop', name: 'Ski rental and lodge shop (Snow Country)', character: 'shop', trades: W('outfitter:3,general'), snowStops: 0.5, fills: RJY('commercial/low:2'), floors: [2, 2], floorHeight: 3.4, roofPitch: 1.25, setbacks: { front: 5, side: 1.5, rear: 4 }, minWidth: 8, maxWidth: 11, minDepth: 10, maxDepth: 13, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['storefront', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'fiber-cement'] }, YBLOCK, { odds: { vending: 0.8, frontOverhang: 0.4 } })),
    // commercial medium: the concrete gangi block, the ski pension
    T(Object.assign({ id: 'rjy-gangi-block', name: 'Concrete gangi block with rooms over (Snow Country)', character: 'shop', trades: W('general:2,sweets,sake,fashion'), gangi: 'concrete', fills: RJY('commercial/medium:3'), floors: [3, 4], floorHeight: 3.2, minWidth: 8, maxWidth: 9, minDepth: 13, maxDepth: 16, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'storefront'], wallMaterials: ['tile-cladding', 'concrete', 'stucco'] }, GANGI, { eavesFront: false, roofTypes: ['flat'], odds: { porch: 0, chimney: 0, dormers: 0, wallAc: 0.6 } })),
    T(Object.assign({ id: 'rjy-pension', name: 'Ski lodge (pension) in the European manner (Snow Country)', character: 'restaurant', snowStops: 0.4, fills: RJY('commercial/medium:3'), floors: [2, 3], floorHeight: 3.0, roofPitch: 1.3, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 11, maxWidth: 14, minDepth: 9, maxDepth: 12, roofTypes: ['gable', 'gambrel'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['jp-cedar-board', 'stucco'], wallColors: W('#e8e2d4:2,#8a6a4a:2,#c8b8a0') }, YBLOCK, { yardTrees: [1, 3], odds: { jpBalconies: 0.7, chimney: 0.3 } })),
    // commercial high: the ski-resort hotel (75%), with the shopping centre and roadside store recycled
    T(Object.assign({ id: 'rjy-ski-hotel', name: 'Ski-resort hotel (Snow Country)', character: 'hotel', wings: 0.5, minLot: [40, 50], fills: RJY('commercial/high:3'), floors: [6, 10], floorHeight: 3.1, setbacks: { front: 14, side: 6, rear: 10 }, minWidth: 28, maxWidth: 36, minDepth: 12, maxDepth: 15, roofTypes: ['gable', 'irimoya'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['tile-cladding', 'stucco'] }, YBLOCK, { yardTrees: [2, 5], odds: { jpBalconies: 0.8 } })),
    // office low: the snow-town post office (and the co-op branch, shared)
    T(Object.assign({ id: 'rjy-post-office', name: 'Snow-town post office (Snow Country)', character: 'office', windLobby: 1, fills: RJY('office/low:3'), floors: [1, 2], floorHeight: 3.8, setbacks: { front: 6, side: 3, rear: 5 }, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['stucco', 'metal-panel'] }, YBLOCK)),
    // office medium: the community snow centre (and the clinic and village shrine, shared)
    T(Object.assign({ id: 'rjy-community-centre', name: 'Community centre under a steep metal roof (Snow Country)', character: 'office', windLobby: 1, snowStops: 0.6, fills: RJY('office/medium:3'), floors: [1, 2], floorHeight: 3.8, roofPitch: 1.25, setbacks: { front: 10, side: 4, rear: 8 }, minWidth: 14, maxWidth: 18, minDepth: 11, maxDepth: 14, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['fiber-cement', 'stucco'] }, YBLOCK, { yardTrees: [2, 4] })),
    // office high: the town hall (and the school, shared)
    T(Object.assign({ id: 'rjy-town-hall', name: 'Snow-country town hall (Snow Country)', character: 'office', windLobby: 1, minLot: [30, 38], fills: RJY('office/high:3'), floors: [3, 5], floorHeight: 3.9, setbacks: { front: 14, side: 6, rear: 10 }, minWidth: 22, maxWidth: 28, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'tile-cladding'] }, YBLOCK, { yardTrees: [2, 4] })),
    // industrial low: the snow-country paddy farm (the farm path), the machine and snow-plough shed
    T(Object.assign({ id: 'rjy-farm', name: 'Snow-country rice farm (Snow Country)', character: 'paddy', inland: true, fills: RJY('industrial/low:4'), floors: [1, 1], floorHeight: 4.5, setbacks: { front: 10, side: 3, rear: 3 }, minWidth: 10, maxWidth: 14, minDepth: 8, maxDepth: 11, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'jp-cedar-board'] }, YBLOCK)),
    T(Object.assign({ id: 'rjy-plough-shed', name: 'Machine and snow-plough shed (Snow Country)', character: 'workshop', roadside: true, fills: RJY('industrial/low:3'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 8, side: 3, rear: 5 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: YROOF, windowStyles: ['industrial-grid', 'small-punched'], wallMaterials: ['corrugated-metal'] }, YBLOCK)),
    // industrial medium: the road maintenance depot, the Hokkaido gambrel barn
    T(Object.assign({ id: 'rjy-road-depot', name: 'Road maintenance depot, the plough sheds (Snow Country)', character: 'warehouse', roadside: true, fills: RJY('industrial/medium:3'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 10, side: 4, rear: 8 }, minWidth: 18, maxWidth: 24, minDepth: 12, maxDepth: 16, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: W('@galvalume:2,#2f4f6f'), windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal', 'metal-panel'] }, YBLOCK)),
    T(Object.assign({ id: 'rjy-dairy-barn', name: 'Hokkaido gambrel dairy barn (Snow Country)', character: 'warehouse', inland: true, fills: RJY('industrial/medium:2'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 10, side: 5, rear: 10 }, minWidth: 14, maxWidth: 18, minDepth: 10, maxDepth: 12, roofTypes: ['gambrel'], roofMaterials: ['standing-seam-metal'], roofColors: W('#8a2e2a:3,#3f5a48:2,@galvalume'), windowStyles: ['small-punched'], wallMaterials: ['board-and-batten', 'corrugated-metal'], wallColors: W('#8a2e2a:3,#3f5a48:2,#e8e4da') }, YBLOCK)),
    // industrial high: the dairy plant (with the sake brewery and rice silo, shared)
    T(Object.assign({ id: 'rjy-dairy-plant', name: 'Dairy plant (Snow Country)', character: 'factory', fills: RJY('industrial/high:3'), floors: [2, 2], floorHeight: 5.5, setbacks: { front: 10, side: 5, rear: 10 }, minWidth: 22, maxWidth: 30, minDepth: 16, maxDepth: 22, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'concrete'] }, YBLOCK, { odds: { smokestack: 0.3 } })),
  );
  // shared: the rural apato and prefectural walk-up, the convenience store, the shopping centre and
  // the roadside store, the business hotel, the co-op branch, the clinic, the village shrine, the
  // school, the regional office block, the sake brewery, the rice silo
  also('rj-snow', [['tkr-apato', 'residential/medium:1'], ['rjs-pref-housing', 'residential/high:2'], ['jp-konbini', 'commercial/low:1'], ['okt-shopping-center', 'commercial/high:2'], ['jp-roadside-store', 'commercial/high:1'], ['rjs-coop-office', 'office/low:2'], ['tkr-clinic', 'office/medium:2'], ['jp-shrine-small', 'office/medium:1'], ['jp-school', 'office/high:2'], ['tkr-arterial-office', 'office/high:2'], ['tke-business-hotel', 'commercial/high:2'], ['rjo-brewery', 'industrial/high:2'], ['rjs-rice-silo', 'industrial/high:2']]);

  // ---- Rural Japan: Fishing Port Towns (RURAL_JAPAN_PACKS_PLAN.md phase 4) ----
  // The small fishing towns of every coast. Houses packed on the strip between the water and the
  // hill, gable ends to the lanes, salt-greyed cedar boards and tin; the boathouses (funaya) built
  // at the water's edge with the boat kept in the ground floor and the rooms upstairs; the fish
  // market shed on the quay with its concrete breakwater running out past it, tetrapods piled on
  // the sea side and a small lighthouse at its end; the ice plant and the cold store; net sheds;
  // seafood shops and minshuku inns; black pine along the shore. Test caps: 9 storeys, 30 m.
  biomes.push({
    id: 'rj-port', name: 'Fishing Port Towns', color: '#4f7f9a',
    lots: {
      residential: { estate: [18, 22], low: [8, 13], medium: [10, 15], high: [20, 26] },
      commercial: { low: [8, 16], medium: [10, 18], high: [36, 44] },
      office: { low: [12, 18], medium: [18, 24], high: [30, 36] },
      industrial: { low: [20, 28], medium: [26, 32], high: [40, 54] },
    },
    wallColors: W('#4a3a2c:3,#6a645c:2,@mortar:2,@jp-siding:2,#8a8f93:2'),
    wallMaterials: W('jp-cedar-board:5,corrugated-metal:3,stucco:2,fiber-cement:2,concrete:1'),
    roofTypes: W('gable:6,irimoya:1,flat:2,shed:1'), roofColors: W('@ibushi:4,#5a3e2e:2,#2e3440:2,@galvalume:3'),
    roofMaterials: W('kawara:5,standing-seam-metal:4,membrane:1'),
    windowStyles: W('sliding-sash:6,jp-lattice:2,small-punched:2'),
    trimColors: W('#3a2e24:3,#9aa0a4:2,#4a6a8a:1'),
    treeSpecies: W('japanese-black-pine:5,camphor:2,sugi:2,persimmon:2,yoshino-cherry,bamboo'),
    shrubSpecies: W('rhododendron:2,hydrangea:2,boxwood'),
    frontFence: { share: 0.1, styles: [['block-wall-low', 1]] },
    backFence: { share: 0.3, styles: [['block-wall', 1]] },
    garages: 0,
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp',
  });
  const RJP = PF('rj-port');
  const PHOUSE = { driveway: 0, backPorches: 'none', notch: 0, yardTrees: [0, 1], porchKinds: [['door', 1]] };
  const PBLOCK = { driveway: 0, yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]] };
  const PNOFRILL = { porch: 0, chimney: 0, dormers: 0 };
  buildingTypes.push(
    // residential estate: the net owner's house on its stone terrace, the hill house over its garage
    T(Object.assign({ id: 'rjp-net-owner', name: "Net owner's house on its terrace (Fishing Port Towns)", kura: 0.6, jpGarden: 'traditional', deepEaves: true, fills: RJP('residential/estate:4'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 2, side: 1, rear: 4 }, minWidth: 10, maxWidth: 13, minDepth: 8, maxDepth: 10, roofTypes: ['irimoya'], roofMaterials: ['kawara'], windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'], trimColors: W('#3a2e24'), frontFence: { share: 1, styles: [['stone-terrace', 2], ['temple-wall', 1]] } }, PHOUSE, { yardTrees: [1, 3], odds: Object.assign({}, PNOFRILL) })),
    T(Object.assign({ id: 'rjp-hill-house', name: 'Hill house over its garage (Fishing Port Towns)', foundation: 1.2, frontPad: true, fills: RJP('residential/estate:2'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 3, side: 1.5, rear: 3 }, minWidth: 8, maxWidth: 10, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'stucco'] }, PHOUSE, { odds: Object.assign({ wallAc: 0.8, laundry: 0.5, jpBalconies: 0.5 }, PNOFRILL) })),
    // residential low: the shore house, the rebuild (and the old fishing-village house, shared)
    T(Object.assign({ id: 'rjp-shore-house', name: 'Shore house of salt-grey boards (Fishing Port Towns)', fills: RJP('residential/low:5'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 0.3, side: 0.5, rear: 1 }, minWidth: 6, maxWidth: 7.5, minDepth: 7, maxDepth: 9, roofTypes: ['gable'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['jp-cedar-board', 'corrugated-metal'], wallColors: W('#4a3a2c:3,#6a645c:2,#8a8f93') }, PHOUSE, { yardTrees: [0, 0], odds: Object.assign({ laundry: 0.7, wallAc: 0.5, rojiPots: 0.7 }, PNOFRILL) })),
    T(Object.assign({ id: 'rjp-rebuild', name: 'Rebuilt house in siding (Fishing Port Towns)', fills: RJP('residential/low:2'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 1, side: 0.5, rear: 2 }, minWidth: 6, maxWidth: 7.5, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement'] }, PHOUSE, { yardTrees: [0, 0], odds: Object.assign({ laundry: 0.6, wallAc: 0.8 }, PNOFRILL) })),
    // residential medium: the boathouse (funaya) at the water's edge, the fishermen's row
    T(Object.assign({ id: 'rjp-funaya', name: 'Boathouse (funaya) at the water (Fishing Port Towns)', waterfront: true, boathouse: true, eavesFront: false, fills: RJP('residential/medium:4'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 3, side: 0.6, rear: 0 }, minWidth: 6, maxWidth: 8, minDepth: 9, maxDepth: 12, roofTypes: ['gable'], roofMaterials: ['kawara'], roofColors: W('@ibushi:3,#5a3e2e'), windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['jp-cedar-board'], wallColors: W('#4a3a2c:3,#5a4a3a:2,#6a645c'), trimColors: W('#3a2e24') }, PHOUSE, { yardTrees: [0, 0], odds: Object.assign({ laundry: 0.5 }, PNOFRILL) })),
    T(Object.assign({ id: 'rjp-fisher-row', name: "Row of fishermen's houses (Fishing Port Towns)", rowHouse: true, fills: RJP('residential/medium:3'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 0.5, side: 0, rear: 2 }, minWidth: 5, maxWidth: 6, minDepth: 7, maxDepth: 9, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['jp-cedar-board', 'corrugated-metal'] }, PHOUSE, { yardTrees: [0, 0], odds: Object.assign({ laundry: 0.8, rojiPots: 0.8 }, PNOFRILL) })),
    // residential high: the port-town mansion (and the prefectural walk-up, shared)
    T(Object.assign({ id: 'rjp-mansion', name: 'Port-town mansion with sea views (Fishing Port Towns)', minLot: [20, 26], fills: RJP('residential/high:3'), floors: [5, 9], floorHeight: 3.0, setbacks: { front: 4, side: 2, rear: 4 }, minWidth: 14, maxWidth: 18, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['tile-cladding', 'stucco'] }, PBLOCK, { odds: { jpBalconies: 1, laundry: 0.5 } })),
    // commercial low: the seafood shop and eatery (and the general store, shared)
    T(Object.assign({ id: 'rjp-seafood-shop', name: 'Seafood shop and eatery (Fishing Port Towns)', character: 'restaurant', trades: W('fish:4,seafood:2,dried-fish'), fills: RJP('commercial/low:5'), floors: [1, 2], floorHeight: 3.4, setbacks: { front: 0.5, side: 0.5, rear: 3 }, minWidth: 7, maxWidth: 10, minDepth: 8, maxDepth: 11, roofTypes: ['gable', 'irimoya'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['storefront', 'jp-lattice'], wallMaterials: ['jp-cedar-board', 'stucco'] }, PBLOCK, { odds: { noren: 0.9, vending: 0.6, frontOverhang: 0.5 } })),
    // commercial medium: the minshuku inn, the fishing co-op's market hall
    T(Object.assign({ id: 'rjp-minshuku', name: 'Minshuku inn (Fishing Port Towns)', character: 'restaurant', trades: W('seafood'), fills: RJP('commercial/medium:3'), floors: [2, 3], floorHeight: 2.9, setbacks: { front: 1, side: 0.8, rear: 3 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 11, roofTypes: ['gable', 'irimoya'], roofMaterials: ['kawara'], windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['jp-cedar-board', 'stucco'] }, PBLOCK, { odds: { noren: 0.8, jpBalconies: 0.5, laundry: 0.3 } })),
    T(Object.assign({ id: 'rjp-coop-shop', name: "Fishing co-op's market hall (Fishing Port Towns)", character: 'shop', trades: W('fish:3,dried-fish,seafood'), fills: RJP('commercial/medium:2'), floors: [1, 1], floorHeight: 4.5, setbacks: { front: 4, side: 2, rear: 4 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'stucco'] }, PBLOCK, { odds: { vending: 1, bigFascia: 0.6 } })),
    // commercial high: the port hotel (and the business hotel and roadside store, shared)
    T(Object.assign({ id: 'rjp-hotel', name: 'Port hotel facing the sea (Fishing Port Towns)', character: 'hotel', minLot: [34, 40], fills: RJP('commercial/high:3'), floors: [5, 8], floorHeight: 3.0, setbacks: { front: 10, side: 4, rear: 6 }, minWidth: 22, maxWidth: 28, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['tile-cladding', 'stucco'] }, PBLOCK, { odds: { jpBalconies: 0.8 } })),
    // (the station-front business hotel, kept to the harbour town's height: six to eight floors)
    T(Object.assign({ id: 'rjp-business-hotel', name: 'Business hotel by the port (Fishing Port Towns)', character: 'hotel', fills: RJP('commercial/high:2'), floors: [6, 8], floorHeight: 3.0, setbacks: { front: 2, side: 1, rear: 4 }, minWidth: 9, maxWidth: 12, minDepth: 14, maxDepth: 18, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['small-punched'], wallMaterials: ['tile-cladding', 'alc-panel'], wallColors: W('#ecebe6:2,@jp-tile:2,#8a8d90') }, PBLOCK, { yardTrees: [0, 0] })),
    // office low: the fishing co-op office, the harbour office
    T(Object.assign({ id: 'rjp-coop-office', name: 'Fishing co-op office (Fishing Port Towns)', character: 'office', fills: RJP('office/low:3'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 4, side: 2, rear: 4 }, minWidth: 10, maxWidth: 14, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['concrete', 'stucco'] }, PBLOCK, { odds: { vending: 0.6 } })),
    T(Object.assign({ id: 'rjp-harbour-office', name: 'Harbour and coast guard office (Fishing Port Towns)', character: 'office', fills: RJP('office/low:2'), floors: [2, 3], floorHeight: 3.6, setbacks: { front: 5, side: 2, rear: 5 }, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['stucco', 'concrete'], wallColors: W('#ece8dc:3,#e4e8ec') }, PBLOCK)),
    // office medium: the town branch office, the fisheries research station (and the clinic and shrine, shared)
    T(Object.assign({ id: 'rjp-branch-office', name: 'Town branch office (Fishing Port Towns)', character: 'office', fills: RJP('office/medium:3'), floors: [3, 3], floorHeight: 3.8, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 14, maxWidth: 18, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'tile-cladding'] }, PBLOCK, { yardTrees: [1, 3] })),
    T(Object.assign({ id: 'rjp-research', name: 'Fisheries research station (Fishing Port Towns)', character: 'factory', fills: RJP('office/medium:2'), floors: [2, 3], floorHeight: 3.8, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 14, maxWidth: 18, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'sliding-sash'], wallMaterials: ['stucco', 'concrete'] }, PBLOCK, { yardTrees: [1, 3] })),
    // office high: the port authority building (and the city hall, shared)
    T(Object.assign({ id: 'rjp-port-office', name: 'Port authority building (Fishing Port Towns)', character: 'office', minLot: [28, 34], fills: RJP('office/high:3'), floors: [4, 6], floorHeight: 3.8, setbacks: { front: 8, side: 4, rear: 8 }, minWidth: 18, maxWidth: 24, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'tile-cladding'] }, PBLOCK, { yardTrees: [1, 3], odds: { penthouse: 0.6 } })),
    // industrial low: the net shed, the boat repair yard
    T(Object.assign({ id: 'rjp-net-shed', name: 'Net shed by the water (Fishing Port Towns)', character: 'workshop', coast: true, fills: RJP('industrial/low:4'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 3, side: 1.5, rear: 3 }, minWidth: 8, maxWidth: 12, minDepth: 7, maxDepth: 10, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['small-punched'], wallMaterials: ['corrugated-metal', 'jp-cedar-board'] }, PBLOCK)),
    T(Object.assign({ id: 'rjp-boatyard', name: 'Boat repair yard (Fishing Port Towns)', character: 'boatyard', coast: true, fills: RJP('industrial/low:2'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 9.5, side: 2, rear: 4 }, minWidth: 9, maxWidth: 12, minDepth: 9, maxDepth: 12, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['corrugated-metal'] }, PBLOCK)),
    // industrial medium: the fish market shed on the quay (its breakwater out past it), the ice plant
    T(Object.assign({ id: 'rjp-fish-market', name: 'Fish market shed on the quay (Fishing Port Towns)', character: 'warehouse', waterfront: true, breakwater: true, fills: RJP('industrial/medium:4'), floors: [1, 1], floorHeight: 7.5, setbacks: { front: 9.5, side: 2, rear: 1 }, minWidth: 14, maxWidth: 24, minDepth: 8, maxDepth: 14, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], roofColors: W('@galvalume:3,#2f4f6f'), windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'corrugated-metal'] }, PBLOCK)),
    T(Object.assign({ id: 'rjp-ice-plant', name: 'Ice plant (Fishing Port Towns)', character: 'factory', fills: RJP('industrial/medium:3'), floors: [3, 4], floorHeight: 4.5, setbacks: { front: 5, side: 3, rear: 4 }, minWidth: 12, maxWidth: 16, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['small-punched'], wallMaterials: ['concrete', 'metal-panel'] }, PBLOCK, { odds: { smokestack: 0 } })),
    // industrial high: the cold store, the processing plant (and the shipyard, shared)
    T(Object.assign({ id: 'rjp-cold-store', name: 'Cold store (Fishing Port Towns)', character: 'warehouse', fills: RJP('industrial/high:3'), floors: [1, 1], floorHeight: 12.0, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 22, maxWidth: 30, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel'], wallColors: W('#e8e8e4:3,#d8dce0') }, PBLOCK)),
    T(Object.assign({ id: 'rjp-processing', name: 'Fish processing plant (Fishing Port Towns)', character: 'factory', fills: RJP('industrial/high:3'), floors: [2, 2], floorHeight: 5.5, setbacks: { front: 8, side: 4, rear: 8 }, minWidth: 20, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'concrete'] }, PBLOCK, { odds: { smokestack: 0.3 } })),
  );
  // shared: the old fishing-village house, the prefectural walk-up, the general store, the
  // convenience store, the business hotel and roadside store, the clinic, the shrine, the city
  // hall, the shipyard
  also('rj-port', [['tkb-fisher-house', 'residential/low:2'], ['rjs-pref-housing', 'residential/high:2'], ['rjs-general-store', 'commercial/low:2'], ['jp-konbini', 'commercial/low:1'], ['tkr-clinic', 'office/medium:1'], ['jp-shrine-small', 'office/medium:1'], ['rjs-town-hall', 'office/high:1'], ['tkr-arterial-office', 'office/high:1'], ['tkb-shipyard', 'industrial/high:1']]);
  // ---- Rural Japan: Onsen Towns (RURAL_JAPAN_PACKS_PLAN.md phase 5) ----
  // The hot-spring towns in their river valleys. The old core along the river: wooden ryokan of
  // three and four storeys with a timber balcony rail along every upper floor and shoji behind,
  // lanterns at the door; souvenir shops open to the lane; the public bathhouse under its tiled
  // roof with the curved gable over its door and steam lifting off it; a foot bath by the tourist
  // office; gas lamps along the river street, weeping willows and maples. Behind and above it the
  // concrete ryokan of the company-trip boom, some with a tiled pavilion on the roof. Test caps:
  // 12 storeys, 40 m; the wooden ryokan 4 storeys, 15 m.
  biomes.push({
    id: 'rj-onsen', name: 'Onsen Towns', color: '#9a6a4f',
    lots: {
      residential: { estate: [20, 26], low: [9, 13], medium: [14, 18], high: [24, 30] },
      commercial: { low: [7, 14], medium: [12, 18], high: [38, 46] },
      office: { low: [14, 18], medium: [18, 24], high: [30, 38] },
      industrial: { low: [12, 18], medium: [20, 28], high: [36, 48] },
    },
    wallColors: W('#ece6d8:3,@mortar:2,@jp-tile:2,#e8e0cc:2,#4a3a2c:2'),
    wallMaterials: W('jp-cedar-board:4,jp-plaster-timber:3,stucco:2,concrete:1,tile-cladding:1'),
    roofTypes: W('irimoya:4,gable:3,flat:3'), roofColors: W('@ibushi:5,#5a3e2e:2,#2e3440:2'),
    roofMaterials: W('kawara:7,standing-seam-metal:2,membrane:1'),
    windowStyles: W('jp-lattice:3,jp-shoji:3,sliding-sash:3'),
    trimColors: W('#3a2e24:3,#6a3328:2,#9aa0a4:1'),
    treeSpecies: W('weeping-willow:4,japanese-maple:4,sugi:3,yoshino-cherry:2,japanese-red-pine:2,zelkova:2,konara-oak,bamboo'),
    shrubSpecies: W('rhododendron:2,hydrangea:2,boxwood'),
    frontFence: { share: 0.15, styles: [['kuroita-bei', 1]] },
    backFence: { share: 0.3, styles: [['block-wall', 1]] },
    garages: 0,
    garden: 'japanese',
    poles: 'jp-concrete',
    shopLamps: 'gas', // (the river street: gas lamp posts, the cables buried)
    trucks: 'jp',
  });
  const RJH = PF('rj-onsen');
  const HHOUSE = { driveway: 0, backPorches: 'none', notch: 0, yardTrees: [0, 1], porchKinds: [['door', 1]] };
  const HBLOCK = { driveway: 0, yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]] };
  const HNOFRILL = { porch: 0, chimney: 0, dormers: 0 };
  buildingTypes.push(
    // residential estate: the ryokan owner's house behind its wall, the villa on the slope
    T(Object.assign({ id: 'rjh-owner-house', name: "Ryokan owner's house (Onsen Towns)", kura: 0.4, jpGarden: 'traditional', deepEaves: true, fills: RJH('residential/estate:4'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 5, side: 2, rear: 6 }, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 11, roofTypes: ['irimoya'], roofMaterials: ['kawara'], roofColors: W('@ibushi'), windowStyles: ['jp-lattice', 'jp-shoji'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board'] }, HHOUSE, { yardTrees: [2, 4], odds: HNOFRILL })),
    T(Object.assign({ id: 'rjh-villa', name: 'Villa on the slope over its garage (Onsen Towns)', foundation: 1.2, frontPad: true, fills: RJH('residential/estate:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 10, maxWidth: 13, minDepth: 8, maxDepth: 10, roofTypes: ['irimoya', 'gable'], roofMaterials: ['kawara'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['stucco', 'fiber-cement'] }, HHOUSE, { yardTrees: [2, 3], odds: HNOFRILL })),
    // residential low: the town house (and the Tokyo wooden house, shared)
    T(Object.assign({ id: 'rjh-house', name: 'Town house in siding (Onsen Towns)', fills: RJH('residential/low:5'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 1, side: 0.5, rear: 3 }, minWidth: 6.5, maxWidth: 8, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'irimoya'], roofMaterials: ['standing-seam-metal', 'kawara'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'jp-cedar-board'] }, HHOUSE, { odds: Object.assign({ laundry: 0.5 }, HNOFRILL) })),
    // residential medium: the staff dormitory (and the apato, shared)
    T(Object.assign({ id: 'rjh-staff-dorm', name: 'Ryokan staff dormitory (Onsen Towns)', fills: RJH('residential/medium:4'), floors: [2, 3], floorHeight: 2.8, setbacks: { front: 2, side: 1, rear: 4 }, minWidth: 10, maxWidth: 14, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement', 'stucco'] }, HBLOCK, { yardTrees: [0, 1], odds: { outsideGallery: 1, laundry: 1 } })),
    // residential high: the resort mansion (and the prefectural walk-up, shared)
    T(Object.assign({ id: 'rjh-resort-mansion', name: 'Resort mansion with its own bath (Onsen Towns)', minLot: [22, 28], fills: RJH('residential/high:3'), floors: [6, 10], floorHeight: 3.0, setbacks: { front: 6, side: 3, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 10, maxDepth: 13, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['tile-cladding', 'stucco'] }, HBLOCK, { steam: 0.5, odds: { jpBalconies: 1, laundry: 0.2 } })),
    // commercial low: the souvenir shop open to the lane, the public bathhouse
    T(Object.assign({ id: 'rjh-souvenir', name: 'Souvenir shop open to the lane (Onsen Towns)', character: 'shop', trades: W('gifts:4,sweets:3,crafts,soba'), unitWidth: 6, streetWall: true, flush: true, fills: RJH('commercial/low:5'), floors: [2, 2], floorHeight: 3.2, setbacks: { front: 0, side: 0, rear: 4 }, minWidth: 6, maxWidth: 7, minDepth: 10, maxDepth: 12, roofTypes: ['gable'], roofMaterials: ['kawara'], roofColors: W('@ibushi'), windowStyles: ['jp-lattice'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'] }, HBLOCK, { yardTrees: [0, 0], hisashi: true, eavesFront: true, odds: { porch: 0, chimney: 0, dormers: 0, noren: 1, chochin: 0.6 } })),
    T(Object.assign({ id: 'rjh-bathhouse', name: 'Public bathhouse (sotoyu) (Onsen Towns)', trades: W('sento'), karahafu: 1, steam: 1, deepEaves: true, fills: RJH('commercial/low:2'), floors: [1, 1], floorHeight: 4.5, setbacks: { front: 4, side: 1.5, rear: 3 }, minWidth: 9, maxWidth: 12, minDepth: 9, maxDepth: 11, roofTypes: ['irimoya'], roofMaterials: ['kawara'], roofColors: W('@ibushi'), windowStyles: ['jp-lattice'], wallMaterials: ['jp-plaster-timber', 'jp-cedar-board'], trimColors: W('#3a2e24') }, HBLOCK, { yardTrees: [0, 1], odds: { porch: 0, chimney: 0, dormers: 0, noren: 1, smokestack: 0.4 } })),
    // commercial medium: the wooden ryokan with a balcony on every upper floor, the minshuku
    T(Object.assign({ id: 'rjh-wooden-ryokan', name: 'Wooden ryokan of three or four storeys (Onsen Towns)', character: 'hotel', woodBalcony: 1, upperWindows: 'jp-shoji', eavesFront: true, fills: RJH('commercial/medium:4'), floors: [3, 4], floorHeight: 3.0, setbacks: { front: 1.5, side: 0.4, rear: 3 }, minWidth: 10, maxWidth: 14, minDepth: 9, maxDepth: 12, roofTypes: ['irimoya', 'gable'], roofMaterials: ['kawara'], roofColors: W('@ibushi'), windowStyles: ['jp-lattice'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'], wallColors: W('#4a3a2c:3,#5a4232:2,#ece6d8:2'), trimColors: W('#3a2e24:3,#6a3328:2') }, HBLOCK, { yardTrees: [0, 1], odds: { porch: 0, chimney: 0, dormers: 0, noren: 1, chochin: 1 } })),
    T(Object.assign({ id: 'rjh-minshuku', name: 'Minshuku inn (Onsen Towns)', character: 'restaurant', trades: W('soba'), fills: RJH('commercial/medium:2'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 1.5, side: 0.8, rear: 3 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'irimoya'], roofMaterials: ['kawara'], windowStyles: ['sliding-sash', 'jp-lattice'], wallMaterials: ['jp-cedar-board', 'stucco'] }, HBLOCK, { odds: { noren: 0.9, chochin: 0.5, laundry: 0.3 } })),
    // commercial high: the concrete ryokan of the boom (a tiled pavilion on some roofs), the resort hotel
    T(Object.assign({ id: 'rjh-slab-ryokan', name: 'Concrete ryokan of the boom years (Onsen Towns)', character: 'hotel', crownRoof: 0.5, steam: 0.5, minLot: [36, 44], fills: RJH('commercial/high:3'), floors: [6, 12], floorHeight: 3.1, setbacks: { front: 8, side: 4, rear: 6 }, minWidth: 24, maxWidth: 30, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash', 'ribbon'], wallMaterials: ['concrete', 'tile-cladding', 'weathered-concrete'], wallColors: W('#ece6d8:3,@jp-tile:2,#c8c0b0:2') }, HBLOCK, { odds: { jpBalconies: 0.6, frontOverhang: 1, roofSign: 0.5 } })),
    T(Object.assign({ id: 'rjh-resort-hotel', name: 'Resort hotel of glass and timber (Onsen Towns)', character: 'hotel', wings: 0.5, minLot: [36, 44], fills: RJH('commercial/high:2'), floors: [4, 6], floorHeight: 3.2, setbacks: { front: 10, side: 5, rear: 8 }, minWidth: 26, maxWidth: 32, minDepth: 11, maxDepth: 14, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['picture', 'ribbon'], wallMaterials: ['glass', 'jp-cedar-board'] }, HBLOCK, { yardTrees: [2, 4], odds: { jpBalconies: 0.4 } })),
    // office low: the tourist office with its foot bath, the onsen co-op (and the police box, shared)
    T(Object.assign({ id: 'rjh-info', name: 'Tourist office with a foot bath (Onsen Towns)', character: 'office', ashiyu: 1, fills: RJH('office/low:3'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 4.5, side: 2, rear: 4 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 10, roofTypes: ['irimoya'], roofMaterials: ['kawara'], roofColors: W('@ibushi'), windowStyles: ['jp-lattice', 'picture'], wallMaterials: ['jp-cedar-board'] }, HBLOCK, { yardTrees: [0, 1], odds: HNOFRILL })),
    T(Object.assign({ id: 'rjh-coop-office', name: 'Onsen co-op office (Onsen Towns)', character: 'office', fills: RJH('office/low:3'), floors: [2, 2], floorHeight: 3.4, setbacks: { front: 2, side: 1, rear: 4 }, minWidth: 8, maxWidth: 12, minDepth: 8, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['stucco', 'tile-cladding'] }, HBLOCK)),
    // office medium: the 1930s concrete town office (and the clinic, shared)
    T(Object.assign({ id: 'rjh-town-office', name: 'Concrete town office of the 1930s (Onsen Towns)', character: 'office', deepEaves: true, fills: RJH('office/medium:3'), floors: [2, 3], floorHeight: 3.8, setbacks: { front: 8, side: 3, rear: 6 }, minWidth: 14, maxWidth: 20, minDepth: 10, maxDepth: 13, roofTypes: ['flat', 'irimoya'], roofMaterials: ['membrane', 'kawara'], windowStyles: ['small-punched', 'sliding-sash'], wallMaterials: ['concrete', 'stucco'] }, HBLOCK)),
    // office high: the civic hall under a tiled crown (and the arterial office, shared)
    T(Object.assign({ id: 'rjh-civic-hall', name: 'Spa-town civic hall under a tiled crown (Onsen Towns)', character: 'office', crownRoof: 1, minLot: [30, 36], fills: RJH('office/high:3'), floors: [3, 4], floorHeight: 4.0, setbacks: { front: 10, side: 5, rear: 8 }, minWidth: 22, maxWidth: 28, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete'] }, HBLOCK, { yardTrees: [2, 4] })),
    // industrial low: the spring pumping house (and the woodwork shop, shared)
    T(Object.assign({ id: 'rjh-pump-house', name: 'Spring pumping house (Onsen Towns)', character: 'workshop', steam: 1, fills: RJH('industrial/low:3'), floors: [1, 1], floorHeight: 3.4, setbacks: { front: 4, side: 2, rear: 3 }, minWidth: 6, maxWidth: 9, minDepth: 5, maxDepth: 7, roofTypes: ['flat', 'shed'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['small-punched'], wallMaterials: ['concrete'] }, HBLOCK)),
    // industrial medium: the hotel laundry, the hot-water tank house
    T(Object.assign({ id: 'rjh-laundry', name: 'Hotel laundry (Onsen Towns)', character: 'factory', fills: RJH('industrial/medium:3'), floors: [1, 2], floorHeight: 4.5, setbacks: { front: 6, side: 3, rear: 4 }, minWidth: 12, maxWidth: 18, minDepth: 10, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'concrete'] }, HBLOCK, { odds: { smokestack: 0.6 } })),
    T(Object.assign({ id: 'rjh-tank-house', name: 'Hot-spring water tank house (Onsen Towns)', character: 'warehouse', steam: 1, fills: RJH('industrial/medium:2'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 6, side: 3, rear: 4 }, minWidth: 10, maxWidth: 14, minDepth: 8, maxDepth: 11, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['small-punched'], wallMaterials: ['jp-cedar-board', 'concrete'] }, HBLOCK)),
    // industrial high: the bottling and food plant (and the bus depot, shared)
    T(Object.assign({ id: 'rjh-bottling', name: 'Spring-water bottling and food plant (Onsen Towns)', character: 'factory', fills: RJH('industrial/high:3'), floors: [2, 2], floorHeight: 5.5, setbacks: { front: 8, side: 4, rear: 8 }, minWidth: 20, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'concrete'] }, HBLOCK, { odds: { smokestack: 0.3 } })),
  );
  // shared: the wooden house, the apato, the prefectural walk-up, the police box, the clinic, the
  // arterial office, the woodwork shop, the bus depot
  also('rj-onsen', [['jp-konbini', 'commercial/low:1'], ['tkr-wooden-house', 'residential/low:2'], ['tkr-apato', 'residential/medium:2'], ['rjs-pref-housing', 'residential/high:2'], ['jp-koban', 'office/low:1'], ['tkr-clinic', 'office/medium:1'], ['tkr-arterial-office', 'office/high:1'], ['rjo-workshop', 'industrial/low:2'], ['okn-bus-depot', 'industrial/high:2']]);
  // ---- Rural Japan: Regional Roadside Town (RURAL_JAPAN_PACKS_PLAN.md phase 5b) ----
  // The bypass a few kilometres out of any country town: the home centre, the drug store, the
  // supermarket and the shopping centre behind their car parks, the car dealers, the family
  // restaurants and the pachinko hall, the konbini and the petrol station, the funeral hall; behind
  // it rows of new two-storey houses in siding with a carport and a kei car on the paved front, the
  // small prefectural blocks, and out at the edge the machinery dealer, self-storage, logistics
  // sheds and the town's industrial park. Test caps: 8 storeys, 30 m.
  biomes.push({
    id: 'rj-roadside', name: 'Regional Roadside Town', color: '#8a8f6a',
    lots: {
      residential: { estate: [22, 28], low: [12, 18], medium: [11, 16], high: [24, 34] },
      commercial: { low: [26, 34], medium: [44, 54], high: [60, 80] },
      office: { low: [14, 20], medium: [22, 30], high: [34, 40] },
      industrial: { low: [30, 40], medium: [40, 54], high: [60, 80] },
    },
    wallColors: W('@jp-siding:5,#ecebe6:3,#e6e0d2:2,#c8c0b0:2,#8a8d90:1'),
    wallMaterials: W('fiber-cement:6,metal-panel:3,stucco:2,alc-panel:2'),
    roofTypes: W('gable:4,hip:3,shed:2,flat:3'), roofColors: W('#2e3440:3,#5a4a40:2,#3f5a48:1,@galvalume:2,#8a2e2a:1'),
    roofMaterials: W('standing-seam-metal:5,asphalt-shingle:2,kawara:1,membrane:2'),
    windowStyles: W('sliding-sash:7,picture:2,storefront:1'),
    trimColors: W('#9aa0a4:3,#e8e8e4:3,#4a3a2c:2'),
    treeSpecies: W('zelkova:3,yoshino-cherry:2,camphor:2,konara-oak:2,sugi:2,persimmon:2,japanese-maple'),
    shrubSpecies: W('boxwood:3,rhododendron:2,hydrangea'),
    frontFence: { share: 0.3, styles: [['block-wall-low', 2], ['hedge-ikegaki', 1]] },
    backFence: { share: 0.5, styles: [['block-wall', 2], ['chain-link', 1]] },
    garages: 0, // (carports over the paved front, never garages)
    garden: 'japanese',
    poles: 'jp-concrete',
    trucks: 'jp',
  });
  const RJR = PF('rj-roadside');
  const RRHOUSE = { driveway: 0, backPorches: 'none', notch: 0, yardTrees: [0, 1], porchKinds: [['door', 1]] };
  const RRBLOCK = { driveway: 0, yardTrees: [0, 2], notch: 0, porchKinds: [['door', 1]] };
  const RRNOFRILL = { porch: 0, chimney: 0, dormers: 0 };
  buildingTypes.push(
    // residential estate: the new house on a big plot, the builder's show house
    T(Object.assign({ id: 'rjr-new-house', name: 'New two-storey house on a big plot (Regional Roadside Town)', frontPad: true, carport: 0.8, fills: RJR('residential/estate:4'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 6.5, side: 2.5, rear: 5 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 10, roofTypes: ['gable', 'hip'], roofMaterials: ['standing-seam-metal', 'kawara'], windowStyles: ['sliding-sash', 'picture'], wallMaterials: ['fiber-cement'] }, RRHOUSE, { yardTrees: [1, 3], odds: RRNOFRILL })),
    T(Object.assign({ id: 'rjr-show-house', name: "Builder's modern house (Regional Roadside Town)", frontPad: true, carport: 0.5, fills: RJR('residential/estate:2'), floors: [2, 2], floorHeight: 3.0, setbacks: { front: 6.5, side: 2.5, rear: 5 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 10, roofTypes: ['shed', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['fiber-cement', 'stucco'], wallColors: W('#ecebe6:2,#3a3c3e,#c8c0b0') }, RRHOUSE, { yardTrees: [1, 2], odds: RRNOFRILL })),
    // residential low: the siding house with a carport and a kei car (and the farm-family house, shared)
    T(Object.assign({ id: 'rjr-siding-house', name: 'Siding house with a carport (Regional Roadside Town)', frontPad: true, carport: 0.7, fills: RJR('residential/low:5'), floors: [2, 2], floorHeight: 2.9, setbacks: { front: 5.5, side: 1.2, rear: 3 }, minWidth: 7, maxWidth: 9, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'hip', 'shed'], roofMaterials: ['standing-seam-metal', 'asphalt-shingle'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement'] }, RRHOUSE, { odds: Object.assign({ laundry: 0.3 }, RRNOFRILL) })),
    // residential medium: the two-storey rental apartment over its parking (and the apato, shared)
    T(Object.assign({ id: 'rjr-rental', name: 'Two-storey rental apartment (Regional Roadside Town)', fills: RJR('residential/medium:4'), floors: [2, 2], floorHeight: 2.8, setbacks: { front: 5, side: 1, rear: 2 }, minWidth: 9, maxWidth: 12, minDepth: 7, maxDepth: 9, roofTypes: ['gable', 'shed'], roofMaterials: ['standing-seam-metal'], windowStyles: ['sliding-sash'], wallMaterials: ['fiber-cement'], wallColors: W('#ecebe6:2,#e6e0d2,#c8c0b0,#8a8d90') }, RRBLOCK, { yardTrees: [0, 0], odds: { outsideGallery: 1, laundry: 0.6 } })),
    // residential high: the small prefectural block (and the walk-up, shared)
    T(Object.assign({ id: 'rjr-pref-block', name: 'Small prefectural housing block (Regional Roadside Town)', fills: RJR('residential/high:3'), floors: [3, 4], floorHeight: 2.8, setbacks: { front: 6, side: 4, rear: 6 }, minWidth: 16, maxWidth: 24, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['sliding-sash'], wallMaterials: ['concrete', 'stucco'] }, RRBLOCK, { odds: { jpBalconies: 1, laundry: 0.6 } })),
    // commercial low: the konbini, the coin laundry, the petrol station, the ramen shop, each on its car park
    T(Object.assign({ id: 'rjr-konbini', parking: true, name: 'Convenience store on its car park (Regional Roadside Town)', character: 'shop', trades: W('general'), fills: RJR('commercial/low:4'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 14, side: 4, rear: 4 }, minWidth: 12, maxWidth: 14, minDepth: 11, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'stucco'], wallColors: W('#f0ece4:3,#e8e8e4') }, RRBLOCK, { yardTrees: [0, 1], odds: { vending: 1, bigFascia: 1 } })),
    T(Object.assign({ id: 'rjr-coin-laundry', parking: true, name: 'Coin laundry (Regional Roadside Town)', character: 'shop', trades: W('laundry'), fills: RJR('commercial/low:2'), floors: [1, 1], floorHeight: 3.6, setbacks: { front: 12, side: 6, rear: 6 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 10, roofTypes: ['flat', 'shed'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'alc-panel'] }, RRBLOCK, { yardTrees: [0, 1], odds: { bigFascia: 1, vending: 0.5 } })),
    T(Object.assign({ id: 'jp-roadside-gas', name: 'Roadside petrol station (Japan)', character: 'gas', fills: RJR('commercial/low:2'), floors: [1, 1], floorHeight: 4.0, setbacks: { front: 14, side: 6, rear: 5 }, minWidth: 10, maxWidth: 13, minDepth: 7, maxDepth: 9, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel'], wallColors: W('#f0ece4:2,#e8e8e4') }, RRBLOCK, { yardTrees: [0, 0] })),
    // (the town petrol station: on a double lot in a village's or port's shops, the shop to one side and its
    // forecourt down the other under a canopy: view3d.js SIDE_GAS)
    T(Object.assign({ id: 'jp-town-gas', name: 'Town petrol station (Japan)', character: 'gas', bigLot: true, fills: [...PF('rj-satoyama')('commercial/low:0.8'), ...PF('rj-port')('commercial/low:0.5')], floors: [1, 1], floorHeight: 4.0, setbacks: { front: 2, side: 0.6, rear: 1.5 }, minWidth: 6, maxWidth: 8, minDepth: 6, maxDepth: 8, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel'], wallColors: W('#f0ece4:2,#e8e8e4') }, RRBLOCK, { driveway: 14, yardTrees: [0, 0] })),
    T(Object.assign({ id: 'rjr-ramen', parking: true, name: 'Roadside ramen shop (Regional Roadside Town)', character: 'restaurant', trades: W('ramen'), fills: RJR('commercial/low:2'), floors: [1, 1], floorHeight: 3.8, setbacks: { front: 13, side: 5, rear: 5 }, minWidth: 10, maxWidth: 13, minDepth: 9, maxDepth: 12, roofTypes: ['gable', 'irimoya', 'flat'], roofMaterials: ['kawara', 'standing-seam-metal'], windowStyles: ['storefront', 'jp-lattice'], wallMaterials: ['stucco', 'jp-cedar-board'] }, RRBLOCK, { yardTrees: [0, 1], odds: { noren: 1, bigFascia: 0.8 } })),
    // commercial medium: the drug store, the bowling and karaoke box (and the family restaurant and pachinko, shared)
    T(Object.assign({ id: 'rjr-drugstore', name: 'Drug store over its car park (Regional Roadside Town)', character: 'bigbox', fills: RJR('commercial/medium:4'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 22, side: 4, rear: 4 }, minWidth: 24, maxWidth: 30, minDepth: 18, maxDepth: 24, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'stucco'] }, RRBLOCK, { odds: { bigFascia: 1 } })),
    T(Object.assign({ id: 'rjr-bowling', name: 'Bowling and karaoke box (Regional Roadside Town)', character: 'bigbox', trades: W('bowling'), fills: RJR('commercial/medium:2'), floors: [2, 2], floorHeight: 5.0, setbacks: { front: 20, side: 4, rear: 4 }, minWidth: 26, maxWidth: 32, minDepth: 20, maxDepth: 26, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront', 'small-punched'], wallMaterials: ['metal-panel'], wallColors: W('#ecebe6:2,#2a2c2e,#c84a3a,#2f4f7a') }, RRBLOCK, { odds: { bigFascia: 1, roofSign: 0.9 } })),
    // a batting centre: a long low hall of batting booths and machines on its car park, the net cage
    // behind it over the range (view3d.js battingNets, type.nets)
    T(Object.assign({ id: 'rjr-batting', name: 'Batting centre under its tall net cage (Regional Roadside Town)', character: 'shop', parking: true, nets: true, fills: RJR('commercial/medium:1'), floors: [1, 1], floorHeight: 4.6, setbacks: { front: 14, side: 3, rear: 26 }, minWidth: 18, maxWidth: 24, minDepth: 9, maxDepth: 11, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel'], wallColors: W('#ecebe6:2,#2f6b4a,#2f4f7a') }, RRBLOCK, { yardTrees: [0, 0], odds: { bigFascia: 1, roofSign: 0.5 } })),
    // commercial high: the home centre (and the supermarket box, the shopping centre, the car dealer, the roadside station, shared)
    T(Object.assign({ id: 'rjr-home-center', name: 'Home centre on the bypass (Regional Roadside Town)', character: 'bigbox', roadside: true, minLot: [56, 70], fills: RJR('commercial/high:3'), floors: [1, 1], floorHeight: 6.0, setbacks: { front: 26, side: 4, rear: 6 }, minWidth: 40, maxWidth: 52, minDepth: 28, maxDepth: 36, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['storefront'], wallMaterials: ['metal-panel', 'alc-panel'], wallColors: W('#ecebe6:2,#e6e0d2,#5f8a8a') }, RRBLOCK, { odds: { bigFascia: 1 } })),
    // office low: the insurance or estate agent's office, the dental clinic (and the police box, shared)
    T(Object.assign({ id: 'rjr-agency', parking: true, name: 'Insurance or estate agent office (Regional Roadside Town)', character: 'office', fills: RJR('office/low:3'), floors: [2, 2], floorHeight: 3.3, setbacks: { front: 7, side: 2, rear: 3 }, minWidth: 8, maxWidth: 12, minDepth: 8, maxDepth: 11, roofTypes: ['flat', 'shed'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['picture', 'sliding-sash'], wallMaterials: ['alc-panel', 'stucco'] }, RRBLOCK, { odds: { bigFascia: 0.6 } })),
    T(Object.assign({ id: 'rjr-dental', parking: true, name: 'Dental clinic on its car park (Regional Roadside Town)', character: 'office', fills: RJR('office/low:2'), floors: [1, 2], floorHeight: 3.4, setbacks: { front: 8, side: 2, rear: 3 }, minWidth: 9, maxWidth: 12, minDepth: 8, maxDepth: 11, roofTypes: ['flat', 'hip'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['picture'], wallMaterials: ['stucco', 'fiber-cement'], wallColors: W('#f0ece4:2,#ecebe6') }, RRBLOCK)),
    // office medium: the funeral hall, the co-op bank branch (and the clinic, shared)
    T(Object.assign({ id: 'rjr-funeral-hall', parking: true, name: 'Funeral hall on its car park (Regional Roadside Town)', character: 'office', fills: RJR('office/medium:3'), floors: [1, 2], floorHeight: 4.5, setbacks: { front: 14, side: 4, rear: 5 }, minWidth: 18, maxWidth: 24, minDepth: 14, maxDepth: 18, roofTypes: ['irimoya', 'flat'], roofMaterials: ['kawara', 'membrane'], roofColors: W('@ibushi'), windowStyles: ['picture'], wallMaterials: ['stucco', 'tile-cladding'], wallColors: W('#e6e0d2:2,#c8c0b0') }, RRBLOCK, { yardTrees: [2, 4] })),
    T(Object.assign({ id: 'rjr-coop-bank', parking: true, name: 'Farm co-op bank branch (Regional Roadside Town)', character: 'office', fills: RJR('office/medium:2'), floors: [2, 2], floorHeight: 3.6, setbacks: { front: 12, side: 3, rear: 4 }, minWidth: 14, maxWidth: 18, minDepth: 10, maxDepth: 14, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon', 'picture'], wallMaterials: ['tile-cladding', 'stucco'] }, RRBLOCK)),
    // office high: the regional government office (and the town hall and school, shared)
    T(Object.assign({ id: 'rjr-regional-office', parking: true, name: 'Regional government office (Regional Roadside Town)', character: 'office', minLot: [32, 38], fills: RJR('office/high:3'), floors: [4, 6], floorHeight: 3.8, setbacks: { front: 12, side: 5, rear: 8 }, minWidth: 22, maxWidth: 28, minDepth: 12, maxDepth: 15, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['ribbon'], wallMaterials: ['concrete', 'tile-cladding'] }, RRBLOCK, { yardTrees: [2, 4] })),
    // industrial low: the farm machinery dealer, self-storage
    T(Object.assign({ id: 'rjr-machinery', name: 'Farm machinery dealer (Regional Roadside Town)', character: 'workshop', fills: RJR('industrial/low:3'), floors: [1, 1], floorHeight: 5.0, setbacks: { front: 12, side: 3, rear: 4 }, minWidth: 14, maxWidth: 20, minDepth: 10, maxDepth: 14, roofTypes: ['gable', 'flat'], roofMaterials: ['standing-seam-metal', 'membrane'], windowStyles: ['storefront', 'industrial-grid'], wallMaterials: ['metal-panel'], wallColors: W('#ecebe6:2,#c84a3a,#3f6a4a,#e8a030') }, RRBLOCK, { odds: { bigFascia: 1 } })),
    T(Object.assign({ id: 'rjr-self-storage', name: 'Self-storage sheds (Regional Roadside Town)', character: 'warehouse', fills: RJR('industrial/low:2'), floors: [1, 1], floorHeight: 3.2, setbacks: { front: 10, side: 3, rear: 4 }, minWidth: 18, maxWidth: 26, minDepth: 6, maxDepth: 8, roofTypes: ['shed', 'flat'], roofMaterials: ['standing-seam-metal'], windowStyles: ['small-punched'], wallMaterials: ['metal-panel', 'corrugated-metal'], wallColors: W('#e8e8e4:2,#2f4f7a,#c84a3a') }, RRBLOCK, { yardTrees: [0, 0] })),
    // industrial medium: the logistics shed, the precast works
    T(Object.assign({ id: 'rjr-logistics', name: 'Logistics shed (Regional Roadside Town)', character: 'warehouse', fills: RJR('industrial/medium:3'), floors: [1, 1], floorHeight: 8.0, setbacks: { front: 14, side: 4, rear: 6 }, minWidth: 26, maxWidth: 36, minDepth: 18, maxDepth: 26, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel'] }, RRBLOCK)),
    T(Object.assign({ id: 'rjr-precast', name: 'Precast concrete works (Regional Roadside Town)', character: 'factory', fills: RJR('industrial/medium:2'), floors: [1, 1], floorHeight: 7.0, setbacks: { front: 12, side: 4, rear: 10 }, minWidth: 20, maxWidth: 28, minDepth: 14, maxDepth: 20, roofTypes: ['gable'], roofMaterials: ['standing-seam-metal'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel', 'concrete'] }, RRBLOCK, { odds: { smokestack: 0 } })),
    // industrial high: the industrial park's plant and its distribution centre (and the canal warehouse, shared)
    T(Object.assign({ id: 'rjr-plant', name: 'Industrial park plant (Regional Roadside Town)', character: 'factory', fills: RJR('industrial/high:3'), floors: [2, 2], floorHeight: 6.0, setbacks: { front: 16, side: 6, rear: 12 }, minWidth: 34, maxWidth: 48, minDepth: 22, maxDepth: 32, roofTypes: ['flat', 'gable'], roofMaterials: ['membrane', 'standing-seam-metal'], windowStyles: ['industrial-grid', 'ribbon'], wallMaterials: ['metal-panel', 'alc-panel'] }, RRBLOCK, { odds: { smokestack: 0.3 } })),
    T(Object.assign({ id: 'rjr-distribution', name: 'Distribution centre (Regional Roadside Town)', character: 'warehouse', fills: RJR('industrial/high:2'), floors: [1, 1], floorHeight: 11.0, setbacks: { front: 18, side: 6, rear: 8 }, minWidth: 36, maxWidth: 50, minDepth: 26, maxDepth: 36, roofTypes: ['flat'], roofMaterials: ['membrane'], windowStyles: ['industrial-grid'], wallMaterials: ['metal-panel'] }, RRBLOCK)),
  );
  // shared: the farm-family house, the apato, the prefectural walk-up, the family restaurant, the
  // pachinko hall, the supermarket box, the shopping centre, the car dealer, the roadside station,
  // the police box, the clinic, the town hall, the school, the canal warehouse
  also('rj-roadside', [['rjs-new-house', 'residential/low:2'], ['tkr-apato', 'residential/medium:2'], ['rjs-pref-housing', 'residential/high:2'], ['tkr-famires', 'commercial/medium:2'], ['tke-pachinko', 'commercial/medium:2'], ['jp-roadside-store', 'commercial/high:3'], ['okt-shopping-center', 'commercial/high:2'], ['okt-car-dealer', 'commercial/high:2'], ['jp-roadside-station', 'commercial/high:1'], ['jp-koban', 'office/low:1'], ['tkr-clinic', 'office/medium:1'], ['rjs-town-hall', 'office/high:2'], ['jp-school', 'office/high:1'], ['tkb-warehouse', 'industrial/high:1']]);
  // ---- Rural Japan: the local line (RURAL_JAPAN_PACKS_PLAN.md phase 6) ----
  // Every rural pack's railway: one track of 1,067 mm gauge on sleepers, unfenced, no overhead
  // wire; two-car diesel railcars; short platforms; a wooden station building at a platform's end;
  // Japanese level crossings.
  const RJ_LINE = { commuter: 'jp-dmu', tracks: 1, gauge: 1.067, sleepers: true, crossing: 'jp', lineFence: false, platform: 44, station: 'rj-station-wood', canopy: '#5e6b62', platforms: 1 };
  for (const b of biomes) if (/^rj-/.test(b.id) && !b.transit) b.transit = Object.assign({}, RJ_LINE);
  buildingTypes.push(
    // the wooden country station of the Taisho and Showa years: cedar boards and plaster under a
    // tiled hipped-gable roof, deep eaves over the platform side (no fills: the railway places it)
    T(Object.assign({ id: 'rj-station-wood', name: 'Wooden country station (Japan)', character: 'office', deepEaves: true, fills: [], floors: [1, 1], floorHeight: 3.8, setbacks: { front: 0, side: 0, rear: 0 }, minWidth: 16, maxWidth: 16, minDepth: 7, maxDepth: 7, roofTypes: ['irimoya', 'gable'], roofMaterials: ['kawara', 'standing-seam-metal'], roofColors: W('@ibushi:3,#2f4f6f,#8a2e2a'), windowStyles: ['jp-lattice', 'sliding-sash'], wallMaterials: ['jp-cedar-board', 'jp-plaster-timber'], wallColors: W('#4a3a2c:2,#ece6d8:2,#5a4a3a'), trimColors: W('#3a2e24:2,#e8e8e4') }, { driveway: 0, yardTrees: [0, 0], notch: 0, porchKinds: [['door', 1]], odds: { porch: 0, chimney: 0, dormers: 0 } })),
  );
  // Where each regional pack belongs, for the pickers: country > region > city. A pack can carry
  // its own place (biome.place = {country, region, city}, set in the Style Library), which wins;
  // packs with neither (made from scratch on a map) are filed under 'Your own packs'. Regions are
  // listed in PACK_REGIONS order, packs without a city first, then by city.
  const US = 'United States', JP = 'Japan';
  const PACK_REGIONS = {
    [US]: ['Nationwide', 'New England', 'Mid-Atlantic', 'Midwest', 'South', 'Mountain West', 'Southwest', 'West Coast', 'Hawaii'],
    // Japan's regions north to south; the Tokyo packs file under Kanto, Okinawa's under Okinawa
    [JP]: ['Nationwide', 'Hokkaido', 'Tohoku', 'Kanto', 'Chubu', 'Kansai', 'Chugoku', 'Shikoku', 'Kyushu', 'Okinawa'],
  };
  const packPlaces = {};
  const place = (region, city, ids, country = US) => ids.forEach((id) => (packPlaces[id] = { country, region, city: city || '' }));
  place('Nationwide', '', ['dense-downtown', 'rural-farmland']);
  place('New England', '', ['coastal-new-england', 'northeast-colonial']);
  place('New England', 'Boston', ['bos-brick-rows', 'bos-three-deckers', 'bos-downtown']);
  place('Mid-Atlantic', '', ['classic-northeast-urban']);
  place('Mid-Atlantic', 'New York City', ['nyc-brownstone', 'nyc-outer-boroughs', 'nyc-manhattan-towers']);
  place('Mid-Atlantic', 'Washington, DC', ['dc-rowhouse', 'dc-downtown', 'dc-federal']);
  place('Midwest', '', ['suburban-midwest']);
  place('Midwest', 'Chicago', ['chi-flats', 'chi-bungalow', 'chi-loop']);
  place('South', '', ['southern-gulf']);
  place('South', 'New Orleans', ['nola-quarter', 'nola-shotgun', 'nola-garden']);
  place('Mountain West', 'Jackson Hole', ['jh-town', 'jh-valley', 'jh-village']);
  place('Southwest', '', ['desert-southwest']);
  place('Southwest', 'Las Vegas', ['lv-strip', 'lv-valley']);
  place('West Coast', '', ['pacific-northwest']);
  place('West Coast', 'Los Angeles', ['la-flats', 'la-downtown']);
  place('West Coast', 'San Francisco', ['sf-rows', 'sf-downtown']);
  place('West Coast', 'San Diego', ['sd-beach', 'sd-downtown']);
  place('Hawaii', 'Honolulu', ['hnl-waikiki', 'hnl-neighborhoods']);
  place('Kanto', 'Tokyo', ['tky-residential', 'tky-shitamachi', 'tky-ekimae', 'tky-marunouchi', 'tky-bayside'], JP);
  place('Okinawa', 'Central Okinawa', ['oki-town', 'oki-coast'], JP);
  place('Okinawa', 'Naha', ['oki-naha'], JP);
  place('Okinawa', 'Northern villages', ['oki-village'], JP);
  place('Nationwide', '', ['rj-satoyama', 'rj-oldtown', 'rj-snow', 'rj-port', 'rj-onsen', 'rj-roadside'], JP); // (rural Japan: a kind of place found all over the country)
  const OWN = { country: '', region: 'Your own packs', city: '' };
  const packPlace = (b) => {
    const own = b && b.place, def = b && packPlaces[b.id];
    if (own && own.region) return { country: own.country || '', region: own.region, city: own.city || '' };
    return def ? Object.assign({}, def) : Object.assign({}, OWN);
  };
  // packs -> [{country, region, label, packs: [biome]}], in display order. label is the region,
  // prefixed with its country once the library holds packs from more than one country.
  function packGroups(list) {
    const countries = Object.keys(PACK_REGIONS);
    const groups = new Map();
    for (const b of list) {
      const pl = packPlace(b), key = pl.country + '|' + pl.region;
      if (!groups.has(key)) groups.set(key, { country: pl.country, region: pl.region, packs: [] });
      groups.get(key).packs.push({ biome: b, city: pl.city });
    }
    const cRank = (c) => (c === '' ? 1e6 : countries.includes(c) ? countries.indexOf(c) : countries.length + c.charCodeAt(0));
    const rRank = (g) => { const r = PACK_REGIONS[g.country] || []; return r.includes(g.region) ? r.indexOf(g.region) : r.length; };
    const out = [...groups.values()].sort((a, b) => cRank(a.country) - cRank(b.country) || a.country.localeCompare(b.country) || rRank(a) - rRank(b) || a.region.localeCompare(b.region));
    const many = new Set(out.map((g) => g.country).filter(Boolean)).size > 1;
    for (const g of out) {
      const cities = [];
      g.packs.forEach((p) => p.city && !cities.includes(p.city) && cities.push(p.city));
      g.packs = g.packs.filter((p) => !p.city).concat(...cities.map((c) => g.packs.filter((p) => p.city === c)));
      g.label = many && g.country ? g.country + ' · ' + g.region : g.region;
    }
    return out;
  }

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
    { id: 'smw-res-low', name: 'Suburban Midwest · residential · low (ranches, split-levels, two-storeys)', biome: 'suburban-midwest', use: 'residential', density: 'low' },
    { id: 'smw-res-medium', name: 'Suburban Midwest · residential · medium (foursquares and bungalows)', biome: 'suburban-midwest', use: 'residential', density: 'medium' },
    { id: 'smw-office-medium', name: 'Suburban Midwest · office · medium (office park)', biome: 'suburban-midwest', use: 'office', density: 'medium' },
    { id: 'pnw-res-medium', name: 'Pacific Northwest · residential · medium (Craftsman bungalows)', biome: 'pacific-northwest', use: 'residential', density: 'medium' },
    { id: 'pnw-res-low', name: 'Pacific Northwest · residential · low (ramblers and split-entries)', biome: 'pacific-northwest', use: 'residential', density: 'low' },
    { id: 'pnw-office-high', name: 'Pacific Northwest · office · high (tech campus)', biome: 'pacific-northwest', use: 'office', density: 'high' },
    { id: 'dsw-res-low', name: 'Desert Southwest · residential · low (tile ranches and tract houses)', biome: 'desert-southwest', use: 'residential', density: 'low' },
    { id: 'dsw-res-medium', name: 'Desert Southwest · residential · medium (Sonoran rows and patio homes)', biome: 'desert-southwest', use: 'residential', density: 'medium' },
    { id: 'dsw-res-estate', name: 'Desert Southwest · residential · estate (haciendas)', biome: 'desert-southwest', use: 'residential', density: 'estate' },
    { id: 'sgf-res-low', name: 'Southern / Gulf · residential · low (brick ranches and Acadian cottages)', biome: 'southern-gulf', use: 'residential', density: 'low' },
    { id: 'sgf-res-medium', name: 'Southern / Gulf · residential · medium (raised cottages and shotguns)', biome: 'southern-gulf', use: 'residential', density: 'medium' },
    { id: 'sgf-res-estate', name: 'Southern / Gulf · residential · estate (Greek Revival, houses on stilts)', biome: 'southern-gulf', use: 'residential', density: 'estate' },
    { id: 'rfl-res-low', name: 'Rural farmland · residential · low (I-houses, ranches, manufactured homes)', biome: 'rural-farmland', use: 'residential', density: 'low' },
    { id: 'rfl-com-medium', name: 'Rural farmland · commercial · medium (Main Street)', biome: 'rural-farmland', use: 'commercial', density: 'medium' },
    { id: 'rfl-ind-low', name: 'Rural farmland · industrial · low (farms)', biome: 'rural-farmland', use: 'industrial', density: 'low' },
    { id: 'laf-res-low', name: 'LA Flats & Boulevards · residential · low (Spanish and Craftsman bungalows)', biome: 'la-flats', use: 'residential', density: 'low' },
    { id: 'laf-res-medium', name: 'LA Flats & Boulevards · residential · medium (dingbats and duplexes)', biome: 'la-flats', use: 'residential', density: 'medium' },
    { id: 'laf-com-medium', name: 'LA Flats & Boulevards · commercial · medium (boulevard blocks)', biome: 'la-flats', use: 'commercial', density: 'medium' },
    { id: 'lad-office-high', name: 'LA Downtown & Wilshire · office · high (towers)', biome: 'la-downtown', use: 'office', density: 'high' },
    { id: 'lad-com-high', name: 'LA Downtown & Wilshire · commercial · high (Broadway)', biome: 'la-downtown', use: 'commercial', density: 'high' },
    { id: 'sfr-res-low', name: 'SF Victorian & Edwardian Rows · residential · low (painted rows)', biome: 'sf-rows', use: 'residential', density: 'low' },
    { id: 'sfr-res-medium', name: 'SF Victorian & Edwardian Rows · residential · medium (Edwardian flats)', biome: 'sf-rows', use: 'residential', density: 'medium' },
    { id: 'sfd-office-high', name: 'SF Downtown & SoMa · office · high (towers)', biome: 'sf-downtown', use: 'office', density: 'high' },
    { id: 'sfd-ind-medium', name: 'SF Downtown & SoMa · industrial · medium (SoMa warehouses)', biome: 'sf-downtown', use: 'industrial', density: 'medium' },
    { id: 'sdb-res-low', name: 'San Diego Beach Towns · residential · low (beach cottages)', biome: 'sd-beach', use: 'residential', density: 'low' },
    { id: 'sdb-com-medium', name: 'San Diego Beach Towns · commercial · medium (surf-town blocks)', biome: 'sd-beach', use: 'commercial', density: 'medium' },
    { id: 'sdd-com-medium', name: 'San Diego Downtown & Gaslamp · commercial · medium (the Gaslamp)', biome: 'sd-downtown', use: 'commercial', density: 'medium' },
    { id: 'sdd-res-high', name: 'San Diego Downtown & Gaslamp · residential · high (condo towers)', biome: 'sd-downtown', use: 'residential', density: 'high' },
    { id: 'lvs-com-high', name: 'Las Vegas Strip & Downtown · commercial · high (resort towers)', biome: 'lv-strip', use: 'commercial', density: 'high' },
    { id: 'lvs-com-low', name: 'Las Vegas Strip & Downtown · commercial · low (motels and chapels)', biome: 'lv-strip', use: 'commercial', density: 'low' },
    { id: 'lvv-res-low', name: 'Las Vegas Valley · residential · low (stucco tracts)', biome: 'lv-valley', use: 'residential', density: 'low' },
    { id: 'lvv-com-medium', name: 'Las Vegas Valley · commercial · medium (strip centers)', biome: 'lv-valley', use: 'commercial', density: 'medium' },
    { id: 'hnw-res-high', name: 'Honolulu Waikiki & Downtown · residential · high (lanai towers)', biome: 'hnl-waikiki', use: 'residential', density: 'high' },
    { id: 'hnw-com-high', name: 'Honolulu Waikiki & Downtown · commercial · high (hotel towers)', biome: 'hnl-waikiki', use: 'commercial', density: 'high' },
    { id: 'hnn-res-low', name: 'Honolulu Neighbourhoods · residential · low (plantation houses)', biome: 'hnl-neighborhoods', use: 'residential', density: 'low' },
    { id: 'hnn-com-medium', name: 'Honolulu Neighbourhoods · commercial · medium (shop blocks)', biome: 'hnl-neighborhoods', use: 'commercial', density: 'medium' },
    { id: 'tkr-res-low', name: 'Tokyo Residential · residential · low (little detached houses)', biome: 'tky-residential', use: 'residential', density: 'low' },
    { id: 'tkr-res-medium', name: 'Tokyo Residential · residential · medium (apato and skinny houses)', biome: 'tky-residential', use: 'residential', density: 'medium' },
    { id: 'tkr-res-high', name: 'Tokyo Residential · residential · high (tiled mansions)', biome: 'tky-residential', use: 'residential', density: 'high' },
    { id: 'tkr-com-low', name: 'Tokyo Residential · commercial · low (station shopping street)', biome: 'tky-residential', use: 'commercial', density: 'low' },
    { id: 'tks-res-medium', name: 'Tokyo Shitamachi · residential · medium (row houses on roji)', biome: 'tky-shitamachi', use: 'residential', density: 'medium' },
    { id: 'tks-com-low', name: 'Tokyo Shitamachi · commercial · low (signboard shophouses)', biome: 'tky-shitamachi', use: 'commercial', density: 'low' },
    { id: 'tks-com-medium', name: 'Tokyo Shitamachi · commercial · medium (covered shopping street)', biome: 'tky-shitamachi', use: 'commercial', density: 'medium' },
    { id: 'tks-ind-low', name: 'Tokyo Shitamachi · industrial · low (family workshops)', biome: 'tky-shitamachi', use: 'industrial', density: 'low' },
    { id: 'tkb-ind-low', name: 'Tokyo Bayside · industrial · low (machi-koba workshops)', biome: 'tky-bayside', use: 'industrial', density: 'low' },
    { id: 'tkb-ind-high', name: 'Tokyo Bayside · industrial · high (logistics centres)', biome: 'tky-bayside', use: 'industrial', density: 'high' },
    { id: 'tkb-res-high', name: 'Tokyo Bayside · residential · high (tower mansions and danchi slabs)', biome: 'tky-bayside', use: 'residential', density: 'high' },
    { id: 'tkm-off-low', name: 'Tokyo Business Core · office · low (31 m granite blocks)', biome: 'tky-marunouchi', use: 'office', density: 'low' },
    { id: 'tkm-off-high', name: 'Tokyo Business Core · office · high (podium towers)', biome: 'tky-marunouchi', use: 'office', density: 'high' },
    { id: 'tkm-com-high', name: 'Tokyo Business Core · commercial · high (main-street department stores)', biome: 'tky-marunouchi', use: 'commercial', density: 'high' },
    { id: 'tke-com-low', name: 'Tokyo Station Fronts · commercial · low (pencil buildings and yokocho)', biome: 'tky-ekimae', use: 'commercial', density: 'low' },
    { id: 'tke-com-medium', name: 'Tokyo Station Fronts · commercial · medium (zakkyo buildings)', biome: 'tky-ekimae', use: 'commercial', density: 'medium' },
    { id: 'tke-com-high', name: 'Tokyo Station Fronts · commercial · high (department-store terminals)', biome: 'tky-ekimae', use: 'commercial', density: 'high' },
    { id: 'tke-off-high', name: 'Tokyo Station Fronts · office · high (superblock towers)', biome: 'tky-ekimae', use: 'office', density: 'high' },
    { id: 'okt-res-low', name: 'Okinawa Concrete Towns · residential · low (flat-roof concrete houses)', biome: 'oki-town', use: 'residential', density: 'low' },
    { id: 'okt-res-medium', name: 'Okinawa Concrete Towns · residential · medium (owner-over-rental blocks)', biome: 'oki-town', use: 'residential', density: 'medium' },
    { id: 'okn-com-medium', name: 'Naha City & Arcades · commercial · medium (main-street shop blocks)', biome: 'oki-naha', use: 'commercial', density: 'medium' },
    { id: 'okn-com-low', name: 'Naha City & Arcades · commercial · low (arcade shops)', biome: 'oki-naha', use: 'commercial', density: 'low' },
    { id: 'okn-res-high', name: 'Naha City & Arcades · residential · high (apartment slabs)', biome: 'oki-naha', use: 'residential', density: 'high' },
    { id: 'okv-res-low', name: 'Ryukyu Villages · residential · low (red-tile compounds)', biome: 'oki-village', use: 'residential', density: 'low' },
    { id: 'okv-res-estate', name: 'Ryukyu Villages · residential · estate (old family compounds)', biome: 'oki-village', use: 'residential', density: 'estate' },
    { id: 'okv-ind-low', name: 'Ryukyu Villages · industrial · low (cane farms and potteries)', biome: 'oki-village', use: 'industrial', density: 'low' },
    { id: 'rjs-res-estate', name: 'Satoyama Farm Villages · residential · estate (farmhouse compounds)', biome: 'rj-satoyama', use: 'residential', density: 'estate' },
    { id: 'rjs-ind-low', name: 'Satoyama Farm Villages · industrial · low (paddy farms)', biome: 'rj-satoyama', use: 'industrial', density: 'low' },
    { id: 'rjs-com-high', name: 'Satoyama Farm Villages · commercial · high (the bypass)', biome: 'rj-satoyama', use: 'commercial', density: 'high' },
    { id: 'rjo-com-low', name: 'Castle & Post Towns · commercial · low (machiya shops)', biome: 'rj-oldtown', use: 'commercial', density: 'low' },
    { id: 'rjo-res-estate', name: 'Castle & Post Towns · residential · estate (samurai houses)', biome: 'rj-oldtown', use: 'residential', density: 'estate' },
    { id: 'rjo-com-med', name: 'Castle & Post Towns · commercial · medium (the kura street)', biome: 'rj-oldtown', use: 'commercial', density: 'medium' },
    { id: 'rjy-com-low', name: 'Snow Country · commercial · low (gangi shop street)', biome: 'rj-snow', use: 'commercial', density: 'low' },
    { id: 'rjy-res-estate', name: 'Snow Country · residential · estate (gassho village)', biome: 'rj-snow', use: 'residential', density: 'estate' },
    { id: 'rjy-res-low', name: 'Snow Country · residential · low (raised-base houses)', biome: 'rj-snow', use: 'residential', density: 'low' },
    { id: 'rjp-res-med', name: 'Fishing Port Towns · residential · medium (boathouses)', biome: 'rj-port', use: 'residential', density: 'medium' },
    { id: 'rjp-ind-med', name: 'Fishing Port Towns · industrial · medium (fish market and ice plant)', biome: 'rj-port', use: 'industrial', density: 'medium' },
    { id: 'rjp-com-low', name: 'Fishing Port Towns · commercial · low (seafood shops)', biome: 'rj-port', use: 'commercial', density: 'low' },
    { id: 'rjh-com-med', name: 'Onsen Towns · commercial · medium (wooden ryokan)', biome: 'rj-onsen', use: 'commercial', density: 'medium' },
    { id: 'rjh-com-low', name: 'Onsen Towns · commercial · low (souvenir shops and bathhouses)', biome: 'rj-onsen', use: 'commercial', density: 'low' },
    { id: 'rjh-com-high', name: 'Onsen Towns · commercial · high (concrete ryokan)', biome: 'rj-onsen', use: 'commercial', density: 'high' },
    { id: 'rjr-com-high', name: 'Regional Roadside Town · commercial · high (the bypass)', biome: 'rj-roadside', use: 'commercial', density: 'high' },
    { id: 'rjr-com-med', name: 'Regional Roadside Town · commercial · medium (drug stores and family restaurants)', biome: 'rj-roadside', use: 'commercial', density: 'medium' },
    { id: 'rjr-res-low', name: 'Regional Roadside Town · residential · low (siding houses)', biome: 'rj-roadside', use: 'residential', density: 'low' },
    { id: 'okc-res-estate', name: 'Okinawa Base Towns & Resort Coast · residential · estate (foreign houses)', biome: 'oki-coast', use: 'residential', density: 'estate' },
    { id: 'okc-com-low', name: 'Okinawa Base Towns & Resort Coast · commercial · low (A-sign bars)', biome: 'oki-coast', use: 'commercial', density: 'low' },
    { id: 'okc-com-high', name: 'Okinawa Base Towns & Resort Coast · commercial · high (resort hotels)', biome: 'oki-coast', use: 'commercial', density: 'high' },
    { id: 'region-res-low', name: 'Regional pack under the road · residential · low', biome: null, use: 'residential', density: 'low' },
  ];

  // The shared commercial and office kit (COMMERCIAL_KIT_PLAN.md): generic American commercial
  // property looks the same in every regional pack; each building reads its pack's walls (kitWalls in
  // buildings.js) and flora. kit(base, props, replaced) makes one shared type from the per-pack copies:
  // the first replaced type's settings, the props over them, and every copy's fills (each pack keeps its
  // own zones and weights); the copies go. KIT_REPLACES says which, for doc.js's migration.
  const KIT_REPLACES = {};
  const kit = (id, props, replaced) => {
    const olds = replaced.map((r) => buildingTypes.find((t) => t.id === r)).filter(Boolean);
    if (!olds.length) return;
    const t = Object.assign({}, olds[0], { id, kit: true }, props);
    t.fills = olds.flatMap((o) => o.fills || []);
    for (const o of olds) buildingTypes.splice(buildingTypes.indexOf(o), 1);
    buildingTypes.push(t);
    for (const r of replaced) KIT_REPLACES[r] = id;
  };
  kit('us-big-box', { name: 'Big-box store', wallMaterials: ['concrete', 'brick-veneer', 'stucco', 'metal-panel'], roofTypes: ['flat', 'parapet'] }, ['smw-big-box', 'pnw-big-box', 'dsw-big-box', 'sgf-big-box', 'lvv-power-center-box']);
  kit('us-office-park', { name: 'Office-park building', floors: [2, 3], roofTypes: ['flat', 'parapet'], wallMaterials: ['brick-veneer', 'stucco', 'stone', 'fiber-cement', 'glass', 'concrete', 'metal-panel'], yardTrees: [2, 4] }, ['smw-office-park', 'dsw-office-park', 'sgf-office-park', 'pnw-tech-park']);
  kit('us-medical-office', { name: 'Medical office building', wallMaterials: ['brick', 'brick-veneer', 'stucco', 'stone', 'fiber-cement', 'glass'], yardTrees: [1, 3] }, ['smw-medical-office', 'pnw-medical-office', 'dsw-medical-office', 'sgf-medical-office']);
  kit('us-corridor-tower', { name: 'Office tower at an interchange', floors: [8, 12], wallMaterials: ['glass', 'stone'] }, ['smw-interchange-tower', 'pnw-midrise-office', 'dsw-corridor-tower', 'sgf-corridor-tower']);
  kit('us-corporate-campus', { name: 'Corporate campus building', wallMaterials: ['glass', 'stone', 'concrete', 'brick', 'wood-siding'] }, ['smw-corporate-hq', 'pnw-tech-campus', 'sgf-corporate-campus']);
  kit('us-interstate-hotel', { name: 'Interstate hotel', floors: [4, 5], wallMaterials: ['fiber-cement', 'stucco', 'brick-veneer', 'metal-panel'] }, ['smw-interstate-hotel', 'sgf-interstate-hotel', 'pnw-hotel']);
  // the small strip, the plaza and the mall were already one type for the suburbs; they join the kit,
  // and the Valley's strip centers become the small strip, its high streets get plazas and a mall
  for (const id of ['sub-small-strip', 'sub-plaza', 'sub-mall']) buildingTypes.find((t) => t.id === id).kit = true;
  const lvStrip = buildingTypes.find((t) => t.id === 'lvv-strip-center');
  if (lvStrip) {
    const ss = buildingTypes.find((t) => t.id === 'sub-small-strip');
    ss.fills = ss.fills.concat(lvStrip.fills);
    buildingTypes.splice(buildingTypes.indexOf(lvStrip), 1);
    KIT_REPLACES['lvv-strip-center'] = 'sub-small-strip';
  }
  also('lv-valley', [['sub-plaza', 'commercial/medium:2,commercial/high:1'], ['sub-mall', 'commercial/high:1']]);

  applyAdded(biomes, buildingTypes);
  applyLooks(buildingTypes);

  MB.defaults = {
    colonialBefore,
    palettes,
    // the pack once called Old Town Marblehead: its old ids and default names -> the new ones
    // (doc.js migration 30 -> 31 renames them in saved maps)
    renamed: {'old-town-marblehead': 'northeast-colonial', 'old-town-garage': 'northeast-colonial-garage', 'old-town-shop': 'northeast-colonial-shop', 'old-town-bank': 'northeast-colonial-bank', 'old-town-mansion': 'northeast-colonial-mansion', 'old-town-federal-row': 'northeast-colonial-federal-row', 'old-town-double-house': 'northeast-colonial-double-house', 'old-town-office': 'northeast-colonial-office', 'old-town-brick-block': 'northeast-colonial-brick-block', 'old-town-res-medium': 'northeast-colonial-res-medium'},
    renamedNames: {'Old Town Marblehead': 'Northeast Colonial', 'Garage (Old Town)': 'Garage (Northeast Colonial)', 'Shop (Old Town)': 'Shop (Northeast Colonial)', 'Bank (Old Town)': 'Bank (Northeast Colonial)', 'Merchant mansion (Old Town)': 'Merchant mansion (Northeast Colonial)', 'Federal row house (Old Town)': 'Federal row house (Northeast Colonial)', 'Double house (Old Town)': 'Double house (Northeast Colonial)', 'Office in a Federal house (Old Town)': 'Office in a Federal house (Northeast Colonial)', 'Brick office block (Old Town)': 'Brick office block (Northeast Colonial)', 'Old Town Marblehead · residential · medium': 'Northeast Colonial · residential · medium'},
    // the per-pack commercial types folded into the shared kit -> the kit type (doc.js migration 87 -> 88)
    kitReplaces: KIT_REPLACES,
    industryBefore,
    commerceBefore,
    hotelBefore,
    padBefore,
    shrunk,
    split,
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
    PACK_REGIONS,
    packPlaces,
    packPlace,
    packGroups,
    westPacks: ['la-flats', 'la-downtown', 'sf-rows', 'sf-downtown', 'sd-beach', 'sd-downtown', 'lv-strip', 'lv-valley', 'hnl-waikiki', 'hnl-neighborhoods'],
    tokyoPacks: ['tky-residential', 'tky-shitamachi', 'tky-ekimae', 'tky-marunouchi', 'tky-bayside'],
    okinawaPacks: ['oki-town', 'oki-naha', 'oki-village', 'oki-coast'],
    ruralJapanPacks: ['rj-satoyama', 'rj-oldtown', 'rj-snow', 'rj-port', 'rj-onsen', 'rj-roadside'], // (RURAL_JAPAN_PACKS_PLAN.md: the rest join as they are built)
    styleLibrary() {
      return MB.util.clone({ biomes, buildingTypes, roadTypes, autoZonePresets });
    },
  };
})();
