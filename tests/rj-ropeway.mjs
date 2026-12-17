// The onsen ropeway (RURAL_JAPAN_PACKS_PLAN.md phase 5): the aerial tram up a painted hill in a
// Japanese regional pack builds its terminals as ropeway stations (tile-clad concrete in cream,
// flat roofs, a glass porch on the base station) in place of the mountain timber look; nothing
// clashes. Shots rj-ropeway-*.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-ropeway');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(800); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('ropeway');
  w.meta.baseBiome = 'rj-onsen';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  MB.terrain.ensure();
  for (let k = 0; k < 16; k++) MB.terrain.brush('raise', 200, 0, 260, 3);
  MB.doc.transact('map', () => {
    MB.rail.addPath({ kind: 'free', x: -260, y: 0 }, { kind: 'free', x: 190, y: 0 }, null, { railType: 'aerial-tram', grade: 'aerial', line: null }, {});
  });
});
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(11));
await W(() => MB.view3d.lookAt(-250, 0, 60, 150, -16));
await settle();
const term = await W(() => MB.view3d.terminalsBuilt || []);
console.log(JSON.stringify(term));
check('the ropeway has a station at each end, tile-clad under flat roofs', term.length === 2 && term.every((x) => x.wall === 'tile-cladding' && x.roof === 'flat'), term);
await shot('rj-ropeway-base.png');
await W(() => MB.view3d.lookAt(-40, 0, 320, 170, -14));
await settle();
await shot('rj-ropeway-line.png');
const a = await clashAudit(page);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
check('no console errors', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
