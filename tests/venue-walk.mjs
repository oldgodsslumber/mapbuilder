// The venue builder's walls, doors and finishes in the app itself (VENUE_ENGINE_PLAN.md phase 1): a
// shop's saved room swapped for a hand-made one, a front room of two areas and two rooms
// chained beside it (a door in a front-to-back wall, then one across). Walked with W and E, saved as a
// .mappy, reopened, edited by hand. Shots: gfx-vw-*. OUT_MAP=<folder>: the map and the room written
// there, for the Godot check.   node tests/venue-walk.mjs
import fs from 'node:fs';
import { boot } from './harness.mjs';
const RULES = fs.readFileSync(new URL('../js/venue-rules.js', import.meta.url), 'utf8');
const t = await boot('venue-walk');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, arg, ms = 20000) => { for (let i = 0; i < ms / 200; i++) { const v = await W(fn, arg); if (v) return v; await sleep(200); } return null; };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('venue walk'); w.meta.baseBiome = 'la-flats'; MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -120, y: 0 }, { kind: 'free', x: 120, y: 0 }, null, 'residential'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: 'la-flats' }); });
});
await until(() => MB.interiors && MB.doc.list('buildings').length > 0 && !MB.roomBake.stats.left && !MB.roomBake.missing().length && MB.doc.list('buildings').some((b) => b.baked), null, 90000);
await W((src) => { if (!MB.venueRules) new Function(src)(); }, RULES);
const made = await W(async () => {
  const I = MB.interiors, Bk = MB.roomBake, B = MB.buildings, T = 0.1, lib = MB.furnishMaterials.lib;
  for (const b of MB.doc.list('buildings')) {
    if (!b.baked || (b.resolved.shops && b.resolved.shops.length > 1)) continue;
    const at = I.fromBuilding(b, MB.view3d.openingsOf(b).wins, b.resolved.floorHeight || (B.type(b.buildingType) || {}).floorHeight || 3.6);
    if (!at || at.room.W < 8 || at.room.D < 8) continue;
    const p = await Bk.load(b), { W, D } = p.room, f = p.doors.find((d) => d.wall === 'front'), right = f.x < W / 2;
    // (the rooms beside: 2.8 m wide or more, on the side away from the front door, their wall between
    // the windows, never on one)
    let xw = null;
    for (let u = 2.8; u < W / 2 - 1 && xw == null; u += 0.1) { const x = +(right ? W - u - T : u).toFixed(2); if (['front', 'back'].every((s) => MB.venueRules.wallOk(p.windows, p.doors, s, x, x + T)) && Math.abs(x - f.x) > f.w / 2 + 0.6) xw = x; }
    if (xw == null) continue;
    // (the wall between them near the middle, clear of a side window too)
    let yw = null; for (let k = 0; k < 24 && yw == null; k++) { const y = +(D / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.15).toFixed(2); if (y > 3 && y < D - 3 && MB.venueRules.wallOk(p.windows, p.doors, right ? 'right' : 'left', y, y + T)) yw = y; }
    if (yw == null) continue;
    const M = right ? [0, 0, xw, D] : [xw + T, 0, W, D], sx = right ? [xw + T, W] : [0, xw];
    p.rooms = [{ id: 'front', kind: 'front', rect: M }, { id: 'near', kind: 'stock', rect: [sx[0], 0, sx[1], yw] }, { id: 'far', kind: 'office', rect: [sx[0], yw + T, sx[1], D] }];
    p.walls = [{ x0: xw, y0: 0, x1: xw + T, y1: D }, { x0: sx[0], y0: yw, x1: sx[1], y1: yw + T }];
    p.doors = [f, { wall: 'inner', wi: 1, kind: 'office', x: +((sx[0] + sx[1]) / 2).toFixed(2), w: 0.9, swing: 1 }, { wall: 'inner', wi: 0, kind: 'staff', x: +(yw - 1.4).toFixed(2), w: 0.9, swing: right ? 1 : -1 }];
    for (const d of p.doors) d.at = I.doorMid(p, d);
    const wood = Object.keys(lib).find((k) => /^floor\.wood/.test(k) && lib[k].tint), carpet = Object.keys(lib).find((k) => /^floor\.carpet/.test(k));
    const half = +(D * 0.6).toFixed(2);
    p.areas = [
      { id: 'bar', kind: 'bar', room: 0, rect: [M[0], 0, M[2], half], finish: { wall: 0xb06050, low: { color: 0x80583c, top: 1.1 }, ceiling: 0xc8b8a0, floorMat: wood, floor: 0xa87850, light: { gain: 1.3, tint: [0xffc080, 0.4] } } },
      { id: 'lounge', kind: 'lounge', room: 0, rect: [M[0], half, M[2], D], finish: { wall: 0x7098a8, floorMat: carpet, floor: 0x6080a0 } },
      { id: 'near', kind: 'storage', room: 1, rect: p.rooms[1].rect, finish: { wall: 0xe8e4d0 } }, { id: 'far', kind: 'office', room: 2, rect: p.rooms[2].rect, finish: { wall: 0xa0b890 } }];
    // (a chair in a corner of each room, away from the doors)
    const c0 = p.pieces.find((q) => !q.on && !q.flat && q.z0 < 0.05 && Math.max(q.rect[2] - q.rect[0], q.rect[3] - q.rect[1]) < 0.65), put = (x, y, zone) => { const dx = x - c0.x, dy = y - c0.y; return Object.assign({}, c0, { x, y, zone, group: null, rect: [c0.rect[0] + dx, c0.rect[1] + dy, c0.rect[2] + dx, c0.rect[3] + dy], seats: [] }); };
    const far = right ? W - 0.6 : 0.6, main = right ? 0.8 : W - 0.8;
    p.pieces = [put(main, D - 0.8, 0), put(far, 0.7, 1), put(far, D - 0.7, 2)];
    Object.assign(p, { accent: null, staff: [], targets: [], cellar: null, vestibule: null });
    const probs = [...I.problems(p).filter((q) => !/exit sign/.test(q)), ...MB.venueRules.wallHits(p)], r = await MB.media.put(await Bk.packed(MB.roomFlat.json(p)), 'application/octet-stream');
    b.baked[0].r = r.ref || r;
    const fr = at.frame, m = (x, y) => I.toMap(fr, x, y, 0), y2 = yw - 1.4, xc = p.doors[1].x, way = right ? 1 : -1;
    const yaw = (a, c) => Math.atan2(c[0] - a[0], c[1] - a[1]);
    const leg = (a, c) => { const A = m(...a), C = m(...c); return [A[0], A[1], yaw(A, C)]; };
    window.vw = { id: b.id, json: MB.roomFlat.json(p) };
    return { id: b.id, W, D, probs, fr, rooms: p.rooms.map((q) => q.rect), door: leg([f.x, -5], [f.x, 0]), up: leg([f.x, 1.2], [f.x, 3]), side: leg([xw + T / 2 - way * 1.1, y2], [xw + T / 2, y2]), across: leg([xc, yw - 1.0], [xc, yw]), look: leg([main, D - 1.8], [xw, 2]), thru: leg([xw + T / 2 - way * 1.2, 0.7], [far, 0.7]), by: leg([far - way * 1.3, 0.7], [far, 0.7]), reach: [Math.abs(xw + T / 2 - way * 1.2 - far), 1.3] };
  }
  return null;
});
check('a shop\'s saved room swapped for the test room', !!made && !made.probs.length, made && { size: [made.W, made.D], probs: made.probs });
if (!made) await t.done();

