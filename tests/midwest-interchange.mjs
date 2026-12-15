// The Midwest's signature transport (SUBURBAN_MIDWEST_PLAN.md): a diamond interchange made at a
// road crossing a highway (levels.js makeDiamond): the road lifted over, four one-way ramps, an
// off-ramp and an on-ramp each side, each joining the carriageway on its own side going its way
// (traffic on the right); not offered where two ordinary roads cross.
import { boot } from './harness.mjs';
const t = await boot('midwest-interchange');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const got = await W(() => {
  const w = MB.doc.newWorld('midwest-interchange');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.terrain.ensure();
  const R = MB.roads, Lv = MB.levels;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -650, y: 0 }, { kind: 'free', x: 650, y: 0 }, null, 'highway');
    R.addRoad({ kind: 'free', x: 0, y: -400 }, { kind: 'free', x: 0, y: 400 }, null, 'collector-road');
    // two ordinary roads crossing, for the negative case
    R.addRoad({ kind: 'free', x: 900, y: -200 }, { kind: 'free', x: 900, y: 200 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: 700, y: 50 }, { kind: 'free', x: 1100, y: 50 }, null, 'residential-street');
  });
  const mid = R.hitNode(0, 0, 1), plain = R.hitNode(900, 50, 1);
  const offered = { mid: !!(mid && Lv.diamondPairs(mid.id)), plain: !!(plain && Lv.diamondPairs(plain.id)) };
  const ids = mid ? Lv.makeDiamond(mid.id) : null;
  const ramps = MB.doc.list('roads.segments').filter((s) => R.type(s).ramp);
  // each ramp: at its highway end, which side the merge shifts it to, and which side of the
  // highway the ramp lies on: the same side; and which way it runs
  const sides = ramps.map((s) => {
    const g = R.geo(s), m0 = R.mergeAt(s, 0, MB.roads.baseGeo(s).poly), m1 = R.mergeAt(s, 1, MB.roads.baseGeo(s).poly), m = m0 || m1;
    const c = MB.geom.polyAt(g.poly, g.cum, g.len / 2);
    return { off: !!m0, on: !!m1, same: m ? Math.sign(m.oy) === Math.sign(c.y) : false };
  });
  const over = R.hitNode(0, 0, 1);
  const levels = MB.doc.list('roads.nodes').filter((n) => Math.hypot(n.x, n.y) < 1).map((n) => Lv.of(n)).sort();
  return { offered, ids: ids ? ids.length : 0, ramps: ramps.length, off: sides.filter((x) => x.off).length, on: sides.filter((x) => x.on).length, same: sides.every((x) => x.same), levels };
});
console.log(JSON.stringify(got));
check('a diamond is offered where a road crosses the highway, not where two streets cross', got.offered.mid && !got.offered.plain, got.offered);
check('the road goes over the highway on its own node', got.levels.length === 2 && got.levels[0] === 0 && got.levels[1] >= 6, got.levels);
check('four ramps: two off, two on', got.ramps === 4 && got.off === 2 && got.on === 2, got);
check('each ramp joins the carriageway on its own side', got.same, got);
await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setCamera({ x: 0, y: 0, z: 0, yaw: 210, pitch: -42, dist: 330 }));
await settle();
await shot('midwest-interchange.png');
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
