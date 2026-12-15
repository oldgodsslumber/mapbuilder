// A park laid out as a town common (BOSTON_PACKS_PLAN.md "The Common", js/parks.js, greenery
// layout 'common'): an iron fence round it with a gate where each path comes in, gravel paths from
// the gates to a plaza with a bandstand, a pond, an equestrian statue; no tree on a path, the plaza or
// the pond; a park too small for it stays open; turning the layout off takes it all away. The
// common's pond is a frog pond. A public garden (layout 'garden'): a lagoon down the park's long
// axis with a footbridge over its waist, a path round it, flower beds, a statue; trees keep off.
import { boot } from './harness.mjs';
const t = await boot('park-common');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a five-sided common about 240 x 180 m (Boston's is a pentagon too), and a small square
await W(() => {
  const w = MB.doc.newWorld('park-common');
  w.meta.baseBiome = 'bos-brick-rows';
  MB.doc.load(w);
  MB.doc.transact('parks', () => {
    MB.doc.add('greenery', { id: 'g-common', kind: 'park', layout: 'common', polygon: [[-120, -90], [110, -90], [130, 40], [20, 95], [-120, 70]] });
    MB.doc.add('greenery', { id: 'g-small', kind: 'park', layout: 'common', polygon: [[300, 0], [330, 0], [330, 30], [300, 30]] });
    // a public garden about 165 x 95 m, set at an angle
    MB.doc.add('greenery', { id: 'g-garden', kind: 'park', layout: 'garden', polygon: [[500, -70], [660, -30], [638, 62], [478, 22]] });
  });
});
await sleep(2500);
const got = await W(() => {
  const g = MB.doc.get('greenery', 'g-common'), L = MB.parks.layout(g), small = MB.parks.layout(MB.doc.get('greenery', 'g-small'));
  const trees = MB.treegen.forArea(g);
  const onPath = trees.filter((tr) => MB.parks.keepsClear(g, tr.x, tr.y)).length;
  // every gate is a gap in the fence: no fence run passes within a metre and a half of it
  const gapOk = L.gates.every((q) => L.fence.every((run) => MB.geom.nearestOnPoly(run, q[0], q[1]).d > 1.5));
  return { L: L && { gates: L.gates.length, paths: L.paths.length, pond: !!L.pond, statue: !!L.statue, fence: L.fence.length }, small, trees: trees.length, onPath, gapOk, c: L && L.c, pond: L && L.pond && L.pond.c, statue: L && L.statue && L.statue.c, dir: L && L.statue && L.statue.dir };
});
console.log(JSON.stringify(got));
check('the common is laid out: gates, paths, a pond, a statue, a fence', got.L && got.L.gates >= 4 && got.L.paths >= 1 && got.L.pond && got.L.statue && got.L.fence >= 3, got.L);
check('a gate at each path, a gap in the fence', got.gapOk, got.L);
check('trees stand off the paths, the plaza and the pond', got.trees > 20 && got.onPath === 0, [got.trees, got.onPath]);
check('a park too small stays open', got.small === null, got.small);
const gd = await W(() => {
  const g = MB.doc.get('greenery', 'g-garden'), L = MB.parks.layout(g);
  if (!L) return null;
  const trees = MB.treegen.forArea(g), lag = { polygon: L.pond.poly, holes: [] };
  // the lagoon runs the long way (the park's long side runs at about 14 degrees)
  const xs = L.pond.poly.map((p) => (p[0] - L.c[0]) * Math.cos(0.245) + (p[1] - L.c[1]) * Math.sin(0.245)), ys = L.pond.poly.map((p) => -(p[0] - L.c[0]) * Math.sin(0.245) + (p[1] - L.c[1]) * Math.cos(0.245));
  const long = Math.max(...xs) - Math.min(...xs), wide = Math.max(...ys) - Math.min(...ys);
  const bedsDry = L.beds.every((b) => !MB.poly.inShape(lag, b.c[0], b.c[1]));
  const bm = [(L.bridge.a[0] + L.bridge.b[0]) / 2, (L.bridge.a[1] + L.bridge.b[1]) / 2];
  return { gates: L.gates.length, beds: L.beds.length, bedsDry, statue: !!L.statue, long: Math.round(long), wide: Math.round(wide), bridgeOver: MB.poly.inShape(lag, bm[0], bm[1]), bridgeLen: Math.round(Math.hypot(L.bridge.b[0] - L.bridge.a[0], L.bridge.b[1] - L.bridge.a[1])), trees: trees.length, onPath: trees.filter((tr) => MB.parks.keepsClear(g, tr.x, tr.y)).length, inLag: trees.filter((tr) => MB.poly.inShape(lag, tr.x, tr.y)).length, c: L.c, bm, fence: L.fence.length, pondKind: L.pond.kind };
});
console.log(JSON.stringify(gd));
check('the public garden is laid out: a lagoon the long way, beds out of the water, a statue', gd && gd.pondKind === 'lagoon' && gd.long > gd.wide * 2 && gd.beds >= 4 && gd.bedsDry && gd.statue && gd.gates >= 3, gd);
check('its footbridge crosses the lagoon at the waist', gd && gd.bridgeOver && gd.bridgeLen >= 6 && gd.bridgeLen < gd.wide, gd);
check('the garden\'s trees keep off the water, the paths and the beds', gd && gd.trees > 10 && gd.onPath === 0 && gd.inLag === 0, gd);
await W(() => MB.view3d.setMode('full'));
await settle();
const ps = await W(() => MB.view3d.parkStats);
check('the bandstand, frog pond, statues, lagoon, footbridge and beds are drawn', ps && ps.bandstands === 1 && ps.frogPonds === 1 && ps.lagoons === 1 && ps.ponds === 2 && ps.statues === 2 && ps.bridges === 1 && ps.beds === gd.beds, ps);
const fences = await W(() => MB.parks.fences().length);
check('their fences are drawn with the others', fences === got.L.fence + gd.fence, fences);
// over the whole common, then the bandstand, then the statue
await W(() => MB.view3d.setCamera({ x: 0, y: 0, z: 0, yaw: 200, pitch: -38, dist: 230 }));
await settle();
await shot('park-common.png');
await W((c) => MB.view3d.setCamera({ x: c[0], y: c[1], z: 3, yaw: 30, pitch: -16, dist: 24 }), got.c);
await settle();
await shot('park-common-bandstand.png');
if (got.statue) {
  const yaw = (Math.atan2(-got.dir[0], -got.dir[1]) * 180) / Math.PI;
  await W(([s, yaw]) => MB.view3d.setCamera({ x: s[0], y: s[1], z: 3, yaw: yaw + 200, pitch: -10, dist: 14 }), [got.statue, yaw]);
  await settle();
  await shot('park-common-statue.png');
}
await W(() => MB.view3d.setCamera({ x: 570, y: -4, z: 0, yaw: 160, pitch: -40, dist: 150 }));
await settle();
await shot('park-garden.png');
await W((c) => MB.view3d.setCamera({ x: c[0], y: c[1], z: 2, yaw: 120, pitch: -14, dist: 26 }), gd.bm);
await settle();
await shot('park-garden-bridge.png');
// the layout off again: no fence, no pieces
await W(() => MB.doc.transact('park', () => MB.doc.update('greenery', 'g-common', { layout: null })));
await sleep(1500);
await settle();
const off = await W(() => ({ fences: MB.parks.fences().length, ps: MB.view3d.parkStats }));
check('turning the layout off takes it away', off.fences === gd.fence && off.ps && off.ps.bandstands === 0 && off.ps.frogPonds === 0, off);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
