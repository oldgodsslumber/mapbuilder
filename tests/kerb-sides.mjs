// Kerb sides: the back of the sidewalk, its ends, junction corners and footpath edges have faces.
import { boot } from './harness.mjs';
const t = await boot('kerb-sides');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  MB.doc.load(MB.doc.newWorld('kerbs'));
  MB.doc.transact('r', () => {
    MB.roads.addRoad({ kind: 'free', x: -60, y: 0 }, { kind: 'free', x: 60, y: 0 }, null, 'residential-street');
    MB.roads.addRoad({ kind: 'seg', x: 0, y: 0 }, { kind: 'free', x: 0, y: 50 }, null, 'residential-street');
    MB.doc.add('footpaths', { id: MB.doc.uid('f', 'footpaths'), points: [[20, 15], [40, 25]], pathType: 'walkway' });
    MB.doc.add('footpaths', { id: MB.doc.uid('f', 'footpaths'), points: [[20, 30], [35, 40]], pathType: 'promenade' });
  });
});
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(15));
const views = { y0: [25, 7.2, 4, 0, -12], y90: [25, 7.2, 4, 90, -12], y180: [25, 7.2, 4, 180, -12], y270: [25, 7.2, 4, 270, -12], wide: [15, 18, 30, 200, -35] };
for (const [k, v] of Object.entries(views)) {
  await W((v) => MB.view3d.lookAt(...v), v);
  await sleep(1300);
  await shot('kc1-' + k + '.png');
}
await t.done();
