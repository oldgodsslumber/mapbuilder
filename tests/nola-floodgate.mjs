// New Orleans' floodgates (NEW_ORLEANS_PACKS_PLAN.md "Levee and floodwall"): where a road or a rail
// line crosses a floodwall (fence style 'floodwall'), the wall stops for it, the road's width and a
// metre either side, and a steel gate panel stands rolled clear beside the wall on rails
// (fences.js Fe.floodgates, view3d rebuildFences); a slanting crossing opens wider; a wall nothing
// crosses stays whole; the export writes the openings.
import { boot } from './harness.mjs';
const t = await boot('nola-floodgate');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a floodwall east-west, a street straight across it, a freight line across it at a slant, and a
// second wall off on its own
await W(() => {
  const w = MB.doc.newWorld('nola-floodgate');
  w.meta.baseBiome = 'nola-shotgun';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: 0, y: -80 }, { kind: 'free', x: 0, y: 80 }, null, 'residential-street');
    MB.rail.addPath({ kind: 'free', x: 30, y: -80 }, { kind: 'free', x: 130, y: 80 }, null, { railType: 'freight', grade: 'surface', line: null });
    MB.doc.add('fences', { id: 'fw', style: 'floodwall', points: [[-120, 0], [40, 0], [160, 6]] });
    MB.doc.add('fences', { id: 'fw2', style: 'floodwall', points: [[-120, 200], [120, 200]] });
  });
});
await sleep(2500);
const got = await W(() => {
  const f = MB.doc.get('fences', 'fw'), fg = MB.fences.floodgates(f), lone = MB.fences.floodgates(MB.doc.get('fences', 'fw2'));
  const road = MB.doc.list('roads.segments')[0], rw = MB.roads.dims(road).roadway;
  const rg = fg.gates.find((g) => g.kind === 'road'), lg = fg.gates.find((g) => g.kind === 'rail');
  // no wall run passes through either opening
  const clear = fg.gates.every((g) => fg.runs.every((r) => MB.geom.nearestOnPoly(r, g.p[0], g.p[1]).d > g.w / 2 - 0.3));
  return { gates: fg.gates.length, runs: fg.runs.length, rw, road: rg && { w: rg.w, p: rg.p }, rail: lg && { w: lg.w, p: lg.p }, clear, lone: { gates: lone.gates.length, runs: lone.runs.length } };
});
console.log(JSON.stringify(got));
check('a gate where the street crosses, its width and a metre each side', got.road && Math.abs(got.road.p[0]) < 0.5 && Math.abs(got.road.w - (got.rw + 2)) < 0.3, got);
check('a gate where the rail crosses, wider for the slant', got.rail && got.rail.w > 7.2 && got.rail.w < 21, got);
check('the wall stops at both, in three runs clear of the openings', got.gates === 2 && got.runs === 3 && got.clear, got);
check('a wall nothing crosses stays whole', got.lone.gates === 0 && got.lone.runs === 1, got.lone);
await W(() => MB.view3d.setMode('full'));
await settle();
const fgN = await W(() => MB.view3d.floodgates || 0);
check('both floodgates are drawn', fgN === 2, fgN);
const ex = await W(async () => {
  const { world } = await MB.exporter.build({});
  const f = world.fences.find((x) => x.id === 'fw'), f2 = world.fences.find((x) => x.id === 'fw2');
  return { n: f && f.resolved.floodgates && f.resolved.floodgates.length, n2: f2 && f2.resolved.floodgates && f2.resolved.floodgates.length };
});
check('the export writes the openings', ex.n === 2 && ex.n2 === 0, ex);
await W((p) => MB.view3d.setCamera({ x: p[0] + 6, y: p[1], z: 1, yaw: 200, pitch: -22, dist: 34 }), got.road.p);
await settle();
await shot('nola-floodgate.png');
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
