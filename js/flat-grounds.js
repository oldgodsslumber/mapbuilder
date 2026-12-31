/* The shared ground of flats, laid out as areas by js/niwa.js's planner: where the bicycles stand, the trash, a place to
 * sit, beds along the walls, a playground, the lawn left open. Rules and what stands in each; the shapes are drawn below
 * (H.flats), modeled for near by in js/yard-flats.js. Only buildings made since have one (b.homePlan).
 *   flatGrounds.takes(type)     is it a block of flats these rules cover?
 */
(function () {
  const MB = window.MB, N = MB.niwa, H = MB.home3d, FL = (MB.flatGrounds = {}), PI = Math.PI, r2 = (v) => Math.round(v * 100) / 100, mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];

  // ---- the rules (as N.AREAS; floor: it has paving of its own; free: nobody needs to walk up to it; path: a walk is laid to it)
  Object.assign(N.AREAS, {
    'bike rack': { label: 'Bike rack', sizes: [[4, 1.9], [3.2, 1.9], [2.4, 1.9]], turn: true, at: ['back', 'side', 'front'], house: 0.4, line: 0.3, near: 'back', floor: true },
    'bike shelter': { label: 'Bicycle shelter', sizes: [[8, 2.1], [6, 2.1], [4, 2.1], [2, 2.1]], turn: true, at: ['side', 'front', 'back'], house: 0.5, line: 0.25, edge: true, solid: true, floor: true },
    'trash corral': { label: 'Trash corral', sizes: [[4.6, 2.4], [2.6, 2.2], [1.9, 1.5]], turn: true, at: ['back', 'side'], house: 0.6, line: 0.3, edge: true, solid: true, floor: true, must: 'behind a fence, off the street' },
    'rubbish point': { label: 'Rubbish point', sizes: [[2.6, 1.1], [1.8, 1]], turn: true, at: ['front', 'side'], house: 0.5, line: 0.3, edge: true, solid: true, floor: true, must: 'by the street, for the morning truck' },
    playground: { apart: ['trash corral', 'rubbish point'], label: 'Playground', sizes: [[13, 9], [10, 7.5], [8, 6], [6.6, 4.6]], turn: true, at: ['back', 'side', 'front'], house: 2, line: 0.8, floor: true, path: true },
    sitting: { apart: ['trash corral', 'rubbish point'], label: 'Sitting garden', sizes: [[6, 5], [4.6, 3.8], [3.4, 2.8], [2.6, 2.2]], turn: true, at: ['back', 'side'], house: 0.8, line: 0.5, floor: true, path: true },
    picnic: { apart: ['trash corral', 'rubbish point'], label: 'Picnic table and grill', sizes: [[5, 3.8], [3.9, 3]], turn: true, at: ['back', 'side'], house: 1.5, line: 0.6, floor: true, path: true },
    'flower bed': { label: 'Flower bed', sizes: [[7, 1.3], [5, 1.2], [3.4, 1.1], [2.2, 0.9]], at: ['front', 'side', 'back'], wall: true, line: 0.3, solid: true, floor: true, free: true },
    'notice board': { label: 'Notice board', sizes: [[1.7, 0.5]], at: ['front'], house: 0.8, line: 0.4, near: 'front', solid: true },
    allotments: { label: 'Vegetable plots', sizes: [[8, 6], [6, 4.4], [4, 3]], turn: true, at: ['back', 'side'], house: 1.5, line: 0.5, edge: true, floor: true, path: true },
    'swimming pool': { label: 'Pool and its deck', sizes: [[13, 8.4], [10.5, 7.4]], turn: true, at: ['back', 'side'], house: 1.2, line: 1.2, solid: true, floor: true, must: 'behind a fence' },
  });
  // who looks after it
  const KEEPERS = {
    green: { label: 'Gardeners', may: { 'flower bed': 1.6, sitting: 1.3, allotments: 2.2, 'open yard': 0.95 }, open: [0.4, 0.6] },
    family: { label: 'Families', may: { playground: 1.8, picnic: 1.5, 'open yard': 1.1 }, open: [0.5, 0.75] },
    plain: { label: 'A landlord who keeps it simple', may: { 'flower bed': 0.6, sitting: 0.6, picnic: 0.6, playground: 0.6, allotments: 0.2 }, open: [0.7, 1] },
  };
  const US = ['swimming pool', 'trash corral', 'bike rack', 'playground', 'open yard', 'sitting', 'picnic', 'allotments', 'flower bed', 'flower bed'], JP = ['rubbish point', 'bike shelter', 'playground', 'open yard', 'sitting', 'allotments', 'notice board', 'drying', 'gas bottles', 'flower bed', 'flower bed'];
  const yard = (order, odds, front, back, who, open, more) => Object.assign({ order, odds, ground: { front, back }, who, keepers: KEEPERS, open }, more), SMALL = { least: [2, 1.8], area: 6 }, BIG = { least: [4, 3.5], area: 20 };
  Object.assign(N.YARDS, {
    // (a back court behind a city walk-up)
    walkup: yard(US, { 'trash corral': 0.95, 'bike rack': 0.65, 'open yard': 0.85, sitting: 0.5, picnic: 0.35, allotments: 0.15, 'flower bed': 0.55 }, [['', 1]], [['concrete', 5], ['', 5], ['brick', 2]], [2, 2, 4], SMALL),
    // (garden apartments, round a green)
    green: yard(US, { 'trash corral': 0.95, 'bike rack': 0.65, 'open yard': 1, sitting: 0.7, picnic: 0.5, playground: 0.4, allotments: 0.2, 'flower bed': 0.85 }, [['', 1]], [['', 1]], [3, 3, 2], BIG),
    sun: yard(US, { 'swimming pool': 0.5, 'trash corral': 0.95, 'bike rack': 0.4, 'open yard': 0.75, sitting: 0.65, picnic: 0.5, playground: 0.15, 'flower bed': 0.75 }, [['', 1]], [['concrete', 4], ['', 3], ['gravel', 3]], [2, 2, 3], SMALL),
    // (a tower's grounds: its trash is inside)
    tower: yard(US, { 'bike rack': 0.8, 'open yard': 0.95, sitting: 0.95, playground: 0.2, picnic: 0.15, 'flower bed': 0.95 }, [['', 1]], [['', 4], ['concrete', 3]], [4, 1, 2], BIG),
    apato: yard(JP, { 'rubbish point': 0.6, 'bike shelter': 0.75, 'open yard': 0.6, 'gas bottles': 0.9, 'flower bed': 0.3 }, [['concrete', 3], ['gravel', 3]], [['gravel', 4], ['concrete', 3], ['', 1]], [1, 2, 4], SMALL),
    mansion: yard(JP, { 'rubbish point': 0.8, 'bike shelter': 0.9, 'open yard': 0.75, sitting: 0.35, playground: 0.12, 'flower bed': 0.9 }, [['concrete', 1]], [['concrete', 3], ['gravel', 3], ['', 3]], [3, 2, 3], SMALL),
    danchi: yard(JP, { 'rubbish point': 0.95, 'bike shelter': 1, 'open yard': 1, playground: 0.75, sitting: 0.6, allotments: 0.4, 'notice board': 0.85, 'flower bed': 0.8 }, [['', 2], ['concrete', 1]], [['', 5], ['earth', 2]], [3, 4, 2], BIG),
    jptower: yard(JP, { 'bike shelter': 0.7, 'open yard': 0.95, sitting: 0.9, playground: 0.45, 'flower bed': 0.95 }, [['concrete', 1]], [['', 4], ['concrete', 3]], [3, 3, 2], BIG),
    okiflats: yard(JP, { 'rubbish point': 0.8, 'bike shelter': 0.45, 'open yard': 0.95, playground: 0.3, sitting: 0.3, allotments: 0.25, 'gas bottles': 0.6, 'flower bed': 0.7 }, [['concrete', 3], ['coral', 1]], [['', 4], ['coral', 3], ['concrete', 2]], [2, 3, 3], SMALL),
  });
  const LIST = {
    walkup: 'small-apartment mid-rise-apartment cne-inn-apartments nyc-tenement nyc-prewar-apartments nyo-apartment-house nyt-walkup nyt-prewar-apartments bbr-apartment-hotel bbr-lodging-house bbr-infill-condo btd-infill bdt-wharf-condos bdt-north-end-walkup bdt-tenement bdt-brick-apartments dcd-midrise-apartments dcd-office-conversion chf-four-plus-one chb-postwar-walkup chl-six-flat chl-midrise-condo nfq-courtyard-apartments ngd-mansion-apartments ngd-court-apartments cnu-apartment-block lad-apartment-hotel sfr-corner-apartments sfd-nob-hill-apartments sfd-residential-hotel sfd-live-work-loft sdd-brick-walkup',
    green: 'nyo-garden-apartments jht-employee-housing jht-workforce-block jhv-wilson-apartments jtv-condo-lodge btd-courtyard-apartments dcr-court-apartments dcr-deco-apartments chf-courtyard-building chb-courtyard-apartments nsg-brick-lowrise rfl-senior-apartments rfl-eight-plex',
    sun: 'laf-dingbat laf-courtyard-apartments laf-apartment-block lad-courtyard-apartments lad-podium-apartments sdb-stucco-court sdb-beach-apartments sdd-mid-rise lvs-garden-apartments hnw-walkup hnw-low-rise-condo hnn-walkup hnn-garden-apartments okc-offbase-apartments',
    tower: 'nyt-apartment-tower nyt-white-brick bdt-glass-residence dcd-apartment-box dcd-coop-slab dcf-modernist-slab dcf-river-apartments chl-lakefront-coop chl-steel-glass-apartments chl-balcony-tower chl-glass-condo-tower lad-condo-tower sfd-residential-tower sdd-condo-tower lvs-condo-tower hnw-condo-tower',
    apato: 'tkr-apato tks-apato rjs-apato rjh-staff-dorm', okiflats: 'okt-rental-pair okt-walkup okt-mansion okn-walkup okn-slab okv-teachers-housing okv-rentals okc-mansion',
    mansion: 'tkr-low-mansion tkr-mansion tke-design-flats tke-one-room tkm-dojunkai tkm-serviced tkm-apartment-slab rjo-mansion rjy-apartments rjp-mansion rjh-resort-mansion', danchi: 'tkr-danchi tks-toei tkm-shataku tkb-danchi-slab okt-public-housing okn-public-housing rjs-pref-housing rjr-pref-block',
    jptower: 'tke-tower-mansion tkm-residence-tower tkb-tower-mansion okn-condo-tower rjy-resort-condo okc-resort-condo',
  };
  FL.TYPES = {}; for (const [y, ids] of Object.entries(LIST)) for (const id of ids.split(' ')) FL.TYPES[id] = N.HOMES[id] = y;
  FL.takes = (type) => !!type && !!FL.TYPES[type.id] && N.takes(type);
  const JAPAN = new Set(['apato', 'mansion', 'danchi', 'jptower', 'okiflats']);

  // ---- what stands in each ---------------------------------------------------------------------------------------------------
  // c: { a, r, w, d, u, v, al, P, props, put, home, pick, rng, bare(u, v), nearTree }
  const flat = (c, k, r, more) => c.home(k, r, Object.assign({ flat: true }, more)), floor = (c, mat, r = c.r) => c.props.push({ t: 'patio', u0: r[0], v0: r[1], u1: r[2], v1: r[3], mat });
  const BIKES = ['#8f2f2c', '#2c4a6e', '#d9d6cc', '#3a3d42', '#4f7a5a', '#b9bcc0', '#6f4a7a', '#c9822f'], PAINT = ['#c8332b', '#2f6fa8', '#e3b62f', '#3f8a5a'], FLOWERS = ['#e0457b', '#f2c230', '#f5f2ea', '#d8303a', '#b34fd1', '#f59ac0'], WOODS = ['#8a6a48', '#6f5a44', '#9a8a74'];
  const cycles = (c, n, share) => { let last = null; return Array.from({ length: n }, () => { if (c.rng() >= share) return null; const k = c.pick(BIKES.filter((x) => x !== last)); return (last = k); }); };
  const wood = (c) => WOODS[MB.buildings.hash('wood|' + c.P.key) % 3]; // (one wood all over a place; nothing is ever written into the saved plan here)
  const bench = (c, u, v, ang) => { const k = wood(c); c.put('bench', u, v, { ang, fur: { frame: '#2b2c2e', seat: k } }); };
  Object.assign(N.MORE, {
    'bike rack': (c) => { floor(c, 'concrete'); flat(c, 'bikerow', c.r, { bikes: cycles(c, Math.floor(((c.al ? c.w : c.d) - 0.3) / 0.42), 0.55), hoops: true }); },
    'bike shelter': (c) => { floor(c, 'concrete'); flat(c, 'bikerow', c.r, { bikes: cycles(c, Math.floor(((c.al ? c.w : c.d) - 0.3) / 0.5), 0.75), roof: c.pick(['#cfe0e2', '#d9dcd6', '#b8c8c4']) }); },
    'trash corral': (c) => { floor(c, 'concrete'); flat(c, 'corral', c.r, { color: c.pick(['#8a7358', '#6f675c', '#a59a88']), bin: c.pick(['#2f5a3f', '#2f4f7a', '#4a4d52']), open: c.a.open }); },
    'rubbish point': (c) => { floor(c, 'concrete'); flat(c, 'cage', c.r, { n: (c.al ? c.w : c.d) > 2.2 ? 2 : 1 }); },
    'notice board': (c) => flat(c, 'board', c.r, { seed: Math.floor(c.rng() * 99) }),
    'flower bed': (c) => {
      const { r, rng } = c, L = c.al ? c.w : c.d, green = c.pick(['#3f6a35', '#486f38', '#3a6233', '#4a7a3b']); flat(c, 'planted', r, { rim: c.pick([0x9a958a, 0xb3aa98, 0x8a5a48, 0x7f7a72]) });
      const n = Math.floor((L - 0.3) / 0.72), bk = c.pick(FLOWERS); for (let i = 0; i < n; i++) { const s = 0.45 + i * 0.72 + (rng() - 0.5) * 0.1, back = c.a.wall === 'v1' || c.a.wall === 'u1' ? 1 : -1, o = back * (c.al ? c.d : c.w) * 0.16, p = c.al ? [r[0] + s, c.v + o] : [c.u + o, r[1] + s], R = 0.27 + rng() * 0.07; if (rng() < 0.72) c.put('bush', p[0], p[1], { r: r2(R), h: r2(0.5 + rng() * 0.3), shape: 'round', color: green }); else c.put('azalea', p[0], p[1], { r: r2(R), h: r2(R * 1.1), color: green, bloom: bk }); }
    },
    sitting: (c) => {
      const { r, w, d, u, v, al, rng } = c, jp = JAPAN.has(c.P.yard); floor(c, c.pick(jp ? ['concrete', 'gravel'] : ['flag', 'brick', 'concrete'])); const L = al ? w : d, D2 = al ? d : w, X = (s, o) => (al ? [u + s, v + o] : [u + o, v + s]), face = (o) => (al ? (o > 0 ? -PI / 2 : PI / 2) : o > 0 ? PI : 0);
      // (benches along its sides looking in at a planted bed, or at each other)
      const e = D2 / 2 - 0.45; for (const o of L > 4 || D2 > 3 ? [-1, 1] : [1]) for (const s of L > 5.4 ? [-1.4, 1.4] : [0]) bench(c, ...X(s, o * e), face(o)); if (D2 > 3.4) { const b = Math.min(L * 0.2, 0.85), q = [u - b, v - b, u + b, v + b]; flat(c, 'planted', q, { rim: 0x9a958a, high: 0.38 }); const bk = c.pick(FLOWERS); for (let i = 0; i < 4; i++) c.put('azalea', u + (i % 2 ? 0.36 : -0.36) * b * 1.2, v + (i > 1 ? 0.36 : -0.36) * b * 1.2, { r: r2(b * 0.4), h: r2(0.6 + rng() * 0.12), color: '#3f6a35', bloom: bk }); }
      for (const s of [-1, 1]) if (L > 3.2) { const p = X(s * (L / 2 - 0.3), -s * (D2 / 2 - 0.3)); c.put('planter', p[0], p[1], { color: c.pick(FLOWERS) }); }
    },
    picnic: (c) => { const { r, u, v, al } = c; floor(c, c.pick(['concrete', 'gravel', 'flag'])); const s = c.rng() < 0.5 ? 1 : -1, L = al ? c.w : c.d, o = -s * 0.45; flat(c, 'picnic', al ? [u + o - 0.95, v - 0.8, u + o + 0.95, v + 0.8] : [u - 0.8, v + o - 0.95, u + 0.8, v + o + 0.95], { color: wood(c) }); c.put('grill', ...(al ? [u + s * (L / 2 - 0.55), r[3] - 0.55] : [r[2] - 0.55, v + s * (L / 2 - 0.55)]), {}); },
    playground: (c) => {
      const { r, u, v, al, rng, pick } = c, jp = JAPAN.has(c.P.yard), L = al ? c.w : c.d, D2 = al ? c.d : c.w, X = (s0, o0, s1, o1) => (al ? [r[0] + s0, r[1] + o0, r[0] + s1, r[1] + o1] : [r[0] + o0, r[1] + s0, r[0] + o1, r[1] + s1]); flat(c, 'surface', r, { mat: jp ? 'earth' : pick(['bark', 'rubber', 'rubber']) });
      if (!jp && L > 7.5) c.home('playset', X(1, D2 / 2 - 1.1, Math.min(L - 1.9, 6.6), D2 / 2 + 1.1), { along: al, r: 1, wood: rng() < 0.5, canvas: pick(PAINT), slide: pick(PAINT) }); else { const k = pick(PAINT), k2 = pick(PAINT); let s = 0.8; flat(c, 'swings', X(s, D2 / 2 - 0.9, s + 3, D2 / 2 + 0.9), { color: k, way: al ? 0 : 1 }); s += 3.6; if (L - s > 3) { flat(c, 'slide', X(s, D2 / 2 - 0.5, s + 2.7, D2 / 2 + 0.5), { color: k2, way: al ? 0 : 1 }); s += 3.2; } if (L - s > 2.6) c.home('sandbox', X(L - 2.3, 0.6, L - 0.5, 2.4), {}); }
      for (let i = 0; i < (L > 7 ? 2 : 1); i++) { const q = X(L - 0.95 - i * 1.15, D2 - 0.95, L - 0.95 - i * 1.15, D2 - 0.95); flat(c, 'rider', [q[0] - 0.4, q[1] - 0.4, q[0] + 0.4, q[1] + 0.4], { color: pick(PAINT), way: rng() < 0.5 ? 0 : 1 }); }
      const b = X(0.45, D2 / 2, 0.45, D2 / 2); if (jp || L > 8) { const q = X(L / 2, 0.4, L / 2, 0.4); void b; bench(c, q[0], q[1], al ? PI / 2 : 0); }
    },
    allotments: (c) => { const { r, w, d, rng, pick } = c, nu = Math.max(1, Math.floor((w + 0.5) / 1.7)), nv = Math.max(1, Math.floor((d + 0.5) / 2.6)), bw = 1.2, bd = Math.min(2.2, (d - 0.6 * (nv + 1)) / nv), CR = ['tomato', 'lettuce', 'bean', 'carrot', 'kale', 'herb', 'squash']; floor(c, 'gravel'); let last = ''; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let k = pick(CR); while (k === last) k = pick(CR); last = k; const x = r[0] + ((i + 0.5) * w) / nu, y = r[1] + ((j + 0.5) * d) / nv; if (rng() < 0.94) c.home('raised', [x - bw / 2, y - bd / 2, x + bw / 2, y + bd / 2], { crop: k, color: '#8a6f4e', h: 0.36 }); } },
    'swimming pool': (c) => { const { r, al, rng, pick } = c, m = [2, 1.9], q = al ? [r[0] + m[0], r[1] + m[1], r[2] - m[0], r[3] - m[1]] : [r[0] + m[1], r[1] + m[0], r[2] - m[1], r[3] - m[0]]; floor(c, 'concrete'); c.home('pool', q, { deck: r, cover: 'ladder' }); const seat = pick(['#f2efe6', '#5f93b5', '#e8c96a']), L = al ? c.w : c.d; for (let s = 1.5; s < L - 1.4; s += 1.15) if (rng() < 0.8) c.put('lounger', al ? r[0] + s : r[0] + 1, al ? r[3] - 1.05 : r[1] + s, { ang: al ? -PI / 2 : 0, fur: { frame: '#d9dcde', seat } }); flat(c, 'railing', r, {}); },
  });

  // ---- how they are drawn: the plain ones, and put() for those of js/yard-flats.js near by --------------------------------------
  // (a row's own frame: X(along, out) from the middle)
  const pair = (put, shape, u, v, z, size, k, turn) => { put(shape, u, v, z, size, k, turn); put(shape + '-bare', u, v, z, size, [1, 1, 1], turn); }; // (its paint, and its bare steel: js/yard-flats.js)
  H.flats = {
    bikerow(p, { T, box, post, bar, K, gz, m, w, d, W, two, shade }) {
      const al = w >= d, L = al ? w : d, n = p.bikes.length, st = L / n, t0 = al ? PI / 2 : 0, X = (s, o) => (al ? [m[0] + s, m[1] + o] : [m[0] + o, m[1] + s]), z = gz(...m) + 0.06, steel = K(0xa9afb3), J = [1, 1, 1];
      T.swap('thing', ...m, (put) => {
        p.bikes.forEach((k, i) => { const s = -L / 2 + (i + 0.5) * st, q = X(s, i % 2 ? 0.09 : -0.09); if (p.hoops && i % 2 === 0) { const h = X(s + st / 2, 0); put('fl-hoop', ...h, z, 1, J, t0); for (const o of [-0.38, 0.38]) post(...X(s + st / 2, o), z, z + 0.85, 0.028, steel, 6); bar([...X(s + st / 2, -0.38), z + 0.84], [...X(s + st / 2, 0.38), z + 0.84], 0.05, steel); } if (!k) return; const kk = K(k); pair(put, 'fl-bike', ...q, z, 1, kk, t0 + (i % 3 === 2 ? PI : 0)); for (const o of [-0.52, 0.52]) { const c = X(s, (i % 2 ? 0.09 : -0.09) + o), e = 0.3; box(c[0] - (al ? 0.02 : e), c[1] - (al ? e : 0.02), c[0] + (al ? 0.02 : e), c[1] + (al ? e : 0.02), z + 0.05, z + 0.62, K(0x2c2e30)); } bar([...X(s, -0.4), z + 0.72], [...X(s, 0.45), z + 0.72], 0.045, kk); });
        if (p.roof) { const b = Math.max(1, Math.round(L / 2)), l = L / b, k = K(p.roof); for (let i = 0; i < b; i++) pair(put, 'fl-bay', ...X(-L / 2 + (i + 0.5) * l, 0), z, [1, l / 2, 1], k, al ? -PI / 2 : PI); for (let i = 0; i <= b; i++) { const s = -L / 2 + 0.05 + (i * (L - 0.1)) / b; post(...X(s, al ? 0.85 : 0.85), z, z + 2.1, 0.04, steel, 6); } const A = (s, o, h) => W(...X(s, o), z + h); two(A(-L / 2, 1.05, 2.05), A(L / 2, 1.05, 2.05), A(L / 2, -1.05, 2.4), A(-L / 2, -1.05, 2.4), k); }
      });
    },
    corral(p, { T, box, K, gz, r, m, w, d, lohi }) {
      // (boards on three sides, gates standing half open on the fourth, the one the lot opens to)
      const k = K(p.color), h = 1.75, al = w >= d, z = lohi[1], J = [1, 1, 1], side = [[[r[0], r[1]], [r[2], r[1]]], [[r[0], r[3]], [r[2], r[3]]], [[r[0], r[1]], [r[0], r[3]]], [[r[2], r[1]], [r[2], r[3]]]], open = p.open ?? (al ? 0 : 2), L = al ? w : d, n = L > 4 ? 2 : 1, big = Math.min(w, d) > 1.8;
      T.swap('thing', ...m, (put) => {
        side.forEach(([a, b], i) => { if (i === open) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.round(l / 1.2)), t = Math.abs(b[0] - a[0]) > 0.1; for (let j = 0; j < c; j++) { const q = [a[0] + ((b[0] - a[0]) * (j + 0.5)) / c, a[1] + ((b[1] - a[1]) * (j + 0.5)) / c]; put('fl-panel', ...q, gz(...q), [1, l / c, h / 1.75], k, t ? PI / 2 : 0); } box(a[0] - (t ? 0 : 0.03), a[1] - (t ? 0.03 : 0), b[0] + (t ? 0 : 0.03), b[1] + (t ? 0.03 : 0), lohi[0] - 0.05, z + h, k); });
        const [a, b] = side[open], out = open === 0 ? [0, -1] : open === 1 ? [0, 1] : open === 2 ? [-1, 0] : [1, 0]; for (const e of [a, b]) { const s = e === a ? 1 : -1, t = Math.atan2(out[1], out[0]) , l = 0.9, c = [e[0] + out[0] * l * 0.5, e[1] + out[1] * l * 0.5]; void s; put('fl-panel', ...c, gz(...c) + 0.04, [1, l, 0.96], k, t + PI / 2); box(c[0] - Math.max(0.03, Math.abs(out[0]) * l / 2), c[1] - Math.max(0.03, Math.abs(out[1]) * l / 2), c[0] + Math.max(0.03, Math.abs(out[0]) * l / 2), c[1] + Math.max(0.03, Math.abs(out[1]) * l / 2), z + 0.05, z + h, k); }
        const bk = K(p.bin), face = Math.atan2(out[1], out[0]); for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n - 0.5) * L, q = al ? [m[0] + s, m[1]] : [m[0], m[1] + s]; if (big) { pair(put, 'fl-dumpster', ...q, z + 0.05, 1, bk, face); const t = Math.abs(out[0]) > 0.5; box(q[0] - (t ? 0.55 : 0.9), q[1] - (t ? 0.9 : 0.55), q[0] + (t ? 0.55 : 0.9), q[1] + (t ? 0.9 : 0.55), z + 0.18, z + 1.3, bk); } else for (const e of [-0.4, 0.4]) { const c = al ? [q[0] + e, q[1]] : [q[0], q[1] + e]; pair(put, 'fl-cart', ...c, z + 0.05, 1, e < 0 ? bk : K(0x3f6a8a), face); box(c[0] - 0.29, c[1] - 0.32, c[0] + 0.29, c[1] + 0.32, z + 0.1, z + 1.05, e < 0 ? bk : K(0x3f6a8a)); } }
      });
    },
    cage(p, { T, box, K, m, w, d, r, lohi }) { const al = w >= d, L = (al ? w : d) - 0.2, l = L / p.n, z = lohi[1] + 0.05, J = [1, 1, 1]; T.swap('thing', ...m, (put) => { for (let i = 0; i < p.n; i++) { const s = -L / 2 + (i + 0.5) * l, q = al ? [m[0] + s, m[1]] : [m[0], m[1] + s]; put('fl-cage', ...q, z, [1, (l - 0.06) / 1.2, 1], J, al ? -PI / 2 : PI); box(q[0] - (al ? l / 2 - 0.04 : 0.38), q[1] - (al ? 0.38 : l / 2 - 0.04), q[0] + (al ? l / 2 - 0.04 : 0.38), q[1] + (al ? 0.38 : l / 2 - 0.04), z + 0.08, z + 1.05, K(0x9fa6a6)); } }); void r; },
    board(p, { T, box, post, K, m, lohi }) { const z = lohi[0]; T.swap('thing', ...m, (put) => { put('fl-board', ...m, z, 1, [1, 1, 1], -PI / 2); for (const s of [-0.7, 0.7]) post(m[0] + s, m[1], z, z + 1.95, 0.035, K(0x8f9698), 6); box(m[0] - 0.74, m[1] - 0.05, m[0] + 0.74, m[1] + 0.05, z + 0.95, z + 1.85, K(0x3f6a58)); box(m[0] - 0.6, m[1] - 0.056, m[0] + 0.5, m[1] - 0.05, z + 1.08, z + 1.7, K(0xeeebe0)); }); },
    planted(p, { box, K, r, lohi, shade }) { const [lo, hi] = lohi, k = K(p.rim), h = p.high || 0.16, z = hi + h, t = 0.13; for (const [i, e] of [[r[0], r[1], r[2], r[1] + t], [r[0], r[3] - t, r[2], r[3]], [r[0], r[1], r[0] + t, r[3]], [r[2] - t, r[1], r[2], r[3]]].entries()) box(...e, lo - 0.15, z, shade(k, 1 - i * 0.03)); box(r[0] + t, r[1] + t, r[2] - t, r[3] - t, lo - 0.1, z - 0.05, K(0x4a3828)); },
    surface(p, { box, K, r, lohi, shade, rnd, flat, W, gz, two, w, d }) {
      const k = K({ earth: 0xb09a78, bark: 0x6a4a34, rubber: 0x5f7f86 }[p.mat]), nu = Math.ceil(w / 1.2), nv = Math.ceil(d / 1.2); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const u = r[0] + (w * a) / nu, v = r[1] + (d * b) / nv; return W(u, v, gz(u, v) + 0.055); }); two(...q, shade(k, 0.97 + rnd() * 0.05), flat); }
      if (p.mat !== 'earth') { const e = K(0x8f8a80); for (const q of [[r[0], r[1], r[2], r[1] + 0.12], [r[0], r[3] - 0.12, r[2], r[3]], [r[0], r[1], r[0] + 0.12, r[3]], [r[2] - 0.12, r[1], r[2], r[3]]]) box(...q, lohi[0] - 0.1, lohi[1] + 0.1, e); }
    },
    picnic(p, { T, box, K, m, w, d, lohi }) { const al = w >= d, z = lohi[1] + 0.05, k = K(p.color), B = (s, o, a, b, z0, z1) => box(...(al ? [m[0] + s - a, m[1] + o - b, m[0] + s + a, m[1] + o + b] : [m[0] + o - b, m[1] + s - a, m[0] + o + b, m[1] + s + a]), z + z0, z + z1, k); T.swap('thing', ...m, (put) => { pair(put, 'fl-picnic', ...m, z, 1, k, al ? PI / 2 : 0); B(0, 0, 0.92, 0.37, 0.71, 0.75); for (const o of [-0.66, 0.66]) B(0, o, 0.92, 0.14, 0.42, 0.46); for (const s of [-0.62, 0.62]) { B(s, 0, 0.03, 0.7, 0.36, 0.42); for (const o of [-0.4, 0.4]) B(s, o, 0.03, 0.05, 0, 0.72); } }); },
    swings(p, { T, bar, K, m, lohi }) { const z = lohi[1] + 0.03, k = K(p.color), X = (s, o) => (p.way ? [m[0] + o, m[1] + s] : [m[0] + s, m[1] + o]); T.swap('thing', ...m, (put) => { pair(put, 'fl-swings', ...m, z, 1, k, p.way ? 0 : PI / 2); bar([...X(-1.3, 0), z + 2], [...X(1.3, 0), z + 2], 0.06, k); for (const s of [-1.3, 1.3]) for (const o of [-0.7, 0.7]) bar([...X(s, o), z], [...X(s, 0), z + 2], 0.05, k); for (const s of [-0.55, 0.55]) bar([...X(s - 0.2, 0), z + 0.42], [...X(s + 0.2, 0), z + 0.42], 0.16, K(0x2c2e31), 0.03); }); },
    slide(p, { T, bar, K, m, lohi }) { const z = lohi[1] + 0.03, k = K(p.color), X = (s, o) => (p.way ? [m[0] + o, m[1] + s] : [m[0] + s, m[1] + o]); T.swap('thing', ...m, (put) => { pair(put, 'fl-slide', ...m, z, 1, k, p.way ? PI / 2 : 0); bar([...X(-0.65, 0), z + 1.4], [...X(1.3, 0), z + 0.2], 0.42, K(0xb9bfc3), 0.05); for (const o of [-0.2, 0.2]) bar([...X(-1.25, o), z], [...X(-0.8, o), z + 1.4], 0.04, k); }); },
    rider(p, { T, box, post, K, m, lohi }) { const z = lohi[1] + 0.05, k = K(p.color), a = p.way ? [0.1, 0.35] : [0.35, 0.1]; T.swap('thing', ...m, (put) => { pair(put, 'fl-rider', ...m, z, 1, k, p.way ? PI / 2 : 0); post(...m, z, z + 0.4, 0.08, K(0x3a3d42), 8); box(m[0] - a[0], m[1] - a[1], m[0] + a[0], m[1] + a[1], z + 0.38, z + 0.7, k); }); },
    railing(p, { post, bar, K, r, gz, box }) { const k = K(0x2f3236), C = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), z = Math.max(gz(...a), gz(...b)), n = Math.round(l / 0.13); for (const h of [0.12, 1.28]) bar([...a, z + h], [...b, z + h], 0.035, k); for (let j = 0; j <= n; j++) { const u = a[0] + ((b[0] - a[0]) * j) / n, v = a[1] + ((b[1] - a[1]) * j) / n, e = j % 14 === 0 ? 0.025 : 0.008; box(u - e, v - e, u + e, v + e, z + (e > 0.01 ? -0.1 : 0.12), z + (e > 0.01 ? 1.36 : 1.28), k); } } void post; },
  };
})();
