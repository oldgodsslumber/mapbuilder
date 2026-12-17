// Refrigerated cases for the furniture catalog (FURNITURE_GUIDE.md section 14.1, family 3): the
// reach-in door wall (a konbini's drink wall: glass doors in a frame, a lit header, the stocked
// shelves of the cold room behind), the open multideck (a canopy with its light, shelves on a tall
// back, a deck well behind a bumper, a night blind), the chest freezer (an island well under
// sliding glass lids) and the upright cooler (a free-standing cabinet of one or two glass doors).
// Stock from the shelving's stocker (F.stocker), so a cooler's milk is a shelf's milk. Front toward
// -y. Loads after js/furnish-shelving.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, rbox, tube } = K;
  const FRAME = { black: 0x222224, stainless: 0xd8dadc, white: 0xeceae6 };
  const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];
  const units = (s) => Math.max(1, Math.min({ 'reach-in': 6, upright: 2, multideck: 3, chest: 1 }[s.kind] || 1, Math.floor(s.units)));
  // stocked levels (for the budget)
  const levels = (s) => (s.kind === 'chest' ? 2 : units(s) * (s.kind === 'multideck' ? 5 : 5));

  F.family({
    id: 'cooler', name: 'Refrigerated cases', kind: 'cooler',
    budget: (s) => ({ l0: 4000 + 2000 * levels(s), l1: 400 + 70 * levels(s) }),
    slots: {
      kind: ['reach-in', 'multideck', 'chest', 'upright'],
      frame: ['black', 'stainless', 'white'],
      handle: ['bar', 'recessed'],
      header: ['lit', 'plain'],
      goods: ['drinks', 'cans', 'dairy', 'frozen', 'prepared'],
      blind: ['none', 'night-blind'],
    },
    dims: {
      units: (s) => ({ 'reach-in': [2, 6.99], upright: [1, 2.99], multideck: [1, 3.99], chest: [1, 1] })[s.kind],
      height: (s) => ({ 'reach-in': [2.05, 2.3], upright: [1.9, 2.05], multideck: [1.85, 2.1], chest: [0.82, 0.9] })[s.kind],
      depth: (s) => ({ 'reach-in': [0.75, 0.95], upright: [0.6, 0.72], multideck: [0.8, 0.95], chest: [0.85, 1.0] })[s.kind],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      const doors = s.kind === 'reach-in' || s.kind === 'upright';
      if (def('handle') && !doors && s.handle !== 'bar') out.push('only doors have handles (bar as a placeholder)');
      if (def('header') && s.kind === 'chest' && s.header !== 'plain') out.push('a chest freezer has no header');
      if (def('goods')) {
        if (s.kind === 'chest' && s.goods !== 'frozen') out.push('a chest freezer holds frozen goods');
        if (s.goods === 'frozen' && s.kind === 'multideck') out.push('frozen goods need doors or lids');
      }
      if (def('blind') && s.kind !== 'multideck' && s.blind !== 'none') out.push('a night blind is for an open case');
      return out;
    },
    styles: {
      konbini: { kind: ['reach-in', 'multideck', 'chest'], frame: ['black', 'white'], goods: ['drinks', 'cans', 'dairy', 'prepared', 'frozen'], header: ['lit'] },
      grocery: { kind: ['multideck', 'reach-in', 'chest'], frame: ['black', 'stainless', 'white'], goods: ['dairy', 'frozen', 'drinks'] },
      cafe: { kind: ['upright', 'multideck'], frame: ['black', 'stainless'], goods: ['drinks', 'prepared'], header: ['lit', 'plain'] },
      liquor: { kind: ['reach-in', 'upright'], frame: ['black', 'stainless'], goods: ['drinks', 'cans'], header: ['lit'] },
    },
    palette(s, r) {
      return { frame: FRAME[s.frame], inside: s.frame === 'black' ? 0x2a2a2c : 0xe8e8e4, header: pick([0xc82a2a, 0x2a5ab0, 0x2a8a4a, 0xf0f0ec, 0x1e1e20], r), stock: Math.floor(r() * 1e9) };
    },
    details(s) {
      const doors = s.kind === 'reach-in' || s.kind === 'upright';
      return ['frame', doors && 'door', doors && 'door.0.glass', doors && 'handle', s.kind !== 'chest' && 'shelf', s.header === 'lit' && 'header', s.kind === 'multideck' && 'canopy', s.kind === 'multideck' && 'bumper',
        s.kind === 'chest' && 'lid', 'grille', s.blind === 'night-blind' && 'blind', 'goods'];
    },
    build: (s, lod, m) => buildCooler(s, lod, m),
  });

  function buildCooler(s, lod, m) {
    const hi = lod === 0;
    const box = F.boxer(m, hi);
    const st = F.stocker(m, hi, box, { seed: s.colors.stock, liquor: false });
    const kF = lin(s.colors.frame), fMat = s.frame === 'stainless' ? 'stainless' : 'powder', kIn = lin(s.colors.inside);
    const kSteel = lin(0xd8dadc), kGlass = lin(0xd8e8e8), kDark = lin(0x1e1e20);
    const H = s.height, D = s.depth, n = units(s);
    const probes = [], shelves = [];
    const sharp = { as: { sharp: true } };
    // a vertical bar handle on two standoffs (L0), at x on the door's face at yFace
    function handle(x, yFace, z0, z1) {
      if (s.handle === 'recessed') { box('handle', 'stainless', x - 0.012, x + 0.012, yFace - 0.008, yFace, z0 + 0.2, z1 - 0.2, 0.002, kSteel); return; }
      m.as('handle', 'stainless', () => K.revolve(m, [x, yFace - 0.035, z0 + 0.08], [0, 0, 1], Array.from({ length: 5 }, (_, i) => [((z1 - z0 - 0.16) * i) / 4, 0.012]), hi ? 12 : 4, kSteel), { joint: true });
      for (const z of [z0 + 0.12, z1 - 0.12]) box('handle.post', 'stainless', x - 0.008, x + 0.008, yFace - 0.03, yFace, z - 0.012, z + 0.012, 0.002, kSteel);
    }
    // a glass door: a frame of stiles and rails round a pane, hinged at one side (hingeLeft)
    function door(name, x0, x1, yb, z0, z1, hingeLeft) {
      const t = 0.04, fw = 0.045;
      box(name + '.stile.0', fMat, x0, x0 + fw, yb - t, yb, z0, z1, 0.003, kF);
      box(name + '.stile.1', fMat, x1 - fw, x1, yb - t, yb, z0, z1, 0.003, kF);
      box(name + '.rail.0', fMat, x0 + fw, x1 - fw, yb - t, yb, z0, z0 + 0.09, 0.003, kF);
      box(name + '.rail.1', fMat, x0 + fw, x1 - fw, yb - t, yb, z1 - fw, z1, 0.003, kF);
      box(name + '.glass', 'glass', x0 + fw, x1 - fw, yb - t / 2 - 0.004, yb - t / 2 + 0.004, z0 + 0.09, z1 - fw, 0, kGlass, sharp);
      handle(hingeLeft ? x1 - fw / 2 : x0 + fw / 2, yb - t, z0, z1);
    }
    // a lit or plain header: a sign box across the front
    function header(x0, x1, yf, z0, z1) {
      if (s.header === 'lit') box('header', 'screen', x0, x1, yf - 0.012, yf, z0 + 0.02, z1 - 0.02, 0, lin(s.colors.header), sharp);
    }
    // shelves in a bay from bx0 to bx1, front at yF, back at yB, from zLow to zTop: n levels, stocked
    function bayShelves(tag, bx0, bx1, yF, yB, zLow, zTop, nl, lit, from = 0) {
      const pitch = (zTop - zLow) / nl;
      for (let k = from; k < nl; k++) {
        const z = zLow + k * pitch, nm = tag + '.' + k;
        if (k > 0) {
          box('shelf.' + nm, fMat, bx0, bx1, yF, yB, z - 0.015, z, 0.002, kIn);
          if (lit && hi) box('shelf.light.' + nm, 'screen', bx0 + 0.02, bx1 - 0.02, yF + 0.01, yF + 0.03, z - 0.021, z - 0.015, 0, lin(0xf4f8ff), sharp);
        }
        st.stock('goods.' + nm, bx0 + 0.004, bx1 - 0.004, yF, yB, z, pitch - 0.05, -1, s.goods);
        shelves.push({ rect: [bx0 + 0.03, yF + 0.03, bx1 - 0.03, yB - 0.03], z });
      }
    }
    if (s.kind === 'reach-in' || s.kind === 'upright') {
      // ---- doors in a frame; the cold room (or the cabinet) behind them
      const reach = s.kind === 'reach-in', dw = reach ? 0.76 : 0.6, W = n * dw + (n + 1) * 0.05, x0 = -W / 2, x1 = W / 2;
      const yf = -D / 2, frameD = 0.08, hdr = reach ? 0.26 : 0.22, kick = 0.1, zd0 = kick, zd1 = H - hdr;
      // the frame: end stiles, mullions, the sill and the header box
      for (let i = 0; i <= n; i++) { const a = x0 + i * (dw + 0.05); box('frame.mullion.' + i, fMat, a, a + 0.05, yf, yf + frameD, kick, H - hdr, 0.003, kF); }
      box('frame.sill', fMat, x0, x1, yf, yf + frameD, 0, kick, 0.003, kF);
      box('frame.head', fMat, x0, x1, yf, yf + frameD, H - hdr, H, 0.003, kF);
      header(x0 + 0.03, x1 - 0.03, yf, H - hdr, H);
      // the grille in the sill (a dark slot) at L0
      if (hi) box('grille', 'iron', x0 + 0.1, x1 - 0.1, yf - 0.004, yf, 0.025, kick - 0.025, 0.001, kDark);
      else box('grille', 'iron', x0 + 0.1, x1 - 0.1, yf - 0.004, yf, 0.025, kick - 0.025, 0, kDark, sharp);
      // the room: floor, back, sides and ceiling, open toward the doors
      const yb0 = yf + frameD, yb1 = D / 2;
      box('frame.floor', fMat, x0, x1, yb0, yb1, 0, kick, 0, kIn, sharp);
      box('frame.back', fMat, x0, x1, yb1 - 0.03, yb1, kick, H, 0, kIn, sharp);
      box('frame.top', fMat, x0, x1, yb0, yb1 - 0.03, H - 0.05, H, 0, kIn, sharp);
      for (const [a, b, j] of [[x0, x0 + 0.03, 0], [x1 - 0.03, x1, 1]]) box('frame.side.' + j, fMat, a, b, yb0, yb1 - 0.03, kick, H - 0.05, 0, kIn, sharp);
      // doors and the shelves behind each
      for (let i = 0; i < n; i++) {
        const a0 = x0 + 0.05 + i * (dw + 0.05), a1 = a0 + dw;
        // (each door laps 2 cm over the frame round it, as a real one does, and seals on it)
        door('door.' + i, a0 - 0.02, a1 + 0.02, yf, zd0 - 0.02, zd1 + 0.02, i % 2 === 1);
        // (the bay's shelves span between dividers behind the mullions, or the room's sides)
        const bx0 = i === 0 ? x0 + 0.03 : a0 - 0.015, bx1 = i === n - 1 ? x1 - 0.03 : a1 + 0.015;
        if (i > 0) box('frame.divider.' + i, fMat, a0 - 0.035, a0 - 0.015, yb0 + 0.02, yb1 - 0.03, kick, H - 0.05, 0, kIn, sharp);
        bayShelves('b' + i, bx0, bx1, yb0 + 0.02, yb1 - 0.03, kick, H - 0.05 - 0.04, 5, reach);
        // light strips down the mullions' inner faces (L0)
        if (hi && reach && i > 0) box('frame.light.' + i, 'screen', a0 - 0.035, a0 - 0.015, yb0, yb0 + 0.006, kick + 0.05, H - hdr - 0.05, 0, lin(0xf4f8ff), sharp);
      }
      probes.push({ name: 'height', x: x0 + 0.025, y: yf + 0.04, range: reach ? [2.05, 2.3] : [1.9, 2.05] });
      return { shelves, probes, clearance: { front: 1.2, back: 0, side: 0 }, wall: false };
    }
    if (s.kind === 'multideck') {
      // ---- the open case: a tall back, end panels, a deck well, shelves, a canopy with its light
      const W = n * 1.25, x0 = -W / 2, x1 = W / 2, yf = -D / 2, deckZ = 0.45, canZ = H - 0.2;
      for (const [a, b, j] of [[x0 - 0.05, x0, 0], [x1, x1 + 0.05, 1]]) box('frame.end.' + j, fMat, a, b, yf, D / 2, 0, H, 0.004, kF);
      box('frame.back', fMat, x0, x1, D / 2 - 0.08, D / 2, 0, H, 0, kF, sharp);
      box('frame.base', fMat, x0, x1, yf + 0.06, D / 2 - 0.08, 0, deckZ - 0.04, 0, kF, sharp);
      box('frame.kick', fMat, x0, x1, yf + 0.04, yf + 0.06, 0, deckZ - 0.12, 0.002, kF);
      box('grille', 'iron', x0 + 0.05, x1 - 0.05, yf + 0.036, yf + 0.04, 0.03, deckZ - 0.16, 0, kDark, sharp);
      // the deck well: a front wall up to the bumper, the deck in it
      box('frame.front', fMat, x0, x1, yf, yf + 0.04, deckZ - 0.12, deckZ + 0.12, 0.003, kF);
      box('bumper', 'stainless', x0, x1, yf - 0.03, yf, deckZ + 0.02, deckZ + 0.1, 0.006, kSteel);
      box('frame.deck', fMat, x0, x1, yf + 0.04, D / 2 - 0.08, deckZ - 0.04, deckZ, 0, kIn, sharp);
      // the canopy, its light, and the night blind's roll
      box('canopy', fMat, x0, x1, yf + 0.25, D / 2 - 0.08, canZ, H, 0.004, kF);
      header(x0 + 0.05, x1 - 0.05, yf + 0.25, canZ, H);
      if (hi) box('canopy.light', 'screen', x0 + 0.05, x1 - 0.05, yf + 0.27, yf + 0.31, canZ - 0.008, canZ, 0, lin(0xf4f8ff), sharp);
      if (s.blind === 'night-blind') m.as('blind', 'aluminum', () => K.revolve(m, [x0 + 0.01, yf + 0.27, canZ - 0.025], [1, 0, 0], Array.from({ length: Math.ceil((W - 0.02) / 0.6) + 1 }, (_, i) => [((W - 0.02) * i) / Math.ceil((W - 0.02) / 0.6), 0.024]), hi ? 12 : 8, kSteel), { joint: true });
      // stock in the well, then shelves stepping back up the back
      for (let i = 0; i < n; i++) {
        const bx0 = x0 + i * 1.25 + 0.004, bx1 = bx0 + 1.25 - 0.008;
        st.stock('goods.well.' + i, bx0 + 0.006, bx1 - 0.006, yf + 0.046, D / 2 - 0.086, deckZ, 0.2, -1, s.goods);
        const sd = 0.42;
        bayShelves('b' + i, bx0, bx1, D / 2 - 0.08 - sd, D / 2 - 0.08, deckZ, canZ - 0.05, 4, true, 1);
      }
      probes.push({ name: 'height', x: x0 - 0.025, y: 0, range: [1.85, 2.1] });
      return { shelves, probes, clearance: { front: 1.2, back: 0, side: 0 } };
    }
    // ---- the chest freezer: an island well, glass lids sliding in two tracks, a bumper all round
    const W = 1.5 + (H - 0.82) * 10, x0 = -W / 2, x1 = W / 2, wall = 0.08, zIn = H - 0.34; // (the well's floor: stock is piled near the lids)
    box('frame.body.0', fMat, x0, x1, -D / 2, -D / 2 + wall, 0.1, H, 0.004, kF);
    box('frame.body.1', fMat, x0, x1, D / 2 - wall, D / 2, 0.1, H, 0.004, kF);
    for (const [a, b, j] of [[x0, x0 + wall, 0], [x1 - wall, x1, 1]]) box('frame.end.' + j, fMat, a, b, -D / 2 + wall, D / 2 - wall, 0.1, H, 0.004, kF);
    box('frame.floor', fMat, x0 + wall, x1 - wall, -D / 2 + wall, D / 2 - wall, 0.1, zIn, 0, kIn, sharp);
    box('frame.plinth', fMat, x0 + 0.04, x1 - 0.04, -D / 2 + 0.04, D / 2 - 0.04, 0, 0.1, 0, kDark, sharp);
    if (hi) box('grille', 'iron', x0 + 0.1, x1 - 0.1, -D / 2 + 0.036, -D / 2 + 0.04, 0.02, 0.08, 0, kDark, sharp);
    else box('grille', 'iron', x0 + 0.1, x1 - 0.1, -D / 2 + 0.036, -D / 2 + 0.04, 0.02, 0.08, 0, kDark, sharp);
    for (const [y0, y1, j] of [[-D / 2 - 0.025, -D / 2, 0], [D / 2, D / 2 + 0.025, 1]]) box('bumper.' + j, 'stainless', x0, x1, y0, y1, H - 0.18, H - 0.1, 0.006, kSteel);
    // the lids: a pane in each of two tracks, overlapping in the middle; the upper track rides on
    // rails along the walls' outer edges
    const lw = (W - 2 * wall) / 2 + 0.03, xm = 0;
    for (const [y0, y1, j] of [[-D / 2 + 0.01, -D / 2 + 0.035, 0], [D / 2 - 0.035, D / 2 - 0.01, 1]]) box('lid.rail.' + j, 'stainless', x0 + 0.01, x1 - 0.01, y0, y1, H, H + 0.01, 0.002, kSteel);
    for (const [a, b, tr] of [[x0 + wall - 0.02, xm + 0.03, 0], [xm - 0.03, x1 - wall + 0.02, 1]]) {
      const z = H + tr * 0.01, yy = tr ? D / 2 - 0.01 : D / 2 - 0.05;
      box('lid.' + tr, 'glass', a, b, -yy, yy, z, z + 0.008, 0, kGlass, sharp);
      const fa = tr ? b - 0.03 : a;
      box('lid.frame.' + tr, fMat, fa, fa + 0.03, -yy, yy, z + 0.008, z + 0.02, 0.002, kF);
    }
    // two layers of frozen stock in the well
    st.flat('goods.well', x0 + wall, x1 - wall, -D / 2 + wall, D / 2 - wall, zIn, H - 0.03 - zIn, 'frozen');
    probes.push({ name: 'height', x: x0 + 0.02, y: 0, range: [0.82, 0.92] });
    return { shelves: [{ rect: [x0 + wall + 0.03, -D / 2 + wall + 0.03, x1 - wall - 0.03, D / 2 - wall - 0.03], z: zIn }], probes, clearance: { front: 1.0, back: 1.0, side: 0 } };
  }
})();
