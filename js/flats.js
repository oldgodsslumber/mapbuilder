// Flats over shops (APARTMENTS_PLAN.md): the floor plans, as plain data. No drawing, no furniture.
//
//   MB.flats.plan(shell) -> { core, floors: [{ core, flats: [...] }] } or null
//
// shell: { W, D (inside faces, m), fh, floors, seed, shops: how many, wins: [per upper floor: [{ wall:
// 'front'|'left'|'right', a, b }]] }. The street's windows and the sides' are the building's and the walls
// give way to them; the back's too where they are given, else each room there gets its own (rooms[].back, x spans).
// x runs along the front, y from the front to the back.
//
// The stair is placed first (between two shops, or at one end), then the landing, then the flats either
// side of it. A flat is not picked from a list of layouts: its floor is cut into cells many ways, each
// cell is given a room by the rooms' own rules (MODULES), and a way through is looked for. What breaks a
// rule is thrown out, and one of the best that are left is rolled on the building's seed.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = (G.MB = G.MB || {});
  const Fl = (MB.flats = {});
  const T = 0.12; // a partition
  const rngOf = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const r2 = (v) => Math.round(v * 100) / 100;

  // ---- the rooms' rules ---------------------------------------------------------------------------
  // s: the short side at least (and at most), l: the long side at least, a: area least, best, most (clear,
  // m, m2); light: a window; wet: on the plumbing; way: you may pass through it to another room.
  // (7 ft and 70 sq ft for a room to live in, 120 sq ft for one main room: the housing codes)
  const MODULES = (Fl.MODULES = {
    living: { s: [3.0, 9], l: 3.4, a: [11.2, 19, 34], light: 1, way: 1 },
    great: { s: [3.4, 9], l: 4.4, a: [18, 28, 46], light: 1, wet: 1, way: 1 }, // (living and kitchen in one)
    studio: { s: [3.2, 9], l: 5, a: [22, 30, 44], light: 1, wet: 1, way: 1 },
    kitchen: { s: [2.1, 4.6], l: 2.7, a: [6, 10, 16], wet: 1, way: 1 },
    dining: { s: [2.5, 4.6], l: 2.8, a: [7.5, 11, 17], way: 1 },
    bed: { s: [2.6, 5], l: 3.0, a: [8.5, 13, 21], light: 1 },
    study: { s: [2.13, 3.6], l: 2.4, a: [5.5, 7.5, 11], light: 1 },
    bath: { s: [1.52, 2.8], l: 2.1, a: [3.4, 4.6, 7], wet: 1 },
    hall: { s: [0.95, 1.6], l: 0.95, a: [1, 4, 9], way: 1 },
    closet: { s: [0.6, 2.0], l: 0.9, a: [0.6, 2, 5] },
  });
  // which rooms may open on which; the number is how good a way in it is
  const JOIN = {};
  const join = (a, b, v) => { JOIN[a + b] = JOIN[b + a] = v; };
  for (const [k, v] of [['living', 3], ['great', 3], ['kitchen', 3], ['dining', 3], ['bed', 3], ['study', 3], ['bath', 3], ['hall', 3], ['closet', 2]]) join('hall', k, v);
  for (const m of ['living', 'great']) { join(m, 'kitchen', 3); join(m, 'dining', 3); join(m, 'bed', 1); join(m, 'study', 2); join(m, 'bath', 0.6); join(m, 'closet', 2); }
  join('dining', 'kitchen', 3); join('dining', 'bed', 0.8); join('dining', 'closet', 2); join('dining', 'study', 2); join('dining', 'bath', 0.4);
  join('kitchen', 'closet', 1.5); join('bed', 'closet', 3); join('studio', 'bath', 3); join('studio', 'closet', 3); join('studio', 'hall', 3);

  // ---- the building's stair -----------------------------------------------------------------------
  // An old building's stair: steeper than today's code (0.178 x 0.279), as they were built.
  const STEP = { rise: 0.196, tread: 0.254 }, LANE = 1.02, LAND = 1.2, LOBBY = 1.35;
  Fl.stair = (fh) => { const n = Math.round(fh / STEP.rise); return { risers: n, rise: r2(fh / n * 100) / 100, tread: STEP.tread, run: r2((n - 1) * STEP.tread) }; };

  // ---- cutting a floor up ---------------------------------------------------------------------------
  const short = (c) => Math.min(c[2] - c[0], c[3] - c[1]) - T, long = (c) => Math.max(c[2] - c[0], c[3] - c[1]) - T, area = (c) => (c[2] - c[0] - T) * (c[3] - c[1] - T);
  // how much wall two cells share: [length, vertical?, at, from, to]
  const shared = (p, q) => {
    if (Math.abs(p[2] - q[0]) < 1e-6 || Math.abs(q[2] - p[0]) < 1e-6) { const a = Math.max(p[1], q[1]), b = Math.min(p[3], q[3]); if (b - a > T) return [b - a - T, true, Math.abs(p[2] - q[0]) < 1e-6 ? p[2] : p[0], a + T / 2, b - T / 2]; }
    if (Math.abs(p[3] - q[1]) < 1e-6 || Math.abs(q[3] - p[1]) < 1e-6) { const a = Math.max(p[0], q[0]), b = Math.min(p[2], q[2]); if (b - a > T) return [b - a - T, false, Math.abs(p[3] - q[1]) < 1e-6 ? p[3] : p[1], a + T / 2, b - T / 2]; }
    return null;
  };
  const near = (p, q) => Math.max(0, p[0] - q[2], q[0] - p[2]) + Math.max(0, p[1] - q[3], q[1] - p[3]);

  // Cells from the flat's main rectangle. clear(vertical, at, from, to): no window where the cut would
  // meet an outside wall. marks: y lines worth cutting on (where a nub beside the stair starts).
  const slice = (main, want, R, clear, marks, fine) => {
    const cells = [main];
    for (let tries = 0; cells.length < want + 3 && tries < 60; tries++) {
      // (a piece no room could use is cut again first)
      const odd = cells.findIndex((c) => !fine(c));
      if (cells.length >= want && odd < 0) break;
      let sum = 0;
      const ws = cells.map((c) => { const v = short(c) < 1.7 && long(c) < 3.4 ? 0 : Math.pow(area(c), 1.6); sum += v; return v; });
      if (!sum) break;
      let p = R() * sum, i = 0;
      while (i < ws.length - 1 && (p -= ws[i]) > 0) i++;
      if (odd >= 0) i = odd;
      const c = cells[i], w = c[2] - c[0], h = c[3] - c[1], vert = R() < (w > h * 1.6 ? 0.92 : w > h ? 0.65 : h > w * 1.6 ? 0.08 : 0.35), len = vert ? w : h, off = vert ? h : w, kind = R() * (off > 8 ? 1.6 : 1);
      let at;
      if (!vert && marks.length && R() < 0.3) at = marks[Math.floor(R() * marks.length)] - c[1];
      else if (kind < 0.24) at = 1.0 + T + R() * 0.12; // a hall
      else if (kind < 0.4 && off < 4.6) at = 1.66 + R() * 0.7; // a bath, a closet
      else at = len * (0.32 + R() * 0.36);
      if (kind < 0.4 && R() < 0.5) at = len - at;
      if (at < 0.75 || len - at < 0.75) continue;
      at = r2((vert ? c[0] : c[1]) + at);
      // (in line with a wall already there, not less than a wall's thickness off it)
      for (const l of [...cells.flatMap((q) => (vert ? [q[0], q[2]] : [q[1], q[3]])), ...(vert ? [] : marks)]) if (Math.abs(l - at) < T) { at = l; break; }
      if (!clear(vert, at, vert ? c[1] : c[0], vert ? c[3] : c[2])) continue;
      cells.splice(i, 1, vert ? [c[0], c[1], at, c[3]] : [c[0], c[1], c[2], at], vert ? [at, c[1], c[2], c[3]] : [c[0], at, c[2], c[3]]);
    }
    return cells;
  };

  // ---- one flat -------------------------------------------------------------------------------------
  // f: { main: rect, nubs: [rects beside the stair], entry: [vertical, at, from, to] (where the landing
  // meets the flat), wins: [{ wall, x or y span }], W, D, below: [the wet rooms' rects one floor down] }
  // (fewer bedrooms are tried when a flat has no plan with those it rolled, then again on other cuts)
  const programs = (A) => (A < 36 ? [['studio', 0]] : A < 52 ? [['one', 1], ['studio', 0]] : A < 68 ? [['one', 1], ['two', 2]] : A < 92 ? [['two', 2], ['two', 2], ['one', 1]] : A < 112 ? [['two', 2], ['three', 3]] : A < 124 ? [['three', 3]] : [['four', 4], ['three', 3]]);
  Fl.flat = function (f, seed, opts = {}) {
    for (let k = 0; k < 4; k++) { const p = oneFlat(f, (seed + k * 0x9e3779b1) >>> 0, k > 1 ? Object.assign({ tries: opts.last ? 6000 : 4000 }, opts) : opts); if (p) return p; if (!opts.last && k) return null; }
    return null;
  };
  const oneFlat = function (f, seed, opts) {
    if (opts.relax) f = Object.assign({ relax: true }, f);
    const R = rngOf(seed), A = [f.main, ...f.nubs].reduce((s, c) => s + (c[2] - c[0]) * (c[3] - c[1]), 0);
    const progs = programs(A), prog = progs[Math.floor(R() * progs.length)];
    const has = (c, w) => (w.wall === 'front' ? c[1] < 0.01 && w.a > c[0] - 0.01 && w.b < c[2] + 0.01 : w.wall === 'back' ? c[3] > f.D - 0.01 && w.a > c[0] - 0.01 && w.b < c[2] + 0.01 : w.wall === 'left' ? c[0] < 0.01 && w.a > c[1] - 0.01 && w.b < c[3] + 0.01 : c[2] > f.W - 0.01 && w.a > c[1] - 0.01 && w.b < c[3] + 0.01);
    const clear = (vert, at, from, to) => !(f.entry[0] && !vert && at > f.entry[2] - 0.05 && at < f.entry[3] + 0.05 && (Math.abs(from - f.entry[1]) < 1e-6 || Math.abs(to - f.entry[1]) < 1e-6)) && !f.wins.some((w) => (vert ? (w.wall === 'front' && from < 0.01) || (w.wall === 'back' && to > f.D - 0.01) : (w.wall === 'left' && from < 0.01) || (w.wall === 'right' && to > f.W - 0.01)) && at > w.a - 0.16 && at < w.b + 0.16);
    const marks = f.nubs.flatMap((n) => [n[1], n[3]]).filter((y) => y > f.main[1] + 1.5 && y < f.main[3] - 1.5);
    // (light: the building's windows; the back wall wherever a room meets it, where the building's own there
    // aren't given)
    const own = f.wins.some((w) => w.wall === 'back');
    const lit = (c) => f.wins.filter((w) => has(c, w)).length + (!own && c[3] > f.D - 0.01 && c[2] - c[0] > 1.3 ? (c[2] - c[0] > 3.6 ? 2 : 1) : 0);
    const okay = (t, c, l) => { const m = MODULES[t], s = short(c), a = area(c); return s >= m.s[0] - 1e-6 && s <= m.s[1] && long(c) >= m.l - 1e-6 && a >= m.a[0] - 1e-6 && a <= m.a[2] && (!m.light || l > 0) && (t !== 'closet' || !l); };
    const names = Object.keys(MODULES), fine = (c) => { const l = lit(c); return names.some((t) => okay(t, c, l)); };
    const good = [];
    const tries = opts.tries || 4000;
    for (const [, beds] of [prog, ...progs.filter((p) => p !== prog), ...(A > 112 ? [['three', 3], ['two', 2]] : [['one', 1], ['studio', 0]])]) {
      const base = beds === 0 ? 3 : beds + 4, more = (A > 75 ? 4 : 3) + (A > 115 ? 2 : 0);
      for (let k = 0; k < tries; k++) {
        let cells = slice(f.main, base + Math.floor(R() * (more + 1)), R, clear, marks, fine);
        // (a nub joins the room beside it when they line up, else it is a small room of its own)
        for (const n of f.nubs) {
          const i = cells.findIndex((c) => Math.abs(c[1] - n[1]) < 1e-6 && Math.abs(c[3] - n[3]) < 1e-6 && (Math.abs(c[2] - n[0]) < 1e-6 || Math.abs(c[0] - n[2]) < 1e-6));
          if (i >= 0 && R() < 0.8) cells[i] = [Math.min(cells[i][0], n[0]), n[1], Math.max(cells[i][2], n[2]), n[3]];
          else if ((n[3] - n[1]) > 3 && n[2] - n[0] < 1.6) { const y = r2(n[1] + (n[3] - n[1]) * (0.35 + R() * 0.3)); if (!clear(false, y, n[0], n[2])) { cells.push(n); continue; } cells.push([n[0], n[1], n[2], y], [n[0], y, n[2], n[3]]); }
          else cells.push(n);
        }
        const p = arrange(cells, beds, f, lit, okay, R);
        if (p) good.push(p);
        if (good.length >= (opts.keep || (A > 100 ? 70 : 36))) break;
      }
      if (good.length >= 5) break; // (too few to choose from: the other sizes of household too)
    }
    if (!good.length) return null;
    good.sort((a, b) => b.score - a.score);
    const top = good.filter((g) => g.score > good[0].score - 5).slice(0, 8), out = top[Math.floor(R() * top.length)];
    out.found = good.length; out.area = r2(A);
    return reachIns(out, f);
  };
  // rooms for the cells, or null
  const arrange = (cells, beds, f, lit, okay, R) => {
    const n = cells.length, A = cells.reduce((s, c) => s + area(c), 0), wins = cells.map(lit), adj = cells.map(() => []);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const s = shared(cells[i], cells[j]); if (s && s[0] >= 0.86) { adj[i].push([j, s]); adj[j].push([i, s]); } }
    // (the cell the front door opens into: the widest stretch of the landing's edge)
    const [ev, eat, e0, e1] = f.entry;
    let door = null;
    cells.forEach((c, i) => {
      if (ev ? Math.abs(c[0] - eat) > 1e-6 && Math.abs(c[2] - eat) > 1e-6 : Math.abs(c[1] - eat) > 1e-6 && Math.abs(c[3] - eat) > 1e-6) return;
      const a = Math.max(e0, ev ? c[1] : c[0]) + T / 2, b = Math.min(e1, ev ? c[3] : c[2]) - T / 2;
      if (b - a >= 0.92 && (!door || b - a > door.len)) door = { i, len: b - a, vert: ev, at: eat, c: r2((a + b) / 2) };
    });
    if (!door) return null;
    const fits = (t, i) => okay(t, cells[i], wins[i]);
    const open = R() < 0.45, baths = beds >= 3 ? 2 : 1;
    const need = beds === 0 ? { studio: 1, bath: 1 } : open ? { great: 1, bath: baths, bed: beds } : { living: 1, kitchen: 1, bath: baths, bed: beds };
    const kinds = [...Object.keys(need), 'hall', 'closet', ...(beds ? ['dining', 'study'] : [])], can = cells.map((c, i) => kinds.filter((t) => fits(t, i) && (i !== door.i || ['hall', 'living', 'great', 'studio', 'dining', 'kitchen'].includes(t))));
    if (can.some((q) => !q.length)) return null;
    const order = cells.map((c, i) => i).sort((a, b) => can[a].length - can[b].length), left = Object.assign({}, need), max = { hall: 3, closet: 4, dining: 1, study: A > 115 ? 2 : 1 }, as = new Array(n);
    let best = null, looked = 0;
    const go = (k) => {
      if (looked > 260) return;
      if (Object.values(left).reduce((a, b) => a + b, 0) > n - k) return;
      if (k === n) { looked++; const p = through(cells, as, adj, wins, door, f, beds); if (p && (!best || p.score > best.score)) best = p; return; }
      const i = order[k];
      for (const t of can[i]) {
        if (t in left) { if (!left[t]) continue; left[t]--; } else { if (!max[t]) continue; max[t]--; }
        as[i] = t;
        go(k + 1);
        if (t in left) left[t]++; else max[t]++;
      }
    };
    go(0);
    return best;
  };
  // a back room's windows: one in the middle, two in a wide room
  const backWins = (c) => { const w = c[2] - c[0], n = w > 3.6 ? 2 : 1, b = Math.min(0.95, w - 0.7); return Array.from({ length: n }, (_, k) => { const x = c[0] + (w * (2 * k + 1)) / (2 * n); return [r2(x - b / 2), r2(x + b / 2)]; }); };
  // the doors, the rules on the whole, and how good it is
  const through = (cells, as, adj, wins, door, f, beds) => {
    const n = cells.length, idx = (t) => as.map((q, i) => (q === t ? i : -1)).filter((i) => i >= 0);
    // the bath and the kitchen back to back
    const wetK = as.findIndex((t) => t === 'kitchen' || t === 'great' || t === 'studio'), baths = idx('bath');
    if (!f.relax && !baths.some((i) => adj[i].some(([j, s]) => j === wetK && s[0] >= 1.2))) return null;
    // from the front door in, best ways first; a room you may not pass through is an end
    const from = new Array(n).fill(-1), seen = new Set([door.i]), line = [door.i], steps = new Array(n).fill(0);
    let quality = 0;
    while (seen.size < n) {
      let pick = null;
      for (const i of seen) {
        if (!MODULES[as[i]].way && as[i] !== 'bed') continue;
        for (const [j, s] of adj[i]) {
          if (seen.has(j)) continue;
          let v = JOIN[as[i] + as[j]];
          if (as[i] === 'bed') v = as[j] === 'closet' ? 3 : as[j] === 'bath' && baths.length > 1 && !baths.some((b) => from[b] === i || (seen.has(b) && as[from[b]] === 'bed')) ? 2.2 : 0;
          if (!v) continue;
          const q = v * 10 - steps[i];
          if (!pick || q > pick[0]) pick = [q, i, j, s, v];
        }
      }
      if (!pick) return null;
      const [, i, j, s, v] = pick;
      from[j] = i; steps[j] = steps[i] + 1; seen.add(j); line.push(j); quality += (v - 3) * (as[j] === 'bath' || as[j] === 'bed' ? 3 : 1);
    }
    // (one bath at least off a room anyone may be in)
    if (!baths.some((b) => as[from[b]] !== 'bed')) return null;
    // a hall must lead somewhere: two doors besides the closets, or it is waste
    for (const h of idx('hall')) if (line.filter((j) => from[j] === h && as[j] !== 'closet').length + (h === door.i || from[h] >= 0 ? 1 : 0) < 2) return null;
    // (a dead stretch of hall past its last door)
    const doors = [{ from: -1, to: door.i, vert: door.vert, at: door.at, c: door.c, w: 0.91, front: true }];
    const pairs = [];
    for (let j = 0; j < n; j++) if (from[j] >= 0) pairs.push([from[j], j]);
    // rooms that open to each other wide: the kitchen, the dining and the living
    for (let i = 0; i < n; i++) for (const [j] of adj[i]) if (j > i && !pairs.some(([a, b]) => (a === i && b === j) || (a === j && b === i)) && ['living', 'dining', 'kitchen'].includes(as[i]) && ['living', 'dining', 'kitchen'].includes(as[j])) pairs.push([i, j]);
    for (const [i, j] of pairs) {
      const s = adj[i].find((q) => q[0] === j)[1], social = ['living', 'dining', 'kitchen', 'great', 'hall'], wide = social.includes(as[i]) && social.includes(as[j]), w = as[j] === 'closet' || as[i] === 'closet' ? Math.min(0.71, s[0] - 0.1) : wide ? Math.min(as[i] === 'hall' || as[j] === 'hall' ? 0.95 : 1.5, s[0] - 0.12) : 0.76;
      // (one hall in two pieces: no wall between them)
      if (as[i] === 'hall' && as[j] === 'hall') { doors.push({ from: i, to: j, vert: s[1], at: s[2], c: r2((s[3] + s[4]) / 2), w: r2(s[0]), open: true, whole: true }); continue; }
      // a door by the corner away from the windows, so a long wall is left whole
      const lo = s[3] + 0.08 + w / 2, hi = s[4] - 0.08 - w / 2;
      const P = (c) => (s[1] ? [s[2], c] : [c, s[2]]), D0 = door.vert ? [door.at, door.c] : [door.c, door.at], dl = Math.hypot(P(lo)[0] - D0[0], P(lo)[1] - D0[1]), dh = Math.hypot(P(hi)[0] - D0[0], P(hi)[1] - D0[1]);
      doors.push({ from: i, to: j, vert: s[1], at: s[2], c: r2(wide && as[i] !== 'hall' && as[j] !== 'hall' ? (lo + hi) / 2 : dl < dh ? lo : hi), w: r2(w), open: wide });
    }
    // a kitchen keeps a wall for its counter and refrigerator (3.3 m, clear of the doors on it and beside it), a
    // dining room the floor for its table: a second way between the open rooms goes first, then the plan
    const mine = (i) => doors.filter((d) => d.from === i || d.to === i);
    const clearRun = (i) => {
      const c = cells[i], ds = mine(i); let m = 0;
      for (const [v, at, a, b] of [[true, c[0], c[1], c[3]], [true, c[2], c[1], c[3]], [false, c[1], c[0], c[2]], [false, c[3], c[0], c[2]]]) {
        const cuts = [];
        for (const d of ds) { const h = d.w / 2 + 0.05; if (d.vert === v && Math.abs(d.at - at) < 0.01) cuts.push([d.c - h, d.c + h]); else if (d.vert !== v && Math.abs(d.c - at) - h < 0.72) { const g = d.open ? 0.75 : d.w + 0.05; cuts.push([d.at - g, d.at + g]); } }
        let q = a + T / 2;
        for (const [c0, c1] of cuts.sort((x, y) => x[0] - y[0])) { m = Math.max(m, c0 - q); q = Math.max(q, c1); }
        m = Math.max(m, b - T / 2 - q);
      }
      return m;
    };
    const table = (i) => {
      const c = cells[i], keep = mine(i).map((d) => { const h = d.w / 2 + 0.05, g = d.open ? 0.75 : d.w + 0.05; return d.vert ? [d.at - g, d.c - h, d.at + g, d.c + h] : [d.c - h, d.at - g, d.c + h, d.at + g]; });
      for (const [a, b] of [[1.5, 0.9], [0.9, 1.5]]) for (let y = c[1] + 0.82; y + b <= c[3] - 0.81; y += 0.1) for (let x = c[0] + 0.82; x + a <= c[2] - 0.81; x += 0.1) if (!keep.some((q) => q[0] < x + a && q[2] > x && q[1] < y + b && q[3] > y)) return true;
      return false;
    };
    const spare = (i) => doors.findIndex((d) => d.from >= 0 && (d.from === i || d.to === i) && from[d.to] !== d.from && from[d.from] !== d.to);
    for (let i = 0; i < n; i++) {
      const okay1 = as[i] === 'kitchen' || as[i] === 'great' ? () => clearRun(i) >= 3.3 : as[i] === 'dining' ? () => table(i) : null;
      // (f.relax: a floor nothing else fits, the counter shorter and the table against the wall)
      while (okay1 && !okay1()) { const k = spare(i); if (k < 0) { if (f.relax && (as[i] === 'dining' || clearRun(i) >= 2.4)) break; return null; } doors.splice(k, 1); }
    }
    // ---- how good
    let score = quality * 1.5, hallA = 0, total = 0;
    cells.forEach((c, i) => {
      const m = MODULES[as[i]], a = area(c), ratio = long(c) / short(c);
      total += a;
      if (as[i] === 'hall') { hallA += a; score -= Math.max(0, a - 5) * 1.5; } // (a window in it is fine)
      else { score -= Math.min(6, Math.abs(Math.log(a / m.a[1])) * 6); if (as[i] !== 'closet') score -= Math.max(0, ratio - 1.55) * 5; }
      if ((as[i] === 'living' || as[i] === 'great') && c[1] < 0.01) score += 2.5; // (on the street)
      if (as[i] === 'living' || as[i] === 'great' || as[i] === 'bed') score += Math.min(2, wins[i]) * 0.8;
      if (as[i] === 'kitchen' && wins[i]) score += 1.5;
      if (as[i] === 'bath' && wins[i] > 0) score += 0.4;
    });
    // (two halls side by side are one too wide; end to end or round a corner they are one hall)
    for (const i of idx('hall')) for (const [j, s] of adj[i]) if (j > i && as[j] === 'hall') score -= s[0] > 1.55 ? 14 : 1;
    const main = cells[as.findIndex((t) => t === 'living' || t === 'great' || t === 'studio')];
    for (const i of idx('bed')) { if (area(cells[i]) > area(main)) score -= 6; if (line.some((j) => as[j] === 'closet' && from[j] === i)) score += 1.6; if (as[from[i]] === 'hall') score += 1; }
    score -= Math.max(0, hallA / total - 0.06) * 110 + Math.max(0, idx('hall').length - 1) * 1.5;
    score -= Math.max(0, idx('closet').reduce((s, i) => s + area(cells[i]), 0) / total - 0.07) * 60;
    if (as[door.i] === 'hall') score += 1.5;
    // (the wet rooms over the ones below)
    if (f.below && f.below.length) score += [wetK, ...baths].some((i) => f.below.some((q) => near(cells[i], q) === 0)) ? 3 : -8;
    return { beds, score: r2(score), rooms: cells.map((c, i) => ({ kind: as[i], rect: c.map(r2), wins: wins[i], area: r2(area(c)), ...(c[3] > f.D - 0.01 && wins[i] ? { back: f.wins.some((w) => w.wall === 'back') ? f.wins.filter((w) => w.wall === 'back' && w.a > c[0] - 0.01 && w.b < c[2] + 0.01).map((w) => [w.a, w.b]) : backWins(c) } : {}) })), doors, hallShare: r2(hallA / total) };
  };

  // ---- built-in closets ----------------------------------------------------------------------------
  // A bedroom with no closet of its own gets a reach-in, 0.65 m deep, along an inside wall, clear of its
  // doors; its bed still has to fit (2.6 m left across).
  const reachIns = (p, f) => {
    p.rooms.forEach((q, i) => {
      if (q.kind !== 'bed' || p.doors.some((d) => (d.from === i && p.rooms[d.to].kind === 'closet') || (d.to === i && d.from >= 0 && p.rooms[d.from].kind === 'closet'))) return;
      const [x0, y0, x1, y1] = q.rect, h = T / 2, dep = 0.65, opts = [];
      const outer = { w: x0 < 0.01, e: x1 > f.W - 0.01, n: y0 < 0.01, s: y1 > f.D - 0.01 };
      for (const s of ['w', 'e', 'n', 's']) {
        const v = s === 'w' || s === 'e', across = (v ? x1 - x0 : y1 - y0) - T, len = (v ? y1 - y0 : x1 - x0) - T;
        if (outer[s] || across - dep - T < 2.45) continue;
        const a0 = (v ? y0 : x0) + h, a1 = (v ? y1 : x1) - h, at = s === 'w' ? x0 : s === 'e' ? x1 : s === 'n' ? y0 : y1;
        // the wall's stretches free of doors, and of doors on the walls it runs into
        const cuts = p.doors.filter((d) => d.from === i || d.to === i).map((d) => (d.vert === v && Math.abs(d.at - at) < 0.01 ? [d.c - d.w / 2 - 0.1, d.c + d.w / 2 + 0.1] : d.vert !== v && Math.abs(d.c - at) - d.w / 2 < dep + T + 0.08 ? (Math.abs(d.at - a0) < 0.1 ? [a0 - 1, a0 + d.w + 0.1] : [a1 - d.w - 0.1, a1 + 1]) : null)).filter(Boolean).sort((a, b) => a[0] - b[0]);
        let from = a0; const runs = [];
        for (const [c0, c1] of cuts) { if (c0 - from > 1.1) runs.push([from, c0]); from = Math.max(from, c1); }
        if (a1 - from > 1.1) runs.push([from, a1]);
        for (const [b0, b1] of runs) { const L = Math.min(2.1, b1 - b0), g0 = b1 - a1 > -0.01 ? b1 - L : b0, g1 = g0 + L; opts.push([L + (b1 - b0 - L < 0.4 ? 0.5 : 0), s, v ? (s === 'w' ? [x0 + h, g0, x0 + h + dep, g1] : [x1 - h - dep, g0, x1 - h, g1]) : s === 'n' ? [g0, y0 + h, g1, y0 + h + dep] : [g0, y1 - h - dep, g1, y1 - h]]); }
        void len;
      }
      // (never over a window on the wall it stands against the end of)
      const okW = opts.filter(([, , c]) => !f.wins.some((w) => (w.wall === 'front' ? c[1] < 0.8 && w.b > c[0] - 0.1 && w.a < c[2] + 0.1 : w.wall === 'left' ? c[0] < 0.8 && w.b > c[1] - 0.1 && w.a < c[3] + 0.1 : c[2] > f.W - 0.8 && w.b > c[1] - 0.1 && w.a < c[3] + 0.1)) && !(q.back || []).some(([a, b]) => c[3] > f.D - 0.8 && b > c[0] - 0.1 && a < c[2] + 0.1)).sort((a, b) => b[0] - a[0]);
      if (okW.length) q.closet = { rect: okW[0][2].map(r2), side: okW[0][1] };
    });
    return p;
  };

  // ---- the building ------------------------------------------------------------------------------
  // Fl.spot(sh): where the stair's band starts, x inside the side walls, or null when the floor is too
  // shallow for one. Between two shops (the middle one of an even row; either of an odd), or at one end;
  // moved a little, so that none of its walls, nor the hall's beside it, lands on a street window.
  const BAND = (Fl.BAND = LANE + 2 * T), H = 1.0 + T;
  const halls = (x0, W, n) => ({ left: x0 > W - x0 - BAND, two: n > 1 }); // (the hall beside the stair, on the wider side)
  Fl.spot = function (sh) {
    const { W, D, fh } = sh, R = rngOf(sh.seed ^ 0x5f1a), n = sh.floors - 1, st = Fl.stair(fh), uw = W / Math.max(1, sh.shops), spots = [];
    if (n < 1 || D - r2(r2(LOBBY + st.run) + LAND) < 2.4) return null;
    for (let k = 1; k < sh.shops; k++) spots.push(k * uw);
    const first = spots.length ? Math.floor(R() * spots.length) : R() < 0.5 ? 0 : 1, all = spots.length ? spots.map((s) => s - BAND / 2) : [0, W - BAND];
    const edgesAt = (x, w) => { const h = halls(x, W, n); return [x, x + BAND, ...(h.two ? [h.left ? x - w : x + BAND + w] : [])]; };
    const badAt = (x, w) => edgesAt(x, w).reduce((q, e) => q + (e > 0.05 && e < W - 0.05 && sh.wins.some((l) => l.some((w) => w.wall === 'front' && e > w.a - 0.12 && e < w.b + 0.12)) ? 1 : 0), 0);
    // (and no shop beside it left without its 4 m clear between its walls)
    const tight = (x) => { if (sh.shops < 2) return 0; const at = x + 0.25, L = W + 0.5, k = Math.max(1, Math.min(sh.shops - 1, Math.round(((at + BAND / 2) / L) * sh.shops))); const m = sh.shops - k, need = (j) => 4.03 + (j > 2 ? 0.64 : j > 1 ? 0.47 : 0.23); return Math.max(0, need(k) - at / k, need(m) - (L - at - BAND) / m); };
    let bx = null;
    // (the place rolled, the hall beside it up to half a meter wider, or another place, where that
    // one can't do without crossing a window; at an end, always against the side wall)
    for (let i = 0; i < all.length; i++) for (let d = 0, x0 = all[(first + i) % all.length]; d <= (spots.length ? 1.4 : 0); d += 0.1) for (const g of [1, -1]) for (let w = H; w <= (n > 1 ? H + 0.51 : H); w += 0.1) { const x = r2(Math.max(0, Math.min(W - BAND, x0 + g * d))), q = badAt(x, w) * 10 + tight(x) * 100 + d + (i ? 3 : 0) + (w - H) * 2; if (!bx || q < bx[1]) bx = [x, q, w]; }
    return { x: bx[0], h: r2(bx[2]) };
  };
  // Fl.core(sh): the stair, and each upper floor's landing and hall. sh.x0: where the band starts, when the
  // building has it already (resolved.stair)
  Fl.core = function (sh) {
    const { W, D, fh } = sh, n = sh.floors - 1, st = Fl.stair(fh), at = sh.x0 != null ? { x: sh.x0, h: sh.hall || H } : Fl.spot(sh), x0 = at && at.x, wh = at && at.h;
    const yF = LOBBY, yT = r2(yF + st.run), yL = r2(yT + LAND), floors = [];
    if (n < 1 || x0 == null || D - yL < 2.4) return null;
    const x1 = r2(x0 + BAND), hallLeft = halls(x0, W, n).left;
    for (let k = 0; k < n; k++) {
      const top = k === n - 1, c0 = top || !hallLeft ? x0 : r2(x0 - wh), c1 = top || hallLeft ? x1 : r2(x1 + wh);
      floors.push({ x0: c0, x1: c1, lane: [x0, yF, x1, yT], landing: [x0, yT, x1, yL], hall: top ? null : hallLeft ? [c0, 0, x0, yL] : [x1, 0, c1, yL], top });
    }
    return { W, D, stair: Object.assign({ x0, x1, yF, yT, yL }, st), floors };
  };
  Fl.plan = function (sh, opts = {}) {
    const { W, D } = sh, R = rngOf(sh.seed ^ 0x2c1b), C = Fl.core(sh), n = sh.floors - 1;
    if (!C) return null;
    const { x0, x1, yF, yT, yL } = C.stair;
    const plans = [];
    let below = null;
    for (let k = 0; k < n; k++) {
      const core = C.floors[k], c0 = core.x0, c1 = core.x1, wins = sh.wins[k] || [];
      const sides = [];
      if (c0 > 3.2) sides.push({ main: [0, 0, c0, D], at: c0, left: true });
      if (W - c1 > 3.2) sides.push({ main: [c1, 0, W, D], at: c1, left: false });
      if (!sides.length) return null;
      // what is left over the lobby and behind the landing goes to one of the flats: the narrower
      const back = [c0, yL, c1, D], front = [x0, 0, x1, yF], cut = r2(yL);
      const small = sides.slice().sort((a, b) => (a.main[2] - a.main[0]) - (b.main[2] - b.main[0]));
      if (small.length > 1 && (small[1].main[2] - small[1].main[0]) * D > 112) small.reverse(); // (a very big one takes it, to be two)
      const wide = (s) => s.main[2] - s.main[0], canSplit = (s, cut) => !wins.some((w) => w.wall === (s.left ? 'left' : 'right') && cut > w.a - 0.16 && cut < w.b + 0.16) && wide(s) >= 6.4 && D - cut >= 4.4 && wide(s) * cut > 40;
      const splits = canSplit(small[0], cut) && (wide(small[0]) * D > 118 || R() < 0.4);
      // (with a street window over the lobby it lights the stair instead, open to it)
      const lit = wins.some((w) => w.wall === 'front' && w.b > front[0] && w.a < front[2]);
      const cutUp = (order, split, cut) => {
        const flats = order.flatMap((s, i) => {
          const entry = [true, s.at, yT, yL];
          if (i === 0 && split) return [{ main: [s.main[0], 0, s.main[2], cut], nubs: [], entry, s }, { main: [s.main[0], cut, s.main[2], D], nubs: [back], entry: [false, r2(yL), c0, c1], s }];
          return [{ main: s.main, nubs: i === 0 ? [back] : [], entry, s }];
        });
        // (over the lobby, on the top floor: the flat whose wall it stands against; below it the next flight
        // starts there)
        const fs = flats.find((q) => q.main[1] === 0 && (Math.abs(q.main[2] - front[0]) < 1e-6 || Math.abs(q.main[0] - front[2]) < 1e-6));
        if (fs && !lit && core.top) fs.nubs.push(front); else core.over = front;
        return flats;
      };
      // the way rolled; then, where a flat can't be laid out so, the floor cut up another way
      const ways = [[small, splits], [small.slice().reverse(), false], [small, !splits && canSplit(small[0], cut)], [small.slice().reverse(), canSplit(small[small.length - 1], cut)]].filter(([o, sp], i, l) => l.findIndex(([p, q]) => p[0] === o[0] && q === sp) === i);
      // (and where a side window stands where a floor is cut in two: the cut moved past it)
      for (const o of [small, small.slice().reverse()]) if (!canSplit(o[0], cut)) for (let c = r2(cut + 0.1); c < cut + 1.3; c = r2(c + 0.1)) if (canSplit(o[0], c)) { ways.push([o, true, c]); break; }
      let got = null;
      for (let pass = 0; pass < 2 && !got; pass++) for (const [order, split, at = cut] of ways) {
        delete core.over;
        const list = [];
        for (const [i, q] of cutUp(order, split, at).entries()) {
          const p = Fl.flat({ main: q.main, nubs: q.nubs, entry: q.entry, wins, W, D, below }, (sh.seed * 31 + k * 977 + i * 131) >>> 0, pass ? Object.assign({ last: true, relax: true }, opts) : opts);
          if (!p) break;
          list.push(Object.assign(p, { floor: k + 2, no: i + 1 }));
          if (list.length === cutUp(order, split, at).length) got = list;
        }
        if (got) break;
      }
      if (!got) { plans.push({ core, flats: [], bad: true }); continue; }
      below = got.flatMap((p) => p.rooms.filter((q) => ['bath', 'kitchen', 'great', 'studio'].includes(q.kind)).map((q) => q.rect));
      plans.push({ core, flats: got });
    }
    return { W, D, stair: C.stair, floors: plans, bad: plans.some((p) => p.bad) };
  };
})();
