// Light fixtures for the furniture catalog (ROOM_DETAILS_PLAN.md): one family, `light`, whose pieces
// give light. Each piece carries meta.lights: [{ p: [x, y, z], color, power, range, spot?: { dir,
// angle } }] in its own frame (x across, y back with the front toward -y, z up), and draws its lit
// parts (a diffuser, a paper shade, a lens) in the glowing material `lamp` and its bare bulbs and
// flames in `bulb`. Frames by mount:
//   ceiling: the top is the plane z = h (the ceiling), z = 0 its lowest point; meta.wall, the
//            mounting part marked `wall`.
//   wall:    the back is the plane y = d/2 (the wall), z from its bottom edge; meta.wall.
//   under:   hung under a shelf or a cabinet: the top z = h against it; meta.wall.
//   surface: stands on a top (a table lamp, a candle); floor: stands on the floor.
// Styles: one per regional look (colonial ... onsen, the table in ROOM_DETAILS_PLAN.md); a look
// limits forms, finishes, glow and color temperature, never the kind (the room's lighting pass picks
// the kind). Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const PI = Math.PI;

  // ---- kinds: their mount and sizes ---------------------------------------------------------------
  const KD = {
    troffer: { mount: 'ceiling', w: [0.6, 1.2], d: [0.6, 0.6], h: [0.035, 0.045] },
    downlight: { mount: 'ceiling', w: [0.12, 0.2], d: [0.12, 0.2], h: [0.02, 0.03] },
    batten: { mount: 'ceiling', w: [1.2, 2.4], d: [0.09, 0.18], h: [0.06, 0.1] },
    track: { mount: 'ceiling', w: [1.0, 3.0], d: [0.17, 0.19], h: [0.2, 0.28] },
    linear: { mount: 'ceiling', w: [1.2, 2.4], d: [0.06, 0.09], h: [0.5, 0.9] },
    pendant: { mount: 'ceiling', w: [0.12, 0.6], d: [0.12, 0.6], h: [0.5, 1.2] },
    chandelier: { mount: 'ceiling', w: [0.6, 1.0], d: [0.6, 1.0], h: [0.6, 1.0] },
    fan: { mount: 'ceiling', w: [1.07, 1.42], d: [1.07, 1.42], h: [0.3, 0.55] },
    lantern: { mount: 'ceiling', w: [0.25, 0.45], d: [0.25, 0.45], h: [0.5, 1.0] },
    bulkhead: { mount: 'ceiling', w: [0.24, 0.34], d: [0.13, 0.2], h: [0.08, 0.12] },
    festoon: { mount: 'ceiling', w: [2.0, 4.0], d: [0.07, 0.08], h: [0.3, 0.5] },
    sconce: { mount: 'wall', w: [0.12, 0.3], d: [0.12, 0.3], h: [0.22, 0.45] },
    picture: { mount: 'wall', w: [0.3, 0.6], d: [0.14, 0.2], h: [0.08, 0.12] },
    cove: { mount: 'wall', w: [1.0, 3.0], d: [0.1, 0.14], h: [0.1, 0.14] },
    table: { mount: 'surface', w: [0.25, 0.45], d: [0.25, 0.45], h: [0.42, 0.7] },
    banker: { mount: 'surface', w: [0.3, 0.4], d: [0.16, 0.22], h: [0.34, 0.42] },
    floor: { mount: 'floor', w: [0.3, 0.5], d: [0.3, 0.5], h: [1.5, 1.85] },
    andon: { mount: 'floor', w: [0.24, 0.36], d: [0.24, 0.36], h: [0.5, 0.85] },
    candle: { mount: 'surface', w: [0.07, 0.11], d: [0.07, 0.11], h: [0.08, 0.16] },
    undercab: { mount: 'under', w: [0.5, 1.8], d: [0.03, 0.05], h: [0.012, 0.02] },
  };
  // (round and square pieces: their depth is their width)
  const ROUND = ['downlight', 'pendant', 'chandelier', 'fan', 'lantern', 'table', 'floor', 'andon', 'candle'];
  // forms per kind (every name its own, so a look's list reads plainly)
  const FORMS = {
    troffer: ['prismatic', 'opal', 'louver'],
    downlight: ['baffle', 'reflector'],
    batten: ['wrap', 'tubes'],
    track: ['can', 'gimbal'],
    linear: ['bar'],
    pendant: ['dome', 'cone', 'schoolhouse', 'cage', 'drum', 'bell', 'tin', 'rattan', 'paper', 'globe'],
    chandelier: ['arms', 'wagon', 'antler'],
    fan: ['wood', 'cane', 'metal'],
    lantern: ['chochin', 'ryukyu', 'gaslamp'],
    bulkhead: ['oval', 'caged'],
    festoon: ['globes', 'edison'],
    sconce: ['cylinder', 'candle', 'gooseneck', 'coach'],
    picture: ['hood'],
    cove: ['ledge'],
    table: ['drumshade', 'empire'],
    banker: ['banker'],
    floor: ['torchiere', 'column'],
    andon: ['square', 'round'],
    candle: ['jar', 'pillar'],
    undercab: ['channel'],
  };
  // pendant shade widths by form
  const PW = { dome: [0.25, 0.45], cone: [0.18, 0.32], schoolhouse: [0.2, 0.3], cage: [0.12, 0.18], drum: [0.35, 0.6], bell: [0.25, 0.4], tin: [0.18, 0.28], rattan: [0.3, 0.5], paper: [0.3, 0.55], globe: [0.15, 0.25] };
  // a flame or a bare filament is warm whatever the look
  const WARM = ['chandelier', 'festoon', 'candle', 'andon'];
  const WARM_FORM = ['cage', 'chochin', 'gaslamp', 'candle', 'coach', 'edison', 'globes'];
  const FIN = { black: 0x1e1e20, brass: 0xb8923a, white: 0xf0eee8, bronze: 0x4a3626, chrome: 0xd8dadc, copper: 0xb06a3a, wood: 0x6a4428, red: 0xa82a22, green: 0x2a5a3a };
  const FMAT = { black: 'powder', brass: 'brass', white: 'powder', bronze: 'powder', chrome: 'chrome', copper: 'brass', wood: 'oak', red: 'powder', green: 'powder' };
  const GLOW = { white: 0xfaf8f2, cream: 0xf4e4c2, amber: 0xe8a860, red: 0xd03a28, green: 0x2f7a4a };
  const TEMP = { warm: 0xffcf96, soft: 0xffe2b8, neutral: 0xfff2e2, cool: 0xf0f4ff };

  const lookStyle = (prefs, o) => {
    const forms = new Set();
    for (const k in FORMS) { const f = FORMS[k].filter((x) => prefs.includes(x)); (f.length ? f : FORMS[k]).forEach((x) => forms.add(x)); }
    return Object.assign({ form: [...forms] }, o);
  };
  const STYLES = {
    base: {},
    colonial: lookStyle(['opal', 'baffle', 'wrap', 'can', 'schoolhouse', 'bell', 'drum', 'arms', 'wood', 'gaslamp', 'oval', 'globes', 'candle', 'coach', 'drumshade', 'empire', 'column', 'square', 'jar', 'pillar'], { finish: ['brass', 'white', 'black', 'bronze'], glow: ['cream', 'white'], temp: ['warm', 'soft'] }),
    nautical: lookStyle(['opal', 'baffle', 'wrap', 'can', 'dome', 'cage', 'globe', 'bell', 'arms', 'wood', 'gaslamp', 'caged', 'globes', 'cylinder', 'coach', 'empire', 'column', 'jar'], { finish: ['brass', 'copper', 'white', 'black'], glow: ['white', 'cream', 'amber'], temp: ['warm', 'soft'] }),
    urban: lookStyle(['louver', 'baffle', 'tubes', 'gimbal', 'cage', 'cone', 'dome', 'globe', 'arms', 'metal', 'caged', 'edison', 'gooseneck', 'cylinder', 'drumshade', 'torchiere', 'column', 'square', 'jar', 'pillar'], { finish: ['black', 'chrome', 'white', 'copper'], glow: ['white', 'amber'], temp: ['neutral', 'soft', 'warm'] }),
    vintage: lookStyle(['opal', 'prismatic', 'baffle', 'wrap', 'can', 'schoolhouse', 'bell', 'tin', 'arms', 'wood', 'gaslamp', 'oval', 'globes', 'candle', 'coach', 'empire', 'torchiere', 'jar'], { finish: ['brass', 'white', 'black', 'bronze'], glow: ['cream', 'white'], temp: ['warm', 'soft'] }),
    suburban: lookStyle(['prismatic', 'opal', 'baffle', 'reflector', 'wrap', 'can', 'dome', 'drum', 'schoolhouse', 'arms', 'wood', 'gaslamp', 'oval', 'globes', 'cylinder', 'coach', 'drumshade', 'empire', 'column', 'square', 'jar'], { finish: ['white', 'chrome', 'bronze', 'black'], glow: ['white', 'cream'], temp: ['neutral', 'soft', 'cool'] }),
    farm: lookStyle(['prismatic', 'opal', 'tubes', 'can', 'dome', 'cage', 'cone', 'wagon', 'wood', 'metal', 'gaslamp', 'caged', 'edison', 'gooseneck', 'coach', 'drumshade', 'column', 'square', 'jar', 'pillar'], { finish: ['black', 'white', 'green', 'red', 'bronze'], glow: ['cream', 'amber', 'white'], temp: ['warm', 'soft'] }),
    gulf: lookStyle(['opal', 'baffle', 'wrap', 'can', 'schoolhouse', 'bell', 'globe', 'arms', 'wood', 'cane', 'gaslamp', 'oval', 'edison', 'coach', 'candle', 'empire', 'drumshade', 'column', 'jar'], { finish: ['bronze', 'black', 'brass', 'white'], glow: ['amber', 'cream'], temp: ['warm', 'soft'] }),
    lodge: lookStyle(['opal', 'baffle', 'wrap', 'can', 'cage', 'dome', 'tin', 'antler', 'wagon', 'wood', 'gaslamp', 'caged', 'edison', 'coach', 'candle', 'drumshade', 'column', 'jar', 'pillar'], { finish: ['bronze', 'black', 'copper', 'wood'], glow: ['amber', 'cream'], temp: ['warm'] }),
    southwest: lookStyle(['opal', 'baffle', 'wrap', 'can', 'tin', 'dome', 'cone', 'wagon', 'wood', 'gaslamp', 'oval', 'globes', 'coach', 'cylinder', 'drumshade', 'column', 'square', 'jar', 'pillar'], { finish: ['copper', 'bronze', 'black', 'wood'], glow: ['amber', 'cream'], temp: ['warm', 'soft'] }),
    vegas: lookStyle(['opal', 'reflector', 'baffle', 'wrap', 'gimbal', 'globe', 'drum', 'dome', 'arms', 'metal', 'oval', 'globes', 'cylinder', 'gooseneck', 'drumshade', 'torchiere', 'column', 'jar'], { finish: ['chrome', 'brass', 'black', 'white'], glow: ['white', 'amber', 'red', 'cream'], temp: ['neutral', 'warm', 'soft'] }),
    socal: lookStyle(['opal', 'baffle', 'reflector', 'wrap', 'can', 'globe', 'cone', 'dome', 'rattan', 'drum', 'paper', 'metal', 'wood', 'oval', 'globes', 'cylinder', 'gooseneck', 'drumshade', 'torchiere', 'column', 'round', 'jar'], { finish: ['white', 'brass', 'wood', 'black'], glow: ['white', 'cream'], temp: ['soft', 'neutral', 'warm'] }),
    tropical: lookStyle(['opal', 'baffle', 'wrap', 'can', 'rattan', 'globe', 'dome', 'cane', 'wood', 'gaslamp', 'oval', 'globes', 'coach', 'cylinder', 'drumshade', 'column', 'round', 'jar'], { finish: ['wood', 'bronze', 'white', 'brass'], glow: ['cream', 'amber'], temp: ['warm', 'soft'] }),
    'jp-urban': lookStyle(['prismatic', 'opal', 'baffle', 'reflector', 'wrap', 'tubes', 'can', 'dome', 'paper', 'drum', 'globe', 'metal', 'chochin', 'oval', 'globes', 'cylinder', 'gooseneck', 'drumshade', 'torchiere', 'column', 'square', 'jar'], { finish: ['white', 'chrome', 'black'], glow: ['white'], temp: ['cool', 'neutral'] }),
    'jp-old': lookStyle(['opal', 'baffle', 'wrap', 'tubes', 'can', 'paper', 'dome', 'cone', 'drum', 'wood', 'chochin', 'caged', 'edison', 'coach', 'cylinder', 'drumshade', 'column', 'square', 'round', 'jar'], { finish: ['black', 'wood', 'white', 'bronze'], glow: ['cream', 'white', 'red', 'amber'], temp: ['warm', 'soft', 'neutral'] }),
    okinawa: lookStyle(['opal', 'baffle', 'wrap', 'tubes', 'can', 'globe', 'rattan', 'dome', 'paper', 'wood', 'cane', 'ryukyu', 'oval', 'globes', 'coach', 'cylinder', 'drumshade', 'column', 'square', 'round', 'jar'], { finish: ['white', 'wood', 'bronze', 'black'], glow: ['white', 'cream', 'amber', 'green', 'red'], temp: ['soft', 'neutral', 'warm'] }),
    'jp-snow': lookStyle(['opal', 'baffle', 'wrap', 'can', 'paper', 'dome', 'drum', 'wood', 'chochin', 'caged', 'globes', 'coach', 'cylinder', 'drumshade', 'column', 'square', 'jar'], { finish: ['wood', 'black', 'bronze'], glow: ['cream', 'amber'], temp: ['warm', 'soft'] }),
    onsen: lookStyle(['baffle', 'opal', 'wrap', 'can', 'paper', 'drum', 'wood', 'chochin', 'oval', 'globes', 'coach', 'cylinder', 'drumshade', 'column', 'square', 'round', 'jar', 'pillar'], { finish: ['wood', 'black', 'bronze'], glow: ['cream', 'amber', 'white'], temp: ['warm', 'soft'] }),
  };
  F.LIGHT_LOOKS = Object.keys(STYLES).filter((k) => k !== 'base');
  F.LIGHT_FORMS = FORMS;
  // the fixed slots for a light of this kind in this look: the kind, and the look's forms of it (a
  // roll then needs no retries; forms: a narrower list to keep to)
  F.lightFix = (kind, look, forms) => {
    const st = STYLES[look] || {}, all = FORMS[kind];
    let f = st.form ? all.filter((x) => st.form.includes(x)) : all;
    // (a look with none of the forms asked for: the place's own come first, a dive bar's cages in a suburb too)
    if (forms) { const g = f.filter((x) => forms.includes(x)); f = g.length ? g : all.filter((x) => forms.includes(x)); }
    f = f.length ? f : all;
    // (what the look's lists can't hold: a banker's lamp is green, a flame or a filament warm)
    const out = { kind: [kind], form: f };
    if (kind === 'banker') out.glow = ['green'];
    if (WARM.includes(kind) || f.every((x) => WARM_FORM.includes(x))) out.temp = ['warm'];
    return out;
  };

  const L0 = { troffer: 3000, downlight: 1200, batten: 2000, track: 5000, linear: 2000, pendant: 2600, chandelier: 9000, fan: 4500, lantern: 4000, bulkhead: 3000, festoon: 7000, sconce: 3000, picture: 2000, cove: 5000, table: 2200, banker: 2400, floor: 2200, andon: 3600, candle: 1000, undercab: 800 };
  F.family({
    id: 'light', name: 'Light fixtures', kind: 'light',
    budget: (s) => ({ l0: L0[s.kind], l1: Math.round(L0[s.kind] / 4) }),
    slots: {
      // (the form first: a form names its kind. The room's pass gives both, F.lightFix)
      form: [...new Set(Object.values(FORMS).flat())],
      kind: Object.keys(KD),
      finish: Object.keys(FIN),
      glow: Object.keys(GLOW),
      temp: Object.keys(TEMP),
    },
    dims: {
      w: (s) => (s.kind === 'pendant' && PW[s.form] ? PW[s.form] : s.kind === 'troffer' && s.form ? KD.troffer.w : KD[s.kind].w),
      d: (s) => (ROUND.includes(s.kind) && s.w !== undefined ? [s.w, s.w] : s.kind === 'troffer' ? [0.6, 0.6] : KD[s.kind].d),
      h: (s) => KD[s.kind].h,
    },
    rules(s) {
      const out = [];
      if (s.form !== undefined && s.kind !== undefined && !FORMS[s.kind].includes(s.form)) out.push(`a ${s.kind} is ${FORMS[s.kind].join(', ')}`);
      if (s.glow === 'red' && !['chochin', 'ryukyu', 'paper', 'globe'].includes(s.form)) out.push('red glow is a paper or glass lantern\'s');
      if (s.glow === 'green' && !['banker', 'ryukyu', 'globe'].includes(s.form)) out.push('green glow is a banker\'s lamp or colored glass');
      if (s.kind === 'banker' && s.glow !== undefined && s.glow !== 'green') out.push('a banker\'s lamp has a green shade');
      if (s.temp !== undefined && s.temp !== 'warm' && (WARM.includes(s.kind) || WARM_FORM.includes(s.form))) out.push('a flame or a bare filament is warm');
      return out;
    },
    fix(s) {
      // (a form of another kind, when the kind was fixed: one of its own, by the seed)
      if (s.kind && s.form && !FORMS[s.kind].includes(s.form)) s.form = FORMS[s.kind][(s.seed | 0) % FORMS[s.kind].length];
    },
    styles: STYLES,
    palette(s, r) { return { finish: FIN[s.finish], glow: GLOW[s.glow], light: TEMP[s.temp], seed: Math.floor(r() * 1e9) }; },
    details(s) {
      switch (s.kind) {
        case 'troffer': return ['frame', 'trim', 'lens', s.form === 'louver' && 'louver'];
        case 'downlight': return ['can', 'trim', 'lens'];
        case 'batten': return ['body', s.form === 'tubes' ? 'tube' : 'lens'];
        case 'track': return ['rail', 'stem', 'head', 'lens'];
        case 'linear': return ['canopy', 'cable', 'bar', 'lens'];
        case 'pendant': return ['canopy', 'cord', 'shade', s.form === 'cage' ? 'bulb' : s.form === 'drum' ? 'socket' : s.form === 'schoolhouse' || s.form === 'paper' || s.form === 'globe' ? 'fitter' : 'diffuser'];
        case 'chandelier': return ['canopy', 'rod', 'hub', s.form === 'wagon' ? 'rim' : 'arm', 'candle', 'bulb'];
        case 'fan': return ['canopy', 'rod', 'motor', 'blade', 'iron', 'lamp'];
        case 'lantern': return s.form === 'chochin' ? ['canopy', 'cord', 'paper', 'cap'] : s.form === 'ryukyu' ? ['canopy', 'cord', 'float', 'net'] : ['canopy', 'chain', 'cap', 'pane', 'post', 'flame'];
        case 'bulkhead': return ['base', 'lens', s.form === 'caged' && 'cage'];
        case 'festoon': return ['hook', 'wire', 'socket', 'bulb'];
        case 'sconce': return ['plate', s.form === 'cylinder' ? 'body' : s.form === 'candle' ? 'arm' : s.form === 'gooseneck' ? 'arm' : 'arm', s.form === 'candle' ? 'candle' : s.form === 'coach' ? 'pane' : 'lens'];
        case 'picture': return ['plate', 'arm', 'hood', 'lens'];
        case 'cove': return ['shelf', 'lip', 'strip'];
        case 'table': return ['base', 'neck', 'shade'];
        case 'banker': return ['base', 'stem', 'shade', 'chain'];
        case 'floor': return ['base', 'pole', s.form === 'torchiere' ? 'bowl' : 'shade'];
        case 'andon': return [s.form === 'square' ? 'post' : 'leg', 'paper', 'top'];
        case 'candle': return [s.form === 'jar' ? 'jar' : 'plate', 'wax', 'flame'];
        default: return ['channel', 'lens'];
      }
    },
    build: (s, lod, m) => buildLight(s, lod, m),
  });

  function buildLight(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, kind = s.kind, form = s.form;
    let KEEP = null;
    const ok = (name) => hi || !KEEP || KEEP.test(name);
    const box = (name, ...a) => ok(name) && T.box(name, ...a);
    const lathe = (name, ...a) => ok(name) && T.lathe(name, ...a);
    const rod = (name, ...a) => ok(name) && T.rod(name, ...a);
    const sweep = (name, mat, pts, r, k, side, o = {}) => ok(name) && m.as(name, mat, () => K.sweepPath(m, pts, K.circle(r, N(8, 4)), k, side, o), { joint: true });
    const ring = (name, mat, c, Rr, r, k, n = 24) => sweep(name, mat, Array.from({ length: N(n, 8) }, (_, i) => { const a = (i / N(n, 8)) * PI * 2; return [c[0] + Rr * Math.cos(a), c[1] + Rr * Math.sin(a), c[2]]; }), r, k, [0, 0, 1], { closed: true });
    const kF = lin(s.colors.finish), fMat = FMAT[s.finish], kG = lin(s.colors.glow), kBulb = lin(0xfff4d8), kDark = lin(0x1e1e20), kW = lin(0xf0eee8), kGlass = lin(0xe8eef0);
    const SH = F.SHARP, WALL = F.WALL, WS = { as: { wall: true, sharp: true } };
    const lights = [];
    const color = s.glow === 'red' ? 0xff9a78 : s.glow === 'amber' ? 0xffc488 : s.colors.light;
    const L = (p, power, range, spot) => lights.push(Object.assign({ p: p.map((v) => +v.toFixed(3)), color, power: +power.toFixed(2), range }, spot ? { spot } : {}));
    const DOWN = (angle) => ({ dir: [0, 0, -1], angle });
    // the canopy against the ceiling at (x, y)
    const canopy = (name, x, y, r = 0.06) => lathe(name, fMat, [x, y, H - 0.03], [0, 0, 1], [[0, r * 0.5], [0.02, r * 0.95], [0.03, r]], N(16, 8), kF, WALL);
    // a teardrop flame or a candle bulb standing at p, hgt tall
    const flame = (name, p, hgt, r) => lathe(name, 'bulb', p, [0, 0, 1], [[0, r * 0.5], [hgt * 0.3, r], [hgt * 0.7, r * 0.6], [hgt, r * 0.15]], N(10, 4), kBulb);
    const mount = KD[kind].mount;
    let probes = [{ name: mount === 'ceiling' ? 'drop' : 'height', size: 'h', value: H, range: KD[kind].h }];

    switch (kind) {
      case 'troffer': {
        // a lay-in panel: the frame against the ceiling, a trim round a recessed lens (or louvers)
        KEEP = /^(frame|trim\.[0-3]|lens)$/;
        const t = 0.025, zf = H - 0.008;
        box('frame', 'powder', -W / 2, W / 2, -D / 2, D / 2, zf, H, 0.003, kW, WALL);
        const e = 0.001;
        box('trim.0', 'powder', -W / 2 + e, W / 2 - e, -D / 2 + e, -D / 2 + t, 0, zf + 0.002, 0.003, kW);
        box('trim.1', 'powder', -W / 2 + e, W / 2 - e, D / 2 - t, D / 2 - e, 0, zf + 0.002, 0.003, kW);
        box('trim.2', 'powder', -W / 2 + e, -W / 2 + t, -D / 2 + t - 0.002, D / 2 - t + 0.002, 0, zf + 0.002, 0.003, kW);
        box('trim.3', 'powder', W / 2 - t, W / 2 - e, -D / 2 + t - 0.002, D / 2 - t + 0.002, 0, zf + 0.002, 0.003, kW);
        box('lens', 'lamp', -W / 2 + t - 0.002, W / 2 - t + 0.002, -D / 2 + t - 0.002, D / 2 - t + 0.002, 0.008, zf + 0.002, 0, kG, SH);
        if (form === 'louver' && hi) {
          // parabolic louvers: blades across, under the lens
          const n = Math.max(2, Math.round(W / 0.2) - 1);
          for (let i = 1; i <= n; i++) { const x = -W / 2 + t + ((W - 2 * t) * i) / (n + 1); box('louver.' + i, 'aluminum', x - 0.002, x + 0.002, -D / 2 + t - 0.001, D / 2 - t + 0.001, 0.001, 0.0095, 0, kGlass, SH); }
          box('louver.spine', 'aluminum', -W / 2 + t - 0.001, W / 2 - t + 0.001, -0.002, 0.002, 0.0015, 0.009, 0, kGlass, SH);
        }
        L([0, 0, -0.3], W > 0.9 ? 6 : 4, 7);
        break;
      }
      case 'downlight': {
        // a recessed can: a round trim ring, the lens up inside it
        KEEP = /^(can|trim|lens)$/;
        const r = W / 2;
        lathe('can', form === 'baffle' ? 'powder' : 'aluminum', [0, 0, 0.012], [0, 0, 1], [[0, r - 0.012], [H - 0.012, r - 0.012]], N(24, 8), form === 'baffle' ? kDark : kGlass, WALL);
        if (hi) ring('trim', fMat, [0, 0, 0.006], r - 0.008, 0.006, kF, 24);
        else lathe('trim', fMat, [0, 0, 0], [0, 0, 1], [[0, r - 0.002], [0.012, r - 0.002]], 8, kF);
        lathe('lens', 'lamp', [0, 0, 0.006], [0, 0, 1], [[0, r - 0.022], [0.0065, r - 0.022]], N(20, 8), kG);
        // (a wide flood fading all the way to its edge: a tight one drew hard arcs halfway down the walls, tied to no lamp)
        L([0, 0, -0.2], 2.6, 6, Object.assign(DOWN(1.2), { pen: 1, spill: 0.03 }));
        break;
      }
      case 'batten': {
        // a surface strip: the channel on the ceiling, a wraparound lens or two bare tubes under it
        KEEP = /^(body|lens|tube\.[01]|end\.[01])$/;
        if (form === 'tubes') {
          const tr = 0.013, zb = 2 * tr - 0.002, ys = Math.min(D / 2 - tr - 0.004, 0.035);
          box('body', 'powder', -W / 2, W / 2, -D / 2, D / 2, zb, H, 0.004, kW, WALL);
          for (const [x, j] of [[-W / 2 + 0.02, 0], [W / 2 - 0.02, 1]]) box('end.' + j, 'plastic', x - 0.012, x + 0.012, -D / 2 + 0.004, D / 2 - 0.004, 0.004, zb + 0.002, 0.003, kW);
          for (const [y, j] of [[-ys, 0], [ys, 1]]) rod('tube.' + j, 'bulb', [-W / 2 + 0.03, y, tr], [W / 2 - 0.03, y, tr], tr, kBulb, { n: N(12, 6) });
        } else {
          const zl = H * 0.45;
          box('body', 'powder', -W / 2, W / 2, -D / 2, D / 2, zl, H, 0.004, kW, WALL);
          box('lens', 'lamp', -W / 2 + 0.015, W / 2 - 0.015, -D / 2 + 0.006, D / 2 - 0.006, 0, zl + 0.003, Math.min(D, zl) * 0.4, kG);
        }
        const n = W > 1.6 ? 2 : 1;
        for (let i = 0; i < n; i++) L([-W / 2 + (W * (i + 0.5)) / n, 0, -0.3], 5 / n + 1, 7);
        break;
      }
      case 'track': {
        // a rail with heads on short stems, tipped alternately toward the front and back
        KEEP = /^(rail|stem\.\d|head\.\d)$/;
        box('rail', fMat === 'oak' ? 'powder' : fMat, -W / 2, W / 2, -0.018, 0.018, H - 0.03, H, 0.004, kF, WALL);
        const n = Math.max(3, Math.min(6, Math.round(W / 0.5))), t = (25 * PI) / 180, hr = form === 'gimbal' ? 0.04 : 0.032, Lc = form === 'gimbal' ? 0.09 : 0.12;
        for (let i = 0; i < n; i++) {
          const x = -W / 2 + (W * (i + 0.5)) / n, sg = i % 2 ? 1 : -1, dir = [0, sg * Math.sin(t), -Math.cos(t)];
          const zs = Math.max((Lc + 0.006) * Math.cos(t) + hr * Math.sin(t) + 0.002, H - 0.12);
          rod('stem.' + i, fMat === 'oak' ? 'powder' : fMat, [x, 0, zs - 0.01], [x, 0, H - 0.029], 0.008, kF, { n: N(8, 4) });
          lathe('head.' + i, fMat === 'oak' ? 'powder' : fMat, [x, 0, zs], dir, form === 'gimbal' ? [[0, hr * 0.6], [0.02, hr], [Lc, hr]] : [[0, hr * 0.7], [0.03, hr], [Lc, hr]], N(16, 8), kF);
          const e = [x, dir[1] * Lc, zs + dir[2] * Lc];
          lathe('lens.' + i, 'lamp', [e[0], e[1] - dir[1] * 0.003, e[2] - dir[2] * 0.003], dir, [[0, hr - 0.006], [0.006, hr - 0.006]], N(16, 6), kG);
          L([x, dir[1] * (Lc + 0.05), zs + dir[2] * (Lc + 0.05)], 1.5, 5, { dir, angle: 0.5 });
        }
        break;
      }
      case 'linear': {
        // a suspended LED bar on two aircraft cables
        KEEP = /^(canopy\.[01]|cable\.[01]|bar|lens)$/;
        const bh = 0.06;
        box('bar', 'aluminum', -W / 2, W / 2, -D / 2, D / 2, 0.008, bh, 0.004, fMat === 'oak' ? kDark : kF);
        box('lens', 'lamp', -W / 2 + 0.004, W / 2 - 0.004, -D / 2 + 0.004, D / 2 - 0.004, 0, 0.01, 0, kG, SH);
        for (const [x, j] of [[-W / 2 + 0.15, 0], [W / 2 - 0.15, 1]]) {
          canopy('canopy.' + j, x, 0, 0.04);
          rod('cable.' + j, 'chrome', [x, 0, bh - 0.002], [x, 0, H - 0.028], 0.002, lin(0xb8bcc0), { n: N(6, 4) });
        }
        L([-W / 4, 0, -0.25], 2.6, 6); L([W / 4, 0, -0.25], 2.6, 6);
        break;
      }
      case 'pendant': {
        const r = W / 2;
        let sTop, pc;
        KEEP = /^(canopy|cord|shade|shade\.cap|fitter|socket|diffuser)$/;
        canopy('canopy', 0, 0, 0.05);
        const disc = (rr) => lathe('diffuser', 'lamp', [0, 0, 0], [0, 0, 1], [[0, rr], [0.006, rr]], N(20, 8), kG);
        if (form === 'dome' || form === 'cone' || form === 'bell' || form === 'rattan' || form === 'tin') {
          const hS = form === 'cone' ? Math.min(0.3, r * 1.4) : form === 'bell' ? r * 0.95 : form === 'tin' ? r * 1.6 : r * 0.78;
          let prof;
          if (form === 'cone') prof = [[0, r], [0.008, r], ...[0.25, 0.5, 0.75].map((u) => [0.008 + (hS - 0.028) * u, r + (0.035 - r) * u]), [hS - 0.02, 0.035], [hS, 0.03]];
          else if (form === 'bell') prof = [[0, r], [0.012, r * 0.96], [hS * 0.3, r * 0.64], [hS * 0.7, r * 0.46], [hS, r * 0.18]];
          else if (form === 'tin') prof = [[0, r * 0.86], [hS * 0.75, r * 0.86], [hS * 0.8, r * 0.7], [hS, r * 0.22]];
          else prof = Array.from({ length: N(9, 4) }, (_, i) => { const u = i / (N(9, 4) - 1); return [hS * Math.sin((u * PI) / 2), Math.max(0.03, r * Math.cos((u * PI) / 2))]; });
          lathe('shade', form === 'rattan' ? 'rattan' : fMat, [0, 0, 0.004], [0, 0, 1], prof, N(24, 8), form === 'rattan' ? lin(0xc89a5a) : kF);
          disc((form === 'tin' ? r * 0.86 : r) * 0.9);
          if (form === 'tin' && hi) for (const [z, j] of [[hS * 0.25, 0], [hS * 0.55, 1]]) ring('shade.band.' + j, fMat, [0, 0, z], r * 0.86 + 0.002, 0.004, kF, 24);
          sTop = hS + 0.004; pc = [0, 0, -0.05];
        } else if (form === 'schoolhouse' || form === 'paper' || form === 'globe') {
          // a glowing globe: schoolhouse opal glass under a fitter, a paper ball, a colored glass drop
          const neck = form === 'paper' ? 0.03 : r * 0.45, n = N(12, 5);
          const a1 = Math.acos(Math.min(0.99, neck / r));
          const prof = Array.from({ length: n }, (_, i) => { const a = -PI / 2 + ((a1 + PI / 2) * i) / (n - 1); return [r + r * Math.sin(a), Math.max(0.012, r * Math.cos(a))]; });
          if (form === 'globe') { prof.forEach((q) => { q[0] *= 1.25; }); }
          lathe('shade', 'lamp', [0, 0, 0], [0, 0, 1], prof, N(24, 8), kG);
          const gTop = prof[prof.length - 1][0];
          const fh = form === 'paper' ? 0.02 : 0.05;
          lathe('fitter', fMat, [0, 0, gTop - 0.004], [0, 0, 1], [[0, neck * 1.05], [fh * 0.6, neck * 1.05], [fh, neck * 0.6]], N(16, 8), kF);
          if (form === 'paper' && hi) for (let j = 1; j < 4; j++) { const a = -PI / 2 + (j * PI) / 4; ring('shade.rib.' + j, 'paper', [0, 0, r + r * Math.sin(a)], r * Math.cos(a) + 0.0005, 0.002, kG, 28); }
          sTop = gTop - 0.004 + fh; pc = [0, 0, form === 'globe' ? r * 1.25 : r];
        } else if (form === 'drum') {
          const hS = Math.min(0.3, r * 0.75);
          lathe('shade', 'lamp', [0, 0, 0], [0, 0, 1], [[0, r], [hS, r]], N(32, 12), kG);
          if (hi) for (const [z, j] of [[0.004, 0], [hS - 0.004, 1]]) ring('shade.rim.' + j, fMat, [0, 0, z], r + 0.002, 0.004, kF, 32);
          lathe('socket', fMat, [0, 0, hS - 0.005], [0, 0, 1], [[0, 0.04], [0.03, 0.03]], N(12, 6), kF);
          sTop = hS + 0.025; pc = [0, 0, hS * 0.4];
        } else {
          // cage: rings and bars round a bare bulb
          const ch = Math.min(0.28, (H - 0.1) * 0.5), cr = r;
          lathe('bulb', 'bulb', [0, 0, 0.02], [0, 0, 1], [[0, 0.01], [0.05, 0.045], [0.13, 0.05], [ch - 0.05, 0.02]], N(12, 6), kBulb);
          if (hi) {
            for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; rod('shade.bar.' + i, 'iron', [Math.cos(a) * cr, Math.sin(a) * cr, 0.012], [Math.cos(a) * cr * 0.6, Math.sin(a) * cr * 0.6, ch - 0.03], 0.003, kF, { n: 4 }); }
            ring('shade', 'iron', [0, 0, 0.012], cr, 0.004, kF, 16);
            ring('shade.ring', 'iron', [0, 0, ch - 0.03], cr * 0.6, 0.004, kF, 16);
          } else lathe('shade', 'iron', [0, 0, 0.008], [0, 0, 1], [[0, cr + 0.004], [ch - 0.03, cr * 0.6]], 6, kF);
          lathe('shade.cap', 'iron', [0, 0, ch - 0.035], [0, 0, 1], [[0, cr * 0.64], [0.035, cr * 0.4]], N(12, 6), kF);
          sTop = ch; pc = [0, 0, 0.09];
        }
        rod('cord', 'rubber', [0, 0, sTop - 0.004], [0, 0, H - 0.028], 0.004, kDark, { n: N(6, 4) });
        L(pc, form === 'cage' ? 2.4 : 3, 6);
        break;
      }
      case 'chandelier': {
        const Rr = W / 2 - 0.05;
        canopy('canopy', 0, 0);
        if (form === 'antler') {
          KEEP = /^(canopy|rod|hub|arm\.[0-9])$/;
          const n = 6, hz = 0.12, kA = lin(0xd8c8a8);
          rod('rod', 'iron', [0, 0, hz + 0.17], [0, 0, H - 0.028], 0.014, kDark, { n: N(10, 6) });
          lathe('hub', 'iron', [0, 0, hz - 0.06], [0, 0, 1], [[0, 0.03], [0.06, 0.07], [0.2, 0.05], [0.24, 0.03]], N(16, 8), kDark);
          for (let i = 0; i < n; i++) {
            const a = (i / n) * PI * 2, c = Math.cos(a), sn = Math.sin(a);
            const pts = Array.from({ length: 8 }, (_, j) => { const t = j / 7; const rr = 0.066 + (Rr - 0.066) * t, z = hz + 0.04 - 0.1 * Math.sin(t * PI) + 0.22 * t * t; return [c * rr, sn * rr, z]; });
            m.as('arm.' + i, 'gloss', () => K.sweepPath(m, hi ? pts : [pts[0], pts[2], pts[4], pts[7]], K.circle(0.02, N(8, 4)), kA, [0, 0, 1], { scale: (j, nn) => 1 - 0.5 * (j / (nn - 1)) }), { joint: true });
            if (hi) {
              for (const [j, k2] of [[3, 0], [5, 1]]) { const p = pts[j]; rod('arm.tine.' + i + '.' + k2, 'gloss', p, [p[0] * 1.05, p[1] * 1.05, p[2] + 0.12], 0.007, kA, { n: 6 }); }
              const p = pts[7];
              lathe('candle.' + i, 'china', [p[0], p[1], p[2] - 0.004], [0, 0, 1], [[0, 0.02], [0.02, 0.025], [0.025, 0.014], [0.1, 0.014]], 10, lin(0xf0eadc));
              flame('bulb.' + i, [p[0], p[1], p[2] + 0.094], 0.045, 0.014);
            }
          }
          L([0, 0, hz + 0.25], 4.5, 7);
        } else if (form === 'wagon') {
          // a wagon wheel hung flat on three chains, candle cups round its rim
          KEEP = /^(canopy|rod|hub|rim|spoke\.\d|chain\.\d|apex|cup\.\d+)$/;
          const kWd = lin(0x4a3020), zr = 0.04, tr = 0.028, zA = Math.min(0.4, H - 0.12), n = Math.max(6, Math.round(Rr * 14));
          ring('rim', 'oak', [0, 0, zr], Rr, tr, kWd, 32);
          lathe('hub', 'oak', [0, 0, zr - 0.035], [0, 0, 1], [[0, 0.06], [0.07, 0.06]], N(16, 8), kWd);
          for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; rod('spoke.' + i, 'oak', [Math.cos(a) * 0.05, Math.sin(a) * 0.05, zr], [Math.cos(a) * (Rr - 0.01), Math.sin(a) * (Rr - 0.01), zr], 0.014, kWd, { n: N(8, 4) }); }
          for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.3; rod('chain.' + i, 'iron', [Math.cos(a) * Rr, Math.sin(a) * Rr, zr + tr - 0.004], [0, 0, zA], 0.004, kDark, { n: N(6, 4) }); }
          lathe('apex', 'iron', [0, 0, zA - 0.02], [0, 0, 1], [[0, 0.025], [0.04, 0.025]], N(12, 6), kDark);
          rod('rod', 'iron', [0, 0, zA + 0.015], [0, 0, H - 0.028], 0.01, kDark, { n: N(8, 4) });
          for (let i = 0; i < n; i++) {
            const a = ((i + 0.5) / n) * PI * 2, x = Math.cos(a) * Rr, y = Math.sin(a) * Rr, z = zr + tr - 0.005;
            lathe('cup.' + i, 'iron', [x, y, z], [0, 0, 1], [[0, 0.03], [0.015, 0.035]], N(12, 4), kDark);
            if (hi) { lathe('candle.' + i, 'china', [x, y, z + 0.013], [0, 0, 1], [[0, 0.013], [0.08, 0.013]], 10, lin(0xf0eadc)); flame('bulb.' + i, [x, y, z + 0.09], 0.045, 0.014); }
          }
          L([0, 0, zr + 0.12], 5, 7);
        } else {
          // arms: S-curved arms from an urn hub, a candle on each
          KEEP = /^(canopy|rod|hub|arm\.\d|cup\.\d)$/;
          const n = W > 0.8 ? 6 : 5, hz = 0.12;
          lathe('hub', fMat, [0, 0, 0], [0, 0, 1], [[0, 0.012], [0.04, 0.03], [0.1, 0.06], [0.16, 0.05], [0.22, 0.03]], N(16, 8), kF);
          rod('rod', fMat, [0, 0, 0.21], [0, 0, H - 0.028], 0.012, kF, { n: N(10, 6) });
          for (let i = 0; i < n; i++) {
            const a = (i / n) * PI * 2, c = Math.cos(a), sn = Math.sin(a);
            const pts = Array.from({ length: 9 }, (_, j) => { const t = j / 8, rr = 0.05 + (Rr - 0.05) * t, z = hz - 0.07 * Math.sin(t * PI) + 0.08 * t; return [c * rr, sn * rr, z]; });
            sweep('arm.' + i, fMat, hi ? pts : [pts[0], pts[4], pts[8]], 0.009, kF, [0, 0, 1]);
            const p = pts[8];
            lathe('cup.' + i, fMat, [p[0], p[1], p[2] - 0.006], [0, 0, 1], [[0, 0.02], [0.008, 0.038], [0.016, 0.038]], N(16, 4), kF);
            if (hi) { lathe('candle.' + i, 'china', [p[0], p[1], p[2] + 0.009], [0, 0, 1], [[0, 0.012], [0.09, 0.012]], 10, lin(0xf4f0e4)); flame('bulb.' + i, [p[0], p[1], p[2] + 0.097], 0.045, 0.014); }
          }
          L([0, 0, hz + 0.18], 4.5, 7);
        }
        break;
      }
      case 'fan': {
        // canopy, downrod, motor, blades on irons, the light kit's bowl underneath
        KEEP = /^(canopy|rod|motor|blade\.[0-9]|lamp)$/;
        const span = W / 2, mz = 0.1, mh = 0.13, n = form === 'cane' ? 5 : form === 'metal' ? 3 : 5;
        const bMat = form === 'cane' ? 'rattan' : form === 'metal' ? 'powder' : 'oak';
        const kB = form === 'cane' ? lin(0xc89a5a) : form === 'metal' ? kF : lin(F.pick([0x6a4a2a, 0x2a1a10, 0xa87848, 0xd8c09a], R));
        canopy('canopy', 0, 0);
        rod('rod', fMat, [0, 0, mz + mh - 0.01], [0, 0, H - 0.028], 0.012, kF, { n: N(10, 6) });
        lathe('motor', fMat, [0, 0, mz], [0, 0, 1], [[0, 0.07], [0.02, 0.1], [0.1, 0.1], [mh, 0.05]], N(20, 8), kF);
        lathe('lamp', 'lamp', [0, 0, 0], [0, 0, 1], [[0, 0.02], [0.04, 0.075], [mz + 0.004, 0.085]], N(16, 8), kG);
        const bw = form === 'cane' ? 0.08 : form === 'metal' ? 0.07 : 0.06;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * PI * 2 + 0.3, u = [Math.cos(a), Math.sin(a), 0], v = [-Math.sin(a), Math.cos(a), 0];
          const bz = mz + 0.035, r0 = 0.16;
          if (hi) m.as('iron.' + i, 'powder', () => F.slab(m, { o: [0, 0, bz - 0.006], u, v, w: [0, 0, 1] }, [[0.09, -0.015], [r0 + 0.1, -0.02], [r0 + 0.1, 0.02], [0.09, 0.015]], 0, 0.006, 0, kF, { nE: 1, nT: 1 }), { joint: true, sharp: true });
          const tip = [];
          for (let k = 1; k < 6; k++) { const t = -PI / 2 + (PI * k) / 6; tip.push([span - bw + bw * Math.cos(t), bw * Math.sin(t)]); }
          const outline = form === 'cane' ? [[r0, -0.05], [span * 0.6, -bw], [span - bw, -bw * 0.9], ...tip, [span - bw, bw * 0.9], [span * 0.6, bw], [r0, 0.05]] : [[r0, -bw], [span - bw, -bw], ...tip, [span - bw, bw], [r0, bw]];
          m.as('blade.' + i, bMat, () => F.slab(m, { o: [0, 0, bz], u, v, w: [0, 0, 1] }, hi ? F.densify(outline, 0.25) : [[0.09, -bw], [span - bw, -bw], [span, 0], [span - bw, bw], [0.09, bw]], 0, 0.008, 0, kB, { nE: 1, nT: 1, inset: hi ? 0.02 : undefined }), { joint: true, sharp: true });
        }
        L([0, 0, -0.1], 3.5, 7);
        break;
      }
      case 'lantern': {
        const r = W / 2;
        if (form === 'chochin') {
          // a paper lantern: ribbed body, black caps, a cord to the canopy
          KEEP = /^(canopy|cord|paper|cap\.[01])$/;
          const Lh = Math.min(H - 0.15, r * 2.4);
          canopy('canopy', 0, 0, 0.05);
          lathe('cap.0', 'gloss', [0, 0, 0], [0, 0, 1], [[0, r * 0.45], [0.03, r * 0.45]], N(16, 8), kDark);
          const prof = [], ribs = hi ? 18 : 6;
          for (let i = 0; i <= ribs; i++) { const t = i / ribs, rr = r * (0.48 + 0.52 * Math.sin(t * PI)) * (hi && i % 2 && i < ribs ? 0.985 : 1); prof.push([Lh * t, rr]); }
          prof[0][1] = r * 0.45; prof[ribs][1] = r * 0.45;
          lathe('paper', 'lamp', [0, 0, 0.03], [0, 0, 1], prof, N(20, 8), kG);
          lathe('cap.1', 'gloss', [0, 0, 0.03 + Lh], [0, 0, 1], [[0, r * 0.45], [0.025, r * 0.45], [0.035, r * 0.2]], N(16, 8), kDark);
          rod('cord', 'rubber', [0, 0, 0.03 + Lh + 0.03], [0, 0, H - 0.028], 0.004, kDark, { n: N(6, 4) });
          L([0, 0, 0.03 + Lh / 2], 2, 5);
        } else if (form === 'ryukyu') {
          // a glass fishing float in a rope net
          KEEP = /^(canopy|cord|float|net\.knot)$/;
          const fr = r * 0.82, zc = fr + 0.004, kRope = lin(0xb89a6a);
          canopy('canopy', 0, 0, 0.04);
          lathe('float', 'lamp', [0, 0, 0.004], [0, 0, 1], Array.from({ length: N(13, 5) }, (_, i) => { const a = -PI / 2 + (PI * i) / (N(13, 5) - 1); return [fr + fr * Math.sin(a), Math.max(0.01, fr * Math.cos(a))]; }), N(24, 8), kG);
          if (hi) {
            for (let i = 0; i < 4; i++) {
              const a = (i / 4) * PI, nrm = [-Math.sin(a), Math.cos(a), 0];
              sweep('net.' + i, 'fabric', Array.from({ length: 28 }, (_, j) => { const t = (j / 28) * PI * 2, rr = fr + 0.004; return [Math.cos(a) * rr * Math.cos(t), Math.sin(a) * rr * Math.cos(t), zc + rr * Math.sin(t)]; }), 0.003, kRope, nrm, { closed: true });
            }
            ring('net.belt', 'fabric', [0, 0, zc], fr + 0.004, 0.003, kRope, 28);
          }
          lathe('net.knot', 'fabric', [0, 0, zc + fr - 0.004], [0, 0, 1], [[0, 0.02], [0.03, 0.012]], N(10, 4), kRope);
          rod('cord', 'fabric', [0, 0, zc + fr + 0.024], [0, 0, H - 0.028], 0.004, kRope, { n: N(6, 4) });
          L([0, 0, zc], 1.6, 5);
        } else {
          // a gas-style box lantern: plate, posts, glass panes, a pyramid cap, a flame on its burner
          KEEP = /^(canopy|chain|cap|base|post\.\d|pane\.\d)$/;
          const s2 = Math.min(r * 0.7, 0.14), hb = Math.min(0.34, H * 0.45);
          canopy('canopy', 0, 0, 0.05);
          box('base', fMat, -s2 - 0.01, s2 + 0.01, -s2 - 0.01, s2 + 0.01, 0, 0.02, 0.003, kF);
          const pane = { as: { sharp: true, solid: false } };
          if (!hi) box('pane.0', 'glass', -s2, s2, -s2, s2, 0.018, hb + 0.002, 0, kGlass, pane);
          if (hi) for (const [x, y, i] of T.corners(-s2, s2, -s2, s2)) rod('post.' + i, fMat, [x, y, 0.016], [x, y, hb + 0.004], 0.007, kF, { n: N(8, 4) });
          if (hi) box('pane.0', 'glass', -s2 + 0.004, s2 - 0.004, -s2 - 0.002, -s2 + 0.002, 0.018, hb + 0.002, 0, kGlass, pane);
          if (hi) box('pane.1', 'glass', -s2 + 0.004, s2 - 0.004, s2 - 0.002, s2 + 0.002, 0.018, hb + 0.002, 0, kGlass, pane);
          if (hi) box('pane.2', 'glass', -s2 - 0.002, -s2 + 0.002, -s2 + 0.004, s2 - 0.004, 0.018, hb + 0.002, 0, kGlass, pane);
          if (hi) box('pane.3', 'glass', s2 - 0.002, s2 + 0.002, -s2 + 0.004, s2 - 0.004, 0.018, hb + 0.002, 0, kGlass, pane);
          lathe('cap', fMat, [0, 0, hb], [0, 0, 1], [[0, (s2 + 0.02) * 1.42], [0.015, (s2 + 0.02) * 1.42], [Math.min(0.12, s2), 0.02]], 4, kF);
          if (hi) { lathe('flame.burner', fMat, [0, 0, 0.018], [0, 0, 1], [[0, 0.015], [0.06, 0.012]], 10, kF); flame('flame', [0, 0, 0.076], 0.06, 0.016); }
          rod('chain', 'iron', [0, 0, hb + Math.min(0.12, s2) - 0.005], [0, 0, H - 0.028], 0.005, kDark, { n: N(6, 4) });
          L([0, 0, hb * 0.45], 1.8, 5);
        }
        break;
      }
      case 'bulkhead': {
        // a surface light for a back room or a stair: an oval lens on a base, caged or plain
        KEEP = /^(base)$/;
        box('base', 'powder', -W / 2, W / 2, -D / 2, D / 2, hi ? H - 0.025 : 0, H, 0.006, fMat === 'oak' ? kDark : kF, WALL);
        const zl = H - 0.023, lr = Math.min(D / 2 - 0.012, zl) * 0.9;
        box('lens', 'lamp', -W / 2 + 0.015, W / 2 - 0.015, -D / 2 + 0.012, D / 2 - 0.012, 0, zl, lr, kG);
        if (form === 'caged' && hi) {
          const ay = D / 2 - 0.006, az = zl + 0.002;
          for (let i = 0; i < 3; i++) {
            const x = -W / 2 + 0.04 + ((W - 0.08) * i) / 2;
            sweep('cage.' + i, 'iron', Array.from({ length: 13 }, (_, j) => { const t = PI + (PI * j) / 12; return [x, ay * Math.cos(t), zl + 0.002 + az * Math.sin(t)]; }), 0.003, kF, [1, 0, 0]);
          }
          sweep('cage.ring', 'iron', [[-W / 2 + 0.03, 0, -0.001 + 0.004], [W / 2 - 0.03, 0, 0.003]], 0.003, kF, [0, 1, 0]);
        }
        L([0, 0, -0.2], 2.2, 5);
        break;
      }
      case 'festoon': {
        // string lights on a sagging wire between two hooks
        KEEP = /^(hook\.[01]|wire|bulb\.\d+)$/;
        const x0 = -W / 2 + 0.02, x1 = W / 2 - 0.02, zt = H - 0.03, zm = 0.11, br = form === 'edison' ? 0.03 : 0.028;
        const zw = (x) => zm + (zt - zm) * Math.pow((2 * x) / (x1 - x0), 2);
        for (const [x, j] of [[x0, 0], [x1, 1]]) lathe('hook.' + j, fMat === 'oak' ? 'powder' : fMat, [x, 0, zt - 0.01], [0, 0, 1], [[0, 0.012], [0.04, 0.02]], N(10, 6), kF, WALL);
        const nP = N(24, 8), wire = Array.from({ length: nP + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / nP; return [x, 0, zw(x)]; });
        sweep('wire', 'rubber', wire, 0.003, kDark, [0, 1, 0]);
        // (a bulb hangs from the wire as drawn: at L1 its few straight lengths)
        const onWire = (x) => { const u = ((x - x0) / (x1 - x0)) * nP, i = Math.min(nP - 1, Math.floor(u)); return wire[i][2] + (wire[i + 1][2] - wire[i][2]) * (u - i); };
        const n = Math.max(4, Math.round((x1 - x0) / 0.33));
        for (let i = 0; i < n; i++) {
          const x = x0 + ((x1 - x0) * (i + 0.5)) / n, z = onWire(x);
          lathe('socket.' + i, 'rubber', [x, 0, z - 0.036], [0, 0, 1], [[0, 0.012], [0.038, 0.012]], N(10, 4), kDark);
          // (at L1 the bulb hangs from the wire itself, no socket)
          const bz = hi ? z - 0.034 : z - 0.002;
          const bp = form === 'edison' ? [[0, 0.01], [0.02, 0.022], [0.06, br * 0.9], [0.085, 0.01]] : [[0, 0.01], [0.012, br * 0.8], [br, br], [br * 1.8, 0.008]];
          lathe('bulb.' + i, 'bulb', [x, 0, bz], [0, 0, -1], hi ? bp : [[0, 0.01], ...bp.map(([u, v]) => [u + 0.032, v])], N(10, 4), kBulb);
        }
        L([-W / 4, 0, zm - 0.1], 1.4, 4); L([W / 4, 0, zm - 0.1], 1.4, 4);
        break;
      }
      case 'sconce': {
        // a wall plate, and on it a cylinder, a candle arm, a gooseneck shade or a coach lantern
        const yb = D / 2, ph = Math.min(0.14, H * 0.5), pw = 0.05;
        if (form === 'cylinder') {
          KEEP = /^(plate|arm|body)$/;
          const rC = Math.min(W, D - 0.06) / 2, yc = yb - 0.05 - rC, zc = H / 2;
          box('plate', fMat, -pw, pw, yb - 0.012, yb, zc - ph / 2, zc + ph / 2, 0.003, kF, WALL);
          box('arm', fMat, -0.012, 0.012, yc + rC - 0.005, yb - 0.011, zc - 0.012, zc + 0.012, 0.003, kF);
          lathe('body', fMat, [0, yc, 0.006], [0, 0, 1], [[0, rC], [H - 0.012, rC]], N(24, 8), kF);
          lathe('lens.0', 'lamp', [0, yc, 0], [0, 0, 1], [[0, rC - 0.008], [0.0065, rC - 0.008]], N(16, 6), kG);
          lathe('lens.1', 'lamp', [0, yc, H - 0.0065], [0, 0, 1], [[0, rC - 0.008], [0.0065, rC - 0.008]], N(16, 6), kG);
          L([0, yc - rC - 0.05, H / 2], 1.3, 4);
        } else if (form === 'candle') {
          KEEP = /^(plate|arm|cup|candle|candle\.flame)$/;
          const yc = -D / 2 + 0.04, zc = H * 0.35;
          box('plate', fMat, -pw, pw, yb - 0.012, yb, zc - 0.02, zc - 0.02 + ph, 0.003, kF, WALL);
          const pts = Array.from({ length: 7 }, (_, j) => { const t = j / 6; return [0, yb - 0.01 - (yb - 0.01 - yc) * t, zc + 0.03 - 0.06 * Math.sin(t * PI) + 0.02 * t]; });
          sweep('arm', fMat, hi ? pts : [pts[0], pts[3], pts[6]], 0.008, kF, [1, 0, 0]);
          const p = pts[6];
          lathe('cup', fMat, [0, p[1], p[2] - 0.006], [0, 0, 1], [[0, 0.02], [0.008, 0.036], [0.016, 0.036]], N(16, 6), kF);
          const top = H - 0.05;
          lathe('candle', 'china', [0, p[1], p[2] + 0.009], [0, 0, 1], [[0, 0.012], [Math.max(0.05, top - p[2] - 0.009), 0.012]], N(10, 6), lin(0xf4f0e4));
          const fz = p[2] + 0.009 + Math.max(0.05, top - p[2] - 0.009) - 0.002;
          if (hi) flame('candle.flame', [0, p[1], fz], 0.045, 0.014);
          else lathe('candle.flame', 'bulb', [0, p[1], fz], [0, 0, 1], [[0, 0.014], [0.045, 0.014]], 4, kBulb);
          L([0, p[1], top + 0.02], 1.0, 4);
        } else if (form === 'gooseneck') {
          // a barn light: an arm curving out and down to a dome shade
          KEEP = /^(plate|arm|shade|lens)$/;
          const r = W / 2, hS = Math.min(r * 0.6, H * 0.35), yc = -D / 2 + r;
          box('plate', fMat === 'oak' ? 'powder' : fMat, -pw, pw, yb - 0.012, yb, H - ph, H, 0.003, kF, WALL);
          const zt = H - ph / 2, zs = hS + 0.002;
          const pts = Array.from({ length: 8 }, (_, j) => { const t = (j / 7) * (PI / 2); return [0, yb - 0.01 - (yb - 0.01 - yc) * Math.cos(t), zs + (zt - zs) * Math.sin(t)]; });
          sweep('arm', fMat === 'oak' ? 'powder' : fMat, hi ? pts : [pts[0], pts[3], pts[7]], 0.009, kF, [1, 0, 0]);
          lathe('shade', fMat === 'oak' ? 'powder' : fMat, [0, yc, 0.004], [0, 0, 1], Array.from({ length: N(8, 3) }, (_, i) => { const u = i / (N(8, 3) - 1); return [hS * Math.sin((u * PI) / 2), Math.max(0.025, r * Math.cos((u * PI) / 2))]; }), N(24, 8), kF);
          lathe('lens', 'lamp', [0, yc, 0], [0, 0, 1], [[0, r * 0.88], [0.006, r * 0.88]], N(20, 6), kG);
          L([0, yc, -0.1], 1.6, 5, DOWN(0.9));
        } else {
          // a coach lantern on a bracket
          KEEP = /^(plate|arm|cap|base|post\.\d|pane\.\d)$/;
          const s2 = Math.max(0.03, Math.min(W / 2 - 0.01, 0.08, (D - 0.06) / 2)), yc = -D / 2 + s2 + 0.012, hb = H - 0.08, zb = 0.03;
          box('plate', fMat, -pw * 0.8, pw * 0.8, yb - 0.012, yb, hb * 0.35, hb * 0.35 + ph, 0.003, kF, WALL);
          box('arm', fMat, -0.01, 0.01, yc + s2, yb - 0.011, hb * 0.35 + 0.02, hb * 0.35 + 0.04, 0.003, kF);
          box('base', fMat, -s2 - 0.01, s2 + 0.01, yc - s2 - 0.01, yc + s2 + 0.01, zb - 0.02, zb, 0.003, kF);
          lathe('base.finial', fMat, [0, yc, 0], [0, 0, 1], [[0, 0.004], [0.012, 0.015]], N(10, 4), kF);
          const pane = { as: { sharp: true, solid: false } };
          if (hi) {
            for (const [x, y, i] of T.corners(-s2, s2, yc - s2, yc + s2)) rod('post.' + i, fMat, [x, y, zb - 0.004], [x, y, hb + 0.004], 0.006, kF, { n: 8 });
            box('pane.0', 'glass', -s2 + 0.004, s2 - 0.004, yc - s2 - 0.002, yc - s2 + 0.002, zb - 0.002, hb + 0.002, 0, kGlass, pane);
            box('pane.1', 'glass', -s2 - 0.002, -s2 + 0.002, yc - s2 + 0.004, yc + s2 - 0.004, zb - 0.002, hb + 0.002, 0, kGlass, pane);
            box('pane.2', 'glass', s2 - 0.002, s2 + 0.002, yc - s2 + 0.004, yc + s2 - 0.004, zb - 0.002, hb + 0.002, 0, kGlass, pane);
            box('pane.3', 'glass', -s2 + 0.004, s2 - 0.004, yc + s2 - 0.002, yc + s2 + 0.002, zb - 0.002, hb + 0.002, 0, kGlass, pane);
          } else box('pane.0', 'glass', -s2, s2, yc - s2, yc + s2, zb - 0.002, hb + 0.002, 0, kGlass, pane);
          lathe('cap', fMat, [0, yc, hb], [0, 0, 1], [[0, (s2 + 0.02) * 1.42], [0.012, (s2 + 0.02) * 1.42], [H - hb, 0.015]], 4, kF);
          if (hi) { lathe('pane.burner', fMat, [0, yc, zb - 0.002], [0, 0, 1], [[0, 0.012], [0.05, 0.01]], 10, kF); flame('pane.flame', [0, yc, zb + 0.046], 0.05, 0.014); }
          L([0, yc, hb * 0.5], 1.2, 4);
        }
        break;
      }
      case 'picture': {
        // a picture light: a hood on two arms out from a plate, lit along its underside
        KEEP = /^(plate|arm\.0|hood)$/;
        const yb = D / 2, hr = H / 2, yh = -D / 2 + hr;
        box('plate', fMat, -0.04, 0.04, yb - 0.012, yb, 0, 0.08, 0.003, kF, WALL);
        for (const [x, j] of [[-0.025, 0], [0.025, 1]]) rod('arm.' + j, fMat, [x, yb - 0.01, 0.04], [x, yh + hr * 0.5, H - hr], 0.006, kF, { n: N(8, 4) });
        m.as('hood', fMat, () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, Array.from({ length: N(16, 4) }, (_, i) => { const a = (PI * i) / (N(16, 4) - 1); return [yh + hr * Math.cos(a), H - hr + hr * Math.sin(a)]; }), -W / 2, W / 2, N(0.002, 0), kF, { nE: N(2, 1), nT: 1 }), { joint: true });
        box('lens', 'lamp', -W / 2 + 0.01, W / 2 - 0.01, yh - hr + 0.006, yh + hr - 0.006, H - hr - 0.004, H - hr + 0.002, 0, kG, SH);
        L([0, yh - 0.05, H - hr - 0.1], 0.8, 3, { dir: [0, 0.5, -0.87], angle: 0.6 });
        break;
      }
      case 'cove': {
        // a ledge high on a wall hiding an LED strip that lights the ceiling
        KEEP = /^(shelf|lip|strip)$/;
        const yb = D / 2, t = 0.018;
        box('shelf', 'powder', -W / 2 + 0.002, W / 2 - 0.002, -D / 2 + 0.003, yb, 0, t, 0.003, kW, WALL);
        const g9 = hi ? 0.009 : 0; box('lip', 'powder', -W / 2, W / 2, -D / 2 + g9, -D / 2 + t, t - 0.002, H, 0.002, kW);
        // (molded: a bead low on it, a round one under its top; closed ends; the little lamps along the strip)
        if (hi) { const f = -D / 2 + g9; box('lip.molding', 'powder', -W / 2 + 0.001, W / 2 - 0.001, -D / 2, f + 0.0013, H - 0.017, H - 0.0012, 0, kW); box('lip.molding', 'powder', -W / 2 + 0.0024, W / 2 - 0.0024, -D / 2 + 0.004, f + 0.0026, H - 0.027, H - 0.0165, 0, kW); box('lip.molding', 'powder', -W / 2 + 0.001, W / 2 - 0.001, -D / 2 + 0.003, f + 0.0013, 0.0215, 0.033, 0, kW); for (const e of [-1, 1]) box('lip.end', 'powder', e > 0 ? W / 2 - 0.012 : -W / 2 + 0.0025, e > 0 ? W / 2 - 0.0025 : -W / 2 + 0.012, -D / 2 + t - 0.001, yb, t - 0.001, H - 0.03, 0.002, kW, WALL); const k9 = Math.min(30, Math.floor(W / 0.08)); for (let i = 0; i < k9; i++) { const x = -W / 2 + 0.05 + ((W - 0.1) * (i + 0.5)) / k9; box('strip.lamp', 'lamp', x - 0.006, x + 0.006, -D / 2 + t + 0.014, -D / 2 + t + 0.026, t + 0.0075, t + 0.0115, 0, lin(0xffffff), SH); } }
        box('strip', 'lamp', -W / 2 + 0.02, W / 2 - 0.02, -D / 2 + t + 0.01, -D / 2 + t + 0.03, t - 0.002, t + 0.008, 0, kG, SH);
        const n = Math.max(1, Math.round(W / 1.2));
        for (let i = 0; i < n; i++) L([-W / 2 + (W * (i + 0.5)) / n, 0, H + 0.25], 0.9 * (W / n), 3.5);
        break;
      }
      case 'table': {
        // a table lamp: a turned or jar base, a neck, a drum or empire shade
        KEEP = /^(base|neck|shade)$/;
        const r = W / 2, hS = Math.min(0.28, H * 0.4), zS = H - hS, ceramic = s.finish === 'white' || s.finish === 'green' || s.finish === 'red' || s.finish === 'black';
        const br = Math.max(0.06, r * 0.45), hb = zS * 0.62;
        const kBase = ceramic ? lin(F.pick([0xe8e0d0, 0x5a7a8a, 0x2a4a5a, 0x8a3a2a, 0x3a5a3a, 0xd8c8a0], R)) : kF;
        lathe('base', ceramic ? 'china' : fMat, [0, 0, 0], [0, 0, 1], ceramic ? [[0, br * 0.7], [hb * 0.15, br], [hb * 0.55, br * 1.05], [hb * 0.9, br * 0.55], [hb, br * 0.35]] : [[0, br], [0.025, br], [0.035, br * 0.45], [hb * 0.5, br * 0.35], [hb * 0.85, br * 0.45], [hb, br * 0.3]], N(24, 8), kBase);
        rod('neck', 'brass', [0, 0, hb - 0.004], [0, 0, zS + 0.015], 0.01, lin(0xb8923a), { n: N(8, 4) });
        lathe('shade', 'lamp', [0, 0, zS], [0, 0, 1], form === 'empire' ? [[0, r], [hS, r * 0.55]] : [[0, r * 0.9], [hS, r * 0.86]], N(28, 8), kG);
        L([0, 0, zS + hS * 0.4], 1.3, 4);
        break;
      }
      case 'banker': {
        // a banker's lamp: a brass base, a stem, a green half-round shade, a pull chain
        KEEP = /^(base|stem|shade)$/;
        const kB = lin(0xb8923a), rr = Math.min(0.06, D / 2 - 0.02), zS = H - rr, Ls = W * 0.9;
        box('base', 'brass', -W * 0.3, W * 0.3, -D / 2, D / 2, 0, 0.03, 0.008, kB);
        rod('stem', 'brass', [0, 0.02, 0.028], [0, 0.02, zS + 0.01], 0.008, kB, { n: N(10, 6) });
        T.prism('shade', 'lamp', Array.from({ length: N(10, 4) }, (_, i) => { const a = (PI * i) / (N(10, 4) - 1); return [rr * Math.cos(a), zS + rr * Math.sin(a)]; }), -Ls / 2, Ls / 2, 0.004, kG, { axis: 'x' });
        if (hi) { rod('chain', 'brass', [0.05, -rr * 0.5, zS + 0.002], [0.05, -rr * 0.5, zS - 0.08], 0.002, kB, { n: 4 }); lathe('chain.knob', 'brass', [0.05, -rr * 0.5, zS - 0.095], [0, 0, 1], [[0, 0.004], [0.016, 0.006]], 8, kB); }
        L([0, 0, zS - 0.06], 1.0, 3, DOWN(1.0));
        break;
      }
      case 'floor': {
        // a floor lamp: a heavy base, a pole, an uplight bowl (torchiere) or a drum shade
        KEEP = /^(base|pole|bowl|shade)$/;
        const br = Math.max(0.13, W * 0.33);
        lathe('base', fMat === 'oak' ? 'iron' : fMat, [0, 0, 0], [0, 0, 1], [[0, br], [0.02, br], [0.035, br * 0.6], [0.05, 0.03]], N(24, 8), fMat === 'oak' ? kDark : kF);
        if (form === 'torchiere') {
          const hB = 0.16;
          rod('pole', fMat === 'oak' ? 'iron' : fMat, [0, 0, 0.046], [0, 0, H - hB + 0.01], 0.011, fMat === 'oak' ? kDark : kF, { n: N(10, 6) });
          lathe('bowl', fMat === 'oak' ? 'iron' : fMat, [0, 0, H - hB], [0, 0, 1], [[0, 0.03], [hB * 0.3, W * 0.25], [hB - 0.006, W / 2]], N(24, 8), fMat === 'oak' ? kDark : kF);
          lathe('bowl.lens', 'lamp', [0, 0, H - 0.008], [0, 0, 1], [[0, W / 2 - 0.012], [0.008, W / 2 - 0.012]], N(24, 8), kG);
          L([0, 0, H + 0.2], 2.6, 6);
        } else {
          const hS = Math.min(0.34, H * 0.2);
          rod('pole', fMat === 'oak' ? 'oak' : fMat, [0, 0, 0.046], [0, 0, H - hS + 0.015], 0.012, fMat === 'oak' ? lin(0x6a4428) : kF, { n: N(10, 6) });
          lathe('shade', 'lamp', [0, 0, H - hS], [0, 0, 1], [[0, W / 2], [hS, W / 2 * 0.92]], N(28, 8), kG);
          L([0, 0, H - hS * 0.5], 2.2, 5);
        }
        break;
      }
      case 'andon': {
        // a paper floor lantern: square on four posts with a kumiko lattice, or round on three legs
        const kWd = lin(s.finish === 'black' ? 0x1e1a18 : 0x7a5030);
        if (form === 'square') {
          KEEP = /^(post\.\d|paper|top)$/;
          const hw = W / 2, pr = 0.012, zp = 0.07;
          for (const [x, y, i] of T.corners(-hw + pr, hw - pr, -hw + pr, hw - pr)) box('post.' + i, 'oak', x - pr, x + pr, y - pr, y + pr, 0, H - 0.02, 0.002, kWd);
          box('paper', 'lamp', -hw + 0.006, hw - 0.006, -hw + 0.006, hw - 0.006, zp, H - 0.03, 0, kG, SH);
          box('top', 'oak', -hw - 0.006, hw + 0.006, -hw - 0.006, hw + 0.006, H - 0.022, H, 0.003, kWd);
          box('post.rail', 'oak', -hw + 0.004, hw - 0.004, -hw + 0.004, hw - 0.004, zp - 0.016, zp + 0.002, 0.002, kWd);
          if (hi) {
            const nb = Math.max(2, Math.round((H - 0.1 - zp) / 0.14));
            for (let j = 1; j <= nb; j++) {
              const z = zp + ((H - 0.03 - zp) * j) / (nb + 1);
              box('paper.bar.' + j + '.0', 'oak', -hw + pr, hw - pr, -hw + 0.003, -hw + 0.009, z - 0.003, z + 0.003, 0, kWd, SH);
              box('paper.bar.' + j + '.1', 'oak', -hw + pr, hw - pr, hw - 0.009, hw - 0.003, z - 0.003, z + 0.003, 0, kWd, SH);
              box('paper.bar.' + j + '.2', 'oak', -hw + 0.003, -hw + 0.009, -hw + pr, hw - pr, z - 0.003, z + 0.003, 0, kWd, SH);
              box('paper.bar.' + j + '.3', 'oak', hw - 0.009, hw - 0.003, -hw + pr, hw - pr, z - 0.003, z + 0.003, 0, kWd, SH);
            }
          }
        } else {
          KEEP = /^(leg\.\d|leg\.foot\.\d|paper|top)$/;
          const r = W / 2, zp = 0.08;
          for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 2; rod('leg.' + i, 'oak', [Math.cos(a) * (r - 0.006), Math.sin(a) * (r - 0.006), 0.01], [Math.cos(a) * (r - 0.006), Math.sin(a) * (r - 0.006), H - 0.016], 0.01, kWd, { n: N(8, 4) }); lathe('leg.foot.' + i, 'oak', [Math.cos(a) * (r - 0.006), Math.sin(a) * (r - 0.006), 0], [0, 0, 1], [[0, 0.012], [0.012, 0.012]], N(8, 4), kWd); }
          lathe('paper', 'lamp', [0, 0, zp], [0, 0, 1], [[0, r - 0.014], [H - zp - 0.02, r - 0.014]], N(28, 8), kG);
          if (hi) { ring('top', 'oak', [0, 0, H - 0.012], r - 0.008, 0.008, kWd, 28); ring('paper.ring', 'oak', [0, 0, zp + 0.004], r - 0.012, 0.005, kWd, 28); }
          else lathe('top', 'oak', [0, 0, H - 0.02], [0, 0, 1], [[0, r], [0.02, r]], 8, kWd);
        }
        L([0, 0, H * 0.55], 1.1, 3.5);
        break;
      }
      case 'candle': {
        // a candle in a glass jar, or a pillar candle on a plate
        KEEP = /^(jar|plate|wax|flame)$/;
        const r = W / 2;
        let ft;
        if (form === 'jar') {
          lathe('jar', 'glass', [0, 0, 0], [0, 0, 1], [[0, r * 0.92], [0.006, r], [H - 0.004, r], [H, r * 0.96]], N(20, 8), kGlass, { as: { solid: false } });
          const wh = Math.max(0.03, H * 0.5);
          lathe('wax', 'lamp', [0, 0, 0.001], [0, 0, 1], [[0, r - 0.0012], [wh, r - 0.0012]], N(20, 8), lin(0xf2e6cc));
          ft = 0.001 + wh;
        } else {
          lathe('plate', 'china', [0, 0, 0], [0, 0, 1], [[0, r * 0.8], [0.004, r], [0.01, r]], N(20, 8), lin(0xe8e0d0));
          lathe('wax', 'lamp', [0, 0, 0.008], [0, 0, 1], [[0, r * 0.72], [H - 0.05, r * 0.72]], N(20, 8), lin(0xf2e6cc));
          ft = H - 0.042;
        }
        if (hi) flame('flame', [0, 0, ft - 0.002], Math.min(0.03, H - ft), 0.007);
        else lathe('flame', 'bulb', [0, 0, ft - 0.002], [0, 0, 1], [[0, 0.007], [Math.min(0.03, H - ft), 0.007]], 4, kBulb);
        L([0, 0, ft + 0.03], 0.25, 2.5);
        break;
      }
      default: {
        // under-cabinet: an aluminum channel with a lens strip under it
        KEEP = /^channel$/;
        box('channel', 'aluminum', -W / 2, W / 2, -D / 2, D / 2, hi ? 0.005 : 0, H, 0.002, kGlass, WALL);
        box('lens', 'lamp', -W / 2 + 0.006, W / 2 - 0.006, -D / 2 + 0.004, D / 2 - 0.004, 0, 0.007, 0, kG, SH);
        const n = Math.max(1, Math.round(W / 0.6));
        for (let i = 0; i < n; i++) L([-W / 2 + (W * (i + 0.5)) / n, 0, -0.1], 0.6, 2.5, DOWN(1.1));
      }
    }
    const wall = mount === 'ceiling' || mount === 'wall' || mount === 'under';
    return Object.assign(wall ? { wall: true } : {}, { mount, lights, probes, clearance: { front: mount === 'floor' ? 0.3 : 0, back: 0, side: 0 } });
  }
})();
