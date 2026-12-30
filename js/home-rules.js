/* The rules for a home's lot: what its yard is made of, how big each part is and what it keeps by or off.
 * js/home-carve.js lays a yard out by these. Meters. A lot's frame: u along the street, v back from it.
 * Sizes marked * are looked up; the rest are ours.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.homeRules = {});
  Q.LINE = 0.6;                  // (what stands free keeps this off the lot line)
  Q.DRIVE = { w: 2.9, least: 2.5, grade: 0.15, off: 0.3 };
  Q.GARAGE = { one: [3.9, 6.6], two: [6.7, 6.8], three: [10, 7.2], house: 3, line: 1, fall: 0.9 }; // * (12 x 20 ft and 22 x 22 ft inside; 10 ft from the house)
  Q.FIRE = 7.6;                  // * (25 ft from any building: Massachusetts' fire code for an open wood fire)
  Q.WALK = { front: 1.2, path: 0.9 };

  // One kind of area. sizes: [across, deep], the best first; turn: it may lie either way; fall: how much the ground
  // under it may drop (terrace: how much with a low wall); house, line: how far off the house and the lot line at
  // least; front: it may stand before the house; who sees to it that it is reached: walk.
  Q.AREAS = {
    house: { label: 'House' }, porch: { label: 'Porch' }, deck: { label: 'Deck, dining on it' },
    driveway: { label: 'Driveway' }, garage: { label: 'Garage' }, forecourt: { label: 'Forecourt', must: 'joins the driveway, before the front door' },
    // (a table for six and its chairs: 10 x 10 ft at least *)
    dining: { label: 'Outdoor dining', sizes: [[6.5, 5], [5.5, 4.5], [4.5, 4], [4, 3.4], [3.2, 3.2]], big: [[9, 6.5], [8, 6]], fall: 0.45, terrace: 1.3, line: 1, must: 'at the back door' },
    pool: { label: 'Pool and its deck', sizes: [[13, 8], [11, 7]], turn: true, fall: 0.8, terrace: 1.6, house: 3, line: 3, walk: true, must: 'behind a fence' },
    play: { label: 'Play set', sizes: [[7.5, 6.5], [6.5, 6]], turn: true, fall: 0.6, house: 2, line: 1, walk: true, must: 'in sight of the back door, 6 ft clear all round' },
    firepit: { label: 'Fire pit', sizes: [[5, 5], [4.4, 4.4]], fall: 0.5, terrace: 1, house: Q.FIRE - 2, line: 1.2, round: true, walk: true, must: '25 ft from any building' },
    // (beds 4 x 8 ft, 2 ft between them *)
    vegetables: { label: 'Vegetable garden', sizes: [[7.6, 6], [6.2, 5], [6.2, 3.8], [4.4, 3.2]], big: [[12, 8], [10, 7]], turn: true, fall: 0.7, house: 3, line: 0.7, walk: true, must: 'in the sun: off the house and the trees' },
    flowers: { label: 'Flower garden', sizes: [[7, 5], [5.5, 4], [4, 3]], big: [[13, 10], [11, 8]], turn: true, fall: 0.9, house: 1.5, line: 0.8, walk: true },
    // (up to 81 sq ft needs no more than a building permit in Marblehead *)
    shed: { label: 'Shed', sizes: [[3, 2.4], [2.4, 2.4], [2.4, 1.9]], big: [[4.9, 3.7], [4.3, 3]], turn: true, fall: 0.5, house: 2, line: 0.9, walk: true, must: 'its back to a lot line' },
    boat: { label: 'Boat on its trailer', sizes: [[3, 7.6], [2.8, 6.4]], fall: 0.6, house: 0.6, line: 0.6, front: true, must: 'off the driveway, where a car can back it in' },
    sitting: { label: 'Sitting corner', sizes: [[4, 4], [3.4, 3.4], [3, 3]], fall: 0.6, house: 4, line: 0.8, walk: true },
    compost: { label: 'Compost', sizes: [[2.2, 1.2], [1.2, 1.2]], turn: true, fall: 0.6, house: 4, line: 0.5 },
    clothesline: { label: 'Clothesline', sizes: [[7, 2], [5, 2]], turn: true, fall: 0.9, house: 1.5, line: 1, walk: true },
    woodpile: { label: 'Woodpile', sizes: [[3, 0.9], [2.4, 0.9]], turn: true, fall: 0.5, house: 0.6, line: 0.4 },
    // (an estate's own)
    tennis: { label: 'Tennis court', sizes: [[36, 18]], turn: true, fall: 1.1, terrace: 2.2, house: 6, line: 2.5, walk: true }, // * (120 x 60 ft with its run-off)
    poolhouse: { label: 'Pool house', sizes: [[8, 5], [6.5, 4.5]], turn: true, fall: 0.8, house: 5, line: 2, walk: true, must: 'beside the pool' },
    gazebo: { label: 'Gazebo', sizes: [[4.4, 4.4]], fall: 0.8, house: 9, line: 3, round: true, walk: true },
    greenhouse: { label: 'Greenhouse', sizes: [[7.5, 4], [6, 3.6]], turn: true, fall: 0.6, house: 5, line: 1.5, walk: true, must: 'by the vegetable garden, in the sun' },
    orchard: { label: 'Orchard', sizes: [[17, 12.5], [12.5, 12.5]], turn: true, fall: 2.5, house: 8, line: 2, walk: true },
    // (where the lot runs down to the water)
    dock: { label: 'Dock', must: 'starts on dry land, runs straight out until a boat floats beside it' }, gangway: { label: 'Gangway' }, float: { label: 'Float' },
    boathouse: { label: 'Boathouse', sizes: [[5, 8]], must: 'at the shore, beside the dock' },
    overlook: { label: 'Water terrace', sizes: [[7, 5], [5.5, 4], [4, 3.2]], big: [[11, 6], [9, 5.5]], turn: true, fall: 0.6, terrace: 1.5, house: 4, line: 0.8, walk: true, must: 'at the top of the shore, nothing tall before it' },
    kayaks: { label: 'Kayak rack', sizes: [[3.6, 1.2]], turn: true, fall: 0.6, house: 3, line: 0.4 },
    bins: { label: 'Trash bins', sizes: [[2.1, 0.9], [1.5, 0.9]], turn: true, fall: 0.4, house: 0.1, line: 0.3, must: 'out of sight of the street, by the driveway' },
  };
  // (open ground is a place of its own: kept clear in one piece, the household's size, before the smaller things are put
  // in; whatever is left over before the house is the front yard)
  Object.assign(Q.AREAS, {
    'open yard': { label: 'Open yard', least: [5, 5], area: 32, line: 0.9, must: 'kept clear: nothing planted or put in it' },
    'front yard': { label: 'Front yard', least: [3, 3], area: 14 },
    trampoline: { label: 'Trampoline', sizes: [[5, 5], [4.2, 4.2]], fall: 0.5, house: 2.5, line: 1.5, round: true, must: 'in sight of the house, clear all round' },
    // (its wall is 4 ft high and its ladder comes away: a fence of its own is not asked for *)
    roundpool: { label: 'Above-ground pool', sizes: [[8.4, 8.4], [7.2, 7.2], [5.6, 5.6]], fall: 0.4, house: 3, line: 2, round: true, walk: true },
    hottub: { label: 'Hot tub', sizes: [[2.6, 2.6]], fall: 0.35, house: 0.4, line: 1.2, walk: true, must: 'a few steps from the back door' },
    hoop: { label: 'Basketball hoop', sizes: [[1, 1]], fall: 0.4, house: 0.1, line: 0.3, front: true, must: 'at the edge of the driveway' },
  });
  Q.ORDER = ['dining', 'tennis', 'pool', 'poolhouse', 'roundpool', 'hoop', 'hottub', 'boat', 'overlook', 'play', 'trampoline', 'open yard', 'orchard', 'flowers', 'vegetables', 'greenhouse', 'firepit', 'gazebo', 'shed', 'sitting', 'kayaks', 'bins', 'clothesline', 'compost', 'woodpile'];

  // Who lives there. must, may (odds); lawn: the open grass wanted, in m2; hedge: how often a line is planted rather
  // than fenced or left open; trim: how much is planted along the house and the patio.
  Q.HOUSEHOLDS = {
    gardener: { label: 'Gardeners', must: ['vegetables'], may: { flowers: 0.75, shed: 0.9, compost: 0.8, dining: 0.75, sitting: 0.6, clothesline: 0.35, bins: 0.8, woodpile: 0.2 }, lawn: 15, hedge: 0.45, trim: 0.95, trees: [1, 2] },
    entertainer: { label: 'Entertainers', must: ['dining'], may: { firepit: 0.75, sitting: 0.35, shed: 0.55, flowers: 0.3, bins: 0.8, vegetables: 0.1, woodpile: 0.4 }, large: { pool: 0.6 }, lawn: 35, hedge: 0.55, trim: 0.7, trees: [1, 3] },
    family: { label: 'Family with children', must: ['play'], may: { dining: 0.85, shed: 0.7, vegetables: 0.25, firepit: 0.3, bins: 0.8, clothesline: 0.15 }, large: { pool: 0.35 }, lawn: 60, hedge: 0.2, trim: 0.5, trees: [1, 3] },
    boater: { label: 'Boaters', must: ['boat'], may: { shed: 0.8, dining: 0.65, firepit: 0.4, woodpile: 0.4, bins: 0.8, vegetables: 0.15 }, lawn: 25, hedge: 0.25, trim: 0.45, trees: [1, 2] },
    formal: { label: 'Formal garden', must: ['flowers'], may: { dining: 0.8, sitting: 0.8, shed: 0.4, bins: 0.7, vegetables: 0.2 }, large: { pool: 0.45 }, lawn: 30, hedge: 0.9, trim: 1, trees: [1, 4] },
    plain: { label: 'Keep it simple', must: [], may: { dining: 0.45, shed: 0.45, clothesline: 0.2, bins: 0.8, woodpile: 0.2 }, lawn: 50, hedge: 0.15, trim: 0.35, trees: [1, 3] },
  };
  // how often each household keeps open ground, and how much of what is free behind the house, from and to
  Q.OPEN = { gardener: [0.55, 0.25, 0.4], entertainer: [0.8, 0.35, 0.55], family: [0.95, 0.4, 0.7], boater: [0.8, 0.35, 0.6], formal: [0.6, 0.3, 0.45], plain: [1, 0.55, 1] };
  // A region's own yards, over the households above: add (odds by who lives there, or `all`), drop (never there), lawn (how
  // many times the open grass wanted), hedge and trim (how many times as much), street, fence (how often the back is
  // closed in), fences (with what), mat (the patio's paving, the paths'), sheds; screen (how often a hedge is planted by where
  // people sit). A house names its own (`yard`).
  Q.YARDS = {
    // the Midwest: a front lawn run into the neighbors', a deck or a poured patio, a big back lawn
    midwest: {
      add: { trampoline: { family: 0.4, plain: 0.05 }, roundpool: { family: 0.2, entertainer: 0.2, plain: 0.06 }, hottub: { entertainer: 0.35, all: 0.07 }, hoop: { family: 0.5, all: 0.12 }, firepit: { entertainer: 0.75, family: 0.45, all: 0.2 }, dining: { all: 0.85 }, shed: { all: 0.55 }, clothesline: { all: 0.05 } },
      drop: ['kayaks'], lawn: 1.8, hedge: 0.3, trim: 0.85, screen: 0.3, street: [['open', 16], ['low hedge', 0.6], ['picket fence', 0.7]], fence: 0.5,
      fences: [['privacy', 5], ['vinyl-privacy', 3], ['chain-link', 3], ['picket', 1]],
      mat: { patio: [['concrete', 6], ['flag', 2], ['brick', 2]], path: [['concrete', 5], ['flag', 2], ['bark', 1], ['gravel', 1]] },
      sheds: [['board', '#8a3a30'], ['board', '#d9d2c0'], ['board', '#6f7a80'], ['board', '#a08a68'], ['board', '#f1efe8'], ['board', '#5f6f5a']],
    },
  };
  // how often each lives in each kind of house: [gardener, entertainer, family, boater, formal, plain], and how often a
  // garage stands out back where none is built on: [one car, two cars]
  Q.WHO = ['gardener', 'entertainer', 'family', 'boater', 'formal', 'plain'];
  Q.HOUSES = {
    default: { who: [3, 3, 4, 1, 1, 3], garage: [0.2, 0.08] },
    'cne-cottage': { who: [4, 3, 3, 3, 0.5, 3], garage: [0.22, 0.03] },
    'cne-cape': { who: [3, 3, 4, 2, 0.5, 3], garage: [0.26, 0.08] },
    'cne-farmhouse': { who: [5, 2, 3, 1.5, 0.5, 2], garage: [0.2, 0.2] },
    'cne-victorian': { who: [3, 2, 3, 1, 3, 2], garage: [0.25, 0.05] },
    'cne-captains-house': { who: [2, 3, 2, 2, 5, 1], garage: [0.25, 0.05] },
    'smw-ranch': { yard: 'midwest', who: [3, 2, 4, 0, 0.5, 5], garage: [0.15, 0.25] },
    'smw-split-level': { yard: 'midwest', who: [2, 3, 5, 0, 0.3, 4], garage: [0.1, 0.15] },
    'smw-two-storey': { yard: 'midwest', who: [2, 4, 6, 0, 0.7, 3], garage: [0, 0.1] },
    'smw-cape-cod': { yard: 'midwest', who: [4, 2, 3, 0, 1, 4], garage: [0.35, 0.2] },
    'smw-foursquare': { yard: 'midwest', who: [5, 2, 3, 0, 1.5, 3], garage: [0.35, 0.35] },
    'smw-craftsman-bungalow': { yard: 'midwest', who: [5, 3, 2, 0, 1.5, 3], garage: [0.35, 0.3] },
    'smw-ranch-duplex': { yard: 'midwest', who: [2, 2, 3, 0, 0, 6], garage: [0.05, 0.05] },
    'smw-executive-colonial': { yard: 'midwest', who: [2, 5, 5, 0, 3, 2], garage: [0, 0, 0.1] },
    'smw-modern-farmhouse': { yard: 'midwest', who: [4, 5, 5, 0, 1.5, 2], garage: [0, 0.1, 0.15] },
    'smw-estate-ranch': { yard: 'midwest', who: [3, 5, 3, 0, 2, 4], garage: [0, 0, 0.1] },
    'cne-captains-mansion': { estate: true, who: [1, 4, 2, 0, 6, 0], garage: [0, 0.55, 0.35] },
    'cne-shingle-estate': { estate: true, who: [1.5, 5, 2, 0, 4, 0], garage: [0, 0.5, 0.4] },
  };
  // An estate's people have more, and better: these besides (odds), and never what is in `not`. A staff keeps it: more
  // is planted, and the bins stand by the garage.
  Q.ESTATE = {
    may: { dining: 1, pool: 0.65, tennis: 0.35, poolhouse: 0.75, gazebo: 0.5, greenhouse: 0.35, orchard: 0.35, flowers: 0.85, vegetables: 0.4, firepit: 0.5, sitting: 0.6, bins: 1 },
    not: ['clothesline', 'compost', 'woodpile', 'boat', 'shed'], needs: { poolhouse: 'pool' }, trim: 0.95, hedge: 0.7, lawn: 200, forecourt: 0.85, trees: [5, 9], allee: 0.7,
    COURT: { d: 5.6, past: 5 }, // (a car across it and room to pass; how far past the door)
    street: [['stone wall', 5], ['low hedge', 3], ['iron fence', 3]],
  };
  // ---- where a lot runs down to the water (as js/lot-rules.js Q.SHORE for a yacht club, a household's size) -----------
  // odds by who lives there; a lot is on the water with it this near its edge. Depths from the still water.
  Q.SHORE = {
    dry: 0.5, tide: 0.3, near: 8, side: 3, // (ground this high is dry; how far a dock keeps inside its own lot's sides)
    DOCK: { w: 1.5, least: 5, most: 38, z: 1.6, deep: 0.9 }, GANG: { w: 1.1, l: 6.5 }, FLOAT: { l: 6, w: 3, room: 3 }, // * (a 10 x 20 ft float)
    BIG: { w: 2, most: 50, float: [10, 3.6] },
    odds: { dock: { default: 0.4, boater: 0.95, entertainer: 0.6, estate: 0.9 }, boathouse: { default: 0, boater: 0.1, estate: 0.45 }, overlook: { default: 0.6, estate: 0.9 }, kayaks: { default: 0.35, estate: 0.2 } },
    salt: 7, // (no vegetables this near it)
  };
  // an estate with the depth for it stands further back: this much is kept behind the house first, then this share of
  // what is left goes in front, for the forecourt and the driveway's trees; a lot without it (the Neck) keeps the type's own
  Q.DEEPER = { back: 26, share: 0.5, most: 16 };
  Q.LARGE = 1500; // (a yard this big, m2, takes the big sizes)
  // along the lot lines behind the house and at the street: odds
  Q.BACK = { fence: 0.6, open: 0.4, hedged: 0.65 }; // (hedged: a hedge round it is closed across to the house too)
  // gates: how wide for a person and for a boat on its trailer, the clear ground either side; the odds of one across the
  // front walk by what stands at the street, and across an estate's driveway
  Q.GATE = { walk: 1.1, boat: 2.9, clear: 1.3, drive: 0.75, street: { 'picket fence': 0.8, 'iron fence': 1, 'stone wall': 0.35, 'low hedge': 0.3 } };
  Q.STREET = [['open', 5], ['picket fence', 3], ['low hedge', 3], ['stone wall', 2]];
})(typeof window !== 'undefined' ? window : globalThis);
