// One building edit redoes only what it can reach: its own lot's dressing, the works yards next
// door (a shared fence), and the street trees on the road it fronts, not every yard and every
// street tree on the map. Editing one house's floors on a big zoned grid (half of it works
// yards): what is worked out again per edit, and the time the 3D view takes to catch up; then
// the street trees and yards must match a cold recount exactly.
import { boot } from './harness.mjs';
const t = await boot('building-edit-cost');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('building edit');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const at = new Map(), S = 150, NX = 14, NY = 8;
  const snap = (x, y) => (at.has(x + ',' + y) ? { kind: 'node', id: at.get(x + ',' + y) } : { kind: 'free', x, y });
  const road = (x0, y0, x1, y1) => {
    MB.roads.addRoad(snap(x0, y0), snap(x1, y1), null, 'residential-street');
    for (const n of MB.doc.list('roads.nodes')) for (const [x, y] of [[x0, y0], [x1, y1]]) if (Math.hypot(n.x - x, n.y - y) < 0.01) at.set(x + ',' + y, n.id);
  };
  MB.doc.transact('map', () => {
    for (let j = 0; j <= NY; j++) for (let i = 0; i < NX; i++) road(-1050 + i * S, -600 + j * S, -1050 + (i + 1) * S, -600 + j * S);
    for (let i = 0; i <= NX; i++) for (let j = 0; j < NY; j++) road(-1050 + i * S, -600 + j * S, -1050 + i * S, -600 + (j + 1) * S);
  });
  // houses west of x = 0, works yards east of it
  MB.doc.transact('zones', () => {
    for (const seg of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(seg), mx = (g.bbox[0] + g.bbox[2]) / 2;
      for (const side of [1, -1]) {
        if (mx < 0) MB.zones.setZone(seg.id, side, 'residential', 'low', { biome: 'suburban-midwest' });
        else MB.zones.setZone(seg.id, side, 'industrial', 'low', { biome: 'suburban-midwest' });
      }
    }
  });
  MB.view3d.setMode('full');
  MB.view3d.lookAt(0, 0, 900, 20, -45);
});
for (let i = 0; i < 150; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await sleep(500);
const base = await W(() => ({
  buildings: MB.doc.list('buildings').length,
  yards: MB.doc.list('buildings').filter((b) => MB.furniture.isYard(b)).length,
  segs: MB.doc.list('roads.segments').length,
}));
console.log('built', JSON.stringify(base));

// edit a house near the middle, then a works building, four times each
const steps = await W(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const F = MB.furniture, TG = MB.treegen, out = [];
  const pick = (yard) => {
    let best = null, bd = Infinity;
    for (const b of MB.doc.list('buildings')) {
      if (MB.furniture.isYard(b) !== yard || !b.resolved) continue;
      const p = b.resolved.footprint[0], d = Math.hypot(p[0] - (yard ? 150 : -150), p[1]);
      if (d < bd) (bd = d), (best = b);
    }
    return best.id;
  };
  for (const id of [pick(false), pick(true)]) {
    for (let k = 0; k < 4; k++) {
      const b = MB.doc.get('buildings', id);
      const s0 = Object.assign({}, F.stats), t0s = Object.assign({}, TG.stats);
      const t0 = performance.now();
      MB.doc.transact('floors', () => MB.doc.update('buildings', id, { floors: ((b.floors || 1) % 3) + 1 }));
      let ms = performance.now() - t0;
      for (let i = 0; i < 400 && MB.view3d.pending(); i++) {
        const t1 = performance.now();
        MB.view3d.sync();
        ms += performance.now() - t1;
        await sleep(0);
      }
      out.push({
        yard: MB.furniture.isYard(b), ms: Math.round(ms),
        yards: (F.stats.yards || 0) - (s0.yards || 0),
        streets: (TG.stats.streets || 0) - (t0s.streets || 0),
      });
    }
  }
  return out;
});
console.log('steps', JSON.stringify(steps));
const avg = (list, k) => list.reduce((a, s) => a + s[k], 0) / list.length;
const house = steps.filter((s) => !s.yard), works = steps.filter((s) => s.yard);
console.log('house edit: ms', avg(house, 'ms').toFixed(0), 'yards', avg(house, 'yards').toFixed(1), 'street runs', avg(house, 'streets').toFixed(1));
console.log('works edit: ms', avg(works, 'ms').toFixed(0), 'yards', avg(works, 'yards').toFixed(1), 'street runs', avg(works, 'streets').toFixed(1));
check('a house edit lays out no works yard again', avg(house, 'yards') <= 1, avg(house, 'yards'));
check('a works edit lays out only its own yard and its neighbours', avg(works, 'yards') <= 8, avg(works, 'yards'));
check('an edit works out the street trees only on the roads round its lot', avg(house, 'streets') <= 8 && avg(works, 'streets') <= 8, { house: avg(house, 'streets'), works: avg(works, 'streets'), segs: base.segs });

// a house with a driveway taken away, and a works building: the street trees close the gap,
// the yard next door fences the shared side
const gone = await W(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const F = MB.furniture, TG = MB.treegen;
  TG.inBox([-1e5, -1e5, 1e5, 1e5]);
  const s0 = TG.stats.streets;
  const h = MB.doc.list('buildings').find((b) => { const d = F.dress(b); return d && d.drive && d.seg; });
  const w = MB.doc.list('buildings').find((b) => F.isYard(b) && F.yard(b));
  MB.doc.transact('gone', () => { MB.doc.remove('buildings', h.id); MB.doc.remove('buildings', w.id); });
  for (let i = 0; i < 400 && MB.view3d.pending(); i++) { MB.view3d.sync(); await sleep(0); }
  TG.inBox([-1e5, -1e5, 1e5, 1e5]);
  return { streets: TG.stats.streets - s0 };
});
check('taking a driveway away works its street out again', gone.streets >= 1 && gone.streets <= 8, gone);
// cached against cold: every street's trees and every yard the same as worked out from scratch
const same = await W(() => {
  const F = MB.furniture, TG = MB.treegen;
  const trees = () => MB.doc.list('roads.segments').map((s) => TG.forSeg(s).map((t) => t.x.toFixed(2) + ',' + t.y.toFixed(2)).join(' ')).join('|');
  const yards = () => MB.doc.list('buildings').map((b) => JSON.stringify(F.yard(b) && { f: F.yard(b).fences, g: F.yard(b).gate })).join('|');
  const a = { trees: trees(), yards: yards() };
  F.forget(); TG.forget();
  const b = { trees: trees(), yards: yards() };
  return { trees: a.trees === b.trees, yards: a.yards === b.yards };
});
check('street trees and yards still match a cold recount', same.trees && same.yards, same);
await t.done();
