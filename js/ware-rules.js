/* The rules for warehouses: which types they are, what each kind has on its lot and inside. js/ware-carve.js lays them
 * out by these; the docks and trucks are js/dock-rules.js. Meters. Sizes marked * are looked up (INDUSTRY_PLAN.md).
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.wareRules = {});
  Q.EDGE = 1.5;                // planting along the street
  Q.SIDE = 1.2;                // a paved way round the building, for its steel doors and meters
  Q.SPARE = 0.16;              // (at most this share of a lot may be grass and planting)
  Q.RACK = { one: 1.1, two: 2.3, aisle: 3.3, narrow: 2.7, hand: 1.5 }; // * (12 ft for a counterbalanced lift truck, 8.5 to 10.5 for a reach truck, cut a little; shelves by hand)
  Q.UNIT = { deep: 3.05, hall: 1.5, row: [2.8, 6.1], back: [6, 12.2], aisle: [6.1, 7.6] };   // * (units 10 to 20 ft deep; 20 to 25 ft between drive-up rows)
  Q.RAIL = { deck: 2.4, track: 5 }; Q.QUAY = 7.4; // * (a quay of 30 ft with its track, cut a little)

  // Every kind of area. on: outside or in; way: people and lift trucks go along it; drive: cars and trucks do; green
  const A = (label, o) => Object.assign({ label }, o);
  Q.AREAS = {
    planting: A('Planting', { green: true }), grass: A('Grass', { green: true }), gate: A('Gate', { drive: true }), gatehouse: A('Gatehouse'), court: A('Truck court', { drive: true }), drive: A('Drive', { drive: true }),
    stalls: A('Cars'), walk: A('Walk', { foot: true }), 'side way': A('Side way', { foot: true }), trailers: A('Trailers'), yard: A('Pallets and containers', { drive: true }), bins: A('Dumpsters'),
    'back yard': A('Back yard', { foot: true }), 'rail dock': A('Rail platform', { foot: true }), siding: A('Rail siding'), quay: A('Quay', { foot: true }), apron: A('Pier apron', { foot: true }),
    'unit row': A('Storage units'), office2: A('Office'),
    // inside
    'dock floor': A('Dock floor', { way: true }), aisle: A('Main aisle', { way: true }), 'truck way': A('Trucks drive through', { way: true }), bay: A('Truck bay', { truck: true }),
    office: A('Office', { room: [4, 9] }), break: A('Break room', { room: [3.3, 6.5] }), restrooms: A('Restrooms', { room: [2.4, 4.6] }), charging: A('Charging', { room: [3, 6] }), packing: A('Packing', { room: [4.5, 10] }),
    cage: A('Locked cage', { room: [3.2, 6.5] }), repair: A('Pallet repair', { room: [3.5, 7] }), lockers: A('Lockers', { room: [2.6, 5] }), records: A('Records', { room: [2.8, 5] }), engine: A('Cooling machines', { room: [4.5, 9] }), gear: A('Rope and gear', { room: [3, 6] }),
    samples: A('Sample room', { room: [3.5, 7] }), stair: A('Stairs', { room: [2.8, 2.8] }), lift: A('Freight elevator', { room: [3.2, 3.6] }), counter: A('Rental counter', { room: [4, 9] }), boxes: A('Boxes for sale', { room: [3, 5] }), workroom: A('Workroom', { room: [4, 14] }),
    racking: A('Pallet racks', { stock: 'rack' }), floorstock: A('Stacked pallets', { stock: 'stack' }), shelves: A('Shelves', { stock: 'shelf' }), bulk: A('Stacked pallets', { stock: 'stack' }), crates: A('Crates and barrels', { stock: 'stack' }), returns: A('Returns', { stock: 'stack' }),
    freezer: A('Freezer', { stock: 'rack', cold: true }), cooler: A('Cooler', { stock: 'rack', cold: true }), fishroom: A('Fish room', { stock: 'stack', cold: true }), ice: A('Ice store', { stock: 'stack', cold: true }), units: A('Storage units', { stock: 'unit' }),
  };

  // The kinds. docks: the most truck doors. ways: how the lot lies, with odds: front (docks to the street), side (a court beside it), back (the court behind), wall
  // (from wall to wall: doors on the sidewalk or bays inside). stock: what fills the floor; the first is always there. may: rooms if there is length for them
  Q.KINDS = {
    big:   { label: 'Large warehouse', ways: { front: 3, side: 3, back: 4 }, max: [190, 90], docks: 30, stock: ['racking', 'floorstock', 'shelves', 'returns'], may: ['charging', 'packing', 'cage', 'repair', 'lockers'] },
    small: { label: 'Small warehouse', ways: { front: 5, side: 3, back: 2 }, max: [60, 60], docks: 5, stock: ['racking', 'shelves', 'floorstock'], may: ['packing', 'charging', 'cage', 'repair'] },
    cold:  { label: 'Cold storage', ways: { front: 4, side: 3, back: 2 }, max: [90, 50], docks: 7, stock: ['freezer', 'cooler', 'cooler'], cold: true, must: ['engine'], may: ['charging', 'lockers', 'packing', 'repair'] },
    rail:  { label: 'Rail-side warehouse', ways: { front: 1 }, max: [110, 50], docks: 6, stock: ['floorstock', 'crates', 'racking'], through: 'rail', may: ['gear', 'cage', 'repair', 'records', 'lockers'] },
    wharf: { label: 'Wharf shed', ways: { front: 1 }, max: [110, 50], docks: 7, stock: ['crates', 'floorstock', 'racking'], through: 'quay', may: ['gear', 'cage', 'repair', 'lockers'] },
    pier:  { label: 'Pier shed', ways: { pier: 1 }, max: [110, 80], stock: ['crates', 'floorstock', 'racking'], may: ['gear', 'repair', 'cage'] },
    loft:  { label: 'City warehouse of many floors', ways: { wall: 1 }, max: [130, 80], docks: 6, stock: ['crates', 'floorstock', 'shelves'], floors: true, hand: true, may: ['records', 'packing', 'cage', 'samples', 'repair', 'lockers'] },
    store: { label: 'Self-storage, drive-up rows', ways: { rows: 1 } },
    tower: { label: 'Self-storage in an old warehouse', ways: { wall: 1 }, max: [130, 80], stock: ['units'], floors: true, storage: true, may: ['boxes', 'repair', 'records'] },
  };
  const T = (kind, o) => Object.assign({ kind }, o), JP = { jp: true };
  // Every type of ours. goods: what is on the floor (for the pieces, later). rail, water: what lies behind. set: ground kept in front
  Q.TYPES = {
    warehouse: T('big', { goods: 'mixed' }), 'smw-tilt-up': T('big', { goods: 'parts' }), 'pnw-tilt-up': T('big', { goods: 'boxes' }), 'dsw-tilt-up': T('big', { goods: 'boxes' }), 'sgf-tilt-up': T('big', { goods: 'mixed' }), 'lvs-tilt-up': T('big', { goods: 'show crates' }), 'lvv-tilt-up': T('big', { goods: 'boxes' }),
    'nyo-wholesale': T('small', { goods: 'groceries' }), 'jhv-metal-barn': T('small', { goods: 'feed and gear', docks: 2 }), 'laf-bow-truss-warehouse': T('small', { goods: 'crates' }), 'sdb-marine-supply': T('small', { goods: 'rope and sail' }), 'hnw-harbor-warehouse': T('small', { goods: 'island freight' }), 'okc-surplus-warehouse': T('small', { goods: 'surplus' }),
    'okt-warehouse': T('small', Object.assign({ goods: 'mixed' }, JP)), 'tks-warehouse': T('small', Object.assign({ goods: 'paper and boxes', floors: true }, JP)), 'tkb-warehouse': T('small', Object.assign({ goods: 'boxes', floors: true }, JP)),
    'cne-cold-storage': T('cold', { goods: 'fish and ice', stock: ['ice', 'freezer', 'fishroom'] }), 'bdt-cold-storage': T('cold', { goods: 'meat and fruit', wall: true, floors: true }), 'chl-cold-storage': T('cold', { goods: 'meat', wall: true, floors: true }), 'lad-cold-storage': T('cold', { goods: 'produce', wall: true, floors: true, stock: ['cooler', 'cooler', 'freezer'] }),
    'okn-cold-store': T('cold', Object.assign({ goods: 'fish', floors: true, stock: ['freezer', 'cooler', 'fishroom'] }, JP)), 'rjp-cold-store': T('cold', Object.assign({ goods: 'fish', stock: ['freezer', 'ice', 'fishroom'] }, JP)),
    'btd-rail-warehouse': T('rail', { goods: 'crates', floors: true }), 'dcd-rail-warehouse': T('loft', { goods: 'crates', rail: true }), 'chf-concrete-warehouse': T('rail', { goods: 'mixed', floors: true }), 'tke-goods-shed': T('rail', Object.assign({ goods: 'parcels and rice' }, JP)),
    'nsg-wharf-shed': T('wharf', { goods: 'coffee and bananas' }), 'ngd-wharf-shed': T('wharf', { goods: 'cotton and timber' }), 'sfd-pier-shed': T('pier', { goods: 'cargo' }),
    'bdt-wharf-warehouse': T('loft', { goods: 'barrels and chests' }), 'nfq-riverfront-warehouse': T('loft', { goods: 'sugar and molasses' }), 'nyc-warehouse': T('loft', { goods: 'crates' }), 'bdt-leather-loft': T('loft', { goods: 'hides and shoes' }), 'bdt-fort-point-loft': T('loft', { goods: 'wool' }), 'dcr-warehouse-lofts': T('loft', { goods: 'furniture' }),
    'dcd-freight-warehouse': T('loft', { goods: 'mixed' }), 'chl-timber-warehouse': T('loft', { goods: 'dry goods' }), 'chl-catalogue-warehouse': T('loft', { goods: 'mail order', stock: ['shelves', 'shelves', 'floorstock'] }), 'nfq-coffee-warehouse': T('loft', { goods: 'coffee sacks' }), 'nsg-brick-warehouse': T('loft', { goods: 'sacks and barrels' }), 'ngd-cotton-warehouse': T('loft', { goods: 'cotton bales' }),
    'sfd-brick-warehouse': T('loft', { goods: 'crates' }), 'sfr-light-industrial': T('loft', { goods: 'parts' }), 'tks-brick-warehouse': T('loft', Object.assign({ goods: 'rice and sake' }, JP)),
    'smw-self-storage': T('store'), 'dsw-self-storage': T('store'), 'lvv-self-storage': T('store'), 'rjr-self-storage': T('store', JP), 'nyc-self-storage': T('tower'),
  };
  Q.MIN = [12, 30]; // (the smallest lot any pack gives one)
})(typeof window !== 'undefined' ? window : globalThis);
