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
  };

  // ---- what each kind of place asks of its lot ----------------------------------------------------------
  // per: m² of floor to a stall; least: the fewest stalls; wait: cars waiting in a lane, wanted and the
  // fewest; lanes: how many side by side at most; load: it takes deliveries by truck.
  Q.KINDS = {
    bank: { per: 26, least: 4, wait: [3, 2], lanes: 3, load: false },
    pharmacy: { per: 30, least: 5, wait: [3, 2], lanes: 1, load: true },
  };
  // where the parking is, by the look of the town (odds): before the building, beside it or behind it
  Q.LAYOUTS = ['parking in front', 'parking beside', 'parking behind'];
  Q.WHERE = {
    colonial: [1, 5, 6], nautical: [2, 5, 4], urban: [1, 4, 5], vintage: [1, 4, 5], suburban: [7, 3, 1], farm: [6, 4, 1], gulf: [5, 4, 2], lodge: [3, 5, 3], southwest: [7, 3, 1], vegas: [7, 2, 1], socal: [5, 4, 2], tropical: [5, 4, 2],
  };
})(typeof window !== 'undefined' ? window : globalThis);
