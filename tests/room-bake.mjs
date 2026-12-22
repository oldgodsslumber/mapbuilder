// Rooms baked when placed (js/room-bake.js; ROOMS_AND_FOUNDRY_PREP_PLAN.md step 0): every shop of a
// zoned street gets its finished layout saved soon after, in the background; a layout read back is the
// one worked out; the .mappy carries it; and once saved it stays, whatever the layout code becomes,
// through a reopening, a move, an undo and hand edits, until the building is rerolled. A map saved
// before this is baked when it is opened. Walk Around stands you in the saved room.
import { boot } from './harness.mjs';
const t = await boot('room-bake');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('room bake'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -120, y: 0 }, { kind: 'free', x: 120, y: 0 }, null, 'residential'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'medium', { biome: 'northeast-colonial' }); });
  // (what a plan is, to compare: every piece, wall, door and room)
  window.mark = (p) => JSON.stringify([p.pieces.map((q) => [q.key, q.x, q.y, q.z, q.a, q.zone, q.spec, q.on ? q.on.key : 0]), p.walls, p.doors, p.rooms, p.floorMat, p.wall]);
  window.rooms = () => MB.doc.list('buildings').filter((b) => b.interior && b.baked);
  window.marks = async () => { const o = {}; for (const b of rooms()) for (const e of b.baked) o[b.id + '/' + (e.unit == null ? '' : e.unit)] = mark(await MB.roomBake.load(b, e.unit)); return o; };
});
// 1: left alone, the queue bakes them all
for (let i = 0; i < 240; i++) { await sleep(500); if (await W(() => MB.interiors && !MB.roomBake.stats.left && rooms().length > 0 && !MB.roomBake.missing().length)) break; }
const a = await W(async () => {
  const B = MB.buildings, out = { rooms: rooms().length, missing: MB.roomBake.missing().length, same: 0, off: [], bytes: 0 };
  for (const b of rooms()) for (const e of b.baked) {
    const at = MB.interiors.fromBuilding(b, MB.view3d.openingsOf(b).wins, b.resolved.floorHeight || (B.type(b.buildingType) || {}).floorHeight || 3.6, e.unit);
    if (mark(MB.interiors.plan(at.room)) === mark(await MB.roomBake.load(b, e.unit))) out.same++; else out.off.push(b.id);
    out.bytes += (await MB.media.get(e.r)).bytes.length;
  }
  out.kb = +(out.bytes / 1024 / Math.max(1, out.same)).toFixed(1); out.undo = MB.doc.historyOps().filter((o) => o.after && o.after.baked).length;
  window.before = await marks();
  return out;
});
check('every shop on the street baked by itself soon after zoning', a.rooms > 3 && !a.missing, a);
check('the saved layout is the one worked out on the page', a.same >= a.rooms && !a.off.length, a);
check('no undo step of its own', a.undo === 0, a.undo);

// 2: saved as a .mappy, opened with none of this browser's copies, and with other layout code
const b = await W(async () => {
  const blob = await MB.mappy.pack(MB.doc.world, { thumbnail: false }), { world } = await MB.mappy.unpack(new Uint8Array(await blob.arrayBuffer()));
  const I = MB.interiors, real = I.plan;
  window.realPlan = real; window.planned = 0;
  // (the code changed: every piece half a meter over, one gone)
  I.plan = (room) => { planned++; const p = real(room); p.pieces.pop(); for (const q of p.pieces) q.x += 0.5; return p; };
  MB.doc.load(world);
  await MB.roomBake.all();
  const now = await marks(), ks = Object.keys(before);
  return { n: ks.length, moved: ks.filter((k) => now[k] !== before[k]).length, planned, missing: MB.roomBake.missing().length };
});
check('reopened with the layout code changed: every room exactly as it was', b.n > 3 && b.moved === 0 && b.planned === 0 && !b.missing, b);

