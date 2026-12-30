// The kinds of walk-in places (INTERIORS_GUIDE.md 2, RECIPE_REWORK.md "Venue kinds"): the trades
// with a recipe by room number, a trade's sub-kinds (a dive, a pub, a sports bar...), their odds by
// the regional look, and the roll. Loaded with the editor (index.html, before buildings.js), so the
// 2D side rolls what a building is inside when it is generated (b.interior, js/buildings.js
// B.rollInterior) without the furniture catalog; js/interiors.js takes these as its own (I.VENUES,
// I.venueOf, I.lookOfRoom... are the same objects).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = (G.MB = G.MB || {});
  const K = (MB.interiorKinds = {});
  // A drive-through window's place, the one plan the lot (js/furniture.js F.pad) and the room inside
  // read (DRIVE_THRU_PLAN.md): how far back from the front its middle stands on a building D deep.
  // Fast food's and a donut shop's on the staff's aisle behind the counter; a bank's in the drive-up booth behind the teller line; a pharmacy's in the
  // dispensary's side wall, 1.9 m before the back zone's partition (js/interiors.js RECIPES.shop: the
  // window unit between the pharmacy counter's back and the staff door's swing). W: its width.
  K.DRIVE_KINDS = ['fastfood', 'donut', 'bank', 'pharmacy'];
  K.drivePlan = (kind, D, W) => {
    if (!K.DRIVE_KINDS.includes(kind)) return null;
    // (the room inside: 0.15 m in from the walls, at most 20 m wide and 18 deep, js/interiors.js I.fromBuilding)
    if (kind === 'pharmacy') { const Dr = Math.min(18, D - 0.3), bz = K.backZone({ recipe: 'shop', W: Math.min(20, (W || 10) - 0.3), D: Dr }); return { at: 0.15 + Math.max(Dr * 0.3, (bz ? bz.Df : Dr) - 1.9) }; }
    // (fast food: on the staff's aisle between the order counter's back and the line, 1.4 m short of
    // the front room's back, js/interiors.js RECIPES.restaurant backBlock)
    if (kind === 'fastfood') { const Dr = Math.min(18, D - 0.3), bz = K.backZone({ recipe: 'restaurant', venue: 'fastfood', W: Math.min(20, (W || 10) - 0.3), D: Dr }); return { at: 0.15 + Math.max(Dr * 0.3, (bz ? bz.Df : Dr) - 1.4) }; }
    // (a bank: the drive-up teller's booth at the end of the teller line, on the lane's wall: the
    // window's middle 1.0 m before the front room's back, in the tellers' side of the line,
    // js/interiors.js RECIPES.bank)
    if (kind === 'bank') { const Dr = Math.min(18, D - 0.3), bz = K.backZone({ recipe: 'bank', W: Math.min(20, (W || 10) - 0.3), D: Dr }); return { at: 0.15 + Math.max(Dr * 0.3, (bz ? bz.Df : Dr) - 1.0) }; }
    // (coffee and donuts: on the staff's aisle between the counter and the back line, 1.15 m short of
    // the front room's back, js/interiors.js RECIPES.cafe)
    if (kind === 'donut') { const Dr = Math.min(18, D - 0.3), bz = K.backZone({ recipe: 'cafe', venue: 'donuts', W: Math.min(20, (W || 10) - 0.3), D: Dr }); return { at: 0.15 + Math.max(Dr * 0.3, (bz ? bz.Df : Dr) - 1.15) }; }
    return { at: D * 0.5 };
  };
  // (the blocks below were cut from js/interiors.js as they were: I is this module there)
  const I = K;
  // (the catalog's seeded generator, js/furnish.js F.rng: the same numbers)
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const F = { rng: mulberry };
  K.rng = mulberry;
  // (js/interiors.js isJP)
  const isJP = (r) => r.region === 'jp' || r.recipe === 'izakaya' || (!r.region && r.recipe === 'konbini');

  // ---- the looks of the regional packs (js/interiors.js lighting) -----------------------------------
  const LOOK_PACKS = {
    colonial: ['northeast-colonial', 'bos-brick-rows', 'dc-rowhouse', 'dc-federal'],
    nautical: ['coastal-new-england'],
    urban: ['dense-downtown', 'classic-northeast-urban', 'nyc-manhattan-towers', 'bos-downtown', 'dc-downtown', 'chi-loop', 'sf-downtown', 'sd-downtown', 'la-downtown'],
    vintage: ['nyc-brownstone', 'nyc-outer-boroughs', 'bos-three-deckers', 'chi-flats', 'chi-bungalow', 'sf-rows'],
    suburban: ['suburban-midwest'],
    farm: ['rural-farmland'],
    gulf: ['southern-gulf', 'nola-quarter', 'nola-shotgun', 'nola-garden'],
    lodge: ['jh-town', 'jh-valley', 'jh-village', 'pacific-northwest'],
    southwest: ['desert-southwest', 'lv-valley'],
    vegas: ['lv-strip'],
    socal: ['la-flats', 'sd-beach'],
    tropical: ['hnl-waikiki', 'hnl-neighborhoods'],
    'jp-urban': ['tky-residential', 'tky-ekimae', 'tky-marunouchi', 'tky-bayside'],
    'jp-old': ['tky-shitamachi', 'rj-oldtown', 'rj-satoyama', 'rj-roadside', 'rj-port'],
    okinawa: ['oki-town', 'oki-coast', 'oki-naha', 'oki-village'],
    'jp-snow': ['rj-snow'],
    onsen: ['rj-onsen'],
  };
  const LOOK_OF = {};
  for (const k in LOOK_PACKS) for (const id of LOOK_PACKS[k]) LOOK_OF[id] = k;
  I.LOOKS = Object.keys(LOOK_PACKS);
  // a regional pack's look (a pack of one's own: the country's everyday one)
  I.lookOf = (packId, region) => LOOK_OF[packId] || (region === 'jp' ? 'jp-urban' : 'suburban');
  // Does this building stand in Japan? And its pieces, told so (their signs are in Japanese then: js/furnish-prints.js):
  // a room of js/interiors.js says it of its own; a flat, the rooms of a civic building's design and a yard are told here.
  I.inJapan = (b) => { const B = MB.buildings; try { const r = (b && b.resolved) || {}, p = r.footprint && r.footprint[0]; return !!B.leftHandPack(B.biome(r.biome || (p && B.biomeAt(p[0], p[1])))); } catch (e) { return false; } };
  I.saidIn = (pieces, jp) => (jp ? pieces.map((p) => (p.spec && !p.spec.jp ? Object.assign({}, p, { spec: Object.assign({}, p.spec, { jp: 1 }) }) : p)) : pieces);
  const JP_LOOKS = ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'];
  I.lookOfRoom = (room) => (room.look && LOOK_PACKS[room.look] ? room.look : JP_LOOKS.includes(room.look) ? room.look : room.region === 'jp' || (!room.region && room.recipe === 'konbini') ? 'jp-urban' : 'suburban');

  // ---- venue kinds ----------------------------------------------------------------------------------
  // A trade's sub-kinds (RECIPE_REWORK.md "Venue kinds", INTERIORS_GUIDE.md 2): a bar is a dive, a
  // pub, a sports bar, a cocktail lounge, a beer hall... Each kind: its label (what people call it),
  // the floor area it needs (minArea / maxArea, sq m; outside them it is not rolled), and what it
  // implies for the recipe (its pieces' styles, food, the seating along its far wall and on its
  // floor, games, its schemes, how dark). I.venueOf(room) rolls one ONCE from the room's seed,
  // weighted by the room's regional look (VENUE_ODDS) and its area, unless the room names one
  // (room.venue; a bar's old room.barStyle is the same thing). Other trades add their own table here.
  //   wall: the far wall's seating: booths | box (a snack bar's box seats) | lounge (sofa groups) |
  //         ledge (standing drink rails) | none
  //   floor: the middle: high (high tables and stools) | standing (high tables, no stools) | dining
  //          (four-tops and chairs) | mixed (high tables by the bar, four-tops beyond) | lounge
  //          (low tables, a loveseat and club chairs) | communal (long tables and benches; long:
  //          tables butted end to end)
  //   rail: the drink rail along the front glass: stools | standing | null
  //   standing: the bar itself is a standing counter (no stools)
  //   perSeat: sq m of front room a seat (a standing place) in a room of 50 sq m or more
  //   minH: the least ceiling (a sports bar's screens over the back bar and the tables)
  I.VENUES = {
    bar: {
      dive: { label: 'Dive bar', wallOdds: { booths: 0.5, ledge: 0.5 }, stoolFix: { frame: ['chrome', 'black-steel'], legs: ['pedestal', 'four-straight'], seat: ['padded-round'], cover: ['vinyl'], back: ['none', 'low'], footrest: ['ring'] }, woods: ['espresso', 'walnut', 'ebony'], floorFix: { pattern: ['wood-strip', 'checker', 'sealed-concrete'], colorway: ['a'], species: ['walnut'] }, bar: 'dive', backbar: 'dive', food: false, wall: 'booths', floor: 'high', rail: 'stools', games: true, pool: 0.85, perSeat: 3.2, dim: 0.8, decor: 'tavern', walls: [0x3a2a22, 0x2e3a2e, 0x4a3a30, 0x2a2a2e] },
      pub: { label: 'Pub', schemes: ['side', 'back', 'L'], wallOdds: { booths: 0.6, ledge: 0.4 }, stoolFix: { frame: ['wood'], seat: ['saddle', 'flat-wood'], back: ['ladder', 'spindle', 'low'], footrest: ['rungs'], species: ['oak', 'walnut', 'cherry'] }, woods: ['walnut', 'cherry', 'espresso', 'ebony'], walls: [0x2e3a2e, 0x5a1e22, 0x1e2a3a, 0xd8c8a0, 0x6a4a2e], floorFix: { pattern: ['wood-strip', 'parquet'], species: ['walnut', 'oak'] }, bar: 'pub', backbar: 'tavern', food: 'some', served: true, wall: 'booths', floor: 'dining', rail: 'stools', games: true, pool: 0.7, perSeat: 3.4, decor: 'tavern' },
      tavern: { label: 'Tavern', wallOdds: { booths: 0.7, ledge: 0.3 }, stoolFix: { frame: ['wood'], seat: ['flat-wood', 'saddle'], back: ['none', 'spindle'], legs: ['four-splayed'], footrest: ['rungs'], species: ['oak', 'pine', 'walnut'] }, woods: ['honey', 'natural', 'walnut'], floorFix: { pattern: ['wood-strip', 'parquet', 'checker'], colorway: ['a'], species: ['walnut'] }, bar: 'tavern', backbar: 'tavern', food: 'some', wall: 'booths', floor: 'mixed', rail: 'stools', games: true, pool: 0.7, perSeat: 3.2, decor: 'tavern' },
      sports: { label: 'Sports bar', stoolFix: { frame: ['chrome', 'black-steel'], legs: ['pedestal'], seat: ['padded-round'], cover: ['vinyl'], back: ['low', 'upholstered'], footrest: ['ring'] }, woods: ['honey', 'walnut', 'natural'], bar: 'sports', backbar: 'sports', food: 'yes', served: true, wall: 'booths', floor: 'high', rail: 'stools', games: true, pool: 0.7, perSeat: 3.2, minArea: 50, minH: 3.0, decor: 'sportsbar' },
      lounge: { label: 'Cocktail lounge', stoolFix: { frame: ['black-steel', 'wood'], seat: ['padded-round'], cover: ['leather'], back: ['low', 'upholstered'], footrest: ['ring'], species: ['walnut', 'cherry'] }, woods: ['ebony', 'walnut', 'cherry'], lampFix: { finish: ['brass', 'black'], shade: ['cone'] }, floorFix: { pattern: ['parquet', 'wood-strip'], species: ['walnut', 'cherry'] }, bar: 'supperclub', barFix: { taps: ['none'] }, backbar: 'cocktail', bbFix: { kind: ['lit', 'cabinet', 'mirror'], base: ['doors'] }, food: false, wall: 'lounge', floor: 'lounge', rail: null, games: false, pool: 0, perSeat: 4.8, minArea: 45, dim: 0.65, schemes: ['side', 'back', 'L'], decor: 'lounge', walls: [0x1e1a1c, 0x2a1e24, 0x1e2a2e, 0x3a2a1e, 0x24242a] },
      beerhall: { label: 'Beer hall', woods: ['honey', 'natural', 'whiteoak'], floorFix: { pattern: ['wood-strip', 'parquet'], species: ['oak', 'walnut'] }, bar: 'tavern', barFix: { taps: ['tower'] }, backbar: 'tavern', bbFix: { kind: ['taps'] }, food: 'yes', served: true, wall: 'none', floor: 'communal', long: 3, rail: null, games: false, pool: 0, perSeat: 3.4, minArea: 90, schemes: ['side', 'back', 'island'], decor: 'tavern', walls: [0xe8dcc0, 0xd8c8a0, 0xc8b89a, 0x6a5a48] },
      taproom: { label: 'Taproom', wallOdds: { booths: 0.4, ledge: 0.6 }, stoolFix: { frame: ['black-steel', 'powder'], legs: ['four-straight'], seat: ['flat-wood', 'saddle'], back: ['none', 'low'], footrest: ['rungs', 'ring'], species: ['oak', 'maple'] }, woods: ['natural', 'honey', 'maple', 'whiteoak'], floorFix: { pattern: ['polished-concrete', 'sealed-concrete', 'wood-strip'] }, bar: 'dive', barFix: { taps: ['tower'], front: ['corrugated', 'panelled'] }, backbar: 'dive', bbFix: { kind: ['taps'] }, food: false, wall: 'booths', floor: 'communal', long: 1, rail: 'stools', games: true, pool: 0.3, perSeat: 3.4, minArea: 45, schemes: ['side', 'back', 'L'], decor: 'tavern', walls: [0x6a5a48, 0x8a8a84, 0x3a3a3c, 0xc8b89a] },
      snack: { label: 'Snack bar', lampFix: { finish: ['brass', 'black'], shade: ['dome', 'cone'] }, floorFix: { pattern: ['carpet', 'wood-strip'], species: ['walnut', 'cherry', 'oak'] }, bar: 'tavern', backbar: 'snack', food: false, wall: 'box', floor: 'high', rail: 'stools', games: false, karaoke: true, pool: 0, perSeat: 3.5, maxArea: 90, dim: 0.85, schemes: ['side', 'L', 'back'], decor: 'izakaya' },
      counter: { label: 'Counter bar', lampFix: { finish: ['brass', 'black'], shade: ['cone'] }, floorFix: { pattern: ['wood-strip', 'parquet'], species: ['walnut', 'cherry'] }, bar: 'tavern', barFix: { taps: ['none'] }, backbar: 'cocktail', bbFix: { kind: ['lit', 'stepped', 'mirror'], base: ['doors'] }, food: false, wall: 'none', floor: 'high', rail: 'stools', games: false, pool: 0, perSeat: 4.0, maxArea: 70, dim: 0.75, schemes: ['side', 'L', 'back'], decor: 'izakaya', walls: [0x2a2420, 0x3a2a22, 0x1e1e20] },
      tachinomi: { label: 'Standing bar (tachinomi)', floorFix: { pattern: ['sealed-concrete', 'polished-concrete'] }, bar: 'dive', backbar: 'snack', food: false, wall: 'ledge', floor: 'standing', rail: 'standing', standing: true, games: false, pool: 0, perSeat: 3.0, maxArea: 60, schemes: ['side', 'L', 'back'], decor: 'izakaya', walls: [0xc8b89a, 0xe8dcc0, 0x6a5a48] },
    },
    // a cafe's kinds (INTERIORS_GUIDE.md 3, "Cafe kinds"; RECIPES.cafe reads them):
    //   back: the back line's machines: espresso (the machine and two grinders) | grinders (an
    //         espresso bar's: its machine on the front counter) | short (a machine and a grinder on
    //         a short line, blMax long) | cups (a kissaten's grinder; its cups on the shelves) | tea
    //         (cake domes) | icecream (Japan's and the gulf's shaved-ice machine, else nothing)
    //   behind: on down the wall past the back line: donuts (pan racks of donuts) | bread (bread
    //           shelves, racks) | icecream (the soft-serve machine; none in Japan)
    //   front: on the front counter: espresso (the machine facing the guests) | siphon | cakestand
    //   dipping: the serving run is a dipping cabinet and a short counter
    //   counterSeats: stools at the counter (the queue space theirs)
    //   ledge: a window ledge with stools in any scheme
    //   wall: the far wall's seating: banquette (a wall bench, a two-top before each length) | booths
    //   mid: the middle of the floor: communal (one long table, chairs down both sides) | displays
    //        (a bakery's bread table)
    //   tables: the two-tops: table / chair (styles), tfix / cfix, four (four chairs: a tea room's),
    //           mismatch (each chair its own), stand (a cake stand on every other one), max
    //   fill: the bare walls' pieces, in turn (RECIPES.cafe FILL); light: the general light
    //   (lightRoom); accent: false, no pendants over the counter; sconce: sconces (the one accent)
    cafe: {
      coffee: { label: 'Coffee shop', back: 'espresso', ctFix: { front: ['case', 'panelled', 'fluted', 'tile'] }, cakestand: 0.35, wall: 'banquette', tables: { table: 'cafe', chair: 'cafe' }, armchairs: 2, fill: ['condiment', 'armchairs', 'beans', 'cooler', 'plant'], floorFix: { pattern: ['wood-strip', 'hex', 'tile', 'penny'] }, perSeat: 3.8, walls: [0xf2ece0, 0xe4dccc, 0xd8e0d8, 0x3a3a38, 0xe8d8c0] },
      espresso: { label: 'Espresso bar', back: 'grinders', front: 'espresso', ctFix: { front: ['plain', 'fluted', 'tile'], top: ['marble', 'granite'], body: ['wood'] }, counterMax: 4.4, ledge: true, mid: 'communal', tables: { table: 'cafe', chair: 'cafe', max: 3 }, fill: ['condiment', 'beans', 'ledge', 'plant'], floorFix: { pattern: ['polished-concrete', 'sealed-concrete', 'wood-strip'], species: ['maple', 'oak'] }, light: 'track', lampFix: { shade: ['cone', 'dome'], finish: ['black', 'white'] }, perSeat: 5.4, schemes: ['window', 'side', 'counter'], walls: [0xf4f4f0, 0xeceae4, 0xe0e2e0, 0x2a2a2c] },
      donuts: { label: 'Coffee and donuts', back: 'short', blMax: 1.9, behind: 'donuts', ctFix: { front: ['case'], body: ['laminate'], top: ['laminate', 'granite'] }, tables: { table: 'fastfood', tfix: { shape: ['square'] }, chair: 'fastfood', cfix: { kind: ['side-chair'] } }, coolers: 2, fill: ['condiment', 'cooler', 'beans', 'plant'], floorFix: { pattern: ['quarry', 'vct', 'checker'] }, light: 'bright', accent: false, perSeat: 4.6, walls: [0xf4ead8, 0xf8f0e0, 0xf0e4d0, 0xe8eef0] },
      bakery: { label: 'Bakery cafe', back: 'short', blMax: 1.9, behind: 'bread', ctFix: { front: ['case'], top: ['granite', 'marble', 'stainless'], back: ['shelves', 'drawers'] }, counterMax: 4.0, cakestand: 0.6, mid: 'displays', tables: { table: 'bistro', chair: 'cafe', max: 6 }, fill: ['bread', 'displays', 'cooler', 'plant'], floorFix: { pattern: ['hex', 'tile', 'checker', 'wood-strip'] }, light: 'bakery', lampFix: { shade: ['globe', 'dome'] }, perSeat: 7.5, walls: [0xf6f0e4, 0xeee4d2, 0xe8e0d0, 0xdcd4c4] },
      tearoom: { label: 'Tea room', back: 'tea', front: 'cakestand', blFix: { back: ['shelves'] }, ctFix: { body: ['wood'], front: ['panelled', 'fluted'], top: ['marble'] }, tables: { table: 'restaurant', tfix: { shape: ['square', 'round'], top: ['tablecloth'] }, tdims: { W: 0.8 }, chair: 'dining', four: true, mismatch: true, stand: true }, wall: 'banquette', schemes: ['counter', 'side'], fill: ['hutch', 'beans', 'plant'], floorFix: { pattern: ['wood-strip', 'parquet', 'carpet'], species: ['oak', 'cherry'] }, light: 'chandelier', accent: false, sconce: true, perSeat: 4.6, walls: [0xf0dce0, 0xdce8dc, 0xdce4ee, 0xf2ead8, 0xe8dcc8] },
      kissaten: { label: 'Kissaten (old coffee house)', back: 'cups', front: 'siphon', counterSeats: true, blFix: { body: ['wood'], back: ['shelves'], species: ['walnut', 'cherry'] }, ctFix: { body: ['wood'], front: ['panelled', 'plain'], top: ['butcher-block'], species: ['walnut', 'cherry'] }, wall: 'booths', tables: { table: 'cafe', tfix: { shape: ['square', 'round'], top: ['wood', 'marble'], base: ['pedestal-x', 'pedestal-disc'] }, chair: 'dining', cfix: { kind: ['side-chair'], seat: ['padded-square'], back: ['upholstered', 'spindle'] } }, fill: ['magazines', 'beans', 'plant'], floorFix: { pattern: ['wood-strip', 'parquet', 'carpet'], species: ['walnut', 'cherry'] }, light: 'kissaten', lampFix: { shade: ['dome', 'globe'], finish: ['brass'] }, dim: 0.75, maxArea: 100, perSeat: 3.8, schemes: ['counter', 'side'], walls: [0x4a3424, 0x5a4030, 0x3a2a22, 0x6a5040] },
      chain: { label: 'Chain cafe', back: 'espresso', ctFix: { front: ['case', 'plain'], body: ['laminate', 'wood'] }, counterMax: 5.0, wall: 'banquette', mid: 'communal', tables: { table: 'cafe', chair: 'cafe' }, armchairs: 3, fill: ['condiment', 'armchairs', 'beans', 'cooler', 'plant'], floorFix: { pattern: ['wood-strip', 'polished-concrete', 'tile'] }, light: 'chain', lampFix: { shade: ['cone', 'dome'] }, minArea: 40, perSeat: 3.8, walls: [0x3a4a3e, 0x5a4a3a, 0xe8e0d0, 0xd8d0c0, 0x2e3436] },
      icecream: { maxArea: 140, label: 'Ice cream parlor', back: 'icecream', blMax: 2.2, behind: 'icecream', dipping: true, ctFix: { front: ['plain', 'tile'], body: ['laminate'], top: ['laminate', 'granite'] }, tables: { table: 'bistro', chair: 'cafe', cfix: { kind: ['side-chair'], frame: ['black-steel'], height: ['low'] }, max: 5 }, fill: ['freezer', 'cooler', 'bench', 'plant'], floorFix: { pattern: ['checker', 'terrazzo', 'vct', 'penny'] }, light: 'icecream', accent: false, perSeat: 5.8, walls: [0xf8e4ec, 0xe4f4f0, 0xfaf0d8, 0xe8ecf8] },
    },
    // a restaurant's kinds (RECIPES.restaurant; INTERIORS_GUIDE.md 3): sit: seated by a host and
    // served at the table (a host stand, server stations); back: what stands across the back of the
    // dining room (pass: nothing with a kitchen behind, else the open line and its pass counter;
    // order: an order counter with the cooking behind it; counter: a counter with stools before an
    // open line); side: the run down the service wall (bar, raw bar, sushi counter); far: the far
    // wall's seating; front: what stands at the front glass; floor: the table sets on the floor
    restaurant: {
      family: { label: 'Family restaurant', sit: true, back: 'pass', side: 'booths', far: 'booths', front: 'booths', floor: 'four', minArea: 55, perSeat: 1.6, floorFix: { pattern: ['carpet-tile', 'wood-strip', 'vct'], species: ['oak', 'maple'] }, walls: [0xe8dcc4, 0xd8c8a8, 0xc8d4c0, 0xe4d8c8] },
      pizzeria: { label: 'Pizzeria', sit: false, back: 'order', side: 'booths', far: 'booths', front: 'booths', floor: 'four', minArea: 30, perSeat: 1.4, floorFix: { pattern: ['checker', 'quarry', 'tile'], scale: ['medium', 'large'] }, walls: [0xf0e4c8, 0x9a3a2a, 0x2e4a32, 0xe8dcc0] },
      steakhouse: { label: 'Steakhouse', sit: true, back: 'pass', side: 'bar', far: 'booths', front: null, floor: 'cloth', minArea: 70, perSeat: 1.9, dim: 0.72, floorFix: { pattern: ['carpet', 'wood-strip', 'parquet'], species: ['walnut', 'cherry'] }, walls: [0x3a2a22, 0x4a2e24, 0x2a2420, 0x5a3a2a] },
      seafood: { label: 'Seafood and oyster bar', sit: true, back: 'pass', side: 'rawbar', far: 'booths', front: null, floor: 'high', minArea: 45, perSeat: 1.6, floorFix: { pattern: ['wood-strip', 'tile', 'sealed-concrete'], species: ['oak', 'pine'] }, walls: [0xdce8ec, 0x2a3a50, 0xe8e0d0, 0x9ab8c4] },
      mexican: { label: 'Mexican restaurant (taqueria)', sit: false, back: 'order', side: 'booths', far: 'booths', front: null, floor: 'four', minArea: 30, perSeat: 1.5, schemes: ['counter', 'booths'], floorFix: { pattern: ['quarry', 'tile', 'sealed-concrete'] }, walls: [0xe8a040, 0xc8502a, 0x2a8a8a, 0xf0e0b8] },
      bistro: { label: 'Bistro', sit: true, back: 'pass', side: 'bar', far: 'banquette', front: null, floor: 'two', minArea: 35, perSeat: 1.4, dim: 0.85, floorFix: { pattern: ['hex', 'penny', 'checker', 'wood-strip'], species: ['oak', 'walnut'] }, walls: [0x6a2a22, 0x2e3a2e, 0xe8dcc0, 0x3a3028] },
      shokudo: { label: 'Shokudo (set-meal diner)', sit: false, back: 'counter', side: null, far: null, front: 'sample', floor: 'rect', minArea: 20, perSeat: 1.3, floorFix: { pattern: ['sealed-concrete', 'vct', 'quarry'], colorway: ['a', 'b'] }, walls: [0xe8e0cc, 0xd8ccb0, 0xf0ece0, 0xc8b898] },
      sushi: { label: 'Sushi restaurant', sit: false, back: null, side: 'sushi', far: null, front: null, floor: 'rect', minArea: 25, perSeat: 1.4, floorFix: { pattern: ['wood-strip', 'sealed-concrete', 'tile'], species: ['hinoki', 'maple', 'oak'] }, walls: [0xe8dcc0, 0xd8c8a0, 0x3a3028, 0xf0e8d8] },
      // (phase 3, INTERIORS_GUIDE.md 3 "Restaurant kinds, phase 3": side 'bar' falls back to booths
      // in a room too narrow for it (italian); buffet: steam-table islands mid-floor; floor 'checked'
      // a trattoria's checked cloths, 'picnic' long tables and benches, 'grill' yakiniku tables (a drop
      // hood over each); back 'counter' with u: the gyudon shop's U counter round the staff well;
      // side 'kaiten': the conveyor lane down the floor, booths along it, stools on its other side;
      // far 'zashiki': a soba shop's raised tatami down the far wall)
      italian: { label: 'Italian restaurant (red sauce)', sit: true, back: 'pass', side: 'bar', far: 'booths', front: null, floor: 'checked', minArea: 45, perSeat: 1.7, dim: 0.85, floorFix: { pattern: ['wood-strip', 'tile', 'checker'], species: ['oak', 'walnut'] }, walls: [0xe8cc90, 0xd8b878, 0x7a2a22, 0xf0e4c8, 0x3a5a32] },
      buffet: { label: 'Buffet', sit: true, back: 'pass', side: 'booths', far: 'booths', front: 'booths', floor: 'four', buffet: true, minArea: 90, perSeat: 1.8, floorFix: { pattern: ['carpet-tile', 'vct', 'tile'], species: ['oak'] }, walls: [0xe8dcc4, 0xd8c8a8, 0xc8b8a0, 0xe0d4bc] },
      bbq: { label: 'Barbecue joint', sit: false, back: 'order', side: null, far: null, front: null, floor: 'picnic', minArea: 35, perSeat: 1.6, floorFix: { pattern: ['sealed-concrete', 'wood-strip', 'quarry'], species: ['pine', 'oak'] }, walls: [0x8a6a4a, 0x6a5040, 0xc8b090, 0x3a2e26] },
      platelunch: { label: 'Plate-lunch counter', sit: false, back: 'order', side: null, far: null, front: null, floor: 'four', minArea: 20, perSeat: 1.5, floorFix: { pattern: ['vct', 'tile', 'sealed-concrete'] }, walls: [0xf0e8d0, 0xd8ecd8, 0xf4e0c8, 0xe0ecf0] },
      takeout: { label: 'Takeout counter', sit: false, back: 'order', side: null, far: null, front: null, floor: null, minArea: 10, perSeat: 2.0, floorFix: { pattern: ['quarry', 'vct', 'tile'] }, walls: [0xf0ece0, 0xe8d8b8, 0xf4f0e8, 0xd8e4e0, 0xe8e0c8] },
      fastfood: { label: 'Fast-food restaurant', sit: false, back: 'order', side: 'booths', far: 'booths', front: 'booths', floor: 'four', minArea: 30, perSeat: 1.4, floorFix: { pattern: ['quarry', 'tile', 'vct'] }, walls: [0xe8e4dc, 0xc8302a, 0xe8b020, 0x3a3a3c] },
      soba: { label: 'Soba and udon shop', sit: false, back: 'counter', side: null, far: 'zashiki', front: 'sample', floor: 'rect', minArea: 20, perSeat: 1.4, floorFix: { pattern: ['sealed-concrete', 'quarry', 'wood-strip'], species: ['hinoki', 'pine'] }, walls: [0xe8dcc0, 0xd8c8a0, 0xc8b898, 0x5a4a3a] },
      yakiniku: { label: 'Yakiniku (tabletop grill)', sit: true, back: 'pass', side: null, far: 'booths', front: null, floor: 'grill', minArea: 30, perSeat: 1.6, dim: 0.9, floorFix: { pattern: ['sealed-concrete', 'tile', 'wood-strip'], species: ['walnut', 'oak'] }, walls: [0x3a2e28, 0x2a2624, 0x6a4a36, 0x5a3a2a] },
      // (a ramen shop, room 19: the counter before the open line, its stools, a few tables in a
      // bigger one; the ticket machine by the door, water self-service; INTERIORS_GUIDE.md 3)
      ramen: { label: 'Ramen shop', sit: false, back: 'counter', side: null, far: null, front: null, floor: 'rect', minArea: 12, perSeat: 1.1, floorFix: { pattern: ['sealed-concrete', 'quarry', 'tile'], species: ['pine', 'oak'] }, walls: [0xf0e8d8, 0xe8dcc0, 0x3a3028, 0xd8c8a8, 0x8a2a22] },
      gyudon: { label: 'Gyudon counter', sit: false, back: 'counter', u: true, side: null, far: null, front: null, floor: null, minArea: 20, perSeat: 1.1, floorFix: { pattern: ['vct', 'tile', 'quarry'] }, walls: [0xf0ece4, 0xe8e0d0, 0xf4f0e8] },
      kaiten: { label: 'Conveyor-belt sushi', sit: false, back: 'pass', side: 'kaiten', far: null, front: null, floor: 'rect', minArea: 45, perSeat: 1.3, floorFix: { pattern: ['wood-strip', 'vct', 'tile'], species: ['maple', 'oak'] }, walls: [0xf0e8d8, 0xe8dcc0, 0xd8e0e4, 0x2a3a4a] },
    },
  };
  // a restaurant kind's layouts (VENUE_FIXTURES_PLAN.md 6): owners lay a room out their own way, so
  // each kind has a few, rolled once a place (field: the floor's table sets, 'stagger' or 'angled') (its schemes; the first, the kind's own, is the fallback
  // when the rolled one won't fit). Each overrides the kind's side, far, front and floor (and a gyudon
  // shop's U); only values RECIPES.restaurant knows
  const RL = {
    family: { classic: {}, wallbooths: { front: null, far: 'banquette', field: 'stagger' }, window: { side: null, floor: 'two' } },
    pizzeria: { classic: {}, front: { far: null, field: 'stagger' }, hall: { side: null, front: null, floor: 'picnic' } },
    steakhouse: { classic: {}, banquette: { side: 'booths', far: 'banquette', field: 'angled' }, room: { far: 'banquette', field: 'stagger' }, angled: { field: 'angled' } },
    seafood: { classic: {}, bistro: { far: 'banquette', floor: 'two' }, bar: { side: 'bar', floor: 'two' } },
    bistro: { classic: {}, booths: { side: 'booths' }, cloth: { far: 'booths', floor: 'cloth', field: 'angled' } },
    shokudo: { classic: {}, plain: { front: null }, zashiki: { far: 'zashiki' } },
    sushi: { classic: {}, zashiki: { far: 'zashiki' }, counter: { floor: null }, booths: { far: 'booths' }, twos: { floor: 'two' }, stagger: { field: 'stagger' } },
    italian: { classic: {}, banquette: { side: 'booths', far: 'banquette', field: 'angled' }, cloth: { side: null, front: 'booths', floor: 'cloth' } },
    buffet: { classic: {}, open: { front: null, floor: 'rect' }, banquette: { far: 'banquette' } },
    bbq: { classic: {}, tables: { floor: 'four', field: 'stagger' }, booths: { far: 'booths' } },
    platelunch: { classic: {}, twos: { floor: 'two' }, booths: { far: 'booths' } },
    fastfood: { classic: {}, twos: { far: null, floor: 'two' }, high: { side: null, front: null, floor: 'high' } },
    soba: { classic: {}, tables: { far: null }, plain: { front: null, floor: 'rect' } },
    yakiniku: { classic: { side: 'booths' }, onewall: {}, open: { far: null }, zashiki: { far: 'zashiki' } },
    ramen: { classic: {}, counter: { floor: null }, twos: { floor: 'two' } },
    gyudon: { classic: {}, straight: { u: false, floor: 'rect' } },
    kaiten: { classic: {}, booths: { far: 'booths' } },
  };
  for (const [k, ls] of Object.entries(RL)) if (I.VENUES.restaurant[k] && !I.VENUES.restaurant[k].schemes) Object.assign(I.VENUES.restaurant[k], { layouts: ls, schemes: Object.keys(ls) });
  // general shops (rooms 1, 9, 14; INTERIORS_GUIDE.md 4, "General shops"): what stands on the floor
  // (js/interiors.js RECIPES.bigbox, BIGBOX_PLAN.md: a supermarket most often, a discount general
  // store (a racetrack, apparel, a furniture and bedding corner, a small grocery wall) some)
  I.VENUES.bigbox = {
    supermarket: { label: 'Supermarket' },
    discount: { label: 'Discount store' },
    electronics: { label: 'Electronics store' },
    homecenter: { label: 'Home center' },
    club: { label: 'Warehouse club', minArea: 1800 },
  };
  // (js/interiors.js RECIPES.shop)
  I.VENUES.shop = {
    variety: { label: 'Variety store', minArea: 25 },
    general: { label: 'General store', minArea: 30 },
    pharmacy: { label: 'Pharmacy', minArea: 40 },
    boutique: { label: 'Clothing boutique', minArea: 18 },
    outfitter: { label: 'Outfitter', minArea: 35 },
    gifts: { label: 'Gift shop', minArea: 12 },
    // (by room number only, K.namedVenue: 33 a liquor store, 23 Japan's sake shop, 24 a greengrocer or
    // a fish shop by its trade, 41 a fish market)
    liquor: { label: 'Liquor store', minArea: 15 },
    sakaya: { label: 'Sake shop (sakaya)', minArea: 10 },
    grocer: { label: 'Greengrocer', minArea: 10 },
    fishmonger: { label: 'Fish shop', minArea: 10 },
    // (by room number or trade only: 35 a bookshop, 38 cards and party, 34 a phone shop, 40 a gallery,
    // 13 antiques, 15 a marine supply)
    books: { label: 'Bookshop', minArea: 15 },
    cards: { label: 'Card and party shop', minArea: 15 },
    phones: { label: 'Phone shop', minArea: 15 },
    gallery: { label: 'Art gallery', minArea: 20 },
    antiques: { label: 'Antiques shop', minArea: 20 },
    marine: { label: 'Marine supply', minArea: 25 },
    mattress: { label: 'Mattress store', minArea: 30 },
    // (by trade only: grocer, a neighborhood grocery: produce, the cooler wall, the deli, gondolas)
    grocery: { label: 'Neighborhood grocery', minArea: 35 },
  };
  // civic and industrial rooms (rooms 3, 4, 5; INTERIORS_GUIDE.md 4, "Chapels, classrooms,
  // warehouses"): 5 a chapel, 4 a classroom, 3 a warehouse (js/interiors.js RECIPES.civic)
  // banks (room 17; js/interiors.js RECIPES.bank): the branch, which js/venue-defs.js's bank takes the place of
  I.VENUES.bank = {
    branch: { label: 'Bank', minArea: 20 },
  };
  I.VENUES.civic = {
    chapel: { label: 'Chapel', minArea: 30 },
    classroom: { label: 'Classroom', minArea: 30 },
    warehouse: { label: 'Warehouse', minArea: 40 },
  };
  // halls (rooms 45, 48, 49; INTERIORS_GUIDE.md 4, "Lobbies and halls"): 49 a hotel lobby, 45 a
  // banquet hall, 48 a theatre lobby (js/interiors.js RECIPES.hall)
  I.VENUES.hall = {
    lobby: { label: 'Hotel lobby', minArea: 40 },
    banquet: { label: 'Banquet hall', minArea: 60 },
    theatre: { label: 'Theatre lobby', minArea: 30 }, playhouse: { label: 'Playhouse lobby', minArea: 30 },
  };
  // gaming halls (rooms 26, 47; INTERIORS_GUIDE.md 4, "Pachinko and casinos"): 26 Japan's pachinko
  // parlor, 47 a casino (js/interiors.js RECIPES.gaming)
  I.VENUES.gaming = {
    pachinko: { label: 'Pachinko parlor', minArea: 40 },
    casino: { label: 'Casino', minArea: 60 },
  };
  // offices (rooms 2, 16, 28, 37; INTERIORS_GUIDE.md 4, "Offices"): by room number (16 a realtor's, 37
  // a tax preparer's, 28 Japan's office, 2 an open office; js/interiors.js RECIPES.office)
  I.VENUES.office = {
    open: { label: 'Office', minArea: 20 },
    realtor: { label: 'Realtor', minArea: 20 },
    tax: { label: 'Tax office', minArea: 15 },
    jp: { label: 'Office (Japan)', minArea: 20 },
  };
  // ---- what each kind puts first (INTERIORS_GUIDE.md 1.7i). must: it isn't that place without it, at
  // any size (a list inside the list: any one of them will do); expected: most have it, once the front
  // room is `from` sq m (and `wide` m across, `deep` m back: a narrow or shallow one has little past its door); roomy: only in a room of `from` sq m or more, and then by the roll; flavor: by
  // the roll, wherever there is space. The recipe gives up from the bottom, and shrinks before it drops.
  // Held by I.tierLacks and tests/priority.mjs.
  const storefrontOffice = {
    must: ['desk', 'desk chair', 'client chair'],
    expected: [{ any: ['front desk'], from: 45, wide: 4.5 }, { any: ['sofa', 'chair'], from: 45, wide: 5.5 }],
    roomy: [{ role: 'private office', from: 60 }, { role: 'closing room', from: 60 }, { role: 'second office', from: 90 }],
    flavor: ['brochures', 'coffee', 'plant'],
  };
  I.TIERS = {
    'office:realtor': storefrontOffice,
    'office:tax': storefrontOffice,
'office:open': { must: ['desk', 'desk chair'], expected: [{ any: ['front desk', 'kitchenette'], from: 60, wide: 6 }] },
    'office:jp': { must: ['desk', 'desk chair', 'filing cabinet'], expected: [{ any: ['front desk'], from: 60, wide: 6, deep: 10 }], roomy: [{ role: "chief's desk", from: 50 }] },
    // the shops: a counter to pay at, and the goods the shop is named for
    'shop:variety': { must: ['counter', ['wall shelves', 'filler shelf', 'gondola']], expected: [{ any: ['gondola'], from: 60, wide: 6 }] },
    'shop:general': { must: ['counter', ['wall shelves', 'filler shelf', 'display table']], expected: [{ any: ['display table'], from: 60, wide: 6 }] },
    'shop:pharmacy': { must: ['counter', ['wall shelves', 'filler shelf']], expected: [{ any: ['gondola'], from: 60, wide: 6, deep: 9 }], roomy: [{ role: 'pharmacy counter', from: 54 }] },
    'shop:boutique': { must: ['counter', 'wall bay'], expected: [{ any: ['fitting room'], from: 45, wide: 6, deep: 7 }, { any: ['display table', 'four-way rack', 'round rack'], from: 45, wide: 6, deep: 9 }] },
    'shop:outfitter': { must: ['counter', 'wall bay'], expected: [{ any: ['fitting room'], from: 45, wide: 6, deep: 7 }, { any: ['display table', 'four-way rack', 'round rack'], from: 45, wide: 6, deep: 9 }] },
    'shop:gifts': { must: ['counter', ['wall shelves', 'wall bay', 'filler shelf']], expected: [{ any: ['display table', 'stepped display'], from: 45, wide: 6 }] },
    'shop:liquor': { must: ['counter', 'bottle shelves'], expected: [{ any: ['coolers'], from: 60, wide: 6 }] },
    'shop:sakaya': { must: ['counter', 'bottle shelves'], expected: [{ any: ['coolers'], from: 60, wide: 6 }] },
    'shop:grocer': { must: ['counter', 'produce stand'] },
    'shop:fishmonger': { must: ['counter', 'fish case'] },
    'shop:books': { must: ['counter', ['wall shelves', 'shelves']], expected: [{ any: ['gondola', 'book table', 'book platform', 'alcove', 'display stand'], from: 60, wide: 6 }] },
    'shop:cards': { must: ['counter', ['card rack', 'card spinner']], expected: [{ any: ['gondola'], from: 60, wide: 6 }] },
    'shop:phones': { must: ['counter', ['demo table', 'display table', 'accessory wall']], expected: [{ any: ['demo table', 'display table'], from: 45, wide: 6 }] },
    'shop:gallery': { must: ['counter', 'plinth'] },
    'shop:antiques': { must: ['counter', ['antiques case', 'hutch', 'dresser', 'tall clock']], expected: [{ any: ['dresser', 'hutch', 'washstand', 'wardrobe', 'rolltop desk'], from: 60, wide: 6 }] },
    'shop:marine': { must: ['counter', ['rope rack', 'parts board', 'rod rack']] },
    'shop:mattress': { must: ['counter', 'mattress'], expected: [{ any: ['pillow shelves'], from: 60, wide: 6 }] },
    'shop:grocery': { must: ['counter', 'produce stand', ['wall shelves', 'filler shelf', 'gondola', 'coolers']], expected: [{ any: ['gondola'], from: 60, wide: 7, deep: 14 }] },
    countershop: { must: ['counter', ['trade stand', 'trade shelf', 'rice bins', 'miso vats', 'trade work']], expected: [{ any: ['trade work', 'trade shelf'], from: 40, wide: 4.5, deep: 7 }, { any: ['trade stand'], from: 40, wide: 4.5, deep: 7 }] },
    'salon:hair': { must: ['station', 'styling chair'], expected: [{ any: ['shampoo unit'], from: 45, wide: 5 }, { any: ['front desk'], from: 60, wide: 6 }] },
    'salon:barber': { must: ['station', 'barber chair'], expected: [{ any: ['chair', 'bench'], from: 45, wide: 5 }] },
    'salon:nails': { must: [['manicure table', 'pedicure chair']], expected: [{ any: ['manicure table'], from: 45, wide: 6 }] },
    cleaners: { must: ['counter', 'conveyor'], expected: [{ any: ['tag station'], from: 45, wide: 5 }] },
    laundromat: { must: ['washer', 'dryer'], expected: [{ any: ['folding table', 'washer island'], from: 45, wide: 6, deep: 7 }, { any: ['chair'], from: 45, wide: 7 }] },
    'civic:chapel': { must: ['altar', 'pew'] },
    'civic:classroom': { must: ['board', "teacher's desk", ["pupil's desk", 'table']] },
    'civic:warehouse': { must: ['shipping desk', 'shelving'] },
    'hall:lobby': { must: ['front desk', ['club chair', 'sofa', 'bench']], roomy: [{ role: 'sofa', from: 65 }] },
    'hall:banquet': { must: ['table', 'chair'], roomy: [{ role: 'band stand', from: 80 }] },
    'hall:playhouse': { must: ['concession stand', 'popcorn machine'], expected: [{ any: ['box office'], from: 60, wide: 6 }] },
    'hall:theatre': { must: ['concession stand', 'popcorn machine'], expected: [{ any: ['box office'], from: 60, wide: 6 }] },
    'gaming:pachinko': { must: ['pachinko island', 'chair', 'prize counter'] },
    'gaming:casino': { must: ['cage', 'slot bank', 'stool'], expected: [{ any: ['blackjack table', 'roulette table'], from: 120, wide: 9, deep: 9 }] },
  };
  // salons (rooms 30, 31; INTERIORS_GUIDE.md 4, "Salons"): a hair salon or a barbershop by the look's
  // odds, room 31 (or a nails trade) a nail salon (js/interiors.js RECIPES.salon)
  I.VENUES.salon = {
    hair: { label: 'Hair salon', minArea: 20 },
    barber: { label: 'Barbershop', minArea: 12 },
    nails: { label: 'Nail salon', minArea: 15 },
  };
  // the odds of each kind by the room's regional look (I.lookOfRoom; weights, 0 = never there).
  // A room with no look takes its country's everyday one (us: suburban, jp: jp-urban).
  I.VENUES.laundromat = { coin: { label: 'Coin laundry' } };
  // (the family shops of a Japanese shopping street, RECIPES.countershop: each trade a shop of its own)
  I.VENUES.countershop = { sembei: { label: 'Rice cracker shop' }, tofu: { label: 'Tofu shop' }, rice: { label: 'Rice shop' }, sweets: { label: 'Japanese sweet shop' }, crafts: { label: 'Folk craft shop' }, miso: { label: 'Miso shop' }, tea: { label: 'Tea shop' }, lacquer: { label: 'Lacquerware shop' } };
  const VENUE_COLS = { laundromat: ['coin'], countershop: ['sembei', 'tofu', 'rice', 'sweets', 'crafts', 'miso', 'tea', 'lacquer'], bank: ['branch'], bar: ['dive', 'pub', 'tavern', 'sports', 'lounge', 'beerhall', 'taproom', 'snack', 'counter', 'tachinomi'], cafe: ['coffee', 'espresso', 'donuts', 'bakery', 'tearoom', 'kissaten', 'chain', 'icecream'], restaurant: ['family', 'pizzeria', 'steakhouse', 'seafood', 'mexican', 'bistro', 'shokudo', 'sushi', 'italian', 'buffet', 'bbq', 'platelunch', 'fastfood', 'soba', 'yakiniku', 'gyudon', 'kaiten'], shop: ['variety', 'general', 'pharmacy', 'boutique', 'outfitter', 'gifts'], salon: ['hair', 'barber'], office: ['open'], gaming: ['pachinko'], hall: ['lobby'], civic: ['chapel'], bigbox: ['supermarket', 'discount', 'electronics', 'homecenter', 'club'] };
  const VENUE_ODDS = {
    //                   hair barber
    office: { suburban: [1], 'jp-urban': [1] },
    //                       sembei tofu rice sweets crafts miso tea lacquer
    countershop: { suburban: [1, 1, 1, 1, 1, 1, 1, 1], 'jp-urban': [20, 20, 18, 18, 4, 6, 12, 2], 'jp-old': [16, 10, 8, 20, 16, 8, 14, 8], okinawa: [10, 14, 10, 24, 26, 6, 10, 0], 'jp-snow': [12, 10, 12, 16, 16, 16, 10, 8], onsen: [18, 6, 4, 26, 22, 6, 10, 8] },
    //              supermarket discount electronics homecenter club (only on the biggest boxes)
    bigbox: { suburban: [44, 24, 11, 13, 8], urban: [56, 22, 18, 2, 2], southwest: [42, 28, 9, 13, 8], gulf: [44, 28, 8, 13, 7], farm: [38, 25, 4, 28, 5], lodge: [42, 23, 6, 24, 5], vegas: [44, 22, 14, 8, 12], 'jp-urban': [1, 0, 0, 0, 0] },
    gaming: { suburban: [1], 'jp-urban': [1] },
    hall: { suburban: [1], 'jp-urban': [1] },
    bank: { suburban: [1], 'jp-urban': [1] },
    laundromat: { suburban: [1], 'jp-urban': [1] },
    civic: { suburban: [1], 'jp-urban': [1] },
    salon: { suburban: [62, 38], urban: [60, 40], 'jp-urban': [55, 45], 'jp-old': [40, 60] },
    shop: {
      //          variety general pharmacy boutique outfitter gifts
      colonial:  [   16,     8,     14,      22,      10,     30],
      nautical:  [   12,    10,     10,      14,      16,     38],
      urban:     [   16,     4,     16,      36,      14,     14],
      vintage:   [   18,    10,     12,      24,       8,     28],
      suburban:  [   26,     6,     24,      22,      10,     12],
      farm:      [   16,    40,     14,       8,      12,     10],
      gulf:      [   20,    12,     14,      14,      16,     24],
      lodge:     [    8,    24,      8,      10,      34,     16],
      southwest: [   16,    14,     12,      16,      16,     26],
      vegas:     [   20,     4,     18,      26,       6,     26],
      socal:     [   16,     4,     16,      34,      16,     14],
      tropical:  [   16,    10,     10,      18,      12,     34],
      'jp-urban': [  28,     0,     30,      30,       6,      6],
      'jp-old':  [   24,     6,     20,      16,       4,     30],
      okinawa:   [   22,     4,     16,      18,       6,     34],
      'jp-snow': [   20,     8,     20,      14,      14,     24],
      onsen:     [   14,     4,     10,       8,       4,     60],
    },
    bar: {
      //            dive  pub  tavern sports lounge beerhall taproom snack counter tachinomi
      colonial:  [   15,  30,   25,    12,     8,     2,       8,     0,     0,     0],
      nautical:  [   20,  30,   25,    10,     5,     0,      10,     0,     0,     0],
      urban:     [   15,  15,   10,    15,    30,     3,      12,     0,     0,     0],
      vintage:   [   25,  20,   25,    12,     8,     5,       5,     0,     0,     0],
      suburban:  [   15,  10,   25,    35,     3,     5,       7,     0,     0,     0],
      farm:      [   45,   5,   30,    15,     0,     2,       3,     0,     0,     0],
      gulf:      [   40,   5,   25,    20,     5,     0,       5,     0,     0,     0],
      lodge:     [   15,  10,   30,    10,     5,     8,      22,     0,     0,     0],
      southwest: [   30,   5,   30,    20,     5,     0,      10,     0,     0,     0],
      vegas:     [   10,   5,   10,    25,    45,     2,       3,     0,     0,     0],
      socal:     [   15,  10,   10,    20,    25,     2,      18,     0,     0,     0],
      tropical:  [   25,   5,   25,    20,    20,     0,       5,     0,     0,     0],
      'jp-urban': [   3,   4,    0,     2,    12,     6,       4,    30,    22,    17],
      'jp-old':  [    2,   0,    0,     0,     2,     0,       0,    50,    18,    28],
      okinawa:   [   12,   0,    0,     0,     2,     0,       3,    45,    18,    20],
      'jp-snow': [    3,   0,    0,     0,     2,     3,       0,    52,    20,    20],
      onsen:     [    0,   0,    0,     0,     3,     0,       0,    55,    25,    17],
    },
    // (the US: the neighborhood coffee shop everywhere; third-wave espresso bars in the cities, the
    // West Coast and the Northwest; coffee and donuts on the suburban and rural strips and the New
    // England coast; bakery cafes in the old towns; tea rooms in New England and the South; chain
    // cafes in the suburbs and the cities; ice cream on the coasts. Japan: kissaten in the old towns
    // and the onsen towns, chains and espresso bars by the stations, eat-in bakeries everywhere,
    // Okinawa's shave ice)
    cafe: {
      //             coffee espresso donuts bakery tearoom kissaten chain icecream
      colonial:   [    30,      8,    15,    15,     15,      0,    10,      7],
      nautical:   [    30,      5,    18,     8,      8,      0,     8,     23],
      urban:      [    25,     30,     5,    10,      3,      0,    22,      5],
      vintage:    [    30,      8,    10,    22,     12,      0,    10,      8],
      suburban:   [    25,      5,    22,     8,      3,      0,    30,      7],
      farm:       [    40,      2,    25,    15,      5,      0,     8,      5],
      gulf:       [    30,      3,    15,     8,     14,      0,    12,     18],
      lodge:      [    35,     28,     8,    10,      4,      0,    10,      5],
      southwest:  [    40,     10,    12,    10,      5,      0,    15,      8],
      vegas:      [    25,     15,     8,     5,      2,      0,    38,      7],
      socal:      [    25,     32,     8,     8,      2,      0,    15,     10],
      tropical:   [    30,      8,     8,     8,      5,      0,    10,     31],
      'jp-urban': [    15,     20,     3,    15,      3,     14,    25,      5],
      'jp-old':   [    10,      5,     2,    15,      3,     55,     5,      5],
      okinawa:    [    15,     10,     3,    10,      2,     10,    15,     35],
      'jp-snow':  [    15,      8,     3,    18,      4,     40,     7,      5],
      onsen:      [     8,      5,     2,    15,      5,     55,     3,      7],
    },
    // (a family restaurant the suburbs' and the farm towns'; pizza everywhere in the US, the old
    // neighborhoods most; steak the lodge's, the Strip's and the desert's; seafood the coasts'; Mexican
    // the Southwest's and SoCal's; a bistro downtown and on the Strip; sushi some in US cities. Japan:
    // a shokudo everywhere, famires in the suburbs and the cities, Okinawa's steak houses and its
    // taco-rice counters; pizza, seafood and bistros rare; never a shokudo in the US)
    // (phase 3: red-sauce Italian in the old neighborhoods and the Northeast; buffets on the Strip
    // and the suburban strips; barbecue in the Southwest (Texas), the Gulf, the farm towns and the
    // lodge country; plate lunch only in Hawaii (tropical); fast food on every strip, the suburbs
    // most. Japan: soba everywhere (the old towns, the snow and onsen towns most; Okinawa soba),
    // yakiniku, gyudon and conveyor sushi by the stations (jp-urban); a few yakiniku and conveyor
    // sushi places in SoCal and Hawaii; no soba, yakiniku or gyudon elsewhere in the US)
    restaurant: {
      //           family pizza steak seafood mexican bistro shokudo sushi italian buffet bbq plate fast soba yakiniku gyudon kaiten
      colonial:  [   20,   22,   12,    14,      8,     16,     0,     6,    14,     4,   2,    0,  10,   0,    0,      0,     0],
      nautical:  [   16,   18,    8,    40,      6,      8,     0,     4,    10,     3,   2,    0,  10,   0,    0,      0,     0],
      urban:     [    8,   18,   10,     8,     12,     26,     0,    18,    16,     2,   4,    0,  10,   0,    2,      0,     3],
      vintage:   [   16,   34,   10,     8,     10,     14,     0,     8,    22,     3,   4,    0,   8,   0,    0,      0,     0],
      suburban:  [   36,   22,   12,     6,     14,      4,     0,     6,    10,    12,   6,    0,  24,   0,    0,      0,     0],
      farm:      [   44,   24,   16,     4,     10,      2,     0,     0,     6,     8,  14,    0,  16,   0,    0,      0,     0],
      gulf:      [   18,   16,    8,    38,     14,      4,     0,     2,     6,     8,  18,    0,  14,   0,    0,      0,     0],
      lodge:     [   24,   18,   32,     8,      8,      8,     0,     2,     8,     4,  14,    0,   8,   0,    0,      0,     0],
      southwest: [   24,   14,   18,     4,     36,      2,     0,     2,     6,     6,  22,    0,  16,   0,    0,      0,     0],
      vegas:     [   10,   12,   30,     8,     12,     18,     0,    10,    10,    22,   6,    0,  14,   0,    1,      0,     2],
      socal:     [   14,   16,    8,    12,     26,     10,     0,    10,     8,     6,   6,    0,  16,   0,    4,      1,     5],
      tropical:  [   18,   14,   10,    22,     10,      6,     0,    20,     4,     4,   4,   30,  10,   0,    3,      2,     6],
      'jp-urban': [  16,    3,    4,     2,      0,      6,    20,    10,     2,     1,   0,    0,   4,  10,   10,      8,    10],
      'jp-old':  [    4,    1,    1,     1,      0,      1,    34,    18,     0,     0,   0,    0,   0,  28,    4,      2,     4],
      okinawa:   [   12,    2,   22,     2,     10,      0,    20,     6,     1,     2,   0,    0,   6,  12,    4,      3,     6],
      'jp-snow': [    8,    1,    2,     1,      0,      0,    32,    18,     0,     0,   0,    0,   0,  26,    6,      2,     4],
      onsen:     [    4,    0,    1,     1,      0,      0,    34,    20,     0,     0,   0,    0,   0,  34,    3,      1,     2],
    },
  };
  // (the places made with tools/venue.mjs, js/venue-defs.js: kinds of bar to everything here, their odds
  // on the same scale; js/interiors.js I.plan has js/venue-furnish.js build them. `signs`: their boards' words)
  // A type in place of an older kind of another trade (its `replaces`, as "restaurant/steakhouse") is a kind of
  // its own beside it, `place:<id>`: a building that comes out the older kind takes the new one when it
  // fits (K.placeFor). The older kind stays, for the spaces too small and the maps saved with it.
  // One naming a trade alone ("shop": a jeweler, a florist) is a new kind of it, `place:<id>`, rolled beside
  // the trade's others at its own odds.
  // (a works on its lot, js/works-plan.js: a building type's own `works` names its place)
  I.VENUES.works = {}; VENUE_COLS.works = []; VENUE_ODDS.works = { suburban: [], 'jp-urban': [] };
  const darkIn = (d) => (d.areas || []).some((a) => ['singing room', 'dance floor', 'black box', 'movie auditorium', 'stage auditorium'].includes(a.type));
  I.PLACES = [];
  for (const [id, d] of Object.entries(MB.venueDefs || {})) {
    const [rec, was] = String(d.replaces || 'bar').split('/');
    if (was && !(I.VENUES[rec] || {})[was]) { console.error(`venue-defs: ${id} replaces no kind there is (${d.replaces})`); continue; }
    if (was) { I.VENUES[rec]['place:' + id] = { label: d.label, place: id, replaces: was, food: true, size: d.size, signs: d.signs || null }; if (!d.inner) I.VENUES[rec][was].replaced = 'place:' + id; continue; } // (one only inside a bigger place, a truck stop's: the town's own stays as it is)
    if (d.replaces) {
      if (!VENUE_ODDS[rec]) { console.error(`venue-defs: ${id} is a kind of no trade there is (${d.replaces})`); continue; }
      I.VENUES[rec]['place:' + id] = { label: d.label, place: id, food: true, size: d.size, signs: d.signs || null, dark: darkIn(d) };
      VENUE_COLS[rec].push('place:' + id);
      for (const look in VENUE_ODDS[rec]) VENUE_ODDS[rec][look].push((d.where || {})[look] || 0);
      continue;
    }
    I.VENUES.bar[id] = { label: d.label, place: id, food: false, size: d.size, signs: d.signs || null, dark: darkIn(d) }; // (dark: no side window opens into it, the glass outside stays painted)
    I.PLACES.push(id);
    VENUE_COLS.bar.push(id);
    for (const look in VENUE_ODDS.bar) VENUE_ODDS.bar[look].push((d.where || {})[look] || 0);
  }
  // the definition of the room's place, or null (a kind built by a recipe)
  I.placeOf = (recipe, venue) => { const v = (I.VENUES[recipe] || {})[venue]; return v && v.place ? v : null; };
  // the same by its kind alone (no two trades share one), whatever trade it is of
  K.placeNamed = (venue) => { for (const t in I.VENUES) { const p = I.placeOf(t, venue); if (p) return p; } return null; };
  // the place that takes a kind's part in a room of this size ({region, W, D}), or null
  K.placeFor = (recipe, venue, room) => { const k = ((I.VENUES[recipe] || {})[venue] || {}).replaced; return k && placeFits(I.VENUES[recipe][k], room, room.W * room.D) ? k : null; };
  // a building that is a pharmacy (its type or its sign says so): the town's own or a chain drugstore, at the
  // odds of the building's look, of those that fit; anything else as it came
  const RX = ['pharmacy', 'place:pharmacy', 'place:drugstore'];
  K.pharmacyKind = (venue, look, room, seed) => {
    if (!RX.includes(venue) || room.region === 'jp') return venue;
    const l = RX.slice(1).map((k) => [k, I.VENUES.shop[k]]).filter(([, v]) => v && placeFits(v, room, room.W * room.D)).map(([k, v]) => [k, (MB.venueDefs[v.place].where || {})[look] || 0]), all = l.reduce((s, q) => s + q[1], 0); if (!all) return venue;
    let u = ((Math.imul((seed | 0) + 77, 2654435761) >>> 0) / 4294967296) * all; for (const [k, w] of l) if ((u -= w) < 0) return k; return l[l.length - 1][0];
  };
  K.samePharmacy = (a, b) => RX.includes(a) && RX.includes(b);
  K.hasPlaces = (recipe) => Object.values(I.VENUES[recipe] || {}).some((v) => v.place);
  // the kinds a room number keeps to (27, Japan's karaoke), and the one where none of them fits
  K.kindsOf = (use) => (use === 27 && I.PLACES.some((p) => /^karaoke/.test(p)) ? I.PLACES.filter((p) => /^karaoke/.test(p)) : null);
  for (const t in VENUE_ODDS) for (const look in VENUE_ODDS[t]) VENUE_COLS[t].forEach((k, i) => { const v = I.VENUES[t][k]; (v.odds = v.odds || {})[look] = VENUE_ODDS[t][look][i]; });
  // other names a pack's trade may use for a kind (bar/cocktail, bar/brewpub)
  const VENUE_ALIAS = { cafe: { 'coffee-shop': 'coffee', coffeehouse: 'coffee', 'third-wave': 'espresso', 'espresso-bar': 'espresso', donut: 'donuts', 'coffee-and-donuts': 'donuts', 'bakery-cafe': 'bakery', 'tea-room': 'tearoom', tea: 'tearoom', kissa: 'kissaten', 'chain-cafe': 'chain', 'ice-cream': 'icecream', gelato: 'icecream', 'shave-ice': 'icecream', kakigori: 'icecream' }, bar: { neighborhood: 'dive', grill: 'tavern', 'bar-and-grill': 'tavern', saloon: 'tavern', cocktail: 'lounge', hotel: 'lounge', 'beer-hall': 'beerhall', brewpub: 'taproom', 'snack-bar': 'snack', sunakku: 'snack', shot: 'counter', 'shot-bar': 'counter', standing: 'tachinomi', club: 'nightclub', disco: 'nightclub', karaoke: 'karaoke-bar', 'karaoke-box': 'karaoke-rooms' },
    restaurant: { famires: 'family', 'family-restaurant': 'family', diner: 'family', pizza: 'pizzeria', 'pizza-parlor': 'pizzeria', steak: 'steakhouse', 'steak-house': 'steakhouse', chophouse: 'steakhouse', oyster: 'seafood', 'oyster-bar': 'seafood', 'raw-bar': 'seafood', fish: 'seafood', taqueria: 'mexican', 'taco-rice': 'mexican', tacos: 'mexican', cantina: 'mexican', brasserie: 'bistro', teishoku: 'shokudo', sushiya: 'sushi', 'sushi-bar': 'sushi',
      // (phase 3; trattoria, soba and udon moved here from bistro and shokudo)
      trattoria: 'italian', 'red-sauce': 'italian', 'italian-american': 'italian', 'buffet-restaurant': 'buffet', smorgasbord: 'buffet', barbecue: 'bbq', 'bbq-joint': 'bbq', smokehouse: 'bbq', 'barbecue-joint': 'bbq', 'plate-lunch': 'platelunch', 'take-out': 'takeout', 'carry-out': 'takeout', carryout: 'takeout', 'chinese-takeout': 'takeout', 'takeout-counter': 'takeout', 'lunch-counter': 'platelunch', 'fast-food': 'fastfood', burger: 'fastfood', burgers: 'fastfood', 'quick-service': 'fastfood', soba: 'soba', udon: 'soba', sobaya: 'soba', 'okinawa-soba': 'soba', 'tachigui-soba': 'soba', 'japanese-bbq': 'yakiniku', horumon: 'yakiniku', 'beef-bowl': 'gyudon', gyudonya: 'gyudon', ramenya: 'ramen', 'ramen-ya': 'ramen', saimin: 'ramen', 'noodle-counter': 'ramen', 'kaiten-sushi': 'kaiten', 'conveyor-sushi': 'kaiten', 'sushi-train': 'kaiten', 'conveyor-belt-sushi': 'kaiten' } };
  // a kind's id from a name (an alias, or the id itself), or null
  I.venueId = (recipe, name) => {
    const kinds = I.VENUES[recipe];
    if (!kinds || !name) return null;
    const n = String(name).toLowerCase();
    return kinds[n] ? n : (VENUE_ALIAS[recipe] || {})[n] || null;
  };
  // the room's kind: the one it names, else rolled once from its seed by its look and its area
  // (a place of js/venue-defs.js: within its sizes, and wide enough for its areas side by side)
  const placeFits = (k, room, area) => { const s = Array.isArray(k.size) ? k.size : (k.size || {})[isJP(room) ? 'jp' : 'us']; return !!s && area >= s[0] * 1.08 && area <= s[1] + 1 && Math.min(room.W, room.D) >= (isJP(room) ? 3.2 : 5); };
  // a trade's odds in a look, in its columns' order, with the changes of a building's book (js/catalog-edits.js)
  K.oddsOf = (recipe, look, book) => {
    const base = VENUE_ODDS[recipe][look], E = MB.catalogEdits, e = book && E && E.books[book], own = e && e.odds && e.odds[recipe] && e.odds[recipe][look];
    return own ? base.map((v, i) => (own[VENUE_COLS[recipe][i]] != null ? own[VENUE_COLS[recipe][i]] : v)) : base;
  };
  I.venueOf = (room) => {
    const kinds = I.VENUES[room.recipe];
    if (!kinds) return null;
    const named = I.venueId(room.recipe, room.venue) || I.venueId(room.recipe, room.barStyle);
    if (named) return named;
    const look = I.lookOfRoom(room), area = (room.W || 0) * (room.D || 0), cols = VENUE_COLS[room.recipe];
    const odds = K.oddsOf(room.recipe, VENUE_ODDS[room.recipe][look] ? look : isJP(room) ? 'jp-urban' : 'suburban', room.book);
    const H = room.H || 3.2, fits = (k) => (kinds[k].minArea == null || area >= kinds[k].minArea) && (kinds[k].maxArea == null || area <= kinds[k].maxArea) && (kinds[k].minH == null || H >= kinds[k].minH) && (!kinds[k].place || (!room.noPlace && placeFits(kinds[k], room, area)));
    let w = cols.map((k, i) => (fits(k) && (!room.kinds || room.kinds.includes(k)) ? odds[i] : 0));
    // (room.or: one kind in place of all the look's others, K.openBar)
    if (room.or) { const all = odds.reduce((s, v, i) => s + (kinds[cols[i]].place ? 0 : v), 0); w = w.map((v, i) => (cols[i] === room.or ? all : kinds[cols[i]].place ? v : 0)); }
    if (room.kinds && !w.some((v) => v > 0)) return 'snack'; // (too small for any of them: a snack bar, its karaoke on the wall)
    // (no kind of the look fits the room's size: the look's odds alone)
    if (!w.some((v) => v > 0)) w = odds.map((v, i) => (kinds[cols[i]].place ? 0 : v));
    const tot = w.reduce((a, b) => a + b, 0);
    let x = F.rng((room.seed | 0) + 29)() * tot;
    for (let i = 0; i < cols.length; i++) { x -= w[i]; if (x < 0 && w[i] > 0) return cols[i]; }
    return cols[w.findIndex((v) => v > 0)];
  };
  // a room's kind's entry (its label, what it implies), or null
  // (a bar's far wall, when its kind has a choice (wallOdds): rolled once from the room's seed,
  // salted by the kind: booths in one pub, a drink rail down the wall in the next)
  I.barWall = (room, k) => {
    const V = I.VENUES.bar[k], odds = V && V.wallOdds;
    if (!odds) return V ? V.wall : null;
    const salt = [...k].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 11), ks = Object.keys(odds);
    let x = F.rng((((room.seed | 0) + 43) ^ salt) >>> 0)() * ks.reduce((t, q) => t + odds[q], 0);
    for (const q of ks) { x -= odds[q]; if (x < 0) return q; }
    return ks[0];
  };
  I.venue = (room) => {
    const k = room && (I.venueId(room.recipe, room.venue) || I.venueId(room.recipe, room.barStyle));
    if (!k) return null;
    const v = Object.assign({ id: k }, I.VENUES[room.recipe][k]);
    if (room.recipe === 'bar' && v.wallOdds) v.wall = I.barWall(room, k);
    return v;
  };

  // ---- a building's ground floor as a room -----------------------------------------------------
  I.RECIPE_BY_USE = { 51: 'works', 8: 'home', 3: 'civic', 4: 'civic', 5: 'civic', 45: 'hall', 48: 'hall', 49: 'hall', 26: 'gaming', 47: 'gaming', 27: 'bar', 2: 'office', 16: 'office', 28: 'office', 37: 'office', 39: 'shop', 13: 'shop', 15: 'shop', 34: 'shop', 35: 'shop', 38: 'shop', 40: 'shop', 42: 'cafe', 30: 'salon', 31: 'salon', 22: 'countershop', 23: 'shop', 24: 'shop', 33: 'shop', 41: 'shop', 19: 'restaurant', 25: 'restaurant', 1: 'shop', 9: 'shop', 14: 'shop', 11: 'diner', 10: 'cafe', 50: 'cafe', 18: 'konbini', 17: 'bank', 43: 'bar', 32: 'cleaners', 20: 'izakaya', 7: 'restaurant', 12: 'restaurant', 44: 'restaurant', 46: 'restaurant', 21: 'restaurant', 6: 'restaurant', 36: 'restaurant' };
  // (the restaurant kind a room number pins: a pizzeria's, a taqueria's, an oyster bar's, Japan's
  // shokudo, the fast-food building's (6: character 'fastfood', a pad's burger place); a dining room
  // (7) rolls its kind by its look)
  I.CODE_VENUE = { 19: 'ramen', 25: 'takeout', 12: 'pizzeria', 44: 'mexican', 46: 'seafood', 21: 'shokudo', 6: 'fastfood', 36: 'takeout' };
  // (room 36 in a plate-lunch counter's or a barbecue joint's building: that kind, not a takeout's)
  K.typeVenue = (b, use) => (use !== 36 ? null : /plate-lunch/.test(b.buildingType || '') ? 'platelunch' : /barbecue|bbq/.test(b.buildingType || '') ? 'bbq' : null);
  // (room 32 is a cleaner's or a coin laundry: the building's trade says which; room 9 in a
  // convenience store or a gas station's is a convenience store's, in a big box none (no walk-in
  // store that size); a shop with a home over it none yet (its doors are the house's, js/yard.js:
  // no steel back door for the room to take))
  K.recipeOf = (use, trade, chr, home) => {
    const r = K.RECIPE_BY_USE[use] || null;
    if (r === 'cleaners' && /laundr/.test(trade || '')) return 'laundromat';
    if (r === 'shop' && (chr === 'convenience' || chr === 'gas')) return 'konbini';
    // (a big box's sales floor: the big-box recipe, BIGBOX_PLAN.md)
    if (chr === 'bigbox') return r === 'shop' ? 'bigbox' : null;
    if ((r === 'shop' || r === 'salon' || r === 'office') && home) return null;
    // (houses are not walk-in yet: they wait on their own plan, HOUSES_PLAN.md, and on walls inside
    // the room; RECIPES.home stays for the probe tools only)
    if (r === 'home') return null;
    return r;
  };
  // the room's seed (js/interiors.js I.fromBuilding: from the building's id)
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  K.roomSeed = (id) => hash(String(id).split('').reduce((h, ch) => Math.imul(h, 31) + ch.charCodeAt(0), 7)) % 100000;
  // the venue's kind building b names (r its resolved, use its ground floor's room number): its
  // trade's 'bar/sports' or its type's venue; a pub trade is a pub, a jazz club a lounge; room 10,
  // coffee and donuts, a donut shop's (a Japanese ice cream shop's its trade's, a type's own kind
  // first: the espresso stand's); a restaurant its trade's kind (restaurant/steakhouse, a sushi
  // trade) before its room number's. null: rolled (K.venueOf)
  K.namedVenue = (b, r, recipe, use) => {
    if (recipe === 'works') return r.lot && r.lot.works ? I.venueId('works', 'place:' + r.lot.works) : null;
    if (recipe === 'shop') {
      const t = { boutique: 'boutique', gifts: 'gifts', gallery: 'gallery', outfitter: 'outfitter', general: 'general', grocer: 'grocery', pharmacy: 'pharmacy', drugstore: 'pharmacy', books: 'books', cards: 'cards', phones: 'phones', antiques: 'antiques', marine: 'marine', mattress: 'mattress', jewelry: 'place:jeweler', florist: 'place:florist', toys: 'place:toy-store' }[r.trade];
      const chr = MB.buildings && MB.buildings.character ? MB.buildings.character(MB.buildings.type(b.buildingType) || {}) : '';
      const byUse = { 39: 'mattress', 35: 'books', 38: 'cards', 34: 'phones', 40: 'gallery', 13: 'antiques', 15: 'marine', 23: 'sakaya', 33: 'liquor', 41: 'fishmonger', 24: /fish/.test(r.trade || '') ? 'fishmonger' : 'grocer' }[use];
      return (r.venue && I.venueId('shop', r.venue)) || byUse || (t && I.VENUES.shop[t] ? t : null) || (chr === 'pharmacy' ? 'pharmacy' : null);
    }
    if (recipe === 'civic') return (r.venue && I.venueId('civic', r.venue)) || { 3: 'warehouse', 4: 'classroom', 5: 'chapel' }[use] || null;
    if (recipe === 'hall') return (r.venue && I.venueId('hall', r.venue)) || { 45: 'banquet', 48: /opera|playhouse|theat(re|er)-block/.test((b && b.buildingType) || '') ? 'playhouse' : 'theatre', 49: 'lobby' }[use] || null;
    if (recipe === 'gaming') return (r.venue && I.venueId('gaming', r.venue)) || { 26: 'pachinko', 47: 'casino' }[use] || null;
    if (recipe === 'office') return (r.venue && I.venueId('office', r.venue)) || { 16: 'realtor', 37: 'tax', 28: 'jp' }[use] || (/realt/.test(r.trade || '') ? 'realtor' : r.trade === 'tax' ? 'tax' : null);
    if (recipe === 'salon') return (r.venue && I.venueId('salon', r.venue)) || (use === 31 || /nail/.test(r.trade || '') ? 'nails' : /barber/.test(r.trade || '') ? 'barber' : null);
    if (recipe === 'countershop') return I.venueId('countershop', r.venue) || I.venueId('countershop', r.trade);
    const tradeKind = recipe === 'restaurant' && r.trade ? I.venueId('restaurant', String(r.trade).split('/').pop()) : null;
    const venue = r.venue || (r.shops && r.shops[0] && r.shops[0].venue) || { pub: 'pub', jazz: 'lounge' }[r.trade] || tradeKind || (recipe === 'restaurant' ? K.typeVenue(b, use) || K.CODE_VENUE[use] : null) || (recipe === 'cafe' && (r.trade === 'icecream' || use === 42) ? 'icecream' : recipe === 'cafe' && r.trade === 'bakery' ? 'bakery' : null) || (use === 10 ? 'donuts' : null);
    return (venue && I.venueId(recipe, venue)) || null;
  };
  // the kind a bar's trade gives it where that is only the packs' everyday one ('bar/tavern'): it stays
  // the commonest there, and the places of js/venue-defs.js come up beside it at their look's odds
  // (I.venueOf's room.or). null: a kind of its own ('bar/sports', a type's venue), kept as named
  K.openBar = (b, trade, venue) => (I.PLACES.length && trade === 'bar' && venue === 'tavern' && !(MB.buildings.type(b.buildingType) || {}).venue ? 'tavern' : null);
  // ---- the back zone (js/interiors.js): the partition's depth when the room has back rooms ----------
  const BACK_MIN = { diner: 7, cafe: 5, konbini: 6, bank: 6, bar: 6, cleaners: 5, izakaya: 6.5, restaurant: 5.5, shop: 6, countershop: 4.5, salon: 5, office: 5, gaming: 6, hall: 6, civic: 6 }, WALL_T = 0.12;
  const BACK_SHARE = { shop: 0.22, salon: 0.2, office: 0.18, gaming: 0.18, hall: 0.2, civic: 0.15, bar: 0.2, cafe: 0.25, diner: 0.33, izakaya: 0.15, restaurant: 0.36 };
  const LINE_KINDS = ['pizzeria', 'mexican', 'shokudo', 'bbq', 'platelunch', 'fastfood', 'soba', 'ramen', 'gyudon', 'takeout'];
  K.WALL_T = WALL_T;
  const BANK_BACK = (K.BANK_BACK = 4.8);
  K.backZone = (r) => {
    const min = BACK_MIN[r.recipe];
    if (!min || r.back === false || r.W < 5.5 || I.placeOf(r.recipe, r.venue)) return null; // (a place of js/venue-defs.js divides its own floor)
    // (its depth by the trade's back-of-house share, INTERIORS_GUIDE.md 1.1: a bar's back is small, a
    // diner's kitchen big; a US hall layout needs 3.5 m: the hall, its wall, a restroom 2.3 deep)
    // (a bar with a kitchen: 25-30%)
    // (a counter-service restaurant's line stands in the dining room, its ovens in sight: less behind)
    const line = r.recipe === 'restaurant' && LINE_KINDS.includes(r.venue);
    // (a takeout shop: mostly kitchen, prep and stores; the customers' lobby before the counter, the
    // line in sight behind it, the front room 4.4-6 m deep)
    if (r.recipe === 'restaurant' && r.venue === 'takeout') { const Df = +Math.max(4.4, Math.min(6.0, 0.35 * r.D)).toFixed(3), Db = r.D - Df - WALL_T; return Db >= 2.6 ? { Df, y0: +(Df + WALL_T).toFixed(3), Db: +Db.toFixed(3) } : null; }
    const share = r.recipe === 'bar' && r.food ? 0.28 : line ? 0.28 : BACK_SHARE[r.recipe] || 0.3, dmin = BACK_SHARE[r.recipe] && !isJP(r) ? (line ? 3.15 : 3.5) : 2.6;
    // (a full-service restaurant's kitchen and stores 30-40%: its cap a deep room's third)
    let Db = Math.max(dmin, Math.min(r.recipe === 'restaurant' ? 6.5 : 5.5, share * r.D));
    // (a bank deep enough: 4.8 m behind, for the vault behind a staff alcove off the office, its
    // door out of the hall's sight, INTERIORS_GUIDE.md 4)
    if (r.recipe === 'bank' && Db < BANK_BACK && r.D - BANK_BACK - WALL_T >= min) Db = BANK_BACK;
    const Df = +(r.D - Db - WALL_T).toFixed(3);
    return Df >= min ? { Df, y0: +(Df + WALL_T).toFixed(3), Db: +(r.D - Df - WALL_T).toFixed(3) } : null;
  };
  // (a bar that serves food, INTERIORS_GUIDE.md 2: a pub, a bar and grill; most bigger US bars, never
  // a small one; Japan's izakaya are a trade of their own) (r.venue resolved)
  K.barFood = (r) => {
    const fd = r.recipe === 'bar' && I.VENUES.bar[r.venue] && I.VENUES.bar[r.venue].food;
    return !isJP(r) && !!fd && (fd === 'yes' ? r.W * r.D >= (r.venue === 'sports' ? 50 : 70) : r.W * r.D >= 70 && F.rng((r.seed | 0) + 23)() < 0.6);
  };

  // ---- building services (INTERIORS_GUIDE.md 1.8) ----------------------------------------------------
  // K.servicesPlan(room): what serves the room, decided once from its seed, for the room (js/interiors.js
  // services: its diffusers, cassettes, hoods and walk-in where the plan says) and the outside
  // (js/view3d.js serviceGear: the roof's units over them, the condensers, the meter). The room's frame
  // (x along the front, y in, metres). room: {recipe, region, look, venue (resolved), seed, W, D, H,
  // door: {x}, backAt?}. Out:
  //   air: 'rtu' (US: packaged rooftop units, ducted; a pitched roof's split condensers on pads) or
  //     'cassette' | 'split' (Japan: ductless, one outdoor condenser each); units: [{kind: 'rtu' |
  //     'cassette' | 'split', x, y, wall?}] (an RTU over its zone, a cassette in the ceiling, a split
  //     on a side wall at y)
  //   hoods: [{x, y, line? | side? | end?}] (the cook line's hood, its middle, exact: the room's hood
  //     there; the roof's exhaust fan over it, the make-up air unit beside, or Japan's wall vent at
  //     it); walkin: {x, y} | null (its condensing unit outside)
  //   heater: {fuel: 'gas' | 'electric', x, y} (a gas one's flue through the roof); service: {x, y} (the
  //     electrical service on the back wall: the meter outside, the panel inside near it)
  //   sprinklered (US: by size and odds; Japan's small shops never), kitchenRight
  const OLD_LOOKS = ['jp-old', 'nautical', 'farm', 'lodge', 'jp-snow', 'vintage'];
  K.OLD_LOOKS = OLD_LOOKS;
  // K.izakayaLine({W, D, right, back}): where an izakaya's cook line puts its hood, decided here for
  // the services plan (the exhaust outside) and js/interiors.js RECIPES.izakaya (the grill table under
  // it) alike. D the front room's depth, right: the cook's wall the right one (the door left of the
  // middle), back: a back zone behind the front room. A room under 2.85 m wide is the 'end' scheme's
  // (its cook line across the back wall, its worktable from the corner 0.05 m off the cook's side:
  // {end: true, x, y, w}); else the line runs down the cook's wall from the front, the sake shelf
  // first, the grill's worktable centered at y: 3.13 m in (the door's kept floor, 1.6 m, a 0.9 m
  // shelf, half a 1.2 m table), less where the shortest kitchen the room can have (a corner restroom
  // or a back zone's doors on the cook's side, a zashiki across the back) ends sooner ({end: false, y})
  K.IZAKAYA_END_W = 2.85;
  K.izakayaLine = ({ W, D, right, back }) => {
    const rd = (v) => +v.toFixed(3);
    if (W < K.IZAKAYA_END_W) { const w = rd(Math.min(2.44, W - 0.85)); return { end: true, w, x: rd(right ? 0.05 + w / 2 : W - 0.05 - w / 2), y: rd(D - 0.45) }; }
    const ends = [back ? D - 1.33 : D - 0.05];
    if (!back && W >= 4.6 && D >= 5) ends.push(D - 2.75);
    if (W >= 3.9 && D >= 6.4) ends.push(D - 2.25);
    return { end: false, y: rd(Math.min(3.13, Math.max(2.05, Math.min(...ends) - 0.6))) };
  };
  K.servicesPlan = (room) => {
    const r = room, W = r.W, D = r.D, H = r.H || 3.2, jp = isJP(r), look = I.lookOfRoom(r), old = OLD_LOOKS.includes(look);
    const R = mulberry(((r.seed | 0) * 7 + 0x5e7) | 0), rd = (v) => +v.toFixed(3);
    const food = r.recipe === 'bar' ? (r.food !== undefined ? !!r.food : K.barFood(r)) : false;
    const bz = K.backZone(Object.assign({}, r, { food })), Df = bz ? bz.Df : D, area = W * D;
    const doorX = r.door && r.door.x != null ? r.door.x : W / 2;
    const V = r.recipe === 'restaurant' ? I.VENUES.restaurant[r.venue] || I.VENUES.restaurant.family : null;
    // the kitchen's end: away from the front door (js/interiors.js hallRooms: the restrooms' hall on the
    // door's side), the other way when the building's back door is near that end (the hall's leg moved
    // to it)
    let right = doorX < W / 2;
    // (a bar with its door near the middle: its side rolled as js/interiors.js RECIPES.bar rolls it, the
    // hall and the kitchen across from the bar)
    if (r.recipe === 'bar' && Math.abs(doorX - W / 2) < 0.15 * W) right = F.rng(((r.seed | 0) + 47) >>> 0)() < 0.5;
    const kitchenBack = !!bz && (r.recipe === 'diner' || r.recipe === 'restaurant' || (r.recipe === 'bar' && food));
    if (kitchenBack && r.backAt != null) { const s = right ? W - r.backAt : r.backAt; if (s >= 0.5 && s <= 2.1) right = !right; }
    // the hoods: the kitchen's on its back wall, a counter-service line's against the partition (or the
    // back wall), 1.85 or 2.2 m in from the kitchen's end (past its delivery door); none under 2.75 m
    // (a counter-service line's side is the front room's own, the door's whatever the back does)
    // (the kitchen's: 1.85 m in from its end, the range just past the delivery door's way)
    // (a counter-service line's: its hot piece first along the line from the restrooms' end (js/interiors.js
    // backBlock), the hood's half width in from it)
    const mR = bz ? (W >= 9.5 ? 3.9 : 2.1) : 2.17, lIn = mR + 0.02 + (r.venue === 'mexican' ? 0.92 : 0.62);
    const hoods = [], hx = rd(right ? W - 1.85 : 1.85), lx = rd(doorX < W / 2 ? lIn : W - lIn);
    // (Japan's the same, their exhaust out through the wall; an izakaya's over the grill: on the cook's
    // side wall away from the door where K.izakayaLine puts it, the recipe's grill table centered under
    // it; the narrowest room's on the back wall)
    if (jp && r.recipe === 'izakaya' && H >= 2.75) {
      const ln = K.izakayaLine({ W, D: Df, right: doorX < W / 2, back: !!bz });
      hoods.push(ln.end ? { x: ln.x, y: ln.y, end: true } : { x: rd(doorX < W / 2 ? W - 0.45 : 0.45), y: ln.y, side: true });
    }
    if (H >= 2.75 && W >= 5) {
      const vid = r.venue;
      // (the kind's scheme as js/interiors.js candidates rolls it: a taqueria with booths is a
      // sit-down place, its pass to the kitchen and no line in the dining room)
      const sch = !r.schemes && V && V.schemes && V.schemes.length > 1 ? V.schemes[Math.floor(F.rng((r.seed | 0) + 31)() * V.schemes.length)] : r.scheme || (r.schemes || [])[0];
      const vBack = vid === 'mexican' && sch === 'booths' ? 'pass' : V && V.back;
      const frontLine = !!V && ((vBack === 'order' && ['fastfood', 'platelunch', 'takeout', 'mexican'].includes(vid)) || (vBack === 'pass' && !bz) || (vBack === 'counter' && ((vid === 'soba' && !bz) || vid === 'ramen')));
      if (frontLine) hoods.push({ x: lx, y: rd(Df - 0.45), line: true });
      if (kitchenBack) hoods.push({ x: hx, y: rd(D - 0.45) });
    }
    // the walk-in: a big kitchen's, in the back corner at the restrooms' end of it (the hood's end kept)
    let walkin = null;
    if (kitchenBack && H >= 2.6) {
      const load = (W * Df) / ({ bar: 0.9, diner: 1.4, restaurant: 1.4 }[r.recipe] || 1.4), used = (load >= 50 ? 2 : 1) * 1.82 + 1.52 + 1.22;
      const len = W - used, dep = bz.Db, wd = dep >= 5.2 ? 2.4 : 1.8, ww = len >= 7 ? 2.4 : 1.8;
      if (len >= 5.2 && dep >= wd + 2.7 && len * dep >= 26) walkin = { x: rd(right ? W - len + ww / 2 : len - ww / 2), y: rd(D - wd / 2), w: ww, d: wd };
    }
    // (a convenience store's walk-in cooler behind its drinks cases, in a stock room deep enough)
    if (r.recipe === 'konbini' && bz && bz.Db >= 3.4 && W >= 7) walkin = { x: rd(W / 2), y: rd(bz.y0 + 0.75), w: 2.4, d: 1.5 };
    // the air: US packaged rooftop units (one per 110 m2 or so, up to four) over the front room, spread
    // across it; Japan's ductless units (one per 35 m2 or so, up to six): ceiling cassettes, or wall
    // splits in an old shop, a low one, or a small one
    const units = [];
    let air;
    if (!jp) {
      air = 'rtu';
      const n = Math.max(1, Math.min(4, Math.round(area / 110)));
      for (let i = 0; i < n; i++) units.push({ kind: 'rtu', x: rd((W * (i + 0.5)) / n), y: rd(Math.min(Df - 1.2, Math.max(1.6, Df * 0.45))) });
    } else {
      const n = Math.max(1, Math.min(6, Math.round((W * Df) / 35)));
      air = r.recipe === 'home' || old || H < 2.6 || W * Df < 24 || R() < 0.2 ? 'split' : 'cassette'; // (a house: wall splits, never cassettes)
      if (air === 'cassette') {
        const nx = Math.max(1, Math.min(n, Math.round(W / Math.max(3.5, Math.sqrt((W * Df) / n))))), ny = Math.ceil(n / nx);
        for (let k = 0; k < n; k++) { const i = k % nx, j = Math.floor(k / nx), inRow = j === ny - 1 ? n - nx * (ny - 1) : nx; units.push({ kind: 'cassette', x: rd((W * ((k % nx) + 0.5)) / inRow), y: rd((Df * (j + 0.5)) / ny) }); void i; }
      } else {
        // (on the side walls, high up, from the front back: the door's side last)
        const walls = right ? ['right', 'left'] : ['left', 'right'];
        const per = Math.ceil(n / 2);
        for (let k = 0; k < n; k++) { const wall = n === 1 ? walls[0] : walls[k % 2], j = Math.floor(k / 2); units.push({ kind: 'split', wall, x: wall === 'left' ? 0 : W, y: rd(Math.max(1.0, Math.min(Df - 0.9, (Df * (j + 0.5)) / per))) }); }
      }
    }
    // the water heater: gas where there is a kitchen or a laundry (its flue up through the roof, in the
    // back corner of the kitchen's end), else electric
    const wet = hoods.length > 0 || kitchenBack || ['cleaners', 'laundromat'].includes(r.recipe) || (jp && ['izakaya', 'restaurant', 'diner'].includes(r.recipe));
    const heater = { fuel: wet ? 'gas' : 'electric', x: rd(right ? W - 0.6 : 0.6), y: rd(D - 0.6) };
    // the electrical service on the back wall: by the back door (its far side from the kitchen's end),
    // else at the restrooms' end
    const service = { x: rd(r.backAt != null ? Math.max(0.6, Math.min(W - 0.6, r.backAt + (right ? -1.4 : 1.4))) : right ? 1.2 : W - 1.2), y: rd(D) };
    // (US: sprinklered at 465 m2 or 100 people, else by odds, fewer in an old building; Japan's
    // restaurants and shops are sprinklered only far bigger than one room, FDMA)
    const sprinklered = !jp && (area >= 465 || area / 1.4 >= 100 || R() < (old ? 0.45 : 0.7));
    // (a house: its furnace and the condenser in the yard, no rooftop units; Japan's wall splits kept;
    // never sprinklered)
    if (r.recipe === 'home') return { air: jp ? air : 'house', units: jp ? units : [], hoods: [], walkin: null, heater, service, sprinklered: false, kitchenRight: right, region: jp ? 'jp' : 'us', Df: rd(Df) };
    return { air, units, hoods, walkin, heater, service, sprinklered, kitchenRight: right, region: jp ? 'jp' : 'us', Df: rd(Df) };
  };
  // K.roomBox(b): the room js/interiors.js I.fromBuilding builds in building b, as the 2D side can know
  // it (from the front door's wall, js/yard.js frontDoor): its frame {o, u, n} (map), W, D, H, the
  // front door's x and the back door's (backAt, when the room reaches the back wall), or null
  K.roomBox = (b) => {
    const r = b && b.resolved, Bm = MB.buildings, Y = MB.yard, E = 0.15;
    if (!r || !r.footprint || r.footprint.length < 3 || !r.frontDir || !Bm || !Y) return null;
    const type = Bm.type(b.buildingType) || {}, fh = r.floorHeight || type.floorHeight || 3.6;
    const fp = Y.ccw(r.footprint), fdr = Y.frontDoor(b, fp), fi = fdr ? fdr.i : 0;
    const A = fp[fi], Q = fp[(fi + 1) % fp.length], l = Math.hypot(Q[0] - A[0], Q[1] - A[1]) || 1, u = [(Q[0] - A[0]) / l, (Q[1] - A[1]) / l], n = [-u[1], u[0]];
    const depth = Math.max(...fp.map((p) => (p[0] - A[0]) * n[0] + (p[1] - A[1]) * n[1]));
    const dAt = fdr ? fdr.d : l / 2;
    let x0 = E, x1 = l - E;
    if (r.stair && !(r.shops && r.shops.length > 1)) { if (r.stair.k) x1 = r.stair.x - 0.08; else x0 = r.stair.x + r.stair.w + 0.08; } // (the stair up beside it)
    if (x1 - x0 > 20) { x0 = Math.max(x0, Math.min(dAt - 10, x1 - 20)); x1 = x0 + 20; }
    const W = +(x1 - x0).toFixed(3), wk = !!(r.lot && r.lot.works), D = +Math.min(wk ? 34 : 18, depth - 2 * E).toFixed(3), H = +Math.max(2.8, Math.min(wk ? 6 : 4.2, fh - 0.3)).toFixed(3); // (a works' shed: long and tall)
    const o = [A[0] + u[0] * x0 + n[0] * E, A[1] + u[1] * x0 + n[1] * E];
    // (a row of shops, or a front wider than one room: a unit of something bigger, whose roof and walls
    // are the block's)
    const unit = (r.shops && r.shops.length > 1) || l - 2 * E > 20.05;
    const rx = (p) => (p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1];
    let backAt = null;
    const k = b.interior && b.interior.back;
    if (k && depth - E - D <= 0.45 && k.i < fp.length) {
      const p = fp[k.i], q = fp[(k.i + 1) % fp.length], lk = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = rx([p[0] + ((q[0] - p[0]) * k.d) / lk, p[1] + ((q[1] - p[1]) * k.d) / lk]);
      if (x > 0.5 && x < W - 0.5) backAt = +x.toFixed(3);
    }
    return { frame: { o, u, n }, W, D, H, fh, depth, doorX: +(dAt - x0).toFixed(3), backAt, fp, unit };
  };
  // K.servicesOf(b): building b's services plan (K.servicesPlan) for its kept roll b.interior, with
  // the room's frame and the plan's points on the map: {room, frame, plan, at(x, y)}, or null (no room
  // to walk into). Memoized on the roll and the outline.
  const SVC = new WeakMap();
  K.servicesOf = (b) => {
    const iv = b && b.interior, r = b && b.resolved;
    if (!iv || !iv.recipe || iv.recipe === 'home' || !r || !r.footprint) return null; // (a house: no business's services outside)
    const memo = SVC.get(b);
    // (a place of js/venue-defs.js: where its kitchen is, is known once its room is laid out: js/room-bake.js)
    const laid = I.placeOf(iv.recipe, iv.venue) && MB.roomBake ? MB.roomBake.entry(b, null) : null, own = (laid && laid.sv) || null;
    if (memo && memo.iv === iv && memo.fp === r.footprint && memo.own === own) return memo.out;
    const work = () => {
    let out = null;
    const box = K.roomBox(b), Bm = MB.buildings;
    if (box && !box.unit && box.W >= (iv.recipe === 'izakaya' ? 2.6 : 4) && box.D >= 4) {
      const bio = Bm.biome && Bm.biome(r.biome), region = iv.recipe === 'izakaya' || (Bm.leftHandPack && Bm.leftHandPack(bio)) ? 'jp' : 'us';
      const room = { recipe: iv.recipe, region, look: I.lookOf(bio && bio.id, region), seed: K.roomSeed(b.id), W: box.W, D: box.D, H: box.H, door: { x: box.doorX }, ...(box.backAt != null ? { backAt: box.backAt } : {}) };
      if (iv.venue && I.venueId(room.recipe, iv.venue)) room.venue = I.venueId(room.recipe, iv.venue);
      if (I.VENUES[room.recipe] && !room.venue) room.venue = I.venueOf(room);
      const f = box.frame, at = (x, y) => [f.o[0] + f.u[0] * x + f.n[0] * y, f.o[1] + f.u[1] * x + f.n[1] * y];
      out = { room, frame: f, box, plan: Object.assign(K.servicesPlan(room), own), at };
    }
    return out;
    };
    const out = MB.lotBake ? MB.lotBake.hold(b, 'services', work) : work(); // (as saved with the map: js/lot-bake.js)
    SVC.set(b, { iv, fp: r.footprint, own, out });
    return out;
  };
  // a plan's points carried from one frame to another (the 2D side's room to the one js/interiors.js
  // builds from the building's own door): fn(p) maps [x, y] to the new frame
  K.mapServices = (plan, fn) => {
    const pt = (q) => { if (!q) return q; const [x, y] = fn([q.x, q.y]); return Object.assign({}, q, { x: +x.toFixed(3), y: +y.toFixed(3) }); };
    return Object.assign({}, plan, { units: plan.units.map(pt), hoods: plan.hoods.map(pt), walkin: pt(plan.walkin), heater: pt(plan.heater), service: pt(plan.service) });
  };
  K.LOOK_PACKS = LOOK_PACKS;
  K.JP_LOOKS = JP_LOOKS;
})();
