/* What stands outdoors at a factory, a utility, a depot or a dock as furniture (js/furnish-*.js), as the yards of the
 * trades have it (js/trade-yard.js): whole near the camera, plain far off, drawn by js/works-live.js.
 *   outPieces.REAL[t]       js/factory-3d.js props of kind t that are furniture: (o, b) => ({ family, fix, w?, d?, h? }) or null (drawn the
 *                           old way); o: the prop, { t, h, look, color, fill, w (across), len (back to front), seed }. Name a
 *                           family here only once its file is in the catalog: nothing else has to change
 *   outPieces.takes(o)      is this prop one of them?
 *   outPieces.pieces(b)     [{ spec, u, v, a, kind }], as tradeYard.pieces
 *   outPieces.has(b), outPieces.reach(b)   has it any; from how far they are seen (a gas holder further than a rack)
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), OP = (MB.outPieces = {}), r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000, F = () => MB.furnish;
  const FAM = (p) => !!p && p.family === 'factory', at = (l, i) => l[(((i | 0) % l.length) + l.length) % l.length];
  // one make to a kind at a place: the same for all of its pieces (n: how many there are to pick from)
  OP.same = (b, key, n) => MB.buildings.hash(`${b.seed}|out|${key}`) % n;
  const BIN = { coal: 'coal', coke: 'coke', sand: 'sand', gravel: 'gravel' };
  OP.REAL = {
    heapbin: (o, b) => ({ family: 'tradebin', fix: { look: [at(['lego', 'poured', 'timber', 'jersey'], OP.same(b, 'heapbin', 4))], fill: [BIN[o.fill] || 'coal'], side: ['both'] } }),
    // (a skip where the room is short, a roll-off container where it is long; ash goes out in closed ones, standing empty)
    skip: (o, b) => { const long = o.len >= 3.9 && o.w >= 2, f = ['scrap', 'wood', 'paper', 'chips', 'trash', 'foam'].includes(o.fill) ? o.fill : 'empty'; return { family: 'skipbin', fix: { look: [long ? 'rolloff' : 'skip'], fill: [f], hue: [at(['yellow', 'green', 'blue', 'red', 'gray'], OP.same(b, 'skip', 5) + (o.seed % 4 ? 0 : 2))] } }; },
    silo: (o, b) => { const w = Math.min(o.w, o.len); return { family: 'cementsilo', w, d: w, fix: { look: [at(['legs', 'ground', 'square', 'ribbed'], o.look)], hue: [at(['white', 'cream', 'gray', 'blue', 'green'], OP.same(b, 'silo', 5))], band: [at(['blue', 'red', 'green', 'orange'], OP.same(b, 'band', 4))] } }; },
    firewood: (o, b) => ({ family: 'woodstack', fix: { look: [at(['posts', 'crates', 'round', 'heap'], o.look)], tree: [at(F() ? F().families.woodstack.slots.tree : ['pine'], OP.same(b, 'wood', 12))] } }),
    emptypallets: (o, b) => ({ family: 'palletstack', fix: { look: [at(['neat', 'skewed', 'neat', 'leaning', 'painted'], o.seed)], wear: [at(['fair', 'worn', 'gray'], OP.same(b, 'pallets', 3))] } }),
  };
  OP.takes = (o) => !!OP.REAL[o.t];
  const raw = (b) => { const p = MB.industryPlan && MB.industryPlan.of(b); return FAM(p) && MB.factory3d ? MB.factory3d.all(b, p) : []; };
  // cut to the room it has; a family that cannot be made that small is told in OP.lost
  const cut = (spec, want) => { const def = F().families[spec.family], s = Object.assign({}, spec); for (const k in want) { const d = def.dims[k], r = typeof d === 'function' ? d(s) : d; s[k] = r3(Math.max(r[0], Math.min(r[1], want[k]))); } return s; };
  OP.pieces = (b) => {
    if (!F()) return []; const p = MB.industryPlan.of(b), out = [];
    raw(b).forEach((o, i) => {
      if (!OP.takes(o)) return; const q = OP.REAL[o.t](o, b); if (!q) return; const s = cut(F().roll(q.family, MB.buildings.hash(`${b.seed}|out|${i}|${o.t}`), q.fix), { w: q.w || o.w, d: q.d || o.len, h: q.h || o.h });
      if (s.w > o.w + 0.06 || s.d > o.len + 0.06) { (OP.lost = OP.lost || []).push([o.t, q.family, o.w, o.len, s.w, s.d]); return; }
      out.push({ spec: s, u: o.u, v: o.v, a: Math.atan2(o.nose[0], -o.nose[1]), kind: (p.lot[o.plot] || {}).label || o.t });
    });
    return out;
  };
  OP.has = (b) => raw(b).some(OP.takes);
  OP.reach = (b) => { const h = Math.max(0, ...raw(b).filter(OP.takes).map((o) => o.h)); return r2(Math.max(380, Math.min(1600, h * 130))); };
})(typeof window !== 'undefined' ? window : globalThis);
