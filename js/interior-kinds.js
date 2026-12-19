// The kinds of walk-in places (INTERIORS_GUIDE.md 2, RECIPE_REWORK.md "Venue kinds"): the trades
// with a recipe by room number, a trade's sub-kinds (a dive, a pub, a sports bar...), their odds by
// the regional look, and the roll. Loaded with the editor (index.html, before buildings.js), so the
// 2D side rolls what a building is inside when it is generated (b.interior, js/buildings.js
// B.rollInterior) without the furniture catalog; js/interiors.js takes these as its own (I.VENUES,
// I.venueOf, I.lookOfRoom... are the same objects).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = (G.MB = G.MB || {});
  const K = (MB.interiorKinds = {});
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
  const JP_LOOKS = ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'];
  I.lookOfRoom = (room) => (room.look && LOOK_PACKS[room.look] ? room.look : JP_LOOKS.includes(room.look) ? room.look : room.region === 'jp' || room.recipe === 'konbini' ? 'jp-urban' : 'suburban');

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
      dive: { label: 'Dive bar', floorFix: { pattern: ['wood-strip', 'checker', 'sealed-concrete'], colorway: ['a'], species: ['walnut'] }, bar: 'dive', backbar: 'dive', food: false, wall: 'booths', floor: 'high', rail: 'stools', games: true, pool: 0.85, perSeat: 3.2, dim: 0.8, decor: 'tavern', walls: [0x3a2a22, 0x2e3a2e, 0x4a3a30, 0x2a2a2e] },
      pub: { label: 'Pub', floorFix: { pattern: ['wood-strip', 'parquet'], species: ['walnut', 'oak'] }, bar: 'pub', backbar: 'tavern', food: 'some', served: true, wall: 'booths', floor: 'dining', rail: 'stools', games: true, pool: 0.7, perSeat: 3.4, decor: 'tavern' },
      tavern: { label: 'Tavern', floorFix: { pattern: ['wood-strip', 'parquet', 'checker'], colorway: ['a'], species: ['walnut'] }, bar: 'tavern', backbar: 'tavern', food: 'some', wall: 'booths', floor: 'mixed', rail: 'stools', games: true, pool: 0.7, perSeat: 3.2, decor: 'tavern' },
      sports: { label: 'Sports bar', bar: 'sports', backbar: 'sports', food: 'yes', served: true, wall: 'booths', floor: 'high', rail: 'stools', games: true, pool: 0.7, perSeat: 3.2, minArea: 50, minH: 3.0, decor: 'sportsbar' },
      lounge: { label: 'Cocktail lounge', lampFix: { finish: ['brass', 'black'], shade: ['cone'] }, floorFix: { pattern: ['parquet', 'wood-strip'], species: ['walnut', 'cherry'] }, bar: 'supperclub', barFix: { taps: ['none'] }, backbar: 'cocktail', bbFix: { kind: ['lit', 'cabinet', 'mirror'], base: ['doors'] }, food: false, wall: 'lounge', floor: 'lounge', rail: null, games: false, pool: 0, perSeat: 4.8, minArea: 45, dim: 0.65, schemes: ['side', 'back', 'L'], decor: 'lounge', walls: [0x1e1a1c, 0x2a1e24, 0x1e2a2e, 0x3a2a1e, 0x24242a] },
      beerhall: { label: 'Beer hall', floorFix: { pattern: ['wood-strip', 'parquet'], species: ['oak', 'walnut'] }, bar: 'tavern', barFix: { taps: ['tower'] }, backbar: 'tavern', bbFix: { kind: ['taps'] }, food: 'yes', served: true, wall: 'none', floor: 'communal', long: 3, rail: null, games: false, pool: 0, perSeat: 3.4, minArea: 90, schemes: ['side', 'back', 'island'], decor: 'tavern', walls: [0xe8dcc0, 0xd8c8a0, 0xc8b89a, 0x6a5a48] },
      taproom: { label: 'Taproom', floorFix: { pattern: ['polished-concrete', 'sealed-concrete', 'wood-strip'] }, bar: 'dive', barFix: { taps: ['tower'], front: ['corrugated', 'panelled'] }, backbar: 'dive', bbFix: { kind: ['taps'] }, food: false, wall: 'booths', floor: 'communal', long: 1, rail: 'stools', games: true, pool: 0.3, perSeat: 3.4, minArea: 45, schemes: ['side', 'back', 'L'], decor: 'tavern', walls: [0x6a5a48, 0x8a8a84, 0x3a3a3c, 0xc8b89a] },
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
      bakery: { label: 'Bakery cafe', back: 'short', blMax: 1.9, behind: 'bread', ctFix: { front: ['case'], top: ['granite', 'marble', 'stainless'], back: ['shelves', 'drawers'] }, counterMax: 4.0, cakestand: 0.6, mid: 'displays', tables: { table: 'bistro', chair: 'cafe', max: 3 }, fill: ['bread', 'displays', 'cooler', 'plant'], floorFix: { pattern: ['hex', 'tile', 'checker', 'wood-strip'] }, light: 'bakery', lampFix: { shade: ['globe', 'dome'] }, perSeat: 7.5, walls: [0xf6f0e4, 0xeee4d2, 0xe8e0d0, 0xdcd4c4] },
      tearoom: { label: 'Tea room', back: 'tea', front: 'cakestand', blFix: { back: ['shelves'] }, ctFix: { body: ['wood'], front: ['panelled', 'fluted'], top: ['marble'] }, tables: { table: 'restaurant', tfix: { shape: ['square', 'round'], top: ['tablecloth'] }, tdims: { W: 0.8 }, chair: 'dining', four: true, mismatch: true, stand: true }, wall: 'banquette', schemes: ['counter', 'side'], fill: ['hutch', 'beans', 'plant'], floorFix: { pattern: ['wood-strip', 'parquet', 'carpet'], species: ['oak', 'cherry'] }, light: 'chandelier', accent: false, sconce: true, perSeat: 4.6, walls: [0xf0dce0, 0xdce8dc, 0xdce4ee, 0xf2ead8, 0xe8dcc8] },
      kissaten: { label: 'Kissaten (old coffee house)', back: 'cups', front: 'siphon', counterSeats: true, blFix: { body: ['wood'], back: ['shelves'], species: ['walnut', 'cherry'] }, ctFix: { body: ['wood'], front: ['panelled', 'plain'], top: ['butcher-block'], species: ['walnut', 'cherry'] }, wall: 'booths', tables: { table: 'cafe', tfix: { shape: ['square', 'round'], top: ['wood', 'marble'], base: ['pedestal-x', 'pedestal-disc'] }, chair: 'dining', cfix: { kind: ['side-chair'], seat: ['padded-square'], back: ['upholstered', 'spindle'] } }, fill: ['magazines', 'beans', 'plant'], floorFix: { pattern: ['wood-strip', 'parquet', 'carpet'], species: ['walnut', 'cherry'] }, light: 'kissaten', lampFix: { shade: ['dome', 'globe'], finish: ['brass'] }, dim: 0.75, maxArea: 100, perSeat: 3.8, schemes: ['counter', 'side'], walls: [0x4a3424, 0x5a4030, 0x3a2a22, 0x6a5040] },
      chain: { label: 'Chain cafe', back: 'espresso', ctFix: { front: ['case', 'plain'], body: ['laminate', 'wood'] }, counterMax: 5.0, wall: 'banquette', mid: 'communal', tables: { table: 'cafe', chair: 'cafe' }, armchairs: 3, fill: ['condiment', 'armchairs', 'beans', 'cooler', 'plant'], floorFix: { pattern: ['wood-strip', 'polished-concrete', 'tile'] }, light: 'chain', lampFix: { shade: ['cone', 'dome'] }, minArea: 40, perSeat: 3.8, walls: [0x3a4a3e, 0x5a4a3a, 0xe8e0d0, 0xd8d0c0, 0x2e3436] },
      icecream: { label: 'Ice cream parlor', back: 'icecream', blMax: 2.2, behind: 'icecream', dipping: true, ctFix: { front: ['plain', 'tile'], body: ['laminate'], top: ['laminate', 'granite'] }, tables: { table: 'bistro', chair: 'cafe', cfix: { kind: ['side-chair'], frame: ['black-steel'], height: ['low'] }, max: 5 }, fill: ['freezer', 'cooler', 'bench', 'plant'], floorFix: { pattern: ['checker', 'terrazzo', 'vct', 'penny'] }, light: 'icecream', accent: false, perSeat: 5.8, walls: [0xf8e4ec, 0xe4f4f0, 0xfaf0d8, 0xe8ecf8] },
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
      yakiniku: { label: 'Yakiniku (tabletop grill)', sit: true, back: 'pass', side: null, far: 'booths', front: null, floor: 'grill', minArea: 30, perSeat: 1.6, dim: 0.9, floorFix: { pattern: ['sealed-concrete', 'tile', 'wood-strip'], species: ['walnut', 'oak'] }, walls: [0x3a2e28, 0x2a2624, 0xe8dcc8, 0x5a3a2a] },
      gyudon: { label: 'Gyudon counter', sit: false, back: 'counter', u: true, side: null, far: null, front: null, floor: null, minArea: 20, perSeat: 1.1, floorFix: { pattern: ['vct', 'tile', 'quarry'] }, walls: [0xf0ece4, 0xe8e0d0, 0xf4f0e8] },
      kaiten: { label: 'Conveyor-belt sushi', sit: false, back: 'pass', side: 'kaiten', far: null, front: null, floor: 'rect', minArea: 45, perSeat: 1.3, floorFix: { pattern: ['wood-strip', 'vct', 'tile'], species: ['maple', 'oak'] }, walls: [0xf0e8d8, 0xe8dcc0, 0xd8e0e4, 0x2a3a4a] },
    },
  };
  // the odds of each kind by the room's regional look (I.lookOfRoom; weights, 0 = never there).
  // A room with no look takes its country's everyday one (us: suburban, jp: jp-urban).
  const VENUE_COLS = { bar: ['dive', 'pub', 'tavern', 'sports', 'lounge', 'beerhall', 'taproom', 'snack', 'counter', 'tachinomi'], cafe: ['coffee', 'espresso', 'donuts', 'bakery', 'tearoom', 'kissaten', 'chain', 'icecream'], restaurant: ['family', 'pizzeria', 'steakhouse', 'seafood', 'mexican', 'bistro', 'shokudo', 'sushi', 'italian', 'buffet', 'bbq', 'platelunch', 'fastfood', 'soba', 'yakiniku', 'gyudon', 'kaiten'] };
  const VENUE_ODDS = {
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
  for (const t in VENUE_ODDS) for (const look in VENUE_ODDS[t]) VENUE_COLS[t].forEach((k, i) => { const v = I.VENUES[t][k]; (v.odds = v.odds || {})[look] = VENUE_ODDS[t][look][i]; });
  // other names a pack's trade may use for a kind (bar/cocktail, bar/brewpub)
  const VENUE_ALIAS = { cafe: { 'coffee-shop': 'coffee', coffeehouse: 'coffee', 'third-wave': 'espresso', 'espresso-bar': 'espresso', donut: 'donuts', 'coffee-and-donuts': 'donuts', 'bakery-cafe': 'bakery', 'tea-room': 'tearoom', tea: 'tearoom', kissa: 'kissaten', 'chain-cafe': 'chain', 'ice-cream': 'icecream', gelato: 'icecream', 'shave-ice': 'icecream', kakigori: 'icecream' }, bar: { neighborhood: 'dive', grill: 'tavern', 'bar-and-grill': 'tavern', saloon: 'tavern', cocktail: 'lounge', hotel: 'lounge', 'beer-hall': 'beerhall', brewpub: 'taproom', 'snack-bar': 'snack', sunakku: 'snack', shot: 'counter', 'shot-bar': 'counter', standing: 'tachinomi' },
    restaurant: { famires: 'family', 'family-restaurant': 'family', diner: 'family', pizza: 'pizzeria', 'pizza-parlor': 'pizzeria', steak: 'steakhouse', 'steak-house': 'steakhouse', chophouse: 'steakhouse', oyster: 'seafood', 'oyster-bar': 'seafood', 'raw-bar': 'seafood', fish: 'seafood', taqueria: 'mexican', 'taco-rice': 'mexican', tacos: 'mexican', cantina: 'mexican', brasserie: 'bistro', teishoku: 'shokudo', sushiya: 'sushi', 'sushi-bar': 'sushi',
      // (phase 3; trattoria, soba and udon moved here from bistro and shokudo)
      trattoria: 'italian', 'red-sauce': 'italian', 'italian-american': 'italian', 'buffet-restaurant': 'buffet', smorgasbord: 'buffet', barbecue: 'bbq', 'bbq-joint': 'bbq', smokehouse: 'bbq', 'barbecue-joint': 'bbq', 'plate-lunch': 'platelunch', 'take-out': 'takeout', 'carry-out': 'takeout', carryout: 'takeout', 'chinese-takeout': 'takeout', 'takeout-counter': 'takeout', 'lunch-counter': 'platelunch', 'fast-food': 'fastfood', burger: 'fastfood', burgers: 'fastfood', 'quick-service': 'fastfood', soba: 'soba', udon: 'soba', sobaya: 'soba', 'okinawa-soba': 'soba', 'tachigui-soba': 'soba', 'japanese-bbq': 'yakiniku', horumon: 'yakiniku', 'beef-bowl': 'gyudon', gyudonya: 'gyudon', 'kaiten-sushi': 'kaiten', 'conveyor-sushi': 'kaiten', 'sushi-train': 'kaiten', 'conveyor-belt-sushi': 'kaiten' } };
  // a kind's id from a name (an alias, or the id itself), or null
  I.venueId = (recipe, name) => {
    const kinds = I.VENUES[recipe];
    if (!kinds || !name) return null;
    const n = String(name).toLowerCase();
    return kinds[n] ? n : (VENUE_ALIAS[recipe] || {})[n] || null;
  };
  // the room's kind: the one it names, else rolled once from its seed by its look and its area
  I.venueOf = (room) => {
    const kinds = I.VENUES[room.recipe];
    if (!kinds) return null;
    const named = I.venueId(room.recipe, room.venue) || I.venueId(room.recipe, room.barStyle);
    if (named) return named;
    const look = I.lookOfRoom(room), area = (room.W || 0) * (room.D || 0), cols = VENUE_COLS[room.recipe];
    const odds = VENUE_ODDS[room.recipe][look] || VENUE_ODDS[room.recipe][isJP(room) ? 'jp-urban' : 'suburban'];
    const H = room.H || 3.2, fits = (k) => (kinds[k].minArea == null || area >= kinds[k].minArea) && (kinds[k].maxArea == null || area <= kinds[k].maxArea) && (kinds[k].minH == null || H >= kinds[k].minH);
    let w = cols.map((k, i) => (fits(k) ? odds[i] : 0));
    // (no kind of the look fits the room's size: the look's odds alone)
    if (!w.some((v) => v > 0)) w = odds.slice();
    const tot = w.reduce((a, b) => a + b, 0);
    let x = F.rng((room.seed | 0) + 29)() * tot;
    for (let i = 0; i < cols.length; i++) { x -= w[i]; if (x < 0 && w[i] > 0) return cols[i]; }
    return cols[w.findIndex((v) => v > 0)];
  };
  // a room's kind's entry (its label, what it implies), or null
  I.venue = (room) => { const k = room && (I.venueId(room.recipe, room.venue) || I.venueId(room.recipe, room.barStyle)); return k ? Object.assign({ id: k }, I.VENUES[room.recipe][k]) : null; };

  // ---- a building's ground floor as a room -----------------------------------------------------
  I.RECIPE_BY_USE = { 11: 'diner', 10: 'cafe', 50: 'cafe', 18: 'konbini', 17: 'bank', 43: 'bar', 32: 'cleaners', 20: 'izakaya', 7: 'restaurant', 12: 'restaurant', 44: 'restaurant', 46: 'restaurant', 21: 'restaurant', 6: 'restaurant', 36: 'restaurant' };
  // (the restaurant kind a room number pins: a pizzeria's, a taqueria's, an oyster bar's, Japan's
  // shokudo, the fast-food building's (6: character 'fastfood', a pad's burger place); a dining room
  // (7) rolls its kind by its look)
  I.CODE_VENUE = { 12: 'pizzeria', 44: 'mexican', 46: 'seafood', 21: 'shokudo', 6: 'fastfood', 36: 'takeout' };
  // (room 36 in a plate-lunch counter's or a barbecue joint's building: that kind, not a takeout's)
  K.typeVenue = (b, use) => (use !== 36 ? null : /plate-lunch/.test(b.buildingType || '') ? 'platelunch' : /barbecue|bbq/.test(b.buildingType || '') ? 'bbq' : null);
  // (room 32 is a cleaner's or a coin laundry: the building's trade says which)
  K.recipeOf = (use, trade) => (K.RECIPE_BY_USE[use] === 'cleaners' && /laundr/.test(trade || '') ? 'laundromat' : K.RECIPE_BY_USE[use] || null);
  // the room's seed (js/interiors.js I.fromBuilding: from the building's id)
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e37, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  K.roomSeed = (id) => hash(String(id).split('').reduce((h, ch) => Math.imul(h, 31) + ch.charCodeAt(0), 7)) % 100000;
  // the venue's kind building b names (r its resolved, use its ground floor's room number): its
  // trade's 'bar/sports' or its type's venue; a pub trade is a pub, a jazz club a lounge; room 10,
  // coffee and donuts, a donut shop's (a Japanese ice cream shop's its trade's, a type's own kind
  // first: the espresso stand's); a restaurant its trade's kind (restaurant/steakhouse, a sushi
  // trade) before its room number's. null: rolled (K.venueOf)
  K.namedVenue = (b, r, recipe, use) => {
    const tradeKind = recipe === 'restaurant' && r.trade ? I.venueId('restaurant', String(r.trade).split('/').pop()) : null;
    const venue = r.venue || (r.shops && r.shops[0] && r.shops[0].venue) || { pub: 'pub', jazz: 'lounge' }[r.trade] || tradeKind || (recipe === 'restaurant' ? K.typeVenue(b, use) || K.CODE_VENUE[use] : null) || (recipe === 'cafe' && r.trade === 'icecream' ? 'icecream' : null) || (use === 10 ? 'donuts' : null);
    return (venue && I.venueId(recipe, venue)) || null;
  };
  K.LOOK_PACKS = LOOK_PACKS;
  K.JP_LOOKS = JP_LOOKS;
})();
