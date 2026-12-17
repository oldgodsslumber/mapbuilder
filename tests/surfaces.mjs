// Ground surfaces close up (SURFACES_AUDIT.md): the asphalt of a road and a parking lot, the lane
// and stall paint, a concrete sidewalk and its curb, a crosswalk, a brick sidewalk, a driveway.
// Shots at eye height and low angles (gfx-surf-*), the same camera every run for before/after.
import { boot } from './harness.mjs';
const t = await boot('surfaces');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(900); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a collector and a cross street in the Midwest (commercial: a parking lot), a row-house street in
// Boston (brick walks), houses in the Midwest (driveways)
await W(() => {
  const w = MB.doc.newWorld('surfaces');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'collector-road');
    R.addRoad({ kind: 'free', x: 0, y: 150 }, { kind: 'free', x: 0, y: -150 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: 400, y: 0 }, { kind: 'free', x: 700, y: 0 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: 400, y: -400 }, { kind: 'free', x: 700, y: -400 }, null, 'residential-street');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      const far = m[0] > 300, houses = far && m[1] < -200;
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, far ? 'residential' : 'commercial', houses ? 'low' : 'high', { biome: far && !houses ? 'bos-brick-rows' : 'suburban-midwest' });
    }
  });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(15));
await W(() => MB.view3d.lookAt(0, 0, 300, 0, -60));
await settle();
await W(() => MB.view3d.lookAt(550, 0, 200, 0, -60));
await settle();
await W(() => MB.view3d.lookAt(550, -400, 200, 0, -60));
await settle();
await W(() => MB.closeup.toggle(true));

const cam = async (x, y, z, yaw, pitch, name) => {
  await W(([x, y, z, yaw, pitch]) => { MB.view3d.lookAt(x, y, 0.01, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { x, y, z: MB.view3d.closeHost().meshGroundAt(x, y) + z })); }, [x, y, z, yaw, pitch]);
  await settle();
  await shot('gfx-surf-' + name + '.png');
};
// a pad lot by the collector: its stall paint and asphalt
const lot = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const y = MB.furniture.pad(b);
    if (!y || !y.stalls.length) continue;
    const s = y.stalls[0], p = y.world((s.u0 + s.u1) / 2, s.v0 - 2), q = y.world((s.u0 + s.u1) / 2, s.v1);
    return { x: p[0], y: p[1], yaw: (Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])) * 180) / Math.PI };
  }
  return null;
});
const side = await W(() => { const s = MB.doc.list('roads.segments').find((x) => x.roadType === 'collector-road'), d = MB.roads.dims(s); return { half: d.half != null ? d.half : 6, walk: d.sidewalk || 1.5, verge: d.verge || 0 }; });
console.log('road', JSON.stringify(side), 'lot', JSON.stringify(lot));
await cam(-60, -1.5, 1.6, -90, -8, 'road-eye'); // along the collector at eye height: lane paint, asphalt
await cam(-60, -2.5, 1.2, -90, -32, 'road-down'); // looking down at the asphalt and the centre lines
const wy = -(side.half + side.verge + side.walk / 2 + 0.5);
await cam(-80, wy, 1.6, -90, -18, 'sidewalk'); // along the sidewalk: concrete slabs, the curb
await cam(-8, -14, 1.6, 0, -16, 'crosswalk'); // the corner: crosswalk paint, stop line
if (lot) await cam(lot.x, lot.y, 1.6, lot.yaw, -18, 'lot'); // a parking lot's asphalt and stalls
await cam(520, -(side.half + 3), 1.6, -90, -20, 'brick-walk'); // Boston's brick sidewalk
await cam(520, -2, 1.6, -90, -10, 'street-eye'); // a residential street at eye height
// a Boston row house's front close up: brick, its stone sills and lintels, the granite foundation
const wall = await W(() => {
  let best = null, bd = 1e9;
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || !/^bbr-/.test(b.buildingType)) continue;
    const fp = r.footprint, fd = r.frontDir || [0, -1];
    let top = -Infinity, mid = null;
    for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = m[0] * fd[0] + m[1] * fd[1]; if (d > top) { top = d; mid = m; } }
    const d = Math.hypot(mid[0] - 540, mid[1] + 10);
    if (d < bd) { bd = d; best = { x: mid[0], y: mid[1], n: fd }; }
  }
  return best;
});
if (wall) {
  const yaw = (Math.atan2(-wall.n[0], -wall.n[1]) * 180) / Math.PI; // (facing the wall)
  await cam(wall.x + wall.n[0] * 1.8, wall.y + wall.n[1] * 1.8, 1.7, yaw + 52, 4, 'wall'); // along the front from its own yard
  await cam(wall.x + wall.n[0] * 1.0, wall.y + wall.n[1] * 1.0, 0.7, yaw + 62, -10, 'foundation');
}
// the curb face close up, from the gutter
await cam(-70, -(side.half - 0.6), 0.35, -90 - 25, -6, 'curb');
// the pad lot's front walk (concrete, scored) and its step
const padWalk = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const y = MB.furniture.pad(b);
    if (!y || !y.walk) continue;
    const w = y.walk, p = y.world(w.u0 + 0.5, (w.v0 + w.v1) / 2), q = y.world(w.u1, (w.v0 + w.v1) / 2);
    return { x: p[0], y: p[1], yaw: (Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])) * 180) / Math.PI };
  }
  return null;
});
if (padWalk) await cam(padWalk.x, padWalk.y, 1.5, padWalk.yaw + 180, -22, 'pad-walk');
// a house's driveway and lawn, and its roof from above
const house = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const d = MB.furniture.dress(b);
    if (!d || !d.drive || !b.resolved || !b.resolved.roof || b.resolved.roof === 'flat') continue;
    const r = d.drive, p = d.world((r.u0 + r.u1) / 2, -0.5), q = d.world((r.u0 + r.u1) / 2, r.v1), c = MB.poly.centroid(b.resolved.footprint);
    const lawn = d.world(r.u1 + 4, Math.min(4, r.v1 * 0.4));
    return { x: p[0], y: p[1], yaw: (Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])) * 180) / Math.PI, cx: c[0], cy: c[1], h: b.resolved.height, lx: lawn[0], ly: lawn[1] };
  }
  return null;
});
if (house) {
  await cam(house.x, house.y, 1.6, house.yaw, -20, 'driveway');
  await cam(house.lx, house.ly, 1.3, house.yaw + 70, -30, 'lawn');
  await cam(house.cx + 4, house.cy - 4, house.h + 5, 45, -45, 'roof');
}
// a standing-seam metal roof close up: its seams, no sandpaper grain (GRAIN in view3d.js)
const metal = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || r.roofMaterial !== 'standing-seam-metal' || !r.roof || r.roof === 'flat') continue;
    const c = MB.poly.centroid(r.footprint);
    return { cx: c[0], cy: c[1], h: r.height };
  }
  return null;
});
if (!metal) console.log('(no metal roof in this layout: the roof-metal shot is skipped)');
if (metal) await cam(metal.cx + 5, metal.cy - 5, metal.h + 2.5, 45, -30, 'roof-metal');
check('the shots were taken', true);
await t.done();
