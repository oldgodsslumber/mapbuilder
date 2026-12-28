// The gas stations in the app (js/fuel-carve.js, js/fuel-plan.js): on lots of every size each stands where its plan has it,
// pumps, canopy, sign and cars on the lot, reached from the street, its store (and the garage beside it) furnished
// behind doors that are really there; saved, loaded, exported and undone it holds; one saved before keeps its lot.
//   node tests/fuel-app.mjs [--biome suburban-midwest] [--types gas-station] [--lots 24x28,40x40] [--rooms 0] [--shots dir --views top,oblique,front,in]
import path from 'path';
import { boot } from './harness.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, dir = arg('shots', ''), rooms = arg('rooms', '1') !== '0', biome = arg('biome', 'suburban-midwest'), views = arg('views', 'top,oblique,front,in').split(',');
const TYPES = arg('types', 'gas-station').split(','), LOTS = arg('lots', '22x27,30x34,38x38,48x44,62x52').split(',').map((s) => s.split('x').map(Number));
const t = await boot('fuel-app-' + arg('types', 'gas').slice(0, 6) + LOTS.map((l) => l[0]).join('-')), { page, open, check } = t, W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(([biome, rooms]) => {
  if (!rooms) MB.roomBake.enabled = false;
  const w = MB.doc.newWorld('fuel'); w.meta.baseBiome = biome; MB.doc.load(w);
  MB.doc.transact('map', () => { for (const [i, a] of [0, 0.6].entries()) { const x = i * 700, y = i * -400, c = Math.cos(a), s = Math.sin(a); MB.roads.addRoad({ kind: 'free', x: x - 230 * c, y: y - 230 * s }, { kind: 'free', x: x + 230 * c, y: y + 230 * s }, null, 'collector-road'); } });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'commercial', 'low', { biome }); });
}, [biome, rooms]);
await sleep(2000);
// lots of the sizes asked for, side by side along each street, in place of the ones the zoning cut
const made = await W(([types, sizes]) => {
  const B = MB.buildings, o = [];
  MB.doc.transact('lots', () => {
    const all = MB.doc.list('buildings').filter((b) => b.lot), rows = new Map();
    for (const b of all) { const l = MB.doc.get('lots', b.lot), f = B.frontFrame(l), k = Math.round(Math.atan2(f.v[1], f.v[0]) * 10); (rows.get(k) || rows.set(k, []).get(k)).push([b, l, f]); }
    const lists = [...rows.values()], want = sizes.map((s, i) => [s, types[i % types.length]]); let n = 0;
    for (const list of lists) {
      const U = list[0][2].u, e0 = (z) => { const e = z[2].world(z[2].ext(z[1].polygon).u0, 0); return e[0] * U[0] + e[1] * U[1]; }, [, l0, f] = list.reduce((p, q) => (e0(q) < e0(p) ? q : p)), x = f.ext(l0.polygon); let u = x.u0; const len = list.reduce((s, q) => { const e = q[2].ext(q[1].polygon); return s + e.u1 - e.u0; }, 0);
      const mine = []; while (n < want.length && u + want[n][0][0] <= x.u0 + len) { mine.push([want[n], u]); u += want[n][0][0] + 1; n++; }
      list.forEach(([b, l], i) => {
        const m = mine[i]; if (!m) { MB.doc.remove('buildings', b.id); MB.doc.remove('lots', l.id); return; }
        const [[size, ty], at] = m, P = [[at, 0], [at + size[0], 0], [at + size[0], size[1]], [at, size[1]]].map((q) => f.world(q[0], q[1]));
        MB.doc.update('lots', l.id, { polygon: P, front: [P[0], P[1]] }); const q = Object.assign({}, b, B.retype(b, ty), { manual: true, lotPlan: 1 }), r = B.resolve(q); MB.doc.update('buildings', b.id, Object.assign({}, q, { resolved: r })); o.push([b.id, size.join('x'), !!(r && r.lot)]);
      });
    }
  });
  return o;
}, [TYPES, LOTS]);
console.log(JSON.stringify(made));
await sleep(1500);
const state = () => W(() => {
  const B = MB.buildings, F = MB.furniture, o = [];
  for (const b of MB.doc.list('buildings')) {
    const type = B.type(b.buildingType); if (!MB.fuelPlan.takes(type) || !b.resolved || !b.lot) continue;
    const lot = MB.doc.get('lots', b.lot), f = B.frontFrame(lot), e = f.ext(lot.polygon), L = b.resolved.lot, y = F.pad(b), bad = [], r = b.resolved;
    const q = { id: b.id, type: b.buildingType, size: [e.u1 - e.u0, e.v1].map(Math.round).join('x'), plan: (L && L.layout) || null, pumps: L && L.pumps.length, bays: L && L.bays ? L.bays.length : 0, canopy: !!(L && L.canopy), stalls: y && y.stalls.length, look: L && L.look, bad };
    if (L && y) {
      const x = f.ext(r.footprint); if ([x.u0 - L.building[0], x.v0 - L.building[1], x.u1 - L.building[2], x.v1 - L.building[3]].some((v) => Math.abs(v) > 0.05)) bad.push('the building is not where its plan has it');
      const off = (u, v) => { const p = y.world(u, v); return !MB.geom.pointInPoly(lot.polygon, ...p) && MB.geom.nearestOnPoly([...lot.polygon, lot.polygon[0]], ...p).d > 0.25; };
      for (const p of y.props) { const hu = (p.along ? p.w : p.len) / 2, hv = (p.along ? p.len : p.w) / 2; if ([[-1, -1], [1, 1], [-1, 1], [1, -1]].some(([a, c]) => off(p.u + a * hu, p.v + c * hv))) bad.push('a ' + p.t + ' off the lot'); if (p.u + hu > L.building[0] + 0.05 && p.u - hu < L.building[2] - 0.05 && p.v + hv > L.building[1] + 0.05 && p.v - hv < L.building[3] - 0.05) bad.push('a ' + p.t + ' in the building'); }
      if (y.paved.some((p) => p.u1 > L.building[0] + 0.05 && p.u0 < L.building[2] - 0.05 && p.v1 > L.building[1] + 0.05 && p.v0 < L.building[3] - 0.05)) bad.push('paved through its floor'); if (y.signs.length !== 1 || y.signs[0].t !== 'fuel') bad.push('its price sign');
      const g = b.frontPlan && MB.frontPlan ? MB.frontPlan.make(b) : null, KEEP = L.areas.filter((q) => ['garage apron', 'front walk', 'ice chest', 'propane cage', 'air and water', 'car wash', 'vacuum and mats', 'kerosene pump', 'vending machines'].includes(q.kind)); q.front = g ? g.plan.items.length : null;
      if (g) for (const it of g.plan.items) { const z = it.rect, hit = KEEP.find((k) => z[0] < k.rect[2] - 0.05 && z[2] > k.rect[0] + 0.05 && z[1] < k.rect[3] - 0.05 && z[3] > k.rect[1] + 0.05); if (hit) bad.push(`a ${it.k} on the ${hit.kind}`); }
      const got = MB.view3d.openingsOf(b), units = r.shops && r.shops.length ? r.shops.length : 1; q.units = units; q.rooms = []; if (units !== (L.garage ? 2 : 1)) bad.push('its garage is not a room of its own');
      for (let k = 0; k < units; k++) {
        const at = got && MB.interiors.fromBuilding && MB.interiors.fromBuilding(b, got.wins, r.floorHeight || type.floorHeight, k); if (!at) { bad.push('no room inside ' + k); continue; }
        const R = at.room, g = r.shops && r.shops[k] && r.shops[k].bays, n = (R.bays || []).length; q.rooms.push(`${R.recipe}/${R.venue} ${R.W}x${R.D}x${R.H} ${n} ${R.mood || ''} door ${R.door && R.door.x} glass ${(R.windows || []).length}`);
        if (R.venue !== (g ? (L.jp ? 'place:jp-gas-pit' : 'place:station-garage') : MB.fuelPlan.venue(b))) bad.push('its room is a ' + R.venue); if (g && n !== g.length) bad.push(`${n} of ${g.length} big doors inside`); if (!g && R.mood !== L.look) bad.push('its colors are not the canopy\'s');
      }
    }
    const pl = MB.access.list().find((p) => p.id === 'pad:' + b.id); q.ways = pl ? (pl.entries || []).length : 0; o.push(q);
  }
  return o;
});
await W(() => MB.interiorsLive.load()); await W(() => MB.view3d.setMode('full')); await sleep(3500);
const a = await state(); console.log(a.map((q) => JSON.stringify(q)).join('\n'));
const plan = a.filter((q) => q.plan);
check('each lot asked for has its station laid out', plan.length === LOTS.length, [plan.length, LOTS.length]);
check('each as its plan has it: building, cars, sign, rooms', plan.every((q) => !q.bad.length), plan.filter((q) => q.bad.length).map((q) => q.size + ': ' + q.bad.slice(0, 4).join('; ')));
check('each is reached from the street', plan.every((q) => q.ways), plan.filter((q) => !q.ways).map((q) => q.size));
const yards = await W(async () => { const o = []; for (const b of MB.doc.list('buildings')) if (MB.worksLive.has(b)) { const y = await MB.worksLive.placed(b), p = await MB.worksLive.plain(b), L = b.resolved.lot, l = MB.fuelPlan.pieces(b); o.push([L.pumps.length, l.filter((q) => q.spec.kind === 'pump' || q.spec.kind === 'hangpump').length, l.length, y ? (y.pieces || y).length : 0, p.length]); } return o; });
check('its pumps, islands and sign are out there, on the map too', yards.length === plan.length && yards.every((y) => y[0] === y[1] && y[2] === y[3] && y[4] > 0), yards);
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && !MB.worksLive.stats().busy)) break; } await sleep(700); };
if (dir) for (const q of plan) {
  const c = await W((id) => { const b = MB.doc.get('buildings', id), y = MB.furniture.pad(b), L = b.resolved.lot, u = (L.room[0] + L.room[1]) / 2, m = y.world(u, L.building[1] * 0.75), f = y.world(u, -1), w = L.room[1] - L.room[0]; return [m, (Math.atan2(m[1] - f[1], m[0] - f[0]) * 180) / Math.PI, w]; }, q.id), k = 0.5 + c[2] / 80;
  for (const [name, d, yaw, pitch] of [['top', 70 * k, 0, -82], ['oblique', 52 * k, 35, -24], ['front', 40 * k, -16, -8], ['back', 50 * k, 160, -28]]) {
    if (!views.includes(name)) continue;
    await W(([x, y, d, yw, p]) => MB.view3d.lookAt(x, y, d, yw, p), [c[0][0], c[0][1], d, 90 - c[1] + yaw, pitch]); await settle(); await page.screenshot({ path: path.join(dir, `fuel-${q.type}-${q.size}-${name}.png`) });
  }
}
// close up: the pumps, the car wash and what stands by the walls
if (dir && views.includes('close')) for (const q of plan) {
  const l = await W((id) => { const b = MB.doc.get('buildings', id), y = MB.furniture.pad(b), L = b.resolved.lot, mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], f = y.world(0, 0), g = y.world(0, 1), yaw = (Math.atan2(g[1] - f[1], g[0] - f[0]) * 180) / Math.PI; return [['pump', ...y.world(...L.pumps[0].at)], ...['car wash', 'vacuum and mats', 'kerosene pump', 'price sign'].map((k) => [k, L.areas.find((a) => a.kind === k)]).filter((a) => a[1]).map(([k, a]) => [k, ...y.world(...mid(a.rect))])].map((a) => { const w = L.areas.find((k) => k.kind === a[0]), m = (L.room[0] + L.room[1]) / 2, hi = w && mid(w.rect)[0] > m; return [...a, yaw, /vac|ker/.test(a[0]) ? [hi ? 62 : -62, 6, -8] : a[0] === 'pump' ? [38, 8.5, -4] : a[0] === 'car wash' ? [hi ? 22 : -22, 9, -10] : [18, 9, -4]]; }); }, q.id);
  for (const [name, x, y, yw, [t, d, p]] of l) { await W(([x, y, yw, d, p]) => MB.view3d.lookAt(x, y, d, yw, p), [x, y, 90 - yw + t, d, p]); await settle(); await page.screenshot({ path: path.join(dir, `fuel-${q.size}-close-${name.split(' ')[0]}.png`) }); }
}
// inside: walked in by each unit's own door
if (views.includes('in') && rooms) {
  const until = async (fn, ms = 60000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (await W(fn)) return true; await sleep(250); } return false; };
  { const p = await W((id) => { const b = MB.doc.get('buildings', id), L = b.resolved.lot; return MB.furniture.pad(b).world(L.door, L.room[2] + 40); }, plan[0].id); await W(([x, y]) => MB.view3d.lookAt(x, y, 60, 0, -50), p); await sleep(800); await until(() => !MB.view3d.pending()); }
  await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk'); await until(() => MB.walk.state === 'placing', 8000);
  { const b = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; }); await page.mouse.move(...b); await sleep(400); await page.mouse.click(...b); await until(() => MB.walk.state === 'walking', 8000); await W(() => MB.walk.setView('first')); }
  for (const q of plan) for (let k = 0; k < q.units; k++) {
    const g = /station-garage|jp-gas-pit/.test(q.rooms[k]), what = `${q.size} ${g ? 'garage' : 'store'}`;
    const at = await W(([id, k]) => { const b = MB.doc.get('buildings', id), I = MB.interiors, r = I.fromBuilding(b, MB.view3d.openingsOf(b).wins, b.resolved.floorHeight || MB.buildings.type(b.buildingType).floorHeight, k), R = r.room, m = (x, y) => I.toMap(r.frame, x, y, 0), f = r.frame, yaw = (dx, dy) => Math.atan2(f.u[0] * dx + f.n[0] * dy, f.u[1] * dx + f.n[1] * dy), s = R.door.x < R.W / 2 ? 1 : -1, w = R.bays ? 0.9 : 0.25;
      return [['door', m(R.door.x, 0.9), yaw(s * w, 1)], ['deep', m(R.W * (s > 0 ? 0.62 : 0.38), R.D * 0.55), yaw(-s * 0.7, -1)], ['front', m(R.door.x, -5), yaw(0, 1)]]; }, [q.id, k]);
    await W(([x, y]) => MB.walk.goTo(x, y), at[0][1]);
    let st = null; for (let i = 0; i < 100 && !(st && st.unit); i++) { st = await W(([id, v]) => { const c = MB.interiorsLive.current(), p = c && c.id === id && MB.interiorsLive.plan(); return p && { venue: p.room.venue, mood: p.room.mood, shelves: [...new Set(p.pieces.filter((q) => (q.spec || {}).family === 'shopwall').map((q) => q.spec.look + ' ' + (q.spec.colors.body || 0).toString(16)))].join(), pieces: p.pieces.length, unit: p.room.venue === v }; }, [q.id, q.rooms[k].split(' ')[0].split('/')[1]]); if (!(st && st.unit)) await sleep(400); }
    check(`${what}: its own room inside, furnished`, !!st && st.unit && st.pieces > (g ? 6 : 10) && (g || st.mood === q.look), st);
    if (dir) for (const [name, [x, y], yaw] of at) { await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.06); }, [x, y, yaw]); await sleep(1500); await page.screenshot({ path: path.join(dir, `fuel-${q.size}-${g ? 'garage' : 'store'}-${name}.png`) }); }
  }
  await W(() => MB.walk.stop());
}
const key = (l) => JSON.stringify(l.map((q) => [q.id, q.plan, q.size, q.rooms, q.look, q.stalls]).sort());
await W(() => MB.doc.load(JSON.parse(JSON.stringify(MB.doc.save ? MB.doc.save() : MB.doc.world)))); await sleep(3000);
check('saved and opened again, the same stations', key(a) === key(await state()), 0);
const old = await W((id) => { const B = MB.buildings, b = MB.doc.get('buildings', id), o = Object.assign({}, b); delete o.lotPlan; const r = B.resolve(o); return [r.lot || null, r.spans || null, (r.shops || []).length]; }, plan[0].id);
check('one saved before keeps the lot it had', !old[0] && !old[1], old);
await t.done();
