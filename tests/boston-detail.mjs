// Boston's street character (US_PACK_DETAIL_AUDIT.md, Boston): the brick rows' sidewalks laid in
// herringbone (the paved shader, for every brick walk), the deckers' stacked back porches (Chicago's,
// reused) with pulley clotheslines off every level out to a pole in the yard (the Chicago flats hang
// theirs too). None in the Midwest. Close shots (gfx-bosd-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('boston-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['bos-brick-rows', 'bos-three-deckers', 'chi-flats', 'suburban-midwest'];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([PACKS, OR]) => {
  const w = MB.doc.newWorld('boston-detail');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    PACKS.forEach((p, i) => {
      const [x0, y0] = OR[i];
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, 'residential-street');
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'medium', { biome: PACKS[best] });
    }
  });
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < PACKS.length; i++) { const [x0, y0] = ORIGIN(i); await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]); await settle(); }

const got = await W(([PACKS, OR]) => {
  const D = MB.doc, G = MB.geom;
  const packOf = (x, y) => { let best = 0, bd = 1e9; PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(x - (x0 + 75), y - (y0 - 75)); if (d < bd) { bd = d; best = i; } }); return PACKS[best]; };
  const per = {}, P = (p) => (per[p] = per[p] || { backPorch: 0, lines: 0, washing: 0 }), bad = [];
  for (const b of D.list('buildings')) {
    const ex = b.resolved && MB.yard.extras(b);
    if (ex && ex.porchAreas.some((pa) => pa.stack && !pa.front)) P(packOf(b.resolved.footprint[0][0], b.resolved.footprint[0][1])).backPorch++;
  }
  const recs = MB.view3d.closeHost().cityNear(300, -200, 4000).filter((o) => o.k === 'clothesline');
  const fps = D.list('buildings').map((b) => b.resolved && b.resolved.footprint).filter(Boolean);
  for (const o of recs) {
    const q = P(packOf(o.x, o.y));
    q.lines += o.lines.length;
    q.washing += o.lines.reduce((a, l) => a + l.items.length, 0);
    const pole = o.lines[0].b;
    if (fps.some((fp) => G.pointInPoly(fp, pole[0], pole[1]))) bad.push('a clothesline pole in a building');
    if (o.lines.some((l, i) => i && l.b[2] <= o.lines[i - 1].b[2])) bad.push('lines not stepping up the pole');
  }
  const pick = recs.filter((o) => packOf(o.x, o.y) === 'bos-three-deckers').sort((a, b) => b.lines.reduce((s, l) => s + l.items.length, 0) - a.lines.reduce((s, l) => s + l.items.length, 0))[0] || null;
  const boxes = {}; for (const o of MB.view3d.closeHost().cityNear(300, -200, 4000)) if (o.k === 'winbox') { const p = packOf(o.x, o.y); boxes[p] = (boxes[p] || 0) + 1; }
  const box = MB.view3d.closeHost().cityNear(OR[0][0] + 75, OR[0][1] - 75, 400).filter((o) => o.k === 'winbox' && o.z < 9)[0] || null;
  return { per, bad, pick, boxes, box };
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
for (const [p, v] of Object.entries(got.per)) console.log(p.padEnd(20), JSON.stringify(v));
const P = (k) => got.per[k] || { backPorch: 0, lines: 0, washing: 0 };
check("the deckers have Chicago's stacked back porches", P('bos-three-deckers').backPorch >= 3, got.per);
check('clotheslines off the back porches, with washing on them, in the deckers and the Chicago flats', P('bos-three-deckers').lines >= 4 && P('bos-three-deckers').washing >= 4 && P('chi-flats').lines >= 2, got.per);
check('window boxes on the brick rows, nowhere else', (got.boxes['bos-brick-rows'] || 0) >= 4 && Object.keys(got.boxes).every((p) => p === 'bos-brick-rows'), got.boxes);
check('none in the brick rows or the Midwest', P('bos-brick-rows').lines + P('suburban-midwest').lines === 0, got.per);
check('the poles stand in the yards, the lines step up them', got.bad.length === 0, got.bad);
const a = await clashAudit(page);
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);
console.log('fenceInHouse', JSON.stringify(a.fenceInHouse));

