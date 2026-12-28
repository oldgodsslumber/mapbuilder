/* The rules for what stands in front of a business: its planters, benches and boards on the sidewalk, its post sign and
 * hedge where it has a front yard, the planted strip and the bed round the sign where it has a parking lot.
 * js/front-carve.js lays a front out by these; js/front-plan.js does it in the app; js/front-3d.js draws it. Meters.
 * Numbers marked * are from codes and guides: a Massachusetts town's sandwich boards (24 x 42 in, 48 in of walk left
 * clear), Minneapolis and Boston street guides (2 ft along the wall for the shop's things), PSRC (5 ft for two people
 * abreast), Lancaster OH and Sugar Grove IL (a 36 in hedge before parking, no more in a driver's view), Chicago (12 in
 * right by the way out), Evendale OH and Lake Zurich IL (2 to 3 ft of bed round a sign).
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.frontRules = {});
  Q.WALK = { clear: 1.22, good: 1.52, door: 0.15, end: 0.3, share: 0.55, wall: 0.08 }; // * (clear: never less; share: how much of a shop's front its things may take)
  Q.HEDGE = { h: 0.8, w: 0.6, most: 0.92, low: 0.3, view: 3, least: 1.4 }; // * (low: beside a way out, for `view` meters)
  Q.SIGN = { bed: 0.75, crown: 2.6, door: 3 }; // * (bed: planted this far round; crown: no tree this near its ends; door: nor this near straight out from the front door)

  // What may stand out: w along the wall, d out from it, h; tall: hides glass, so it stands between windows or by a door
  Q.THINGS = {
    tub: { label: 'Planter', w: 0.44, d: 0.44, h: 0.95 },
    barrel: { label: 'Half barrel of flowers', w: 0.58, d: 0.58, h: 0.75 },
    topiary: { label: 'Clipped box in a pot', w: 0.42, d: 0.42, h: 1.25 },
    trough: { label: 'Planter under the window', w: 1.3, d: 0.34, h: 0.6 },
    bench: { label: 'Bench', w: 1.45, d: 0.56, h: 0.85 },
    aframe: { label: 'Sandwich board', w: 0.5, d: 0.6, h: 0.95 },
    cafe: { label: 'Cafe table and two chairs', w: 1.5, d: 0.92, h: 0.75 },
    bookcart: { label: 'Cart of books', w: 1.1, d: 0.5, h: 1.05 },
    crates: { label: 'Crates of produce', w: 1.5, d: 0.6, h: 0.8 },
    buckets: { label: 'Buckets of flowers', w: 1.4, d: 0.55, h: 0.8 },
    antiques: { label: 'Chair and a small table', w: 1.2, d: 0.55, h: 0.9 },
    marine: { label: 'Coiled rope and buoys', w: 1.1, d: 0.55, h: 0.7 },
    kegs: { label: 'Barrels', w: 1.2, d: 0.58, h: 0.85 },
    rack: { label: 'Rack of postcards', w: 0.45, d: 0.45, h: 1.5 },
  };
  const FLORAL = ['tub', 'barrel', 'topiary'];
  Q.PLANTERS = { colonial: { barrel: 3, tub: 3, topiary: 2 }, coastal: { barrel: 3, tub: 4, topiary: 1.5 }, city: { tub: 4, topiary: 4, barrel: 1 }, suburb: { tub: 5, barrel: 2, topiary: 1 }, desert: { tub: 5 }, mountain: { barrel: 5, tub: 1 } };

  // What each trade puts out, with its odds. pair: planters either side of the door; show: its goods; seat, board.
  const T = (pair, trough, show, bench, cafe, board) => ({ pair, trough, show, bench, cafe, board });
  Q.TRADES = {
    cafe: T(0.4, 0.3, null, 0.3, 0.85, 0.7), bakery: T(0.5, 0.45, null, 0.5, 0.4, 0.7), icecream: T(0.35, 0.2, null, 0.85, 0.3, 0.7), restaurant: T(0.65, 0.4, null, 0.15, 0.55, 0.45),
    bar: T(0.5, 0.2, ['kegs', 0.4], 0.2, 0.2, 0.6), tavern: T(0.6, 0.2, ['kegs', 0.5], 0.3, 0.15, 0.5), pub: T(0.6, 0.3, ['kegs', 0.5], 0.25, 0.25, 0.6),
    books: T(0.3, 0.25, ['bookcart', 0.8], 0.4, 0, 0.45), gifts: T(0.45, 0.4, ['rack', 0.55], 0.3, 0, 0.45), antique: T(0.35, 0.2, ['antiques', 0.8], 0.15, 0, 0.45), gallery: T(0.7, 0.15, null, 0.3, 0, 0.25), boutique: T(0.7, 0.35, null, 0.2, 0, 0.4),
    marine: T(0.25, 0.2, ['marine', 0.8], 0.3, 0, 0.3), chandlery: T(0.25, 0.2, ['marine', 0.85], 0.3, 0, 0.3), outfitter: T(0.35, 0.3, null, 0.45, 0, 0.4), general: T(0.4, 0.2, ['crates', 0.7], 0.7, 0, 0.4),
    grocer: T(0.15, 0.1, ['crates', 0.9], 0.15, 0, 0.5), florist: T(0.3, 0.3, ['buckets', 1], 0, 0, 0.4), realtor: T(0.65, 0.4, null, 0.1, 0, 0.2), pharmacy: T(0.25, 0.25, null, 0.5, 0, 0.3), salon: T(0.55, 0.35, null, 0.2, 0, 0.35), barber: T(0.35, 0.2, null, 0.45, 0, 0.3), cleaners: T(0.2, 0.25, null, 0.1, 0, 0.3), bank: T(0.8, 0.2, null, 0.3, 0, 0), inn: T(0.85, 0.3, null, 0.3, 0, 0.15),
  };
  Q.PLAIN = T(0.35, 0.25, null, 0.2, 0, 0.3); // (any other trade)
  Q.BARE = { most: 0.55, goods: 0.35, food: 0.3 }; // (many shops put nothing out at all; fewer of those with goods to show, or tables)
  Q.MOST = 3; // (things before one shop, a pair by its door counted once)

  // ---- a front yard: an inn, a general store, a restaurant in an old house
  Q.YARD = { least: 2, most: 16, sign: { w: 1.4, h: 2.15, letters: 0.18, least: 0.1 }, edge: { hedge: 4, picket: 3, none: 2 }, suburb: { hedge: 6, picket: 1, none: 1 }, gap: 0.35, in: 0.45 }; // (letters: the most and the least a post sign's letters stand, read from the walk and the road before it; gap: past each side of a walk or a drive; in: how far inside the lot line the edge runs)
  // ---- a parking lot's strip along the street
  // * (a hedge to the street, a bed round the sign, planting along the building: what the codes ask of the plainest pad)
  // wall: how deep the planting is along the front, over the walk, and down the sides, in a curb; side, back: odds of a
  // hedge down each lot line and along the back; group: shrubs in a planted corner, one every so far
  Q.LOT = { back: 0.15, wall: { front: 0.46, side: 1.1, door: 1.5, least: 1.2 }, aisle: 6.4, group: 2.6 };
  Q.PLANTED = { suburb: { front: 0.9, side: 0.9, lines: [0.85, 0.5], back: 0.75 }, colonial: { front: 0.85, side: 0.8, lines: [0.7, 0.4], back: 0.6 }, coastal: { front: 0.8, side: 0.75, lines: [0.6, 0.35], back: 0.5 }, city: { front: 0.5, side: 0.4, lines: [0.5, 0.2], back: 0.3 }, desert: { front: 0.7, side: 0.8, lines: [0.5, 0.3], back: 0.3 }, mountain: { front: 0.6, side: 0.7, lines: [0.4, 0.2], back: 0.3 } };
  // who plants what, by the look of the region
  Q.LOOKS = [[/^(desert-|lv|dsw|sgv)/, 'desert'], [/^(jh|jt|mountain)/, 'mountain'], [/^coastal-new-england/, 'coastal'], [/^(northeast-colonial)/, 'colonial'], [/^(nyc-|chi-loop|dense-|bos-|dc-|sf-|classic-northeast)/, 'city']];
  Q.lookOf = (id) => (Q.LOOKS.find(([re]) => re.test(id || '')) || [0, 'suburb'])[1];
  Q.FLORAL = FLORAL;
})(typeof window !== 'undefined' ? window : globalThis);
