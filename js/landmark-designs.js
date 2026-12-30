// Landmark designs: from real places for maps of Marblehead and the Coastal New England packs, and
// generic ones in the manner of Boston, Washington, New York, Chicago, New Orleans and old New
// England for their packs. Marblehead's:
// Marblehead Light, the beach café at Devereux Beach, its restrooms and its picnic shelter (three
// designs, each placed as a building of its own) and Marblehead High School. Outlines are traced from OpenStreetMap (© OpenStreetMap
// contributors, ODbL), turned so the side facing the street is the front, in metres around each
// design's origin. Heights and looks are fair guesses from what is published about them; they are
// ordinary designs, so they can be opened in the Building Designer and changed.
(function () {
  const MB = window.MB;
  // Big single buildings are drawn at 50-75% of true size (open-world game scale: ordinary
  // buildings stay true size, there are just fewer of them). k scales a traced outline about the origin.
  const scaled = (k, pts) => pts.map(([x, y]) => [Math.round(x * k * 100) / 100, Math.round(y * k * 100) / 100]);
  MB.defaults.HIGH_SCHOOL_SCALE = 0.6;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const base = { wallMaterial: null, wallColor: null, roofColor: null, trimColor: null, windowStyle: null, features: [], sections: [], parking: false, landmark: true };

  MB.defaults.landmarkDesigns = () => [
    // The 1895 iron skeleton light tower on Marblehead Neck: 105 ft (32 m), a stair cylinder in
    // eight leaning legs, brown to the gallery and black above (USCG Light List).
    Object.assign({}, base, {
      id: 'd-marblehead-light', name: 'Marblehead Light', buildingType: 'landmark',
      footprint: [[-4.8,-4.8],[4.8,-4.8],[4.8,4.8],[-4.8,4.8]], frontSide: 0, floors: 1, floorHeight: 3.5, roof: 'flat',
      structure: 'light-tower', towerHeight: 32, setback: 0, facadeRules: [],
    }),
    // The café at Devereux Beach: a one-storey shingled building facing the parking lot, its back
    // to the beach.
    Object.assign({}, base, {
      id: 'd-devereux-beach-cafe', name: 'Devereux Beach café', buildingType: 'cne-seafood-shack',
      footprint: [[6.62,7.41],[-9.67,7.63],[-9.75,-2.02],[3.19,-2.08],[3.17,-5.48],[6.45,-5.45]], frontSide: 2, floors: 1, floorHeight: 3.4, roof: 'hip', setback: 6,
      wallMaterial: 'shingle', windowStyle: 'picture', trimColor: '#ffffff',
      facadeRules: [{ side: 2, door: 0.5, doorType: 'glass' }, { side: 0, door: 0.3 }],
    }),
    // Its restrooms: a small gabled block, 9.3 x 4 m, the door on the long side.
    Object.assign({}, base, {
      id: 'd-devereux-restrooms', name: 'Devereux Beach restrooms', buildingType: 'landmark',
      footprint: [[-4.66,-2],[4.66,-2],[4.66,2],[-4.66,2]], frontSide: 0, floors: 1, floorHeight: 3, roof: 'gable', setback: 0,
      wallMaterial: 'shingle', trimColor: '#ffffff',
      facadeRules: [{ side: 0, door: 0.5 }],
    }),
    // The picnic shelter by the beach: a small hipped roof on posts over two benches and a picnic table.
    Object.assign({}, base, {
      id: 'd-devereux-shelter', name: 'Devereux Beach picnic shelter', buildingType: 'landmark',
      footprint: [[-2.7,-2.2],[2.7,-2.2],[2.7,2.2],[-2.7,2.2]], frontSide: 0, floors: 1, floorHeight: 2.6, roof: 'hip', setback: 0,
      structure: 'shelter', benches: 'picnic', trimColor: '#ffffff', facadeRules: [],
    }),
    // Marblehead High School, 2 Humphrey Street (opened 2003): brick, two tall storeys round
    // courtyards and a curved south front, the gymnasium block rising over its north end. Traced at
    // true size (about 195 x 145 m), drawn at 60% so it sits right beside true-size houses.
    Object.assign({}, base, {
      id: 'd-marblehead-high-school', name: 'Marblehead High School', buildingType: 'civic-school',
      footprint: scaled(MB.defaults.HIGH_SCHOOL_SCALE, [[-9.99,-27.54],[-10.92,-67.62],[2.2,-67.64],[2.16,-77.82],[24.96,-77.86],[25.12,-40.42],[28.4,-40.34],[28.21,-32.58],[30.75,-30.49],[40.62,-22.32],[54.58,-39.18],[69.73,-26.66],[67.72,-24.23],[70.82,-21.66],[43.76,10.97],[82.53,43.02],[79.25,46.99],[82.08,49.3],[76.74,55.81],[73.78,53.37],[67.39,61.14],[20.6,22.86],[22.46,20.5],[15.59,15.07],[19.67,9.78],[9.65,2.07],[7.1,4.09],[8.2,5.48],[3.34,9.11],[-5.02,14.37],[-13.86,18.74],[-21.23,21.6],[-30.74,24.31],[-38.5,25.79],[-48.35,26.74],[-58.24,26.7],[-68.07,25.67],[-77.76,23.66],[-85.33,21.35],[-85.36,18.79],[-96.69,18.87],[-96.82,7.36],[-112.08,7.47],[-112.52,-33.6],[-43.05,-34.18],[-42.89,-26.86]]), frontSide: 43, floors: 2, floorHeight: 4.2, roof: 'parapet', setback: 12, parking: true,
      wallMaterial: 'brick', windowStyle: 'ribbon', features: ['ac-units'],
      facadeRules: [{ side: 43, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-mhs-gym', name: 'Gymnasium', on: 'main', footprint: scaled(MB.defaults.HIGH_SCHOOL_SCALE, [[-10.92,-67.62],[2.2,-67.64],[2.16,-77.82],[24.96,-77.86],[25.12,-40.42],[-10.2,-40.4]]), floors: 1, floorHeight: 4.6, roof: 'flat', facadeRules: [] },
      ],
    }),
    // An antler arch, as at each corner of the Town Square in Jackson, Wyoming (George Washington
    // Memorial Park, the first put up in 1960): elk antlers shed on the National Elk Refuge, piled
    // into an arch over the walk into the park. Size a fair guess: about 5.5 m high, an opening
    // about 3.8 m wide.
    Object.assign({}, base, {
      id: 'd-jackson-antler-arch', name: 'Town Square antler arch', buildingType: 'landmark',
      footprint: [[-3.2,-0.9],[3.2,-0.9],[3.2,0.9],[-3.2,0.9]], frontSide: 0, floors: 1, floorHeight: 3, roof: 'flat',
      structure: 'antler-arch', archHeight: 5.5, setback: 0, facadeRules: [],
    }),
    // Boston landmarks (the Boston regional packs): generic designs in the manner of the city's
    // buildings, copied from none. Big civic buildings are drawn at about 60-70% of true size.
    // A Federal-style statehouse: a red-brick block with a grand white portico, a gold-leafed dome
    // on a drum and a lantern, lower brick wings either side.
    Object.assign({}, base, {
      id: 'd-bos-statehouse', name: 'Gold-domed statehouse', buildingType: 'landmark',
      footprint: rect(-17, -11, 17, 11), frontSide: 0, floors: 3, floorHeight: 5.2, roof: 'flat', setback: 16,
      wallMaterial: 'brick', wallColor: '#8a4a3a', trimColor: '#f2efe6', windowStyle: 'double-hung-6over6',
      features: ['gold-dome', 'portico', 'pediment'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-bos-sh-west', name: 'West wing', on: '', footprint: rect(-33, -7, -17, 11), floors: 3, floorHeight: 4.6, roof: 'flat', facadeRules: [] },
        { id: 'ds-bos-sh-east', name: 'East wing', on: '', footprint: rect(17, -7, 33, 11), floors: 3, floorHeight: 4.6, roof: 'flat', facadeRules: [] },
      ],
    }),
    // A granite obelisk on a hilltop square, a battle monument: 67 m in life, drawn at 70%; its
    // little granite lodge behind it.
    Object.assign({}, base, {
      id: 'd-bos-obelisk', name: 'Hilltop granite obelisk', buildingType: 'landmark',
      footprint: rect(-3.3, -3.3, 3.3, 3.3), frontSide: 0, floors: 1, floorHeight: 3, roof: 'flat',
      structure: 'obelisk', obeliskHeight: 47, setback: 10, wallMaterial: 'granite', wallColor: '#a8a6a0', facadeRules: [],
      sections: [
        { id: 'ds-bos-ob-lodge', name: 'Lodge', on: '', footprint: rect(-4.5, 9, 4.5, 15), floors: 1, floorHeight: 4.2, roof: 'gable', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
      ],
    }),
    // A Georgian brick meeting house on an old square: a gabled brick hall, a square brick tower at
    // its front, and the steeple stacked on it in stages to a tall spire.
    Object.assign({}, base, {
      id: 'd-bos-meeting-house', name: 'Brick meeting house', buildingType: 'civic-church',
      footprint: rect(-8, -9, 8, 15), frontSide: 0, floors: 2, floorHeight: 5, roof: 'gable', setback: 6,
      wallMaterial: 'brick', wallColor: '#8a4a3a', trimColor: '#f2efe6', roofColor: '#3a3d42', windowStyle: 'arched',
      facadeRules: [{ side: 0, windows: false }],
      sections: [
        { id: 'ds-bos-mh-tower', name: 'Tower', on: '', footprint: rect(-3.2, -15.4, 3.2, -9), floors: 4, floorHeight: 4.6, roof: 'flat', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-bos-mh-belfry', wallMaterial: 'clapboard', wallColor: '#f2efe6', name: 'Belfry', on: 'ds-bos-mh-tower', footprint: rect(-2.5, -14.7, 2.5, -9.7), floors: 1, floorHeight: 4.4, roof: 'flat', facadeRules: [] },
        { id: 'ds-bos-mh-lantern', wallMaterial: 'clapboard', wallColor: '#f2efe6', name: 'Lantern and spire', on: 'ds-bos-mh-belfry', footprint: rect(-1.8, -14, 1.8, -10.4), floors: 1, floorHeight: 3.6, roof: 'flat', spire: 16, facadeRules: [] },
      ],
    }),
    // A granite market hall: a long two-storey hall (drawn at 60% of true length), a copper dome
    // over its middle pavilion and a grand portico on its front, a market under one roof.
    Object.assign({}, base, {
      id: 'd-bos-market-hall', name: 'Domed market hall', buildingType: 'landmark',
      footprint: rect(-9, -9, 9, 9), frontSide: 0, floors: 2, floorHeight: 7, roof: 'flat', setback: 10,
      wallMaterial: 'granite', wallColor: '#a8a6a0', trimColor: '#d8d4ca', roofColor: '#5f7f6f', windowStyle: 'arched',
      features: ['dome', 'portico', 'pediment'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-bos-mk-west', name: 'West hall', on: '', footprint: rect(-49, -7.5, -9, 7.5), floors: 2, floorHeight: 5, roof: 'gable', facadeRules: [{ side: 0, door: 0.3, doorType: 'glass' }, { side: 3, door: 0.5, doorType: 'double-glass' }] },
        { id: 'ds-bos-mk-east', name: 'East hall', on: '', footprint: rect(9, -7.5, 49, 7.5), floors: 2, floorHeight: 5, roof: 'gable', facadeRules: [{ side: 0, door: 0.7, doorType: 'glass' }, { side: 1, door: 0.5, doorType: 'double-glass' }] },
      ],
    }),
    // Washington landmarks (the DC packs): generic designs in the manner of the federal city,
    // copied from none, the big ones at 50-75% of true size.
    // A great domed hall (a legislature, a museum or a library): a white marble block with a
    // pedimented portico, lower wings either side, and a rotunda carrying a great dome ringed by
    // columns, about 90 m across.
    Object.assign({}, base, {
      id: 'd-dc-domed-hall', name: 'Great domed hall', buildingType: 'landmark',
      footprint: rect(-20, -16, 20, 16), frontSide: 0, floors: 3, floorHeight: 6, roof: 'flat', setback: 30,
      wallMaterial: 'limestone', wallColor: '#ece8de', trimColor: '#f4f1ea', roofColor: '#e8e4da', windowStyle: 'arched',
      features: ['portico', 'pediment'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-dc-dh-rotunda', name: 'Rotunda', on: 'main', footprint: rect(-12, -10, 12, 14), floors: 1, floorHeight: 6, roof: 'flat', features: ['great-dome'], facadeRules: [] },
        { id: 'ds-dc-dh-west', name: 'West wing', on: '', footprint: rect(-46, -12, -20, 12), floors: 3, floorHeight: 5.4, roof: 'flat', facadeRules: [] },
        { id: 'ds-dc-dh-east', name: 'East wing', on: '', footprint: rect(20, -12, 46, 12), floors: 3, floorHeight: 5.4, roof: 'flat', facadeRules: [] },
      ],
    }),
    // A temple memorial: a peristyle of columns on a stepped podium round a single room, at about
    // 75% of true size.
    Object.assign({}, base, {
      id: 'd-dc-temple-memorial', name: 'Temple memorial', buildingType: 'landmark',
      footprint: rect(-26, -17, 26, 17), frontSide: 0, floors: 1, floorHeight: 3, roof: 'flat',
      structure: 'colonnade', colonnadeHeight: 17, setback: 20, wallMaterial: 'limestone', wallColor: '#ece8de', trimColor: '#f4f1ea', facadeRules: [],
      sections: [
        { id: 'ds-dc-tm-room', name: 'Room', on: '', footprint: rect(-14, -7, 14, 9), floors: 1, floorHeight: 15, roof: 'flat', facadeRules: [{ side: 0, windows: false }, { side: 1, windows: false }, { side: 2, windows: false }, { side: 3, windows: false }] },
      ],
    }),
    // A marble obelisk monument: a plain shaft with a pyramid tip, 100 m (the real kind is near
    // 170 m: drawn at 60%).
    Object.assign({}, base, {
      id: 'd-dc-obelisk', name: 'Marble obelisk monument', buildingType: 'landmark',
      footprint: rect(-6, -6, 6, 6), frontSide: 0, floors: 1, floorHeight: 3, roof: 'flat',
      structure: 'obelisk', obeliskHeight: 100, setback: 30, wallMaterial: 'limestone', wallColor: '#ece8de', facadeRules: [],
    }),
    // New York landmarks (the NYC packs): generic designs in the manner of the city's, copied from
    // none; big ones at about 60-66% of true size.
    // An Art Deco spire tower: a limestone base block, a shaft set back over it, a crown of stepped
    // metal arches and a needle spire, 210 m (the real kind is about 320 m).
    Object.assign({}, base, {
      id: 'd-nyc-deco-spire', name: 'Art Deco spire tower', buildingType: 'landmark',
      footprint: rect(-21, -21, 21, 21), frontSide: 0, floors: 18, floorHeight: 4, roof: 'flat', setback: 0,
      wallMaterial: 'stone', wallColor: '#d4d0c6', trimColor: '#c9ccd1', windowStyle: 'double-hung-1over1',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-nyc-ds-shaft', name: 'Shaft', on: 'main', footprint: rect(-15, -15, 15, 15), floors: 22, floorHeight: 3.9, roof: 'flat', facadeRules: [] },
        { id: 'ds-nyc-ds-crown', name: 'Crown and spire', on: 'ds-nyc-ds-shaft', footprint: rect(-9, -9, 9, 9), floors: 6, floorHeight: 3.8, roof: 'flat', features: ['deco-crown'], spire: 30, facadeRules: [] },
      ],
    }),
    // A twin-spired Gothic cathedral: a limestone nave and transept under steep slate roofs, two
    // towers at the front carrying spires to 60 m (about 60% of the real kind's 100 m).
    Object.assign({}, base, {
      id: 'd-nyc-cathedral', name: 'Twin-spired Gothic cathedral', buildingType: 'civic-church',
      footprint: rect(-14, -24, 14, 40), frontSide: 0, floors: 2, floorHeight: 9, roof: 'gable', setback: 8,
      wallMaterial: 'limestone', wallColor: '#e2ddd0', trimColor: '#d6d0c2', roofColor: '#4a4f52', windowStyle: 'arched',
      facadeRules: [{ side: 0, windows: false }],
      sections: [
        { id: 'ds-nyc-ct-porch', name: 'Front', on: '', footprint: rect(-5, -30, 5, -24), floors: 3, floorHeight: 7, roof: 'gable', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-nyc-ct-west', name: 'West tower', on: '', footprint: rect(-14, -32, -5, -24), floors: 4, floorHeight: 8, roof: 'flat', spire: 28, facadeRules: [] },
        { id: 'ds-nyc-ct-east', name: 'East tower', on: '', footprint: rect(5, -32, 14, -24), floors: 4, floorHeight: 8, roof: 'flat', spire: 28, facadeRules: [] },
        { id: 'ds-nyc-ct-transept', name: 'Transept', on: '', footprint: rect(-24, 14, 24, 26), floors: 2, floorHeight: 9, roof: 'gable', facadeRules: [] },
      ],
    }),
    // A Beaux-Arts railroad terminal: a long limestone front of three great arched windows behind a
    // pedimented portico, the concourse's vault rising behind it.
    Object.assign({}, base, {
      id: 'd-nyc-terminal', name: 'Beaux-Arts railroad terminal', buildingType: 'landmark',
      footprint: rect(-40, -22, 40, 22), frontSide: 0, floors: 3, floorHeight: 7, roof: 'flat', setback: 6,
      wallMaterial: 'limestone', wallColor: '#e4dfd2', trimColor: '#efebe2', windowStyle: 'arched',
      features: ['portico', 'pediment'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-nyc-tm-vault', name: 'Concourse', on: 'main', footprint: rect(-30, -12, 30, 16), floors: 1, floorHeight: 6, roof: 'gable', facadeRules: [] },
      ],
    }),
    // Chicago landmarks (the Chicago packs), the same way.
    // A castellated Gothic water tower in yellow limestone: a square base with a pinnacle at each
    // corner, a slim shaft up from it and a cupola on top, 47 m (true size: it is small).
    Object.assign({}, base, {
      id: 'd-chi-water-tower', name: 'Castellated water tower', buildingType: 'landmark',
      footprint: rect(-6, -6, 6, 6), frontSide: 0, floors: 2, floorHeight: 5.5, roof: 'flat', setback: 10,
      wallMaterial: 'limestone', wallColor: '#d9c9a0', trimColor: '#cdbd94', windowStyle: 'arched',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-chi-wt-shaft', name: 'Shaft', on: 'main', footprint: rect(-3, -3, 3, 3), floors: 1, floorHeight: 24, roof: 'flat', facadeRules: [{ side: 0, windows: false }, { side: 1, windows: false }, { side: 2, windows: false }, { side: 3, windows: false }] },
        { id: 'ds-chi-wt-cupola', name: 'Cupola', on: 'ds-chi-wt-shaft', footprint: rect(-2, -2, 2, 2), floors: 1, floorHeight: 4, roof: 'flat', spire: 8, facadeRules: [] },
        { id: 'ds-chi-wt-p1', name: 'Pinnacle', on: 'main', footprint: rect(4.4, 4.4, 6, 6), floors: 1, floorHeight: 3.5, roof: 'flat', spire: 3, facadeRules: [] },
        { id: 'ds-chi-wt-p2', name: 'Pinnacle', on: 'main', footprint: rect(-6, 4.4, -4.4, 6), floors: 1, floorHeight: 3.5, roof: 'flat', spire: 3, facadeRules: [] },
        { id: 'ds-chi-wt-p3', name: 'Pinnacle', on: 'main', footprint: rect(-6, -6, -4.4, -4.4), floors: 1, floorHeight: 3.5, roof: 'flat', spire: 3, facadeRules: [] },
        { id: 'ds-chi-wt-p4', name: 'Pinnacle', on: 'main', footprint: rect(4.4, -6, 6, -4.4), floors: 1, floorHeight: 3.5, roof: 'flat', spire: 3, facadeRules: [] },
      ],
    }),
    // A black bundled-tube skyscraper: nine square tubes ending at different heights, two antennas
    // on the top, 265 m to the roof (about 60% of the real kind's 442 m).
    Object.assign({}, base, {
      id: 'd-chi-black-tower', name: 'Black bundled-tube tower', buildingType: 'landmark',
      footprint: rect(-21, -21, 21, 21), frontSide: 0, floors: 30, floorHeight: 3.9, roof: 'flat', setback: 6,
      wallMaterial: 'metal-panel', wallColor: '#26282c', trimColor: '#1d1f22', windowStyle: 'curtain-wall',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-chi-bt-a', name: 'Tubes to 156 m', on: 'main', footprint: rect(-21, -7, 7, 21), floors: 10, floorHeight: 3.9, roof: 'flat', facadeRules: [] },
        { id: 'ds-chi-bt-b', name: 'Tubes to 187 m', on: 'main', footprint: rect(-7, -21, 21, 7), floors: 18, floorHeight: 3.9, roof: 'flat', facadeRules: [] },
        { id: 'ds-chi-bt-c', name: 'Tubes to 242 m', on: 'ds-chi-bt-b', footprint: rect(-7, -7, 21, 7), floors: 14, floorHeight: 3.9, roof: 'flat', facadeRules: [] },
        { id: 'ds-chi-bt-d', name: 'Top tube', on: 'ds-chi-bt-c', footprint: rect(-7, -7, 7, 7), floors: 6, floorHeight: 3.9, roof: 'flat', facadeRules: [] },
        { id: 'ds-chi-bt-ant1', name: 'Antenna', on: 'ds-chi-bt-d', footprint: rect(-4.5, -1, -2.5, 1), floors: 1, floorHeight: 2, roof: 'flat', spire: 45, facadeRules: [] },
        { id: 'ds-chi-bt-ant2', name: 'Antenna', on: 'ds-chi-bt-d', footprint: rect(2.5, -1, 4.5, 1), floors: 1, floorHeight: 2, roof: 'flat', spire: 40, facadeRules: [] },
      ],
    }),
    // A Beaux-Arts art museum on the lakefront: a long limestone block with a pedimented portico.
    Object.assign({}, base, {
      id: 'd-chi-museum', name: 'Beaux-Arts art museum', buildingType: 'landmark',
      footprint: rect(-30, -14, 30, 14), frontSide: 0, floors: 2, floorHeight: 7, roof: 'flat', setback: 18,
      wallMaterial: 'limestone', wallColor: '#cfcac0', trimColor: '#e2ded4', windowStyle: 'arched',
      features: ['portico', 'pediment'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
    }),
    // A park-district fieldhouse (1905-1930, true size): two storeys of brown brick under a hipped
    // red tile roof, a tall gymnasium wing at one end under its own hip, about 13 m to the ridge.
    Object.assign({}, base, {
      id: 'd-chi-fieldhouse', name: 'Park fieldhouse', buildingType: 'landmark',
      footprint: rect(-15, -8, 13, 8), frontSide: 0, floors: 2, floorHeight: 4.2, roof: 'hip', setback: 10,
      wallMaterial: 'brick', wallColor: '#8a5440', trimColor: '#e0d8c4', roofColor: '#a2553a', windowStyle: 'double-hung-6over6',
      features: ['chimney'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-chi-fh-gym', name: 'Gymnasium', on: '', footprint: rect(13, -6, 29, 12), floors: 1, floorHeight: 7.5, roof: 'hip', windowStyle: 'arched', facadeRules: [] },
      ],
    }),
    // Landmarks for the six packs rebuilt to the guide (their plans' "still to do"), the same way.
    // A town water tower on legs (Suburban Midwest, Southern / Gulf, farm country): a round steel
    // tank 32 m up to its roof, at about 75% of a real one.
    Object.assign({}, base, {
      id: 'd-town-water-tower', name: 'Town water tower', buildingType: 'landmark',
      footprint: rect(-5, -5, 5, 5), frontSide: 0, floors: 1, floorHeight: 3, roof: 'flat', setback: 8,
      structure: 'water-tower', tankHeight: 32, wallMaterial: 'metal-panel', wallColor: '#d9dde0', facadeRules: [],
    }),
    // A fire lookout (Pacific Northwest): a glassed cab with a catwalk on a braced timber tower,
    // 22 m to the top of its roof.
    Object.assign({}, base, {
      id: 'd-pnw-fire-lookout', name: 'Fire lookout', buildingType: 'landmark',
      footprint: rect(-4, -4, 4, 4), frontSide: 0, floors: 1, floorHeight: 3, roof: 'flat', setback: 8,
      structure: 'lookout', towerHeight: 22, wallMaterial: 'wood-siding', wallColor: '#7a5a3e', trimColor: '#e8e2d2', roofColor: '#4b5d48', facadeRules: [],
    }),
    // An adobe mission church (Desert Southwest): a long whitewashed adobe nave under a low gable,
    // two square bell towers at its front with pyramid caps, about 20 m to their tips.
    Object.assign({}, base, {
      id: 'd-dsw-mission', name: 'Adobe mission church', buildingType: 'civic-church',
      footprint: rect(-8, -4, 8, 26), frontSide: 0, floors: 1, floorHeight: 9, roof: 'gable', setback: 14,
      wallMaterial: 'adobe', wallColor: '#e6d6bc', trimColor: '#6a4a30', roofColor: '#9a5a3a', windowStyle: 'small-punched',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-dsw-ms-west', name: 'West bell tower', on: '', footprint: rect(-10, -8, -4, -2), floors: 3, floorHeight: 5, roof: 'pyramid', facadeRules: [0, 1, 2, 3].map((side) => ({ side, windows: false })) },
        { id: 'ds-dsw-ms-east', name: 'East bell tower', on: '', footprint: rect(4, -8, 10, -2), floors: 3, floorHeight: 5, roof: 'pyramid', facadeRules: [0, 1, 2, 3].map((side) => ({ side, windows: false })) },
      ],
    }),
    // A Greek Revival courthouse on the square (Southern / Gulf, farm country): two tall storeys of
    // white stucco over a raised base, a pedimented portico, a cupola on the hip.
    Object.assign({}, base, {
      id: 'd-courthouse-square', name: 'Courthouse with a cupola', buildingType: 'landmark',
      footprint: rect(-18, -12, 18, 12), frontSide: 0, floors: 2, floorHeight: 5.5, roof: 'hip', setback: 20,
      wallMaterial: 'stucco', wallColor: '#f0ece2', trimColor: '#f6f4ee', roofColor: '#5a5f63', windowStyle: 'double-hung-6over6',
      features: ['portico', 'pediment', 'cupola'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
    }),
    // A concrete grain elevator by the tracks (farm country): four silos in a row, 30 m, and a
    // headhouse over them to 38 m, at about 70% of a real terminal.
    Object.assign({}, base, {
      id: 'd-rfl-grain-elevator', name: 'Concrete grain elevator', buildingType: 'landmark',
      footprint: rect(-14, -4.5, 14, 4.5), frontSide: 0, floors: 1, floorHeight: 6, roof: 'flat', setback: 10,
      wallMaterial: 'concrete', wallColor: '#cfcabd', trimColor: '#cfcabd', windowStyle: 'small-punched', facadeRules: [{ side: 0, windows: false }],
      sections: [
        ...[-10.5, -3.5, 3.5, 10.5].map((x, i) => ({ id: 'ds-rfl-ge-silo' + i, name: 'Silo', on: '', footprint: Array.from({ length: 12 }, (_, k) => [Math.round((x + 3.5 * Math.cos((k / 12) * Math.PI * 2)) * 100) / 100, Math.round(3.5 * Math.sin((k / 12) * Math.PI * 2) * 100) / 100]), floors: 1, floorHeight: 30, roof: 'flat', facadeRules: [] })),
        { id: 'ds-rfl-ge-head', name: 'Headhouse', on: 'ds-rfl-ge-silo1', footprint: rect(-6, -3, 6, 3), floors: 2, floorHeight: 4, roof: 'gable', facadeRules: [] },
      ],
    }),
    // A mill with a clock tower (Classic Northeast urban): four storeys of brick, a square tower at
    // its middle carried up to a pyramid cap, about 36 m.
    Object.assign({}, base, {
      id: 'd-cnu-mill-clock-tower', name: 'Brick mill with a clock tower', buildingType: 'landmark',
      footprint: rect(-30, -9, 30, 9), frontSide: 0, floors: 4, floorHeight: 4.2, roof: 'flat', setback: 6,
      wallMaterial: 'brick', wallColor: '#8e4a36', trimColor: '#d8cfbe', windowStyle: 'arched',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-cnu-mc-tower', name: 'Clock tower', on: '', footprint: rect(-4, -12, 4, -6), floors: 6, floorHeight: 4.6, roof: 'pyramid', spire: 4, facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
      ],
    }),
    // New Orleans landmarks (the New Orleans packs), the same way.
    // A white triple-spired cathedral on the square: a stuccoed nave, a tall central tower and two
    // lower ones at the front, the central spire 40 m (true size).
    Object.assign({}, base, {
      id: 'd-nola-cathedral', name: 'Triple-spired cathedral', buildingType: 'civic-church',
      footprint: rect(-12, -14, 12, 30), frontSide: 0, floors: 2, floorHeight: 8, roof: 'gable', setback: 14,
      wallMaterial: 'stucco', wallColor: '#f2efe6', trimColor: '#e6e0d2', roofColor: '#4a4f52', windowStyle: 'arched',
      facadeRules: [{ side: 0, windows: false }],
      sections: [
        { id: 'ds-nola-ct-centre', name: 'Central tower', on: '', footprint: rect(-4, -20, 4, -14), floors: 4, floorHeight: 6.4, roof: 'flat', spire: 14, facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-nola-ct-west', name: 'West tower', on: '', footprint: rect(-12, -19, -6, -14), floors: 3, floorHeight: 6, roof: 'flat', spire: 8, facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-nola-ct-east', name: 'East tower', on: '', footprint: rect(6, -19, 12, -14), floors: 3, floorHeight: 6, roof: 'flat', spire: 8, facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
      ],
    }),
    // A Spanish colonial hall beside it: two storeys of stucco under a mansard roof, a small cupola
    // on the ridge.
    Object.assign({}, base, {
      id: 'd-nola-colonial-hall', name: 'Colonial hall with a cupola', buildingType: 'landmark',
      footprint: rect(-24, -10, 24, 10), frontSide: 0, floors: 2, floorHeight: 6, roof: 'mansard', setback: 4,
      wallMaterial: 'stucco', wallColor: '#e8dfc8', trimColor: '#f2efe6', roofColor: '#4a4f52', windowStyle: 'arched',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-nola-ch-cupola', name: 'Cupola', on: 'main', footprint: rect(-3, -3, 3, 3), floors: 1, floorHeight: 4, roof: 'flat', spire: 4, wallMaterial: 'clapboard', wallColor: '#f2efe6', facadeRules: [] },
      ],
    }),
    // Northeast Colonial landmarks (the Northeast Colonial and Classic Northeast packs).
    // A white clapboard meeting house on the green: a gabled hall, a square tower at its front, a
    // belfry and a lantern under a slim spire.
    Object.assign({}, base, {
      id: 'd-nec-meeting-house', name: 'White steepled meeting house', buildingType: 'civic-church',
      footprint: rect(-9, -8, 9, 14), frontSide: 0, floors: 2, floorHeight: 4.6, roof: 'gable', setback: 10,
      wallMaterial: 'clapboard', wallColor: '#f2efe6', trimColor: '#ffffff', roofColor: '#3a3d42', windowStyle: 'double-hung-6over6',
      facadeRules: [{ side: 0, windows: false }],
      sections: [
        { id: 'ds-nec-mh-tower', name: 'Tower', on: '', footprint: rect(-3, -13, 3, -8), floors: 2, floorHeight: 4.6, roof: 'flat', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-nec-mh-belfry', name: 'Belfry', on: 'ds-nec-mh-tower', footprint: rect(-2.4, -12.4, 2.4, -8.6), floors: 1, floorHeight: 3.6, roof: 'flat', facadeRules: [] },
        { id: 'ds-nec-mh-lantern', name: 'Lantern and spire', on: 'ds-nec-mh-belfry', footprint: rect(-1.6, -11.6, 1.6, -9.4), floors: 1, floorHeight: 3, roof: 'flat', spire: 14, facadeRules: [] },
      ],
    }),
    // A brick town hall with a clock tower: three storeys under a hip roof, the tower at its front
    // carried up to 30 m and capped with a short spire.
    Object.assign({}, base, {
      id: 'd-nec-town-hall', name: 'Brick town hall with a clock tower', buildingType: 'landmark',
      footprint: rect(-14, -10, 14, 10), frontSide: 0, floors: 3, floorHeight: 4.6, roof: 'hip', setback: 10,
      wallMaterial: 'brick', wallColor: '#8a4a3a', trimColor: '#e6dfcf', roofColor: '#3a3d42', windowStyle: 'arched',
      facadeRules: [{ side: 0, windows: false }],
      sections: [
        { id: 'ds-nec-th-tower', name: 'Clock tower', on: '', footprint: rect(-3.5, -14, 3.5, -10), floors: 6, floorHeight: 5, roof: 'hip', spire: 10, facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
      ],
    }),
    // ---- the West (WEST_PACKS_PLAN.md): generic, in the manner of each city ----
    // A hilltop observatory (Los Angeles, 1930s Deco): a long white two-storey hall with a great
    // copper dome over its middle and a smaller domed pavilion at each end.
    Object.assign({}, base, {
      id: 'd-la-observatory', name: 'Hilltop observatory with domes', buildingType: 'landmark',
      footprint: rect(-26, -9, 26, 9), frontSide: 0, floors: 2, floorHeight: 5.2, roof: 'flat', setback: 16,
      wallMaterial: 'concrete', wallColor: '#ece8de', trimColor: '#d8d2c4', windowStyle: 'small-punched',
      features: ['dome'],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-la-obs-w', name: 'West pavilion', on: '', footprint: rect(-30, -6, -22, 6), floors: 2, floorHeight: 5.6, roof: 'flat', features: ['dome'], facadeRules: [] },
        { id: 'ds-la-obs-e', name: 'East pavilion', on: '', footprint: rect(22, -6, 30, 6), floors: 2, floorHeight: 5.6, roof: 'flat', features: ['dome'], facadeRules: [] },
      ],
    }),
    // A waterfront ferry terminal (San Francisco, 1890s Beaux-Arts): a long two-storey arcaded
    // shed in grey sandstone, its clock tower rising from the middle of the front to about 60 m.
    Object.assign({}, base, {
      id: 'd-sf-ferry-terminal', name: 'Waterfront ferry terminal with a clock tower', buildingType: 'landmark',
      footprint: rect(-55, -12, 55, 12), frontSide: 0, floors: 2, floorHeight: 6.0, roof: 'gable', setback: 12,
      wallMaterial: 'limestone', wallColor: '#d6d0c2', trimColor: '#e8e2d4', roofColor: '#5a5d62', windowStyle: 'arched',
      facadeRules: [{ side: 0, windows: true }],
      sections: [
        { id: 'ds-sf-ft-tower', name: 'Clock tower', on: '', footprint: rect(-5, -16, 5, -6), floors: 9, floorHeight: 5.6, roof: 'pyramid', spire: 6, windowStyle: 'arched', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
      ],
    }),
    // A Spanish Colonial museum (San Diego, 1915): a two-storey stucco hall under red tile, its
    // bell tower carried up in stages to a tiled pyramid at about 48 m.
    Object.assign({}, base, {
      id: 'd-sd-bell-tower', name: 'Spanish Colonial museum with a bell tower', buildingType: 'landmark',
      footprint: rect(-22, -10, 22, 10), frontSide: 0, floors: 2, floorHeight: 6.0, roof: 'gable', setback: 14,
      wallMaterial: 'stucco', wallColor: '#efe4cf', trimColor: '#c8a878', roofColor: '#b0583a', roofMaterial: 'clay-tile', windowStyle: 'arched',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-sd-bt-tower', name: 'Bell tower', on: '', footprint: rect(14, -14, 22, -6), floors: 7, floorHeight: 6.0, roof: 'pyramid', roofMaterial: 'clay-tile', spire: 4, windowStyle: 'arched', facadeRules: [] },
      ],
    }),
    // A desert resort casino (Las Vegas): a three-storey casino podium with a deep entrance, and a
    // curved-plan hotel tower stepped up behind it to 34 floors (at about 60% of a real one).
    Object.assign({}, base, {
      id: 'd-lv-resort-casino', name: 'Desert resort casino with its tower', buildingType: 'landmark',
      footprint: rect(-60, -24, 60, 24), frontSide: 0, floors: 3, floorHeight: 6.0, roof: 'flat', setback: 30,
      wallMaterial: 'stucco', wallColor: '#e8d8bc', trimColor: '#c8a058', windowStyle: 'storefront',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-lv-rc-tower', name: 'Hotel tower', on: '', footprint: rect(-40, 6, 40, 24), floors: 34, floorHeight: 3.2, roof: 'flat', windowStyle: 'curtain-wall', wallMaterial: 'glass', facadeRules: [] },
        { id: 'ds-lv-rc-wing', name: 'Tower wing', on: '', footprint: rect(26, 6, 44, 44), floors: 28, floorHeight: 3.2, roof: 'flat', windowStyle: 'curtain-wall', wallMaterial: 'glass', facadeRules: [] },
      ],
    }),
    // A French palace of the 1780s run as a casino, its hotel tower behind (js/louis-design.js)
    ...(MB.louis ? [MB.louis.design(base)] : []),
    // An old downtown casino on the sidewalk, 1920s jazz and Bourbon Street (js/jazz-design.js)
    ...(MB.jazz ? [MB.jazz.design(base)] : []),
    // A harbour clock tower (Honolulu, 1920s): a slim ten-storey tower on the pier with a clock face
    // a side near the top under a pyramid roof and a flagstaff, a low pier shed either side.
    Object.assign({}, base, {
      id: 'd-hnl-harbor-tower', name: 'Harbour clock tower', buildingType: 'landmark',
      footprint: rect(-30, -10, 30, 10), frontSide: 0, floors: 2, floorHeight: 5.0, roof: 'hip', setback: 10,
      wallMaterial: 'stucco', wallColor: '#f0ead8', trimColor: '#5a8a8a', roofColor: '#3f6a6a', windowStyle: 'arched',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-hnl-ht-tower', name: 'Clock tower', on: '', footprint: rect(-6, -12, 6, 0), floors: 10, floorHeight: 4.4, roof: 'pyramid', spire: 8, windowStyle: 'arched', facadeRules: [] },
      ],
    }),
    // Tokyo landmarks (TOKYO_PACKS_PLAN.md phase 6): generic designs in the manner of the city's,
    // copied from none, the big ones at 60-75% of true size.
    // A lattice broadcast tower in the manner of the 1950s red-and-white steel towers: four legs
    // splayed to footings 60 m apart, two glazed decks, an antenna mast, 250 m (75%).
    Object.assign({}, base, {
      id: 'd-tky-lattice-tower', name: 'Lattice broadcast tower', buildingType: 'landmark',
      footprint: rect(-30, -30, 30, 30), frontSide: 0, floors: 1, floorHeight: 3, roof: 'flat', setback: 16,
      structure: 'lattice-tower', towerHeight: 250, wallMaterial: 'metal-panel', wallColor: '#d8502a', facadeRules: [],
    }),
    // A great temple gate: a two-storey red gate with a great paper lantern in its passage (true
    // size), the main hall behind it under a hip-and-gable roof and a five-storey pagoda beside
    // the approach (the compound at about 60%).
    Object.assign({}, base, {
      id: 'd-tky-temple-gate', name: 'Great temple gate with a lantern', buildingType: 'landmark',
      footprint: rect(-10.5, -4.5, 10.5, 4.5), frontSide: 0, floors: 1, floorHeight: 21, roof: 'flat', setback: 10,
      structure: 'temple-gate', wallMaterial: 'jp-plaster-timber', wallColor: '#c8402a', trimColor: '#ece6d8', roofColor: '#3a3d42', roofMaterial: 'kawara', facadeRules: [],
      sections: [
        { id: 'ds-tky-tg-hall', name: 'Main hall', on: '', footprint: rect(-17, 34, 17, 58), floors: 1, floorHeight: 11, roof: 'irimoya', roofMaterial: 'kawara', wallMaterial: 'jp-plaster-timber', wallColor: '#c8402a', windowStyle: 'jp-lattice', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-tky-tg-p1', name: 'Pagoda, first storey', on: '', footprint: rect(22, 14, 31, 23), floors: 1, floorHeight: 6.5, roof: 'hip', roofMaterial: 'kawara', wallMaterial: 'jp-plaster-timber', wallColor: '#c8402a', windowStyle: 'jp-lattice', facadeRules: [] },
        { id: 'ds-tky-tg-p2', name: 'Pagoda, second storey', on: 'ds-tky-tg-p1', footprint: rect(22.6, 14.6, 30.4, 22.4), floors: 1, floorHeight: 5, roof: 'hip', roofMaterial: 'kawara', wallMaterial: 'jp-plaster-timber', wallColor: '#c8402a', windowStyle: 'jp-lattice', facadeRules: [] },
        { id: 'ds-tky-tg-p3', name: 'Pagoda, third storey', on: 'ds-tky-tg-p2', footprint: rect(23.2, 15.2, 29.8, 21.8), floors: 1, floorHeight: 4.6, roof: 'hip', roofMaterial: 'kawara', wallMaterial: 'jp-plaster-timber', wallColor: '#c8402a', windowStyle: 'jp-lattice', facadeRules: [] },
        { id: 'ds-tky-tg-p4', name: 'Pagoda, fourth storey', on: 'ds-tky-tg-p3', footprint: rect(23.8, 15.8, 29.2, 21.2), floors: 1, floorHeight: 4.2, roof: 'hip', roofMaterial: 'kawara', wallMaterial: 'jp-plaster-timber', wallColor: '#c8402a', windowStyle: 'jp-lattice', facadeRules: [] },
        { id: 'ds-tky-tg-p5', name: 'Pagoda, top storey and spire', on: 'ds-tky-tg-p4', footprint: rect(24.4, 16.4, 28.6, 20.6), floors: 1, floorHeight: 3.8, roof: 'pyramid', roofMaterial: 'kawara', spire: 9, wallMaterial: 'jp-plaster-timber', wallColor: '#c8402a', windowStyle: 'jp-lattice', facadeRules: [] },
      ],
    }),
    // A forest shrine: a great plain wooden torii at the head of the approach, the hall far behind
    // it under a sweeping roof of green copper (about 60%).
    Object.assign({}, base, {
      id: 'd-tky-forest-shrine', name: 'Forest shrine', buildingType: 'landmark',
      footprint: rect(-13, -8, 13, 8), frontSide: 0, floors: 1, floorHeight: 7, roof: 'irimoya', setback: 44,
      wallMaterial: 'jp-cedar-board', wallColor: '#7a5a3e', trimColor: '#e8e2d2', roofColor: '#5f8a72', windowStyle: 'jp-lattice',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-tky-fs-torii', name: 'Great torii', on: '', footprint: rect(-8, -40, 8, -38), floors: 1, floorHeight: 12, roof: 'flat', structure: 'torii', wallColor: '#8a6a48', roofColor: '#6a5038', facadeRules: [] },
        { id: 'ds-tky-fs-oratory', name: 'Oratory', on: '', footprint: rect(-8, -16, 8, -8), floors: 1, floorHeight: 5.5, roof: 'irimoya', wallMaterial: 'jp-cedar-board', wallColor: '#7a5a3e', roofColor: '#5f8a72', windowStyle: 'jp-lattice', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
      ],
    }),
    // A red-brick terminal station in the Renaissance-revival manner: a long brick front with white
    // stone bands, a pavilion in the middle and domed pavilions at the ends (about 60%), generic.
    Object.assign({}, base, {
      id: 'd-tky-brick-station', name: 'Red-brick terminal station', buildingType: 'landmark',
      footprint: rect(-56, -10, 56, 10), frontSide: 0, floors: 3, floorHeight: 5, roof: 'hip', roofMaterial: 'slate', setback: 24,
      wallMaterial: 'brick', wallColor: '#a4503a', trimColor: '#ece4d0', roofColor: '#4a4f52', windowStyle: 'double-hung-1over1',
      features: ['quoins'], facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-tky-bs-mid', name: 'Middle pavilion', on: '', footprint: rect(-9, -13, 9, 10), floors: 3, floorHeight: 5.6, roof: 'hip', roofMaterial: 'slate', features: ['quoins'], facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-tky-bs-w', name: 'West domed pavilion', on: '', footprint: rect(-66, -13, -50, 13), floors: 3, floorHeight: 5.6, roof: 'flat', features: ['dome', 'quoins'], facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-tky-bs-e', name: 'East domed pavilion', on: '', footprint: rect(50, -13, 66, 13), floors: 3, floorHeight: 5.6, roof: 'flat', features: ['dome', 'quoins'], facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
      ],
    }),
    // A castle corner: a battered dressed-stone base 12 m high with a white plastered two-storey
    // turret (yagura) under hip-and-gable roofs on it. Draw the moat with the water tools.
    Object.assign({}, base, {
      id: 'd-tky-castle-moat', name: 'Castle wall and corner turret', buildingType: 'landmark',
      footprint: rect(-16, -11, 16, 11), frontSide: 0, floors: 1, floorHeight: 12, roof: 'flat', setback: 8,
      structure: 'ishigaki', wallMaterial: 'stone', wallColor: '#a49e92', facadeRules: [],
      sections: [
        { id: 'ds-tky-cm-yagura', name: 'Turret', on: 'main', footprint: rect(-9, -6, 9, 6), floors: 1, floorHeight: 4.6, roof: 'irimoya', roofMaterial: 'kawara', wallMaterial: 'stucco', wallColor: '#f2f0ea', trimColor: '#3a3d42', roofColor: '#4a4f52', windowStyle: 'small-punched', facadeRules: [] },
        { id: 'ds-tky-cm-yagura2', name: 'Turret, upper storey', on: 'ds-tky-cm-yagura', footprint: rect(-6, -4, 6, 4), floors: 1, floorHeight: 4.2, roof: 'irimoya', roofMaterial: 'kawara', wallMaterial: 'stucco', wallColor: '#f2f0ea', trimColor: '#3a3d42', roofColor: '#4a4f52', windowStyle: 'small-punched', facadeRules: [] },
      ],
    }),
    // A twin-tower government seat in the postmodern civic manner: a stone-grid podium and two
    // towers rising from it, each stepping in to a crown, 180 m (75%).
    Object.assign({}, base, {
      id: 'd-tky-twin-towers', name: 'Twin-tower government seat', buildingType: 'landmark',
      footprint: rect(-46, -24, 46, 24), frontSide: 0, floors: 7, floorHeight: 4.5, roof: 'flat', setback: 20,
      wallMaterial: 'granite', wallColor: '#b8b2a6', trimColor: '#8a8d92', windowStyle: 'small-punched',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
      sections: [
        { id: 'ds-tky-tt-n', name: 'North tower', on: 'main', footprint: rect(-42, -16, -8, 16), floors: 26, floorHeight: 4, roof: 'flat', facadeRules: [] },
        { id: 'ds-tky-tt-n2', name: 'North tower, upper stage', on: 'ds-tky-tt-n', footprint: rect(-38, -12, -12, 12), floors: 8, floorHeight: 4, roof: 'flat', facadeRules: [] },
        { id: 'ds-tky-tt-n3', name: 'North tower, crown', on: 'ds-tky-tt-n2', footprint: rect(-33, -7, -17, 7), floors: 3, floorHeight: 4, roof: 'flat', facadeRules: [] },
        { id: 'ds-tky-tt-s', name: 'South tower', on: 'main', footprint: rect(8, -16, 42, 16), floors: 26, floorHeight: 4, roof: 'flat', facadeRules: [] },
        { id: 'ds-tky-tt-s2', name: 'South tower, upper stage', on: 'ds-tky-tt-s', footprint: rect(12, -12, 38, 12), floors: 8, floorHeight: 4, roof: 'flat', facadeRules: [] },
        { id: 'ds-tky-tt-s3', name: 'South tower, crown', on: 'ds-tky-tt-s2', footprint: rect(17, -7, 33, 7), floors: 3, floorHeight: 4, roof: 'flat', facadeRules: [] },
      ],
    }),
    // Okinawa landmarks (OKINAWA_PACKS_PLAN.md phase 6): generic designs in the manner of the
    // island's, copied from none.
    // A gusuku castle hall: curving battered coral-limestone walls with horned corners round a
    // courtyard, a gateway in the front wall, and a red two-storey hall
    // under red Ryukyu tile on a stone platform at the back (about 60%). The gateway is a stone arch
    // ('arch-gate') standing in the wall's gap.
    Object.assign({}, base, {
      id: 'd-oki-castle-hall', name: 'Gusuku walls and red hall', buildingType: 'landmark',
      footprint: rect(-30, -24, 30, 24), frontSide: 0, floors: 1, floorHeight: 7, roof: 'flat', setback: 10,
      structure: 'gusuku-wall', wallMaterial: 'stone', wallColor: '#cfc3a4', facadeRules: [],
      sections: [
        { id: 'ds-oki-ch-platform', name: 'Stone platform', on: '', footprint: rect(-17, 2, 17, 18), floors: 1, floorHeight: 1.6, roof: 'flat', wallMaterial: 'stone', wallColor: '#cfc3a4', facadeRules: [] },
        { id: 'ds-oki-ch-hall', name: 'Main hall', on: 'ds-oki-ch-platform', footprint: rect(-14, 4, 14, 16), floors: 2, floorHeight: 4.6, roof: 'irimoya', roofMaterial: 'ryukyu-tile', wallMaterial: 'jp-plaster-timber', wallColor: '#b8302a', trimColor: '#e8c050', roofColor: '#b5482f', windowStyle: 'jp-lattice', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }] },
        { id: 'ds-oki-ch-porch', name: 'Front porch', on: 'ds-oki-ch-platform', footprint: rect(-5, 1.5, 5, 4), floors: 1, floorHeight: 4.2, roof: 'gable', roofMaterial: 'ryukyu-tile', wallMaterial: 'jp-plaster-timber', wallColor: '#b8302a', roofColor: '#b5482f', windowStyle: 'jp-lattice', facadeRules: [] },
        { id: 'ds-oki-ch-gate', name: 'Arched gateway', on: '', footprint: rect(-4.5, -25.2, 4.5, -22.8), floors: 1, floorHeight: 7.6, roof: 'flat', structure: 'arch-gate', wallMaterial: 'stone', wallColor: '#cfc3a4', roofColor: '#b5482f', facadeRules: [] },
      ],
    }),
    // A stone arched gate: a coral-stone wall with a round-headed arch through it and a little
    // red-tile roof on top, true size.
    Object.assign({}, base, {
      id: 'd-oki-arch-gate', name: 'Stone arched gate', buildingType: 'landmark',
      footprint: rect(-9, -1, 9, 1), frontSide: 0, floors: 1, floorHeight: 6, roof: 'flat', setback: 6,
      structure: 'arch-gate', wallMaterial: 'stone', wallColor: '#cdbf9e', roofColor: '#b5482f', facadeRules: [],
    }),
    // A cape lighthouse: a white tapered tower 24 m to its red cap, with a flat-roofed keeper's
    // building at its foot (true size).
    Object.assign({}, base, {
      id: 'd-oki-lighthouse', name: 'Cape lighthouse', buildingType: 'landmark',
      footprint: rect(-3.5, -3.5, 3.5, 3.5), frontSide: 0, floors: 1, floorHeight: 24, roof: 'flat', setback: 8,
      structure: 'lighthouse', wallMaterial: 'stucco', wallColor: '#f4f2ec', facadeRules: [],
      sections: [
        { id: 'ds-oki-lh-keeper', name: "Keeper's building", on: '', footprint: rect(5, -4, 15, 3), floors: 1, floorHeight: 3.4, roof: 'flat', wallMaterial: 'stucco', wallColor: '#f4f2ec', trimColor: '#2a6aa8', windowStyle: 'small-punched', facadeRules: [{ side: 0, door: 0.3, doorType: 'metal' }] },
      ],
    }),
    // A public market hall: a plain two-storey concrete block, stalls on the ground floor behind
    // shutters, eating counters upstairs, a canopy along the street.
    Object.assign({}, base, {
      id: 'd-oki-market-hall', name: 'Public market hall', buildingType: 'landmark',
      footprint: rect(-20, -12, 20, 12), frontSide: 0, floors: 2, floorHeight: 4.6, roof: 'flat', setback: 2,
      wallMaterial: 'concrete', wallColor: '#d8d2c4', trimColor: '#5a8a9a', windowStyle: 'storefront',
      features: ['awning'], facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }],
    }),
    // A seaside amusement corner: a Ferris wheel 60 m high (60%) beside a shopping podium with a
    // little clock tower, the kind of thing at the back of a resort town's harbour.
    Object.assign({}, base, {
      id: 'd-oki-ferris-wheel', name: 'Seaside Ferris wheel', buildingType: 'landmark',
      footprint: rect(-24, -10, 24, 10), frontSide: 0, floors: 1, floorHeight: 60, roof: 'flat', setback: 14,
      structure: 'ferris-wheel', wallMaterial: 'metal-panel', wallColor: '#e8eef2', facadeRules: [],
      sections: [
        { id: 'ds-oki-fw-podium', name: 'Shopping podium', on: '', footprint: rect(-34, 14, 34, 34), floors: 2, floorHeight: 5, roof: 'flat', wallMaterial: 'stucco', wallColor: '#f0e2c8', trimColor: '#2a8ab0', windowStyle: 'storefront', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }] },
        { id: 'ds-oki-fw-clock', name: 'Clock tower', on: 'ds-oki-fw-podium', footprint: rect(24, 16, 30, 22), floors: 3, floorHeight: 4, roof: 'pyramid', spire: 3, wallMaterial: 'stucco', wallColor: '#f0e2c8', windowStyle: 'small-punched', features: ['clock'], facadeRules: [] },
      ],
    }),
    // Rural Japan landmarks (RURAL_JAPAN_PACKS_PLAN.md phase 7): generic designs in the manner of
    // the country's, copied from none.
    // A castle keep on its stone base: a battered dressed-stone base 7.5 m high, a three-tier keep of
    // white plaster under tile hip-and-gable roofs stepping in as they rise, a small two-storey turret
    // at its side (about 70% of a small surviving keep), chidori gables on the first tier's long slopes, a karahafu (curved gable) on the second's
    // long slopes and gold shachi on the top ridge. Draw the moat with the water tools.
    Object.assign({}, base, {
      id: 'd-rj-castle-keep', name: 'Castle keep on its stone base', buildingType: 'landmark',
      footprint: rect(-15, -10, 15, 10), frontSide: 0, floors: 1, floorHeight: 7.5, roof: 'flat', roofMaterial: 'kawara', setback: 10,
      structure: 'ishigaki', wallMaterial: 'stone', wallColor: '#a49e92', facadeRules: [],
      sections: [
        { id: 'ds-rj-ck-1', name: 'Keep, first tier', on: 'main', footprint: rect(-12, -8, 4, 8), floors: 1, floorHeight: 4.6, roof: 'irimoya', roofMaterial: 'kawara', wallMaterial: 'stucco', wallColor: '#f2f0ea', trimColor: '#3a3d42', roofColor: '#4a4f52', windowStyle: 'small-punched', features: ['chidori'], facadeRules: [] },
        { id: 'ds-rj-ck-2', name: 'Keep, second tier', on: 'ds-rj-ck-1', footprint: rect(-10, -6, 2, 6), floors: 1, floorHeight: 4, roof: 'irimoya', roofMaterial: 'kawara', wallMaterial: 'stucco', wallColor: '#f2f0ea', trimColor: '#3a3d42', roofColor: '#4a4f52', windowStyle: 'small-punched', features: ['karahafu'], facadeRules: [] },
        { id: 'ds-rj-ck-3', name: 'Keep, top tier', on: 'ds-rj-ck-2', footprint: rect(-8, -4, 0, 4), floors: 1, floorHeight: 3.8, roof: 'irimoya', roofMaterial: 'kawara', wallMaterial: 'stucco', wallColor: '#f2f0ea', trimColor: '#3a3d42', roofColor: '#4a4f52', windowStyle: 'small-punched', features: ['shachi'], facadeRules: [] },
        { id: 'ds-rj-ck-turret', name: 'Turret', on: 'main', footprint: rect(6.5, -6, 13, 1), floors: 1, floorHeight: 4.2, roof: 'irimoya', roofMaterial: 'kawara', wallMaterial: 'stucco', wallColor: '#f2f0ea', trimColor: '#3a3d42', roofColor: '#4a4f52', windowStyle: 'small-punched', facadeRules: [] },
      ],
    }),
    // A village shrine up stone steps: a torii at the foot, a flight of stone steps up to a stone
    // terrace, the oratory and the small main hall behind it on the terrace under green copper roofs
    // (true size), a stone lantern either side of the foot of the steps and a guardian dog either
    // side of their head.
    Object.assign({}, base, {
      id: 'd-rj-village-shrine', name: 'Village shrine up stone steps', buildingType: 'landmark',
      footprint: rect(-8, 4, 8, 20), frontSide: 0, floors: 1, floorHeight: 2.4, roof: 'flat', roofMaterial: 'standing-seam-metal', setback: 6, pathEnd: true,
      wallMaterial: 'stone', wallColor: '#9a948a', trimColor: '#8a847a', facadeRules: [0, 1, 2, 3].map((side) => ({ side, windows: false })),
      sections: [
        { id: 'ds-rj-vs-oratory', name: 'Oratory', on: 'main', footprint: rect(-4.5, 6, 4.5, 11.5), floors: 1, floorHeight: 3.6, roof: 'irimoya', wallMaterial: 'jp-cedar-board', wallColor: '#7a5a3e', trimColor: '#3a2e24', roofColor: '#5f8a72', windowStyle: 'jp-lattice', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }, { side: 1, windows: false }, { side: 2, windows: false }, { side: 3, windows: false }] },
        { id: 'ds-rj-vs-hall', name: 'Main hall', on: 'main', footprint: rect(-2.6, 13, 2.6, 17.5), floors: 1, floorHeight: 3.2, roof: 'gable', wallMaterial: 'jp-cedar-board', wallColor: '#7a5a3e', trimColor: '#3a2e24', roofColor: '#5f8a72', windowStyle: 'jp-lattice', facadeRules: [0, 1, 2, 3].map((side) => ({ side, windows: false })) },
        { id: 'ds-rj-vs-torii', name: 'Torii', on: '', footprint: rect(-4, -8.2, 4, -7.8), floors: 1, floorHeight: 5.2, roof: 'flat', structure: 'torii', wallColor: '#c8402a', roofColor: '#2a2a2a', facadeRules: [] },
        { id: 'ds-rj-vs-steps', name: 'Stone steps', on: '', footprint: rect(-1.8, -6, 1.8, 4), floors: 1, floorHeight: 2.4, roof: 'flat', structure: 'stone-steps', wallMaterial: 'stone', wallColor: '#9a948a', facadeRules: [] },
        ...[-1, 1].map((s) => ({ id: 'ds-rj-vs-lantern' + (s < 0 ? 'w' : 'e'), name: 'Stone lantern', on: '', footprint: rect(s * 3 - 0.35, -6.6, s * 3 + 0.35, -5.9), floors: 1, floorHeight: 2.1, roof: 'flat', structure: 'stone-lantern', wallMaterial: 'stone', wallColor: '#9a968c', facadeRules: [] })),
        ...[-1, 1].map((s) => ({ id: 'ds-rj-vs-dog' + (s < 0 ? 'w' : 'e'), name: 'Guardian dog', on: 'main', footprint: rect(s * 2.8 - 0.3, 4.3, s * 2.8 + 0.3, 5.3), floors: 1, floorHeight: 1.4, roof: 'flat', structure: 'komainu', wallMaterial: 'stone', wallColor: '#8e8a80', facadeRules: [] })),
      ],
    }),
    // A gassho village house: one great farmhouse under a steep thatched gable, its attic floors lit
    // by shoji up the gable ends (the Snow Country pack's rjy-gassho), at true size; its yard keeps
    // a white kura out back (yardKura) and a stone-curbed fire pond (firePond), its lot placed on open
    // ground roomy enough for them (yardRoom), its yard a Snow Country home's (homeYard,
    // yardPack).
    Object.assign({}, base, {
      id: 'd-rj-gassho-house', name: 'Gassho village house', buildingType: 'rjy-gassho',
      footprint: rect(-9.5, -5.25, 9.5, 5.25), frontSide: 0, floors: 1, floorHeight: 3.6, roof: 'gable', roofMaterial: 'kayabuki', setback: 10,
      wallMaterial: 'jp-cedar-board', wallColor: '#5a4232', trimColor: '#3a2e24', roofColor: '#7a6a4e', windowStyle: 'jp-shoji',
      homeYard: true, yardPack: 'rj-snow', yardKura: 1, firePond: true, yardRoom: [7, 10], yardTrees: [1, 2], facadeRules: [{ side: 0, door: 0.35, doorType: 'double-wood' }],
    }),
    // A hot-water field: timber troughs running down a stone-railed yard from a lantern pavilion
    // into a steaming green pool (a new part structure, 'yubatake'), true size.
    Object.assign({}, base, {
      id: 'd-rj-yubatake', name: 'Hot-water field', buildingType: 'landmark',
      footprint: rect(-14, -8, 14, 8), frontSide: 0, floors: 1, floorHeight: 1.6, roof: 'flat', setback: 4,
      structure: 'yubatake', wallMaterial: 'stone', wallColor: '#9a948a', facadeRules: [],
    }),
    // A rice terraces viewpoint: an open rest hut (azumaya) of dark timber under a hip roof, benches
    // along its back facing out, a stone lantern beside it, true size. design.overlook:
    // placed on a slope it faces downhill (B.freeLot), out over the terraces below.
    Object.assign({}, base, {
      id: 'd-rj-terrace-view', name: 'Rice terraces viewpoint', buildingType: 'landmark',
      footprint: rect(-3, -2, 3, 2), frontSide: 0, floors: 1, floorHeight: 2.5, roof: 'hip', structure: 'shelter', benches: 'facing', postColor: '#5a4632', setback: 2, overlook: true,
      wallColor: '#5a4632', roofColor: '#4a4e54', facadeRules: [],
      sections: [
        { id: 'ds-rj-tv-lantern', name: 'Stone lantern', on: '', footprint: rect(-4.9, -1.2, -4.2, -0.5), floors: 1, floorHeight: 1.8, roof: 'flat', structure: 'stone-lantern', wallMaterial: 'stone', wallColor: '#9a968c', facadeRules: [] },
      ],
    }),
    // A fire-watch ladder and the fire brigade's shed: a 12 m steel ladder tower with its bell under a
    // little hat (a new part structure, 'fire-ladder'), the shed beside it with its shutter, true size.
    Object.assign({}, base, {
      id: 'd-rj-fire-lookout', name: 'Fire-watch ladder and brigade shed', buildingType: 'landmark',
      footprint: rect(-1.5, -1.5, 1.5, 1.5), frontSide: 0, floors: 1, floorHeight: 12, roof: 'flat', setback: 4,
      structure: 'fire-ladder', wallMaterial: 'metal-panel', wallColor: '#b23a2a', facadeRules: [],
      sections: [
        { id: 'ds-rj-fl-shed', name: 'Fire brigade shed', on: '', footprint: rect(3, -3, 9, 3), floors: 1, floorHeight: 3.4, roof: 'gable', roofMaterial: 'standing-seam-metal', wallMaterial: 'metal-panel', wallColor: '#d8d4c8', trimColor: '#b23a2a', roofColor: '#8a3a2e', windowStyle: 'sliding-sash', facadeRules: [{ side: 0, door: 0.5, doorType: 'metal' }] },
      ],
    }),
    // The wooden station of a local line: a one-storey cedar-board station under a tile hip-and-gable
    // roof, a bicycle shed and a bus shelter on its forecourt (true size).
    Object.assign({}, base, {
      id: 'd-rj-wood-station', name: 'Wooden country station', buildingType: 'landmark',
      footprint: rect(-8, -3.5, 8, 3.5), frontSide: 0, floors: 1, floorHeight: 3.8, roof: 'irimoya', roofMaterial: 'kawara', setback: 10,
      wallMaterial: 'jp-cedar-board', wallColor: '#4a3a2c', trimColor: '#3a2e24', roofColor: '#4a4e54', windowStyle: 'jp-lattice',
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-wood' }],
      sections: [
        { id: 'ds-rj-ws-bikes', name: 'Bicycle shed', on: '', footprint: rect(10, -3, 16, 0), floors: 1, floorHeight: 2.4, roof: 'shed', structure: 'shelter', roofColor: '#8a9096', facadeRules: [] },
        { id: 'ds-rj-ws-bus', name: 'Bus shelter', on: '', footprint: rect(-14, -8, -10, -6.5), floors: 1, floorHeight: 2.5, roof: 'flat', structure: 'shelter', benches: 'facing', roofColor: '#8a9096', facadeRules: [] },
      ],
    }),
    // A breakwater lighthouse: a short red tower on the end of a concrete breakwater, true size. (A
    // sibling of the cape lighthouse.) Set it out on the water.
    Object.assign({}, base, {
      id: 'd-rj-breakwater-light', name: 'Breakwater lighthouse', buildingType: 'landmark',
      footprint: rect(-3.5, -3.5, 3.5, 26), frontSide: 0, floors: 1, floorHeight: 2.4, roof: 'flat', setback: 0,
      wallMaterial: 'concrete', wallColor: '#b8b4aa', facadeRules: [0, 1, 2, 3].map((side) => ({ side, windows: false })),
      sections: [
        { id: 'ds-rj-bl-light', name: 'Lighthouse', on: 'main', footprint: rect(-1.8, -1.8, 1.8, 1.8), floors: 1, floorHeight: 12, roof: 'flat', structure: 'lighthouse', wallMaterial: 'stucco', wallColor: '#c63a2e', facadeRules: [] },
        ...[-1, 1].map((s) => ({ id: 'ds-rj-bl-tetra' + (s < 0 ? 'w' : 'e'), name: 'Tetrapods', on: '', footprint: s < 0 ? rect(-7.6, -2, -3.6, 26) : rect(3.6, -2, 7.6, 26), floors: 1, floorHeight: 2, roof: 'flat', structure: 'tetrapods', wallMaterial: 'concrete', wallColor: '#a8a49a', facadeRules: [] })),
      ],
    }),
  ];
  MB.defaults.okinawaLandmarks = ['d-oki-castle-hall', 'd-oki-arch-gate', 'd-oki-lighthouse', 'd-oki-market-hall', 'd-oki-ferris-wheel'];
  MB.defaults.ruralJapanLandmarks = ['d-rj-castle-keep', 'd-rj-village-shrine', 'd-rj-gassho-house', 'd-rj-yubatake', 'd-rj-fire-lookout', 'd-rj-wood-station', 'd-rj-breakwater-light', 'd-rj-terrace-view'];
  MB.defaults.westLandmarks = ['d-la-observatory', 'd-sf-ferry-terminal', 'd-sd-bell-tower', 'd-lv-resort-casino', 'd-lv-louis-casino', 'd-lv-jazz-casino', 'd-hnl-harbor-tower'];
  MB.defaults.tokyoLandmarks = ['d-tky-lattice-tower', 'd-tky-temple-gate', 'd-tky-forest-shrine', 'd-tky-brick-station', 'd-tky-castle-moat', 'd-tky-twin-towers'];
  // the landmark designs every map starts with (the others come with their packs' maps)
  MB.defaults.nycLandmarks = ['d-nyc-deco-spire', 'd-nyc-cathedral', 'd-nyc-terminal'];
  MB.defaults.chicagoLandmarks = ['d-chi-water-tower', 'd-chi-black-tower', 'd-chi-museum', 'd-chi-fieldhouse'];
  MB.defaults.nolaLandmarks = ['d-nola-cathedral', 'd-nola-colonial-hall'];
  MB.defaults.colonialLandmarks = ['d-nec-meeting-house', 'd-nec-town-hall'];
  MB.defaults.rebuiltLandmarks = ['d-town-water-tower', 'd-pnw-fire-lookout', 'd-dsw-mission', 'd-courthouse-square', 'd-rfl-grain-elevator', 'd-cnu-mill-clock-tower'];
  MB.defaults.everyMapLandmarks = ['d-jackson-antler-arch', 'd-bos-statehouse', 'd-bos-obelisk', 'd-bos-meeting-house', 'd-bos-market-hall', 'd-dc-domed-hall', 'd-dc-temple-memorial', 'd-dc-obelisk', ...MB.defaults.nycLandmarks, ...MB.defaults.chicagoLandmarks, ...MB.defaults.nolaLandmarks, ...MB.defaults.colonialLandmarks, ...MB.defaults.rebuiltLandmarks, ...MB.defaults.westLandmarks, ...MB.defaults.tokyoLandmarks, ...MB.defaults.okinawaLandmarks, ...MB.defaults.ruralJapanLandmarks];
  MB.defaults.dcLandmarks = ['d-dc-domed-hall', 'd-dc-temple-memorial', 'd-dc-obelisk'];
  MB.defaults.bostonLandmarks = ['d-bos-statehouse', 'd-bos-obelisk', 'd-bos-meeting-house', 'd-bos-market-hall'];
})();
