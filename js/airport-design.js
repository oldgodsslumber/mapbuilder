/* A small town's airport out in the country: a terminal with a cafe and a deck on the cafe's roof, a repair hangar, a flying
 * club's hangar, two rows of hangars let by the month, a shed for the fire and snow trucks, a shed for the crop sprayers and a
 * big wooden hangar left from the war, when pilots were trained here. Each stands by itself on one long fenced lot. The ground
 * between them, with the runway behind: js/airport-carve.js; what stands on it: js/airport-3d.js.
 *   MB.airport.design(base)   the design
 *   MB.airport.PLAN           where each building stands and its big doors, in meters from the lot's front left corner:
 *                             u along the road, v back from it
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), A = (MB.airport = {});
  const P = (A.PLAN = {
    W: 560, D: 188,
    MAIN: [242, 42, 282, 60], CAFE: [228, 42, 242, 60], REPAIR: [300, 40, 336, 72], CLUB: [132, 42, 160, 62], ROWA: [44, 50, 116, 62], ROWB: [64, 84, 136, 96], TRUCKS: [372, 50, 396, 66], OLD: [446, 42, 486, 76], SPRAY: [508, 70, 524, 84],
    // (the sliding doors: the building, the middle of the opening from its left end, how wide, how high, which way it faces)
    DOORS: [['REPAIR', 18, 30, 6.4, 1], ['CLUB', 9, 16, 4.8, 1], ['OLD', 14.5, 27, 5.8, 1], ['SPRAY', 8, 9, 3.9, 1], ...[0, 1, 2, 3, 4, 5].flatMap((i) => [['ROWA', 6 + 12 * i, 10.8, 3.7, 1], ['ROWB', 6 + 12 * i, 10.8, 3.7, -1]])],
  });
  A.design = (base) => {
    const X = -P.W / 2, Y = -P.D / 2, FH = 4; let id = 0;
    const at = ([a, b, c, d]) => [[a + X, b + Y], [c + X, b + Y], [c + X, d + Y], [a + X, d + Y]], r2 = (v) => +v.toFixed(2);
    const w = (x, up = 0, wide = 1.6, z = 1.95, h = 1.7) => ({ id: 'a' + ++id, kind: 'window', x: r2(x), z: r2(z + up * FH), w: wide, h }), d = (door, x, wide, h = 2.3, up = 0) => ({ id: 'a' + ++id, kind: 'door', door, x: r2(x), z: r2(up * FH + h / 2), w: wide, h });
    const buff = { wallMaterial: 'brick-veneer', wallColor: '#c2a67c', trimColor: '#f1ede2', windowStyle: 'ribbon' }, tin = { wallMaterial: 'metal', wallColor: '#cdd2cf', trimColor: '#3f6173', windowStyle: 'ribbon', roofMaterial: 'standing-seam-metal', roofColor: '#8f9a9e' };
    const stand = (sid, name, box, more) => ({ id: sid, name, on: '', detached: true, footprint: at(box), floors: 1, floorHeight: 5, roof: 'gable', ...tin, features: [], ...more });
    // (a building's sliding doors, along the wall they are in; the back wall runs from right to left)
    const big = (k) => P.DOORS.filter((q) => q[0] === k).map(([, x, wide, h, f]) => d('hangar', f > 0 ? P[k][2] - P[k][0] - x : x, wide, h)), rev = (L, xs) => xs.map((x) => L - x);
    // (the terminal's rooms, in meters from the cafe's front corner: the cafe is its first 14 m, the main building the rest)
    // (the plan below is in meters from the cafe's front corner; a design's rects are from the whole design's zero)
    const C0 = at(P.CAFE)[0], N = (r) => [r[0] + C0[0], r[1] + C0[1], r[2] + C0[0], r[3] + C0[1]].map(r2), Z = (zid, floor, name, place, r, face, more) => ({ id: 'z' + zid, floor, name, place, rect: N(r), face, seed: zid, ...more }), hall = (zid, floor, name, r) => ({ id: 'h' + zid, floor, hall: true, name, rect: N(r), seed: zid });
    const rest = (zid, floor, name, r) => Z(zid, floor, name, null, r, 's', { own: true, areas: [{ id: 'a1', type: 'restroom', rect: N(r) }] }), shaft = (zid, kind, name, r) => ({ id: 's' + zid, floor: -1, to: 1, shaft: kind, name, rect: N(r), face: 's', seed: zid });
    const REPAIR = [72, -2], OLD = [218, 0], CLUB = [-96, 0], by = (o, q) => [q[0] + o[0], q[1] + o[1], q[2] + o[0], q[3] + o[1]], restAt = (zid, name, q, face = 'n') => Object.assign(rest(zid, 0, name, q), { face });
    const core = (f, n) => [hall(n, f, 'Main hall', [14, 7.6, 54, 10]), hall(n + 1, f, 'Side hall', [46.4, 10, 48.15, 18]), hall(n + 2, f, 'Landing', [51, 10, 54, 11.8]), Z(n + 3, f, 'Cleaning', 'airport-cleaning', [48.15, 12.1, 51, 18], 'w')], wash = (f, n) => [rest(n, f, 'Women’s restroom', [42.2, 10, 44.3, 18]), rest(n + 1, f, 'Men’s restroom', [44.3, 10, 46.4, 18])];
    const inside = [
      ...core(0, 1), ...wash(0, 5), Z(10, 0, 'Runway Cafe', 'truck-diner', [0, 0, 14, 18], 's', { at: 0.214, seed: 7 }), Z(11, 0, 'Lobby and tickets', 'airport-lobby', [14, 0, 27, 7.6], 's', { at: 0.5 }), Z(12, 0, 'Car rental', 'car-rental', [27, 0, 32.5, 7.6], 'n'), Z(13, 0, 'Airport manager', 'airport-manager', [32.5, 0, 39, 7.6], 'n'), Z(14, 0, 'Meeting room', 'town-meeting-room', [39, 0, 48, 7.6], 'n'), Z(15, 0, 'Staff break room', 'town-break-room', [48, 0, 54, 7.6], 'n'),
      Z(16, 0, 'Boarding lounge', 'boarding-lounge', [14, 10, 27, 18], 'n', { at: 0.5 }), Z(17, 0, 'Baggage room', 'baggage-room', [27, 10, 31, 18], 's'), Z(18, 0, 'Flight planning', 'flight-planning', [31, 10, 36, 18], 's'), Z(19, 0, 'Pilots’ lounge', 'pilots-lounge', [36, 10, 42.2, 18], 's'),
      ...core(1, 21), ...wash(1, 25), Z(30, 1, 'Flight simulators', 'flight-simulators', [14, 0, 21, 7.6], 'n'), Z(31, 1, 'Classroom', 'flight-classroom', [21, 0, 32, 7.6], 'n'), Z(32, 1, 'Flight school office', 'flight-school-office', [32, 0, 38.5, 7.6], 'n'), Z(33, 1, 'Airport history', 'airport-history', [38.5, 0, 54, 7.6], 'n'),
      Z(34, 1, 'Airfield radio room', 'airport-radio', [14, 10, 23, 18], 's'), Z(35, 1, 'Flight briefing', 'flight-briefing', [23, 10, 29, 18], 's'), Z(36, 1, 'Pilots’ nap room', 'pilots-bunks', [29, 10, 36, 18], 's'), Z(37, 1, 'Showers', 'staff-shower', [36, 10, 42.2, 18], 's'),
      ...core(-1, 41), Z(50, -1, 'Heating', 'mechanical-room', [14, 0, 24, 7.6], 'n'), Z(51, -1, 'Generator', 'generator-room', [24, 0, 31, 7.6], 'n'), Z(52, -1, 'Main stores', 'airport-stores', [31, 0, 41, 7.6], 'n'), Z(53, -1, 'Old records', 'cold-case-store', [41, 0, 48, 7.6], 'n'), Z(54, -1, 'Water and pumps', 'navy-pumps', [48, 0, 54, 7.6], 'n'),
      Z(55, -1, 'Runway lighting vault', 'lighting-vault', [14, 10, 21, 18], 's'), Z(56, -1, 'Server room', 'server-room', [21, 10, 26, 18], 's'), Z(57, -1, 'Lost luggage', 'lost-luggage', [26, 10, 34, 18], 's'), Z(58, -1, 'Bombsight vault', 'bombsight-vault', [34, 10, 42.2, 18], 's'), Z(59, -1, 'Spare lights and signs', 'airfield-lamps', [42.2, 10, 46.4, 18], 's'),
      // (the repair hangar: its floor behind a row of shops along the road; the big doors are on the field)
      ...[['Hangar floor', 'repair-hangar', [0, 9, 36, 32], 's', { tall: 2, dock: true }], ['Front desk and parts', 'hangar-desk', [0, 0, 8, 7], 's', { at: 0.5 }], ['Engine shop', 'airplane-engine-shop', [8, 0, 16, 7], 'n'], ['Radio and instrument shop', 'instrument-shop', [16, 0, 22, 7], 'n'], ['Sheet metal and fabric', 'sheet-metal-shop', [22, 0, 29, 7], 'n'], ['Break room', 'hangar-break-room', [29, 0, 33.8, 7], 'n']].map(([n, t, q, face, more], i) => Z(70 + i, 0, n, t, by(REPAIR, q), face, more)), restAt(76, 'Restroom', by(REPAIR, [33.8, 0, 36, 7])), hall(77, 0, 'Shop hall', by(REPAIR, [0, 7, 36, 9])),
      // (the wartime hangar: one airplane's room and the pieces of another, the old rooms down its side)
      ...[['Restoration floor', 'old-hangar', [0, 0, 29, 34], 'e', { tall: 1.7 }], ['Old ready room', 'old-ready-room', [31, 0, 40, 9], 's', { at: 0.5 }], ['Parachute loft', 'parachute-loft', [31, 9, 40, 18], 'w'], ['Old radio shack', 'old-radio-shack', [31, 18, 40, 25], 'w'], ['Locked store', 'old-hangar-store', [31, 25, 40, 34], 'w']].map(([n, t, q, face, more], i) => Z(80 + i, 0, n, t, by(OLD, q), face, more)), hall(85, 0, 'Old hall', by(OLD, [29, 0, 31, 34])),
      // (the flying club)
      ...[['Club hangar', 'club-hangar', [0, 0, 18, 20], 'e', { tall: 1.45 }], ['Club room', 'flying-club-room', [20, 0, 28, 9], 's', { at: 0.175 }], ['Workshop', 'club-workshop', [20, 9, 28, 16], 'w']].map(([n, t, q, face, more], i) => Z(90 + i, 0, n, t, by(CLUB, q), face, more)), restAt(93, 'Restroom', by(CLUB, [20, 16, 28, 20]), 'w'), hall(94, 0, 'Club hall', by(CLUB, [18, 0, 20, 20])),
      // (the two rows let by the month: a door of its own for each, its big door across from it)
      ...[['ROWA', 's', 0.2], ['ROWB', 'n', 0.8]].flatMap(([k, face, at], j) => [0, 1, 2, 3, 4, 5].map((i) => Z(100 + j * 10 + i, 0, 'Hangar ' + 'AB'[j] + (i + 1), ['rented-hangar', 'hangout-hangar', 'project-hangar'][[0, 1, 0, 2, 0, 1, 0, 2, 1, 0, 2, 0][j * 6 + i]], by([P[k][0] - P.CAFE[0], P[k][1] - P.CAFE[1]], [12 * i, 0, 12 * i + 12, 12]), face, { at, tall: 1.13, dock: true }))),
      Z(120, 0, 'Fire and snow trucks', 'airport-trucks', by([P.TRUCKS[0] - P.CAFE[0], P.TRUCKS[1] - P.CAFE[1]], [0, 0, 24, 16]), 's', { at: 0.125, tall: 1.37, dock: true }), Z(121, 0, 'Spray shed', 'spray-shed', by([P.SPRAY[0] - P.CAFE[0], P.SPRAY[1] - P.CAFE[1]], [0, 0, 16, 14]), 's', { at: 0.1875, tall: 1.17, dock: true }),
      shaft(1, 'stairwell', 'Stairs', [51, 11.8, 53.8, 17.6]), shaft(2, 'lift', 'Elevator', [48.15, 10, 51, 12.1]),
    ];
    return Object.assign({}, base, {
      id: 'd-rural-airport', name: 'Rural airport', buildingType: 'civic-airport', frontSide: 0, floors: 2, floorHeight: FH, roof: 'flat', parking: false, grounds: 'airport', insideStyle: 'bluegold', inside, ...buff, features: ['ac-units'], footprint: at(P.MAIN),
      facadeRules: [
        { side: 0, openings: [d('double-glass', 6.5, 2.4, 2.6), w(2.5, 0, 3, 1.6, 2.5), w(10.5, 0, 3, 1.6, 2.5), w(15.75, 0, 2.6), ...[20.4, 23.1, 27.4, 31.7, 37].map((x) => w(x)), ...[2, 5, 9, 12.5, 16, 21.2, 27, 30.7, 34.4, 38].map((x) => w(x, 1))] },
        { side: 1, openings: [w(3.8), d('metal', 8.8, 1.1, 2.2), w(3.8, 1), w(8.8, 1, 1.4)] },
        { side: 2, openings: [d('double-glass', 40 - 6.5, 2.4, 2.6), w(40 - 2.5, 0, 3, 1.6, 2.5), w(40 - 10.5, 0, 3, 1.6, 2.5), d('rollup', 40 - 15, 2.4, 2.5), w(40 - 19.5, 0, 2.4), w(40 - 25, 0, 3), ...rev(40, [29.3, 31.5]).map((x) => w(x, 0, 0.9, 3, 0.7)), d('metal', 40 - 33.5, 1.1, 2.2), w(40 - 38.6, 0, 1, 3, 0.8),
          ...rev(40, [1.7, 4.5, 7.3]).map((x) => w(x, 1, 2.6, 1.9, 2.1)), w(40 - 12, 1, 2), w(40 - 18.5, 1, 2, 1.9, 1.5), ...rev(40, [24, 26.4, 29.3, 31.5]).map((x) => w(x, 1, 0.9, 2.45, 0.7)), w(40 - 33.5, 1, 1), w(40 - 38.6, 1, 1)] },
        { side: 3, openings: [d('double-glass', 18 - 8.8, 1.9, 2.3, 1), w(18 - 3.6, 1, 2.2), w(18 - 14.2, 1, 3, 1.9, 2.1)] },
      ],
      sections: [
        { id: 'cafe', name: 'Cafe', on: '', footprint: at(P.CAFE), floors: 1, floorHeight: FH, roof: 'flat', ...buff, features: ['kitchen-exhaust'], facadeRules: [{ side: 0, openings: [d('double-glass', 3, 1.9, 2.4), w(6.6, 0, 3, 1.7, 2.3), w(10.9, 0, 3, 1.7, 2.3)] }, { side: 1, windows: false }, { side: 2, openings: [w(3, 0, 3.4, 1.7, 2.3), w(7, 0, 3.4, 1.7, 2.3), w(11, 0, 3.4, 1.7, 2.3)] }, { side: 3, openings: [w(3, 0, 3.2, 1.7, 2.3), w(7.4, 0, 3.2, 1.7, 2.3), d('metal', 11.6, 1.1, 2.2), w(15, 0, 1.4, 2.9, 0.8)] }] },
        stand('repair', 'Repair hangar', P.REPAIR, { floorHeight: 8, facadeRules: [{ side: 0, openings: [d('double-glass', 4, 1.9, 2.3), w(1.6, 0, 1.4), w(6.6, 0, 1.4), w(12, 0, 2.6), w(19, 0, 2.6), w(25.5, 0, 2.6), w(31.4, 0, 2), ...[4.5, 13.5, 22.5, 31.5].map((x) => w(x, 0, 5, 6.3, 1.1))] }, { side: 1, openings: [d('metal', 8, 1.1, 2.2), ...[14, 21, 28].map((x) => w(x, 0, 4, 6, 1.1))] }, { side: 2, openings: big('REPAIR') }, { side: 3, openings: [d('metal', 32 - 8, 1.1, 2.2), ...[4, 11, 18].map((x) => w(x, 0, 4, 6, 1.1))] }] }),
        stand('club', 'Flying club', P.CLUB, { floorHeight: 6, wallColor: '#d9d3c0', trimColor: '#8a3324', roofColor: '#7d3b30', facadeRules: [{ side: 0, openings: [d('glass', 21.4, 1.1, 2.2), w(25, 0, 2.6), ...[4, 10, 16].map((x) => w(x, 0, 3, 4.4, 0.9))] }, { side: 1, openings: [w(4.5, 0, 2.6), w(12.5, 0, 2.2), w(18, 0, 0.9, 3, 0.7)] }, { side: 2, openings: [...big('CLUB'), d('metal', 28 - 19, 1.1, 2.2)] }, { side: 3, openings: [d('metal', 3, 1.1, 2.2), ...[8, 15].map((x) => w(x, 0, 3, 4.4, 0.9))] }] }),
        stand('rowa', 'Hangar row A', P.ROWA, { floorHeight: 4.6, facadeRules: [{ side: 0, openings: [0, 1, 2, 3, 4, 5].map((i) => d('metal', 2.4 + 12 * i, 1, 2.1)) }, { side: 1, windows: false }, { side: 2, openings: big('ROWA') }, { side: 3, windows: false }] }),
        stand('rowb', 'Hangar row B', P.ROWB, { floorHeight: 4.6, wallColor: '#c7cfd4', facadeRules: [{ side: 0, openings: big('ROWB') }, { side: 1, windows: false }, { side: 2, openings: [0, 1, 2, 3, 4, 5].map((i) => d('metal', 2.4 + 12 * i, 1, 2.1)) }, { side: 3, windows: false }] }),
        stand('trucks', 'Fire and snow trucks', P.TRUCKS, { floorHeight: 5.6, wallColor: '#c9b9a2', trimColor: '#8f2b22', facadeRules: [{ side: 0, openings: [d('metal', 3, 1.1, 2.2), w(7), w(12), w(17), w(21)] }, { side: 1, openings: [w(4), w(11)] }, { side: 2, openings: [4.2, 12, 19.8].map((x) => d('engine', x, 5.4, 4.3)) }, { side: 3, openings: [w(5), w(12)] }] }),
        stand('old', 'Wartime hangar', P.OLD, { floorHeight: 7, roof: 'flat', wallMaterial: 'board-and-batten', wallColor: '#a79f8c', trimColor: '#6d6a5c', roofColor: '#5d5a53', windowStyle: 'casement', facadeRules: [{ side: 0, openings: [d('double-wood', 35.5, 1.9, 2.4), ...[4, 9.5, 15, 20.5, 26].map((x) => w(x, 0, 3.4, 4.2, 2.2)), w(32, 0, 1.4), w(38.6, 0, 1.2)] }, { side: 1, openings: [4.5, 13.5, 21.5, 29.5].map((x) => w(x, 0, 2.4)) }, { side: 2, openings: big('OLD') }, { side: 3, openings: [d('metal', 3, 1.1, 2.2), ...[8, 14, 20, 26, 31].map((x) => w(x, 0, 3.4, 4.2, 2.2))] }] }),
        stand('spray', 'Spray shed', P.SPRAY, { floorHeight: 4.8, wallColor: '#9fb0a0', roofColor: '#6f7a70', facadeRules: [{ side: 0, openings: [d('metal', 3, 1.1, 2.2), w(8), w(12.5)] }, { side: 1, openings: [w(7)] }, { side: 2, openings: big('SPRAY') }, { side: 3, windows: false }] }),
      ],
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
