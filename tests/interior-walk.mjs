// Interiors steps 3 and 4 (INTERIORS_PLAN.md): walking up to a coffee shop (a diner inside) and a
// konbini builds the room behind their glass (js/interiors-live.js); the front door opens by itself;
// you walk in through it and bump into the furniture; E shuts and opens a door; walking away puts
// the painted room back. Shots: gfx-iw-*.
import { boot } from './harness.mjs';
const t = await boot('interior-walk');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const STREETS = [['la-flats', 'commercial', 'low'], ['tky-ekimae', 'commercial', 'low']];
await W((STREETS) => {
  const w = MB.doc.newWorld('interior walk'); w.meta.baseBiome = 'la-flats'; MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => { STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -200, y: -i * 90 }, { kind: 'free', x: 200, y: -i * 90 }, null, 'residential')); });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => { STREETS.forEach(([p, u, d], i) => { for (const s of segAt(-i * 90)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, u, d, { biome: p }); }); });
}, STREETS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < STREETS.length; i++) { await W((y) => MB.view3d.lookAt(0, y, 260, 0, -60), -i * 90); await settle(); }

// a coffee shop and a konbini: each one's front door, from the windows its facade drew
const targets = await W(() => {
  const out = {};
  for (const b of MB.doc.list('buildings')) {
    const kind = b.buildingType === 'laf-coffee-shop' ? 'diner' : b.buildingType === 'jp-konbini' ? 'konbini' : null;
    if (!kind || out[kind]) continue;
    const wins = MB.view3d.buildingWins(b.id), fd = b.resolved.frontDir;
    const door = wins.filter((w) => w.h >= 2 && w.nx * fd[0] + w.ny * fd[1] > 0.9).sort((p, q) => p.z - q.z)[0];
    if (door) out[kind] = { id: b.id, x: door.x, y: door.y, nx: door.nx, ny: door.ny, w: door.w };
  }
  return out;
});
check('a coffee shop and a konbini to walk into', targets.diner && targets.konbini, Object.keys(targets));

await W(() => { MB.walk.spawnScooter = false; });
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
await page.mouse.move(box[0], box[1]);
await sleep(400);
await page.mouse.click(box[0], box[1]);
await sleep(1200);
check('walking', (await W(() => MB.walk.state)) === 'walking');
await W(() => MB.walk.setView('first'));

