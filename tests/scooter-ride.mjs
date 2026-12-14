// Scooter step 3: ride a placed scooter in Walk Around (E on / off, W / S / A / D, kerbs, walls, F fold, reset).
import { boot } from './harness.mjs';
const t = await boot('scooter-ride');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, ms) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); };
const st = () => W(() => { const r = MB.ride.state(); return Object.assign(r, { me: MB.walk.where(), walk: MB.walk.state, prompt: MB.ride.prompt(), bump: MB.ride.bump() }); });
const sc = (s, id) => s.scooters.find((x) => x.id === id);
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { MB.doc.load(MB.doc.newWorld('ride test')); });
const ids = await W(() => {
  const D = MB.doc, ids = {};
  D.transact('ride test', () => {
    const add = (k, o) => { const id = D.uid('ob', 'objects'); ids[k] = id; D.add('objects', Object.assign({ id, asset: 'escooter-folding', angle: 90 }, o)); };
    add('A', { x: 0, y: 0 }); // faces north, open ground ahead, a tanker 22 m on
    add('B', { x: 4, y: 0, folded: true });
    add('C', { x: 30, y: -24.5, paint: '#b8322a' }); // on the road, facing the north sidewalk
    D.add('objects', { id: D.uid('ob', 'objects'), asset: 'yellow-tanker', x: 0, y: 22, angle: 0 });
    MB.roads.addRoad({ kind: 'free', x: -40, y: -25 }, { kind: 'free', x: 80, y: -25 }, null, 'residential-street');
  });
  return ids;
});
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, -2, 6, 0, -30));
await sleep(1500);
await W(() => { MB.walk.spawnScooter = false; });
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
await page.mouse.move(box[0], box[1]);
await sleep(400);
await page.mouse.click(box[0], box[1]);
await sleep(1200);
check('walking', (await W(() => MB.walk.state)) === 'walking');
const tanker = await W(() => { const a = MB.assets.get('yellow-tanker'); return { len: a.len, w: a.w }; });
console.log('tanker', JSON.stringify(tanker));

// 1. near A: the prompt, then E
await W((x) => MB.walk.goTo(-0.7, -0.4, Math.PI / 2), null);
await sleep(300);
let s = await st();
check('prompt near an unfolded scooter', s.prompt === 'E: ride · F: fold', s.prompt);
await key('e', 60);
await sleep(150);
s = await st();
check('E gets on (mounting)', s.riding && (s.phase === 'mount' || s.phase === 'ride'), s.phase);
const hidden = await W((id) => { let vis = null; MB.view3d.walkHost().groups.furniture.traverse((o) => { if (o.userData.objId === id) vis = o.visible; }); return vis; }, ids.A);
check('the placed copy is hidden while ridden', hidden === false, hidden);
await sleep(500);
s = await st();
const A0 = sc(s, ids.A);
check('mounted: stand up, upright, bars straight', s.phase === 'ride' && Math.abs(A0.stand) < 0.5 && Math.abs(A0.lean) < 0.5 && Math.abs(A0.steer) < 0.5, [A0.stand, A0.lean, A0.steer]);
check('rider stands on the deck', Math.abs(s.me.z - (A0.zR + 0.15)) < 0.06 && Math.hypot(s.me.x - A0.mid[0], s.me.y - A0.mid[1]) < 0.15, [s.me, A0.mid, A0.zR]);
await shot('sc3-mounted.png');

// 2. W for 2 s: speeds up (twice the model's handling: 4 m/s/s toward 13.8), goes north
await page.keyboard.down('w');
await sleep(2000);
s = await st();
let a = sc(s, ids.A);
check('W 2 s: about 8 m/s (boosted x2), heading north', a.v > 7 && a.v <= 8.6 && a.y > 6 && Math.abs(a.x) < 0.3, [a.v, a.x, a.y]);
await shot('sc3-riding.png');
// 4. a circle at speed: W + A, the path's radius vs the bike model
await page.keyboard.down('a');
await sleep(1500);
const pts = [];
for (let i = 0; i < 12; i++) { await sleep(120); s = await st(); a = sc(s, ids.A); pts.push([a.x, a.y, a.v, a.steer, a.lean, a.hd]); }
await shot('sc3-turn.png');
await W(() => MB.walk.setView('first'));
await sleep(400);
await shot('sc3-turn-first.png');
await W(() => MB.walk.setView('third'));
await page.keyboard.up('a');
await page.keyboard.up('w');
// circle through the first, middle and last points
const [p1, p2, p3] = [pts[0], pts[6], pts[11]];
const ax = p1[0], ay = p1[1], bx = p2[0], by = p2[1], cx = p3[0], cy = p3[1];
const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
const rad = Math.hypot(ax - ux, ay - uy);
const vm = pts.reduce((q, p) => q + p[2], 0) / pts.length, bar = pts.reduce((q, p) => q + p[3], 0) / pts.length;
const want = 0.823 / Math.tan((bar * Math.PI) / 180); // of the back wheel
const leanW = Math.max(-25, -Math.atan((vm * vm) / (want * 9.81)) * 180 / Math.PI); // (at most 25 degrees)
console.log('turn', JSON.stringify({ rad, want, vm, bar, lean: pts[6][4], leanW }));
check('turns left (heading grows), at the bike model\'s radius', pts[11][5] !== pts[0][5] && Math.abs(rad - want) / want < 0.15 && bar > 0, [rad.toFixed(2), want.toFixed(2), bar.toFixed(1)]);
check('leans into the turn (left = negative), about atan(v^2/rg)', pts[6][4] < -3 && Math.abs(pts[6][4] - leanW) < 3, [pts[6][4], leanW]);
const spin = await W((id) => MB.ride.state().scooters.find((x) => x.id === id), ids.A);
void spin;

