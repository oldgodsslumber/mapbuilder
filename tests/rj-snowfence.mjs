// Snow fences (RURAL_JAPAN_PACKS_PLAN.md, Snow Country; furniture.js snowFencesOn, view3d
// snowFenceGeo): louvred boards on tall posts along the open, windward (north-west) side of a
// country road, 3 m past its edge; none on a zoned side, none near a lot, none where the road runs
// north-west itself; nothing clashes. Shots rj-snowfence-*.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-snowfence');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const setup = await W(() => {
  const w = MB.doc.newWorld('snowfence');
  w.meta.baseBiome = 'rj-snow';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, D = MB.doc;
  D.transact('map', () => {
    R.addRoad({ kind: 'free', x: -300, y: -300 }, { kind: 'free', x: 0, y: 0 }, null, 'jp-street'); // (north-east: the north-west side is windward)
    R.addRoad({ kind: 'free', x: 0, y: 0 }, { kind: 'free', x: 300, y: 300 }, null, 'jp-street'); // (on: zoned both sides)
    R.addRoad({ kind: 'free', x: 400, y: -100 }, { kind: 'free', x: 600, y: -300 }, null, 'jp-street'); // (south-east: runs with the wind)
  });
  const segs = D.list('roads.segments'), town = segs.find((s) => MB.roads.geo(s).poly[0][0] > -1 && MB.roads.geo(s).poly[0][0] < 1 && MB.roads.geo(s).poly[0][1] < 1 && MB.roads.geo(s).poly[0][1] > -1);
  const country = segs.find((s) => Math.abs(MB.roads.geo(s).poly[0][0] + 300) < 1), along = segs.find((s) => Math.abs(MB.roads.geo(s).poly[0][0] - 400) < 1);
  // the country road: houses on its lee side only
  const lee = (() => { const g = MB.roads.geo(country), p = MB.geom.polyAt(g.poly, g.cum, g.len / 2); return -p.ty * -1 + p.tx * 1 > 0 ? -1 : 1; })();
  D.transact('zones', () => {
    for (const side of [1, -1]) MB.zones.setZone(town.id, side, 'residential', 'low', { biome: 'rj-snow' });
    MB.zones.setZone(country.id, lee, 'residential', 'low', { biome: 'rj-snow' });
  });
  return { country: country.id, town: town.id, along: along.id, lee };
});
await sleep(2500);
const f = await W((s) => {
  const F = MB.furniture, D = MB.doc;
  const runs = (id) => F.snowFencesOn(D.get('roads.segments', id));
  const c = runs(s.country), tw = runs(s.town), al = runs(s.along);
  const g = MB.roads.geo(D.get('roads.segments', s.country));
  const sideOf = (p) => { const q = MB.geom.nearestOnPoly(g.poly, p[0], p[1]), a = g.poly[q.i], b = g.poly[q.i + 1]; return Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); };
  const posts = c.flatMap((r) => r.posts);
  const inLot = posts.filter((p) => D.list('lots').some((l) => MB.geom.pointInPoly(l.polygon, p[0], p[1]))).length;
  const sides = [...new Set(posts.map(sideOf))];
  return { country: posts.length, runs: c.length, town: tw.length, along: al.length, inLot, sides, at: c[0] ? c[0].posts[Math.floor(c[0].posts.length / 2)] : null, n: c[0] ? c[0].n : null };
}, setup);
console.log('fences', JSON.stringify(f));
check('snow fences along the open, windward side of the country road', f.country >= 10 && f.sides.length === 1, f);
check('none along the zoned town road, none where the road runs with the wind', f.town === 0 && f.along === 0, f);
check('no fence post in a lot', f.inLot === 0, f);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(11));
await settle();
const a = await clashAudit(page);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
if (f.at) {
  const yaw = (Math.atan2(f.n[0], f.n[1]) * 180) / Math.PI;
  for (const [name, d, off, pitch, up] of [['rj-snowfence', 40, 30, -12, 0], ['rj-snowfence-close', 9, 50, -6, 1.5]]) {
    await W(([x, y, d, yaw, pitch, up]) => { MB.view3d.lookAt(x, y, d, yaw, pitch); MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + up })); }, [f.at[0], f.at[1], d, yaw + off, pitch, up]);
    await settle();
    await shot(name + '.png');
  }
}
await t.done();
