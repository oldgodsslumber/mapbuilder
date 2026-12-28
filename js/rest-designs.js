/* The buildings of rest areas and truck stops (js/rest-carve.js C.PLANS) as designs for the Building Designer, every room
 * laid out (js/inside.js). None is in a map until one is placed (js/roadside-tool.js): made then, one for each kind and look.
 *   restDesigns.id(kind, look, turned)     its design's id
 *   restDesigns.make(kind, look, turned)   the design. turned: its rooms the other way round, left for right
 *   restDesigns.LOOKS                      kind -> the looks it comes in: a road department's four, or a fuel company's
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), RD = (MB.restDesigns = {}), C = MB.restCarve, r2 = (v) => Math.round(v * 100) / 100;
  const REST = ['parkway', 'interstate', 'prairie', 'mesa'], GAS = ['gasred', 'gasblue', 'gasgreen', 'gasorange'], FH = 3.6;
  RD.TYPES = { roadside: 'rest-area', restarea: 'rest-area', welcome: 'rest-area', plaza: 'service-plaza', truckstop: 'truck-stop', travel: 'truck-stop', truckplaza: 'truck-stop' };
  RD.LOOKS = Object.fromEntries(Object.keys(C.PLANS).map((k) => [k, RD.TYPES[k] === 'rest-area' ? REST : GAS]));
  const OUT = {
    parkway: { wallMaterial: 'fieldstone', wallColor: '#8f8674', trimColor: '#2f5a3c', roof: 'gable', roofMaterial: 'standing-seam-metal', roofColor: '#2f5a3c' },
    interstate: { wallMaterial: 'brick', wallColor: '#a4553f', trimColor: '#eceae2', roof: 'hip', roofMaterial: 'asphalt-shingle', roofColor: '#4a4e54' },
    prairie: { wallMaterial: 'limestone', wallColor: '#cdbf9e', trimColor: '#7e3026', roof: 'hip', roofMaterial: 'standing-seam-metal', roofColor: '#8a3428' },
    mesa: { wallMaterial: 'stucco', wallColor: '#c98d63', trimColor: '#5d3a26', roof: 'parapet' },
    gasred: { wallMaterial: 'brick', wallColor: '#b9ab97', trimColor: '#c4281f', roof: 'parapet' }, gasblue: { wallMaterial: 'stucco', wallColor: '#e4e6e4', trimColor: '#1f4f9a', roof: 'parapet' },
    gasgreen: { wallMaterial: 'fieldstone', wallColor: '#a59a82', trimColor: '#1f7a48', roof: 'parapet' }, gasorange: { wallMaterial: 'fiber-cement', wallColor: '#d9cdb8', trimColor: '#26457a', roof: 'parapet' },
  };
  const BRIGHT = /^(road-lobby|road-vending|truck-store|truck-diner|truck-fast)$|^null$/, WET = /^(road-women|road-men|road-family|road-cleaning|road-stock|road-linen|drivers-shower|drivers-laundry)$/;
  RD.id = (kind, look, turned) => `d-rest-${kind}-${look}${turned ? '-t' : ''}`;
  // the middles of its front doors, from its left end; kept: the building as it stands
  RD.doors = (kind, turned) => C.PLANS[kind].out.filter((d) => d[2] === 's').map((d) => (turned ? C.RULES.KINDS[kind].house[0] - d[0] : d[0]));
  RD.make = (kind, look, turned) => {
    const K = C.RULES.KINDS[kind], P = C.PLANS[kind], [W, D] = K.house, X = -W / 2, Y = -D / 2, t = !!turned, box = (r) => (t ? [W - r[2], r[1], W - r[0], r[3]] : r), at = (r) => { const q = box(r); return [q[0] + X, q[1] + Y, q[2] + X, q[3] + Y].map(r2); }, face = (s) => (t ? { w: 'e', e: 'w' }[s] || s : s); let id = 0;
    const inside = [...P.halls.map(([name, r], i) => ({ id: 'h' + (i + 1), floor: 0, hall: true, name, rect: at(r), seed: i + 1 })),
      ...P.rooms.map(([name, place, r, s, more = {}], i) => { const flat = s === 's' || s === 'n'; return { id: 'z' + (i + 1), floor: 0, name, place, rect: at(r), seed: i + 1, face: face(s), ...(place ? {} : { own: true }), ...(more.at != null ? { at: t && flat ? 1 - more.at : more.at } : {}), ...(more.areas ? { areas: more.areas.map(([type, q], k) => ({ id: 'a' + (k + 1), type, rect: at(q) })) } : {}) }; })];
    // ---- its outside walls: doors where the plan has them, glass before the bright rooms, high windows over the wet ones
    const openings = [[], [], [], []], SIDE = { s: 0, e: 1, n: 2, w: 3 }, along = (s, x, y) => (s === 's' ? x : s === 'n' ? W - x : s === 'e' ? y : D - y);
    const doors = P.out.map(([x, y, s, w, glass]) => ({ x: t ? W - x : x, y, s: face(s), w, glass }));
    for (const d of doors) openings[SIDE[d.s]].push({ id: 'o' + ++id, kind: 'door', door: d.glass ? 'double-glass' : 'metal', x: r2(along(d.s, d.x, d.y)), z: d.glass ? 1.25 : 1.1, w: d.w, h: d.glass ? 2.5 : 2.2 });
    for (const [, place, r0, , more = {}] of P.rooms) for (const s of ['s', 'e', 'n', 'w']) {
      const r = box(r0), on = s === 's' ? r[1] < 0.01 : s === 'n' ? r[3] > D - 0.01 : s === 'w' ? r[0] < 0.01 : r[2] > W - 0.01; if (!on) continue; const flat = s === 's' || s === 'n', glass = BRIGHT.test(String(place)), wet = WET.test(String(place)); if (glass && s === 'n') continue; // (kitchens are at the back)
      const spans = more.areas && !more.areas.some((a) => a[0] === 'kitchen') && flat ? more.areas.map((a) => box(a[1])) : [r]; for (const q of spans) {
        let a = flat ? q[0] : q[1], b = flat ? q[2] : q[3]; if (glass && !flat && b - a > 9) b = a + (b - a) * 0.5; const w = glass ? 1.8 : wet ? 0.9 : 1.5, pitch = glass ? 2.5 : wet ? 2.4 : 2.6, n = Math.max(1, Math.floor((b - a - 0.7) / pitch)); if (b - a < w + 0.9) continue;
        for (let i = 0; i < n; i++) { const m = a + ((b - a) * (i + 0.5)) / n, u = along(s, flat ? m : 0, flat ? 0 : m); if (openings[SIDE[s]].some((o) => Math.abs(o.x - u) < (o.w + w) / 2 + 0.35)) continue; openings[SIDE[s]].push(Object.assign({ id: 'o' + ++id, kind: 'window', x: r2(u), w }, glass ? { z: 1.55, h: 1.9 } : wet ? { z: 2.55, h: 0.55 } : { z: 1.65, h: 1.4 })); }
      }
    }
    const rect = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], q = OUT[look], sections = [];
    // (a truck plaza's bays, a building of their own beyond the parking: where the lot has them, js/rest-carve.js)
    if (K.shop) {
      const L = C.carve(kind, { seed: 1, side: t ? -1 : 1 }), s = [L.shop[0] - L.building[0], L.shop[1] - L.building[1], L.shop[2] - L.building[0], L.shop[3] - L.building[1]].map(r2), w = s[2] - s[0], r = [s[0] + X, s[1] + Y, s[2] + X, s[3] + Y].map(r2), bays = [];
      for (let i = 0; i < K.shop; i++) bays.push(r2((w * (i + 0.5)) / K.shop)); const big = (x) => ({ id: 'o' + ++id, kind: 'door', door: 'truck-bay', x, z: 2.15, w: 4, h: 4.3 });
      sections.push({ id: 'shop', name: 'Truck service', on: '', footprint: rect(r), floors: 1, floorHeight: 5.6, ...q, roof: 'parapet', features: ['ac-units'], facadeRules: [{ side: 0, openings: bays.map(big) }, { side: 1, windows: false }, { side: 2, openings: bays.map(big) }, { side: 3, windows: false }] });
      inside.push({ id: 'z90', floor: 0, name: 'Truck service', place: 'truck-shop', rect: r, seed: 90, face: 's' });
    }
    return { id: RD.id(kind, look, turned), name: K.name, buildingType: RD.TYPES[kind], frontSide: 0, wallMaterial: null, wallColor: null, roofColor: null, trimColor: null, windowStyle: 'picture', ...q, floors: 1, floorHeight: FH, parking: false, grounds: 'rest', rest: kind, ...(t ? { turned: true } : {}), insideStyle: look, features: D > 9 ? ['ac-units'] : [],
      footprint: rect([X, Y, X + W, Y + D].map(r2)), facadeRules: openings.map((o, side) => (o.length ? { side, openings: o.sort((a, b) => a.x - b.x) } : { side, windows: false })), sections, inside };
  };
})(typeof window !== 'undefined' ? window : globalThis);
