// The hard rules for places (VENUE_ENGINE_PLAN.md). One file, read by both halves:
//   1. the maker, tools/venue.mjs: creates a new TYPE of place (venues/<id>.json) and refuses one that
//      breaks a rule here;
//   2. the builder, in the app (not built yet): builds each place on the map from a finished type.
// Data and checks only: no page, no catalog. A rule is changed here and nowhere else.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = (G.MB = G.MB || {});
  const R = (MB.venueRules = {});

  // ---- regions -----------------------------------------------------------------------------------
  // Metres and square metres. No type of place holds an "if Japan" of its own: it is all here.
  // storeFrom: under this many m2 a place may do without a storage room (its stock behind the counter)
  // aisle: the narrowest way through; behindSeat: behind an occupied stool on a quiet wall; seat: floor
  // for each seat [least, most]; restroom: who must have one ('seating': any place with seats; null:
  // nobody) and a single room's size; rooms: how many, by people [from, rooms, m2 each [least, most]];
  // odds: where none is needed, the chance of one by floor [m2, odds]; hallFrom: people from which the
  // restrooms open off a back hall, fewer: straight off the floor; hall: its clear width [under 50
  // people, 50 and over]; door: a door's width, inner and restroom; utility: m2 from which a
  // closet of its own holds the mop sink (smaller: it stands in the storeroom; null: never); m2each: floor for each person, the
  // whole place over; exits2: people from which a second way out is needed (INTERIORS_GUIDE.md 1.2,
  // 1.3, 1.5, 1.6, 2); barAisle: the bartenders', between the bar and the back bar; stool: from one bar
  // hallRooms: a hall's clear width with rooms on both sides of it, and on one; stool's middle to the next; sets: between one table with its chairs and the next
  // m2served: the most floor to a seat (kitchen and all) where food is brought to the table; m2seat: anywhere else
  // served: the same where food is brought to the table: 18 in between chairs back to back, the servers'
  // and the walkers' ways being kept apart from that
  R.REGIONS = {
    us: { label: 'US', aisle: 0.9, behindSeat: 1.12, m2seat: 11, m2served: 5.5, barAisle: 0.9, stool: 0.62, sets: 0.75, served: 0.46, seat: [1.1, 1.9], m2each: 2, door: [0.9, 0.9], hall: [1.0, 1.2], hallFrom: 40, hallRooms: [1.2, 1.2], restroom: { needed: 'seating', size: [1.6, 1.9], rooms: [[0, 1, [3.1, 5.5]], [50, 2, [3.1, 5.5]], [100, 2, [7.5, 13]]] }, utility: 60, exits2: 50 },
    jp: { label: 'Japan', storeFrom: 25, aisle: 0.8, behindSeat: 0.6, m2seat: 11, m2served: 5, barAisle: 0.75, stool: 0.6, sets: 0.7, served: 0.42, seat: [1.3, 2.2], m2each: 2, door: [0.8, 0.7], hall: [0.9, 1.1], hallFrom: 50, hallRooms: [1.2, 1.1], restroom: { needed: null, out: true, size: [1.05, 1.45], rooms: [[0, 1, [1.6, 3]], [40, 2, [1.6, 3.2]]], odds: [[0, 0.35], [40, 0.7], [80, 1]] }, utility: null, exits2: 50 },
  };
  // the regional looks a place can be found in (js/interior-kinds.js K.LOOKS; tests/venue-maker.mjs
  // holds the two lists to each other), and each one's region
  R.LOOKS = {
    us: ['colonial', 'nautical', 'urban', 'vintage', 'suburban', 'farm', 'gulf', 'lodge', 'southwest', 'vegas', 'socal', 'tropical'],
    jp: ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'],
  };
  R.regionOf = (look) => (R.LOOKS.jp.includes(look) ? 'jp' : R.LOOKS.us.includes(look) ? 'us' : null);
  R.regionsOf = (def) => Object.keys(R.REGIONS).filter((r) => R.LOOKS[r].some((l) => (def.where || {})[l] > 0));

  // A place must differ from up to three others: one on each side and the nearest of its kind.
  R.MIN_LOOKS = 4;
  // The room a place gets today (js/interior-kinds.js K.roomBox): 20 x 18 m.
  R.MAX_ROOM = 360;
  // The share of a place's floor its areas may fill at the smallest size: the rest is ways through.
  R.FILL = 0.9;

  // ---- objects -----------------------------------------------------------------------------------
  // What a place is furnished with, by its job. from: where the catalog has it, by region: the family,
  // the slots that make it this object (fix) and the styles it may be in. No `from` for a region: not
  // built yet there.
  //   anchor: wall | back (a wall, staff's side) | middle | edge (at a counter or bar) | on (another
  //           object) | ceiling
  //   clear:  metres kept open before it (and behind, beside)
  //   who:    public | staff | both: who has to reach it
  //   joins:  the set it is one with: joined objects are one wood, one stone
  //   also:   (in from) styles only a mood that names them may use
  //   main:   one of the pieces a place is known by: at least R.MIN_LOOKS looks in each region
  const O = (R.OBJECTS = {
    'bar': { label: 'Bar', anchor: 'middle', clear: { front: 0.6, back: 'barAisle' }, who: 'both', joins: 'bar', main: true, from: { us: { family: 'bar', styles: ['tavern', 'pub', 'dive', 'saloon', 'supperclub', 'cantina', 'sports', 'modern'] }, jp: { family: 'bar', styles: ['counter', 'snack', 'modern', 'pub'] } } },
    'back bar': { label: 'Back bar', anchor: 'back', clear: { front: 'barAisle' }, who: 'staff', joins: 'bar', main: true, from: { us: { family: 'backbar', styles: ['tavern', 'saloon', 'cocktail', 'dive', 'sports', 'hotel'] }, jp: { family: 'backbar', styles: ['counter', 'snack', 'cocktail', 'hotel'] } } },
    'bar stool': { label: 'Bar stool', anchor: 'edge', clear: { back: 'behindSeat' }, who: 'public', main: true, from: { us: { family: 'chair', fix: { kind: ['stool'], height: ['bar'] }, styles: ['bar', 'swivel', 'workshop', 'square'] }, jp: { family: 'chair', fix: { kind: ['stool'], height: ['bar'] }, styles: ['counter', 'swivel', 'square', 'bar'] } } },
    'table': { label: 'Table', anchor: 'middle', clear: { front: 0.45 }, who: 'public', main: true, from: { us: { family: 'table', fix: { height: ['dining'] }, styles: ['diner', 'cafe', 'bistro', 'dining', 'restaurant', 'fastfood'], also: ['trattoria'] }, jp: { family: 'table', fix: { height: ['dining'] }, styles: ['izakaya', 'cafe', 'dining'], also: ['bistro', 'restaurant', 'trattoria', 'diner'] } } },
    'high table': { label: 'High table', anchor: 'middle', clear: { front: 0.45 }, who: 'public', from: { us: { family: 'table', fix: { height: ['bar'] }, styles: ['bar'] }, jp: { family: 'table', fix: { height: ['bar'] }, styles: ['bar'] } } },
    'chair': { label: 'Chair', anchor: 'middle', clear: { back: 0.45 }, who: 'public', main: true, from: { us: { family: 'chair', fix: { kind: ['side-chair', 'armchair'] }, styles: ['cafe', 'dining', 'diner', 'fastfood'] }, jp: { family: 'chair', fix: { kind: ['side-chair', 'armchair'] }, styles: ['cafe', 'dining', 'ramen'], also: ['diner'] } } },
    'booth': { label: 'Booth', anchor: 'wall', clear: { front: 0.9 }, who: 'public', main: true, from: { us: { family: 'booth', styles: ['diner', 'fastfood', 'cafe', 'pub', 'steakhouse'] }, jp: { family: 'booth', styles: ['izakaya', 'famires', 'cafe'], also: ['steakhouse', 'diner', 'pub'] } } },
    'sofa': { label: 'Sofa', anchor: 'wall', clear: { front: 0.45 }, who: 'public', main: true, from: { us: { family: 'lounge', fix: { kind: ['sofa', 'loveseat'] }, styles: ['lounge', 'lobby', 'lodge'] }, jp: { family: 'lounge', fix: { kind: ['sofa', 'loveseat'] }, styles: ['lounge', 'lobby'] } } },
    'club chair': { label: 'Club chair', anchor: 'middle', clear: { front: 0.45 }, who: 'public', from: { us: { family: 'lounge', fix: { kind: ['club'] }, styles: ['lounge', 'lobby', 'lodge'] }, jp: { family: 'lounge', fix: { kind: ['club'] }, styles: ['lounge', 'lobby'] } } },
    'low table': { label: 'Low table', anchor: 'middle', clear: { front: 0.4 }, who: 'public', from: { us: { family: 'table', fix: { height: ['coffee'] }, styles: ['lounge', 'snack'] }, jp: { family: 'table', fix: { height: ['coffee'] }, styles: ['snack', 'lounge'] } } },
    'host stand': { label: 'Host stand', anchor: 'middle', clear: { front: 0.9, back: 0.6 }, who: 'both', from: { us: { family: 'station', fix: { kind: ['host'] }, styles: ['restaurant', 'sportsbar'] }, jp: { family: 'station', fix: { kind: ['host'] }, styles: ['famires', 'restaurant'] } } },
    'server station': { label: 'Server station', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'station', fix: { kind: ['server'] }, styles: ['restaurant', 'diner', 'pub', 'cafe', 'sportsbar'] }, jp: { family: 'station', fix: { kind: ['server'] }, styles: ['famires', 'restaurant'] } } },
    'raw bar': { label: 'Raw bar', anchor: 'middle', clear: { front: 0.6, back: 'barAisle' }, who: 'both', main: true, from: { us: { family: 'market', styles: ['rawbar', 'rawtile', 'rawboards', 'rawmarble'] }, jp: { family: 'market', styles: ['rawbar', 'rawtile', 'rawboards', 'rawmarble'] } } },
    'waiting bench': { label: 'Waiting bench', anchor: 'wall', clear: { front: 0.6 }, who: 'public', from: { us: { family: 'lounge', fix: { kind: ['bench'] }, styles: ['lobby', 'diner'] }, jp: { family: 'lounge', fix: { kind: ['bench'] }, styles: ['lobby'] } } },
    'pool table': { label: 'Pool table', anchor: 'middle', clear: { front: 1.5, back: 1.5, side: 1.5 }, who: 'public', from: { us: { family: 'bargame', fix: { kind: ['pool'] }, styles: ['bar'] }, jp: { family: 'bargame', fix: { kind: ['pool'] }, styles: ['bar'] } } },
    'dartboard': { label: 'Dartboard', anchor: 'wall', clear: { front: 2.97 }, who: 'public', from: { us: { family: 'bargame', fix: { kind: ['darts', 'edarts'], look: ['cabinet', 'ring', 'league'] }, styles: ['bar'] }, jp: { family: 'bargame', fix: { kind: ['darts', 'edarts'], look: ['ring', 'slim'] }, styles: ['bar'] } } },
    'jukebox': { label: 'Jukebox', anchor: 'wall', clear: { front: 0.8 }, who: 'public', from: { us: { family: 'arcade', fix: { kind: ['jukebox', 'jukewall'] }, styles: ['bar', 'diner'] }, jp: { family: 'arcade', fix: { kind: ['jukebox', 'jukewall'], look: ['plain', 'bubbler', 'cd'] }, styles: ['bar'] } } },
    'pinball': { label: 'Pinball machine', anchor: 'wall', clear: { front: 0.8 }, who: 'public', from: { us: { family: 'arcade', fix: { kind: ['pinball'] }, styles: ['bar', 'arcade'] }, jp: { family: 'arcade', fix: { kind: ['pinball'] }, styles: ['arcade'] } } },
    'screen': { label: 'Screen', anchor: 'wall', clear: {}, who: 'public', from: { us: { family: 'screen', styles: ['sportsbar', 'pub'] }, jp: { family: 'screen', styles: ['snackbar'] } } },
    'cook line': { label: 'Range', anchor: 'back', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['range'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['range'] }, styles: ['noodle'] } } },
    'worktable': { label: 'Worktable', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['worktable'] }, styles: ['diner', 'cafe'] }, jp: { family: 'kitchen', fix: { kind: ['worktable'] }, styles: ['noodle'] } } },
    'dish sink': { label: 'Three-compartment sink', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['sink3'] }, styles: ['diner', 'bar'] }, jp: { family: 'kitchen', fix: { kind: ['sink3'] }, styles: ['noodle', 'bar'] } } },
    'hand sink': { label: 'Hand sink', anchor: 'wall', clear: { front: 0.6 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['handsink'] }, styles: ['diner', 'bar'] }, jp: { family: 'kitchen', fix: { kind: ['handsink'] }, styles: ['noodle', 'bar'] } } },
    'reach-in': { label: 'Reach-in refrigerator', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['reachin'] }, styles: ['diner', 'bar'] }, jp: { family: 'kitchen', fix: { kind: ['reachin'] }, styles: ['noodle', 'bar'] } } },
    'storage rack': { label: 'Storage rack', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'rack', fix: { kind: ['wire', 'boltless'] }, styles: ['stockroom', 'kitchen'] }, jp: { family: 'rack', fix: { kind: ['wire', 'boltless'] }, styles: ['stockroom', 'kitchen'] } } },
    // (a full kitchen's, js/venue-furnish.js fullKitchen)
    'charbroiler': { label: 'Charbroiler', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['charbroiler'], base: ['stand'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['charbroiler'], base: ['stand'] }, styles: ['diner'] } } },
    'fryer': { label: 'Fryer', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'equipment', fix: { kind: ['fryer'] }, styles: ['diner'] }, jp: { family: 'equipment', fix: { kind: ['fryer'] }, styles: ['diner'] } } },
    'griddle': { label: 'Griddle', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'equipment', fix: { kind: ['griddle'] }, styles: ['diner'] }, jp: { family: 'equipment', fix: { kind: ['griddle'] }, styles: ['diner'] } } },
    'trompo': { label: 'Trompo', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'equipment', fix: { kind: ['trompo'] }, styles: ['taqueria'] }, jp: { family: 'equipment', fix: { kind: ['trompo'] }, styles: ['taqueria'] } } },
    'deck oven': { label: 'Deck oven', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'equipment', fix: { kind: ['deck-oven'] }, styles: ['pizzeria'] }, jp: { family: 'equipment', fix: { kind: ['deck-oven'] }, styles: ['pizzeria'] } } },
    'convection oven': { label: 'Convection oven', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['convection'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['convection'] }, styles: ['diner'] } } },
    'stock pot': { label: 'Stock pot stove', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['stockpot'] }, styles: ['noodle'] }, jp: { family: 'kitchen', fix: { kind: ['stockpot'] }, styles: ['noodle'] } } },
    'wok range': { label: 'Wok range', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['wok'] }, styles: ['takeout'] }, jp: { family: 'kitchen', fix: { kind: ['wok'] }, styles: ['takeout'] } } },
    'rice cooker': { label: 'Rice cooker', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'equipment', fix: { kind: ['rice-cooker'] }, styles: ['ramen'] }, jp: { family: 'equipment', fix: { kind: ['rice-cooker'] }, styles: ['ramen'] } } },
    'prep refrigerator': { label: 'Prep refrigerator', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['prepfridge'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['prepfridge'] }, styles: ['diner'] } } },
    'dish machine': { label: 'Dish machine', anchor: 'wall', clear: { front: 0.7 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['dishmachine'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['dishmachine'] }, styles: ['diner'] } } },
    'soiled dish table': { label: 'Soiled dish table', anchor: 'wall', clear: { front: 0.7 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['dishtable'], side: ['soiled'], flow: ['ltr'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['dishtable'], side: ['soiled'], flow: ['ltr'] }, styles: ['diner'] } } },
    'clean dish table': { label: 'Clean dish table', anchor: 'wall', clear: { front: 0.7 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['dishtable'], side: ['clean'], flow: ['ltr'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['dishtable'], side: ['clean'], flow: ['ltr'] }, styles: ['diner'] } } },
    'overshelf': { label: 'Overshelf', anchor: 'wall', clear: { front: 0.1 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['overshelf'], shelves: ['single'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['overshelf'], shelves: ['single'] }, styles: ['diner'] } } },
    'ice maker': { label: 'Ice maker', anchor: 'wall', clear: { front: 0.7 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['icemaker'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['icemaker'] }, styles: ['diner'] } } },
    'walk-in': { label: 'Walk-in cooler', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['walkin'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['walkin'] }, styles: ['diner'] } } },
    'pan rack': { label: 'Pan rack', anchor: 'wall', clear: { front: 0.6 }, who: 'staff', from: { us: { family: 'kitchen', fix: { kind: ['panrack'] }, styles: ['diner'] }, jp: { family: 'kitchen', fix: { kind: ['panrack'] }, styles: ['diner'] } } },
    'bus station': { label: 'Bus station', anchor: 'wall', clear: { front: 0.7 }, who: 'staff', from: { us: { family: 'station', fix: { kind: ['bus'] }, styles: ['restaurant', 'diner'] }, jp: { family: 'station', fix: { kind: ['buscart'] }, styles: ['famires'] } } },
    'kegs': { label: 'Kegs', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'cellar', fix: { kind: ['kegs'] }, styles: ['bar'] }, jp: { family: 'cellar', fix: { kind: ['kegs'] }, styles: ['izakaya'] } } },
    'desk': { label: 'Desk', anchor: 'wall', clear: { front: 0.9 }, who: 'staff', from: { us: { family: 'office', fix: { kind: ['desk'] }, styles: ['office', 'store'] }, jp: { family: 'office', fix: { kind: ['desk'] }, styles: ['office', 'konbini'] } } },
    'mop sink': { label: 'Mop sink', anchor: 'wall', clear: { front: 0.6 }, who: 'staff', from: { us: { family: 'restroom', fix: { kind: ['mopsink'] }, styles: ['staff'] }, jp: { family: 'restroom', fix: { kind: ['mopsink'] }, styles: ['staff'] } } },
    'toilet': { label: 'Toilet', anchor: 'wall', clear: { front: 0.6 }, who: 'public', from: { us: { family: 'restroom', fix: { kind: ['toilet'] }, styles: ['diner', 'cafe'] }, jp: { family: 'restroom', fix: { kind: ['toilet'] }, styles: ['konbini', 'cafe'] } } },
    // (karaoke, clubs: js/furnish-party.js)
    'reception counter': { label: 'Reception counter', anchor: 'middle', clear: { front: 1.0, back: 'barAisle' }, who: 'both', main: true, from: { us: { family: 'counter', fix: { shape: ['straight'], goods: ['none'], front: ['plain', 'panelled', 'fluted', 'tile'], base: ['toe-kick'], leftEnd: ['finished'], rightEnd: ['finished'] }, styles: ['store', 'cafe', 'konbini'] }, jp: { family: 'counter', fix: { shape: ['straight'], goods: ['none'], front: ['plain', 'panelled', 'fluted', 'tile'], base: ['toe-kick'], leftEnd: ['finished'], rightEnd: ['finished'] }, styles: ['konbini', 'store', 'cafe'] } } },
    'karaoke machine': { label: 'Karaoke machine', anchor: 'wall', clear: { front: 0.6 }, who: 'public', from: { us: { family: 'showgear', fix: { kind: ['machine'] }, styles: ['room'] }, jp: { family: 'showgear', fix: { kind: ['machine'] }, styles: ['room', 'snack'] } } },
    'mic stand': { label: 'Microphone stand', anchor: 'on', clear: {}, who: 'public', from: { us: { family: 'showgear', fix: { kind: ['mic'] }, styles: ['stage'] }, jp: { family: 'showgear', fix: { kind: ['mic'] }, styles: ['stage'] } } },
    'stage': { label: 'Low stage', anchor: 'wall', clear: { front: 1.2 }, who: 'public', from: { us: { family: 'showgear', fix: { kind: ['deck'] }, styles: ['stage'] }, jp: { family: 'showgear', fix: { kind: ['deck'] }, styles: ['stage'] } } },
    'host desk': { label: "Karaoke host's desk", anchor: 'wall', clear: {}, who: 'staff', from: { us: { family: 'showgear', fix: { kind: ['host'] }, styles: ['stage'] }, jp: { family: 'showgear', fix: { kind: ['host'] }, styles: ['stage'] } } },
    'dj desk': { label: 'DJ desk', anchor: 'wall', clear: {}, who: 'staff', main: true, from: { us: { family: 'showgear', fix: { kind: ['dj'] }, styles: ['club', 'goth', 'loft'] }, jp: { family: 'showgear', fix: { kind: ['dj'] }, styles: ['club', 'goth', 'loft'] } } },
    'speaker stack': { label: 'Speaker stack', anchor: 'wall', clear: { front: 0.5 }, who: 'public', from: { us: { family: 'showgear', fix: { kind: ['speaker'] }, styles: ['stage', 'club', 'goth', 'loft'] }, jp: { family: 'showgear', fix: { kind: ['speaker'] }, styles: ['stage', 'club', 'goth', 'loft'] } } },
    'dance floor lights': { label: 'Dance floor lights', anchor: 'ceiling', clear: {}, who: 'public', from: { us: { family: 'partylight', fix: { kind: ['bar', 'head', 'cluster'] }, styles: ['club', 'goth', 'retro'] }, jp: { family: 'partylight', fix: { kind: ['bar', 'head', 'cluster'] }, styles: ['club', 'goth', 'retro'] } } },
    'party lights': { label: 'Party lights', anchor: 'ceiling', clear: {}, who: 'public', from: { us: { family: 'partylight', fix: { kind: ['cluster', 'tube'] }, styles: ['room', 'club', 'goth', 'retro'] }, jp: { family: 'partylight', fix: { kind: ['cluster', 'tube'] }, styles: ['room', 'club', 'goth', 'retro'] } } },
    'piano': { label: 'Piano', anchor: 'wall', clear: { front: 0.95 }, who: 'public', from: { us: { family: 'livinggoods', fix: { kind: ['piano'], finish: ['wood'] }, styles: ['colonial', 'midcentury'] }, jp: { family: 'livinggoods', fix: { kind: ['piano'], finish: ['wood'] }, styles: ['colonial', 'midcentury'] } } },
    'fireplace': { label: 'Fireplace', anchor: 'wall', clear: { front: 0.9 }, who: 'public', from: { us: { family: 'homehearth', styles: ['colonial', 'modern'] }, jp: { family: 'homehearth', styles: ['colonial', 'modern'] } } },
    'liquor cabinet': { label: 'Liquor cabinet', anchor: 'wall', clear: { front: 0.6 }, who: 'both', from: { us: { family: 'livinggoods', fix: { kind: ['liquor', 'barcart'] }, styles: ['colonial', 'midcentury'] }, jp: { family: 'livinggoods', fix: { kind: ['liquor', 'barcart'] }, styles: ['colonial', 'midcentury'] } } },
    'rug': { label: 'Rug', anchor: 'middle', clear: {}, who: 'public', from: { us: { family: 'homerug', fix: { kind: ['large', 'medium'], pattern: ['medallion', 'border', 'lattice'] }, styles: ['colonial', 'modern'] }, jp: { family: 'homerug', fix: { kind: ['large', 'medium'], pattern: ['medallion', 'border', 'lattice'] }, styles: ['colonial', 'modern'] } } },
    'disco ball': { label: 'Mirror ball', anchor: 'ceiling', clear: {}, who: 'public', from: { us: { family: 'partylight', fix: { kind: ['ball'] }, styles: ['retro', 'room'] }, jp: { family: 'partylight', fix: { kind: ['ball'] }, styles: ['retro', 'room'] } } },
    'banquette': { label: 'Banquette', anchor: 'wall', clear: { front: 0.45 }, who: 'public', main: true, from: { us: { family: 'banquette', styles: ['sing', 'club', 'snack', 'salon'], also: ['brasserie', 'bench', 'dining', 'family'] }, jp: { family: 'banquette', styles: ['sing', 'club', 'snack', 'salon'], also: ['brasserie', 'bench', 'dining', 'family'] } } },
    'lit floor': { label: 'Lit dance floor', anchor: 'middle', clear: {}, who: 'public', from: { us: { family: 'litfloor', styles: ['club', 'retro'] }, jp: { family: 'litfloor', styles: ['club', 'retro'] } } },
    'coat rail': { label: 'Coat rail', anchor: 'wall', clear: { front: 0.6 }, who: 'staff', from: { us: { family: 'apparel', fix: { kind: ['wall'], goods: ['clothes'], hang: ['single'] }, styles: ['outfitter', 'boutique'] }, jp: { family: 'apparel', fix: { kind: ['wall'], goods: ['clothes'], hang: ['single'] }, styles: ['outfitter', 'boutique'] } } },
    'drink machine': { label: 'Drink machine', anchor: 'wall', clear: { front: 0.8 }, who: 'public', from: { us: { family: 'station', fix: { kind: ['drinkbar'] }, styles: ['drinkbar'] }, jp: { family: 'station', fix: { kind: ['drinkbar'] }, styles: ['drinkbar'] } } },
    'washbasin': { label: 'Washbasin', anchor: 'wall', clear: { front: 0.6 }, who: 'public', from: { us: { family: 'restroom', fix: { kind: ['lavatory'] }, styles: ['diner', 'cafe'] }, jp: { family: 'restroom', fix: { kind: ['lavatory'] }, styles: ['konbini', 'cafe'] } } },
  });

  // ---- areas -------------------------------------------------------------------------------------
  // m2: [least, most] by region: under the least it doesn't work, past the most it is empty floor.
  // at: front | back | side | any; next: must adjoin one of these; apart: no door between them; walled:
  // a room of its own; who: public | staff; needs: objects it can't be without; may: ones it can have;
  // layouts: two at least; seats: people sit there; auto: added by the region, never by a type of place
  // short: its narrowest side by region, clear of walls; share: of the whole floor (a walled room), or
  // its weight among the open areas sharing what is left
  // lies: a small area laid on another (an inset): on: the kinds it lies on; w, d: [least, most] along and
  //   out from its wall by region, growing to the most at grow m2; clear: open floor kept before it;
  //   inner: never by the front; by: beside that inset, where there is one
  // rooms: its rooms stand along halls, as many as fit (js/venue-carve.js suites): the sizes there are,
  //   [least, most, share of the rooms], and how deep a row of them is
  // open: floor meant to stay empty (js/venue-check.js bare); only: the regions it is found in
  // (the least and most sizes worked out from INTERIORS_GUIDE.md's clearances; the most are judgment)
  R.AREAS = {
    entry: { label: 'Entry', m2: { us: [1.5, 12], jp: [0.8, 8] }, at: 'front', who: 'public', needs: [], may: [], layouts: ['open', 'mat and stand'], auto: true },
    // (door: beside the front door, along the front wall; the bench to wait on is part of it)
    hostess: { label: 'Host stand', short: { us: 1.4, jp: 1.2 }, m2: { us: [2, 9], jp: [1.5, 6] }, at: 'front', who: 'public', needs: ['host stand'], may: ['waiting bench'], layouts: ['beside the door', 'facing the door'], lies: { on: ['dining', 'booths', 'banquettes', 'tables', 'lounge', 'waiting', 'raw bar', 'bar'], w: { us: [1.5, 2.7], jp: [1.3, 2.2] }, d: { us: [1.5, 1.9], jp: [1.3, 1.6] }, grow: 260, clear: 0, door: true } },
    waiting: { label: 'Waiting area', short: { us: 1.4, jp: 1.1 }, share: 0.05, m2: { us: [3, 16], jp: [1.5, 10] }, at: 'front', next: ['entry', 'hostess', 'front desk'], who: 'public', seats: true, needs: ['waiting bench'], may: ['club chair', 'low table'], layouts: ['along the wall', 'facing rows'] },
    bar: { label: 'Bar', short: { us: 3.1, jp: 2.3 }, share: 0.36, m2: { us: [12, 75], jp: [7, 40] }, at: 'side', next: ['storage', 'hall', 'kitchen', 'dining', 'tables', 'lounge', 'dance floor', 'front desk', 'booths', 'banquettes', 'raw bar', 'hostess', 'waiting'], who: 'public', seats: true, needs: ['bar', 'back bar', 'bar stool'], may: ['screen'], layouts: ['straight', 'L', 'U', 'square'] },
    dining: { label: 'Dining area', short: { us: 2.4, jp: 1.8 }, share: 0.42, m2: { us: [8, 150], jp: [5, 100] }, at: 'any', who: 'public', seats: true, needs: ['table', 'chair'], may: ['booth', 'high table', 'screen'], layouts: ['rows', 'booths on the wall', 'staggered'] },
    // restaurants
    booths: { label: 'Booths', short: { us: 1.9, jp: 1.7 }, share: 0.3, m2: { us: [9, 110], jp: [6, 70] }, at: 'any', who: 'public', seats: true, needs: ['booth'], may: ['screen'], layouts: ['along the walls', 'back to back'] },
    banquettes: { label: 'Banquettes', short: { us: 2.2, jp: 1.9 }, share: 0.3, m2: { us: [9, 80], jp: [6, 45] }, at: 'side', who: 'public', seats: true, needs: ['banquette', 'table', 'chair'], may: [], layouts: ['one wall', 'round the corner'] },
    'private room': { label: 'Private room', short: { us: 3.1, jp: 2.5 }, share: 0.1, m2: { us: [14, 46], jp: [8, 26] }, at: 'any', next: ['dining', 'booths', 'banquettes', 'bar', 'lounge', 'hall'], walled: true, who: 'public', seats: true, needs: ['table', 'chair'], may: ['fireplace', 'liquor cabinet'], layouts: ['one long table', 'separate tables'] },
    'raw bar': { label: 'Raw bar', short: { us: 2.9, jp: 2.2 }, share: 0.15, m2: { us: [10, 40], jp: [6, 22] }, at: 'side', next: ['kitchen', 'dining', 'booths', 'bar', 'hostess'], who: 'public', seats: true, needs: ['raw bar', 'bar stool'], may: [], layouts: ['at the side', 'at the back'] },
    'server station': { label: 'Server station', short: { us: 0.5, jp: 0.5 }, m2: { us: [0.7, 1.8], jp: [0.5, 1.3] }, at: 'any', who: 'staff', needs: ['server station'], may: [], layouts: ['one wall', 'corner'], lies: { on: ['dining', 'booths', 'banquettes'], w: { us: [1.3, 2.4], jp: [1.0, 1.8] }, d: { us: [0.65, 0.7], jp: [0.6, 0.65] }, grow: 260, clear: 0.9, inner: true } },
    // (tables to sit and drink at, no food)
    tables: { label: 'Tables', short: { us: 2.4, jp: 1.8 }, share: 0.42, m2: { us: [8, 150], jp: [5, 100] }, at: 'any', who: 'public', seats: true, needs: ['table', 'chair'], may: ['booth', 'high table', 'screen'], layouts: ['rows', 'booths on the wall', 'staggered', 'high tables'] },
    lounge: { label: 'Lounge', short: { us: 2.6, jp: 2.2 }, share: 0.2, m2: { us: [9, 70], jp: [6, 40] }, at: 'any', who: 'public', seats: true, needs: ['sofa', 'low table'], may: ['club chair'], layouts: ['groups', 'along the wall', 'corner'] },
    games: { label: 'Games', short: { us: 2.7, jp: 2.3 }, share: 0.18, m2: { us: [8, 60], jp: [6, 30] }, at: 'any', who: 'public', needs: [], may: ['pool table', 'dartboard', 'pinball', 'jukebox'], layouts: ['table in the middle', 'along the wall'] },
    kitchen: { label: 'Kitchen', short: { us: 2.5, jp: 1.7 }, share: 0.16, m2: { us: [10, 110], jp: [4, 80] }, at: 'back', next: ['dining', 'bar', 'hall', 'booths', 'banquettes', 'raw bar'], apart: ['restroom'], walled: true, who: 'staff', needs: ['cook line', 'worktable', 'dish sink', 'hand sink', 'reach-in'], may: ['storage rack'], layouts: ['galley', 'one wall', 'L'] },
    storage: { label: 'Storage', short: { us: 1.5, jp: 1.0 }, share: 0.07, m2: { us: [3, 30], jp: [1.5, 16] }, at: 'back', next: ['hall', 'kitchen', 'bar', 'dining', 'tables', 'lounge', 'dance floor', 'booths', 'banquettes', 'raw bar'], apart: ['restroom'], walled: true, who: 'staff', needs: ['storage rack'], may: ['kegs', 'reach-in'], layouts: ['one wall', 'both walls'] },
    office: { label: 'Office', short: { us: 1.7, jp: 1.4 }, share: 0.04, m2: { us: [4, 14], jp: [2.5, 9] }, at: 'back', next: ['hall', 'storage', 'kitchen'], walled: true, who: 'staff', needs: ['desk'], may: [], layouts: ['desk to the wall', 'desk to the door'] },
    utility: { label: 'Utility closet', short: { us: 1.2, jp: 1.0 }, long: { us: 1.8 }, share: 0.018, m2: { us: [1.8, 6], jp: [1.2, 4] }, at: 'back', next: ['hall', 'storage', 'kitchen'], walled: true, who: 'staff', needs: ['mop sink'], may: [], layouts: ['one wall', 'corner'], auto: true },
    hall: { label: 'Back hall', short: { us: 1.0, jp: 0.9 }, m2: { us: [2.5, 18], jp: [1.5, 10] }, at: 'back', walled: true, who: 'public', needs: [], may: [], layouts: ['straight', 'L'], auto: true },
    restroom: { label: 'Restroom', short: { us: 1.6, jp: 1.09 }, m2: { us: [3, 30], jp: [1.5, 14] }, at: 'back', next: ['hall', 'dining', 'tables', 'lounge', 'games', 'waiting', 'bar', 'dance floor', 'booths', 'banquettes'], apart: ['kitchen', 'storage'], walled: true, who: 'public', needs: ['toilet', 'washbasin'], may: [], layouts: ['side by side', 'facing'], auto: true },
    // karaoke with rooms
    'front desk': { label: 'Front desk', short: { us: 2.4, jp: 1.96 }, share: 0.1, m2: { us: [8, 46], jp: [6, 30] }, at: 'front', who: 'public', needs: ['reception counter'], may: ['waiting bench', 'screen'], layouts: ['facing the door', 'at the side'] },
    'singing room': { label: 'Singing room', short: { us: 2.1, jp: 1.6 }, share: 0.6, m2: { us: [7, 40], jp: [3.8, 28] }, at: 'any', next: ['hall', 'front desk', 'waiting'], walled: true, who: 'public', seats: true, needs: ['banquette', 'low table', 'karaoke machine', 'screen'], may: ['party lights'], layouts: ['U', 'L', 'facing', 'one side'],
      rooms: { us: { small: [7, 11, 0.45], medium: [11, 17, 0.35], party: [17, 40, 0.2] }, jp: { small: [3.8, 6.5, 0.55], medium: [6.5, 11, 0.32], party: [11, 28, 0.13] } }, deep: { us: [2.3, 4.6], jp: [1.6, 3.8] } },
    'drink station': { label: 'Drinks', short: { us: 0.8, jp: 0.7 }, m2: { us: [1.2, 3.5], jp: [0.8, 2.8] }, at: 'any', who: 'public', needs: ['drink machine'], may: [], layouts: ['one wall', 'corner'], lies: { on: ['waiting', 'front desk', 'dining', 'booths'], w: { us: [1.4, 2.8], jp: [1.1, 2.4] }, d: { us: [0.85, 0.9], jp: [0.75, 0.8] }, grow: 260, clear: 0.8 } },
    // karaoke at a bar
    stage: { label: 'Stage', short: { us: 1.2, jp: 0.9 }, m2: { us: [2.4, 13], jp: [1, 6.5] }, at: 'any', who: 'public', needs: ['mic stand', 'screen', 'speaker stack'], may: ['stage', 'party lights'], layouts: ['middle of the wall', 'in the corner'], lies: { on: ['tables', 'dining', 'lounge', 'bar'], w: { us: [2.0, 4.6], jp: [1.1, 3.2] }, d: { us: [1.3, 2.4], jp: [0.95, 1.8] }, grow: 180, clear: 1.6, inner: true } },
    'host corner': { label: 'Host', only: ['us'], short: { us: 1.1, jp: 1.0 }, m2: { us: [1.4, 3.6], jp: [1.1, 2.4] }, at: 'any', who: 'public', needs: ['host desk'], may: [], layouts: ['beside the stage', 'across from it'], lies: { on: ['tables', 'dining', 'lounge', 'bar'], w: { us: [1.3, 1.9], jp: [1.1, 1.5] }, d: { us: [1.2, 1.5], jp: [1.0, 1.2] }, grow: 180, clear: 0.7, inner: true, by: 'stage' } },
    // clubs
    'dance floor': { label: 'Dance floor', short: { us: 3.4, jp: 2.8 }, share: 0.42, m2: { us: [14, 110], jp: [9, 70] }, at: 'side', next: ['bar', 'tables', 'lounge', 'vip'], who: 'public', open: true, needs: ['speaker stack', 'dance floor lights'], may: ['disco ball', 'lit floor'], layouts: ['round the DJ', 'along the DJ'] },
    'dj booth': { label: 'DJ', short: { us: 1.4, jp: 1.2 }, m2: { us: [2.8, 9], jp: [2, 6] }, at: 'any', who: 'public', needs: ['dj desk'], may: [], layouts: ['middle of the wall', 'in the corner'], lies: { on: ['dance floor'], w: { us: [2.2, 4.2], jp: [1.8, 3.2] }, d: { us: [1.5, 2.0], jp: [1.3, 1.6] }, grow: 260, clear: 1.6, inner: true, each: true } },
    'coat check': { label: 'Coat check', short: { us: 1.7, jp: 1.5 }, share: 0.035, m2: { us: [4, 14], jp: [3, 9] }, at: 'front', who: 'public', needs: ['reception counter', 'coat rail'], may: [], layouts: ['beside the door', 'facing the door'] },
    vip: { label: 'VIP', short: { us: 2.6, jp: 2.2 }, share: 0.16, m2: { us: [14, 70], jp: [9, 45] }, at: 'any', next: ['dance floor', 'bar', 'lounge', 'tables'], who: 'public', seats: true, needs: ['banquette', 'low table'], may: ['club chair'], layouts: ['booths in a row', 'booths round the edge'] },
  };

  // what a place's style may ask for
  R.STYLE = {
    light: ['dim', 'warm', 'bright'],
    floor: ['tile', 'checker', 'hex', 'penny', 'quarry', 'marble', 'terrazzo', 'wood-strip', 'parquet', 'vct', 'sheet-vinyl', 'carpet', 'carpet-tile', 'carpet-loud', 'polished-concrete', 'sealed-concrete', 'tatami'],
    wood: ['natural', 'honey', 'walnut', 'espresso', 'ebony', 'maple', 'cherry', 'hinoki', 'whiteoak'],
  };

  // ---- moods -------------------------------------------------------------------------------------
  // Styles that belong together: a place rolls one, and each object takes its style from it (one the
  // mood does not name, or whose styles there the type of place can't use: any of its own). wall: the
  // paint; low: a wainscot under it, by its chance; floor, wood: narrowed to these where the type's own
  // lists allow; lamp: over the bar and the tables; decor: what hangs on the walls [style, kinds]
  // the largest square of open floor a finished place may leave: past it a table and its stools would fit
  R.BARE = 3.4;
  R.BARE_SERVED = 2.9; // (where food is brought to the table: no gap a table for two would go in)
  // under this many m2 a place may lie as the one next door does: a slot 3.2 m wide has two ways to hold a
  // bar at all. Its mood, its finishes and its furniture still differ
  R.ONEWAY = 25;
  // from this many m2 a place's main piece stands somewhere else than its neighbor's: this share
  // of the floor away, or turned another way (smaller, there are too few places for it)
  R.SPOTFROM = 45; R.SPOT = 0.15;
  // where rooms stand along halls: they take this share of the whole floor or more
  R.ROOMSHARE = 0.3;
  R.MOODS = {
    us: {
      tavern: { objects: { 'bar': ['tavern', 'saloon'], 'back bar': ['tavern', 'saloon'], 'bar stool': ['bar', 'swivel'], 'table': ['dining', 'restaurant'], 'chair': ['dining'], 'booth': ['pub'], 'sofa': ['lodge', 'lounge'], 'club chair': ['lounge'] }, wall: [0x5a3a2a, 0x3a2a22, 0x4a4230, 0xc8b89a], low: 0.7, floor: ['wood-strip', 'parquet'], wood: ['walnut', 'cherry', 'honey'], lamp: ['pendant', ['brass', 'black']], decor: ['tavern', ['head', 'frame', 'clock']] },
      pub: { objects: { 'bar': ['pub', 'tavern'], 'back bar': ['tavern', 'hotel'], 'bar stool': ['bar', 'square'], 'table': ['dining', 'bistro'], 'chair': ['dining', 'cafe'], 'booth': ['pub', 'steakhouse'], 'sofa': ['lounge'], 'club chair': ['lounge'] }, wall: [0x2e3a2e, 0x5a2420, 0x24303e, 0xb9a988], low: 0.9, floor: ['wood-strip', 'parquet', 'checker'], wood: ['walnut', 'espresso', 'cherry'], lamp: ['pendant', ['brass']], decor: ['tavern', ['frame', 'menuboard', 'clock']] },
      dive: { objects: { 'bar': ['dive', 'cantina'], 'back bar': ['dive'], 'bar stool': ['swivel', 'bar', 'workshop'], 'table': ['diner', 'cafe'], 'chair': ['diner', 'cafe'], 'booth': ['diner', 'pub'] }, wall: [0x3a2a22, 0x4a2024, 0x2a3440, 0x6a5a48], low: 0.5, floor: ['checker', 'sealed-concrete', 'vct'], wood: ['espresso', 'honey', 'walnut'], lamp: ['pendant', ['black', 'green']], decor: ['tavern', ['neon', 'frame', 'menuboard']] },
      supper: { objects: { 'bar': ['supperclub'], 'back bar': ['cocktail', 'hotel'], 'bar stool': ['swivel', 'square'], 'table': ['bistro', 'restaurant'], 'chair': ['dining'], 'booth': ['steakhouse'], 'sofa': ['lounge'], 'club chair': ['lounge'] }, wall: [0x20303a, 0x3a1e2a, 0x1f3530, 0x2a2430], low: 0.3, floor: ['parquet', 'marble', 'carpet', 'wood-strip'], wood: ['walnut', 'ebony', 'cherry'], lamp: ['pendant', ['brass']], decor: ['lounge', ['frame']] },
      sports: { objects: { 'bar': ['sports', 'tavern'], 'back bar': ['sports'], 'bar stool': ['bar', 'workshop', 'swivel'], 'table': ['restaurant', 'dining'], 'chair': ['cafe', 'dining'], 'booth': ['pub', 'fastfood'] }, wall: [0x2b3440, 0x5a2a24, 0x3a3e42, 0xb8b0a0], low: 0.4, floor: ['sealed-concrete', 'wood-strip', 'checker'], wood: ['honey', 'espresso', 'walnut'], lamp: ['pendant', ['black']], decor: ['sportsbar', ['tv', 'neon', 'menuboard']] },
      modern: { objects: { 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['workshop', 'square'], 'table': ['cafe', 'restaurant'], 'chair': ['cafe'], 'booth': ['cafe'], 'sofa': ['lounge', 'lobby'], 'club chair': ['lobby', 'lounge'] }, wall: [0xe2ddd2, 0x3b4238, 0xa8a49a, 0x8a4a34], low: 0, floor: ['sealed-concrete', 'polished-concrete', 'wood-strip'], wood: ['honey', 'whiteoak', 'walnut', 'ebony'], lamp: ['pendant', ['black', 'white']], decor: ['cafe', ['frame', 'menuboard']] },
    },
    jp: {
      wa: { objects: { 'bar': ['counter'], 'back bar': ['counter'], 'bar stool': ['counter'], 'table': ['izakaya', 'dining'], 'chair': ['dining'], 'booth': ['izakaya'], 'sofa': ['lounge'], 'low table': ['lounge'] }, wall: [0xe6dcc4, 0xd8c8a4, 0xb8a888, 0x6a5a44], low: 0.4, floor: ['wood-strip', 'sealed-concrete'], wood: ['hinoki', 'honey', 'natural', 'whiteoak'], lamp: ['lantern', ['white']], decor: ['izakaya', ['menuboard', 'frame']] },
      snack: { objects: { 'bar': ['snack'], 'back bar': ['snack'], 'bar stool': ['swivel', 'square'], 'table': ['cafe'], 'chair': ['cafe', 'dining'], 'booth': ['famires', 'cafe'], 'sofa': ['lounge'], 'low table': ['snack'] }, wall: [0x5a2430, 0x3a2a3e, 0x7a5a48, 0xc8a890], low: 0.4, floor: ['carpet', 'parquet', 'checker'], wood: ['walnut', 'cherry', 'espresso'], lamp: ['pendant', ['brass']], decor: ['izakaya', ['frame']] },
      shot: { objects: { 'bar': ['modern', 'pub'], 'back bar': ['cocktail', 'hotel'], 'bar stool': ['bar', 'swivel', 'square'], 'table': ['cafe', 'dining'], 'chair': ['cafe', 'dining'], 'booth': ['cafe'], 'sofa': ['lounge', 'lobby'] }, wall: [0x24282e, 0x3a2a22, 0x1f2f2c, 0x4a4640], low: 0.3, floor: ['wood-strip', 'sealed-concrete', 'parquet'], wood: ['walnut', 'ebony', 'espresso'], lamp: ['pendant', ['black', 'brass']], decor: ['cafe', ['frame']] },
      pub: { objects: { 'bar': ['pub'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['bar'], 'table': ['dining', 'cafe'], 'chair': ['dining'], 'booth': ['cafe'], 'sofa': ['lounge'] }, wall: [0x2e3a2e, 0x5a2420, 0x4a3a2a, 0xb9a988], low: 0.9, floor: ['wood-strip', 'parquet', 'checker'], wood: ['walnut', 'cherry'], lamp: ['pendant', ['brass']], decor: ['cafe', ['frame', 'menuboard']] },
    },
  };

  // Sets of moods, by the kind of place (a definition's `moods`; none named: the bar's). More a mood may
  // have: gel, the colors its party lights come in; dark, a dark ceiling; rooms, the walls of its private
  // rooms, each unlike the last; fix, slots its objects keep to; tint, stains, mats, carpet: the shades its
  // concrete, its boards, its patterned floors and its carpets come in; dance, the dance floor's own; glow, the odds of a lit dance floor; lights, the plain lamps' share
  const DARKTOP = { 'table': { top: ['wood', 'granite'] }, 'high table': { top: ['wood', 'granite'] }, 'low table': { top: ['wood', 'lacquer'] }, 'reception counter': { front: ['plain', 'panelled'], top: ['granite', 'laminate', 'butcher-block'] } };
  const clubCommon = { low: 0, dark: true, lights: 0.5, fix: DARKTOP, stone: [0x2a2a2c, 0x3a3836], tint: [0x3a3a3e, 0x2e2c30, 0x4a4644], stains: ['ebony', 'espresso', 'walnut'], mats: { checker: [0], vct: [0], marble: [1] } };
  const CLUBS = {
    goth: Object.assign({}, clubCommon, { objects: { 'bar': ['saloon', 'tavern', 'pub'], 'back bar': ['tavern', 'saloon'], 'bar stool': ['bar', 'swivel'], 'chair': ['dining'], 'table': ['bistro', 'dining'], 'booth': ['steakhouse', 'pub'], 'banquette': ['snack', 'salon'], 'dj desk': ['goth'], 'speaker stack': ['goth'], 'dance floor lights': ['goth'], 'party lights': ['goth'] }, wall: [0x1c1418, 0x3a1420, 0x241a2e, 0x18181c], floor: ['checker', 'parquet', 'sealed-concrete'], wood: ['ebony', 'espresso'], lamp: ['pendant', ['black']], decor: ['tavern', ['frame', 'neon', 'frame', 'clock']], gel: ['violet', 'red', 'blue'], glow: 0.15, dance: ['marble', 'parquet'] }),
    dance: Object.assign({}, clubCommon, { objects: { 'bar': ['modern'], 'back bar': ['cocktail', 'sports'], 'bar stool': ['square', 'swivel'], 'chair': ['cafe'], 'table': ['cafe', 'restaurant'], 'banquette': ['club'], 'dj desk': ['club'], 'speaker stack': ['club'], 'dance floor lights': ['club'], 'party lights': ['club'] }, wall: [0x15151c, 0x1c1c3a, 0x2a1236, 0x0f2430], floor: ['polished-concrete', 'vct', 'sealed-concrete'], wood: ['ebony', 'espresso'], lamp: ['pendant', ['black', 'white']], decor: ['sportsbar', ['neon', 'neon', 'tv']], gel: ['magenta', 'cyan', 'blue', 'violet'], glow: 0.6, dance: ['parquet', 'vct'] }),
    retro: Object.assign({}, clubCommon, { objects: { 'bar': ['supperclub', 'cantina'], 'back bar': ['cocktail', 'dive'], 'bar stool': ['swivel'], 'chair': ['diner'], 'table': ['diner'], 'banquette': ['sing', 'snack'], 'dj desk': ['club', 'loft'], 'speaker stack': ['loft'], 'dance floor lights': ['retro'], 'party lights': ['retro'], 'lit floor': ['retro'] }, wall: [0x5a2a1a, 0x4a1a3a, 0x6a4a1a, 0x1a4040], floor: ['checker', 'terrazzo', 'parquet'], wood: ['walnut', 'cherry'], lamp: ['pendant', ['brass']], decor: ['tavern', ['neon', 'frame', 'clock']], gel: ['amber', 'magenta', 'red', 'cyan'], glow: 0.8, dance: ['parquet', 'checker'], stains: ['honey', 'walnut', 'cherry'] }),
    sleek: Object.assign({}, clubCommon, { objects: { 'bar': ['modern', 'supperclub'], 'back bar': ['cocktail', 'hotel'], 'bar stool': ['square', 'swivel'], 'chair': ['cafe', 'dining'], 'table': ['restaurant', 'bistro'], 'booth': ['steakhouse', 'cafe'], 'banquette': ['salon', 'club'], 'dj desk': ['club'], 'speaker stack': ['club'], 'dance floor lights': ['club'], 'party lights': ['club'] }, wall: [0x24242a, 0x2e2a28, 0x1a2a2e, 0x3a342e], floor: ['polished-concrete', 'terrazzo', 'parquet'], wood: ['ebony', 'walnut'], lamp: ['pendant', ['brass', 'black']], decor: ['lounge', ['frame', 'neon']], gel: ['blue', 'violet', 'magenta', 'cyan'], glow: 0.35, dance: ['marble', 'parquet'] }),
    grungy: Object.assign({}, clubCommon, { objects: { 'bar': ['dive', 'cantina'], 'back bar': ['dive'], 'bar stool': ['workshop', 'bar'], 'chair': ['diner', 'fastfood'], 'table': ['diner', 'cafe'], 'banquette': ['sing'], 'dj desk': ['loft'], 'speaker stack': ['loft'], 'dance floor lights': ['retro', 'club'], 'party lights': ['room'] }, wall: [0x3a2a26, 0x2a3034, 0x3c2826, 0x33302a], floor: ['sealed-concrete', 'checker', 'vct'], wood: ['espresso', 'walnut'], lamp: ['pendant', ['black', 'green']], decor: ['tavern', ['neon', 'menuboard', 'frame']], gel: ['red', 'amber', 'blue'], glow: 0, dance: ['parquet', 'vct'], mats: { checker: [0], vct: [0], marble: [1] } }),
  };
  // (the same moods with what each region has)
  const jpOf = (set, swap) => Object.fromEntries(Object.entries(set).map(([m, q]) => [m, Object.assign({}, q, { objects: Object.assign({}, q.objects, swap[m]) })]));
  const SING = (o) => Object.assign({ low: 0, dark: true, lights: 2.1, glow: 0, carpet: [0x3a2a4a, 0x4a1e2e, 0x22304a, 0x2a2a30] }, (o.dark === false ? {} : { fix: DARKTOP, tint: [0x4a4a50, 0x3e3c42, 0x5a5650], mats: { checker: [0], vct: [0], marble: [1] } }), o);
  // (rich: joinery on the walls: wood, black or marble to `panel` m, a rail with a metal line, a cornice; paper, stripes
  // that wide over it; frames, moldings over it; cover, the shades its seats come in; fixture, its lamps)
  const LUX = (o) => { const q = Object.assign({ low: 1, rich: true, dark: true, lights: 1.45, lamp: ['pendant', ['brass']], decor: ['lounge', ['frame', 'mirror', 'frame']], stone: null, fixture: { kinds: ['chandelier', 'pendant'], finish: ['brass'] }, fix: Object.assign({ 'bar': { front: ['panelled', 'tufted', 'slats', 'boards'], top: ['marble', 'wood'] }, 'sofa': { cover: ['velvet', 'leather'], legs: ['taper', 'bun', 'metal'] }, 'club chair': { cover: ['velvet', 'leather'], legs: ['taper', 'bun', 'metal'] }, 'chair': { cover: ['leather', 'fabric'], seat: ['padded-square', 'padded-round'] }, 'bar stool': { cover: ['leather', 'fabric'], seat: ['padded-square', 'padded-round'] }, 'booth': { back: ['button', 'channel'], cover: ['leather'] }, 'table': { top: ['marble', 'wood', 'tablecloth'] }, 'low table': { top: ['marble', 'glass', 'wood'] }, 'high table': { top: ['marble', 'wood'] } }) }, o); if (o.darkwood) for (const k of ['bar stool', 'chair']) q.fix[k] = Object.assign({ frame: ['wood'] }, q.fix[k]); return q; };
  // ---- restaurants' moods --------------------------------------------------------------------------
  // cover: the shades its seats come in (the soft ones the first rolled, the chairs and stools the next);
  // dado: a wainscot of another color or a tile than the bar's wood: [{color, mat}], to `panel` m
  const DINE = (o) => Object.assign({ low: 0.4, lights: 1.35, lamp: ['pendant', ['brass', 'black']], decor: ['lounge', ['frame', 'mirror', 'frame', 'clock']], stains: ['honey', 'natural', 'walnut'], tint: [0xa89c8c, 0x8f867a, 0xb8ae9e] }, o);
  const TILED = (cols, panel = 1.1) => ({ dado: cols, panel, low: 1 });
  // the same moods in Japan: what the catalog has there of each object's styles, the bars its own
  const jpDine = (set, swap = {}) => Object.fromEntries(Object.entries(set).map(([m, q]) => {
    const objects = Object.assign({}, q.objects, { 'bar': ['pub', 'modern'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['bar', 'square'] }, swap[m]);
    for (const o in objects) { const f = O[o].from.jp, l = objects[o].filter((s) => [...f.styles, ...(f.also || [])].includes(s)); if (l.length) objects[o] = l; else delete objects[o]; }
    return [m, Object.assign({}, q, { objects })];
  }));
  const BOTH = (us, swap) => ({ us, jp: jpDine(us, swap) });
  const CLOTH = { 'table': { top: ['tablecloth'], edge: ['square'], base: ['legs'] } }, WOODTOP = { 'table': { top: ['wood'] } };
  const DINING = {
    family: BOTH({
      diner: DINE({ lights: 1.6, objects: { 'booth': ['diner', 'fastfood'], 'table': ['diner'], 'chair': ['diner'], 'banquette': ['family'], 'host stand': ['restaurant'] }, wall: [0xf0e4cc, 0xdce4dc, 0xe8d8c0, 0xd8e0e4], ...TILED([0x8a2a26, 0x2a5a58, 0x3a4a6a], 0.95), low: 0.7, cover: [0x9a2a28, 0x24605e, 0x2e4a78, 0xc87a2a], floor: ['vct', 'tile'], wood: ['honey', 'maple'], lamp: ['pendant', ['white', 'red']], decor: ['diner', ['clock', 'frame', 'neon', 'frame']] }),
      harvest: DINE({ lights: 1.5, objects: { 'booth': ['cafe', 'pub'], 'table': ['dining'], 'chair': ['dining'], 'banquette': ['family'] }, wall: [0xe0c898, 0xd8b888, 0xc8d0b0, 0xe8dcc0], low: 0.9, cover: [0x6a3a24, 0x4a5a34, 0x7a2e28, 0x3a4a5a], floor: ['carpet-tile', 'wood-strip'], wood: ['honey', 'cherry'], decor: ['lodge', ['frame', 'clock', 'frame']] }),
      garden: DINE({ lights: 1.6, objects: { 'booth': ['cafe'], 'table': ['cafe', 'dining'], 'chair': ['cafe'], 'banquette': ['bench', 'family'] }, wall: [0xe8ece0, 0xc8d8c4, 0xe4dcc8, 0xb8ccc8], low: 0.3, cover: [0x4a7a5a, 0xb86a3a, 0x3a6a7a, 0xc8a050], floor: ['wood-strip', 'tile'], wood: ['maple', 'natural', 'honey'], lamp: ['pendant', ['white']], decor: ['cafe', ['frame', 'menuboard', 'frame']] }),
      homestead: DINE({ lights: 1.5, objects: { 'booth': ['pub', 'cafe'], 'table': ['dining', 'restaurant'], 'chair': ['dining'], 'banquette': ['family'] }, wall: [0xd4c0a0, 0x9a3a2e, 0x4a6070, 0xe8dcc4], low: 0.8, cover: [0x5a2a20, 0x2e4458, 0x4a4a30], floor: ['wood-strip', 'carpet-tile'], wood: ['honey', 'natural', 'cherry'], decor: ['lodge', ['frame', 'frame', 'clock']] }),
    }, { diner: { 'booth': ['famires', 'diner'] }, harvest: { 'booth': ['famires', 'cafe'] }, garden: { 'booth': ['cafe', 'famires'] }, homestead: { 'booth': ['famires', 'cafe'], 'table': ['dining'] } }),
    steak: BOTH({
      chophouse: LUX({ lights: 1.8, objects: { 'booth': ['steakhouse'], 'table': ['restaurant'], 'chair': ['dining'], 'banquette': ['brasserie'], 'bar': ['pub', 'supperclub'], 'back bar': ['hotel'], 'bar stool': ['bar', 'square'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'fireplace': ['colonial'], 'liquor cabinet': ['colonial'], 'piano': ['colonial'] }, wall: [0x4a2226, 0x2a3a30, 0x3a2c24, 0x28324a], panel: 1.3, joinery: 'wood', cover: [0x5a2018, 0x3a2018, 0x23382c], floor: ['carpet', 'wood-strip', 'parquet'], stains: ['walnut', 'espresso', 'cherry'], carpet: [0x4a1e24, 0x2a3a30, 0x30283a], wood: ['walnut', 'cherry'], frames: null, darkwood: true, metal: 0xb8924a }),
      ranch: DINE({ lights: 1.3, objects: { 'booth': ['pub', 'steakhouse'], 'table': ['dining'], 'chair': ['dining'], 'banquette': ['bench'], 'bar': ['saloon', 'tavern'], 'back bar': ['saloon', 'tavern'], 'bar stool': ['bar', 'workshop'], 'sofa': ['lodge'], 'club chair': ['lodge'], 'fireplace': ['colonial'] }, fix: WOODTOP, wall: [0x7a5a3e, 0x5a3a2a, 0xb89a70, 0x8a4a30], low: 1, cover: [0x6a3a20, 0x4a2a1a, 0x7a2a20], floor: ['wood-strip'], wood: ['walnut', 'cherry'], lamp: ['pendant', ['black']], decor: ['western', ['head', 'frame', 'frame']] }),
      supper: LUX({ lights: 1.6, objects: { 'booth': ['steakhouse'], 'table': ['restaurant', 'bistro'], 'chair': ['dining'], 'banquette': ['dining'], 'bar': ['supperclub', 'modern'], 'back bar': ['cocktail', 'hotel'], 'bar stool': ['swivel', 'square'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'fireplace': ['modern'], 'liquor cabinet': ['midcentury'], 'piano': ['midcentury'] }, wall: [0x15263e, 0x14382f, 0x3a1830, 0x24242a], panel: 1.05, joinery: 'black', cover: [0x6a1c24, 0x1c3a5a, 0x1f5040], floor: ['carpet', 'parquet'], carpet: [0x242a3a, 0x3a1a26, 0x22302c], stains: ['espresso', 'walnut'], wood: ['ebony', 'walnut'], frames: 'metal', metal: 0xc8a050 }),
      grill: DINE({ lights: 1.25, dark: true, objects: { 'booth': ['steakhouse', 'cafe'], 'table': ['dining', 'cafe'], 'chair': ['cafe', 'dining'], 'banquette': ['bench'], 'bar': ['modern', 'tavern'], 'back bar': ['cocktail', 'hotel'], 'bar stool': ['square', 'bar'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'fireplace': ['modern'], 'liquor cabinet': ['midcentury'] }, fix: WOODTOP, wall: [0x4a4640, 0x6a4636, 0x3a4440, 0x8a7a68], low: 0.3, cover: [0x4a2a1c, 0x2a2a2c, 0x5a4a34], floor: ['wood-strip', 'parquet'], stains: ['walnut', 'espresso', 'honey'], wood: ['walnut', 'espresso'], lamp: ['pendant', ['black', 'brass']], decor: ['lounge', ['frame', 'frame', 'mirror']] }),
    }),
    italian: BOTH({
      redsauce: DINE({ objects: { 'booth': ['diner', 'pub', 'steakhouse'], 'table': ['trattoria'], 'chair': ['dining'], 'banquette': ['bench'], 'bar': ['tavern', 'pub'], 'back bar': ['tavern', 'hotel'], 'bar stool': ['bar', 'swivel'] }, fix: CLOTH, wall: [0xe8cc90, 0xf0e0bc, 0xd8a868, 0xe4c8a0], low: 0.9, cover: [0x8a2420, 0x2e4a30, 0x5a2a1c], floor: ['checker', 'tile', 'wood-strip'], wood: ['walnut', 'cherry'], decor: ['lounge', ['frame', 'frame', 'mirror']] }),
      trattoria: DINE({ objects: { 'booth': ['pub', 'cafe'], 'table': ['dining', 'trattoria'], 'chair': ['dining', 'cafe'], 'banquette': ['bench'], 'bar': ['tavern'], 'back bar': ['tavern', 'hotel'], 'bar stool': ['bar', 'workshop'] }, wall: [0xd89058, 0xe8c8a0, 0xc87a50, 0xb8a878], low: 0, cover: [0x6a3a22, 0x4a5230, 0x7a4a2a], floor: ['quarry', 'wood-strip', 'tile'], wood: ['honey', 'walnut'], decor: ['cafe', ['frame', 'menuboard', 'frame']] }),
      osteria: DINE({ lights: 1.25, objects: { 'booth': ['cafe'], 'table': ['cafe', 'dining'], 'chair': ['cafe'], 'banquette': ['brasserie', 'dining'], 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['square', 'swivel'] }, wall: [0x3a4a3a, 0x5a2a28, 0xe4dccc, 0x46525a], low: 0.5, cover: [0x5a2a20, 0x2a4438, 0x8a5a30], floor: ['wood-strip', 'tile'], stains: ['walnut', 'honey'], wood: ['walnut', 'espresso'], decor: ['cafe', ['frame', 'mirror', 'menuboard']] }),
      ristorante: DINE({ lights: 1.4, objects: { 'booth': ['steakhouse', 'cafe'], 'table': ['restaurant'], 'chair': ['dining'], 'banquette': ['dining', 'brasserie'], 'bar': ['supperclub', 'pub'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['bar', 'square'], 'liquor cabinet': ['colonial'] }, fix: CLOTH, fixture: { kinds: ['chandelier', 'pendant'], finish: ['brass'] }, wall: [0x7a2a26, 0xe8dcc4, 0x4a5a48, 0xc8a878], low: 1, cover: [0x7a1e24, 0x2a3a34, 0x6a4a2a], floor: ['wood-strip', 'tile', 'checker'], stains: ['walnut', 'cherry'], wood: ['walnut', 'cherry'], decor: ['lounge', ['frame', 'mirror', 'frame']] }),
    }),
    bistro: BOTH({
      paris: DINE({ objects: { 'table': ['bistro'], 'chair': ['cafe'], 'banquette': ['brasserie'], 'bar': ['pub', 'tavern'], 'back bar': ['hotel', 'tavern'], 'bar stool': ['bar', 'swivel'], 'liquor cabinet': ['colonial'] }, wall: [0xe8d8b0, 0xd8c08a, 0xf0e4c8, 0xc8a870], low: 1, cover: [0x7a2024, 0x5a2a1c, 0x24402e], floor: ['hex', 'penny', 'checker'], wood: ['walnut', 'cherry'], lamp: ['pendant', ['brass', 'white']], decor: ['cafe', ['mirror', 'frame', 'mirror', 'menuboard']] }),
      brasserie: DINE({ objects: { 'table': ['restaurant', 'bistro'], 'chair': ['dining', 'cafe'], 'banquette': ['brasserie', 'dining'], 'bar': ['supperclub', 'pub'], 'back bar': ['hotel'], 'bar stool': ['bar', 'square'] }, fixture: { kinds: ['chandelier', 'pendant'], finish: ['brass'] }, wall: [0x5a1e22, 0x24382e, 0x2a344a, 0xe4d4b0], low: 1, cover: [0x6a1a20, 0x1f3a2c, 0x3a2418], floor: ['checker', 'tile', 'hex'], wood: ['walnut', 'cherry', 'espresso'], decor: ['cafe', ['mirror', 'mirror', 'frame']] }),
      cafe: DINE({ lights: 1.45, objects: { 'table': ['cafe', 'bistro'], 'chair': ['cafe'], 'banquette': ['bench'], 'bar': ['modern', 'cantina'], 'back bar': ['cocktail'], 'bar stool': ['workshop', 'square'] }, wall: [0xe8ece4, 0xb8c8b8, 0xc8d4dc, 0xf0e8d8], low: 0.3, cover: [0x4a6a58, 0x8a5a38, 0x3a4a5a], floor: ['wood-strip', 'penny', 'hex'], wood: ['honey', 'walnut'], lamp: ['pendant', ['white', 'black']], decor: ['cafe', ['menuboard', 'frame', 'mirror']] }),
      cave: DINE({ lights: 1.1, dark: true, objects: { 'table': ['dining', 'cafe'], 'chair': ['dining', 'cafe'], 'banquette': ['dining'], 'bar': ['tavern', 'pub'], 'back bar': ['tavern'], 'bar stool': ['bar', 'workshop'], 'liquor cabinet': ['colonial'] }, fix: WOODTOP, wall: [0x4a2a24, 0x3a3a34, 0x6a4a34, 0x2e3a40], low: 0.5, cover: [0x5a1c24, 0x3a2a40, 0x2a3a30], floor: ['wood-strip', 'tile'], stains: ['walnut', 'espresso'], wood: ['walnut', 'espresso'], decor: ['cafe', ['frame', 'menuboard', 'frame']] }),
    }),
    seafood: BOTH({
      dockside: DINE({ lights: 1.5, objects: { 'booth': ['pub', 'cafe'], 'table': ['dining'], 'chair': ['dining', 'cafe'], 'raw bar': ['rawboards'], 'bar': ['tavern', 'cantina'], 'back bar': ['tavern', 'dive'], 'bar stool': ['workshop', 'bar'] }, fix: WOODTOP, wall: [0xd8e4e8, 0x9ab8c4, 0xe8e4d8, 0x6a8a9a], ...TILED([0xe8ecec, 0x3a5a70, 0x7a98a4], 1.1), low: 0.7, cover: [0x2a4a66, 0x3a6a78, 0x8a3a2a], floor: ['wood-strip', 'sealed-concrete'], stains: ['natural', 'honey', 'whiteoak'], wood: ['natural', 'whiteoak', 'honey'], lamp: ['pendant', ['white', 'black']], decor: ['nautical', ['lifering', 'frame', 'wheel', 'head', 'frame']] }),
      oysterhouse: DINE({ lights: 1.45, objects: { 'booth': ['pub', 'steakhouse'], 'table': ['bistro', 'cafe'], 'chair': ['cafe', 'dining'], 'raw bar': ['rawmarble'], 'bar': ['pub', 'supperclub'], 'back bar': ['hotel', 'tavern'], 'bar stool': ['bar', 'swivel'] }, wall: [0x24384a, 0x2a4438, 0xe8e0cc, 0x48606a], low: 0.9, cover: [0x3a241a, 0x1e3448, 0x5a2420], floor: ['hex', 'tile', 'wood-strip'], wood: ['walnut', 'honey'], decor: ['nautical', ['frame', 'frame', 'head']] }),
      market: DINE({ lights: 1.6, objects: { 'booth': ['cafe', 'fastfood'], 'table': ['cafe', 'dining'], 'chair': ['cafe'], 'raw bar': ['rawtile'], 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['workshop', 'square'] }, wall: [0xf0f0ec, 0xe0ece8, 0xd0e0e4], ...TILED([0x2a6a78, 0xd8e4e4, 0x3a7a68], 1.2), cover: [0x2a6a78, 0xc87048, 0x34506a], floor: ['tile', 'sealed-concrete', 'hex'], wood: ['whiteoak', 'natural', 'honey'], lamp: ['pendant', ['white']], decor: ['cafe', ['menuboard', 'frame', 'frame']] }),
      captain: DINE({ objects: { 'booth': ['steakhouse', 'pub'], 'table': ['restaurant', 'dining'], 'chair': ['dining'], 'raw bar': ['rawbar', 'rawmarble'], 'bar': ['tavern', 'pub'], 'back bar': ['tavern', 'hotel'], 'bar stool': ['bar', 'swivel'], 'liquor cabinet': ['colonial'] }, wall: [0xe4d8bc, 0x2e4a5a, 0x6a3a2a, 0xc8d0cc], low: 1, cover: [0x1e3450, 0x7a2a24, 0x3a4a3a], floor: ['wood-strip', 'tile'], wood: ['walnut', 'honey'], decor: ['nautical', ['wheel', 'frame', 'lifering', 'frame']] }),
    }),
    mexican: BOTH({
      cantina: DINE({ objects: { 'booth': ['pub', 'cafe'], 'table': ['dining'], 'chair': ['dining'], 'bar': ['cantina', 'saloon'], 'back bar': ['tavern', 'saloon'], 'bar stool': ['bar', 'workshop'] }, wall: [0xe8a040, 0xc8602a, 0xe8c070, 0xd87848], ...TILED([0x1f6a72, 0xb03a24, 0x2a4a8a], 1.0), cover: [0x8a3220, 0x1f5a62, 0x5a3a1c], floor: ['quarry', 'tile'], wood: ['honey', 'walnut'], decor: ['western', ['frame', 'guitar', 'frame']] }),
      fiesta: DINE({ lights: 1.5, objects: { 'booth': ['fastfood', 'diner', 'cafe'], 'table': ['fastfood', 'cafe'], 'chair': ['cafe', 'diner'], 'bar': ['cantina'], 'back bar': ['cocktail', 'dive'], 'bar stool': ['swivel', 'workshop'] }, wall: [0x2a8a8a, 0xf0b83a, 0xd84a5a, 0x5aa86a], ...TILED([0xd8542a, 0xf0c040, 0x6a2a6a], 0.95), cover: [0xc8402a, 0xe0982a, 0x1f7a7a, 0x6a2a5a], floor: ['tile', 'quarry', 'sealed-concrete'], wood: ['honey', 'natural'], lamp: ['pendant', ['red', 'green', 'white']], decor: ['diner', ['neon', 'frame', 'frame']] }),
      hacienda: DINE({ objects: { 'booth': ['steakhouse', 'pub'], 'table': ['dining'], 'chair': ['dining'], 'bar': ['saloon', 'tavern'], 'back bar': ['saloon', 'tavern'], 'bar stool': ['bar', 'square'], 'liquor cabinet': ['colonial'] }, fixture: { kinds: ['chandelier', 'pendant'], finish: ['black'] }, wall: [0xf0e4cc, 0xe0c8a0, 0xe8d8c0], ...TILED([0x2a4a7a, 0x9a4628, 0x2f6a5a], 1.1), cover: [0x5a2a18, 0x3a2418, 0x24425a], floor: ['quarry', 'wood-strip'], wood: ['walnut', 'cherry'], lamp: ['pendant', ['black']], decor: ['western', ['frame', 'mirror', 'guitar']] }),
      azul: DINE({ lights: 1.5, objects: { 'booth': ['cafe'], 'table': ['cafe'], 'chair': ['cafe'], 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['workshop', 'square'] }, wall: [0xf0ece0, 0x2a4a8a, 0xe8d0b8], ...TILED([0x2a5a9a, 0x1f7a7a, 0xe07a4a], 1.2), cover: [0x2a4a7a, 0xc8603a, 0x3a6a5a], floor: ['sealed-concrete', 'tile'], wood: ['natural', 'honey'], lamp: ['pendant', ['white', 'black']], decor: ['cafe', ['menuboard', 'frame', 'mirror']] }),
    }),
  };
  R.MOODSETS = {
    bar: R.MOODS,
    // an upscale bar's: rich walls, stone, brass, one or two covers on every seat
    upscale: {
      us: {
        library: LUX({ lights: 2, objects: { 'bar': ['pub', 'supperclub'], 'back bar': ['hotel'], 'bar stool': ['bar', 'square'], 'table': ['dining', 'bistro'], 'chair': ['dining'], 'booth': ['steakhouse'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'rug': ['colonial'], 'fireplace': ['colonial'], 'piano': ['colonial'], 'liquor cabinet': ['colonial'] }, wall: [0x1f3a30, 0x24324a, 0x4a2226, 0x33403a], panel: 1.3, joinery: 'wood', cover: [0x5a2e1c, 0x3a2018, 0x23382c], floor: ['parquet', 'wood-strip', 'carpet'], stains: ['walnut', 'espresso', 'cherry'], carpet: [0x2a3a30, 0x4a1e24, 0x28324a], wood: ['walnut', 'cherry'], frames: null, darkwood: true, metal: 0xb8924a }),
        deco: LUX({ objects: { 'bar': ['supperclub', 'modern'], 'back bar': ['cocktail', 'hotel'], 'bar stool': ['swivel', 'square'], 'table': ['bistro'], 'chair': ['dining'], 'booth': ['steakhouse'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'rug': ['modern'], 'fireplace': ['modern'], 'piano': ['midcentury'], 'liquor cabinet': ['midcentury'] }, wall: [0x14382f, 0x15263e, 0x1c1c20, 0x3a1830], panel: 1.05, joinery: 'black', cover: [0x1f5a46, 0x1c3a62, 0x6a1c34, 0xb08a3a], floor: ['marble', 'checker', 'parquet'], mats: { marble: [1], checker: [0] }, stains: ['espresso', 'walnut'], wood: ['ebony', 'walnut'], frames: 'metal', metal: 0xc8a050 }),
        salon: LUX({ lights: 1.15, objects: { 'bar': ['supperclub'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['bar', 'square'], 'table': ['restaurant', 'bistro'], 'chair': ['dining'], 'booth': ['steakhouse'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'rug': ['colonial', 'modern'], 'fireplace': ['colonial'], 'piano': ['colonial'], 'liquor cabinet': ['colonial'] }, wall: [0x42161f, 0x3c1c36, 0x243a55, 0x4e2c20], panel: 0.95, joinery: 'wood', paper: 0.16, cover: [0x7a1e34, 0x4a2348, 0x2a3e5e, 0x8a5a28], floor: ['carpet', 'parquet'], stains: ['walnut', 'cherry'], carpet: [0x4a1826, 0x35203a, 0x20304a], wood: ['cherry', 'walnut'], frames: null, darkwood: true, metal: 0xc09a50 }),
        marble: LUX({ objects: { 'bar': ['modern'], 'back bar': ['cocktail', 'hotel'], 'bar stool': ['square', 'swivel'], 'table': ['bistro', 'cafe'], 'chair': ['dining', 'cafe'], 'booth': ['cafe', 'steakhouse'], 'sofa': ['lounge', 'lobby'], 'club chair': ['lounge', 'lobby'], 'rug': ['modern'], 'fireplace': ['modern'], 'piano': ['midcentury'], 'liquor cabinet': ['midcentury'] }, wall: [0xd8d0c0, 0xb8b4a8, 0x8a9488, 0xc8b8a4], panel: 1.05, joinery: 'marble', cover: [0x2f4a44, 0x8a4a30, 0x33405a, 0xa88a64], floor: ['terrazzo', 'marble', 'parquet'], mats: { marble: [0] }, stains: ['honey', 'whiteoak', 'walnut'], wood: ['walnut', 'whiteoak'], frames: 'wall', metal: 0xc8a050, dark: false }),
      },
      jp: {
        ginza: LUX({ lights: 1.8, objects: { 'bar': ['counter', 'pub'], 'back bar': ['hotel', 'counter'], 'bar stool': ['counter', 'bar'], 'table': ['dining'], 'chair': ['dining'], 'booth': ['cafe'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'rug': ['colonial'], 'fireplace': ['colonial'], 'piano': ['colonial'], 'liquor cabinet': ['colonial'] }, wall: [0x3a2c24, 0x2a3830, 0x4a2a28, 0x30343c], panel: 1.3, joinery: 'wood', cover: [0x4a2418, 0x2a1a14, 0x26382e], floor: ['wood-strip', 'parquet', 'carpet'], stains: ['walnut', 'espresso'], carpet: [0x3a2028, 0x2a3430, 0x2e2a34], wood: ['walnut', 'cherry', 'hinoki'], frames: null, darkwood: true, metal: 0xb8924a }),
        hotel: LUX({ objects: { 'bar': ['modern'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['square', 'swivel'], 'table': ['cafe', 'dining'], 'chair': ['dining', 'cafe'], 'booth': ['cafe'], 'sofa': ['lounge', 'lobby'], 'club chair': ['lounge', 'lobby'], 'rug': ['modern'], 'fireplace': ['modern'], 'piano': ['midcentury'], 'liquor cabinet': ['midcentury'] }, wall: [0x243038, 0x3a322a, 0x2a2a30, 0x4a4438], panel: 1.05, joinery: 'marble', cover: [0x2a3a4e, 0x6a5038, 0x2e4038], floor: ['marble', 'carpet', 'parquet'], stains: ['walnut', 'espresso'], carpet: [0x2a3040, 0x3a3228, 0x2a3630], wood: ['walnut', 'ebony'], frames: null, metal: 0xc8a050 }),
        velvet: LUX({ lights: 1.15, objects: { 'bar': ['snack'], 'back bar': ['snack', 'hotel'], 'bar stool': ['bar', 'square'], 'table': ['cafe'], 'chair': ['dining', 'cafe'], 'booth': ['cafe'], 'sofa': ['lounge'], 'club chair': ['lounge'], 'rug': ['colonial', 'modern'], 'fireplace': ['colonial'], 'piano': ['colonial'], 'liquor cabinet': ['colonial'] }, wall: [0x42161f, 0x381d3c, 0x1f3a40, 0x5a402e], panel: 0.95, joinery: 'wood', paper: 0.16, cover: [0x7a1e34, 0x4a2348, 0x1f4a50], floor: ['carpet', 'parquet', 'marble'], stains: ['walnut', 'cherry'], carpet: [0x4a1826, 0x35203a, 0x20343a], wood: ['cherry', 'walnut'], frames: 'metal', darkwood: true, metal: 0xc09a50 }),
        wamodern: LUX({ lights: 1.7, objects: { 'bar': ['counter'], 'back bar': ['counter', 'cocktail'], 'bar stool': ['counter', 'square'], 'table': ['dining', 'izakaya'], 'chair': ['dining'], 'booth': ['izakaya'], 'sofa': ['lounge', 'lobby'], 'club chair': ['lounge', 'lobby'], 'rug': ['modern'], 'fireplace': ['modern'], 'piano': ['midcentury'], 'liquor cabinet': ['midcentury'] }, wall: [0x2c2a28, 0x3c4640, 0xb8a888, 0x4a3c30], panel: 1.05, joinery: 'wood', cover: [0x3a3a3e, 0x4a5a48, 0x7a5a3a], floor: ['wood-strip', 'parquet'], stains: ['walnut', 'espresso', 'honey'], wood: ['hinoki', 'whiteoak', 'walnut'], lamp: ['lantern', ['white', 'black']], frames: null, darkwood: true, metal: 0x8a7448 }),
      },
    },
    club: {
      us: CLUBS,
      jp: jpOf(CLUBS, {
        goth: { 'booth': ['cafe'], 'bar': ['pub', 'modern'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['bar', 'swivel'], 'chair': ['dining'], 'table': ['dining', 'cafe'] },
        dance: { 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['square', 'swivel'], 'chair': ['cafe'], 'table': ['cafe'] },
        retro: { 'bar': ['snack'], 'back bar': ['snack'], 'bar stool': ['swivel'], 'chair': ['cafe'], 'table': ['cafe'] },
        sleek: { 'booth': ['cafe'], 'bar': ['modern'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['square'], 'chair': ['dining', 'cafe'], 'table': ['dining'] },
        grungy: { 'bar': ['pub', 'counter'], 'back bar': ['cocktail'], 'bar stool': ['bar', 'counter'], 'chair': ['cafe'], 'table': ['cafe'] },
      }),
    },
    karaoke: {
      us: {
        neon: SING({ objects: { 'reception counter': ['konbini', 'store'], 'banquette': ['club'], 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['square', 'swivel'], 'party lights': ['club', 'room'] }, wall: [0x1c1c30, 0x2a1236, 0x122a36], rooms: [0x3a1a5a, 0x10405a, 0x5a1440, 0x1a2a6a, 0x14504a], floor: ['carpet-loud', 'polished-concrete', 'vct', 'sealed-concrete'], wood: ['ebony', 'espresso'], lamp: ['pendant', ['black', 'white']], decor: ['sportsbar', ['neon', 'neon', 'frame']], gel: ['magenta', 'cyan', 'violet', 'blue'] }),
        candy: SING({ dark: false, lights: 1, objects: { 'reception counter': ['konbini', 'cafe'], 'banquette': ['sing'], 'bar': ['cantina', 'modern'], 'back bar': ['cocktail', 'dive'], 'bar stool': ['swivel'], 'party lights': ['room'] }, wall: [0xf0d8e0, 0xd8e8f0, 0xf4e8c8], rooms: [0xe88aa8, 0x6ab8d8, 0xf0c04a, 0x8ac8a0, 0xb49ae0], floor: ['checker', 'vct', 'carpet-loud', 'carpet'], wood: ['maple', 'whiteoak', 'honey'], lamp: ['pendant', ['white']], decor: ['diner', ['neon', 'frame', 'clock']], gel: ['magenta', 'amber', 'cyan', 'green'] }),
        lounge: SING({ objects: { 'reception counter': ['cafe', 'store'], 'banquette': ['salon', 'snack'], 'bar': ['supperclub', 'modern'], 'back bar': ['hotel', 'cocktail'], 'bar stool': ['swivel', 'square'], 'party lights': ['room'] }, wall: [0x2a2430, 0x20303a, 0x3a1e2a], rooms: [0x5a1a2e, 0x1f4a40, 0x24305a, 0x4a3458, 0x5a4028], floor: ['carpet', 'marble', 'carpet-loud'], wood: ['walnut', 'ebony', 'espresso'], lamp: ['pendant', ['brass']], decor: ['lounge', ['frame', 'frame', 'neon']], gel: ['violet', 'amber', 'blue', 'magenta'] }),
        street: SING({ objects: { 'reception counter': ['store', 'cafe'], 'banquette': ['sing', 'club'], 'bar': ['dive', 'tavern'], 'back bar': ['dive', 'tavern'], 'bar stool': ['workshop', 'bar'], 'party lights': ['retro', 'room'] }, wall: [0x33302c, 0x4a2a20, 0x2a3438], rooms: [0x8a3a20, 0x2a4a5a, 0x5a5a20, 0x4a2440, 0x3a3a3e], floor: ['sealed-concrete', 'carpet-loud', 'checker'], wood: ['walnut', 'espresso', 'honey'], lamp: ['pendant', ['black', 'green']], decor: ['tavern', ['neon', 'menuboard', 'frame']], gel: ['red', 'amber', 'green', 'blue'] }),
      },
      jp: {
        bright: SING({ dark: false, lights: 1.1, objects: { 'reception counter': ['konbini', 'store'], 'banquette': ['sing'], 'karaoke machine': ['room'], 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['swivel', 'square'], 'party lights': ['room'] }, wall: [0xf0ece0, 0xe8dcc8, 0xd8e4e8], rooms: [0xe8c86a, 0x8ac0d8, 0xe0a0a8, 0xa8cc9a, 0xe8e0d0], floor: ['vct', 'carpet-loud', 'marble', 'carpet'], wood: ['maple', 'whiteoak', 'honey'], lamp: ['pendant', ['white']], decor: ['izakaya', ['frame', 'menuboard']], gel: ['magenta', 'cyan', 'amber', 'green'] }),
        neon: SING({ objects: { 'reception counter': ['konbini'], 'banquette': ['club'], 'karaoke machine': ['room'], 'bar': ['modern'], 'back bar': ['cocktail'], 'bar stool': ['square'], 'party lights': ['club', 'room'] }, wall: [0x1c1c30, 0x2a1236, 0x14303a], rooms: [0x3a1a5a, 0x10405a, 0x5a1440, 0x1a2a6a, 0x14504a], floor: ['carpet-loud', 'vct', 'sealed-concrete'], wood: ['ebony', 'espresso'], lamp: ['pendant', ['black', 'white']], decor: ['cafe', ['frame', 'neon']], gel: ['magenta', 'cyan', 'violet', 'blue'] }),
        snack: SING({ dark: false, lights: 0.9, objects: { 'reception counter': ['store', 'cafe'], 'banquette': ['snack'], 'karaoke machine': ['snack'], 'bar': ['snack'], 'back bar': ['snack'], 'bar stool': ['swivel', 'square'], 'party lights': ['retro'] }, wall: [0x5a2430, 0x7a5a48, 0x3a2a3e], rooms: [0x7a2a34, 0x5a4a2a, 0x3a4a3a, 0x4a2a4a], floor: ['carpet', 'carpet-loud', 'checker'], wood: ['walnut', 'espresso'], lamp: ['pendant', ['brass']], decor: ['izakaya', ['frame']], gel: ['amber', 'red', 'magenta', 'blue'] }),
        hotel: SING({ objects: { 'reception counter': ['cafe', 'store'], 'banquette': ['salon'], 'karaoke machine': ['room', 'snack'], 'bar': ['modern', 'pub'], 'back bar': ['hotel'], 'bar stool': ['square', 'bar'], 'party lights': ['room'] }, wall: [0x2a2a30, 0x3a322a, 0x243038], rooms: [0x2a3a4a, 0x4a3a2e, 0x3a2a3a, 0x2e4038], floor: ['marble', 'carpet', 'carpet-loud'], wood: ['walnut', 'ebony', 'espresso'], lamp: ['pendant', ['brass', 'black']], decor: ['cafe', ['frame']], gel: ['blue', 'violet', 'white', 'amber'] }),
      },
    },
  };
  Object.assign(R.MOODSETS, DINING);
  // the moods a type of place rolls one of
  R.moodsFor = (def, region) => (R.MOODSETS[def.moods || 'bar'] || R.MOODS)[region];

  // a type's [smallest, largest] m2 in a region: one for everywhere, or one for each ({us, jp})
  R.sizeOf = (def, region) => (Array.isArray(def.size) ? def.size : (def.size || {})[region]);

  // ---- a type of place, with what it takes from another ("like") ------------------------------------
  // everything it names itself replaces the other's; addAreas and dropAreas change the areas one at a
  // time. The research is never taken over: each type does its own.
  R.resolve = (def, all, seen = []) => {
    if (!def.like) return Object.assign({}, def);
    if (seen.includes(def.id)) throw new Error(`"like" goes round in a circle: ${[...seen, def.id].join(' -> ')}`);
    const base = all[def.like];
    if (!base) throw new Error(`like: there is no place called "${def.like}"`);
    const from = R.resolve(base, all, [...seen, def.id]), out = Object.assign({}, from, def);
    if (!def.areas) out.areas = [...(from.areas || []).filter((a) => !(def.dropAreas || []).includes(a.type)), ...(def.addAreas || [])];
    out.research = def.research; out.new = def.new;
    delete out.addAreas; delete out.dropAreas; delete out.like;
    return out;
  };

  // ---- the areas of one place at one size --------------------------------------------------------
  R.people = (m2, region) => Math.round(m2 / R.REGIONS[region].m2each);
  // R.areasFor(def, m2, region, rnd): [{type, n, must}], the list the builder carves. rnd: () => 0..1.
  // With no rnd: every area it could have at that size.
  // R.settle(list): dining is where there is a kitchen; with none, its tables are for drinks
  // (a type with both keeps both, as more of the one kind)
  R.settle = (list) => {
    if (!list.some((a) => a.type === 'dining') || list.some((a) => a.type === 'kitchen')) return list;
    const has = list.find((a) => a.type === 'tables' && !a.id), food = list.find((a) => a.type === 'dining');
    if (has) return list.filter((a) => a.type !== 'dining').map((a) => (a === has ? Object.assign({}, a, { n: a.n + food.n, must: a.must || food.must }) : a));
    const taken = list.some((a) => a.type === 'tables');
    return list.map((a) => (a.type === 'dining' ? Object.assign({}, a, { type: 'tables' }, a.id ? { id: a.id.replace('dining', taken ? 'tables-b' : 'tables') } : {}) : a));
  };
  R.areasFor = (def, m2, region, rnd) => {
    const out = [], reg = R.REGIONS[region];
    for (const a of def.areas || []) {
      if (a.only && a.only !== region) continue;
      if (!a.must && (m2 < (a.from || 0) || (rnd && rnd() >= (a.odds == null ? 1 : a.odds)))) continue;
      let n = 1;
      // (one more each time the place grows by as much again as the first repeat needed)
      if (a.repeat && m2 >= a.repeat.from) n = Math.min(a.repeat.max, 1 + Math.floor(m2 / a.repeat.from));
      out.push(Object.assign({ type: a.type, n, must: !!a.must }, a.share ? { share: a.share } : {}));
    }
    // (found in this region only; rooms: as many as its share of the floor holds)
    for (let i = out.length - 1; i >= 0; i--) { const A = R.AREAS[out[i].type]; if (A && A.only && !A.only.includes(region)) out.splice(i, 1); else if (A && A.rooms) { const s = Object.values(A.rooms[region]), mid = s.reduce((v, q) => v + ((q[0] + q[1]) / 2) * q[2], 0); out[i].n = Math.max(2, Math.round((m2 * A.share) / mid)); } }
    const seats = out.some((a) => (R.AREAS[a.type] || {}).seats), add = (type, n = 1, must = true, more = {}) => out.push(Object.assign({ type, n, must, auto: true }, more));
    add('entry');
    const people = R.people(m2, region), rs = reg.restroom, chance = def.restroom ? 1 : rs.needed === 'seating' ? (seats ? 1 : 0) : (rs.odds || []).reduce((v, [from, o]) => (m2 >= from ? o : v), 0);
    if (chance && (chance >= 1 || !rnd || rnd() < chance)) {
      const [, n, each] = rs.rooms.reduce((v, q) => (people >= q[0] ? q : v));
      if (people >= reg.hallFrom || out.some((a) => (R.AREAS[a.type] || {}).rooms)) add('hall', 1, chance >= 1);
      add('restroom', n, chance >= 1, { each });
    }
    // (where it doesn't fit, the mop sink stands in the storeroom)
    if (reg.utility != null && m2 >= reg.utility) add('utility', 1, false);
    return R.settle(out);
  };
  const span = (list, region, k) => list.reduce((s, a) => { const A = R.AREAS[a.type]; return s + (A && !A.lies ? (a.each || A.m2[region])[k] * a.n : 0); }, 0);

  // ---- the checks --------------------------------------------------------------------------------
  const FIELDS = ['id', 'label', 'signs', 'like', 'research', 'size', 'areas', 'addAreas', 'dropAreas', 'must', 'restroom', 'style', 'extras', 'where', 'use', 'mixed', 'new', 'moods', 'serves', 'line', 'replaces'];
  // replaces: the older kind it is built in place of, "trade/kind" (js/interior-kinds.js VENUES); none: a kind of bar
  // serves: food at its tables, brought to them (what the furnisher sets out as in a restaurant)
  // line: what stands under its kitchen's hood, the first first (R.LINE); more of it the larger the kitchen
  R.LINE = ['cook line', 'charbroiler', 'fryer', 'griddle', 'trompo', 'deck oven', 'convection oven', 'stock pot', 'wok range'];
  const AREA_FIELDS = ['type', 'must', 'odds', 'from', 'repeat', 'layouts', 'share', 'only']; // (share: of the floor, over the area's own; only: one region's)
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const odds = (v) => isNum(v) && v > 0 && v <= 1;
  const blank = (v) => v === '?' || v == null || (Array.isArray(v) && (!v.length || v.includes('?')));

  // An inner wall never ends on a window or an outside door: it meets the outer wall beside it, at least
  // WALL_CLEAR m from the opening. wallHits(plan) lists the ones that do (plan.room {W, D}, walls,
  // windows, doors); wallOk(windows, doors, side, u0, u1): a wall may meet side there, u0 to u1.
  R.WALL_CLEAR = 0.1;
  const openingsOn = (windows, doors, side) => [...(windows || []).filter((w) => w.wall === side).map((w) => ['window', w.a, w.b]), ...(doors || []).filter((d) => d.wall === side).map((d) => ['door', d.x - d.w / 2, d.x + d.w / 2])];
  R.wallOk = (windows, doors, side, u0, u1) => !openingsOn(windows, doors, side).some(([, a, b]) => u1 > a - R.WALL_CLEAR + 1e-6 && u0 < b + R.WALL_CLEAR - 1e-6);
  R.wallHits = (plan) => {
    const { W, D } = plan.room, out = [];
    (plan.walls || []).forEach((w, i) => {
      for (const [side, on, u0, u1] of [['front', w.y0 < 0.05, w.x0, w.x1], ['back', w.y1 > D - 0.05, w.x0, w.x1], ['left', w.x0 < 0.05, w.y0, w.y1], ['right', w.x1 > W - 0.05, w.y0, w.y1]])
        if (on && !R.wallOk(plan.windows, plan.doors, side, u0, u1)) out.push(`inner wall ${i} ends on a ${side} window or door`);
    });
    return out;
  };

  // the rules themselves: every name in them known, every number possible
  R.selfCheck = () => {
    const out = [];
    for (const [id, a] of Object.entries(R.AREAS)) {
      for (const o of [...a.needs, ...a.may]) if (!O[o]) out.push(`area ${id}: no object "${o}"`);
      for (const t of [...(a.next || []), ...(a.apart || [])]) if (!R.AREAS[t]) out.push(`area ${id}: no area "${t}"`);
      if (a.layouts.length < 2) out.push(`area ${id}: needs two layouts or more`);
      for (const r in R.REGIONS) if (!a.m2[r] || !(a.m2[r][0] < a.m2[r][1])) out.push(`area ${id}: no size for ${r}`);
      if (id !== 'entry') for (const r in R.REGIONS) if (!(a.short && a.short[r] > 0 && a.short[r] * a.short[r] <= a.m2[r][1])) out.push(`area ${id}: no narrowest side for ${r}`);
      if (!['front', 'back', 'side', 'any'].includes(a.at)) out.push(`area ${id}: at "${a.at}"`);
      if (!['public', 'staff'].includes(a.who)) out.push(`area ${id}: who "${a.who}"`);
      if (a.lies) { for (const t of a.lies.on) if (!R.AREAS[t]) out.push(`area ${id}: lies on no area "${t}"`); for (const r in R.REGIONS) for (const k of ['w', 'd']) if (!(a.lies[k][r] && a.lies[k][r][0] <= a.lies[k][r][1])) out.push(`area ${id}: lies: no ${k} for ${r}`); }
      for (const r in a.rooms || {}) for (const [k, q] of Object.entries(a.rooms[r])) if (!(q[0] >= a.m2[r][0] && q[1] <= a.m2[r][1] && q[0] < q[1])) out.push(`area ${id}: ${k} rooms are outside its sizes for ${r}`);
    }
    for (const [id, o] of Object.entries(O)) {
      if (!['wall', 'back', 'middle', 'edge', 'on', 'ceiling'].includes(o.anchor)) out.push(`object ${id}: anchor "${o.anchor}"`);
      if (!['public', 'staff', 'both'].includes(o.who)) out.push(`object ${id}: who "${o.who}"`);
      for (const set in R.MOODSETS) for (const r in R.REGIONS) for (const [m, q] of Object.entries(R.MOODSETS[set][r] || {})) if (q.objects[id]) for (const s of q.objects[id]) if (![...(o.from[r] || { styles: [] }).styles, ...((o.from[r] || {}).also || [])].includes(s)) out.push(`mood ${set} ${r} ${m}: ${id} has no style "${s}" there`);
      for (const k in o.clear) if (!isNum(o.clear[k]) && !Object.values(R.REGIONS).every((r) => isNum(r[o.clear[k]]))) out.push(`object ${id}: clear ${k} "${o.clear[k]}"`);
    }
    for (const set in R.MOODSETS) for (const r in R.REGIONS) {
      const M = Object.entries(R.MOODSETS[set][r] || {});
      if (M.length < R.MIN_LOOKS) out.push(`moods ${set} ${r}: ${R.MIN_LOOKS} at least`);
      for (const [m, q] of M) { const at = `mood ${set} ${r} ${m}`; for (const o in q.objects) if (!O[o]) out.push(`${at}: no object "${o}"`); for (const k of ['floor', 'wood']) for (const v of q[k]) if (!R.STYLE[k].includes(v)) out.push(`${at}: ${k} "${v}"`); if (new Set(q.wall).size < 3) out.push(`${at}: three wall colors at least`); if (q.rooms && q.rooms.length < 3) out.push(`${at}: three room colors at least`); if (!(q.decor && q.decor[1].length)) out.push(`${at}: nothing on its walls`); }
    }
    return out;
  };

  // R.check(def, all): what is wrong with a type of place, [{step, msg}]; none: every rule kept.
  // step: the maker's step it belongs to (R.STEPS)
  R.STEPS = [['research', 'Research'], ['size', 'Size'], ['where', 'Where it is found'], ['areas', 'Areas'], ['must', 'Must-haves'], ['style', 'Style'], ['extras', 'Extras'], ['fit', 'Fits at every size']];
  R.check = (def0, all) => {
    const out = [], bad = (step, msg) => out.push({ step, msg });
    for (const k in def0) if (!FIELDS.includes(k)) bad('research', `there is no field "${k}"`);
    if (!/^[a-z][a-z0-9-]*$/.test(def0.id || '')) bad('research', 'id: lower-case letters, digits and dashes');
    if (blank(def0.label)) bad('research', 'label: what people call it');
    if (def0.signs != null && !(Array.isArray(def0.signs) && def0.signs.length && def0.signs.every((s) => typeof s === 'string' && /^[A-Z0-9 &'-]{2,14}$/.test(s)))) bad('research', "signs: the words on its board, ['NIGHTCLUB', 'CLUB'], capitals, 14 letters at most");
    let def;
    try { def = R.resolve(def0, all || {}); } catch (e) { bad('research', e.message); return out; }
    const news = Object.assign({ areas: {}, objects: {} }, def0.new || {});

    // 1. how real ones are laid out: two facts at least, each from somewhere, from two places
    const rs = Array.isArray(def.research) ? def.research.filter((r) => r && !blank(r.fact) && !blank(r.source)) : [];
    if (rs.length < 2) bad('research', `research: ${rs.length} of at least 2 facts about how real ones are laid out, each {fact, source}`);
    else if (new Set(rs.map((r) => String(r.source).trim().toLowerCase())).size < 2) bad('research', 'research: from two sources at least');

    // 2. size
    const regions = R.regionsOf(def), sizes = {};
    for (const k in Array.isArray(def.size) ? {} : def.size || {}) if (!R.REGIONS[k]) bad('size', `size: there is no region "${k}"`);
    for (const r of regions.length ? regions : ['us']) {
      const S = R.sizeOf(def, r), L = Array.isArray(def.size) ? '' : ` for ${R.REGIONS[r].label}`;
      if (!(Array.isArray(S) && S.length === 2 && S.every(isNum) && S[0] > 0 && S[0] < S[1])) { bad('size', `size${L}: [smallest, largest] in square meters`); if (!L) break; continue; }
      if (S[1] > R.MAX_ROOM) bad('size', `size${L}: ${S[1]} m² is over the largest room there is (${R.MAX_ROOM} m²)`);
      sizes[r] = S;
    }
    const sized = Object.keys(sizes).length > 0, top = Math.max(0, ...Object.values(sizes).map((q) => q[1]));

    // 3. where
    const W = def.where || {};
    for (const k in W) { if (!R.regionOf(k)) bad('where', `where: there is no look "${k}"`); else if (!isNum(W[k]) || W[k] < 0) bad('where', `where: ${k} must be 0 or more`); }
    for (const k of [...R.LOOKS.us, ...R.LOOKS.jp]) if (W[k] == null) bad('where', `where: say how common it is in "${k}" (0: never there)`);
    if (!regions.length) bad('where', 'where: it is found nowhere');

    // 4. areas
    const A = Array.isArray(def.areas) ? def.areas : [], types = A.map((a) => a && a.type);
    if (blank(def.areas)) bad('areas', 'areas: none listed');
    A.forEach((a, i) => {
      if (!a || typeof a !== 'object') return;
      const T = R.AREAS[a.type], n = `area ${a.type || i + 1}`;
      for (const k in a) if (!AREA_FIELDS.includes(k)) bad('areas', `${n}: there is no field "${k}"`);
      if (!T) { if (!news.areas[a.type]) bad('areas', `there is no area "${a.type}": use one there is, or describe it under new.areas so it goes on the list to build`); return; }
      if (T.auto) bad('areas', `${n}: added by the region's own rules, not listed`);
      if (types.indexOf(a.type) !== i) bad('areas', `${n}: listed twice (use repeat)`);
      if (!a.must && !odds(a.odds)) bad('areas', `${n}: must: true, or odds over 0 up to 1`);
      if (a.must && (a.odds != null || a.from != null)) bad('areas', `${n}: a must is always there: no odds, no from`);
      if (a.from != null && !(isNum(a.from) && sized && a.from < top)) bad('areas', `${n}: from ${a.from} m² is never reached`);
      if (a.repeat && !(isNum(a.repeat.from) && Number.isInteger(a.repeat.max) && a.repeat.max > 1 && (!sized || a.repeat.from <= top))) bad('areas', `${n}: repeat needs {from: m² it reaches, max: 2 or more}`);
      if (a.share != null && !(isNum(a.share) && a.share > 0 && a.share < 0.6)) bad('areas', `${n}: share: its part of the floor, over 0 and under 0.6`);
      if (a.only != null && !R.REGIONS[a.only]) bad('areas', `${n}: only: a region (${Object.keys(R.REGIONS).join(', ')})`);
      for (const l of a.layouts || []) if (!T.layouts.includes(l)) bad('areas', `${n}: no layout "${l}" (${T.layouts.join(', ')})`);
      if (a.layouts && a.layouts.length < 2) bad('areas', `${n}: two layouts at least, or every place is the same`);
    });
    if (A.length && !A.some((a) => a && a.must)) bad('areas', 'areas: nothing it must have');
    // (food needs a kitchen)
    if (types.includes('dining') && !types.includes('kitchen') && !news.areas.kitchen) bad('areas', 'area dining: needs a kitchen; list one, or list "tables" (to sit and drink)');
    // (each area beside one it can be beside)
    for (const a of A) { const T = a && R.AREAS[a.type]; if (T && T.lies && !T.lies.on.some((t) => types.includes(t) || (t === 'tables' && types.includes('dining')))) bad('areas', `area ${a.type}: lies on one of ${T.lies.on.join(', ')}, and none is here`); if (T && T.next && !T.next.some((t) => types.includes(t) || R.AREAS[t].auto)) bad('areas', `area ${a.type}: has to be next to one of ${T.next.join(', ')}, and none is here`); }

    // 5. what it can't be without
    const inAreas = new Set(A.flatMap((a) => { const T = a && R.AREAS[a.type]; return T ? [...T.needs, ...T.may] : []; })), always = new Set(A.filter((a) => a && a.must).flatMap((a) => (R.AREAS[a.type] ? [...R.AREAS[a.type].needs, ...R.AREAS[a.type].may] : [])));
    const known = (o, step, f) => { if (O[o] || news.objects[o]) return true; bad(step, `${f}: there is no object "${o}": use one there is, or describe it under new.objects so it goes on the list to build`); return false; };
    if (blank(def.must)) bad('must', 'must: name what it is not that place without');
    else for (const o of def.must) if (known(o, 'must', 'must') && O[o] && !always.has(o) && (def.extras || {})[o] !== 1) bad('must', `must: "${o}" belongs to no area that is always there`);
    for (const [o, u] of Object.entries(def.use || {})) {
      if (!known(o, 'must', 'use') || !O[o]) continue;
      if (!inAreas.has(o) && !(def.extras || {})[o]) bad('must', `use: "${o}" is in none of its areas`);
      for (const s of (u && u.styles) || []) if (!Object.values(O[o].from || {}).some((f) => f.styles.includes(s))) bad('must', `use: ${o} has no style "${s}"`);
    }
    for (const o of def.mixed || []) known(o, 'must', 'mixed');

    // 6. style
    const st = def.style || {};
    if (def.moods != null && !R.MOODSETS[def.moods]) bad('style', `moods: there is no set "${def.moods}" (${Object.keys(R.MOODSETS).join(', ')})`);
    for (const k in st) if (!R.STYLE[k]) bad('style', `style: there is no "${k}" (${Object.keys(R.STYLE).join(', ')})`);
    if (!R.STYLE.light.includes(st.light)) bad('style', `style.light: one of ${R.STYLE.light.join(', ')}`);
    for (const [k, least] of [['floor', 2], ['wood', 2]]) {
      const v = Array.isArray(st[k]) ? st[k] : [];
      for (const q of v) if (!R.STYLE[k].includes(q)) bad('style', `style.${k}: no "${q}"`);
      if (new Set(v).size < least) bad('style', `style.${k}: ${least} at least, so places differ`);
    }

    if (def.line != null && !(Array.isArray(def.line) && def.line.length > 2 && def.line.every((o) => R.LINE.includes(o)) && def.line.includes('cook line'))) bad('style', `line: three or more of ${R.LINE.join(', ')}, the cook line among them`);
    if (def.replaces != null && !/^[a-z]+\/[a-z]+$/.test(def.replaces)) bad('where', 'replaces: "trade/kind", as "restaurant/steakhouse"');
    if (def.serves != null && def.serves !== true) bad('style', 'serves: true, or leave it out');
    if (def.serves && !def.line) bad('style', 'line: what its kitchen cooks on');

    // 7. extras
    const X = def.extras || {};
    if (Object.keys(X).length < 2) bad('extras', 'extras: two at least, {object: odds}, so places differ');
    for (const o in X) { known(o, 'extras', 'extras'); if (!odds(X[o])) bad('extras', `extras: ${o} needs odds over 0 up to 1`); }
    for (const [k, v] of [...Object.entries(news.areas), ...Object.entries(news.objects)]) if (blank(v) || String(v).length < 12) bad('must', `new: say what "${k}" is, in a sentence`);
    for (const k in news.areas) if (R.AREAS[k]) bad('areas', `new.areas: "${k}" exists already`);
    for (const k in news.objects) if (O[k]) bad('must', `new.objects: "${k}" exists already`);

    // 8. it works from the smallest to the largest, in every region it is found in
    for (const r of regions) {
      const S = sizes[r];
      if (!S) continue;
      const L = R.REGIONS[r].label, unknown = types.some((t) => t && !R.AREAS[t]);
      const least = span(R.areasFor(def, S[0], r).filter((a) => a.must), r, 0);
      if (least > S[0] * R.FILL) bad('fit', `${L}: what it must have needs ${(least / R.FILL).toFixed(0)} m² with its ways through, and the smallest is ${S[0]} m²`);
      // (every optional area left out by the roll: what must be there still fills the floor)
      if (!unknown) for (const m of [S[0], (S[0] + S[1]) / 2, S[1]]) {
        const most = span(R.areasFor(def, m, r).filter((a) => a.must), r, 1);
        if (most < m * 0.6) bad('fit', `${L}: at ${Math.round(m)} m² its must-have areas fill ${Math.round(most)} m² at most when no optional one is rolled: empty floor`);
      }
    }
    return out;
  };
})();
