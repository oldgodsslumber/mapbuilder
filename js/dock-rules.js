/* Loading docks, shared by every place that takes trucks (js/ware-carve.js, and the trucking places): the sizes, and
 * the pieces a lot is put together from. Meters. A lot's frame: u along the street, v back from it.
 *   docks.TRUCKS[t]                                  what backs in: { w, l } of it, `court` the clear depth its dock wall needs
 *   docks.truck({ depth, jp, small }, rnd)           which of them a court this deep takes
 *   docks.row(from, to, truck, { most, rnd, drive }) the doors in a dock wall: [{ at, w, dock }] (`at` its middle, along the wall)
 *   docks.stand(door, wall, side, truck)             where the truck at that door stands: a rect. side: the way it sticks out
 *   docks.stalls(rect, along)                        car stalls in a rect: { n, w }
 *   docks.gate(W, o)                                 the way in off the street: { a, b, house }
 *   docks.reach(W, D, solid, open, from, to, wide)   which of the points `to` a thing this wide cannot get to
 * Sizes marked * are looked up (INDUSTRY_PLAN.md); trucks true size where a lot holds them. The rest are ours.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.docks = {}), r2 = (v) => Math.round(v * 100) / 100;
  Q.PITCH = 3.66;            // * (12 ft from one dock door's middle to the next)
  Q.DOOR = 2.6;              // * (a dock door; 8.5 to 9 ft)
  Q.DRIVE = 3.6;             // a drive-in door, at the ground
  Q.SILL = 1.2;              // * (48 to 52 in: the dock's floor over the court)
  Q.LANE = 6; Q.ONE = 4;     // a drive two trucks pass in; one way
  Q.STALL = [2.7, 5.5, 6.4]; // (a car's stall, and the way behind it)
  Q.WALK = 1.5;
  Q.TRUCKS = {
    // * (a 53 ft trailer and its 120 ft court, where the lot has the depth; a 40 ft one on a middling lot; a box truck on a tight one)
    semi: { w: 2.6, l: 16.2, court: [36.6, 40], turn: 13, gate: 10 },
    rig: { w: 2.6, l: 12.4, court: [24, 30], turn: 11, gate: 9 },
    box: { w: 2.45, l: 7.8, court: [14.5, 19], turn: 6.5, gate: 6.5 },
    jp: { w: 2.3, l: 6.4, court: [11.5, 15], turn: 5, gate: 5.5 }, // (a Japanese 4 ton truck or smaller)
  };
  Q.truck = (o, rnd) => (o.jp ? 'jp' : o.depth >= Q.TRUCKS.semi.court[0] && !o.small ? 'semi' : o.depth >= Q.TRUCKS.rig.court[0] && !o.small ? 'rig' : 'box');
  // from, to: the free length of the wall. drive: the first door is a drive-in one, down a ramp
  Q.row = (from, to, truck, o = {}) => {
    const n = Math.min(o.most || 99, Math.floor((to - from) / Q.PITCH)); if (n < 1) return [];
    const len = n * Q.PITCH, at0 = from + (o.mid ? (to - from - len) / 2 : 0) + Q.PITCH / 2;
    return Array.from({ length: n }, (_, i) => ({ at: r2(at0 + i * Q.PITCH), w: o.drive && i === n - 1 && n > 1 ? 3 : Q.DOOR, dock: !(o.drive && i === n - 1 && n > 1) }));
  };
  // wall: where the wall stands; side: 'v-' (the truck in front of it, toward the street), 'v+', 'u+', 'u-'
  Q.stand = (d, wall, side, truck) => {
    const t = Q.TRUCKS[truck], a = d.at - t.w / 2, b = d.at + t.w / 2;
    return (side === 'v-' ? [a, wall - t.l, b, wall] : side === 'v+' ? [a, wall, b, wall + t.l] : side === 'u+' ? [wall, a, wall + t.l, b] : [wall - t.l, a, wall, b]).map(r2);
  };
  Q.mouth = (r, side, turn) => { const u = (r[0] + r[2]) / 2, v = (r[1] + r[3]) / 2, k = turn / 2; return side === 'v-' ? [u, r[1] - k] : side === 'v+' ? [u, r[3] + k] : side === 'u+' ? [r[2] + k, v] : [r[0] - k, v]; };
  Q.stalls = (r, along) => { const l = along === 'v' ? r[3] - r[1] : r[2] - r[0], n = Math.max(0, Math.floor((l + 0.01) / Q.STALL[0])); return { n, w: n ? l / n : 0 }; };
  // at: where its middle would like to be; keep it inside [lo, hi]. A gatehouse where there is a guard: many doors, and room
  Q.gate = (W, o) => { const w = Math.min(Q.TRUCKS[o.truck].gate, o.hi - o.lo), a = Math.max(o.lo, Math.min(o.hi - w, o.at - w / 2)); return { a: r2(a), b: r2(a + w), house: (o.doors || 0) >= 8 && o.hi - o.lo > w + 5 }; };
  // solid: rects nothing drives through; open: rects it drives on. Half meter squares; a point is reached if the thing stands on it
  Q.reach = (W, D, open, solid, from, to, wide) => {
    const S = 0.5, nx = Math.ceil(W / S), ny = Math.ceil(D / S), ok = new Uint8Array(nx * ny), k = wide / 2;
    const fill = (l, v) => { for (const r of l) for (let y = Math.max(0, Math.floor(r[1] / S + 0.499)); y < Math.min(ny, Math.ceil(r[3] / S - 0.499)); y++) for (let x = Math.max(0, Math.floor(r[0] / S + 0.499)); x < Math.min(nx, Math.ceil(r[2] / S - 0.499)); x++) ok[y * nx + x] = v; };
    fill(open, 1); fill(solid, 0);
    const sum = new Int32Array((nx + 1) * (ny + 1)); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) sum[(y + 1) * (nx + 1) + x + 1] = ok[y * nx + x] + sum[y * (nx + 1) + x + 1] + sum[(y + 1) * (nx + 1) + x] - sum[y * (nx + 1) + x];
    const h = Math.max(0, Math.floor(k / S)), free = (x, y) => { const a = Math.max(0, x - h), b = Math.min(nx, x + h), c = y - h < 0 ? 0 : y - h, d = Math.min(ny, y + h); if (x - h < 0 || x + h > nx || y + h > ny) return false; const n = nx + 1; return sum[d * n + b] - sum[c * n + b] - sum[d * n + a] + sum[c * n + a] === (b - a) * (d - c); };
    const seen = new Uint8Array((nx + 1) * (ny + 1)), q = [], push = (x, y) => { if (x < 0 || y < 0 || x > nx || y > ny || seen[y * (nx + 1) + x] || !free(x, y)) return; seen[y * (nx + 1) + x] = 1; q.push([x, y]); };
    const near = (p, f) => { const x = Math.round(p[0] / S), y = Math.round(p[1] / S); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) f(x + i, y + j); };
    near(from, push); for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
    return to.filter((p) => { let hit = false; near(p, (x, y) => { if (x >= 0 && y >= 0 && x <= nx && y <= ny && seen[y * (nx + 1) + x]) hit = true; }); return !hit; });
  };
})(typeof window !== 'undefined' ? window : globalThis);
