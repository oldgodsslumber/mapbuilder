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
  // this room has it, the same model each time it is asked for (n: another of it, with its own stock). Its looks are rolled,
  // its sizes never: what fits in one of these houses fits in all of them
  const tools = (fit, plan, tone) => {
    const L = MB.interiors.Layout(plan.room), [X0, Y0] = fit.at, base = new Map(), T = { tone, plan, L, H: plan.room.H, W: plan.room.W, D: plan.room.D }; L.pieces = plan.pieces;
    T.one = (kind, o = {}, n = 0) => {
      if (kind === 'worktable') o = Object.assign({ h: 0.9 }, o, { slots: { splash: ['none'] } }); // (work is set on them: T.work)
      const fam = o.fam || (F.ROYAL.KIT[kind] ? 'royalfix' : F.FEAST.KIT[kind] ? 'feastfix' : 'casinofix'), slots = Object.assign(F.families[fam].slots.kind ? { kind: [kind] } : {}, fam === 'royalfix' || fam === 'feastfix' ? { tone: [o.tone || tone] } : fam === 'casinofix' ? { theme: ['royal'], base: ['fixed'] } : {}, o.slots), key = fam + kind + (o.key || '') + JSON.stringify(slots);
      if (!base.has(key)) base.set(key, F.roll(fam, plan.seed * 131 + base.size * 17 + 5, slots)); const s = JSON.parse(JSON.stringify(base.get(key))), def = F.families[fam];
      for (const d of ['w', 'd', 'h']) { const r = typeof def.dims[d] === 'function' ? def.dims[d](s) : def.dims[d]; s[d] = r3(Math.max(r[0], Math.min(r[1], o[d] != null ? o[d] : (r[0] + r[1]) / 2))); }
      if (n && s.colors) s.colors.seed = (s.colors.seed + n * 7919) % 1000000007; if (o.colors) Object.assign(s.colors, o.colors); if (kind === 'worktable') s.bare = 1; return s; // (no food on it but what T.work sets there)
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
    T.drapes = (o = {}, more = 0.9) => { for (const w of plan.windows || []) { if (w.sill > 1.05) continue; const s = { front: 's', back: 'n', left: 'w', right: 'e' }[w.wall], m = (w.a + w.b) / 2 + (s === 's' || s === 'n' ? X0 : Y0); T.at(T.one('drape', Object.assign({ w: w.b - w.a + more, h: Math.min(5.3, T.H - 0.12, w.head + 0.55), slots: { art: ['plain'] } }, o)), s, m, 0, 0.1); } };
    // two sofas face to face over a low table, along y (or along x)
    // a table with its places (js/furnish-feast.js F.FEAST.places), a chair to each; or a small one with n chairs round it
    T.feast = (s, x, y, f, seat, n = 0, keep = () => true) => { const a = FACE[f], G = 'table ' + r3(x) + ',' + r3(y); T.put(s, x, y, f, 0, { group: G }); F.FEAST.places(s).forEach(([u, v, look], i) => { if (!keep(u, v)) return; const out = v < 0 ? -0.05 : 0.05; T.put(seat, x + u * Math.cos(a) - (v + out) * Math.sin(a), y + u * Math.sin(a) + (v + out) * Math.cos(a), a + look + (((i * 5 + n) % 4) - 1.5) * 0.05, 0, { group: G }); }); };
    T.round = (s, x, y, seat, k = 3, turn = 0, e = 0.36) => { const G = 'table ' + r3(x) + ',' + r3(y); T.put(s, x, y, turn, 0, { group: G }); for (let i = 0; i < k; i++) { const b = turn + (i / k) * 2 * PI, R = s.w / 2 + e; T.put(seat, x + Math.cos(b) * R, y + Math.sin(b) * R, b - PI / 2, 0, { group: G }); } };
    // kitchens: a piece from the common catalog at a wall, or out on the floor
    T.kit = (fam, kind, s, u, o = {}, z = 0) => T.at(T.one(kind, Object.assign({ fam }, o)), s, u, z, 0.012);
    T.work = (x, y, f, n, w = 1.3, z = 0.9, tone = 'white') => T.put(T.one('prep', { w, d: 0.56, tone }, n), x, y, f, z);
    // the staff's side: one color of each family through the whole house. k: at a wall; p: out on the floor; cam: an eye on the ceiling
    const LOOK = { policefix: { look: ['burgundy'], finish: ['painted'] }, squadfix: { look: ['burgundy'], finish: ['painted'] }, cellfix: { look: ['burgundy'], finish: ['painted'] }, navyfix: { look: ['hazegray'], finish: ['painted'] }, dockfix: { look: ['hazegray'], finish: ['painted'] }, serverfix: { look: ['makernavy'], finish: ['painted'] }, makerfix: { look: ['makernavy'], finish: ['painted'] }, cafefix: { look: ['regent'] }, lockfix: { look: ['baronial'] }, schoolfix: { look: ['navy'], finish: ['painted'] }, showfront: { look: ['velvet'], finish: ['painted'] }, wardfix: { look: ['regent'] }, vault: { metal: ['brass'] }, hangrack: { look: ['brass'], metal: ['brass'] }, backfix: { tone: ['white'] }, office: { board: ['cork'] }, stock: { load: ['full'] } };
    T.staff = () => { const one = (fam, kind, o, n) => T.one(kind, Object.assign({}, o, { fam, slots: Object.assign({}, LOOK[fam], o.slots) }), n), p = (fam, kind, x, y, f, o = {}, n = 0, z = 0, g) => T.put(one(fam, kind, o, n), x, y, f, z, g ? { group: g } : {}); return { k: (fam, kind, s, u, o = {}, z = 0, n = 0) => T.at(one(fam, kind, o, n), s, u, z, 0.012), p, cam: (x, y) => T.hang(one('backfix', 'camera', { w: 0.2, d: 0.2 }, 0), x, y) }; };
    // a corridor's wall, one thing after another: Lockers, a Bench under a board, a Notice board, Water, a time clock, an Extinguisher, a Panel of switches
    T.along = (s, list) => { const { k } = T.staff(); list.forEach(([u, w], i) => { if (w === 'L') k('schoolfix', 'lockers', s, u, { w: 2.4, d: 0.36, h: 1.9 }); else if (w === 'B') { k('lockfix', 'bench', s, u, { w: 1.6, d: 0.4 }); k('policefix', 'notice', s, u, { w: 1.8 }, 1.1, i); } else if (w === 'N') k('policefix', 'notice', s, u, { w: 1.8 }, 1.1, i); else if (w === 'W') k('floorkit', 'watercooler', s, u); else if (w === 'T') k('office', 'timeclock', s, u, { w: 0.9 }, 1.2); else if (w === 'E') k('utility', 'extinguisher', s, u); else k('utility', 'panel', s, u, { w: 0.9, h: 1 }, 0.8); }); };
    // a cleaner's closet, the same behind each staff stair
    T.closet = () => { const { k } = T.staff(); k('restroom', 'mopsink', 's', 11.25, { w: 0.8, d: 0.62 }); k('utility', 'broomrack', 'w', 15.6, { w: 1.1 }); k('rack', 'wire', 'e', 16.2, { w: 1.5, d: 0.36 }); k('utility', 'broomrack', 'w', 17.4, { w: 0.9 }, 0, 1); k('stock', 'cartons', 'e', 17.5, { w: 0.7, d: 0.34, h: 0.9 }); k('utility', 'extinguisher', 'e', 18.6); };
    // the cellar's stone (js/furnish-revolt.js), old wood and iron. arch: blind arches along a wall, [middle, wide] each, and what
    // hangs in each: 'flags', or a wall of papers
    T.cellar = () => {
      const r = (kind, o = {}, n = 0) => T.one(kind, Object.assign({}, o, { fam: 'revoltfix', slots: { tone: ['tavern'] } }), n);
      return { r, arch: (s, l, hung) => l.forEach(([u, w], i) => { const G = 'table arch' + s + u, h = 3.4; T.at(r('stonearch', { w, h, d: 0.2 }), s, u, 0, 0.012).group = G; const q = hung[i] === 'flags' ? r('banners', { w: 1.8, h: 1.45 }) : hung[i]; if (q) T.at(q, s, u, q.kind === 'banners' ? 1.35 : 1.2, 0.02).group = G; }) };
    };
    // the ride's pieces (js/furnish-getaway.js). team: a carriage and the pair before it, its middle at (x, y), nose left (s) or right (n)
    T.ride9 = () => {
      const g = (kind, o = {}, n = 0) => T.one(kind, Object.assign({}, o, { fam: 'getawayfix', slots: Object.assign({ tone: ['gilt'] }, o.slots) }), n);
      return { g, team: (x, y, f) => { const e = f === 's' ? -1 : 1, G = 'table team' + r3(x); T.put(g('carriage', { w: 2.6, d: 1.56, h: 2.48 }), x, y, f, 0.054, { group: G }); for (const [i, v] of [-0.36, 0.36].entries()) T.put(g('horse', { w: 1.36, d: 0.53, h: 2.25 }, i), x + e * 2.02, y + v, f, 0, { group: G }); } };
    };
    // ---- the hotel's floors (js/louis-rooms.js row and pent) ---
    // hung on a wall with no panels: a sconce, a mirror, a portrait
    T.in = (kind, s, u, z, o = {}) => T.at(T.one(kind, Object.assign(kind === 'sconce' ? { w: 0.32, h: 0.52 } : {}, o)), s, u, z, 0.012);
    // one bay of a row: at(u, d) is u in from its side wall (the bath's), d in from the corridor; wall: a piece against one of
    // its four, 'u0' 'u1' 'd0' 'd1', m along it
    T.bay = (front, i, n, i0, flip) => {
      const edge = (k) => 4.9 + 4.2 * k, a = edge(i) + (i === i0 ? 0.15 : 0.06), b = edge(i + 1) - (i === i0 + n - 1 ? 0.15 : 0.06), us = flip ? 1 : -1, ds = front ? -1 : 1, U = b - a, full = front ? 8 : 6.6, hall = front ? 19.6 : 21.4, E = 0.012;
      const at = (u, d) => [(flip ? a : b) + us * u, hall + ds * d], face = { 'u+': us > 0 ? 'e' : 'w', 'u-': us > 0 ? 'w' : 'e', out: ds > 0 ? 'n' : 's', in: ds > 0 ? 's' : 'n' }, put = (s, u, d, f, z = 0, o = {}) => T.put(s, ...at(u, d), face[f] || 's', z, o);
      const wall = (s, side, m, z = 0, off = E, U1 = U) => put(s, ...{ u0: [off + s.d / 2, m, 'u+'], u1: [U1 - off - s.d / 2, m, 'u-'], d0: [m, 0.15 + off + s.d / 2, 'out'], d1: [m, full - 0.15 - off - s.d / 2, 'in'] }[side], z, { hung: z > 0 });
      return { U, full, at, put, wall, rug: (u0, d0, u1, d1, way, e) => { const p = at(u0, d0), q = at(u1, d1); T.carpet([Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])].map(r3), way, e); }, hang: (s, u, d) => T.hang(s, ...at(u, d)) };
    };
    const inn = (b, kind, side, m, z, o = {}) => b.wall(T.one(kind, Object.assign(kind === 'sconce' ? { w: 0.32, h: 0.52 } : {}, o)), side, m, z);
    T.guest = (b, i, front) => {
      const W = b.wall, one = T.one, bath = (fam, kind, side, m, o = {}, U1) => W(one(kind, Object.assign({ fam }, o)), side, m, 0, 0.012, U1);
      b.rug(1.2, 3, 3.3, 5.5, 1, 0.16); W(one('bed', { w: 2, d: 2.2, h: 2.6 }), 'u0', 4.17); for (const d of [2.86, 5.48]) { W(one('side', { w: 0.52 }), 'u0', d, 0, 0.03); inn(b, 'sconce', 'u0', d, 1.35); }
      const G = 'table desk' + i, desk = one('desk', { w: 1.45, d: 0.7 }); W(desk, 'u1', 4.1).group = G; b.put(one('chair'), b.U - 0.63, 4.1, 'u+', 0, { group: G }); inn(b, 'mirror', 'u1', 4.1, 0.96, { w: 1.1, h: 2 }).group = G; inn(b, 'sconce', 'u1', 0.6, 2.02); if (front) inn(b, 'portrait', 'u0', 6.85, 1.15, { w: 1.2, h: 1.5, colors: { seed: (i + 2) % 5 } }); W(one('bench', { w: 1 }), 'u1', 5.45); inn(b, 'portrait', 'u1', 5.45, 1.05, { w: 1.1, h: 1.5, colors: { seed: i % 5 } }); W(one('crown', { fam: 'homewardrobe', w: 1.15, slots: { finish: ['painted'], face: ['lip'], pull: ['knob'] }, colors: { wood: 0xefe7d4, pull: 0xc9a14a } }), 'u1', 1.8); inn(b, 'sconce', 'u1', 2.85, 1.6);
      b.hang(one('chandelier', { w: 0.72, h: 0.8 }), 2.72, 4.17); if (front) { const [p, q] = [0.85, b.U - 0.85]; b.put(one('armchair'), p, 6.95, 'u+'); b.put(one('armchair', {}, 1), q, 6.95, 'u-'); b.put(one('side'), b.U / 2, 6.95, 'in'); }
      bath('hometub', 'claw', 'd0', 0.92, { w: 1.6, d: 0.82, h: 2.05 }); bath('homewc', 'hightank', 'u0', 1.42, { w: 0.46, d: 0.7 }); const s = one('console', { fam: 'homesink', w: 0.8 }); b.put(s, 1.3, 2.4 - 0.012 - s.d / 2, 'in'); const m = one('medlights', { fam: 'bathgoods', w: 0.7 }); b.put(m, 1.3, 2.4 - 0.012 - m.d / 2, 'in', 0, { hung: true }); bath('bathgoods', 'towelbar', 'u0', 2.02, { w: 0.55 }).hung = true;
    };
    // three bays: the bedroom and its bath, the salon one comes into, the dining room
    T.pent = (k, i0, n, front, i) => {
      const bay = (j) => T.bay(front, j, n, i0, true), [E, S, D] = [bay(k), bay(k + 1), bay(k + 2)], one = T.one, f = front ? 0.22 : 0, bath = (fam, kind, side, m, o = {}) => E.wall(one(kind, Object.assign({ fam }, o)), side, m);
      E.rug(1.2, 3.2, 3.2, 5.9, 0, 0.16); E.wall(one('bed', { w: 1.95, d: 2.2, h: 2.7 }), 'u0', 4.55 + f); for (const d of [3.27 + f, 5.83 + f]) { E.wall(one('side', { w: 0.5 }), 'u0', d, 0, 0.03); inn(E, 'sconce', 'u0', d, 1.35); } E.wall(one('crown', { fam: 'homewardrobe', w: 1.2, slots: { finish: ['painted'], face: ['lip'], pull: ['knob'] }, colors: { wood: 0xefe7d4, pull: 0xc9a14a } }), 'u1', 5.15); E.hang(one('chandelier', { w: 0.75, h: 0.85 }), 2.85, 4.5); if (front) { inn(E, 'portrait', 'u0', 7, 1, { w: 1.1, h: 1.6, colors: { seed: i } }); inn(E, 'portrait', 'u1', 6.9, 1.15, { w: 1.1, h: 1.5, colors: { seed: i + 3 } }); E.put(one('armchair'), 3.2, 6.9, 'u-'); E.put(one('side'), 2.3, 6.95, 'in'); }
      bath('hometub', 'claw', 'd0', 1.05, { w: 1.65, d: 0.84, h: 2.05 }); bath('hometub', 'walkin', 'd0', 3.3, { w: 1.4 }); const wall = (fam, kind, u, o = {}, hung) => { const s = one(kind, Object.assign({ fam }, o)); E.put(s, u, 2.4 - 0.012 - s.d / 2, 'in', 0, hung ? { hung: true } : {}); }; wall('homesink', 'double', 3.3, { w: 1.4 }); wall('bathgoods', 'medlights', 2.95, { w: 0.6 }, 1); wall('bathgoods', 'medlights', 3.65, { w: 0.6, key: 'b' }, 1); wall('homewc', 'hightank', 0.6); bath('bathgoods', 'towelrack', 'u0', 1.5); inn(E, 'sconce', 'u0', 0.6, 1.6);
      const c = front ? 5.9 : 5.25; S.rug(0.7, c - 0.95, 3.4, c + 0.85, 0, 0.18); S.wall(one('sofa', { w: 1.6 }), 'u0', c, 0, 0.03); S.wall(one('sofa', { w: 1.6 }), 'u1', c, 0, 0.03); S.put(one('side'), S.U / 2, c, 'in'); inn(S, 'portrait', 'u0', c, 1.25, { w: 1.5, h: 1.5, colors: { seed: i + 1 } }); inn(S, 'mirror', 'u1', c, 1.12, { w: 1.4, h: 1.85 }); /* (where one comes in: a harpsichord along the player's left, across from it a console and the clock) */ const cs = front ? 'u0' : 'u1', hp = one('harpsichord', { w: 0.92, d: 2.05 }), hu = front ? S.U - 0.012 - hp.w / 2 : 0.012 + hp.w / 2; S.rug(0.9, 0.55, S.U - 0.35, 2.95, 0, 0.16); S.put(hp, hu, 0.68 + hp.d / 2, 'in').group = 'table music' + i; S.put(one('bench', { w: 0.9 }), hu, 0.42, 'in').group = 'table music' + i; S.wall(one('console', { w: 1.2 }), cs, 1.2); inn(S, 'mirror', cs, 1.2, 0.96, { w: 1.1, h: 2 }); S.wall(one('clock'), cs, 2.3); for (const u of [0.6, S.U - 0.6]) inn(S, 'sconce', 'd0', u, 2.02); inn(S, 'sconce', cs, 0.38, 1.6); for (const d of [0.9, 2.2]) inn(S, 'sconce', cs === 'u0' ? 'u1' : 'u0', d, 1.74);
      for (const [d, w] of [[c, 0.95], [1.6, 0.7]]) S.hang(one('chandelier', { w, h: w + 0.1 }), S.U / 2, d);
      const e = front ? 4.3 : 3.6; D.rug(0.95, e - 1.75, 3.15, e + 1.75, 0, 0.2); T.feast(one('feast', { w: 2.4, d: 1.1 }), ...D.at(D.U / 2, e), 'e', one('chair'), i); D.wall(one('console', { w: 1.5 }), 'd0', D.U / 2); inn(D, 'portrait', 'd0', D.U / 2, 1.05, { w: 1.4, h: 1.8, colors: { seed: i + 2 } }); for (const u of [0.55, D.U - 0.55]) { D.wall(one('urn'), 'd0', u); } inn(D, 'mirror', 'u1', e, 0.95, { w: 1.6, h: 2 }); for (const d of [e - 1.3, e + 1.3]) inn(D, 'sconce', 'u1', d, 1.92); inn(D, 'portrait', 'u1', 1.3, 1, { w: 1.1, h: 1.6, colors: { seed: i + 4 } }); if (front) inn(D, 'portrait', 'u1', 6.6, 1, { w: 1.1, h: 1.6, colors: { seed: i + 5 } }), inn(D, 'sconce', 'u1', 2.3, 1.92); else inn(D, 'sconce', 'u1', 5.6, 1.92); D.hang(one('chandelier', { w: 0.95, h: 1.05 }), D.U / 2, e);
    };
    // a corridor: between its doors, a picture where one fits and a candle where not
    T.gallery = (n = 0) => { const end = (w) => (plan.doors.some((d) => d.wall === w) ? 1 : 0.15); T.carpet([5.4, 20, 50.6, 21], n ? 0 : 1, 0.14); let i = n; for (const [s, wall] of [['s', 'front'], ['n', 'back']]) { let u = end('left'); const near = (x) => plan.doors.some((d) => d.wall === wall && Math.abs(d.x - x) < d.w / 2 + 0.3); if (u > 0.9 && !near(0.55)) T.in('sconce', s, X0 + 0.55, 2.02); if (end('right') > 0.9 && !near(T.W - 0.55)) T.in('sconce', s, X0 + T.W - 0.55, 2.02); for (const [a, b] of [...plan.doors.filter((d) => d.wall === wall).map((d) => [d.x - d.w / 2 - 0.12, d.x + d.w / 2 + 0.12]).sort((p, q) => p[0] - q[0]), [T.W - end('right'), T.W]]) { const l = a - u, k = Math.max(1, Math.round(l / 1.9)), p = l / k; if (l > 1.3) for (let e = 0; e < k; e++) { const m = X0 + u + (e + 0.5) * p; if (k > 2 && e % 3 === 1) T.in('mirror', s, m, 0.95, { w: 1.1, h: 2 }); else T.in('portrait', s, m, 0.95, { w: p > 1.7 ? 1.3 : 1.1, h: 1.75, colors: { seed: (i++ * 3 + n) % 7 } }); if (e && p > 1.74) T.in('sconce', s, m - p / 2, 1.6); } else if (l > 0.5) T.in('sconce', s, X0 + u + l / 2, 1.6); u = Math.max(u, b); } } };
    T.vanity = (x, s) => { const G = 'table vanity' + x; T.at(T.one('desk', { w: 1.45, d: 0.7 }), s, x, 0, 0.012).group = G; T.put(T.one('chair'), x, 12.42, 's', 0, { group: G }); T.in('mirror', s, x, 0.96, { w: 1.2, h: 2 }).group = G; };
    // housekeeping: linen, a sink, the maids' carts
    T.maids = () => { const { k } = T.staff(); for (const [i, y] of [14.75, 16.05].entries()) { k('wardfix', 'linen', 'w', y, { w: 1.25 }, 0, i); k('rack', 'wire', 'e', y, { w: 1.25, d: 0.42 }, 0, i); } k('restroom', 'mopsink', 'w', 17.3, { w: 0.7, d: 0.62 }); k('utility', 'broomrack', 'w', 18.3, { w: 0.9 }); k('policefix', 'notice', 'e', 17.6, { w: 1.4 }, 1.2); k('utility', 'extinguisher', 'e', 18.7); };
    T.sheets = () => { const { k } = T.staff(); for (const [i, x] of [7.9, 9.4].entries()) k('rack', 'wire', 'n', x, { w: 1.4, d: 0.36 }, 0, i); k('kitchen', 'worktable', 's', 9.1, { w: 1.9, d: 0.6 }); k('homeserve', 'baskets', 's', 12.4, { w: 1.2 }); k('laundry', 'cart', 's', 5.55, { w: 0.8 }); k('policefix', 'notice', 'w', 12.7, { w: 1.4 }, 1.3); k('utility', 'extinguisher', 'e', 13.3); k('stock', 'cartons', 'n', 10.6, { w: 0.7, d: 0.36, h: 0.9 }); };
    T.carts = () => { const { k } = T.staff(); for (const [i, y] of [14.75, 15.7].entries()) k('laundry', 'cart', 'w', y, { w: 0.8 }, 0, i); for (const [i, x] of [6.2, 7].entries()) k('utility', 'cart', 'n', x, { w: 0.66, d: 0.95, slots: { cart: ['utility'] } }, 0, i); k('policefix', 'notice', 'e', 14.9, { w: 1 }, 1.2); };
    // where the stairs come out on the roof
    T.head = () => { const { k } = T.staff(), x = X0; k('utility', 'extinguisher', 's', x + 0.35); k('policefix', 'notice', 'w', Y0 + 0.85, { w: 1 }, 1.2); k('utility', 'broomrack', 'e', Y0 + 0.85, { w: 0.9 }); k('utility', 'panel', 'n', x + 0.42, { w: 0.4, h: 1 }, 0.8); };
    T.pair = (x, y, gap = 2.5, alongX = false) => { const so = T.one('sofa', { w: 1.9 }), h = gap / 2; if (alongX) { T.put(so, x, y + h, 's'); T.put(so, x, y - h, 'n', 0, { group: 'pair' + x }); } else { T.put(so, x - h, y, 'e'); T.put(so, x + h, y, 'w'); } T.put(T.one('side'), x, y, 's'); };
    return T;
  };

  // the way to the elevators: seats and pictures along one wall, a mirror on the other
  const ways = (T, n) => { T.walls({ art: 'plain', h: 5.3 }); T.carpet([40.6, 14.2, 42, 19.2], 1, 0.18); T.seat('w', 16.7, n);  T.sconces('w', [15.4, 18]); T.at(T.one('mirror', { w: 1.6, h: 3 }), 'e', 16.7, 0.9); T.sconces('e', [15.4, 18]); for (const y of [15.3, 18.1]) T.hang(T.one('chandelier', { w: 1.1, h: 1.3 }), 41.3, y); };
  const lifts = (T) => { T.sconces('s', [42.95, 45.6, 48.15, 51, 53.55]); for (const x of [43.6, 48.1, 52.6]) T.hang(T.one('chandelier', { w: 1, h: 1.15 }), x, 20.6); };
  // a restroom, its door at the back: one model of stall, toilet and basin through all six. n: the floor (its picture)
  const rest = (T, men, n = 0) => {
    const x0 = men ? 53.55 : 51.1, x1 = x0 + 2.45, side = men ? 'e' : 'w', other = men ? 'w' : 'e', k = (kind, s, u, o = {}, z = 0, off = 0.012) => T.at(T.one(kind, Object.assign({ fam: 'restroom', key: 'rest' }, o)), s, u, z, off);
    const stall = (y) => { const w = 1.0, st = T.one('stall', { fam: 'restroom', key: 'rest', w, d: 1.42, h: 1.8 }); T.at(st, side, y, 0, 0.1).group = 'table stall' + y; T.at(T.one('toilet', { fam: 'restroom', key: 'rest', slots: { flush: ['valve'] } }), side, y, 0, 0.1).group = 'table stall' + y; };
    const Y = men ? [14.45, 15.47] : [14.45, 15.47, 16.49]; Y.forEach(stall); if (men) for (const y of [16.5, 17.25]) k('urinal', side, y, {}, 0, 0.1);
    const at = men ? 18.45 : 18.3; for (const e of [-0.4, 0.4]) k('lavatory', side, at + e, { w: 0.6, d: 0.5, slots: { basin: ['pedestal'] } }, 0, 0.1); T.at(T.one('mirror', { w: 1.2, h: 2, tone: 'white' }), side, at, 1.05); T.sconces(side, [at - 0.8, at + 0.8], 1.9); T.walls({ art: 'plain', h: 5.3, skip: { s: [men ? [54.3, 56] : [51.1, 52.8]] } });
    k('dispensers', other, 18.3, { w: 0.5, h: 1.45 }, 0, 0.1); k('changer', other, 17.3, {}, 0, 0.1); T.at(T.one('portrait', { w: 1.2, h: 1.6, colors: { seed: n + (men ? 2 : 0) } }), other, 15.4, 1.3); T.sconces(other, [14.4, 16.4, 19.15], 1.9); T.at(T.one('urn'), 's', (x0 + x1) / 2 + (men ? -0.71 : 0.71));
  };
  const ROOMS = {
    // the casino floor: 28 by 15.5 m. Slots in back-to-back rows at both ends, their columns at the ends of the rows; two pits
    // of table games up the middle, the round bar behind them with the dice and the poker beside it, the big wheel, the
    // players' desk and the cashiers at the back. Ways through 1.8 m or more, nearly 3 up the middle
    casino(T) {
      const stool = T.one('stool'), chair = T.one('chair', { tone: 'crimson' }), M = 26.9; let k = 0;
      T.carpet([12.3, 10.9, 16.3, 23.4], 0); T.carpet([35.7, 15.9, 39.8, 18.7], 0); T.carpet([19, 11.9, 26.9, 18.8], 1); T.carpet([29.1, 11.9, 33.9, 18.8], 1);
      [[14.33, 12.9], [14.33, 17.3], [14.33, 21.9], [37.7, 17.3]].forEach(([x, y], i) => T.slots(T.one('island', { w: 4.12, h: 1.8 }, i), x, y, 's', stool, i)); T.slots(T.one('bank', { w: 4.2, h: 2.3 }, 4), 39.38, 13, 'w', stool, 4); T.slots(T.one('bank', { w: 4.2, h: 2.3 }, 5), 21.9, 25.38, 's', stool, 5);
      // (a pit: the dealers between two rows of tables, a desk for the pit boss, a cabinet of chips)
      for (const [kind, x, y, f] of [['blackjack', 20.97, 13.85, 's'], ['blackjack', 24.8, 13.85, 's'], ['blackjack', 20.97, 17.1, 'n'], ['roulette', 24.75, 17, 'n'], ['baccarat', 31.3, 13.95, 's'], ['roulette', 31.3, 17.05, 'n']]) { T.table(T.one(kind, {}, k), x, y, f, chair, k); k++; }
      T.put(T.one('podium'), 22.6, 15.4, 's'); T.put(T.one('chipcab', { w: 1.2 }), 24.6, 15.4, 's'); T.put(T.one('chipcab', { w: 1.2 }, 1), 31.5, 15.5, 's');
      T.put(T.one('craps', { w: 3.3 }), 21.15, 21.5, 'n'); T.table(T.one('poker', { w: 2.4 }), 32.3, 21.1, 's', chair, 7); T.put(T.one('wheel'), 33.9, 25.1, 's');
      T.put(T.one('players', { w: 2.2 }), 36.8, 24.7, 's'); T.at(T.one('kiosk'), 'n', 24.75); T.at(T.one('kiosk', {}, 1), 'n', 32); T.put(T.one('ropes', { w: 1.6 }), 38.7, 23.2, 's');
      // (the bar in the middle: its own stools all round but where the staff go in)
      const bs = T.one('barstool', { tone: 'crimson' }), R = 2.62; T.put(T.one('roundbar', { w: 4.8, d: 4.8, h: 3.4 }), M, 22.2, 'n'); for (let i = 0; i < 18; i++) { const a = PI / 2 + ((i + 0.5) / 18) * 2 * PI; if (Math.abs(Math.cos(a)) < 0.3 && Math.sin(a) > 0) continue; T.put(bs, M + Math.cos(a) * R, 22.2 + Math.sin(a) * R, a - PI / 2 + ((i * 5) % 3 - 1) * 0.08); }
      T.walls({ art: 'plain', h: 5.2 }); T.walls({ art: 'medal', z: 5.5, h: 5.1, tone: 'white' });
      T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 0 } }), 'w', 15.1, 2); T.at(T.one('urn'), 'w', 15.1); T.dressed('w', 19.6, 'portrait', 2); T.dressed('n', 14.4); T.seat('n', 17.4, 1); T.sconces('n', [25.6, 28.2]); T.sconces('e', [15.8, 19.2]); T.at(T.one('clock'), 'n', 12.6); T.sconces('w', [12.9, 22]);
      // (its columns dressed on all four sides, two tiers; between the beams crystal and painted sky by turns)
      const p1 = T.one('pilaster', { w: 0.5, h: 5.3, d: 0.12 }), p2 = T.one('pilaster', { w: 0.5, h: 3.5, d: 0.12, key: 'up' }); for (const x of [16.95, 35.05]) for (const y of [12.5, 17.3, 21.9]) for (const [u, v, f] of [[0, -1, 's'], [0, 1, 'n'], [1, 0, 'e'], [-1, 0, 'w']]) { T.put(p1, x + u * 0.41, y + v * 0.41, f, 0.3, { hung: true }); T.put(p2, x + u * 0.41, y + v * 0.41, f, 5.65, { hung: true }); }
      const ch = T.one('chandelier', { w: 2.5, h: 3 }), sm = T.one('chandelier', { w: 1.6, h: 1.85 }), sky = T.one('ceilpanel', { w: 4.4, d: 3.2 }); [14.9, 19.6, 24.1].forEach((y, j) => { [20, 26, 32].forEach((x, i) => T.hang((i + j) % 2 ? sky : ch, x, y)); for (const x of [14.45, 37.6]) T.hang(sm, x, y); });
    },
    // the Hall of Mirrors: two floors high, the garden windows on one side and the way to the casino on the other, the grand
    // stair along the back
    mirrors(T) {
      const M = 28; T.walls({ art: 'plain', h: 5.2 }); T.walls({ art: 'medal', z: 5.5, h: 5.1, tone: 'white' });
      T.carpet([M - 1.5, -1.3, M + 1.5, 7.5], 1, 0.24); T.put(T.one('center', { w: 1.5, h: 1.75 }), M, 2.6);
      const m9 = (w, h, n) => T.one('mirror', { w, h, key: 'hall' }, n);
      for (const s of [-1, 1]) {
        const wall = s < 0 ? 'w' : 'e', X = (x) => M + s * x; T.hang(T.one('chandelier', { w: 2.7, h: 3.2 }), X(6.7), 2.2);
        // (mirrors: between the front windows on both floors, on the side walls below and above)
        for (const [x, n] of [[2.2, 1], [6.4, 2]]) { T.at(m9(1.7, 4.4, n), 's', X(x), 0.32); T.at(m9(1.9, 4.2, n + 2), 's', X(x), 5.95); } T.at(m9(1.2, 4.4, 5), 's', X(11.02), 0.32); T.at(m9(2, 4.4, 6), wall, 0.5, 0.32); T.at(m9(1.3, 4.4, 7), wall, 5.05, 0.32); T.at(m9(1.8, 4.2, 8), wall, 0.3, 5.95); T.at(m9(1.8, 4.2, 9), wall, 5.9, 5.95); T.at(T.one('portrait', { w: 2, h: 2.9, colors: { seed: s < 0 ? 0 : 2 } }), wall, 3.1, 6.3);
        // (a carpet each side with a round seat on it; chairs in twos before the stair, clipped trees)
        const R = [X(9.9), X(4.9)].sort((a, b) => a - b); T.carpet([R[0], -0.2, R[1], 4.9], 1, 0.26); T.put(T.one('borne', { w: 2.3 }), X(7.2), 1.9);
        for (const e of [-0.95, 0.95]) T.put(T.one('armchair', {}, e > 0 ? 1 : 0), X(6.4) + e, 5.25, 's'); T.put(T.one('side'), X(6.4), 5.25); for (const x of [4.5, 8.6]) T.put(T.one('topiary', { w: 0.7, h: 2.1 }), X(x), 5.3);
        T.at(T.one('bench', { w: 1.4 }), 's', X(8.8), 0, 0.3); T.at(T.one('urn'), wall, 0.5, 0, 0.25);
      }
      T.drapes({ tone: 'blue' });
    },
    // the arcade behind it: mirrors between the ways to the casino, facing the hall's windows
    arcade(T) {
      T.walls({ art: 'plain', h: 5.3 }); for (const [x, n] of [[17.12, 1], [24.3, 2], [31.7, 3], [38.88, 4]]) { T.at(T.one('mirror', { w: 1.6, h: 4.4 }, n), 'n', x, 0.32); if (n % 3 !== 1) T.at(T.one('bench', { w: 1.5 }), 'n', x, 0, 0.21); else T.at(T.one('bench', { w: 1 }), 'n', n < 2 ? 17.3 : 38.4, 0, 0.21); }
      T.seat('w', 9.1, 1); for (const i of [-2, -1, 0, 1, 2]) T.hang(T.one('chandelier', { w: 1.4, h: 1.65 }), 28 + i * 4.6, 9.1); T.carpet([17.6, 8.3, 38.4, 9.8], 0, 0.22);
    },
    // the King's Chamber: a throne at the head of the big table, a smaller one by the door
    kings(T) {
      const chair = T.one('chair'); T.walls({ art: 'silk', h: 5.3 }); T.carpet([2.5, 22.2, 11.5, 25.6], 0);
      T.put(T.one('throne', { h: 1.95 }), 2.66, 24.3, 'e'); T.table(T.one('baccarat', { w: 2.7 }), 5.65, 24.3, 's', chair); T.table(T.one('blackjack'), 9.95, 23.05, 'n', chair, 1);
      T.at(T.one('portrait', { w: 1.9, h: 2.7, colors: { seed: 0 } }), 'w', 23.9, 2.1); T.sconces('w', [22.5, 25.3]); T.dressed('n', 8.9, 'portrait', 2); T.at(T.one('clock'), 'n', 11.3); T.at(T.one('mirror', { w: 1.7, h: 3.2 }), 'n', 5.1, 1); T.sconces('n', [3, 6.7]); T.at(T.one('champagne'), 'n', 2.75); T.at(T.one('portrait', { w: 1.7, h: 2.4, colors: { seed: 3 } }), 's', 5, 1.5); T.sconces('s', [3.4, 6.6, 9.2, 11.2]); T.sconces('e', [22.6]);
      for (const x of [4.9, 9.2]) T.hang(T.one('chandelier', { w: 1.7, h: 2 }), x, 23.9);
    },
    // the salon over the lounge: cards by the windows, a marble bar at the pantry's door, sofas behind
    salon(T) {
      const chair = T.one('chair'), bs = T.one('barstool'); T.walls({ art: 'medal', h: 5.3 }); T.drapes();
      T.carpet([40.7, 1, 50.6, 5.3], 1); [[43.1, 3.2], [47.9, 3.2]].forEach(([x, y], i) => T.table(T.one('poker', { w: 2.5 }, i), x, y, i ? 'n' : 's', chair, i));
      T.at(T.one('backbar', { w: 3.2, h: 3.1 }), 'n', 54); T.put(T.one('bar', { w: 3 }), 53.95, 3.85, 's'); [-1.3, -0.65, 0, 0.65, 1.2].forEach((u, i) => T.put(bs, 54 + u, 3.15, PI + ((i * 3) % 4 - 1.5) * 0.07));
      T.put(T.one('armchair'), 51.4, 0.95, 'e'); T.put(T.one('side'), 52.3, 0.95); T.put(T.one('armchair', {}, 1), 53.2, 0.95, 'w'); T.at(T.one('urn'), 's', 55.4); T.at(T.one('console'), 'w', 2.9); T.at(T.one('portrait', { w: 1.7, h: 2.3, colors: { seed: 1 } }), 'w', 2.9, 1.1); T.sconces('w', [1.5, 4.3]); T.at(T.one('mirror', { w: 1.5, h: 3 }), 's', 45.45, 0.9); T.at(T.one('console', { w: 1.3 }), 's', 45.45); T.at(T.one('mirror', { w: 1.5, h: 3 }), 's', 50.55, 0.9); T.at(T.one('clock'), 'n', 49.7); T.at(T.one('urn'), 's', 40.55); T.put(T.one('hightable'), 51.6, 2.6);
      for (const x of [43.1, 47.9, 53]) T.hang(T.one('chandelier', { w: 1.6, h: 1.85 }), x, 2.8);
    },
    salon2(T) {
      T.walls({ art: 'medal', h: 5.3 }); T.carpet([44.9, 6.1, 48.7, 7.7], 1, 0.2); const so = T.one('sofa', { w: 1.6 }); for (const x of [45.4, 47.7]) T.at(so, 'n', x); T.at(T.one('side'), 'n', 46.55); T.at(T.one('portrait', { w: 1.9, h: 2.6, colors: { seed: 3 } }), 'n', 46.55, 1.5); T.sconces('n', [45.1, 48.1]);
      T.at(T.one('bench', { w: 1 }), 'n', 41.35, 0); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 0 } }), 'w', 6.95, 1.4); T.at(T.one('portrait', { w: 1.3, h: 2, colors: { seed: 1 } }), 'n', 41.35, 1.4); T.at(T.one('mirror', { w: 1.3, h: 2.8 }), 'e', 6.9, 0.8); for (const x of [42.4, 46.8]) T.hang(T.one('chandelier', { w: 1.2, h: 1.4 }), x, 6.9);
    },
    // the hotel desk, its keys behind it, the porters' door beside it
    desk(T) {
      T.walls({ art: 'medal', h: 5.3 }); [[7.35, 0], [9.55, 1]].forEach(([y, i]) => T.put(T.one('players', { w: 2.15 }, i), 46.95, y, 'w')); T.at(T.one('keys', { w: 3.2, h: 2.7 }), 'e', 8.15); T.put(T.one('urn'), 46.95, 11.1); T.carpet([41, 6.6, 45.6, 13], 0, 0.24);
      T.put(T.one('center', { w: 1.4, h: 1.7 }), 43.3, 9.8); T.at(T.one('sofa', { w: 1.8 }), 'w', 11.75); T.at(T.one('portrait', { w: 1.7, h: 2.3, colors: { seed: 3 } }), 'w', 11.75, 1.4); T.sconces('w', [10.7, 13.4]); T.at(T.one('portrait', { w: 1.3, h: 2, colors: { seed: 1 } }), 'w', 7, 1.4); T.at(T.one('bench', { w: 1.2 }), 'w', 7);
      T.dressed('n', 44.3, 'mirror', 0, 1.3); T.at(T.one('clock'), 's', 45.1); T.at(T.one('portrait', { w: 1.7, h: 2.3, colors: { seed: 0 } }), 's', 47, 1.4); T.sconces('s', [40.7, 45.75, 48.3]); T.at(T.one('urn'), 'e', 12.7); T.sconces('e', [12.2, 13.3]); T.sconces('n', [48.3]);
      for (const y of [8, 11.8]) T.hang(T.one('chandelier', { w: 1.8, h: 2.1 }), 43.3, y);
    },
    // the lounge: sofas under the window, the concierge at a writing desk
    lounge(T) {
      T.walls({ art: 'medal', h: 5.3 }); T.drapes(); T.carpet([40.7, 0.3, 45.3, 2.1], 2, 0.2); for (const x of [41.35, 44.65]) T.put(T.one('sofa', { w: 1.8 }), x, 0.95, 'n'); T.put(T.one('center', { w: 1.2, h: 1.55 }), 43, 1.05);
      T.put(T.one('desk', { w: 1.4 }), 44.82, 4.88, 'w'); T.put(T.one('chair'), 45.47, 4.88, 'w'); T.at(T.one('portrait', { w: 1.3, h: 2, colors: { seed: 1 } }), 'e', 4.9, 1.5); T.at(T.one('clock'), 'w', 5.3); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 3 } }), 'w', 1.2, 1.5); T.at(T.one('mirror', { w: 1.4, h: 2.6 }), 'e', 1.2, 1.4); T.at(T.one('urn'), 'w', 4.6); T.sconces('n', [40.8, 45.2]); T.hang(T.one('chandelier', { w: 2, h: 2.3 }), 43, 3.1); T.carpet([41.3, 2.5, 44.7, 5.4], 2, 0.24);
    },
    // the ways to the elevators, on both floors, and the halls before them
    pass(T) { ways(T, 0); }, pass2(T) { ways(T, 2); },
    lobby(T) { T.walls({ art: 'medal', h: 5.3 }); T.carpet([42.6, 20, 54.6, 21.2], 1, 0.18); T.seat('n', 43.9, 2); T.dressed('n', 48.1); T.seat('n', 52.3, 0); T.sconces('n', [42.4, 45.5, 50.6, 53.9]); lifts(T); },
    lobby2(T) { T.walls({ art: 'medal', h: 5.3 }); T.carpet([42.6, 20, 54.6, 21.2], 1, 0.18); T.dressed('n', 48, 'portrait', 1); T.at(T.one('omen', { w: 1.5, h: 2.2, colors: { seed: 1 } }), 'n', 45.55, 1.2); T.at(T.one('omen', { w: 1.5, h: 2.2, colors: { seed: 3 } }), 'n', 50.45, 1.2); T.at(T.one('urn'), 'n', 55.3); T.at(T.one('urn'), 'n', 41.9, 0, 0.1); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 3 } }), 'w', 20.7, 1.3); T.sconces('n', [40.8, 54.2]); lifts(T); },
    // upstairs: the balcony over the hall and the casino, seats at its rails; the foyer of the theater; the cloakroom
    balcony(T) {
      T.walls({ art: 'medal', h: 5.3 }); T.carpet([17.4, 8.6, 38.6, 9.7], 1, 0.2); for (const x of [18.8, 22.2, 33.8, 37.2]) T.put(T.one('bench', { w: 1.4 }), x, 10.05, 's'); for (const x of [24.3, 31.7]) T.at(T.one('urn'), 'n', x); T.sconces('n', [16.7, 39.3], 2.1); T.sconces('s', [16.4, 39.6], 2.3);
      for (const i of [-2, -1, 0, 1, 2]) T.hang(T.one('chandelier', { w: 1.3, h: 1.5 }), 28 + i * 4.6, 9.1);
    },
    foyer(T) {
      T.walls({ art: 'silk', h: 5.3 }); T.carpet([40.9, 8.7, 47.2, 13.1], 1, 0.24); T.put(T.one('borne', { w: 2.2 }), 44.2, 10.9); [[9.05, 0], [12.35, 1]].forEach(([y, i]) => T.at(T.one('omen', { w: 1.2, h: 1.9, colors: { seed: i } }), 'e', y, 2.1)); T.at(T.one('sofa', { w: 1.6 }), 'e', 10.8); T.at(T.one('omen', { w: 1.5, h: 2.4, colors: { seed: 2 } }), 'e', 10.8, 1.4); T.at(T.one('gauge'), 'e', 12.35); T.at(T.one('urn'), 'e', 9.05); T.dressed('n', 44.1); T.at(T.one('omen', { w: 1.9, h: 2.8, colors: { seed: 3 } }), 'w', 12, 1.2); T.at(T.one('bench', { w: 1.4 }), 'w', 12); T.at(T.one('topiary', { w: 0.7, h: 2 }), 's', 41.4); T.at(T.one('podium'), 's', 46.2, 0, 0.5); T.at(T.one('mirror', { w: 1.6, h: 3 }), 's', 46.2, 0.6); T.sconces('s', [40.7, 42, 45, 47.4]); T.sconces('w', [10.7, 13.4]);
      for (const [x, y] of [[42.2, 10.9], [46.2, 10.9]]) T.hang(T.one('chandelier', { w: 1.6, h: 1.85 }), x, y);
    },
    cloak(T) {
      const rack = (x, i) => T.at(T.one('hangrack', { fam: 'hangrack', w: 1.6, slots: { look: ['brass'], metal: ['brass'], goods: [i % 2 ? 'mens' : 'womens'] } }, i), 'n', x); T.walls({ art: 'plain', h: 5.3 }); T.put(T.one('players', { w: 3.2 }), 47.35, 15.35, 's'); T.put(T.one('urn'), 49.4, 15.35); [46.5, 48.3, 50.05].forEach(rack); T.at(T.one('mirror', { w: 1.2, h: 2.6 }), 'w', 14.55, 0.7); T.sconces('w', [15.9, 16.9]); T.at(T.one('portrait', { w: 1.6, h: 2.2, colors: { seed: 2 } }), 'e', 15.6, 1.5); T.at(T.one('portrait', { w: 1.5, h: 2, colors: { seed: 1 } }), 's', 49.2, 1.4); T.sconces('n', [47.2, 49.2], 2.4);
      for (const x of [46.9, 49.6]) T.hang(T.one('chandelier', { w: 1.1, h: 1.3 }), x, 15.4);
    },
    // the restrooms: stalls down one side (the men's with urinals), marble basins under a gilt mirror by the door
    women(T) { rest(T, false); }, men(T) { rest(T, true); }, women2(T) { rest(T, false, 1); }, men2(T) { rest(T, true, 1); }, women0(T) { rest(T, false, 2); }, men0(T) { rest(T, true, 2); },
    // ---- where they eat, what they watch, and the kitchens ---------------------------------------------------------------
    // The Little Peasant: a cake counter got up as a cottage, tea tables, and the queen's farm in a corner of it, very clean.
    // (three ways of laying a tea table, one chair, one tree: what is repeated is drawn once)
    cafe(T) {
      const seat = T.one('chair'), hay = T.one('hay', { w: 0.95 }), tea = [0, 1, 2].map((n) => T.one('tea', { w: 0.86 }, n)), tree = T.one('topiary', { w: 0.7, h: 2 }); T.walls({ art: 'medal', h: 5.3 }); T.drapes(); let n = 0; const at = (x, y, k) => { T.round(tea[n % 3], x, y, seat, k, PI / 4 + ((n % 3) - 1) * 0.12, 0.42); n++; };
      // (one way through the middle, from the terrace doors to the hall; the counter's back is to the pantry's door)
      T.carpet([0.9, 2.55, 15.1, 3.85], 2, 0.24); for (const x of [3.1, 6.4, 9.7, 13]) at(x, 1.5, 4); for (const x of [2.15, 4.95, 7.75, 10.55, 13.35]) at(x, 4.95, 4); at(8.2, 8.25, 3);
      T.put(T.one('cottage', { w: 4.6, d: 1.6 }), 12.5, 8.5, 's'); T.put(tree, 15.45, 0.65); T.put(tree, 0.6, 0.65); T.put(tree, 0.55, 4.05); T.put(T.one('champagne'), 15.3, 9.5);
      // (the farm)
      T.floor([0.1, 6.95, 4.95, 10.4], 'floor.carpet.0', 0x5f8a48); const fence = T.one('fence', { w: 2.1 }); T.put(T.one('fence', { w: 1.3 }), 1.13, 7, 's'); T.put(fence, 3.93, 7, 's'); T.put(T.one('fence', { w: 1.6 }), 4.9, 7.95, 'e'); T.put(T.one('mill', { w: 1.6, h: 2.6 }), 3.95, 9.75, 's'); T.put(T.one('coop', { w: 1.5 }), 2.2, 9.95, 's'); T.put(T.one('trough', { w: 1.3 }), 0.55, 9.6, 'e'); T.put(T.one('pails', { w: 1 }), 0.62, 8.3, 'e');
      const sheep = T.one('sheep'); T.put(sheep, 4, 8.2, 0.4); T.put(sheep, 15.4, 7.2, 0.2); T.round(tea[1], 2.2, 8.05, hay, 2, 0, 0.36);
      T.at(T.one('portrait', { w: 1.9, h: 2.7, colors: { seed: 3 } }), 'n', 2, 2.35); T.at(T.one('clock'), 'n', 7.35); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 1 } }), 'n', 9, 1.5); T.at(T.one('mirror', { w: 1.5, h: 3 }), 'e', 5.7, 1.5); T.at(T.one('portrait', { w: 1.6, h: 2.2, colors: { seed: 2 } }), 'e', 9, 1.5); T.at(T.one('portrait', { w: 1.6, h: 2.2, colors: { seed: 2 } }), 'w', 4.7, 2.2); for (const [x, i] of [[5.4, 0], [10.5, 2]]) T.at(T.one('portrait', { w: 1.9, h: 2.7, colors: { seed: i } }), 's', x, 1.4); T.sconces('n', [8, 10.1]); T.sconces('e', [1.5, 4.7, 6.7]); T.sconces('w', [5.7]);
      const ch = T.one('chandelier', { w: 1.5, h: 1.75 }); for (const [x, y] of [[3.9, 3.2], [8, 3.2], [12.1, 3.2], [3.2, 8], [8.2, 7.6]]) T.hang(ch, x, y);
    },
    // its pantry: cups, cold things and the washing of them; from here the counter is filled from behind
    pantry(T) {
      const k = T.kit; k('station', 'coffee', 's', 3.5, { w: 1.8 }); k('', 'coppers', 's', 3.5, { fam: 'feastfix', w: 2 }, 1.8); k('kitchen', 'worktable', 's', 7.75, { w: 2, d: 0.7 }); k('kitchen', 'overshelf', 's', 7.75, { w: 1.8 }, 1.5); T.work(7.75, 10.97, 'n', 4, 1.4); k('kitchen', 'reachin', 's', 10.1, { w: 1.6 }); k('kitchen', 'icemaker', 's', 11.45, { w: 0.7 });
      k('kitchen', 'handsink', 'n', 2.4); k('kitchen', 'dishtable', 'n', 3.7, { w: 1.8 }); k('stock', 'bin', 'n', 5.1); k('station', 'bus', 'n', 7.75, { w: 1.2 }); k('kitchen', 'sink3', 'n', 9.45, { w: 1.9 }); k('rack', 'wire', 'n', 11.1, { w: 1.2, d: 0.5 }); k('utility', 'extinguisher', 'w', 13); k('', 'coppers', 'n', 9.45, { fam: 'feastfix', w: 1.8, key: 'b' }, 1.6);
    },
    // the house's glass and silver; what is eaten dry
    closet(T) {
      const k = T.kit; k('rack', 'wire', 'w', 14.95, { w: 1.6, d: 0.45 }); k('rack', 'wire', 'e', 14.95, { w: 1.6, d: 0.45 }); k('', 'domerack', 'n', 6.4, { fam: 'feastfix', w: 1.4, h: 1.8 });
    },
    store(T) {
      const k = T.kit; for (const [i, y] of [15.05, 17].entries()) { k('rack', 'wire', 'w', y, { w: 1.8, d: 0.55 }); k('rack', 'wire', 'e', y, { w: 1.8, d: 0.55 }); void i; } k('stock', 'cartons', 's', 3.24, { w: 1, d: 0.6, h: 1.2 }); k('stock', 'crates', 's', 4.1, { w: 0.6, d: 0.4, h: 1 }); k('stock', 'cartons', 'w', 18.5, { w: 0.8, d: 0.5, h: 0.9, key: 'b' }); k('stock', 'handtruck', 'e', 18.6); k('utility', 'extinguisher', 'n', 4.7);
    },
    // Rien: a great deal of room for the plates, and nothing to eat on them
    rien(T) {
      const seat = T.one('chair'), tiny = [0, 1].map((n) => T.one('tiny', { w: 0.94 }, n)), dolly = T.one('trolley'); T.walls({ art: 'silk', h: 5.3 }); T.drapes(); T.carpet([47.5, 2.6, 54.9, 3.8], 3, 0.24); [[48.5, 1.52], [51.1, 1.4], [53.7, 1.52], [48.3, 4.6], [53.6, 4.55]].forEach(([x, y], n) => T.feast(tiny[n % 2], x, y, 's', seat, n));
      T.put(T.one('relic', { h: 1.65 }), 51.1, 3.2); T.put(dolly, 49.8, 0.75, 'n'); T.put(dolly, 52.4, 0.75, 'n'); T.put(T.one('podium'), 46.95, 5.25, 's'); T.at(T.one('niche', { w: 1.4, h: 2.7 }), 'n', 49.65);
      const blank = (w, h, n) => T.one('blank', { w, h }, n); T.at(blank(1.7, 2.6, 0), 'n', 53.6, 1.3); T.at(blank(1.3, 2, 4), 'n', 47.5, 1.3); T.at(blank(1.7, 2.6, 1), 's', 50.6, 1.3); T.at(blank(1.7, 2.6, 2), 'e', 4.6, 1.3); T.at(blank(1.5, 2.3, 3), 'w', 1.3, 1.3); T.sconces('n', [46.5, 48.5, 52.1, 55.3]); T.sconces('s', [55.3]); T.sconces('w', [5.2]);
      const ch = T.one('chandelier', { w: 1.6, h: 1.85 }); for (const x of [48.8, 53.4]) T.hang(ch, x, 2.9);
    },
    // where its plates are laid out, one crumb to each
    rpantry(T) {
      const k = T.kit; k('', 'domerack', 'w', 6.9, { fam: 'feastfix', w: 1.7, h: 1.8 }); k('kitchen', 'worktable', 's', 52.55, { w: 1.7, d: 0.66 }); T.work(52.55, 6.24, 'n', 3, 1.3); k('kitchen', 'overshelf', 's', 52.55, { w: 1.6 }, 1.5); k('kitchen', 'sink3', 's', 54.25, { w: 1.6, d: 0.66 }); k('', 'coppers', 's', 54.25, { fam: 'feastfix', w: 1.6 }, 1.7); k('rack', 'wire', 'n', 52.75, { w: 1.6, d: 0.38 }); k('utility', 'extinguisher', 'n', 50.2);
    },
    // Let Them Eat: four long tables, a throne under a canopy at the head of one, and a palace made of cake by the door
    banquet(T) {
      const seat = T.one('chair'), G = [0, 1].map((n) => T.one('feast', { w: 4.2, d: 1.2 }, n)); T.walls({ art: 'trophy', h: 5.3 }); T.drapes(); T.carpet([1, 0.8, 13.5, 5.95], 0, 0.34); [2.45, 5.75, 9.05, 12.35].forEach((x, n) => T.feast(G[n % 2], x, 3.42, 'e', seat, n));
      T.put(T.one('throne', { w: 0.9, d: 0.84, h: 1.95 }), 5.75, 0.87, 'n'); T.at(T.one('drape', { w: 1.75, h: 4.6, tone: 'crimson', key: 'throne' }), 's', 5.75, 0.3, 0.1);
      // (the buffet, its back to the kitchen: filled from behind; one line before it)
      T.put(T.one('buffet', { w: 3.6, d: 1.25 }), 3.95, 7.75, 's'); T.put(T.one('cakes', { w: 2.4 }), 7.05, 7.6, 's'); T.put(T.one('buffet', { w: 3.6, d: 1.25 }, 1), 10.15, 7.75, 's'); T.put(T.one('ropes', { w: 1.5 }), 1.4, 7.6, 's'); T.put(T.one('ropes', { w: 1.5 }), 12.95, 9.45, 'e'); T.carpet([2.1, 6.1, 12, 7.1], 1, 0.2);
      T.put(T.one('cakepalace', { w: 1.95, d: 1.25, h: 2.4 }), 14.6, 6.55, 's'); T.put(T.one('fountain'), 15.1, 4.1); T.put(T.one('champagne'), 15.1, 2.2); T.put(T.one('topiary', { w: 0.7, h: 2.1 }), 15.3, 0.75); T.put(T.one('trolley'), 8.6, 9.98, 's');
      const pic = (w, i) => T.one('portrait', { w, h: w * 1.4, colors: { seed: i } }); T.at(pic(1.9, 0), 'n', 2, 1.4); T.at(pic(1.4, 1), 'n', 5.5, 1.8); T.at(pic(1.6, 2), 'n', 12.4, 1.5); T.at(T.one('clock'), 'n', 14.4); T.at(pic(1.9, 3), 'e', 5.2, 1.6); T.at(pic(1.9, 1), 'e', 1.9, 1.6); T.at(pic(1.9, 0), 's', 10.5, 1.4); T.at(pic(1.7, 2), 'w', 4.85, 1.6); T.sconces('e', [3.6, 6.8]); T.sconces('n', [3.2, 8.7, 9.7, 13.6, 15.3]); T.sconces('w', [9.2]);
      const ch = T.one('chandelier', { w: 1.8, h: 2.1 }), sky = T.one('ceilpanel', { w: 3.4, d: 2.4 }); [4.1, 7.4, 10.7].forEach((x, i) => { T.hang(i === 1 ? sky : ch, x, 3.3); T.hang(i === 1 ? ch : sky, x, 8.2); });
    },
    // the banquet kitchen: out by one door, back by the other to the wash; the cold store behind it
    bkitchen(T) {
      const k = T.kit; k('kitchen', 'worktable', 's', 6.1, { w: 2.1, d: 0.7 }); k('kitchen', 'worktable', 's', 8.4, { w: 2.1, d: 0.7 }); T.work(6.1, 10.97, 'n', 2, 1.3); T.work(8.6, 10.97, 'n', 7, 1.3); k('', 'coppers', 's', 5.7, { fam: 'feastfix', w: 1.4 }, 2.4); k('', 'coppers', 's', 9.1, { fam: 'feastfix', w: 1.4 }, 1.8); k('kitchen', 'icemaker', 's', 2.75, { w: 0.7 }); k('kitchen', 'reachin', 'e', 12, { w: 1.3, d: 0.76 });
      let x = 7.1; for (const [f, kind, w] of [['kitchen', 'range', 1.5], ['kitchen', 'convection', 1], ['kitchen', 'charbroiler', 0.9], ['equipment', 'fryer', 0.5], ['kitchen', 'stockpot', 0.6]]) { k(f, kind, 'n', x + w / 2, { w }); x += w + 0.03; } for (const u of [7.95, 10]) k('equipment', 'hood', 'n', u, { w: 2, d: 1 });
      k('kitchen', 'handsink', 'n', 4.2); k('station', 'bus', 'n', 5.15, { w: 1.1 }); k('utility', 'extinguisher', 'w', 13); k('', 'coppers', 'n', 5, { fam: 'feastfix', w: 1.6, key: 'b' }, 1.7);
    },
    // the wash: dirty in by the door, clean at the far end
    dishes(T) {
      const k = T.kit; k('station', 'bus', 'w', 14.75, { w: 1.3 }); k('kitchen', 'dishtable', 'w', 16.35, { w: 1.8 }); k('kitchen', 'dishmachine', 'w', 17.65); k('kitchen', 'dishtable', 'w', 18.75, { w: 1.4, key: 'b' }); k('kitchen', 'handsink', 'e', 14.4); k('kitchen', 'sink3', 'e', 15.95, { w: 2.2 }); k('rack', 'wire', 'e', 18.05, { w: 1.6, d: 0.5 }); k('kitchen', 'rackdolly', 'n', 3.4); k('kitchen', 'rackdolly', 'n', 4.1, {}, 0); k('', 'coppers', 'e', 15.95, { fam: 'feastfix', w: 2 }, 1.6); k('', 'coppers', 'w', 16.35, { fam: 'feastfix', w: 1.8, key: 'b' }, 2);
    },
    cold(T) {
      const k = T.kit; k('rack', 'wire', 'w', 15.1, { w: 1.8, d: 0.55, key: 'cold' }); k('rack', 'wire', 'e', 15.1, { w: 1.8, d: 0.55, key: 'cold' }); k('kitchen', 'panrack', 'n', 6.08); k('kitchen', 'panrack', 'n', 6.68);
    },
    // behind the salon's bar: its bottles, its ice, its glasses; and the landing before it
    bar(T) {
      const k = T.kit; k('kitchen', 'worktable', 's', 49.15, { w: 1.9, d: 0.7 }); k('kitchen', 'overshelf', 's', 49.15, { w: 1.8 }, 1.5); T.work(49.15, 8.47, 'n', 10, 1.3); k('kitchen', 'sink3', 'w', 10.45, { w: 2.2 }); k('kitchen', 'icemaker', 'w', 12.05, { w: 0.76 }); k('kitchen', 'handsink', 'w', 12.8); for (const x of [49.5, 51.4]) k('rack', 'wire', 'n', x, { w: 1.8, d: 0.5 }); k('stock', 'crates', 'n', 52.75, { w: 0.6, d: 0.4, h: 1.2 }); k('kitchen', 'reachin', 'e', 9.5, { w: 1.9 }); k('station', 'coffee', 'e', 11.7, { w: 2 }); k('', 'coppers', 'e', 11.7, { fam: 'feastfix', w: 1.8 }, 1.8); k('', 'coppers', 'w', 10.45, { fam: 'feastfix', w: 2 }, 1.6);
      T.put(T.one('worktable', { fam: 'kitchen', w: 1.9, d: 0.8 }), 50.55, 11, 'e'); T.work(50.55, 11, 'e', 6, 1.4); k('utility', 'extinguisher', 's', 52.5);
    },
    landing(T) {
      const k = T.kit, cart = T.one('trolley'); k('', 'domerack', 'w', 6.9, { fam: 'feastfix', w: 1.7, h: 1.8 }); T.at(cart, 's', 52.4, 0, 0.012); T.at(cart, 's', 53.6, 0, 0.012); k('rack', 'wire', 'n', 52.85, { w: 1.7, d: 0.4 }); k('utility', 'extinguisher', 's', 55.2); k('', 'coppers', 's', 53, { fam: 'feastfix', w: 2 }, 1.8);
    },
    // the kitchen of the house: washing by the way in, cooking along the back under the hoods, pastry under the window
    kitchen(T) {
      const k = T.kit, P = (kind, x, y, f, o = {}, n = 0) => T.put(T.one(kind, Object.assign({ fam: 'kitchen' }, o), n), x, y, f); k('kitchen', 'dishtable', 's', 1.05, { w: 1.7 }); k('kitchen', 'dishmachine', 's', 2.28); k('kitchen', 'sink3', 's', 3.45, { w: 1.6 }); k('', 'coppers', 's', 2.6, { fam: 'feastfix', w: 2.4 }, 2); k('kitchen', 'handsink', 's', 6.1); k('kitchen', 'reachin', 's', 7.5, { w: 2 }); k('kitchen', 'reachin', 's', 9.6, { w: 2 }); k('kitchen', 'icemaker', 's', 11.1, { w: 0.74 });
      let x = 1.15; for (const [f, kind, w] of [['equipment', 'deck-oven', 1.5], ['kitchen', 'convection', 1], ['kitchen', 'range', 1.5], ['kitchen', 'range', 1.5], ['kitchen', 'charbroiler', 0.9], ['equipment', 'fryer', 0.5], ['equipment', 'fryer', 0.5], ['kitchen', 'stockpot', 0.9], ['kitchen', 'stockpot', 0.9]]) { k(f, kind, 'n', x + w / 2, { w }); x += w + 0.03; } for (const u of [2.7, 5.75, 8.8]) k('equipment', 'hood', 'n', u, { w: 3, d: 1.2 });
      for (const u of [3.3, 5.75, 8.2]) { P('worktable', u, 30.25, 's', { w: 2.4, d: 0.76 }); P('worktable', u, 31.02, 'n', { w: 2.4, d: 0.76 }); } [[2.8, 's', 2], [5, 's', 7], [7, 's', 12], [8.7, 's', 4], [3.3, 'n', 9], [5.6, 'n', 1], [8, 'n', 5]].forEach(([u, f, n]) => T.work(u, f === 's' ? 30.25 : 31.02, f, n, 1.1));
      k('kitchen', 'worktable', 'w', 30.2, { w: 2, d: 0.76 }); k('kitchen', 'mixer', 'w', 31.6); T.work(0.55, 30.2, 'e', 3, 1.2); k('kitchen', 'panrack', 'w', 32.3); k('kitchen', 'worktable', 'e', 30.1, { w: 2, d: 0.76 }); k('kitchen', 'prepfridge', 'e', 32, { w: 1.7 }); T.work(11.45, 30.1, 'w', 8, 1.2); k('', 'coppers', 'e', 30.1, { fam: 'feastfix', w: 2, key: 'b' }, 1.7); k('', 'coppers', 'e', 32, { fam: 'feastfix', w: 1.8, key: 'c' }, 1.7); k('utility', 'extinguisher', 'e', 33.4); T.put(T.one('coppers', { w: 2.4 }), 5.75, 30.63, 's', 2.3, { hung: true });
    },
    // Après Moi, in the Queen's Theater: a small house of blue and gold; on the stage the flood, and a party going on in it
    theater(T) {
      const up = 0.18, zS = 0.9, row = [0, 1].map((n) => T.one('stalls', { w: 4.55, d: 0.66 }, n)); T.walls({ art: 'trophy', h: 5.3 });
      for (let i = 0; i < 5; i++) for (const [j, x] of [44.9, 51.1].entries()) T.put(row[(i + j) % 2], x, r3(27.65 - 0.9 * i - 0.5), 'n', r3(up * i)); T.put(T.one('desk', { fam: 'bandstage', w: 1.3, d: 0.78 }), 48, 23.65, 'n', r3(up * 4));
      // (the stage: arch, footlights, waves in rows, the tank, clouds on ropes, the storm behind; the storm's other half waits behind the curtains)
      T.put(T.one('arch', { w: 12, h: 4.24, d: 0.62 }), 48, 29.97, 's', zS); for (const x of [45.4, 48, 50.6]) T.put(T.one('foot', { w: 2.4 }), x, 29.46, 's', zS); T.put(T.one('flood', { w: 5, d: 2, h: 2.1, slots: { level: ['knee'] } }), 48, 32.2, 's', zS); T.put(T.one('backcloth', { w: 9.4, h: 3.9 }), 48, 33.72, 's', zS); const wave = T.one('waves', { w: 4.2 }); for (const x of [45.2, 50.8]) T.put(wave, x, 33.42, 's', zS);
      for (const [x, y, w] of [[45.4, 31.1, 2.2], [48.6, 32.6, 2.2], [51, 31.4, 2.2]]) { const c = T.one('cloud', { w }); T.put(c, x, y, 's', r3(T.H - c.h), { hung: true }); } for (const x of [44, 48, 52]) { const b = T.one('bar', { fam: 'partylight', w: 1.8, slots: { gel: ['white'], gel2: ['white'] } }); T.put(b, x, 28.3, 'n', r3(T.H - b.h), { hung: true }); }
      const cur = (w, x, y, z) => T.put(T.one('drape', { w, h: r3(T.H - 0.12 - z), slots: { art: ['plain'] }, key: 'cur' + z }), x, y, 's', z); cur(1.7, 41.1, 29.95, 0.04); cur(1.7, 54.9, 31.75, zS); T.put(T.one('gauge'), 55.4, 28.1);
      for (const [s, u, i] of [['w', 24, 0], ['w', 27, 1], ['e', 24, 2], ['e', 27, 3]]) T.at(T.one('omen', { w: 1.9, h: 2.6 }, i), s, u, 1.5); for (const s of ['w', 'e']) T.sconces(s, [22.5, 25.5, 28.6], 2.1); T.sconces('s', [41.6, 45.4, 50.6, 54.4]); T.dressed('s', 48, 'mirror', 0);
      const ch = T.one('chandelier', { w: 1.6, h: 1.85 }), sm = T.one('chandelier', { w: 1.1, h: 1.28 }); for (const x of [44.9, 51.1]) T.hang(ch, x, 26); T.hang(ch, 48, 27.4); for (const x of [40.85, 55.15]) T.hang(sm, x, 25.4); T.carpet([42, 21.95, 54, 22.95], 1, 0.14); T.carpet([41.6, 27.75, 54.4, 28.6], 1, 0.14);
    },
    // behind the scenes: the next storm, and the clothes to drown in
    stage(T) {
      T.at(T.one('backcloth', { w: 6.4, h: 3.6 }), 's', 36.4, 0.4, 0.05); const wave = T.one('waves', { w: 4.2 }); T.put(wave, 35.6, 28.75, 'n'); T.put(wave, 35.3, 29.25, 'n');
      // (three lines of costumes; where they dress and paint their faces)
      [[34.2, 31, 0], [36.9, 31, 1], [34.2, 32.1, 2]].forEach(([x, y, i]) => T.put(T.one('gowns', { w: 2.1, tone: ['crimson', 'blue', 'green'][i] }), x, y, i === 1 ? 'n' : 's')); const seat = T.one('chair'); for (const [s, u] of [['w', 29.1], ['w', 30.9], ['w', 32.7], ['n', 33.1], ['n', 34.85]]) { T.at(T.one('desk', { w: 1.45 }), s, u, 0, 0.02); T.at(T.one('mirror', { w: 1.1, h: 2 }), s, u, 1.0, 0.012); if (s === 'n') T.put(seat, u, 32.85, 'n'); else T.put(seat, 29.55, u, 'w'); }
      T.put(T.one('throne'), 39.4, 32.4, 'w'); T.put(T.one('sheep'), 37.2, 33.2, 1.2); T.at(T.one('wire', { fam: 'rack', w: 1.6, d: 0.5 }), 'n', 38.95, 0, 0.02); T.put(T.one('gauge'), 32, 33.55); T.at(T.one('trunk', { fam: 'casegoods' }), 's', 29.8, 0, 0.02); T.at(T.one('omen', { w: 1.4, h: 1.9 }), 's', 29.4, 1.3, 0.012); T.at(T.one('extinguisher', { fam: 'utility' }), 's', 32.1, 0, 0.012); T.at(T.one('gowns', { w: 1.4, tone: 'white' }), 'n', 30, 0, 0.05);
    },
    // ---- behind the scenes -----------------------------------------------------------------------------------------------
    // the cage: a clerk at each window, chips along the front wall, the way to the vault clear
    cage(T) {
      const { k, p, cam } = T.staff(); for (const y of [22.93, 24.57]) k('backfix', 'bars', 'w', y, { w: 1.62, h: 1.18 }, 1.1); for (const [i, y] of [22.6, 23.75, 24.9].entries()) { p('backfix', 'till', 40.42, y + 0.26, 'e', { w: 0.42, d: 0.46 }, 0, 1.1); p('casinofix', 'notes', 40.33, y - 0.3, 'e', {}, 0, 1.1); p('office', 'taskchair', 41.1, [22.75, 23.75, 24.52][i], 'w'); }
      for (const [i, x] of [41.9, 43.75].entries()) k('casinofix', 'chipbank', 's', x, { w: 1.8 }, 0, i); k('copier', 'copier', 's', 45.5); k('policefix', 'notice', 's', 45.6, { w: 1.6 }, 1.4); k('casinofix', 'chipbank', 'e', 23, { w: 1.6 }, 0, 1); p('casinofix', 'chipcab', 43.5, 23.55, 's', { w: 1.5 }); p('casinofix', 'chipcab', 43.5, 24.05, 'n', { w: 1.5 }, 1);
      k('office', 'desk', 'n', 43.3, { w: 1.6 }); p('office', 'taskchair', 43.3, 24.84, 'n'); k('policefix', 'video', 'n', 43.5, { w: 2.4 }, 1.5); k('office', 'safe', 'n', 44.6, { w: 0.5, h: 0.75 }); k('office', 'safe', 'n', 45.2, { w: 0.5, h: 0.75 }); k('utility', 'extinguisher', 'n', 46.6); k('office', 'board', 'n', 45.6, { w: 1.1 }, 1.4); cam(41.6, 23.8); cam(45.6, 24.2);
    },
    // the vault: a fence of steel with its gate standing open, the money behind it
    vault(T) {
      const { k, p, cam } = T.staff(); for (const y of [22.56, 25.24]) p('squadfix', 'cage', 50.3, y, 'w', { w: 1.16, h: 2.6 }); k('office', 'desk', 's', 48.1, { w: 1.5 }); p('office', 'taskchair', 48.1, 22.95, 's'); k('office', 'board', 's', 48.1, { w: 1.2 }, 1.4); k('utility', 'extinguisher', 's', 49.6); for (const [i, x] of [48.35, 49.5].entries()) p('casinofix', 'dropcart', x, 25.52, 's', { w: 1.08, d: 0.6 }, i); k('policefix', 'notice', 'n', 48.8, { w: 1.8 }, 1.6);
      for (const s of ['s', 'n']) for (const [i, x] of [51.1, 52.32, 53.54].entries()) k('vault', 'shelf', s, x, { w: 1.2, h: 2.1, d: 0.5 }, 0, i); for (const s of ['s', 'n']) k('navyfix', 'safecab', s, 54.8, { w: 1.2, d: 0.68 }); k('vault', 'deposit', 'e', 23.9, { w: 2, d: 0.5, h: 2.2 });
      p('vault', 'table', 53, 23.9, 's', { w: 1.5, d: 0.76, h: 0.92 }); for (const u of [-0.45, 0.4]) p('casinofix', 'notes', 53 + u, 23.9, 's', {}, 0, 0.92); p('casinofix', 'dropcart', 51.4, 23.9, 'e', { w: 1.08, d: 0.6 }); cam(48.6, 24); cam(53, 23.9);
    },
    // the one way to the count: through the arch, past the lockers where pockets are left behind
    trap(T) { const { k, p, cam } = T.staff(); p('dockfix', 'archway', 43.75, 27.3, 'e', { w: 1.08 }); k('lockers', 'clothes', 'n', 42.95, { w: 1.5 }); k('lockfix', 'bench', 'n', 44.55, { w: 1.4 }); k('cellfix', 'mirror', 'n', 44.55, { w: 1.4 }, 1.2); k('squadfix', 'charger', 's', 43.1, { w: 1.2 }, 0.95); k('policefix', 'notice', 's', 44.55, { w: 1.3 }, 1.1); k('utility', 'extinguisher', 's', 42.3); cam(43, 27.4); },
    // the carts, the boxes off the tables on them; over them who has which, and when
    carts(T) { const { k, p, cam } = T.staff(); for (const [i, y] of [29.3, 30.05, 30.8, 31.55, 32.3, 33.05].entries()) p('casinofix', 'dropcart', 42.74, y, 's', { w: 1.2, d: 0.6 }, i % 3); k('rack', 'wire', 'n', 44.5, { w: 1.5, d: 0.5 }); k('rack', 'wire', 'e', 29.6, { w: 1.2, d: 0.5 }); k('squadfix', 'charger', 'w', 33.0, { w: 1.4 }, 1.7); k('policefix', 'notice', 'w', 29.76, { w: 1.6 }, 1.6); k('policefix', 'case', 'w', 31.42, { w: 1.6 }, 1.6, 1); k('policefix', 'notice', 'e', 32.6, { w: 1.4 }, 1.1, 1); k('utility', 'extinguisher', 'n', 43.55); cam(43.8, 31.2); },
    // the count: tables one can see through, an eye over each, one door from outside and one from the carts
    count(T) {
      const { k, p, cam } = T.staff(); let n = 0; for (const y of [28.65, 31.5]) for (const x of [48.75, 52.65]) { p('casinofix', 'counttable', x, y, 's', { w: 2.4, d: 1.05 }, n % 2, 0, 'table' + n); p('casinofix', 'notes', x + 0.98, y - 0.22, 's', {}, 0, 0.92, 'table' + n); for (const u of [-0.55, 0.5]) p('office', 'taskchair', x + u, y - 0.86, 'n'); cam(x, y - 0.3); n++; }
      for (const [i, x] of [47.1, 48.95].entries()) k('casinofix', 'chipbank', 's', x, { w: 1.8 }, 0, i); for (const [i, x] of [50.6, 51.82, 53.04].entries()) k('vault', 'shelf', 's', x, { w: 1.2, h: 2.1, d: 0.5 }, 0, i); k('navyfix', 'safecab', 's', 54.7, { w: 1.9 });
      for (const x of [47.3, 49.75, 52.2]) { k('kitchen', 'worktable', 'n', x, { w: 2.4, d: 0.7 }); for (const u of [-0.8, 0, 0.8]) p('casinofix', 'notes', x + u, 33.53, 's', {}, u ? 0 : 1, 0.9); k('office', 'board', 'n', x, { w: 1.2 }, 1.4); } k('copier', 'copier', 'n', 54.1);
      k('policefix', 'video', 'e', 28.4, { w: 3 }, 1.3); k('kitchen', 'worktable', 'e', 28.4, { w: 2.4, d: 0.7 }); k('vault', 'deposit', 'e', 31.05, { w: 2.1, d: 0.5, h: 2.2 }); k('vault', 'deposit', 'e', 32.75, { w: 1.2, d: 0.5, h: 2.2, key: 'b' }); k('policefix', 'notice', 'w', 29.3, { w: 1.8 }, 1.1); k('floorkit', 'trashcan', 'w', 29.3); k('utility', 'extinguisher', 'w', 32); k('office', 'timeclock', 'w', 32.8, {}, 1.2);
    },
    // security: who watches, who writes it down, and a small room to be asked questions in
    security(T) {
      const { k, p, cam } = T.staff(); k('policefix', 'video', 'n', 36.3, { w: 3.4 }, 1.4); p('navyfix', 'watchrow', 36.2, 32.55, 'n', { w: 2.4 }); p('policefix', 'desk', 34.15, 30.75, 's', { w: 1.5 }); k('policefix', 'radio', 'w', 32.95, { w: 1.5 }); k('policefix', 'seats', 's', 34.15, { w: 2 }); k('policefix', 'notice', 's', 34.15, { w: 2 }, 1.1); k('squadfix', 'charger', 'w', 29.2, { w: 1.4 }, 0.95); k('policefix', 'honor', 'w', 31, { w: 1.8 }, 1.4); k('squadfix', 'locker', 'e', 32.5, { w: 2.5 }); p('policefix', 'files', 37.35, 30.55, 'w', { w: 1.1 });
      p('cellfix', 'interview', 38.68, 29.95, 's', { w: 1.5, d: 2 }); k('cellfix', 'mirror', 'e', 29.7, { w: 1.8 }, 1.2); k('utility', 'extinguisher', 's', 39.3); cam(35, 29.4); cam(38.9, 30.7);
    },
    // where the staff eat: hot food by the door, three tables; behind the wall their lockers and showers
    dining(T) {
      const { k, p } = T.staff(); k('cafefix', 'drinks', 's', 22.2, { w: 2 }); k('cafefix', 'hot', 's', 26.7, { w: 3.2 }); [22.2, 24.8, 27.4].forEach((x) => p('cafefix', 'four', x, 31.3, 's', { w: 1.76, d: 1.76 })); k('vending', 'drinks', 'n', 24.25, { w: 0.95 }); k('vending', 'snacks', 'n', 25.22, { w: 0.9 }); p('cafefix', 'drop', 28.82, 33.15, 'w', { w: 1.35 }); k('walldecor', 'tv', 'w', 31.3, { w: 1.4 }, 1.7); k('policefix', 'notice', 'w', 29.6, { w: 1.4 }, 1.1); k('policefix', 'notice', 'w', 33, { w: 1.4 }, 1.1, 1); k('floorkit', 'trashcan', 'n', 28.1); p('policefix', 'notice', 29.17, 31.6, 'w', { w: 1.6 }, 2, 1.1); k('floorkit', 'watercooler', 's', 24.9);
      for (const x of [29.96, 31.1, 32.24]) k('lockfix', 'shower', 's', x, { w: 1.12, d: 1.2 }); for (const y of [30.15, 31.66, 33.12]) k('lockers', 'clothes', 'e', y, { w: 1.48, d: 0.46 }); for (const y of [31.6, 33.1]) p('lockers', 'clothes', 29.565, y, 'e', { w: 1.48, d: 0.46 }); p('lockfix', 'bench', 31.15, 31.7, 'e', { w: 1.6, d: 0.42 }); k('lockfix', 'vanity', 'n', 31.1, { w: 2.2 });
    },
    // the dock: in by the roll door, a way straight through to the hall
    dock(T) {
      const { k, p, cam } = T.staff(); k('rack', 'pallet', 'w', 31.35, { w: 3.6, d: 1.1, h: 4.3 }); k('office', 'desk', 's', 13.45, { w: 1.4 }); p('office', 'taskchair', 13.55, 29.15, 's'); k('office', 'board', 's', 13.4, { w: 1.2 }, 1.3); for (const y of [28.95, 30.58]) k('rack', 'boltless', 'e', y, { w: 1.6, d: 0.6 }); p('stock', 'pallet', 17.92, 33.3, 'e', { w: 1.12, d: 1.02, h: 1.3 }); p('stock', 'pallet', 17.92, 32.1, 'e', { w: 1.1, d: 1.02, h: 1.1 }, 1); k('utility', 'extinguisher', 's', 17.3); k('utility', 'broomrack', 's', 16.75, { w: 0.7 }); k('stock', 'handtruck', 'n', 12.6); k('policefix', 'notice', 'w', 29, { w: 1.1 }, 1.6); cam(15.3, 30.4);
    },
    exit1(T) { const { k, cam } = T.staff(); k('office', 'timeclock', 'w', 29.3, { w: 0.9 }, 1.2); k('policefix', 'notice', 'w', 30.9, { w: 1.8 }, 1.1); k('lockfix', 'bench', 'w', 30.9, { w: 1.8, d: 0.4 }); k('policefix', 'notice', 'w', 32.7, { w: 1.3 }, 1.1, 1); for (const [i, y] of [29.7, 31.05].entries()) k('lockers', 'coin', 'e', y, { w: 1.3, d: 0.5 }, 0, i); k('floorkit', 'watercooler', 'e', 32); k('wallkit', 'hooks', 'e', 32.8, { w: 1 }, 0); k('utility', 'extinguisher', 'w', 33.6); cam(19.8, 31); },
    exit2(T) { const { k, cam } = T.staff(); k('dockfix', 'bagscan', 'e', 30.33, { w: 2.6, d: 0.86 }); k('office', 'timeclock', 'w', 29.3, { w: 0.9 }, 1.2); k('policefix', 'notice', 'w', 30.9, { w: 1.8 }, 1.1); k('policefix', 'notice', 'w', 33, { w: 1.4 }, 1.1, 1); k('floorkit', 'watercooler', 'w', 32); k('lockers', 'coin', 'e', 32.3, { w: 1.2, d: 0.5 }); k('policefix', 'notice', 'e', 30.4, { w: 1.6 }, 1.6, 2); k('utility', 'extinguisher', 'e', 28.8); cam(40.8, 31); },
    // the staff's own ways: lockers, boards, and the bells of the rooms upstairs, all along the walls
    strip(T) { const { k, cam } = T.staff(); T.along('w', [[14.6, 'N'], [19.5, 'N'], [24.3, 'N']]); T.along('e', [[14.2, 'L'], [17, 'B'], [22.9, 'L'], [24.7, 'W']]); k('backfix', 'bells', 'e', 17, { w: 2.2 }, 2.45); k('utility', 'extinguisher', 'e', 18.7); cam(1.2, 16); cam(1.2, 24); },
    strip2(T) { const { k, cam } = T.staff(); T.along('w', [[14.6, 'N'], [19.5, 'B'], [24.3, 'N']]); T.along('e', [[14.8, 'L'], [17.4, 'N'], [23.4, 'L'], [25.4, 'E']]); k('backfix', 'bells', 'e', 17.4, { w: 2.2 }, 2.45); cam(1.2, 16); cam(1.2, 24); },
    land(T) { const { k, cam } = T.staff(); T.along('n', [[4.32, 'L'], [6.4, 'N'], [9.6, 'N'], [11.3, 'W']]); T.along('s', [[4.8, 'E']]); k('backfix', 'bells', 'n', 6.2, { w: 2.2 }, 2.45); cam(6.4, 20.7); },
    land2(T) { const { k, cam } = T.staff(); T.along('n', [[4.32, 'L'], [5.9, 'T'], [8.5, 'N'], [10.65, 'L']]); T.along('s', [[4.8, 'E']]); k('backfix', 'bells', 'n', 8.9, { w: 2.2 }, 2.45); cam(6.4, 20.7); },
    hall(T) {
      const { k, cam } = T.staff(); T.along('s', [[4.32, 'L'], [7, 'N'], [9.6, 'L'], [12.2, 'W'], [14.8, 'L'], [18, 'B'], [21.2, 'L'], [24.4, 'N'], [27.6, 'L'], [32.9, 'B'], [36, 'L'], [38.8, 'N']]); T.along('n', [[3.2, 'P'], [7.6, 'N'], [9.6, 'E'], [12, 'N'], [17.5, 'T'], [22, 'N'], [26.4, 'N'], [28.4, 'E'], [30.4, 'N'], [33.6, 'N'], [38, 'N']]); for (const x of [12, 30.4]) k('backfix', 'bells', 'n', x, { w: 2.2 }, 2.45); for (const x of [7, 21, 35]) cam(x, 27);
    },
    hall2(T) {
      const { k, cam } = T.staff(); T.along('s', [[3.6, 'N'], [6.8, 'L'], [9.8, 'N'], [12.2, 'E'], [14.6, 'L'], [17.8, 'N'], [21, 'B'], [24.2, 'N'], [27, 'L'], [30.2, 'N'], [32.4, 'P'], [35, 'N'], [38, 'L']]); T.along('n', [[3.15, 'N'], [8, 'N'], [10.4, 'E'], [14.6, 'N'], [17.6, 'T'], [19.8, 'N'], [25, 'N'], [28.2, 'N'], [33.6, 'N'], [36.8, 'N'], [39, 'E']]); for (const x of [14.6, 33.6]) k('backfix', 'bells', 'n', x, { w: 2.2 }, 2.45); for (const x of [7, 21, 35]) cam(x, 27);
    },
    clean(T) { T.closet(); }, clean2(T) { T.closet(); },
    // the bags of those who come too early or stay too long
    luggage(T) {
      const { k, p } = T.staff(), b = (s, u, w, n) => k('backfix', 'bagrack', s, u, { w, d: 0.54, h: 2.1 }, 0, n); b('w', 15.85, 2.4, 0); b('n', 47.15, 2.2, 1); b('n', 49.35, 2.1, 2); b('e', 15.75, 1.8, 0); p('backfix', 'baggage', 48.6, 14.22, 'n', { w: 1.5, d: 0.55, h: 1.1 }); k('policefix', 'notice', 's', 48.6, { w: 1.6 }, 1.4); p('backfix', 'bellcart', 48.6, 15.35, 's', { w: 1.2, d: 0.62 }); k('utility', 'extinguisher', 's', 45.75);
    },
    // whoever runs it: a palace of their own, and the files
    office(T) {
      T.walls({ art: 'silk', h: 5.1 }); T.carpet([49.9, 9.4, 52.9, 13], 0, 0.24); T.put(T.one('desk', { w: 1.6 }), 51.65, 11.4, 'w'); T.put(T.one('throne', { h: 1.9 }), 52.5, 11.4, 'w'); for (const y of [10.95, 11.9]) T.put(T.one('chair'), 50.65, y, 'e'); T.at(T.one('portrait', { w: 1.9, h: 2.7, colors: { seed: 3 } }), 'e', 11.4, 2.05); T.sconces('e', [10.1, 12.7]); T.at(T.one('files', { fam: 'policefix', w: 1.6, slots: { look: ['burgundy'], finish: ['painted'] } }), 'e', 9); T.at(T.one('champagne', { w: 0.9 }), 'n', 52.5); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 0 } }), 'n', 52.1, 1.6); T.at(T.one('clock'), 's', 49.6); T.at(T.one('portrait', { w: 1.4, h: 2, colors: { seed: 1 } }), 'w', 9.1, 1.4); T.at(T.one('portrait', { w: 1.5, h: 2.1, colors: { seed: 2 } }), 'w', 12.7, 1.4); T.at(T.one('safe', { fam: 'office', w: 0.5, h: 0.75 }), 's', 52); T.at(T.one('mirror', { w: 1, h: 2.2 }), 's', 51.98, 1.1);
    },
    // sheets on one side, uniforms on the other
    linen(T) {
      const { k, p } = T.staff(); for (const [i, y] of [22.6, 23.9, 25.2].entries()) { k('wardfix', 'linen', 'w', y, { w: 1.25 }, 0, i % 2); k('hangrack', 'hangrack', 'e', y, { w: 1.25, slots: { goods: ['mens'] } }, 0, i % 2); } for (const x of [3.65, 5.5]) k('rack', 'wire', 'n', x, { w: 1.8, d: 0.5, slots: { goods: ['boxes'] } }); for (const x of [6.95, 7.75]) k('lockfix', 'towels', 'n', x, { w: 0.75 }); for (const x of [8.95, 10.45]) k('hangrack', 'hangrack', 'n', x, { w: 1.4, slots: { goods: ['womens'] } }); p('foldtable', 'foldtable', 4.75, 23.75, 's', { w: 2.2 }); for (const x of [3.3, 4.1]) k('utility', 'cart', 's', x, { w: 0.62, d: 0.9, slots: { cart: ['utility'] } }); for (const y of [23.55, 24.15]) p('hangrack', 'hangrack', 9.2, y, y < 24 ? 's' : 'n', { w: 1.6, slots: { goods: ['mens'] } }); k('policefix', 'notice', 's', 9.6, { w: 2 }, 1.1); k('utility', 'extinguisher', 's', 5.6); k('wallkit', 'mirror', 's', 11.2, { w: 0.9 }, 0.7);
    },
    // the wash of seven floors and two dining rooms
    laundry(T) {
      const { k, p } = T.staff(); for (let i = 0; i < 7; i++) k('laundry', 'front', 'n', 0.62 + i * 0.72, { w: 0.69, h: 0.96 }); for (let i = 0; i < 5; i++) k('laundry', 'dryer', 'e', 29.05 + i * 0.82, { w: 0.79 }); k('kitchen', 'sink3', 'n', 7.15, { w: 1.9 }); for (const x of [3.4, 5.75]) p('foldtable', 'foldtable', x, 31.1, 's', { w: 2.2, d: 0.9 }); k('pressing', 'press', 'w', 29, { w: 1.2 }); k('homeserve', 'baskets', 'w', 31.6, { w: 1.4 }); for (const x of [2.4, 3.25]) k('laundry', 'cart', 's', x, { w: 0.8 }); k('wardfix', 'linen', 's', 6.6, { w: 1.2 }); k('wardfix', 'linen', 's', 7.85, { w: 1.2 }, 0, 1); k('policefix', 'notice', 'n', 4.85, { w: 1.6 }, 1.4); k('utility', 'extinguisher', 's', 1.55); k('stock', 'cartons', 'n', 9.1, { w: 0.9, d: 0.6, h: 1.1 });
    },
    // the eyes: two rows of desks before a wall of pictures
    cameras(T) {
      const { k, p } = T.staff(); for (const z of [0.95, 2.35]) for (const [i, y] of [29.55, 32.35].entries()) k('policefix', 'video', 'e', y, { w: 2.75, h: 1.3 }, z, i + (z > 1 ? 2 : 0)); for (const x of [13.05, 15.8]) for (const y of [30.35, 32.56]) p('navyfix', 'watchrow', x, y, 'e', { w: 2.2 }, y > 31 ? 1 : 0); k('serverfix', 'racks', 'w', 32.1, { w: 3.2, d: 0.96 }); k('serverfix', 'cooler', 'w', 29.2, { w: 1.3 }); for (const [i, x] of [13.9, 16.2].entries()) k('policefix', 'notice', 's', x, { w: 2 }, 1.1, i); k('office', 'board', 'n', 14.35, { w: 1.2 }, 1.4); k('floorkit', 'watercooler', 's', 17.6); k('utility', 'extinguisher', 's', 18.1);
    },
    // the wardrobe: court dress for the whole staff, the mending and pressing of it, and where the players paint their faces
    wardrobe(T) {
      const { k, p } = T.staff(); for (const x of [24.15, 25.75, 27.35]) { k('showfront', 'vanity', 's', x, { w: 1.5 }); p('lockfix', 'stool', x, 29.08, 's'); } [[23.4, 30.5, 'crimson'], [23.4, 31.18, 'blue'], [25.8, 30.5, 'green'], [25.8, 31.18, 'white']].forEach(([x, y, c], i) => T.put(T.one('gowns', { w: 2.1, tone: c }), x, y, i % 2 ? 'n' : 's')); for (const y of [30.52, 31.14]) p('hangrack', 'hangrack', 21.1, y, y > 31 ? 'n' : 's', { w: 1.5, slots: { goods: ['mens'] } }); for (const y of [29.2, 30.75, 32.3]) k('hangrack', 'hangrack', 'w', y, { w: 1.45, slots: { goods: ['womens'] } });
      for (const x of [22.65, 24.2]) { k('craftbench', 'craftbench', 'n', x, { w: 1.45, slots: { work: ['sewing'] } }); p('office', 'taskchair', x, 32.72, 'n'); } k('partsdrawers', 'partsdrawers', 'n', 27.4, { w: 1.4, d: 0.4 }); k('pressing', 'press', 'e', 30.3, { w: 1.2 }); k('pressing', 'spotter', 'e', 31.6, { w: 1.2 }); k('pressing', 'form', 'e', 32.6, { w: 0.6 }); k('spools', 'spools', 's', 20.1, { w: 1.6 }); k('wallkit', 'mirror', 'n', 19.6, { w: 0.9 }, 0.7); k('utility', 'extinguisher', 's', 21.15);
    },
    // ---- the cellar ------------------------------------------------------------------------------------------------------
    // The Last Drop: where the other side drinks. A counter piled up out of the palace's own furniture, long plank tables, a
    // press at work in the corner, papers on every wall; on a low stage, clean and never used, the machine
    drop(T) {
      const { r, arch } = T.cellar(), stool = r('caskstool'), bar = r('candlebarrel'), bench = r('plankbench', { w: 2.4 }), sheets = (w, n) => r('sheets', { w, h: 1.3 }, n);
      T.at(r('dresser', { w: 2.4, h: 2.3 }), 'n', 25.5, 0, 0.012); T.at(r('dresser', { w: 2.4, h: 2.3 }, 1), 'n', 28.05, 0, 0.012); T.put(r('barricade', { w: 3.6 }), 27.1, 17.3, 's'); T.put(r('tun', { w: 1.3, d: 1.2 }), 29.8, 17.4, 's'); for (let i = 0; i < 5; i++) T.put(stool, 25.7 + i * 0.7, 16.42, i * 0.7);
      for (const [x, y, f, n] of [[31.95, 13.3, 'e', 0], [31.95, 9.9, 'e', 1], [26.4, 10.05, 's', 2]]) { const G = 'table ' + n; T.put(r('planktable', { w: 2.5 }, n), x, y, f, 0, { group: G }); for (const s of [-0.68, 0.68]) T.put(bench, f === 'e' ? x + s : x, f === 'e' ? y : y + s, f, 0, { group: G }); }
      for (const [x, y, t, n = 3] of [[25.45, 12.3, 0.4], [38.4, 15.2, 1.1], [35.3, 17.6, 0.2], [37.8, 9.76, 1.9, 2], [32.2, 16.4, 0.5]]) T.round(bar, x, y, stool, n, t, 0.36);
      T.put(r('scaffold', { w: 2.8, d: 3, h: 3.3 }), 38.15, 12.6, 'w'); T.put(r('press', { w: 1.3, d: 1.8, h: 2.05 }), 38.7, 18, 'w');
      for (const x of [29.4, 34.6]) for (const y of [11.6, 15.3]) { T.put(r('pillar', { w: 0.7, h: 2.6 }), x, y, 's'); T.hang(r('ribs', { w: 3, d: 3.6, h: 1.08 }), x, y); }
      T.at(sheets(2.4, 8), 'e', 10.15, 1.2); T.at(sheets(0.9, 6), 'n', 29.85, 1.2); T.at(sheets(0.9, 7), 'w', 12.75, 1.2); arch('s', [[26.15, 3.5], [30, 3.8], [34, 3.8], [38, 3.6]], [sheets(2.4, 0), 'flags', sheets(2.4, 1), 'flags']); arch('w', [[10.35, 3.6], [16.9, 3.6]], ['flags', sheets(2.2, 2)]); arch('e', [[13.9, 3.6], [17.45, 3.2]], [sheets(2.4, 3), sheets(2.2, 4)]); arch('n', [[35.1, 3.4], [38.15, 2.7]], [sheets(2.2, 5), 'flags']);
    },
    // the way there: blind arches, a bench in some, the first papers
    vaults(T) {
      const { r, arch } = T.cellar(), sheets = (n) => r('sheets', { w: 1.8, h: 1.2 }, n); arch('s', [[25.95, 3.2], [29.2, 3], [34.7, 2.7], [37.45, 2.6]], [sheets(0), 'flags', sheets(1), 'flags']); arch('n', [[25.9, 3.3], [29.3, 3.2], [33.4, 3.8]], ['flags', sheets(2), sheets(3)]); T.at(r('sheets', { w: 0.9, h: 1.2 }, 4), 'n', 38.33, 1.2); for (const s of ['s', 'n']) T.at(r('sheets', { w: 0.9, h: 0.9 }, 5), s, 39.24, 2.06);
      const b = r('plankbench', { w: 1.8, d: 0.3 }); for (const [s, u] of [['s', 25.95], ['s', 34.7], ['n', 29.3], ['n', 33.4]]) T.at(b, s, u, 0, 0.03).group = 'table arch' + s + u;
    },
    lobby0(T) { T.walls({ art: 'medal', h: 3.6 }); T.carpet([42.6, 20, 54.6, 21.2], 1, 0.18); T.dressed('n', 48, 'portrait', 2); T.seat('n', 43.9, 3); T.seat('n', 52.3, 1); T.sconces('n', [42.4, 45.4, 50.8, 53.9]); T.sconces('s', [42.95, 45.4, 48.1, 51]); for (const x of [43.6, 48.1, 52.6]) T.hang(T.one('chandelier', { w: 0.9, h: 1.05 }), x, 20.65); },
    // where one gets in: a striped tent on gilt masts, the first carriage under it, its two horses in front
    boarding(T) {
      const { g, team } = T.ride9(), y = 24.05; T.walls({ art: 'medal', h: 3.6 }); T.floor([33.6, 23.3, 39.9, 24.8], 'floor.sealed-concrete.0', 0xb89c70); T.put(g('track', { w: 5, d: 1.16 }), 36.2, y, 's'); team(37.4, y, 's'); T.hang(g('canopy', { w: 4.4, d: 2.4, h: 0.92 }), 37, y).group = 'table tent'; for (const x of [35, 38.95]) for (const v of [23, 25.1]) T.put(g('mast', { w: 0.26, h: 2.79 }), x, v, 's', 0, { group: 'table tent' });
      T.at(T.one('portrait', { w: 1.6, h: 1.9, colors: { seed: 2 } }), 'e', 24.05, 1.2); T.sconces('e', [22.8, 25.1]); T.at(T.one('portrait', { w: 1.5, h: 2, colors: { seed: 1 } }), 'n', 36.3, 1.15); T.sconces('n', [34.4, 35.1, 37.5]); T.sconces('s', [34.6, 38.3]);
    },
    // the ride: west through a painted forest, round past a village, back by the fields, the palace burning small behind; at the
    // end a barrier over the road, the guard's hut, and the coin his face was known from
    ride(T) {
      const { g, team } = T.ride9(), flat = (scene, w, n = 0) => g('flats', { w, d: 0.46, h: 2.6, slots: { scene: [scene] } }, n), y1 = 24.05, y2 = 28.05; T.walls({ art: 'plain', h: 3.6 }); T.floor([22.1, 21.9, 33.4, 30.5], 'floor.carpet.0', 0x55753c); T.floor([24.05, 23.35, 33.4, 24.75], 'floor.sealed-concrete.0', 0xb89c70); T.floor([24.05, 24.75, 25.45, 28.75], 'floor.sealed-concrete.0', 0xb89c70); T.floor([25.45, 27.35, 33.4, 28.75], 'floor.sealed-concrete.0', 0xb89c70); T.floor([22.4, 21.9, 23.5, 24.75], 'floor.sealed-concrete.0', 0xb89c70);
      for (const x of [27.5, 31.2]) T.put(g('track', { w: 3.6, d: 1.16 }), x, y1, 's'); T.put(g('track', { w: 3.4, d: 1.16 }), 24.75, 26.05, 'e'); T.put(g('track', { w: 5, d: 1.16 }), 28.1, y2, 's'); team(27.4, y2, 'n');
      for (const [i, x] of [25.3, 28.35, 31.4].entries()) T.at(flat('forest', 2.95, i), 's', x, 0, 0.1); T.at(flat('village', 2.6, 0), 'w', 25.9, 0, 0.1); T.at(flat('village', 2.6, 1), 'w', 28.6, 0, 0.1); for (const [i, x] of [24.1, 27.1, 30.1].entries()) T.at(flat('fields', 2.9, i), 'n', x, 0, 0.1);
      T.put(flat('palace', 3.1, 0), 27.7, 25.68, 's'); T.put(flat('palace', 3.1, 1), 30.85, 25.68, 's'); T.put(flat('fields', 3.1, 3), 27.7, 26.17, 'n'); T.put(flat('village', 3.1, 3), 30.85, 26.17, 'n');
      T.put(g('barrier', { w: 2.4 }), 31, 27.66, 'w'); T.put(g('hut', { w: 1.16, d: 1.1, h: 2.66 }), 32.6, 29.85, 's'); T.put(g('coin', { w: 1.12, d: 0.56, h: 1.8 }), 32.95, 26.6, 'w');
    },
    // the only way out: crowns, fans, toy carriages, snow in glass
    gifts(T) {
      const { g } = T.ride9(), wall = (goods, w, n = 0) => g('giftwall', { w, d: 0.42, h: 2.35, slots: { goods: [goods] } }, n); T.walls({ art: 'plain', h: 3.6 }); T.carpet([34.6, 27.4, 38.1, 29.7], 1, 0.2); [['crowns', 34.7], ['globes', 36.7], ['carriages', 38.7]].forEach(([k, x], i) => T.at(wall(k, 1.9, i), 'n', x)); T.at(wall('fans', 1.9, 3), 's', 36.1);
      T.put(g('gifttable', { w: 1.2, h: 1.45, slots: { goods: ['crowns'] } }), 36.2, 28.5, 's'); T.put(g('gifttill', { w: 1.6, d: 0.64, h: 1.36 }), 38.75, 28.55, 'w'); T.at(g('fanwall', { w: 1.4, d: 0.06, h: 1.4 }), 'e', 28.55, 1.1); T.at(g('fanwall', { w: 1.2, d: 0.06, h: 1.4, key: 'b' }), 's', 34.4, 1.1); T.sconces('e', [27.62, 29.48]); T.sconces('w', [27.1, 29.7]); T.at(T.one('bench', { w: 1 }), 's', 34.4);
      for (const x of [35.2, 38.3]) T.hang(T.one('chandelier', { w: 0.9, h: 1.05 }), x, 28.5);
    },
    'c-hall'(T) { const { k, cam } = T.staff(); T.along('s', [[4.7, 'E'], [12.5, 'P'], [16.2, 'L'], [18.7, 'B'], [20.9, 'N']]); T.along('n', [[3.4, 'L'], [5.45, 'T'], [9.4, 'N'], [11.7, 'W'], [13.6, 'N'], [18.3, 'N'], [20.5, 'P']]); k('backfix', 'bells', 'n', 9.4, { w: 2.2 }, 2.45); cam(4.6, 20.7); cam(17, 20.7); },
    'c-side'(T) { const { cam } = T.staff(); T.along('w', [[10.5, 'L'], [12.8, 'N'], [14.8, 'N'], [18.4, 'N']]); T.along('e', [[9.3, 'N'], [11.6, 'B'], [15.9, 'N'], [17.6, 'W'], [18.25, 'E']]); cam(23, 14); },
    'c-front'(T) { const { k, cam } = T.staff(); T.along('s', [[24, 'N'], [27, 'L'], [30, 'B'], [33, 'N'], [36, 'L'], [39, 'N'], [42, 'B'], [45, 'L'], [48, 'N'], [51, 'L'], [54.4, 'N']]); T.along('n', [[25.4, 'N'], [27.4, 'E'], [30, 'N'], [33, 'P'], [36, 'N'], [39, 'N'], [42, 'N'], [45, 'N'], [48, 'N'], [50.6, 'W'], [52.4, 'T']]); k('backfix', 'bells', 'n', 30, { w: 2.2 }, 2.45); for (const x of [28, 38, 50]) cam(x, 7); },
    // what the bars upstairs run on: the cold room for the kegs, wine, gas, ice
    kegs(T) {
      const { k, p, cam } = T.staff(); k('cellar', 'cooler', 'w', 15.1, { w: 2.2, d: 2.1, h: 2.4 }); k('kitchen', 'icemaker', 'w', 17.05); k('cellar', 'co2', 'w', 18, { w: 0.8 }); for (const [i, x] of [15.6, 17.5].entries()) k('cellar', 'kegs', 's', x, { w: 1.7 }, 0, i); for (const [i, x] of [19.4, 21].entries()) k('rack', 'wire', 's', x, { w: 1.5, d: 0.5 }, 0, i); for (const [i, x] of [15.9, 18, 20.1].entries()) k('winerack', 'rack', 'n', x, { w: 2, h: 2.2 }, 0, i); k('utility', 'extinguisher', 'n', 21.5); k('policefix', 'notice', 's', 16.55, { w: 1.8 }, 1.45, 1); k('policefix', 'notice', 'e', 14.9, { w: 1.4 }, 1.2);
      for (const [i, x] of [17.2, 18.4, 19.6].entries()) p('winebarrel', 'barrel', x, 16.6, 's', {}, i); k('stock', 'handtruck', 'e', 18.2); cam(19, 15.3);
    },
    machines(T) { const { k } = T.staff(); k('plantfix', 'pumps', 'e', 15.2, { w: 1.8 }); k('plantfix', 'switch', 's', 6.1, { w: 0.9 }); k('utility', 'extinguisher', 'n', 5.6); k('utility', 'panel', 'n', 6.3, { w: 0.45, h: 1 }, 0.9); },
    clean0(T) { T.closet(); },
    power(T) { const { k } = T.staff(); k('plantfix', 'switch', 'w', 15.5, { w: 3 }); k('plantfix', 'switch', 'w', 18.2, { w: 2.2, key: 'b' }, 0, 1); for (const y of [16.6, 17.8]) k('utility', 'panel', 'e', y, { w: 0.45, h: 1.1 }, 0.8); k('policefix', 'notice', 's', 3.9, { w: 1.4 }, 1.2); k('utility', 'extinguisher', 'e', 19); },
    plant(T) {
      const { k, p } = T.staff(); for (const [i, x] of [3.1, 4.9].entries()) k('plantfix', 'boiler', 'n', x, { w: 1.45, d: 2.2 }, 0, i); k('plantfix', 'heater', 'n', 6.8, { w: 1.6 }); k('plantfix', 'airbox', 'n', 10, { w: 3.4, d: 1.3 }); k('plantfix', 'pumps', 'w', 23.4, { w: 1.9 }); k('plantfix', 'sprink', 's', 4.6, { w: 1.4 }); k('plantfix', 'sump', 'e', 24.2); k('office', 'desk', 's', 9.6, { w: 1.4 }); p('office', 'taskchair', 9.6, 22.95, 's'); k('office', 'board', 's', 9.6, { w: 1.2 }, 1.3); k('utility', 'panel', 'e', 25.6, { w: 0.45, h: 1.1 }, 0.8); k('policefix', 'notice', 'e', 22.8, { w: 1.4 }, 1.3); k('utility', 'extinguisher', 's', 11.2);
      p('garagemachine', 'compressor', 7.6, 25, 'w', { w: 1.2 }); k('utility', 'ladder', 'w', 25);
    },
    // what broke upstairs, what comes out at Christmas
    shop(T) {
      const { k, p, cam } = T.staff(); for (const [i, x] of [14.05, 16.45].entries()) k('plantfix', 'shop', 'n', x, { w: 2.3 }, 0, i); k('lowerfix', 'sheeted', 'n', 18.9, { w: 2 }); k('lowerfix', 'sheeted', 'n', 21, { w: 1.6, key: 'b' }, 0, 1); for (const [i, y] of [22.95, 24.7, 26.45].entries()) k('rack', 'boltless', 'w', y, { w: 1.7, d: 0.55, slots: { goods: ['boxes'] } }, 0, i); k('lowerfix', 'chairs', 'e', 23.2, { w: 1.9 }); k('lowerfix', 'trunks', 'e', 25.4, { w: 1.8 }); k('rack', 'boltless', 's', 19, { w: 1.7, d: 0.55, slots: { goods: ['crates'] } }, 0, 3); k('office', 'board', 's', 13.5, { w: 1.2 }, 1.3); k('stock', 'cartons', 's', 13.5, { w: 1 }); k('utility', 'extinguisher', 's', 17.2);
      p('kitchen', 'worktable', 17, 24.9, 's', { w: 2.2, d: 0.8 }); p('casinofix', 'bank', 19.6, 24.6, 's', { w: 1.4, h: 1.9 }); cam(17, 24);
    },
    // ---- the hotel: one floor of rooms, the penthouses, the staff who look after them --------------------------------------
    'g-hall2'(T) { T.gallery(); }, 'g-hall'(T) { T.gallery(); }, 'p-hall'(T) { T.gallery(2); },
    // the room everyone is given: a bed with a canopy, a desk under a mirror, a wardrobe by the door, the bath behind it; the
    // deeper ones, at the front, have two chairs at the window
    'g-front'(T) { for (let i = 0; i < 6; i++) T.guest(T.bay(true, 2 + i, 6, 2, i % 2 === 0), i, true); T.drapes(); },
    'g-back'(T) { for (let i = 0; i < 11; i++) T.guest(T.bay(false, i, 11, 0, i % 2 === 0), i + 6, false); T.drapes(); },
    'g-suite'(T) {
      T.drapes({}, 0); T.in('sconce', 's', 42.02, 1.6); { const p = T.one('portrait', { w: 1.1, h: 1.6, colors: { seed: 6 } }); T.put(p, 41.15, 16.9 - 0.012 - p.d / 2, 's', 1.1, { hung: true }); } T.in('sconce', 's', 39.05, 1.6); T.in('portrait', 'e', 14.6, 1.15, { w: 1.5, h: 1.6, colors: { seed: 4 } }); for (const y of [16.65, 18.95]) T.in('sconce', 'w', y, 1.7); T.carpet([38.9, 13.1, 42.1, 16.1], 1, 0.18); T.at(T.one('sofa', { w: 2 }), 'w', 14.6, 0, 0.02); T.put(T.one('side'), 40.15, 14.6); for (const [i, y] of [13.98, 15.22].entries()) T.put(T.one('armchair', {}, i), 41.85, y, 'w'); T.at(T.one('portrait', { w: 1.8, h: 1.5, colors: { seed: 1 } }), 'w', 14.6, 1.25, 0.012); for (const y of [13.35, 15.85]) T.in('sconce', 'w', y, 1.7); T.at(T.one('console', { w: 1.2 }), 'e', 16.25, 0, 0.012); T.in('mirror', 'e', 16.25, 0.96, { w: 1, h: 2 });
      T.at(T.one('urn'), 'w', 12.3, 0, 0.02); T.at(T.one('console', { w: 1.2 }), 'w', 17.75, 0, 0.012); T.in('portrait', 'w', 17.75, 1.1, { w: 1.2, h: 1.6, colors: { seed: 3 } }); T.hang(T.one('chandelier', { w: 0.9, h: 1 }), 40.3, 14.6);
      const b = (kind, fam, s, u, o = {}, z = 0) => T.at(T.one(kind, Object.assign({ fam }, o)), s, u, z, 0.012); b('stall', 'hometub', 'e', 17.55, { w: 0.92, d: 0.92 }); b('hightank', 'homewc', 'e', 18.6); b('pedestal', 'homesink', 'n', 41.1, { w: 0.6 }); b('medlights', 'bathgoods', 'n', 41.1).hung = true; b('towelbar', 'bathgoods', 'n', 41.95, { w: 0.55 }).hung = true;
    },
    'g-dress'(T) {
      T.drapes({}, 0.4); T.carpet([43.6, 12.2, 50, 13.4], 1, 0.16); T.vanity(46.9, 's'); T.at(T.one('three', { fam: 'homewardrobe', w: 1.5, slots: { finish: ['painted'], face: ['lip'], pull: ['knob'] }, colors: { wood: 0xefe7d4, pull: 0xc9a14a } }), 'n', 44.7, 0, 0.012); T.at(T.one('urn'), 's', 50.5, 0, 0.02); T.in('sconce', 'n', 43.2, 2.02); T.in('sconce', 's', 43.05, 2.02); T.in('sconce', 'e', 12.7, 2.02); T.hang(T.one('chandelier', { w: 0.75, h: 0.85 }), 47, 13.1);
    },
    'g-bed'(T) {
      T.carpet([46.7, 14.4, 49.6, 16.9], 1, 0.2); T.at(T.one('bed', { w: 2, d: 2.2, h: 2.6 }), 'n', 48.15, 0, 0.02); for (const x of [46.75, 49.55]) { T.at(T.one('side', { w: 0.52 }), 'n', x, 0, 0.04); T.in('sconce', 'n', x, 1.35); } T.at(T.one('console', { w: 1.4 }), 'w', 15.6, 0, 0.012); T.in('mirror', 'w', 15.6, 0.96, { w: 1.1, h: 2 }); for (const s of ['w', 'e']) T.in('sconce', s, 14.45, 2.02); T.in('sconce', 'w', 16.75, 1.6); T.in('sconce', 'e', 16.75, 1.6); for (const x of [45.95, 50.4]) T.in('sconce', 'n', x, 1.6); T.put(T.one('armchair'), 50.35, 15.55, 'w'); T.in('portrait', 'e', 15.55, 1, { w: 1.4, h: 1.8, colors: { seed: 2 } }); T.hang(T.one('chandelier', { w: 0.75, h: 0.85 }), 48.15, 14.55);
    },
    'g-maid'(T) { T.maids(); }, 'g-linen'(T) { T.sheets(); }, 'g-carts'(T) { T.carts(); }, 'p-maid'(T) { T.maids(); }, 'p-linen'(T) { T.sheets(); }, 'p-carts'(T) { T.carts(); },
    'p-front'(T) { for (let i = 0; i < 2; i++) T.pent(2 + i * 3, 2, 6, true, i); T.drapes(); }, 'p-back'(T) { for (let i = 0; i < 3; i++) T.pent(i * 3, 0, 9, false, i + 2); T.drapes(); },
    // for the penthouses' guests: a bar, a table of cards
    'p-club'(T) {
      T.walls({ art: 'silk', h: 2.98 }); T.drapes(); T.carpet([46.9, 22.4, 50.6, 27], 0, 0.24); T.at(T.one('backbar', { w: 2.6, h: 2.8 }), 'w', 24.8); T.put(T.one('bar', { w: 2.4 }), 44.75, 24.8, 'e'); const bs = T.one('barstool'); for (const [i, y] of [23.9, 24.8, 25.7].entries()) T.put(bs, 45.5, y, -PI / 2 + ((i * 3) % 4 - 1.5) * 0.07);
      T.table(T.one('poker', { w: 2.4 }), 48.6, 24.2, 's', T.one('chair')); T.put(T.one('armchair'), 47.5, 26.8, 'e'); T.put(T.one('armchair', {}, 1), 49.7, 26.8, 'w'); T.put(T.one('side'), 48.6, 26.8); T.at(T.one('clock'), 's', 43.3); T.at(T.one('console', { w: 1.2 }), 's', 44.8); T.at(T.one('portrait', { w: 1.3, h: 1.7, colors: { seed: 1 } }), 's', 44.8, 1.1); T.at(T.one('portrait', { w: 1.6, h: 1.8, colors: { seed: 2 } }), 'e', 23.5, 0.95); T.at(T.one('portrait', { w: 1.6, h: 1.8, colors: { seed: 3 } }), 'e', 26.05, 1.15); T.at(T.one('portrait', { w: 1.6, h: 1.8, colors: { seed: 4 } }), 's', 49.3, 0.95);
      T.sconces('e', [22.3, 24.75, 27.2], 1.6); T.sconces('s', [48.2, 50.4], 1.6); T.sconces('w', [22.2, 23.2, 26.5], 1.6); for (const [x, y] of [[48.6, 24.2], [48.6, 26.5], [44.75, 24.8]]) T.hang(T.one('chandelier', { w: 0.8, h: 0.9 }), x, y);
    },
    'p-butler'(T) {
      const k = T.kit; k('kitchen', 'worktable', 'w', 13.2, { w: 1.7, d: 0.66 }); k('kitchen', 'overshelf', 'w', 13.2, { w: 1.6 }, 1.5); T.work(38.97, 13.2, 'e', 1, 1.3); k('kitchen', 'range', 'w', 14.85, { w: 1.2 }); k('equipment', 'hood', 'w', 14.85, { w: 1.5, d: 1 }); k('kitchen', 'sink3', 'w', 16.4, { w: 1.6, d: 0.66 }); k('kitchen', 'reachin', 'w', 17.85, { w: 1.3 }); k('', 'domerack', 'e', 14.4, { fam: 'feastfix', w: 1.7, h: 1.8 }); for (const [i, y] of [15.95, 17.05].entries()) k('', 'trolley', 'e', y, { fam: 'feastfix', w: 0.95 }, 0, i); k('', 'coppers', 'e', 18.4, { fam: 'feastfix', w: 1.6 }, 1.7); k('kitchen', 'worktable', 'e', 18.4, { w: 1.5, d: 0.6 }); k('utility', 'extinguisher', 's', 38.95); k('policefix', 'notice', 'n', 41.2, { w: 1.6 }, 1.2);
    },
    'p-plates'(T) { const { k } = T.staff(); for (const [i, x] of [46.9].entries()) k('kitchen', 'worktable', 's', x, { w: 1.7, d: 0.6 }, 0, i); for (const [i, x] of [44.3, 45.85].entries()) k('rack', 'wire', 'n', x, { w: 1.4, d: 0.38 }, 0, i); k('rack', 'wire', 'n', 50.1, { w: 1.4, d: 0.38 }, 0, 2); k('policefix', 'notice', 'e', 12.7, { w: 1.4 }, 1.2); k('utility', 'extinguisher', 's', 43.1); T.at(T.one('trolley', { w: 0.95 }), 's', 50.3, 0, 0.012); },
    'p-wine'(T) { const { k } = T.staff(); for (const [i, x] of [46.6, 48.15, 49.7].entries()) k('winerack', 'rack', 'n', x, { w: 1.5, h: 2.1 }, 0, i); k('rack', 'wire', 'w', 15.4, { w: 1.6, d: 0.45 }); k('casegoods', 'hutch', 'e', 14.9, { w: 1.3 }); k('utility', 'extinguisher', 'e', 16); T.put(T.one('trolley', {}, 1), 48.15, 15.3, 's'); },
    roof1(T) { T.head(); }, roof2(T) { T.head(); },
  };
  Fit.ids = () => Object.keys(ROOMS);
  Fit.place = (fit, plan) => { const T = tools(fit, plan, fit.tone || 'white'); ROOMS[fit.id](T); };
})(typeof self !== 'undefined' ? self : globalThis);