// close up
await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, keys) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + 20; // (yaw 0 looks north; pitch up is positive)
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  const st = await W(() => MB.closeProps.stats || {});
  await shot('gfx-bosd-' + name + '.png');
  return keys.map((k) => st[k] || 0);
};
const drawn = {};
if (got.pick) {
  const o = got.pick, l = o.lines[o.lines.length - 1], dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], dl = Math.hypot(dx, dy);
  [drawn.clothesline] = await view({ x: o.x, y: o.y }, [dx / dl * 0.85 - dy / dl * 0.5, dy / dl * 0.85 + dx / dl * 0.5], o.L / 2 + 1.8, 2.5, 10, 'clothesline', ['clothesline']); // (from just past the pole, back along the lines: the yard is clear along them)
}
// a decker's back stair, from out in its yard
const stair = await W(() => {
  for (const b of MB.doc.list('buildings')) if (/^btd-/.test(b.buildingType)) {
    const ex = MB.yard.extras(b), pa = ex && ex.porchAreas.find((p) => p.stack && p.stair);
    if (!pa) continue;
    const s = pa.stair.s0 + pa.stair.w / 2, x = pa.a[0] + pa.tx * s + pa.nx * 1.2, y = pa.a[1] + pa.ty * s + pa.ny * 1.2;
    const sg = pa.stair.right ? 1 : -1, vx = pa.nx * 0.6 + pa.tx * sg * 0.8, vy = pa.ny * 0.6 + pa.ty * sg * 0.8, ex2 = x + vx * 7, ey = y + vy * 7, lot = MB.doc.get('lots', b.lot);
    if (!lot || !MB.geom.pointInPoly(lot.polygon, ex2, ey)) continue; // (the camera in its own yard)
    if (MB.treegen.within(x + vx * 3.5, y + vy * 3.5, 3.5).length || MB.treegen.within(ex2, ey, 3).length || MB.doc.list('buildings').some((o) => o.resolved && o.resolved.footprint && MB.geom.pointInPoly(o.resolved.footprint, ex2, ey))) continue;
    return { x, y, v: [vx, vy] };
  }
  return null;
});
if (stair) await view(stair, stair.v, 7, 2.6, 14, 'stair', []);
check("a decker's back stair to look at", !!stair, stair);
// the brick rows' herringbone walk, looking down the sidewalk
const walk = await W(([x0, y0]) => {
  const s = MB.doc.list(MB.roads.SEGS).find((q) => q.roadType === 'collector-road' && Math.hypot(MB.roads.geo(q).poly[0][0] - (x0 - 110), MB.roads.geo(q).poly[0][1] - y0) < 5);
  if (!s) return null;
  const d = MB.roads.dims(s), off = d.roadway / 2 + d.verge + d.sidewalk / 2;
  return { x: x0 + 40, y: y0 - off, n: [0.5, 0.85] };
}, ORIGIN(0));
if (walk) [drawn.kerbstone] = await view(walk, walk.n, 3.5, 1.6, -26, 'herringbone', ['kerbstone']);
if (got.box) { const o = got.box; [drawn.winbox] = await view({ x: o.x, y: o.y }, [o.n[0] * 0.9 + o.t[0] * 0.4, o.n[1] * 0.9 + o.t[1] * 0.4], 2.6, o.z - (await W(([x, y]) => MB.view3d.closeHost().meshGroundAt(x, y), [o.x, o.y])) + 0.6, -14, 'winbox', ['winbox']); }
console.log('drawn', JSON.stringify(drawn));
check('the close level draws the clotheslines, and the granite kerbstones along the brick walks', (drawn.clothesline || 0) >= 1 && (drawn.kerbstone || 0) >= 10 && (drawn.winbox || 0) >= 1, drawn);
await t.done();