await W(() => MB.view3d.setMode('full'));
await until(() => MB.view3d.ready && !MB.view3d.pending());
const walk = async () => {
  await W(([x, y]) => MB.view3d.lookAt(x, y, 60, 0, -50), made.door); await sleep(800); await until(() => !MB.view3d.pending());
  await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk');
  await until(() => MB.walk.state === 'placing', null, 5000);
  const b = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
  // (a roof may stand where it looks: the next spot up the screen, then)
  for (const dy of [0, -120, -200, -260]) { const p = [b[0], b[1] + dy]; await page.mouse.move(...p); await sleep(400); await page.mouse.click(...p); if (await until(() => MB.walk.state === 'walking', null, 2500)) break; }
  await W(() => MB.walk.setView('first'));
};
const go = (p) => W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, p);
const where = async () => { const me = await W(() => MB.walk.where()), f = made.fr, dx = me.x - f.o[0], dy = me.y - f.o[1]; return [dx * f.u[0] + dy * f.u[1], dx * f.n[0] + dy * f.n[1]]; };
const inRoom = (p, i) => { const r = made.rooms[i]; return p[0] > r[0] && p[0] < r[2] && p[1] > r[1] && p[1] < r[3]; };
const doors = () => W(() => MB.interiorsLive.current().doors);
const seen = () => W((id) => { const o = {}; MB.view3d.walkHost().scene.getObjectByName('interior:' + id).traverse((q) => { if (/^zone:/.test(q.name)) o[q.name] = q.visible; }); return o; }, made.id);
const fwd = async (ms) => { await page.keyboard.down('w'); await sleep(ms); await page.keyboard.up('w'); await sleep(200); };
await walk();
await go(made.door);
await until((id) => { const c = MB.interiorsLive.current(); return c && c.id === id && c.pieces <= 4; }, made.id);
await go(made.up); await until((id) => { const r = MB.interiorsLive.rooms().find((q) => q.id === id); return r && r.lod === 0; }, made.id); await sleep(900);
check('standing in its front room', inRoom(await where(), 0) && (await W(() => MB.interiorsLive.plan().areas.length)) === 4, await where());
let z = await seen();
check('both side rooms stand behind their shut doors', z['zone:1'] && z['zone:2'], z);
await go(made.look); await sleep(700); await shot('gfx-vw-front.png');
// (the room designer's crosshair: a chair in the next room not picked through the wall, picked beside it)
const aim = async (p, d) => { await W(([x, y, yaw, d]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -Math.atan2(1.25, d)); }, [...p, d]); await sleep(700); return W(() => { MB.interiorsLive.design(); const a = MB.interiorsLive.designAim(); MB.interiorsLive.design(); return a; }); };
const thru = await aim(made.thru, made.reach[0]), by = await aim(made.by, made.reach[1]);
check('the designer picks no furniture through a wall, and does beside it', !(thru && thru.room === 1) && by && by.room === 1, { thru, by });
await go(made.side); await sleep(700);
await fwd(900);
check('the shut side door stops you', inRoom(await where(), 0), await where());
await go(made.side); await sleep(400); await page.keyboard.press('e'); await sleep(1400);
z = await seen();
check('E opens it', (await doors())[2] > 0.95, await doors());
await shot('gfx-vw-side-door.png');
await fwd(1700);
check('walked through the wall running front to back', inRoom(await where(), 1), await where());
await go(made.across); await sleep(500); await page.keyboard.press('e'); await sleep(1400); await fwd(1500);
z = await seen();
check('and on through the next door, into the far room', inRoom(await where(), 2), await where());
check('every room still standing', z['zone:1'] && z['zone:2'], z);
await shot('gfx-vw-far.png');