for (const kind of ['diner', 'konbini']) {
  const d = targets[kind];
  if (!d) continue;
  // 6 m out from the door, looking at it
  const sx = d.x + d.nx * 6, sy = d.y + d.ny * 6, yaw = Math.atan2(-d.nx, -d.ny);
  await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [sx, sy, yaw]);
  let cur = null;
  for (let i = 0; i < 60; i++) { await sleep(250); cur = await W((id) => MB.interiorsLive.rooms().find((q) => q.id === id) || null, d.id); if (cur && cur.recipe === kind) break; }
  // (in a row of shops the one next door may be nearer from 6 m out: up to 3 m, before the door opens, this one is)
  if (cur) { await W(([x, y]) => MB.walk.goTo(x, y), [d.x + d.nx * 3, d.y + d.ny * 3]); for (let i = 0; i < 20; i++) { await sleep(250); cur = await W(() => MB.interiorsLive.current()); if (cur && cur.id === d.id) break; } }
  check(kind + ': the room is built as you come near', cur && cur.id === d.id && cur.recipe === kind && cur.pieces > 8, cur);
  if (!cur) continue;
  console.log(kind, cur.pieces + ' pieces', await W(() => MB.interiorsLive.lastBuildMs) + ' ms to build', await W(() => JSON.stringify({ steps: MB.interiorsLive.timing, work: MB.interiorsLive.buildWork, longestFrame: MB.interiorsLive.longest, slow: MB.interiorsLive.slow })));
  const longest = await W(() => MB.interiorsLive.longest);
  check(kind + ': built a little a frame (no frame over 120 ms)', longest < 120, longest);
  await sleep(1500);
  await shot(`gfx-iw-${kind}-outside.png`);
  const shut = await W(() => MB.interiorsLive.current().doors);
  check(kind + ': the front door shut while you are away', shut[0] === 0, shut);
  // walk up to the door: a sliding one opens by itself; a swing door waits for E (and E is the
  // door's, not a scooter's)
  await W(([x, y]) => MB.walk.goTo(x, y), [d.x + d.nx * 1.6, d.y + d.ny * 1.6]);
  await sleep(1600);
  const slide = await W(() => MB.interiorsLive.current().room.door.open === 'slide');
  if (!slide) {
    const still = await W(() => MB.interiorsLive.current().doors);
    check(kind + ': a swing front door stays shut until E', still[0] === 0, still);
    check(kind + ': E is the door\'s by it', await W(() => MB.interiorsLive.doorNear() && /open the door/.test(MB.interiorsLive.prompt())));
    await page.keyboard.press('e');
    await sleep(1600);
  }
  const opened = await W(() => MB.interiorsLive.current().doors);
  check(kind + (slide ? ': the sliding front door opens as you walk up' : ': E opens the swing front door'), opened[0] > 0.95, opened);
  await shot(`gfx-iw-${kind}-door.png`);
  // walk in (W held, looking in)
  await page.keyboard.down('w');
  await sleep(2600);
  await page.keyboard.up('w');
  await sleep(300);
  const me = await W(() => MB.walk.where());
  const inside = (me.x - d.x) * -d.nx + (me.y - d.y) * -d.ny;
  check(kind + ': walked in through the door', inside > 1.0, { inside: +inside.toFixed(2) });
  await shot(`gfx-iw-${kind}-inside.png`);
  // (indoors the sky's fill light is faded down, the room's own lamps light it)
  const lv = await W(() => MB.view3d.walkHost().lightLevels());
  check(kind + ': the sky fill faded indoors', lv.indoor > 0.9 && lv.hemi < 0.3, lv);
  console.log(kind, 'triangles drawn inside', await W(() => { const h = MB.view3d.walkHost(); h.renderer.render(h.scene, h.camera); return h.renderer.info.render.triangles; }));
  // look round: left and right
  for (const [k, turn] of [['left', 1.2], ['right', -1.2]]) {
    await W(([yaw]) => MB.walk.look(yaw, -0.1), [yaw + turn]);
    await sleep(500);
    await shot(`gfx-iw-${kind}-${k}.png`);
  }
  // E shuts the door behind you (you are inside, near it), E opens it
  await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw + Math.PI, 0); }, [d.x - d.nx * 1.2, d.y - d.ny * 1.2, yaw]);
  await sleep(1500);
  const pr = await W(() => MB.interiorsLive.prompt());
  check(kind + ': E prompt at the door', /E: (shut|open) the door/.test(pr), pr);
  await page.keyboard.press('e');
  await sleep(1500);
  const held = await W(() => MB.interiorsLive.current().doors);
  check(kind + ': E shuts it', held[0] < 0.05, held);
  await shot(`gfx-iw-${kind}-shut.png`);
  // walking out into the shut door: bumped back
  await W(([x, y]) => MB.walk.goTo(x, y), [d.x - d.nx * 0.9, d.y - d.ny * 0.9]);
  await page.keyboard.down('w');
  await sleep(1200);
  await page.keyboard.up('w');
  const me2 = await W(() => MB.walk.where());
  const in2 = (me2.x - d.x) * -d.nx + (me2.y - d.y) * -d.ny;
  check(kind + ': a shut door stops you', in2 > 0.1, { inside: +in2.toFixed(2) });
  await page.keyboard.press('e');
  await sleep(1500);
  const re = await W(() => MB.interiorsLive.current().doors);
  check(kind + ': E opens it again', re[0] > 0.95, re);
  // the back room (when the building is deep enough for one): from the front room up to its door,
  // E opens it (a plain door, never automatic), walk through into the kitchen or stock room
  const back = await W(() => {
    const p = MB.interiorsLive.plan(), fr = MB.interiorsLive.frame();
    if (!p.rooms || p.rooms.length < 2) return null;
    // (a door with a leaf: the back hall's way in is an open doorway)
    const i = p.doors.findIndex((d) => d.wall === 'inner' && d.kind !== 'restroom' && !d.fixed), d = p.doors[i], w = p.walls[d.wi];
    const m = (x, y) => MB.interiors.toMap(fr, x, y, 0);
    return { i, kind: p.rooms[1].kind, before: m(d.x, w.y0 - 1.1), in: m(d.x, w.y1 + 1.2), yaw: Math.atan2(fr.n[0], fr.n[1]), y1: w.y1, fr };
  });
  if (back) {
    await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [back.before[0], back.before[1], back.yaw]);
    await sleep(1200);
    const shut0 = (await W(() => MB.interiorsLive.current().doors))[back.i];
    check(kind + ': the ' + back.kind + ' door is shut till you open it', shut0 < 0.05, shut0);
    await page.keyboard.press('e');
    await sleep(1500);
    const op = (await W(() => MB.interiorsLive.current().doors))[back.i];
    check(kind + ': E opens the ' + back.kind + ' door', op > 0.95, op);
    await shot(`gfx-iw-${kind}-backdoor.png`);
    await page.keyboard.down('w');
    await sleep(2200);
    await page.keyboard.up('w');
    await sleep(300);
    const me3 = await W(() => MB.walk.where()), f = back.fr;
    const ry = (me3.x - f.o[0]) * f.n[0] + (me3.y - f.o[1]) * f.n[1];
    check(kind + ': walked into the ' + back.kind, ry > back.y1 + 0.3, { y: +ry.toFixed(2), wall: back.y1 });
    // (the shot from 1.2 m in, looking over the room)
    await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.25); }, [back.in[0], back.in[1], back.yaw]);
    await sleep(900);
    await shot(`gfx-iw-${kind}-backroom.png`);
  } else console.log(kind, 'no back room (the building is too shallow)');
  // away: the room goes, the painted one comes back
  await W(([x, y]) => MB.walk.goTo(x, y), [d.x + d.nx * 70, d.y + d.ny * 70]);
  let gone = false;
  for (let i = 0; i < 20; i++) { await sleep(250); const c = await W(() => MB.interiorsLive.current()); if (!c || c.id !== cur.id) { gone = true; break; } }
  check(kind + ': walking away puts the painted room back', gone);
}
await W(() => MB.walk.stop());
await t.done();
