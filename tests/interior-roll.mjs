// What a building is inside, rolled when it is generated (js/buildings.js B.rollInterior,
// b.interior; js/interior-kinds.js): zoning stores {use, recipe, venue, back, key} on every walk-in
// building (and none on the rest); the map saved and opened again keeps it the same (and the file
// unchanged); randomizing a building rolls it again (undo brings the old one back); a map saved
// before buildings kept their roll gets the same one on opening, with nothing to undo; the 3D view
// draws the kept back door, and the room's back exit stands in the same place (within 5 cm), or the
// layout says why not (plan.room.backPin 'own'). The inspector names the place from the roll alone.
// The 2D map marks each walk-in place's doors (shot gfx-roll-map.png).
import { boot } from './harness.mjs';
const t = await boot('interior-roll');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await W(() => { MB.roomBake.enabled = false; }); // (baking loads the interiors: here the name must come without them)
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('interior roll'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential');
    MB.roads.addRoad({ kind: 'free', x: -200, y: 160 }, { kind: 'free', x: 200, y: 160 }, null, 'residential');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const north = MB.roads.geo(s).poly[0][1] > 80;
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: north ? 'suburban-midwest' : 'northeast-colonial' });
    }
  });
});
await sleep(4000);

// 1: zoning rolled every walk-in building's interior, the same as B.rollInterior gives it now
const z = await W(() => {
  const B = MB.buildings, out = { walk: 0, none: 0, bad: [], recipes: {}, venues: 0, backs: 0 };
  for (const b of MB.doc.list('buildings')) {
    const want = B.rollInterior(b);
    if (!want) { if (b.interior) out.bad.push(['stray', b.id, b.buildingType]); else out.none++; continue; }
    out.walk++;
    if (JSON.stringify(b.interior) !== JSON.stringify(want)) out.bad.push(['differs', b.id, b.buildingType, b.interior, want]);
    out.recipes[want.recipe] = (out.recipes[want.recipe] || 0) + 1;
    if (want.venue) out.venues++;
    // (a row of shops: each shop's own door, Y.rowDoors, none kept on the roll)
    if (want.back || (b.resolved.shops && b.resolved.shops.length > 1 && MB.yard.rowDoors(b, MB.yard.ccw(b.resolved.footprint)).length)) out.backs++;
  }
  return out;
});
check('zoning stores b.interior on every walk-in building (and only on them)', z.walk >= 4 && !z.bad.length, z);
check('each kept roll names its venue kind where the trade has kinds, and most a back door', z.venues >= 1 && z.backs >= z.walk / 2, { recipes: z.recipes, venues: z.venues, backs: z.backs, walk: z.walk });

// 2: saved and opened again: the same rolls, the file unchanged
const saved = await W(() => JSON.stringify(MB.doc.world));
const rolls = (s) => Object.fromEntries(JSON.parse(s).buildings.filter((b) => b.interior).map((b) => [b.id, JSON.stringify(b.interior)]));
const R0 = rolls(saved);
await W((s) => { MB.doc.load(MB.doc.migrate(JSON.parse(s))); }, saved);
await sleep(500);
const again = await W(() => JSON.stringify(MB.doc.world));
check('the map opened again keeps every roll', JSON.stringify(rolls(again)) === JSON.stringify(R0), { before: Object.keys(R0).length, after: Object.keys(rolls(again)).length });
check('opening the saved map changes nothing in it', again === saved);

// 3: a map saved before buildings kept their roll: rolled on opening, the same ones, nothing to undo
const old = JSON.parse(saved);
for (const b of old.buildings) delete b.interior;
const oldS = JSON.stringify(old);
await W((s) => { MB.doc.load(MB.doc.migrate(JSON.parse(s))); }, oldS);
await sleep(500);
const o1 = await W(() => ({ w: JSON.stringify(MB.doc.world), undo: MB.doc.canUndo() }));
check('an old map gets the same rolls on opening', JSON.stringify(rolls(o1.w)) === JSON.stringify(R0), { got: Object.keys(rolls(o1.w)).length, want: Object.keys(R0).length });
check('filling them in is no edit to undo', !o1.undo);
await W((s) => { MB.doc.load(MB.doc.migrate(JSON.parse(s))); }, oldS);
await sleep(300);
const o2 = await W(() => JSON.stringify(MB.doc.world));
check('the old map opened twice comes out the same', JSON.stringify(rolls(o2)) === JSON.stringify(rolls(o1.w)));

