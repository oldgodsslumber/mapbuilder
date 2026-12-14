// Carrying: E picks up a folded scooter onto the back, it rides along as you walk and run, E puts
// it down in front of you unfolded and ready to ride.
import { boot } from './harness.mjs';
const t = await boot('scooter-carry');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, ms) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); };
const st = () => W(() => Object.assign(MB.ride.state(), { me: MB.walk.where(), prompt: MB.ride.prompt() }));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { MB.doc.load(MB.doc.newWorld('carry test')); });
const id = await W(() => { const D = MB.doc, id = D.uid('ob', 'objects'); D.transact('t', () => D.add('objects', { id, asset: 'escooter-folding', x: 0, y: 0, angle: 90, folded: true, paint: '#c0392b' })); return id; });
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, -2, 6, 0, -30));
await sleep(1200);
await W(() => { MB.walk.spawnScooter = false; });
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
await page.mouse.move(box[0], box[1]); await sleep(400); await page.mouse.click(box[0], box[1]); await sleep(1200);
// the test's own camera, aimed at the walker
await W(() => {
  const orig = MB.walk.applyCamera;
  MB.walk.applyCamera = (cam) => {
    const S = MB.walk._shot;
    if (!S || !MB.walk.active()) return orig(cam);
    const me = MB.walk.where(), hd = S.hd;
    cam.position.set(me.x + Math.cos(hd) * S.d, me.z + S.h, -(me.y + Math.sin(hd) * S.d));
    cam.lookAt(me.x, me.z + 1, -me.y);
    cam.near = 0.05; cam.updateProjectionMatrix();
    return true;
  };
});
const packAt = () => W((id) => { let p = null; MB.view3d.walkHost().scene.traverse((o) => { if (o.name === 'ride:' + id) { o.updateMatrixWorld(true); p = { x: o.matrixWorld.elements[12], y: -o.matrixWorld.elements[14], z: o.matrixWorld.elements[13] }; } }); return p; }, id);

await W(() => MB.walk.goTo(-0.8, -0.3, 0));
await sleep(300);
let s = await st();
check('prompt at the folded scooter', s.prompt === 'E: pick up · F: unfold', s.prompt);
await key('e', 60);
await sleep(300);
s = await st();
check('E picks it up', s.carrying === id && s.prompt === 'E: put it down', [s.carrying, s.prompt]);
const hidden = await W((id) => { let v = null; MB.view3d.walkHost().groups.furniture.traverse((o) => { if (o.userData.objId === id) v = o.visible; }); return v; }, id);
check('the placed copy is hidden', hidden === false);
let p = await packAt();
s = await st();
const back = (p, me) => { const f = [Math.cos(me.hd), Math.sin(me.hd)]; return { behind: -((p.x - me.x) * f[0] + (p.y - me.y) * f[1]), up: p.z - me.z }; };
let hd = await W(() => { const r = MB.ride.state(); return null; });
// the walker's heading: from the mesh
const meHd = async () => W(() => { const m = MB.view3d.walkHost().scene.getObjectByName('walker'); const mesh = m.children.find((c) => c.isMesh && c.geometry && c.geometry.attributes.position.count > 1000); const r = mesh.rotation.y; return Math.atan2(-Math.cos(r), Math.sin(r)); });
let h = await meHd();
let b = back(p, Object.assign({ hd: h }, s.me));
console.log('pack', JSON.stringify({ p, me: s.me, h, b }));
check('the pack sits on the back (behind the walker, about at the middle of the body)', b.behind > 0.1 && b.behind < 0.5, b);
await W((h) => { MB.walk._shot = { hd: h + Math.PI * 0.75, d: 3, h: 1.4 }; }, h);
await sleep(300);
await shot('sc6-carry-idle.png');
await W(() => { MB.walk._shot = null; });
// walk and run with it
await page.keyboard.down('w');
await sleep(1500);
await page.keyboard.down('Shift');
await sleep(1500);
s = await st(); p = await packAt(); h = await meHd(); b = back(p, Object.assign({ hd: h }, s.me));
await W((h) => { MB.walk._shot = { hd: h + Math.PI * 0.6, d: 3.2, h: 1.3 }; }, h);
await sleep(120);
await shot('sc6-carry-run.png');
await W(() => { MB.walk._shot = null; });
await page.keyboard.up('Shift');
await page.keyboard.up('w');
check('it goes along while running (still on the back)', b.behind > 0.05 && b.behind < 0.6 && Math.hypot(s.me.x, s.me.y) > 4, [b, s.me]);
// F while carrying is refused; E puts it down in front, unfolded
await sleep(600);
await key('f', 60);
await sleep(100);
s = await st();
check('F while carrying: put it down first', s.prompt === 'Put it down first: E', s.prompt);
await sleep(1700);
const me0 = (await st()).me;
await key('e', 60);
await sleep(900);
s = await st();
const sc = s.scooters[0];
h = await meHd();
const ahead = (sc.mid[0] - me0.x) * Math.cos(h) + (sc.mid[1] - me0.y) * Math.sin(h);
check('E puts it down in front, unfolded on its stand', !s.carrying && !sc.folded && Math.abs(sc.fold) < 0.5 && sc.stand > 30 && ahead > 0.5 && ahead < 1, [s.carrying, sc.folded, sc.fold, sc.stand, ahead]);
check('prompt: ready to ride', s.prompt === 'E: ride · F: fold', s.prompt);
await W((h) => { MB.walk._shot = { hd: h + Math.PI * 0.4, d: 3, h: 1.5 }; }, h);
await sleep(300);
await shot('sc6-put-down.png');
await W(() => { MB.walk._shot = null; });
// and ride it away
await key('e', 60);
await sleep(700);
check('E rides it', (await W(() => MB.ride.state().phase)) === 'ride');
await W(() => MB.walk.stop());
await sleep(400);
const back0 = await W((id) => { const o = MB.doc.get('objects', id); return [o.x, o.y, !!o.folded]; }, id);
check('stop: the map unchanged', JSON.stringify(back0) === '[0,0,true]', back0);
await t.done();
