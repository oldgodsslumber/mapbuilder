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
    fountain: { label: 'Fountain', sizes: [[2.3, 2.3]], fall: 0.4, house: 0.7, line: 0.7, round: true, must: 'in the middle of its court' },
    trampoline: { label: 'Trampoline', sizes: [[5, 5], [4.2, 4.2]], fall: 0.5, house: 2.5, line: 1.5, round: true, must: 'in sight of the house, clear all round' },
    // (its wall is 4 ft high and its ladder comes away: a fence of its own is not asked for *)
    roundpool: { label: 'Above-ground pool', sizes: [[8.4, 8.4], [7.2, 7.2], [5.6, 5.6]], fall: 0.4, house: 3, line: 2, round: true, walk: true },
    hottub: { label: 'Hot tub', sizes: [[2.6, 2.6]], fall: 0.35, house: 0.4, line: 1.2, walk: true, must: 'a few steps from the back door' },
    hoop: { label: 'Basketball hoop', sizes: [[1, 1]], fall: 0.4, house: 0.1, line: 0.3, front: true, must: 'at the edge of the driveway' },
  });
  Q.ORDER = ['dining', 'tennis', 'pool', 'poolhouse', 'roundpool', 'hoop', 'hottub', 'boat', 'overlook', 'play', 'trampoline', 'fountain', 'open yard', 'orchard', 'flowers', 'vegetables', 'greenhouse', 'firepit', 'gazebo', 'shed', 'sitting', 'kayaks', 'bins', 'clothesline', 'compost', 'woodpile'];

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
  Q.SNUG = { least: [1.8, 1.8], area: 5, line: 0.5 }; // (the least ground still kept open, where a lot has no more)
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
    // the Pacific Northwest: cedar fences, raised beds, a hot tub under the trees, bark paths, less lawn
    northwest: {
      add: { hottub: { entertainer: 0.5, all: 0.18 }, firepit: { entertainer: 0.75, all: 0.35 }, dining: { all: 0.8 }, shed: { all: 0.55 }, compost: { gardener: 0.9, all: 0.2 }, kayaks: { boater: 0.6, all: 0.12 }, trampoline: { family: 0.35 }, hoop: { family: 0.3, all: 0.05 }, clothesline: { all: 0.05 }, woodpile: { all: 0.35 }, sitting: { gardener: 0.7, all: 0.35 } },
      lawn: 1, hedge: 0.6, trim: 1.05, screen: 0.4, street: [['open', 10], ['picket fence', 1.2], ['low hedge', 1.2], ['stone wall', 0.8]], fence: 0.75, fences: [['privacy', 9], ['picket', 1], ['split-rail', 1]],
      mat: { patio: [['concrete', 3], ['flag', 5], ['gravel', 2]], path: [['bark', 4], ['gravel', 4], ['flag', 3]] },
      sheds: [['shingle', '#9a7a58'], ['board', '#5f6f5a'], ['board', '#4a5560'], ['board', '#8a6a4a'], ['shingle', '#8a8478']],
    },
    // the South: a big lawn, a pool dug in, a brick or a poured patio, a boat on its trailer
    south: {
      add: { firepit: { entertainer: 0.6, all: 0.25 }, dining: { all: 0.85 }, trampoline: { family: 0.45, plain: 0.05 }, roundpool: { family: 0.22, plain: 0.08 }, hoop: { family: 0.5, all: 0.12 }, hottub: { entertainer: 0.2, all: 0.04 }, shed: { all: 0.6 }, sitting: { formal: 0.8, gardener: 0.6, all: 0.25 }, clothesline: { all: 0.12 }, woodpile: { all: 0.08 } },
      drop: ['kayaks'], lawn: 1.8, hedge: 0.45, trim: 1, screen: 0.35, street: [['open', 14], ['picket fence', 1], ['low hedge', 1], ['iron fence', 0.5]], fence: 0.6, fences: [['privacy', 7], ['chain-link', 4], ['picket', 1.5], ['wrought-iron', 1]],
      mat: { patio: [['concrete', 5], ['brick', 4], ['flag', 2]], path: [['concrete', 3], ['brick', 3], ['bark', 2], ['flag', 2]] },
      sheds: [['board', '#f1efe8'], ['board', '#8f9a86'], ['board', '#b9a88a'], ['board', '#7c2f2a'], ['board', '#6f7a80']],
    },
    // farm country and its small towns: grass all round, a big vegetable garden, wash on the line, hardly a fence
    rural: {
      add: { vegetables: { gardener: 1, all: 0.45 }, clothesline: { gardener: 0.55, all: 0.35 }, firepit: { entertainer: 0.7, all: 0.35 }, dining: { all: 0.6 }, shed: { all: 0.8 }, woodpile: { all: 0.4 }, compost: { gardener: 0.85, all: 0.15 }, trampoline: { family: 0.45, plain: 0.08 }, roundpool: { family: 0.22, all: 0.06 }, hoop: { family: 0.4, all: 0.1 }, hottub: { entertainer: 0.12 } },
      drop: ['kayaks'], lawn: 2.2, hedge: 0.2, trim: 0.7, screen: 0.15, street: [['open', 16], ['picket fence', 1]], fence: 0.22, fences: [['chain-link', 4], ['picket', 2], ['split-rail', 3], ['privacy', 1.5]],
      mat: { patio: [['concrete', 7], ['gravel', 2], ['brick', 1]], path: [['concrete', 4], ['gravel', 4], ['bark', 1]] },
      sheds: [['board', '#8a2f28'], ['board', '#f1efe8'], ['board', '#9a9a94'], ['board', '#8a7a60']],
    },
    // the mountains: sagebrush, boulders and wildflowers for flower beds, log rails, a fire and a stack of wood
    mountain: {
      add: { firepit: { all: 0.6, entertainer: 0.95 }, hottub: { all: 0.25, entertainer: 0.6 }, woodpile: { all: 0.75 }, dining: { all: 0.75 }, shed: { all: 0.6 }, sitting: { all: 0.35 }, flowers: { all: 0.05, gardener: 0.35 }, greenhouse: { gardener: 0.35 }, kayaks: { boater: 0.8, all: 0.12 }, trampoline: { family: 0.25 }, clothesline: { all: 0.03 } },
      small: { 'open yard': { least: [3, 3], area: 11, line: 0.6 }, 'front yard': { least: [2.2, 2.2], area: 7 } },
      lawn: 1.2, hedge: 0, trim: 0.8, screen: 0, street: [['open', 14], ['log rail', 4], ['stone wall', 0.6]], fence: 0.35, fences: [['buck-and-rail', 5], ['split-rail', 4], ['privacy', 1.5]],
      mat: { patio: [['flag', 6], ['gravel', 3], ['concrete', 1]], path: [['gravel', 5], ['flag', 3], ['bark', 2]] }, sheds: [['board', '#6f5238'], ['board', '#5a4634'], ['shingle', '#7d6a54'], ['board', '#7a3a2e']],
      plants: { house: [['sage', 4], ['juniper', 3], ['wildflower', 2], ['grass', 2]], border: [['sage', 4], ['wildflower', 3], ['rock', 2], ['grass', 3], ['juniper', 2]], front: [['rock', 4], ['sage', 4], ['wildflower', 2], ['grass', 2]], thick: 1.4 },
    },
    // Washington's older streets: brick underfoot, iron at the front, box and azaleas
    capital: {
      add: { dining: { all: 0.75 }, hottub: { entertainer: 0.12 }, trampoline: { family: 0.2 }, hoop: { family: 0.2 }, shed: { all: 0.45 }, clothesline: { all: 0.03 }, sitting: { all: 0.35, formal: 0.8 } },
      drop: ['kayaks'], lawn: 1.2, hedge: 1, trim: 1.2, screen: 0.5, street: [['open', 7], ['iron fence', 4], ['low hedge', 3], ['stone wall', 1.2], ['picket fence', 1.2]], fence: 0.75, fences: [['privacy', 6], ['wrought-iron', 2], ['picket', 2]],
      mat: { patio: [['brick', 6], ['flag', 4]], path: [['brick', 5], ['flag', 4], ['gravel', 1]] },
    },
    // New Orleans: iron and pickets at the walk, a brick patio, ferns, ginger and azaleas in the shade
    orleans: {
      add: { dining: { all: 0.85 }, sitting: { all: 0.4, formal: 0.85 }, hottub: { entertainer: 0.12 }, clothesline: { all: 0.12 }, shed: { all: 0.5 }, firepit: { all: 0.12, entertainer: 0.3 }, vegetables: { all: 0.1 } },
      small: { 'open yard': { least: [4, 4], area: 18, line: 0.6 }, 'front yard': { least: [2.4, 2.4], area: 8 } }, drop: ['kayaks', 'woodpile'], lawn: 1, hedge: 0.5, trim: 1.3, screen: 0.4, street: [['open', 5], ['iron fence', 5], ['picket fence', 4], ['low hedge', 1]], fence: 0.9, fences: [['privacy', 8], ['wrought-iron', 1], ['brick-wall', 1.5], ['picket', 1]],
      mat: { patio: [['brick', 7], ['flag', 3], ['concrete', 1]], path: [['brick', 6], ['flag', 2], ['gravel', 2]] },
      plants: { house: [['fern', 4], ['azalea', 4], ['ginger', 3]], border: [['ginger', 4], ['azalea', 3], ['fern', 3], ['hibiscus', 2]] },
    },
    // Chicago: long narrow lots to an alley, poured concrete, chain link and iron, tomatoes along the fence
    chicago: {
      add: { dining: { all: 0.75 }, vegetables: { gardener: 1, all: 0.15 }, hoop: { family: 0.15 }, roundpool: { family: 0.12, plain: 0.04 }, shed: { all: 0.3 }, clothesline: { all: 0.12 }, firepit: { entertainer: 0.35, all: 0.08 }, sitting: { all: 0.3 } },
      small: { 'open yard': { least: [4, 4], area: 18, line: 0.6 }, 'front yard': { least: [2.2, 2.2], area: 7 } }, drop: ['kayaks', 'boat'], sizes: { dining: [[4.5, 4], [4, 3.4], [3.2, 3.2], [2.8, 2.6]], sitting: [[3.4, 3.4], [3, 2.8], [2.6, 2.4]], vegetables: [[6.2, 3.8], [4.4, 3.2], [3, 1.8], [2.4, 1.5]], flowers: [[4, 3], [3.2, 2.4], [2.4, 1.6]], shed: [[2.4, 1.9], [2.4, 1.6], [1.8, 1.2]] }, near: { vegetables: 0.9, flowers: 0.6, shed: 0.6, sitting: 1 }, lawn: 1.2, hedge: 0.4, trim: 1, screen: 0.3, street: [['open', 9], ['iron fence', 4], ['chain link', 1.5], ['low hedge', 1.5]], fence: 0.9, fences: [['privacy', 5], ['chain-link', 5], ['wrought-iron', 2]],
      mat: { patio: [['concrete', 7], ['brick', 3], ['flag', 1]], path: [['concrete', 8], ['brick', 2]] },
    },
    // Southern California: stucco and block walls, a pool where there is room, plants that need little water
    socal: {
      add: { pool: { entertainer: 0.7, family: 0.5, formal: 0.5, all: 0.25 }, hottub: { entertainer: 0.35, all: 0.1 }, firepit: { entertainer: 0.6, all: 0.25 }, dining: { all: 0.9 }, shed: { all: 0.3 }, trampoline: { family: 0.2 }, hoop: { family: 0.3 }, sitting: { all: 0.35, formal: 0.8 }, clothesline: { all: 0.04 }, kayaks: { boater: 0.6 } },
      drop: ['woodpile'], lawn: 0.8, hedge: 0.6, trim: 1.1, screen: 0.3, street: [['open', 9], ['low hedge', 2], ['picket fence', 1.5], ['stone wall', 0.8]], fence: 0.95, fences: [['block-wall', 5], ['privacy', 6], ['wrought-iron', 0.7]],
      small: { 'open yard': { least: [4, 4], area: 18, line: 0.6 }, 'front yard': { least: [2.4, 2.4], area: 8 } }, sizes: { pool: [[11, 7], [9.5, 6.4], [8.2, 5.8], [7, 5.2]] }, mat: { patio: [['concrete', 4], ['flag', 4], ['brick', 3]], path: [['concrete', 4], ['flag', 3], ['gravel', 3]] },
      plants: { house: [['lavender', 3], ['agave', 2], ['flax', 2], ['lantana', 3], ['bougainvillea', 2]], border: [['bougainvillea', 4], ['flax', 3], ['lavender', 3], ['agave', 2], ['lantana', 3]], front: [['agave', 2], ['flax', 2], ['lavender', 3], ['aeonium', 2]], thick: 0.5 },
    },
    // Hawaii: lava-rock walls, a hedge of hibiscus, ti and ferns by the house, a line for the wash
    island: {
      add: { dining: { all: 0.75 }, clothesline: { all: 0.35 }, kayaks: { boater: 1, all: 0.25 }, shed: { all: 0.45 }, vegetables: { all: 0.2 }, firepit: { entertainer: 0.3, all: 0.08 }, trampoline: { family: 0.2 }, hottub: { entertainer: 0.15 }, sitting: { all: 0.35 }, pool: { entertainer: 0.25, formal: 0.3, all: 0.06 } },
      drop: ['woodpile'], lawn: 1.2, hedge: 1.1, trim: 1.2, screen: 0.45, street: [['open', 7], ['stone wall', 5], ['low hedge', 2.5], ['chain link', 1]], fence: 0.65, fences: [['stone-wall', 5], ['block-wall', 3], ['chain-link', 3], ['privacy', 2]], hedges: 'hedge-hibiscus',
      small: { 'open yard': { least: [4, 4], area: 18, line: 0.6 }, 'front yard': { least: [2.4, 2.4], area: 8 } }, sizes: { pool: [[11, 7], [9.5, 6.4], [8.2, 5.8]] }, mat: { patio: [['concrete', 5], ['flag', 4]], path: [['concrete', 3], ['flag', 4], ['gravel', 2]] },
      plants: { house: [['ti', 5], ['fern', 3], ['hibiscus', 3], ['ginger', 2]], border: [['hibiscus', 4], ['ti', 4], ['ginger', 3], ['fern', 2]] },
    },
    // the desert: gravel, not grass; block walls round the back; agave, cactus and boulders; a pool in the shade of a wall
    desert: {
      add: { pool: { entertainer: 0.75, family: 0.6, formal: 0.55, all: 0.3 }, firepit: { entertainer: 0.7, all: 0.35 }, dining: { all: 0.9 }, hottub: { entertainer: 0.3, all: 0.08 }, shed: { all: 0.25 }, sitting: { all: 0.4 }, hoop: { family: 0.3, all: 0.05 }, trampoline: { family: 0.2 }, clothesline: { all: 0.05 }, flowers: { all: 0 }, vegetables: { gardener: 1, all: 0.03 } },
      drop: ['woodpile', 'kayaks', 'compost'], lawn: 0.8, hedge: 0, trim: 1, screen: 0, street: [['open', 14], ['stone wall', 1], ['iron fence', 0.7]], fence: 1, fences: [['block-wall', 12], ['wrought-iron', 1]],
      small: { 'open yard': { least: [4, 4], area: 18, line: 0.6 }, 'front yard': { least: [2.4, 2.4], area: 8 } }, sizes: { pool: [[11, 7], [9.5, 6.4], [8.2, 5.8], [7, 5.2]] }, mat: { patio: [['concrete', 4], ['flag', 5]], path: [['flag', 4], ['dg', 4], ['concrete', 2]] }, sheds: [['board', '#c2a27c'], ['board', '#b08d6a'], ['board', '#d2bd9a']], soil: 'dg', dry: true,
      plants: { house: [['agave', 4], ['barrel', 3], ['lantana', 4], ['grass', 1.5]], border: [['prickly', 3], ['agave', 3], ['yucca', 3], ['ocotillo', 1.5], ['barrel', 2], ['lantana', 2], ['rock', 2]], front: [['agave', 3], ['barrel', 3], ['rock', 4], ['prickly', 2.5], ['yucca', 2], ['ocotillo', 1.2], ['saguaro', 0.8], ['lantana', 2]], thick: 2 },
    },
    // an old colonial town: the house at the street, board and picket fences, brick and flagstone, flowers and herbs behind
    colonial: {
      add: { flowers: { gardener: 1, formal: 0.8, all: 0.4 }, vegetables: { gardener: 0.8, all: 0.2 }, shed: { all: 0.45 }, woodpile: { all: 0.25 }, firepit: { entertainer: 0.5, all: 0.12 } },
      drop: ['kayaks', 'trampoline', 'roundpool'], lawn: 1.2, hedge: 0.8, trim: 1.2, screen: 0.5, street: [['open', 5], ['picket fence', 5], ['stone wall', 2], ['low hedge', 2]], fence: 0.7, fences: [['picket', 5], ['privacy', 4], ['split-rail', 0.7]],
      mat: { patio: [['brick', 5], ['flag', 4], ['gravel', 1]], path: [['brick', 4], ['flag', 3], ['gravel', 2]] },
    },
    // an older eastern street, any region's plain house: small lots, a fence, a little of everything
    eastern: {
      add: { trampoline: { family: 0.25 }, roundpool: { family: 0.15, all: 0.04 }, hoop: { family: 0.35, all: 0.06 }, hottub: { entertainer: 0.15 }, shed: { all: 0.55 }, clothesline: { all: 0.15 } },
      drop: ['kayaks'], lawn: 1.2, hedge: 0.7, trim: 1, screen: 0.5, street: [['open', 9], ['picket fence', 2], ['low hedge', 2], ['iron fence', 0.8], ['stone wall', 0.6]], fence: 0.65, fences: [['privacy', 5], ['chain-link', 4], ['picket', 3], ['vinyl-privacy', 2]],
      mat: { patio: [['concrete', 4], ['flag', 3], ['brick', 3]], path: [['concrete', 3], ['flag', 3], ['brick', 2], ['gravel', 1]] },
    },
    // a city row: from party wall to party wall, reached through the house. A table outside the back door, beds down both
    // walls, the ground between them paved for most (paved: how often the open yard is a court, not grass), a seat at the end
    city: {
      add: { dining: { all: 0.9 }, sitting: { formal: 0.75, gardener: 0.6, all: 0.4 }, flowers: { formal: 1, all: 0.12 }, vegetables: { gardener: 1, all: 0.06 }, shed: { all: 0.2 }, hottub: { entertainer: 0.08 }, bins: { all: 0.45 } },
      drop: ['kayaks', 'boat', 'woodpile', 'play', 'trampoline', 'roundpool', 'pool', 'hoop', 'firepit', 'compost', 'clothesline'], lawn: 0.25, hedge: 0, trim: 1.3, screen: 0.95, street: [['iron fence', 9], ['open', 4], ['low hedge', 1]], fence: 1, fences: [['brick-wall', 5], ['privacy', 6], ['wrought-iron', 0.6]],
      small: { 'open yard': { least: [2.3, 2.3], area: 7, line: 1.2 }, 'front yard': { least: [1.6, 1.6], area: 4 } }, paved: 0.7, sizes: { dining: [[4.4, 3.4], [3.6, 3.2], [3.2, 3], [2.8, 2.6]], sitting: [[3, 2.8], [2.6, 2.4], [2.4, 2.2]], vegetables: [[4, 2.2], [3, 1.8], [2.4, 1.5]], flowers: [[4, 3.2], [3.2, 3], [3, 2.2], [2.4, 1.6]], shed: [[2.4, 1.6], [1.8, 1.2]], bins: [[1.5, 0.9]], hottub: [[2.2, 2.2]] }, mat: { patio: [['brick', 5], ['flag', 6], ['gravel', 1]], path: [['brick', 4], ['flag', 4]] }, sheds: [['board', '#4a5560'], ['board', '#5f6f5a'], ['board', '#8a7a68']],
    },
    // San Francisco and San Diego rows: a board fence, poured or laid paving, what stands dry summers and fog
    westrow: {
      add: { dining: { all: 0.9 }, sitting: { all: 0.45, formal: 0.8 }, flowers: { formal: 1 }, vegetables: { gardener: 1, all: 0.1 }, shed: { all: 0.25 }, hottub: { entertainer: 0.2, all: 0.03 }, bins: { all: 0.35 } },
      drop: ['kayaks', 'boat', 'woodpile', 'play', 'trampoline', 'roundpool', 'pool', 'hoop', 'firepit', 'compost', 'clothesline'], lawn: 0.25, hedge: 0, trim: 1.3, screen: 0.95, street: [['open', 10], ['iron fence', 2], ['low hedge', 1]], fence: 1, fences: [['privacy', 9], ['block-wall', 1.5]],
      small: { 'open yard': { least: [2.3, 2.3], area: 7, line: 1.2 }, 'front yard': { least: [1.6, 1.6], area: 4 } }, paved: 0.6, sizes: { dining: [[4.4, 3.4], [3.6, 3.2], [3.2, 3], [2.8, 2.6]], sitting: [[3, 2.8], [2.6, 2.4], [2.4, 2.2]], vegetables: [[4, 2.2], [3, 1.8], [2.4, 1.5]], flowers: [[4, 3.2], [3.2, 3], [3, 2.2], [2.4, 1.6]], shed: [[2.4, 1.6], [1.8, 1.2]], bins: [[1.5, 0.9]], hottub: [[2.2, 2.2]] }, mat: { patio: [['concrete', 4], ['flag', 4], ['brick', 3], ['gravel', 2]], path: [['flag', 4], ['gravel', 3]] }, sheds: [['board', '#8a6a4a'], ['board', '#5f6f5a'], ['shingle', '#9a7a58']],
      plants: { house: [['lavender', 3], ['flax', 3], ['aeonium', 3], ['azalea', 2]], border: [['flax', 3], ['fern', 3], ['azalea', 3], ['lavender', 2], ['aeonium', 2], ['bougainvillea', 1]], front: [['aeonium', 3], ['flax', 2], ['lavender', 3]], thick: 1 },
    },
  };
  // (old lanes, 3 to 5 m behind the house: a court with a table or a few pots in it, and little else)
  Q.YARDS.lane = Object.assign({}, Q.YARDS.city, { add: { dining: { all: 0.7 }, vegetables: { gardener: 0.4, all: 0 }, flowers: { formal: 0.5, all: 0 }, sitting: { all: 0.6 }, bins: { all: 0 }, hottub: { all: 0 }, shed: { all: 0 } }, drop: [...Q.YARDS.city.drop, 'bins', 'shed', 'hottub', 'vegetables', 'flowers'], trim: 0.8, screen: 0.5, paved: 0.95,
    small: { 'open yard': { least: [1.7, 1.7], area: 4, line: 0.35 }, 'front yard': { least: [1.6, 1.6], area: 4 } }, sizes: { dining: [[3.2, 2.8], [2.8, 2.5], [2.5, 2.3]], sitting: [[2.4, 2.2], [2.1, 1.6], [1.6, 2.1]] }, near: { sitting: 0.3 } }); // (near: how close to the house and the walls a thing may stand)
  // (the French Quarter: a courtyard behind the house or in its angle, flagged or bricked from wall to wall, a fountain,
  // iron furniture and big ferns; courtyard: what is in the house's own angle counts as behind it)
  Q.YARDS.quarter = Object.assign({}, Q.YARDS.city, { courtyard: true, crown: 2.1, add: { dining: { all: 0.7 }, fountain: { formal: 0.9, entertainer: 0.6, all: 0.35 }, sitting: { all: 0.55, formal: 0.8 }, flowers: { all: 0 }, vegetables: { all: 0 }, bins: { all: 0.25 }, hottub: { all: 0 }, shed: { all: 0.05 } }, drop: [...Q.YARDS.city.drop, 'vegetables', 'flowers', 'hottub'], trim: 1.2, screen: 0.95, paved: 1, fences: [['brick-wall', 1]], street: [['open', 1]],
    small: { 'open yard': { least: [1.8, 1.8], area: 4.5, line: 0.6 }, 'front yard': { least: [1.6, 1.6], area: 4 } }, near: { sitting: 0.4 }, sizes: Object.assign({}, Q.YARDS.city.sizes, { sitting: [[3, 2.8], [2.6, 2.4], [2.1, 1.6], [1.6, 2.1]] }), mat: { patio: [['flag', 6], ['brick', 5]], path: [['flag', 1]] },
    plants: { house: [['fern', 4], ['ti', 3], ['azalea', 2]], border: [['ginger', 5], ['fern', 4], ['ti', 3], ['azalea', 3], ['bougainvillea', 2]] } });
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
  // (by region: who lives in each, then how often a garage stands out back, for one car and for two)
  const add = (yard, list) => { for (const [id, who, garage] of list) Q.HOUSES[id] = { yard, who, garage }; };
  add('northwest', [['pnw-rambler', [4, 3, 3, 1.5, 0.5, 3], [0.12, 0.1]], ['pnw-split-entry', [2, 3, 5, 1.5, 0.3, 3], [0.08, 0.08]], ['pnw-craftsman-two-storey', [3, 4, 5, 1, 1, 2], [0.05, 0.1]], ['pnw-craftsman-bungalow', [6, 3, 2, 0.5, 1.5, 2], [0.35, 0.08]], ['pnw-old-foursquare', [5, 3, 3, 0.5, 1.5, 2], [0.35, 0.08]], ['pnw-skinny-house', [3, 4, 2, 0.3, 0.5, 4], [0.05, 0]], ['pnw-contemporary', [2, 6, 3, 1, 3, 1], [0, 0.1]], ['pnw-lodge-house', [3, 5, 3, 2, 1, 2], [0, 0.15]]]);
  add('south', [['sgf-brick-ranch', [3, 3, 4, 2, 0.7, 4], [0.1, 0.2]], ['sgf-acadian-cottage', [3, 4, 4, 1.5, 1, 3], [0.1, 0.2]], ['sgf-two-storey-brick', [2, 5, 5, 1, 1, 2], [0, 0.1]], ['sgf-raised-cottage', [5, 3, 2, 1, 1.5, 3], [0.25, 0.05]], ['sgf-stilt-house', [1, 5, 2, 6, 0.3, 2], [0, 0]], ['sgf-greek-revival', [2, 4, 2, 0.5, 5, 1], [0, 0.35]], ['sgf-acadian-estate', [3, 5, 4, 1, 3, 1], [0, 0.35]]]);
  add('rural', [['rfl-victorian-farmhouse', [6, 2, 3, 0.5, 1.5, 3], [0.15, 0.4]], ['rfl-brick-farmhouse', [6, 2, 3, 0.5, 1, 3], [0.15, 0.4]], ['rfl-i-house', [6, 1.5, 3, 0.5, 0.5, 4], [0.25, 0.25]], ['rfl-rural-ranch', [4, 3, 4, 1.5, 0.3, 4], [0.1, 0.35]], ['rfl-manufactured-home', [3, 2, 4, 1, 0, 6], [0.15, 0.05]], ['rfl-gable-front', [5, 2, 3, 0.7, 0.7, 3], [0.35, 0.15]], ['rfl-town-foursquare', [5, 2, 3, 0.5, 1, 3], [0.35, 0.2]], ['rfl-town-bungalow', [5, 2, 3, 0.7, 0.7, 3], [0.35, 0.15]]]);
  add('colonial', [['colonial-house', [5, 2, 3, 0.5, 2, 3], [0.15, 0.03]]]);
  add('mountain', [['jht-log-cabin', [3, 3, 3, 1, 0, 3], [0.2, 0.1]], ['jht-bungalow', [4, 3, 3, 1, 0.5, 3], [0.25, 0.1]], ['jht-mountain-house', [2, 5, 3, 1.5, 0.5, 2], [0.1, 0.2]], ['jht-duplex', [2, 3, 3, 1, 0, 5], [0.05, 0.05]], ['jht-timber-estate', [2, 6, 3, 1, 1.5, 1], [0, 0.2]], ['jhv-homestead', [5, 2, 3, 1, 0, 4], [0.2, 0.3]], ['jhv-ranch-house', [3, 3, 4, 2, 0, 4], [0.1, 0.25]], ['jhv-mountain-modern', [2, 6, 2, 1, 1, 2], [0, 0.1]], ['jtv-chalet', [2, 5, 3, 1.5, 0, 2], [0.05, 0.15]], ['jtv-mountain-home', [2, 6, 3, 1, 0.5, 2], [0, 0.15]]]);
  add('capital', [['dcr-queen-anne-house', [4, 3, 3, 0, 3, 2], [0.2, 0]], ['dcr-brick-foursquare', [4, 3, 4, 0, 2, 3], [0.25, 0.05]], ['dcr-semi-pair', [4, 2, 4, 0, 1, 4], [0.1, 0]]]);
  // (the Garden District's great houses: cast iron along the sidewalk, and down the sides of many)
  Q.YARDS.garden = { ...Q.YARDS.orleans, street: [['iron fence', 14], ['open', 1.5], ['low hedge', 1]], fence: 0.95, screen: 0.3, fences: [['wrought-iron', 6], ['brick-wall', 3], ['privacy', 2.5]] };
  add('garden', [['ngd-raised-center-hall', [3, 4, 3, 0, 4, 1], [0.1, 0.05]], ['ngd-queen-anne-villa', [3, 4, 2, 0, 5, 0.5], [0, 0.2]], ['ngd-italianate-villa', [2, 4, 2, 0, 6, 0.5], [0, 0.2]], ['ngd-greek-mansion', [2, 5, 2, 0, 6, 0.5], [0, 0.2]]]);
  add('orleans', [['nsg-single-shotgun', [4, 3, 1.5, 0, 0.7, 4], [0, 0]], ['nsg-side-gallery-shotgun', [4, 3, 1.5, 0, 1, 3], [0, 0]], ['nsg-creole-cottage', [4, 3, 2, 0, 1, 3], [0, 0]], ['nsg-double-shotgun', [3, 3, 2, 0, 0.4, 5], [0, 0]], ['nsg-craftsman-shotgun', [4, 3, 2, 0, 0.7, 3], [0, 0]], ['nsg-camelback', [3, 3, 3, 0, 0.7, 3], [0, 0]], ['nsg-eastlake-double', [3, 3, 3, 0, 1.5, 3], [0.1, 0]], ['nsg-raised-center-hall', [3, 4, 3, 0, 4, 1], [0.1, 0.05]], ['ngd-craftsman-bungalow', [4, 3, 3, 0, 1, 3], [0.15, 0]], ['ngd-raised-basement-bungalow', [4, 3, 3, 0, 1, 3], [0.15, 0]], ['ngd-double-gallery-house', [3, 4, 3, 0, 4, 1], [0.05, 0]], ['ngd-camelback-double', [3, 3, 3, 0, 0.7, 3], [0, 0]], ['ngd-colonial-revival', [3, 3, 4, 0, 3, 2], [0.1, 0]]]);
  add('chicago', [['chf-frame-cottage', [4, 2, 2, 0, 0.5, 4], [0, 0]], ['chf-brick-cottage', [4, 2, 2, 0, 0.7, 4], [0, 0]], ['chf-frame-victorian', [4, 3, 2, 0, 1, 3], [0, 0]], ['chf-greystone-two-flat', [3, 3, 2, 0, 0.7, 4], [0, 0]], ['chf-three-flat', [2, 4, 2, 0, 0.3, 5], [0, 0]], ['chf-frame-two-flat', [3, 3, 2, 0, 0.3, 5], [0, 0]], ['chf-brick-two-flat', [3, 3, 2, 0, 0.5, 4], [0, 0]], ['chf-classical-house', [2, 4, 3, 0, 4, 1], [0, 0]], ['chf-queen-anne-mansion', [2, 4, 2, 0, 5, 0.5], [0, 0]], ['chf-greystone-house', [2, 4, 3, 0, 4, 1], [0, 0]], ['chb-bungalow', [5, 2, 3, 0, 0.7, 4], [0, 0]], ['chb-cape-cod', [4, 2, 4, 0, 0.5, 4], [0, 0]], ['chb-brick-georgian', [4, 2, 4, 0, 1, 3], [0, 0]], ['chb-belt-two-flat', [3, 3, 3, 0, 0.3, 5], [0, 0]], ['chb-duplex', [2, 2, 4, 0, 0, 5], [0, 0]], ['chb-tudor-house', [3, 3, 4, 0, 3, 1], [0, 0.2]], ['chb-prairie-house', [3, 4, 3, 0, 3, 1], [0, 0.2]]]);
  add('socal', [['laf-spanish-bungalow', [4, 4, 3, 0, 1.5, 3], [0.35, 0.1]], ['laf-craftsman-bungalow', [4, 4, 3, 0, 1, 3], [0.35, 0.1]], ['laf-spanish-duplex', [2, 3, 3, 0, 1, 4], [0.1, 0.2]], ['laf-hillside-modern', [1, 7, 2, 0, 1, 1], [0, 0]], ['laf-spanish-estate', [1.5, 5, 2, 0, 5, 0], [0, 0.3]], ['lad-hill-victorian', [4, 3, 2, 0, 2, 3], [0.05, 0]], ['sdb-beach-cottage', [3, 4, 2, 2, 0.3, 3], [0.05, 0]], ['sdb-spanish-bungalow', [4, 3, 3, 1, 1, 3], [0.1, 0]], ['sdb-craftsman', [4, 3, 3, 1, 1, 3], [0.1, 0]], ['sdb-beach-duplex', [1.5, 4, 1, 2, 0, 5], [0, 0]], ['sdb-skinny-house', [2, 5, 2, 1, 0.5, 2], [0, 0]], ['sdb-spanish-villa', [2, 5, 2, 0.5, 4, 1], [0, 0.1]], ['sdb-bluff-modern', [1, 7, 2, 0.5, 1, 1], [0, 0]], ['sdd-victorian-house', [4, 3, 2, 0, 2, 2], [0, 0]]]);
  add('island', [['hnn-plantation-cottage', [5, 2, 3, 1.5, 0, 4], [0.05, 0]], ['hnn-block-house', [3, 2, 4, 1.5, 0, 4], [0.05, 0]], ['hnn-ohana-house', [3, 2, 5, 1.5, 0, 4], [0, 0]], ['hnn-plantation-manager-house', [3, 3, 3, 1, 4, 1], [0.1, 0.1]], ['hnn-regional-estate', [2, 6, 3, 1, 3, 1], [0, 0.1]], ['hnw-beach-cottage', [3, 4, 2, 3, 0, 3], [0, 0]], ['hnw-regional-house', [2, 5, 3, 1.5, 2, 1.5], [0, 0]]]);
  // (Okinawa's foreign houses: built for American families off base, on American lawns; now half of them let to locals)
  Q.YARDS.offbase = { ...Q.YARDS.island, sizes: { pool: [[11, 7], [9.5, 6.4], [8.2, 5.8], [7, 5.2]] }, lawn: 1.5, hedge: 0.7, trim: 0.8, screen: 0.3, street: [['open', 8], ['chain link', 3], ['low hedge', 2.5], ['stone wall', 1]], fence: 0.6, fences: [['chain-link', 6], ['block-wall', 5]], styles: { 'stone wall': 'block-wall-low', 'low hedge': 'hedge-hibiscus' } };
  // (the resort villas on the same coast: let with a pool, nearly every one; walled or hedged from the road)
  Q.YARDS.resort = { ...Q.YARDS.offbase, add: { ...Q.YARDS.offbase.add, pool: { all: 0.95 }, hottub: { all: 0.1 }, clothesline: { all: 0 }, vegetables: { gardener: 1, all: 0 } }, street: [['stone wall', 5], ['low hedge', 4], ['open', 3]], fence: 0.9, fences: [['block-wall', 1]] };
  add('offbase', [['okc-foreign-house', [2, 4, 5, 1, 0.5, 3], [0, 0]], ['okc-pastel-house', [4, 2, 4, 0.5, 0, 4], [0, 0]], ['okc-foreign-duplex', [2, 3, 4, 0.5, 0, 4], [0, 0]], ['okc-foreign-terrace', [3, 3, 3, 0, 0, 5], [0, 0]]]);
  add('resort', [['okc-resort-villa', [1, 7, 2, 1, 2, 1], [0, 0]]]);
  add('desert', [['dsw-tile-ranch', [2, 4, 5, 0, 0.5, 3], [0, 0]], ['dsw-pueblo-revival', [2, 5, 2, 0, 1, 2], [0, 0.05]], ['dsw-two-storey-tract', [1.5, 4, 6, 0, 0.3, 3], [0, 0]], ['dsw-block-ranch', [3, 3, 3, 0, 0, 5], [0.05, 0]], ['dsw-patio-home', [2, 4, 1, 0, 0.5, 5], [0, 0]], ['dsw-casita-duplex', [2, 3, 2, 0, 0, 5], [0, 0]], ['dsw-desert-contemporary', [1, 7, 2, 0, 1, 1], [0, 0]], ['dsw-hacienda', [2, 6, 2, 0, 3, 1], [0, 0.1]], ['lvs-block-ranch', [2, 4, 4, 0, 0, 5], [0.05, 0]], ['lvs-duplex', [1, 3, 3, 0, 0, 5], [0, 0]], ['lvs-desert-modern', [1, 7, 2, 0, 1, 1], [0, 0]], ['lvs-desert-ranch', [2, 5, 3, 0, 1, 2], [0, 0.1]], ['lvv-tile-ranch', [2, 4, 5, 0, 0.3, 3], [0, 0]], ['lvv-two-storey-tract', [1.5, 4, 6, 0, 0.3, 3], [0, 0]], ['lvv-townhome', [1, 4, 1.5, 0, 0, 5], [0, 0]], ['lvv-patio-home', [2, 4, 1, 0, 0.3, 5], [0, 0]], ['lvv-mediterranean-estate', [1, 6, 3, 0, 4, 0.5], [0, 0.1]]]);
  // (three-deckers: a chain-link fence round the yard, more often than not, and along the sidewalk)
  Q.YARDS.decker = { ...Q.YARDS.eastern, screen: 0.12, hedge: 0.25, street: [['open', 6], ['chain link', 6], ['iron fence', 0.8], ['low hedge', 1]], fence: 0.85, fences: [['chain-link', 11], ['privacy', 2.5], ['picket', 0.8]] };
  add('decker', [['btd-two-decker', [4, 2, 3, 0, 0.3, 5], [0.1, 0]], ['btd-three-decker', [3, 3, 3, 0, 0, 6], [0, 0]], ['btd-queen-anne-decker', [4, 2, 3, 0, 1, 4], [0, 0]], ['btd-six-family', [3, 3, 3, 0, 0, 6], [0, 0]]]);
  add('eastern', [['cnu-mill-duplex', [3, 2, 4, 0, 0, 5], [0.1, 0]], ['cnu-perfect-six', [2, 3, 3, 0, 0, 6], [0, 0]], ['nyo-semi-detached', [4, 3, 4, 0, 0.7, 3], [0.1, 0]], ['single-family', [3, 3, 4, 0.5, 1, 3], [0.2, 0.1]], ['mansion', [2, 5, 3, 0, 5, 1], [0, 0.4]], ['btd-cape', [4, 2, 4, 0.5, 0.7, 4], [0.25, 0.05]], ['btd-mansard-cottage', [4, 2, 3, 0, 1, 3], [0.15, 0]], ['btd-workers-cottage', [4, 2, 3, 0, 0.5, 4], [0.12, 0]], ['btd-queen-anne-house', [4, 3, 3, 0, 4, 1.5], [0.3, 0.1]], ['btd-colonial-revival', [3, 4, 4, 0, 3, 2], [0.25, 0.2]], ['cnu-italianate-villa', [3, 3, 2, 0, 5, 1], [0.2, 0.2]], ['nyo-frame-house', [4, 3, 3, 0, 0.5, 4], [0.3, 0.02]], ['nyo-tudor-house', [3, 4, 3, 0, 4, 1.5], [0.25, 0.15]]]);
  // (rows and town houses of a city; the big ones a formal garden more often)
  const row = [4, 4, 2.5, 0, 2, 4], town = [2, 4, 2, 0, 6, 1.5], lane = [3, 4, 1, 0, 1, 5], each = (l, who) => l.map((id) => [id, who, [0, 0]]);
  add('city', [...each(['cnu-italianate-row', 'colonial-row', 'dcr-bay-front-row', 'dcr-porch-front-row', 'dcr-romanesque-row', 'dcr-second-empire-row', 'dcd-leftover-row', 'dcf-modernist-townhouse', 'dcf-infill-townhouse', 'nyc-brownstone-row', 'nyc-italianate-row', 'nyc-neo-grec-row', 'nyo-brick-row', 'nyo-tudor-row', 'nyo-garage-row', 'bbr-back-bay-row', 'bbr-back-bay-flat-row', 'bbr-south-end-bowfront', 'bbr-greek-revival-row', 'bbr-south-end-flat', 'chl-brick-row', 'chl-new-townhouse-row'], row),
    ...each(['nyc-mansion-row', 'bbr-limestone-townhouse', 'bbr-back-bay-mansion', 'dcr-romanesque-mansion', 'dcr-beaux-arts-mansion', 'dcr-georgian-revival-house', 'dcd-beaux-arts-townhouse', 'dcd-federal-mansion', 'chl-georgian-town-mansion', 'chl-gold-coast-mansion'], town), ...each(['dcd-alley-row', 'dcf-alley-cottage', 'dcr-federal-row', 'nyc-carriage-house'], lane)]);
  add('lane', each(['bdt-federal-lane-house', 'bdt-early-wood-house', 'bbr-beacon-hill-row', 'bdt-federal-square-row'], lane));
  add('quarter', each(['nfq-creole-cottage', 'nfq-two-bay-cottage', 'nfq-creole-townhouse', 'nfq-double-gallery-townhouse', 'nfq-greek-townhouse', 'nfq-american-townhouse', 'nfq-courtyard-mansion'], [2, 4, 0.5, 0, 4, 3]));
  add('westrow', [...each(['sfr-italianate-row', 'sfr-stick-row', 'sfr-queen-anne-row', 'sfr-sunset-stucco', 'sfr-marina-stucco', 'sfr-edwardian-flats', 'sdd-row-townhome'], row), ...each(['sfr-edwardian-villa', 'sfr-queen-anne-mansion'], town)]);
  // (houses of a few homes, landlord and tenants: the same yards, mostly kept simply)
  add('eastern', each(['cne-two-family', 'cne-three-family'], [3, 3, 3, 0, 0, 6])); add('orleans', each(['nsg-double-gallery-double', 'ngd-double-gallery-double'], [3, 3, 2, 0, 1.5, 4])); add('desert', each(['lvs-fourplex'], [2, 3, 3, 0, 0, 6]));
  add('city', each(['northeast-colonial-double-house', 'northeast-colonial-federal-row', 'townhouse'], row)); add('quarter', each(['nfq-townhouse-row'], [2, 4, 0.5, 0, 3, 4]));
  add('mountain', each(['jtv-townhomes', 'jtv-cabin-condos'], [2, 5, 2, 0.5, 0, 4])); add('desert', each(['dsw-sonoran-row'], [3, 5, 1.5, 0, 1.5, 3])); add('capital', each(['dcf-embassy-house', 'dcf-official-residence'], [1, 4, 1.5, 0, 7, 0])); add('colonial', [['northeast-colonial-mansion', [2, 4, 2, 0, 7, 0.5], [0, 0.25]]]);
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
  Q.GATE = { walk: 1.1, boat: 2.9, clear: 1.3, drive: 0.75, street: { 'picket fence': 0.8, 'iron fence': 1, 'log rail': 0.2, 'chain link': 1, 'stone wall': 0.35, 'low hedge': 0.3 } };
  Q.STREET = [['open', 5], ['picket fence', 3], ['low hedge', 3], ['stone wall', 2]];
})(typeof window !== 'undefined' ? window : globalThis);
