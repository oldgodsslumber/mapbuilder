/* The rooms of Louis' (js/louis-design.js, LOUIS_CASINO_PLAN.md, "The smaller Louis'"). So far only the two tall rooms the
 * front doors lead to, as bare walls, floor, lamps and columns (js/inside.js N.askBare); the rest is the plan's stage B.
 *   MB.louis.rooms(P)   design.inside, in the design's meters. P: MB.louis.PLAN. Everything below is in the plan's own.
 * who: 'public', 'guest' (behind a room key), 'staff', or 'secure' (the money: cage, vault, count room and the way into it).
 * A door is drawn once, D(from, to, ..), and given to both rooms it joins.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Lo = MB.louis, r2 = (v) => Math.round(v * 100) / 100;
  // the plain finishes: walls, floor, ceiling, lamps
  const CREAM = 0xefe6d2, WHITE = 0xf4efe4, STONE = 0xe2d8c2;
  const chand = (every, z) => ({ kind: 'chandelier', form: 'arms', temp: 'warm', finish: 'brass', glow: 'cream', every, ...(z ? { z } : {}) });
  const F = {
    palace: { finish: { wall: CREAM, ceiling: WHITE, floorMat: 'floor.marble-slab.0', light: { gain: 1.6 } }, lamp: chand(5, 3.9) },
    great: { finish: { wall: CREAM, ceiling: WHITE, floorMat: 'floor.marble-cabochon.0', light: { gain: 3.2 } }, lamp: chand(7, 6.6) },
  };

  Lo.rooms = (P) => {
    const X = -P.W / 2, Y = -P.D / 2, to = (r) => [r2(r[0] + X), r2(r[1] + Y), r2(r[2] + X), r2(r[3] + Y)], out = [], by = new Map();
    const Z = (id, floor, name, rect, look, who, more = {}) => { const { tall, ...rest } = more, L = F[look], z = { id, floor, hall: true, name, who, rect, seed: out.length + 1, ...(tall ? { tall } : {}), bare: { finish: L.finish, lamp: L.lamp, doors: [], blocks: [], ...rest } }; out.push(z); by.set(id, z); return z; };
    const D = (a, b, x, y, w, top) => { for (const z of [a, b]) by.get(z).bare.doors.push({ x, y, w, top }); };
    const block = (z, rect, z0, z1, color, more = {}) => by.get(z).bare.blocks.push({ rect, z0, z1, color, ...more });

    Z('mirrors', 0, 'Hall of Mirrors', [16, -1.5, 40, 7.7], 'great', 'public', { tall: 2 }); Z('arcade', 0, 'Arcade', [16, 7.7, 40, 10.5], 'palace', 'public', { lamp: chand(5.6, 4.4) });
    Z('casino', 0, 'Casino', [12, 10.5, 40, 26], 'great', 'public', { tall: 2, finish: Object.assign({}, F.great.finish, { floorMat: 'floor.marble-cabochon.1' }), lamp: chand(7, 6.8) });
    D('mirrors', 'arcade', 28, 7.7, 21, 4.6); for (const x of [20.6, 28, 35.4]) D('arcade', 'casino', x, 10.5, 5, 4.2);
    // (the casino's columns: three down each side, clear of the tables, under beams that part the ceiling in fields)
    const COL = [16.95, 35.05], ROWS = [12.5, 17.3, 21.9], [x0, y0, x1, y1] = by.get('casino').rect, beam = (r) => { block('casino', r, 9.8, 10.7, WHITE, { soft: true }); };
    for (const x of COL) for (const y of ROWS) { block('casino', [x - 0.35, y - 0.35, x + 0.35, y + 0.35], 0, 10.7, WHITE); block('casino', [x - 0.46, y - 0.46, x + 0.46, y + 0.46], 0, 0.3, STONE); block('casino', [x - 0.5, y - 0.5, x + 0.5, y + 0.5], 9.2, 9.8, STONE, { soft: true }); }
    for (const y of ROWS) beam([x0, y - 0.32, x1, y + 0.32]); for (const x of COL) { let a = y0; for (const y of [...ROWS, y1 + 0.32]) { beam([x - 0.32, a, x + 0.32, y - 0.32]); a = y + 0.32; } }

    // (what is seen from one of them, however far off: js/interiors-live.js keeps those standing)
    for (const [id, l] of Object.entries({ casino: 'arcade mirrors', mirrors: 'arcade casino', arcade: 'mirrors casino' })) by.get(id).sees = l.split(' ');

    // (into the design's meters)
    const pt = (d) => Object.assign({}, d, { x: r2(d.x + X), y: r2(d.y + Y) }), fine = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => Math.round(v * 1000) / 1000);
    return out.map((z) => { const b = Object.assign({}, z.bare, { doors: z.bare.doors.map(pt), blocks: z.bare.blocks.map((q) => Object.assign({}, q, { rect: fine(q.rect) })) }); if (!b.blocks.length) delete b.blocks; return Object.assign({}, z, { rect: to(z.rect), bare: b }); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
