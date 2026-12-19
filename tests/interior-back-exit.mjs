// A room's back door to the outside (js/interiors-live.js backSteps, I.fromBuilding backY/backWins):
// where the room reaches the building's back wall, its back door is cut through that wall and carved
// for the walker, clear of the facade's back windows (hidden only where it cannot be), with its sill
// and steps down to the ground; walking up to the door E opens it, you walk out the back and back in.
// Where the building runs on past the room, the back door is locked (no prompt). The room built is the
// building whose front door you stand nearest (a row of shops: the one you walk up to).
// Before a building's room is built its back door is drawn shut on its back wall (IL.shells), the
// same door the room opens. Shots: gfx-ibx-*.
import { boot } from './harness.mjs';
const t = await boot('interior-back-exit');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('back exit'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: 'northeast-colonial' }); });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, 0, 260, 0, -60));
await settle();
await W(() => MB.interiorsLive.load());

// the buildings with rooms: each one's back door to the outside, clear of its facade's back windows
const all = await W(() => {
  const I = MB.interiors, out = [];
  for (const b of MB.doc.list('buildings')) {
    const wins = MB.view3d.buildingWins(b.id);
    if (!wins.length) continue;
    const at = I.fromBuilding(b, wins, 3.6);
    if (!at) continue;
    const plan = I.plan(at.room), bd = plan.doors.filter((d) => d.wall === 'back' && d.kind === 'back');
    const reach = at.backY - plan.room.D <= 0.45;
    const onWin = bd.filter((d) => (at.room.backWins || []).some(([a, c]) => d.x + 0.45 > a && d.x - 0.45 < c)).length;
    const d0 = at.wins[0];
    out.push({ id: b.id, type: b.buildingType, recipe: at.room.recipe, reach, back: bd.length, onWin, wins: (at.room.backWins || []).length, door: [d0.x, d0.y, d0.nx, d0.ny], fr: at.frame, D: plan.room.D, backY: at.backY, bx: bd.length ? bd[0].x : null });
  }
  return out;
});
const exits = all.filter((q) => q.reach && q.back);
check('rooms with a back door to the outside', exits.length > 0, all.map((q) => [q.type, q.recipe, q.reach, q.back]));
const clash = exits.filter((q) => q.onWin);
check('most back doors keep clear of the facade\'s back windows', clash.length <= exits.length / 4, { exits: exits.length, onWindow: clash.map((q) => q.type) });

