/* The rules for the outside of a place: what its lot is made of and what each part must have
 * (VENUE_ENGINE_PLAN.md, "The lot as areas"). The inside's are js/venue-rules.js; js/lot-carve.js lays a lot
 * out by these. Meters. A lot's frame: u along the street, v back from it, seen from above with v up.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.lotRules = {});
  // ---- numbers (feet in the codes they come from: a stall 9 x 18, a two-way aisle 24, a one-way 12, a
  // waiting car 20, a bin truck's straight run 40)
  Q.STALL = { w: 2.75, d: 5.45, aisle: 6.4 }; // (straight in, off an aisle both ways)
  Q.ACCESS = { w: 2.6, side: 1.55, walk: 34 }; // (an accessible stall, the striped floor beside it, a van's too, and the farthest it may be on foot from the front door)
  Q.FAR = 45; // (a long walk in: at most half the stalls)
  Q.ONEWAY = 3.7; Q.LANE = 3.2; Q.LANE1 = 3.6; // (a drive one way; a drive-up's lanes side by side; one alone)
  Q.CAR = 6.1; // (a car waiting, and the gap before it)
  Q.CUT = { two: 7.2, one: 4.2, edge: 0.6, apart: 6, most: 2 }; // (where it crosses the sidewalk)
  Q.WALK = { front: 1.9, path: 1.6, side: 1.25 }; Q.STRIP = 1.8; Q.EDGE = 0.7; // (planting along the street, and down the other edges)
  Q.BINS = { w: 3.8, d: 3.3, run: 12, least: 6 }; Q.LOAD = { w: 3.4, l: 9, door: 14 };
  Q.CURB = 0.2;

  // ---- the areas -------------------------------------------------------------------------------------------
  // who: public, staff, cars; near / apart: what they are kept by and off.
  Q.AREAS = {
    'building': { label: 'Building' },
    'front walk': { label: 'Front walk', who: 'public', must: 'along the whole front, from the front door to the street without crossing a drive-up lane' },
    'path': { label: 'Path from the street', who: 'public' },
    'side walk': { label: 'Side walk', who: 'public' },
    'driveway': { label: 'Driveway', who: 'cars', must: 'meets the street' },
    'aisle': { label: 'Aisle', who: 'cars', must: 'two ways, wide enough to back out into' },
    'one-way drive': { label: 'One-way drive', who: 'cars', must: 'runs with the drive-up lane, never against it' },
    'parking': { label: 'Parking', who: 'cars', must: 'every stall opens on an aisle' },
    'accessible parking': { label: 'Accessible parking', who: 'public', must: 'the nearest stalls to the front door' },
    'drive-up lane': { label: 'Drive-up lane', who: 'cars', must: "passes the window, on the driver's side; its waiting cars block nothing" },
    'bypass': { label: 'Way round the lane', who: 'cars' },
    'loading': { label: 'Loading', who: 'staff', must: 'by the back door, off the front' },
    'dumpsters': { label: 'Dumpsters', who: 'staff', must: 'a truck drives straight at them; never at the front' },
    'patio': { label: 'Patio', who: 'public', must: 'by the dining room, off the lane' },
    'planting': { label: 'Planting' },
    // (a school's: js/campus-carve.js)
    'bus loop': { label: 'Bus loop', who: 'cars', must: 'one way, the school on the door side of a standing bus' },
    'crosswalk': { label: 'Crosswalk', who: 'public', must: 'straight from the street to the front door' },
    'playing field': { label: 'Playing field', who: 'public', must: 'level, clear of the building and the cars' },
    'basketball court': { label: 'Basketball court', who: 'public', must: 'level, by the gym' },
    'stands': { label: 'Stands', who: 'public', must: 'face the field' },
    // (a police station's: js/station-carve.js)
    'gate court': { label: 'Behind the gate', who: 'staff', must: 'from the gate straight to the doors of the closed bay' },
    'cruiser yard': { label: 'Cruiser yard', who: 'staff', must: 'fenced all round, reached only through the gate' },
    // (a fire station's: js/fire-carve.js)
    'apron': { label: 'Engine apron', who: 'staff', must: 'straight from the engines’ doors to the street, nothing parked on it' },
    'training yard': { label: 'Training yard', who: 'staff', must: 'behind the engine bays, fenced, its gate to the cars’ aisle' },
    // (a hospital's: js/hospital-carve.js)
    'ambulance bay': { label: 'Ambulance bay', who: 'staff', must: 'under a roof at the emergency ward’s own door, off a road straight to the street' },
    'helipad': { label: 'Helipad', who: 'staff', must: 'clear all round, its walk to the emergency ward' },
    'garden': { label: 'Garden', who: 'public' },
    'sign': { label: 'Sign by the street' }, 'flagpole': { label: 'Flagpole', must: 'in sight of the front door' },
    // (where the lot runs into the water: js/shore-carve.js)
    'porch': { label: 'Porch and deck', who: 'public', must: 'on posts down to the ground, however far that is' },
    'terrace': { label: 'Harbor terrace', who: 'public', must: 'from the porch steps to the head of the pier' },
    'lawn': { label: 'Lawn', who: 'public' },
    'pier': { label: 'Pier', who: 'public', must: 'starts on dry land and runs straight out until a boat floats beside it' },
    'gangway': { label: 'Gangway', who: 'public', must: 'hinged at the pier, no steeper than 1 in 3 at low water' },
    'float': { label: 'Float', who: 'public', must: 'afloat at low water, open water all round it' },
    'launching ramp': { label: 'Launching ramp', who: 'cars', must: 'a truck can back straight down it; clear of the pier' },
    'hoist': { label: 'Boat hoist', who: 'staff', must: 'on a wall with water deep enough for a keel at its foot, by the boat yard' },
    'boat yard': { label: 'Boat yard', who: 'staff', must: 'meets the head of the ramp' },
    'dinghy racks': { label: 'Dinghy racks', who: 'public', must: 'on the edge of the boat yard, their open side in' },
    'harbor walk': { label: 'Harbor walk', who: 'public', must: 'joins the boat yard, the porch steps and the pier' },
    'steps': { label: 'Steps down the bank', who: 'public' },
    'race hut': { label: 'Race committee hut', must: 'on dry ground between the harbor walk and the water, its hatch to the water; left out where there is no room' },
    'signal mast': { label: 'Signal mast', must: 'in sight of the water and the porch, clear of both' },
  };

  // ---- what each kind of place asks of its lot ----------------------------------------------------------
  // per: m² of floor to a stall; least: the fewest stalls; wait: cars waiting in a lane, wanted and the
  // fewest; lanes: how many side by side at most; load: it takes deliveries by truck.
  Q.KINDS = {
    bank: { per: 26, least: 4, wait: [3, 2], lanes: 3, load: false },
    pharmacy: { per: 30, least: 5, wait: [3, 2], lanes: 1, load: true },
    // (must: no such place without its drive-up; load 'try': where there is room; patio: tables outside, beside it)
    fastfood: { per: 11, least: 5, wait: [5, 3], lanes: 1, load: 'try', must: true },
    donut: { per: 11, least: 4, wait: [4, 2], lanes: 1, load: false, must: true },
    convenience: { per: 18, least: 5, wait: [0, 0], lanes: 0, load: 'try' },
    restaurant: { per: 10, least: 5, wait: [0, 0], lanes: 0, load: 'try', patio: 5.2 },
    strip: { per: 22, least: 6, wait: [0, 0], lanes: 0, load: 'try', long: true },
    office: { per: 28, least: 5, wait: [0, 0], lanes: 0, load: false },
  };
  // An older sort of lot (js/furniture.js pad), one that keeps its own layout (pumps, a hotel's drop-off, a big box's
  // rows): it still gets a way in on foot. So does one of the above on a lot too tight to be laid out as areas.
  Q.PATHS = ['gas', 'hotel', 'shack', 'bigbox', 'hospital', 'plaza', 'mall'];
  // the offices that stand on a parking lot of their own (the rest stand on the street)
  Q.OFFICES = ['us-office-park', 'us-medical-office', 'us-corporate-campus', 'us-corridor-tower', 'office-low-rise', 'smw-dental-office', 'smw-office-condos', 'smw-flex-building', 'dsw-professional-office', 'dsw-adobe-office', 'dsw-corridor-midrise', 'sgf-brick-office', 'pnw-wood-office', 'rfl-insurance-office', 'rfl-vet-clinic', 'rfl-clinic', 'lvs-stucco-office', 'lvs-law-office', 'lvv-medical-office', 'lvv-call-center', 'sdb-medical-office'];
  // ---- where a lot runs into the water ------------------------------------------------------------------
  // (depths and heights from the still water; tide: how far it falls below that)
  Q.SHORE = {
    dry: 0.5, tide: 0.3, near: 45, // (ground this high is dry; a lot is on the water with that much of it this near the building)
    PIER: { w: 2.6, least: 14, most: 60, deck: 2.1, float: 1.1 }, // (its deck over the water; the depth a float wants)
    GANG: { w: 1.4, l: 9 }, FLOAT: { l: 15, w: 4, room: 8 },
    RAMP: { w: 5.2, slope: 0.14, foot: 1.1, back: 10, apart: 14 }, // (down to that depth; the straight run behind it; how far from the pier)
    HOIST: { w: 5, l: 6, deep: 1 }, RACK: { d: 3, bay: 2.4 },
    YARD: { w: [14, 26], d: [9, 16] }, GRADE: 0.15, FLAT: 0.9, // (a drive's steepest; how much ground may fall across an area cars stand on)
    HUT: { w: 4.4, d: 3.2, off: 15 }, // (how far along the shore from the pier it likes to be)
    WALK: 2, TERRACE: { w: 9 }, STEP: 0.17,
  };
  // ---- a school's grounds (js/campus-carve.js) ----------------------------------------------------------
  Q.CAMPUS = {
    FRONT: [11.6, 13.5, 14.5], WALK: 2.4, // (from the front of the lot to the school; the walk along its front)
    LOOP: { w: 6.1, cut: 6.4, least: 20, verge: 9 }, // (one way round, wide enough to pass a standing bus; the fewest meters between its two ends)
    FIELD: [[60, 36], [54, 32], [46, 28], [38, 23]], COURT: [[26, 15], [15, 14]], APART: 4, // (biggest first; how far a ball game keeps from the building)
    STALLS: [12, 40], GRADE: 0.13, TOP: 0.35, // (a drive's steepest; the least a field may stand over the school before it is its own terrace)
  };
  // ---- a police station's grounds (js/station-carve.js) --------------------------------------------------
  Q.STATION = {
    FRONT: [19.2, 21, 24, 16, 13, 9, 6], LAWN: 3.6, PATH: 2.6, STOOP: 2.9, // (from the front of the lot to the station, the best first; the lawn before it; the walk to the door)
    VISIT: 5, GATE: 1.2, BACK: 2.5, NEAR: 9, // (visitors' cars each side of that walk; the gate back from the front; the walk behind; cruisers nosed to the building)
  };
  // ---- a hospital's grounds (js/hospital-carve.js) ---------------------------------------------------------
  Q.HOSPITAL = {
    FRONT: [31, 33, 30, 28, 22, 20, 18, 16.5, 15, 13, 12], STOOP: 4.4, DROP: 6.6, IN: 6.4, PATH: 2.4, ISLAND: 1.4, // (from the front of the lot to the hospital; the walk along it; the lane at the doors; the way in from the street; the walk across to the doors; the bed between the lane and the cars)
    BAY: [8.6, 7.4, 1.6], ROAD: [6.6, 6, 5], SHELTER: [4.6, 14.2], BACK: 2.4, // (from the wing to the road by it, an ambulance's length first; how wide that is; the ambulances' roof, from the front of the wing; the walk behind)
    ACCESSIBLE: 3, STAFF: 24, HELI: [15, 13.5], GARDEN: [16, 13, 10, 7, 5], // (stalls each side of the doors for whoever needs one; staff cars; how wide the helipad is, and the garden)
  };
  // ---- a fire station's grounds (js/fire-carve.js) -------------------------------------------------------
  Q.FIREHOUSE = {
    FRONT: [14, 16, 12.5, 18, 11, 9, 7], APRON: 9.5, LEVEL: 6, // (from the front of the lot to the station, the best first; the least from the doors to the street: an engine's length; how much of it is level)
    PATH: 2.4, STOOP: 2.6, SIDE: 1.6, LANE: [6, 5, 4], BACK: 2.6, SPLIT: 0.6, CARS: 11, YARD: [18, 15, 12, 9], GATE: 4.5, // (the walk to the door; the paving before it; the drive by the side; the walk behind; crew cars; how deep the training yard is, the best first)
  };
  // ---- a town hall's grounds (js/town-carve.js) ----------------------------------------------------------
  Q.TOWNHALL = {
    FRONT: [11, 12.5, 9.5, 14, 8, 7], PATH: 2.4, STOOP: 4.6, PORCH: (wide) => (wide > 27 ? Math.min(6, wide * 0.135 + 0.6) : 3.6), // (from the front of the lot to the hall, the best first; the walk to the door; the paving the porch stands on, out from the wall and to each side: as wide as js/townhall-3d.js's)
    SIDE: 1.4, LANE: [6, 5, 4], BACK: 2.6, CARS: 14, // (from the wall to the drive by it; how wide that is; the walk behind; the most cars)
  };
  // ---- the grounds of Louis', a palace casino (js/louis-carve.js) -----------------------------------------
  Q.PALACE = {
    FRONT: [34, 32, 30, 28, 24, 20, 18, 16.5], STOOP: 5.2, PORCH: 14.6, GATE: 1.4, RUN: 2.7, // (from the front of the lot to the palace; the paving its columns stand on, how far that runs each side of the doors; the gates in from the lot's edge, and the least from them to the court)
    ROUND: [5, 3.8], LANE: 6, PLAIN: [6, 12], DRIVE: 7.2, WALK: 1.8, OFF: 0.5, // (the fountain's round bed, the drive about it, the court's least and most without one; the drive up to it; a walk, and how far off the wall)
    BACK: 2.1, YARD: [10.5, 8.5], STAFF: 12, DOCK: 15.3, CAFE: 2.43, LIFTS: 20.7, // (the walk behind, the yard for the dock, staff cars; the doors: from the palace's left end, and back from the wings' front)
  };
  // ---- the grounds of Jazz Age, an old downtown casino (js/jazz-carve.js) ---------------------------------
  Q.JAZZ = {
    FRONT: [3.2, 4.5, 6.5, 9], BANQUETTE: 3, GRADE: 0.14, SIDE: 1.2, WALK: 1.7, BACK: 1.7, // (from the front of the lot to the house, the best first; the paving under its galleries; the steepest its drive may be, so that the house can stand level with the sidewalk; the walks on the left, on the right and behind)
    LANE: 6, TIGHT: 4.2, DOOR: 33.6, DOCK: 17.5, COURT: [45, 17, 60, 29], // (the way back without stalls, and its least; the hotel's own door and the dock, from the house's front left corner; its courtyard)
  };
  // ---- a gas station's lot (js/fuel-carve.js) ------------------------------------------------------------
  Q.FUEL = {
    ISLAND: 1.2, SPOT: [3, 6.5], PITCH: 7.3, ROWS: 8.8, // (a pump island's width; where a car stands to fill up; one pump to the next along an island; one island's middle to the next's, 24 ft clear between)
    BUILDING: 6.1, PASS: 3.4, TURN: 5.4, // (the least from an island to the building, 20 ft; past the end or the side of a car filling up; round the end of an island)
    CANOPY: { over: 3.3, end: 2, off: 1.2, clear: 4.6 }, // (past the island each way, past the last pump, off the building; how high its underside is)
    NEAR: 12, GREEN: 5, // (the farthest the accessible space may be from the door; the most planting along the street)
    APRON: 7, YARD: 4.8, REAR: 1.6, REST: 1, // (clear before a garage door; the side the dumpsters are on; behind the building; the narrow side)
    CUTS: [7.2, 6, 4.2], TANKS: [2.6, 5.6], AIR: [2.75, 5.45], SIGN: [2.6, 1.1], CAGE: [2.2, 0.8], ICE: [2, 0.9],
    CAR: 1.05, PER: 28, BAYCARS: 2, // (half a car, with room to steer; m2 of store to a parking space; cars left by each garage bay)
  };
  // Japan's (js/fuel-carve-jp.js): a pump at least 5 m in from the road, 4 where it hangs from the canopy; a solid wall 2 m high
  // on every side but the street; 10 m of open front, 6 deep; a building under 300 m2 (the fire service law's rules for a gas stand)
  Q.FUELJP = {
    WALL: 0.16, OPEN: 1, GAP: 0.4, REAR: 0.5, STEP: 0.9, FRONT: 0.7, ROAD: 5, ROADHANG: 4, // (the wall; where it starts back from the street; off the walls; the step before the sales room)
    SPOT: [2.5, 5], ISLAND: 0.9, HANG: 0.8, PITCH: 5.9, LANE: 1.1, PASS: 2.7, TURN: 3.9, CLEAR: 3.2, APRON: 4.8, JOIN: 5.5, CANOPY: 1.1,
    CUT: [4.2, 9], STALL: { w: 2.5, d: 5 }, WASH: [4.2, 7.6], VAC: [2.2, 0.9], OIL: [1.3, 0.8], AIR: [0.8, 0.6], VENT: [1.2, 0.4], VEND: [1.1, 0.8], VEND2: [2.2, 0.8], TANKS: [2, 4.4], SIGN: [1.5, 0.6], CAR: 0.95,
  };
  // ---- a Navy harbor base's grounds (js/navy-carve.js), in meters from its lot's front corner --------------
  Q.NAVYBASE = {
    WIDE: 170, OVER: 2.4, HQ: [65, 78], WALK: 3, LEVEL: 13, GATE: [78, 92], // (how high it stands over the sea; the headquarters' near corner; the walk along its front; the drive levels off by here; the way in, two lanes in and one out)
    ROAD: [6, 36, 164, 42], DOWN: [[57, 62.5], [107.5, 113]], // (the base road, clear of the fence; the two roads to the water)
    PARKING: [{ at: [8, 13.5, 60, 32], way: [31, 37], accessible: 2 }, { at: [110, 13.5, 152, 32], way: [128, 134], accessible: 2 }],
    AREAS: [
      { kind: 'gate canopy', at: [76, 19, 94, 27] }, { kind: 'road barriers', at: [78, 30, 92, 32.5] }, { kind: 'search bay', at: [63, 13.5, 75, 27] }, { kind: 'parade ground', at: [66, 46, 104, 71] },
      { kind: 'obstacle course', at: [10, 69, 54, 80] }, { kind: 'basketball court', at: [117, 74, 143, 82.6] }, { kind: 'picnic', at: [145, 73, 157, 83] },
      { kind: 'trailer park', at: [10, 84, 36, 92] }, { kind: 'bunker hill', at: [7, 95, 52, 109] }, { kind: 'side walk', at: [94, 6, 96.2, 36] },
    ],
    WALKS: [[83.8, 71, 86.2, 75], [30.8, 42, 33.2, 50], [139, 42, 141.4, 46], [96.2, 9.5, 101, 11.7], [54, 56, 57, 58.4], [113, 58, 117, 60.4], [54, 73, 57, 75.4], [113, 77, 117, 79.4]],
    QUAY: { from: 109.5, road: 109.5, least: 121, near: 14 }, // (concrete from here to its wall; how far past the lot the water may begin)
    PIER: { at: 85, w: 20, l: 88, deep: 3 }, BOOM: 100, DOCK: { at: [128, 146], w: 3.4, gang: 9, l: 34, fingers: [13, 22, 31], f: 1.8 },
    LIFT: { at: [150, 158.4], w: 2.2, l: 16, gantry: 7, deep: 5 }, FUEL: { at: [115, 126], d: 7 }, TOWER: 3.6, FENCE: { in: 0.8, out: 3.2 },
  };
  // ---- a country airport's grounds (js/airport-carve.js), in meters from its lot's front left corner ---------
  Q.AIRPORT = {
    WIDE: 560, DEEP: 188, MAIN: [242, 42], LEVEL: 7.5, WAY: [306, 314], ROAD: [222, 26, 420, 33], // (the terminal's near corner; the drive levels off by here; the way in; the road along the buildings' fronts)
    PARKING: [{ at: [222, 8, 300, 26], gaps: [[262, 268], [247.3, 249.7]], accessible: 2 }, { at: [322, 8, 352, 26], gaps: [[334, 340]], crew: true }],
    FRONT: [242, 39.2, 282, 41.98], WALKS: [[228, 39.2, 242, 41.98], [247.3, 20.55, 249.7, 26], [247.3, 33, 249.7, 39.2], [302.8, 33, 305.2, 39.98], [221, 54, 227.98, 56.4], [221, 39.2, 228, 41.6], [218.6, 39.2, 221, 42], [247.2, 60.02, 249.8, 76], [228, 60.02, 247.2, 62.2], [249.8, 60.02, 282, 62.2]], CROSS: [[247.3, 26, 249.7, 33], [302.8, 26, 305.2, 33]],
    AREAS: [
      { kind: 'runway', at: [[20, 148, 540, 166]] }, { kind: 'taxiway', at: [[20, 116, 540, 124], [20, 124, 30, 148], [275, 124, 285, 148], [530, 124, 540, 148]] },
      { kind: 'ramp', at: [[190, 76, 400, 116]], more: { ties: true } },
      { kind: 'ramp', at: [[40, 62, 190, 84], [40, 84, 60, 116], [176, 84, 190, 116], [302, 72, 334, 76], [373, 66, 395, 76], [400, 80, 440, 88], [440, 80, 500, 116], [448, 76, 484, 80], [510, 84, 522, 92], [510, 112, 522, 116], [344, 69.6, 364, 76], [395, 72, 400, 76]] },
      { kind: 'loading pad', at: [[506, 92, 530, 112]] }, { kind: 'aisle', at: [[412, 33, 420, 80]] },
      { kind: 'picnic', at: [[190, 42, 221, 71]] }, { kind: 'wind circle', at: [[214, 128, 232, 144]] }, { kind: 'helicopter spot', at: [[372, 98, 390, 114]] }, { kind: 'fuel point', at: [[346, 62, 362, 69.5]] }, { kind: 'beacon', at: [[170, 42, 176, 48]] }, { kind: 'weather station', at: [[446, 128, 458, 138]] },
      { kind: 'flagpole', at: [[277, 34.5, 279, 36.5]] }, { kind: 'dumpsters', at: [[353, 34, 357, 38]], more: { face: [0, -1] } }, { kind: 'sign', at: [[316.5, 2.6, 320.5, 3.6]] }, { kind: 'propeller', at: [[286, 34.5, 292, 39]] },
    ],
    FENCE: [[[420, 46], [446, 46]], [[486, 46], [558, 46], [558, 186], [2, 186], [2, 36], [187, 36], [187, 73], [224, 73], [224, 58], [228, 58]], [[282, 58], [292, 58], [292, 46], [300, 46]], [[336, 46], [412, 46]]], GATE: [412, 46, 420],
  };
  // what each kind of place on the water has out there: must, or odds
  Q.WATERSIDE = {
    yachtclub: { pier: 1, ramp: 1, yard: 1, hoist: 1, racks: 1, mast: 1, hut: 1, terrace: 1, stalls: [8, 24] },
  };
  // where the parking is, by the look of the town (odds): before the building, beside it or behind it
  Q.LAYOUTS = ['parking in front', 'parking beside', 'parking behind'];
  Q.WHERE = {
    colonial: [1, 5, 6], nautical: [2, 5, 4], urban: [1, 4, 5], vintage: [1, 4, 5], suburban: [7, 3, 1], farm: [6, 4, 1], gulf: [5, 4, 2], lodge: [3, 5, 3], southwest: [7, 3, 1], vegas: [7, 2, 1], socal: [5, 4, 2], tropical: [5, 4, 2],
  };
})(typeof window !== 'undefined' ? window : globalThis);
