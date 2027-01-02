// Premade designs every map starts with in the Building Designer: a police station, a fire
// station and a hospital, each small and large, and a yacht club. They are ordinary designs (see designer.js for the
// shape of one), so they can be copied and changed; each stands back from the street on a parking
// lot of its own (design.parking, furniture.js F.pad), where a police station keeps its cruisers,
// a hospital its ambulances, and a fire station an apron out from its engine doors.
// Outlines in metres around the design's origin, anticlockwise; side 0 is the front (facing -y).
(function () {
  const MB = window.MB;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  let n = 0;
  const door = (kind, x, w, h) => ({ id: 'o' + ++n, kind: 'door', door: kind, x, z: h / 2, w, h });
  const win = (x, z, w, h) => ({ id: 'o' + ++n, kind: 'window', x, z, w, h });
  const base = { frontSide: 0, wallMaterial: null, wallColor: null, roofColor: null, trimColor: null, windowStyle: null, features: [], sections: [], parking: true };

  // A yacht club on the water: a shallow L with a long porch on the harbor and its front door in the short leg, every
  // place inside it laid out (js/inside.js). On a lot that runs into the water it gets a pier, a float, a launching
  // ramp and the rest (js/shore-carve.js).
  const yachtClub = () => {
    const oct = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const t = (i + 0.5) * Math.PI / 4 - Math.PI / 2; return [+(x + r * Math.cos(t)).toFixed(2), +(y + r * Math.sin(t)).toFixed(2)]; });
    const C = { wallMaterial: 'clapboard', wallColor: '#cdc3a8', trimColor: '#f3eddc', roofColor: '#4b4541', roofMaterial: 'asphalt-shingle', windowStyle: 'double-hung-2over2' }, T = Object.assign({}, C, { wallMaterial: 'half-timber' });
    // (a harbor wall: tall windows with French doors among them onto the porch, sash windows above)
    const harbor = (len, doors, n, high = 0) => { const o = []; let id = 0; const up = Math.round(len / 2.1); for (let i = 0; i < n; i++) { const x = +(len * (i + 0.5) / n).toFixed(2); o.push(i < high ? { id: 'h' + id++, kind: 'window', x, z: 2.35, w: 1.2, h: 0.5 } : doors.includes(i) ? { id: 'h' + id++, kind: 'door', door: 'double-glass', x, z: 1.15, w: 1.8, h: 2.3 } : { id: 'h' + id++, kind: 'window', x, z: 1.45, w: 1.7, h: 1.8 }); } for (let i = 0; i < up; i++) o.push({ id: 'h' + id++, kind: 'window', x: +(len * (i + 0.5) / up).toFixed(2), z: 5.5, w: 0.95, h: 1.55 }); return o; };
    const P = { on: '', floors: 1, floorHeight: 2.9, roof: 'shed', structure: 'porch', postColor: '#f3eddc', ...C, facadeRules: [] };
    const gab = (id, a, b, y, h = 1.6, mat = T, y1 = 10.35) => ({ id, name: 'Gable', on: id[0] === 'w' ? 'wing' : 'main', footprint: rect(a, y, b, y1), floors: 1, floorHeight: h, roof: 'gable', ...mat, facadeRules: [{ side: 1, windows: false }, { side: 3, windows: false }, ...(b - a < 4 ? [{ side: 2, openings: [{ id: 'w', kind: 'window', x: (b - a) / 2, z: h / 2 + 0.05, w: Math.min(1, b - a - 0.8), h: h - 0.45 }] }] : [])] });
    const inside = [
        {"id": "z1", "floor": 0, "name": "Dining room", "place": "seafood", "rect": [-30, 0.2, -9, 10], "seed": 1},
        {"id": "z2", "floor": 0, "name": "Members' bar", "place": "upscale-bar", "rect": [-9, 0.2, 6.8, 10], "seed": 2},
        {"id": "z3", "floor": 0, "name": "Launch office", "place": "launch-office", "rect": [6.8, 0.2, 14.8, 10], "seed": 3},
        {"id": "z4", "floor": 0, "name": "Men's locker room", "place": "club-lockers", "rect": [14.8, 0.2, 30, 10], "seed": 4, "only": ["locker lounge", "locker bays", "grooming counter", "shower room", "shoe service", "sauna"]},
        {"id": "z5", "floor": 0, "name": "Lobby", "place": "yacht-lobby", "rect": [-30, -18, -12, -11], "seed": 1, "sure": ["half model gallery"], "only": ["welcome desk", "grand lobby", "half model gallery", "trophy hall", "fireside lounge", "coat check", "office"]},
        {"id": "z6", "floor": 0, "name": "Women's locker room", "place": "club-lockers", "rect": [-9.6, -11, 6.1, -2.7], "seed": 6, "only": ["locker lounge", "locker bays", "grooming counter", "shower room", "shoe service", "sauna"]},
        {"id": "z7", "floor": 0, "name": "Sailing school", "place": "sailing-school", "rect": [6.1, -11, 20.1, -2.7], "seed": 7},
        {"id": "z8", "floor": 0, "name": "Club store", "place": "ship-store", "rect": [20.1, -11, 30, -2.7], "seed": 8},
        {"id": "z9", "floor": 0, "name": "Sail room", "place": "sail-room", "rect": [-30, -11, -22.6, -2.7], "seed": 9},
        {"id": "h1", "floor": 0, "hall": true, "name": "Gallery hall", "rect": [-30, -2.7, 30, 0.2], "seed": 1},
        {"id": "h2", "floor": 0, "hall": true, "name": "Stair hall", "rect": [-22.6, -11, -12.8, -2.7], "seed": 2},
        {"id": "z10", "floor": 0, "name": "Women’s restroom", "place": null, "own": true, "rect": [-12.8, -11, -9.6, -6.85], "seed": 3, "areas": [{"id": "a1", "type": "restroom", "rect": [-12.8, -11, -9.6, -6.85]}]},
        {"id": "z11", "floor": 0, "name": "Men’s restroom", "place": null, "own": true, "rect": [-12.8, -6.85, -9.6, -2.7], "seed": 4, "areas": [{"id": "a1", "type": "restroom", "rect": [-12.8, -6.85, -9.6, -2.7]}]},
        {"id": "h3", "floor": 1, "name": "Gallery hall", "rect": [-30, -2.7, 30, 0.2], "seed": 7, "hall": true},
        {"id": "h4", "floor": 1, "name": "Landing", "rect": [-22.6, -11, -12.8, -2.7], "seed": 8, "hall": true},
        {"id": "z12", "floor": 1, "name": "Ballroom", "rect": [-30, 0.2, 6.2, 10], "seed": 9, "place": "ballroom"},
        {"id": "z13", "floor": 1, "name": "Grill room", "rect": [6.2, 0.2, 30, 10], "seed": 10, "place": "bistro"},
        {"id": "z14", "floor": 1, "name": "Members' lounge", "rect": [-30, -18, -12, -11], "seed": 11, "place": "yacht-lobby", "only": ["fireside lounge", "chart room"], "sure": ["chart room"]},
        {"id": "z15", "floor": 1, "name": "Women’s restroom", "place": null, "own": true, "rect": [-12.8, -11, -9.6, -6.85], "seed": 5, "areas": [{"id": "a1", "type": "restroom", "rect": [-12.8, -11, -9.6, -6.85]}]},
        {"id": "z16", "floor": 1, "name": "Men’s restroom", "place": null, "own": true, "rect": [-12.8, -6.85, -9.6, -2.7], "seed": 6, "areas": [{"id": "a1", "type": "restroom", "rect": [-12.8, -6.85, -9.6, -2.7]}]},
        {"id": "z17", "floor": 1, "name": "Banquet room", "rect": [-9.6, -11, 12.3, -2.7], "seed": 14, "place": "ballroom"},
        {"id": "z18", "floor": 1, "name": "Library and card room", "rect": [12.3, -11, 30, -2.7], "seed": 15, "place": "club-lobby", "only": ["fireside lounge", "club library", "card room"], "sure": ["card room"]},
        {"id": "s1", "floor": 0, "to": 1, "shaft": "grand", "name": "Grand staircase", "rect": [-22.4, -9.05, -17.5, -4.65], "face": "s", "seed": 1},
        {"id": "s2", "floor": 0, "to": 1, "shaft": "lift", "name": "Elevator", "rect": [-14.88, -8.27, -12.8, -5.43], "face": "w", "seed": 2},
        {"id": "s3", "floor": 0, "to": 1, "shaft": "stairwell", "name": "Stairwell", "rect": [24.33, -2.7, 29.83, 0.2], "face": "w", "seed": 3},
        {"id": "s4", "floor": 0, "to": 1, "shaft": "service", "name": "Service elevator", "rect": [-29.83, -2.7, -26.78, 0.2], "face": "e", "seed": 4},
    ];
    return Object.assign({
      name: 'Yacht club', buildingType: 'yacht-club', floors: 2, floorHeight: 3.6, frontSide: 0, ...C, footprint: rect(-4, -11, 30, 10), roof: 'gable', features: ['chimney'], shutters: 'louvered', shutterColor: '#33302c', facadeRules: [{ side: 2, openings: harbor(34, [6, 10], 13, 6) }], parking: false,
      sections: [
        { id: 'wing', name: 'Wing', on: '', footprint: [[-30, -18], [-12, -18], [-12, -11], [-4, -11], [-4, 10], [-30, 10]], floors: 2, floorHeight: 3.6, roof: 'hip', ...C, facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }, { side: 4, openings: harbor(26, [3, 7], 10) }], features: ['portico'] },
        gab('g1', 16, 26, 0, 2.2), gab('g2', 0, 6.5, 3, 1.9),
        gab('d1', 26.9, 29.3, 4, 1.9, C, 8.6), gab('d2', 9.8, 12.2, 4, 1.9, C, 8.6),
        gab('w1', -11, -8, 4, 1.5, C, 10.25), gab('w2', -18, -15, 4, 1.5, C, 10.25), gab('w3', -25, -22, 4, 1.5, C, 10.25),
        { id: 'porch', name: 'Harbor porch', ...P, footprint: rect(-26, 10, 27, 15), stepsAt: [[2, 0.32]] },
        { id: 'pav', name: 'Porch pavilion', ...P, roof: 'pyramid', footprint: oct(28.5, 13.2, 5.6) },
      ],
    }, { id: 'd-yacht-club', insideStyle: 'navy', inside });
  };

  // A high school, made small to stand on a lot with its fields and its parking: brick, its middle a curved front of
  // glass, two floors along one hall, the auditorium and the gym at the back as high as both. Every room in it laid out
  // (js/inside.js); the ground round it js/school-lot.js.
  const smallSchool = () => {
    const X = -27, Y = -12.8, at = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => +v.toFixed(2)), FH = 3.9; let id = 0;
    // (z: the middle of it over its floor's; both floors alike where up is not said)
    const w = (x, wide, z = 1.83, h = 2.55, up) => (up == null ? [0, 1] : [up]).map((k) => ({ id: 's' + ++id, kind: 'window', x: +x.toFixed(2), z: +(z + k * FH).toFixed(2), w: +wide.toFixed(2), h })), d = (door, x, wide, h = 2.3) => ({ id: 's' + ++id, kind: 'door', door, x, z: h / 2, w: wide, h });
    const front = [[0, 0], [8, 0], [11, -1.75], [14, -2.9], [27, -2.9], [30, -2.4], [33, -1.65], [36, -0.7], [38, 0], [54, 0], [54, 28.5], [0, 28.5]], len = (i) => Math.hypot(front[i + 1][0] - front[i][0], front[i + 1][1] - front[i][1]), bay = (i) => ({ side: i, openings: w(len(i) / 2, len(i) - 0.4) }), high = (x) => w(54 - x, 3, 6.2, 1.5, 0)[0];
    const Z = (zid, floor, name, place, rect, more = {}) => ({ id: zid, floor, name, place, rect: at(rect), seed: +zid.slice(1), ...more, ...(more.areas ? { areas: more.areas.map(([type, r], i) => ({ id: 'a' + (i + 1), type, rect: at(r) })) } : {}) });
    const hall = (zid, floor, name, rect) => ({ id: zid, floor, hall: true, name, rect: at(rect), seed: +zid.slice(1) }), rest = (zid, floor, name, rect) => Z(zid, floor, name, null, rect, { own: true, areas: [['restroom', rect]] }), stair = (zid, shaft, name, rect) => ({ id: zid, floor: -1, to: 1, shaft, name, rect: at(rect), face: 'n', seed: +zid.slice(1) });
    const inside = [
      hall('h1', 0, 'Main hall', [0, 9, 54, 12.5]), hall('h2', 0, 'Band hall', [21.6, 12.5, 23.6, 17.2]), hall('h3', 1, 'Upstairs hall', [0, 9, 54, 12.5]), hall('h4', 1, 'Science hall', [17, 12.5, 19.5, 28.5]),
      Z('z1', 0, 'Lobby', 'school-lobby', [14, -2.9, 24, 9], { face: 's', at: 0.5 }),
      Z('z2', 0, 'Main office', 'school-office', [6, 0, 14, 9], { bow: ['s'], at: 0.62, areas: [['school front desk', [9, 0, 14, 9]], ["principal's office", [6, 4.5, 9, 9]], ["nurse's office", [6, 0, 9, 4.5]]] }),
      Z('z3', 0, 'Cafeteria', 'school-cafeteria', [24, 0, 50.8, 9], { bow: ['s'], at: 0.2, areas: [['lunch tables', [24, 0, 34.5, 9]], ['serving line', [34.5, 0, 38.5, 9]], ['kitchen', [38.5, 0, 50.8, 9]]] }),
      Z('z4', 0, 'Auditorium', 'auditorium', [0, 12.5, 17, 28.5], { tall: 2, at: 0.8, areas: [['auditorium seating', [5, 12.5, 17, 28.5]], ['school stage', [0, 12.5, 5, 28.5]]] }),
      rest('z5', 0, 'Girls’ restroom', [17, 12.5, 19.3, 17.2]), rest('z6', 0, 'Boys’ restroom', [19.3, 12.5, 21.6, 17.2]),
      Z('z7', 0, 'Band room', 'band-room', [17, 17.2, 23.6, 28.5]), Z('z8', 0, 'Girls’ locker room', 'gym-lockers', [23.6, 12.5, 29, 20.5]), Z('z9', 0, 'Boys’ locker room', 'gym-lockers', [23.6, 20.5, 29, 28.5], { face: 'e' }),
      Z('z10', 0, 'Gym', 'gym', [29, 12.5, 54, 28.5], { tall: 2 }),
      Z('z11', 1, 'Classroom', 'classroom', [6, 0, 14, 9], { bow: ['s'] }), Z('z12', 1, 'Library', 'school-library', [14, -2.9, 27, 9]), Z('z13', 1, 'Classroom', 'classroom', [27, 0, 36, 9], { bow: ['s'] }), Z('z14', 1, 'Classroom', 'classroom', [36, 0, 45, 9], { bow: ['s'] }),
      rest('z15', 1, 'Girls’ restroom', [45, 0, 47.9, 9]), rest('z16', 1, 'Boys’ restroom', [47.9, 0, 50.8, 9]),
      Z('z17', 1, 'Science lab', 'science-lab', [19.5, 12.5, 29, 20.5]), Z('z18', 1, 'Art room', 'art-room', [19.5, 20.5, 29, 28.5]),
      // (under the ground floor)
      hall('h11', -1, 'Basement hall', [0, 9, 54, 12.5]), Z('z31', -1, 'Maker space', 'maker-space', [36, 0, 50.8, 9]), Z('z32', -1, 'Server room', 'server-room', [6, 1, 12, 9]), Z('z33', -1, 'Utility room', 'mechanical-room', [12, 0, 22, 9]), Z('z34', -1, 'Old desks', 'basement-storage', [22, 0, 36, 9]),
      Z('z35', -1, 'Costumes and props', 'basement-storage', [17, 12.5, 29, 20.5]),
      stair('s1', 'stairwell', 'Stairs', [0.1, 3.4, 2.95, 9]), stair('s2', 'lift', 'Elevator', [3.05, 6.85, 5.95, 9]), stair('s3', 'stairwell', 'Stairs', [51, 3.4, 53.9, 9]),
    ];
    return Object.assign({}, base, {
      id: 'd-high-school-small', name: 'High school (small)', buildingType: 'civic-school', footprint: front.map(([x, y]) => [x + X, +(y + Y).toFixed(2)]), frontSide: 3, floors: 2, floorHeight: FH, roof: 'parapet', parking: false, grounds: 'campus',
      wallMaterial: 'brick', wallColor: '#b8765c', trimColor: '#e9e5da', windowStyle: 'ribbon', features: ['ac-units'], insideStyle: 'maple',
      facadeRules: [
        { side: 0, windows: false }, bay(1), bay(2), bay(4), bay(5), bay(6), bay(7),
        { side: 3, openings: [d('double-glass', 5, 1.8), ...w(2.05, 3.3), ...w(8, 3.3), ...w(5, 1.8, 1.83, 2.55, 1), ...w(11.4, 2.4)] },
        // (the kitchen's windows high in its wall, the classroom's over them, the restrooms' small)
        { side: 8, openings: [...w(3, 1.6, 2.3, 0.7, 0), ...w(7, 1.6, 2.3, 0.7, 0), ...w(10.6, 1.6, 2.3, 0.7, 0), ...w(1.9, 2.6, 1.83, 2.55, 1), ...w(5, 2.6, 1.83, 2.55, 1), ...w(8.4, 0.8, 2.5, 0.6, 1), ...w(11.3, 0.8, 2.5, 0.6, 1)] },
        { side: 9, openings: [d('double-glass', 10.75, 1.8), ...w(10.75, 1.8, 1.7, 1.6, 1), ...[17, 22, 26].map((y) => w(y, 2.6, 6.2, 1.5, 0)[0])] },
        { side: 10, openings: [...[32.5, 37, 41.5, 46, 50.5].map(high), d('metal', 22.2, 1.0, 2.15), d('metal', 40, 1.0, 2.15), ...w(33.7, 3, 1.95, 1.3, 0), ...w(35.75, 1.4, 1.83, 1.9, 1), ...w(31.9, 3.6, 1.83, 1.9, 1), ...w(27.4, 3.6, 1.83, 1.9, 1)] },
        { side: 11, openings: [d('double-glass', 17.75, 1.8), ...w(17.75, 1.8, 1.7, 1.6, 1)] },
      ],
      inside,
    });
  };

  // A museum in the middle of an old port, half the size of the one it is after: a granite hall of the founders on its
  // left, a pair of brick gables on its right, a hall roofed in glass between them, the galleries at the back and
  // upstairs. Every room in it laid out (js/inside.js); its banners and its glass roof: js/museum-3d.js.
  const museum = () => {
    const X = -29, Y = -23, at = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => +v.toFixed(2)), poly = (l) => l.map(([x, y]) => [x + X, y + Y]), FH = 4.5; let id = 0;
    const w = (x, wide, z = 2.1, h = 2.6, up) => (up == null ? [0, 1] : [up]).map((k) => ({ id: 'm' + ++id, kind: 'window', x: +x.toFixed(2), z: +(z + k * FH).toFixed(2), w: wide, h })), d = (door, x, wide, h = 2.4) => ({ id: 'm' + ++id, kind: 'door', door, x, z: h / 2, w: wide, h }), row = (l, ...a) => l.flatMap((x) => w(x, ...a)), blank = (...l) => l.map((side) => ({ side, windows: false }));
    const Z = (zid, floor, name, place, rect, more = {}) => ({ id: zid, floor, name, place, rect: at(rect), seed: +zid.slice(1), ...more, ...(more.areas ? { areas: more.areas.map(([type, r], i) => ({ id: 'a' + (i + 1), type, rect: at(r) })) } : {}) });
    const hall = (zid, floor, name, rect) => ({ id: zid, floor, hall: true, name, rect: at(rect), seed: +zid.slice(1) }), own = (zid, floor, name, type, rect, more) => Z(zid, floor, name, null, rect, { own: true, areas: [[type, rect]], ...more }), shaft = (zid, kind, name, rect, face, floor = 0) => ({ id: zid, floor, to: 1, shaft: kind, name, rect: at(rect), face, seed: +zid.slice(1) });
    const inside = [
      hall('h1', 0, 'Long hall', [0, 28, 58, 31.5]), hall('h2', 0, 'West hall', [16.5, 16, 20, 28]), hall('h3', 0, 'East hall', [38, 0, 41.5, 28]), hall('h4', 1, 'Upper long hall', [0, 28, 58, 31.5]), hall('h5', 1, 'Upper west hall', [16.5, 16, 20, 28]), hall('h6', 1, 'Upper east hall', [38, 0, 41.5, 28]),
      Z('z1', 0, 'Atrium', 'museum-lobby', [20, 3, 38, 28], { face: 's', at: 0.5, tall: 2, areas: [['museum admissions', [20, 3, 38, 11]], ['great hall', [20, 11, 38, 28]]] }),
      Z('z2', 0, 'Founders’ Hall', 'ballroom', [0, 0, 20, 16], { face: 'n', at: 0.91 }),
      own('z3', 0, 'Catering kitchen', 'kitchen', [0, 16, 10.4, 21.5], { face: 's' }), own('z4', 0, 'Storage', 'storage', [10.4, 18.95, 16.5, 21.5], { face: 'e' }),
      Z('z5', 0, 'Art studio', 'art-room', [0, 21.5, 16.5, 28], { face: 'n' }),
      Z('z6', 0, 'Museum shop', 'gift-shop', [41.5, 0, 58, 9], { face: 'w' }), Z('z7', 0, 'Museum café', 'bakery', [41.5, 9, 58, 19.5], { face: 'w', at: 0.5, areas: [['bakery tables', [41.5, 9, 49, 15.2]], ['bakery tables', [41.5, 15.2, 48.6, 19.5]], ['bread counter', [49, 9, 52.6, 15.2]], ['coffee counter', [48.6, 15.2, 52.6, 19.5]], ['bakehouse', [52.6, 9, 58, 16.2]], ['storage', [52.6, 16.2, 58, 19.5]]] }),
      own('z8', 0, 'Women’s restroom', 'restroom', [41.5, 19.5, 48.9, 22.7]), own('z9', 0, 'Men’s restroom', 'restroom', [41.5, 22.7, 48.9, 25.85]), own('z10', 0, 'Utility room', 'utility', [41.5, 25.85, 45.95, 28], { face: 'w' }),
      Z('z11', 0, 'Conservation lab', 'conservation-lab', [48.9, 19.5, 55.05, 28], { face: 'n' }),
      Z('z12', 0, 'Whaling', 'exhibit-whaling', [0, 31.5, 25, 46], { face: 's', at: 0.5, areas: [['exhibit entrance', [8.5, 31.5, 16.5, 36.5]], ['whale hunt', [8.5, 36.5, 25, 46]], ['scrimshaw room', [16.5, 31.5, 25, 36.5]], ['life aboard', [0, 31.5, 8.5, 38.7]], ['try-works deck', [0, 38.7, 8.5, 46]]] }),
      Z('z13', 0, 'Collections and loading', 'museum-collections', [25, 31.5, 37, 46], { face: 's' }),
      Z('z14', 1, 'The Golden Age of Jazz', 'exhibit-jazz', [0, 0, 20, 16], { face: 'n', at: 0.91, areas: [['exhibit entrance', [13, 11.5, 20, 16]], ['bandstand', [0, 7.5, 13, 16]], ['jazz club', [0, 0, 12, 7.5]], ['listening room', [12, 0, 20, 7.5]], ['poster gallery', [13, 7.5, 20, 11.5]]] }),
      Z('z15', 1, 'The History of Photography', 'exhibit-photography', [41.5, 0, 58, 19.5], { face: 'w', at: 0.49, areas: [['exhibit entrance', [41.5, 6.5, 47, 12.5]], ['camera timeline room', [47, 6.5, 58, 12.5]], ['portrait studio', [41.5, 12.5, 58, 19.5]], ['moving pictures', [48.5, 0, 58, 6.5]], ['darkroom exhibit', [41.5, 0, 48.5, 6.5]]] }),
      Z('z16', 1, 'Erasmus Tillby Crowe', 'exhibit-painter', [0, 31.5, 25, 46], { face: 's', at: 0.14, areas: [['exhibit entrance', [0, 31.5, 7, 36.5]], ['harbor paintings', [0, 36.5, 15, 46]], ['storm paintings', [15, 36.5, 25, 46]], ["painter's studio", [7, 31.5, 16, 36.5]], ['boat and colors', [16, 31.5, 25, 36.5]]] }),
      Z('z17', 1, 'Archive', 'museum-collections', [0, 16, 10.4, 28], { face: 'n', only: ['archive shelves', 'picture racks'] }), Z('z18', 1, 'Lecture room', 'classroom', [10.4, 18.95, 16.5, 28], { face: 'e' }),
      own('z23', 0, 'Storage', 'storage', [55.1, 19.5, 58, 21.9], { face: 'w' }), own('z24', 1, 'Storage', 'storage', [55.1, 19.5, 58, 21.9], { face: 'w' }),
      own('z19', 1, 'Women’s restroom', 'restroom', [41.5, 19.5, 48.9, 22.7]), own('z20', 1, 'Men’s restroom', 'restroom', [41.5, 22.7, 48.9, 25.85]), own('z21', 1, 'Utility room', 'utility', [41.5, 25.85, 45.95, 28], { face: 'w' }), Z('z22', 1, 'Print room', 'conservation-lab', [48.9, 19.5, 55.05, 28], { face: 'n' }),
      // (under the ground floor)
      hall('h11', -1, 'Basement long hall', [0, 28, 58, 31.5]), hall('h12', -1, 'Basement west hall', [16.5, 16, 20, 28]),
      Z('z31', -1, 'Things too big to show', 'basement-storage', [0, 31.5, 13, 46], { face: 's', at: 0.7 }), Z('z32', -1, 'Collections store', 'museum-collections', [13, 31.5, 25, 46], { face: 's' }), Z('z33', -1, 'Exhibit workshop', 'exhibit-workshop', [25, 31.5, 37, 46], { face: 's' }),
      Z('z34', -1, 'Old brick vault', 'old-vault', [0, 16, 10.4, 28], { face: 'n' }), Z('z35', -1, 'Trunks and frames', 'basement-storage', [10.45, 18.95, 16.5, 28], { face: 'e' }), Z('z36', -1, 'Mechanical room', 'mechanical-room', [20, 16, 30, 28], { face: 'n' }), Z('z37', -1, 'Stored furniture', 'basement-storage', [30, 16, 38, 28], { face: 'n' }),
      Z('z38', -1, 'Supplies', 'basement-storage', [41.5, 19.5, 45.95, 28], { face: 'n' }), Z('z39', -1, 'Stored exhibits', 'basement-storage', [48.9, 19.5, 55.05, 28], { face: 'n' }),
      shaft('s1', 'stairwell', 'Stairs', [10.45, 16.05, 16.5, 18.9], 'e', -1), shaft('s2', 'lift', 'Elevator', [46.0, 25.9, 48.85, 28], 'n', -1), shaft('s3', 'stairwell', 'Stairs', [55.1, 21.94, 57.95, 28], 'n', -1),
    ];
    const brick = { wallMaterial: 'brick', wallColor: '#a65f4a', trimColor: '#ece6d8', windowStyle: 'double-hung-6over6' }, granite = { wallMaterial: 'stone', wallColor: '#c2bdb0', trimColor: '#e6e1d4', windowStyle: 'arched' };
    const gable = (gid, a, b) => ({ id: gid, name: 'Gable', on: 'main', footprint: poly([[a, 0], [b, 0], [b, 31.5], [a, 31.5]]), floors: 1, floorHeight: 0.7, roof: 'gable', roofMaterial: 'slate', roofColor: '#4c5258', ...brick, facadeRules: blank(0, 1, 2, 3) });
    return Object.assign({}, base, {
      id: 'd-museum', name: 'Salem History and Tradition Museum', buildingType: 'civic-museum', frontSide: 0, floors: 2, floorHeight: FH, roof: 'parapet', parking: true, setback: 8, insideStyle: 'granite', ...brick, features: ['ac-units', 'museum-banners'],
      footprint: poly([[38, 0], [58, 0], [58, 31.5], [0, 31.5], [0, 16], [20, 16], [20, 28], [38, 28]]),
      facadeRules: [
        { side: 0, openings: [d('double-glass', 1.75, 1.8), ...w(1.75, 1.3, 2.1, 2.3, 1), ...row([5.2, 9.6, 14, 18.2], 2.4, 1.9, 2.7, 0), ...row([5.2, 9.6, 14, 18.2], 1.3, 2.1, 2.3, 1)] },
        { side: 1, openings: [...row([2.2, 4.9], 1.5), ...row([11, 17.4], 2.0, 1.9, 2.7, 0), ...row([9.5, 16], 1.3, 2.1, 2.3, 1), d('glass', 14.2, 1.1), ...w(21.4, 1.2, 2.3, 1.6), d('double-glass', 29.75, 1.8), ...w(29.75, 1.8, 2.1, 2.3, 1)] },
        { side: 2, openings: [...row([3, 7.5, 12, 16.5], 1.4, 2.1, 2.3, 0), ...row([3, 7.5, 12, 16.5, 21, 25.5, 30], 1.4, 2.3, 2.1, 1)] },
        { side: 3, openings: [d('double-glass', 1.75, 1.8), ...w(1.75, 1.8, 2.1, 2.3, 1), ...row([5.2, 8.1], 1.8, 2.1, 2.4, 0), ...row([11.5, 14.1], 1.2, 2.9, 0.9, 0), ...row([6, 9.5, 13.5], 1.3, 2.1, 2.3, 1)] },
        ...blank(4, 5, 6, 7),
      ],
      sections: [
        { id: 'founders', name: 'Founders’ Hall', on: '', footprint: poly([[0, 0], [20, 0], [20, 16], [0, 16]]), floors: 2, floorHeight: 4.75, roof: 'hip', roofMaterial: 'slate', roofColor: '#565c60', ...granite, features: ['quoins', 'museum-banners'], facadeRules: [{ side: 0, openings: [...row([2, 6, 14, 18], 1.7, 2.2, 3.0), d('double-wood', 10, 1.9, 2.7), ...w(10, 1.7, 2.2, 3.0, 1)] }, { side: 3, openings: row([2.6, 6.2, 9.8, 13.4], 1.7, 2.2, 3.0) }, ...blank(1, 2)] },
        { id: 'atrium', name: 'Atrium', on: '', footprint: poly([[20, 3], [38, 3], [38, 28], [20, 28]]), floors: 2, floorHeight: FH, roof: 'flat', ...granite, windowStyle: 'curtain-wall', features: ['museum-front', 'glass-vault'], facadeRules: [{ side: 0, openings: [...row([3, 6.05, 11.95, 15], 2.7, 2.0, 3.6, 0), d('double-glass', 9, 2.6, 2.6), ...row([3, 6.05, 11.95, 15], 2.7, 2.2, 3.2, 1), ...w(9, 2.9, 2.2, 3.2, 1)] }, ...blank(1, 2, 3)] },
        { id: 'galleries', name: 'Galleries', on: '', footprint: poly([[25, 31.5], [25, 46], [0, 46], [0, 31.5]]), floors: 2, floorHeight: FH, roof: 'parapet', ...brick, features: ['ac-units'], facadeRules: [...blank(0, 3), { side: 1, openings: [...row([5, 12.5, 20], 1.2, 3.1, 1.2)] }, { side: 2, openings: [...row([4, 11], 1.2, 3.1, 1.2)] }] },
        gable('g1', 38, 48), gable('g2', 48, 58),
        { id: 'loading', name: 'Loading', on: '', footprint: poly([[25, 31.5], [37, 31.5], [37, 46], [25, 46]]), floors: 1, floorHeight: FH, roof: 'flat', ...brick, facadeRules: [...blank(0, 3), { side: 1, openings: [...row([4, 8], 1.2, 3.1, 1.2, 0)] }, { side: 2, openings: [d('rollup', 4, 3.2, 3.2), d('metal', 8.4, 1.0, 2.15)] }] },
      ],
      inside,
    });
  };

  // A town hall in three sizes, the same plan drawn to each (TOWN below): the lobby in the middle of the front, the clerk
  // and the tax collector to the sides of it, one hall across, the council chamber behind, the mayor and the offices
  // upstairs; under it the shelter, the old lockup and the stores. Its porch, its name, its clock and what stands on
  // its lawn: js/townhall-3d.js; its grounds: js/town-carve.js.
  const TOWN = {
    small: { W: 24.6, F: 7.4, B: 8, lobby: [8.6, 16], back: 11, rest: 2.2, stairs: 1, look: { insideStyle: 'ranger', wallMaterial: 'clapboard', wallColor: '#f2efe6', trimColor: '#ffffff', roofColor: '#3f4a47', windowStyle: 'double-hung-6over6' } },
    medium: { W: 30, F: 7.8, B: 9, lobby: [10.2, 19.8], back: 13, rest: 2.3, stairs: 2, look: { insideStyle: 'burgundy', wallMaterial: 'brick', wallColor: '#96503f', trimColor: '#efe9da', roofColor: '#4b5054', windowStyle: 'double-hung-6over6' } },
    large: { W: 36, F: 8.2, B: 10, lobby: [13, 23], back: 16, rest: 2.3, stairs: 2, split: { up: 9.6, low: 10 }, look: { insideStyle: 'bluegold', wallMaterial: 'stone', wallColor: '#cfc8b6', trimColor: '#e9e4d6', roofColor: '#4f6f62', windowStyle: 'double-hung-2over2' } },
  };
  const townHall = (size) => {
    const T = TOWN[size], { W, F, B, back } = T, [la, lb] = T.lobby, H = 2.8, y0 = F + H, D = +(y0 + B).toFixed(2), X = -W / 2, Y = -D / 2, FH = 4.2, r2 = (v) => +v.toFixed(2), at = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map(r2); let id = 0, zn = 0;
    const list = [], hall = (zid, floor, name, rect) => list.push({ id: zid, floor, hall: true, name, rect: at(rect), seed: +zid.slice(1) }), shaft = (zid, kind, name, rect, face) => list.push({ id: zid, floor: -1, to: 1, shaft: kind, name, rect: at(rect), face, seed: +zid.slice(1) });
    // (a room's door where the stairs at the ends of the hall leave the wall free)
    const free = [T.stairs > 0 ? 6.5 : 0.7, T.stairs > 1 ? W - 6.5 : W - 0.7], rooms = [], Z = (floor, name, place, rect, more = {}) => {
      zn++; const face = more.face || (rect[1] < F ? 'n' : 's'), a = Math.max(rect[0] + 0.75, free[0]), c = Math.min(rect[2] - 0.75, free[1]), m = (rect[0] + rect[2]) / 2, t = face === 'n' || face === 's' ? { at: r2(((m < a ? a : m > c ? c : m) - rect[0]) / (rect[2] - rect[0])) } : {};
      const q = { id: 'z' + zn, floor, name, place, rect: at(rect), seed: zn, face, ...t, ...more, ...(more.own ? { areas: [{ id: 'a1', type: 'restroom', rect: at(rect) }] } : {}) }; list.push(q); rooms.push({ floor, rect, rest: !!more.own, place });
    };
    const hr = back + 2, lift = [hr + 0.05, y0 + 0.1, hr + 2.15, y0 + 2.95], ra = r2(hr + 2.2), rb = r2(ra + T.rest), rc = r2(rb + T.rest), rd = y0 + 4, right = [rc, y0, W, D], behind = [hr, rd, rc, D];
    for (const [k, n] of [[0, 'Main hall'], [1, 'Upstairs hall'], [-1, 'Basement hall']]) { hall('h' + (k < 0 ? 11 : 1 + k * 2), k, n, [0, F, W, y0]); hall('h' + (k < 0 ? 12 : 2 + k * 2), k, ['Basement rear hall', 'Rear hall', 'Upstairs rear hall'][k + 1], [back, y0, hr, D]); }
    const two = (floor, a, c, at2) => (at2 ? (Z(floor, a[0], a[1], [0, y0, at2, D]), Z(floor, c[0], c[1], [at2, y0, back, D])) : Z(floor, a[0], a[1], [0, y0, back, D])), wc = (floor) => { Z(floor, 'Women’s restroom', null, [ra, y0, rb, rd], { own: true, face: 's' }); Z(floor, 'Men’s restroom', null, [rb, y0, rc, rd], { own: true, face: 's' }); };
    Z(0, 'Lobby', 'town-lobby', [la, 0, lb, F], { at: 0.5 }); Z(0, 'Town clerk', 'town-clerk', [0, 0, la, F]); Z(0, 'Tax collector', 'tax-collector', [lb, 0, W, F]);
    two(0, ['Council chamber', 'council-chamber']); wc(0); Z(0, 'Town records', 'town-records', behind, { face: 'w' }); Z(0, 'Permits', 'permit-office', right);
    Z(1, 'Mayor’s office', 'mayors-office', [0, 0, la, F]); Z(1, 'Meeting room', 'town-meeting-room', [la, 0, lb, F]); Z(1, 'Assessor', 'town-offices', [lb, 0, W, F]);
    two(1, ['Historical society', 'historical-society'], ['Hearing room', 'hearing-room'], T.split && T.split.up); wc(1); Z(1, 'Break room', 'town-break-room', behind, { face: 'w' }); Z(1, 'Planning', 'town-offices', right);
    // (under the ground floor)
    Z(-1, 'Fallout shelter', 'fallout-shelter', [0, 0, la, F]); Z(-1, 'Holiday decorations', 'holiday-storage', [la, 0, lb, F]); Z(-1, 'Mechanical room', 'mechanical-room', [lb, 0, W, F]);
    if (T.split) { Z(-1, 'Old lockup', 'old-cells', [0, y0, T.split.low, D]); Z(-1, 'Voting machines', 'voting-storage', [T.split.low, y0, back, D]); Z(-1, 'Trunks and frames', 'basement-storage', behind, { face: 'w' }); } else { Z(-1, 'Old lockup', 'old-cells', [0, y0, back, D]); Z(-1, 'Voting machines', 'voting-storage', behind, { face: 'w' }); }
    Z(-1, 'Supplies', 'basement-storage', [ra, y0, rc, rd], { face: 's' }); Z(-1, 'Old town records', 'basement-storage', right);
    shaft('s1', 'stairwell', 'Stairs', [0.1, F, 5.88, y0], 'e'); shaft('s2', 'lift', 'Elevator', lift, 'w'); if (T.stairs > 1) shaft('s3', 'stairwell', 'Stairs', [W - 5.88, F, W - 0.1, y0], 'w');
    // ---- the windows: so many to each room's stretch of an outside wall, a door in the middle of the front and one at the
    // end of the rear hall
    const win = (x, z, w, h) => ({ id: 't' + ++id, kind: 'window', x: r2(x), z: r2(z), w, h }), door = (kind, x, w, h) => ({ id: 't' + ++id, kind: 'door', door: kind, x: r2(x), z: h / 2, w, h });
    const wall = (side, len, on, span) => [0, 1].flatMap((k) => rooms.filter((q) => q.floor === k && !q.rest && on(q.rect)).flatMap((q) => { const [a, c] = span(q.rect), n = Math.max(1, Math.round((c - a) / 3)), out = []; for (let i = 0; i < n; i++) { const x = a + ((c - a) * (i + 0.5)) / n; if (side === 0 && !k && q.place === 'town-lobby' && Math.abs(x - W / 2) < 1.8) continue; out.push(win(x, k * FH + 2.05, 1.3, 2.2)); } return out; }));
    return Object.assign({}, base, {
      id: 'd-town-hall-' + size, name: `Town hall (${size})`, buildingType: 'civic-town-hall', footprint: rect(X, r2(Y), W / 2, r2(D / 2)), floors: 2, floorHeight: FH, roof: 'hip', parking: false, grounds: 'townhall', ...T.look, features: ['town-front', 'town-clock', 'quoins'],
      facadeRules: [
        { side: 0, openings: [door('double-wood', W / 2, 2, 2.6), ...wall(0, W, (r) => r[1] === 0, (r) => [r[0], r[2]])] },
        { side: 1, openings: wall(1, D, (r) => r[2] === W, (r) => [r[1], r[3]]) },
        { side: 2, openings: [door('metal', W - (back + 1), 1.1, 2.2), win(W - (back + 1), FH + 2.05, 1.1, 2.2), ...wall(2, W, (r) => r[3] === D, (r) => [W - r[2], W - r[0]])] },
        { side: 3, openings: wall(3, D, (r) => r[0] === 0, (r) => [D - r[3], D - r[1]]) },
      ],
      inside: list,
    });
  };

  // A police station of a town, two floors along one hall: the lobby behind a front of glass, booking and the cells at
  // the back by the closed bay prisoners are driven into. Every room in it laid out (js/inside.js); its sign, shield,
  // flagpole and mast: js/police-3d.js.
  const policeStation = () => {
    const X = -25, Y = -11, at = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => +v.toFixed(2)), poly = (l) => l.map(([x, y]) => [x + X, y + Y]), FH = 4; let id = 0;
    const w = (x, wide, z = 1.95, h = 1.9, up) => (up == null ? [0, 1] : [up]).map((k) => ({ id: 'p' + ++id, kind: 'window', x: +x.toFixed(2), z: +(z + k * FH).toFixed(2), w: wide, h })), d = (door, x, wide, h = 2.4) => ({ id: 'p' + ++id, kind: 'door', door, x, z: h / 2, w: wide, h }), row = (l, ...a) => l.flatMap((x) => w(x, ...a));
    const Z = (zid, floor, name, place, rect, more = {}) => ({ id: zid, floor, name, place, rect: at(rect), seed: +zid.slice(1), ...more, ...(more.areas ? { areas: more.areas.map(([type, r], i) => ({ id: 'a' + (i + 1), type, rect: at(r) })) } : {}) });
    const hall = (zid, floor, name, rect) => ({ id: zid, floor, hall: true, name, rect: at(rect), seed: +zid.slice(1) }), rest = (zid, floor, name, rect, face) => Z(zid, floor, name, null, rect, { own: true, face, areas: [['restroom', rect]] }), shaft = (zid, kind, name, rect, face, floor = 0) => ({ id: zid, floor, to: 1, shaft: kind, name, rect: at(rect), face, seed: +zid.slice(1) });
    const inside = [
      hall('h1', 0, 'Main hall', [0, 8.2, 40, 11]), hall('h2', 0, 'Rear hall', [12, 11, 14, 22]), hall('h3', 0, 'Public hall', [9, 6.3, 13.4, 8.0]), hall('h4', 1, 'Upstairs hall', [0, 8.2, 40, 11]), hall('h5', 1, 'Upstairs rear hall', [12, 11, 14, 22]),
      Z('z1', 0, 'Lobby', 'police-lobby', [13.4, 0, 23.4, 8.2], { face: 's', at: 0.5 }),
      Z('z2', 0, 'Community room', 'community-room', [0, 0, 9, 8.2], { face: 'e' }),
      rest('z3', 0, 'Women’s restroom', [9, 0, 11.2, 6.3], 'n'), rest('z4', 0, 'Men’s restroom', [11.2, 0, 13.4, 6.3], 'n'),
      Z('z5', 0, 'Dispatch', 'dispatch-center', [23.4, 0, 31, 8.2], { face: 'n' }), Z('z6', 0, 'Records', 'police-records', [31, 0, 40, 8.2], { face: 'n' }),
      Z('z7', 0, 'Patrol room', 'patrol-room', [0, 11, 8.6, 22], { face: 's', at: 0.8, areas: [['briefing floor', [0, 15.2, 8.6, 22]], ['report writing', [0, 11, 8.6, 15.2]]] }),
      Z('z8', 0, 'Armory', 'armory', [8.6, 11, 12, 16.5], { face: 'e', at: 0.76 }), Z('z9', 0, 'Gear room', 'patrol-gear', [8.6, 16.5, 12, 22], { face: 'e' }),
      Z('z10', 0, 'Interview room 1', 'interview-room', [16.2, 11, 19.2, 15], { face: 's' }), Z('z11', 0, 'Interview room 2', 'interview-room', [19.2, 11, 22.2, 15], { face: 's' }),
      Z('z12', 0, 'Evidence', 'evidence-room', [14, 15, 22.2, 22], { face: 'w', at: 0.24, areas: [['evidence intake', [14, 15, 22.2, 18.4]], ['evidence store', [14, 18.4, 22.2, 22]]] }),
      Z('z13', 0, 'Booking and cells', 'custody', [22.2, 11, 40, 22], { face: 's', at: 0.59, areas: [['holding cells', [22.2, 11, 30.6, 22]], ['booking', [30.6, 11, 40, 22]]] }),
      Z('z14', 0, 'Vehicle bay', 'sally-port', [40, 9, 50, 22], { face: 'w', at: 0.45 }),
      Z('z15', 1, 'Detectives', 'detective-bureau', [0, 0, 13.4, 8.2], { face: 'n' }),
      Z('z16', 1, 'Chief’s office', 'chiefs-office', [13.4, 0, 23.4, 8.2], { face: 'n', at: 0.8, areas: [["chief's front office", [19.2, 0, 23.4, 8.2]], ["chief's office", [13.4, 0, 19.2, 8.2]]] }),
      Z('z17', 1, 'Conference room', 'police-conference', [23.4, 0, 31, 8.2], { face: 'n' }), Z('z18', 1, 'Break room', 'police-break', [31, 0, 40, 8.2], { face: 'n', at: 0.17 }),
      Z('z19', 1, 'Fitness room', 'police-gym', [0, 11, 8.6, 22], { face: 's', at: 0.8 }), Z('z20', 1, 'Sergeants’ office', 'sergeants-office', [8.6, 11, 12, 22], { face: 'e' }),
      rest('z21', 1, 'Women’s restroom', [16.2, 11, 19.2, 15], 's'), rest('z22', 1, 'Men’s restroom', [19.2, 11, 22.2, 15], 's'),
      Z('z23', 1, 'Crime lab', 'crime-lab', [14, 15, 22.2, 22], { face: 'w' }),
      Z('z24', 1, 'Men’s lockers', 'police-lockers', [22.2, 11, 31, 22], { face: 's' }), Z('z25', 1, 'Women’s lockers', 'police-lockers', [31, 11, 40, 22], { face: 's', at: 0.25 }),
      // (under the ground floor)
      hall('h11', -1, 'Basement hall', [0, 8.2, 40, 11]), hall('h12', -1, 'Basement rear hall', [12, 11, 14, 22]),
      Z('z31', -1, 'Firing range', 'firing-range', [0, 0, 20, 8.2], { face: 'n', at: 0.9 }), Z('z32', -1, 'Old cases', 'cold-case-store', [20, 0, 30, 8.2], { face: 'n' }), Z('z33', -1, 'Mechanical room', 'mechanical-room', [30, 0, 40, 8.2], { face: 'n', at: 0.24 }),
      Z('z34', -1, 'Storage', 'basement-storage', [0, 11, 12, 22], { face: 'e', at: 0.6 }), Z('z35', -1, 'Supplies', 'basement-storage', [16.2, 11, 22.2, 15], { face: 's' }), Z('z36', -1, 'Old office furniture', 'basement-storage', [14, 15, 22.2, 22], { face: 'w' }),
      Z('z37', -1, 'Old cell block', 'old-cells', [22.2, 11, 32.4, 22], { face: 's' }), Z('z38', -1, 'Found property', 'found-property', [32.4, 11, 40, 22], { face: 's', at: 0.12 }),
      shaft('s1', 'stairwell', 'Stairs', [0.1, 8.2, 5.88, 11], 'e', -1), shaft('s2', 'lift', 'Elevator', [14.05, 11.1, 16.15, 13.95], 'w', -1), shaft('s3', 'stairwell', 'Stairs', [34.12, 8.2, 39.9, 11], 'w', -1),
    ];
    const high = (l, up, wide = 1.1) => row(l, wide, 2.75, 0.7, up);
    return Object.assign({}, base, {
      id: 'd-police-station', name: 'Police station (large)', buildingType: 'civic-police-station', frontSide: 0, floors: 2, floorHeight: FH, roof: 'parapet', parking: false, grounds: 'station', insideStyle: 'bluegold', wallMaterial: 'brick', wallColor: '#9a5a48', trimColor: '#e2dccd', windowStyle: 'double-hung-1over1', features: ['ac-units', 'police-front', 'radio-mast'],
      footprint: poly([[0, 0], [40, 0], [40, 22], [0, 22]]),
      facadeRules: [
        { side: 0, openings: [...row([1.9, 4.5, 7.1], 1.6), ...high([10.1, 12.3], 0, 0.9), ...w(10.6, 1.6, 1.95, 1.9, 1), ...row([15.3, 21.5], 2.9, 1.65, 2.9, 0), d('double-glass', 18.4, 2.2, 2.5), ...row([15.1, 21.7], 2.8, 1.75, 2.7, 1), ...row([25.3, 29.1, 33.2, 37.6], 1.6)] },
        { side: 1, openings: [...row([2.4, 6.1], 1.6), ...high([14, 18.5], 1)] },
        { side: 2, openings: [...high([3, 7, 11.5, 15.5]), ...high([20.2, 23.8], 0), ...row([20.2, 23.8], 1.6, 1.95, 1.9, 1), d('metal', 27, 1.1, 2.2), ...w(27, 1.1, 1.95, 1.6, 1), ...w(29.7, 1.5, 1.95, 1.9, 1), ...row([33.3, 37.5], 1.6)] },
        { side: 3, openings: [...row([2.5, 8.2, 15.9, 19.5], 1.6)] },
      ],
      sections: [{ id: 'bay', name: 'Vehicle bay', on: '', footprint: poly([[40, 9], [50, 9], [50, 22], [40, 22]]), floors: 1, floorHeight: 4.4, roof: 'flat', wallMaterial: 'brick', wallColor: '#9a5a48', trimColor: '#e2dccd', facadeRules: [{ side: 0, openings: [d('rollup', 2.75, 3.4, 3.4), d('rollup', 7.25, 3.4, 3.4)] }, { side: 1, openings: row([3, 6.5, 10], 1.3, 3.1, 0.8, 0) }, { side: 2, openings: row([3, 7], 1.3, 3.1, 0.8, 0) }, { side: 3, windows: false }] }],
      inside,
    });
  };
  // A fire station: three engine bays open to their own roof, a tower the hose dries in at their corner, and the crew's
  // house beside them: the lobby and the training room to the street, a pole down from the bunks to the engines, the
  // first company's hand pumper in the basement. Every room laid out (js/inside.js); its front: js/fire-3d.js.
  const fireStation = () => {
    const X = -20.2, Y = -10, at = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => +v.toFixed(2)), poly = (l) => l.map(([x, y]) => [+(x + X).toFixed(2), y + Y]), FH = 4; let id = 0;
    const w = (x, wide, z = 1.95, h = 1.9, up) => (up == null ? [0, 1] : [up]).map((k) => ({ id: 'f' + ++id, kind: 'window', x: +x.toFixed(2), z: +(z + k * FH).toFixed(2), w: wide, h })), d = (door, x, wide, h = 2.4) => ({ id: 'f' + ++id, kind: 'door', door, x, z: h / 2, w: wide, h }), row = (l, ...a) => l.flatMap((x) => w(x, ...a)), high = (l, up, wide = 1.1) => row(l, wide, 2.75, 0.7, up);
    const Z = (zid, floor, name, place, rect, more = {}) => ({ id: zid, floor, name, place, rect: at(rect), seed: +zid.slice(1), ...more, ...(more.areas ? { areas: more.areas.map(([type, r], i) => ({ id: 'a' + (i + 1), type, rect: at(r) })) } : {}) });
    const hall = (zid, floor, name, rect) => ({ id: zid, floor, hall: true, name, rect: at(rect), seed: +zid.slice(1) }), rest = (zid, floor, name, rect, face) => Z(zid, floor, name, null, rect, { own: true, face, areas: [['restroom', rect]] }), shaft = (zid, kind, name, rect, face, floor = 0) => ({ id: zid, floor, to: 1, shaft: kind, name, rect: at(rect), face, seed: +zid.slice(1) });
    const inside = [
      hall('h1', 0, 'Main hall', [17, 8.4, 39.1, 11]), hall('h2', 0, 'Rear hall', [28, 11, 30, 20]), hall('h3', 1, 'Upstairs hall', [17, 8.4, 39.1, 11]), hall('h4', 1, 'Upstairs rear hall', [28, 11, 30, 20]), hall('h5', 1, 'Bunk hall', [30, 14.2, 45, 15.8]),
      Z('z1', 0, 'Engine bays', 'engine-bays', [0, 0, 17, 15.5], { face: 'e', at: 0.625, tall: 1.45 }), Z('z2', 0, 'Hose tower', 'hose-tower', [-4.6, 0, 0, 4.6], { face: 'e', tall: 2.8 }),
      Z('z3', 0, 'Gear room', 'turnout-room', [0, 15.5, 8, 20], { face: 's' }), Z('z4', 0, 'Wash-down', 'wash-down', [8, 15.5, 12.4, 20], { face: 's' }), Z('z5', 0, 'Air tanks', 'air-room', [12.4, 15.5, 17, 20], { face: 's' }),
      Z('z6', 0, 'Watch office', 'watch-office', [17, 0, 22, 5.2], { face: 'e', at: 0.7 }), Z('z7', 0, 'Crew laundry', 'crew-laundry', [17, 5.2, 22, 8.4], { face: 'n' }),
      Z('z8', 0, 'Lobby', 'fire-lobby', [22, 0, 32, 8.4], { face: 's', at: 0.5 }), Z('z9', 0, 'Training room', 'training-room', [32, 0, 45, 8.4], { face: 'w', at: 0.75 }),
      Z('z10', 0, 'Pole landing', 'pole-landing', [17, 11, 22.5, 14.2], { face: 'w' }), rest('z11', 0, 'Women’s restroom', [22.5, 11, 25.2, 14.2], 's'), rest('z12', 0, 'Men’s restroom', [25.2, 11, 28, 14.2], 's'),
      Z('z13', 0, 'Hose room', 'hose-room', [19.8, 14.2, 28, 20], { face: 'e' }), Z('z14', 0, 'First aid', 'first-aid-room', [32.2, 11, 36.4, 15], { face: 's' }), Z('z15', 0, 'Medical supplies', 'medical-supply', [36.4, 11, 45, 15], { face: 's', at: 0.16 }), Z('z16', 0, 'Tool shop', 'fire-shop', [30, 15, 45, 20], { face: 'w' }),
      Z('z17', 1, 'Chief’s office', 'fire-chief', [17, 0, 22, 8.4], { face: 'n' }), Z('z18', 1, 'Officers', 'fire-officers', [22, 0, 27, 8.4], { face: 'n' }), Z('z19', 1, 'Day room', 'day-room', [27, 0, 35, 8.4], { face: 'n' }), Z('z20', 1, 'Kitchen', 'fire-kitchen', [35, 0, 45, 8.4], { face: 'n', at: 0.2 }),
      Z('z21', 1, 'Pole room', 'pole-room', [17, 11, 22.5, 14.2], { face: 's' }), Z('z22', 1, 'Captain’s room', 'bunk-room', [22.5, 11, 26.3, 14.2], { face: 's' }), rest('z23', 1, 'Restroom', [26.3, 11, 28, 14.2], 's'), Z('z24', 1, 'Fitness room', 'fire-gym', [19.8, 14.2, 28, 20], { face: 'e' }),
      Z('z25', 1, 'Men’s lockers', 'crew-lockers', [32.2, 11, 37, 14.2], { face: 's' }), Z('z26', 1, 'Women’s lockers', 'crew-lockers', [37, 11, 45, 14.2], { face: 's', at: 0.13 }),
      ...[0, 1, 2, 3, 4].map((i) => Z('z' + (27 + i), 1, 'Bunk room ' + (i + 1), 'bunk-room', [30 + 3 * i, 15.8, 33 + 3 * i, 20], { face: 's' })),
      // (under the crew's house)
      hall('h11', -1, 'Basement hall', [17, 8.4, 39.1, 11]), hall('h12', -1, 'Basement rear hall', [28, 11, 30, 20]),
      Z('z41', -1, 'Boiler room', 'mechanical-room', [17, 0, 26, 8.4], { face: 'n' }), Z('z42', -1, 'The old engine company', 'old-engine-company', [26, 0, 45, 8.4], { face: 'n', at: 0.3 }), Z('z43', -1, 'Old records', 'basement-storage', [17, 11, 28, 14.2], { face: 's' }),
      Z('z44', -1, 'Supplies', 'basement-storage', [19.8, 14.2, 28, 20], { face: 'e' }), Z('z45', -1, 'Hose washing', 'hose-washing', [32.2, 11, 45, 14.2], { face: 's', at: 0.25 }), Z('z46', -1, 'Search maze', 'search-maze', [30, 14.2, 45, 20], { face: 'w' }),
      shaft('s1', 'stairwell', 'Stairs', [39.12, 8.4, 44.9, 11], 'w', -1), shaft('s2', 'lift', 'Elevator', [30.05, 11.1, 32.15, 13.95], 'w', -1), shaft('s3', 'stairwell', 'Stairs', [17.0, 14.21, 19.8, 19.99], 's', -1),
    ];
    const brick = { wallMaterial: 'brick', wallColor: '#8c4538', trimColor: '#e9e3d5' };
    return Object.assign({}, base, {
      id: 'd-fire-station', name: 'Fire station (large)', buildingType: 'civic-fire-station', frontSide: 0, floors: 2, floorHeight: FH, roof: 'hip', roofMaterial: 'slate', roofColor: '#565c60', parking: false, grounds: 'firehouse', insideStyle: 'burgundy', ...brick, windowStyle: 'double-hung-6over6', features: ['fire-front'],
      footprint: poly([[17, 0], [45, 0], [45, 20], [17, 20]]),
      facadeRules: [
        { side: 0, openings: [...w(2.5, 2.6, 1.8, 1.9, 0), ...row([7, 13], 2.2, 1.7, 2.6, 0), d('double-glass', 10, 2.2, 2.5), ...row([17.4, 21.5, 25.6], 1.5, 1.95, 1.9, 0), ...row([2.5, 7.5, 12, 16, 20.4, 25.4], 1.5, 1.95, 1.9, 1)] },
        { side: 1, openings: [...row([2.6, 5.9], 1.4), ...high([13], 0), ...high([17.5], 0), ...high([12.6], 1), ...w(17.9, 1.2, 1.95, 1.7, 1)] },
        { side: 2, openings: [...high([3, 7.4, 11.8], 0), d('metal', 16, 1.1, 2.2), ...high([20, 23.4], 0), ...row([1.5, 4.5, 7.5, 10.5, 13.5], 1.1, 1.95, 1.6, 1), ...w(16, 1.1, 1.95, 1.6, 1), ...row([19.6, 23], 1.4, 1.95, 1.9, 1)] },
        { side: 3, windows: false },
      ],
      sections: [
        { id: 'bays', name: 'Engine bays', on: '', footprint: poly([[0, 0], [17, 0], [17, 20], [0, 20]]), floors: 1, floorHeight: 6, roof: 'parapet', ...brick, features: ['ac-units', 'engine-front'], facadeRules: [{ side: 0, openings: [2.95, 8.5, 14.05].map((x) => d('engine', x, 4.27, 4.27)) }, { side: 1, windows: false }, { side: 2, openings: high([2.3, 6.8, 11, 15], 0) }, { side: 3, openings: [...high([2.3], 0), ...row([7.2, 10.6, 14], 1.5, 3.1, 1.7, 0)] }] },
        { id: 'tower', name: 'Hose tower', on: '', footprint: poly([[-4.6, 0], [0, 0], [0, 4.6], [-4.6, 4.6]]), floors: 3, floorHeight: 4, roof: 'hip', roofMaterial: 'slate', roofColor: '#565c60', ...brick, features: ['hose-tower'], facadeRules: [0, 2, 3].map((side) => ({ side, openings: [0, 1].flatMap((k) => w(2.3, 0.8, 2.2, 1.6, 0).map((q) => Object.assign(q, { z: 2.2 + k * FH }))) })).concat([{ side: 1, windows: false }]) },
      ],
      inside,
    });
  };
  // The small station's one floor: two engines, the crew's gear behind them, and the crew's side with its kitchen, lockers and
  // two bunk rooms. Laid out to the doors and windows it always had, so the ones already standing get their rooms too. The
  // building is as high as its engine doors: the rooms beside the bays have a ceiling at an ordinary height (tall under 1).
  const smallFireRooms = () => {
    const at = (r) => [r[0] - 11, r[1] - 8, r[2] - 11, r[3] - 8].map((v) => +v.toFixed(2)), LOW = 0.711;
    const Z = (zid, name, place, rect, more = {}) => ({ id: zid, floor: 0, name, place, rect: at(rect), seed: +zid.slice(1), tall: LOW, ...more }), hall = (zid, name, rect) => ({ id: zid, floor: 0, hall: true, name, rect: at(rect), seed: +zid.slice(1), tall: LOW });
    return [
      hall('h1', 'Main hall', [12.2, 6, 22, 7.5]), hall('h2', 'Rear hall', [12.2, 7.5, 13.6, 16]), hall('h3', 'Bunk hall', [5.5, 10.4, 12.2, 12]), hall('h4', 'Back hall', [3.7, 10.4, 5.5, 16]),
      Z('z1', 'Engine bays', 'engine-bays', [0, 0, 12.2, 10.4], { face: 'e', tall: 1.2 }), Z('z2', 'Gear room', 'turnout-room', [0, 10.4, 3.7, 16], { face: 's' }),
      Z('z3', 'Lobby', 'fire-lobby', [12.2, 0, 17.7, 6], { face: 's', at: 0.62 }), Z('z4', 'Watch office', 'watch-office', [17.7, 0, 22, 4.2], { face: 'w' }),
      Z('z5', 'Restroom', null, [17.7, 4.2, 22, 6], { own: true, face: 'n', areas: [{ id: 'a1', type: 'restroom', rect: at([17.7, 4.2, 22, 6]) }] }),
      Z('z6', 'Kitchen', 'fire-kitchen', [13.6, 7.5, 22, 12.7], { face: 's' }), Z('z7', 'Lockers', 'crew-lockers', [13.6, 12.7, 22, 16], { face: 'w' }),
      Z('z8', 'Bunk room 1', 'bunk-room', [5.5, 12, 8.9, 16], { face: 's' }), Z('z9', 'Bunk room 2', 'bunk-room', [8.9, 12, 12.2, 16], { face: 's' }),
    ];
  };
  // The small police station and the small hospital: rooms laid out inside the shape, doors and windows they always had, every
  // wall between two windows, so the ones already standing get them too.
  const smallRooms = (X, Y) => {
    const at = (r) => [r[0] - X, r[1] - Y, r[2] - X, r[3] - Y].map((v) => +v.toFixed(2));
    const Z = (zid, floor, name, place, rect, more = {}) => ({ id: zid, floor, name, place, rect: at(rect), seed: +zid.slice(1), ...more, ...(more.areas ? { areas: more.areas.map(([type, r], i) => ({ id: 'a' + (i + 1), type, rect: at(r) })) } : {}) });
    return { Z, hall: (zid, floor, name, rect) => ({ id: zid, floor, hall: true, name, rect: at(rect), seed: +zid.slice(1) }), rest: (zid, floor, name, rect, face) => Z(zid, floor, name, null, rect, { own: true, face, areas: [['restroom', rect]] }), shaft: (zid, kind, name, rect, face) => ({ id: zid, floor: 0, to: 1, shaft: kind, name, rect: at(rect), face, seed: +zid.slice(1) }) };
  };
  // (a town's few officers on one floor: the bay the cruisers drive into beside booking and the cells)
  const smallPoliceRooms = () => {
    const { Z, hall, rest } = smallRooms(12, 7);
    return [
      hall('h1', 0, 'Main hall', [0, 4.9, 24, 6.5]), hall('h2', 0, 'Rear hall', [3.4, 6.5, 4.8, 14]),
      Z('z1', 0, 'Dispatch', 'dispatch-center', [0, 0, 4.9, 4.9], { face: 'n', areas: [['dispatch floor', [0, 0, 4.9, 4.9]]] }), Z('z2', 0, 'Chief’s office', 'chiefs-office', [4.9, 0, 8.5, 4.9], { face: 'n', areas: [["chief's office", [4.9, 0, 8.5, 4.9]]] }),
      Z('z3', 0, 'Lobby', 'police-lobby', [8.5, 0, 16.2, 4.9], { face: 's', at: 0.45 }), Z('z4', 0, 'Patrol room', 'patrol-room', [16.2, 0, 21.4, 4.9], { face: 'n', areas: [['report writing', [16.2, 0, 21.4, 4.9]]] }), rest('z5', 0, 'Restroom', [21.4, 0, 24, 4.9], 'n'),
      Z('z6', 0, 'Armory and gear', 'armory', [0, 6.5, 3.4, 14], { face: 'e', at: 0.8, areas: [['gun room', [0, 9.6, 3.4, 14]], ['gear store', [0, 6.5, 3.4, 9.6]]] }),
      Z('z8', 0, 'Evidence', 'evidence-room', [4.8, 6.5, 8, 10.6], { face: 'w', areas: [['evidence store', [4.8, 6.5, 8, 10.6]]] }), Z('z9', 0, 'Interview room', 'interview-room', [4.8, 10.6, 8, 14], { face: 'w', areas: [['interview room', [4.8, 10.6, 8, 14]]] }),
      Z('z10', 0, 'Booking and cells', 'custody', [8, 6.5, 16.4, 14], { face: 's', at: 0.72, areas: [['holding cells', [8, 6.5, 11.4, 14]], ['booking', [11.4, 6.5, 16.4, 14]]] }),
      Z('z11', 0, 'Vehicle bay', 'sally-port', [16.4, 6.5, 24, 14], { face: 's', at: 0.2 }),
    ];
  };
  // (two floors along one hall: emergency at its end door, the rooms for the patients, births and surgery upstairs)
  const smallHospitalRooms = () => {
    const { Z, hall, rest, shaft } = smallRooms(22, 10), bed = (n, a, b, right) => Z('z' + (30 + n), 1, 'Room 20' + n, 'patient-room', [a, 0, b, 7.4], { face: 'n', at: right ? 0.18 : 0.82, areas: [['patient bed', [a, 0, b, 5.1]], ['patient entry', right ? [a, 5.1, b - 2.4, 7.4] : [a + 2.4, 5.1, b, 7.4]], ['restroom', right ? [b - 2.4, 5.1, b, 7.4] : [a, 5.1, a + 2.4, 7.4]]] });
    return [
      hall('h1', 0, 'Main hall', [6.3, 7.4, 44, 10]), hall('h2', 0, 'Back hall', [16.85, 10, 19.2, 20]), hall('h3', 0, 'Stair landing', [41.1, 10, 44, 10.7]),
      Z('z1', 0, 'Pharmacy', 'hospital-pharmacy', [0, 0, 6.3, 10], { face: 'e', at: 0.87 }), Z('z2', 0, 'Check-in', 'hospital-check-in', [6.3, 0, 12.6, 7.4], { face: 'n' }), Z('z3', 0, 'Blood draw', 'blood-draw', [12.6, 0, 15.7, 7.4], { face: 'n', areas: [['blood draw chairs', [12.6, 0, 15.7, 7.4]]] }),
      Z('z4', 0, 'Main lobby', 'hospital-lobby', [15.7, 0, 28.3, 7.4], { face: 's', at: 0.62 }), Z('z5', 0, 'Triage', 'triage', [28.3, 0, 34.6, 7.4], { face: 'n' }), Z('z6', 0, 'Emergency waiting', 'emergency-waiting', [34.6, 0, 44, 7.4], { face: 'n' }),
      Z('z7', 0, 'Cafeteria', 'hospital-cafeteria', [0, 10, 11.1, 20], { face: 's', at: 0.78, areas: [['cafeteria tables', [0, 10, 11.1, 15.6]], ['cafeteria servery', [0, 15.6, 11.1, 20]]] }), rest('z8', 0, 'Restroom', [13.97, 12.25, 16.85, 16], 'e'), Z('z9', 0, 'Supplies', 'supply-room', [11.1, 16, 16.85, 20], { face: 'e' }),
      Z('z10', 0, 'X-ray', 'x-ray-room', [19.2, 10, 25, 20], { face: 's' }), Z('z11', 0, 'Emergency ward', 'emergency-ward', [25, 10, 41.1, 20], { face: 's' }), Z('z12', 0, 'Emergency supplies', 'supply-room', [41.1, 16.6, 44, 20], { face: 'w' }),
      hall('h11', 1, 'Upstairs hall', [9.45, 7.4, 44, 10]), hall('h12', 1, 'Upstairs back hall', [16.85, 10, 19.2, 16]), hall('h13', 1, 'Stair landing', [41.1, 10, 44, 10.7]),
      Z('z21', 1, 'Physical therapy', 'hospital-therapy', [0, 0, 9.45, 10], { face: 'e', at: 0.87 }), bed(1, 9.45, 15.7), bed(2, 15.7, 22, true), bed(3, 22, 28.3), bed(4, 28.3, 34.6, true),
      Z('z22', 1, 'Family lounge', 'hospital-waiting', [34.6, 0, 40.8, 7.4], { face: 'n' }), Z('z23', 1, 'On-call room', 'on-call-room', [40.8, 0, 44, 7.4], { face: 'n' }),
      Z('z24', 1, 'Pre-op and recovery', 'recovery-ward', [0, 10, 11.1, 20], { face: 's', at: 0.92 }), rest('z25', 1, 'Restroom', [13.97, 12.25, 16.85, 16], 'e'), Z('z26', 1, 'Linens and supplies', 'supply-room', [11.1, 16, 19.2, 20], { face: 's', at: 0.85 }),
      Z('z27', 1, 'Nurses’ station', 'nurses-station', [19.2, 10, 25, 20], { face: 's' }), Z('z29', 1, 'Operating room', 'operating-room', [25, 10, 32, 20], { face: 's' }), Z('z40', 1, 'Scrub', 'scrub-room', [32, 10, 34.9, 20], { face: 's' }),
      Z('z41', 1, 'Birth room', 'birth-room', [34.9, 10, 41.1, 20], { face: 's', at: 0.7, areas: [['birthing room', [34.9, 12.3, 41.1, 20]], ['patient entry', [37.3, 10, 41.1, 12.3]], ['restroom', [34.9, 10, 37.3, 12.3]]] }), Z('z42', 1, 'Baby supplies', 'linen-closet', [41.1, 16.6, 44, 20], { face: 'w' }),
      shaft('s1', 'stairwell', 'Stairs', [11.12, 10, 13.92, 15.8], 's'), shaft('s2', 'lift', 'Elevator', [13.97, 10, 16.82, 12.1], 's'), shaft('s3', 'stairwell', 'Stairs', [41.15, 10.75, 43.95, 16.55], 's'),
    ];
  };
  // <hospital>
  // A small general hospital: three floors and a basement, two elevators in the middle, two halls the length of it with the
  // rooms outside them and the stores between; emergency in a wing of its own at one end. The hospital that stood here
  // before, closed in the 1950s, is along the back of the basement. Its grounds: js/hospital-carve.js; its front: js/hospital-3d.js.
  const hospital = () => {
    const X = -36, Y = -15, at = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => +v.toFixed(2)), poly = (l) => l.map(([x, y]) => [x + X, y + Y]), FH = 4; let id = 0;
    const w = (x, wide, z = 1.95, h = 1.9, up = 0) => ({ id: 'h' + ++id, kind: 'window', x: +x.toFixed(2), z: +(z + up * FH).toFixed(2), w: wide, h }), d = (door, x, wide, h = 2.4) => ({ id: 'h' + ++id, kind: 'door', door, x: +x.toFixed(2), z: h / 2, w: wide, h }), row = (up, wide, l, ...a) => l.map((x) => w(x, wide, a[0], a[1], up)), high = (up, l, wide = 1.8) => l.map((x) => w(x, wide, 2.95, 0.7, up));
    const back = (l) => l.map((x) => 54 - x), west = (l) => l.map((y) => 30 - y), beds = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 2.25 + 4.5 * i);
    const Z = (zid, floor, name, place, rect, more = {}) => ({ id: zid, floor, name, place, rect: at(rect), seed: +zid.slice(1), ...more, ...(more.areas ? { areas: more.areas.map(([type, r], i) => ({ id: 'a' + (i + 1), type, rect: at(r) })) } : {}) });
    const hall = (zid, floor, name, rect) => ({ id: zid, floor, hall: true, name, rect: at(rect), seed: +zid.slice(1) }), rest = (zid, floor, name, rect, face) => Z(zid, floor, name, null, rect, { own: true, face, areas: [['restroom', rect]] }), shaft = (zid, kind, name, rect, face, to = 2) => ({ id: zid, floor: -1, to, shaft: kind, name, rect: at(rect), face, seed: +zid.slice(1) });
    const inside = [
      // (the ground floor)
      hall('h1', 0, 'Cross hall', [15.8, 10.8, 18.4, 19.2]), Z('z1', 0, 'Closet', 'supply-room', [18.4, 12.95, 21.25, 15], { face: 'w' }), hall('h2', 0, 'Cross hall', [35.6, 10.8, 38.2, 19.2]),
      Z('z2', 0, 'Cafeteria', 'hospital-cafeteria', [0, 0, 13, 19.2], { face: 'e', at: 0.49 }), Z('z3', 0, 'Gift shop', 'gift-shop', [13, 0, 19, 8], { face: 'n' }),
      Z('z4', 0, 'Main lobby', 'hospital-lobby', [19, 0, 33, 8], { face: 's', at: 0.5 }), Z('z5', 0, 'Check-in', 'hospital-check-in', [33, 0, 39, 8], { face: 'n' }), Z('z6', 0, 'Pharmacy', 'hospital-pharmacy', [39, 0, 46, 8], { face: 'n' }),
      Z('z7', 0, 'Chapel', 'hospital-chapel', [46, 0, 54, 8], { face: 'n' }), Z('z8', 0, 'Emergency waiting', 'emergency-waiting', [54, 0, 64, 8], { face: 's', at: 0.5 }), Z('z9', 0, 'Triage', 'triage', [64, 0, 72, 8], { face: 'n' }), hall('h3', 0, 'Front hall', [13, 8, 72, 10.8]),
      Z('z11', 0, 'Cleaning', 'cleaning-closet', [13, 10.8, 15.8, 13.4], { face: 's' }), rest('z12', 0, 'Women’s restroom', [23.9, 10.8, 25.9, 15], 's'), rest('z13', 0, 'Men’s restroom', [25.9, 10.8, 27.9, 15], 's'),
      Z('z14', 0, 'Blood draw', 'blood-draw', [27.9, 10.8, 35.6, 15], { face: 's' }), Z('z15', 0, 'Lab', 'hospital-lab', [18.4, 15, 29, 19.2], { face: 'n' }), Z('z16', 0, 'Blood bank', 'blood-bank', [29, 15, 35.6, 19.2], { face: 'n' }), Z('z17', 0, 'Security', 'security-post', [38.2, 10.8, 41, 13.4], { face: 's' }),
      Z('z18', 0, 'Doctors’ lounge', 'staff-lounge', [41, 10.8, 54, 15], { face: 's' }), Z('z19', 0, 'Imaging waiting', 'hospital-waiting', [41, 15, 54, 19.2], { face: 'n' }), hall('h4', 0, 'Back hall', [0, 19.2, 54, 22]), Z('z20', 0, 'Receiving', 'hospital-receiving', [0, 22, 12, 30], { face: 's' }),
      hall('h5', 0, 'Exit', [12, 22, 14.4, 30]), Z('z21', 0, 'Ultrasound', 'ultrasound-room', [14.4, 22, 20, 30], { face: 's' }), Z('z22', 0, 'X-ray', 'x-ray-room', [20, 22, 27, 30], { face: 's' }),
      Z('z23', 0, 'CT scan', 'ct-suite', [27, 22, 36, 30], { face: 's', at: 0.33 }), Z('z24', 0, 'MRI', 'mri-suite', [36, 22, 46, 30], { face: 's', at: 0.84 }),
      Z('z25', 0, 'Reading room', 'reading-room', [46, 22, 54, 30], { face: 's' }), Z('z26', 0, 'Emergency ward', 'emergency-ward', [54, 10.8, 66, 30], { face: 's' }), Z('z27', 0, 'Trauma 1', 'trauma-room', [66, 10.8, 72, 16.8], { face: 'w' }), Z('z28', 0, 'Trauma 2', 'trauma-room', [66, 16.8, 72, 22.8], { face: 'w' }),
      Z('z29', 0, 'Cast room', 'cast-room', [66, 22.8, 72, 26.4], { face: 'w' }), Z('z30', 0, 'Isolation', 'isolation-room', [66, 26.4, 72, 30], { face: 'w' }),
      // (surgery, intensive care, births)
      hall('h11', 1, 'Cross hall', [15.8, 10.8, 18.4, 19.2]), Z('z50', 1, 'Closet', 'supply-room', [18.4, 12.95, 21.25, 15], { face: 'w' }), hall('h12', 1, 'Cross hall', [35.6, 10.8, 38.2, 19.2]), hall('h13', 1, 'Front hall', [0, 8, 54, 10.8]), hall('h14', 1, 'Back hall', [0, 19.2, 54, 22]),
      Z('z51', 1, 'Birth room 1', 'birth-room', [0, 0, 6, 8], { face: 'n', at: 0.68, areas: [['birthing room', [0, 0, 6, 5.7]], ['patient entry', [2.2, 5.7, 6, 8]], ['restroom', [0, 5.7, 2.2, 8]]] }),
      Z('z52', 1, 'Birth room 2', 'birth-room', [6, 0, 12, 8], { face: 'n', at: 0.32, areas: [['birthing room', [6, 0, 12, 5.7]], ['patient entry', [6, 5.7, 9.8, 8]], ['restroom', [9.8, 5.7, 12, 8]]] }),
      Z('z53', 1, 'Birth room 3', 'birth-room', [12, 0, 18, 8], { face: 'n', at: 0.68, areas: [['birthing room', [12, 0, 18, 5.7]], ['patient entry', [14.2, 5.7, 18, 8]], ['restroom', [12, 5.7, 14.2, 8]]] }), Z('z54', 1, 'Nursery', 'nursery', [18, 0, 25, 8], { face: 'n' }),
      Z('z55', 1, 'Family lounge', 'hospital-waiting', [25, 0, 32, 8], { face: 'n' }), Z('z56', 1, 'Intensive care', 'intensive-care', [32, 0, 54, 8], { face: 'n' }),
      Z('z57', 1, 'Sterile processing', 'sterile-processing', [0, 10.8, 13, 19.2], { face: 'n' }), Z('z58', 1, 'Linens', 'linen-closet', [13, 10.8, 15.8, 13.4], { face: 's' }),
      rest('z59', 1, 'Restroom', [23.9, 10.8, 26.1, 15], 's'), Z('z60', 1, 'Surgery waiting', 'hospital-waiting', [26.1, 10.8, 35.6, 15], { face: 's' }), Z('z61', 1, 'Anesthesia store', 'anesthesia-store', [18.4, 15, 26, 19.2], { face: 'n' }), Z('z62', 1, 'Equipment store', 'equipment-store', [26, 15, 35.6, 19.2], { face: 'n' }),
      Z('z63', 1, 'Supplies', 'supply-room', [38.2, 10.8, 41, 13.4], { face: 's' }), Z('z64', 1, 'On-call 1', 'on-call-room', [41, 10.8, 44.6, 15], { face: 's' }), Z('z65', 1, 'On-call 2', 'on-call-room', [41, 15, 44.6, 19.2], { face: 'n' }), Z('z66', 1, 'Staff showers', 'staff-shower', [44.6, 10.8, 54, 15], { face: 's' }),
      Z('z67', 1, 'Staff break room', 'staff-lounge', [44.6, 15, 54, 19.2], { face: 'n' }), Z('z68', 1, 'Operating room 1', 'operating-room', [0, 22, 8, 30], { face: 's' }), Z('z69', 1, 'Scrub', 'scrub-room', [8, 22, 11, 30], { face: 's' }), Z('z70', 1, 'Operating room 2', 'operating-room', [11, 22, 19, 30], { face: 's' }),
      Z('z71', 1, 'Pre-op and recovery', 'recovery-ward', [19, 22, 36, 30], { face: 's' }), Z('z72', 1, 'Women’s scrubs', 'scrubs-lockers', [36, 22, 41, 30], { face: 's' }), Z('z73', 1, 'Men’s scrubs', 'scrubs-lockers', [41, 22, 46, 30], { face: 's' }), Z('z74', 1, 'Scope room', 'scope-room', [46, 22, 54, 30], { face: 's' }),
      // (the patients’ rooms)
      hall('h21', 2, 'Cross hall', [15.8, 10.8, 18.4, 19.2]), Z('z100', 2, 'Closet', 'supply-room', [18.4, 12.95, 21.25, 15], { face: 'w' }), hall('h22', 2, 'Cross hall', [35.6, 10.8, 38.2, 19.2]), hall('h23', 2, 'Front hall', [0, 8, 54, 10.8]), hall('h24', 2, 'Back hall', [0, 19.2, 54, 22]),
      Z('z101', 2, 'Room 301', 'patient-room', [0, 0, 4.5, 8], { face: 'n', at: 0.74, areas: [['patient bed', [0, 0, 4.5, 5.7]], ['patient entry', [2.2, 5.7, 4.5, 8]], ['restroom', [0, 5.7, 2.2, 8]]] }),
      Z('z102', 2, 'Room 302', 'patient-room', [4.5, 0, 9, 8], { face: 'n', at: 0.26, areas: [['patient bed', [4.5, 0, 9, 5.7]], ['patient entry', [4.5, 5.7, 6.8, 8]], ['restroom', [6.8, 5.7, 9, 8]]] }),
      Z('z103', 2, 'Room 303', 'patient-room', [9, 0, 13.5, 8], { face: 'n', at: 0.74, areas: [['patient bed', [9, 0, 13.5, 5.7]], ['patient entry', [11.2, 5.7, 13.5, 8]], ['restroom', [9, 5.7, 11.2, 8]]] }),
      Z('z104', 2, 'Room 304', 'patient-room', [13.5, 0, 18, 8], { face: 'n', at: 0.26, areas: [['patient bed', [13.5, 0, 18, 5.7]], ['patient entry', [13.5, 5.7, 15.8, 8]], ['restroom', [15.8, 5.7, 18, 8]]] }),
      Z('z105', 2, 'Room 305', 'patient-room', [18, 0, 22.5, 8], { face: 'n', at: 0.74, areas: [['patient bed', [18, 0, 22.5, 5.7]], ['patient entry', [20.2, 5.7, 22.5, 8]], ['restroom', [18, 5.7, 20.2, 8]]] }),
      Z('z106', 2, 'Room 306', 'patient-room', [22.5, 0, 27, 8], { face: 'n', at: 0.26, areas: [['patient bed', [22.5, 0, 27, 5.7]], ['patient entry', [22.5, 5.7, 24.8, 8]], ['restroom', [24.8, 5.7, 27, 8]]] }),
      Z('z107', 2, 'Room 307', 'patient-room', [27, 0, 31.5, 8], { face: 'n', at: 0.74, areas: [['patient bed', [27, 0, 31.5, 5.7]], ['patient entry', [29.2, 5.7, 31.5, 8]], ['restroom', [27, 5.7, 29.2, 8]]] }),
      Z('z108', 2, 'Room 308', 'patient-room', [31.5, 0, 36, 8], { face: 'n', at: 0.26, areas: [['patient bed', [31.5, 0, 36, 5.7]], ['patient entry', [31.5, 5.7, 33.8, 8]], ['restroom', [33.8, 5.7, 36, 8]]] }),
      Z('z109', 2, 'Room 309', 'patient-room', [0, 22, 4.5, 30], { face: 's', at: 0.74, areas: [['patient bed', [0, 24.3, 4.5, 30]], ['patient entry', [2.2, 22, 4.5, 24.3]], ['restroom', [0, 22, 2.2, 24.3]]] }),
      Z('z110', 2, 'Room 310', 'patient-room', [4.5, 22, 9, 30], { face: 's', at: 0.26, areas: [['patient bed', [4.5, 24.3, 9, 30]], ['patient entry', [4.5, 22, 6.8, 24.3]], ['restroom', [6.8, 22, 9, 24.3]]] }),
      Z('z111', 2, 'Room 311', 'patient-room', [9, 22, 13.5, 30], { face: 's', at: 0.74, areas: [['patient bed', [9, 24.3, 13.5, 30]], ['patient entry', [11.2, 22, 13.5, 24.3]], ['restroom', [9, 22, 11.2, 24.3]]] }),
      Z('z112', 2, 'Room 312', 'patient-room', [13.5, 22, 18, 30], { face: 's', at: 0.26, areas: [['patient bed', [13.5, 24.3, 18, 30]], ['patient entry', [13.5, 22, 15.8, 24.3]], ['restroom', [15.8, 22, 18, 24.3]]] }),
      Z('z113', 2, 'Room 313', 'patient-room', [18, 22, 22.5, 30], { face: 's', at: 0.74, areas: [['patient bed', [18, 24.3, 22.5, 30]], ['patient entry', [20.2, 22, 22.5, 24.3]], ['restroom', [18, 22, 20.2, 24.3]]] }),
      Z('z114', 2, 'Room 314', 'patient-room', [22.5, 22, 27, 30], { face: 's', at: 0.26, areas: [['patient bed', [22.5, 24.3, 27, 30]], ['patient entry', [22.5, 22, 24.8, 24.3]], ['restroom', [24.8, 22, 27, 24.3]]] }),
      Z('z115', 2, 'Room 315', 'patient-room', [27, 22, 31.5, 30], { face: 's', at: 0.74, areas: [['patient bed', [27, 24.3, 31.5, 30]], ['patient entry', [29.2, 22, 31.5, 24.3]], ['restroom', [27, 22, 29.2, 24.3]]] }),
      Z('z116', 2, 'Room 316', 'patient-room', [31.5, 22, 36, 30], { face: 's', at: 0.26, areas: [['patient bed', [31.5, 24.3, 36, 30]], ['patient entry', [31.5, 22, 33.8, 24.3]], ['restroom', [33.8, 22, 36, 24.3]]] }), Z('z117', 2, 'Playroom', 'hospital-playroom', [36, 0, 45, 8], { face: 'n' }),
      Z('z118', 2, 'Kids 1', 'kids-room', [45, 0, 49.5, 8], { face: 'n', at: 0.74, areas: [["child's bed", [45, 0, 49.5, 5.7]], ['patient entry', [47.2, 5.7, 49.5, 8]], ['restroom', [45, 5.7, 47.2, 8]]] }),
      Z('z119', 2, 'Kids 2', 'kids-room', [49.5, 0, 54, 8], { face: 'n', at: 0.26, areas: [["child's bed", [49.5, 0, 54, 5.7]], ['patient entry', [49.5, 5.7, 51.8, 8]], ['restroom', [51.8, 5.7, 54, 8]]] }),
      Z('z120', 2, 'Physical therapy', 'hospital-therapy', [36, 22, 54, 30], { face: 's' }), Z('z121', 2, 'Visitors’ lounge', 'hospital-waiting', [0, 10.8, 13, 15], { face: 's' }),
      Z('z122', 2, 'Staff room', 'staff-lounge', [0, 15, 13, 19.2], { face: 'n' }), Z('z123', 2, 'Linens', 'linen-closet', [13, 10.8, 15.8, 13.4], { face: 's' }), Z('z124', 2, 'Nurses’ station', 'nurses-station', [23.9, 10.8, 35.6, 15], { face: 's' }),
      Z('z125', 2, 'Medicine room', 'medicine-room', [18.4, 15, 27, 19.2], { face: 'n' }), Z('z126', 2, 'Clean supplies', 'supply-room', [27, 15, 35.6, 19.2], { face: 'n' }), rest('z127', 2, 'Restroom', [38.2, 10.8, 41, 13.4], 's'), Z('z128', 2, 'Director', 'hospital-director', [41, 10.8, 47, 15], { face: 's' }),
      Z('z129', 2, 'Billing', 'hospital-billing', [47, 10.8, 54, 15], { face: 's' }), Z('z130', 2, 'Conference room', 'hospital-meetings', [41, 15, 54, 19.2], { face: 'n' }),
      // (the basement, the hospital closed in the 1950s along its back)
      hall('h31', -1, 'Cross hall', [15.8, 10.8, 18.4, 19.2]), Z('z150', -1, 'Closet', 'supply-room', [18.4, 12.95, 21.25, 15], { face: 'w' }), hall('h32', -1, 'Cross hall', [35.6, 10.8, 38.2, 19.2]), hall('h33', -1, 'Front hall', [0, 8, 54, 10.8]), hall('h34', -1, 'Back hall', [0, 19.2, 54, 22]),
      Z('z151', -1, 'Boiler room', 'mechanical-room', [0, 0, 13, 8], { face: 'n' }), Z('z152', -1, 'Generator', 'generator-room', [13, 0, 22, 8], { face: 'n' }), Z('z153', -1, 'Laundry', 'hospital-laundry', [22, 0, 36, 8], { face: 'n' }), Z('z154', -1, 'Workshop', 'hospital-workshop', [36, 0, 45, 8], { face: 'n' }),
      Z('z155', -1, 'Records', 'hospital-records', [45, 0, 54, 8], { face: 'n' }), Z('z156', -1, 'Main stores', 'main-stores', [0, 10.8, 13, 19.2], { face: 'n' }), Z('z157', -1, 'Electrical', 'electrical-closet', [13, 10.8, 15.8, 13.4], { face: 's' }),
      Z('z158', -1, 'Server room', 'server-room', [23.9, 10.8, 30, 15], { face: 's' }), Z('z159', -1, 'Oxygen', 'oxygen-store', [30, 10.8, 35.6, 15], { face: 's' }), Z('z160', -1, 'Old beds and equipment', 'old-equipment', [18.4, 15, 35.6, 19.2], { face: 'n' }),
      Z('z161', -1, 'Cleaning', 'cleaning-closet', [38.2, 10.8, 41, 13.4], { face: 's' }), Z('z162', -1, 'Morgue', 'morgue', [41, 10.8, 54, 19.2], { face: 'n' }), Z('z163', -1, 'The old ward', 'old-ward', [0, 22, 18, 30], { face: 's' }),
      Z('z164', -1, 'Old operating theater', 'old-operating-theater', [18, 22, 30, 30], { face: 's' }), Z('z165', -1, 'Old water cure', 'old-water-cure', [30, 22, 40, 30], { face: 's' }), Z('z166', -1, 'Old apothecary', 'old-apothecary', [40, 22, 47, 30], { face: 's' }),
      Z('z167', -1, 'Specimens', 'specimen-room', [47, 22, 54, 30], { face: 's' }),
      // (the heads of both stairs, out on the roof)
      hall('h41', 3, 'Roof landing', [12.83, 19.2, 15.97, 21.2]), hall('h42', 3, 'Roof landing', [38.03, 19.2, 41.17, 21.2]),
      shaft('s1', 'stairwell', 'Stairs', [13, 13.4, 15.8, 19.2], 'n', 3), shaft('s2', 'stairwell', 'Stairs', [38.2, 13.4, 41, 19.2], 'n', 3), shaft('s3', 'lift', 'Elevator', [18.4, 10.8, 21.25, 12.9], 's'), shaft('s4', 'service', 'Bed elevator', [21.3, 10.8, 23.9, 13.85], 's'),
    ];
    const walls = { wallMaterial: 'brick', wallColor: '#b98f6c', trimColor: '#efeae0' };
    return Object.assign({}, base, {
      id: 'd-hospital', name: 'Hospital (large)', buildingType: 'civic-hospital', frontSide: 0, floors: 3, floorHeight: FH, roof: 'parapet', parking: false, grounds: 'hospital', insideStyle: 'lagoon', ...walls, windowStyle: 'ribbon', features: ['ac-units', 'hospital-front'],
      footprint: poly([[0, 0], [54, 0], [54, 30], [0, 30]]),
      facadeRules: [
        { side: 0, openings: [...row(0, 2.9, [2.5, 6.5, 10.5], 1.75, 2.4), ...row(0, 4, [16], 1.7, 2.5), ...row(0, 3.4, [21.6, 30.4], 1.75, 2.6), d('double-glass', 26, 2.4, 2.6), ...row(0, 3, [36, 42.5]), ...row(0, 1.1, [48.4, 51.6], 1.9, 2.3), ...row(1, 2.2, [3, 9, 15]), ...row(1, 2.8, [21.5, 28.5]), ...high(1, [34.4, 38, 41.6, 45.2, 48.8, 52.2]), ...row(2, 2.2, [...beds, 38.4, 42.6, 47.25, 51.75])] },
        { side: 1, openings: [...row(1, 1.6, [9.4, 17.1, 20.6]), ...high(1, [26]), ...row(2, 1.6, [9.4, 12.9, 17.1, 20.6]), ...row(2, 2.4, [26])] },
        { side: 2, openings: [d('rollup', 54 - 4, 3, 3), ...high(0, back([9.6]), 1.6), d('metal', 54 - 13.2, 1.2, 2.2), ...high(0, back([17.2, 23.5, 30, 50]), 1.6), ...high(1, back([4, 9.5, 15, 21.6, 25.2, 28.8, 32.6, 38.5, 43.5, 48, 51.8]), 1.6), ...row(2, 2.2, back([...beds, 38.6, 42.4, 46.2, 50.6]))] },
        { side: 3, openings: [...row(0, 2.6, west([3, 7.4])), ...high(0, west([13, 16.6, 26]), 1.6), ...row(1, 1.6, west([9.4, 20.6])), ...high(1, west([13, 17, 26]), 1.6), ...row(2, 1.6, west([9.4, 12.9, 17.1, 20.6]))] },
      ],
      sections: [{ id: 'emergency', name: 'Emergency', on: '', footprint: poly([[54, 0], [72, 0], [72, 30], [54, 30]]), floors: 1, floorHeight: FH, roof: 'parapet', ...walls, windowStyle: 'ribbon', features: ['ac-units', 'emergency-front'], facadeRules: [
        { side: 0, openings: [...row(0, 2.2, [1.9, 8.1], 1.75, 2.4), d('double-glass', 5, 2.4, 2.6), ...high(0, [12.4, 15.8])] }, { side: 1, openings: [...high(0, [4]), d('double-glass', 9.4, 2.3, 2.5), ...high(0, [13.8, 19.8, 24.6, 28.2], 1.4)] }, { side: 2, openings: high(0, [3, 8.2, 12, 15.8]) }, { side: 3, windows: false }] },
        ...[[12.83, 15.97], [38.03, 41.17]].map(([a, b], i) => ({ id: 'roof-stairs-' + (i + 1), name: 'Way to the roof', on: 'main', footprint: poly([[a, 13.23], [b, 13.23], [b, 21.2], [a, 21.2]]), floors: 1, floorHeight: FH, roof: 'flat', ...walls, windowStyle: 'ribbon', features: [], facadeRules: [{ side: 0, windows: false }, { side: 1, windows: false }, { side: 2, openings: [d('metal', 1.57, 1.1, 2.2)] }, { side: 3, windows: false }] }))],
      inside,
    });
  };
  // </hospital>
  // <navybase>
  // A small Navy harbor base: a headquarters with a harbor control tower on its roof, a barracks, a mess hall, a boat shop
  // on the water, the pass office at the gate and a weapons magazine, each a building by itself on one lot. The ground
  // between them, from the gate to the pier: js/navy-carve.js; what stands on it: js/navy-3d.js. In meters from the lot's
  // front corner, as Q.NAVYBASE has them.
  const navyBase = () => {
    const X = -85, Y = -87, at = (a, b, c, d) => rect(a + X, b + Y, c + X, d + Y), FH = 4; let id = 0;
    const w = (x, up = 0, wide = 1.5, z = 1.95, h = 1.8, fh = FH) => ({ id: 'n' + ++id, kind: 'window', x: +x.toFixed(2), z: +(z + up * fh).toFixed(2), w: wide, h }), d = (door, x, wide, h = 2.4) => ({ id: 'n' + ++id, kind: 'door', door, x: +x.toFixed(2), z: h / 2, w: wide, h });
    // (an even row of windows along a wall on each of these floors, but not where a door is)
    const rows = (len, n, ups, skip = [], ...a) => ups.flatMap((up) => Array.from({ length: n }, (_, i) => (len * (i + 0.5)) / n).filter((x) => up || !skip.some((q) => Math.abs(q - x) < 1.9)).map((x) => w(x, up, ...a)));
    const brick = { wallMaterial: 'brick', wallColor: '#9c5f49', trimColor: '#e8e2d4', windowStyle: 'double-hung-1over1' }, gray = { wallMaterial: 'metal', wallColor: '#8f9ba3', trimColor: '#dfe3e4', windowStyle: 'ribbon' }, all = [0, 1, 2];
    const stand = (sid, name, box, more) => ({ id: sid, name, on: '', detached: true, footprint: at(...box), floors: 1, floorHeight: FH, roof: 'parapet', ...brick, features: [], ...more });
    // (its rooms, in meters from the headquarters' own front corner)
    const N = (r) => [r[0] - 20, r[1] - 9, r[2] - 20, r[3] - 9].map((v) => +v.toFixed(2)), B = (r) => [-13 - r[2], 17 + r[1], -13 - r[0], 17 + r[3]], Z = (zid, floor, name, place, r, face, more) => ({ id: zid, floor, name, place, rect: N(r), face, seed: +zid.slice(1), ...more }), old = (zid, name, place, r, face, more) => Z(zid, -1, name, place, B(r), face, more);
    const hall = (zid, floor, name, r, more) => ({ id: zid, floor, hall: true, name, rect: N(r), seed: +zid.slice(1), ...more }), rest = (zid, floor, name, r) => Z(zid, floor, name, null, r, 's', { own: true, areas: [{ id: 'a1', type: 'restroom', rect: N(r) }] }), shaft = (zid, kind, name, r, to) => ({ id: zid, floor: -1, to, shaft: kind, name, rect: N(r), face: 's', seed: +zid.slice(1) });
    const core = (f, n, z) => [hall('h' + n, f, 'Main hall', [0, 7.6, 40, 10.2]), hall('h' + (n + 1), f, 'Side hall', [10.2, 10.2, 12.4, 18]), hall('h' + (n + 2), f, 'Landing', [0, 10.2, 3, 12]), hall('h' + (n + 3), f, 'Landing', [36.8, 10.2, 40, 11.8]), rest('z' + z, f, 'Women’s restroom', [5.95, 10.2, 8.05, 12.6]), rest('z' + (z + 1), f, 'Men’s restroom', [8.05, 10.2, 10.2, 12.6])], under = { of: 'tunnel' };
    // (the other buildings' rooms, each in meters from its building's own front corner; [kind, rect] an area drawn by hand)
    const from = (cx, cy) => {
      const R = (r) => [r[0] + cx - 65, r[1] + cy - 78, r[2] + cx - 65, r[3] + cy - 78], ar = (m) => (m && m.areas ? { ...m, areas: m.areas.map(([type, r], i) => ({ id: 'a' + (i + 1), type, rect: N(R(r)) })) } : m);
      return { room: (n, f, name, place, r, face, more) => Z('z' + n, f, name, place, R(r), face, ar(more)), way: (n, f, name, r) => hall('h' + n, f, name, R(r)), wash: (n, f, name, r, face, more) => Z('z' + n, f, name, null, R(r), face, ar({ own: true, areas: [['restroom', r]], ...more })), up: (n, kind, name, r, face, to) => ({ ...shaft('s' + n, kind, name, R(r), to), floor: 0, face }) };
    };
    // the barracks: where the crew relax and wash on the ground floor, bedrooms for two with a bathroom each above
    const barracks = () => {
      const { room, way, wash, up } = from(10, 50), out = [];
      for (const f of all) out.push(way(61 + f * 2, f, 'Main hall', [0, 6.8, 44, 9.2]), way(62 + f * 2, f, 'Side hall', [5.9, 9.2, 7.6, 16]), room(201 + f, f, 'Linens and cleaning', 'barracks-supplies', [3.05, 11.3, 5.9, 16], 'e'));
      out.push(room(210, 0, 'TV lounge', 'barracks-lounge', [0, 0, 8.8, 6.8], 'n'), room(211, 0, 'Game room', 'barracks-games', [8.8, 0, 17.6, 6.8], 'n'), room(212, 0, 'Barracks lobby', 'barracks-lobby', [17.6, 0, 26.4, 6.8], 's', { at: 0.5 }), room(213, 0, 'Study hall', 'study-hall', [26.4, 0, 35.2, 6.8], 'n'), room(214, 0, 'Bikes and boards', 'bikes-and-boards', [35.2, 0, 39.6, 6.8], 'n'), room(215, 0, 'Laundry', 'barracks-laundry', [39.6, 0, 44, 6.8], 'n'),
        room(216, 0, 'Bunk bay', 'bunk-bay', [7.6, 9.2, 19.8, 16], 's'), room(217, 0, 'Locker room', 'navy-lockers', [19.8, 9.2, 26, 16], 's'), room(218, 0, 'Showers', 'navy-showers', [26, 9.2, 33.4, 16], 's'), wash(219, 0, 'Women’s restroom', [33.4, 9.2, 35.5, 16], 's'), wash(220, 0, 'Men’s restroom', [35.5, 9.2, 37.6, 16], 's'), room(221, 0, 'Cleaning gear', 'barracks-supplies', [37.6, 9.2, 41, 16], 's'));
      for (const f of [1, 2]) {
        for (let i = 0; i < 10; i++) { const a = +(4.4 * i).toFixed(2), b = +(a + 4.4).toFixed(2), m = +(a + 2.2).toFixed(2), e = i % 2; out.push(room(230 + (f - 1) * 20 + i, f, `Room ${f + 1}0${i}`.replace('00', '10'), 'barracks-room', [a, 0, b, 6.8], 'n', { at: e ? 0.26 : 0.74, doorway: 0.95, areas: [['barracks bedroom', [a, 0, b, 4.6]], ['barracks entry', e ? [a, 4.6, m, 6.8] : [m, 4.6, b, 6.8]], ['restroom', e ? [m, 4.6, b, 6.8] : [a, 4.6, m, 6.8]]] })); }
        out.push(room(240 + (f - 1) * 20, f, 'Lounge and kitchen', 'navy-kitchen', [7.6, 9.2, 16, 16], 's'));
        for (let i = 0; i < 6; i++) { const w9 = 25 / 6, a = +(16 + w9 * i).toFixed(2), b = +(16 + w9 * (i + 1)).toFixed(2), m = +(a + 2.1).toFixed(2), e = i % 2; out.push(room(241 + (f - 1) * 20 + i, f, `Room ${f + 1}${11 + i}`, 'barracks-room', [a, 9.2, b, 16], 's', { at: e ? 0.26 : 0.74, doorway: 0.95, areas: [['barracks bedroom', [a, 11.4, b, 16]], ['barracks entry', e ? [a, 9.2, m, 11.4] : [m, 9.2, b, 11.4]], ['restroom', e ? [m, 9.2, b, 11.4] : [a, 9.2, m, 11.4]]] })); }
      }
      out.push(up(4, 'stairwell', 'Stairs', [0.2, 9.2, 3, 15], 's', 2), up(5, 'stairwell', 'Stairs', [41, 9.2, 43.8, 15], 's', 2), up(6, 'lift', 'Elevator', [3.05, 9.2, 5.9, 11.3], 's', 2)); return out;
    };
    // the mess hall: the crew's tables and the galley, the chiefs' own mess, a store and a barber; the gym and the clinic above
    const messHall = () => {
      const { room, way, wash, up } = from(117, 46), out = [];
      for (const f of [0, 1]) out.push(way(71 + f * 2, f, 'Main hall', [22, 0, 24.4, 24]), way(72 + f * 2, f, 'Back hall', [24.4, 21.4, 33.9, 24]), wash(271 + f * 2, f, 'Women’s restroom', [30.2, 18.6, 32.4, 21.4], 'n'), wash(272 + f * 2, f, 'Men’s restroom', [32.4, 18.6, 36, 21.4], 'n', { at: 0.21 }));
      out.push(room(281, 0, 'Mess hall', 'navy-mess', [0, 0, 22, 15], 'e', { at: 0.32, areas: [['mess tables', [0, 0, 22, 10]], ['mess line', [0, 10, 22, 15]]] }), room(282, 0, 'Galley', 'navy-galley', [0, 15, 22, 24], 'e'), room(283, 0, 'Base store', 'truck-store', [24.4, 0, 36, 9.5], 'w', { only: ['checkout', 'snack aisles', 'cooler wall', 'coffee and fountain', 'storage', "travelers' goods"] }), room(284, 0, 'Barber', 'barber-shop', [24.4, 9.5, 36, 13], 'w'), room(285, 0, 'Chiefs’ mess', 'chiefs-mess', [24.4, 13, 36, 18.6], 'w'),
        room(286, 1, 'Gym', 'navy-gym', [0, 0, 22, 10.5], 'e'), room(287, 1, 'Mat room', 'navy-mat-room', [0, 10.5, 22, 17], 'e'), room(288, 1, 'Women’s lockers', 'navy-showers', [0, 17, 22, 20.5], 'e'), room(289, 1, 'Men’s lockers', 'navy-showers', [0, 20.5, 22, 24], 'e'), room(290, 1, 'Clinic check-in', 'base-clinic-desk', [24.4, 0, 36, 5.5], 'w'), room(291, 1, 'Counselor', 'navy-counselor', [24.4, 5.5, 36, 9], 'w'), room(292, 1, 'Clinic', 'base-clinic', [24.4, 9, 36, 13.6], 'w'), room(293, 1, 'Dentist', 'base-dentist', [24.4, 13.6, 36, 18.6], 'w'),
        up(7, 'stairwell', 'Stairs', [24.4, 18.6, 30.2, 21.4], 'w', 1), up(8, 'lift', 'Elevator', [33.9, 21.4, 36, 24], 'w', 1)); return out;
    };
    // the boat shop: two bays open to the roof at the water, the divers, the crews' ready room, workshops along the front
    const boatShop = () => {
      const { room, way, wash } = from(117, 84);
      return [way(81, 0, 'Shop hall', [0, 6.6, 40, 9]), room(301, 0, 'Boat bays', 'boat-bays', [0, 9, 23.5, 24], 's', { tall: 2, dock: true }), room(302, 0, 'Dive locker', 'dive-locker', [23.5, 9, 32.5, 24], 's'), room(303, 0, 'Ready room', 'boat-ready-room', [32.5, 9, 40, 17], 's'), room(304, 0, 'Boat gear', 'boat-gear', [32.5, 17, 40, 24], 'n', { at: 0.53 }),
        room(305, 0, 'Engine shop', 'engine-shop', [0, 0, 9, 6.6], 'n'), room(306, 0, 'Machine shop', 'machine-shop', [9, 0, 17, 6.6], 'n'), room(307, 0, 'Paint and fiberglass', 'boat-paint-shop', [17, 0, 23.4, 6.6], 'n'), room(308, 0, 'Rope and rigging', 'rope-loft', [23.4, 0, 31, 6.6], 'n'), room(309, 0, 'Break room', 'navy-break', [31, 0, 36, 6.6], 'n'), wash(310, 0, 'Women’s restroom', [36, 0, 38, 6.6], 'n'), wash(311, 0, 'Men’s restroom', [38, 0, 40, 6.6], 'n')];
    };
    const gate = () => { const p = from(97, 13), m = from(40, 84); return [p.room(321, 0, 'Pass office', 'pass-office', [0, 0, 7.4, 8], 's'), p.room(322, 0, 'Guard room', 'gate-guard-room', [7.4, 0, 12, 8], 'e', { at: 0.5 }), m.room(331, 0, 'Weapons magazine', 'weapons-magazine', [0, 0, 10, 7], 's', { at: 0.5 })]; };
    const inside = [
      ...core(0, 1, 1), Z('z3', 0, 'Server room', 'server-room', [3, 12.6, 10.2, 18], 'e'), Z('z4', 0, 'Personnel office', 'navy-personnel', [0, 0, 9.5, 7.6], 'n'), Z('z5', 0, 'Duty office', 'duty-office', [9.5, 0, 15.5, 7.6], 'n'), Z('z6', 0, 'Quarterdeck', 'quarterdeck', [15.5, 0, 24.5, 7.6], 's', { at: 0.5 }), Z('z7', 0, 'Chapel', 'navy-chapel', [24.5, 0, 33.5, 7.6], 'n'),
      Z('z8', 0, 'Classroom', 'navy-classroom', [33.5, 0, 40, 7.6], 'n'), Z('z9', 0, 'Armory', 'navy-armory', [12.4, 10.2, 18.4, 18], 's'), Z('z10', 0, 'Holding cells', 'navy-brig', [18.4, 10.2, 30, 18], 's'), Z('z11', 0, 'Security office', 'base-security', [30, 10.2, 36.8, 18], 's'),
      ...core(1, 11, 21), Z('z23', 1, 'Night bunks', 'night-bunks', [3, 12.6, 10.2, 18], 'e'), Z('z24', 1, 'Briefing room', 'navy-briefing', [0, 0, 12.5, 7.6], 'n'), Z('z25', 1, 'Charts and plans', 'charts-and-plans', [12.5, 0, 21.5, 7.6], 'n'), Z('z26', 1, 'Intelligence office', 'navy-intelligence', [21.5, 0, 30.5, 7.6], 'n'), Z('z27', 1, 'Meeting room', 'navy-meeting-room', [30.5, 0, 40, 7.6], 'n'),
      Z('z28', 1, 'Command room', 'command-room', [12.4, 10.2, 28, 18], 's'), Z('z29', 1, 'Radio room', 'navy-radio-room', [28, 10.2, 32.8, 18], 's'), Z('z30', 1, 'Secure files', 'secure-files', [32.8, 10.2, 36.8, 18], 's'),
      ...core(2, 21, 41), Z('z43', 2, 'Records', 'navy-records', [3, 12.6, 10.2, 18], 'e'), Z('z44', 2, 'Operations office', 'navy-operations', [0, 0, 12.5, 7.6], 'n'), Z('z45', 2, 'Second in command', 'navy-senior-office', [12.5, 0, 21.5, 7.6], 'n'), Z('z46', 2, 'Officers’ wardroom', 'wardroom', [21.5, 0, 33.5, 7.6], 'n'), Z('z47', 2, 'Master chief', 'navy-senior-office', [33.5, 0, 40, 7.6], 'n'),
      Z('z48', 2, 'Captain’s office', 'captains-office', [12.4, 10.2, 22, 18], 's'), Z('z49', 2, 'Legal office', 'navy-legal', [22, 10.2, 29, 18], 's'), Z('z50', 2, 'Photo and press room', 'navy-press', [29, 10.2, 36.8, 18], 's'),
      // (the harbor control tower, the way out on the roof at the foot of it)
      hall('h31', 3, 'Roof landing', [30.2, 8.2, 39.8, 11.8]), Z('z61', 3, 'Radar and radio gear', 'radar-room', [30.2, 11.8, 36.8, 17.8], 's'), hall('h32', 4, 'Landing', [36.8, 8.2, 39.8, 11.8]), Z('z62', 4, 'Harbor control', 'harbor-control', [30.2, 8.2, 36.8, 17.8], 'e', { at: 0.19 }),
      // (the basement, and the way through to the old harbor battery)
      ...core(-1, 41, 71), Z('z73', -1, 'Water and pumps', 'navy-pumps', [3, 12.6, 10.2, 18], 'e'), Z('z74', -1, 'Boilers', 'mechanical-room', [0, 0, 12, 7.6], 'n'), Z('z75', -1, 'Generator', 'navy-generator', [12, 0, 20, 7.6], 'n'), Z('z76', -1, 'Main stores', 'base-stores', [20, 0, 32, 7.6], 'n'), Z('z77', -1, 'Old records', 'cold-case-store', [32, 0, 40, 7.6], 'n'),
      Z('z78', -1, 'Firing range', 'firing-range', [12.4, 10.2, 26, 18], 's'), Z('z79', -1, 'Tunnel door', 'tunnel-landing', [26, 10.2, 31, 18], 's', { through: true }), Z('z80', -1, 'Emergency stores', 'emergency-stores', [31, 10.2, 36.8, 18], 's'),
      hall('h51', -1, 'Tunnel', [27.2, 18, 29.6, 23.4], under), hall('h52', -1, 'Tunnel', [-13, 23.4, 29.6, 25.6], under), hall('h53', -1, 'Battery tunnel', [-47, 23.4, -13, 25.6], under),
      old('z91', 'Guard post', 'bunker-guard-post', [0, 0, 4, 6.4], 'n'), old('z92', 'Plotting room', 'plotting-room', [4, 0, 15, 6.4], 'n'), old('z93', 'Phone exchange', 'phone-exchange', [15, 0, 20, 6.4], 'n'), old('z94', 'Battery officer', 'battery-officer', [20, 0, 25, 6.4], 'n'), old('z95', 'Shell store', 'shell-store', [25, 0, 34, 6.4], 'n'),
      old('z96', 'Old generator', 'old-generator', [0, 8.6, 6, 15], 's'), old('z97', 'Old bunks', 'bunker-bunks', [6, 8.6, 15, 15], 's'), old('z98', 'Old galley', 'bunker-galley', [15, 8.6, 21, 15], 's'), old('z99', 'Old washroom', 'bunker-washroom', [21, 8.6, 25, 15], 's'), old('z100', 'Powder store', 'powder-store', [25, 8.6, 34, 15], 's'), old('z101', 'Gun battery', 'gun-battery', [34, 0, 46, 15], 'e', { at: 0.5 }),
      ...barracks(), ...messHall(), ...boatShop(), ...gate(),
      shaft('s1', 'stairwell', 'Stairs', [0.2, 12, 3, 17.8], 2), shaft('s2', 'stairwell', 'Stairs', [36.8, 11.8, 39.6, 17.6], 4), shaft('s3', 'lift', 'Elevator', [3.05, 10.2, 5.9, 12.3], 2),
    ];
    // (the headquarters' windows where its rooms have them: none on the server room, the guns, the watch or the secret files)
    const on = (l, ups, ...a) => ups.flatMap((up) => l.map((x) => w(x, up, ...a))), front = [2, 5, 8, 11, 14, 17, 23, 26, 29, 32, 35, 38], behind = (l) => l.map((x) => 40 - x), dug = (sid, name, r) => ({ id: sid, name, on: '', buried: true, footprint: at(65 + r[0], 78 + r[1], 65 + r[2], 78 + r[3]), floors: 1, floorHeight: FH });
    return Object.assign({}, base, {
      id: 'd-navy-base', name: 'Navy harbor base', buildingType: 'civic-navy-base', frontSide: 0, floors: 3, floorHeight: FH, roof: 'parapet', parking: false, grounds: 'navybase', insideStyle: 'bluegold', ...brick, features: ['ac-units'], footprint: at(65, 78, 105, 96),
      facadeRules: [
        { side: 0, openings: [d('double-glass', 20, 2.4, 2.6), ...on(front, all), ...on([20], [1, 2])] }, { side: 1, openings: on([2, 5.4, 8.9], all) },
        { side: 2, openings: [d('metal', 40 - 11.3, 1.1, 2.2), ...on([11.3].map((x) => 40 - x), [1, 2]), ...on(behind([20.4, 23.9, 27.4]), [0], 1.4, 3, 0.7), ...on(behind([31.8, 35]), [0]), ...on(behind([5, 8.2]), [1, 2]), ...on(behind([14.4, 17.2, 20, 23.8, 27.2, 30.9, 34.6]), [2])] }, { side: 3, openings: on([18 - 8.9, 18 - 5.4, 18 - 2], all) },
      ],
      sections: [
        stand('barracks', 'Barracks', [10, 50, 54, 66], { floors: 3, features: ['ac-units'], facadeRules: [{ side: 0, openings: [d('double-glass', 22, 2, 2.4), ...on(Array.from({ length: 10 }, (_, i) => 2.2 + 4.4 * i), all)] }, { side: 1, openings: on([2.3, 8, 12.4], all) }, { side: 2, openings: [d('metal', 44 - 6.75, 1.1, 2.2), ...on([44 - 6.75], [1, 2]), ...on([10, 13.6, 17.6].map((x) => 44 - x), [0]), ...on([22.9, 27.6, 31.6].map((x) => 44 - x), [0], 1.4, 3, 0.7), ...on([10, 13.6, 18.08, 22.25, 26.42, 30.58, 34.75, 38.92].map((x) => 44 - x), [1, 2])] }, { side: 3, openings: on([16 - 12.4, 16 - 8, 16 - 2.3], all) }] }),
        stand('mess', 'Mess hall', [117, 46, 153, 70], { floors: 2, features: ['ac-units', 'kitchen-exhaust'], facadeRules: [{ side: 0, openings: [d('double-glass', 23.2, 2, 2.4), ...on([2, 5.1, 8.2, 11.3, 14.4, 17.5, 20.3, 26.4, 29.2, 32, 34.7], [0, 1]), ...on([23.2], [1])] }, { side: 1, openings: on([2.7, 7.2, 11.3, 16.1], [0, 1]) }, { side: 2, openings: [d('double-metal', 36 - 27, 1.9, 2.3), ...on([3, 6.5, 10, 13.5, 17, 20].map((x) => 36 - x), [0, 1], 1.5, 2.9, 0.8), ...on([23.2].map((x) => 36 - x), [0, 1]), ...on([27, 31].map((x) => 36 - x), [1])] }, { side: 3, openings: [...on([2.5, 6, 8.6, 12.7].map((y) => 24 - y), [0, 1]), ...on([18.7, 22.2].map((y) => 24 - y), [0, 1], 1.5, 2.9, 0.8)] }] }),
        stand('shop', 'Boat shop', [117, 84, 157, 108], { floorHeight: 9, ...gray, roof: 'gable', features: [], facadeRules: [
          { side: 0, openings: [...rows(40, 8, [0], [], 2.2, 6.9, 1.2), ...on([2.6, 6.4, 11, 15, 20.2, 25.4, 29, 33.5], [0], 1.8)] }, { side: 1, openings: [...rows(24, 4, [0], [], 2.2, 6.9, 1.2), d('metal', 7.8, 1.1, 2.2), ...on([13], [0], 2)] },
          { side: 2, openings: [d('rollup', 40 - 6, 9, 7), d('rollup', 40 - 17.4, 9, 7), d('metal', 40 - 28, 1.1, 2.2), ...on([25.4, 30.6].map((x) => 40 - x), [0], 1.4, 2.9, 0.9), d('rollup', 40 - 36.5, 3, 3.2)] }, { side: 3, openings: [...rows(24, 4, [0], [], 2.2, 6.9, 1.2), d('metal', 24 - 7.8, 1.1, 2.2)] }] }),
        stand('pass', 'Pass office', [97, 13, 109, 21], { facadeRules: [{ side: 0, openings: [w(1.4), d('double-glass', 3.5, 1.8, 2.3), w(5.7), w(9.7)] }, { side: 1, openings: [d('metal', 4, 1.1, 2.2), w(1.7), w(6.4)] }, { side: 2, openings: [w(2.4), w(8.4)] }, { side: 3, openings: [d('metal', 6.4, 1, 2.2), w(2.4, 0, 2)] }] }),
        stand('magazine', 'Weapons magazine', [40, 84, 50, 91], { roof: 'flat', wallMaterial: 'concrete', wallColor: '#a7a69c', facadeRules: [{ side: 0, openings: [d('double-metal', 5, 2, 2.4)] }, { side: 1, windows: false }, { side: 2, windows: false }, { side: 3, windows: false }] }),
        { id: 'tower', name: 'Harbor control tower', on: 'main', footprint: at(95.2, 86.2, 104.8, 95.8), floors: 2, floorHeight: FH, roof: 'parapet', ...brick, windowStyle: 'ribbon', features: [], facadeRules: [
          { side: 0, openings: [w(3.3, 1, 6.3, 2.1, 2.2), w(8.15, 1, 2.5, 2.1, 2.2), d('metal', 3, 1.1, 2.2), w(6), w(8.2)] }, { side: 1, openings: [w(1.85, 1, 3.1, 2.1, 2.2), w(6.6, 1, 5.4, 2.1, 2.2), w(1.85)] }, { side: 2, openings: [w(1.6, 1, 2.5, 2.1, 2.2), w(6.3, 1, 6.3, 2.1, 2.2)] }, { side: 3, openings: [w(4.8, 1, 8.9, 2.1, 2.2), w(7.8)] }] },
        dug('tunnel', 'Tunnel', [-13, 23.4, 29.6, 25.6]), dug('tunnel-end', 'Tunnel door', [27.2, 18, 29.6, 23.4]), dug('bunker', 'Old harbor battery', [-59, 17, -13, 32]),
      ],
      inside,
    });
  };
  // </navybase>
  MB.defaults.civicDesigns = () => {
    n = 0;
    return [
      Object.assign({}, base, {
        id: 'd-police-small', name: 'Police station (small)', buildingType: 'civic-police-station',
        footprint: rect(-12, -7, 12, 7), floors: 1, floorHeight: 4.2, roof: 'parapet', setback: 14,
        wallMaterial: 'brick', windowStyle: 'small-punched', features: ['portico', 'ac-units'],
        facadeRules: [
          { side: 0, door: 0.5, doorType: 'double-glass' },
          // the sally port: a roll-up door the cruisers drive in by, a side door and a window
          { side: 1, openings: [win(2.6, 2.3, 1.2, 1.4), door('metal', 5.6, 1.0, 2.2), door('rollup', 10, 3.6, 3.4)] },
          { side: 2, door: 0.25, doorType: 'metal' },
        ],
        insideStyle: 'bluegold', inside: smallPoliceRooms(),
      }),
      policeStation(),
      townHall('small'), townHall('medium'), townHall('large'),
      Object.assign({}, base, {
        id: 'd-fire-small', name: 'Fire station (small)', buildingType: 'civic-fire-station',
        footprint: rect(-11, -8, 11, 8), floors: 1, floorHeight: 5.4, roof: 'parapet', setback: 14,
        wallMaterial: 'brick', windowStyle: 'double-hung-1over1',
        facadeRules: [
          // two engine bays and the office beside them
          { side: 0, openings: [door('engine', 4, 3.8, 4.2), door('engine', 9, 3.8, 4.2), win(13.2, 2.1, 1.4, 1.6), door('glass', 15.6, 1.0, 2.3), win(18.6, 2.1, 1.4, 1.6)] },
          { side: 2, door: 0.8, doorType: 'metal' },
        ],
        insideStyle: 'burgundy', inside: smallFireRooms(),
      }),
      fireStation(),
      Object.assign({}, base, {
        id: 'd-hospital-small', name: 'Hospital (small)', buildingType: 'civic-hospital',
        footprint: rect(-22, -10, 22, 10), floors: 2, floorHeight: 4.2, roof: 'parapet', setback: 20,
        wallMaterial: 'brick-veneer', windowStyle: 'ribbon', features: ['portico', 'ac-units'],
        facadeRules: [
          { side: 0, door: 0.5, doorType: 'double-glass' },
          // the emergency entrance on the side
          { side: 1, openings: [win(3, 2.2, 3, 1.4), door('double-glass', 9, 1.9, 2.3), win(15, 2.2, 3, 1.4), win(3, 6.4, 3, 1.4), win(9, 6.4, 3, 1.4), win(15, 6.4, 3, 1.4)] },
          { side: 2, openings: [win(6, 2.2, 6, 1.4), win(16, 2.2, 6, 1.4), door('double-metal', 26, 1.8, 2.2), win(36, 2.2, 6, 1.4), win(6, 6.4, 6, 1.4), win(16, 6.4, 6, 1.4), win(28, 6.4, 6, 1.4), win(38, 6.4, 6, 1.4)] },
        ],
        insideStyle: 'lagoon', inside: smallHospitalRooms(),
      }),
      hospital(),
      yachtClub(),
      navyBase(),
      MB.airport.design(base),
      smallSchool(),
      museum(),
    ];
  };
})();
