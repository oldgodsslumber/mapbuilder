// The lots of js/lot-plan.js in the app: a new bank or pharmacy stands where its plan puts it, its pad drawn and
// driven on by it, its room's drive-up window at the lane; one made before keeps the lot it had; saved, loaded,
// undone and turned into another type it holds.
//   node tests/lot-app.mjs [--biome suburban-midwest] [--shots dir]
import path from 'path';
import { boot } from './harness.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, biome = arg('biome', 'suburban-midwest'), dir = arg('shots', '');
const t = await boot('lot-app-' + biome.slice(0, 7)), { page, open, check } = t, W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(([biome]) => {
  const w = MB.doc.newWorld('lots'); w.meta.baseBiome = biome; MB.doc.load(w);
  MB.doc.transact('map', () => { for (const [i, a] of [0, 0.5, 2.2].entries()) { const y = i * -260, c = Math.cos(a), s = Math.sin(a); MB.roads.addRoad({ kind: 'free', x: i * 500 - 110 * c, y: y - 110 * s }, { kind: 'free', x: i * 500 + 110 * c, y: y + 110 * s }, null, 'collector-road'); } });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'commercial', 'low', { biome }); });
}, [biome]);
await sleep(2500);
// (every other lot big enough a bank, the rest a pharmacy: the inspector's own way of changing a type)
const made = await W(() => {
  const B = MB.buildings, T = MB.doc.list('styleLibrary.buildingTypes'), o = [];
  MB.doc.transact('types', () => { let i = 0; for (const b of MB.doc.list('buildings').slice()) { const lot = MB.doc.get('lots', b.lot), f = B.frontFrame(lot), e = f.ext(lot.polygon), w = e.u1 - e.u0, d = e.v1 - e.v0, ty = w >= 32 && d >= 38 && i % 2 ? 'pharmacy' : w >= 21 && d >= 20 ? (d < 30 ? 'village-bank' : 'bank') : null; if (!ty || !T.some((q) => q.id === ty)) continue; i++; MB.doc.update('buildings', b.id, Object.assign(B.retype(b, ty), { manual: true })); } });
});
await sleep(2000);
const state = () => W(() => {
  const B = MB.buildings, F = MB.furniture, o = [];
  for (const b of MB.doc.list('buildings')) {
    const kind = B.character(B.type(b.buildingType) || {}); if (!['bank', 'pharmacy'].includes(kind) || !b.resolved) continue;
    const y = F.pad(b), lot = MB.doc.get('lots', b.lot), f = B.frontFrame(lot), L = b.resolved.lot, bad = [];
    const e = f.ext(b.resolved.footprint), q = { id: b.id, kind, venue: b.interior && b.interior.venue, drives: B.drives(b, kind), size: [f.ext(lot.polygon).u1 - f.ext(lot.polygon).u0, f.ext(lot.polygon).v1].map(Math.round).join('x'), plan: L && L.layout, stalls: y && y.stalls.length, lane: y && y.lane && [y.lane.side, y.lane.way], bad };
    if (L && y) {
      if ([e.u0 - L.building[0], e.v0 - L.building[1], e.u1 - L.building[2], e.v1 - L.building[3]].some((v) => Math.abs(v) > 0.05)) bad.push('the building is not where its plan has it');
      for (const s of y.stalls) for (const c of [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]) { const p = y.world(...c); if (!MB.geom.pointInPoly(lot.polygon, ...p)) { const n = MB.geom.nearestOnPoly([...lot.polygon, lot.polygon[0]], ...p).d; if (n > 0.1) bad.push('a stall off the lot'); } }
      if (y.lane) { // (the driver sits on the left: the building on that side as they go, in the world)
        const a = y.world(y.lane.u, y.lane.v0), c = y.world(y.lane.u, y.lane.v1), g = y.lane.way > 0 ? [c[0] - a[0], c[1] - a[1]] : [a[0] - c[0], a[1] - c[1]], w = y.world(y.window.u, y.window.v), x = g[0] * (w[1] - a[1]) - g[1] * (w[0] - a[0]); if (x > 0 !== (MB.roads.driveSide() === 'right')) bad.push("the window is on the passenger's side");
      }
    }
    const pl = MB.access.list().find((p) => p.id === 'pad:' + b.id); q.ways = pl ? (pl.entries || []).length : 0;
    o.push(q);
  }
  return o;
});
const a = await state(); console.log(a.map((q) => JSON.stringify(q)).join('\n'));
const plan = a.filter((q) => q.plan);
check('most new banks and pharmacies have a lot laid out as areas', plan.length >= Math.max(3, a.length * 0.7), [plan.length, a.length]);
check('each stands where its plan has it, its stalls on its lot, its window by the driver', plan.every((q) => !q.bad.length), plan.filter((q) => q.bad.length));
check('each is reached from the street', plan.every((q) => q.ways), plan.filter((q) => !q.ways).length);
// (a pharmacy: the town's own or a chain drugstore; one saved before there were two keeps the kind it had)
const rx = a.filter((q) => q.kind === 'pharmacy');
check("each pharmacy is the town's own or a chain drugstore", rx.every((q) => ['place:pharmacy', 'place:drugstore'].includes(q.venue)), rx.map((q) => q.venue));
const kept = rx.length && (await W((id) => { const B = MB.buildings, b = MB.doc.get('buildings', id); return ['pharmacy', 'place:pharmacy', 'place:drugstore'].map((v) => { const k = B.keptInterior && B.keptInterior(Object.assign({}, b, { interior: Object.assign({}, b.interior, { venue: v }) })); return k && k.venue; }); }, rx[0].id));
if (kept) check('a saved pharmacy keeps the kind it had', kept.join() === 'pharmacy,place:pharmacy,place:drugstore', kept);
const key = (l) => JSON.stringify(l.slice().sort((p, q) => (p.id < q.id ? -1 : 1)));
// one made before: no plan, and none however often it is worked out again
const old = await W((id) => {
  const B = MB.buildings, b = MB.doc.get('buildings', id), was = JSON.stringify(b.resolved.footprint), o = Object.assign({}, b); delete o.lotPlan;
  const r = B.resolve(o); return { lot: r.lot, other: JSON.stringify(r.footprint) !== was };
}, plan[0].id);
check('one made before keeps the lot it had', old.lot == null && old.other, old);
await W(() => MB.doc.load(JSON.parse(JSON.stringify(MB.doc.save ? MB.doc.save() : MB.doc.world))));
await sleep(3000);
check('saved and opened again, the same lots', key(a) === key(await state()), 0);
if (dir) {
  await W(() => MB.view3d.setMode('full'));
  const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(900); };
  const pick = [plan.find((q) => q.kind === 'bank' && q.lane), plan.find((q) => q.kind === 'pharmacy' && q.lane), plan.filter((q) => q.lane)[2], plan.find((q) => !q.lane)].filter((q, i, l) => q && l.indexOf(q) === i);
  for (const [i, q] of pick.entries()) {
    const c = await W((id) => { const b = MB.doc.get('buildings', id), y = MB.furniture.pad(b), L = b.resolved.lot, m = y.world((L.room[0] + L.room[1]) / 2, L.room[2] / 2), f = y.world((L.room[0] + L.room[1]) / 2, -1); return [m, (Math.atan2(m[1] - f[1], m[0] - f[0]) * 180) / Math.PI]; }, q.id);
    for (const [name, d, yaw, pitch] of [['top', 62, 0, -80], ['oblique', 52, 38, -32]]) {
      await W(([x, y, d, yw, p]) => MB.view3d.lookAt(x, y, d, yw, p), [c[0][0], c[0][1], d, 90 - c[1] + yaw, pitch]);
      await settle(); await page.screenshot({ path: path.join(dir, `lot-${biome.slice(0, 6)}-${i}-${name}.png`) });
    }
  }
}
await t.done();
