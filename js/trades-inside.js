/* What the repair and trade shops and the offices of the material yards (js/industry-plan.js, family 'trade') have in
 * their rooms. js/industry-inside.js lays out their floors as it does a warehouse's, its walls, doors, lamps and ways to
 * walk, and asks here what each area is and what stands in it. No browser in it.
 *   TI.ask(Q)      the floor's rooms by what they are here: a bay with a car in it, a work area, a store room
 *   TI.kit(K)      { hall(), room(r, a), stands } the furnishing of one floor, K: the helpers of planOnce
 *   TI.short(plan, Q)  how many areas are without what they are for
 * WORK: by the area's label, what it is for (m, one for every `per` square meters, `mid`: out on the floor with a way
 * round it), what goes along its walls (f). T: every thing by name, from the furniture catalog.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), TI = (MB.tradesInside = {}), PI = Math.PI;
  const wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], area = (r) => wide(r) * deep(r);
  const over = (a, b, e = 0) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
  const r3 = (v) => Math.round(v * 1000) / 1000;

  // ---- what an area is -----------------------------------------------------------------------------------------------
  const kindOf = (a) => {
    if (/^(restrooms|aisle|truck way|stairs?|lift|supplies|hall|counter|break)$/.test(a.kind)) return a.kind;
    if (a.kind === 'office') return /crew|break/i.test(a.label) ? 'break' : 'office';
    if (a.kind === 'bay') return /^loading/i.test(a.label) ? 'bay' : a.open ? 'carbay' : 'garage';
    if (a.kind === 'booth') return 'booth';
    return a.open ? 'job' : 'shoproom';
  };
  // which sides of rect a another one lies against, and how much of them: { side, at, len }
  const touch = (a, b) => {
    const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[2], b[2]), y0 = Math.max(a[1], b[1]), y1 = Math.min(a[3], b[3]), e = 0.08;
    if (y1 - y0 > 0.6) { if (Math.abs(a[0] - b[2]) < e) return { side: 'left', at: [a[0], (y0 + y1) / 2], len: y1 - y0 }; if (Math.abs(a[2] - b[0]) < e) return { side: 'right', at: [a[2], (y0 + y1) / 2], len: y1 - y0 }; }
    if (x1 - x0 > 0.6) { if (Math.abs(a[1] - b[3]) < e) return { side: 'front', at: [(x0 + x1) / 2, a[1]], len: x1 - x0 }; if (Math.abs(a[3] - b[1]) < e) return { side: 'back', at: [(x0 + x1) / 2, a[3]], len: x1 - x0 }; }
    return null;
  };
  TI.ask = (Q) => {
    const rooms = Q.rooms.map((a) => { const drive = Q.outs.some((o) => o.room === a.id && o.kind === 'bay'); return Object.assign({}, a, { kind: kindOf(a) }, !a.open && drive ? { tall: true } : {}); }), inner = Q.inner.map((d) => Object.assign({}, d));
    // (a paint booth a car has to get into from the bay beside it: a wide way in, not a room door)
    for (const a of rooms) if (a.kind === 'booth' && !a.tall) {
      const t = rooms.filter((b) => b.kind === 'carbay' || b.kind === 'truck way').map((b) => touch(a.rect, b.rect)).filter(Boolean).sort((p, q) => q.len - p.len)[0]; if (!t || t.len < 2.7) continue;
      const w = r3(Math.min(3.2, t.len - 0.4)), had = inner.find((d) => d.a === a.id || d.b === a.id), d = { at: t.at.map(r3), face: { left: [-1, 0], right: [1, 0], front: [0, -1], back: [0, 1] }[t.side], w, kind: 'way' }; if (had) Object.assign(had, d); else inner.push(Object.assign({ a: a.id, b: rooms.find((b) => b !== a && touch(a.rect, b.rect)).id }, d));
    }
    return Object.assign({}, Q, { rooms, inner });
  };

  // ---- the things ------------------------------------------------------------------------------------------------------
  const K1 = (family, style, kind, more) => [family, style, Object.assign({ kind: [kind] }, more)], G1 = (goods) => ['shopwall', 'shop', { goods, look: ['steel', 'pipe', 'plank', 'crates'] }];
  const PUNCH = { look: ['shopgreen', 'safetyblue'] }, FRAME = { look: ['machinegray', 'oldcream'] };
  const T = {
    // machines
    lathe: K1('metalmachine', 'shop', 'lathe'), drill: K1('metalmachine', 'shop', 'drill'), grinder: K1('metalmachine', 'shop', 'grinder'), brakelathe: K1('metalmachine', 'shop', 'brakelathe'),
    changer: K1('garagemachine', 'shop', 'tirechanger'), balancer: K1('garagemachine', 'shop', 'balancer'), compressor: K1('garagemachine', 'shop', 'compressor'), partswasher: K1('garagemachine', 'shop', 'partswasher'), oildrain: K1('garagemachine', 'shop', 'oildrain'), wastetank: K1('garagemachine', 'shop', 'wastetank'), reels: K1('garagemachine', 'shop', 'reels'),
    bandsaw: K1('woodmachine', 'shop', 'shipsaw'), planer: K1('woodmachine', 'shop', 'planer'), jointer: K1('woodmachine', 'shop', 'jointer'), tablesaw: ['tablesaw', 'shop', {}], dust: ['dustcollector', 'shop', {}], router: ['cncrouter', 'works', {}],
    mill: K1('craftfix', 'trade', 'mill'), punch: K1('craftfix', 'trade', 'press', PUNCH), hydraulic: K1('craftfix', 'trade', 'press', FRAME), brake: K1('craftfix', 'trade', 'brake', PUNCH), shear: K1('craftfix', 'trade', 'brake', FRAME), brakeS: K1('craftfix', 'trade', 'brake', PUNCH).concat({ w: 2.0, d: 1.3 }),
    tanks: K1('craftfix', 'trade', 'tanks'), tanksS: K1('craftfix', 'trade', 'tanks').concat({ w: 2.2, d: 1.0 }), offset: K1('craftfix', 'trade', 'offset'), offsetS: K1('craftfix', 'trade', 'offset').concat({ w: 2.4, d: 1.2 }), cutter: K1('craftfix', 'trade', 'cutter'), folder: K1('craftfix', 'trade', 'folder'), folderS: K1('craftfix', 'trade', 'folder').concat({ w: 2.2, d: 0.8 }),
    cask: K1('craftfix', 'trade', 'cask', PUNCH), firecask: K1('craftfix', 'trade', 'cask', FRAME), shaping: K1('craftfix', 'trade', 'shapestand', PUNCH), glassing: K1('craftfix', 'trade', 'shapestand', FRAME), blanks: K1('craftfix', 'trade', 'boards', { look: ['safetyblue', 'oldcream'] }), boards: K1('craftfix', 'trade', 'boards', { look: ['shopgreen'] }), cure: K1('craftfix', 'trade', 'boards', { look: ['machinegray'] }),
    nets: K1('craftfix', 'trade', 'nets', { look: ['shopgreen', 'machinegray'] }), mending: K1('craftfix', 'trade', 'nets', { look: ['safetyblue', 'oldcream'] }), traps: K1('craftfix', 'trade', 'traps'), blockmaker: K1('craftfix', 'trade', 'blockmaker'), mixer: K1('craftfix', 'trade', 'mixer'), mixerS: K1('craftfix', 'trade', 'mixer').concat({ w: 1.4, d: 1.3 }), blocks: K1('craftfix', 'trade', 'blocks'), panels: K1('craftfix', 'trade', 'panels'),
    enginestand: ['enginestand', 'shop', {}], crane: ['shopcrane', 'shop', { look: ['folding'] }], gantry: ['shopcrane', 'shop', { look: ['gantry', 'aframe'] }], spray: ['spraybooth', 'works', {}],
    // benches and tables
    bench: ['repairbench', 'antiques', {}], welding: K1('tradebench', 'shop', 'welding'), joiner: K1('tradebench', 'shop', 'joiner'), resin: K1('tradebench', 'shop', 'resin'), mixing: K1('tradebench', 'shop', 'mixing'), battery: K1('tradebench', 'shop', 'battery'), spar: K1('tradebench', 'shop', 'spar'), miter: ['jobbench', 'works', { work: ['miter'] }], carving: ['jobbench', 'works', { work: ['carving'] }], wiring: ['jobbench', 'works', { work: ['charging'] }],
    packing: ['foldtable', 'coin', { look: ['laminate', 'butcher'], finish: ['wood'] }, { w: 1.8, d: 0.8 }], layout: ['foldtable', 'coin', { look: ['steel'] }, { w: 2.0, d: 0.9 }], assembly: ['foldtable', 'coin', { look: ['butcher'], finish: ['wood'] }, { w: 2.0, d: 1.0 }], drafting: ['plantable', 'shop', {}], vinyltable: ['vinyltable', 'works', {}], sailtable: K1('sailfix', 'club', 'sailtable'), seat: ['sitbench', 'studio', { look: ['slat', 'plank', 'steel'] }, { w: 1.5 }],
    // racks and shelves
    toolcab: K1('toolchest', 'shop', 'cabinet'), toolcart: K1('toolchest', 'shop', 'cart'), toolboard: ['hangboard', 'shop', { goods: ['tools'] }], hangtires: ['hangboard', 'shop', { goods: ['tires'] }], toolshelf: ['bayshelf', 'works', { goods: ['tools'] }], bins: ['partsdrawers', 'marine', {}], nailbins: ['nailbins', 'shop', {}],
    tires: K1('storerack', 'shop', 'tires'), clamps: K1('storerack', 'shop', 'clamps'), varnish: K1('storerack', 'shop', 'varnish'), cloth: K1('storerack', 'shop', 'cloth'), sails: K1('storerack', 'shop', 'sails'), chain: K1('storerack', 'shop', 'chain'), tarps: K1('storerack', 'shop', 'tarps'), motors: K1('storerack', 'shop', 'outboards'), patterns: K1('storerack', 'shop', 'patterns'),
    steel: ['yardrack', 'works', { load: ['steel'] }, { w: 3.6, d: 1.0 }], steelS: ['yardrack', 'works', { load: ['steel'] }, { w: 2.8, d: 0.8 }], pipe: ['yardrack', 'works', { load: ['pipe'] }, { w: 3.2, d: 0.9 }], pipeS: ['yardrack', 'works', { load: ['pipe'] }, { w: 2.8, d: 0.8 }], timber: ['yardrack', 'works', { load: ['lumber'] }, { w: 3.4, d: 1.0 }], timberS: ['yardrack', 'works', { load: ['lumber'] }, { w: 2.8, d: 0.8 }], poles: ['yardrack', 'works', { load: ['staging'] }, { w: 2.8, d: 0.9 }], lumber: ['lumber', 'shop', {}], planks: K1('yardpile', 'shop', 'planks'), blocking: K1('yardpile', 'shop', 'blocking'),
    palletrack: ['palletrack', 'works', { goods: ['build'] }], shelf: ['rack', 'stockroom', { kind: ['boltless'], goods: ['boxes', 'mixed', 'crates', 'cans'], finish: ['gray'] }, { w: 1.22, h: 2.13 }], paper: ['rack', 'stockroom', { kind: ['boltless'], goods: ['boxes'], finish: ['gray'] }, { w: 1.83, d: 0.61, h: 2.13 }], hardware: G1(['hardware']), plumbing: G1(['plumbing']), powertools: G1(['powertools']), paints: G1(['paint']),
    sheets: ['sheetrack', 'works', {}], signs: ['signrack', 'works', {}], vinyl: ['vinylrolls', 'works', {}], drying: ['dryingrack', 'works', {}], printer: ['bigprinter', 'works', {}], plans: ['planrack', 'works', {}], signsamples: ['signsamples', 'works', {}], samples: ['stonesamples', 'works', {}], ladders: ['ladderrack', 'works', {}], jobbox: ['jobbox', 'works', {}], crib: ['cribcounter', 'works', { look: ['cabinet', 'timber', 'steel'] }], mesh: ['cribcounter', 'works', { look: ['mesh'] }],
    ropes: K1('gearwall', 'marine', 'ropes'), anchors: K1('gearwall', 'marine', 'anchors'), ropedrums: K1('dockfix', 'dock', 'ropedrums'), buoys: K1('dockfix', 'dock', 'buoys'), props: K1('dockfix', 'dock', 'propstand'), diesel: K1('dockfix', 'dock', 'dieselstand'), cubbies: K1('dockfix', 'dock', 'kitcubby'), spars: K1('sailfix', 'club', 'spars'),
    // stores
    drums: ['oildrums', 'shop', { look: ['row', 'rack', 'pallet'] }], totes: ['oildrums', 'shop', { look: ['totes'] }], flammables: K1('safetykit', 'shop', 'flammables'), bottles: K1('safetykit', 'shop', 'bottles'), eyewash: K1('safetykit', 'shop', 'eyewash'), washer: K1('safetykit', 'shop', 'washer'), exhaust: K1('safetykit', 'shop', 'exhaust'), staging: K1('safetykit', 'shop', 'staging'), testtank: K1('safetykit', 'shop', 'testtank'), gearcage: K1('safetykit', 'shop', 'cage'), jobs: K1('safetykit', 'shop', 'jobs'),
    pallet: ['stock', 'stockroom', { kind: ['pallet'], load: ['full'] }, { h: 1.4 }], part: ['stock', 'stockroom', { kind: ['pallet'], load: ['part'] }, { h: 1.4 }], cartons: ['stock', 'stockroom', { kind: ['cartons'], load: ['full'] }], crates: ['stock', 'stockroom', { kind: ['crates'], load: ['full'] }], cage: ['stock', 'stockroom', { kind: ['cage'], load: ['full', 'part'] }], handtruck: ['stock', 'stockroom', { kind: ['handtruck'] }], jack: K1('utility', 'stockroom', 'palletjack'), cart: K1('utility', 'stockroom', 'cart'), ladder: K1('utility', 'stockroom', 'ladder'), trash: ['floorkit', 'floor', { kind: ['trashcan'] }], fan: ['floorkit', 'floor', { kind: ['floorfan'] }],
    barrel: ['winebarrel', 'cellar', { look: ['standing'] }], barrels: ['winebarrel', 'cellar', { look: ['cradle'] }], tinter: ['paintmix', 'shop', {}], sacks: ['palletload', 'works', { goods: ['bags'] }], stones: ['palletload', 'works', { goods: ['brick', 'stone', 'paver', 'slate'] }], filer: ['office', 'office', { kind: ['filer'], drawers: ['four', 'lateral3', 'three'] }], copier: ['copier', 'office', {}],
  };

  // ---- the work areas --------------------------------------------------------------------------------------------------
  const J = (m, per, f, o) => Object.assign({ m, per, f }, o), TOOLS = ['toolcab', 'toolcart', 'toolboard', 'toolshelf'], STORE = ['shelf', 'cartons', 'shelf', 'shelf'];
  const WORK = {
    // the machine shop, the metal shop
    'Lathes': J(['lathe'], 5.5, ['toolcab', 'bins', 'steelS', 'toolcart']), 'Milling machines': J(['mill'], 6, ['toolcab', 'bins', 'toolcart', 'bench']), 'Presses': J(['punch', 'hydraulic'], 6, ['toolcab', 'bins', 'toolcart']), 'Grinders': J(['grinder', 'drill', 'bench'], 4, ['toolcab', 'grinder', 'toolboard']), 'Drills and taps': J(['drill'], 3.6, ['bench', 'toolcab', 'bins']),
    'Deburring bench': J(['bench'], 6, ['toolboard', 'grinder', 'toolcart', 'bins']), 'Inspection bench': J(['bench'], 6, ['toolcab', 'bins', 'shelf', 'toolboard']), 'Packing': J(['packing'], 6, STORE, { mid: 1 }), 'Bar stock racks': J(['steel', 'steelS'], 7, ['pipeS', 'steelS', 'bandsaw']),
    'Steel racks': J(['steel', 'steelS'], 8, ['steelS', 'pipeS', 'sheets']), 'Shear and brake': J(['brake', 'shear', 'brakeS'], 11, ['sheets', 'toolcab', 'steelS'], { mid: 1 }), 'Saws': J(['bandsaw', 'miter'], 7, ['steelS', 'toolcab', 'toolboard', 'trash']), 'Plasma table': J(['router'], 16, ['sheets', 'bottles', 'toolcab', 'sheets'], { mid: 1 }), 'Welding tables': J(['welding'], 6.5, ['bottles', 'toolcab', 'toolcart', 'clamps', 'toolboard'], { mid: 1 }),
    'Layout tables': J(['layout'], 7, ['toolboard', 'toolcab', 'bins', 'steelS'], { mid: 1 }), 'Grinding': J(['grinder', 'welding'], 5, ['toolcab', 'toolboard', 'grinder', 'bottles']),
    // the wood shop, the cooper's
    'Saws and planer': J(['tablesaw', 'planer', 'jointer', 'bandsaw'], 7, ['lumber', 'toolcab', 'jointer', 'dust', 'toolboard'], { mid: 1 }), 'Benches': J(['joiner'], 6, ['toolboard', 'clamps', 'toolcab', 'bins', 'carving'], { mid: 1 }), 'Clamps and glue-up': J(['clamps'], 5, ['joiner', 'lumber', 'clamps', 'toolboard']), 'Assembly': J(['assembly'], 8, ['clamps', 'toolboard', 'toolcab', 'bins'], { mid: 1 }), 'Lumber racks': J(['timber', 'lumber'], 7, ['lumber', 'timberS', 'planks']), 'Finished work': J(['crates', 'palletrack'], 5, ['crates', 'shelf', 'part', 'shelf', 'cartons']),
    'Barrel raising': J(['cask'], 6.5, ['joiner', 'lumber', 'toolboard', 'barrel'], { mid: 1, most: 6 }), 'Firing pots': J(['firecask'], 6.5, ['barrel', 'toolboard', 'barrels', 'barrel'], { mid: 1, most: 6 }), 'Heads and joinery': J(['joiner', 'bandsaw'], 7, ['lumber', 'toolboard', 'clamps', 'planer']), 'Hoop bench': J(['welding', 'hydraulic'], 7, ['chain', 'toolboard', 'steelS', 'barrel']), 'Stave stacks': J(['planks', 'lumber'], 7, ['planks', 'lumber', 'timberS']), 'Finished barrels': J(['barrels', 'barrel'], 1.7, ['barrel', 'barrels'], { mid: 1, close: 1, most: 24 }),
    // the print shop, the sign shop
    'Cutter': J(['cutter'], 9, ['paper', 'cartons', 'packing'], { mid: 1 }), 'Digital printers': J(['printer', 'copier'], 7, ['vinyl', 'paper', 'copier', 'packing']), 'Folding and binding': J(['folder', 'folderS'], 8, ['packing', 'paper', 'cartons', 'paper']), 'Paper store': J(['paper', 'pallet'], 5, ['paper', 'pallet', 'cartons', 'paper']), 'Printing presses': J(['offset', 'offsetS'], 11, ['paper', 'flammables', 'pallet', 'cartons'], { mid: 1 }),
    'Finished signs': J(['signs'], 6, ['signs', 'drying', 'crates']), 'Sheet racks': J(['sheets'], 5, ['sheets', 'signs', 'vinyl']), 'Letter bending bench': J(['layout', 'bench'], 7, ['sheets', 'toolboard', 'toolcab', 'bins'], { mid: 1 }), 'Sign making tables': J(['vinyltable'], 11, ['vinyl', 'toolboard', 'signs', 'toolcab'], { mid: 1 }), 'Wide printers': J(['printer'], 7, ['vinyl', 'printer', 'vinyl', 'signs']), 'Wiring bench': J(['wiring'], 6, ['bins', 'toolcab', 'toolboard', 'shelf']),
    // cars and machines
    'Brake lathe and bench': J(['brakelathe', 'bench'], 5, ['toolcab', 'toolboard', 'shelf', 'toolcart']), 'Engine bench': J(['enginestand', 'bench'], 5, ['toolcab', 'crane', 'toolboard', 'bins']), 'Parts washer': J(['partswasher', 'wastetank'], 7, ['drums', 'shelf', 'toolcab', 'oildrain']), 'Tire racks': J(['tires'], 4.5, ['tires', 'hangtires', 'jack'], { close: 1 }), 'Tool chests': J(['toolcab', 'toolboard'], 4, TOOLS.concat('reels')), 'Tire changers and balancers': J(['changer', 'balancer'], 4.5, ['toolcab', 'hangtires', 'toolcart', 'compressor']), 'Wheel racks': J(['tires', 'hangtires'], 4.5, ['hangtires', 'tires', 'shelf']),
    'Hose and hydraulics bench': J(['hydraulic', 'bench'], 7, ['reels', 'bins', 'chain', 'toolcab']), 'Parts racks': J(['hardware', 'shelf'], 3, ['shelf', 'hardware', 'bins', 'powertools']), 'Welding bench': J(['welding'], 8, ['bottles', 'toolcab', 'toolboard', 'steelS', 'grinder']),
    'Frame straightener tools': J(['hydraulic', 'gantry'], 12, ['chain', 'toolcab', 'toolboard', 'crane']), 'Masking and drying': J(['drying'], 5, ['vinyl', 'drying', 'cart']), 'Panel racks': J(['panels'], 5, ['panels', 'shelf', 'cart']), 'Sanding bench': J(['bench', 'carving'], 7, ['toolcab', 'drying', 'toolboard', 'shelf']),
    // builders, yards, sheds
    'Fittings bins': J(['bins', 'nailbins'], 4, ['bins', 'plumbing', 'hardware', 'shelf']), 'Material racks': J(['timber', 'palletrack', 'timberS'], 8, ['palletrack', 'lumber', 'part', 'sacks']), 'Pipe and conduit racks': J(['pipe', 'pipeS'], 8, ['pipeS', 'plumbing', 'bins']), 'Job staging': J(['staging', 'jobbox'], 6, ['jobbox', 'part', 'cartons', 'cart']), 'Ladders and scaffold': J(['ladders', 'poles'], 7, ['ladders', 'poles', 'jobbox']), 'Saws and benches': J(['tablesaw', 'miter'], 9, ['toolboard', 'lumber', 'toolcab', 'bench'], { mid: 1 }),
    'Orders desk': J(['crib'], 12, ['plans', 'filer', 'shelf', 'seat']), 'Samples': J(['samples'], 5, ['samples', 'bins', 'samples']), 'Shelves': J(['hardware', 'shelf'], 3, ['plumbing', 'paints', 'hardware', 'powertools', 'shelf']), 'Tools and hardware': J(['toolboard', 'nailbins'], 3.5, ['powertools', 'hardware', 'toolboard', 'nailbins']), 'Will-call pickup': J(['part', 'stones'], 6, ['pallet', 'cart', 'shelf', 'sacks', 'jack']),
    'Crates in': J(['pallet', 'crates'], 4.5, ['crates', 'pallet', 'jack', 'crates'], { mid: 1 }), 'Crates out': J(['crates', 'pallet'], 4.5, ['pallet', 'crates', 'handtruck'], { mid: 1 }), 'Locked cage': J(['gearcage', 'mesh'], 8, ['shelf', 'gearcage', 'crates']), 'Sorting floor': J(['packing', 'cage'], 5, ['cage', 'shelf', 'handtruck', 'cartons'], { mid: 1 }), 'Repair bench': J(['bench', 'carving'], 7, ['toolboard', 'lumber', 'toolcab', 'part']),
    // the water
    'Propellers and shafts': J(['props'], 8, ['props', 'toolcab', 'bench', 'pipeS']), 'Rigging bench': J(['bench', 'ropedrums'], 7, ['ropes', 'spars', 'toolboard', 'anchors']), 'Sail and canvas loft': J(['sailtable'], 14, ['sails', 'cloth', 'spars', 'sails'], { mid: 1 }), 'Wood shop': J(['bandsaw', 'joiner', 'planer'], 9, ['lumber', 'clamps', 'toolboard', 'planks']),
    'Net racks': J(['nets'], 6, ['nets', 'cubbies', 'ropes']), 'Net mending floor': J(['mending'], 8, ['ropes', 'seat', 'ropedrums', 'cubbies'], { mid: 1 }), 'Trap stacks': J(['traps'], 4, ['traps', 'ropes', 'traps'], { close: 1 }), 'Buoys and flags': J(['buoys'], 6, ['buoys', 'ropedrums', 'anchors', 'ropes']),
    // blocks, plating, boards
    'Block machine': J(['blockmaker'], 14, ['blocks', 'part', 'toolcab', 'trash'], { mid: 1 }), 'Mixer and hopper': J(['mixer', 'mixerS'], 14, ['sacks', 'drums', 'washer', 'sacks'], { mid: 1 }), 'Pallets': J(['blocks'], 4, ['blocks', 'stones', 'part', 'jack']),
    'Plating tanks': J(['tanks', 'tanksS'], 9, ['drums', 'eyewash', 'tanksS', 'drying']), 'Rinse tanks': J(['tanksS'], 8, ['drying', 'washer', 'cart', 'eyewash']), 'Racking benches': J(['bench'], 5, ['drying', 'shelf', 'cart']),
    'Drying': J(['drying'], 5, ['drying', 'cart', 'fan']), 'Polishing': J(['grinder', 'bench'], 5, ['toolboard', 'cart', 'shelf']), 'Water treatment': J(['totes', 'testtank'], 5, ['drums', 'eyewash', 'shelf', 'washer']),
    'Blanks rack': J(['blanks'], 6, ['blanks', 'shelf']), 'Curing racks': J(['cure'], 6, ['cure', 'fan', 'shelf']), 'Finished boards': J(['boards'], 6, ['boards', 'cure', 'cartons']),
    // rooms with walls
    'Oil and compressor': J(['compressor', 'drums'], 6, ['wastetank', 'shelf', 'drums', 'shelf']), 'Compressor': J(['compressor'], 12, ['shelf', 'reels', 'toolcab', 'shelf']), 'Compressor and gas': J(['compressor', 'bottles'], 7, ['bottles', 'shelf', 'flammables']), 'Paint mixing': J(['mixing', 'tinter'], 7, ['paints', 'flammables', 'paints']), 'Oil store': J(['drums'], 5, ['drums', 'shelf', 'trash']), 'Chemical store': J(['drums', 'totes'], 4, ['eyewash', 'flammables', 'shelf']), 'Ink store': J(['paints'], 4, ['paints', 'flammables', 'shelf']), 'Paint store': J(['paints'], 4, ['paints', 'flammables', 'varnish', 'shelf']), 'Paint and resin store': J(['paints', 'drums'], 5, ['flammables', 'paints', 'cloth', 'shelf']), 'Resin store': J(['drums', 'resin'], 6, ['flammables', 'cloth', 'shelf']), 'Dust collector': J(['dust'], 14, ['trash', 'shelf', 'cartons']),
    'Parts room': J(['bins', 'hardware'], 4.5, ['shelf', 'bins', 'hardware', 'shelf']), 'Tool crib': J(['toolshelf', 'toolcab'], 4.5, ['bins', 'toolboard', 'powertools', 'toolshelf']), 'Tool room': J(['toolcab', 'toolshelf'], 4, ['bins', 'toolboard', 'grinder']), 'Hardware and tools': J(['nailbins', 'toolboard'], 4.5, ['bins', 'powertools', 'hardware']), 'Mold store': J(['patterns', 'shelf'], 4, ['shelf', 'patterns']), 'Hoops and tools': J(['chain', 'toolboard'], 6, ['toolshelf', 'bins', 'chain']), 'Parts and panels': J(['panels'], 6, ['shelf', 'panels', 'hardware']), 'Tire store': J(['tires'], 5, ['tires', 'hangtires']), 'Plates and proofs': J(['plans', 'drafting'], 6, ['filer', 'plans', 'shelf']), 'Rope and floats': J(['ropes', 'buoys'], 5, ['ropedrums', 'ropes', 'shelf']), 'Hand trucks': J(['handtruck', 'jack', 'cart'], 4, ['shelf', 'handtruck', 'cart', 'cartons']),
    'Spray room': J(['spray'], 16, ['drying', 'paints', 'flammables', 'drying'], { mid: 1 }), 'Finishing room': J(['spray', 'drying'], 14, ['varnish', 'drying', 'flammables']), 'Shaping room': J(['shaping'], 12, ['blanks', 'bench', 'toolboard', 'trash'], { mid: 1 }), 'Second shaping room': J(['shaping'], 12, ['blanks', 'bench', 'toolboard', 'trash'], { mid: 1 }), 'Glassing room': J(['glassing'], 10, ['resin', 'cloth', 'cure', 'flammables'], { mid: 1 }), 'Sanding room': J(['shaping'], 12, ['cure', 'bench', 'trash', 'toolboard'], { mid: 1 }),
  };
  const PLAIN = J(['shelf'], 4, ['shelf', 'cartons', 'shelf']);
  const workOf = (a, kind) => (a.label === 'Presses' && kind === 'print shop' ? WORK['Printing presses'] : WORK[a.label]) || PLAIN;
  // what stands by the sales counter, by trade
  const WARES = { 'tire shop': ['tires', 'hangtires'], 'repair garage': ['hardware', 'tires'], 'sign shop': ['signsamples', 'signs'], 'surfboard shop': ['boards', 'boards'], 'print shop': ['signsamples', 'paper'], 'yard office': ['samples', 'hardware'], 'net shed': ['ropes', 'cubbies'], 'boat shed': ['ropes', 'anchors'], 'body shop': ['paints', 'shelf'], 'barrel shop': ['barrel', 'barrels'], 'machine garage': ['hardware', 'bins'] };

  // ---- the furnishing --------------------------------------------------------------------------------------------------
  TI.kit = (k) => {
    const { Q, L, R, W, D, H, pickH, closed, hall, inside, put, backTo, first, few, one, hung, size, keep, walls, doors, ROOMS, chairAt, desk, filer, board, plant, bin, WS, TURN, IN2, flat, lineOf, shuffled } = k, F = MB.furnish, stands = [], cars = [], byId = new Map(Q.rooms.map((a) => [a.id, a]));
    const wallRects = () => walls.map((w) => [w.x0, w.y0, w.x1, w.y1]), solids = () => L.pieces.filter((p) => !p.flat && !p.inWall && p.z0 < 1.9 && p.role !== 'light').map((p) => p.rect);
    // one of a thing: its model the same all over the place, what is on it not
    const base = (name) => one('t.' + name, () => { const [fam, style, fix, dims] = T[name]; return L.roll(fam, F.families[fam].styles[style] ? style : Object.keys(F.families[fam].styles)[0], fix, dims); });
    const thing = (name) => few(3, 'v.' + name, (i) => { const b = base(name); if (!i) return b; const [fam, style, fix, dims] = T[name], same = {}; for (const s of ['look', 'finish', 'species', 'tone', 'kind', 'drawers']) if (F.families[fam].slots[s] && b[s] != null) same[s] = [b[s]]; return L.roll(fam, F.families[fam].styles[style] ? style : Object.keys(F.families[fam].styles)[0], Object.assign({}, fix, same), Object.assign({ w: b.w, d: b.d, h: b.h }, dims)); });
    const fits = (s) => size(s)[2] < H - 0.05;
    // clear floor: no wall, nothing standing, no car
    const clear = (r, but) => r[0] > -0.01 && r[1] > -0.01 && r[2] < W + 0.01 && r[3] < D + 0.01 && !wallRects().some((w) => over(r, w, 0.01)) && !cars.some((c) => over(r, c, 0.01)) && !L.pieces.some((p) => p !== but && !p.flat && !p.inWall && p.z0 < 1.9 && p.role !== 'light' && over(r, p.rect, 0.01));
    // what lies past each side of an area: a wall, another work area, or a way or a bay, which nothing stands along
    const sideOf = (a, r, w) => { const [lo, hi] = lineOf(r, w), n = IN2[w]; let wall = 0, way = 0; for (let i = 0; i < 9; i++) { const u = lo + ((i + 0.5) * (hi - lo)) / 9, p = { front: [u, r[1]], back: [u, r[3]], left: [r[0], u], right: [r[2], u] }[w], q = [p[0] - n[0] * 0.1, p[1] - n[1] * 0.1]; if (q[0] < 0 || q[1] < 0 || q[0] > W || q[1] > D || walls.some((v) => q[0] > v.x0 - 0.03 && q[0] < v.x1 + 0.03 && q[1] > v.y0 - 0.03 && q[1] < v.y1 + 0.03)) { wall++; continue; } const b = Q.rooms.find((e) => q[0] > e.rect[0] && q[0] < e.rect[2] && q[1] > e.rect[1] && q[1] < e.rect[3]); if (!b || b.kind !== 'job') way++; } return wall ? (wall === 9 ? 'wall' : 'part') : way ? 'way' : 'work'; };
    const sidesOf = (a, r) => { const l = shuffled(WS).map((w) => [w, sideOf(a, r, w)]); return [...l.filter((e) => e[1] === 'wall'), ...l.filter((e) => e[1] === 'part'), ...l.filter((e) => e[1] === 'work')]; };
    // against a side of the area, the floor before it kept clear to work at it
    const stick = (r, sides, s, o = {}) => {
      if (!fits(s)) return null; const [sw, sd] = size(s), cl = o.clear ?? (Math.min(wide(r), deep(r)) < 1.9 ? 0.5 : 0.62);
      for (const [w, kind] of sides) {
        const [lo, hi] = lineOf(r, w), n = IN2[w], end = R() < 0.5; if (hi - lo < sw + 0.04 || (flat(w) ? deep(r) : wide(r)) < sd + 0.02) continue;
        for (let e = 0.03; e <= hi - lo - sw - 0.01; e += 0.15) {
          const u = end ? hi - e - sw / 2 : lo + e + sw / 2, c = { front: r[1], back: r[3], left: r[0], right: r[2] }[w], q = { front: [u - sw / 2, c + sd, u + sw / 2, c + sd + cl], back: [u - sw / 2, c - sd - cl, u + sw / 2, c - sd], left: [c + sd, u - sw / 2, c + sd + cl, u + sw / 2], right: [c - sd - cl, u - sw / 2, c - sd, u + sw / 2] }[w];
          if (!clear(grow(q, -0.015))) continue; const p = backTo(s, r, w, u, { role: o.role, walled: kind === 'part' }); if (!p) continue; if (o.main) p.main = o.main; p.side = w; keep.push([grow(q, -0.02), 1.95]); void n; return p;
        }
      }
      return null;
    };
    // out on the floor, a way round it
    const island = (a, r, s, o = {}) => {
      if (!fits(s)) return null; const [w, d] = size(s), pad = o.pad ?? 0.6, long = wide(r) >= deep(r), turns = o.turn != null ? [o.turn] : long ? [0, PI / 2] : [PI / 2, 0], c = mid(r), at = [];
      for (const t of turns) { const X = t ? d : w, Y = t ? w : d; for (let x = r[0] + X / 2; x <= r[2] - X / 2 + 0.001; x += 0.2) for (let y = r[1] + Y / 2; y <= r[3] - Y / 2 + 0.001; y += 0.2) at.push([Math.hypot(x - c[0], y - c[1]) + (t === turns[0] ? 0 : 0.5), x, y, t, X, Y]); }
      at.sort((p, q) => p[0] - q[0]); const wl = wallRects(), sl = solids().concat(cars), kl = keep.map((e) => e[0]);
      for (const [, x, y, t, X, Y] of at) { const q = [x - X / 2, y - Y / 2, x + X / 2, y + Y / 2], b = grow(q, pad); if (wl.some((e) => over(b, e, 0.01)) || sl.some((e) => over(b, e, 0.01)) || kl.some((e) => over(q, e, 0.01)) || (o.sideOpen !== true && (b[0] < -0.01 || b[1] < -0.01 || b[2] > W + 0.01 || b[3] > D + 0.01))) continue; const p = put(s, x, y, t + (o.flip && R() < 0.5 ? PI : 0), 0, { role: o.role, in: grow(r, 0.01) }); if (p) { if (o.main) p.main = o.main; return p; } }
      return null;
    };
    const WALLED = /^(toolboard|hangtires|signsamples|exhaust|reels|eyewash|grinder|filer|dust|seat)$/, isMid = { has: (name) => !WALLED.test(name) };
    // what an area is for, as many as there is room for
    const mains = (a, r) => {
      const w = workOf(a, Q.kind), n = Math.max(1, Math.min(w.most || 8, Math.round(area(r) / w.per))), sides = sidesOf(a, r); let got = 0;
      for (let i = 0; i < n + w.m.length - 1 && got < n; i++) { const name = w.m[i % w.m.length], s = thing(name), o = { role: name, main: a.id, pad: w.close ? 0.12 : 0.6 }, outIn = () => isMid.has(name) && island(a, r, s, o), wallIn = () => stick(r, sides, s, o); if (w.mid && !(R() < 0.2) ? outIn() || wallIn() : wallIn() || outIn()) got++; }
      // (a tight place: the first that will go in at all)
      if (!got) for (const cl of [0.45, 0.3, 0.12]) for (const name of w.m) { if (!got && (stick(r, [...sides, ...WS.filter((q) => !sides.some((e) => e[0] === q)).map((q) => [q, 'way'])], thing(name), { role: name, main: a.id, clear: cl }) || (isMid.has(name) && island(a, r, thing(name), { role: name, main: a.id, pad: cl })))) got++; }
      if (!got) for (const name of w.f) if (!got && stick(r, sides, thing(name), { role: name, main: a.id, clear: 0.45 })) got++;
      return got;
    };
    // along the walls that are left, then the middle of a big floor
    const fills = (a, r, list, o = {}) => {
      const sides = sidesOf(a, r), cap = Math.min(16, Math.floor(area(r) / (o.per || 2.6)) + 1); let i = Math.floor(R() * list.length), miss = 0, n = 0; const once = new Set();
      while (n < cap && miss < list.length) { const name = list[i++ % list.length]; if (/^(trash|eyewash|dust|fan|flammables|reels|ladder|jack|handtruck|crane|copier|exhaust|gearcage)$/.test(name)) { if (once.has(name)) { miss++; continue; } once.add(name); } if (stick(r, sides, thing(name), { role: name })) { n++; miss = 0; } else miss++; }
      const m0 = workOf(a, Q.kind).m.filter((e) => isMid.has(e) && e !== 'bottles'), small = shuffled(['toolcart', 'cart', 'trash']); if (Math.min(wide(r), deep(r)) > 3.2) for (let j = 0; j < Math.min(9, Math.floor(area(r) / (sides.some((e) => e[1] === 'wall') ? 13 : 9))); j++) { const name = j % 2 && small.length ? small.pop() : m0.length ? m0[(j >> 1) % m0.length] : small.pop(); if (name) island(a, r, thing(name), { role: name, pad: 0.75 }); }
      return n;
    };

    // ---- the bays ------------------------------------------------------------------------------------------------------
    // which way a car stands in one: { y: along the lot's depth, near: the side it came in by, gate: a big door there }
    const wayOf = (a, deepIn = 0) => {
      const d = Q.outs.find((o) => o.room === a.id && o.kind === 'bay'); if (d) return { y: flat(d.wall), near: d.wall, gate: true };
      const l = Q.rooms.filter((b) => b !== a && b.open).map((b) => [b, touch(a.rect, b.rect)]).filter((e) => e[1]), t = l.filter((e) => e[0].kind === 'truck way').sort((p, q) => q[1].len - p[1].len)[0]; if (t) return { y: flat(t[1].side), near: t[1].side, gate: false };
      if (deepIn < 3) for (const [b, q] of l) if (b.kind === 'carbay') { const v = wayOf(b, deepIn + 1); if (v.near && v.y === flat(q.side)) return { y: v.y, near: q.side, gate: false }; }
      return { y: deep(a.rect) >= wide(a.rect), near: null, gate: false };
    };
    // (doors people use: a car never stands across one)
    const people = doors.filter((d) => d.w < 1.7).map((d) => { const h = d.w / 2 + 0.03, q = 0.62; if (d.wall !== 'inner') return { front: [d.x - h, 0, d.x + h, q], back: [d.x - h, D - q, d.x + h, D], left: [0, d.x - h, q, d.x + h], right: [W - q, d.x - h, W, d.x + h] }[d.wall]; const w = walls[d.wi], ax = w.x1 - w.x0 > w.y1 - w.y0; return ax ? [d.x - h, w.y0 - q, d.x + h, w.y1 + q] : [w.x0 - q, d.x - h, w.x1 + q, d.x + h]; });
    const lays = (s, x, y, t) => { const [w, d, h] = size(s), X = t ? d : w, Y = t ? w : d, r = [x - X / 2, y - Y / 2, x + X / 2, y + Y / 2]; return h < H - 0.02 && clear(grow(r, -0.02)) && !people.some((q) => over(r, q)); };
    const lay = (s, x, y, t, z, o) => { if (!lays(s, x, y, t)) return null; const f = L.fp(s), c = Math.cos(t), n = Math.sin(t), mx = (f.mn[0] + f.mx[0]) / 2, my = (f.mn[1] + f.mx[1]) / 2; return L.put(s, x - (c * mx - n * my), y - (n * mx + c * my), t, z, o); };
    const carBox = (r, v, len, w, gap) => { const A = v.y, lo = A ? r[1] : r[0], hi = A ? r[3] : r[2], room = hi - lo, near = v.gate ? gap : 0.3, spare = room - len - near - 0.3; if (spare < -0.001) return null; const low = !v.near || v.near === 'front' || v.near === 'left', s = low ? lo + near + spare * 0.6 : hi - near - spare * 0.6 - len, c = A ? mid(r)[0] : mid(r)[1]; return { A, s, len, w, at: (e) => (A ? [c + e - w / 2, s, c + e + w / 2, s + len] : [s, c + e - w / 2, s + len, c + e + w / 2]) }; };
    const stand = (a, r, v, what, len, w, z, o = {}) => { const b = carBox(r, v, len, w, o.gap ?? 0.8); if (!b) return null; const cross = b.A ? wide(r) : deep(r), slack = Math.max(0, (cross - w) / 2 - 0.45); for (const e of o.fixed ? [0] : [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) { if (Math.abs(e) > slack + 0.001) continue; const q = b.at(e).map(r3); if (!clear(q, o.on) || people.some((p) => over(q, p))) continue; const s = { what, rect: q, a: 0, z, of: a.id }; stands.push(s); cars.push(q); keep.push([q, 1.7]); if (o.on) s.on = [o.on.x, o.on.y]; return s; } return null; };
    const carLen = (r, v, most = 4.7, gap = 0.8) => { const room = (v.y ? deep(r) : wide(r)) - (v.gate ? gap : 0.3) - 0.3; return room >= 3.9 ? r3(Math.min(most, room)) : 0; };
    const lifts = hall.filter((a) => a.kind === 'carbay' && /^(lift|body)/i.test(a.label)), spanOf = (a) => { const r = inside(a), v = wayOf(a); return v.y ? [wide(r), deep(r)] : [deep(r), wide(r)]; };
    const liftOf = (look) => one('lift' + look, () => L.roll('carlift', 'shop', { look: [look] }, look === 'fourpost' ? { d: 5.2 } : {})), spotOf = (a) => { const r = inside(a), v = wayOf(a), b = carBox(r, v, Math.min(carLen(r, v) || 4.2, v.y ? deep(r) : wide(r)), 1.9, 0.8); return b ? mid(b.at(0)) : mid(r); };
    // (one model of lift for the whole place: one that goes into every bay)
    const wished = pickH(((b, l) => ['scissor', 'inground', ...(b >= 4.2 && H > 2.9 ? ['twopost', 'twopost', 'twopost'] : []), ...(b >= 3.9 && l >= 6.1 ? ['fourpost'] : [])])(Math.min(9, ...lifts.map((a) => spanOf(a)[0])), Math.min(9, ...lifts.map((a) => spanOf(a)[1]))));
    const liftLook = [wished, 'inground', 'scissor'].map((look) => [look, lifts.filter((a) => { const m = spotOf(a); return lays(liftOf(look), m[0], m[1], wayOf(a).y ? 0 : PI / 2); }).length]).sort((p, q) => q[1] - p[1])[0][0];
    const MACHINES = [['yard tractor', 3.6, 1.8, 2], ['forklift', 3.4, 1.2, 2.3], ['pickup', 5.6, 2, 2], ['yard tractor', 3.6, 1.8, 2], ['van', 5.9, 2, 2.6], ['box truck', 7.4, 2.4, 3.3]];
    let turn = Math.floor(R() * 6), nth = 0;
    const bay = (a) => {
      const r = inside(a), v = wayOf(a), l = a.label, i = nth++, len = carLen(r, v);
      if (/^lift/i.test(l)) { const s = liftOf(liftLook), at = spotOf(a), p = lay(s, at[0], at[1], v.y ? 0 : PI / 2, 0, { role: 'vehicle lift' }); if (p) p.main = a.id; if (len && i % 5 !== 3) stand(a, r, v, 'car', len, 1.9, liftLook === 'fourpost' && p ? 0.16 : p ? 0.1 : 0, { on: p || undefined, fixed: !!p }); if (!p && !stands.some((e) => e.of === a.id)) engines(a, r); return; }
      if (/^service|^second machine/i.test(l)) { for (let j = 0; j < 6; j++) { const [what, ln, w, h] = MACHINES[(turn + i + j) % 6]; if (h > H - 0.25) continue; if ((i + turn) % 6 === 5) break; if (stand(a, r, v, what, ln, w, 0)) return; } engines(a, r); return; }
      if (/^boat/i.test(l)) { const room = (v.y ? deep(r) : wide(r)) - 1.6; for (const ln of [Math.min(7.2, room), Math.min(6, room), 4.6]) { if (ln < 4.2 || ln > room + 0.01) continue; const s = L.roll('hullstand', 'shop', { look: [pickH(['tripod', 'post', 'shores', 'cradle'])] }, { d: ln, w: 2.4 }), b = carBox(r, v, size(s)[1], 2.5, 1.0); if (!b) continue; const m = mid(b.at(0)), p = lay(s, m[0], m[1], v.y ? 0 : PI / 2, 0, { role: 'boat stands' }); if (!p) continue; p.main = a.id; const e = ln + 0.5, q = v.y ? [m[0] - 1.25, m[1] - e / 2, m[0] + 1.25, m[1] + e / 2] : [m[0] - e / 2, m[1] - 1.25, m[0] + e / 2, m[1] + 1.25]; stands.push({ what: 'boat', rect: q.map(r3), a: 0, z: r3(size(s)[2]), of: a.id, on: [p.x, p.y] }); cars.push(q); keep.push([q, 1.7]); return; } engines(a, r); return; }
      // (a second car waiting, a body or a prep bay: on its wheels; now and then the work is out on the floor instead)
      if (len && (!/^second/i.test(l) || (i + turn) % 5 !== 2) && stand(a, r, v, 'car', len, 1.9, 0)) return; engines(a, r);
    };
    const engines = (a, r) => { for (const name of /machine|service/i.test(a.label) ? ['gantry', 'enginestand', 'welding'] : ['enginestand', 'crane', 'toolcart']) island(a, r, thing(name), { role: name, pad: 0.5, main: a.id }); if (!L.pieces.some((p) => p.main === a.id)) for (const cl of [0.5, 0.3]) for (const name of ['enginestand', 'toolcab', 'toolcart']) stick(r, [...sidesOf(a, r), ...WS.map((w) => [w, 'way'])], thing(name), { role: name, clear: cl, main: a.id }); };
    const baySide = (a, i) => { const r = inside(a), sides = sidesOf(a, r).filter((e) => e[1] !== 'work'), list = /^boat/i.test(a.label) ? ['blocking', 'ladder', 'toolcart', 'drums'] : /body|prep|second car/i.test(a.label) && Q.kind === 'body shop' ? ['toolcart', 'cart', 'drying', 'toolcab'] : /service|machine/i.test(a.label) ? ['toolcab', 'jack', 'drums', 'toolcart', 'reels'] : ['toolcart', 'toolcab', 'oildrain', 'reels']; let n = 0; for (let j = 0; j < list.length && n < 3; j++) { const name = list[(j + i) % list.length]; if (stick(r, sides, thing(name), { role: name, clear: 0.46 })) n++; } if (!n && Math.min(wide(r), deep(r)) > 4) island(a, r, thing(list[0]), { role: list[0], pad: 0.45 }); if (H > 3.7 && i % 2 === 0 && !/^boat/i.test(a.label)) { const s = one('reel', () => L.roll('hoist', 'shop', { kind: ['reel'] })), z = H - size(s)[2] - L.fp(s).mn[2] - 0.03, v = wayOf(a), o = (v.y ? wide(r) : deep(r)) / 2 - 0.45; put(s, mid(r)[0] + (v.y ? o : 0), mid(r)[1] + (v.y ? 0 : o), 0, z, { role: 'air reel' }); } };

    // ---- rooms with walls ----------------------------------------------------------------------------------------------
    // the counter people come in to: across the room, a gap at its end, someone behind it; in a small room a desk
    const counter = (r, a) => {
      const wares = WARES[Q.kind] || ['shelf', 'plans'], out = Q.outs.find((o) => o.room === a.id && o.kind !== 'bay') || Q.outs.find((o) => o.room === a.id), side = out ? out.wall : deep(r) > wide(r) ? 'front' : 'left', A = flat(side), cross = A ? wide(r) : deep(r), dp = A ? deep(r) : wide(r); let c = null;
      if (dp >= 3.9 && cross >= 2.05) { const len = Math.min(3.2, cross - 0.8), s = one('sale' + r3(len), () => L.roll('reception', 'plain', { look: ['slab', 'panelled'] }, { length: r3(Math.max(1.2, len)) })), [w, d] = size(s), back = Math.max(1.7, dp * 0.55), low = R() < 0.5; for (const e of [low, !low]) { if (c) break; for (const b of [back, back + 0.4, back - 0.4]) { if (b + 1.5 > dp) continue; const u = e ? (A ? r[0] : r[1]) + w / 2 + 0.01 : (A ? r[2] : r[3]) - w / 2 - 0.01, m = { front: [u, r[1] + b], back: [u, r[3] - b], left: [r[0] + b, u], right: [r[2] - b, u] }[side]; c = put(s, m[0], m[1], TURN[side] + PI, 0, { role: 'counter', in: r }); if (c) { const o = IN2[side]; chairAt(m[0] + o[0] * (d / 2 + 0.45), m[1] + o[1] * (d / 2 + 0.45), TURN[side]); break; } } } }
      if (!c) { const s = desk(); c = first(r, shuffled(WS), s, { role: 'desk' }) || first(r, WS, s, { role: 'desk', gap: 0 }); if (c) { const m = mid(c.rect), n = [Math.round(Math.sin(c.a)), -Math.round(Math.cos(c.a))]; chairAt(m[0] + n[0] * 0.72, m[1] + n[1] * 0.72, c.a + PI); keep.push([grow([m[0] + n[0] * 0.95 - 0.3, m[1] + n[1] * 0.95 - 0.3, m[0] + n[0] * 0.95 + 0.3, m[1] + n[1] * 0.95 + 0.3], 0), 1.9]); } }
      const sides = shuffled(WS).map((w) => [w, 'wall']), list = [wares[0], 'seat', wares[1], 'filer', 'shelf']; let n = 0; for (const name of list) if (n < Math.max(2, Math.floor(area(r) / 3)) && stick(r, sides, thing(name), { role: name === 'seat' ? 'waiting' : name, clear: 0.5 })) n++; for (const s of [plant(), bin()]) if (area(r) > 9) stick(r, sides, s, { role: 'along the wall', clear: 0.3 }); hung(r, board(), 1.05, { role: 'board' });
    };
    // a garage let by the month: a car, a workshop, or things kept
    const garage = (r, a) => {
      const v = wayOf(a), roll = R(), len = carLen(r, v, 4.6), sides = shuffled(WS).map((w) => [w, 'wall']);
      if (roll < 0.42 && len && stand(a, r, v, 'car', len, 1.85, 0)) { for (const name of [['ladder', 'cartons'], ['toolboard'], ['cartons', 'shelf']][Math.floor(R() * 3)]) stick(r, sides, thing(name), { role: name, clear: 0.2 }); return; }
      const list = roll < 0.68 ? ['bench', 'toolcab', 'toolboard', 'drill', 'shelf', 'lumber', 'tires'] : roll < 0.86 ? ['shelf', 'cartons', 'shelf', 'crates', 'filer', 'shelf', 'cartons', 'ladder', 'crates'] : ['joiner', 'clamps', 'lumber', 'bandsaw', 'toolboard', 'paints', 'planks']; let n = 0; for (const name of [...list, ...list]) if (n < 9) { const p = stick(r, sides, thing(name), { role: name, clear: 0.55 }); if (p) { n++; p.main = a.id; } }
    };
    const booth = (r, a) => { const v = wayOf(a), out = a.tall ? v : (() => { const d = doors.find((e) => e.wall === 'inner' && e.kind === 'opening' && e.at[0] > a.rect[0] - 0.2 && e.at[0] < a.rect[2] + 0.2 && e.at[1] > a.rect[1] - 0.2 && e.at[1] < a.rect[3] + 0.2); void d; return { y: deep(r) > wide(r), near: null, gate: false }; })(), len = carLen(r, out); if (len) stand(a, r, out, 'car', len, 1.9, 0, { gap: 1 }); const far = out.y ? [['back', 'wall'], ['front', 'wall']] : [['right', 'wall'], ['left', 'wall']]; let n = 0; for (const e of [...far, ...far]) { const p = n < 3 && stick(r, [e], thing('exhaust'), { role: 'exhaust', clear: 0.4 }); if (p) { p.main = a.id; n++; } } const sides = shuffled(WS).map((w) => [w, 'wall']); for (const name of n ? ['drying', 'cart'] : ['exhaust', 'drying', 'cart']) { const p = stick(r, sides, thing(name), { role: name, clear: 0.42 }); if (p) p.main = a.id; } };

    return {
      stands,
      // (what an area was for stood in the only way through: something else in its place)
      mend(l, again) { cars.length = 0; for (const s of stands) cars.push(s.rect); for (const a of l) { const r = inside(a); L.zone = k.zoneOf(a); if (/^(carbay|garage|booth)$/.test(a.kind) && !again) engines(a, r); else if (!again) mains(a, r); else for (const name of ['bench', 'toolcab', 'toolcart', 'shelf']) stick(r, sidesOf(a, r), thing(name), { role: name, main: a.id, clear: 0.3 }); } L.zone = 0; },
      hall() {
        const jobs = hall.filter((a) => a.kind === 'job'), bays = hall.filter((a) => a.kind === 'carbay'); for (const a of bays) bay(a); const rs = new Map(jobs.map((a) => [a, inside(a)]));
        for (const a of jobs) mains(a, rs.get(a)); bays.forEach(baySide); for (const a of jobs) fills(a, rs.get(a), workOf(a, Q.kind).f);
        // the loading bay: what goes out next along its walls; the ways: a cart, a broom, a fire extinguisher
        for (const a of hall) if (a.kind === 'bay') { const r = inside(a), sides = sidesOf(a, r).filter((e) => e[1] !== 'work'); let n = 0; for (const name of ['part', 'handtruck', 'cartons', 'pallet', 'jack', 'cage']) if (n < 3 && stick(r, sides, thing(name), { role: name, clear: 0.2 })) n++; }
        const fire = one('fire', () => L.roll('utility', 'stockroom', { kind: ['extinguisher'] })), broom = one('broom', () => L.roll('utility', 'stockroom', { kind: ['broomrack'] })), panel = one('panel', () => L.roll('utility', 'stockroom', { kind: ['panel'] })), l = [...hall].filter((a) => a.kind !== 'truck way').sort((p, q) => area(q.rect) - area(p.rect));
        const near = Math.max(1, Math.round((W * D) / 130)); let n = 0; for (const a of l) if (n < near && hung(inside(a), fire, 0.95, { role: 'fire extinguisher', walled: true })) n++; for (const a of l) if (hung(inside(a), broom, 0.35, { role: 'broom rack', walled: true })) break; for (const a of l.slice().reverse()) if (hung(inside(a), panel, 1.0, { role: 'electric panel', walled: true })) break; for (const a of l) if (hung(inside(a), k.clock(), 1.7, { role: 'clock', walled: true })) break;
      },
      room(r, a) {
        if (a.kind === 'counter') counter(r, a); else if (a.kind === 'garage') garage(r, a); else if (a.kind === 'booth') booth(r, a); else if (a.kind === 'shoproom') { mains(a, r); fills(a, r, workOf(a, Q.kind).f, { per: 2 }); }
        else if (a.kind === 'office' && /design/i.test(a.label)) { ROOMS.office(r); stick(r, sidesOf(a, r), thing('plans'), { role: 'plans' }); } else if (a.kind === 'restrooms') { ROOMS.restrooms(r); const has = (role) => L.pieces.some((p) => p.role === role && over(p.rect, r, 0.05)); if (!has('basin') || !has('toilet')) { for (let i = L.pieces.length - 1; i >= 0; i--) if (over(L.pieces[i].rect, r, 0.05)) L.pieces.splice(i, 1); for (const ws of [WS, [...WS].reverse(), ['left', 'front', 'back', 'right']]) { const p = first(r, ws, one('lav'), { role: 'basin' }), q = p && first(r, ws, one('wc'), { role: 'toilet' }); if (q) break; if (p) L.pieces.splice(L.pieces.indexOf(p), 1); } } } else return false; return true;
      },
    };
  };

  // ---- is what it is for there -----------------------------------------------------------------------------------------
  // (or stands so empty that it does not look it)
  TI.lacking = (plan, Q) => Q.rooms.filter((a) => {
    if (!/^(job|shoproom|carbay|garage|booth)$/.test(a.kind)) return false; const cars = (plan.stands || []).filter((s) => s.of === a.id); if (!plan.pieces.some((p) => p.main === a.id) && !cars.length) return true;
    return area(a.rect) > 6 && cars.reduce((n, s) => n + area(s.rect), 0) + plan.pieces.filter((p) => !p.flat && p.z0 < 1.5 && p.role !== 'light' && over(p.rect, a.rect, 0.05)).reduce((n, p) => n + area(p.rect), 0) < 0.055 * area(a.rect);
  });
  TI.short = (plan, Q) => TI.lacking(plan, Q).length;
})(typeof window !== 'undefined' ? window : globalThis);
