// Okinawan hillside family tombs (OKINAWA_PACKS_PLAN.md, js/parks.js layout 'tombs'): turtleback
// and gabled tombs spread over a park, each with a walled forecourt; on a slope they all face
// downhill, on flat ground out to the nearest edge; they keep apart and inside the park, 3 m in;
// trees grow between them but not on them; all are drawn.
import { boot } from './harness.mjs';
const t = await boot('okinawa-tombs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('okinawa-tombs');
  w.meta.baseBiome = 'oki-village';
  MB.doc.load(w);
  const Tn = MB.terrain;
  Tn.ensure();
  // the east park on a hillside rising 12 m to the north
  Tn.ramp(90, -70, 90, 70, 80, 0, 14);
  MB.doc.transact('tombs', () => {
    MB.doc.add('greenery', { id: 'g-flat', kind: 'park', layout: 'tombs', polygon: [[-140, -45], [-30, -45], [-30, 45], [-140, 45]] });
    MB.doc.add('greenery', { id: 'g-hill', kind: 'park', layout: 'tombs', polygon: [[40, -45], [140, -45], [140, 45], [40, 45]] });
  });
});
await sleep(2500);
const got = await W(() => {
  const G = MB.geom, P = MB.poly, res = {};
  for (const id of ['g-flat', 'g-hill']) {
    const g = MB.doc.get('greenery', id), L = MB.parks.layout(g);
    if (!L) { res[id] = null; continue; }
    const T = L.okTombs, ring = g.polygon.concat([g.polygon[0]]);
    // flat: each faces out to its nearest edge (within 30 degrees)
    const outward = T.filter((q) => { const n = G.nearestOnPoly(ring, q.c[0], q.c[1]), l = Math.hypot(n.x - q.c[0], n.y - q.c[1]) || 1; return ((n.x - q.c[0]) * q.face[0] + (n.y - q.c[1]) * q.face[1]) / l > 0.86; }).length;
    const inside = T.every((q) => q.foot.every((p) => P.inShape({ polygon: g.polygon, holes: [] }, p[0], p[1]) && G.nearestOnPoly(ring, p[0], p[1]).d > 2.9));
    // no two footprints overlap (corner of one inside the other)
    let overlap = 0;
    for (let i = 0; i < T.length; i++) for (let j = 0; j < T.length; j++) if (i !== j && T[i].foot.some((p) => G.pointInPoly(T[j].foot, p[0], p[1]))) overlap++;
    const trees = MB.treegen.forArea(g), onTomb = trees.filter((tr) => T.some((q) => G.pointInPoly(q.foot, tr.x, tr.y))).length;
    res[id] = { n: T.length, turtle: T.filter((q) => q.kind === 'turtle').length, gable: T.filter((q) => q.kind === 'gable').length, south: T.filter((q) => q.face[1] < -0.9).length, outward, inside, overlap, trees: trees.length, onTomb, first: T[0] };
  }
  return res;
});
console.log(JSON.stringify(got));
const F = got['g-flat'], H = got['g-hill'];
check('both parks are laid out with tombs', F && H && F.n >= 3 && H.n >= 3, got);
check('turtleback and gabled tombs both appear', F && H && F.turtle + H.turtle >= 1 && F.gable + H.gable >= 1, got);
check('on the hillside every tomb faces downhill', H && H.south === H.n, H);
check('on flat ground every tomb faces out to its nearest edge', F && F.outward === F.n, F);
check('every tomb and forecourt is inside its park, 3 m in, none overlapping', F && H && F.inside && H.inside && F.overlap === 0 && H.overlap === 0, got);
check('trees grow between the tombs, none on them', F && H && F.trees + H.trees >= 8 && F.onTomb === 0 && H.onTomb === 0, got);
await W(() => MB.view3d.setMode('full'));
await settle();
const ps = await W(() => MB.view3d.parkStats);
check('every tomb is drawn with its forecourt', ps && ps.okTombs === F.n + H.n && ps.forecourts === ps.okTombs && ps.turtle + ps.gable === ps.okTombs, ps);
await W(() => MB.view3d.setCamera({ x: 90, y: 0, z: 6, yaw: 0, pitch: -32, dist: 110 }));
await settle();
await shot('okinawa-tombs.png');
// close on one hillside tomb, from in front and a little to the side
await W((q) => { const [fx, fy] = q.face, x = q.c[0] + fx * 1.5, y = q.c[1] + fy * 1.5; MB.view3d.setCamera({ x, y, z: MB.terrain.heightAt(x, y) + 1, yaw: (Math.atan2(-fx, -fy) * 180) / Math.PI + 20, pitch: -30, dist: 26 }); }, H.first);
await settle();
await shot('okinawa-tombs-close.png');
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
