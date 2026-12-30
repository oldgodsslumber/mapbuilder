/* What stands in the rooms of Louis' (js/louis-rooms.js, LOUIS_CASINO_PLAN.md stage 5 on), laid by hand in the plan's own
 * meters. A room asks for it with bare.fit = { id, at: [its near left corner], tone } (tone: a color of js/furnish-royal.js); js/inside-plan.js P.bare calls it once, as the
 * place is worked out, and the pieces are saved with it. One model of each fixture to a room; only its stock and its
 * pictures change from one to the next.
 *   MB.louisFit.place(fit, plan)   fit.id: a key of ROOMS below
 * Runs in the worker, after the catalog and js/interiors.js.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Fit = (MB.louisFit = {}), F = MB.furnish, PI = Math.PI, r3 = (v) => Math.round(v * 1000) / 1000;
  // which way a piece looks: s (toward the front, as it is made), e, n, w
  const FACE = { s: 0, e: PI / 2, n: PI, w: -PI / 2 };

  // A room's own tools. P: put(spec, x, y, face or angle, z, more) in the plan's meters; one(kind, more): that fixture as
  // this room has it, the same model each time it is asked for (n: another of it, with its own stock)
  const tools = (fit, plan, tone) => {
    const L = MB.interiors.Layout(plan.room), [X0, Y0] = fit.at, base = new Map(), T = { tone, plan, L, H: plan.room.H, W: plan.room.W, D: plan.room.D }; L.pieces = plan.pieces;
    T.one = (kind, o = {}, n = 0) => {
      if (kind === 'worktable') o = Object.assign({ h: 0.9 }, o, { slots: { splash: ['none'] } }); // (work is set on them: T.work)
      const fam = o.fam || (F.ROYAL.KIT[kind] ? 'royalfix' : F.FEAST.KIT[kind] ? 'feastfix' : 'casinofix'), slots = Object.assign(F.families[fam].slots.kind ? { kind: [kind] } : {}, fam === 'royalfix' || fam === 'feastfix' ? { tone: [o.tone || tone] } : fam === 'casinofix' ? { theme: ['royal'], base: ['fixed'] } : {}, o.slots), key = fam + kind + (o.key || '') + JSON.stringify(slots);
      if (!base.has(key)) base.set(key, F.roll(fam, plan.seed * 131 + base.size * 17 + 5, slots)); const s = JSON.parse(JSON.stringify(base.get(key))), def = F.families[fam];
      for (const d of ['w', 'd', 'h']) { const r = typeof def.dims[d] === 'function' ? def.dims[d](s) : def.dims[d]; s[d] = r3(Math.max(r[0], Math.min(r[1], o[d] != null ? o[d] : base.get(key)[d]))); }
      if (n && s.colors) s.colors.seed = (s.colors.seed + n * 7919) % 1000000007; if (o.colors) Object.assign(s.colors, o.colors); return s;
    };
    T.put = (s, x, y, f = 's', z = 0, o = {}) => { const p = L.put(s, x - X0, y - Y0, typeof f === 'number' ? f : FACE[f], z, Object.assign({ role: s.kind }, o)); if (z > 2.2 || o.hung) p.hung = true; return p; };
    // a table and the chairs round it, a few of them pushed back
    T.table = (s, x, y, f, seat, n = 0) => { const a = FACE[f], G = 'table ' + r3(x) + ',' + r3(y); T.put(s, x, y, f, 0, { group: G }); F.CASINO.seats(s).forEach(([u, v, look], i) => { const out = (i * 7 + n * 3) % 5 === 2 ? 0.16 : 0.05, px = u - Math.cos(look) * out, py = v - Math.sin(look) * out, turn = ((i * 5 + n) % 4) - 1.5; T.put(seat, x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a), a + look + PI / 2 + turn * 0.05, 0, { group: G }); }); };
    // slots, back to back or in one row, a stool to each
    T.slots = (s, x, y, f, stool, n = 0) => {
      const a = FACE[f], G = 'slots ' + r3(x) + ',' + r3(y), at = (u, v, q, sp) => T.put(sp, x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), a + q, 0, { group: G }); at(0, 0, 0, s);
      if (s.kind === 'ring') { const k = Math.max(6, Math.round((PI * s.w) / 1.42)); for (let i = 0; i < k; i++) { const b = -PI / 2 + (i / k) * 2 * PI; at(Math.cos(b) * (s.w / 2 + 0.36), Math.sin(b) * (s.w / 2 + 0.36), b - PI / 2, stool); } return k; }
      const k = Math.max(2, Math.floor((s.w + 0.06) / 0.7)), p = s.w / k; for (const side of s.kind === 'island' ? [-1, 1] : [-1]) for (let i = 0; i < k; i++) at(-s.w / 2 + (i + 0.5) * p, side * (s.d / 2 + 0.36 + ((i * 3 + n) % 4 === 1 ? 0.14 : 0)), (side < 0 ? PI : 0) + (((i + n) % 3) - 1) * 0.12, stool); return k * (s.kind === 'island' ? 2 : 1);
    };
    // the wall's own dress along side `s` of the room, from a to b on it (plan's meters), from the floor z up h high: panels as
    // wide as fit, between what is cut there (doors, windows). skip: [[a, b]] left out besides
    T.walls = ({ art = 'plain', z = 0, h, sides = ['s', 'n', 'w', 'e'], over = true, skip = {}, tone: tn } = {}) => {
      const WALL = { s: 'front', n: 'back', w: 'left', e: 'right' }, hi = r3(Math.min(h || 5.4, T.H - z - 0.02));
      for (const s of sides) {
        const flat = s === 's' || s === 'n', len = flat ? T.W : T.D, cut = [], o0 = flat ? X0 : Y0;
        const lay = (sp, m, zz) => { const e = 0.046, at = { s: [m, e, PI], n: [m, T.D - e, 0], w: [e, m, PI / 2], e: [T.W - e, m, -PI / 2] }[s], p = L.put(sp, at[0], at[1], at[2], zz, { role: 'wall panel' }); if (zz > 0.3) p.hung = true; };
        // (what is cut there, and a panel over it, and under it, where there is room for one)
        const gap = (a, b, lo, top) => { cut.push([a - 0.12, b + 0.12]); for (const [z0, z1] of [[Math.max(z, top + 0.1), z + hi], [z, lo - 0.1]]) if (z1 - z0 >= 0.5) { const e0 = Math.max(0.02, a - 0.12), e1 = Math.min(len - 0.02, b + 0.12), n = Math.ceil((e1 - e0) / 4.8 - 1e-6), w = (e1 - e0) / n; for (let i = 0; i < n; i++) lay(T.one('overdoor', { w: r3(w), h: r3(Math.min(3.1, z1 - z0)), d: 0.09, tone: tn }), e0 + (i + 0.5) * w, r3(z1 - Math.min(3.1, z1 - z0))); } };
        for (const d of plan.doors) if (d.wall === WALL[s] && (d.top || 2.1) + 0.14 > z) gap(d.x - d.w / 2, d.x + d.w / 2, 0, d.top || 2.1);
        for (const w of plan.windows || []) if (w.wall === WALL[s] && w.head > z + 0.05 && w.sill < z + hi - 0.05) gap(w.a, w.b, w.sill, w.head);
        for (const [a, b] of skip[s] || []) cut.push([a - o0, b - o0]); cut.sort((a, b) => a[0] - b[0]); let u = 0.1; const runs = []; for (const [a, b] of [...cut, [len - 0.1, len]]) { if (a - u >= 0.6) runs.push([u, a]); u = Math.max(u, b); }
        for (const [a, b] of runs) { const n = Math.ceil((b - a) / 4.8 - 1e-6), w = (b - a) / n; for (let i = 0; i < n; i++) { const sp = T.one('panel', { w: r3(w), h: hi, d: 0.09, tone: tn, slots: { art: [art] } }), m = a + (i + 0.5) * w; lay(sp, m, z); } }
      }
    };
    T.hang = (s, x, y, top = T.H) => T.put(s, x, y, 's', top - s.h, { hung: true });
    // the floor of a rect another material (tint: its dye). Areas never lie over one another: what was there is cut round it
    T.floor = (rect, floorMat, floor) => {
      const R = [rect[0] - X0, rect[1] - Y0, rect[2] - X0, rect[3] - Y0].map(r3), out = []; let fin = null;
      for (const a of plan.areas) {
        const [x0, y0, x1, y1] = a.rect, u0 = Math.max(x0, R[0]), v0 = Math.max(y0, R[1]), u1 = Math.min(x1, R[2]), v1 = Math.min(y1, R[3]); if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) { out.push(a); continue; }
        fin = fin || a.finish; for (const q of [[x0, y0, x1, v0], [x0, v1, x1, y1], [x0, v0, u0, v1], [u1, v0, x1, v1]]) if (q[2] - q[0] > 1e-3 && q[3] - q[1] > 1e-3) out.push(Object.assign({}, a, { rect: q.map(r3) }));
      }
      const f = Object.assign({}, fin, { floorMat }); delete f.floor; if (floor != null) f.floor = floor; out.push({ kind: 'bare', rect: R, room: 0, finish: f }); out.forEach((a, i) => { a.id = 'a' + i; }); plan.areas = out;
    };
    // a carpet: a plain border, a gilt line, the pattern (way: crimson, blue, green, cream)
    T.carpet = ([x0, y0, x1, y1], way, b = 0.34) => { const at = (e) => [x0 + e, y0 + e, x1 - e, y1 - e]; T.floor(at(0), 'floor.carpet.0', [0x7a1226, 0x24427c, 0x24594a, 0x9a7a48][way]); T.floor(at(b), 'floor.carpet.0', 0xb8903c); T.floor(at(b + 0.07), 'floor.carpet-royal.' + way); };
    // against the wall `s`, u along it (plan's meters): on the floor before its panels, or hung on them (z)
    T.at = (sp, s, u, z = 0, off = 0.097) => { const e = off + sp.d / 2; return s === 's' ? T.put(sp, u, Y0 + e, 'n', z, { hung: z > 0 }) : s === 'n' ? T.put(sp, u, Y0 + T.D - e, 's', z, { hung: z > 0 }) : s === 'w' ? T.put(sp, X0 + e, u, 'e', z, { hung: z > 0 }) : T.put(sp, X0 + T.W - e, u, 'w', z, { hung: z > 0 }); };
    T.sconces = (s, us, z = 1.95) => { for (const u of us) T.at(T.one('sconce', { w: 0.36, h: 0.6 }), s, u, z); };
    // a table at the wall, a mirror or a picture over it, a candle at each side
    T.dressed = (s, u, over = 'mirror', n = 0, wide = 1.4) => { T.at(T.one('console', { w: wide }), s, u); T.at(over === 'mirror' ? T.one('mirror', { w: 1.2, h: 2.3 }) : T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: n } }), s, u, 1.02); T.sconces(s, [u - 1.05, u + 1.05], 1.9); };
    T.seat = (s, u, n = 0) => { T.at(T.one('bench', { w: 1.4 }), s, u); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: n } }), s, u, 1.15); };
    // curtains at every window that comes down low enough
    T.drapes = (o = {}) => { for (const w of plan.windows || []) { if (w.sill > 1.4) continue; const s = { front: 's', back: 'n', left: 'w', right: 'e' }[w.wall], m = (w.a + w.b) / 2 + (s === 's' || s === 'n' ? X0 : Y0); T.at(T.one('drape', Object.assign({ w: w.b - w.a + 0.9, h: Math.min(5.3, T.H - 0.12, w.head + 0.55), slots: { art: ['plain'] } }, o)), s, m, 0, 0.1); } };
    // two sofas face to face over a low table, along y (or along x)
    // a table with its places (js/furnish-feast.js F.FEAST.places), a chair to each; or a small one with n chairs round it
    T.feast = (s, x, y, f, seat, n = 0, keep = () => true) => { const a = FACE[f], G = 'table ' + r3(x) + ',' + r3(y); T.put(s, x, y, f, 0, { group: G }); F.FEAST.places(s).forEach(([u, v, look], i) => { if (!keep(u, v)) return; const out = v < 0 ? -0.05 : 0.05; T.put(seat, x + u * Math.cos(a) - (v + out) * Math.sin(a), y + u * Math.sin(a) + (v + out) * Math.cos(a), a + look + (((i * 5 + n) % 4) - 1.5) * 0.05, 0, { group: G }); }); };
    T.round = (s, x, y, seat, k = 3, turn = 0, e = 0.36) => { const G = 'table ' + r3(x) + ',' + r3(y); T.put(s, x, y, turn, 0, { group: G }); for (let i = 0; i < k; i++) { const b = turn + (i / k) * 2 * PI, R = s.w / 2 + e; T.put(seat, x + Math.cos(b) * R, y + Math.sin(b) * R, b - PI / 2, 0, { group: G }); } };
    // kitchens: a piece from the common catalog at a wall, or out on the floor
    T.kit = (fam, kind, s, u, o = {}, z = 0) => T.at(T.one(kind, Object.assign({ fam }, o)), s, u, z, 0.012);
    T.work = (x, y, f, n, w = 1.3, z = 0.9, tone = 'white') => T.put(T.one('prep', { w, d: 0.56, tone }, n), x, y, f, z);
    T.pair = (x, y, gap = 2.5, alongX = false) => { const so = T.one('sofa', { w: 1.9 }), h = gap / 2; if (alongX) { T.put(so, x, y + h, 's'); T.put(so, x, y - h, 'n', 0, { group: 'pair' + x }); } else { T.put(so, x - h, y, 'e'); T.put(so, x + h, y, 'w'); } T.put(T.one('side'), x, y, 's'); };
    return T;
  };

  const ROOMS = {
    // the casino floor: 63 by 24 m. Machines at both ends, two pits of table games beside the round bar in the middle, the
    // dice, the big wheel and the players' club behind it. Ways through: 3 m along the front and beside the pits, 1.9 between the machines
    casino(T) {
      const M = 45.7, mir = (x) => 2 * M - x, stool = T.one('stool'), chair = T.one('chair', { tone: 'crimson' });
      let n = 0; const bank = (x, y, w) => { T.slots(T.one('island', { w, h: 1.8 }, n % 6), x, y, 'e', stool, n); n++; };
      for (const s of [1, -1]) { for (const [x, i] of [[18.3, 0], [23.1, 1], [27.9, 2]]) { const q = s > 0 ? x : mir(x); bank(q, 23.4, 3.6); bank(q, 30.65, 4.3); if (s > 0 || i) bank(q, 37.9, 3); } const e = [16.1, 30.1], r = s > 0 ? e : [mir(e[1]), mir(e[0])]; T.carpet([r[0], 21.1, r[1], 40], 0); }
      // (the pits, along the two rows of columns nearest the middle: their columns stand among the dealers)
      for (const s of [1, -1]) {
        const c = s > 0 ? 37.775 : mir(37.775), game = [['blackjack', 'roulette', 'blackjack'], ['blackjack', 'blackjack', 'baccarat']]; let k = 0; T.carpet([c - 3.7, 20.9, c + 3.7, 34.4], 1);
        for (const [side, f] of [[-1, 'w'], [1, 'e']]) [22.9, 27.35, 31.5].forEach((y, i) => { const kind = game[(side * s > 0) ^ 0][i], sp = T.one(kind, {}, k); T.table(sp, c + side * (1.15 + sp.d / 2), y, f, chair, k++); });
        T.put(T.one('podium'), c, 23.6, 's'); T.put(T.one('chipcab'), c, 28.4, 'n'); T.put(T.one('chipcab', {}, 1), c, 31.2, 's');
      }
      T.slots(T.one('ring', { w: 3 }), 37.775, 38.2, 's', stool, 3);
      for (const x of [43.1, 48.3]) T.put(T.one('craps', { w: 3.5 }, x > M ? 1 : 0), x, 37.3, 'n'); T.put(T.one('wheel'), M, 41.1, 's');
      // (the players' club, its staff between desk and wall; the queue for the cashiers; two machines that change tickets)
      T.put(T.one('players', { w: 3 }), 53.625, 39.9, 's'); for (const x of [51.5, 55.75]) T.put(T.one('urn'), x, 39.9); for (const y of [35.1, 39]) T.put(T.one('ropes', { w: 3 }), 75.05, y, 'e'); for (const y of [23.3, 24.7, 26.1]) T.at(T.one('kiosk'), 'e', y);
      // (the bar in the middle: its own stools all round but where the staff go in)
      const bs = T.one('barstool', { tone: 'crimson' }), R = 2.62; T.put(T.one('roundbar', { w: 4.8, d: 4.8, h: 3.4 }), M, 30, 'n'); for (let i = 0; i < 18; i++) { const a = PI / 2 + ((i + 0.5) / 18) * 2 * PI; if (Math.abs(Math.cos(a)) < 0.3) continue; T.put(bs, M + Math.cos(a) * R, 30 + Math.sin(a) * R, a - PI / 2 + ((i * 5) % 3 - 1) * 0.08); }
      T.put(T.one('center', { w: 1.6, h: 1.75 }), M, 22.4); for (const x of [33.1, 58.9]) T.put(T.one('center', { w: 1.6, h: 1.75 }), x, 35.2);
      T.walls({ art: 'plain', h: 5.2 }); T.walls({ art: 'medal', z: 5.5, h: 5.1, tone: 'white' });
      [22, 31.6, 41.5, 49.9, 63].forEach((x, i) => T.seat('s', x, i)); for (const x of [74]) T.dressed('s', x); [19.5, 25.5, 34, 40.5, 65.6, 71.5].forEach((x, i) => (i % 2 ? T.seat('n', x, i + 1) : T.dressed('n', x))); T.at(T.one('clock'), 'w', 26.2); T.dressed('w', 33.3, 'portrait', 2);
      // (its columns dressed on all four sides, two tiers; over them crystal and painted sky by turns)
      const p1 = T.one('pilaster', { w: 0.5, h: 5.3, d: 0.12 }), p2 = T.one('pilaster', { w: 0.5, h: 4.5, d: 0.12, key: 'up' }), bay = 63.4 / 8; for (let i = 1; i < 8; i++) for (const y of [26, 34]) for (const [u, v, f] of [[0, -1, 's'], [0, 1, 'n'], [1, 0, 'e'], [-1, 0, 'w']]) { const x = 14 + bay * i; T.put(p1, x + u * 0.41, y + v * 0.41, f, 0.3, { hung: true }); T.put(p2, x + u * 0.41, y + v * 0.41, f, 5.61, { hung: true }); }
      const ch = T.one('chandelier', { w: 2.4, h: 2.9 }), sky = T.one('ceilpanel', { w: 4.4, d: 3.2 }); [22, 30, 38].forEach((y, j) => { for (let i = 0; i < 8; i++) { const x = 14 + bay * (i + 0.5); if ((Math.min(i, 7 - i) + j) % 2 === 0) T.hang(ch, x, y); else T.hang(sky, x, y); } });
    },
    // the Hall of Mirrors: two floors high, the garden windows on one side and the way to the casino on the other
    mirrors(T) {
      const M = 46; T.walls({ art: 'plain', h: 5.2 }); T.walls({ art: 'medal', z: 5.5, h: 5.1, tone: 'white' });
      T.carpet([M - 1.6, -1.3, M + 1.6, 3.6], 1, 0.24); T.carpet([M - 1.6, 8.8, M + 1.6, 14], 1, 0.24); T.put(T.one('center', { w: 1.6, h: 1.75 }), M, 6.2);
      for (const s of [-1, 1]) { for (const y of [2.4, 9.4]) T.hang(T.one('chandelier', { w: 2.7, h: 3.2 }), M + s * 6.2, y); for (const x of [3.6, 5.4]) T.put(T.one('column', { w: 0.7, h: 5.2 }), M + s * x, 13.55); const wall = s < 0 ? 'w' : 'e', X = (x) => M + s * x;
        // (mirrors: between the front windows, on the side walls below and over the stairs, on the flanks of the stairs)
        const m9 = (w, h, n) => T.one('mirror', { w, h, key: 'hall' }, n); for (const [x, n] of [[2.6, 1], [7.85, 2]]) T.at(m9(1.8, 4.4, n), 's', X(x), 0.32); T.at(m9(1.5, 4.4, 3), wall, -0.1, 0.32); T.at(m9(1.1, 4.4, 4), wall, 3.85, 0.32);
        for (const [y, n] of [[0.4, 5], [6.4, 6], [12.2, 7]]) T.at(m9(2, 4.2, n), wall, y, 5.95); for (const [y, n] of [[3.4, 0], [9.3, 2]]) T.at(T.one('portrait', { w: 2, h: 2.9, colors: { seed: n + (s < 0 ? 0 : 1) } }), wall, y, 6.3);
        const flank = (sp, y, z) => T.put(sp, X(11.7 - sp.d / 2 - 0.004), y, s < 0 ? 'e' : 'w', z, { hung: true }); flank(T.one('overdoor', { w: 1.3, h: 0.7, d: 0.09 }), 6.85, 0.22); flank(T.one('overdoor', { w: 1.3, h: 1.6, d: 0.09 }), 8.25, 0.22); flank(m9(1.7, 2.6, 8), 9.8, 0.22); flank(T.one('overdoor', { w: 1.3, h: 2.95, d: 0.09 }), 11.4, 0.22); flank(m9(1.7, 3.7, 9), 13.05, 0.22);
        // (a carpet each side: a round seat in the middle of it, chairs in twos, clipped trees at its corners)
        const R = [X(9.6), X(4.6)].sort((a, b) => a - b); T.carpet([R[0], 4.7, R[1], 11.9], 1, 0.26); T.put(T.one('borne', { w: 2.4 }), X(7.1), 8.3);
        for (const [y, f] of [[5.35, 'n'], [11.2, 's']]) { for (const e of [-0.95, 0.95]) T.put(T.one('armchair', {}, y > 8 ? 1 : 0), X(7.1) + e, y, f); T.put(T.one('side'), X(7.1), y); } for (const [x, y] of [[9.95, 4.4], [4.35, 4.4], [9.95, 12.2], [4.35, 12.2]]) T.put(T.one('topiary', { w: 0.7, h: 2.2 }), X(x), y);
        T.at(T.one('bench', { w: 1.4 }), 's', X(7.85), 0, 0.2); T.put(T.one('bench', { w: 1.3 }), X(11.3), 11.4, s < 0 ? 'e' : 'w'); T.put(T.one('urn'), X(11.3), 8.4); }
      T.drapes({ tone: 'blue' });
    },
    // the arcade behind it: mirrors between the ways to the casino, facing the hall's windows
    arcade(T) {
      T.walls({ art: 'plain', h: 5.3 }); for (const x of [40.55, 42.45, 49.55, 51.45]) T.at(T.one('mirror', { w: 1.7, h: 4.4 }, Math.round(x)), 'n', x, 0.32); for (const [x, n] of [[33.3, 1], [58.75, 2]]) T.at(T.one('mirror', { w: 1.8, h: 4.4, key: 'end' }, n), 'n', x, 0.32); for (const x of [41.5, 50.5]) { T.at(T.one('bench', { w: 1.5 }), 'n', x, 0, 0.21); }
      for (const i of [-2, -1, 0, 1, 2]) T.hang(T.one('chandelier', { w: 1.5, h: 1.75 }), 46 + i * 5.4, 16); T.carpet([33, 15.1, 59, 16.9], 0, 0.22);
    },
    // the King's Chamber: a throne at the head of the big table, two smaller ones, a bar and a cashier of its own
    kings(T) {
      const chair = T.one('chair'), bs = T.one('barstool'); T.walls({ art: 'silk', h: 5.3 }); T.carpet([1.5, 19.2, 12.6, 25.2], 0); T.carpet([0.4, 21.6, 1.44, 24.2], 0, 0.1);
      T.drapes({ w: 3, h: 4.6 }); T.put(T.one('throne', { h: 1.95 }), 0.98, 22.9, 'e'); T.table(T.one('baccarat', { w: 3 }), 4.4, 22.9, 'e', chair); T.table(T.one('blackjack', {}, 1), 8.4, 20, 'n', chair, 1); T.table(T.one('blackjack', {}, 2), 11.6, 20, 'n', chair, 2);
      T.at(T.one('backbar', { w: 3.2, h: 3.1 }), 'n', 10.4); T.put(T.one('bar', { w: 3.4 }), 10.4, 26, 's'); [-1.2, -0.4, 0.4, 1.2].forEach((u, i) => T.put(bs, 10.4 + u, 25.3, PI + ((i * 3) % 4 - 1.5) * 0.07));
      T.at(T.one('cage', { w: 2.4 }), 's', 2.5, 0, 0.13); T.put(T.one('ropes', { w: 1.5 }), 4.4, 19.4, 'e'); T.at(T.one('sofa', { w: 1.9 }), 'w', 26.4); T.put(T.one('side'), 0.6, 25.1, 's'); T.at(T.one('clock'), 'n', 7.4); T.at(T.one('portrait', { w: 1.7, h: 2.4, colors: { seed: 0 } }), 'e', 25.8, 1.5); T.at(T.one('portrait', { w: 1.7, h: 2.4, colors: { seed: 2 } }), 'e', 20.2, 1.5); T.sconces('n', [6.4, 8.35, 12.45]); T.sconces('s', [6.6, 10, 13]); T.sconces('e', [21.6, 24.4]);
      for (const x of [4.4, 10]) T.hang(T.one('chandelier', { w: 1.9, h: 2.2 }), x, 22.9);
    },
    // the card room: poker, a desk to sign in at, a rail for those who watch
    cards(T) {
      const chair = T.one('chair'); T.walls({ art: 'silk', h: 5.3 }); T.carpet([24.5, 9.5, 31.6, 17.5], 2); [[26.15, 15.6, 'e'], [29.85, 12.1, 'w'], [26.35, 12.05, 'e']].forEach(([x, y, f], i) => T.table(T.one('poker', { w: 2.4 }, i), x, y - (i === 2 ? 0.35 : 0), f, chair, i));
      T.put(T.one('podium'), 30.3, 17.1, 's'); T.put(T.one('ropes', { w: 1.8 }), 30, 15, 's'); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 1 } }), 'e', 12, 1.5); T.sconces('e', [10.9, 13.1]); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 3 } }), 'w', 15.4, 1.5); T.sconces('w', [13.6, 17.1]); T.sconces('s', [26, 30.2]); T.sconces('n', [25.5, 30.6]); T.at(T.one('clock'), 'e', 9.8); for (const [x, y] of [[26.2, 13.7], [30, 13.4]]) T.hang(T.one('chandelier', { w: 1.6, h: 1.85 }), x, y);
    },
    // the salon bar: a marble bar on the pantry's wall, sofas in pairs under the windows
    salon(T) {
      const bs = T.one('barstool'); T.walls({ art: 'medal', h: 5.3 }); T.drapes(); for (const x of [22.75, 25.55]) { T.at(T.one('backbar', { w: 2.8, h: 3.1 }), 'n', x); T.put(T.one('bar', { w: 2.8 }), x, 7.2, 's'); } for (let i = 0; i < 7; i++) T.put(bs, 21.75 + i * 0.8, 6.48, PI + ((i * 3) % 4 - 1.5) * 0.07);
      T.carpet([20.4, 0.5, 30.9, 3.4], 1); for (const x of [22.4, 28.8]) T.pair(x, 1.95, 2.7); for (const y of [1, 8.5]) T.put(T.one('urn'), 18.55, y); T.put(T.one('urn'), 25.6, 0.6); T.put(T.one('armchair'), 25.6, 2.6, 's'); T.at(T.one('console'), 'e', 6); T.at(T.one('mirror', { w: 1.3, h: 2.6 }), 'e', 6, 1.02); T.sconces('e', [4.8, 7.2]); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 1 } }), 'n', 30.4, 1.2); T.sconces('w', [2.4, 6.6]);
      // (the back: tables to stand at along the way through; champagne and a table for three by the card room; a palm court of one at the pantry)
      [20.9, 23.4, 25.9].forEach((x, i) => T.put(T.one('hightable', {}, i), x, 4.5)); T.put(T.one('champagne'), 29.5, 8.25); T.round(T.one('side'), 30.5, 5.6, T.one('armchair'), 3, PI / 3, 0.52); T.put(T.one('hightable', {}, 3), 18.95, 6.7);
      for (const x of [22, 28]) T.hang(T.one('chandelier', { w: 1.7, h: 2 }), x, 4.7);
    },
    // the hotel desk, its keys behind it
    desk(T) {
      T.walls({ art: 'medal', h: 5.3 }); for (const x of [70.4, 73.6]) { T.at(T.one('keys', { w: 3.2, h: 2.7 }), 's', x); T.put(T.one('players', { w: 3.2 }, x > 72 ? 1 : 0), x, 13, 'n'); } T.carpet([60.8, 14.5, 77.2, 16.3], 0, 0.24); T.at(T.one('clock'), 's', 67.6); T.put(T.one('urn'), 76.2, 12.9); T.put(T.one('urn'), 67.8, 12.9);
      T.seat('n', 64.4, 2); T.dressed('n', 73.4); T.at(T.one('sofa', { w: 1.9 }), 'w', 13.2); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 3 } }), 'w', 13.2, 1.5); T.sconces('n', [62.6, 66.6]); T.sconces('e', [12.6]);
      for (const x of [63.5, 69, 74.5]) T.hang(T.one('chandelier', { w: 1.8, h: 2.1 }), x, 14.8);
    },
    // the lounge: sofas by the window, the concierge at a writing desk
    lounge(T) {
      T.walls({ art: 'medal', h: 5.3 }); T.drapes(); T.carpet([60.7, 5.4, 64.1, 9.7], 2, 0.24); T.at(T.one('sofa', { w: 1.9 }), 'w', 7.5); T.put(T.one('side'), 62.1, 7.5); for (const y of [6.8, 8.2]) T.put(T.one('armchair', {}, y > 7 ? 1 : 0), 63.5, y, 'w'); T.at(T.one('portrait', { w: 1.7, h: 2.3, colors: { seed: 1 } }), 'w', 7.5, 1.3); T.sconces('w', [6, 9]); T.put(T.one('urn'), 60.55, 4.4);
      T.put(T.one('desk', { w: 1.5 }), 65.5, 8.4, 'e'); T.put(T.one('armchair'), 66.35, 8.4, 'w'); T.at(T.one('mirror', { w: 1.3, h: 2.6 }), 'e', 8.4, 0.9); T.sconces('e', [7.2, 9.6]); T.at(T.one('console', { w: 1.4 }), 'e', 2); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 3 } }), 'e', 2, 1.1); T.put(T.one('urn'), 66.5, 10.4); for (const y of [3, 8]) T.hang(T.one('chandelier', { w: 1.6, h: 1.85 }), 63.5, y);
    },
    lobby(T) { T.walls({ art: 'medal', h: 5.3 }); T.carpet([78, 19.1, 85.3, 21.1], 1, 0.22); T.dressed('s', 83.7, 'mirror', 0, 1.3); T.seat('n', 80, 2); T.hang(T.one('chandelier', { w: 1.9, h: 2.2 }), 81.6, 20.1); },
    lifts(T) { T.walls({ art: 'plain', h: 5.3 }); T.carpet([78.2, 28.6, 85.2, 29.6], 1, 0.16); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 0 } }), 'n', 84, 1.4); for (const x of [79.7, 83.6]) T.hang(T.one('chandelier', { w: 1, h: 1.15 }), x, 29.1); },
    pass(T) { T.walls({ art: 'plain', h: 5.3 }); T.carpet([79.2, 12.8, 80.8, 17.9], 1, 0.18); T.at(T.one('urn'), 'w', 12.65); T.hang(T.one('chandelier', { w: 1.3, h: 1.5 }), 80, 15); },
    // the garden hall: urns and benches at its windows, flowers in the middle
    garden(T) {
      T.walls({ art: 'trophy', h: 5.3 }); T.drapes(); T.carpet([86.9, 22.4, 91, 27.6], 2, 0.26); T.put(T.one('center', { w: 1.5, h: 1.7 }), 88.95, 25); T.at(T.one('bench', { w: 1.5 }), 'w', 25); T.at(T.one('portrait', { w: 1.7, h: 2.3, colors: { seed: 3 } }), 'w', 25, 1.15); T.sconces('w', [23.6, 26.4]); for (const y of [22.6, 27.4]) T.at(T.one('urn'), 'w', y); T.dressed('n', 88.9); T.dressed('s', 88.9, 'portrait', 1);
      for (const [x, y, f] of [[91.0, 24.2, 'w'], [91.0, 25.8, 'w']]) T.put(T.one('armchair'), x - 0.05, y, f); for (const y of [21.5, 28]) T.hang(T.one('chandelier', { w: 1.6, h: 1.85 }), 88.95, y);
    },
    phones(T) { T.walls({ art: 'silk', h: 3.9 }); T.carpet([81, 22.9, 85.3, 25.2], 0, 0.2); for (const x of [82, 84.3]) { T.at(T.one('desk', { w: 1.4 }), 'n', x); T.put(T.one('armchair'), x, 24.5, 'n'); } T.at(T.one('sofa', { w: 1.5 }), 'w', 23.4); T.hang(T.one('chandelier', { w: 1.0, h: 1.2 }), 83.1, 24); T.sconces('e', [23.2, 24.6]); },
    // upstairs, as much as shows from the big rooms: walls, seats, pictures
    balcony(T) { T.walls({ art: 'medal', h: 5.3 }); T.carpet([34.6, 15.2, 57.4, 16.8], 1, 0.22); for (const x of [41.5, 50.5]) T.seat('n', x, x > 46 ? 1 : 0); T.at(T.one('urn'), 'n', 33); },
    gallery(T) { T.walls({ art: 'trophy', h: 5.3 }); T.carpet([16, 42.9, 75.6, 44.1], 0, 0.2); [17.96, 25.9, 33.8, 41.7, 49.7, 57.6, 65.5, 73.4].forEach((x, i) => (i % 2 ? T.seat('n', x, i >> 1) : T.dressed('n', x))); },
    side2(T) { T.walls({ art: 'medal', h: 5.3 }); T.carpet([78.6, 31, 80.2, 44], 0, 0.2); T.seat('e', 37.6, 2); T.at(T.one('urn'), 'e', 43.6); },
    // ---- stage 6: where they eat, what they watch, and the kitchens ------------------------------------------------------
    // The Little Peasant: a cake counter got up as a cottage, tea tables, and the queen's farm in a corner of it, very clean
    cafe(T) {
      const seat = T.one('chair'), hay = T.one('hay', { w: 0.95 }), tea = (n) => T.one('tea', { w: 0.86 }, n); T.walls({ art: 'medal', h: 5.3 }); T.drapes();
      // (the counter's back is to the pantry: what is carried in from there never passes a guest)
      T.put(T.one('cottage', { w: 4.6, d: 1.65 }), 15.3, 10.5, 'w'); T.put(T.one('fence', { w: 1.5 }), 17.05, 7.85, 's');
      let n = 0; for (const [y, xs] of [[1.85, [2.2, 5.15, 8.1, 11.05, 14]], [5.45, [2.2, 5.15, 8.1, 11.05, 13.9]], [13.5, [8.7, 12]], [16.35, [9.6, 12.7]]]) for (const x of xs) T.round(tea(n), x, y, seat, 3, (n * 0.9) % 2.1, 0.42), n++;
      // (the farm)
      T.floor([0.2, 11.6, 6.9, 17.8], 'floor.carpet.0', 0x5f8a48); for (const x of [1.35, 3.45]) T.put(T.one('fence', { w: 2 }, x > 2 ? 1 : 0), x, 11.75, 's'); T.put(T.one('fence', { w: 1.6 }), 6.8, 12.9, 'e'); T.put(T.one('fence', { w: 2.1 }), 6.8, 16.6, 'e'); T.put(T.one('mill', { w: 1.7, h: 2.7 }), 5.6, 17.15, 's'); T.put(T.one('coop', { w: 1.6 }), 3.2, 17.35, 's'); T.put(T.one('trough', { w: 1.5 }), 0.6, 13.1, 'e'); T.put(T.one('pails', { w: 1.1 }), 1.3, 17.45, 's');
      for (const [x, y, a] of [[1.3, 15.4, 0.7], [5.9, 15.3, -0.5], [5.7, 12.6, 1.9]]) T.put(T.one('sheep'), x, y, a); T.round(tea(20), 3.3, 14.4, hay, 3, 0.5, 0.42);
      for (const [x, y] of [[0.78, 8.1], [0.65, 11.1], [17.4, 2.3], [17.4, 6.7], [14.4, 17.35], [17.4, 17.35]]) T.put(T.one('topiary', { w: 0.7, h: 2 }), x, y); T.put(T.one('champagne'), 8.6, 10.4); T.at(T.one('clock'), 'n', 7.6); T.at(T.one('portrait', { w: 1.9, h: 2.7, colors: { seed: 3 } }), 'n', 10.2, 1.6); T.at(T.one('mirror', { w: 1.5, h: 3 }), 'e', 14.6, 0.9); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 1 } }), 'e', 1.7, 1.4); T.at(T.one('portrait', { w: 1.9, h: 2.7, colors: { seed: 2 } }), 'w', 6.3, 1.5); T.at(T.one('mirror', { w: 1.6, h: 3 }), 'w', 13.1, 1.5); T.at(T.one('portrait', { w: 2, h: 2.8, colors: { seed: 0 } }), 's', 6.4, 1.4); T.at(T.one('portrait', { w: 2, h: 2.8, colors: { seed: 2 } }), 's', 12.8, 1.4); T.sconces('s', [5, 7.8, 11.4, 14.2]); T.sconces('n', [8.7, 11.7, 13.3]); T.sconces('w', [5, 7.6]);
      for (const x of [3.6, 9, 14.6]) for (const y of [3.4, 9.6, 15]) T.hang(T.one('chandelier', { w: 1.5, h: 1.75 }), x > 14 && y > 9 && y < 10 ? 13 : x, y);
    },
    // its pantry, the salon's and the card room's: cold things, cups and the washing of them; the stairs down to the cellar in it
    pantry(T) {
      const k = T.kit; k('station', 'coffee', 's', 22.4, { w: 1.8 }); k('kitchen', 'handsink', 'e', 12.1); k('kitchen', 'icemaker', 'e', 12.8, { w: 0.7 }); k('kitchen', 'reachin', 'e', 14, { w: 1.4 }); k('kitchen', 'worktable', 'e', 15.75, { w: 1.8, d: 0.7 }); k('kitchen', 'overshelf', 'e', 15.75, { w: 1.6 }, 1.5); k('kitchen', 'dishtable', 'n', 22.75, { w: 1.7 });
      T.put(T.one('wire', { fam: 'rack', w: 1.5, d: 0.45 }), 21.22, 13.7, 'e'); T.put(T.one('wire', { fam: 'rack', w: 1.5, d: 0.45 }), 21.22, 15.4, 'e'); T.put(T.one('buscart', { fam: 'station' }), 21.3, 16.9, 'e'); T.put(T.one('trolley'), 18.45, 11.6, 's'); T.work(23.63, 15.75, 'w', 4, 1.4); k('', 'coppers', 's', 22.4, { fam: 'feastfix', w: 2 }, 1.8); k('utility', 'extinguisher', 's', 21.1); k('stock', 'bin', 's', 23.75);
    },
    // Rien: a great deal of room, and nothing to eat in it
    rien(T) {
      const seat = T.one('chair'); T.walls({ art: 'silk', h: 5.3 }); T.drapes(); T.carpet([68.2, 4, 77.2, 6.9], 3, 0.26); let n = 0; for (const y of [2.05, 8.85]) for (const x of [69.1, 71.55, 74, 76.45]) T.feast(T.one('tiny', { w: 0.94 }, n), x, y, 's', seat, n), n++;
      [70.3, 72.6, 74.9].forEach((x, i) => T.put(T.one('relic', { h: 1.65 }, i), x, 5.45)); [[70.33, 1.2], [72.78, 1.2], [75.23, 1.2], [70.33, 9.7], [72.78, 9.7], [75.23, 9.7]].forEach(([x, y], i) => T.put(T.one('trolley', {}, i), x, y, y < 5 ? 'n' : 's')); T.put(T.one('podium'), 67.55, 3.4, 'e'); T.at(T.one('niche', { w: 2.4, h: 2.7 }), 'n', 72.5); T.at(T.one('clock'), 'w', 7);
      [[69.2, 0], [75.9, 1]].forEach(([x, i]) => T.at(T.one('blank', { w: 1.9, h: 2.8 }, i), 'n', x, 1.3)); T.at(T.one('blank', { w: 1.9, h: 2.8 }, 2), 's', 72.9, 1.3); T.at(T.one('blank', { w: 1.9, h: 2.8 }, 3), 'e', 2.6, 1.3); T.at(T.one('blank', { w: 1.9, h: 2.8 }, 4), 'e', 8.9, 1.3); T.at(T.one('blank', { w: 1.9, h: 2.8 }, 5), 'w', 9, 1.3); T.at(T.one('blank', { w: 1.6, h: 2.4 }, 6), 'w', 1.7, 1.3); T.sconces('n', [70.8, 74.2]); T.sconces('e', [1.2, 4, 7.4, 10.3]); T.sconces('w', [7.8, 10.3]);
      for (const x of [70, 75]) T.hang(T.one('chandelier', { w: 1.7, h: 2 }), x, 5.45);
    },
    // where its plates are laid out, one crumb to each
    rpantry(T) {
      const k = T.kit; for (const y of [1.15, 3.05]) k('', 'domerack', 'w', y, { fam: 'feastfix', w: 1.75, h: 1.8 }); T.put(T.one('worktable', { fam: 'kitchen', w: 2.4, d: 0.8 }), 81.1, 2.55, 'e'); k('kitchen', 'worktable', 's', 82.4, { w: 1.9, d: 0.7, key: 'b' }); k('kitchen', 'reachin', 'e', 1.9, { w: 1.4 }); k('kitchen', 'handsink', 'e', 2.95); k('kitchen', 'sink3', 'e', 4.2, { w: 1.9 }); k('rack', 'wire', 'e', 6, { w: 1.4, d: 0.5 }); k('station', 'coffee', 'n', 79.98, { w: 1.3 }); T.put(T.one('trolley'), 78.55, 4.5, 'e'); k('', 'coppers', 'w', 2.1, { fam: 'feastfix', w: 2.4 }, 2.3); k('', 'coppers', 'e', 4.2, { fam: 'feastfix', w: 1.8, key: 'b' }, 1.5); T.work(81.1, 1.95, 'e', 0, 1.1); T.work(81.1, 3.15, 'e', 5, 1.1); T.work(82.4, 0.55, 'n', 3, 1.4); k('utility', 'extinguisher', 'n', 82.6);
    },
    // Let Them Eat: long tables laid for a hundred, a head table under a canopy, and behind a rope a palace made of cake
    banquet(T) {
      const seat = T.one('chair'), G = (w, n) => T.one('feast', { w, d: 1.24 }, n); T.walls({ art: 'trophy', h: 5.3 }); T.drapes(); let n = 0; T.carpet([4.6, 0.7, 30.9, 11.3], 0, 0.4);
      for (const y of [2.75, 6.1, 9.45]) for (const x of [7.4, 11.62, 17.4, 21.62, 27.8]) T.feast(G(4.2, n), x, y, 's', seat, n), n++;
      // (the head table: a throne, the rest of the family, a canopy over them)
      T.put(G(4.2, 20), 3.05, 6.4, 'e', 0, { group: 'table head' }); T.put(T.one('throne', { h: 1.95 }), 1.95, 6.4, 'e', 0, { group: 'table head' }); for (const y of [4.75, 5.55, 7.25, 8.05]) T.put(T.one('armchair'), 2.0, y, 'e', 0, { group: 'table head' }); T.at(T.one('drape', { w: 3.4, h: 4.6, tone: 'crimson', key: 'throne' }), 'w', 6.4, 0.3, 0.1); T.at(T.one('ceilpanel', { w: 4.4, d: 3.2 }), 'w', 6.4, 5.03, 0.1);
      // (the buffet, its back to the kitchen: filled from behind)
      T.put(T.one('buffet', { w: 3.6 }), 3.1, 14.2, 's'); T.put(T.one('cakes', { w: 2.4 }), 6.25, 14.2, 's'); T.put(T.one('buffet', { w: 3.6 }, 1), 9.4, 14.2, 's'); T.put(T.one('cakes', { w: 2.4 }, 1), 12.55, 14.2, 's'); T.put(T.one('ropes', { w: 1.8 }), 14.2, 15.8, 'e'); for (const x of [2.2, 5.6, 8.9]) T.put(T.one('trolley'), x, 16.9, 's');
      T.put(T.one('cakepalace', { w: 2.4, d: 1.5, h: 2.5 }), 19.2, 14.5, 's'); for (const [x, y, f] of [[19.2, 13.1, 's'], [19.2, 15.9, 'n']]) T.put(T.one('ropes', { w: 3.4 }), x, y, f); for (const x of [17.3, 21.1]) T.put(T.one('ropes', { w: 2.2 }), x, 14.5, 'e'); T.put(T.one('fountain'), 24.4, 14.5); T.put(T.one('champagne'), 27.3, 13.6);
      T.at(T.one('niche', { w: 2.5, h: 2.8, fam: 'feastfix' }), 'n', 29); for (const [s, u, i] of [['n', 16.4, 0], ['n', 21.6, 2], ['e', 4.6, 1], ['e', 10, 3], ['s', 13.7, 0], ['s', 25.8, 2], ['s', 7.3, 1], ['s', 20, 3]]) T.at(T.one('portrait', { w: 2, h: 2.9, colors: { seed: i } }), s, u, 1.3); T.dressed('n', 25.2); T.at(T.one('clock'), 'e', 7.3); T.at(T.one('urn'), 'n', 18.9); T.at(T.one('urn'), 'e', 13.4); T.at(T.one('urn'), 'w', 13.4); T.at(T.one('urn'), 'w', 1); T.sconces('e', [2.6, 6.3, 8.4, 12]); T.sconces('n', [14.9, 17.9, 23.2]); T.sconces('s', [12.1]);
      for (const [x, y] of [[9.5, 4.2], [19.5, 4.2], [28, 4.2], [9.5, 9.6], [19.5, 9.6], [28, 9.6], [7, 14.6], [24.4, 15]]) T.hang(T.one('chandelier', { w: 1.8, h: 2.1 }), x, y); for (const x of [14.5, 24]) for (const y of [4.2, 9.6]) T.hang(T.one('ceilpanel', { w: 4.4, d: 3.2, key: 'sky' }), x, y);
    },
    // the banquet kitchen: out by the left door, back by the right one to the wash; the cold store in the corner
    bkitchen(T) {
      const k = T.kit, P = (fam, kind, x, y, f, o = {}, n = 0) => T.put(T.one(kind, Object.assign({ fam }, o), n), x, y, f); k('kitchen', 'worktable', 's', 5.2, { w: 1.5, d: 0.7 }); k('kitchen', 'worktable', 's', 9.35, { w: 1.5, d: 0.7 }); k('kitchen', 'overshelf', 's', 5.2, { w: 1.4 }, 1.5); k('kitchen', 'overshelf', 's', 9.35, { w: 1.4 }, 1.5);
      k('kitchen', 'handsink', 'w', 19.1); k('kitchen', 'reachin', 'w', 20.5, { w: 1.9 }); k('kitchen', 'icemaker', 'w', 21.95, { w: 0.7 }); k('station', 'trayreturn', 'e', 18.95, { w: 1.3 }); k('kitchen', 'dishtable', 'e', 20.75, { w: 2 }); k('kitchen', 'dishmachine', 'e', 22.2); k('kitchen', 'sink3', 'e', 23.8, { w: 2.2 }); P('rack', 'wire', 12.9, 25.35, 'w', { w: 0.9, d: 0.5 });
      let x = 6.35; for (const [f, kind, w] of [['kitchen', 'range', 1.5], ['kitchen', 'range', 1.5], ['kitchen', 'convection', 1], ['kitchen', 'convection', 1], ['kitchen', 'charbroiler', 0.9], ['equipment', 'fryer', 0.5], ['kitchen', 'stockpot', 0.7]]) { k(f, kind, 'n', x + w / 2, { w }); x += w + 0.03; } for (const u of [7.85, 11.0]) k('equipment', 'hood', 'n', u, { w: 3, d: 1.1 });
      for (const u of [7.2, 9.75]) { P('kitchen', 'worktable', u, 25.1, 'n', { w: 2.4, d: 0.76 }); P('kitchen', 'worktable', u, 21.75, 's', { w: 2.4, d: 0.76 }, 1); P('kitchen', 'worktable', u, 22.53, 'n', { w: 2.4, d: 0.76 }, 2); } P('kitchen', 'panrack', 4.9, 22.1, 's'); P('kitchen', 'mixer', 4.3, 24.4, 'e'); P('utility', 'cart', 5.0, 20.6, 'e'); [[6.6, 21.75, 's', 0], [7.95, 21.75, 's', 5], [9.3, 21.75, 's', 10], [10.4, 22.55, 'n', 15], [6.6, 22.55, 'n', 1], [9, 22.55, 'n', 3], [6.8, 25.1, 'n', 2], [8.4, 25.1, 'n', 4], [10.2, 25.1, 'n', 7]].forEach(([x9, y, f, i]) => T.work(x9, y, f, i, 1.05)); for (const u of [5.2, 9.35]) T.work(u, 18.45, 'n', u > 6 ? 5 : 0, 1.3); k('', 'coppers', 'e', 26.3, { fam: 'feastfix', w: 2.2 }, 1.55); k('', 'coppers', 's', 7.25, { fam: 'feastfix', w: 2.3 }, 2.5); k('', 'coppers', 'w', 20.6, { fam: 'feastfix', w: 2.4 }, 2.3); k('utility', 'extinguisher', 's', 12.4);
      T.put(T.one('wire', { fam: 'rack', w: 1.8, d: 0.55, key: 'cold' }), 0.44, 24.6, 'e'); T.put(T.one('wire', { fam: 'rack', w: 1.8, d: 0.55, key: 'cold' }, 1), 0.44, 26.6, 'e'); T.put(T.one('panrack', { fam: 'kitchen' }, 1), 1.3, 27.3, 's'); T.put(T.one('crates', { fam: 'stock', w: 0.9 }), 2.4, 27.45, 's');
    },
    // the kitchen of the house: washing by the way in, cooking along the back under the hoods, the pastry by the garden side;
    // finished plates leave by the other door, for the lift and the cellar stairs
    kitchen(T) {
      const k = T.kit, P = (fam, kind, x, y, f, o = {}, n = 0) => T.put(T.one(kind, Object.assign({ fam }, o), n), x, y, f); k('kitchen', 'dishtable', 's', 1.3, { w: 2.2 }); k('kitchen', 'dishmachine', 's', 2.8); k('station', 'trayreturn', 's', 3.75, { w: 0.9 }); k('kitchen', 'sink3', 'w', 47.4, { w: 2.6 }); k('kitchen', 'handsink', 'w', 49.5); k('kitchen', 'worktable', 'w', 51.3, { w: 2.4, d: 0.8 }); k('kitchen', 'worktable', 'w', 53.8, { w: 2.4, d: 0.8 }); for (const x of [0.5, 1.15, 1.8]) P('kitchen', 'panrack', x, 55.5, 's', {}, Math.round(x * 2)); k('kitchen', 'mixer', 'n', 2.75); k('kitchen', 'mixer', 'n', 3.6);
      let x = 4.5; for (const [f, kind, w] of [['equipment', 'deck-oven', 1.5], ['kitchen', 'convection', 1], ['kitchen', 'range', 1.5], ['kitchen', 'range', 1.5], ['kitchen', 'charbroiler', 0.9], ['equipment', 'fryer', 0.5], ['equipment', 'fryer', 0.5], ['kitchen', 'stockpot', 0.9], ['kitchen', 'stockpot', 0.9]]) { k(f, kind, 'n', x + w / 2, { w }); x += w + 0.03; } for (const u of [6, 9.05, 12.1]) k('equipment', 'hood', 'n', u, { w: 3, d: 1.2 });
      for (const u of [6.4, 8.9, 11.4]) P('kitchen', 'worktable', u, 53.2, 'n', { w: 2.4, d: 0.76 }); for (const u of [4.6, 7.1, 9.6, 12.1]) { P('kitchen', 'worktable', u, 50.05, 's', { w: 2.4, d: 0.76 }, 1); P('kitchen', 'worktable', u, 50.83, 'n', { w: 2.4, d: 0.76 }, 2); }
      k('kitchen', 'reachin', 'e', 48.9, { w: 2.1 }); k('kitchen', 'reachin', 'e', 51.1, { w: 2.1 }); k('kitchen', 'prepfridge', 'e', 53.2, { w: 1.8 }); k('kitchen', 'icemaker', 'e', 54.6, { w: 0.76 }); k('kitchen', 'handsink', 'e', 55.4); k('rack', 'mobile', 'e', 46.6, { w: 1.5 }); P('utility', 'cart', 14.9, 45.1, 's'); P('utility', 'cart', 15.6, 45.1, 's', {}, 1); k('utility', 'extinguisher', 's', 6.1); for (const y of [45.2, 46.3]) P('kitchen', 'panrack', 11.8, y, 'e', {}, 3);
      [[4.2, 50.05, 's', 2], [6.6, 50.05, 's', 7], [8.7, 50.05, 's', 12], [11.2, 50.05, 's', 4], [4.9, 50.85, 'n', 9], [7.6, 50.85, 'n', 2], [10.2, 50.85, 'n', 1], [12.4, 50.85, 'n', 6], [6, 53.2, 'n', 1], [7.8, 53.2, 'n', 0], [9.6, 53.2, 'n', 5], [11.7, 53.2, 'n', 10]].forEach(([x9, y, f, i]) => T.work(x9, y, f, i, 1.1)); T.work(0.55, 51, 'e', 3, 1.2); T.work(0.55, 53.8, 'e', 8, 1.4);
      k('', 'coppers', 'e', 46.6, { fam: 'feastfix', w: 2 }, 2.2); k('', 'coppers', 'e', 50, { fam: 'feastfix', w: 2.4, key: 'b' }, 2.3); k('', 'coppers', 'e', 53.22, { fam: 'feastfix', w: 1.8, key: 'd' }, 1.6); k('', 'coppers', 's', 2.2, { fam: 'feastfix', w: 2.4, key: 'b' }, 2.3); T.put(T.one('coppers', { w: 2.4, key: 'b' }), 8.95, 47.58, 'n', 2.3, { hung: true }); k('', 'coppers', 'w', 50.9, { fam: 'feastfix', w: 2, key: 'c' }, 1.55);
      // (cold; dry)
      for (const y of [45.4, 46.55]) T.put(T.one('wire', { fam: 'rack', w: 1.1, d: 0.5, key: 'cold' }, y > 46 ? 1 : 0), 6.95, y, 'e'); T.put(T.one('wire', { fam: 'rack', w: 1.8, d: 0.5, key: 'cold2' }), 8.35, 44.72, 'n'); T.put(T.one('crates', { fam: 'stock', w: 0.6 }), 9.0, 46.3, 'w'); T.put(T.one('wire', { fam: 'rack', w: 1.6, d: 0.5, key: 'dry' }), 10.4, 44.72, 'n'); T.put(T.one('wire', { fam: 'rack', w: 1.2, d: 0.36, key: 'dry2' }), 11.12, 45.9, 'w'); T.put(T.one('cartons', { fam: 'stock', w: 0.5, h: 0.9 }), 9.75, 45.6, 'e');
    },
    // Après Moi, in the Queen's Theater: a small house of blue and gold; on the stage the flood, and a party going on in it
    theater(T) {
      const up = 0.18, zS = 0.9, row = (w, n) => T.one('stalls', { w, key: 'w' + w }, n); T.walls({ art: 'trophy', h: 5.3 });
      for (let i = 0; i < 9; i++) { const x = 71.4 - 0.95 * i - 0.5; T.put(row(4.5, i), x, 3.35, 'e', r3(up * i)); T.put(row(4.5, i + 3), x, 9.75, 'e', r3(up * i)); }
      for (const y of [1.45, 3.95, 8.65, 11.15]) T.put(T.one('loge', { w: 2.3, h: 2.9 }), 60.8, y, 'e', r3(up * 9)); T.put(T.one('desk', { fam: 'bandstage', w: 1.7 }), 61.5, 6.3, 'e', r3(up * 9)); T.at(T.one('loge', { w: 2.1, h: 2.9 }), 's', 72.75);
      // (behind the parapet's face, along the way in: its panels, seats and lamps of the wall across)
      for (const [a, b, h] of [[66.75, 69.4, 0.95], [63.9, 66.55, 1.5], [60.1, 63.7, 2.05]]) T.put(T.one('overdoor', { w: r3(b - a), h, d: 0.09 }), (a + b) / 2, 12.52, 'n', 0.1, { hung: true });
      // (the stage: arch, footlights, waves in rows, the tank, clouds on ropes, the storm behind)
      T.put(T.one('arch', { w: 13.5, h: 4.24, d: 0.62 }), 75.45, 7.04, 'w', zS); for (const y of [5.75, 8.25]) T.put(T.one('foot', { w: 2.4 }), 74.36, y, 'w', zS); T.put(T.one('flood', { w: 5.4, d: 2.3, h: 2.1, slots: { level: ['knee'] } }), 77.3, 7.04, 'w', zS); for (const [y, n] of [[1.95, 0], [12.13, 1]]) T.put(T.one('waves', { w: 1.95 }, n), 76.4, y, 'w', zS); T.put(T.one('backcloth', { w: 9.4, h: 3.9 }), 79.33, 7.04, 'w', zS); for (const [y, n] of [[4, 0], [9.4, 1]]) T.put(T.one('waves', { w: 4.2, key: 'far' }, n), 78.8, y, 'w', zS);
      for (const [x, y, w] of [[76.5, 3.2, 1.9], [77.4, 6.2, 2.4], [76.6, 9.6, 2.2]]) { const c9 = T.one('cloud', { w }); T.put(c9, x, y, 'w', r3(T.H - c9.h), { hung: true }); } for (const [x, y] of [[73.6, 3.4], [73.6, 6.9], [73.6, 10.4]]) { const b = T.one('bar', { fam: 'partylight', w: 1.8, slots: { gel: ['white'], gel2: ['white'] } }); T.put(b, x, y, 'e', r3(T.H - b.h), { hung: true }); } T.put(T.one('gauge'), 74.0, 12.2); for (const y of [4.3, 8.9]) T.put(T.one('ropes', { w: 3.8 }), 73.55, y, 'e');
      for (const [x, z, h] of [[63.14, 1.66, 2.95], [69.54, 0.58, 4.1]]) T.at(T.one('drape', { w: 2.7, h, slots: { art: ['plain'] }, key: 'win' }), 's', x, z, 0.1); T.at(T.one('portrait', { w: 1.6, h: 2.3, colors: { seed: 1 } }), 's', 66.4, 2.0); T.sconces('s', [65.2, 67.6], 2.6);
      T.at(T.one('omen', { w: 1.9, h: 2.6 }, 1), 'n', 68, 1.2); T.sconces('n', [61.2, 63.5, 66.6, 69.4]); T.at(T.one('mirror', { w: 1.6, h: 3 }), 'n', 62.35, 0.8); for (const [x, y, w] of [[68.6, 3.3, 1.5], [68.6, 10, 1.5], [72.4, 6.7, 1.6], [64.6, 6.3, 1.1]]) T.hang(T.one('chandelier', { w, h: r3(w * 1.16), key: 'c' + w }), x, y);
      T.carpet([60.2, 12.6, 71.4, 13.8], 1, 0.14); T.carpet([71.45, 2.2, 73.3, 12.3], 1, 0.16);
    },
    // its foyer: six pictures of one garden party, the water a little higher in each; posts to read it off
    foyer(T) {
      T.walls({ art: 'silk', h: 5.3 }); T.carpet([61, 15, 78, 17], 1, 0.22); [63.2, 66.2, 69.2, 72.2, 75.2].forEach((x, i) => { T.at(T.one('omen', { w: 1.9, h: 2.8, colors: { seed: [3, 0, 2, 1, 1][i] } }), 'n', x, 1.2); }); for (const x of [64.7, 70.7]) T.at(T.one('bench', { w: 1.4 }), 'n', x); for (const x of [67.7, 73.7]) T.at(T.one('gauge'), 'n', x); T.sconces('n', [61.7, 77]);
      T.at(T.one('podium'), 's', 69.2, 0, 0.7); T.at(T.one('mirror', { w: 1.6, h: 3 }), 's', 68.4, 0.5); T.dressed('s', 74.9, 'portrait', 3); T.dressed('s', 78.6, 'mirror', 0, 1.3); T.at(T.one('urn'), 's', 62); T.at(T.one('topiary', { w: 0.7, h: 2 }), 's', 73.0); T.at(T.one('topiary', { w: 0.7, h: 2 }), 's', 67); T.at(T.one('urn'), 'e', 14.9); for (const x of [63.4, 69.2, 75]) T.hang(T.one('chandelier', { w: 1.4, h: 1.65 }), x, 16);
    },
    // behind the scenes: the next storm, and the clothes to drown in
    stage(T) {
      T.at(T.one('backcloth', { w: 6.4, h: 3.6 }), 'e', 7.6, 0.4, 0.05); T.put(T.one('waves', { w: 4.2 }), 91.4, 6.2, 'w'); T.put(T.one('waves', { w: 4.2 }, 1), 90.85, 6.9, 'w'); for (const [y, i] of [[8.6, 0], [10.2, 1]]) T.put(T.one('cloud', { w: 1.5 }, i), 91.2 - i * 0.4, y + 0.6, 'w', 0);
      // (the wardrobe, two lines of it; where they dress and paint their faces)
      [[84.6, 6.3, 0], [84.6, 9.2, 1], [86.9, 7.75, 2]].forEach(([x, y, i]) => T.put(T.one('gowns', { w: 2.1, tone: ['crimson', 'blue', 'green'][i] }, i), x, y, i === 1 ? 'n' : 's')); for (const [s, u] of [['s', 85], ['s', 87], ['w', 6.9], ['w', 8.7], ['w', 10.5]]) { T.at(T.one('desk', { w: 1.45 }), s, u, 0, 0.02); T.at(T.one('mirror', { w: 1.1, h: 2 }), s, u, 1.0, 0.012); if (s === 's') T.put(T.one('chair'), u, 1.5, 's'); else T.put(T.one('chair'), 82.7, u, 'e'); }
      for (const [y, i] of [[13.2, 2], [15, 0]]) T.at(T.one('omen', { w: 1.5, h: 2.1 }, i), 'w', y, 0.9, 0.012); T.at(T.one('gowns', { w: 1.5, tone: 'white', key: 'n' }), 'n', 82.6, 0, 0.05); T.at(T.one('gowns', { w: 2.1, tone: 'white', key: 'e' }), 'e', 2.75, 0, 0.05);
      T.put(T.one('trunk', { fam: 'casegoods' }), 81.6, 12.4, 'e'); T.put(T.one('trunk', { fam: 'casegoods' }, 1), 81.6, 13.8, 'e'); T.at(T.one('omen', { w: 1.8, h: 2.5, key: 'e' }, 1), 'e', 16.5, 0.9, 0.012); T.put(T.one('sheep'), 87.6, 4.2, -0.7); T.put(T.one('throne'), 87.4, 9.4, 'w'); T.put(T.one('gauge'), 88.6, 9.9); T.at(T.one('screen', { w: 1.8 }), 'n', 84.2); T.at(T.one('wire', { fam: 'rack', w: 1.8, d: 0.5 }), 'n', 87.4, 0, 0.02); T.at(T.one('wire', { fam: 'rack', w: 1.8, d: 0.5 }, 1), 'n', 89.6, 0, 0.02); T.put(T.one('extinguisher', { fam: 'utility' }), 81.45, 2.4, 'e'); T.put(T.one('speaker', { fam: 'showgear' }), 82.0, 0.8, 'e');
    },
  };
  Fit.ids = () => Object.keys(ROOMS);
  Fit.place = (fit, plan) => { const T = tools(fit, plan, fit.tone || 'white'); ROOMS[fit.id](T); };
})(typeof self !== 'undefined' ? self : globalThis);
