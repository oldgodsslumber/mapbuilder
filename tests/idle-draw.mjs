// The 3D view draws only while something changes: idle, it falls to a few frames a second (more
// where there is water to ripple); moving the camera, an edit, or the mouse bring it back to full
// speed at once. Before this it drew every animation frame, idle or not.
import { boot } from './harness.mjs';
const t = await boot('idle-draw');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('idle');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential-street'));
  const seg = MB.doc.list('roads.segments')[0];
  MB.doc.transact('zones', () => [1, -1].forEach((side) => MB.zones.setZone(seg.id, side, 'residential', 'low', { biome: 'suburban-midwest' })));
  MB.view3d.setMode('full');
});
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.lookAt(0, 0, 220, 30, -35));
await sleep(1500);

// count drawn frames, and the browser's animation frames (what the view used to draw), over ms
const rate = (ms) => W((ms) => new Promise((res) => {
  const d0 = MB.view3d.stats.draws;
  let ticks = 0, on = true;
  const tick = () => { if (on) (ticks++, requestAnimationFrame(tick)); };
  requestAnimationFrame(tick);
  setTimeout(() => { on = false; res({ draws: ((MB.view3d.stats.draws - d0) * 1000) / ms, ticks: (ticks * 1000) / ms }); }, ms);
}), ms);
const idle = await rate(3000);
console.log('idle', JSON.stringify(idle));
check('idle: a few draws a second, not one every animation frame', idle.draws <= 16 && idle.ticks >= 20 && idle.draws < idle.ticks / 3, idle);

// turning the camera: full speed while it moves
const moving = await W(() => new Promise((res) => {
  const d0 = MB.view3d.stats.draws, t0 = performance.now();
  let yaw = 30, ticks = 0;
  const step = () => {
    yaw += 1;
    MB.view3d.lookAt(0, 0, 220, yaw, -35);
    ticks++;
    if (performance.now() - t0 < 1500) requestAnimationFrame(step);
    else res({ draws: ((MB.view3d.stats.draws - d0) * 1000) / (performance.now() - t0), ticks: (ticks * 1000) / (performance.now() - t0) });
  };
  requestAnimationFrame(step);
}));
console.log('moving', JSON.stringify(moving));
check('moving the camera: a draw every frame', moving.draws >= moving.ticks * 0.8, moving);

// an edit is drawn straight away, and keeps full speed a moment after
await sleep(2000);
const edit = await W(() => new Promise((res) => {
  const d0 = MB.view3d.stats.draws;
  MB.doc.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 120 }, { kind: 'free', x: 200, y: 120 }, null, 'residential-street'));
  setTimeout(() => res({ draws: MB.view3d.stats.draws - d0 }), 500);
}));
check('an edit wakes it: drawn at full speed for the next half second', edit.draws >= 10, edit);

// the mouse alone (no camera move, no map edit: a hover, a click on a panel) wakes it too
await sleep(2000);
const before = await W(() => MB.view3d.stats.draws);
await page.mouse.move(400, 400);
await sleep(300);
const woke = (await W(() => MB.view3d.stats.draws)) - before;
check('the mouse moving wakes it', woke >= 8, woke);
await t.done();
