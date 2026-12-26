/* What stands in each piece of a boatyard's or a garage's yard: worksYard['<outdoor kind>'](area, S) => [{ spec, x, y, a }]
 * area: { w, d, spaces }, its face at y = d, toward the drive; x and y the piece's middle in meters from the area's
 * back left corner, a its turn in radians (PI: its front to the drive). S: { rnd, roll(family, look, fix) }, seeded.
 * Boats, trailers and cars are not here: the ground they stand on is left clear. The areas: js/works-rules.js.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), F = () => MB.furnish, PI = Math.PI, r3 = (v) => Math.round(v * 1000) / 1000;
  // a rolled piece cut to w x d (and h) as near as its family makes it
  const cut = (spec, dims) => { const def = F().families[spec.family], s = Object.assign({}, spec); for (const k in dims) { const r = typeof def.dims[k] === 'function' ? def.dims[k](s) : def.dims[k]; s[k] = r3(Math.max(r[0], Math.min(r[1], dims[k]))); } return s; };
  const LOOKS = { yardroof: ['gable', 'slope', 'timber', 'arch'], yardgear: ['timber', 'steel', 'pipe', 'bare'], yardpile: ['crib', 'rows', 'bunk', 'pallet'], storerack: ['timber', 'steel', 'pipe', 'arms'], hullstand: ['tripod', 'post', 'shores', 'cradle'] };
  const one = (S, family, kind, dims, look) => cut(S.roll(family, look || LOOKS[family][Math.floor(S.rnd() * 4)], kind ? { kind: [kind] } : null), dims);
  const all = (kind, gap = 0.1) => (area, S, family) => [{ spec: one(S, family || 'yardgear', kind, { w: area.w - gap, d: area.d - gap }), x: r3(area.w / 2), y: r3(area.d / 2), a: PI }];
  // under a roof on posts: its bays, and what stands in each, in rows from the back
  const stacks = (kind, area, S) => {
    const roof = one(S, 'yardroof', kind, { w: area.w, d: area.d }), out = [{ spec: roof, x: r3(area.w / 2), y: r3(area.d / 2), a: PI }];
    const nb = Math.max(1, Math.round(roof.w / 3.2)), bay = (roof.w - 0.38) / nb, deep = roof.d > 4.2, rows = deep ? [roof.d * 0.27, roof.d * 0.73] : [roof.d / 2]; let last = '';
    for (const y of rows) for (let i = 0; i < nb; i++) { const d = Math.min(1.05, (deep ? roof.d / 2 : roof.d) - 0.6), pool = ['rows', 'bunk', 'pallet', 'crib'].filter((l) => l !== last), look = pool[Math.floor(S.rnd() * pool.length)]; last = look; const n = !deep && roof.d > 3.1 ? 2 : 1, sp = one(S, 'yardpile', 'planks', { w: bay - 0.4, d }, look); for (let j = 0; j < n; j++) out.push({ spec: j ? one(S, 'yardpile', 'planks', { w: bay - 0.4, d }, look) : sp, x: r3(0.19 + (i + 0.5) * bay), y: r3(n > 1 ? roof.d / 2 + (j ? 0.62 : -0.62) : y), a: PI }); }
    return out;
  };
  const Y = {
    'wash pad': (a, S) => all('pad', 0)(a, S),
    'mast rack': (a, S) => all('masts', 0.06)(a, S),
    'log pile': (a, S) => all('logs', 0.3)(a, S),
    'waste oil': (a, S) => all('tanks', 0.06)(a, S),
    'hull shed': (a, S) => all('hullshed', 0)(a, S, 'yardroof'),
    'covered bay': (a, S) => all('canopy', 0)(a, S, 'yardroof'),
    'timber shed': (a, S) => stacks('shed', a, S),
    'timber lean-to': (a, S) => stacks('leanto', a, S),
    // stands, blocking and an empty cradle: a row along the back, the cradle (or another row) before it
    'cradles and stands': (a, S) => {
      const out = [], row = (y, first) => { const n = Math.max(2, Math.round(a.w / 2.1)), p = a.w / n; let last = ''; for (let i = 0; i < n; i++) { const kind = (i + first) % 2 ? 'blocking' : 'stands', pool = LOOKS.yardpile.filter((l) => l !== last), look = pool[Math.floor(S.rnd() * pool.length)]; last = look; out.push({ spec: one(S, 'yardpile', kind, { w: p - 0.25, d: 0.9 }, look), x: r3((i + 0.5) * p), y, a: PI }); } };
      row(0.55, 0); if (a.d >= 4.4 && a.w >= 4.4) { const c = one(S, 'hullstand', null, { w: 2.3, d: a.w - 0.2 }, 'cradle'); out.push({ spec: c, x: r3(a.w / 2), y: r3(a.d - 1.3), a: PI / 2 }); } else if (a.d >= 3.1) row(r3(a.d - 0.6), 1); return out;
    },
    'tire cage': (a, S) => {
      const cage = one(S, 'yardroof', 'cage', { w: a.w, d: a.d }), out = [{ spec: cage, x: r3(a.w / 2), y: r3(a.d / 2), a: PI }], look = LOOKS.storerack[Math.floor(S.rnd() * 4)], len = a.w - 0.7, n = Math.max(1, Math.ceil(len / 2.6)), p = len / n; for (let i = 0; i < n; i++) out.push({ spec: one(S, 'storerack', 'tires', { w: Math.max(1.5, p - 0.05), d: 0.6 }, look), x: r3(0.35 + (i + 0.5) * p), y: 0.62, a: PI });
      const side = a.d - 1.75; if (side >= 1.5) for (const x of a.w > 3.4 ? [0.62, a.w - 0.62] : [0.62]) out.push({ spec: one(S, 'storerack', 'tires', { w: side - 0.05, d: 0.6 }, look), x: r3(x), y: r3(1.2 + side / 2), a: x < 1 ? PI / 2 : -PI / 2 }); return out;
    },
  };
  MB.worksYard = Object.assign(MB.worksYard || {}, Y);
})(typeof window !== 'undefined' ? window : globalThis);