const d = exits.find((q) => !q.onWin) || exits[0];
await W(() => { MB.walk.spawnScooter = false; });
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
await page.mouse.move(box[0], box[1]); await sleep(400); await page.mouse.click(box[0], box[1]); await sleep(1200);
await W(() => MB.walk.setView('first'));
const f = d.fr, m = (x, y) => [f.o[0] + f.u[0] * x + f.n[0] * y, f.o[1] + f.u[1] * x + f.n[1] * y], depthOf = (p) => (p.x - f.o[0]) * f.n[0] + (p.y - f.o[1]) * f.n[1];
const yawIn = Math.atan2(f.n[0], f.n[1]);
// at its front door (2.5 m out): its room is the one built
const [dx, dy, nx, ny] = d.door;
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [dx + nx * 2.5, dy + ny * 2.5, yawIn]);
let cur = null;
for (let i = 0; i < 60; i++) { await sleep(250); cur = await W(() => MB.interiorsLive.current()); if (cur && cur.id === d.id) break; }
check('at its front door, its room is built', cur && cur.id === d.id, { want: d.id, got: cur && cur.id });
// the back doors on the outside: each room building's near you drawn shut on its back wall before its
// room is built; the built room's own hidden (its real door stands there)
let sh = [];
for (let i = 0; i < 60; i++) { await sleep(300); sh = await W(() => MB.interiorsLive.shells()); if (sh.length >= 2 && sh.some((q) => q.id === d.id)) break; }
const mine = sh.find((q) => q.id === d.id);
check('back doors drawn on the outside of the room buildings near you', sh.length >= 1, sh.map((q) => q.id));
check("the built room's own outside door hidden", mine && !mine.visible, mine);
// the place's name: in the building's inspector, and for a moment as you step in
const nm = await W((id) => MB.buildings.insideName(MB.doc.get('buildings', id)), d.id);
check("the inspector names what the building is inside", nm === 'Bank', nm);
const mid = await W(() => { const r = MB.interiorsLive.plan().room; return [r.W / 2, r.D / 2]; });
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [...m(mid[0], mid[1]), yawIn]);
let tag = '';
for (let i = 0; i < 12; i++) { await sleep(200); tag = await W(() => MB.interiorsLive.prompt()); if (tag) break; }
check('stepping in shows the place\'s name', tag === 'Bank', tag);
// inside, before the back door: E opens it
const bi = await W(() => MB.interiorsLive.plan().doors.findIndex((q) => q.wall === 'back' && q.kind === 'back'));
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [...m(d.bx, d.D - 1.3), yawIn]);
await sleep(1500);
const pr = await W(() => MB.interiorsLive.prompt());
check('E prompt at the back door', /E: open the door/.test(pr), pr);
await page.keyboard.press('e');
await sleep(1500);
const t1 = (await W(() => MB.interiorsLive.current().doors))[bi];
check('E opens the back door', t1 > 0.95, t1);
await shot('gfx-ibx-inside.png');
// walk out the back
await page.keyboard.down('w'); await sleep(2500); await page.keyboard.up('w'); await sleep(300);
const out1 = depthOf(await W(() => MB.walk.where()));
check('walked out the back door', out1 > d.backY + 0.3, { depth: +out1.toFixed(2), wall: d.backY });
// from behind the building: the doorway, and the same room still built
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [...m(d.bx, d.backY + 3.5), yawIn + Math.PI]);
await sleep(1500);
const cur2 = await W(() => MB.interiorsLive.current());
check('behind the building its room stays built', cur2 && cur2.id === d.id, cur2 && cur2.id);
await shot('gfx-ibx-outside.png');
// from behind it, the nearest other room building's back door: drawn shut on its wall (its room not built)
const others = (await W(() => MB.interiorsLive.shells())).filter((q) => q.id !== d.id);
const here = m(d.bx, d.backY + 3.5);
const near2 = others.map((q) => ({ q, dist: Math.hypot(q.doors[0][0] - here[0], q.doors[0][1] - here[1]) })).sort((a, b) => a.dist - b.dist)[0];
if (near2 && near2.dist < 45) {
  const [tx, ty] = near2.q.doors[0], back2 = m(d.bx, d.backY + 9);
  await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.08); }, [...back2, Math.atan2(tx - back2[0], ty - back2[1])]);
  await sleep(1500);
  const s2 = (await W(() => MB.interiorsLive.shells())).find((q) => q.id === near2.q.id), c2 = await W(() => MB.interiorsLive.current());
  check("another building's back door drawn shut on its wall", s2 && s2.visible && (!c2 || c2.id !== near2.q.id), { shell: s2, room: c2 && c2.id, dist: +near2.dist.toFixed(1) });
  await shot('gfx-ibx-row.png');
} else console.log('  (no other room building with a back door within 45 m: the outside door seen only at its own)', others.length);
// and back in
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [...m(d.bx, d.backY + 2.2), yawIn + Math.PI]);
await sleep(600);
await page.keyboard.down('w'); await sleep(2500); await page.keyboard.up('w'); await sleep(300);
const me = await W(() => MB.walk.where());
check('walked back in, on the floor', depthOf(me) < d.D - 0.3 && Math.abs(me.z - f.z) < 0.05, { depth: +depthOf(me).toFixed(2), z: +me.z.toFixed(2), floor: f.z });
// a shut back door stops you
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw + Math.PI, 0); }, [...m(d.bx, d.D - 0.9), yawIn + Math.PI]);
await sleep(800);
await page.keyboard.press('e');
await sleep(1500);
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, 0); }, [...m(d.bx, d.D - 0.9), yawIn]);
await page.keyboard.down('w'); await sleep(1500); await page.keyboard.up('w');
const stop = depthOf(await W(() => MB.walk.where()));
check('a shut back door stops you', stop < d.D, { depth: +stop.toFixed(2), wall: d.D });
await t.done();