// 4: randomize rolls it again; undo brings the old one back
const rr = await W(() => {
  const B = MB.buildings, b = MB.doc.list('buildings').find((q) => q.interior && q.interior.venue);
  if (!b) return null;
  const before = JSON.stringify(b.interior), id = b.id;
  let tries = 0, now = before;
  // (a few seeds: the new roll may happen to name the same kind)
  while (tries++ < 6) { B.randomize([MB.doc.get('buildings', id)]); const q = MB.doc.get('buildings', id); now = q.interior ? JSON.stringify(q.interior) : 'none'; if (now !== before) break; }
  const q = MB.doc.get('buildings', id), fresh = B.rollInterior(q);
  const key = q.interior ? q.interior.key === B.interiorKey(q) : !fresh, same = JSON.stringify(q.interior || null) === JSON.stringify(fresh);
  for (let i = 0; i < tries; i++) MB.doc.undo();
  return { before, now, key, same, back: JSON.stringify(MB.doc.get('buildings', id).interior) === before, tries };
});
check('randomize rolls the interior again (its key the new seed)', rr && rr.now !== rr.before && rr.key && rr.same, rr);
check('undo brings the old roll back', rr && rr.back, rr && rr.tries);

// 5: the inspector names the place from the roll, the interiors not loaded
const nm = await W(() => { const b = MB.doc.list('buildings').find((q) => q.interior); return { name: MB.buildings.insideName(b), loaded: !!(MB.interiors && MB.interiors.plan), recipe: b.interior.recipe, venue: b.interior.venue }; });
check('the inspector names the place from its roll alone', !!nm.name && !nm.loaded, nm);

