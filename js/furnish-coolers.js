// Refrigerated cases for the furniture catalog (FURNITURE_GUIDE.md section 14.1, family 3): the
// reach-in door wall (a konbini's drink wall: glass doors in a frame, a lit header, the stocked
// shelves of the cold room behind), the open multideck (a canopy with its light, shelves on a tall
// back, a deck well behind a bumper, a night blind), the chest freezer (an island well under
// sliding glass lids), the upright cooler (a free-standing cabinet of one or two glass doors) and
// the walk-in front (a run of glass doors with the walk-in's insulated box behind them, stocked
// shelves or kegs behind each door, a clerk door in the box's side or back).
// Stock from the shelving's stocker (F.stocker), so a cooler's milk is a shelf's milk. Front toward
// -y. Loads after js/furnish-shelving.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, rbox, tube } = K;
  const FRAME = { black: 0x222224, stainless: 0xd8dadc, white: 0xeceae6 };
  const pick = F.pick;
  const units = (s) => Math.max(s.kind === 'dipping' ? 2 : 1, Math.min({ 'reach-in': 6, upright: 2, multideck: 3, chest: 1, 'walkin-front': 10, dipping: 4 }[s.kind] || 1, Math.floor(s.units)));
  // stocked levels (for the budget)
  const levels = (s) => (s.kind === 'chest' ? 2 : s.kind === 'dipping' ? 2 + units(s) : units(s) * (s.kind === 'multideck' ? 5 : 5));
  const DOOR_KINDS = ['reach-in', 'upright', 'walkin-front'];

  F.family({
    id: 'cooler', name: 'Refrigerated cases', kind: 'cooler',
    budget: (s) => ({ l0: 4000 + 2000 * levels(s), l1: 400 + 70 * levels(s) }),
    slots: {
      kind: ['reach-in', 'multideck', 'chest', 'upright', 'walkin-front', 'dipping'],
      frame: ['black', 'stainless', 'white'],
      handle: ['bar', 'recessed'],
      header: ['lit', 'plain'],
      goods: ['drinks', 'cans', 'dairy', 'frozen', 'prepared', 'kegs'],
      blind: ['none', 'night-blind'],
      clerk: ['side', 'back'],
    },
    dims: {
      units: (s) => ({ 'reach-in': [2, 6.99], upright: [1, 2.99], multideck: [1, 3.99], chest: [1, 1], 'walkin-front': [3, 10.99], dipping: [2, 4.99] })[s.kind],
      height: (s) => ({ 'reach-in': [2.05, 2.3], upright: [1.9, 2.05], multideck: [1.85, 2.1], chest: [0.82, 0.9], 'walkin-front': [2.5, 2.75], dipping: [1.2, 1.35] })[s.kind],
      depth: (s) => ({ 'reach-in': [0.75, 0.95], upright: [0.6, 0.72], multideck: [0.8, 0.95], chest: [0.85, 1.0], 'walkin-front': [2.4, 3.7], dipping: [0.7, 0.85] })[s.kind],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      const doors = DOOR_KINDS.includes(s.kind);
      if (def('handle') && !doors && s.handle !== 'bar') out.push('only doors have handles (bar as a placeholder)');
      if (def('header') && (s.kind === 'chest' || s.kind === 'dipping') && s.header !== 'plain') out.push('a chest freezer or a dipping cabinet has no header');
      if (def('frame') && s.kind === 'dipping' && s.frame === 'black') out.push('a dipping cabinet is white or stainless');
      if (def('goods')) {
        if ((s.kind === 'chest' || s.kind === 'dipping') && s.goods !== 'frozen') out.push('a chest freezer or a dipping cabinet holds frozen goods');
        if (s.goods === 'frozen' && s.kind === 'multideck') out.push('frozen goods need doors or lids');
        if (s.goods === 'kegs' && s.kind !== 'walkin-front') out.push('kegs stand in a walk-in');
        if (s.goods === 'prepared' && s.kind === 'walkin-front') out.push('a walk-in holds drinks, dairy, frozen goods or kegs');
      }
      if (def('clerk') && s.kind !== 'walkin-front' && s.clerk !== 'side') out.push('only a walk-in has a clerk door (side as a placeholder)');
      if (def('blind') && s.kind !== 'multideck' && s.blind !== 'none') out.push('a night blind is for an open case');
      return out;
    },
    styles: {
      konbini: { kind: ['reach-in', 'multideck', 'chest', 'walkin-front'], frame: ['black', 'white'], goods: ['drinks', 'cans', 'dairy', 'prepared', 'frozen'], header: ['lit'] },
      grocery: { kind: ['multideck', 'reach-in', 'chest', 'walkin-front'], frame: ['black', 'stainless', 'white'], goods: ['dairy', 'frozen', 'drinks'] },
      cafe: { kind: ['upright', 'multideck'], frame: ['black', 'stainless'], goods: ['drinks', 'prepared'], header: ['lit', 'plain'] },
      liquor: { kind: ['reach-in', 'upright', 'walkin-front'], frame: ['black', 'stainless'], goods: ['drinks', 'cans'], header: ['lit'] },
      taproom: { kind: ['walkin-front'], frame: ['black', 'stainless'], goods: ['kegs', 'cans'], header: ['lit', 'plain'] },
      icecream: { kind: ['dipping'], frame: ['white', 'stainless'], goods: ['frozen'], header: ['plain'], blind: ['none'] },
    },
    palette(s, r) {
      return { frame: FRAME[s.frame], inside: s.frame === 'black' ? 0x2a2a2c : 0xe8e8e4, header: pick([0xc82a2a, 0x2a5ab0, 0x2a8a4a, 0xf0f0ec, 0x1e1e20], r), stock: Math.floor(r() * 1e9), panel: pick([0xf0f0ec, 0xe8e6e0, 0xd8dadc], r) };
    },
    details(s) {
      const doors = DOOR_KINDS.includes(s.kind), wf = s.kind === 'walkin-front';
      if (s.kind === 'dipping') return ['frame', 'glass', 'tub', 'goods', 'rail', 'grille'];
      if (wf) return ['frame', 'door', 'door.0.glass', 'handle', 'shelf', s.header === 'lit' && 'header', 'grille', 'goods', 'box', 'clerk', 'clerk.handle', 'clerk.hinge', 'clerk.kick'];
      return ['frame', doors && 'door', doors && 'door.0.glass', doors && 'handle', s.kind !== 'chest' && 'shelf', s.header === 'lit' && 'header', s.kind === 'multideck' && 'canopy', s.kind === 'multideck' && 'bumper',
        s.kind === 'chest' && 'lid', s.kind === 'chest' && 'skirt', 'grille', s.blind === 'night-blind' && 'blind', 'goods'];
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
      box(name + '.glass', 'glass.case', x0 + fw, x1 - fw, yb - t / 2 - 0.004, yb - t / 2 + 0.004, z0 + 0.09, z1 - fw, 0, kGlass, sharp);
      handle(hingeLeft ? x1 - fw / 2 : x0 + fw / 2, yb - t, z0, z1);
    }
    // a lit or plain header: a sign box across the front
    function header(x0, x1, yf, z0, z1) {
      if (s.header === 'lit') box('header', 'screen', x0, x1, yf - 0.012, yf, z0 + 0.02, z1 - 0.02, 0, lin(s.colors.header), sharp);
      if (hi && s.header === 'lit') F.headSay(m, s.goods, s.colors.stock, x0, x1, z0 + 0.02, z1 - 0.02, yf - 0.012, -1, s.colors.header, 'screen');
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
    if (s.kind === 'dipping') return dipping(s, lod, m, { box, kF, fMat, kIn, kDark, kSteel, kGlass, sharp, shelves, probes });
    if (s.kind === 'walkin-front') return walkinFront(s, lod, m, { box, st, door, header, bayShelves, kF, fMat, kIn, kDark, kSteel, sharp, shelves, probes });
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
    box('grille', 'iron', x0 + 0.1, x1 - 0.1, -D / 2 + 0.036, -D / 2 + 0.04, 0.02, 0.08, 0, kDark, sharp);
    for (const [y0, y1, j] of [[-D / 2 - 0.025, -D / 2, 0], [D / 2, D / 2 + 0.025, 1]]) box('bumper.' + j, 'stainless', x0, x1, y0, y1, H - 0.18, H - 0.1, 0.006, kSteel);
    // its long sides, both seen (an island): a printed skirt, FROZEN on it between snowflakes over a drift of snow; the vents
    // along its foot, steel angles up its corners, prices along its rim. In the well: the dividers, a thermometer at one end
    const kSk = lin([0x1f4f9a, 0x1e7a9a, 0xb82a30, 0x1e2e5a][(s.colors.stock >>> 3) % 4]), T = F.kitTools(m, hi), zs0 = 0.135, zs1 = H - 0.195, xs = W / 2 - 0.055;
    for (const e of [-1, 1]) box('skirt.' + (e > 0 ? 1 : 0), 'gloss', -xs, xs, e < 0 ? -D / 2 - 0.008 : D / 2 - 0.001, e < 0 ? -D / 2 + 0.001 : D / 2 + 0.008, zs0, zs1, 0.003, kSk);
    function chestTrim() {
      if (!hi) return;
      const wh = lin(0xf4f8fc), ice = lin(0xbfe0f2), hs = zs1 - zs0;
      for (const e of [-1, 1]) {
        const j = e > 0 ? 1 : 0, u = [-e, 0, 0], w = [0, e, 0], v = [0, 0, 1], fy = e * (D / 2 + 0.008), at = (a, z, o = 0) => [-e * a, fy + e * o, z], nm = 'skirt.' + j;
        const nd = 6, dw = (2 * xs - 0.012) / nd; for (let i = 0; i < nd; i++) { const a0 = -xs + 0.006 + i * dw, hh = hs * [0.13, 0.2, 0.11, 0.17, 0.12, 0.19][(i + (s.colors.stock >>> 5)) % 6], arc = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((t) => [a0 + dw * t, 0.03 + hh * Math.pow(Math.sin(Math.PI * t), 0.8)]); m.as(nm + '.snow', 'gloss', () => F.slab(m, { o: at(0, zs0 + 0.004), u, v, w }, [[a0, 0], [a0 + dw, 0]].concat(arc.reverse()), -0.0006, 0.0034, 0, wh, { nE: 1, nT: 1 }), { joint: true, sharp: true }); }
        F.flatWords(m, nm + '.word', 'gloss', 'FROZEN', { o: at(0, zs0 + hs * 0.6), u, v, w }, hs * 0.4, wh, { mid: true, wide: W * 0.5 });
        const flake = (a, z, r, full) => m.as(nm + '.flake', 'gloss', () => { const bar = (p, q, t, o) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), n = [(-d[1] / l) * t, (d[0] / l) * t], c = [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]].map(([g, h]) => at(a + g, z + h, o)); m.quad(...c, w, full ? wh : ice); };
          for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3 + Math.PI / 6, D9 = (l, g = 0, f = 0) => [Math.cos(t) * l + Math.cos(t + g) * f, Math.sin(t) * l + Math.sin(t + g) * f]; bar(D9(r * 0.06), D9(r), r * 0.055, 0.0012 + i * 0.00005); if (full) for (const [l, f] of [[0.46, 0.34], [0.72, 0.22]]) for (const g of [-0.9, 0.9]) bar(D9(r * l), D9(r * l, g, r * f), r * 0.045, 0.0016 + (g > 0 ? 0.0001 : 0)); } }, { solid: false, joint: true, sharp: true });
        for (const q of [-1, 1]) { flake(q * W * 0.355, zs0 + hs * 0.62, hs * 0.25, true); flake(q * (W * 0.355 + hs * 0.3), zs0 + hs * 0.82, hs * 0.075, false); flake(q * (W * 0.355 - hs * 0.28), zs0 + hs * 0.36, hs * 0.06, false); }
        // (vents: a bay of three blades at a time)
        const ng = Math.max(3, Math.round((W - 0.2) / 0.5)), gw = (W - 0.2) / ng, gy = e * (D / 2 - 0.04), g0 = j ? -0.001 : -0.0035; for (let i = 0; i < ng; i++) for (let q = 0; q < 3; q++) box(j ? 'grille.back' : 'grille', 'iron', x0 + 0.1 + i * gw + 0.015, x0 + 0.1 + (i + 1) * gw - 0.015, Math.min(gy + g0, gy + e * 0.011), Math.max(gy + g0, gy + e * 0.011), 0.027 + q * 0.018, 0.036 + q * 0.018, 0, lin(0x5a5e62), sharp);
        for (const q of [-1, 1]) box('frame.angle', 'stainless', q < 0 ? x0 - 0.003 : x1 - 0.042, q < 0 ? x0 + 0.042 : x1 + 0.003, e < 0 ? -D / 2 - 0.003 : D / 2 - 0.0005, e < 0 ? -D / 2 + 0.0005 : D / 2 + 0.003, 0.11, H - 0.19, 0, kSteel, sharp);
        // (prices along the rim)
        const nt = 5; for (let i = 0; i < nt; i++) { const a = (i - (nt - 1) / 2) * (W / nt), o = { o: [-e * a, e * (D / 2 + 0.003), H - 0.05], u, v, w }; m.as('price.' + j, 'paper', () => F.slab(m, o, [[-0.034, -0.021], [0.034, -0.021], [0.034, 0.021], [-0.034, 0.021]], -0.0036, 0, 0, lin(i % 2 ? 0xf6d23a : 0xf8f6ee), { nE: 1, nT: 1 }), { joint: true, sharp: true }); F.flatWords(m, 'price.' + j, 'gloss', F.JP ? ['298', '398', '178', '450', '248'][i] : ['3.99', '5.49', '2.79', '6.25', '4.19'][i], o, 0.022, lin(0xb82a30), { mid: true, wide: 0.056 }); }
      }
      for (const i of [1, 2]) { const x = x0 + wall + ((W - 2 * wall) * i) / 3, n = 5, yb = D / 2 - wall; T.rod('divider.' + i, 'chrome', [x, -yb - 0.004, H - 0.05], [x, yb + 0.004, H - 0.05], 0.004, kSteel, { n: 6 }); for (let q = 0; q < n; q++) { const y = -yb + (2 * yb * (q + 0.5)) / n; T.rod('divider.' + i, 'chrome', [x, y, zIn - 0.002], [x, y, H - 0.049], 0.0028, kSteel, { n: 4 }); } }
      const tx = x1 - wall, tz = H - 0.055; T.lathe('dial', 'chrome', [tx + 0.0005, 0, tz], [-1, 0, 0], [[0, 0.03], [0.008, 0.03], [0.0095, 0.027], [0.0095, 0.026]], 16, kSteel); T.lathe('dial', 'paper', [tx + 0.0005, 0, tz], [-1, 0, 0], [[0.0002, 0.027], [0.008, 0.027]], 16, wh); T.rod('dial', 'gloss', [tx - 0.0082, 0.004, tz - 0.004], [tx - 0.0082, -0.016, tz + 0.012], 0.0014, lin(0xb82a30), { n: 4 });
    }
    // the lids: a pane in each of two tracks, overlapping in the middle; the upper track rides on
    // rails along the walls' outer edges
    const lw = (W - 2 * wall) / 2 + 0.03, xm = 0;
    for (const [y0, y1, j] of [[-D / 2 + 0.01, -D / 2 + 0.035, 0], [D / 2 - 0.035, D / 2 - 0.01, 1]]) box('lid.rail.' + j, 'stainless', x0 + 0.01, x1 - 0.01, y0, y1, H, H + 0.01, 0.002, kSteel);
    for (const [a, b, tr] of [[x0 + wall - 0.02, xm + 0.03, 0], [xm - 0.03, x1 - wall + 0.02, 1]]) {
      const z = H + tr * 0.01, yy = tr ? D / 2 - 0.01 : D / 2 - 0.05;
      box('lid.' + tr, 'glass.case', a, b, -yy, yy, z, z + 0.008, 0, kGlass, sharp);
      const fa = tr ? b - 0.03 : a;
      box('lid.frame.' + tr, fMat, fa, fa + 0.03, -yy, yy, z + 0.008, z + 0.02, 0.002, kF);
      if (hi) for (const e of [-1, 1]) { const y = e * yy * 0.55; T.lathe('lid.pull.' + tr, 'chrome', [fa + 0.015, y, z + 0.0195], [0, 0, 1], [[0, 0.007], [0.006, 0.005]], 8, kSteel); if (e > 0) T.rod('lid.pull.' + tr, 'chrome', [fa + 0.015, -y - 0.012, z + 0.029], [fa + 0.015, y + 0.012, z + 0.029], 0.0055, kSteel, { n: 8 }); }
    }
    // two layers of frozen stock in the well
    // (in three bays, a wire divider between each and the next)
    const bay = (W - 2 * wall) / 3; for (let i = 0; i < 3; i++) st.flat('goods.well', x0 + wall + i * bay + (i ? 0.012 : 0), x0 + wall + (i + 1) * bay - (i < 2 ? 0.012 : 0), -D / 2 + wall, D / 2 - wall, zIn, H - 0.03 - zIn, 'frozen');
    chestTrim();
    probes.push({ name: 'height', x: x0 + 0.02, y: 0, range: [0.82, 0.92] });
    return { shelves: [{ rect: [x0 + wall + 0.03, -D / 2 + wall + 0.03, x1 - wall - 0.03, D / 2 - wall - 0.03], z: zIn }], probes, clearance: { front: 1.0, back: 1.0, side: 0 } };
  }
  // ---- the ice cream dipping cabinet: a white or stainless body on a dark plinth, the well of round
  // tubs in two rows (each its flavor's color, scooped down a little), the curved glass over the
  // customers' side (bent panes from the front's top edge up and back to the top rail, glass ends),
  // the staff's open side behind with its rail. Front (the glass) toward -y, the staff at +y.
  function dipping(s, lod, m, c) {
    const { box, kF, fMat, kDark, kSteel, kGlass, sharp, shelves, probes } = c;
    const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi);
    const n = units(s), W = 0.4 + 0.4 * n, H = s.height, D = s.depth, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const wall = 0.06, kick = 0.1, zTop = 0.86, zIn = zTop - 0.22, rT = 0.105, R = F.rng(s.colors.stock | 0);
    // the plinth, the body's walls round the well, the well's floor
    box('frame.plinth', fMat, x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.04, 0, kick, 0, kDark, sharp);
    box('grille', 'iron', x0 + 0.1, x1 - 0.1, yf + 0.036, yf + 0.04, 0.02, kick - 0.02, 0, kDark, sharp);
    box('frame.front', fMat, x0, x1, yf, yf + wall, kick, zTop, N(0.006, 0), kF);
    box('frame.back', fMat, x0, x1, yb - wall, yb, kick, zTop, N(0.006, 0), kF);
    for (const [a, b, j] of [[x0, x0 + wall, 0], [x1 - wall, x1, 1]]) box('frame.end.' + j, fMat, a, b, yf + wall, yb - wall, kick, zTop, N(0.006, 0), kF);
    box('frame.floor', fMat, x0 + wall, x1 - wall, yf + wall, yb - wall, kick, zIn, 0, lin(0xd8dadc), sharp);
    if (hi) { // (the front dressed: a frame, cones either side of its name, the flavors on cards along the rail)
      const kR = lin(0xc83a5a), kC = lin(0xd8a058), fy = yf, put = (n, mat, a, b, e, f, k) => box(n, mat, a, b, fy - 0.0036, fy + 0.0005, e, f, 0, k, sharp); F.rim((u, v, e, f) => put('front.line', 'gloss', u, v, e, f, kR), x0 + 0.06, x1 - 0.06, kick + 0.06, zTop - 0.05, 0.012);
      F.words(m, 'front.text', 'gloss', 'ICE CREAM', 0, 0.47, 0.15, fy - 0.0042, fy + 0.0004, kR, { wide: W - 0.66 }); F.words(m, 'front.text', 'gloss', 'SCOOPED TO ORDER', 0, 0.37, 0.05, fy - 0.0042, fy + 0.0004, lin(0x5a4a44), { wide: W - 0.7 });
      const oct = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return [0.52 * Math.cos(a), 0.42 + 0.46 * Math.sin(a)]; }).filter((p) => p[1] > 0.1), CONE = [[[[-0.46, 0.04], [0, -1], [0.46, 0.04]], 1], [[...oct, [-0.5, 0.0405], [0.5, 0.0405]].sort((a, b) => Math.atan2(a[1] - 0.4, a[0]) - Math.atan2(b[1] - 0.4, b[0])), 0]];
      for (const g of [-1, 1]) F.motif(m, 'front.cone', 'gloss', { o: [g * (W / 2 - 0.2), fy, 0.48], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, CONE, 0.15, lin(g < 0 ? 0xf0a8bc : 0x8a5a3a), kC);
    }
    // the tubs: two rows across the well, a flavor each
    const nc = Math.max(2, Math.floor((W - 2 * wall) / (2 * rT + 0.02))), pc = (W - 2 * wall) / nc, rows = [yf + wall + 0.02 + rT, yb - wall - 0.02 - rT];
    const FLAVOR = [0xf4ecd0, 0x5a3420, 0xf0b8c4, 0xb8e0b0, 0xf4e080, 0xe8d8b0, 0x8a3a5a, 0xd88a40];
    rows.forEach((y, j) => {
      for (let i = 0; i < nc; i++) {
        const x = x0 + wall + pc * (i + 0.5), nm = j + '.' + i, ht = zTop - 0.03 - zIn;
        T.lathe('tub.' + nm, 'carton', [x, y, zIn], [0, 0, 1], [[0, rT - 0.006], [ht, rT]], N(16, 6), lin(0xf2f0ea));
        if (hi) T.lathe('goods.' + nm, 'food', [x, y, zIn + ht - 0.002], [0, 0, 1], [[0, rT - 0.006], [0.012, rT * 0.8], [0.02, rT * 0.35], [0.024, 0.01]], 14, lin(FLAVOR[Math.floor(R() * FLAVOR.length)]));
      }
      shelves.push({ rect: [x0 + wall + 0.02, y - rT, x1 - wall - 0.02, y + rT], z: zIn });
    });
    // the curved glass: bent panes from the front's top edge up and back to the top rail
    const yR = yf + Math.min(0.4, D * 0.5), arc = [];
    const nA = N(6, 3);
    for (let k = 0; k <= nA; k++) { const t = (k / nA) * (Math.PI / 2); arc.push([yf + 0.01 + (yR - yf - 0.01) * (1 - Math.cos(t)), zTop + (H - 0.03 - zTop) * Math.sin(t)]); }
    for (let k = 0; k < nA; k++) T.tslab('glass.' + k, 'glass.case', x0 + 0.012, x1 - 0.012, [0, arc[k][0], arc[k][1]], [0, arc[k + 1][0], arc[k + 1][1]], 0.006, kGlass, { sharp: true, solid: false });
    // (the glass ends: the arc's outline down to the body's top)
    for (const [xa, j] of [[x0 + 0.004, 0], [x1 - 0.016, 1]]) T.prism('glass.end.' + j, 'glass.case', [[yf + 0.004, zTop - 0.003], ...arc.slice(1).map(([y, z]) => [y, z]), [yR, zTop - 0.003]].reverse().filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.004).reverse(), xa, xa + 0.012, 0, kGlass, { axis: 'x', as: { sharp: true, solid: false } });
    // the top rail over the glass's back edge, on posts at the ends; the staff's rail along the back
    box('rail.top', 'stainless', x0, x1, yR - 0.03, yR + 0.05, H - 0.03, H, N(0.004, 0), kSteel);
    for (const [xa, j] of [[x0, 0], [x1 - 0.025, 1]]) box('rail.post.' + j, 'stainless', xa, xa + 0.025, yR - 0.03, yR + 0.05, zTop, H - 0.03, N(0.003, 0), kSteel);
    box('rail.back', 'stainless', x0, x1, yb - wall, yb + 0.01, zTop, zTop + 0.025, N(0.004, 0), kSteel);
    probes.push({ name: 'height', x: (x0 + x1) / 2, y: yR + 0.01, range: [1.2, 1.35] });
    return { shelves, probes, clearance: { front: 1.0, back: 0.9, side: 0 } };
  }
  // ---- the walk-in front: the customer face of a walk-in cooler. A run of glass doors (0.76 m) in a
  // frame with its header, stocked shelves (or kegs on racks) behind each door, and the walk-in's
  // insulated box behind the door line: side panels the full depth, the back, the roof, a fascia
  // over the frame, a raised floor inside, a clerk door in the right side or the back. Front toward
  // -y, the box to y = depth / 2.
  function walkinFront(s, lod, m, c) {
    const { box, door, header, bayShelves, kF, fMat, kIn, kDark, sharp, shelves, probes } = c;
    const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi);
    const n = units(s), H = s.height, D = s.depth, dw = 0.76, mw = 0.05, W = n * dw + (n + 1) * mw, x0 = -W / 2, x1 = W / 2, pt = 0.1;
    const yf = -D / 2, yb = D / 2, frameD = 0.08, kick = 0.1, zd1 = 2.12, hdr = 0.26, zf = zd1 + hdr, kP = lin(s.colors.panel), kS = lin(0xd8dadc);
    // the frame: end stiles and mullions, the sill, the head with its header
    for (let i = 0; i <= n; i++) { const a = x0 + i * (dw + mw); box('frame.mullion.' + i, fMat, a, a + mw, yf, yf + frameD, kick, zd1, 0.003, kF); }
    box('frame.sill', fMat, x0, x1, yf, yf + frameD, 0, kick, 0.003, kF);
    box('frame.head', fMat, x0, x1, yf, yf + frameD, zd1, zf, 0.003, kF);
    header(x0 + 0.03, x1 - 0.03, yf, zd1, zf);
    box('grille', 'iron', x0 + 0.1, x1 - 0.1, yf - 0.004, yf, 0.025, kick - 0.025, N(0.001, 0), kDark, hi ? {} : sharp);
    // the box: its panels round the room, the fascia over the frame, the floor inside at the sill
    box('box.side.0', 'gloss', x0 - pt, x0, yf, yb, 0, H, N(0.006, 0), kP);
    box('box.side.1', 'gloss', x1, x1 + pt, yf, yb, 0, H, N(0.006, 0), kP);
    box('box.back', 'gloss', x0, x1, yb - pt, yb, 0, H, N(0.006, 0), kP);
    box('box.top', 'gloss', x0, x1, yf, yb - pt, H - pt, H, N(0.006, 0), kP);
    box('box.fascia', 'gloss', x0, x1, yf, yf + pt, zf, H - pt, N(0.004, 0), kP);
    const yb0 = yf + frameD, rackD = 0.9, yR = yb0 + 0.02 + rackD;
    box('box.floor', fMat, x0, x1, yb0, yb - pt, 0, kick, 0, kIn, sharp);
    // the doors, the racks behind them (a side panel at each mullion), stocked
    const kegs = s.goods === 'kegs';
    for (let i = 0; i < n; i++) {
      const a0 = x0 + mw + i * (dw + mw), a1 = a0 + dw;
      door('door.' + i, a0 - 0.02, a1 + 0.02, yf, kick - 0.02, zd1 + 0.02, i % 2 === 1);
      const bx0 = i === 0 ? x0 : a0 - 0.015, bx1 = i === n - 1 ? x1 : a1 + 0.015;
      if (i > 0) box('frame.divider.' + i, fMat, a0 - 0.035, a0 - 0.015, yb0 + 0.02, yR, kick, zd1, 0, kIn, sharp);
      if (hi && i > 0) box('frame.light.' + i, 'screen', a0 - 0.035, a0 - 0.015, yb0, yb0 + 0.006, kick + 0.05, zd1 - 0.05, 0, lin(0xf4f8ff), sharp);
      if (!kegs) { bayShelves('b' + i, bx0, bx1, yb0 + 0.02, yR, kick, zd1, 5, true); continue; }
      // kegs: half barrels on the floor and on the first rack shelf, sixtels on the second
      const lv = [kick, kick + 0.66, kick + 1.32];
      lv.forEach((z, k) => {
        if (k > 0) box('shelf.b' + i + '.' + k, fMat, bx0, bx1, yb0 + 0.02, yR, z - 0.03, z, N(0.002, 0), kIn);
        const r = k < 2 ? 0.2 : 0.12, h = 0.59, cols = Math.max(1, Math.floor((bx1 - bx0 - 0.01) / (2 * r + 0.01))), rows = 2;
        // (L1: one block round a level's kegs)
        if (!hi) { box('goods.b' + i + '.' + k, 'stainless', bx0 + (bx1 - bx0) / (2 * cols) - r, bx1 - (bx1 - bx0) / (2 * cols) + r, yb0 + 0.02 + rackD / 4 - r, yb0 + 0.02 + (rackD * 3) / 4 + r, z, z + h, 0, kS, sharp); shelves.push({ rect: [bx0 + 0.03, yb0 + 0.05, bx1 - 0.03, yR - 0.03], z }); return; }
        for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
          const cx = bx0 + ((bx1 - bx0) * (a + 0.5)) / cols, cy = yb0 + 0.02 + (rackD * (b + 0.5)) / rows;
          T.lathe('goods.b' + i + '.' + k, 'stainless', [cx, cy, z], [0, 0, 1], [[0, r * 0.93], [0.025, r * 0.97], [0.04, r * 0.9], [0.07, r * 0.98], [h / 2, r], [h - 0.07, r * 0.98], [h - 0.04, r * 0.9], [h - 0.025, r * 0.97], [h, r * 0.93]], N(20, 8), kS);
        }
        shelves.push({ rect: [bx0 + 0.03, yb0 + 0.05, bx1 - 0.03, yR - 0.03], z });
      });
    }
    // the clerk door: in the right side's aisle, or in the back near the right end
    const side = s.clerk !== 'back', xs = x1 + pt, uc = side ? (yR + yb - pt) / 2 : x1 - 0.75;
    const fb = (name, mat, u0, u1, v0, v1, z0, z1, r, k, o) => (side ? box(name, mat, xs + v0, xs + v1, u0, u1, z0, z1, r, k, o) : box(name, mat, u0, u1, yb + v0, yb + v1, z0, z1, r, k, o));
    const hd = 0.43, dh = 2.0;
    fb('clerk.frame.0', 'stainless', uc - hd - 0.05, uc - hd, 0, 0.004, 0, dh + 0.05, N(0.0015, 0), kS);
    fb('clerk.frame.1', 'stainless', uc + hd, uc + hd + 0.05, 0, 0.004, 0, dh + 0.05, N(0.0015, 0), kS);
    fb('clerk.frame.2', 'stainless', uc - hd, uc + hd, 0, 0.004, dh, dh + 0.05, N(0.0015, 0), kS);
    fb('clerk', 'gloss', uc - hd + 0.002, uc + hd - 0.002, 0, 0.045, 0.012, dh - 0.004, N(0.006, 0), kP);
    fb('clerk.kick', 'stainless', uc - hd + 0.02, uc + hd - 0.02, 0.045, 0.051, 0.03, 0.33, N(0.002, 0), kS);
    for (const z of [0.3, 1.0, 1.7]) fb('clerk.hinge', 'chrome', uc - hd - 0.04, uc - hd + 0.09, 0.045, 0.07, z, z + 0.14, N(0.006, 0), kS);
    // the panels' joints, the plate along their feet, the clerk door's hardware
    const seed = s.colors.seed | 0, zp = [0.9, 0, 0.42][seed % 3], OUT = [[1, 0, 0], [0, 1, 0], [-1, 0, 0]];
    const wall = (j) => ({ put: (n2, mt, u0, u1, v0, v1, z0, z1, r, k, o) => (j === 1 ? box(n2, mt, u0, u1, yb + v0, yb + v1, z0, z1, r, k, o) : j === 0 ? box(n2, mt, xs + v0, xs + v1, u0, u1, z0, z1, r, k, o) : box(n2, mt, x0 - pt - v1, x0 - pt - v0, u0, u1, z0, z1, r, k, o)), at: (u, v, z) => (j === 1 ? [u, yb + v, z] : j === 0 ? [xs + v, u, z] : [x0 - pt - v, u, z]), out: OUT[j] });
    const HG = [0.3, 1.0, 1.7].map((z) => [z, z + 0.14]), dg = [[uc - hd - 0.05, uc + hd + 0.05]];
    for (const j of [0, 1, 2]) { const mine = j === (side ? 0 : 1), u0 = j === 1 ? x0 - pt : yf, u1 = j === 1 ? xs : yb; F.coldwall(T, Object.assign(wall(j), { hi, name: 'box', u0, u1, H, k: kP, plate: zp, gaps: mine ? dg : [], rail: seed % 2 && zp !== 0.42 ? 1.0 : 0, corners: j === 1 ? [] : [yf + 0.012] })); }
    F.coldDoor(T, Object.assign(wall(side ? 0 : 1), { hi, name: 'clerk', a: uc - hd + 0.002, b: uc + hd - 0.002, v: 0.045, vf: 0.004, dh: dh - 0.003, k: kP, window: seed % 3 !== 1, hinges: HG, vh: 0.07, vk: 0.051 }));
    probes.push({ name: 'height', size: 'h', value: H, range: [2.5, 2.75] });
    return {
      shelves, probes, clearance: { front: 1.2, back: side ? 0 : 1.0, side: 0 },
      // the clerk door: on the box's right side (at: its center's y) or its back (at: its x), w wide
      clerk: { face: side ? 'right' : 'back', at: +uc.toFixed(3), w: 2 * hd },
      box: { x0: +(x0 - pt).toFixed(3), x1: +(x1 + pt).toFixed(3), y0: +yf.toFixed(3), y1: +yb.toFixed(3) },
    };
  }
})();