// 3: moved, edited by hand, undone
const c = await W(async () => {
  const D = MB.doc, Bk = MB.roomBake, r = rooms().find((q) => !(q.resolved.shops && q.resolved.shops.length > 1)), id = r.id, b0 = mark(await Bk.load(r)), out = {};
  const shifted = JSON.parse(JSON.stringify(r)); shifted.resolved.footprint = shifted.resolved.footprint.map((p) => [p[0] + 13.37, p[1] - 4.2]);
  out.moved = !!Bk.entry(shifted);
  const one = (await Bk.load(r)).pieces.find((p) => !p.on);
  const e = await Bk.load(r, null, { edits: [{ key: one.key, x: one.x + 0.3 }] });
  out.edited = Math.abs(e.pieces.find((p) => p.key === one.key).x - one.x - 0.3) < 1e-6;
  out.still = mark(await Bk.load(r)) === b0;
  const old = r.interior;
  MB.buildings.setPick(r, { recipe: old.recipe === 'diner' ? 'cafe' : 'diner' });
  out.other = !Bk.entry(D.get('buildings', id));
  await Bk.all();
  out.rebaked = !!Bk.entry(D.get('buildings', id));
  D.undo();
  out.undone = mark(await Bk.load(D.get('buildings', id))) === b0;
  MB.buildings.randomize([D.get('buildings', id)]);
  out.rerolled = !Bk.entry(D.get('buildings', id));
  D.undo();
  return out;
});
check('a building moved keeps its room; hand edits are laid over it', c.moved && c.edited && c.still, c);
check('made another place: a new room; undone: the old room back, not a new one', c.other && c.rebaked && c.undone, c);
check('rerolled: a new room', c.rerolled, c);

// 4: a map saved before this: baked as it is when opened
const d = await W(async () => {
  MB.interiors.plan = realPlan;
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  for (const q of w.buildings) delete q.baked;
  MB.doc.load(w);
  const had = MB.roomBake.missing().length;
  await MB.roomBake.all();
  const now = await marks(), ks = Object.keys(before);
  return { had, missing: MB.roomBake.missing().length, n: ks.length, off: ks.filter((k) => now[k] !== before[k]).length };
});
check('an older map: every room baked on opening, as it was', d.had > 3 && !d.missing && !d.off, d);

// 5: Walk Around stands you in the saved one
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
// (into walking the way a person does: the button, then a click on the street)
await W(() => MB.view3d.lookAt(0, 0, 60, 0, -50)); await sleep(800);
for (let i = 0; i < 40; i++) { await sleep(300); if (await W(() => !MB.view3d.pending())) break; }
await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; });
await page.mouse.move(bx[0], bx[1]); await sleep(400); await page.mouse.click(bx[0], bx[1]); await sleep(1200);
const e = await W(async () => {
  const real = MB.interiors.plan;
  MB.interiors.plan = () => { throw new Error('laid out again'); };
  const b = rooms().find((q) => (MB.view3d.buildingWins(q.id) || []).length && !(q.resolved.shops && q.resolved.shops.length > 1)), w = MB.view3d.buildingWins(b.id).find((q) => q.h >= 2 && !q.solid) || MB.view3d.buildingWins(b.id)[0];
  MB.walk.goTo(w.x + w.nx * 3, w.y + w.ny * 3);
  for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 250)); if (MB.interiorsLive.current()) break; }
  const cur = MB.interiorsLive.current(), p = MB.interiorsLive.plan(), q = cur && MB.doc.get('buildings', cur.id);
  const out = { state: MB.walk.state, cur: !!cur, same: !!p && JSON.stringify(JSON.parse(mark(p)).slice(0, 2)) === JSON.stringify(JSON.parse(mark(await MB.roomBake.load(q, cur.unit))).slice(0, 2)), ms: MB.interiorsLive.lastBuildMs };
  MB.interiors.plan = real;
  return out;
}).catch((err) => ({ err: err.message }));
check('Walk Around uses the saved room, nothing laid out again', e.cur && e.same, e);
await t.done();
