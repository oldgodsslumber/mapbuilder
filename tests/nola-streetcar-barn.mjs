// New Orleans' streetcar barn (NEW_ORLEANS_PACKS_PLAN.md signature transport, a lot type in
// industrial medium): a long one-storey brick shed, its narrow end to the street, a row of tall
// arched car doors across that front (type.carBarn, feature 'car-bays', view3d); an older map with
// the pack gets the type.
import { boot } from './harness.mjs';
const t = await boot('nola-streetcar-barn');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('nola-streetcar-barn');
  w.meta.baseBiome = 'nola-shotgun';
  MB.doc.load(w);
  // only the barn fills the pack's industrial medium here, so the test does not hang on the dice
  const isIt = (f) => f.biome === 'nola-shotgun' && f.use === 'industrial' && f.density === 'medium';
  MB.doc.transact('types', () => {
    for (const ty of MB.doc.list('styleLibrary.buildingTypes')) if (ty.id !== 'nsg-streetcar-barn' && (ty.fills || []).some(isIt)) MB.doc.update('styleLibrary.buildingTypes', ty.id, { fills: ty.fills.filter((f) => !isIt(f)) });
  });
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'collector-road'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'medium', { biome: 'nola-shotgun' }); });
});
await sleep(3500);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved && b.buildingType === 'nsg-streetcar-barn');
  const one = bs.map((b) => {
    const r = b.resolved, fp = r.footprint, lot = MB.doc.get('lots', b.lot), f = lot.front;
    const fl = Math.hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]), ux = (f[1][0] - f[0][0]) / fl, uy = (f[1][1] - f[0][1]) / fl;
    const us = fp.map((p) => p[0] * ux + p[1] * uy), vs = fp.map((p) => -p[0] * uy + p[1] * ux);
    return { bays: r.features.includes('car-bays'), floors: r.floors, wall: r.wallMaterial, wide: Math.round(Math.max(...us) - Math.min(...us)), deep: Math.round(Math.max(...vs) - Math.min(...vs)), c: MB.poly.centroid(fp), fm: [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2] };
  });
  return { n: bs.length, one };
});
console.log(JSON.stringify(got));
check('streetcar barns come up in the pack\'s industrial medium', got.n >= 2, got.n);
const bad = got.one.filter((x) => !(x.bays && x.floors === 1 && x.wall === 'brick' && x.deep > x.wide * 1.3));
check('each a long brick shed, one storey, narrow end to the street, with car doors', bad.length === 0, bad);
await W(() => MB.view3d.setMode('full'));
await settle();
const cb = await W(() => MB.view3d.carBays || 0);
check('the car doors are drawn, three or more a barn', cb >= got.n * 3, [cb, got.n]);
if (got.one[0]) {
  const b = got.one[0], dx = b.fm[0] - b.c[0], dy = b.fm[1] - b.c[1], d = Math.hypot(dx, dy) || 1;
  const yaw = (Math.atan2(dx / d, dy / d) * 180) / Math.PI;
  await W(([p, yaw]) => MB.view3d.setCamera({ x: p[0], y: p[1], z: 4, yaw, pitch: -30, dist: 75 }), [b.fm, yaw]);
  await settle();
  await shot('nola-streetcar-barn.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => t.id !== 'nsg-streetcar-barn');
  return MB.doc.migrate(w).styleLibrary.buildingTypes.some((t) => t.id === 'nsg-streetcar-barn' && t.carBarn);
});
check('an older map with the pack gets the streetcar barn', mig, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
