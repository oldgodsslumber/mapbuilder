// Landmark designs from real places, for maps of Marblehead and the Coastal New England packs:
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
  ];
  // the landmark designs every map starts with (the others come with their packs' maps)
  MB.defaults.everyMapLandmarks = ['d-jackson-antler-arch', 'd-bos-statehouse', 'd-bos-obelisk', 'd-bos-meeting-house', 'd-bos-market-hall', 'd-dc-domed-hall', 'd-dc-temple-memorial', 'd-dc-obelisk'];
  MB.defaults.dcLandmarks = ['d-dc-domed-hall', 'd-dc-temple-memorial', 'd-dc-obelisk'];
  MB.defaults.bostonLandmarks = ['d-bos-statehouse', 'd-bos-obelisk', 'd-bos-meeting-house', 'd-bos-market-hall'];
})();
