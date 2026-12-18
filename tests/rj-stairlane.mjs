// Stair lanes (RURAL_JAPAN_PACKS_PLAN.md, Fishing Port Towns; footpath type 'stair-lane',
// view3d.js stairLane): concrete steps up a painted hillside (each leg's tread run set by its
// slope), each tread's top above the ground
// along its whole run (no bank showing through), risers no taller than about 0.2 m, a handrail
// down the middle; lots keep clear of the lane; with houses on, lots down both sides of it face
// the steps (Pa.laneLots); nothing clashes. Shots rj-stairlane-*.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-stairlane');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(800); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('stairlane');
  w.meta.baseBiome = 'rj-port';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  MB.terrain.ensure();
  // a steep hill north of the shore street
  for (let k = 0; k < 10; k++) MB.terrain.brush('raise', 0, 140, 110, 2);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -150, y: 0 }, { kind: 'free', x: 150, y: 0 }, null, 'jp-street');
    MB.doc.add('footpaths', { id: 'f-stairs', pathType: 'stair-lane', points: [[0, 8], [0, 60], [14, 96]] });
  });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) MB.zones.setZone(s.id, 1, 'residential', 'low', { biome: 'rj-port' }); });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(10));
await W(() => MB.view3d.lookAt(4, 50, 40, 200, -22));
await settle();
const st = await W(() => {
  const f = MB.doc.get('footpaths', 'f-stairs'), T = MB.view3d.stairsOf(f);
  let maxRise = 0, under = 0, climb = 0;
  for (let i = 0; i < T.length; i++) {
    if (i) maxRise = Math.max(maxRise, Math.abs(T[i].top - T[i - 1].top));
    if (T[i].top < Math.max(...T[i].ground) + 0.02) under++;
  }
  climb = T[T.length - 1].top - T[0].top;
  // lots clear of the lane: no lot's outline crosses its corridor
  const cor = MB.paths.corridor(f, 0);
  const lotsOn = MB.doc.list('lots').filter((l) => cor.some((ring) => l.polygon.some((p) => MB.poly.inShape({ polygon: ring, holes: [] }, p[0], p[1])))).length;
  return { treads: T.length, maxRise: Math.round(maxRise * 1000) / 1000, under, climb: Math.round(climb * 10) / 10, drawn: MB.view3d.stats.stairTreads || 0, lotsOn };
});
console.log(JSON.stringify(st));
check('the stair lane climbs the hill in treads, each leg\'s run set by its slope', st.treads > 60 && st.climb > 5 && st.drawn >= st.treads, st);
check('no riser taller than 0.22 m, no tread below the ground along its run', st.maxRise <= 0.22 && st.under === 0, st);
check('lots keep clear of the stair lane', st.lotsOn === 0, st);
await shot('rj-stairlane.png');
await W(() => MB.view3d.lookAt(2, 40, 9, 160, -18));
await settle();
await shot('rj-stairlane-close.png');
// houses along the lane (path.houses, features.js Pa.laneLots): lots down both sides facing the
// steps, beyond the street's lots, each with a house whose front looks at the lane, no driveway
await W(() => MB.doc.transact('houses', () => MB.doc.update('footpaths', 'f-stairs', { houses: { use: 'residential', density: 'low' } })));
await sleep(1500);
const hs = await W(() => {
  const D = MB.doc, f = D.get('footpaths', 'f-stairs'), P = MB.poly, G = MB.geom;
  const lane = D.list('lots').filter((l) => l.lane && l.lane.path === 'f-stairs'), street = D.list('lots').filter((l) => !l.lane);
  const cor = MB.paths.corridor(f, 0);
  let built = 0, facing = 0, overlap = 0, onLane = 0, drive = 0, sides = new Set();
  for (const l of lane) {
    for (const o of street) if (P.intersect([{ polygon: l.polygon }], [{ polygon: o.polygon }], 1).length) overlap++;
    if (cor.some((ring) => l.polygon.some((p) => MB.poly.inShape({ polygon: ring.polygon || ring, holes: [] }, p[0], p[1])))) onLane++;
    sides.add(l.id.slice(-2, -1));
    const b = MB.buildings.onLot(l.id);
    if (!b || !b.resolved || !b.resolved.footprint.length) continue;
    built++;
    const fp = b.resolved.footprint, c = fp.reduce((a, p) => [a[0] + p[0] / fp.length, a[1] + p[1] / fp.length], [0, 0]);
    const n = G.nearestOnPoly(f.points, c[0], c[1]), d = [n.x - c[0], n.y - c[1]], dl = Math.hypot(d[0], d[1]) || 1, fd = b.resolved.frontDir;
    if (fd && (fd[0] * d[0] + fd[1] * d[1]) / dl > 0.7) facing++;
    const dr = MB.furniture.dress(b);
    if ((dr && dr.drive) || b.resolved.garage) drive++;
  }
  return { lane: lane.length, built, facing, overlap, onLane, drive, sides: [...sides], types: [...new Set(lane.map((l) => (MB.buildings.onLot(l.id) || {}).buildingType))] };
});
console.log(JSON.stringify(hs));
check('a stair lane with houses lays out lots down both sides of itself, each built on', hs.lane >= 4 && hs.sides.length === 2 && hs.built >= hs.lane * 0.75, hs);
check('the houses face the steps, have no driveway, and their lots keep off the street\'s lots and the lane', hs.facing >= hs.built * 0.9 && hs.drive === 0 && hs.overlap === 0 && hs.onLane === 0, hs);
await W(() => MB.view3d.lookAt(4, 62, 45, 215, -28));
await settle();
await shot('rj-stairlane-houses.png');
await W(() => MB.view3d.lookAt(0, 48, 12, 0, -12));
await settle();
await shot('rj-stairlane-houses-close.png');
const a = await clashAudit(page);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
check('no console errors', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
