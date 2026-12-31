/* What a home's yard is furnished and planted with, area by area, from its plan (b.resolved.home: js/home-plan.js).
 * garden.js make() calls it for a home that has one, in place of its own patio, planting and fences.
 *   homeYard.make(b, K) => { props, fences, fenceStyles }   K: { world, rng, pick, weighted }, garden.js's own
 * Props are garden.js's kinds, and { t: 'home', k, u, v, r, .. } drawn by js/home-3d.js: rect [u0, v0, u1, v1] and what
 * each kind needs besides. Every choice is rolled here, none while drawing.
 */
(function () {
  const MB = window.MB, H = (MB.homeYard = {}), PI = Math.PI, r2 = (v) => Math.round(v * 100) / 100;
  const SHRUBS = ['#3d6e35', '#4a7a3b', '#2f5f33', '#567f3c', '#3f6a40'], BOX = '#2f5a33', YEW = '#2c4f30', LAVENDER = '#7d6fb0';
  const HYDRANGEA = ['#6f86d0', '#8fa4e0', '#c98ab8', '#f1efe6'], ROSE = ['#d8487a', '#e88aa8', '#f3f0ea'];
  const FLOWERS = ['#e0457b', '#f2c230', '#f5f2ea', '#b34fd1', '#e8692c', '#d8303a', '#f59ac0', '#6f7fe0'];
  const SETS = [{ frame: '#f0efea', seat: '#f0efea' }, { frame: '#2b2c2e', seat: '#5d6a74' }, { frame: '#9a7a54', seat: '#9a7a54' }, { frame: '#3b4a3c', seat: '#c9c2ae' }], LAWN = ['#efece4', '#3d5a3f', '#a8382f', '#2f5f8a', '#9a7350'];
  const CANVAS = ['#27406b', '#e8e2d0', '#8a2f2c', '#3f7a52', '#e3b23c', '#5f8f96'], PAINT = ['#f3f1ea', '#27406b', '#b23a34', '#5f8f96', '#2f5a46', '#e9e4d4', '#d9c27a'];
  const SHED = [['shingle', '#9a9184'], ['shingle', '#a69a86'], ['board', '#f1efe8'], ['board', '#7c2f2a'], ['board', '#5d6f7c'], ['board', '#6f7f66']];

  // what other things stand on, under or inside: never in the way of them (tests/lib-clash.mjs reads it too)
  H.OVER = new Set(['terrace', 'ring', 'court', 'pergola', 'boxedge', 'seatwall', 'lowfence', 'arbor', 'planted', 'surface', 'moss', 'raked', 'railing']);
  const LEAFY = /^(saguaro|ocotillo|yucca|agave|prickly|flax)$/, GROWS = /^(saguaro|ocotillo|yucca|agave|prickly|flax|aeonium|barrel|rock|azalea|bush|stone)$/;

  // nothing planted, no pot and no stepping stone in the way of a thing somebody put there, of a trunk, or of each other
  // (shrubs may grow into a clump): what is planted gives way. The same measure as tests/lib-clash.mjs
  const YIELD = (p) => GROWS.test(p.t) || p.t === 'planter' || p.k === 'tuft', SOFT = (p) => p.t === 'bush' || p.t === 'azalea' || p.k === 'tuft', RAD = (p) => p.r || 0.2;
  const apart = (props, trees) => {
    const there = props.filter((p) => p.u != null && p.t !== 'umbrella' && !YIELD(p) && !(p.t === 'home' && H.OVER.has(p.k)));
    const hits = (p, q) => (q.t === 'home' && q.k !== 'tuft' && q.rect ? Math.hypot(Math.max(q.rect[0] - p.u, 0, p.u - q.rect[2]), Math.max(q.rect[1] - p.v, 0, p.v - q.rect[3])) < RAD(p) * 0.45 + 0.01 : Math.hypot(p.u - q.u, p.v - q.v) < (RAD(p) + RAD(q)) * (SOFT(p) && SOFT(q) ? 0.3 : 0.55) + 0.01);
    return props.filter((p) => { if (p.u == null || !YIELD(p)) return true; if (trees.some((t) => Math.hypot(t.u - p.u, t.v - p.v) < RAD(p) * 0.7 + 0.17) || there.some((q) => hits(p, q))) return false; there.push(p); return true; });
  };

  H.make = (b, K) => {
    const P = b.resolved.home, { world, rng, pick, weighted } = K, T0 = MB.homeRules.HOUSES[b.buildingType] || {}, est = !!T0.estate, Y = MB.homeRules.YARDS[T0.yard] || null, props = [], fences = [], fenceStyles = [], of = (k) => P.areas.find((a) => a.kind === k), mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
    // (a plant or a stepping stone keeps off the walls and inside the lot: moved the little it takes, or left out)
    let flights = null; const lot0 = MB.doc.get('lots', b.lot), walls = [b.resolved.footprint, ...(b.resolved.garage && b.resolved.garage.polygon ? [b.resolved.garage.polygon] : [])], shut = (p) => [...p, p[0]], lotR = lot0 ? shut(lot0.polygon) : null, wallR = walls.map(shut), frame = lot0 ? MB.buildings.frontFrame(lot0) : null, laid = P.areas.filter((a) => a.kind === 'driveway' || a.kind === 'front walk').map((a) => a.rect);
    const settle = (t, u, v, r) => {
      if (!lot0) return [u, v]; const G = MB.geom, need = LEAFY.test(t) ? r + 0.02 : t === 'stone' ? r + 0.03 : r * 0.62; let [x, y] = world(u, v);
      for (let k = 0; k < 5; k++) { let ok = true; const push = (ring, inside, e) => { const n = G.nearestOnPoly(ring, x, y), at = G.pointInPoly(ring.slice(0, -1), x, y) === inside; if (at && n.d >= e) return; ok = false; const dx = x - n.x, dy = y - n.y, l = Math.hypot(dx, dy) || 1e-6, s = (at ? 1 : -1) / l; x = n.x + dx * s * (e + 0.01); y = n.y + dy * s * (e + 0.01); }; for (const w of wallR) push(w, false, need); push(lotR, true, t === 'stone' ? r * 0.8 : need); if (ok) { const q = frame.local([x, y]); return Math.hypot(q[0] - u, q[1] - v) < 0.9 && !(t === 'stone' && laid.some((s) => q[0] > s[0] - r * 0.4 && q[0] < s[2] + r * 0.4 && q[1] > s[1] - r * 0.4 && q[1] < s[3] + r * 0.4)) ? q : null; } }
      return null;
    };
    const put = (t, u, v, more) => { if (GROWS.test(t) || (more && more.k === 'tuft')) { const q = settle(t, u, v, (more && more.r) || 0.3); if (!q) return; [u, v] = q; } props.push(Object.assign({ t, u: r2(u), v: r2(v) }, more)); }, home = (k, rect, more) => { const m = mid(rect); put('home', m[0], m[1], Object.assign({ k, rect: rect.map(r2), r: r2(Math.min(rect[2] - rect[0], rect[3] - rect[1]) / 2) }, more)); }, floor = (r, mat) => props.push({ t: 'patio', u0: r[0], v0: r[1], u1: r[2], v1: r[3], mat }), inset = (r, d) => [r[0] + d, r[1] + d, r[2] - d, r[3] - d];
    // (one hand laid the whole yard: its paving, its paths, its furniture and the color of its canvas run through it)
    const stone = weighted(Y && Y.mat ? Y.mat.patio : est ? [['flag', 5], ['brick', 3]] : [['flag', 4], ['brick', 4], ['concrete', 2], ['gravel', 1.5]]), pathMat = weighted(Y && Y.mat ? Y.mat.path : est ? [['flag', 3], ['gravel', 4], ['brick', 2]] : [['gravel', 3], ['flag', 2], ['brick', 2], ['bark', 1.5]]), fur = pick(SETS), canvas = pick(CANVAS), lawnChair = pick(LAWN), timber = pick(['#8a6a48', '#f1efe8', '#7d7568']), shrub = pick(SHRUBS), bloom = pick(HYDRANGEA);
    const flowers = [pick(FLOWERS), pick(FLOWERS), pick(FLOWERS), pick(FLOWERS)];
    // level ground on a low wall, where it falls away
    const terrace = (a, mat) => (a.terraced ? home('terrace', a.rect, { mat, top: a.top }) : floor(a.rect, mat));

    // ---- the ways through -------------------------------------------------------------------------------------------
    const paved = (of('open yard') || {}).paved, onCourt = (q) => !!paved && q[0] > paved[0] - 0.1 && q[0] < paved[2] + 0.1 && q[1] > paved[1] - 0.1 && q[1] < paved[3] + 0.1; // (nothing is laid over a court: it is all paving)
    for (const p of P.paths) {
      if (p.pts.every(onCourt)) continue;
      if (p.kind === 'stepping stones') { let left = 0.35; for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], c = p.pts[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]); let d = left; for (; d < l; d += 0.68) put('stone', a[0] + ((c[0] - a[0]) * d) / l + (rng() - 0.5) * 0.12, a[1] + ((c[1] - a[1]) * d) / l + (rng() - 0.5) * 0.12, { r: r2(0.24 + rng() * 0.07), h: 0.03 }); left = d - l; } } else props.push({ t: 'home', k: 'path', pts: p.pts, w: p.w, mat: pathMat });
    }
    // (what grows in a region of its own, Q.YARDS plants: two or three kinds to a house)
    const PL = Y && Y.plants, some = (list, n) => { const l = list.slice(), out = []; while (out.length < n && l.length) { const k = weighted(l); out.push(k); l.splice(l.findIndex((x) => x[0] === k), 1); } return out; }, own = PL ? { house: some(PL.house, 2), border: some(PL.border, 3) } : null, wild = PL ? pick(['#7a5ab8', '#d8402a', '#e8c02a', '#c8508a', '#f2efe4']) : null, hot = PL ? pick(['#d8306a', '#e8572e', '#f2c230', '#f5f2ea', '#e88aa8']) : null;
    for (const a of P.areas) {
      const r = a.rect, w = r[2] - r[0], d = r[3] - r[1], [u, v] = mid(r);
      if (a.kind === 'front walk' && a.to !== 'street') floor(r, stone === 'gravel' ? 'flag' : stone);
      if (a.kind === 'driveway' && a.turn) floor(r, 'drive');
      if (a.kind === 'forecourt') { home('court', r, {}); }
      if (a.kind === 'front yard' && Y && Y.dry) dryFront(r, w, d);
      if (a.kind === 'dining') dining(a, r, w, d, u, v);
      if (a.kind === 'overlook') { terrace(a, stone); seats(r, w, d, u, v); }
      if (a.kind === 'pool') {
        terrace(a, stone === 'gravel' || stone === 'brick' ? 'flag' : stone); const m = w >= d ? [2.3, 1.7] : [1.7, 2.3], q = [r[0] + m[0], r[1] + m[1], r[2] - m[0], r[3] - m[1]]; home('pool', q, { deck: r, terraced: !!a.terraced, top: a.top, cover: rng() < 0.7 ? 'ladder' : 'steps' });
        if (w >= d) for (let i = 0, n = Math.max(2, Math.floor((w - 5) / 1.5)); i < Math.min(n, 5); i++) put('lounger', q[0] + 0.7 + i * 1.35, r[3] - 0.95, { fur, small: true }); else for (const y of [q[1] + 1, q[3] - 1]) { put('lounger', r[2] - 0.8, y, { fur, small: true }); }
        put('umbrella', w >= d ? r[0] + 1 : r[0] + 0.9, w >= d ? r[3] - 1.1 : v, { r: 1.15, color: canvas });
      }
      if (a.kind === 'fountain') { home('fountain', [u - 0.75, v - 0.75, u + 0.75, v + 0.75], {}); for (const s of [-1, 1]) if (rng() < 0.6) put('planter', u + s * 0.98, v + (rng() < 0.5 ? 0.98 : -0.98), { color: pick(flowers) }); }
      if (a.kind === 'firepit') { floor([u - 2.1, v - 2.1, u + 2.1, v + 2.1], 'gravel'); if (a.terraced) home('ring', r, {}); put('firepit', u, v, { r: 0.6 }); const n = 4 + Math.floor(rng() * 3), o = rng() * PI; for (let i = 0; i < n; i++) { const t = o + (i / n) * PI * 2; put('adirondack', u + Math.cos(t) * 1.75, v + Math.sin(t) * 1.75, { ang: t + PI, color: lawnChair }); } }
      if (a.kind === 'play') play(r, w, d, u, v);
      if (a.kind === 'trampoline') home('trampoline', [u - w * 0.42, v - d * 0.42, u + w * 0.42, v + d * 0.42], { net: rng() < 0.8, pad: pick(['#2f5f9a', '#2f7a4b', '#3a3d42', '#c8332b']) });
      if (a.kind === 'roundpool') { const s = Math.min(w, d) / 2 - 1; home('roundpool', [u - s, v - s, u + s, v + s], { wall: pick(['#e8e6df', '#8fa9b8', '#b9a88a', '#6f8fa8']), deck: rng() < 0.35, to: P.back || [u, v - 9] }); if (rng() < 0.6) put('lounger', u + (P.back && P.back[0] > u ? -1 : 1) * (s + 0.55), v - s * 0.7, { fur, small: true }); }
      if (a.kind === 'hottub') { floor(r, stone); home('hottub', inset(r, 0.2), { skirt: pick(['#6f4a30', '#4a4d52', '#8a7a68']), cover: rng() < 0.65, lid: pick(['#5a4634', '#4a5058', '#6a5a4a']) }); }
      if (a.kind === 'hoop') { const dr = P.areas.find((x) => x.kind === 'driveway' && !x.turn), c = dr ? (dr.rect[0] + dr.rect[2]) / 2 : u; home('hoop', r, { face: [c > u ? 1 : -1, 0] }); }
      if (a.kind === 'open yard' && a.paved) { court(a.paved, r); const row = !P.areas.some((x) => ['dining', 'sitting', 'flowers', 'vegetables'].includes(x.kind)) ? pick(['back', 'left', 'right']) : null; if (row) { /* (nothing else there: a row of pots along a wall) */ const side = row !== 'back', L = side ? d : w; for (let s = 0.3 + rng() * Math.max(0, L - 4), i = 0, n = 3 + Math.floor(rng() * 3); s < L - 0.2 && i < n; s += 0.55 + rng() * 0.45, i++) { const q = side ? [row === 'left' ? r[0] + 0.2 : r[2] - 0.2, r[1] + s] : [r[0] + s, r[3] - 0.2]; put('planter', q[0], q[1], { color: pick(flowers) }); } } else for (const q of [[r[0] + 0.28, r[3] - 0.28], [r[2] - 0.28, r[3] - 0.28]]) if (rng() < 0.55) put('planter', q[0], q[1], { color: pick(flowers) }); }
      if (a.kind === 'open yard' && !a.paved && w * d > 45) { // (left as grass; now and then somebody has left a game out on it)
        const x = rng(), kids = P.who === 'family'; if (kids && x < 0.45) home('goal', w > d ? [r[0] + 0.5, v - 1.2, r[0] + 1.6, v + 1.2] : [u - 1.2, r[3] - 1.6, u + 1.2, r[3] - 0.5], { face: w > d ? [1, 0] : [0, -1] }); else if (!kids && P.who !== 'plain' && P.who !== 'gardener' && x < (Y ? 0.2 : 0.15)) { const al = w > d, g = Math.min(4.1, (al ? w : d) / 2 - 0.8), k = pick(['#2f5f9a', '#c8332b', '#2f7a4b', '#e3b62f']); for (const s of [-1, 1]) { const q = al ? [u + s * g, v] : [u, v + s * g]; home('cornhole', al ? [q[0] - 0.6, q[1] - 0.3, q[0] + 0.6, q[1] + 0.3] : [q[0] - 0.3, q[1] - 0.6, q[0] + 0.3, q[1] + 0.6], { face: al ? [-s, 0] : [0, -s], color: k }); } }
      }
      if (a.kind === 'vegetables') vegetables(r, w, d);
      if (a.kind === 'flowers') flowersIn(r, w, d, u, v);
      if (a.kind === 'shed') { const [style, color] = pick((Y && Y.sheds) || SHED); home('shed', r, { face: a.face || [0, -1], style, color: style === 'shingle' ? color : color, trim: '#f1efe8', roof: b.resolved.roofColor || '#4a4d52', loft: rng() < 0.35, box: rng() < 0.6 ? pick(FLOWERS) : null }); }
      if (a.kind === 'boat') home('boat', r, { hull: pick(PAINT), mast: rng() < 0.35, cover: rng() < 0.4 ? canvas : null });
      if (a.kind === 'sitting' && Math.min(w, d) < 2.15) { // (a small one: a table for two, or a bench and pots)
        floor(r, stone); const al = w >= d, x = rng(); if (x < 0.7) { put('table', u, v, { r: 0.33, round: true, fur }); for (const s of [-1, 1]) put('chair', u + (al ? s * 0.68 : 0), v + (al ? 0 : s * 0.68), { ang: al ? (s > 0 ? PI : 0) : -s * PI / 2, fur }); } else { home('bench', [u - 0.75, v - 0.3, u + 0.75, v + 0.3], { face: [0, -1], color: timber }); }
        for (const q of [[r[0] + 0.25, r[3] - 0.25], [r[2] - 0.25, r[3] - 0.25]]) if (rng() < 0.6) put('planter', q[0], q[1], { color: pick(flowers) });
      } else if (a.kind === 'sitting') { floor(r, paved ? stone : pathMat === 'bark' ? 'gravel' : pathMat); const back = P.lawn && mid(P.lawn)[1] > v ? -1 : 1, way = weighted([['arbor', est ? 3 : 1.5], ['bench', 2], ['chairs', 3]]); if (way === 'arbor') home('arbor', [u - 1.1, v + back * 0.75 - 0.5, u + 1.1, v + back * 0.75 + 0.5], { face: [0, -back], color: timber, vine: pick(ROSE) }); else if (way === 'bench') home('bench', [u - 0.8, v + back * 0.8 - 0.3, u + 0.8, v + back * 0.8 + 0.3], { face: [0, -back], color: timber }); else for (const s of [-0.65, 0.65]) put('adirondack', u + s, v + back * 0.6, { ang: -back * PI / 2 + s * back * 0.5, color: lawnChair }); if (way !== 'chairs') home(rng() < 0.5 ? 'birdbath' : 'urn', [u - 0.3, v - back * 1.05 - 0.3, u + 0.3, v - back * 1.05 + 0.3], { color: flowers[1] }); else put('sidetable', u, v + back * 0.6, { fur: { frame: lawnChair, seat: lawnChair } }); for (const s of [-1, 1]) { const q = [u + s * (w / 2 - 0.45), v + back * (d / 2 - 0.45)]; if (PL) plant(own.house[0], q[0], q[1], 0.42); else put('azalea', q[0], q[1], { r: 0.42, h: 0.65, color: shrub, bloom }); } }
      if (a.kind === 'compost') home('compost', r, {});
      if (a.kind === 'clothesline') home('clothesline', r, { wash: Array.from({ length: 5 }, () => (rng() < 0.75 ? { w: r2(0.45 + rng() * 0.6), h: r2(0.5 + rng() * 0.6), k: pick(['#f2f0ea', '#e8e4d8', '#8aa6c8', '#3a5a8a', '#c85a4a', '#e8c85a', '#d8a0b0']) } : null)) });
      if (a.kind === 'woodpile') home('woodpile', r, { h: r2(1 + rng() * 0.35), roofed: rng() < 0.4 });
      if (a.kind === 'bins') home('bins', r, { n: w * d > 1.6 ? 3 : 2 });
      if (a.kind === 'tennis') { home('tennis', r, { terraced: !!a.terraced, top: a.top, clay: rng() < 0.3 }); }
      if (a.kind === 'poolhouse') { const p = of('pool'), m = p ? mid(p.rect) : [u, v - 9], long = w >= d; home('poolhouse', r, { face: long ? [0, m[1] > v ? 1 : -1] : [m[0] > u ? 1 : -1, 0], wall: b.resolved.wallMaterial === 'brick' ? '#efece2' : b.resolved.wallColor || '#efece2', trim: '#f4f2ea', roof: b.resolved.roofColor || '#4a4d52' }); }
      if (a.kind === 'gazebo') home('gazebo', r, { color: '#f3f1ea', roof: b.resolved.roofColor || '#5a5550' });
      if (a.kind === 'greenhouse') home('greenhouse', r, { base: weighted([['brick', 1], ['stone', 1]]) });
      if (a.kind === 'kayaks') home('kayaks', r, { boats: Array.from({ length: 4 }, () => (rng() < 0.8 ? pick(['#d8502f', '#e3b62f', '#2f7f9a', '#4f8f4a', '#c9382f']) : null)) });
      if (a.kind === 'dock') home('dock', r, { z: a.z, out: a.out, est });
      if (a.kind === 'gangway') home('gangway', r, { from: a.from, to: a.to, out: (of('dock') || {}).out });
      if (a.kind === 'float') home('float', r, { out: (of('dock') || {}).out, boat: rng() < 0.75 ? { hull: pick(PAINT), sail: rng() < 0.3 } : null });
      if (a.kind === 'boathouse') home('boathouse', r, { out: (of('dock') || {}).out || [0, 1], z: (of('dock') || {}).z || 1.6, wall: '#9a9184', trim: '#f1efe8', roof: b.resolved.roofColor || '#4a4d52' });
    }

    // ---- a court: paved from wall to wall, but for the beds and what has a floor of its own -----------------------------
    function court(q, r) {
      const lot = MB.doc.get('lots', b.lot), f = MB.buildings.frontFrame(lot), hp = b.resolved.footprint.map((p) => f.local(p)), blds = [hp, ...(b.resolved.garage ? [b.resolved.garage.polygon.map((p) => f.local(p))] : [])], inP = MB.geom.pointInPoly, bare = (x, y) => inP(lot.polygon, ...world(x, y)) && !blds.some((p) => inP(p, x, y));
      const holes = P.areas.filter((a) => ['dining', 'sitting', 'hottub', 'vegetables', 'flowers'].includes(a.kind)).map((a) => a.rect), g = (l) => [...new Set(l.map(r2))].sort((x, y) => x - y);
      for (const e of P.edges) if (['border', 'patio border', 'foundation planting'].includes(e.kind)) { const h = e.w / 2, up = Math.abs(e.b[1] - e.a[1]) > Math.abs(e.b[0] - e.a[0]), x = up ? h : 0, y = up ? 0 : h; holes.push([Math.min(e.a[0], e.b[0]) - x, Math.min(e.a[1], e.b[1]) - y, Math.max(e.a[0], e.b[0]) + x, Math.max(e.a[1], e.b[1]) + y]); }
      for (const t of P.trees || []) holes.push([t.u - 0.5, t.v - 0.5, t.u + 0.5, t.v + 0.5]);
      // (cut where any of it begins or ends, the house's own corners too; what is clear is laid in lengths, as deep as they run on)
      const cut = (k) => g([q[k], q[k + 2], ...holes.flatMap((h) => [h[k], h[k + 2]]), ...blds.flat().map((p) => p[k])].filter((x) => x >= q[k] - 1e-6 && x <= q[k + 2] + 1e-6)), U = cut(0), V = cut(1), open = [], clear = (x, y) => bare(x, y) && !holes.some((h) => x > h[0] && x < h[2] && y > h[1] && y < h[3]), lay = (o) => { if (o.u1 - o.u0 > 0.04 && o.v1 - o.v0 > 0.04) floor([o.u0, o.v0, o.u1, o.v1], stone); };
      for (let j = 0; j + 1 < V.length; j++) { const m = (V[j] + V[j + 1]) / 2, row = [], next = []; for (let i = 0; i + 1 < U.length; i++) { if (!clear((U[i] + U[i + 1]) / 2, m)) continue; const l = row[row.length - 1]; if (l && l[1] === U[i]) l[1] = U[i + 1]; else row.push([U[i], U[i + 1]]); } for (const [x0, x1] of row) { const o = open.find((z) => z.u0 === x0 && z.u1 === x1); if (o) { o.v1 = V[j + 1]; next.push(o); } else next.push({ u0: x0, u1: x1, v0: V[j], v1: V[j + 1] }); } for (const o of open) if (!next.includes(o)) lay(o); open.length = 0; open.push(...next); }
      for (const o of open) lay(o);
    }
    // ---- outdoor dining: a table, what shades it and a grill, the way from the door to the grass left clear -----------
    // (the flights of steps down into it, from the doors and the decks: nobody sits on them. The table moves the little it
    // takes, still on its own floor)
    function onStep(u, v, m) { flights = flights || (MB.yard.stepZones(b) || []).map((z) => ({ at: frame.local([z.x, z.y]), n: frame.local([z.x + z.nx, z.y + z.ny]), hw: z.hw, reach: z.reach + 1 /* (a tread or two more where the ground falls away) */ })); return flights.some((z) => { const n = [z.n[0] - z.at[0], z.n[1] - z.at[1]], x = u - z.at[0], y = v - z.at[1], o = x * n[0] + y * n[1]; return Math.abs(x * n[1] - y * n[0]) < z.hw + m && o > -0.1 && o < z.reach + m; }); }
    function offSteps(r, tu, tv, tr, long, round) {
      const X = long ? tr * 1.2 + 0.4 : tr + 0.42, V = tr * (round ? 1 : 0.9) + 0.42, S = long ? [[-0.5, -V], [0.5, -V], [-0.5, V], [0.5, V], [-X, 0], [X, 0]] : [0, 1, 2, 3].map((i) => { const t = (i / 4) * PI * 2 + (round ? PI / 4 : 0); return [Math.cos(t) * X, Math.sin(t) * V]; }), bad = (u, v) => S.filter((s) => onStep(u + s[0], v + s[1], 0.25)).length + (onStep(u, v, tr) ? 4 : 0);
      if (!bad(tu, tv)) return [tu, tv]; let best = [tu, tv], val = bad(tu, tv) * 100; for (let u = r[0] + X + 0.2; u <= r[2] - X - 0.2 + 1e-6; u += 0.15) for (let v = r[1] + V + 0.2; v <= r[3] - V - 0.2 + 1e-6; v += 0.15) { const q = bad(u, v) * 100 + Math.hypot(u - tu, v - tv); if (q < val) { val = q; best = [u, v]; } } return val >= 400 ? null : best;
    }
    // (a fenced plot stops short of a flight of steps: pulled in from the side that gives up the least ground)
    function offFlights(r) {
      const bad = (q) => { for (let x = q[0]; x <= q[2] + 0.12; x += 0.25) for (let y = q[1]; y <= q[3] + 0.12; y += 0.25) if (onStep(Math.min(x, q[2]), Math.min(y, q[3]), 0.15)) return true; return false; }; if (!bad(r)) return r;
      let best = null, area = 0; for (const i of [0, 1, 2, 3]) for (let e = 0.2; e < (r[(i + 2) % 4] - r[i]) * (i < 2 ? 1 : -1) - 1.6; e += 0.2) { const q = r.slice(); q[i] += i < 2 ? e : -e; if (bad(q)) continue; const s = (q[2] - q[0]) * (q[3] - q[1]); if (s > area) { area = s; best = q; } break; }
      return best;
    }
    function dining(a, r, w, d, u, v) {
      floor(r, stone); if (a.terraced && r[3] - r[1] > 3) home('seatwall', r, { mat: stone, ways: P.paths.flatMap((p) => p.pts.filter((q) => Math.abs(q[1] - r[3]) < 0.6 && q[0] > r[0] - 0.5 && q[0] < r[2] + 0.5).map((q) => q[0])) });
      const long = w >= 5.4 && d >= 4, round = !long && rng() < 0.6, tr = long ? 0.75 : round ? 0.55 : 0.5, D = P.back || [u, r[1]]; let tu = D[0] > u ? Math.max(r[0] + tr * 1.2 + 1, u - w * 0.17) : Math.min(r[2] - tr * 1.2 - 1, u + w * 0.17), tv = Math.min(r[3] - 1.35, Math.max(v + 0.1, r[1] + 1.5));
      const shade = w >= 5.4 && d >= 4.4 && rng() < (est ? 0.6 : 0.3) ? 'pergola' : rng() < 0.75 ? 'umbrella' : null; const at = offSteps(r, tu, tv, tr, long, round); if (at) [tu, tv] = at; if (at) put('table', tu, tv, { r: tr, round, fur }); const seat = (du, dv, ang) => { if (at && !onStep(tu + du, tv + dv, 0.2)) put('chair', tu + du, tv + dv, { ang, fur }); };
      if (long) { for (const s of [-0.5, 0.5]) { seat(s, -(tr * 0.8 + 0.38), PI / 2); seat(s, tr * 0.8 + 0.38, -PI / 2); } seat(-(tr * 1.2 + 0.4), 0, 0); seat(tr * 1.2 + 0.4, 0, PI); } else for (let i = 0; i < 4; i++) { const t = (i / 4) * PI * 2 + (round ? PI / 4 : 0); seat(Math.cos(t) * (tr + 0.42), Math.sin(t) * (tr * (round ? 1 : 0.9) + 0.42), t + PI); }
      if (!at) void 0; /* (no room for a table between the steps and the edge) */ else if (shade === 'pergola') { const pw = Math.min(3.8, w - 0.6), pd = Math.min(3.2, d - 0.5), pu = Math.min(r[2] - pw / 2 - 0.2, Math.max(r[0] + pw / 2 + 0.2, tu)), pv = Math.min(r[3] - pd / 2 - 0.2, Math.max(r[1] + pd / 2 + 0.2, tv)); home('pergola', [pu - pw / 2, pv - pd / 2, pu + pw / 2, pv + pd / 2], { color: timber, vine: rng() < 0.5, r: 0.3 }); } else if (shade && !onStep(tu, tv, 0.75)) put('umbrella', tu, tv, { r: 1.35, color: canvas });
      const far = tu > u ? r[0] : r[2], s = tu > u ? 1 : -1; if (rng() < 0.85) put(est || (w > 6 && rng() < 0.4) ? 'biggrill' : 'grill', far + s * (est ? 1 : 0.6), r[3] - 0.6);
      for (const q of [[r[0] + 0.4, r[3] - 0.4], [r[2] - 0.4, r[3] - 0.4]]) if (Math.hypot(q[0] - far, 0) > 2 && Math.hypot(q[0] - tu, q[1] - tv) > tr + 1.15 && rng() < 0.8) put('planter', q[0], q[1], { color: pick(flowers) });
    }
    function seats(r, w, d, u, v) { // (chairs in a row, looking at the water: the way the dock goes, or away from the house)
      const o = (of('dock') || {}).out || [0, 1], ang = Math.atan2(o[1], o[0]), run = o[0] ? d : w, n = Math.max(2, Math.min(4, Math.floor((run - 0.6) / 1.35))); for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * 1.3; put('adirondack', u + (o[0] ? 0.2 * o[0] : t), v + (o[0] ? t : 0.2 * o[1]), { ang, color: lawnChair }); if (i % 2 === 0 && i + 1 < n) put('sidetable', u + (o[0] ? 0.2 * o[0] : t + 0.65), v + (o[0] ? t + 0.65 : 0.2 * o[1]), { fur: { frame: lawnChair, seat: lawnChair } }); }
    }
    function play(r, w, d, u, v) {
      floor(r, 'bark'); const along = w >= d, L = along ? w : d, c = (a, x) => (along ? [r[0] + a, r[1] + x] : [r[0] + x, r[1] + a]), X = along ? d : w, box = (a0, x0, a1, x1) => { const p = c(a0, x0), q = c(a1, x1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
      home('playset', box(1, X / 2 - 1.1, L - 1.3, X / 2 + 1.1), { along, r: 1, wood: rng() < 0.7, canvas: pick(['#2f7a4b', '#27406b', '#c8332b', '#e3b62f']), slide: pick(['#2f7a4b', '#e3b62f', '#c8332b', '#2f5f8a']) }); if (X > 6 && rng() < 0.6) home('sandbox', box(L - 1.75, 0.25, L - 0.25, 1.75), {});
    }
    function vegetables(r, w, d) {
      const rows = est || b.buildingType === 'cne-farmhouse' ? rng() < 0.6 : rng() < 0.2, crops = ['tomato', 'lettuce', 'bean', 'corn', 'squash', 'carrot', 'kale', 'herb']; const free = rows && offFlights(r); if (free) r = free; const q = inset(r, 0.35), W = q[2] - q[0], Dp = q[3] - q[1]; floor(r, rows ? 'earth' : pathMat === 'gravel' ? 'gravel' : 'bark');
      if (rows) { const n = Math.max(2, Math.floor(W / 0.95)), hw = Math.min(0.3, W / n / 2 - 0.03); for (let i = 0; i < n; i++) { const x = q[0] + ((i + 0.5) * W) / n; home('row', [x - hw, q[1], x + hw, q[3]], { crop: crops[Math.floor(rng() * crops.length)], r: 0.3 }); } if (free) home('lowfence', r, { color: '#e9e6dc' }); return; }
      const nu = Math.max(1, Math.floor((W + 0.6) / 1.8)), nv = Math.max(1, Math.round((Dp + 0.6) / 3)), bw = Math.min(1.2, (W - (nu - 1) * 0.6) / nu), bd = (Dp - (nv - 1) * 0.6) / nv, gu = nu > 1 ? (W - nu * bw) / (nu - 1) : 0, wood = pick(['#9c8468', '#7d6a54', '#a89f90']); let last = '';
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let crop = last; while (crop === last) crop = crops[Math.floor(rng() * crops.length)]; last = crop; const x = nu > 1 ? q[0] + i * (bw + gu) : (q[0] + q[2] - bw) / 2, y = q[1] + j * (bd + 0.6); home('raised', [x, y, x + bw, y + bd], { crop, color: wood, h: 0.38 }); }
    }
    // (a dry front: decomposed granite raked over all of it, a wash of river rock winding through a wide one)
    function dryFront(r, w, d) {
      floor(r, rng() < 0.6 ? 'dg' : 'dg-rose'); if (w < 4.6 || d < 2.6 || rng() < 0.3) return;
      const wide = 0.6 + rng() * 0.35, amp = Math.min(0.55, (d - wide) / 2 - 0.35), m = (r[1] + r[3]) / 2, ph = rng() * PI * 2; let best = [], run = [];
      const close = () => { if (run.length > best.length) best = run; run = []; };
      for (let x = r[0] + 0.5; x <= r[2] - 0.5; x += 0.45) { const y = m + amp * Math.sin(ph + (x - r[0]) * 0.9); if ((P.trees || []).some((q) => Math.hypot(q.u - x, q.v - y) < wide / 2 + 0.5) || P.paths.some((p) => p.pts.some((q, i) => i && MB.geom.nearestOnPoly([p.pts[i - 1], q], x, y).d < wide / 2 + p.w / 2 + 0.1)) || laid.some((s) => x > s[0] - wide / 2 - 0.1 && x < s[2] + wide / 2 + 0.1 && y > s[1] - wide / 2 && y < s[3] + wide / 2)) close(); else run.push([r2(x), r2(y)]); } close();
      if (best.length < 6) return; props.push({ t: 'wash', pts: best, w: r2(wide) }); for (const e of [best[0], best[best.length - 1]]) { const q = 0.28 + rng() * 0.2; put('rock', e[0], e[1] + (rng() < 0.5 ? 1 : -1) * (wide / 2 + q * 0.6), { r: r2(q), color: pick(['#9c7d62', '#8f7a68', '#a48a6e', '#7d6a5a']) }); }
    }
    function flowersIn(r, w, d, u, v) {
      if (Y && Y.dry) { // (no lawn beds there: a gravel garden, a few big plants round something to look at)
        floor(r, 'dg'); const set = [[u, v, 0.7]]; home(pick(['birdbath', 'urn']), [u - 0.3, v - 0.3, u + 0.3, v + 0.3], { color: flowers[1] }); for (let i = 0, n = Math.round(w * d * 0.35); i < n * 4 && set.length <= n; i++) { const x = r[0] + 0.6 + rng() * Math.max(0, w - 1.2), y = r[1] + 0.6 + rng() * Math.max(0, d - 1.2); if (set.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + 0.75)) continue; set.push([x, y, plant(pick(own.border), x, y, 0.65)]); } return;
      }
      const formal = est || P.who === 'formal' ? rng() < 0.8 : rng() < 0.15;
      if (formal && Math.min(w, d) >= 3) { // four beds edged in box round a middle, gravel between
        floor(r, 'gravel'); const g = Math.min(w, d) > 6 ? 1.2 : 0.8, m = Math.min(w, d) > 6 ? 1.1 : 0.55; for (const su of [0, 1]) for (const sv of [0, 1]) { const q = [su ? u + g / 2 : r[0] + 0.3, sv ? v + g / 2 : r[1] + 0.3, su ? r[2] - 0.3 : u - g / 2, sv ? r[3] - 0.3 : v - g / 2]; props.push({ t: 'bed', u0: r2(q[0] + 0.25), v0: r2(q[1] + 0.25), u1: r2(q[2] - 0.25), v1: r2(q[3] - 0.25), flowers: [flowers[(su + sv) % 2], flowers[2 + ((su + sv) % 2)]] }); home('boxedge', q, { color: BOX, r: 0.2 }); if (q[2] - q[0] > 1.7) put('bush', (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, { r: 0.42, h: est ? 1.7 : 1.2, shape: 'cone', color: YEW }); }
        home(est ? weighted([['fountain', 3], ['urn', 2], ['sundial', 1]]) : weighted([['urn', 2], ['sundial', 2], ['birdbath', 2]]), [u - m, v - m, u + m, v + m].map((x) => x), { color: flowers[1], r: m });
        return;
      }
      props.push({ t: 'bed', u0: r[0], v0: r[1], u1: r[2], v1: r[3], flowers }); const long = w >= d; for (let i = 0, n = Math.floor(w * d * 0.5); i < n; i++) { const x = r[0] + 0.6 + rng() * (w - 1.2), y = r[1] + 0.6 + rng() * (d - 1.2); if (Math.abs(long ? x - u : y - v) < 0.5) continue; const t = rng(); if (t < 0.45) put('azalea', x, y, { r: r2(0.35 + rng() * 0.2), h: r2(0.6 + rng() * 0.4), color: shrub, bloom: t < 0.2 ? bloom : pick(ROSE) }); else if (t < 0.7) home('tuft', [x - 0.3, y - 0.3, x + 0.3, y + 0.3], { h: r2(0.6 + rng() * 0.5), color: '#8a9a5c' }); }
      if (Math.min(w, d) > 2.9 && rng() < 0.6) home('birdbath', [u - 0.3, v - 0.3, u + 0.3, v + 0.3], {});
    }

    // ---- what grows in a region of its own (Q.YARDS plants): kinds, and how one of each is made
    function plant(kind, u, v, most) {
      const R = (lo, hi) => Math.min(most, lo + rng() * (hi - lo)), azalea = (r, h, color, bloom, fine) => { put('azalea', u, v, { r: r2(r), h: r2(h), color, bloom, ...(fine ? { fine: true } : {}) }); return r; }; let r;
      if (kind === 'sage') { r = R(0.38, 0.58); put('bush', u, v, { r: r2(r), h: r2(r * 1.3), shape: 'round', color: pick(['#8f9c84', '#7f8c74']), sage: true }); return r; }
      if (kind === 'juniper') { r = R(0.4, 0.6); put('bush', u, v, { r: r2(r), h: r2(r * (rng() < 0.4 ? 2.6 : 1.1)), shape: 'cone', color: pick(['#3f5a44', '#47604a', '#4f6a58']) }); return r; }
      if (kind === 'wildflower') return azalea(r = R(0.35, 0.5), r * 0.7, '#5a7038', rng() < 0.6 ? wild : '#f2efe4', true);
      if (kind === 'lavender') return azalea(r = R(0.32, 0.45), r * 1.1, '#7f8c6e', '#8a6ad0', true);
      if (kind === 'lantana') return azalea(r = R(0.42, 0.62), r * 0.7, '#566f34', hot === '#f5f2ea' ? '#f29a2e' : hot, true);
      if (kind === 'bougainvillea') return azalea(r = R(0.5, 0.7), r * 1.7, '#48692f', '#d02a78');
      if (kind === 'hibiscus') return azalea(r = R(0.5, 0.68), r * 1.8, '#3a6f36', hot);
      if (kind === 'azalea') return azalea(r = R(0.45, 0.6), r * 1.4, '#3f6a35', hot === '#f2c230' ? '#e88aa8' : hot);
      if (kind === 'fern' || kind === 'grass') { r = R(0.4, 0.55); home('tuft', [u - r, v - r, u + r, v + r], { h: r2(kind === 'fern' ? 0.6 : 0.85), color: kind === 'fern' ? '#4f8a3a' : '#a8a468' }); return r; }
      if (kind === 'ginger' || kind === 'ti' || kind === 'flax') { r = R(0.42, 0.6); const c = kind === 'ti' ? pick([['#8a2348', '#d0507a'], ['#a02a4a', '#c84a6a'], ['#3f7a34', '#8a2f4a']]) : kind === 'ginger' ? ['#3f7f38', null] : pick([['#4a2020', null], ['#42582a', '#7a3a26'], ['#56602e', '#c8b45a']]); put('flax', u, v, { r: r2(r), h: r2(r * (kind === 'flax' ? 1.8 : 2.4)), n: 20 + Math.floor(rng() * 8), spin: r2(rng() * PI * 2), color: c[0], edge: c[1] }); return r; }
      if (kind === 'agave') { r = R(0.42, 0.7); put('agave', u, v, { r: r2(r), n: 12 + Math.floor(rng() * 6), spin: r2(rng() * PI * 2), color: pick(['#7f9a8e', '#86a08a', '#6f8f5a', '#8aa39a']) }); return r; }
      if (kind === 'aeonium') { r = R(0.3, 0.45); const heads = Array.from({ length: 4 + Math.floor(rng() * 4) }, (_, i) => { const a = rng() * PI * 2, o = i ? r * (0.3 + rng() * 0.55) : 0; return { du: Math.cos(a) * o, dv: Math.sin(a) * o, h: 0.14 + rng() * 0.3, r: 0.1 + rng() * 0.06 }; }); put('aeonium', u, v, { r: r2(r), heads, color: pick(['#5f8a3a', '#6a9240', '#341820']) }); return r; }
      if (kind === 'barrel') { r = R(0.22, 0.36); put('barrel', u, v, { r: r2(r), h: r2(r * (1.2 + rng() * 0.6)), bloom: rng() < 0.5 }); return r; }
      if (kind === 'yucca') { r = R(0.5, 0.7); put('yucca', u, v, { r: r2(r), trunk: r2(rng() < 0.5 ? 0.15 : 0.4 + rng() * 0.6), n: 26 + Math.floor(rng() * 8) }); return r; }
      if (kind === 'ocotillo') { r = 0.75; put('ocotillo', u, v, { r, canes: Array.from({ length: 10 + Math.floor(rng() * 5) }, (_, i) => ({ a: (i / 12) * PI * 2 + rng() * 0.5, lean: 0.1 + rng() * 0.16, h: 2 + rng() * 1.4 })), bloom: rng() < 0.55 }); return r; }
      if (kind === 'saguaro') { r = 0.85; const h = 3.4 + rng() * 2.2, a0 = rng() * PI * 2, n = 1 + Math.floor(rng() * 3); put('saguaro', u, v, { r, h: r2(h), tr: 0.23, arms: Array.from({ length: n }, (_, k) => ({ a: a0 + (k / n) * PI * 2, z: h * (0.4 + rng() * 0.2), out: 0.4 + rng() * 0.15, up: Math.min(h * 0.4, 0.9 + rng()) })) }); return r; }
      if (kind === 'prickly') { // pads, one or two more from the top of each
        const pads = [], pad = (du, dv, z, q, a, tau, deep) => { pads.push({ du, dv, z, r: q, a, tau, fruit: deep > 0 && rng() < 0.35 }); if (deep >= 2) return; const tx = -Math.sin(a), ty = Math.cos(a), hw = q * 0.78, turn = (x, y, t) => [x * Math.cos(t) + y * Math.sin(t), y * Math.cos(t) - x * Math.sin(t)]; for (let k = 0, n = rng() < 0.65 ? 2 : 1; k < n; k++) { const sd = n === 2 ? (k ? 1 : -1) : rng() < 0.5 ? 1 : -1, e = sd * (0.45 + rng() * 0.25), q2 = q * (0.82 + rng() * 0.14), tc = tau + sd * (0.35 + rng() * 0.25), [es, ez] = turn(Math.sin(e) * hw, Math.cos(e) * q, tau), [cs, cz] = turn(0, q2 * 0.82, tc); pad(du + tx * (es + cs), dv + ty * (es + cs), z + ez + cz, q2, a + (rng() - 0.5) * 0.7, tc, deep + 1); } };
        for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2 + rng() * 0.8, o = 0.1 + rng() * 0.12; pad(Math.cos(a) * o, Math.sin(a) * o, 0.17, 0.2, a + PI / 2, (rng() - 0.5) * 0.5, 0); } r = Math.max(...pads.map((q) => Math.hypot(q.du, q.dv) + q.r * 0.7)) + 0.05; put('prickly', u, v, { r: r2(r), pads }); return r;
      }
      r = R(0.35, 0.62); put('rock', u, v, { r: r2(r), color: pick(Y.dry ? ['#9c7d62', '#8f7a68', '#a58a70', '#87705c'] : ['#8d877c', '#7a756c', '#9a9488', '#857f74']) }); return r;
    }
    // (and out over the front, by ones, where a lawn would be elsewhere: each clear of the next, and of the trees)
    if (PL && PL.front) { const set = [], tall = { n: 0 }; for (const a of P.areas) { if (a.kind !== 'front yard') continue; const r = a.rect, n = Math.round(((r[2] - r[0]) * (r[3] - r[1]) * PL.thick) / 14); for (let i = 0, t = 0; i < n && t < n * 6; t++) { const kind = weighted(PL.front), e = kind === 'saguaro' || kind === 'ocotillo' ? 1.4 : 0.8, u = r[0] + e + rng() * (r[2] - r[0] - e * 2), v = r[1] + e + rng() * (r[3] - r[1] - e * 2); if (u < r[0] + e - 0.01 || u > r[2] - e + 0.01 || v < r[1] + e - 0.01 || v > r[3] - e + 0.01 || (e > 1 && tall.n > 0) || set.some((q) => Math.hypot(q[0] - u, q[1] - v) < q[2] + 1.1) || (P.trees || []).some((q) => Math.hypot(q.u - u, q.v - v) < 1.3) || props.some((q) => q.t === 'wash' && q.pts.some((z) => Math.hypot(z[0] - u, z[1] - v) < q.w / 2 + 0.75))) continue; if (e > 1) tall.n++; set.push([u, v, plant(kind, u, v, 0.9)]); i++; } } }

    // ---- what is planted along the edges, the fences and the gates in them ---------------------------------------------
    const poolBy = !!of('pool'), back = Y && Y.fences ? weighted(Y.fences.map(([k, n]) => [k, poolBy && k === 'chain-link' ? 0 : n])) : est ? weighted([['wrought-iron', 3], ['stone-wall', poolBy ? 0 : 2], ['picket', 1]]) : poolBy ? weighted([['privacy', 3], ['picket', 1]]) : weighted([['picket', 4], ['privacy', 3], ['split-rail', 1.5]]), STYLE = { 'picket fence': 'picket', 'low hedge': 'hedge-low', 'stone wall': 'stone-wall', 'iron fence': 'wrought-iron', 'tall hedge': (Y && Y.hedges) || 'hedge-tall', 'log rail': 'buck-and-rail', 'chain link': 'chain-link', fence: back, ...((Y && Y.styles) || {}) };
    const hedgeGate = est ? 'wrought-iron' : pick(['picket', 'privacy']), arch = rng(), vineBloom = pick(ROSE);
    const mix = weighted([['hydrangea', 4], ['mixed', 4], ['box', est || P.who === 'formal' ? 5 : 1]]);
    for (const e of P.edges) {
      const [a, c] = [e.a, e.b], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], at = (s, o = 0) => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o], strip = (w2, more) => Y && Y.dry ? 0 /* (no bed cut there: they stand in the gravel) */ : props.push(Object.assign({ t: 'home', k: 'strip', a, b: c, w: r2(w2), ...(Y && Y.soil ? { soil: Y.soil } : {}) }, more));
      if (STYLE[e.kind]) { fences.push([world(a[0], a[1]), world(c[0], c[1])].map((p) => p.map(r2))); fenceStyles.push(STYLE[e.kind]); } else if (e.kind === 'gate') { // (it swings into the yard; off a pool's deck, outward)
        const own = e.in === 'court fence' ? { deck: e.deck, terraced: true, top: (of('tennis') || {}).top } : null, style = own ? 'court' : e.in === 'pool fence' ? 'wrought-iron' : e.in === 'low hedge' ? (est ? 'wrought-iron' : 'picket') : e.in === 'tall hedge' ? hedgeGate : ({ 'block-wall': 'wrought-iron', 'brick-wall': 'wrought-iron', 'block-wall-low': 'wrought-iron', 'buck-and-rail': 'split-rail' }[STYLE[e.in] || back] || STYLE[e.in] || back), m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], o = e.deck ? mid(e.deck) : [m[0], m[1] + 1], side = (o[0] - m[0]) * -t[1] + (o[1] - m[1]) * t[0]; props.push({ t: 'home', k: 'gate', a, b: c, style, swing: (side < 0 ? -1 : 1) * (e.deck ? -1 : 1), car: !!e.car, arch: !e.car && !e.deck && l < 1.7 && (e.in === 'tall hedge' ? arch < 0.6 : e.in === 'picket fence' && arch < 0.35) ? { color: timber, vine: rng() < 0.6 ? vineBloom : null } : null, ...(e.deck ? { deck: e.deck, terraced: !!(of('pool') || {}).terraced, top: (of('pool') || {}).top } : {}), ...(own || {}) });
      } else if (e.kind === 'court fence') props.push({ t: 'home', k: 'courtfence', a, b: c, deck: e.deck, top: (of('tennis') || {}).top }); else if (e.kind === 'pool fence') props.push({ t: 'home', k: 'railing', a, b: c, deck: e.deck, terraced: !!(of('pool') || {}).terraced, top: (of('pool') || {}).top }); else if (e.kind === 'screen') props.push({ t: 'home', k: 'screen', a, b: c, color: timber });
      else if (PL && ['foundation planting', 'patio border', 'border'].includes(e.kind)) { // (what grows there: two or three kinds to a house)
        strip(e.w, {}); const kinds = e.kind === 'border' ? own.border : own.house; for (let s = 0.55, i = 0; s < l - 0.35; i++) { const q = at(s, (rng() - 0.5) * Math.max(0, e.w - 0.9) * 0.6), r = plant(e.kind === 'patio border' ? kinds[0] : kinds[i % kinds.length], q[0], q[1], e.w * 0.62); s += Math.max(0.8, r * 1.9 + 0.15 + (Y.dry ? rng() * 0.8 : 0)); }
      } else if (e.kind === 'foundation planting') { // shrubs under the windows, low ones and high by turns, one kind to a house
        strip(e.w, {}); const step = mix === 'box' ? 0.72 : 0.98, n = Math.max(1, Math.floor(l / step)); for (let i = 0; i < n; i++) { const q = at(((i + 0.5) * l) / n), end = (i === 0 || i === n - 1) && l > 3; if (end && mix !== 'hydrangea') put('bush', q[0], q[1], { r: 0.4, h: 1.35, shape: 'cone', color: YEW }); else if (mix === 'box') put('bush', q[0], q[1], { r: 0.36, h: 0.62, shape: 'round', color: BOX }); else if (mix === 'hydrangea' || i % 3 === 1) put('azalea', q[0], q[1], { r: 0.46, h: 0.85, color: shrub, bloom }); else put('bush', q[0], q[1], { r: r2(0.38 + rng() * 0.08), h: r2(0.6 + rng() * 0.25), shape: 'round', color: i % 2 ? shrub : BOX }); }
      } else if (e.kind === 'patio border') { strip(e.w, {}); for (let s = 0.3; s < l - 0.15; s += 0.5) { const q = at(s); put('azalea', q[0], q[1], { r: 0.26, h: 0.45, color: '#6d7f62', bloom: LAVENDER, fine: true }); }
      } else if (e.kind === 'border') { // shrubs along the line, flowers before them
        strip(e.w, { flowers: [pick(flowers), pick(flowers), '#f5f2ea'] }); for (let s = 0.6; s < l - 0.4; s += 1.25) { const q = at(s + (rng() - 0.5) * 0.3), x = rng(); if (x < 0.4) put('azalea', q[0], q[1], { r: 0.5, h: 0.95, color: shrub, bloom: x < 0.2 ? bloom : pick(ROSE) }); else if (x < 0.75) put('bush', q[0], q[1], { r: r2(0.42 + rng() * 0.14), h: r2(0.8 + rng() * 0.5), shape: 'round', color: pick(SHRUBS) }); else home('tuft', [q[0] - 0.3, q[1] - 0.3, q[0] + 0.3, q[1] + 0.3], { h: 0.9, color: '#9aa05c' }); }
      }
    }
    // (the top of the shore: beach roses in clumps, beach grass between them)
    const put2 = []; for (const [u0, v0] of P.shoreline || []) { const u = u0 + 0.25 + (rng() - 0.5) * 0.4, v = v0 + 0.25 + (rng() - 0.5) * 0.4, n = Math.sin(u * 0.55 + b.seed) + Math.sin(v * 0.6 + b.seed * 0.7), rose = n > 0.35; if (put2.some((q) => Math.hypot(q[0] - u, q[1] - v) < (rose ? 0.85 : 0.75))) continue; put2.push([u, v]); if (rose) put('azalea', u, v, { r: r2(0.45 + rng() * 0.2), h: r2(0.6 + rng() * 0.35), color: '#4f7a3c', bloom: '#d8487a' }); else home('tuft', [u - 0.35, v - 0.35, u + 0.35, v + 0.35], { h: r2(0.55 + rng() * 0.3), color: '#a3a668' }); }
    const STANDS = /^(urn|birdbath|sundial|fountain)$/; // (nothing to look at stands on a flight of steps)
    return { props: apart(props.filter((p) => !(p.t === 'home' && STANDS.test(p.k) && onStep(p.u, p.v, p.r * 0.5))), P.trees || []), fences, fenceStyles };
  };
})();
