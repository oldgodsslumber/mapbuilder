// A home's media and books (HOME_FURNITURE_LIST.md 3): `mediaconsole` (nine kinds), `hometv` (three sizes, on a
// foot or on the wall, off or on) and `homebookcase` (ten kinds, three heights, three widths, filled four ways).
// F.fillShelf(e, bay, ...) puts things on a shelf. Loads after js/furnish-hometables.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, { pick, SHARP } = F;
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FR = { grain: [0, 1, 0] };
  const BOOK = [0x7a2a26, 0x2a4a6a, 0x3a5a3e, 0xc8a050, 0xe4ddcc, 0x4a3a5a, 0x2a2c30, 0xb86a3a, 0x5a7a86, 0x8a8478];
  const POT = [0x8a9a8c, 0xc87a4a, 0xe8e4da, 0x3a5a6a, 0xb0a08a, 0x2a2c30];

  // ---- what stands on a shelf: bay { a, b, z, room } with its back at y yb and `dep` deep. how: 'books', 'mixed',
  // 'color' (books in order of their color), 'sparse'
  F.fillShelf = function (e, nm, bay, yb, dep, how, rnd) {
    const { hi, box, lathe, loft, lift, ellipse, N, T } = e, { a, b, z, room } = bay, W = b - a, H = room - 0.02;
    if (W < 0.08 || H < 0.08) return;
    if (!hi) { // (far off: one block of books, or nothing)
      if (how === 'sparse') return;
      if (H > 0.12) box(nm, 'gloss', a + 0.01, a + 0.01 + (W - 0.02) * 0.82, yb - Math.min(dep - 0.02, 0.16), yb - 0.004, z, z + Math.min(H, 0.21), 0, lin(pick(BOOK, rnd))); return;
    }
    let x = a + 0.006, i = 0; const end = b - 0.008, hue = Math.floor(rnd() * BOOK.length);
    const row = (to, k) => { while (x < Math.min(to, end) - 0.016) { const w = Math.min(0.016 + rnd() * 0.026, Math.min(to, end) - x), h = Math.min(H, 0.165 + rnd() * 0.095), d = Math.min(dep - 0.015, 0.12 + rnd() * 0.05), r = k != null ? 1 : rnd(), id = r < 0.7 && w > 0.012 ? F.prints.pick('all', r / 0.7) : -1; box(`${nm}.book.${i}`, 'gloss', x, x + w - 0.0008, yb - 0.004 - d, yb - 0.004, z, z + h, w > 0.012 ? 0.002 : 0, id >= 0 ? F.prints.color(id) : lin(k != null ? BOOK[(k + Math.floor((i + 1) / 5)) % BOOK.length] : pick(BOOK, () => (r * 37) % 1))); if (id >= 0) F.prints.spine(e.mesh, `${nm}.book.${i}`, id, x + 0.001, x + w - 0.0018, z + 0.001, z + h - 0.001, yb - 0.004 - d); i++; x += w; } };
    const yc = yb - dep * 0.5, thing = () => {
      const left = end - x; if (left < 0.1) { x = end; return; } const t = Math.floor(rnd() * 7), c = x + Math.min(left, 0.2) / 2, r = Math.min(0.055, left / 2 - 0.01, dep / 2 - 0.02), q = `${nm}.thing.${i++}`, k = lin(pick(POT, rnd));
      if (t === 0) { const h = Math.min(H, 0.14 + rnd() * 0.1); lathe(q, 'china', [c, yc, z], [0, 0, 1], [[0, r * 0.6], [h * 0.35, r], [h * 0.7, r * 0.55], [h * 0.9, r * 0.4], [h, r * 0.55]], 16, k); x += 2 * r + 0.04; }
      else if (t === 1 && left > 0.2) { const n = 2 + Math.floor(rnd() * 3); let zz = z; for (let j = 0; j < n && zz + 0.03 < z + H; j++) { const h = 0.022 + rnd() * 0.014, xa = x + 0.004 + rnd() * 0.012, xb = x + 0.186 + rnd() * 0.01, id = F.prints.pick('all', rnd()); box(`${q}.${j}`, 'gloss', xa, xb, yc - 0.065, yc + 0.065, zz, zz + h, 0.002, F.prints.color(id)); F.prints.lying(e.mesh, `${q}.${j}`, id, xa + 0.001, xb - 0.001, zz + 0.001, zz + h - 0.001, yc - 0.065); zz += h; } x += 0.21; }
      else if (t === 2 && left > 0.16) { const h = Math.min(H, 0.2), w = h * 0.76; T.tslab(q, 'oak', x + 0.01, x + 0.01 + w, [0, yb - 0.075, z + 0.0022], [0, yb - 0.075 + h * 0.24, z + h - 0.004], 0.014, lin(0x3a2a20), { sharp: true }); T.tslab(q + '.pic', 'paper', x + 0.026, x + w - 0.006, [0, yb - 0.0787, z + 0.0192], [0, yb - 0.0787 + (h - 0.04) * 0.24, z + h - 0.0225], 0.004, lin(pick([0x9ab4c4, 0xc8b89a, 0x8aa08a, 0xb8a4a0], rnd)), { sharp: true }); x += w + 0.03; }
      else if (t === 3 && left > 0.17 && H > 0.15) { const h = Math.min(H, 0.3), p = 0.075; lathe(q, 'china', [c, yc, z], [0, 0, 1], [[0, 0.036], [p, 0.05], [p + 0.004, 0.05], [p + 0.005, 0.044]], 16, k); for (let j = 0; j < 9; j++) { const g = j * 2.4, l = 0.05 + (j % 3) * 0.016, u = [Math.cos(g), Math.sin(g)], m = e.mesh, top = Math.min(h - 0.01, p + 0.05 + (j % 4) * 0.028); m.as(`${q}.leaf.${j}`, 'fabric', () => K.sweepPath(m, [[c, yc, z + p - 0.004], [c + u[0] * l * 0.35, yc + u[1] * l * 0.35, z + p + (top - p) * 0.7], [c + u[0] * l * 0.68, yc + u[1] * l * 0.68, z + top], [c + u[0] * l * 1.05, yc + u[1] * l * 1.05, z + top - 0.006 - (j % 2) * 0.008]], [[-0.011, -0.0016], [0.011, -0.0016], [0.011, 0.0016], [-0.011, 0.0016]], lin([0x3a6a3a, 0x4a7a42, 0x2f5a34][j % 3]), [-u[1], u[0], 0]), { joint: true }); } x += 0.17; }
      else if (t === 4 && left > 0.22 && dep > 0.2) { const w = Math.min(left - 0.01, 0.3), h = Math.min(H - 0.01, 0.19), y0 = yb - dep + 0.03, y1 = yb - 0.02; loft(q, 'rattan', [[-0.012, 0], [-0.004, 0.03], [0, h], [-0.012, h], [-0.02, 0.02]].map(([o, zz]) => lift(T.rrect(x + 0.004 - o, x + w - 0.004 + o, y0 - o, y1 + o, 0.03, { nc: 3, sx: 3, sy: 2 }), z + zz)), lin(0xb8905a), { crease: [2, 3] }); x += w + 0.01; }
      else if (t === 5 && left > 0.2) { const KB = [0xb83a30, 0x2a6a8a, 0xe0a83a, 0x3a7a4a]; let zz = z; for (let j = 0; j < 3 && zz + 0.05 < z + H; j++) { box(`${q}.${j}`, 'gloss', x + 0.004, x + Math.min(left - 0.006, 0.27), yb - Math.min(dep - 0.015, 0.25), yb - 0.01, zz, zz + 0.045, 0.002, lin(KB[(j + hue) % 4])); zz += 0.045; } x += Math.min(left, 0.29); }
      else { lathe(q, 'brass', [c, yc, z], [0, 0, 1], [[0, r * 0.7], [0.012, r * 0.7], [0.02, r * 0.2], [0.05, r * 0.2], [0.056, r * 0.55], [0.056 + r * 0.8, r * 0.8], [0.056 + r * 1.4, r * 0.4]].filter(([s]) => s < H), 16, lin(0xb8924a)); x += 2 * r + 0.04; }
    };
    if (how === 'books' || how === 'color') { row(a + W * (0.72 + rnd() * 0.3), how === 'color' ? hue : null); if (end - x > 0.12 && rnd() < 0.6) thing(); return; }
    if (how === 'sparse') { const n = W > 0.55 ? 2 : 1; for (let g = 0; g < n; g++) { const p = a + 0.006 + ((W * g) / n) + rnd() * Math.max(0, W / n - 0.24); x = Math.max(x, p); if (rnd() < 0.45) row(x + 0.1 + rnd() * 0.1, null); else thing(); x += 0.012; } return; }
    for (let g = 0; g < 8 && x < end - 0.05; g++) { if (rnd() < 0.55) { row(x + 0.12 + rnd() * 0.22, null); x += 0.012; } else { thing(); x += 0.012; } }
  };
  const set = (s, lod, m) => Object.assign(F.homeSet(s, lod, m), { mesh: m });
  const LOOK = { colonial: { finish: ['wood', 'painted'], face: ['lip', 'shaker'] }, farmhouse: { finish: ['painted', 'wood'], face: ['shaker', 'plank'] }, midcentury: { finish: ['wood'], face: ['flat'] }, modern: { finish: ['wood', 'black', 'painted'], face: ['flat'] }, dated: { finish: ['wood'], face: ['lip', 'shaker'] } };

  // ---- media consoles ---------------------------------------------------------------------------------------------------
  const MC = {
    doors: { w: [1.2, 1.7], d: [0.4, 0.46], h: [0.6, 0.72] }, shelves: { w: [1.2, 1.7], d: [0.38, 0.44], h: [0.42, 0.52] }, slide: { w: [1.5, 1.9], d: [0.4, 0.46], h: [0.58, 0.68] }, barn: { w: [1.4, 1.8], d: [0.4, 0.46], h: [0.62, 0.74] }, armoire: { w: [1.05, 1.25], d: [0.55, 0.62], h: [1.75, 1.95] },
    wallunit: { w: [2.3, 2.7], d: [0.42, 0.48], h: [1.85, 2.05] }, corner: { w: [1.05, 1.25], d: [0.5, 0.58], h: [0.55, 0.65] }, floating: { w: [1.4, 1.9], d: [0.32, 0.38], h: [0.42, 0.5] }, metal: { w: [1.2, 1.6], d: [0.38, 0.44], h: [0.5, 0.6] },
  };
  const FACED = ['doors', 'barn', 'armoire', 'wallunit', 'corner'];
  F.family({
    id: 'mediaconsole', name: 'Media consoles', kind: 'storage',
    budget: { l0: 16000, l1: 900 },
    slots: { kind: Object.keys(MC), finish: ['wood', 'painted', 'black'], face: ['flat', 'shaker', 'lip', 'plank'] },
    dims: { w: (s) => MC[s.kind].w, d: (s) => MC[s.kind].d, h: (s) => MC[s.kind].h },
    rules(s) {
      const out = [];
      if (s.kind !== undefined && s.face !== undefined && !FACED.includes(s.kind) && s.face !== 'flat') out.push('its doors are flat, or it has none (flat as a placeholder)');
      if (s.kind === 'barn' && s.face !== undefined && s.face !== 'plank') out.push('barn doors are planks'); if (s.face === 'plank' && s.kind !== undefined && s.kind !== 'barn') out.push('only barn doors are planks');
      if (s.finish === 'black' && ['slide', 'armoire', 'wallunit', 'corner'].includes(s.kind)) out.push('it is wood or painted');
      return out;
    },
    bad: [{ kind: 'barn', face: 'flat' }, { kind: 'slide', finish: 'black' }],
    styles: {
      colonial: { kind: ['doors', 'armoire'], ...LOOK.colonial }, farmhouse: { kind: ['barn', 'doors', 'shelves'], ...LOOK.farmhouse, face: ['plank', 'shaker', 'flat'] }, midcentury: { kind: ['slide'], ...LOOK.midcentury },
      modern: { kind: ['floating', 'metal', 'shelves', 'slide', 'doors'], ...LOOK.modern }, dated: { kind: ['wallunit', 'corner', 'armoire', 'doors'], ...LOOK.dated },
    },
    palette: (s, r) => ({ wood: F.homeWood(s, r), pull: pick([0xc9a14a, 0x3a3430, 0xb8a070], r), metal: 0x26282b, seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ doors: ['case', 'door', 'box'], shelves: ['case', 'box'], slide: ['case', 'door', 'leg'], barn: ['case', 'door', 'track'], armoire: ['case', 'door', 'drawer', 'crown'], wallunit: ['case', 'tower', 'bridge', 'door'], corner: ['top', 'case', 'door'], floating: ['case', 'door'], metal: ['frame', 'shelf', 'top'] })[s.kind],
    build(s, lod, m) {
      const e = set(s, lod, m), { hi, T, kW, wm, W, D, H, x0, x1, yf, yb, N, box, rod, rnd } = e, C = T.caseTools({ mat: wm, k: kW, face: s.face, pull: s.finish === 'black' || s.face === 'flat' ? 'bar' : 'knob', kP: lin(s.colors.pull) }), kM = lin(s.colors.metal), kB = lin(0x1a1b1d);
      const meta = { surfaces: [{ z: H, rect: [x0 + 0.05, yf + 0.06, x1 - 0.05, yb - 0.05] }], probes: [{ name: 'height', size: 'h', value: H, range: MC[s.kind].h }], mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
      // the electronics in an open bay
      const gear = (nm, b0, y0, y1) => { if (!hi && s.kind === 'floating') return; const w = b0.b - b0.a; if (w < 0.24 || b0.room < 0.09) return; const c = b0.a + w / 2, k = Math.floor(rnd() * 3), h = Math.min(0.06, b0.room - 0.03); box(nm, 'plastic', c - Math.min(0.19, w / 2 - 0.02), c + Math.min(0.19, w / 2 - 0.02), y1 - 0.27, y1 - 0.03, b0.z, b0.z + h, N(0.004, 0), k === 1 ? lin(0xe4e6e8) : kB); if (hi) { box(nm + '.light', 'bulb', c - 0.12, c - 0.112, y1 - 0.2712, y1 - 0.267, b0.z + h * 0.45, b0.z + h * 0.45 + 0.004, 0, lin(0x3ac0ff), SHARP); if (k === 0 && w > 0.44) box(nm + '.disc', 'plastic', c - 0.05, c + 0.12, y1 - 0.2715, y1 - 0.267, b0.z + h * 0.6, b0.z + h * 0.6 + 0.005, 0, lin(0x050505), SHARP); } };
      switch (s.kind) {
        case 'doors': case 'slide': case 'barn': case 'shelves': {
          const low = s.kind === 'shelves', tp = s.kind === 'slide', z0 = tp ? 0.19 : low ? 0.03 : 0.07, ov = s.kind === 'doors' ? 0.031 : 0.01, a = x0 + ov, b = x1 - ov, yc = s.kind === 'barn' ? yf + 0.052 : s.kind === 'doors' ? yf + 0.046 : tp ? yf + 0.012 : yf + 0.01, q = (b - a) / 3, xs = low && W < 1.35 ? [(a + b) / 2] : [a + q, b - q], zm = (z0 + H - 0.02) / 2 + 0.01;
          const bays = e.openCase('case', a, b, z0, H, yc, yb, { xs, zs: low ? [] : [[], [zm], []], ov });
          if (tp) { T.legs('leg', wm, 'taper', a + 0.05, b - 0.05, yc + 0.03, yb - 0.04, z0 + 0.003, kW); } else box('case.kick', wm, a + 0.03, b - 0.03, yc + 0.03, yb - 0.03, 0, z0 + 0.003, 0, kW.map((v) => v * 0.55), SHARP);
          const zA = z0 + 0.004, zZ = H - 0.026;
          if (s.kind === 'doors') { C.front('door.0', a + 0.002, xs[0], zA, zZ, yc, { hx: xs[0] }); C.front('door.1', xs[1], b - 0.002, zA, zZ, yc, { hx: a }); }
          if (tp) { for (const [i, p, w] of [[0, a + 0.021, xs[0] + 0.03], [1, xs[1] - 0.03, b - 0.021]]) { box('door.' + i, wm, p, w, yc + 0.006, yc + 0.02, zA + 0.018, zZ + 0.004, 0, kW.map((v) => v * 0.92), { ...AL, as: { sharp: true } }); if (hi) { const n = Math.round((w - p) / 0.018); for (let j = 1; j < n; j++) box(`door.slat.${i}.${j}`, wm, p + (j * (w - p)) / n - 0.0055, p + (j * (w - p)) / n + 0.0055, yc + 0.0015, yc + 0.0075, zA + 0.024, zZ - 0.002, 0, kW, { ...UP, as: { sharp: true } }); } } }
          if (s.kind === 'barn') { rod('track', 'powder', [a + 0.004, yc - 0.03, zZ - 0.03], [b - 0.004, yc - 0.03, zZ - 0.03], 0.008, kB, { n: N(8, 4) }); [a + 0.0285, ...(hi ? xs : []), b - 0.0285].forEach((x, i) => { x += i === 0 ? -0.0185 : x > xs[1] ? 0.0185 : 0; box('track.post.' + i, 'powder', x - 0.008, x + 0.008, yc - 0.033, yc + 0.004, zZ - 0.035, zZ - 0.025, N(0.002, 0), kB); }); for (const [i, p, w] of [[0, a + 0.012, xs[0] + 0.012], [1, xs[1] - 0.012, b - 0.012]]) { const y1 = yc - 0.004, z1 = zZ - 0.05; if (hi) { const n = 4, pw = (w - p) / n; for (let j = 0; j < n; j++) box(`door.${i}.${j}`, wm, p + j * pw + 0.001, p + (j + 1) * pw - 0.001, y1 - 0.016, y1, zA + 0.012, z1, 0.002, kW, UP); for (const [j, z] of [[0, zA + 0.05], [1, z1 - 0.04]]) box(`door.batten.${i}.${j}`, wm, p + 0.004, w - 0.004, y1 - 0.026, y1 - 0.0155, z - 0.024, z + 0.024, 0.002, kW, AL); for (const u of [0.18, 0.82]) { const x = p + (w - p) * u; box(`door.hanger.${i}.${u * 100}`, 'powder', x - 0.011, x + 0.011, y1 - 0.0385, y1 - 0.0255, z1 - 0.07, zZ - 0.012, 0.002, kB); } } else box('door.' + i, wm, p, w, y1 - 0.016, y1 + 0.006, zA + 0.012, z1, 0, kW, UP); } }
          bays.filter((o) => low || o.i === 1).forEach((o, i) => gear('box.' + i, o, yc, yb - 0.012)); break;
        }
        case 'armoire': {
          // a tall cupboard, its upper doors hiding the set
          const a = x0 + 0.04, b = x1 - 0.04, z0 = 0.09, yc = yf + 0.062, zt = H - 0.06, zd = 0.62, g = 0.004; box('case', wm, a, b, yc, yb - 0.002, z0, zt, N(0.004, 0), kW, UP); T.legs('leg', wm, 'bun', a + 0.004, b - 0.004, yc + 0.004, yb - 0.008, z0, kW); C.drawers('drawer', a + 0.006, b - 0.006, z0 + 0.008, zd, yc, [[1, 1], [1, 1]]); C.front('door.0', a + 0.006, -g / 2, zd + g, zt - 0.01, yc, { hx: b, hz: 1.05 }); C.front('door.1', g / 2, b - 0.006, zd + g, zt - 0.01, yc, { hx: a, hz: 1.05 });
          for (const [i, q, z, h] of [[0, 0.012, zt - 0.002, 0.024], [1, 0.026, zt + 0.021, 0.021], [2, 0.038, zt + 0.041, 0.019]]) box('crown.' + i, wm, a - q, b + q, yc - 0.02 - q, yb - i * 0.001, z, z + h, N(0.006, 0), kW, AL); meta.surfaces = []; break;
        }
        case 'wallunit': {
          // two towers and a bridge over the place for the set
          const tw = 0.5, zc = 0.55, yc = yf + 0.046, how = pick(['mixed', 'books', 'sparse'], rnd); for (const [i, a, b] of [[0, x0 + 0.031, x0 + tw], [1, x1 - tw, x1 - 0.031]]) { const zs = [0.6, 0.98, 1.36].filter((z) => z < H - 0.3); const bays = e.openCase('tower.' + i, a, b, 0.05, H, yc, yb, { zs, ov: 0.031 }); box('tower.kick.' + i, wm, a + 0.012, b - 0.012, yc + 0.03, yb - 0.02, 0, 0.054, 0, kW.map((v) => v * 0.55), SHARP); C.front('door.' + i, a + 0.004, b - 0.004, 0.056, 0.594, yc, { hx: i ? a : b, hz: 0.45 }); bays.slice(1).forEach((o, j) => F.fillShelf(e, `goods.${i}.${j}`, o, yb - 0.012, yb - yc - 0.02, how, rnd)); }
          const a = x0 + tw + 0.001, b = x1 - tw - 0.001; box('case', wm, a + 0.002, b - 0.002, yc + 0.012, yb - 0.004, 0.05, zc - 0.024, N(0.003, 0), kW, AL); box('case.top', wm, a, b, yc - 0.004, yb - 0.002, zc - 0.025, zc, N(0.004, 0), kW, AL); box('case.kick', wm, a + 0.004, b - 0.004, yc + 0.04, yb - 0.02, 0, 0.0535, 0, kW.map((v) => v * 0.55), SHARP); C.drawers('drawer', a + 0.006, b - 0.006, 0.056, zc - 0.03, yc + 0.012, [[2, 1], [2, 1]]);
          e.openCase('bridge', a + 0.001, b - 0.001, H - 0.36, H - 0.02, yc + 0.09, yb - 0.002, { xs: [(a + b) / 2], ov: 0 }).forEach((o, j) => F.fillShelf(e, `goods.b.${j}`, o, yb - 0.014, yb - yc - 0.11, 'mixed', rnd)); box('panel', wm, a + 0.002, b - 0.002, yb - 0.016, yb - 0.008, zc - 0.002, H - 0.35, 0, kW.map((v) => v * 0.85), { ...AL, as: { sharp: true } });
          meta.surfaces = [{ z: zc, rect: [a + 0.05, yc + 0.03, b - 0.05, yb - 0.05] }]; break;
        }
        case 'corner': {
          // cut to stand across a corner: wide in front, narrow behind
          const z = H - 0.024, bw = W * 0.26, o = (q) => [[x0 + q, yf + q], [x1 - q, yf + q], [x1 - q, yf + 0.14], [bw - q * 0.4, yb - q], [-bw + q * 0.4, yb - q], [x0 + q, yf + 0.14]]; e.prism('top', wm, o(0), z, H, 0.006, kW, { slab: {} }); e.prism('case', wm, o(0.02).map(([x, y], i) => [x, i < 2 ? yf + 0.036 : y]), 0.05, z + 0.001, 0.003, kW); e.prism('case.kick', wm, o(0.05).map(([x, y], i) => [x, i < 2 ? yf + 0.07 : y]), 0, 0.052, 0, kW.map((v) => v * 0.55), { as: { sharp: true } });
          const a = x0 + 0.024, b = x1 - 0.024, w = (b - a - 0.004) / 2; C.front('door.0', a, a + w, 0.056, z - 0.006, yf + 0.036, { hx: b, hz: H * 0.6 }); C.front('door.1', b - w, b, 0.056, z - 0.006, yf + 0.036, { hx: a, hz: H * 0.6 }); meta.surfaces[0].rect = [-bw + 0.02, yf + 0.06, bw - 0.02, yb - 0.08]; meta.corner = true; break;
        }
        case 'floating': {
          const z0 = H - 0.24; box('case.cleat', wm, x0 + 0.03, x1 - 0.03, yb - 0.008, yb, hi ? H - 0.09 : z0 + 0.016, H - 0.0195, 0, kW, { ...AL, as: { sharp: true, wall: true } }); e.openCase('case', x0 + 0.002, x1 - 0.002, z0, H, yf + 0.024, yb, { xs: [x0 + W * 0.33, x1 - W * 0.33], ov: 0.002, t: 0.018, back: hi }).filter((o) => o.i === 1).forEach((o, i) => gear('box.' + i, o, yf, yb - 0.012)); // (its two fronts: wood on a painted or a black case, slats on some, a dark groove over each to pull by; the things in
          // the middle; a warm light under it)
          const wy = (s.colors.seed >>> 0) % 3, wd = wm === 'gloss' || wm === 'powder' || s.finish === 'black' || s.finish === 'painted', dm = wd ? 'oak' : wm, dk = wd ? lin([F.STAIN.walnut, 0xb98a56, 0x7a4c2c][(s.colors.seed >>> 3) % 3]) : kW, fy = yf + 0.0245;
          for (const [i, a, b] of [[0, x0 + 0.004, x0 + W * 0.33], [1, x1 - W * 0.33, x1 - 0.004]]) { const c = z0 + 0.003, d = H - 0.034; box('door.' + i, dm, a, b, yf + (wy === 1 && hi ? 0.0075 : 0.004), fy, c, d, wy === 1 ? 0 : N(0.002, 0), wy === 1 && hi ? dk.map((v) => v * 0.55) : dk, AL); if (hi) { box('door.groove.' + i, 'powder', a + 0.004, b - 0.004, fy - 0.006, fy + 0.0005, d - 0.0005, H - 0.0195, 0, lin(0x0c0c0d), SHARP); if (wy === 1) { const n = Math.round((b - a) / 0.024); for (let j = 0; j < n; j++) box('door.slat.' + i, dm, a + ((j + 0.16) * (b - a)) / n, a + ((j + 0.84) * (b - a)) / n, yf + 0.001, yf + 0.0085, c + 0.0012, d - 0.0012, 0, dk, { ...UP, as: { sharp: true } }); } else if (wy === 2) box('door.line.' + i, 'powder', (a + b) / 2 - 0.0016, (a + b) / 2 + 0.0016, yf + 0.0008, yf + 0.006, c + 0.002, d - 0.002, 0, dk.map((v) => v * 0.35), SHARP); } }
          if (hi) { const a = x0 + W * 0.33 + 0.02, b = x1 - W * 0.33 - 0.02, z = z0 + 0.018, y = yb - 0.012, c = (a + b) / 2, hh = 0.06; for (let j = 0; j < 9; j++) box('box.vent', 'plastic', c + 0.03 + j * 0.013, c + 0.036 + j * 0.013, y - 0.2735, y - 0.2695, z + 0.034, z + 0.052, 0, lin(0x55585e), SHARP); const bk = [0x9a3b2e, 0xe8e0cc, 0x3d6a4a, 0x2f5a86, 0xc8a24a]; for (let j = 0; j < 3; j++) { const q = 0.11 - j * 0.008, zb = z + hh + j * 0.021; box('book.' + j, 'paper', c - 0.16, c - 0.16 + 2 * q, y - 0.21, y - 0.06, zb - 0.0004, zb + 0.0206, 0.002, lin(bk[(j + wy + (s.colors.seed >>> 5)) % 5])); box('book.page.' + j, 'paper', c - 0.155, c - 0.165 + 2 * q, y - 0.2115, y - 0.207, zb + 0.004, zb + 0.0165, 0, lin(0xf0ead8), SHARP); }
            box('remote', 'plastic', c + 0.1, c + 0.145, y - 0.22, y - 0.07, z + hh - 0.0004, z + hh + 0.014, 0.004, lin(0x2c2e32)); for (let j = 0; j < 4; j++) box('remote.key', 'plastic', c + 0.11, c + 0.135, y - 0.205 + j * 0.027, y - 0.192 + j * 0.027, z + hh + 0.0135, z + hh + 0.017, 0, lin(j ? 0x9a9ea4 : 0xd03a2a), SHARP);
            box('case.glow', 'lamp', x0 + 0.12, x1 - 0.12, yb - 0.07, yb - 0.05, z0 - 0.006, z0 + 0.003, 0, lin(0xffd9a0), SHARP); } meta.wall = true; meta.mount = 'wall'; break;
        }
        default: {
          const t = 0.025, kT = wm === 'powder' ? lin(F.STAIN.walnut) : kW, mt = wm === 'powder' ? 'oak' : wm; e.tubeLegs('frame', x0 + 0.005, x1 - 0.005, yf + 0.005, yb - 0.005, H - 0.027, kM, t, { low: 0.12 }); box('top', mt, x0, x1, yf, yb, H - 0.028, H, N(0.004, 0), kT, AL); box('shelf', mt, x0 + 0.012, x1 - 0.012, yf + 0.012, yb - 0.012, 0.1185, 0.138, N(0.003, 0), kT, AL); gear('box.0', { a: x0 + 0.1, b: 0, z: 0.138, room: H - 0.2 }, yf, yb - 0.02); if (hi) F.fillShelf(e, 'goods', { a: 0.05, b: x1 - 0.1, z: 0.138, room: Math.min(0.32, H - 0.2) }, yb - 0.03, 0.28, 'sparse', rnd);
        }
      }
      return meta;
    },
  });

  // ---- televisions --------------------------------------------------------------------------------------------------------
  const TV = { small: [0.72, 0.8], medium: [0.96, 1.12], large: [1.23, 1.66] };
  F.family({
    id: 'hometv', name: 'Home televisions', kind: 'screen',
    budget: { l0: 2600, l1: 260 },
    slots: { size: Object.keys(TV), mount: ['foot', 'feet', 'wall'], show: ['off', 'hills', 'news', 'game'] },
    dims: { w: (s) => TV[s.size], d: (s) => (s.mount === 'wall' ? [0.055, 0.07] : [0.2, 0.28]), h: (s) => { const h = s.w * 0.5625 + 0.022; return s.mount === 'wall' ? [1.05 + h / 2, 1.2 + h / 2] : [h + 0.05, h + 0.085]; } },
    rules: () => [], bad: [],
    styles: { colonial: { mount: ['foot', 'feet'], size: ['small', 'medium'] }, farmhouse: { mount: ['foot', 'feet', 'wall'] }, midcentury: { mount: ['feet', 'wall'], size: ['medium', 'large'] }, modern: { mount: ['wall', 'feet'], size: ['medium', 'large'] }, dated: { mount: ['foot'], size: ['small', 'medium'] } },
    palette: (s, r) => ({ body: pick([0x141517, 0x1c1d20, 0x2a2b2e], r), seed: Math.floor(r() * 1e9) }),
    details: (s) => ['body', 'screen', s.mount === 'wall' ? 'bracket' : 'foot'],
    build(s, lod, m) {
      const hi = lod === 0, T = F.homeTools(m, hi), { N, box, rod } = T, W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, h = W * 0.5625 + 0.022, z0 = H - h, wall = s.mount === 'wall', y = wall ? yf : -0.02, kB = lin(s.colors.body), as = wall ? { as: { wall: true } } : {}, rnd = F.rng(s.colors.seed | 0);
      box('body', 'plastic', x0, x1, y, y + 0.03, z0, H, N(0.005, 0), kB, as); if (hi) box('body.back', 'plastic', x0 + W * 0.18, x1 - W * 0.18, y + 0.029, y + 0.052, z0 + 0.04, z0 + h * 0.62, 0.006, kB, as);
      const b = 0.0075, xa = x0 + b, xz = x1 - b, za = z0 + 0.014, zb = H - b, on = s.show !== 'off';
      // the picture: cells of one flat pane
      m.as('screen', on ? 'screen' : 'mirror', () => {
        const nx = N(4, 1), hl = false, nz = N(4, on ? 2 : 1), ya = y - 0.0015, yz = y + N(0.003, 0.012), sd = rnd() * 6, ridge = (u) => { const g = 0.25 + 0.1 * Math.sin(u * 4 + sd * 3); return [0, g, Math.max(g + 0.03, 0.42 + 0.1 * Math.sin(u * 5 + sd) + 0.04 * Math.sin(u * 13 + sd * 2)), 0.62, 0.7, 0.79, 0.89, 1]; }, P = (i, j, q) => [xa + ((xz - xa) * i) / nx, q, za + (zb - za) * (hl ? ridge(i / nx)[j] : j / nz)], quad = (A, B, C, E, n, k) => { m.tri(A, B, C, n, k); m.tri(A, C, E, n, k); };
        const at = (u, v, j) => { if (!on || hi) return lin(0x15181c); if (hl) return lin([0x2a5a34, 0x4a7a52, 0xf4c49c, 0xe8c8b0, 0xc4c8cc, 0x9abcd4, 0x7ab0d8][j]); if (s.show === 'news') { if (v < 0.2) return lin(v < 0.09 ? 0xb82a2a : 0xe8ecf0); if (Math.abs(u - 0.32) < 0.12 && v < 0.56) return lin(0x2a3a5a); if (u > 0.56 && u < 0.94 && v > 0.36 && v < 0.88) return lin((Math.floor(u * 18) + Math.floor(v * 10)) % 3 ? 0x5a8ac0 : 0x8ab0d8); return lin(0x1e3a6a); } const f = Math.floor(u * 10) % 2; if (v > 0.8) return lin(0x2a2c3a); if (Math.hypot((u - 0.45) * 1.7, v - 0.38) < 0.045) return lin(0xd03a2a); if (Math.hypot((u - 0.62) * 1.7, v - 0.5) < 0.05) return lin(0xf0f0f0); return lin(f ? 0x3a8a3a : 0x46a046); };
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const k = at((i + 0.5) / nx, (j + 0.5) / nz, j); quad(P(i, j, ya), P(i + 1, j, ya), P(i + 1, j + 1, ya), P(i, j + 1, ya), [0, -1, 0], k); quad(P(i, j, yz), P(i, j + 1, yz), P(i + 1, j + 1, yz), P(i + 1, j, yz), [0, 1, 0], lin(0x101010)); }
        const kE = lin(0x101010); for (let i = 0; i < nx; i++) { quad(P(i, 0, yz), P(i + 1, 0, yz), P(i + 1, 0, ya), P(i, 0, ya), [0, 0, -1], kE); quad(P(i, nz, ya), P(i + 1, nz, ya), P(i + 1, nz, yz), P(i, nz, yz), [0, 0, 1], kE); } for (let j = 0; j < nz; j++) { quad(P(0, j, yz), P(0, j, ya), P(0, j + 1, ya), P(0, j + 1, yz), [-1, 0, 0], kE); quad(P(nx, j, ya), P(nx, j, yz), P(nx, j + 1, yz), P(nx, j + 1, ya), [1, 0, 0], kE); }
      }, Object.assign({ joint: true, sharp: true }, wall ? { wall: true } : {}));
      if (hi && on) { const L = { news: [0, 5], game: [1, 9, 13, 15], hills: [2, 6, 10] }[s.show]; F.screens.put(m, 'screen.show', 'tv', L[Math.floor(rnd() * L.length)], xa + 0.002, xz - 0.002, za + 0.002, zb - 0.002, y - 0.0015, -1, Object.assign({ fit: true }, {})); }

      const meta = { probes: [{ name: 'width', size: 'w', value: W, range: TV[s.size] }], mount: wall ? 'wall' : 'surface', clearance: { front: 0, back: 0, side: 0 } };
      if (wall) { box('bracket', 'powder', -0.2, 0.2, y + N(0.05, 0.028), yb, z0 + h * 0.3, z0 + h * 0.6, 0, lin(0x2a2c30), { as: { sharp: true, wall: true } }); meta.wall = true; return meta; }
      if (s.mount === 'foot') { box('foot', 'plastic', -W * 0.2, W * 0.2, yf, yb, 0, 0.012, N(0.004, 0), kB); box('foot.neck', 'plastic', -0.05, 0.05, y + 0.004, y + 0.026, 0.01, z0 + 0.004, N(0.003, 0), kB); } else for (const q of [-1, 1]) { const x = q * W * 0.36; if (!hi) box(`foot.${q + 1}`, 'powder', x - 0.005, x + 0.005, y + 0.008, y + 0.018, 0.005, z0 + 0.006, 0, kB); else for (const [i, p] of [[0, yf + 0.006], [1, yb - 0.006]]) rod(`foot.${q + 1}.${i}`, 'powder', [x, p, 0.0055], [x, y + 0.013, z0 + 0.006], 0.0055, kB, { n: N(8, 4) }); if (hi) box(`foot.pad.${q + 1}`, 'powder', x - 0.006, x + 0.006, yf, yb, 0, 0.007, 0.002, kB); else box(`foot.pad.${q + 1}`, 'powder', x - 0.006, x + 0.006, yf, yb, 0, 0.007, 0, kB); }
      return meta;
    },
  });

  // ---- bookcases ------------------------------------------------------------------------------------------------------------
  const BH = { small: [0.75, 0.85], middle: [1.15, 1.3], tall: [1.8, 2.05] }, BW = { thin: [0.34, 0.45], standard: [0.62, 0.8], wide: [0.95, 1.2] };
  const BK = ['plain', 'crown', 'glass', 'ladder', 'cube', 'metal', 'taper', 'laminate', 'corner', 'ledges'];
  F.family({
    id: 'homebookcase', name: 'Home bookcases', kind: 'shelving',
    budget: { l0: 40000, l1: 1200 },
    slots: { kind: BK, height: Object.keys(BH), width: Object.keys(BW), finish: ['wood', 'painted', 'black'], fill: ['books', 'mixed', 'color', 'sparse'] },
    dims: {
      w: (s) => (s.kind === 'cube' ? { thin: [0.38, 0.4], standard: [0.75, 0.78], wide: [1.12, 1.16] }[s.width] : s.kind === 'corner' ? [0.6, 0.7] : BW[s.width]), d: (s) => (s.kind === 'corner' ? [s.w, s.w] : s.kind === 'cube' ? [0.38, 0.39] : s.kind === 'ladder' ? [0.4, 0.46] : s.kind === 'ledges' ? [0.2, 0.24] : [0.24, 0.36]),
      h: (s) => (s.kind === 'cube' ? { small: [0.76, 0.78], middle: [1.13, 1.16], tall: [1.86, 1.9] }[s.height] : s.kind === 'ledges' ? { small: [1.5, 1.6], middle: [1.6, 1.8], tall: [1.8, 2.05] }[s.height] : BH[s.height]),
    },
    rules(s) {
      const out = [];
      if (s.finish === 'black' && ['crown', 'laminate', 'taper', 'glass'].includes(s.kind)) out.push('it is wood or painted');
      if (s.kind === 'ladder' && s.height === 'small') out.push('a ladder shelf is tall enough to lean'); if (s.kind === 'glass' && s.height === 'small') out.push('a glass-door bookcase is middle or tall');
      if (s.kind === 'corner' && s.width !== undefined && s.width !== 'standard') out.push('a corner bookcase comes in one width (standard as a placeholder)'); if (['ladder', 'glass'].includes(s.kind) && s.width === 'thin') out.push('it is not made thin');
      return out;
    },
    bad: [{ kind: 'crown', finish: 'black' }, { kind: 'ladder', height: 'small' }],
    styles: {
      colonial: { kind: ['crown', 'glass', 'plain', 'corner'], finish: ['wood', 'painted'], fill: ['books', 'mixed'] }, farmhouse: { kind: ['plain', 'crown', 'ladder', 'metal', 'ledges'], finish: ['painted', 'wood'], fill: ['mixed', 'books', 'sparse'] }, midcentury: { kind: ['taper', 'plain', 'ledges'], finish: ['wood'], fill: ['mixed', 'books'] },
      modern: { kind: ['cube', 'metal', 'ladder', 'ledges', 'plain'], finish: ['painted', 'black', 'wood'], fill: ['color', 'mixed', 'sparse'] }, dated: { kind: ['laminate', 'plain', 'corner', 'glass'], finish: ['wood'], fill: ['books', 'mixed'] },
    },
    palette: (s, r) => ({ wood: s.kind === 'laminate' ? pick([0xa8703c, 0x8a5a34, 0xc49a64], r) : F.homeWood(s, r), metal: 0x26282b, pull: 0xc9a14a, seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ plain: ['case'], crown: ['case', 'crown'], glass: ['case', 'door', 'pane'], ladder: ['rail', 'shelf'], cube: ['case'], metal: ['frame', 'shelf'], taper: ['case', 'leg'], laminate: ['case'], corner: ['shelf', 'back'], ledges: ['shelf', 'bracket'] })[s.kind],
    build(s, lod, m) {
      const e = set(s, lod, m), { hi, T, kW, wm, W, D, H, x0, x1, yf, yb, N, box, rod, rnd, prism } = e, kM = lin(s.colors.metal), t = 0.02;
      const meta = { surfaces: [], probes: [{ name: 'height', size: 'h', value: H, range: s.kind === 'cube' ? [0.7, 1.95] : [0.75, 2.05] }], mount: 'floor', clearance: { front: 0.45, back: 0, side: 0 }, wall: s.kind === 'ledges' || s.kind === 'ladder' };
      const zs = (c, d, step = 0.31) => { const n = Math.max(1, Math.round((d - c) / step)), h = (d - c) / n; return Array.from({ length: n - 1 }, (_, i) => c + (i + 1) * h + (hi && s.kind !== 'cube' ? (rnd() - 0.5) * 0.03 : 0)); };
      const fill = (bays, y1, dep) => bays.forEach((o, i) => { const how = s.fill === 'mixed' && rnd() < 0.3 ? 'books' : s.fill; if (o.room > 0.1) F.fillShelf(e, 'goods.' + i, o, y1, dep, how, rnd); });
      switch (s.kind) {
        case 'plain': case 'crown': case 'laminate': case 'taper': case 'glass': {
          const cr = s.kind === 'crown' || s.kind === 'glass', tp = s.kind === 'taper', ov = cr ? 0.035 : 0.006, a = x0 + ov + 0.001, b = x1 - ov - 0.001, yc = yf + ov + (s.kind === 'glass' ? 0.022 : 0.001), z0 = tp ? 0.17 : 0.06, zt = cr ? H - 0.045 : H, c = z0 + t, d = zt - t, two = W > 0.94, xs = two && s.kind !== 'laminate' ? [(a + b) / 2] : [];
          const Z = zs(c, d); fill(e.openCase('case', a, b, z0, zt, yc, yb, { xs, zs: Z, ov: cr ? 0 : 0.005 }), yb - 0.012, yb - yc - 0.018);
          if (tp) T.legs('leg', wm, 'taper', a + 0.02, b - 0.02, yc + 0.012, yb - 0.02, z0 + 0.003, kW); else box('case.kick', wm, a + 0.002, b - 0.002, yc + 0.012, yb - 0.004, 0, z0 + 0.003, N(0.002, 0), kW, AL);
          if (cr) { for (const [i, q, z, h] of [[0, 0.01, zt - 0.001, 0.018], [1, 0.022, zt + 0.0165, 0.016], [2, 0.034, zt + 0.032, 0.013]]) box('crown.' + i, wm, a - q, b + q, yc - q, yb - 0.001 * (i + 1), z, z + h, N(0.004, 0), kW, AL); if (hi && s.kind === 'crown') for (const [i, x] of [[0, a], [1, b - 0.036]]) box('case.stile.' + i, wm, x, x + 0.036, yc - 0.008, yc + 0.001, 0.02, zt - 0.001, 0.003, kW, UP); }
          if (s.kind === 'glass') { const f = 0.04, zA = z0 + 0.004, zB = zt - 0.004; for (const [i, p, q] of [[0, a + 0.002, (a + b) / 2 - 0.0015], [1, (a + b) / 2 + 0.0015, b - 0.002]]) { for (const [n, u, v, c2, d2] of [['t', p, q, zB - f, zB], ['b', p, q, zA, zA + f], ['l', p, p + f, zA + f, zB - f], ['r', q - f, q, zA + f, zB - f]]) box(`door.${i}.${n}`, wm, u, v, yc - 0.02, yc - 0.0005, c2, d2, N(0.003, 0), kW, n === 't' || n === 'b' ? AL : UP); box('pane.' + i, 'glass', p + f - 0.004, q - f + 0.004, yc - 0.012, yc - 0.008, zA + f - 0.004, zB - f + 0.004, 0, lin(0xd8e6e6), SHARP); if (hi) { const n = Math.max(2, Math.round((zB - zA) / 0.32)); for (let j = 1; j < n; j++) { const z = zA + ((zB - zA) * j) / n; box(`door.bar.${i}.${j}`, wm, p + f - 0.002, q - f + 0.002, yc - 0.0185, yc - 0.004, z - 0.008, z + 0.008, 0.002, kW, AL); } T.lathe('door.knob.' + i, 'brass', [i ? p + 0.02 : q - 0.02, yc - 0.0195, Math.min(1.05, H * 0.55)], [0, -1, 0], [[0, 0.006], [0.01, 0.005], [0.016, 0.012], [0.021, 0.009]], 12, lin(s.colors.pull)); } } }
          if (H < 1.4) meta.surfaces = [{ z: H, rect: [x0 + 0.05, yf + 0.06, x1 - 0.05, yb - 0.05] }]; break;
        }
        case 'cube': {
          const n = Math.round(W / 0.38), k = Math.round(H / 0.38), xs = Array.from({ length: n - 1 }, (_, i) => x0 + (W * (i + 1)) / n), Z = Array.from({ length: k - 1 }, (_, i) => (H * (i + 1)) / k + 0.01); fill(e.openCase('case', x0 + 0.002, x1 - 0.002, 0, H, yf + 0.002, yb, { xs, zs: Z, ov: 0.002, t: 0.022 }), yb - 0.012, 0.35); if (H < 1.4) meta.surfaces = [{ z: H, rect: [x0 + 0.05, yf + 0.06, x1 - 0.05, yb - 0.05] }]; break;
        }
        case 'ladder': {
          // two rails leaning on the wall, shelves growing deeper toward the floor
          const tip = (z) => yb - 0.022 - (1 - z / H) * (D - 0.16), n = H > 1.5 ? 5 : 4, wt = 0.022; for (const q of [-1, 1]) m.as('rail.' + (q + 1), wm, () => K.wood(m, [0, 0, 1], () => K.sweepPath(m, Array.from({ length: N(7, 3) }, (_, i, n = N(6, 2)) => [q * (W / 2 - wt / 2), tip(0) + ((tip(H) - tip(0)) * i) / n, 0.0025 + ((H - 0.005) * i) / n]), [[-wt / 2, -0.0225], [wt / 2, -0.0225], [wt / 2, 0.0225], [-wt / 2, 0.0225]], kW, [1, 0, 0])), { joint: true }); for (let i = 0; i < n; i++) { const z = 0.24 + ((H - 0.42) * i) / (n - 1), d = (D - 0.09) * (1 - (0.55 * i) / (n - 1)), y1 = Math.min(yb - 0.006, tip(z) + d * 0.62), y0 = y1 - d; box('shelf.' + i, wm, x0 + wt - 0.002, x1 - wt + 0.002, y0, y1, z - 0.018, z, N(0.002, 0), kW, AL); box('shelf.lip.' + i, wm, x0 + wt - 0.001, x1 - wt + 0.001, y1 - 0.012, y1 - 0.001, z - 0.002, z + 0.03, 0, kW, { ...AL, as: { sharp: true } }); F.fillShelf(e, 'goods.' + i, { a: x0 + 0.05, b: x1 - 0.05, z, room: i === n - 1 ? 0.17 : (H - 0.42) / (n - 1) - 0.03 }, y1 - 0.012, d - 0.03, s.fill, rnd); } break;
        }
        case 'metal': {
          const k = 0.022, n = Math.max(2, Math.round(H / 0.38)), mt = wm === 'gloss' ? 'gloss' : 'oak', kS = wm === 'powder' ? lin(F.STAIN.walnut) : kW; for (const [x, y, i] of T.corners(x0, x1, yf, yb)) box('frame.' + i, 'powder', x < 0 ? x : x - k, x < 0 ? x + k : x, y < 0 ? y : y - k, y < 0 ? y + k : y, 0, H, N(0.002, 0), kM, UP);
          for (let i = 0; i <= n; i++) { const z = i === n ? H - 0.004 : 0.1 + ((H - 0.1) * i) / n; for (const [j, x] of [[0, x0], [1, x1 - k]]) box(`frame.side.${i}.${j}`, 'powder', x + 0.0015, x + k - 0.0015, yf + k - 0.002, yb - k + 0.002, z - 0.04, z - 0.02, 0, kM, SHARP); box('shelf.' + i, mt, x0 + 0.003, x1 - 0.003, yf + 0.026, yb - 0.026, z - 0.0205, z, N(0.003, 0), kS, AL); if (i < n) F.fillShelf(e, 'goods.' + i, { a: x0 + 0.03, b: x1 - 0.03, z, room: (H - 0.1) / n - 0.03 }, yb - 0.03, D - 0.07, s.fill, rnd); }
          for (const i of [0, n]) { const z = i ? H - 0.004 : 0.1; box('frame.back.' + i, 'powder', x0 + k - 0.002, x1 - k + 0.002, yb - k + 0.002, yb - 0.002, z - 0.041, z - 0.0215, 0, kM, SHARP); } if (H < 1.4) meta.surfaces = [{ z: H - 0.004, rect: [x0 + 0.05, yf + 0.06, x1 - 0.05, yb - 0.05] }]; break;
        }
        case 'corner': {
          // quarter-round shelves into a corner; its back two boards meet at (x1, yb)
          const n = Math.max(2, Math.round(H / 0.33)), r = W - 0.02, q = (f) => [[x1 - 0.012, yb - 0.012], ...Array.from({ length: N(11, 4) }, (_, i) => { const g = Math.PI + (i / (N(11, 4) - 1)) * (Math.PI / 2); return [x1 - 0.012 + Math.cos(g) * r * f, yb - 0.012 + Math.sin(g) * r * f]; })]; box('back.0', wm, x0 + 0.01, x1 - 0.014, yb - 0.014, yb, 0, H, N(0.003, 0), kW, UP); box('back.1', wm, x1 - 0.014, x1, yf + 0.01, yb - 0.0005, 0.0005, H - 0.0005, N(0.003, 0), kW, UP);
          for (let i = 0; i <= n; i++) { const z = i === n ? H - 0.004 : 0.06 + ((H - 0.064) * i) / n; prism('shelf.' + i, wm, q(0.97), z - 0.02, z, 0.003, kW, { slab: { nE: 1 } }); if (i < n) F.fillShelf(e, 'goods.' + i, { a: x1 - r * 0.62, b: x1 - 0.03, z, room: (H - 0.064) / n - 0.03 }, yb - 0.02, 0.2, s.fill, rnd); } meta.corner = true; break;
        }
        default: {
          // shelves on brackets up a wall
          const n = s.height === 'tall' ? 4 : s.height === 'middle' ? 3 : 2, bz = H - 0.28 - (n - 1) * 0.33 - 0.13; for (const u of [-1, 1]) { const x = u * (W / 2 - Math.min(0.12, W * 0.2)); box('bracket.up.' + (u + 1), 'powder', x - 0.0115, x + 0.0115, yb - 0.0075, yb, bz, H, 0, kM, { as: { sharp: true, wall: true } }); } for (let i = 0; i < n; i++) { const z = H - 0.28 - i * 0.33; box('shelf.' + i, wm, x0, x1, yf, yb - 0.0065, z - 0.024, z, N(0.003, 0), kW, AL); for (const u of [-1, 1]) { const x = u * (W / 2 - Math.min(0.12, W * 0.2)); box(`bracket.${i}.${u + 1}`, 'powder', x - 0.011, x + 0.011, yf + 0.04, yb - 0.004, z - 0.03, z - 0.0235, 0, kM, { as: { sharp: true, wall: true } }); } F.fillShelf(e, 'goods.' + i, { a: x0 + 0.02, b: x1 - 0.02, z, room: 0.28 }, yb - 0.008, D - 0.02, s.fill, rnd); } meta.mount = 'wall';
        }
      }
      return meta;
    },
  });
})();
