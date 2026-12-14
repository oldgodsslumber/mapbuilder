// Scooter step 4: the rider's stance (IK): hands on the grips, feet on the deck, for both frames
// at the height extremes, over a ride with turns.
import { boot } from './harness.mjs';
const t = await boot('scooter-stance');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, ms) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { MB.doc.load(MB.doc.newWorld('stance test')); });
const id = await W(() => {
  const D = MB.doc, id = D.uid('ob', 'objects');
  D.transact('t', () => D.add('objects', { id, asset: 'escooter-folding', x: 0, y: 0, angle: 90, paint: '#2a6db8' }));
  return id;
});
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, -2, 6, 0, -30));
await sleep(1200);
await W(() => { MB.walk.spawnScooter = false; });
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
await page.mouse.move(box[0], box[1]);
await sleep(400);
await page.mouse.click(box[0], box[1]);
await sleep(1200);
check('walking', (await W(() => MB.walk.state)) === 'walking');

const people = process.env.QUICK ? [['man', 1, true], ['man', 1.18, true], ['woman', 0.8, true]] : [['man', 1, true], ['man', 0.8], ['man', 1.18, true], ['woman', 1, true], ['woman', 0.8], ['woman', 1.18]];
// pictures: a camera of the test's own, aimed at the rider (the head keeps looking ahead)
await W(() => {
  const orig = MB.walk.applyCamera;
  MB.walk.applyCamera = (cam) => {
    const S = MB.walk._shot;
    if (!S || !MB.walk.active()) return orig(cam);
    const me = MB.walk.where(), f = [Math.cos(S.hd), Math.sin(S.hd)], r = [Math.sin(S.hd), -Math.cos(S.hd)];
    const x = me.x + f[0] * S.f + r[0] * S.r, y = me.y + f[1] * S.f + r[1] * S.r;
    cam.position.set(x, me.z + S.h, -y);
    cam.lookAt(me.x + f[0] * 0.1, me.z + 0.8, -(me.y + f[1] * 0.1));
    cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix();
    return true;
  };
});
const pic = async (file, f, r, h) => {
  await W(([f, r, h, id]) => { const s = MB.ride.state().scooters.find((x) => x.id === id); MB.walk._shot = { hd: s.hd, f, r, h }; }, [f, r, h, id]);
  await sleep(250);
  await shot(file);
  await W(() => { MB.walk._shot = null; });
};
for (const [frame, k, pics] of people) {
  const label = frame + ' x' + k;
  // the person, next to the scooter wherever it is now
  await W(([frame, k]) => {
    const PD = MB.personDesigns, p = PD.fresh(frame, 7);
    p.body = Object.assign({}, p.body, { height: PD.frame(frame).height * k });
    return MB.walk.be(p);
  }, [frame, k]);
  const sc0 = await W((id) => MB.ride.state().scooters.find((s) => s.id === id), id);
  const hd = sc0.hd;
  await W(([x, y, hd]) => MB.walk.goTo(x - Math.sin(hd) * -0.7, y + Math.cos(hd) * -0.7, hd), [sc0.mid[0], sc0.mid[1], hd]);
  await sleep(200);
  await key('e', 60);
  await sleep(700);
  const on = await W(() => MB.ride.state().phase);
  if (on !== 'ride') { check(label + ': got on', false, on); continue; }
  // 10 s of riding: speed up, left, straight, right, slow down; worst miss every 100 ms
  let hands = 0, feet = 0, n = 0;
  const plan = [['w', 0, 2500], ['w', 'a', 2000], ['w', 0, 1000], ['w', 'd', 2500], [0, 0, 2000]];
  let shotDone = false;
  for (const [k1, k2, ms] of plan) {
    if (k1) await page.keyboard.down(k1);
    if (k2) await page.keyboard.down(k2);
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      await sleep(100);
      const e = await W(() => MB.ride.stanceErr());
      hands = Math.max(hands, e.hands); feet = Math.max(feet, e.feet); n++;
      if (pics && k2 === 'a' && !shotDone && Date.now() - t0 > 1200) {
        shotDone = true;
        await pic('sc4-' + frame + '-' + k + '-turn-back.png', -2.6, 0, 1.3);
      }
    }
    if (k1) await page.keyboard.up(k1);
    if (k2) await page.keyboard.up(k2);
  }
  console.log(label, JSON.stringify({ hands: +hands.toFixed(4), feet: +feet.toFixed(4), n }));
  check(label + ': hands within 2 cm of the grips over a 10 s ride', hands < 0.02 && n > 50, hands);
  check(label + ': feet within 2 cm of the deck over a 10 s ride', feet < 0.02, feet);
  if (pics) {
    await sleep(800); // (stopped)
    await pic('sc4-' + frame + '-' + k + '-side.png', 0.2, 2.2, 1.0);
    await pic('sc4-' + frame + '-' + k + '-front.png', 2.4, 0.6, 1.3);
    await pic('sc4-' + frame + '-' + k + '-left.png', 0.4, -1.6, 1.5);
  }
  await key('e', 60);
  for (let i = 0; i < 50; i++) { await sleep(100); if (!(await W(() => MB.ride.riding()))) break; }
}
await t.done();
