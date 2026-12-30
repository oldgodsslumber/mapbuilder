// How each room of a flat is furnished (js/flat-furnish.js runs it): MB.flatFurnish.rooms[kind](R, ctx), a
// function a kind, then MB.flatFurnish.finish(R, ctx) for what every room has: its ceiling light, what hangs at its
// windows, the switch by its door, what is on its walls. Loads after js/flat-furnish.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = G.MB, FF = MB.flatFurnish;
  const { free, lay, pose, against, place, dress, joined, span, boxAt, turn, fpOf, hit, r3, A, OPP, SIDES, alongX, HP } = FF.kit;
  const RM = (FF.rooms = {});
  const PLUS = { n: -1, s: 1, w: 1, e: -1 }; // (which way along its wall a piece's own +x runs)
  const mark = (R) => ({ occ: R.occ.length, uses: R.uses.length, pc: R.pieces.length, st: R.ctx.stubs.length });
  const back = (R, m) => { R.occ.length = m.occ; R.uses.length = m.uses; R.pieces.length = m.pc; R.ctx.stubs.length = m.st; };
  const mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], grow = (r, x, y = x) => [r[0] - x, r[1] - y, r[2] + x, r[3] + y];
  const lit = (ctx, p) => (ctx.chance(p) ? 'on' : 'off');
  const lampLook = (H) => ({ finish: [H.metal, H.metal, 'wood', 'white'] });
  const put1 = (R, l) => { for (const f of l) { const p = f(); if (p) return p; } return null; };
  const shelfCount = (R) => R.pieces.filter((p) => p.room === R.i && p.spec.family === 'homebookcase').length;

  // ---- heat: the building's own way, under a window where there is one free ---------------------------------------
  const heat = (R, ctx) => {
    const { H, roll } = ctx, kinds = { radiator: ['column', 'tube'], cover: ['cover', 'column'], baseboard: ['baseboard'], register: ['register', 'vent'], panel: ['panel', 'electric'] }[H.heat];
    if (R.area < 3.2 || R.kind === 'closet') return;
    const wins = SIDES.flatMap((s) => R.wins[s]), big = R.area > 14, s = roll('homeheat', { kinds: big ? kinds.slice(0, 1) : kinds, slots: { size: R.area < 7 ? 'small' : big ? ['standard', 'long'] : 'standard', finish: { radiator: ['silver', 'white', 'cream'], cover: ['white', 'wood', 'cream', 'silver'], baseboard: ['white', 'cream'], register: ['bronze', 'white', 'brass'], panel: ['white', 'black'] }[H.heat] }, dims: { h: 0.72 } });
    if (!s) return;
    const flat = s.kind === 'register', gap = ['column', 'tube'].includes(s.kind) ? 0.04 : 0, o = { role: 'heat', gap: flat ? 0.12 : gap, walk: flat, lowWin: true, pt: false, thin: s.kind === 'vent' };
    for (const w of ctx.shuffle(wins)) if (against(R, s, Object.assign({ walls: [w.side], u: (w.a + w.b) / 2 }, o))) return;
    against(R, s, Object.assign({ mixed: true, at: 'any' }, o)) || (s.size !== 'small' && against(R, roll('homeheat', { kinds, slots: { size: 'small', finish: s.finish } }), Object.assign({ mixed: true }, o)));
  };

  // ---- the bath ------------------------------------------------------------------------------------------------------
  RM.bath = (R, ctx) => {
    const { H, roll, pick, chance } = ctx, taste = H.taste, bathNo = ctx.baths = (ctx.baths || 0) + 1, china = taste === 'dated' && chance(0.6) ? pick(['pink', 'green', 'almond', 'blue']) : 'white', metal = taste === 'midcentury' || taste === 'dated' ? 'chrome' : H.metal === 'nickel' ? pick(['nickel', 'chrome']) : H.metal;
    const second = bathNo > 1, wet = [...SIDES].sort((a, b) => (R.wet.has(b) ? 1 : 0) - (R.wet.has(a) ? 1 : 0));
    const order = ctx.shuffle({ colonial: ['alcove', 'claw', 'alcove'], farmhouse: ['claw', 'alcove'], midcentury: ['alcove', 'glass'], modern: ['glass', 'walkin', 'alcove'], dated: ['alcove', 'alcove'] }[taste].slice()), kinds = [...new Set([...(second ? ['stall', 'walkin'] : []), ...order, 'alcove', 'glass', 'claw', 'stall'])];
    // (each way to stand the tub: in the length of a wall, or in a corner with a short wall built at its open end)
    const ways = (kind) => {
      const out = [];
      for (const s of SIDES) {
        const [a, b] = span(R, s), L = b - a, plus = PLUS[s];
        if (['alcove', 'glass', 'walkin'].includes(kind)) {
          const [lo, hi] = kind === 'walkin' ? [1.2, 1.6] : [1.5, 1.7];
          if (L >= lo && L <= hi + 0.02) for (const side of ['right', 'left']) out.push({ s, w: Math.min(hi, L - 0.004), u: (a + b) / 2, side, v: 0 });
          else if (L > hi) for (const end of [0, 1]) { const w = lo + 0.03, over = L - w - 0.1; out.push({ s, w, u: end ? b - w / 2 - 0.002 : a + w / 2 + 0.002, side: (end ? 1 : -1) === plus ? 'right' : 'left', stub: end ? [b - w - 0.104, b - w - 0.004] : [a + w + 0.004, a + w + 0.104], v: over < 0.45 ? 4 : over < 0.7 ? 1.5 : 0.6 }); }
        } else if (kind === 'stall') { for (const end of [0, 1]) out.push({ s, w: null, u: end ? 'hi' : 'lo', side: (end ? 1 : -1) === plus ? 'right' : 'left', v: 0.5 }); }
        else out.push({ s, w: Math.min(1.68, L - 0.25), u: 'mid', side: pick(['right', 'left']), v: L < 1.75 ? 9 : 0.4 }, { s, w: Math.min(1.6, L - 0.25), u: 'lo', side: 'right', v: L < 1.75 ? 9 : 0.5 }, { s, w: Math.min(1.6, L - 0.25), u: 'hi', side: 'left', v: L < 1.75 ? 9 : 0.5 });
      }
      return out.filter((o) => o.w == null || o.w >= 1.2).map((o) => [o.v + ctx.rnd() * 0.8 - (R.wet.has(o.s) ? 0.4 : 0), o]).sort((p, q) => p[0] - q[0]).map((q) => q[1]);
    };
    const look = { china, metal, curtain: taste === 'dated' ? ['check', 'stripe', 'plain'] : undefined, drawn: ['open', 'half', 'half', 'closed'] }, clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
    const wall = (p, m) => { const s = p.wall, r = p.rect; return alongX(s) ? [r[0] - m, r[1], r[2] + m, r[3]] : [r[0], r[1] - m, r[2], r[3] + m]; };
    const roomy = (m) => (p) => { const q = wall(p, m), B = R.B; return q[0] > B[0] - 0.01 && q[1] > B[1] - 0.01 && q[2] < B[2] + 0.01 && q[3] < B[3] + 0.01 && !R.occ.some((o) => !o.walk && o.z0 < 0.9 && hit(o.rect, q)); };
    let tub, sink, wc;
    const m0 = mark(R), sinks = second || R.area < 4 ? [{ w: 0.7 }, { w: 0.56 }] : R.area > 6 && H.rich > 0.45 && H.who !== 'one' ? [{ w: 1.8, k: ['double'] }, { w: 1.2 }, { w: 0.8 }, { w: 0.56 }] : [{ w: 1.0 }, { w: 0.72 }, { w: 0.56 }];
    const wcS = roll('homewc', { slots: clean({ china, metal, lid: chance(0.93) ? 'down' : 'up' }) }), sinkS = sinks.map((q) => roll('homesink', { kinds: q.k, slots: { china, metal }, max: { w: q.w } }) || roll('homesink', { kinds: ['wall', 'pedestal'], slots: { china, metal }, max: { w: q.w } })).filter(Boolean);
    if (!sinkS.length) sinkS.push(roll('homesink', { kinds: ['wall'], taste: 'modern', strict: true, dims: { w: 0.5 }, slots: { metal: ['chrome', 'nickel', 'black'], finish: 'painted', face: 'shaker', top: 'marble' } }));
    // (first with room to stand at each; then, in the smallest baths, as close as they are really built)
    hunt: for (const near of [false, true]) for (const kind of kinds) {
      const base = roll('hometub', { kinds: [kind], slots: clean(Object.assign({}, look, china !== 'white' && kind !== 'alcove' ? { china: 'white' } : {})) });
      if (!base) continue;
      for (const w of ways(kind)) {
        const s = Object.assign({}, base, { side: w.side }); if (w.w) s.w = r3(w.w);
        if (R.F.problems(s).length) continue;
        const [a, b] = span(R, w.s), hw = s.w / 2, u = w.u === 'lo' ? a + hw + (kind === 'claw' ? 0.16 : 0.003) : w.u === 'hi' ? b - hw - (kind === 'claw' ? 0.16 : 0.003) : w.u === 'mid' ? (a + b) / 2 : w.u;
        const p = pose(R, s, w.s, u, kind === 'claw' ? 0.06 : 0);
        if (!free(R, p, near ? { win: true } : {})) continue; // (as a last way, under the window: old flats have it there)
        let st = null;
        if (w.stub) { const dp = s.d + 0.02, B = R.B, [c0, c1] = w.stub; st = w.s === 'n' ? [c0, B[1], c1, B[1] + dp] : w.s === 's' ? [c0, B[3] - dp, c1, B[3]] : w.s === 'w' ? [B[0], c0, B[0] + dp, c1] : [B[2] - dp, c0, B[2], c1]; if (!free(R, { rect: st, z0: 0, z1: R.H, x: 0, y: 0 }, {})) continue; }
        tub = lay(R, s, p, { role: 'tub', use: near ? 0.2 : 0.55 });
        if (st) { ctx.stubs.push([...st.map(r3), R.i]); R.occ.push({ rect: st, z0: 0, z1: R.H, fixed: true }); }
        if (joined(R)) {
          for (const sk of near ? [...sinkS, ...Array(9).fill(sinkS[sinkS.length - 1])] : sinkS) {
            const m1 = mark(R);
            sink = against(R, sk, { walls: wet, mixed: true, role: 'sink', use: near ? 0.42 : 0.52, score: (q) => (R.wet.has(q) ? 0 : 0.8) + (R.wins[q].length ? 0.5 : 0) + (near ? ctx.rnd() * 5 : 0), check: roomy(near ? 0.005 : 0.03), at: 'any' });
            if (sink) { wc = against(R, wcS, { mixed: true, role: 'toilet', use: near ? 0.42 : 0.52, score: (q) => (R.wet.has(q) ? 0 : 0.6), check: roomy(near ? 0.08 : 0.14), lowWin: true }); if (wc) break hunt; }
            back(R, m1);
          }
        }
        back(R, m0); tub = sink = wc = null;
      }
    }
    if (!tub) { // (nothing fits with a tub: the smallest shower there is, else none)
      sink = against(R, sinkS[sinkS.length - 1], { walls: wet, mixed: true, role: 'sink', use: 0.45 }); wc = against(R, wcS, { mixed: true, role: 'toilet', use: 0.45 });
      ctx.miss.push('bath: tub'); if (!sink) ctx.miss.push('bath: sink'); if (!wc) ctx.miss.push('bath: toilet');
    }
    const cab = { colors: { wood: H.painted } }, fin = { metal, finish: 'painted' };
    // over the sink: a glass, and a light over that
    if (sink) {
      const s = sink.occ.wall, u = alongX(s) ? sink.x : sink.y, w = sink.spec.w, two = sink.spec.kind === 'double';
      const glass = put1(R, [() => (two || chance(0.45) ? against(R, roll('bedgoods', { kinds: ['wallmirror', 'roundmirror'], slots: { finish: ['wood', 'painted', 'black'] }, max: { w: Math.max(0.62, w) }, dims: { h: 1.88 } }), { walls: [s], u, thin: true, role: 'mirror' }) : null), () => against(R, roll('bathgoods', { kinds: ['medicine', 'medlights'], slots: fin, max: { w: Math.max(0.55, w + 0.1) }, dims: { h: 1.86 } }), { walls: [s], u, thin: true, role: 'mirror' }), () => against(R, roll('bathgoods', { kinds: ['medicine'], slots: fin }), { near: mid(sink.occ.rect), mixed: true, thin: true, role: 'mirror' })]);
      if (glass && glass.spec.kind !== 'medlights') against(R, roll('walllamp', { kinds: ['bathglobes', 'bathtube'], slots: { finish: [H.metal], lit: 'on' }, max: { w: Math.max(0.6, w) }, dims: { h: 2.15 } }), { walls: [glass.occ.wall], u: alongX(glass.occ.wall) ? glass.x : glass.y, thin: true, role: 'light' });
      against(R, roll('bathgoods', { kinds: ['towelring'], slots: { metal } }), { walls: [s, ...SIDES.filter((q) => q !== s)], near: mid(sink.occ.rect), thin: true, role: 'towel', check: (p) => !sink || !hit(p.rect, sink.occ.rect, -0.02) || true });
      dress(R, sink, [['bathgoods', { kinds: ['cup'], slots: { metal } }], ['bathgoods', { kinds: ['tissue'] }]]);
    }
    if (wc) {
      const s = wc.occ.wall, u = alongX(s) ? wc.x : wc.y, high = wc.spec.kind === 'hightank';
      if (!high && chance(0.7)) put1(R, [() => (chance(0.5) ? place(R, roll('bathgoods', { kinds: ['overtoilet'], slots: fin, ...cab }), 0, 0, 0, { check: () => false }) : null), () => against(R, roll('bathgoods', { kinds: ['wallcab'], slots: fin, ...cab }), { walls: [s], u, with: [wc.occ], over: true, role: 'cabinet', pt: false })]);
      if (!against(R, roll('bathgoods', { kinds: ['paper'], slots: { metal } }), { near: alongX(s) ? [u, wc.occ.rect[s === 'n' ? 3 : 1]] : [wc.occ.rect[s === 'w' ? 2 : 0], u], mixed: true, thin: true, role: 'paper', check: (p) => Math.hypot(mid(p.rect)[0] - mid(wc.occ.rect)[0], mid(p.rect)[1] - mid(wc.occ.rect)[1]) < 0.75 })) against(R, roll('bathgoods', { kinds: ['paperstand'] }), { near: mid(wc.occ.rect), mixed: true, over: true, pt: false, role: 'paper' });
      against(R, roll('bathgoods', { kinds: ['brush'] }), { walls: [s], near: mid(wc.occ.rect), over: true, pt: false, role: 'brush' });
      if (taste === 'dated' && chance(0.6)) { const c = roll('bathgoods', { kinds: ['matcontour'] }), f = wc.occ.rect, a = A[s], q = turn([0, -1], a); place(R, c, mid(f)[0] + q[0] * 0.42, mid(f)[1] + q[1] * 0.42, a, { walk: true, role: 'mat' }); }
    }
    heat(R, ctx);
    if (R.area > 5.4 && !H.laundry && H.beds > 0 && chance(0.4)) { const l = against(R, roll2(ctx, 'laundry', { kind: ['stack'], coin: ['no'] }, 'home'), { mixed: true, at: 'corner', use: 0.7, role: 'laundry' }); if (l) H.laundry = 'bath'; }
    const tall = against(R, roll('bathgoods', { kinds: ['tallcab', 'ladder', 'towelrack', 'baskets', 'overtoilet'].filter((k) => k !== 'overtoilet'), slots: fin, ...cab }), { mixed: true, at: 'corner', use: 0.3, role: 'storage' });
    if (tub) {
      const s = tub.occ.wall, q = turn([0, -1], tub.a), f = tub.occ.rect, off = (alongX(s) ? f[3] - f[1] : f[2] - f[0]) / 2 + 0.33, ms = roll('bathgoods', { kinds: ['matplain', 'matround', 'matslat'] });
      if (ms) place(R, ms, mid(f)[0] + q[0] * off, mid(f)[1] + q[1] * off, tub.a, { walk: true, role: 'mat' });
      against(R, roll('bathgoods', { kinds: ['towelbar', 'towelhooks'], slots: { metal } }), { near: [mid(f)[0] + q[0] * 0.9, mid(f)[1] + q[1] * 0.9], mixed: true, thin: true, role: 'towel' }) || against(R, roll('bathgoods', { kinds: ['towelhooks'], slots: { metal } }), { mixed: true, thin: true, role: 'towel' });
    }
    if (R.area > 3.8 || !tall) against(R, roll('bathgoods', { kinds: ['wicker', 'clothbin', 'plasticbin'] }), { mixed: true, at: 'corner', pt: false, role: 'hamper' });
    against(R, roll('bathgoods', { kinds: ['basket'] }), { near: wc ? mid(wc.occ.rect) : mid(R.B), mixed: true, over: true, pt: false, role: 'basket' });
    if (chance(0.3)) against(R, roll('bathgoods', { kinds: ['scale'] }), { mixed: true, at: 'corner', walk: true, role: 'scale' });
  };
  // (a shop family's piece in a home: its own style's name)
  const roll2 = (ctx, fid, slots, style) => { const def = ctx.F.families[fid]; if (!def) return null; const s = ctx.F.roll(fid, Math.floor(ctx.rnd() * 1e9), Object.assign({}, def.styles[style] || {}, slots)); s.style = style; return s; };

  // ---- the kitchen's cabinets --------------------------------------------------------------------------------------------
  const DEEP = 0.66;
  // the lengths of wall a counter could stand on: [wall, from, to]
  const lengths = (R) => SIDES.flatMap((s) => {
    const [a, b] = span(R, s), B = R.B, out = []; let from = null;
    const bad = (u) => { const r = s === 'n' ? [u, B[1], u + 0.05, B[1] + DEEP] : s === 's' ? [u, B[3] - DEEP, u + 0.05, B[3]] : s === 'w' ? [B[0], u, B[0] + DEEP, u + 0.05] : [B[2] - DEEP, u, B[2], u + 0.05]; return R.keep.some((k) => hit(k, r)) || R.occ.some((k) => !k.walk && k.z0 < 2.1 && hit(k.rect, r)); };
    for (let u = a; u < b - 0.049; u += 0.05) { if (bad(u)) { if (from != null && u - from > 0.5) out.push([s, from, u]); from = null; } else if (from == null) from = u; }
    if (from != null && b - from > 0.5) out.push([s, from, b]);
    return out;
  });
  // widths for a line of modules in length L: the needed ones, then what is wanted while there is room, then stretched
  const WID = { fridge3: [0.84, 0.91], fridge2: [0.7, 0.83], fridge1: [0.54, 0.67], range2: [0.76, 0.76], range1: [0.52, 0.61], sink: [0.76, 0.91], base: [0.4, 0.9], drawers: [0.4, 0.6], dish: [0.61, 0.61], dish1: [0.46, 0.46], pantry: [0.47, 0.76], cooktop: [0.84, 0.91], vintage: [0.93, 1.0], pro: [0.78, 0.92] };
  const fill = (line, L) => {
    let on = line.filter((m) => !m.opt), sum = on.reduce((t, m) => t + WID[m.k][0], 0);
    if (sum > L + 1e-6) return null;
    for (const m of line.filter((q) => q.opt).sort((a, b) => a.opt - b.opt)) if (sum + WID[m.k][0] <= L) { on.push(m); sum += WID[m.k][0]; }
    on = line.filter((m) => on.includes(m)); const w = on.map((m) => WID[m.k][0]); let left = L - sum;
    for (let t = 0; t < 6 && left > 1e-4; t++) { const can = on.map((m, i) => (WID[m.k][1] - w[i] > 1e-4 ? i : -1)).filter((i) => i >= 0); if (!can.length) break; const e = left / can.length; for (const i of can) { const g = Math.min(e, WID[on[i].k][1] - w[i]); w[i] += g; left -= g; } }
    return on.map((m, i) => ({ k: m.k, w: Math.floor(w[i] * 1000) / 1000 }));
  };
  const kitchen = (R, ctx, most = 4.6) => {
    const { H, roll, pick, chance, rnd, F } = ctx, tight = R.area < 8 || H.beds === 0;
    const segs = lengths(R), ways = [], dishy = H.rich > 0.3 ? 2 : 9, RANGE = tight ? 'range1' : H.taste === 'modern' && H.rich > 0.6 ? pick(['range2', 'pro', 'cooktop']) : ['colonial', 'farmhouse'].includes(H.taste) && H.rich > 0.45 && chance(0.4) ? 'vintage' : 'range2', big = H.rich > 0.5 && R.area > 9;
    const wetOf = (s) => (R.wet.has(s) ? 1.6 : 0), hasWin = (s, a, b) => R.wins[s].some((w) => w.b > a && w.a < b);
    const line = (list) => list.filter(Boolean).map((q) => (typeof q === 'string' ? { k: q } : { k: q[0], opt: q[1] }));
    const FR = (small) => (small ? 'fridge1' : big ? 'fridge3' : 'fridge2');
    const add = (v, arms, corner) => { if (arms.every((m) => m.mods)) ways.push([v + rnd() * 1.6, arms, corner]); };
    for (const [s, a, b] of segs) {
      const L = Math.min(b - a, most);
      if (L >= 2.24) for (const flip of [0, 1]) for (const end of [0, 1]) {
        const sm = L < 2.95, rg = L < 2.6 ? 'range1' : RANGE, l = line([FR(sm), 'base', rg, ['drawers', 4], ['dish', dishy + 1], 'sink', ['base', 3], ['pantry', 6]]), mods = fill(l, L);
        // (it stands against whichever end of the wall is a corner)
        const from = end ? b : a, corner = end ? b > span(R, s)[1] - 0.03 : a < span(R, s)[0] + 0.03;
        if (mods && (corner || b - a - L < 0.2 || !segs.some((q) => q[0] === s && (q[1] < span(R, s)[0] + 0.03 || q[2] > span(R, s)[1] - 0.03)))) add(6 - Math.min(L, 4) * 1.1 - wetOf(s), [{ s, from, dir: end ? -1 : 1, mods: flip ? mods.slice().reverse() : mods }]);
      }
    }
    // round a corner
    for (const p of segs) for (const q of segs) {
      if (alongX(p[0]) === alongX(q[0])) continue;
      const pc = q[0] === (alongX(p[0]) ? 'w' : 'n') ? 0 : 1, qc = p[0] === (alongX(q[0]) ? 'w' : 'n') ? 0 : 1, sp = span(R, p[0]), sq = span(R, q[0]);
      if ((pc ? p[2] < sp[1] - 0.03 : p[1] > sp[0] + 0.03) || (qc ? q[2] < sq[1] - 0.03 : q[1] > sq[0] + 0.03)) continue;
      const La = Math.min(p[2] - p[1], most * 0.75) - 0.92, Lb = Math.min(q[2] - q[1], most * 0.75) - 0.92, fa = pc ? sp[1] - 0.92 : sp[0] + 0.92, fb = qc ? sq[1] - 0.92 : sq[0] + 0.92, da = pc ? -1 : 1, db = qc ? -1 : 1;
      const A1 = { s: p[0], from: fa, dir: da }, B1 = { s: q[0], from: fb, dir: db }, corner = { s: p[0], t: q[0], pc, qc }, v = 3.2 - Math.min(La + Lb + 1.8, 5) * 0.8 - wetOf(p[0]);
      const small = La + Lb < 3.1;
      // (p the sink's arm, q the range's; the fridge at the end of either)
      add(v, [{ ...A1, mods: fill(line([['base', 5], 'sink', ['dish', dishy], ['drawers', 6]]), La) }, { ...B1, mods: fill(line([['base', 3], small ? 'range1' : RANGE, ['base', 4], FR(small)]), Lb) }], corner);
      add(v + 0.6, [{ ...A1, mods: fill(line([['base', 5], 'sink', ['dish', dishy], ['base', 6], FR(small)]), La) }, { ...B1, mods: fill(line([['base', 3], small ? 'range1' : RANGE, ['drawers', 4], ['pantry', 7]]), Lb) }], corner);
    }
    // two lines facing each other
    for (const p of segs) for (const q of segs) {
      if (q[0] !== OPP[p[0]] || (alongX(p[0]) ? R.D : R.W) < 2 * DEEP + 0.95) continue;
      const La = Math.min(p[2] - p[1], 2.9), Lb = Math.min(q[2] - q[1], 2.9), end = (g, L) => (g[1] < span(R, g[0])[0] + 0.03 ? { s: g[0], from: g[1], dir: 1 } : g[2] > span(R, g[0])[1] - 0.03 ? { s: g[0], from: g[2], dir: -1 } : { s: g[0], from: g[1] + (g[2] - g[1] - L) / 2, dir: 1 });
      if ((alongX(p[0]) ? R.D : R.W) > 3.4) continue;
      add(5 - Math.min(La + Lb, 5.2) * 0.75 - wetOf(p[0]), [{ ...end(p, La), mods: fill(line([['drawers', 4], 'sink', ['dish', dishy], ['base', 3]]), La) }, { ...end(q, Lb), mods: fill(line([FR(La + Lb < 4), 'base', La + Lb < 4 ? 'range1' : RANGE, ['base', 4]]), Lb) }]);
    }
    // little room: the three needed things in a row, or on two walls that don't meet
    for (const [s, a, b] of segs) if (b - a >= 1.83) for (const flip of [0, 1]) { const l = line(['fridge1', 'range1', ['base', 1], 'sink']), L = Math.min(b - a, 2.6); add(11 - wetOf(s), [{ s, from: a + (b - a - L) * flip, dir: 1, mods: fill(flip ? l.reverse() : l, L) }]); }
    for (const p of segs) for (const q of segs) if (p[0] !== q[0]) { const La = Math.min(p[2] - p[1], 2), Lb = Math.min(q[2] - q[1], 2); add(13 - La - wetOf(p[0]), [{ s: p[0], from: p[1], dir: 1, mods: fill(line([['base', 1], 'sink']), La) }, { s: q[0], from: q[1], dir: 1, mods: fill(line(['range1', ['base', 1], 'fridge1']), Lb) }]); }
    // the kitchen's look, one for all of it
    const face = pick({ colonial: ['lip', 'shaker', 'lip'], farmhouse: ['shaker', 'bead'], midcentury: ['flat'], modern: ['flat', 'shaker'], dated: ['arch', 'lip', 'flat'] }[H.taste]), finish = face === 'arch' ? 'wood' : pick({ colonial: ['painted', 'painted', 'wood'], farmhouse: ['painted'], midcentury: ['wood', 'wood', 'painted'], modern: ['painted', 'painted', 'wood'], dated: ['wood', 'painted'] }[H.taste]);
    const pull = pick({ colonial: ['knob', 'bail'], farmhouse: ['cup', 'knob'], midcentury: ['wood', 'knob'], modern: ['bar'], dated: ['knob', 'bail'] }[H.taste]), top = H.rich < 0.35 ? 'laminate' : pick({ colonial: ['marble', 'granite', 'butcher'], farmhouse: ['butcher', 'quartz', 'butcher'], midcentury: ['laminate', 'quartz'], modern: ['quartz', 'granite', 'butcher'], dated: ['laminate', 'tile', 'laminate'] }[H.taste]);
    const sample = roll('kitcab', { kinds: ['base'], strict: true, taste: H.taste, slots: { face, finish, pull, top }, ownWood: true }) || roll('kitcab', { kinds: ['base'], ownWood: true, slots: { top } }), look = { face: sample.face, finish: sample.finish, pull: sample.pull }, K = { wood: sample.colors.wood, top: sample.colors.top, pull: sample.colors.pull };
    const appl = pick({ colonial: ['stainless', 'white'], farmhouse: ['white', 'stainless', 'cream'], midcentury: ['white', 'stainless'], modern: ['stainless', 'black', 'stainless'], dated: ['almond', 'white', 'gold', 'avocado'] }[H.taste]);
    const cab = (kind, w, more = {}) => roll('kitcab', { kinds: [kind], taste: H.taste, slots: Object.assign(['shelves', 'cart', 'block', 'end'].includes(kind) ? { finish: look.finish } : { ...look }, ['base', 'drawers', 'sink', 'corner', 'end', 'island'].includes(kind) ? { top: sample.top } : {}, more), dims: w ? { w } : {}, ownWood: true, colors: K });
    const spec = (k, w) => {
      if (k.startsWith('fridge')) return roll('homefridge', { kinds: k === 'fridge1' ? (H.taste === 'midcentury' || H.taste === 'farmhouse' ? ['retro', 'narrow'] : ['narrow']) : k === 'fridge2' ? ['top', 'bottom'] : ['french', 'side'], slots: k !== 'fridge1' || !['midcentury', 'farmhouse'].includes(H.taste) ? { appl: ['gold', 'avocado'].includes(appl) ? [appl, 'white'] : [appl], notes: H.who === 'family' ? ['drawings', 'calendar', 'notes'] : ['bare', 'notes', 'calendar'] } : {}, max: { w: w + 0.001 }, dims: { w } });
      if (k.startsWith('range') || ['cooktop', 'vintage', 'pro'].includes(k)) return roll('homerange', { kinds: k === 'range1' ? ['narrow'] : k === 'range2' ? ['gas', 'coil', 'smooth'] : [k], slots: Object.assign(k === 'vintage' ? {} : { appl: [appl, appl === 'cream' ? 'white' : appl] }, k === 'cooktop' ? { ...look, top: sample.top, appl: ['stainless', 'black'] } : {}), dims: { w }, ownWood: true, colors: k === 'cooktop' ? K : undefined }) || roll('homerange', { kinds: k === 'range1' ? ['narrow'] : ['gas', 'coil', 'smooth'], dims: { w } });
      if (k.startsWith('dish')) return (H.rich > 0.7 && k === 'dish' && roll('homedish', { kinds: ['panel'], slots: { ...look, top: sample.top }, ownWood: true, colors: K })) || roll('homedish', { kinds: [k === 'dish1' ? 'narrow' : 'full'], slots: { appl: ['stainless', 'white', 'black', 'almond'].includes(appl) ? appl : 'white', top: sample.top }, ownWood: true, colors: K });
      if (k === 'sink') return cab('sink', w, { sink: { colonial: ['drainboard', 'double', 'single'], farmhouse: ['apron', 'double'], midcentury: ['single', 'double'], modern: ['single', 'apron'], dated: ['double'] }[H.taste] });
      return cab(k, w);
    };
    ways.sort((a, b) => a[0] - b[0]);
    const m0 = mark(R);
    let done = null;
    for (const [, arms, corner] of ways.slice(0, 40)) {
      let ok = true; const out = [];
      if (corner) {
        const s = corner.s, t = corner.t, x1 = (alongX(s) ? corner.pc : corner.qc), y1 = (alongX(s) ? corner.qc : corner.pc), a = x1 && y1 ? 0 : !x1 && y1 ? HP : !x1 ? Math.PI : -HP; void t;
        const c = cab('corner'), fp = fpOf(c), r0 = boxAt(fp.mn, fp.mx, 0, 0, a), x = x1 ? R.B[2] - r0[2] : R.B[0] - r0[0], y = y1 ? R.B[3] - r0[3] : R.B[1] - r0[1], p = { x, y, z: 0, a, rect: [r0[0] + x, r0[1] + y, r0[2] + x, r0[3] + y], z0: 0, z1: fp.mx[2], wall: null };
        if (!free(R, p, { lowWin: true })) ok = false; else { const q = lay(R, c, p, { role: 'counter' }); q.corner = { a, x1, y1 }; out.push({ k: 'corner', p: q }); }
      }
      for (const m of arms) {
        let u = m.from;
        for (const { k, w } of m.mods) {
          if (!ok) break;
          const c = u + (m.dir * w) / 2; u += m.dir * w;
          // (nothing hot or tall before a window; the sink likes one)
          if ((k.startsWith('fridge') || k === 'pantry' || k.startsWith('range') || ['cooktop', 'vintage', 'pro'].includes(k)) && hasWin(m.s, c - w / 2 - 0.02, c + w / 2 + 0.02)) { ok = false; break; }
          const s = spec(k, w); if (!s) { ok = false; break; }
          const p = pose(R, s, m.s, c, 0);
          if (!free(R, p, { lowWin: true, into: 0.012, over: true })) { ok = false; break; }
          const main = k === 'sink' || k.startsWith('range') || k.startsWith('fridge') || ['cooktop', 'vintage', 'pro'].includes(k);
          out.push({ k, w, s: m.s, u: c, p: lay(R, s, p, { role: main ? k.replace(/\d$/, '').replace(/cooktop|vintage|pro/, 'range') : k, use: 0.85, pt: main ? undefined : false }) });
        }
        if (!ok) break;
      }
      if (ok && joined(R)) { done = out; break; }
      back(R, m0);
    }
    if (!done) { ctx.miss.push(R.kind + ': cabinets'); return null; }
    // ---- over the counter
    const over = pick(H.taste === 'farmhouse' || H.taste === 'modern' ? ['upper', 'mixed', 'upper'] : ['upper', 'upper', 'mixed']), glass = chance({ colonial: 0.5, farmhouse: 0.4, midcentury: 0.15, modern: 0.15, dated: 0.1 }[H.taste]);
    const hood = H.taste === 'modern' ? ['chimney'] : H.rich > 0.55 && ['colonial', 'farmhouse'].includes(H.taste) ? ['wood'] : ['under', 'micro', 'under'];
    for (const q of done) {
      if (q.k === 'corner') {
        const up = cab('uppercorner'); if (!up) continue; const { a, x1, y1 } = q.p.corner, fp = fpOf(up), r0 = boxAt(fp.mn, fp.mx, 0, 0, a), x = x1 ? R.B[2] - r0[2] : R.B[0] - r0[0], y = y1 ? R.B[3] - r0[3] : R.B[1] - r0[1], p = { x, y, z: 0, a, rect: [r0[0] + x, r0[1] + y, r0[2] + x, r0[3] + y], z0: fp.mn[2], z1: fp.mx[2] };
        if (free(R, p, { over: true })) lay(R, up, p, { role: 'upper' });
      } else if (q.k.startsWith('fridge')) { if (q.p.spec.h < 1.8 && q.w >= 0.62) against(R, cab('overfridge', q.w), { walls: [q.s], u: q.u, over: true, pt: false, role: 'upper' }); }
      else if (q.p.role === 'range') { const s = roll('homehood', { kinds: hood, slots: { appl: ['stainless', 'white', 'black', 'almond'].includes(appl) ? appl : 'white', finish: look.finish }, max: { w: q.w + 0.15 }, ownWood: true, colors: { wood: K.wood } }) || roll('homehood', { kinds: ['under'], max: { w: q.w + 0.02 } }); q.hood = against(R, s, { walls: [q.s], u: q.u, over: true, pt: false, role: 'hood', gap: 0 }) || against(R, roll('homehood', { kinds: ['under'], max: { w: q.w + 0.01 } }), { walls: [q.s], u: q.u, over: true, pt: false, role: 'hood' }); }
      else if (q.k !== 'pantry' && q.w >= 0.39) { const open = over === 'mixed' && q.w >= 0.62 && chance(0.6), s = cab(open ? 'shelves' : 'upper', q.w, open ? {} : { doors: glass && q.k === 'drawers' ? 'glass' : 'solid' }); against(R, s, { walls: [q.s], u: q.u, over: true, pt: false, role: 'upper' }); }
    }
    // ---- on it: each thing once
    const seen = new Set(), body = pick([['steel'], ['black', 'steel'], ['white'], ['red', 'steel'], ['cream', 'mint']]), one = (l, n = 1) => { const c = ctx.shuffle(l.filter((k) => !seen.has(k))).slice(0, n); c.forEach((k) => seen.add(k)); return c; };
    const MACH = ['toaster', 'drip', 'kettle', 'microwave', 'blender', 'mixer', 'toasteroven', 'slowcooker', 'ricecooker', ...(H.taste === 'modern' ? ['pod', 'airfryer', 'moka'] : [])], THING = ['knives', 'canisters', 'crock', 'boards', 'papertowel', 'spices', 'oils', 'cookbooks', 'breadbox', 'mugtree'];
    if (done.some((q) => q.hood && q.hood.spec.kind === 'micro')) seen.add('microwave');
    const tops = done.filter((q) => ['base', 'drawers', 'corner', 'dish'].includes(q.k));
    let mach = 2 + Math.round((1 - H.tidy) * 2 + (H.who === 'family' ? 1 : 0)); const need = ['microwave', 'drip', 'toaster'].filter((k) => !seen.has(k));
    ctx.shuffle(tops).forEach((q, i) => {
      const list = [];
      if (mach > 0) { const k = need.length && chance(0.8) ? need.shift() : one(MACH)[0]; if (k) { seen.add(k); list.push(['countermachines', { kinds: [k], slots: { body } }]); mach--; } }
      for (const k of one(THING, H.tidy > 0.75 ? (i % 2 ? 0 : 1) : q.w > 0.6 || q.k === 'corner' ? 2 : 1)) list.push(['counterthings', { kinds: [k] }]);
      dress(R, q.p, list);
    });
    const sinkQ = done.find((q) => q.k === 'sink'), rangeQ = done.find((q) => q.p.role === 'range'), fr = done.find((q) => q.k.startsWith('fridge'));
    if (sinkQ) {
      const z = 0.911, at = (dx, dy, s, role) => { if (!s) return; const f = fpOf(s), q = turn([dx, dy], sinkQ.p.a), p = { x: sinkQ.p.x + q[0], y: sinkQ.p.y + q[1], z, a: sinkQ.p.a, z0: z, z1: z + f.mx[2] }; p.rect = boxAt(f.mn, f.mx, p.x, p.y, p.a); lay(R, s, p, { top: true, role }); };
      at((sinkQ.w / 2 - 0.13) * (chance(0.5) ? 1 : -1), 0.25, roll('counterthings', { kinds: ['soap'] }), 'soap');
      const n = tops.find((q) => q.s === sinkQ.s && Math.abs(Math.abs(q.u - sinkQ.u) - (q.w + sinkQ.w) / 2) < 0.02 && q.w > 0.45); if (n && (!done.some((q) => q.k.startsWith('dish')) || chance(0.4))) dress(R, n.p, [['counterthings', { kinds: ['dishrack'], fwd: 0.5 }]]);
      const f = turn([0, -1], sinkQ.p.a), mat = roll('kitchengoods', { kinds: ['sinkmat'] }); if (mat && chance(0.6)) place(R, mat, mid(sinkQ.p.occ.rect)[0] + f[0] * 0.6, mid(sinkQ.p.occ.rect)[1] + f[1] * 0.6, sinkQ.p.a, { walk: true, role: 'mat' });
    }
    if (rangeQ) for (const [k, dx, dy] of ctx.shuffle([['teakettle', -0.17, 0.14], ['pot', 0.17, 0.14], ['skillet', 0.02, -0.17]]).slice(0, H.tidy > 0.6 ? 1 : 2)) { const s = roll('counterthings', { kinds: [k] }); if (!s || rangeQ.w < 0.7) { if (!s || k === 'skillet') continue; } const f = fpOf(s), q = turn([rangeQ.w < 0.7 ? dx * 0.75 : dx, dy], rangeQ.p.a), z = 0.918, p = { x: rangeQ.p.x + q[0], y: rangeQ.p.y + q[1], z, a: rangeQ.p.a, z0: z, z1: z + f.mx[2] }; p.rect = boxAt(f.mn, f.mx, p.x, p.y, p.a); lay(R, s, p, { top: true, role: k }); }
    if (fr && !R.pieces.some((p) => p.room === R.i && p.spec.kind === 'overfridge') && chance(0.6)) dress(R, fr.p, [['counterthings', { kinds: [pick(['cereal', 'topbasket'])], fwd: 0.6 }]]);
    return done;
  };
  const kitchenRest = (R, ctx) => {
    const { H, roll, pick, chance } = ctx;
    against(R, roll('kitchengoods', { kinds: ['stepcan', 'swingcan'] }), { mixed: true, at: 'corner', pt: false, role: 'trash', over: false }) || against(R, roll('kitchengoods', { kinds: ['stepcan'], taste: H.taste }), { mixed: true, over: true, pt: false, role: 'trash' });
    if (H.rich > 0.3 && chance(0.4)) against(R, roll('kitchengoods', { kinds: ['recycling'] }), { mixed: true, at: 'corner', pt: false, role: 'recycling' });
    const wallKinds = ctx.shuffle(['clock', 'apron', ...(H.taste === 'farmhouse' ? ['chalkboard', 'platerack'] : []), ...(H.taste === 'modern' ? ['bagHook'] : []), 'potrack']);
    for (const k of wallKinds.slice(0, 2 + (R.area > 11 ? 1 : 0))) against(R, roll('kitchengoods', { kinds: [k] }), { mixed: true, thin: ['clock', 'apron', 'chalkboard'].includes(k), over: true, pt: false, role: k, at: k === 'clock' ? 'mid' : 'any' });
  };

  // ---- a table and its chairs -------------------------------------------------------------------------------------------------
  const table = (R, ctx, o = {}) => {
    const { H, roll, pick, chance, rnd } = ctx, painted = H.taste === 'farmhouse' && chance(0.35) || H.taste === 'colonial' && chance(0.1);
    const chairK = roll('diningchair', { kinds: { colonial: ['splat', 'windsor', 'ladder'], farmhouse: ['ladder', 'windsor', 'crossback'], midcentury: ['plywood', 'shell'], modern: ['parsons', 'shell', 'cafe', 'crossback', 'plywood'], dated: ['cane', 'ladder', 'windsor'] }[H.taste], taste: H.taste, slots: painted ? {} : { finish: ['wood', 'black'] } });
    const odd = (H.who === 'roommates' || H.who === 'student' || H.mixed) && chance(0.5);
    const sizes = o.sizes || ['large', 'standard', 'small'], tries = [];
    for (const z of sizes) tries.push({ kinds: { colonial: ['turned', 'oval', 'pedestal'], farmhouse: ['trestle', 'turned', 'pedestal'], midcentury: ['taper', 'tulip', 'oval'], modern: ['metal', 'glass', 'square', 'tulip'], dated: ['chrome', 'oval', 'square', 'glass'] }[H.taste], size: z });
    if (!o.formal) tries.push({ kinds: ['pedestal', 'square', 'tulip'], size: 'small' }, { kinds: ['bistro', 'dropleaf'], size: 'small' });
    const [bx0, by0, bx1, by1] = o.box || R.B, m0 = mark(R);
    for (const t of tries) {
      const s = roll('diningtable', { kinds: t.kinds, slots: { size: t.size } }); if (!s) continue;
      const places = (R.F.build(s, 1).meta.places || []), fp = fpOf(s), want = o.want || (H.who === 'family' ? 6 : 4), cand = [];
      const long = R.W > R.D ? 0 : HP, c0 = o.near || [(bx0 + bx1) / 2, (by0 + by1) / 2];
      for (const a of s.w - s.d > 0.15 ? [long, HP - long] : [0]) for (let x = bx0 + 0.4; x < bx1 - 0.35; x += 0.12) for (let y = by0 + 0.4; y < by1 - 0.35; y += 0.12) cand.push([Math.hypot(x - c0[0], y - c0[1]) + (a === long ? 0 : 0.3) + rnd() * 0.25, x, y, a]);
      cand.sort((p, q) => p[0] - q[0]);
      // (first where every place at it can be sat at, then where enough of them can)
      for (const all of [true, false]) { let looks = 0; for (const [, x, y, a] of cand) {
        const p = { x, y, z: 0, a, rect: boxAt(fp.mn, fp.mx, x, y, a), z0: 0, z1: fp.mx[2] };
        if (!free(R, p, {})) continue;
        const cs = fpOf(chairK), seats = [];
        for (const pl of places) {
          const q = turn(pl.p, a), f = turn(pl.facing, a), ca = Math.atan2(f[0], -f[1]), cx = x + q[0] - f[0] * 0.14, cy = y + q[1] - f[1] * 0.14, r = boxAt(cs.mn, cs.mx, cx, cy, ca), out = [Math.min(r[0], r[0] - f[0] * 0.32), Math.min(r[1], r[1] - f[1] * 0.32), Math.max(r[2], r[2] - f[0] * 0.32), Math.max(r[3], r[3] - f[1] * 0.32)];
          if (free(R, { rect: out, z0: 0, z1: 1 }, { with: [] }) && !R.keep.some((k) => hit(k, r))) seats.push({ x: cx, y: cy, a: ca, r, end: Math.abs(pl.p[0]) > Math.abs(pl.p[1]) && s.w > s.d + 0.15 });
        }
        const enough = Math.min(places.length, o.least || (t.size === 'small' ? 2 : 4), want); if (seats.length < (all ? places.length : enough)) continue;
        if (++looks > 16) break;
        const use = seats.sort((p1, q1) => (p1.end ? 1 : 0) - (q1.end ? 1 : 0)).slice(0, want);
        if (!joined(R, [p.rect, ...use.map((q) => q.r)])) continue;
        const tb = lay(R, s, p, { role: 'table' });
        use.forEach((q) => { const c = odd ? roll('diningchair', { kinds: ['ladder', 'windsor', 'cane', 'plywood', 'crossback', 'shell'], taste: pick(FF.kit.TASTES) }) || chairK : chairK; lay(R, c, { x: q.x, y: q.y, z: 0, a: q.a + (H.tidy < 0.5 ? (rnd() - 0.5) * 0.3 : 0), rect: q.r, z0: 0, z1: 1 }, { role: 'chair' }); });
        R.table = tb;
        // (sitting down at it: nothing more within a chair's push)
        R.uses.push({ rect: grow(p.rect, 0.62) });
        const g = { runner: 1.3, places4: 1.3, places2: 0.7 }, set = ctx.shuffle([...(s.w > 1.35 ? ['runner', 'places4'] : []), ...(s.w < 1.3 ? ['places2'] : []), 'vase', 'teapot', 'mail', ...(H.taste === 'dated' || H.taste === 'farmhouse' ? ['susan'] : []), ...(s.w > 1.3 && H.tidy < 0.5 ? ['puzzle'] : []), 'BOWL', 'FLOWERS']); void g;
        const k = set[0]; dress(R, tb, [k === 'BOWL' ? ['livinggoods', { kinds: ['bowl'], mid: true, at: 0.5 }] : k === 'FLOWERS' ? ['livinggoods', { kinds: ['flowers'], mid: true, at: 0.5 }] : ['tablegoods', { kinds: [k], mid: true, at: 0.5 }], ...(H.tidy < 0.35 ? [['livinggoods', { kinds: [pick(['mugs', 'laptop', 'magazines'])], fwd: 0.3 }]] : [])]);
        return tb;
      } }
      back(R, m0);
    }
    return null;
  };
  // ---- a rug under what stands on it: as big as the floor there lets it be
  const rug = (R, ctx, x, y, a, kinds, o = {}) => {
    const { H, roll } = ctx, pat = { colonial: ['medallion', 'border'], farmhouse: ['stripe', 'plain', 'border', 'lattice'], midcentury: ['blocks', 'lattice', 'shag', 'stripe'], modern: ['plain', 'lattice', 'blocks', 'stripe'], dated: ['shag', 'medallion', 'border', 'plain'] }[H.taste];
    for (const k of kinds) for (let t = 0; t < 3; t++) { const s = roll('homerug', { kinds: [k], slots: ['large', 'medium', 'runner', 'small', 'round'].includes(k) ? { pattern: pat } : {}, max: o.max }) || roll('homerug', { kinds: [k], max: o.max }); if (!s) continue; const p = place(R, s, x, y, a, { walk: true, role: 'rug' }); if (p) return p; }
    return null;
  };
  // ---- a lamp and small things on a table by a seat or a bed
  const TL = { colonial: ['jar', 'candlestick', 'turned', 'buffet'], farmhouse: ['jug', 'turned', 'ceramic'], midcentury: ['gourd', 'globe', 'ceramic', 'turned'], modern: ['mushroom', 'globe', 'ceramic', 'desk'], dated: ['stained', 'jar', 'lava', 'gourd'] };
  const lampOn = (ctx, max, p = 0.7) => ['tablelamp', { kinds: TL[ctx.H.taste], slots: { finish: [ctx.H.metal, 'wood', 'white', 'bronze'], lit: lit(ctx, p) }, max: { w: max }, role: 'lamp' }];
  const floorLamp = (R, ctx, near, p = 0.75) => { const { H, roll } = ctx, tall = R.area > 14; for (let t = 0; t < 3; t++) { const s = roll('floorlamp', { slots: { lit: lit(ctx, p), finish: [H.metal, 'wood', 'white', 'black'] }, max: { w: tall ? 1.4 : 0.6 } }); if (!s) continue; const l = against(R, s, { near, mixed: true, gap: 0.04, over: false, pt: false, lowWin: false, role: 'lamp' }); if (l) return l; } return null; };
  const plantIn = (R, ctx, near) => { const { chance, pick } = ctx, bright = SIDES.some((s) => R.wins[s].length), def = ctx.F.families.plant; if (!def || !chance(bright ? 0.7 : 0.3)) return null; const s = ctx.F.roll('plant', Math.floor(ctx.rnd() * 1e9), { kind: [pick(['ficus', 'fiddle', 'rubber', 'snake', 'dracaena', 'monstera', 'lily'])], w: [0.2, 0.75], d: [0.2, 0.75], h: [0.6, 1.9] }); if (!s || s.w > 0.8 || fpOf(s).mount === 'ceiling') return null; const w = SIDES.flatMap((q) => R.wins[q]), at = near || (w.length ? (() => { const q = pick(w), c = (q.a + q.b) / 2 + (chance(0.5) ? 0.8 : -0.8), B = R.B; return q.side === 'n' ? [c, B[1]] : q.side === 's' ? [c, B[3]] : q.side === 'w' ? [B[0], c] : [B[2], c]; })() : null); return against(R, s, { near: at || undefined, mixed: true, at: 'corner', gap: 0.03, pt: false, role: 'plant' }); };
  // bookcases: one, or two or three of a kind side by side
  const books = (R, ctx, n = 1, o = {}) => {
    const { H, roll, pick, chance } = ctx, kinds = { colonial: ['crown', 'glass', 'plain'], farmhouse: ['plain', 'ladder', 'metal', 'crown'], midcentury: ['taper', 'plain'], modern: ['cube', 'metal', 'ladder', 'taper'], dated: ['laminate', 'glass', 'plain'] }[H.taste];
    let got = 0;
    for (let t = 0; t < 5 && got < n; t++) {
      const width = R.area < 11 || t > 2 ? ['thin', 'standard'] : ['thin', 'standard', 'wide'], s = roll('homebookcase', { kinds, slots: { height: o.height || (t > 3 ? 'small' : ['small', 'middle', 'tall', 'tall']), width, fill: H.tidy < 0.3 ? ['mixed', 'sparse'] : ['books', 'mixed', 'color', 'mixed'] } });
      const p = against(R, s, { mixed: true, use: 0.42, at: pick(['mid', 'corner', 'any']), role: 'bookcase', pt: false }); if (!p) continue;
      got++;
      if (s.h < 1.3) dress(R, p, [['bedgoods', { kinds: ['frames'] }], ['livinggoods', { kinds: ['houseplant'] }]]);
      for (let k = 1; k < 3 && got < n + 1 && chance(0.45); k++) { const u = (alongX(p.occ.wall) ? mid(p.occ.rect)[0] : mid(p.occ.rect)[1]) + (chance(0.5) ? 1 : -1) * k * (s.w + 0.004), s2 = Object.assign({}, s, { seed: s.seed + k, colors: Object.assign({}, s.colors, { seed: (s.colors.seed + k * 977) | 0 }) }); if (against(R, s2, { walls: [p.occ.wall], u, use: 0.42, role: 'bookcase', pt: false })) got++; }
    }
    return got;
  };

  // ---- sitting round the television, or the fire ---------------------------------------------------------------------------------
  const SOFA = { colonial: ['rolled', 'camel', 'chester'], farmhouse: ['slip', 'rolled'], midcentury: ['taper'], modern: ['track', 'taper', 'sectional'], dated: ['stuffed', 'woodarm', 'sectional'] };
  const CHAIR = { colonial: ['wing', 'club'], farmhouse: ['rocker', 'club', 'wing'], midcentury: ['lounge', 'shell'], modern: ['barrel', 'shell', 'slipper', 'lounge'], dated: ['recliner', 'papasan', 'rocker'] };
  const COFFEE = { colonial: ['turned', 'pedestal', 'plank'], farmhouse: ['plank', 'cross', 'turned'], midcentury: ['oval', 'shelf'], modern: ['glass', 'block', 'drum', 'cross', 'nesting'], dated: ['lift', 'glass', 'oval', 'turned'] };
  const SIDE = { colonial: ['tilt', 'drawer', 'shelf'], farmhouse: ['shelf', 'stump', 'narrow', 'drawer'], midcentury: ['taper', 'step', 'nest'], modern: ['cee', 'drum', 'glass', 'taper'], dated: ['step', 'glass', 'shelf'] };
  const lounge = (R, ctx, o = {}) => {
    const { H, roll, pick, chance, rnd } = ctx, small = o.small || R.area < 14, B = R.B;
    const cover = roll('homesofa', { kinds: [SOFA[H.taste][0]], taste: H.taste }), dressed = H.tidy > 0.8 ? ['pillows'] : ['pillows', 'both', 'throw'];
    const cloth = { pil: H.cloth, pil2: H.cloth2, throw: H.cloth }; void cover;
    const sofas = []; const futon = H.who === 'student' || (H.who === 'roommates' && chance(0.4));
    for (const [k, z] of [...(!small && R.area > 20 && SOFA[H.taste].includes('sectional') && chance(0.6) ? [['sectional', 'sofa']] : []), ...(futon ? [['futon', 'sofa']] : []), ...(small && chance(0.4) ? [] : [[null, 'sofa']]), [null, 'loveseat']]) { const s = roll('homesofa', { kinds: k ? [k] : SOFA[H.taste].filter((q) => q !== 'sectional'), slots: { size: z, dressed }, colors: cloth }) || roll('homesofa', { kinds: ['rolled', 'slip', 'taper'], slots: { size: z, dressed }, colors: cloth }); if (s) sofas.push(s); }
    const fire = !o.small && chance({ colonial: 0.3, farmhouse: 0.2, midcentury: 0.1, modern: 0.12, dated: 0.15 }[H.taste]) && R.area > 15, noTv = !fire && chance(0.05);
    const tvSize = small ? ['small', 'medium'] : H.rich > 0.6 ? ['large', 'medium'] : ['medium'], medias = [];
    if (fire) medias.push(roll('homehearth', { slots: { finish: ['painted', 'wood'] } }));
    for (let t = 0; t < 3; t++) medias.push(roll('mediaconsole', { kinds: ctx.F.families.mediaconsole.styles[H.taste].kind.filter((k) => k !== 'corner' && k !== 'armoire' && (k !== 'wallunit' || (R.area > 17 && !t))), max: { w: t > 1 ? 1.32 : small ? 1.55 : 2.7 }, taste: H.taste }) || roll('mediaconsole', { kinds: ['doors'], max: { w: 1.4 } }));
    const m0 = mark(R), ways = [];
    for (const ms of medias.filter(Boolean)) for (const s of SIDES) {
      const [a, b] = span(R, s), hw = ms.w / 2 + 0.02; if (b - a < 2 * hw) continue;
      for (let u = a + hw; u <= b - hw + 0.001; u += 0.2) for (const sf of sofas) ways.push([medias.indexOf(ms) * 0.8 + sofas.indexOf(sf) * 1.1 + Math.abs(u - (a + b) / 2) * 0.25 + rnd() * 1.6 + (R.wins[OPP[s]].length ? 0 : 0.2), ms, s, u, sf]);
    }
    ways.sort((p, q) => p[0] - q[0]);
    let media = null, sofa = null, looks = 0;
    for (const [, ms, s, u, sf] of ways) {
      const p = pose(R, ms, s, u, 0), room = alongX(s) ? R.D : R.W, md = fpOf(ms).mx[1] - fpOf(ms).mn[1], sd = fpOf(sf).mx[1] - fpOf(sf).mn[1];
      // (the television on it too: nothing that high before a window)
      if (!free(R, Object.assign({}, p, { z1: Math.max(p.z1, 1.35) }), {})) continue;
      if (++looks > 160) break;
      const dirIn = turn([0, -1], p.a), gap = room - md - sd, wallS = OPP[s], far = gap <= 3.9 ? null : 2.3 + rnd() * 0.6;
      if (gap < 1.35) continue;
      // the sofa across from it: against the far wall, or out in the room with its back to the rest
      const spots = [];
      if (far == null || o.wallOnly) for (const du of [0, 0.2, -0.2, 0.45, -0.45]) spots.push([wallS, u + du]); else for (const g of [far, far + 0.35, far - 0.4]) spots.push([null, g]);
      let sp = null;
      for (const [w, v] of spots) {
        if (w) sp = pose(R, sf, w, v, R.wins[w].some((q) => q.b > v - sf.w / 2 && q.a < v + sf.w / 2) ? 0.07 : 0.02);
        else { const dd = md + v + sd / 2, bx = s === 'n' ? [u, B[1] + dd] : s === 's' ? [u, B[3] - dd] : s === 'w' ? [B[0] + dd, u] : [B[2] - dd, u], fp = fpOf(sf), a = A[wallS]; sp = { x: bx[0], y: bx[1], z: 0, a, rect: boxAt(fp.mn, fp.mx, bx[0], bx[1], a), z0: 0, z1: fp.mx[2], wall: wallS, floats: true }; }
        if (free(R, sp, { lowWin: true }) && !hit(sp.rect, p.rect)) break; sp = null;
      }
      if (!sp) continue;
      const lane = [Math.min(p.rect[0], sp.rect[0]), Math.min(p.rect[1], sp.rect[1]), Math.max(p.rect[2], sp.rect[2]), Math.max(p.rect[3], sp.rect[3])], mu = alongX(s) ? [Math.max(p.rect[0], sp.rect[0]), lane[1], Math.min(p.rect[2], sp.rect[2]), lane[3]] : [lane[0], Math.max(p.rect[1], sp.rect[1]), lane[2], Math.min(p.rect[3], sp.rect[3])];
      if (R.occ.some((k) => !k.walk && hit(k.rect, mu, 0.02))) continue; // (something stands between them)
      if (!joined(R, [p.rect, sp.rect])) continue;
      void dirIn;
      media = lay(R, ms, p, { role: ms.family === 'homehearth' ? 'fireplace' : 'media' }); sofa = lay(R, sf, sp, { role: 'sofa' });
      R.uses.push({ rect: mu, by: 'view' });
      break;
    }
    if (!sofa) { // (no room for the two across from each other: the sofa where it fits, the television on a wall of its own)
      back(R, m0);
      for (const sf of sofas.slice().reverse()) if ((sofa = against(R, sf, { mixed: true, use: 0.55, lowWin: true, gap: 0.03, role: 'sofa', at: 'mid' }))) break;
      if (!sofa) for (const k of [CHAIR[H.taste], ['slipper', 'club']]) if ((sofa = against(R, roll('homechair', { kinds: k }), { mixed: true, use: 0.45, lowWin: true, role: 'sofa' }))) break;
      media = against(R, roll('mediaconsole', { kinds: ['doors', 'shelves', 'metal', 'slide'], max: { w: 1.4 } }), { mixed: true, use: 0.4, role: 'media', check: (p) => free(R, Object.assign({}, p, { z1: 1.35 }), {}) });
      if (!sofa) ctx.miss.push(R.kind + ': sofa');
    }
    if (media) {
      const s = media.occ.wall, u = alongX(s) ? mid(media.occ.rect)[0] : mid(media.occ.rect)[1], f = fpOf(media.spec), tops = f.surfaces.slice().sort((a, b) => b.rect[2] - b.rect[0] - (a.rect[2] - a.rect[0])), top = tops[0], hearth = media.role === 'fireplace';
      let tv = null;
      if (hearth) { if (chance(0.5)) tv = against(R, roll('hometv', { slots: { size: ['medium', 'small'], mount: 'wall', show: 'off' }, dims: { h: 2.2 } }), { walls: [s], u, thin: true, role: 'tv' }); }
      else if (!noTv && top) {
        const wt = top.rect[2] - top.rect[0], onWall = ['floating', 'shelves', 'metal'].includes(media.spec.kind) && chance(0.6), show = ['off', 'off', 'off', 'hills', 'news', 'game'];
        if (onWall) tv = against(R, roll('hometv', { slots: { size: tvSize, mount: 'wall', show }, max: { w: wt + 0.1 } }), { walls: [s], u, thin: true, role: 'tv', with: [media.occ] });
        if (!tv) for (const z of [...tvSize, 'small']) { const t = roll('hometv', { slots: { size: z, mount: ['foot', 'feet'], show }, max: { w: wt - 0.04 } }); if (!t) continue; const q = turn([(top.rect[0] + top.rect[2]) / 2, (top.rect[1] + top.rect[3]) / 2 + 0.03], media.a), f2 = fpOf(t), z0 = top.z + 0.001, p = { x: media.x + q[0], y: media.y + q[1], z: z0, a: media.a, z0, z1: z0 + f2.mx[2] }; p.rect = boxAt(f2.mn, f2.mx, p.x, p.y, p.a); tv = lay(R, t, p, { top: true, role: 'tv' }); R.occ.push({ rect: p.rect, z0, z1: p.z1, piece: tv, small: true }); break; }
      }
      const goods = ctx.shuffle([['livinggoods', { kinds: ['cablebox'], fwd: 0.6 }], ['livinggoods', { kinds: [pick({ midcentury: ['record'], dated: ['stereo', 'cablebox'], modern: ['soundbar', 'console'], farmhouse: ['houseplant'], colonial: ['candletray'] }[H.taste])], fwd: 0.4 }], ['livinggoods', { kinds: ['houseplant', 'flowers'], fwd: 0.6 }], ['bedgoods', { kinds: ['frames'], fwd: 0.6 }], ...(H.who !== 'elder' && H.who !== 'couple' ? [['livinggoods', { kinds: ['console'], fwd: 0.35 }]] : [])]);
      dress(R, media, hearth ? [['livinggoods', { kinds: ['candletray'], fwd: 0.6 }], ['bedgoods', { kinds: ['frames'], fwd: 0.7 }], ...(tv ? [] : [['bedgoods', { kinds: ['clock'], fwd: 0.7 }]])] : goods.slice(0, H.tidy > 0.7 ? 2 : 3));
      R.media = media; R.tv = tv;
    }
    if (sofa && sofa.spec.family === 'homesofa') {
      const s = sofa.occ.wall, a = sofa.a, fr = turn([0, -1], a), ax = turn([1, 0], a), c = mid(sofa.occ.rect), f = fpOf(sofa.spec), half = (f.mx[0] - f.mn[0]) / 2, front = (f.mx[1] - f.mn[1]) / 2, sect = sofa.spec.kind === 'sectional', sh = sect ? (sofa.spec.side === 'right' ? -0.35 : 0.35) : 0;
      R.sofa = sofa;
      // the coffee table a knee's width off it, the rug under both
      const clearTo = media ? Math.abs((mid(media.occ.rect)[0] - c[0]) * fr[0] + (mid(media.occ.rect)[1] - c[1]) * fr[1]) - front : 1.6;
      let ct = null; const m2 = { floats: sofa.occ };
      void m2;
      for (const z of clearTo > 2.0 ? (sect ? ['small', 'square'] : ['large', 'standard', 'square', 'small']) : ['standard', 'small']) {
        const t = roll('coffeetable', { kinds: COFFEE[H.taste], slots: { size: z }, max: { w: Math.min(1.5, half * 1.75), d: Math.max(0.6, clearTo - 1.0) } }); if (!t) continue;
        const tf = fpOf(t), dy = sect ? -front + 0.95 + 0.36 + (tf.mx[1] - tf.mn[1]) / 2 : front + 0.38 + (tf.mx[1] - tf.mn[1]) / 2; ct = place(R, t, c[0] + fr[0] * dy + ax[0] * sh, c[1] + fr[1] * dy + ax[1] * sh, a, { over: true, role: 'coffee table', with: sect ? [sofa.occ] : undefined });
        if (ct) { dress(R, ct, ctx.shuffle([['livinggoods', { kinds: ['remotes'], fwd: 0.3 }], ['livinggoods', { kinds: ['magazines'], fwd: 0.4 }], ['livinggoods', { kinds: ['bowl', 'flowers', 'candletray'], mid: true }], ['livinggoods', { kinds: ['mugs', 'coasters'], fwd: 0.35 }], ...(H.tidy < 0.5 && H.taste !== 'colonial' ? [['livinggoods', { kinds: ['laptop'], fwd: 0.3 }]] : [])]).slice(0, H.tidy > 0.75 ? 2 : 3)); break; }
      }
      const rd = front + 0.75; rug(R, ctx, c[0] + fr[0] * rd + ax[0] * sh, c[1] + fr[1] * rd + ax[1] * sh, a, H.taste === 'colonial' || H.taste === 'farmhouse' ? ['large', 'braided', 'medium', 'round'] : ['large', 'medium', 'round']);
      // a table at an end of it or both, with the lamp
      const ends = ctx.shuffle([1, -1]); let n = 0;
      for (const e of ends) {
        if (n && small && chance(0.5)) break; if (sect && e === (sofa.spec.side === 'right' ? 1 : -1) && chance(0.7)) continue;
        for (let t = 0; t < 3; t++) { const st = roll('sidetable', { kinds: SIDE[H.taste], max: { w: t ? 0.5 : 0.7 } }); if (!st) continue; const g = fpOf(st), dx = half + 0.05 + (g.mx[0] - g.mn[0]) / 2, dy = -front + (g.mx[1] - g.mn[1]) / 2 + 0.02, p = place(R, st, c[0] + ax[0] * dx * e + fr[0] * dy, c[1] + ax[1] * dx * e + fr[1] * dy, a, { lowWin: true, role: 'side table' }); if (p) { n++; dress(R, p, [lampOn(ctx, Math.min(st.w, st.d) + 0.04, 0.75), ...(chance(0.6) ? [['livinggoods', { kinds: ['coasters', 'mugs', 'remotes'], fwd: 0.25 }]] : [['bedgoods', { kinds: ['books'], fwd: 0.3 }]])]); break; } }
      }
      if (!n || chance(0.45)) floorLamp(R, ctx, [c[0] + ax[0] * (half + 0.4), c[1] + ax[1] * (half + 0.4)]);
      // chairs, turned to the talk
      const t0 = ct ? mid(ct.occ.rect) : [c[0] + fr[0] * 1.3, c[1] + fr[1] * 1.3], wantC = small ? 1 : R.area > 19 ? 2 : 1 + (chance(0.4) ? 1 : 0), ck = CHAIR[H.taste], pairK = roll('homechair', { kinds: ck, slots: { dressed: ['bare', 'pillow'] }, colors: { pil: H.cloth2 } });
      let nc = 0;
      for (const e of ctx.shuffle([1, -1])) {
        if (nc >= wantC || !pairK) break;
        for (const [dx, dy, da] of [[1.25, 0.25, 0.35], [1.4, 0.1, 0.2], [1.15, 0.7, 0.6], [1.5, -0.1, 0.1], [1.05, 0.95, 0.9]]) { const q = place(R, pairK, t0[0] + ax[0] * dx * e + fr[0] * dy, t0[1] + ax[1] * dx * e + fr[1] * dy, a + e * -(HP + da), { role: 'armchair', check: (p) => !media || !hit(p.rect, grow(media.occ.rect, 0.35)) }); if (q) { nc++; break; } }
      }
      if (!nc && !small) nc += against(R, pairK, { near: t0, mixed: true, use: 0.4, role: 'armchair', gap: 0.04 }) ? 1 : 0;
    }
    return { media, sofa };
  };
  const loungeRest = (R, ctx) => {
    const { H, roll, pick, chance } = ctx;
    books(R, ctx, R.area > 20 ? 2 : 1);
    const more = ctx.shuffle([...(H.taste === 'modern' || H.taste === 'midcentury' ? ['barcart'] : []), ...(H.taste === 'colonial' || H.taste === 'farmhouse' ? ['liquor'] : []), 'throws', 'throws', 'fishtank', 'discs', 'trunk', 'floorpillow', ...(R.area > 20 ? ['piano'] : [])]);
    let left = R.area > 24 ? 3 : R.area > 15 ? 2 : 1;
    for (const k of more) { if (!left) break; if (k === 'discs' && H.taste !== 'dated') continue; if (k === 'fishtank' && !chance(0.35)) continue; const s = k === 'trunk' ? roll('bedgoods', { kinds: ['trunk'] }) : roll('livinggoods', { kinds: [k] }); const p = against(R, s, { mixed: true, use: k === 'piano' ? 0.75 : k === 'throws' || k === 'floorpillow' ? 0 : 0.35, pt: false, role: k, lowWin: true }); if (p) { left--; if (k === 'piano') { const f = turn([0, -1], p.a), b = roll('livinggoods', { kinds: ['pianobench'] }); place(R, b, p.x + f[0] * 0.55, p.y + f[1] * 0.55, p.a, { over: true, role: 'bench' }); } if (['trunk', 'piano', 'liquor'].includes(k)) dress(R, p, [['bedgoods', { kinds: ['frames'] }], ['livinggoods', { kinds: ['houseplant', 'candletray'] }]]); } }
    plantIn(R, ctx); if (R.area > 18) plantIn(R, ctx);
    if (!R.pieces.some((p) => p.room === R.i && /lamp$/.test(p.spec.family) && p.spec.lit === 'on')) floorLamp(R, ctx, mid(R.B), 1);
  };
  const deskIn = (R, ctx, o = {}) => {
    const { H, roll, pick, chance } = ctx;
    const D = roll('homedesk', { max: o.max }), p = against(R, D, { mixed: true, use: 0.72, role: 'desk', lowWin: true, at: o.at || 'mid', score: (s) => (R.wins[s].length ? -0.5 : 0) });
    if (!p) return null;
    const f = turn([0, -1], p.a), fp = fpOf(D), dep = -fp.mn[1], ch = roll('deskchair', {}) || roll('diningchair', { kinds: ['windsor', 'plywood', 'ladder', 'shell'] }), cf = fpOf(ch), a = p.a + Math.PI + (H.tidy < 0.6 ? (ctx.rnd() - 0.5) * 0.7 : 0), dd = dep + (cf.mx[1] - cf.mn[1]) / 2 - 0.1;
    place(R, ch, p.x + f[0] * dd, p.y + f[1] * dd, a, { over: true, role: 'desk chair' });
    if (D.kind !== 'secretary') dress(R, p, [['homeoffice', { kinds: [H.who === 'elder' ? 'papers' : pick(['laptop', 'monitor', 'monitor'])], fwd: 0.45, at: 0.5 }], ['tablelamp', { kinds: ['desk', 'banker'], slots: { lit: lit(ctx, 0.6) }, at: 0.02, role: 'lamp' }], ['homeoffice', { kinds: ['pencils', 'papers', 'printer'] }], ['bedgoods', { kinds: ['frames', 'books'] }]]);
    return p;
  };

  // ---- the bedroom -------------------------------------------------------------------------------------------------------------------
  const BED = { colonial: ['panel', 'post', 'spindle', 'sleigh', 'tufted'], farmhouse: ['iron', 'panel', 'spindle'], midcentury: ['platform', 'bookcase', 'panel'], modern: ['platform', 'tufted', 'bookcase'], dated: ['panel', 'sleigh', 'bookcase', 'frame'] };
  const bedIn = (R, ctx, sizes, o = {}) => {
    const { H, roll, pick, chance } = ctx, colors = { cover: H.cloth, cover2: H.cloth2 }, bedding = H.tidy < 0.25 ? ['unmade', 'duvet'] : H.tidy < 0.5 ? ['duvet', 'unmade', 'quilt', 'blanket'] : undefined;
    const frame = H.who === 'student' || H.rich < 0.12 ? ['frame', 'platform'] : BED[H.taste];
    // (now and then, where the taste is an old one, a water bed)
    const wet = ['dated', 'midcentury'].includes(H.taste) && frame === BED[H.taste] && chance(H.taste === 'dated' ? 0.22 : 0.12);
    for (const z of sizes) for (const at of ['mid', 'corner']) {
      const s = (wet && (z === 'queen' || z === 'king') && roll('homebed', { kinds: ['water'], slots: { size: z, bedding: ['blanket', 'blanket', 'unmade'] }, colors: chance(0.6) ? colors : {} })) || roll('homebed', { kinds: frame.filter((k) => z !== 'king' || !['spindle', 'iron', 'bookcase', 'frame'].includes(k)), slots: Object.assign({ size: z }, bedding ? { bedding } : {}), colors: chance(0.6) ? colors : {} }) || roll('homebed', { kinds: ['panel', 'platform', 'frame'], slots: { size: z } });
      if (!s) continue;
      const wide = z === 'queen' || z === 'king', w = s.w, side = (p) => { // (a way in on both sides of a big bed, on one of a narrow one)
        const v = alongX(p.wall), r = p.rect, B = R.B, lo = v ? r[0] - B[0] : r[1] - B[1], hi = v ? B[2] - r[2] : B[3] - r[3], cl = (e) => { const q = v ? (e ? [r[2], r[1], r[2] + 0.55, r[3]] : [r[0] - 0.55, r[1], r[0], r[3]]) : e ? [r[0], r[3], r[2], r[3] + 0.55] : [r[0], r[1] - 0.55, r[2], r[1]]; return !R.occ.some((k) => !k.walk && hit(k.rect, q, 0.05)); };
        const okL = lo > 0.55 && cl(0), okH = hi > 0.55 && cl(1); if (at === 'mid' && wide) return okL && okH; return (okL && (hi < 0.1 || hi > 0.4)) || (okH && (lo < 0.1 || lo > 0.4)); };
      const p = against(R, s, { mixed: true, at, use: 0.45, lowWin: s.h < 1.24 || undefined, gap: 0.02, role: 'bed', check: side, score: (q) => (R.wins[q].length ? 0.5 : 0) + (R.doors.some((d) => d.side === q) ? 0.3 : 0), ...o });
      if (p) { void w; return p; }
    }
    return null;
  };
  const byBed = (R, ctx, bed, n) => {
    const { H, roll, chance, pick } = ctx, a = bed.a, ax = turn([1, 0], a), bk = turn([0, 1], a), c = mid(bed.occ.rect), f = fpOf(bed.spec), half = (f.mx[0] - f.mn[0]) / 2, hd = (f.mx[1] - f.mn[1]) / 2, got = [];
    const s = roll('nightstand', { slots: { finish: bed.spec.finish === 'painted' ? ['painted', 'wood'] : ['wood', 'painted'] } });
    for (const e of ctx.shuffle([1, -1])) {
      if (got.length >= n || !s) break;
      const wallS = bed.occ.wall;
      for (const st of [s, roll('nightstand', { kinds: ['stool', 'round', 'crate'], max: { w: 0.44 } })]) { if (!st) continue; const g = fpOf(st), dx = half + 0.05 + (g.mx[0] - g.mn[0]) / 2, u = alongX(wallS) ? c[0] + ax[0] * dx * e : c[1] + ax[1] * dx * e, p = against(R, st, { walls: [wallS], u, pt: false, lowWin: true, gap: 0.01, role: 'nightstand', over: true }); if (p) { got.push(p); break; } }
    }
    void bk; void hd; void chance;
    got.forEach((p, i) => dress(R, p, [lampOn(ctx, Math.min(p.spec.w, p.spec.d) + 0.03, 0.7), ...ctx.shuffle([['bedgoods', { kinds: ['clock', 'radio'], fwd: 0.3 }], ['bedgoods', { kinds: ['books'], fwd: 0.3 }], ['bedgoods', { kinds: ['water'], fwd: 0.3 }], ['bedgoods', { kinds: ['phone'], fwd: 0.25 }]]).slice(0, i ? 1 : 2)]));
    if (!got.length || !got.some((p) => p.taken && p.taken.length)) { const w = bed.occ.wall, u = (alongX(w) ? c[0] : c[1]) + (alongX(w) ? ax[0] : ax[1]) * (half + 0.12) * pick([1, -1]); against(R, roll('walllamp', { kinds: ['swing', 'shaded'], slots: { finish: [H.metal], lit: lit(ctx, 0.7) } }), { walls: [w], u, over: true, pt: false, role: 'light', lowWin: true }); }
    return got;
  };
  const DRESS = [['bedgoods', { kinds: ['jewelry', 'perfume'], fwd: 0.6 }], ['bedgoods', { kinds: ['frames'], fwd: 0.75 }], ['livinggoods', { kinds: ['houseplant', 'flowers', 'candletray'], fwd: 0.6 }], ['bedgoods', { kinds: ['books'], fwd: 0.5 }]];
  RM.bed = (R, ctx) => {
    const { H, roll, pick, chance } = ctx, who = R.who || 'one', short = Math.min(R.W, R.D);
    let bed = null;
    if (who === 'baby' || who === 'child') {
      const kid = who === 'baby' ? ['crib'] : ctx.shuffle([...(R.area > 9 ? ['bunk'] : []), 'toddler', 'loft', 'twin']);
      for (const k of [...kid, 'twin']) { bed = k === 'twin' ? bedIn(R, ctx, ['twin']) : against(R, roll('kidbed', { kinds: [k] }), { mixed: true, at: 'corner', use: 0.6, lowWin: k === 'toddler' || k === 'crib', role: 'bed' }); if (bed) break; }
    } else if (who === 'guest') bed = (chance(0.4) && against(R, roll('homebed', { kinds: ['daybed'], taste: pick(['colonial', 'farmhouse']) }), { mixed: true, at: 'mid', use: 0.6, lowWin: true, role: 'bed' })) || bedIn(R, ctx, ['queen', 'full', 'twin']);
    else bed = bedIn(R, ctx, who === 'two' ? [...(H.rich > 0.6 && short > 3.4 ? ['king'] : []), 'queen', 'full'] : who === 'teen' ? ['full', 'twin'] : H.who === 'student' ? ['full', 'twin'] : ['queen', 'full', 'twin']);
    if (!bed) bed = bedIn(R, ctx, ['full', 'twin'], { check: null, use: 0.35 }) || against(R, roll('homebed', { kinds: ['frame', 'platform'], slots: { size: 'twin' }, taste: 'modern' }), { mixed: true, at: 'corner', use: 0.3, role: 'bed', lowWin: true });
    if (!bed) ctx.miss.push('bed: bed');
    const isBed = bed && bed.spec.family === 'homebed' && bed.spec.kind !== 'daybed';
    if (isBed) byBed(R, ctx, bed, bed.spec.size === 'twin' ? 1 : 2);
    // somewhere for the clothes: a chest or a dresser always, a wardrobe where there is no closet
    const closet = R.reach || R.doors.some((d) => d.other === 'closet');
    if (!closet) { const w = put1(R, [1.9, 1.3, 1.1].map((m) => () => against(R, roll('homewardrobe', { max: { w: m } }), { mixed: true, at: 'corner', use: 0.6, role: 'wardrobe' }))); if (!w) against(R, roll('homewardrobe', { kinds: ['rail'] }), { mixed: true, use: 0.4, role: 'wardrobe' }); }
    heat(R, ctx);
    const child = who === 'child' || who === 'baby', dr = put1(R, [() => (R.area > 11 && !child ? against(R, roll('homedresser', { kinds: ['wide', 'mirror', 'low', 'nine'] }), { mixed: true, at: 'mid', use: 0.6, role: 'dresser' }) : null), () => against(R, roll('homedresser', { kinds: ['tall', 'taper', 'double', 'small', 'lingerie'], slots: child ? { finish: ['painted', 'wood'] } : {} }), { mixed: true, at: 'any', use: 0.55, role: 'dresser' }), () => against(R, roll('homedresser', { kinds: ['small', 'lingerie', 'tall', 'taper'], max: { w: 0.72 } }), { mixed: true, use: 0.4, role: 'dresser' }), () => against(R, roll('homedresser', { kinds: ['lingerie'], min: { h: 0.9 } }), { mixed: true, use: 0.3, pt: false, role: 'dresser' })]);
    if (!dr && !R.reach) ctx.miss.push('bed: dresser');
    dress(R, dr, child ? [['bedgoods', { kinds: ['books'], fwd: 0.6 }], ['homeplay', { kinds: ['bear', 'blocks'], fwd: 0.6 }]] : [...(chance(0.4) ? [lampOn(ctx, 0.4, 0.5)] : []), ...ctx.shuffle(DRESS).slice(0, H.tidy > 0.7 ? 2 : 3)]);
    if (dr && dr.spec.h < 1.0 && !child && dr.spec.kind !== 'mirror') { const s = dr.occ.wall; against(R, roll('bedgoods', { kinds: ['wallmirror', 'roundmirror'], max: { w: dr.spec.w }, dims: { h: 1.92 } }), { walls: [s], u: alongX(s) ? dr.x : dr.y, thin: true, role: 'mirror' }); }
    // the rug: under the foot of a big bed, or beside a small one
    if (bed) {
      const c = mid(bed.occ.rect), f = turn([0, -1], bed.a), ax = turn([1, 0], bed.a), r = bed.occ.rect, half = alongX(bed.occ.wall) ? (r[2] - r[0]) / 2 : (r[3] - r[1]) / 2;
      if (isBed && bed.spec.size !== 'twin' && chance(0.7)) rug(R, ctx, c[0] + f[0] * 0.55, c[1] + f[1] * 0.55, bed.a, ['large', 'medium']); else if (chance(0.8)) for (const e of ctx.shuffle([1, -1])) if (rug(R, ctx, c[0] + ax[0] * (half + 0.5) * e, c[1] + ax[1] * (half + 0.5) * e, bed.a, H.taste === 'modern' || H.taste === 'midcentury' ? ['sheepskin', 'runner'] : ['runner', 'small'], { max: { d: 2.1 } })) break;
      if (isBed && bed.spec.size !== 'twin' && !child && chance(0.55)) { const L = alongX(bed.occ.wall) ? (r[3] - r[1]) / 2 : (r[2] - r[0]) / 2, s = roll('bedgoods', { kinds: ['trunk', 'cedar', 'bench', 'slatbench', 'blanketrack'], max: { w: half * 2 } }); if (s) { const g = fpOf(s), d = L + 0.04 + (g.mx[1] - g.mn[1]) / 2; place(R, s, c[0] + f[0] * d, c[1] + f[1] * d, bed.a, { over: true, role: 'bed end' }); } }
    }
    // what else there is room for, by who it is
    const kidsRoom = child || who === 'teen', extra = child ? ['toybox', 'floor', 'books', 'play'] : who === 'teen' || H.who === 'roommates' || H.who === 'student' ? ['desk', 'books', 'chair', 'mirror', 'hobby'] : ctx.shuffle(['chair', 'mirror', 'desk', 'wardrobe', 'hamper', 'hobby', 'books']);
    let left = Math.round((R.area - 7) / 2.6) + (kidsRoom ? 1 : 0);
    for (const k of extra) {
      if (left <= 0) break; let p = null;
      if (k === 'chair') p = against(R, roll('homechair', { kinds: { colonial: ['slipper', 'wing'], farmhouse: ['rocker', 'club'], midcentury: ['shell', 'lounge'], modern: ['slipper', 'barrel'], dated: ['slipper', 'papasan'] }[H.taste] }), { mixed: true, at: 'corner', use: 0.35, gap: 0.05, role: 'chair', lowWin: true });
      else if (k === 'mirror') p = against(R, roll('bedgoods', { kinds: ['leanmirror', 'cheval'] }), { mixed: true, at: 'corner', use: 0.45, role: 'mirror', pt: false });
      else if (k === 'desk') p = deskIn(R, ctx, { max: { w: 1.25 } });
      else if (k === 'books') p = books(R, ctx, 1, { height: child ? ['small', 'middle'] : undefined }) || null;
      else if (k === 'wardrobe' && R.area > 14 && H.rich > 0.5) p = against(R, roll('homewardrobe', {}), { mixed: true, at: 'corner', use: 0.6, role: 'wardrobe' });
      else if (k === 'hamper') p = against(R, roll('bathgoods', { kinds: ['wicker', 'clothbin'] }), { mixed: true, at: 'corner', pt: false, role: 'hamper' });
      else if (k === 'hobby') p = against(R, roll('homeplay', { kinds: ['guitar', 'mat', 'keyboard', 'sewing', 'easel', 'bike'] }), { mixed: true, at: 'corner', use: 0.3, pt: false, role: 'hobby' });
      else if (k === 'toybox') p = against(R, roll('homeplay', { kinds: ['toybox'] }), { mixed: true, use: 0.3, pt: false, role: 'toy box', lowWin: true });
      else if (k === 'play') p = against(R, roll('homeplay', { kinds: ['dollhouse', 'playkitchen'] }), { mixed: true, use: 0.3, pt: false, role: 'toy' });
      else if (k === 'floor') { const s = roll('homeplay', { kinds: ['blocks', 'train'] }); if (s) for (let t = 0; t < 14 && !p; t++) p = place(R, s, R.B[0] + 0.5 + ctx.rnd() * (R.W - 1), R.B[1] + 0.5 + ctx.rnd() * (R.D - 1), 0, { role: 'toys', walk: false }); }
      if (p) left--;
    }
    plantIn(R, ctx);
  };

  // ---- the rooms by name ----------------------------------------------------------------------------------------------------------------
  RM.kitchen = (R, ctx) => {
    kitchen(R, ctx); heat(R, ctx);
    if (R.area > 7.5) table(R, ctx, { sizes: R.area > 12 && !ctx.rooms.some((q) => q.kind === 'dining') ? ['standard', 'small'] : ['small'], want: 4 }) || foldTable(R, ctx);
    kitchenRest(R, ctx); laundryIn(R, ctx, 0.35);
    if (R.area > 13) against(R, ctx.roll('homehutch', { max: { w: 1.4 } }), { mixed: true, use: 0.45, role: 'hutch', pt: false }); else if (R.area > 9 && ctx.chance(0.5)) against(R, ctx.roll('kitcab', { kinds: ['cart'] }), { mixed: true, use: 0.4, role: 'cart', pt: false });
  };
  const foldTable = (R, ctx) => { const s = ctx.roll('diningtable', { kinds: ['fold'], taste: 'modern' }), p = against(R, s, { mixed: true, use: 0.6, role: 'table', pt: false }); if (!p) return null; const c = ctx.roll('diningchair', { kinds: ['cafe', 'plywood', 'ladder'] }), f = turn([0, -1], p.a), d = -fpOf(s).mn[1] + 0.14; place(R, c, p.x + f[0] * d, p.y + f[1] * d, p.a + Math.PI, { over: true, role: 'chair' }); return p; };
  const laundryIn = (R, ctx, chance) => { const { H } = ctx; if (H.laundry || H.beds < 1 || !ctx.chance(chance)) return; const p = against(R, roll2(ctx, 'laundry', { kind: ['stack'], coin: ['no'] }, 'home'), { mixed: true, at: 'corner', use: 0.7, role: 'laundry' }); if (p) H.laundry = R.kind; };
  RM.dining = (R, ctx) => {
    const { H, roll, chance } = ctx;
    const t = table(R, ctx, { sizes: ['large', 'standard', 'small'], formal: true, want: 6, least: 4 }) || table(R, ctx, { sizes: ['small'], want: 4, least: 2 });
    if (!t) ctx.miss.push('dining: table'); else if (chance(0.7)) rug(R, ctx, t.x, t.y, t.a, ['large', 'round', 'medium']);
    heat(R, ctx);
    const h = put1(R, [2, 1.4, 1.1].map((m) => () => against(R, roll('homehutch', { max: { w: m }, kinds: { colonial: ['glass', 'breakfront', 'plates'], farmhouse: ['plates', 'wire'], midcentury: ['low'], modern: ['metal'], dated: ['glass', 'breakfront'] }[H.taste] }), { mixed: true, at: 'mid', use: 0.4, role: 'hutch', pt: false })));
    if (!h || R.area > 10) { const s = put1(R, [2, 1.45].map((m) => () => against(R, roll('homeserve', { max: { w: m } }), { mixed: true, at: 'mid', use: 0.4, role: 'sideboard', pt: false }))); dress(R, s, [['tablelamp', { kinds: ['buffet', 'candlestick', 'globe'], slots: { lit: lit(ctx, 0.7) }, role: 'lamp' }], ['livinggoods', { kinds: ['flowers', 'bowl', 'candletray'] }], ['kitchengoods', { kinds: ['winerack'] }], ['bedgoods', { kinds: ['frames'] }]]); }
    if (chance(0.5)) against(R, roll('livinggoods', { kinds: ['barcart', 'liquor'] }), { mixed: true, at: 'corner', use: 0.3, role: 'bar', pt: false });
    plantIn(R, ctx);
  };
  RM.living = (R, ctx) => {
    lounge(R, ctx); heat(R, ctx);
    if (!ctx.rooms.some((q) => q.kind === 'dining') && !ctx.rooms.some((q) => q.table) && R.area > 15) table(R, ctx, { sizes: ['standard', 'small'], want: 4 });
    loungeRest(R, ctx);
    if (R.area > 18 && !ctx.rooms.some((q) => q.kind === 'study') && ctx.chance(0.5)) deskIn(R, ctx, { max: { w: 1.4 } });
  };
  RM.great = (R, ctx) => {
    const k = kitchen(R, ctx, 4.0);
    lounge(R, ctx);
    if (!ctx.rooms.some((q) => q.kind === 'dining')) { const s = k && k.find((q) => q.k === 'sink'), c = s ? mid(s.p.occ.rect) : mid(R.B), m = mid(R.B); table(R, ctx, { sizes: ['standard', 'small'], want: 4, near: [c[0] + (m[0] - c[0]) * 0.6, c[1] + (m[1] - c[1]) * 0.6] }) || foldTable(R, ctx); }
    heat(R, ctx); kitchenRest(R, ctx); loungeRest(R, ctx);
    if (R.area > 26 && !ctx.rooms.some((q) => q.kind === 'study') && ctx.chance(0.5)) deskIn(R, ctx, { max: { w: 1.4 } });
  };
  RM.studio = (R, ctx) => {
    const { H, chance, roll } = ctx;
    kitchen(R, ctx, 3.2);
    const bed = bedIn(R, ctx, ['queen', 'full', 'twin'], { use: 0.35, check: null }) || against(R, roll('homebed', { kinds: ['daybed'], taste: 'farmhouse' }), { mixed: true, use: 0.5, role: 'bed', lowWin: true });
    if (bed) { if (bed.spec.kind !== 'daybed') byBed(R, ctx, bed, 1); } else ctx.miss.push('studio: bed');
    lounge(R, ctx, { small: true }); heat(R, ctx);
    if (!ctx.rooms.some((q) => q.kind === 'closet')) against(R, roll('homewardrobe', { max: { w: 1.2 } }), { mixed: true, at: 'corner', use: 0.5, role: 'wardrobe' });
    against(R, roll('homedresser', { max: { w: 1.0 } }), { mixed: true, at: 'corner', use: 0.45, role: 'dresser' });
    table(R, ctx, { sizes: ['small'], want: 2 }) || foldTable(R, ctx);
    kitchenRest(R, ctx); if (chance(0.6)) deskIn(R, ctx, { max: { w: 1.2 } }); loungeRest(R, ctx); void H;
  };
  RM.study = (R, ctx) => {
    const { H, roll, chance } = ctx;
    if (!deskIn(R, ctx)) deskIn(R, ctx, { max: { w: 1.1 } }) || ctx.miss.push('study: desk');
    heat(R, ctx); books(R, ctx, 2);
    if (chance(0.5)) against(R, roll('homeplay', { kinds: ['guitar', 'sewing', 'easel', 'bike', 'keyboard', 'mat'] }), { mixed: true, use: 0.3, pt: false, role: 'hobby' });
    const c = against(R, roll('homechair', { kinds: CHAIR[H.taste] }), { mixed: true, at: 'corner', use: 0.3, gap: 0.05, role: 'chair', lowWin: true }); if (c) floorLamp(R, ctx, mid(c.occ.rect));
    rug(R, ctx, mid(R.B)[0], mid(R.B)[1], R.W > R.D ? 0 : HP, ['medium', 'braided', 'round'], { max: { w: 2 } });
    against(R, roll('homeoffice', { kinds: ['files'] }), { mixed: true, at: 'corner', pt: false, role: 'files' });
    plantIn(R, ctx);
  };
  // a closet: a rod of clothes, linen, or the broom's, by the room it opens on
  const stow = (R, ctx, box, side, kinds) => {
    // (its fittings along the back, the width of it)
    const w = alongX(side) ? box[2] - box[0] : box[3] - box[1], d = alongX(side) ? box[3] - box[1] : box[2] - box[0];
    for (const k of kinds) { const s = ctx.roll('homecloset', { kinds: [k], dims: { w: w - 0.02, d: Math.min(d - 0.02, 0.58) } }); if (!s || s.w > w - 0.004 || s.d > d) continue; const f = fpOf(s), a = A[side], r0 = boxAt(f.mn, f.mx, 0, 0, a), x = side === 'w' ? box[0] - r0[0] : side === 'e' ? box[2] - r0[2] : (box[0] + box[2]) / 2 - (r0[0] + r0[2]) / 2, y = side === 'n' ? box[1] - r0[1] : side === 's' ? box[3] - r0[3] : (box[1] + box[3]) / 2 - (r0[1] + r0[3]) / 2, p = { x, y, z: 0, a, rect: [r0[0] + x, r0[1] + y, r0[2] + x, r0[3] + y], z0: 0, z1: f.mx[2], wall: side }; return lay(R, s, p, { role: 'closet' }); }
    return null;
  };
  RM.closet = (R, ctx) => {
    const d = R.doors[0], from = d ? d.other : 'hall', H = ctx.H, sd = d ? d.side : 'n', W = R.W, D = R.D, across = d && alongX(d.side) ? W : D, deep = d && alongX(d.side) ? D : W; R.lamp = Math.min(W, D) > 0.9;
    if (!H.laundry && from !== 'bed' && across > 0.72 && deep > 0.82) { const s = roll2(ctx, 'laundry', { kind: ['stack'], coin: ['no'] }, 'home'), p = against(R, s, { walls: [OPP[sd], ...SIDES], at: 'corner', role: 'laundry', pt: false }); if (p) { H.laundry = 'closet'; ctx.stowed = (ctx.stowed || 0) + 1; return; } }
    const n = (ctx.stowed = (ctx.stowed || 0) + 1), kinds = from === 'bed' ? ['rods', 'rod'] : from === 'kitchen' ? ['pantry', 'broom'] : [['coats', 'linen'], ['linen', 'broom'], ['broom', 'bins']][(n - 1) % 3];
    if (Math.min(W, D) < 1.25) { stow(R, ctx, R.B, OPP[sd], kinds) || stow(R, ctx, R.B, OPP[sd], ['rod', 'linen', 'coats']); return; }
    // (one you walk into: down each side it has the depth for, a way in left between)
    const side = alongX(sd) ? ['w', 'e'] : ['n', 's']; let got = 0;
    for (const s of ctx.shuffle([OPP[sd], ...side])) for (const k of got ? ['linen', 'bins', 'rod'] : [...kinds, 'rod', 'linen']) {
      const w = (alongX(s) ? W : D) - 0.02, q = ctx.roll('homecloset', { kinds: [k], dims: { w: Math.min(w, 1.9), d: 0.5 } }), p = q && against(R, q, { walls: [s], role: 'closet', pt: false }); if (p) { got++; break; }
    }
  };
  RM.hall = (R, ctx) => {
    const { H, roll, chance } = ctx, front = R.doors.find((d) => d.front), long = R.W > R.D ? 0 : HP;
    heat(R, ctx);
    if (front) entry(R, ctx, front);
    const L = Math.max(R.W, R.D), S = Math.min(R.W, R.D);
    if (L > 2.2 && S > 0.9) { const s = roll('homerug', { kinds: ['runner'], max: { w: S - 0.24, d: L - 0.4 } }); if (s) place(R, s, mid(R.B)[0], mid(R.B)[1], long + HP, { walk: true, role: 'rug' }); }
    if (S > 1.35 || L > 3.4) { against(R, roll('homebookcase', { slots: { width: 'thin' }, max: { d: 0.3 } }), { mixed: true, use: 0.3, pt: false, role: 'bookcase' }); }
    void H; void chance;
  };
  // by the front door: coats, shoes, somewhere for the keys
  const entry = (R, ctx, d) => {
    if (ctx.entry) return; ctx.entry = true;
    const { H, roll } = ctx, B = R.B, at = d.side === 'n' ? [d.c, B[1]] : d.side === 's' ? [d.c, B[3]] : d.side === 'w' ? [B[0], d.c] : [B[2], d.c], o = { near: at, mixed: true, pt: false };
    const wide = Math.min(R.W, R.D) > 1.3;
    if (!(wide && ctx.chance(0.35) && against(R, roll('homeentry', { kinds: ['halltree', 'stand'] }), { ...o, role: 'coats', use: 0.3 }))) against(R, roll('homeentry', { kinds: ['hooks'] }), { ...o, role: 'coats', over: true });
    if (H.tidy < 0.3) against(R, roll('homeentry', { kinds: ['shoeheap'] }), { ...o, role: 'shoes', over: true }) ; else against(R, roll('homeentry', { kinds: ['shoerack', 'shoetray', 'cubby'] }), { ...o, role: 'shoes', over: true });
    if (wide || R.kind !== 'hall') { const t = against(R, roll('homeentry', { kinds: ['console', 'halfround'] }), { ...o, role: 'entry table', use: 0.35 }); dress(R, t, [['homeentry', { kinds: ['keybowl'], fwd: 0.5 }], ['tablegoods', { kinds: ['mail'], fwd: 0.5 }], lampOn(ctx, 0.32, 0.8)]); }
    against(R, roll('homeentry', { kinds: ['umbrellas'] }), { ...o, role: 'umbrellas' });
    const s = roll('homeentry', { kinds: ['doormat'] }), f = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[d.side]; if (s) place(R, s, at[0] + f[0] * 0.42, at[1] + f[1] * 0.42, A[d.side], { walk: true, role: 'mat' });
  };

  // ---- what every room has ------------------------------------------------------------------------------------------------------------------
  const CEIL = {
    living: { colonial: ['semiflush', 'chandelier', 'fan'], farmhouse: ['fan', 'semiflush', 'hoop', 'pendant'], midcentury: ['sputnik', 'bubble', 'drum'], modern: ['drum', 'track', 'fan', 'paper'], dated: ['fan', 'swag', 'dome', 'track'] },
    bed: { colonial: ['semiflush', 'fan', 'drum'], farmhouse: ['fan', 'semiflush', 'dome'], midcentury: ['bubble', 'drum', 'dome'], modern: ['paper', 'drum', 'disc', 'fan'], dated: ['fan', 'dome', 'semiflush'] },
    kitchen: { colonial: ['school', 'semiflush'], farmhouse: ['school', 'dome', 'semiflush'], midcentury: ['dome', 'drum'], modern: ['track', 'disc'], dated: ['dome', 'track', 'fan'] },
    table: { colonial: ['chandelier', 'stained'], farmhouse: ['hoop', 'pendant', 'chandelier'], midcentury: ['sputnik', 'bubble'], modern: ['pendant', 'drum', 'sputnik'], dated: ['stained', 'chandelier', 'swag'] },
    plain: { colonial: ['dome', 'school', 'semiflush'], farmhouse: ['school', 'dome'], midcentury: ['dome'], modern: ['disc'], dated: ['dome'] },
  };
  const ceil = (R, ctx, x, y, set, on, low) => {
    const { H, roll } = ctx, finish = { slots: { finish: [H.metal, H.metal === 'nickel' ? 'white' : H.metal], lit: on ? 'on' : 'off' } };
    for (const kinds of [CEIL[set][H.taste], CEIL.plain[H.taste], ['dome', 'disc']]) for (let t = 0; t < 3; t++) {
      const s = roll('ceilinglamp', Object.assign({ kinds, colors: undefined }, finish)); if (!s) continue;
      const most = R.H - (low || 2.12); if (s.h > most) { const g = ctx.F.families.ceilinglamp.dims.h, r = typeof g === 'function' ? g(s) : g; if (r[0] > most) continue; s.h = r3(most); }
      const p = place(R, s, x, y, 0, { z: R.H - s.h, role: 'ceiling light', over: true }); if (p) return p;
    }
    return null;
  };
  // (light through the shut door is no light: each room its own, and on: no daylight comes in from the map)
  const lights = (R, ctx) => {
    const c = mid(R.B), k = R.kind;
    if (k === 'closet') { if (R.lamp) { const s = ctx.roll('ceilinglamp', { kinds: ['bulb', 'dome'], slots: { lit: 'on' }, taste: 'dated' }); if (s) place(R, s, c[0], c[1], 0, { z: R.H - s.h, role: 'ceiling light', over: true }); } return; }
    if (R.table) ceil(R, ctx, R.table.x, R.table.y, 'table', true, 1.72);
    if (k === 'dining' && R.table) return;
    if (k === 'bath' || k === 'hall') { const L = Math.max(R.W, R.D), n = k === 'hall' && L > 4.2 ? 2 : 1; for (let i = 0; i < n; i++) { const t = n > 1 ? (i + 0.5) / n - 0.5 : 0; const x = c[0] + (R.W > R.D ? R.W * t : 0), y = c[1] + (R.W > R.D ? 0 : R.D * t); for (const [u, v] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3]]) if (ceil(R, ctx, x + u * Math.min(1.6, R.W - 0.5), y + v * Math.min(1.6, R.D - 0.5), 'plain', true)) break; } return; }
    if (k === 'kitchen') { ceil(R, ctx, c[0], c[1], 'kitchen', true) || ceil(R, ctx, c[0] + 0.5, c[1] + 0.5, 'plain', true); return; }
    const big = R.area > 24, on = true, set = k === 'bed' || k === 'study' ? 'bed' : 'living';
    const spots = big ? (R.W > R.D ? [[-0.25, 0], [0.25, 0]] : [[0, -0.25], [0, 0.25]]) : [[0, 0]];
    for (const [u, v] of spots) { const x = c[0] + u * R.W, y = c[1] + v * R.D; if (R.table && Math.hypot(R.table.x - x, R.table.y - y) < 1.5) continue; ceil(R, ctx, x, y, set, on) || ceil(R, ctx, x + 0.4, y + 0.3, set, on); }
  };
  const windowsOf = (R, ctx) => {
    const { H, F, roll, pick, chance } = ctx, all = SIDES.flatMap((s) => R.wins[s]).filter((w) => !w.part); if (!all.length) return;
    const wetR = R.kind === 'bath', k = R.kind, def = F.families.windowdress;
    const low = (w) => R.occ.some((o) => { if (o.walk || o.z0 > w.s) return false; const r = o.rect, B = R.B, nearW = (w.side === 'n' ? r[1] < B[1] + 0.22 : w.side === 's' ? r[3] > B[3] - 0.22 : w.side === 'w' ? r[0] < B[0] + 0.22 : r[2] > B[2] - 0.22), a = alongX(w.side) ? r[0] : r[1], b = alongX(w.side) ? r[2] : r[3]; return nearW && b > w.a - 0.32 && a < w.b + 0.32; });
    const anyLow = all.some(low), T = H.taste, W = { colonial: { live: ['drapes', 'layered', 'drapes', 'shutter'], bed: ['drapes', 'layered', 'roman'], wet: ['cafe', 'shutter', 'woodblind'] }, farmhouse: { live: ['drapes', 'sheer', 'roman', 'woodblind'], bed: ['drapes', 'sheer', 'roman'], wet: ['cafe', 'shutter', 'cafe'] }, midcentury: { live: ['drapes', 'layered', 'woodblind'], bed: ['drapes', 'roller', 'layered'], wet: ['woodblind', 'roller', 'metalblind'] }, modern: { live: ['drapes', 'sheer', 'layered', 'roller', 'roman'], bed: ['drapes', 'roller', 'layered', 'roman'], wet: ['roller', 'roman', 'metalblind'] }, dated: { live: ['vertical', 'drapes', 'layered', 'metalblind'], bed: ['metalblind', 'drapes', 'layered'], wet: ['cafe', 'metalblind'] } }[T];
    const set = wetR || k === 'kitchen' || k === 'hall' ? 'wet' : k === 'bed' ? 'bed' : 'live', inside = ['roman', 'roller', 'woodblind', 'metalblind', 'shutter'];
    const kinds = anyLow ? W[set].filter((q) => inside.includes(q) || q === 'cafe' || ctx.chance(0.5)) : W[set];
    const base = roll('windowdress', { kinds: kinds.length ? kinds : inside, slots: Object.assign({ length: anyLow ? 'sill' : ['floor', 'floor', 'sill'], valance: anyLow || chance(0.7) ? 'none' : ['none', 'swag', 'cornice', 'gathered'] }, wetR ? { drawn: ['closed', 'half'] } : k === 'bed' ? { drawn: ['open', 'half', 'tied', 'closed'] } : { drawn: ['open', 'open', 'tied', 'half'] }), colors: { cloth: k === 'bed' || k === 'living' || k === 'great' || k === 'studio' ? (chance(0.5) ? H.cloth : H.cloth2) : H.cloth2, cloth2: H.cloth } });
    const plain = roll('windowdress', { kinds: T === 'dated' ? ['metalblind'] : T === 'farmhouse' || T === 'colonial' ? ['woodblind', 'roman'] : ['roller', 'metalblind'], slots: { valance: 'none', drawn: wetR ? ['closed', 'half'] : ['open', 'half'] }, taste: T });
    const fit = (s, w) => { if (!s) return null; const q = Object.assign({}, s, { ow: r3(w.b - w.a), sill: r3(w.s), head: r3(w.h) }); for (const [d, lo, hi] of [['ow', 0.7, 1.7], ['sill', 0.4, 1.25], ['head', 2.05, 2.75]]) if (q[d] < lo - 0.001 || q[d] > hi + 0.001) return null; for (const d of ['w', 'd', 'h']) q[d] = r3(def.dims[d](q)[0]); return F.problems(q).length ? null : q; };
    // (one window air conditioner to a flat, in summer's room)
    let ac = null;
    if (!ctx.ac && (k === 'bed' || k === 'studio') && H.taste !== 'modern' && chance(0.35)) { const w = all[all.length - 1], s = roll('homecool', { kinds: ['windowunit'] }); if (s) { s.ow = r3(w.b - w.a); s.sill = r3(w.s); const dm = F.families.homecool.dims; s.w = r3(dm.w(s)[0]); s.h = r3(dm.h(s)[0]); if (!F.problems(s).length) { const p = pose(R, s, w.side, (w.a + w.b) / 2); if (free(R, p, { win: true, over: true, into: 0.4 })) { ac = w; ctx.ac = true; lay(R, s, p, { role: 'air conditioner', thin: true }); } } } }
    for (const w of all) for (const s of w === ac ? [plain] : [base, plain]) {
      const q = fit(s, w); if (!q) continue; const p = pose(R, q, w.side, (w.a + w.b) / 2);
      if (!free(R, p, { win: true, over: true, thin: true, into: 0.12, with: w === ac ? R.occ.filter((o) => o.role === 'air conditioner') : [] })) continue;
      lay(R, q, p, { role: 'window', thin: true }); break;
    }
    // a pot on a sill's own table is left to the plants; a fan where there is no other cool
    if (!ctx.fan && !ac && chance(0.12)) { const s = roll('homecool', { kinds: ['standfan', 'tower', 'boxfan'] }); if (against(R, s, { mixed: true, at: 'corner', gap: 0.05, pt: false, role: 'fan', lowWin: true })) ctx.fan = true; }
  };
  const plates = (R, ctx) => {
    const { H, roll } = ctx; if (R.kind === 'closet') return;
    const sw = roll('homeplate', { kinds: [H.taste === 'colonial' && ctx.chance(0.4) ? 'pushbutton' : 'switch'], slots: { plate: H.plate } }) || roll('homeplate', { kinds: ['switch'], slots: { plate: H.plate } });
    // the switch on the latch side of the door you come in by
    const d = R.doors.find((q) => q.front) || R.doors.find((q) => q.leafIn) || R.doors[0];
    if (d && sw) { const e = d.hinge === 'lo' ? 1 : -1; for (const [g, sgn] of [[0.19, 1], [0.32, 1], [0.19, -1], [0.45, 1], [0.32, -1]]) if (against(R, sw, { walls: [d.side], u: d.c + e * sgn * (d.w / 2 + g), thin: true, role: 'switch' })) break; }
    const out = roll('homeplate', { kinds: ['outlet'], slots: { plate: H.plate } }); let n = 0;
    for (const s of ctx.shuffle(SIDES.slice())) if (n < (R.area > 8 ? 2 : 1) && R.kind !== 'bath' && against(R, out, { walls: [s], thin: true, role: 'outlet', at: 'any' })) n++;
    if (R.kind === 'hall' || (!ctx.rooms.some((q) => q.kind === 'hall') && ['living', 'great', 'studio'].includes(R.kind))) {
      if (!ctx.smoke) { ctx.smoke = true; const s = roll('homeplate', { kinds: ['smoke'], slots: { plate: 'white' } }); if (s) for (const [u, v] of [[0.5, 0.25], [0.25, 0.5], [0.3, 0.3]]) if (place(R, s, R.B[0] + R.W * u, R.B[1] + R.D * v, 0, { z: R.H - s.h, role: 'smoke alarm', over: true })) break; }
      if (!ctx.stat) ctx.stat = !!against(R, roll('homeplate', { kinds: ['roundstat', 'stat'] }), { mixed: true, thin: true, role: 'thermostat', at: 'any' });
    }
    const f = R.doors.find((q) => q.front); if (f) { const s = roll('homeplate', { kinds: ['intercom'] }); if (s) against(R, s, { near: f.side === 'n' ? [f.c, R.B[1]] : f.side === 's' ? [f.c, R.B[3]] : f.side === 'w' ? [R.B[0], f.c] : [R.B[2], f.c], mixed: true, thin: true, role: 'intercom' }); }
  };
  // what hangs on the walls: over the sofa, the bed, the console first; then wherever a wall is left bare
  const art = (R, ctx) => {
    const { H, roll, pick, chance } = ctx, k = R.kind; if (k === 'closet') return;
    const child = R.who === 'child' || R.who === 'baby', seen = (ctx.hung = ctx.hung || new Set());
    const spec = (w, hTop, room) => { for (let t = 0; t < 6; t++) { const s = roll('homeart', { max: { w }, dims: hTop ? { h: hTop } : {}, slots: child ? { kind: ['child', 'poster', 'photo'] } : k === 'bath' ? { kind: ['botanical', 'sea', 'lines', 'photo'] } : k === 'kitchen' ? { kind: ['still', 'botanical', 'sampler', 'poster', 'photo'] } : {}, kinds: child ? ['child', 'poster', 'photo'] : k === 'bath' ? ['botanical', 'sea', 'lines', 'photo'] : k === 'kitchen' ? ['still', 'botanical', 'sampler', 'poster'] : undefined }); if (!s) return null; if (seen.has(s.kind + s.hang) && t < 4) continue; if (room && s.tall > room) continue; return s; } return null; };
    const hang = (s, o) => { const p = s && against(R, s, Object.assign({ thin: true, role: 'art' }, o)); if (p) seen.add(s.kind + s.hang); return p; };
    const over = (p, wMax) => { if (!p || !p.occ || !p.occ.wall || p.occ.floats) return; const s = p.occ.wall, u = alongX(s) ? mid(p.occ.rect)[0] : mid(p.occ.rect)[1]; const top = Math.max(p.occ.z1, 0.9); for (const m of [wMax, wMax * 0.7, 0.6]) { const q = spec(m, null, 2.45 - top - 0.14); if (!q) continue; const c = Math.max(top + 0.14 + q.tall, 1.55 + q.tall / 2); q.h = r3(Math.min(2.5, c)); if (hang(q, { walls: [s], u })) return true; } return false; };
    if (R.sofa) over(R.sofa, Math.max(0.8, R.sofa.spec.w * 0.75));
    for (const p of R.pieces.slice()) if (p.room === R.i && ['bed', 'desk', 'sideboard', 'piano', 'entry table', 'trunk', 'media', 'dresser', 'toilet', 'fireplace'].includes(p.role) && p.occ && !p.occ.small) over(p, Math.max(0.5, Math.min(1.5, (p.spec.w || 1) * 0.8)));
    // (the bare lengths, widest first)
    const step = 0.1, runs = [];
    for (const s of SIDES) { const [a, b] = span(R, s), bare = (u) => { const B = R.B, r = s === 'n' ? [u, B[1], u + step, B[1] + 0.05] : s === 's' ? [u, B[3] - 0.05, u + step, B[3]] : s === 'w' ? [B[0], u, B[0] + 0.05, u + step] : [B[2] - 0.05, u, B[2], u + step]; return !R.occ.some((o) => !o.walk && o.z0 < 2.0 && o.z1 > 1.25 && hit(o.rect, r)) && !R.wins[s].some((w) => w.b + 0.2 > u && w.a - 0.2 < u + step) && !R.gaps[s].some((g) => g.b > u && g.a < u + step); }; let f = null; for (let u = a; u <= b + 0.001; u += step) { const ok = u < b - step + 0.001 && bare(u); if (ok && f == null) f = u; if (!ok && f != null) { if (u - f > 0.75) runs.push([u - f, s, f, u]); f = null; } } }
    runs.sort((p, q) => q[0] - p[0]);
    let left = Math.max(1, Math.round((k === 'hall' ? 3 : R.area / 4.5) * (H.rich < 0.15 ? 0.6 : 1)));
    for (const [L, s, a, b] of runs) {
      if (left <= 0) break; const n = L > 3.4 ? 2 : 1;
      for (let i = 0; i < n; i++) { const c = a + (L * (i + 0.5)) / n, w = Math.min(1.7, (L / n) * 0.72); let ok = false; if (k !== 'bath' && chance(0.12)) ok = !!against(R, roll('bedgoods', { kinds: ['wallmirror', 'roundmirror'], max: { w }, dims: { h: 1.9 } }), { walls: [s], u: c, thin: true, role: 'mirror' }); if (!ok) { const q = spec(w, null, 1.1); if (q) { q.h = r3(1.55 + q.tall / 2 + (ctx.rnd() - 0.5) * 0.06); ok = !!hang(q, { walls: [s], u: c }); } } if (ok) left--; }
    }
    void pick;
  };
  FF.finish = (R, ctx) => {
    if (R.kind !== 'hall' && R.doors.some((d) => d.front)) entry(R, ctx, R.doors.find((d) => d.front));
    if (R.reach) { const c = R.reach.inner; stow(R, ctx, c, R.reach.side, ctx.shuffle(['rods', 'rod', 'rod'])); }
    const pet = ctx.H.pet; if (pet && ['living', 'great', 'studio'].includes(R.kind)) { ctx.H.pet = ctx.H.pet; for (const k of pet === 'dog' ? ['dogbed', 'bowls'] : ['cattree', 'bowls']) against(R, ctx.roll('homeplay', { kinds: [k] }), { mixed: true, at: 'corner', pt: false, role: 'pet', lowWin: k !== 'cattree' }); }
    windowsOf(R, ctx); lights(R, ctx); art(R, ctx); plates(R, ctx);
  };
})();
