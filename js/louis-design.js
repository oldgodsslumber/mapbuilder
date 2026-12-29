/* Louis': a French palace of the 1780s run as a casino on the Strip, its hotel tower set back behind the front
 * (LOUIS_CASINO_PLAN.md). One design (js/landmark-designs.js lists it), its own type (landmark-casino, js/defaults.js),
 * its grounds js/louis-carve.js, what it wears js/louis-3d.js, its rooms js/louis-rooms.js.
 *   MB.louis.design(base)   the design
 *   MB.louis.PLAN           the measures both the design and its ornament go by, in the plan's own meters: across from the
 *                           left end, back from the wings' front
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Lo = (MB.louis = {}), r2 = (v) => Math.round(v * 100) / 100;
  const BAYS = [3.2, 9.6, 16], LONG = [22.4, 28.8, 35.2, 41.6, 48, 54]; // (the windows, 6.4 m from one to the next, down each side)
  const P = (Lo.PLAN = {
    W: 92, D: 56, FH: 5.5, OUT: 1.5, MID: [32, 60], // (the two tall floors; how far the middle stands forward, and between where)
    WINGS: [[3.2, 9.6, 16, 22.4, 28.8], [63.2, 69.6, 76, 82.4, 88.8]], BAY: 5.2, // (its windows, clear of the rooms' walls at 18 and 78; the middle's)
    SPRING: 3.3, WIDE: 2, // (where a ground window's arch starts, how wide it is)
    TOWER: { x: 6, y: 20, W: 80, D: 18, floors: 14, FH: 3.4, SPACING: 4.2 }, // (19 bays: a guest room behind each)
    HALL: [28, 30.2], // (the guest floors' corridor, across the lot; the elevators' hall and the staff hall under it)
    CORES: [{ stairs: [77.5, 22.2, 80.3, 28], lifts: [80.3, 25.92, 85.83, 28], face: 'n' }, { stairs: [11.1, 30.2, 13.9, 36], lifts: [8.2, 30.2, 10.8, 33.25], face: 's' }], // (sizes: js/stair-shape.js; the guests' two elevators in one shaft)
    CELLAR: 4, STAIR: 5.8, // (how high the cellar is; how deep both stairs' shafts are on every floor, tall or low)
    // blind windows (closed shutters in the same frames), where a stage, a vault, a count room or a restroom is behind: [x, floor]
    BLIND: { 4: P2(1), 5: [[3.2, 1], [9.6, 1], [16, 1], [35.2, 0], [41.6, 0], [48, 0], [54, 0]], 7: [[35.2, 0], [41.6, 0], [22.4, 1]] },
  });
  function P2(up) { return [3.2, 9.6, 16, 22.4, 28.8].map((x) => [x, up]); }

  Lo.design = (base) => {
    let id = 0; const X = -P.W / 2, Y = -P.D / 2, T = P.TOWER, poly = (l) => l.map(([x, y]) => [r2(x + X), r2(y + Y)]), rect = (a, b, c, d) => poly([[a, b], [c, b], [c, d], [a, d]]);
    const w = (x, z, wide, h) => ({ id: 'u' + ++id, kind: 'window', x: r2(x), z: r2(z), w: wide, h }), d = (door, x, wide, h) => ({ id: 'u' + ++id, kind: 'door', door, x: r2(x), z: h / 2, w: wide, h });
    // (a ground window, to where its arch starts; a tall one over it; a plain one in the back)
    const low = (x) => w(x, (P.SPRING + 0.7) / 2, P.WIDE, P.SPRING - 0.7), tall = (x) => w(x, 7.95, 1.7, 3), back = (x, z, wide, h) => w(P.W - x, z, wide, h), shut = (s) => (x, up) => (P.BLIND[s] || []).some((q) => q[0] === x && q[1] === up);
    const row = (s, l, turn = (x) => x) => l.flatMap((x) => [...(shut(s)(x, 0) ? [] : [low(turn(x))]), ...(shut(s)(x, 1) ? [] : [tall(turn(x))])]), m = (P.MID[1] - P.MID[0]) / 2, mids = [-2, -1, 0, 1, 2].map((i) => m + i * P.BAY);
    const west = (y) => P.D - y, side = [...BAYS, ...LONG], glass = (x) => d('double-glass', x, 2.2, P.SPRING), look = { wallMaterial: 'limestone', wallColor: '#e9dfca', trimColor: '#f5f0e3', roofColor: '#56606d' };
    const lifts = side.filter((y) => y !== 28.8), cafe = side.filter((y) => y !== 9.6 && y !== 28.8), ends = Array.from({ length: T.floors - 1 }, (_, i) => w(P.HALL[0] + 1.1 - T.y, (i + 1) * T.FH + 1.35, 1.2, 2.3));
    const head = (hid, name, [a, b, c, e], front) => ({ id: hid, name, on: 'tower', footprint: rect(a - 0.17, front ? b - 2 : b - 0.17, c + 0.17, front ? e + 0.17 : e + 2), floors: 1, floorHeight: 3.2, roof: 'flat', ...look, windowStyle: 'french-door', features: [], facadeRules: [0, 1, 2, 3].map((s) => (s === (front ? 0 : 2) ? { side: s, openings: [d('metal', (c - a + 0.34) / 2, 1.1, 2.2)] } : { side: s, windows: false })) });
    return Object.assign({}, base, {
      id: 'd-lv-louis-casino', name: 'Louis’, a French palace casino', buildingType: 'landmark-casino', frontSide: 2, floors: 2, floorHeight: P.FH, roof: 'flat', parking: false, grounds: 'palace', yardRoom: [19, 22, 50], ...look, windowStyle: 'arched', features: ['louis-palace'], ownHeights: true, cellarHeight: P.CELLAR, inside: Lo.rooms(P),
      footprint: poly([[0, 0], [P.MID[0], 0], [P.MID[0], -P.OUT], [P.MID[1], -P.OUT], [P.MID[1], 0], [P.W, 0], [P.W, P.D], [0, P.D]]),
      facadeRules: [
        { side: 0, openings: row(0, P.WINGS[0]) }, { side: 1, windows: false }, { side: 3, windows: false },
        { side: 2, openings: [glass(mids[2]), glass(mids[1]), glass(mids[3]), low(mids[0]), low(mids[4]), ...mids.map(tall)] }, // (the middle doors first: the drive comes up to them)
        { side: 4, openings: row(4, P.WINGS[1].map((x) => x - P.MID[1])) },
        { side: 5, openings: [glass(29.1), ...row(5, lifts), tall(28.8)] }, // (the elevators' own way out)
        // (the back, for the staff: kitchen, dock, a way out, lockers, the staff's dining room, security, another way out, the count room)
        { side: 6, openings: [d('rollup', P.W - 21.5, 3.6, 3.8), d('metal', P.W - 28.2, 1.1, 2.2), d('metal', P.W - 68.8, 1.1, 2.2), ...[4, 8, 12].map((x) => back(x, 3.2, 1.8, 1)), ...[33, 37.5].map((x) => back(x, 3.2, 1.8, 0.8)), ...[43, 48, 53].map((x) => back(x, 2.1, 1.7, 2.2)), ...[59, 64].map((x) => back(x, 3.2, 1.8, 0.8)), ...[4, 10.4, 16.8, 23.2, 29.6, 36, 62, 68.4, 74.8, 81.2, 87.6].map((x) => back(x, 7.6, 1.4, 2.2))] },
        { side: 7, openings: [glass(west(9.6)), d('metal', west(29.1), 1.1, 2.2), ...row(7, cafe, west), tall(west(9.6)), tall(west(28.8))].sort((a, b) => (b.kind === 'door') - (a.kind === 'door')) },
      ],
      sections: [
        { id: 'tower', name: 'Hotel tower', on: 'main', footprint: rect(T.x, T.y, T.x + T.W, T.y + T.D), floors: T.floors, floorHeight: T.FH, roof: 'flat', ...look, windowStyle: 'french-door', features: ['louis-tower'], facadeRules: [
          { side: 0, windowStyle: 'palace', spacing: T.SPACING }, { side: 2, windowStyle: 'palace', spacing: T.SPACING }, // (out onto the low roof at both ends of the corridor)
          { side: 1, openings: [d('metal', P.HALL[0] + 1.1 - T.y, 1.1, 2.2), ...ends.map((q) => Object.assign({}, q))] }, { side: 3, openings: [d('metal', T.y + T.D - P.HALL[0] - 1.1, 1.1, 2.2), ...ends.map((q) => Object.assign({}, q, { x: r2(T.y + T.D - P.HALL[0] - 1.1) }))] }] },
        head('roof-stairs-1', 'Way to the roof', P.CORES[0].stairs, false), head('roof-stairs-2', 'Staff way to the roof', P.CORES[1].stairs, true),
      ],
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
