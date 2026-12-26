// The works in the app (js/works-plan.js, js/works-live.js): each type on a new lot stands where its plan puts it, with its
// drives, vehicles and yard furniture on the lot, a way in from the street, and its own rooms behind its own doors;
// saved, loaded and undone it holds.
//   node tests/works-app.mjs [--only boat-shop,nec-sign-shop] [--rooms 0] [--shots dir [--views top,oblique,front,in]]
import path from 'path';
import { boot } from './harness.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, dir = arg('shots', ''), rooms = arg('rooms', '1') !== '0', views = arg('views', 'top,oblique,front,in').split(',');
const TYPES = arg('only', 'boat-shop,boatbuilder,boat-storage,northeast-colonial-garage,nec-oil-company,nec-oil-depot,nec-sign-shop,nec-sign-works,nec-contractor,nec-construction-company,nec-stone-dealer,nec-stone-yard').split(',');
const t = await boot('works-app-' + TYPES[0]), { page, open, check } = t, W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(([rooms]) => {
  if (!rooms) MB.roomBake.enabled = false;
  const w = MB.doc.newWorld('works'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => { for (const [i, a] of [0, 0.6].entries()) { const x = i * 500, y = i * -320, c = Math.cos(a), s = Math.sin(a); MB.roads.addRoad({ kind: 'free', x: x - 150 * c, y: y - 150 * s }, { kind: 'free', x: x + 150 * c, y: y + 150 * s }, null, 'street'); } });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'industrial', 'medium', { biome: 'northeast-colonial' }); });
}, [rooms]);
await sleep(2500);
await W((types) => {
  const B = MB.buildings; MB.doc.transact('types', () => { let i = 0; for (const b of MB.doc.list('buildings').slice()) { if (!b.lot) continue; const ty = types[i++ % types.length]; if (i > Math.max(4, types.length * 2)) { MB.doc.remove('buildings', b.id); continue; } if (b.buildingType !== ty) MB.doc.update('buildings', b.id, { buildingType: ty, resolved: undefined }); } });
  MB.doc.transact('resolve', () => { for (const b of MB.doc.list('buildings').slice()) { const q = Object.assign({}, b, { lotPlan: true }), r = B.resolve(q); if (r) MB.doc.update('buildings', b.id, { lotPlan: true, resolved: r }); } });
}, TYPES);
await sleep(2000);
const state = () => W((types) => {
  const B = MB.buildings, F = MB.furniture, o = [];
  for (const b of MB.doc.list('buildings')) {
    if (!types.includes(b.buildingType) || !b.resolved || !b.lot) continue;
    const type = B.type(b.buildingType), lot = MB.doc.get('lots', b.lot), f = B.frontFrame(lot), e = f.ext(lot.polygon), L = b.resolved.lot, bad = [], y = F.yard(b);
    const q = { id: b.id, type: b.buildingType, size: [e.u1 - e.u0, e.v1].map(Math.round).join('x'), works: (L && L.works) || null, inside: b.interior && b.interior.recipe + '/' + b.interior.venue, bad };
    if (L && L.works && y) {
      if (L.works !== type.works) bad.push('another works');
      const x = f.ext(b.resolved.footprint); if ([x.u0 - L.building[0], x.v0 - L.building[1], x.u1 - L.building[2], x.v1 - L.building[3]].some((v) => Math.abs(v) > 0.05)) bad.push('the building is not where its plan has it');
      const off = (u, v) => { const p = y.world(u, v); return !MB.geom.pointInPoly(lot.polygon, ...p) && MB.geom.nearestOnPoly([...lot.polygon, lot.polygon[0]], ...p).d > 0.25; };
      for (const p of y.props) { const hu = (p.along ? p.w : p.len) / 2, hv = (p.along ? p.len : p.w) / 2; if ([[-1, -1], [1, 1], [-1, 1], [1, -1]].some(([a, c]) => off(p.u + a * hu, p.v + c * hv))) bad.push('a ' + p.t + ' off the lot'); if (p.u + hu > L.building[0] + 0.05 && p.u - hu < L.building[2] - 0.05 && p.v + hv > L.building[1] + 0.05 && p.v - hv < L.building[3] - 0.05) bad.push('a ' + p.t + ' in the building'); }
      const got = MB.view3d.openingsOf(b), at = got && MB.interiors && MB.interiors.fromBuilding && MB.interiors.fromBuilding(b, got.wins, b.resolved.floorHeight || type.floorHeight), box = MB.interiorKinds.roomBox(b);
      const big = got ? got.wins.filter((w) => w.role === 2.8 || w.role === 2.9).length : 0; if (big < 1) bad.push('no big door'); q.doors = big;
      if (at) { const n = (at.room.bays || at.room.windows.filter((w) => w.overhead)).length; q.room = [at.room.W, at.room.D, at.room.H].join(' x '); if (at.room.recipe !== 'works') bad.push('its room is a ' + at.room.recipe); if (n !== big) bad.push(`${n} of its ${big} big doors inside`); if (box && (Math.abs(box.W - at.room.W) > 0.05 || Math.abs(box.D - at.room.D) > 0.05 || Math.abs(box.doorX - at.room.door.x) > 0.1)) bad.push('the room is not the one the outside knows'); }
      else if (MB.interiors && MB.interiors.fromBuilding) bad.push('no room inside');
      const pl = MB.access.list().find((p) => p.id === 'yard:' + b.id); q.ways = pl ? (pl.entries || []).length : 0;
    }
    o.push(q);
  }
  return o;
}, TYPES);
await W(() => MB.interiorsLive.load()); await W(() => MB.view3d.setMode('full')); await sleep(4000);
const a = await state(); console.log(a.map((q) => JSON.stringify(q)).join('\n'));
const plan = a.filter((q) => q.works);
check('most new works have their whole lot laid out', plan.length >= Math.max(1, a.length * 0.75), [plan.length, a.length]);
check('each as its plan has it: building, doors, vehicles, room', plan.every((q) => !q.bad.length), plan.filter((q) => q.bad.length).map((q) => q.type + ': ' + q.bad.slice(0, 3).join('; ')));
check('each is reached from the street', plan.every((q) => q.ways), plan.filter((q) => !q.ways).map((q) => q.type));
if (dir) {
  const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && !MB.worksLive.stats().busy)) break; } await sleep(700); };
  for (const type of TYPES) {
    const q = plan.find((p) => p.type === type); if (!q) { console.log('no lot for', type); continue; }
    const c = await W((id) => { const b = MB.doc.get('buildings', id), y = MB.furniture.yard(b), L = b.resolved.lot, m = y.world((L.room[0] + L.room[1]) / 2, L.room[2] / 2), f = y.world((L.room[0] + L.room[1]) / 2, -1); return [m, (Math.atan2(m[1] - f[1], m[0] - f[0]) * 180) / Math.PI, f]; }, q.id);
    for (const [name, at, d, yaw, pitch] of [['top', c[0], 74, 0, -82], ['oblique', c[0], 58, 35, -30], ['front', c[0], 40, -14, -11], ['back', c[0], 50, 160, -28]]) {
      if (!views.includes(name)) continue;
      await W(([x, y, d, yw, p]) => MB.view3d.lookAt(x, y, d, yw, p), [at[0], at[1], d, 90 - c[1] + yaw, pitch]);
      await settle(); await page.screenshot({ path: path.join(dir, `works-${type}-${name}.png`) });
    }
    console.log(type, JSON.stringify(await W(() => MB.worksLive.stats())));
  }
}
// inside: walked into by its door, its own rooms standing, looked at from the door, from the bay and from the back
if (views.includes('in') && rooms) {
  const until = async (fn, ms = 60000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (await W(fn)) return true; await sleep(250); } return false; };
  { const q = plan[0], p = await W((id) => MB.doc.get('buildings', id).resolved.lot.doorAt, q.id); await W(([x, y]) => MB.view3d.lookAt(x, y, 60, 0, -50), p); await sleep(800); await until(() => !MB.view3d.pending()); }
  await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk'); await until(() => MB.walk.state === 'placing', 8000);
  { const b = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; }); await page.mouse.move(...b); await sleep(400); await page.mouse.click(...b); await until(() => MB.walk.state === 'walking', 8000); await W(() => MB.walk.setView('first')); }
  for (const type of TYPES) {
    const q = plan.find((p) => p.type === type); if (!q) continue;
    const at = await W((id) => { const b = MB.doc.get('buildings', id), I = MB.interiors, r = I.fromBuilding(b, MB.view3d.openingsOf(b).wins, b.resolved.floorHeight || MB.buildings.type(b.buildingType).floorHeight), R = r.room, big = (R.bays || R.windows.filter((w) => w.overhead).map((w) => ({ x: (w.a + w.b) / 2 })))[0], m = (x, y) => I.toMap(r.frame, x, y, 0), f = r.frame, yaw = (dx, dy) => Math.atan2(f.u[0] * dx + f.n[0] * dy, f.u[1] * dx + f.n[1] * dy);
      return [['front', m(R.door.x, -3), yaw(0, 1)], ['door', m(R.door.x, 0.9), yaw(0, 1)], ['bay', m(big.x + (big.x > R.W / 2 ? -1 : 1) * 2, 0.8), yaw(big.x > R.W / 2 ? -0.25 : 0.25, 1)], ['deep', m(big.x, R.D * 0.72), yaw(0, -1)]]; }, q.id);
    await W(([x, y]) => MB.walk.goTo(x, y), at[0][1]);
    let st = null; for (let i = 0; i < 120; i++) { if (await W((id) => { const c = MB.interiorsLive.current(); return !!c && c.id === id; }, q.id)) { st = await W(() => { const p = MB.interiorsLive.plan(); return { venue: p.room.venue, pieces: p.pieces.length, stands: (p.stands || []).map((s) => s.what) }; }); break; } await sleep(400); }
    check(`${type}: its own rooms inside`, !!st && st.venue === 'place:' + q.works, st);
    if (dir) for (const [name, [x, y], yaw] of at) { await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.06); }, [x, y, yaw]); await sleep(1600); await page.screenshot({ path: path.join(dir, `works-${type}-in-${name}.png`) }); }
  }
  await W(() => MB.walk.stop());
}
const key = (l) => JSON.stringify(l.map((q) => [q.id, q.works, q.size, q.inside]).sort());
await W(() => MB.doc.load(JSON.parse(JSON.stringify(MB.doc.save ? MB.doc.save() : MB.doc.world)))); await sleep(3000);
check('saved and opened again, the same lots', key(a) === key(await state()), 0);
await t.done();
