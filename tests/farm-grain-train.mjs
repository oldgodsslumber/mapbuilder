// Farm country's grain train (RURAL_FARMLAND_PLAN.md, biome.transit.freight 'hopper'): a long freight
// line in the farmland pack carries a diesel at the head of ten covered hoppers; elsewhere a freight
// line stays empty; an older map's farmland pack takes the setting.
import { boot } from './harness.mjs';
const t = await boot('farm-grain-train');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const run = async (pack) => {
  await W((pack) => {
    const w = MB.doc.newWorld('grain-' + pack);
    w.meta.baseBiome = pack;
    MB.doc.load(w);
    MB.doc.transact('rail', () => MB.rail.addPath({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, { railType: 'freight', grade: 'surface', line: null }));
  }, pack);
  await sleep(2500);
  await W(() => MB.view3d.setMode('full'));
  await settle();
  return W(() => JSON.parse(JSON.stringify(MB.view3d.transitStats.trains)));
};
const farm = await run('rural-farmland');
console.log(JSON.stringify(farm));
check('a grain train on the farmland\'s freight line', farm.some((x) => x.style === 'hopper' && x.cars === 10 && x.at === 'line'), farm);
await W(() => MB.view3d.setCamera({ x: 40, y: 0, z: 2, yaw: 300, pitch: -14, dist: 46 }));
await settle();
await shot('farm-grain-train.png');
const sub = await run('suburban-midwest');
check('none on a freight line elsewhere', !sub.some((x) => x.style === 'hopper'), sub);
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 62;
  for (const b of w.styleLibrary.biomes) if (b.id === 'rural-farmland') delete b.transit;
  const m = MB.doc.migrate(w);
  const b = m.styleLibrary.biomes.find((x) => x.id === 'rural-farmland');
  return b && b.transit;
});
check('an older map\'s farmland takes its grain trains', mig && mig.freight === 'hopper', mig);
await t.done();
