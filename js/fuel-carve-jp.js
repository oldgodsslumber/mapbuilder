/* Lays out a Japanese gas station's lot as areas, from the size of the lot and of its building (the rules: js/lot-rules.js
 * Q.FUELJP): a solid wall down both sides and across the back, the front open to the street but for a low planter with the
 * price sign, the sales room at the back with its pits beside it, the car wash machine, the vacuum and the kerosene pump.
 * On a tight lot the pumps hang from the canopy, no island under them, so cars turn where they stand. A car is then
 * driven over it (js/fuel-carve.js F.reach): in off the street to every pump, pit, wash and space with every pump taken.
 *   fuelCarve.japan(o, { seed })  as fuelCarve.carve's, and { hang, wash: [rects], walls: [rects] }
 * o: { W, D, store: [w, d], garage: null | { w, d, doors, n }, door, pumps, hang, canopy, wash: 0 | 1 | 2 }
 */
(function (g) {
  const MB = g.MB, Q = MB.lotRules, F = MB.fuelCarve, r2 = (v) => Math.round(v * 100) / 100;
  const hit = (a, b, e = 0) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lay = (o, w) => {
    const K = Q.FUELJP, A = K.STALL, { W, D } = o, [sw, sd] = o.store, gr = o.garage, gw = gr ? gr.w : 0, bw = sw + gw, E = K.WALL, room = W - 2 * E - bw - 2 * K.GAP; if (room < -0.01) return 'building too wide';
    const b0 = E + K.GAP + room * w.slide, front = D - E - K.REAR - Math.max(sd, gr ? gr.d : 0), su = w.left ? b0 + gw : b0, gu = w.left ? b0 : b0 + sw;
    const store = [su, front, su + sw, front + sd], garage = gr && [gu, front, gu + gw, front + gr.d], door = su + o.door, walk = [su, front - K.STEP, su + sw, front], doors = gr ? gr.doors.map((u) => gu + (w.left ? gw - u : u)).sort((a, b) => a - b) : [];
    const build = [store, ...(garage ? [garage] : [])], aprons = garage ? [[doors[0] - 1.9, front - K.APRON, doors[doors.length - 1] + 1.9, front]] : [], walls = [[0, K.OPEN, E, D], [W - E, K.OPEN, W, D], [E, D - E, W - E, D]];
    // ---- the pumps: rows of them, `per` in a row; hanging ones need no island and stand nearer the street
    const gap = o.hang ? K.HANG : K.ISLAND, S = K.SPOT, len = (w.per - 1) * K.PITCH + S[1], rows = 2 * S[0] + gap + K.LANE, wide = (w.n - 1) * rows + gap + 2 * S[0], pw = w.along ? len : wide, pd = w.along ? wide : len, side = o.hang ? K.PASS * 0.55 : w.along ? K.TURN : K.PASS;
    const lo = Math.max(K.FRONT, (o.hang ? K.ROADHANG : K.ROAD) - (w.along ? S[0] + gap / 2 : S[1] / 2)), hi = front - (garage && w.under ? K.APRON : K.CLEAR) - pd; if (hi < lo) return 'too shallow for the pumps'; if (W - 2 * E - pw < 2 * side) return 'too narrow for the pumps';
    const zu = E + side + (W - 2 * E - pw - 2 * side) * w.at, zv = lo + (hi - lo) * (0.25 + 0.5 * w.back), zone = [zu, zv, zu + pw, zv + pd]; if (aprons.some((a) => hit(a, zone, 0.05))) return 'pumps before the pits';
    const islands = [], pumps = [], spots = [];
    for (let i = 0; i < w.n; i++) {
      const c = S[0] + gap / 2 + i * rows, put = (a, x, b, y) => (w.along ? [zu + a, zv + x, zu + b, zv + y] : [zu + x, zv + a, zu + y, zv + b]);
      if (!o.hang) islands.push(put(S[1] / 2 - 1.1, c - gap / 2, len - S[1] / 2 + 1.1, c + gap / 2));
      for (let k = 0; k < w.per; k++) { const a = S[1] / 2 + k * K.PITCH, m = put(a, c, a, c); pumps.push({ at: [m[0], m[1]], along: w.along }); for (const s of [-1, 1]) spots.push(put(a - S[1] / 2, s < 0 ? c - gap / 2 - S[0] : c + gap / 2, a + S[1] / 2, s < 0 ? c - gap / 2 : c + gap / 2 + S[0])); }
    }
    // ---- the canopy: over every car at the pumps, reaching back to a hand's width off the building where that is near
    const near = front - zone[3] < K.JOIN, C = K.CANOPY, canopy = o.canopy === false ? null : [Math.max(E + 1, zone[0] - C), Math.max(0.6, zone[1] - C * 0.6), Math.min(W - E - 1, zone[2] + C), near ? front - 0.25 : Math.min(front - 0.25, zone[3] + C)];
    // ---- the way in: the whole front, a planter in the middle of a wide one
    const isle = W > 17 ? Math.min(W * 0.3, W - 2 * (E + 0.4) - 2 * K.CUT[0]) : 0, most = (W - 2 * (E + 0.4) - isle) / 2, cw = Math.min(K.CUT[1], most), cuts = isle > 1 ? [{ u0: E + 0.4, u1: E + 0.4 + cw }, { u0: W - E - 0.4 - cw, u1: W - E - 0.4 }] : [{ u0: E + 0.4, u1: W - E - (w.sign && W > 12 ? 1.9 : 0.4) }];
    const strip = 1.1, plant = []; if (cuts.length > 1) plant.push([cuts[0].u1, 0, cuts[1].u0, strip]); else if (W - E - cuts[0].u1 > 1) plant.push([cuts[0].u1, 0, W - E, strip]);
    // ---- the car wash machine: a car drives in nose first from the front and the machine runs over it
    const wash = [], solid = () => [...build, walk, ...islands, ...walls, ...wash, ...plant, ...stalls.map((s) => s.rect), ...bits.map((b) => b.rect)], stalls = [], bits = [], keep = [...spots, ...aprons];
    const get = (more = []) => F.reach({ W, D, strip: K.OPEN, jp: true }, cuts, [...solid(), ...spots, ...more]);
    const good = () => { const all = get(); return stalls.every((s) => all(s.mouth)) && doors.every((u) => all([u - 0.9, front - 2.4, u + 0.9, front - 1.1])) && wash.every((r) => all([mid(r)[0] - 0.8, r[1] - 2.2, mid(r)[0] + 0.8, r[1] - 1.1])); };
    const clear = (r, e = 0.05) => r[0] >= E - 0.01 && r[2] <= W - E + 0.01 && r[1] > 0.5 && r[3] <= D - E + 0.01 && ![...keep, ...solid()].some((q) => hit(r, q, e));
    if (o.wash) { const Z = K.WASH; for (let n = 0; n < o.wash; n++) { let put = null; for (const u of w.first ? [E + 0.5 + n * Z[0], W - E - 0.5 - (n + 1) * Z[0]] : [W - E - 0.5 - (n + 1) * Z[0], E + 0.5 + n * Z[0]]) for (const v of [D - E - 0.5 - Z[1], front - 0.5 - Z[1] * 0.4, front - Z[1]]) { const r = [u, v, u + Z[0], v + Z[1]]; if (!put && clear(r)) put = r; } if (!put) return 'nowhere for the car wash'; wash.push(put); } }
    if (!good()) return 'a car cannot get round';
    const out = F.reach({ W, D, strip: K.OPEN, jp: true }, cuts, solid()); if (!spots.every((s) => { const m = mid(s); return w.along ? out([s[0] - 1.9, m[1] - 0.5, s[0] - 0.5, m[1] + 0.5]) || out([s[2] + 0.5, m[1] - 0.5, s[2] + 1.9, m[1] + 0.5]) : out([m[0] - 0.5, s[1] - 1.9, m[0] + 0.5, s[1] - 0.5]) || out([m[0] - 0.5, s[3] + 0.5, m[0] + 0.5, s[3] + 1.9]); })) return 'a pump nobody can reach';
    // ---- a few spaces: beside the building, then along the side walls
    const want = o.park, tryAt = (r, face, mouth) => { if (stalls.length >= want || !clear(r)) return; stalls.push({ rect: r, face, mouth }); if (!good()) stalls.pop(); };
    for (const hiSide of w.first ? [true, false] : [false, true]) for (let i = 0; i < 4; i++) { const u = hiSide ? b0 + bw + 0.4 + i * A.w : b0 - 0.4 - (i + 1) * A.w; const r = [u, front - 0.4, u + A.w, front - 0.4 + A.d]; if (r[3] < D - E) tryAt(r, [0, 1], [r[0] + 0.6, r[1] - 2, r[2] - 0.6, r[1] - 1]); }
    for (const hiSide of w.first ? [false, true] : [true, false]) for (let v = front - 0.5; v - A.w > 4.5; v -= A.w) { const r = hiSide ? [W - E - 0.2 - A.d, v - A.w, W - E - 0.2, v] : [E + 0.2, v - A.w, E + 0.2 + A.d, v]; if (keep.some((q) => hit([hiSide ? r[0] - 3.6 : r[2], r[1], hiSide ? r[0] : r[2] + 3.6, r[3]], q, 0.02) && !aprons.includes(q))) continue; tryAt(r, [hiSide ? 1 : -1, 0], hiSide ? [r[0] - 2, r[1] + 0.6, r[0] - 1, r[3] - 0.6] : [r[2] + 1, r[1] + 0.6, r[2] + 2, r[3] - 0.6]); }
    if (stalls.length < Math.min(want, 1)) return 'nowhere to park'; const s0 = stalls.length > 2 ? stalls.slice().sort((a, b) => Math.hypot(mid(a.rect)[0] - door, mid(a.rect)[1] - front) - Math.hypot(mid(b.rect)[0] - door, mid(b.rect)[1] - front))[0] : null; if (s0) s0.accessible = true; // (a blue space, no aisle of its own)
    // ---- by the walls: the vacuum by the wash, the kerosene pump, vents, tires waiting; then the tanks' covers and the sign
    const side2 = (kind, [a, d], from, to, must) => { for (let v = from; v > to; v -= 0.4) for (const hiSide of w.first ? [false, true] : [true, false]) { const r = hiSide ? [W - E - d, v - a, W - E, v] : [E, v - a, E + d, v]; if (!clear(r)) continue; bits.push({ kind, rect: r }); if (good()) return true; bits.pop(); } return !must; };
    if (o.wash && !side2('vacuum and mats', K.VAC, front + 4, 2.5, true)) return 'nowhere for the vacuum'; if (o.oil && !side2('kerosene pump', K.OIL, front + 2, 2, false)) return 'no kerosene'; side2('air and water', K.AIR, front, 2, false); side2('vent pipes', K.VENT, D - 1, 2, false);
    const shelf = (kind, z) => { const us = []; for (let u = su + 0.3; u + z[0] < su + sw - 0.2; u += 0.25) if (u > door + 0.9 || u + z[0] < door - 0.9) us.push([u, front - z[1] - 0.04, u + z[0], front - 0.04]); const r = us.sort((a, b) => Math.abs(mid(b)[0] - door) - Math.abs(mid(a)[0] - door)).find((q) => !bits.some((b) => hit(b.rect, q, 0.01))); if (r) bits.push({ kind, rect: r }); }; shelf('vending machines', sw > 6.5 ? K.VEND2 : K.VEND);
    const T = K.TANKS, tank = []; for (const t of [T, [T[1], T[0]]]) for (let v = 1.6; v < front - t[1] - 0.6; v += 0.6) for (let u = E + 0.5; u < W - t[0] - E - 0.4; u += 0.6) tank.push([u, v, u + t[0], v + t[1]]);
    const no = [...islands, ...build, walk, ...wash, ...plant, ...stalls.map((s) => s.rect), ...bits.map((b) => b.rect)], pull = (r) => spots.reduce((n, s) => n + (hit(r, s, 0.02) ? 20 : 0), 0) + Math.hypot(mid(r)[0] - mid(zone)[0], mid(r)[1] - mid(zone)[1]) * 0.5, tk = tank.filter((r) => !no.some((q) => hit(r, q, 0.02))).map((r) => [pull(r), r]).sort((a, b) => a[0] - b[0])[0]; if (!tk) return 'nowhere for the tanks';
    const G = K.SIGN, pl = plant[0], sg = pl && pl[2] - pl[0] > 1.2 ? [mid(pl)[0] - G[0] / 2, 0.25, mid(pl)[0] + G[0] / 2, 0.25 + G[1]] : null, corner = [[E + 0.02, 0.15, E + 0.02 + G[1], 0.15 + G[0]], [W - E - 0.02 - G[1], 0.15, W - E - 0.02, 0.15 + G[0]]], sign = sg || corner[w.first ? 0 : 1];
    const areas = [{ kind: 'forecourt', rect: [E, 0, W - E, D - E] }, ...walls.map((rect) => ({ kind: 'fire wall', rect })), ...plant.map((rect) => ({ kind: 'planting', rect })), ...aprons.map((rect) => ({ kind: 'garage apron', rect })), { kind: 'front walk', rect: walk }, { kind: 'tank covers', rect: tk[1] }, { kind: 'price sign', rect: sign }, ...wash.map((rect) => ({ kind: 'car wash', rect })), ...bits, ...islands.map((rect) => ({ kind: 'pump island', rect }))];
    return { W, D, areas, islands, pumps, spots, canopy, stalls, cuts, store, garage, door: [door, front], doors, want, wash, walls, hang: !!o.hang, aired: true, layout: `${o.hang ? 'hanging pumps' : `${w.n} island${w.n > 1 ? 's' : ''}`} ${w.along ? 'along' : 'end on to'} the street`, score: stalls.length * 1.3 + bits.length * 0.7 + (near ? 0.8 : 0) - Math.abs(mid(zone)[0] - W / 2) * 0.05 };
  };
  F.japan = (o, { seed = 1, why = null } = {}) => {
    const roll = rng(seed * 7919 + 29);
    for (let pumps = o.pumps; pumps > 0; pumps--) {
      const good = [], ways = []; for (let n = 1; n <= Math.min(3, pumps); n++) if (pumps % n === 0 && pumps / n <= 3) for (const along of [true, false]) for (const left of o.garage ? [true, false] : [false]) for (const slide of [0, 0.5, 1]) for (const at of [0.5, 0.15, 0.85]) for (const under of o.garage ? [true, false] : [false]) ways.push({ n, per: pumps / n, along, left, slide, at, under, back: roll(), first: roll() < 0.5, sign: roll() < 0.6 });
      for (let i = ways.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [ways[i], ways[j]] = [ways[j], ways[i]]; } const had = {};
      for (const w of ways) { const kind = w.n + (w.along ? 'a' : 'e'); if ((had[kind] || 0) >= 6) continue; const p = lay(o, w); if (typeof p === 'string') { if (why) why[p] = (why[p] || 0) + 1; } else { p.score += roll() * 1.5; good.push(p); had[kind] = (had[kind] || 0) + 1; } }
      if (!good.length) continue; good.sort((a, b) => b.score - a.score); const near = good.filter((p) => p.score > good[0].score - 2.5), kinds = [...new Set(near.map((p) => p.layout))], k = kinds[Math.floor(roll() * kinds.length)]; void r2; return near.find((c) => c.layout === k);
    }
    return { fail: true };
  };
})(typeof window !== 'undefined' ? window : globalThis);