// 6: in 3D, the kept back door drawn on the wall, and the room's back exit in the same place
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, 80, 360, 0, -70));
await settle();
await W(() => MB.interiorsLive.load());
const dd = await W(() => {
  const I = MB.interiors, Y = MB.yard, out = [];
  for (const b of MB.doc.list('buildings')) {
    if (!b.interior || !b.interior.back) continue;
    const wins = MB.view3d.buildingWins(b.id) || [], fp = Y.ccw(b.resolved.footprint), k = Y.storeDoor(b, fp)[0];
    if (!k) { out.push({ id: b.id, type: b.buildingType, drawn: false, why: 'no store door' }); continue; }
    const p = fp[k.i], q = fp[(k.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [p[0] + ((q[0] - p[0]) * k.d) / len, p[1] + ((q[1] - p[1]) * k.d) / len];
    const w = wins.find((o) => o.solid && (o.steel || o.role === 2.2) && Math.hypot(o.x - m[0], o.y - m[1]) < 0.05);
    const at = I.fromBuilding(b, wins, b.resolved.floorHeight || 3.6), row = { id: b.id, type: b.buildingType, recipe: b.interior.recipe, venue: b.interior.venue, drawn: !!w };
    if (!at) { out.push(Object.assign(row, { why: 'no room' })); continue; }
    row.pinnedVenue = at.room.venue === (b.interior.venue || undefined);
    if (at.room.backAt == null) { out.push(Object.assign(row, { why: at.backY - at.room.D > 0.45 ? 'deep' : 'not found' })); continue; }
    const plan = I.plan(at.room), ex = plan.doors.find((d) => d.wall === 'back' && d.kind === 'back' && Math.abs(d.x - at.room.backAt) < 0.05);
    row.pin = plan.room.backPin || (plan.rooms.length > 1 ? '?' : 'no back zone');
    if (ex) { const c = I.toMap(at.frame, ex.x, at.backY, 0); row.off = +Math.hypot(c[0] - m[0], c[1] - m[1]).toFixed(3); }
    out.push(row);
  }
  return out;
});
const drawn = dd.filter((q) => q.drawn), pinned = dd.filter((q) => q.off != null);
check('every kept back door is drawn on its wall (no room built)', dd.length >= 2 && drawn.length === dd.length, dd.filter((q) => !q.drawn));
check("the rooms' back exits stand where the facade's doors are (within 5 cm)", pinned.length >= 1 && pinned.every((q) => q.off < 0.05), pinned.map((q) => [q.type, q.recipe, q.pin, q.off]));
check('a room that reaches its back door takes it (or says why not)', dd.every((q) => q.off != null || q.why || q.pin === 'own' || q.pin === 'no back zone'), dd.filter((q) => q.off == null).map((q) => [q.type, q.recipe, q.why || q.pin]));
check('the room keeps the venue kind rolled with the building', dd.filter((q) => q.pinnedVenue != null).every((q) => q.pinnedVenue), dd.filter((q) => q.pinnedVenue === false));
console.log('  back doors:', JSON.stringify(dd.map((q) => [q.recipe, q.venue, q.pin || q.why, q.off])));
const one = dd.find((q) => q.off != null);
if (one) {
  // the back of it, its door drawn on the wall
  const v = await W((id) => {
    const b = MB.doc.get('buildings', id), Y = MB.yard, fp = Y.ccw(b.resolved.footprint), k = Y.storeDoor(b, fp)[0];
    const p = fp[k.i], q = fp[(k.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len;
    return [p[0] + tx * k.d, p[1] + ty * k.d, ty, -tx];
  }, one.id);
  await W(([x, y, nx, ny]) => MB.view3d.lookAt(x, y, 14, Math.atan2(-nx, -ny) * 180 / Math.PI, -12), v);
  await settle();
  await shot('gfx-roll-back.png');
}

// 7: the 2D map: each walk-in place's doors marked on its walls
await W(() => MB.view3d.setMode('off'));
await W(async () => { await MB.mapview.set(true); });
// 6: set by hand (the inspector's Inside and Back door): what the place is and its back door's spot,
// kept through Randomize, one undo step, and the room built takes it
const hp = await W(() => {
  const B = MB.buildings, Y = MB.yard, I = MB.interiors, b0 = MB.doc.list('buildings').find((q) => q.interior && q.interior.back);
  const id = b0.id, get = () => MB.doc.get('buildings', id);
  B.setPick(b0, { recipe: 'bar', venue: 'sports', back: 'mid' });
  const b1 = get(), fp = Y.ccw(b1.resolved.footprint), q = fp[(b1.interior.back.i + 1) % fp.length], len = Math.hypot(q[0] - fp[b1.interior.back.i][0], q[1] - fp[b1.interior.back.i][1]);
  const set = { recipe: b1.interior.recipe, venue: b1.interior.venue, mid: ((s) => Math.abs(b1.interior.back.d - (s ? (s.x > len / 2 ? len - s.x + len : len - s.x - s.w) / 2 : len / 2)) < 0.01)(b1.resolved.stair), drawn: Y.storeDoor(b1, fp)[0] };
  const at = I.fromBuilding(b1, MB.view3d.buildingWins(id), 3.6);
  set.room = at ? [at.room.recipe, at.room.venue] : null;
  B.randomize([b1]);
  const b2 = get(); set.afterRandom = [b2.interior.recipe, b2.interior.venue, !!(b2.interior.pick)];
  B.setPick(b2, { recipe: 'bar', venue: 'sports', back: 'none' });
  set.none = get().interior.back === null && Y.storeDoor(get(), Y.ccw(get().resolved.footprint)).length === 0;
  MB.doc.undo(); set.undo = get().interior.back !== null;
  B.setPick(get(), null); set.cleared = !get().interior.pick;
  return set;
});
check('the inspector sets what is inside by hand (a sports bar, the back door in the middle)', hp.recipe === 'bar' && hp.venue === 'sports' && hp.mid, hp);
check('the room built takes the hand pick', hp.room && hp.room[0] === 'bar' && hp.room[1] === 'sports', hp.room);
check('a hand pick is kept through Randomize', hp.afterRandom[0] === 'bar' && hp.afterRandom[1] === 'sports' && hp.afterRandom[2], hp.afterRandom);
check('no back door when set to none; undo brings it back; clearing goes back to the roll', hp.none && hp.undo && hp.cleared, hp);
const c2 = await W(() => { const b = MB.doc.list('buildings').find((q) => q.interior && q.interior.back); const fp = b.resolved.footprint; return [fp.reduce((a, p) => a + p[0], 0) / fp.length, fp.reduce((a, p) => a + p[1], 0) / fp.length]; });
await W(([x, y]) => { MB.view.cam.x = x; MB.view.cam.y = y; MB.view.cam.zoom = 9; MB.view.request(); }, c2);
await sleep(1500);
await shot('gfx-roll-map.png');
await t.done();
