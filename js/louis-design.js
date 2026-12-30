/* Louis': a French palace of the 1780s run as a casino on the Strip, its hotel tower set back behind the front
 * (LOUIS_CASINO_PLAN.md). One design (js/landmark-designs.js lists it), its own type (landmark-casino, js/defaults.js),
 * its grounds js/louis-carve.js, what it wears js/louis-3d.js, its rooms js/louis-rooms.js.
 *   MB.louis.design(base)   the design
 *   MB.louis.PLAN           the measures both the design and its ornament go by, in the plan's own meters: across from the
 *                           left end, back from the wings' front
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Lo = (MB.louis = {}), r2 = (v) => Math.round(v * 100) / 100;
  const P = (Lo.PLAN = {
    W: 56, D: 34, FH: 5.5, OUT: 1.5, MID: [16, 40], // (the two tall floors; how far the middle stands forward, and between where)
    WINGS: [[2.9, 8, 13.1], [42.9, 48, 53.1]], BAY: 4.4, // (its windows, clear of the wall at 46; the middle's)
    SIDES: { left: [2.43, 7.29, 12.14, 17, 21.86, 26.71, 31.57], right: [2.3, 6.9, 11.5, 16.1, 20.7, 25.7, 31] }, // (down each side, clear of the walls behind; the café's door in the first on the left, the elevator hall's in the fifth on the right)
    SPRING: 3.3, WIDE: 2, // (where a ground window's arch starts, how wide it is)
    TOWER: { x: 4.9, y: 11.6, W: 46.2, D: 16.4, floors: 8, FH: 3.4, SPACING: 4.2 }, // (11 bays: a guest room behind each)
    HALL: [19.6, 21.4], // (the guest floors' corridor; the elevators' hall and the staff's landing under it, 40 cm deeper)
    CORES: [{ stairs: [42.57, 13.8, 45.37, 19.6], lifts: [45.37, 17.52, 50.9, 19.6], face: 'n' }, { stairs: [7.7, 13.8, 10.5, 19.6], lifts: [5.1, 16.55, 7.7, 19.6], face: 'n' }], // (sizes: js/stair-shape.js; the guests' two elevators in one shaft)
    CELLAR: 4, STAIR: 5.8, // (how high the cellar is; how deep both stairs' shafts are on every floor, tall or low)
    // blind windows (closed shutters in the same frames), where a stage, a vault, a count room or a restroom is behind: [x, floor]
    BLIND: { 5: [[6.9, 0], [11.5, 0], [16.1, 0], [25.7, 0], [31, 0], [11.5, 1], [16.1, 1], [25.7, 1], [31, 1]] },
  });

  Lo.design = (base) => {
    let id = 0; const X = -P.W / 2, Y = -P.D / 2, T = P.TOWER, poly = (l) => l.map(([x, y]) => [r2(x + X), r2(y + Y)]), rect = (a, b, c, d) => poly([[a, b], [c, b], [c, d], [a, d]]);
    const w = (x, z, wide, h) => ({ id: 'u' + ++id, kind: 'window', x: r2(x), z: r2(z), w: wide, h }), d = (door, x, wide, h) => ({ id: 'u' + ++id, kind: 'door', door, x: r2(x), z: h / 2, w: wide, h });
    // (a ground window, to where its arch starts; a tall one over it; a plain one in the back)
    const low = (x) => w(x, (P.SPRING + 0.7) / 2, P.WIDE, P.SPRING - 0.7), tall = (x) => w(x, 7.95, 1.7, 3), back = (x, z, wide, h) => w(P.W - x, z, wide, h), shut = (s) => (x, up) => (P.BLIND[s] || []).some((q) => q[0] === x && q[1] === up);
    const row = (s, l, turn = (x) => x) => l.flatMap((x) => [...(shut(s)(x, 0) ? [] : [low(turn(x))]), ...(shut(s)(x, 1) ? [] : [tall(turn(x))])]), m = (P.MID[1] - P.MID[0]) / 2, mids = [-2, -1, 0, 1, 2].map((i) => m + i * P.BAY);
    const west = (y) => P.D - y, [cafe, ...left] = P.SIDES.left, right = P.SIDES.right, hall = right[4], glass = (x) => d('double-glass', x, 2.2, P.SPRING), look = { wallMaterial: 'limestone', wallColor: '#e9dfca', trimColor: '#f5f0e3', roofColor: '#56606d' };
    const out = (P.HALL[0] + P.HALL[1]) / 2 - T.y, ends = Array.from({ length: T.floors - 1 }, (_, i) => w(out, (i + 1) * T.FH + 1.35, 1.2, 2.3));
    const head = (hid, name, [a, b, c, e]) => ({ id: hid, name, on: 'tower', footprint: rect(a - 0.17, b - 0.17, c + 0.17, e + 2), floors: 1, floorHeight: 3.2, roof: 'flat', ...look, windowStyle: 'french-door', features: [], facadeRules: [0, 1, 2, 3].map((s) => (s === 2 ? { side: s, openings: [d('metal', (c - a + 0.34) / 2, 1.1, 2.2)] } : { side: s, windows: false })) });
    return Object.assign({}, base, {
      id: 'd-lv-louis-casino', name: 'Louis’, a French palace casino', buildingType: 'landmark-casino', frontSide: 2, floors: 2, floorHeight: P.FH, roof: 'flat', parking: false, grounds: 'palace', yardRoom: [15, 18, 34], ...look, windowStyle: 'arched', features: ['louis-palace'], ownHeights: true, cellarHeight: P.CELLAR, inside: Lo.rooms(P),
      footprint: poly([[0, 0], [P.MID[0], 0], [P.MID[0], -P.OUT], [P.MID[1], -P.OUT], [P.MID[1], 0], [P.W, 0], [P.W, P.D], [0, P.D]]),
      facadeRules: [
        { side: 0, openings: row(0, P.WINGS[0]) }, { side: 1, windows: false }, { side: 3, windows: false },
        { side: 2, openings: [glass(mids[2]), glass(mids[1]), glass(mids[3]), low(mids[0]), low(mids[4]), ...mids.map(tall)] }, // (the middle doors first: the drive comes up to them)
        { side: 4, openings: row(4, P.WINGS[1].map((x) => x - P.MID[1])) },
        { side: 5, openings: [glass(hall), ...row(5, right.filter((y) => y !== hall)), tall(hall)] }, // (the elevators' own way out)
        // (the back, for the staff: kitchen, dock, a way out, the staff's dining room and lockers, security, another way out, the count room; over them laundry, cameras, wardrobe, backstage)
        { side: 6, openings: [d('rollup', P.W - 15.3, 3.6, 3.8), d('metal', P.W - 19.8, 1.1, 2.2), d('metal', P.W - 40.8, 1.1, 2.2), ...[2.6, 6, 9.4].map((x) => back(x, 3.2, 1.8, 1)), ...[22.8, 26.6].map((x) => back(x, 2.1, 1.7, 2.2)), ...[31.2, 35.3].map((x) => back(x, 3.2, 1.8, 0.8)), ...[2.6, 7.2, 12.4, 16.2, 21, 25.8, 31.2, 36.6].map((x) => back(x, 7.6, 1.4, 2.2))] },
        { side: 7, openings: [glass(west(cafe)), ...row(7, left, west), tall(west(cafe))] },
      ],
      sections: [
        { id: 'tower', name: 'Hotel tower', on: 'main', footprint: rect(T.x, T.y, T.x + T.W, T.y + T.D), floors: T.floors, floorHeight: T.FH, roof: 'flat', ...look, windowStyle: 'french-door', features: ['louis-tower'], facadeRules: [
          { side: 0, windowStyle: 'palace', spacing: T.SPACING }, { side: 2, windowStyle: 'palace', spacing: T.SPACING }, // (out onto the low roof at both ends of the corridor)
          { side: 1, openings: [d('metal', out, 1.1, 2.2), ...ends.map((q) => Object.assign({}, q))] }, { side: 3, openings: [d('metal', T.D - out, 1.1, 2.2), ...ends.map((q) => Object.assign({}, q, { x: r2(T.D - out) }))] }] },
        head('roof-stairs-1', 'Way to the roof', P.CORES[0].stairs), head('roof-stairs-2', 'Staff way to the roof', P.CORES[1].stairs),
      ],
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
