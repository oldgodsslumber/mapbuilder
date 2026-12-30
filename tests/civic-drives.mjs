// Nothing on the street stands in the drive of a hospital, a station, a town hall, a school or the Navy base (js/furniture.js
// allCuts): no tree, lamp or pole, on three kinds of street and lots of several sizes; and nothing clear of a drive moves
// but a lamp put back up beside it, or the one across the street that keeps pace with it.
import { boot } from './harness.mjs';
const t = await boot('civic-drives'), { page, open, check } = t; page.setDefaultTimeout(0); await open();
const R = await page.evaluate(() => {
  const D = MB.doc, F = MB.furniture, R = MB.roads, cut = F.cutsOn, out = {};
  const put = (d, road, w, dp, dx, old) => {
    D.load(D.newWorld('c')); F.cutsOn = old ? (id) => cut(id).filter((q) => !q.r) : cut; D.transact('road', () => R.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, road)); const seg = D.list(R.SEGS)[0], y = R.dims(seg).total / 2 + 0.3; let b;
    D.transact('put', () => { const q = [[w / 2 + dx, y], [w / 2 + dx, y + dp], [-w / 2 + dx, y + dp], [-w / 2 + dx, y]], lot = { id: D.uid('l', 'lots'), polygon: q, front: [q[0], q[3]], manual: true }; D.add('lots', lot); b = MB.buildings.create(D.get('lots', lot.id), d.buildingType, true, d.id); }); b = b && D.get('buildings', b.id); if (!b || b.flag || !b.resolved.shore) return null;
    const c = cut(seg.id).filter((q) => q.r), g = R.geo(seg); return { drives: c.length, l: [...MB.treegen.forSeg(seg).map((q) => ['tree', q]), ...F.polesOn(seg).map((q) => ['pole', q])].map(([k, q]) => { const s = R.stationAt(g, q.x, q.y); return { k, at: k + q.x.toFixed(2) + ',' + q.y.toFixed(2), in: c.some((e) => e.side === s.side && Math.abs(e.s - s.s) < e.r - 0.05) }; }) };
  };
  D.load(D.newWorld('c')); const all = D.list('designs').filter((d) => /^civic/.test(d.buildingType));
  for (const d of all) for (const road of ['residential', 'avenue', 'boulevard']) for (const [w, dp] of [[60, 45], [114, 88], [260, 220]]) for (const dx of [0, 7]) {
    const a = put(d, road, w, dp, dx, true), b = a && put(d, road, w, dp, dx, false); if (!b) continue; const e = (out[d.id] = out[d.id] || { put: 0, drives: 0, stood: 0, left: 0, trees: 0 }), now = new Set(b.l.map((q) => q.at)); e.put++; e.drives += b.drives; e.stood += a.l.filter((q) => q.in).length; e.left += b.l.filter((q) => q.in).length; e.trees += a.l.filter((q) => q.k === 'tree' && !q.in && !now.has(q.at)).length;
  }
  F.cutsOn = cut; return out;
});
for (const [k, e] of Object.entries(R)) console.log(k, JSON.stringify(e));
const L = Object.values(R); check('several kinds of place have drives, and things stood in them', L.filter((e) => e.stood).length >= 6, L.length); check('nothing stands in a drive', !L.some((e) => e.left), R); check('no tree clear of a drive is gone (one at its very edge at most)', L.reduce((s, e) => s + e.trees, 0) <= 1, R);
await t.done();
