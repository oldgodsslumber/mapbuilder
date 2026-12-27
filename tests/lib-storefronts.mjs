// The storefront check (js/storefront-rules.js has the rules): every type a pack's commercial streets are built of,
// from several seeds, its front measured as the 3D view draws it. checkPack(page, pack) -> { types, rows }, a row
// for each type: how many were made and what each rule found. Used by tests/storefronts.mjs and tools/storefronts.mjs.
export const packsOf = (page) => page.evaluate(() => {
  const out = new Map();
  for (const y of MB.defaults.styleLibrary().buildingTypes) for (const f of y.fills || []) if (f.use === 'commercial' && f.biome) out.set(f.biome, (out.get(f.biome) || 0) + 1);
  return [...out].filter(([k]) => !((MB.defaults.packPlace(k) || {}).country === 'Japan')).map(([k]) => k);
});

export const checkPack = (page, pack, seeds = 5) => page.evaluate(async ([pack, seeds]) => {
  const B = MB.buildings, D = MB.doc, FR = MB.storefrontRules;
  MB.roomBake.enabled = false; await MB.interiorsLive.load(); await MB.view3d.cookbookReady();
  const w = D.newWorld('fronts ' + pack); w.meta.baseBiome = pack; D.load(w);
  const Z = ['low', 'medium', 'high'];
  D.transact('map', () => Z.forEach((z, i) => MB.roads.addRoad({ kind: 'free', x: -170, y: -i * 200 }, { kind: 'free', x: 170, y: -i * 200 }, null, i > 1 ? 'avenue' : 'residential-street')));
  D.transact('zones', () => { for (const s of D.list('roads.segments')) { const i = Math.round(-MB.roads.geo(s).poly[0][1] / 200); for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'commercial', Z[i], { biome: pack }); } });
  const types = D.list(B.TYPES).filter((y) => (y.fills || []).some((f) => f.biome === pack && f.use === 'commercial')), lots = D.list('lots').filter((l) => l.zone), byZone = new Map();
  const size = (l) => { const xs = l.polygon.map((p) => p[0]), ys = l.polygon.map((p) => p[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
  const rows = [];
  for (const y of types) {
    const row = { type: y.id, made: 0, bad: {}, eg: {} };
    rows.push(row);
    // the buildings the streets made of it, then, for a type they made too few of, others on lots it fits
    let list = D.list('buildings').filter((b) => b.buildingType === y.id).slice(0, seeds);
    if (list.length < seeds) {
      const [nw, nd] = y.minLot || [Math.max(6, (y.minWidth || 6) + 1), Math.max(10, (y.minDepth || 8) + 4)];
      const fit = lots.map((l) => ({ l, s: size(l) })).sort((a, b) => Math.abs(a.s[0] - nw * 1.15) - Math.abs(b.s[0] - nw * 1.15));
      let want = seeds - list.length;
      for (const { l, s } of fit) {
        if (want <= 0) break;
        // (a lot of its own size, laid over a zoned one's front: how wide and deep it asks for)
        const lot = Object.assign({}, l), b = { id: 'front-' + y.id + want, lot: l.id, buildingType: y.id, seed: (want * 7919 + 13 * row.type.length * 31) % 1000000, overrides: {}, locked: [], designId: null };
        const base = D.get('lots', l.id), ps = base.polygon, f = base.frontage;
        if (s[0] < nw || s[1] < nd) { const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), road = -Math.round(-((y0 + y1) / 2) / 200) * 200, up = (y0 + y1) / 2 > road, W = Math.max(nw * 1.1, x1 - x0), Dp = Math.max(nd * 1.1, y1 - y0); lot.polygon = ps.map((p) => [p[0] > cx ? cx + W / 2 : cx - W / 2, up ? (p[1] > (y0 + y1) / 2 ? y0 + Dp : y0) : (p[1] < (y0 + y1) / 2 ? y1 - Dp : y1)]); base.polygon = lot.polygon; }
        try { b.resolved = B.resolve(b); if (b.resolved && b.resolved.footprint && b.resolved.footprint.length > 2) { const iv = B.rollInterior(b); if (iv) b.interior = iv; list.push(b); want--; } } catch (e) { row.err = String(e).slice(0, 160); }
        base.polygon = ps;
      }
    }
    for (const b of list) {
      row.made++;
      let got; try { got = FR.check(b); } catch (e) { got = [{ rule: 'error', why: String(e.stack || e).slice(0, 300) }]; }
      for (const v of got) { row.bad[v.rule] = (row.bad[v.rule] || 0) + 1; row.eg[v.rule] = v.why; }
    }
    if (!row.made) { row.bad.made = 1; row.eg.made = 'none could be built'; }
  }
  return { pack, rows };
}, [pack, seeds]);