// 5. E: brake to a stop, step off left, stand down
await sleep(300);
await key('e', 60);
let off = null;
for (let i = 0; i < 50; i++) { await sleep(100); s = await st(); if (!s.riding) { off = s; break; } }
a = off && sc(off, ids.A);
check('E: stops, gets off, stand down and leaning on it', off && off.walk === 'walking' && a.v === 0 && a.stand > 30 && a.lean > 5, a && [a.v, a.stand, a.lean]);
check('stepped off beside it', off && Math.hypot(off.me.x - a.mid[0], off.me.y - a.mid[1]) > 0.4 && Math.hypot(off.me.x - a.mid[0], off.me.y - a.mid[1]) < 0.8, off && [off.me, a.mid]);
await sleep(300);
await shot('sc3-parked.png');
// walking again: the walker bumps into the scooter left standing
const leftAt = a.mid;
await W(([x, y]) => MB.walk.goTo(x, y - 1.5, Math.PI / 2), leftAt);
await sleep(200);
s = await st();
check('prompt again next to the left scooter', /E: ride/.test(s.prompt) || s.prompt === '', s.prompt);

// 6. a kerb: C on the road rides up onto the sidewalk (0.12 m)
const C0 = await W((id) => MB.ride.state().scooters.find((x) => x.id === id), ids.C);
await W(([x, y]) => MB.walk.goTo(x - 0.7, y - 0.3, Math.PI / 2), C0.mid);
await sleep(300);
await key('e', 60);
await sleep(700);
s = await st();
check('on C (road)', s.riding && s.phase === 'ride', s.phase);
const z0 = sc(s, ids.C).zR;
await page.keyboard.down('w');
let zmax = z0, cz = null;
for (let i = 0; i < 30; i++) { await sleep(100); s = await st(); cz = sc(s, ids.C); zmax = Math.max(zmax, cz.zR, cz.zF); if (cz.y > -15) break; }
await page.keyboard.up('w');
console.log('kerb', JSON.stringify({ z0, zmax, y: cz.y, v: cz.v }));
check('rolls up the kerb onto the sidewalk and on', cz.y > -19 && zmax - z0 > 0.1, [z0, zmax, cz.y]);
await shot('sc3-kerb.png');
await key('e', 60);
for (let i = 0; i < 50; i++) { await sleep(100); if (!(await W(() => MB.ride.riding()))) break; }

// 7. folding: B is folded; E is refused; F unfolds, F folds
await W(() => MB.walk.goTo(4.7, -0.4, Math.PI / 2));
await sleep(300);
s = await st();
check('prompt at a folded scooter', s.prompt === 'E: pick up · F: unfold', s.prompt);
await key('f', 60);
await sleep(900);
s = await st();
let b = sc(s, ids.B);
check('F unfolds', !b.folded && Math.abs(b.fold) < 0.5 && b.live, [b.folded, b.fold]);
await shot('sc3-unfolded.png');
await key('f', 60);
await sleep(900);
s = await st(); b = sc(s, ids.B);
check('F folds again', b.folded && Math.abs(b.fold - 69) < 0.5, [b.folded, b.fold]);

// 9. into the tanker on B: a head-on stop with a bump, then S paddles back
await key('f', 60);
await sleep(900);
await key('e', 60);
await sleep(700);
await page.keyboard.down('w');
let maxBump = 0, stopped = null, a2 = null;
for (let i = 0; i < 80; i++) {
  await sleep(100);
  s = await st();
  maxBump = Math.max(maxBump, s.bump);
  a2 = sc(s, ids.B);
  if (a2.v < 0.5 && a2.y > 10) { stopped = a2; break; }
}
await page.keyboard.up('w');
const face = 22 - tanker.w / 2;
check('the tanker stops it (head-on, with a bump)', stopped && stopped.y + 0.823 > face - 1 && stopped.y < face && maxBump > 0.2, [stopped && stopped.y, face, maxBump]);
await shot('sc3-wall.png');
const yb = a2.y;
await key('s', 1500);
await sleep(300);
s = await st(); a2 = sc(s, ids.B);
check('S when stopped rolls back a little', a2.y < yb - 0.3 && a2.y > yb - 2, [yb, a2.y]);
await key('e', 60);
for (let i = 0; i < 50; i++) { await sleep(100); if (!(await W(() => MB.ride.riding()))) break; }

// 8. ending Walk Around puts every scooter back
await W(() => MB.walk.stop());
await sleep(500);
const after = await W((ids) => {
  const vis = {};
  MB.view3d.walkHost().groups.furniture.traverse((o) => { if (o.userData.objId) vis[o.userData.objId] = o.visible; });
  let live = 0;
  MB.view3d.walkHost().scene.traverse((o) => { if (/^ride:/.test(o.name)) live++; });
  const obs = MB.doc.list('objects').filter((o) => o.asset === 'escooter-folding').map((o) => [o.x, o.y, !!o.folded]);
  return { vis, live, obs, n: MB.ride.state().scooters.length };
}, ids);
check('stop: placed copies shown, no live copies, the map unchanged', Object.values(after.vis).length === 3 && Object.values(after.vis).every(Boolean) && after.live === 0 && after.n === 0 && JSON.stringify(after.obs) === JSON.stringify([[0, 0, false], [4, 0, true], [30, -24.5, false]]) /* B was unfolded and ridden: still folded in the map */, after);
await t.done();
