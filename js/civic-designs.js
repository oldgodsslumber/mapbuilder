// Premade designs every map starts with in the Building Designer: a police station, a fire
// station and a hospital, each small and large. They are ordinary designs (see designer.js for the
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
    ];
  };
})();
