// New Orleans' neutral ground (NEW_ORLEANS_PACKS_PLAN.md): road type 'neutral-ground', two
// carriageways either side of a 14 m grass median with rows of live oaks down it (type.medianTrees);
// a streetcar line laid down the middle runs with its rails set in the turf (view3d grassBed), and
// one on an ordinary avenue stays paved; seg.trackbed overrides; an older map gets the road type.
import { boot } from './harness.mjs';
const t = await boot('nola-neutral-ground');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('nola-neutral-ground');
  w.meta.baseBiome = 'nola-garden';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -180, y: 0 }, { kind: 'free', x: 180, y: 0 }, null, 'neutral-ground');
    R.addRoad({ kind: 'free', x: -180, y: -200 }, { kind: 'free', x: 180, y: -200 }, null, 'avenue');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'low', { biome: 'nola-garden' });
  });
  MB.doc.transact('rail', () => {
    for (const y of [0, -200]) MB.rail.addPath({ kind: 'free', x: -170, y }, { kind: 'free', x: 170, y }, null, { railType: 'light-rail', grade: 'street', line: null });
  });
});
await sleep(3000);
await W(() => MB.view3d.setMode('full'));
await settle();
const got = await W(() => {
  const ng = MB.doc.list('roads.segments').find((s) => s.type === 'neutral-ground' || MB.roads.type(s).id === 'neutral-ground');
  const trees = MB.treegen.forSeg(ng);
  const med = trees.filter((tr) => Math.abs(tr.y) < 7.5).length, walk = trees.filter((tr) => Math.abs(tr.y) > 7.5).length;
  const onTrack = trees.filter((tr) => Math.abs(tr.y) < 3.2).length;
  return { type: MB.roads.type(ng).id, med, walk, onTrack, turf: MB.view3d.transitStats.turf || 0, wires: MB.view3d.transitStats.wires };
});
console.log(JSON.stringify(got));
check('the boulevard has oaks down its neutral ground, clear of the track', got.type === 'neutral-ground' && got.med >= 30 && got.onTrack === 0, got);
check('and street trees on its sidewalks', got.walk >= 20, got.walk);
check('the streetcar down the neutral ground runs in grass, the avenue\'s stays paved', got.turf === 1 && got.wires === 2, got);
await W(() => MB.view3d.setCamera({ x: 0, y: 0, z: 1, yaw: 75, pitch: -42, dist: 30 }));
await settle();
await shot('nola-neutral-ground.png');
// a segment's own trackbed wins: the avenue's paved line set to grass
const over = await W(async () => {
  const seg = MB.doc.list('rail.segments').find((s) => Math.abs(MB.rail.geo(s).poly[0][1] + 200) < 1);
  MB.doc.transact('bed', () => MB.doc.update('rail.segments', seg.id, { trackbed: 'grass' }));
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 250)); if (MB.view3d.ready && !MB.view3d.pending()) break; }
  return MB.view3d.transitStats.turf || 0;
});
check('a segment\'s own track bed overrides the road', over === 2, over);
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  w.styleLibrary.roadTypes = w.styleLibrary.roadTypes.filter((t) => t.id !== 'neutral-ground');
  const m = MB.doc.migrate(w), ids = m.styleLibrary.roadTypes.map((t) => t.id);
  return [ids.includes('neutral-ground'), ids.indexOf('neutral-ground') === ids.indexOf('avenue') + 1];
});
check('an older map gets the boulevard road type, after the avenue', mig[0] && mig[1], mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
