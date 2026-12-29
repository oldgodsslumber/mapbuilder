// Sidewalks at street corners (js/roads.js R.walkMiter): the two that meet stop on one line from curb to back, whatever the
// streets' angle, width or packs, so neither lies over the other nor stands out over a curb. SHOTS=1: pictures too.
import { boot } from './harness.mjs';
const t = await boot('walk-corners'), { page, open, shot, check } = t, W = (f, a) => page.evaluate(f, a), sleep = (m) => new Promise((r) => setTimeout(r, m));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const r = await W(() => {
  const D = MB.doc, R = MB.roads; D.load(D.newWorld('walks'));
  const from = (cx, cy, x, y, kind) => { const n = D.list(R.NODES).find((q) => Math.hypot(q.x - cx, q.y - cy) < 0.5); R.addRoad(n ? { kind: 'node', id: n.id, x: n.x, y: n.y } : { kind: 'free', x: cx, y: cy }, { kind: 'free', x, y }, null, kind || 'residential-street'); };
  // a cross, a slanted tee with a wider street, a sharp fork, and a bend of two
  D.transact('r', () => { for (const [x, y] of [[-80, 0], [80, 0], [0, 80], [0, -80]]) from(0, 0, x, y); from(200, 0, 120, 0, 'collector-road'); from(200, 0, 280, 0, 'collector-road'); from(200, 0, 240, 75); from(400, 0, 320, 0); from(400, 0, 470, 25); from(400, 0, 470, -25); from(600, 0, 540, 0); from(600, 0, 660, 50); });
  D.transact('z', () => { for (const s of D.list(R.SEGS)) { const a = R.geo(s).poly, west = (a[0][0] + a[a.length - 1][0]) / 2 % 200 < 0 || a[a.length - 1][1] < -5; for (const side of [1, -1]) D.add('zones', { id: D.uid('z', 'zones'), segment: s.id, side, use: 'residential', density: 'low', biome: west ? 'northeast-colonial' : 'suburban-midwest', polygon: [], depth: 30 }); } });
  const at = {}, G = MB.geom, bad = [];
  for (const s of D.list(R.SEGS)) for (const end of [0, 1]) for (const side of [1, -1]) {
    const m = R.walkMiter(s, end, side); if (!m) continue; const n = R.node(end ? s.to : s.from), k = Math.round(n.x) + ' ' + m.curb.concat(m.back).map((v) => v.toFixed(2)).join(); (at[k] = at[k] || []).push(s.id);
    // its curb end on both streets' curbs, its back end on both sidewalks' backs, never on a roadway
    for (const o of R.segsAt(n.id)) { const d = R.dims(o), c = G.nearestOnPoly(R.geo(o).poly, ...m.curb).d, b = G.nearestOnPoly(R.geo(o).poly, ...m.back).d; if (c < d.roadway / 2 - 0.03 || b < d.total / 2 - 0.03) bad.push([n.x, c, d.roadway / 2, b, d.total / 2]); }
  }
  const corners = {}; for (const [k, l] of Object.entries(at)) { const x = k.split(' ')[0]; corners[x] = (corners[x] || 0) + 1; if (l.length !== 2 || l[0] === l[1]) bad.push(k); }
  return { corners, bad };
});
check('the cross has four mitered corners, the tee two, the fork three, the bend none', r.corners[0] === 4 && r.corners[200] === 2 && r.corners[400] >= 1 && !r.corners[600], r.corners); check('each is one line shared by both, on the curbs and the backs', !r.bad.length, r.bad.slice(0, 5));
// nothing that stands at a corner, and no drain, out in another street's roadway
const out = await W(() => { const D = MB.doc, R = MB.roads, G = MB.geom, F = MB.furniture, bad = []; let n = 0; const look = (o, seg, x, y) => { n++; for (const q of D.list(R.SEGS)) if (q.id !== seg && G.nearestOnPoly(R.geo(q).poly, x, y).d < R.dims(q).roadway / 2) bad.push([o.k, +x.toFixed(1), +y.toFixed(1)]); }; for (const o of F.cornerProps().all) look(o, null, o.x, o.y); for (const s of D.list(R.SEGS)) for (const o of F.roadFixturesOn(s)) if (o.k === 'drain') look(o, s.id, o.x, o.y); return { n, bad }; });
check('no sign and no drain stands in a roadway that is not its own', out.n > 20 && !out.bad.length, out);
await W(() => MB.view3d.setMode('full')); for (let i = 0; i < 160; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const h = await W(() => MB.view3d.roadCheck()); check('built edit by edit as from scratch', h.kept === h.fresh, h.kept === h.fresh);
if (process.env.SHOTS) for (const [n, a] of Object.entries({ cross: [0, 0, 26, 0, -70], tee: [200, 0, 26, 0, -70], fork: [402, 0, 34, 0, -70], low: [-7, 6, 11, 40, -25] })) { await W((a) => MB.view3d.lookAt(...a), a); await sleep(2500); await shot('walk-corners-' + n + '.png'); }
await t.done();
