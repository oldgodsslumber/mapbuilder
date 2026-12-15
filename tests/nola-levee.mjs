// New Orleans' levee and floodwall (NEW_ORLEANS_PACKS_PLAN.md "Levee and floodwall"): road type
// 'levee' rides 6 m over the ground on grassed banks about 1 in 3 (terrain.js leveeOf and the
// corridor's shoulder), ramping down to a street it meets; the fence style 'floodwall' along its
// crest; no lots front it; an older map gets the road type.
import { boot } from './harness.mjs';
const t = await boot('nola-levee');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('nola-levee');
  w.meta.baseBiome = 'nola-shotgun';
  MB.doc.load(w);
  MB.terrain.ensure();
  const R = MB.roads;
  MB.doc.transact('map', () => {
    // the levee along the river, and a street down off its east end
    R.addRoad({ kind: 'free', x: -250, y: 0 }, { kind: 'free', x: 150, y: 0 }, null, 'levee');
    const lv = MB.doc.list('roads.segments')[0], east = R.node(lv.to).x > R.node(lv.from).x ? lv.to : lv.from;
    R.addRoad({ kind: 'node', id: east }, { kind: 'free', x: 150, y: -200 }, null, 'residential-street');
  });
  // a floodwall along the crest's river side
  MB.doc.transact('wall', () => MB.doc.add('fences', { id: 'fw', style: 'floodwall', points: [[-240, 3.2], [60, 3.2]] }));
  MB.doc.transact('zones', () => {
    // (the street only: a levee is a service road, zoned by hand if at all)
    for (const s of MB.doc.list('roads.segments')) if (!MB.roads.type(s).levee) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'low', { biome: 'nola-shotgun' });
  });
});
await sleep(3000);
const got = await W(() => {
  const Tn = MB.terrain, base = Tn.heightAt(-100, 60);
  const lv = MB.doc.list('roads.segments').find((s) => MB.roads.type(s).id === 'levee');
  const prof = Tn.roadProfile(lv);
  const crest = Math.min(...prof.filter((p) => p.x < 0).map((p) => p.z)) - base;
  const at = (d) => Tn.groundAt(-100, d) - base;
  // the bank: graded up to the crest at the road, half-way down about 9 m out, the ground by 22 m
  const bank = [at(0), at(4), at(12), at(26)].map((v) => Math.round(v * 10) / 10);
  // the east end ramps down to the street
  const endZ = Math.max(...prof.filter((p) => p.x > 145).map((p) => p.z)) - base;
  const lots = MB.doc.list('lots').filter((l) => l.frontageSegment === lv.id).length;
  // Auto-zone leaves the levee alone, as a service road
  const auto = MB.roads.type(lv).service === true;
  return { auto, lots, crest: Math.round(crest * 10) / 10, bank, endZ: Math.round(endZ * 10) / 10, n: MB.doc.list('buildings').length };
});
console.log(JSON.stringify(got));
check('the levee\'s crest rides 6 m over the ground', got.crest > 5.5 && got.crest < 6.5, got.crest);
check('its banks fall away to the ground, about 1 in 3', got.bank[0] > 5 && got.bank[1] > 4 && got.bank[2] < got.bank[1] && got.bank[2] > 0.5 && got.bank[3] < 0.3, got.bank);
check('it ramps down to the street it meets', got.endZ < 1, got.endZ);
check('the levee is a service road with no lots; the street gets its houses', got.auto && got.lots === 0 && got.n > 0, got);
await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setCamera({ x: -60, y: 0, z: 3, yaw: -25, pitch: -32, dist: 50 }));
await settle();
await shot('nola-levee.png');
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  w.styleLibrary.roadTypes = w.styleLibrary.roadTypes.filter((t) => t.id !== 'levee');
  const ids = MB.doc.migrate(w).styleLibrary.roadTypes.map((t) => t.id);
  return ids.includes('levee');
});
check('an older map gets the levee road type', mig, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
