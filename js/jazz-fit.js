/* What stands in the rooms of Jazz Age (js/jazz-rooms.js, JAZZ_AGE_CASINO_PLAN.md stage 3 on), laid by hand in the plan's own
 * meters, as js/louis-fit.js does for Louis'. A room asks for it with bare.fit = { set: 'jazz', id, at: [its near left corner] };
 * js/inside-plan.js P.bare calls it once, as the place is worked out, and the pieces are saved with it. One model of each
 * fixture to a room; its stock and its pictures change from one to the next. Rolled from the room's seed alone.
 *   MB.jazzFit.place(fit, plan)   fit.id: a key of ROOMS below
 * Runs in the worker, after the catalog and js/interiors.js.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Fit = (MB.jazzFit = {}), F = MB.furnish, PI = Math.PI, r3 = (v) => Math.round(v * 1000) / 1000;
  // which way a piece looks: s (toward the front, as it is made), e, n, w
  const FACE = { s: 0, e: PI / 2, n: PI, w: -PI / 2 }, ang = (f) => (typeof f === 'number' ? f : FACE[f]);
  const RED = 0x6a1a22, OX = 0x7a2430, GREEN = 0x2a4a3c, GOLD = 0xb8903c, OLD = { slots: { theme: ['classic'] } };

  // A room's own tools, everything in the plan's meters
  const tools = (fit, plan) => {
    const L = MB.interiors.Layout(plan.room), [X0, Y0] = fit.at, base = new Map(), T = { plan, L, H: plan.room.H, W: plan.room.W, D: plan.room.D, x0: X0, y0: Y0, x1: X0 + plan.room.W, y1: Y0 + plan.room.D }; L.pieces = plan.pieces;
    // one(family, kind, o, n): that fixture as this room has it, the same model each time (n: another of it, with its own
    // stock). o: slots, colors, and any of the family's own sizes (w, d, h, length, topH ..)
    T.one = (fam, k, o = {}, n = 0) => {
      const def = F.families[fam], { slots: more, colors, key = '', ...size } = o, slots = Object.assign(k && def.slots.kind ? { kind: [k] } : {}, fam === 'casinofix' ? { theme: ['deco'], base: ['fixed'] } : {}, more), id = [fam, k, key, JSON.stringify(slots)].join('|');
      if (!base.has(id)) { let s = null; for (let i = 0; i < 40 && !s; i++) { const q = F.roll(fam, plan.seed * 131 + base.size * 17 + 5 + i * 7919, slots); if (q && !F.problems(q).length) s = q; } if (!s) { plan.wrong.push('no such piece: ' + id); s = F.roll(fam, 1); } base.set(id, s); }
      const b = base.get(id), s = JSON.parse(JSON.stringify(b)); for (const d in def.dims) { const r = typeof def.dims[d] === 'function' ? def.dims[d](s) : def.dims[d]; if (r && s[d] != null) s[d] = r3(Math.max(r[0], Math.min(r[1], size[d] != null ? size[d] : b[d]))); }
      if (n && s.colors) s.colors.seed = ((s.colors.seed || 0) + n * 7919) % 1000000007; if (colors) Object.assign(s.colors, colors); return s;
    };
    T.box = (s) => { const f = L.fp(s); return [f.mn[0], f.mn[1], f.mx[0], f.mx[1], f.mn[2] || 0, f.mx[2]]; };
    T.put = (s, x, y, f = 's', z = 0, o = {}) => { const p = L.put(s, x - X0, y - Y0, ang(f), z, Object.assign({ role: s.kind || s.family }, o)); if (z > 2.2 || o.hung) p.hung = true; return p; };
    // about a piece at (x, y) turned a: the point u along it and v back from its front
    const about = (x, y, a) => (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
    // against the wall `s`, its middle u along it: on the floor, or hung on the wall (z)
    T.at = (s, w, u, z = 0, off = 0.015, o = {}) => { const e = off + T.box(s)[3], q = z > 0.3 ? Object.assign({ hung: true }, o) : o; return w === 's' ? T.put(s, u, Y0 + e, 'n', z, q) : w === 'n' ? T.put(s, u, T.y1 - e, 's', z, q) : w === 'w' ? T.put(s, X0 + e, u, 'e', z, q) : T.put(s, T.x1 - e, u, 'w', z, q); };
    // on something that stands: its top is `top` high (a fixture's own h, a bar's topH, a table's top)
    T.on = (s, x, y, top, f = 's', group) => T.put(s, x, y, f, r3(top - 0.0005), { group, hung: false });
    // hung from the ceiling, or at the height top
    T.hang = (s, x, y, top = T.H, f = 's') => { const b = T.box(s); return T.put(s, x, y, f, r3(top - b[5]), { hung: true }); };
    // a table of games and its players' chairs
    T.game = (s, x, y, f, seat, n = 0) => { const a = ang(f), at = about(x, y, a), G = 'table ' + r3(x) + ',' + r3(y); T.put(s, x, y, a, 0, { group: G }); F.CASINO.seats(s).forEach(([u, v, look], i) => { const out = (i * 7 + n * 3) % 5 === 2 ? 0.14 : 0.04, [px, py] = at(u - Math.cos(look) * out, v - Math.sin(look) * out); T.put(seat, px, py, a + look + PI / 2 + (((i * 5 + n) % 4) - 1.5) * 0.05, 0, { group: G }); }); };
    // slots, back to back or in one row, a stool to each (skip: which stools stand somewhere else)
    T.slots = (s, x, y, f, stool, n = 0, pitch = 0.7) => { const a = ang(f), at = about(x, y, a), G = 'slots ' + r3(x) + ',' + r3(y), put = (sp, u, v, q) => { const [px, py] = at(u, v); T.put(sp, px, py, a + q, 0, { group: G }); }; put(s, 0, 0, 0); if (s.kind === 'ring') { const k = Math.max(6, Math.round((PI * s.w) / 1.42)); for (let i = 0; i < k; i++) { const b = -PI / 2 + (i / k) * 2 * PI; put(stool, Math.cos(b) * (s.w / 2 + 0.36), Math.sin(b) * (s.w / 2 + 0.36), b - PI / 2); } return; } const k = Math.max(2, Math.floor((s.w + 0.06) / pitch)), p = s.w / k; for (const e of s.kind === 'island' ? [-1, 1] : [-1]) for (let i = 0; i < k; i++) put(stool, -s.w / 2 + (i + 0.5) * p, e * (s.d / 2 + 0.36 + ((i * 3 + n) % 4 === 1 ? 0.12 : 0)), (e < 0 ? PI : 0) + (((i + n) % 3) - 1) * 0.12); };
    // a small table, k chairs round it (e: how far out), from the angle turn on, over `span` of the round
    T.round = (s, x, y, seat, k = 3, turn = 0, e = 0.36, span = 2 * PI) => { const G = 'table ' + r3(x) + ',' + r3(y), b0 = T.box(s); T.put(s, x, y, 0, 0, { group: G }); for (let i = 0; i < k; i++) { const b = turn + (i / (span > 6 ? k : Math.max(1, k - 1))) * span, R = b0[2] + e; T.put(seat, x + Math.cos(b) * R, y + Math.sin(b) * R, b - PI / 2 + ((i * 5) % 3 - 1) * 0.06, 0, { group: G }); } };
    // a straight run of bar at (x, y), n stools before it, its shelves on the wall behind
    T.stools = (bar, x, y, f, stool, n, side = 0.34) => { const a = ang(f), at = about(x, y, a), b = T.box(bar); for (let i = 0; i < n; i++) { const [px, py] = at(b[0] + ((b[2] - b[0]) * (i + 0.5)) / n, b[1] - side); T.put(stool, px, py, a + PI + ((i * 3) % 4 - 1.5) * 0.08); } };
    // the lamps the room rolled itself, taken away where something else hangs or stands as high
    T.unlamp = (x0, y0, x1, y1) => { for (let i = plan.pieces.length - 1; i >= 0; i--) { const p = plan.pieces[i]; if (p.role === 'light' && p.x + X0 > x0 && p.x + X0 < x1 && p.y + Y0 > y0 && p.y + Y0 < y1) plan.pieces.splice(i, 1); } };
    // the floor of a rect another material (tint: its dye); what was there is cut round it
    T.floor = (rect, floorMat, floor) => {
      const R = [Math.max(0, rect[0] - X0), Math.max(0, rect[1] - Y0), Math.min(T.W, rect[2] - X0), Math.min(T.D, rect[3] - Y0)].map(r3), out = []; let fin = null;
      for (const a of plan.areas) { const [x0, y0, x1, y1] = a.rect, u0 = Math.max(x0, R[0]), v0 = Math.max(y0, R[1]), u1 = Math.min(x1, R[2]), v1 = Math.min(y1, R[3]); if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) { out.push(a); continue; } fin = fin || a.finish; for (const q of [[x0, y0, x1, v0], [x0, v1, x1, y1], [x0, v0, u0, v1], [u1, v0, x1, v1]]) if (q[2] - q[0] > 1e-3 && q[3] - q[1] > 1e-3) out.push(Object.assign({}, a, { rect: q.map(r3) })); }
      const f = Object.assign({}, fin, { floorMat }); delete f.floor; if (floor != null) f.floor = floor; out.push({ kind: 'bare', rect: R, room: 0, finish: f }); out.forEach((a, i) => { a.id = 'a' + i; }); plan.areas = out;
    };
    // a carpet: a plain border, a gold line, its field
    T.carpet = ([x0, y0, x1, y1], dye, b = 0.3) => { const at = (e) => [x0 + e, y0 + e, x1 - e, y1 - e]; T.floor(at(0), 'floor.carpet.0', dye); T.floor(at(b), 'floor.carpet.0', GOLD); T.floor(at(b + 0.06), 'floor.carpet.0', dye); };
    // pictures: players on paper, no words; a horn in lights; a mirror
    T.bills = (wide = 0.9, n = 0) => T.one('billfix', 'bills', { w: wide, h: [1.2, 1.0, 1.28, 1.1][n % 4], key: 'b' + (n % 4) }, n + 1); T.posters = (w, u, wide, z = 1.35, n = 0) => { const s = T.bills(wide, n); return T.at(s, w, u, r3(z + (1.25 - s.h) / 2)); };
    // what the place has always had: dark wood, worn leather, brass
    const old = { finish: ['wood'], species: ['walnut'] }; T.barstool = () => T.one('chair', 'stool', { slots: { height: ['bar'], frame: ['wood'], seat: ['padded-round'], back: ['low'], cover: ['leather'], species: ['walnut'] } }); T.chair = () => T.one('chair', 'side-chair', { slots: { height: ['low'], frame: ['wood'], seat: ['padded-square'], back: ['upholstered'], cover: ['leather'], species: ['walnut'] } });
    T.sofa = (cover, wide = 1.95, n = 0) => T.one('homesofa', 'chester', { w: wide, slots: { size: ['sofa'], cover: [cover], dressed: ['bare'] } }, n); T.easy = (cover, n = 0) => T.one('homechair', 'club', { slots: { cover: [cover], dressed: ['bare'] } }, n); T.club = (k, o = {}, n = 0) => T.one('clubfix', k, Object.assign({ slots: { look: ['lodge'], ...old } }, o), n);
    T.neon = (w, u, z = 1.8, wide = 1.7) => T.at(T.one('jazzfix', 'neon', { w: wide, h: 0.95 }), w, u, z);
    T.sconces = (w, us, z = 1.75) => { for (const u of us) T.at(T.one('light', 'sconce', { slots: { finish: ['brass'], glow: ['cream'], temp: ['warm'], form: ['globe', 'bell', 'schoolhouse', 'candle'] } }), w, u, z); };
    T.plant = (x, y, kind = 'kentia', n = 0, h = 1.8) => T.put(T.one('plant', kind, { h, slots: { mount: ['floor'], pot: ['glazed'] } }, n), x, y, (n * 1.7) % 6);
    return T;
  };

  const ROOMS = {
    // the casino: five aisles between rows of machines from the five street doors; the bar under its copper hat in the middle
    // of it, a pit of tables on each side; the dice behind the bar; old lever machines along the back by the cage
    casino(T) {
      const stool = T.one('casinofix', 'stool'), chair = T.one('casinofix', 'chair', OLD), P = [22.75, 28.25, 33.75, 39.25]; let n = 0;
      const isl = (x, y, w, f = 'e') => { T.slots(T.one('casinofix', 'island', { w, h: 1.8 }, n % 7), x, y, f, stool, n); n++; }, wall = (s, u, w) => { const b = T.one('casinofix', 'bank', { w, h: 2.4 }, (n % 7) + 1), d = T.box(b)[3]; const x = s === 'w' ? T.x0 + 0.03 + d : T.x1 - 0.03 - d; T.slots(b, x, u, s === 'w' ? 'e' : 'w', stool, n); n++; };
      T.floor([17, 0, 45, 1.35], 'floor.checker.1');
      for (const x of P) isl(x, 3.55, 3.6); for (const x of P) isl(x, 8.7, x < 25 || x > 38 ? 4.4 : 3.6);
      wall('w', 5.95, 2.6); wall('w', 16.7, 4); wall('w', 24.1, 3.4); wall('e', 3.35, 4.2); wall('e', 16.55, 3.6);
      // (the two pits: tables back to back, the boss's desk and the chips between the dealers)
      T.unlamp(19.4, 14.2, 20.3, 14.9); T.unlamp(41.7, 14.2, 42.6, 14.9);
      for (const [c, s] of [[24.35, 1], [37.65, -1]]) { T.carpet([c - 2.95, 11.55, c + 2.95, 17.45], s > 0 ? GREEN : OX); const g = s > 0 ? [['blackjack', 14.5, -1], ['blackjack', 12.95, 1], ['roulette', 15.95, 1]] : [['blackjack', 14.5, 1], ['roulette', 13.25, -1], ['blackjack', 16.05, -1]]; g.forEach(([k, y, e], i) => { const t = T.one('casinofix', k, OLD, i + (s > 0 ? 0 : 4)); T.game(t, c + e * (0.62 + t.d / 2), y, e < 0 ? 'w' : 'e', chair, i); }); T.put(T.one('casinofix', 'podium', { w: 0.9, d: 0.52, ...OLD }), c - s * 1.2, 12.75, 's'); T.put(T.one('casinofix', 'chipcab', { w: 0.9, ...OLD }), c - s * 1.2, 16.45, 'n'); }
      // (the bar)
      const C = [31, 14.5]; T.unlamp(28.5, 11.8, 33.6, 17.2); T.floor([28.6, 12.0, 33.4, 17.0], 'floor.hex.1'); const bar = T.one('bourbonfix', 'roundbar', { w: 4, d: 4, h: 2.95 }), bs = T.barstool(); T.put(bar, C[0], C[1], 's', 0, { group: 'bar' }); F.BOURBON.stools(bar, 14).forEach(([x, y, a], i) => T.put(bs, C[0] + x, C[1] + y, a - PI / 2 + ((i * 5) % 3 - 1) * 0.09, 0, { group: 'bar' }));
      // (behind it: the dice, a long table of baccarat, a card table; the big wheel)
      T.carpet([24.6, 18.35, 37.4, 22.35], RED); T.put(T.one('casinofix', 'craps', { w: 3.5, ...OLD }), 31, 20.5, 'n'); T.game(T.one('casinofix', 'baccarat', { w: 2.8, ...OLD }), 26.6, 20.4, 's', chair, 1); T.game(T.one('casinofix', 'poker', { w: 2.4, ...OLD }), 35.5, 20.4, 's', chair, 2);
      isl(22.75, 20.3, 3.6); isl(39.25, 20.3, 3.6);
      T.slots(T.one('casinofix', 'ring', { w: 2.8, h: 2.4 }), 31.0, 25.1, 's', stool, 3); isl(25.4, 24.75, 3.4, 's'); T.put(T.one('casinofix', 'wheel', OLD), 36.1, 24.6, 's');
      // (the back wall: the lever machines, the shine between the two restrooms, the club's desk)
      T.at(T.one('bourbonfix', 'levers', { w: 3.5 }), 'n', 25.45); T.posters('n', 25.45, 3.2, 1.8, 15); T.at(T.one('shoeshine', null, { slots: { look: ['throne'], species: ['walnut'] } }), 'n', 29.94); const desk = T.one('casinofix', 'players', { w: 2.8, ...OLD }); T.put(desk, 35.6, 27.35, 's'); T.posters('n', 35.6, 3.2, 1.35, 3); T.at(T.one('casinofix', 'kiosk'), 'n', 33.1); T.at(T.one('casinofix', 'kiosk', {}, 1), 'n', 38.3);
      T.put(T.one('casinofix', 'ropes', { w: 3 }), 20.4, 26.6, 's'); T.at(T.one('casinofix', 'kiosk', {}, 2), 'e', 27.75); T.plant(44.3, 21.2, 'kentia', 1); T.plant(44.3, 24.45, 'kentia', 2); T.at(T.one('floorkit', 'trashcan'), 'n', 32.45);
      isl(40.3, 25.65, 2.8); T.plant(17.72, 0.75, 'kentia', 4); T.plant(44.25, 0.72, 'dracaena', 5, 1.8); T.posters('w', 1.1, 0.8, 1.35, 8); T.posters('w', 7.95, 0.9, 1.35, 9); T.posters('w', 26.75, 1.2, 1.35, 10); T.posters('n', 23.1, 0.8, 1.35, 11); T.posters('n', 43.85, 0.9, 1.35, 12); T.posters('e', 21.1, 0.8, 1.35, 13); T.posters('e', 24.8, 0.9, 1.35, 14);
      // (on the sides of the two stairs, on the walls between: horns in light, players on paper)
      const flat = (s, x, y, f, z) => T.put(s, x, y, f, z, { hung: true }), po = (w, i) => T.bills(w, i); flat(T.one('jazzfix', 'neon', { w: 2, h: 1.05 }), 20.02, 11.5, 'e', 1.65); flat(T.one('jazzfix', 'neon', { w: 2, h: 1.05 }), 41.98, 11.5, 'w', 1.65); for (const [y, i] of [[9.55, 1], [13.45, 2]]) { flat(po(0.9, i), 20.0, y, 'e', 1.3); flat(po(0.9, i + 2), 42.0, y, 'w', 1.3); } T.posters('e', 5.95, 0.8, 1.4, 1);
    },
    // The Last Set: the band against the casino's wall, a floor to dance on before it, small lamps on small tables, a bar by
    // the pantry; the green room's door is where the police come in at nine
    club(T) {
      const deck = T.one('bandstage', 'deck', { w: 6.1, d: 3.3, h: 0.4, slots: { look: ['velvet'] } }), b = T.box(deck); T.put(deck, T.x1 - 0.03 - b[3], 7.55, 'w', 0, { group: 'stage' }); const band = T.one('jazzfix', 'band', { w: 5.6, d: 3 }); T.put(band, T.x1 - 0.06 - T.box(band)[3], 7.55, 'w', deck.h, { group: 'stage' });
      T.floor([9.3, 4.5, 13.35, 10.3], 'floor.wood-herringbone.0', 0xb98a4c); T.hang(T.one('partylight', 'ball', { w: 0.5, h: 0.8, slots: { gel: ['amber'], gel2: ['red'] } }), 10.7, 7.5);
      T.unlamp(13.4, 5, 17, 10); for (const [y, gel, gel2] of [[5.9, 'amber', 'red'], [9.2, 'red', 'amber']]) T.hang(T.one('partylight', 'bar', { w: 1.5, slots: { gel: [gel], gel2: [gel2] } }), 13.1, y, T.H, 'e');
      let n = 0; for (const [x, y, a] of [[1.7, 1.55, 0.12], [4.25, 1.45, -0.1], [6.45, 2.85, 0.2], [2.15, 3.75, -0.16], [4.6, 4.5, 0.1], [6.9, 5.15, -0.2], [2.0, 6.0, 0.18], [4.45, 6.65, -0.08], [7.15, 7.25, 0.1], [11.2, 1.3, 0.1], [13.9, 1.4, -0.12]]) T.put(T.one('jazzfix', 'club', { w: 1.75 }, n++), x, y, a);
      // (the bar between the two doors, its shelves behind it)
      const bar = T.one('bar', null, { length: 3.2, topH: 1.08, slots: { plan: ['straight'], front: ['tufted'], top: ['wood'], rail: ['brass'], armrest: ['padded'], taps: ['none'], well: ['none'], species: ['walnut'], under: ['stations'] } }), back = T.one('backbar', 'mirror', { length: 3, slots: { finish: ['wood'], counter: ['wood'], species: ['walnut'], light: ['led'], mix: ['bar'], base: ['doors'] } }), bs = T.barstool(); T.at(back, 'n', 5.75); T.put(bar, 5.75, 9.05, 's'); T.stools(bar, 5.75, 9.05, 's', bs, 5);
      T.put(T.one('jazzfix', 'piano'), 11.6, T.y1 - 0.02 - T.box(T.one('jazzfix', 'piano'))[3], 's'); T.put(T.one('jazzfix', 'gown'), 9.75, 10.25, 0.3); T.at(T.one('jazzfix', 'radio'), 'w', 8.3); T.at(T.one('jazzfix', 'gram'), 'w', 9.6);
      T.neon('w', 4.7, 1.7, 1.9); T.neon('n', 11.6, 1.95, 1.8); T.posters('w', 1.1, 0.9, 1.35, 1); T.posters('w', 8.75, 0.9, 1.6, 2); T.posters('w', 10.1, 0.9, 1.75, 6); T.posters('n', 1.6, 1.8, 1.35, 3); T.posters('s', 0.85, 0.9, 1.35, 4); T.posters('s', 7.0, 0.9, 1.35, 5); T.posters('s', 12.78, 0.8, 1.35, 7); T.posters('s', 15.85, 0.9, 1.35, 8); T.posters('e', 1.05, 0.9, 1.35, 9); T.posters('s', 3.92, 0.8, 1.35, 10); T.at(T.one('jazzfix', 'records', { w: 1.3, h: 1.45 }), 'n', 9.75, 1.35); T.posters('s', 10.05, 0.8, 1.35, 11); T.posters('n', 13.1, 0.9, 1.35, 12); T.posters('n', 15.4, 1.2, 1.35, 13); T.plant(16.2, 0.75, 'dracaena', 1, 1.7); T.plant(0.62, 0.62, 'dracaena', 2, 1.7); T.at(T.one('floorkit', 'coatrack'), 'n', 2.1);
      for (const [x, y] of [[4.2, 3.2], [4.2, 6.4]]) T.hang(T.one('light', 'fan', { w: 1.3, slots: { finish: ['brass'] } }), x + 2.15, y);
    },
    // between the casino and the lobby: a bench under the bills, gum by the ball
    passage(T) {
      const f = (k, o, n) => T.one('floorkit', k, o, n), bench = T.club('bench', { w: 1.3 }); T.at(bench, 'w', 31.7); T.posters('w', 31.75, 2.4, 1.3, 2); T.plant(39.95, 30.55, 'dracaena', 1, 1.8); T.at(f('gumball'), 'w', 33.3); T.at(f('gumball', {}, 2), 'w', 32.85); T.at(T.one('vending', 'cigarette', { w: 0.8, slots: { lit: ['yes'] } }), 'e', 30.6); T.posters('e', 29.65, 0.8, 1.35, 5); T.plant(42.7, 35.45, 'dracaena', 2, 1.8); T.at(f('trashcan'), 'n', 39.85); T.posters('n', 40.02, 0.8, 1.4, 3);
    },
    // the lobby: the desk with its wall of keys, two sofas and a card table's worth of chairs, all of it here since the first owner
    lobby(T) {
      const R = (k, o = {}, n = 0) => T.one('royalfix', k, Object.assign({ slots: { tone: ['green'], art: ['plain'] } }, o), n), wood = { finish: ['wood'], species: ['walnut'] };
      T.at(T.one('bourbonfix', 'pigeon', { w: 3.2 }), 's', 45.2); const desk = T.one('reception', null, { length: 3, depth: 0.75, slots: { look: ['panelled'], top: ['wood'], ...wood } }), top = desk.topH || desk.height || desk.h; T.put(desk, 45.35, 31.0, 'n', 0, { group: 'desk' }); T.on(T.one('tablelamp', 'banker', { slots: {} }), 44.35, 30.95, top, 'n', 'desk'); T.on(T.one('tablelamp', 'banker', { slots: {} }), 46.4, 30.95, top, 'n', 'desk');
      // (the sofas about their table, on the carpet)
      T.carpet([50.6, 32.6, 55.9, 35.6], GREEN); const sofa = T.sofa('velvet'), low = T.one('coffeetable', null, {}); T.put(sofa, 51.55, 34.1, 'e'); T.put(T.sofa('velvet'), 54.95, 34.1, 'w'); T.put(low, 53.25, 34.1, 'e'); for (const [x, y] of [[51.5, 32.8], [55, 32.8]]) { T.put(T.club('side'), x, y, 's'); }
      T.round(T.club('center', { w: 1.25 }), 48.4, 33.2, T.easy('leather'), 0);
      // (by the front windows: chairs, the radio playing)
      const ac = T.easy('velvet'); T.put(ac, 58.75, 31.05, 'w'); T.put(T.easy('velvet'), 56.0, 30.35, 0.9); T.put(T.easy('velvet'), 57.35, 30.0, 'n'); const t2 = T.one('sidetable', 'drum', { slots: { finish: ['wood'] } }); T.put(t2, 57.3, 31.0, 's'); T.at(T.one('jazzfix', 'radio'), 's', 54.5); T.at(T.one('homeentry', 'halfround', { w: 1.4 }), 's', 50.4); T.at(T.one('royalfix', 'mirror', { w: 1.1, h: 2 }), 's', 50.4, 1.0);
      // (the back wall: the clock by the elevators, trunks waiting for the porter, a gramophone)
      T.at(T.one('casegoods', 'clock'), 'n', 46.07); T.at(T.one('jazzfix', 'gram'), 'n', 52.1); T.at(T.one('lowerfix', 'trunks', { w: 1.5 }), 'n', 55.55); T.at(T.club('bench', { w: 1.3 }), 'n', 53.6); T.posters('n', 53.6, 2, 1.35, 4); T.posters('n', 55.6, 0.9, 1.5, 6); T.posters('n', 49.0, 0.8, 1.35, 7); T.posters('e', 30.6, 1.8, 1.35, 11); T.posters('s', 58.5, 0.9, 1.35, 12); 
      T.plant(43.72, 36.95, 'dracaena', 1, 1.9); T.plant(58.9, 37.1, 'kentia', 2); T.plant(59.15, 29.85, 'kentia', 3, 1.6); T.plant(47.45, 29.75, 'dracaena', 4, 1.8);  T.posters('w', 35.9, 1.2, 1.35, 8); T.posters('w', 30.2, 0.8, 1.6, 9);
    },
    // under the stairs from the casino: where you wait to be let in; a chair to have your shoes done, barrels nobody asks about
    lobby0(T) {
      const R = (k, o = {}, n = 0) => T.one('royalfix', k, Object.assign({ slots: { tone: ['crimson'], art: ['plain'] } }, o), n); T.carpet([45.6, 32.0, 49.4, 35.6], RED); T.round(T.club('center', { w: 1.3 }), 47.5, 33.8, T.easy('leather'), 4, 0.78, 0.75);
      T.at(T.sofa('leather', 1.9), 'w', 33.4); T.posters('w', 33.4, 2.6, 1.4, 1); { const t = T.one('sidetable', 'drum', { slots: { finish: ['wood'] } }); T.at(t, 'w', 34.85); T.at(T.one('sidetable', 'drum', { slots: { finish: ['wood'] } }, 1), 'w', 31.9); }
      T.at(T.one('shoeshine', null, { slots: { look: ['double'], species: ['walnut'] } }), 's', 47.3); T.neon('s', 45.6, 1.75, 2); T.at(T.club('bench', { w: 1.4 }), 's', 45.5); T.posters('s', 47.4, 1.6, 1.75, 11); T.at(T.one('jazzfix', 'radio'), 's', 49.0); T.at(T.one('lowerfix', 'barrels', { w: 1.6 }), 's', 50.6); T.posters('s', 50.6, 1.6, 1.4, 5); T.posters('s', 43.85, 0.8, 1.4, 2); T.at(T.one('vending', 'cigarette', { w: 0.8 }), 'e', 34.2); T.posters('e', 33.4, 0.8, 1.4, 6); T.plant(51.35, 35.05, 'dracaena', 1, 1.9); T.posters('n', 49.0, 0.8, 1.4, 7); T.posters('n', 46.05, 0.8, 1.4, 8); T.posters('w', 35.6, 0.8, 1.4, 9); T.posters('e', 30.3, 1.2, 1.4, 10);
    },
    // the vaults: racks and barrels on one side, the way in on the other
    vaults(T) {
      const rk = (u, n, look) => T.at(T.one('winerack', null, { w: 1.6, d: 0.36, h: 2.0, key: look, slots: { look: [look], place: ['floor'], finish: ['wood'], species: ['oak'] } }, n), 'n', u); rk(38.0, 0, 'diamond'); rk(39.65, 1, 'lattice'); rk(41.3, 2, 'diamond'); T.at(T.one('lowerfix', 'barrels', { w: 2 }), 'n', 36.15); T.at(T.one('lowerfix', 'barrels', { w: 2 }, 1), 'n', 34.1); T.posters('n', 35.2, 3, 1.4, 1); T.posters('w', 30.2, 1.6, 1.4, 6);
      T.at(T.one('liquor', 'crates', { w: 1.6, d: 0.4, h: 1.2, slots: { crate: ['beer'] } }), 's', 37.2); T.at(T.one('liquor', 'crates', { w: 1.4, d: 0.4, h: 0.9, key: 'b', slots: { crate: ['beer'] } }, 1), 's', 39.0); T.posters('s', 41.4, 2.4, 1.35, 3); T.posters('s', 38.5, 0.9, 1.5, 4); T.at(T.one('winebarrel', null, { slots: { look: ['standing'] } }), 's', 40.4); T.at(T.one('floorkit', 'barrel'), 's', 33.5);
    },
    // the telephone room: booths along the back, desks to write at, a bookmaker's quiet hour
    quiet(T) {
      const ph = T.one('bourbonfix', 'phone', { w: 0.92, d: 0.92 }), R = (k, o = {}, n = 0) => T.one('royalfix', k, Object.assign({ slots: { tone: ['blue'], art: ['plain'] } }, o), n); for (let i = 0; i < 5; i++) T.at(ph, 'n', 53.9 + i * 1.02); T.carpet([53.6, 30.6, 58.6, 33.2], 0x24344a);
      const desk = T.one('homedesk', 'pedestal', { w: 1.35, slots: { finish: ['wood'], pull: ['bail'] } }); [54.1, 56.0, 57.9].forEach((x, i) => { T.put(desk, x, 31.55, 's', 0, { group: 'desk' + i }); T.on(T.one('tablelamp', 'banker', { slots: {} }), x - 0.45, 31.6, desk.h, 's', 'desk' + i); T.put(T.chair(), x, 30.75, 'n', 0, { group: 'desk' + i }); });
      T.at(T.sofa('leather', 1.9), 's', 57.4); T.at(T.one('jazzfix', 'radio'), 's', 55.6); T.at(T.one('casegoods', 'clock'), 's', 54.6); T.posters('s', 53.3, 1.5, 1.35, 1); T.posters('s', 57.4, 1.8, 1.4, 2); T.posters('e', 31.8, 2.6, 1.35, 3); T.at(T.club('bench', { w: 1.4 }), 'e', 32.0); T.plant(59.3, 34.3, 'dracaena', 1, 1.9); T.plant(59.25, 29.75, 'dracaena', 2, 1.8); T.plant(52.6, 29.7, 'dracaena', 3, 1.7); T.posters('w', 30.2, 0.8, 1.4, 4); T.posters('w', 33.55, 0.8, 1.4, 5); T.at(T.one('floorkit', 'coatrack'), 'w', 34.45);
    },
    // the tunnel to nowhere: what came in by it is still along one side
    tunnel(T) {
      T.at(T.one('lowerfix', 'barrels', { w: 2 }), 'n', 54.4); T.at(T.one('lowerfix', 'barrels', { w: 2 }, 1), 'n', 56.5); T.at(T.one('liquor', 'crates', { w: 1.5, d: 0.45, h: 1.2, slots: { crate: ['beer'] } }), 'n', 58.35); T.posters('s', 54.4, 1.6, 1.4, 1); T.at(T.one('floorkit', 'crates'), 's', 56.0); T.at(T.one('floorkit', 'crates', {}, 2), 's', 56.6); T.at(T.one('lowerfix', 'trunks', { w: 1.2 }), 's', 57.75); T.posters('s', 58.9, 0.9, 1.4, 4); T.posters('n', 55.4, 1.8, 1.45, 5); T.posters('n', 53.4, 0.8, 1.45, 7);
    },
    // the wash house, open all night, one of its dryers warmer than the rest: that one is a door
    suds(T) {
      const dr = T.one('coinwash', 'dryer', { w: 0.82, d: 0.95, slots: { look: ['retro'], tone: ['teal'] } }), wa = T.one('coinwash', 'washer', { w: 0.72, slots: { look: ['retro'], tone: ['teal'] } }), big = T.one('coinwash', 'big', { w: 0.94, slots: { look: ['retro'], tone: ['teal'] } }), fold = T.one('foldtable', null, { w: 2, d: 0.8, slots: { look: ['butcher'], species: ['maple'] } }), ch = T.one('chair', 'side-chair', { slots: { height: ['low'], frame: ['chrome'], legs: ['four-straight'], seat: ['padded-square'], back: ['upholstered'], cover: ['vinyl'] } });
      for (const y of [20.56, 23.3, 24.13, 24.96]) T.at(dr, 'e', y); for (let i = 0; i < 8; i++) T.at(wa, 'w', 21.6 + i * 0.73); for (let i = 0; i < 6; i++) T.at(big, 's', 2.8 + i * 0.96); for (let i = 0; i < 3; i++) T.at(ch, 'n', 8.0 + i * 0.6); T.posters('n', 8.6, 1.8, 1.4, 1); T.at(T.one('vending', 'detergent'), 'n', 5.3); T.at(T.one('vending', 'change'), 'n', 4.6); T.at(T.one('floorkit', 'gumball'), 'n', 4.05); T.at(ch, 'n', 3.4); T.at(ch, 'n', 2.8); T.posters('s', 9.0, 1, 1.4, 5); T.put(T.one('foldtable', null, { w: 1.6, d: 0.8, slots: { look: ['bins'], finish: ['wood'], species: ['maple'] } }), 8.15, 24.0, 'e'); for (const [x, y, a] of [[4.35, 22.6, 0.3], [4.3, 25.2, -0.2]]) T.put(T.one('utility', 'cart', { slots: { cart: ['utility'] } }), x, y, a); T.posters('n', 3.7, 2.2, 1.45, 2); T.at(ch, 'e', 27.3); T.at(ch, 'e', 27.9); T.posters('e', 27.6, 1.4, 1.4, 3); T.plant(10.45, 28.45, 'dracaena', 1, 1.8); T.posters('w', 28.0, 1.4, 1.4, 6);
      T.put(fold, 6.0, 23.4, 'e'); T.put(T.one('foldtable', null, { w: 2, d: 0.8, slots: { look: ['butcher'], species: ['maple'] } }, 1), 6.0, 25.6, 'e');
    },
    // hats and coats, behind the dryer
    coats(T) {
      const R = (k, o = {}, n = 0) => T.one('royalfix', k, Object.assign({ slots: { tone: ['crimson'], art: ['plain'] } }, o), n), rail = (n, goods) => T.one('hangwall', null, { w: 2.1, h: 2.15, key: goods, slots: { look: ['brassrail'], goods: [goods], finish: ['wood'], species: ['walnut'] } }, n), hang = (n, goods) => T.one('hangrack', null, { w: 1.5, key: goods, slots: { look: ['brass'], goods: [goods], metal: ['brass'] } }, n);
      T.at(rail(0, 'mens'), 's', 12.2); T.at(rail(1, 'rain'), 's', 14.35); T.at(hang(0, 'womens'), 'e', 15.15); const c = T.one('reception', null, { length: 2.35, depth: 0.7, slots: { look: ['panelled'], finish: ['wood'], top: ['wood'], species: ['walnut'] } }), top = c.topH || c.height || c.h; for (const x of [12.3, 14.65]) T.put(c, x, 17.05, 'n', 0, { group: 'check' }); T.at(hang(1, 'dance'), 'w', 15.9); T.round(T.club('center', { w: 1.2 }), 14.0, 20.6, T.chair(), 0); T.posters('e', 17.0, 1.1, 1.4, 5); T.posters('w', 17.7, 0.9, 1.4, 6); T.posters('s', 16.2, 0.8, 1.4, 7); T.at(T.one('floorkit', 'trashcan'), 'n', 16.3); T.on(T.one('tablelamp', 'stained', { slots: {} }), 11.9, 17.0, top, 'n', 'check');
      T.carpet([12.0, 18.2, 16.3, 23.6], RED); T.at(T.club('bench', { w: 1.5 }), 'n', 13.0); T.posters('n', 13.0, 1.8, 1.35, 1); T.at(T.one('royalfix', 'mirror', { w: 1.1, h: 2 }), 'n', 15.2, 0.9); T.at(T.one('homeentry', 'halfround', { w: 1.3 }), 'n', 15.2); T.at(T.one('floorkit', 'coatrack'), 'e', 23.6); T.at(T.one('floorkit', 'umbrella'), 'e', 21.0); T.at(T.sofa('leather', 1.9), 'e', 22.2); T.posters('e', 22.2, 1.9, 1.4, 3); T.at(T.one('jazzfix', 'gram'), 'w', 20.3); T.neon('w', 19.3, 1.7, 1.7); T.plant(11.65, 18.3, 'dracaena', 1, 1.9); T.plant(11.6, 23.95, 'dracaena', 2, 1.8);
    },
    // The Laundry: brick arches, a bar with its back to the wash house, a band no bigger than its stand, benches round the walls,
    // the machine that made the gin in the corner
    speak(T) {
      T.unlamp(26.7, 14, 27.3, 29);
      const R = (k, o = {}, n = 0) => T.one('royalfix', k, Object.assign({ slots: { tone: ['crimson'], art: ['plain'] } }, o), n);
      const bar = T.one('bar', null, { length: 4.6, topH: 1.1, slots: { plan: ['straight'], front: ['panelled'], top: ['wood'], rail: ['brass'], armrest: ['padded'], taps: ['none'], well: ['none'], species: ['walnut'], under: ['stations'] } }), back = T.one('backbar', 'mirror', { length: 4.4, slots: { finish: ['wood'], counter: ['wood'], species: ['walnut'], light: ['led'], mix: ['bar'], base: ['doors'] } }), bs = T.barstool(); T.at(back, 's', 23.5); T.put(bar, 23.5, 16.35, 'n'); T.stools(bar, 23.5, 16.35, 'n', bs, 7);
      const st = T.one('stage', 'jazz', { w: 4, d: 2.3, slots: { deck: ['wood'] } }); T.at(st, 's', 30.2); T.floor([28.2, 16.9, 34.6, 19.0], 'floor.wood-herringbone.0', 0x8a5a34);
      // (round the walls: one long bench, small tables, chairs across)
      const seat = T.one('banquette', 'run', { w: 4.6, slots: { back: ['button'], cover: ['leather'], tone: ['dark'], base: ['plinth'] } }), tab = T.one('table', null, { W: 0.72, D: 0.72, slots: { shape: ['round'], height: ['dining'], top: ['wood'], base: ['pedestal-disc'], frame: ['iron'] } }), ch = T.chair(); [22.2, 26.8, 31.4].forEach((x) => T.at(seat, 'n', x)); for (let i = 0; i < 8; i++) { const x = 20.6 + i * 1.77, G = { group: 'b' + i }; T.put(tab, x, 27.75, 's', 0, G); T.put(ch, x, 27.05, 'n', 0, G); }
      T.at(T.one('bourbonfix', 'still', { w: 1.9 }), 'w', 27.7); T.at(T.one('bourbonfix', 'levers', { w: 2.5 }), 'w', 22.0); T.at(T.one('lowerfix', 'barrels', { w: 1.9 }), 'w', 24.9);
      const cl = { slots: { theme: ['classic'] } }, cc = T.one('casinofix', 'chair', cl); T.game(T.one('casinofix', 'poker', { w: 2.4, ...cl }), 24.5, 20.9, 's', cc, 3); T.game(T.one('casinofix', 'blackjack', { w: 2, ...cl }), 24.5, 24.75, 's', cc, 2);
      let n = 0; for (const [x, y, a] of [[29.2, 20.5, 0.1], [31.95, 21.0, -0.08], [34.7, 20.4, 0.12], [29.3, 22.4, -0.12], [32.0, 22.6, 0.1], [34.6, 22.1, -0.1], [29.5, 25.2, 0.1], [34.3, 25.4, -0.1]]) T.put(T.one('jazzfix', 'club', { w: 1.75 }, n++), x, y, a);
      const br = T.one('winebarrel', null, { slots: { look: ['tasting'] } }); for (const [x, y] of [[20.3, 21.4], [20.2, 23.9]]) T.round(br, x, y, bs, 3, 0.5, 0.32);
      // (what stands in the corners, bills and horns on the brick)
      T.at(T.one('jazzfix', 'gram'), 's', 17.8); T.at(T.club('bench', { w: 1.3 }), 'w', 16.4); T.at(T.one('liquor', 'crates', { w: 1.5, d: 0.45, h: 1.3, slots: { crate: ['beer'] } }), 's', 35.6); T.at(T.one('floorkit', 'barrel'), 'e', 15.5); T.plant(36.4, 18.95, 'dracaena', 1, 1.9);
      T.posters('w', 16.1, 2.5, 1.4, 1); T.posters('w', 25.35, 1.5, 1.4, 2); T.posters('w', 22.0, 2.4, 1.75, 3); T.posters('s', 18.7, 0.8, 1.4, 4); T.neon('e', 21.0, 1.65, 2); T.posters('e', 22.4, 0.8, 1.4, 5); T.posters('e', 25.5, 1.6, 1.4, 7); T.posters('e', 15.4, 1, 1.5, 8); T.posters('s', 35.6, 1.8, 1.5, 9); T.posters('n', 18.6, 1, 1.4, 10); for (const [x, w, k] of [[20.3, 1.8, 11], [24.5, 3.4, 12], [27.9, 0.8, 16], [31.05, 0.8, 14], [33.2, 1, 13]]) T.posters('n', x, w, 1.5, k); T.neon('n', 29.5, 1.7, 2);
    },
    // the back booth, for whoever owns the place this year
    booths(T) {
      const R = (k, o = {}, n = 0) => T.one('royalfix', k, Object.assign({ slots: { tone: ['green'], art: ['plain'] } }, o), n); T.carpet([38.6, 15.6, 43.6, 20.4], GREEN); T.game(T.one('casinofix', 'poker', { w: 2.4, slots: { theme: ['classic'] } }), 41.1, 17.6, 's', T.one('casinofix', 'chair', { slots: { theme: ['classic'] } }), 1);
      const b = T.one('booth', null, { slots: { layout: ['u'], back: ['button'], cover: ['leather'], species: ['walnut'] } }); T.at(b, 'n', 42.95, 0, 0.015, { group: 'u' }); T.put(T.one('table', null, { W: 0.8, D: 0.8, slots: { shape: ['round'], height: ['dining'], top: ['wood'], base: ['pedestal-disc'], frame: ['iron'] } }), 42.95, 20.9, 's', 0, { group: 'u' });
      const rk = (w, u, n) => T.at(T.one('winerack', null, { w: 2.0, d: 0.36, h: 2.1, slots: { look: ['diamond'], place: ['floor'], finish: ['wood'], species: ['walnut'] } }, n), w, u); rk('s', 40.0, 0); rk('s', 42.05, 1); T.at(T.one('jazzfix', 'gram'), 's', 43.7); T.at(T.one('livinggoods', 'liquor', { w: 0.85 }), 's', 38.5); T.at(T.sofa('leather', 1.9), 'e', 18.2); T.at(T.one('homehearth', null, {}), 'n', 39.2);
      T.posters('e', 18.2, 1.8, 1.4, 1); T.posters('e', 15.6, 0.9, 1.4, 2); T.posters('w', 15.4, 0.9, 1.4, 3); T.posters('w', 20.2, 2.4, 1.4, 4); T.posters('e', 20.4, 1.8, 1.4, 8); T.posters('n', 37.75, 0.9, 1.4, 9); T.posters('n', 40.8, 0.9, 1.4, 10); T.at(T.club('bench', { w: 1.3 }), 'w', 20.3); T.posters('n', 42.95, 2.4, 1.5, 5);  T.plant(37.6, 14.95, 'dracaena', 1, 1.8); T.plant(44.35, 16.0, 'dracaena', 2, 1.8);
    },
  };
  Fit.ids = () => Object.keys(ROOMS);
  Fit.place = (fit, plan) => ROOMS[fit.id](tools(fit, plan));
})(typeof self !== 'undefined' ? self : globalThis);
