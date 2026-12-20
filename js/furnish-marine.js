// Marine supply gear for the furniture catalog (INTERIORS_PLAN.md 4.4, the marine supply shop). One
// family, `marinegear`:
//   ropes: a reel rack against the wall, three or four shelves of rope reels lying on their sides
//     (two flanges and the coiled rope between them);
//   anchors: a pegboard on its frame with anchors hung on its hooks (a shank, the stock across its
//     top, the crown's arms and their flukes) over a row of fenders hung on lines.
// Front toward -y (the room), back toward +y (the wall). Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;

  const MK = {
    ropes: { w: [1.2, 2.4], d: [0.45, 0.55], h: [1.75, 1.95] },
    anchors: { w: [1.2, 2.4], d: [0.3, 0.36], h: [1.8, 2.0] },
  };
  const ROPE = [0xf2efe6, 0x2a4a8a, 0xc83a32, 0xe3a91c, 0x3a8a4a, 0x2a2a2c, 0xd8c8a0, 0xe8742a];
  const FENDER = [0xf2f2ee, 0x2a4a8a, 0x2a2a2c, 0xc83a32];

  F.family({
    id: 'marinegear', name: 'Marine gear', kind: 'shelving',
    budget: (s) => ({ l0: { ropes: 26000, anchors: 18000 }[s.kind], l1: { ropes: 2400, anchors: 1800 }[s.kind] }),
    slots: {
      kind: Object.keys(MK),
      frame: ['galvanized', 'black', 'wood'],
    },
    dims: { w: (s) => MK[s.kind].w, d: (s) => MK[s.kind].d, h: (s) => MK[s.kind].h },
    styles: {
      marine: { kind: ['ropes', 'anchors'] },
    },
    palette(s, r) { return { seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return { ropes: ['post', 'shelf', 'reel', 'rope'], anchors: ['post', 'board', 'hook', 'anchor', 'fender'] }[s.kind];
    },
    build: (s, lod, m) => buildMarine(s, lod, m),
  });

  function buildMarine(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod, lathe } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const R = F.rng(s.colors.seed || 1);
    const wood = s.frame === 'wood', fm = wood ? 'oak' : s.frame === 'black' ? 'powder' : 'galvanized';
    const kF = lin(wood ? F.STAIN.honey : s.frame === 'black' ? 0x26272a : 0xa8acae);
    const pw = 0.04;
    // the four posts at its corners
    for (const [x, y, i] of T.corners(x0, x1 - pw, yf, yb - pw)) box('post.' + i, fm, x, x + pw, y, y + pw, 0, H, N(0.004, 0), kF);
    if (s.kind === 'ropes') {
      // the shelves, the reels on them (their axes along x, sitting on the shelf on their flanges)
      const nS = H >= 1.85 ? 4 : 3, gap = (H - 0.12) / nS;
      for (let j = 0; j < nS; j++) {
        const z = 0.1 + j * gap;
        box('shelf.' + j, fm, x0 + pw - 0.001, x1 - pw + 0.001, yf, yb, z, z + 0.025, N(0.004, 0), kF);
        const fr = Math.min(0.17, (gap - 0.06) / 2, D / 2 - 0.03), rw = 0.16 + 0.04 * R(), n = Math.floor((W - 2 * pw - 0.04) / (rw + 0.04));
        const used = n * rw + (n - 1) * 0.04, a0 = -used / 2;
        for (let i = 0; i < n; i++) {
          const cx = a0 + i * (rw + 0.04), cz = z + 0.025 + fr, cy = 0, k = j * 20 + i, kR = lin(pick(ROPE, R));
          // (the flanges and the coil between them, one revolved profile along x)
          const coil = fr * (0.72 + 0.2 * R());
          // (far off, one drum for the reel and its rope)
          if (!hi) { lathe('rope.' + k, 'fabric', [cx, cy, cz], [1, 0, 0], [[0, fr], [rw, fr]], 8, kR); continue; }
          for (const [a, f] of [[0, 0], [rw - 0.012, 1]]) lathe('reel.' + k + '.' + f, 'plastic', [cx + a, cy, cz], [1, 0, 0], [[0, fr], [0.012, fr]], N(24, 8), lin(0x3a3c40));
          lathe('rope.' + k, 'fabric', [cx + 0.012, cy, cz], [1, 0, 0], [[0, coil], [rw - 0.024, coil]], N(24, 8), kR);
        }
      }
      return { probes: [], surfaces: [], mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
    }
    // anchors: the board across the back on the posts, hooks on it, the anchors hung from them; a
    // rail lower down with fenders hung on their lines
    const bz0 = 0.3, bt = 0.015;
    box('board', 'plyedge', x0 + pw - 0.01, x1 - pw + 0.01, yb - pw - bt, yb - pw + 0.01, bz0, H - 0.05, N(0.003, 0), lin(0xd8cfb8));
    const yH = yb - pw - bt, ah = 0.42, aw = 0.3, n = Math.max(1, Math.floor((W - 2 * pw) / (aw + 0.12)));
    for (let i = 0; i < n; i++) {
      const cx = x0 + pw + ((W - 2 * pw) * (i + 0.5)) / n, zt = H - 0.18, kA = lin(pick([0x5a5c60, 0x9aa0a6, 0x2a2a2c, 0xc8ccce], R));
      const ty = yH - 0.07, s0 = 0.012;
      rod('hook.' + i, 'chrome', [cx, yH + 0.002, zt + 0.02], [cx, ty, zt + 0.02], 0.006, lin(0xd8dadc), { n: N(6, 4) });
      // (the shank down from the hook, its ring at the top; the stock across it; the arms out from
      // its foot, each ending in a fluke)
      rod('anchor.' + i + '.shank', 'galvanized', [cx, ty, zt + 0.02], [cx, ty, zt - ah], s0, kA, { n: N(8, 4) });
      rod('anchor.' + i + '.stock', 'galvanized', [cx - aw * 0.45, ty, zt - 0.06], [cx + aw * 0.45, ty, zt - 0.06], s0 * 0.8, kA, { n: N(8, 4) });
      for (const sx of [-1, 1]) {
        const tip = [cx + sx * aw / 2, ty, zt - ah + 0.14];
        rod('anchor.' + i + '.arm.' + (sx < 0 ? 0 : 1), 'galvanized', [cx, ty, zt - ah], tip, s0, kA, { n: N(8, 4) });
        box('anchor.' + i + '.fluke.' + (sx < 0 ? 0 : 1), 'galvanized', tip[0] - 0.035, tip[0] + 0.035, ty - 0.01, ty + 0.01, tip[2] - 0.02, tip[2] + 0.06, N(0.003, 0), kA);
      }
    }
    // the fenders: on the low rail, hung on short lines (white, blue or black)
    const zr = bz0 + 0.12, nf = Math.max(1, Math.floor((W - 2 * pw) / 0.26));
    const yR = yH - 0.011;
    rod('post.rail', fm, [x0 + pw + 0.02, yR, zr + 0.4], [x1 - pw - 0.02, yR, zr + 0.4], 0.012, kF, { n: N(8, 4) });
    for (let i = 0; i < nf; i++) {
      const cx = x0 + pw + ((W - 2 * pw) * (i + 0.5)) / nf, fr = 0.07 + 0.02 * R(), kFe = lin(pick(FENDER, R)), cy = yR - 0.012 - fr - 0.005;
      rod('fender.' + i + '.line', 'fabric', [cx, yR - 0.01, zr + 0.4], [cx, cy, zr + 0.4 - 0.08], 0.004, lin(0xf2efe6), { n: N(6, 4) });
      lathe('fender.' + i, 'rubber', [cx, cy, zr + 0.4 - 0.08 - 0.3], [0, 0, 1], [[0, fr * 0.5], [0.04, fr], [0.26, fr], [0.3, fr * 0.5]], N(20, 8), kFe);
    }
    return { probes: [], surfaces: [], mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
  }
})();
