// Each American pack's signature pieces, close up (US_CLOSE_DETAIL_PLAN.md phase C). The Southwest's
// and the West Coast's motels and drive-ins: a tall mid-century roadside sign (furniture.js pad
// signs t 'googie', view3d.js googieGeo, close-props.js googie: the pylon, a board with bulbs round
// it and the word in neon tubes, a starburst, a bent arrow or a cloud panel, the vacancy box). None
// back east. Clear of the building, the road and the parked cars. Close shots (gfx-ussig-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('us-signature');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const STREETS = [
  ['lv-strip', 'commercial', 'low'], ['lv-strip', 'commercial', 'medium'], ['lv-valley', 'commercial', 'low'], ['la-flats', 'commercial', 'low'],
  ['desert-southwest', 'commercial', 'low'], ['sd-beach', 'commercial', 'low'], ['nyc-outer-boroughs', 'commercial', 'low'], ['suburban-midwest', 'commercial', 'low'], ['nyc-brownstone', 'residential', 'medium'],
];
await W((STREETS) => {
  const w = MB.doc.newWorld('us-signature');
  w.meta.baseBiome = 'lv-strip';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => { STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -220, y: -i * 110 }, { kind: 'free', x: 220, y: -i * 110 }, null, STREETS[i][1] === 'residential' ? 'residential-street' : 'collector-road')); });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => { STREETS.forEach(([p, u, d], i) => { for (const s of segAt(-i * 110)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, u, d, { biome: p }); }); });
}, STREETS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < STREETS.length; i += 2) { await W((y) => MB.view3d.lookAt(0, y, 300, 0, -60), -i * 110); await settle(); }

const got = await W(() => {
  const D = MB.doc, F = MB.furniture, G = MB.geom, R = MB.roads;
  const signs = [], bad = { inBuilding: [], onRoad: [], onStall: [], atLight: [] };
  const blds = D.list('buildings').filter((b) => b.resolved && b.resolved.footprint);
  for (const b of blds) {
    const pd = F.pad(b);
    if (!pd) continue;
    for (const sg of pd.signs) {
      if (sg.t !== 'googie') continue;
      const p = pd.world(sg.u, sg.v + 1.0); // (the pylon)
      const e0 = pd.world(0, 0), eu = pd.world(1, 0);
      signs.push({ pack: b.resolved.biome, kind: pd.kind, style: sg.style, x: p[0], y: p[1], h: sg.h, nx: eu[0] - e0[0], ny: eu[1] - e0[1] });
      for (const L of pd.lights) { const q = pd.world(L.u, L.v); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.6) bad.atLight.push(b.buildingType); }
      for (const q of blds) if (G.pointInPoly(q.resolved.footprint, p[0], p[1])) bad.inBuilding.push(b.buildingType);
      for (const s of D.list(R.SEGS)) if (G.nearestOnPoly(R.geo(s).poly, p[0], p[1]).d < R.dims(s).roadway / 2 + 0.5) bad.onRoad.push(b.buildingType);
      for (const st of pd.stalls) if (sg.u > st.u0 - 0.6 && sg.u < st.u1 + 0.6 && sg.v + 1.0 > st.v0 - 0.4 && sg.v + 1.0 < st.v1 + 0.4) bad.onStall.push(b.buildingType);
    }
  }
  const by = {};
  for (const s of signs) by[s.pack] = (by[s.pack] || 0) + 1;
  return { signs, by, bad, styles: [...new Set(signs.map((s) => s.style))] };
});
console.log('signs', JSON.stringify(got.by), got.styles);
check('motels and drive-ins out west have their roadside signs', (got.by['lv-strip'] || 0) + (got.by['lv-valley'] || 0) >= 1 && got.signs.length >= 3, got.by);
check('none back east', !got.by['nyc-outer-boroughs'] && !got.by['suburban-midwest'], got.by);
check('no sign in a building, on the road, in a parking stall or at a light pole', Object.values(got.bad).every((l) => !l.length), got.bad);
const a = await clashAudit(page);
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);

await W(() => MB.closeup.toggle(true));
const drawn = [];
const order = [...got.signs].sort((p, q) => (p.style === q.style ? 0 : p.style < q.style ? -1 : 1));
const seen = new Set();
for (const s of order) {
  if (seen.has(s.style)) continue;
  seen.add(s.style);
  // from across the street, looking up at it
  await W(([s]) => {
    // (square to the board's face, a little to one side)
    MB.view3d.lookAt(s.x, s.y, s.h * 1.5, (Math.atan2(-s.nx, -s.ny) * 180) / Math.PI + 25, 6);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(s.x, s.y) + s.h * 0.6 }));
  }, [s]);
  await settle();
  drawn.push(await W(() => (MB.closeProps.stats || {}).googie || 0));
  await shot('gfx-ussig-googie-' + s.style + '.png');
}
check('the close level draws them whole', drawn.length > 0 && drawn.every((n) => n >= 1), drawn);

// New York's stoops: wrought-iron handrails close up, the areaway railings' frieze
await W(() => MB.view3d.lookAt(0, -880, 120, 0, -40));
await settle();
const st = await W(() => {
  const l = MB.view3d.closeHost().cityNear(0, -880, 400);
  return { rails: l.filter((o) => o.k === 'stoop-rail'), area: l.filter((o) => o.k === 'rail').length };
});
check('brownstone stoops record their handrails and areaway railings', st.rails.length >= 4 && st.area >= 2, { rails: st.rails.length, area: st.area });
const sr = st.rails[Math.min(4, st.rails.length - 1)];
if (sr) {
  await W(([o]) => {
    MB.view3d.lookAt(o.x, o.y, 3.2, (Math.atan2(-o.n[0] - o.t[0] * o.side * 0.8, -o.n[1] - o.t[1] * o.side * 0.8) * 180) / Math.PI, -10);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: o.C[2] + 1.2 }));
  }, [sr]);
  await settle();
  const ps = await W(() => Object.assign({}, MB.closeProps.stats, { city: MB.closeCity.stats }));
  check('the close level draws the stoop in wrought iron', (ps['stoop-rail'] || 0) >= 1, ps);
  await shot('gfx-ussig-stoop.png');
}
// New York's lamps (US_PACK_DETAIL_AUDIT.md): bishop's crooks down the brownstone street, no wooden
// poles or wires over it
const lp = await W(() => { const segs = MB.doc.list(MB.roads.SEGS).filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] + 880) < 1); const ps = segs.flatMap((s) => MB.furniture.polesOn(s)); return { crook: ps.filter((p) => p.post === 'crook').length, wires: ps.filter((p) => p.wires).length, pick: ps.find((p) => p.post === 'crook') || null }; });
check("bishop's crook lamps down the brownstone street, no wires", lp.crook >= 4 && lp.wires === 0, lp);
if (lp.pick) {
  const p = lp.pick;
  await W(([p]) => { MB.view3d.lookAt(p.x, p.y, 4.5, (Math.atan2(p.ny, -p.nx) * 180) / Math.PI, 14); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + 1.7 })); }, [p]);
  await settle();
  const cs = await W(() => MB.closeCity.stats || {});
  check("the close level draws the crook's scroll and lantern", (cs['lamp-crook'] || 0) >= 1, cs);
  await shot('gfx-ussig-crook.png');
}
await t.done();