// saved, reopened, edited by hand
const again = await W(async () => {
  const blob = await MB.mappy.pack(MB.doc.world, { thumbnail: false }), { world } = await MB.mappy.unpack(new Uint8Array(await blob.arrayBuffer()));
  MB.walk.stop(); MB.doc.load(world);
  await MB.roomBake.all();
  const b = MB.doc.get('buildings', vw.id), p = await MB.roomBake.load(b), e = await MB.roomBake.load(b, null, { edits: [{ key: (p.pieces[0].role || p.pieces[0].family) + '#1', x: p.pieces[0].x + 0.2 }] });
  const back = p.doors.findIndex((d) => d.wall === 'back');
  return { shell: JSON.stringify(MB.interiors.shell(MB.roomFlat.plan(JSON.parse(vw.json))).parts['paint:#7098a8']) === JSON.stringify(MB.interiors.shell(p).parts['paint:#7098a8']), areas: p.areas.length, walls: p.walls.length, sides: p.doors.filter((d) => d.wall === 'inner').length, back, moved: +(e.pieces[0].x - p.pieces[0].x).toFixed(3), kept: e.areas.length };
});
check('saved and reopened: the same rooms, doors, areas and paint', again.shell && again.areas === 4 && again.walls === 2 && again.sides === 2, again);
check('a piece moved by hand, the areas kept', again.moved === 0.2 && again.kept === 4, again);
if (process.env.OUT_MAP) {
  fs.mkdirSync(process.env.OUT_MAP, { recursive: true });
  const o = await W(async () => { const pk = await MB.exporter.package({}); return { map: JSON.stringify(MB.doc.world), room: vw, files: pk.files.map((f) => ({ path: f.path, data: Array.from(f.data) })) }; });
  fs.writeFileSync(process.env.OUT_MAP + '/source-map.json', o.map); fs.writeFileSync(process.env.OUT_MAP + '/room.json', JSON.stringify(o.room));
  for (const f of o.files) { const q = process.env.OUT_MAP + '/' + f.path; fs.mkdirSync(q.replace(/\/[^/]*$/, ''), { recursive: true }); fs.writeFileSync(q, Buffer.from(f.data)); }
}
await t.done();
