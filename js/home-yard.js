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

  H.make = (b, K) => {
    const P = b.resolved.home, { world, rng, pick, weighted } = K, T0 = MB.homeRules.HOUSES[b.buildingType] || {}, est = !!T0.estate, Y = MB.homeRules.YARDS[T0.yard] || null, props = [], fences = [], fenceStyles = [], of = (k) => P.areas.find((a) => a.kind === k), mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
    const put = (t, u, v, more) => props.push(Object.assign({ t, u: r2(u), v: r2(v) }, more)), home = (k, rect, more) => { const m = mid(rect); put('home', m[0], m[1], Object.assign({ k, rect: rect.map(r2), r: r2(Math.min(rect[2] - rect[0], rect[3] - rect[1]) / 2) }, more)); }, floor = (r, mat) => props.push({ t: 'patio', u0: r[0], v0: r[1], u1: r[2], v1: r[3], mat }), inset = (r, d) => [r[0] + d, r[1] + d, r[2] - d, r[3] - d];
    // (one hand laid the whole yard: its paving, its paths, its furniture and the color of its canvas run through it)
    const stone = weighted(Y && Y.mat ? Y.mat.patio : est ? [['flag', 5], ['brick', 3]] : [['flag', 4], ['brick', 4], ['concrete', 2], ['gravel', 1.5]]), pathMat = weighted(Y && Y.mat ? Y.mat.path : est ? [['flag', 3], ['gravel', 4], ['brick', 2]] : [['gravel', 3], ['flag', 2], ['brick', 2], ['bark', 1.5]]), fur = pick(SETS), canvas = pick(CANVAS), lawnChair = pick(LAWN), timber = pick(['#8a6a48', '#f1efe8', '#7d7568']), shrub = pick(SHRUBS), bloom = pick(HYDRANGEA);
    const flowers = [pick(FLOWERS), pick(FLOWERS), pick(FLOWERS), pick(FLOWERS)];
    // level ground on a low wall, where it falls away
    const terrace = (a, mat) => (a.terraced ? home('terrace', a.rect, { mat, top: a.top }) : floor(a.rect, mat));

    // ---- the ways through -------------------------------------------------------------------------------------------
    for (const p of P.paths) {
      if (p.kind === 'stepping stones') { let left = 0.35; for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], c = p.pts[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]); let d = left; for (; d < l; d += 0.68) put('stone', a[0] + ((c[0] - a[0]) * d) / l + (rng() - 0.5) * 0.12, a[1] + ((c[1] - a[1]) * d) / l + (rng() - 0.5) * 0.12, { r: r2(0.24 + rng() * 0.07), h: 0.03 }); left = d - l; } } else props.push({ t: 'home', k: 'path', pts: p.pts, w: p.w, mat: pathMat });
    }
    for (const a of P.areas) {
      const r = a.rect, w = r[2] - r[0], d = r[3] - r[1], [u, v] = mid(r);
      if (a.kind === 'front walk' && a.to !== 'street') floor(r, stone === 'gravel' ? 'flag' : stone);
      if (a.kind === 'driveway' && a.turn) floor(r, 'drive');
      if (a.kind === 'forecourt') { home('court', r, {}); }
      if (a.kind === 'dining') dining(a, r, w, d, u, v);
      if (a.kind === 'overlook') { terrace(a, stone); seats(r, w, d, u, v); }
      if (a.kind === 'pool') {
        terrace(a, stone === 'gravel' || stone === 'brick' ? 'flag' : stone); const m = w >= d ? [2.3, 1.7] : [1.7, 2.3], q = [r[0] + m[0], r[1] + m[1], r[2] - m[0], r[3] - m[1]]; home('pool', q, { deck: r, terraced: !!a.terraced, top: a.top, cover: rng() < 0.7 ? 'ladder' : 'steps' });
        if (w >= d) for (let i = 0, n = Math.max(2, Math.floor((w - 5) / 1.5)); i < Math.min(n, 5); i++) put('lounger', q[0] + 0.7 + i * 1.35, r[3] - 0.95, { fur, small: true }); else for (const y of [q[1] + 1, q[3] - 1]) { put('lounger', r[2] - 0.8, y, { fur, small: true }); }
        put('umbrella', w >= d ? r[0] + 1 : r[0] + 0.9, w >= d ? r[3] - 1.1 : v, { r: 1.15, color: canvas });
      }
      if (a.kind === 'firepit') { floor([u - 2.1, v - 2.1, u + 2.1, v + 2.1], 'gravel'); if (a.terraced) home('ring', r, {}); put('firepit', u, v, { r: 0.6 }); const n = 4 + Math.floor(rng() * 3), o = rng() * PI; for (let i = 0; i < n; i++) { const t = o + (i / n) * PI * 2; put('adirondack', u + Math.cos(t) * 1.75, v + Math.sin(t) * 1.75, { ang: t + PI, color: lawnChair }); } }
      if (a.kind === 'play') play(r, w, d, u, v);
      if (a.kind === 'trampoline') home('trampoline', [u - w * 0.42, v - d * 0.42, u + w * 0.42, v + d * 0.42], { net: rng() < 0.8, pad: pick(['#2f5f9a', '#2f7a4b', '#3a3d42', '#c8332b']) });
      if (a.kind === 'roundpool') { const s = Math.min(w, d) / 2 - 1; home('roundpool', [u - s, v - s, u + s, v + s], { wall: pick(['#e8e6df', '#8fa9b8', '#b9a88a', '#6f8fa8']), deck: rng() < 0.35, to: P.back || [u, v - 9] }); if (rng() < 0.6) put('lounger', u + (P.back && P.back[0] > u ? -1 : 1) * (s + 0.55), v - s * 0.7, { fur, small: true }); }
      if (a.kind === 'hottub') { floor(r, stone); home('hottub', inset(r, 0.2), { skirt: pick(['#6f4a30', '#4a4d52', '#8a7a68']), cover: rng() < 0.65, lid: pick(['#5a4634', '#4a5058', '#6a5a4a']) }); }
      if (a.kind === 'hoop') { const dr = P.areas.find((x) => x.kind === 'driveway' && !x.turn), c = dr ? (dr.rect[0] + dr.rect[2]) / 2 : u; home('hoop', r, { face: [c > u ? 1 : -1, 0] }); }
      if (a.kind === 'open yard' && w * d > 45) { // (left as grass; now and then somebody has left a game out on it)
        const x = rng(), kids = P.who === 'family'; if (kids && x < 0.45) home('goal', w > d ? [r[0] + 0.5, v - 1.2, r[0] + 1.6, v + 1.2] : [u - 1.2, r[3] - 1.6, u + 1.2, r[3] - 0.5], { face: w > d ? [1, 0] : [0, -1] }); else if (!kids && P.who !== 'plain' && P.who !== 'gardener' && x < (Y ? 0.4 : 0.15)) { const al = w > d, g = Math.min(4.1, (al ? w : d) / 2 - 0.8), k = pick(['#2f5f9a', '#c8332b', '#2f7a4b', '#e3b62f']); for (const s of [-1, 1]) { const q = al ? [u + s * g, v] : [u, v + s * g]; home('cornhole', al ? [q[0] - 0.6, q[1] - 0.3, q[0] + 0.6, q[1] + 0.3] : [q[0] - 0.3, q[1] - 0.6, q[0] + 0.3, q[1] + 0.6], { face: al ? [-s, 0] : [0, -s], color: k }); } }
      }
      if (a.kind === 'vegetables') vegetables(r, w, d);
      if (a.kind === 'flowers') flowersIn(r, w, d, u, v);
      if (a.kind === 'shed') { const [style, color] = pick((Y && Y.sheds) || SHED); home('shed', r, { face: a.face || [0, -1], style, color: style === 'shingle' ? color : color, trim: '#f1efe8', roof: b.resolved.roofColor || '#4a4d52', loft: rng() < 0.35, box: rng() < 0.6 ? pick(FLOWERS) : null }); }
      if (a.kind === 'boat') home('boat', r, { hull: pick(PAINT), mast: rng() < 0.35, cover: rng() < 0.4 ? canvas : null });
      if (a.kind === 'sitting') { floor(r, pathMat === 'bark' ? 'gravel' : pathMat); const back = P.lawn && mid(P.lawn)[1] > v ? -1 : 1, way = weighted([['arbor', est ? 3 : 1.5], ['bench', 2], ['chairs', 3]]); if (way === 'arbor') home('arbor', [u - 1.1, v + back * 0.75 - 0.5, u + 1.1, v + back * 0.75 + 0.5], { face: [0, -back], color: timber, vine: pick(ROSE) }); else if (way === 'bench') home('bench', [u - 0.8, v + back * 0.8 - 0.3, u + 0.8, v + back * 0.8 + 0.3], { face: [0, -back], color: timber }); else for (const s of [-0.65, 0.65]) put('adirondack', u + s, v + back * 0.6, { ang: -back * PI / 2 + s * back * 0.5, color: lawnChair }); if (way !== 'chairs') home(rng() < 0.5 ? 'birdbath' : 'urn', [u - 0.3, v - back * 1.05 - 0.3, u + 0.3, v - back * 1.05 + 0.3], { color: flowers[1] }); else put('sidetable', u, v + back * 0.6, { fur: { frame: lawnChair, seat: lawnChair } }); for (const s of [-1, 1]) put('azalea', u + s * (w / 2 - 0.45), v + back * (d / 2 - 0.45), { r: 0.42, h: 0.65, color: shrub, bloom }); }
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

    // ---- outdoor dining: a table, what shades it and a grill, the way from the door to the grass left clear -----------
    function dining(a, r, w, d, u, v) {
      floor(r, stone); if (a.terraced && r[3] - r[1] > 3) home('seatwall', r, { mat: stone, ways: P.paths.flatMap((p) => p.pts.filter((q) => Math.abs(q[1] - r[3]) < 0.6 && q[0] > r[0] - 0.5 && q[0] < r[2] + 0.5).map((q) => q[0])) });
      const long = w >= 5.4 && d >= 4, round = !long && rng() < 0.6, tr = long ? 0.75 : round ? 0.55 : 0.5, D = P.back || [u, r[1]], tu = D[0] > u ? Math.max(r[0] + tr * 1.2 + 1, u - w * 0.17) : Math.min(r[2] - tr * 1.2 - 1, u + w * 0.17), tv = Math.min(r[3] - 1.35, Math.max(v + 0.1, r[1] + 1.5));
      const shade = w >= 5.4 && d >= 4.4 && rng() < (est ? 0.6 : 0.3) ? 'pergola' : rng() < 0.75 ? 'umbrella' : null; put('table', tu, tv, { r: tr, round, fur }); const seat = (du, dv, ang) => put('chair', tu + du, tv + dv, { ang, fur });
      if (long) { for (const s of [-0.5, 0.5]) { seat(s, -(tr * 0.8 + 0.38), PI / 2); seat(s, tr * 0.8 + 0.38, -PI / 2); } seat(-(tr * 1.2 + 0.4), 0, 0); seat(tr * 1.2 + 0.4, 0, PI); } else for (let i = 0; i < 4; i++) { const t = (i / 4) * PI * 2 + (round ? PI / 4 : 0); seat(Math.cos(t) * (tr + 0.42), Math.sin(t) * (tr * (round ? 1 : 0.9) + 0.42), t + PI); }
      if (shade === 'pergola') { const pw = Math.min(3.8, w - 0.6), pd = Math.min(3.2, d - 0.5), pu = Math.min(r[2] - pw / 2 - 0.2, Math.max(r[0] + pw / 2 + 0.2, tu)), pv = Math.min(r[3] - pd / 2 - 0.2, Math.max(r[1] + pd / 2 + 0.2, tv)); home('pergola', [pu - pw / 2, pv - pd / 2, pu + pw / 2, pv + pd / 2], { color: timber, vine: rng() < 0.5, r: 0.3 }); } else if (shade) put('umbrella', tu, tv, { r: 1.35, color: canvas });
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
      const rows = est || b.buildingType === 'cne-farmhouse' ? rng() < 0.6 : rng() < 0.2, crops = ['tomato', 'lettuce', 'bean', 'corn', 'squash', 'carrot', 'kale', 'herb'], q = inset(r, 0.35), W = q[2] - q[0], Dp = q[3] - q[1]; floor(r, rows ? 'earth' : pathMat === 'gravel' ? 'gravel' : 'bark');
      if (rows) { const n = Math.max(3, Math.floor(W / 1)); for (let i = 0; i < n; i++) { const x = q[0] + ((i + 0.5) * W) / n; home('row', [x - 0.3, q[1], x + 0.3, q[3]], { crop: crops[Math.floor(rng() * crops.length)], r: 0.3 }); } home('lowfence', r, { color: '#e9e6dc' }); return; }
      const nu = Math.max(1, Math.floor((W + 0.6) / 1.8)), nv = Math.max(1, Math.round((Dp + 0.6) / 3)), bw = Math.min(1.2, (W - (nu - 1) * 0.6) / nu), bd = (Dp - (nv - 1) * 0.6) / nv, gu = nu > 1 ? (W - nu * bw) / (nu - 1) : 0, wood = pick(['#9c8468', '#7d6a54', '#a89f90']); let last = '';
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let crop = last; while (crop === last) crop = crops[Math.floor(rng() * crops.length)]; last = crop; const x = nu > 1 ? q[0] + i * (bw + gu) : (q[0] + q[2] - bw) / 2, y = q[1] + j * (bd + 0.6); home('raised', [x, y, x + bw, y + bd], { crop, color: wood, h: 0.38 }); }
    }
    function flowersIn(r, w, d, u, v) {
      const formal = est || P.who === 'formal' ? rng() < 0.8 : rng() < 0.15;
      if (formal && Math.min(w, d) >= 3) { // four beds edged in box round a middle, gravel between
        floor(r, 'gravel'); const g = Math.min(w, d) > 6 ? 1.2 : 0.8, m = Math.min(w, d) > 6 ? 1.1 : 0.55; for (const su of [0, 1]) for (const sv of [0, 1]) { const q = [su ? u + g / 2 : r[0] + 0.3, sv ? v + g / 2 : r[1] + 0.3, su ? r[2] - 0.3 : u - g / 2, sv ? r[3] - 0.3 : v - g / 2]; props.push({ t: 'bed', u0: r2(q[0] + 0.25), v0: r2(q[1] + 0.25), u1: r2(q[2] - 0.25), v1: r2(q[3] - 0.25), flowers: [flowers[(su + sv) % 2], flowers[2 + ((su + sv) % 2)]] }); home('boxedge', q, { color: BOX, r: 0.2 }); if (q[2] - q[0] > 1.7) put('bush', (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, { r: 0.42, h: est ? 1.7 : 1.2, shape: 'cone', color: YEW }); }
        home(est ? weighted([['fountain', 3], ['urn', 2], ['sundial', 1]]) : weighted([['urn', 2], ['sundial', 2], ['birdbath', 2]]), [u - m, v - m, u + m, v + m].map((x) => x), { color: flowers[1], r: m });
        return;
      }
      props.push({ t: 'bed', u0: r[0], v0: r[1], u1: r[2], v1: r[3], flowers }); const long = w >= d; for (let i = 0, n = Math.floor(w * d * 0.5); i < n; i++) { const x = r[0] + 0.6 + rng() * (w - 1.2), y = r[1] + 0.6 + rng() * (d - 1.2); if (Math.abs(long ? x - u : y - v) < 0.5) continue; const t = rng(); if (t < 0.45) put('azalea', x, y, { r: r2(0.35 + rng() * 0.2), h: r2(0.6 + rng() * 0.4), color: shrub, bloom: t < 0.2 ? bloom : pick(ROSE) }); else if (t < 0.7) home('tuft', [x - 0.3, y - 0.3, x + 0.3, y + 0.3], { h: r2(0.6 + rng() * 0.5), color: '#8a9a5c' }); }
      if (Math.min(w, d) > 2.9 && rng() < 0.6) home('birdbath', [u - 0.3, v - 0.3, u + 0.3, v + 0.3], {});
    }

    // ---- what is planted along the edges, the fences and the gates in them ---------------------------------------------
    const poolBy = !!of('pool'), back = Y && Y.fences ? weighted(Y.fences.map(([k, n]) => [k, poolBy && k === 'chain-link' ? 0 : n])) : est ? weighted([['wrought-iron', 3], ['stone-wall', poolBy ? 0 : 2], ['picket', 1]]) : poolBy ? weighted([['privacy', 3], ['picket', 1]]) : weighted([['picket', 4], ['privacy', 3], ['split-rail', 1.5]]), STYLE = { 'picket fence': 'picket', 'low hedge': 'hedge-low', 'stone wall': 'stone-wall', 'iron fence': 'wrought-iron', 'tall hedge': 'hedge-tall', fence: back };
    const hedgeGate = est ? 'wrought-iron' : pick(['picket', 'privacy']), arch = rng(), vineBloom = pick(ROSE);
    const mix = weighted([['hydrangea', 4], ['mixed', 4], ['box', est || P.who === 'formal' ? 5 : 1]]);
    for (const e of P.edges) {
      const [a, c] = [e.a, e.b], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], at = (s, o = 0) => [a[0] + t[0] * s - t[1] * o, a[1] + t[1] * s + t[0] * o], strip = (w2, more) => props.push(Object.assign({ t: 'home', k: 'strip', a, b: c, w: r2(w2) }, more));
      if (STYLE[e.kind]) { fences.push([world(a[0], a[1]), world(c[0], c[1])].map((p) => p.map(r2))); fenceStyles.push(STYLE[e.kind]); } else if (e.kind === 'gate') { // (it swings into the yard; off a pool's deck, outward)
        const own = e.in === 'court fence' ? { deck: e.deck, terraced: true, top: (of('tennis') || {}).top } : null, style = own ? 'court' : e.in === 'pool fence' ? 'wrought-iron' : e.in === 'low hedge' ? (est ? 'wrought-iron' : 'picket') : e.in === 'tall hedge' ? hedgeGate : STYLE[e.in] || back, m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], o = e.deck ? mid(e.deck) : [m[0], m[1] + 1], side = (o[0] - m[0]) * -t[1] + (o[1] - m[1]) * t[0]; props.push({ t: 'home', k: 'gate', a, b: c, style, swing: (side < 0 ? -1 : 1) * (e.deck ? -1 : 1), car: !!e.car, arch: !e.car && !e.deck && l < 1.7 && (e.in === 'tall hedge' ? arch < 0.6 : e.in === 'picket fence' && arch < 0.35) ? { color: timber, vine: rng() < 0.6 ? vineBloom : null } : null, ...(e.deck ? { deck: e.deck, terraced: !!(of('pool') || {}).terraced, top: (of('pool') || {}).top } : {}), ...(own || {}) });
      } else if (e.kind === 'court fence') props.push({ t: 'home', k: 'courtfence', a, b: c, deck: e.deck, top: (of('tennis') || {}).top }); else if (e.kind === 'pool fence') props.push({ t: 'home', k: 'railing', a, b: c, deck: e.deck, terraced: !!(of('pool') || {}).terraced, top: (of('pool') || {}).top }); else if (e.kind === 'screen') props.push({ t: 'home', k: 'screen', a, b: c, color: timber });
      else if (e.kind === 'foundation planting') { // shrubs under the windows, low ones and high by turns, one kind to a house
        strip(e.w, {}); const step = mix === 'box' ? 0.72 : 0.98, n = Math.max(1, Math.floor(l / step)); for (let i = 0; i < n; i++) { const q = at(((i + 0.5) * l) / n), end = (i === 0 || i === n - 1) && l > 3; if (end && mix !== 'hydrangea') put('bush', q[0], q[1], { r: 0.4, h: 1.35, shape: 'cone', color: YEW }); else if (mix === 'box') put('bush', q[0], q[1], { r: 0.36, h: 0.62, shape: 'round', color: BOX }); else if (mix === 'hydrangea' || i % 3 === 1) put('azalea', q[0], q[1], { r: 0.46, h: 0.85, color: shrub, bloom }); else put('bush', q[0], q[1], { r: r2(0.38 + rng() * 0.08), h: r2(0.6 + rng() * 0.25), shape: 'round', color: i % 2 ? shrub : BOX }); }
      } else if (e.kind === 'patio border') { strip(e.w, {}); for (let s = 0.3; s < l - 0.15; s += 0.5) { const q = at(s); put('azalea', q[0], q[1], { r: 0.26, h: 0.45, color: '#6d7f62', bloom: LAVENDER, fine: true }); }
      } else if (e.kind === 'border') { // shrubs along the line, flowers before them
        strip(e.w, { flowers: [pick(flowers), pick(flowers), '#f5f2ea'] }); for (let s = 0.6; s < l - 0.4; s += 1.25) { const q = at(s + (rng() - 0.5) * 0.3), x = rng(); if (x < 0.4) put('azalea', q[0], q[1], { r: 0.5, h: 0.95, color: shrub, bloom: x < 0.2 ? bloom : pick(ROSE) }); else if (x < 0.75) put('bush', q[0], q[1], { r: r2(0.42 + rng() * 0.14), h: r2(0.8 + rng() * 0.5), shape: 'round', color: pick(SHRUBS) }); else home('tuft', [q[0] - 0.3, q[1] - 0.3, q[0] + 0.3, q[1] + 0.3], { h: 0.9, color: '#9aa05c' }); }
      }
    }
    // (the top of the shore: beach roses in clumps, beach grass between them)
    const put2 = []; for (const [u0, v0] of P.shoreline || []) { const u = u0 + 0.25 + (rng() - 0.5) * 0.4, v = v0 + 0.25 + (rng() - 0.5) * 0.4, n = Math.sin(u * 0.55 + b.seed) + Math.sin(v * 0.6 + b.seed * 0.7), rose = n > 0.35; if (put2.some((q) => Math.hypot(q[0] - u, q[1] - v) < (rose ? 0.85 : 0.75))) continue; put2.push([u, v]); if (rose) put('azalea', u, v, { r: r2(0.45 + rng() * 0.2), h: r2(0.6 + rng() * 0.35), color: '#4f7a3c', bloom: '#d8487a' }); else home('tuft', [u - 0.35, v - 0.35, u + 0.35, v + 0.35], { h: r2(0.55 + rng() * 0.3), color: '#a3a668' }); }
    return { props, fences, fenceStyles };
  };
})();
