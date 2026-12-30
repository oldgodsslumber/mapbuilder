/* Jazz Age: an old downtown casino on the sidewalk, 1920s jazz and Bourbon Street (JAZZ_AGE_CASINO_PLAN.md). Three houses
 * knocked together, a courtyard between them, a plain hotel annex added behind much later. One design
 * (js/landmark-designs.js lists it), its own type (landmark-old-casino, js/defaults.js), its grounds js/jazz-carve.js,
 * what it wears js/jazz-3d.js. The outside so far: no rooms laid out yet.
 *   MB.jazz.design(base)   the design
 *   MB.jazz.PLAN           the measures both the design and its ornament go by, in the plan's own meters: across from the
 *                          left end, back from the front wall
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Jz = (MB.jazz = {}), r2 = (v) => Math.round(v * 100) / 100;
  const P = (Jz.PLAN = {
    W: 60, D: 44, G: 4, FH: 3.4, CELLAR: 3.4, // (the ground floor, every floor over it, the cellar: all of them low)
    LEFT: [0, 0, 17, 10], MID: [17, 2.5, 45, 14.5], RIGHT: [45, 0, 60, 17], LINK: [29.5, 14.5, 32.5, 30], ANNEX: [8, 30, 52, 44], // (what stands on the ground floor: the jazz club's house, the old hotel, the oyster bar's house, the covered way between the old hotel and the annex)
    MIDS: 2, FLOORS: 6, SPACING: 4, // (floors of the old hotel and of the annex; a guest room's width)
    COURT: [45, 17, 60, 29], GATE: 23, // (the courtyard, and how far back its gate to the parking is)
    GALLERY: 2.6, MARQUEE: 2.6, // (how far each stands out over the sidewalk)
    HALL: [36, 38], CORES: [{ stairs: [48.9, 38, 51.7, 43.8], lifts: [43.3, 38, 48.83, 40.08], face: 's' }, { stairs: [8.3, 38, 11.1, 43.8], lifts: [11.2, 38, 13.8, 41.05], face: 's' }], // (the guest floors' corridor; sizes: js/stair-shape.js)
    DOORS: [31, 25.5, 36.5, 20, 42], CASES: [22.75, 28.25, 33.75, 39.25], // (the casino's doors to the street, the middle ones first; the show cases between)
    CLUB: 8.5, FRENCH: [2.6, 5.55, 11.45, 14.4], GATEWAY: 47.1, OYSTER: { door: 54.2, windows: [51.2, 57.4] }, // (the club's door and its tall windows; the carriageway; the oyster bar's)
    UP: { left: [2.6, 5.55, 8.5, 11.45, 14.4], right: [47, 49.75, 52.5, 55.25, 58], mid: Array.from({ length: 9 }, (_, i) => 18.8 + i * 3.05) }, // (the windows over them)
    BACK: { dock: 17.5, ways: [24.5, 42.5], kitchen: [2.4, 5.2], lockers: [38.6], bags: [55.5] }, SIDE: { club: [3, 6.7], coins: [15.5, 19, 22.5, 26], way: 28.8, kitchen: [33, 37] },
  });

  Jz.design = (base) => {
    let id = 0; const X = -P.W / 2, Y = -P.D / 2, poly = (l) => l.map(([x, y]) => [r2(x + X), r2(y + Y)]), rect = ([a, b, c, d]) => poly([[a, b], [c, b], [c, d], [a, d]]);
    const w = (x, z, wide, h) => ({ id: 'j' + ++id, kind: 'window', x: r2(x), z: r2(z), w: wide, h }), d = (door, x, wide, h, color) => Object.assign({ id: 'j' + ++id, kind: 'door', door, x: r2(x), z: h / 2, w: wide, h }, color ? { color } : {});
    const french = (x) => w(x, 1.42, 1.3, 2.7), upper = (x) => w(x, 1.3, 1.2, 2.5), steel = (x, wide = 1.1) => d('metal', x, wide, 2.2), C = P.COURT, A = P.ANNEX, L = P.LEFT, M = P.MID, R = P.RIGHT, FH = P.FH, GREEN = '#21392f';
    const stucco = { wallMaterial: 'stucco', wallColor: '#dcae7c', trimColor: '#efe3c8', roofColor: '#575a5c' }, brick = { wallMaterial: 'brick', wallColor: '#a4694a', trimColor: '#e4d3b0', roofColor: '#575a5c' }, pale = { wallMaterial: 'brick', wallColor: '#c0a27c', trimColor: '#d8ccb4', roofColor: '#6a6a66' };
    const blank = (...l) => l.map((s) => ({ side: s, windows: false }));
    // (the annex: a pair of sliding windows to a room, none where the stairs, the elevators or the covered way are)
    const lay = (xs, turn, from, wide) => xs.flatMap((x) => Array.from({ length: P.FLOORS - from }, (_, k) => w(turn(x), (k + from) * FH + 1.75, k + from === P.FLOORS - 1 ? 2.6 : wide, 1.5))), bays = (a, n) => Array.from({ length: n }, (_, i) => a + P.SPACING * (i + 0.5));
    const ends = (x) => [steel(x), ...Array.from({ length: P.FLOORS - 1 }, (_, k) => w(x, (k + 1) * FH + 1.7, 1.1, 1.5))];
    const head = (hid, name, [a, b, c, e]) => ({ id: hid, name, on: 'annex', footprint: rect([a - 0.17, b - 2, c + 0.17, e + 0.17]), floors: 1, floorHeight: 2.9, roof: 'flat', ...pale, features: [], facadeRules: [{ side: 0, openings: [steel((c - a + 0.34) / 2)] }, ...blank(1, 2, 3)] });
    return Object.assign({}, base, {
      id: 'd-lv-jazz-casino', name: 'Jazz Age, an old downtown casino', buildingType: 'landmark-old-casino', frontSide: 0, floors: 1, floorHeight: P.G, roof: 'flat', parking: false, grounds: 'jazz', yardRoom: [11, 17, 3.4], ...stucco, windowStyle: 'french-door', features: ['jazz-casino'], ownHeights: true, cellarHeight: P.CELLAR,
      footprint: poly([[0, 0], [P.W, 0], [P.W, C[1]], [C[0], C[1]], [C[0], C[3]], [P.W, C[3]], [P.W, P.D], [0, P.D]]),
      facadeRules: [
        { side: 0, openings: [...P.DOORS.map((x) => d('double-glass', x, 2.2, 2.5)), ...P.CASES.map((x) => w(x, 1.6, 1.9, 1.7)), d('double-wood', P.CLUB, 1.7, 2.7, '#5a1f1c'), ...P.FRENCH.map(french), d('double-wood', P.GATEWAY, 2.5, 3.1, GREEN), d('double-glass', P.OYSTER.door, 1.8, 2.5), ...P.OYSTER.windows.map((x) => w(x, 1.7, 2.2, 2))] },
        { side: 1, openings: [3.5, 8.5, 13.5].map((y) => w(y, 1.7, 1.6, 2)) }, // (the oyster bar, to the side)
        { side: 2, openings: [d('double-glass', C[2] - 54.2, 1.8, 2.5), d('double-wood', C[2] - P.GATEWAY, 2.4, 2.9, GREEN), french(C[2] - 57.4), french(C[2] - 51)] }, // (the courtyard: its three walls)
        { side: 3, openings: [d('double-glass', 6, 2, 2.5), french(2.6), french(9.4)] },
        { side: 4, openings: [d('double-glass', 7.5, 1.8, 2.5), french(3.4), french(11.6)] },
        { side: 5, openings: [d('double-glass', 4.6, 1.8, 2.5), w(9, 1.7, 1.6, 2), steel(12.8)] }, // (the hotel's own door, by the parking)
        { side: 6, openings: [d('rollup', P.W - P.BACK.dock, 3.6, 3.2), ...P.BACK.ways.map((x) => steel(P.W - x)), ...[...P.BACK.kitchen, ...P.BACK.lockers, ...P.BACK.bags].map((x) => w(P.W - x, 2.75, 1.4, 0.8))] },
        { side: 7, openings: [steel(P.D - P.SIDE.way), ...P.SIDE.club.map((y) => french(P.D - y)), ...P.SIDE.coins.map((y) => w(P.D - y, 2.3, 2, 1.1)), ...P.SIDE.kitchen.map((y) => w(P.D - y, 2.75, 1.4, 0.8))] },
      ],
      sections: [
        { id: 'club', name: 'The jazz club’s house', on: 'main', footprint: rect(L), floors: 1, floorHeight: FH, roof: 'gable', ...stucco, roofMaterial: 'slate', windowStyle: 'french-door', facadeRules: [{ side: 0, openings: P.UP.left.map(upper) }, { side: 1, windows: false }, { side: 2, openings: [3, 8.5, 14].map((x) => w(x, 1.7, 1.1, 1.6)) }, { side: 3, openings: P.SIDE.club.map((y) => w(L[3] - y, 1.7, 1.1, 1.6)) }] },
        { id: 'old-hotel', name: 'The old hotel', on: 'main', footprint: rect(M), floors: P.MIDS, floorHeight: FH, roof: 'flat', ...brick, windowStyle: 'casement', facadeRules: [{ side: 0, openings: P.UP.mid.flatMap((x) => [w(x - M[0], 1.75, 1.5, 1.6), w(x - M[0], FH + 1.75, 1.5, 1.6)]) }, ...blank(1, 3), { side: 2, openings: P.UP.mid.flatMap((x) => [...(x > P.LINK[0] - 1 && x < P.LINK[2] + 1 ? [] : [w(M[2] - x, 1.75, 1.2, 1.5)]), w(M[2] - x, FH + 1.75, 1.2, 1.5)]) }] },
        { id: 'oyster', name: 'The oyster bar’s house', on: 'main', footprint: rect(R), floors: 1, floorHeight: FH, roof: 'flat', ...brick, wallColor: '#8f4b39', windowStyle: 'french-door', facadeRules: [{ side: 0, openings: P.UP.right.map((x) => upper(x - R[0])) }, { side: 1, openings: [3.5, 8.5, 13.5].map((y) => w(y, 1.7, 1.1, 1.6)) }, { side: 2, openings: P.UP.right.map((x) => upper(R[2] - x)) }, { side: 3, windows: false }] },
        { id: 'way', name: 'The covered way', on: 'main', footprint: rect(P.LINK), floors: 1, floorHeight: FH, roof: 'flat', ...pale, windowStyle: 'casement', facadeRules: [...blank(0, 2), ...[1, 3].map((s) => ({ side: s, openings: [2.6, 6, 9.4, 12.8].map((y) => w(y, 1.7, 1.6, 1.2)) }))] },
        { id: 'annex', name: 'The hotel annex', on: 'main', footprint: rect(A), floors: P.FLOORS, floorHeight: FH, roof: 'flat', ...pale, windowStyle: 'sliding-sash', facadeRules: [
          { side: 0, openings: [...lay(bays(A[0], 11), (x) => x - A[0], 1, 2), ...bays(A[0], 11).filter((x) => x < P.LINK[0] - 1.2 || x > P.LINK[2] + 1.2).map((x) => w(x - A[0], 1.75, 2, 1.5))] },
          { side: 2, openings: lay(bays(15, 7), (x) => A[2] - x, 0, 2) },
          { side: 1, openings: ends(P.HALL[0] + 1 - A[1]) }, { side: 3, openings: ends(A[3] - P.HALL[0] - 1) }] }, // (out onto the low roof at both ends of the corridor)
        head('roof-stairs-1', 'Way to the roof', P.CORES[0].stairs), head('roof-stairs-2', 'Staff way to the roof', P.CORES[1].stairs),
      ],
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
