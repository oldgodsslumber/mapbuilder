// Vending machines, ATMs and kiosks for the furniture catalog (FURNITURE_GUIDE.md 6.8, 6.9; section
// 14.1, family 9). Two families. `vending`: drinks (cans and bottles behind a lit display), snacks
// (spiral coils behind glass), coffee in cups, capsule toys (a bank of small domed machines), bagged
// ice, meal tickets (a button grid), change, detergent, and the period cigarette machine; each with
// its payment panel (coins, notes, a card pad) and its way out (a drop bay, a cup station, a ticket
// slot, a coin cup), and a can bin beside it or not. `kiosk`: the ATM through the wall (a fascia),
// in a lobby or at a drive-up, the copier with its coin box, the ticket and payment terminal, and the
// photo printer. Unnamed brands only: colors, never a name. Front toward -y. Loads after
// js/furnish-equipment.js (it borrows F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const BRAND = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0xf0eee8, 0x3a8a4a, 0x44484f, 0xe8742a, 0x6ab0d8, 0xb83a6a];
  const DRINK = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0xf0eee8, 0x3a8a4a, 0x2a2c30, 0xe8742a, 0x8a5ad8, 0x6ab0d8, 0xb83a6a];
  const SNACK = [0xe8c030, 0xc83a32, 0x2a5ab0, 0x3a8a4a, 0xe8742a, 0x8a4a2a, 0xf0eee8, 0x6a2a8a];
  const BANK = [0x1e3a6a, 0x2a6a4a, 0xb82a26, 0x3a3a3c, 0x0a5a8a, 0x8a1a3a];

  // ---- vending ------------------------------------------------------------------------------------
  const VK = {
    drinks: { w: [0.9, 1.1], d: [0.7, 0.85], h: [1.8, 1.86] },
    snacks: { w: [0.75, 0.95], d: [0.8, 0.9], h: [1.8, 1.86] },
    coffee: { w: [0.7, 0.85], d: [0.7, 0.8], h: [1.8, 1.86] },
    capsule: { w: [0.9, 1.4], d: [0.4, 0.5], h: [1.6, 1.9] },
    ice: { w: [0.9, 1.1], d: [0.75, 0.85], h: [1.9, 2.05] },
    ticket: { w: [0.6, 0.7], d: [0.45, 0.6], h: [1.65, 1.85] },
    change: { w: [0.4, 0.5], d: [0.35, 0.45], h: [1.3, 1.5] },
    detergent: { w: [0.5, 0.6], d: [0.4, 0.5], h: [1.4, 1.6] },
    cigarette: { w: [0.7, 0.9], d: [0.45, 0.55], h: [1.5, 1.7] },
  };
  F.family({
    id: 'vending', name: 'Vending machines', kind: 'vending',
    budget: (s) => ({ l0: ({ drinks: 14000, snacks: 16800, coffee: 6000, capsule: 14000, ice: 9000, ticket: 9800, change: 2500, detergent: 5700, cigarette: 9000 })[s.kind] + (s.bin === 'yes' ? 1200 : 0), l1: 400 + (s.kind === 'capsule' ? 300 : 0) + (s.bin === 'yes' ? 100 : 0) }),
    slots: {
      kind: Object.keys(VK),
      lit: ['yes', 'no'],
      pay: ['coins', 'notes', 'card'],
      bin: ['no', 'yes'],
    },
    dims: { w: (s) => VK[s.kind].w, d: (s) => VK[s.kind].d, h: (s) => VK[s.kind].h },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('bin') && def('kind') && s.bin === 'yes' && s.kind !== 'drinks') out.push('a can bin stands by a drinks machine');
      if (def('pay') && def('kind') && s.kind === 'capsule' && s.pay !== 'coins') out.push('a capsule machine takes coins');
      if (def('pay') && def('kind') && s.kind === 'change' && s.pay === 'coins') out.push('a change machine takes notes');
      if (def('lit') && def('kind') && (s.kind === 'change' || s.kind === 'capsule') && s.lit === 'yes') out.push('a change or capsule machine is not lit');
      return out;
    },
    styles: {
      street: { kind: ['drinks'], lit: ['yes'], pay: ['coins', 'notes', 'card'], bin: ['yes', 'no'] },
      office: { kind: ['snacks', 'drinks', 'coffee'], pay: ['notes', 'card'], bin: ['no'] },
      gacha: { kind: ['capsule'], lit: ['no'], pay: ['coins'], bin: ['no'] },
      shokken: { kind: ['ticket'], pay: ['notes', 'coins', 'card'], bin: ['no'] },
      laundry: { kind: ['change', 'detergent'], lit: ['no'], pay: ['notes', 'coins'], bin: ['no'] },
      motel: { kind: ['ice', 'drinks', 'snacks'], lit: ['yes'], pay: ['coins', 'notes'], bin: ['no'] },
      period: { kind: ['cigarette', 'drinks'], lit: ['no'], pay: ['coins'], bin: ['no'] },
    },
    palette(s, r) { return { body: pick(BRAND, r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      const k = s.kind;
      return ['body', 'plinth', 'pay', k !== 'capsule' && 'pay.coin', s.pay !== 'coins' && 'pay.note', s.pay === 'card' && 'pay.card',
        (k === 'drinks' || k === 'snacks' || k === 'detergent' || k === 'cigarette' || k === 'ice') && 'drop',
        k === 'drinks' && 'display', k === 'drinks' && 'button', k === 'snacks' && 'coil', k === 'snacks' && 'window', k === 'coffee' && 'cup', k === 'capsule' && 'dome', k === 'capsule' && 'crank',
        k === 'ticket' && 'button', k === 'ticket' && 'screen', k === 'ticket' && 'slot', k === 'change' && 'cup', k === 'cigarette' && 'knob', s.bin === 'yes' && 'bin'];
    },
    build: (s, lod, m) => buildVending(s, lod, m),
  });

  function buildVending(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), R = F.rng(s.colors.seed | 0), { rod, tslab } = T;
    // (L1: the outline and the big faces only; the small fittings drop out)
    const KEEP = /^(body(\.(r|lo|hi|cap|sign|panel|lower|unit\.\d+\.\d+))?|plinth|display|window|pay|pay\.cup|cup|cup\.grate|drop|drop\.\d+\.\d+|dome\.\d+\.\d+(\.card)?|crank\.\d+\.\d+|screen|button|slot|bin|bin\.lid)$/;
    const box = (name, ...a) => { if (hi || KEEP.test(name)) T.box(name, ...a); };
    const lathe = (name, ...a) => { if (hi || KEEP.test(name)) T.lathe(name, ...a); };
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kPale = kB.map((v) => Math.min(1, v * 1.15 + 0.05)), kDark = lin(0x1a1b1d), kSteel = lin(0x9a9ea2), kWhite = lin(0xf4f2ea), kGlass = lin(0xd8e8e8);
    const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } };
    const lit = s.lit === 'yes', kLit = lit ? lin(0xf8f6ec) : lin(0xd8d6cc), litMat = lit ? 'screen' : 'plastic';
    const pl = 0.06; // the plinth
    // ---- the cabinet: a plinth set in, the body, a cap, the front skin
    box('plinth', 'rubber', x0 + 0.02, x1 - 0.02, yf + 0.03, yb - 0.02, 0, pl, 0, kDark, sharp);
    // the body: walls round a recess (xa..xb, za..zb, dep deep behind the front) or a plain block
    const shell = (hole) => {
      const yF = yf + 0.02, zt = H - 0.02;
      if (!hole || !hi) { box('body', 'powder', x0, x1, yF, yb, pl, zt, 0.004, kB); return; }
      const { xa, xb, za, zb, dep } = hole;
      box('body', 'powder', x0, xa, yF, yb, pl, zt, 0.004, kB);
      box('body.r', 'powder', xb, x1, yF, yb, pl, zt, 0.004, kB);
      box('body.lo', 'powder', xa, xb, yF, yb, pl, za, 0, kB, sharp);
      box('body.hi', 'powder', xa, xb, yF, yb, zb, zt, 0, kB, sharp);
      box('body.back', 'powder', xa, xb, yF + dep, yb, za, zb, 0, kB.map((v) => v * 0.6), sharp);
    };
    if (s.kind !== 'capsule') box('body.cap', 'powder', x0 - 0.003, x1 + 0.003, yf + 0.015, yb + 0.003, H - 0.02, H, 0.004, kB.map((v) => v * 0.75));
    const fr = yf + 0.02; // the front's face (the door's skin sits on it, from fr - 0.012)
    // the money column on the right (machines with a display), the rest the display
    const mc = s.kind === 'change' || s.kind === 'capsule' ? 0 : Math.min(0.2, W * 0.24), xm0 = x1 - mc, xm = x1 - mc / 2;
    // ---- payment: a coin slot, a note slot, a card pad, a coin return and its cup
    function pay(cx, zTop, f = fr) {
      box('pay', 'stainless', cx - 0.065, cx + 0.065, f - 0.014, f, zTop - 0.36, zTop, 0.006, kSteel);
      box('pay.display', 'screen', cx - 0.05, cx + 0.05, f - 0.018, f - 0.014, zTop - 0.06, zTop - 0.02, 0, lin(0x2a6a3a), sharp);
      box('pay.coin', 'iron', cx - 0.004, cx + 0.004, f - 0.018, f - 0.014, zTop - 0.13, zTop - 0.09, 0, kDark, sharp);
      if (s.pay !== 'coins') box('pay.note', 'iron', cx - 0.04, cx + 0.04, f - 0.018, f - 0.014, zTop - 0.19, zTop - 0.182, 0, kDark, sharp);
      if (s.pay === 'card') box('pay.card', 'plastic', cx - 0.045, cx + 0.045, f - 0.022, f - 0.014, zTop - 0.33, zTop - 0.24, 0.004, lin(0x3a3c40));
      if (hi) lathe('pay.return', 'chrome', [cx + 0.04, f - 0.014, zTop - 0.21], [0, -1, 0], [[0, 0.012], [0.012, 0.012], [0.018, 0.009]], 10, kSteel);
    }
    function cup(cx, z, name = 'pay.cup') {
      // a coin cup: a steel bezel with a dark mouth
      box(name, 'stainless', cx - 0.06, cx + 0.06, fr - 0.02, fr, z - 0.045, z + 0.045, 0.008, kSteel);
      if (hi) box(name + '.mouth', 'iron', cx - 0.045, cx + 0.045, fr - 0.024, fr - 0.02, z - 0.032, z + 0.032, 0, kDark, sharp);
    }
    function drop(xa, xb, z0, z1) {
      // the drop: a bezel round a dark mouth, a flap leaning in, a pull bar over it
      box('drop', 'plastic', xa, xb, fr - 0.016, fr, z0, z1, 0.008, lin(0x3a3c40));
      box('drop.mouth', 'iron', xa + 0.025, xb - 0.025, fr - 0.02, fr - 0.016, z0 + 0.025, z1 - 0.025, 0, kDark, sharp);
      if (hi) tslab('drop.flap', 'plastic', xa + 0.03, xb - 0.03, [0, fr - 0.024, z0 + 0.03], [0, fr - 0.032, z1 - 0.03], 0.006, lin(0x4a4e54));
    }
    // (flat print on the front: a panel, a slanted band, a word)
    const DEC = { solid: false, sharp: true, joint: true }, FL = (x, y, z) => ({ o: [x, y, z], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }), sd9 = Math.abs(s.colors.seed | 0);
    const dq = (name, mat, a, b, e, f, y, k, sl = 0) => { if (hi) m.as(name, mat, () => m.quad([a, y, e], [b, y, e], [b + sl, y, f], [a + sl, y, f], [0, -1, 0], k), DEC); };
    const say = (name, text, x, z, h, y, k, wide) => { if (hi) F.flatWords(m, name, 'gloss', text, FL(x, y, z), h, k, { mid: 1, wide, d: 0 }); };
    const lumB = kPale[0] + kPale[1] + kPale[2], kAcc = lumB > 1.4 ? lin([0x1f5fa8, 0xc0322a, 0x2a7a4a][sd9 % 3]) : lin(0xf4f2ea), kAcc2 = lumB > 1.4 ? lin([0x7ab8e0, 0xf0b040, 0xa8cc60][sd9 % 3]) : lin(0xf0c040);
    const probes = [];
    if (s.kind === 'drinks' || s.kind === 'cigarette') {
      // a lit display of dummy products in rows, a button under each, over a printed panel and the drop
      const cig = s.kind === 'cigarette', z0 = cig ? 0.75 : 0.98, z1 = H - 0.2, xa = x0 + 0.05, xb = xm0 - 0.02;
      shell({ xa, xb, za: z0, zb: z1, dep: 0.16 });
      box('display', 'glass', xa, xb, fr - 0.004, fr + 0.004, z0, z1, 0, kGlass, pane);
      box('display.frame', 'powder', xa - 0.02, xb + 0.02, fr - 0.014, fr, z1, z1 + 0.03, 0.004, kDark);
      box('display.back', litMat, xa, xb, fr + 0.15, fr + 0.16, z0, z1, 0, kLit, sharp);
      box('body.sign', litMat, x0 + 0.04, x1 - 0.04, fr - 0.01, fr, z1 + 0.04, H - 0.04, 0, lit ? lin(0xfffbe8) : kPale, sharp);
      const rows = cig ? 4 : 3, per = cig ? Math.max(5, Math.floor((xb - xa) / 0.07)) : Math.max(5, Math.floor((xb - xa) / 0.075)), cw = (xb - xa) / per, rh = (z1 - z0) / rows;
      for (let r = 0; r < rows; r++) {
        const zs = z0 + r * rh;
        box('display.shelf.' + r, 'plastic', xa, xb, fr + 0.005, fr + 0.15, zs, zs + 0.012, 0, lin(0xe8e8e4), sharp);
        for (let j = 0; j < per; j++) {
          const u = xa + (j + 0.5) * cw, k = lin(pick(cig ? SNACK : DRINK, R));
          if (cig) { const g9 = (Math.floor(j / 2) + r * 3 + sd9) % 8, kp = hi ? lin(F.screens.smokeHex(g9)) : k; box('display.pack.' + r + '.' + j, 'carton', u - 0.027, u + 0.027, fr + 0.02, fr + 0.043, zs + 0.012, zs + 0.1, hi ? 0.002 : 0, kp, hi ? { seg: 1 } : sharp); if (hi) F.screens.put(m, 'display.pack.' + r + '.' + j, 'smoke', g9, u - 0.0255, u + 0.0255, zs + 0.0132, zs + 0.0986, fr + 0.02, -1); }
          else if (hi) {
            if (R() < 0.55) lathe('display.can.' + r + '.' + j, 'aluminum', [u, fr + 0.06, zs + 0.012], [0, 0, 1], [[0, 0.026], [0.008, 0.031], [0.11, 0.031], [0.12, 0.026]], 10, k);
            else lathe('display.bottle.' + r + '.' + j, 'plastic', [u, fr + 0.06, zs + 0.012], [0, 0, 1], [[0, 0.028], [0.006, 0.033], [0.11, 0.033], [0.135, 0.022], [0.15, 0.012], [0.17, 0.012]], 10, k);
            const kL = k[0] + k[1] + k[2] > 1.3 ? lin([0xc0322a, 0x1f5fa8, 0x2a7a4a][(j + r) % 3]) : lin((j + r) % 3 ? 0xf6f3e8 : 0xf2cc48), c9 = [u, fr + 0.06];
            F.wrapLabel(m, 'display.label', 'plastic', c9, 0.0345, zs + 0.045, zs + 0.088, -1.25, 1.25, kL, 5); F.wrapLabel(m, 'display.label', 'plastic', c9, 0.0353, zs + 0.058, zs + 0.075, -0.5, 0.5, k, 2);
          }
          // its button (a knob to pull on the cigarette machine) on the shelf's front
          if (cig) lathe('knob.' + r + '.' + j, 'chrome', [u, fr - 0.004, zs + 0.13], [0, -1, 0], [[0, 0.01], [0.018, 0.01], [0.026, 0.016], [0.03, 0.0145], [0.032, 0.011]], N(16, 6), kSteel);
          else box('button.' + r + '.' + j, 'plastic', u - 0.014, u + 0.014, fr - 0.012, fr - 0.004, zs + 0.016, zs + 0.03, 0.002, (j + r) % 4 ? lin(0x3a8ad8) : lin(0xf0d040));
        }
        if (!hi && !cig) box('display.goods.' + r, 'plastic', xa + 0.01, xb - 0.01, fr + 0.03, fr + 0.09, zs + 0.012, zs + 0.15, 0, lin(pick(DRINK, R)), sharp);
      }
      // the printed panel under the display; the money column; the drop
      box('body.panel', 'powder', x0 + 0.04, xm0 - 0.02, fr - 0.01, fr, 0.5, z0 - 0.04, 0.004, kPale);
      { // (the header's name, the panel's bands and words)
        const a = x0 + 0.04, b = xm0 - 0.02, e = 0.5, f = z0 - 0.04, y = fr - 0.0114, w = b - a, h = f - e, sl = h * 0.35, t = w * 0.09;
        say('body.sign.text', cig ? 'TOBACCO' : ['ICE COLD DRINKS', 'COLD DRINKS', 'REFRESH'][sd9 % 3], 0, (z1 + H) / 2, (H - z1 - 0.08) * 0.62, fr - 0.0114, lit ? (lumB > 1.4 ? kAcc : lin(0x24406a)) : kAcc, W * 0.7);
        dq('body.panel.print', 'gloss', a + w * 0.7, a + w * 0.7 + t * 1.6, e + 0.004, f - 0.004, y, kAcc, sl * 0.3); dq('body.panel.print', 'gloss', a + w * 0.7 - t * 0.9, a + w * 0.7 - t * 0.25, e + 0.004, f - 0.004, y, kAcc2, sl * 0.3);
        if (cig) say('body.panel.text', 'ID NEEDED', a + w * 0.33, e + h * 0.5, 0.05, y, kAcc, w * 0.5);
        else { say('body.panel.text', 'COLD', a + w * 0.33, e + h * 0.66, h * 0.24, y, kAcc, w * 0.5); say('body.panel.text', 'ALL DAY', a + w * 0.33, e + h * 0.32, h * 0.14, y, kAcc, w * 0.5); }
      }
      pay(xm, z1 - 0.05);
      cup(xm, 0.72);
      drop(x0 + 0.06, xm0 - 0.04, pl + 0.12, 0.45);
      probes.push({ name: 'height', x: 0.013, y: 0.013, range: VK[s.kind].h });
    } else if (s.kind === 'snacks') {
      // a tall glass window over rows of spiral coils with snacks in them, a keypad in the money column
      const z0 = 0.62, z1 = H - 0.12, xa = x0 + 0.04, xb = xm0 - 0.02;
      shell({ xa, xb, za: z0, zb: z1, dep: yb - 0.06 - (yf + 0.02) });
      box('window', 'glass', xa, xb, fr - 0.004, fr + 0.004, z0, z1, 0, kGlass, pane);
      box('window.frame', 'powder', xa - 0.02, xb + 0.02, fr - 0.012, fr, z1, z1 + 0.04, 0.004, kDark);
      box('window.frame.b', 'powder', xa - 0.02, xb + 0.02, fr - 0.012, fr, z0 - 0.04, z0, 0.004, kDark);
      const rows = 5, cols = Math.max(4, Math.floor((xb - xa) / 0.13)), cw = (xb - xa) / cols, rh = (z1 - z0) / rows;
      for (let r = 0; r < rows; r++) {
        const zs = z0 + r * rh;
        box('coil.shelf.' + r, 'stainless', xa, xb, fr + 0.01, yb - 0.06, zs, zs + 0.01, 0, kSteel, sharp);
        for (let j = 0; j < cols; j++) {
          const u = xa + (j + 0.5) * cw, k = lin(pick(SNACK, R)), cz = zs + 0.01 + 0.0425;
          // the coil: a helix of wire along the row (L0); the bag at its front; the price tag on the shelf's edge
          if (hi) m.as('coil.' + r + '.' + j, 'chrome', () => { const pts = []; const len = yb - 0.1 - (fr + 0.08), turns = 7; for (let q = 0; q <= turns * 8; q++) { const t = (q / 8) * Math.PI * 2; pts.push([u + Math.cos(t) * 0.04, fr + 0.08 + (len * q) / (turns * 8), cz + Math.sin(t) * 0.04]); } K.sweepPath(m, pts, K.circle(0.0025, 4), kSteel, [0, 0, 1], { smooth: true }); }, { joint: true, solid: false });
          box('coil.bag.' + r + '.' + j, 'foil', u - cw * 0.38, u + cw * 0.38, fr + 0.025, fr + 0.075, zs + 0.01, zs + Math.min(rh - 0.03, 0.17), 0.004, k);
          if (hi) { // (the bag's print: a band and its name over a round picture, a price on the tag)
            const h9 = Math.min(rh - 0.03, 0.17) - 0.01, bw = cw * 0.76, y = fr + 0.0236, zb = zs + 0.01, q = r * 3 + j * 5, pale = k[0] + k[1] + k[2] > 1.3, k1 = lin(pale ? [0xc0322a, 0x2a5ab0, 0x2a7a4a][q % 3] : [0xf6f0dc, 0xf4cc40, 0xf0a030][q % 3]), k2 = lin(pale ? 0xf6f0dc : 0x3a2418), rr = Math.min(bw, h9) * 0.26, zc = zb + h9 * 0.34;
            dq('coil.print', 'gloss', u - bw * 0.44, u + bw * 0.44, zb + h9 * 0.62, zb + h9 * 0.86, y, k1); say('coil.print', ['CHIPS', 'NUTS', 'PUFFS', 'TWISTS', 'CHEWS', 'MINTS', 'BITES'][q % 7], u, zb + h9 * 0.74, h9 * 0.16, y - 0.0014, k2, bw * 0.76);
            m.as('coil.print', 'gloss', () => { const c = Array.from({ length: 8 }, (_, i) => [u + rr * Math.cos(((i + 0.5) * Math.PI) / 4), y, zc + rr * Math.sin(((i + 0.5) * Math.PI) / 4)]); m.quad(c[0], c[1], c[2], c[3], [0, -1, 0], k1); m.quad(c[0], c[3], c[4], c[7], [0, -1, 0], k1); m.quad(c[4], c[5], c[6], c[7], [0, -1, 0], k1); }, DEC);
          }
          box('coil.tag.' + r + '.' + j, 'plastic', u - 0.02, u + 0.02, fr + 0.004, fr + 0.01, zs - 0.012, zs + 0.004, 0, kWhite, sharp);
        }
      }
      box('body.panel', 'powder', x0 + 0.04, xm0 - 0.02, fr - 0.01, fr, pl + 0.5, z0 - 0.04, 0.004, kPale);
      { const a = x0 + 0.04, b = xm0 - 0.02, y = fr - 0.0114; if (z0 - 0.04 - pl - 0.5 > 0.03) say('body.panel.text', 'SNACKS', (a + b) / 2, (pl + 0.5 + z0 - 0.04) / 2, (z0 - 0.54 - pl) * 0.7, y, kAcc, (b - a) * 0.7); }
      pay(xm, z1 - 0.1);
      // the keypad: a grid of square keys
      const kz = z1 - 0.55;
      box('pay.keypad', 'plastic', xm - 0.06, xm + 0.06, fr - 0.014, fr, kz - 0.1, kz + 0.06, 0.004, lin(0x2a2c30));
      if (hi) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) box('pay.key.' + a + '.' + b, 'plastic', xm - 0.045 + a * 0.032, xm - 0.02 + a * 0.032, fr - 0.02, fr - 0.014, kz - 0.085 + b * 0.036, kz - 0.06 + b * 0.036, 0.002, kWhite);
      cup(xm, 0.75);
      drop(x0 + 0.06, xm0 - 0.04, pl + 0.12, pl + 0.42);
    } else if (s.kind === 'coffee') {
      shell();
      // a graphic panel (a steaming cup), the selection buttons, the cup station with its door
      const xa = x0 + 0.05, xb = xm0 - 0.02;
      box('body.panel', litMat, xa, xb, fr - 0.01, fr, 1.05, H - 0.12, 0.004, lit ? lin(0xfff4e0) : kPale);
      if (hi) {
        { // the graphic: a mug with its handle, steam over it, the word under
          const xc = (xa + xb) / 2, km = lin(0x7a4420), ks = lin(0xe0d2bc), f9 = { o: [xc, fr - 0.01, 1.2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] };
          m.as('body.panel.mug', 'plastic', () => F.slab(m, f9, [[-0.06, 0], [0.06, 0], [0.078, 0.02], [0.082, 0.13], [-0.082, 0.13], [-0.078, 0.02]], -0.0005, 0.0045, 0, km), { sharp: true });
          m.as('body.panel.mug', 'plastic', () => K.sweepPath(m, [[0.079, 0.105], [0.115, 0.1], [0.122, 0.065], [0.108, 0.038], [0.077, 0.035]].map(([a, b]) => [xc + a, fr - 0.0125, 1.2 + b]), K.circle(0.007, 6), km, [0, 1, 0]), { joint: true });
          for (const e of [-1, 0, 1]) m.as('body.panel.steam', 'plastic', () => K.sweepPath(m, Array.from({ length: 11 }, (_, q) => [xc + e * 0.045 + Math.sin(q * 0.75) * 0.009, fr - 0.0105, 1.345 + q * 0.009]), K.circle(0.0045, 5), ks, [0, 1, 0], { smooth: true }), { joint: true });
          // (a warm disc behind the cup, its cream band, the saucer; bands across the lower panel)
          m.as('body.panel.sun', 'gloss', () => { const r = Math.min(0.17, (xb - xa) / 2 - 0.012), c = Array.from({ length: 24 }, (_, i) => [xc + r * Math.cos((i * Math.PI) / 12), fr - 0.0106, 1.305 + r * 0.86 * Math.sin((i * Math.PI) / 12)]); for (let i = 1; i < 23; i++) m.tri(c[0], c[i], c[i + 1], [0, -1, 0], lin(lit ? 0xeab868 : 0x8a5a34)); }, DEC);
          dq('body.panel.band', 'gloss', xc - 0.0805, xc + 0.0805, 1.262, 1.29, fr - 0.0152, lin(0xf2e6cc)); box('body.panel.saucer', 'plastic', xc - 0.115, xc + 0.115, fr - 0.0145, fr - 0.0096, 1.186, 1.1985, 0, km, sharp);
          dq('body.lower.band', 'gloss', x0 + 0.05, xm0 - 0.03, 0.36, 0.4, fr - 0.0114, lin(0xc88a4a)); dq('body.lower.band', 'gloss', x0 + 0.05, xm0 - 0.03, 0.335, 0.348, fr - 0.0114, ks);
          F.words(m, 'body.panel.word', 'gloss', 'COFFEE', xc, 1.09, 0.07, fr - 0.0136, fr - 0.0096, lit ? lin(0x7a4420) : ks, { wide: xb - xa - 0.08 });
          F.words(m, 'body.lower.word', 'gloss', 'HOT AND FRESH', xc, 0.44, 0.05, fr - 0.0136, fr - 0.0096, ks, { wide: xb - xa - 0.06 });
        }
        for (let i = 0; i < 6; i++) box('button.' + i, 'plastic', xa + 0.03 + (i % 3) * ((xb - xa - 0.06) / 3), xa + 0.03 + (i % 3) * ((xb - xa - 0.06) / 3) + (xb - xa - 0.06) / 3 - 0.012, fr - 0.018, fr - 0.01, 1.48 + Math.floor(i / 3) * 0.06, 1.52 + Math.floor(i / 3) * 0.06, 0.002, lin(pick([0x6a3a1a, 0xc8a050, 0xe8e2d4, 0x2a2a2a], R)));
        for (let i = 0; i < 6; i++) { const bw = (xb - xa - 0.06) / 3, a = xa + 0.03 + (i % 3) * bw, e = 1.48 + Math.floor(i / 3) * 0.06; dq('button.plate', 'gloss', a + 0.004, a + bw - 0.016, e + 0.007, e + 0.033, fr - 0.0194, lin(0xf6f0e0)); say('button.text', ['LATTE', 'MOCHA', 'BLACK', 'COCOA', 'WHITE', 'TEA'][i], a + (bw - 0.012) / 2, e + 0.02, 0.016, fr - 0.0206, lin(0x3a2418), bw - 0.04); }
      }
      // the cup station: a recess (dark mouth), a grate, a cup in it
      box('cup', 'stainless', xa + 0.08, xb - 0.08, fr - 0.016, fr, 0.62, 0.98, 0.008, kSteel);
      box('cup.mouth', 'iron', xa + 0.11, xb - 0.11, fr - 0.02, fr - 0.016, 0.66, 0.94, 0, kDark, sharp);
      if (hi) lathe('cup.paper', 'paper', [(xa + xb) / 2, fr - 0.06, 0.685], [0, 0, 1], [[0, 0.028], [0.09, 0.036], [0.095, 0.037]], 12, kWhite);
      box('cup.grate', 'stainless', xa + 0.115, xb - 0.115, fr - 0.1, fr - 0.0165, 0.665, 0.685, 0.002, kSteel);
      box('body.lower', 'powder', x0 + 0.04, xm0 - 0.02, fr - 0.01, fr, pl + 0.06, 0.58, 0.004, kPale);
      pay(xm, H - 0.2);
      cup(xm, 0.72);
    } else if (s.kind === 'capsule') {
      // a rack of capsule machines: 2 high, n across; each a box, a clear dome window full of capsules,
      // a crank, a chute, a card in the window
      const n = Math.max(2, Math.floor(W / 0.45)), cw = W / n, rowH = (H - pl - 0.02) / 2;
      for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
        const a = x0 + i * cw + 0.006, b = x0 + (i + 1) * cw - 0.006, z = pl + r * rowH, nm = '.' + r + '.' + i, kU = lin(pick(BRAND, R));
        // the unit: walls round its window's hollow; the capsules piled in columns on its floor
        const zw0 = z + rowH * 0.42, zw1 = z + rowH - 0.05, wa = a + 0.03, wb = b - 0.03, dd = 0.1;
        if (!hi) box('body.unit' + nm, 'powder', a, b, fr, yb, z, z + rowH, 0, kU);
        else box('body.unit' + nm, 'powder', a, b, fr, yb, z, zw0, 0.006, kU);
        box('body.unit' + nm + '.top', 'powder', a, b, fr, yb, zw1, z + rowH, 0.006, kU);
        box('body.unit' + nm + '.l', 'powder', a, wa, fr, yb, zw0, zw1, 0, kU, sharp);
        box('body.unit' + nm + '.r', 'powder', wb, b, fr, yb, zw0, zw1, 0, kU, sharp);
        box('body.unit' + nm + '.back', 'powder', wa, wb, fr + dd, yb, zw0, zw1, 0, kU.map((v) => v * 0.7), sharp);
        box('dome' + nm, 'glass', wa, wb, fr - 0.004, fr + 0.004, zw0, zw1, 0, kGlass, pane);
        if (hi) {
          const nc = Math.floor((wb - wa - 0.004) / 0.052);
          for (let q = 0; q < nc; q++) {
            const cx = wa + 0.028 + q * 0.052, nl = Math.min(2 + Math.floor(R() * 2), Math.floor((zw1 - zw0 - 0.01) / 0.05));
            for (let l = 0; l < nl; l++) lathe('dome' + nm + '.cap.' + q + '.' + l, 'plastic', [cx, fr + 0.05, zw0 + l * 0.05], [0, 0, 1], [[0, 0.004], [0.006, 0.02], [0.025, 0.025], [0.044, 0.02], [0.05, 0.004]], 8, lin(pick(SNACK, R)));
          }
        } else box('dome' + nm + '.caps', 'plastic', wa, wb, fr + 0.02, fr + 0.08, zw0, zw0 + 0.06, 0, lin(pick(SNACK, R)), sharp);
        { // the card in the window: the set's name, its toys in a row, what one turn costs
          const kc = lin(pick([0xf0eee8, 0xe8c030, 0xc83a32], R)), Q = sd9 + r * 7 + i * 3, ze = zw1 - 0.006, zf = zw0 + (zw1 - zw0) * 0.46, ca = wa + 0.004, cb = wb - 0.004, cw9 = cb - ca, ch = ze - zf, y = fr - 0.0066, kd = kc[1] > 0.4 ? lin(0x2a3a6a) : lin(0xf8f4e4), xc = (ca + cb) / 2;
          box('dome' + nm + '.card', 'paper', ca, cb, fr - 0.0052, fr + 0.0052, zf, ze, 0, kc, sharp);
          if (hi) {
            dq('card.print', 'gloss', ca + 0.004, cb - 0.004, ze - ch * 0.32, ze - 0.004, y, kd); say('card.print', ['MINI CATS', 'TINY FOOD', 'ROBOTS', 'SEA PALS', 'DINO EGGS', 'LUCKY FROG', 'SPACE DOG', 'RING SET'][Q % 8], xc, ze - ch * 0.165, ch * 0.2, y - 0.0012, kc, cw9 * 0.84);
            for (const e of [-1, 0, 1]) F.motif(m, 'card.toy', 'gloss', { o: [xc + e * cw9 * 0.3, fr - 0.0052, zf + ch * 0.36], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, [0, 1, 2, 5][(Q + e + 1) % 4], Math.min(ch * 0.2, cw9 * 0.12), lin([0xe85a8a, 0x3a9ad8, 0x4aa85a, 0xf08a2a][(Q + e + 1) % 4]), lin(0xf8e070));
            say('unit.price', ['200', '300', '400'][Q % 3], (a + b) / 2 - 0.09, z + rowH * 0.13, 0.03, fr - 0.0012, kU[0] + kU[1] + kU[2] > 1.3 ? lin(0x2a2c30) : lin(0xf6f3e8), 0.06);
          }
        }
        lathe('crank' + nm, 'chrome', [(a + b) / 2 + 0.05, fr, z + rowH * 0.28], [0, -1, 0], [[0, 0.04], [0.012, 0.04], [0.02, 0.03]], N(14, 6), kSteel);
        if (hi) box('crank' + nm + '.grip', 'plastic', (a + b) / 2 + 0.05 - 0.035, (a + b) / 2 + 0.05 + 0.035, fr - 0.035, fr - 0.02, z + rowH * 0.28 - 0.01, z + rowH * 0.28 + 0.01, 0.004, kDark);
        box('pay.coin' + nm, 'stainless', (a + b) / 2 - 0.08, (a + b) / 2 - 0.04, fr - 0.012, fr, z + rowH * 0.24, z + rowH * 0.32, 0.003, kSteel);
        box('drop' + nm, 'iron', (a + b) / 2 - 0.06, (a + b) / 2 + 0.02, fr - 0.016, fr, z + 0.03, z + 0.1, 0.006, kDark);
      }
    } else if (s.kind === 'ice') {
      shell();
      // a tall insulated merchandiser: a big door with a window of bagged ice, a lit header
      const xa = x0 + 0.05, xb = x1 - 0.05, zd0 = pl + 0.08, zd1 = H - 0.3;
      box('body.sign', litMat, x0 + 0.04, x1 - 0.04, fr - 0.01, fr, zd1 + 0.04, H - 0.04, 0, lit ? lin(0xe8f4ff) : kPale, sharp);
      box('drop', 'powder', xa, xb, fr - 0.04, fr, zd0, zd1, 0.008, kPale);
      box('drop.window', 'plastic', xa + 0.12, xb - 0.12, fr - 0.046, fr - 0.04, zd0 + 0.6, zd1 - 0.12, 0, lin(0xe4eef4), sharp);
      if (hi) { // (ICE on the header and the door, the bags heaped behind the frosted window, its frame and hinges)
        const kI = lin(0x1f5fa8), wa = xa + 0.12, wb = xb - 0.12, za = zd0 + 0.6, ze = zd1 - 0.12, fw = fr - 0.0456; F.words(m, 'body.sign.text', 'gloss', 'ICE', 0, zd1 + 0.075, H - 0.15 - zd1 - 0.0, fr - 0.0142, fr - 0.0096, kI, { wide: W * 0.6 });
        for (const g of [-1, 1]) for (const [u, z, e] of [[0.34, 0.09, 0.05], [0.41, 0.16, 0.036]]) box('body.sign.cube', 'gloss', g * W * u - e / 2, g * W * u + e / 2, fr - 0.014, fr - 0.0096, zd1 + z - e / 2, zd1 + z + e / 2, 0, lin(0x7ac0e8), sharp);
        const nb = 3, bw = (wb - wa - 0.02) / nb, bh = (ze - za) * 0.27; for (let j = 0; j < 3; j++) for (let i = 0; i < nb; i++) { const a = wa + 0.012 + i * bw, z = za + 0.008 + j * (bh + 0.006), kb = lin([0xa8d4ee, 0xc4e2f2, 0x94c6e6][(i + j) % 3]); box('drop.bag', 'plastic', a, a + bw - 0.006, fw - 0.0042, fw + 0.0004, z, z + bh, 0, kb, sharp); F.words(m, 'drop.bag.text', 'gloss', 'ICE', a + bw / 2 - 0.003, z + bh * 0.36, Math.min(0.05, bh * 0.4), fw - 0.0084, fw - 0.0038, kI, { wide: bw * 0.6 }); }
        F.rim((u, v, e, f) => box('drop.rim', 'chrome', u, v, fw - 0.008, fw + 0.0052, e, f, 0, kSteel, sharp), wa - 0.022, wb + 0.022, za - 0.022, ze + 0.022, 0.0216); for (const z of [zd0 + 0.1, zd1 - 0.2]) box('drop.hinge', 'chrome', xa - 0.012, xa + 0.02, fr - 0.046, fr - 0.0396, z, z + 0.09, 0, kSteel, sharp);
        F.words(m, 'drop.text', 'gloss', 'BAG OF ICE', 0.06, zd0 + 0.34, 0.06, fr - 0.0442, fr - 0.0396, kPale[0] + kPale[1] + kPale[2] > 1.2 ? kI : lin(0xf4f8fa), { wide: W * 0.5 });
      }
      if (hi) rod('drop.handle', 'chrome', [xb - 0.06, fr - 0.06, zd0 + 0.5], [xb - 0.06, fr - 0.06, zd0 + 0.9], 0.012, kSteel, { n: 8 });
      if (hi) for (const z of [zd0 + 0.52, zd0 + 0.88]) box('drop.handle.post', 'chrome', xb - 0.07, xb - 0.05, fr - 0.06, fr - 0.04, z - 0.01, z + 0.01, 0.002, kSteel);
      pay(x0 + 0.2, zd0 + 0.5, fr - 0.04);
    } else if (s.kind === 'ticket') {
      shell();
      // the meal-ticket machine: a lit grid of menu buttons, a small screen, the note and coin slots,
      // the ticket slot and the change cup
      const cols = W > 0.65 ? 6 : 5, rows = 8, xa = x0 + 0.04, xb = x1 - 0.04, z0 = 0.95, z1 = H - 0.12, bw = (xb - xa) / cols, bh = (z1 - z0) / rows;
      box('body.panel', 'powder', xa - 0.01, xb + 0.01, fr - 0.01, fr, z0 - 0.01, z1 + 0.01, 0.004, lin(0x2a2c30));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const a = xa + c * bw + 0.004, b = xa + (c + 1) * bw - 0.004, zz0 = z0 + r * bh + 0.004, zz1 = z0 + (r + 1) * bh - 0.004;
        if (hi || (r === 0 && c === 0)) box('button.' + r + '.' + c, litMat, a, b, fr - 0.016, fr - 0.01, zz0, zz1, hi ? 0.002 : 0, lin(pick([0xfff4e0, 0xf0e0c0, 0xe8f0f8, 0xf8d8c8], R)), sharp);
        if (hi) { // (what it buys: the best rows a bowl and its price, the rest a name on a colored band; one or two sold out)
          const y = fr - 0.0157, q = r * cols + c, mk = (p, u, e, f, k, l = 1) => box('button.mark', 'gloss', p, u, y - 0.0024 * l, y - 0.0024 * (l - 1) + 0.0006, e, f, 0, k, sharp), w = b - a, h = zz1 - zz0, kI = lin(0x3a3230), kF = lin([0xb8542a, 0xe0b04a, 0x8a4a2a, 0xd8d0a8, 0xc83a2a, 0x6a8a3a][(q * 5) % 6]);
          if (r > rows - 3) { const cx = a + w * 0.32, cz = (zz0 + zz1) / 2, r9 = Math.min(w * 0.24, h * 0.34); lathe('button.bowl', 'gloss', [cx, y + 0.0004, cz], [0, -1, 0], [[0, r9], [0.0032, r9 * 0.97]], 12, lin([0x2a4a7a, 0xa8302a, 0x2a2c30][(q * 7) % 3])); lathe('button.food', 'gloss', [cx, y - 0.0024, cz], [0, -1, 0], [[0, r9 * 0.78], [0.0032, r9 * 0.74]], 12, kF); F.words(m, 'button.price', 'gloss', String(380 + ((q * 7) % 12) * 50), a + w * 0.77, zz0 + h * 0.18, h * 0.24, y - 0.003, y + 0.0004, lin(0xb02a20), { wide: w * 0.36 }); mk(a + w * 0.62, b - 0.006, zz1 - h * 0.34, zz1 - h * 0.26, kI); mk(a + w * 0.62, b - w * 0.2, zz1 - h * 0.5, zz1 - h * 0.42, kI); }
          else { mk(a + 0.004, a + 0.013, zz0 + 0.005, zz1 - 0.005, kF); mk(a + 0.02, b - 0.008 - ((q * 5) % 3) * w * 0.1, zz1 - h * 0.42, zz1 - h * 0.28, kI); mk(b - w * 0.42, b - 0.008, zz0 + h * 0.2, zz0 + h * 0.34, lin(0xb02a20)); if (q % 11 === 4) mk(a + 0.016, b - 0.004, (zz0 + zz1) / 2 - 0.008, (zz0 + zz1) / 2 + 0.008, lin(0xd8241a), 2); }
        }
      }
      if (!hi) box('button', litMat, xa, xb, fr - 0.016, fr - 0.01, z0 + bh, z1, 0, lin(0xf0e8d8), sharp);
      box('screen', 'screen', xa, xa + 0.2, fr - 0.02, fr - 0.006, z0 - 0.14, z0 - 0.04, 0.003, lin(0x2a4a6a));
      box('pay.coin', 'stainless', xb - 0.14, xb - 0.08, fr - 0.02, fr - 0.006, z0 - 0.14, z0 - 0.04, 0.004, kSteel);
      if (s.pay !== 'coins') box('pay.note', 'stainless', xb - 0.07, xb, fr - 0.02, fr - 0.006, z0 - 0.14, z0 - 0.04, 0.004, kSteel);
      if (s.pay === 'card') box('pay.card', 'plastic', xa + 0.22, xa + 0.3, fr - 0.02, fr - 0.006, z0 - 0.14, z0 - 0.04, 0.004, lin(0x3a3c40));
      box('pay', 'powder', x0 + 0.03, x1 - 0.03, fr - 0.006, fr, z0 - 0.16, z0 - 0.02, 0, kB, sharp);
      box('slot', 'iron', -0.06, 0.06, fr - 0.014, fr, 0.72, 0.76, 0.003, kDark);
      cup(0, 0.6);
    } else if (s.kind === 'change') {
      shell();
      // the change machine: a steel front, a note slot with its lamp, the coin cup low down
      box('pay', 'stainless', x0 + 0.03, x1 - 0.03, fr - 0.012, fr, 0.5, H - 0.08, 0.006, kSteel);
      box('pay.display', 'screen', -0.08, 0.08, fr - 0.016, fr - 0.012, H - 0.3, H - 0.22, 0, lin(0x6a1a1a), sharp);
      box('pay.note', 'iron', -0.06, 0.06, fr - 0.02, fr - 0.012, H - 0.45, H - 0.4, 0.002, kDark);
      box('pay.coin', 'iron', -0.004, 0.004, fr - 0.016, fr - 0.012, H - 0.56, H - 0.52, 0, kDark, sharp);
      if (s.pay === 'card') box('pay.card', 'plastic', -0.05, 0.05, fr - 0.02, fr - 0.012, H - 0.7, H - 0.62, 0.004, lin(0x3a3c40));
      cup(0, 0.36, 'cup');
      if (hi) { // (CHANGE across the top, the notes it takes, a lit bezel round the slot, its lock)
        const y = fr - 0.012, kA = lin([0xc83a2a, 0x1f5fa8, 0x2a7a4a][Math.abs(s.colors.seed | 0) % 3]), P = (n, mt, a, b, l, e, f, k) => box(n, mt, a, b, y - 0.003 * l, y - 0.003 * (l - 1) + 0.0006, e, f, 0, k, sharp), w = W / 2 - 0.05;
        P('face', 'gloss', -w, w, 1, H - 0.205, H - 0.105, kA); F.words(m, 'face.text', 'gloss', 'CHANGE', 0, H - 0.155, 0.062, y - 0.0064, y - 0.0026, kWhite, { wide: 2 * w - 0.04, mid: 1 });
        F.rim((a, b, e, f) => box('slot.rim', 'lamp', a, b, y - 0.0065, y + 0.0006, e, f, 0, lin(0x5ae07a), sharp), -0.072, 0.072, H - 0.462, H - 0.388, 0.0095); P('face', 'gloss', -w, w, 1, 0.52, 0.605, kA.map((v) => v * 0.85));
        [1, 5, 10, 20].forEach((v, i) => { const x = (i - 1.5) * (w / 2.05), q = w / 4.7; P('note', 'paper', x - q, x + q, 2, 0.538, 0.588, lin(0xa8c89a)); F.words(m, 'note.text', 'paper', String(v), x, 0.563, 0.03, y - 0.0092, y - 0.0054, lin(0x24502e), { wide: q * 1.3, mid: 1 }); });
        lathe('lock', 'chrome', [w - 0.03, y, H - 0.54], [0, -1, 0], [[0, 0.013], [0.008, 0.013], [0.011, 0.01]], 14, kSteel); for (const [i, k] of [[0, 0x5ae07a], [1, 0xe04a3a]]) box('lamp', 'lamp', -w + 0.012 + i * 0.026, -w + 0.026 + i * 0.026, y - 0.003, y + 0.0006, H - 0.267, H - 0.253, 0, lin(k), sharp);
        F.words(m, 'cup.text', 'gloss', 'COINS', 0, 0.445, 0.03, fr - 0.0036, fr + 0.0006, kB[0] + kB[1] + kB[2] > 1.2 ? lin(0x24262a) : kWhite, { mid: 1 });
      }
    } else {
      // detergent: a small window of boxes, a button a product, the drop
      const xa = x0 + 0.04, xb = x1 - 0.04, z0 = H - 0.5, z1 = H - 0.1;
      shell({ xa, xb, za: z0, zb: z1, dep: 0.1 });
      box('window', 'glass', xa, xb, fr - 0.004, fr + 0.004, z0, z1, 0, kGlass, pane);
      box('window.frame', 'powder', xa - 0.02, xb + 0.02, fr - 0.012, fr, z0 - 0.03, z0, 0.004, kDark);
      const n = 4, cw = (xb - xa) / n;
      for (let i = 0; i < n; i++) {
        box('window.box.' + i, 'carton', xa + i * cw + 0.01, xa + (i + 1) * cw - 0.01, fr + 0.02, fr + 0.06, z0, z0 + 0.2, 0, lin(pick(SNACK, R)), sharp);
        box('button.' + i, 'plastic', xa + i * cw + 0.02, xa + (i + 1) * cw - 0.02, fr - 0.016, fr, z0 - 0.09, z0 - 0.05, 0.003, lin(0xe8e4dc));
      }
      if (hi) { // (a pale back and a second shelf in the window, names on the boxes, a price on each button, SOAP over it and suds on the front)
        const SN = ['SUDS', 'BRITE', 'SOFT', 'FRESH'], Q = Math.abs(s.colors.seed | 0), zs = z0 + 0.225; box('window.back', 'plastic', xa, xb, fr + 0.093, fr + 0.1005, z0, z1, 0, kWhite, sharp); box('window.shelf', 'plastic', xa + 0.0012, xb - 0.0012, fr + 0.012, fr + 0.0935, zs - 0.012, zs, 0, lin(0xc8ccd0), sharp);
        for (let i = 0; i < n; i++) { const a = xa + i * cw + 0.01, b = a + cw - 0.02, y = fr + 0.0202, x = (a + b) / 2, t = SN[(i + Q) % 4]; lathe('window.badge', 'gloss', [x, y, z0 + 0.125], [0, -1, 0], [[0, (b - a) * 0.42], [0.003, (b - a) * 0.41]], 16, lin(0xfaf6e8)); F.words(m, 'window.text', 'gloss', t, x, z0 + 0.125, 0.03, y - 0.0062, y - 0.0026, lin(0xb02a30), { wide: (b - a) * 0.72, mid: 1 }); box('window.band', 'gloss', a + 0.0005, b - 0.0005, y - 0.003, y + 0.0006, z0 + 0.025, z0 + 0.05, 0, lin(0xf0cc3a), sharp);
          lathe('window.jug', 'plastic', [x, fr + 0.05, zs - 0.0005], [0, 0, 1], [[0, 0.03], [0.004, 0.034], [0.075, 0.034], [0.1, 0.014], [0.11, 0.014]], 14, lin([0x2f7fc8, 0xe8742a, 0x8a5ab8, 0x3aa86a][(i + (Q >> 2)) % 4])); lathe('window.jug.cap', 'plastic', [x, fr + 0.05, zs + 0.109], [0, 0, 1], [[0, 0.017], [0.022, 0.016]], 12, kWhite); box('window.jug.label', 'paper', x - 0.02, x + 0.02, fr + 0.0142, fr + 0.03, zs + 0.02, zs + 0.06, 0, kWhite, sharp);
          F.words(m, 'button.text', 'gloss', String(i + 1), x, z0 - 0.07, 0.022, fr - 0.0192, fr - 0.0156, lin(0x24262a), { mid: 1 }); }
        const kT = kB[0] + kB[1] + kB[2] > 1.2 ? lin(0x1f4a8a) : kWhite; F.words(m, 'body.text', 'gloss', 'SOAP', 0, H - 0.06, 0.05, fr - 0.0036, fr + 0.0006, kT, { mid: 1 });
        const pa = xa, pb = xb - 0.17, za = pl + 0.45, ze = z0 - 0.13; box('front', 'gloss', pa, pb, fr - 0.003, fr + 0.0006, za, ze, 0, lin(0x2f7fc8), sharp); F.words(m, 'front.text', 'gloss', 'WASH DAY', (pa + pb) / 2, ze - 0.05, 0.05, fr - 0.0066, fr - 0.0026, kWhite, { wide: pb - pa - 0.04, mid: 1 }); [[0.2, 0.2, 0.034], [0.5, 0.3, 0.046], [0.78, 0.18, 0.03], [0.32, 0.5, 0.02], [0.72, 0.52, 0.024]].forEach(([u, v, q], i) => { const x = pa + (pb - pa) * u, z = za + (ze - 0.09 - za) * v, r9 = Math.min(q, (ze - 0.09 - za) * v - 0.002); if (r9 < 0.008) return; lathe('front.suds', 'gloss', [x, fr - 0.0026, z], [0, -1, 0], [[0, r9], [0.0034, r9 * 0.98]], 16, lin([0xe8f4fc, 0xc4e2f6][i % 2])); lathe('front.shine', 'gloss', [x - r9 * 0.3, fr - 0.0056, z + r9 * 0.3], [0, -1, 0], [[0, r9 * 0.24], [0.003, r9 * 0.23]], 8, lin(0xffffff)); });
      }
      pay(xb - 0.07, z0 - 0.12);
      drop(xa, xb - 0.16, pl + 0.15, pl + 0.42);
    }
    if (!probes.length) probes.push({ name: 'height', size: 'h', value: H, range: VK[s.kind].h });
    // ---- the can bin beside it (right): a drum with a domed lid and its hole
    if (s.bin === 'yes') {
      const cx = x1 + 0.17, r = 0.14;
      lathe('bin', 'powder', [cx, -0.1, 0], [0, 0, 1], [[0, r * 0.95], [0.02, r], [0.72, r], [0.74, r * 1.03], [0.76, r * 1.03]], N(16, 8), kB);
      lathe('bin.lid', 'powder', [cx, -0.1, 0.76], [0, 0, 1], [[0, r * 1.03], [0.03, r * 0.9], [0.06, r * 0.55], [0.065, r * 0.3]], N(16, 8), kB.map((v) => v * 0.8));
      if (hi) lathe('bin.hole', 'iron', [cx, -0.1, 0.82], [0, 0, 1], [[0, 0.04], [0.007, 0.04]], 12, kDark);
    }
    return { probes, clearance: { front: 0.9, back: 0, side: 0 } };
  }

  // ---- kiosks: ATMs, copier, terminals ---------------------------------------------------------------
  const KK = {
    'atm-wall': { w: [0.6, 0.8], d: [0.3, 0.4], h: [1.7, 1.9] },
    'atm-lobby': { w: [0.6, 0.75], d: [0.7, 0.85], h: [1.5, 1.65] },
    'atm-drive': { w: [0.9, 1.2], d: [1.0, 1.3], h: [1.8, 2.0] },
    copier: { w: [0.6, 0.7], d: [0.65, 0.75], h: [1.15, 1.25] },
    terminal: { w: [0.45, 0.55], d: [0.4, 0.5], h: [1.35, 1.45] },
    photo: { w: [0.5, 0.6], d: [0.5, 0.6], h: [1.35, 1.5] },
  };
  F.family({
    id: 'kiosk', name: 'ATMs and kiosks', kind: 'kiosk',
    budget: (s) => ({ l0: { 'atm-wall': 6000, 'atm-lobby': 6500, 'atm-drive': 7500, copier: 3500, terminal: 3000, photo: 3200 }[s.kind], l1: 450 }),
    slots: { kind: Object.keys(KK), coinbox: ['no', 'yes'] },
    dims: { w: (s) => KK[s.kind].w, d: (s) => KK[s.kind].d, h: (s) => KK[s.kind].h },
    rules(s) {
      const out = [];
      if (s.coinbox !== undefined && s.kind !== undefined && s.coinbox === 'yes' && s.kind !== 'copier') out.push('a coin box sits beside a copier');
      return out;
    },
    styles: {
      bank: { kind: ['atm-wall', 'atm-lobby', 'atm-drive'], coinbox: ['no'] },
      konbini: { kind: ['atm-lobby', 'copier', 'terminal'] },
      photo: { kind: ['photo', 'copier'] },
    },
    palette(s, r) { return { bank: pick(BANK, r), body: pick([0xe8e6e0, 0xd8dadc, 0x5c6068, 0xf2f0ea], r) }; },
    details(s) {
      const atm = /^atm/.test(s.kind);
      return atm ? ['fascia', 'screen', 'hood', 'keypad', 'shield', 'card', 'cash', 'receipt', 'camera', 'band', s.kind !== 'atm-wall' && 'plinth', s.kind === 'atm-drive' && 'island', s.kind === 'atm-drive' && 'bollard']
        : s.kind === 'copier' ? ['body', 'tray', 'lid', 'panel', 'glass', s.coinbox === 'yes' && 'coinbox'] : ['body', 'screen', 'slot', s.kind === 'photo' && 'tray', 'plinth'];
    },
    build: (s, lod, m) => buildKiosk(s, lod, m),
  });

  function buildKiosk(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { tslab } = T;
    // (L1: the outline and the big faces only)
    const KEEP = /^(fascia|body|body\.head|body\.cap|plinth|island|bollard\.\d|hood|screen|keypad|shield|lid|lid\.feeder|panel|tray\.exit|tray|coinbox|coinbox\.post|coinbox\.foot)$/;
    const box = (name, ...a) => { if (hi || KEEP.test(name)) T.box(name, ...a); };
    const lathe = (name, ...a) => { if (hi || KEEP.test(name)) T.lathe(name, ...a); };
    const rod = (name, ...a) => { if (hi || KEEP.test(name)) T.rod(name, ...a); };
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kBank = lin(s.colors.bank), kBody = lin(s.colors.body), kDark = lin(0x1a1b1d), kSteel = lin(0x9a9ea2), kGlass = lin(0xd8e8e8), kWhite = lin(0xf4f2ea);
    const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } };
    const probes = [];
    let meta = {};
    if (/^atm/.test(s.kind)) {
      // the fascia: a lit band in the bank's colors, the screen under its hood, the keypad on a
      // ledge under a privacy shield, the card slot with its light, the cash mouth, the receipt slot
      const wall = s.kind === 'atm-wall', drive = s.kind === 'atm-drive';
      const base = drive ? 0.25 : 0; // (a drive-up stands on its island)
      let fy, fx0 = x0, fx1 = x1;
      if (wall) {
        // through the wall: a fascia panel on the wall (its back at yb), from 0.7 m up
        fy = yb - 0.12;
        box('fascia', 'stainless', x0, x1, fy, yb, 0.7, H, 0.006, kSteel, { as: { wall: true } });
        meta = { wall: true };
      } else {
        if (drive) {
          // a raised curbed island, a bollard at each end
          box('island', 'granite', x0 - 0.25, x1 + 0.25, yf, yb, 0, base, 0.01, lin(0xb8b4ac));
          for (const x of [x0 - 0.15, x1 + 0.15]) { lathe('bollard.' + (x < 0 ? 0 : 1), 'powder', [x, yf + 0.15, base], [0, 0, 1], [[0, 0.08], [0.9, 0.08], [0.95, 0.06]], N(14, 8), lin(0xe8c030)); }
        }
        const cd = drive ? 0.75 : D;
        box('plinth', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.03 + (drive ? 0.1 : 0), yf + cd - 0.02 + (drive ? 0.1 : 0), base, base + 0.08, 0, kDark, sharp);
        box('body', 'powder', x0, x1, yf + 0.02 + (drive ? 0.1 : 0), yf + cd + (drive ? 0.1 : 0), base + 0.08, H, 0.008, kBank.map((v) => v * 0.7 + 0.1));
        fy = yf + 0.02 + (drive ? 0.1 : 0);
        box('fascia', 'stainless', x0 + 0.03, x1 - 0.03, fy - 0.012, fy, base + 0.65, H - 0.08, 0.006, kSteel);
        fy -= 0.012;
      }
      const zb = wall ? 0.7 : base + 0.65; // the fascia's foot
      const zt = H; // top
      // the bank's band across the top
      box('band', 'screen', fx0 + 0.03, fx1 - 0.03, fy - 0.006, fy, zt - 0.12, zt - 0.03, 0, kBank, sharp);
      if (hi) F.words(m, 'band', 'lamp', 'CASH 24 HOURS', (fx0 + fx1) / 2, zt - 0.097, 0.044, fy - 0.0098, fy - 0.0057, lin(0xfaf8f0), { wide: fx1 - fx0 - 0.13 });
      // the screen in a hood, tilted back
      const sz1 = Math.min(zb + 0.8, zt - 0.2), sz0 = sz1 - 0.25;
      box('hood', 'powder', fx0 + 0.08, fx1 - 0.08, fy - 0.08, fy, sz1, sz1 + 0.03, 0.004, kDark);
      for (const [a, j] of [[fx0 + 0.08, 0], [fx1 - 0.1, 1]]) box('hood.side.' + j, 'powder', a, a + 0.02, fy - 0.08, fy, sz0, sz1, 0.003, kDark);
      tslab('screen', 'lamp', fx0 + 0.1, fx1 - 0.1, [0, fy - 0.004, sz0 + 0.01], [0, fy - 0.03, sz1 - 0.01], 0.008, lin(0x1c4a80), { sharp: true });
      if (hi) { // what it says: welcome, and a button for each thing it does
        const v = K.unit([0, -0.026, sz1 - sz0 - 0.02]), xm = (fx0 + fx1) / 2, ww = fx1 - fx0 - 0.2, on = (x, z) => { const t = (z - sz0 - 0.01) / (sz1 - sz0 - 0.02); return { o: [x, fy - 0.004 - 0.026 * t, z], u: [1, 0, 0], v, w: [0, -v[2], v[1]] }; };
        F.wordsOn(m, 'screen', 'lamp', 'WELCOME', on(xm, sz1 - 0.065), 0.034, 0.0036, 0.0072, lin(0xf4f8fc), { wide: ww - 0.08 });
        ['CASH', 'DEPOSIT', 'BALANCE', 'TRANSFER'].forEach((t, i) => { const x = xm + (i % 2 ? 1 : -1) * ww * 0.24, z = sz1 - 0.125 - (i >> 1) * 0.055, w2 = ww * 0.21; m.as('screen', 'lamp', () => F.slab(m, on(x, z), [[-w2, -0.012], [w2, -0.012], [w2, 0.03], [-w2, 0.03]], 0.0004, 0.0056, 0, lin(i ? 0x2f74b8 : 0xe8b030)), { sharp: true }); F.wordsOn(m, 'screen', 'lamp', t, on(x, z), 0.018, 0.0052, 0.0088, lin(i ? 0xf4f8fc : 0x14263c), { wide: w2 * 1.7 }); });
      }
      // the keypad ledge, sloped, under the privacy shield
      const kz = zb + 0.32;
      tslab('keypad', 'stainless', fx0 + 0.1, fx1 - 0.25, [0, fy, kz], [0, fy - 0.14, kz - 0.03], 0.02, kSteel);
      if (hi) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) {
        const kx = fx0 + 0.14 + a * 0.032, t = 0.25 + b * 0.18;
        box('keypad.key.' + a + '.' + b, 'plastic', kx, kx + 0.024, fy - 0.14 * t - 0.012, fy - 0.14 * t + 0.008, kz - 0.03 * t + 0.009, kz - 0.03 * t + 0.016, 0.002, a === 2 && b < 3 ? lin([0xc83a32, 0xe8c030, 0x3a8a4a][b]) : kWhite);
      }
      box('shield', 'plastic', fx0 + 0.09, fx0 + 0.11, fy - 0.15, fy, kz + 0.002, kz + 0.11, 0.003, kDark);
      box('shield.top', 'plastic', fx0 + 0.11, fx1 - 0.26, fy - 0.15, fy, kz + 0.11, kz + 0.12, 0.003, kDark);
      // the card slot (with its green light), receipt slot, cash mouth, camera
      box('card', 'plastic', fx1 - 0.2, fx1 - 0.1, fy - 0.03, fy, kz + 0.06, kz + 0.1, 0.004, kDark);
      if (hi) box('card.light', 'screen', fx1 - 0.19, fx1 - 0.11, fy - 0.034, fy - 0.03, kz + 0.074, kz + 0.086, 0, lin(0x40d060), sharp);
      box('receipt', 'plastic', fx1 - 0.2, fx1 - 0.1, fy - 0.02, fy, kz - 0.02, kz + 0.01, 0.003, kDark);
      box('cash', 'iron', fx0 + 0.16, fx1 - 0.16, fy - 0.03, fy, zb + 0.12, zb + 0.18, 0.004, kDark);
      lathe('camera', 'glass', [(fx0 + fx1) / 2, fy, (sz1 + 0.03 + zt - 0.12) / 2], [0, -1, 0], [[0, 0.012], [0.008, 0.012], [0.012, 0.006]], 10, kDark, { as: { sharp: true } });
      probes.push({ name: 'top', size: 'h', value: H, range: KK[s.kind].h });
    } else if (s.kind === 'copier') {
      // a base of paper trays, the body, the glass under its lid, the sloped panel, the exit tray
      const zt = 0.95;
      box('body', 'powder', x0, x1, yf + 0.02, yb, 0.06, zt, 0.006, kBody);
      box('plinth', 'rubber', x0 + 0.02, x1 - 0.02, yf + 0.04, yb - 0.02, 0, 0.06, 0, kDark, sharp);
      for (let i = 0; i < 3; i++) {
        const z0 = 0.09 + i * 0.13;
        box('tray.' + i, 'powder', x0 + 0.02, x1 - 0.02, yf, yf + 0.02, z0, z0 + 0.115, 0.004, kBody.map((v) => v * 0.94));
        box('tray.' + i + '.pull', 'plastic', -0.08, 0.08, yf - 0.012, yf, z0 + 0.08, z0 + 0.1, 0.003, kDark);
      }
      box('glass', 'glass', x0 + 0.05, x1 - 0.12, yf + 0.06, yb - 0.08, zt, zt + 0.004, 0, kGlass, sharp);
      box('lid', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.04, yb - 0.02, zt + 0.004, zt + 0.1, 0.006, kBody);
      box('lid.feeder', 'powder', x0 + 0.06, x1 - 0.06, yf + 0.1, yb - 0.08, zt + 0.1, zt + 0.16, 0.01, kBody.map((v) => v * 0.9));
      tslab('panel', 'plastic', x0 + 0.04, x1 - 0.04, [0, yf + 0.04, zt + 0.02], [0, yf - 0.08, zt - 0.03], 0.03, lin(0x3a3c40));
      tslab('panel.screen', 'screen', x0 + 0.1, x0 + 0.32, [0, yf + 0.025, zt + 0.0], [0, yf - 0.06, zt - 0.03], 0.034, lin(0x2a5a8a), { sharp: true });
      box('tray.exit', 'powder', x1, x1 + 0.2, -0.15, 0.15, 0.55, 0.57, 0.004, kBody);
      box('tray.exit.post', 'powder', x1, x1 + 0.02, -0.12, 0.12, 0.45, 0.55, 0.003, kBody);
      if (hi) {
        // (up close: the front cover with its latch, sizes and levels on the paper drawers, keys and a
        // green start on the panel, originals in the feeder, copies in the tray, vents, a jam label)
        const kIn = kBody.map((v) => v * 0.55), kInk = lin(0x3a4048), kNm = kBody[0] < 0.3 ? kWhite : kInk, Pn = (f) => [0, yf + 0.04 - 0.12 * f, zt + 0.02 - 0.05 * f], key = (a, b, f0, f1, k, t = 0.036, mt = 'plastic', nm = 'panel.key') => tslab(nm, mt, a, b, Pn(f0), Pn(f1), t, k, { sharp: true });
        box('cover', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.006, yf + 0.0205, 0.49, 0.86, 0.004, kBody.map((v) => Math.min(1, v * 1.04))); box('cover.latch', 'plastic', x1 - 0.17, x1 - 0.06, yf + 0.0025, yf + 0.0065, 0.815, 0.837, 0.0015, kIn); F.words(m, 'cover.text', 'gloss', ['COPYWELL', 'DUPLEX 400', 'PAGEMATE'][Math.round(W * 1000) % 3], x0 + 0.13, 0.826, 0.02, yf + 0.0025, yf + 0.0065, kNm, { wide: 0.17, mid: 1 });
        for (let i = 0; i < 3; i++) { const z = 0.09 + i * 0.13 + 0.058; box('tray.card', 'paper', x0 + 0.05, x0 + 0.1, yf - 0.0025, yf + 0.0005, z - 0.02, z + 0.02, 0, kWhite, sharp); F.words(m, 'tray.text', 'paper', ['A3', 'B4', 'A4'][i], x0 + 0.075, z, 0.022, yf - 0.0055, yf - 0.002, kInk, { mid: 1 }); box('tray.level', 'plastic', x1 - 0.062, x1 - 0.052, yf - 0.0025, yf + 0.0005, z - 0.025, z + 0.025, 0, kDark, sharp); box('tray.level', 'plastic', x1 - 0.0605, x1 - 0.0535, yf - 0.0052, yf - 0.002, z - 0.023, z - 0.012 + i * 0.012, 0, lin(0xe8a03a), sharp); }
        const kx = x0 + 0.37; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) key(kx + c * 0.026, kx + c * 0.026 + 0.02, 0.14 + r * 0.2, 0.14 + r * 0.2 + 0.14, lin(0xc8ccd0)); key(kx + 0.095, kx + 0.13, 0.5, 0.86, lin(0x3aa84a)); key(kx + 0.095, kx + 0.13, 0.16, 0.36, lin(0xc83a2a));
        for (let i = 0; i < 4; i++) key(x0 + 0.112 + i * 0.05, x0 + 0.152 + i * 0.05, 0.24, 0.42, lin([0xe8eef4, 0x7ab0e0, 0xe8eef4, 0xf0c050][i]), 0.0388, 'screen', 'panel.view'); key(x0 + 0.112, x0 + 0.262, 0.52, 0.56, lin(0xc0d8ec), 0.0388, 'screen', 'panel.view'); key(x0 + 0.112, x0 + 0.222, 0.64, 0.68, lin(0xc0d8ec), 0.0388, 'screen', 'panel.view');
        // (the feeder's bed: a raised rim, originals between its guides)
        const a = x0 + 0.1, b = x1 - 0.16, c = yf + 0.15, d = yb - 0.12, zf = zt + 0.16; box('feeder.head', 'powder', x1 - 0.14, x1 - 0.07, yf + 0.11, yb - 0.09, zf - 0.001, zf + 0.0175, 0.006, kBody); box('feeder.paper', 'paper', a + 0.01, b + 0.024, c + 0.012, d - 0.012, zf - 0.0005, zf + 0.007, 0, kWhite, sharp); for (const [e, g] of [[c, c + 0.008], [d - 0.008, d]]) box('feeder.guide', 'plastic', a + 0.03, b, e, g, zf - 0.0005, zf + 0.0135, 0, kIn, sharp); for (let i = 0; i < 9; i++) box('feeder.line', 'paper', a + 0.04 + i * 0.026, a + 0.0435 + i * 0.026, c + 0.03, d - 0.03 - ((i * 5) % 3) * 0.03, zf + 0.0062, zf + 0.0098, 0, lin(0x8a8e98), sharp);
        for (let i = 0; i < 3; i++) box('copies.' + i, 'paper', x1 + 0.006 + i * 0.004, x1 + 0.176 + i * 0.004, -0.115 + (i % 2) * 0.008, 0.11 + (i % 2) * 0.008, 0.5695 + i * 0.004, 0.574 + i * 0.004, 0, lin([0xf4f2ea, 0xe8ecf2, 0xf8f6f0][i]), sharp); for (let i = 0; i < 7; i++) box('copies.line', 'paper', x1 + 0.035 + i * 0.018, x1 + 0.0385 + i * 0.018, -0.09, 0.085 - ((i * 7) % 3) * 0.02, 0.5812, 0.5848, 0, lin(0x8a8e98), sharp);
        for (let i = 0; i < 9; i++) box('vent', 'plastic', x0 - 0.0018, x0 + 0.0016, yb - 0.3, yb - 0.06, 0.62 + i * 0.022, 0.63 + i * 0.022, 0, kIn, sharp);
      }
      if (s.coinbox === 'yes') {
        // the coin box on a post beside it (left)
        const cx = x0 - 0.18;
        rod('coinbox.post', 'powder', [cx, 0, 0.03], [cx, 0, 0.85], 0.025, kDark, { n: 10 });
        lathe('coinbox.foot', 'powder', [cx, 0, 0], [0, 0, 1], [[0, 0.14], [0.02, 0.13], [0.03, 0.04]], N(14, 8), kDark);
        box('coinbox', 'powder', cx - 0.12, cx + 0.12, -0.1, 0.1, 0.85, 1.15, 0.008, kDark);
        box('coinbox.display', 'screen', cx - 0.08, cx + 0.08, -0.104, -0.1, 1.06, 1.11, 0, lin(0x6a1a1a), sharp);
        box('coinbox.coin', 'stainless', cx - 0.08, cx - 0.02, -0.112, -0.1, 0.94, 1.02, 0.003, kSteel);
        box('coinbox.cup', 'stainless', cx + 0.01, cx + 0.09, -0.112, -0.1, 0.88, 0.94, 0.004, kSteel);
      }
      probes.push({ name: 'height', size: 'h', value: H, range: KK.copier.h });
    } else {
      // a pedestal with a tilted touch screen, a printer slot under it; the photo printer adds an
      // output tray and a card reader
      const pw = W - 0.06;
      box('plinth', 'powder', x0, x1, yf, yb, 0, 0.06, 0.004, kDark);
      box('body', 'powder', -pw / 2, pw / 2, yf + 0.06, yb - 0.04, 0.06, H - 0.3, 0.008, kBody);
      box('body.head', 'powder', x0 + 0.01, x1 - 0.01, yf + 0.05, yb - 0.02, H - 0.3, H - 0.05, 0.01, kBody);
      box('screen', 'screen', x0 + 0.05, x1 - 0.05, yf + 0.04, yf + 0.05, H - 0.27, H - 0.07, 0, lin(0x2a5a8a), sharp);
      box('body.cap', 'powder', x0 + 0.01, x1 - 0.01, yf + 0.06, yb - 0.02, H - 0.05, H, 0.008, lin(s.kind === 'photo' ? 0x2f5fa8 : 0xc83a32));
      box('slot', 'iron', -0.1, 0.1, yf + 0.05, yf + 0.06, H - 0.42, H - 0.39, 0.002, kDark);
      if (hi) {
        // (its front dressed: what it is on the head's sides, a colored panel with its steps, a slip
        // in the slot; prints on show, or a card pad)
        const y0 = yf + 0.06, ph = s.kind === 'photo', kA = lin(ph ? 0x2f5fa8 : 0xc83a32), zt = ph ? H - 0.68 : H - 0.6, zb = zt - 0.34, a = -pw / 2 + 0.02, b = pw / 2 - 0.02, P = (n, mt, p, q, l, e, f, k) => box(n, mt, p, q, y0 - 0.0028 * l - 0.0004, y0 - 0.0028 * (l - 1) + 0.0004, e, f, 0, k, sharp);
        P('front', 'gloss', a, b, 1, zb, zt, kA.map((v) => v * 0.9)); F.words(m, 'front.text', 'gloss', ph ? 'PHOTOS' : 'TICKETS', 0, zt - 0.035, 0.04, y0 - 0.0062, y0 - 0.0024, kWhite, { wide: b - a - 0.03, mid: 1 });
        for (let i = 0; i < 3; i++) { const z = zt - 0.115 - i * 0.075; if (z - 0.03 < zb) break; lathe('front.step', 'gloss', [a + 0.035, y0 - 0.0024, z], [0, -1, 0], [[0, 0.018], [0.0034, 0.0175]], 18, kWhite); F.words(m, 'front.num', 'gloss', String(i + 1), a + 0.035, z, 0.02, y0 - 0.0092, y0 - 0.0054, kA, { mid: 1 }); for (const [q, w] of [[0.007, 1], [-0.007, 0.65]]) P('front.line', 'gloss', a + 0.065, a + 0.065 + (b - a - 0.085) * w, 2, z + q - 0.0024, z + q + 0.0024, kWhite); }
        for (const g of [-1, 1]) box('head.band', 'gloss', g > 0 ? x1 - 0.0115 : x0 + 0.0085, g > 0 ? x1 - 0.0085 : x0 + 0.0115, yf + 0.08, yb - 0.05, H - 0.21, H - 0.14, 0, kA, sharp);
        F.rim((p, q, e, f) => box('rim', 'plastic', p, q, yf + 0.0365, yf + 0.0505, e, f, 0, kDark, sharp), x0 + 0.043, x1 - 0.043, H - 0.277, H - 0.063, 0.0075);
        box('slot.lamp', 'lamp', 0.11, 0.122, yf + 0.0555, yf + 0.0605, H - 0.41, H - 0.4, 0, lin(0x5ae07a), sharp);
        if (ph) { const zz = H - 0.54; [[-0.095, 0xd87a4a], [-0.03, 0x4a8ab8], [0.035, 0x6aa05a]].forEach(([x, k], i) => { box('print.' + i, 'paper', x, x + 0.06, yf - 0.05 + i * 0.006, yf + 0.04, zz - 0.0005, zz + 0.0035, 0, kWhite, sharp); box('print.pic', 'paper', x + 0.005, x + 0.055, yf - 0.045 + i * 0.006, yf + 0.035, zz + 0.0028, zz + 0.0062, 0, lin(k), sharp); }); }
        else { box('slip', 'paper', -0.04, 0.04, yf + 0.02, yf + 0.052, H - 0.4075, H - 0.4035, 0, kWhite, sharp); box('pad', 'plastic', 0.03, 0.115, y0 - 0.022, y0 + 0.001, H - 0.56, H - 0.45, 0.005, kDark); box('pad.view', 'screen', 0.04, 0.105, y0 - 0.0252, y0 - 0.0215, H - 0.482, H - 0.46, 0, lin(0x9ad0b0), sharp); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box('pad.key', 'plastic', 0.0415 + c * 0.0225, 0.0575 + c * 0.0225, y0 - 0.0252, y0 - 0.0215, H - 0.5 - r * 0.0155, H - 0.489 - r * 0.0155, 0, lin(r === 3 ? [0xc83a2a, 0xe8c83a, 0x3aa84a][c] : 0xc8ccd0), sharp); }
      }
      if (s.kind === 'photo') {
        box('tray', 'plastic', -0.12, 0.12, yf - 0.06, yf + 0.06, H - 0.56, H - 0.54, 0.003, kDark);
        box('tray.side.0', 'plastic', -0.12, -0.11, yf - 0.06, yf + 0.06, H - 0.54, H - 0.5, 0.002, kDark);
        box('tray.side.1', 'plastic', 0.11, 0.12, yf - 0.06, yf + 0.06, H - 0.54, H - 0.5, 0.002, kDark);
        box('slot.card', 'plastic', 0.06, 0.16, yf + 0.04, yf + 0.06, H - 0.36, H - 0.32, 0.003, kDark);
      }
      probes.push({ name: 'height', size: 'h', value: H, range: KK[s.kind].h });
    }
    return Object.assign({ probes, clearance: { front: 0.9, back: 0, side: 0 } }, meta);
  }
})();
