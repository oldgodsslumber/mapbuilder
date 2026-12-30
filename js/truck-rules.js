/* The rules for places that live by trucks: distribution centers, truck terminals, parcel depots, mail
 * terminals, ramp centers. js/truck-carve.js lays a lot and its floors out by these. Meters. A lot's frame:
 * u along the road, v back from it. Sizes marked * are looked up (TRUCKING_PLAN.md); the rest are ours.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.truckRules = {});
  // What comes to the docks. L: how much of it stands at a door; court: from the dock wall to the far side of the
  // court; free: clear ground a driver needs in front of what is parked; lane: a drive two of them can pass on;
  // door: from one dock's middle to the next; stall: [across, deep] where one is left standing.
  Q.TRUCKS = {
    semi: { label: 'semi-trailers', L: 16.2, court: 36.6, free: 19, lane: 8, door: 3.66, stall: [3.7, 16.4], half: 1.8 },   // * (53 ft trailer; 120 ft court; doors 12 ft apart)
    straight: { label: 'box trucks', L: 9, court: 23, free: 12.5, lane: 6.5, door: 3.66, stall: [3.4, 9], half: 1.6 },
    jp10: { label: '10-ton trucks', L: 12, court: 25.5, free: 12.5, lane: 6.5, door: 3.8, stall: [3.4, 12], half: 1.6 },
    jp4: { label: '4-ton trucks', L: 8.4, court: 18, free: 9, lane: 5.6, door: 3.5, stall: [3, 8.4], half: 1.5 },
    jp2: { label: '2-ton trucks', L: 6.2, court: 12.6, free: 6, lane: 5, door: 3.3, stall: [2.8, 6.2], half: 1.3 },
  };
  const K = MB.docks; if (K) { Q.TRUCKS.semi.door = Q.TRUCKS.straight.door = K.PITCH; Q.DOCK = K.DOOR; Q.SILL = K.SILL; } // (one row of doors for every place: js/dock-rules.js. Its trucks are cut to about 60%; the ones here are true size, for lots that hold them)
  Q.EDGE = 2;                        // inside the lot line: a hedge or a fence, and a way past on foot
  Q.CAR = { stall: [2.7, 5.4], aisle: 6.5 }; Q.CARJP = { stall: [2.5, 5], aisle: 6 };
  Q.WALK = 1.6; Q.HOUSE = [3, 4];    // (a walk along a wall; a gatehouse)
  Q.GREEN = 0.2;                     // (at most this much of a lot planted)
  Q.DOOR = 1.1; Q.HALL = 1.5;        // (the least two rooms must share for a door between them)

  // What stands on the lot. solid: nothing drives or walks through; drive: trucks may; car: cars may
  Q.OUT = {
    court: { label: 'Truck court', drive: true }, lane: { label: 'Truck lane', drive: true }, 'trailer row': { label: 'Trailers' }, 'truck row': { label: 'Trucks' }, 'van row': { label: 'Vans' }, fuel: { label: 'Fuel' }, wash: { label: 'Truck wash' }, boxes: { label: 'Containers' },
    gatehouse: { label: 'Gate', solid: true }, stalls: { label: 'Cars' }, 'car aisle': { label: '', car: true }, walk: { label: '' }, green: { label: '' }, carts: { label: 'Bikes and carts' }, forecourt: { label: 'Forecourt', drive: true }, 'dock apron': { label: 'Off the alley', drive: true }, ramp: { label: 'Ramp up', drive: true }, vending: { label: 'Vending' },
  };
  // What is inside. open: floor you walk straight on to from the next (no wall between)
  Q.IN = {
    'in staging': { label: 'Coming in', open: true }, 'out staging': { label: 'Going out', open: true }, racks: { label: 'Tall racks', open: true }, picks: { label: 'Picking shelves', open: true }, packing: { label: 'Packing tables', open: true }, belt: { label: 'Sorting belt', open: true }, routes: { label: 'Shelves by route', open: true }, returns: { label: 'Returns', open: true },
    freight: { label: 'Freight, by city', open: true }, travel: { label: 'Forklift way', open: true }, long: { label: 'Long and heavy', open: true }, unload: { label: 'Unloading', open: true }, sorting: { label: 'Sorting floor', open: true }, platform: { label: 'Dock platform', open: true }, storage: { label: 'Storage', open: true }, cages: { label: 'Roll cages', open: true },
    'truck bay': { label: 'Truck bay', open: true, trucks: true }, 'truck way': { label: 'Truck way', open: true, trucks: true }, 'truck deck': { label: 'Truck deck', open: true, trucks: true }, berths: { label: 'Berths', open: true, trucks: true },
    charging: { label: 'Forklift charging' }, 'locked cage': { label: 'Locked cage' }, dispatch: { label: 'Dispatch' }, drivers: { label: "Drivers' room" }, office: { label: 'Office' }, lobby: { label: 'Lobby' }, counter: { label: 'Counter' }, break: { label: 'Break room' }, lockers: { label: 'Lockers' }, restrooms: { label: 'Restrooms' }, repair: { label: 'Repairs' }, supplies: { label: 'Boxes and tape' },
    guard: { label: 'Guard' }, waste: { label: 'Waste sorting' }, plant: { label: 'Machine room' }, linen: { label: 'Linen' }, boxesroom: { label: 'Mail boxes' }, canteen: { label: 'Cafeteria' }, shop: { label: 'Small shop' }, meeting: { label: 'Meeting room' }, training: { label: 'Training room' }, control: { label: 'Control room' }, hall: { label: 'Hall', open: true }, stairs: { label: 'Stairs', core: true }, lift: { label: 'Freight elevator', core: true }, chute: { label: 'Chute', core: true }, rampwell: { label: 'Ramp', core: true, trucks: true },
  };

  // The places on a yard of their own. truck: what they are laid out for (the first that fits); s, t: the building
  // along its docks and back from them; docks: the least; cars: [least, most]; row: what stands across the court;
  // ways: how the lot goes together: [name, weight].
  Q.YARDS = {
    dc: { label: 'Distribution center', in: 'dc', truck: ['semi'], s: [44, 206], t: [24, 84], docks: 9, cars: [16, 90], row: ['trailer row'], extra: ['fuel'], house: true, ways: [['docks behind', 3], ['docks in front', 1.6], ['docks both sides', 2]] },
    'dc jp': { label: 'Distribution center (Japan)', in: 'dc', jp: true, truck: ['jp10', 'jp4'], s: [26, 122], t: [12, 46], docks: 5, cars: [5, 26], row: ['truck row'], extra: ['carts'], house: true, ways: [['docks in front', 3], ['docks at the side', 2], ['docks behind', 1.6]] },
    logistics: { label: 'Logistics shed (Japan)', in: 'dc', jp: true, truck: ['jp10', 'jp4'], s: [20, 58], t: [10, 36], docks: 4, cars: [3, 9], row: ['truck row'], extra: ['carts'], ways: [['docks in front', 3], ['docks at the side', 1.6]] },
    terminal: { label: 'Truck terminal', in: 'terminal', truck: ['semi', 'straight'], s: [24, 126], t: [9, 31], docks: 5, cars: [5, 26], row: ['trailer row', 'truck row'], extra: ['fuel'], house: true, ways: [['docks in front', 2.4], ['docks at the side', 2.4], ['docks both sides', 1.6], ['docks behind', 1.4]] },
    parcel: { label: 'Delivery depot', in: 'parcel', truck: ['straight'], s: [20, 94], t: [9, 30], docks: 4, cars: [6, 20], row: ['van row'], extra: ['fuel'], ways: [['docks behind', 2], ['docks at the side', 2.6], ['docks in front', 1.4]] },
  };
  // Those with no yard to speak of: they stand on the street and trucks back in off it, or off the alley
  Q.CITY = {
    dockhouse: { label: 'Alley dock building', truck: 'straight', ways: [['bays on the alley', 3], ['bays on the street', 1.6], ['a way through', 1.6]] },
    'depot jp': { label: 'Delivery depot (Japan)', jp: true, truck: 'jp2', ways: [['bays inside', 2.5], ['doors on the forecourt', 2.5], ['a yard down the side', 1.6]] },
    'back street': { label: 'Back-street depot (Japan)', jp: true, truck: 'jp2', ways: [['truck bay in front', 3], ['carts in front', 1.5]] },
    service: { label: 'Loading building (Japan)', jp: true, truck: 'jp4', ways: [['two bays', 3], ['one bay and a shop', 1.4]] },
    mail: { label: 'Mail terminal (Japan)', jp: true, truck: 'jp4', ways: [['yard behind, under the floors above', 3], ['yard at the side, under the floors above', 2]] },
    ramp: { label: 'Multi-story logistics center (Japan)', jp: true, truck: 'jp10', ways: [['round ramp', 3], ['freight elevators', 1.2]] },
  };
  // which of them a type of building is
  Q.TYPES = {
    'distribution-center': 'dc', 'chb-truck-terminal': 'terminal', 'chl-loading-dock': 'dockhouse', 'ne-delivery-depot': 'parcel',
    'rjr-distribution': 'dc jp', 'rjr-logistics': 'logistics', 'tkr-depot': 'depot jp', 'tke-depot': 'back street', 'tkm-service': 'service', 'tkm-mail-terminal': 'mail', 'tkb-logistics': 'ramp',
  };
  Q.kindOf = (id, jp) => (id === 'distribution-center' && jp ? 'dc jp' : Q.TYPES[id] || null); // (the shared type is laid out the Japanese way in Okinawa)
})(typeof window !== 'undefined' ? window : globalThis);
