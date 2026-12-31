// Counters for the furniture catalog (FURNITURE_GUIDE.md 6.4): a service counter run, straight or L
// (a return running back to the wall at its left end), built in segments on a local frame: the toe
// kick, the carcass, the customer front (plain, fluted, panelled, tile, or a lit glass case), the top
// with its overhang, the staff side (open shelves, cupboards, drawers, an undercounter fridge), the
// ends (finished, against a wall, or a flip-up hatch), and a foot rail. Front toward -y, the staff
// side +y. Loads after js/furnish.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross, rbox, tube, revolve, circle, rrect, sweepPath } = K;
  const STAIN = F.STAIN;
  const SPECIES_STAIN = { oak: ['natural', 'honey', 'whiteoak', 'espresso'], walnut: ['walnut'], maple: ['maple'], cherry: ['cherry'], pine: ['natural'], beech: ['natural', 'espresso'], hinoki: ['hinoki'] };
  const LAMINATE = [0xb8282a, 0x2a8a88, 0xe8dcc0, 0x1e1e20, 0x6a8ab0, 0xd0d2d0, 0x3a6a3a, 0x8a6a4a];
  const pick = F.pick;

  F.family({
    id: 'counter', name: 'Counters', kind: 'counter',
    // per meter of run: 3,000 triangles at L0, 300 at L1 (FURNITURE_GUIDE.md 5: 6,000 / 600 per 2 m)
    budget: (s) => { const run = s.length + (s.shape === 'L' ? s.returnL : 0); return { l0: Math.round((s.front !== 'case' ? 3000 : s.goods === 'pastry' ? 17000 : s.goods === 'boxed' ? (s.food === 'candy' ? 8000 : 16000) : 3000) * run + 1500), l1: Math.round(300 * run + 150) }; },
    bad: [{ front: 'fluted', body: 'stainless' }, { front: 'panelled', body: 'laminate' }, { top: 'butcher-block', body: 'stainless' }, { back: 'fridge', length: 1.2 }, { rightEnd: 'hatch', shape: 'L', length: 1.2 }],
    late: ['goods'],
    slots: {
      shape: ['straight', 'L'],
      body: ['wood', 'laminate', 'stainless'],
      front: ['plain', 'fluted', 'panelled', 'tile', 'case'],
      top: ['granite', 'marble', 'laminate', 'butcher-block', 'stainless'],
      base: ['toe-kick', 'foot-rail'],
      back: ['shelves', 'cupboards', 'drawers', 'fridge'],
      leftEnd: ['finished', 'wall'],
      rightEnd: ['finished', 'wall', 'hatch'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'beech', 'hinoki'],
      // (what a display case holds: pastries on its trays, or boxed stock)
      goods: ['none', 'pastry', 'boxed'],
    },
    dims: {
      length: [1.2, 3.6],
      returnL: (s) => (s.shape === 'L' ? [0.9, 1.8] : [0.9, 0.9]),
      depth: [0.6, 0.76],
      topH: [0.9, 0.97],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('front')) {
        if (s.front === 'fluted' && s.body === 'stainless') out.push('flutes are wood or laminate');
        if (s.front === 'panelled' && s.body !== 'wood') out.push('a panelled front is wood');
        if (s.front === 'tile' && s.body === 'stainless') out.push('tile is laid on a wood or laminate carcass');
      }
      if (def('top')) {
        if (s.top === 'butcher-block' && s.body === 'stainless') out.push('butcher block sits on wood or laminate');
        if (s.body === 'stainless' && !['stainless', 'granite'].includes(s.top)) out.push('a stainless counter has a stainless or granite top');
        if (s.front === 'case' && s.top === 'butcher-block') out.push('a display case is topped in stone, laminate or steel');
      }
      if (def('back')) {
        if (s.back === 'fridge' && s.body === 'wood' && s.front === 'panelled') out.push('no fridge in a panelled bar front');
      }
      if (def('front') && s.front === 'case' && s.shape === 'L') out.push('a display case runs straight');
      if (def('goods') && s.front === 'case' && s.goods === 'none') out.push('a display case is stocked');
      if (def('goods') && s.front !== 'case' && s.goods !== 'none') out.push('goods only in a display case');
      if (def('back') && s.front === 'case' && s.back === 'fridge') out.push('a display case is cooled itself: no fridge under it');
      if (def('leftEnd') && s.shape === 'L' && s.leftEnd !== 'finished') out.push('an L\'s corner is its left end');
      if (def('species')) {
        const wood = s.body === 'wood' || s.top === 'butcher-block';
        if (!wood && s.species !== 'oak') out.push('no wood, no species (oak as a placeholder)');
      }
      // dimensions (checked once they are rolled)
      if (s.length !== undefined) {
        if (s.back === 'fridge' && s.length < 1.6) out.push('a fridge needs 1.6 m of counter');
        if (s.rightEnd === 'hatch' && s.length < 1.6) out.push('a hatch needs 1.6 m of counter');
      }
      return out;
    },
    styles: {
      cafe: { body: ['wood', 'laminate'], front: ['fluted', 'panelled', 'tile', 'case'], top: ['marble', 'butcher-block', 'granite'], back: ['shelves', 'cupboards', 'fridge'], goods: ['none', 'pastry'] },
      diner: { body: ['laminate', 'stainless'], front: ['plain', 'tile'], top: ['laminate', 'stainless'], base: ['foot-rail', 'toe-kick'], back: ['cupboards', 'shelves', 'fridge'] },
      bakery: { front: ['case'], body: ['wood', 'laminate', 'stainless'], top: ['granite', 'marble', 'stainless'], back: ['shelves', 'drawers'], goods: ['pastry', 'boxed'] },
      konbini: { shape: ['straight', 'L'], base: ['toe-kick'], body: ['laminate'], front: ['plain'], top: ['laminate'], back: ['cupboards', 'drawers'], rightEnd: ['hatch', 'finished'] },
      // (the counter guests eat at, before the cooks)
      eatery: { shape: ['straight'], base: ['toe-kick'], body: ['wood', 'laminate'], front: ['plain', 'panelled', 'fluted', 'tile'], top: ['butcher-block', 'granite'], species: ['hinoki', 'pine', 'oak'], back: ['shelves', 'cupboards'] },
      ramen: { body: ['wood'], front: ['plain', 'panelled'], top: ['butcher-block'], species: ['hinoki', 'pine', 'oak'], back: ['shelves', 'cupboards'] },
      fastfood: { body: ['stainless', 'laminate'], front: ['plain', 'tile'], top: ['stainless', 'laminate'], back: ['shelves', 'fridge', 'drawers'] },
      store: { body: ['laminate', 'wood'], front: ['plain', 'panelled'], top: ['laminate', 'granite'], back: ['drawers', 'cupboards'], rightEnd: ['hatch', 'finished'] },
    },
    palette(s, r) {
      const st = SPECIES_STAIN[s.species] || ['natural'];
      return {
        wood: STAIN[pick(st, r)],
        lam: s.style === 'konbini' ? pick([0xeceae4, 0xd8dad8, 0xf2eee2, 0xc8ccd0], r) : pick(LAMINATE, r),
        topLam: s.style === 'konbini' ? pick([0xd0d2d0, 0xe8e4da, 0x8a8c8e], r) : pick(LAMINATE, r),
        tile: Math.floor(r() * 4),
        rail: s.base === 'foot-rail' ? pick([0xc9a14a, 0xe8eaec], r) : 0xc9a14a,
        kick: pick([0x1e1e20, 0x3a3836], r),
      };
    },
    details(s) {
      return ['top', 'kick', 'front', s.front === 'fluted' && 'flute', s.front === 'panelled' && 'panel', s.front === 'case' && 'case.glass', s.front === 'case' && 'case.light', s.front === 'case' && 'case.goods',
        s.back === 'shelves' && 'shelf', s.back === 'cupboards' && 'door', s.back === 'drawers' && 'drawer', /cupboards|drawers/.test(s.back) && 'pull', s.back === 'fridge' && 'fridge',
        s.base === 'foot-rail' && 'rail', s.base === 'foot-rail' && 'rail.bracket', s.rightEnd === 'hatch' && 'hatch.flap', s.rightEnd === 'hatch' && 'hatch.door', s.rightEnd === 'hatch' && 'hatch.hinge',
        s.top === 'laminate' && 'top.band'];
    },
    build: (s, lod, m) => buildCounter(s, lod, m),
  });

  // a snack stand's boxed candy: its two words, the box, its panel, the lettering
  const CANDY = [['CHOCO', 'DOTS', 0x7a3420, 0xf2c84a, 0x4a1c10], ['SOUR', 'STIX', 0x3c9a4a, 0xf4f0d8, 0x1e6a34], ['BERRY', 'BITES', 0xb82a50, 0xfbe4ea, 0x9a1c40], ['MINT', 'DROPS', 0x2a7a8a, 0xeaf6f2, 0x1c5a68], ['TAFFY', 'TWISTS', 0xe88a2a, 0xfdf2d6, 0xa8481a], ['FIZZ', 'BUTTONS', 0x5a3c9a, 0xf0e24a, 0x46288a], ['NUT', 'CLUSTERS', 0xd8b050, 0x5a2c1a, 0xf8e8b8], ['CHERRY', 'CHEWS', 0xc8281e, 0xfdf6ea, 0xb01e18], ['JELLY', 'STARS', 0x2a5ab8, 0xf8d838, 0x1e3e8a]];

  function buildCounter(s, lod, m) {
    const hi = lod === 0;
    const D = s.depth, H = s.topH, topT = s.top === 'butcher-block' ? 0.04 : s.top === 'stainless' ? 0.03 : s.top === 'laminate' ? 0.032 : 0.03;
    const under = H - topT, kH = 0.1, kick = 0.075, ov = s.base === 'foot-rail' ? 0.05 : 0.03;
    const kWood = lin(s.colors.wood), kLam = lin(s.colors.lam === 0x1e1e20 ? 0x3c3e44 : s.colors.lam), kSteel = lin(0xd8dadc), kKick = lin(s.colors.kick);
    const bodyMat = s.body === 'wood' ? s.species : s.body === 'laminate' ? 'gloss' : 'stainless';
    const kBody = s.body === 'wood' ? kWood : s.body === 'laminate' ? kLam : kSteel;
    const topMat = s.top === 'butcher-block' ? s.species : s.top === 'laminate' ? 'gloss' : s.top;
    const kTop = s.top === 'butcher-block' ? kWood : s.top === 'laminate' ? lin(s.colors.topLam) : s.top === 'stainless' ? kSteel : lin(0xffffff);
    const kickMat = s.body === 'stainless' ? 'stainless' : 'vinyl';
    const collide = [];
    const surfaces = [];
    const L = s.shape === 'L';
    const len = s.length, x0 = -len / 2;
    // ---- one segment on a frame: u along the run (a from 0 to sl), v toward the staff side, w up
    function segment(fr, sl, o) {
      const v0 = m.pos.length; // (this segment's corners start here: its collision box is measured)
      const P = (a, b, c) => add(add(add(fr.o, scl(fr.u, a)), scl(fr.v, b)), scl(fr.w, c));
      const cub = (name, mat, a0, a1, b0, b1, c0, c1, r, k, opts = {}) => m.as(name, mat, () => {
        const ha = (a1 - a0) / 2, hb = (b1 - b0) / 2, hc = (c1 - c0) / 2, C = P((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2);
        if (!hi) r = 0;
        const run = () => {
          if (Math.max(ha, hb, hc) * 2 > 0.25) {
            // long: a bar along its longest axis (a rounded box's long faces would be slivers)
            const ax = ha >= hb && ha >= hc ? 0 : hb >= hc ? 1 : 2, E = [fr.u, fr.v, fr.w], Hh = [ha, hb, hc];
            const side = ax === 2 ? 0 : 2, other = 3 - ax - side;
            const flat = Math.max(Hh[side], Hh[other]) > 8 * Math.min(Hh[side], Hh[other]);
            if (hi) F.bar(m, sub(C, scl(E[ax], Hh[ax])), add(C, scl(E[ax], Hh[ax])), E[side], Hh[side], Hh[other], flat ? 0 : r, k, hi);
            else { const n = Math.ceil((2 * Hh[ax]) / Math.min(2.4, Math.max(0.25, 300 * Math.min(Hh[side], Hh[other])))); if (n === 1) { rbox(m, C, fr.u, ha, fr.v, hb, fr.w, hc, 0, k); return; } sweepPath(m, Array.from({ length: n + 1 }, (_, i) => add(C, scl(E[ax], -Hh[ax] + (2 * Hh[ax] * i) / n))), rrect(Hh[side], Hh[other], 0, 0), k, E[side], { smooth: false }); }
          } else rbox(m, C, fr.u, ha, fr.v, hb, fr.w, hc, r, k);
        };
        if (opts.grain) K.wood(m, opts.grain, run); else run();
      }, Object.assign({ joint: true }, opts.as || {}));
      // a long round tube in lengths of at most 0.25 m (its side faces would be slivers)
      const ltube = (a, b, r, n, k) => { const d = sub(b, a), Ln = Math.hypot(...d), nn = Math.max(1, Math.ceil(Ln / (hi ? 0.25 : 1.2))); revolve(m, a, d, Array.from({ length: nn + 1 }, (_, i) => [(Ln * i) / nn, r]), n, k); };
      const wood = (dir) => (bodyMat === s.species ? { grain: dir } : {});
      const a0 = 0, a1 = sl, hatchW = o.hatch ? 0.6 : 0, aBody = a1 - hatchW; // the carcass runs to aBody
      const back = D / 2, frontB = -D / 2;
      const caseLow = 0.45, glassT = 0.008;
      const isCase = s.front === 'case';
      // the kick: a plinth set back from the customer front (and from the staff side)
      cub(o.pre + 'kick', kickMat, a0 + (o.leftFinished ? 0.023 : 0.003), aBody - (o.rightFinished && !o.hatch ? 0.023 : 0.003), frontB + kick, back - 0.05, 0, kH, 0, kKick, { as: { sharp: true } });
      // the carcass: one block from the front panel to the staff fittings (behind the case at the top)
      const staffB = s.back === 'shelves' ? back - 0.32 : back - 0.018;
      cub(o.pre + 'carcass', bodyMat, a0 + (o.leftFinished ? 0.019 : 0.001), aBody - (o.rightFinished && !o.hatch ? 0.019 : 0.001), frontB + 0.019, staffB, kH, isCase ? caseLow : under + 0.002, 0, kBody, { as: { sharp: true } });
      // the customer front panel (below the case, or full height)
      const fTop = isCase ? caseLow : under;
      const c9 = s.colors, h9 = ((c9.lam | 0) * 3 + (c9.topLam | 0) * 5 + (c9.wood | 0) * 7 + (c9.kick | 0) + (c9.tile | 0) * 11) >>> 0;
      const LK = { wood: ['boards', 'battens', 'joints', 'boards'], laminate: ['twotone', 'bumper', 'joints', 'battens', 'twotone', 'boards'], stainless: ['joints', 'bumper'] }[s.body] || ['joints'], look = s.front === 'plain' ? LK[h9 % LK.length] : null;
      // (how far the panels stand out, for what is screwed onto them; the joints between them dark)
      const open = hi && look && look !== 'battens', faceD = open ? 0.0075 : 0;
      const frontMat = s.front === 'tile' ? `floor.tile.${s.colors.tile}` : bodyMat, kFront = s.front === 'tile' ? lin(0xffffff) : open ? kBody.map((v) => v * 0.3) : kBody;
      const t0 = m.count;
      cub(o.pre + 'front', frontMat, a0 + (o.leftFinished ? 0.02 : 0), aBody - (o.rightFinished && !o.hatch ? 0.02 : 0), frontB, frontB + 0.02, kH, fTop, 0.002, kFront, wood([0, 0, 1]));
      if (s.front === 'tile') for (let i = t0 * 6; i < m.uv.length; i++) m.uv[i] *= 3; // (subway-sized: 0.1 m tiles)
      // finished ends: panels the full height under the top
      // (an L's corner end faces the customers: it takes the front's material)
      const e0 = m.count;
      if (o.leftFinished) cub(o.pre + 'end.0', o.corner ? frontMat : bodyMat, a0, a0 + 0.02, frontB, back, 0, under + 0.001, 0.002, o.corner ? kFront : kBody, wood([0, 0, 1]));
      if (o.corner && s.front === 'tile') for (let i = e0 * 6; i < m.uv.length; i++) m.uv[i] *= 3;
      if (o.rightFinished && !o.hatch) cub(o.pre + 'end.1', bodyMat, a1 - 0.02, a1, frontB, back, 0, under + 0.001, 0.002, kBody, wood([0, 0, 1]));
      // ---- the front's treatment
      const bays = Math.max(1, Math.round((aBody - a0) / 0.6)), bw = (aBody - a0) / bays;
      if (hi && s.front === 'fluted') {
        // half-round flutes standing on the front panel, between a plinth band and a frieze
        const n = Math.floor((aBody - a0 - 0.04) / 0.028), st = (aBody - a0) / n;
        m.as(o.pre + 'flute', bodyMat, () => wood([0, 0, 1]).grain ? K.wood(m, [0, 0, 1], () => { for (let i = 0; i < n; i++) tube(m, P(a0 + st * (i + 0.5), frontB + 0.004, kH + 0.04), P(a0 + st * (i + 0.5), frontB + 0.004, under - 0.05), 0.011, 8, kBody); }) : (() => { for (let i = 0; i < n; i++) tube(m, P(a0 + st * (i + 0.5), frontB + 0.004, kH + 0.04), P(a0 + st * (i + 0.5), frontB + 0.004, under - 0.05), 0.011, 8, kBody); })(), { joint: true });
      }
      if (s.front === 'plain') {
        // a flat front is still built of something: lapped boards, battens, two-tone panels with a metal edge,
        // panels with open joints, or panels behind bumper rails (by the counter's colors: a shop's all match)
        const f0 = a0 + 0.002, f1 = aBody - 0.002, z0 = kH + 0.002, z1 = under - 0.004, pv = 0.009, lum = kBody[0] * 0.3 + kBody[1] * 0.59 + kBody[2] * 0.11;
        const kAlu = lin(0xc4c8cc), kTwo = s.body === 'laminate' ? (lum > 0.42 ? lin([0x3a4a5c, 0x6a4a34, 0x3e5a4a, 0x7a2e2c][(h9 >>> 3) % 4]) : lin([0xf0ece2, 0xe4dccb, 0xdfe5e6][(h9 >>> 3) % 3])) : kBody;
        const put = (n, x0, x1, za, zb, d, mat = bodyMat, k = kBody, dir = [0, 0, 1], r = 0.002) => cub(o.pre + 'face.' + n, mat, x0, x1, frontB - d, frontB + (mat === bodyMat || n === 'edge' ? 0.003 : -0.004), za, zb, r, k, mat === bodyMat ? wood(dir) : {});
        const each = (za, zb, d, k, n0) => { for (let i = 0; i < bays; i++) { const x0 = Math.max(f0, a0 + i * bw + 0.004), x1 = Math.min(f1, a0 + (i + 1) * bw - 0.004), hw = (x1 - x0) / 2, hh = (zb - za) / 2; m.as(o.pre + 'face.' + n0 + i, bodyMat, () => { const go = () => F.slab(m, { o: P((x0 + x1) / 2, frontB, (za + zb) / 2), u: fr.u, v: fr.w, w: scl(fr.v, -1) }, F.densify([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], 0.16), -0.003, d, 0, k, { nE: 1, nT: 1 }); if (wood([0, 0, 1]).grain) K.wood(m, [0, 0, 1], go); else go(); }, { joint: true, sharp: true }); } };
        if (look === 'twotone') {
          const zs = z1 - 0.24;
          if (hi) { each(z0, zs - 0.008, pv, kBody, 'panel.'); each(zs + 0.008, z1, pv, kTwo, 'band.'); put('edge', f0, f1, zs - 0.006, zs + 0.006, pv + 0.003, 'aluminum', kAlu); } else put('band', f0, f1, zs, z1, pv, bodyMat, kTwo);
        } else if (hi && look === 'joints') each(z0, z1, pv, kBody, 'panel.');
        else if (hi && look === 'bumper') {
          each(z0, z1, pv, kBody, 'panel.');
          for (const [j, z] of [[0, 0.2], [1, 0.56]]) { put('rail.' + j, f0, f1, z, z + 0.05, 0.013, 'aluminum', kAlu); cub(o.pre + 'face.bumper.' + j, 'rubber', f0 + 0.002, f1 - 0.002, frontB - 0.024, frontB - 0.012, z + 0.009, z + 0.041, 0.004, lin(0x3a3c40)); }
        } else if (hi && look === 'boards') {
          const n = Math.max(4, Math.round((z1 - z0) / 0.12)), st = (z1 - z0) / n;
          for (let i = 0; i < n; i++) put('board.' + i, f0, f1, z0 + st * i + 0.003, z0 + st * (i + 1) - 0.003, pv, bodyMat, kBody, [1, 0, 0], 0);
        } else if (hi) {
          const n = Math.max(3, Math.round((f1 - f0) / 0.15)), st = (f1 - f0 - 0.03) / n;
          for (let i = 0; i <= n; i++) put('batten.' + i, f0 + st * i, f0 + st * i + 0.03, z0 + 0.07, z1 - 0.07, 0.012);
          put('foot', f0, f1, z0, z0 + 0.068, 0.014, bodyMat, kBody, [1, 0, 0]); put('head', f0, f1, z1 - 0.068, z1, 0.014, bodyMat, kBody, [1, 0, 0]);
        }
      }
      // where to pay (spec.pay, the words): a plate on the first stretch of the front
      if (hi && s.pay && !o.pre && o.leftFinished && !(isCase && s.base === 'foot-rail') && (s.front === 'plain' || s.front === 'panelled' || isCase)) {
        const out = scl(fr.v, -1), u9 = MB.meshkit.cross(fr.w, out), c = Math.min(a0 + (aBody - a0) / 2, a0 + 1.2), hw = Math.min(0.26, (aBody - a0) * 0.4), zc = isCase ? (kH + caseLow) / 2 : under - 0.125, b1 = frontB - 0.026;
        cub('pay', 'aluminum', c - hw, c + hw, b1, frontB + (s.front === 'plain' && open ? -0.006 : 0.004), zc - 0.056, zc + 0.056, 0, lin(0xc4c8cc), { as: { sharp: true } });
        cub('pay.face', 'plastic', c - hw + 0.006, c + hw - 0.006, b1 - 0.003, b1, zc - 0.05, zc + 0.05, 0, lin(0x2c3a4a), { as: { sharp: true } });
        F.flatWords(m, 'pay.words', 'gloss', s.pay, { o: P(c, b1 - 0.003, zc), u: u9, v: fr.w, w: out }, 0.05, lin(0xfaf6ea), { mid: 1, wide: hw * 2 - 0.06 });
      }
      if (hi && s.front === 'panelled') {
        // stiles and rails standing 15 mm proud, raised panels in each bay
        const fw = 0.06, pr = 0.015;
        const sx0 = (i) => (i === 0 ? a0 : i === bays ? aBody - fw : a0 + i * bw - fw / 2), sx1 = (i) => sx0(i) + fw;
        for (let i = 0; i <= bays; i++) cub(o.pre + 'panel.stile.' + i, bodyMat, sx0(i), sx1(i), frontB - pr, frontB, kH, fTop, 0.003, kBody, wood([0, 0, 1]));
        for (let i = 0; i < bays; i++) {
          const ra = sx1(i), rb2 = sx0(i + 1);
          cub(o.pre + 'panel.rail.' + i + '.0', bodyMat, ra, rb2, frontB - pr + 0.003, frontB, kH + 0.002, kH + fw, 0.003, kBody, wood([1, 0, 0]));
          cub(o.pre + 'panel.rail.' + i + '.1', bodyMat, ra, rb2, frontB - pr + 0.003, frontB, fTop - fw, fTop - 0.002, 0.003, kBody, wood([1, 0, 0]));
          const pa0 = ra + 0.012, pa1 = rb2 - 0.012, hv = (fTop - kH - 2 * fw) / 2 - 0.012;
          m.as(o.pre + 'panel.' + i, bodyMat, () => K.wood(m, [0, 0, 1], () => F.slab(m, { o: P((pa0 + pa1) / 2, frontB, (kH + fTop) / 2), u: fr.u, v: fr.w, w: scl(fr.v, -1) }, F.densify(rrect((pa1 - pa0) / 2, hv, 0, 0), 0.2), -0.002, 0.009, 0.004, kBody, { nE: 1, nT: 1, inset: 0.03 })), { joint: true });
        }
      }
      if (isCase) {
        // the display case (a pastry case): glass at the front, sliding glass doors at the staff side,
        // a lit deck on the carcass, a glass shelf, stainless posts at the bays, a light under the top
        const gB = frontB + 0.004, rB = back - 0.004 - 2 * glassT - 0.004, cA0 = a0 + (o.leftFinished ? 0.02 : 0), cA1 = aBody - (o.rightFinished && !o.hatch ? 0.02 : 0), mA = (cA0 + cA1) / 2, hA = (cA1 - cA0) / 2;
        cub(o.pre + 'case.glass', 'glass.case', cA0 + 0.0005, cA1 - 0.0005, gB, gB + glassT, caseLow + 0.001, under - 0.001, 0, lin(0xd8e8e8), { as: { sharp: true } });
        cub(o.pre + 'case.deck', 'paper', cA0 + 0.0005, cA1 - 0.0005, gB + glassT, rB, caseLow, caseLow + 0.012, 0, lin(0xf4f0e8), { as: { sharp: true } });
        cub(o.pre + 'case.shelf', 'glass.case', cA0 + 0.001, cA1 - 0.001, gB + glassT + 0.003, rB - 0.003, (caseLow + under) / 2 + 0.016, (caseLow + under) / 2 + 0.024, 0, lin(0xd8e8e8), { as: { sharp: true } });
        for (let i = 0; i <= bays; i++) {
          if (!hi && i > 0 && i < bays) continue; // (L1: the end posts)
          const a = Math.min(cA1 - 0.011, Math.max(cA0 + 0.011, a0 + i * bw));
          cub(o.pre + 'case.post.' + i, 'stainless', a - 0.011, a + 0.011, frontB - 0.002, back, caseLow - 0.002, under + 0.001, 0.002, kSteel);
          if (i < bays && (hi || i === 0)) {
            // two sliding panes (L1: two across the whole case) a bay, in two tracks, overlapping in the middle
            const q0 = hi ? Math.max(cA0 + 0.011, a0 + i * bw) : cA0 + 0.011, q1 = hi ? Math.min(cA1 - 0.011, a0 + (i + 1) * bw) : cA1 - 0.011, qm = (q0 + q1) / 2;
            for (const [p0, p1, tr] of [[q0, qm + 0.02, 0], [qm - 0.02, q1, 1]]) {
              const pb = back - 0.004 - glassT / 2 - tr * (glassT + 0.002);
              cub(o.pre + 'case.door', 'glass.case', p0, p1, pb - glassT / 2, pb + glassT / 2, caseLow + 0.012, under - 0.002, 0, lin(0xd8e8e8), { as: { sharp: true } });
            }
          }
        }
        if (o.hatch) m.as(o.pre + 'case.side', 'glass.case', () => rbox(m, P(aBody - 0.006, (frontB + back) / 2, (caseLow + under) / 2), fr.u, glassT / 2, fr.v, (back - frontB) / 2 - 0.003, fr.w, (under - caseLow) / 2 - 0.001, 0, lin(0xd8e8e8)), { joint: true, sharp: true });
        if (hi) cub(o.pre + 'case.light', 'screen', cA0 + 0.012, cA1 - 0.012, frontB + 0.048, frontB + 0.072, under - 0.012, under, 0, lin(0xfff4e0), { as: { sharp: true } });
        // the goods on the deck and the glass shelf, bay by bay: pastries in rows on trays, or boxed
        // stock stood in a row (L1: one block a level)
        if (s.goods && s.goods !== 'none') {
          const sh0 = (caseLow + under) / 2 + 0.024, lv = [[caseLow + 0.012, Math.min(0.11, sh0 - 0.03 - caseLow - 0.012)], [sh0, Math.min(0.1, under - 0.03 - sh0)]];
          const v0 = gB + glassT + 0.03, v1 = rB - 0.03, pastry = s.goods === 'pastry';
          const PAL = pastry ? [0xc88a48, 0xd9a35c, 0xb8743a, 0xe6c088, 0x8a5430, 0xf0d8a8] : [0xc83c32, 0x3c6cb4, 0xe8c048, 0x4c9a5a, 0xf2f0ea, 0x8a4c9a, 0xe07a30];
          let n = 0; const trayR = F.rng((s.colors.kick | 0) + (s.colors.lam | 0) * 7 + (s.colors.topLam | 0) * 13 + (s.colors.wood | 0) * 3 + Math.round(len * 1000) + (o.pre ? 77 : 0)), tray0 = Math.floor(trayR() * 9);
          for (let i = 0; i < bays; i++) {
            const ga0 = Math.max(cA0, a0 + i * bw) + 0.03, ga1 = Math.min(cA1, a0 + (i + 1) * bw) - 0.03;
            if (ga1 - ga0 < 0.12) continue;
            lv.forEach(([z, hMax], li) => {
              if (hMax < 0.04) return;
              if (!hi) { cub(o.pre + 'case.goods.' + n++, pastry ? 'food' : 'carton', ga0, ga1, v0, v1, z, z + hMax * 0.6, 0, lin(PAL[(i + li) % PAL.length])); return; }
              if (pastry) {
                // trays side by side, one kind of pastry on each, the kinds going round
                const nt = Math.max(1, Math.round((ga1 - ga0) / 0.34)), tw = (ga1 - ga0 - 0.01 * (nt - 1)) / nt;
                for (let q = 0; q < nt; q++) {
                  const ta0 = ga0 + q * (tw + 0.01), ta1 = ta0 + tw;
                  cub(o.pre + 'case.goods.tray.' + n++, 'stainless', ta0, ta1, v0, v1, z, z + 0.006, 0, kSteel);
                  F.pastryTray(m, o.pre + 'case.goods', { o: P(0, 0, 0), u: fr.u, v: fr.v, w: fr.w }, ta0, ta1, v0, v1, z + 0.006, i * 2 + q + li * 4 + tray0, trayR, { top: hMax, food: s.food });
                }
              } else {
                // boxes stood in a row at the glass, a second row behind, each with its printed face
                const out = scl(fr.v, -1), rt = MB.meshkit.cross(fr.w, out), sg = rt[0] * fr.u[0] + rt[1] * fr.u[1] + rt[2] * fr.u[2] < 0 ? -1 : 1;
                const face = (nm, a, b, v, c, d, off, k) => m.as(o.pre + nm, 'paper', () => { const q = [P(sg > 0 ? a : b, v - off, c), P(sg > 0 ? b : a, v - off, c), P(sg > 0 ? b : a, v - off, d), P(sg > 0 ? a : b, v - off, d)]; m.quad(q[0], q[1], q[2], q[3], out, k); }, { solid: false, sharp: true, joint: true });
                if (s.food === 'candy') {
                  // theatre candy: three boxes of a kind side by side, rows of the same behind them
                  const bw2 = 0.074, st = bw2 + 0.007, nb = Math.floor((ga1 - ga0 + 0.007) / st), x00 = ga0 + (ga1 - ga0 - nb * st + 0.007) / 2, bh = Math.min(0.135, (li ? under - sh0 : sh0 - 0.03 - caseLow) - 0.035);
                  for (let q = 0; q < nb; q++) {
                    const [w1, w2, c1, c2, ci] = CANDY[(tray0 + li * 3 + Math.floor((i * nb + q) / 3)) % CANDY.length], a = x00 + q * st, b = a + bw2, zt = z + bh;
                    for (let e = 0; e < 7; e++) { const bv = v0 + e * 0.08; if (bv + 0.024 < v1) cub(o.pre + 'case.goods.' + n++, 'carton', a, b, bv, bv + 0.024, z, zt, 0, lin(c1), { as: { sharp: true } }); }
                    face('case.goods.panel', a + 0.004, b - 0.004, v0, z + bh * 0.42, z + bh * 0.82, 0.0008, lin(c2));
                    face('case.goods.foot', a, b, v0, z + bh * 0.1, z + bh * 0.16, 0.0008, lin(c2));
                    [w1, w2].forEach((w, j) => w && F.flatWords(m, o.pre + 'case.goods.words', 'paper', w, { o: P((a + b) / 2, v0 - 0.0008, z + bh * (w2 ? 0.72 - j * 0.19 : 0.62)), u: rt, v: fr.w, w: out }, bh * 0.15, lin(ci), { mid: 1, wide: bw2 - 0.014, d: 0.0008 }));
                    // (what is in it, spilled across the foot of the box)
                    for (let e = 0; e < 3; e++) { const xc = a + bw2 * (0.24 + 0.26 * e), h = 0.007, zc = z + bh * (0.29 + 0.03 * (e % 2)); face('case.goods.sweet', xc - h, xc + h, v0, zc - h, zc + h, 0.0008, lin([c2, ci, 0xf6f0e0][(e + q) % 3])); }
                  }
                  return;
                }
                for (const [bv0, bv1] of [[v0, v0 + 0.09], [v0 + 0.14, Math.min(v1, v0 + 0.24)], [v0 + 0.29, Math.min(v1, v0 + 0.39)]]) {
                    if (bv1 - bv0 < 0.05) continue;
                  let a = ga0, q = i * 3 + li;
                  while (true) {
                    const w = 0.06 + 0.025 * (q % 3), h = Math.min(hMax - 0.005, 0.05 + 0.02 * ((q * 5) % 4));
                    if (a + w > ga1) break;
                    // (gift boxes: a lid over a base, a ribbon both ways and a bow; a small card on the front row's)
                    const KG = [[0xf2ece0, 0xb8303a], [0x2a5a6a, 0xf0dca8], [0xe8b8c0, 0xffffff], [0x2a2a30, 0xd8b050], [0xa8c8b0, 0xf6f0e0], [0x8a2a3a, 0xf0e0c0], [0xe8d4a0, 0x5a3420]][(q >> 1) % 7], kb9 = lin(KG[0]), kr = lin(KG[1]), G9 = o.pre + 'case.goods.' + n++, S9 = { as: { sharp: true, joint: true } }, rc = { seg: 1, as: { joint: true } }, lid = h * 0.66, am = a + w * (q % 2 ? 0.5 : 0.34), bm9 = (bv0 + bv1) / 2;
                    cub(G9, 'paper', a + 0.0015, a + w - 0.0015, bv0 + 0.0015, bv1 - 0.0015, z, z + lid + 0.001, 0, kb9.map((v) => v * 0.9), S9); cub(G9, 'paper', a, a + w, bv0, bv1, z + lid, z + h, 0.0015, kb9, rc);
                    cub(G9, 'gloss', am - 0.0045, am + 0.0045, bv0 - 0.0008, bv1 + 0.0008, z + 0.0002, z + h + 0.0009, 0, kr, S9); cub(G9, 'gloss', a - 0.0008, a + w + 0.0008, bm9 - 0.0045, bm9 + 0.0045, z + 0.0002, z + h + 0.0013, 0, kr, S9);
                    if (bv0 === v0 || li) { const X9 = fr.u, W9 = fr.w, e9 = (j, t, l) => MB.meshkit.unit([0, 1, 2].map((i9) => X9[i9] * j + fr.v[i9] * t + W9[i9] * l)); for (const j of [-1, 1]) { m.as(G9, 'gloss', () => MB.meshkit.torus(m, P(am + j * 0.0105, bm9, z + h + 0.0062), e9(j * 0.35, 1, 0.45), 0.0082, 0.0024, 11, 5, kr), { joint: true }); m.as(G9, 'gloss', () => MB.meshkit.tube(m, P(am, bm9, z + h + 0.004), P(am + j * 0.016, bm9 - 0.016, z + h + 0.0022), 0.0026, 5, kr, 0.0036), { joint: true }); } }
                    if (bv0 === v0 && w > 0.07) { const l = q % 2 ? a + w * 0.72 : a + w * 0.68; face(G9.slice(o.pre.length), l - 0.012, l + 0.012, bv0, z + lid * 0.28, z + lid * 0.78, 0.0009, lin(0xfaf6ea)); face(G9.slice(o.pre.length), l - 0.008, l + 0.008, bv0, z + lid * 0.56, z + lid * 0.64, 0.0013, kr); face(G9.slice(o.pre.length), l - 0.008, l + 0.006, bv0, z + lid * 0.42, z + lid * 0.47, 0.0013, lin(0x4a4640)); }
                    a += w + 0.012; q++;
                  }
                }
              }
            });
          }
        }
      }
      // ---- the staff side
      const sTop = isCase ? caseLow : under;
      if (!o.noBack) {
        const sa0 = a0 + (o.leftFinished ? 0.02 : 0) + (o.skipBack || 0), sa1 = aBody - (o.rightFinished && !o.hatch ? 0.02 : 0);
        const sBays = Math.max(1, Math.round((sa1 - sa0) / 0.6)), sbw = (sa1 - sa0) / sBays;
        if (sa1 - sa0 > 0.3) {
          if (s.back === 'shelves') {
            // open cubbies: a bottom board, a middle shelf, dividers between bays
            cub(o.pre + 'shelf.bottom', bodyMat, sa0, sa1, staffB - 0.002, back, kH, kH + 0.018, 0.002, kBody, wood([1, 0, 0]));
            cub(o.pre + 'shelf.0', bodyMat, sa0, sa1, staffB - 0.002, back - 0.01, (kH + sTop) / 2 - 0.009, (kH + sTop) / 2 + 0.009, 0.002, kBody, wood([1, 0, 0]));
            if (hi) for (let i = 1; i < sBays; i++) cub(o.pre + 'shelf.divider.' + i, bodyMat, sa0 + i * sbw - 0.009, sa0 + i * sbw + 0.009, staffB, back - 0.005, kH + 0.017, sTop + 0.001, 0.002, kBody, wood([0, 0, 1]));
            // (what the staff keep in them: cartons, sleeves of bags, a stack of paper, no two cubbies alike)
            if (hi) {
              const SR = F.rng((s.colors.kick | 0) + (s.colors.lam | 0) * 7 + (s.colors.topLam | 0) * 3 + Math.round(sl * 1000) + (o.pre ? 31 : 0)), zm = (kH + sTop) / 2, lv2 = [[kH + 0.018, zm - 0.009], [zm + 0.009, sTop]];
              for (let i = 0; i < sBays; i++) lv2.forEach(([za, zb], j) => {
                let a = sa0 + i * sbw + 0.03, q = 0; const end = sa0 + (i + 1) * sbw - 0.03, room9 = zb - za - 0.03;
                while (room9 > 0.05 && a + 0.1 < end) {
                  const w = Math.min(end - a, 0.12 + SR() * 0.17), h = Math.min(room9, 0.07 + SR() * 0.14), d = 0.17 + SR() * 0.07, b1 = back - 0.03 - SR() * 0.02, t = Math.floor(SR() * 5);
                  cub(o.pre + 'stock.' + i + '.' + j + '.' + q++, t < 3 ? 'carton' : 'paper', a, a + w, b1 - d, b1, za, za + h, 0, lin([0xb8925e, 0xa9834f, 0xe8e4da, 0xf4f2ec, 0xc9a87a][t]), { as: { sharp: true } });
                  a += w + 0.012 + SR() * 0.05;
                }
              });
            }
          } else if (s.back === 'fridge') {
            // a stainless sTopcounter fridge (two doors, 1.2 m) at the run's far end, cupboards before it
            const fa1 = sa1, fa0 = Math.max(sa0, fa1 - 1.2);
            for (let i = 0; i < 2; i++) {
              const da0 = fa0 + (i * (fa1 - fa0)) / 2 + 0.002, da1 = fa0 + ((i + 1) * (fa1 - fa0)) / 2 - 0.002;
              cub(o.pre + 'fridge.door.' + i, 'stainless', da0, da1, staffB, back, kH + 0.003, sTop - 0.03, 0.004, kSteel);
              const ha = i ? da0 + 0.05 : da1 - 0.05;
              m.as(o.pre + 'fridge.handle.' + i, 'stainless', () => tube(m, P(ha, back + 0.022, kH + 0.12), P(ha, back + 0.022, sTop - 0.08), 0.009, hi ? 8 : 4, kSteel), { joint: true });
              for (const c of [kH + 0.14, sTop - 0.1]) cub(o.pre + 'fridge.handle.post', 'stainless', ha - 0.008, ha + 0.008, back - 0.002, back + 0.02, c - 0.008, c + 0.008, 0.002, kSteel);
            }
            // its vent grille in the kick
            if (hi) cub(o.pre + 'fridge.grille', 'iron', fa0 + 0.05, fa1 - 0.05, back - 0.052, back - 0.044, 0.02, kH - 0.015, 0.001, lin(0x1e1e20));
            if (fa0 - sa0 > 0.3) staffDoors(sa0, fa0 - 0.002);
          } else staffDoors(sa0, sa1);
        }
        function staffDoors(da, db) {
          if (!hi) { cub(o.pre + (s.back === 'drawers' ? 'drawer.0.0' : 'door.0'), bodyMat, da + 0.0015, db - 0.0015, staffB, back, kH + 0.0015, sTop - 0.02, 0, kBody); return; } // (L1: one front)
          const nb = Math.max(1, Math.round((db - da) / 0.5)), w = (db - da) / nb;
          for (let i = 0; i < nb; i++) {
            const q0 = da + i * w + 0.0015, q1 = da + (i + 1) * w - 0.0015;
            if (s.back === 'drawers') {
              const rows = isCase ? 2 : 3, hh = (sTop - 0.02 - kH) / rows;
              for (let j = 0; j < rows; j++) {
                const c0 = kH + j * hh + 0.0015, c1 = kH + (j + 1) * hh - 0.0015;
                cub(o.pre + 'drawer.' + i + '.' + j, bodyMat, q0, q1, staffB, back, c0, c1, 0.002, kBody, wood([1, 0, 0]));
                pull((q0 + q1) / 2, c1 - 0.04, true);
              }
            } else {
              cub(o.pre + 'door.' + i, bodyMat, q0, q1, staffB, back, kH + 0.0015, sTop - 0.02, 0.002, kBody, wood([0, 0, 1]));
              pull(i % 2 ? q0 + 0.04 : q1 - 0.04, sTop - 0.1, false);
            }
          }
        }
        function pull(a, c, across) {
          // a bar pull on two standoffs (L0); a stub at L1
          const span = 0.064;
          if (!hi) return;
          const p0 = across ? P(a - span / 2, back + 0.026, c) : P(a, back + 0.026, c - span / 2), p1 = across ? P(a + span / 2, back + 0.026, c) : P(a, back + 0.026, c + span / 2);
          m.as(o.pre + 'pull', 'stainless', () => {
            tube(m, sub(p0, scl(unit(sub(p1, p0)), 0.012)), add(p1, scl(unit(sub(p1, p0)), 0.012)), 0.0045, 8, kSteel);
            for (const q of [p0, p1]) tube(m, add(q, scl(fr.v, -0.025)), add(q, scl(fr.v, 0.003)), 0.0035, 6, kSteel);
          }, { joint: true });
        }
      }
      // ---- the top: an overhang on the customer side, flush-ish on the staff side
      const ta0 = o.topA0 != null ? o.topA0 : a0 - (o.leftFinished ? 0.02 : 0), ta1 = (o.hatch ? aBody - 0.002 : a1 + (o.rightFinished ? 0.02 : 0));
      const topSlab = (name, qa0, qa1, wl, wr) => {
        const outline = (hi ? (q) => F.densify(q, 0.25) : (q) => q)([[qa0, frontB - ov], [qa1, frontB - ov], [qa1, back + 0.02], [qa0, back + 0.02]]);
        const er = s.top === 'butcher-block' ? 0.006 : s.top === 'laminate' ? 0.0015 : s.top === 'stainless' ? 0.003 : 0.004;
        const fn = () => F.slab(m, { o: fr.o, u: fr.u, v: fr.v, w: fr.w }, outline, under, H, hi ? er : 0, kTop, { nE: 1, nT: 1 });
        m.as(name, topMat, () => (s.top === 'butcher-block' ? K.wood(m, [1, 0, 0], fn) : fn()), { joint: true });
        if (s.top === 'laminate' && hi) {
          // the chrome T-edge round the exposed sides (mitered at the corners)
          const e = 0.0008, yb = back + 0.02, yf = frontB - ov - e, corners = [...(wl ? [[qa0 - e, yb]] : []), [wl ? qa0 - e : qa0, yf], [wr ? qa1 + e : qa1, yf], ...(wr ? [[qa1 + e, yb]] : [])];
          const path = [];
          corners.forEach((c, i) => { if (!i) return path.push(c); const p = corners[i - 1], n = Math.max(1, Math.ceil(Math.hypot(c[0] - p[0], c[1] - p[1]) / 0.25)); for (let j = 1; j <= n; j++) path.push([p[0] + ((c[0] - p[0]) * j) / n, p[1] + ((c[1] - p[1]) * j) / n]); });
          m.as(name + '.band', 'chrome', () => sweepPath(m, path.map(([a, b]) => P(a, b, under + topT / 2)), rrect(topT / 2 + 0.0008, 0.0022, 0, 0), lin(0xe8eaec), fr.w, { smooth: false, miter: true }), { joint: true });
        }
      };
      topSlab(o.pre + 'top', ta0, ta1, !!(o.leftFinished || o.corner), !!(o.rightFinished && !o.hatch));
      surfaces.push({ seg: o.pre, rect: [ta0 + 0.05, frontB - ov + 0.05, ta1 - 0.05, back - 0.05], z: H, fr });
      // ---- the hatch: a flap of top over a gap, hinged to the run, a half door under it, an end post
      if (o.hatch) {
        const fa0 = aBody + 0.002, fa1 = a1 + 0.02;
        topSlab(o.pre + 'hatch.flap', fa0, fa1, false, true);
        cub(o.pre + 'hatch.post', bodyMat, a1 - 0.04, a1, frontB, back, 0, under + 0.001, 0.002, kBody, wood([0, 0, 1]));
        cub(o.pre + 'hatch.door', bodyMat, aBody, a1 - 0.046, frontB, frontB + 0.022, 0.06, under - 0.05, 0.002, kBody, wood([0, 0, 1]));
        // hinges: on the top along the joint (the flap lifts toward the run) and on the door's run side
        if (hi) {
          for (const b of [frontB + 0.08, back - 0.08]) cub(o.pre + 'hatch.hinge', 'brass', aBody - 0.02, aBody + 0.022, b - 0.025, b + 0.025, H - 0.0005, H + 0.0035, 0.001, lin(0xc9a14a));
          for (const c of [0.15, under - 0.14]) m.as(o.pre + 'hatch.hinge', 'brass', () => tube(m, P(aBody + 0.003, frontB - 0.006, c - 0.035), P(aBody + 0.003, frontB - 0.006, c + 0.035), 0.0065, 8, lin(0xc9a14a)), { joint: true });
        }
      }
      const v1 = m.pos.length;
      // ---- the foot rail: a tube along the customer side on brackets
      if (s.base === 'foot-rail' && !o.noRail) {
        const rb = frontB - 0.18, rc = 0.2, ra0 = a0 + 0.12, ra1 = aBody - 0.12, kR = lin(s.colors.rail), rMat = s.colors.rail === 0xc9a14a ? 'brass' : 'chrome';
        m.as(o.pre + 'rail', rMat, () => ltube(P(ra0, rb, rc), P(ra1, rb, rc), 0.025, hi ? 16 : 6, kR), { joint: true });
        if (hi) for (const [a, d] of [[ra0, -1], [ra1, 1]]) m.as(o.pre + 'rail.cap', rMat, () => revolve(m, P(a, rb, rc), scl(fr.u, d), [[0, 0.025], [0.012, 0.02], [0.019, 0.012], [0.023, 0.005]], 16, kR, [true, true]), { joint: true });
        const nbr = Math.max(2, Math.ceil((ra1 - ra0) / 0.9) + 1);
        for (let i = 0; i < nbr; i++) {
          const a = ra0 + 0.08 + ((ra1 - ra0 - 0.16) * i) / (nbr - 1);
          // the bracket: from a plate on the front, down and out to the rail
          const ff = s.front === 'panelled' && hi ? frontB - 0.008 : s.front === 'fluted' && hi ? frontB - 0.005 : frontB, pz = rc + 0.08;
          m.as(o.pre + 'rail.bracket', rMat, () => tube(m, P(a, ff - faceD - 0.004, pz), P(a, rb + 0.01, rc + 0.012), 0.009, hi ? 8 : 4, kR), { joint: true });
          if (hi) m.as(o.pre + 'rail.bracket', rMat, () => rbox(m, P(a, ff - faceD - 0.003, pz), fr.u, 0.025, fr.v, 0.003, fr.w, 0.035, 0.002, kR), { joint: true });
        }
      }
      // collision: the run's own box measured from its corners (the L's legs each their own, so the
      // staff can stand inside), and the foot rail its own low box
      const bbox = (a, b) => { if (b <= a) return null; const B = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; for (let i = a; i < b; i += 3) { const q = [m.pos[i], -m.pos[i + 2], m.pos[i + 1]]; for (let j = 0; j < 3; j++) { B.min[j] = Math.min(B.min[j], q[j]); B.max[j] = Math.max(B.max[j], q[j]); } } return B; };
      collide.push(bbox(v0, v1));
      const rb = bbox(v1, m.pos.length);
      if (rb) collide.push(rb);
    }
    // the main run along x; the L's return runs back (+y) from its left end, its customer side facing -x
    segment({ o: [x0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, len, { pre: '', leftFinished: s.leftEnd === 'finished', corner: L, rightFinished: s.rightEnd !== 'wall', hatch: s.rightEnd === 'hatch', skipBack: L ? D : 0, topA0: L ? -ov : undefined });
    if (L) segment({ o: [x0 + D / 2, D / 2, 0], u: [0, 1, 0], v: [1, 0, 0], w: [0, 0, 1] }, s.returnL, { pre: 'return.', leftFinished: false, rightFinished: false, topA0: 0.02, noRail: true });
    const rect = (sf) => sf.rect;
    return {
      surfaces: surfaces.map((sf) => {
        // the top rectangles in map space
        const p = (a, b) => add(add(sf.fr.o, scl(sf.fr.u, a)), scl(sf.fr.v, b));
        const q0 = p(rect(sf)[0], rect(sf)[1]), q1 = p(rect(sf)[2], rect(sf)[3]);
        return { rect: [Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1]), Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1])], z: sf.z };
      }),
      collide,
      clearance: { front: 0.9, back: 0.9, side: 0.3 },
      probes: [
        { name: 'counter top', x: 0.05, y: 0, range: [0.9, 0.97] },
        { name: 'depth', size: 'depth', value: D, range: [0.6, 0.76] },
      ],
    };
  }
})();
