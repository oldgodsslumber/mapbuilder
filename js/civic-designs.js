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
      }),
      Object.assign({}, base, {
        id: 'd-police-large', name: 'Police station (large)', buildingType: 'civic-police-station',
        footprint: rect(-20, -9, 20, 9), floors: 2, floorHeight: 4, roof: 'parapet', setback: 16,
        wallMaterial: 'brick', windowStyle: 'small-punched', features: ['portico', 'ac-units'],
        facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
        sections: [
          {
            // the vehicle bay out back, its roll-up doors facing the side of the lot
            id: 'ds-police-bay', name: 'Vehicle bay', on: '', footprint: rect(6, 9, 20, 21), floors: 1, floorHeight: 4.6, roof: 'flat',
            facadeRules: [
              { side: 0, windows: false },
              { side: 1, openings: [door('rollup', 3.6, 3.6, 3.6), door('rollup', 8.6, 3.6, 3.6)] },
              { side: 3, door: 0.5, doorType: 'metal' },
            ],
          },
        ],
      }),
      Object.assign({}, base, {
        id: 'd-fire-small', name: 'Fire station (small)', buildingType: 'civic-fire-station',
        footprint: rect(-11, -8, 11, 8), floors: 1, floorHeight: 5.4, roof: 'parapet', setback: 14,
        wallMaterial: 'brick', windowStyle: 'double-hung-1over1',
        facadeRules: [
          // two engine bays and the office beside them
          { side: 0, openings: [door('engine', 4, 3.8, 4.2), door('engine', 9, 3.8, 4.2), win(13.2, 2.1, 1.4, 1.6), door('glass', 15.6, 1.0, 2.3), win(18.6, 2.1, 1.4, 1.6)] },
          { side: 2, door: 0.8, doorType: 'metal' },
        ],
      }),
      Object.assign({}, base, {
        id: 'd-fire-large', name: 'Fire station (large)', buildingType: 'civic-fire-station',
        footprint: rect(-17, -10, 7, 10), floors: 1, floorHeight: 5.6, roof: 'parapet', setback: 16,
        wallMaterial: 'brick', windowStyle: 'double-hung-1over1',
        facadeRules: [
          { side: 0, openings: [door('engine', 3, 4, 4.4), door('engine', 9, 4, 4.4), door('engine', 15, 4, 4.4), door('engine', 21, 4, 4.4)] },
          { side: 1, windows: false },
          { side: 2, openings: [door('engine', 9, 4, 4.4), door('engine', 15, 4, 4.4), door('metal', 20.5, 1.0, 2.2)] },
        ],
        sections: [
          {
            // two floors of offices and crew quarters beside the bays
            id: 'ds-fire-quarters', name: 'Quarters', on: '', footprint: rect(7, -10, 19, 10), floors: 2, floorHeight: 4, roof: 'hip',
            facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }, { side: 3, windows: false }],
          },
          {
            // the hose-drying tower, standing up out of the bays' roof
            id: 'ds-fire-tower', name: 'Hose tower', on: 'main', footprint: rect(1.5, 4, 5.5, 8), floors: 3, floorHeight: 3.4, roof: 'hip',
            facadeRules: [],
          },
        ],
      }),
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
      }),
      Object.assign({}, base, {
        id: 'd-hospital-large', name: 'Hospital (large)', buildingType: 'civic-hospital',
        footprint: rect(-32, -16, 32, 16), floors: 3, floorHeight: 4.2, roof: 'flat', setback: 24,
        wallMaterial: 'concrete', windowStyle: 'ribbon', features: ['portico', 'ac-units'],
        facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
        sections: [
          {
            // the ward tower on the podium
            id: 'ds-hosp-tower', name: 'Ward tower', on: 'main', footprint: rect(-22, -8, 22, 8), floors: 5, floorHeight: 3.8, roof: 'parapet',
            facadeRules: [],
          },
          {
            // emergency: its own way in at the front, the ambulance bays down the side
            id: 'ds-hosp-er', name: 'Emergency', on: '', footprint: rect(32, -10, 48, 12), floors: 1, floorHeight: 5, roof: 'flat',
            facadeRules: [
              { side: 0, openings: [win(3.2, 2.4, 3.2, 1.6), door('double-glass', 8, 1.9, 2.3), win(12.8, 2.4, 3.2, 1.6)] },
              { side: 1, openings: [door('rollup', 6, 3.6, 3.6), door('rollup', 12, 3.6, 3.6), door('metal', 18, 1.0, 2.2)] },
              { side: 3, windows: false },
            ],
          },
        ],
      }),
      yachtClub(),
    ];
  };
})();
