/* Repair and trade shops, and material yards: what each kind of place has, its sizes, and which building types are
 * which (js/trade-carve.js lays them out; tests/trade-plans.mjs checks them; TRADES_PLAN.md has the sources).
 * The app lays its lots out by them through js/industry-plan.js; the yards' things: js/trade-yard.js. Meters. Sizes marked * are looked up; the rest are ours.
 *   tradeRules.TYPES[type id]  { kind, w, d: the building's front and depth, lots: [[W, D]] its packs' lots, ways, floors, up, jp }
 *   tradeRules.WORKS[type id]  the ones the works system (js/works-carve.js) can lay out: { venue, minLot, lots }
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.tradeRules = {});
  Q.BAY = { w: [3.4, 4.6], d: [6.2, 7.6] };  // * (a lift's bay: 14 x 24 ft best, 14 x 20 ft least; ours go narrower in the city)
  Q.BIG = { w: [4.6, 5.8], d: [7.6, 9.4] };  // (a bay for a tractor, a plow truck, a snowcat)
  Q.BOOTH = { w: 4.4, d: 8 };                // * (14 x 26 ft inside)
  Q.AISLE = 6.2;                             // the way between bays, inside
  Q.PATH = [1.3, 1.8];                       // the way between benches, on foot
  Q.HALL = 1.1;
  Q.LANE = { rig: 7, box: 6.4, jp: 5.4, small: 5 }; // * (a lumber yard's lane: 20 ft least, 24 ft better)
  Q.SCALE = { w: 3.2, l: [7, 12.6] };        // * (70 x 11 ft; the length cut to 60%)
  Q.ROW = [3.6, 11.5];                       // how deep a row of sheds, racks or bins can be

  // the rooms down the side of a shop, from the street in: [label, kind, least, most]. The last to be given room is the longest
  const R = (front, ...more) => ({ front, more });
  // floor: work areas [label, odds, least m2, closed]. The first two are always there
  const A = (l) => l.map(([label, odds, least, closed]) => ({ label, odds, least, closed: !!closed }));
  Q.KINDS = {
    'repair garage': { cars: 'car', rooms: R(['Counter and waiting', 3.2, 5], ['Parts room', 2.4, 7], ['Oil and compressor', 1.8, 3]), back: ['Engine bench', 'Tire racks', 'Tool chests', 'Parts washer', 'Brake lathe and bench'], yard: ['Scrap and tires', 'Parts shed', 'Cars waiting', 'Tow pound'] },
    'body shop': { cars: 'car', booth: true, rooms: R(['Counter and waiting', 3, 4.6], ['Parts and panels', 2.6, 7], ['Paint mixing', 2.2, 3.2], ['Compressor', 1.6, 2.4]), back: ['Panel racks', 'Frame straightener tools', 'Sanding bench', 'Welding bench'], yard: ['Scrap metal', 'Panel store', 'Cars waiting', 'Finished cars'] },
    'tire shop': { cars: 'car', rooms: R(['Counter and waiting', 3.4, 5.4], ['Tire store', 4, 9], ['Compressor', 1.6, 2.4]), back: ['Tire racks', 'Tire changers and balancers', 'Wheel racks'], yard: ['Cars waiting', 'Old tires'] },
    'garage row': { cars: 'row', rooms: null, back: [], yard: ['Storage sheds', 'Wash tap and bins'] },
    'machine garage': { cars: 'big', rooms: R(['Office', 2.8, 4.4], ['Crew room', 3, 5], ['Parts room', 2.6, 8], ['Oil store', 1.8, 3]), back: ['Welding bench', 'Parts racks', 'Tool chests', 'Hose and hydraulics bench', 'Tire racks'], yard: ['Machines waiting', 'Attachments', 'Scrap metal'] },
    'metal shop': { rooms: R(['Office', 2.6, 4.2], ['Tool crib', 2, 4.5], ['Compressor and gas', 1.8, 3]), floor: A([['Steel racks', 1, 8], ['Welding tables', 1, 8], ['Shear and brake', 0.8, 9], ['Saws', 0.7, 6], ['Grinding', 0.7, 6], ['Layout tables', 0.6, 8], ['Finished work', 0.6, 7], ['Plasma table', 0.4, 9]]), yard: ['Steel stock', 'Scrap metal', 'Finished work'] },
    'machine shop': { rooms: R(['Office', 2.2, 3.6], ['Tool room', 1.8, 4]), floor: A([['Lathes', 1, 6], ['Milling machines', 1, 6], ['Drills and taps', 0.7, 5], ['Presses', 0.7, 6], ['Grinders', 0.6, 5], ['Bar stock racks', 0.8, 5], ['Inspection bench', 0.6, 4], ['Deburring bench', 0.5, 4], ['Packing', 0.5, 4]]), yard: ['Bar stock', 'Chip bins'] },
    'plating works': { rooms: R(['Office', 2.2, 3.4], ['Chemical store', 1.8, 3]), floor: A([['Plating tanks', 1, 9], ['Rinse tanks', 1, 6], ['Racking benches', 0.9, 5], ['Drying', 0.8, 4], ['Polishing', 0.6, 5], ['Water treatment', 1, 5, 1], ['Packing', 0.5, 4]]), yard: ['Water treatment tanks', 'Drums'] },
    'print shop': { rooms: R(['Counter', 2.4, 4], ['Plates and proofs', 2, 4], ['Ink store', 1.6, 2.4]), floor: A([['Presses', 1, 9], ['Paper store', 1, 6], ['Cutter', 0.9, 5], ['Folding and binding', 0.8, 6], ['Digital printers', 0.6, 6], ['Packing', 0.7, 5]]), yard: ['Paper bins'] },
    'sign shop': { rooms: R(['Counter and samples', 3, 4.4], ['Design office', 2.6, 4.5], ['Paint store', 1.8, 2.6]), floor: A([['Sign making tables', 1, 9], ['Sheet racks', 1, 6], ['Letter bending bench', 0.8, 6], ['Wide printers', 0.8, 7], ['Spray room', 0.8, 9, 1], ['Wiring bench', 0.6, 5], ['Finished signs', 0.6, 7]]), yard: ['Poles and frames', 'Old signs'] },
    'wood shop': { rooms: R(['Office', 2.4, 4], ['Hardware and tools', 2, 4.5], ['Dust collector', 1.6, 2.4]), floor: A([['Saws and planer', 1, 9], ['Benches', 1, 7], ['Lumber racks', 0.9, 6], ['Assembly', 0.8, 8], ['Finishing room', 0.7, 7, 1], ['Finished work', 0.5, 6], ['Clamps and glue-up', 0.5, 5]]), yard: ['Lumber stacks', 'Offcuts'] },
    'barrel shop': { rooms: R(['Office', 2.4, 4], ['Hoops and tools', 2, 4.5]), floor: A([['Stave stacks', 1, 7], ['Barrel raising', 1, 8], ['Firing pots', 0.8, 6], ['Heads and joinery', 0.8, 6], ['Finished barrels', 0.9, 8], ['Hoop bench', 0.6, 5]]), yard: ['Staves drying', 'Barrels'] },
    'builders\' shop': { rooms: R(['Office', 2.8, 4.6], ['Tool crib', 2.4, 5], ['Crew room', 2.6, 4]), floor: A([['Material racks', 1, 9], ['Saws and benches', 1, 9], ['Pipe and conduit racks', 0.7, 6], ['Job staging', 0.8, 8], ['Fittings bins', 0.8, 6], ['Welding bench', 0.5, 6], ['Ladders and scaffold', 0.5, 5]]), yard: ['Lumber stacks', 'Pipe racks', 'Trailers and mixers', 'Containers', 'Sand and gravel bins'] },
    'boat shed': { boats: true, rooms: R(['Office', 2.6, 4], ['Paint and resin store', 2, 3], ['Parts room', 2.4, 5]), floor: A([['Boat bay', 1, 20], ['Engine bench', 1, 6], ['Rigging bench', 0.7, 6], ['Sail and canvas loft', 0.5, 7], ['Wood shop', 0.7, 8], ['Propellers and shafts', 0.5, 5]]), yard: ['Boats on stands', 'Trailers', 'Mast racks'] },
    'surfboard shop': { rooms: R(['Counter and boards', 3, 5], ['Resin store', 1.8, 2.6]), floor: A([['Shaping room', 1, 9, 1], ['Glassing room', 1, 10, 1], ['Sanding room', 0.9, 7, 1], ['Blanks rack', 0.9, 5], ['Curing racks', 0.8, 5], ['Second shaping room', 0.6, 9, 1], ['Finished boards', 0.7, 5]]), yard: ['Bins and rinse tap'] },
    'net shed': { rooms: R(['Office', 2, 3.2], ['Rope and floats', 2, 4]), floor: A([['Net mending floor', 1, 12], ['Net racks', 1, 7], ['Trap stacks', 0.8, 6], ['Engine bench', 0.6, 5], ['Buoys and flags', 0.6, 4]]), yard: ['Nets drying', 'Traps'] },
    'loading shed': { rooms: R(['Office', 2.4, 4], ['Hand trucks', 1.8, 3]), floor: A([['Sorting floor', 1, 10], ['Crates in', 1, 8], ['Crates out', 0.9, 8], ['Repair bench', 0.5, 5], ['Locked cage', 0.5, 5]]), yard: ['Pallets'] },
    'block shop': { rooms: R(['Office', 2.4, 4], ['Mold store', 2, 4]), floor: A([['Block machine', 1, 12], ['Mixer and hopper', 1, 8], ['Curing racks', 0.9, 10], ['Pallets', 0.6, 6], ['Repair bench', 0.5, 5]]), yard: [] },
    'yard office': { rooms: R(['Sales counter', 3, 5], ['Office', 2.4, 4], ['Break room', 2, 3.4]), floor: A([['Tools and hardware', 1, 8], ['Shelves', 1, 7], ['Will-call pickup', 0.7, 6], ['Samples', 0.6, 5], ['Orders desk', 0.5, 5]]), yard: [] },
  };

  // what stands in a yard: [label, how (shed: an open shed; rack; stack; bin; pad; closed), least length, most, odds, least depth]. must: always
  const Y = (l) => l.map(([label, how, lo, hi, odds, dep]) => ({ label, how, l: [lo, hi], odds, dep: dep || 0 }));
  Q.YARDS = {
    lumber: { must: ['Lumber shed', 'Sheet goods shed'], shop: 'yard office', scale: 0, items: Y([['Lumber shed', 'shed', 9, 22, 1, 4.5], ['Sheet goods shed', 'shed', 6, 13, 1, 4.5], ['Long beams on arm racks', 'rack', 7, 14, 0.9], ['Treated lumber', 'stack', 6, 13, 0.9], ['Fence panels', 'stack', 4, 8, 0.7], ['Bagged cement and mortar', 'shed', 4, 8, 0.7], ['Roofing pallets', 'stack', 5, 10, 0.7], ['Saw shed', 'closed', 5, 8, 0.6, 4.5], ['Pipe and rebar racks', 'rack', 5, 9, 0.5], ['Doors and windows', 'closed', 6, 11, 0.5, 4.5], ['Brick and block pallets', 'stack', 5, 10, 0.5]]) },
    coal: { must: ['Coal bins', 'Bagged coal shed'], shop: 'yard office', scale: 1, items: Y([['Coal bins', 'bin', 7, 16, 1, 4], ['Bagged coal shed', 'shed', 4, 9, 1], ['Firewood stacks', 'stack', 4, 9, 0.8], ['Truck shed', 'closed', 4.5, 8, 0.6, 7], ['Sand and gravel bins', 'bin', 5, 10, 0.6, 4], ['Wood pellets shed', 'shed', 4, 7, 0.5], ['Heating oil tank', 'pad', 4, 6, 0.4]]) },
    timber: { must: ['Log stacks', 'Boards drying'], shop: 'wood shop', scale: 0, items: Y([['Log stacks', 'stack', 7, 14, 1], ['Boards drying', 'rack', 6, 12, 1], ['Timber shed', 'shed', 7, 13, 0.9, 4], ['Standing boards shed', 'shed', 5, 9, 0.7], ['Post racks', 'rack', 4, 8, 0.7], ['Bark and offcuts', 'bin', 3, 5, 0.6], ['Saw shed', 'closed', 6, 10, 0.6, 4.5]]) },
    equipment: { must: ['Machines for sale', 'Attachments'], shop: 'machine garage', scale: 0, items: Y([['Machines for sale', 'pad', 9, 22, 1, 4.5], ['Attachments', 'pad', 6, 12, 1], ['Machines waiting for work', 'pad', 7, 13, 0.8, 4.5], ['Wash pad', 'pad', 6, 9, 0.8, 4.5], ['Parts and tires shed', 'shed', 5, 9, 0.7], ['Rental tools shed', 'shed', 5, 10, 0.6], ['Trailers', 'pad', 6, 12, 0.7], ['Fuel tank', 'pad', 3.5, 5, 0.4]]) },
    road: { must: ['Salt shed', 'Sand and gravel bins', 'Plows and spreaders'], shop: 'machine garage', scale: 0, items: Y([['Salt shed', 'closed', 7, 14, 1, 5.5], ['Sand and gravel bins', 'bin', 6, 13, 1, 4], ['Plows and spreaders', 'pad', 6, 12, 1], ['Sign and post racks', 'rack', 4, 7, 0.8], ['Pipe and culvert', 'stack', 5, 9, 0.7], ['Wash pad', 'pad', 6, 8, 0.7, 4.5], ['Fuel tank', 'pad', 3.5, 5, 0.6], ['Truck shed', 'shed', 8, 16, 0.7, 7], ['Cones and barriers', 'stack', 3.5, 6, 0.6]]) },
    builders: { must: ['Scaffold racks', 'Timber and boards'], shop: 'builders\' shop', scale: 0, items: Y([['Scaffold racks', 'rack', 4, 9, 1], ['Timber and boards', 'shed', 4, 9, 1], ['Pipe racks', 'rack', 3.5, 7, 0.7], ['Sand and gravel bins', 'bin', 4, 9, 0.7], ['Storage containers', 'closed', 6, 7, 0.7], ['Trailers and mixers', 'pad', 5, 9, 0.6], ['Bagged cement', 'shed', 3.5, 6, 0.6], ['Brick and block pallets', 'stack', 4, 9, 0.6]]) },
    block: { must: ['Blocks curing', 'Block stacks', 'Sand and gravel bins'], shop: 'block shop', scale: 0, items: Y([['Blocks curing', 'shed', 5, 11, 1], ['Block stacks', 'stack', 6, 14, 1], ['Sand and gravel bins', 'bin', 4.5, 10, 1, 3.6], ['Pavers and curbs', 'stack', 4, 9, 0.7], ['Cement silo', 'pad', 3.6, 4.5, 0.7], ['Stone slabs', 'rack', 4, 8, 0.6], ['Empty pallets', 'stack', 3.5, 5, 0.5]]) },
    cane: { must: ['Cane stacks', 'Cane loading pad'], shop: 'yard office', scale: 2, items: Y([['Cane stacks', 'stack', 8, 18, 1], ['Cane loading pad', 'pad', 7, 12, 1], ['Harvester shed', 'shed', 6, 9, 0.8, 5], ['Empty cane baskets', 'stack', 4, 8, 0.8], ['Trash and leaves bin', 'bin', 4, 7, 0.6], ['Fuel tank', 'pad', 3.5, 5, 0.5]]) },
    boats: { must: ['Boats on stands'], shop: 'boat shed', scale: 0, items: Y([['Boats on stands', 'pad', 9, 20, 1, 5], ['Boat trailers', 'pad', 6, 12, 0.8, 4.5], ['Dinghy racks', 'rack', 4, 8, 0.7], ['Mast racks', 'rack', 8, 12, 0.6], ['Wash pad', 'pad', 6, 9, 0.7, 5], ['Engine shed', 'closed', 4.5, 7, 0.6], ['Shrink-wrapped boats', 'pad', 6, 12, 0.6, 5]]) },
    trade: { must: ['Material racks'], shop: null, scale: 0, items: Y([['Material racks', 'rack', 5, 11, 1], ['Trailers', 'pad', 6, 11, 0.8, 4.5], ['Storage containers', 'closed', 6, 7, 0.8], ['Open shed', 'shed', 6, 13, 0.8, 4.5], ['Work vans', 'pad', 6, 14, 0.8, 5], ['Pallets and crates', 'stack', 4, 8, 0.6], ['Scrap bins', 'bin', 3.6, 6, 0.6], ['Job staging pad', 'pad', 6, 11, 0.6, 4.5]]) },
    cars: { must: ['Cars waiting'], shop: null, scale: 0, items: Y([['Cars waiting', 'cars', 8, 22, 1, 5.2], ['Finished cars', 'cars', 5.4, 14, 0.8, 5.2], ['Tow pound', 'cars', 8, 14, 0.5, 5.2], ['Tires and wheels shed', 'shed', 4, 9, 0.7], ['Scrap metal bin', 'bin', 3.6, 6, 0.6], ['Parts shed', 'closed', 4, 8, 0.6]]) },
  };
  // the label of an area stands for what it is; ways: how a lot can be laid out, with odds
  //   wall: wall to wall at the street   court: at the back, cars waiting in front   side: along one side, doors on the flank
  //   yard: the shop near the street, a lane past it to rows of sheds, racks and bins
  const T = (Q.TYPES = {}), t = (kind, w, d, lots, o) => (ids) => { for (const id of ids.split(' ')) T[id] = Object.assign({ kind, w, d, lots, ways: { wall: 1 } }, o); };
  // tight city lots
  t('repair garage', [9, 15], [14, 22], [[12, 30], [15, 30]], { ways: { wall: 2, court: 1 }, floors: [1, 2], up: 'work' })('nyc-garage');
  t('repair garage', [10, 15.5], [12, 20], [[15, 30]], { ways: { wall: 1, court: 2 } })('nyo-auto-repair');
  t('body shop', [11, 18], [14, 21], [[15, 30], [18, 34]], { ways: { wall: 1, court: 2 } })('btd-body-shop');
  t('body shop', [11, 15], [16, 27], [[15, 38]], { ways: { wall: 1, court: 2 } })('chb-auto-body');
  t('garage row', [18, 36], [6, 6.6], [[15, 38]], { ways: { side: 1 } })('chb-garage-row');
  t('repair garage', [7.6, 12], [13, 24], [[10, 30], [12, 30]], { ways: { wall: 2, court: 1 } })('dcr-auto-repair nsg-auto-garage ngd-auto-garage');
  t('repair garage', [7.4, 12], [12, 22], [[12, 30]], { ways: { wall: 2, court: 1 }, floors: [1, 2], up: 'work' })('chf-alley-garage');
  t('repair garage', [6.6, 12], [9, 14], [[8, 20], [12, 20]], { ways: { wall: 1 } })('bbr-alley-garage');
  t('wood shop', [6.6, 12], [12, 22], [[10, 26], [12, 30], [8, 20]], { ways: { wall: 2 }, floors: [2, 2], up: 'studio' })('nfq-carriage-house ngd-carriage-workshop bbr-carriage-house');
  t('repair garage', [7.6, 10], [12, 20], [[10, 30]], { ways: { wall: 1 }, floors: [2, 2], up: 'home' })('dcr-alley-stable');
  t('loading shed', [9, 12], [14, 24], [[12, 30]], { ways: { wall: 2, court: 1 } })('bdt-loading-shed');
  t('metal shop', [10, 12], [16, 26], [[12, 30]], { ways: { wall: 2, court: 1 } })('chf-bow-truss-shop nsg-canal-workshop');
  t('barrel shop', [8, 20], [14, 26], [[10, 26], [20, 36]], { ways: { wall: 2, court: 1, side: 1 } })('nfq-cooperage');
  t('repair garage', [7, 20], [14, 28], [[7.6, 30.5], [15, 30], [15, 35], [20, 40]], { ways: { wall: 2, court: 1, side: 1 }, floors: [1, 2], up: 'work' })('sfr-garage-workshop lad-garage-workshop');
  t('surfboard shop', [10, 15], [12, 22], [[15, 30]], { ways: { wall: 1, court: 2 } })('sdb-surfboard-shaper');
  t('repair garage', [10, 20], [9, 18], [[20, 40], [20, 35]], { ways: { court: 2, side: 2, wall: 0.5 } })('sdd-auto-shop hnw-auto-shop hnn-auto-shop');
  t('metal shop', [10, 20], [10, 20], [[18, 26], [20, 28], [20, 35], [30, 45], [34, 44]], { ways: { court: 1, side: 1, wall: 0.6, yard: 2 }, yard: 'trade' })('hnn-quonset');
  t('machine garage', [11, 24], [10, 18], [[20, 30], [24, 40]], { ways: { court: 1, side: 1, yard: 1 }, yard: 'road' })('dcf-maintenance-yard');
  // wider lots
  t('body shop', [13, 24], [13, 20], [[30, 42], [30, 46]], { ways: { yard: 1, side: 1, court: 1 }, yard: 'cars' })('laf-auto-body');
  t('tire shop', [12, 26], [10, 15], [[36, 44], [30, 50], [36, 50], [60, 80]], { ways: { yard: 1 }, yard: 'cars' })('smw-tire-and-auto dsw-tire-shop');
  t('builders\' shop', [12, 26], [11, 18], [[30, 42], [30, 50], [60, 42]], { ways: { yard: 1 }, yard: 'trade' })('smw-pole-building pnw-pole-building dsw-steel-building sgf-metal-building');
  t('metal shop', [12, 26], [11, 20], [[30, 42], [30, 50]], { ways: { yard: 1 }, yard: 'trade' })('smw-block-shop dsw-block-shop');
  t('sign shop', [10, 28], [10, 22], [[25, 40], [40, 42], [40, 60]], { ways: { yard: 2, side: 1, court: 1 }, yard: 'trade' })('lvs-sign-shop');
  t('boat shed', [11, 26], [11, 22], [[30, 42], [30, 50], [60, 42], [60, 80]], { ways: { yard: 1 }, yard: 'boats' })('sgf-boat-works');
  t('boat shed', [10, 26], [11, 22], [[15, 30], [25, 40], [40, 42], [40, 50]], { ways: { yard: 2, court: 1 }, yard: 'boats' })('sdb-boat-shed');
  t('machine garage', [14, 34], [12, 20], [[40, 50], [60, 80], [60, 120]], { ways: { yard: 1 }, yard: 'equipment' })('rfl-implement-dealer rfl-quonset-shop');
  t('metal shop', [11, 20], [10, 18], [[20, 40], [30, 45]], { ways: { yard: 2, side: 1, court: 1 }, yard: 'trade' })('jht-metal-shop');
  t('machine garage', [14, 34], [11, 20], [[30, 45], [40, 60], [50, 70]], { ways: { yard: 1 }, yard: 'road' })('jht-road-shop jtv-snowcat-barn');
  t('machine garage', [11, 30], [10, 20], [[20, 40], [30, 45], [40, 60]], { ways: { yard: 1, side: 1, court: 1 }, yard: 'road' })('jtv-maintenance');
  t('metal shop', [10, 24], [10, 20], [[22, 34], [20, 30], [30, 42]], { ways: { court: 1, side: 1, yard: 1 }, yard: 'trade' })('workshop');
  // Japan and Okinawa
  const J = (o) => Object.assign({ jp: true }, o);
  t('repair garage', [6.2, 8], [9, 12.5], [[8, 14], [8, 15]], J({ floors: [1, 2], up: 'home' }))('tkr-garage');
  t('machine shop', [6, 10], [9, 15.5], [[7, 14], [10, 18]], J({ floors: [2, 3], up: 'home' }))('tks-machi-koba');
  t('machine shop', [6, 7], [8.5, 11.5], [[7, 13]], J({ floors: [1, 2], up: 'home' }))('tkb-machi-koba');
  t('plating works', [6, 7], [8.5, 11.5], [[7, 13]], J({ floors: [1, 2], up: 'work' }))('tkb-plating');
  t('print shop', [6, 7], [9, 12.5], [[7, 14]], J({ floors: [2, 3], up: 'work' }))('tks-print-shop');
  t('wood shop', [7, 12], [9, 14], [[10, 18], [12, 18]], J({ floors: [1, 2], up: 'home' }))('rjo-workshop');
  t('repair garage', [10, 18], [8, 14], [[18, 26], [20, 28]], J({ ways: { court: 2, side: 1, wall: 0.5 }, floors: [1, 2], up: 'home' }))('okt-auto-shop');
  t('machine shop', [10, 16], [10, 20], [[16, 24]], J({ ways: { wall: 1, court: 1 }, engine: true }))('okn-port-shop');
  t('print shop', [11, 25], [11, 22], [[16, 24], [26, 36]], J({ ways: { wall: 1, court: 1, side: 1 }, floors: [2, 3], up: 'work' }))('okn-printworks');
  t('net shed', [10, 19], [9, 16], [[20, 28]], J({ ways: { court: 1, side: 1, wall: 1 } }))('rjp-net-shed');
  t('boat shed', [10, 19], [10, 17], [[20, 28]], J({ ways: { court: 1, side: 1 } }))('rjp-boatyard');
  t('machine garage', [12, 24], [10, 16], [[30, 40], [40, 50]], J({ ways: { yard: 1 }, yard: 'equipment' }))('rjr-machinery rjy-plough-shed');
  // the yards
  const S = (yard, kind, w, d, lots, o) => (ids) => t(kind, w, d, lots, Object.assign({ yard, ways: { yard: 1 } }, o))(ids);
  S('lumber', 'yard office', [8, 24], [8, 15], [[30, 45], [40, 60], [30, 42], [30, 50], [60, 42], [60, 80]])('jht-lumber-yard pnw-lumber-yard');
  S('coal', 'yard office', [4.8, 13], [5.5, 11], [[15, 30], [18, 34], [25, 40]])('btd-coal-yard');
  S('equipment', 'machine garage', [13, 28], [11, 17], [[40, 42], [50, 42], [40, 60]])('jhv-equipment-yard');
  S('timber', 'wood shop', [9, 16], [8, 13], [[28, 36]], { jp: true })('rjs-timber-yard');
  S('builders', 'builders\' shop', [6.2, 16], [7, 12], [[28, 36], [12, 20], [8, 14]], { jp: true, ways: { yard: 1, wall: 0.01 } })('tkr-builders-yard');
  S('road', 'machine garage', [11, 20], [9, 13], [[28, 36]], { jp: true })('rjy-road-depot');
  S('block', 'block shop', [7, 13], [8, 13], [[18, 26], [24, 32]], { jp: true })('okt-block-works');
  S('cane', 'yard office', [6, 13], [6, 10], [[30, 40]], { jp: true })('okv-cane-yard');

  // the works system already does these, on lots like these; the rules above are for their other lots
  const V = (venue, minLot, lots) => ({ venue, minLot, lots });
  Q.WORKS = {
    'smw-tire-and-auto': V('auto-garage', [30, 44], [[36, 44], [30, 50], [36, 50]]), 'dsw-tire-shop': V('auto-garage', [30, 44], [[36, 44], [30, 50], [36, 50]]),
    'jht-metal-shop': V('auto-garage', [20, 40], [[20, 40], [30, 45]]), 'jtv-maintenance': V('auto-garage', [20, 40], [[20, 40], [30, 45]]),
    'smw-pole-building': V('construction-company', [30, 50], [[30, 50]]), 'pnw-pole-building': V('construction-company', [30, 50], [[30, 50]]), 'dsw-steel-building': V('construction-company', [30, 50], [[30, 50]]), 'sgf-metal-building': V('construction-company', [30, 50], [[30, 50]]),
    'smw-block-shop': V('construction-company', [30, 50], [[30, 50]]), 'dsw-block-shop': V('construction-company', [30, 50], [[30, 50]]), workshop: V('construction-company', [33, 54], [[33, 54]]),
    'lvs-sign-shop': V('sign-shop', [25, 40], [[25, 40], [40, 42], [40, 60]]), 'sgf-boat-works': V('boat-repair', [30, 50], [[30, 50]]),
  };
})(typeof window !== 'undefined' ? window : globalThis);
