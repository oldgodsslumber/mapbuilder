// Shared clash audit: measures what is drawn, not where it is anchored. A yard tree's crown (at the
// width the 3D view draws it, MB.view3d.crownRadius) stays over its own lot and off the walls; a
// garden prop's centre and radius sit inside the lot and outside the house. Run it on any map with
// houses built.
//   const a = await clashAudit(page, '^tkr-');   // optional RegExp source over building types
//   check('no tree crown crosses a fence or a wall, no garden prop sits in a house', clashOk(a), a);
export async function clashAudit(page, typeRe) {
  return page.evaluate((src) => {
    const D = MB.doc, G = MB.geom, B = MB.buildings, re = src ? new RegExp(src) : null;
    const out = { trees: 0, props: 0, crownOverLot: [], crownInWall: [], propOutLot: [], propInHouse: [] };
    const ring = (p) => [...p, p[0]];
    for (const b of D.list('buildings')) {
      const r = b.resolved, lot = b.lot && D.get('lots', b.lot);
      if (!r || !lot || !lot.polygon || (re && !re.test(b.buildingType))) continue;
      if (MB.furniture.pad && MB.furniture.pad(b)) continue; // a business's street trees may lean over the sidewalk
      const lr = ring(lot.polygon), fr = r.footprint.length > 2 ? ring(r.footprint) : null;
      for (const t of MB.treegen.forBuilding(b)) {
        if (t.src.source !== 'lot' || t.src.index >= 1000) continue; // (not a farm crop or a centre's islands)
        if (MB.furniture.yard && B.FARMS.includes(B.character(B.type(b.buildingType)))) break;
        out.trees++;
        const cr = MB.view3d.crownRadius(t), dl = G.nearestOnPoly(lr, t.x, t.y).d, dw = fr ? G.nearestOnPoly(fr, t.x, t.y).d : Infinity;
        if (cr > dl + 0.05) out.crownOverLot.push(`${b.buildingType} ${t.species} r${cr.toFixed(2)} lot ${dl.toFixed(2)}`);
        if (cr * 0.8 > dw + 0.05) out.crownInWall.push(`${b.buildingType} ${t.species} r${cr.toFixed(2)} wall ${dw.toFixed(2)}`);
      }
      const g = MB.garden && MB.garden.applies(b) ? MB.garden.of(b) : null;
      if (g) for (const p of g.props) {
        if (p.u == null || p.v == null || p.t === 'patio' || p.porch != null) continue;
        out.props++;
        const [x, y] = g.world(p.u, p.v), rad = p.t === 'potstand' ? (p.w || 0.6) / 2 : p.r || 0.2;
        if (!G.pointInPoly(lot.polygon, x, y) || G.nearestOnPoly(lr, x, y).d < rad * 0.5 - 0.05) out.propOutLot.push(`${b.buildingType} ${p.t}`);
        if (G.pointInPoly(r.footprint, x, y) || (fr && G.nearestOnPoly(fr, x, y).d < rad * 0.5 - 0.05)) out.propInHouse.push(`${b.buildingType} ${p.t}`);
      }
    }
    for (const k of ['crownOverLot', 'crownInWall', 'propOutLot', 'propInHouse']) { out[k + 'N'] = out[k].length; out[k] = out[k].slice(0, 8); }
    return out;
  }, typeRe ? String(typeRe) : null);
}
export const clashOk = (a) => !a.crownOverLotN && !a.crownInWallN && !a.propOutLotN && !a.propInHouseN;
