// Test phase: Walk Around starts with a folded scooter on your back; E puts it down; it rides at twice the speed.
import { boot } from './harness.mjs';
const t = await boot('scooter-spawn');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, ms) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { MB.doc.load(MB.doc.newWorld('spawn test')); });
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.lookAt(0, -2, 6, 0, -30));
await sleep(1000);
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
await page.mouse.move(box[0], box[1]); await sleep(400); await page.mouse.click(box[0], box[1]); await sleep(1200);
let s = await W(() => Object.assign(MB.ride.state(), { prompt: MB.ride.prompt() }));
check('spawns carrying a scooter', s.carrying === 'walk-scooter' && s.prompt === 'E: put it down', [s.carrying, s.prompt]);
await shot('sc7-spawn.png');
await key('e', 60);
await sleep(900);
s = await W(() => Object.assign(MB.ride.state(), { prompt: MB.ride.prompt() }));
check('E puts it down, ready to ride', !s.carrying && s.prompt === 'E: ride · F: fold', s.prompt);
await key('e', 60);
await sleep(700);
await page.keyboard.down('w');
await sleep(4500);
s = await W(() => MB.ride.state());
await page.keyboard.up('w');
const v = s.scooters[0].v;
check('top speed twice the model\'s (13.8 m/s)', Math.abs(v - 13.8) < 0.05, v);
await shot('sc7-fast.png');
await W(() => MB.walk.stop());
await sleep(300);
const n = await W(() => { let k = 0; MB.view3d.walkHost().scene.traverse((o) => { if (/^ride:/.test(o.name)) k++; }); return [k, MB.doc.list('objects').length]; });
check('stop: the spawned scooter is gone, nothing added to the map', n[0] === 0 && n[1] === 0, n);
await t.done();
