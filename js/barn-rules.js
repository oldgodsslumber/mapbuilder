/* What stands inside a farm's buildings: the rules js/barn-carve.js lays them out by. A plan only, no page loads it yet
 * (BARNS_INSIDE_PLAN.md). Meters. A building's own frame: x along the wall its door is in, left to right seen from
 * outside; y from that wall into the building. The outsides are js/barn-3d.js, js/farm-plan.js and js/buildings.js farmstead;
 * nothing here moves a wall, a door or a window: Q.outside() only says again what those draw, tests/barn-plans.mjs holds the
 * two together. Sizes marked * are looked up (the plan's list of sources); the rest are ours.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.barnRules = {});
  Q.WALK = 0.75;                      // (the least way a person gets through, beside anything)
  Q.LEFT = 0.05; Q.PATCH = 2.6;       // (at most this much of a floor may be nothing in particular; no open square larger than this away from the ways)
  Q.BARE = 2.5;                       // (no longer stretch of wall than this with nothing at it)
  Q.AISLE = [4.4, 5.2];               // * (12 to 16 ft: the big door's 4.2 m opening has to clear it)
  Q.SIDE = 4.8;                       // (the deepest a row beside the aisle is; a wider barn gets a wider drive floor)

  // ---- the second level ------------------------------------------------------------------------------------------------
  // floor: how high it lies, over the everyday door in the back and under or over the windows; deck: how thick; head: the
  // least height at its walls; ridge: the least under the ridge
  Q.LOFT = { deck: 0.25, head: 1.7, ridge: 2.6, rail: 1.07, walk: 1.05, stair: 1.2, chute: 0.8,
    floor: { barn: 3.5, dairybarn: 3.5, haybarn: 4, rangehay: 3.75, barnshop: 4.4 } };
  Q.RISE = { gambrel: 0.5, gable: 0.36 }; // (js/view3d.js quadRoof: how far a roof rises, of its span)
  // the hay door in the gable (js/barn-3d.js): where its sill is and how high it is
  Q.hayDoor = (top, rise, W, west) => { const b = west ? 1.25 : 1; return { sill: top + Math.min(0.35, rise * 0.08), w: Math.min(1.9 * b, W * 0.2), h: Math.min(2.1 * b, rise * 0.42) }; };

  // ---- the places animals and machines have: marked, always empty ----------------------------------------------------------
  Q.PLACES = { horse: 'Horse', cow: 'Cow', calf: 'Calves', goat: 'Goats or sheep', tractor: 'Tractor', truck: 'Farm truck', combine: 'Combine', wagon: 'Hay wagon', sprayer: 'Orchard sprayer', tiller: 'Tiller', kei: 'Small truck', ricecombine: 'Rice combine', mower: 'Mower', job: 'What is being mended', atv: 'Farm buggy' };

  // ---- the things: [label, wide, deep, high, have]. have: a family there is (family: kind), or 'new: family'
  const T = (label, w, d, h, have, o) => Object.assign({ label, w, d, h, have }, o);
  Q.THINGS = {
    // stalls and pens
    hayrack: T('Hay rack', [0.7, 1.1], 0.5, 1.6, 'new: stallkit', { open: true }), pail: T('Feed tub and pail', [0.5, 0.8], 0.45, 0.9, 'new: stallkit'), trough: T('Feed trough', [1.6, 3], 0.5, 0.8, 'new: stallkit'), creep: T('Hay feeder', [1.2, 1.6], 0.9, 1.1, 'new: stallkit'), mats: T('Bedding, straw', [1, 3], 0.6, 0.4, 'new: haykit'),
    gutter: T('Gutter, in the floor', [2, 40], 0.4, 0, 'new: dairyline'), manger: T('Manger', [2, 40], 0.7, 0.8, 'new: dairyline'), parlor: T('Milking stalls', [2, 12], 1.5, 1.9, 'new: dairyline', { open: true }), calfpen: T('Calf pens', [1.2, 1.5], 1.5, 1.1, 'new: stallkit', { open: true }),
    // hay, feed, grain
    hay: T('Stacked bales', [1.4, 3.2], 1.1, 1.9, 'new: haykit'), loose: T('Loose hay', [2, 3.2], 1.4, 1.5, 'new: haykit'), roundbales: T('Round bales', [1.4, 1.6], 1.4, 1.5, 'new: haykit'), haystep: T('Bales in steps', [1.6, 3], 0.9, 1.2, 'new: haykit'), fork: T('Forks and shovels', [0.8, 1.6], 0.3, 1.7, 'new: barnwall'),
    feedbins: T('Feed bins', [1, 1.8], 0.65, 1, 'new: feedkit'), feedsacks: T('Feed sacks on a pallet', [1, 1.3], 0.9, 1, 'sacks: pallet'), cornbin: T('Grain bin, boarded', [1.3, 3], 1.6, 2, 'new: feedkit'), scale: T('Floor scale', [0.6, 0.8], 0.6, 1.2, 'new: feedkit'), feedcart: T('Feed cart', [0.7, 0.8], 1.1, 1, 'new: feedkit'),
    // tack
    saddles: T('Saddle racks', [1.2, 1.8], 0.75, 1.4, 'gearrack: saddle'), bridles: T('Bridles and halters', [1, 2], 0.25, 1.8, 'new: barnwall'), trunk: T('Tack trunk', [0.9, 1.1], 0.55, 0.6, 'new: tackkit'), blankets: T('Blanket rack', [0.9, 1.3], 0.5, 1.3, 'quiltrack: hung'), washset: T('Hose and cross ties', [0.8, 1.2], 0.35, 1.7, 'new: stallkit'), boots: T('Boots and hats', [0.8, 1.4], 0.35, 1.5, 'dockfix: kitcubby'),
    // tools and work
    bench: T('Workbench', [1.6, 2.4], 0.75, 1.1, 'jobbench'), toolwall: T('Tools on a wall', [1.2, 2.4], 0.25, 1.9, 'hangboard: tools'), toolchest: T('Tool chest', [0.7, 1.1], 0.5, 1.2, 'toolchest'), shelf: T('Parts shelves', [1, 1.8], 0.5, 1.9, 'bayshelf'), drums: T('Oil drums', [1.3, 1.9], 0.8, 1.35, 'oildrums'), drill: T('Drill press', [0.55, 0.6], 0.75, 1.8, 'metalmachine: drill'), grinder: T('Grinder', [0.5, 0.6], 0.5, 1.25, 'metalmachine: grinder'), compressor: T('Air compressor', [1, 1.4], 0.65, 1.3, 'new: farmshop'),
    welding: T('Welding bench and bottles', [1.4, 1.9], 0.9, 1.5, 'new: farmshop'), steel: T('Steel and pipe rack', [2.8, 3.4], 0.85, 1.85, 'yardrack: cantilever', { open: true }), lumber: T('Boards and posts', [2.8, 3.4], 0.85, 1.85, 'yardrack: stalls'), tires: T('Tires', [1.6, 2], 1.2, 1.4, 'tirestack: row'), saw: T('Table saw', [2, 2.4], 1.35, 1.15, 'tablesaw: timber'), battery: T('Battery charging', [1.3, 1.6], 0.65, 1.2, 'tradebench: battery'), washer: T('Parts washer', [0.9, 1.1], 0.7, 1.3, 'new: farmshop'), chains: T('Chains and rope', [1, 1.6], 0.5, 1.6, 'storerack: chain'), hoist: T('Engine hoist', [0.95, 1.05], 1.6, 2, 'shopcrane: folding'), stove: T('Stove', [0.7, 0.9], 0.8, 1.2, 'stoves'),
    implement: T('Plow or mower', [1.9, 2.3], 1.7, 1.2, 'implement'), ladders: T('Ladders on hooks', [2, 3], 0.3, 1.2, 'ladderrack'), netting: T('Nets and rope', [1, 1.8], 0.55, 1.4, 'craftfix: nets'), panel: T('Electric panel', [0.4, 0.5], 0.2, 1.9, 'utility: panel'), broom: T('Brooms', [0.6, 1.1], 0.2, 1.6, 'utility: broomrack'), medkit: T('Vet cabinet', [0.8, 1], 0.45, 1.9, 'wardfix: supply'), fridge: T('Small refrigerator', [0.6, 0.7], 0.65, 1.2, 'homefridge'),
    // fruit and produce
    crates: T('Fruit crates', [1.2, 1.8], 0.9, 1.6, 'goodsbin: crate (one); new: harvestkit'), bins: T('Fruit bins', [1.2, 1.25], 1.2, 1.5, 'new: harvestkit'), baskets: T('Baskets', [1, 1.6], 0.5, 1.6, 'new: harvestkit'), pallets: T('Empty pallets', [1.1, 1.4], 1.1, 1.4, 'palletstack'), sorter: T('Sorting table', [2.4, 3.6], 1.1, 1.6, 'new: farmstand'), cartons: T('Cartons, flat and made up', [1.2, 1.8], 0.7, 1.5, 'ware stacks'), packtable: T('Packing table', [1.8, 2.4], 0.85, 1.4, 'new: kakikit'), press: T('Cider press', [1.2, 1.5], 1, 1.7, 'new: harvestkit'), trays: T('Berry trays on a rack', [1.2, 1.8], 0.6, 1.8, 'new: farmstand'), cooler: T('Cooling unit', [1.2, 1.6], 0.5, 0.6, 'new: farmshop', { up: 2.4 }), scaletable: T('Scale on a table', [1, 1.4], 0.7, 1.3, 'market scales'), floorjack: T('Pallet jack', [0.6, 0.7], 1.5, 1.2, 'utility: palletjack'),
    // milk
    hosew: T('Hose reel', [1.2, 1.4], 0.5, 1.6, 'hosereel'), washtable: T('Steel table', [1.2, 1.8], 0.7, 0.95, 'kitchen: worktable'),
    bulktank: T('Milk tank', [2.2, 2.9], 1.5, 1.5, 'new: dairyline'), vats: T('Wash vats', [1.4, 1.9], 0.7, 1.1, 'kitchen: sink'), hand: T('Hand sink', [0.5, 0.6], 0.45, 1.3, 'restroom: sink'), heater: T('Water heater', [0.5, 0.6], 0.6, 1.8, 'utility: heater'), chiller: T('Milk compressor', [0.9, 1.2], 0.6, 1, 'new: dairyline'), vacuum: T('Vacuum pump and pipes', [0.9, 1.3], 0.6, 1.5, 'new: dairyline'), units: T('Milking units on a rack', [1, 1.6], 0.4, 1.6, 'new: dairyline', { open: true }), cans: T('Milk cans', [1, 1.6], 0.45, 0.8, 'new: dairyline'), desk: T('Desk and records', [1, 1.3], 0.6, 1.2, 'office: desk'),
    // plants
    potbench: T('Potting bench', [1.6, 2.2], 0.6, 1.1, 'new: farmstand'), pots: T('Pots on shelves', [1.2, 1.8], 0.5, 1.8, 'pottingbench: shelves'), soilbin: T('Soil and bark bins', [1.6, 2.4], 1, 1.5, 'new: feedkit'), soilsacks: T('Bags of soil', [1, 1.2], 0.85, 0.85, 'sacks'), seedflats: T('Seedling flats', [1.4, 2.2], 0.75, 1.1, 'new: farmstand'), hose: T('Hose reel', [0.6, 1], 0.4, 1.2, 'hosereel'), barrow: T('Wheelbarrows', [0.8, 1.4], 0.7, 1.2, 'plantstand: barrow'), sinkw: T('Work sink', [0.9, 1.2], 0.6, 1.1, 'kitchen: sink'),
    // selling
    counter: T('Counter and register', [1.6, 2.4], 0.7, 1.3, 'new: farmstand'), produce: T('Produce stand', [1.4, 2.2], 1, 1, 'new: farmstand'), jars: T('Jars and honey', [1, 1.8], 0.45, 1.9, 'new: farmstand'), preserves: T('Low shelves of jars', [1, 1.8], 0.45, 0.95, 'new: farmstand'), drinks: T('Cold drinks and cider', [1.2, 1.5], 0.75, 2, 'cooler'), cooldisplay: T('Open cooler', [1.4, 2], 0.8, 0.95, 'new: farmstand'), bake: T('Pies and doughnuts', [1.2, 1.6], 0.7, 1.35, 'new: farmstand'), flowers: T('Cut flowers', [1, 1.6], 0.72, 1.1, 'flowerstand'), gifts: T('Gift table', [1.4, 1.8], 0.9, 1.3, 'shoptable'), wreaths: T('Wreaths on a wall', [1.2, 2.4], 0.3, 1.9, 'new: farmstand'), ornaments: T('Ornament shelves', [1, 1.8], 0.45, 1.9, 'shopwall'), tree: T('Dressed tree', [1.2, 1.4], 1.3, 2.4, 'xmastree'), standsrack: T('Tree stands', [1, 1.6], 0.6, 0.95, 'new: farmstand'), cocoa: T('Hot drinks', [1.2, 1.8], 0.65, 1.2, 'new: farmstand'), seeds: T('Seed racks', [0.8, 1.2], 0.45, 1.6, 'new: farmstand'), handtools: T('Garden tools', [1.2, 2.4], 0.3, 1.9, 'hangboard: garden'), potsale: T('Pots for sale', [1.2, 1.6], 0.85, 1.25, 'pottingbench: shelves'), houseplants: T('House plants', [1, 1.6], 0.7, 1.5, 'plantstand'),
    // an office where guests check in
    desk2: T('Reception desk', [1.8, 2.4], 0.75, 1.1, 'reception'), settee: T('Bench seat', [1.4, 1.9], 0.8, 0.9, 'lounge: loveseat'), chairs: T('Armchairs', [0.8, 0.9], 0.85, 0.9, 'lounge: chair'), maps: T('Trail map', [1.2, 1.8], 0.1, 1.9, 'new: farmstand'), hats: T('Hats, belts and ropes', [1.2, 2], 0.4, 1.8, 'new: barnwall'), files: T('File cabinets', [0.9, 1.4], 0.6, 1.1, 'office: files'), workdesk: T('Desk', [1.3, 1.6], 0.75, 1.1, 'office: desk'), waterc: T('Water cooler', [0.35, 0.4], 0.4, 1.2, 'floorkit: watercooler'), wc: T('Toilet', [0.5, 0.6], 0.75, 0.8, 'restroom'), lowtable: T('Low table', [1.05, 1.25], 0.6, 0.45, 'coffeetable'),
    // grain, rice, cane, tea
    seedbags: T('Seed bags on pallets', [1.1, 1.3], 1, 1.4, 'sacks: pallet'), sprayers: T('Spray cabinet, locked', [1, 1.2], 0.5, 1.7, 'safetykit: flammables'), auger: T('Auger and spouts', [2.2, 3], 0.7, 1.2, 'new: feedkit'), totes: T('Liquid totes', [1.2, 1.3], 1.1, 1.2, 'oildrums: totes'),
    ricedryer: T('Rice dryer', [1.7, 2], 2.2, 3.4, 'new: ricekit'), husker: T('Rice husker', [1.5, 2], 1, 1.9, 'new: ricekit'), ricesort: T('Rice sorter and scale', [1.2, 1.6], 0.9, 1.6, 'new: ricekit'), ricebags: T('Brown rice in bags', [1.1, 1.4], 1, 1.3, 'new: ricekit'), ricefridge: T('Rice keeper, cold', [1.2, 1.5], 0.8, 1.8, 'new: ricekit'), nursery: T('Seedling boxes', [1.2, 1.8], 0.65, 1.5, 'new: ricekit'), canecut: T('Cane in bundles', [3, 3.2], 2.55, 1.9, 'canestack'), canebins: T('Field bins', [1.8, 2.2], 1.4, 1.5, 'canebasket'), fertilizer: T('Fertilizer bags', [1.1, 1.3], 1, 1, 'sacks: pallet'), sickles: T('Hand tools on pegs', [1, 1.8], 0.25, 1.8, 'new: barnwall'), knapsack: T('Knapsack sprayers', [0.9, 1.4], 0.45, 1.5, 'new: barnwall'),
    leafbox: T('Fresh leaf box', [2.4, 3.4], 1.4, 1, 'new: teakit'), steamer: T('Leaf steamer', [2, 2.6], 1, 1.7, 'new: teakit'), tearoll: T('Tea rolling tables', [1.9, 2.1], 1.7, 1.5, 'bulkline: tearoll'), teadryer: T('Tea dryer', [2.4, 3], 1.4, 2, 'new: teakit'), teasort: T('Sorting sieve', [1.4, 1.8], 0.9, 1.2, 'new: teakit'), teachests: T('Tea tins and bags', [1, 1.8], 0.5, 1.8, 'new: teakit'), tasting: T('Tasting table', [1.4, 1.8], 0.8, 1.1, 'new: teakit'), peel: T('Peeling and stringing table', [1.6, 2.2], 0.9, 1.1, 'new: kakikit'), drying: T('Drying racks, persimmons', [1.4, 2.2], 0.7, 1.7, 'new: kakikit'),
    oldthings: T('Old things under a sheet', [1.4, 2.4], 1, 1.4, 'yardpile, curio'), twine: T('Twine and hay hooks', [0.8, 1.2], 0.35, 1.3, 'new: barnwall'),
  };
  // the new families the building needs, each with its kinds (four looks a kind, as everywhere)
  Q.NEW = { stallkit: 'stall fronts with sliding or swinging doors, pen gates, hay rack, feed tub, trough, hay feeder, wash stall', haykit: 'square bales in a stack, in steps, loose hay, round bales, straw on a floor', dairyline: 'tie stalls, free stalls, manger, gutter grate, milking stalls with their pit, milk tank, compressor, vacuum pump, milking units, cans', feedkit: 'feed bins, boarded grain bin, soil bin, floor scale, feed cart, auger', tackkit: 'tack trunk, saddle stand with a blanket, grooming box', barnwall: 'forks and shovels, bridles and halters, hats and ropes, hand tools, sprayers, twine and hooks', harvestkit: 'fruit bins, crates in stacks, baskets, berry trays, sorting table, cider press, wreaths, drying racks', loftkit: 'mill stair, ladder with hoops, loft rail with a gate, hay chute with its lid, stage at the hay door, hay track with its fork', barnframe: 'posts, braces, beams and rafters: gambrel, gable, pole, log', ricekit: 'grain dryer, husker, sorter with a scale, cold rice keeper, seedling boxes', teakit: 'steamer, dryer, sieve', slidedoor: 'the big sliding doors as leaves that move', ricekit: 'grain dryer, husker, sorter over its scale, cold keeper, seedling boxes, brown rice in bags', teakit: 'leaf box, steamer, dryer, sieve, tins and chests, tasting table', kakikit: 'persimmons on strings, the peeling table, the packing table' };

  // ---- the areas --------------------------------------------------------------------------------------------------------------
  // long: along the aisle [least, wanted, most]; walled: boarded to the ceiling with a door; pen: rails, and a gate; else open
  // to the aisle. walls: the things along its walls in turn; first: what it cannot do without; place: who or what stands there, empty
  const A = (label, long, o) => Object.assign({ label, long }, o);
  Q.AREAS = {
    aisle: { label: 'Drive floor', way: true }, walk: { label: 'Walk', way: true }, floor: { label: 'Floor', way: false }, stair: { label: 'Stair to the loft', way: true },
    box: A('Box stall', [3, 3.6, 4], { pen: 'stall', place: 'horse', first: ['hayrack', 'pail'] }),
    tie: A('Tie stalls', [3, 4.5, 6.2], { row: 1.55, place: 'horse', first: ['trough'] }),
    pen: A('Goat pen', [3.4, 4.6, 6], { pen: 'rail', place: 'goat', first: ['creep', 'trough'] }),
    calves: A('Calf pens', [2.8, 4.2, 6], { pen: 'rail', place: 'calf', first: ['trough', 'hayrack'] }),
    calving: A('Calving pen', [3.4, 4, 4.8], { pen: 'rail', place: 'cow', first: ['hayrack', 'pail'] }),
    tack: A('Tack room', [2.6, 3.4, 4.4], { walled: true, first: ['saddles', 'bridles'], walls: ['saddles', 'trunk', 'blankets', 'boots', 'bridles', 'medkit', 'saddles'] }),
    feed: A('Feed room', [2.4, 3, 3.8], { walled: true, first: ['feedbins', 'feedsacks'], walls: ['feedbins', 'feedsacks', 'scale', 'broom', 'feedsacks', 'fork', 'feedbins'] }),
    wash: A('Wash stall', [2.6, 3.2, 3.6], { place: 'horse', first: ['washset', 'hose'] }),
    tools: A('Tool bay', [2.8, 3.6, 4.8], { first: ['bench', 'toolwall'], walls: ['bench', 'shelf', 'toolchest', 'drums', 'chains', 'grinder', 'ladders'] }),
    haybay: A('Hay bay', [3, 4.6, 7], { stack: 'hay', first: ['fork'] }),
    wagon: A('Wagon bay', [6, 6.4, 7], { place: 'wagon', first: ['chains', 'twine'], walls: ['chains', 'twine', 'fork', 'ladders', 'netting'] }),
    cratebay: A('Crate store', [2.8, 4, 6], { stack: 'crates', first: ['baskets'] }),
    binbay: A('Bin store', [3, 4, 6], { stack: 'bins', first: ['baskets'] }),
    granary: A('Granary', [2.6, 3.4, 4.4], { walled: true, first: ['cornbin', 'feedsacks'], walls: ['cornbin', 'seedbags', 'scale', 'feedsacks', 'fork'] }),
    seed: A('Seed store', [2.8, 3.6, 5], { stack: 'seedbags', first: ['scale'] }),
    cider: A('Cider press', [3, 3.8, 4.6], { first: ['press', 'sinkw'], walls: ['press', 'sinkw', 'crates', 'shelf', 'baskets', 'drums'] }),
    berrypack: A('Berry packing', [3, 3.8, 5], { first: ['packtable', 'trays'], walls: ['packtable', 'trays', 'scaletable', 'cartons', 'baskets', 'sinkw'] }),
    gear: A('Plows and mowers', [2.6, 4.4, 6], { stack: 'implement', first: ['chains'] }),
    vet: A('Medicine room', [2.2, 2.6, 3.2], { walled: true, first: ['medkit', 'sinkw'], walls: ['medkit', 'sinkw', 'fridge', 'desk', 'shelf', 'boots', 'units', 'cartons', 'shelf', 'pail'] }),
  };
  // ---- a barn: what each farm keeps in it. rooms: in order of need; stock: what fills the rest of the rows, in turn
  Q.BARNS = {
    orchard: { rooms: ['tools', 'cratebay', 'cider', 'haybay', 'wagon'], stock: ['box', 'pen', 'binbay'] },
    pumpkins: { rooms: ['wagon', 'binbay', 'tools', 'haybay', 'feed'], stock: ['pen', 'box', 'pen'] },
    berries: { rooms: ['berrypack', 'cratebay', 'tools', 'haybay', 'wagon'], stock: ['pen', 'box', 'cratebay'] },
    hay: { rooms: ['haybay', 'wagon', 'feed', 'tools', 'haybay'], stock: ['box', 'haybay', 'box'] },
    grain: { rooms: ['granary', 'seed', 'tools', 'gear', 'haybay'], stock: ['box', 'gear', 'pen'] },
    ranch: { rooms: ['tack', 'feed', 'wash', 'haybay', 'tools'], stock: ['box', 'box', 'calving'] },
    duderanch: { rooms: ['tack', 'tack', 'feed', 'wash', 'haybay'], stock: ['box', 'tie', 'box'] },
  };
  // how the rows go together, and the loft over them
  Q.LAYOUTS = {
    barn: ['rooms in front', 'rooms down one side', 'rooms in the middle', 'rooms at the back'],
    dairybarn: ['cows facing the middle', 'cows facing the walls', 'free stalls and a parlor', 'straw yard and tie stalls'],
    haybarn: ['hay on both sides', 'hay and a wagon', 'hay and a workshop', 'hay and young stock'], rangehay: ['hay on both sides', 'hay and a wagon', 'hay and a workshop', 'hay and young stock'],
    shed: ['all machines', 'a workshop bay', 'a store bay', 'plows along the back'], shedjp: ['all machines', 'a workshop bay', 'seedlings and tools', 'a store bay'],
    workshop: ['bench along the back', 'bench down the side', 'welding corner', 'wood and steel'], coldstore: ['bins in rows', 'racks round the walls', 'sorting in front', 'an aisle between two banks'], milkhouse: ['tank in the middle', 'tank at the wall', 'wash side and tank side', 'with a desk'], potting: ['bench under the windows', 'benches in the middle', 'soil at the door', 'with a seed room'],
    stand: ['counter at the back', 'counter by the door', 'tables in the middle', 'stands round the walls'], barnshop: ['shop and a store behind', 'shop and a warm corner', 'tables in rows', 'open to the roof'], nurseryshop: ['counter at the back', 'counter by the door', 'tables in rows', 'with a potting corner'],
    grainshed: ['combine and truck', 'a workshop behind', 'seed along the side', 'two tractors'], office: ['desk facing the door', 'desk at the side', 'hats and gear', 'an office behind'],
    cane: ['truck and cane', 'cane and bins', 'tools and bags', 'mending'], rice: ['dryers at the side', 'dryers at the back', 'a cold keeper', 'bags in the middle'], packing: ['sorting in the middle', 'packing at the back', 'peeling and drying', 'a counter in front'], teaworks: ['a line round the walls', 'a line in the middle', 'with tasting', 'leaf at the door'], oldrice: ['dryers at the back', 'dryers down one side', 'machines in front', 'bags and seedlings'],
  };
  Q.LOFTS = ['two mows and a bridge', 'round three sides', 'over the back half', 'down one side'];
  // what lies in a loft beside hay, by farm: old: [thing, how much of it]
  Q.MOW = { orchard: ['crates', 0.4], pumpkins: ['baskets', 0.25], berries: ['crates', 0.45], hay: ['loose', 0.35], dairy: ['loose', 0.4], grain: ['oldthings', 0.5], ranch: ['loose', 0.2], duderanch: ['loose', 0.25], treefarm: ['cartons', 0.6] };

  // ---- the rooms that are one floor. For each layout: walls: things round it in turn; first: must be there; isle: what stands in rows
  // in the middle; places: machines, marked; back or side: a room partitioned off, { long, area }
  const S = (first, walls, o) => Object.assign({ first, walls }, o);
  Q.ROOMS = {
    workshop: [
      S(['bench', 'toolwall', 'toolchest'], ['bench', 'toolwall', 'shelf', 'drill', 'grinder', 'compressor', 'drums', 'steel', 'welding', 'tires'], { place: ['job', 3, 4.4], start: 'back' }),
      S(['bench', 'toolchest', 'welding'], ['bench', 'shelf', 'bench', 'compressor', 'welding', 'drums', 'steel', 'battery', 'chains', 'broom'], { place: ['job', 3, 4.4], start: 'right' }),
      S(['welding', 'bench', 'steel'], ['welding', 'steel', 'bench', 'grinder', 'drill', 'shelf', 'compressor', 'chains', 'tires', 'drums'], { place: ['job', 2.8, 4], start: 'right' }),
      S(['saw', 'lumber', 'steel', 'bench'], ['lumber', 'steel', 'bench', 'shelf', 'drill', 'stove', 'toolwall', 'grinder', 'broom'], { isle: ['saw', 1], place: ['job', 2.6, 3.6], start: 'back' }),
    ],
    coldstore: [
      S(['cooler', 'floorjack'], ['pallets', 'cartons', 'trays', 'scaletable'], { isle: ['bins', 99], pair: true }),
      S(['cooler', 'trays'], ['trays', 'crates', 'trays', 'cartons', 'crates'], { isle: ['bins', 4] }),
      S(['cooler', 'sorter', 'cartons'], ['bins', 'crates', 'bins', 'cartons', 'scaletable'], { isle: ['sorter', 1] }),
      S(['cooler', 'trays', 'floorjack'], ['trays', 'cartons', 'scaletable', 'trays', 'pallets'], { banks: 'bins' }),
    ],
    milkhouse: [
      S(['vats', 'hand', 'heater', 'units'], ['vats', 'hand', 'chiller', 'heater', 'vacuum', 'cans', 'units', 'hosew', 'cans', 'broom', 'units', 'cans'], { isle: ['bulktank', 1] }),
      S(['bulktank', 'vats', 'hand', 'heater'], ['bulktank', 'chiller', 'vats', 'hand', 'units', 'heater', 'vacuum', 'cans', 'hosew', 'units', 'cans'], {}),
      S(['bulktank', 'vats', 'units', 'hand'], ['units', 'vats', 'hand', 'heater', 'chiller', 'vacuum', 'cans', 'hosew', 'cans', 'broom', 'units', 'cans'], { isle: ['bulktank', 1], start: 'left' }),
      S(['vats', 'hand', 'desk'], ['desk', 'fridge', 'vats', 'hand', 'cans', 'chiller', 'heater', 'units', 'vacuum', 'cans', 'hosew'], { isle: ['bulktank', 1] }),
    ],
    potting: [
      S(['potbench', 'soilbin', 'pots'], ['potbench', 'potbench', 'seedflats', 'soilbin', 'pots', 'soilsacks', 'pots', 'barrow', 'hose', 'sinkw'], { isle: ['seedflats', 4], start: 'front' }),
      S(['soilbin', 'pots', 'sinkw'], ['soilbin', 'pots', 'sinkw', 'soilsacks', 'pots', 'handtools', 'seedflats', 'barrow', 'hose'], { isle: ['potbench', 6], pair: true }),
      S(['soilbin', 'soilsacks', 'potbench'], ['soilbin', 'soilbin', 'soilsacks', 'potbench', 'pots', 'potbench', 'barrow', 'seedflats', 'sinkw'], { isle: ['potbench', 4], start: 'left' }),
      S(['potbench', 'soilbin', 'pots'], ['potbench', 'soilbin', 'pots', 'seedflats', 'soilsacks', 'sinkw', 'barrow'], { isle: ['seedflats', 3], room: { side: 'right', long: 3.2, label: 'Seed room', first: ['seeds', 'fridge'], walls: ['seeds', 'seedflats', 'fridge', 'shelf', 'desk'] } }),
    ],
    stand: [
      S(['counter', 'drinks'], ['jars', 'drinks', 'bake', 'preserves', 'baskets', 'flowers', 'cooldisplay', 'crates'], { isle: ['produce', 6], desk: 'back' }),
      S(['counter', 'drinks'], ['produce', 'jars', 'drinks', 'preserves', 'crates', 'flowers', 'bake', 'baskets'], { isle: ['produce', 6], desk: 'side' }),
      S(['counter', 'jars'], ['preserves', 'cooldisplay', 'jars', 'drinks', 'flowers', 'baskets', 'bake'], { isle: ['gifts', 6], desk: 'back' }),
      S(['counter', 'drinks'], ['produce', 'produce', 'cooldisplay', 'jars', 'drinks', 'produce', 'flowers', 'preserves', 'bake'], { isle: ['crates', 3], desk: 'side' }),
    ],
    barnshop: [
      S(['counter', 'wreaths', 'cocoa'], ['wreaths', 'ornaments', 'standsrack', 'preserves', 'wreaths', 'gifts', 'jars', 'cocoa'], { isle: ['gifts', 8], desk: 'side', room: { side: 'back', long: 2.6, label: 'Store', first: ['cartons', 'shelf'], walls: ['cartons', 'shelf', 'cartons', 'netting', 'pallets', 'desk', 'wc'] } }),
      S(['counter', 'cocoa', 'stove', 'settee'], ['stove', 'settee', 'cocoa', 'wreaths', 'ornaments', 'standsrack', 'gifts', 'bake', 'preserves'], { isle: ['gifts', 6], desk: 'side' }),
      S(['counter', 'wreaths', 'cocoa'], ['ornaments', 'wreaths', 'standsrack', 'jars', 'preserves', 'cocoa', 'gifts', 'drinks'], { isle: ['gifts', 10], desk: 'back' }),
      S(['counter', 'wreaths', 'tree'], ['tree', 'wreaths', 'gifts', 'ornaments', 'standsrack', 'tree', 'preserves', 'cocoa'], { isle: ['tree', 4], desk: 'back' }),
    ],
    nurseryshop: [
      S(['counter', 'handtools', 'seeds'], ['handtools', 'seeds', 'potsale', 'houseplants', 'soilsacks', 'jars', 'hose', 'pots', 'flowers'], { isle: ['houseplants', 10], desk: 'back' }),
      S(['counter', 'handtools', 'seeds'], ['houseplants', 'handtools', 'pots', 'seeds', 'soilsacks', 'potsale', 'flowers', 'barrow'], { isle: ['potsale', 10], desk: 'side' }),
      S(['counter', 'seeds', 'drinks'], ['pots', 'seeds', 'houseplants', 'handtools', 'flowers', 'drinks', 'soilsacks', 'potsale'], { isle: ['houseplants', 12], desk: 'back' }),
      S(['counter', 'seeds', 'handtools'], ['seeds', 'handtools', 'houseplants', 'potsale', 'jars', 'soilsacks', 'flowers'], { isle: ['potsale', 8], desk: 'side', room: { side: 'back', long: 2.6, label: 'Potting corner', first: ['potbench', 'sinkw'], walls: ['potbench', 'sinkw', 'pots', 'soilsacks', 'potbench', 'desk', 'wc'] } }),
    ],
    office: [
      S(['desk2', 'maps', 'files'], ['maps', 'settee', 'files', 'hats', 'waterc', 'chairs', 'cocoa', 'gifts', 'boots'], { isle: ['lowtable', 1], desk: 'back', room: { side: 'right', long: 1.9, label: 'Restroom and store', first: ['wc', 'hand'], walls: ['wc', 'hand', 'broom', 'heater', 'shelf'] } }),
      S(['desk2', 'maps', 'settee'], ['settee', 'stove', 'maps', 'chairs', 'hats', 'files', 'cocoa', 'boots', 'waterc'], { isle: ['gifts', 1], desk: 'side', room: { side: 'back', long: 2, label: 'Restroom and store', first: ['wc', 'hand'], walls: ['wc', 'hand', 'broom', 'shelf', 'heater', 'cartons', 'files'] } }),
      S(['desk2', 'hats', 'saddles'], ['hats', 'saddles', 'boots', 'gifts', 'maps', 'hats', 'files', 'settee'], { isle: ['gifts', 1], desk: 'back', room: { side: 'left', long: 1.9, label: 'Restroom and store', first: ['wc', 'hand'], walls: ['wc', 'hand', 'broom', 'heater', 'shelf'] } }),
      S(['desk2', 'maps', 'settee'], ['maps', 'settee', 'hats', 'cocoa', 'boots', 'chairs', 'waterc', 'gifts'], { isle: ['lowtable', 1], desk: 'side', room: { side: 'back', long: 2.6, label: 'Office and restroom', first: ['workdesk', 'files', 'wc', 'hand'], walls: ['workdesk', 'files', 'shelf', 'wc', 'hand', 'files'] } }),
    ],
    cane: [
      S(['sickles', 'knapsack'], ['canecut', 'sickles', 'fertilizer', 'drums', 'bench', 'canebins', 'knapsack', 'shelf', 'fertilizer'], { place: ['kei', 1.5, 3.4], isle: ['canecut', 2] }),
      S(['canecut', 'sickles'], ['canecut', 'canebins', 'sickles', 'fertilizer', 'knapsack', 'pallets', 'shelf'], { isle: ['canebins', 4] }),
      S(['fertilizer', 'sickles', 'knapsack'], ['fertilizer', 'fertilizer', 'sickles', 'shelf', 'knapsack', 'drums', 'canebins', 'bench', 'sprayers'], { place: ['tiller', 1, 2], isle: ['canecut', 2] }),
      S(['bench', 'toolwall', 'drums'], ['bench', 'toolchest', 'drums', 'welding', 'shelf', 'compressor', 'tires', 'sickles', 'fertilizer', 'canecut'], { place: ['tractor', 1.9, 3.8], isle: ['canebins', 2] }),
    ],
    rice: [
      S(['ricedryer', 'husker', 'ricesort'], ['ricedryer', 'ricedryer', 'husker', 'ricesort', 'ricebags', 'ricebags', 'sickles', 'nursery', 'shelf', 'pallets'], { isle: ['ricebags', 4], start: 'left' }),
      S(['ricedryer', 'husker', 'ricesort'], ['ricedryer', 'ricedryer', 'ricedryer', 'husker', 'ricesort', 'nursery', 'ricebags', 'knapsack', 'bench'], { place: ['kei', 1.5, 3.4], isle: ['ricebags', 2], start: 'back' }),
      S(['ricedryer', 'husker', 'ricesort', 'ricefridge'], ['ricefridge', 'ricedryer', 'husker', 'ricesort', 'ricebags', 'ricefridge', 'desk', 'nursery', 'sickles', 'fertilizer'], { isle: ['ricebags', 4], start: 'back' }),
      S(['ricedryer', 'husker', 'ricesort'], ['husker', 'ricesort', 'ricedryer', 'nursery', 'nursery', 'shelf', 'fertilizer', 'knapsack', 'ricedryer', 'bench'], { isle: ['ricebags', 6], start: 'right' }),
    ],
    packing: [
      S(['scaletable', 'cartons'], ['crates', 'cartons', 'scaletable', 'packtable', 'crates', 'baskets', 'desk', 'pallets', 'fridge'], { isle: ['sorter', 1], start: 'left' }),
      S(['packtable', 'scaletable', 'cartons'], ['packtable', 'packtable', 'cartons', 'scaletable', 'crates', 'crates', 'hand', 'baskets', 'shelf'], { isle: ['sorter', 1], start: 'back' }),
      S(['drying', 'peel'], ['drying', 'drying', 'cartons', 'crates', 'sinkw', 'drying', 'scaletable', 'baskets', 'shelf'], { isle: ['peel', 3] }),
      S(['counter', 'cartons', 'scaletable'], ['crates', 'produce', 'cartons', 'scaletable', 'packtable', 'crates', 'fridge', 'baskets'], { isle: ['sorter', 1], desk: 'side' }),
    ],
    teaworks: [
      S(['leafbox', 'steamer', 'teadryer', 'teasort'], ['leafbox', 'steamer', 'teadryer', 'teasort', 'teachests', 'desk', 'sinkw', 'cartons'], { isle: ['tearoll', 2], start: 'right' }),
      S(['leafbox', 'steamer', 'teadryer', 'teasort'], ['steamer', 'leafbox', 'teachests', 'teasort', 'teadryer', 'cartons', 'panel', 'shelf', 'sinkw'], { isle: ['tearoll', 3], start: 'left' }),
      S(['leafbox', 'steamer', 'teadryer', 'teachests'], ['leafbox', 'steamer', 'teadryer', 'teachests', 'sinkw', 'teachests', 'teasort', 'desk'], { isle: ['tearoll', 1], desk: 'side', deskis: 'tasting', start: 'right' }),
      S(['leafbox', 'steamer', 'teadryer', 'teasort'], ['leafbox', 'teachests', 'steamer', 'teadryer', 'teasort', 'cartons', 'teachests', 'scaletable'], { isle: ['tearoll', 2], start: 'left' }),
    ],
    // a rice-drying shed of a map saved before farms were laid out: a drive floor, front to back
    oldrice: [
      S(['ricedryer', 'husker', 'ricesort'], ['nursery', 'ricebags', 'shelf', 'ricedryer', 'ricedryer', 'husker', 'ricesort', 'fertilizer', 'bench', 'sickles', 'drums'], { through: true, isle: ['ricebags', 6], place: ['ricecombine', 2, 4.4], start: 'right' }),
      S(['ricedryer', 'husker', 'ricesort'], ['ricedryer', 'ricedryer', 'husker', 'ricesort', 'ricebags', 'nursery', 'knapsack', 'fertilizer', 'shelf', 'drums'], { through: true, isle: ['ricebags', 4], place: ['tractor', 1.9, 3.8], start: 'left' }),
      S(['ricedryer', 'husker', 'ricesort'], ['fertilizer', 'bench', 'toolchest', 'shelf', 'ricedryer', 'husker', 'ricesort', 'ricebags', 'nursery'], { through: true, isle: ['ricebags', 2], place: ['ricecombine', 2, 4.4], start: 'right' }),
      S(['ricedryer', 'husker', 'ricesort'], ['ricebags', 'ricebags', 'ricedryer', 'husker', 'ricesort', 'nursery', 'nursery', 'fertilizer', 'sickles', 'shelf'], { through: true, isle: ['nursery', 6], place: ['kei', 1.5, 3.4], start: 'left' }),
    ],
    grainshed: [
      S(['drums', 'shelf', 'totes'], ['auger', 'seedbags', 'drums', 'totes', 'shelf', 'tires', 'bench', 'compressor', 'implement', 'chains', 'steel', 'sprayers'], { places: [['combine', 4.2, 8], ['truck', 2.6, 6.8], ['tractor', 2.6, 5]] }),
      S(['bench', 'welding', 'toolwall'], ['bench', 'toolchest', 'welding', 'steel', 'shelf', 'compressor', 'drill', 'drums', 'tires', 'totes', 'battery', 'chains', 'washer'], { places: [['combine', 4.2, 8], ['tractor', 2.6, 5], ['tractor', 2.6, 5]], start: 'back' }),
      S(['seedbags', 'totes', 'scale'], ['seedbags', 'seedbags', 'seedbags', 'totes', 'scale', 'sprayers', 'auger', 'pallets', 'drums', 'shelf', 'implement'], { places: [['combine', 4.2, 8], ['truck', 2.6, 6.8], ['atv', 1.5, 2.8]], start: 'right' }),
      S(['drums', 'bench', 'tires'], ['implement', 'auger', 'tires', 'drums', 'bench', 'toolchest', 'implement', 'shelf', 'totes', 'steel', 'seedbags'], { places: [['tractor', 2.8, 5.6], ['truck', 2.6, 6.8], ['tractor', 2.8, 5.6], ['atv', 1.5, 2.8]] }),
    ],
  };
  // a machine shed: a bay to each big door. What a bay can be: what stands in it, what is along its back and between the bays
  Q.BAYS = {
    machine: { label: 'Machine bay', place: ['tractor', 'mower', 'sprayer', 'wagon', 'atv'], walls: ['drums', 'shelf', 'tires', 'chains', 'pallets', 'ladders', 'fertilizer', 'broom'] },
    shop: { label: 'Workshop bay', place: ['job'], walls: ['bench', 'toolwall', 'toolchest', 'welding', 'compressor', 'shelf', 'grinder', 'steel', 'drill'], first: ['bench', 'toolchest'] },
    store: { label: 'Store bay', stack: true, walls: ['seedbags', 'fertilizer', 'pallets', 'totes', 'cartons', 'scale', 'shelf'], first: ['fertilizer'] },
    plows: { label: 'Plows and mowers', stack: 'implement', walls: ['chains', 'steel', 'drums', 'tires', 'shelf', 'netting'], first: ['chains'] },
    seedling: { label: 'Seedling boxes', stack: 'nursery', walls: ['nursery', 'sickles', 'knapsack', 'fertilizer', 'sinkw', 'shelf', 'nursery'], first: ['nursery', 'sickles'] },
  };
  Q.FLEET = { orchard: ['tractor', 'sprayer', 'mower', 'wagon'], berries: ['tractor', 'mower', 'atv', 'sprayer'], pumpkins: ['tractor', 'wagon', 'mower', 'atv'], treefarm: ['tractor', 'wagon', 'mower', 'atv'], nursery: ['tractor', 'atv', 'truck', 'mower'], hay: ['tractor', 'mower', 'wagon', 'truck'], dairy: ['tractor', 'wagon', 'mower', 'truck'], grain: ['tractor', 'truck', 'sprayer', 'wagon'], cane: ['tractor', 'kei', 'tiller', 'tractor'], paddy: ['ricecombine', 'tractor', 'kei', 'tiller'], persimmons: ['kei', 'sprayer', 'tiller', 'mower'], tea: ['kei', 'tiller', 'mower', 'atv'] };
  Q.MACHINE = { tractor: [2.2, 4.4], mower: [2.2, 3.4], sprayer: [1.8, 4], wagon: [2.2, 5.2], truck: [2.2, 5.6], atv: [1.4, 2.6], kei: [1.5, 3.4], tiller: [1, 2], ricecombine: [2, 4.2], job: [2.2, 4.4] };

  // ---- which plan a building gets ------------------------------------------------------------------------------------------------
  Q.ROAD = { 'farm-orchard': 'stand', 'farm-pumpkins': 'stand', 'farm-berries': 'stand', 'farm-christmas-trees': 'barnshop', 'farm-nursery': 'nurseryshop', 'farm-hay': 'haybarn', 'rfl-grain-farm': 'grainshed', 'jhv-ranch': 'rangehay', 'jhv-dude-ranch': 'office', 'okv-cane-farm': 'cane', 'rjs-paddy-farm': 'rice', 'rjy-farm': 'rice', 'rjs-orchard': 'packing', 'rjs-tea-farm': 'teaworks' };
  Q.FARMOF = { 'farm-orchard': 'orchard', 'farm-pumpkins': 'pumpkins', 'farm-berries': 'berries', 'farm-christmas-trees': 'treefarm', 'farm-nursery': 'nursery', 'farm-hay': 'hay', 'rfl-grain-farm': 'grain', 'jhv-ranch': 'ranch', 'jhv-dude-ranch': 'duderanch', 'okv-cane-farm': 'cane', 'rjs-paddy-farm': 'paddy', 'rjy-farm': 'paddy', 'rjs-orchard': 'persimmons', 'rjs-tea-farm': 'tea' }; // (a saved farm without a plan)
  Q.HIGH = { stand: 3.6, barnshop: 4.4, nurseryshop: 3.8, haybarn: 6, grainshed: 6, rangehay: 5.5, office: 3.2, cane: 4.5, rice: 4.5, packing: 4, teaworks: 4, shed: 4.7, workshop: 3.6, coldstore: 3.8, milkhouse: 2.8, potting: 3 }; // (floor to eaves)

  // ---- the outside, said again from js/barn-3d.js B3.doors and B3.windows, js/farm-plan.js P.sheds, js/buildings.js farmstead ------
  // o: { kind: barn | shed | workshop | coldstore | milkhouse | potting, W, D, look }. The road's buildings are not here: their
  // openings come from js/view3d.js openingsOf, as they do for shops.
  const r2 = (v) => Math.round(v * 100) / 100;
  Q.outside = (o) => {
    const { kind, W, D, look } = o, steel = look === 'steel', dairy = look === 'dairy', doors = [], windows = [], win = (wall, x, w, h, z) => windows.push({ wall, x: r2(x), w, h, z: r2(z) }), big = (wall, x, w, h) => doors.push({ wall, x: r2(x), w: r2(Math.min(w + (steel ? 0.8 : 0.4), W - 1.2)), h, big: true });
    const plain = (wall, L) => { if (steel) return; const n = Math.max(2, Math.floor(L / (dairy ? 2.2 : 3.4))), h = dairy ? 0.7 : 0.95; for (let i = 0; i < n; i++) win(wall, (L / n) * (i + 0.5), 0.85, h, 1.8 - h / 2); };
    const beside = (wall, d) => { if (steel) return; const room = (W - d.w) / 2; if (room > 2.4) for (const s of [-1, 1]) win(wall, d.x + s * (d.w / 2 + room / 2 + 0.1), 0.85, 0.95, 1.85 - 0.475); };
    if (kind === 'barn' || kind === 'dairybarn' || kind === 'oldrice') { big('front', W / 2, 4.2, 4); big('back', W / 2, 3.2, 3.2); beside('front', doors[0]); beside('back', doors[1]); plain('left', D); plain('right', D); }
    else if (kind === 'shed') { const n = Math.max(1, Math.floor(W / 5.8)); for (let i = 0; i < n; i++) big('front', (W * (i + 0.5)) / n, Math.min(4.4, W / n - 1), 3.7); beside('front', doors[0]); plain('left', D); plain('right', D); plain('back', W); }
    else if (kind === 'workshop') { big('front', W * 0.34, 3, 2.7); beside('front', doors[0]); plain('left', D); plain('right', D); plain('back', W); }
    else if (kind === 'coldstore') big('front', W * 0.4, 2.8, 2.9);
    else if (kind === 'milkhouse') { doors.push({ wall: 'front', x: r2(W * 0.3), w: 1.1, h: 2.1 }); win('front', W * 0.68, 1.2, 1, 1.1); for (const s of ['left', 'right']) win(s, D / 2, 0.9, 0.9, 1.15); }
    else if (kind === 'potting') { doors.push({ wall: 'front', x: 1.9, w: 2.4, h: 2.4 }); const n = Math.floor((W - 3.6) / 1.7); for (let i = 0; i < n; i++) win('front', 4 + ((W - 4.6) * (i + 0.5)) / Math.max(1, n), 1.3, 1.2, 1); const side = (s, L) => { const m = Math.round(L / 2.4); for (let i = 0; i < m; i++) win(s, (L * (i + 0.5)) / m, 0.8, 0.9, 1.2); }; side('left', D); side('right', D); side('back', W); }
    return { doors, windows: windows.filter((w) => w.x > -0.4) }; // (js/view3d.js leaves out one whose middle is off the wall)
  };
  // the big sliding leaves of a barn by the road (js/barn-3d.js B3.doors): drawn round its everyday door. Kept clear inside
  Q.leaf = (o) => { if (!Q.ROOMS[o.kind] && o.kind !== 'haybarn' && o.kind !== 'rangehay') return null; if (!o.look || ['workshop', 'coldstore', 'milkhouse', 'potting', 'oldrice'].includes(o.kind) || !o.doors[0]) return null; const w = Math.min(o.look === 'steel' ? 5.4 : 4.6, o.W * (o.W < 11 ? 0.32 : 0.4)), h = Math.min(4, o.fh - 0.75); return w < 2.4 || h < 2.5 ? null : { x: Math.max(w / 2 + 0.3, Math.min(o.W - w / 2 - 0.3, o.doors[0].x)), w, h }; };
  // (what a room can use of them: a window that runs off its wall or stands behind a big door is no window inside)
  Q.usable = (o) => o.windows.filter((w) => { const L = w.wall === 'front' || w.wall === 'back' ? o.W : o.D; return w.x - w.w / 2 > 0.05 && w.x + w.w / 2 < L - 0.05 && !o.doors.some((d) => d.wall === w.wall && Math.abs(d.x - w.x) < (d.w + w.w) / 2); });
})(typeof window !== 'undefined' ? window : globalThis);
