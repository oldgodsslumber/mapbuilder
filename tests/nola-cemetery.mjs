// A New Orleans cemetery (NEW_ORLEANS_PACKS_PLAN.md "Above-ground cemetery", js/parks.js layout
// 'cemetery'): wall vaults round the block with a gate in the middle of the longest side; rows of
// family tombs facing shell aisles, a few society tombs, coping graves; the main avenue in from the
// gate and the cross avenue kept clear; no trees inside; the walls show as fences (style
// 'oven-wall') with their vault tablets drawn on the inner face.
import { boot } from './harness.mjs';
const t = await boot('nola-cemetery');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a block about 120 x 85 m
await W(() => {
  const w = MB.doc.newWorld('nola-cemetery');
  w.meta.baseBiome = 'nola-shotgun';
  MB.doc.load(w);
  MB.doc.transact('cemetery', () => MB.doc.add('greenery', { id: 'g-cem', kind: 'park', layout: 'cemetery', polygon: [[-60, -42], [60, -42], [60, 43], [-60, 43]] }));
});
await sleep(2500);
const got = await W(() => {
  const g = MB.doc.get('greenery', 'g-cem'), L = MB.parks.layout(g);
  if (!L) return null;
  const by = (k) => L.tombs.filter((t) => t.kind === k).length;
  const [gx, gy] = L.gate.c, [dx, dy] = L.gate.dir;
  // the main avenue: no tomb's centre within 2.5 m of the line in from the gate
  const onAvenue = L.tombs.filter((t) => Math.abs((t.c[0] - gx) * -dy + (t.c[1] - gy) * dx) < 2.5).length;
  // the gate is a gap in the walls
  const gap = L.walls.every((run) => MB.geom.nearestOnPoly(run, gx + dx * 1.4, gy + dy * 1.4).d > 2.2);
  const trees = MB.treegen.forArea(g).length;
  const walls = MB.parks.fences().filter((f) => f.style === 'oven-wall').length;
  return { tombs: L.tombs.length, family: by('family'), society: by('society'), coping: by('coping'), onAvenue, gap, trees, walls, gate: L.gate };
});
console.log(JSON.stringify(got));
check('the cemetery is laid out: many family tombs, a society tomb or two, coping graves', got && got.family >= 60 && got.society >= 1 && got.coping >= 5, got);
check('the avenue in from the gate is clear, the gate a gap in the walls', got && got.onAvenue === 0 && got.gap, got);
check('no trees inside the walls; the walls are oven-wall fences', got && got.trees === 0 && got.walls >= 1, got);
await W(() => MB.view3d.setMode('full'));
await settle();
const ps = await W(() => MB.view3d.parkStats);
check('the tombs, gate and vault tablets are drawn', ps && ps.tombs === got.family + got.society && ps.society === got.society && ps.coping === got.coping && ps.gates === 1 && ps.tablets > 200, ps);
await W(() => MB.view3d.setCamera({ x: 0, y: 0, z: 0, yaw: 200, pitch: -36, dist: 120 }));
await settle();
await shot('nola-cemetery.png');
// down an aisle from just inside the gate
const g0 = got.gate;
// (the first aisle runs 5.4 m in from the gate's wall; looking along it from 30 m down)
await W((g) => { const t = [-g.dir[1], g.dir[0]], x = g.c[0] + g.dir[0] * 5.4 + t[0] * 22, y = g.c[1] + g.dir[1] * 5.4 + t[1] * 22; MB.view3d.setCamera({ x, y, z: 1.6, yaw: (Math.atan2(-t[0], -t[1]) * 180) / Math.PI, pitch: -6, dist: 11 }); }, g0);
await settle();
await shot('nola-cemetery-aisle.png');
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
