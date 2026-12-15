// A Chicago neighbourhood park (CHICAGO_PACKS_PLAN.md "Park fieldhouse", js/parks.js layout
// 'fieldhouse'): a park in a Chicago pack never given a layout gets the park district's fieldhouse
// (design d-chi-fieldhouse) back from its longest side, facing in, with a raised terrace across its
// front, and concrete paths from the terrace steps to a plaza and out to the edges; no fence; no
// tree on the building, the terrace or a path; a park Open was chosen for stays plain, and so does a
// park too small; the 3D view draws the terrace and the building; the export writes the layout and
// the fieldhouse as a building.
import { boot } from './harness.mjs';
const t = await boot('chicago-fieldhouse');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a park about 150 x 110 m with no layout chosen, one the same size with Open chosen, a small one
await W(() => {
  const w = MB.doc.newWorld('chicago-fieldhouse');
  w.meta.baseBiome = 'chi-bungalow';
  MB.doc.load(w);
  MB.doc.transact('parks', () => {
    MB.doc.add('greenery', { id: 'g-fh', kind: 'park', polygon: [[-80, -60], [70, -60], [70, 50], [-80, 50]] });
    MB.doc.add('greenery', { id: 'g-open', kind: 'park', layout: 'open', polygon: [[200, -60], [350, -60], [350, 50], [200, 50]] });
    MB.doc.add('greenery', { id: 'g-small', kind: 'park', polygon: [[420, 0], [460, 0], [460, 40], [420, 40]] });
  });
});
await sleep(2500);
const got = await W(() => {
  const Pk = MB.parks, g = MB.doc.get('greenery', 'g-fh'), L = Pk.layout(g);
  const open = Pk.layout(MB.doc.get('greenery', 'g-open')), small = Pk.layout(MB.doc.get('greenery', 'g-small'));
  if (!L) return { none: true, open, small };
  const r = L.building.resolved, park = { polygon: g.polygon, holes: [] };
  const polys = [r.footprint, ...(r.sections || []).map((s) => s.footprint)];
  const inPark = polys.flat().every((p) => MB.poly.inShape(park, p[0], p[1]));
  const bc = MB.poly.centroid(r.footprint), tc = MB.poly.centroid(L.terrace.poly);
  // the terrace is in front, toward the park's middle
  const toMid = Math.hypot(tc[0] - L.c[0], tc[1] - L.c[1]) < Math.hypot(bc[0] - L.c[0], bc[1] - L.c[1]);
  const trees = MB.treegen.forArea(g);
  const onBlock = trees.filter((tr) => L.blocks.some((q) => MB.geom.pointInPoly(q, tr.x, tr.y))).length;
  const onPath = trees.filter((tr) => Pk.keepsClear(g, tr.x, tr.y)).length;
  const pathOnBuilding = L.paths.some((s) => s.polygon.some((p) => polys.some((q) => MB.geom.pointInPoly(q, p[0] - 0.01 * Math.sign(p[0] - bc[0]), p[1] - 0.01 * Math.sign(p[1] - bc[1])) && MB.geom.nearestOnPoly(q.concat([q[0]]), p[0], p[1]).d > 0.6)));
  const span = (q) => { const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return [Math.round(Math.max(...xs) - Math.min(...xs)), Math.round(Math.max(...ys) - Math.min(...ys))]; };
  return {
    kind: L.kind, inPark, toMid, paths: L.paths.length, gates: L.gates.length, fence: L.fence.length, secs: (r.sections || []).length, floors: r.floors,
    trees: trees.length, onBlock, onPath, pathOnBuilding, open, small, kindOpen: Pk.kindOf(MB.doc.get('greenery', 'g-open')), kindFh: Pk.kindOf(g),
    bc, tc, c: L.c, dir: L.terrace.dir, size: span(r.footprint), tsize: span(L.terrace.poly), back: Math.round(bc[1] - -60),
  };
});
console.log(JSON.stringify(got));
check('a Chicago park with no layout chosen gets the fieldhouse layout', got.kind === 'fieldhouse' && got.kindFh === 'fieldhouse', got);
check('the fieldhouse stands in the park with its gymnasium, back from its longest side', got.inPark && got.secs >= 1 && got.floors === 2 && got.back > 8 && got.back < 40, got);
check('a terrace across its front, toward the park\'s middle', got.toMid && got.tsize && Math.max(...got.tsize) >= 20, got);
check('paths to a plaza and out to the edges, no fence', got.paths >= 1 && got.gates >= 2 && got.fence === 0, got);
check('no tree on the building, the terrace or a path', got.trees > 10 && got.onBlock === 0 && got.onPath === 0, got);
check('Open chosen, or a park too small: no layout', got.open === null && got.kindOpen === '' && got.small === null, [got.open, got.small]);

await W(() => MB.view3d.setMode('full'));
await settle();
const ps = await W(() => MB.view3d.parkStats);
check('the terrace and the fieldhouse are drawn', ps && ps.terraces === 1 && ps.fieldhouses === 1 && !ps.bandstands, ps);
const ex = await W(async () => {
  const { world } = await MB.exporter.build({});
  const g = world.greenery.find((x) => x.id === 'g-fh'), o = world.greenery.find((x) => x.id === 'g-open');
  const fh = world.buildings.filter((b) => b.park === 'g-fh');
  return { layout: g && g.layout, openLayout: o && (o.layout || null), fh: fh.length, design: fh[0] && fh[0].designId, openings: fh[0] && fh[0].resolved.openings.length };
});
check('the export writes the layout and the fieldhouse as a building', ex.layout === 'fieldhouse' && ex.openLayout === null && ex.fh === 1 && ex.design === 'd-chi-fieldhouse', ex);

// the park from above, then the fieldhouse from its terrace side
await W(() => MB.view3d.setCamera({ x: -5, y: -5, z: 0, yaw: 200, pitch: -40, dist: 190 }));
await settle();
await shot('chicago-fieldhouse.png');
const yaw = (Math.atan2(got.dir[0], got.dir[1]) * 180) / Math.PI + 180;
await W(([b, yaw]) => MB.view3d.setCamera({ x: b[0], y: b[1], z: 5, yaw, pitch: -14, dist: 52 }), [got.bc, yaw]);
await settle();
await shot('chicago-fieldhouse-terrace.png');
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
