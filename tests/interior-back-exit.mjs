// A room's back door to the outside (js/interiors-live.js backSteps, I.fromBuilding backY/backAt):
// the building's own back door (js/yard.js storeDoor, rolled with the building: b.interior.back) is
// drawn on its back wall at any distance with no room built; where the room reaches that wall its back
// exit stands in the same place (within 5 cm), cut through the wall and carved for the walker, with
// its sill and steps down to the ground (the facade's door hidden while the room stands); walking up
// to the door E opens it, you walk out the back and back in. Where the building runs on past the room,
// the back door is locked (no prompt). The room built is the building whose front door you stand
// nearest (a row of shops: the one you walk up to). Shots: gfx-ibx-*.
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

// the buildings with rooms: the back door drawn on each one's wall (no room built, seen from far off),
// and the room's back exit at the same place
const all = await W(() => {
  const I = MB.interiors, Y = MB.yard, out = [];
  for (const b of MB.doc.list('buildings')) {
    const wins = MB.view3d.buildingWins(b.id);
    if (!wins.length) continue;
    const at = I.fromBuilding(b, wins, 3.6);
    if (!at) continue;
    const plan = I.plan(at.room), bd = plan.doors.filter((d) => d.wall === 'back' && d.kind === 'back');
    const reach = at.backY - plan.room.D <= 0.45;
    // (the facade's door: the kept roll's, where yard.js draws it, and the opening drawn there)
    const fp = Y.ccw(b.resolved.footprint), ks = Y.storeDoor(b, fp), row = !!(b.resolved.shops && b.resolved.shops.length > 1);
    // (each door the building has: a row of shops one a shop, the room taking the one in its span)
    const faces = ks.map((k) => { const p = fp[k.i], q = fp[(k.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * k.d) / len, p[1] + ((q[1] - p[1]) * k.d) / len]; });
    const drawn = faces.length > 0 && faces.every((f) => wins.some((w) => w.solid && (w.steel || w.role === 2.2) && Math.hypot(w.x - f[0], w.y - f[1]) < 0.05));
    const ex = at.room.backAt != null ? bd.find((q) => Math.abs(q.x - at.room.backAt) < 0.05) : null;
    const off = ex && faces.length ? (() => { const c = I.toMap(at.frame, ex.x, at.backY, 0); return +Math.min(...faces.map((f) => Math.hypot(c[0] - f[0], c[1] - f[1]))).toFixed(3); })() : null;
    const d0 = at.wins[0];
    out.push({ id: b.id, type: b.buildingType, recipe: at.room.recipe, reach, back: bd.length, kept: !!(b.interior && b.interior.back), row, doors: ks.length, drawn, off, pin: plan.room.backPin || null, door: [d0.x, d0.y, d0.nx, d0.ny], fr: at.frame, D: plan.room.D, backY: at.backY, bx: ex ? ex.x : null });
  }
  return out;
});
const kept = all.filter((q) => q.kept);
const rows = all.filter((q) => q.row);
check('each shop in a row its own steel back door, the room taking one', rows.length === 0 || rows.every((q) => q.drawn && q.doors >= 2) && rows.some((q) => q.reach && q.off != null), rows.map((q) => [q.type, q.doors, q.drawn, q.reach, q.off, q.pin]));
check("each building's kept back door drawn on its wall, no room built", kept.length > 0 && kept.every((q) => q.drawn), kept.filter((q) => !q.drawn).map((q) => [q.type, q.recipe]));
const exits = all.filter((q) => q.reach && q.off != null);
check('rooms with a back door to the outside', exits.length > 0, all.map((q) => [q.type, q.recipe, q.reach, q.back, q.pin]));
check("inside and outside, the back door in the same place (within 5 cm)", exits.every((q) => q.off < 0.05), exits.map((q) => [q.type, q.off]));

// (a building of one shop: a row's back wall has every shop's door; its own way up is another room, unit 'up')
const d = exits.find((q) => q.recipe === 'bank') || exits.find((q) => !q.row) || exits[0];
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
for (let i = 0; i < 160; i++) { await sleep(250); cur = await W(() => MB.interiorsLive.current()); if (cur && cur.id === d.id && cur.unit !== 'up') break; }
check('at its front door, its room is built', cur && cur.id === d.id && cur.unit !== 'up', { want: d.id, got: cur && cur.id });
// the facade's back door hidden while the room stands (its real door stands there); the others' still drawn
// (the app keeps the near places' rooms standing too, as many as it has had time to build: theirs are rightly hidden as well,
// so the others are those with no room standing)
const hid = await W((id) => {
  const fr = MB.interiorsLive.frame(), wins = (bid) => (MB.view3d.buildingWins(bid) || []).filter((w) => w.solid && (w.steel || w.role === 2.2));
  const mine = wins(id).filter((w) => w.nx * fr.n[0] + w.ny * fr.n[1] > 0.9);
  const up = new Set(MB.interiorsLive.rooms().map((r) => r.id)), others = MB.doc.list('buildings').filter((b) => b.id !== id && !up.has(b.id) && b.interior && b.interior.back).flatMap((b) => wins(b.id));
  return { mine: mine.length, mineHidden: mine.filter((w) => MB.view3d.winHidden(w)).length, others: others.length, othersHidden: others.filter((w) => MB.view3d.winHidden(w)).length };
}, d.id);
check("the built room's own outside door hidden, the others' still drawn", hid.mine >= 1 && hid.mineHidden === hid.mine && hid.othersHidden === 0, hid);
// the place's name: in the building's inspector, and for a moment as you step in
const want = await W((id) => MB.interiorsLive.nameOf(MB.interiorsLive.plan().room), d.id);
const nm = await W((id) => MB.buildings.insideName(MB.doc.get('buildings', id)), d.id);
check("the inspector names what the building is inside", nm === want, { nm, want });
const mid = await W(() => { const r = MB.interiorsLive.plan().room; return [r.W / 2, r.D / 2]; });
await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [...m(mid[0], mid[1]), yawIn]);
let tag = '';
for (let i = 0; i < 12; i++) { await sleep(200); tag = await W(() => MB.interiorsLive.prompt()); if (tag) break; }
check('stepping in shows the place\'s name', tag === want, tag);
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
