/* The rules for a farm's lot: what it is made of, how big each part is, what each sort of farm has.
 * js/farm-carve.js lays a lot out by these. Meters. A lot's frame: u along the road, v back from it.
 * Sizes marked * are looked up; the rest are ours.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.farmRules = {});
  Q.EDGE = 2.4;                       // (what is left along the lot's line, for a hedge or a fence)
  Q.LANE = 4.6; Q.TRACK = 4; Q.PATH = 1.6; // (the farm lane, gravel; a grass track to the fields; on foot)
  Q.GATE = 4.3; Q.WICKET = 1.2;       // * (14 ft, a tractor's; a person's)
  Q.TURN = 15;                        // * (a tractor and trailer turn in 13 m: the least a yard may be, either way)
  Q.STALL = [2.8, 5.4, 7.3];          // * (a car on grass or gravel, and the 24 ft aisle between two rows)
  Q.NEAR = { hens: 50, garden: 45, compost: 45 }; // (from the house; compost from the barn)
  Q.OFF = { bees: 24, barn: 26, animals: 9 };     // (at least this far: bees from the house, stand and cars; a barn and animals from the house)
  Q.LEFT = 0.06;                      // (at most this much of the lot may be nothing in particular)

  // Every kind of area. fence: what stands round it; by: who comes in, by a tractor's gate or a person's.
  Q.AREAS = {
    house: { label: 'Farmhouse' }, 'house yard': { label: 'House yard' }, drive: { label: 'Drive' }, lane: { label: 'Farm lane' }, track: { label: 'Track' }, path: { label: 'Path' },
    stand: { label: 'Farm stand' }, parking: { label: 'Parking' }, picnic: { label: 'Picnic tables' }, 'farm sign': { label: 'Sign' }, wagonstop: { label: 'Hay ride stop' },
    court: { label: 'Barnyard' }, barn: { label: 'Barn' }, shed: { label: 'Machine shed' }, silo: { label: 'Silo' }, bins: { label: 'Grain bins' }, hayshed: { label: 'Hay shed' }, workshop: { label: 'Workshop' }, milkhouse: { label: 'Milk house' },
    compost: { label: 'Compost' }, woodpile: { label: 'Woodpile' }, stack: { label: 'Stacked bales' }, fuel: { label: 'Fuel tank' }, coldstore: { label: 'Cold store' }, bays: { label: 'Soil and mulch bays' }, potting: { label: 'Potting shed' }, baler: { label: 'Shake and wrap' },
    implements: { label: 'Plows and wagons' }, tree: { label: 'Shade tree' }, garden: { label: 'Garden', fence: 'picket fence', by: 'foot' }, hens: { label: 'Hen yard', fence: 'wire fence', by: 'foot' }, herbs: { label: 'Cut flowers', by: 'foot' }, homeorchard: { label: 'Home orchard' }, bees: { label: 'Beehives' }, clothesline: { label: 'Clothesline' },
    corral: { label: 'Corral', fence: 'pole fence', by: 'tractor' }, arena: { label: 'Riding ring', fence: 'pole fence', by: 'tractor' }, paddock: { label: 'Paddock', fence: 'board fence', by: 'tractor' }, pasture: { label: 'Pasture', fence: 'wire fence', by: 'tractor' }, goats: { label: 'Goats and sheep', fence: 'board fence', by: 'tractor' },
    pond: { label: 'Farm pond' }, windbreak: { label: 'Windbreak' }, cabin: { label: 'Cabin' }, green: { label: 'Green' }, firepit: { label: 'Fire pit' }, storehouse: { label: 'Storehouse' }, field: { label: 'Field' }, hoops: { label: 'Hoop houses' }, beds: { label: 'Potted plants' }, display: { label: 'Display beds' },
  };
  Q.CROPS = { apples: 'Apple trees', pumpkins: 'Pumpkins', corn: 'Corn', hay: 'Hay', firs: 'Christmas trees', seedlings: 'Fir seedlings', blueberries: 'Blueberries', strawberries: 'Strawberries', saplings: 'Young trees', sunflowers: 'Sunflowers', maze: 'Corn maze', wheat: 'Wheat', beans: 'Soybeans', cane: 'Sugarcane', rice: 'Rice', tea: 'Tea', persimmons: 'Persimmons and pears', vegetables: 'Vegetables' };

  // What stands round a barnyard: [along the yard, back from it], the side it likes (outer: across from the lane).
  Q.YARD = {
    barn: { size: [[14, 26], [13, 21], [12, 17]], at: 'outer' }, dairybarn: { as: 'barn', size: [[17, 34], [16, 27], [14, 21]], at: 'outer' }, shed: { size: [[24, 10], [18, 9], [13, 8]], at: 'back' }, hayshed: { size: [[18, 9], [13, 8]], at: 'back' }, workshop: { size: [[10, 8], [8, 7]], at: 'back' }, potting: { size: [[14, 8], [10, 7]], at: 'back' }, coldstore: { size: [[9, 7], [7, 6]], at: 'back' },
    milkhouse: { size: [[7, 6]], at: 'outer' }, silo: { size: [[6.4, 6.4]], at: 'outer' }, bins: { size: [[21, 6.6], [14, 6.6], [7, 6.6]], at: 'front' }, stack: { size: [[8, 4], [5, 4]], at: 'front' }, fuel: { size: [[3.4, 2]], at: 'front' }, compost: { size: [[8, 4], [5, 3.4]], at: 'outer' }, bays: { size: [[13, 4.6], [9, 4.6]], at: 'front' }, woodpile: { size: [[5, 1.6]], at: 'front' }, baler: { size: [[6, 4]], at: 'front' },
  };

  // Each sort of farm. shop: people come and buy (stand, parking for so many cars); yard: what stands round the barnyard
  // (a number after it: the odds); small: by the house; animals: [kind, weight]; front: what fills the front beside the
  // stand; fields: [crop, weight], `first` the one nearest the stand; extra: odds.
  const K = (o) => Object.assign({ house: 'Farmhouse', shop: null, small: ['garden', 'hens', 'homeorchard'], extra: {}, animals: [], front: [] }, o);
  Q.FARMS = {
    orchard: K({ label: 'Apple orchard', shop: { size: [11, 8], cars: [14, 26] }, yard: ['barn', 'coldstore', ['shed', 0.7], ['stack', 0.5], 'compost'], animals: [['goats', 3], ['paddock', 2], ['apples', 3]], front: ['pumpkins', 'sunflowers', 'apples'], first: ['pumpkins', 'apples'], fields: [['apples', 7], ['hay', 1], ['corn', 0.7]], extra: { bees: 0.9, pond: 0.35, picnic: 0.8, wagonstop: 0.7 } }),
    pumpkins: K({ label: 'Pumpkin patch', shop: { size: [9, 6], cars: [20, 34] }, yard: ['barn', ['shed', 0.8], 'stack', 'compost'], animals: [['goats', 4], ['paddock', 1], ['pumpkins', 2]], front: ['pumpkins', 'sunflowers'], first: ['pumpkins'], fields: [['pumpkins', 4], ['maze', 1.5], ['corn', 1.2], ['hay', 1.2]], extra: { picnic: 0.9, wagonstop: 1, pond: 0.25, bees: 0.2 } }),
    treefarm: K({ label: 'Christmas tree farm', shop: { size: [13, 9], label: 'Barn shop', cars: [16, 28] }, yard: ['shed', 'baler', ['stack', 0.4], ['workshop', 0.5]], animals: [['paddock', 1], ['firs', 4]], front: ['firs', 'seedlings'], first: ['firs'], fields: [['firs', 6], ['seedlings', 1.6]], small: ['garden', 'homeorchard', 'hens'], extra: { wagonstop: 0.8, firepit: 0.9, pond: 0.3 } }),
    berries: K({ label: 'Berry farm', shop: { size: [8, 6], cars: [12, 22] }, yard: ['barn', 'coldstore', ['shed', 0.5], 'compost'], animals: [['goats', 2], ['paddock', 1], ['blueberries', 3]], front: ['strawberries', 'sunflowers'], first: ['strawberries', 'blueberries'], fields: [['blueberries', 4], ['strawberries', 2.6], ['apples', 1]], extra: { bees: 0.95, picnic: 0.8, pond: 0.5 } }),
    nursery: K({ label: 'Plant nursery', nursery: true, shop: { size: [13, 9], label: 'Shop', cars: [16, 26] }, yard: ['potting', 'bays', ['shed', 0.7], 'compost'], front: ['display'], first: ['beds'], fields: [['saplings', 4], ['beds', 1.4]], small: ['garden', 'homeorchard'], extra: { pond: 0.4, bees: 0.2 } }),
    hay: K({ label: 'Hay farm', shop: { size: [15, 11], label: 'Hay barn', cars: [0, 0] }, yard: ['barn', 'shed', 'stack', ['fuel', 0.7], ['silo', 0.4]], animals: [['pasture', 3], ['paddock', 2]], front: ['stack', 'hay'], first: ['hay'], fields: [['hay', 5], ['corn', 1.5]], extra: { pond: 0.4 } }),
    dairy: K({ label: 'Dairy farm', shop: { size: [15, 11], label: 'Hay barn', cars: [0, 0] }, yard: ['dairybarn', 'milkhouse', 'silo', 'shed', ['fuel', 0.7], 'compost'], animals: [['paddock', 2], ['pasture', 4]], front: ['hay', 'pasture'], first: ['pasture'], fields: [['pasture', 4], ['corn', 2], ['hay', 2]], extra: { pond: 0.6 } }),
    grain: K({ label: 'Grain farm', shop: { size: [20, 14], label: 'Machine shed', cars: [0, 0] }, yard: ['bins', 'barn', 'shed', 'fuel', ['workshop', 0.7]], animals: [['pasture', 1], ['beans', 1.5]], front: ['corn', 'beans'], first: ['corn'], fields: [['corn', 4], ['beans', 3], ['wheat', 2]], extra: { } }),
    ranch: K({ label: 'Cattle ranch', west: true, house: 'Ranch house', shop: { size: [14, 9], label: 'Hay shed', cars: [0, 0] }, yard: ['barn', ['hayshed', 0.6], ['workshop', 0.6], 'fuel', 'stack'], animals: [['corral', 5], ['paddock', 2]], front: ['pasture', 'corral'], first: ['pasture'], fields: [['pasture', 4], ['hay', 3]], small: ['garden', 'hens', 'woodpile'], extra: { pond: 0.5 } }),
    duderanch: K({ label: 'Dude ranch', west: true, guests: true, house: 'Lodge', big: [19, 12], shop: { size: [9, 7], label: 'Office', cars: [12, 18] }, yard: ['barn', 'stack', ['hayshed', 0.5], ['workshop', 0.4]], animals: [['corral', 3], ['arena', 4]], front: ['pasture'], first: ['pasture'], fields: [['pasture', 4], ['hay', 1.5]], small: ['garden', 'woodpile'], extra: { firepit: 1, pond: 0.6 } }),
    cane: K({ label: 'Sugarcane farm', jp: true, house: 'House', compound: true, shop: { size: [12, 9], label: 'Cane shed', cars: [0, 0] }, yard: ['shed', ['stack', 0.3], 'compost'], animals: [['goats', 1], ['cane', 3]], front: ['vegetables', 'cane'], first: ['cane'], fields: [['cane', 6], ['vegetables', 1]], small: ['garden', 'hens'] }),
    paddy: K({ label: 'Rice farm', jp: true, house: 'Farmhouse', compound: true, shop: { size: [12, 9], label: 'Rice shed', cars: [0, 0] }, yard: ['shed', 'woodpile', 'compost'], front: ['vegetables', 'rice'], first: ['rice'], fields: [['rice', 9], ['vegetables', 0.6]], small: ['garden', 'homeorchard'], extra: { } }),
    persimmons: K({ label: 'Persimmon and pear orchard', jp: true, house: 'Farmhouse', compound: true, shop: { size: [10, 8], label: 'Packing shed', cars: [4, 8] }, yard: ['shed', 'woodpile', 'compost'], front: ['vegetables', 'persimmons'], first: ['persimmons'], fields: [['persimmons', 6], ['vegetables', 1]], small: ['garden', 'hens'], extra: { bees: 0.4 } }),
    tea: K({ label: 'Tea farm', jp: true, house: 'Farmhouse', compound: true, shop: { size: [10, 8], label: 'Tea works', cars: [4, 8] }, yard: ['shed', 'woodpile', 'compost'], front: ['tea', 'vegetables'], first: ['tea'], fields: [['tea', 8], ['vegetables', 0.5]], small: ['garden', 'homeorchard'], extra: { } }),
  };
  // which of them a type of building is: [farm, odds]
  Q.TYPES = {
    'farm-orchard': [['orchard', 1]], 'farm-pumpkins': [['pumpkins', 1]], 'farm-christmas-trees': [['treefarm', 1]], 'farm-berries': [['berries', 1]], 'farm-nursery': [['nursery', 1]], 'farm-hay': [['hay', 1], ['dairy', 1.4]], 'rfl-grain-farm': [['grain', 1]],
    'jhv-ranch': [['ranch', 1]], 'jhv-dude-ranch': [['duderanch', 1]], 'okv-cane-farm': [['cane', 1]], 'rjs-paddy-farm': [['paddy', 1]], 'rjy-farm': [['paddy', 1]], 'rjs-orchard': [['persimmons', 1]], 'rjs-tea-farm': [['tea', 1]],
  };
  // How the front half goes together and how the fields are reached: [name, weight].
  Q.PLANS = [['across', 4], ['behind the house', 3], ['round the lane', 3]]; // (where the barnyard is: across the lane from the house, behind it, or the lane runs through it)
  Q.BACKS = [['side by side', 3], ['down the lane', 3], ['a ring', 2], ['quarters', 2]];
})(typeof window !== 'undefined' ? window : globalThis);
