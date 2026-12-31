// The sizes and parts of stairs and elevators: the floor they take and where their flights, landings and cars are.
// The Building Designer's plan is drawn by these (js/inside.js) and the pieces built by them (js/furnish-shafts.js).
// Risers at most 178 mm, treads 280 mm, flights and landings at least 1.12 m (the US building code's); elevators by a
// maker's shaft for a 2500 lb car, 2.54 x 1.78 m inside its walls.
(function (g) {
  const MB = (g.MB = g.MB || {}), S = (MB.stairShape = {}), r2 = (v) => Math.round(v * 100) / 100;
  const RISE = 0.178, TREAD = 0.28, LAND = 1.2, SW = 0.15, CAR = { lift: [2.54, 1.78], service: [2.3, 2.75] };
  S.steps = (fh) => Math.ceil(fh / RISE - 1e-6);
  // the floor it takes: [along its front, back from it]
  // (turns 2: a stairwell between high floors, doubling back twice, four flights in the depth of two)
  // (side: 'left' or 'right', a stairwell whose door is in that long side, onto its lower landing, both landings a little shallower)
  const landOf = (side) => (side ? 1.1 : LAND);
  S.shaftSize = (kind, fh, cars = 1, turns = 1, side = null, slim = false) => {
    const LAND = landOf(side || slim), WW = 2 * SW + (slim ? 2.35 : 2.5); // (slim: along an outside wall, its flights 7 cm narrower and its landings like those)
    if (turns > 1 && kind === 'stairwell') return [WW, 2 * SW + 2 * LAND + (Math.ceil(S.steps(fh) / 4) - 1) * TREAD].map(r2);
    const n = S.steps(fh), half = (Math.ceil(n / 2) - 1) * TREAD;
    if (kind === 'grand') return [4.9, half + 1.6]; if (kind === 'straight') return [1.4, (n - 1) * TREAD];
    if (kind === 'stairwell') return [WW, 2 * SW + 2 * LAND + half].map(r2);
    const c = CAR[kind]; return [cars * c[0] + (cars + 1) * SW, c[1] + 2 * SW].map(r2);
  };
  // (opt, for a stairwell through floors of several heights: long, how deep its shaft is on all of them, the landings
  // at the back taking what is over; split, two turns to the floor, a landing over the door between them)
  // Its parts in its own meters, front at y = 0: flights { r, up: 1 | -1 (climbs away from the front or back to it),
  // n risers, z0, z1 }, pads { r, z } the landings, cars [r]. One floor's worth, from its floor to the next.
  S.climb = (kind, W, D, fh, opt = {}) => {
    const LAND = landOf(opt.side || opt.slim);
    if (opt.turns > 1 && kind === 'stairwell') { const n = S.steps(fh), a = Math.ceil(n / 4), x0 = SW, x1 = W - SW, y0 = SW, y1 = D - SW, m = W / 2, end = y0 + LAND + (a - 1) * TREAD, o = { W, D, flights: [], pads: [], cars: [] }; let k = 0; for (let i = 0; i < 4; i++) { const q = Math.floor((n - k) / (4 - i)), z0 = (fh * k) / n, z1 = (fh * (k + q)) / n; o.flights.push({ r: i % 2 ? [x0, y0 + LAND, m - 0.05, end] : [m + 0.05, y0 + LAND, x1, end], up: i % 2 ? -1 : 1, n: q, z0, z1 }); k += q; if (!i) o.pads.push({ r: [x0, y0, x1, y0 + LAND], z: 0, floor: true }); if (i < 3) o.pads.push({ r: i % 2 ? [x0, y0, x1, y0 + LAND] : [x0, end, x1, y1], z: z1 }); } return o; }
    if (kind === 'stairwell' && opt.split) {
      const h = fh / 2, u = S.climb(kind, W, D, h, { side: opt.side, slim: opt.slim }), up = (q) => Object.assign({}, q, { z0: q.z0 + h, z1: q.z1 + h }), [low, high] = u.pads;
      return { W, D, flights: [...u.flights, ...u.flights.map(up)], pads: [low, high, { r: low.r, z: h }, { r: high.r, z: high.z + h }], cars: [] };
    }
    const n = S.steps(fh), a = Math.ceil(n / 2), zm = (fh * a) / n, half = (a - 1) * TREAD, o = { W, D, flights: [], pads: [], cars: [] };
    if (kind === 'grand') { const m = D - half, c = W / 2, w = 1.0, s = (W - 2 * w - 0.1) / 2; o.flights.push({ r: [c - w, 0, c + w, half], up: 1, n: a, z0: 0, z1: zm }, { r: [0, 0, s, half], up: -1, n: n - a, z0: zm, z1: fh }, { r: [W - s, 0, W, half], up: -1, n: n - a, z0: zm, z1: fh }); o.pads.push({ r: [0, D - m, W, D], z: zm }); }
    else if (kind === 'straight') o.flights.push({ r: [0, 0, W, D], up: 1, n, z0: 0, z1: fh });
    else if (kind === 'stairwell') { const x0 = SW, x1 = W - SW, y0 = SW, y1 = D - SW, m = W / 2, end = y0 + LAND + half; o.flights.push({ r: [m + 0.05, y0 + LAND, x1, end], up: 1, n: a, z0: 0, z1: zm }, { r: [x0, y0 + LAND, m - 0.05, end], up: -1, n: n - a, z0: zm, z1: fh }); o.pads.push({ r: [x0, y0, x1, y0 + LAND], z: 0, floor: true }, { r: [x0, end, x1, y1], z: zm }); }
    else { const w = CAR[kind][0], k = Math.max(1, Math.round((W - SW) / (w + SW))), p = (W - SW) / k; for (let i = 0; i < k; i++) o.cars.push([SW + i * p, SW, (i + 1) * p, D - SW]); }
    return o;
  };
  S.TREAD = TREAD; S.WALL = SW;
})(typeof window !== 'undefined' ? window : globalThis);
