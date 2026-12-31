// Service stations for the furniture catalog (INTERIORS_GUIDE.md section 6, new family 2): a
// floor-standing service unit (a base cabinet with doors, an open bay or a trash door, a top, an
// optional hutch shelf against the wall), modular by the kit on its top. One family, `station`:
//   server     restaurant or bar server station: a POS terminal on its stand, a cutlery bin, a glass
//              rack of upturned glasses, a napkin stack; bus tubs on the open bay's shelves below
//   condiment  cafe condiment bar: lids, a sleeve holder, two thermal milk carafes, a sweetener
//              caddy, stir sticks, a trash grommet with its flap in the top and a push flap below
//   coffee     convenience-store self-serve coffee: 2-3 brewers with an airpot under each head, cup
//              stacks in three sizes, a lid tray, a creamer dispenser, a small hot case on long runs
//   water      Japanese self-serve water and tea: a water dispenser, a hot-water pot, upturned cups
//              in a rack and a stack of cups (shokudo, ramen, famires)
//   host       host stand: a podium with a slanted top, a tablet and a reservation book on it, menus
//              standing in slots on the host's side (its open back, +y)
//   pos        a POS terminal alone on its stand, for a bar's service well or a cafe counter
//              (meta.mount 'counter': it stands at z 0, an interior sets it on a top)
//   drinkbar   a famires' self-serve drink bar (soda fountain station): the fountain tower with its
//              nozzles and levers over a drip grate, a hot-drink machine on a long run, cups upside
//              down in a rack and in stacks, a small bar sink with its gooseneck tap
//   salsa      a taqueria's salsa bar: an ice well in the top, crocks of salsa standing in the ice
//              with a ladle in each, a sneeze guard over them on two posts, souffle cups and lids
//   steam      a buffet's steam table, an island worked from both sides: a hot well in a stainless
//              top with full-size (12 x 20 in) pans of food in a row (two rows on a deep one), a
//              serving spoon in each, a double-sided sneeze guard over them (its low edges at most
//              13 in over the top, out past the pans: NSF/ANSI 2), a stack of plates at one end
//   trayreturn a fast-food tray return: a trash enclosure of one or two push-flap bins, the trays
//              stacked on its top
//   bus        a busing station by the kitchen door: two bus tubs on its top (dirty plates and cups in
//              one, cutlery soaking in gray water in the other), nested spare tubs in its open bay, a
//              scrap bin behind a push-flap door
//   buscart    a three-shelf bus cart on casters (polymer in the US, a stainless wagon in Japan): a
//              push handle at one end, a tub of dirty dishes on the top shelf, stacked tubs below
// Back toward the wall at +y, front (customers or staff) toward -y. No words, logos or brands.
// Loads after js/furnish-equipment.js (it borrows F.kitTools) and furnish.js (F.STAIN).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, scl, rbox } = K;
  const pick = F.pick;

  // per kind: width, depth, height (m). h is the top's height (the host stand's high front edge;
  // the POS terminal's overall height)
  const KIND = {
    server: { w: [0.9, 1.5], d: [0.55, 0.65], h: [0.9, 0.95] },
    condiment: { w: [0.9, 1.2], d: [0.55, 0.65], h: [0.84, 0.91] },
    coffee: { w: [1.2, 2.4], d: [0.6, 0.76], h: [0.86, 0.91] },
    water: { w: [0.6, 1.0], d: [0.5, 0.6], h: [0.8, 0.9] },
    host: { w: [0.5, 0.7], d: [0.4, 0.5], h: [1.1, 1.2] },
    pos: { w: [0.36, 0.42], d: [0.26, 0.34], h: [0.36, 0.45] },
    drinkbar: { w: [1.2, 2.4], d: [0.6, 0.75], h: [0.86, 0.91] },
    salsa: { w: [0.9, 1.5], d: [0.55, 0.7], h: [0.86, 0.91] },
    steam: { w: [1.5, 3.0], d: [0.75, 1.0], h: [0.86, 0.91] },
    trayreturn: { w: [0.6, 1.4], d: [0.5, 0.65], h: [0.9, 1.0] },
    bus: { w: [1.1, 1.5], d: [0.55, 0.65], h: [0.86, 0.91] },
    buscart: { w: [0.8, 1.05], d: [0.42, 0.55], h: [0.9, 1.0] },
  };
  const CAB = ['server', 'condiment', 'coffee', 'water', 'drinkbar', 'salsa', 'steam', 'trayreturn', 'bus'];
  const LAM = [0xe8dcc0, 0x1e1e20, 0xb8282a, 0x6a8ab0, 0xd0d2d0, 0x3a6a3a, 0x8a6a4a, 0xf0eee8];
  const LAM_JP = [0xeceae4, 0xd8dad8, 0xf2eee2, 0xc8ccd0];
  const WOOD = { oak: ['natural', 'honey', 'whiteoak', 'espresso'], walnut: ['walnut'], hinoki: ['hinoki'] };
  const woodOf = (style) => (style === 'shokudo' || style === 'ramen' ? 'hinoki' : style === 'hotel' || style === 'restaurant' ? 'walnut' : 'oak');

  F.family({
    id: 'station', name: 'Service stations', kind: 'station',
    budget: (s) => ({ l0: { server: 8000, condiment: 14000, coffee: 18000, water: 8000, host: 6500, pos: 600, drinkbar: 18000, salsa: 12000, steam: 20000, trayreturn: 6000, bus: 9000, buscart: 9000 }[s.kind], l1: { server: 800, condiment: 1000, coffee: 1800, water: 800, host: 400, pos: 100, drinkbar: 1800, salsa: 1200, steam: 1800, trayreturn: 600, bus: 900, buscart: 900 }[s.kind] }),
    bad: [{ kind: 'pos', finish: 'wood' }, { kind: 'pos', hutch: 'shelf' }, { kind: 'host', top: 'stainless' }, { kind: 'host', finish: 'stainless' }, { finish: 'stainless', top: 'wood' }, { finish: 'stainless', top: 'laminate' }],
    slots: {
      kind: Object.keys(KIND),
      finish: ['wood', 'laminate', 'stainless', 'black'],
      top: ['laminate', 'stone', 'stainless', 'wood'],
      hutch: ['none', 'shelf'],
      look: ['plain', 'lamps', 'coldbar', 'chafers'],
    },
    // look: a steam table's whole design (late: every piece placed before it was added rolls as it did)
    late: ['look'],
    dims: {
      w: (s) => KIND[s.kind].w,
      d: (s) => KIND[s.kind].d,
      h: (s) => KIND[s.kind].h,
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('look') && s.look !== 'plain' && s.kind !== 'steam') out.push('a design is a steam table\'s');
      if (def('finish')) {
        if (s.kind === 'pos' && !['black', 'laminate'].includes(s.finish)) out.push('a POS terminal is black or white plastic (black, laminate)');
        if (s.kind === 'host' && s.finish === 'stainless') out.push('a host stand is wood, laminate or black');
        if ((s.kind === 'drinkbar' || s.kind === 'salsa') && s.finish === 'wood') out.push('a drink bar or a salsa bar stands in the wet: laminate, stainless or black');
        if (s.kind === 'trayreturn' && s.finish === 'stainless') out.push('a tray return is a laminate, wood or black enclosure');
        if (s.kind === 'buscart' && !['black', 'stainless'].includes(s.finish)) out.push('a bus cart is polymer (black) or a stainless wagon');
        if (s.kind === 'bus' && s.finish === 'wood') out.push('a bus station takes wet tubs: laminate, stainless or black');
      }
      if (def('top')) {
        if (s.finish === 'stainless' && !['stainless', 'stone'].includes(s.top)) out.push('a stainless station has a stainless or stone top');
        if (s.kind === 'host' && s.top === 'stainless') out.push('a host stand\'s top is wood, laminate or stone');
        if (s.kind === 'pos' && s.top !== 'laminate') out.push('a POS terminal has no top (laminate as a placeholder)');
        if ((s.kind === 'salsa' || s.kind === 'steam') && s.top !== 'stainless') out.push('a salsa bar\'s or a steam table\'s top round its well is stainless');
        if (s.kind === 'trayreturn' && !['laminate', 'stone'].includes(s.top)) out.push('a tray return\'s top is laminate or stone');
        if (s.kind === 'drinkbar' && s.top === 'wood') out.push('a drink bar\'s top is laminate, stone or stainless (it is wet)');
        if (s.kind === 'buscart' && s.top !== 'stainless') out.push('a bus cart has no top (stainless as a placeholder)');
        if (s.kind === 'bus' && s.top === 'wood') out.push('a bus station\'s top is laminate, stone or stainless (it is wet)');
      }
      if (def('hutch') && !CAB.includes(s.kind) && s.hutch !== 'none') out.push('only a cabinet station carries a hutch shelf');
      if (def('hutch') && (s.kind === 'drinkbar' || s.kind === 'salsa') && s.hutch !== 'none') out.push('a drink bar\'s fountain or a salsa bar\'s guard stands where a hutch would');
      if (def('hutch') && s.kind === 'bus' && s.hutch !== 'none') out.push('a bus station\'s tubs are lifted off its top: no hutch over them');
      if (def('hutch') && (s.kind === 'steam' || s.kind === 'trayreturn') && s.hutch !== 'none') out.push('a steam table is an island (no wall behind it); a tray return\'s trays stand where a hutch would');
      return out;
    },
    styles: {
      diner: { kind: ['server', 'host', 'pos', 'condiment', 'bus'], finish: ['laminate', 'stainless'], top: ['laminate', 'stainless'] },
      cafe: { kind: ['condiment', 'pos', 'server'], finish: ['wood', 'laminate', 'black'], top: ['wood', 'stone', 'laminate'] },
      pub: { kind: ['server', 'pos', 'host'], finish: ['wood', 'black'], top: ['wood', 'stone', 'laminate'] },
      sportsbar: { kind: ['server', 'pos', 'host'], finish: ['black', 'wood', 'laminate'], top: ['stone', 'laminate', 'wood'] },
      restaurant: { kind: ['server', 'host', 'pos', 'bus'], finish: ['wood', 'black', 'laminate'], top: ['stone', 'wood', 'laminate'] },
      famires: { kind: ['server', 'water', 'host', 'pos', 'drinkbar', 'buscart'], finish: ['laminate', 'wood'], top: ['laminate', 'wood'] },
      drinkbar: { kind: ['drinkbar'], finish: ['laminate', 'stainless', 'black'], top: ['laminate', 'stone', 'stainless'], hutch: ['none'] },
      buffet: { kind: ['steam'], finish: ['stainless', 'laminate', 'black', 'wood'], top: ['stainless'], hutch: ['none'] },
      bus: { kind: ['bus', 'buscart'], finish: ['laminate', 'black', 'stainless'], top: ['laminate', 'stone', 'stainless'], hutch: ['none'] },
      wagon: { kind: ['buscart'], finish: ['stainless', 'black'], top: ['stainless'], hutch: ['none'] },
      fastfood: { kind: ['trayreturn'], finish: ['laminate', 'black', 'wood'], top: ['laminate', 'stone'], hutch: ['none'] },
      taqueria: { kind: ['salsa', 'server', 'pos'], finish: ['laminate', 'stainless', 'black'], top: ['stainless', 'laminate'] },
      konbini: { kind: ['coffee', 'pos'], finish: ['laminate', 'black', 'stainless'], top: ['laminate', 'stainless'], hutch: ['none'] },
      cstore: { kind: ['coffee', 'condiment', 'pos'], finish: ['laminate', 'black', 'stainless'], top: ['laminate', 'stainless', 'stone'] },
      shokudo: { kind: ['water', 'server'], finish: ['stainless', 'wood'], top: ['stainless', 'wood'] },
      ramen: { kind: ['water'], finish: ['stainless', 'wood', 'black'], top: ['stainless', 'wood'] },
      hotel: { kind: ['host', 'server', 'condiment', 'coffee'], finish: ['wood', 'black'], top: ['stone', 'wood'] },
    },
    palette(s, r) {
      const jp = ['konbini', 'shokudo', 'ramen', 'famires'].includes(s.style);
      return {
        wood: F.STAIN[pick(WOOD[woodOf(s.style)], r)],
        lam: jp ? pick(LAM_JP, r) : pick(LAM, r),
        topLam: jp ? pick(LAM_JP, r) : pick(LAM, r),
        stone: pick(['granite', 'marble'], r),
        kit: pick([0x1e1e20, 0xd8dadc], r),
        tub: pick([0x5a5c60, 0x2a2a2c, 0x7c8088], r),
        rack: pick([0x4a5058, 0x2a4a7a, 0x6a6e72], r),
        accent: pick([0x6e2a20, 0x2a3550, 0x1e1a18, 0x2f5a3a, 0x9a6236], r),
        cup: pick([0xc8862a, 0xe8e2d0, 0x9a5a2a, 0x3a6aa8], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      const cab = ['top', 'body', 'door', 'pull', s.finish === 'stainless' ? 'leg' : 'kick', s.hutch === 'shelf' && 'hutch.back', s.hutch === 'shelf' && 'hutch.shelf', s.hutch === 'shelf' && 'hutch.side'];
      switch (s.kind) {
        case 'server': return [...cab, 'shelf', 'tub', 'pos.screen', 'pos.stand', 'bin', 'cutlery', 'rack', 'glass', 'napkins'];
        case 'condiment': return [...cab, 'lids', 'sleeves', 'carafe', 'carafe.0.handle', 'carafe.0.lid', 'sweetener', 'stirs', 'trash', 'trash.flap', 'trash.door.flap'];
        case 'coffee': return [...cab, 'brewer', 'brewer.0.head', 'brewer.0.funnel', 'airpot', 'airpot.0.pump', 'cups', 'lids', 'creamer', 'creamer.tap', 'sweetener', 'stirs', s.w >= 2.0 && 'hotcase', s.w >= 2.0 && 'hotcase.glass', s.w >= 2.0 && 'hotcase.goods'];
        case 'water': return [...cab, 'dispenser', 'dispenser.jar', 'dispenser.tap', 'urn', 'urn.lid', 'urn.spout', 'rack', 'cup', 'cups'];
        case 'drinkbar': return [...cab, 'tower', 'tower.panel', 'nozzle', 'lever', 'drip', 'drip.grate', 'cups', 'sink', 'sink.tap', s.w >= 1.66 && 'brewer'];
        case 'salsa': return [...cab, 'well', 'ice', 'crock', 'crock.0.salsa', 'ladle', 'guard', 'guard.post', 'cups'];
        case 'steam': return [...cab, ...({ lamps: ['plates', 'guard', 'guard.post', 'well', 'pan', 'pan.0.food', 'spoon', 'canopy', 'lamp', 'lamp.0.bulb'], coldbar: ['plates', 'guard', 'guard.post', 'well', 'ice', 'crock', 'crock.0.salad', 'tongs', 'guard.ridge'], chafers: ['plates', 'guard', 'guard.post', 'chafer', 'chafer.0.stand', 'chafer.0.burner', 'chafer.0.food', 'chafer.1.lid', 'guard.shelf'] }[s.look] || ['well', 'pan', 'pan.0.food', 'spoon', 'guard', 'guard.post', 'guard.ridge', 'plates'])];
        case 'trayreturn': return [...cab.filter((q) => q !== 'door' && q !== 'pull'), 'trash.door', 'trash.door.flap', 'tray'];
        case 'bus': return [...cab.filter((q) => q !== 'door'), 'shelf', 'tub', 'trash.door', 'trash.door.flap', 'bus.tub', 'bus.tub.0.plate', 'bus.tub.1.water', 'bus.tub.1.cutlery'];
        case 'buscart': return ['shelf', 'post', 'caster', 'handle', 'handle.grip', 'tub', 'tub.0.plate', 'plate'];
        case 'host': return ['base', 'body', 'frame', 'field', 'crown', 'plate', 'top', 'top.lip', 'screen', 'screen.face', 'book', 'shelf', 'menu', 'slot'];
        default: return ['base', 'stand', 'stand.hinge', 'screen', 'screen.face', 'reader'];
      }
    },
    build: (s, lod, m) => buildStation(s, lod, m),
  });

  function buildStation(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, openBox } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const SH = F.SHARP, J = { as: { joint: true } };
    const kS = lin(F.STEEL), kC = lin(F.CHROME), kDark = lin(0x1e1e20), kWhite = lin(0xf2f0ea), kGlass = lin(0xdce8ea), kPaper = lin(0xf6f4ee);
    const kKit = lin(s.colors.kit), kitMat = s.colors.kit === 0x1e1e20 ? 'powder' : 'stainless';
    const probes = [];
    const ob = (name, mat, c, e1, h1, e2, h2, e3, h3, r, k, o = {}) => m.as(name, mat, () => rbox(m, c, e1, h1, e2, h2, e3, h3, hi ? r : 0, k), Object.assign({ joint: true }, o));

    // ---- the small kit, each standing on z0 at (x, y) ---------------------------------------------
    // a stack of nested cups, mouth up, rims showing every few centimeters
    const cupStack = (name, mat, x, y, z0, r, h, k) => {
      const ch = Math.min(h, r * 2.3), prof = [[0, r * 0.72], [ch - 0.004, r]];
      if (hi) {
        const nr = Math.min(6, Math.floor((h - ch) / 0.025)), st = nr ? (h - ch) / nr : 0;
        for (let i = 0; i < nr; i++) { const z = ch + i * st; prof.push([z - 0.002, r + 0.0006], [z, r + 0.0025], [z + 0.003, r + 0.0025], [z + 0.005, r + 0.0006]); }
      }
      prof.push([h - 0.003, r + 0.0006], [h, r + 0.0025]);
      lathe(name, mat, [x, y, z0], [0, 0, 1], prof, N(14, 8), k);
    };
    // a stack of lids, a ridge every 8 mm, domed on top
    const lidStack = (name, x, y, z0, r, h, k) => {
      const prof = [[0, r - 0.003]];
      if (hi) for (let z = 0.006; z < h - 0.008; z += 0.014) prof.push([z, r], [z + 0.002, r + 0.0015], [z + 0.004, r]);
      else prof.push([0.004, r]);
      prof.push([h, r], [h + 0.008, r * 0.55]);
      lathe(name, 'plastic', [x, y, z0], [0, 0, 1], prof, N(16, 8), k);
    };
    // an upturned glass or tumbler (mouth down)
    const upturned = (name, mat, x, y, z0, r, h, k, o) => lathe(name, mat, [x, y, z0], [0, 0, 1], [[0, r], [h * 0.9, r * 0.82], [h, r * 0.78]], N(12, 6), k, o);
    // a thermal carafe: a steel body, a black pour lid with its spout to the front, a handle at the back
    const carafe = (name, x, y, z0, h) => {
      const zl = z0 + h * 0.74;
      lathe(name, 'stainless', [x, y, z0], [0, 0, 1], [[0, 0.054], [0.008, 0.06], [h * 0.68, 0.06], [h * 0.74, 0.05]], N(18, 8), kS);
      lathe(name + '.lid', 'plastic', [x, y, zl], [0, 0, 1], [[0, 0.05], [h * 0.14, 0.044], [h * 0.22, 0.024], [h * 0.26, 0.014]], N(16, 6), kDark);
      if (hi) rod(name + '.spout', 'plastic', [x, y - 0.035, zl + 0.03], [x, y - 0.066, zl + 0.036], 0.009, kDark, { n: 8 });
      for (const [z, j] of [[z0 + h * 0.2, 0], [zl + 0.02, 1]]) rod(name + '.handle.' + j, 'plastic', [x, y + 0.055, z], [x, y + 0.095, z], 0.008, kDark, { n: N(8, 4) });
      rod(name + '.handle', 'plastic', [x, y + 0.095, z0 + h * 0.2 - 0.004], [x, y + 0.095, zl + 0.024], 0.011, kDark, { n: N(10, 4) });
    };
    // an airpot: a black foot ring, the steel body, the pump head with its plunger, the spout forward
    const airpot = (name, x, y, z0, h) => {
      lathe(name + '.base', 'plastic', [x, y, z0], [0, 0, 1], [[0, 0.08], [0.03, 0.084]], N(18, 8), kDark);
      lathe(name, 'stainless', [x, y, z0 + 0.03], [0, 0, 1], [[0, 0.08], [h - 0.1, 0.08]], N(18, 8), kS);
      const zp = z0 + h - 0.07;
      lathe(name + '.pump', 'plastic', [x, y, zp], [0, 0, 1], [[0, 0.078], [0.03, 0.072], [0.05, 0.045]], N(18, 8), kDark);
      box(name + '.pump.plunger', 'plastic', x - 0.03, x + 0.03, y - 0.05, y + 0.03, zp + 0.05, z0 + h, 0.004, kDark);
      rod(name + '.spout', 'plastic', [x, y - 0.07, zp + 0.025], [x, y - 0.108, zp + 0.005], 0.011, kDark, { n: N(10, 4) });
    };
    // a sweetener caddy: a low open box with packets standing in it in their colors
    const sweetener = (name, x, y, z0, w, d, h) => {
      openBox(name, 'plastic', x - w / 2, x + w / 2, y - d / 2, y + d / 2, z0, z0 + h, kWhite, { t: 0.004 });
      const n = 4, t = 0.004, gw = (w - 2 * t - 0.002 * (n + 1)) / n;
      [0xe878a0, 0x5a8ad8, 0xf0d040, 0xf6f4ee].forEach((c, j) => {
        const a = x - w / 2 + t + 0.002 + j * (gw + 0.002);
        if (hi) box(name + '.packets.' + j, 'paper', a, a + gw, y - d / 2 + t + 0.002, y + d / 2 - t - 0.002, z0 + t, z0 + h + 0.012, 0, lin(c), SH);
      });
    };
    // stir sticks standing in a cup
    const stirs = (name, x, y, z0, h) => {
      lathe(name, 'plastic', [x, y, z0], [0, 0, 1], [[0, 0.028], [h * 0.6, 0.033]], N(14, 6), kDark);
      lathe(name + '.sticks', 'pine', [x, y, z0 + h * 0.6 - 0.006], [0, 0, 1], [[0, 0.025], [h * 0.4 + 0.006, 0.027]], N(12, 6), lin(0xe8d4a8));
    };
    // a POS terminal: a weighted base, a neck to a hinge, the tilted touchscreen, a card reader on its side
    function posUnit(pre, ox, oy, oz, w, d, h, kP) {
      const t = 0.33, ct = Math.cos(t), st = Math.sin(t), hd = 0.018, hw = w / 2 - 0.026;
      const hs = Math.min(0.14, (h - 0.075 - 2 * hd * st) / (2 * ct));
      const up = [0, st, ct], nrm = [0, -ct, st];
      const c = [ox, oy + 0.01, oz + h - hs * ct - hd * st];
      const bw = Math.min(0.1, w * 0.3);
      box(pre + 'base', 'plastic', ox - bw, ox + bw, oy - d / 2, oy + d / 2, oz, oz + 0.022, 0.006, kP);
      const back = add(c, scl(nrm, -hd));
      rod(pre + 'stand', 'plastic', [ox, oy + 0.06, oz + 0.016], add(back, scl(nrm, 0.004)), 0.018, kP, { n: N(12, 6) });
      if (hi) lathe(pre + 'stand.hinge', 'plastic', add(back, [-0.04, 0.008 * ct, -0.008 * st]), [1, 0, 0], [[0, 0.016], [0.08, 0.016]], N(12, 6), kP);
      ob(pre + 'screen', 'plastic', c, [1, 0, 0], hw, nrm, hd, up, hs, 0.006, kP);
      ob(pre + 'screen.face', 'screen', add(c, scl(nrm, hd - 0.002)), [1, 0, 0], hw - 0.014, nrm, 0.0035, up, hs - 0.014, 0, lin(hi ? 0x2a3a4e : 0x4a6a8a), { sharp: true });
      if (hi) {
        // the order screen: a bar across the top, a ticket column at the left, a grid of item keys
        const fc = add(c, scl(nrm, hd + 0.0015 + 0.001)), tile = (nm, u, v, hu, hv, hex) => ob(pre + 'screen.face.' + nm, 'screen', add(add(fc, [u, 0, 0]), scl(up, v)), [1, 0, 0], hu, nrm, 0.001, up, hv, 0, lin(hex), { sharp: true, solid: false });
        const iu = hw - 0.02, iv = hs - 0.02;
        tile('bar', 0, iv - 0.008, iu, 0.008, 0x3a5878);
        tile('ticket', -iu + iu * 0.3, -0.008, iu * 0.3, iv - 0.016, 0xc8ccd0);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
          const kw = (iu * 1.4 - 0.012) / 3, kh = (2 * iv - 0.03 - 0.012) / 3;
          tile('key.' + i + '.' + j, -iu + iu * 0.6 + 0.006 + kw / 2 + i * (kw + 0.006), iv - 0.022 - kh / 2 - j * (kh + 0.006), kw / 2, kh / 2, [0x3a6a9a, 0x4a7a52, 0xa8763a, 0x9a4a4a, 0x5e5490][(i + j * 3) % 5]);
        }
      }
      ob(pre + 'reader', 'plastic', add(c, [hw + 0.011, 0, 0]), [1, 0, 0], 0.011, nrm, hd * 0.9, up, hs * 0.5, 0.003, kDark);
      if (hi) ob(pre + 'reader.slot', 'rubber', add(c, [hw + 0.0115, 0, 0]), [1, 0, 0], 0.0025, nrm, hd * 0.95, up, hs * 0.45, 0, lin(0x0a0a0a), { sharp: true });
    }

    // ---- a POS terminal alone ------------------------------------------------------------------------
    if (s.kind === 'pos') {
      posUnit('', 0, 0, 0, W, D, H, lin(s.finish === 'black' ? 0x26272a : 0xe8e6e0));
      probes.push({ name: 'height', size: 'h', value: H, range: KIND.pos.h });
      return { probes, mount: 'counter', clearance: { front: 0.45, back: 0, side: 0.05 } };
    }

    // ---- materials of the station ------------------------------------------------------------------
    const wMat = woodOf(s.style);
    const fin = { wood: [wMat, lin(s.colors.wood)], laminate: ['gloss', lin(s.colors.lam === 0x1e1e20 ? 0x3c3e44 : s.colors.lam)], stainless: ['stainless', kS], black: ['powder', lin(0x3a3b40)] }[s.finish];
    const [bMat, kB] = fin;
    const topSpec = { wood: [wMat, lin(s.colors.wood), 0.035, 0.005], laminate: ['gloss', lin(s.kind === 'host' && s.finish === 'wood' ? 0x3c3e44 : s.colors.topLam), 0.03, 0.002], stone: [s.colors.stone, lin(0xffffff), 0.03, 0.004], stainless: ['stainless', kS, 0.025, 0.003] }[s.top];
    const [tMat, kT, topT, tR] = topSpec;
    const grain = (axis, fn) => (s.finish === 'wood' ? K.wood(m, axis, fn) : fn());

    // a gray bus tub (20 x 15 x 7 in) standing at z0 centered at (x, y); what is in it: 'dirty'
    // (plates stacked with scraps on the top one, a cup on its side, a glass), 'soak' (gray water,
    // cutlery standing in it), 'nest' (n more tubs nested in it, their rims showing), or nothing
    const busTub = (name, x, y, z0, tw, td, th, what, n = 0) => {
      const kTub = lin(s.colors.tub), a = x - tw / 2, b = x + tw / 2, c = y - td / 2, d = y + td / 2;
      openBox(name, 'plastic', a, b, c, d, z0, z0 + th, kTub, { t: 0.005, floorT: 0.005, r: 0.002 });
      if (!hi) return;
      if (what === 'nest') for (let i = 1; i <= n; i++) box(name + '.rim.' + i, 'plastic', a - 0.004, b + 0.004, c - 0.004, d + 0.004, z0 + th + 0.012 * (i - 1), z0 + th + 0.012 * i, 0.002, kTub);
      if (what === 'dirty') {
        const pr = Math.min(0.11, td / 2 - 0.02), px = a + 0.02 + pr;
        for (let q = 0; q < 3; q++) lathe(name + '.plate.' + q, 'china', [px + q * 0.006, y, z0 + 0.005 + q * 0.012], [0, 0, 1], [[0, pr * 0.55], [0.012, pr]], 20, kWhite);
        // (scraps on the top plate: a smear of sauce, a crust)
        lathe(name + '.plate.scraps', 'food', [px + 0.022, y + 0.02, z0 + 0.005 + 3 * 0.012], [0, 0, 1], [[0, 0.035], [0.006, 0.028]], 12, lin(pick([0xa8502a, 0xc8a050, 0x8a3a1e], R)));
        // a mug on its side and a glass standing, in the free end
        const gx = b - 0.06;
        lathe(name + '.glass', 'glass', [gx, y - td / 4 + 0.01, z0 + 0.005], [0, 0, 1], [[0, 0.03], [0.12, 0.036]], 12, kGlass, { as: { solid: false } });
        lathe(name + '.mug', 'china', [gx - 0.05, y + td / 4 - 0.005, z0 + 0.005 + 0.04], [1, 0, 0], [[0, 0.04], [0.09, 0.04]], 14, kWhite);
      }
      if (what === 'soak') {
        box(name + '.water', 'gloss', a + 0.006, b - 0.006, c + 0.006, d - 0.006, z0 + 0.006, z0 + th * 0.6, 0, lin(0x6a6c60), { as: { sharp: true, solid: false } });
        for (let q = 0; q < 7; q++) {
          const cx = a + 0.06 + ((tw - 0.12) * q) / 6, cy = y + ((q * 37) % 5 - 2) * 0.02;
          rod(name + '.cutlery.' + q, 'stainless', [cx, cy, z0 + 0.008], [cx + 0.03, cy + 0.02, z0 + th + 0.015], 0.004, kS, { n: 6 });
        }
      }
    };

    // ---- the bus cart: three shelves on four posts and casters, a push handle at the +x end -------
    if (s.kind === 'buscart') {
      const steelC = s.finish === 'stainless', cMat = steelC ? 'stainless' : 'plastic', kCt = steelC ? kS : lin(0x2a2b2e);
      const sx0 = x0 + 0.01, sx1 = x1 - 0.01, hx = sx1 - 0.034, zt = H - 0.13, zs = [0.17, (0.17 + zt) / 2, zt], tt = steelC ? 0.012 : 0.03, lip = steelC ? 0.03 : 0.045;
      const pr = steelC ? 0.0125 : 0.018, px0 = sx0 + 0.04, px1 = sx1 - 0.04, py0 = yf + 0.04, py1 = yb - 0.04;
      // casters under the posts
      for (const [x, y, i] of T.corners(px0, px1, py0, py1)) {
        lathe('caster.' + i + '.wheel', 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [0.012, 0.036], [0.05, 0.036], [0.062, 0.03]], N(12, 6), kDark);
        box('caster.' + i, 'chrome', x - 0.024, x + 0.024, y - 0.022, y + 0.022, 0.06, zs[0] - tt + 0.002, N(0.003, 0), kC);
      }
      // the shelves: a tray with a lip all round, its floor tt thick
      // (L1: the tray's floor alone, what stands on it clear of it)
      zs.forEach((z, j) => (hi ? openBox('shelf.' + j, cMat, sx0, sx1, yf, yb, z - tt, z + lip, kCt, { t: steelC ? 0.006 : 0.012, floorT: tt, r: steelC ? 0 : 0.004 }) : box('shelf.' + j, cMat, sx0, sx1, yf, yb, z - tt, z, 0, kCt, SH)));
      // the posts from the bottom shelf's floor to the top shelf's lip
      for (const [x, y, i] of T.corners(px0, px1, py0, py1)) for (let j = 0; j < 2; j++) rod('post.' + i + '.' + j, cMat, [x, y, zs[j]], [x, y, zs[j + 1] - tt], pr, kCt, { n: N(12, 6) });
      // the handle: two uprights at the +x end, a grip across their tops
      for (const y of [py0 + 0.03, py1 - 0.03]) {
        rod('handle.' + (y < 0 ? 0 : 1), cMat, [hx, y, zt], [hx, y, H - 0.016], 0.014, kCt, { n: N(10, 5) });
      }
      rod('handle.grip', steelC ? 'stainless' : 'rubber', [hx, py0 + 0.03, H - 0.016], [hx, py1 - 0.03, H - 0.016], 0.016, steelC ? kS : kDark, { n: N(12, 6) });
      // on the shelves: a tub of dirty dishes on top, an empty one in the middle, nested tubs below
      // (the tubs between the corner posts)
      const tw = Math.min(0.51, px1 - px0 - 2 * pr - 0.02), td = Math.min(0.38, py1 - py0 - 2 * pr - 0.02), tc = px0 + pr + 0.01 + tw / 2;
      busTub('tub.0', tc, 0, zt, tw, td, 0.18, 'dirty');
      if (zs[2] - zs[1] - tt >= 0.2) busTub('tub.1', tc, 0, zs[1], tw, td, Math.min(0.18, zs[2] - zs[1] - tt - 0.02), 'soak');
      busTub('tub.2', tc, 0, zs[0], tw, td, Math.min(0.18, zs[1] - zs[0] - tt - 0.06), 'nest', 2);
      // (a stainless wagon's top shelf: a stack of bowls beside the tub, the way Japanese staff clear)
      if (steelC && px1 - pr - (tc + tw / 2) >= 0.17) {
        const bx = (tc + tw / 2 + px1 - pr) / 2;
        lathe('plate.bowls', 'china', [bx, 0, zt], [0, 0, 1], [[0, 0.04], [0.05, 0.07], [0.12, 0.075]], N(16, 8), kWhite);
      } else if (px1 - pr - (tc + tw / 2) >= 0.14) {
        const bx = (tc + tw / 2 + px1 - pr) / 2;
        lathe('plate.stack', 'china', [bx, 0, zt], [0, 0, 1], hi ? [[0, 0.05], [0.004, 0.06], [0.08, 0.06]] : [[0, 0.06], [0.08, 0.06]], N(16, 8), kWhite);
      }
      probes.push({ name: 'height', size: 'h', value: H, range: KIND.buscart.h });
      return { probes, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0.3 } };
    }

    // ---- the host stand ---------------------------------------------------------------------------
    if (s.kind === 'host') {
      const t = 0.025, dz = Math.min(0.12, D * 0.25), a = Math.atan(dz / D), sa = Math.sin(a), ca = Math.cos(a), ta = Math.tan(a);
      const zTop = (y) => H - (y - yf - (sa * t) / 2) * ta, zBot = (y) => H - ca * t - (y - yf + (sa * t) / 2) * ta;
      const bx0 = x0 + 0.02, bx1 = x1 - 0.02, by0 = yf + 0.02, by1 = yb - 0.02, zb = 0.06, pt = 0.02;
      box('base', s.finish === 'wood' ? wMat : bMat, x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, 0, zb, 0.004, s.finish === 'laminate' ? lin(0x2a2a2c) : kB);
      const side = (name, xa, xb, ya, yb2) => grain([0, 0, 1], () => T.prism(name, bMat, [[ya, zb], [yb2, zb], [yb2, zBot(yb2)], [ya, zBot(ya)]], xa, xb, 0.003, kB, { axis: 'x' }));
      side('body.side.0', bx0, bx0 + pt, by0, by1);
      side('body.side.1', bx1 - pt, bx1, by0, by1);
      grain([0, 0, 1], () => box('body.front', bMat, bx0 + pt, bx1 - pt, by0, by0 + pt, zb, zBot(by0 + pt), 0.003, kB));
      // its face to the guests: a deep frieze with a small plate on it, corner posts and a foot rail
      // standing proud, and between them raised panels, reeds or lapped boards; the sides framed to match
      const ql = 0.014, sw0 = 0.05, zf = zBot(by0), fz = zf - 0.15, look = (s.colors.seed | 0) % 3;
      const up = (n, xa, xb, za, zb2, y = by0 - ql) => grain([0, 0, 1], () => box(n, bMat, xa, xb, y, by0, za, zb2, 0.003, kB)), across = (n, xa, xb, za, zb2, y = by0 - ql) => grain([1, 0, 0], () => box(n, bMat, xa, xb, y, by0, za, zb2, 0.003, kB));
      if (hi) {
        const fa = bx0 + sw0, fb = bx1 - sw0, z0 = zb + 0.08, z1 = fz - 0.006;
        up('frame.post.0', bx0 - ql, fa, zb, zf); up('frame.post.1', fb, bx1 + ql, zb, zf);
        across('frame.frieze', fa, fb, fz, zf); across('frame.foot', fa, fb, zb, zb + 0.074);
        if (look === 0) {
          const n = fb - fa > 0.44 ? 2 : 1, pw = (fb - fa - 0.03 * (n - 1)) / n;
          if (n > 1) up('frame.mullion', (fa + fb) / 2 - 0.015, (fa + fb) / 2 + 0.015, zb + 0.074, fz);
          for (let i = 0; i < n; i++) { const c = fa + pw / 2 + i * (pw + 0.03); m.as('field.' + i, bMat, () => grain([0, 0, 1], () => F.slab(m, { o: [c, by0, (z0 + z1) / 2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, F.densify([[-pw / 2 + 0.01, -(z1 - z0) / 2 + 0.004], [pw / 2 - 0.01, -(z1 - z0) / 2 + 0.004], [pw / 2 - 0.01, (z1 - z0) / 2 - 0.004], [-pw / 2 + 0.01, (z1 - z0) / 2 - 0.004]], 0.25), 0, 0.011, 0.004, kB, { nE: 1, nT: 1, inset: 0.03 })), { joint: true }); }
        } else if (look === 1) {
          const n = Math.floor((fb - fa) / 0.03), st = (fb - fa) / n;
          for (let i = 0; i < n; i++) up('field.' + i, fa + st * i + 0.004, fa + st * (i + 1) - 0.004, z0 - 0.004, z1 + 0.004, by0 - 0.009);
        } else {
          const n = Math.round((z1 - z0) / 0.09), st = (z1 - z0) / n;
          for (let i = 0; i < n; i++) across('field.' + i, fa + 0.001, fb - 0.001, z0 + st * i + 0.002, z0 + st * (i + 1) - 0.002, by0 - 0.007);
        }
        grain([1, 0, 0], () => box('crown', bMat, bx0 - ql - 0.003, bx1 + ql + 0.003, by0 - ql - 0.004, by0 - 0.004, zf - 0.022, zf + 0.001, 0.003, kB));
        for (const j of [0, 1]) {
          const xa = j ? bx1 : bx0 - ql, xb = xa + ql, post = (n, ya, yb2, lo, top) => grain([0, 0, 1], () => T.prism('frame.side.' + j + '.' + n, bMat, [[ya, lo], [yb2, lo], [yb2, top(yb2)], [ya, top(ya)]], xa, xb, 0, kB, { axis: 'x' }));
          post('a', by0, by0 + sw0, zb, zBot); post('b', by1 - sw0, by1, zb, zBot);
          post('foot', by0 + sw0, by1 - sw0, zb, () => zb + 0.074);
          grain([0, 1, 0], () => T.prism('frame.side.' + j + '.head', bMat, [[by0 + sw0, zBot(by0 + sw0) - 0.07], [by1 - sw0, zBot(by1 - sw0) - 0.07], [by1 - sw0, zBot(by1 - sw0)], [by0 + sw0, zBot(by0 + sw0)]], xa, xb, 0, kB, { axis: 'x' }));
        }
        // the plate: brass or white on black
        const brass = (s.colors.seed | 0) % 2, eats = ['diner', 'pub', 'sportsbar', 'restaurant'].includes(s.style), says = eats && (s.colors.seed | 0) % 5 < 4 ? ['PLEASE WAIT', 'TO BE SEATED'] : ['WELCOME'];
        const pw = Math.min(0.32, fb - fa - 0.04), ph = 0.086, zc = fz + 0.064, yp = by0 - ql - 0.0035, kInk = brass ? lin(0x2c2418) : lin(0xf4efe2);
        box('plate', brass ? 'brass' : 'plastic', -pw / 2, pw / 2, yp, by0 - ql, zc - ph / 2, zc + ph / 2, 0, brass ? lin(0xf0d088) : lin(0x34353a), SH);
        says.forEach((w, i) => F.flatWords(m, 'plate.words.' + i, 'gloss', w, { o: [0, yp, zc + (says.length > 1 ? 0.019 - i * 0.038 : 0)], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, says.length > 1 ? 0.025 : 0.04, kInk, { mid: 1, wide: pw - 0.03 }));
      }
      // a floor and a shelf inside the open back
      grain([1, 0, 0], () => box('shelf.0', bMat, bx0 + pt, bx1 - pt, by0 + pt, by1, zb, zb + 0.02, 0.002, kB));
      const zm = Math.min(0.55, zBot(by1) - 0.38);
      grain([1, 0, 0], () => box('shelf.1', bMat, bx0 + pt, bx1 - pt, by0 + pt, by1, zm, zm + 0.02, 0.002, kB));
      // the slanted top with a pencil ledge along its low (host's) edge
      const topFn = () => T.tslab('top', tMat, x0, x1, [0, yf, H - (ca * t) / 2], [0, yb, H - (ca * t) / 2 - D * ta], t, kT);
      if (s.top === 'wood') K.wood(m, [1, 0, 0], topFn); else topFn();
      box('top.lip', tMat, x0 + 0.01, x1 - 0.01, yb - 0.02, yb - 0.002, zTop(yb) - 0.006, zTop(yb - 0.02) + 0.016, 0.003, kT, J);
      // on the top: a tablet and a reservation book lying on the slope
      const v = [0, ca, -sa], wN = [0, sa, ca], on = (x, y, hz) => add([x, y, zTop(y)], scl(wN, hz));
      const ty = yf + D * 0.5;
      ob('screen', 'plastic', on(x0 + W * 0.3, ty, 0.005), [1, 0, 0], Math.min(0.12, W * 0.22), v, 0.085, wN, 0.005, 0.003, kDark);
      if (hi) ob('screen.face', 'screen', on(x0 + W * 0.3, ty, 0.009), [1, 0, 0], Math.min(0.12, W * 0.22) - 0.01, v, 0.075, wN, 0.0018, 0, lin(0x3a5a7a), { sharp: true });
      if (hi) rod('pen', 'plastic', on(-0.07, yb - 0.026, 0.0045), on(0.07, yb - 0.026, 0.0045), 0.0045, lin(0x2a3a6a), { n: 6 });
      const bkx = x1 - Math.min(0.16, W * 0.26) - 0.03;
      ob('book', 'leather', on(bkx, ty, 0.011), [1, 0, 0], Math.min(0.16, W * 0.26) * 0.75, v, 0.11, wN, 0.011, 0.003, lin(s.colors.accent));
      if (hi) ob('book.pages', 'paper', on(bkx + 0.004, ty, 0.011), [1, 0, 0], Math.min(0.16, W * 0.26) * 0.75, v, 0.105, wN, 0.008, 0, kPaper, { sharp: true });
      // menus standing in slots on the upper shelf, a stack lying on the floor
      const iw = bx1 - bx0 - 2 * pt, nSlot = Math.max(2, Math.floor(iw / 0.14));
      const sw = iw / nSlot;
      for (let i = 1; i < nSlot; i++) { const x = bx0 + pt + i * sw; box('slot.' + i, bMat, x - 0.004, x + 0.004, by0 + pt + 0.02, by1, zm + 0.02, zm + 0.14, 0.002, kB); }
      for (let i = 0; i < nSlot; i++) {
        const nmn = hi ? 3 : 1, gx = bx0 + pt + i * sw;
        for (let j = 0; j < nmn; j++) {
          const xm = hi ? gx + 0.012 + j * 0.016 : gx + 0.01;
          box('menu.' + i + '.' + j, 'leather', xm, xm + (hi ? 0.012 : sw - 0.02), by0 + pt + 0.03, by1 - 0.01, zm + 0.02, zm + 0.34, 0.002, lin(s.colors.accent));
        }
      }
      if (hi) box('menu.stack', 'leather', bx0 + pt + 0.04, bx0 + pt + 0.04 + Math.min(0.24, iw - 0.08), by0 + pt + 0.04, by1 - 0.01, zb + 0.02, zb + 0.07, 0.003, lin(s.colors.accent));
      probes.push({ name: 'top height', size: 'h', value: H, range: KIND.host.h });
      return { probes, mount: 'floor', clearance: { front: 1.2, back: 0.75, side: 0.3 } };
    }

    // ---- the cabinet: a toe kick (or stainless legs), sides, back, floor, dividers, doors, the top
    const t = 0.018, cx0 = x0 + 0.015, cx1 = x1 - 0.015, cyf = yf + 0.045, cyb = yb, under = H - topT;
    const steel = s.finish === 'stainless', zb = steel ? 0.15 : 0.1;
    if (steel) {
      const n = W > 1.6 ? 3 : 2, pts = [];
      for (let i = 0; i < n; i++) { const x = cx0 + 0.05 + ((cx1 - cx0 - 0.1) * i) / (n - 1); pts.push([x, cyf + 0.05], [x, cyb - 0.06]); }
      pts.forEach(([x, y], i) => {
        lathe('leg.' + i + '.foot', 'stainless', [x, y, 0], [0, 0, 1], [[0, 0.012], [0.012, 0.022], [0.045, 0.022]], N(12, 6), kS);
        rod('leg.' + i, 'stainless', [x, y, 0.04], [x, y, zb], 0.019, kS, { n: N(12, 6) });
      });
    } else box('kick', 'vinyl', cx0 + 0.01, cx1 - 0.01, cyf + 0.05, cyb - 0.012, 0, zb, 0.003, lin(0x1e1e20));
    grain([0, 0, 1], () => {
      box('body.side.0', bMat, cx0, cx0 + t, cyf, cyb, zb, under, 0.003, kB);
      box('body.side.1', bMat, cx1 - t, cx1, cyf, cyb, zb, under, 0.003, kB);
      box('body.back', bMat, cx0 + t, cx1 - t, cyb - t, cyb, zb, under, 0.002, kB);
    });
    grain([1, 0, 0], () => box('body.floor', bMat, cx0 + t, cx1 - t, cyf, cyb - t, zb, zb + t, 0.002, kB));
    // bays across the run: [{a, b, type}] (type door, doors, open, trash)
    const bays = [];
    const iw = cx1 - cx0;
    if (s.kind === 'server') {
      const o = Math.min(0.6, iw * 0.55);
      bays.push({ a: cx0, b: cx0 + o, type: 'open' }, { a: cx0 + o, b: cx1, type: iw - o > 0.6 ? 'doors' : 'door' });
    } else if (s.kind === 'condiment') {
      const tr = Math.min(0.42, iw * 0.45);
      bays.push({ a: cx0, b: cx1 - tr, type: iw - tr > 0.6 ? 'doors' : 'door' }, { a: cx1 - tr, b: cx1, type: 'trash' });
    } else if (s.kind === 'bus') {
      const tr = Math.min(0.42, iw * 0.4);
      bays.push({ a: cx0, b: cx1 - tr, type: 'open' }, { a: cx1 - tr, b: cx1, type: 'trash' });
    } else if (s.kind === 'trayreturn') {
      // (one bin, or two side by side, behind push-flap doors)
      if (iw >= 0.95) bays.push({ a: cx0, b: (cx0 + cx1) / 2, type: 'trash' }, { a: (cx0 + cx1) / 2, b: cx1, type: 'trash' });
      else bays.push({ a: cx0, b: cx1, type: 'trash' });
    } else {
      const n = Math.max(1, Math.round(iw / 0.9));
      for (let i = 0; i < n; i++) bays.push({ a: cx0 + (iw * i) / n, b: cx0 + (iw * (i + 1)) / n, type: (iw / n) > 0.6 ? 'doors' : 'door' });
    }
    bays.forEach((bay, i) => {
      if (i) grain([0, 0, 1], () => box('body.divider.' + i, bMat, bay.a - t / 2, bay.a + t / 2, cyf, cyb - t, zb + t, under, 0.002, kB));
    });
    // a door from a to b (overlay, 3 mm gaps), its pull at the edge away from the hinge
    let nd = 0;
    const door = (name, a, b, pullAt, zc = under - 0.12) => {
      grain([0, 0, 1], () => box(name, bMat, a + 0.002, b - 0.002, cyf - 0.02, cyf, zb + 0.004, under - 0.004, 0.003, kB));
      const yP = cyf - 0.02;
      T.barPull('pull.' + nd++, [pullAt, yP - 0.028, zc - 0.06], [pullAt, yP - 0.028, zc + 0.06], [0, 0.028, 0], 0.006, 0.0045, steel ? kS : kC, 'chrome');
    };
    bays.forEach((bay, i) => {
      const a = i ? bay.a + t / 2 : bay.a, b = i < bays.length - 1 ? bay.b - t / 2 : bay.b;
      if (bay.type === 'door') door('door.' + i, bay.a, bay.b, i === 0 ? b - 0.04 : a + 0.04);
      else if (bay.type === 'doors') { const mid = (bay.a + bay.b) / 2; door('door.' + i + '.0', bay.a, mid, mid - 0.04); door('door.' + i + '.1', mid, bay.b, mid + 0.04); }
      else if (bay.type === 'trash') {
        const tn = 'trash.door' + (i && bays[i - 1].type === 'trash' ? '.' + i : '');
        door(tn, bay.a, bay.b, bay.b - 0.05, under - 0.32);
        // the push flap near the door's top, on a hinge rod
        const fa = bay.a + 0.06, fb = bay.b - 0.06, fz1 = under - 0.05, fz0 = fz1 - 0.12;
        box(tn + '.flap', 'gloss', fa, fb, cyf - 0.026, cyf - 0.02, fz0, fz1, 0.002, lin(0x18181a));
        rod(tn + '.hinge', 'chrome', [fa + 0.005, cyf - 0.026, fz1 - 0.002], [fb - 0.005, cyf - 0.026, fz1 - 0.002], 0.004, kC, { n: N(8, 4) });
        if (hi) { // (what the flap says, a steel surround worn by trays, a frame on the door, a plate where shoes hit it)
          const yd = cyf - 0.02, xm = (fa + fb) / 2, kF = kB.map((v) => v * 0.8), da = bay.a + 0.012, db = bay.b - 0.012, dz = fz0 - 0.02, z0 = zb + 0.016, put = (n, mat, a, b, e, f, k, d = 0.0036) => box(n, mat, a, b, yd - d, yd + 0.0004, e, f, 0, k, { as: { sharp: true, joint: true } });
          F.words(m, tn + '.text', 'gloss', i ? 'TRASH' : 'THANK YOU', xm, (fz0 + fz1) / 2 - 0.026, 0.045, cyf - 0.0302, cyf - 0.0256, lin(0xf4f0e6), { wide: (fb - fa) * 0.8 });
          put(tn + '.guard', 'stainless', fa - 0.018, fa - 0.002, fz0 - 0.016, fz1 + 0.012, kS); put(tn + '.guard', 'stainless', fb + 0.002, fb + 0.018, fz0 - 0.016, fz1 + 0.012, kS); put(tn + '.guard', 'stainless', fa - 0.002, fb + 0.002, fz0 - 0.016, fz0 - 0.002, kS);
          put(tn + '.rim', bMat, da, da + 0.03, z0 + 0.12, dz, kF); put(tn + '.rim', bMat, db - 0.03, db, z0 + 0.12, dz, kF); put(tn + '.rim', bMat, da + 0.03, db - 0.03, dz - 0.03, dz, kF); put(tn + '.kick', 'stainless', da, db, z0, z0 + 0.118, kS);
          for (const q of [z0 + 0.16, dz - 0.1]) put(tn + '.leaf', 'chrome', i ? bay.b - 0.0115 : bay.a + 0.0035, i ? bay.b - 0.0035 : bay.a + 0.0115, q, q + 0.06, kC, 0.005);
        }
      } else {
        // the open bay: a shelf, a bus tub on it and one on the floor
        const sz = zb + t + (under - zb - t) * 0.48;
        grain([1, 0, 0], () => box('shelf', bMat, a + (i ? 0 : t), b, cyf + 0.01, cyb - t, sz, sz + t, 0.002, kB));
        const tw = Math.min(0.51, b - a - (i ? 0 : t) - 0.04), td = Math.min(0.38, cyb - t - cyf - 0.04), tc = (a + (i ? 0 : t) + b) / 2, ty = cyf + 0.02 + td / 2;
        const th = Math.min(0.18, under - sz - t - 0.06);
        for (const [z, j] of [[zb + t, 0], [sz + t, 1]]) {
          openBox('tub.' + j, 'plastic', tc - tw / 2, tc + tw / 2, ty - td / 2, ty + td / 2, z, z + th, lin(s.colors.tub), { t: 0.004 });
          if (hi && j === 0) { const pr = Math.min(0.1, tw / 2 - 0.025, td / 2 - 0.025); for (let q = 0; q < 2; q++) lathe('tub.0.plate.' + q, 'china', [tc + q * 0.01, ty, z + 0.004 + q * 0.012], [0, 0, 1], [[0, pr * 0.55], [0.012, pr]], 20, kWhite); }
        }
      }
    });
    // the top, over the carcass with an overhang to the front
    const topFn = () => box('top', tMat, x0, x1, yf, yb, under, H, tR, kT);
    if (s.top === 'wood') K.wood(m, [1, 0, 0], topFn); else topFn();
    probes.push({ name: 'top height', x: x0 + 0.05, y: yf + 0.012, range: KIND[s.kind].h });

    // ---- the kit on the top -----------------------------------------------------------------------
    const kx0 = x0 + 0.045, kx1 = x1 - 0.045, ky0 = yf + 0.05, ky1 = yb - 0.03;
    const free = []; // (stretches of bare top, [x0, x1])
    let kitH = 0;
    if (s.kind === 'server') {
      // the POS at the right, at the back; the glass rack at the back left, the cutlery bin and
      // napkins in front of it; what is left between them is a landing for plates
      const pw = 0.37, pd = 0.28, px = kx1 - pw / 2, py = ky1 - pd / 2 - 0.02;
      posUnit('pos.', px, py, H, pw, pd, 0.4, lin(0x26272a));
      const lw = px - pw / 2 - 0.03 - kx0, rw = Math.min(0.5, lw), rd = 0.25, ry = ky1 - rd / 2;
      const nc = Math.max(3, Math.floor(rw / 0.1)), cw = (rw - 0.008) / nc, kR = lin(s.colors.rack);
      openBox('rack', 'plastic', kx0, kx0 + rw, ry - rd / 2, ry + rd / 2, H, H + 0.1, kR, { t: 0.004, floorT: 0.006 });
      if (hi) for (let i = 1; i < nc; i++) { const x = kx0 + 0.004 + i * cw; box('rack.grid.' + i, 'plastic', x - 0.002, x + 0.002, ry - rd / 2 + 0.004, ry + rd / 2 - 0.004, H + 0.006, H + 0.085, 0, kR, SH); }
      if (hi) box('rack.grid.mid', 'plastic', kx0 + 0.004, kx0 + rw - 0.004, ry - 0.002, ry + 0.002, H + 0.0068, H + 0.08, 0, kR, SH);
      const gr = Math.min(0.036, cw / 2 - 0.006);
      for (let i = 0; i < nc; i++) for (let j = 0; j < 2; j++) {
        if (!hi) continue;
        upturned('glass.' + i + '.' + j, 'glass', kx0 + 0.004 + (i + 0.5) * cw, ry + (j ? 1 : -1) * rd / 4, H + 0.006, gr, 0.13, kGlass, { as: { solid: false } });
      }
      // the cutlery bin (three or four wells of forks, knives, spoons standing up) and napkins
      const bw = Math.min(0.32, lw - 0.15), bd = 0.13, by = ky0 + bd / 2, nb = bw > 0.27 ? 4 : 3;
      openBox('bin', 'plastic', kx0, kx0 + bw, by - bd / 2, by + bd / 2, H, H + 0.07, lin(0x2a2c30), { t: 0.004 });
      const bcw = (bw - 0.008) / nb;
      if (hi) for (let i = 1; i < nb; i++) { const x = kx0 + 0.004 + i * bcw; box('bin.div.' + i, 'plastic', x - 0.002, x + 0.002, by - bd / 2 + 0.004, by + bd / 2 - 0.004, H + 0.004, H + 0.066, 0, lin(0x2a2c30), SH); }
      if (hi) for (let i = 0; i < nb; i++) for (let q = 0; q < 4; q++) {
        const x = kx0 + 0.004 + (i + 0.25 + (q % 2) * 0.5) * bcw, y = by - 0.03 + q * 0.02;
        rod('cutlery.' + i + '.' + q, 'stainless', [x, y, H + 0.004], [x, y + 0.012, H + 0.13], 0.0035, kS, { n: 6 });
      }
      box('napkins', 'paper', kx0 + bw + 0.02, kx0 + bw + 0.14, by - 0.06, by + 0.06, H, H + 0.07, 0.003, kPaper);
      const fa = kx0 + Math.max(rw, bw + 0.16) + 0.03, fb = px - pw / 2 - 0.03;
      if (fb - fa >= 0.2) free.push([fa, fb]);
      kitH = 0.4;
    } else if (s.kind === 'condiment') {
      // the trash grommet at the right end over the trash door; carafes and sweeteners in front, lids,
      // sleeves and stirs behind
      const tx = (bays[1].a + bays[1].b) / 2, ty = (ky0 + ky1) / 2 - 0.02, ro = 0.085, ri = 0.07;
      if (hi) lathe('trash', 'stainless', [tx, ty, H], [0, 0, 1], [[0, ri], [0, ro], [0.003, ro], [0.006, ri + 0.004], [0.006, ri], [0, ri]], N(24, 10), kS, { caps: [false, false] });
      lathe('trash.flap', 'rubber', [tx, ty, H], [0, 0, 1], [[0, ri - 0.0015], [0.0035, ri - 0.0015]], N(24, 10), lin(0x141414));
      const ax1 = tx - ro - 0.04, aw = ax1 - kx0;
      // back row: lids (two or three stacks on a tray), the sleeve holder, the stir cup
      const nl = aw > 0.62 ? 3 : 2, lr = [0.046, 0.042, 0.05], lyb = ky1 - 0.07;
      let x = kx0;
      const trayW = nl * 0.11 + 0.01;
      box('lids.tray', 'plastic', x, x + trayW, lyb - 0.065, lyb + 0.065, H, H + 0.012, 0.003, lin(0x2a2c30));
      for (let i = 0; i < nl; i++) lidStack('lids.' + i, x + 0.06 + i * 0.11, lyb, H + 0.012, lr[i], 0.09 + i * 0.015, kWhite);
      x += trayW + 0.02;
      openBox('sleeves', 'plastic', x, x + 0.13, lyb - 0.05, lyb + 0.05, H, H + 0.13, lin(0x2a2c30), { t: 0.005 });
      if (hi) box('sleeves.stack', 'carton', x + 0.006, x + 0.124, lyb - 0.044, lyb + 0.044, H + 0.005, H + 0.15, 0.002, lin(0xb08a5a));
      x += 0.15;
      if (x + 0.07 <= ax1) stirs('stirs', x + 0.035, lyb, H, 0.16);
      else stirs('stirs', tx, ky1 - 0.04, H, 0.16);
      // front row: two milk carafes, the sweetener caddy
      const fy = ky0 + 0.075;
      carafe('carafe.0', kx0 + 0.07, fy, H, 0.26);
      carafe('carafe.1', kx0 + 0.07 + 0.155, fy - 0.005, H, 0.26);
      sweetener('sweetener', Math.min(kx0 + 0.39, ax1 - 0.08), fy - 0.01, H, 0.15, 0.1, 0.07);
      kitH = 0.27;
    } else if (s.kind === 'coffee') {
      // brewers at the left, each with an airpot under its head; then cups and lids, the creamer and
      // the sweeteners; a small hot case at the right end of a long run
      const nB = W >= 1.6 ? 3 : 2, uw = 0.25, bdy = 0.2, bH = 0.62;
      for (let i = 0; i < nB; i++) {
        const bx = kx0 + uw / 2 + i * uw, b0 = ky1 - bdy, pre = 'brewer.' + i;
        box(pre, kitMat, bx - 0.105, bx + 0.105, b0, ky1, H, H + bH, 0.008, kKit);
        box(pre + '.head', kitMat, bx - 0.105, bx + 0.105, b0 - 0.2, b0 + 0.002, H + bH - 0.11, H + bH, 0.008, kKit);
        if (hi) box(pre + '.panel', 'gloss', bx - 0.07, bx + 0.07, b0 - 0.204, b0 - 0.198, H + bH - 0.08, H + bH - 0.03, 0, lin(0x101214), SH);
        lathe(pre + '.funnel', 'plastic', [bx, b0 - 0.1, H + bH - 0.11], [0, 0, -1], [[0, 0.085], [0.02, 0.085], [0.07, 0.04]], N(16, 8), kDark);
        rod(pre + '.funnel.handle', 'plastic', [bx, b0 - 0.17, H + bH - 0.15], [bx, b0 - 0.215, H + bH - 0.15], 0.01, kDark, { n: N(8, 4) });
        airpot('airpot.' + i, bx, b0 - 0.1, H, 0.4);
      }
      let x = kx0 + nB * uw + 0.03;
      const hot = W >= 2.0;
      // cups in three sizes on a steel plate (back), the lid tray (front)
      const cr = [0.036, 0.042, 0.048];
      box('cups.base', 'stainless', x, x + 0.3, ky1 - 0.12, ky1, H, H + 0.01, 0.003, kS);
      cr.forEach((r, i) => cupStack('cups.' + i, 'paper', x + 0.05 + i * 0.1, ky1 - 0.06, H + 0.01, r, 0.3 + i * 0.05, kWhite));
      box('lids.tray', 'stainless', x, x + 0.3, ky1 - 0.26, ky1 - 0.15, H, H + 0.012, 0.003, kS);
      cr.forEach((r, i) => lidStack('lids.' + i, x + 0.05 + i * 0.1, ky1 - 0.205, H + 0.012, r + 0.004, 0.06, kWhite));
      x += 0.33;
      // the creamer dispenser (two taps over a drip tray), sweeteners and stir sticks in front
      const cy0 = ky1 - 0.25;
      box('creamer', 'plastic', x, x + 0.22, cy0, ky1, H, H + 0.34, 0.01, kWhite);
      box('creamer.drip', 'stainless', x + 0.02, x + 0.2, cy0 - 0.08, cy0, H, H + 0.02, 0.003, kS);
      for (let j = 0; j < 2; j++) {
        const tx = x + 0.065 + j * 0.09;
        rod('creamer.tap.' + j, 'plastic', [tx, cy0 + 0.005, H + 0.16], [tx, cy0 - 0.03, H + 0.12], 0.01, kDark, { n: N(10, 4) });
        box('creamer.tap.' + j + '.lever', 'plastic', tx - 0.012, tx + 0.012, cy0 - 0.04, cy0 - 0.018, H + 0.12, H + 0.22, 0.004, kDark, J);
      }
      sweetener('sweetener', x + 0.08, ky0 + 0.06, H, 0.15, 0.1, 0.07);
      stirs('stirs', x + 0.2, ky0 + 0.06, H, 0.16);
      x += 0.25;
      if (hot) {
        // the hot case: a steel base, glass all round on corner posts, a canopy with its lamp, food in it
        const hw = 0.46, hd = 0.38, hz = 0.44, a = x + 0.02, b = a + hw, c0 = ky1 - hd, zc = H + 0.07, zt = H + hz - 0.05;
        box('hotcase', 'stainless', a, b, c0, ky1, H, zc, 0.004, kS);
        for (const [px, py, i] of T.corners(a, b - 0.016, c0, ky1 - 0.016)) box('hotcase.post.' + i, 'stainless', px, px + 0.016, py, py + 0.016, zc, zt, 0.003, kS);
        const pane = { as: { sharp: true, solid: false } };
        box('hotcase.glass.front', 'glass.case', a + 0.017, b - 0.017, c0 + 0.005, c0 + 0.011, zc, zt, 0, kGlass, pane);
        box('hotcase.glass.back', 'glass.case', a + 0.017, b - 0.017, ky1 - 0.011, ky1 - 0.005, zc, zt, 0, kGlass, pane);
        box('hotcase.glass.side.0', 'glass.case', a + 0.005, a + 0.011, c0 + 0.017, ky1 - 0.017, zc, zt, 0, kGlass, pane);
        box('hotcase.glass.side.1', 'glass.case', b - 0.011, b - 0.005, c0 + 0.017, ky1 - 0.017, zc, zt, 0, kGlass, pane);
        box('hotcase.canopy', 'stainless', a, b, c0, ky1, zt, H + hz, 0.004, kS);
        if (hi) box('hotcase.light', 'lamp', a + 0.05, b - 0.05, c0 + 0.06, ky1 - 0.06, zt - 0.006, zt, 0, lin(0xfff0c8), SH);
        const ng = hi ? 4 : 2;
        for (let i = 0; i < ng; i++) for (let j = 0; j < 2; j++) {
          const gx = a + 0.07 + (i * (hw - 0.14)) / (ng - 1), gy = c0 + 0.1 + j * 0.17;
          lathe('hotcase.goods.' + i + '.' + j, 'food', [gx - 0.05, gy, zc + 0.022], [1, 0, 0], [[0, 0.012], [0.008, 0.022], [0.092, 0.022], [0.1, 0.012]], N(12, 6), lin(j ? 0xb87a3a : 0xd8a050));
        }
      }
      kitH = bH;
    } else if (s.kind === 'drinkbar') {
      // the drink bar: the fountain tower at the left (its face of nozzles and levers toward the
      // customer, a drip grate under them), a hot-drink machine beside it on a long run, cups in a rack
      // and in stacks, the small bar sink with its gooseneck tap at the right end
      const tw = Math.min(0.62, (kx1 - kx0) * 0.45, W >= 1.6 ? kx1 - kx0 - 0.3 - 0.03 - 0.6 - 0.002 : 9), tH = 0.6, td = 0.36, t0 = ky1 - td, kTw = lin(s.colors.kit === 0x1e1e20 ? 0x2a2c30 : 0xd8dadc);
      box('tower', kitMat, kx0, kx0 + tw, t0, ky1, H, H + tH, 0.01, kTw);
      box('tower.head', kitMat, kx0, kx0 + tw, t0 - 0.1, t0 + 0.002, H + tH - 0.16, H + tH, 0.01, kTw);
      box('tower.panel', 'gloss', kx0 + 0.02, kx0 + tw - 0.02, t0 - 0.106, t0 - 0.098, H + tH - 0.15, H + tH - 0.02, 0.002, lin(s.colors.accent), SH);
      const nN = Math.max(3, Math.floor((tw - 0.06) / 0.09)), nw = (tw - 0.06) / nN;
      for (let i = 0; i < nN; i++) {
        const nx = kx0 + 0.03 + (i + 0.5) * nw;
        lathe('nozzle.' + i, 'plastic', [nx, t0 - 0.05, H + tH - 0.16], [0, 0, -1], [[0, 0.016], [0.035, 0.012], [0.05, 0.008]], N(12, 6), kDark);
        box('lever.' + i, 'plastic', nx - 0.018, nx + 0.018, t0 - 0.006, t0 + 0.002, H + tH - 0.32, H + tH - 0.2, 0.004, lin(s.colors.cup), J);
      }
      box('drip', 'stainless', kx0, kx0 + tw, t0 - 0.16, t0, H, H + 0.025, 0.003, kS);
      box('drip.grate', 'iron', kx0 + 0.015, kx0 + tw - 0.015, t0 - 0.15, t0 - 0.01, H + 0.025, H + 0.029, 0, kDark, SH);
      let x = kx0 + tw + 0.03;
      const sinkW = 0.3, sinkX = kx1 - sinkW;
      if (W >= 1.66 && sinkX - x >= 0.36 + 0.24) {
        // the hot-drink machine: a box with its cup bay, a panel of buttons over it
        const bw = 0.34, b0 = ky1 - 0.42;
        box('brewer', kitMat, x, x + bw, b0, ky1, H, H + 0.62, 0.008, kKit);
        box('brewer.bay', 'stainless', x + 0.06, x + bw - 0.06, b0 - 0.006, b0, H + 0.03, H + 0.26, 0, lin(0x3a3c40), SH);
        if (hi) box('brewer.panel', 'gloss', x + 0.04, x + bw - 0.04, b0 - 0.006, b0, H + 0.32, H + 0.52, 0, lin(0x101214), SH);
        x += bw + 0.03;
      }
      // cups: a rack of glasses upside down at the back, stacks of paper cups in front
      const cw = Math.max(0.2, sinkX - 0.03 - x), cR = lin(s.colors.rack);
      openBox('cups.rack', 'plastic', x, x + cw, ky1 - 0.22, ky1, H, H + 0.08, cR, { t: 0.004, floorT: 0.006 });
      const ncg = Math.max(2, Math.floor(cw / 0.09));
      if (hi) for (let i = 0; i < ncg; i++) for (let j = 0; j < 2; j++) upturned('cups.glass.' + i + '.' + j, 'glass', x + (i + 0.5) * (cw / ncg), ky1 - 0.165 + j * 0.11, H + 0.006, Math.min(0.034, cw / ncg / 2 - 0.006), 0.12, kGlass, { as: { solid: false } });
      for (let i = 0; i < Math.min(3, Math.floor(cw / 0.1)); i++) cupStack('cups.' + i, 'paper', x + 0.05 + i * 0.1, ky0 + 0.06, H, 0.038, 0.24 + i * 0.03, kWhite);
      // the bar sink: a shallow steel pan on the top, the tap over it from the back
      openBox('sink', 'stainless', sinkX, kx1, ky0 + 0.02, ky1 - 0.045, H, H + 0.03, kS, { t: 0.004 });
      const tx = (sinkX + kx1) / 2;
      rod('sink.tap', 'chrome', [tx, ky1 - 0.025, H], [tx, ky1 - 0.025, H + 0.3], 0.011, kC, { n: N(10, 5) });
      rod('sink.tap.spout', 'chrome', [tx, ky1 - 0.025, H + 0.3], [tx, ky1 - 0.18, H + 0.25], 0.009, kC, { n: N(10, 5) });
      kitH = tH;
    } else if (s.kind === 'salsa') {
      // the salsa bar: a steel ice well on the top, crocks of salsa standing in the ice (a ladle in
      // each), a glass sneeze guard over them on two posts, souffle cups and their lids at the end
      const cupW = 0.16, wx0 = kx0, wx1 = kx1 - cupW - 0.03, wy0 = ky0 + 0.02, wy1 = ky1 - 0.03;
      // (far off one steel block to the ice's level, the ice a skin on it)
      if (hi) openBox('well', 'stainless', wx0, wx1, wy0, wy1, H, H + 0.08, kS, { t: 0.004, floorT: 0.006 });
      else box('well', 'stainless', wx0, wx1, wy0, wy1, H, H + 0.026, 0, kS, SH);
      box('ice', 'food', wx0 + 0.006, wx1 - 0.006, wy0 + 0.006, wy1 - 0.006, hi ? H + 0.006 : H + 0.026, H + 0.03, hi ? 0.004 : 0, lin(0xeef3f6));
      const nc = Math.max(3, Math.min(8, Math.floor((wx1 - wx0 - 0.02) / 0.13))), rows = wy1 - wy0 > 0.42 ? 2 : 1, cwid = (wx1 - wx0 - 0.02) / Math.ceil(nc / rows);
      const SALSA = [0xb82a1e, 0x4a7a2a, 0xd8583a, 0x8a2a1a, 0xe8c040, 0x6a9a3a, 0xc8401e, 0xe8e0c8];
      let ci = 0;
      for (let r = 0; r < rows; r++) for (let i = 0; i < Math.ceil(nc / rows) && ci < nc; i++, ci++) {
        const cx = wx0 + 0.01 + (i + 0.5) * cwid, cy = rows === 2 ? wy0 + (wy1 - wy0) * (r ? 0.72 : 0.3) : (wy0 + wy1) / 2, cr = Math.min(0.055, cwid / 2 - 0.008);
        lathe('crock.' + ci, 'china', [cx, cy, H + 0.03], [0, 0, 1], [[0, cr * 0.85], [0.07, cr], [0.075, cr * 0.94]], N(16, 8), lin(R() < 0.5 ? 0x2a2420 : 0xb8683a));
        lathe('crock.' + ci + '.salsa', 'food', [cx, cy, H + 0.03 + 0.062], [0, 0, 1], [[0, cr * 0.9], [0.006, cr * 0.86]], N(14, 6), lin(SALSA[ci % SALSA.length]));
        if (hi) rod('ladle.' + ci, 'stainless', [cx + cr * 0.3, cy, H + 0.097], [cx + cr * 0.55, cy + 0.01, H + 0.22], 0.004, kS, { n: 6 });
      }
      // the sneeze guard: two posts at the well's ends, a glass pane leaning over toward the customer
      const gz = H + 0.42, gy = wy0 + 0.04;
      for (const [px, j] of [[wx0 + 0.02, 0], [wx1 - 0.02, 1]]) rod('guard.post.' + j, 'stainless', [px, wy1 - 0.02, H], [px, wy1 - 0.02, gz], 0.01, kS, { n: N(10, 5) });
      T.tslab('guard', 'glass.case', wx0 + 0.005, wx1 - 0.005, [0, wy1 - 0.02, gz], [0, gy, gz - 0.12], 0.006, kGlass, { sharp: true, solid: false });
      // souffle cups and lids at the right end
      cupStack('cups.0', 'plastic', kx1 - cupW / 2, ky1 - 0.08, H, 0.03, 0.2, kWhite);
      lidStack('cups.lids', kx1 - cupW / 2, ky0 + 0.08, H, 0.03, 0.08, kWhite);
      kitH = 0.42;
    } else if (s.kind === 'steam') {
      // the steam table: a hot well across the top (an island's, worked from both sides), full-size
      // pans of food in it (12 x 20 in, 0.30 x 0.50 m, the long side across; two rows of half-size
      // pans on a deep one), a serving spoon in each, the double-sided sneeze guard over them, plates
      // (s.look: plain, that; lamps, the same well under a canopy on four posts, heat lamps hung in it;
      // coldbar, bowls of salad in a bed of ice under curved glass; chafers, round chafing dishes on the
      // bare top, every other one with its lid on, under a flat glass shelf)
      const plW = 0.3, wx0 = kx0, wx1 = kx1 - plW - 0.02, wy0 = yf + 0.06, wy1 = yb - 0.06, look = s.look || 'plain', gyC = (wy0 + wy1) / 2, gp0 = wx0 - 0.022, gp1 = wx1 + 0.024;
      const FOOD = [0xc8782a, 0xe8d8a0, 0x6a8a2a, 0x8a3a1e, 0xe8c040, 0xb85a2a, 0xf0ece0, 0x5a3a22, 0xd8a050, 0x3a6a2a];
      let gzR = H + 0.46;
      const gzL = H + 0.32;
      const foot = (j, px, py, top, r) => { box('guard.post.' + j + '.foot', 'stainless', px - 0.02, px + 0.02, py - 0.03, py + 0.03, H, H + 0.01, 0.003, kS); rod('guard.post.' + j, 'stainless', [px, py, H + 0.01], [px, py, top], r, kS, { n: N(10, 5) }); };
      if (look === 'plain' || look === 'lamps') {
      if (hi) openBox('well', 'stainless', wx0, wx1, wy0, wy1, H, H + 0.03, kS, { t: 0.004, floorT: 0.006 });
      else box('well', 'stainless', wx0, wx1, wy0, wy1, H, H + 0.03, 0, kS, SH);
      const np = Math.max(2, Math.floor((wx1 - wx0 - 0.01) / 0.315)), pw = (wx1 - wx0 - 0.01) / np - 0.008;
      const rowsP = wy1 - wy0 >= 0.62 ? 2 : 1, pd = (wy1 - wy0 - 0.02) / rowsP - 0.01;
      let pi = 0;
      for (let r = 0; r < rowsP; r++) for (let i = 0; i < np; i++, pi++) {
        const px = wx0 + 0.005 + 0.004 + i * (pw + 0.008) + pw / 2, py = wy0 + 0.01 + r * (pd + 0.01) + pd / 2, pz = hi ? H + 0.006 : H + 0.03;
        openBox('pan.' + pi, 'stainless', px - pw / 2, px + pw / 2, py - pd / 2, py + pd / 2, pz, H + 0.04, kS, { t: 0.003, floorT: 0.003 });
        box('pan.' + pi + '.food', 'food', px - pw / 2 + 0.006, px + pw / 2 - 0.006, py - pd / 2 + 0.006, py + pd / 2 - 0.006, hi ? pz + 0.003 : H + 0.04, H + 0.046, hi ? 0.006 : 0, lin(FOOD[(pi + Math.floor(R() * 10)) % FOOD.length]));
        if (hi && pi % 2 === 0) rod('spoon.' + pi, 'stainless', [px + pw * 0.2, py + (r ? 1 : -1) * pd * 0.1, H + 0.046], [px + pw * 0.3, py + (r ? 1 : -1) * (pd / 2 + 0.03), H + 0.1], 0.005, kS, { n: 6 });
      }
      if (!hi) rod('spoon.0', 'stainless', [wx0 + pw * 0.5, (wy0 + wy1) / 2, H + 0.046], [wx0 + pw * 0.6, wy0 - 0.01, H + 0.1], 0.006, kS);
      }
      if (look === 'plain') {
      // the guard: two posts at each end of the well, a ridge rail between their tops, a glass pane
      // sloping from the ridge down to each side, its low edge 0.32 m over the top and out past the pans
      for (const [px, j] of [[gp0, 0], [gp1, 1]]) {
        box('guard.post.' + j + '.foot', 'stainless', px - 0.02, px + 0.02, gyC - 0.03, gyC + 0.03, H, H + 0.01, 0.003, kS);
        rod('guard.post.' + j, 'stainless', [px, gyC, H + 0.01], [px, gyC, gzR + 0.012], 0.012, kS, { n: N(10, 5) });
      }
      rod('guard.ridge', 'stainless', [gp0, gyC, gzR + 0.012], [gp1, gyC, gzR + 0.012], 0.01, kS, { n: N(10, 5) });
      for (const [ye, j] of [[yf + 0.03, 0], [yb - 0.03, 1]]) T.tslab('guard.' + j, 'glass.case', wx0 + 0.01, wx1 - 0.01, [0, gyC + (j ? 0.006 : -0.006), gzR + 0.006], [0, ye, gzL], 0.006, kGlass, { sharp: true, solid: false });
      } else if (look === 'lamps') {
        // the canopy: a slab in the cabinet's own finish on four posts, its glass hung from its edges out
        // past the pans, and under it a row of heat lamps
        const zc = H + 0.62, py0 = gyC - 0.2, py1 = gyC + 0.2, nl = Math.max(2, Math.round((wx1 - wx0) / 0.42));
        [[gp0, py0], [gp1, py0], [gp0, py1], [gp1, py1]].forEach(([px, py], j) => foot(j, px, py, zc + 0.004, 0.011));
        box('canopy', bMat, gp0 - 0.02, gp1 + 0.02, yf + 0.16, yb - 0.16, zc, zc + 0.05, 0.006, kB);
        for (let i = 0; i < nl; i++) {
          const x = wx0 + ((i + 0.5) * (wx1 - wx0)) / nl;
          rod('lamp.' + i + '.cord', 'plastic', [x, gyC, zc + 0.001], [x, gyC, zc - 0.071], 0.006, kDark, { n: N(6, 4) });
          lathe('lamp.' + i, 'chrome', [x, gyC, zc - 0.17], [0, 0, 1], [[0, 0.085], [0.05, 0.07], [0.085, 0.035], [0.1, 0.02]], N(18, 8), kC);
          if (hi) lathe('lamp.' + i + '.bulb', 'lamp', [x, gyC, zc - 0.176], [0, 0, 1], [[0, 0.03], [0.02, 0.045]], 14, lin(0xffb060));
        }
        for (const [ye, yt, j] of [[yf + 0.03, yf + 0.165, 0], [yb - 0.03, yb - 0.165, 1]]) T.tslab('guard.' + j, 'glass.case', wx0 + 0.01, wx1 - 0.01, [0, yt, zc + 0.004], [0, ye, gzL], 0.006, kGlass, { sharp: true, solid: false });
        gzR = zc + 0.05;
      } else if (look === 'coldbar') {
        // the cold well: a bed of ice, bowls of salad down it in two rows (one on a narrow one), tongs
        if (hi) openBox('well', 'stainless', wx0, wx1, wy0, wy1, H, H + 0.05, kS, { t: 0.005, floorT: 0.006 });
        else box('well', 'stainless', wx0, wx1, wy0, wy1, H, H + 0.026, 0, kS, SH);
        box('ice', 'food', wx0 + 0.007, wx1 - 0.007, wy0 + 0.007, wy1 - 0.007, hi ? H + 0.006 : H + 0.026, H + 0.034, hi ? 0.004 : 0, lin(0xeaf2f6));
        const SAL = [0x5a9a3a, 0xc8322a, 0xf0e8d0, 0x8ab84a, 0xe8902a, 0x7a2a4a, 0xe8d050, 0x3a7a34], rw = wy1 - wy0 >= 0.56 ? 2 : 1, nb = Math.max(3, Math.floor((wx1 - wx0) / 0.29)), bw = (wx1 - wx0 - 0.02) / nb, br = Math.min(bw / 2 - 0.012, (wy1 - wy0 - 0.03) / rw / 2 - 0.012, 0.15), k0 = Math.floor(R() * SAL.length), kBowl = lin(pick([0xf4f2ec, 0x24262a, 0xf4f2ec], R));
        let bi = 0;
        for (let r = 0; r < rw; r++) for (let i = 0; i < nb; i++, bi++) {
          const bx = wx0 + 0.01 + (i + 0.5) * bw, by = wy0 + 0.015 + ((r + 0.5) * (wy1 - wy0 - 0.03)) / rw;
          lathe('crock.' + bi, 'china', [bx, by, H + 0.032], [0, 0, 1], [[0, br * 0.62], [0.05, br * 0.92], [0.075, br], [0.08, br * 0.96]], N(20, 6), kBowl);
          lathe('crock.' + bi + '.salad', 'food', [bx, by, H + 0.106], [0, 0, 1], [[0, br * 0.92], [0.018, br * 0.7], [0.03, br * 0.3]], N(12, 6), lin(SAL[(bi + k0) % SAL.length]));
          if (hi && bi % 2 === 0) for (const e of [-1, 1]) rod('tongs.' + bi + '.' + (e + 1), 'stainless', [bx + br * 0.2 + e * 0.004, by, H + 0.13], [bx + br * 0.75 + e * 0.012, by + (r ? 0.06 : -0.06), H + 0.165], 0.004, kS, { n: 6 });
        }
        // curved glass both sides from a ridge between the end posts
        [[gp0, 0], [gp1, 1]].forEach(([px, j]) => foot(j, px, gyC, gzR + 0.012, 0.014));
        rod('guard.ridge', 'stainless', [gp0, gyC, gzR + 0.012], [gp1, gyC, gzR + 0.012], 0.014, kS, { n: N(10, 5) });
        const ng = N(3, 2);
        for (const [e, j] of [[-1, 0], [1, 1]]) {
          const y1 = e < 0 ? yf + 0.03 : yb - 0.03, y0 = gyC + e * 0.006, P = (t) => { const a = (t * Math.PI) / 2; return [0, y0 + (y1 - y0) * Math.sin(a), gzL + (gzR + 0.006 - gzL) * Math.cos(a)]; };
          // (a steel rib down each end of it, that holds it)
          for (const [rx, q] of [[wx0 + 0.012, 0], [wx1 - 0.012, 1]]) for (let i = 0; i < ng; i++) rod('guard.rib.' + j + '.' + q + '.' + i, 'stainless', [rx, ...P(i / ng).slice(1)], [rx, ...P((i + 1) / ng).slice(1)], 0.006, kS, { n: N(8, 4) });
          for (let i = 0; i < ng; i++) T.tslab('guard.' + j + '.' + i, 'glass.case', wx0 + 0.01, wx1 - 0.01, P((i + (i ? 0.02 : 0)) / ng), P((i + 0.98) / ng), 0.006, kGlass, { sharp: true, solid: false });
        }
      } else if (look === 'chafers') {
        // round chafing dishes down the middle: a ring stand on three legs over its burner, the pan, the
        // food in it, a domed lid on every other one; a flat glass shelf over them on two pairs of posts
        const nd = Math.max(2, Math.floor((wx1 - wx0) / 0.4)), dw = (wx1 - wx0) / nd, cr = Math.min(0.2, dw / 2 - 0.02), brass = R() < 0.4, kCh = brass ? lin(0xc89a48) : kC, k0 = Math.floor(R() * FOOD.length);
        for (let i = 0; i < nd; i++) {
          const x = wx0 + (i + 0.5) * dw, z = H + 0.13, id = 'chafer.' + i;
          lathe(id + '.burner', 'stainless', [x, gyC, H], [0, 0, 1], [[0, 0.04], [0.055, 0.04]], N(14, 6), kS);
          for (let q = 0; q < 3; q++) { const a = (q * 2 * Math.PI) / 3 + 0.5; rod(id + '.stand.' + q, 'chrome', [x + Math.cos(a) * cr * 0.95, gyC + Math.sin(a) * cr * 0.95, H], [x + Math.cos(a) * cr * 0.85, gyC + Math.sin(a) * cr * 0.85, z + 0.01], 0.008, kCh, { n: N(8, 4) }); }
          lathe(id, 'chrome', [x, gyC, z], [0, 0, 1], [[0, cr * 0.86], [0.06, cr * 0.97], [0.07, cr], [0.076, cr]], N(28, 10), kCh);
          if (i % 2 === 0) {
            lathe(id + '.food', 'food', [x, gyC, z + 0.074], [0, 0, 1], [[0, cr * 0.93], [0.014, cr * 0.75], [0.02, cr * 0.4]], N(18, 8), lin(FOOD[(i + k0) % FOOD.length]));
            if (hi) rod(id + '.spoon', 'stainless', [x + cr * 0.2, gyC, z + 0.092], [x + cr * 0.8, gyC - cr * 0.75, z + 0.13], 0.005, kS, { n: 6 });
          } else {
            lathe(id + '.lid', 'chrome', [x, gyC, z + 0.074], [0, 0, 1], [[0, cr * 0.97], [0.03, cr * 0.94], [0.065, cr * 0.76], [0.09, cr * 0.45], [0.098, cr * 0.12]], N(28, 10), kCh);
            lathe(id + '.lid.knob', 'chrome', [x, gyC, z + 0.17], [0, 0, 1], [[0, 0.01], [0.012, 0.016], [0.024, 0.01]], N(12, 6), kCh);
          }
        }
        [[gp0, gyC - 0.12], [gp1, gyC - 0.12], [gp0, gyC + 0.12], [gp1, gyC + 0.12]].forEach(([px, py], j) => foot(j, px, py, gzR + 0.001, 0.011));
        box('guard.shelf', 'glass.case', gp0 - 0.02, gp1 + 0.02, gyC - 0.2, gyC + 0.2, gzR, gzR + 0.01, 0, kGlass, { as: { sharp: true, solid: false } });
        for (const [ye, yt, j] of [[yf + 0.05, gyC - 0.2, 0], [yb - 0.05, gyC + 0.2, 1]]) T.tslab('guard.' + j, 'glass.case', wx0 + 0.01, wx1 - 0.01, [0, yt, gzR + 0.004], [0, ye, gzL], 0.006, kGlass, { sharp: true, solid: false });
      }
      // the plates at the far end: two stacks of dinner plates
      const kPl = kWhite, plx = kx1 - plW / 2;
      for (const [py, j] of [[yf + D * 0.32, 0], [yb - D * 0.32, 1]]) lathe('plates.' + j, 'china', [plx, py, H], [0, 0, 1], hi ? [[0, 0.1], [0.005, 0.125], [0.14, 0.125], [0.145, 0.11]] : [[0, 0.125], [0.145, 0.125]], N(24, 10), kPl);
      kitH = gzR - H + 0.03;
    } else if (s.kind === 'bus') {
      // two bus tubs side by side: dirty plates in the one by the open end, cutlery soaking in the other
      const tw = Math.min(0.51, (kx1 - kx0 - 0.03) / 2), td = Math.min(0.38, ky1 - ky0), ty = (ky0 + ky1) / 2;
      busTub('bus.tub.0', kx0 + tw / 2, ty, H, tw, td, 0.18, 'dirty');
      busTub('bus.tub.1', kx1 - tw / 2, ty, H, tw, td, 0.18, 'soak');
      kitH = 0.23;
    } else if (s.kind === 'trayreturn') {
      // the tray return: the trays stacked on its top at the back, the top in front of them bare
      const tw = Math.min(0.46, kx1 - kx0 - 0.04), td = Math.min(0.36, ky1 - ky0 - 0.1), nt = 4 + Math.floor(R() * 4), kTr = lin([0x8a3a2a, 0x2a3a4a, 0x6a5a48, 0x3a5a3a][Math.floor(R() * 4)]);
      for (let i = 0; i < (hi ? nt : 1); i++) box('tray.' + i, 'plastic', -tw / 2, tw / 2, ky1 - td, ky1, H + i * 0.018, H + (hi ? (i + 1) * 0.018 : nt * 0.018), hi ? 0.006 : 0, kTr);
      free.push([kx0, -tw / 2 - 0.02], [tw / 2 + 0.02, kx1]);
      kitH = nt * 0.018;
    } else {
      // water: the dispenser and the hot-water pot at the back, upturned cups in a rack and a stack of
      // cups in front
      const dx = kx0 + 0.12, dy = ky1 - 0.12;
      box('dispenser', 'plastic', dx - 0.11, dx + 0.11, dy - 0.1, dy + 0.11, H, H + 0.12, 0.01, lin(0xe8e6e0));
      box('dispenser.drip', 'stainless', dx - 0.06, dx + 0.06, dy - 0.17, dy - 0.1, H, H + 0.025, 0.003, kS);
      lathe('dispenser.jar', 'glass', [dx, dy, H + 0.12], [0, 0, 1], [[0, 0.095], [0.29, 0.095]], N(20, 8), kGlass, { as: { solid: false, sharp: true } });
      if (hi) lathe('dispenser.water', 'gloss', [dx, dy, H + 0.122], [0, 0, 1], [[0, 0.09], [0.2, 0.09]], 20, lin(0xb8d8e4));
      lathe('dispenser.lid', 'plastic', [dx, dy, H + 0.41], [0, 0, 1], [[0, 0.1], [0.025, 0.098], [0.04, 0.05]], N(20, 8), lin(0xe8e6e0));
      rod('dispenser.tap', 'plastic', [dx, dy - 0.09, H + 0.16], [dx, dy - 0.135, H + 0.16], 0.012, lin(0xe8e6e0), { n: N(10, 4) });
      box('dispenser.tap.lever', 'plastic', dx - 0.015, dx + 0.015, dy - 0.142, dy - 0.12, H + 0.165, H + 0.215, 0.003, lin(0xc02a22), J);
      const ux = Math.min(kx1 - 0.12, dx + 0.26), uy = ky1 - 0.12, ukm = R() < 0.5 ? ['stainless', kS] : ['plastic', kWhite];
      lathe('urn', ukm[0], [ux, uy, H], [0, 0, 1], [[0, 0.1], [0.02, 0.11], [0.3, 0.11], [0.33, 0.1]], N(20, 8), ukm[1]);
      lathe('urn.lid', 'plastic', [ux, uy, H + 0.33], [0, 0, 1], [[0, 0.1], [0.03, 0.094], [0.045, 0.06]], N(20, 8), lin(0x8a8c8e));
      lathe('urn.button', 'plastic', [ux, uy, H + 0.374], [0, 0, 1], [[0, 0.035], [0.016, 0.032]], N(16, 6), kDark);
      rod('urn.spout', 'plastic', [ux, uy - 0.1, H + 0.31], [ux, uy - 0.145, H + 0.29], 0.012, kDark, { n: N(10, 4) });
      if (hi) ob('urn.panel', 'plastic', [ux, uy - 0.11, H + 0.2], [1, 0, 0], 0.026, [0, 1, 0], 0.004, [0, 0, 1], 0.02, 0, kDark, { sharp: true });
      // the cup rack: a low steel tray, cups upside down in two rows; a stack beside it
      const rw = Math.max(0.28, kx1 - kx0 - 0.12), rd = 0.14, ry = ky0 + rd / 2 - 0.02, kc = lin(s.colors.cup);
      openBox('rack', 'stainless', kx0, kx0 + rw, ry - rd / 2, ry + rd / 2, H, H + 0.03, kS, { t: 0.003, floorT: 0.004 });
      const ncl = Math.max(3, Math.floor(rw / 0.085)), ccw = (rw - 0.006) / ncl;
      for (let i = 0; i < ncl; i++) for (let j = 0; j < 2; j++) {
        if (!hi) continue;
        upturned('cup.' + i + '.' + j, 'plastic', kx0 + 0.003 + (i + 0.5) * ccw, ry + (j ? 1 : -1) * rd / 4, H + 0.004, Math.min(0.034, ccw / 2 - 0.004), 0.09, kc);
      }
      cupStack('cups', 'plastic', kx1 - 0.045, ry, H, 0.036, 0.26, kc);
      kitH = 0.45;
    }

    // ---- the hutch: a back panel against the wall, two sides, a shelf over the kit ---------------
    let zTopAll = H + kitH;
    if (s.hutch === 'shelf') {
      const zS = H + kitH + 0.05, hd = 0.26, zBk = zS + 0.02 + 0.16, hy0 = yb - 0.018 - hd;
      grain([0, 0, 1], () => {
        box('hutch.back', bMat, cx0, cx1, yb - 0.018, yb, H, zBk, 0.003, kB, { as: { wall: true } });
        box('hutch.side.0', bMat, cx0, cx0 + t, hy0, yb - 0.018, H, zBk, 0.003, kB);
        box('hutch.side.1', bMat, cx1 - t, cx1, hy0, yb - 0.018, H, zBk, 0.003, kB);
      });
      grain([1, 0, 0], () => box('hutch.shelf', bMat, cx0 + t, cx1 - t, hy0, yb - 0.018, zS, zS + 0.02, 0.002, kB));
      // on the shelf: glasses (server), lids (condiment), cups (coffee, water)
      if (hi) {
        const sz = zS + 0.02, sy = hy0 + hd / 2, n = Math.max(3, Math.floor((cx1 - cx0 - 2 * t - 0.04) / 0.1));
        for (let i = 0; i < n; i++) {
          const x = cx0 + t + 0.02 + 0.05 + i * 0.1;
          if (s.kind === 'server') upturned('hutch.glass.' + i, 'glass', x, sy, sz, 0.036, 0.13, kGlass, { as: { solid: false } });
          else if (s.kind === 'condiment') lidStack('hutch.lids.' + i, x, sy, sz, 0.044, 0.09, kWhite);
          else if (s.kind === 'coffee') cupStack('hutch.cups.' + i, 'paper', x, sy, sz, 0.042, 0.14, kWhite);
          else upturned('hutch.cup.' + i, 'plastic', x, sy, sz, 0.034, 0.09, lin(s.colors.cup));
        }
      }
      zTopAll = zBk;
    }
    return {
      probes, mount: 'floor', top: zTopAll,
      surfaces: free.map(([a, b]) => ({ rect: [a, yf + 0.06, b, yb - 0.06], z: H })),
      clearance: { front: s.kind === 'condiment' || s.kind === 'coffee' ? 1.2 : 0.9, back: 0, side: 0.1 },
      collideSplit: [H + 0.02],
    };
  }
})();
