// A bookshop's own furniture. Two families.
// `bookcase`: cases of books. Kinds: wall (to the cornice, back to the wall), island (two faces, its
// top a display), low (a children's case, waist high), rack (picture books face out on ledges) and bin
// (a low trough on legs, divided, picture books standing face out in it to flip through).
// Built plain (slab sides on a plinth), cornice (pilasters, a frieze and a stepped crown over a base
// molding), arched (an arched head in each bay), cottage (a face frame, a thick cap, beaded ends) or
// pipe (iron posts and planks). A bay is any width in its range, so a run fills the wall it is given.
// `booktable`: tables of books. Looks: apron, turned, trestle, tiered, cabinet, round, and kids (a low
// round table with its stools).
// The books: upright runs, a set in one binding now and then, one face out, some lying flat, a gap
// with a book leaning in it; bright new jackets, faded used cloth, or picture books. Most are one of
// the bestsellers every shop has, cover and spine printed (js/furnish-prints.js).
// Front toward -y, back at +y. Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, rbox } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;

  const PAINT = [0xf0ece0, 0xe4e2da, 0x3f5a56, 0x2e4258, 0x6a7a68, 0x7a2e28, 0x56687a, 0xb9a878];
  const SPECIES = { oak: ['natural', 'honey', 'whiteoak'], walnut: ['walnut', 'espresso'], maple: ['maple'], cherry: ['cherry'], pine: ['natural', 'honey'] };
  const BIND = {
    new: [0xb8322a, 0x1f4a7a, 0xe8e2d0, 0x1e1e22, 0xe0a02a, 0x2e6a4a, 0xd8662a, 0x5a3a7a, 0x3a8aa0, 0xf2f0ea, 0xc85a78, 0x8aa84a, 0x4a4a52, 0x8a2030, 0x9ac0cc, 0xd8c49a],
    used: [0x6a2a22, 0x2a3a4e, 0x3a4a34, 0xb8a47a, 0x4a3424, 0x7a6a4a, 0x2e2622, 0x8a5a34, 0x5a5a4e, 0xd0c4a4, 0x4a2a34, 0x6a7a74, 0x94402e, 0xa08a5a],
    kids: [0xe8402e, 0x2a8ad0, 0xf4c42a, 0x3aaa5a, 0xf08a2a, 0x8a5ac0, 0xf2f0ea, 0x30b0b0, 0xf07aa0, 0x9ad04a],
  };
  // (snapped just off the 0.1 mm grid, so float noise never splits one corner in two)
  const sn = (v) => (Math.round(v * 1e4) + 0.3) / 1e4;
  const FOIL = [0xc9a14a, 0xf2ecdc, 0x1e1e22, 0xd8d2c0];

  // ---- books: drawn one by one near, as a few blocks far off (the same rolls at both)
  function books(m, hi, seed, bind) {
    const C = BIND[bind] || BIND.new, used = bind === 'used', kids = bind === 'kids';
    const rngOf = (name) => { let h = (seed | 0) ^ 0x51ed27; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return F.rng(h >>> 0); };
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], PR = F.prints, POOL = kids ? 'kids' : 'all', FRAC = used ? 0.4 : kids ? 0.96 : 0.92;
    // (a book: one of the bestsellers, or a plain one, i -1; one roll either way)
    const title = (R) => { const r = R(); if (r < FRAC) { const i = PR.pick(POOL, r / FRAC); return { i, c: PR.hex(i) }; } return { i: -1, c: C[Math.min(C.length - 1, Math.floor(((r - FRAC) / (1 - FRAC)) * C.length))] }; };
    const cube = (name, a0, a1, b0, b1, c0, c1, k) => m.as(name, 'paper', () => rbox(m, [(sn(a0) + sn(a1)) / 2, (sn(b0) + sn(b1)) / 2, (sn(c0) + sn(c1)) / 2], X, (sn(a1) - sn(a0)) / 2, Y, (sn(b1) - sn(b0)) / 2, Z, (sn(c1) - sn(c0)) / 2, 0, k), { joint: true, sharp: true });
    // a run along x from a to b on a shelf at z: its front at yF, its back at yB, facing sg (-1: -y)
    function row(name, a, b, yF, yB, z, hMax, sg) {
      const R = rngOf(name), room = Math.abs(yB - yF), items = [];
      const yr = (d0, d1) => { const p = yF - sg * d0, q = yF - sg * d1; return [Math.min(p, q), Math.max(p, q)]; };
      const one = (x0, x1, d0, d1, z0, z1, c, draw) => items.push({ x0, x1, y: yr(d0, d1), z0, z1, c, draw });
      const solid = (x0, x1, d0, d1, z0, z1, c) => { const y = yr(d0, d1), k = lin(c); one(x0, x1, d0, d1, z0, z1, c, () => cube(name, x0, x1, y[0], y[1], z0, z1, k)); };
      let x = a + 0.004;
      while (x < b - 0.02 && items.length < 120) {
        const t = R(), left = b - x - 0.004;
        if (t < (used ? 0.03 : 0.13) && left > 0.17 && hMax > 0.21) {
          // (one face out: its jacket, a pale or dark block where the title goes)
          const w = kids ? 0.145 + R() * 0.025 : 0.13 + R() * 0.03, h = Math.min(hMax - 0.01, 0.2 + R() * 0.03), bk = title(R), c = bk.c, k = lin(c), k2 = lin(pick(FOIL, R)), x0 = x + 0.008, [y0, y1] = yr(0.012, 0.034), at = 0.3 + 0.3 * R();
          if (w + 0.016 > left) break;
          one(x0, x0 + w, 0.012, 0.034, z, z + h, c, () => { cube(name, x0, x0 + w, y0, y1, z, z + h, k); if (bk.i >= 0) { PR.front(m, name + '.print', bk.i, x0, x0 + w, z, z + h, sg < 0 ? y0 : y1, sg); return; } const [p, q] = yr(0.0105, 0.012); cube(name, x0 + 0.02, x0 + w - 0.02, p, q, z + h * at, z + h * (at + 0.22), k2); });
          x = x0 + w + 0.008;
        } else if (t < (used ? 0.2 : 0.18) && left > 0.2) {
          // (a few lying flat)
          const w = 0.15 + R() * 0.05, n = 2 + Math.floor(R() * (used ? 5 : 3)); let zz = z;
          if (w + 0.01 > left) break;
          for (let i = 0; i < n; i++) { const th = 0.018 + R() * 0.02, o = (i % 2) * 0.006 + R() * 0.005, dd = 0.13 + R() * 0.03; if (zz + th > z + hMax - 0.01) break; const bk = title(R), z0 = zz, xa = x + o, xb = x + w - 0.012 + o; solid(xa, xb, 0.012, 0.012 + Math.min(dd, room - 0.02), zz, zz + th, bk.c); if (bk.i >= 0) { const it = items[items.length - 1], d0 = it.draw; it.draw = () => { d0(); PR.lying(m, name + '.print', bk.i, xa, xb, z0, z0 + th, sg < 0 ? it.y[0] : it.y[1], sg); }; } zz += th; }
          x += w + 0.006;
        } else {
          // (a run upright; one in five a set in one binding)
          const set = R() < (used ? 0.2 : 0.06) ? { c: pick(C, R), h: 0.18 + R() * 0.06, w: 0.02 + R() * 0.02 } : null, n = 4 + Math.floor(R() * 11);
          let last = 0;
          for (let i = 0; i < n; i++) {
            const w = set ? set.w : (kids ? 0.008 : 0.014) + R() * (kids ? 0.014 : 0.032), h = Math.min(hMax - 0.008, set ? set.h : 0.165 + R() * 0.085), d = Math.min(room - 0.012, 0.13 + R() * 0.045), in0 = set ? 0.012 : 0.008 + R() * 0.014, bk = set ? { i: -1, c: set.c } : title(R), c = bk.c;
            if (x + w > b - 0.004) { x = b; break; }
            const x0 = x, k = lin(c), y = yr(in0, in0 + d), foil = w > 0.018 && R() < 0.45 ? lin(pick(FOIL, R)) : null, at = 0.62 + R() * 0.15;
            one(x0, x0 + w, in0, in0 + d, z, z + h, c, () => { cube(name, x0, x0 + w, y[0], y[1], z, z + h, k); { const ed = Math.min(0.002, w * 0.14); m.as(name + '.pages', 'paper', () => m.quad([sn(x0) + ed, y[0] + 0.004, z + h + 0.0009], [sn(x0 + w) - ed, y[0] + 0.004, z + h + 0.0009], [sn(x0 + w) - ed, y[1] - 0.004, z + h + 0.0009], [sn(x0) + ed, y[1] - 0.004, z + h + 0.0009], Z, kPg), { solid: false, joint: true, sharp: true }); } const cl = bk.i < 0 && F.screens ? F.screens.CLOTH.indexOf(c) : -1; if (bk.i >= 0) PR.spine(m, name + '.print', bk.i, x0, x0 + w, z, z + h, sg < 0 ? y[0] : y[1], sg); else if (cl >= 0) F.screens.put(m, name + '.print', 'spine', cl + ((set ? Math.floor(set.h * 9973) : Math.floor(at * 997)) % 2 ? 14 : 0), x0, x0 + w, z, z + h, sg < 0 ? y[0] : y[1], sg); else if (foil) { const [p, q] = yr(in0 - 0.0012, in0); cube(name, x0 + 0.003, x0 + w - 0.003, p, q, z + h * at, z + h * (at + 0.12), foil); } });
            x += w + 0.0012; last = h;
          }
          // (a gap, a book leaning back on the run)
          if (last && x < b - 0.12 && R() < (used ? 0.4 : 0.22)) {
            const w = 0.022, h = Math.min(last - 0.01, 0.19), an = 0.2 + R() * 0.12, c = pick(C, R), k = lin(c), y = yr(0.014, 0.014 + Math.min(room - 0.02, 0.14)), ux = [Math.cos(an), 0, Math.sin(an)], uz = [-Math.sin(an), 0, Math.cos(an)], x0 = x + 0.001, run = Math.sin(an) * h + Math.cos(an) * w;
            one(x0, x0 + run, 0.014, 0.154, z, z + Math.cos(an) * h + Math.sin(an) * w, c, () => m.as(name, 'paper', () => rbox(m, [x0 + run / 2, (y[0] + y[1]) / 2, z + (Math.cos(an) * h + Math.sin(an) * w) / 2], ux, w / 2, Y, (y[1] - y[0]) / 2, uz, h / 2, 0, k), { joint: true, sharp: true }));
            x += run + 0.02 + R() * 0.05;
          } else x += R() < 0.25 ? 0.01 + R() * 0.05 : 0.001;
        }
      }
      if (hi) { for (const it of items) it.draw(); return; }
      // (far off: four blocks a bay, each its first book's color)
      const nB = Math.max(1, Math.min(4, items.length)), per = Math.ceil(items.length / nB);
      for (let i = 0; i < items.length; i += per) {
        const q = items.slice(i, i + per), e = 0.0008;
        cube(name, Math.min(...q.map((v) => v.x0)) + e, Math.max(...q.map((v) => v.x1)) - e, Math.min(...q.map((v) => v.y[0])), Math.max(...q.map((v) => v.y[1])), z, Math.max(...q.map((v) => v.z1)), lin(q[0].c));
      }
    }
    // a stack of one title lying on a top
    const kPg = lin(0xece4d0);
    function stack(name, cx, cy, z, n, R, o = {}) {
      const bw = (kids ? 0.19 : 0.14) + 0.02 * R(), bd = 0.2 + 0.025 * R(), th = kids ? 0.014 : 0.022 + 0.01 * R(), bk = o.i != null ? { i: o.i, c: PR.hex(o.i) } : o.c != null ? { i: -1, c: o.c } : title(R), c = bk.c, k = lin(c), k2 = lin(pick(FOIL, R)), top = z + n * th;
      if (!hi) { R(); cube(name, cx - bw / 2, cx + bw / 2, cy - bd / 2, cy + bd / 2, z, top, k); return top; }
      const J = F.rng((Math.round(R() * 1e6) + 7) >>> 0); // (its own jitter: both levels roll alike)
      for (let i = 0; i < n; i++) { const o1 = (i % 2 ? 0.0065 : 0.0005) - J() * 0.006, o2 = (J() - 0.5) * 0.008; const a0 = cx - bw / 2 + o1, a1 = cx + bw / 2 + o1, b0 = cy - bd / 2 + o2, b1 = cy + bd / 2 + o2, c0 = z + i * th, c1 = c0 + th; const q = name + '.' + i; cube(q + '.lo', a0, a1, b0 + 0.004, b1, c0, c0 + 0.004, k); cube(q + '.pages', a0 + 0.004, a1 - 0.004, b0 + 0.004, b1 - 0.005, c0 + 0.004, c1 - 0.004, kPg); cube(q + '.hi', a0, a1, b0 + 0.004, b1, c1 - 0.004, c1, k); cube(q + '.spine', a0, a1, b0, b0 + 0.004, c0, c1, k); if (bk.i >= 0) PR.lying(m, q + '.spine', bk.i, a0, a1, c0, c1, b0); if (i === n - 1 && bk.i >= 0) PR.flat(m, q + '.hi', bk.i, a0, a1, b0, b1, c1); else if (i === n - 1) cube(q + '.hi', cx - bw / 2 + 0.022 + o1, cx + bw / 2 - 0.022 + o1, cy + o2 - 0.01, cy + o2 + 0.05, top, top + 0.0012, k2); }
      return top;
    }
    // one standing face out on a little easel, facing sg along y
    function easel(name, cx, cy, z, R, sg = -1) {
      const w = 0.15, h = kids ? 0.21 : 0.22, a = 0.26, ca = Math.cos(a), sa = Math.sin(a), bk = title(R), k = lin(bk.c), k2 = lin(pick(FOIL, R)), up = [0, -sg * sa, ca], out = [0, sg * ca, sa], t = 0.012, z0 = z + (hi ? 0.012 : 0);
      const c = [cx, cy, z0 + (h / 2) * ca + t * sa / 2];
      if (hi) m.as(name + '.easel', 'powder', () => rbox(m, [cx, cy - sg * -0.01, z + 0.006], X, 0.055, Y, 0.05, Z, 0.006, 0, lin(0x26272a)), { joint: true, sharp: true });
      m.as(name, 'paper', () => { rbox(m, c, X, w / 2, up, h / 2, [0, -out[1], -out[2]], t / 2, 0, k); }, { joint: true, sharp: true });
      if (hi && bk.i >= 0) PR.face(m, name, bk.i, [0, 1, 2].map((q) => c[q] + out[q] * (t / 2)), sg < 0 ? X : [-1, 0, 0], w / 2, up, h / 2);
      else if (hi) m.as(name, 'paper', () => { const f = [c[0] + up[0] * 0.03 + out[0] * (t / 2 + 0.0006), c[1] + up[1] * 0.03 + out[1] * (t / 2 + 0.0006), c[2] + up[2] * 0.03 + out[2] * (t / 2 + 0.0006)]; rbox(m, f, X, w / 2 - 0.02, up, 0.03, [0, -out[1], -out[2]], 0.0006, 0, k2); }, { joint: true, sharp: true });
    }
    return { row, stack, easel, cube, C, title, PR };
  }
  F.books = books;

  // ---- the cases ---------------------------------------------------------------------------------
  const nBays = (s) => Math.max(1, Math.min(8, Math.floor(s.bays)));
  // (s.run: a longer one, set by a shop that fits it to a wall, never rolled)
  const BASE = 0.1, T = 0.022, PITCH = 0.3;
  const crownOf = (s) => (s.kind === 'wall' && (s.build === 'cornice' || s.build === 'arched') ? 0.2 : 0);
  const levelsOf = (s) => (s.kind === 'bin' ? 3 : s.kind === 'rack' ? Math.max(3, Math.min(4, Math.round((s.height - 0.2) / 0.28))) : Math.max(s.kind === 'low' ? 2 : 3, Math.round((s.height - BASE - crownOf(s)) / PITCH)));
  F.bookcaseWidth = (s) => nBays(s) * s.bayW;
  const paint = (s, r) => (s.finish === 'painted' ? pick(PAINT, r) : F.STAIN[pick(SPECIES[s.species] || ['natural'], r)]);
  F.family({
    id: 'bookcase', name: 'Bookcase', kind: 'shelving',
    budget: (s) => { const n = nBays(s) * levelsOf(s) * (s.kind === 'island' ? 2 : 1); return { l0: 4500 + 1300 * n, l1: 700 + 110 * n }; },
    slots: {
      kind: ['wall', 'island', 'low', 'rack', 'bin'],
      build: ['plain', 'cornice', 'arched', 'cottage', 'pipe'],
      finish: ['wood', 'painted'],
      ends: ['panel', 'faceout'],
      ladder: ['none', 'ladder'],
      goods: ['new', 'used', 'kids'],
      species: Object.keys(SPECIES),
    },
    dims: {
      bays: (s) => [1, s.run ? 8.99 : 3.99],
      bayW: () => [0.7, 1.0],
      height: (s) => (s.kind === 'wall' ? (s.ladder === 'ladder' ? [2.35, 2.9] : [1.9, 2.9]) : s.kind === 'island' ? [1.25, 1.6] : s.kind === 'low' ? [0.8, 1.05] : s.kind === 'bin' ? [0.62, 0.72] : [1.05, 1.35]),
      depth: (s) => (s.kind === 'bin' ? [0.46, 0.54] : s.kind === 'rack' ? [0.34, 0.42] : [0.26, 0.34]),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('build')) {
        if (s.kind === 'island' && s.build === 'arched') out.push('an arched head is for a case against the wall');
        if (s.kind === 'low' && ['arched', 'pipe'].includes(s.build)) out.push('a low case has no arches or pipe');
        if ((s.kind === 'rack' || s.kind === 'bin') && s.build !== 'plain') out.push('a picture-book rack or bin is plain (as a placeholder)');
      }
      if (def('finish') && s.build === 'pipe' && s.finish !== 'wood') out.push('pipe shelving has wood planks');
      if (def('ends') && s.ends === 'faceout' && (s.kind !== 'island' || s.build === 'pipe')) out.push('books face out on the ends of an island (panel as a placeholder)');
      if (def('ladder') && s.ladder === 'ladder' && (s.kind !== 'wall' || s.build === 'pipe')) out.push('a rolling ladder is for a tall case against the wall');
      if (def('goods') && (s.kind === 'rack' || s.kind === 'bin') && s.goods !== 'kids') out.push('a picture-book rack or bin holds picture books');
      return out;
    },
    bad: [{ kind: 'island', build: 'arched' }, { kind: 'rack', goods: 'used' }, { build: 'pipe', finish: 'painted' }],
    styles: {
      library: { build: ['cornice', 'arched'], goods: ['new', 'used'] },
      colonial: { build: ['cornice', 'arched', 'cottage'], finish: ['painted', 'wood'], goods: ['new', 'used'] },
      cottage: { build: ['cottage'], goods: ['new', 'used'] },
      trade: { build: ['plain'], goods: ['new', 'used'] },
      loft: { build: ['pipe'], goods: ['new', 'used'] },
      kids: { kind: ['low', 'rack', 'bin'], goods: ['kids'] },
    },
    palette: (s, r) => ({ frame: paint(s, r), seed: Math.floor(r() * 1e9), stock: Math.floor(r() * 1e9) }),
    details(s) {
      if (s.kind === 'bin') return ['leg', 'floor', 'side', 'end', 'goods'];
      if (s.kind === 'rack') return ['end', 'back', 'ledge', 'lip', 'goods'];
      return ['shelf', 'goods', 'top', s.build === 'pipe' ? 'post' : 'end', s.build !== 'pipe' && 'back', s.build !== 'pipe' && 'base', s.build === 'cornice' && 'pilaster', crownOf(s) > 0 && 'crown', s.build === 'arched' && 'arch', s.build === 'cottage' && 'stile', s.ladder === 'ladder' && 'ladder', s.ends === 'faceout' && 'ledge'];
    },
    build: (s, lod, m) => buildCase(s, lod, m),
  });

  function buildCase(s, lod, m) {
    const hi = lod === 0, tools = F.kitTools(m, hi), { rod } = tools, B0 = tools.box, B = books(m, hi, s.colors.stock ?? s.colors.seed, s.goods);
    const n = nBays(s), W = n * s.bayW, x0 = -W / 2, x1 = W / 2, H = s.height, wood = s.finish === 'wood', mat = wood ? s.species : 'gloss', kF = lin(s.colors.frame);
    const grain = (d) => (wood ? { grain: d } : {}), UP = grain([0, 0, 1]), ALONG = grain([1, 0, 0]), painted0 = grain([0, 1, 0]);
    const box = (name, a0, a1, b0, b1, c0, c1, r, o) => B0(name, mat, sn(a0), sn(a1), sn(b0), sn(b1), c0 && sn(c0), sn(c1), hi ? r : 0, kF, o);
    const shelves = [], probes = [], bx = (i) => x0 + T / 2 + ((W - T) * i) / n; // (the upright's middle)
    if (s.kind === 'bin') {
      // a sloping floor would hide the books: a level one, the front side lower than the back
      const D = s.depth, zf = 0.34, y0 = -D / 2, y1 = D / 2;
      for (let i = 0; i <= n; i++) if (i === 0 || i === n || hi) for (const y of [y0 + 0.03, y1 - 0.03]) box('leg.' + i + (y > 0 ? '.b' : '.f'), bx(i) - 0.02 + (i === 0 ? 0.01 : i === n ? -0.01 : 0), bx(i) + 0.02 + (i === 0 ? 0.01 : i === n ? -0.01 : 0), y - 0.02, y + 0.02, 0, zf - 0.02, 0.003, UP);
      box('floor', x0, x1, y0, y1, zf - 0.02, zf, 0.002, ALONG);
      box('side.f', x0, x1, y0, y0 + 0.018, zf, H - 0.16, 0.004, ALONG); box('side.b', x0, x1, y1 - 0.018, y1, zf, H, 0.004, ALONG);
      for (let i = 0; i <= n; i++) if (i === 0 || i === n || hi) box((i === 0 || i === n ? 'end.' : 'end.div.') + i, bx(i) - 0.009 + (i === 0 ? -0.002 : i === n ? 0.002 : 0), bx(i) + 0.009 + (i === 0 ? -0.002 : i === n ? 0.002 : 0), y0 + 0.018, y1 - 0.018, zf, H - 0.08, 0.004, painted0);
      for (let i = 0; i < n; i++) {
        const a = bx(i) + 0.02, b = bx(i + 1) - 0.02, cols = Math.max(1, Math.floor((b - a) / 0.24)), cw = (b - a) / cols;
        for (let c = 0; c < cols; c++) {
          const R = F.rng(((s.colors.stock ?? s.colors.seed) ^ (i * 7919 + c * 131 + 23)) >>> 0), nm = 'goods.' + i + '.' + c, cx = a + cw * (c + 0.5);
          if (!hi) { B.cube(nm, cx - 0.084, cx + 0.084, y0 + 0.04, y1 - 0.05, zf, zf + 0.22, lin(B.title(R).c)); continue; }
          for (let q = 0, y = y0 + 0.04; y < y1 - 0.09 && q < 14; q++, y += 0.024 + R() * 0.012) {
            const an = 0.1 + R() * 0.08, h = 0.2 + R() * 0.05, w = 0.15 + R() * 0.02, bw = B.title(R), up = [0, Math.sin(an), Math.cos(an)], bk = [0, Math.cos(an), -Math.sin(an)], ct = [cx + (R() - 0.5) * 0.012, y + (h / 2) * Math.sin(an) + 0.006, zf + (h / 2) * Math.cos(an) + 0.006 * Math.sin(an) + 0.0003];
            m.as(nm, 'paper', () => { rbox(m, ct, [1, 0, 0], w / 2, bk, 0.005, up, h / 2, 0, lin(bw.c)); if (bw.i < 0) rbox(m, [ct[0], ct[1] - bk[1] * 0.0058 + up[1] * h * 0.26, ct[2] - bk[2] * 0.0058 + up[2] * h * 0.26], [1, 0, 0], w / 2 - 0.02, bk, 0.0008, up, 0.022, 0, lin(pick(FOIL, R))); }, { joint: true, sharp: true });
            if (bw.i >= 0) B.PR.face(m, nm, bw.i, [ct[0], ct[1] - bk[1] * 0.005, ct[2] - bk[2] * 0.005], [1, 0, 0], w / 2, up, h / 2);
          }
        }
      }
      probes.push({ name: 'height', size: 'height', value: H, range: [0.62, 0.72] });
      return { mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 }, shelves, probes };
    }
    if (s.kind === 'rack') {
      // picture books face out: ledges stepping back up between solid ends, a lip along each
      const D = s.depth, L = levelsOf(s), step = (D - 0.1) / L, rise = (H - 0.2) / L;
      for (let i = 0; i <= n; i++) if (i === 0 || i === n || hi) box((i === 0 || i === n ? 'end.' : 'end.div.') + i, bx(i) - T / 2, bx(i) + T / 2, -D / 2, D / 2, 0, H, 0.004, UP);
      for (let i = 0; i < (hi ? n : 1); i++) box('back.' + i, hi ? bx(i) + T / 2 : x0 + T, hi ? bx(i + 1) - T / 2 : x1 - T, D / 2 - 0.015, D / 2 - 0.001, 0, H - 0.01, 0, UP);
      for (let i = 0; i < n; i++) {
        const a = bx(i) + T / 2, b = bx(i + 1) - T / 2;
        for (let j = 0; j < L; j++) {
          if (!hi && i === 0) box('ledge.' + j, x0 + T, x1 - T, -D / 2 + 0.016 + j * step, D / 2 - 0.016, 0.122 + j * rise, 0.14 + j * rise, 0, ALONG);
          const yf = -D / 2 + 0.004 + j * step, yb = j === L - 1 ? D / 2 - 0.016 : yf + step + 0.05, z = 0.14 + j * rise, nm = 'goods.' + i + '.' + j;
          if (hi) box('ledge.' + i + '.' + j, a, b, yf + 0.012, yb, z - 0.018, z, 0, ALONG);
          if (hi) box('lip.' + i + '.' + j, a, b, yf, yf + 0.012, z - 0.03, z + 0.035, 0.003, ALONG);
          // (the riser behind it, that the books lean on)
          if (hi) box('riser.' + i + '.' + j, a, b, yb - 0.012, yb, z, Math.min(H - 0.01, z + rise - 0.018), 0, ALONG);
          const R = F.rng(((s.colors.stock ?? s.colors.seed) ^ (i * 7919 + j * 131 + 17)) >>> 0), w = 0.16, cnt = Math.max(1, Math.floor((b - a - 0.02) / (w + 0.02))), gap = (b - a - cnt * w) / (cnt + 1), an = 0.14, h = Math.min(0.24, rise - 0.03 + 0.02);
          if (!hi) { B.cube(nm, a + gap, b - gap, yb - 0.0125 - h * Math.sin(an) - 0.0118, yb - 0.0125, z, z + h * Math.cos(an) + 0.0018, lin(B.title(R).c)); continue; }
          for (let q = 0; q < cnt; q++) {
            const cx = a + gap + w / 2 + q * (w + gap), yB = yb - 0.0125, c = [cx, yB - 0.005 * Math.cos(an) - (h / 2) * Math.sin(an), z + (h / 2) * Math.cos(an) + 0.005 * Math.sin(an) + 0.0005], up = [0, Math.sin(an), Math.cos(an)], bk = [0, Math.cos(an), -Math.sin(an)], bw = B.title(R), k = lin(bw.c), k2 = lin(pick(B.C, R));
            m.as(nm, 'paper', () => { rbox(m, c, [1, 0, 0], w / 2 - 0.004 * (q % 2), bk, 0.005, up, h / 2, 0, k); if (bw.i < 0) rbox(m, [c[0], c[1] - bk[1] * 0.0058 + up[1] * 0.02, c[2] - bk[2] * 0.0058 + up[2] * 0.02], [1, 0, 0], w / 2 - 0.03, bk, 0.0008, up, 0.045, 0, k2); }, { joint: true, sharp: true });
            if (bw.i >= 0) B.PR.face(m, nm, bw.i, [c[0], c[1] - bk[1] * 0.005, c[2] - bk[2] * 0.005], [1, 0, 0], w / 2 - 0.004 * (q % 2), up, h / 2);
          }
        }
      }
      probes.push({ name: 'height', size: 'height', value: H, range: [1.05, 1.35] });
      return { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, shelves, probes };
    }
    const island = s.kind === 'island', pipe = s.build === 'pipe', Df = s.depth, back = 0.012, D = island ? 2 * Df + back : Df;
    const crown = crownOf(s), trim = s.build === 'cornice' || s.build === 'arched', nS = levelsOf(s), zTop = H - crown, pitch = (zTop - BASE) / nS, capT = s.build === 'cottage' ? 0.04 : 0.025;
    const yB = island ? back / 2 : D / 2 - back; // (where a face's shelves meet the back)
    const faces = island ? [-1, 1] : [-1], yFront = -D / 2;
    if (pipe) {
      // iron pipe at the four corners of each bay, flanges on the floor, planks through them
      const kP = lin(0x2c2d30);
      for (let i = 0; i <= n; i++) for (const y of [-D / 2 + 0.03, D / 2 - 0.03]) {
        const x = Math.min(x1 - 0.02, Math.max(x0 + 0.02, bx(i))), nm = 'post.' + i + (y > 0 ? '.b' : '.f');
        rod(nm, 'powder', [x, y, hi ? 0.004 : 0], [x, y, H], 0.013, kP, { n: hi ? 8 : 4 });
        if (hi) tools.lathe(nm + '.flange', 'powder', [x, y, 0], [0, 0, 1], [[0, 0.028], [0.008, 0.028], [0.012, 0.018]], 10, kP);
      }
      for (let j = 0; j <= nS; j++) box(j === nS ? 'top' : 'shelf.' + j, x0, x1, -D / 2, D / 2, BASE + j * pitch - 0.032 - (j === nS ? 0.02 : 0), BASE + j * pitch - (j === nS ? 0.02 : 0), 0.004, ALONG);
    } else {
      for (let i = 0; i <= n; i++) box((i === 0 || i === n ? 'end.' : 'end.div.') + i, bx(i) - T / 2, bx(i) + T / 2, yFront, D / 2, 0, zTop - capT, 0.002, UP);
      for (let i = 0; i < n; i++) box('back.' + i, bx(i) + T / 2, bx(i + 1) - T / 2, island ? -back / 2 : D / 2 - back, island ? back / 2 : D / 2 - 0.001, 0.01, zTop - capT, 0, UP);
      const o = trim ? 0.012 : s.build === 'cottage' ? 0.02 : 0.004;
      box('top', x0 - o, x1 + o, yFront - o, island ? D / 2 + o : D / 2, zTop - capT, zTop, s.build === 'cottage' ? 0.012 : 0.003, ALONG);
      for (const sg of faces) {
        const f = sg < 0 ? '' : '.b', at = (d0, d1) => { const e = (sg * D) / 2, p = e + sg * d0, q = e + sg * d1; return [Math.min(p, q), Math.max(p, q)]; }; // (d: out from the face)
        // the base: a plinth set in, or a molding standing proud
        if (trim || s.build === 'cottage') { box('base' + f, x0 - 0.012, x1 + 0.012, ...at(0, 0.012), 0, BASE + 0.02, 0.003, ALONG); if (hi) box('base.bead' + f, x0 - 0.008, x1 + 0.008, ...at(0, 0.008), BASE + 0.02, BASE + 0.034, 0.003, ALONG); }
        else for (let i = 0; i < n; i++) box('base' + f + '.' + i, bx(i) + T / 2, bx(i + 1) - T / 2, ...at(-0.045, -0.03), 0, BASE - T, 0, ALONG);
        if (s.build === 'cornice') for (let i = 0; i <= n; i++) {
          // (a pilaster on each upright: a flat strip, its cap and foot)
          const c = Math.min(x1 - 0.032, Math.max(x0 + 0.032, bx(i))), z0 = BASE + (hi ? 0.034 : 0.02), z1 = zTop - capT;
          box('pilaster' + f + '.' + i, c - 0.03, c + 0.03, ...at(0, 0.01), z0, z1, 0.002, UP);
          if (hi) box('pilaster' + f + '.' + i + '.cap', c - 0.036, c + 0.036, ...at(0.01, 0.016), z1 - 0.05, z1 - 0.01, 0.002, ALONG);
        }
        if (s.build === 'cottage') for (let i = 0; i <= n; i++) { const c = Math.min(x1 - 0.028, Math.max(x0 + 0.028, bx(i))); box('stile' + f + '.' + i, c - 0.028, c + 0.028, ...at(0, 0.014), BASE + (hi ? 0.034 : 0.02), zTop - capT, 0.003, UP); }
        if (s.build === 'arched') for (let i = 0; i < n; i++) {
          // (the arched head: a board across the bay's top, its lower edge a flat arc)
          const a = bx(i) + T / 2, b = bx(i + 1) - T / 2, zt = zTop - capT, rise = 0.11, foot = 0.13, N = hi ? 12 : 4, [ya, yb] = at(-0.018, 0), P = [];
          for (let q = 0; q <= N; q++) { const u = q / N; P.push([a + (b - a) * u, zt - foot + rise * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))]); }
          m.as('arch' + f + '.' + i, mat, () => {
            for (let q = 0; q < N; q++) {
              const [xa, za] = P[q], [xb, zb] = P[q + 1], l = Math.hypot(xb - xa, zb - za);
              m.quad([xa, ya, za], [xb, ya, zb], [xb, ya, zt], [xa, ya, zt], [0, -1, 0], kF);
              m.quad([xb, yb, zb], [xa, yb, za], [xa, yb, zt], [xb, yb, zt], [0, 1, 0], kF);
              m.quad([xa, yb, za], [xb, yb, zb], [xb, ya, zb], [xa, ya, za], [(zb - za) / l, 0, -(xb - xa) / l], kF);
              m.quad([xa, ya, zt], [xb, ya, zt], [xb, yb, zt], [xa, yb, zt], [0, 0, 1], kF);
            }
            m.quad([a, yb, P[0][1]], [a, ya, P[0][1]], [a, ya, zt], [a, yb, zt], [-1, 0, 0], kF);
            m.quad([b, ya, P[N][1]], [b, yb, P[N][1]], [b, yb, zt], [b, ya, zt], [1, 0, 0], kF);
          }, { joint: true, sharp: true });
        }
      }
      // (beaded boards on a cottage case's ends)
      if (s.build === 'cottage' && hi) for (const [e, sx] of [[x0, -1], [x1, 1]]) { const c = Math.max(3, Math.round(D / 0.08)); for (let q = 1; q < c; q++) { const y = yFront + (D * q) / c; box('stile.bead.' + (sx < 0 ? 0 : 1) + '.' + q, Math.min(e, e + sx * 0.004), Math.max(e, e + sx * 0.004), y - 0.006, y + 0.006, BASE + 0.04, zTop - capT - 0.01, 0, UP); } }
      if (crown) {
        // the frieze, and the crown stepping out over it
        const f = (nm, o1, z0, z1, r) => box(nm, x0 - o1, x1 + o1, yFront - o1, D / 2, z0, z1, r, ALONG);
        f('crown.frieze', 0.004, zTop, H - 0.085, 0.002);
        f('crown.0', 0.018, H - 0.085, H - 0.062, 0.004);
        f('crown.1', 0.034, H - 0.062, H - 0.03, 0.008);
        f('crown.2', 0.05, H - 0.03, H, 0.004);
      }
    }
    // the shelves and what is on them
    for (const sg of faces) for (let j = 0; j < nS; j++) for (let i = 0; i < n; i++) {
      const tag = (sg < 0 ? '' : '.b') + '.' + j + '.' + i, edge = pipe ? 0.02 : 0, a = pipe ? bx(i) + 0.022 : bx(i) + T / 2, b = pipe ? bx(i + 1) - 0.022 : bx(i + 1) - T / 2, z = BASE + j * pitch;
      const yf = (sg * D) / 2 - sg * (0.004 + edge), yb = pipe ? (island ? sg * 0.004 : D / 2 - 0.05) : island ? sg * yB : yB;
      if (!pipe) box('shelf' + tag, a, b, Math.min(yf, yb), Math.max(yf, yb), z - T, z, 0.002, ALONG);
      const top = j === nS - 1 ? (pipe ? 0.055 : capT) : pipe ? 0.032 : T, head = s.build === 'arched' && j === nS - 1 ? 0.13 : 0.012;
      B.row('goods' + tag, a, b, yf - sg * 0.004, yb, z, pitch - top - head, sg);
      shelves.push({ rect: [a + 0.02, Math.min(yf, yb) + 0.02, b - 0.02, Math.max(yf, yb) - 0.02], z });
    }
    // an island's or a low case's top: a few face out, a stack or two
    if (island || s.kind === 'low') {
      const R = F.rng(((s.colors.stock ?? s.colors.seed) ^ 0x3c1f) >>> 0), zt = pipe ? H - 0.02 : H;
      for (let i = 0; i < n; i++) { const cx = (bx(i) + bx(i + 1)) / 2; if (R() < 0.7) B.easel('goods.top.' + i, cx - 0.14, 0, zt, R, island && R() < 0.5 ? 1 : -1); if (R() < 0.55) B.stack('goods.pile.' + i, cx + 0.15, 0, zt, 2 + Math.floor(R() * 4), R); }
    }
    // books face out on an island's ends: two ledges with a lip
    if (s.ends === 'faceout') for (const [e, sx] of [[x0, -1], [x1, 1]]) for (const j of [0, 1]) {
      const z = 0.62 + j * 0.36, x = (d0, d1) => [Math.min(e + sx * d0, e + sx * d1), Math.max(e + sx * d0, e + sx * d1)], R = F.rng(((s.colors.stock ?? s.colors.seed) ^ (j * 77 + (sx > 0 ? 5 : 9))) >>> 0);
      if (z + 0.25 > zTop - capT) continue;
      const nm = 'ledge.' + (sx > 0 ? 1 : 0) + '.' + j, hw = D / 2 - 0.05;
      B0(nm, mat, ...x(-0.004, 0.05), -hw, hw, z - 0.016, z, 0, kF, SHARP);
      B0(nm + '.lip', mat, ...x(0.05, 0.06), -hw, hw, z - 0.016, z + 0.025, 0, kF, SHARP);
      for (const sy of [-1, 1]) { const cy = sy * hw * 0.5, w = Math.min(0.15, hw - 0.03), bw = B.title(R); B.cube('goods.end.' + (sx > 0 ? 1 : 0) + '.' + j, ...x(0.012, 0.03), cy - w / 2, cy + w / 2, z, z + 0.225, lin(bw.c)); if (hi && bw.i >= 0) B.PR.face(m, 'goods.end.' + (sx > 0 ? 1 : 0) + '.' + j, bw.i, [e + sx * 0.03, cy, z + 0.1125], [0, sx, 0], w / 2, [0, 0, 1], 0.1125); else if (hi) B.cube('goods.end.' + (sx > 0 ? 1 : 0) + '.' + j, ...x(0.03, 0.0312), cy - w / 2 + 0.02, cy + w / 2 - 0.02, z + 0.1, z + 0.16, lin(pick(FOIL, R))); }
    }
    // a rolling ladder: a brass rail along the case, the ladder hooked on it, nearly upright
    if (s.ladder === 'ladder') {
      const zr = Math.min(zTop - 0.16, 2.35), proud = 0.03, yr = yFront - proud - 0.012, kB = lin(0xb8923e), kL = lin(F.STAIN.walnut), R = F.rng(s.colors.seed | 0);
      if (hi) rod('ladder.rail', 'brass', [x0, yr, zr], [x1, yr, zr], 0.011, kB, { n: 8 }); else B0('ladder.rail', 'brass', x0, x1, yr - 0.011, yr + 0.011, zr - 0.011, zr + 0.011, 0, kB);
      for (let i = 0; i <= n; i++) { const x = bx(i); rod('ladder.bracket.' + i, 'brass', [x, yFront + 0.012, zr], [x, yr, zr], 0.007, kB, { n: 6 }); }
      const cx = x0 + 0.3 + R() * Math.max(0, W - 0.6), lw = 0.2, yTop = yr - 0.03, yFoot = yTop - 0.2, rungs = Math.floor((zr - 0.2) / 0.28), py = (z) => yFoot + ((yTop - yFoot) * z) / (zr + 0.1);
      for (const sx of [-1, 1]) {
        const x = cx + sx * lw, l = Math.hypot(yTop - yFoot, zr + 0.1), v = [0, (yTop - yFoot) / l, (zr + 0.1) / l], u = [1, 0, 0];
        m.as('ladder.side.' + (sx > 0 ? 1 : 0), 'walnut', () => K.sweepPath(m, Array.from({ length: 7 }, (_, q) => [x, py(0.03 + ((zr + 0.04) * q) / 6), 0.03 + ((zr + 0.04) * q) / 6]), K.rrect(0.012, 0.032, 0, 0), kL, u, { smooth: false }), { joint: true });
        tools.lathe('ladder.wheel.' + (sx > 0 ? 1 : 0), 'rubber', [x - 0.01, py(0.03), 0.03], [1, 0, 0], [[0, 0.03], [0.02, 0.03]], 12, tools.kRub);
        rod('ladder.hook.' + (sx > 0 ? 1 : 0), 'brass', [x, yr, zr], [x, py(zr), zr], 0.008, kB, { n: 6 });
      }
      for (let q = 1; q <= rungs; q++) { const z = q * 0.28; B0('ladder.rung.' + q, 'walnut', cx - lw + 0.01, cx + lw - 0.01, py(z) - 0.045, py(z) + 0.03, z - 0.02, z, 0, kL); }
    }
    probes.push({ name: 'height', size: 'height', value: H, range: s.kind === 'wall' ? [1.9, 2.9] : island ? [1.25, 1.6] : [0.8, 1.05] });
    const wall = s.kind === 'wall' && !pipe;
    return Object.assign({ mount: 'floor', clearance: { front: 0.9, back: island ? 0.9 : 0, side: 0 }, shelves, probes }, wall ? { wall: true } : {});
  }

  // ---- the tables --------------------------------------------------------------------------------
  const isRound = (s) => s.look === 'round' || s.look === 'kids';
  F.family({
    id: 'booktable', name: 'Book table', kind: 'shelving',
    budget: () => ({ l0: 16000, l1: 1200 }),
    slots: {
      look: ['apron', 'turned', 'trestle', 'tiered', 'cabinet', 'round', 'kids'],
      finish: ['wood', 'painted'],
      lay: ['stacks', 'easels', 'pile'],
      goods: ['new', 'used', 'kids'],
      species: Object.keys(SPECIES),
    },
    dims: {
      w: (s) => (s.look === 'round' ? [1.0, 1.35] : s.look === 'kids' ? [1.3, 1.45] : [1.1, 1.8]),
      d: (s) => (isRound(s) ? [0, 0] : s.look === 'tiered' ? [0.84, 0.95] : [0.7, 0.95]),
      h: (s) => (s.look === 'kids' ? [0.5, 0.56] : [0.72, 0.8]),
    },
    rules(s) {
      const out = [];
      if (s.goods !== undefined && (s.look === 'kids') !== (s.goods === 'kids')) out.push('picture books go on the low table, and it holds only those');
      return out;
    },
    bad: [{ look: 'kids', goods: 'new' }],
    styles: {
      plain: { look: ['apron'] },
      farm: { look: ['turned', 'trestle'] },
      cabinet: { look: ['cabinet'] },
      tiers: { look: ['tiered'] },
      kids: { look: ['kids'], goods: ['kids'] },
    },
    palette: (s, r) => ({ wood: paint(s, r), top: F.STAIN[pick(SPECIES[s.species] || ['natural'], r)], seed: Math.floor(r() * 1e9), stock: Math.floor(r() * 1e9) }),
    details: (s) => ({ apron: ['top', 'leg', 'apron'], turned: ['top', 'leg', 'apron'], trestle: ['top', 'foot', 'post', 'stretcher'], tiered: ['top', 'leg', 'shelf', 'tier'], cabinet: ['top', 'body', 'panel'], round: ['top', 'post', 'foot'], kids: ['top', 'post', 'foot', 'stool'] })[s.look].concat('book'),
    build: (s, lod, m) => buildTable(s, lod, m),
  });

  function buildTable(s, lod, m) {
    const hi = lod === 0, tools = F.kitTools(m, hi), { lathe } = tools, N = (a, b) => (hi ? a : b);
    const round = isRound(s), W = s.w, D = round ? s.w : s.d, H = s.h, x0 = -W / 2, x1 = W / 2, y0 = -D / 2, y1 = D / 2, R = F.rng((s.colors.stock ?? s.colors.seed) | 0), S = F.rng(s.colors.seed | 0);
    const B = books(m, hi, s.colors.stock ?? s.colors.seed, s.goods), painted = s.finish === 'painted', mat = painted ? 'gloss' : s.species, k = lin(s.colors.wood), kTop = lin(s.colors.top);
    const X = painted ? {} : { grain: [1, 0, 0] }, Z = painted ? {} : { grain: [0, 0, 1] };
    const box = (name, a0, a1, b0, b1, c0, c1, r, o) => tools.box(name, mat, sn(a0), sn(a1), sn(b0), sn(b1), c0 && sn(c0), sn(c1), hi ? r : 0, k, o);
    // (a painted table's top is bare wood)
    const top = (name, a0, a1, b0, b1, z1, t) => tools.box(name, s.species, sn(a0), sn(a1), sn(b0), sn(b1), sn(z1 - t), sn(z1), N(0.008, 0), kTop, { grain: [1, 0, 0] });
    const probes = [{ name: 'height', size: 'h', value: H, range: s.look === 'kids' ? [0.5, 0.56] : [0.72, 0.8] }];
    const e = 0.06, legs = tools.corners(x0 + e, x1 - e, y0 + e, y1 - e);
    let tops = [[x0 + 0.05, y0 + 0.05, x1 - 0.05, y1 - 0.05, H]];
    if (s.look === 'apron' || s.look === 'turned' || s.look === 'tiered') {
      top('top', x0, x1, y0, y1, H, 0.032);
      const g = s.look === 'turned' ? 0.036 : 0.028;
      for (const [x, y, i] of legs) {
        box('leg.' + i, x - g, x + g, y - g, y + g, s.look === 'turned' ? H - 0.17 : 0, H - 0.032, 0.004, Z);
        if (s.look === 'turned') lathe('leg.' + i + '.turn', mat, [x, y, 0], [0, 0, 1], [[0, 0.018], [0.03, 0.026], [0.06, 0.018], [0.09, 0.022], [H * 0.45, 0.034], [H - 0.26, 0.026], [H - 0.23, 0.036], [H - 0.2, 0.024], [H - 0.17, 0.034]], 14, k);
      }
      const ax = x1 - e - g, ay = y1 - e - g;
      for (const sy of [-1, 1]) box('apron.' + (sy + 1), -ax, ax, sy * (y1 - e) - 0.01, sy * (y1 - e) + 0.01, H - 0.132, H - 0.032, 0.002, X);
      for (const sx of [-1, 1]) box('apron.' + (sx + 2), sx * (x1 - e) - 0.01, sx * (x1 - e) + 0.01, -ay, ay, H - 0.132, H - 0.032, 0.002, painted ? {} : { grain: [0, 1, 0] });
      if (s.look === 'tiered') {
        // a shelf low between the legs, and a smaller deck standing on the top
        const z = 0.2, w2 = W * 0.3, d2 = 0.135, zt = H + 0.26;
        box('shelf', x0 + e + g - 0.012, x1 - e - g + 0.012, y0 + e + g - 0.012, y1 - e - g + 0.012, z - 0.024, z, 0.003, X);
        for (const [x, y, i] of tools.corners(-w2 + 0.03, w2 - 0.03, -d2 + 0.03, d2 - 0.03)) box('tier.leg.' + i, x - 0.018, x + 0.018, y - 0.018, y + 0.018, H, zt - 0.024, 0.002, Z);
        top('tier', -w2, w2, -d2, d2, zt, 0.024);
        tops = [[-w2 + 0.02, -d2 + 0.01, w2 - 0.02, d2 - 0.01, zt], [x0 + 0.04, y0 + 0.015, x1 - 0.04, -d2 - 0.005, H], [x0 + 0.04, d2 + 0.005, x1 - 0.04, y1 - 0.015, H], [x0 + 0.14, y0 + 0.12, x1 - 0.14, y1 - 0.12, z, 'low']];
      }
    } else if (s.look === 'trestle') {
      top('top', x0, x1, y0, y1, H, 0.045);
      for (const sx of [-1, 1]) {
        const x = sx * (x1 - 0.26);
        box('foot.' + (sx > 0 ? 1 : 0), x - 0.04, x + 0.04, y0 + 0.08, y1 - 0.08, 0, 0.075, 0.008, painted ? {} : { grain: [0, 1, 0] });
        box('post.' + (sx > 0 ? 1 : 0), x - 0.03, x + 0.03, -0.09, 0.09, 0.075, H - 0.115, 0.004, Z);
        box('post.head.' + (sx > 0 ? 1 : 0), x - 0.035, x + 0.035, y0 + 0.12, y1 - 0.12, H - 0.115, H - 0.045, 0.006, painted ? {} : { grain: [0, 1, 0] });
      }
      box('stretcher', -(x1 - 0.28), x1 - 0.28, -0.018, 0.018, 0.26, 0.36, 0.004, X);
    } else if (s.look === 'cabinet') {
      // paneled sides under an overhanging top
      top('top', x0, x1, y0, y1, H, 0.034);
      const o = 0.05, z1 = H - 0.034;
      box('body', x0 + o, x1 - o, y0 + o, y1 - o, 0.07, z1, 0.004, Z);
      box('body.base', x0 + o - 0.014, x1 - o + 0.014, y0 + o - 0.014, y1 - o + 0.014, 0, 0.07, 0.004, X);
      const nx = W > 1.4 ? 3 : 2, pw = (W - 2 * o) / nx, fr = 0.05;
      if (hi) for (const sy of [-1, 1]) for (let i = 0; i < nx; i++) {
        const a = x0 + o + i * pw + fr, b = a + pw - 2 * fr, yy = sy * (y1 - o), [p, q] = [Math.min(yy, yy + sy * 0.006), Math.max(yy, yy + sy * 0.006)];
        for (const [c0, c1, d0, d1, t] of [[a, b, 0.13, 0.15, 0], [a, b, z1 - 0.08, z1 - 0.06, 1], [a, a + 0.02, 0.15, z1 - 0.08, 2], [b - 0.02, b, 0.15, z1 - 0.08, 3]]) box('panel.' + (sy + 1) + '.' + i + '.' + t, c0, c1, p, q, d0, d1, 0, SHARP);
      }
      if (!hi) for (const sy of [-1, 1]) { const yy = sy * (y1 - o); box('panel.' + (sy + 1), x0 + o + fr, x1 - o - fr, Math.min(yy, yy + sy * 0.006), Math.max(yy, yy + sy * 0.006), 0.13, z1 - 0.06, 0, SHARP); }
    } else {
      // round: a turned post on three feet; the kids' one low, four stools drawn up to it
      const kids = s.look === 'kids', r = kids ? 0.4 : W / 2;
      lathe('top', s.species, [0, 0, H - 0.032], [0, 0, 1], [[0, r - 0.012], [0.008, r], [0.026, r], [0.032, r - 0.006]], N(36, 14), kTop);
      lathe('post', mat, [0, 0, 0.1], [0, 0, 1], [[0, 0.06], [0.03, 0.068], [0.08, 0.068], [0.11, 0.045], [(H - 0.13) * 0.55, 0.06], [(H - 0.13) * 0.8, 0.04], [H - 0.15, 0.06], [H - 0.131, 0.06]], N(18, 8), k);
      for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + Math.PI / 6, L = r * 0.68, u = [Math.cos(a), Math.sin(a), 0], v = [-u[1], u[0], 0]; m.as('foot.' + i, mat, () => K.sweepPath(m, [[0.074 / L, 0.15], [0.35, 0.12], [0.66, 0.062], [0.86, 0.033], [1, 0.0305]].map(([q, z]) => [u[0] * L * q, u[1] * L * q, z]), K.rrect(0.026, 0.03, hi ? 0.006 : 0, hi ? 2 : 0), k, v, { smooth: false }), { joint: true }); }
      if (kids) {
        const PAL = [0xd8483a, 0x3a8ac0, 0xe8b83a, 0x4aa06a];
        const q0 = Math.floor(S() * 4), so = W / 2 - 0.15;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + Math.PI / 4, cx = Math.cos(a) * so * 1.0, cy = Math.sin(a) * so * 1.0, hs = 0.3, kS = lin(painted ? PAL[(i + q0) % 4] : s.colors.wood);
          if (!hi) { lathe('stool.' + i, 'gloss', [cx, cy, 0], [0, 0, 1], [[0, 0.145], [hs, 0.145]], 8, kS); continue; }
          lathe('stool.' + i, painted ? 'gloss' : s.species, [cx, cy, hs - 0.028], [0, 0, 1], [[0, 0.138], [0.006, 0.145], [0.022, 0.145], [0.028, 0.138]], N(20, 10), kS);
          for (let q = 0; q < 3; q++) { const b = (q * 2 * Math.PI) / 3 + a; tools.rod('stool.' + i + '.leg.' + q, s.species, [cx + Math.cos(b) * 0.115, cy + Math.sin(b) * 0.115, 0.0015], [cx + Math.cos(b) * 0.08, cy + Math.sin(b) * 0.08, hs - 0.026], 0.013, lin(s.colors.top), { n: 8 }); }
        }
      }
      const q = r * 0.66; tops = [[-q, -q, q, q, H]];
    }
    // ---- the books on it, by its lay: stacks in rows; more standing face out; or a pile stepping up
    // in the middle with stacks round it
    tops.forEach(([a0, b0, a1, b1, z, low], t) => {
      const gx = s.goods === 'kids' ? 0.25 : 0.2, gy = 0.25, nx = Math.max(1, Math.floor((a1 - a0) / gx)), ny = Math.max(1, Math.floor((b1 - b0 + 0.02) / gy));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const cx = a0 + ((a1 - a0) * (i + 0.5)) / nx, cy = b0 + ((b1 - b0) * (j + 0.5)) / ny, nm = 'book.' + t + '.' + i + '.' + j, mid = 1 - Math.max(Math.abs((i + 0.5) / nx - 0.5), ny > 2 ? Math.abs((j + 0.5) / ny - 0.5) : 0) * 2;
        if (round && Math.hypot(cx, cy) > (s.look === 'kids' ? 0.28 : W / 2 - 0.14)) continue;
        const u = R();
        if (low) { B.stack(nm, cx, cy, z, 3 + Math.floor(u * 5), R); continue; }
        if (s.lay !== 'pile' && u < (s.lay === 'easels' ? 0.45 : 0.14)) { B.easel(nm, cx, cy, z, R, j * 2 < ny - 1 || ny === 1 ? -1 : 1); continue; }
        if (u > 0.93) continue; // (sold down to the wood)
        const cnt = s.lay === 'pile' ? Math.round(2 + mid * 9 + R() * 2) : 2 + Math.floor(R() * 6);
        B.stack(nm, cx, cy, z, cnt, R);
      }
    });
    return { mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.9 }, probes, shelves: [] };
  }
})();
