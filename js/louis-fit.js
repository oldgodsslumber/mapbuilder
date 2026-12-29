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
      const fam = o.fam || (F.ROYAL.KIT[kind] ? 'royalfix' : 'casinofix'), slots = Object.assign({ kind: [kind] }, fam === 'royalfix' ? { tone: [o.tone || tone] } : fam === 'casinofix' ? { theme: ['royal'], base: ['fixed'] } : {}, o.slots), key = fam + kind + (o.key || '') + JSON.stringify(slots);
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
      for (const s of [-1, 1]) { for (const y of [2.4, 9.4]) T.hang(T.one('chandelier', { w: 2.7, h: 3.2 }), M + s * 6.2, y); for (const x of [3.6, 5.4]) T.put(T.one('column', { w: 0.7, h: 5.2 }), M + s * x, 13.55); for (const y of [4.6, 7.8]) T.put(T.one('bench', { w: 1.5 }), M + s * 7.6, y, s < 0 ? 'e' : 'w'); T.put(T.one('urn'), M + s * 7.6, 6.2); T.at(T.one('portrait', { w: 2, h: 2.9, colors: { seed: s < 0 ? 0 : 1 } }), s < 0 ? 'w' : 'e', 9.2, 6.1); T.at(T.one('portrait', { w: 2, h: 2.9, colors: { seed: s < 0 ? 2 : 3 } }), s < 0 ? 'w' : 'e', 3.6, 6.1); }
      T.drapes({ tone: 'blue' });
    },
    // the arcade behind it: mirrors between the ways to the casino, facing the hall's windows
    arcade(T) {
      T.walls({ art: 'plain', h: 5.3 }); for (const x of [40.55, 42.45, 49.55, 51.45]) T.at(T.one('mirror', { w: 1.5, h: 3 }), 'n', x, 0.35); for (const x of [41.5, 50.5]) { T.at(T.one('bench', { w: 1.5 }), 'n', x, 0, 0.21); T.sconces('n', [x], 2); } for (const x of [33.55, 58.6]) T.at(T.one('urn'), 'n', x, 0, 0.2);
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
      T.carpet([20.4, 0.5, 30.9, 3.4], 1); for (const x of [22.4, 28.8]) T.pair(x, 1.95, 2.7); for (const y of [1, 7.4]) T.put(T.one('urn'), 18.55, y); T.put(T.one('urn'), 25.6, 0.6); T.put(T.one('armchair'), 25.6, 2.6, 's'); T.at(T.one('console'), 'e', 6); T.at(T.one('mirror', { w: 1.3, h: 2.6 }), 'e', 6, 1.02); T.sconces('e', [4.8, 7.2]); T.at(T.one('bench', { w: 1.4 }), 'n', 30.4); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 1 } }), 'n', 30.4, 1.2); T.sconces('w', [2.4, 6.6]);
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
  };
  Fit.ids = () => Object.keys(ROOMS);
  Fit.place = (fit, plan) => { const T = tools(fit, plan, fit.tone || 'white'); ROOMS[fit.id](T); };
})(typeof self !== 'undefined' ? self : globalThis);
